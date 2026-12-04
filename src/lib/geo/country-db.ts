import 'server-only';
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { isIP } from 'node:net';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Reader, type Response } from 'maxmind';

/**
 * Which country an internet address is in, from a file on this server: no outside service
 * is asked per visitor. The file is DB-IP's free country list (credit on the Privacy page).
 *
 * Built so it cannot break the site:
 * - A copy ships with the site (npm package), so there is always a list.
 * - Once a month the server fetches DB-IP's newer list in the background. A new file is used
 *   only after it opens and gives the right country for a few well-known addresses; anything
 *   else (no network, a half download, a broken file) keeps the list already in use.
 * - Any error in a lookup answers "unknown", and the caller falls back to the time zone, then $.
 */

/** DB-IP's list from the npm package has `country_code`; DB-IP's own file has `country.iso_code`. */
type Row = { country_code?: unknown; country?: { iso_code?: unknown } };

const BUNDLED = path.join(process.cwd(), 'node_modules', '@ip-location-db', 'dbip-country-mmdb', 'dbip-country.mmdb');
const DIR = process.env.GEO_DB_DIR?.trim() || path.join(process.cwd(), '.geo');
const FILE = path.join(DIR, 'country.mmdb');
/** `{month}` becomes 2026-11. DB-IP publishes a new free file at the start of each month. */
const SOURCE = process.env.GEO_DB_URL?.trim() || 'https://download.db-ip.com/free/dbip-country-lite-{month}.mmdb.gz';
const REFRESH_AFTER_MS = 30 * 24 * 3600_000;
const RETRY_AFTER_MS = 12 * 3600_000;
const MAX_BYTES = 80 * 1024 * 1024;
const MIN_BYTES = 1024 * 1024;
// Opt-in only: downloading and gunzipSync-ing an up-to-80 MB .mmdb inside the live web process
// spikes RAM and blocks the event loop on small (1 GB) servers.
const AUTO_REFRESH = process.env.GEO_DB_REFRESH === 'on' && process.env.NEXT_PHASE !== 'phase-production-build' && process.env.NODE_ENV !== 'test';

/** Addresses whose country is not going to change; a list that gets them wrong is not used. */
const KNOWN: Array<[string, string]> = [
  ['8.8.8.8', 'US'],
  ['49.36.0.1', 'IN'],
  ['2401:4900::1', 'IN'],
];

let reader: Reader<Response> | null = null;
let source: 'refreshed' | 'bundled' | 'none' = 'none';
let loaded = false;
let nextCheck = 0;
let refreshing: Promise<void> | null = null;

const codeOf = (found: unknown) => {
  const row = found as Row | null | undefined;
  const code = row?.country_code ?? row?.country?.iso_code;
  return typeof code === 'string' && /^[A-Z]{2}$/.test(code) ? code : null;
};

/** Opens a list and checks it; null if it is missing, broken or wrong. */
function openChecked(data: Buffer): Reader<Response> | null {
  try {
    if (data.length < MIN_BYTES) return null;
    const candidate = new Reader<Response>(data);
    return KNOWN.every(([ip, country]) => codeOf(candidate.get(ip)) === country) ? candidate : null;
  } catch {
    return null;
  }
}

function openFile(file: string): Reader<Response> | null {
  try {
    return openChecked(readFileSync(file));
  } catch {
    return null;
  }
}

function load() {
  loaded = true;
  const fresh = openFile(FILE);
  if (fresh) {
    reader = fresh;
    source = 'refreshed';
    return;
  }
  const bundled = openFile(BUNDLED);
  if (bundled) {
    reader = bundled;
    source = 'bundled';
  } else {
    console.error('Country list could not be opened; every visitor counts as unknown country');
  }
}

/** "1.2.3.4", "::ffff:1.2.3.4" and IPv6 addresses; anything else is not an address. */
function cleanIp(ip: string | null | undefined): string | null {
  const value = ip?.trim().replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, '');
  return value && isIP(value) ? value : null;
}

/** The two-letter country of an address, such as "IN" or "US", or null when unknown. Never throws. */
export function countryOfIp(ip: string | null | undefined): string | null {
  try {
    const address = cleanIp(ip);
    if (!address) return null;
    if (!loaded) load();
    if (AUTO_REFRESH) void refreshIfDue();
    return codeOf(reader?.get(address));
  } catch {
    return null;
  }
}

const monthOf = (date: Date) => date.toISOString().slice(0, 7);

/** Downloads one month's file; the result is checked before anything uses it. */
async function download(month: string): Promise<Buffer | null> {
  const url = SOURCE.replace('{month}', month);
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000), headers: { 'user-agent': 'accelfied-web' } });
  if (!res.ok) {
    await res.body?.cancel();
    return null;
  }
  const length = Number(res.headers.get('content-length') ?? 0);
  if (length > MAX_BYTES) {
    await res.body?.cancel();
    return null;
  }
  const raw = Buffer.from(await res.arrayBuffer());
  if (raw.length > MAX_BYTES) return null;
  // gzip starts with 1f 8b; a plain .mmdb file is used as is.
  return raw[0] === 0x1f && raw[1] === 0x8b ? gunzipSync(raw, { maxOutputLength: MAX_BYTES }) : raw;
}

/**
 * Fetches a newer list when the one on disk is a month old. Safe to call often: it checks the
 * disk at most every 12 hours and runs one download at a time.
 */
export function refreshIfDue(now = new Date()): Promise<void> {
  if (refreshing || Date.now() < nextCheck) return refreshing ?? Promise.resolve();
  nextCheck = Date.now() + RETRY_AFTER_MS;
  refreshing = (async () => {
    try {
      const age = await stat(FILE).then((info) => Date.now() - info.mtimeMs, () => Infinity);
      if (age < REFRESH_AFTER_MS) return;
      const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
      for (const month of [monthOf(now), monthOf(lastMonth)]) {
        const data = await download(month).catch(() => null);
        const checked = data && openChecked(data);
        if (!data || !checked) continue;
        await mkdir(DIR, { recursive: true });
        const temp = `${FILE}.${process.pid}.tmp`;
        await writeFile(temp, data);
        // Read back what was written, so a full disk or a cut write never replaces a good file.
        if (!openChecked(await readFile(temp))) {
          await unlink(temp).catch(() => undefined);
          continue;
        }
        await rename(temp, FILE);
        reader = checked;
        source = 'refreshed';
        loaded = true;
        return;
      }
      console.error('Country list update failed; keeping the list in use');
    } catch (error) {
      console.error('Country list update failed; keeping the list in use', error);
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** For the health check and tests. */
export function countryListInfo() {
  if (!loaded) load();
  return { source, builtAt: reader ? new Date(reader.metadata.buildEpoch).toISOString() : null };
}

/** Tests only: forget what is loaded. */
export function resetCountryList() {
  reader = null;
  source = 'none';
  loaded = false;
  nextCheck = 0;
  refreshing = null;
}

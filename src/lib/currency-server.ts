import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { connection } from 'next/server';
import { CHOICE_COOKIE, type Currency, currencyForCountry, DEFAULT_CURRENCY, GEO_COOKIE, isCurrency, PREVIEW_COOKIE, UNKNOWN_COUNTRY } from './currency';
import { countryOfIp } from './geo/country-db';

/**
 * Checks a team test link token (made by the admin Plan and prices page). Returns its country,
 * or null when it is missing, changed, expired or the secret is not set. Ordinary visitors
 * have no way to make one.
 */
export function previewCountry(token: string | null | undefined, now?: number): string | null {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || !token || token.length > 200) return null;
  const match = /^([A-Z]{2})\.(\d{1,12})\.([0-9a-f]{64})$/.exec(token);
  if (!match) return null;
  const [, country, expires, signature] = match;
  // Read the clock only for a real-looking test token, so ordinary page renders never touch Date.now().
  if (Number(expires) * 1000 < (now ?? Date.now())) return null;
  const expected = createHmac('sha256', secret).update(`currency-preview:${country}.${expires}`).digest('hex');
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) ? country : null;
}

async function requestIp(): Promise<string | undefined> {
  const list = (await headers()).get('x-forwarded-for');
  return list?.split(',')[0]?.trim() || undefined;
}

/**
 * Where the visitor is: a valid team test link first, then their internet address.
 * `source` says which. Never throws; unknown is null.
 */
export async function visitorCountry(): Promise<{ country: string | null; source: 'preview' | 'address' | 'none' }> {
  try {
    await connection();
    const jar = await cookies();
    const preview = previewCountry(jar.get(PREVIEW_COOKIE)?.value);
    if (preview) return { country: preview, source: 'preview' };
    const country = countryOfIp(await requestIp());
    return country ? { country, source: 'address' } : { country: null, source: 'none' };
  } catch {
    return { country: null, source: 'none' };
  }
}

/**
 * The currency for a page drawn on the server, such as the dashboard. `homeCountry` is the
 * company's head office country. Unknown everywhere means dollars.
 */
export async function pageCurrency(homeCountry?: string | null): Promise<Currency> {
  try {
    await connection();
    const jar = await cookies();
    const choice = jar.get(CHOICE_COOKIE)?.value;
    if (isCurrency(choice)) return choice;
    const preview = currencyForCountry(previewCountry(jar.get(PREVIEW_COOKIE)?.value));
    if (preview) return preview;
    const home = currencyForCountry(homeCountry?.toUpperCase());
    if (home) return home;
    const saved = jar.get(GEO_COOKIE)?.value;
    if (saved && saved !== UNKNOWN_COUNTRY) return currencyForCountry(saved) ?? DEFAULT_CURRENCY;
    return currencyForCountry((await visitorCountry()).country) ?? DEFAULT_CURRENCY;
  } catch {
    return DEFAULT_CURRENCY;
  }
}

const COOKIE_DOMAIN = process.env.COOKIE_DOMAIN?.trim() || undefined;
const secure = () => (process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : process.env.NODE_ENV === 'production');

/** Cookie settings shared by www and the dashboard subdomains. */
export function currencyCookieOptions(maxAgeSeconds: number, httpOnly = false) {
  return {
    httpOnly,
    secure: secure(),
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
    ...(COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : {}),
  };
}

import { MATCH_EXAMPLES, type MatchExample, type MatchResult } from '@/lib/hero-match';

const API_URL = (process.env.API_URL ?? 'http://localhost:4000').replace(/\/+$/, '');
const TTL_MS = 5 * 60_000;

/*
 * Every homepage visit plays the same few example briefs, so their matches are worked out once
 * per server every five minutes (one shared request at a time) and the answer may be kept by
 * browsers and any CDN as well. Visitors never cause a match search of their own until they type.
 */
let cached: { at: number; items: MatchExample[] } | null = null;
let pending: Promise<MatchExample[]> | null = null;

async function load(): Promise<MatchExample[]> {
  const results = await Promise.all(
    MATCH_EXAMPLES.map(async (brief): Promise<MatchExample | null> => {
      const res = await fetch(`${API_URL}/v1/match`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ brief, limit: 3 }),
        cache: 'no-store',
        signal: AbortSignal.timeout(6_000),
      }).catch(() => null);
      if (!res?.ok) return null;
      const result = (await res.json()) as MatchResult;
      return result.companies.length ? { brief, result } : null;
    }),
  );
  return results.filter((item): item is MatchExample => item !== null);
}

export async function GET() {
  if (!cached || Date.now() - cached.at > TTL_MS) {
    pending ??= load()
      .then((items) => {
        // An empty answer (no listings yet, or the API was down) is retried after 30 seconds.
        cached = { at: items.length ? Date.now() : Date.now() - TTL_MS + 30_000, items };
        return items;
      })
      .finally(() => {
        pending = null;
      });
    // Serve the last answer while a fresh one loads; wait only the very first time.
    if (!cached) await pending.catch(() => undefined);
  }
  return Response.json(
    { items: cached?.items ?? [] },
    { headers: { 'cache-control': 'public, max-age=120, s-maxage=300, stale-while-revalidate=600' } },
  );
}

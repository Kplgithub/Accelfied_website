import { MAX_BRIEF } from '@/lib/hero-match';

const API_URL = (process.env.API_URL ?? 'http://localhost:4000').replace(/\/+$/, '');

/**
 * Matches a visitor's own project brief against the directory. The API reads the brief with
 * keyword rules and ranks real listings by approved reviews; it rate-limits by the visitor's address.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { brief?: unknown } | null;
  const brief = typeof body?.brief === 'string' ? body.brief.replace(/\s+/g, ' ').trim().slice(0, MAX_BRIEF) : '';
  if (brief.length < 3) return Response.json({ error: 'EMPTY' }, { status: 400 });
  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const res = await fetch(`${API_URL}/v1/match`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(clientIp ? { 'x-forwarded-for': clientIp } : {}) },
    body: JSON.stringify({ brief, limit: 3 }),
    cache: 'no-store',
    signal: AbortSignal.timeout(6_000),
  }).catch(() => null);
  if (!res) return Response.json({ error: 'UNAVAILABLE' }, { status: 502, headers: { 'cache-control': 'no-store' } });
  if (res.status === 429) return Response.json({ error: 'TOO_MANY' }, { status: 429, headers: { 'cache-control': 'no-store' } });
  if (!res.ok) return Response.json({ error: 'UNAVAILABLE' }, { status: 502, headers: { 'cache-control': 'no-store' } });
  return Response.json(await res.json(), { headers: { 'cache-control': 'no-store' } });
}

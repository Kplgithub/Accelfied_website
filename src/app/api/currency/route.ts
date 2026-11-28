import { NextResponse } from 'next/server';
import { currencyForCountry, GEO_COOKIE, UNKNOWN_COUNTRY } from '@/lib/currency';
import { currencyCookieOptions, visitorCountry } from '@/lib/currency-server';

const DAY = 86_400;

/**
 * The visitor's country and currency, looked up from their address on this server (no outside
 * service). The browser asks once a day; the answer is kept in a cookie. Unknown answers
 * `currency: null`, and the browser then uses its time zone.
 */
export async function GET() {
  const { country, source } = await visitorCountry();
  const response = NextResponse.json(
    { country, currency: currencyForCountry(country), source },
    { headers: { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' } },
  );
  if (source !== 'preview') response.cookies.set(GEO_COOKIE, country ?? UNKNOWN_COUNTRY, currencyCookieOptions(DAY));
  return response;
}

import { NextResponse, type NextRequest } from 'next/server';
import { CHOICE_COOKIE, GEO_COOKIE, PREVIEW_COOKIE } from '@/lib/currency';
import { currencyCookieOptions, previewCountry } from '@/lib/currency-server';
import { SITE_URL } from '@/lib/site';

const HEADERS = { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow' };

/**
 * Team test links from the admin Plan and prices page: `?t=<signed token>` shows the site as a
 * visitor from that country would see it, on this browser only, until the link expires.
 * `?clear=1` goes back to the browser's own country. A link without a valid signature changes nothing.
 */
export async function GET(request: NextRequest) {
  const back = new URL('/get-verified', SITE_URL || request.nextUrl.origin);
  if (request.nextUrl.searchParams.get('clear') === '1') {
    const response = NextResponse.redirect(back, { status: 303, headers: HEADERS });
    for (const name of [PREVIEW_COOKIE, GEO_COOKIE, CHOICE_COOKIE]) response.cookies.set(name, '', currencyCookieOptions(0, name === PREVIEW_COOKIE));
    return response;
  }
  const token = request.nextUrl.searchParams.get('t') ?? '';
  const country = previewCountry(token);
  if (!country) {
    return new NextResponse('This test link is not valid or has expired. Make a new one on the admin Plan and prices page.', {
      status: 400,
      headers: { ...HEADERS, 'content-type': 'text/plain; charset=utf-8' },
    });
  }
  const seconds = Math.max(60, Number(token.split('.')[1]) - Math.floor(Date.now() / 1000));
  const response = NextResponse.redirect(back, { status: 303, headers: HEADERS });
  response.cookies.set(PREVIEW_COOKIE, token, currencyCookieOptions(seconds, true));
  response.cookies.set(GEO_COOKIE, country, currencyCookieOptions(seconds));
  // A test starts from the country's own view; the switch can still change it afterwards.
  response.cookies.set(CHOICE_COOKIE, '', currencyCookieOptions(0));
  return response;
}

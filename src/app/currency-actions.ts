'use server';

import { cookies } from 'next/headers';
import { CHOICE_COOKIE, isCurrency } from '@/lib/currency';
import { currencyCookieOptions } from '@/lib/currency-server';

/** Remembers the visitor's ₹ / $ choice for a year, on www and the dashboards alike. */
export async function rememberCurrency(currency: string): Promise<void> {
  if (!isCurrency(currency)) return;
  (await cookies()).set(CHOICE_COOKIE, currency, currencyCookieOptions(365 * 86_400));
}

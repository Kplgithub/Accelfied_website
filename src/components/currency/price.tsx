import type { ReactNode } from 'react';
import { type AllPrices, type CurrencyPrices, formatPrice } from '@/lib/currency';

/**
 * A price in both currencies; the page shows the visitor's one (see CurrencyScript).
 * Works in server and client components, and keeps pages cacheable for everyone.
 */
export function Price({ prices, item }: { prices: AllPrices; item: keyof CurrencyPrices }) {
  return <Both usd={formatPrice(prices.USD[item], 'USD')} inr={formatPrice(prices.INR[item], 'INR')} />;
}

/** Any content that differs by currency, such as "UPI, cards" against "cards". */
export function Both({ usd, inr }: { usd: ReactNode; inr: ReactNode }) {
  return (
    <>
      <span data-cur="USD">{usd}</span>
      <span data-cur="INR">{inr}</span>
    </>
  );
}

/** Two amounts worked out on the page, such as the yearly saving, in the smallest unit. */
export function Amount({ usd, inr }: { usd: number; inr: number }) {
  return <Both usd={formatPrice(usd, 'USD')} inr={formatPrice(inr, 'INR')} />;
}

/** One price from the API in both currencies, such as the blog post or sponsored place. */
export function Totals({ prices }: { prices: Record<'USD' | 'INR', { total: number }> }) {
  return <Amount usd={prices.USD.total} inr={prices.INR.total} />;
}

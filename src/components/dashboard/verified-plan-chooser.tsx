'use client';

import { type ReactNode, useState } from 'react';
import { startVerifiedPlan } from '@/app/billing-actions';
import type { Currency } from '@/lib/currency';
import type { BillingInterval, PlanPrice } from '@/lib/types';
import { formatMoney, formatWhole } from '@/lib/verified-plan';
import { Both } from '../currency/price';
import { VerifiedCheckout } from './verified-checkout';

/**
 * Monthly or yearly, then pay. Both renew by autopay; yearly costs less than twelve monthly payments.
 * Prices are on the page in ₹ and $; the ₹ / $ switch picks which one is shown and charged.
 */
export function VerifiedPlanChooser({
  prices,
  currency,
  companyName,
  name,
  email,
}: {
  prices: Record<Currency, Record<BillingInterval, PlanPrice>>;
  /** The currency the server picked for this company. */
  currency: Currency;
  companyName: string;
  name: string;
  email: string;
}) {
  const [interval, setChoice] = useState<BillingInterval>('monthly');
  const saving = (c: Currency) => prices[c].monthly.total * 12 - prices[c].yearly.total;
  const both = (render: (c: Currency) => string) => <Both usd={render('USD')} inr={render('INR')} />;
  const options: Array<{ value: BillingInterval; title: string; price: ReactNode; note: string }> = [
    { value: 'monthly', title: 'Monthly', price: both((c) => `${formatWhole(prices[c].monthly.total, c)} / month`), note: 'Charged each month' },
    { value: 'yearly', title: 'Yearly', price: both((c) => `${formatWhole(prices[c].yearly.total, c)} / year`), note: 'Charged once a year' },
  ];

  return (
    <div className="w-full">
      <fieldset>
        <legend className="sr-only">How often to pay</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {options.map((option) => (
            <label
              key={option.value}
              className={`relative flex cursor-pointer flex-col rounded-xl border px-4 py-3 text-left transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${
                interval === option.value ? 'border-brand bg-brand-tint/50' : 'border-line bg-surface hover:border-line-strong'
              }`}
            >
              <input
                type="radio"
                name="interval"
                value={option.value}
                checked={interval === option.value}
                onChange={() => setChoice(option.value)}
                className="sr-only"
              />
              <span className="flex items-center justify-between gap-2 text-sm font-semibold text-ink">
                {option.title}
                {option.value === 'yearly' && saving('USD') > 0 && saving('INR') > 0 && (
                  <span className="rounded-full bg-success px-2 py-0.5 text-xs font-medium text-white">{both((c) => `Save ${formatWhole(saving(c), c)}`)}</span>
                )}
              </span>
              <span className="mt-1 font-display text-xl font-semibold text-ink">{option.price}</span>
              <span className="text-xs text-ink-faint">{option.note} by autopay, GST included</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 sm:text-right">
        <VerifiedCheckout
          key={interval}
          currency={currency}
          label={both((c) => `Pay ${formatMoney(prices[c][interval].total, c).replace(/\.00$/, '')} and start`)}
          description={`Verified plan for ${companyName}, ${interval}`}
          name={name}
          email={email}
          start={(chosen) => startVerifiedPlan(interval, chosen)}
        />
      </div>
    </div>
  );
}

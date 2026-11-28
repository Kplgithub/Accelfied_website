'use client';

import { countryName } from '@/lib/countries';
import { CURRENCIES, type Currency } from '@/lib/currency';
import { setCurrency, useCurrency, useKnownCountry } from './currency-store';

const LABEL: Record<Currency, string> = { INR: '₹ INR', USD: '$ USD' };

/** The ₹ / $ switch. The choice always wins and is remembered on this browser. */
export function CurrencySwitch({ initial, tone = 'light', className = '' }: { initial?: Currency; tone?: 'light' | 'dark'; className?: string }) {
  const currency = useCurrency(initial);
  const country = useKnownCountry();
  const place = currency === 'INR' ? 'India' : country && country !== 'IN' ? countryName(country) : 'outside India';
  const dark = tone === 'dark';
  return (
    <div className={`flex flex-wrap items-center gap-2 text-[13px] ${dark ? 'text-white/70' : 'text-ink-faint'} ${className}`}>
      <span>
        Prices for <b className={`font-semibold ${dark ? 'text-white' : 'text-ink'}`}>{place}</b>
      </span>
      <span role="group" aria-label="Currency" className={`inline-flex rounded-full p-0.5 ${dark ? 'bg-white/10' : 'border border-line bg-surface'}`}>
        {CURRENCIES.slice()
          .reverse()
          .map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={currency === option}
              onClick={() => setCurrency(option, true)}
              className={`rounded-full px-2.5 py-0.5 font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                currency === option ? (dark ? 'bg-white text-ink' : 'bg-ink text-white') : dark ? 'text-white/80 hover:text-white' : 'text-ink-soft hover:text-ink'
              }`}
            >
              {LABEL[option]}
            </button>
          ))}
      </span>
    </div>
  );
}

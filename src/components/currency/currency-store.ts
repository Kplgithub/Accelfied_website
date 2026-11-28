'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { rememberCurrency } from '@/app/currency-actions';
import { CHOICE_COOKIE, type Currency, DEFAULT_CURRENCY, GEO_COOKIE, isCurrency, UNKNOWN_COUNTRY } from '@/lib/currency';

/** The page's currency lives on <html data-currency>, set before paint by CurrencyScript. */
const listeners = new Set<() => void>();

export function readCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  const match = new RegExp(`(?:^|; )${name}=([^;]*)`).exec(document.cookie);
  return match ? decodeURIComponent(match[1]) : '';
}

export function currentCurrency(): Currency {
  if (typeof document === 'undefined') return DEFAULT_CURRENCY;
  const value = document.documentElement.dataset.currency;
  return isCurrency(value) ? value : DEFAULT_CURRENCY;
}

export const hasChoice = () => isCurrency(readCookie(CHOICE_COOKIE));

/** Shows `currency` everywhere on the page; `remember` keeps it as the visitor's own choice. */
export function setCurrency(currency: Currency, remember = false) {
  if (remember) {
    // The server sets it, so www and the dashboard subdomains share one cookie.
    void rememberCurrency(currency).catch(() => undefined);
  }
  if (currentCurrency() !== currency) document.documentElement.dataset.currency = currency;
  notify();
}

/** Tells every switch and price to look again, such as after the country cookie arrives. */
export function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The currency shown now; `initial` is what the server drew the page with. */
export function useCurrency(initial: Currency = DEFAULT_CURRENCY): Currency {
  return useSyncExternalStore(subscribe, currentCurrency, () => initial);
}

/** The country the visitor's address was found in, once known. */
export function knownCountry(): string | null {
  const value = readCookie(GEO_COOKIE);
  return /^[A-Z]{2}$/.test(value) && value !== UNKNOWN_COUNTRY ? value : null;
}

/** The visitor's country once our server has found it; null before that or when unknown. */
export function useKnownCountry(): string | null {
  return useSyncExternalStore(subscribe, knownCountry, () => null);
}

/** Dashboard pages decide on the server (with the company's head office); the page follows unless the visitor chose. */
export function CurrencySeed({ currency }: { currency: Currency }) {
  useEffect(() => {
    if (!hasChoice()) setCurrency(currency);
  }, [currency]);
  return null;
}

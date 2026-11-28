'use client';

import { useEffect } from 'react';
import { GEO_COOKIE, isCurrency } from '@/lib/currency';
import { hasChoice, notify, readCookie, setCurrency } from './currency-store';

/**
 * Once a day per browser, asks our own server which country the visitor's address is in
 * (no outside service). Until then, and whenever it cannot answer, the time zone guess stands.
 */
export function CurrencySync() {
  useEffect(() => {
    if (hasChoice() || readCookie(GEO_COOKIE)) return;
    const controller = new AbortController();
    fetch('/api/currency', { signal: controller.signal, cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { currency?: unknown } | null) => {
        if (data && isCurrency(data.currency) && !hasChoice()) setCurrency(data.currency);
        else notify();
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  return null;
}

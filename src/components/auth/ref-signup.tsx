'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { notePersonalLinkSignup } from '@/app/ref-signup-actions';
import { JOIN_REF_KEY } from './ref-click';

/** A personal link is linked to an account made within this time of opening it. */
const KEEP_MS = 60 * 24 * 3600_000;

/**
 * After someone opens a personal link (/join?ref=...), this waits until they are signed in and
 * then tells Accelfied once, so the admin panel shows the company came through that link.
 * Does nothing for everyone else.
 */
export function RefSignup() {
  const pathname = usePathname();
  useEffect(() => {
    let saved: { ref?: string; at?: number } | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(JOIN_REF_KEY) ?? 'null');
    } catch {
      return;
    }
    if (!saved?.ref) return;
    const clear = () => {
      try {
        localStorage.removeItem(JOIN_REF_KEY);
      } catch {
        // Nothing to do.
      }
    };
    if (!saved.at || Date.now() - saved.at > KEEP_MS) return clear();
    notePersonalLinkSignup(saved.ref)
      .then((result) => {
        if (result === 'done') clear();
      })
      .catch(() => undefined);
  }, [pathname]);
  return null;
}

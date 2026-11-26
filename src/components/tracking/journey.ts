'use client';

import { useEffect } from 'react';
import { track } from './track';

export type JourneySource = 'invite' | 'personal-link' | 'search' | 'referral' | 'direct';
export type JourneyFlow = 'get-listed' | 'project-brief' | 'write-review' | 'signup' | 'get-a-quote';

const SOURCE_KEY = 'af_journey_source';
const VID_KEY = 'af_journey_vid';

const SEARCH_ENGINES = /(?:^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ecosia|brave)\./i;

function randomId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getVisitorId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = sessionStorage.getItem(VID_KEY);
    if (existing) return existing;
    const created = randomId();
    sessionStorage.setItem(VID_KEY, created);
    return created;
  } catch {
    return randomId();
  }
}

export function detectJourneySource(): JourneySource {
  if (typeof window === 'undefined') return 'direct';
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = (params.get('utm_source') ?? '').toLowerCase();
    const utmMedium = (params.get('utm_medium') ?? '').toLowerCase();
    let current: JourneySource | null = null;

    if (params.has('invite') || params.has('token') || utmSource === 'invite' || utmMedium === 'invite' || window.location.pathname.startsWith('/invite')) {
      current = 'invite';
    } else if (params.has('ref') || params.has('from') || utmSource === 'personal') {
      current = 'personal-link';
    } else if (params.has('q') || utmSource === 'search' || utmMedium === 'organic') {
      current = 'search';
    } else if (document.referrer) {
      try {
        const ref = new URL(document.referrer);
        if (ref.origin === window.location.origin) {
          if (ref.pathname.startsWith('/agencies') || ref.pathname.startsWith('/services')) current = 'search';
        } else if (SEARCH_ENGINES.test(ref.hostname)) {
          current = 'search';
        } else {
          current = 'referral';
        }
      } catch {
        // Ignore malformed referrer.
      }
    }

    const saved = sessionStorage.getItem(SOURCE_KEY) as JourneySource | null;
    if (current && (!saved || saved === 'direct')) {
      sessionStorage.setItem(SOURCE_KEY, current);
      return current;
    }
    if (saved) return saved;
    const fallback = current ?? 'direct';
    sessionStorage.setItem(SOURCE_KEY, fallback);
    return fallback;
  } catch {
    return 'direct';
  }
}

export function trackJourney(params: {
  flow: JourneyFlow;
  step: string;
  stepOrder: number;
  stepLabel: string;
  completed?: boolean;
}): void {
  if (typeof window === 'undefined') return;
  const source = detectJourneySource();
  const visitorId = getVisitorId();
  track({
    type: 'journey',
    visitorId,
    source,
    flow: params.flow,
    step: params.step,
    stepOrder: params.stepOrder,
    stepLabel: params.stepLabel,
    completed: params.completed,
    path: window.location.pathname.slice(0, 200),
  });
}

/** Captures the initial landing source (invite, search, direct, etc.) once per browser tab. */
export function JourneySourceDetector() {
  useEffect(() => {
    detectJourneySource();
  }, []);
  return null;
}

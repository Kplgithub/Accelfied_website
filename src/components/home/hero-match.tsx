'use client';

import { ArrowRight, BadgeCheck, ShieldCheck, Sparkles, Star } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { MAX_BRIEF, type MatchExample, type MatchResult } from '@/lib/hero-match';
import { hourlyRateLabel } from '@/lib/labels';

type Phase = 'idle' | 'typing' | 'searching' | 'done' | 'error';

const STEPS = ['Reading your brief', 'Matching services and city', 'Checking approved reviews', 'Ranking the best fits'] as const;
/** Progress shown when each step starts, then 100 when results arrive. */
const STEP_PROGRESS = [10, 38, 64, 86] as const;
const STEP_MS = 520;
const HOLD_MS = 5_200;

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

function chips(result: MatchResult | null): Array<[string, string]> {
  if (!result) return [];
  const { service, city, state, industry, budget } = result.understood;
  const out: Array<[string, string]> = [];
  if (service) out.push(['Service', service.name]);
  if (city) out.push(['City', city]);
  else if (state) out.push(['State', state]);
  if (industry) out.push(['Industry', industry.split(/[,&]/)[0]!.trim()]);
  if (budget) out.push(['Budget', budget]);
  return out;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => /[a-z0-9]/i.test(word))
    .map((word) => word[0]!.toUpperCase())
    .slice(0, 2)
    .join('');
}

const MONO = ['bg-accent', 'bg-brand', 'bg-night-soft'] as const;

function browseHref(result: MatchResult): string | null {
  const browse = result.browse;
  if (!browse) return null;
  const inCity = browse.city && result.companies.some((company) => company.reasons.some((reason) => reason.startsWith('Based in')));
  return inCity ? `/agencies/${browse.service}/india/${browse.city}` : `/agencies/${browse.service}/india`;
}

/**
 * "Tell us your project" panel under the hero search. Plays a few example briefs with their real
 * matches until the visitor starts typing, then matches the visitor's own brief. Matching runs in
 * our own API on our own listings and approved reviews (see /api/match). Plays only while its tab is
 * open and the panel is on screen.
 */
export function HeroMatch({ active }: { active: boolean }) {
  const [brief, setBrief] = useState('');
  const [typed, setTyped] = useState('');
  const [userMode, setUserMode] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [shownChips, setShownChips] = useState(0);
  const [shownCards, setShownCards] = useState(0);
  const [error, setError] = useState('');
  const runRef = useRef(0);
  const deskRef = useRef<HTMLFormElement>(null);
  const visibleRef = useRef(true);
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  /** Plays the "searching" steps, then reveals chips and cards one by one. Stops if a newer run starts. */
  const reveal = useCallback(async (run: number, load: Promise<MatchResult>) => {
    setPhase('searching');
    setResult(null);
    setShownChips(0);
    setShownCards(0);
    const timeline = (async () => {
      for (let index = 0; index < STEPS.length; index += 1) {
        if (run !== runRef.current) return;
        setStep(index);
        setProgress(STEP_PROGRESS[index]!);
        await wait(STEP_MS);
      }
    })();
    let answer: MatchResult;
    try {
      [answer] = await Promise.all([load, timeline]);
    } catch (problem) {
      if (run !== runRef.current) return;
      setPhase('error');
      setError((problem as Error).message === 'TOO_MANY' ? 'Lots of searches from your network just now. Please try again in a minute.' : 'We could not search just now. Please try again.');
      return;
    }
    if (run !== runRef.current) return;
    setStep(STEPS.length);
    setProgress(100);
    setResult(answer);
    setPhase('done');
    const chipCount = chips(answer).length;
    for (let index = 1; index <= chipCount; index += 1) {
      await wait(120);
      if (run !== runRef.current) return;
      setShownChips(index);
    }
    for (let index = 1; index <= answer.companies.length; index += 1) {
      await wait(200);
      if (run !== runRef.current) return;
      setShownCards(index);
    }
  }, []);

  // Example briefs, played until the visitor clicks into the box. Paused while the panel is off screen.
  useEffect(() => {
    if (userMode) return;
    const run = ++runRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stopped = false;
    (async () => {
      // Nothing is fetched or animated until the visitor opens this tab.
      while (!activeRef.current && !stopped) await wait(400);
      if (stopped) return;
      const res = await fetch('/api/match/examples').catch(() => null);
      const data = res?.ok ? ((await res.json()) as { items: MatchExample[] }) : { items: [] };
      if (!data.items.length || stopped) return;
      for (let index = 0; !stopped && run === runRef.current; index = (index + 1) % data.items.length) {
        while ((!visibleRef.current || !activeRef.current || document.hidden) && !stopped) await wait(400);
        const example = data.items[index]!;
        setPhase('typing');
        setResult(null);
        setShownChips(0);
        setShownCards(0);
        if (reduced) setTyped(example.brief);
        else {
          setTyped('');
          for (let length = 1; length <= example.brief.length; length += 1) {
            if (stopped || run !== runRef.current) return;
            setTyped(example.brief.slice(0, length));
            await wait(example.brief[length - 1] === ' ' ? 50 : 26 + Math.random() * 26);
          }
        }
        await wait(300);
        if (stopped || run !== runRef.current) return;
        await reveal(run, Promise.resolve(example.result));
        await wait(HOLD_MS);
        // A single example stays on screen instead of replaying.
        if (data.items.length === 1) return;
      }
    })();
    return () => {
      stopped = true;
    };
  }, [userMode, reveal]);

  useEffect(() => {
    const node = deskRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      visibleRef.current = Boolean(entry?.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function takeOver() {
    if (userMode) return;
    runRef.current += 1;
    setUserMode(true);
    setPhase('idle');
    setResult(null);
    setTyped('');
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const text = brief.replace(/\s+/g, ' ').trim();
    if (text.length < 3) {
      setPhase('error');
      setError('Tell us in a few words what you need, for example "mobile app for my clinic in Pune".');
      return;
    }
    takeOver();
    const run = ++runRef.current;
    const load = fetch('/api/match', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ brief: text }) }).then(async (res) => {
      if (res.status === 429) throw new Error('TOO_MANY');
      if (!res.ok) throw new Error('FAILED');
      return (await res.json()) as MatchResult;
    });
    void reveal(run, load);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  const tagList = chips(result);
  const companies = result?.companies ?? [];
  const browse = result && companies.length ? browseHref(result) : null;
  const status =
    phase !== 'done' || !result
      ? ''
      : companies.length
        ? `AI found ${companies.length} checked ${companies.length === 1 ? 'company' : 'companies'} that fit your brief`
        : '';

  return (
    <form ref={deskRef} onSubmit={onSubmit} className="match-desk relative mt-5 min-w-0 rounded-[1.4rem] p-4 sm:p-[18px]" aria-label="Describe your project and AI finds companies that fit">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5 text-[14px] font-semibold sm:text-[15px]">
          <span className="match-spark grid size-[30px] shrink-0 place-items-center rounded-[10px] bg-brand text-white">
            <Sparkles className="size-[17px]" aria-hidden="true" />
          </span>
          <span>
            Tell us your project, <span className="match-sheen">AI finds the companies</span>
          </span>
        </div>
        <span className="match-badge inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold tracking-wide text-white">
          <i aria-hidden="true" />
          AI match
        </span>
      </div>

      <label className="match-prompt mt-3.5 block cursor-text rounded-2xl p-3.5 pb-3">
        <span className="sr-only">Describe your project</span>
        <div className="relative">
          <textarea
            value={brief}
            onChange={(event) => setBrief(event.target.value.slice(0, MAX_BRIEF))}
            onFocus={takeOver}
            onKeyDown={onKeyDown}
            rows={2}
            maxLength={MAX_BRIEF}
            placeholder={userMode ? 'Example: I need a mobile app for my clinic in Pune' : ''}
            className="block min-h-12 w-full resize-none bg-transparent text-[15px] leading-relaxed text-paper outline-none placeholder:text-paper/40 sm:text-base"
          />
          {!userMode && (
            <div className="pointer-events-none absolute inset-0 text-[15px] leading-relaxed text-paper sm:text-base" aria-hidden="true">
              {typed}
              <span className="match-caret" />
            </div>
          )}
        </div>
        <div className="mt-2.5 flex items-end justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {tagList.slice(0, shownChips).map(([label, value]) => (
              <span key={label} className="match-chip rounded-full px-2.5 py-1 text-[12.5px] font-medium text-accent-soft">
                {label} <b className="font-semibold text-paper">{value}</b>
              </span>
            ))}
          </div>
          <button
            type="submit"
            aria-label="Find companies with AI"
            className="grid size-[38px] shrink-0 cursor-pointer place-items-center rounded-xl bg-brand text-white transition hover:bg-brand-strong active:scale-90"
          >
            <ArrowRight className="size-[18px]" aria-hidden="true" />
          </button>
        </div>
      </label>

      <div className="match-stage mt-3.5" aria-live="polite">
        {phase === 'searching' && (
          <div className="match-steps rounded-2xl p-3.5">
            <div className="flex items-center gap-2.5 text-[15px]">
              <span className="match-spin" aria-hidden="true" />
              <strong>AI is searching for you</strong>
              <span className="ml-auto text-[13px] font-semibold text-accent-soft tabular-nums">{progress}%</span>
            </div>
            <div className="match-progress mt-3 h-1.5 overflow-hidden rounded-full bg-white/8">
              <i style={{ width: `${progress}%` }} />
            </div>
            <ol className="mt-3.5 grid gap-2.5 text-sm">
              {STEPS.map((label, index) => (
                <li key={label} className={`flex items-center gap-2.5 ${index < step ? 'text-paper/85' : index === step ? 'text-paper' : 'text-paper/45'}`}>
                  <span className={`match-step ${index < step ? 'is-done' : index === step ? 'is-on' : ''}`} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ol>
          </div>
        )}

        {phase === 'done' && result && (
          <div>
            {status && <p className="mx-0.5 mb-2.5 text-[13px] text-paper/65">{status}</p>}
            {companies.length ? (
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
                {companies.map((company, index) => (
                  <li key={company.slug} className={`match-card ${index < shownCards ? 'is-in' : ''}`}>
                    <Link href={`/profile/${company.slug}`} className="flex items-center gap-3 rounded-[14px] bg-surface px-3 py-2.5 text-ink transition-shadow hover:shadow-[var(--shadow-lift)]">
                      {company.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={company.logoUrl} alt="" className="size-[38px] shrink-0 rounded-[10px] border border-line bg-surface object-contain" />
                      ) : (
                        <span className={`grid size-[38px] shrink-0 place-items-center rounded-[10px] text-sm font-semibold text-white ${MONO[index % MONO.length]}`} aria-hidden="true">
                          {initials(company.name)}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-[14.5px] font-semibold">
                          <span className="truncate">{company.name}</span>
                          {company.verified && <BadgeCheck className="size-3.5 shrink-0 text-accent" aria-label="Verified" />}
                        </span>
                        <span className="mt-0.5 block truncate text-[12.5px] text-ink-soft">
                          {company.rating.count > 0 ? (
                            <>
                              <Star className="mr-1 inline size-3 -translate-y-px fill-saffron text-saffron" aria-hidden="true" />
                              {company.rating.average.toFixed(1)} · {company.rating.count} review{company.rating.count === 1 ? '' : 's'}
                            </>
                          ) : (
                            'No reviews yet'
                          )}
                          {company.city && ` · ${company.city}`}
                          {company.hourlyRate && ` · ${hourlyRateLabel(company.hourlyRate)}`}
                        </span>
                      </span>
                      <span className="shrink-0 text-right" title={company.reasons.join(', ')}>
                        <strong className="block text-[15px] text-accent">{company.fit}%</strong>
                        <small className="text-[11px] text-ink-faint">fit</small>
                        <span className="match-bar mt-1 block h-1 w-14 overflow-hidden rounded bg-line">
                          <i style={{ ['--w' as string]: `${company.fit}%` }} />
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl bg-white/5 p-3.5 text-sm text-paper/75">
                {result.understood.service || result.understood.city
                  ? 'No checked company matches this yet. Try a nearby city, or leave the city out to search all of India.'
                  : 'Add the service you need, like "website", "mobile app" or "SEO", and a city, and AI will find companies that fit.'}
              </p>
            )}
          </div>
        )}

        {phase === 'error' && <p className="rounded-2xl bg-white/5 p-3.5 text-sm text-paper/75">{error}</p>}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-[12.5px] text-paper/60">
          <ShieldCheck className="size-[15px] shrink-0 text-accent-soft" aria-hidden="true" />
          Only companies a real person has checked
        </span>
        {browse && userMode && (
          <Link href={browse} className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-paper hover:text-accent-soft">
            See all <ArrowRight className="size-[15px]" aria-hidden="true" />
          </Link>
        )}
      </div>
    </form>
  );
}

'use client';

import { ArrowDownUp, ChevronDown, MapPin, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BUDGETS, HOURLY_RATES, INDUSTRIES, SORTS, TEAM_SIZES } from '@/lib/labels';
import type { CountryFacet } from '@/lib/types';
import { startNavigationProgress } from '../layout/navigation-progress';

const FILTER_KEYS = ['country', 'budget', 'hourlyRate', 'teamSize', 'industry', 'minRating', 'verified', 'q'] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

interface Option {
  value: string;
  label: string;
  /** Shorter text for the pill and chip once chosen. */
  short?: string;
}

const RATINGS: Option[] = [
  { value: '4.5', label: '4.5 and above', short: '4.5+' },
  { value: '4', label: '4.0 and above', short: '4.0+' },
];

/** "$10,000 – $49,999" → "$10k–$49k" for pills and chips. */
function compactMoney(label: string): string {
  return label
    .replace(/\$(\d{1,3}),000,000/g, '$$$1M')
    .replace(/\$(\d{1,3}),(\d)99/g, (_m, a: string) => `$${a}k`)
    .replace(/\$(\d{1,3}),000/g, '$$$1k')
    .replace(/\s*–\s*/g, '–')
    .replace('/hr', '');
}

const GROUPS: Array<{ key: Exclude<FilterKey, 'country' | 'verified' | 'q'>; title: string; pill: string; options: Option[] }> = [
  { key: 'budget', title: 'Your project budget', pill: 'Budget', options: BUDGETS.map((b) => ({ value: b.value, label: b.label, short: compactMoney(b.label) })) },
  { key: 'hourlyRate', title: 'Hourly rate', pill: 'Hourly rate', options: HOURLY_RATES.map((r) => ({ value: r.value, label: r.label, short: compactMoney(r.label) })) },
  { key: 'teamSize', title: 'Team size', pill: 'Team size', options: TEAM_SIZES.map((t) => ({ value: t.value, label: t.label, short: t.label.replace(' people', '') })) },
  { key: 'industry', title: 'Industry focus', pill: 'Industry', options: INDUSTRIES.map((i) => ({ value: i, label: i })) },
  { key: 'minRating', title: 'Client rating', pill: 'Rating', options: RATINGS },
];

export function DirectoryFilters({
  countries,
  showSearch,
  showLocation = true,
  total,
}: {
  countries: CountryFacet[];
  showSearch: boolean;
  /** Location pages already fix the place, so they hide this filter. */
  showLocation?: boolean;
  /** Companies matching the current filters. */
  total: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [sheetOpen, setSheetOpen] = useState(false);

  function push(next: URLSearchParams) {
    next.delete('page');
    showListTop();
    startNavigationProgress();
    startTransition(() => router.push(`${pathname}${next.size ? `?${next}` : ''}`, { scroll: false }));
  }

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    push(next);
  }

  function applyMany(values: Partial<Record<FilterKey, string>>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    push(next);
  }

  function clearAll() {
    const next = new URLSearchParams(params.toString());
    FILTER_KEYS.forEach((key) => next.delete(key));
    setQ('');
    push(next);
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
    update('q', q.trim().length >= 2 ? q.trim() : '');
  }

  const countryOptions: Option[] = countries.map((c) => ({ value: c.countryCode, label: `${c.country} (${c.count})`, short: c.country }));
  const verified = params.get('verified') === 'true';
  const sort = params.get('sort') ?? 'recommended';

  const chips: Array<{ key: FilterKey; label: string; value: string }> = [];
  const country = params.get('country');
  if (showLocation && country) chips.push({ key: 'country', label: 'Location', value: countryOptions.find((o) => o.value === country)?.short ?? country });
  for (const group of GROUPS) {
    const value = params.get(group.key);
    const option = group.options.find((o) => o.value === value);
    if (option) chips.push({ key: group.key, label: group.pill, value: option.short ?? option.label });
  }
  if (verified) chips.push({ key: 'verified', label: 'Verified', value: 'only' });
  const query = params.get('q');
  if (query) chips.push({ key: 'q', label: 'Search', value: `“${query}”` });
  const sheetCount = chips.filter((chip) => chip.key !== 'verified' && chip.key !== 'q').length;

  return (
    <div aria-busy={pending}>
      <div
        className={`rounded-[1.375rem] border border-line bg-surface/95 p-2.5 shadow-[0_1px_2px_rgb(23_49_59/0.04),0_12px_30px_-20px_rgb(23_49_59/0.25)] transition-opacity sm:p-3 ${pending ? 'opacity-80' : ''}`}
      >
        {showSearch && (
          <form onSubmit={onSearch} role="search" className="mb-2.5 flex">
            <label htmlFor="directory-q" className="sr-only">
              Search companies by name
            </label>
            <span className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-faint" aria-hidden="true" />
              <input
                id="directory-q"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Search by company name or keyword"
                className="h-11 w-full min-w-0 rounded-l-[14px] border border-r-0 border-line-strong bg-paper pr-3.5 pl-10 text-[14px] outline-none transition focus:border-accent focus:bg-surface focus:ring-4 focus:ring-accent/15"
              />
            </span>
            <button type="submit" className="h-11 shrink-0 cursor-pointer rounded-r-[14px] bg-ink px-4 text-sm font-semibold text-paper hover:bg-night-soft">
              Search
            </button>
          </form>
        )}

        {/* Desktop: one row of pills. */}
        <div className="hidden items-center gap-1.5 lg:flex">
          {showLocation && <LocationPicker options={countryOptions} value={country ?? ''} onChange={(v) => update('country', v)} />}
          {showLocation && <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />}
          {GROUPS.map((group) => (
            <FilterPill key={group.key} group={group} value={params.get(group.key) ?? ''} onChange={(v) => update(group.key, v)} />
          ))}
          <VerifiedSwitch on={verified} onChange={(on) => update('verified', on ? 'true' : '')} label="Verified" />
          <div className="ml-auto">
            <SortPicker value={sort} onChange={(v) => update('sort', v === 'recommended' ? '' : v)} />
          </div>
        </div>

        {/* Phone and tablet: location, then Filters, Sort and Verified. */}
        <div className="lg:hidden">
          {showLocation && (
            <div className="listing-mloc mb-2">
              <LocationPicker options={countryOptions} value={country ?? ''} onChange={(v) => update('country', v)} wide />
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="inline-flex h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold text-ink"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Filters
              {sheetCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] text-white">{sheetCount}</span>}
            </button>
            <div className="min-w-0 flex-1">
              <SortPicker value={sort} onChange={(v) => update('sort', v === 'recommended' ? '' : v)} compact />
            </div>
            <VerifiedSwitch on={verified} onChange={(on) => update('verified', on ? 'true' : '')} />
          </div>
        </div>

        <div className="listing-chips mt-2.5 flex items-center gap-2 overflow-x-auto border-t border-dashed border-line-strong pt-2.5 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible [&::-webkit-scrollbar]:hidden">
          {chips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex h-8 shrink-0 items-center gap-2 rounded-full bg-brand-tint pr-1.5 pl-3 text-[12.5px] font-semibold text-brand-strong motion-safe:animate-[chip-in_.3s_ease_both]"
            >
              <span className="font-medium opacity-70">{chip.label}</span>
              {chip.value}
              <button
                type="button"
                onClick={() => {
                  if (chip.key === 'q') setQ('');
                  update(chip.key, '');
                }}
                aria-label={`Remove ${chip.label} filter`}
                className="grid size-[22px] cursor-pointer place-items-center rounded-full bg-surface text-brand hover:bg-brand hover:text-white"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          {chips.length > 0 && (
            <button type="button" onClick={clearAll} className="shrink-0 cursor-pointer text-[12.5px] font-bold text-accent underline underline-offset-4 hover:text-brand">
              Clear all
            </button>
          )}
          <p className="ml-auto shrink-0 pr-1 text-[13px] text-ink-faint" aria-live="polite">
            {total === 0 ? (
              'No companies match yet'
            ) : (
              <>
                <b className="mr-1 font-display text-[17px] font-semibold text-ink">{total.toLocaleString('en-IN')}</b>
                {total === 1 ? 'company found' : 'companies found'}
              </>
            )}
          </p>
        </div>
      </div>

      {sheetOpen && (
        <FilterSheet
          countries={showLocation ? countryOptions : []}
          initial={Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) ?? ''])) as Record<FilterKey, string>}
          onClose={() => setSheetOpen(false)}
          onApply={(values) => {
            setSheetOpen(false);
            applyMany(values);
          }}
        />
      )}
    </div>
  );
}

/**
 * When a filter changes while the visitor is down the list, bring the top of the list up under
 * the pinned bar. The page keeps its scroll position on a filter change, so a shorter result
 * would otherwise leave them looking at the footer.
 */
function showListTop() {
  const anchor = document.getElementById('companies');
  const bar = document.querySelector<HTMLElement>('.listing-bar');
  if (!anchor || !bar) return;
  const barBottom = bar.getBoundingClientRect().bottom;
  const listTop = anchor.getBoundingClientRect().top;
  if (listTop >= barBottom) return;
  window.scrollTo({ top: window.scrollY + listTop - barBottom - 8, behavior: 'instant' });
}

/** Closes a popover on outside click or Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);
  return ref;
}

const pillBase =
  'inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border pr-3 pl-3.5 text-[13.5px] font-semibold transition duration-200 hover:-translate-y-px focus-visible:ring-4 focus-visible:ring-accent/15 motion-reduce:transform-none';

function FilterPill({ group, value, onChange }: { group: (typeof GROUPS)[number]; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const id = useId();
  const chosen = group.options.find((o) => o.value === value);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        className={`${pillBase} ${chosen ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:border-ink'} ${open ? 'ring-4 ring-accent/15' : ''}`}
      >
        {group.pill}
        {chosen && <span className="font-medium opacity-80">{chosen.short ?? chosen.label}</span>}
        <ChevronDown className={`size-4 transition-transform duration-200 ${open ? 'rotate-180' : ''} ${chosen ? 'text-accent-soft' : 'text-ink-faint'}`} aria-hidden="true" />
      </button>
      {open && (
        <OptionList
          id={id}
          title={group.title}
          options={[{ value: '', label: `Any ${group.pill.toLowerCase()}` }, ...group.options]}
          value={value}
          onPick={(v) => {
            setOpen(false);
            onChange(v);
          }}
        />
      )}
    </div>
  );
}

function OptionList({ id, title, options, value, onPick, children }: { id: string; title: string; options: Option[]; value: string; onPick: (value: string) => void; children?: ReactNode }) {
  return (
    <div id={id} className="absolute top-[calc(100%+10px)] left-0 z-40 w-72 rounded-[18px] border border-line bg-surface p-2.5 shadow-[0_26px_50px_-20px_rgb(23_49_59/0.4)] motion-safe:animate-rise">
      <p className="px-2 pt-1.5 pb-2 text-[11px] font-bold tracking-[0.12em] text-ink-faint uppercase">{title}</p>
      {children}
      <ul role="listbox" aria-label={title} className="max-h-80 overflow-y-auto">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <li key={option.value || 'any'} role="option" aria-selected={selected}>
              <button
                type="button"
                onClick={() => onPick(option.value)}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-[11px] px-2.5 py-2.5 text-left text-sm transition-colors ${selected ? 'bg-accent-tint font-semibold text-ink' : 'text-ink-soft hover:bg-paper'}`}
              >
                <span className={`relative size-[18px] shrink-0 rounded-full border-2 ${selected ? 'border-accent after:absolute after:inset-[3px] after:rounded-full after:bg-accent' : 'border-line-strong'}`} aria-hidden="true" />
                {option.label}
              </button>
            </li>
          );
        })}
        {options.length === 0 && <li className="px-2.5 py-3 text-sm text-ink-faint">No match</li>}
      </ul>
    </div>
  );
}

function LocationPicker({ options, value, onChange, wide = false }: { options: Option[]; value: string; onChange: (value: string) => void; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const ref = useDismiss(open, () => setOpen(false));
  const id = useId();
  const chosen = options.find((o) => o.value === value);
  const needle = text.trim().toLowerCase();
  const shown = needle ? options.filter((o) => o.label.toLowerCase().includes(needle)) : options;
  return (
    <div ref={ref} className={`relative ${wide ? 'w-full' : 'w-48 xl:w-56'}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        className={`flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-[14px] border px-3.5 text-left text-sm transition ${open ? 'border-accent bg-surface ring-4 ring-accent/15' : 'border-line-strong bg-paper hover:border-ink/40'}`}
      >
        <MapPin className="size-[17px] shrink-0 text-accent" aria-hidden="true" />
        <span className={`truncate ${chosen ? 'font-semibold text-ink' : 'text-ink-faint'}`}>{chosen?.short ?? 'Any country'}</span>
        <ChevronDown className="ml-auto size-4 shrink-0 text-ink-faint" aria-hidden="true" />
      </button>
      {open && (
        <OptionList
          id={id}
          title="Company location"
          options={[...(needle ? [] : [{ value: '', label: 'Any country' }]), ...shown]}
          value={value}
          onPick={(v) => {
            setOpen(false);
            setText('');
            onChange(v);
          }}
        >
          <input
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Type a country"
            aria-label="Type a country"
            className="mb-2 h-10 w-full rounded-xl border border-line-strong bg-paper px-3 text-sm outline-none focus:border-accent focus:bg-surface"
          />
        </OptionList>
      )}
    </div>
  );
}

function SortPicker({ value, onChange, compact = false }: { value: string; onChange: (value: string) => void; compact?: boolean }) {
  return (
    <label className={`relative flex min-w-0 items-center ${compact ? 'h-[42px] rounded-full border border-line-strong bg-surface pr-6 pl-3' : 'h-11 rounded-[14px] bg-paper pr-9 pl-3.5'} cursor-pointer`}>
      <ArrowDownUp className={`size-4 shrink-0 text-ink-faint ${compact ? 'max-[400px]:hidden' : ''}`} aria-hidden="true" />
      <span className="sr-only">Sort by</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Sort by"
        className={`absolute inset-0 cursor-pointer appearance-none overflow-hidden bg-transparent text-ellipsis whitespace-nowrap ${compact ? 'pr-6 pl-9 text-[13px] max-[400px]:pl-3' : 'pr-9 pl-10 text-[13.5px]'} font-semibold text-ink outline-none focus-visible:ring-4 focus-visible:ring-accent/15 ${compact ? 'rounded-full' : 'rounded-[14px]'}`}
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className={`invisible truncate font-semibold whitespace-nowrap ${compact ? 'pl-2 text-[13px]' : 'pl-2.5 text-[13.5px]'}`}>
        {SORTS.find((s) => s.value === value)?.label ?? 'Recommended'}
      </span>
      <ChevronDown className={`pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-ink-faint ${compact ? 'right-2' : 'right-3'}`} aria-hidden="true" />
    </label>
  );
}

function VerifiedSwitch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Verified companies only"
      onClick={() => onChange(!on)}
      className={`inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border pr-3.5 pl-2 text-[13.5px] font-semibold whitespace-nowrap text-accent transition ${on ? 'border-accent/30 bg-accent-tint' : 'border-transparent bg-accent-tint/70 hover:border-accent/30'} max-lg:h-[42px] max-lg:pr-3`}
    >
      <span className={`relative h-[22px] w-[38px] rounded-full transition-colors duration-300 ${on ? 'bg-accent' : 'bg-[#c5d6dd]'}`} aria-hidden="true">
        <span className={`absolute top-[3px] left-[3px] size-4 rounded-full bg-white shadow transition-transform duration-300 ${on ? 'translate-x-4' : ''}`} />
      </span>
      <ShieldCheck className="size-4" aria-hidden="true" />
      {label}
    </button>
  );
}

/** Phone and tablet: every filter in a sheet from the bottom, applied together. */
function FilterSheet({
  countries,
  initial,
  onClose,
  onApply,
}: {
  countries: Option[];
  initial: Record<FilterKey, string>;
  onClose: () => void;
  onApply: (values: Partial<Record<FilterKey, string>>) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [countryText, setCountryText] = useState('');
  const titleId = useId();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const set = (key: FilterKey, value: string) => setDraft((d) => ({ ...d, [key]: value }));
  const needle = countryText.trim().toLowerCase();
  const countryShown = (needle ? countries.filter((c) => c.label.toLowerCase().includes(needle)) : countries).slice(0, 12);
  const chosenCountry = countries.find((c) => c.value === draft.country);
  if (chosenCountry && !countryShown.includes(chosenCountry)) countryShown.unshift(chosenCountry);

  const groups: Array<{ key: FilterKey; title: string; options: Option[] }> = GROUPS.map((g) => ({
    key: g.key,
    title: g.title,
    options: g.options.map((o) => ({ ...o, label: o.short ?? o.label })),
  }));

  return createPortal(
    <div className="fixed inset-0 z-[100] lg:hidden" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" aria-label="Close filters" onClick={onClose} className="absolute inset-0 cursor-default bg-night/45 motion-safe:animate-[fade-in_.25s_both]" />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-surface motion-safe:animate-[sheet-up_.4s_cubic-bezier(.2,.8,.2,1)_both]">
        <span className="mx-auto mt-2.5 mb-1 h-[5px] w-10 rounded-full bg-line-strong" aria-hidden="true" />
        <div className="flex items-center justify-between border-b border-line px-5 pt-1.5 pb-3">
          <h2 id={titleId} className="font-display text-xl font-semibold text-ink">
            Filters
          </h2>
          <button type="button" onClick={() => setDraft({ ...initial, country: '', budget: '', hourlyRate: '', teamSize: '', industry: '', minRating: '' })} className="cursor-pointer text-[13px] font-bold text-accent">
            Clear all
          </button>
        </div>
        <div className="overflow-y-auto px-5 pb-2">
          {countries.length > 0 && (
            <SheetGroup title="Company location" note={chosenCountry?.short}>
              <input
                value={countryText}
                onChange={(event) => setCountryText(event.target.value)}
                placeholder="Type a country"
                aria-label="Type a country"
                className="mb-2.5 h-10 w-full rounded-xl border border-line-strong bg-paper px-3 text-sm outline-none focus:border-accent focus:bg-surface"
              />
              <ChoiceRow options={[{ value: '', label: 'Anywhere' }, ...countryShown.map((c) => ({ ...c, label: c.short ?? c.label }))]} value={draft.country} onPick={(v) => set('country', v)} />
            </SheetGroup>
          )}
          {groups.map((group) => (
            <SheetGroup key={group.key} title={group.title}>
              <ChoiceRow options={[{ value: '', label: 'Any' }, ...group.options]} value={draft[group.key]} onPick={(v) => set(group.key, v)} />
            </SheetGroup>
          ))}
        </div>
        <div className="flex gap-2.5 border-t border-line px-5 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-10px_20px_-14px_rgb(23_49_59/0.25)]">
          <button type="button" onClick={onClose} className="h-12 cursor-pointer rounded-xl border border-line-strong px-5 text-sm font-semibold text-ink">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onApply({ country: draft.country, budget: draft.budget, hourlyRate: draft.hourlyRate, teamSize: draft.teamSize, industry: draft.industry, minRating: draft.minRating })}
            className="h-12 flex-1 cursor-pointer rounded-xl bg-brand text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgb(199_54_47/0.9)] hover:bg-brand-strong"
          >
            Show results
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function SheetGroup({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-line py-4 last:border-b-0">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="mb-2.5 flex justify-between text-[13px] font-bold text-ink">
        {title}
        {note && <span className="text-xs font-medium text-ink-faint">{note}</span>}
      </p>
      {children}
    </fieldset>
  );
}

function ChoiceRow({ options, value, onPick }: { options: Option[]; value: string; onPick: (value: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value || 'any'}
            type="button"
            aria-pressed={selected}
            onClick={() => onPick(option.value)}
            className={`h-9 cursor-pointer rounded-full border px-3.5 text-[13px] transition-colors ${selected ? 'border-ink bg-ink font-semibold text-white' : 'border-line-strong text-ink-soft hover:border-ink'}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

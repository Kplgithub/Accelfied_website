'use client';

import { Building2, ChevronDown, MapPinned, MessageSquareQuote, Quote, Wallet } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

/** The newest published review's results, two lines with "Read more". */
export function CardQuote({ text, author }: { text: string; author: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [clamped, setClamped] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setClamped(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <figure className="relative z-10 mt-3.5 rounded-2xl bg-gradient-to-br from-[#f6fafb] to-[#f1f6f8] py-2.5 pr-4 pl-10 text-[13px] leading-relaxed text-ink-soft @md:pl-[42px] @md:text-[13.5px]">
      <Quote className="absolute top-2.5 left-3 size-[18px] text-accent/55" aria-hidden="true" />
      <figcaption className="text-[11px] font-bold tracking-[0.12em] text-ink-faint uppercase">What a client says</figcaption>
      <blockquote>
        <p ref={ref} className={open ? '' : 'line-clamp-2'}>
          {text}
        </p>
      </blockquote>
      <div className="flex flex-wrap items-center gap-x-3">
        {author && <span className="text-xs text-ink-faint">{author}</span>}
        {(clamped || open) && (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            className="cursor-pointer text-[13px] font-semibold text-accent hover:text-brand"
          >
            {open ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>
    </figure>
  );
}

export interface Highlight {
  key: string;
  tone: 'brand' | 'accent' | 'night' | 'saffron';
  icon: 'reviews' | 'industries' | 'cost' | 'locations';
  value: string;
  label: string;
  detail: string;
  tags?: string[];
}

const ICONS = { reviews: MessageSquareQuote, industries: Building2, cost: Wallet, locations: MapPinned };
const TONES = { brand: 'bg-brand', accent: 'bg-accent', night: 'bg-night', saffron: 'bg-saffron' };

/** Tiles under the card. Tap one to see where the number comes from. */
export function CardHighlights({ items }: { items: Highlight[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const baseId = useId();

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== 'Escape') return;
      if (event instanceof MouseEvent && root.current?.contains(event.target as Node)) return;
      setOpen(null);
    };
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const openItem = items.find((item) => item.key === open);

  return (
    <div ref={root} className="card-highlights relative z-20 rounded-b-[1.3rem] border-t border-line px-4 pt-2 pb-3 @md:px-6">
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] @md:-mx-6 @md:px-6 @3xl:mx-0 @3xl:grid @3xl:grid-cols-4 @3xl:overflow-visible @3xl:px-0 [&::-webkit-scrollbar]:hidden">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const isOpen = open === item.key;
          const panelId = `${baseId}-${item.key}`;
          return (
            <div key={item.key} className="relative min-w-[72%] snap-start @md:min-w-[46%] @3xl:min-w-0">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : item.key)}
                aria-expanded={isOpen}
                aria-controls={`${panelId} ${panelId}-row`}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-[14px] border px-2.5 py-2 text-left transition duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:bg-paper motion-reduce:transform-none ${
                  isOpen ? 'border-accent bg-accent-tint' : 'border-line bg-surface'
                }`}
              >
                <span className={`grid size-[34px] shrink-0 place-items-center rounded-[10px] text-white ${TONES[item.tone]}`}>
                  <Icon className="size-[17px]" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block truncate font-display text-base leading-tight font-semibold text-ink">{item.value}</strong>
                  <small className="block truncate text-xs text-ink-faint">{item.label}</small>
                </span>
                <ChevronDown className={`size-4 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-accent' : 'text-ink-faint'}`} aria-hidden="true" />
              </button>
              {/* Wide cards: the panel opens in the page flow under its own tile, so the card grows to fit it. */}
              {isOpen && <HighlightPanel id={panelId} item={item} className="mt-2 hidden @3xl:block" />}
            </div>
          );
        })}
      </div>
      {/* Narrow cards scroll the tiles sideways, so the panel opens full width under the row instead. */}
      {openItem && <HighlightPanel id={`${baseId}-${openItem.key}-row`} item={openItem} className="mt-2.5 @3xl:hidden" />}
    </div>
  );
}

function HighlightPanel({ id, item, className }: { id: string; item: Highlight; className: string }) {
  return (
    <div
      id={id}
      role="region"
      aria-label={`${item.value} ${item.label}`}
      className={`rounded-2xl border border-line bg-surface p-3.5 text-[13px] leading-relaxed text-ink-soft shadow-[0_12px_24px_-18px_rgb(23_49_59/0.35)] motion-safe:animate-rise ${className}`}
    >
      {item.detail}
      {item.tags && item.tags.length > 0 && (
        <span className="mt-2 flex flex-wrap gap-1.5">
          {item.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-paper px-2.5 py-0.5 text-xs font-medium text-ink-soft">
              {tag}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

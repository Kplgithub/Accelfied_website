'use client';

import { ArrowRight, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { MenuGroup } from '@/lib/listing';

/** The intro under the title: about three lines, then "Read more" opens the rest. */
export function ListingIntro({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(true);
  const id = useId();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setLong(el.scrollHeight > el.clientHeight + 4 || open);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [open]);

  return (
    <div className="mt-4 max-w-[42rem]">
      <div
        ref={ref}
        id={id}
        className={`listing-intro relative overflow-hidden text-[15px] leading-[1.7] text-ink-soft transition-[max-height] duration-500 sm:text-base ${
          open ? 'max-h-[80em]' : 'max-h-[6.8em] sm:max-h-[5.1em]'
        } ${long && !open ? 'after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[2.2em] after:bg-gradient-to-b after:from-transparent after:to-[#f3f7f9]' : ''}`}
      >
        {children}
      </div>
      {long && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={id}
          className="mt-1 inline-flex cursor-pointer items-center gap-1.5 text-sm font-bold text-accent hover:text-brand"
        >
          <ChevronDown className={`size-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
          {open ? 'Read less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

/**
 * Tabs and filter bar that pin under the site header while the list scrolls. Once pinned, the
 * bar drops its extra rows (location box on phone, applied chips) to keep the list in view.
 *
 * The rows it drops are given back as an empty spacer under the bar, so the bar and spacer take
 * the same room in the page whether pinned or not. Without that, the list moved up as the bar
 * pinned, the browser's scroll anchoring pulled the page back, the bar unpinned again and the
 * page shook while scrolling.
 */
export function ListingBar({ tabs, children }: { tabs: ReactNode; children: ReactNode }) {
  const sentinel = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const spacer = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const stuckRef = useRef(false);
  const fullHeight = useRef(0);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    // The site header is 65px tall, 114px from lg up with the category row.
    const wide = window.matchMedia('(min-width: 1024px)');
    let observer: IntersectionObserver | undefined;
    const watch = () => {
      observer?.disconnect();
      const header = wide.matches ? 115 : 66;
      observer = new IntersectionObserver(([entry]) => setStuck(!entry!.isIntersecting && entry!.boundingClientRect.top < header + 10), {
        rootMargin: `-${header}px 0px 0px 0px`,
      });
      observer.observe(el);
    };
    watch();
    wide.addEventListener('change', watch);
    return () => {
      wide.removeEventListener('change', watch);
      observer?.disconnect();
    };
  }, []);

  // Keep the room the bar takes in the page the same, pinned or not.
  useLayoutEffect(() => {
    const el = bar.current;
    const space = spacer.current;
    if (!el || !space) return;
    stuckRef.current = stuck;
    const fit = () => {
      const height = el.offsetHeight;
      if (!stuckRef.current) {
        fullHeight.current = height;
        space.style.height = '';
      } else {
        space.style.height = `${Math.max(0, fullHeight.current - height)}px`;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [stuck]);

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="h-px" />
      <div ref={bar} data-stuck={stuck ? '' : undefined} className="listing-bar sticky top-[65px] z-30 isolate lg:top-[114px]">
        <div className="listing-tabs relative">{tabs}</div>
        <div className={stuck ? 'py-2' : 'py-3'}>{children}</div>
      </div>
      <div ref={spacer} aria-hidden="true" className="listing-spacer" />
    </>
  );
}

/** "Locations" tab: every state, city and country page for this list, in one menu. Links stay in the page for search engines. */
export function LocationsMenu({ groups }: { groups: MenuGroup[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== 'Escape') return;
      if (event instanceof MouseEvent && ref.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div ref={ref} className="static sm:relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        className={`listing-tab inline-flex cursor-pointer items-center gap-1.5 ${open ? 'text-ink' : ''}`}
      >
        Locations
        <ChevronDown className={`size-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <nav
        id={id}
        aria-label="Locations"
        className={`absolute inset-x-4 top-[calc(100%+6px)] z-50 max-h-[min(70vh,32rem)] overflow-y-auto rounded-[18px] border border-line bg-surface p-4 shadow-[0_24px_44px_-20px_rgb(23_49_59/0.35)] sm:inset-x-auto sm:left-0 sm:w-[min(44rem,calc(100vw-3rem))] sm:p-5 motion-safe:animate-[fade-in_.2s_ease] ${
          open ? 'block' : 'hidden'
        }`}
      >
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="mb-1.5 text-[10.5px] font-bold tracking-[0.14em] text-ink-faint uppercase">{group.title}</p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} prefetch={false} className="block py-1 text-sm font-medium text-ink hover:text-brand">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <Link href="/services" className="mt-4 flex items-center gap-1.5 border-t border-line pt-3 text-sm font-bold text-accent hover:text-brand">
          Browse all services <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </nav>
    </div>
  );
}

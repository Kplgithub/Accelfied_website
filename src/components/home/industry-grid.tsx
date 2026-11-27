import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { Reveal } from '@/components/motion/reveal';
import { INDUSTRIES } from '@/lib/labels';
import { INDUSTRY_ART } from './industry-art';

const TINTS = {
  red: 'bg-[linear-gradient(160deg,#fbeceb,#f6d9d6)]',
  blue: 'bg-[linear-gradient(160deg,#e3f0f5,#cfe5ee)]',
  teal: 'bg-[linear-gradient(160deg,#e8eef0,#d5e0e4)]',
} as const;

/** Every industry as a picture card linking to companies that have worked in it. */
export function IndustryGrid() {
  const industries = INDUSTRIES.filter((industry) => industry !== 'Other');
  return (
    <ul className="mt-8 grid grid-cols-2 gap-2.5 sm:mt-12 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 xl:grid-cols-7">
      {industries.map((industry, index) => {
        const art = INDUSTRY_ART[industry];
        return (
          <Reveal as="li" key={industry} delay={(index % 7) * 45} className="h-full min-w-0">
            <Link
              href={`/agencies?industry=${encodeURIComponent(industry)}`}
              className="industry-card group flex h-full flex-col rounded-2xl border border-line bg-surface p-1.5 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1.5 hover:border-accent/35 hover:shadow-[var(--shadow-lift)] sm:rounded-[20px] sm:p-2"
            >
              <span className={`industry-art relative block aspect-[4/3] overflow-hidden rounded-[11px] sm:rounded-[14px] ${art ? TINTS[art.tint] : TINTS.blue}`}>
                {art ? (
                  <svg
                    viewBox="0 0 200 130"
                    aria-hidden="true"
                    focusable="false"
                    className="absolute inset-0 z-[1] size-full transition-transform duration-500 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:-translate-y-0.5 group-hover:scale-[1.08]"
                    dangerouslySetInnerHTML={{ __html: art.svg }}
                  />
                ) : null}
              </span>
              <span className="flex min-h-12 items-start justify-between gap-2 px-1 pt-2.5 pb-1 sm:min-h-14 sm:px-1.5 sm:pt-3">
                <span className="min-w-0 text-[13.5px] leading-snug font-medium hyphens-auto text-ink transition-colors duration-300 group-hover:text-brand sm:text-[14.5px]" lang="en">
                  {industry}
                </span>
                <ArrowUpRight className="mt-0.5 hidden size-4 shrink-0 -translate-x-1 translate-y-1 text-brand opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 sm:block" aria-hidden="true" />
              </span>
            </Link>
          </Reveal>
        );
      })}
    </ul>
  );
}

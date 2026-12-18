'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

type ReviewSection = { title: string; text: string };

/**
 * The written part of a review. Each section is clamped to two lines until the reader asks for the whole
 * review. The full text stays in the page (only hidden by CSS), so search engines still see all of it.
 * The "Read full review" button only appears when something is actually cut off.
 */
export function ReviewBody({ sections }: { sections: ReviewSection[] }) {
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyId = useId();

  const measure = useCallback(() => {
    const root = rootRef.current;
    if (!root || expanded) return;
    const paragraphs = root.querySelectorAll<HTMLElement>('[data-review-text]');
    setOverflowing(Array.from(paragraphs).some((p) => p.scrollHeight > p.clientHeight + 1));
  }, [expanded]);

  useEffect(() => {
    measure();
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <>
      <div ref={rootRef} id={bodyId} className="mt-5 space-y-4 text-[15px] leading-relaxed text-ink">
        {sections.map((section) => (
          <section key={section.title}>
            <h4 className="text-sm font-semibold text-ink">{section.title}</h4>
            <p data-review-text className={`mt-1 whitespace-pre-line text-ink-soft ${expanded ? '' : 'line-clamp-2'}`}>
              {section.text}
            </p>
          </section>
        ))}
      </div>
      {(overflowing || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={bodyId}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-accent px-4 py-2 text-sm font-semibold text-accent transition-colors hover:bg-accent-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {expanded ? 'Show less' : 'Read full review'}
          {expanded ? <ChevronUp className="size-4" aria-hidden="true" /> : <ChevronDown className="size-4" aria-hidden="true" />}
        </button>
      )}
    </>
  );
}

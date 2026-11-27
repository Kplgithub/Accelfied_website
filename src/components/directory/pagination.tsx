import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export function Pagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const last = Math.min(totalPages, 100);
  const pages = new Set([1, last, page - 1, page, page + 1].filter((p) => p >= 1 && p <= last));
  const list = [...pages].sort((a, b) => a - b);

  const cell = 'inline-flex h-10 min-w-10 items-center justify-center rounded-xl px-2 text-sm font-semibold transition-colors';
  const step = 'inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold sm:px-3.5';
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1 sm:gap-1.5">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className={`${step} border-line-strong bg-surface text-ink-soft hover:border-ink hover:text-ink`} aria-label="Previous page">
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </Link>
      ) : (
        <span className={`${step} border-line text-ink-faint/60`} aria-hidden="true">
          <ArrowLeft className="size-4" />
          <span className="hidden sm:inline">Previous</span>
        </span>
      )}
      {list.map((p, index) => (
        <span key={p} className="flex items-center gap-1 sm:gap-1.5">
          {index > 0 && p - list[index - 1]! > 1 && <span className="px-1 text-ink-faint">…</span>}
          <Link
            href={hrefFor(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`${cell} ${p === page ? 'bg-night text-white' : 'text-ink-soft hover:bg-surface hover:text-ink'}`}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < last ? (
        <Link href={hrefFor(page + 1)} rel="next" className={`${step} border-line-strong bg-surface text-ink-soft hover:border-ink hover:text-ink`} aria-label="Next page">
          <span className="hidden sm:inline">Next</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={`${step} border-line text-ink-faint/60`} aria-hidden="true">
          <span className="hidden sm:inline">Next</span>
          <ArrowRight className="size-4" />
        </span>
      )}
    </nav>
  );
}

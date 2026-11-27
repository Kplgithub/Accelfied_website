'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

export interface FooterColumn {
  title: string;
  links: Array<{ href: string; label: string }>;
}

/** Wide screens show every column open; phones fold them into +/- rows so the footer stays short. */
const WIDE = '(min-width: 640px)';

/*
 * Columns are <details> so phones can fold them without hiding links from search engines:
 * every link stays in the page HTML. They render open, so wide screens never shift, and
 * fold on phones once the page loads (the footer is far below the first screen).
 */
export function FooterColumns({ columns }: { columns: FooterColumn[] }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = window.matchMedia(WIDE);
    const sync = () => ref.current?.querySelectorAll('details').forEach((item) => (item.open = media.matches));
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  return (
    <nav ref={ref} aria-label="Footer" className="footer-columns grid sm:grid-cols-4 sm:gap-6">
      {columns.map((column) => (
        <details key={column.title} open>
          <summary
            onClick={(event) => {
              if (window.matchMedia(WIDE).matches) event.preventDefault();
            }}
          >
            {column.title}
          </summary>
          <ul className="mt-3 space-y-2 max-sm:pb-3">
            {column.links.map((link) => (
              <li key={link.href + link.label}>
                <Link prefetch={false} href={link.href} className="footer-link text-sm">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </nav>
  );
}

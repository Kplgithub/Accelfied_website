import Link from 'next/link';
import type { ReactNode } from 'react';
import { CompanyCard } from '@/components/company/company-card';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { getCardInsights, getCompanies, getCountryFacets, getSponsored, LISTING_PAGE_SIZE, type DirectoryQuery } from '@/lib/data';
import { hasActiveFilters } from '@/lib/directory';
import { SITE_URL } from '@/lib/site';
import { JsonLd } from '@/components/seo/json-ld';
import { DirectoryFilters } from './directory-filters';
import { Pagination } from './pagination';
import { ListImpressions } from '../tracking/list-impressions';
import { CompanyListSkeleton } from '@/components/skeleton/public';
import { ListingBar } from '@/components/listing/listing-client';

/** Query keys that come from the page address itself, not from the filter bar. */
type FixedKey = 'service' | 'country' | 'city';

export async function DirectoryResults({
  query,
  basePath,
  fixed = ['service'],
  tabs,
}: {
  query: DirectoryQuery;
  basePath: string;
  fixed?: FixedKey[];
  /** Listing tabs pinned above the filter bar; gets the number of companies found. */
  tabs?: (total: number) => ReactNode;
}) {
  const placeFixed = fixed.includes('country');
  const filtered = hasActiveFilters(placeFixed ? { ...query, country: undefined, city: undefined } : query);
  // Sponsored places sit on top of a page as it first opens: first page, no filters.
  const showSponsored = Boolean(query.service) && !filtered && (query.page ?? 1) === 1;
  const [page, countries, sponsored] = await Promise.all([
    getCompanies(query, LISTING_PAGE_SIZE),
    placeFixed ? Promise.resolve([]) : getCountryFacets(query.service),
    showSponsored ? getSponsored(query.service!, placeFixed ? query.country : undefined, placeFixed ? query.city : undefined) : Promise.resolve([]),
  ]);
  const insights = await getCardInsights([...sponsored, ...page.items].map((company) => company.id));

  const hrefFor = (target: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if ((fixed as string[]).includes(key) || key === 'page' || value === undefined) continue;
      params.set(key, Array.isArray(value) ? value.join(',') : String(value));
    }
    if (target > 1) params.set('page', String(target));
    return `${basePath}${params.size ? `?${params}` : ''}`;
  };

  return (
    <>
      {page.page === 1 && page.items.length > 0 && <JsonLd data={itemListLd(page.items)} />}
      {tabs ? (
        <ListingBar tabs={tabs(page.total)}>
          <DirectoryFilters countries={countries} showSearch={!query.service} showLocation={!placeFixed} total={page.total} />
        </ListingBar>
      ) : (
        <DirectoryFilters countries={countries} showSearch={!query.service} showLocation={!placeFixed} total={page.total} />
      )}
      <span id="companies" className="listing-anchor block" aria-hidden="true" />
      {sponsored.length > 0 && (
        <section aria-labelledby="sponsored-heading" className="mt-6">
          <h2 id="sponsored-heading" className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-[0.12em] text-ink-soft uppercase">
            Sponsored
            <Link href="/get-verified#sponsored" className="text-xs font-normal tracking-normal text-ink-faint normal-case hover:text-accent hover:underline">
              What is this?
            </Link>
          </h2>
          <div className="grid gap-5">
            {sponsored.map((company) => (
              <CompanyCard key={company.id} company={company} highlightService={query.service} sponsored insights={insights[company.id]} />
            ))}
          </div>
        </section>
      )}
      {page.items.length > 0 ? (
        <>
          <div className={`${sponsored.length ? 'mt-5' : 'mt-6'} grid gap-5`}>
            {page.items.map((company) => (
              <CompanyCard key={company.id} company={company} highlightService={query.service} insights={insights[company.id]} />
            ))}
          </div>
          <Pagination page={page.page} totalPages={page.totalPages} hrefFor={hrefFor} />
          <PageRange page={page.page} limit={page.limit} shown={page.items.length} total={page.total} />
          <ListImpressions slugs={page.items.map((company) => company.slug)} offset={(page.page - 1) * page.limit} />
        </>
      ) : (
        <div className="mt-4">
          <EmptyState
            title={filtered ? 'Nothing matches these filters' : 'No companies listed here yet'}
            action={<ButtonLink href="/get-listed">List your company</ButtonLink>}
          >
            {filtered
              ? 'Try removing a filter or widening the location.'
              : 'Be the first company in this category. Listing is free and takes a few minutes.'}
          </EmptyState>
        </div>
      )}
    </>
  );
}

/** "Showing 1–50 of 91 companies" under the page numbers. */
export function PageRange({ page, limit, shown, total }: { page: number; limit: number; shown: number; total: number }) {
  if (total <= shown) return null;
  const from = (page - 1) * limit + 1;
  return (
    <p className="mt-3 text-center text-[12.5px] text-ink-faint">
      Showing {from.toLocaleString('en-IN')}–{(from + shown - 1).toLocaleString('en-IN')} of {total.toLocaleString('en-IN')} companies
    </p>
  );
}

/** The companies shown, in order, so search engines can read the ranking as a list. */
function itemListLd(items: Array<{ slug: string; name: string }>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((company, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${SITE_URL}/profile/${company.slug}`,
      name: company.name,
    })),
  };
}

export function DirectorySkeleton() {
  return <CompanyListSkeleton />;
}

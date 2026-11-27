import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { JsonLd, breadcrumbLd } from '@/components/seo/json-ld';
import { Container } from '@/components/ui/container';
import { countryName } from '@/lib/countries';
import { CompanyCard } from '@/components/company/company-card';
import { ListingBar } from '@/components/listing/listing-client';
import { ListingBelow, ListingHero, ListingTabs } from '@/components/listing/listing-parts';
import { getCardInsights, getRatingsUpdatedAt, getService, getStateCompanies, LISTING_PAGE_SIZE } from '@/lib/data';
import { pageParam } from '@/lib/page-param';
import { parseDirectoryParams } from '@/lib/directory';
import { placeListing, placeSummary, type ListingContent } from '@/lib/listing';
import { findPlace, findStatePlace, placeName, placePath, placeUrl, stateLinks } from '@/lib/places';
import { SITE_URL } from '@/lib/site';
import type { Service, ServicePlace } from '@/lib/types';
import { DirectoryResults, DirectorySkeleton, PageRange } from './directory-results';
import { Pagination } from './pagination';
import { HeroSkeleton } from '@/components/skeleton/public';

export interface PlaceParams {
  service: string;
  country: string;
  city?: string;
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Resolves the address to a real service and place, or null when either does not exist. */
export async function resolvePlace(params: PlaceParams): Promise<{ service: Service; place: ServicePlace } | null> {
  const [service, found] = await Promise.all([getService(params.service), findPlace(params.service, params.country, params.city)]);
  // The city level also holds India's state pages (/agencies/<service>/india/rajasthan); a city wins when both exist.
  const place = found ?? (params.city ? await findStatePlace(params.service, params.country, params.city) : null);
  return service && place ? { service, place } : null;
}

export function placeHeading(service: Service, place: ServicePlace): string {
  return `Best ${service.name} Companies in ${placeName(place)}`;
}

export { placeSummary };

export function LocationLanding({ params, searchParams }: { params: Promise<PlaceParams>; searchParams: SearchParams }) {
  return (
    <Suspense fallback={<LandingSkeleton />}>
      <Landing params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Landing({ params, searchParams }: { params: Promise<PlaceParams>; searchParams: SearchParams }) {
  const resolved = await resolvePlace(await params);
  if (!resolved) notFound();
  const { service, place } = resolved;
  const country = { ...place, city: '', citySlug: '', kind: undefined };
  const [{ state }, content, updatedAt] = await Promise.all([stateLinks(service.slug, place), placeListing(service, place), getRatingsUpdatedAt()]);
  const crumbs = [
    { name: 'Services', url: `${SITE_URL}/services` },
    { name: service.name, url: `${SITE_URL}/agencies/${service.slug}` },
    { name: countryName(place.countryCode), url: placeUrl(country) },
    ...(state ? [{ name: state.city, url: placeUrl(state) }] : []),
    ...(place.city ? [{ name: place.city, url: placeUrl(place) }] : []),
  ];
  const where = placeName(place);

  return (
    <>
      <JsonLd data={breadcrumbLd(crumbs)} />
      <ListingHero
        crumbs={crumbs.map((crumb) => ({ name: crumb.name, href: crumb.url.slice(SITE_URL.length) }))}
        lead={`Best ${service.name} companies in`}
        place={where}
        intro={content.intro}
        stats={{ companies: place.companies, companiesLabel: `companies in ${where}`, reviews: place.reviews, rating: place.rating }}
        updatedAt={updatedAt}
        sealService={service.name}
        sealWhere={where}
      />
      <Container className="pb-12">
        <Suspense fallback={<DirectorySkeleton />}>
          <Results place={place} searchParams={searchParams} content={content} />
        </Suspense>
        <ListingBelow content={content} service={service.name} />
      </Container>
    </>
  );
}

async function Results({ place, searchParams, content }: { place: ServicePlace; searchParams: SearchParams; content: ListingContent }) {
  const tabs = (total: number) => <ListingTabs content={content} total={total} hasPosts={content.posts.length > 0} />;
  if (place.kind === 'state') return <StateResults place={place} searchParams={searchParams} tabs={tabs} />;
  const query = { ...parseDirectoryParams(await searchParams, place.service), country: place.countryCode, city: place.city || undefined };
  return <DirectoryResults query={query} basePath={placePath(place)} fixed={['service', 'country', 'city']} tabs={tabs} />;
}

function LandingSkeleton() {
  // At least a screen tall, so the footer does not jump when the page streams in.
  return (
    <div className="min-h-dvh">
      <HeroSkeleton />
      <Container className="py-10">
        <DirectorySkeleton />
      </Container>
    </div>
  );
}


/** State pages list companies from the state endpoint, with plain pagination (the filter bar works per city or country). */
async function StateResults({ place, searchParams, tabs }: { place: ServicePlace; searchParams: SearchParams; tabs: (total: number) => ReactNode }) {
  const page = await getStateCompanies({ state: place.citySlug, service: place.service, page: pageParam((await searchParams).page), limit: LISTING_PAGE_SIZE });
  const base = placePath(place);
  const insights = await getCardInsights(page.items.map((company) => company.id));
  return (
    <>
      {page.page === 1 && page.items.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: page.items.map((company, index) => ({ '@type': 'ListItem', position: index + 1, url: `${SITE_URL}/profile/${company.slug}`, name: company.name })),
          }}
        />
      )}
      <ListingBar tabs={tabs(page.total)}>
        <p className="rounded-[1.375rem] border border-line bg-surface px-4 py-3 text-[13px] text-ink-faint" aria-live="polite">
          <b className="mr-1 font-display text-[17px] font-semibold text-ink">{page.total.toLocaleString('en-IN')}</b>
          {page.total === 1 ? 'company found' : 'companies found'}
        </p>
      </ListingBar>
      <span id="companies" className="listing-anchor block" aria-hidden="true" />
      <div className="mt-3 grid gap-5">
        {page.items.map((company) => (
          <CompanyCard key={company.id} company={company} highlightService={place.service} insights={insights[company.id]} />
        ))}
      </div>
      <Pagination page={page.page} totalPages={page.totalPages} hrefFor={(target) => (target > 1 ? `${base}?page=${target}` : base)} />
      <PageRange page={page.page} limit={page.limit} shown={page.items.length} total={page.total} />
    </>
  );
}

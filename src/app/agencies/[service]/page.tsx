import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { DirectoryResults, DirectorySkeleton } from '@/components/directory/directory-results';
import { ListingBelow, ListingHero, ListingTabs } from '@/components/listing/listing-parts';
import { JsonLd, breadcrumbLd } from '@/components/seo/json-ld';
import { Container } from '@/components/ui/container';
import { getRatingsUpdatedAt, getService, getServiceGroups } from '@/lib/data';
import { parseDirectoryParams } from '@/lib/directory';
import { serviceListing, type ListingContent } from '@/lib/listing';
import { pagedCanonical } from '@/lib/page-param';
import { findPlace, listedServices } from '@/lib/places';
import { INDEX, NOINDEX } from '@/lib/robots';
import { SITE_URL } from '@/lib/site';
import { MAX_DESCRIPTION } from '@/lib/seo-text';
import { HeroSkeleton } from '@/components/skeleton/public';

export async function generateStaticParams() {
  const groups = await getServiceGroups();
  return groups.flatMap((group) => group.services.map((service) => ({ service: service.slug })));
}

export async function generateMetadata({ params, searchParams }: PageProps<'/agencies/[service]'>): Promise<Metadata> {
  const [service, listed] = await Promise.all([getService((await params).service), listedServices()]);
  if (!service) return { title: 'Service not found' };
  const { canonical, suffix } = await pagedCanonical(`/agencies/${service.slug}`, searchParams);
  return {
    title: `Best ${service.name} Companies in India${suffix}`,
    description: fitDescription(`Shortlist ${service.name.toLowerCase()} companies in India by checked client reviews, hourly rates and minimum budget.`, [
      ' Free to compare and free to send a brief.',
      ' Free to compare.',
    ]),
    alternates: { canonical },
    robots: listed.has(service.slug) ? INDEX : NOINDEX,
  };
}

/** Adds the longest ending that still fits in a search result description. */
function fitDescription(base: string, endings: string[]): string {
  return base + (endings.find((ending) => base.length + ending.length <= MAX_DESCRIPTION) ?? '');
}

export default function ServiceDirectoryPage({ params, searchParams }: PageProps<'/agencies/[service]'>) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <ServiceListing params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ServiceListing({ params, searchParams }: PageProps<'/agencies/[service]'>) {
  const service = await getService((await params).service);
  if (!service) notFound();
  const [content, india, updatedAt] = await Promise.all([serviceListing(service), findPlace(service.slug, 'india'), getRatingsUpdatedAt()]);
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: 'Services', url: `${SITE_URL}/services` },
          { name: service.group, url: `${SITE_URL}/services#${service.groupSlug}` },
          { name: service.name, url: `${SITE_URL}/agencies/${service.slug}` },
        ])}
      />
      <ListingHero
        crumbs={[
          { name: 'Services', href: '/services' },
          { name: service.group, href: `/services#${service.groupSlug}` },
          { name: service.name, href: `/agencies/${service.slug}` },
        ]}
        lead={`Best ${service.name} companies in`}
        place="India"
        intro={content.intro}
        stats={{ companies: india?.companies ?? 0, companiesLabel: 'companies in India', reviews: india?.reviews ?? 0, rating: india?.rating ?? 0 }}
        updatedAt={updatedAt}
        sealService={service.name}
        sealWhere="India"
      />
      <Container className="pb-12">
        <Suspense fallback={<DirectorySkeleton />}>
          <Results service={service.slug} searchParams={searchParams} content={content} />
        </Suspense>
        <ListingBelow content={content} service={service.name} />
      </Container>
    </>
  );
}

async function Results({ service, searchParams, content }: { service: string; searchParams: PageProps<'/agencies/[service]'>['searchParams']; content: ListingContent }) {
  const query = parseDirectoryParams(await searchParams, service);
  return (
    <DirectoryResults
      query={query}
      basePath={`/agencies/${service}`}
      tabs={(total) => <ListingTabs content={content} total={total} hasPosts={content.posts.length > 0} />}
    />
  );
}

function ListingSkeleton() {
  return (
    <div className="min-h-dvh">
      <HeroSkeleton />
      <Container className="py-10">
        <DirectorySkeleton />
      </Container>
    </div>
  );
}

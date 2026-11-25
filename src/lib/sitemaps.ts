import 'server-only';
import type { MetadataRoute } from 'next';
import { getServiceGroups, getServicePlaces, getSitemapPosts, profileSitemapIds } from './data';
import { landingLinks } from './landing';
import { getStatePlaces, isIndexable, listedServices, placeUrl } from './places';
import { SITE_URL } from './site';

/**
 * How the sitemaps fit together. /sitemap.xml is a sitemap index (the file to submit in Search Console)
 * that lists every child sitemap below. Each child stays under Google's 50,000 URL limit, and the
 * chunked ones grow to more files on their own as the directory grows.
 *
 * - /sitemaps/pages/sitemap.xml        main pages and the standalone guides (tools, comparisons, industries)
 * - /blog/sitemap/<n>.xml              blog posts
 * - /agencies/sitemap.xml              service, country, state and city pages (first chunk)
 * - /sitemaps/agencies/sitemap/<n>.xml further directory chunks, only once there are more than one chunk of them
 * - /profile/sitemap/<n>.xml           company profiles (chunked by the API)
 */
export const SITEMAP_CHUNK = 45_000;

type Entry = MetadataRoute.Sitemap[number];

/** Number of chunk files needed for `total` URLs; at least one so the file always exists. */
export function chunkCount(total: number): number {
  return Math.max(1, Math.ceil(total / SITEMAP_CHUNK));
}

/** One chunk of a list, or an empty list for an id that is not a whole number in range. */
export function chunk<T>(items: T[], id: number): T[] {
  if (!Number.isInteger(id) || id < 0) return [];
  return items.slice(id * SITEMAP_CHUNK, (id + 1) * SITEMAP_CHUNK);
}

/** Parses the `id` that Next.js passes to a chunked sitemap. */
export async function chunkId(id: Promise<string>): Promise<number> {
  const value = Number.parseInt(await id, 10);
  return Number.isInteger(value) && value >= 0 ? value : -1;
}

/** Public pages that are not generated from data: home, directory hubs, guides for companies, legal pages and the blog index. */
export function pageEntries(): MetadataRoute.Sitemap {
  const fixed: Array<[path: string, changeFrequency: Entry['changeFrequency'], priority: number]> = [
    ['', 'daily', 1],
    ['/services', 'weekly', 0.8],
    ['/agencies', 'daily', 0.8],
    ['/blog', 'daily', 0.6],
    ['/get-matched', 'monthly', 0.5],
    ['/get-listed', 'monthly', 0.5],
    ['/get-verified', 'monthly', 0.5],
    ['/how-reviews-work', 'monthly', 0.4],
    ['/company-faq', 'monthly', 0.4],
    ['/about', 'yearly', 0.3],
    ['/contact', 'yearly', 0.3],
    ['/privacy', 'yearly', 0.1],
    ['/terms', 'yearly', 0.1],
    ['/refund-policy', 'yearly', 0.1],
  ];
  return [
    ...fixed.map(([path, changeFrequency, priority]) => ({ url: `${SITE_URL}${path}`, changeFrequency, priority })),
    ...landingLinks().map((page) => ({ url: `${SITE_URL}${page.path}`, lastModified: page.reviewed, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ];
}

/** Every published blog post (company stories included). */
export async function blogEntries(): Promise<MetadataRoute.Sitemap> {
  const posts = await getSitemapPosts();
  return posts.map((post) => ({ url: `${SITE_URL}/blog/${post.slug}`, lastModified: post.updatedAt, changeFrequency: 'monthly' as const, priority: 0.5 }));
}

/**
 * Directory pages: service pages with at least one company, then country, state and city pages with
 * enough listings to be indexed. Countries and states come before cities so the most important pages
 * always land in the first chunk (/agencies/sitemap.xml).
 */
export async function agencyEntries(): Promise<MetadataRoute.Sitemap> {
  const [groups, cityPlaces, states, listed] = await Promise.all([getServiceGroups(), getServicePlaces(), getStatePlaces(), listedServices()]);
  const services = groups.flatMap((group) =>
    group.services.filter((service) => listed.has(service.slug)).map((service) => ({ url: `${SITE_URL}/agencies/${service.slug}`, changeFrequency: 'daily' as const, priority: 0.8 })),
  );
  const indexable = [...cityPlaces, ...states].filter(isIndexable);
  const rank = (place: (typeof indexable)[number]) => (place.kind === 'state' ? 1 : place.city ? 2 : 0);
  const places = indexable
    .sort((a, b) => rank(a) - rank(b))
    .map((place) => ({ url: placeUrl(place), changeFrequency: 'daily' as const, priority: place.kind === 'state' ? 0.65 : place.city ? 0.6 : 0.7 }));
  return [...services, ...places];
}

/** The child sitemaps listed in /sitemap.xml. */
export async function sitemapFiles(): Promise<string[]> {
  const [posts, agencies, profiles] = await Promise.all([blogEntries(), agencyEntries(), profileSitemapIds()]);
  return [
    `${SITE_URL}/sitemaps/pages/sitemap.xml`,
    ...Array.from({ length: chunkCount(posts.length) }, (_, id) => `${SITE_URL}/blog/sitemap/${id}.xml`),
    `${SITE_URL}/agencies/sitemap.xml`,
    ...Array.from({ length: chunkCount(agencies.length) - 1 }, (_, id) => `${SITE_URL}/sitemaps/agencies/sitemap/${id + 1}.xml`),
    ...profiles.map(({ id }) => `${SITE_URL}/profile/sitemap/${id}.xml`),
  ];
}

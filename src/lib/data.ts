import 'server-only';
import { type AllPrices, type Currency, type CurrencyPrices, CURRENCIES, FALLBACK_PRICES } from './currency';
import { cacheLife, cacheTag } from 'next/cache';
import { ApiError, apiGet } from './api';
import type {
  CardInsight,
  CompanyProfile,
  CompanySummary,
  CountryFacet,
  IndianStateInfo,
  Page,
  TopAward,
  Post,
  PublicCompanyDetails,
  PostCard,
  PostKind,
  RelatedPost,
  Review,
  Service,
  ServiceGroup,
  ServicePlace,
  SiteSettings,
  StatePlace,
} from './types';

/**
 * Cached reads from the API. Every function here is safe to call from any
 * server component; results are shared across visitors and refreshed in the
 * background after `revalidate` seconds.
 */

export async function getServiceGroups(): Promise<ServiceGroup[]> {
  'use cache';
  cacheLife({ stale: 300, revalidate: 600, expire: 86_400 });
  cacheTag('services');
  const { groups } = await apiGet<{ groups: ServiceGroup[] }>('/v1/categories');
  return groups;
}

export async function getService(slug: string): Promise<Service | null> {
  const groups = await getServiceGroups();
  for (const group of groups) {
    const match = group.services.find((service) => service.slug === slug);
    if (match) return match;
  }
  return null;
}

export interface DirectoryQuery {
  service?: string;
  country?: string;
  city?: string;
  budget?: string;
  hourlyRate?: string[];
  teamSize?: string[];
  industry?: string;
  minRating?: string;
  verified?: string;
  q?: string;
  sort?: string;
  page?: number;
}

/** Companies shown per page on the directory and location listings. */
export const LISTING_PAGE_SIZE = 50;

export async function getCompanies(query: DirectoryQuery, limit = 12): Promise<Page<CompanySummary>> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 60, expire: 3_600 });
  cacheTag('companies');
  return apiGet<Page<CompanySummary>>('/v1/companies', { ...query, limit });
}

/**
 * Review-based highlights for the cards on one listing, in a single request. Cards still render
 * without them, so a failed read only hides the extras.
 */
export async function getCardInsights(ids: string[]): Promise<Record<string, CardInsight>> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 600, expire: 3_600 });
  cacheTag('companies', 'reviews');
  if (!ids.length) return {};
  try {
    const { items } = await apiGet<{ items: Record<string, CardInsight> }>('/v1/companies/card-insights', { ids: ids.slice(0, 60) });
    return items;
  } catch (error) {
    console.error('Loading card insights failed', error);
    return {};
  }
}

/** Up to 50 companies of one place (the API's page limit), for the real-data facts on location pages. */
export async function getPlaceCompanies(query: Pick<DirectoryQuery, 'service' | 'country' | 'city'>): Promise<Page<CompanySummary>> {
  'use cache';
  cacheLife({ stale: 300, revalidate: 600, expire: 86_400 });
  cacheTag('companies');
  return apiGet<Page<CompanySummary>>('/v1/companies', { ...query, sort: 'rating', limit: 50 });
}

/** Companies paying for the top of this directory page. An outage shows the page without them. */
export async function getSponsored(service: string, country?: string, city?: string): Promise<CompanySummary[]> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3_600 });
  cacheTag('sponsored', 'companies');
  try {
    const { items } = await apiGet<{ items: CompanySummary[] }>('/v1/sponsored', { service, country, city });
    return items;
  } catch (error) {
    console.error('Loading sponsored companies failed', error);
    return [];
  }
}

export async function getCountryFacets(service?: string): Promise<CountryFacet[]> {
  'use cache';
  cacheLife({ stale: 300, revalidate: 600, expire: 86_400 });
  cacheTag('companies');
  const { countries } = await apiGet<{ countries: CountryFacet[] }>('/v1/companies/facets/countries', { service });
  return countries;
}

export async function getCompany(slug: string): Promise<CompanyProfile | null> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 86_400 });
  cacheTag('companies', `company:${slug}`);
  try {
    return await apiGet<CompanyProfile>(`/v1/companies/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** "Top {service} company" awards the company holds right now. Empty when the API has none or is older than this route. */
export async function getCompanyAwards(slug: string): Promise<TopAward[]> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 86_400 });
  cacheTag('companies', `company:${slug}`);
  try {
    const { items } = await apiGet<{ items: TopAward[] }>(`/v1/awards/${encodeURIComponent(slug)}`);
    return items;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return [];
    console.error('Loading company awards failed', error);
    return [];
  }
}

/** Client focus, awards, packages and the pricing snapshot from reviews. Null when the API has none yet. */
export async function getCompanyDetails(slug: string): Promise<PublicCompanyDetails | null> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 86_400 });
  cacheTag('companies', `company:${slug}`);
  try {
    return await apiGet<PublicCompanyDetails>(`/v1/companies/${encodeURIComponent(slug)}/details`);
  } catch (error) {
    // An older API without this route must not break the profile page.
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

export async function getCompanyReviews(
  slug: string,
  query: { page?: number; rating?: string; sort?: string } = {},
): Promise<Page<Review>> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 86_400 });
  cacheTag('reviews', `company:${slug}`);
  return apiGet<Page<Review>>(`/v1/companies/${encodeURIComponent(slug)}/reviews`, { ...query, limit: 10 });
}

export async function getFeaturedCompanies(limit = 6): Promise<CompanySummary[]> {
  'use cache';
  cacheLife({ stale: 300, revalidate: 600, expire: 86_400 });
  cacheTag('companies');
  const page = await apiGet<Page<CompanySummary>>('/v1/companies', { sort: 'recommended', minRating: 4, limit });
  // Only companies with real reviews are featured.
  return page.items.filter((company) => company.rating.count > 0);
}

/** Highest-rated companies with at least one published review, for /llms.txt. Never includes unrated companies. */
export async function getTopRatedCompanies(limit = 50): Promise<CompanySummary[]> {
  'use cache';
  cacheLife({ stale: 3_600, revalidate: 3_600, expire: 86_400 });
  cacheTag('companies');
  const page = await apiGet<Page<CompanySummary>>('/v1/companies', { sort: 'rating', minRating: 1, limit });
  return page.items.filter((company) => company.rating.count > 0);
}

export async function getStats(): Promise<{ companies: number; reviews: number }> {
  'use cache';
  cacheLife({ stale: 300, revalidate: 600, expire: 86_400 });
  cacheTag('companies');
  return apiGet<{ companies: number; reviews: number }>('/v1/stats');
}

export async function getSitemapCompanies(): Promise<Array<{ slug: string; updatedAt: string }>> {
  'use cache';
  cacheLife('hours');
  cacheTag('companies');
  const { items } = await apiGet<{ items: Array<{ slug: string; updatedAt: string }> }>('/v1/companies/sitemap');
  return items;
}

export type RecentReview = Review & { company: { slug: string; name: string } };

/** Newest published reviews across the directory. */
export async function getRecentReviews(limit = 6): Promise<RecentReview[]> {
  'use cache';
  cacheLife({ stale: 120, revalidate: 300, expire: 86_400 });
  cacheTag('reviews');
  const { items } = await apiGet<{ items: RecentReview[] }>('/v1/reviews/recent', { limit });
  return items;
}

const EMPTY_SEO = { title: '', description: '' };
const DEFAULT_SETTINGS: SiteSettings = {
  announcement: { active: false, text: '', linkLabel: '', href: '' },
  contact: { email: '', phone: '', address: '' },
  legal: { companyName: '', grievanceOfficer: '', grievanceEmail: '', jurisdictionCity: '', updatedOn: '' },
  seo: { home: EMPTY_SEO, services: EMPTY_SEO, agencies: EMPTY_SEO, blog: EMPTY_SEO, getVerified: EMPTY_SEO },
};

/** Announcement bar, contact details and page titles set in the admin panel. */
export async function getSiteSettings(): Promise<SiteSettings> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 86_400 });
  cacheTag('site');
  try {
    const settings = await apiGet<SiteSettings>('/v1/site');
    // An API older than this website may not send every section yet.
    return { ...DEFAULT_SETTINGS, ...settings, legal: { ...DEFAULT_SETTINGS.legal, ...settings.legal } };
  } catch (error) {
    // The site keeps working on defaults if settings cannot be read.
    console.error('Site settings unavailable', error);
    return DEFAULT_SETTINGS;
  }
}

/** Companies our team picked for the home page, in their order. */
export async function getTeamPicks(): Promise<CompanySummary[]> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 86_400 });
  cacheTag('featured', 'companies');
  const { items } = await apiGet<{ items: CompanySummary[] }>('/v1/companies/featured');
  return items;
}

export async function getPosts(query: { kind?: PostKind; company?: string; page?: number; limit?: number } = {}): Promise<Page<PostCard>> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 86_400 });
  cacheTag('blog');
  return apiGet<Page<PostCard>>('/v1/blog', { limit: 12, ...query });
}

export async function getPost(slug: string): Promise<Post | null> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 86_400 });
  cacheTag('blog', `blog:${slug}`);
  try {
    return await apiGet<Post>(`/v1/blog/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Published articles sharing a tag with a listing page (its service, place), best match first. Real posts only. */
export async function getRelatedPosts(tags: string[], limit = 3): Promise<RelatedPost[]> {
  'use cache';
  cacheLife({ stale: 300, revalidate: 900, expire: 86_400 });
  cacheTag('blog');
  const wanted = tags.filter(Boolean).slice(0, 5);
  if (!wanted.length) return [];
  try {
    const { items } = await apiGet<{ items: RelatedPost[] }>('/v1/blog-related', { tags: wanted.join(','), limit });
    return items;
  } catch (error) {
    console.error('Loading related posts failed', error);
    return [];
  }
}

/**
 * When listing ratings were last worked out: the moment this cached value was refreshed, on the same
 * schedule as the place totals behind the page. Shown as "Ratings updated <day>" in IST.
 */
export async function getRatingsUpdatedAt(): Promise<string> {
  'use cache';
  cacheLife({ stale: 600, revalidate: 1_800, expire: 86_400 });
  cacheTag('companies', 'reviews');
  return new Date().toISOString();
}

export async function getSitemapPosts(): Promise<Array<{ slug: string; updatedAt: string }>> {
  'use cache';
  cacheLife('hours');
  cacheTag('blog');
  const { items } = await apiGet<{ items: Array<{ slug: string; updatedAt: string }> }>('/v1/blog/sitemap');
  return items;
}

/** Every service offered per country and per city, from published listings. Feeds location pages and the sitemap. */
export async function getServicePlaces(): Promise<ServicePlace[]> {
  'use cache';
  cacheLife({ stale: 600, revalidate: 1_800, expire: 86_400 });
  cacheTag('companies');
  const { items } = await apiGet<{ items: ServicePlace[] }>('/v1/seo/places');
  return items;
}

/**
 * Service x Indian state counts and the state list. Empty while the API has no state endpoint yet
 * (a website deployed before the API), so pages and sitemaps never fail because of it.
 */
export async function getStateData(): Promise<{ items: StatePlace[]; states: IndianStateInfo[] }> {
  'use cache';
  cacheLife({ stale: 600, revalidate: 1_800, expire: 86_400 });
  cacheTag('companies');
  try {
    return await apiGet<{ items: StatePlace[]; states: IndianStateInfo[] }>('/v1/seo/states');
  } catch (error) {
    if (error instanceof ApiError) return { items: [], states: [] };
    throw error;
  }
}

/** Companies with an office in one Indian state that offer the service, in directory order. */
export async function getStateCompanies(query: { state: string; service: string; page?: number; limit?: number; sort?: string }): Promise<Page<CompanySummary>> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 60, expire: 3_600 });
  cacheTag('companies');
  return apiGet<Page<CompanySummary>>(`/v1/seo/states/${encodeURIComponent(query.state)}/companies`, { limit: 12, ...query, state: undefined });
}

export interface SitemapCompanies {
  items: Array<{ slug: string; updatedAt: string }>;
  total: number;
  pageSize: number;
}

/** One sitemap file of published profiles (page counts from 0). */
export async function getSitemapCompanyPage(page: number): Promise<SitemapCompanies> {
  'use cache';
  cacheLife('hours');
  cacheTag('companies');
  return apiGet<SitemapCompanies>('/v1/seo/sitemap/companies', { page });
}

/** Ids of the profile sitemap files: one per page of published profiles. */
export async function profileSitemapIds(): Promise<Array<{ id: number }>> {
  const { total, pageSize } = await getSitemapCompanyPage(0);
  return Array.from({ length: Math.max(1, Math.ceil(total / pageSize)) }, (_, id) => ({ id }));
}

/**
 * Who a review invite was sent to, to greet them on the review form. Not
 * cached: each token is personal and stops working once the review is in.
 */
export async function getReviewInvite(token: string): Promise<{ companySlug: string; name: string } | null> {
  try {
    return (await apiGet<{ invite: { companySlug: string; name: string } }>(`/v1/review-invites/${encodeURIComponent(token)}`)).invite;
  } catch {
    return null;
  }
}

/** Every price in both currencies, in the smallest unit (paise, cents), GST included. */
export type LivePlanPrices = AllPrices;

type ApiPrices = Record<'verified-monthly' | 'verified-yearly' | 'sponsor-monthly' | 'company-post', Record<Currency, number>>;

const goodPrice = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0;

/** The prices set on the admin Plan and prices page; each one falls back on its own if missing. */
export async function getPlanPrices(): Promise<LivePlanPrices> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3_600 });
  cacheTag('site');
  const out: AllPrices = { USD: { ...FALLBACK_PRICES.USD }, INR: { ...FALLBACK_PRICES.INR } };
  try {
    const { prices } = await apiGet<{ prices?: Partial<ApiPrices> }>('/v1/billing/plans');
    const map: Array<[keyof CurrencyPrices, keyof ApiPrices]> = [
      ['monthly', 'verified-monthly'],
      ['yearly', 'verified-yearly'],
      ['sponsorMonthly', 'sponsor-monthly'],
      ['post', 'company-post'],
    ];
    for (const currency of CURRENCIES) {
      for (const [key, item] of map) {
        const value = prices?.[item]?.[currency];
        if (goodPrice(value)) out[currency][key] = value;
      }
    }
  } catch {
    // The fallback prices above.
  }
  return out;
}

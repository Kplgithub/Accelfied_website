import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { apiGet } from './api';
import type { CompanySummary } from './types';

export interface ShowcaseCategory {
  service: string;
  name: string;
  companies: CompanySummary[];
}

export interface ClientLogo {
  name: string;
  imageUrl: string;
  href: string;
}

export interface HomeShowcase {
  topRated: { heading: string; categories: ShowcaseCategory[] };
  clientLogos: { heading: string; logos: ClientLogo[] };
}

const EMPTY: HomeShowcase = { topRated: { heading: '', categories: [] }, clientLogos: { heading: '', logos: [] } };

/**
 * The home page sections our team sets in the admin panel: top-rated companies per category and
 * client logos. Ratings inside come from approved reviews only. The category tabs come from
 * /v1/home/top-categories (the team's picks plus other services that have live companies); an
 * older API without it falls back to the admin-only tabs. If the API cannot be reached, both
 * sections are simply left out.
 */
export async function getHomeShowcase(): Promise<HomeShowcase> {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 86_400 });
  cacheTag('home-showcase', 'companies', 'reviews');
  const [showcase, topCategories] = await Promise.all([
    apiGet<HomeShowcase>('/v1/home/showcase').catch((error: unknown) => {
      console.error('Home showcase unavailable', error);
      return null;
    }),
    apiGet<HomeShowcase['topRated']>('/v1/home/top-categories').catch(() => null),
  ]);
  if (!showcase) return EMPTY;
  return {
    topRated: topCategories?.categories ? topCategories : (showcase.topRated ?? EMPTY.topRated),
    clientLogos: showcase.clientLogos ?? EMPTY.clientLogos,
  };
}

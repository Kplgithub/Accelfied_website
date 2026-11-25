import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/**
 * Private and per-visitor pages are blocked from crawling. Form pages such as
 * Log in or Write a review stay crawlable but carry `noindex`, so search
 * engines can see that instruction and drop them. /sitemap.xml is a sitemap
 * index that lists every child sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard', '/api/', '/auth/', '/claim/', '/reset-password'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

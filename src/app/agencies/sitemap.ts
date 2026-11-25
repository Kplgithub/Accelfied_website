import type { MetadataRoute } from 'next';
import { SITEMAP_CHUNK, agencyEntries } from '@/lib/sitemaps';

/**
 * The first 45,000 directory pages: service pages, then country, state and city pages. The address stays
 * /agencies/sitemap.xml because it is already submitted and read by the IndexNow job; any further pages
 * go to /sitemaps/agencies/sitemap/<n>.xml, all listed in /sitemap.xml.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return (await agencyEntries()).slice(0, SITEMAP_CHUNK);
}

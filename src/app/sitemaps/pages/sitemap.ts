import type { MetadataRoute } from 'next';
import { pageEntries } from '@/lib/sitemaps';

/** Main pages and the standalone guides (cost calculators, comparisons, industries), which are not linked from the menus. */
export default function sitemap(): MetadataRoute.Sitemap {
  return pageEntries();
}

import type { MetadataRoute } from 'next';
import { agencyEntries, chunk, chunkCount, chunkId } from '@/lib/sitemaps';

/**
 * Directory pages past the first 45,000 (which live in /agencies/sitemap.xml): chunk 1, 2 and so on.
 * Until the directory is that large, chunk 1 exists but is empty and is not listed in /sitemap.xml.
 */
export async function generateSitemaps(): Promise<Array<{ id: number }>> {
  const count = chunkCount((await agencyEntries()).length);
  return Array.from({ length: Math.max(1, count - 1) }, (_, index) => ({ id: index + 1 }));
}

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const page = await chunkId(id);
  return page >= 1 ? chunk(await agencyEntries(), page) : [];
}

import type { MetadataRoute } from 'next';
import { blogEntries, chunk, chunkCount, chunkId } from '@/lib/sitemaps';

/** Blog posts, one file per 45,000 posts. */
export async function generateSitemaps(): Promise<Array<{ id: number }>> {
  return Array.from({ length: chunkCount((await blogEntries()).length) }, (_, id) => ({ id }));
}

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  return chunk(await blogEntries(), await chunkId(id));
}

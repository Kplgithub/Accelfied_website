import { cacheLife, cacheTag } from 'next/cache';
import { sitemapFiles } from '@/lib/sitemaps';

/**
 * /sitemap.xml is a sitemap index: it lists every child sitemap (main pages, blog, directory pages and
 * company profiles), so search engines find every indexable page from this one file.
 */
export async function GET() {
  return new Response(await buildIndex(), {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}

async function buildIndex(): Promise<string> {
  'use cache';
  cacheLife('hours');
  cacheTag('companies', 'blog', 'services');
  const files = await sitemapFiles();
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...files.map((url) => `<sitemap><loc>${escapeXml(url)}</loc></sitemap>`),
    '</sitemapindex>',
    '',
  ].join('\n');
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

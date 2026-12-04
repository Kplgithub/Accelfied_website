import type { NextConfig } from "next";

const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Uploaded pictures are stored by the API and shown from this site's own address.
  async rewrites() {
    return [{ source: "/uploads/:path*", destination: `${API_URL}/uploads/:path*` }];
  },
  cacheComponents: true,
  // Native PNG renderer for badge downloads; loaded from node_modules at runtime, not bundled.
  serverExternalPackages: ['@resvg/resvg-js', 'maxmind'],
  // The site lives on www. Visits to the bare domain get a permanent (308) redirect to the same path on www,
  // so search engines index one host only. Needs the reverse proxy to pass the original Host header.
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'accelfied.com' }],
        destination: 'https://www.accelfied.com/:path*',
        permanent: true,
      },
    ];
  },
  // Static pictures in /public never change under the same name, so browsers may keep them for a month
  // (the default is to check again on every visit, which showed up as a slow grain texture on each page).
  async headers() {
    const longCache = [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }];
    return [
      { source: '/grain.png', headers: longCache },
      { source: '/logo.png', headers: longCache },
      { source: '/images/:path*', headers: longCache },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

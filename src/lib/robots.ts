import type { Metadata } from 'next';

/**
 * Robots meta for public pages: index and follow, with full-size snippets and image previews.
 * Set on the root layout so every page carries it. A page that sets its own `robots` replaces it
 * completely (Next.js does not merge it, and `robots: undefined` removes it), so pages that are
 * indexable only some of the time use INDEX or NOINDEX, never undefined.
 */
export const INDEX: NonNullable<Metadata['robots']> = {
  index: true,
  follow: true,
  googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
};

/** Pages that should stay out of search results but whose links may be followed: sign-in, sign-up and form pages. */
export const NOINDEX: NonNullable<Metadata['robots']> = { index: false, follow: true };

/** Private pages (account dashboards): neither indexed nor followed. */
export const PRIVATE: NonNullable<Metadata['robots']> = { index: false, follow: false };

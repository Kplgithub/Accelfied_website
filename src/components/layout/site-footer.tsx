import { ArrowRight, ArrowUp, Mail, MapPin, Phone } from 'lucide-react';
import { cacheLife } from 'next/cache';
import Link from 'next/link';
import { getServicePlaces, getSiteSettings } from '@/lib/data';
import { getStatePlaces, isIndexable, placePath } from '@/lib/places';
import type { ServicePlace } from '@/lib/types';
import { Container } from '../ui/container';
import { Stars } from '../ui/stars';
import { FooterColumns, type FooterColumn } from './footer-columns';
import { FooterMain } from './footer-main';
import { Logo } from './logo';

interface FooterLink {
  href: string;
  label: string;
  title?: string;
}

const COLUMNS: FooterColumn[] = [
  {
    title: 'For clients',
    links: [
      { href: '/services', label: 'Browse services' },
      { href: '/agencies', label: 'All companies' },
      { href: '/get-matched', label: 'Get a free shortlist' },
      { href: '/get-a-quote', label: 'Get a quote' },
      { href: '/write-a-review', label: 'Write a review' },
      { href: '/blog', label: 'Guides and blog' },
    ],
  },
  {
    title: 'For companies',
    links: [
      { href: '/join?as=provider', label: 'List your company' },
      { href: '/get-verified', label: 'Get Accelfied' },
      { href: '/agencies', label: 'Claim your company' },
      { href: '/how-reviews-work', label: 'How reviews work' },
      { href: '/dashboard', label: 'Company dashboard' },
      { href: '/company-faq', label: 'Help for companies' },
    ],
  },
  {
    title: 'Account',
    links: [
      { href: '/join', label: 'Join' },
      { href: '/login', label: 'Log in' },
      { href: '/forgot-password', label: 'Forgot password' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About us' },
      { href: '/contact', label: 'Contact' },
      { href: '/privacy', label: 'Privacy policy' },
      { href: '/terms', label: 'Terms of use' },
      { href: '/refund-policy', label: 'Refund policy' },
    ],
  },
];

/** Shown in "Explore" while few services have listings, so the row is never empty. */
const POPULAR_SERVICES: FooterLink[] = [
  { href: '/agencies/web-development', label: 'Web development' },
  { href: '/agencies/mobile-app-development', label: 'Mobile app development' },
  { href: '/agencies/seo', label: 'SEO' },
  { href: '/agencies/ux-ui-design', label: 'UX/UI design' },
  { href: '/agencies/custom-software-development', label: 'Custom software development' },
  { href: '/agencies/digital-marketing', label: 'Digital marketing' },
];

const INDIA = 'IN';
const EXPLORE_LIMIT = 8;

/*
 * Footer links are not prefetched. The footer is on every page and holds 40+ links, and
 * prefetching them all made each visit ask the server for pages most people never open.
 */
export function SiteFooter() {
  return (
    <footer className="relative mt-auto bg-night text-paper/70 print:hidden">
      <FooterMain>
        {/* Review bar: the first thing in the footer asks clients to share how a project went. */}
        <div className="footer-review-bar">
          <Container className="flex flex-col gap-4 py-4 md:flex-row md:items-center md:justify-between">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[15px] text-white">
              <Stars value={5} size={16} />
              <span>Worked with a company? Help the next client choose.</span>
              <span className="text-[13px] text-paper/70">Every review is checked by a person.</span>
            </p>
            <div className="flex shrink-0 gap-2">
              <Link
                prefetch={false}
                href="/write-a-review"
                className="group inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-brand px-4 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-brand-strong md:flex-none"
              >
                Write a review
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link
                prefetch={false}
                href="/get-matched"
                className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-white/35 px-4 text-sm font-medium whitespace-nowrap text-white transition-colors hover:border-white md:flex-none"
              >
                Get a free shortlist
              </Link>
            </div>
          </Container>
        </div>

        <Container>
          <div className="grid gap-x-12 gap-y-5 pt-8 pb-5 lg:grid-cols-[1fr_2.6fr]">
            <div>
              <p className="max-w-xs text-[15px] leading-relaxed text-paper/80">
                India’s directory of software, design and marketing companies, rated only by their real clients.
              </p>
              <FooterContact />
            </div>
            <FooterColumns columns={COLUMNS} />
          </div>
          <FooterExplore />
        </Container>
      </FooterMain>

      <div className="bg-night-deep text-paper/60">
        <Container className="flex flex-col gap-4 py-6 text-[13px] md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
            <Logo tone="light" />
            <p className="flex flex-col gap-0.5 leading-relaxed">
              <span>All trademarks are the property of their respective owners</span>
              <span>
                All rights reserved © <CopyrightYear /> Accelfied
              </span>
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span>Made in India · All times in IST</span>
            <a href="#top" className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 px-3 transition-colors hover:border-white/40 hover:text-white">
              Top <ArrowUp className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </Container>
      </div>
    </footer>
  );
}

/** Links to service, city and state pages that have live listings, busiest first. */
async function FooterExplore() {
  let places: ServicePlace[] = [];
  let states: ServicePlace[] = [];
  try {
    [places, states] = await Promise.all([getServicePlaces(), getStatePlaces()]);
  } catch {
    // The footer is on every page; if the API is down it simply shows fewer links.
  }

  const busiest = (list: ServicePlace[]) => list.filter(isIndexable).sort((a, b) => b.companies - a.companies || a.city.localeCompare(b.city));
  const uniqueBy = (list: ServicePlace[], key: (place: ServicePlace) => string) => {
    const seen = new Set<string>();
    return list.filter((place) => (seen.has(key(place)) ? false : (seen.add(key(place)), true)));
  };

  const listed = new Map<string, FooterLink>();
  for (const place of busiest(places)) listed.set(place.service, { href: `/agencies/${place.service}`, label: place.serviceName });
  for (const link of POPULAR_SERVICES) {
    const slug = link.href.split('/').pop() ?? '';
    if (!listed.has(slug)) listed.set(slug, link);
  }
  const services = [...listed.values()].slice(0, EXPLORE_LIMIT);

  // Each city and state shows its busiest service; the short name keeps the row on one line, the title says the rest.
  const toLink = (place: ServicePlace): FooterLink => ({ href: placePath(place), label: place.city, title: `${place.serviceName} in ${place.city}` });
  const cities = uniqueBy(busiest(places.filter((p) => p.countryCode === INDIA && p.city)), (p) => p.citySlug).slice(0, EXPLORE_LIMIT).map(toLink);
  const stateLinks = uniqueBy(busiest(states), (p) => p.citySlug).slice(0, EXPLORE_LIMIT).map(toLink);

  const rows = [
    { title: 'Services', links: services },
    { title: 'Cities', links: cities },
    { title: 'States', links: stateLinks },
  ].filter((row) => row.links.length > 0);
  if (rows.length === 0) return null;
  return (
    <nav aria-label="Explore companies across India" className="grid gap-2 border-white/12 py-4 sm:border-t">
      {rows.map((row) => (
        <div key={row.title} className="flex min-w-0 flex-col gap-1.5 text-[13px] sm:flex-row sm:items-baseline sm:gap-4">
          <h3 className="w-16 shrink-0 text-[11px] font-semibold tracking-[0.14em] text-paper/45 uppercase">{row.title}</h3>
          <ul className="footer-explore min-w-0">
            {row.links.map((link) => (
              <li key={link.href}>
                <Link prefetch={false} href={link.href} title={link.title}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Contact details set in the admin panel; nothing shows until they are filled in. */
async function FooterContact() {
  const { contact } = await getSiteSettings();
  if (!contact.email && !contact.phone && !contact.address) return null;
  return (
    <address className="mt-4 space-y-2 text-sm not-italic">
      {contact.email && (
        <a href={`mailto:${contact.email}`} className="flex items-center gap-2.5 transition-colors hover:text-white">
          <Mail className="size-4 shrink-0 text-accent-soft" aria-hidden="true" /> {contact.email}
        </a>
      )}
      {contact.phone && (
        <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-2.5 transition-colors hover:text-white">
          <Phone className="size-4 shrink-0 text-accent-soft" aria-hidden="true" /> {contact.phone}
        </a>
      )}
      {contact.address && (
        <p className="flex items-start gap-2.5">
          <MapPin className="mt-1 size-4 shrink-0 text-accent-soft" aria-hidden="true" /> {contact.address}
        </p>
      )}
    </address>
  );
}

async function CopyrightYear() {
  'use cache';
  cacheLife('days');
  return new Date().getFullYear();
}

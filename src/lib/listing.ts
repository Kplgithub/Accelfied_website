import 'server-only';
import { countryName } from './countries';
import { getCompanies, getRelatedPosts, getServiceGroups, getStateCompanies, getPlaceCompanies } from './data';
import { formatRating, pluralize } from './format';
import { HOURLY_RATES, MIN_PROJECT_SIZES } from './labels';
import { getStatePlaces, placeName, placePath, relatedPlaces, stateLinks } from './places';
import { serviceGuide } from './service-guides';
import type { CompanySummary, RelatedPost, Service, ServicePlace } from './types';

/**
 * Everything around the company list on a listing page (service in India, or a country, state or city):
 * the intro with its links, the Locations menu, matching guides and the FAQ. Built only from real
 * listings, published reviews, live pages and published articles, so nothing here is made up.
 */

export interface ListingLink {
  label: string;
  href: string;
}

/** A paragraph: plain text and links, in reading order. */
export type Paragraph = Array<string | ListingLink>;

export interface MenuGroup {
  title: string;
  links: ListingLink[];
}

export interface FaqItem {
  q: string;
  a: Paragraph;
  list?: string[];
}

export interface ListingContent {
  /** Where the list is, as people say it: "India", "Pune", "Maharashtra". */
  where: string;
  intro: Paragraph[];
  menu: MenuGroup[];
  posts: RelatedPost[];
  faq: FaqItem[];
  calculator: ListingLink | null;
  shortlistHref: string;
}

const INDIA = 'IN';

/** "/tools/software-development-cost-calculator" → "software development cost calculator". */
function calculatorLink(href: string): ListingLink {
  return { href, label: href.split('/').pop()!.replace(/-/g, ' ') };
}

/** "a, b and c" with each item kept as its own part, so links stay links. */
function joinParts(items: ListingLink[]): Paragraph {
  const parts: Paragraph = [];
  items.forEach((item, index) => {
    if (index > 0) parts.push(index === items.length - 1 ? ' and ' : ', ');
    parts.push(item);
  });
  return parts;
}

const cityLink = (p: ServicePlace): ListingLink => ({ label: p.city, href: placePath(p) });
const countryLink = (p: ServicePlace): ListingLink => ({ label: countryName(p.countryCode), href: placePath(p) });

/** Other services in the same group, for "More lists to compare". On a place page, only those with a page there. */
async function relatedServiceLinks(service: Service, near?: ServicePlace[]): Promise<ListingLink[]> {
  if (near) return near.slice(0, 3).map((p) => ({ label: `${p.serviceName.toLowerCase()}`, href: placePath(p) }));
  const groups = await getServiceGroups();
  const group = groups.find((g) => g.slug === service.groupSlug);
  return (group?.services ?? [])
    .filter((s) => s.slug !== service.slug)
    .slice(0, 3)
    .map((s) => ({ label: s.name.toLowerCase(), href: `/agencies/${s.slug}` }));
}

function budgetParagraph(calculator: ListingLink | null, post: RelatedPost | undefined): Paragraph | null {
  if (!calculator && !post) return null;
  const parts: Paragraph = ['Planning a budget?'];
  if (calculator) parts.push(' The ', calculator, ' gives you a rough range before you talk to anyone.');
  if (post) parts.push(calculator ? ' Our guide ' : ' Our guide ', { label: post.title, href: `/blog/${post.slug}` }, ' explains what to look for.');
  return parts;
}

const TRUST_PARAGRAPH: Paragraph = [
  'Every rating here comes from a client review our team read and approved. Companies cannot edit their score, and a paid Sponsored place never changes the order of the main list.',
];

/** The service page: "Best Custom Software Development companies in India". */
export async function serviceListing(service: Service): Promise<ListingContent> {
  const guide = serviceGuide(service.slug, service.groupSlug);
  const [{ countries, cities }, allStates, posts, companies, related] = await Promise.all([
    relatedPlaces(service.slug),
    getStatePlaces(),
    getRelatedPosts([service.name], 3),
    getCompanies({ service: service.slug, country: INDIA, sort: 'rating' }, 50).catch(() => null),
    relatedServiceLinks(service),
  ]);
  const states = allStates.filter((p) => p.service === service.slug).slice(0, 36);
  const indianCities = cities.filter((p) => p.countryCode === INDIA);
  const name = service.name.toLowerCase();
  const calculator = guide.cost ? calculatorLink(guide.cost.href) : null;

  const intro: Paragraph[] = [[`${service.description} Every rating below comes from client reviews our team read and approved, so you can compare on what past clients actually experienced.`]];
  if (indianCities.length || states.length) {
    const p: Paragraph = ['Use the filters to narrow the list by budget, hourly rate, team size and industry'];
    if (indianCities.length) p.push(`, or jump straight to ${name} companies in `, ...joinParts(indianCities.slice(0, 4).map(cityLink)));
    p.push('.');
    if (states.length) p.push(' Prefer to search by state? Try ', ...joinParts(states.slice(0, 3).map(cityLink)), '.');
    intro.push(p);
  }
  intro.push(TRUST_PARAGRAPH);
  const budget = budgetParagraph(calculator, posts[0]);
  if (budget) intro.push(budget);
  if (related.length) intro.push(['More lists to compare: ', ...joinParts(related), ' companies.']);

  const menu: MenuGroup[] = [
    { title: 'States in India', links: states.map(cityLink) },
    { title: 'Cities', links: cities.map(cityLink) },
    { title: 'Countries', links: countries.map(countryLink) },
  ];

  return {
    where: 'India',
    intro,
    menu: menu.filter((g) => g.links.length),
    posts,
    faq: buildFaq(service, 'India', companies?.items ?? [], companies?.total ?? 0, null, calculator),
    calculator,
    shortlistHref: `/get-matched?service=${service.slug}`,
  };
}

/** A country, state or city page: "Best Web Development companies in Pune". */
export async function placeListing(service: Service, place: ServicePlace): Promise<ListingContent> {
  const guide = serviceGuide(service.slug, service.groupSlug);
  const where = placeName(place);
  const name = service.name.toLowerCase();
  const calculator = guide.cost ? calculatorLink(guide.cost.href) : null;
  const [links, related, posts, companies] = await Promise.all([
    stateLinks(service.slug, place),
    relatedPlaces(service.slug, place),
    getRelatedPosts([service.name, ...(place.city ? [place.city] : [countryName(place.countryCode)])], 3),
    (place.kind === 'state'
      ? getStateCompanies({ state: place.citySlug, service: service.slug, sort: 'rating', limit: 50 })
      : getPlaceCompanies({ service: service.slug, country: place.countryCode, city: place.city || undefined })
    ).catch(() => null),
  ]);

  const intro: Paragraph[] = [[`${placeSummary(service, place)} ${service.description}`]];
  const nearby: Paragraph = [];
  if (place.kind === 'state' && links.cities.length) {
    nearby.push(`Looking closer to home? See ${name} companies in `, ...joinParts(links.cities.slice(0, 4).map(cityLink)), '.');
  } else if (place.city) {
    if (links.state) nearby.push('Want more choice? See ', { label: `all ${name} companies in ${links.state.city}`, href: placePath(links.state) }, '.');
    if (related.cities.length) nearby.push(nearby.length ? ' Or compare nearby cities: ' : 'Compare other cities: ', ...joinParts(related.cities.slice(0, 3).map(cityLink)), '.');
  } else {
    const cities = related.cities.slice(0, 4);
    if (cities.length) nearby.push(`Use the filters to narrow the list, or jump straight to ${name} companies in `, ...joinParts(cities.map(cityLink)), '.');
    if (links.otherStates.length) nearby.push(' Prefer to search by state? Try ', ...joinParts(links.otherStates.slice(0, 3).map(cityLink)), '.');
  }
  if (nearby.length) intro.push(nearby);
  intro.push(TRUST_PARAGRAPH);
  const budget = budgetParagraph(calculator, posts[0]);
  if (budget) intro.push(budget);
  const others = await relatedServiceLinks(service, place.kind === 'state' ? links.otherServices : related.services);
  if (others.length) intro.push(['More lists to compare in ', where, ': ', ...joinParts(others), ' companies.']);

  const menu: MenuGroup[] =
    place.kind === 'state'
      ? [
          { title: `Cities in ${where}`, links: links.cities.map(cityLink) },
          { title: 'Other states', links: links.otherStates.map(cityLink) },
          { title: `Other services in ${where}`, links: links.otherServices.map((p) => ({ label: p.serviceName, href: placePath(p) })) },
        ]
      : [
          ...(links.state ? [{ title: 'State', links: [{ label: `All of ${links.state.city}`, href: placePath(links.state) }] }] : []),
          { title: place.city ? 'Other cities' : 'Cities', links: related.cities.map(cityLink) },
          { title: 'States in India', links: links.otherStates.map(cityLink) },
          { title: `Other services in ${where}`, links: related.services.map((p) => ({ label: p.serviceName, href: placePath(p) })) },
          { title: 'Other countries', links: related.countries.map(countryLink) },
        ];

  return {
    where,
    intro,
    menu: menu.filter((g) => g.links.length),
    posts,
    faq: buildFaq(service, where, companies?.items ?? [], companies?.total ?? 0, place, calculator),
    calculator,
    shortlistHref: `/get-matched?service=${service.slug}${place.countryCode ? `&country=${place.countryCode}` : ''}`,
  };
}

/** One sentence of real numbers about the place, used in the page intro and description. */
export function placeSummary(service: Service, place: ServicePlace): string {
  const where = place.city ? `${place.city}, ${countryName(place.countryCode)}` : countryName(place.countryCode);
  const one = place.companies === 1;
  const base = `${pluralize(place.companies, 'company', 'companies')} in ${where} ${one ? 'offers' : 'offer'} ${service.name.toLowerCase()}.`;
  if (!place.reviews) return base;
  return `${base} Clients rate ${one ? 'it' : 'them'} ${formatRating(place.rating)} out of 5 on average, across ${pluralize(place.reviews, 'published review')}.`;
}

/**
 * Questions buyers ask, answered from the companies on the page (rates, minimum project size) and the
 * service's hand-written hiring advice. A question with no data behind it is left out.
 */
function buildFaq(service: Service, where: string, companies: CompanySummary[], total: number, place: ServicePlace | null, calculator: ListingLink | null): FaqItem[] {
  const name = service.name.toLowerCase();
  const guide = serviceGuide(service.slug, service.groupSlug);
  const n = companies.length;
  const scope = total > n ? `the ${n} highest-rated of the ${total} companies listed` : n === 1 ? 'the company listed' : `the ${n} companies listed`;
  const rates = tally(companies, (c) => c.hourlyRate, HOURLY_RATES.map((r) => r.value));
  const minimums = tally(companies, (c) => c.minProjectSize, MIN_PROJECT_SIZES.map((m) => m.value));
  const rateLabel = (v: string) => HOURLY_RATES.find((r) => r.value === v)!.label;
  const minLabel = (v: number) => MIN_PROJECT_SIZES.find((m) => m.value === v)!.label;
  const small = companies.filter((c) => c.minProjectSize <= 5_000).length;
  const faq: FaqItem[] = [];

  if (rates.mode || minimums.mode) {
    const a: Paragraph = ['It depends on what you need built.'];
    if (rates.mode) {
      a.push(
        rates.low && rates.high && rates.low !== rates.high
          ? ` Across ${scope}, hourly rates run from ${rateLabel(rates.low)} to ${rateLabel(rates.high)}, and the most common is ${rateLabel(rates.mode.value)}.`
          : ` ${capitalize(scope)} ${n === 1 ? 'charges' : 'all charge'} ${rateLabel(rates.mode.value)}.`,
      );
    }
    if (minimums.mode && n > 1) {
      a.push(` ${small} of them take projects with no minimum or a minimum of $5,000 or less; the most common minimum is ${minLabel(minimums.mode.value).toLowerCase()}.`);
    }
    if (calculator) a.push(' For a rough range for your own project, try the ', calculator, '.');
    faq.push({ q: `How much does ${name} cost in ${where}?`, a });
  }

  faq.push({ q: `How do I choose the right ${name} company in ${where}?`, a: [guide.lead(where, name), ' Before you sign, check these:'], list: guide.checks });

  if (place) {
    faq.push({
      q: `How many ${name} companies are there in ${where}?`,
      a: [`${pluralize(place.companies, 'company', 'companies')} in ${where} ${place.companies === 1 ? 'offers' : 'offer'} ${name} on Accelfied.`],
    });
  }

  faq.push({
    q: 'Are the reviews on Accelfied real?',
    a: [
      place && place.reviews > 0
        ? `Yes. Clients rate ${name} companies in ${where} ${formatRating(place.rating)} out of 5 on average, across ${pluralize(place.reviews, 'published review')}. `
        : 'Yes. ',
      'Every review is read by our team before it is published, and companies cannot edit a review or its score. ',
      { label: 'How reviews work', href: '/how-reviews-work' },
      '.',
    ],
  });
  faq.push({
    q: 'What does "Sponsored" mean on a company card?',
    a: ['The company paid for one of up to three places at the top of this page. These places are always labelled and do not change the order of the main list.'],
  });
  faq.push({
    q: 'Can I get quotes from several companies at once?',
    a: ['Yes. Use ', { label: 'Get quotes', href: `/get-matched?service=${service.slug}` }, ' to describe your project once, and matching companies can reply with their offers. It is free for clients.'],
  });
  return faq;
}

/** Plain text of a paragraph, for structured data. */
export function plainText(parts: Paragraph, list?: string[]): string {
  const text = parts.map((part) => (typeof part === 'string' ? part : part.label)).join('');
  return list?.length ? `${text} ${list.join(' ')}` : text;
}

/** Counts of a field across companies: the most common value, and the lowest and highest in the given order. */
function tally<T extends string | number>(companies: CompanySummary[], pick: (c: CompanySummary) => T, order: readonly T[]) {
  const counts = new Map<T, number>();
  for (const company of companies) {
    const value = pick(company);
    if (order.includes(value)) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const present = order.filter((value) => counts.has(value));
  let mode: { value: T; count: number } | undefined;
  for (const value of present) {
    const count = counts.get(value)!;
    if (!mode || count > mode.count) mode = { value, count };
  }
  return { mode, low: present[0], high: present.at(-1) };
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

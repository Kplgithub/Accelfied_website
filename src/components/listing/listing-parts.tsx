import { ArrowRight, BookOpen, Calculator, ChevronRight, LayoutGrid, MessageSquareText, Plus, ShieldCheck, Sparkles, Star } from 'lucide-react';
import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { JsonLd } from '@/components/seo/json-ld';
import { Container } from '@/components/ui/container';
import { formatCount, formatDay, formatRating, TIME_ZONE } from '@/lib/format';
import { plainText, type FaqItem, type ListingContent, type Paragraph } from '@/lib/listing';
import type { RelatedPost } from '@/lib/types';
import { ListingIntro, LocationsMenu } from './listing-client';

export function Para({ parts }: { parts: Paragraph }) {
  return (
    <>
      {parts.map((part, index) =>
        typeof part === 'string' ? (
          <Fragment key={index}>{part}</Fragment>
        ) : (
          <Link key={index} href={part.href} prefetch={false}>
            {part.label}
          </Link>
        ),
      )}
    </>
  );
}

export interface HeroStats {
  companies: number;
  companiesLabel: string;
  reviews: number;
  rating: number;
}

/** Title, intro, real-data facts, and our award seal with a short note on how the list is checked. */
export function ListingHero({
  crumbs,
  lead,
  place,
  intro,
  stats,
  updatedAt,
  sealService,
  sealWhere,
}: {
  crumbs: Array<{ name: string; href: string }>;
  lead: string;
  place: string;
  intro: Paragraph[];
  stats: HeroStats;
  updatedAt: string;
  sealService: string;
  sealWhere: string;
}) {
  const year = Number(new Intl.DateTimeFormat('en-IN', { year: 'numeric', timeZone: TIME_ZONE }).format(new Date(updatedAt)));
  return (
    <section className="relative overflow-hidden border-b border-line bg-[#f3f7f9] bg-[radial-gradient(900px_380px_at_88%_-10%,rgb(27_116_153/0.10),transparent_60%),radial-gradient(700px_300px_at_-5%_110%,rgb(199_54_47/0.07),transparent_60%)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(23_49_59/0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(90deg,transparent,#000_70%)]"
      />
      <Container className="relative grid gap-6 pt-7 pb-7 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-10 lg:pt-9 lg:pb-9">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="text-[13px] text-ink-soft">
              <ol className="flex flex-wrap items-center gap-y-1">
                {crumbs.map((crumb, index) => (
                  <li key={crumb.href} className="flex items-center">
                    {index < crumbs.length - 1 ? (
                      <>
                        <Link href={crumb.href} className="hover:text-accent">
                          {crumb.name}
                        </Link>
                        <ChevronRight className="mx-1.5 size-3.5 text-line-strong" aria-hidden="true" />
                      </>
                    ) : (
                      <span aria-current="page" className="font-semibold text-ink">
                        {crumb.name}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 py-1 pr-3 pl-2.5 text-[12.5px] text-ink-faint">
              <span className="listing-pulse size-[7px] rounded-full bg-[#1c7a4f] shadow-[0_0_0_3px_rgb(28_122_79/0.15)]" aria-hidden="true" />
              Ratings updated <time dateTime={updatedAt} className="font-bold text-ink">{formatDay(updatedAt)}</time>
            </p>
          </div>
          <h1 className="mt-3.5 font-display text-[1.85rem] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[2.75rem]">
            {lead}{' '}
            <em className="listing-scribble not-italic">
              {place}
            </em>
          </h1>
          <ListingIntro>
            {intro.map((parts, index) => (
              <p key={index}>
                <Para parts={parts} />
              </p>
            ))}
          </ListingIntro>
          {stats.companies > 0 && (
          <ul className="-mr-4 mt-5 flex gap-2.5 overflow-x-auto pr-4 [scrollbar-width:none] sm:mr-0 sm:flex-wrap sm:pr-0 [&::-webkit-scrollbar]:hidden">
            <Stat icon={<LayoutGrid className="size-4" />} tone="bg-accent" value={formatCount(stats.companies)} label={stats.companiesLabel} />
            {stats.reviews > 0 && (
              <>
                <Stat icon={<MessageSquareText className="size-4" />} tone="bg-brand" value={formatCount(stats.reviews)} label={stats.reviews === 1 ? 'published review' : 'published reviews'} />
                <Stat icon={<Star className="size-4 fill-current" />} tone="bg-saffron" value={formatRating(stats.rating)} label="average rating" />
              </>
            )}
          </ul>
          )}
        </div>
        <aside className="flex items-center gap-3.5 self-start lg:items-start lg:gap-4">
          <div className="flex flex-1 gap-2.5 rounded-2xl border border-line bg-surface/75 p-3 text-[12.5px] leading-relaxed text-ink-soft backdrop-blur sm:p-4 sm:text-[13px]">
            <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-accent" aria-hidden="true" />
            <div>
              Our team checks every review before it goes live, and rankings use real client ratings only.
              <span className="hidden sm:inline"> Companies can pay for a Sponsored place, and it is always labelled.</span>
              <br />
              <Link
                href="/how-reviews-work"
                className="mt-1.5 inline-flex items-center gap-1 border-b-[1.5px] border-line-strong font-bold text-ink transition-colors hover:border-brand hover:text-brand"
              >
                How we rank companies <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <Seal service={sealService} where={sealWhere} year={year} />
        </aside>
      </Container>
    </section>
  );
}

function Stat({ icon, tone, value, label }: { icon: ReactNode; tone: string; value: string; label: string }) {
  return (
    <li className="flex shrink-0 items-center gap-2.5 rounded-[14px] border border-line bg-surface py-2 pr-3.5 pl-2">
      <span className={`grid size-8 place-items-center rounded-[10px] text-white ${tone}`} aria-hidden="true">
        {icon}
      </span>
      <span>
        <b className="block font-display text-[17px] leading-tight font-semibold text-ink">{value}</b>
        <small className="text-[11.5px] text-ink-faint">{label}</small>
      </span>
    </li>
  );
}

/** Our own award seal for this list: "Top <service> companies, <place> <year>". Drawn in HTML, no image request. */
function Seal({ service, where, year }: { service: string; where: string; year: number }) {
  return (
    <div
      role="img"
      aria-label={`Accelfied: top ${service} companies, ${where} ${year}`}
      className="relative w-24 shrink-0 rotate-2 drop-shadow-[0_14px_18px_rgb(23_49_59/0.22)] transition-transform duration-500 hover:-translate-y-1 hover:rotate-0 sm:w-32 sm:rotate-3 motion-reduce:transform-none"
    >
      <div className="relative z-10 overflow-hidden rounded-[18px] border-4 border-night bg-white text-center sm:rounded-[22px]">
        <div className="flex items-center justify-center gap-1.5 bg-night py-1.5 font-semibold tracking-tight text-white sm:py-2">
          <span className="grid size-3 place-items-center rounded-[3px] bg-brand sm:size-[15px]" aria-hidden="true">
            <svg viewBox="0 0 10 10" className="size-2 sm:size-2.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2.5 5.2 5 2.8l2.5 2.4M2.5 7.6 5 5.2l2.5 2.4" />
            </svg>
          </span>
          <span className="text-[11.5px] sm:text-[15px]">accelfied</span>
        </div>
        <div className="px-1.5 pt-2 pb-1.5 sm:pt-2.5 sm:pb-2">
          <p className="text-[6.5px] font-extrabold tracking-[0.22em] text-night sm:text-[9px]">TOP</p>
          <p className="my-1 line-clamp-3 text-[11px] leading-[1.12] font-extrabold text-night sm:text-[14.5px]">{service}</p>
          <p className="text-[6.5px] font-extrabold tracking-[0.22em] text-accent sm:text-[8px]">COMPANIES</p>
        </div>
        <p
          className={`truncate bg-brand px-1 py-1 font-extrabold text-white uppercase sm:py-1.5 ${
            where.length > 9 ? 'text-[7px] tracking-[0.04em] sm:text-[9px]' : 'text-[8px] tracking-[0.16em] sm:text-[10.5px]'
          }`}
        >
          {where} {year}
        </p>
      </div>
      <span aria-hidden="true" className="absolute -bottom-4 left-[18px] h-[26px] w-4 rotate-[8deg] bg-brand [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)] sm:-bottom-5 sm:left-6 sm:h-[34px] sm:w-[22px]" />
      <span aria-hidden="true" className="absolute right-[18px] -bottom-4 h-[26px] w-4 -rotate-[8deg] bg-brand [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)] sm:right-6 sm:-bottom-5 sm:h-[34px] sm:w-[22px]" />
    </div>
  );
}

/** Tabs pinned with the filter bar: the list, every location page, the sections below, and the calculator. */
export function ListingTabs({ content, total, hasPosts }: { content: ListingContent; total: number; hasPosts: boolean }) {
  return (
    <nav aria-label="On this page" className="-mx-4 flex items-center overflow-x-auto px-2 [scrollbar-width:none] sm:mx-0 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      <a href="#companies" aria-current="page" className="listing-tab">
        All companies
        <span className="ml-1.5 rounded-full bg-brand-tint px-[7px] py-0.5 text-[11.5px] text-brand">{formatCount(total)}</span>
      </a>
      {content.menu.length > 0 && <LocationsMenu groups={content.menu} />}
      <a href="#why-trust" className="listing-tab">
        Why trust us
      </a>
      {hasPosts && (
        <a href="#guides" className="listing-tab">
          Guides
        </a>
      )}
      <a href="#faq" className="listing-tab">
        FAQ
      </a>
      {content.calculator && (
        <Link href={content.calculator.href} prefetch={false} className="listing-tab gap-1.5 !text-accent">
          <Calculator className="size-4" aria-hidden="true" />
          Cost calculator
        </Link>
      )}
      <Link
        href={content.shortlistHref}
        className="my-1.5 ml-auto hidden h-10 shrink-0 items-center gap-2 rounded-xl bg-night px-4 text-[13.5px] font-bold text-white transition hover:-translate-y-px hover:bg-night-soft lg:inline-flex"
      >
        <Sparkles className="size-4" aria-hidden="true" />
        Get a free shortlist
      </Link>
    </nav>
  );
}

/** Everything under the list: quote banner, why trust us, matching guides, FAQ. */
export function ListingBelow({ content, service }: { content: ListingContent; service: string }) {
  return (
    <>
      <QuoteBanner href={content.shortlistHref} />
      <WhyTrust />
      {content.posts.length > 0 && <Guides posts={content.posts} service={service} />}
      <Faq items={content.faq} />
    </>
  );
}

function QuoteBanner({ href }: { href: string }) {
  return (
    <section className="relative mt-12 grid overflow-hidden rounded-[22px] bg-[linear-gradient(120deg,#17313b_0%,#1e4553_55%,#1b7499_130%)] text-white sm:rounded-[26px] lg:min-h-[13.75rem] lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:items-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:linear-gradient(90deg,transparent_30%,#000)]"
      />
      <div className="relative px-5 py-6 sm:px-10 sm:py-8">
        <p className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold tracking-[0.14em] text-[#8ccbe2] uppercase">
          <Sparkles className="size-3.5" aria-hidden="true" /> Free for clients
        </p>
        <h2 className="mt-2.5 mb-5 max-w-xl font-display text-[1.4rem] leading-[1.18] font-semibold tracking-tight sm:text-[1.8rem]">
          Describe your project once. <em className="text-[#ffb4ae] not-italic">Matching companies</em> send you their quotes.
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href={href}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-brand px-6 text-[15px] font-bold shadow-[0_14px_26px_-12px_rgb(199_54_47/0.8)] transition hover:-translate-y-0.5 sm:w-auto"
          >
            Get quotes <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <p className="text-[13px] text-[#bfd6de]">Compare offers side by side, then talk only to the ones you like.</p>
        </div>
      </div>
      <div aria-hidden="true" className="relative hidden h-full min-h-[13.75rem] lg:block">
        <div className="absolute top-10 right-7 h-[124px] w-24 rotate-6 rounded-[14px] border border-white/25 bg-white/10 p-3">
          {['w-[70%] bg-[#ffb4ae]', 'w-full bg-white/40', 'w-[80%] bg-white/40', 'w-[55%] bg-white/40', 'w-full bg-white/40'].map((c, i) => (
            <span key={i} className={`mb-2 block h-1.5 rounded ${c}`} />
          ))}
        </div>
        <QuoteChip className="top-8 left-5" letter="A" tone="bg-accent" title="Quote received" text="Fixed price · 10 weeks" tick />
        <QuoteChip className="top-[5.75rem] left-16 [animation-delay:-2s]" letter="B" tone="bg-brand" title="Quote received" text="Hourly · 12 weeks" tick />
        <QuoteChip className="top-[9.6rem] left-8 [animation-delay:-4s]" letter="C" tone="bg-saffron" title="Wants a quick call" text="To understand your brief" />
      </div>
    </section>
  );
}

function QuoteChip({ className, letter, tone, title, text, tick }: { className: string; letter: string; tone: string; title: string; text: string; tick?: boolean }) {
  return (
    <div className={`listing-float absolute flex items-center gap-2.5 rounded-[14px] bg-white px-3 py-2.5 text-ink shadow-[0_18px_30px_-16px_rgb(0_0_0/0.45)] ${className}`}>
      <span className={`grid size-[30px] place-items-center rounded-[9px] text-[13px] font-extrabold text-white ${tone}`}>{letter}</span>
      <span className="leading-tight">
        <b className="block text-[13px]">{title}</b>
        <small className="text-[11.5px] text-ink-faint">{text}</small>
      </span>
      {tick && <ShieldCheck className="ml-1 size-[18px] text-[#1c7a4f]" />}
    </div>
  );
}

function WhyTrust() {
  const steps = [
    ['A client writes a review', 'About the project, the result and the cost.'],
    ['Our team checks it', 'It stays "pending" until the details check out.'],
    ['It goes live', "The company's rating updates on every list."],
  ];
  return (
    <section id="why-trust" aria-labelledby="why-trust-title" className="listing-anchor mt-14 grid gap-6 border-t border-line pt-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-10">
      <div>
        <div className="flex items-center gap-3.5">
          <span className="grid size-[46px] shrink-0 place-items-center rounded-[14px] bg-brand-tint text-brand" aria-hidden="true">
            <ShieldCheck className="size-6" />
          </span>
          <h2 id="why-trust-title" className="font-display text-[1.4rem] font-semibold tracking-tight text-ink sm:text-[1.75rem]">
            Why trust Accelfied
          </h2>
        </div>
        <div className="mt-4 space-y-3 text-[14.5px] leading-[1.7] text-ink-soft sm:text-[15.5px]">
          <p>
            Accelfied helps you pick a partner on evidence instead of sales pitches. Every rating on this page comes from a client who worked with the
            company and wrote about it in their own words.
          </p>
          <p>Before a review goes live, our team reads it and checks the reviewer&apos;s details against the project. Reviews that don&apos;t pass are never published.</p>
          <details className="group">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm font-bold text-accent hover:text-brand [&::-webkit-details-marker]:hidden">
              <Plus className="size-4 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
              <span className="group-open:hidden">Read more</span>
              <span className="hidden group-open:inline">Read less</span>
            </summary>
            <p className="mt-3">
              Companies cannot change the score or the text of a review. The order of this list uses client ratings and review count. A paid Sponsored
              place is always labelled and never moves a company up the main list. The Premier badge cannot be bought: it is earned at 10 or more
              reviews with an average of 4.5 or higher.
            </p>
          </details>
        </div>
      </div>
      <ol className="self-start rounded-[20px] border border-line bg-surface px-[18px] py-2">
        {steps.map(([title, text], index) => (
          <li key={title} className="flex gap-3 border-line py-3 text-[13.5px] leading-normal text-ink-soft [&+&]:border-t [&+&]:border-dashed">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-tint text-[13px] font-extrabold text-accent">{index + 1}</span>
            <span>
              <b className="block text-sm text-ink">{title}</b>
              {text}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

const COVER_TONES = ['from-night to-accent', 'from-brand to-[#7e1f1a]', 'from-saffron to-[#9a6512]'];

function Guides({ posts, service }: { posts: RelatedPost[]; service: string }) {
  return (
    <section id="guides" aria-labelledby="guides-title" className="listing-anchor mt-14 border-t border-line pt-10">
      <div className="flex items-start justify-between gap-4">
        <h2 id="guides-title" className="font-display text-[1.4rem] font-semibold tracking-tight text-ink sm:text-[1.75rem]">
          Guides for hiring a {service.toLowerCase()} company
        </h2>
        <Link href="/blog" className="mt-1.5 inline-flex shrink-0 items-center gap-1.5 text-[13px] font-bold whitespace-nowrap text-accent hover:text-brand sm:text-sm">
          All articles <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <div className="-mr-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto pr-4 [scrollbar-width:none] sm:mr-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pr-0 [&::-webkit-scrollbar]:hidden">
        {posts.map((post, index) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="group w-[82%] shrink-0 snap-start overflow-hidden rounded-[20px] border border-line bg-surface transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_40px_-24px_rgb(23_49_59/0.4)] sm:w-auto motion-reduce:transform-none"
          >
            <div className={`relative grid h-[150px] place-items-center bg-gradient-to-br text-white ${COVER_TONES[index % COVER_TONES.length]}`}>
              {post.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.coverUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
              ) : (
                <BookOpen className="size-11 opacity-90" aria-hidden="true" />
              )}
              {post.tags[0] && (
                <span className="absolute top-3.5 left-3.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-ink uppercase">{post.tags[0]}</span>
              )}
            </div>
            <div className="px-[18px] pt-4 pb-[18px]">
              <h3 className="font-display text-[17px] leading-snug font-semibold text-ink">{post.title}</h3>
              {post.excerpt && <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-ink-faint">{post.excerpt}</p>}
              <span className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-brand">
                Read guide <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Faq({ items }: { items: FaqItem[] }) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="listing-anchor mt-14 border-t border-line pt-10 pb-4">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: items.map((item) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: plainText(item.a, item.list) } })),
        }}
      />
      <h2 id="faq-title" className="font-display text-[1.4rem] font-semibold tracking-tight text-ink sm:text-[1.75rem]">
        Questions clients ask
      </h2>
      <div className="mt-5 grid max-w-[55rem] gap-2.5">
        {items.map((item, index) => (
          <details key={item.q} open={index === 0} className="listing-faq group rounded-2xl border border-line bg-surface transition-shadow open:border-line-strong open:shadow-[0_10px_24px_-18px_rgb(23_49_59/0.35)]">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 text-[14.5px] font-bold text-ink sm:px-[18px] sm:py-4 sm:text-[15.5px]">
              <h3 className="flex-1">{item.q}</h3>
              <span className="listing-faq-icon grid size-7 shrink-0 place-items-center rounded-full bg-paper transition duration-300" aria-hidden="true">
                <Plus className="size-3.5" />
              </span>
            </summary>
            <div className="listing-intro px-4 pb-4 text-[14px] leading-[1.65] text-ink-soft sm:px-[18px] sm:text-[14.5px]">
              <p>
                <Para parts={item.a} />
              </p>
              {item.list && (
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {item.list.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

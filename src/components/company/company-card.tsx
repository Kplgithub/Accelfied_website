import { ArrowRight, DollarSign, MapPin, Timer, Users } from 'lucide-react';
import Link from 'next/link';
import { countryName } from '@/lib/countries';
import { formatRating, pluralize } from '@/lib/format';
import { hourlyRateLabel, minProjectLabel, teamSizeLabel } from '@/lib/labels';
import type { CardInsight, CompanySummary } from '@/lib/types';
import { VerifiedBadge } from '../ui/badge';
import { Stars } from '../ui/stars';
import { CardHighlights, CardQuote, type Highlight } from './card-extras';
import { CompanyLogo } from './company-logo';
import { SaveButton } from './save-button';

/**
 * One company in a listing. `sponsored` marks a paid place at the top of a directory page,
 * labelled so clients always know. `insights` adds the review quote and highlights; without
 * it (or without real review data) those parts are simply left out.
 */
export function CompanyCard({
  company,
  highlightService,
  sponsored = false,
  insights,
}: {
  company: CompanySummary;
  highlightService?: string;
  sponsored?: boolean;
  insights?: CardInsight;
}) {
  const hq = company.headquarters;
  const facts = [
    { icon: DollarSign, label: 'Min. project', value: minProjectLabel(company.minProjectSize) },
    { icon: Timer, label: 'Hourly rate', value: hourlyRateLabel(company.hourlyRate) },
    { icon: Users, label: 'Team size', value: teamSizeLabel(company.teamSize) },
    {
      icon: MapPin,
      label: 'Location',
      value: `${hq.city}, ${countryName(hq.countryCode)}${company.locationCount > 1 ? ` +${company.locationCount - 1}` : ''}`,
    },
  ];
  const highlights = insights ? toHighlights(insights, company.rating.count) : [];
  const profileHref = `/profile/${company.slug}`;

  return (
    <article
      className={`company-card group/card @container relative isolate rounded-[1.375rem] border bg-surface shadow-[var(--shadow-card)] transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] hover:-translate-y-1 hover:border-line-strong hover:shadow-[var(--shadow-lift)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
        sponsored ? 'company-card--sponsored' : company.premier ? 'border-saffron/40' : 'border-line'
      }`}
    >
      {company.premier && !sponsored && (
        <span aria-hidden="true" className="absolute inset-x-6 -top-px h-[3px] rounded-b bg-gradient-to-r from-saffron/60 via-saffron to-saffron/60" />
      )}
      <span aria-hidden="true" className="company-card__sheen" />

      <div className="grid @3xl:grid-cols-[minmax(0,1fr)_17.5rem]">
        {/* Story: who they are, what clients say, what they do. */}
        <div className="min-w-0 p-4 @md:px-6 @md:pt-5 @md:pb-5">
          <div className="flex gap-3.5 @md:gap-4">
            <span className="relative h-fit shrink-0 transition-transform duration-500 group-hover/card:scale-[1.04] group-hover/card:-rotate-2 motion-reduce:transform-none">
              <span className="@md:hidden">
                <CompanyLogo name={company.name} logoUrl={company.logoUrl} size={54} />
              </span>
              <span className="hidden @md:block">
                <CompanyLogo name={company.name} logoUrl={company.logoUrl} size={66} />
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                <h3 className="font-display text-[19px] leading-tight font-semibold tracking-tight text-ink @md:text-[23px]">
                  <Link
                    href={profileHref}
                    className="bg-gradient-to-r from-brand to-brand bg-[length:0_2px] bg-left-bottom bg-no-repeat transition-[background-size,color] duration-300 after:absolute after:inset-0 after:rounded-[1.375rem] hover:bg-[length:100%_2px] hover:text-brand"
                  >
                    {company.name}
                  </Link>
                </h3>
                {company.verified && <VerifiedBadge premier={company.premier} />}
                {sponsored && (
                  <span className="rounded-md bg-paper-deep px-2 py-0.5 text-[10.5px] font-semibold tracking-[0.08em] text-ink-faint uppercase">Sponsored</span>
                )}
              </div>
              {company.tagline && <p className="mt-1 line-clamp-2 text-[13.5px] leading-snug text-ink-soft @md:text-[14.5px]">{company.tagline}</p>}
              <div className="mt-2.5 hidden @md:block">
                <Rating company={company} profileHref={profileHref} />
              </div>
            </div>
          </div>
          <div className="mt-3 @md:hidden">
            <Rating company={company} profileHref={profileHref} />
          </div>

          {insights?.quote && <CardQuote text={insights.quote.text} author={insights.quote.author} />}
          <ServiceFocus services={company.services} highlight={highlightService} />
        </div>

        {/* Decision panel: key facts and actions. */}
        <aside className="relative z-10 flex flex-col border-t border-line bg-gradient-to-b from-[#fafcfd] to-[#f4f8fa] p-4 @md:px-6 @3xl:rounded-tr-[1.3rem] @3xl:border-t-0 @3xl:border-l @3xl:p-5 [.company-card:not(:has(.card-highlights))_&]:rounded-b-[1.3rem] @3xl:[.company-card:not(:has(.card-highlights))_&]:rounded-bl-none">
          <dl className="grid grid-cols-2 gap-x-3 gap-y-3 @3xl:gap-y-3.5">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="group/fact flex min-w-0 items-center gap-2.5 @3xl:flex-col @3xl:items-start @3xl:gap-1.5">
                <span className="grid size-[30px] shrink-0 place-items-center rounded-[9px] bg-surface text-accent ring-1 ring-line transition duration-300 ring-inset group-hover/fact:-rotate-6 group-hover/fact:bg-accent group-hover/fact:text-white motion-reduce:transform-none">
                  <Icon className="size-[15px]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-[11px] text-ink-faint @3xl:text-[11.5px]">{label}</dt>
                  <dd className="truncate text-[13.5px] font-semibold text-ink @3xl:text-sm">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
          <div className="mt-auto flex gap-2 pt-3.5 @3xl:flex-col @3xl:pt-4">
            <Link
              href={`/get-a-quote?company=${company.slug}`}
              className="btn-shine relative inline-flex h-[42px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl bg-brand px-3 text-[13.5px] font-semibold whitespace-nowrap text-white shadow-[0_10px_20px_-12px_rgb(199_54_47/0.9)] transition hover:-translate-y-px hover:bg-brand-strong @3xl:flex-none @3xl:text-sm [&:hover_svg]:translate-x-1"
            >
              Get a quote
              <ArrowRight className="size-4 transition-transform duration-300" aria-hidden="true" />
            </Link>
            <div className="flex flex-1 gap-2 @3xl:flex-none">
              <Link
                href={profileHref}
                className="inline-flex h-[42px] flex-1 items-center justify-center rounded-xl border border-line-strong bg-surface px-3 text-[13.5px] font-semibold whitespace-nowrap text-ink transition hover:border-ink @3xl:text-sm"
              >
                View profile
              </Link>
              <SaveButton slug={company.slug} name={company.name} variant="card" />
            </div>
          </div>
        </aside>
      </div>

      {highlights.length > 0 && <CardHighlights items={highlights} />}
    </article>
  );
}

function Rating({ company, profileHref }: { company: CompanySummary; profileHref: string }) {
  const { average, count } = company.rating;
  if (count === 0) {
    return (
      <div className="relative z-10 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px] text-ink-faint">
        <Stars value={0} size={15} />
        <span>No reviews yet</span>
        <Link
          href={`/write-a-review?company=${company.slug}`}
          className="font-semibold text-brand decoration-brand/40 decoration-dashed underline-offset-4 hover:underline"
        >
          Worked with them? Write the first review
        </Link>
      </div>
    );
  }
  return (
    <div className="relative z-10 flex flex-wrap items-center gap-2.5" aria-label={`Rated ${formatRating(average)} out of 5 from ${pluralize(count, 'review')}`}>
      <span className="inline-flex items-center gap-2 rounded-xl bg-paper px-2.5 py-1 ring-1 ring-line/70 ring-inset">
        <span className="font-display text-[19px] leading-none font-semibold text-ink">{formatRating(average)}</span>
        <Stars value={average} size={15} />
      </span>
      <Link href={`${profileHref}#reviews`} className="group/rev inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand">
        <span className="border-b-[1.5px] border-line-strong transition-colors group-hover/rev:border-brand">{pluralize(count, 'review')}</span>
        <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/rev:translate-x-0.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

const SEGMENT_COLOURS = ['bg-brand', 'bg-accent', 'bg-night', 'bg-[#9db7c1]'];

function ServiceFocus({ services, highlight }: { services: CompanySummary['services']; highlight?: string }) {
  if (!services.length) return null;
  const shown = services.slice(0, 4);
  const legend = services.slice(0, 3);
  const more = services.length - legend.length;
  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between text-[11px] font-bold tracking-[0.12em] text-ink-faint uppercase">
        <span>Service focus</span>
        {more > 0 && <span className="text-xs font-semibold tracking-normal text-accent normal-case">+{pluralize(more, 'more service')}</span>}
      </div>
      <div className="relative z-10 flex h-2.5 gap-[3px]">
        {shown.map((service, index) => (
          <span
            key={service.slug}
            className={`service-seg group/seg relative rounded-full transition-transform duration-200 hover:scale-y-[1.35] ${SEGMENT_COLOURS[index]}`}
            style={{ flexGrow: service.percent, animationDelay: `${index * 120}ms` }}
            title={`${service.percent}% ${service.name}`}
          >
            <span className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 hidden -translate-x-1/2 rounded-lg bg-night px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white opacity-0 transition-opacity duration-200 group-hover/seg:opacity-100 @md:block">
              {service.percent}% {service.name}
            </span>
          </span>
        ))}
      </div>
      <ul className="mt-2.5 grid gap-1.5 @md:grid-cols-3 @md:gap-2">
        {legend.map((service, index) => (
          <li key={service.slug} className="flex min-w-0 items-center gap-2 text-[12.5px] text-ink-soft @md:text-[13px]">
            <i className={`size-2.5 shrink-0 rounded-[3px] ${SEGMENT_COLOURS[index]}`} aria-hidden="true" />
            <b className="font-bold text-ink tabular-nums">{service.percent}%</b>
            <span className={`truncate ${service.slug === highlight ? 'font-semibold text-ink' : ''}`}>{service.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Only facts backed by real reviews or the company's own profile become highlights. */
function toHighlights(insight: CardInsight, reviewCount: number): Highlight[] {
  const items: Highlight[] = [];
  if (insight.topService && reviewCount > 0) {
    items.push({
      key: 'service',
      tone: 'brand',
      icon: 'reviews',
      value: pluralize(insight.topService.reviews, 'review'),
      label: `for ${insight.topService.name}`,
      detail: `${insight.topService.reviews} of ${pluralize(reviewCount, 'published review')} are about ${insight.topService.name} projects.`,
    });
  }
  if (insight.industries.count > 0) {
    items.push({
      key: 'industries',
      tone: 'accent',
      icon: 'industries',
      value: pluralize(insight.industries.count, 'industry', 'industries'),
      label: 'served',
      detail: 'Industries this company works in:',
      tags: insight.industries.count > insight.industries.names.length
        ? [...insight.industries.names, `+${insight.industries.count - insight.industries.names.length}`]
        : insight.industries.names,
    });
  }
  if (insight.costRating !== null) {
    items.push({
      key: 'cost',
      tone: 'night',
      icon: 'cost',
      value: `${formatRating(insight.costRating)} / 5`,
      label: 'value for money',
      detail: 'Average cost score clients gave in their published reviews.',
    });
  }
  if (insight.clientLocations.count > 0) {
    items.push({
      key: 'locations',
      tone: 'saffron',
      icon: 'locations',
      value: pluralize(insight.clientLocations.count, 'client location'),
      label: 'from reviews',
      detail: 'Where reviewing clients are based:',
      tags: insight.clientLocations.count > insight.clientLocations.names.length
        ? [...insight.clientLocations.names, `+${insight.clientLocations.count - insight.clientLocations.names.length}`]
        : insight.clientLocations.names,
    });
  }
  return items;
}

import { ExternalLink, Pencil, Trash2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { removePortfolioItem } from '@/app/dashboard-actions';
import { DashboardHeader, Panel } from '@/components/dashboard/bits';
import { NoCompany } from '@/components/dashboard/no-company';
import { PortfolioForm } from '@/components/dashboard/portfolio-form';
import { getMyCompany } from '@/lib/account-data';

export const metadata: Metadata = { title: 'Portfolio' };

const HERE = '/dashboard/company/portfolio';

export default async function PortfolioPage({ searchParams }: PageProps<'/dashboard/company/portfolio'>) {
  const { edit } = await searchParams;
  const company = await getMyCompany(HERE);
  if (!company || company.status === 'rejected') return <NoCompany />;
  const editing = typeof edit === 'string' ? company.portfolio.find((item) => item.id === edit) : undefined;
  const services = company.services.map(({ slug, name }) => ({ slug, name }));
  return (
    <>
      <DashboardHeader eyebrow={company.name} title="Portfolio" intro="Show the projects you are proud of. They appear on your public profile." />
      {company.portfolio.length > 0 && (
        <ul className="mb-8 grid gap-4 sm:grid-cols-2">
          {company.portfolio.map((item) => (
            <li key={item.id} className="flex flex-col rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium text-ink">{item.title}</p>
                <div className="flex shrink-0 items-center gap-1">
                  <Link
                    href={`${HERE}?edit=${item.id}#portfolio-form`}
                    aria-label={`Edit ${item.title}`}
                    aria-current={editing?.id === item.id ? 'true' : undefined}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-faint hover:bg-accent-tint hover:text-accent aria-[current=true]:bg-accent-tint aria-[current=true]:text-accent"
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </Link>
                  <form action={removePortfolioItem}>
                    <input type="hidden" name="id" value={item.id} />
                    <button type="submit" aria-label={`Remove ${item.title}`} className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-faint hover:bg-danger-tint hover:text-danger">
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </form>
                </div>
              </div>
              {item.description && <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{item.description}</p>}
              {item.url && (
                <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-medium text-accent underline-offset-4 hover:underline">
                  View project
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      <div id="portfolio-form" className="scroll-mt-24">
        {editing ? (
          <Panel title={`Edit ${editing.title}`}>
            <PortfolioForm key={editing.id} services={services} item={editing} cancelHref={HERE} />
          </Panel>
        ) : (
          <Panel title="Add a project">
            <PortfolioForm key="new" services={services} />
          </Panel>
        )}
      </div>
    </>
  );
}

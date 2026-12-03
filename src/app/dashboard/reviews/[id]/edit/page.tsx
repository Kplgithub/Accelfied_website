import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DashboardHeader } from '@/components/dashboard/bits';
import { ReviewWizard } from '@/components/forms/review-wizard';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { getMyReview } from '@/lib/account-data';
import { getCompany, getServiceGroups } from '@/lib/data';
import { getCurrentUser } from '@/lib/session';
import type { ReviewDraft } from '@/lib/types';

export const metadata: Metadata = { title: 'Edit your review', robots: { index: false, follow: false } };

export default async function EditReviewPage({ params }: PageProps<'/dashboard/reviews/[id]/edit'>) {
  const { id } = await params;
  const here = `/dashboard/reviews/${id}/edit`;
  const [review, user, groups] = await Promise.all([getMyReview(here, id), getCurrentUser(), getServiceGroups()]);
  if (!review || !user) notFound();
  const company = await getCompany(review.company.slug);
  if (!company) notFound();

  if (review.status === 'rejected') {
    return (
      <>
        <DashboardHeader eyebrow="Hiring" title="Edit your review" intro={`Your review of ${company.name}.`} />
        <EmptyState title="This review was declined" action={<ButtonLink href={`/write-a-review?company=${company.slug}`}>Write a new review</ButtonLink>}>
          A declined review cannot be edited. You can write a new one.
        </EmptyState>
      </>
    );
  }

  // The saved review fills the same form a new review uses.
  const answers: ReviewDraft['answers'] = {
    'project.title': review.project.title,
    'project.serviceSlug': review.project.serviceSlug,
    'project.budget': review.project.budget,
    'project.startedOn': review.startedOn,
    'project.endedOn': review.endedOn ?? '',
    'project.ongoing': review.project.ongoing,
    'ratings.overall': review.ratings.overall,
    'ratings.quality': review.ratings.quality,
    'ratings.schedule': review.ratings.schedule,
    'ratings.cost': review.ratings.cost,
    'ratings.willingToRefer': review.ratings.willingToRefer,
    'content.background': review.content.background,
    'content.challenge': review.content.challenge,
    'content.solution': review.content.solution,
    'content.results': review.content.results,
    'reviewer.name': review.reviewer.name ?? '',
    'reviewer.jobTitle': review.reviewer.jobTitle,
    'reviewer.companyName': review.reviewer.companyName ?? '',
    'reviewer.companySize': review.reviewer.companySize,
    'reviewer.industry': review.reviewer.industry,
    'reviewer.location': review.reviewer.location,
    'reviewer.anonymous': review.anonymous,
  };
  const draft: ReviewDraft = { companySlug: company.slug, step: 0, answers, updatedAt: review.submittedAt };

  return (
    <>
      <DashboardHeader
        eyebrow="Hiring"
        title={`Edit your review of ${company.name}`}
        intro={review.status === 'published' ? 'After you save, our team checks the review again. It leaves the profile until it is approved.' : 'Your review is still waiting for our team. Changes are checked with it.'}
      />
      <div className="max-w-3xl rounded-[var(--radius-card)] border border-line bg-surface p-6 sm:p-10">
        <ReviewWizard
          editId={id}
          draft={draft}
          company={{ slug: company.slug, name: company.name, services: company.services.map(({ slug, name }) => ({ slug, name })) }}
          groups={groups}
          account={{ name: `${user.firstName} ${user.lastName}`, email: user.email }}
        />
      </div>
    </>
  );
}

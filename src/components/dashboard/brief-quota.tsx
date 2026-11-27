import { Lock, Sparkles } from 'lucide-react';
import Link from 'next/link';
import type { BriefAccess } from '@/lib/types';

/** Free project briefs used, as a small meter, with the way to unlimited briefs. Hidden on the Verified plan. */
export function BriefQuota({ access }: { access: BriefAccess | null }) {
  if (!access || access.paid) return null;
  const full = access.remaining === 0;
  const percent = Math.round((access.used / access.freeLimit) * 100);
  return (
    <section
      aria-label="Free project briefs"
      className={`mb-6 flex flex-col gap-4 rounded-[var(--radius-card)] border p-5 sm:flex-row sm:items-center sm:p-6 ${full ? 'border-brand/30 bg-brand-tint' : 'border-line bg-surface'}`}
    >
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${full ? 'bg-brand text-white' : 'bg-accent-tint text-accent'}`}>
        {full ? <Lock className="size-5" aria-hidden="true" /> : <Sparkles className="size-5" aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">
          {full
            ? access.locked > 0
              ? `${access.locked} ${access.locked === 1 ? 'brief is' : 'briefs are'} waiting for you`
              : `You have used all ${access.freeLimit} free briefs`
            : `${access.used} of ${access.freeLimit} free briefs used`}
        </p>
        <p className="mt-0.5 text-sm text-ink-soft">
          {full
            ? 'New briefs are saved and emailed to you, but locked. Join the Verified plan to read every brief, see client email and phone, and reply.'
            : `A free profile gets ${access.freeLimit} project briefs in total. The Verified plan gives you unlimited briefs with client email and phone.`}
        </p>
        <div className="mt-3 h-2 max-w-sm overflow-hidden rounded-full bg-line" role="presentation">
          <div className={`h-full rounded-full ${full ? 'bg-brand' : 'bg-accent'}`} style={{ width: `${percent}%` }} />
        </div>
      </div>
      <Link
        href="/dashboard/company/verified"
        className="inline-flex h-11 shrink-0 items-center justify-center self-start rounded-full bg-brand px-6 text-[15px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-strong sm:self-center"
      >
        Get unlimited briefs
      </Link>
    </section>
  );
}

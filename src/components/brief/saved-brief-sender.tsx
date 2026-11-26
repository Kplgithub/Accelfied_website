'use client';

import { FileText, Send } from 'lucide-react';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { sendBrief } from '@/app/brief-actions';
import { initialFormState } from '@/lib/form-state';
import { budgetLabel, timelineLabel } from '@/lib/labels';
import type { ProjectBrief } from '@/lib/types';
import { FormAlert, SubmitButton } from '../forms/form-bits';
import { formFields } from '../forms/use-form-fields';
import { ButtonLink } from '../ui/button';
import { Field, Input, Select } from '../ui/field';

interface Props {
  companySlug: string;
  companyName: string;
  briefs: ProjectBrief[];
  contactName: string;
}

/** Lets a client pick one of their saved project briefs and send it directly to a chosen company. */
export function SavedBriefSender({ companySlug, companyName, briefs, contactName }: Props) {
  const [selectedId, setSelectedId] = useState(briefs[0]?.id ?? '');
  const [state, action] = useActionState(sendBrief, initialFormState);
  const { value, error } = formFields(state);

  const selected = briefs.find((item) => item.id === selectedId) ?? briefs[0];
  if (!selected) return null;

  if (state.status === 'success') {
    return (
      <div role="status" className="rounded-2xl border border-accent/30 bg-accent-tint/60 p-5">
        <p className="font-display text-lg font-semibold text-ink">Brief sent to {companyName}</p>
        <p className="mt-1 text-sm text-ink-soft">{state.message} Their reply will appear in your Messages.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <ButtonLink href={`/dashboard/briefs/${selected.id}`} size="sm">
            View brief
          </ButtonLink>
          <ButtonLink href="/dashboard/messages" size="sm" variant="secondary">
            Open messages
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="id" value={selected.id} />
      <input type="hidden" name="companySlugs" value={companySlug} />
      <FormAlert state={state} />

      {briefs.length > 1 && (
        <Field label="Choose a saved brief" name="briefId">
          {(ids) => (
            <Select id={ids.id} value={selected.id} onChange={(event) => setSelectedId(event.target.value)}>
              {briefs.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.serviceName} · {budgetLabel(item.budget)} · {timelineLabel(item.timeline)}
                  {item.status === 'sent' ? ` (sent to ${item.sentCount})` : ' (draft)'}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}

      <div className="rounded-2xl border border-line bg-paper/70 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="size-4 shrink-0 text-accent" aria-hidden="true" />
            <p className="font-medium text-ink">{selected.serviceName}</p>
          </div>
          <Link href={`/dashboard/briefs/${selected.id}`} className="text-xs font-medium text-accent underline-offset-4 hover:underline">
            View / edit brief
          </Link>
        </div>
        <p className="mt-1.5 text-xs text-ink-soft">
          Budget: {budgetLabel(selected.budget)} · Start: {timelineLabel(selected.timeline)}
          {selected.status === 'sent' ? ` · Already sent to ${selected.sentCount}` : ' · Draft'}
        </p>
        <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{selected.goal || selected.introduction}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" name="contactName" error={error('contactName')}>
          {(ids) => (
            <Input
              id={ids.id}
              name="contactName"
              autoComplete="name"
              defaultValue={value('contactName') || contactName}
              aria-invalid={ids.invalid}
              aria-describedby={ids.describedBy}
            />
          )}
        </Field>
        <Field label="Phone" name="contactPhone" optional hint="Only this company sees it." error={error('contactPhone')}>
          {(ids) => <Input id={ids.id} type="tel" name="contactPhone" autoComplete="tel" defaultValue={value('contactPhone')} aria-describedby={ids.describedBy} />}
        </Field>
      </div>

      <SubmitButton pendingLabel="Sending brief…">
        <Send className="size-4" aria-hidden="true" />
        Send saved brief to {companyName}
      </SubmitButton>
    </form>
  );
}

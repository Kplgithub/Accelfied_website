'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { addPortfolioItem, updatePortfolioItem } from '@/app/dashboard-actions';
import { initialFormState } from '@/lib/form-state';
import type { OwnedCompany } from '@/lib/types';
import { Field, Input, Select, Textarea } from '../ui/field';
import { ImageUpload } from '../forms/image-upload';
import { FormAlert, FormSaved, SubmitButton } from '../forms/form-bits';
import { formFields } from '../forms/use-form-fields';

type PortfolioItem = OwnedCompany['portfolio'][number];

/** Adds a project, or, given `item`, edits that project with the same fields filled in. */
export function PortfolioForm({ services, item, cancelHref }: { services: Array<{ slug: string; name: string }>; item?: PortfolioItem; cancelHref?: string }) {
  const [state, action] = useActionState(item ? updatePortfolioItem : addPortfolioItem, initialFormState);
  const fields = formFields(state);
  const error = fields.error;
  // After a failed save keep what was typed; otherwise start from the saved project.
  const value = (name: keyof Omit<PortfolioItem, 'id'>) => (state.values ? fields.value(name) : (item?.[name] ?? ''));
  return (
    <form key={`${item?.id ?? 'new'}-${state.nonce}`} action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="space-y-3 sm:col-span-2">
        <FormAlert state={state} />
        <FormSaved state={state} />
      </div>
      <Field label="Project name" name="title" error={error('title')}>
        {(ids) => <Input id={ids.id} name="title" defaultValue={value('title')} aria-invalid={ids.invalid} aria-describedby={ids.describedBy} />}
      </Field>
      <Field label="Service" name="serviceSlug" optional error={error('serviceSlug')}>
        {(ids) => (
          <Select id={ids.id} name="serviceSlug" defaultValue={value('serviceSlug')} aria-describedby={ids.describedBy}>
            <option value="">Not specific</option>
            {services.map((service) => (
              <option key={service.slug} value={service.slug}>
                {service.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="sm:col-span-2">
        <Field label="What you did" name="description" optional error={error('description')}>
          {(ids) => <Textarea id={ids.id} name="description" rows={3} maxLength={1000} defaultValue={value('description')} aria-describedby={ids.describedBy} />}
        </Field>
      </div>
      <ImageUpload name="imageUrl" label="Project image" kind="portfolio" shape="wide" optional hint="A screenshot or photo, JPG, PNG or WebP." defaultValue={value('imageUrl')} error={error('imageUrl')} />
      <Field label="Live link" name="url" optional hint="Starting with https://" error={error('url')}>
        {(ids) => <Input id={ids.id} type="url" name="url" defaultValue={value('url')} aria-invalid={ids.invalid} aria-describedby={ids.describedBy} />}
      </Field>
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
        {item ? (
          <>
            <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
            {cancelHref && (
              <Link href={cancelHref} scroll={false} className="text-center text-sm font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline">
                Cancel
              </Link>
            )}
          </>
        ) : (
          <SubmitButton pendingLabel="Adding…">Add project</SubmitButton>
        )}
      </div>
    </form>
  );
}

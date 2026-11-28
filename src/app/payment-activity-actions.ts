'use server';

import { apiSend } from '@/lib/api';
import { getSessionToken } from '@/lib/session';
import { clientIp } from '@/lib/submit';

export type PaymentStep = 'opened' | 'closed' | 'failed' | 'paid';

/**
 * Tells the API what happened in the Razorpay window (opened, closed, refused, paid), for the
 * admin Payments page and the missed-payment reminders. The API checks the checkout belongs to
 * this company and never takes amounts or payments from here. Never throws: a payment must
 * not wait on, or fail because of, this note.
 */
export async function trackPayment(ref: string, step: PaymentStep, reason = ''): Promise<void> {
  const token = await getSessionToken();
  if (!token || typeof ref !== 'string' || !ref) return;
  const event: PaymentStep = (['opened', 'closed', 'failed', 'paid'] as const).find((value) => value === step) ?? 'opened';
  try {
    await apiSend<void>('POST', '/v1/me/payment-activity', { ref: ref.slice(0, 100), event, ...(reason ? { reason: String(reason).slice(0, 500) } : {}) }, { token, clientIp: await clientIp() });
  } catch (error) {
    console.error('Could not note payment step', error);
  }
}

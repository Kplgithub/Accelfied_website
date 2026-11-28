'use server';

import { apiSend } from '@/lib/api';
import { getSessionToken } from '@/lib/session';

const REF = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Tells the API that the signed-in visitor opened a personal link before making the account, so
 * the admin panel can show the company came through that link. The API counts only a new
 * account, once. "later" means nobody is signed in yet; "done" means it is settled either way.
 */
export async function notePersonalLinkSignup(ref: string): Promise<'done' | 'later'> {
  if (typeof ref !== 'string' || ref.length > 100 || !REF.test(ref)) return 'done';
  const token = await getSessionToken();
  if (!token) return 'later';
  try {
    await apiSend<{ recorded: boolean }>('POST', '/v1/me/personal-link-signup', { ref }, { token });
    return 'done';
  } catch (error) {
    console.error('Could not note personal link signup', error);
    return 'later';
  }
}

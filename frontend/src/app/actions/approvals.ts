'use server';

import { refresh } from 'next/cache';
import { ApiError, apiFetch } from '@/lib/api';
import type { FormState } from './shipments';

/** One action for both buttons: <button name="decision" value="approve|reject"> */
export async function decideApproval(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const decision = fd.get('decision') === 'reject' ? 'reject' : 'approve';
  const note = String(fd.get('note') ?? '').trim();

  if (decision === 'reject' && !note) return { error: 'Write a reason to reject' };

  try {
    await apiFetch(`/approvals/${id}/${decision}`, {
      method: 'POST',
      body: JSON.stringify(note ? { note } : {}),
    });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message }; // e.g. "You cannot decide on your own request"
    throw err;
  }
  refresh();
  return { ok: true };
}

export async function requestPaymentRelease(shipmentId: string): Promise<FormState> {
  try {
    await apiFetch(`/shipments/${shipmentId}/payment-release`, { method: 'POST' });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    throw err;
  }
  refresh();
  return { ok: true };
}

'use server';

import { refresh } from 'next/cache';
import { ApiError, apiFetch } from '@/lib/api';
import type { FormState } from './shipments';

const MAX_BYTES = 5 * 1024 * 1024; // same limit as the backend

export async function uploadDocument(shipmentId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const file = fd.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: 'Choose a file first' };
  // Quick check here for a friendly message – the backend checks again (size + real file type)
  if (file.size > MAX_BYTES) return { error: 'File is bigger than 5 MB' };

  const body = new FormData();
  body.append('type', String(fd.get('type') ?? 'other'));
  body.append('file', file, file.name);

  try {
    await apiFetch(`/shipments/${shipmentId}/documents`, { method: 'POST', body });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    throw err;
  }
  refresh();
  return { ok: true };
}

export async function reprocessDocument(documentId: string): Promise<void> {
  await apiFetch(`/documents/${documentId}/reprocess`, { method: 'POST' });
  refresh();
}

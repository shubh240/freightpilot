'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError, apiFetch } from '@/lib/api';
import type { Shipment } from '@/lib/types';

/** What every form action returns: an error to show, or ok */
export type FormState = { error?: string; ok?: boolean } | undefined;

const text = (fd: FormData, key: string) => String(fd.get(key) ?? '').trim();
const num = (fd: FormData, key: string) => Number(fd.get(key) || 0);

function toFormError(err: unknown): FormState {
  if (err instanceof ApiError) return { error: err.message }; // backend's validation message
  throw err; // unknown problem (or a redirect) → let Next.js handle it
}

export async function createShipment(_prev: FormState, fd: FormData): Promise<FormState> {
  const body = {
    shipperId: text(fd, 'shipperId') || undefined, // empty for shippers (backend uses their own id)
    origin: { city: text(fd, 'originCity'), state: text(fd, 'originState') },
    destination: { city: text(fd, 'destCity'), state: text(fd, 'destState') },
    material: text(fd, 'material'),
    weightKg: num(fd, 'weightKg'),
    freightAmount: num(fd, 'freightAmount'),
    advancePaid: num(fd, 'advancePaid'),
    pickupDate: text(fd, 'pickupDate'),
    expectedDeliveryDate: text(fd, 'expectedDeliveryDate') || undefined,
    ewayBillNumber: text(fd, 'ewayBillNumber') || undefined,
  };

  let created: Shipment;
  try {
    created = await apiFetch<Shipment>('/shipments', { method: 'POST', body: JSON.stringify(body) });
  } catch (err) {
    return toFormError(err);
  }
  redirect(`/shipments/${created.id}`); // outside try/catch (redirect throws on purpose)
}

// .bind(null, id) in the page fills in "id", the form fills in the rest
export async function assignVehicle(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const body = {
    vehicleNumber: text(fd, 'vehicleNumber').replace(/[\s-]/g, '').toUpperCase(), // "gj 05 ab 1234" → GJ05AB1234
    driverName: text(fd, 'driverName'),
    driverPhone: text(fd, 'driverPhone').replace(/\D/g, '').slice(-10), // keep last 10 digits
  };
  try {
    await apiFetch(`/shipments/${id}/vehicle`, { method: 'PATCH', body: JSON.stringify(body) });
  } catch (err) {
    return toFormError(err);
  }
  refresh(); // re-render the page with fresh data from the backend
  return { ok: true };
}

export async function updateStatus(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const body = { status: text(fd, 'status'), note: text(fd, 'note') || undefined };
  try {
    await apiFetch(`/shipments/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) });
  } catch (err) {
    return toFormError(err);
  }
  refresh();
  return { ok: true };
}

import Link from 'next/link';
import { Suspense } from 'react';
import { apiFetch } from '@/lib/api';
import { getCurrentUser, isStaff } from '@/lib/auth';
import { NewShipmentForm } from './new-shipment-form';

export const metadata = { title: 'New shipment · FreightPilot' };

export default function NewShipmentPage() {
  return (
    <div className="max-w-3xl">
      <Link href="/shipments" className="text-sm text-slate-500 hover:text-slate-800">
        ← All shipments
      </Link>
      <h1 className="mb-6 mt-3 text-2xl font-semibold">Book a shipment</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <Suspense fallback={<div className="h-96 animate-pulse rounded bg-slate-100" />}>
          <FormLoader />
        </Suspense>
      </div>
    </div>
  );
}

// Server Component: decides which version of the form to show
async function FormLoader() {
  const user = await getCurrentUser();
  const shippers = isStaff(user)
    ? await apiFetch<{ id: string; name: string; companyName?: string }[]>('/users/shippers')
    : null;
  return <NewShipmentForm shippers={shippers} />;
}

'use client';

import { useActionState } from 'react';
import { requestPaymentRelease } from '@/app/actions/approvals';

/** "Maker" button: asks for approval. It does NOT pay – another person must approve. */
export function PaymentReleaseButton({ shipmentId }: { shipmentId: string }) {
  const [state, action, pending] = useActionState(requestPaymentRelease.bind(null, shipmentId), undefined);

  if (state?.ok) {
    return <p className="mt-2 text-sm text-green-700">Request sent for approval ✓</p>;
  }
  return (
    <form action={action} className="mt-2 space-y-1">
      {state?.error && <p className="text-xs text-red-700">{state.error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-md border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
      >
        {pending ? 'Sending…' : 'Request payment release'}
      </button>
    </form>
  );
}

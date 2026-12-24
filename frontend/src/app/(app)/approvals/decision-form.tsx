'use client';

import { useActionState } from 'react';
import { decideApproval } from '@/app/actions/approvals';
import { FormError, inputClass } from '@/components/form';

/**
 * Two submit buttons in one form: the clicked button's name/value ("decision=approve")
 * is sent with the form data, so one Server Action handles both.
 */
export function DecisionForm({ approvalId }: { approvalId: string }) {
  const [state, action, pending] = useActionState(decideApproval.bind(null, approvalId), undefined);

  return (
    <form action={action} className="mt-3 space-y-2">
      <FormError message={state?.error} />
      <input name="note" maxLength={500} placeholder="Note (required to reject)" className={inputClass} />
      <div className="flex gap-2">
        <button
          name="decision"
          value="approve"
          disabled={pending}
          className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-60"
        >
          Approve
        </button>
        <button
          name="decision"
          value="reject"
          disabled={pending}
          className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          Reject
        </button>
      </div>
    </form>
  );
}

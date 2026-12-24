'use client';

import { useActionState, useRef } from 'react';
import { uploadDocument } from '@/app/actions/documents';
import { FormError, inputClass } from '@/components/form';

export function UploadForm({ shipmentId, types }: { shipmentId: string; types: Record<string, string> }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (prev: Awaited<ReturnType<typeof uploadDocument>>, fd: FormData) => {
    const result = await uploadDocument(shipmentId, prev, fd);
    if (result?.ok) formRef.current?.reset(); // clear the file input after a good upload
    return result;
  }, undefined);

  return (
    <form ref={formRef} action={action} className="space-y-2">
      <FormError message={state?.error} />
      <div className="flex flex-wrap items-center gap-2">
        <select name="type" defaultValue="lr" className={`${inputClass} w-auto`} aria-label="Document type">
          {Object.entries(types).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <input
          type="file"
          name="file"
          required
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm hover:file:bg-slate-200"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {pending ? 'Uploading…' : 'Upload'}
        </button>
      </div>
      <p className="text-xs text-slate-400">PDF, JPG, PNG or WEBP · max 5 MB</p>
    </form>
  );
}

import { reprocessDocument } from '@/app/actions/documents';
import { AutoRefresh } from '@/components/auto-refresh';
import { apiFetch } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { DocumentStatus, DocumentType, FreightDocument } from '@/lib/types';
import { UploadForm } from './upload-form';

export const DOC_TYPE_LABEL: Record<DocumentType, string> = {
  lr: 'Lorry Receipt (LR)',
  invoice: 'Invoice',
  pod: 'Proof of Delivery (POD)',
  eway_bill: 'E-way bill',
  kyc: 'KYC',
  other: 'Other',
};

const STATUS_STYLE: Record<DocumentStatus, string> = {
  uploaded: 'bg-slate-100 text-slate-700',
  processing: 'bg-blue-100 text-blue-700',
  extracted: 'bg-green-100 text-green-700',
  needs_review: 'bg-amber-100 text-amber-800',
  verified: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  failed: 'bg-red-100 text-red-700',
};

const IN_QUEUE: DocumentStatus[] = ['uploaded', 'processing'];
const CAN_REPROCESS: DocumentStatus[] = ['failed', 'needs_review', 'extracted', 'uploaded'];

export async function DocumentsSection({ shipmentId, isStaff }: { shipmentId: string; isStaff: boolean }) {
  const docs = await apiFetch<FreightDocument[]>(`/shipments/${shipmentId}/documents`);
  const waiting = docs.some((d) => IN_QUEUE.includes(d.status));

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      {waiting && <AutoRefresh />}
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Documents</h2>

      <UploadForm shipmentId={shipmentId} types={DOC_TYPE_LABEL} />

      {docs.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No documents yet. Upload the LR, invoice or POD.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <a
                  href={`/api/documents/${d.id}/file`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-indigo-600 hover:underline"
                >
                  {d.originalName}
                </a>
                <p className="text-xs text-slate-500">
                  {DOC_TYPE_LABEL[d.type]} · {(d.sizeBytes / 1024).toFixed(0)} KB · {formatDateTime(d.createdAt)}
                  {d.uploadedBy && ` · ${d.uploadedBy.name}`}
                </p>
                {d.statusNote && <p className="mt-0.5 text-xs text-slate-600">{d.statusNote}</p>}
              </div>
              <div className="flex items-center gap-2">
                {d.confidence !== undefined && d.confidence !== null && (
                  <span className="text-xs text-slate-500">AI {(d.confidence * 100).toFixed(0)}%</span>
                )}
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[d.status]}`}>
                  {d.status.replace('_', ' ')}
                </span>
                {isStaff && CAN_REPROCESS.includes(d.status) && (
                  // Server Action bound to this document id – a tiny form, works without JS
                  <form action={reprocessDocument.bind(null, d.id)}>
                    <button className="rounded border border-slate-300 px-2 py-0.5 text-xs hover:bg-slate-50">
                      Reprocess
                    </button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

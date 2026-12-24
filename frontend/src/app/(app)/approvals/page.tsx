import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { apiFetch } from '@/lib/api';
import { getCurrentUser, isStaff } from '@/lib/auth';
import { formatDateTime, formatINR } from '@/lib/format';
import type { Approval, ApprovalStatus, Paginated } from '@/lib/types';
import { DecisionForm } from './decision-form';

export const metadata = { title: 'Approvals · FreightPilot' };

const TABS: { value: ApprovalStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const TYPE_LABEL: Record<Approval['type'], string> = {
  payment_release: '💰 Payment release',
  dispute_reply: '💬 Dispute reply',
  document_review: '📄 Document review',
};

/**
 * Human-in-the-loop inbox: the AI (or a colleague) proposes, a human decides.
 * Nothing risky (money, messages to customers) happens without a click here.
 */
export default function ApprovalsPage({ searchParams }: PageProps<'/approvals'>) {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold">Approvals</h1>
      <p className="mb-4 text-sm text-slate-500">AI suggestions and colleague requests that need a human decision.</p>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-slate-100" />}>
        <ApprovalsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ApprovalsList({ searchParams }: Pick<PageProps<'/approvals'>, 'searchParams'>) {
  const user = await getCurrentUser();
  if (!isStaff(user)) redirect('/shipments');

  const sp = await searchParams;
  const status = TABS.some((t) => t.value === sp.status) ? (sp.status as ApprovalStatus) : 'pending';
  const data = await apiFetch<Paginated<Approval>>(`/approvals?status=${status}&limit=50`);

  return (
    <>
      <nav className="mb-4 flex gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={`/approvals?status=${t.value}`}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${
              t.value === status
                ? 'border-indigo-600 font-medium text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {data.items.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          Nothing {status} right now.
        </p>
      )}

      <div className="space-y-4">
        {data.items.map((a) => {
          const requester =
            a.requestedBy.type === 'ai' ? '🤖 AI agent' : a.requestedBy.type === 'system' ? '⚙️ System' : `👤 ${a.requestedBy.userId?.name ?? 'User'}`;
          // Four-eyes rule: hide buttons on your own request (the backend also blocks it)
          const ownRequest = a.requestedBy.type === 'user' && a.requestedBy.userId?.id === user.id;

          return (
            <article key={a.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">{TYPE_LABEL[a.type]}</p>
                  <h2 className="font-semibold">{a.title}</h2>
                  <p className="text-xs text-slate-500">
                    Requested by {requester} · {formatDateTime(a.createdAt)} ·{' '}
                    <Link href={`/shipments/${a.shipment.id}`} className="text-indigo-600 hover:underline">
                      {a.shipment.shipmentNumber} ({a.shipment.origin.city} → {a.shipment.destination.city})
                    </Link>
                  </p>
                </div>
              </div>

              {a.reason && <p className="mt-2 text-sm text-slate-700">Why: {a.reason}</p>}
              <Proposal approval={a} />

              {a.status === 'pending' ? (
                ownRequest ? (
                  <p className="mt-3 text-sm text-amber-700">Your own request – another person must decide.</p>
                ) : (
                  <DecisionForm approvalId={a.id} />
                )
              ) : (
                <p className="mt-3 text-sm text-slate-600">
                  {a.status === 'approved' ? '✅ Approved' : '❌ Rejected'} by {a.decidedBy?.name ?? '—'}
                  {a.decidedAt && ` · ${formatDateTime(a.decidedAt)}`}
                  {a.decisionNote && ` · “${a.decisionNote}”`}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}

/** Shows WHAT is being proposed – the human must see exactly what they approve */
function Proposal({ approval: a }: { approval: Approval }) {
  const p = a.payload;
  if (a.type === 'payment_release' && typeof p.amount === 'number') {
    return <p className="mt-2 text-lg font-semibold">{formatINR(p.amount)}</p>;
  }
  if (a.type === 'dispute_reply') {
    return (
      <div className="mt-2 space-y-2 text-sm">
        {typeof p.customerMessage === 'string' && (
          <p className="rounded-md bg-slate-50 p-2 text-slate-600">Customer: “{p.customerMessage}”</p>
        )}
        {typeof p.replyText === 'string' && (
          <p className="rounded-md border border-indigo-100 bg-indigo-50 p-2 text-slate-800">Draft reply: {p.replyText}</p>
        )}
      </div>
    );
  }
  if (a.type === 'document_review') {
    return (
      <div className="mt-2 text-sm">
        {a.document && (
          <a href={`/api/documents/${a.document}/file`} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
            Open document ↗
          </a>
        )}
        {p.extractedData ? (
          <pre className="mt-2 overflow-x-auto rounded-md bg-slate-50 p-2 text-xs">{JSON.stringify(p.extractedData, null, 2)}</pre>
        ) : (
          <p className="mt-1 text-slate-500">No AI data yet – check the document by eye.</p>
        )}
      </div>
    );
  }
  return null;
}

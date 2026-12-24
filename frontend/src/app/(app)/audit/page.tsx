import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { apiFetch } from '@/lib/api';
import { getCurrentUser, isStaff } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import type { AuditLog, Paginated } from '@/lib/types';

export const metadata = { title: 'Audit log · FreightPilot' };

const ENTITY_TYPES = ['shipment', 'document', 'approval'] as const;

/** Read-only diary of every important action – who (human or AI), what, when */
export default function AuditPage({ searchParams }: PageProps<'/audit'>) {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold">Audit log</h1>
      <p className="mb-4 text-sm text-slate-500">Every important action, by people and by the AI. Append-only.</p>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-slate-100" />}>
        <AuditTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AuditTable({ searchParams }: Pick<PageProps<'/audit'>, 'searchParams'>) {
  const user = await getCurrentUser();
  if (!isStaff(user)) redirect('/shipments');

  const sp = await searchParams;
  const entityType = ENTITY_TYPES.find((t) => t === sp.entityType);
  const page = Math.max(1, Number(sp.page) || 1);
  const qs = new URLSearchParams({ page: String(page), limit: '25' });
  if (entityType) qs.set('entityType', entityType);

  const data = await apiFetch<Paginated<AuditLog>>(`/audit?${qs}`);
  const href = (p: number) => `/audit?${new URLSearchParams({ ...(entityType && { entityType }), page: String(p) })}`;

  return (
    <>
      <div className="mb-4 flex gap-2 text-sm">
        <Link href="/audit" className={`rounded-full px-3 py-1 ${!entityType ? 'bg-indigo-600 text-white' : 'bg-white ring-1 ring-slate-300'}`}>
          All
        </Link>
        {ENTITY_TYPES.map((t) => (
          <Link
            key={t}
            href={`/audit?entityType=${t}`}
            className={`rounded-full px-3 py-1 capitalize ${entityType === t ? 'bg-indigo-600 text-white' : 'bg-white ring-1 ring-slate-300'}`}
          >
            {t}s
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Who</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.map((log) => (
              <tr key={log.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-2 text-slate-500">{formatDateTime(log.createdAt)}</td>
                <td className="whitespace-nowrap px-4 py-2">
                  {log.actorType === 'ai' ? '🤖 AI' : log.actorType === 'system' ? '⚙️ System' : (log.actorId?.name ?? 'User')}
                  {log.actorRole && <span className="ml-1 text-xs text-slate-400">({log.actorRole})</span>}
                </td>
                <td className="px-4 py-2 font-mono text-xs">{log.action}</td>
                <td className="px-4 py-2 font-mono text-xs text-slate-500">
                  {log.meta ? JSON.stringify(log.meta) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
        <span>{data.total} entries</span>
        <div className="flex items-center gap-2">
          {page > 1 && (
            <Link href={href(page - 1)} className="rounded-md border border-slate-300 bg-white px-3 py-1">
              ← Newer
            </Link>
          )}
          {page < data.totalPages && (
            <Link href={href(page + 1)} className="rounded-md border border-slate-300 bg-white px-3 py-1">
              Older →
            </Link>
          )}
        </div>
      </div>
    </>
  );
}

import Link from 'next/link';
import { Suspense } from 'react';
import { STATUS_LABEL, StatusBadge } from '@/components/status-badge';
import { apiFetch } from '@/lib/api';
import { formatDate, formatINR, formatWeight } from '@/lib/format';
import type { Paginated, Shipment, ShipmentStatus } from '@/lib/types';

export const metadata = { title: 'Shipments · FreightPilot' };

const STATUSES = Object.keys(STATUS_LABEL) as ShipmentStatus[];

/**
 * Server Component: runs on the server, fetches data, sends finished HTML.
 * No useEffect, no loading spinners written by hand, no token in the browser.
 *
 * Filters live in the URL (?status=in_transit&search=surat&page=2),
 * so a filtered list can be bookmarked or shared, and Back works.
 */
export default function ShipmentsPage({ searchParams }: PageProps<'/shipments'>) {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Shipments</h1>
        <Link
          href="/shipments/new"
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          + New shipment
        </Link>
      </div>
      <Suspense fallback={<TableSkeleton />}>
        <ShipmentsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ShipmentsList({ searchParams }: Pick<PageProps<'/shipments'>, 'searchParams'>) {
  const sp = await searchParams;
  const status = typeof sp.status === 'string' ? sp.status : '';
  const search = typeof sp.search === 'string' ? sp.search : '';
  const page = Math.max(1, Number(sp.page) || 1);

  const qs = new URLSearchParams({ page: String(page), limit: '10' });
  if (status) qs.set('status', status);
  if (search) qs.set('search', search);

  const data = await apiFetch<Paginated<Shipment>>(`/shipments?${qs}`);

  // Builds a link that keeps the current filters but changes the page
  const pageHref = (p: number) => {
    const next = new URLSearchParams(qs);
    next.set('page', String(p));
    next.delete('limit');
    return `/shipments?${next}`;
  };

  return (
    <>
      {/* A plain GET form: submitting it just changes the URL → page re-renders on the server */}
      <form className="mb-4 flex flex-wrap gap-2" action="/shipments">
        <input
          name="search"
          defaultValue={search}
          placeholder="Search number, truck or city…"
          className="w-72 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <select
          name="status"
          defaultValue={status}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          Filter
        </button>
        {(status || search) && (
          <Link href="/shipments" className="px-2 py-2 text-sm text-slate-500 hover:text-slate-800">
            Clear
          </Link>
        )}
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Shipment</th>
              <th className="px-4 py-3">Route</th>
              <th className="px-4 py-3">Shipper</th>
              <th className="px-4 py-3">Load</th>
              <th className="px-4 py-3">Truck</th>
              <th className="px-4 py-3 text-right">Freight</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/shipments/${s.id}`} className="font-medium text-indigo-600 hover:underline">
                    {s.shipmentNumber}
                  </Link>
                  <div className="text-xs text-slate-400">Pickup {formatDate(s.pickupDate)}</div>
                </td>
                <td className="px-4 py-3">
                  {s.origin.city} → {s.destination.city}
                </td>
                <td className="px-4 py-3">{s.shipper.companyName ?? s.shipper.name}</td>
                <td className="px-4 py-3">
                  {s.material}
                  <div className="text-xs text-slate-400">{formatWeight(s.weightKg)}</div>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{s.vehicleNumber ?? '—'}</td>
                <td className="px-4 py-3 text-right">{formatINR(s.freightAmount)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
              </tr>
            ))}
            {data.items.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  No shipments found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
        <span>
          {data.total} shipment{data.total === 1 ? '' : 's'}
        </span>
        {data.totalPages > 1 && (
          <div className="flex items-center gap-2">
            {page > 1 && (
              <Link href={pageHref(page - 1)} className="rounded-md border border-slate-300 bg-white px-3 py-1">
                ← Prev
              </Link>
            )}
            <span>
              Page {page} of {data.totalPages}
            </span>
            {page < data.totalPages && (
              <Link href={pageHref(page + 1)} className="rounded-md border border-slate-300 bg-white px-3 py-1">
                Next →
              </Link>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-12 animate-pulse rounded-md bg-slate-100" />
      ))}
    </div>
  );
}

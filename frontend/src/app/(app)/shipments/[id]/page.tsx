import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { STATUS_LABEL, StatusBadge } from '@/components/status-badge';
import { ApiError, apiFetch } from '@/lib/api';
import { getCurrentUser, isStaff } from '@/lib/auth';
import { DocumentsSection } from './documents-section';
import { OpsPanel } from './ops-panel';
import { PaymentReleaseButton } from './payment-button';
import { formatDate, formatDateTime, formatINR, formatWeight } from '@/lib/format';
import type { Shipment } from '@/lib/types';

/** [id] in the folder name = dynamic route: /shipments/<anything> → params.id */
export default function ShipmentDetailPage({ params }: PageProps<'/shipments/[id]'>) {
  return (
    <div>
      <Link href="/shipments" className="text-sm text-slate-500 hover:text-slate-800">
        ← All shipments
      </Link>
      <Suspense fallback={<div className="mt-4 h-64 animate-pulse rounded-xl bg-slate-100" />}>
        <ShipmentDetail params={params} />
      </Suspense>
    </div>
  );
}

async function ShipmentDetail({ params }: Pick<PageProps<'/shipments/[id]'>, 'params'>) {
  const { id } = await params;

  let s: Shipment;
  try {
    s = await apiFetch<Shipment>(`/shipments/${id}`);
  } catch (err) {
    // Backend says 404 (not yours / doesn't exist) or 400 (bad id) → show Next's 404 page
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  }
  const user = await getCurrentUser(); // cached – no extra backend call (header already asked)

  const balance = s.freightAmount - s.advancePaid;

  return (
    <div className="mt-3 space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{s.shipmentNumber}</h1>
        <StatusBadge status={s.status} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Route">
          <p className="text-lg font-medium">
            {s.origin.city} → {s.destination.city}
          </p>
          <p className="text-sm text-slate-500">
            {s.origin.state} → {s.destination.state}
          </p>
          <Row label="Pickup" value={formatDate(s.pickupDate)} />
          <Row label="Expected" value={formatDate(s.expectedDeliveryDate)} />
          {s.deliveredAt && <Row label="Delivered" value={formatDate(s.deliveredAt)} />}
        </Card>

        <Card title="Load & money">
          <Row label="Shipper" value={s.shipper.companyName ?? s.shipper.name} />
          <Row label="Material" value={s.material} />
          <Row label="Weight" value={formatWeight(s.weightKg)} />
          <Row label="Freight" value={formatINR(s.freightAmount)} />
          <Row label="Advance paid" value={formatINR(s.advancePaid)} />
          <Row label="Balance due" value={formatINR(balance)} strong />
          <Row
            label="Balance payment"
            value={s.paymentStatus === 'released' ? `Released ${formatDate(s.paymentReleasedAt)}` : 'Pending'}
          />
          {s.ewayBillNumber && <Row label="E-way bill" value={s.ewayBillNumber} />}
          {isStaff(user) && s.status === 'delivered' && s.paymentStatus === 'pending' && (
            <PaymentReleaseButton shipmentId={s.id} />
          )}
        </Card>

        <Card title="Truck & driver">
          {s.vehicleNumber ? (
            <>
              <Row label="Vehicle" value={s.vehicleNumber} />
              <Row label="Driver" value={s.driverName ?? '—'} />
              <Row label="Phone" value={s.driverPhone ?? '—'} />
            </>
          ) : (
            <p className="text-sm text-slate-500">No truck assigned yet.</p>
          )}
        </Card>
      </div>

      {/* key = status → after a change the forms start fresh with the new options */}
      {isStaff(user) && <OpsPanel key={s.status} shipment={s} />}

      {/* Own Suspense: the rest of the page shows while documents load */}
      <Suspense fallback={<div className="h-32 animate-pulse rounded-xl bg-slate-100" />}>
        <DocumentsSection shipmentId={s.id} isStaff={isStaff(user)} />
      </Suspense>

      <Card title="Timeline">
        <ol className="relative ml-2 border-l border-slate-200">
          {[...s.statusHistory].reverse().map((e, i) => (
            <li key={i} className="mb-4 ml-4">
              <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-indigo-500" />
              <p className="text-sm font-medium">{STATUS_LABEL[e.status]}</p>
              <p className="text-xs text-slate-500">
                {formatDateTime(e.at)}
                {typeof e.by === 'object' && e.by && ` · ${e.by.name} (${e.by.role})`}
              </p>
              {e.note && <p className="mt-0.5 text-sm text-slate-600">{e.note}</p>}
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      <div className="space-y-1">{children}</div>
    </section>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={strong ? 'font-semibold' : ''}>{value}</span>
    </div>
  );
}

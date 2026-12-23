'use client';

import { useActionState } from 'react';
import { assignVehicle, updateStatus } from '@/app/actions/shipments';
import { Field, FormError, SubmitButton, inputClass } from '@/components/form';
import { STATUS_LABEL } from '@/components/status-badge';
import { NEXT_STATUSES, canChangeVehicle } from '@/lib/shipment-rules';
import type { Shipment } from '@/lib/types';

/** Only rendered for ops/admin (the page decides). The backend also checks the role. */
export function OpsPanel({ shipment }: { shipment: Shipment }) {
  const next = NEXT_STATUSES[shipment.status];
  const showVehicle = canChangeVehicle(shipment.status);

  if (next.length === 0 && !showVehicle) return null; // delivered / cancelled: nothing to do

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {showVehicle && <VehicleForm shipment={shipment} />}
      {next.length > 0 && <StatusForm shipment={shipment} />}
    </div>
  );
}

function VehicleForm({ shipment }: { shipment: Shipment }) {
  // .bind fills the first argument (id); the form supplies the rest
  const [state, action, pending] = useActionState(assignVehicle.bind(null, shipment.id), undefined);

  return (
    <form action={action} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {shipment.vehicleNumber ? 'Change truck' : 'Assign truck'}
      </h2>
      <FormError message={state?.error} />
      {state?.ok && <p className="text-sm text-green-700">Truck saved ✓</p>}
      <Field label="Vehicle number" htmlFor="vehicleNumber">
        <input
          id="vehicleNumber"
          name="vehicleNumber"
          required
          placeholder="GJ05AB1234"
          defaultValue={shipment.vehicleNumber}
          className={`${inputClass} font-mono uppercase`}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Driver name" htmlFor="driverName">
          <input id="driverName" name="driverName" required defaultValue={shipment.driverName} className={inputClass} />
        </Field>
        <Field label="Driver mobile" htmlFor="driverPhone">
          <input
            id="driverPhone"
            name="driverPhone"
            required
            inputMode="numeric"
            placeholder="98250 12345"
            defaultValue={shipment.driverPhone}
            className={inputClass}
          />
        </Field>
      </div>
      <SubmitButton pending={pending}>Save truck</SubmitButton>
    </form>
  );
}

function StatusForm({ shipment }: { shipment: Shipment }) {
  const [state, action, pending] = useActionState(updateStatus.bind(null, shipment.id), undefined);
  const next = NEXT_STATUSES[shipment.status];

  return (
    <form action={action} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Update status</h2>
      <FormError message={state?.error} />
      <Field label="Move to" htmlFor="status">
        <select id="status" name="status" className={inputClass} defaultValue={next[0]}>
          {next.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Note (optional)" htmlFor="note">
        <input id="note" name="note" maxLength={300} placeholder="Reached Vapi checkpost" className={inputClass} />
      </Field>
      <SubmitButton pending={pending}>Update status</SubmitButton>
    </form>
  );
}

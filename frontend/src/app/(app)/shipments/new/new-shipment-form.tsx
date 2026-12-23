'use client';

import { useActionState } from 'react';
import { createShipment } from '@/app/actions/shipments';
import { Field, FormError, SubmitButton, inputClass } from '@/components/form';

type ShipperOption = { id: string; name: string; companyName?: string };

/**
 * shippers = null  → logged-in user IS a shipper (books for themselves, no dropdown)
 * shippers = [...] → ops/admin must pick the customer
 */
export function NewShipmentForm({ shippers }: { shippers: ShipperOption[] | null }) {
  const [state, formAction, pending] = useActionState(createShipment, undefined);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="space-y-6">
      <FormError message={state?.error} />

      {shippers && (
        <Field label="Customer (shipper)" htmlFor="shipperId">
          <select id="shipperId" name="shipperId" required className={inputClass} defaultValue="">
            <option value="" disabled>
              Select a customer…
            </option>
            {shippers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.companyName ?? s.name}
              </option>
            ))}
          </select>
        </Field>
      )}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-900">Route</legend>
        <Field label="From city" htmlFor="originCity">
          <input id="originCity" name="originCity" required placeholder="Surat" className={inputClass} />
        </Field>
        <Field label="From state" htmlFor="originState">
          <input id="originState" name="originState" required placeholder="Gujarat" className={inputClass} />
        </Field>
        <Field label="To city" htmlFor="destCity">
          <input id="destCity" name="destCity" required placeholder="Mumbai" className={inputClass} />
        </Field>
        <Field label="To state" htmlFor="destState">
          <input id="destState" name="destState" required placeholder="Maharashtra" className={inputClass} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-900">Load</legend>
        <Field label="Material" htmlFor="material">
          <input id="material" name="material" required placeholder="Cotton fabric rolls" className={inputClass} />
        </Field>
        <Field label="Weight (kg)" htmlFor="weightKg">
          <input id="weightKg" name="weightKg" type="number" min={1} step={1} required className={inputClass} />
        </Field>
        <Field label="Pickup date" htmlFor="pickupDate">
          <input id="pickupDate" name="pickupDate" type="date" required defaultValue={today} className={inputClass} />
        </Field>
        <Field label="Expected delivery" htmlFor="expectedDeliveryDate">
          <input id="expectedDeliveryDate" name="expectedDeliveryDate" type="date" className={inputClass} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold text-slate-900">Money</legend>
        <Field label="Freight (₹)" htmlFor="freightAmount">
          <input id="freightAmount" name="freightAmount" type="number" min={0} step={1} required className={inputClass} />
        </Field>
        <Field label="Advance paid (₹)" htmlFor="advancePaid">
          <input id="advancePaid" name="advancePaid" type="number" min={0} step={1} defaultValue={0} className={inputClass} />
        </Field>
        <Field label="E-way bill no." htmlFor="ewayBillNumber" hint="Needed if goods value > ₹50,000">
          <input id="ewayBillNumber" name="ewayBillNumber" maxLength={20} className={inputClass} />
        </Field>
      </fieldset>

      <SubmitButton pending={pending}>Book shipment</SubmitButton>
    </form>
  );
}

import type { ShipmentStatus } from './types';

/**
 * Same state machine as the backend (shipment-status.ts).
 * The frontend uses it only to SHOW the right buttons –
 * the backend still checks every move, so a hacked UI can't skip steps.
 */
export const NEXT_STATUSES: Record<ShipmentStatus, ShipmentStatus[]> = {
  booked: ['dispatched', 'cancelled'],
  dispatched: ['in_transit', 'cancelled'],
  in_transit: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const canChangeVehicle = (s: ShipmentStatus) => s === 'booked' || s === 'dispatched';

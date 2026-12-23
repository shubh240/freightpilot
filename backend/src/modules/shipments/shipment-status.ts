/**
 * Life of a shipment (a "state machine"):
 *
 *   booked ──► dispatched ──► in_transit ──► delivered
 *     │            │
 *     └────────────┴──► cancelled
 *
 * Only the moves listed below are allowed. delivered → booked is a 400.
 */
export enum ShipmentStatus {
  Booked = 'booked',
  Dispatched = 'dispatched', // truck loaded and left
  InTransit = 'in_transit',
  Delivered = 'delivered',
  Cancelled = 'cancelled',
}

export const ALLOWED_TRANSITIONS: Record<ShipmentStatus, ShipmentStatus[]> = {
  [ShipmentStatus.Booked]: [ShipmentStatus.Dispatched, ShipmentStatus.Cancelled],
  [ShipmentStatus.Dispatched]: [ShipmentStatus.InTransit, ShipmentStatus.Cancelled],
  [ShipmentStatus.InTransit]: [ShipmentStatus.Delivered],
  [ShipmentStatus.Delivered]: [],
  [ShipmentStatus.Cancelled]: [],
};

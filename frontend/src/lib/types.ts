// Same shapes the NestJS backend returns

export type Role = 'shipper' | 'ops' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  companyName?: string;
}

export type ShipmentStatus = 'booked' | 'dispatched' | 'in_transit' | 'delivered' | 'cancelled';

export interface StatusEvent {
  status: ShipmentStatus;
  at: string;
  note?: string;
  by?: { name: string; role: Role } | string;
}

export interface Shipment {
  id: string;
  shipmentNumber: string;
  shipper: Pick<User, 'id' | 'name' | 'email' | 'companyName'>;
  origin: { city: string; state: string };
  destination: { city: string; state: string };
  material: string;
  weightKg: number;
  freightAmount: number;
  advancePaid: number;
  vehicleNumber?: string;
  driverName?: string;
  driverPhone?: string;
  ewayBillNumber?: string;
  status: ShipmentStatus;
  statusHistory: StatusEvent[];
  pickupDate: string;
  expectedDeliveryDate?: string;
  deliveredAt?: string;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

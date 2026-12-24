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
  paymentStatus: 'pending' | 'released';
  paymentReleasedAt?: string;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type DocumentType = 'lr' | 'invoice' | 'pod' | 'eway_bill' | 'kyc' | 'other';
export type DocumentStatus =
  | 'uploaded'
  | 'processing'
  | 'extracted'
  | 'needs_review'
  | 'verified'
  | 'rejected'
  | 'failed';

export interface FreightDocument {
  id: string;
  shipment: string;
  type: DocumentType;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  statusNote?: string;
  confidence?: number;
  extractedData?: Record<string, unknown>;
  uploadedBy?: { name: string; role: Role };
  createdAt: string;
}

export type ApprovalType = 'payment_release' | 'dispute_reply' | 'document_review';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface Approval {
  id: string;
  type: ApprovalType;
  status: ApprovalStatus;
  shipment: { id: string; shipmentNumber: string; origin: { city: string }; destination: { city: string } };
  document?: string;
  title: string;
  reason?: string;
  payload: Record<string, unknown>;
  requestedBy: { type: 'ai' | 'user' | 'system'; userId?: { id: string; name: string; role: Role } };
  decidedBy?: { name: string; role: Role };
  decidedAt?: string;
  decisionNote?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorType: 'user' | 'ai' | 'system';
  actorId?: { name: string };
  actorRole?: Role;
  action: string;
  entityType: string;
  entityId: string;
  meta?: Record<string, unknown>;
  createdAt: string;
}

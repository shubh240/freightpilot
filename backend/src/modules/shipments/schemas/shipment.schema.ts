import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { ShipmentStatus } from '../shipment-status';

export type ShipmentDocument = HydratedDocument<Shipment>;

/** A place: kept as a small sub-object (no own _id) */
@Schema({ _id: false })
export class Location {
  @Prop({ required: true, trim: true })
  city: string;

  @Prop({ required: true, trim: true })
  state: string;
}
const LocationSchema = SchemaFactory.createForClass(Location);

/** One line in the shipment timeline: who changed what, when */
@Schema({ _id: false })
export class StatusEvent {
  @Prop({ type: String, enum: ShipmentStatus, required: true })
  status: ShipmentStatus;

  @Prop({ required: true })
  at: Date;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: User.name })
  by?: Types.ObjectId;

  @Prop({ trim: true })
  note?: string;
}
const StatusEventSchema = SchemaFactory.createForClass(StatusEvent);

@Schema({
  timestamps: true,
  toJSON: {
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
})
export class Shipment {
  // Human-friendly id like FP-2026-0001 (customers say this on the phone, not the Mongo id)
  @Prop({ required: true, unique: true })
  shipmentNumber: string;

  // The customer company user. ref → we can .populate() name/company later
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: User.name, required: true })
  shipper: Types.ObjectId;

  @Prop({ type: LocationSchema, required: true })
  origin: Location;

  @Prop({ type: LocationSchema, required: true })
  destination: Location;

  @Prop({ required: true, trim: true })
  material: string; // e.g. "Cotton bales"

  @Prop({ required: true, min: 1 })
  weightKg: number;

  // Money in whole rupees as integers – never floats for money (0.1 + 0.2 problem)
  @Prop({ required: true, min: 0 })
  freightAmount: number;

  @Prop({ default: 0, min: 0 })
  advancePaid: number;

  // Assigned later by ops. Indian format like GJ01AB1234 (stored uppercase, no spaces)
  @Prop({ uppercase: true, trim: true })
  vehicleNumber?: string;

  @Prop({ trim: true })
  driverName?: string;

  @Prop({ trim: true })
  driverPhone?: string;

  @Prop({ trim: true })
  ewayBillNumber?: string; // GST e-way bill – needed to move goods > ₹50,000

  @Prop({ type: String, enum: ShipmentStatus, default: ShipmentStatus.Booked })
  status: ShipmentStatus;

  @Prop({ type: [StatusEventSchema], default: [] })
  statusHistory: StatusEvent[];

  @Prop({ required: true })
  pickupDate: Date;

  @Prop()
  expectedDeliveryDate?: Date;

  @Prop()
  deliveredAt?: Date;

  // Balance payment: only becomes "released" after a human approves it (HITL)
  @Prop({ type: String, enum: ['pending', 'released'], default: 'pending' })
  paymentStatus: 'pending' | 'released';

  @Prop()
  paymentReleasedAt?: Date;
}

export const ShipmentSchema = SchemaFactory.createForClass(Shipment);

// Indexes = fast queries. Match the queries we actually run:
ShipmentSchema.index({ shipper: 1, createdAt: -1 }); // "my shipments, newest first"
ShipmentSchema.index({ status: 1, createdAt: -1 });  // "all in_transit shipments"
ShipmentSchema.index({ vehicleNumber: 1 });          // "where is truck GJ01AB1234?"

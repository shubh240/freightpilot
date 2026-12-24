import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { ApprovalStatus, ApprovalType } from '../approval.types';

export type ApprovalDocument = HydratedDocument<Approval>;

/** Who asked for it: the AI agent, a user (maker), or the system (queue worker) */
@Schema({ _id: false })
export class Requester {
  @Prop({ type: String, enum: ['ai', 'user', 'system'], required: true })
  type: 'ai' | 'user' | 'system';

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  userId?: Types.ObjectId;
}
const RequesterSchema = SchemaFactory.createForClass(Requester);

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
export class Approval {
  @Prop({ type: String, enum: ApprovalType, required: true })
  type: ApprovalType;

  @Prop({ type: String, enum: ApprovalStatus, default: ApprovalStatus.Pending })
  status: ApprovalStatus;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Shipment', required: true })
  shipment: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'FreightDocument' })
  document?: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string; // "Release ₹36,400 balance for FP-2026-0004"

  @Prop({ trim: true })
  reason?: string; // why the AI / user is asking

  // The exact proposal, e.g. { amount: 36400 } or { replyText: "Dear customer…" }
  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  payload: Record<string, unknown>;

  @Prop({ type: RequesterSchema, required: true })
  requestedBy: Requester;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  decidedBy?: Types.ObjectId;

  @Prop()
  decidedAt?: Date;

  @Prop({ trim: true })
  decisionNote?: string;
}

export const ApprovalSchema = SchemaFactory.createForClass(Approval);
ApprovalSchema.index({ status: 1, createdAt: -1 }); // the "pending queue"
ApprovalSchema.index({ shipment: 1, type: 1, status: 1 }); // "is there already a pending request?"

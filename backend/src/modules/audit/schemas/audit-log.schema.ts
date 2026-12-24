import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import { Role } from '../../../common/enums/role.enum';

/**
 * Audit log = an append-only diary: WHO did WHAT to WHICH thing, and WHEN.
 * We only ever insert – never update or delete – so it can be trusted later
 * ("who released this payment?", "did the AI or a human change this?").
 */
export type ActorType = 'user' | 'ai' | 'system';

@Schema({
  timestamps: { createdAt: true, updatedAt: false }, // a log line is never updated
  toJSON: {
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
})
export class AuditLog {
  @Prop({ type: String, enum: ['user', 'ai', 'system'], required: true })
  actorType: ActorType;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  actorId?: Types.ObjectId;

  @Prop({ type: String, enum: Role })
  actorRole?: Role;

  // Dot-style names: "shipment.created", "approval.approved", "document.uploaded"
  @Prop({ required: true })
  action: string;

  @Prop({ required: true })
  entityType: string; // "shipment" | "document" | "approval" | "user"

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  entityId: Types.ObjectId;

  // Small extra details, e.g. { from: "booked", to: "dispatched" }
  @Prop({ type: MongooseSchema.Types.Mixed })
  meta?: Record<string, unknown>;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 }); // "history of this shipment"
AuditLogSchema.index({ createdAt: -1 }); // "latest activity"

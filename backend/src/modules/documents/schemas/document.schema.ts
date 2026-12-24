import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { DocumentStatus, DocumentType } from '../document.types';

// Named "FreightDocument" because Mongoose already uses the word "Document" for its own class
export type FreightDocumentDoc = HydratedDocument<FreightDocument>;

@Schema({
  collection: 'documents',
  timestamps: true,
  toJSON: {
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      delete ret.storageKey; // internal file path – never sent to clients
      return ret;
    },
  },
})
export class FreightDocument {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Shipment', required: true, index: true })
  shipment: Types.ObjectId;

  @Prop({ type: String, enum: DocumentType, required: true })
  type: DocumentType;

  @Prop({ required: true })
  originalName: string;

  @Prop({ required: true })
  mimeType: string;

  @Prop({ required: true })
  sizeBytes: number;

  // Where the file is stored. Random name, NOT the user's file name (prevents path tricks)
  @Prop({ required: true })
  storageKey: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  uploadedBy: Types.ObjectId;

  @Prop({ type: String, enum: DocumentStatus, default: DocumentStatus.Uploaded })
  status: DocumentStatus;

  // ---- filled by the AI extraction (your part) ----
  @Prop({ type: MongooseSchema.Types.Mixed })
  extractedData?: Record<string, unknown>; // e.g. { lrNumber, consignor, consignee, weightKg, … }

  @Prop({ min: 0, max: 1 })
  confidence?: number; // 0.0 – 1.0, how sure the AI is

  @Prop()
  statusNote?: string; // "AI not sure about weight", "Failed: timeout"…

  @Prop({ default: 0 })
  attempts: number;
}

export const FreightDocumentSchema = SchemaFactory.createForClass(FreightDocument);

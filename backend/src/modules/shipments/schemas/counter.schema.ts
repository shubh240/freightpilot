import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/**
 * Gives out numbers 1, 2, 3… safely, even when two requests come at the same time.
 * One document per sequence, e.g. { _id: "shipment-2026", seq: 42 }.
 *
 * Why not countDocuments() + 1?  Two requests can read the same count
 * and both create FP-2026-0042 (race condition). $inc is atomic – no duplicates.
 */
@Schema({ versionKey: false })
export class Counter {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ required: true, default: 0 })
  seq: number;
}

export const CounterSchema = SchemaFactory.createForClass(Counter);

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Role } from '../../../common/enums/role.enum';

export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: true, // adds createdAt + updatedAt automatically
  toJSON: {
    // When a user is sent as JSON: never include the hash, rename _id → id
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      delete ret.passwordHash;
      return ret;
    },
  },
})
export class User {
  @Prop({ required: true, trim: true })
  name: string;

  // unique → MongoDB creates a unique index (no two users with same email)
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  // select: false → NOT returned by normal queries. Must ask for it with .select('+passwordHash')
  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ type: String, enum: Role, default: Role.Shipper })
  role: Role;

  // For shippers: the customer company they belong to
  @Prop({ trim: true })
  companyName?: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);

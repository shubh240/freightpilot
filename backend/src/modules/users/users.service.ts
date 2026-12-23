import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role } from '../../common/enums/role.enum';
import { User, UserDocument } from './schemas/user.schema';

/**
 * The ONLY place that talks to the users collection.
 * Other modules (auth, shipments…) use this service, never the model directly.
 */
@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<User>) {}

  create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: Role;
    companyName?: string;
  }): Promise<UserDocument> {
    return this.userModel.create(data);
  }

  /** Includes passwordHash – only for login. */
  findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() }).select('+passwordHash').exec();
  }

  existsByEmail(email: string): Promise<boolean> {
    return this.userModel.exists({ email: email.toLowerCase() }).then(Boolean);
  }

  findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  findAll(): Promise<UserDocument[]> {
    return this.userModel.find().sort({ createdAt: -1 }).exec();
  }

  /** Active shipper companies – only the fields a "pick a customer" dropdown needs */
  findShippers(): Promise<UserDocument[]> {
    return this.userModel
      .find({ role: Role.Shipper, isActive: true })
      .select('name companyName')
      .sort({ companyName: 1 })
      .exec();
  }
}

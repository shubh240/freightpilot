import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter, Types } from 'mongoose';
import { Role } from '../../common/enums/role.enum';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { escapeRegex } from '../../common/utils/escape-regex';
import { ApprovalType } from '../approvals/approval.types';
import { ApprovalsService } from '../approvals/approvals.service';
import { AuditService } from '../audit/audit.service';
import { UsersService } from '../users/users.service';
import { AssignVehicleDto } from './dto/assign-vehicle.dto';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { ListShipmentsQuery } from './dto/list-shipments.query';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Counter } from './schemas/counter.schema';
import { Shipment, ShipmentDocument } from './schemas/shipment.schema';
import { ALLOWED_TRANSITIONS, ShipmentStatus } from './shipment-status';

// Fields of the customer we show next to a shipment (never the password hash)
const SHIPPER_FIELDS = 'name email companyName';

@Injectable()
export class ShipmentsService implements OnModuleInit {
  constructor(
    @InjectModel(Shipment.name) private readonly shipmentModel: Model<Shipment>,
    @InjectModel(Counter.name) private readonly counterModel: Model<Counter>,
    private readonly usersService: UsersService,
    private readonly approvals: ApprovalsService,
    private readonly audit: AuditService,
  ) {}

  /** Runs once at startup: tell ApprovalsService what "approve payment release" means */
  onModuleInit() {
    this.approvals.registerHandler(ApprovalType.PaymentRelease, async (approval, decision) => {
      if (decision === 'approved') await this.markPaymentReleased(String(approval.shipment), String(approval._id));
    });
  }

  async create(dto: CreateShipmentDto, user: AuthUser): Promise<ShipmentDocument> {
    const shipperId = await this.resolveShipperId(dto.shipperId, user);

    if ((dto.advancePaid ?? 0) > dto.freightAmount) {
      throw new BadRequestException('advancePaid cannot be more than freightAmount');
    }

    const shipment = await this.shipmentModel.create({
      shipmentNumber: await this.nextShipmentNumber(),
      shipper: shipperId,
      origin: dto.origin,
      destination: dto.destination,
      material: dto.material,
      weightKg: dto.weightKg,
      freightAmount: dto.freightAmount,
      advancePaid: dto.advancePaid ?? 0,
      pickupDate: new Date(dto.pickupDate),
      expectedDeliveryDate: dto.expectedDeliveryDate ? new Date(dto.expectedDeliveryDate) : undefined,
      ewayBillNumber: dto.ewayBillNumber,
      status: ShipmentStatus.Booked,
      statusHistory: [{ status: ShipmentStatus.Booked, at: new Date(), by: user.id, note: 'Shipment booked' }],
    });
    await this.audit.log({
      actor: user,
      action: 'shipment.created',
      entityType: 'shipment',
      entityId: shipment._id,
      meta: { shipmentNumber: shipment.shipmentNumber },
    });
    return shipment.populate('shipper', SHIPPER_FIELDS);
  }

  async findAll(query: ListShipmentsQuery, user: AuthUser) {
    const filter: QueryFilter<Shipment> = {};

    // Data isolation: a shipper ONLY ever sees their own shipments
    if (user.role === Role.Shipper) filter.shipper = new Types.ObjectId(user.id);
    if (query.status) filter.status = query.status;
    if (query.search) {
      const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [
        { shipmentNumber: rx },
        { vehicleNumber: rx },
        { 'origin.city': rx },
        { 'destination.city': rx },
      ];
    }

    const { page, limit } = query;
    // Run both queries at the same time (parallel) instead of one after the other
    const [items, total] = await Promise.all([
      this.shipmentModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('shipper', SHIPPER_FIELDS)
        .exec(),
      this.shipmentModel.countDocuments(filter),
    ]);

    return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, user: AuthUser): Promise<ShipmentDocument> {
    const shipment = await this.shipmentModel
      .findById(id)
      .populate('shipper', SHIPPER_FIELDS)
      .populate('statusHistory.by', 'name role')
      .exec();

    // A shipper asking for someone else's shipment gets 404, not 403,
    // so they can't even learn that the id exists.
    if (!shipment || (user.role === Role.Shipper && !this.isOwner(shipment, user))) {
      throw new NotFoundException('Shipment not found');
    }
    return shipment;
  }

  async assignVehicle(id: string, dto: AssignVehicleDto, user: AuthUser): Promise<ShipmentDocument> {
    const shipment = await this.findOne(id, user);
    if (![ShipmentStatus.Booked, ShipmentStatus.Dispatched].includes(shipment.status)) {
      throw new BadRequestException(`Cannot change vehicle when shipment is ${shipment.status}`);
    }
    shipment.vehicleNumber = dto.vehicleNumber.toUpperCase();
    shipment.driverName = dto.driverName;
    shipment.driverPhone = dto.driverPhone;
    await shipment.save();
    await this.audit.log({
      actor: user,
      action: 'shipment.vehicle_assigned',
      entityType: 'shipment',
      entityId: shipment._id,
      meta: { vehicleNumber: shipment.vehicleNumber, driverName: dto.driverName },
    });
    return shipment;
  }

  async updateStatus(id: string, dto: UpdateStatusDto, user: AuthUser): Promise<ShipmentDocument> {
    const shipment = await this.findOne(id, user);
    const from = shipment.status;
    const to = dto.status;

    if (!ALLOWED_TRANSITIONS[from].includes(to)) {
      throw new BadRequestException(`Cannot move shipment from ${from} to ${to}`);
    }
    // Business rule: a truck can't leave without a truck
    if (to === ShipmentStatus.Dispatched && !shipment.vehicleNumber) {
      throw new BadRequestException('Assign a vehicle before dispatching');
    }

    const now = new Date();
    // The filter includes "status: from". If someone else changed the status
    // a moment ago, nothing matches and we return 409 instead of overwriting their change.
    const updated = await this.shipmentModel
      .findOneAndUpdate(
        { _id: shipment._id, status: from },
        {
          $set: { status: to, ...(to === ShipmentStatus.Delivered && { deliveredAt: now }) },
          $push: { statusHistory: { status: to, at: now, by: user.id, note: dto.note } },
        },
        { returnDocument: 'after' },
      )
      .populate('shipper', SHIPPER_FIELDS)
      .exec();

    if (!updated) throw new ConflictException('Shipment was updated by someone else, please refresh');
    await this.audit.log({
      actor: user,
      action: 'shipment.status_changed',
      entityType: 'shipment',
      entityId: updated._id,
      meta: { from, to, note: dto.note },
    });
    return updated;
  }

  /**
   * "Maker" step: ops asks to release the balance payment.
   * Nothing is paid here – it only creates a pending approval for ANOTHER person (checker).
   * Later the AI agent will call the same thing with requestedBy: { type: 'ai' }.
   */
  async requestPaymentRelease(id: string, user: AuthUser) {
    const s = await this.findOne(id, user);
    if (s.status !== ShipmentStatus.Delivered) {
      throw new BadRequestException('Payment can be released only after delivery');
    }
    if (s.paymentStatus === 'released') throw new BadRequestException('Payment already released');

    const balance = s.freightAmount - s.advancePaid;
    return this.approvals.create({
      type: ApprovalType.PaymentRelease,
      shipmentId: s._id,
      title: `Release ₹${balance.toLocaleString('en-IN')} balance for ${s.shipmentNumber}`,
      reason: 'Shipment delivered',
      payload: { amount: balance },
      requestedBy: { type: 'user', user },
    });
  }

  /** Only called by the approval handler – never directly from an API route */
  private async markPaymentReleased(shipmentId: string, approvalId: string) {
    const updated = await this.shipmentModel.findOneAndUpdate(
      { _id: shipmentId, status: ShipmentStatus.Delivered, paymentStatus: 'pending' },
      { $set: { paymentStatus: 'released', paymentReleasedAt: new Date() } },
    );
    if (!updated) throw new ConflictException('Shipment is not in a state where payment can be released');
    await this.audit.log({
      actor: 'system',
      action: 'shipment.payment_released',
      entityType: 'shipment',
      entityId: updated._id,
      meta: { approvalId, amount: updated.freightAmount - updated.advancePaid },
    });
  }

  /**
   * For background workers and the AI (no logged-in user).
   * ⚠️ No access check – never call this from a controller with user input.
   */
  async getSummaryInternal(id: string) {
    const s = await this.shipmentModel.findById(id).select('shipmentNumber origin destination weightKg').lean();
    if (!s) throw new NotFoundException('Shipment not found');
    return {
      shipmentNumber: s.shipmentNumber,
      origin: `${s.origin.city}, ${s.origin.state}`,
      destination: `${s.destination.city}, ${s.destination.state}`,
      weightKg: s.weightKg,
    };
  }

  // ---------- helpers ----------

  private isOwner(shipment: ShipmentDocument, user: AuthUser): boolean {
    // After populate, shipper is an object; before, it's an ObjectId – handle both
    const shipper = shipment.shipper as unknown as { _id?: Types.ObjectId } | Types.ObjectId;
    const ownerId = shipper instanceof Types.ObjectId ? shipper : shipper._id;
    return String(ownerId) === user.id;
  }

  /** Shipper → always themselves. Ops/admin → must pick a real shipper. */
  private async resolveShipperId(shipperId: string | undefined, user: AuthUser): Promise<string> {
    if (user.role === Role.Shipper) return user.id; // ignore any shipperId they send

    if (!shipperId) throw new BadRequestException('shipperId is required');
    const shipper = await this.usersService.findById(shipperId);
    if (!shipper || shipper.role !== Role.Shipper) {
      throw new BadRequestException('shipperId must be an existing shipper');
    }
    return shipperId;
  }

  /** FP-2026-0001, FP-2026-0002 … (restarts every year) */
  private async nextShipmentNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const counter = await this.counterModel.findOneAndUpdate(
      { _id: `shipment-${year}` },
      { $inc: { seq: 1 } },
      { returnDocument: 'after', upsert: true }, // upsert: create the counter the first time
    );
    return `FP-${year}-${String(counter.seq).padStart(4, '0')}`;
  }
}

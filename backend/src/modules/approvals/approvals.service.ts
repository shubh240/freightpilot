import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter, Types } from 'mongoose';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { AuditService } from '../audit/audit.service';
import { ApprovalStatus, ApprovalType } from './approval.types';
import { ListApprovalsQuery } from './dto/approvals.dto';
import { Approval, ApprovalDocument } from './schemas/approval.schema';

/**
 * What happens AFTER a human decides. Each feature module registers its own handler
 * (Shipments → payment_release, Documents → document_review).
 * This "registry" means ApprovalsModule doesn't import those modules → no circular imports.
 */
export type ApprovalHandler = (approval: ApprovalDocument, decision: 'approved' | 'rejected') => Promise<void>;

export interface CreateApprovalInput {
  type: ApprovalType;
  shipmentId: string | Types.ObjectId;
  documentId?: string | Types.ObjectId;
  title: string;
  reason?: string;
  payload?: Record<string, unknown>;
  requestedBy: { type: 'ai' | 'system' } | { type: 'user'; user: AuthUser };
}

const POPULATE_SHIPMENT = { path: 'shipment', select: 'shipmentNumber origin destination status freightAmount advancePaid' };

@Injectable()
export class ApprovalsService {
  private readonly logger = new Logger(ApprovalsService.name);
  private readonly handlers = new Map<ApprovalType, ApprovalHandler>();

  constructor(
    @InjectModel(Approval.name) private readonly approvalModel: Model<Approval>,
    private readonly audit: AuditService,
  ) {}

  registerHandler(type: ApprovalType, handler: ApprovalHandler) {
    this.handlers.set(type, handler);
  }

  /** Used by the AI agent (later), the document worker, and users ("maker") */
  async create(input: CreateApprovalInput): Promise<ApprovalDocument> {
    // Don't stack up duplicates: one pending request per shipment + type (+ document)
    const duplicate = await this.approvalModel.exists({
      shipment: input.shipmentId,
      type: input.type,
      status: ApprovalStatus.Pending,
      ...(input.documentId && { document: input.documentId }),
    });
    if (duplicate) throw new ConflictException('A pending request already exists for this');

    const requester = input.requestedBy;
    const approval = await this.approvalModel.create({
      type: input.type,
      shipment: input.shipmentId,
      document: input.documentId,
      title: input.title,
      reason: input.reason,
      payload: input.payload ?? {},
      requestedBy: requester.type === 'user' ? { type: 'user', userId: requester.user.id } : requester,
    });

    await this.audit.log({
      actor: requester.type === 'user' ? requester.user : requester.type,
      action: 'approval.requested',
      entityType: 'approval',
      entityId: approval._id,
      meta: { type: input.type, shipmentId: String(input.shipmentId) },
    });
    return approval;
  }

  async list(query: ListApprovalsQuery) {
    const filter: QueryFilter<Approval> = {};
    if (query.status) filter.status = query.status;
    if (query.type) filter.type = query.type;

    const { page, limit } = query;
    const [items, total] = await Promise.all([
      this.approvalModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate(POPULATE_SHIPMENT)
        .populate('requestedBy.userId', 'name role')
        .populate('decidedBy', 'name role')
        .exec(),
      this.approvalModel.countDocuments(filter),
    ]);
    return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string): Promise<ApprovalDocument> {
    const approval = await this.approvalModel
      .findById(id)
      .populate(POPULATE_SHIPMENT)
      .populate('document', 'type originalName status')
      .populate('requestedBy.userId', 'name role')
      .populate('decidedBy', 'name role')
      .exec();
    if (!approval) throw new NotFoundException('Approval not found');
    return approval;
  }

  approve(id: string, user: AuthUser, note?: string) {
    return this.decide(id, user, ApprovalStatus.Approved, note);
  }

  reject(id: string, user: AuthUser, note: string) {
    return this.decide(id, user, ApprovalStatus.Rejected, note);
  }

  private async decide(id: string, user: AuthUser, decision: ApprovalStatus, note?: string) {
    const current = await this.approvalModel.findById(id).exec();
    if (!current) throw new NotFoundException('Approval not found');

    // Four-eyes rule (maker–checker): you can't approve your own request
    if (current.requestedBy.userId && String(current.requestedBy.userId) === user.id) {
      throw new ForbiddenException('You cannot decide on your own request');
    }

    // Atomic "claim": only succeeds if it is STILL pending.
    // Two people clicking Approve at the same time → only one wins, the other gets 409.
    const claimed = await this.approvalModel
      .findOneAndUpdate(
        { _id: current._id, status: ApprovalStatus.Pending },
        { $set: { status: decision, decidedBy: user.id, decidedAt: new Date(), decisionNote: note } },
        { returnDocument: 'after' },
      )
      .exec();
    if (!claimed) throw new ConflictException(`Already ${current.status}`);

    // Run the real effect (release payment, mark document verified…)
    const handler = this.handlers.get(claimed.type);
    if (handler) {
      try {
        await handler(claimed, decision === ApprovalStatus.Approved ? 'approved' : 'rejected');
      } catch (err) {
        // Effect failed → put it back to pending so it isn't marked "approved" while nothing happened
        await this.approvalModel.updateOne(
          { _id: claimed._id },
          { $set: { status: ApprovalStatus.Pending }, $unset: { decidedBy: 1, decidedAt: 1, decisionNote: 1 } },
        );
        this.logger.error(`Approval handler failed for ${claimed.type}`, err instanceof Error ? err.stack : '');
        throw err;
      }
    }

    await this.audit.log({
      actor: user,
      action: `approval.${decision}`,
      entityType: 'approval',
      entityId: claimed._id,
      meta: { type: claimed.type, note },
    });
    return this.findOne(id);
  }
}

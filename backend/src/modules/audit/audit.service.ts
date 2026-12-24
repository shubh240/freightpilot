import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter, Types } from 'mongoose';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { ListAuditQuery } from './dto/list-audit.query';
import { AuditLog } from './schemas/audit-log.schema';

/** Who did it: a logged-in user, the AI agent, or the system (queue worker, seed…) */
export type Actor = AuthUser | 'ai' | 'system';

export interface AuditEntry {
  actor: Actor;
  action: string;
  entityType: string;
  entityId: string | Types.ObjectId;
  meta?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(@InjectModel(AuditLog.name) private readonly auditModel: Model<AuditLog>) {}

  /**
   * Writes one log line. If writing the log fails, we log the error but do NOT
   * fail the user's action (a shipment update shouldn't break because of the diary).
   */
  async log({ actor, action, entityType, entityId, meta }: AuditEntry): Promise<void> {
    try {
      await this.auditModel.create({
        actorType: typeof actor === 'string' ? actor : 'user',
        actorId: typeof actor === 'string' ? undefined : actor.id,
        actorRole: typeof actor === 'string' ? undefined : actor.role,
        action,
        entityType,
        entityId,
        meta,
      });
    } catch (err) {
      this.logger.error(`Audit write failed for ${action}`, err instanceof Error ? err.stack : String(err));
    }
  }

  async list(query: ListAuditQuery) {
    const filter: QueryFilter<AuditLog> = {};
    if (query.entityType) filter.entityType = query.entityType;
    if (query.entityId) filter.entityId = new Types.ObjectId(query.entityId);
    if (query.action) filter.action = query.action;

    const { page, limit } = query;
    const [items, total] = await Promise.all([
      this.auditModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('actorId', 'name')
        .exec(),
      this.auditModel.countDocuments(filter),
    ]);
    return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
  }
}

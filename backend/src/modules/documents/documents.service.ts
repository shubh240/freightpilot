import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Queue } from 'bullmq';
import { Model } from 'mongoose';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { DOCUMENTS_QUEUE, EXTRACT_DOCUMENT_JOB } from '../../queues/queues.module';
import { ApprovalType } from '../approvals/approval.types';
import { ApprovalsService } from '../approvals/approvals.service';
import { AuditService } from '../audit/audit.service';
import { ShipmentsService } from '../shipments/shipments.service';
import { DocumentStatus, DocumentType } from './document.types';
import { ExtractionResult } from './extraction/document-extractor.service';
import { FreightDocument, FreightDocumentDoc } from './schemas/document.schema';
import { FileStorageService } from './storage/file-storage.service';

export interface ExtractJobData {
  documentId: string;
}

// Below this, a human must check the AI's work ("relevance / confidence floor")
export const CONFIDENCE_FLOOR = 0.8;

@Injectable()
export class DocumentsService implements OnModuleInit {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    @InjectModel(FreightDocument.name) private readonly docModel: Model<FreightDocument>,
    @InjectQueue(DOCUMENTS_QUEUE) private readonly queue: Queue<ExtractJobData>,
    private readonly storage: FileStorageService,
    private readonly shipments: ShipmentsService,
    private readonly approvals: ApprovalsService,
    private readonly audit: AuditService,
  ) {}

  /** What "approve / reject a document review" means */
  onModuleInit() {
    this.approvals.registerHandler(ApprovalType.DocumentReview, async (approval, decision) => {
      if (!approval.document) return;
      await this.docModel.updateOne(
        { _id: approval.document },
        { $set: { status: decision === 'approved' ? DocumentStatus.Verified : DocumentStatus.Rejected } },
      );
    });
  }

  async upload(shipmentId: string, file: Express.Multer.File, type: DocumentType, user: AuthUser) {
    // Access check: throws 404 if this user can't see the shipment
    const shipment = await this.shipments.findOne(shipmentId, user);

    const storageKey = await this.storage.save(file.buffer, file.originalname);
    const doc = await this.docModel.create({
      shipment: shipment._id,
      type,
      originalName: file.originalname.slice(0, 200),
      mimeType: file.mimetype,
      sizeBytes: file.size,
      storageKey,
      uploadedBy: user.id,
    });

    await this.audit.log({
      actor: user,
      action: 'document.uploaded',
      entityType: 'document',
      entityId: doc._id,
      meta: { type, shipmentId, sizeBytes: file.size },
    });

    await this.enqueue(doc);
    return doc;
  }

  async listForShipment(shipmentId: string, user: AuthUser) {
    await this.shipments.findOne(shipmentId, user); // same access check
    return this.docModel
      .find({ shipment: shipmentId })
      .sort({ createdAt: -1 })
      .populate('uploadedBy', 'name role')
      .exec();
  }

  /** For downloads – checks access through the shipment */
  async getFile(id: string, user: AuthUser) {
    const doc = await this.docModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Document not found');
    await this.shipments.findOne(String(doc.shipment), user); // 404 if not allowed
    return { doc, stream: this.storage.stream(doc.storageKey) };
  }

  /** Ops can retry a failed / stuck / reviewed document (e.g. after you build the AI 🙂) */
  async reprocess(id: string, user: AuthUser) {
    const doc = await this.docModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Document not found');
    if (doc.status === DocumentStatus.Processing) throw new ConflictException('Already processing');
    if (doc.status === DocumentStatus.Verified) throw new BadRequestException('Already verified by a human');

    doc.status = DocumentStatus.Uploaded;
    doc.statusNote = 'Re-queued';
    await doc.save();
    await this.audit.log({ actor: user, action: 'document.reprocess', entityType: 'document', entityId: doc._id });
    await this.enqueue(doc);
    return doc;
  }

  // ---------- used by the queue worker ----------

  findByIdInternal(id: string) {
    return this.docModel.findById(id).exec();
  }

  async markProcessing(id: string, attempt: number) {
    return this.docModel
      .findByIdAndUpdate(
        id,
        { $set: { status: DocumentStatus.Processing, attempts: attempt, statusNote: `Attempt ${attempt}` } },
        { returnDocument: 'after' },
      )
      .exec();
  }

  /** Applies the AI rules: confident → extracted, unsure or missing → human review */
  async applyExtraction(doc: FreightDocumentDoc, result: ExtractionResult | null) {
    const confident = result !== null && result.confidence >= CONFIDENCE_FLOOR;

    doc.extractedData = result?.data;
    doc.confidence = result?.confidence;
    doc.status = confident ? DocumentStatus.Extracted : DocumentStatus.NeedsReview;
    doc.statusNote =
      result === null
        ? 'AI extraction not built yet – please review manually'
        : (result.notes ?? (confident ? 'Extracted' : `Low confidence (${result.confidence.toFixed(2)})`));
    await doc.save();

    await this.audit.log({
      actor: 'ai',
      action: confident ? 'document.extracted' : 'document.needs_review',
      entityType: 'document',
      entityId: doc._id,
      meta: { confidence: result?.confidence ?? null },
    });

    if (!confident) await this.requestReview(doc);
  }

  async markFailed(id: string, message: string) {
    await this.docModel.updateOne(
      { _id: id },
      { $set: { status: DocumentStatus.Failed, statusNote: `Failed: ${message.slice(0, 200)}` } },
    );
    await this.audit.log({ actor: 'system', action: 'document.failed', entityType: 'document', entityId: id, meta: { message } });
  }

  // ---------- helpers ----------

  private async requestReview(doc: FreightDocumentDoc) {
    const summary = await this.shipments.getSummaryInternal(String(doc.shipment));
    try {
      await this.approvals.create({
        type: ApprovalType.DocumentReview,
        shipmentId: doc.shipment,
        documentId: doc._id,
        title: `Review ${doc.type.toUpperCase()} for ${summary.shipmentNumber}`,
        reason: doc.statusNote,
        payload: { extractedData: doc.extractedData ?? null, confidence: doc.confidence ?? null },
        requestedBy: { type: 'ai' },
      });
    } catch (err) {
      if (!(err instanceof ConflictException)) throw err; // already waiting for review → fine
    }
  }

  /**
   * Put the job in Redis. If Redis is down we don't fail the upload –
   * the file is safe, it stays "uploaded", and ops can press "Reprocess" later.
   */
  private async enqueue(doc: FreightDocumentDoc) {
    try {
      await withTimeout(
        this.queue.add(
          EXTRACT_DOCUMENT_JOB,
          { documentId: String(doc._id) },
          {
            attempts: 3,                                   // try 3 times
            backoff: { type: 'exponential', delay: 5000 }, // wait 5s, then 10s
            removeOnComplete: 100,                         // keep Redis small
            removeOnFail: 500,
          },
        ),
        5000,
      );
    } catch (err) {
      this.logger.warn(`Could not queue document ${String(doc._id)}: ${err instanceof Error ? err.message : err}`);
      await this.docModel.updateOne(
        { _id: doc._id },
        { $set: { statusNote: 'Queue unavailable – press Reprocess later' } },
      );
    }
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`timeout after ${ms}ms`)), ms)),
  ]);
}

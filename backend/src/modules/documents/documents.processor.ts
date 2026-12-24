import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { DOCUMENTS_QUEUE } from '../../queues/queues.module';
import { ShipmentsService } from '../shipments/shipments.service';
import { DocumentsService, ExtractJobData } from './documents.service';
import { DocumentExtractorService } from './extraction/document-extractor.service';
import { FileStorageService } from './storage/file-storage.service';

/**
 * The background WORKER. BullMQ hands it jobs from Redis one by one.
 * concurrency: 2 → at most 2 documents read at the same time (LLM rate limits / cost).
 *
 * It runs inside the same Node process today. At scale you'd run workers as a
 * separate service, so slow AI work never slows down the API.
 */
@Processor(DOCUMENTS_QUEUE, { concurrency: 2 })
export class DocumentsProcessor extends WorkerHost {
  private readonly logger = new Logger(DocumentsProcessor.name);

  constructor(
    private readonly documents: DocumentsService,
    private readonly shipments: ShipmentsService,
    private readonly storage: FileStorageService,
    private readonly extractor: DocumentExtractorService,
  ) {
    super();
  }

  async process(job: Job<ExtractJobData>): Promise<void> {
    const doc = await this.documents.markProcessing(job.data.documentId, job.attemptsMade + 1);
    if (!doc) return; // document was deleted → nothing to do

    const [file, shipment] = await Promise.all([
      this.storage.read(doc.storageKey),
      this.shipments.getSummaryInternal(String(doc.shipment)),
    ]);

    // 🧠 Your AI code runs here (see extraction/document-extractor.service.ts)
    const result = await this.extractor.extract({ type: doc.type, mimeType: doc.mimeType, file, shipment });

    await this.documents.applyExtraction(doc, result);
  }

  /** Called after EVERY failed attempt; we only mark "failed" after the last one */
  @OnWorkerEvent('failed')
  async onFailed(job: Job<ExtractJobData> | undefined, err: Error) {
    if (!job) return;
    const maxAttempts = job.opts.attempts ?? 1;
    this.logger.warn(`Job ${job.id} attempt ${job.attemptsMade}/${maxAttempts} failed: ${err.message}`);
    if (job.attemptsMade >= maxAttempts) {
      await this.documents.markFailed(job.data.documentId, err.message);
    }
  }
}

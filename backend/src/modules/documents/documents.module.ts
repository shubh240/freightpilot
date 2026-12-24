import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DOCUMENTS_QUEUE } from '../../queues/queues.module';
import { ApprovalsModule } from '../approvals/approvals.module';
import { ShipmentsModule } from '../shipments/shipments.module';
import { DocumentsController } from './documents.controller';
import { DocumentsProcessor } from './documents.processor';
import { DocumentsService } from './documents.service';
import { DocumentExtractorService } from './extraction/document-extractor.service';
import { FreightDocument, FreightDocumentSchema } from './schemas/document.schema';
import { FileStorageService } from './storage/file-storage.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: FreightDocument.name, schema: FreightDocumentSchema }]),
    BullModule.registerQueue({ name: DOCUMENTS_QUEUE }), // gives us @InjectQueue(DOCUMENTS_QUEUE)
    ShipmentsModule,
    ApprovalsModule,
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService, DocumentsProcessor, FileStorageService, DocumentExtractorService],
  exports: [DocumentsService],
})
export class DocumentsModule {}

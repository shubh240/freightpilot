import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Connects BullMQ (job queue library) to Redis once, for the whole app.
 *
 * Why a queue? Reading a document with AI takes 5–30 seconds. We don't make the
 * user's upload request wait – we save the file, put a "job" in Redis, answer at once,
 * and a background worker does the slow work. If it fails, BullMQ retries it.
 */
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          url: config.get<string>('REDIS_URL'),
          maxRetriesPerRequest: null, // required by BullMQ workers (they wait on Redis forever)
        },
      }),
    }),
  ],
})
export class QueuesModule {}

/** Queue names in one place, so producer and worker can't have a typo mismatch */
export const DOCUMENTS_QUEUE = 'documents';
export const EXTRACT_DOCUMENT_JOB = 'extract-document';

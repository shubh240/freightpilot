import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { sessionOrIpTracker } from './common/throttling/throttle-trackers';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { ApprovalsModule } from './modules/approvals/approvals.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { HealthModule } from './modules/health/health.module';
import { ShipmentsModule } from './modules/shipments/shipments.module';
import { UsersModule } from './modules/users/users.module';
import { QueuesModule } from './queues/queues.module';
import { AiModule } from './modules/ai/ai.module';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,        // use config in every module without importing again
      validate: validateEnv, // run our zod check at startup
    }),
    // Rate limit: 300 requests / minute per session (or per IP when not logged in).
    // Stored in memory → fine for 1 server. With many servers, use Redis storage.
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60_000, limit: 300 }],
      getTracker: sessionOrIpTracker,
      errorMessage: 'Too many attempts. Please wait a minute and try again.',
    }),
    DatabaseModule,
    QueuesModule,
    AuditModule,
    AiModule,
    HealthModule,
    UsersModule,
    AuthModule,
    ShipmentsModule,
    ApprovalsModule,
    DocumentsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard }, // too many requests → 429
  ],
})
export class AppModule {}

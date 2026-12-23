import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,        // use config in every module without importing again
      validate: validateEnv, // run our zod check at startup
    }),
    DatabaseModule,
    HealthModule,
  ],
})
export class AppModule {}

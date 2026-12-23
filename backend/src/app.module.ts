import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { ShipmentsModule } from './modules/shipments/shipments.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,        // use config in every module without importing again
      validate: validateEnv, // run our zod check at startup
    }),
    DatabaseModule,
    HealthModule,
    UsersModule,
    AuthModule,
    ShipmentsModule,
  ],
})
export class AppModule {}

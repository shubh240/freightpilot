import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { validateEnv } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,        // use config in every module without importing again
      validate: validateEnv, // run our zod check at startup
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
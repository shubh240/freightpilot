import { setServers } from 'node:dns';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  // Must run before Mongoose connects (fixes Atlas SRV lookup on some Windows networks)
  if (process.env.DNS_SERVERS) {
    setServers(process.env.DNS_SERVERS.split(','));
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // Behind Render's proxy: trust 1 hop so req.ip is the real caller, not the proxy
  app.set('trust proxy', 1);

  // 1. Security headers (hide "X-Powered-By: Express", block clickjacking, etc.)
  app.use(helmet());

  // 2. CORS: only our Next.js frontend may call this API from a browser
  app.enableCors({
    origin: config.get<string>('FRONTEND_URL'),
    credentials: true,
  });

  // 3. All routes start with /api/v1 (versioning: later we can add /api/v2 without breaking v1)
  app.setGlobalPrefix('api/v1');

  // 4. Validate every request body against its DTO class
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,            // remove fields that are not in the DTO
      forbidNonWhitelisted: true, // …and return 400 if someone sends them
      transform: true,            // turn plain JSON into the DTO class ("5" → 5 where typed)
    }),
  );

  // 5. One error format + request logs for every route
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  // 6. Close DB connections cleanly on Ctrl+C / server restart
  app.enableShutdownHooks();

  const port = config.get<number>('PORT', 4000);
  await app.listen(port);
  console.log(`🚚 FreightPilot API running on http://localhost:${port}/api/v1`);
}
void bootstrap();

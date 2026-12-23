import { setServers } from 'node:dns';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  if (process.env.DNS_SERVERS) {
    setServers(process.env.DNS_SERVERS.split(','));
  }
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1'); // all routes start with /api/v1 (versioning)

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT', 4000);

  await app.listen(port);
  console.log(`🚚 FreightPilot API running on http://localhost:${port}/api/v1`);
}
void bootstrap();
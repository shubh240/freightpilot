import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, ConnectionStates } from 'mongoose';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator';

/**
 * GET /api/v1/health
 *
 * Used by Render (hosting) and uptime monitors to check the API is alive.
 * It also checks the database, because "server up but DB down" is still broken.
 */
@Public() // uptime monitors have no login
@SkipThrottle() // monitors ping often – never block them
@Controller('health')
export class HealthController {
  // Nest injects the Mongoose connection (dependency injection)
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  check() {
    const dbUp = this.connection.readyState === ConnectionStates.connected;
    return {
      status: dbUp ? 'ok' : 'degraded',
      database: dbUp ? 'up' : 'down',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}

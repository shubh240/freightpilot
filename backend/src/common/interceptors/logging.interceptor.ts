import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

/**
 * Logs every request: method, URL, status code and how long it took.
 *   GET /api/v1/health 200 - 4ms
 *
 * An interceptor runs BEFORE and AFTER the controller,
 * so it can start a timer before and read the result after.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const res = context.switchToHttp().getResponse<Response>();
          this.logger.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`);
        },
        error: () => {
          // Errors are logged by AllExceptionsFilter; here we only log the timing
          this.logger.warn(`${req.method} ${req.originalUrl} failed - ${Date.now() - start}ms`);
        },
      }),
    );
  }
}

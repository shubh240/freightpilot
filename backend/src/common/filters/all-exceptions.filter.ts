import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/**
 * One error format for the whole API.
 *
 * Without this, Nest returns different shapes for different errors.
 * With it, the frontend always gets:
 *   { success: false, statusCode, message, path, timestamp }
 *
 * Unknown errors (bugs) become a plain 500. The real error is only logged on the server,
 * so we never leak stack traces or DB details to the client.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      // Errors we threw on purpose (NotFoundException, BadRequestException, ValidationPipe…)
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      message =
        typeof body === 'string'
          ? body
          : ((body as { message?: string | string[] }).message ?? exception.message);
    } else {
      // A real bug: log the full error, send a safe message
      this.logger.error(
        `${req.method} ${req.originalUrl}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    res.status(statusCode).json({
      success: false,
      statusCode,
      message,
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
    });
  }
}

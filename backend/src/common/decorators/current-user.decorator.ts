import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { AuthUser } from '../interfaces/auth-user.interface';

/**
 * Gives the logged-in user to a controller method:
 *   me(@CurrentUser() user: AuthUser) { ... }
 * Cleaner than reading req.user by hand everywhere.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const req = ctx.switchToHttp().getRequest<Request & { user: AuthUser }>();
    return req.user;
  },
);

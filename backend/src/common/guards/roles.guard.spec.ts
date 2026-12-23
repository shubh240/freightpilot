import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../enums/role.enum';
import { RolesGuard } from './roles.guard';

// Builds a fake request context with the given user
function contextWith(user?: { role: Role }): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  it('allows any logged-in user when route has no @Roles', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(contextWith({ role: Role.Shipper }))).toBe(true);
  });

  it('allows a user whose role is in @Roles', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.Ops, Role.Admin]);
    expect(guard.canActivate(contextWith({ role: Role.Ops }))).toBe(true);
  });

  it('blocks a shipper on an admin-only route with 403', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.Admin]);
    expect(() => guard.canActivate(contextWith({ role: Role.Shipper }))).toThrow(ForbiddenException);
  });
});

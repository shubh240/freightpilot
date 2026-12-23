import { SetMetadata } from '@nestjs/common';
import { Role } from '../enums/role.enum';

export const ROLES_KEY = 'roles';

/**
 * Only these roles can call the route.
 *   @Roles(Role.Admin)            → admin only
 *   @Roles(Role.Ops, Role.Admin)  → ops or admin
 * No @Roles() → any logged-in user.
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

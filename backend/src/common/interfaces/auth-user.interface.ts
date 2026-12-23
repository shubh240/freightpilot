import { Role } from '../enums/role.enum';

/** What we put inside the JWT (kept small: no name, no password, nothing secret). */
export interface JwtPayload {
  sub: string; // "subject" = user id (standard JWT field name)
  email: string;
  role: Role;
}

/** The logged-in user, available as req.user after JwtAuthGuard runs. */
export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

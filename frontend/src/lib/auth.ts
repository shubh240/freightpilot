import 'server-only';
import { apiFetch } from './api';
import type { User } from './types';

/**
 * "Data Access Layer": the one place that answers "who is logged in?".
 * It asks the backend (/users/me), which really verifies the token.
 * (The proxy only checks that a cookie EXISTS – a fast, optimistic check.)
 *
 * Bad/expired token → apiFetch gets 401 → redirects to /login?expired=1.
 * No try/catch here on purpose: redirect() works by throwing, and catching it would break it.
 */
export function getCurrentUser(): Promise<User> {
  return apiFetch<User>('/users/me');
}

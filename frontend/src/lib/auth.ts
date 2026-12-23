import 'server-only';
import { cache } from 'react';
import { apiFetch } from './api';
import type { User } from './types';

/**
 * "Data Access Layer": the one place that answers "who is logged in?".
 * It asks the backend (/users/me), which really verifies the token.
 * (The proxy only checks that a cookie EXISTS – a fast, optimistic check.)
 *
 * cache() → the header, the page and the forms can all call getCurrentUser()
 * in the same request, but the backend is asked only ONCE.
 *
 * Bad/expired token → apiFetch gets 401 → redirects to /login?expired=1.
 * No try/catch here on purpose: redirect() works by throwing, and catching it would break it.
 */
export const getCurrentUser = cache((): Promise<User> => apiFetch<User>('/users/me'));

export const isStaff = (user: User) => user.role === 'ops' || user.role === 'admin';

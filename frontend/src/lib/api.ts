import 'server-only';
import { redirect } from 'next/navigation';
import { getSessionToken } from './session';

/**
 * Every call to the NestJS backend goes through here (server side only).
 *
 * Browser ──► Next.js server ──► NestJS API
 *              (adds the token from the cookie)
 *
 * This is the "Backend for Frontend" (BFF) pattern: the browser never sees the token
 * or the backend URL, and we don't need CORS for these calls (server → server).
 */
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:4000/api/v1';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getSessionToken();

  const res = await fetch(`${BACKEND_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...init.headers,
    },
  });

  // Token expired or invalid → back to login
  if (res.status === 401 && token) redirect('/login?expired=1');

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Our backend's error format: { success:false, statusCode, message }
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new ApiError(res.status, msg ?? 'Something went wrong');
  }
  return body as T;
}

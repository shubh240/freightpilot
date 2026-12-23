import 'server-only'; // build fails if a Client Component ever imports this file
import { cookies } from 'next/headers';

/**
 * The login token lives in an httpOnly cookie.
 *
 * httpOnly → browser JavaScript can NOT read it (document.cookie can't see it),
 *            so an XSS bug can't steal the token. localStorage has no such protection.
 * secure   → only sent over HTTPS (in production)
 * sameSite → not sent on requests started by other websites (CSRF protection)
 */
const COOKIE_NAME = 'fp_token';
const ONE_DAY_SECONDS = 60 * 60 * 24; // same as the backend's JWT expiry

export async function setSessionToken(token: string) {
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ONE_DAY_SECONDS,
  });
}

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_NAME)?.value;
}

export async function clearSession() {
  (await cookies()).delete(COOKIE_NAME);
}

export const SESSION_COOKIE = COOKIE_NAME;

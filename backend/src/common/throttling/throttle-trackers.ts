import { createHash } from 'node:crypto';

/**
 * WHO is a rate-limit counted against?
 *
 * Problem: in production every request comes from the Next.js server, so the IP is the
 * SAME for all users. "100 requests per IP" would mean 100 for the whole company!
 *
 * So we count:
 *  - logged-in requests → per login session (hash of the token)
 *  - login/register     → per email (stops password guessing on one account)
 *  - anything else      → per IP
 */
export function sessionOrIpTracker(req: Record<string, any>): string {
  const auth = req.headers?.authorization as string | undefined;
  if (auth?.startsWith('Bearer ')) {
    // Hash so we never keep raw tokens in memory as keys
    return 'session:' + createHash('sha256').update(auth.slice(7)).digest('hex').slice(0, 32);
  }
  return 'ip:' + (req.ip as string);
}

export function emailTracker(req: Record<string, any>): string {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  return email ? 'email:' + email : 'ip:' + (req.ip as string);
}

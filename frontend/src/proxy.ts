import { NextResponse, type NextRequest } from 'next/server';

/**
 * Proxy (called "middleware" before Next.js 16) runs BEFORE every page.
 * Fast, optimistic check: is there a login cookie at all?
 *   - no cookie + private page → go to /login
 *   - cookie + /login          → go to /shipments
 * The real check (is the token valid?) happens in the backend on every API call.
 */
const COOKIE_NAME = 'fp_token';

export function proxy(request: NextRequest) {
  const hasToken = request.cookies.has(COOKIE_NAME);
  const isLoginPage = request.nextUrl.pathname.startsWith('/login');
  const expired = request.nextUrl.searchParams.has('expired');

  if (!hasToken && !isLoginPage) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  if (isLoginPage && expired) {
    // Backend rejected the token → throw the dead cookie away (else: redirect loop)
    const res = NextResponse.next();
    res.cookies.delete(COOKIE_NAME);
    return res;
  }
  if (hasToken && isLoginPage) {
    return NextResponse.redirect(new URL('/shipments', request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Run on all pages except Next.js internals and static files
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)'],
};

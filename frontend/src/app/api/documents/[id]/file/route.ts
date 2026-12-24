import type { NextRequest } from 'next/server';
import { apiFetchRaw } from '@/lib/api';

/**
 * GET /api/documents/:id/file  (a Next.js "Route Handler")
 *
 * A plain <a href> can't send our httpOnly token to NestJS, so the browser asks THIS route,
 * which adds the token on the server and streams the file back. The token never leaves the server.
 */
export async function GET(_req: NextRequest, ctx: RouteContext<'/api/documents/[id]/file'>) {
  const { id } = await ctx.params;
  if (!/^[a-f0-9]{24}$/.test(id)) return new Response('Not found', { status: 404 });

  const res = await apiFetchRaw(`/documents/${id}/file`);
  if (!res.ok || !res.body) return new Response('Not found', { status: res.status === 401 ? 401 : 404 });

  return new Response(res.body, {
    headers: {
      'Content-Type': res.headers.get('content-type') ?? 'application/octet-stream',
      'Content-Disposition': res.headers.get('content-disposition') ?? 'inline',
      'Cache-Control': 'private, no-store', // private documents – never cache in shared caches
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

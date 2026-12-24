'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * While a document is in the queue, re-fetch the page every few seconds
 * so its status changes from "uploaded" → "processing" → "needs review" by itself.
 * router.refresh() re-runs the Server Components – no full page reload, no lost form input.
 * (Later you could replace this with SSE / WebSockets for instant updates.)
 */
export function AutoRefresh({ everyMs = 3000 }: { everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), everyMs);
    return () => clearInterval(t); // stop when the component disappears (all docs done)
  }, [router, everyMs]);
  return null;
}

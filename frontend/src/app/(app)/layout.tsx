import Link from 'next/link';
import { Suspense } from 'react';
import { logout } from '@/app/actions/auth';
import { apiFetch } from '@/lib/api';
import { getCurrentUser, isStaff } from '@/lib/auth';

/**
 * (app) in brackets = a "route group": it groups pages under one layout
 * WITHOUT adding "/app" to the URL. /shipments stays /shipments.
 * Every logged-in page gets this header.
 */
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <Link href="/shipments" className="font-semibold">
              🚚 FreightPilot
            </Link>
            <nav className="flex gap-4 text-sm text-slate-600">
              <Link href="/shipments" className="hover:text-slate-900">
                Shipments
              </Link>
              {/* Role-based links → need the user → inside Suspense */}
              <Suspense fallback={null}>
                <RoleLinks />
              </Suspense>
            </nav>
          </div>
          {/* Reads the cookie → must be inside Suspense; the rest of the header shows instantly */}
          <Suspense fallback={<div className="h-5 w-40 animate-pulse rounded bg-slate-100" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

async function RoleLinks() {
  const user = await getCurrentUser(); // cached: same request as UserMenu → one backend call
  if (!isStaff(user)) return null; // shippers only see Shipments

  // Small red badge with the number of decisions waiting
  const { total: pending } = await apiFetch<{ total: number }>('/approvals?status=pending&limit=1');

  return (
    <>
      <Link href="/approvals" className="flex items-center gap-1 hover:text-slate-900">
        Approvals
        {pending > 0 && (
          <span className="rounded-full bg-red-500 px-1.5 text-xs font-semibold text-white">{pending}</span>
        )}
      </Link>
      <Link href="/audit" className="hover:text-slate-900">
        Audit log
      </Link>
      {user.role === 'admin' && (
        <Link href="/users" className="hover:text-slate-900">
          Users
        </Link>
      )}
    </>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-slate-700">
        {user.name}
        <span className="ml-2 rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-medium uppercase text-indigo-700">
          {user.role}
        </span>
      </span>
      {/* A form calling a Server Action – works even before JavaScript loads */}
      <form action={logout}>
        <button className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-50">Log out</button>
      </form>
    </div>
  );
}

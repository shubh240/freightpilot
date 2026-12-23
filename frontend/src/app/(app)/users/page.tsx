import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { apiFetch } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import type { User } from '@/lib/types';

export const metadata = { title: 'Users · FreightPilot' };

export default function UsersPage() {
  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Users</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-slate-100" />}>
        <UsersTable />
      </Suspense>
    </div>
  );
}

async function UsersTable() {
  // Hide the page from non-admins (the backend would also return 403)
  const me = await getCurrentUser();
  if (me.role !== 'admin') redirect('/shipments');

  const users = await apiFetch<(User & { createdAt: string; isActive: boolean })[]>('/users');

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Role</th>
            <th className="px-4 py-3">Company</th>
            <th className="px-4 py-3">Joined</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {users.map((u) => (
            <tr key={u.id}>
              <td className="px-4 py-3 font-medium">{u.name}</td>
              <td className="px-4 py-3 text-slate-600">{u.email}</td>
              <td className="px-4 py-3">
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-medium uppercase text-indigo-700">
                  {u.role}
                </span>
              </td>
              <td className="px-4 py-3">{u.companyName ?? '—'}</td>
              <td className="px-4 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

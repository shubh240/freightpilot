'use server';
// "use server" = these functions run ONLY on the Next.js server.
// A form can call them directly – no API route, no fetch code in the browser.

import { redirect } from 'next/navigation';
import { ApiError, apiFetch } from '@/lib/api';
import { clearSession, setSessionToken } from '@/lib/session';

export type LoginState = { error?: string; email?: string } | undefined;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!email || !password) return { error: 'Enter email and password', email };

  try {
    const { accessToken } = await apiFetch<{ accessToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    await setSessionToken(accessToken);
  } catch (err) {
    // Keep the email in the box so the user doesn't retype it
    if (err instanceof ApiError) return { error: err.message, email };
    return { error: 'Cannot reach the server. Is the backend running?', email };
  }

  // redirect() must be outside try/catch – it works by throwing a special error
  redirect('/shipments');
}

export async function logout() {
  await clearSession();
  redirect('/login');
}

import { Suspense } from 'react';
import { LoginForm } from './login-form';

export const metadata = { title: 'Log in · FreightPilot' };

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="text-3xl">🚚</div>
          <h1 className="mt-2 text-xl font-semibold text-slate-900">FreightPilot</h1>
          <p className="text-sm text-slate-500">AI operations copilot for transporters</p>
        </div>
        {/* searchParams is request data → read it inside Suspense (Cache Components rule) */}
        <Suspense fallback={<LoginForm expired={false} />}>
          <LoginFormWithParams searchParams={searchParams} />
        </Suspense>
        <p className="mt-6 text-center text-xs text-slate-400">
          Demo: ops@freightpilot.dev · patel.textiles@freightpilot.dev
        </p>
      </div>
    </main>
  );
}

async function LoginFormWithParams({ searchParams }: Pick<PageProps<'/login'>, 'searchParams'>) {
  const { expired } = await searchParams;
  return <LoginForm expired={expired === '1'} />;
}

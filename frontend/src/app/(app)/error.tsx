'use client';
// error.tsx = shown when a page in this folder throws (e.g. backend is down).
// Must be a Client Component because it has a "Try again" button.

export default function AppError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-6">
      <h2 className="font-semibold text-red-800">Something went wrong</h2>
      {/* In production Next.js hides server error details, so we show a general message */}
      <p className="mt-1 text-sm text-red-700">
        Could not load this page. Please try again. (Running locally? Check the backend is running.)
      </p>
      {process.env.NODE_ENV === 'development' && (
        <pre className="mt-2 text-xs text-red-500">{error.message}</pre>
      )}
      <button
        onClick={reset}
        className="mt-4 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
      >
        Try again
      </button>
    </div>
  );
}

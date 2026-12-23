// Small display helpers (Indian formats)

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const formatINR = (n: number) => inr.format(n); // 52000 → ₹52,000

const date = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
export const formatDate = (iso?: string) => (iso ? date.format(new Date(iso)) : '—');

const dateTime = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

export const formatWeight = (kg: number) => (kg >= 1000 ? `${kg / 1000} t` : `${kg} kg`);

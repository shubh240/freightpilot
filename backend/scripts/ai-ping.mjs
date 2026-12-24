// Test the AI connection: logs in as the seeded admin and calls GET /ai/ping once.
// Run (server must be running):  npm run ai:ping
// Uses SEED_PASSWORD from .env – nothing to type, nothing secret is printed.

const base = `http://localhost:${process.env.PORT ?? 4000}/api/v1`;

const login = await fetch(`${base}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@freightpilot.dev', password: process.env.SEED_PASSWORD }),
});
const { accessToken } = await login.json();
if (!accessToken) {
  console.log('❌ Login failed – is the server running? Did you run the seed?');
  process.exit(1);
}

const res = await fetch(`${base}/ai/ping`, { headers: { Authorization: `Bearer ${accessToken}` } });
const body = await res.json();
console.log(res.ok ? '✅ AI works' : `❌ ${res.status}`);
console.log(JSON.stringify(body, null, 2));

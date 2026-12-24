// Quick check that the running API works.
// Run (server must be running):  npm run smoke
// It logs in as the seeded users using SEED_PASSWORD from .env – nothing to type.

const base = `http://localhost:${process.env.PORT ?? 4000}/api/v1`;
const password = process.env.SEED_PASSWORD;

async function call(method, path, token, body) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

const login = async (email) => (await call('POST', '/auth/login', null, { email, password })).data.accessToken;

function check(name, ok, detail) {
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? '  → ' + detail : ''}`);
}

const ops = await login('ops@freightpilot.dev');
const shipper = await login('patel.textiles@freightpilot.dev');
check('Login works', Boolean(ops && shipper));

const all = await call('GET', '/shipments', ops);
check('Ops sees all shipments', all.data.total === 12, `${all.data.total} shipments`);

const mine = await call('GET', '/shipments', shipper);
check('Shipper sees only own shipments', mine.data.total === 6, `${mine.data.total} shipments`);

const search = await call('GET', '/shipments?search=surat', ops);
check('Search works', search.data.total > 0, `${search.data.total} match "surat"`);

const booked = (await call('GET', '/shipments?status=booked', shipper)).data.items[0];

const r1 = await call('PATCH', `/shipments/${booked.id}/status`, shipper, { status: 'dispatched' });
check('Shipper cannot change status (403)', r1.status === 403, `${r1.status} ${r1.data.message}`);

const r2 = await call('PATCH', `/shipments/${booked.id}/status`, ops, { status: 'dispatched' });
check('Cannot dispatch without a truck (400)', r2.status === 400, `${r2.status} ${r2.data.message}`);

const r3 = await call('GET', '/shipments/abc', ops);
check('Bad id gives 400, not 500', r3.status === 400, `${r3.status} ${r3.data.message}`);

const r4 = await call('GET', '/shipments');
check('No token gives 401', r4.status === 401, `${r4.status} ${r4.data.message}`);

const pending = await call('GET', '/approvals?status=pending', ops);
check('Ops sees pending approvals', pending.status === 200 && pending.data.total > 0, `${pending.data.total} pending`);

const r5 = await call('GET', '/approvals', shipper);
check('Shipper cannot see approvals (403)', r5.status === 403, String(r5.status));

const audit = await call('GET', '/audit?limit=1', ops);
check('Audit log is readable by ops', audit.status === 200 && audit.data.total > 0, `${audit.data.total} entries`);

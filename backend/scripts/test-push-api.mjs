const BASE_URL = process.env.API_URL ?? 'http://localhost:5000/api';
const { TEST_EMAIL, TEST_PASSWORD } = process.env;

if (!TEST_EMAIL || !TEST_PASSWORD) {
  console.error('Set TEST_EMAIL and TEST_PASSWORD in your shell before running this script.');
  process.exit(1);
}

const endpoint = `https://fcm.googleapis.com/fcm/send/orbit-test-${Date.now()}`;
const keys = { p256dh: 'test-p256dh-key', auth: 'test-auth-secret' };

let failures = 0;

function check(label, actual, expected) {
  const passed = actual === expected;
  if (!passed) failures += 1;
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${label} (got ${actual}, expected ${expected})`);
}

function call(path, { method = 'GET', token, body } = {}) {
  return fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
}

async function login() {
  const response = await call('/auth/login', {
    method: 'POST',
    body: { email: TEST_EMAIL, password: TEST_PASSWORD },
  });

  if (!response.ok) throw new Error(`Login failed with status ${response.status}`);

  const { token } = await response.json();
  if (!token) throw new Error('Login response had no token field');

  return token;
}

const token = await login();

try {
  check('no token is rejected', (await call('/push/public-key')).status, 401);

  const key = await call('/push/public-key', { token });
  check('public key is returned', key.status, 200);
  check('public key has a value', Boolean((await key.json()).publicKey), true);

  check(
    'unknown push host is rejected',
    (await call('/push/subscribe', {
      method: 'POST', token, body: { endpoint: 'https://example.com/x', keys },
    })).status,
    400,
  );

  check(
    'plain http endpoint is rejected',
    (await call('/push/subscribe', {
      method: 'POST', token, body: { endpoint: 'http://fcm.googleapis.com/x', keys },
    })).status,
    400,
  );

  check(
    'valid subscription is accepted',
    (await call('/push/subscribe', { method: 'POST', token, body: { endpoint, keys } })).status,
    204,
  );

  check(
    'subscribing twice is harmless',
    (await call('/push/subscribe', { method: 'POST', token, body: { endpoint, keys } })).status,
    204,
  );
} finally {
  const response = await call('/push/unsubscribe', { method: 'POST', token, body: { endpoint } });
  check('unsubscribe works', response.status, 204);
}

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
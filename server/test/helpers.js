// Shared helpers for the API tests. Run them with `npm test` from the project
// root, which points DATABASE_URL at a throwaway zelda_test database.
import { after } from 'node:test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { app } from '../src/app.js';
import { pool } from '../src/db.js';

if (!process.env.TEST_DB) {
  throw new Error('Run the tests with `npm test` from the project root (it sets up the zelda_test database).');
}

export { pool };

// Start the API on a free port as soon as a test file loads this helper, so
// it's already listening before any test or before() hook runs.
const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://localhost:${server.address().port}/api`;

// Call once per test file: stops the server and closes the database pool at the end.
export function useServer() {
  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  });
}

// call('POST', '/auth/login', { body, token }) -> { status, body }
export async function call(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

// Register a new user and return { token, user, password }
export async function newUser(username, password = 'password123') {
  const r = await call('POST', '/auth/register', { body: { username, email: `${username}@example.com`, password } });
  if (r.status !== 201) throw new Error(`could not register ${username}: ${JSON.stringify(r.body)}`);
  return { ...r.body, password };
}

// Load db/seed.sql into the test database again (to test that re-seeding keeps progress)
export function reseed() {
  execFileSync(
    'docker',
    ['exec', '-i', 'zelda-tracker-db', 'psql', '-U', 'zelda', '-d', process.env.TEST_DB, '-q', '-v', 'ON_ERROR_STOP=1', '-f', '-'],
    { input: readFileSync('db/seed.sql', 'utf8'), stdio: ['pipe', 'ignore', 'pipe'] } // run from the project root
  );
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

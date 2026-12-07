// npm test
//
// Runs the API tests in server/test/ against a SEPARATE database called
// zelda_test, so your real accounts and progress are never touched:
//   1. (re)create zelda_test in the same Docker container
//   2. load db/schema.sql and a freshly generated db/seed.sql into it
//   3. run every server/test/*.test.js with Node's built-in test runner
//   4. drop zelda_test again
// Needs the database container running (npm run db).

import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';

const CONTAINER = 'zelda-tracker-db';
const TEST_DB = 'zelda_test';

const psql = (db, sql) =>
  execFileSync('docker', ['exec', '-i', CONTAINER, 'psql', '-U', 'zelda', '-d', db, '-q', '-v', 'ON_ERROR_STOP=1', '-f', '-'], {
    input: sql,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  });

try {
  psql('zelda_tracker', `DROP DATABASE IF EXISTS ${TEST_DB};`);
  psql('zelda_tracker', `CREATE DATABASE ${TEST_DB};`);
} catch (err) {
  console.error('Could not reach the database container. Is Docker running? Try: npm run db\n');
  console.error(err.stderr || err.message);
  process.exit(1);
}

console.log(`Building the ${TEST_DB} database...`);
psql(TEST_DB, readFileSync('db/schema.sql', 'utf8'));
execFileSync('node', ['db/generate-seed.js'], { stdio: 'ignore' });
psql(TEST_DB, readFileSync('db/seed.sql', 'utf8'));

const files = readdirSync('server/test').filter((f) => f.endsWith('.test.js')).map((f) => `server/test/${f}`);
const result = spawnSync(process.execPath, ['--test', '--test-concurrency=1', ...files], {
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: `postgres://zelda:zelda@localhost:5433/${TEST_DB}`,
    JWT_SECRET: 'test-secret-not-used-anywhere-else',
    TEST_DB,
  },
});

psql('zelda_tracker', `DROP DATABASE IF EXISTS ${TEST_DB};`);
process.exit(result.status ?? 1);

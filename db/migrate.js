// Applies the SQL files in db/migrations/ that haven't been run yet.
//
//   npm run db:migrate
//
// Migrations change an existing database in place (ALTER TABLE ...), so
// accounts and progress are kept. Each file runs in its own transaction
// together with the row that records it in schema_migrations, so a failed
// migration leaves nothing half-done. A fresh database made with
// db:schema already includes every migration and marks them as applied.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';

const psql = (sql, extraArgs = []) =>
  execFileSync(
    'docker',
    ['exec', '-i', 'zelda-tracker-db', 'psql', '-U', 'zelda', '-d', 'zelda_tracker',
      '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', ...extraArgs, '-f', '-'],
    { input: sql, encoding: 'utf8' }
  );

psql(`CREATE TABLE IF NOT EXISTS schema_migrations (
        name VARCHAR(100) PRIMARY KEY,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );`);
const applied = new Set(psql('SELECT name FROM schema_migrations;').split('\n').filter(Boolean));

const files = readdirSync('db/migrations').filter((f) => f.endsWith('.sql')).sort();
let ran = 0;
for (const file of files) {
  if (applied.has(file)) continue;
  const sql = readFileSync(`db/migrations/${file}`, 'utf8');
  // -1 = run the whole input as ONE transaction
  psql(`${sql}\nINSERT INTO schema_migrations (name) VALUES ('${file}');`, ['-1']);
  console.log(`Applied ${file}`);
  ran++;
}
console.log(ran ? `${ran} migration(s) applied.` : 'Database is up to date.');

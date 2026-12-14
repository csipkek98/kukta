// Runs a SQL file inside the local Supabase database container.
// Copies the file in first, so non-ASCII text (Hungarian accents) arrives intact
// on every shell, and works without `<` redirection (PowerShell has none).
//
// Usage: node scripts/run-sql.mjs <file.sql> [email]
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';

const [file, email] = process.argv.slice(2);
if (!file) {
  console.error('Usage: node scripts/run-sql.mjs <file.sql> [email]');
  process.exit(2);
}

const container = 'supabase_db_kukta';
const target = `/tmp/${basename(file)}`;

function run(cmd, args) {
  const result = spawnSync(cmd, args, { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('docker', ['cp', resolve(file), `${container}:${target}`]);
const psqlArgs = ['exec', container, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q'];
if (email) psqlArgs.push('-v', `email=${email}`);
psqlArgs.push('-f', target);
run('docker', psqlArgs);

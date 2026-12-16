// Runs a SQL file inside the local Supabase database container.
// Copies the file in first, so non-ASCII text (Hungarian accents) arrives intact
// on every shell, and works without `<` redirection (PowerShell has none).
//
// Usage: node scripts/run-sql.mjs <file.sql> [email] [name=value ...]
// The e-mail becomes the psql variable :email, each name=value another variable.
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';

const [file, ...rest] = process.argv.slice(2);
const vars = rest.filter((a) => a.includes('='));
const email = rest.find((a) => !a.includes('='));
if (!file) {
  console.error('Usage: node scripts/run-sql.mjs <file.sql> [email] [name=value ...]');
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
for (const v of vars) psqlArgs.push('-v', v);
psqlArgs.push('-f', target);
run('docker', psqlArgs);

// Bumps package.json "x.y.z[-SNAPSHOT]" to "x.y.(z+1)-SNAPSHOT".
// Run by the APK workflow after a successful build.
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../package.json', import.meta.url);
const raw = readFileSync(file, 'utf8');
const m = raw.match(/"version":\s*"(\d+)\.(\d+)\.(\d+)(?:-SNAPSHOT)?"/);
if (!m) throw new Error('package.json has no x.y.z version');
const next = `${m[1]}.${m[2]}.${Number(m[3]) + 1}-SNAPSHOT`;
writeFileSync(file, raw.replace(m[0], `"version": "${next}"`));
console.log(next);

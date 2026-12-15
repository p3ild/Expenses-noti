import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith('.mjs')) out.push(full);
  }
  return out;
}

const files = walk(path.join(ROOT, 'scripts'));
const tasks = [];

for (const file of files) {
  const rel = path.relative(ROOT, file);
  if (rel === path.join('scripts', 'test-be.mjs')) continue;
  if (file.endsWith('.selftest.mjs')) {
    tasks.push({ label: rel, args: [file] });
    continue;
  }
  if (!rel.startsWith(`${path.join('scripts', 'notify')}${path.sep}`)) continue;
  const source = fs.readFileSync(file, 'utf8');
  if (source.includes('process.argv.includes(\'--selftest\')')) {
    tasks.push({ label: `${rel} --selftest`, args: [file, '--selftest'] });
  }
}

tasks.sort((a, b) => a.label.localeCompare(b.label));

let failed = 0;
for (const task of tasks) {
  console.log(`\n▶ ${task.label}`);
  const result = spawnSync(process.execPath, task.args, { cwd: ROOT, stdio: 'inherit' });
  if (result.status !== 0) {
    failed += 1;
    console.error(`✗ ${task.label} (exit ${result.status ?? result.signal})`);
  }
}

console.log(`\nBE selftests: ${tasks.length - failed}/${tasks.length} pass`);
process.exit(failed ? 1 : 0);

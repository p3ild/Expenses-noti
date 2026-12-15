import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith('.selftest.mjs')) out.push(full);
  }
  return out;
}

const tasks = walk(path.join(ROOT, 'web', 'src'))
  .map((file) => ({ file, label: path.relative(ROOT, file) }))
  .sort((a, b) => a.label.localeCompare(b.label));

let failed = 0;
for (const task of tasks) {
  console.log(`\n▶ ${task.label}`);
  const result = spawnSync(process.execPath, [task.file], { cwd: ROOT, stdio: 'inherit' });
  if (result.status !== 0) {
    failed += 1;
    console.error(`✗ ${task.label} (exit ${result.status ?? result.signal})`);
  }
}

console.log(`\nFE selftests: ${tasks.length - failed}/${tasks.length} pass`);
process.exit(failed ? 1 : 0);

import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ESBUILD = fileURLToPath(new URL('../../../node_modules/.bin/esbuild', import.meta.url));
const CACHE = fileURLToPath(new URL('../../../node_modules/.cache/jsx-selftest/', import.meta.url));

let seq = 0;
export async function importJsx(moduleUrl) {
  const n = (seq += 1);
  const stub = new URL(`./.selftest-entry-${process.pid}-${n}.js`, moduleUrl);
  writeFileSync(
    stub,
    `export { renderToStaticMarkup } from 'react-dom/server';\n`
    + `export * from './${basename(fileURLToPath(moduleUrl))}';\n`,
  );
  mkdirSync(CACHE, { recursive: true });
  const out = `${CACHE}${basename(fileURLToPath(moduleUrl))}-${process.pid}-${n}.mjs`;
  try {
    execFileSync(ESBUILD, [
      fileURLToPath(stub), '--bundle', '--format=esm', '--platform=node', '--packages=external',
      '--jsx=automatic',
      `--outfile=${out}`, '--log-level=warning',
    ], { stdio: 'inherit' });
    return await import(pathToFileURL(out).href);
  } finally {
    rmSync(stub, { force: true });
    rmSync(out, { force: true });
  }
}

export const unescapeReact = (html) => html
  .replace(/&#x27;|&#39;/g, "'")
  .replace(/<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)([^>]*)\/>/g, '<$1$2>')
  .replace(/ (hidden|open)=""/g, ' $1')
  .replace(/style="([a-z-]+):\s*/g, 'style="$1: ')
  .replace(/colSpan="/g, 'colspan="')
  .replace(/ inputMode="/g, ' inputmode="')
  .replace(/ autoComplete="/g, ' autocomplete="');

const HOOK = /^(?:gd-|cb-|cf-|pop-|rp-|tabs-|tab$|page-|brand|login-|fa-|adv$|grid$|output|on$|dim$|ok$|warn$|bad$|info$|loading$)/;

export const stripDa = (html) => String(html).replace(/ class="([^"]*)"/g, (m, cls) => {
  const hooks = cls.split(/\s+/).filter((c) => HOOK.test(c));
  return hooks.length ? ` class="${hooks.join(' ')}"` : '';
});

export const stripIcons = (html) => String(html).replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/g, '');

#!/usr/bin/env node
// typecheck-book.mjs — strict type checking of one book's scenes, in seconds instead of the whole app's minutes.
//
//   node generator/typecheck-book.mjs --slug <slug>
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const slug = argv[argv.indexOf('--slug') + 1];
const app = join(ROOT, 'apps', 'bookshelf');
const book = join(app, 'src', 'viz', 'books', slug ?? '');
if (!argv.includes('--slug') || !slug || !existsSync(book)) {
  console.error('usage: node generator/typecheck-book.mjs --slug <slug>');
  process.exit(2);
}
const dir = join(ROOT, '.orly-work', 'typecheck');
mkdirSync(dir, { recursive: true });
const config = join(dir, `${slug}.json`);
writeFileSync(config, JSON.stringify({ extends: join(app, 'tsconfig.json'), compilerOptions: { typeRoots: [join(ROOT, 'node_modules/@types')] }, include: [join(book, '*.tsx')] }));
const r = spawnSync('npx', ['tsc', '-p', config, '--noEmit', '--pretty', 'false'], { cwd: ROOT, encoding: 'utf8' });
const mine = (r.stdout + r.stderr).split('\n').filter((l) => l.trim());
if (mine.length) console.log(mine.slice(0, 40).join('\n'));
console.log(mine.length ? `${mine.length} line(s) of type errors` : `${slug}: types are fine`);
process.exit(r.status ? 1 : 0);

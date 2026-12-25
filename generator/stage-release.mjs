#!/usr/bin/env node
// stage-release.mjs — copy renewed books, finished and graded, into a clean checkout of main for a release.
//
//   git worktree add ../older-release -b <branch> origin/main
//   node generator/stage-release.mjs ../older-release <slug> …
//
// The checkout this runs in is where books are renewed, so it also holds books that are only half done: `record` puts new
// sound into public/generated/<slug>/audio/ before the scenes are drawn on it. A release is never built from here. Each book
// that is staged has every chapter drawn, waits for no word its recording no longer says, and is exactly what its graders
// saw: same sound, cues, scenes and sources (its fingerprint). Staged with it: its scenes, its shelf folder, its grade, and
// its chapters' lengths in library.json. And once: every other file the renewing changed (the generator, its docs, the
// Blender studies' copies of old scenes).
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fingerprint } from './grade-book.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const [to, ...slugs] = process.argv.slice(2);
const R = to && resolve(to);
if (!R || !slugs.length || !existsSync(join(R, '.git')) || R === ROOT) {
  console.error('usage: node generator/stage-release.mjs <a clean checkout of main> <slug> …');
  process.exit(2);
}

const sh = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const copy = (rel) => {
  mkdirSync(dirname(join(R, rel)), { recursive: true });
  cpSync(join(ROOT, rel), join(R, rel));
};
const mirror = (rel, del) => {
  mkdirSync(join(R, rel), { recursive: true });
  sh('rsync', ['-a', ...(del ? ['--delete'] : []), `${join(ROOT, rel)}/`, `${join(R, rel)}/`]);
};
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));

const BOOKS = /^(apps\/bookshelf\/src\/viz\/books\/|public\/generated\/|docs\/book-grades\/watched\/|\.orly-work\/)/;
const changed = sh('git', ['status', '--porcelain', '--untracked-files=all']).split('\n').filter(Boolean);
const shared = changed.filter((l) => !l.startsWith(' D') && !l.startsWith('D ')).map((l) => l.slice(3)).filter((f) => !BOOKS.test(f));
for (const f of shared) copy(f);

const staged = [];
for (const slug of slugs) {
  const plan = join(ROOT, '.orly-work/renew', slug, 'plan.json');
  const grade = join(ROOT, 'docs/book-grades/watched', `${slug}.json`);
  if (!existsSync(plan) || !existsSync(grade)) { console.error(`${slug}: not renewed and graded; left out`); continue; }
  const book = `apps/bookshelf/src/viz/books/${slug}`;
  const undrawn = read(plan).chapters.flatMap((_, i) => (/voiceTrack/.test(readFileSync(join(ROOT, book, `chapter-${i + 1}.tsx`), 'utf8')) ? [] : [i + 1]));
  if (undrawn.length) { console.error(`${slug}: chapter ${undrawn.join(', ')} not drawn; left out`); continue; }
  const [now, graded] = [fingerprint(slug), read(grade).fingerprint];
  if (now !== graded) { console.error(`${slug}: changed since it was graded (${now}, graded ${graded}); left out`); continue; }
  const stale = sh('node', ['generator/stale-words.mjs', slug]).trim();
  if (!/every word it waits for is said/.test(stale)) { console.error(`${slug}: ${stale}; left out`); continue; }
  mirror(book, true);
  mirror(`public/generated/${slug}`, false);
  copy(`docs/book-grades/watched/${slug}.json`);
  staged.push(slug);
}

// the chapters' lengths on the shelf; everything else in library.json stays as main has it
const mine = read(join(ROOT, 'public/generated/library.json'));
const theirs = read(join(R, 'public/generated/library.json'));
for (const slug of staged) {
  const from = mine.books.find((b) => b.slug === slug);
  for (const c of theirs.books.find((b) => b.slug === slug).chapters) c.duration = from.chapters.find((x) => x.number === c.number).duration;
}
writeFileSync(join(R, 'public/generated/library.json'), JSON.stringify(theirs, null, 2));   // main keeps it without a last newline
console.log(`${shared.length} shared files; ${staged.length} of ${slugs.length} books: ${staged.join(' ')}`);

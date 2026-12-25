#!/usr/bin/env node
// stale-words.mjs — the words a drawn scene waits for that its recording no longer says.
//
//   node generator/stale-words.mjs <slug> …
//
// A scene lands each change on a spoken word: voice.on(3, 'splits'). When a line is recorded again in other words, a phrase the
// scene waits for can be gone, and the scene stops with “voice: line 3 doesn't say …” when it plays. This finds those before
// anybody plays it. A phrase that isn't written out (a variable, a template) can't be checked here, so it is counted apart.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The same letters the player compares: no accents, no case, letters and digits run together. */
const bare = (w) => w.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Whether line i of a recording says the phrase ("the#2" is the second “the”), as voiceTrack would find it. */
export function says(recording, i, phrase) {
  const line = recording.lines[i];
  if (!line) return false;
  const [, wanted = '', nth = '1'] = /^(.*?)(?:#(\d+))?$/s.exec(phrase) ?? [];
  const target = bare(wanted);
  if (!target) return false;
  const said = line.words.map(([w]) => bare(String(w))).join('');
  let left = Number(nth);
  for (let at = said.indexOf(target); at >= 0; at = said.indexOf(target, at + 1)) if (--left === 0) return true;
  return false;
}

/** Every voice.on(i, '…') and voice.after(i, '…') in a scene: [{ line, phrase, at }], `at` the line of the file. */
export function waitsFor(source) {
  const out = [];
  const re = /\b\w+\.(?:on|after)\(\s*(\d+)\s*,\s*(['"`])((?:(?!\2)[^\\]|\\.)*)\2\s*\)/g;
  for (const m of source.matchAll(re)) {
    if (m[2] === '`' && m[3].includes('${')) continue;
    out.push({ line: Number(m[1]), phrase: m[3].replace(/\\(.)/g, '$1'), at: source.slice(0, m.index).split('\n').length });
  }
  return out;
}

/** What each chapter of a book waits for in vain. */
export function staleWords(slug) {
  const dir = join(ROOT, 'apps/bookshelf/src/viz/books', slug);
  return readdirSync(dir).filter((f) => /^chapter-\d+\.tsx$/.test(f)).sort((a, b) => parseInt(a.slice(8), 10) - parseInt(b.slice(8), 10)).flatMap((f) => {
    const voice = join(dir, f.replace(/\.tsx$/, '.voice.json'));
    if (!existsSync(voice)) return [];
    const recording = JSON.parse(readFileSync(voice, 'utf8'));
    return waitsFor(readFileSync(join(dir, f), 'utf8')).filter((w) => !says(recording, w.line, w.phrase)).map((w) => ({ file: f, ...w, text: recording.lines[w.line]?.text ?? '(no such line)' }));
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let n = 0;
  for (const slug of process.argv.slice(2)) {
    const stale = staleWords(slug);
    n += stale.length;
    console.log(`${slug}: ${stale.length ? `${stale.length} words the recording doesn't say` : 'every word it waits for is said'}`);
    for (const w of stale) console.log(`  ${w.file}:${w.at} line ${w.line} waits for “${w.phrase}”: “${w.text}”`);
  }
  if (n) process.exitCode = 1;
}

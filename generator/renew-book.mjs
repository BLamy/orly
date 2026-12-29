#!/usr/bin/env node
// renew-book.mjs — bring a book that is already on the shelf up to the standard of the newest ones, keeping its recording.
// docs/older-books.md has the whole routine.
//
//   node generator/renew-book.mjs <step> <slug> … [--jobs n] [--again]
//   node generator/renew-book.mjs run <slug> … [--from hear] [--to grade] [--until 0.85]     several books through several steps
//   node generator/renew-book.mjs polish <slug> … [--until 0.85]     a graded book that doesn't pass: reword, audit, record, mend, watch, grade
//
//   hear       when every word of the finished recording is said (whisper, on this machine; nothing is paid for)
//   research   who says so: the primary source of every line, and the lines that are wrong (Haiku)
//   direct     what each line shows, the few lines that have to be said differently, an article if there is none (Sonnet)
//   audit      the changed lines are held against their quotes, and every number without one is asked about (Haiku)
//   quotes     a quote for each number that has none. `audit` starts with it; a drawn book gets it by itself, then watch and grade (Haiku)
//   changes    those lines, was and now: read them before paying
//   record     the changed lines, set into the recording there is; everything read calmly and as loud as the newer books
//   draw       the scenes, drawn again on the recording's clock (Opus)
//   watch      back on the shelf (manifest, sources, article) and played in the real player, with everything it shows kept
//   grade      graded by three sessions that have never seen it (Haiku)
//   reword     the lines its graders stumbled on, said better (Sonnet), checked like the others and recorded
//   mend       what was measured or graded wrong on the stage, put right by the artist (Opus); then watch and grade again
//
// `facts <slug>` and `check <slug>` are what the researcher and the director run on their own work.
// Each book has a folder in .orly-work/renew/ that is never committed. It keeps the old book too: its scenes, manifest and
// article (old/) and its recordings (.orly-work/voice/<slug>/chapter-<n>.shelf.mp3). A step that is done is skipped.
// `restore <slug>` puts the old book back. `run` starts nothing new once that share of the week's Claude plan is used.
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { bareLines, passages } from './bare-numbers.mjs';
import { otherWords, plain, quoteFound } from './book-plan.mjs';
import { claudeSession, jsonIn, weekUsed } from './claude-session.mjs';
import { fingerprint } from './grade-book.mjs';
import { clipsOf, hearLines } from './listen.mjs';
import { VOICE_DEFAULT, captionWords } from './narrate-book.mjs';
import { story, visualPlan } from './paper-book.mjs';
import { extractScene } from './scene-captions.mjs';
import { readIndex } from './source-text.mjs';
import { speakabilityProblems, spokenForm } from './speakable.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RENEW = '.orly-work/renew';
const DEV = process.env.ORLY_DEV_URL ?? 'http://127.0.0.1:5173';
/** Where a finished book is played: another server when artists are at work on the first one. */
const WATCH = process.env.ORLY_WATCH_URL ?? DEV;
const DIRECTOR = 'claude-sonnet-5-5';
const READER = 'claude-haiku-5-5';
const ARTIST = 'claude-opus-5-5';
const JOBS = { hear: 2, research: 4, direct: 4, audit: 6, quotes: 4, changes: 1, record: 2, draw: 4, watch: 1, grade: 3, reword: 3, mend: 3, facts: 1, check: 1 };
/** What may be said differently besides the lines that are wrong: every changed line is recorded again (half a credit a character). */
export const MOST = { lines: 6, characters: 900 };
const LINE_CHARS = 215;

/** A book whose recording is silence is read from the first line to the last, so any of its lines may change. */
const mostOf = (b) => (b.silent ? { lines: b.chapters.reduce((n, c) => n + c.lines.length, 0), characters: 20000 } : MOST);

const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const write = (f, x) => writeFileSync(f, `${JSON.stringify(x, null, 1)}\n`);
const folder = (slug) => join(ROOT, RENEW, slug);
const book = (slug) => `apps/bookshelf/src/viz/books/${slug}`;
const shelf = (slug) => join(ROOT, 'public/generated', slug);
const voice = (slug) => join(ROOT, '.orly-work/voice', slug);
const was = (slug) => read(join(folder(slug), 'was.json'));
const age = (f) => (existsSync(f) ? statSync(f).mtimeMs : 0);
const text = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
const round = (x) => Math.round(x * 1000) / 1000;
const fill = (name, values) => Object.entries(values).reduce((s, [k, v]) => s.replaceAll(`{{${k}}}`, v), readFileSync(join(ROOT, 'generator/prompts', name), 'utf8'));
const node = async (...args) => (await promisify(execFile)('node', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })).stdout;
/** The commands a session may run unasked, from the project's folder or by their full path. */
const may = (...commands) => commands.flatMap((c) => [`Bash(node ${c}:*)`, `Bash(node ${join(ROOT, c)}:*)`]).join(',');
const spent = (r) => `${r.minutes} min, $${r.cost}, ${Object.keys(r.models).join(' + ')}`;

async function session(options) {
  const r = await claudeSession(options);
  if (r.limited) {
    console.error(`The Claude plan's limit is reached (${options.label}). Everything finished so far is kept; run the same command again later.`);
    process.exit(75);
  }
  return r;
}

// ---------------------------------------------------------------- the book as it was

/** The old scene behind a chapter: its own file, or the shared explainer that file points at. */
function sceneFiles(slug, n) {
  const own = join(ROOT, book(slug), `chapter-${n}.tsx`);
  const shared = [...text(own).matchAll(/from ['"](\.\.\/\.\.\/explainers\/[^'"]+)['"]/g)].map((m) => join(dirname(own), `${m[1]}.tsx`)).filter(existsSync);
  return [own, ...shared];
}

/** The files right inside a book's folder. A folder in there (`shared/`) stays as it is: other books use it too. */
const ownFiles = (slug) => readdirSync(join(ROOT, book(slug)), { withFileTypes: true }).filter((x) => x.isFile()).map((x) => x.name);
const FROM_THE_SHELF = ['manifest.json', 'blog.md', 'sources.json'];

/** One book was published with a recording that has no sound in it. */
const isSilent = (file) => {
  const log = execFileSync('sh', ['-c', 'exec ffmpeg -hide_banner -nostats -i "$1" -af volumedetect -f null - 2>&1', 'sh', file], { encoding: 'utf8', maxBuffer: 1 << 24 });
  return Number(/max_volume: (-?[\d.]+) dB/.exec(log)?.[1] ?? 0) < -50;
};

/** Put the published book aside, once, before anything of it changes. */
async function setAside(slug) {
  const file = join(folder(slug), 'was.json');
  if (existsSync(file)) return was(slug);
  const old = join(folder(slug), 'old');
  mkdirSync(old, { recursive: true });
  mkdirSync(voice(slug), { recursive: true });
  const manifest = read(join(shelf(slug), 'manifest.json'));
  copyFileSync(join(shelf(slug), 'manifest.json'), join(old, 'manifest.json'));
  for (const f of ['blog.md', 'sources.json']) if (existsSync(join(shelf(slug), f))) copyFileSync(join(shelf(slug), f), join(old, f));
  for (const f of ownFiles(slug)) copyFileSync(join(ROOT, book(slug), f), join(old, f));
  const chapters = [];
  for (const c of manifest.chapters) {
    const { captions, duration } = await extractScene(join(ROOT, 'apps/bookshelf/src/viz', `${c.scene}.tsx`));
    if (captions.length !== c.cues.length) throw new Error(`${slug} chapter ${c.number}: ${captions.length} captions but ${c.cues.length} cues`);
    copyFileSync(join(shelf(slug), c.audio), join(voice(slug), `chapter-${c.number}.shelf.mp3`));
    const shared = sceneFiles(slug, c.number).slice(1);
    shared.forEach((f) => copyFileSync(f, join(old, `chapter-${c.number}.shared.tsx`)));
    chapters.push({ number: c.number, title: c.title, blurb: c.blurb, cues: c.cues, duration: c.duration, authored: duration, lines: captions.map((x) => x.text), scenes: sceneFiles(slug, c.number).map((f) => relative(ROOT, f)) });
  }
  const silent = chapters.every((c) => isSilent(join(voice(slug), `chapter-${c.number}.shelf.mp3`)));
  write(file, { slug, title: manifest.title, subtitle: manifest.subtitle, accent: manifest.accent, ...(silent ? { silent } : {}), chapters });
  return was(slug);
}

// ---------------------------------------------------------------- when every word is said

/** DTW times come this much late, compared with the times ElevenLabs gives for its own recordings (median, 4 chapters). */
const LATE = 0.18;
const spokenWords = (line) => line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));

/** Every word whisper hears, with the time its attention rests on it. More exact than its plain times: half the words
 *  within 0.08 s of the truth, nine in ten within 0.16 s. */
export async function hearWords(file, lines, duration) {
  const { WHISPER_CLI: cli, WHISPER_MODEL: model, WHISPER_DTW: preset = 'large.v3.turbo' } = process.env;
  if (!cli || !model) throw new Error('set WHISPER_CLI and WHISPER_MODEL: the words of the recording have to be timed');
  const tmp = mkdtempSync(join(tmpdir(), 'orly-words-'));
  try {
    const clips = clipsOf(lines, duration);
    const files = clips.map((_, i) => join(tmp, `${String(i).padStart(3, '0')}.wav`));
    const run = promisify(execFile);
    await Promise.all(clips.map((c, i) => run('ffmpeg', ['-v', 'error', '-y', '-ss', String(c.from), '-to', String(c.to), '-i', file, '-ar', '16000', '-ac', '1', '-af', 'apad=pad_dur=0.4', files[i]])));
    await run(cli, ['-m', model, '-t', '4', '-np', '-ojf', '-dtw', preset, '-nfa', ...files.flatMap((f) => ['-f', f])], { maxBuffer: 1 << 26 });
    return files.flatMap((f, i) => {
      const words = [];
      for (const segment of read(`${f}.json`).transcription) for (const token of segment.tokens) {
        if (/^\[_/.test(token.text) || token.t_dtw < 0) continue;
        const at = token.t_dtw / 100 - LATE + clips[i].from;
        if (/^\s/.test(token.text) || !words.length) words.push([token.text.trim(), at, at + 0.1]);
        else { words.at(-1)[0] += token.text; words.at(-1)[2] = at + 0.1; }
      }
      return words.filter(([w]) => /[\p{L}\p{N}]/u.test(w));
    });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** The quiet stretches of a recording, as [from, to]. */
export function pauses(file) {
  const log = execFileSync('sh', ['-c', 'exec ffmpeg -hide_banner -nostats -i "$1" -af silencedetect=noise=-36dB:d=0.12 -f null - 2>&1', 'sh', file], { encoding: 'utf8', maxBuffer: 1 << 24 });
  return [...log.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map((m) => [Number(m[1]) - Number(m[2]), Number(m[1])]);
}

const NUMBER = /^(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(thir|four|fif|six|seven|eigh|nine)teen|(twen|thir|for|fif|six|seven|eigh|nine)ty(-[a-z]+)?|hundred|thousand|million|billion|trillion|percent|point)[^\p{L}\p{N}]*$/iu;

/**
 * A spoken number is heard as one word, "84%", and its time rests somewhere in the middle. Give each of its words, and the
 * word before it, a share of the time up to the next word, by length. Silence in between doesn't count. That brings half of
 * the number words within 0.04 s of the truth instead of 0.14.
 */
function spreadNumbers(words, quiet, stop) {
  for (let i = 0; i < words.length; i++) {
    if (!NUMBER.test(words[i][0])) continue;
    let last = i;
    while (last + 1 < words.length && NUMBER.test(words[last + 1][0])) last++;
    const first = Math.max(0, i - 1);
    const [from, to] = [words[first][1], last + 1 < words.length ? words[last + 1][1] : stop];
    const still = quiet.map(([a, b]) => [Math.max(a, from), Math.min(b, to)]).filter(([a, b]) => b - a > 0.05);
    const talk = to - from - still.reduce((n, [a, b]) => n + b - a, 0);
    const weight = words.slice(first, last + 1).map(([w]) => w.length + 2);
    const all = weight.reduce((a, b) => a + b, 0);
    let spoken = 0;
    for (let k = first; k <= last; k++) {
      let at = from + (talk * spoken) / all;
      for (const [a, b] of still) if (a <= at + 0.02) at += b - a;
      words[k][1] = at;
      spoken += weight[k - first];
    }
    i = last;
  }
}

/**
 * The words of every line with their times: [[word, start, end], …] for each line. `heard` is what was transcribed, `cues`
 * when each line starts (exact: they came with the recording), `quiet` its pauses. Times never run backwards, a line's
 * words stay inside the line, and its last word ends where the voice stops.
 */
export function timedLines(spoken, heard, { cues, quiet, duration }) {
  const all = captionWords(spoken.join(' '), heard);
  let k = 0;
  return spoken.map((line, i) => {
    const words = all.slice(k, k += spokenWords(line).length).map((w) => [...w]);
    const next = cues[i + 1] ?? duration;
    const rest = quiet.findLast(([from, to]) => from > cues[i] + 0.3 && (i + 1 < cues.length ? Math.abs(to - next) < 0.3 || (from < next && to > next) : to > duration - 0.5 || from > duration - 1.2));
    const stop = Math.min(next - 0.04, rest ? rest[0] : next - 0.1);
    const start = i === 0 ? Math.max(0, Math.min(words[0][1], quiet[0]?.[0] < 0.05 ? quiet[0][1] : words[0][1])) : cues[i];
    words[0][1] = start;
    spreadNumbers(words, quiet, stop);
    // spread words the transcriber put outside the line, or on top of each other, over the room there is
    for (let j = 1; j < words.length; j++) words[j][1] = Math.min(Math.max(words[j][1], words[j - 1][1] + 0.05), stop - 0.05 * (words.length - j));
    for (let j = words.length - 1; j > 0; j--) if (words[j - 1][1] > words[j][1] - 0.03) words[j - 1][1] = Math.max(start, words[j][1] - 0.05);
    return words.map(([w, from], j) => {
      const until = j + 1 < words.length ? words[j + 1][1] : stop;
      const pause = quiet.find(([a, b]) => a > from + 0.05 && a < until && b > until - 0.12);
      return [w, round(from), round(Math.max(from + 0.03, pause && j + 1 < words.length ? pause[0] : until))];
    });
  });
}

async function hear(slug) {
  const b = await setAside(slug);
  const slips = [];
  if (b.silent) {
    write(join(folder(slug), 'slips.json'), slips);
    console.log(`${slug}: its recording is silent, so every line will be read`);
    return;
  }
  for (const c of b.chapters) {
    const file = join(voice(slug), `chapter-${c.number}.shelf.mp3`);
    const spoken = c.lines.map(spokenForm);
    const lines = spoken.map((t, i) => ({ text: t, at: c.cues[i] }));
    const [words, heard] = [await hearWords(file, lines, c.duration), await hearLines(file, lines, c.duration)];
    const said = timedLines(spoken, words, { cues: c.cues, quiet: pauses(file), duration: c.duration });
    write(join(voice(slug), `chapter-${c.number}.last.json`), { voiceId: VOICE_DEFAULT, spoken, file, said, shelf: true });
    heard.forEach((h, i) => h.differences.filter((d) => d.slip).forEach((d) => slips.push({ chapter: c.number, line: i, script: d.script, heard: d.heard })));
  }
  write(join(folder(slug), 'slips.json'), slips);
  console.log(`${slug}: ${b.chapters.reduce((n, c) => n + c.lines.length, 0)} lines timed, ${slips.length} words the voice may have got wrong`);
}

// ---------------------------------------------------------------- who says so

const narration = (b) => b.chapters.map((c) => `### Chapter ${c.number}: ${c.title}\n\n${c.lines.map((l, i) => `${i}. ${l}`).join('\n')}`).join('\n\n');

/** Links the old book already names: its article, its manifest, its scenes' comments. */
function knownLinks(slug) {
  const old = join(folder(slug), 'old');
  const found = readdirSync(old).flatMap((f) => [...text(join(old, f)).matchAll(/https?:\/\/[^\s)\]"'<>`]+/g)].map((m) => m[0].replace(/[.,;:]+$/, '').replace(/^http:/, 'https:')));
  const papers = readdirSync(old).flatMap((f) => [...text(join(old, f)).matchAll(/arXiv[: ]\s?(\d{4}\.\d{4,5})/gi)].map((m) => `https://arxiv.org/abs/${m[1]}`));
  return [...new Set([...found, ...papers])].filter((l) => !/w3\.org\/2000|localhost|127\.0\.0\.1|example\.|orly\.brett-lamy/.test(l)).slice(0, 30);
}

const KINDS = ['verified', 'paraphrase', 'inferred', 'wrong', 'overstated', 'unfounded', 'none'];
export const NEEDS_CHANGE = ['wrong', 'overstated'];

/** Where a quote stands in a source: the source's own address, and the lines when it is code. */
function locate(dir, index, s) {
  const file = String(s.file ?? '').replace(/^.*\/sources\//, '').replace(/^sources\//, '');
  const from = index.find((x) => (x.kind === 'repository' ? file.startsWith(x.file) : file === x.file));
  if (!from) return { error: `“${s.file}” isn't one of the sources you fetched` };
  if (file.includes('..') || !existsSync(join(dir, 'sources', file)) || statSync(join(dir, 'sources', file)).isDirectory()) return { error: `no such file: ${s.file}` };
  const whole = readFileSync(join(dir, 'sources', file), 'utf8');
  if (!s.quote || plain(s.quote).length < 12) return { error: 'a source needs a quote of a dozen characters or more' };
  if (!quoteFound(s.quote, plain(whole))) return { error: `the quote isn't in ${file}: “${s.quote.slice(0, 90)}”` };
  if (from.kind === 'pdf') {   // the link opens at the page the words are on
    const page = whole.split(/^\[page (\d+)\]$/m).findIndex((x, i) => i > 0 && i % 2 === 0 && quoteFound(s.quote, plain(x)));
    const at = page > 0 ? page / 2 : 0;
    return { source: { label: s.label || (at ? `page ${at}` : from.title), url: at ? `${from.url}#page=${at}` : from.url, quote: s.quote } };
  }
  if (from.kind !== 'repository') return { source: { label: s.label || from.title, url: from.url, quote: s.quote } };
  const path = file.slice(from.file.length);
  const rows = whole.split('\n').map(plain);
  const pieces = plain(s.quote).split(/\s*(?:\u2026|\.\.\.)\s*/).filter(Boolean);
  const first = rows.findIndex((_, i) => rows.slice(i, i + 12).join(' ').includes(pieces[0]) && !rows.slice(i + 1, i + 12).join(' ').includes(pieces[0]));
  const last = rows.findIndex((_, i) => i >= first && rows.slice(Math.max(0, first), i + 1).join(' ').includes(pieces.at(-1)));
  const lines = first >= 0 ? (last > first ? `${first + 1}-${last + 1}` : `${first + 1}`) : undefined;
  return { source: { label: s.label || path.split('/').at(-1), repo: from.repo, path, ...(lines ? { lines } : {}), quote: s.quote } };
}

/** What an expert would ask at once and the book never says. Only a question that a source answers is passed on, with the words
 *  the director can copy as its evidence. */
function checkAsks(asks, b, find, errors) {
  if (!Array.isArray(asks)) {
    errors.push('"asks" is missing: what would an expert ask that the book never answers? Write [] only when no source answers anything');
    return [];
  }
  return asks.filter((a, i) => {
    const wrong = [];
    if (!b.chapters.some((c) => c.number === a.chapter)) wrong.push(`the book has no chapter ${a.chapter}`);
    if ((a.asks ?? '').length < 15) wrong.push('write the question out');
    if ((a.answer ?? '').length < 20 || a.answer.length > LINE_CHARS) wrong.push(`the answer is one line to be said aloud, ${LINE_CHARS} characters or fewer`);
    if (!a.sources?.length) wrong.push('an answer needs a source with a quote');
    wrong.push(...(a.sources ?? []).map(find).flatMap((x) => x.error ?? []));
    errors.push(...wrong.map((e) => `asks ${i}: ${e}`));
    return !wrong.length;
  });
}

/** Those questions as the director reads them. */
export const askedOf = (asks) => (asks ?? []).map((a, i) => `${i + 1}. (chapter ${a.chapter}) ${a.asks}\n   - can be said as: ${a.answer}\n   - its evidence, for "claim": ${JSON.stringify({ claim: a.answer, status: 'verified', sources: a.sources.map(({ file, label, quote }) => ({ file, label, quote })) })}`).join('\n');

/** The researcher's answer, checked: quotes are found or refused, every line has a word about it. */
export function checkFacts(facts, b, dir) {
  const errors = [];
  const index = readIndex(join(dir, 'sources'));
  const asks = checkAsks(facts.asks, b, (s) => locate(dir, index, s), errors);
  const chapters = b.chapters.map((c) => {
    const given = facts.chapters?.find((x) => x.number === c.number)?.lines ?? [];
    const lines = c.lines.map((say, i) => {
      const where = `chapter ${c.number} line ${i}`;
      const f = given.find((x) => x.line === i);
      if (!f) { errors.push(`${where}: nothing is said about it`); return { line: i, status: 'none' }; }
      if (!KINDS.includes(f.status)) errors.push(`${where}: status “${f.status}”; use ${KINDS.join(', ')}`);
      const located = (f.sources ?? []).map((s) => locate(dir, index, s));
      located.filter((x) => x.error).forEach((x) => errors.push(`${where}: ${x.error}`));
      const sources = located.flatMap((x) => (x.source ? [x.source] : []));
      if (['verified', 'paraphrase', 'inferred', ...NEEDS_CHANGE].includes(f.status) && !sources.length) errors.push(`${where}: “${f.status}” needs a source with a quote`);
      if (['verified', 'paraphrase', 'inferred'].includes(f.status) && (f.claim ?? '').length < 20) errors.push(`${where}: write the claim as a sentence that can be checked`);
      if (NEEDS_CHANGE.includes(f.status) && (!f.problem || !f.instead)) errors.push(`${where}: “${f.status}” needs "problem" and "instead"`);
      return { line: i, status: f.status, claim: f.claim, problem: f.problem, instead: f.instead, sources };
    });
    const states = lines.filter((l) => l.status !== 'none');
    const backed = lines.filter((l) => l.sources?.length);
    return { number: c.number, lines, states: states.length, backed: backed.length };
  });
  return { errors, chapters, asks };
}

/** What the director gets. A line whose quotes were refused counts as one nobody could source. */
function keepFacts(slug, checked) {
  write(join(folder(slug), 'facts.checked.json'), { asks: checked.asks, chapters: checked.chapters.map((x) => ({ number: x.number, lines: x.lines.map((l) => (['verified', 'paraphrase', 'inferred'].includes(l.status) && !l.sources?.length ? { ...l, status: 'unfounded' } : l)) })) });
}

function facts(slug) {
  const dir = folder(slug);
  let given;
  try { given = read(join(dir, 'facts.json')); } catch (e) { console.log(`ERROR: facts.json: ${e.message}`); process.exitCode = 1; return; }
  const r = checkFacts(given, was(slug), dir);
  r.errors.forEach((e) => console.log(`ERROR: ${e}`));
  const all = r.chapters.flatMap((c) => c.lines);
  const thin = r.chapters.filter((c) => c.backed / c.lines.length < 0.7);
  thin.forEach((c) => console.log(`chapter ${c.number}: ${c.backed} of ${c.lines.length} lines have a source; seven in ten should, if the lines state something`));
  if (!r.errors.length) {   // a line that will change is asked about once it has its new words
    const [b, changes] = [was(slug), (c, k) => NEEDS_CHANGE.includes(r.chapters[c].lines[k].status)];
    const said = { chapters: b.chapters.map((c, i) => ({ lines: c.lines.map((say, k) => ({ say, claim: r.chapters[i].lines[k] })) })) };
    bare(slug, said, (l) => changes(l.chapter - 1, l.line)).forEach((l) => console.log(`LOOK: ${l.text}`));
  }
  console.log(r.errors.length ? `${r.errors.length} thing(s) to fix` : `all quotes are found: ${all.filter((l) => l.sources?.length).length} of ${all.length} lines have a source; ${KINDS.map((k) => [k, all.filter((l) => l.status === k).length]).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(', ')}; ${r.asks.length} question(s) for an expert`);
  if (r.errors.length) process.exitCode = 1;
  else keepFacts(slug, r);
}

/** Numbers in none of the book's quotes, each with the passages of the sources that have them: [{ key: "2.4", text }], one a line. */
function bare(slug, plan, except = () => false) {
  const lines = bareLines(plan).filter((l) => !except(l));
  const at = lines.length ? passages(join(folder(slug), 'sources'), lines) : new Map();
  return lines.map((l) => ({ key: l.key, text: `chapter ${l.chapter} line ${l.line} gives ${l.bare.map((n) => n.words).join(', ')}, and no quote in the book has ${l.bare.length > 1 ? 'them' : 'it'}. It says: ${l.say}${l.text.length ? ` On the picture: ${l.text.join(' | ')}.` : ''}${l.backed ? '' : ' This line has no source yet.'}${at.get(l.key).map((p) => `\n    ${p.file} (line ${p.line}): “${p.quote}”`).join('')}` }));
}

async function research(slug) {
  const b = await setAside(slug);
  const dir = join(RENEW, slug);
  mkdirSync(join(ROOT, dir, 'sources'), { recursive: true });
  const prompt = fill('find-sources.md', { TITLE: b.title, SUBTITLE: b.subtitle ?? '', DIR: dir, SLUG: slug,
    OLD: [...new Set(b.chapters.flatMap((c) => c.scenes))].map((f) => `- ${f}`).join('\n'),
    LINKS: knownLinks(slug).map((l) => `- ${l}`).join('\n') || 'None.', NARRATION: narration(b) });
  const r = await session({ model: READER, effort: 'high', prompt, out: join(folder(slug), 'runs/research.jsonl'), turns: 220, label: `research ${slug}`,
    tools: `Read,Grep,Glob,Write,Edit,WebSearch,${may('generator/source-text.mjs', 'generator/renew-book.mjs facts')}`, web: true });
  if (!existsSync(join(folder(slug), 'facts.json'))) throw new Error(`${slug}: no facts.json came back (${spent(r)}) ${r.text.slice(-300)}`);
  const c = checkFacts(read(join(folder(slug), 'facts.json')), b, folder(slug));
  const all = c.chapters.flatMap((x) => x.lines);
  if (c.errors.length > all.length / 10) throw new Error(`${slug}: ${c.errors.length} of ${all.length} lines have no usable entry (${spent(r)}); do it again. ${c.errors[0]}`);
  keepFacts(slug, c);
  console.log(`${slug}: ${all.filter((l) => l.sources?.length).length} of ${all.length} lines have a source, ${all.filter((l) => NEEDS_CHANGE.includes(l.status)).length} have to change, ${all.filter((l) => l.status === 'unfounded').length} unfounded, ${c.errors.length} quotes refused (${spent(r)})`);
}

// ---------------------------------------------------------------- what is shown, and what is said differently

const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Everything the director has to know about the book, line by line. */
function brief(slug) {
  const b = was(slug);
  const f = read(join(folder(slug), 'facts.checked.json'));
  const slips = existsSync(join(folder(slug), 'slips.json')) ? read(join(folder(slug), 'slips.json')) : [];
  const grade = read(join(ROOT, 'public/generated/book-grades.json')).entries.find((e) => e.slug === slug);
  const about = (c, i) => {
    const l = f.chapters.find((x) => x.number === c.number).lines[i];
    const out = [];
    if (NEEDS_CHANGE.includes(l.status)) out.push(`**${l.status.toUpperCase()}: ${l.problem}** It should say: ${l.instead}`);
    if (l.status === 'unfounded') out.push(`No source was found for this.${l.problem ? ` ${l.problem}` : ''}`);
    for (const s of l.sources ?? []) out.push(`source (${s.label}): “${s.quote}”`);
    for (const s of slips.filter((x) => x.chapter === c.number && x.line === i)) out.push(`**THE VOICE:** ${s.script ? `“${s.script}” came out as “${s.heard}”` : `added “${s.heard}”`}`);
    return out.map((x) => `   - ${x}`).join('\n');
  };
  const notes = grade ? ['accuracy', 'clarity', 'depth', 'story', 'curiosity', 'visual'].map((d) => `- ${d} ${grade.scores[d]}: ${grade.notes[d]}`).join('\n') : 'None.';
  return `# ${b.title}\n\n${b.subtitle ?? ''}\n\n${b.silent ? '**The recording of this book is silent.** Every line will be read for the first time, so any of them may be said better, at no extra cost.\n\n' : ''}Accent color ${b.accent}. ${existsSync(join(folder(slug), 'old/blog.md')) ? 'It has an article already (old/blog.md).' : 'It has no article yet.'}\n\n`
    + `${b.chapters.map((c) => `## Chapter ${c.number}: ${c.title} (${clock(c.duration)})\n\n${c.lines.map((l, i) => [`${i}. ${l}`, about(c, i)].filter(Boolean).join('\n')).join('\n')}`).join('\n\n')}\n\n`
    + (f.asks?.length ? `## What an expert would ask, and the book never answers\n\n${askedOf(f.asks)}\n\n` : '')
    + `## What critics said about the old version\n\nThe pictures they describe are going away. What they say about the words still holds.\n\n${notes}\n`;
}

/** Put the director's file, the narration and the evidence together, and check what a program can check. */
export function mergePlan(b, checked, direction, { most = MOST, locateIn } = {}) {
  const errors = [];
  const warnings = [];
  const changed = [];
  for (const k of ['question', 'look', 'chapters']) if (!direction[k]) errors.push(`missing "${k}"`);
  const chapters = b.chapters.map((c) => {
    const d = direction.chapters?.find((x) => x.number === c.number) ?? direction.chapters?.[c.number - 1] ?? {};
    if (!d.picture) errors.push(`chapter ${c.number}: missing "picture"`);
    const facts = checked.chapters.find((x) => x.number === c.number)?.lines ?? [];
    const lines = c.lines.map((old, i) => {
      const where = `chapter ${c.number} line ${i}`;
      const g = d.lines?.find((x) => x.line === i) ?? {};
      const say = (g.say ?? old).trim();
      const fact = facts[i] ?? { status: 'none' };
      const respelled = !!g.voice && spokenForm({ voice: g.voice }) !== spokenForm(old);
      const isNew = say !== old || respelled;
      const show = g.show ?? '';
      if (show.length < 40) errors.push(`${where}: "show" is missing or too thin to draw from`);
      const marks = [...show.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
      if (!marks.length) errors.push(`${where}: "show" has no [spoken word] to land a change on`);
      const said = ` ${plain(say).replace(/[^\p{L}\p{N}.%]+/gu, ' ')} `;
      for (const m of marks) if (!said.includes(plain(m).replace(/[^\p{L}\p{N}.%]+/gu, ' ').trim())) errors.push(`${where}: "show" marks [${m}], which this line doesn't say`);
      for (const t of g.text ?? []) if (t.length > 46) errors.push(`${where}: on-screen text is ${t.length} characters: “${t.slice(0, 50)}”`);
      if ((g.text ?? []).length > 4) errors.push(`${where}: ${g.text.length} new pieces of on-screen text; use at most 4`);
      if (g.hold !== undefined && !(g.hold >= 0 && g.hold <= 2)) errors.push(`${where}: "hold" is 0 to 2 seconds`);
      if (NEEDS_CHANGE.includes(fact.status) && say === old && !g.keep) errors.push(`${where}: the research calls this ${fact.status}. Say it differently, or give "keep" with the reason why it is right after all`);
      let claim = ['verified', 'paraphrase', 'inferred'].includes(fact.status) ? { claim: fact.claim, status: fact.status, sources: fact.sources } : null;
      // a line that is kept although it says a little more than its source still shows where the exact words are
      if (fact.status === 'overstated' && fact.sources?.length) claim = { claim: fact.claim?.length >= 20 ? fact.claim : fact.instead, status: 'paraphrase', sources: fact.sources };
      if (isNew) {
        changed.push({ chapter: c.number, line: i, was: old, now: say, voice: g.voice, why: g.why ?? '', found: g.found });
        // a caption that only spells a name as it is written keeps its old recording, so its length isn't asked again
        if (say.length > LINE_CHARS && !(g.voice && !respelled)) errors.push(`${where}: ${say.length} characters; at most ${LINE_CHARS}`);
        for (const p of speakabilityProblems(spokenForm(g.voice ? { voice: g.voice } : say))) errors.push(`${where}: can't be read aloud: ${p}. Reword it, or add "voice" with the words to speak`);
        for (const o of g.voice ? otherWords(say, g.voice) : []) errors.push(`${where}: the caption says “${o.say}” where "voice" says “${o.voice}”; "voice" may only spell names and numbers for the ear`);
        if (!g.why) errors.push(`${where}: say why it changes ("why")`);
        if (say !== old) {
          const own = g.claim?.sources?.map((s) => (locateIn ? locateIn(s) : { source: s })) ?? [];
          own.filter((x) => x.error).forEach((x) => errors.push(`${where}: ${x.error}`));
          // `bare`: a person read the researcher's quote and it doesn't say this, so the line carries no source at all
          const sources = own.length ? own.flatMap((x) => (x.source ? [x.source] : [])) : g.bare ? [] : (fact.sources ?? []);
          claim = sources.length ? { claim: g.claim?.claim ?? say, status: g.claim?.status ?? 'verified', sources } : null;
          if (!claim && fact.status !== 'none' && !g.unsourced && !g.more?.some((m) => m.claim)) errors.push(`${where}: a changed line needs its evidence ("claim" with sources), or "unsourced" with the reason it states nothing to check`);
        }
      }
      for (const { claim: states, ...quote } of g.more ?? []) {   // a quote for a number the others don't have
        const x = locateIn ? locateIn(quote) : { source: quote };
        const has = claim?.sources ?? [];
        if (x.error) errors.push(`${where}: ${x.error}`);
        // one number doesn't prove a whole sentence, so a line without a source needs the words that the quote does say
        else if (!claim && !states) errors.push(`${where}: no source says this line yet, so its quote needs a "claim": what the quote says, in one sentence`);
        else if (!has.some((s) => s.quote.includes(x.source.quote))) claim = { claim: claim?.claim ?? states, status: claim?.status ?? 'verified', sources: [...has.filter((s) => !x.source.quote.includes(s.quote)), x.source] };
      }
      const line = { say, ...(g.voice ? { voice: g.voice } : {}), show, text: g.text ?? [], data: g.data ?? '', ...(g.hold ? { hold: g.hold } : {}), claim };
      const both = realAndMadeUp(line);
      if (both) warnings.push(`${where}: the voice says “${both.real}” and the picture is “${both.made}”. If they are about the same thing, one of them is wrong`);
      const no = forbids(line);
      if (no) warnings.push(`${where}: its picture's plan says not “${no}”, and the voice says it`);
      return line;
    });
    return { title: c.title, blurb: c.blurb, picture: d.picture ?? '', lines };
  });
  const characters = changed.reduce((n, x) => n + (x.voice ?? x.now).length, 0);
  // a line that is wrong, or that a check found fault with, changes whatever it costs; only the others are counted
  const others = changed.filter((x) => !x.found && checked.chapters.find((c) => c.number === x.chapter)?.lines[x.line]?.status !== 'wrong');
  const theirs = others.reduce((n, x) => n + (x.voice ?? x.now).length, 0);
  if (others.length > most.lines) errors.push(`${others.length} lines change that the research doesn't call wrong; at most ${most.lines}. Every one is recorded again, which costs money: keep the ones that matter most`);
  if (theirs > most.characters) errors.push(`the changed lines that weren't wrong are ${theirs} characters; at most ${most.characters}`);
  return { errors, warnings, changed, characters, plan: { slug: b.slug, title: b.title, subtitle: b.subtitle, accent: b.accent, question: direction.question, look: direction.look, chapters } };
}

function check(slug, { brief = process.argv.includes('--brief') } = {}) {
  const dir = folder(slug);
  let direction;
  try { direction = read(join(dir, 'direction.json')); } catch (e) { console.log(`ERROR: direction.json: ${e.message}`); process.exitCode = 1; return null; }
  const index = readIndex(join(dir, 'sources'));
  const r = mergePlan(was(slug), read(join(dir, 'facts.checked.json')), direction, { most: mostOf(was(slug)), locateIn: (s) => locate(dir, index, s) });
  if (!existsSync(join(dir, 'old/blog.md'))) {
    const p = direction.post;
    if (!p?.intro || p.intro.length < 200) r.errors.push('post: the intro is missing or too short');
    if (p?.sections?.length !== r.plan.chapters.length || p.sections.some((s) => !s.heading || !s.before || !s.after)) r.errors.push(`post: one section for each of the ${r.plan.chapters.length} chapters, each with heading, before and after`);
    if (!p?.closing || p.closing.length < 100) r.errors.push('post: the closing is missing or too short');
  }
  // the renderer takes “https://<domain>/…” for a link without an address, and stops
  for (const t of [direction.post?.intro, ...(direction.post?.sections ?? []).flatMap((s) => [s.before, s.after]), direction.post?.closing, ...(direction.postChanges ?? []).map((c) => c.put)]) for (const m of String(t ?? '').replace(/`[^`]*`/g, '').matchAll(/https?:\/\/(?=[<\s"')\]]|$)\S*/gi)) r.errors.push(`post: put “${m[0].slice(0, 60)}” in backticks: an address with a placeholder can't be a link`);
  const article = articleOf(slug);
  for (const c of direction.postChanges ?? []) if (article.split(c.find).length !== 2) r.errors.push(`postChanges: “${String(c.find).slice(0, 60)}” is in the article ${article.split(c.find).length - 1} times; it must be there exactly once`);
  r.errors.forEach((e) => console.log(`ERROR: ${e}`));
  r.warnings.forEach((e) => console.log(`LOOK: ${e}`));
  if (!r.errors.length && !brief) bare(slug, r.plan).forEach((l) => console.log(`LOOK: ${l.text}`));
  console.log(r.errors.length ? `${r.errors.length} thing(s) to fix` : `passes: ${r.changed.length} lines change (${r.characters} characters)`);
  if (r.errors.length) process.exitCode = 1;
  else write(join(dir, 'plan.json'), r.plan);
  return r;
}

async function direct(slug) {
  const dir = join(RENEW, slug);
  writeFileSync(join(folder(slug), 'brief.md'), brief(slug));
  const b = was(slug);
  const article = articleOf(slug, b);
  const prompt = fill('direct-again.md', { TITLE: b.title, DIR: dir, SLUG: slug, LINES: String(mostOf(b).lines), CHARS: String(mostOf(b).characters),
    OLD: [...new Set(b.chapters.flatMap((c) => c.scenes))].map((f) => `  - ${f}`).join('\n'),
    ARTICLE: article ? readFileSync(join(ROOT, 'generator/prompts/direct-again-article.md'), 'utf8').split('<!-- none -->')[0].replaceAll('{{DIR}}', dir) : readFileSync(join(ROOT, 'generator/prompts/direct-again-article.md'), 'utf8').split('<!-- none -->')[1] });
  const r = await session({ model: DIRECTOR, effort: 'high', prompt, out: join(folder(slug), 'runs/direct.jsonl'), turns: 120, label: `direct ${slug}`, tools: `Read,Grep,Glob,Write,Edit,${may('generator/renew-book.mjs check')}` });
  const done = spawnSync('node', ['generator/renew-book.mjs', 'check', slug, '--brief'], { cwd: ROOT, encoding: 'utf8' });
  console.log(`${slug}: directed (${spent(r)}) ${done.stdout.trim().split('\n').at(-1)}`);
  if (done.status) throw new Error(done.stdout.trim().slice(0, 1500));
}

/** The lines a plan changes, with their evidence. */
function changedLines(slug) {
  const p = read(join(folder(slug), 'plan.json'));
  const b = was(slug);
  return p.chapters.flatMap((c, i) => c.lines.flatMap((l, line) => (l.say !== b.chapters[i].lines[line] || l.voice ? [{ chapter: i + 1, line, was: b.chapters[i].lines[line], before: c.lines[line - 1]?.say, after: c.lines[line + 1]?.say, ...l }] : [])));
}

const REAL = /\b(real|really|measured|actual|actually|genuine)\b/i;
const MADE_UP = /\b(made[- ]up|invented|simulat(?:ed|ion)|illustrative|assumed|random|synthetic|toy|not real|not measured)\b/i;
/** A line that calls something real or measured while its picture is drawn from made-up numbers: the two words, or nothing. */
export const realAndMadeUp = (l) => {
  const [real, made] = [l.say.match(REAL)?.[0], [l.data, ...(l.text ?? [])].filter(Boolean).join(' ').match(MADE_UP)?.[0]];
  return real && made ? { real, made } : null;
};

/** "Write them as measured numbers, not as 'ten times'": words the picture's plan warns against that the line still says, or null. */
const NOT_SAID = /\bnot(?: as| say| call(?:ed)?| written as)?\s*['"‘“]([^'"’”]{3,40})['"’”]/gi;
export const forbids = (l) =>
  [...[l.data, l.show, ...(l.text ?? [])].filter(Boolean).join(' ').matchAll(NOT_SAID)].map((m) => m[1]).find((w) => l.say.toLowerCase().includes(w.toLowerCase())) ?? null;

/** Old lines that stay, whose words and picture may disagree. */
function doubtful(slug) {
  const p = read(join(folder(slug), 'plan.json'));
  const changing = new Set(changedLines(slug).map((l) => `${l.chapter}.${l.line}`));
  return p.chapters.flatMap((c, i) => c.lines.flatMap((l, line) => {
    const doubt = changing.has(`${i + 1}.${line}`) ? null : realAndMadeUp(l) ?? (forbids(l) ? { forbidden: forbids(l) } : null);
    return doubt ? [{ chapter: i + 1, line, was: l.say, before: c.lines[line - 1]?.say, after: c.lines[line + 1]?.say, doubt, ...l }] : [];
  }));
}

const heardAs = (x) => plain(x).replace(/[^\p{L}\p{N}.%]+/gu, ' ').trim();

/** What a line shows, with its [marks] moved to words the line says now. A mark none of whose words are left goes away. */
export function remark(show, say) {
  const said = ` ${heardAs(say)} `;
  return show.replace(/\[([^\]]+)\]/g, (whole, phrase) => {
    if (said.includes(heardAs(phrase))) return whole;
    const words = phrase.split(/\s+/);
    for (let n = words.length; n > 0; n--) for (let i = 0; i + n <= words.length; i++) {
      const part = words.slice(i, i + n).join(' ').replace(/[.,;:!?]+$/, '');
      if (part.length < 4 || !said.includes(` ${heardAs(part)} `)) continue;
      return [...words.slice(0, i), `[${part}]`, ...words.slice(i + n)].join(' ');
    }
    return phrase;
  });
}

/** The lines a check isn't asked about one by one, as they are said and drawn: enough to see a picture that disagrees with them. */
export const staying = (plan, asked) => {
  const those = new Set(asked.map((l) => `${l.chapter}.${l.line}`));
  return plan.chapters.map((c, i) => `### chapter ${i + 1}: ${c.picture}\n\n${c.lines.map((l, k) => (those.has(`${i + 1}.${k}`) ? `- line ${k}: above`
    : `- line ${k} says: ${l.say}\n  shows: ${l.show}\n  text: ${JSON.stringify(l.text ?? [])}${l.data ? `\n  data: ${l.data}` : ''}`)).join('\n')}`).join('\n\n');
};

/** Whether every line that changes was held against its sources in the words it has now. (Older audits didn't write down which.) */
export const audited = (seen, changing) => !!seen && (!seen.said || changing.every((l) => seen.said.includes(l.say)));

async function audit(slug) {
  if (!isDrawn(slug)) await quotes(slug);   // a small job of its own: in the long one below, half of them are overlooked
  const lines = [...changedLines(slug), ...doubtful(slug)];
  // once the scenes are drawn, a picture is put right by `mend`, from what its graders saw
  const rest = isDrawn(slug) ? 'They are drawn already. Leave them.' : staying(read(join(folder(slug), 'plan.json')), lines);
  // and a number that stays in a drawn book is for `quotes`: a note on its picture would never reach the scene
  const asked = new Set(lines.map((l) => `${l.chapter}.${l.line}`));
  const numbers = bare(slug, read(join(folder(slug), 'plan.json')), (l) => isDrawn(slug) && !asked.has(l.key));
  const reasons = new Map(read(join(folder(slug), 'direction.json')).chapters.flatMap((c) => c.lines.map((l) => [`${c.number}.${l.line}`, l.why])));
  for (const l of lines.filter((x) => x.doubt)) reasons.set(`${l.chapter}.${l.line}`, l.doubt.forbidden
    ? `it doesn't: this old line stays. But its picture's plan says not “${l.doubt.forbidden}”, and the voice says it. If the plan is right, correct the voice`
    : `it doesn't: this old line stays. But the voice says “${l.doubt.real}” and its picture is “${l.doubt.made}”. If the two are about the same thing, correct the voice; if they aren't, it is ok`);
  const list = lines.map((l) => `### chapter ${l.chapter}, line ${l.line}\n\n- was: ${l.was}\n- now: ${l.say}\n${l.voice ? `- read aloud as: ${l.voice}\n` : ''}- why it changed: ${reasons.get(`${l.chapter}.${l.line}`) ?? '(no reason given)'}\n- before it: ${l.before ?? '(the chapter starts)'}\n- after it: ${l.after ?? '(the chapter ends)'}\n- its picture (show): ${l.show}\n- words on the picture (text): ${JSON.stringify(l.text ?? [])}\n- what the picture is drawn from (data): ${l.data ?? 'nothing given'}\n${(l.claim?.sources ?? []).map((s) => `- source (${s.label}): “${s.quote}”`).join('\n') || '- no source'}`).join('\n\n');
  const r = await session({ model: READER, effort: 'high', prompt: `${fill('check-changed-lines.md', { TITLE: was(slug).title, DIR: join(RENEW, slug), MAX: String(LINE_CHARS) })}\n${list || 'None.'}\n\n## The lines that stay\n\n${rest}\n\n## Numbers without a quote\n\n${numbers.map((n) => `- ${n.text}`).join('\n') || 'None.'}\n`, out: join(folder(slug), 'runs/audit.jsonl'), tools: 'Read,Grep,Glob', turns: 60, label: `audit ${slug}` });
  const found = jsonIn(r.text);
  if (!found?.lines) throw new Error(`${slug}: the audit gave no usable answer`);
  const before = readFileSync(join(folder(slug), 'direction.json'), 'utf8');
  // a line that is fine may still come with the quote for its number
  const notes = correct(slug, found.lines.flatMap((x) => (x.verdict !== 'ok' ? [x] : x.sources?.length ? [{ chapter: x.chapter, line: x.line, sources: x.sources, claim: x.claim, why: 'a quote for its number' }] : [])), 'the audit');
  const answered = new Set(found.lines.map((x) => `${x.chapter}.${x.line}`));
  const unanswered = numbers.map((n) => n.key).filter((k) => !answered.has(k));
  write(join(folder(slug), 'audit.json'), { lines: found.lines, notes, unanswered, changed: before !== readFileSync(join(folder(slug), 'direction.json'), 'utf8'), said: changedLines(slug).map((l) => l.say) });
  console.log(`${slug}: ${lines.length} lines checked, ${notes.filter((n) => n.applied).length} corrected, ${notes.filter((n) => !n.applied).length} left for you (${spent(r)})`);
  tell(notes);
  if (unanswered.length) console.log(`  LOOK: no answer about the numbers of ${unanswered.join(', ')}`);
}

const isDrawn = (slug) => existsSync(join(folder(slug), 'drawing-notes.md'));

/** A quote for every number that has none and that its sources give. Nothing is said or drawn otherwise, so a finished book can have it too. */
async function quotes(slug) {
  const now = check(slug, { brief: true });   // today's rules may show more of the research's quotes than on the day it was drawn
  if (!now || now.errors.length) throw new Error(`its plan doesn't pass the check: ${now?.errors[0] ?? 'direction.json can not be read'}`);
  const plan = read(join(folder(slug), 'plan.json'));
  const other = isDrawn(slug) ? notRecorded(plan, (n) => recordedAs(slug, n)) : [];
  if (other.length) throw new Error(`the plan says ${other.join(', ')} in other words than the recording`);
  const numbers = bare(slug, plan);
  const kept = join(folder(slug), 'quotes.json');
  if (numbers.length) await askForQuotes(slug, numbers, kept);
  else console.log(`${slug}: every number has its quote`);
  if (!existsSync(kept) || !read(kept).unbound) return;
  await bind(slug);   // the sources under the video are new, so the book is played and graded again
  write(kept, { ...read(kept), unbound: false });
}

async function askForQuotes(slug, numbers, kept) {
  const r = await session({ model: READER, effort: 'high', prompt: `${fill('quote-numbers.md', { TITLE: was(slug).title, DIR: join(RENEW, slug) })}${numbers.map((n) => `- ${n.text}`).join('\n')}\n`, out: join(folder(slug), 'runs/quotes.jsonl'), tools: 'Read,Grep,Glob', turns: 60, label: `quotes ${slug}` });
  const found = jsonIn(r.text);
  if (!found?.lines) throw new Error(`${slug}: no usable answer`);
  const notes = correct(slug, found.lines.map(({ chapter, line, sources, claim }) => ({ chapter, line, sources, claim, why: 'a quote for its number' })), 'the quotes');
  // a drawn book shows its new quotes once they are bound; if that stops halfway, the next run still knows
  const unbound = isDrawn(slug) && (notes.some((n) => n.applied) || (existsSync(kept) && !!read(kept).unbound));
  write(kept, { notes, without: found.without ?? [], unbound });
  console.log(`${slug}: ${numbers.length} lines gave a number without a quote; ${notes.filter((n) => n.applied).length} have one now (${spent(r)})`);
  tell(notes);
  for (const w of found.without ?? []) console.log(`  ${w.chapter}.${w.line} still without: ${w.why}`);
}

const tell = (notes) => {
  for (const n of notes) console.log(`  ${n.chapter}.${n.line} ${n.applied ? 'corrected' : `OPEN (${n.refused})`}: ${n.why}${n.say ? `\n      ${n.say}` : ''}${n.show || n.text || n.data ? '\n      and its picture' : ''}${(n.sources ?? []).map((s) => `\n      quoted: “${String(s.quote).slice(0, 160)}”`).join('')}`);
};

/** Put corrections into the direction one by one. One that the check refuses is left out, and its note says why. */
function correct(slug, corrections, by) {
  const direction = read(join(folder(slug), 'direction.json'));
  const notes = [];
  for (const f of corrections.filter((x) => x.say || x.show || x.text || x.data || x.sources?.length)) {
    const c = direction.chapters.find((x) => x.number === f.chapter) ?? direction.chapters[f.chapter - 1];
    const l = c?.lines.find((x) => x.line === f.line);
    if (!l) continue;
    const kept = { ...l };
    if (f.say) {
      if (!l.say) l.why = f.why;   // it was to stay as it is
      delete l.keep;
      l.found ??= by;
      l.say = f.say;
      l.show = remark(l.show, f.say);
      if (f.voice) l.voice = f.voice;
      else delete l.voice;
      if (f.claim?.sources) { l.claim = f.claim; delete l.unsourced; }
      if (f.unsourced) { l.unsourced = f.unsourced; delete l.claim; }
    }
    for (const k of ['show', 'text', 'data']) if (f[k]?.length) l[k] = f[k];
    if (f.sources?.length) {   // what they say is shown above them when the line has no source yet: given as `claim`, or the new words written from them
      const states = typeof f.claim === 'string' ? f.claim : f.say;
      l.more = [...(l.more ?? []), ...f.sources.map((s) => (states ? { ...s, claim: states } : s))];
    }
    write(join(folder(slug), 'direction.json'), direction);
    const again = spawnSync('node', ['generator/renew-book.mjs', 'check', slug, '--brief'], { cwd: ROOT, encoding: 'utf8' });
    if (again.status) {   // the correction doesn't fit what is drawn on its words: leave it for a person
      for (const k of Object.keys(l)) delete l[k];
      Object.assign(l, kept);
      write(join(folder(slug), 'direction.json'), direction);
      spawnSync('node', ['generator/renew-book.mjs', 'check', slug, '--brief'], { cwd: ROOT });
      notes.push({ ...f, applied: false, refused: again.stdout.trim().split('\n')[0] });
    } else notes.push({ ...f, applied: true });
  }
  return notes;
}

function changes(slug) {
  const lines = changedLines(slug);
  console.log(`\n## ${slug} “${was(slug).title}”: ${lines.length} lines, ${lines.reduce((n, l) => n + (l.voice ?? l.say).length, 0)} characters`);
  for (const l of lines) console.log(`  ${l.chapter}.${l.line} was ${l.was}\n      now ${l.say}${l.voice ? `\n      voice ${l.voice}` : ''}\n      ${(l.claim?.sources ?? []).map((s) => `“${s.quote.slice(0, 220)}”`).join(' + ') || 'no source'}`);
}

// ---------------------------------------------------------------- the voice and the pictures

/** Old lines that are read so fast that slowing them down isn't enough are read once more: at most this many a book. */
const REREAD = 4;

/** A chapter's recording as its scene plays it: its lines and when every word is said, or null. */
function recordedAs(slug, n) {
  const f = join(ROOT, book(slug), `chapter-${n}.voice.json`);
  return existsSync(f) ? read(f) : null;
}

/** Lines of the plan that the recording doesn't have in these words: [chapter.line, …]. */
export const notRecorded = (plan, voiceOf) =>
  plan.chapters.flatMap((c, i) => c.lines.flatMap((l, k) => (voiceOf(i + 1)?.lines[k]?.text === l.say ? [] : [`${i + 1}.${k}`])));

/** Lines that stay as they are although the old voice got a word of them wrong. The recording is heard again for that: the check
 *  has learned since the book was timed. */
async function misread(slug) {
  const b = was(slug);
  const plan = read(join(folder(slug), 'plan.json'));
  const kept = b.silent ? [] : read(join(folder(slug), 'slips.json')).filter((s) => plan.chapters[s.chapter - 1].lines[s.line].say === b.chapters[s.chapter - 1].lines[s.line]);
  const refs = [];
  for (const n of new Set(kept.map((s) => s.chapter))) {
    const c = b.chapters[n - 1];
    const heard = await hearLines(join(voice(slug), `chapter-${n}.shelf.mp3`), c.lines.map((l, i) => ({ text: spokenForm(l), at: c.cues[i] })), c.duration);
    for (const line of new Set(kept.filter((s) => s.chapter === n).map((s) => s.line))) if (heard[line].differences.some((d) => d.slip)) refs.push(`${n}.${line}`);
  }
  return refs;
}

async function record(slug) {
  if (!done.audit(slug)) throw new Error(`${slug}: its new lines haven't been checked yet (audit)`);
  const narrate = (...more) => node('generator/narrate-book.mjs', '--slug', slug, '--plan', join(RENEW, slug, 'plan.json'), ...more);
  const out = await narrate();
  process.stdout.write(out);
  const hurried = [...out.matchAll(/still hurried at (\d+) words a minute; --again (\d+\.\d+)/g)].sort((a, b) => b[1] - a[1]).slice(0, REREAD).map((m) => m[2]);
  if (hurried.length) process.stdout.write(await narrate('--again', hurried.join(',')));
  for (const ref of (await misread(slug)).filter((x) => !hurried.includes(x))) {
    try {
      process.stdout.write(await narrate('--again', ref));
    } catch (e) {   // the old recording of it stays
      console.log(`  ${slug} line ${ref} is still said wrong; a "voice" spelling in its direction may help: ${String(e.stderr || e.message).trim().slice(0, 300)}`);
    }
  }
}

/** The words each line had when its scene was last drawn or mended. */
const drawnTo = (slug, p = read(join(folder(slug), 'plan.json'))) => write(join(folder(slug), 'drawn.json'), p.chapters.map((c) => c.lines.map((l) => l.say)));

const STUB = '// This chapter is being drawn again. The scene it had is kept in .orly-work/renew/.\nexport {};\n';

async function draw(slug) {
  const p = read(join(folder(slug), 'plan.json'));
  const files = p.chapters.map((_, i) => join(ROOT, book(slug), `chapter-${i + 1}.tsx`));
  const silent = notRecorded(p, (n) => recordedAs(slug, n));
  if (silent.length) throw new Error(`${slug}: record it first, these lines aren't in the recording: ${silent.join(', ')}`);
  const have = () => files.flatMap((f, i) => (/voiceTrack/.test(text(f)) ? [i + 1] : []));
  const drawn = () => have().length;
  if (!drawn()) files.forEach((f) => writeFileSync(f, STUB));
  // chapters drawn but no notes: the last session was cut off (a restart), and this one goes on from there
  const halfway = existsSync(join(folder(slug), 'drawing-notes.md')) ? [] : have();
  const left = p.chapters.map((_, i) => i + 1).filter((n) => !halfway.includes(n));
  const chapters = (ns) => `${ns.length > 1 ? 'Chapters' : 'Chapter'} ${ns.join(', ').replace(/, (\d+)$/, ' and $1')}`;
  const prompt = `${fill('draw-book.md', { PLAN: join(RENEW, slug, 'plan.json'), BOOK: book(slug), SLUG: slug, TITLE: p.title, COUNT: String(p.chapters.length), DEV })}\n`
    + fill('draw-again.md', { OLD: join(RENEW, slug, 'old'), SCRATCH: join(RENEW, slug, 'scratch') })
    + (halfway.length ? `\n${fill('draw-on.md', { DRAWN: chapters(halfway), LEFT: left.length ? `${chapters(left)} ${left.length > 1 ? 'are' : 'is'} still an empty stub: draw ${left.length > 1 ? 'them' : 'it'}.` : 'No chapter is left to draw.' })}` : '');
  const r = await session({ model: ARTIST, effort: process.env.ORLY_DRAW_EFFORT ?? 'high', prompt, out: join(folder(slug), 'runs/draw.jsonl'), label: `draw ${slug}`, turns: 400, tools: 'Read,Grep,Glob,Write,Edit,Bash' });
  console.log(`${slug}: ${drawn()} of ${p.chapters.length} chapters drawn (${spent(r)})${r.ok ? '' : ` but the session ended badly: ${r.err || r.text}`.slice(0, 400)}`);
  // the notes say the drawing is finished, so a book that isn't is taken up again next time
  if (!r.ok || drawn() < p.chapters.length) throw new Error(`${slug}: ${drawn() < p.chapters.length ? 'not all chapters are drawn' : 'the drawing session was cut off'}`);
  writeFileSync(join(folder(slug), 'drawing-notes.md'), r.text);
  drawnTo(slug, p);
}

// ---------------------------------------------------------------- back on the shelf

/** The old article's live windows, moved to where the same line now starts and ends. */
export function retimeArticle(article, before, after) {
  const move = (n, t) => {
    const [a, b] = [before.find((c) => c.number === n), after.find((c) => c.number === n)];
    if (t >= a.duration - 0.05) return b.duration;
    const from = [...a.cues, a.duration];
    const to = [...b.cues, b.duration];
    // before the first line starts, time is shared out in proportion: a window from the start stays at the start
    if (t < from[0]) return (t / Math.max(0.001, from[0])) * to[0];
    const i = from.findLastIndex((x) => x <= t + 0.001);
    return Math.min(b.duration, to[i] + ((t - from[i]) / Math.max(0.001, from[i + 1] - from[i])) * (to[i + 1] - to[i]));
  };
  return article
    .replace(/(\{%\s*viz\s+[^%]*?chapter-(\d+)"[^%]*?)from="([\d.]+)"\s+to="([\d.]+)"/g, (_, head, n, from, to) =>
      `${head}from="${move(Number(n), Number(from)).toFixed(3)}" to="${move(Number(n), Number(to)).toFixed(3)}"`)
    // an older window doesn't name the section it belongs to, which the blog's live windows need
    .replace(/\{%\s*viz scene="books\/[^"/]+\/chapter-(\d+)"(?![^%]*\ssection=)/g, (m, n) => `${m} section="chapter-${n}"`);
}

const windowOf = (slug, n, title, duration) => `{% viz scene="books/${slug}/chapter-${n}" section="chapter-${n}" cue="0" from="0.000" to="${duration.toFixed(3)}" title="${title.replaceAll('"', '')}" %}\n{% endviz %}`;

/**
 * An older article shows stills of the scenes that are being replaced. Its text stays; where a chapter's first still stood,
 * the chapter itself plays, and the other stills go. An article that shows its chapters already only loses its stills.
 */
export function withWindows(article, b) {
  const still = new RegExp(`^[ \\t]*(?:<figure>\\s*<img src="/generated/${b.slug}/blog/([^"]+)"[\\s\\S]*?</figure>|!\\[[^\\]]*\\]\\(/generated/${b.slug}/blog/([^)]+)\\))[ \\t]*$`, 'gm');
  if (!still.test(article)) return article;
  const shown = new Set([...article.matchAll(/scene="books\/[^"/]+\/chapter-(\d+)"/g)].map((m) => Number(m[1])));
  const text = article.replace(still, (_, figure, image) => {
    const n = Number(/^chapter-(\d+)/.exec(figure ?? image)?.[1]);
    const c = b.chapters.find((x) => x.number === n);
    if (!c || shown.has(n)) return '';
    shown.add(n);
    return windowOf(b.slug, n, c.title, c.duration);
  });
  // one kind of heading below the title, and above every window a heading with a sentence under it
  let first = true;
  const parts = text.replace(/^#{1,2} (.+)$/gm, (line, title) => { if (first) { first = false; return line; } return `### ${title}`; }).split(/(\{%\s*viz [^%]*%\}\s*\{%\s*endviz\s*%\})/);
  for (let i = 1; i < parts.length; i += 2) {
    const before = parts[i - 1];
    const under = before.split(/^### .+$/m);
    const c = b.chapters.find((x) => x.number === Number(/chapter-(\d+)"/.exec(parts[i])?.[1]));
    if (under.length > 1 && under.at(-1).trim()) continue;
    parts[i - 1] = under.length > 1 ? `${before.trimEnd()}\n\n${c.blurb}\n\n` : `${before.trimEnd()}\n\n### ${c.title}\n\n${c.blurb}\n\n`;
  }
  return `${parts.join('').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

function newArticle(b, post, chapters, sources) {
  const named = [...new Map(sources.chapters.flatMap((c) => c.claims.flatMap((k) => k.sources)).map((s) => (s.url ? [s.url, `[${s.label.split(/[,:(]/)[0].trim()}](${s.url})`] : [s.repo, `[${s.repo.split('@')[0]}](https://github.com/${s.repo.replace('@', '/tree/')})`]))).values()].slice(0, 6);
  const sections = post.sections.map((s, i) => `### ${s.heading}\n\n${s.before}\n\n${windowOf(b.slug, i + 1, chapters[i].title, chapters[i].duration)}\n\n${s.after}\n`);
  return `# ${b.title}\n\n${post.intro}\n\n${sections.join('\n')}\n### Where this comes from\n\n${post.closing}${named.length ? `\n\n**Main sources:** ${named.join(' · ')}` : ''}\n`;
}

/** The book's own article with a live window in every chapter, or nothing when it never had one. */
function articleOf(slug, b = was(slug)) {
  const file = join(folder(slug), 'article.md');
  const old = text(join(folder(slug), 'old/blog.md'));
  if (old && !existsSync(file)) writeFileSync(file, withWindows(old, b));
  return text(file);
}

/** Which model each job was given and which ones really ran. */
function authoring(slug) {
  const log = process.env.ORLY_SESSION_LOG ?? join(ROOT, '.orly-work', 'sessions.jsonl');
  const rows = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
  const by = (label) => {
    const r = rows.findLast((x) => x.ok && x.label === `${label} ${slug}`);
    return r && { requestedModel: r.asked, usedModels: Object.keys(r.models), provider: 'anthropic', authentication: 'claude-plan' };
  };
  return { on: new Date().toISOString().slice(0, 10), sources: by('research'), direction: by('direct'), changedLines: by('audit'), scenes: by('draw'), sceneFixes: by('mend') };
}

/** What the gallery calls a book. It keeps the name its old scenes had: three books are titled "Effect", and the gallery isn't
 *  built when two stories share a name. */
export const galleryName = (story, title) => /title: ?(['"])Books\/(.+)\/Chapter \d+\1/.exec(story)?.[2].replace(/\\(['"\\])/g, '$1') ?? title;

/** What the page says about a chapter without a single source, from what the researcher noted about its lines. */
export const whyNone = (facts) => (facts.some((l) => /(isn['’]t|not) (in (any|a) )?public|private/i.test(l.problem ?? ''))
  ? 'The code this chapter describes isn’t public, so there is nothing to link to.'
  : 'No public source was found for what this chapter says.');

async function bind(slug) {
  const dir = folder(slug);
  const b = was(slug);
  const p = read(join(dir, 'plan.json'));
  const direction = read(join(dir, 'direction.json'));
  const file = join(shelf(slug), 'manifest.json');
  const manifest = read(file);
  for (const c of manifest.chapters) {
    const scene = join(ROOT, book(slug), `chapter-${c.number}.tsx`);
    const recording = read(scene.replace(/\.tsx$/, '.voice.json'));
    const { captions, duration } = await extractScene(scene);
    const words = p.chapters[c.number - 1].lines.map((l) => l.say);
    if (recording.lines.map((l) => l.text).join('\n') !== words.join('\n')) throw new Error(`${slug} chapter ${c.number}: the recording doesn't say what the plan says; record it again`);
    if (captions.map((x) => x.text).join('\n') !== words.join('\n')) throw new Error(`${slug} chapter ${c.number}: the scene's captions aren't the words that were recorded`);
    if (Math.abs(duration - recording.duration) > 0.05) throw new Error(`${slug} chapter ${c.number}: the scene lasts ${duration.toFixed(2)} s and its recording ${recording.duration} s`);
    Object.assign(c, { scene: `books/${slug}/chapter-${c.number}`, cues: recording.lines.map((l) => l.at), duration: recording.duration });
  }
  const sources = { version: 1, slug, chapters: p.chapters.map((c, i) => ({ number: i + 1, title: c.title,
    ...(c.lines.some((l) => l.claim) ? {} : { none: whyNone(read(join(dir, 'facts.checked.json')).chapters[i]?.lines ?? []) }),
    claims: c.lines.flatMap((l, li) => (l.claim ? [{ id: `c${i + 1}-${li}`, claim: l.claim.claim, caption: li, status: l.claim.status, sources: l.claim.sources }] : [])) })) };
  write(join(shelf(slug), 'sources.json'), sources);
  const { chapters, ...rest } = manifest;
  writeFileSync(file, JSON.stringify({ ...rest, renewed: authoring(slug), chapters }, null, 2));

  const list = join(ROOT, 'public/generated/library.json');
  const library = read(list);
  const entry = library.books.find((x) => x.slug === slug);
  for (const c of entry.chapters) c.duration = chapters.find((x) => x.number === c.number).duration;
  writeFileSync(list, JSON.stringify(library, null, 2));

  const old = articleOf(slug, b);
  const article = old ? retimeArticle((direction.postChanges ?? []).reduce((s, c) => s.replace(c.find, () => c.put), old), b.chapters, chapters) : newArticle(b, direction.post, chapters, sources);
  writeFileSync(join(shelf(slug), 'blog.md'), article);
  writeFileSync(join(ROOT, book(slug), 'visual-plan.md'), visualPlan({ ...p, look: p.look }));
  p.chapters.forEach((_, i) => {
    const f = join(ROOT, book(slug), `chapter-${i + 1}.stories.tsx`);
    const old = join(folder(slug), 'old', `chapter-${i + 1}.stories.tsx`);
    if (existsSync(f)) writeFileSync(f, story(galleryName(readFileSync(existsSync(old) ? old : f, 'utf8'), p.title), i + 1));   // a book that had none shares its stories with the explainers
    rmSync(join(ROOT, book(slug), `chapter-${i + 1}.overrides.json`), { force: true });   // timing edits for the old scene, kept in old/
  });
  const covered = Math.min(...sources.chapters.filter((c) => c.claims.length).map((c) => new Set(c.claims.map((k) => k.caption)).size / p.chapters[c.number - 1].lines.length));
  const floor = Math.min(0.7, Math.floor(covered * 100) / 100);
  console.log((await node('generator/book-sources.mjs', '--slug', slug, '--min-coverage', String(floor))).trim().split('\n').at(-1) + (floor < 0.7 ? ` (thinnest chapter: ${Math.round(covered * 100)}% of its lines have a source)` : ''));
  console.log((await node('generator/blog-viz.mjs', '--slug', slug)).trim().split('\n').at(-1));
}

async function watch(slug) {
  await bind(slug);
  process.stdout.write(await node('generator/watch-book.mjs', '--slug', slug, '--base', WATCH, '--jobs', process.env.ORLY_WATCH_JOBS ?? '3'));
}

/** What the graders wrote down about the version that was played last, or nothing when they saw another one. */
function remarks(slug) {
  const e = read(join(ROOT, '.orly-work/watched', slug, 'evidence.json'));
  const graded = join(ROOT, 'docs/book-grades/watched', `${slug}.json`);
  const g = existsSync(graded) ? read(graded) : null;
  return g?.fingerprint === e.fingerprint ? g.issues : [];
}

/** Lines said better after a grade: at most this many a book. */
const REWORD = 8;

async function reword(slug) {
  const seen = remarks(slug);
  if (!seen.length) { console.log(`${slug}: no remarks on this version`); return; }
  const p = read(join(folder(slug), 'plan.json'));
  const e = read(join(ROOT, '.orly-work/watched', slug, 'evidence.json'));
  const at = (i) => {
    const [m, s] = String(i.at).split(':').map(Number);
    return (e.chapters.find((c) => c.number === i.chapter)?.lines ?? []).findLast((l) => l.at <= m * 60 + s + 0.5)?.i ?? 0;
  };
  const list = p.chapters.map((c, k) => {
    const mine = seen.filter((i) => i.chapter === k + 1);
    const lines = c.lines.map((l, i) => `${i}. ${l.say}\n${(l.claim?.sources ?? []).map((s) => `   - source (${s.label}): “${s.quote}”`).join('\n') || '   - no source'}\n   - its picture: ${l.show}\n   - words on it: ${JSON.stringify(l.text ?? [])}${l.data ? `\n   - drawn from: ${l.data}` : ''}`).join('\n');
    return `## Chapter ${k + 1}, “${c.title}”\n\n${lines}\n\n### What reviewers said about it\n\n${mine.map((i) => `- ${i.severity}, at ${i.at} (line ${at(i)}): ${i.problem}\n  They suggest: ${i.fix}`).join('\n') || 'Nothing.'}`;
  }).join('\n\n');
  const r = await session({ model: DIRECTOR, effort: 'high', prompt: `${fill('reword-book.md', { TITLE: p.title, DIR: join(RENEW, slug), LINES: String(REWORD), MAX: String(LINE_CHARS) })}\n${list}\n`, out: join(folder(slug), 'runs/reword.jsonl'), tools: 'Read,Grep,Glob', turns: 60, label: `reword ${slug}` });
  const found = jsonIn(r.text);
  if (!found?.lines) throw new Error(`${slug}: the rewording gave no usable answer`);
  if (!existsSync(join(folder(slug), 'drawn.json'))) drawnTo(slug, p);   // drawn before this was kept: the plan is what was drawn
  const notes = correct(slug, found.lines, 'a reviewer');
  write(join(folder(slug), 'reworded.json'), { ...found, notes });
  console.log(`${slug}: ${notes.filter((n) => n.applied).length} lines said better, ${notes.filter((n) => !n.applied).length} left for you, ${(found.declined ?? []).length} remarks declined (${spent(r)})`);
  tell(notes);
}

/** What a finished book's pictures still get wrong: measured when it was played, and written down by its graders. */
function stageFaults(slug) {
  const e = read(join(ROOT, '.orly-work/watched', slug, 'evidence.json'));
  const seen = remarks(slug);
  return e.chapters.map((c) => ({ number: c.number, title: c.title, measured: c.measured.problems, seen: seen.filter((i) => i.chapter === c.number) })).filter((c) => c.measured.length || c.seen.length);
}

/** Lines whose words changed since their scene was drawn: [{ chapter, line, was, now }]. */
function saidAnew(slug, p) {
  const f = join(folder(slug), 'drawn.json');
  if (!existsSync(f)) return [];
  const drawn = read(f);
  return p.chapters.flatMap((c, i) => c.lines.flatMap((l, k) => (drawn[i]?.[k] !== undefined && drawn[i][k] !== l.say ? [{ chapter: i + 1, line: k, was: drawn[i][k], now: l.say, ...l }] : [])));
}

async function mend(slug) {
  const p = read(join(folder(slug), 'plan.json'));
  const anew = saidAnew(slug, p);
  const faults = stageFaults(slug);
  for (const n of new Set(anew.map((x) => x.chapter))) if (!faults.some((c) => c.number === n)) faults.push({ number: n, title: p.chapters[n - 1].title, measured: [], seen: [] });
  faults.sort((a, b) => a.number - b.number);
  if (!faults.length) { console.log(`${slug}: nothing to mend`); return; }
  const said = anew.length ? `## Said differently since it was drawn\n\nThese lines were reworded after the grade and recorded again; their word times are in the voice files already. A scene may still wait for words its line no longer says (\`voice: line 3 doesn't say “…”\` when it plays): time those moments to the new words, and make each picture show what its new line says, as its \`show\`, \`text\` and \`data\` in the plan describe.\n\n${anew.map((x) => `- chapter ${x.chapter}, line ${x.line}: was “${x.was}”, now “${x.now}”`).join('\n')}\n\n` : '';
  const list = said + faults.map((c) => `## Chapter ${c.number}, “${c.title}”\n\n${[...anew.filter((x) => x.chapter === c.number).map((x) => `- line ${x.line} is said differently now (above)`), ...c.measured.map((m) => `- measured: ${m}`), ...c.seen.map((i) => `- a reviewer, at ${i.at}${i.severity === 'minor' ? ' (small)' : ''}: ${i.problem}\n  They suggest: ${i.fix}`)].join('\n')}`).join('\n\n');
  const prompt = `${fill('mend-book.md', { TITLE: p.title, PLAN: join(RENEW, slug, 'plan.json'), BOOK: book(slug), SLUG: slug, DEV, WATCHED: `.orly-work/watched/${slug}`, SCRATCH: join(RENEW, slug, 'scratch') })}\n${list}\n`;
  const r = await session({ model: ARTIST, effort: process.env.ORLY_MEND_EFFORT ?? 'medium', prompt, out: join(folder(slug), 'runs/mend.jsonl'), label: `mend ${slug}`, turns: 200, tools: 'Read,Grep,Glob,Write,Edit,Bash' });
  writeFileSync(join(folder(slug), 'mending-notes.md'), r.text);
  if (r.ok) drawnTo(slug, p);
  console.log(`${slug}: ${faults.length} chapters mended (${spent(r)})${r.ok ? '' : ` but the session ended badly: ${r.err || r.text}`.slice(0, 400)}`);
  if (!r.ok) throw new Error(`${slug}: the mending didn't end well`);
}

async function grade(slug) {
  process.stdout.write(await node('generator/grade-book.mjs', '--slug', slug));
}

/** The book as it was, everywhere: for when the new one isn't better. The work folder keeps the new scenes in dropped/. */
function restore(slug) {
  const dir = folder(slug);
  const old = join(dir, 'old');
  cpSync(join(ROOT, book(slug)), join(dir, 'dropped'), { recursive: true });
  for (const f of ownFiles(slug)) rmSync(join(ROOT, book(slug), f));
  for (const f of readdirSync(old).filter((x) => !FROM_THE_SHELF.includes(x) && !/\.shared\.tsx$/.test(x))) copyFileSync(join(old, f), join(ROOT, book(slug), f));
  for (const f of FROM_THE_SHELF) {
    if (existsSync(join(old, f))) copyFileSync(join(old, f), join(shelf(slug), f));
    else rmSync(join(shelf(slug), f), { force: true });
  }
  const b = was(slug);
  for (const c of b.chapters) copyFileSync(join(voice(slug), `chapter-${c.number}.shelf.mp3`), join(shelf(slug), 'audio', `chapter-${c.number}.mp3`));
  const list = join(ROOT, 'public/generated/library.json');
  const library = read(list);
  for (const c of library.books.find((x) => x.slug === slug).chapters) c.duration = b.chapters.find((x) => x.number === c.number).duration;
  writeFileSync(list, JSON.stringify(library, null, 2));
  console.log(`${slug}: put back as it was`);
}

// ---------------------------------------------------------------- the command

const in_ = (slug, f) => join(folder(slug), f);
const done = {
  hear: (s) => existsSync(in_(s, 'slips.json')),
  research: (s) => existsSync(in_(s, 'facts.checked.json')),
  direct: (s) => age(in_(s, 'plan.json')) > age(in_(s, 'facts.checked.json')),
  audit: (s) => existsSync(in_(s, 'audit.json')) && audited(read(in_(s, 'audit.json')), changedLines(s)),
  draw: (s) => existsSync(in_(s, 'drawing-notes.md')),
  // played, and graded, as it is now: the same sound, cues, scenes and sources
  // (its sources are bound when it's played, so a source corrected in the plan since then means playing it again)
  watch: (s) => age(join(ROOT, 'public/generated', s, 'sources.json')) > age(in_(s, 'plan.json')) && asItIsNow(s, join(ROOT, '.orly-work/watched', s, 'evidence.json')),
  grade: (s) => asItIsNow(s, join(ROOT, 'docs/book-grades/watched', `${s}.json`)),
};
function asItIsNow(slug, f) {
  return existsSync(f) && read(f).fingerprint === fingerprint(slug);
}
export const steps = { hear, research, facts, direct, check, audit, quotes, changes, record, draw, watch, grade, reword, mend, restore };
const ORDER = ['hear', 'research', 'direct', 'audit', 'record', 'draw', 'watch', 'grade'];
const PLAN = ['research', 'direct', 'audit', 'draw', 'grade'];

/** So many at once, the others in line. */
function room(places) {
  const line = [];
  let free = places;
  return async (work) => {
    if (free) free--;
    else await new Promise((go) => line.push(go));
    try { return await work(); } finally {
      if (line.length) line.shift()();
      else free++;
    }
  };
}

/** Each book goes through the steps on its own; a step takes only so many at once. */
async function run(slugs, { from, to, until }) {
  const todo = ORDER.slice(ORDER.indexOf(from), ORDER.indexOf(to) + 1);
  const rooms = Object.fromEntries(todo.map((s) => [s, room(Number(process.env[`ORLY_JOBS_${s.toUpperCase()}`] ?? JOBS[s]))]));
  const left = [];
  await Promise.all(slugs.map(async (slug) => {
    for (const step of todo) {
      if (done[step]?.(slug)) continue;
      try {
        const went = await rooms[step](async () => {
          if (PLAN.includes(step) && weekUsed() >= until) return false;
          await steps[step](slug);
          return true;
        });
        if (!went) { left.push(`${slug} (before ${step})`); return; }
      } catch (e) {
        console.error(`${slug}: ${step} failed: ${String(e.stderr || e.message).slice(0, 1200)}`);
        left.push(`${slug} (${step} failed)`);
        return;
      }
    }
  }));
  console.log(`${slugs.length - left.length} of ${slugs.length} books went from ${from} to ${to}; ${Math.round(weekUsed() * 100)}% of the week's Claude plan is used${left.length ? `\nleft: ${left.join(', ')}` : ''}`);
  if (left.length) process.exitCode = 1;
}

/** The last grade, when it is of the version that was played last. */
function lastGrade(slug) {
  const f = join(ROOT, 'docs/book-grades/watched', `${slug}.json`);
  const e = join(ROOT, '.orly-work/watched', slug, 'evidence.json');
  if (!existsSync(f) || !existsSync(e)) return null;
  const g = read(f);
  return g.fingerprint === read(e).fingerprint ? g : null;
}

const AGAIN = ['reword', 'audit', 'record', 'mend', 'watch', 'grade'];

/** Books that were graded and don't pass, once more: what the graders found is said better, recorded, mended, played and graded. */
async function polish(slugs, { until, rounds = 1 }) {
  const rooms = Object.fromEntries(AGAIN.map((s) => [s, room(Number(process.env[`ORLY_JOBS_${s.toUpperCase()}`] ?? JOBS[s]))]));
  const left = [];
  let went = 0;
  await Promise.all(slugs.map(async (slug) => {
    const g = lastGrade(slug);
    const graded = age(join(ROOT, 'docs/book-grades/watched', `${slug}.json`));
    if (!g || graded < age(join(folder(slug), 'drawing-notes.md'))) { left.push(`${slug} (not drawn and graded yet)`); return; }
    if (g.pass) { console.log(`${slug}: passes already`); return; }
    const log = join(folder(slug), 'polished.json');
    const before = existsSync(log) ? read(log) : [];
    if (before.length >= rounds) { console.log(`${slug}: polished ${before.length} time(s) already`); return; }
    for (const step of AGAIN) {
      if (step === 'reword' && age(join(folder(slug), 'reworded.json')) > graded) continue;
      if (['audit', 'record'].includes(step) && !saidAnew(slug, read(join(folder(slug), 'plan.json'))).length) continue;
      try {
        const ok = await rooms[step](async () => {
          if (step !== 'record' && step !== 'watch' && weekUsed() >= until) return false;
          await steps[step](slug);
          return true;
        });
        if (!ok) { left.push(`${slug} (before ${step})`); return; }
      } catch (e) {
        console.error(`${slug}: ${step} failed: ${String(e.stderr || e.message).slice(0, 1200)}`);
        left.push(`${slug} (${step} failed)`);
        return;
      }
    }
    const after = lastGrade(slug);
    write(log, [...before, { at: new Date().toISOString(), before: g.mean, after: after?.mean ?? null, pass: !!after?.pass }]);
    went++;
  }));
  console.log(`${went} of ${slugs.length} books were polished; ${Math.round(weekUsed() * 100)}% of the week's Claude plan is used${left.length ? `\nleft: ${left.join(', ')}` : ''}`);
  if (left.length) process.exitCode = 1;
}

async function main() {
  const [step, ...rest] = process.argv.slice(2);
  const jobsAt = rest.indexOf('--jobs');
  const jobs = jobsAt >= 0 ? Number(rest.splice(jobsAt, 2)[1]) : JOBS[step] ?? 1;
  const opt = (k, d) => {
    const at = rest.indexOf(`--${k}`);
    return at >= 0 ? rest.splice(at, 2)[1] : d;
  };
  const plan = { from: opt('from', ORDER[0]), to: opt('to', ORDER.at(-1)), until: Number(opt('until', 1)), rounds: Number(opt('rounds', 1)) };
  const again = rest.includes('--again');
  const queue = rest.filter((x) => !x.startsWith('--'));
  if (step === 'run' && queue.length && ORDER.includes(plan.from) && ORDER.includes(plan.to)) return run(queue, plan);
  if (step === 'polish' && queue.length) return polish(queue, plan);
  if (!steps[step] || !queue.length) {
    const about = readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1);
    console.error(about.slice(0, about.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(2);
  }
  let failed = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
    while (queue.length) {
      const slug = queue.shift();
      try {
        if (!again && done[step]?.(slug)) console.log(`${slug}: ${step} already done`);
        else await steps[step](slug);
      } catch (e) {
        failed++;
        console.error(`${slug}: ${e.stderr || e.message}`);
      }
    }
  }));
  if (failed) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();

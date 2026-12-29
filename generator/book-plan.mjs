#!/usr/bin/env node
// book-plan.mjs — check the plan of a paper book before anything is narrated or drawn.
//
//   node generator/book-plan.mjs --plan <dir>/plan.json [--paper <dir>] [--json]
//
// A plan (docs/paper-books.md) holds the exact narration, what is shown on which word, and the evidence for each line.
// This checks what a program can check: every quote is really in the paper or in the pinned code, every number that is
// spoken is in one of those quotes (or comes with its arithmetic), every technical word is explained before it is used,
// every line can be read aloud, and chapters are a sensible length. Exits 1 when something has to be fixed.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { speakabilityProblems, spokenForm } from './speakable.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** How fast a book is read, in characters a second, rests included (PACE in narrate-book.mjs). */
const READ = 13.2;
/** Characters of narration per chapter: roughly 60 to 110 seconds. */
export const CHAPTER_CHARS = { min: 820, max: 1450 };
const LINE_CHARS = { min: 24, max: 215 };
const LINES = { min: 8, max: 14 };

const PLAIN_WORD = /^[a-z]+(['’][a-z]+)?$/;
const bare = (w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%]+$/gu, '');
/** Where the caption and the spoken form are different sentences, not two spellings of one: a plain word of the caption
 *  that isn't spoken, or spoken words with nothing in the caption to spell. A caption changed without its voice plays the
 *  old recording under the new words. */
export function otherWords(say, voice) {
  const [a, b] = [say, voice].map((s) => s.replace(/[-–—/]/g, ' ').split(/\s+/).map(bare).filter(Boolean));
  const same = (x, y) => x.toLowerCase().replace(/’/g, "'") === y.toLowerCase().replace(/’/g, "'");
  const best = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) best[i][j] = same(a[i], b[j]) ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const found = [];
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && same(a[i], b[j])) { i++; j++; continue; }
    const [i0, j0] = [i, j];
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && same(a[i], b[j]))) {
      if (j >= b.length || (i < a.length && best[i + 1][j] >= best[i][j + 1])) i++;
      else j++;
    }
    const [shown, spoken] = [a.slice(i0, i), b.slice(j0, j)];
    if (same(shown.join(''), spoken.join(''))) continue;   // “almost node” for “almostnode”
    if (!shown.length || shown.some((w) => PLAIN_WORD.test(w))) found.push({ say: shown.join(' ') || 'nothing', voice: spoken.join(' ') || 'nothing' });
  }
  return found;
}

/** Compare wording, not typography: papers are full of maths markup, curly quotes and odd spaces. */
export const plain = (s) =>
  String(s)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\\(?:textbf|textit|emph|text|mathrm|mathbf|mathcal|operatorname)\b/g, '')
    .replace(/\\,|\\;|\\!|\\ /g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[$\\{}*_`~^]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/** A quote may leave words out with an ellipsis; the pieces must appear in order. */
export function quoteFound(quote, haystack) {
  let from = 0;
  for (const piece of plain(quote).split(/\s*(?:\u2026|\.\.\.|\[\.\.\.\])\s*/).filter(Boolean)) {
    const at = haystack.indexOf(piece, from);
    if (at < 0) return false;
    from = at + piece.length;
  }
  return true;
}

const BIG_NUMBER_WORDS =
  /\b(?:eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|trillion|percent|percentage)\b|\bpoint (?:zero|one|two|three|four|five|six|seven|eight|nine)\b|\d/i;

/** Words that soften a number. */
const HEDGES = /\b(about|around|roughly|nearly|almost|just over|just under)\b/gi;
const STALE = [
  /\bin this (?:chapter|book|video|paper)\b/i,
  /\blet'?s (?:dive|explore|unpack)\b/i,
  /\bdive (?:in|into|deep)/i,
  /\bdelve/i,
  /\bgame.?chang/i,
  /\bparadigm/i,
  /\bnovel\b/i,
  /\bseamless/i,
  /\bleverag/i,
  /\bstate.of.the.art\b/i,
  /\bcrucial(?:ly)?\b/i,
  /\bnot just\b.*\bbut\b/i,
  /\bimagine (?:a world|if)\b/i,
];

const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasPhrase = (text, phrase) => new RegExp(`(^|[^\\p{L}\\p{N}])${escaped(plain(phrase))}`, 'u').test(plain(text));

export function checkPlan(plan, { paperText = '', repoDir = null, books = [] } = {}) {
  const errors = [];
  const warnings = [];
  const err = (where, what) => errors.push(`${where}: ${what}`);
  const warn = (where, what) => warnings.push(`${where}: ${what}`);
  const paper = plain(paperText);
  const files = new Map();
  const fileText = (path) => {
    if (!files.has(path)) {
      const full = repoDir && !path.includes('..') ? join(repoDir, path) : null;
      files.set(path, full && existsSync(full) ? plain(readFileSync(full, 'utf8')) : null);
    }
    return files.get(path);
  };

  // --- the book
  for (const k of ['slug', 'title', 'subtitle', 'animal', 'accent', 'question', 'look', 'terms', 'chapters', 'post']) {
    if (!plan[k]) err('plan', `missing "${k}"`);
  }
  if (plan.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(plan.slug)) err('slug', 'use lower-case words joined by hyphens');
  if (plan.title?.length > 34) err('title', `${plan.title.length} characters; a spine holds about 34`);
  if (plan.subtitle?.length > 90) err('subtitle', `${plan.subtitle.length} characters; keep it under 90`);
  if (plan.accent && !/^#[0-9a-f]{6}$/i.test(plan.accent)) err('accent', 'must be a six-digit hex color');
  for (const b of books) {
    // The same name and title is this book, being made again.
    const [slug, title] = [b.slug === plan.slug, plain(b.title) === plain(plan.title ?? '')];
    if (slug && !title) err('slug', `already on the shelf, for “${b.title}”`);
    if (title && !slug) err('title', 'already on the shelf');
  }
  const chapters = plan.chapters ?? [];
  if (chapters.length < 3 || chapters.length > 5) err('chapters', `${chapters.length}; use 4 (3 to 5 allowed)`);

  // --- every line, in the order it is heard
  const heard = [];
  chapters.forEach((ch, ci) => {
    const n = ci + 1;
    const at = `chapter ${n}`;
    for (const k of ['title', 'blurb', 'picture']) if (!ch[k]) err(at, `missing "${k}"`);
    if (ch.title?.length > 40) err(at, `title is ${ch.title.length} characters; keep it under 40`);
    const lines = ch.lines ?? [];
    if (lines.length < LINES.min || lines.length > LINES.max) err(at, `${lines.length} lines; use ${LINES.min} to ${LINES.max}`);
    const chars = lines.reduce((sum, l) => sum + (l.say?.length ?? 0), 0);
    if (chars < CHAPTER_CHARS.min || chars > CHAPTER_CHARS.max) {
      err(at, `${chars} characters of narration (about ${Math.round(chars / READ)} s); use ${CHAPTER_CHARS.min} to ${CHAPTER_CHARS.max}`);
    }
    let cited = 0;
    let counted = 0;
    const firstWords = new Map();
    lines.forEach((line, li) => {
      const where = `chapter ${n} line ${li}`;
      const say = line.say ?? '';
      heard.push({ chapter: n, line: li, say });
      if (say.length < LINE_CHARS.min) err(where, 'narration is missing or too short');
      if (say.length > LINE_CHARS.max) err(where, `${say.length} characters; split it or cut it (max ${LINE_CHARS.max})`);
      for (const p of speakabilityProblems(spokenForm(line))) {
        err(where, `can't be read aloud: ${p}. Reword it, or add "voice" with the words to speak`);
      }
      // The voice may only change how a word is said. A voice that rounds a number the caption gives exactly contradicts it.
      if (line.voice && (line.voice.match(HEDGES)?.length ?? 0) > (say.match(HEDGES)?.length ?? 0)) {
        err(where, `"voice" says "${line.voice.match(HEDGES)[0]}" where the caption doesn't; round it in both or in neither`);
      }
      for (const d of line.voice ? otherWords(say, line.voice) : []) {
        err(where, `the caption says "${d.say}" where "voice" says "${d.voice}"; "voice" may only spell names and numbers for the ear. Change both`);
      }
      if (line.hold !== undefined && !(line.hold >= 0 && line.hold <= 2)) err(where, '"hold" is the extra quiet after a line, 0 to 2 seconds');
      for (const re of STALE) if (re.test(say)) err(where, `stock phrase (${say.match(re)[0]})`);
      if ((say.match(/[—–]/g) ?? []).length > 1) warn(where, 'more than one dash; use sentences');
      const w = say.split(/\s+/)[0]?.toLowerCase();
      firstWords.set(w, (firstWords.get(w) ?? 0) + 1);

      // what is shown, tied to spoken words
      const show = line.show ?? '';
      if (show.length < 40) err(where, '"show" is missing or too thin to draw from');
      const marks = [...show.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
      if (!marks.length) err(where, '"show" has no [spoken word] to land a change on');
      for (const m of marks) if (!hasPhrase(say, m)) err(where, `"show" marks [${m}], which this line doesn't say`);
      for (const t of line.text ?? []) if (t.length > 46) err(where, `on-screen text is ${t.length} characters: "${t.slice(0, 50)}"`);
      if ((line.text ?? []).length > 4) err(where, `${line.text.length} new pieces of on-screen text; use at most 4`);

      // evidence
      const claim = line.claim;
      const quotes = [];
      if (claim) {
        cited++;
        if (!claim.claim || claim.claim.length < 20) err(where, 'claim text is missing or too short to check');
        if (!['verified', 'paraphrase', 'inferred'].includes(claim.status)) err(where, `claim status "${claim.status}"`);
        if (!claim.sources?.length) err(where, 'claim has no sources');
        for (const s of claim.sources ?? []) {
          if (!s.label) err(where, 'a source has no label');
          if (!s.quote || s.quote.length < 12) { err(where, 'a source has no quote'); continue; }
          if (s.quote.length > 420) warn(where, 'long quote; keep the part that proves the line');
          quotes.push(plain(s.quote));
          if (s.repo) {
            if (!/^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/i.test(s.repo)) err(where, `repo must be owner/name@<40-hex commit> (${s.repo})`);
            if (!s.path) err(where, 'a repo source needs a path');
            else {
              const text = fileText(s.path);
              if (text === null) err(where, `no such file in the checkout: ${s.path}`);
              else if (!quoteFound(s.quote, text)) err(where, `quote isn't in ${s.path}: "${s.quote.slice(0, 80)}"`);
            }
          } else if (s.url) {
            if (!/^https:\/\/\S+$/.test(s.url)) err(where, `url must be https (${s.url})`);
            if (/arxiv\.org/.test(s.url) && paper && !quoteFound(s.quote, paper)) err(where, `quote isn't in the paper: "${s.quote.slice(0, 80)}"`);
          } else err(where, 'a source needs a url, or a repo and a path');
        }
      }

      // numbers
      const numbers = line.numbers ?? [];
      for (const x of numbers) {
        if (!hasPhrase(say, x.spoken ?? '')) err(where, `"numbers" lists "${x.spoken}", which this line doesn't say`);
        if (x.math) { if (x.math.length < 8) err(where, `show the arithmetic for "${x.spoken}"`); continue; }
        if (!x.value) err(where, `"${x.spoken}" needs the value as the source writes it`);
        else if (!quotes.some((q) => q.includes(plain(x.value)))) err(where, `${x.value} isn't in this line's quotes; quote the place it comes from`);
      }
      let rest = plain(say);
      for (const x of numbers) rest = rest.replace(plain(x.spoken ?? ''), ' ');
      const loose = rest.match(BIG_NUMBER_WORDS);
      if (loose) err(where, `says a number ("${loose[0]}") that isn't listed in "numbers"`);
      if (numbers.length > 2) err(where, `${numbers.length} numbers in one line; use at most 2`);
      if (numbers.length) counted++;
    });
    // Asking the book's question claims nothing, so that line needs no evidence.
    const claims = lines.filter((_, i) => !(plan.questionAt?.chapter === ci + 1 && plan.questionAt?.line === i)).length;
    if (claims && cited / claims < 0.75) err(at, `only ${cited} of ${claims} lines have evidence; at least three quarters should`);
    if (counted > Math.ceil(lines.length / 2)) err(at, `${counted} of ${lines.length} lines say a number; keep the ones that change what the viewer thinks, at most ${Math.ceil(lines.length / 2)} lines`);
    for (const [w, c] of firstWords) if (c > 3) warn(at, `${c} lines start with "${w}"`);
  });

  // --- words explained before they are used
  for (const t of plan.terms ?? []) {
    const where = `term "${t.term}"`;
    const def = heard.findIndex((h) => h.chapter === t.chapter && h.line === t.line);
    if (def < 0) { err(where, 'points at a line that does not exist'); continue; }
    if (!hasPhrase(heard[def].say, t.term)) err(where, `chapter ${t.chapter} line ${t.line} doesn't say it`);
    const early = heard.findIndex((h) => hasPhrase(h.say, t.term));
    if (early >= 0 && early < def) err(where, `is used in chapter ${heard[early].chapter} line ${heard[early].line}, before it is explained`);
    if (!t.plain || t.plain.length < 10) err(where, 'needs its plain meaning');
  }
  if ((plan.terms ?? []).length > 9) warn('terms', `${plan.terms.length} new words is a lot for five minutes`);

  // --- the thread through the book
  const point = (name) => {
    const p = plan[name];
    const ok = p && heard.some((h) => h.chapter === p.chapter && h.line === p.line);
    if (!ok) err(name, 'must point at a chapter and line');
    return ok ? p : null;
  };
  const asked = point('questionAt');
  const answered = point('answerAt');
  const limit = point('limitAt');
  if (asked && asked.chapter !== 1) err('questionAt', 'plant the question in chapter 1');
  if (answered && answered.chapter !== chapters.length) err('answerAt', 'answer it in the last chapter');
  if (limit && !chapters[limit.chapter - 1].lines[limit.line].claim) err('limitAt', 'the limitation needs evidence');

  // --- the written post
  const post = plan.post ?? {};
  if (!post.intro || post.intro.length < 200) err('post', 'intro is missing or too short');
  if ((post.sections ?? []).length !== chapters.length) err('post', `needs one section per chapter (${chapters.length})`);
  for (const [i, s] of (post.sections ?? []).entries()) {
    if (!s.heading || !s.before || !s.after) err(`post section ${i + 1}`, 'needs heading, before and after');
  }
  if (!post.closing || post.closing.length < 120) err('post', 'closing is missing or too short');

  return { errors, warnings, characters: heard.reduce((n, h) => n + h.say.length, 0), lines: heard.length };
}

function main() {
  const argv = process.argv.slice(2);
  const opt = (k) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : undefined);
  const file = opt('plan');
  if (!file) {
    console.error('usage: node generator/book-plan.mjs --plan <dir>/plan.json [--paper <dir>] [--json]');
    process.exit(2);
  }
  const dir = resolve(opt('paper') ?? dirname(file));
  let plan;
  try {
    plan = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    console.error(`ERROR: ${file} isn't valid JSON: ${e.message}`);
    process.exit(1);
  }
  const text = (name) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name), 'utf8') : '');
  const library = join(ROOT, 'public', 'generated', 'library.json');
  const result = checkPlan(plan, {
    paperText: `${text('paper.md')}\n${text('references.md')}`,
    repoDir: existsSync(join(dir, 'repo')) ? join(dir, 'repo') : null,
    books: argv.includes('--published') ? [] : JSON.parse(readFileSync(library, 'utf8')).books,
  });
  if (argv.includes('--json')) console.log(JSON.stringify(result, null, 1));
  else {
    result.warnings.forEach((w) => console.log(`warn: ${w}`));
    result.errors.forEach((e) => console.log(`ERROR: ${e}`));
    console.log(
      result.errors.length
        ? `${result.errors.length} thing(s) to fix`
        : `plan passes: ${result.lines} lines, ${result.characters} characters, about ${Math.round(result.characters / READ)} s`,
    );
  }
  process.exit(result.errors.length ? 1 : 0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

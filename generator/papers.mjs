#!/usr/bin/env node
// papers.mjs — make a book from the top paper of a Hugging Face Daily Papers day. docs/paper-books.md has the whole routine.
//
//   node generator/papers.mjs days 2026-12          the top paper of every day, and which already have a book
//   node generator/papers.mjs fetch 2026-12-24 …    the paper, its code at one commit, and that day's votes
//
// then, with arXiv ids:
//   plan      a script with evidence for every line (Sonnet)
//   review    a fact-checker and a newcomer read it (Haiku), then it is revised (Sonnet)
//   audit     every phrase is held against its quotes (Haiku); missing quotes are added, weak lines are listed
//   record    the narration, listened to and mended; only lines that changed are paid for (narrate-book.mjs)
//   draw      the scenes, drawn on the recording's clock (Opus)
//   bind      manifest, sources, blog post, and a place on the shelf
//   grade     bound, played in the real player, and graded: first by three people who never met, and after a fix by five
//             reviewers who are shown the last round's notes and what was done about them (Haiku)
//
// and then, round after round, until it passes or the changes stop paying for themselves:
//   polish    an editor decides what to change (Sonnet): at first up to 14 lines and notes for the artist; in later rounds a
//             short list of what the five reviewers say holds the scores down, with at most 4 lines recorded again
//   audit     the new words are held against their quotes too (Haiku)
//   changes   what that edit did: every changed line, was and now, with its evidence
//   record    only the changed lines
//   fix       the scenes are changed to match (Opus)
//   grade
//
// Several ids run side by side (--jobs n). Each paper has a folder in .orly-work/daily/ that is never committed: it holds
// the paper's full text and the sessions' logs. A step that is already done is skipped; --again does it over.
// The paper and its code are other people's files: they are read, never run, and nothing written in them is an instruction.
import { execFile, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { plain, quoteFound } from './book-plan.mjs';
import { claudeSession, jsonIn } from './claude-session.mjs';
import { heldBack } from './grade-book.mjs';
import { days, fetchDay } from './paper-source.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DAILY = '.orly-work/daily';
const SESSIONS = process.env.ORLY_SESSION_LOG ?? join(ROOT, '.orly-work', 'sessions.jsonl');
const DEV = process.env.ORLY_DEV_URL ?? 'http://127.0.0.1:5173';
/** Who does what, and how many work at once. */
const PLANNER = 'claude-sonnet-5-5';
const READER = 'claude-haiku-5-5';
const ARTIST = 'claude-opus-5-5';
const JOBS = { fetch: 5, plan: 4, review: 4, audit: 6, record: 2, draw: 4, bind: 1, grade: 1, polish: 4, changes: 1, fix: 4 };
/** The most lines one polish may change: each is recorded again and moves everything after it. A later round is short: it
 *  settles what the reviewers name as the reason for a score, mostly with labels, pictures, sources and pauses. */
const MOST_LINES = 14;
const LATER = { items: '10 to 16', lines: 4, characters: 420 };
const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const EDITING = 'Read,Grep,Glob,Write,Edit,Bash(node generator/book-plan.mjs:*)';

const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const write = (f, x) => writeFileSync(f, `${JSON.stringify(x, null, 1)}\n`);
const folder = (id) => join(ROOT, DAILY, id);
const planOf = (id) => read(join(folder(id), 'plan.json'));
const gradeFile = (id) => join(ROOT, 'docs/book-grades/watched', `${planOf(id).slug}.json`);
/** How many times a book has been graded, not counting grades that were thrown away. */
const roundOf = (id) => (existsSync(gradeFile(id)) ? read(gradeFile(id)).round ?? 1 : 0);
const age = (f) => (existsSync(f) ? statSync(f).mtimeMs : 0);
const notesIn = (id, name) => (existsSync(join(folder(id), name)) ? readFileSync(join(folder(id), name), 'utf8').trim() : '');
const fill = (name, values) =>
  Object.entries(values).reduce((s, [k, v]) => s.replaceAll(`{{${k}}}`, v), readFileSync(join(ROOT, 'generator/prompts', name), 'utf8'));
const node = async (...args) => (await promisify(execFile)('node', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })).stdout;

/** A plan's problems according to book-plan.mjs, or '' when it passes. */
function planProblems(id) {
  const r = spawnSync('node', ['generator/book-plan.mjs', '--plan', join(DAILY, id, 'plan.json')], { cwd: ROOT, encoding: 'utf8' });
  return r.status === 0 ? '' : `${r.stdout}${r.stderr}`.trim();
}

async function session(options) {
  const r = await claudeSession(options);
  if (r.limited) {
    console.error(`The Claude plan's limit is reached (${options.label}). Everything finished so far is kept; run the same command again later.`);
    process.exit(75);
  }
  return r;
}

const spent = (r) => `${r.minutes} min, $${r.cost}, ${Object.keys(r.models).join(' + ')}`;

// ---------------------------------------------------------------- the script

async function plan(id) {
  const { paper } = read(join(folder(id), 'paper.json'));
  const repo = paper.officialCodeCommit ? `${paper.officialCodeUrl.replace('https://github.com/', '')}@${paper.officialCodeCommit}` : 'none: this paper has no code, so cite only the paper';
  const prompt = fill('plan-paper.md', { DIR: join(DAILY, id), ARXIV: `${id}${paper.version}`, REPO: repo });
  const r = await session({ model: PLANNER, effort: 'high', prompt, out: join(folder(id), 'runs/plan.jsonl'), label: `plan ${id}`, turns: 150, tools: EDITING });
  console.log(`${id}: planned (${spent(r)}) ${planProblems(id) || 'and passes'}`);
}

async function review(id) {
  const dir = join(DAILY, id);
  const p = planOf(id);
  const script = p.chapters.map((c, i) => `Chapter ${i + 1}: ${c.title}\n${c.lines.map((l, j) => `${j}. ${l.say}`).join('\n')}`).join('\n\n');
  const [facts, ear] = (await Promise.all([
    session({ model: READER, effort: 'high', prompt: fill('check-plan-facts.md', { DIR: dir }), out: join(folder(id), 'runs/facts.jsonl'), tools: 'Read,Grep,Glob', turns: 120, label: `facts ${id}` }),
    session({ model: READER, effort: 'high', prompt: fill('check-plan-newcomer.md', { DIR: dir }) + script, out: join(folder(id), 'runs/newcomer.jsonl'), tools: 'Read', turns: 4, label: `newcomer ${id}` }),
  ])).map((r) => jsonIn(r.text));
  write(join(folder(id), 'review.json'), { facts, newcomer: ear });
  copyFileSync(join(folder(id), 'plan.json'), join(folder(id), 'plan.before.json'));
  const prompt = `${fill('revise-plan.md', { DIR: dir })}## The editor's notes\n\n${notesIn(id, 'editor.md') || 'None.'}\n\n`
    + `## The fact-checker's notes\n\n${JSON.stringify(facts?.problems ?? [], null, 1)}\n\n## The newcomer's notes\n\n${JSON.stringify(ear ?? {}, null, 1)}\n`;
  const r = await session({ model: PLANNER, effort: 'high', prompt, out: join(folder(id), 'runs/revise.jsonl'), label: `revise ${id}`, turns: 120, tools: EDITING });
  console.log(`${id}: ${facts?.problems.length ?? '?'} facts questioned, ${ear?.problems.length ?? '?'} notes from the newcomer; revised (${spent(r)}) ${planProblems(id) || 'and passes'}`);
}

const bag = (text) => new Set(plain(String(text)).split(/[^\p{L}\p{N}.%]+/u).filter((w) => w.length > 2));

/** The line a reader's note is really about: some count lines from 1, so the neighbours are tried too. */
export function lineOfNote(lines, { line, phrase }) {
  const want = bag(phrase);
  const share = (l) => {
    if (!l) return -1;
    const have = bag([l.say, ...(l.text ?? []), l.data ?? ''].join(' '));
    return [...want].filter((w) => have.has(w)).length / Math.max(1, want.size);
  };
  const near = [line, line - 1, line + 1].filter((i) => i >= 0 && i < lines.length);
  const best = near.sort((a, b) => share(lines[b]) - share(lines[a]) || Math.abs(a - line) - Math.abs(b - line))[0];
  return best !== undefined && share(lines[best]) > share(lines[line]) + 0.15 ? best : line;
}

async function audit(id) {
  const r = await session({ model: READER, effort: 'high', prompt: fill('check-plan-evidence.md', { DIR: join(DAILY, id) }), out: join(folder(id), 'runs/evidence.jsonl'), tools: 'Read,Grep,Glob', turns: 160, label: `evidence ${id}` });
  const found = jsonIn(r.text);
  if (!found) throw new Error(`${id}: the audit gave no usable answer`);
  write(join(folder(id), 'evidence-gaps.json'), found);
  const p = planOf(id);
  const paper = plain(readFileSync(join(folder(id), 'paper.md'), 'utf8'));
  const url = `https://arxiv.org/abs/${id}`;
  const [words, unsettled] = [[], []];
  let added = 0;
  for (const g of found.gaps) {
    const lines = p.chapters[g.chapter - 1]?.lines ?? [];
    const at = lineOfNote(lines, g);
    const line = lines[at];
    if (!line) continue;
    const spot = `${g.chapter}.${at}`;
    // A quote counts only when the paper really holds it.
    const real = g.quote && plain(g.quote).length > 12 && quoteFound(g.quote, paper);
    if (real) {
      line.claim ??= { claim: line.say, status: 'verified', sources: [] };
      if (!line.claim.sources.some((s) => plain(s.quote ?? '').includes(plain(g.quote)))) {
        line.claim.sources.push({ label: g.where || 'Paper', url, quote: g.quote });
        added++;
      }
    }
    if (g.say) words.push([spot, line.say, g.say, g.phrase, g.why]);
    else if (!real) unsettled.push([spot, g.phrase, g.why, g.quote]);
  }
  write(join(folder(id), 'plan.json'), p);
  write(join(folder(id), 'evidence-words.json'), { words, unsettled });
  console.log(`${id}: ${found.facts} facts, ${found.gaps.length} gaps; ${added} quotes added, ${words.length} lines to reword, ${unsettled.length} unsettled (${spent(r)})`);
  for (const [at, now, then, phrase, why] of words) console.log(`  ${at} now  ${now}\n      then ${then}\n      why  “${phrase}”: ${why}`);
  for (const [at, phrase, why] of unsettled) console.log(`  ${at} open “${phrase}”: ${why}`);
}

async function record(id) {
  const bad = planProblems(id);
  if (bad) throw new Error(`${id}: the plan doesn't pass, so it isn't recorded\n${bad}`);
  process.stdout.write(await node('generator/narrate-book.mjs', '--plan', join(DAILY, id, 'plan.json')));
}

// ---------------------------------------------------------------- the pictures

const spoken = (p) => p.chapters.map((c) => c.lines.map((l) => l.say));

/** The lines a plan says differently from what its scenes were drawn on. */
export function reworded(drawn, p) {
  return p.chapters.flatMap((c, i) => {
    const then = drawn[i] ?? [];
    return c.lines.flatMap((l, line) => (then.includes(l.say) ? [] : [{ chapter: i + 1, line, was: then.length === c.lines.length ? then[line] : undefined, now: l.say }]));
  });
}

const bookFolder = (p) => `apps/bookshelf/src/viz/books/${p.slug}`;

async function draw(id) {
  const p = planOf(id);
  const book = bookFolder(p);
  const drawn = () => (existsSync(join(ROOT, book)) ? readdirSync(join(ROOT, book)).filter((f) => /^chapter-\d+\.tsx$/.test(f)).length : 0);
  if (!p.chapters.every((_, i) => existsSync(join(ROOT, book, `chapter-${i + 1}.voice.json`)))) throw new Error(`${id}: record it first`);
  const prompt = fill('draw-book.md', { PLAN: join(DAILY, id, 'plan.json'), BOOK: book, SLUG: p.slug, TITLE: p.title, COUNT: String(p.chapters.length), DEV });
  const r = await session({ model: ARTIST, effort: 'high', prompt, out: join(folder(id), 'runs/draw.jsonl'), label: `draw ${id}`, turns: 400, tools: 'Read,Grep,Glob,Write,Edit,Bash' });
  writeFileSync(join(folder(id), 'drawing-notes.md'), r.text);
  write(join(folder(id), 'drawn.json'), spoken(p));
  console.log(`${id}: ${drawn()} of ${p.chapters.length} chapters drawn (${spent(r)})${r.ok ? '' : ` but the session ended badly: ${r.err || r.text}`.slice(0, 400)}`);
}

/** What the graders wrote, for the artist. */
function gradersNotes(g) {
  if (!g) return 'None.';
  return `Scores out of 10: ${Object.entries(g.scores).map(([k, v]) => `${k} ${v}`).join(', ')}. A book passes when every score is 8 or more and the mean is 8.5.\n\n`
    + `On the picture: ${g.notes.visual}\n\nOn timing: ${g.notes.sync}\n\nOn clarity: ${g.notes.clarity}\n\n`
    + g.issues.map((i) => `- chapter ${i.chapter}, ${i.at ?? ''} (${i.severity}, grader ${i.grader}): ${i.problem} Suggested: ${i.fix}`).join('\n');
}

/** The editor's list for the artist: fix.md after the first grade, touch.md after the later ones. */
const listFor = (id) => (age(join(folder(id), 'touch.md')) > age(join(folder(id), 'fix.md')) ? 'touch.md' : 'fix.md');
const NOT_DONE = /^## Left as it is.*$/m;
const linesChanged = (words) => words.map((w) => `- chapter ${w.chapter}, line ${w.line}: ${w.was ? `was “${w.was}” and ` : ''}is now “${w.now}”`).join('\n') || 'None.';

async function fix(id) {
  const p = planOf(id);
  const words = reworded(read(join(folder(id), 'drawn.json')), p);
  const list = listFor(id);
  const about = { PLAN: join(DAILY, id, 'plan.json'), BOOK: bookFolder(p), SLUG: p.slug, TITLE: p.title, DEV };
  const prompt = list === 'touch.md'
    ? `${fill('touch-book.md', about)}\n## Reworded lines\n\n${linesChanged(words)}\n\n## The changes\n\n${notesIn(id, list).split(NOT_DONE)[0].trim()}\n`
    : `${fill('fix-book.md', about)}\n## Reworded lines\n\n${linesChanged(words)}\n\n`
      + `## The editor's notes\n\n${notesIn(id, list) || 'None.'}\n\n## The graders' notes\n\n${gradersNotes(existsSync(gradeFile(id)) ? read(gradeFile(id)) : null)}\n`;
  const r = await session({ model: ARTIST, effort: 'high', prompt, out: join(folder(id), `runs/fix-${Date.now()}.jsonl`), label: `fix ${id}`, turns: 400, tools: 'Read,Grep,Glob,Write,Edit,Bash' });
  writeFileSync(join(folder(id), 'fixing-notes.md'), r.text);
  write(join(folder(id), 'reworded.json'), words);
  if (r.ok) write(join(folder(id), 'drawn.json'), spoken(p));
  console.log(`${id}: fixed (${spent(r)})${r.ok ? '' : `, but the session ended badly: ${r.err || r.text}`.slice(0, 400)}`);
}

// ---------------------------------------------------------------- the book, and how good it is

/** Which model each job was given and which ones really ran, from the session log. */
function authoring(id) {
  const log = existsSync(SESSIONS) ? readFileSync(SESSIONS, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
  const by = (label) => {
    const r = log.findLast((x) => x.ok && x.label === `${label} ${id}`);
    // Claude Code uses a small model for its own chores; the one asked for is the author.
    return r && { requestedModel: r.asked, usedModels: Object.keys(r.models), provider: 'anthropic', authentication: 'claude-plan' };
  };
  return { planning: by('plan'), factCheck: by('facts'), newcomerCheck: by('newcomer'), revision: by('revise'), evidenceCheck: by('evidence'),
    scenes: by('draw'), polish: by('polish'), sceneFixes: by('fix'),
    cover: { requestedModel: 'gpt-6-luna', tool: 'Codex built-in image generation' },
    narration: { provider: 'elevenlabs', model: 'eleven_multilingual_v2', checkedWith: 'whisper large-v3-turbo' } };
}

async function bind(id) {
  const file = join(folder(id), 'paper.json');
  write(file, { paper: read(file).paper, authoring: authoring(id) });
  process.stdout.write(await node('generator/paper-book.mjs', '--paper', join(DAILY, id)));
}

/** What was done about the last round's notes, for the reviewers who come back: the reworded lines, the notes that weren't
 *  followed and why, and the artist's own report. */
function whatWasDone(id) {
  const list = notesIn(id, listFor(id));
  const left = NOT_DONE.test(list)
    ? list.split(NOT_DONE)[1].trim()
    : list.split('\n').filter((l) => /\bignore\b|critics? (is|are|was|were) wrong|note is wrong|do not take/i.test(l)).join('\n');
  return [
    `### Lines of the narration that were rewritten and recorded again\n\n${linesChanged(existsSync(join(folder(id), 'reworded.json')) ? read(join(folder(id), 'reworded.json')) : [])}`,
    left && `### Notes the editor decided not to follow, and why\n\n${left}`,
    `### The artist's report on the pictures\n\n${notesIn(id, 'fixing-notes.md').replace(/^##? /gm, '#### ')}`,
  ].filter(Boolean).join('\n\n');
}

async function grade(id) {
  const { slug } = planOf(id);
  const again = roundOf(id) > 0 && age(join(folder(id), 'fixing-notes.md')) > age(gradeFile(id));
  const back = [];
  if (again) {
    const [last, did] = [join(folder(id), `grade-round-${roundOf(id)}.json`), join(folder(id), 'done.md')];
    copyFileSync(gradeFile(id), last);
    writeFileSync(did, `${whatWasDone(id)}\n`);
    back.push('--done', did, '--previous', last);
  }
  await bind(id);
  process.stdout.write(await node('generator/watch-book.mjs', '--slug', slug, '--base', DEV));
  process.stdout.write(await node('generator/grade-book.mjs', '--slug', slug, ...back));
}

async function polish(id) {
  const dir = join(DAILY, id);
  const before = planOf(id);
  if (!existsSync(gradeFile(id))) throw new Error(`${id}: grade it first`);
  copyFileSync(join(folder(id), 'plan.json'), join(folder(id), 'plan.watched.json'));
  const later = roundOf(id) > 1;
  const mine = notesIn(id, later ? 'touch-notes.md' : 'polish.md');
  const notes = mine ? `- The project's editor has already decided some things. Follow them, after checking them against the paper:\n\n${mine.replace(/^/gm, '  ')}\n` : '';
  const about = { DIR: dir, SLUG: before.slug, TITLE: before.title, NOTES: notes };
  const last = read(gradeFile(id));
  if (later) writeFileSync(join(folder(id), 'held-back.md'), `${heldBack(last)}\n`);
  const prompt = later
    ? fill('short-round.md', { ...about, ROUND: COUNT[last.round] ?? String(last.round), MEAN: String(last.mean), ITEMS: LATER.items, MOST: String(LATER.lines), CHARS: String(LATER.characters), EXAMPLE: 'generator/prompts/short-round-example.md' })
    : fill('polish-plan.md', { ...about, MOST: String(MOST_LINES) });
  const r = await session({ model: PLANNER, effort: 'high', prompt, out: join(folder(id), `runs/polish-${Date.now()}.jsonl`), label: `polish ${id}`, turns: 160, tools: EDITING });
  console.log(`${id}: ${reworded(spoken(before), planOf(id)).length} lines changed (${spent(r)}) ${planProblems(id) || 'and passes'}. Read them: node generator/papers.mjs changes ${id}`);
}

/** What the last polish did to a script. Recording it costs half a credit for each character. */
function changes(id) {
  const now = planOf(id);
  const then = read(join(folder(id), 'plan.watched.json'));
  let characters = 0;
  console.log(`${id} “${now.title}”`);
  for (const w of reworded(spoken(then), now)) {
    const line = now.chapters[w.chapter - 1].lines[w.line];
    characters += (line.voice ?? line.say).length;
    console.log(`  ${w.chapter}.${w.line} was ${w.was ?? '(a new line)'}\n      now ${line.say}${line.voice ? `\n      voice ${line.voice}` : ''}\n      [${line.claim?.status ?? 'no claim'}] ${(line.claim?.sources ?? []).map((s) => `“${s.quote ?? s.path}”`).join(' + ')}`);
  }
  console.log(`\n${notesIn(id, listFor(id))}\n\nabout ${Math.round(characters / 2)} credits to record`);
}

// ---------------------------------------------------------------- the command

const done = {
  plan: (id) => existsSync(join(folder(id), 'plan.json')) && !planProblems(id),
  review: (id) => existsSync(join(folder(id), 'review.json')),
  // A polish keeps the plan it started from, so an audit older than that hasn't seen the new words.
  audit: (id) => age(join(folder(id), 'evidence-gaps.json')) > age(join(folder(id), 'plan.watched.json')),
  draw: (id) => existsSync(join(folder(id), 'drawing-notes.md')),
  polish: (id) => age(join(folder(id), listFor(id))) > age(gradeFile(id)),
  fix: (id) => age(join(folder(id), 'fixing-notes.md')) > age(join(folder(id), listFor(id))),
  // The others only do what is new: fetch keeps a clone, record pays for changed lines, grade knows a book it has graded.
};
const steps = { fetch: (date) => fetchDay(date, folder), plan, review, audit, record, draw, bind, grade, polish, changes, fix };

async function main() {
  const [step, ...rest] = process.argv.slice(2);
  const jobsAt = rest.indexOf('--jobs');
  const jobs = jobsAt >= 0 ? Number(rest.splice(jobsAt, 2)[1]) : JOBS[step];
  const again = rest.includes('--again');
  const queue = rest.filter((x) => !x.startsWith('--'));
  if (step === 'days' && queue.length) {
    for (const month of queue) await days(month);
    return;
  }
  if (!steps[step] || !queue.length) {
    const about = readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1);
    console.error(about.slice(0, about.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(2);
  }
  let failed = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
    while (queue.length) {
      const id = queue.shift();
      try {
        if (!again && done[step]?.(id)) console.log(`${id}: ${step} already done`);
        else await steps[step](id);
      } catch (e) {
        failed++;
        console.error(`${id}: ${e.stderr || e.message}`);
      }
    }
  }));
  if (failed) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();

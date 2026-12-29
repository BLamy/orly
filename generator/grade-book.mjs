#!/usr/bin/env node
// grade-book.mjs — grade a book that has been watched, on the rubric of docs/book-quality.md §4.
//
//   node generator/grade-book.mjs --slug <slug> [--graders 3] [--again "why"]        the first round: graders who have never seen it
//   node generator/grade-book.mjs --slug <slug> --done <what-was-done.md>            a later round: reviewers who come back
//   node generator/grade-book.mjs --publish --date 2026-12-28 --note "…"             put every grade into a run for the Grades tab
//
// Needs the evidence generator/watch-book.mjs wrote (.orly-work/watched/<slug>/): what a viewer saw and heard in the real
// player.
//
// The first round is three separate sessions that know nothing about each other, who made the book, or what was hoped
// for. A dimension's score is the median. An issue counts as critical when at least two graders call something in that
// chapter critical.
//
// Every later round works the way the shelf's films are reviewed (.claude/workflows/film-review.js), because the bar is
// theirs: five reviewers, each with a field of their own, see the notes of the round before and what was done about each
// one, check on the pages whether it is really fixed, and score all eight dimensions again. A dimension's score is the
// mean, with the reviewer whose field it is counting double. Rubric, evidence and bar are the same in every round.
//
// Graders who have never seen it can also judge a book that has been through rounds, for a score to set beside the first
// one. That is one more round, and the earlier ones are kept.
//
// Grades are kept in docs/book-grades/watched/<slug>.json with a fingerprint of what was graded (the narration, scenes
// and recordings). A book whose fingerprint hasn't changed is not graded again: asking until the answer is better isn't
// grading. --again overrides that when the last grade broke, or when every book of a set gets the same kind of grade; the
// reason is recorded.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { claudeSession, jsonIn } from './claude-session.mjs';
import { CALM, syllables } from './narrate-book.mjs';
import { spellNumbers } from './numbers.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MODEL = 'claude-haiku-5-5';
const GRADES = join(ROOT, 'docs', 'book-grades', 'watched');
export const DIMS = ['accuracy', 'depth', 'clarity', 'story', 'visual', 'sync', 'sound', 'curiosity'];
/** The five fields of the film review, and the dimensions each one owns. */
export const FIELDS = [
  { id: 'accuracy', owns: ['accuracy'], field: 'ACCURACY. Check every spoken and every drawn claim, number, name and comparison against the quote it rests on. Say when a line goes further than its source, and when a limit the source names is missing.' },
  { id: 'teacher', owns: ['clarity', 'depth'], field: 'CLARITY AND DEPTH. Would a curious fifteen-year-old follow every step, and would an expert respect it? Are the terms explained before they are used, and is the mechanism shown working rather than only named?' },
  { id: 'story', owns: ['story', 'curiosity'], field: 'STORY AND CURIOSITY. The question at the start, what is at stake, how one chapter leads to the next, the answer, the last line. Is there a picture or an idea you would still remember next week?' },
  { id: 'picture', owns: ['visual', 'sync'], field: 'PICTURE AND MOTION. Composition, legibility, whether the picture carries the idea by itself, whether things move and appear on the words that name them, and what the last frame leaves you with.' },
  { id: 'sound', owns: ['sound'], field: 'SOUND. Pace, pauses, evenness and loudness as measured, the slips that were heard, names and numbers written for the ear, and sentences a voice can say in one breath.' },
];
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const critical = (issues) => issues.filter((i) => i.severity === 'critical').length;
const newcomers = (n) => `${n} graders who had never seen it`;
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const round2 = (x) => Math.round(x * 100) / 100;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/** What the grade is about: every caption, cue, scene file and recording. A change to any of them earns a new grade. */
export function fingerprint(slug) {
  const dir = join(ROOT, 'public', 'generated', slug);
  const manifest = read(join(dir, 'manifest.json'));
  const hash = createHash('sha256');
  for (const c of manifest.chapters) {
    hash.update(JSON.stringify([c.number, c.title, c.cues, c.duration]));
    if (c.audio) hash.update(readFileSync(join(dir, c.audio)));
    const scene = join(ROOT, 'apps/bookshelf/src/viz', `${c.scene}.tsx`);
    if (existsSync(scene)) hash.update(readFileSync(scene));
    const cast = join(dirname(scene), 'cast.tsx');
    if (existsSync(cast)) hash.update(readFileSync(cast));
  }
  const sources = join(dir, 'sources.json');
  if (existsSync(sources)) hash.update(readFileSync(sources));
  return hash.digest('hex').slice(0, 16);
}

/**
 * How fast each line is read, measured between its first and last word. Without this, reviewers guess it from the captions.
 * A line of short words runs up more words a minute at the same calm voice, so the quick ones are given in syllables too.
 */
export function readingSpeed(lines) {
  const middle = (all) => all[Math.floor(all.length / 2)];
  const at = lines.filter((l) => l.spokenFor > 1).map((l) => {
    const words = spellNumbers(l.text).split(/\s+/).filter(Boolean);
    return { i: l.i, wpm: Math.round((words.length / l.spokenFor) * 60), beats: words.reduce((n, w) => n + syllables(w), 0) / l.spokenFor };
  }).sort((a, b) => a.wpm - b.wpm);
  if (!at.length) return '';
  const fast = at.filter((l) => l.wpm > 195).reverse().slice(0, 4);
  const usual = middle(at.map((l) => l.beats).sort((a, b) => a - b));
  const slowed = at.filter((l) => Math.abs(l.wpm - CALM.words) <= 1).length;
  return `Line by line, timed on the finished recording from a line's first word to its last, the voice reads at ${at[0].wpm} to ${at.at(-1).wpm} words a minute, usually ${middle(at).wpm}${slowed > 2 ? ` (in ${slowed} lines it had hurried, so the sound itself was slowed to ${CALM.words} before it was timed: that figure repeats because it is what a listener hears, not because the measure stops there)` : ''}`
    + `${fast.length ? `; the most words a minute: ${fast.map((l) => `line ${l.i} at ${l.wpm} (${l.beats.toFixed(1)} syllables a second${l.beats <= usual * 1.08 ? ': its words are short, it is not said faster than the rest' : ''})`).join(', ')}; the chapter's lines usually run at ${usual.toFixed(1)} syllables a second` : ''}.`;
}

/** Where the voice was given a name in another spelling than the caption's: [caption, voice]. Spelled-out numbers aren't news. */
export function respelled(say, voice) {
  const a = say.split(/\s+/);
  const b = voice.split(/\s+/);
  const common = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
  const out = [];
  let [i, j, x, y] = [0, 0, [], []];
  const close = () => {
    if (x.length && y.length && !/\d/.test(x.join(' '))) out.push([x, y].map((words) => words.join(' ').replace(/[.,;:?!]+$/, '')));
    [x, y] = [[], []];
  };
  while (i < a.length || j < b.length) {
    if (i < a.length && a[i] === b[j]) { close(); i++; j++; }
    else if (j < b.length && (i === a.length || common[i][j + 1] >= common[i + 1][j])) y.push(b[j++]);
    else x.push(a[i++]);
  }
  close();
  return out;
}

/** The names spelled for the voice in each chapter, from the plan the book was recorded from, while that is still in the work folder. */
function spelledForTheVoice(slug) {
  const papers = join(ROOT, '.orly-work', 'daily');
  const plans = existsSync(papers) ? readdirSync(papers).map((id) => join(papers, id, 'plan.json')).filter(existsSync) : [];
  const plan = plans.map(read).find((p) => p.slug === slug);
  return (n) => [...new Map((plan?.chapters[n - 1]?.lines ?? []).flatMap((l) => (l.voice ? respelled(l.say, l.voice) : []))).entries()];
}

/** Everything a grader is told, as text. The pictures are read from disk. */
export function evidenceText(slug, evidence, sources) {
  const cited = new Map((sources?.chapters ?? []).map((c) => [c.number, c.claims]));
  const none = new Map((sources?.chapters ?? []).map((c) => [c.number, c.none]));
  const spelled = spelledForTheVoice(slug);
  const parts = [`## The book\n\n“${evidence.title}”, ${evidence.chapters.length} chapters, ${clock(evidence.chapters.reduce((n, c) => n + c.duration, 0))} long. The player adds no music and no effects to a book: the voice is all there is to hear.`];
  if (!sources) parts.push('This book has no sources file: nothing it says is traced to a source.');
  const around = evidence.chapters.find((c) => c.around)?.around;
  if (around) {
    parts.push(`Under the video, while it plays, a viewer finds ${[around.articleWords ? `an article about it (${around.articleWords} words)` : 'no article',
      around.sources ? `the list of sources (${around.sources}), opened at the chapter that is playing` : 'no list of sources'].join(' and ')}.`
      + (around.links.length ? ` The links go to ${around.links.join(', ')}.` : ' There are no links.'));
  }
  for (const c of evidence.chapters) {
    const a = c.audio;
    const m = c.measured;
    const claims = cited.get(c.number) ?? [];
    parts.push([
      `## Chapter ${c.number}: ${c.title} (${clock(c.duration)})`,
      `Pages to read, in order:\n${c.pages.map((p) => `- ${relative(ROOT, resolve(ROOT, p))}`).join('\n')}`,
      c.seconds?.length ? `The same chapter in small pictures, one for every second, to see what moves between those frames:\n${c.seconds.map((p) => `- ${relative(ROOT, resolve(ROOT, p))}`).join('\n')}` : '',
      `Narration:\n${c.lines.map((l) => `${l.i}. [${clock(l.at)}] ${l.text}${l.moves === false ? '  (nothing on the stage changed during this line)' : ''}`).join('\n')}`,
      `Measured on the stage: at most ${m.mostWordsAtOnce} words at once, usually ${m.medianWords}; still for ${Math.round(m.stillShare * 100)}% of the chapter.`
        + `${m.landing?.compared ? ` Of the labels that show a word or number the narrator says, ${m.landing.compared} could be timed: they appear ${m.landing.median} s after the word (median).${m.landing.off.length ? ` Early or late: ${m.landing.off.map((l) => `“${l.text}” ${l.after > 0 ? `${l.after} s after` : `${-l.after} s before`} the word, at ${clock(l.at)}`).join('; ')}.` : ' None is late, and no number comes early.'}${m.landing.early?.length ? ` Names that stand beside their object before they are said: ${m.landing.early.map((l) => `“${l.text}” at ${clock(l.at)}, ${-l.after} s before`).join('; ')}.` : ''}` : ''}`
        + `${m.still.length ? `\n${m.still.slice(0, 8).map((s) => `- ${s}`).join('\n')}` : ''}${m.problems.length ? `\n${m.problems.slice(0, 20).map((p) => `- ${p}`).join('\n')}` : '\n- no small, cut-off, overlapping or leftover text found'}`,
      m.labels?.length ? `Text on the stage, and when:\n${m.labels.slice(0, 70).map(([text, from, to]) => `- “${text}” ${clock(from)} to ${clock(to)}`).join('\n')}` : 'No text on the stage.',
      c.live ? `Played live for two seconds: the picture was never more than ${c.live.worstLagMs} ms away from the sound.` : '',
      a
        ? `The recording: ${a.wordsPerMinute} words a minute over the whole chapter, its pauses included, which is how the rubric's band is counted; ${a.loudness} LUFS (peak ${a.peak} dB); longest pause ${a.longestPause} s. ${readingSpeed(c.lines)} `
          + (a.transcribed
            ? `${a.slips.length ? `Slips: ${a.slips.map((d) => `line ${d.line}: ${d.script ? `“${d.script}” came out as “${d.heard}”` : `an extra “${d.heard}”`}`).join('; ')}.` : 'Every word was heard as written, no slips.'}`
            : 'It could not be transcribed.')
          + (spelled(c.number).length ? ` Names were respelled for the voice, which you can't see in the caption or the transcript: ${spelled(c.number).map(([caption, voice]) => `“${caption}” was given to it as “${voice}”`).join('; ')}.` : '')
        : 'This chapter has no recording: it is silent.',
      claims.length
        ? `Sources:\n${claims.map((k) => `- line ${k.caption} (${k.status ?? 'verified'}): ${k.claim}\n${k.sources.map((s) => `    ${s.label}${s.path ? ` ${s.repo} ${s.path}${s.lines ? `:${s.lines}` : ''}` : s.url ? ` ${s.url}` : ''}${s.quote ? `: “${s.quote}”` : ''}`).join('\n')}`).join('\n')}`
        : `Sources: none for this chapter.${none.get(c.number) ? ` The page says so: “${none.get(c.number)}”` : ''}`,
      c.errors.length ? `Errors in the page: ${c.errors.join('; ')}` : '',
    ].filter(Boolean).join('\n\n'));
  }
  return parts.join('\n\n');
}

const valid = (g) => g && g.scores && DIMS.every((d) => typeof g.scores[d] === 'number' && g.scores[d] >= 1 && g.scores[d] <= 10) && Array.isArray(g.issues);

/** One grade from several graders. */
export function combine(grades) {
  const scores = Object.fromEntries(DIMS.map((d) => [d, median(grades.map((g) => g.scores[d]))]));
  const mean = round2(DIMS.reduce((n, d) => n + scores[d], 0) / DIMS.length);
  // For each dimension keep the note of the grader whose score is closest to the median.
  const notes = Object.fromEntries(DIMS.map((d) => [d, [...grades].sort((a, b) => Math.abs(a.scores[d] - scores[d]) - Math.abs(b.scores[d] - scores[d]))[0].notes?.[d] ?? '']));
  const agreed = (chapter) => grades.filter((g) => g.issues.some((i) => i.severity === 'critical' && i.chapter === chapter)).length >= Math.min(2, grades.length);
  const issues = grades
    .flatMap((g, k) => g.issues.map((i) => ({ ...i, grader: k + 1, severity: i.severity === 'critical' && !agreed(i.chapter) ? 'major' : i.severity })))
    .sort((a, b) => ['critical', 'major', 'minor'].indexOf(a.severity) - ['critical', 'major', 'minor'].indexOf(b.severity) || (a.chapter ?? 0) - (b.chapter ?? 0));
  const pass = DIMS.every((d) => scores[d] >= 8) && mean >= 8.5 && !issues.some((i) => i.severity === 'critical');
  const middle = [...grades].sort((a, b) => Math.abs(DIMS.reduce((n, d) => n + a.scores[d], 0) / 8 - mean) - Math.abs(DIMS.reduce((n, d) => n + b.scores[d], 0) / 8 - mean))[0];
  return { scores, mean, pass, notes, issues, bestMoment: middle.bestMoment, confidence: middle.confidence };
}

/** One grade from the five reviewers of a later round: the film rule. */
export function combineFields(cards) {
  const weight = (c, d) => (c.owns.includes(d) ? 2 : 1);
  const scores = Object.fromEntries(DIMS.map((d) => [d, round2(cards.reduce((n, c) => n + c.scores[d] * weight(c, d), 0) / cards.reduce((n, c) => n + weight(c, d), 0))]));
  const mean = round2(DIMS.reduce((n, d) => n + scores[d], 0) / DIMS.length);
  const notes = Object.fromEntries(DIMS.map((d) => [d, cards.find((c) => c.owns.includes(d))?.notes?.[d] ?? '']));
  const agreed = (chapter) => cards.filter((c) => c.issues.some((i) => i.severity === 'critical' && i.chapter === chapter)).length >= Math.min(2, cards.length);
  const order = ['critical', 'major', 'minor'];
  const issues = cards
    .flatMap((c) => c.issues.map((i) => ({ ...i, reviewer: c.id, severity: i.severity === 'critical' && !agreed(i.chapter) ? 'major' : i.severity })))
    .sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity) || (a.chapter ?? 0) - (b.chapter ?? 0));
  const pass = DIMS.every((d) => scores[d] >= 8) && mean >= 8.5 && !issues.some((i) => i.severity === 'critical');
  const teller = cards.find((c) => c.id === 'story') ?? cards[0];
  return { scores, mean, pass, notes, issues, bestMoment: teller.bestMoment, confidence: teller.confidence };
}

/** What every reviewer wrote down for every score, lowest first: the reading matter for whoever plans the next round. */
export function heldBack(g) {
  const who = Object.keys(g.reasons ?? {});
  const name = (w, d) => (FIELDS.some((f) => f.id === w) ? `the ${w} reviewer${FIELDS.find((f) => f.id === w).owns.includes(d) ? ' (their field)' : ''}` : `grader ${Number(w) + 1}`);
  return [`# What holds the scores down (round ${g.round ?? 1}, mean ${g.mean})`,
    ...DIMS.map((d) => `## ${d}: ${g.scores[d]}\n\n${[...who].sort((a, b) => g.each[a][d] - g.each[b][d]).map((w) => `- **${name(w, d)}, ${g.each[w][d]}:** ${g.reasons[w]?.[d] ?? ''}`).join('\n')}`)].join('\n\n');
}

const numbered = (issues) => issues.map((i, k) => `${k + 1}. chapter ${i.chapter}${i.at ? `, ${i.at}` : ''} (${i.severity}): ${i.problem}${i.fix ? ` Suggested: ${i.fix}` : ''}`).join('\n');

/** A later round: the same evidence and rubric, for reviewers who know the last round's notes and what was done about them. */
async function reviewAgain(slug, doneFile, previousFile) {
  const watched = join(ROOT, '.orly-work', 'watched', slug);
  const evidence = read(join(watched, 'evidence.json'));
  const print = fingerprint(slug);
  const file = join(GRADES, `${slug}.json`);
  const before = read(previousFile ?? file);
  if (evidence.fingerprint && evidence.fingerprint !== print) throw new Error(`${slug} changed after it was watched: run watch-book.mjs again`);
  if (before.fingerprint === print) throw new Error(`${slug} hasn't changed since round ${before.round ?? 1}: a new round needs a changed book`);
  const sourcesFile = join(ROOT, 'public', 'generated', slug, 'sources.json');
  const round = (before.round ?? 1) + 1;
  const book = `\n# This book\n\n${evidenceText(slug, evidence, existsSync(sourcesFile) ? read(sourcesFile) : null)}\n`;
  const last = `## The last round's scores\n\n${DIMS.map((d) => `- ${d} ${before.scores[d]}: ${before.notes[d]}`).join('\n')}\n\n## The last round's notes\n\n${numbered(before.issues)}\n\n## What was done about them\n\n${readFileSync(doneFile, 'utf8').trim()}\n`;
  const one = async (f) => {
    const prompt = `${readFileSync(join(ROOT, 'generator/prompts/grade-book.md'), 'utf8')}\n${readFileSync(join(ROOT, 'generator/prompts/review-again.md'), 'utf8').replaceAll('{{ROUND}}', String(round)).replaceAll('{{FIELD}}', f.field).replaceAll('{{OWNS}}', f.owns.join(' and '))}\n${last}${book}`;
    for (let attempt = 1; attempt <= 2; attempt++) {
      const r = await claudeSession({ model: MODEL, effort: 'high', prompt, out: join(watched, `round-${round}-${f.id}.jsonl`), tools: 'Read', turns: 60, label: `review ${slug} ${f.id}` });
      if (r.limited) throw Object.assign(new Error('plan limit reached'), { limited: true });
      const g = jsonIn(r.text);
      if (valid(g)) return { ...g, id: f.id, owns: f.owns, models: Object.keys(r.models) };
    }
    throw new Error(`${slug}: the ${f.id} reviewer gave no usable answer`);
  };
  const cards = await Promise.all(FIELDS.map(one));
  const checked = cards.flatMap((c) => (c.checked ?? []).map((k) => ({ ...k, reviewer: c.id })));
  const now = combineFields(cards);
  const out = {
    slug,
    title: evidence.title,
    gradedAt: new Date().toISOString().slice(0, 10),
    fingerprint: print,
    watchedAt: evidence.watchedAt,
    model: MODEL,
    round,
    reviewers: FIELDS.map((f) => f.id),
    ...now,
    each: Object.fromEntries(cards.map((c) => [c.id, c.scores])),
    reasons: Object.fromEntries(cards.map((c) => [c.id, c.notes])),
    checked,
    rounds: [...roundsOf(before), { round, mean: now.mean, scores: now.scores, critical: critical(now.issues), by: 'five returning reviewers, one for each field' }],
  };
  mkdirSync(GRADES, { recursive: true });
  writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
  const low = DIMS.filter((d) => out.scores[d] < 8);
  const open = checked.filter((k) => /not fixed|partly/.test(k.now ?? '')).length;
  console.log(`${slug}: round ${round} ${out.pass ? 'PASSES' : 'does not pass'}, mean ${out.mean} (was ${before.mean}) | ${DIMS.map((d) => `${d} ${out.scores[d]}`).join(', ')}${low.length ? ` | below 8: ${low.join(', ')}` : ''} | ${critical(out.issues)} critical, ${out.issues.filter((i) => i.severity === 'major').length} major; ${open} of ${checked.length} old notes called open`);
  return out;
}

/** Every grade a book has had, oldest first. The very first one was kept without a list. */
export function roundsOf(g) {
  if (!g) return [];
  return g.rounds ?? [{ round: g.round ?? 1, mean: g.mean, scores: g.scores, critical: critical(g.issues), by: newcomers(g.graders ?? 3) }];
}

/** Who gave a grade, in the words the Grades tab shows. */
export function gradedBy(g) {
  if (g.reviewers) return `round ${g.round}: five returning ${g.model} reviewers, one for each field, ${g.gradedAt}`;
  const after = roundsOf(g).length - 1;
  return `median of ${g.graders} independent ${g.model} graders${after > 0 ? ` who had never seen it, after ${after} earlier round${after > 1 ? 's' : ''}` : ''}, ${g.gradedAt}`;
}

/** `again` is why a book that hasn't changed is graded once more. With `instead`, the new grade takes the place of the last one, which
 *  was given on wrong evidence: it isn't a round of the book. */
async function grade(slug, graders, again, instead = false) {
  const watched = join(ROOT, '.orly-work', 'watched', slug);
  const evidence = read(join(watched, 'evidence.json'));
  const print = fingerprint(slug);
  const file = join(GRADES, `${slug}.json`);
  const before = existsSync(file) ? read(file) : null;
  if (evidence.fingerprint && evidence.fingerprint !== print) throw new Error(`${slug} changed after it was watched: run watch-book.mjs again`);
  if (before && before.fingerprint === print && !again) {
    console.log(`${slug}: already graded as it is (${before.mean})`);
    return before;
  }
  const sourcesFile = join(ROOT, 'public', 'generated', slug, 'sources.json');
  const prompt = `${readFileSync(join(ROOT, 'generator/prompts/grade-book.md'), 'utf8')}\n# This book\n\n${evidenceText(slug, evidence, existsSync(sourcesFile) ? read(sourcesFile) : null)}\n`;
  const one = async (k) => {
    for (let attempt = 1; attempt <= 2; attempt++) {
      const r = await claudeSession({ model: MODEL, effort: 'high', prompt, out: join(watched, `grader-${k}.jsonl`), tools: 'Read', turns: 60, label: `grade ${slug} ${k}` });
      if (r.limited) throw Object.assign(new Error('plan limit reached'), { limited: true });
      const g = jsonIn(r.text);
      if (valid(g)) return { ...g, models: Object.keys(r.models) };
    }
    throw new Error(`${slug}: grader ${k} gave no usable answer`);
  };
  const grades = await Promise.all(Array.from({ length: graders }, (_, i) => one(i + 1)));
  const now = combine(grades);
  const history = instead ? roundsOf(before).slice(0, -1) : roundsOf(before);
  const round = instead ? (history.at(-1)?.round ?? 0) + 1 : (before?.round ?? history.length) + 1;
  const out = {
    slug,
    title: evidence.title,
    gradedAt: new Date().toISOString().slice(0, 10),
    fingerprint: print,
    watchedAt: evidence.watchedAt,
    model: MODEL,
    graders,
    ...(history.length ? { round } : {}),
    ...(again && before?.fingerprint === print ? { gradedAgain: { previousMean: before.mean, reason: again } } : {}),
    ...now,
    each: grades.map((g) => g.scores),
    reasons: grades.map((g) => g.notes),
    ...(history.length ? { rounds: [...history, { round, mean: now.mean, scores: now.scores, critical: critical(now.issues), by: newcomers(graders) }] } : {}),
  };
  mkdirSync(GRADES, { recursive: true });
  writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
  const low = DIMS.filter((d) => out.scores[d] < 8);
  console.log(`${slug}: ${out.pass ? 'PASSES' : 'does not pass'}, mean ${out.mean} | ${DIMS.map((d) => `${d} ${out.scores[d]}`).join(', ')}${low.length ? ` | below 8: ${low.join(', ')}` : ''} | ${out.issues.filter((i) => i.severity === 'critical').length} critical, ${out.issues.filter((i) => i.severity === 'major').length} major`);
  return out;
}

/** Gather every kept grade into a run the Grades tab can publish (generator/book-grades.mjs). A book that hasn't been
 *  played yet keeps its last grade, marked as what it is: given from its transcript and a few pictures. */
function publish(date, note) {
  const runs = join(ROOT, 'docs', 'book-grades');
  const books = readdirSync(GRADES).filter((f) => f.endsWith('.json')).map((f) => read(join(GRADES, f)))
    .map((g) => ({ slug: g.slug, evidence: 'watched', scores: g.scores, notes: g.notes,
      issues: [...g.issues.filter((i) => i.severity !== 'minor'), ...g.issues.filter((i) => i.severity === 'minor').slice(0, 12)]
        .map(({ chapter, severity, problem, fix, at }) => ({ chapter, severity, problem: at ? `${at}: ${problem}` : problem, fix })),
      bestMoment: g.bestMoment, confidence: g.confidence, fingerprint: g.fingerprint,
      gradedBy: gradedBy(g),
      ...(g.rounds ? { rounds: g.rounds.map(({ round, mean, scores, by, old }) => ({ round, mean, scores, by, ...(old ? { old } : {}) })) } : {}) }));
  const older = readdirSync(runs).filter((f) => f.endsWith('.json') && !f.endsWith('-watched.json')).sort().at(-1);
  const lastRun = older ? read(join(runs, older)) : { books: [] };
  const played = new Set(books.map((b) => b.slug));
  const kept = lastRun.books.filter((b) => !played.has(b.slug)).map((b) => ({ ...b, evidence: 'read', gradedBy: `${b.gradedBy}, ${lastRun.date}` }));
  const file = join(runs, `${date}-watched.json`);
  writeFileSync(file, `${JSON.stringify({ date, rubric: 'docs/book-quality.md §4', evidence: kept.length ? 'mixed' : 'watched',
    graders: `${MODEL} (separate sessions, median score); each book was played in the real player and its recording transcribed first (generator/watch-book.mjs)`,
    ...(kept.length ? { read: { date: lastRun.date, run: older, books: kept.length } } : {}), note, books: [...books, ...kept] }, null, 1)}\n`);
  console.log(`${relative(ROOT, file)}: ${books.length} books that were played, ${kept.length} with their grade of ${lastRun.date}`);
}

async function main() {
  const argv = process.argv.slice(2);
  const opt = (k, d) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
  if (argv.includes('--publish')) return publish(opt('date', new Date().toISOString().slice(0, 10)), opt('note', ''));
  const slug = opt('slug');
  if (!slug) {
    console.error('usage: node generator/grade-book.mjs --slug <slug> [--graders 3] [--again "why" | --instead "why the last grade is wrong"] | --slug <slug> --done <file> [--previous <grade.json>] | --publish --date YYYY-MM-DD --note "…"');
    process.exit(2);
  }
  if (opt('done')) await reviewAgain(slug, resolve(opt('done')), opt('previous') && resolve(opt('previous')));
  else await grade(slug, Number(opt('graders', 3)), opt('instead') ?? opt('again'), argv.includes('--instead'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(e.limited ? 75 : 1);
  });
}

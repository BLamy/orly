// The parts of renew-book.mjs that decide something: word times, evidence, what may change, where an article's clips move.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { bareLines, bareNumbers, numbersIn, passages, sums } from './bare-numbers.mjs';
import { weekUsed } from './claude-session.mjs';
import { keep, pageText } from './source-text.mjs';
import { askedOf, audited, checkFacts, forbids, galleryName, mergePlan, notRecorded, realAndMadeUp, remark, retimeArticle, staying, timedLines, withWindows, whyNone } from './renew-book.mjs';
import { says, waitsFor } from './stale-words.mjs';
import { paced } from './narrate-book.mjs';
import { story } from './paper-book.mjs';

const steady = (words, from, each = 0.3) => words.map((w, i) => [w, from + i * each, from + i * each + 0.1]);

test('a line starts at its cue and ends where the voice stops', () => {
  const heard = [...steady(['Koa', 'is', 'small.'], 0.2), ...steady(['It', 'wraps', 'Node.'], 2.1)];
  const said = timedLines(['Koa is small.', 'It wraps Node.'], heard, { cues: [0, 2], quiet: [[1.15, 1.98], [3.1, 3.6]], duration: 3.6 });
  assert.equal(said[1][0][1], 2);
  assert.equal(said[0].at(-1)[2], 1.15);
  assert.equal(said[1].at(-1)[2], 3.1);
});

test('a word filed under the wrong line is brought back into its own', () => {
  // “Then” belongs to the second line but was heard a moment before its cue
  const heard = [...steady(['A', 'server', 'starts.'], 0), ['Then', 1.9, 2], ['a', 2.3, 2.4], ['request', 2.5, 2.8]];
  const [first, second] = timedLines(['A server starts.', 'Then a request'], heard, { cues: [0, 2], quiet: [[1, 1.95]], duration: 4 });
  assert.deepEqual(first.map(([w]) => w), ['A', 'server', 'starts.']);
  assert.equal(second[0][1], 2);
});

test('times never run backwards, so a line can be slowed', () => {
  // three words the transcriber put on one spot, and one before the line began
  const heard = [['one', 0.1, 0.2], ['two', 0.1, 0.2], ['three', 0.1, 0.2], ['four', 0.9, 1], ['five', 0.95, 1.05], ['six', 3, 3.1]];
  const said = timedLines(['one two three', 'four five six'], heard, { cues: [0, 1.2], quiet: [], duration: 2.6 });
  for (const line of said) for (let i = 1; i < line.length; i++) assert.ok(line[i][1] > line[i - 1][1], JSON.stringify(line));
  assert.ok(said[0].at(-1)[2] <= said[1][0][1]);
  assert.ok(said[1].at(-1)[2] <= 2.6);
  const { cuts } = paced(said);
  assert.ok(cuts.every((c) => c.to > c.from && c.lasts > 0));
});

const book = { slug: 'koa', title: 'Koa', chapters: [{ number: 1, title: 'One', blurb: 'b', lines: ['Koa answers four oh four on its own.', 'Every request runs the whole stack.', 'So what runs first?'] }] };

function sourcesFolder(files) {
  const dir = mkdtempSync(join(tmpdir(), 'renew-'));
  mkdirSync(join(dir, 'sources/koajs-koa/lib'), { recursive: true });
  writeFileSync(join(dir, 'sources/index.json'), JSON.stringify([
    { file: 'koajs-koa/', kind: 'repository', repo: `koajs/koa@${'a'.repeat(40)}`, title: 'koajs/koa' }, { file: 'docs.txt', kind: 'page', url: 'https://koajs.com/', title: 'Koa docs' }]));
  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, 'sources', name), body);
  return dir;
}

test('a quote is looked up, and gets its address: the file and lines, or the link', () => {
  const dir = sourcesFolder({ 'koajs-koa/lib/application.js': 'const a = 1;\nfunction handle() {\n  res.statusCode = 404;\n}\n', 'docs.txt': 'Koa docs\n\nMiddleware runs in a stack-like manner.' });
  try {
    const { errors, chapters } = checkFacts({ chapters: [{ number: 1, lines: [
      { line: 0, status: 'verified', claim: 'Koa sets the status code to 404 before any middleware runs.', sources: [{ file: 'koajs-koa/lib/application.js', quote: 'res.statusCode = 404;' }] },
      { line: 1, status: 'paraphrase', claim: 'Middleware runs like a stack, down and back up.', sources: [{ file: 'sources/docs.txt', label: 'Cascading', quote: 'runs in a stack-like manner' }] },
      { line: 2, status: 'none' }] }], asks: [] }, book, dir);
    assert.deepEqual(errors, []);
    assert.deepEqual(chapters[0].lines[0].sources[0], { label: 'application.js', repo: `koajs/koa@${'a'.repeat(40)}`, path: 'lib/application.js', lines: '3', quote: 'res.statusCode = 404;' });
    assert.equal(chapters[0].lines[1].sources[0].url, 'https://koajs.com/');
    assert.equal(chapters[0].backed, 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("an expert's question is passed on only when a source answers it", () => {
  const dir = sourcesFolder({ 'docs.txt': 'Koa docs. Middleware runs in a stack-like manner. Errors in a stream are not caught.' });
  const lines = [0, 1, 2].map((line) => ({ line, status: 'none' }));
  const good = { chapter: 1, asks: 'What if a stream fails half-way?', answer: 'Koa does not catch an error inside a stream.', sources: [{ file: 'docs.txt', label: 'Streams', quote: 'Errors in a stream are not caught' }] };
  try {
    const ok = checkFacts({ chapters: [{ number: 1, lines }], asks: [good] }, book, dir);
    assert.deepEqual(ok.errors, []);
    assert.match(askedOf(ok.asks), /^1\. \(chapter 1\) What if a stream fails half-way\?\n.*Koa does not catch.*\n.*"file":"docs\.txt"/);
    const bad = checkFacts({ chapters: [{ number: 1, lines }], asks: [good, { ...good, chapter: 7 }, { ...good, sources: [{ file: 'docs.txt', quote: 'streams are always safe' }] }, { ...good, sources: [] }, { ...good, answer: 'x'.repeat(216) }] }, book, dir);
    assert.equal(bad.asks.length, 1);
    for (const e of [/asks 1: the book has no chapter 7/, /asks 2: the quote isn't in docs.txt/, /asks 3: an answer needs a source/, /asks 4: the answer is one line/]) assert.ok(bad.errors.some((x) => e.test(x)), String(e));
    assert.match(checkFacts({ chapters: [{ number: 1, lines }] }, book, dir).errors.join('\n'), /"asks" is missing/);
    assert.deepEqual(checkFacts({ chapters: [{ number: 1, lines }], asks: [] }, book, dir).errors, []);
    assert.equal(askedOf(undefined), '');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('an invented quote, a source nobody fetched and a forgotten line are refused', () => {
  const dir = sourcesFolder({ 'docs.txt': 'Koa docs. Middleware runs in a stack-like manner.' });
  try {
    const { errors } = checkFacts({ chapters: [{ number: 1, lines: [
      { line: 0, status: 'verified', claim: 'Koa sets the status code to 404 first.', sources: [{ file: 'docs.txt', quote: 'the default status is 404' }] },
      { line: 1, status: 'wrong', sources: [{ file: 'blog.txt', quote: 'something somebody said' }] }] }] }, book, dir);
    assert.ok(errors.some((e) => /line 0: the quote isn't in docs.txt/.test(e)));
    assert.ok(errors.some((e) => /isn't one of the sources/.test(e)));
    assert.ok(errors.some((e) => /needs "problem" and "instead"/.test(e)));
    assert.ok(errors.some((e) => /line 2: nothing is said about it/.test(e)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("how much of the week is used is known from any process's last session, for three hours", () => {
  const dir = mkdtempSync(join(tmpdir(), 'renew-'));
  const before = process.env.ORLY_SESSION_LOG;
  process.env.ORLY_SESSION_LOG = join(dir, 'sessions.jsonl');
  const now = Date.parse('2026-12-28T12:00:00Z');
  const log = (...rows) => writeFileSync(process.env.ORLY_SESSION_LOG, rows.map((r) => JSON.stringify(r)).join('\n'));
  try {
    assert.equal(weekUsed(now), 0);
    log({ at: '2026-12-28T10:00:00Z', week: 0.8 }, { at: '2026-12-28T11:00:00Z', week: 0.84 }, { at: '2026-12-28T11:30:00Z' });
    assert.equal(weekUsed(now), 0.84);
    log({ at: '2026-12-25T23:00:00Z', week: 0.85 });
    assert.equal(weekUsed(now), 0);
  } finally {
    if (before === undefined) delete process.env.ORLY_SESSION_LOG; else process.env.ORLY_SESSION_LOG = before;
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a source is kept at an address that opens over https, or refused', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'renew-'));
  const real = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (url) => {
    asked.push(url);
    return url === 'https://good.example/paper' ? new Response(`<title>A paper</title><main>${'<p>Middleware runs in a stack-like manner.</p>'.repeat(20)}</main>`, { headers: { 'content-type': 'text/html' } }) : new Response('', { status: 404 });
  };
  try {
    const kept = await keep(dir, 'http://good.example/paper');
    assert.equal(kept.url, 'https://good.example/paper');
    assert.match(readFileSync(join(dir, kept.file), 'utf8'), /stack-like manner/);
    assert.match((await keep(dir, 'http://old.example/paper')).error, /http:\/\/old.example\/paper: it doesn't open over https/);
    assert.ok(asked.every((url) => url.startsWith('https:')), asked.join(' '));
  } finally { globalThis.fetch = real; rmSync(dir, { recursive: true, force: true }); }
});

const facts = (...lines) => ({ chapters: [{ number: 1, lines }] });
const fact = { status: 'verified', claim: 'Koa answers 404 by default, with no code from you.', sources: [{ label: 'a', url: 'https://koajs.com/', quote: 'default 404' }] };
const show = (word) => `The large ring in the middle [${word}] and stays there until the line is over.`;
const direct = (...lines) => ({ question: 'q', look: {}, chapters: [{ number: 1, picture: 'a ring', lines }] });

test('a line that stays keeps its words and its evidence', () => {
  const r = mergePlan(book, facts(fact, { status: 'none' }, { status: 'none' }), direct({ line: 0, show: show('answers') }, { line: 1, show: show('stack') }, { line: 2, show: show('first') }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.changed.length, 0);
  assert.equal(r.plan.chapters[0].lines[0].say, book.chapters[0].lines[0]);
  assert.equal(r.plan.chapters[0].lines[0].claim.sources.length, 1);
});

test('a line kept against the research still shows its source; a wrong one shows none', () => {
  const kept = (status) => mergePlan(book, facts({ status, problem: 'p', instead: 'Koa answers 404 unless a layer sets a body.', sources: fact.sources }, { status: 'none' }, { status: 'none' }), direct({ line: 0, show: show('answers'), keep: 'a good teacher may say it' }, { line: 1, show: show('stack') }, { line: 2, show: show('first') }));
  assert.deepEqual(kept('overstated').errors, []);
  assert.deepEqual(kept('overstated').plan.chapters[0].lines[0].claim, { claim: 'Koa answers 404 unless a layer sets a body.', status: 'paraphrase', sources: fact.sources });
  assert.equal(kept('wrong').plan.chapters[0].lines[0].claim, null);
});

test('a wrong line has to change, and a new one needs its reason', () => {
  const wrong = { status: 'wrong', problem: 'not every request', instead: 'Every request walks the stack until one layer stops it.', sources: fact.sources };
  const kept = mergePlan(book, facts(fact, wrong, { status: 'none' }), direct({ line: 0, show: show('answers') }, { line: 1, show: show('stack') }, { line: 2, show: show('first') }));
  assert.ok(kept.errors.some((e) => /the research calls this wrong/.test(e)));
  const changed = mergePlan(book, facts(fact, wrong, { status: 'none' }), direct({ line: 0, show: show('answers') }, { line: 1, show: show('walks'), say: wrong.instead, why: 'it was wrong' }, { line: 2, show: show('first') }));
  assert.deepEqual(changed.errors, []);
  assert.deepEqual(changed.plan.chapters[0].lines[1].claim.sources, fact.sources);
  assert.equal(changed.changed[0].was, book.chapters[0].lines[1]);
});

test('only so many lines may be bought again, but every wrong one', () => {
  const again = (line, status) => [{ line, show: show('new'), say: `This is the new line number ${'abc'[line]}.`, why: 'clearer' }, { status, problem: 'p', instead: 'i', claim: 'c', sources: fact.sources }];
  const lines = [0, 1, 2].map((i) => again(i, 'verified'));
  assert.ok(mergePlan(book, facts(...lines.map((l) => l[1])), direct(...lines.map((l) => l[0])), { most: { lines: 2, characters: 900 } }).errors.some((e) => /3 lines change that the research doesn't call wrong; at most 2/.test(e)));
  const wrong = [0, 1, 2].map((i) => again(i, 'wrong'));
  assert.deepEqual(mergePlan(book, facts(...wrong.map((l) => l[1])), direct(...wrong.map((l) => l[0])), { most: { lines: 2, characters: 40 } }).errors, []);
  const mixed = [again(0, 'wrong'), again(1, 'wrong'), again(2, 'overstated')];
  const check = (most) => mergePlan(book, facts(...mixed.map((l) => l[1])), direct(...mixed.map((l) => l[0])), { most }).errors;
  assert.deepEqual(check({ lines: 1, characters: 40 }), []);
  assert.ok(check({ lines: 1, characters: 20 }).some((e) => /weren't wrong are \d+ characters; at most 20/.test(e)));
});

test('a line a check found fault with may change, however many others do', () => {
  const again = (line) => [{ line, show: show('new'), say: `This is the new line number ${'abc'[line]}.`, why: 'clearer' }, { status: 'verified', claim: 'c', sources: fact.sources }];
  const lines = [0, 1, 2].map(again);
  lines[2][0].found = 'the audit';
  assert.deepEqual(mergePlan(book, facts(...lines.map((l) => l[1])), direct(...lines.map((l) => l[0])), { most: { lines: 2, characters: 900 } }).errors, []);
  delete lines[2][0].found;
  assert.equal(mergePlan(book, facts(...lines.map((l) => l[1])), direct(...lines.map((l) => l[0])), { most: { lines: 2, characters: 900 } }).errors.length, 1);
});

test('a line that calls made-up numbers real is pointed out', () => {
  assert.deepEqual(realAndMadeUp({ say: 'Here is a real slice of a weight profile.', text: ['a made-up curve, not real weights'], data: '' }), { real: 'real', made: 'made-up' });
  assert.equal(realAndMadeUp({ say: 'Here is a slice of a weight profile.', text: ['a made-up curve'], data: '' }), null);
  const pyramid = { say: 'Each floor is roughly ten times faster than the one below.', text: ['3.5× · 3.4× · 7× per floor'], data: "Write them as measured numbers, not as 'ten times'." };
  assert.equal(forbids(pyramid), 'ten times');
  assert.equal(forbids({ ...pyramid, say: 'Each floor is three to seven times faster than the one below.' }), null);
  assert.equal(forbids({ say: 'The argument rests on counting.', show: "Label the stop 'the argument', not 'proof'.", text: [] }), null);
  assert.equal(realAndMadeUp({ say: 'The measured result, on identical work.', text: [], data: 'These are simulated.' }).made, 'simulated');
  const warned = mergePlan(book, facts(fact, { status: 'none' }, { status: 'none' }), direct({ line: 0, show: show('answers') }, { line: 1, show: show('stack'), data: 'a made-up stack' }, { line: 2, show: show('first') }));
  assert.deepEqual(warned.warnings, []);
});

test('a scene is drawn only on lines the recording says in those words', () => {
  const plan = { chapters: [{ lines: [{ say: 'One.' }, { say: 'Two, said again.' }] }, { lines: [{ say: 'Three.' }] }] };
  const voice = { 1: { lines: [{ text: 'One.' }, { text: 'Two.' }] } };
  assert.deepEqual(notRecorded(plan, (n) => voice[n]), ['1.1', '2.0']);
});

test('a scene that waits for a word its line no longer says is found before it plays', () => {
  const recording = { lines: [{ words: [['Here', 0], ['is', 0.2], ['a', 0.3], ['made-up', 0.4], ['curve.', 0.8]] }] };
  assert.equal(says(recording, 0, 'made up'), true);
  assert.equal(says(recording, 0, 'real slice'), false);
  assert.equal(says(recording, 0, 'is#2'), false);
  assert.equal(says(recording, 3, 'Here'), false);
  const scene = ["tl.at(voice.on(0, 'made up')).fade();", 'const t = voice.after(2, "it\'s");', 'voice.on(1, `${word}`);'].join('\n');
  assert.deepEqual(waitsFor(scene), [{ line: 0, phrase: 'made up', at: 1 }, { line: 2, phrase: "it's", at: 2 }]);
});

test('a change on the stage has to land on a word the line says', () => {
  const r = mergePlan(book, facts(fact, { status: 'none' }, { status: 'none' }), direct({ line: 0, show: show('explodes') }, { line: 1, show: 'too short' }, { line: 2, show: show('runs first') }));
  assert.ok(r.errors.some((e) => /marks \[explodes\]/.test(e)));
  assert.ok(r.errors.some((e) => /line 1: "show" is missing or too thin/.test(e)));
});

test("an article's clips move with the lines they show", () => {
  const before = [{ number: 1, cues: [0, 10, 20], duration: 30 }];
  const after = [{ number: 1, cues: [0, 12, 26], duration: 40 }];
  const clip = (from, to) => `{% viz scene="books/koa/chapter-1" section="a" cue="1" from="${from}" to="${to}" title="100% of it" %}`;
  assert.equal(retimeArticle(clip('10.000', '30.000'), before, after), clip('12.000', '40.000'));
  assert.equal(retimeArticle(clip('5.000', '15.000'), before, after), clip('6.000', '19.000'));
  // the first line starts late in both recordings, and an older window names no section
  const late = [{ number: 1, cues: [0.6, 30], duration: 60.2 }];
  const later = [{ number: 1, cues: [1.4, 50], duration: 100.108 }];
  const old = '{% viz scene="books/esp/chapter-1" cue="0" from="0.000" to="60.200" title="A mutation" %}';
  assert.equal(retimeArticle(old, late, later), '{% viz scene="books/esp/chapter-1" section="chapter-1" cue="0" from="0.000" to="100.108" title="A mutation" %}');
  assert.equal(retimeArticle(old.replace('0.000', '0.300'), late, later).match(/from="([\d.]+)"/)[1], '0.700');
});

test('the audit sees every line: those that change one by one, the others as they are said and drawn', () => {
  const plan = { chapters: [{ picture: 'a ring', lines: [{ say: 'One check is needed.', show: 'the lock [closes]', text: ['1 check'], data: 'an example' }, { say: 'It changed.', show: 'x' }] }, { picture: 'a table', lines: [{ say: 'Two rows.', show: 'the [rows]' }] }] };
  const seen = staying(plan, [{ chapter: 1, line: 1 }]);
  assert.match(seen, /### chapter 1: a ring\n\n- line 0 says: One check is needed\.\n  shows: the lock \[closes\]\n  text: \["1 check"\]\n  data: an example\n- line 1: above/);
  assert.match(seen, /### chapter 2: a table\n\n- line 0 says: Two rows\.\n  shows: the \[rows\]\n  text: \[\]$/);
  assert.doesNotMatch(seen, /It changed/);
});

test('a line that was corrected by hand after the audit is audited again', () => {
  assert.equal(audited(null, []), false);
  assert.equal(audited({ said: ['One.', 'Two.'] }, [{ say: 'Two.' }]), true);
  assert.equal(audited({ said: ['One.', 'Two.'] }, [{ say: 'Two, by hand.' }]), false);
  assert.equal(audited({ lines: [] }, [{ say: 'Two, by hand.' }]), true);   // from before the words were written down
});

test('a mark follows the words of a corrected line', () => {
  assert.equal(remark("the reads [don't grow] while [seventeen] arrive", 'The lookup does not grow, seventeen to one.'), "the reads don't [grow] while [seventeen] arrive");
  assert.equal(remark('the bar [collapses]', 'The bar falls.'), 'the bar collapses');
  assert.equal(remark('it lights [two percent.]', 'Only two percent, in all.'), 'it lights [two percent]');
});

test('a spoken number gets its share of the time up to the next word', () => {
  // "to eighty-four percent of them": the number was heard as one word near its end
  const heard = [['to', 1.0, 1.1], ['84%', 1.62, 1.72], ['of', 2.0, 2.1], ['them.', 2.1, 2.2]];
  const [line] = timedLines(['to eighty-four percent of them.'], heard, { cues: [1.0], quiet: [[2.45, 3]], duration: 3 });
  const at = Object.fromEntries(line.map(([w, from]) => [w, from]));
  assert.ok(at['eighty-four'] < 1.3, String(at['eighty-four']));
  assert.ok(at.percent > 1.5 && at.percent < 2, String(at.percent));
  assert.equal(at.of, 2);
});

test('a power in a PDF stays a power', () => {
  const at = (str, size, y, hasEOL = false) => ({ str, transform: [size, 0, 0, size, 0, y], height: size, hasEOL });
  assert.equal(pageText([at('extending a 2', 10, 100), at('105', 7, 104), at(' chosen plaintext', 10, 100, true), at('and x', 10, 88), at('i', 7, 86.5), at('.', 10, 88)]), 'extending a 2^105 chosen plaintext\nand x_i.');
});

test('an article keeps its text and swaps the old stills for its chapters', () => {
  const b = { slug: 'koa', chapters: [{ number: 1, title: 'The "onion"', blurb: 'Why it nests.', duration: 61.5 }, { number: 2, title: 'Back out', blurb: 'What unwinds.', duration: 40 }] };
  const old = `# Koa

Opening words.

<figure><img src="/generated/koa/blog/chapter-1-0.png" alt="a"><figcaption>An onion.</figcaption></figure>

About the first chapter.

<figure><img src="/generated/koa/blog/chapter-1-1.png" alt="b"><figcaption>Its rings.</figcaption></figure>

## The way back

Before the second.

![unwinding](/generated/koa/blog/chapter-2-3.png)

After it.
`;
  assert.equal(withWindows(old, b), `# Koa

Opening words.

### The "onion"

Why it nests.

{% viz scene="books/koa/chapter-1" section="chapter-1" cue="0" from="0.000" to="61.500" title="The onion" %}
{% endviz %}

About the first chapter.

### The way back

Before the second.

{% viz scene="books/koa/chapter-2" section="chapter-2" cue="0" from="0.000" to="40.000" title="Back out" %}
{% endviz %}

After it.
`);
  const live = '# Koa\n\n### In\n\nWords.\n\n{% viz scene="books/koa/chapter-1" section="a" cue="0" from="0.000" to="61.500" title="x" %}\n{% endviz %}\n';
  assert.equal(withWindows(live, b), live);
  assert.equal(withWindows(live.replace('Words.\n', 'Words.\n\n![still](/generated/koa/blog/onion.png)\n'), b), live);
});

test('a renewed book keeps its name in the gallery, and no two books share one', () => {
  assert.equal(galleryName("const meta = {\n  title: 'Books/Effect Advanced/Chapter 4',", 'Effect'), 'Effect Advanced');
  assert.equal(galleryName(story('A "quoted" title', 2), 'another'), 'A "quoted" title');
  assert.equal(galleryName('no story yet', 'Effect'), 'Effect');

  const books = new URL('../apps/bookshelf/src/viz/books/', import.meta.url);
  const names = new Map();
  for (const file of readdirSync(books, { recursive: true }).filter((p) => p.endsWith('.stories.tsx'))) {
    const name = /title: ?(['"])(Books\/.+)\1/.exec(readFileSync(new URL(file, books), 'utf8'))?.[2].toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (name) names.set(name, [...(names.get(name) ?? []), file]);
  }
  assert.ok(names.size > 100, `only ${names.size} stories were read`);
  assert.deepEqual([...names].filter(([, files]) => files.length > 1), []);
});

test('a number is read in digits and in words, and a name is not a number', () => {
  const values = (text) => numbersIn(text).map((n) => n.value);
  assert.deepEqual(values('three thousand seven hundred and sixty-five distinct objects'), [3765]);
  assert.deepEqual(values('one hundred point six seven tokens, a hundred and twenty more'), [100.67, 120]);
  assert.deepEqual(values('ten, twenty and thirty'), [10, 20, 30]);
  assert.deepEqual(values('1,418 tokens; 0.25→0.75; 1.2–1.3 TB'), [1418, 0.25, 0.75, 1.2, 1.3]);
  assert.deepEqual(values('DeepSeek-V3 at 10.0.2.15'), []);
  assert.deepEqual(values('The constructor runs.'), []);
  assert.deepEqual(values('In twenty twenty. One point four trillion two years later; nineteen ninety-six'), [2020, 1.4e12, 2, 1996]);
  assert.deepEqual(values('the thirty-thousands, from twenty to twenty six'), [30000, 20, 26]);
  assert.ok(numbersIn('96.8%')[0].means.includes(0.968));
  assert.ok(numbersIn('768 MB')[0].means.includes(805306368));
});

test('a number no quote has is found, unless its sum is shown or it is called an example', () => {
  const bare = (line, quotes, elsewhere) => bareNumbers(line, quotes, elsewhere).map((n) => n.words);
  assert.deepEqual(bare({ say: 'About fourteen hundred tokens per pass.' }, ['we use 1,418 tokens']), []);
  assert.deepEqual(bare({ say: 'It reports seventy tokens per second.', text: ['dynamic update 70.22'] }, ['Dynamic updates redistribute experts']), ['70.22']);
  assert.deepEqual(bare({ say: 'It reports seventy.', text: ['70.22'] }, [], ['| 10% | 56.63 | 70.22 |']), []);
  assert.deepEqual(bare({ say: 'It feeds sixteen bit weights.' }, ['the BF16 format']), []);
  assert.deepEqual(bare({ say: 'Twenty four seats.', text: ['6 layers x 4 seats'] }, []), []);
  assert.deepEqual(bare({ say: 'Twenty four seats.', data: '6 layers x 4 seats' }, []), ['twenty four']);   // the viewer doesn't see `data`
  assert.deepEqual(bare({ say: 'It handles 1 million requests in two steps.', text: ['(2 TB)', '0.89×', 'five percent'] }, []), ['2 TB', '0.89×', 'five percent', '1 million']);
  // 32 + 32 and 31.2 − 21.6 are there to be found among the quotes' numbers, and nobody worked them out
  assert.deepEqual(bare({ say: 'It processed sixty four requests.' }, ['32 tokens']), ['sixty four']);
  assert.deepEqual(bare({ say: 'It started lower.', text: ['untrained: 9.6'] }, ['| 18.8 | 40.9 | 21.6 | 31.2 | 32.8 |']), ['9.6']);
  assert.deepEqual(bare({ say: 'It trades a little precision for nearly double the throughput.' }, []), ['double']);
  assert.deepEqual(bare({ say: 'It trades a little precision for nearly double the throughput.' }, ['throughput rises 1.9-fold']), []);
  assert.deepEqual(bare({ say: 'Fifty requests a second.', text: ['an example'] }, []), []);
  assert.deepEqual(bareLines({ chapters: [{ lines: [{ say: 'A full disk is 768 megabytes.', claim: null }] }] }).map((l) => l.key), ['1.0']);
});

test('a sum counts when it is written down', () => {
  const gives = (text, n) => sums(text).some((x) => x.means.includes(n));
  assert.ok(gives('14 GB ÷ 2,000 GB/s = 7 ms', 7));
  assert.ok(gives('1,174 / 349 is about 3.4', 3.4));
  assert.ok(gives('671 billion parameters × 2 bytes each', 1342));
  assert.ok(gives('from 40 to 60', 50));
  assert.ok(!gives('the count is 50 × 4.55% ≈ 2.3', 50));
  for (const text of ['pixels go from 0 to 255', 'read v1 → 100', '2–4 cards', '18.8 | 21.6 | 31.2']) assert.deepEqual(sums(text), []);
});

test('a passage has the number itself, and a link to a file that was not fetched stops nothing', () => {
  const dir = sourcesFolder({ 'docs.txt': 'The cache holds 200 requests and 2000 tokens in memory.\nThe cache holds 20.0 requests in memory.' });
  try {
    symlinkSync(join(dir, 'sources/gone.md'), join(dir, 'sources/README.md'));
    const lines = bareLines({ chapters: [{ lines: [{ say: 'The cache holds twenty requests in memory.', claim: null }] }] });
    assert.deepEqual(passages(join(dir, 'sources'), lines).get('1.0').map((p) => p.line), [2]);
    assert.deepEqual(passages(join(dir, 'nothing was fetched'), lines).get('1.0'), []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the passage of a source that has the number is offered, and joins the quotes of a line that stays', () => {
  const dir = sourcesFolder({ 'docs.txt': 'Tokens per second at 10% of experts\n| 10% | 56.63 | 58.60 | 70.22 |\nIt costs 70 euros.', 'koajs-koa/lib/other.js': 'const a = 70;' });
  try {
    const say = 'With ten percent on the card it reports 70.22 tokens per second, not 58.60.';
    const [line] = bareLines({ chapters: [{ lines: [{ say, claim: null }] }] });
    const [first, second] = passages(join(dir, 'sources'), [line]).get('1.0');
    assert.deepEqual(first, { file: 'docs.txt', line: 2, quote: '| 10% | 56.63 | 58.60 | 70.22 |' });
    assert.equal(second, undefined);
    const more = [{ label: 'Table 2', url: 'https://koajs.com/', quote: first.quote }];
    const states = 'At ten percent it reports 70.22 tokens per second.';
    const plan = (second, status = 'none') => mergePlan(book, facts(fact, { status }, { status: 'none' }), direct({ line: 0, show: show('answers'), more: [...more, ...fact.sources] }, { line: 1, show: show('stack'), ...second }, { line: 2, show: show('first') }));
    const r = plan({ more: more.map((m) => ({ ...m, claim: states })) });
    assert.deepEqual(r.errors, []);
    assert.equal(r.changed.length, 0);
    assert.deepEqual(r.plan.chapters[0].lines[0].claim.sources, [...fact.sources, ...more]);
    // one number doesn't prove the line: what is shown above the quote is what the quote says
    assert.deepEqual(r.plan.chapters[0].lines[1].claim, { claim: states, status: 'verified', sources: more });
    assert.match(plan({ more }).errors.join(), /chapter 1 line 1: no source says this line yet/);
    // new words that come with their quote have their evidence; a longer quote takes the place of the part of it there was
    const anew = { say: 'Requests pass through the stack at 70.22 tokens a second.', why: 'the table says so', show: show('stack') };
    assert.deepEqual(plan({ ...anew, more: more.map((m) => ({ ...m, claim: states })) }, 'unfounded').errors, []);
    assert.match(plan(anew, 'unfounded').errors.join(), /a changed line needs its evidence/);
    const long = { ...more[0], quote: `${more[0].quote} It costs 70 euros.` };
    assert.deepEqual(plan({ more: [...more, long, ...more].map((m) => ({ ...m, claim: states })) }).plan.chapters[0].lines[1].claim.sources, [long]);
    assert.ok(mergePlan(book, facts(fact, fact, fact), direct({ line: 0, show: show('answers'), more }, { line: 1, show: show('stack') }, { line: 2, show: show('first') }), { locateIn: () => ({ error: 'the quote is not there' }) }).errors.some((e) => /chapter 1 line 0: the quote is not there/.test(e)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a chapter without a single source says why, in words a reader understands', () => {
  const isnt = whyNone([{ status: 'unfounded', problem: "The code it describes isn't public. No public repository has it." }, { status: 'none' }]);
  assert.match(isnt, /isn’t public, so there is nothing to link to/);
  assert.match(whyNone([{ status: 'unfounded', problem: 'Nobody has measured this.' }]), /No public source was found/);
});

// Run with `npm run test:books`. The narrate-first pipeline: plans are checked, words get times, scenes land on them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import { checkPlan, otherWords, plain, quoteFound } from './book-plan.mjs';
import { deadSpots, frameAt } from './dead-spots.mjs';
import { gradedBy, respelled, roundsOf } from './grade-book.mjs';
import { misheard, placeOf, stillSo } from './listen.mjs';
import { CALM, captionWords, paced, planSplice, readAgain, reuse, speed, tempoOf, wordTimes } from './narrate-book.mjs';
import { numberIn, readAloud, spellNumbers } from './numbers.mjs';
import { lineOfNote, reworded } from './papers.mjs';
import { speakabilityProblems, spokenForm } from './speakable.mjs';
import { doubles, labelTimes, labelsAgainstWords, stills, summarise } from './stage-measure.mjs';

const { outputFiles } = await esbuild.build({
  stdin: {
    contents: ['timeline', 'narration', 'voice']
      .map((name) => `export * from ${JSON.stringify(fileURLToPath(new URL(`../apps/bookshelf/src/viz/engine/core/${name}.ts`, import.meta.url)))};`)
      .join('\n'),
    resolveDir: fileURLToPath(new URL('.', import.meta.url)),
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
});
const { Timeline, fitToNarration, voiceTrack } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
);

/** An alignment in which every character takes a tenth of a second. */
const spoken = (text) => {
  const characters = [...text];
  return {
    characters,
    characterStartTimesSeconds: characters.map((_, i) => i / 10),
    characterEndTimesSeconds: characters.map((_, i) => (i + 1) / 10),
  };
};

test('every word gets the time it is spoken, across lines', () => {
  const lines = ['The map stretches.', 'The map slides, twice.'];
  const [a, b] = wordTimes(lines, spoken(lines.join('\n\n')));
  assert.deepEqual(a, [['The', 0, 0.3], ['map', 0.4, 0.7], ['stretches.', 0.8, 1.7]]);
  assert.equal(b[0][1], 2);
  assert.deepEqual(b.map(([w]) => w), ['The', 'map', 'slides,', 'twice.']);
});

test('a score out of five, written by the transcriber as a fraction, is no slip; a lost "out of" is', () => {
  const script = 'The looks score barely moved: three point zero one out of five, then three.';
  assert.equal(misheard(script, 'The looks score barely moved. 3.01/5, then 3.').differences.some((d) => d.slip), false);
  assert.equal(misheard(script, 'The looks score barely moved. 3.01 5, then 3.').differences.some((d) => d.slip), true);
});

test('a respelled name keeps its caption spelling and the time it took to say', () => {
  const [said] = wordTimes(['Ask G P T five point five twice.'], spoken('Ask G P T five point five twice.'));
  assert.deepEqual(captionWords('Ask GPT-5.5 twice.', said), [['Ask', 0, 0.3], ['GPT-5.5', 0.4, 2.5], ['twice.', 2.6, 3.1]]);
});

test('a recording that lost a word is refused', () => {
  assert.throws(() => wordTimes(['The map stretches.'], spoken('The map.')), /stretches/);
});

const recording = {
  duration: 9,
  lines: [
    { text: 'The map splits in two.', at: 0, end: 2, words: [['The', 0, 0.2], ['map', 0.3, 0.6], ['splits', 0.7, 1.1], ['in', 1.2, 1.3], ['two.', 1.4, 2]] },
    { text: 'Then the 360-degree map slides.', at: 3, end: 6, words: [['Then', 3, 3.2], ['the', 3.3, 3.4], ['360-degree', 3.5, 4.2], ['map', 4.3, 4.6], ['slides.', 4.7, 6]] },
  ],
};

test('a scene finds words, phrases, repeats and parts of words', () => {
  const voice = voiceTrack(recording);
  assert.equal(voice.on(0, 'splits in two'), 0.7);
  assert.equal(voice.after(0, 'splits in two'), 2);
  assert.equal(voice.on(1, 'slide'), 4.7);
  assert.equal(voice.on(1, '360-degree'), 3.5);
  assert.equal(voice.at(1), 3);
  assert.equal(voice.end(1), 6);
  assert.throws(() => voice.on(0, 'slides'), /line 0 doesn't say/);
  assert.throws(() => voice.on(0, 'map#2'), /doesn't say/);
  assert.equal(voice.on(1, 'degree map'), 3.5);
  assert.throws(() => voice.at(2), /no line 2/);
});

test('a scene drawn to its recording plays unchanged on it', () => {
  const tl = new Timeline();
  const voice = voiceTrack(recording);
  const x = tl.channel('x', 0);
  voice.captions(tl);
  tl.tween(x, 1, { at: voice.on(1, 'slides'), dur: 1 });
  assert.equal(tl.duration, 9);
  const played = fitToNarration(tl, { cues: recording.lines.map((l) => l.at), duration: recording.duration });
  for (const t of [0, 1, 3, 4.7, 5.2, 5.7, 8.9]) {
    assert.ok(Math.abs(played.sample(t).get(x) - tl.sample(t).get(x)) < 1e-9, `differs at ${t}`);
  }
  assert.equal(played.sample(5).captions[0].text, recording.lines[1].text);
});

// ---------------------------------------------------------------- the plan checker

const line = (say, extra = {}) => ({
  say,
  show: `The big map turns slowly and the lamp on it moves as the voice says [${say.split(' ')[1]}].`,
  text: [],
  claim: { claim: 'A statement long enough to check.', status: 'verified', sources: [{ label: 'Abstract', url: 'https://arxiv.org/abs/1', quote: 'the score rose from 41 to 54' }] },
  ...extra,
});
const filler = (i) => line(`Every room ${'abcdefghi'[i]} has a lamp, and the lamp stays where it is while the camera turns around in it.`);
const plan = () => ({
  slug: 'the-tilted-map',
  title: 'The Tilted Map',
  subtitle: 'A map that turns',
  animal: 'owl',
  accent: '#ffb454',
  question: 'Does it hold?',
  questionAt: { chapter: 1, line: 2 },
  answerAt: { chapter: 3, line: 8 },
  limitAt: { chapter: 3, line: 7 },
  look: { cast: [] },
  terms: [],
  chapters: [1, 2, 3].map((n) => ({ title: `Part ${n}`, blurb: 'b', picture: 'p', lines: Array.from({ length: 9 }, (_, i) => filler(i)) })),
  post: {
    intro: 'x'.repeat(220),
    sections: [1, 2, 3].map(() => ({ heading: 'h', before: 'b', after: 'a' })),
    closing: 'x'.repeat(130),
  },
});
const paperText = 'In Table 2 the score rose from 41 to 54 on the held-out rooms.';
const problems = (p) => checkPlan(p, { paperText }).errors.join('\n');

test('a sound plan passes', () => assert.equal(problems(plan()), ''));

test('a book may be planned again, but not take the place of another', () => {
  const on = (books) => checkPlan(plan(), { paperText, books }).errors.join('\n');
  assert.equal(on([{ slug: 'the-tilted-map', title: 'The Tilted Map' }]), '');
  assert.match(on([{ slug: 'the-tilted-map', title: 'Another Book' }]), /slug: already on the shelf/);
  assert.match(on([{ slug: 'another-book', title: 'The tilted map' }]), /title: already on the shelf/);
});

test('a caption that was changed without its spoken form is caught', () => {
  assert.deepEqual(otherWords('Vidu led on ASVspoof 5, by 37 to 25.', 'Vee-doo led on A S V spoof five, by thirty-seven to twenty-five.'), []);
  assert.deepEqual(otherWords('That is why almostnode ships it.', 'That is why almost node ships it.'), []);
  assert.deepEqual(otherWords('The first test was the painting step alone.', 'The first test judged only the painter.'),
    [{ say: 'was', voice: 'judged only' }, { say: 'painting step alone', voice: 'painter' }]);
  assert.deepEqual(otherWords('Vidu led in both tests.', 'Vee-doo led in both tests. The rest is open.'), [{ say: 'nothing', voice: 'The rest is open' }]);
});

test('the voice may not round a number the caption gives exactly', () => {
  const p = plan();
  p.chapters[1].lines[3] = line('The score rose from 41 to 54 once the lamp in the room stopped moving with the camera.', {
    voice: 'The score rose from forty-one to about fifty-four once the lamp in the room stopped moving with the camera.',
    numbers: [{ spoken: '41', value: '41' }, { spoken: '54', value: '54' }],
  });
  assert.match(problems(p), /"voice" says "about" where the caption doesn't/);
  p.chapters[1].lines[3].voice = p.chapters[1].lines[3].voice.replace('about ', '');
  assert.equal(problems(p), '');
});

test('a quote that is not in the paper is caught', () => {
  const p = plan();
  p.chapters[1].lines[3].claim.sources[0].quote = 'the score rose from 41 to 64';
  assert.match(problems(p), /chapter 2 line 3: quote isn't in the paper/);
});

test('a spoken number has to be in the evidence', () => {
  const p = plan();
  p.chapters[0].lines[4] = line('The model scored sixty four out of a hundred on rooms it had never seen before, while turning.');
  assert.match(problems(p), /chapter 1 line 4: says a number/);
  p.chapters[0].lines[4].numbers = [{ spoken: 'sixty four', value: '64' }, { spoken: 'hundred', math: 'the scale runs from 0 to 100' }];
  assert.match(problems(p), /64 isn't in this line's quotes/);
  p.chapters[0].lines[4] = line('The model scored fifty four out of a hundred on rooms it had never seen before, while turning.', {
    numbers: [{ spoken: 'fifty four', value: '54' }, { spoken: 'hundred', math: 'the scale runs from 0 to 100' }],
  });
  assert.equal(problems(p), '');
});

test('a word used before it is explained is caught', () => {
  const p = plan();
  p.terms = [{ term: 'encoder', chapter: 2, line: 1, plain: 'the part that turns a picture into numbers' }];
  p.chapters[1].lines[1] = line('The encoder turns a picture into a list of numbers that a program can compare with another list.');
  assert.equal(problems(p), '');
  p.chapters[0].lines[5] = line('An encoder looks at the map and sees a smear where the lamp should have been.');
  assert.match(problems(p), /encoder.*used in chapter 1 line 5, before it is explained/);
});

test('a change has to land on a word the line says', () => {
  const p = plan();
  p.chapters[2].lines[0].show = 'The big map turns slowly until the lamp falls off on the word [ceiling] and rolls away.';
  assert.match(problems(p), /marks \[ceiling\], which this line doesn't say/);
});

test('quotes match across maths markup, dashes and left-out words', () => {
  const paper = plain('We reach $54.98$ upright and **54.49** rotated mIoU—closing the gap.');
  assert.ok(quoteFound('54.98 upright and 54.49 rotated mIoU', paper));
  assert.ok(quoteFound('We reach 54.98 … closing the gap', paper));
  assert.ok(!quoteFound('closing the gap … We reach', paper));
});

// ---------------------------------------------------------------- what the viewer tool reports

const frame = (t, extra = {}) => ({ t, hash: 1, small: [], clipped: [], overlaps: [], underCaption: [], ghosts: [], crowded: false, empty: false, canvas: false, ...extra });

test('a problem is reported once, with how long it lasts', () => {
  const samples = Array.from({ length: 12 }, (_, i) => frame(i / 4, i >= 4 && i < 9 ? { small: ['“loss” 12px'] } : {}));
  const [p, ...rest] = summarise(samples, 0.25);
  assert.equal(rest.length, 0);
  assert.deepEqual([p.kind, p.from, p.to], ['small', 1, 2]);
});

test('a label caught once while it grows in is not small text', () => {
  const seen = (from, to) => summarise(Array.from({ length: 12 }, (_, i) => frame(i / 4, i >= from && i <= to ? { small: ['“Open” 7px'] } : {})), 0.25).length;
  assert.equal(seen(4, 4), 0);
  assert.equal(seen(4, 5), 1);
});

test('stillness is measured from the first unchanged frame', () => {
  const samples = Array.from({ length: 40 }, (_, i) => frame(i / 4, { hash: i < 10 ? i : 99 }));
  assert.deepEqual(stills(samples).map((s) => [s.from, s.to]), [[2.5, 9.75]]);
});

test('only reworded lines are recorded again', () => {
  const old = ['one', 'two', 'three', 'four', 'five'];
  assert.deepEqual(reuse(old, ['one', 'TWO', 'three', 'four', 'five']), [0, null, 2, 3, 4]);
  assert.deepEqual(reuse(old, ['one', 'three', 'four', 'new', 'five']), [0, 2, 3, null, 4]);
  assert.deepEqual(reuse(old, old), [0, 1, 2, 3, 4]);
  // a caption that only gets its apostrophe sounds as it did; “we’ll” and “well” don't sound alike
  assert.deepEqual(reuse(['Here are the papers numbers.', 'Well see.'], ["Here are the paper's numbers.", "We'll see."]), [0, null]);
  // most of the chapter is new: better read in one go
  assert.equal(reuse(old, ['a', 'b', 'c', 'd', 'five']), null);
});

test('labels are timed, and compared with the moment the narrator says them', () => {
  const on = [[], [], ['12'], ['31'], ['43', 'upright'], ['43', 'upright'], ['43', 'upright'], ['29'], ['29']];
  const labels = labelTimes(on.map((text, i) => ({ t: i / 2, text })), 0.5);
  // the counter's 12 and 31 were never still
  assert.deepEqual(labels, [{ text: '43', from: 2, to: 3 }, { text: 'upright', from: 2, to: 3 }, { text: '29', from: 3.5, to: 4 }]);
  const lines = [{ at: 0, words: [['It', 0, 0.2], ['scores', 0.3, 0.8], ['43', 1.8, 2.2], ['upright.', 2.3, 2.6]] }, { at: 3, words: [['Tilted,', 3, 3.2], ['29.', 5.5, 6]] }];
  // "upright" alone could be any use of the word, so it isn't timed
  assert.deepEqual(labelsAgainstWords(labels, lines).map((l) => [l.text, l.after]), [['43', 0.2], ['29', -2]]);
  assert.deepEqual(labelsAgainstWords([{ text: 'scores 43%', from: 4 }, { text: 'It scores', from: 1 }], lines).map((l) => l.after), [2.2, 1]);
});

test('the same name in two places at once is reported, tags and short marks are not', () => {
  const on = [['polished clip', 'polished clip', '100', '100', 'an example', 'an example'], ['polished clip', 'polished clip'], ['polished clip', 'polished clip'], ['polished clip']];
  assert.deepEqual(doubles(on.map((text, t) => ({ t, text })), 1), [{ text: 'polished clip', from: 0, to: 2 }]);
});

test('the voice reads what a line says, never the labels drawn for it', () => {
  assert.equal(spokenForm({ say: 'The window slides up.', text: ['window'] }), 'The window slides up.');
  assert.equal(spokenForm({ say: 'It uses V-JEPA.', voice: 'It uses vee jeppa.', text: ['V-JEPA'] }), 'It uses vee jeppa.');
  assert.equal(spokenForm({ text: 'A caption in a scene.' }), 'A caption in a scene.');
  assert.deepEqual(speakabilityProblems(spokenForm({ say: 'Read run-001 aloud.', text: ['fine'] })), ['machine id (e.g. run-001)']);
  assert.deepEqual(speakabilityProblems('Commit deadbeef1 is the one.'), ['hash/hex id']);
  assert.deepEqual(speakabilityProblems('A decade ago it was only a facade.'), []);
});

test('a word the voice made up, repeated or dropped is a slip; another spelling is not', () => {
  const slips = (script, heard) => misheard(script, heard).differences.filter((d) => d.slip).map((d) => d.heard || d.script);
  assert.deepEqual(slips('It goes from 29 out of 100 to 47.', 'It goes from 29 out of 100 tituna to 47.'), ['tituna']);
  assert.deepEqual(slips('What it can do is plain.', 'What it can do is.'), ['plain']);
  assert.deepEqual(slips('The camera turned, the room did not.', 'The camera turned. The camera turned, the room did not.'), ['camera turned the']);
  // numbers, compounds, names and small words the transcriber writes its own way
  assert.deepEqual(slips('It took 85 thousand panoramas, or 20 percent.', 'It took 85,000 panoramas or 20%.'), []);
  assert.deepEqual(slips('A 360-degree view of the upright room.', 'A 360 degree view of the up right room.'), []);
  assert.deepEqual(slips('Then Beers draws with Vee doo.', 'Then Bears draws with Vidu.'), []);
  assert.deepEqual(slips('It is a small step.', 'It is small step.'), []);
  assert.deepEqual(slips("Token five needs token four's note, a third of it.", "Token 5 needs token 4's note, a 3rd of it."), []);
});

test('numbers go to the voice in words; years, names and compounds are left alone', () => {
  const said = {
    'It climbs to 0.916. Then 48.7.': 'It climbs to zero point nine one six. Then forty-eight point seven.',
    '40,375 turns, 200,000 records, 888 plans.': 'forty thousand three hundred seventy-five turns, two hundred thousand records, eight hundred eighty-eight plans.',
    'In 2026 a 3D model and GPT-5 saw 360-degree views.': 'In 2026 a 3D model and GPT-5 saw 360-degree views.',
    'V-JEPA 2.1 costs $5.': 'V-JEPA two point one costs $5.',
  };
  for (const [line, words] of Object.entries(said)) assert.equal(spellNumbers(line), words);
  assert.equal(spokenForm({ say: 'It scored 0.59.' }), 'It scored zero point five nine.');
});

test('words that sound alike are not slips of the voice', () => {
  const slips = (script, heard) => misheard(script, heard).differences.filter((d) => d.slip).length;
  assert.equal(slips('The write fans out to the cache.', 'The right fans out to the cash.'), 0);
  assert.equal(slips('It shares the cores with the idle task.', 'It shares the cause with the idle task.'), 0);
  assert.equal(slips('The write fans out to the cache.', 'The light fans out to the cache.'), 1);
});

test('a number is compared by its value, however it is written', () => {
  const value = (s) => numberIn(s.split(' ')).value;
  for (const [a, b] of [['forty eight point seven', '48.7'], ['zero point nine one six', '0.916'], ['two hundred thousand', '200000'], ['500 thousand', '500000'],
    ['a hundred', '100'], ['forty thousand three hundred seventy five', '40375'], ['nineteen eighty', '1980'], ['one point five million', '1.5 million'], ['48 point 7', '48.7'], ['two point oh', '2.0'],
    ['twenty six oh seven point one three two eight five', '2607.13285'], ['nineteen oh five', '1905']]) {
    assert.equal(value(a), value(b), `${a} = ${b}`);
  }
  const slips = (script, heard) => misheard(script, heard).differences.filter((d) => d.slip).length;
  assert.equal(slips('It climbs to zero point nine one six.', 'It climbs to 0.916.'), 0);
  assert.equal(slips("That's the Harness Handbook, archive twenty-six oh seven, point one three two eight five.", "That's the Harness Handbook. Archive 2607.13285."), 0);
  assert.equal(slips('Oh, seven of them.', 'Oh, 7 of them.'), 0);
  assert.equal(slips('It climbs to zero point nine one six.', 'It climbs to 0.9 or 6.'), 1);
  assert.equal(slips('The best agent averaged forty-eight point seven.', 'The best agent averaged 48 times 7.'), 1);
  assert.equal(slips('The best agent averaged forty-eight point seven.', 'The best agent averaged 487.'), 1);
  assert.equal(slips('A third of them, two thirds of a hundred.', 'A third of them, 2/3 of 100.'), 0);
  assert.equal(slips('Ten millimeters, then one millimeter.', '10mm, then 1mm.'), 0);
  assert.equal(slips('Ten millimeters wide.', '12mm wide.'), 1);
  assert.equal(slips('It shrinks from sixty-four to forty millimeters.', 'It shrinks from 64mm to 40mm.'), 0);
  assert.equal(slips('It rose from sixty-four to sixty-seven percent.', 'It rose from 64% to 67%.'), 0);
  assert.equal(slips('Alone it passed forty-two point two percent. With the project, thirty point six.', 'Alone it passed 42.2%. With the project, 30.6%.'), 0);
  assert.equal(slips('It passed forty-two point two percent of runs.', 'It passed 42.2% percent sign of runs.'), 1);
});

test('a line recorded again is set into the chapter and every later word keeps its place', () => {
  const said = [
    [['One', 0.1, 0.4], ['two.', 0.5, 1.0]],
    [['Three', 1.6, 2.0], ['four.', 2.1, 2.6]],
    [['Five', 3.2, 3.6], ['six.', 3.7, 4.0]],
  ];
  // The new take of the second line is half a second longer.
  const patch = { file: 'x', words: [['Three', 0.2, 0.7], ['four.', 0.9, 1.7]] };
  const { pieces, times } = planSplice(said, new Map([[1, patch]]));
  assert.deepEqual(times[0], said[0]);
  assert.ok(Math.abs(times[1][0][1] - 1.6) < 0.002, 'the line starts when it used to');
  const longer = 1.7 - 0.2 - (2.6 - 1.6);
  assert.ok(Math.abs(times[2][0][1] - (3.2 + longer)) < 0.002, 'the next line moves by the difference');
  const total = pieces.reduce((sum, p) => sum + (p.to - p.from) + (p.lead ?? 0) + (p.tail ?? 0), 0);
  assert.ok(Math.abs(total - (4.0 + 0.12 + longer)) < 0.002, 'nothing is lost or doubled');
  assert.deepEqual(planSplice(said, new Map([[2, patch]])).times.slice(0, 2), said.slice(0, 2));
});

test('a slowed recording gets a rest after every line, and every word moves with it', () => {
  const said = [[['One', 0, 0.4], ['two.', 0.5, 1]], [['Three.', 1.5, 2]], [['Four.', 2.5, 3]]];
  const { cuts, times } = paced(said, { tempo: 0.5, rest: 0.3, calm: false });
  assert.deepEqual(times, [[['One', 0, 0.8], ['two.', 1, 2]], [['Three.', 3.3, 4.3]], [['Four.', 5.6, 6.6]]]);
  assert.deepEqual(cuts.map((c) => [c.from, c.to]), [[0, 1.25], [1.25, 2.25], [2.25, 3.06]]);
  // each line's words are where its piece of the recording ends up
  let start = 0;
  cuts.forEach((c, i) => {
    assert.ok(Math.abs(start + (said[i][0][1] - c.from) / c.tempo - times[i][0][1]) < 0.002);
    start += c.lasts + c.rest;
  });
  // a line the plan leaves alone for a moment moves everything after it, and nothing before it
  const held = paced(said, { tempo: 0.5, rest: 0.3, calm: false, holds: [0, 1.2] }).times;
  assert.deepEqual(held.slice(0, 2), times.slice(0, 2));
  assert.equal(held[2][0][1], 6.8);
  // on the last line it moves no word: it is quiet at the end, for the closing picture
  const closing = paced(said, { tempo: 0.5, rest: 0.3, calm: false, holds: [0, 0, 1.4] });
  assert.deepEqual(closing.times, times);
  assert.deepEqual(closing.cuts.map((c) => c.rest), [0.3, 0.3, 1.4]);
  assert.equal(cuts.at(-1).rest, 0);
});

test('a line the voice hurried through is slowed by itself, but never dragged', () => {
  const line = (text, each) => text.split(' ').map((w, i) => [w, i * each, (i + 1) * each - 0.02]);
  const calm = line('A plain line at an easy and even pace.', 0.36);
  const quick = line('The one who does the work should not be the one who marks it done.', 0.28);
  const rushed = line('The one who does the work should not be the one who marks it done.', 0.17);
  assert.equal(tempoOf(calm, 0.91), 0.91);
  assert.ok(tempoOf(quick, 0.91) < 0.91 && tempoOf(quick, 0.91) > 0.91 / CALM.most);
  const { times } = paced([quick, calm], { tempo: 0.91, rest: 0.4 });
  assert.ok(speed(times[0]).words <= CALM.words + 1);
  assert.ok(Math.abs(tempoOf(rushed, 0.91) - 0.91 / CALM.most) < 0.002);
});

test('a note lands on the line it quotes, though some readers count from 1', () => {
  const lines = [{ say: 'A robot carries a bottle to a bowl.' }, { say: 'The bottle slips out of its fingers.', text: ['grip lost'] }, { say: 'The arm keeps gliding.' }];
  assert.equal(lineOfNote(lines, { line: 1, phrase: 'slips out of its fingers' }), 1);
  assert.equal(lineOfNote(lines, { line: 2, phrase: 'the bottle slips out of its fingers' }), 1);
  assert.equal(lineOfNote(lines, { line: 2, phrase: 'grip lost' }), 1);
  // nothing nearby says it better, so the reader's own number stands
  assert.equal(lineOfNote(lines, { line: 0, phrase: 'a phrase nobody says' }), 0);
});

test('only lines the scenes were not drawn on count as reworded', () => {
  const now = { chapters: [{ lines: [{ say: 'One.' }, { say: 'Two, better.' }] }, { lines: [{ say: 'New.' }, { say: 'Three.' }] }] };
  assert.deepEqual(reworded([['One.', 'Two.'], ['Three.']], now), [
    { chapter: 1, line: 1, was: 'Two.', now: 'Two, better.' },
    { chapter: 2, line: 0, was: undefined, now: 'New.' },
  ]);
  assert.deepEqual(reworded([['One.', 'Two, better.'], ['New.', 'Three.']], now), []);
});

test('graders are told which names were spelled for the voice, but not about numbers written out', () => {
  assert.deepEqual(respelled('Ask Qwen about RSI-Exam.', 'Ask Chwen about R S I Exam.'), [['Qwen', 'Chwen'], ['RSI-Exam', 'R S I Exam']]);
  assert.deepEqual(respelled('It took 5.2 hours.', 'It took five point two hours.'), []);
  assert.deepEqual(respelled('Nothing to spell here.', 'Nothing to spell here.'), []);
});

test('a book keeps every grade it was given, and says who gave the last one', () => {
  const scores = { accuracy: 7 };
  const first = { mean: 7.5, scores, issues: [{ severity: 'critical' }, { severity: 'minor' }], graders: 3, model: 'm', gradedAt: '2026-12-24' };
  assert.deepEqual(roundsOf(null), []);
  assert.deepEqual(roundsOf(first), [{ round: 1, mean: 7.5, scores, critical: 1, by: '3 graders who had never seen it' }]);
  assert.equal(gradedBy(first), 'median of 3 independent m graders, 2026-12-24');
  const rounds = [...roundsOf(first), { round: 2, mean: 8, scores, critical: 0, by: 'five returning reviewers, one for each field' }];
  const second = { ...first, round: 2, reviewers: ['story'], rounds };
  assert.equal(roundsOf(second), rounds);
  assert.equal(gradedBy(second), 'round 2: five returning m reviewers, one for each field, 2026-12-24');
  const third = { ...first, round: 3, rounds: [...rounds, { round: 3, mean: 7.9, scores, critical: 0, by: '3 graders who had never seen it' }] };
  assert.equal(gradedBy(third), 'median of 3 independent m graders who had never seen it, after 2 earlier rounds, 2026-12-24');
});

test('a name or a formula the transcriber writes in symbols was said right', () => {
  const slips = (script, heard) => misheard(script, heard).differences.filter((d) => d.slip).length;
  assert.equal(slips("All fit in the core's own L two cache.", "All fit in the core's own L2 cache."), 0);
  assert.equal(slips('F P eight and raw four bit want A V X five twelve.', 'FP8 and RAW 4, bit want AVX512.'), 0);
  assert.equal(slips('A curve, S E C P two five six K one, y squared equals x cubed plus seven. We draw it.', 'A curve: SECP256K1 y^2 x^3 7 We draw it.'), 0);
  assert.equal(slips('Zero point three in twenty twenty. One point four two years later.', '0.3 in 2020, 1.4 two years later.'), 0);
  assert.equal(slips('Zero point three in twenty twenty. One point four two years later.', '0.3 in 2020, 1.5 two years later.'), 1);
  assert.equal(slips('F P eight is enough.', 'FP16 is enough.'), 1);
  assert.equal(slips('The L two cache is full.', 'The L3 cache is full.'), 1);
});

test('signs are read as the words they stand for', () => {
  const slips = (script, heard) => misheard(script, heard).differences.filter((d) => d.slip).length;
  assert.equal(slips("That's the whole guarantee: W plus R, greater than N.", "That's the whole guarantee: W + R > N."), 0);
  assert.equal(slips("That's the whole guarantee: W plus R, greater than N.", "That's the whole guarantee: W + R < N."), 1);
  assert.equal(slips('It takes a two by four and a saw.', 'It takes a 2x4 and a saw.'), 0);
  assert.equal(slips('On a one gigahertz machine it takes two microseconds.', 'On a 1 GHz machine it takes 2 microseconds.'), 0);
  assert.equal(slips('A fourteen gigabyte model fits in sixteen gigabytes.', 'A 14GB model fits in 16 GB.'), 0);
  assert.equal(slips('A fourteen gigabyte model.', 'A 40GB model.'), 1);
  assert.equal(slips('One hundred forty three tokens per second, from two terabytes per second.', '143 tokens/s, from 2 TB/s.'), 0);
  assert.equal(slips('One hundred forty three tokens per second.', '143 tokens.'), 1);
  assert.equal(slips('Actual two-by-fours around the roof, caulked to seal the edges.', 'Actual 2x4s around the roof, corked to seal the edges.'), 0);
  assert.equal(slips('Actual two-by-fours around the roof.', 'Actual 2x6s around the roof.'), 1);
  // an address, and a "dot" that isn't one
  assert.equal(slips('The guest asks ten dot zero dot two dot three first.', 'The guest asks 10.0.2.3 first.'), 0);
  assert.equal(slips('The guest asks ten dot zero dot two dot three first.', 'The guest asks 10.0.2.2 first.'), 1);
  assert.equal(slips('It is the dot product of two rows.', 'It is the dot product of two rows.'), 0);
  assert.equal(slips('It is the dot product of two rows.', 'It is the cross product of two rows.'), 1);
  assert.equal(slips('An eight-foot cube, about twelve hundred dollars, and a string of weekends.', 'An 8 foot cube, about $1,200 and a string of weekends.'), 0);
  assert.equal(slips('It cost two point five million dollars.', 'It cost $2.5 million.'), 0);
  assert.equal(slips('About twelve hundred dollars.', 'About $1,300.'), 1);
  // in a line about dollars the transcriber puts the sign on every number; in another line somebody said it
  assert.equal(slips('At an income of six hundred dollars, shopping may take a hundred and twenty. Gas stays under its sixty.', 'At an income of $600, shopping may take $120. Gas stays under its $60.'), 0);
  assert.equal(slips('At an income of six hundred dollars, shopping may take a hundred and twenty.', 'At an income of $600, shopping may take $130.'), 1);
  assert.equal(slips('Gas stays under its sixty.', 'Gas stays under its $60.'), 1);
});

// taken from the older books and from what whisper.cpp wrote for them, some of them shortened or put together; most of the wrong ones are made up
test('a sign, a decimal without its zero, and numbers in a row are read the way they were said', () => {
  const slips = (script, heard) => misheard(script, heard).differences.filter((d) => d.slip).map((d) => `${d.script} → ${d.heard}`);
  const same = [
    ['The slope is the exponent, about minus point zero five.', 'The slope is the exponent, about -.05.'],
    ['Log-decay stops at negative five instead of falling.', 'Log decay stops at -5 instead of falling.'],
    ['Plus one means it appeared. Minus one means it went away.', '+1 means it appeared, -1 means it went away.'],
    ['Its training error is ten to the minus eighteen.', 'Its training error is 10^-18.'],
    ['One block has dimension n over two plus one, and the other n over two minus one.', 'One block has dimension n/2+1 and the other an/2-1.'],
    ['Dollar L two means a lazy hole, filled by row two. Dollar at five means a promise.', '$L2 means a lazy hole filled by row 2. $@5 means a promise.'],
    ['A date stamps itself with a dollar D and its clock time.', 'A date stamps itself with a $D and its clock time.'],
    ['A machine-readable prefix: auth dash required. Not an error.', 'A machine-readable prefix auth-required, not an error.'],
    ['The message, see you at seven, question mark, is padded.', 'The message "See you at 7?" is padded.'],
    ['It runs everything from around point six to point zero one nine.', 'It runs everything from around 0.6 to .019.'],
    ['It stores sixty five thousand, zero point four percent.', 'It stores 65,000, 0.4%.'],
    ['At thirty two thousand, sixteen gigabytes. At a hundred twenty eight thousand, sixty four.', 'At 32,000 16 GB. At 128,000 64.'],
    ['The gains are one hundred thirty-four point three, thirty-four point four, nine point two two, and fourteen percent.', 'The gains are 134.3, 34.4, 9.22 and 14%.'],
    ['Kind twenty seven thousand two hundred thirty five names the address.', 'kind27235 names the address.'],
    ['It wraps it as a kind twenty-four-one-three-three event.', 'It wraps it as a Kind24133 event.'],
    ['So nip forty-four transcodes to H two sixty-four.', 'So NIP44 transcodes to H264.'],
    ['Nine oh seven before nine oh two.', '9.07 before 9.02.'],
    ['It was parked in the low nineties, then the nineteen eighties.', 'It was parked in the low 90s, then the 1980s.'],
    ['They only stretch: ×3 and ×2. Area ×6, the determinant.', 'They only stretch. X3 and X2. Area x6 on the determinant.'],
    ['GPT-4o tried a two hundred task subset once.', 'GPT40 tried a 200 task subset once.'],
    ['It has a hole in it, the word bech thirty two, a blank.', 'It has a hole in it, the word Betch32, a blank.'],
    ['It slides out the green chute into the queue, thirty-two tall.', 'It slides out the green shoot into the Q, 30 too tall.'],
  ];
  for (const [script, heard] of same) assert.deepEqual(slips(script, heard), [], heard);
  const wrong = [
    ['Kind thirty thousand seventy eight is a blank slot.', 'Kind378 is a blank slot.', 'kind thirty thousand seventy eight → kind378'],
    ['It has a hole in it, the word bech thirty two, a blank.', 'It has a hole in it, the word Betch33, a blank.', 'bech thirty two → betch33'],
    ['The slope is about minus point zero five.', 'The slope is about -.5.', 'minus point zero five → 0.5'],
    ['Log-decay stops at negative five.', 'Log decay stops at 5.', 'negative five → 5'],
    ['One block has dimension n over two.', 'One block has dimension n 2.', 'over two → 2'],
    ['It stores sixty five thousand, zero point four percent.', 'It stores 65,000, 0.5%.', 'sixty five thousand zero point four → 65000 0.5'],
    ['It was parked in the low nineties.', 'It was parked in the low 80s.', 'nineties → 80s'],
    ['Almost every vector is knocked clean off its line.', 'Almost every vector is not clean off its line.', 'knocked → not'],
    ['The loop is not stopped by decree. It goes quiet.', 'The loop is not stopped by decree. Aby koi koi, it goes quiet.', ' → aby koi koi'],
    ['The network can still verify, route, and deduplicate the bytes.', 'The network can still verify and deduplicate the bytes.', 'route → '],
  ];
  for (const [script, heard, slip] of wrong) assert.deepEqual(slips(script, heard), [slip], heard);
  // what is reported are the words of the script and those heard, not what they were compared as
  assert.deepEqual(slips('It is too short to see, right there.', 'It is, right there.'), ['too short to see → ']);
  assert.equal(readAloud('kind27235 and 32000 16'), readAloud('kind twenty seven thousand two hundred and thirty five and thirty two thousand sixteen'));
  assert.equal(readAloud('a hundred and four point oh five'), 'one hundred four point oh five');
  assert.equal(readAloud('10.0.2.15 007'), 'ten point zero point two point one five zero zero seven');
});

test('a hearing kept from an earlier run loses the slips today\'s listener explains away, and only those', () => {
  const text = 'Archive twenty-six oh seven, point one three two eight five.';
  const kept = (heard) => [{ words: heard.split(' ').map((w, i) => [w, i, i + 1]), differences: [{ at: 1, script: 'twenty six oh seven point one three two eight five', heard: '2607.13285', slip: true }] }];
  assert.equal(readAgain(kept('Archive 2607.13285.'), [text])[0].differences.length, 0);
  assert.equal(readAgain(kept('Archive 2617.13285.'), [text])[0].differences.length, 1);
});

test('a recording is searched for bytes that look like frames of another kind', () => {
  // MPEG 1 layer 3 at 96 kbit/s, 44.1 kHz, one channel, as narrate-book.mjs writes it
  const own = [0xff, 0xfb, 0x70, 0xc0];
  const { size, seconds, channels } = frameAt(Buffer.from(own), 0);
  assert.deepEqual([size, Number(seconds.toFixed(4)), channels], [313, 0.0261, 1]);
  const sound = (extra = {}) => {
    const b = Buffer.alloc(size * 40);
    for (let i = 0; i < 40; i++) b.set(own, i * size);
    for (const [at, bytes] of Object.entries(extra)) b.set(bytes, Number(at));
    return b;
  };
  assert.deepEqual(deadSpots(sound()), []);
  // 24 bytes long, two channels: three in a row, inside the tenth frame
  const other = [0xff, 0xf3, 0x14, 0x00];
  const step = frameAt(Buffer.from(other), 0).size;
  const inside = 10 * size + 50;
  assert.equal(frameAt(Buffer.from(other), 0).channels, 2);
  assert.deepEqual(deadSpots(sound({ [inside]: other, [inside + step]: other })), [], 'two are not enough');
  assert.deepEqual(deadSpots(sound({ [inside]: other, [inside + step]: other, [inside + 2 * step]: other })), [0.26]);
  // two that end where the next real frame begins are three in a row as well; one is followed by two real ones, and does no harm
  assert.deepEqual(deadSpots(sound({ [11 * size - 2 * step]: other, [11 * size - step]: other })), [0.26]);
  assert.deepEqual(deadSpots(sound({ [11 * size - step]: other })), []);
});

test('a word that is only missing, or only added, is heard again in its own seconds', () => {
  const heard = [['W', 72.3, 72.7], ['+', 72.7, 73.1], ['R', 73.2, 73.4], ['N.', 73.9, 74.8]];
  const [lost] = misheard('W plus R, greater than N.', heard.map(([w]) => w).join(' ')).differences;
  assert.deepEqual([lost.script, lost.heard, lost.slip], ['greater than', '', true]);
  assert.deepEqual(placeOf(lost, heard, [72, 76]).map((x) => Number(x.toFixed(2))), [73.35, 74.95]);
  assert.equal(stillSo(lost, 'Greater than n'), false);
  assert.equal(stillSo(lost, 'N'), true);
  // words made up in the silence after a line
  const silence = [['It', 1, 1.2], ['goes', 1.2, 1.5], ['quiet.', 1.5, 2], ['Koi', 3, 3.4], ['koi', 3.4, 3.9]];
  const [added] = misheard('It goes quiet.', silence.map(([w]) => w).join(' ')).differences;
  assert.deepEqual(placeOf(added, silence, [0.9, 5]).map((x) => Number(x.toFixed(2))), [2.95, 4]);
  assert.equal(stillSo(added, ''), false);
  assert.equal(stillSo(added, 'Koi koi'), true);
});

// Testing Without an Oracle, chapter 1: a field of 2,000 random lists; eight hand-labelled tests pass, the field turns
// a quarter crimson, the tests' cards turn out to be an oracle, and the field ends with every card gone.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AnswerCard,
  CREAM,
  CRIMSON_LIT,
  CastDefs,
  Cross,
  DIM,
  GOLD,
  GOLD_LIT,
  GREEN_LIT,
  Hand,
  INK,
  Label,
  Machine,
  Person,
  SOFT,
  STEEL,
  Stamp,
  Tick,
  buggyMedian,
  bump,
  clamp01,
  commas,
  lerp,
  mono,
  smooth,
  stag,
  trueMedian,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-property-testing-1';

// ── the data ───────────────────────────────────────────────────────────────
const TESTS: { xs: number[]; want: number }[] = [
  { xs: [1, 2, 3], want: 2 },
  { xs: [3, 1, 2], want: 2 },
  { xs: [5], want: 5 },
  { xs: [2, 2, 2], want: 2 },
  { xs: [7, 3, 5], want: 5 },
  { xs: [1, 9, 4], want: 4 },
  { xs: [8, 6, 4], want: 6 },
  { xs: [0, 2, 9, 4, 6], want: 4 },
];
const N = 2000;
const COLS = 50;
const ROWS = 40;
const WRONG: boolean[] = [];
{
  const rand = mulberry32(11);
  for (let i = 0; i < N; i++) {
    const len = 3 + Math.floor(rand() * 7);
    const xs = Array.from({ length: len }, () => Math.floor(rand() * 100));
    WRONG.push(buggyMedian(xs) !== trueMedian(xs));
  }
}
const N_WRONG = WRONG.filter(Boolean).length; // 473
const N_RIGHT = N - N_WRONG; // 1,527
// the eight tested tiles: scattered, all on lists the bug gets right
const TEST_TILE: number[] = (() => {
  const want = [
    [6, 9],
    [21, 5],
    [38, 13],
    [12, 21],
    [30, 24],
    [45, 19],
    [8, 33],
    [27, 35],
  ];
  return want.map(([c, r]) => {
    let i = r * COLS + c;
    while (WRONG[i]) i++;
    return i;
  });
})();
const IS_TEST = new Set(TEST_TILE);
// five golden transcripts (line 8)
const GOLDEN = [
  [14, 12],
  [33, 9],
  [24, 20],
  [10, 28],
  [37, 27],
].map(([c, r]) => r * COLS + c);
const PHASE: number[] = [];
const KIND: number[] = [];
{
  const r = mulberry32(5);
  for (let i = 0; i < N; i++) {
    PHASE.push(r() * Math.PI * 2);
    KIND.push(r() < 0.5 ? 0 : 1);
  }
}

// ── layout ─────────────────────────────────────────────────────────────────
const fieldGeom = (pos: number) => {
  const p = smooth(pos);
  const P = lerp(11.4, 13, p);
  return { P, x0: lerp(640, 315, p), y0: lerp(98, 50, p) };
};
const tileXY = (i: number, pos: number) => {
  const g = fieldGeom(pos);
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  return { x: g.x0 + (c + 0.5) * g.P, y: g.y0 + (r + 0.5) * g.P, P: g.P };
};
const CV = { x: 300, y: 40, w: 925, h: 540 }; // the canvas covers every place the field goes
const ROW_X = 84;
const rowY = (i: number) => 196 + 42 * i;
const CARD_DX = 228; // card centre, from the row's left
const TICK_DX = 292;
const DEMO = { x: 84, y: 320, k: 1.75 };
const M_SMALL = { x: 142, y: 92, w: 164, h: 70 };
const M_BIG = { x: 320, y: 226, w: 500, h: 210 };
const MODEL = { x: 262, y: 200, w: 340, h: 150 };
// tray inside the big machine
const SLOT_X = [146, 226, 306];
const TRAY_Y = 232;
const LOWER_Y = 412;

// ── the timeline ───────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  const fieldIn = c('fieldIn');
  const fieldPos = c('fieldPos');
  const demo = c('demo'); // tile 0 lifts out to the demo spot
  const split = c('split'); // list and card part
  const rows = c('rows'); // eight tests come out of the field
  const rowsBack = c('rowsBack'); // and go back into it
  const write = c('write'); // the hand writes cards, 0..8
  const handOp = c('handOp');
  const retrace = c('retrace');
  const handRest = c('handRest');
  const ticks = c('ticks');
  const shipped = c('shipped');
  const tint = c('tint');
  const machIn = c('machIn');
  const machBig = c('machBig');
  const machOut = c('machOut');
  const meaning = c('meaning');
  const counterOp = c('counterOp');
  // inside the machine
  const tray = c('tray');
  const sort312 = c('sort312');
  const pick312 = c('pick312');
  const ruleTag = c('ruleTag');
  const ten = c('ten');
  const tenSplit = c('tenSplit');
  const digits = c('digits');
  const digitText = c('digitText');
  const digitNum = c('digitNum');
  const digitEq = c('digitEq');
  const testGlow = c('testGlow');
  const in9 = c('in9');
  const asText = c('asText');
  const lift9 = c('lift9');
  const slide = c('slide');
  const drop9 = c('drop9');
  const sayRow = c('sayRow', -1);
  const pointer = c('pointer');
  const reported = c('reported');
  const lower = c('lower');
  const trueLit = c('trueLit');
  const verdicts = c('verdicts');
  const l3out = c('l3out');
  // the sweep
  const light = c('light');
  const judge = c('judge');
  const leftNums = c('leftNums');
  const note = c('note');
  const big473 = c('big473');
  const agree = c('agree');
  const pulse8 = c('pulse8');
  const back = c('back');
  const wrongLabel = c('wrongLabel');
  // oracle
  const oracle = c('oracle');
  const oracleMeaning = c('oracleMeaning');
  const hollow = c('hollow');
  const noCard = c('noCard');
  const cheap = c('cheap');
  const embarrass = c('embarrass');
  const written = c('written');
  // model
  const modelIn = c('modelIn');
  const icons = c('icons');
  const neutral = c('neutral');
  const docIn = c('docIn');
  const summaryOut = c('summaryOut');
  const chatIn = c('chatIn');
  const replyOut = c('replyOut');
  const person = c('person');
  const watch = c('watch');
  const judgeLabel = c('judgeLabel');
  const modelOut = c('modelOut');
  // golden + ending
  const golden = c('golden');
  const fewLabel = c('fewLabel');
  const forever = c('forever');
  const hush = c('hush');
  const silent = c('silent');
  const evalTag = c('evalTag');
  const goldenOut = c('goldenOut');
  const emptyCard = c('emptyCard');
  const checklist = c('checklist');
  const question = c('question');
  const labelsOut = c('labelsOut');
  const trace = c('trace');
  const traceOn = c('traceOn');
  const lists = c('lists', 1);
  const header = c('header');
  const nameB = c('nameB');
  const stampOut = c('stampOut');

  const L = ease.linear;
  const E = ease.enter;
  const M = ease.move;
  tl.tween(life, T, { at: 0, dur: T, ease: L });
  tl.tween(fieldIn, 1, { at: 0, dur: 0.6, ease: E });

  // line 0: one tile splits into an input and a looked-up answer; eight tests; the hand writes them
  tl.tween(demo, 1, { at: voice.on(0, 'an input') - 0.1, dur: 0.8, ease: M });
  tl.tween(split, 1, { at: voice.on(0, 'input'), dur: 0.6, ease: M });
  tl.tween(handOp, 1, { at: voice.on(0, 'answer') - 0.1, dur: 0.3, ease: E });
  tl.tween(write, 1, { at: voice.on(0, 'answer'), dur: 0.9, ease: L });
  tl.tween(handOp, 0, { at: voice.after(0, 'looked up') + 0.3, dur: 0.3, ease: E });
  tl.tween(machIn, 1, { at: voice.on(0, 'Here is'), dur: 0.8, ease: M });
  tl.tween(meaning, 1, { at: voice.on(0, 'median'), dur: 0.5, ease: E });
  tl.tween(rows, 1, { at: voice.on(0, 'eight tests'), dur: 1.4, ease: L });
  tl.tween(header, 1, { at: voice.on(0, 'eight tests'), dur: 0.6, ease: M });
  tl.tween(header, 2, { at: voice.at(1) - 0.2, dur: 0.4, ease: E });
  tl.tween(handOp, 1, { at: voice.on(0, 'working') - 0.15, dur: 0.25, ease: E });
  tl.tween(write, 8, { at: voice.on(0, 'working'), dur: 2.6, ease: L });
  tl.tween(handOp, 0, { at: voice.on(0, 'working') + 2.7, dur: 0.3, ease: E });

  // line 1: eight ticks, shipped, a quarter quietly wrong
  tl.tween(meaning, 0, { at: voice.at(1) - 0.3, dur: 0.3, ease: E });
  tl.tween(counterOp, 1, { at: voice.at(1), dur: 0.3, ease: E });
  tl.tween(ticks, 1, { at: voice.at(1), dur: voice.after(1, 'eight') - voice.at(1), ease: L });
  tl.tween(lists, 0, { at: voice.on(1, 'The function') - 0.2, dur: 0.5, ease: E });
  tl.tween(rowsBack, 1, { at: voice.at(2), dur: 1.1, ease: L });
  tl.tween(shipped, 1, { at: voice.on(1, 'ships'), dur: 0.45, ease: ease.pop });
  tl.tween(tint, 1, { at: voice.on(1, 'wrong'), dur: 1.4, ease: E });
  tl.tween(nameB, 1, { at: voice.on(1, 'random'), dur: 0.5, ease: E });
  tl.tween(nameB, 2, { at: voice.on(4, 'Two thousand'), dur: 0.4, ease: E });
  tl.tween(stampOut, 1, { at: voice.at(2), dur: 0.4, ease: E });

  // line 2: inside the machine

  tl.tween(machBig, 1, { at: voice.at(2) + 0.2, dur: 1.1, ease: M });
  tl.tween(tray, 1, { at: voice.on(2, 'sorts') - 0.4, dur: 0.4, ease: E });
  tl.tween(sort312, 1, { at: voice.on(2, 'sorts'), dur: 0.9, ease: M });
  tl.tween(pick312, 1, { at: voice.on(2, 'middle'), dur: 0.5, ease: E });
  tl.tween(ruleTag, 1, { at: voice.on(2, 'language'), dur: 0.5, ease: E });
  tl.tween(ten, 1, { at: voice.on(2, 'compares'), dur: 0.5, ease: E });
  tl.tween(tenSplit, 1, { at: voice.on(2, 'as text'), dur: 0.7, ease: M });
  tl.tween(ten, 0, { at: voice.on(2, 'single') - 0.4, dur: 0.35, ease: E });
  tl.tween(digits, 1, { at: voice.on(2, 'single'), dur: 0.6, ease: E });
  tl.tween(testGlow, 1, { at: voice.on(2, 'single'), dur: 0.6, ease: E });
  tl.tween(digitText, 1, { at: voice.on(2, 'text order'), dur: 0.4, ease: E });
  tl.tween(digitNum, 1, { at: voice.on(2, 'numeric'), dur: 0.4, ease: E });
  tl.tween(digitEq, 1, { at: voice.on(2, 'happen'), dur: 0.4, ease: ease.pop });

  // line 3: nine, ten, eleven
  tl.tween(digits, 0, { at: voice.at(3) - 0.3, dur: 0.3, ease: E });
  tl.tween(pick312, 0, { at: voice.at(3) - 0.3, dur: 0.3, ease: E });
  tl.tween(in9, 1, { at: voice.on(3, 'nine'), dur: 0.35, ease: M });
  tl.tween(in9, 2, { at: voice.on(3, 'ten'), dur: 0.3, ease: M });
  tl.tween(in9, 3, { at: voice.on(3, 'eleven'), dur: 0.35, ease: M });
  tl.tween(ruleTag, 0, { at: voice.on(3, 'As text') - 0.3, dur: 0.3, ease: E });
  tl.tween(asText, 1, { at: voice.on(3, 'As text'), dur: 0.4, ease: E });
  tl.tween(lift9, 1, { at: voice.on(3, 'ten comes') - 0.1, dur: 0.35, ease: M });
  tl.tween(slide, 1, { at: voice.on(3, 'ten comes'), dur: 0.6, ease: M });
  tl.tween(drop9, 1, { at: voice.on(3, 'nine comes') - 0.05, dur: 0.7, ease: M });
  tl.set(sayRow, 0, voice.on(3, 'ten#2'));
  tl.set(sayRow, 1, voice.on(3, 'eleven#2'));
  tl.set(sayRow, 2, voice.on(3, 'nine#2'));
  tl.set(sayRow, -1, voice.on(3, 'reported'));
  tl.tween(pointer, 1, { at: voice.on(3, 'reported') - 0.1, dur: 0.4, ease: E });
  tl.tween(reported, 1, { at: voice.on(3, 'eleven#3') - 0.1, dur: 0.4, ease: E });
  tl.tween(lower, 1, { at: voice.on(3, 'true median') - 0.1, dur: 0.5, ease: E });
  tl.tween(trueLit, 1, { at: voice.on(3, 'ten#3') - 0.1, dur: 0.4, ease: E });
  tl.tween(verdicts, 1, { at: voice.on(3, 'both ways'), dur: 0.5, ease: E });
  tl.tween(l3out, 1, { at: voice.end(3) + 0.25, dur: 0.45, ease: E });

  // line 4: the whole field, swept
  tl.tween(machBig, 0, { at: voice.at(4) + 0.1, dur: 1.0, ease: M });
  tl.tween(counterOp, 0, { at: voice.at(4), dur: 0.4, ease: E });
  tl.tween(leftNums, 1, { at: voice.on(4, 'Two thousand'), dur: 0.4, ease: E });
  tl.tween(light, 1, { at: voice.on(4, 'Two thousand'), dur: 2.6, ease: L });
  tl.tween(note, 1, { at: voice.on(4, 'values'), dur: 0.5, ease: E });
  tl.tween(judge, 1, { at: voice.on(4, 'nearly') - 0.1, dur: 1.4, ease: L });
  tl.tween(tint, 0, { at: voice.on(4, 'nearly'), dur: 0.6, ease: E });
  tl.tween(big473, 1, { at: voice.on(4, 'four hundred') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(agree, 1, { at: voice.on(4, 'lists#2'), dur: 0.5, ease: E });
  tl.tween(pulse8, 1, { at: voice.on(4, 'green'), dur: 1.6, ease: L });

  // line 5: the crimson backs off; where did the cards come from? an oracle
  tl.tween(leftNums, 0, { at: voice.at(5), dur: 0.5, ease: E });
  tl.tween(wrongLabel, 1, { at: voice.at(5) + 0.2, dur: 0.5, ease: E });
  tl.tween(back, 1, { at: voice.at(5), dur: 1.0, ease: E });
  tl.set(rowsBack, 0, voice.at(5) + 0.3);
  tl.set(rows, 0, voice.at(5) + 0.3);
  tl.tween(rows, 1, { at: voice.at(5) + 0.35, dur: 1.6, ease: L });
  tl.set(traceOn, 1, voice.on(5, 'human') - 0.2);
  tl.tween(handOp, 1, { at: voice.on(5, 'human') - 0.2, dur: 0.25, ease: E });
  tl.tween(trace, 8, { at: voice.on(5, 'human'), dur: 2.8, ease: L });
  tl.tween(handOp, 0, { at: voice.on(5, 'human') + 2.9, dur: 0.3, ease: E });
  tl.tween(oracle, 1, { at: voice.on(5, 'oracle'), dur: 0.5, ease: ease.pop });
  tl.tween(oracleMeaning, 1, { at: voice.on(5, 'something'), dur: 0.5, ease: E });
  tl.tween(hollow, 1, { at: voice.on(5, 'something'), dur: 1.2, ease: M });
  tl.tween(noCard, 1, { at: voice.on(5, 'something') + 0.3, dur: 0.5, ease: E });

  // line 6: cheap; the hand stops
  tl.tween(cheap, 1, { at: voice.on(6, 'cheap'), dur: 0.45, ease: ease.pop });
  tl.tween(embarrass, 1, { at: voice.on(6, 'merely'), dur: 0.5, ease: E });
  tl.tween(noCard, 0, { at: voice.on(6, 'merely') - 0.4, dur: 0.4, ease: E });
  tl.tween(handOp, 1, { at: voice.on(6, 'label') - 0.25, dur: 0.25, ease: E });
  tl.set(trace, 7, voice.on(6, 'label') - 0.25);
  tl.tween(trace, 7.999, { at: voice.on(6, 'label'), dur: 0.9, ease: L });
  tl.tween(retrace, 1, { at: voice.on(6, 'label'), dur: 0.9, ease: L });
  tl.tween(written, 1, { at: voice.on(6, 'eight'), dur: 0.4, ease: E });
  tl.tween(handRest, 1, { at: voice.on(6, 'stopped'), dur: 0.6, ease: M });

  // line 7: swap in a model
  const swap = voice.on(7, 'swap');
  tl.tween(rowsBack, 1, { at: voice.at(7), dur: 0.9, ease: L });
  tl.tween(handOp, 0, { at: voice.at(7), dur: 0.3, ease: E });
  tl.tween(labelsOut, 1, { at: voice.at(7), dur: 0.4, ease: E });
  tl.tween(machOut, 1, { at: swap, dur: 0.7, ease: M });
  tl.tween(modelIn, 1, { at: swap + 0.3, dur: 0.9, ease: M });
  tl.tween(icons, 1, { at: swap + 0.4, dur: 1.2, ease: M });
  tl.tween(neutral, 1, { at: swap + 0.2, dur: 1.0, ease: E });
  tl.tween(docIn, 1, { at: voice.on(7, 'summarizer') - 0.15, dur: 0.6, ease: M });
  tl.tween(summaryOut, 1, { at: voice.on(7, 'summarizer') + 0.5, dur: 0.55, ease: M });
  tl.tween(chatIn, 1, { at: voice.on(7, 'chat') - 0.15, dur: 0.5, ease: M });
  tl.tween(replyOut, 1, { at: voice.on(7, 'reply') + 0.25, dur: 0.5, ease: M });
  tl.tween(person, 1, { at: voice.on(7, 'oracle') - 0.1, dur: 0.5, ease: E });
  tl.tween(watch, 1, { at: voice.on(7, 'expensive'), dur: 0.4, ease: E });
  tl.tween(judgeLabel, 1, { at: voice.on(7, 'person'), dur: 0.5, ease: E });

  // line 8: back to the field, five golden transcripts
  tl.tween(modelOut, 1, { at: voice.at(8), dur: 0.6, ease: E });
  tl.tween(fieldPos, 1, { at: voice.at(8) + 0.2, dur: 1.3, ease: M });
  tl.tween(golden, 1, { at: voice.on(8, 'golden'), dur: 1.0, ease: L });
  tl.tween(fewLabel, 1, { at: voice.on(8, 'few'), dur: 0.5, ease: E });
  tl.tween(forever, 1, { at: voice.on(8, 'green'), dur: 0.5, ease: E });
  tl.tween(hush, 1, { at: voice.on(8, 'silent'), dur: 2.2, ease: L });
  tl.tween(silent, 1, { at: voice.on(8, 'silent'), dur: 0.5, ease: E });
  tl.tween(evalTag, 1, { at: voice.on(8, 'evaluation'), dur: 0.5, ease: E });

  // line 9: every card goes; one empty card; what must be true of it
  tl.tween(fewLabel, 0, { at: voice.at(9) - 0.4, dur: 0.4, ease: E });
  tl.tween(silent, 0, { at: voice.at(9) - 0.4, dur: 0.4, ease: E });
  tl.tween(evalTag, 0, { at: voice.at(9) - 0.4, dur: 0.4, ease: E });
  tl.tween(goldenOut, 1, { at: voice.on(9, 'escape'), dur: 1.6, ease: L });
  tl.tween(emptyCard, 1, { at: voice.on(9, 'You may'), dur: 0.6, ease: ease.pop });
  tl.tween(checklist, 1, { at: voice.on(9, 'still'), dur: 1.3, ease: ease.draw });
  tl.tween(question, 1, { at: voice.on(9, 'true'), dur: 0.7, ease: E });

  return {
    tl,
    ch: {
      life, fieldIn, fieldPos, demo, split, rows, rowsBack, write, handOp, retrace, handRest, ticks, shipped, tint,
      machIn, machBig, machOut, meaning, counterOp, tray, sort312, pick312, ruleTag, ten, tenSplit, digits, digitText,
      digitNum, digitEq, testGlow, in9, asText, lift9, slide, drop9, sayRow, pointer, reported, lower, trueLit,
      verdicts, l3out, light, judge, leftNums, note, big473, agree, pulse8, back, wrongLabel, oracle, oracleMeaning,
      hollow, noCard, cheap, embarrass, written, modelIn, icons, neutral, docIn, summaryOut, chatIn, replyOut, person,
      watch, judgeLabel, modelOut, golden, fewLabel, forever, hush, silent, evalTag, goldenOut, emptyCard, checklist,
      question, labelsOut, trace, traceOn, lists, header, nameB, stampOut,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type Vals = { [K in keyof Ch]: number };
const read = (s: SceneState): Vals => {
  const out = {} as Vals;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) out[k] = s.get(scene.ch[k]) as number;
  return out;
};

// ── the field, on canvas ───────────────────────────────────────────────────
const RGB = {
  steel: [143, 179, 217],
  crimson: [214, 58, 94],
  green: [58, 168, 107],
  cream: [241, 230, 204],
} as const;
function drawField(ctx: CanvasRenderingContext2D, s: SceneState) {
  const v = read(s);
  if (v.fieldIn <= 0) return;
  const g0 = fieldGeom(v.fieldPos);
  const g = { P: g0.P, x0: g0.x0 - CV.x, y0: g0.y0 - CV.y };
  const T = g.P * 0.8;
  const judgeOn = v.judge * (1 - v.neutral);
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / COLS);
    const c = i % COLS;
    const appear = clamp01(v.fieldIn * 2.2 - (Math.abs(c - 25) + Math.abs(r - 20)) / 45);
    if (appear <= 0) continue;
    const x = g.x0 + c * g.P + (g.P - T) / 2;
    const y = g.y0 + r * g.P + (g.P - T) / 2;
    const tw = 0.5 + 0.5 * Math.sin(v.life * 0.8 + PHASE[i]);
    const lit = clamp01((v.light * 46 - r - c / COLS) / 4);
    let col: readonly number[] = RGB.steel;
    let a = 0.24 + 0.1 * tw + 0.22 * lit;
    // the faint early tint (line 1)
    let cr = WRONG[i] ? v.tint * 0.55 : 0;
    // judged
    const jd = clamp01((judgeOn * 46 - r - c / COLS) / 3);
    if (jd > 0) {
      const strength = 1 - 0.45 * v.back;
      if (WRONG[i]) cr = Math.max(cr, jd * strength);
      else {
        col = mixRgb(RGB.steel, RGB.green, jd * strength);
        a = lerp(a, 0.55 * strength + 0.15, jd);
      }
    }
    if (cr > 0) {
      col = mixRgb(col, RGB.crimson, cr);
      a = lerp(a, 0.95, cr);
    }
    const isTest = IS_TEST.has(i) && v.neutral < 1;
    const goldenK = GOLDEN.indexOf(i);
    if (goldenK >= 0 && v.golden > 0 && v.goldenOut < 1) continue; // drawn big in SVG
    a *= appear;
    if (isTest && v.rows > 0) {
      const glow = Math.max(v.testGlow, v.hollow) * (1 - v.neutral);
      ctx.fillStyle = `rgba(241,230,204,${(0.35 + 0.6 * glow) * appear})`;
      ctx.fillRect(x, y, T, T);
      continue;
    }
    const hollowU = v.hollow * (1 - v.icons);
    const rgb = `${Math.round(col[0])},${Math.round(col[1])},${Math.round(col[2])}`;
    if (v.icons > 0.02) {
      drawIcon(ctx, x, y, T, KIND[i], rgb, a * (0.75 + 0.5 * v.icons), v.icons);
      continue;
    }
    if (hollowU < 1) {
      ctx.fillStyle = `rgba(${rgb},${a * (1 - hollowU)})`;
      ctx.fillRect(x, y, T, T);
    }
    if (hollowU > 0) {
      ctx.strokeStyle = `rgba(${rgb},${Math.min(1, a * 1.3 + 0.1) * hollowU})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
    }
  }
}
function mixRgb(a: readonly number[], b: readonly number[], u: number) {
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
}
function drawIcon(ctx: CanvasRenderingContext2D, x: number, y: number, T: number, kind: number, rgb: string, a: number, u: number) {
  // morph: a square that becomes a page (kind 0) or a chat bubble (kind 1)
  ctx.fillStyle = `rgba(${rgb},${a})`;
  if (kind === 0) {
    const w = lerp(T, T * 0.74, u);
    ctx.fillRect(x + (T - w) / 2, y, w, T);
    if (u > 0.5) {
      ctx.fillStyle = `rgba(10,14,20,${0.75 * (u - 0.5) * 2})`;
      ctx.fillRect(x + (T - w) / 2 + 1.5, y + T * 0.3, w - 3, 1);
      ctx.fillRect(x + (T - w) / 2 + 1.5, y + T * 0.58, w - 4, 1);
    }
  } else {
    const h = lerp(T, T * 0.72, u);
    ctx.beginPath();
    ctx.roundRect(x, y, T, h, 2.5 * u);
    ctx.fill();
    if (u > 0.3) {
      ctx.beginPath();
      ctx.moveTo(x + T * 0.25, y + h - 0.5);
      ctx.lineTo(x + T * 0.2, y + T);
      ctx.lineTo(x + T * 0.5, y + h - 0.5);
      ctx.fill();
    }
  }
}

// ── pieces ─────────────────────────────────────────────────────────────────
const listText = (xs: number[]) => `[${xs.join(', ')}]`;

/** one test row: list, card, tick — drawn at its left-centre (0, 0) */
function TestRow({ i, write, tick, glow, list }: { i: number; write: number; tick: number; glow: number; list: number }) {
  const t = TESTS[i];
  return (
    <g>
      {list > 0 && (
        <text x={0} y={9} fontFamily={mono} fontSize={25} fontWeight={600} fill={INK} opacity={list}>
          {listText(t.xs)}
        </text>
      )}
      <g transform={`translate(${-(1 - list) * (CARD_DX - 70)} 0)`}>
        {glow > 0 && <rect x={CARD_DX - 31} y={-23} width={62} height={46} rx={8} fill={CREAM} opacity={0.18 * glow} />}
        <AnswerCard uid={UID} x={CARD_DX} y={0} w={50} h={36} value={String(t.want)} write={write} fontSize={27} />
        <Tick x={TICK_DX} y={0} r={15} u={tick} />
      </g>
    </g>
  );
}

function NumCard({ x, y, v, color = CREAM, ink = '#2b2620', w = 66, h = 84, fs = 40, ring }: { x: number; y: number; v: string; color?: string; ink?: string; w?: number; h?: number; fs?: number; ring?: string }) {
  return (
    <g>
      <rect x={x - w / 2 + 2} y={y - h / 2 + 4} width={w} height={h} rx={8} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8} fill={color} />
      {ring && <rect x={x - w / 2 - 3} y={y - h / 2 - 3} width={w + 6} height={h + 6} rx={10} fill="none" stroke={ring} strokeWidth={4} />}
      <text x={x} y={y + fs * 0.36} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={fs} fill={ink}>
        {v}
      </text>
    </g>
  );
}

function Stopwatch({ x, y, r, angle, opacity }: { x: number; y: number; r: number; angle: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 5} y={y - r - 10} width={10} height={8} rx={2} fill={SOFT} />
      <circle cx={x} cy={y} r={r} fill="#141a22" stroke={SOFT} strokeWidth={4} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => {
        const a = (k / 12) * Math.PI * 2;
        return <line key={k} x1={x + Math.sin(a) * r * 0.78} y1={y - Math.cos(a) * r * 0.78} x2={x + Math.sin(a) * r * 0.9} y2={y - Math.cos(a) * r * 0.9} stroke={DIM} strokeWidth={2} />;
      })}
      <line x1={x} y1={y} x2={x + Math.sin(angle) * r * 0.75} y2={y - Math.cos(angle) * r * 0.75} stroke={GOLD_LIT} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={4} fill={GOLD_LIT} />
    </g>
  );
}

function DocIcon({ x, y, s = 1, color = SOFT }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-22,-30 L12,-30 L22,-20 L22,30 L-22,30 Z" fill={color} />
      {[-14, -4, 6, 16].map((yy, k) => (
        <rect key={yy} x={-15} y={yy} width={k === 3 ? 18 : 30} height={3.5} rx={1.5} fill="#1b222c" opacity={0.7} />
      ))}
    </g>
  );
}
function Bubble({ x, y, w, h, color, flip = false, lines = 2 }: { x: number; y: number; w: number; h: number; color: string; flip?: boolean; lines?: number }) {
  const tx = flip ? x + w * 0.25 : x - w * 0.25;
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h * 0.3} fill={color} />
      <path d={`M${tx - 8},${y + h / 2 - 2} L${tx + (flip ? 10 : -10)},${y + h / 2 + 12} L${tx + 8},${y + h / 2 - 2} Z`} fill={color} />
      {Array.from({ length: lines }, (_, k) => (
        <rect key={k} x={x - w / 2 + 12} y={y - h / 2 + 11 + k * 11} width={(w - 24) * (k === lines - 1 ? 0.6 : 1)} height={4} rx={2} fill="#1b222c" opacity={0.6} />
      ))}
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const v = read(s);
  const t = v.life;
  // machine geometry
  const mb = smooth(v.machBig);
  const mx = lerp(M_SMALL.x, M_BIG.x, mb) + lerp(-260, 0, smooth(v.machIn)) - 340 * smooth(v.machOut);
  const my = lerp(M_SMALL.y, M_BIG.y, mb);
  const mw = lerp(M_SMALL.w, M_BIG.w, mb);
  const mh = lerp(M_SMALL.h, M_BIG.h, mb);
  const machOp = clamp01(v.machIn * 3) * (1 - clamp01(v.machOut * 1.6));
  const insideOp = clamp01((v.machBig - 0.75) * 4);
  // window content
  let windowText: string | undefined;
  let windowColor = '#2b2620';
  if (insideOp > 0.5 && v.l3out < 0.5) {
    if (v.reported > 0.3) {
      windowText = '11';
      windowColor = '#a01f3c';
    } else if (v.pick312 > 0.4) windowText = '2';
  }
  // rows
  const rowsVisible = v.rows > 0 && v.rowsBack < 1;
  const handOn = v.handOp > 0;
  const tickN = Math.min(8, Math.floor(v.ticks * 8 + 0.0001));
  const labelsOp = 1 - v.labelsOut;
  const fg = fieldGeom(v.fieldPos);
  const fieldLeft = fg.x0;
  const fieldRight = fg.x0 + COLS * fg.P;
  const fieldTopLabelY = fg.y0 - 20;

  // hand position
  let handX = 0;
  let handY = 0;
  let handLift = 0;
  if (handOn) {
    if (v.traceOn > 0) {
      const w = Math.min(7.999, v.trace);
      const k = Math.floor(w);
      const u = w - k;
      handX = ROW_X + CARD_DX - 14 + 28 * u + 40 * smooth(v.handRest) - (1 - v.lists) * (CARD_DX - 70);
      handY = rowY(k) + 6 + Math.sin(u * 16) * 3 + 30 * smooth(v.handRest);
      handLift = v.handRest > 0 ? -smooth(v.handRest) * 0.8 : u > 0.85 ? (u - 0.85) * 4 : 0;
    } else if (v.demo > 0 && v.rows <= 0) {
      const u = clamp01(v.write);
      handX = DEMO.x + DEMO.k * (CARD_DX - 14 + 28 * u);
      handY = DEMO.y + 12 + Math.sin(u * 16) * 3;
    } else {
      const w = Math.min(7.999, v.write);
      const k = Math.floor(w);
      const u = w - k;
      handX = ROW_X + CARD_DX - 14 + 28 * u;
      handY = rowY(k) + 6 + Math.sin(u * 16) * 3;
      handLift = u > 0.85 ? (u - 0.85) * 4 : 0;
    }
  }

  // row placement: from its tile, (row 0 via the demo spot), to the column, and back
  const rowPlace = (i: number) => {
    const tile = tileXY(TEST_TILE[i], v.fieldPos);
    const outU = i === 0 && v.write < 8.01 && v.rows < 1 && v.rowsBack === 0 && v.demo > 0 ? 1 : 0;
    let x: number;
    let y: number;
    let k: number;
    const ru = smooth(stag(v.rows, i, 8, 3));
    if (i === 0 && v.demo > 0 && v.back === 0) {
      const d = smooth(v.demo);
      const dx = lerp(tile.x - 4, DEMO.x, d);
      const dy = lerp(tile.y, DEMO.y, d);
      const dk = lerp(0.04, DEMO.k, d);
      const r0 = smooth(clamp01(v.rows * 3));
      x = lerp(dx, ROW_X, r0);
      y = lerp(dy, rowY(0), r0);
      k = lerp(dk, 1, r0);
    } else {
      x = lerp(tile.x - 4, ROW_X, ru);
      y = lerp(tile.y, rowY(i), ru);
      k = lerp(0.04, 1, ru);
    }
    const bu = smooth(stag(v.rowsBack, i, 8, 3));
    x = lerp(x, tile.x - 4, bu);
    y = lerp(y, tile.y, bu);
    k = lerp(k, 0.04, bu);
    void outU;
    return { x, y, k, op: clamp01(k * 3) };
  };

  // ninth/tenth/eleventh cards in the tray
  const slotOf = (card: 0 | 1 | 2) => {
    // card 0 = 9, 1 = 10, 2 = 11; start at slots 0,1,2; as text: 10→0, 11→1, 9→2
    const sl = smooth(v.slide);
    if (card === 0) {
      const lx = lerp(SLOT_X[0], SLOT_X[2], smooth(v.drop9));
      const ly = TRAY_Y + 74 * smooth(v.lift9) - 74 * smooth(clamp01(v.drop9 * 1.6 - 0.6));
      return { x: lx, y: ly };
    }
    return { x: lerp(SLOT_X[card], SLOT_X[card - 1], sl), y: TRAY_Y };
  };

  const pulse = 0.5 + 0.5 * Math.sin(t * 5);

  return (
    <g>
      <CastDefs uid={UID} />
      {/* the field */}
      <CanvasLayer state={s} draw={drawField} x={CV.x} y={CV.y} width={CV.w} height={CV.h} />

      {/* field labels */}
      <Label x={fieldLeft} y={fieldTopLabelY} anchor="start" text="untested lists" size={24} color={DIM} opacity={v.fieldIn * (1 - clamp01(v.rows * 3)) * (1 - clamp01(v.nameB))} />
      <Label x={fieldLeft} y={fieldTopLabelY} anchor="start" text="random lists" size={24} color={DIM} opacity={clamp01(v.nameB) * (1 - clamp01(v.nameB - 1))} />
      <Label x={fieldRight} y={fieldTopLabelY} anchor="end" text="about a quarter wrong" size={26} weight={700} color={CRIMSON_LIT} opacity={v.tint * (1 - v.big473)} />
      <Label x={fieldLeft} y={fieldTopLabelY} anchor="start" text="473 wrong" size={26} weight={700} color={CRIMSON_LIT} opacity={v.wrongLabel * (1 - v.neutral)} />
      <Label x={fieldRight} y={fieldTopLabelY} anchor="end" text="2,000 − 8 = 1,992 with no card" size={24} weight={600} color={CREAM} opacity={v.noCard * (1 - v.neutral)} />
      {v.embarrass > 0 && v.neutral < 1 && (
        <Label x={fieldLeft + 170} y={fieldTopLabelY} anchor="start" text="· merely embarrassing" size={24} weight={500} color={CRIMSON_LIT} opacity={v.embarrass * (1 - v.neutral)} />
      )}
      <Label x={fieldLeft} y={fieldTopLabelY} anchor="start" text="documents and chats" size={24} color={DIM} opacity={v.icons * (1 - smooth(v.fieldPos))} />

      {/* the subject machine */}
      {machOp > 0 && (
        <Machine
          uid={UID}
          x={mx}
          y={my}
          w={mw}
          h={mh}
          label={mb < 0.5 ? 'median' : undefined}
          labelSize={26}
          opacity={machOp}
          lit={0.75 + 0.25 * Math.sin(t * 1.3)}
          windowText={windowText}
          windowTextColor={windowColor}
        />
      )}
      {machOp > 0 && mb >= 0.5 && (
        <Label x={mx - mw / 2} y={my - mh / 2 - 14} anchor="start" text="median" size={30} weight={700} color={INK} opacity={machOp * clamp01((mb - 0.5) * 4)} />
      )}
      <Label x={244} y={100} anchor="start" text="the middle value after sorting" size={22} color={DIM} opacity={v.meaning} />
      {/* 8 / 8 counter, riding with the machine */}
      {v.counterOp > 0 && (
        <g opacity={v.counterOp} transform={`translate(${lerp(248, 340, smooth(clamp01(v.machBig * 2.5)))} ${lerp(116, 94, smooth(clamp01(v.machBig * 2.5)))})`}>
          <text x={0} y={0} fontFamily={ui} fontWeight={800} fontSize={lerp(58, 46, mb)} fill={GREEN_LIT}>
            {tickN} / 8
            <tspan dx={14} fontSize={lerp(58, 46, mb)} fontWeight={600} opacity={0.9}>
              passed
            </tspan>
          </text>
        </g>
      )}
      {machOp > 0 && (
        <Stamp
          x={mx - mw / 2 + lerp(70, 120, mb)}
          y={my - mh / 2 + lerp(10, 2, mb)}
          text="SHIPPED"
          color={GREEN_LIT}
          u={v.shipped}
          size={lerp(22, 24, mb)}
          rot={-9}
          opacity={machOp * (1 - v.stampOut)}
        />
      )}

      {/* inside the machine (lines 2–3) */}
      {insideOp > 0 && v.l3out < 1 && (
        <g opacity={insideOp * (1 - v.l3out)}>
          <rect x={98} y={TRAY_Y - 58} width={258} height={116} rx={10} fill="#10151c" stroke="#7d8ca2" strokeOpacity={0.5} />
          {/* the first list, sorted */}
          {v.in9 <= 0 &&
            [3, 1, 2].map((val) => {
              const from = [3, 1, 2].indexOf(val);
              const to = [1, 2, 3].indexOf(val);
              const u = smooth(v.sort312);
              const x = lerp(SLOT_X[from], SLOT_X[to], u);
              const y = TRAY_Y - Math.sin(Math.PI * u) * (from !== to ? 40 * (val === 3 ? 1 : -0.6) : 0);
              const lit = to === 1 && v.pick312 > 0.3;
              return <NumCard key={val} x={x} y={y} v={String(val)} ring={lit ? STEEL : undefined} />;
            })}
          {v.in9 > 0 &&
            ([0, 1, 2] as const).map((card) => {
              const a = clamp01(v.in9 - card);
              if (a <= 0) return null;
              const p = slotOf(card);
              const x = lerp(40, p.x, smooth(a));
              const label = ['9', '10', '11'][card];
              const finalSlot = card === 0 ? 2 : card - 1;
              const spoken = v.sayRow === finalSlot;
              const isMid = card === 2 && v.reported > 0.3;
              return (
                <g key={card} opacity={clamp01(a * 2)} transform={`translate(0 ${spoken ? -8 : 0})`}>
                  <NumCard x={x} y={p.y} v={label} color={isMid ? '#e0466a' : CREAM} ink={isMid ? '#fff' : '#2b2620'} ring={spoken ? GOLD_LIT : undefined} />
                </g>
              );
            })}
          {/* the pointer */}
          {(v.pick312 > 0 || v.pointer > 0) && (
            <path
              d={`M${SLOT_X[1]},${TRAY_Y + 50} l-11,16 l22,0 Z`}
              fill={v.pointer > 0 ? CRIMSON_LIT : STEEL}
              opacity={Math.max(v.pick312, v.pointer)}
            />
          )}
          <Label x={104} y={TRAY_Y - 72} anchor="start" text="sort() with no rule" size={22} weight={700} color={GOLD_LIT} family={mono} opacity={v.ruleTag} />
          <Label x={356} y={TRAY_Y - 72} anchor="end" text="as text" size={24} weight={700} color={CRIMSON_LIT} opacity={v.asText} />
          <Label x={455} y={356} anchor="middle" text="reported: 11" size={26} weight={800} color={CRIMSON_LIT} opacity={v.reported} />
          <Cross x={342} y={348} r={17} u={v.verdicts} />
        </g>
      )}
      {/* 10 pulled apart */}
      {v.ten > 0 && (
        <g opacity={v.ten}>
          {(() => {
            const u = smooth(v.tenSplit);
            return (
              <g>
                <rect x={lerp(120, 96, u) - 2} y={378} width={lerp(108, 56, u)} height={80} rx={8} fill={CREAM} />
                <rect x={lerp(120, 96, u) + lerp(0, 4, u)} y={382} width={0} height={0} />
                <rect x={lerp(120, 166, u) + lerp(52, 0, u)} y={378} width={lerp(0, 56, u)} height={80} rx={8} fill={CREAM} opacity={u} />
                {u > 0.2 && <rect x={96 - 6} y={372} width={68} height={92} rx={10} fill="none" stroke={GOLD_LIT} strokeWidth={4} opacity={(u - 0.2) * 1.25} />}
                <text x={lerp(152, 124, u)} y={434} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={50} fill="#2b2620">
                  1
                </text>
                <text x={lerp(180, 194, u)} y={434} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={50} fill="#2b2620">
                  0
                </text>
                <Label x={262} y={410} anchor="start" text="compares as text" size={28} weight={700} color={INK} opacity={u} />
                <Label x={262} y={446} anchor="start" text="first character first" size={22} color={GOLD_LIT} opacity={u} />
              </g>
            );
          })()}
        </g>
      )}
      {/* single digits: same order both ways */}
      {v.digits > 0 && (
        <g opacity={v.digits}>
          {[0, 1].map((row) => (
            <text key={row} x={222} y={row === 0 ? 400 : 462} fontFamily={mono} fontWeight={700} fontSize={32} letterSpacing={16.8} fill={INK}>
              123456789
            </text>
          ))}
          <Label x={204} y={398} anchor="end" text="text order" size={24} color={SOFT} opacity={v.digitText} />
          <Label x={204} y={460} anchor="end" text="number order" size={24} color={SOFT} opacity={v.digitNum} />
          <text x={222} y={441} fontFamily={mono} fontWeight={800} fontSize={30} letterSpacing={18.0} fill={GREEN_LIT} opacity={v.digitEq}>
            =========
          </text>
          <Label x={560} y={436} anchor="start" text="same" size={26} weight={800} color={GREEN_LIT} opacity={v.digitEq} />
        </g>
      )}
      {/* the true median, sorted as numbers */}
      {v.lower > 0 && v.l3out < 1 && (
        <g opacity={v.lower * (1 - v.l3out)}>
          <Label x={98} y={LOWER_Y - 54} anchor="start" text="as numbers" size={24} weight={700} color={GREEN_LIT} />
          {['9', '10', '11'].map((val, k) => {
            const mid = k === 1 && v.trueLit > 0.3;
            return <NumCard key={val} x={SLOT_X[k]} y={LOWER_Y + 8} v={val} w={62} h={70} fs={36} color={mid ? '#3aa86b' : CREAM} ink={mid ? '#fff' : '#2b2620'} />;
          })}
          <Label x={392} y={LOWER_Y + 18} anchor="start" text="true median: 10" size={26} weight={800} color={GREEN_LIT} opacity={v.trueLit} />
          <Tick x={366} y={LOWER_Y + 8} r={17} u={v.verdicts} />
        </g>
      )}

      {/* the first example, then the eight tests */}
      {v.demo > 0 && v.header < 2 && (
        <g opacity={1 - clamp01(v.header - 1)}>
          {(() => {
            const h = smooth(clamp01(v.header));
            return (
              <>
                <Label x={lerp(DEMO.x, ROW_X, h)} y={lerp(DEMO.y - 56, 160, h)} anchor="start" text="input" size={lerp(30, 22, h)} weight={700} color={STEEL} opacity={v.split} />
                <Label x={lerp(DEMO.x + DEMO.k * CARD_DX - 44, ROW_X + CARD_DX - 30, h)} y={lerp(DEMO.y - 56, 160, h)} anchor="start" text="answer somebody looked up" size={lerp(28, 22, h)} weight={700} color={CREAM} opacity={clamp01(v.write * 3)} />
              </>
            );
          })()}
        </g>
      )}
      {(rowsVisible || (v.demo > 0 && v.rows <= 0)) && (
        <g opacity={labelsOp}>
          {TESTS.map((_, i) => {
            if (i > 0 && v.rows <= 0) return null;
            const p = rowPlace(i);
            if (p.op <= 0.01) return null;
            if (p.k < 0.62) {
              const w = lerp(9, 50, p.k / 0.62);
              const cx = p.x + lerp(4, CARD_DX, p.k / 0.62);
              return <rect key={i} x={cx - w / 2} y={p.y - w * 0.36} width={w} height={w * 0.72} rx={4} fill={CREAM} opacity={0.85 * p.op} />;
            }
            const split = i === 0 && v.rows <= 0 ? smooth(v.split) : 1;
            const tickU = v.back > 0 ? 1 : stag(v.ticks, i, 8, 0.6);
            const glow = v.oracle > 0 ? v.oracle : 0;
            return (
              <g key={i} opacity={p.op * clamp01((p.k - 0.6) * 3)} transform={`translate(${p.x} ${p.y}) scale(${p.k})`}>
                <g transform={`translate(${-24 * (1 - split)} 0)`}>
                  <TestRow i={i} write={clamp01(v.write - i)} tick={v.ticks > 0 || v.back > 0 ? tickU : 0} glow={glow} list={v.lists} />
                </g>
              </g>
            );
          })}
        </g>
      )}
      <Hand x={handX} y={handY} s={0.9} opacity={v.handOp} lift={handLift} />

      {/* oracle */}
      {v.oracle > 0 && labelsOp > 0 && (
        <g opacity={labelsOp}>
          <g transform={`translate(250 ${118}) scale(${0.8 + 0.2 * v.oracle})`} opacity={clamp01(v.oracle * 2)}>
            <text x={0} y={0} fontFamily={ui} fontWeight={900} fontSize={58} letterSpacing={4} fill={CREAM}>
              ORACLE
            </text>
          </g>
          <Label x={250} y={152} anchor="start" text="already knows the right answer" size={22} color={CREAM} opacity={v.oracleMeaning} />
        </g>
      )}
      {v.cheap > 0 && labelsOp > 0 && <Stamp x={ROW_X + TICK_DX + 96 - (CARD_DX - 70)} y={rowY(1)} text="CHEAP" color={GREEN_LIT} u={v.cheap} size={26} rot={-6} opacity={labelsOp} />}
      <Label x={ROW_X + TICK_DX + 70 - (CARD_DX - 70)} y={rowY(7) + 9} anchor="start" text="8 cards written" size={22} color={CREAM} opacity={v.written * labelsOp} />

      {/* the model */}
      {v.modelIn > 0 && v.modelOut < 1 && (
        <g opacity={1 - v.modelOut} transform={`translate(${-60 * smooth(v.modelOut)} 0)`}>
          <Machine uid={UID} x={MODEL.x - 320 * (1 - smooth(v.modelIn))} y={MODEL.y} w={MODEL.w} h={MODEL.h} label="model" labelSize={34} opacity={clamp01(v.modelIn * 2)} lit={0.75 + 0.25 * Math.sin(t * 1.7)} />
          {/* a document goes in, a summary comes out */}
          {v.docIn > 0 && v.docIn < 1 && (
            <g opacity={1 - smooth(clamp01((v.docIn - 0.75) * 4))}>
              <DocIcon x={lerp(60, MODEL.x - MODEL.w / 2 + 6, smooth(v.docIn))} y={MODEL.y} s={0.9} />
            </g>
          )}
          {v.summaryOut > 0 && (
            <g opacity={clamp01(v.summaryOut * 2)}>
              <g transform={`translate(${lerp(MODEL.x + 100, 534, smooth(v.summaryOut))} ${lerp(MODEL.y, 158, smooth(v.summaryOut))}) scale(${lerp(0.3, 0.85, smooth(v.summaryOut))})`}>
                <path d="M-22,-24 L22,-24 L22,24 L-22,24 Z" fill={STEEL} />
                {[-12, -2, 8].map((yy, k) => (
                  <rect key={yy} x={-15} y={yy} width={k === 2 ? 16 : 30} height={4} rx={2} fill="#1b222c" opacity={0.7} />
                ))}
              </g>
              <Label x={534} y={210} anchor="middle" text="summary" size={22} color={STEEL} opacity={v.summaryOut} />
            </g>
          )}
          {v.chatIn > 0 && v.chatIn < 1 && (
            <g opacity={1 - smooth(clamp01((v.chatIn - 0.75) * 4))}>
              <Bubble x={lerp(70, MODEL.x - MODEL.w / 2 + 10, smooth(v.chatIn))} y={MODEL.y - 8} w={70} h={42} color={SOFT} />
            </g>
          )}
          {v.replyOut > 0 && (
            <g opacity={clamp01(v.replyOut * 2)}>
              <Bubble x={lerp(MODEL.x + 100, 534, smooth(v.replyOut))} y={lerp(MODEL.y, 252, smooth(v.replyOut))} w={lerp(24, 70, smooth(v.replyOut))} h={lerp(16, 46, smooth(v.replyOut))} color={STEEL} flip lines={2} />
              <Label x={534} y={300} anchor="middle" text="reply" size={22} color={STEEL} opacity={v.replyOut} />
            </g>
          )}
          {/* no card: a person, a pad, a clock */}
          {v.person > 0 && (
            <g opacity={v.person}>
              <Person x={470} y={416} s={1.05} color={SOFT} />
              <rect x={498} y={352} width={34} height={44} rx={3} fill={CREAM} transform="rotate(10 515 374)" />
              <line x1={504} y1={364} x2={526} y2={368} stroke="#2b2620" strokeWidth={2.5} />
              <line x1={503} y1={374} x2={520} y2={377} stroke="#2b2620" strokeWidth={2.5} />
              <line x1={484} y1={392} x2={502} y2={380} stroke={SOFT} strokeWidth={8} strokeLinecap="round" />
            </g>
          )}
          <Stopwatch x={370} y={376} r={30} angle={(t - voice.on(7, 'expensive')) * 2.4} opacity={v.watch} />
          <Label x={420} y={470} anchor="middle" text="a person judges each output" size={24} weight={600} color={INK} opacity={v.judgeLabel} />
        </g>
      )}

      {/* five golden transcripts */}
      {v.golden > 0 && v.goldenOut < 1 && (
        <g>
          {GOLDEN.map((gi, k) => {
            const p = tileXY(gi, v.fieldPos);
            const u = smooth(stag(v.golden, k, 5, 2));
            const out = smooth(stag(v.goldenOut, k, 5, 1.5));
            const sc = lerp(0.12, 1, u) * lerp(1, 0.12, out);
            if (sc <= 0.13 && out > 0.9) return null;
            const beat = v.forever > 0 ? 1 + 0.12 * Math.max(0, Math.sin((t - voice.on(8, 'green')) * 4 + k)) : 1;
            const ring = v.hush > 0 ? clamp01(v.hush * 1.4 - k * 0.08) : 0;
            return (
              <g key={gi}>
                {ring > 0 && ring < 1 && <circle cx={p.x} cy={p.y} r={30 + 50 * ring} fill="none" stroke={SOFT} strokeWidth={2} opacity={0.5 * (1 - ring)} />}
                <g transform={`translate(${p.x} ${p.y}) scale(${sc})`}>
                  <rect x={-38} y={-30} width={76} height={60} rx={8} fill="#141a22" stroke={GOLD} strokeWidth={2.5} />
                  {[-18, -6, 6, 18].map((yy, j) => (
                    <rect key={yy} x={j % 2 ? -12 : -30} y={yy - 4} width={42} height={7} rx={3.5} fill={j % 2 ? STEEL : SOFT} opacity={0.85} />
                  ))}
                  <AnswerCard uid={UID} x={44} y={-26} w={28} h={32} value="✓" fontSize={0.01} rot={8} />
                  <g transform={`translate(${36} ${26}) scale(${beat})`}>
                    <Tick x={0} y={0} r={13} u={v.forever} />
                  </g>
                </g>
              </g>
            );
          })}
          <Label x={640} y={52 + 70} anchor="middle" text="a few labeled once" size={28} weight={700} color={GOLD_LIT} pill opacity={v.fewLabel} />
          <Label x={500} y={512} anchor="middle" text="green forever" size={28} weight={700} color={GREEN_LIT} pill opacity={v.forever} />
          <Label x={790} y={512} anchor="middle" text="silent about the rest" size={28} weight={600} color={INK} pill opacity={v.silent} />
        </g>
      )}
      {v.evalTag > 0 && (
        <g opacity={v.evalTag}>
          <Label x={70} y={290} anchor="start" text="the evaluation" size={24} color={DIM} />
          <Label x={70} y={322} anchor="start" text="books on this shelf" size={24} color={DIM} />
        </g>
      )}

      {/* the ending: one empty card, a gold checklist round it, one question */}
      {v.emptyCard > 0 && (
        <g>
          <rect x={640 - 150} y={312 - 175} width={300} height={350} rx={18} fill="#0b0e13" opacity={0.86 * v.emptyCard} />
          <g transform={`translate(640 312) scale(${0.7 + 0.3 * v.emptyCard})`} opacity={clamp01(v.emptyCard * 2)}>
            <AnswerCard uid={UID} x={0} y={14} w={170} h={220} empty />
          </g>
          {v.checklist > 0 && (
            <g>
              <path
                d="M 590,150 L 520,150 Q 500,150 500,170 L 500,460 Q 500,480 520,480 L 760,480 Q 780,480 780,460 L 780,170 Q 780,150 760,150 L 690,150"
                fill="none"
                stroke={GOLD}
                strokeWidth={5}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1 - v.checklist}
              />
              <rect x={590} y={134} width={100} height={30} rx={8} fill="#0b0e13" stroke={GOLD} strokeWidth={4} opacity={clamp01(v.checklist * 3)} />
              {[0, 1, 2].map((k) => {
                const u = stag(v.checklist, k, 3, 1.5);
                return <rect key={k} x={517} y={232 + k * 64} width={22} height={22} rx={4} fill="none" stroke={GOLD_LIT} strokeWidth={3} opacity={u} />;
              })}
            </g>
          )}
          {v.question > 0 && (
            <g opacity={v.question} transform={`translate(0 ${10 * (1 - v.question)})`}>
              <rect x={640 - 410} y={50} width={820} height={70} rx={14} fill="#0b0e13" opacity={0.88} />
              <text x={640} y={100} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={44} fill={INK}>
                What must be true of any answer?
              </text>
            </g>
          )}
        </g>
      )}

      {/* the big numbers of line 4 */}
      {v.leftNums > 0 && (
        <g opacity={v.leftNums}>
          <text x={84} y={214} fontFamily={ui} fontWeight={800} fontSize={76} fill={INK}>
            {commas(Math.round(N * clamp01(v.light * 1.08)))}
          </text>
          <Label x={86} y={252} anchor="start" text="random lists" size={28} weight={600} color={SOFT} />
          <Label x={86} y={286} anchor="start" text="3 to 9 numbers, each 0 to 99" size={22} color={DIM} opacity={v.note} />
          {v.big473 > 0 && (
            <g>
              <g transform={`translate(84 ${398}) scale(${0.85 + 0.15 * v.big473})`} opacity={clamp01(v.big473 * 2)}>
                <text x={0} y={0} fontFamily={ui} fontWeight={900} fontSize={112} fill={CRIMSON_LIT}>
                  {N_WRONG}
                </text>
                <text x={212} y={0} fontFamily={ui} fontWeight={700} fontSize={34} fill={CRIMSON_LIT}>
                  wrong
                </text>
              </g>
              <Label x={86} y={444} anchor="start" text="473 ÷ 2,000 ≈ 24%" size={26} weight={600} color={INK} opacity={v.big473} />
            </g>
          )}
          <Label x={86} y={486} anchor="start" text={`2,000 − 473 = ${commas(N_RIGHT)} agree`} size={24} weight={600} color={GREEN_LIT} opacity={v.agree} />
          <Label x={86} y={526} anchor="start" text="even count: both take the upper middle value" size={22} color={DIM} opacity={v.big473} />
        </g>
      )}
      {/* the eight tested tiles pulse in the field */}
      {(v.testGlow > 0 || v.pulse8 > 0) && v.neutral < 1 && v.rows >= 1 && v.rowsBack >= 1 && v.back < 1 && (
        <g>
          {TEST_TILE.map((ti) => {
            const p = tileXY(ti, v.fieldPos);
            const b = bump(v.pulse8);
            return <rect key={ti} x={p.x - 9 - 6 * b} y={p.y - 9 - 6 * b} width={18 + 12 * b} height={18 + 12 * b} rx={4} fill="none" stroke={CREAM} strokeWidth={2.5} opacity={(0.7 + 0.3 * pulse) * v.testGlow * (1 - v.back)} />;
          })}
        </g>
      )}
      <Label x={fieldLeft} y={fieldTopLabelY} anchor="start" text="model outputs" size={24} color={DIM} opacity={0} />
      {/* gold "look here" glow under the checklist question is all the gold there is */}
      {v.checklist > 0 && <circle cx={640} cy={312} r={0} fill={GOLD} />}
    </g>
  );
}

export const vizScene = () => scene;

// Language Models, chapter 1: a sentence typed as 49 letters is chopped into chips, and the byte-pair rule fuses the
// most common pair again and again, live, until the tape is 13 tokens long.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  BigNum,
  CastDefs,
  Chip,
  DIM,
  Dust,
  GOLD_LIT,
  GREY,
  MONO,
  Marker,
  PAPER,
  RED,
  Spotlight,
  Txt,
  UI,
  WHITE,
  bump,
  clamp,
  lerp,
  mixHex,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-llms-1';

// ---------------------------------------------------------------------------
// The real byte-pair run. Characters are tokens to start with; each round finds the most common adjacent pair
// (ties go to the pair met first from the left) and fuses every copy of it. Tokens remember which characters they
// cover, so the picture can slide the letters themselves.
// ---------------------------------------------------------------------------
const TEXT = 'the cat sat on the mat and the bat sat on the cat';
const N = TEXT.length; // 49
const ROW_SPLIT = 26; // row 1: "the cat sat on the mat and", row 2: "_the bat sat on the cat" (no token ever crosses it)
const rowOf = (i: number): number => (i < ROW_SPLIT ? 0 : 1);
const glyph = (c: string): string => (c === ' ' ? '_' : c);

interface Tok {
  s: string;
  a: number; // first character
  b: number; // last character
}
interface Merge {
  a: string;
  b: string;
  count: number;
  occ: [number, number][]; // character spans of every copy that fuses
}

const STAGES: Tok[][] = [];
const MERGES: Merge[] = [];
{
  let toks: Tok[] = TEXT.split('').map((c, i) => ({ s: glyph(c), a: i, b: i }));
  STAGES.push(toks);
  for (;;) {
    const counts = new Map<string, number>();
    for (let i = 0; i < toks.length - 1; i++) {
      const k = `${toks[i].s}\u0000${toks[i + 1].s}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    let best = '';
    let bc = 0;
    for (const [k, c] of counts) if (c > bc) [best, bc] = [k, c];
    if (bc < 2) break;
    const [a, b] = best.split('\u0000');
    const out: Tok[] = [];
    const occ: [number, number][] = [];
    for (let i = 0; i < toks.length; i++) {
      if (i < toks.length - 1 && toks[i].s === a && toks[i + 1].s === b) {
        out.push({ s: a + b, a: toks[i].a, b: toks[i + 1].b });
        occ.push([toks[i].a, toks[i + 1].b]);
        i++;
      } else out.push(toks[i]);
    }
    MERGES.push({ a, b, count: occ.length, occ });
    toks = out;
    STAGES.push(toks);
  }
}
const LAST = STAGES.length - 1; // 11 merges: 49 → 13
const FINAL = STAGES[LAST];

// whole words, for the "one chip per word" extreme; spaces belong to no word
const WORDS: Tok[] = [];
for (let i = 0; i < N; i++) {
  if (TEXT[i] === ' ') continue;
  let j = i;
  while (j + 1 < N && TEXT[j + 1] !== ' ') j++;
  WORDS.push({ s: TEXT.slice(i, j + 1), a: i, b: j });
  i = j;
}
const SYMBOLS = Array.from(new Set(TEXT.split(''))); // 12, in order of first appearance
const DISTINCT_WORDS = Array.from(new Set(WORDS.map((w) => w.s))); // 7

// ---------------------------------------------------------------------------
// Layout. Letters sit ADV apart inside a chip; each chip has P of padding each side; chips stand G apart.
// ---------------------------------------------------------------------------
const ADV = 20;
const P = 10;
const G = 5;
const CH = 70;
const ROW_Y = [186, 292];
const FONT = 32;

function layout(toks: Tok[]): number[] {
  const X = new Array<number>(N).fill(NaN);
  for (const r of [0, 1]) {
    const row = toks.filter((t) => rowOf(t.a) === r);
    const total = row.reduce((s, t) => s + (t.b - t.a + 1) * ADV + 2 * P, 0) + G * (row.length - 1);
    let x = 640 - total / 2;
    for (const t of row) {
      for (let k = t.a; k <= t.b; k++) X[k] = x + P + (k - t.a + 0.5) * ADV;
      x += (t.b - t.a + 1) * ADV + 2 * P + G;
    }
  }
  // characters that belong to no chip (spaces between words) wait in the gap beside their neighbour
  for (let i = 0; i < N; i++) {
    if (!Number.isNaN(X[i])) continue;
    let j = i - 1;
    while (j >= 0 && rowOf(j) === rowOf(i) && Number.isNaN(X[j])) j--;
    if (j >= 0 && rowOf(j) === rowOf(i)) X[i] = X[j] + ADV / 2 + P + G / 2;
    else {
      let k = i + 1;
      while (Number.isNaN(X[k])) k++;
      X[i] = X[k] - ADV / 2 - P - G / 2;
    }
  }
  return X;
}
const LAY = STAGES.map(layout);
const LAY_WORDS = layout(WORDS);
// plain typed text: the letters set like ordinary words, before anything is chopped
const LAY_PLAIN = (() => {
  const X = new Array<number>(N);
  for (const r of [0, 1]) {
    const from = r === 0 ? 0 : ROW_SPLIT;
    const to = r === 0 ? ROW_SPLIT : N;
    const x0 = 640 - ((to - from) * ADV) / 2;
    for (let i = from; i < to; i++) X[i] = x0 + (i - from + 0.5) * ADV;
  }
  return X;
})();

const charToTok = (toks: Tok[]): number[] => {
  const m = new Array<number>(N).fill(-1);
  toks.forEach((t, k) => {
    for (let i = t.a; i <= t.b; i++) m[i] = k;
  });
  return m;
};
const OWNER = STAGES.map(charToTok);
const OWNER_WORDS = charToTok(WORDS);

// the two copies of the repeated phrase, as character spans
const GIANT = FINAL.filter((t) => t.s === 'at_sat_on_the_').map((t) => [t.a, t.b] as [number, number]);
const CHAR_COUNT = N;

// the readout beside the tape: what the rule is fusing, and how often it is there
const PAIR_TEXT = MERGES.map((m, k) => (k === 0 ? `${m.a}-${m.b}` : m.a + m.b));

// a word the vocabulary of words has never seen, and its bytes
const ZORBIX = 'zorbix';
const BYTES = ZORBIX.split('').map((c) => c.charCodeAt(0)); // 122 111 114 98 105 120

// a few of the words a word-level vocabulary would also need a chip for
const MORE_WORDS = ['dog', 'runs', 'house', 'blue', 'quietly', 'atlas', 'seven', 'sing'];

// ---------------------------------------------------------------------------
// The timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const c = <T,>(name: string, v: T) => tl.channel<T>(name, v);

  const life = c('life', 0);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const typeU = c('typeU', 0);
  const chipU = c('chipU', 0);
  const exampleU = c('exampleU', 0);
  const tokTagU = c('tokTagU', 0);
  const spaceTagU = c('spaceTagU', 0);
  const wordsU = c('wordsU', 0);
  const bracketU = c('bracketU', 0);
  const bracketPulse = c('bracketPulse', 0);
  const vocabU = c('vocabU', 0);
  const vocabW = c('vocabW', 0);
  const manyU = c('manyU', 0);
  const zorbU = c('zorbU', 0);
  const bigU = c('bigU', 0);
  const bigMode = c('bigMode', 0);
  const bigPulse = c('bigPulse', 0);
  const eqU = c('eqU', 0);
  const f = c('f', 0); // which stage of the byte-pair run, fractional while a merge fuses
  const ruleTagU = c('ruleTagU', 0);
  const slideU = c('slideU', 0);
  const slideX = c('slideX', 0);
  const demoU = c('demoU', 0);
  const demoFuse = c('demoFuse', 0);
  const markU = c('markU', 0);
  const markK = c('markK', 0);
  const pairU = c('pairU', 0);
  const pairK = c('pairK', 0);
  const runnerU = c('runnerU', 0);
  const theTagU = c('theTagU', 0);
  const scanU = c('scanU', 0);
  const scanJ = c('scanJ', 0);
  const wideU = c('wideU', 0);
  const giantU = c('giantU', 0);
  const commonU = c('commonU', 0);
  const rareU = c('rareU', 0);
  const tapeOut = c('tapeOut', 0);
  const zWordU = c('zWordU', 0);
  const zSplit = c('zSplit', 0);
  const zBytesU = c('zBytesU', 0);
  const stripU = c('stripU', 0);
  const pipeU = c('pipeU', 0);
  const goldAllU = c('goldAllU', 0);
  const nextU = c('nextU', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 · the sentence is typed, then chopped into chips
  tl.tween(typeU, 1, { at: 0.05, dur: 3.6, ease: ease.linear });
  tl.tween(exampleU, 1, { at: 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(chipU, 1, { at: voice.on(0, 'chopped'), dur: 1.1, ease: ease.move });
  tl.tween(tokTagU, 1, { at: voice.on(0, 'tokens'), dur: 0.5, ease: ease.enter });
  tl.tween(spaceTagU, 1, { at: voice.on(0, 'tokens') + 0.5, dur: 0.5, ease: ease.enter });

  // 1 · the two extremes
  tl.set(bigMode, 1, 0);
  tl.tween(bracketU, 1, { at: voice.on(1, 'single'), dur: 0.9, ease: ease.draw });
  tl.tween(bigU, 1, { at: voice.on(1, 'characters'), dur: 0.5, ease: ease.enter });
  tl.tween(vocabU, 1, { at: voice.on(1, 'tiny'), dur: 1.4, ease: ease.move });
  tl.tween(bracketPulse, 1, { at: voice.on(1, 'painfully'), dur: 0.5, ease: ease.enter });
  tl.tween(bracketPulse, 0, { at: voice.after(1, 'long'), dur: 0.6, ease: ease.move });
  tl.tween(spaceTagU, 0, { at: voice.on(1, 'tiny') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(wordsU, 1, { at: voice.on(1, 'whole'), dur: 1.0, ease: ease.move });
  tl.tween(vocabW, 1, { at: voice.on(1, 'whole'), dur: 1.0, ease: ease.move });
  tl.set(bigMode, 2, voice.on(1, 'whole') + 0.95);
  tl.tween(manyU, 1, { at: voice.on(1, 'giant'), dur: 1.3, ease: ease.move });
  tl.tween(zorbU, 1, { at: voice.on(1, 'anything'), dur: 0.6, ease: ease.pop });

  // 2 · back to letters; the rule
  const t2 = voice.at(2);
  for (const ch of [bracketU, vocabU, manyU, zorbU, bigU, tokTagU]) tl.tween(ch, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(vocabW, 0, { at: t2 + 0.5, dur: 0.01 });
  tl.tween(wordsU, 0, { at: t2 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(ruleTagU, 1, { at: voice.on(2, 'borrowed'), dur: 0.5, ease: ease.enter });
  tl.set(slideX, 0, 0);
  tl.tween(slideU, 1, { at: voice.on(2, 'find'), dur: 0.3, ease: ease.enter });
  tl.tween(slideX, 20, { at: voice.on(2, 'find'), dur: 1.6, ease: ease.move });
  tl.tween(demoU, 1, { at: voice.on(2, 'tokens') + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(demoFuse, 1, { at: voice.on(2, 'glue'), dur: 0.7, ease: ease.move });

  // 3 · the first merge
  const t3 = voice.at(3);
  for (const ch of [slideU, demoU, ruleTagU]) tl.tween(ch, 0, { at: t3, dur: 0.5, ease: ease.move });
  tl.set(bigMode, 3, t3);
  tl.tween(bigU, 1, { at: voice.on(3, 'first'), dur: 0.5, ease: ease.enter });
  tl.set(markK, 0, 0);
  tl.tween(markU, 1, { at: voice.on(3, 'a-t'), dur: 0.6, ease: ease.enter });
  tl.set(pairK, 0, 0);
  tl.tween(pairU, 1, { at: voice.on(3, 'six'), dur: 0.4, ease: ease.enter });
  tl.tween(runnerU, 1, { at: voice.on(3, 'more than'), dur: 0.4, ease: ease.enter });
  tl.tween(f, 1, { at: voice.on(3, 'collapses'), dur: 0.9, ease: ease.move });
  tl.tween(eqU, 1, { at: voice.on(3, 'shorter') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(runnerU, 0, { at: voice.end(3) + 0.3, dur: 0.4, ease: ease.move });

  // 4 · at_, th, the
  const merge = (k: number, at: number, fuseAt: number, dur = 0.6) => {
    tl.tween(markU, 0, { at: at - 0.25, dur: 0.2, ease: ease.move });
    tl.set(markK, k, at - 0.04);
    tl.tween(markU, 1, { at, dur: 0.3, ease: ease.enter });
    tl.set(pairK, k, at);
    tl.tween(f, k + 1, { at: fuseAt, dur, ease: ease.move });
  };
  merge(1, voice.on(4, 'that new token'), voice.on(4, 'space') + 0.05);
  merge(2, voice.on(4, 't-h'), voice.on(4, 't-h') + 0.5, 0.55);
  merge(3, voice.on(4, 't-h#2'), voice.on(4, 'plus') + 0.2, 0.55);
  tl.tween(theTagU, 1, { at: voice.on(4, 't-h-e'), dur: 0.5, ease: ease.enter });

  // 5 · keep firing
  const t5 = voice.at(5);
  tl.tween(theTagU, 0, { at: t5, dur: 0.4, ease: ease.move });
  tl.tween(markU, 0, { at: t5, dur: 0.4, ease: ease.move });
  tl.tween(pairU, 0, { at: t5, dur: 0.4, ease: ease.move });
  tl.set(scanJ, 0, 0);
  tl.tween(scanU, 1, { at: voice.on(5, 'keep'), dur: 0.3, ease: ease.enter });
  tl.tween(scanJ, 28, { at: voice.on(5, 'keep'), dur: voice.on(5, 'the word') - voice.on(5, 'keep') - 0.3, ease: ease.linear });
  tl.tween(scanU, 0, { at: voice.on(5, 'the word') - 0.3, dur: 0.25, ease: ease.move });
  merge(4, voice.on(5, 'the word'), voice.on(5, 'becomes'));
  merge(5, voice.on(5, 'one chip'), voice.on(5, 'one chip') + 0.35, 0.5);
  tl.tween(markU, 0, { at: voice.on(5, 'repeated') - 0.2, dur: 0.2, ease: ease.move });
  tl.tween(wideU, 1, { at: voice.on(5, 'repeated'), dur: 0.4, ease: ease.enter });
  tl.tween(pairU, 0, { at: voice.on(5, 'repeated') - 0.2, dur: 0.2, ease: ease.move });
  const fast0 = voice.on(5, 'phrase') + 0.1;
  for (let k = 6; k < LAST; k++) tl.tween(f, k + 1, { at: fast0 + (k - 6) * 0.42, dur: 0.38, ease: ease.move });
  tl.tween(giantU, 1, { at: voice.on(5, 'giant'), dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 640, y: 341, k: 1.22 }, { at: voice.end(5) + 0.15, dur: 1.2, ease: ease.move });

  // 6 · 49 characters, 13 tokens
  tl.set(bigMode, 4, voice.at(6) - 0.05);
  tl.tween(eqU, 0, { at: voice.at(6) - 0.3, dur: 0.25, ease: ease.move });
  tl.tween(eqU, 1, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(bigPulse, 1, { at: voice.on(6, 'thirteen'), dur: 0.3, ease: ease.enter });
  tl.tween(bigPulse, 0, { at: voice.on(6, 'thirteen') + 0.4, dur: 0.7, ease: ease.move });
  tl.tween(wideU, 0, { at: voice.at(6) + 0.8, dur: 0.5, ease: ease.move });
  tl.tween(giantU, 0, { at: voice.at(6) + 1.6, dur: 0.5, ease: ease.move });
  tl.tween(commonU, 1, { at: voice.on(6, 'frequent'), dur: 0.6, ease: ease.enter });
  tl.tween(rareU, 1, { at: voice.on(6, 'rare'), dur: 0.6, ease: ease.enter });

  // 7 · a word it never saw
  const t7 = voice.at(7);
  for (const ch of [commonU, rareU, bigU, eqU, exampleU]) tl.tween(ch, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(tapeOut, 1, { at: t7, dur: 0.9, ease: ease.move });
  tl.tween(zWordU, 1, { at: voice.on(7, 'word') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(zSplit, 1, { at: voice.on(7, 'falls'), dur: 0.9, ease: ease.move });
  tl.tween(zBytesU, 1, { at: voice.on(7, 'falls') + 0.3, dur: 1.0, ease: ease.enter });
  tl.tween(stripU, 1, { at: voice.on(7, 'encode'), dur: 1.0, ease: ease.move });

  // 8 · the quiet first step
  const t8 = voice.at(8);
  for (const ch of [zWordU, zBytesU, stripU]) tl.tween(ch, 0, { at: t8, dur: 0.6, ease: ease.move });
  tl.tween(tapeOut, 0, { at: t8 + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(exampleU, 1, { at: t8 + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(pipeU, 1, { at: voice.on(8, 'first step'), dur: 0.7, ease: ease.enter });
  tl.tween(bigU, 1, { at: voice.on(8, 'compression'), dur: 0.4, ease: ease.enter });
  tl.tween(eqU, 1, { at: voice.on(8, 'compression'), dur: 0.4, ease: ease.enter });
  tl.tween(bigPulse, 1, { at: voice.on(8, 'compression'), dur: 0.3, ease: ease.enter });
  tl.tween(bigPulse, 0, { at: voice.on(8, 'compression') + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(goldAllU, 1, { at: voice.on(8, 'units'), dur: 0.8, ease: ease.enter });

  // 9 · the next one
  const t9 = voice.at(9);
  for (const ch of [pipeU, bigU, eqU]) tl.tween(ch, 0, { at: t9, dur: 0.5, ease: ease.move });
  tl.tween(nextU, 1, { at: voice.on(9, 'predicting'), dur: 1.0, ease: ease.move });
  tl.tween(cam, { x: 680, y: 262, k: 1.22 }, { at: t9 + 0.1, dur: 1.3, ease: ease.move });

  return {
    tl,
    life,
    cam,
    typeU,
    chipU,
    exampleU,
    tokTagU,
    spaceTagU,
    wordsU,
    bracketU,
    bracketPulse,
    vocabU,
    vocabW,
    manyU,
    zorbU,
    bigU,
    bigMode,
    bigPulse,
    eqU,
    f,
    ruleTagU,
    slideU,
    slideX,
    demoU,
    demoFuse,
    markU,
    markK,
    pairU,
    pairK,
    runnerU,
    theTagU,
    scanU,
    scanJ,
    wideU,
    giantU,
    commonU,
    rareU,
    tapeOut,
    zWordU,
    zSplit,
    zBytesU,
    stripU,
    pipeU,
    goldAllU,
    nextU,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// One frame of the tape: where every letter is, and the chips around them.
// ---------------------------------------------------------------------------
interface ChipDraw {
  x0: number;
  x1: number;
  row: number;
  fused: boolean;
  op: number;
  glow: number; // 0..1 while two chips are being glued
  tok: Tok;
}

function tapeFrame(chipU: number, wordsU: number, f: number): { X: number[]; chips: ChipDraw[]; charOp: number[] } {
  const charOp = new Array<number>(N).fill(1);
  if (chipU < 0.999) {
    const X = LAY_PLAIN.map((p, i) => lerp(p, LAY[0][i], chipU));
    const half = (ADV / 2 + P) * chipU;
    const chips = STAGES[0].map((t) => ({ x0: X[t.a] - half, x1: X[t.a] + half, row: rowOf(t.a), fused: false, op: chipU, glow: 0, tok: t }));
    return { X, chips, charOp };
  }
  let F: Tok[];
  let C: Tok[];
  let XF: number[];
  let XC: number[];
  let own: number[];
  let w: number;
  if (wordsU > 0.001) {
    [F, C, XF, XC, own, w] = [STAGES[0], WORDS, LAY[0], LAY_WORDS, OWNER_WORDS, wordsU];
  } else {
    const s = Math.min(LAST - 1, Math.floor(f + 1e-6));
    const u = clamp(f - s);
    if (u < 0.001 || f >= LAST) {
      const k = Math.min(LAST, Math.round(f));
      const X = LAY[k];
      const chips = STAGES[k].map((t) => ({ x0: X[t.a] - ADV / 2 - P, x1: X[t.b] + ADV / 2 + P, row: rowOf(t.a), fused: t.b > t.a, op: 1, glow: 0, tok: t }));
      return { X, chips, charOp };
    }
    [F, C, XF, XC, own, w] = [STAGES[s], STAGES[s + 1], LAY[s], LAY[s + 1], OWNER[s + 1], u];
  }
  const X = XF.map((x, i) => lerp(x, XC[i], w));
  for (let i = 0; i < N; i++) if (own[i] < 0) charOp[i] = 1 - w;
  if (w > 0.999) {
    const chips = C.map((t) => ({ x0: X[t.a] - ADV / 2 - P, x1: X[t.b] + ADV / 2 + P, row: rowOf(t.a), fused: t.b > t.a && C !== WORDS ? true : t.b > t.a, op: 1, glow: 0, tok: t }));
    return { X, chips, charOp };
  }
  const chips: ChipDraw[] = F.map((t) => {
    const k = own[t.a];
    if (k < 0) {
      const half = (ADV / 2 + P) * (1 - w);
      return { x0: X[t.a] - half, x1: X[t.b] + half, row: rowOf(t.a), fused: false, op: 1 - w, glow: 0, tok: t };
    }
    const host = C[k];
    const joining = host.b - host.a > t.b - t.a;
    const padL = t.a === host.a ? P : P * (1 - w);
    const padR = t.b === host.b ? P : P * (1 - w);
    return { x0: X[t.a] - ADV / 2 - padL, x1: X[t.b] + ADV / 2 + padR, row: rowOf(t.a), fused: t.b > t.a, op: 1, glow: joining ? w : 0, tok: t };
  });
  return { X, chips, charOp };
}

const bobAt = (life: number, x: number): number => Math.sin(life * 1.05 + x * 0.006) * 2.6;

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = <T,>(ch: ChannelRef<T>): T => s.get(ch);
  const life = g<number>(scene.life);
  const typeU = g<number>(scene.typeU);
  const chipU = g<number>(scene.chipU);
  const wordsU = g<number>(scene.wordsU);
  const f = g<number>(scene.f);
  const tapeOut = g<number>(scene.tapeOut);
  const goldAllU = g<number>(scene.goldAllU);
  const commonU = g<number>(scene.commonU);
  const rareU = g<number>(scene.rareU);

  const { X, chips, charOp } = tapeFrame(chipU, wordsU, f);
  const tapeOp = 1 - tapeOut;
  const tapeDy = -60 * tapeOut;
  const typed = typeU * N;

  // each character bobs with the chip that holds it
  const bobOf = new Array<number>(N).fill(0);
  for (const c of chips) {
    const b = bobAt(life, (c.x0 + c.x1) / 2);
    for (let i = c.tok.a; i <= c.tok.b; i++) bobOf[i] = b;
  }
  const rowY = (r: number) => ROW_Y[r] + tapeDy;

  // the gold marker on every copy of the pair being fused
  const markU = g<number>(scene.markU);
  const markK = Math.round(g<number>(scene.markK));
  const spanBox = (a: number, b: number) => ({ x0: X[a] - ADV / 2 - P, x1: X[b] + ADV / 2 + P, cy: rowY(rowOf(a)) + bobOf[a] });

  // the L2 slide: a marker running along row one, pair by pair
  const slideX = g<number>(scene.slideX);
  const sj = Math.min(23, Math.floor(slideX));
  const sf = slideX - sj;
  const slideBox = {
    x0: lerp(X[sj], X[sj + 1], sf) - ADV / 2 - P,
    x1: lerp(X[sj + 1], X[sj + 2], sf) + ADV / 2 + P,
    cy: rowY(0) + bobAt(life, X[sj]),
  };

  // the L5 sweep across the 30-token tape
  const scanJ = g<number>(scene.scanJ);
  const T4 = STAGES[4];
  const j0 = Math.min(T4.length - 3, Math.floor(scanJ));
  const jf = scanJ - j0;
  const sameRow = rowOf(T4[j0].a) === rowOf(T4[j0 + 1].b) && rowOf(T4[j0 + 1].a) === rowOf(T4[j0 + 2].b) && rowOf(T4[j0].a) === rowOf(T4[j0 + 2].a);
  const scanBox = {
    x0: lerp(X[T4[j0].a], X[T4[j0 + 1].a], jf) - ADV / 2 - P,
    x1: lerp(X[T4[j0 + 1].b], X[T4[j0 + 2].b], jf) + ADV / 2 + P,
    cy: rowY(rowOf(T4[j0].a)) + bobAt(life, X[T4[j0].a]),
  };

  // big readout
  const bigU = g<number>(scene.bigU);
  const bigMode = Math.round(g<number>(scene.bigMode));
  const eqU = g<number>(scene.eqU);
  const bigPulse = g<number>(scene.bigPulse);
  const stageNow = Math.min(LAST, Math.floor(f + 1e-6));
  let bigVal = '';
  let bigUnit = '';
  let eqText = '';
  if (bigMode === 1) [bigVal, bigUnit] = [`${CHAR_COUNT}`, 'characters'];
  else if (bigMode === 2) [bigVal, bigUnit] = [`${WORDS.length}`, 'words'];
  else if (bigMode === 3) {
    [bigVal, bigUnit] = [`${STAGES[stageNow].length}`, 'tokens'];
    if (stageNow >= 1) eqText = `${STAGES[stageNow - 1].length} − ${MERGES[stageNow - 1].count} =`;
  } else if (bigMode === 4) [bigVal, bigUnit, eqText] = [`${FINAL.length}`, 'tokens', `${CHAR_COUNT} characters →`];

  // L1: the vocabulary of single symbols, then of words
  const vocabU = g<number>(scene.vocabU);
  const vocabW = g<number>(scene.vocabW);
  const manyU = g<number>(scene.manyU);
  const zorbU = g<number>(scene.zorbU);
  const VX = 62;
  const VY = 448;
  const firstAt = SYMBOLS.map((sym) => TEXT.indexOf(sym));

  // L2: a copy of one a-t pair, lifted out and glued
  const demoU = g<number>(scene.demoU);
  const demoFuse = g<number>(scene.demoFuse);
  const dA = 20; // the "a" of "mat"
  const dX = lerp(X[dA] + ADV / 2, 470, demoU);
  const dY = lerp(rowY(0), 448, demoU);
  const dScale = lerp(1, 1.25, demoU);
  const dGap = (2 * P + G) * (1 - demoFuse);

  // L7: zorbix
  const zWordU = g<number>(scene.zWordU);
  const zSplit = g<number>(scene.zSplit);
  const zBytesU = g<number>(scene.zBytesU);
  const stripU = g<number>(scene.stripU);
  const zPitch = lerp(46, 118, zSplit);
  const zY = 236;
  const zx = (i: number) => 640 + (i - 2.5) * zPitch;
  const STRIP = { x0: 128, w: 4, y: 392, h: 34 };

  // L9: the next token
  const nextU = g<number>(scene.nextU);
  const lastTok = FINAL[FINAL.length - 1];
  const qx0 = LAY[LAST][lastTok.b] + ADV / 2 + P + G + 6;
  const qw = 64 * clamp(nextU * 1.4);

  const exampleU = g<number>(scene.exampleU);

  return (
    <g>
      <CastDefs id={ID} />
      <Spotlight id={ID} cx={640} cy={250} rx={680} ry={330} />
      <Dust t={life} opacity={0.9} />

      <Txt x={1236} y={92} size={22} anchor="end" color={DIM} weight={500} opacity={exampleU * tapeOp}>
        an example sentence
      </Txt>
      <Camera {...g<CameraState>(scene.cam)}>
      {/* ——— the tape ——— */}
      {tapeOp > 0.01 && (
        <g opacity={tapeOp}>
          {/* L1: the length of the tape, under each row */}
          {g<number>(scene.bracketU) > 0.01 &&
            [0, 1].map((r) => {
              const row = chips.filter((c) => c.row === r && c.op > 0.5);
              if (!row.length) return null;
              const x0 = row[0].x0;
              const x1 = row[row.length - 1].x1;
              const y = rowY(r) + CH / 2 + 14;
              const u = g<number>(scene.bracketU);
              const pulse = g<number>(scene.bracketPulse);
              return (
                <g key={r} opacity={u}>
                  <path
                    d={`M${x0} ${y - 8} V${y} H${lerp(x0, x1, u)}${u > 0.98 ? ` V${y - 8}` : ''}`}
                    fill="none"
                    stroke={GOLD_LIT}
                    strokeWidth={3 + pulse * 2}
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}

          {/* chips */}
          {chips.map((c, k) => {
            const cy = rowY(c.row) + bobAt(life, (c.x0 + c.x1) / 2);
            const common = c.tok.b > c.tok.a && f >= LAST - 0.001 ? commonU : 0;
            const rim = c.glow > 0 ? mixHex('#5d6475', '#e0b040', c.glow) : common > 0 ? mixHex('#a88a4a', GOLD_LIT, common) : goldAllU > 0 ? mixHex(c.fused ? '#a88a4a' : '#5d6475', GOLD_LIT, goldAllU) : undefined;
            return (
              <g key={k}>
                {common > 0.01 && <rect x={c.x0 - 10} y={cy - CH / 2 - 10} width={c.x1 - c.x0 + 20} height={CH + 20} rx={20} fill={`url(#${ID}-glow)`} opacity={common} />}
                <Chip id={ID} x0={c.x0} x1={c.x1} cy={cy} h={CH} fused={c.fused} opacity={c.op} rim={rim} rimW={rim ? 2.4 + goldAllU * 0.6 : undefined} />
                {c.glow > 0.05 && <rect x={c.x0} y={cy - CH / 2} width={c.x1 - c.x0} height={CH} rx={12} fill={GOLD_LIT} opacity={0.18 * bump(c.glow)} />}
              </g>
            );
          })}

          {/* L6: the rare pieces, each underlined */}
          {rareU > 0.01 &&
            chips
              .filter((c) => c.tok.a === c.tok.b)
              .map((c, k) => {
                const cy = rowY(c.row) + bobAt(life, (c.x0 + c.x1) / 2);
                return <line key={k} x1={c.x0 + 6} x2={c.x1 - 6} y1={cy + CH / 2 + 12} y2={cy + CH / 2 + 12} stroke={PAPER} strokeWidth={3} strokeLinecap="round" opacity={rareU} />;
              })}

          {/* the letters, one text per row */}
          {[0, 1].map((r) => (
            <text key={r} fontFamily={MONO} fontSize={FONT} fontWeight={600} textAnchor="middle">
              {Array.from({ length: N }, (_, i) => i)
                .filter((i) => rowOf(i) === r)
                .map((i) => {
                  const shown = clamp(typed - i);
                  const space = TEXT[i] === ' ';
                  const op = shown * charOp[i] * (space ? chipU : 1);
                  return (
                    <tspan key={i} x={X[i]} y={rowY(r) + bobOf[i] + FONT * 0.35} fill={space ? GREY : PAPER} fillOpacity={op}>
                      {glyph(TEXT[i])}
                    </tspan>
                  );
                })}
            </text>
          ))}

          {/* the typing caret */}
          {typeU > 0 && typeU < 1 && (
            <rect x={X[Math.min(N - 1, Math.floor(typed))] + ADV / 2 - 2} y={rowY(rowOf(Math.min(N - 1, Math.floor(typed)))) - 20} width={3} height={40} fill={GOLD_LIT} opacity={0.5 + 0.5 * Math.sin(life * 12)} />
          )}

          {/* gold markers */}
          {markU > 0.01 &&
            MERGES[markK].occ.map(([a, b], k) => {
              const box = spanBox(a, b);
              return <Marker key={k} x0={box.x0} x1={box.x1} cy={box.cy} h={CH} opacity={markU * stag(markU, k, MERGES[markK].occ.length, 2)} />;
            })}
          {g<number>(scene.slideU) > 0.01 && <Marker x0={slideBox.x0} x1={slideBox.x1} cy={slideBox.cy} h={CH} opacity={g<number>(scene.slideU)} />}
          {g<number>(scene.scanU) > 0.01 && sameRow && <Marker x0={scanBox.x0} x1={scanBox.x1} cy={scanBox.cy} h={CH} opacity={g<number>(scene.scanU)} />}
          {g<number>(scene.wideU) > 0.01 &&
            GIANT.map(([a, b], k) => {
              const box = spanBox(a, b);
              return <Marker key={k} x0={box.x0} x1={box.x1} cy={box.cy} h={CH} pad={10} opacity={g<number>(scene.wideU)} />;
            })}
          {goldAllU > 0.01 &&
            chips.map((c, k) => <Marker key={k} x0={c.x0} x1={c.x1} cy={rowY(c.row) + bobAt(life, (c.x0 + c.x1) / 2)} h={CH} pad={4} opacity={goldAllU * 0.55} />)}

          {/* L1: zorbix, a word the word list never had */}
          {zorbU > 0.01 &&
            (() => {
              const row1 = chips.filter((c) => c.row === 1 && c.op > 0.5);
              const x0 = row1[row1.length - 1].x1 + 16;
              const w = 6 * ADV + 2 * P + 44;
              const cy = rowY(1);
              const sc = 0.6 + 0.4 * zorbU;
              return (
                <g opacity={clamp(zorbU)} transform={`translate(${x0 + w / 2} ${cy}) scale(${sc}) translate(${-(x0 + w / 2)} ${-cy})`}>
                  <rect x={x0} y={cy - CH / 2} width={w} height={CH} rx={12} fill="rgba(251,113,133,0.08)" stroke={RED} strokeWidth={2.5} strokeDasharray="8 6" />
                  <text x={x0 + w / 2 - 14} y={cy + FONT * 0.35} fontFamily={MONO} fontSize={FONT} fontWeight={600} textAnchor="middle" fill={RED}>
                    zorbix
                  </text>
                  <text x={x0 + w - 20} y={cy + FONT * 0.35} fontFamily={UI} fontSize={FONT} fontWeight={800} textAnchor="middle" fill={RED}>
                    ?
                  </text>
                  <Txt x={x0 + w / 2} y={cy + CH / 2 + 44} size={24} color={RED}>
                    a made-up word: zorbix
                  </Txt>
                </g>
              );
            })()}

          {/* L9: the next token, not yet known */}
          {nextU > 0.01 && (
            <g>
              <Chip id={ID} x0={qx0} x1={qx0 + qw} cy={rowY(1) + bobAt(life, qx0)} h={CH} dashed opacity={clamp(nextU * 1.5)} />
              <Txt x={qx0 + 32} y={rowY(1) + bobAt(life, qx0) + 13} size={36} color={GOLD_LIT} weight={800} opacity={clamp(nextU * 2 - 0.6)}>
                ?
              </Txt>
              <path
                d={`M${qx0 + 120} ${rowY(1) - 96} Q${qx0 + 112} ${rowY(1) - 48} ${qx0 + 70} ${rowY(1) - 10}`}
                fill="none"
                stroke={GOLD_LIT}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray="200"
                strokeDashoffset={200 * (1 - clamp(nextU * 1.3 - 0.2))}
              />
              <path d={`M${qx0 + 70} ${rowY(1) - 10} l3 -16 M${qx0 + 70} ${rowY(1) - 10} l15 -6`} stroke={GOLD_LIT} strokeWidth={4} strokeLinecap="round" opacity={clamp(nextU * 3 - 2)} />
              <Txt x={qx0 + 66} y={rowY(1) + CH / 2 + 46} size={28} anchor="end" color={GOLD_LIT} opacity={clamp(nextU * 2 - 0.8)}>
                pretraining: guess the next token
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ——— labels around the tape ——— */}
      <g opacity={g<number>(scene.tokTagU)}>
        <Txt x={X[0] - ADV / 2 - P} y={118} size={26} anchor="start" color={PAPER}>
          token = one chip
        </Txt>
        <line x1={X[0]} x2={X[0]} y1={128} y2={ROW_Y[0] - CH / 2 - 6} stroke={PAPER} strokeWidth={2} opacity={g<number>(scene.tokTagU) > 0.01 ? 0.8 : 0} />
      </g>
      <Txt x={X[ROW_SPLIT] - ADV / 2 - P} y={ROW_Y[1] + CH / 2 + 46} size={26} anchor="start" color={DIM} opacity={g<number>(scene.spaceTagU)}>
        _ = a space
      </Txt>
      <Txt x={spanBox(0, 2).x0 - 6} y={118} size={28} anchor="start" color={GOLD_LIT} opacity={g<number>(scene.theTagU)}>
        found by counting alone
      </Txt>
      {g<number>(scene.theTagU) > 0.01 && <Marker x0={spanBox(0, 2).x0} x1={spanBox(0, 2).x1} cy={spanBox(0, 2).cy} h={CH} opacity={g<number>(scene.theTagU)} pad={4} />}
      <Txt x={(spanBox(GIANT[0][0], GIANT[0][1]).x0 + spanBox(GIANT[0][0], GIANT[0][1]).x1) / 2} y={118} size={28} color={GOLD_LIT} opacity={commonU * tapeOp}>
        common = fused
      </Txt>
      <Txt x={640} y={ROW_Y[1] + CH / 2 + 50} size={28} color={PAPER} opacity={rareU * tapeOp}>
        rare = small pieces
      </Txt>

      </Camera>

      {/* L1: the vocabulary each extreme needs */}
      {vocabU > 0.01 && (
        <g opacity={vocabU > 0.99 ? 1 : 1}>
          {SYMBOLS.map((sym, i) => {
            const u = stag(vocabU, i, SYMBOLS.length, 3);
            if (u <= 0) return null;
            const sx = X[firstAt[i]];
            const sy = rowY(rowOf(firstAt[i]));
            const tx = VX + i * 46 + 20;
            const x = lerp(sx, tx, u);
            const y = lerp(sy, VY, u) - Math.sin(u * Math.PI) * 40;
            const op = 1 - vocabW;
            return <Chip key={i} id={ID} x0={x - 20} x1={x + 20} cy={y} h={56} rx={10} opacity={op * clamp(u * 3)} />;
          })}
          <text fontFamily={MONO} fontSize={28} fontWeight={600} textAnchor="middle" fill={PAPER} opacity={1 - vocabW}>
            {SYMBOLS.map((sym, i) => {
              const u = stag(vocabU, i, SYMBOLS.length, 3);
              const x = lerp(X[firstAt[i]], VX + i * 46 + 20, u);
              const y = lerp(rowY(rowOf(firstAt[i])), VY, u) - Math.sin(u * Math.PI) * 40;
              return (
                <tspan key={i} x={x} y={y + 10} fillOpacity={clamp(u * 3)}>
                  {glyph(sym)}
                </tspan>
              );
            })}
          </text>
          <Txt x={VX} y={VY - 48} size={26} anchor="start" color={PAPER} opacity={clamp(vocabU * 2 - 1) * (1 - vocabW)}>
            {`${SYMBOLS.length} different symbols`}
          </Txt>
          {/* words */}
          {vocabW > 0.01 &&
            (() => {
              let x = VX;
              const items = DISTINCT_WORDS.map((w) => {
                const wd = w.length * 18 + 22;
                const it = { w, x0: x, x1: x + wd };
                x += wd + 6;
                return it;
              });
              const end = x;
              const many = MORE_WORDS.map((w) => {
                const wd = w.length * 18 + 22;
                const it = { w, x0: x, x1: x + wd };
                x += wd + 6;
                return it;
              }).filter((it) => it.x1 < 900);
              return (
                <g>
                  {items.map((it, i) => (
                    <Chip key={i} id={ID} x0={it.x0} x1={it.x1} cy={VY} h={56} rx={10} opacity={stag(vocabW, i, items.length, 2)} />
                  ))}
                  <text fontFamily={MONO} fontSize={28} fontWeight={600} textAnchor="middle" fill={PAPER}>
                    {items.map((it, i) => (
                      <tspan key={i} x={(it.x0 + it.x1) / 2} y={VY + 10} fillOpacity={stag(vocabW, i, items.length, 2)}>
                        {it.w}
                      </tspan>
                    ))}
                  </text>
                  <Txt x={VX} y={VY - 48} size={26} anchor="start" color={PAPER} opacity={clamp(vocabW * 2 - 1)}>
                    {`${DISTINCT_WORDS.length} different words`}
                  </Txt>
                  {manyU > 0.01 && (
                    <g>
                      {many.map((it, i) => {
                        const u = stag(manyU, i, many.length, 2);
                        const fade = 1 - (it.x0 - end) / (900 - end);
                        return <Chip key={i} id={ID} x0={it.x0} x1={it.x1} cy={VY} h={56} rx={10} opacity={u * (0.35 + 0.5 * fade)} />;
                      })}
                      <text fontFamily={MONO} fontSize={26} fontWeight={500} textAnchor="middle" fill={DIM}>
                        {many.map((it, i) => (
                          <tspan key={i} x={(it.x0 + it.x1) / 2} y={VY + 9} fillOpacity={stag(manyU, i, many.length, 2) * (0.5 + 0.5 * (1 - (it.x0 - end) / (900 - end)))}>
                            {it.w}
                          </tspan>
                        ))}
                      </text>
                      <Txt x={end} y={VY - 48} size={26} anchor="start" color={DIM} opacity={clamp(manyU * 2 - 0.6)}>
                        + every word ever written
                      </Txt>
                    </g>
                  )}
                </g>
              );
            })()}
        </g>
      )}

      {/* L2: the rule, shown on a copy of one pair */}
      <Txt x={62} y={448} size={26} anchor="start" color={DIM} opacity={g<number>(scene.ruleTagU) * (1 - demoU)}>
        borrowed from data compression
      </Txt>
      {demoU > 0.01 && (
        <g opacity={clamp(demoU * 3) * (g<number>(scene.ruleTagU) > 0 || demoU > 0 ? 1 : 0)}>
          <g transform={`translate(${dX} ${dY}) scale(${dScale})`}>
            {demoFuse < 0.999 ? (
              <>
                <Chip id={ID} x0={-dGap / 2 - ADV - P} x1={-dGap / 2 + P * (1 - demoFuse) * 0} cy={0} h={CH} rim={mixHex('#5d6475', '#e0b040', demoFuse)} />
                <Chip id={ID} x0={dGap / 2 - P * (1 - demoFuse) * 0} x1={dGap / 2 + ADV + P} cy={0} h={CH} rim={mixHex('#5d6475', '#e0b040', demoFuse)} />
              </>
            ) : (
              <Chip id={ID} x0={-ADV - P} x1={ADV + P} cy={0} h={CH} fused rim={GOLD_LIT} />
            )}
            <text fontFamily={MONO} fontSize={FONT} fontWeight={600} textAnchor="middle" fill={PAPER}>
              <tspan x={-dGap / 2 - ADV / 2} y={FONT * 0.35}>
                a
              </tspan>
              <tspan x={dGap / 2 + ADV / 2} y={FONT * 0.35}>
                t
              </tspan>
            </text>
          </g>
          <Txt x={560} y={458} size={30} anchor="start" color={GOLD_LIT} opacity={clamp(demoFuse * 2 - 0.4)}>
            most common pair → one new token
          </Txt>
        </g>
      )}

      {/* the pair readout */}
      {g<number>(scene.pairU) > 0.01 && (
        <g opacity={g<number>(scene.pairU)}>
          <text x={62} y={452} fontFamily={MONO} fontSize={44} fontWeight={700} fill={GOLD_LIT} style={{ paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: 6 }}>
            {`${PAIR_TEXT[Math.round(g<number>(scene.pairK))]}:`}
            <tspan fontFamily={UI} fill={PAPER} fontWeight={600} dx={14}>
              {`${MERGES[Math.round(g<number>(scene.pairK))].count} times`}
            </tspan>
          </text>
          <Txt x={62} y={498} size={26} anchor="start" color={DIM} opacity={g<number>(scene.runnerU)}>
            next best: t-_ 5 times
          </Txt>
        </g>
      )}
      {g<number>(scene.giantU) > 0.01 && (
        <g opacity={g<number>(scene.giantU)}>
          <text x={62} y={448} fontFamily={MONO} fontSize={36} fontWeight={700} fill={GOLD_LIT} style={{ paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: 6 }}>
            at_sat_on_the_
          </text>
          <Txt x={62} y={492} size={30} anchor="start" color={PAPER}>
            = one giant token
          </Txt>
        </g>
      )}

      {/* the big number */}
      <g opacity={bigU * tapeOp}>
        <Txt x={1220} y={394} size={34} anchor="end" color={DIM} weight={600} opacity={eqU && eqText ? eqU : 0}>
          {eqText}
        </Txt>
        <g transform={`translate(1220 500) scale(${1 + 0.08 * bigPulse}) translate(-1220 -500)`}>
          <BigNum x={1220} y={500} value={bigVal} unit={bigUnit} size={112} color={bigPulse > 0 ? mixHex('#ffffff', GOLD_LIT, bigPulse) : WHITE} />
        </g>
      </g>

      {/* L8: where the tokens go */}
      {g<number>(scene.pipeU) > 0.01 && (
        <g opacity={g<number>(scene.pipeU)}>
          <text x={560} y={420} fontFamily={UI} fontSize={34} fontWeight={600} textAnchor="middle" style={{ paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: 6 }}>
            <tspan fill={DIM}>text → </tspan>
            <tspan fill={GOLD_LIT}>tokens</tspan>
            <tspan fill={DIM}> → network</tspan>
          </text>
          <Txt x={560} y={456} size={24} color={DIM}>
            a few models read raw bytes instead
          </Txt>
        </g>
      )}

      {/* ——— L7: zorbix falls back to bytes ——— */}
      {zWordU > 0.01 && (
        <g opacity={zWordU}>
          {zSplit < 0.02 ? (
            <rect x={zx(0) - 23 - 16} y={zY - 55} width={6 * zPitch + 32} height={110} rx={16} fill="rgba(251,113,133,0.07)" stroke={RED} strokeWidth={2.5} strokeDasharray="10 7" />
          ) : (
            ZORBIX.split('').map((_, i) => <Chip key={i} id={ID} x0={zx(i) - lerp(23, 46, zSplit)} x1={zx(i) + lerp(23, 46, zSplit)} cy={zY} h={110} rx={16} opacity={zSplit} />)
          )}
          <text fontFamily={MONO} fontSize={72} fontWeight={600} textAnchor="middle" fill={zSplit > 0.5 ? PAPER : RED}>
            {ZORBIX.split('').map((ch, i) => (
              <tspan key={i} x={zx(i)} y={zY + 25}>
                {ch}
              </tspan>
            ))}
          </text>
          <Txt x={640} y={150} size={28} color={RED}>
            zorbix: a made-up word
          </Txt>
          {zBytesU > 0.01 && (
            <g>
              <text fontFamily={MONO} fontSize={28} fontWeight={600} textAnchor="middle" fill={GOLD_LIT}>
                {BYTES.map((b, i) => (
                  <tspan key={i} x={zx(i)} y={zY + 96} fillOpacity={stag(zBytesU, i, 6, 2)}>
                    {b}
                  </tspan>
                ))}
              </text>
              <Txt x={zx(0) - 74} y={zY - 6} size={28} anchor="end" color={PAPER} opacity={clamp(zBytesU * 2)}>
                falls back to
              </Txt>
              <Txt x={zx(0) - 74} y={zY + 30} size={28} anchor="end" color={PAPER} opacity={clamp(zBytesU * 2)}>
                single bytes
              </Txt>
            </g>
          )}
          {stripU > 0.01 && (
            <g>
              {Array.from({ length: 256 }, (_, b) => {
                const u = clamp(stripU * 1.6 - (b / 256) * 0.6);
                const lit = BYTES.includes(b);
                return <rect key={b} x={STRIP.x0 + b * STRIP.w} y={STRIP.y} width={STRIP.w - 1} height={STRIP.h} fill={lit ? GOLD_LIT : '#4a5163'} opacity={u * (lit ? 1 : 0.9)} />;
              })}
              {BYTES.map((b, i) => (
                <line key={i} x1={zx(i)} y1={zY + 106} x2={STRIP.x0 + b * STRIP.w + 1.5} y2={STRIP.y - 2} stroke={GOLD_LIT} strokeWidth={1.6} opacity={clamp(stripU * 2 - 1) * 0.8} />
              ))}
              <Txt x={640} y={STRIP.y + STRIP.h + 44} size={30} color={PAPER} opacity={clamp(stripU * 2 - 0.8)}>
                256 possible bytes cover any text ✓
              </Txt>
            </g>
          )}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

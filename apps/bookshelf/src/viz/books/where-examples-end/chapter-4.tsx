// Where Examples End, chapter 4: a wall of 400 puzzle tiles lights up three in ten; price tags shrink to slivers;
// two dots on a score-and-cost chart; then the limits — one bar of 160 puzzles and a three-test sketch, two markers
// that pick two rules, a count ruler with a gap — a line that runs to its wall, and the nested board where the
// examples end.
import type { ReactNode } from 'react';
import { Timeline, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BOARD,
  BarRow,
  CELL,
  CastDefs,
  Cell,
  DIVIDER,
  EMPTY,
  EXAMPLE,
  INK,
  Label,
  MEMORY,
  NestPair,
  NestedBoard,
  RIGHT,
  THINK,
  WORDS,
  WRONG,
  bump,
  clamp,
  lerp,
  nestHalf,
  smooth,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'where-examples-end-4';
const MARK = colors.SECONDARY; // the corner marker
const LUNA = WORDS;
const SOFT = '#aab0ba';

// ── the wall of 400 public puzzles ─────────────────────────────────────────────
const COLS = 25;
const ROWS = 16;
const N = COLS * ROWS;
const W0 = { cx: 640, top: 112, p: 29 }; // fits inside the stage, clear of the caption
function shuffled(n: number, seed: number) {
  const rand = mulberry32(seed);
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const diag = (i: number) => (i % COLS) + Math.floor(i / COLS) * 0.6;
function rankOf(set: number[]) {
  const r = new Map<number, number>();
  [...set].sort((a, b) => diag(a) - diag(b)).forEach((i, k) => r.set(i, k));
  return r;
}
const SOLVED = shuffled(N, 2608).slice(0, 118); // 118 of 400 = 29.5%
const SOLVED_RANK = rankOf(SOLVED);
const LUNA_SOLVED = shuffled(N, 5).slice(0, 137); // 34.2% of 400 ≈ 137
const LUNA_RANK = rankOf(LUNA_SOLVED);
// each tile's (up to) two tries: 0 none, 1 wrong, 2 right; positions are arbitrary
const TRIES = (() => {
  const rand = mulberry32(22);
  const m: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const one = rand() < 0.22; // only one try given
    const pick = rand();
    if (SOLVED_RANK.has(i)) m.push(one ? [2, 0] : pick < 0.4 ? [1, 2] : pick < 0.75 ? [2, 1] : [2, 2]);
    else m.push(one ? [1, 0] : [1, 1]);
  }
  return m;
})();

// ── ConceptARC: one bar of 160 puzzles, 52 partly right ──────────────────────
const CB = { x: 110, y: 150, h: 64, pitch: 5 }; // 160 equal segments
const CB_W = 160 * CB.pitch;
const PART = 52; // the first 52 segments: some test inputs right, not all
const SK_SEG = 37; // the segment the sketch grows out of
const SK = { cx: 640, cy: 381, s: 42, gap: 44 }; // three 3×3 test boards, 126 px each
const SK_W = 9 * SK.s + 2 * SK.gap;
const SK_OK = [1, 1, 0];
const SK_BITS = [
  [1, 0, 1, 0, 1, 0, 1, 0, 1],
  [0, 1, 0, 1, 1, 1, 0, 1, 0],
  [1, 1, 0, 0, 1, 0, 0, 1, 1],
];

// ── two copies of one hand-made board, each with its own corner marker (a sketch) ─
const HB = { s: 42, n: 6, y: 150, xa: 60, xb: 340 };
const MARK_B = '#ff8a3d';
const HAND = [
  0, 0, 0, 0, 0, 0,
  0, 1, 1, 0, 0, 0,
  0, 1, 0, 0, 1, 0,
  0, 0, 0, 1, 1, 0,
  0, 0, 1, 0, 0, 0,
  0, 0, 0, 0, 0, 0,
];
const OUT_A = [1, 1, 0, 1, 0, 0, 0, 0, 1];
const OUT_B = [0, 1, 1, 0, 0, 1, 1, 0, 0];
const OS = 36;
const OX = 640;
const OY = [130, 300];
const BARS = { base: 440, max: 280, xa: 990, xb: 1130, w: 86 };

// ── the marker-count ruler (invented values): ticks 1–6 ────────────────────────
const RU = { x: 130, y: 400, step: 130 };
const TICK_H = 100;
const tickX = (n: number) => RU.x + (n - 1) * RU.step;
const SHOWN = [2, 4, 6];

// ── the line that runs to a wall ───────────────────────────────────────────────
const PG = { x: 120, y: 220, s: 72, cols: 10, rows: 3 };

// ── the closing nested board ───────────────────────────────────────────────────
const NB = { cx: 486, cy: 262, s: 12 };
const COL_X = 40;
const EX = [
  { d: 1, top: 140 },
  { d: 2, top: 188 },
  { d: 3, top: 252 },
];
const EX5_TOP = 352;
const SORT_IDS = [1, 5, 3, 0, 4, 2, 7, 6]; // only partly sorted (an example)
const SORT_ROW = { x: NB.cx - 120, base: 492, pitch: 30, h: 62 };

// chart coordinates
const CH = { x0: 200, x1: 1080, y0: 110, y1: 440 };
const cx$ = (c: number) => CH.x0 + ((Math.log10(c) + 4) / 3) * (CH.x1 - CH.x0);
const cy$ = (score: number) => CH.y1 - ((score - 25) / 15) * (CH.y1 - CH.y0);
const MDOT = { x: cx$(0.0007), y: cy$(29.5) };
const LDOT = { x: cx$(0.04), y: cy$(34.2) };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const wallIn = tl.channel('wallIn', 0);
  const mcx = tl.channel('mcx', W0.cx);
  const mtop = tl.channel('mtop', W0.top);
  const mp = tl.channel('mp', W0.p);
  const lunaIn = tl.channel('lunaIn', 0);
  const ltop = tl.channel('ltop', 150);
  const lp = tl.channel('lp', 15);
  const lcx = tl.channel('lcx', 942);
  const label400 = tl.channel('label400', 0);
  const tries = tl.channel('tries', 0);
  const either = tl.channel('either', 0);
  const lbl2 = tl.channel('lbl2', 0);
  const lblEither = tl.channel('lblEither', 0);
  const pass2 = tl.channel('pass2', 0);
  const pass2Move = tl.channel('pass2Move', 0);
  const light = tl.channel('light', 0);
  const lunaLight = tl.channel('lunaLight', 0);
  const names = tl.channel('names', 0);
  const fullName = tl.channel('fullName', 1);
  const score1 = tl.channel('score1', 0);
  const score2 = tl.channel('score2', 0);
  const shrinkScores = tl.channel('shrinkScores', 0);
  const lunaTag = tl.channel('lunaTag', 0);
  const lunaPrice = tl.channel('lunaPrice', 0);
  const modelTag = tl.channel('modelTag', 0);
  const modelPrice = tl.channel('modelPrice', 0);
  const watch = tl.channel('watch', 0);
  const watchHand = tl.channel('watchHand', 0);
  const fillTags = tl.channel('fillTags', 0);
  const x57 = tl.channel('x57', 0);
  const x11 = tl.channel('x11', 0);
  const strike = tl.channel('strike', 0);
  const cut = tl.channel('cut', 0);
  const api = tl.channel('api', 0);
  const tagsOut = tl.channel('tagsOut', 0);
  const chart = tl.channel('chart', 0);
  const below = tl.channel('below', 0);
  const chartScores = tl.channel('chartScores', 0);
  const onlyTwo = tl.channel('onlyTwo', 0);
  const notDrawn = tl.channel('notDrawn', 0);
  const newPrice = tl.channel('newPrice', 0);
  const sketch = tl.channel('sketch', 0);
  const wallOut = tl.channel('wallOut', 0);
  const cbar = tl.channel('cbar', 0);
  const c52 = tl.channel('c52', 0);
  const lbl2nd = tl.channel('lbl2nd', 0);
  const l5out = tl.channel('l5out', 0);
  const hand = tl.channel('hand', 0);
  const same = tl.channel('same', 0);
  const qTag = tl.channel('qTag', 0);
  const work = tl.channel('work', 0);
  const line2 = tl.channel('line2', 0);
  const markLbl = tl.channel('markLbl', 0);
  const forkA = tl.channel('forkA', 0);
  const barA = tl.channel('barA', 0);
  const barB = tl.channel('barB', 0);
  const barsA = tl.channel('barsA', 0);
  const barsB = tl.channel('barsB', 0);
  const ruler = tl.channel('ruler', 0);
  const crack1 = tl.channel('crack1', 0);
  const crack2 = tl.channel('crack2', 0);
  const s0120 = tl.channel('s0120', 0);
  const s1240 = tl.channel('s1240', 0);
  const l7out = tl.channel('l7out', 0);
  const prop = tl.channel('prop', 0);
  const run = tl.channel('run', 0);
  const s48 = tl.channel('s48', 0);
  const tested = tl.channel('tested', 0);
  const past = tl.channel('past', 0);
  const propOut = tl.channel('propOut', 0);
  const nest = tl.channel('nest', 0);
  const triesTag = tl.channel('triesTag', 0);
  const ex5 = tl.channel('ex5', 0);
  const reach = tl.channel('reach', 3);
  const fixed = tl.channel('fixed', 0);
  const sortRow = tl.channel('sortRow', 0);
  const words = tl.channel('words', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the wall; up to two tries each; either one right counts: pass@2
  tl.tween(wallIn, 1, { at: 0.1, dur: 1.8, ease: ease.linear });
  // the book's question rides along through the score and cost: lines 0–2, then line 4 only
  tl.tween(qTag, 1, { at: 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(qTag, 0, { at: voice.on(3, 'dozens'), dur: 0.4, ease: ease.move });
  tl.tween(qTag, 1, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(qTag, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(label400, 1, { at: voice.on(0, 'public'), dur: 0.6, ease: ease.enter });
  tl.tween(label400, 0, { at: voice.on(0, 'two') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(tries, 1, { at: voice.on(0, 'two'), dur: 0.6, ease: ease.enter });
  tl.tween(lbl2, 1, { at: voice.on(0, 'two'), dur: 0.4, ease: ease.enter });
  tl.tween(lbl2, 0, { at: voice.on(0, 'either') - 0.2, dur: 0.3, ease: ease.move });
  tl.tween(either, 1, { at: voice.on(0, 'either'), dur: 0.6, ease: ease.enter });
  tl.tween(lblEither, 1, { at: voice.on(0, 'either'), dur: 0.4, ease: ease.enter });
  tl.tween(lblEither, 0, { at: voice.on(0, 'thats') + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(tries, 0, { at: voice.on(0, 'thats') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(either, 0, { at: voice.on(0, 'thats') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(pass2, 1, { at: voice.on(0, 'pass'), dur: 0.5, ease: ease.enter });

  // 1 — three in ten; GPT 5.6 Luna (Low) a few more
  tl.tween(pass2Move, 1, { at: voice.at(1), dur: 0.9, ease: ease.move });
  tl.tween(names, 1, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(light, 1, { at: voice.on(1, 'three'), dur: 1.0, ease: ease.linear });
  tl.tween(score1, 1, { at: voice.on(1, 'three'), dur: 0.5, ease: ease.enter });
  tl.tween(mcx, 338, { at: voice.at(1), dur: 1.0, ease: ease.move });
  tl.tween(mp, 15, { at: voice.at(1), dur: 1.0, ease: ease.move });
  tl.tween(mtop, 150, { at: voice.at(1), dur: 1.0, ease: ease.move });
  tl.tween(lunaIn, 1, { at: voice.on(1, 'openais'), dur: 0.8, ease: ease.enter });
  tl.tween(lunaLight, 1, { at: voice.on(1, 'few'), dur: 1.0, ease: ease.linear });
  tl.tween(score2, 1, { at: voice.on(1, 'few'), dur: 0.5, ease: ease.enter });

  // 2 — price tags: a few cents vs a sliver of a cent, from hardware time
  const L2 = voice.at(2);
  tl.tween(pass2, 0, { at: L2, dur: 0.5, ease: ease.move });
  tl.tween(fullName, 0, { at: L2, dur: 0.6, ease: ease.move });
  for (const [c, to] of [[mp, 10], [lp, 10], [mtop, 116], [ltop, 116]] as const) tl.tween(c, to, { at: L2, dur: 1.0, ease: ease.move });
  tl.tween(shrinkScores, 1, { at: L2, dur: 1.0, ease: ease.move });
  tl.tween(lunaTag, 1, { at: voice.on(2, 'costs'), dur: 0.6, ease: ease.pop });
  tl.tween(lunaPrice, 1, { at: voice.on(2, 'few'), dur: 0.5, ease: ease.enter });
  tl.tween(modelTag, 1, { at: voice.on(2, 'small'), dur: 1.1, ease: ease.move });
  tl.tween(modelPrice, 1, { at: voice.on(2, 'small') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(watch, 1, { at: voice.on(2, 'hardware'), dur: 0.5, ease: ease.enter });
  tl.tween(watchHand, 0.85, { at: voice.on(2, 'hardware'), dur: 1.2, ease: ease.move });
  tl.tween(work, 1, { at: voice.on(2, 'hardware time') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(work, 0, { at: voice.on(3, 'dozens'), dur: 0.4, ease: ease.move });

  // 3 — dozens of times cheaper at July prices (57x); after the cut $0.040 → $0.008, about eleven (11x); API price vs hardware time
  const L3 = voice.at(3);
  tl.tween(score1, 0, { at: L3, dur: 0.5, ease: ease.move });
  tl.tween(score2, 0, { at: L3, dur: 0.5, ease: ease.move });
  tl.tween(fillTags, 1, { at: voice.on(3, 'dozens'), dur: 1.2, ease: ease.linear });
  tl.tween(x57, 1, { at: voice.on(3, 'dozens'), dur: 0.5, ease: ease.enter });
  tl.tween(x11, 1, { at: voice.on(3, 'eleven'), dur: 0.5, ease: ease.enter });
  const CUT = voice.on(3, "luna's price cut");
  tl.tween(strike, 1, { at: CUT, dur: 0.4, ease: ease.draw });
  tl.tween(cut, 1, { at: CUT, dur: 1.2, ease: ease.move });
  tl.tween(newPrice, 1, { at: CUT + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(api, 1, { at: voice.on(3, 'api'), dur: 0.5, ease: ease.enter });

  // 4 — the walls become two dots; only these two are drawn; the paper's wider chart is named, not drawn
  const L4 = voice.at(4);
  tl.tween(tagsOut, 1, { at: L4, dur: 0.7, ease: ease.move });
  tl.tween(chart, 1, { at: L4 + 0.2, dur: 1.3, ease: ease.move });
  for (const [c, to] of [[mp, 2], [lp, 2], [mcx, MDOT.x], [lcx, LDOT.x], [mtop, MDOT.y - 16], [ltop, LDOT.y - 16]] as const)
    tl.tween(c, to, { at: L4 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(below, 1, { at: voice.on(4, 'scores below'), dur: 1.2, ease: ease.linear });
  tl.tween(chartScores, 1, { at: voice.on(4, 'scores below'), dur: 0.5, ease: ease.enter });
  tl.tween(onlyTwo, 1, { at: voice.on(4, "paper's chart"), dur: 0.5, ease: ease.enter });
  tl.tween(notDrawn, 1, { at: voice.on(4, 'none scores'), dur: 0.6, ease: ease.enter });

  // 5 — the limits: ConceptARC, 160 puzzles of three test inputs; 52 partly right
  const L5 = voice.at(5);
  tl.tween(wallOut, 1, { at: L5, dur: 0.8, ease: ease.move });
  tl.tween(lbl2nd, 1, { at: voice.on(5, '160 puzzles'), dur: 0.5, ease: ease.enter });
  tl.tween(cbar, 1, { at: voice.on(5, '160 puzzles'), dur: 0.8, ease: ease.enter });
  // the share lights as it is spoken: "about a third"
  tl.tween(c52, 1, { at: voice.on(5, 'about a third'), dur: 1.0, ease: ease.move });
  tl.tween(sketch, 1, { at: voice.on(5, 'some test inputs right'), dur: 1.1, ease: ease.move });

  // 6 — a corner marker picks one of two rules: 56.7%; same rule for both: 40 / 40
  const L6 = voice.at(6);
  tl.tween(l5out, 1, { at: L6, dur: 0.6, ease: ease.move });
  tl.tween(hand, 1, { at: L6 + 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(markLbl, 1, { at: voice.on(6, 'corner'), dur: 0.5, ease: ease.enter });
  tl.tween(forkA, 1, { at: voice.on(6, 'picks one of two rules'), dur: 0.9, ease: ease.draw });
  tl.tween(barsA, 1, { at: voice.on(6, 'two rules'), dur: 0.5, ease: ease.enter });
  tl.tween(barA, 0.567, { at: voice.on(6, 'a little over half'), dur: 1.0, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(6, 'both markers meant the same rule'), dur: 1.0, ease: ease.move });
  tl.tween(barsB, 1, { at: voice.on(6, 'same rule'), dur: 0.5, ease: ease.enter });
  tl.tween(barB, 1, { at: voice.on(6, 'solved all'), dur: 0.6, ease: ease.move });

  // 7 — a value no example shows: 0 of 120, even between shown values; with it shown: 12 / 40
  // the marker boards are done when line 7 starts; the ruler of another family comes in
  const L7 = voice.at(7);
  for (const c of [hand, forkA, barsA, barsB]) tl.tween(c, 0, { at: L7, dur: 0.6, ease: ease.move });
  tl.tween(ruler, 1, { at: voice.on(7, 'family'), dur: 0.7, ease: ease.enter });
  tl.tween(crack1, 1, { at: voice.on(7, 'value no example shows'), dur: 0.5, ease: ease.enter });
  tl.tween(s0120, 1, { at: voice.on(7, 'none'), dur: 0.5, ease: ease.enter });
  tl.tween(crack2, 1, { at: voice.on(7, 'between two shown ones'), dur: 0.6, ease: ease.draw });
  tl.tween(s1240, 1, { at: voice.on(7, 'under a third'), dur: 0.5, ease: ease.enter });

  // 8 — some rules travel: a line drawn to a wall, right on all 48 tests, out to eight cells, past any example
  const L8 = voice.at(8);
  tl.tween(l7out, 1, { at: L8, dur: 0.8, ease: ease.move });
  tl.tween(prop, 1, { at: voice.on(8, 'some'), dur: 0.7, ease: ease.enter });
  tl.tween(run, 3, { at: voice.on(8, 'line'), dur: voice.after(8, 'wall') - voice.on(8, 'line'), ease: ease.linear });
  tl.tween(s48, 1, { at: voice.on(8, 'all 48'), dur: 0.5, ease: ease.enter });
  tl.tween(run, 8, { at: voice.on(8, 'out to eight'), dur: voice.after(8, 'cells') - voice.on(8, 'out to eight'), ease: ease.linear });
  tl.tween(tested, 1, { at: voice.on(8, 'eight'), dur: 0.5, ease: ease.enter });
  tl.tween(past, 1, { at: voice.on(8, 'past'), dur: 1.2, ease: ease.linear });

  // 9 — others stop where the examples stop; two tries, one more example fixed nesting; sorting stayed hard
  const L9 = voice.at(9);
  tl.tween(propOut, 1, { at: L9, dur: 0.7, ease: ease.move });
  tl.tween(nest, 1, { at: L9 + 0.3, dur: 1.0, ease: ease.enter });
  tl.tween(triesTag, 1, { at: voice.on(9, 'two tries'), dur: 0.5, ease: ease.enter });
  tl.tween(ex5, 1, { at: voice.on(9, 'one more'), dur: 0.9, ease: ease.move });
  tl.tween(reach, 5, { at: voice.on(9, 'fixed'), dur: 1.0, ease: ease.move });
  tl.tween(fixed, 1, { at: voice.on(9, 'fixed') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(sortRow, 1, { at: voice.on(9, 'sorting'), dur: 0.7, ease: ease.enter });
  // the closing sentence: its first half on "where examples end", complete on the last "end"
  tl.tween(words, 1, { at: voice.on(9, 'where'), dur: 0.8, ease: ease.enter });
  tl.tween(line2, 1, { at: voice.on(9, 'a rule'), dur: voice.after(9, 'can end') - voice.on(9, 'a rule'), ease: ease.enter });

  return {
    tl, life, wallIn, mcx, mtop, mp, lunaIn, ltop, lp, lcx, label400, tries, either, lbl2, lblEither, pass2, pass2Move,
    light, lunaLight, names, fullName, score1, score2, shrinkScores, lunaTag, lunaPrice, modelTag, modelPrice, watch,
    watchHand, fillTags, x57, x11, strike, cut, api, tagsOut, chart, below, chartScores, onlyTwo, notDrawn, newPrice, sketch, wallOut,
    cbar, c52, lbl2nd, l5out, same, qTag, work, line2, hand, markLbl, forkA, barA, barB, barsA, barsB, ruler, crack1, crack2, s0120,
    s1240, l7out, prop, run, s48, tested, past, propOut, nest, triesTag, ex5, reach, fixed, sortRow, words,
  };
}
const scene = buildScene();

/** a wall of 400 tiles; `lit(i)` is how lit tile i is */
function Wall({
  cx,
  top,
  pitch,
  color,
  lit,
  opacity,
  appear = 1,
  tries = 0,
  either = 0,
}: {
  cx: number;
  top: number;
  pitch: number;
  color: string;
  lit: (i: number) => number;
  opacity: number;
  appear?: number;
  tries?: number;
  either?: number;
}) {
  if (opacity <= 0.005) return null;
  const t = pitch * 0.84;
  const x0 = cx - (COLS * pitch) / 2;
  const tiles: ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    const a = clamp(appear * (COLS + ROWS + 6) - (c + r));
    if (a <= 0.01) continue;
    const x = x0 + c * pitch;
    const y = top + r * pitch;
    const l = lit(i);
    const p = TRIES[i];
    const counts = p[0] === 2 || p[1] === 2;
    tiles.push(
      <g key={i} opacity={a}>
        <rect x={x} y={y} width={t} height={t} rx={t * 0.16} fill="rgba(2,4,10,0.6)" stroke={BOARD} strokeOpacity={0.22} strokeWidth={Math.min(1, t * 0.06)} />
        {l > 0.01 && <rect x={x} y={y} width={t} height={t} rx={t * 0.16} fill={color} opacity={l} />}
        {either > 0.01 && counts && <rect x={x} y={y} width={t} height={t} rx={t * 0.16} fill="none" stroke={RIGHT} strokeWidth={1.8} opacity={either} />}
      </g>,
    );
    if (tries > 0.01)
      p.forEach((k, j) => {
        if (!k) return;
        tiles.push(
          <circle key={`${i}-${j}`} cx={x + t * (0.3 + 0.4 * j)} cy={y + t * 0.5} r={t * 0.15} fill={k === 2 ? '#e6fffb' : '#5b6170'} stroke={k === 2 ? THINK : 'none'} strokeWidth={t * 0.05} opacity={tries} />,
        );
      });
  }
  return <g opacity={opacity}>{tiles}</g>;
}

/** a price tag pointing left, with a hole */
function Tag({ x, y, w, h, color, opacity = 1, children }: { x: number; y: number; w: number; h: number; color: string; opacity?: number; children?: ReactNode }) {
  if (opacity <= 0.005 || w < 0.5) return null;
  const p = Math.min(h * 0.4, w * 0.3);
  return (
    <g opacity={opacity}>
      <path d={`M${x},${y + h / 2}L${x + p},${y}H${x + w}V${y + h}H${x + p}Z`} fill={color} fillOpacity={0.16} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={x + p * 0.75} cy={y + h / 2} r={Math.max(1.5, h * 0.08)} fill="none" stroke={color} strokeWidth={1.5} />
      {children}
    </g>
  );
}
/** the model's tiny tag: an upright sliver */
function Sliver({ x, y, w, h, opacity = 1, color = THINK }: { x: number; y: number; w: number; h: number; opacity?: number; color?: string }) {
  if (opacity <= 0.005) return null;
  const p = w * 0.45;
  return <path d={`M${x + w / 2},${y}L${x + w},${y + p}V${y + h}H${x}V${y + p}Z`} fill={color} fillOpacity={0.55} stroke={color} strokeWidth={1.2} opacity={opacity} />;
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const wallOut = smooth(v(scene.wallOut));
  const light = v(scene.light);
  const lunaLight = v(scene.lunaLight);
  const mp = v(scene.mp);
  const lp = v(scene.lp);
  const mcx = v(scene.mcx);
  const lcx = v(scene.lcx);
  const mtop = v(scene.mtop);
  const ltop = v(scene.ltop);
  const shrink = smooth(v(scene.shrinkScores));
  const chart = smooth(v(scene.chart));
  const tagsOut = smooth(v(scene.tagsOut));
  const breathe = 0.9 + 0.1 * Math.sin(life * Math.PI * 2 * 14);

  const modelLit = (i: number) => {
    const r = SOLVED_RANK.get(i);
    return r === undefined ? 0 : clamp(light * 128 - r) * breathe;
  };
  const lunaLit = (i: number) => {
    const r = LUNA_RANK.get(i);
    return r === undefined ? 0 : clamp(lunaLight * 147 - r) * 0.85;
  };

  const mH = ROWS * mp;
  const lH = ROWS * lp;

  // tags
  const lunaTagA = v(scene.lunaTag) * (1 - tagsOut);
  const cut = smooth(v(scene.cut));
  const LT = { x: 809, y: 335, w: 266, h: 90 };
  const ltW = lerp(LT.w, 154, cut);
  const ltH = lerp(LT.h, 30, cut);
  const ltY = LT.y + (LT.h - ltH) / 2;
  const mt = smooth(v(scene.modelTag));
  const mtW = lerp(LT.w, 14, mt);
  const mtH = lerp(LT.h, 30, mt);
  const fill = v(scene.fillTags);
  const slivers: ReactNode[] = [];
  if (fill > 0.01 && lunaTagA > 0.01) {
    for (let k = 0; k < 57; k++) {
      const a = clamp(fill * 60 - k);
      if (a <= 0.01) continue;
      const col0 = k % 19;
      const row0 = Math.floor(k / 19);
      const keep = k < 11;
      const x = lerp(LT.x + 0 + col0 * 14, LT.x + k * 14, keep ? cut : 0);
      const y = lerp(LT.y + row0 * 30, ltY, keep ? cut : 0);
      const out = keep ? 0 : cut;
      slivers.push(<Sliver key={k} x={x + 1.5} y={y + 2} w={11} h={26} opacity={a * (1 - out) * lunaTagA} />);
    }
  }
  const watchA = v(scene.watch) * (1 - tagsOut);
  const hand = v(scene.watchHand) * Math.PI * 2;

  // chart
  const below = v(scene.below);
  const wallsOn = 1 - wallOut;
  const chartOn = chart * wallsOn;

  // ConceptARC: one bar of 160 segments, then the sketch grows out of one amber segment
  const l5out = smooth(v(scene.l5out));
  const cbarA = v(scene.cbar) * (1 - l5out);
  const c52 = smooth(v(scene.c52));
  const sketchU = smooth(v(scene.sketch));
  const sketchA = clamp(v(scene.sketch) * 3) * (1 - l5out);
  const segX = CB.x + SK_SEG * CB.pitch + CB.pitch / 2;
  const segY = CB.y + CB.h / 2;
  const segments: ReactNode[] = [];
  if (cbarA > 0.01) {
    for (let i = 0; i < 160; i++) {
      const lit = i < PART ? clamp(c52 * (PART + 8) - i) : 0;
      const x = CB.x + i * CB.pitch;
      segments.push(<rect key={i} x={x} y={CB.y} width={CB.pitch - 1.4} height={CB.h} rx={1} fill="#1b2130" stroke={BOARD} strokeOpacity={0.5} strokeWidth={0.8} />);
      if (lit > 0.01) segments.push(<rect key={`l${i}`} x={x} y={CB.y} width={CB.pitch - 1.4} height={CB.h} rx={1} fill={MEMORY} opacity={lit * (0.88 + 0.12 * Math.sin(life * 160 + i * 0.4))} />);
    }
  }

  // the two marker boards
  const l7out = smooth(v(scene.l7out));
  const handA = v(scene.hand) * (1 - l7out);
  const forkA = v(scene.forkA);
  const same = smooth(v(scene.same));
  const rulerA = v(scene.ruler) * (1 - l7out);
  const crack1 = v(scene.crack1);
  const crack2 = v(scene.crack2);
  const s1240 = v(scene.s1240);

  // the line to the wall
  const propA = v(scene.prop) * (1 - smooth(v(scene.propOut)));
  const run = v(scene.run);
  const pastU = v(scene.past);
  const pastGlow = pastU > 0 ? 0.55 + 0.45 * bump(clamp(pastU)) : 0;

  // closing nested board
  const nestA = v(scene.nest);
  const ex5 = smooth(v(scene.ex5));
  const reach = v(scene.reach);
  const fixed = v(scene.fixed);
  const reachHalf = (2 * reach + 0.9) * NB.s;
  const nbHalf = nestHalf(5, NB.s);

  const pm = smooth(v(scene.pass2Move));
  const full = v(scene.fullName);

  return (
    <g>
      <CastDefs id={ID} />

      {/* the chart (score against cost): only the two systems */}
      {chartOn > 0.01 && (
        <g opacity={chartOn}>
          <path d={`M${CH.x0},${CH.y0 - 10}V${CH.y1}H${CH.x1 + 10}`} fill="none" stroke={BOARD} strokeOpacity={0.6} strokeWidth={2} />
          <path d={`M${CH.x0 - 6},${CH.y0 - 2}l6,-10l6,10M${CH.x1 + 2},${CH.y1 - 6}l10,6l-10,6`} fill="none" stroke={BOARD} strokeOpacity={0.6} strokeWidth={2} />
          <Label x={CH.x0 + 14} y={CH.y0 + 2} size={24} anchor="start" color={SOFT}>
            scores higher ↑
          </Label>
          <Label x={CH.x0 + 8} y={CH.y1 + 34} size={24} anchor="start" color={SOFT}>
            ← cheaper
          </Label>
          <Label x={CH.x1 + 10} y={CH.y1 + 34} size={24} anchor="end" color={SOFT}>
            cost per puzzle
          </Label>
          {/* the two dots */}
          {below > 0.01 && (
            <path d={`M${LDOT.x - 14},${LDOT.y}H${MDOT.x - 40}`} stroke={LUNA} strokeOpacity={0.5 * clamp(below * 2)} strokeWidth={1.5} strokeDasharray="5 6" />
          )}
          <circle cx={LDOT.x} cy={LDOT.y} r={11} fill={LUNA} />
          <circle cx={MDOT.x} cy={MDOT.y} r={11} fill={RIGHT} />
          <circle cx={MDOT.x} cy={MDOT.y} r={11 + 14 * bump(clamp(below))} fill="none" stroke={RIGHT} strokeWidth={2} opacity={bump(clamp(below))} />
          <Label x={MDOT.x} y={MDOT.y + 42} size={28} color={RIGHT}>
            BDH-CQ
          </Label>
          <Label x={LDOT.x} y={LDOT.y - 26} size={28} color="#c3c7cf">
            Luna (Low)
          </Label>
          <Label x={MDOT.x + 24} y={MDOT.y + 10} size={30} weight={700} anchor="start" opacity={v(scene.chartScores)}>
            29.5%
          </Label>
          <Label x={LDOT.x + 24} y={LDOT.y + 10} size={30} weight={700} anchor="start" opacity={v(scene.chartScores)}>
            34.2%
          </Label>
          <Label x={640} y={CH.y1 + 78} size={24} color={SOFT} opacity={v(scene.onlyTwo)}>
            only these two systems are drawn
          </Label>
          <Label x={640} y={CH.y1 + 110} size={22} color={SOFT} opacity={v(scene.notDrawn)}>
            the paper's chart says no system sits above and left of this dot. Not drawn here.
          </Label>
        </g>
      )}

      {/* the walls (they shrink into the chart's dots) */}
      <Wall cx={mcx} top={mtop} pitch={mp} color={RIGHT} lit={modelLit} opacity={wallsOn * (1 - chart)} appear={v(scene.wallIn)} tries={v(scene.tries)} either={v(scene.either)} />
      <Wall cx={lcx} top={ltop} pitch={lp} color={LUNA} lit={lunaLit} opacity={v(scene.lunaIn) * wallsOn * (1 - chart)} appear={v(scene.lunaIn)} />

      {/* the book's question, in the top corner, through the score and cost */}
      <Label x={1240} y={57} size={20} anchor="end" color={SOFT} opacity={v(scene.qTag)}>
        the question: how far past the examples?
      </Label>

      {/* labels of the wall */}
      <Label x={640} y={92} size={30} opacity={v(scene.label400)}>
        400 public puzzles
      </Label>
      <Label x={640} y={92} size={34} opacity={v(scene.lbl2)}>
        2 tries each
      </Label>
      <Label x={640} y={92} size={34} color={RIGHT} opacity={v(scene.lblEither)}>
        Either one right counts
      </Label>
      <Label x={lerp(1024, 640, pm)} y={lerp(362, 80, pm)} size={lerp(56, 34, pm)} anchor={pm > 0.5 ? 'middle' : 'start'} weight={700} opacity={v(scene.pass2)}>
        pass@2
      </Label>
      {/* names */}
      <g opacity={v(scene.names) * wallsOn * (1 - chart)}>
        <Label x={mcx} y={mtop - 20} size={30} color={RIGHT}>
          BDH-CQ
        </Label>
        <Label x={lcx} y={ltop - 20} size={30} color="#c3c7cf" opacity={full * v(scene.lunaIn)}>
          GPT 5.6 Luna (Low)
        </Label>
        <Label x={lcx} y={ltop - 20} size={30} color="#c3c7cf" opacity={1 - full}>
          Luna (Low)
        </Label>
      </g>
      {/* scores */}
      <Label x={mcx} y={lerp(mtop + mH + 70, mtop + mH + 44, shrink)} size={lerp(64, 36, shrink)} weight={700} color={INK} opacity={v(scene.score1) * (1 - chart)}>
        29.5%
      </Label>
      <Label x={lcx} y={lerp(ltop + lH + 70, ltop + lH + 44, shrink)} size={lerp(64, 36, shrink)} weight={700} color={INK} opacity={v(scene.score2) * (1 - chart)}>
        34.2%
      </Label>

      {/* price tags */}
      <Tag x={LT.x} y={ltY} w={ltW} h={ltH} color={LUNA} opacity={lunaTagA} />
      {slivers}
      <Label x={942} y={478} size={40} weight={700} color="#d5d8de" opacity={v(scene.lunaPrice) * (1 - tagsOut)}>
        $0.040
      </Label>
      {v(scene.strike) > 0.01 && <path d={`M${874},${464}h${136 * v(scene.strike)}`} stroke={WRONG} strokeWidth={4} strokeLinecap="round" opacity={1 - tagsOut} />}
      {/* the price it becomes after the cut: worked out, not quoted */}
      <Label x={942} y={548} size={40} weight={700} color="#d5d8de" opacity={v(scene.newPrice) * (1 - tagsOut)}>
        $0.008
      </Label>
      <Label x={942} y={578} size={20} color={SOFT} opacity={v(scene.newPrice) * (1 - tagsOut)}>
        after the 80% cut, worked out
      </Label>
      <Label x={LT.x + ltW / 2 + 8} y={ltY - 14} size={24} color="#d5d8de" opacity={v(scene.api) * (1 - tagsOut)}>
        API price?
      </Label>
      {mt > 0.01 && <Sliver x={338 - mtW / 2} y={380 - mtH / 2} w={mtW} h={mtH} opacity={clamp(mt * 3) * (1 - tagsOut)} />}
      <Label x={338} y={478} size={40} weight={700} color={RIGHT} opacity={v(scene.modelPrice) * (1 - tagsOut)}>
        $0.00070
      </Label>
      {watchA > 0.01 && (
        <g opacity={watchA}>
          <circle cx={404} cy={382} r={22} fill="#141820" stroke={BOARD} strokeWidth={2} />
          <rect x={400} y={354} width={8} height={6} rx={2} fill={BOARD} />
          <path d={`M404,382 L${404 + 17 * Math.sin(hand)},${382 - 17 * Math.cos(hand)}`} stroke={RIGHT} strokeWidth={2.5} strokeLinecap="round" />
          <path d={`M404,364 A18,18 0 ${hand > Math.PI ? 1 : 0} 1 ${404 + 18 * Math.sin(hand)},${382 - 18 * Math.cos(hand)}`} fill="none" stroke={RIGHT} strokeOpacity={0.35} strokeWidth={4} />
          <Label x={436} y={378} size={24} anchor="start" color="#d5d8de">
            hardware time
          </Label>
        </g>
      )}
      {/* how the fraction of a cent is worked out (the paper's figures) */}
      <g opacity={v(scene.work) * (1 - tagsOut)}>
        <Label x={436} y={408} size={22} anchor="start" color={SOFT}>
          0.85 H200 GPU-seconds
        </Label>
        <Label x={436} y={436} size={22} anchor="start" color={SOFT}>
          × $3 per H200-hour
        </Label>
      </g>
      <Label x={1030} y={480} size={44} weight={700} anchor="start" opacity={v(scene.x57) * (1 - tagsOut) * (1 - 0.45 * v(scene.x11))}>
        57x
      </Label>
      <Label x={1128} y={478} size={20} anchor="start" color={SOFT} opacity={v(scene.x57) * (1 - tagsOut)}>
        July prices
      </Label>
      <Label x={1030} y={550} size={44} weight={700} anchor="start" color={RIGHT} opacity={v(scene.x11) * (1 - tagsOut)}>
        11x
      </Label>

      {/* ConceptARC: one bar of 160 puzzles, the first 52 partly right */}
      {cbarA > 0.01 && (
        <g opacity={cbarA}>
          {segments}
          <Label x={CB.x + CB_W + 34} y={CB.y + 52} size={60} weight={700} anchor="start" opacity={c52}>
            52 / 160
          </Label>
          <Label x={CB.x + CB_W + 36} y={CB.y + 86} size={22} anchor="start" color={SOFT} opacity={c52}>
            (two tries)
          </Label>
          <g opacity={c52}>
            <rect x={CB.x} y={CB.y + CB.h + 18} width={12} height={24} rx={2} fill={MEMORY} />
            <Label x={CB.x + 22} y={CB.y + CB.h + 38} size={22} anchor="start">
              some test inputs right, not all
            </Label>
          </g>
          {sketchA > 0.01 && (
            <rect x={segX - CB.pitch / 2 - 3} y={CB.y - 4} width={CB.pitch + 4.6} height={CB.h + 8} rx={2} fill="none" stroke={INK} strokeWidth={1.8} opacity={sketchA} />
          )}
        </g>
      )}
      <Label x={CB.x + CB_W / 2} y={CB.y - 28} size={30} opacity={v(scene.lbl2nd) * (1 - l5out)}>
        ConceptARC · 160 puzzles
      </Label>
      {/* a sketch: one partly-right puzzle grows out of its segment — three test boards, two right, one wrong */}
      {sketchA > 0.01 && (
        <g opacity={sketchA} transform={`translate(${lerp(segX, SK.cx, sketchU)} ${lerp(segY, SK.cy, sketchU)}) scale(${lerp(0.04, 1, sketchU)})`}>
          <Label x={0} y={-1.5 * SK.s - 26} size={24} color={SOFT} opacity={clamp((sketchU - 0.75) * 4)}>
            a sketch: one puzzle, three tests
          </Label>
          {SK_OK.map((ok, k) => {
            const bx = -SK_W / 2 + k * (3 * SK.s + SK.gap);
            const by = -1.5 * SK.s;
            return (
              <g key={k}>
                {SK_BITS[k].map((b, j) => (
                  <rect
                    key={j}
                    x={bx + (j % 3) * SK.s + 2}
                    y={by + Math.floor(j / 3) * SK.s + 2}
                    width={SK.s - 4}
                    height={SK.s - 4}
                    rx={4}
                    fill={b ? (ok ? MEMORY : '#2b303b') : EMPTY}
                    stroke={BOARD}
                    strokeOpacity={0.2}
                  />
                ))}
                <rect x={bx - 4} y={by - 4} width={3 * SK.s + 8} height={3 * SK.s + 8} rx={7} fill="none" stroke={ok ? MEMORY : '#5b6170'} strokeWidth={3.5} />
                <Label x={bx + 1.5 * SK.s} y={by + 3 * SK.s + 38} size={28} color={ok ? MEMORY : SOFT} opacity={clamp((sketchU - 0.75) * 4)}>
                  {ok ? 'right' : 'wrong'}
                </Label>
              </g>
            );
          })}
        </g>
      )}

      {/* two copies of one board: each corner marker sends an arrow to its own rule's output */}
      {handA > 0.01 && (
        <g opacity={handA}>
          {[HB.xa, HB.xb].map((x0, j) => (
            <g key={j}>
              {HAND.map((on, k) => (on ? <Cell key={k} x={x0 + (k % HB.n) * HB.s} y={HB.y + Math.floor(k / HB.n) * HB.s} s={HB.s} color={`url(#${ID}-input)`} id={ID} /> : null))}
              <Cell x={x0} y={HB.y} s={HB.s} color={j ? MARK_B : MARK} id={ID} glow={0.6 + 0.4 * Math.sin(life * 300 + j * 2)} />
              <rect x={x0} y={HB.y} width={HB.s * HB.n} height={HB.s * HB.n} rx={6} fill="none" stroke={BOARD} strokeOpacity={0.8} strokeWidth={2} />
              <Label x={x0 + HB.s + 10} y={HB.y - 14} size={24} anchor="start" color={j ? MARK_B : MARK} opacity={v(scene.markLbl)}>
                {j ? 'marker B' : 'marker A'}
              </Label>
            </g>
          ))}
          <Label x={HB.xa} y={HB.y + HB.n * HB.s + 40} size={20} anchor="start" color={SOFT}>
            a sketch
          </Label>
        </g>
      )}
      {forkA > 0.01 && handA > 0.01 && (
        <g opacity={handA}>
          {[0, 1].map((j) => {
            // marker A → rule 1; marker B → rule 2, until both markers mean the same rule (then B → rule 1 too)
            const ty = j ? lerp(OY[1] + 1.5 * OS, OY[0] + 1.5 * OS + 14, same) : OY[0] + 1.5 * OS - 8;
            const ax = HB.xa + HB.s / 2;
            const bxl = HB.xb;
            const gapX = (HB.xa + HB.n * HB.s + HB.xb) / 2;
            const low = HB.y + HB.n * HB.s + 18;
            const d = j
              ? `M${bxl},${HB.y + HB.s / 2} H${gapX} V${low} H${OX - 80} C${OX - 40},${low} ${OX - 52},${ty} ${OX - 12},${ty}`
              : `M${ax},${HB.y} V${HB.y - 44} H${OX - 80} C${OX - 40},${HB.y - 44} ${OX - 52},${ty} ${OX - 12},${ty}`;
            const col = j ? MARK_B : MARK;
            return (
              <g key={j}>
                <path d={d} fill="none" stroke={col} strokeWidth={3} pathLength={1} strokeDasharray={`${forkA} 1`} />
                {forkA > 0.95 && <path d={`M${OX - 22},${ty - 8} L${OX - 10},${ty} L${OX - 22},${ty + 8}`} fill="none" stroke={col} strokeWidth={3} strokeLinejoin="round" />}
              </g>
            );
          })}
          {[OUT_A, OUT_B].map((out, j) => (
            <g key={j} opacity={clamp(forkA * 2) * (j ? 1 - same : 1)}>
              {out.map((b, k) => (
                <rect key={k} x={OX + (k % 3) * OS} y={OY[j] + Math.floor(k / 3) * OS} width={OS - 3} height={OS - 3} rx={4} fill={b ? RIGHT : EMPTY} stroke={BOARD} strokeOpacity={0.25} />
              ))}
              <rect x={OX - 3} y={OY[j] - 3} width={3 * OS + 3} height={3 * OS + 3} rx={5} fill="none" stroke={BOARD} strokeOpacity={0.75} strokeWidth={1.5} />
            </g>
          ))}
          <Label x={OX + 3 * OS + 18} y={OY[0] + 1.5 * OS - 2} size={24} anchor="start" color={MARK} opacity={clamp(forkA * 2 - 1)}>
            marker A: rule 1
          </Label>
          <Label x={OX + 3 * OS + 18} y={OY[1] + 1.5 * OS + 8} size={24} anchor="start" color={MARK_B} opacity={clamp(forkA * 2 - 1) * (1 - clamp(same * 2))}>
            marker B: rule 2
          </Label>
          <Label x={OX + 3 * OS + 18} y={OY[0] + 1.5 * OS + 30} size={24} anchor="start" color={MARK_B} opacity={clamp(same * 2 - 1)}>
            marker B: rule 1
          </Label>
        </g>
      )}
      {[
        { x: BARS.xa, u: v(scene.barA), a: v(scene.barsA), name: 'two rules', val: '56.7%' },
        { x: BARS.xb, u: v(scene.barB), a: v(scene.barsB), name: 'same rule', val: '40 / 40' },
      ].map((b) =>
        b.a > 0.01 ? (
          <g key={b.name} opacity={b.a}>
            <path d={`M${b.x - 14},${BARS.base}H${b.x + BARS.w + 14}`} stroke={BOARD} strokeOpacity={0.6} strokeWidth={2} />
            <rect x={b.x} y={BARS.base - BARS.max} width={BARS.w} height={BARS.max} rx={6} fill="none" stroke={BOARD} strokeOpacity={0.3} strokeDasharray="5 6" />
            <rect x={b.x} y={BARS.base - BARS.max * b.u} width={BARS.w} height={BARS.max * b.u} rx={6} fill={RIGHT} opacity={0.9} />
            <rect x={b.x} y={BARS.base - BARS.max * b.u} width={BARS.w} height={BARS.max * b.u} rx={6} fill={`url(#${ID}-sheen)`} />
            <Label x={b.x + BARS.w / 2} y={BARS.base + 32} size={24} color={INK}>
              {b.name}
            </Label>
            <Label x={b.x + BARS.w / 2} y={BARS.base - BARS.max * b.u - 14} size={34} weight={700} opacity={clamp(b.u * 4 - 0.2)}>
              {b.val}
            </Label>
          </g>
        ) : null,
      )}

      {/* the marker-count ruler (invented values), drawn large: ticks 1–6 */}
      {rulerA > 0.01 && (
        <g opacity={rulerA}>
          <Label x={RU.x - 20} y={RU.y - TICK_H - 70} size={32} anchor="start" color={INK}>
            marker count (invented values)
          </Label>
          <path d={`M${RU.x - 30},${RU.y}H${tickX(6) + 30}`} stroke={BOARD} strokeOpacity={0.6} strokeWidth={2} />
          {[1, 2, 3, 4, 5, 6].map((n) => {
            const x = tickX(n);
            const shown = SHOWN.includes(n);
            const bad = n === 5 ? crack1 : 0;
            return (
              <g key={n}>
                <rect x={x - 22} y={RU.y - TICK_H} width={44} height={TICK_H} rx={6} fill={shown ? EXAMPLE : '#1b2130'} stroke={BOARD} strokeOpacity={0.7} strokeWidth={1.5} />
                {bad > 0.01 && <rect x={x - 22} y={RU.y - TICK_H} width={44} height={TICK_H} rx={6} fill={WRONG} stroke={WRONG} strokeWidth={1.5} opacity={bad} />}
                {/* with the needed value itself shown in an example: the same tick, now an example's */}
                {n === 5 && s1240 > 0.01 && (
                  <g opacity={s1240}>
                    <rect x={x - 22} y={RU.y - TICK_H} width={44} height={TICK_H} rx={6} fill={EXAMPLE} stroke={BOARD} strokeOpacity={0.7} strokeWidth={1.5} />
                    <rect x={x - 31} y={RU.y - TICK_H - 9} width={62} height={TICK_H + 18} rx={10} fill="none" stroke={INK} strokeWidth={2.5} />
                  </g>
                )}
                <Label x={x} y={RU.y + 38} size={32} color={SOFT}>
                  {String(n)}
                </Label>
              </g>
            );
          })}
          <Label x={tickX(2)} y={RU.y - TICK_H - 18} size={22} color={EXAMPLE}>
            shown in examples
          </Label>
          <Label x={tickX(5)} y={RU.y - TICK_H - 18} size={26} weight={700} color={WRONG} opacity={clamp(crack1 * 2)}>
            needed: 5
          </Label>
          {crack2 > 0.01 && (
            <g opacity={clamp(crack2 * 2)}>
              <path d={`M${tickX(4) - 16},${RU.y + 50}V${RU.y + 60}H${tickX(6) + 16}V${RU.y + 50}`} fill="none" stroke={WRONG} strokeWidth={2.5} pathLength={1} strokeDasharray={`${crack2} 1`} />
              <Label x={tickX(5)} y={RU.y + 94} size={24} color={WRONG}>
                0 / 40 between shown values
              </Label>
            </g>
          )}
          <Label x={tickX(5)} y={RU.y + 130} size={24} weight={700} color={INK} opacity={s1240}>
            with 5 shown in an example: 12 / 40
          </Label>
        </g>
      )}
      <Label x={1035} y={366} size={96} weight={700} opacity={v(scene.s0120) * (1 - l7out)}>
        0 / 120
      </Label>
      <Label x={1035} y={412} size={24} color={SOFT} opacity={v(scene.s0120) * (1 - l7out)}>
        value not shown
      </Label>

      {/* the line that runs to its wall */}
      {propA > 0.01 && (
        <g opacity={propA}>
          <rect x={PG.x} y={PG.y} width={PG.cols * PG.s} height={PG.rows * PG.s} rx={8} fill={EMPTY} />
          <path
            d={Array.from({ length: PG.cols - 1 }, (_, c) => `M${PG.x + (c + 1) * PG.s},${PG.y}v${PG.rows * PG.s}`).join('') + `M${PG.x},${PG.y + PG.s}h${PG.cols * PG.s}M${PG.x},${PG.y + 2 * PG.s}h${PG.cols * PG.s}`}
            stroke={BOARD}
            strokeOpacity={0.08}
          />
          <Cell x={PG.x} y={PG.y + PG.s} s={PG.s} color={`url(#${ID}-input)`} id={ID} glow={0.5} />
          {Array.from({ length: 8 }, (_, k) => {
            const a = clamp(run - k);
            const end = k === 7 ? pastGlow : 0;
            return a > 0.01 ? <Cell key={k} x={PG.x + (k + 1) * PG.s} y={PG.y + PG.s} s={PG.s} color={RIGHT} id={ID} opacity={a} glow={bump(a) * 1.5 + end * 1.6} /> : null;
          })}
          <rect x={PG.x + 9 * PG.s} y={PG.y} width={PG.s} height={PG.rows * PG.s} fill={DIVIDER} />
          <rect x={PG.x} y={PG.y} width={PG.cols * PG.s} height={PG.rows * PG.s} rx={8} fill="none" stroke={BOARD} strokeOpacity={0.8} strokeWidth={2} />
          <Label x={PG.x - 14} y={PG.y + 1.5 * PG.s + 9} size={26} anchor="end" color={CELL}>
            seed
          </Label>
          <Label x={PG.x + 9.5 * PG.s} y={PG.y - 16} size={26} color={BOARD}>
            wall
          </Label>
          {/* how far the examples went */}
          <path d={`M${PG.x + PG.s + 4},${PG.y - 12}v-10H${PG.x + 4 * PG.s - 4}v10`} fill="none" stroke={pastGlow > 0 ? INK : EXAMPLE} strokeWidth={2 + 1.5 * pastGlow} />
          <Label x={PG.x + 2.5 * PG.s} y={PG.y - 34} size={28} color={pastGlow > 0 ? INK : EXAMPLE}>
            examples: 3 cells
          </Label>
          {v(scene.tested) > 0.01 && (
            <g opacity={v(scene.tested)}>
              <path d={`M${PG.x + PG.s + 4},${PG.y + PG.rows * PG.s + 12}v10H${PG.x + 9 * PG.s - 4}v-10`} fill="none" stroke={RIGHT} strokeWidth={2} />
              <Label x={PG.x + 5 * PG.s} y={PG.y + PG.rows * PG.s + 56} size={30} color={RIGHT}>
                tested: 8 cells
              </Label>
            </g>
          )}
          <Label x={PG.x + PG.cols * PG.s + 10} y={PG.y + PG.rows * PG.s} size={20} anchor="start" color={SOFT}>
            a sketch: tests ran 2 to 8 cells out
          </Label>
          {v(scene.s48) > 0.01 && (
            <g opacity={v(scene.s48)}>
              <Label x={1070} y={346} size={96} weight={700}>
                48 / 48
              </Label>
              <Label x={1070} y={390} size={26} color={SOFT}>
                tests right
              </Label>
            </g>
          )}
        </g>
      )}

      {/* the end: the nested board, where the examples reach */}
      {nestA > 0.01 && (
        <g opacity={nestA}>
          <Label x={COL_X - 4} y={118} size={28} anchor="start">
            examples
          </Label>
          {EX.map((e) => (
            <NestPair key={e.d} x={COL_X} top={e.top} depth={e.d} s={5} id={ID} />
          ))}
          {ex5 > 0.01 && (
            <g opacity={clamp(ex5 * 1.5)}>
              <NestPair x={COL_X} top={lerp(EX5_TOP - 60, EX5_TOP, ex5)} depth={5} s={5} id={ID} outline={INK} glow={ex5 * (1 - fixed * 0.6)} />
              <Label x={COL_X - 4} y={EX5_TOP + 2 * nestHalf(5, 5) + 34} size={22} anchor="start" color={INK}>
                +1 at 5 frames
              </Label>
            </g>
          )}
          <NestedBoard cx={NB.cx} cy={NB.cy} s={NB.s} depth={5} id={ID} fill={1} wrongAt={2} wrong={1 - fixed} />
          <rect x={NB.cx - reachHalf} y={NB.cy - reachHalf} width={2 * reachHalf} height={2 * reachHalf} rx={6} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="9 7" strokeDashoffset={-life * 600} />
          <Label x={NB.cx} y={NB.cy - nbHalf - 20} size={28}>
            {reach > 4 ? 'examples now reach here' : 'examples reach here'}
          </Label>
          {/* beside the second line: two tries, and then what fixed means */}
          <Label x={NB.cx + nbHalf + 14} y={NB.cy - nbHalf + 20} size={24} anchor="start" color={SOFT} opacity={v(scene.triesTag) * (1 - fixed)}>
            two tries
          </Label>
          <g opacity={fixed}>
            <Label x={NB.cx + nbHalf + 14} y={NB.cy - nbHalf + 24} size={28} anchor="start" color={INK}>
              fixed at two tries;
            </Label>
            <Label x={NB.cx + nbHalf + 14} y={NB.cy - nbHalf + 60} size={28} anchor="start" color={SOFT}>
              {'first try 15 → 16 / 24'}
            </Label>
          </g>
          <Label x={NB.cx + nbHalf + 14} y={NB.cy + nbHalf} size={20} anchor="start" color={SOFT}>
            test
          </Label>
          {v(scene.sortRow) > 0.01 && (
            <g opacity={v(scene.sortRow)}>
              <BarRow x={SORT_ROW.x} base={SORT_ROW.base} pitch={SORT_ROW.pitch} h={SORT_ROW.h} ids={SORT_IDS} />
              <Label x={SORT_ROW.x + 8 * SORT_ROW.pitch + 16} y={SORT_ROW.base - 4} size={22} anchor="start" color={SOFT}>
                sorting, 8 bars: partly sorted
              </Label>
            </g>
          )}
        </g>
      )}
      {v(scene.words) > 0.01 && (
        <g opacity={v(scene.words)} transform={`translate(${(1 - v(scene.words)) * 16} 0)`}>
          <Label x={700} y={270} size={50} weight={700} anchor="start">
            Where examples end,
          </Label>
          <Label x={700} y={336} size={50} weight={700} anchor="start" color={RIGHT} opacity={v(scene.line2)}>
            a rule can end.
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

// Where Examples End, chapter 3: a nested-frame board — first an input and its answer, then a test that grows past the
// examples' depth until one call goes wrong; a sorting row that breaks step by step past five bars; then one example
// at the hard size, which puts nesting right at two tries and half-fixes sorting.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BOARD,
  BarRow,
  CastDefs,
  EXAMPLE,
  INK,
  Label,
  NestPair,
  NestedBoard,
  Padlock,
  PairArrow,
  Pips,
  RIGHT,
  SORTED_IDS,
  SORT_H,
  SORT_TINT,
  SortPair,
  WRONG,
  bump,
  clamp,
  lerp,
  nestHalf,
  nestSide,
  smooth,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'where-examples-end-3';
const SOFT = '#aab0ba';

// layout
const A = { cx: 620, cy: 300, s: 14 }; // the nested board alone
const PAIR = { inX: 470, outX: 790, s: 12 }; // the example pair, large
const B = { cx: 400, cy: 284, s: 12 }; // beside the sorting row
const SORT_CX = 880;
const SORT_BASE = 396;
const SORT_HT = 220;
const PITCH = 52;
const BAR_W = 36;
const COL_X = 40; // example column, left edge
const WRONG_AT = 2;

// the sorting row's states: slot of each bar id (an example)
type SortState = { n: number; slot: (number | null)[] };
const ST: SortState[] = [
  { n: 4, slot: [0, 1, 2, 3, null, null, null, null] }, // 0 four, mixed
  { n: 4, slot: [2, 0, 3, 1, null, null, null, null] }, // 1 four, sorted
  { n: 5, slot: [2, 0, 3, 1, null, null, 4, null] }, // 2 five, sorted: the fifth is the tallest
  { n: 6, slot: [3, 1, 4, 2, null, 0, 5, null] }, // 3 six, sorted
  { n: 7, slot: [2, 0, 5, 1, 6, 3, 4, null] }, // 4 seven, jumbled
  { n: 8, slot: [0, 3, 2, 6, 5, 1, 4, 7] }, // 5 eight, jumbled
  { n: 8, slot: [3, 1, 4, 2, 7, 0, 6, 5] }, // 6 eight, partly sorted
];
const WRONG_SIZE: (number | null)[] = [5, 1, 3, 0, 7, 2, null, null];
const SMALL = { pitch: 30, h: 150, wrongX: 680, rightX: 960 };
const CHIPS = ['6 bars: 29 / 36', '7 bars: 8 / 24', '8 bars: 1 / 24'];
const TAG_HOME = { x: 1060, y: 72 }; // where the two-tries tag stays once the chips go

// example columns: each nesting input board is EX_W px wide, so its frames can be counted
const EX_W = 68;
const COLN = [1, 2, 3].map((d, i) => ({ d, top: 140 + i * (EX_W + 16), s: EX_W / nestSide(d) }));
const COLS = [
  { ids: [0, 1], base: 192 },
  { ids: [4, 1, 3], base: 262 },
  { ids: [2, 0, 5, 3], base: 332 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const depth = tl.channel('depth', 0);
  const bx = tl.channel('bx', A.cx);
  const by = tl.channel('by', A.cy);
  const bs = tl.channel('bs', A.s);
  const fill = tl.channel('fill', 0);
  const flash = tl.channel('flash', 0);
  const wave = tl.channel('wave', 0);
  const hl4 = tl.channel('hl4', 0);
  const flicker = tl.channel('flicker', 0);
  const wrong = tl.channel('wrong', 0);
  const flare = tl.channel('flare', 0);
  const redFrame = tl.channel('redFrame', 0);
  const fits = tl.channel('fits', 0);
  const pairIn = tl.channel('pairIn', 0);
  const colN = tl.channel('colN', 0);
  const colNGlow = tl.channel('colNGlow', 0);
  const colS = tl.channel('colS', 0);
  const colB = tl.channel('colB', 0);
  const colBGlow = tl.channel('colBGlow', 0);
  const slotN = tl.channel('slotN', 0);
  const slotS = tl.channel('slotS', 0);
  const hdrEx = tl.channel('hdrEx', 0);
  const hdr13 = tl.channel('hdr13', 0);
  const hdr24 = tl.channel('hdr24', 0);
  const tTest = tl.channel('tTest', 0);
  const tNest = tl.channel('tNest', 0);
  const t4 = tl.channel('t4', 0);
  const t5 = tl.channel('t5', 0);
  const tCall = tl.channel('tCall', 0);
  const tSort = tl.channel('tSort', 0);
  const t5b = tl.channel('t5b', 0);
  const t8b = tl.channel('t8b', 0);
  const s2936 = tl.channel('s2936', 0);
  const move = tl.channel('move', 0);
  const pips = tl.channel('pips', 0);
  const sortIn = tl.channel('sortIn', 0);
  const sortSt = tl.channel('sortSt', 0);
  const ok = tl.channel('ok', 0);
  const bad = tl.channel('bad', 0);
  const chips = tl.channel('chips', 0);
  const chipsOut = tl.channel('chipsOut', 0);
  const small = tl.channel('small', 0);
  const smallRight = tl.channel('smallRight', 0);
  const s324 = tl.channel('s324', 0);
  const mv324 = tl.channel('mv324', 0);
  const fork = tl.channel('fork', 0);
  const q1 = tl.channel('q1', 0);
  const q2 = tl.channel('q2', 0);
  const locks = tl.channel('locks', 0);
  const sortHide = tl.channel('sortHide', 0);
  const r2 = tl.channel('r2', 0);
  const r2b = tl.channel('r2b', 0);
  const r1 = tl.channel('r1', 0);
  const r1b = tl.channel('r1b', 0);
  const rowsOut = tl.channel('rowsOut', 0);
  const s24 = tl.channel('s24', 0);
  const s0 = tl.channel('s0', 0);
  const s13 = tl.channel('s13', 0);
  const link = tl.channel('link', 0);
  const verdict = tl.channel('verdict', 0);
  const tSort8 = tl.channel('tSort8', 0);
  const smallSlots = tl.channel('smallSlots', 0);
  const r2t = tl.channel('r2t', 0);
  const t36 = tl.channel('t36', 0);
  const rerun = tl.channel('rerun', 0);
  const tagMove = tl.channel('tagMove', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — fresh puzzles; the examples stay easy, the test gets harder
  tl.tween(depth, 3, { at: 0.3, dur: 3.2, ease: ease.linear });
  tl.tween(tTest, 1, { at: 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(colN, 1, { at: voice.on(0, 'fresh'), dur: 1.0, ease: ease.enter });
  tl.tween(hdrEx, 1, { at: voice.on(0, 'fresh'), dur: 0.6, ease: ease.enter });
  tl.tween(colNGlow, 1, { at: voice.on(0, 'examples'), dur: 1.4, ease: ease.linear });
  tl.tween(colNGlow, 0, { at: voice.on(0, 'harder'), dur: 0.01, ease: ease.linear });
  tl.tween(depth, 4, { at: voice.on(0, 'harder'), dur: 0.9, ease: ease.move });

  // 1 — nesting: an input and its answer, with only the cells inside every frame colored; examples show one to three
  tl.tween(tTest, 0, { at: voice.on(1, 'nesting') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(tNest, 1, { at: voice.on(1, 'nesting'), dur: 0.5, ease: ease.enter });
  tl.tween(wave, 1, { at: voice.on(1, 'frames sit'), dur: 1.6, ease: ease.linear });
  const RULE = voice.on(1, 'rule says');
  tl.tween(depth, 3, { at: RULE, dur: 0.9, ease: ease.move });
  tl.tween(bx, PAIR.outX, { at: RULE, dur: 0.9, ease: ease.move });
  tl.tween(bs, PAIR.s, { at: RULE, dur: 0.9, ease: ease.move });
  tl.tween(pairIn, 1, { at: RULE + 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(fill, 1, { at: voice.on(1, 'inside every'), dur: 0.6, ease: ease.enter });
  tl.tween(flash, 1, { at: voice.on(1, 'inside every'), dur: 1.2, ease: ease.linear });
  tl.tween(hdrEx, 0, { at: voice.on(1, 'one to three') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(hdr13, 1, { at: voice.on(1, 'one to three'), dur: 0.5, ease: ease.enter });
  tl.tween(colNGlow, 1, { at: voice.on(1, 'one to three'), dur: 1.4, ease: ease.linear });

  // 2 — the test: four frames, nearly perfect; five, 29 right out of 36
  const FOUR = voice.on(2, 'four');
  tl.tween(pairIn, 0, { at: FOUR - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(bx, A.cx, { at: FOUR, dur: 0.8, ease: ease.move });
  tl.tween(bs, A.s, { at: FOUR, dur: 0.8, ease: ease.move });
  tl.tween(depth, 4, { at: FOUR, dur: 0.8, ease: ease.move });
  tl.tween(tNest, 0, { at: FOUR - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(t4, 1, { at: FOUR, dur: 0.4, ease: ease.enter });
  tl.tween(hl4, 1, { at: FOUR + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(hl4, 0, { at: voice.on(2, 'nearly'), dur: 1.0, ease: ease.move });
  tl.tween(flash, 2, { at: voice.on(2, 'nearly'), dur: 1.2, ease: ease.linear });
  tl.tween(t4, 0, { at: voice.on(2, 'five') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(t5, 1, { at: voice.on(2, 'five'), dur: 0.4, ease: ease.enter });
  tl.tween(depth, 5, { at: voice.on(2, 'five'), dur: 0.8, ease: ease.move });
  tl.tween(flicker, 1, { at: voice.on(2, 'frames#2'), dur: 0.3, ease: ease.linear });
  tl.tween(flicker, 0, { at: voice.on(2, 'slips'), dur: 0.4, ease: ease.linear });
  tl.tween(wrong, 1, { at: voice.on(2, 'slips'), dur: 0.4, ease: ease.enter });
  tl.tween(flare, 1, { at: voice.on(2, 'slips'), dur: 0.3, ease: ease.enter });
  tl.tween(flare, 0, { at: voice.on(2, 'slips') + 0.5, dur: 1.0, ease: ease.move });
  tl.tween(s2936, 1, { at: voice.on(2, '29'), dur: 0.5, ease: ease.enter });
  tl.tween(t36, 1, { at: voice.on(2, '36'), dur: 0.4, ease: ease.enter });
  tl.tween(pips, 29, { at: voice.on(2, '29'), dur: voice.after(2, '36') - voice.on(2, '29'), ease: ease.linear });

  // 3 — sorting: shortest to tallest; examples show two to four bars
  const L3 = voice.at(3);
  tl.tween(move, 1, { at: L3, dur: 1.3, ease: ease.move });
  tl.tween(bx, B.cx, { at: L3, dur: 1.3, ease: ease.move });
  tl.tween(by, B.cy, { at: L3, dur: 1.3, ease: ease.move });
  tl.tween(bs, B.s, { at: L3, dur: 1.3, ease: ease.move });
  const SORT_EX = voice.on(3, 'examples');
  tl.tween(hdr13, 0, { at: L3, dur: 0.4, ease: ease.move });
  tl.tween(hdrEx, 1, { at: L3 + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(colN, 0, { at: SORT_EX - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(hdrEx, 0, { at: voice.on(3, 'two to four') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(tSort, 1, { at: voice.on(3, 'sorting'), dur: 0.5, ease: ease.enter });
  tl.tween(sortIn, 1, { at: voice.on(3, 'bars'), dur: 0.7, ease: ease.enter });
  tl.tween(sortSt, 1, { at: voice.on(3, 'lined'), dur: 1.2, ease: ease.move });
  tl.tween(ok, 1, { at: voice.on(3, 'tallest'), dur: 0.5, ease: ease.enter });
  tl.tween(colS, 1, { at: SORT_EX, dur: 0.8, ease: ease.enter });
  tl.tween(hdr24, 1, { at: voice.on(3, 'two to four'), dur: 0.5, ease: ease.enter });

  // 4 — holds through five; then it drops, step by step; at eight, hardly any right
  const L4 = voice.at(4);
  tl.tween(s2936, 0, { at: L4, dur: 0.5, ease: ease.move });
  tl.tween(tSort, 0, { at: voice.on(4, 'five') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(t5b, 1, { at: voice.on(4, 'five'), dur: 0.4, ease: ease.enter });
  tl.tween(sortSt, 2, { at: voice.on(4, 'five'), dur: 0.8, ease: ease.move });
  const DROP = voice.on(4, 'drops');
  const EIGHT = voice.on(4, 'eight');
  const mid = (DROP + EIGHT) / 2 + 0.05;
  tl.tween(t5b, 0, { at: DROP - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(sortSt, 3, { at: DROP - 0.05, dur: 0.35, ease: ease.move });
  tl.tween(chips, 1, { at: DROP, dur: 0.3, ease: ease.enter });
  tl.tween(sortSt, 4, { at: mid, dur: 0.35, ease: ease.move });
  tl.tween(chips, 2, { at: mid, dur: 0.3, ease: ease.enter });
  tl.tween(ok, 0, { at: mid, dur: 0.3, ease: ease.move });
  tl.tween(bad, 1, { at: mid, dur: 0.3, ease: ease.enter });
  tl.tween(sortSt, 5, { at: EIGHT + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(chips, 3, { at: EIGHT + 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(t8b, 1, { at: EIGHT, dur: 0.4, ease: ease.enter });

  // 5 — the failures differ: only 3 of 24 sorting answers the right size; nesting answers fit, one call wrong
  const L5 = voice.at(5);
  tl.tween(chipsOut, 1, { at: L5, dur: 0.5, ease: ease.move });
  tl.tween(tagMove, 1, { at: L5, dur: 1.0, ease: ease.move });
  tl.tween(colS, 0, { at: L5, dur: 0.6, ease: ease.move });
  tl.tween(hdr24, 0, { at: L5, dur: 0.5, ease: ease.move });
  tl.tween(small, 1, { at: voice.on(5, 'eight bars'), dur: 0.9, ease: ease.move });
  tl.tween(s324, 1, { at: voice.on(5, '3'), dur: 0.5, ease: ease.enter });
  tl.tween(smallRight, 1, { at: voice.on(5, 'right size'), dur: 0.8, ease: ease.move });
  tl.tween(smallSlots, 1, { at: voice.on(5, 'right size'), dur: 0.5, ease: ease.enter });
  tl.tween(fits, 1, { at: voice.on(5, 'is too'), dur: 0.7, ease: ease.draw });
  tl.tween(redFrame, 1, { at: voice.on(5, 'inside-or-outside'), dur: 0.5, ease: ease.enter });
  tl.tween(tCall, 1, { at: voice.on(5, 'inside-or-outside'), dur: 0.5, ease: ease.enter });

  // 6 — two stories; rerun, changing only the examples
  const L6 = voice.at(6);
  for (const c of [small, smallRight, smallSlots, fits, tCall]) tl.tween(c, 0, { at: L6, dur: 0.6, ease: ease.move });
  tl.tween(mv324, 1, { at: L6, dur: 0.9, ease: ease.move });
  tl.tween(colB, 1, { at: L6 + 0.4, dur: 1.0, ease: ease.enter });
  tl.tween(hdrEx, 1, { at: L6 + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(fork, 1, { at: voice.on(6, 'either'), dur: 0.6, ease: ease.draw });
  tl.tween(q1, 1, { at: voice.on(6, 'cant'), dur: 0.5, ease: ease.enter });
  tl.tween(q2, 1, { at: voice.on(6, 'never'), dur: 0.5, ease: ease.enter });
  tl.tween(colBGlow, 1, { at: voice.on(6, 'changing'), dur: 0.5, ease: ease.enter });
  tl.tween(rerun, 1, { at: voice.on(6, '24 tests'), dur: 0.5, ease: ease.enter });
  tl.tween(rerun, 0, { at: voice.end(9), dur: 0.5, ease: ease.move });

  // 7 — one example at the hard size, five frames or eight bars; every test input identical
  const L7 = voice.at(7);
  for (const c of [fork, q1, q2, s324, t5, t8b]) tl.tween(c, 0, { at: L7, dur: 0.5, ease: ease.move });
  tl.tween(colBGlow, 0, { at: L7, dur: 0.6, ease: ease.move });
  tl.tween(slotN, 1, { at: voice.on(7, 'five frames'), dur: 0.9, ease: ease.move });
  tl.tween(slotS, 1, { at: voice.on(7, 'eight bars'), dur: 0.9, ease: ease.move });
  tl.tween(locks, 1, { at: voice.on(7, 'identical'), dur: 0.5, ease: ease.pop });

  // 8 — nesting: 19 of 24 → all 24 with two tries; on the first try, 15 → 16
  const L8 = voice.at(8);
  tl.tween(sortHide, 1, { at: L8, dur: 0.6, ease: ease.move });
  tl.tween(flare, 1, { at: voice.on(8, '19'), dur: 0.3, ease: ease.enter });
  tl.tween(r2, 1, { at: voice.on(8, '19'), dur: 0.5, ease: ease.enter });
  tl.tween(r2b, 1, { at: voice.on(8, 'all'), dur: 0.5, ease: ease.enter });
  tl.tween(r2t, 1, { at: voice.on(8, 'counting'), dur: 0.5, ease: ease.enter });
  tl.tween(flare, 0, { at: voice.on(8, 'all'), dur: 0.4, ease: ease.move });
  tl.tween(wrong, 0, { at: voice.on(8, 'all'), dur: 0.6, ease: ease.move });
  tl.tween(redFrame, 0, { at: voice.on(8, 'all'), dur: 0.6, ease: ease.move });
  tl.tween(r1, 1, { at: voice.on(8, 'first'), dur: 0.5, ease: ease.enter });
  tl.tween(r1b, 1, { at: voice.on(8, 'barely'), dur: 0.5, ease: ease.enter });

  // 9 — sorting eight: none right → about half
  const L9 = voice.at(9);
  tl.tween(rowsOut, 1, { at: L9, dur: 0.6, ease: ease.move });
  tl.tween(s24, 1, { at: L9 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(sortHide, 0, { at: L9, dur: 0.6, ease: ease.move });
  tl.tween(tSort8, 1, { at: L9 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(s0, 1, { at: voice.on(9, 'none right'), dur: 0.4, ease: ease.enter });
  tl.tween(s0, 0, { at: voice.on(9, 'about'), dur: 0.3, ease: ease.move });
  tl.tween(s13, 1, { at: voice.on(9, 'about half'), dur: 0.5, ease: ease.enter });
  tl.tween(sortSt, 6, { at: voice.on(9, 'about'), dur: 1.0, ease: ease.move });
  tl.tween(bad, 0, { at: L9, dur: 0.5, ease: ease.move });

  // 10 — with two tries, the authors read the nesting cliff as the examples running out; long sorts stay hard
  tl.tween(locks, 0, { at: voice.at(10), dur: 0.5, ease: ease.move });
  tl.tween(link, 1, { at: voice.on(10, 'examples'), dur: 1.0, ease: ease.draw });
  tl.tween(verdict, 1, { at: voice.on(10, 'the authors read'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, depth, bx, by, bs, fill, flash, wave, hl4, flicker, wrong, flare, redFrame, fits, pairIn, colN, colNGlow,
    colS, colB, colBGlow, slotN, slotS, hdrEx, hdr13, hdr24, tTest, tNest, t4, t5, tCall, tSort, t5b, t8b, s2936, move,
    pips, sortIn, sortSt, ok, bad, chips, chipsOut, small, smallRight, s324, mv324, fork, q1, q2, locks, sortHide, r2, r2b, r1,
    r1b, rowsOut, s24, s0, s13, link, verdict, tSort8, smallSlots, r2t, t36, rerun, tagMove,
  };
}
const scene = buildScene();

function slotX(n: number, slot: number) {
  return SORT_CX - (n * PITCH) / 2 + slot * PITCH + (PITCH - BAR_W) / 2;
}

/** a small chip with a count in it */
function Chip({ cx, y, text, opacity, hot }: { cx: number; y: number; text: string; opacity: number; hot: boolean }) {
  if (opacity <= 0.005) return null;
  const w = text.length * 12.6 + 28;
  return (
    <g opacity={opacity}>
      <rect x={cx - w / 2} y={y - 20} width={w} height={36} rx={18} fill="#1c2029" stroke={hot ? WRONG : BOARD} strokeOpacity={hot ? 0.9 : 0.45} strokeWidth={1.5} />
      <Label x={cx} y={y + 7} size={22} color={INK}>
        {text}
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const move = smooth(v(scene.move));
  const cx = v(scene.bx);
  const cy = v(scene.by);
  const cs = v(scene.bs);
  const depth = v(scene.depth);
  const half = nestHalf(Math.ceil(depth - 0.001), cs);
  const half5 = nestHalf(5, cs);
  const top = cy - half5;
  const flashU = v(scene.flash);
  const flash = bump(clamp(flashU)) + bump(clamp(flashU - 1));
  const hl4 = v(scene.hl4);
  const wrong = v(scene.wrong);
  const flare = v(scene.flare);
  const waveU = v(scene.wave);
  // a wave of light runs in through the frames, outermost first
  const waveAt = (k: number) => bump(clamp(waveU * 1.6 - (4 - k) * 0.2)) * (waveU > 0 && waveU < 1 ? 1 : 0);
  const pairIn = smooth(v(scene.pairIn));

  // ── example columns ──
  const colN = v(scene.colN);
  const colNGlow = v(scene.colNGlow);
  const colS = v(scene.colS);
  const colB = v(scene.colB);
  const colBGlow = v(scene.colBGlow);
  const slotN = smooth(v(scene.slotN));
  const slotS = smooth(v(scene.slotS));
  const columns: ReactNode[] = [];
  if (colN > 0.01)
    COLN.forEach((e, i) => {
      const a = clamp(colN * 3 - i);
      const g = bump(clamp(colNGlow * 1.6 - i * 0.3));
      columns.push(<NestPair key={`n${i}`} x={COL_X - (1 - smooth(colN)) * 30} top={e.top} depth={e.d} s={e.s} id={ID} opacity={a} glow={g} />);
    });
  if (colS > 0.01)
    COLS.forEach((e, i) => {
      const a = clamp(colS * 3 - i);
      columns.push(<SortPair key={`s${i}`} x={COL_X} base={e.base} pitch={13} h={44} ids={e.ids} gap={28} opacity={a} />);
    });
  if (colB > 0.01) {
    const g = colBGlow > 0.01 ? 0.5 + 0.5 * Math.sin(life * 220) : 0;
    let x = COL_X;
    columns.push(
      <g key="b" opacity={colB}>
        {g > 0 && <rect x={COL_X - 10} y={128} width={204} height={152} rx={8} fill="none" stroke={INK} strokeOpacity={(0.35 + 0.45 * g) * colBGlow} strokeWidth={2} />}
        {[1, 2, 3].map((d) => {
          const h = nestHalf(d, 5);
          const el = <NestedBoard key={d} cx={x + h} cy={212 - h} s={5} depth={d} id={ID} fill={1} outline={EXAMPLE} />;
          x += 2 * h + 10;
          return el;
        })}
        {[2, 3, 4].map((n, i) => (
          <BarRow key={n} x={COL_X + [0, 30, 69][i]} base={266} pitch={9} h={30} ids={SORTED_IDS.filter((id) => id < n + (n === 4 ? 1 : 0) && (n !== 4 || id !== 4)).slice(0, n)} frame={EXAMPLE} />
        ))}
      </g>,
    );
    // the two added examples, one per family, each at the test's size
    columns.push(
      <g key="slots">
        <Label x={COL_X - 4} y={312} size={24} anchor="start" opacity={Math.max(slotN, slotS)}>
          +1 at test size
        </Label>
        {slotN > 0.01 && (
          <g opacity={slotN} transform={`translate(0 ${(1 - slotN) * -40})`}>
            <rect x={COL_X - 5} y={325} width={102} height={102} rx={6} fill="none" stroke={INK} strokeOpacity={0.75} strokeWidth={2} />
            <NestedBoard cx={COL_X + 46} cy={376} s={4} depth={5} id={ID} fill={1} outline={INK} />
            <Label x={COL_X + 112} y={384} size={24} anchor="start">
              5 frames
            </Label>
          </g>
        )}
        {slotS > 0.01 && (
          <g opacity={slotS} transform={`translate(0 ${(1 - slotS) * -40})`}>
            <BarRow x={COL_X} base={478} pitch={10} h={34} ids={SORTED_IDS} frame={INK} />
            <Label x={COL_X + 112} y={474} size={24} anchor="start">
              8 bars
            </Label>
          </g>
        )}
      </g>,
    );
  }

  // ── sorting row ──
  const st = v(scene.sortSt);
  const k0 = Math.min(ST.length - 1, Math.floor(st));
  const k1 = Math.min(ST.length - 1, k0 + 1);
  const u = smooth(st - k0);
  const small = smooth(v(scene.small));
  const sortHide = smooth(v(scene.sortHide));
  const sortIn = v(scene.sortIn) * (1 - small) * (1 - sortHide);
  const ok = v(scene.ok);
  const bad = v(scene.bad);
  const bars: ReactNode[] = [];
  for (let id = 0; id < 8; id++) {
    const a0 = ST[k0].slot[id];
    const a1 = ST[k1].slot[id];
    if (a0 === null && a1 === null) continue;
    const x0 = a0 === null ? slotX(ST[k1].n, a1 as number) : slotX(ST[k0].n, a0);
    const x1 = a1 === null ? x0 : slotX(ST[k1].n, a1);
    const vis = a0 === null ? u : a1 === null ? 1 - u : 1;
    const x = lerp(x0, x1, u);
    const lift = a0 !== null && a1 !== null && a0 !== a1 ? bump(u) * 26 : 0;
    const hh = SORT_H[id] * SORT_HT * (0.85 + 0.15 * vis) + Math.sin(life * 150 + id) * 1.5;
    bars.push(
      <g key={id} opacity={vis}>
        <rect x={x} y={SORT_BASE - hh - lift} width={BAR_W} height={hh} rx={5} fill={SORT_TINT[id]} />
        <rect x={x} y={SORT_BASE - hh - lift} width={BAR_W} height={hh} rx={5} fill={`url(#${ID}-sheen)`} />
      </g>,
    );
  }
  const nNow = lerp(ST[k0].n, ST[k1].n, u);
  const rowW = nNow * PITCH;
  const status = ok > bad ? RIGHT : WRONG;
  const statusA = Math.max(ok, bad);
  const chipsN = v(scene.chips);
  const chipsOut = smooth(v(scene.chipsOut));

  const locks = v(scene.locks);
  const link = v(scene.link);
  const fork = v(scene.fork);

  // scores
  const nestScoreY = cy + half5 + 62;
  const sortScoreY = SORT_BASE + 84;
  const rowsOut = smooth(v(scene.rowsOut));
  const tagMove = smooth(v(scene.tagMove));
  const mv = smooth(v(scene.mv324));
  const forkY = 506;
  const r2 = v(scene.r2);
  const r1 = v(scene.r1);

  return (
    <g>
      <CastDefs id={ID} />

      {/* example columns */}
      <Label x={COL_X - 4} y={118} size={28} anchor="start" opacity={v(scene.hdrEx) * Math.max(colN, colS, colB)}>
        examples
      </Label>
      <Label x={COL_X - 4} y={118} size={28} anchor="start" opacity={v(scene.hdr13)}>
        examples: 1–3 frames
      </Label>
      <Label x={COL_X - 4} y={118} size={28} anchor="start" opacity={v(scene.hdr24)}>
        examples: 2–4 bars
      </Label>
      {columns}

      {/* support line, from the added deep example to the test board */}
      {link > 0.01 && (
        <path
          d={`M${COL_X + 100},${360} C${COL_X + 190},${360} ${cx - half5 - 70},${cy} ${cx - half5 - 8},${cy}`}
          fill="none"
          stroke={RIGHT}
          strokeWidth={2.5}
          pathLength={1}
          strokeDasharray={`${link} 1`}
        />
      )}

      {/* the example pair, large: the frames alone → only the cells inside every frame colored */}
      {pairIn > 0.01 && (
        <g opacity={pairIn}>
          <NestedBoard cx={PAIR.inX} cy={A.cy} s={PAIR.s} depth={3} id={ID} fill={0} />
          <PairArrow x={PAIR.inX + nestHalf(3, PAIR.s) + 18} y={A.cy} w={PAIR.outX - PAIR.inX - 2 * nestHalf(3, PAIR.s) - 36} color={BOARD} />
          <Label x={PAIR.inX} y={A.cy + nestHalf(3, PAIR.s) + 40} size={28} color={SOFT}>
            input
          </Label>
          <Label x={PAIR.outX} y={A.cy + nestHalf(3, PAIR.s) + 40} size={28} color={RIGHT} opacity={clamp(v(scene.fill) * 1.5)}>
            answer
          </Label>
          <Label x={PAIR.inX - nestHalf(3, PAIR.s)} y={A.cy - nestHalf(3, PAIR.s) - 14} size={22} anchor="start" color={SOFT}>
            an example
          </Label>
        </g>
      )}

      {/* the nested board */}
      <NestedBoard
        cx={cx}
        cy={cy}
        s={cs}
        depth={depth}
        id={ID}
        fill={v(scene.fill)}
        wrongAt={WRONG_AT}
        wrong={wrong}
        flicker={v(scene.flicker)}
        highlight={(k) => (k === 4 ? hl4 : 0) + waveAt(k)}
      />
      {/* one frame, one inside-or-outside call wrong: a thin red ring around the innermost frame, no fill */}
      {v(scene.redFrame) > 0.01 && (
        <rect
          x={cx - 2.43 * cs - 4}
          y={cy - 2.43 * cs - 4}
          width={2 * (2.43 * cs + 4)}
          height={2 * (2.43 * cs + 4)}
          rx={cs * 0.3}
          fill="none"
          stroke={WRONG}
          strokeWidth={3}
          opacity={v(scene.redFrame)}
        />
      )}
      <Label x={cx + half + 12} y={cy + half} size={20} anchor="start" color={SOFT} opacity={(1 - pairIn) * clamp(depth) * (1 - r2 * (1 - rowsOut))}>
        test
      </Label>
      {/* flash of the cells inside every frame */}
      {flash > 0.01 && <rect x={cx - 1.5 * cs - 4} y={cy - 1.5 * cs - 4} width={3 * cs + 8} height={3 * cs + 8} rx={4} fill="none" stroke="#c9fff8" strokeWidth={3} opacity={flash} />}
      {flash > 0.01 && <rect x={cx - 1.5 * cs - 14} y={cy - 1.5 * cs - 14} width={3 * cs + 28} height={3 * cs + 28} rx={8} fill={RIGHT} opacity={0.18 * flash} />}
      {/* the wrong cell flares */}
      {flare > 0.01 && wrong > 0.01 && <circle cx={cx + cs} cy={cy - cs} r={cs * (1.2 + 1.2 * flare)} fill={WRONG} opacity={0.35 * flare} />}
      {/* every nesting answer is the right size */}
      {v(scene.fits) > 0.01 && (
        <g opacity={clamp(v(scene.fits) * 2)}>
          <rect x={cx - half5 - 8} y={cy - half5 - 8} width={2 * half5 + 16} height={2 * half5 + 16} rx={8} fill="none" stroke={RIGHT} strokeWidth={2} strokeDasharray="8 7" pathLength={1} />
          <Label x={cx} y={cy + half5 + 40} size={26} color={RIGHT}>
            right size
          </Label>
        </g>
      )}

      {/* the nested board's title */}
      <Label x={cx} y={top - 22} size={30} opacity={v(scene.tTest)}>
        test
      </Label>
      <Label x={(PAIR.inX + PAIR.outX) / 2} y={A.cy - nestHalf(3, PAIR.s) - 62} size={30} opacity={v(scene.tNest)}>
        nested frames
      </Label>
      <Label x={cx} y={top - 22} size={30} opacity={v(scene.t4)}>
        test: 4 frames
      </Label>
      <Label x={cx} y={top - 22} size={30} opacity={v(scene.t5)}>
        5 frames
      </Label>
      <Label x={cx} y={cy + half5 + 76} size={26} color={WRONG} opacity={v(scene.tCall)}>
        one frame, one call wrong
      </Label>

      {/* 29 / 36 */}
      {v(scene.s2936) > 0.01 && (
        <g opacity={v(scene.s2936)}>
          <Label x={lerp(1030, cx, move)} y={lerp(292, nestScoreY, move)} size={lerp(100, 52, move)} weight={700}>
            29 / 36
          </Label>
          <Pips cx={1030} y={318} n={36} lit={v(scene.pips)} per={12} size={18} gap={6} opacity={1 - move} />
          <Label x={lerp(1030, cx, move)} y={lerp(420, nestScoreY + 30, move)} size={22} color={SOFT} opacity={v(scene.t36)}>
            36 tests (Figure 5)
          </Label>
        </g>
      )}

      {/* the sorting row */}
      {sortIn > 0.01 && (
        <g opacity={sortIn}>
          {statusA > 0.01 && (
            <g opacity={statusA}>
              <rect x={SORT_CX - rowW / 2} y={SORT_BASE + 4} width={rowW} height={5} rx={2.5} fill={status} />
              <rect x={SORT_CX - rowW / 2 - 8} y={SORT_BASE - 4} width={rowW + 16} height={20} rx={10} fill={status} opacity={0.15} />
            </g>
          )}
          <Label x={SORT_CX} y={SORT_BASE + 40} size={26} color={RIGHT} opacity={ok * (1 - chipsOut * 0)}>
            sorted
          </Label>
          <Label x={SORT_CX} y={SORT_BASE + 40} size={26} color={WRONG} opacity={bad * (1 - mv * v(scene.s324))}>
            not sorted
          </Label>
          <path d={`M${SORT_CX - rowW / 2 - 10},${SORT_BASE + 1}h${rowW + 20}`} stroke={BOARD} strokeOpacity={0.5} strokeWidth={1.5} />
          {bars}
          <Label x={SORT_CX + rowW / 2 + 14} y={SORT_BASE - 4} size={20} anchor="start" color={SOFT} opacity={1 - v(scene.tSort8)}>
            test
          </Label>
        </g>
      )}
      {/* the drop, step by step (two tries) */}
      {chipsN > 0.01 && chipsOut < 0.999 && (
        <g opacity={1 - chipsOut}>
          {CHIPS.map((t, i) => (
            <Chip key={i} cx={SORT_CX + (i - 1) * 212} y={SORT_BASE + 90} text={t} opacity={clamp(chipsN - i)} hot={i === 2} />
          ))}
        </g>
      )}
      <Label x={lerp(SORT_CX, TAG_HOME.x, tagMove)} y={lerp(SORT_BASE + 140, TAG_HOME.y, tagMove)} size={22} color={SOFT} opacity={clamp(chipsN)}>
        two tries: either answer counts
      </Label>
      <Label x={SORT_CX} y={B.cy - nestHalf(5, B.s) - 22} size={30} opacity={v(scene.tSort) * (1 - small)}>
        sorting bars
      </Label>
      <Label x={SORT_CX} y={B.cy - nestHalf(5, B.s) - 22} size={30} opacity={v(scene.t5b)}>
        5 bars
      </Label>
      <Label x={SORT_CX} y={B.cy - nestHalf(5, B.s) - 22} size={30} opacity={v(scene.t8b) * (1 - small)}>
        8 bars
      </Label>
      <Label x={SORT_CX} y={SORT_BASE - SORT_HT - 34} size={30} opacity={v(scene.tSort8) * (1 - sortHide)}>
        test · 8 bars
      </Label>

      {/* the wrong-size answer beside the right one */}
      {small > 0.01 && (
        <g opacity={small}>
          <BarRow x={SMALL.wrongX} base={SORT_BASE} pitch={SMALL.pitch} h={SMALL.h} ids={WRONG_SIZE} slots={v(scene.smallSlots)} />
          <Label x={SMALL.wrongX + 4 * SMALL.pitch} y={SORT_BASE + 36} size={24} color={SOFT} opacity={v(scene.smallSlots)}>
            an example of a
          </Label>
          <Label x={SMALL.wrongX + 4 * SMALL.pitch} y={SORT_BASE + 64} size={24} color={WRONG} opacity={v(scene.smallSlots)}>
            wrong-size answer
          </Label>
          <Label x={(SMALL.wrongX + SMALL.rightX + 8 * SMALL.pitch) / 2} y={B.cy - nestHalf(5, B.s) - 22} size={30}>
            8 bars
          </Label>
        </g>
      )}
      {v(scene.smallRight) > 0.01 && (
        <g opacity={v(scene.smallRight)}>
          <BarRow x={SMALL.rightX} base={SORT_BASE} pitch={SMALL.pitch} h={SMALL.h} ids={SORTED_IDS} />
          <Label x={SMALL.rightX + 4 * SMALL.pitch} y={SORT_BASE + 36} size={26} color={RIGHT}>
            right answer
          </Label>
        </g>
      )}
      {v(scene.s324) > 0.01 && (
        <g opacity={v(scene.s324)}>
          <Label x={lerp(SMALL.wrongX + 4 * SMALL.pitch, SORT_CX, mv)} y={lerp(192, sortScoreY - 6, mv)} size={lerp(52, 40, mv)} weight={700}>
            3 / 24
          </Label>
          <Label x={lerp(SMALL.wrongX + 4 * SMALL.pitch, SORT_CX, mv)} y={lerp(232, sortScoreY + 26, mv)} size={24} color={SOFT}>
            the right size
          </Label>
        </g>
      )}

      {/* two stories */}
      {fork > 0.01 && (
        <g>
          <path d={`M640,${forkY - 20}v14M640,${forkY - 6}L590,${forkY + 18}M640,${forkY - 6}L690,${forkY + 18}`} fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={2} pathLength={1} strokeDasharray={`${fork} 1`} />
          <Label x={600} y={forkY + 52} size={32} anchor="end" opacity={v(scene.q1)}>
            can't do it?
          </Label>
          <Label x={680} y={forkY + 52} size={32} anchor="start" opacity={v(scene.q2)}>
            never shown one?
          </Label>
        </g>
      )}

      {/* identical test inputs */}
      {locks > 0.01 && (
        <g opacity={clamp(locks)}>
          <Padlock x={cx + half5 - 14} y={top - 30} s={0.9 * locks} />
          <g opacity={1 - sortHide}>
            <Padlock x={SORT_CX + 4 * PITCH - 14} y={top - 30} s={0.9 * locks} />
          </g>
          {/* in line 9 the rerun label says it; this one goes with the rows */}
          <Label x={640} y={556} size={28} color={BOARD} opacity={1 - rowsOut}>
            test inputs: identical
          </Label>
        </g>
      )}

      {/* the reruns, nesting: two tries and first try, side by side and the same size */}
      {r2 > 0.01 && rowsOut < 0.999 && (
        <g opacity={1 - rowsOut}>
          <Label x={620} y={206} size={28} anchor="start" color={SOFT} opacity={v(scene.r2t)}>
            two tries
          </Label>
          <Label x={620} y={270} size={56} weight={700} anchor="start" opacity={r2}>
            19 / 24
            <tspan fillOpacity={v(scene.r2b)} fill={RIGHT}>
              {'  →  24 / 24'}
            </tspan>
          </Label>
          <Label x={620} y={338} size={28} anchor="start" color={SOFT} opacity={r1}>
            first try
          </Label>
          <Label x={620} y={402} size={56} weight={700} anchor="start" opacity={r1}>
            15 / 24
            <tspan fillOpacity={v(scene.r1b)}>{'  →  16 / 24'}</tspan>
          </Label>
        </g>
      )}
      {/* the summary: two tries is said by the corner tag, so it isn't repeated here */}
      <Label x={cx - half5} y={nestScoreY - 6} size={40} weight={700} anchor="start" opacity={v(scene.s24)}>
        19
        <tspan fill={RIGHT}>{'  →  24 / 24'}</tspan>
      </Label>
      <Label x={cx - half5} y={nestScoreY + 34} size={26} anchor="start" color={SOFT} opacity={v(scene.s24)}>
        {'first try: 15  →  16 / 24'}
      </Label>
      <Label x={SORT_CX} y={sortScoreY} size={52} weight={700} opacity={v(scene.s0)}>
        0 / 24
      </Label>
      <Label x={SORT_CX} y={sortScoreY} size={52} weight={700} opacity={v(scene.s13)}>
        13 / 24
      </Label>
      <Label x={cx - half5} y={72} size={28} anchor="start" opacity={v(scene.verdict)}>
        authors: largely the examples (two tries)
      </Label>
      <Label x={cx - half5} y={72} size={24} anchor="start" color={BOARD} opacity={v(scene.rerun)}>
        rerun: the same 24 inputs each time (Table 3)
      </Label>
    </g>
  );
}
export const vizScene = () => scene;

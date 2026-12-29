// Transformers, chapter 2: a bag of six chips that shuffles without changing a thing, then the real 32 × 24
// fingerprint table, read by columns (waves, a clock, a binary counter), by rows, and as a similarity curve.
import { MathLabel, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import type { ReactElement } from 'react';
import {
  ATTN,
  Arc,
  Bars,
  Chip,
  DIM,
  Defs,
  GOLD,
  Glow,
  INK,
  LILAC,
  Label,
  Pool,
  SKY,
  SOFT,
  TROUBLE,
  barX,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-transformers-2';

// ── the sentence ──────────────────────────────────────────────────────────
const WORDS = ['the', 'cat', 'sat', 'on', 'the', 'mat'];
// the loose pile of line 0: x, y, rotation
const PILE: [number, number, number][] = [
  [555, 245, -14],
  [715, 225, 9],
  [610, 330, 16],
  [770, 330, -7],
  [520, 400, 7],
  [690, 420, -15],
];
const ROW_Y = 330;
const rowX = (slot: number) => 640 + (slot - 2.5) * 172;
// mat the on sat the cat: the slot each token moves to
const SHUFFLE = [1, 5, 3, 2, 4, 0];
// attention from "sat" to each word (an example)
const FROM = 2;
const W_SAT = [0.1, 0.4, 0, 0.25, 0.1, 0.15];

// ── the fingerprint table: PE(p, 2i) = sin(p / 10000^(2i/d)), PE(p, 2i+1) = cos(...), d = 24 ─
const D = 24;
const ROWS = 32;
const freq = (k: number) => 1 / Math.pow(10000, (2 * Math.floor(k / 2)) / D);
const pe = (p: number, k: number) => (k % 2 === 0 ? Math.sin(p * freq(k)) : Math.cos(p * freq(k)));
const TABLE: number[][] = Array.from({ length: ROWS }, (_, p) => Array.from({ length: D }, (_, k) => pe(p, k)));
// how alike two rows are at distance o: the average of the 12 cosines (= their cosine similarity)
const sim = (o: number) => {
  let s = 0;
  for (let i = 0; i < D / 2; i++) s += Math.cos(o / Math.pow(10000, i / (D / 2)));
  return s / (D / 2);
};
const SIM = Array.from({ length: 24 }, (_, o) => sim(o)); // 1.00, 0.95, 0.84, 0.74 … 0.56 at 9 … 0.74 at 12

/** -1 is dark, +1 is orange */
function heat(v: number): string {
  const u = clamp01((v + 1) / 2);
  return u < 0.5 ? mix('#141a2b', '#7a3a12', u * 2) : mix('#7a3a12', '#ffae55', (u - 0.5) * 2);
}

// table geometry, in its three places
interface Box {
  x: number;
  y: number;
  cw: number;
  ch: number;
}
const T_BIG: Box = { x: 300, y: 108, cw: 22, ch: 13 };
const T_LEFT: Box = { x: 70, y: 108, cw: 22, ch: 13 };
const T_SMALL: Box = { x: 72, y: 150, cw: 11, ch: 9 };
const lerpBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), cw: lerp(a.cw, b.cw, u), ch: lerp(a.ch, b.ch, u) });

// the three pulled-out columns
const PULL = [0, 4, 10];
const WAVE_COL = [SKY, LILAC, GOLD];
const WAVE_NAME = ['fast', 'medium', 'slow'];
interface Strip {
  x: number;
  y: number;
  cw: number;
  ch: number;
  amp: number;
}
const STRIPS_BIG: Strip[] = [0, 1, 2].map((j) => ({ x: 330, y: 180 + j * 140, cw: 26, ch: 18, amp: 44 }));
const STRIPS_SMALL: Strip[] = [0, 1, 2].map((j) => ({ x: 170, y: 160 + j * 118, cw: 15, ch: 12, amp: 34 }));
const lerpStrip = (a: Strip, b: Strip, u: number): Strip => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  cw: lerp(a.cw, b.cw, u),
  ch: lerp(a.ch, b.ch, u),
  amp: lerp(a.amp, b.amp, u),
});

// the clock and the counter
const CLK = { x: 930, y: 225, r: 130 };
const CNT = { x: 930, y: 440, pitch: 58 };

// the rows of line 7
const ROW_A = 8;
const ROW_B = 20;
const RS = { x: 660, cw: 23, ch: 40, ya: 240, yb: 360 };

// the similarity plot
const PL = { x0: 210, x1: 1030, y0: 520, y1: 130 };
const plX = (o: number) => PL.x0 + (o / 23) * (PL.x1 - PL.x0);
const plY = (v: number) => PL.y0 + v * (PL.y1 - PL.y0);

// line 10: one chip, its meaning and its fingerprint (position 2)
const MEANING = [0.6, -0.45, 0.3, 0.55, -0.25, 0.35]; // an example
const FP2 = [0, 1, 2, 3, 4, 5].map((k) => pe(2, k));

// the bag
function bagPath(cx: number, cy: number, rx: number, ry: number): string {
  const pts: [number, number][] = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.04 * Math.cos(a * 5);
    pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
  }
  let d = `M ${(pts[0][0] + pts[n - 1][0]) / 2} ${(pts[0][1] + pts[n - 1][1]) / 2}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    d += ` Q ${p[0]} ${p[1]} ${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2}`;
  }
  return d + ' Z';
}
const BAG_PILE = bagPath(645, 325, 255, 170);
const FIN_Y = 180;
const BAG_ROW = bagPath(820, 225, 410, 110);

// ── timeline ──────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the pile
  const chipsIn = tl.channel('chipsIn', 0);
  const attTag = tl.channel('attTag', 0);
  const bag = tl.channel('bag', 0);
  tl.tween(chipsIn, 1, { at: 0, dur: 0.8, ease: ease.linear });
  tl.tween(attTag, 1, { at: voice.on(0, 'Attention'), dur: 0.5, ease: ease.enter });
  tl.tween(bag, 1, { at: voice.on(0, 'bag') - 0.1, dur: 0.9, ease: ease.draw });

  // line 1: line up, shuffle, same scores
  const order = tl.channel('order', 0); // pile → row
  const shuffle = tl.channel('shuffle', 0);
  const arcs = tl.channel('arcs', 0);
  const same = tl.channel('same', 0);
  const ghost = tl.channel('ghost', 0);
  const cross = tl.channel('cross', 0);
  tl.tween(attTag, 0, { at: voice.end(0) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(bag, 0, { at: voice.end(0) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(order, 1, { at: voice.end(0) + 0.2, dur: 0.9, ease: ease.move });
  tl.tween(arcs, 1, { at: voice.end(0) + 0.6, dur: 0.6, ease: ease.draw });
  tl.tween(shuffle, 1, { at: voice.on(1, 'Shuffle'), dur: 1.3, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(1, 'exactly') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(1, 'To the'), dur: 0.5, ease: ease.enter });
  tl.tween(cross, 1, { at: voice.on(1, 'order'), dur: 0.6, ease: ease.draw });

  // line 2: back in order, a fingerprint each, added in
  const fp = tl.channel('fp', 0);
  const fuse = tl.channel('fuse', 0);
  const fpTag = tl.channel('fpTag', 0);
  tl.tween(shuffle, 0, { at: voice.at(2), dur: 1.1, ease: ease.move });
  for (const ch of [same, ghost, cross]) tl.tween(ch, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(arcs, 0, { at: voice.on(2, 'give'), dur: 0.6, ease: ease.move });
  tl.tween(fp, 1, { at: voice.on(2, 'every'), dur: 1.4, ease: ease.linear });
  tl.tween(fuse, 1, { at: voice.on(2, 'add'), dur: 1.0, ease: ease.move });
  tl.tween(fpTag, 1, { at: voice.on(2, 'add') + 0.4, dur: 0.5, ease: ease.enter });

  // line 3: the table
  const table = tl.channel('table', 0); // rows drawn in
  const tvis = tl.channel('tvis', 1);
  const stripsOut = tl.channel('stripsOut', 0);
  const tbox = tl.channel('tbox', 0); // 0 big, 1 left, 2 small
  const chipsOut = tl.channel('chipsOut', 0);
  const axisTags = tl.channel('axisTags', 0);
  const formula = tl.channel('formula', 0);
  tl.tween(fpTag, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(chipsOut, 1, { at: voice.at(3), dur: 1.0, ease: ease.move });
  tl.tween(table, 1, { at: voice.at(3) + 0.3, dur: 2.0, ease: ease.linear });
  tl.tween(axisTags, 1, { at: voice.on(3, 'one row') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(axisTags, 2, { at: voice.on(3, 'column') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(formula, 1, { at: voice.on(3, 'sines') - 0.1, dur: 0.9, ease: ease.enter });

  // line 4: by columns, a wave each
  const colF = tl.channel('colF', 0);
  const colOn = tl.channel('colOn', 0);
  const fastSlow = tl.channel('fastSlow', 0);
  tl.tween(formula, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(colOn, 1, { at: voice.on(4, 'columns') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(colF, 1, { at: voice.on(4, 'oscillate'), dur: 0.35, ease: ease.move });
  tl.tween(colF, 2, { at: voice.on(4, 'oscillate') + 0.35, dur: 0.35, ease: ease.move });
  tl.tween(colF, 3, { at: voice.on(4, 'oscillate') + 0.7, dur: 0.35, ease: ease.move });
  tl.tween(fastSlow, 1, { at: voice.on(4, 'fast'), dur: 0.5, ease: ease.enter });
  tl.tween(colF, 23, { at: voice.on(4, 'wavelength'), dur: 1.9, ease: ease.move });
  tl.tween(fastSlow, 2, { at: voice.on(4, 'stretches'), dur: 0.5, ease: ease.enter });

  // line 5: three columns pulled out
  const pull = tl.channel('pull', 0);
  const waves = tl.channel('waves', 0);
  tl.tween(colOn, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  tl.tween(fastSlow, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  tl.tween(pull, 1, { at: voice.on(5, 'three'), dur: 1.4, ease: ease.move });
  tl.tween(tvis, 0, { at: voice.on(5, 'three'), dur: 0.8, ease: ease.move });
  tl.tween(waves, 1, { at: voice.on(5, 'fast') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(waves, 2, { at: voice.on(5, 'medium') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(waves, 3, { at: voice.on(5, 'slow') - 0.1, dur: 0.6, ease: ease.draw });

  // line 6: clock and counter
  const small = tl.channel('small', 0);
  const clock = tl.channel('clock', 0);
  const pos = tl.channel('pos', 0);
  const counter = tl.channel('counter', 0);
  const quick = tl.channel('quick', 0);
  const slowD = tl.channel('slowD', 0);
  tl.tween(small, 1, { at: voice.at(6), dur: 1.0, ease: ease.move });
  tl.tween(clock, 1, { at: voice.on(6, 'hands') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(counter, 1, { at: voice.on(6, 'binary') - 0.1, dur: 0.6, ease: ease.enter });
  const ticks = [voice.on(6, 'clock'), voice.on(6, 'counting'), voice.on(6, 'tick'), voice.on(6, 'slow')];
  ticks.forEach((at, k) => tl.tween(pos, k + 1, { at, dur: 0.45, ease: ease.move }));
  tl.tween(quick, 1, { at: voice.on(6, 'quick'), dur: 0.5, ease: ease.enter });
  tl.tween(slowD, 1, { at: voice.on(6, 'slow'), dur: 0.5, ease: ease.enter });

  // line 7: by rows
  const rowsOn = tl.channel('rowsOn', 0);
  const rowsOut = tl.channel('rowsOut', 0);
  const differ = tl.channel('differ', 0);
  const own = tl.channel('own', 0);
  for (const ch of [clock, counter, quick, slowD]) tl.tween(ch, 0, { at: voice.at(7) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(stripsOut, 1, { at: voice.at(7) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(tvis, 1, { at: voice.at(7) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tbox, 1, { at: voice.at(7) - 0.4, dur: 0.01, ease: ease.linear });
  tl.tween(rowsOn, 1, { at: voice.on(7, 'rows') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rowsOut, 1, { at: voice.on(7, 'rows') + 0.2, dur: 1.1, ease: ease.move });
  tl.tween(differ, 1, { at: voice.on(7, 'differ') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(own, 1, { at: voice.on(7, 'each'), dur: 0.5, ease: ease.enter });

  // line 8: the similarity plot
  const tableOut = tl.channel('tableOut', 0);
  const plot = tl.channel('plot', 0);
  const curve = tl.channel('curve', 0); // distance drawn so far
  const near = tl.channel('near', 0);
  tl.tween(tvis, 0, { at: voice.at(8), dur: 0.8, ease: ease.move });
  for (const ch of [rowsOn, differ, own]) tl.tween(ch, 0, { at: voice.on(8, 'Plot') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(near, 1, { at: voice.on(8, 'nearby'), dur: 0.6, ease: ease.enter });
  tl.tween(near, 0, { at: voice.on(8, 'Plot') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(plot, 1, { at: voice.on(8, 'similarity') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(curve, 3, { at: voice.on(8, 'between'), dur: voice.after(8, 'smoothly') - voice.on(8, 'between'), ease: ease.linear });

  // line 9: past three, it wobbles
  const close = tl.channel('close', 0);
  const marks = tl.channel('marks', 0);
  const guess = tl.channel('guess', 0);
  tl.tween(close, 1, { at: voice.on(9, 'Close'), dur: 0.6, ease: ease.enter });
  tl.tween(curve, 23, { at: voice.on(9, 'past'), dur: 3.6, ease: ease.linear });
  tl.tween(marks, 1, { at: voice.on(9, 'dips'), dur: 0.5, ease: ease.enter });
  tl.tween(marks, 2, { at: voice.on(9, 'climbs'), dur: 0.5, ease: ease.enter });
  tl.tween(guess, 1, { at: voice.on(9, 'paper'), dur: 0.6, ease: ease.enter });

  // line 10: one chip, meaning + order
  const one = tl.channel('one', 0);
  const merge = tl.channel('merge', 0);
  const brace = tl.channel('brace', 0);
  tl.tween(plot, 0, { at: voice.at(10) - 0.2, dur: 0.6, ease: ease.move });
  for (const ch of [close, marks, guess]) tl.tween(ch, 0, { at: voice.at(10) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(one, 1, { at: voice.at(10) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(merge, 1, { at: voice.on(10, 'Add'), dur: 1.0, ease: ease.move });
  tl.tween(merge, 2, { at: voice.on(10, 'order'), dur: 0.9, ease: ease.move });
  tl.tween(brace, 1, { at: voice.on(10, 'same'), dur: 0.6, ease: ease.enter });

  // line 11: the sequence
  const fin = tl.channel('fin', 0);
  const sines = tl.channel('sines', 0);
  const seq = tl.channel('seq', 0);
  tl.tween(one, 0, { at: voice.at(11) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(brace, 0, { at: voice.at(11) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(fin, 1, { at: voice.at(11), dur: 1.2, ease: ease.move });
  tl.tween(tbox, 2, { at: voice.at(11) - 0.2, dur: 0.01, ease: ease.linear });
  tl.tween(tvis, 1, { at: voice.at(11), dur: 1.0, ease: ease.move });
  tl.tween(sines, 1, { at: voice.on(11, 'no'), dur: 0.6, ease: ease.enter });
  tl.tween(seq, 1, { at: voice.on(11, 'bag'), dur: 1.4, ease: ease.move });

  return {
    tl, life, chipsIn, attTag, bag, order, shuffle, arcs, same, ghost, cross, fp, fuse, fpTag, table, tvis, stripsOut, tbox, chipsOut,
    axisTags, formula, colF, colOn, fastSlow, pull, waves, small, clock, pos, counter, quick, slowD, rowsOn, rowsOut,
    differ, own, plot, curve, near, close, marks, guess, one, merge, brace, fin, sines, seq,
  };
}
const scene = buildScene();

// ── pieces ────────────────────────────────────────────────────────────────
function cellsOf(box: Box, a: number, rowsDrawn: number, skipCols: number[] = [], key = 't'): ReactElement[] {
  const out: ReactElement[] = [];
  const gap = box.cw > 14 ? 1.5 : 1;
  for (let p = 0; p < ROWS; p++) {
    const ra = clamp01(rowsDrawn * (ROWS + 4) - p);
    if (ra <= 0) continue;
    for (let k = 0; k < D; k++) {
      if (skipCols.includes(k)) continue;
      out.push(
        <rect
          key={`${key}${p}-${k}`}
          x={box.x + k * box.cw}
          y={box.y + p * box.ch}
          width={box.cw - gap}
          height={box.ch - gap}
          rx={1.5}
          fill={heat(TABLE[p][k])}
          opacity={a * ra}
        />,
      );
    }
  }
  return out;
}

/** a wave through a column, drawn down the rows (vertical) */
function colWave(c: number, box: Box, cx: number, amp: number): string {
  let d = '';
  for (let s = 0; s <= (ROWS - 1) * 4; s++) {
    const p = s / 4;
    const k0 = Math.floor(c);
    const f = c - k0;
    const v = lerp(pe(p, k0), pe(p, Math.min(D - 1, k0 + 1)), f);
    d += `${s ? 'L' : 'M'} ${cx + v * amp} ${box.y + (p + 0.5) * box.ch}`;
  }
  return d;
}
/** a wave along a horizontal strip, to fraction u */
function stripWave(k: number, st: Strip, u: number): string {
  let d = '';
  const last = Math.max(1, Math.round((ROWS - 1) * 4 * clamp01(u)));
  for (let s = 0; s <= last; s++) {
    const p = s / 4;
    d += `${s ? 'L' : 'M'} ${st.x + (p + 0.5) * st.cw} ${st.y - st.ch - 10 - st.amp * 0.5 - pe(p, k) * st.amp * 0.5}`;
  }
  return d;
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life) * voice.duration;
  const chipsIn = s.get(S.chipsIn);
  const order = s.get(S.order);
  const shuffle = s.get(S.shuffle);
  const fp = s.get(S.fp);
  const fuse = s.get(S.fuse);
  const chipsOut = s.get(S.chipsOut);
  const table = s.get(S.table);
  const tboxI = s.get(S.tbox);
  const pull = s.get(S.pull);
  const small = s.get(S.small);
  const rowsOut = s.get(S.rowsOut);
  const fin = s.get(S.fin);
  const seq = s.get(S.seq);

  // where the table is
  const box = tboxI < 0.5 ? T_BIG : tboxI < 1.5 ? T_LEFT : T_SMALL;
  const tableA = table * s.get(S.tvis);

  // ─ the chips ─
  const chipEls: ReactElement[] = [];
  WORDS.forEach((w, i) => {
    const a = stag(chipsIn, i, 6, 2) * (1 - chipsOut);
    if (a <= 0.01 && fin <= 0.01) return;
    const [px, py, pr] = PILE[i];
    const bob = Math.sin(t * 1.1 + i * 1.3) * 3;
    let x = lerp(px, rowX(i), order);
    let y = lerp(py, ROW_Y, order) + bob;
    let rot = lerp(pr, 0, order);
    // shuffle: a lifted arc to the new slot
    const sx = rowX(SHUFFLE[i]);
    x = lerp(x, sx, shuffle);
    y -= Math.sin(Math.PI * shuffle) * (i % 2 ? 70 : -70) * (order > 0.5 ? 1 : 0);
    rot += Math.sin(Math.PI * shuffle) * (i % 2 ? 6 : -6);
    // into the table rows
    const tx = T_BIG.x - 30;
    const ty = T_BIG.y + (i + 0.5) * T_BIG.ch;
    x = lerp(x, tx, chipsOut);
    y = lerp(y, ty, chipsOut);
    const sc = lerp(1, 0.2, chipsOut);
    if (a > 0.01) chipEls.push(<Chip key={i} id={ID} x={x} y={y} word={w} w={150} h={72} fs={38} rot={rot} opacity={a} scale={sc} />);
  });

  // fingerprint strips under each chip (8 columns of its row), sliding up into the chip
  const fpEls: ReactElement[] = [];
  if (fp > 0.01 && chipsOut < 0.999) {
    WORDS.forEach((_, i) => {
      const a = stag(fp, i, 6, 2) * (1 - chipsOut);
      if (a <= 0.01) return;
      const cx = rowX(i);
      const y = lerp(ROW_Y + 110, ROW_Y + 16, fuse);
      const cw = 16;
      for (let k = 0; k < 8; k++)
        fpEls.push(
          <rect key={`${i}-${k}`} x={cx - 4 * cw + k * cw} y={y} width={cw - 1.5} height={lerp(26, 12, fuse)} rx={2} fill={heat(TABLE[i][k])} opacity={a} />,
        );
      fpEls.push(<Label key={`n${i}`} x={cx} y={ROW_Y + 170 - fuse * 60} text={String(i)} size={28} family={mono} color={ATTN} opacity={a * (1 - fuse)} weight={600} />);
    });
  }

  // attention arcs from "sat", following the chips
  const arcsA = s.get(S.arcs);
  const satX = lerp(rowX(FROM), rowX(SHUFFLE[FROM]), shuffle);
  const arcEls =
    arcsA > 0.01
      ? WORDS.map((_, j) => {
          if (j === FROM || W_SAT[j] <= 0) return null;
          const jx = lerp(rowX(j), rowX(SHUFFLE[j]), shuffle);
          const lift = Math.sin(Math.PI * shuffle) * (j % 2 ? 70 : -70);
          const h = 30 + Math.abs(jx - satX) * 0.22;
          return (
            <Arc key={j} x1={satX} x2={jx} y={ROW_Y - 44 - lift * 0.5} h={h} w={2 + W_SAT[j] * 22} progress={arcsA} opacity={0.9 + 0.1 * Math.sin(t * 3 + j)} head={false} />
          );
        })
      : null;

  // pile → row bag
  const bag = s.get(S.bag);

  // line 6
  const posV = s.get(S.pos);
  const clock = s.get(S.clock);
  const counter = s.get(S.counter);

  // line 10 vectors
  const one = s.get(S.one);
  const merge = s.get(S.merge);

  return (
    <g>
      <Defs id={ID} />
      <Pool id={ID} x={640} y={320} rx={680} ry={400} />

      {/* the bag */}
      {bag > 0.01 && (
        <g>
          <path d={BAG_PILE} fill={INK} fillOpacity={0.04 * bag} stroke={INK} strokeOpacity={0.5} strokeWidth={3} strokeDasharray={`${bag * 1500} 2000`} />
          <Label x={930} y={470} text="a bag of tokens" size={32} anchor="start" opacity={clamp01(bag * 2 - 0.6)} weight={700} />
        </g>
      )}
      <Label x={640} y={78} text="attention = words looking at each other" size={28} color={SOFT} opacity={s.get(S.attTag)} />

      {/* attention arcs */}
      {arcEls}
      <Label x={640} y={120} text="an example" size={22} color={DIM} opacity={arcsA * (1 - s.get(S.same))} />
      <Label x={640} y={120} text="same scores" size={34} color={ATTN} weight={700} opacity={s.get(S.same)} />

      {/* ghost positions, crossed out */}
      {s.get(S.ghost) > 0.01 && (
        <g opacity={s.get(S.ghost)}>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <Label key={k} x={rowX(k)} y={ROW_Y + 82} text={String(k + 1)} size={30} family={mono} color={SOFT} />
          ))}
          <line x1={rowX(0) - 40} x2={lerp(rowX(0) - 40, rowX(5) + 40, s.get(S.cross))} y1={ROW_Y + 82} y2={ROW_Y + 82} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />
          <Label x={640} y={ROW_Y + 140} text="order is invisible" size={32} color={TROUBLE} weight={700} opacity={s.get(S.cross)} />
        </g>
      )}

      <Label x={rowX(0) - 100} y={ROW_Y + 123} text="position" size={24} color={SOFT} anchor="end" opacity={clamp01(fp * 3) * (1 - fuse) * (1 - chipsOut)} />
      <Label x={640} y={ROW_Y + 120} text="word + position fingerprint" size={32} weight={700} opacity={s.get(S.fpTag)} />

      {/* chips */}
      <g>{chipEls}</g>
      {fpEls}

      {/* the table */}
      {tableA > 0.01 && (
        <g>
          {cellsOf(box, tableA, table, pull > 0.01 && tboxI < 0.5 ? PULL : [])}
          {/* a slow glint running down the rows */}
          <rect x={box.x - 4} y={box.y + (((t * 30) % (ROWS * box.ch + 120)) - 60)} width={D * box.cw + 8} height={40} fill="#fff" opacity={0.05 * tableA} />
        </g>
      )}
      {/* axis names */}
      {tboxI < 0.5 && (
        <g opacity={clamp01(table * 3) * s.get(S.tvis)}>
          <Label x={T_BIG.x - 14} y={T_BIG.y + 6} text="0" size={20} family={mono} color={SOFT} anchor="end" opacity={clamp01(s.get(S.axisTags))} />
          <Label x={T_BIG.x - 14} y={T_BIG.y + 31.5 * T_BIG.ch} text="31" size={20} family={mono} color={SOFT} anchor="end" opacity={clamp01(s.get(S.axisTags))} />
          <Label x={T_BIG.x - 4} y={T_BIG.y - 26} text="position ↓" size={24} color={INK} anchor="end" opacity={clamp01(s.get(S.axisTags))} />
          <Label x={T_BIG.x + 16 * T_BIG.cw} y={T_BIG.y - 26} text="dimension →" size={24} color={INK} opacity={clamp01(s.get(S.axisTags) - 1) * (1 - clamp01(s.get(S.fastSlow)))} />
          <Label x={T_BIG.x + 2 * T_BIG.cw} y={T_BIG.y - 26} text="fast" size={28} color={SKY} weight={700} opacity={clamp01(s.get(S.fastSlow))} />
          <Label x={T_BIG.x + 21 * T_BIG.cw} y={T_BIG.y - 26} text="slow" size={28} color={GOLD} weight={700} opacity={clamp01(s.get(S.fastSlow) - 1)} />
          <Label x={150} y={300} text="an example:" size={24} color={SOFT} opacity={table} />
          <Label x={150} y={334} text="32 positions" size={24} color={SOFT} opacity={table} />
          <Label x={150} y={366} text="× 24 numbers" size={24} color={SOFT} opacity={table} />
          <Label x={150} y={410} text="the paper: 512" size={22} color={DIM} opacity={table} />
        </g>
      )}
      {/* the formula */}
      {s.get(S.formula) > 0.01 && (
        <g>
          <MathLabel tex={'\\sin\\!\\left(p \\,/\\, 10000^{2i/d}\\right)'} x={1060} y={250} fontSize={30} color="#f2ead8" opacity={s.get(S.formula)} />
          <MathLabel tex={'\\cos\\!\\left(p \\,/\\, 10000^{2i/d}\\right)'} x={1060} y={330} fontSize={30} color="#f2ead8" opacity={clamp01(s.get(S.formula) * 1.5 - 0.3)} />
          <Label x={1060} y={400} text="sines and cosines" size={26} color={SOFT} opacity={s.get(S.formula)} />
        </g>
      )}
      {/* the highlighted column and its wave */}
      {s.get(S.colOn) > 0.01 && (
        <g opacity={s.get(S.colOn)}>
          {(() => {
            const c = s.get(S.colF);
            const x = T_BIG.x + c * T_BIG.cw;
            return (
              <g>
                <rect x={x - 2} y={T_BIG.y - 4} width={T_BIG.cw + 3} height={ROWS * T_BIG.ch + 6} fill="none" stroke={INK} strokeWidth={3} rx={3} />
                <line x1={1010} x2={1010} y1={T_BIG.y} y2={T_BIG.y + ROWS * T_BIG.ch} stroke={INK} strokeOpacity={0.25} strokeWidth={1.5} />
                <path d={colWave(c, T_BIG, 1010, 110)} fill="none" stroke={c < 6 ? SKY : mix(SKY, GOLD, (c - 6) / 17)} strokeWidth={4} strokeLinejoin="round" />
                <Label x={1010} y={T_BIG.y - 26} text={`column ${Math.round(c)}`} size={26} color={INK} />
              </g>
            );
          })()}
        </g>
      )}

      {/* three columns pulled out into strips */}
      {pull > 0.01 && s.get(S.stripsOut) < 0.999 &&
        PULL.map((k, j) => {
          const st = lerpStrip(STRIPS_BIG[j], STRIPS_SMALL[j], small);
          const els: ReactElement[] = [];
          for (let p = 0; p < ROWS; p++) {
            const u = smooth(clamp01(pull * 1.5 - (p / ROWS) * 0.5));
            const x0 = T_BIG.x + k * T_BIG.cw;
            const y0 = T_BIG.y + p * T_BIG.ch;
            const x1 = st.x + p * st.cw;
            const y1 = st.y - st.ch / 2;
            els.push(
              <rect key={p} x={lerp(x0, x1, u)} y={lerp(y0, y1, u)} width={lerp(T_BIG.cw, st.cw, u) - 1.5} height={lerp(T_BIG.ch, st.ch, u) - 1.5} rx={2} fill={heat(TABLE[p][k])} />,
            );
          }
          const wv = clamp01(s.get(S.waves) - j);
          return (
            <g key={k} opacity={clamp01(pull * 3) * (1 - s.get(S.stripsOut))}>
              {els}
              {wv > 0.01 && <path d={stripWave(k, st, wv)} fill="none" stroke={WAVE_COL[j]} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />}
              <Label x={st.x - 18} y={st.y - st.ch - 30} text={WAVE_NAME[j]} size={30} color={WAVE_COL[j]} anchor="end" weight={700} opacity={wv} />
              {/* the cursor of line 6 */}
              {clock > 0.01 && <circle cx={st.x + (posV + 0.5) * st.cw} cy={st.y - st.ch - 10 - st.amp * 0.5 - pe(posV, k) * st.amp * 0.5} r={8} fill={WAVE_COL[j]} stroke="#0a0d14" strokeWidth={2} opacity={clock} />}
            </g>
          );
        })}
      {clock > 0.01 && (
        <g opacity={clock}>
          <line
            x1={STRIPS_SMALL[0].x + (posV + 0.5) * STRIPS_SMALL[0].cw}
            x2={STRIPS_SMALL[0].x + (posV + 0.5) * STRIPS_SMALL[0].cw}
            y1={90}
            y2={STRIPS_SMALL[2].y + 18}
            stroke={INK}
            strokeOpacity={0.35}
            strokeWidth={2}
            strokeDasharray="4 5"
          />
          <Label x={STRIPS_SMALL[0].x + (posV + 0.5) * STRIPS_SMALL[0].cw} y={STRIPS_SMALL[2].y + 38} text={`position ${Math.round(posV)}`} size={24} color={SOFT} />
          {/* clock face */}
          <circle cx={CLK.x} cy={CLK.y} r={CLK.r} fill="#141a28" stroke={INK} strokeOpacity={0.5} strokeWidth={3} />
          <circle cx={CLK.x} cy={CLK.y} r={CLK.r - 8} fill="none" stroke={INK} strokeOpacity={0.08} strokeWidth={10} />
          {Array.from({ length: 12 }, (_, k) => {
            const a = (k / 12) * Math.PI * 2;
            return <line key={k} x1={CLK.x + Math.sin(a) * (CLK.r - 18)} y1={CLK.y - Math.cos(a) * (CLK.r - 18)} x2={CLK.x + Math.sin(a) * (CLK.r - 6)} y2={CLK.y - Math.cos(a) * (CLK.r - 6)} stroke={INK} strokeOpacity={0.5} strokeWidth={3} />;
          })}
          {PULL.map((k, j) => {
            const a = posV * freq(k);
            const len = [CLK.r - 22, CLK.r - 44, CLK.r - 70][j];
            const hl = j === 0 ? s.get(S.quick) : j === 2 ? s.get(S.slowD) : 0;
            return <line key={k} x1={CLK.x} y1={CLK.y} x2={CLK.x + Math.sin(a) * len} y2={CLK.y - Math.cos(a) * len} stroke={WAVE_COL[j]} strokeWidth={[5, 7, 10][j] + hl * 3} strokeLinecap="round" />;
          })}
          <circle cx={CLK.x} cy={CLK.y} r={9} fill={INK} />
        </g>
      )}
      {counter > 0.01 && (
        <g opacity={counter}>
          <Label x={CNT.x} y={CNT.y - 56} text="binary" size={24} color={SOFT} />
          {[0, 1, 2, 3].map((d) => {
            const n = Math.round(posV);
            const bit = (n >> (3 - d)) & 1;
            const x = CNT.x + (d - 1.5) * CNT.pitch;
            const hl = d === 3 ? s.get(S.quick) : d === 0 ? s.get(S.slowD) : 0;
            const col = d === 3 ? SKY : d === 0 ? GOLD : INK;
            return (
              <g key={d}>
                {hl > 0.01 && <rect x={x - 26} y={CNT.y - 36} width={52} height={72} rx={8} fill={col} opacity={0.18 * hl} stroke={col} strokeOpacity={hl} strokeWidth={2} />}
                <Label x={x} y={CNT.y + 2} text={String(bit)} size={64} family={mono} color={hl > 0.5 ? col : INK} weight={700} />
              </g>
            );
          })}
          <Label x={CNT.x + 2 * CNT.pitch + 18} y={CNT.y - 16} text="fast digit" size={26} color={SKY} anchor="start" weight={700} opacity={s.get(S.quick)} />
          <Label x={CNT.x + 2 * CNT.pitch + 18} y={CNT.y + 18} text="every step" size={24} color={SKY} anchor="start" opacity={s.get(S.quick)} />
          <Label x={CNT.x - 2 * CNT.pitch - 18} y={CNT.y - 16} text="slow digit" size={26} color={GOLD} anchor="end" weight={700} opacity={s.get(S.slowD)} />
          <Label x={CNT.x - 2 * CNT.pitch - 18} y={CNT.y + 18} text="the long haul" size={24} color={GOLD} anchor="end" opacity={s.get(S.slowD)} />
        </g>
      )}

      {/* line 7: rows 8 and 20 */}
      {s.get(S.rowsOn) > 0.01 && (
        <g opacity={s.get(S.rowsOn)}>
          {[ROW_A, ROW_B].map((r, j) => {
            const els: ReactElement[] = [];
            const ty = j ? RS.yb : RS.ya;
            for (let k = 0; k < D; k++) {
              const u = smooth(clamp01(rowsOut * 1.4 - (k / D) * 0.4));
              const x0 = T_LEFT.x + k * T_LEFT.cw;
              const y0 = T_LEFT.y + r * T_LEFT.ch;
              els.push(
                <rect key={k} x={lerp(x0, RS.x + k * RS.cw, u)} y={lerp(y0, ty - RS.ch / 2, u)} width={lerp(T_LEFT.cw, RS.cw, u) - 2} height={lerp(T_LEFT.ch, RS.ch, u) - 2} rx={3} fill={heat(TABLE[r][k])} />,
              );
            }
            return (
              <g key={r}>
                <rect x={T_LEFT.x - 3} y={T_LEFT.y + r * T_LEFT.ch - 2} width={D * T_LEFT.cw + 5} height={T_LEFT.ch + 3} fill="none" stroke={INK} strokeWidth={2.5} rx={3} />
                {els}
                <Label x={RS.x} y={ty - RS.ch / 2 - 22} text={j ? 'row 20' : 'row 8 (example)'} size={26} anchor="start" weight={700} opacity={rowsOut} />
              </g>
            );
          })}
          {/* the fast columns disagree, the slow ones match */}
          <g opacity={s.get(S.differ)}>
            <path d={`M ${RS.x} ${RS.yb + 34} v 12 h ${6 * RS.cw - 2} v -12`} fill="none" stroke={TROUBLE} strokeWidth={3} />
            <Label x={RS.x + 3 * RS.cw} y={RS.yb + 72} text="differ" size={28} color={TROUBLE} weight={700} />
            <path d={`M ${RS.x + 14 * RS.cw} ${RS.yb + 34} v 12 h ${10 * RS.cw - 2} v -12`} fill="none" stroke={DIM} strokeWidth={3} />
            <Label x={RS.x + 19 * RS.cw} y={RS.yb + 72} text="almost equal" size={26} color={SOFT} />
          </g>
          <Label x={RS.x + 12 * RS.cw} y={RS.yb + 128} text="each row is its own fingerprint" size={28} weight={700} opacity={s.get(S.own)} />
        </g>
      )}
      {s.get(S.near) > 0.01 && <Label x={RS.x + 12 * RS.cw} y={RS.ya - 90} text="nearby rows look alike" size={28} color={ATTN} opacity={s.get(S.near)} />}

      {/* the similarity plot */}
      {s.get(S.plot) > 0.01 && (
        <g opacity={s.get(S.plot)}>
          {(() => {
            const cu = s.get(S.curve);
            const close = s.get(S.close);
            const marks = s.get(S.marks);
            let d = '';
            const steps = Math.max(1, Math.round(cu * 8));
            for (let q = 0; q <= steps; q++) {
              const o = (q / steps) * cu;
              d += `${q ? 'L' : 'M'} ${plX(o)} ${plY(sim(o))}`;
            }
            let dClose = '';
            for (let q = 0; q <= 24; q++) dClose += `${q ? 'L' : 'M'} ${plX((q / 24) * Math.min(3, cu))} ${plY(sim((q / 24) * Math.min(3, cu)))}`;
            return (
              <g>
                <line x1={PL.x0} x2={PL.x1 + 20} y1={PL.y0} y2={PL.y0} stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
                <line x1={PL.x0} x2={PL.x0} y1={PL.y0} y2={PL.y1 - 20} stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
                <line x1={PL.x0} x2={PL.x1} y1={plY(1)} y2={plY(1)} stroke={INK} strokeOpacity={0.12} strokeWidth={1.5} strokeDasharray="4 6" />
                <Label x={PL.x0 - 14} y={plY(1)} text="1" size={24} family={mono} color={SOFT} anchor="end" />
                <Label x={PL.x0 - 14} y={plY(0)} text="0" size={24} family={mono} color={SOFT} anchor="end" />
                {[0, 23].map((o) => (
                  <Label key={o} x={plX(o)} y={PL.y0 + 24} text={String(o)} size={22} family={mono} color={SOFT} />
                ))}
                <Label x={PL.x1 + 20} y={PL.y0 + 56} text="distance between two rows →" size={24} color={INK} anchor="end" />
                <Label x={PL.x0 - 16} y={PL.y1 + 70} text="how alike ↑" size={26} color={INK} anchor="end" />
                <path d={d} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
                {close > 0.01 && <path d={dClose} fill="none" stroke={ATTN} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" opacity={close} />}
                {cu > 22.9 && (() => {
                  const o = (t * 2.2) % 23;
                  return <circle cx={plX(o)} cy={plY(sim(o))} r={7} fill={ATTN} opacity={0.85} />;
                })()}
                {SIM.map((v, o) => (o <= cu + 0.001 ? <circle key={o} cx={plX(o)} cy={plY(v)} r={o === 0 || o === 3 || o === 9 || o === 12 ? 8 : 4.5} fill={o <= 3 && close > 0.5 ? ATTN : INK} /> : null))}
                <Glow id={ID} x={plX(0)} y={plY(1)} r={50} warm={false} opacity={0.6} />
                <Label x={plX(0) + 18} y={plY(1) - 30} text="1.00 at distance 0" size={24} color={INK} anchor="start" opacity={1 - clamp01(marks)} />
                {cu >= 2.999 && <Label x={plX(3) + 14} y={plY(SIM[3]) - 30} text={`${SIM[3].toFixed(2)}`} size={30} color={close > 0.5 ? ATTN : INK} anchor="start" weight={700} opacity={clamp01((cu - 2.99) * 50)} />}
                <g opacity={clamp01(marks)}>
                  <Label x={plX(9)} y={plY(SIM[9]) + 40} text={`low point ${SIM[9].toFixed(2)}`} size={26} color={INK} weight={700} />
                </g>
                <g opacity={clamp01(marks - 1)}>
                  <Label x={plX(12)} y={plY(SIM[12]) - 32} text={`${SIM[12].toFixed(2)} again`} size={26} color={INK} weight={700} />
                </g>
              </g>
            );
          })()}
          {s.get(S.guess) > 0.01 && (
            <g opacity={s.get(S.guess)}>
              <rect x={690} y={410} width={360} height={96} rx={14} fill="#1a2132" stroke={GOLD} strokeOpacity={0.7} strokeWidth={2} />
              <Label x={870} y={442} text="the paper's guess:" size={26} color={GOLD} weight={700} />
              <Label x={870} y={478} text="the model learns to read it" size={24} color={INK} />
            </g>
          )}
        </g>
      )}

      {/* line 10: one chip, meaning + order in one vector */}
      {one > 0.01 && (
        <g opacity={one}>
          <Chip id={ID} x={640} y={130} word="sat" w={210} h={96} fs={52} />
          {(() => {
            const m1 = clamp01(merge);
            const m2 = clamp01(merge - 1);
            const lx = lerp(380, 640, m1);
            const rx = lerp(900, 640, m1);
            const unit = 105;
            const pitch = 56;
            const bw = 36;
            const BY = 390;
            return (
              <g>
                {m1 < 0.999 && <Bars id={ID} x={lx} y={BY} values={MEANING} unit={unit} pitch={pitch} bw={bw} />}
                {m1 < 0.999 &&
                  FP2.map((v, k) => {
                    const x = barX(rx, 6, pitch, k);
                    const h = v * unit;
                    return <rect key={k} x={x - bw / 2} y={h >= 0 ? BY - h : BY} width={bw} height={Math.abs(h)} rx={3} fill={ATTN} opacity={0.95} />;
                  })}
                {m1 < 0.999 && <line x1={rx - 170} x2={rx + 170} y1={BY} y2={BY} stroke={INK} strokeOpacity={0.5} strokeWidth={2} />}
                {m1 >= 0.999 &&
                  MEANING.map((v, k) => {
                    const x = barX(640, 6, pitch, k);
                    const a = v * unit;
                    const b = (v + FP2[k] * m2) * unit;
                    const fpOnly = FP2[k] * unit * (1 - m2);
                    return (
                      <g key={k}>
                        <rect x={x - bw / 2} y={a >= 0 ? BY - a : BY} width={bw} height={Math.abs(a)} rx={3} fill={`url(#${ID}-${v >= 0 ? 'pos' : 'neg'})`} />
                        {m2 < 0.999 && <rect x={x - bw / 2} y={fpOnly >= 0 ? BY - fpOnly : BY} width={bw} height={Math.abs(fpOnly)} rx={3} fill={ATTN} opacity={0.5 * (1 - m2)} />}
                        <rect x={x - bw / 2 + 5} y={Math.min(BY - a, BY - b)} width={bw - 10} height={Math.abs(b - a)} rx={2} fill={ATTN} opacity={0.95} />
                      </g>
                    );
                  })}
                {m1 >= 0.999 && <line x1={460} x2={820} y1={BY} y2={BY} stroke={INK} strokeOpacity={0.5} strokeWidth={2} />}
                <Label x={lerp(lx, 450, m1)} y={lerp(BY + 150, BY - 60, m1)} text="meaning" size={30} color={SKY} weight={700} anchor={m1 > 0.5 ? 'end' : 'middle'} />
                <Label x={lerp(lx, 450, m1)} y={lerp(BY - 175, BY - 24, m1)} text="an example" size={22} color={DIM} anchor={m1 > 0.5 ? 'end' : 'middle'} />
                <Label x={lerp(rx, 830, m1)} y={lerp(BY + 150, BY - 60, m1)} text="position 2" size={30} color={ATTN} weight={700} anchor={m1 > 0.5 ? 'start' : 'middle'} />
              </g>
            );
          })()}
          {s.get(S.brace) > 0.01 && (
            <g opacity={s.get(S.brace)}>
              <path d="M 470 510 q 0 16 16 16 h 138 l 16 14 l 16 -14 h 138 q 16 0 16 -16" fill="none" stroke={INK} strokeWidth={3} />
              <Label x={640} y={572} text="meaning + order = one vector" size={30} weight={700} />
            </g>
          )}
        </g>
      )}

      {/* line 11: the ordered row, each with its fingerprint, tied to the table */}
      {fin > 0.01 && (
        <g>
          <Label x={T_SMALL.x + 12 * T_SMALL.cw} y={T_SMALL.y - 34} text="sines and cosines" size={26} color={ATTN} weight={700} opacity={s.get(S.sines)} />
          <Label x={T_SMALL.x + 12 * T_SMALL.cw} y={T_SMALL.y + ROWS * T_SMALL.ch + 30} text="no learned numbers" size={22} color={SOFT} opacity={s.get(S.sines)} />
          {WORDS.map((_, i) => {
            const a = stag(fin, i, 6, 2);
            const x = 470 + i * 140;
            const ry = T_SMALL.y + (i + 0.5) * T_SMALL.ch;
            // a bus under the row: out of the table row, along y = by, up between two strips, into the strip
            const sx = T_SMALL.x + D * T_SMALL.cw + 4;
            const by = 352 + i * 7;
            const ux = x - 70;
            return (
              <path
                key={`l${i}`}
                d={`M ${sx} ${ry} C ${sx + 30} ${ry} ${Math.min(sx + 110, ux - 30) - 40} ${by} ${Math.min(sx + 110, ux - 30)} ${by} L ${ux - 14} ${by} Q ${ux} ${by} ${ux} ${by - 14} L ${ux} ${FIN_Y + 86} Q ${ux} ${FIN_Y + 72} ${ux + 12} ${FIN_Y + 72}`}
                fill="none"
                stroke={ATTN}
                strokeOpacity={0.4 * a}
                strokeWidth={1.5}
              />
            );
          })}
          {WORDS.map((w, i) => {
            const a = stag(fin, i, 6, 2);
            const x = 470 + i * 140;
            const y = FIN_Y;
            const els: ReactElement[] = [];
            for (let k = 0; k < 8; k++) els.push(<rect key={k} x={x - 56 + k * 14} y={y + 60} width={12.5} height={24} rx={2} fill={heat(TABLE[i][k])} />);
            return (
              <g key={i} opacity={a}>
                <Chip id={ID} x={x} y={y + Math.sin(t * 1.1 + i) * 2} word={w} w={124} h={62} fs={32} />
                {els}
                <Label x={x} y={y + 130} text={String(i)} size={30} family={mono} color={ATTN} weight={700} opacity={0.4 + 0.6 * seq} />
                <Glow id={ID} x={x} y={y + 130} r={36} opacity={seq * 0.7} />
              </g>
            );
          })}
          <path d={BAG_ROW} fill="none" stroke={INK} strokeOpacity={0.45 * (1 - seq) * clamp01(fin * 2)} strokeWidth={3} strokeDasharray="10 8" />
          <Label x={820} y={470} text="a bag becomes a sequence" size={32} weight={700} opacity={seq} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

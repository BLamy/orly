// Erase, Then Write, chapter 2: one 10 × 10 state learns six pairs; the naive write drowns in interference, the delta rule writes only the error.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, MathLabel, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  DIM,
  Dial,
  ERASE_LIT,
  ExampleTag,
  FAINT,
  INK,
  Label,
  MEM_B,
  MEM_B_LIT,
  NAVY,
  NEG,
  POS,
  POS_LIT,
  RIGHT,
  SOFT,
  StateGrid,
  TROUBLE,
  WRITE,
  WRITE_LIT,
  clamp01,
  lerp,
  lerpMat,
  mix,
  outer,
  readOut,
  smooth,
  stag,
  zeros,
} from './cast';
import type { Mat } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-gated-deltanet-2-2';

// ── the task: 6 pairs, 10 channels, presented in order for 8 passes (seed 772026) ──
const D = 10;
const N = 6;
const STEPS = 48;
const BETA = 0.55;
const rand = mulberry32(772026);
const unit = (): number[] => {
  const v = Array.from({ length: D }, () => rand() * 2 - 1);
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
};
const KEYS = Array.from({ length: N }, unit);
const VALS = Array.from({ length: N }, unit);
const errOf = (S: Mat, p: number) => Math.hypot(...readOut(S, KEYS[p]).map((x, j) => x - VALS[p][j]));
const meanErr = (S: Mat) => KEYS.reduce((a, _, p) => a + errOf(S, p), 0) / N;
function run(delta: boolean) {
  let S = zeros(D);
  const errs = [meanErr(S)];
  const states = [S];
  for (let t = 0; t < STEPS; t++) {
    const p = t % N;
    const k = KEYS[p];
    const vhat = readOut(S, k);
    const w = delta ? VALS[p].map((x, j) => BETA * (x - vhat[j])) : VALS[p].map((x) => BETA * x);
    S = S.map((row, i) => row.map((x, j) => x + k[i] * w[j]));
    errs.push(meanErr(S));
    states.push(S);
  }
  return { errs, states };
}
// naive: dips, passes 1.0 after step 15, ends at 4.52. delta: ends at 0.10.
const HEBB = run(false);
const DELTA = run(true);
const CROSS = HEBB.errs.findIndex((e, i) => i > 6 && e > 1.0); // first step above 1.0
const at = (arr: number[], f: number) => {
  const c = Math.max(0, Math.min(arr.length - 1, f));
  const i = Math.floor(c);
  return i >= arr.length - 1 ? arr[arr.length - 1] : lerp(arr[i], arr[i + 1], c - i);
};
const stateOf = (states: Mat[], f: number): Mat => {
  const c = Math.max(0, Math.min(STEPS, f));
  const i = Math.floor(c);
  return i >= STEPS ? states[STEPS] : lerpMat(states[i], states[i + 1], smooth(c - i));
};
// the two keys that overlap most (pairs 1 and 2) and the channels where they agree
const OVER = KEYS[0].map((a, i) => a * KEYS[1][i] > 0 && Math.min(Math.abs(a), Math.abs(KEYS[1][i])) > 0.15);
// pair 1 read back after the six naive writes
const ANS_NAIVE = readOut(HEBB.states[6], KEYS[0]);
// the delta rule's second visit to pair 1 (step 6 → 7)
const ANS_D = readOut(DELTA.states[6], KEYS[0]);
const ERR_D = VALS[0].map((v, j) => v - ANS_D[j]);
// line 7: correcting pair 1 to a new value on the converged delta state
const S_END = DELTA.states[STEPS];
const V_NEW = (() => {
  const r = mulberry32(99);
  const v = Array.from({ length: D }, () => r() * 2 - 1);
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
})();
const READ_END = readOut(S_END, KEYS[0]);
const S_ERASED = S_END.map((row, i) => row.map((x, j) => x - BETA * KEYS[0][i] * READ_END[j]));
const S_NEW = S_ERASED.map((row, i) => row.map((x, j) => x + BETA * KEYS[0][i] * V_NEW[j]));

// ── layout ─────────────────────────────────────────────────────────────────
const BASE = { x: 150, y: 124, s: 352 };
const NAIVE_POS = { x: 70, y: 170, s: 280 };
const DELTA_POS = { x: 410, y: 170, s: 280 };
const FINAL_POS = { x: 96, y: 170, s: 280 };
const HEAT = 0.8;
const GAMMA = 0.6;
// pairs list
const LIST = { kx: 620, vx: 874, y0: 150, dy: 50, p: 20, c: 17 };
// error chart in line 2
const C2 = { x0: 640, x1: 1200, y0: 470, y1: 280, max: 5 };
// two-run chart in line 6
const C6 = { x0: 770, x1: 1210, y0: 450, y1: 150, max: 5 };
// line 3 strips
const ROWS = { x: 770, p: 30, w: 22, base: [222, 330, 438], k: 110 };
// bowl
const BOWL = { cx: 940, w: 240, bottom: 420, depth: 210 };
const DIAL = { x: 560, y: 240 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const gridIn = ch('gridIn');
  const pairs = ch('pairs');
  const probe = ch('probe');
  const ansRow = ch('ansRow');
  const naiveT = ch('naiveT');
  const deltaT = ch('deltaT');
  const runD = ch('runD');
  const drain = ch('drain', 1);
  const overlap = ch('overlap');
  const listOut = ch('listOut');
  const bars = ch('bars');
  const chart2 = ch('chart2');
  const worse = ch('worse');
  const eq = ch('eq');
  const rowV = ch('rowV');
  const strike = ch('strike');
  const rowA = ch('rowA');
  const rowE = ch('rowE');
  const stamp = ch('stamp');
  const thumb = ch('thumb');
  const thumbX = ch('thumbX');
  const bowl = ch('bowl');
  const ball = ch('ball');
  const loss = ch('loss');
  const chips = ch('chips');
  const split = ch('split');
  const names = ch('names');
  const ticks = ch('ticks');
  const differ = ch('differ');
  const chart6 = ch('chart6');
  const nLbl = ch('nLbl');
  const dLbl = ch('dLbl');
  const naiveOut = ch('naiveOut');
  const moveD = ch('moveD');
  const keyHi = ch('keyHi');
  const erase = ch('erase');
  const refill = ch('refill');
  const dial = ch('dial');
  const arrows = ch('arrows');
  const chart6Out = ch('chart6Out');
  const groupMove = ch('groupMove');
  const weld = ch('weld');
  const cutter = ch('cutter');
  const motto = ch('motto');

  tl.tween(life, voice.duration * 0.5, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: six pairs to memorize; show a key, expect its value back
  tl.tween(gridIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(pairs, 1, { at: voice.on(0, 'memorize'), dur: 1.3, ease: ease.linear });
  tl.tween(probe, 1, { at: voice.on(0, 'Show'), dur: 0.6, ease: ease.move });
  tl.tween(ansRow, 1, { at: voice.on(0, 'hand back'), dur: 0.5, ease: ease.enter });

  // line 1: the naive write adds all six; the keys overlap; the answer comes back smeared
  tl.tween(naiveT, 6, { at: voice.on(1, 'adds'), dur: 2.2, ease: ease.linear });
  tl.tween(overlap, 1, { at: voice.on(1, 'keys'), dur: 0.5, ease: ease.enter });
  tl.tween(listOut, 1, { at: voice.on(1, 'answers'), dur: 0.4, ease: ease.move });
  tl.tween(bars, 1, { at: voice.on(1, 'answers') + 0.1, dur: 0.7, ease: ease.enter });

  // line 2: eight passes, and the mean error climbs past 1.0
  const l2 = voice.at(2);
  tl.tween(bars, 0, { at: l2, dur: 0.4, ease: ease.move });
  tl.tween(ansRow, 0, { at: l2, dur: 0.4, ease: ease.move });
  tl.tween(probe, 0, { at: l2, dur: 0.4, ease: ease.move });
  tl.tween(chart2, 1, { at: l2 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(naiveT, 48, { at: voice.on(2, 'eight'), dur: voice.on(2, 'Repetition') - voice.on(2, 'eight'), ease: ease.linear });
  tl.tween(worse, 1, { at: voice.on(2, 'Repetition'), dur: 0.6, ease: ease.enter });

  // line 3: the delta rule writes value minus answer
  const l3 = voice.at(3);
  tl.tween(chart2, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(worse, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(drain, 0, { at: l3, dur: 0.6, ease: ease.move });
  tl.set(runD, 1, l3 + 0.65);
  tl.set(drain, 1, l3 + 0.7);
  tl.tween(eq, 1, { at: voice.on(3, 'delta'), dur: 0.6, ease: ease.enter });
  tl.tween(deltaT, 6, { at: l3 + 0.75, dur: 2.0, ease: ease.linear });
  tl.tween(rowV, 1, { at: voice.on(3, 'not') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(3, 'value itself'), dur: 0.4, ease: ease.enter });
  tl.tween(strike, 0, { at: voice.on(3, 'but'), dur: 0.3, ease: ease.move });
  tl.tween(rowA, 1, { at: voice.on(3, 'minus'), dur: 0.5, ease: ease.enter });
  tl.tween(rowE, 1, { at: voice.on(3, 'already'), dur: 0.6, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(3, 'Only'), dur: 0.7, ease: ease.move });
  tl.tween(deltaT, 7, { at: voice.on(3, 'written') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(stamp, 2, { at: voice.on(3, 'written') + 0.4, dur: 0.4, ease: ease.move });

  // line 4: one step downhill on the recall loss, one token at a time
  const l4 = voice.at(4);
  tl.tween(rowV, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.tween(rowA, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.tween(rowE, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.tween(thumb, 1, { at: voice.on(4, 'not'), dur: 0.4, ease: ease.enter });
  tl.tween(thumbX, 1, { at: voice.on(4, 'heuristic'), dur: 0.4, ease: ease.enter });
  tl.tween(bowl, 1, { at: voice.on(4, 'exactly'), dur: 0.7, ease: ease.enter });
  tl.tween(ball, 1, { at: voice.on(4, 'step'), dur: 0.7, ease: ease.move });
  tl.tween(thumb, 0, { at: voice.on(4, 'recall loss'), dur: 0.4, ease: ease.move });
  tl.tween(loss, 1, { at: voice.on(4, 'recall loss'), dur: 0.5, ease: ease.enter });
  const c0 = voice.on(4, 'taken');
  for (let i = 0; i < 6; i++) tl.tween(ball, 2 + i, { at: c0 + i * 0.42, dur: 0.36, ease: ease.move });
  tl.tween(chips, 1, { at: c0, dur: 6 * 0.42, ease: ease.linear });
  tl.tween(deltaT, 13, { at: c0, dur: 6 * 0.42, ease: ease.linear });

  // line 5: two runs, side by side, the same in everything but the write rule
  const l5 = voice.at(5);
  tl.tween(bowl, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(loss, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(eq, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(drain, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.set(naiveT, 0, l5 + 0.55);
  tl.set(deltaT, 0, l5 + 0.55);
  tl.set(drain, 1, l5 + 0.6);
  tl.tween(split, 1, { at: voice.on(5, 'two runs'), dur: 1.1, ease: ease.move });
  tl.tween(names, 1, { at: voice.on(5, 'two runs') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(5, 'Same'), dur: 0.4, ease: ease.enter });
  tl.tween(ticks, 2, { at: voice.on(5, 'same order'), dur: 0.4, ease: ease.enter });
  tl.tween(ticks, 3, { at: voice.on(5, 'same state'), dur: 0.4, ease: ease.enter });
  tl.tween(naiveT, 6, { at: voice.on(5, 'Same'), dur: voice.after(5, 'size') - voice.on(5, 'Same'), ease: ease.linear });
  tl.tween(deltaT, 6, { at: voice.on(5, 'Same'), dur: voice.after(5, 'size') - voice.on(5, 'Same'), ease: ease.linear });
  tl.tween(differ, 1, { at: voice.on(5, 'only'), dur: 0.4, ease: ease.enter });
  tl.tween(differ, 0, { at: voice.on(5, 'differs') + 0.4, dur: 0.6, ease: ease.move });

  // line 6: the two error curves, measured
  const l6 = voice.at(6);
  tl.tween(ticks, 0, { at: l6 - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(chart6, 1, { at: l6, dur: 0.5, ease: ease.enter });
  const nStart = voice.on(6, 'naive');
  const nCross = voice.on(6, 'past') + 0.4;
  tl.tween(naiveT, CROSS - 0.5, { at: nStart, dur: nCross - nStart, ease: ease.linear });
  tl.tween(naiveT, 48, { at: nCross, dur: voice.after(6, 'rising') - nCross, ease: ease.linear });
  tl.tween(nLbl, 1, { at: voice.after(6, 'rising') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(deltaT, 48, { at: voice.on(6, 'delta'), dur: voice.after(6, 'pass#2') - voice.on(6, 'delta') - 0.2, ease: ease.linear });
  tl.tween(dLbl, 1, { at: voice.after(6, 'pass#2') - 0.3, dur: 0.5, ease: ease.enter });

  // line 7: correcting an answer erases first, then writes; one beta does both
  const l7 = voice.at(7);
  tl.tween(naiveOut, 1, { at: l7, dur: 0.5, ease: ease.move });
  tl.tween(moveD, 1, { at: l7 + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(keyHi, 1, { at: voice.on(7, 'to write'), dur: 0.5, ease: ease.enter });
  tl.tween(erase, 1, { at: voice.on(7, 'erases'), dur: 1.4, ease: ease.move });
  tl.tween(refill, 1, { at: voice.on(7, 'points') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(dial, 1, { at: voice.on(7, 'One'), dur: 0.5, ease: ease.enter });
  tl.tween(arrows, 1, { at: voice.on(7, 'controls'), dur: 0.5, ease: ease.enter });

  // line 8: erase and write welded together; the paper will cut the weld
  const l8 = voice.at(8);
  tl.tween(chart6Out, 1, { at: l8, dur: 0.5, ease: ease.move });
  tl.tween(keyHi, 0, { at: l8, dur: 0.5, ease: ease.move });
  tl.tween(groupMove, 1, { at: l8 + 0.1, dur: 1.1, ease: ease.move });
  tl.tween(weld, 1, { at: voice.on(8, 'welded'), dur: 0.5, ease: ease.pop });
  tl.tween(motto, 1, { at: voice.on(8, 'together'), dur: 0.5, ease: ease.enter });
  tl.tween(cutter, 1, { at: voice.on(8, 'That'), dur: voice.after(8, 'cuts') - voice.on(8, 'That'), ease: ease.move });

  return {
    tl, cam, life, gridIn, pairs, probe, ansRow, naiveT, deltaT, runD, drain, overlap, listOut, bars, chart2, worse, eq,
    rowV, strike, rowA, rowE, stamp, thumb, thumbX, bowl, ball, loss, chips, split, names, ticks, differ, chart6, nLbl,
    dLbl, naiveOut, moveD, keyHi, erase, refill, dial, arrows, chart6Out, groupMove, weld, cutter, motto,
  };
}
const scene = buildScene();

const cellColor = (v: number, scale = 0.55) => mix(NAVY, v >= 0 ? POS : NEG, Math.pow(clamp01(Math.abs(v) / scale), 0.7));

/** a row of 10 bars about a baseline */
function BarRow({ x, base, values, k, color, outline, opacity = 1 }: { x: number; base: number; values: number[]; k: number; color: string; outline?: boolean; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <line x1={x - 6} y1={base} x2={x + D * ROWS.p - 2} y2={base} stroke={FAINT} strokeWidth={1.5} />
      {values.map((v, j) => {
        const h = v * k;
        return (
          <rect
            key={j}
            x={x + j * ROWS.p}
            y={h >= 0 ? base - h : base}
            width={ROWS.w}
            height={Math.max(1, Math.abs(h))}
            rx={3}
            fill={outline ? 'none' : color}
            stroke={outline ? color : 'none'}
            strokeWidth={outline ? 2 : 0}
            strokeDasharray={outline ? '4 3' : undefined}
          />
        );
      })}
    </g>
  );
}

const bowlY = (e: number) => BOWL.bottom - BOWL.depth * e * e;
const E0 = -0.95;
const ballE = (b: number) => {
  if (b <= 0) return E0;
  const n = Math.floor(b);
  const f = b - n;
  return lerp(E0 * Math.pow(0.45, n), E0 * Math.pow(0.45, n + 1), f);
};

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const sweep = life * 0.05;
  const gridIn = s.get(scene.gridIn);
  const naiveT = s.get(scene.naiveT);
  const deltaT = s.get(scene.deltaT);
  const runD = s.get(scene.runD);
  const drain = s.get(scene.drain);
  const split = smooth(s.get(scene.split));
  const moveD = smooth(s.get(scene.moveD));
  const naiveOut = s.get(scene.naiveOut);
  const erase = s.get(scene.erase);
  const refill = s.get(scene.refill);

  const nodes: ReactNode[] = [];
  const box = (a: { x: number; y: number; s: number }, b: { x: number; y: number; s: number }, u: number) => ({
    x: lerp(a.x, b.x, u),
    y: lerp(a.y, b.y, u),
    s: lerp(a.s, b.s, u),
  });

  // ── the state(s) ─────────────────────────────────────────────────────────
  let dVals = stateOf(DELTA.states, deltaT);
  if (erase > 0 || refill > 0) dVals = refill > 0 ? lerpMat(S_ERASED, S_NEW, smooth(refill)) : lerpMat(S_END, S_ERASED, smooth(erase));
  const nVals = stateOf(HEBB.states, naiveT);
  const keyHi = s.get(scene.keyHi);
  let deltaBox = box(BASE, DELTA_POS, split);
  if (moveD > 0) deltaBox = box(DELTA_POS, FINAL_POS, moveD);
  const naiveBox = box(BASE, NAIVE_POS, split);
  if (split <= 0.001) {
    const b = BASE;
    nodes.push(
      <StateGrid key="main" id={`${ID}-m`} x={b.x} y={b.y} size={b.s} values={runD > 0.5 ? dVals : nVals} heat={HEAT} gamma={GAMMA} opacity={gridIn} life={life} sweep={sweep} cellsIn={drain} />,
    );
  } else {
    nodes.push(
      <StateGrid key="naive" id={`${ID}-n`} x={naiveBox.x} y={naiveBox.y} size={naiveBox.s} values={nVals} heat={HEAT} gamma={GAMMA} opacity={1 - naiveOut} life={life} sweep={sweep} tint={MEM_B} cellsIn={drain} />,
    );
    nodes.push(
      <StateGrid key="delta" id={`${ID}-d`} x={deltaBox.x} y={deltaBox.y} size={deltaBox.s} values={dVals} heat={HEAT} gamma={GAMMA} life={life} sweep={sweep} tint={WRITE} cellsIn={drain} />,
    );
  }
  const cellP = (b: { s: number }) => b.s / D;

  // key column of pair 1 at the main grid's left edge, and the answer row above it
  const probe = s.get(scene.probe);
  const ansRow = s.get(scene.ansRow);
  if (probe > 0.001) {
    const p = BASE.s / D;
    for (let i = 0; i < D; i++)
      nodes.push(
        <rect key={`pk${i}`} x={BASE.x - 44} y={BASE.y + i * p + 3} width={26} height={p - 6} rx={4} fill={cellColor(KEYS[0][i])} stroke={POS_LIT} strokeOpacity={0.6} opacity={probe} />,
      );
    nodes.push(
      <Label key="pkl" x={BASE.x - 31} y={BASE.y - 22} size={22} anchor="middle" color={POS_LIT} weight={600} opacity={probe}>key</Label>,
    );
  }
  if (ansRow > 0.001) {
    const p = BASE.s / D;
    const a = readOut(nVals, KEYS[0]);
    for (let j = 0; j < D; j++)
      nodes.push(
        <rect key={`ar${j}`} x={BASE.x + j * p + 3} y={BASE.y - 62} width={p - 6} height={30} rx={4} fill={cellColor(a[j])} stroke={INK} strokeOpacity={0.35} opacity={ansRow} />,
      );
    nodes.push(
      <Label key="arl" x={BASE.x + BASE.s + 14} y={BASE.y - 40} size={22} color={INK} weight={600} opacity={ansRow}>answer</Label>,
    );
  }

  // ── pairs list ───────────────────────────────────────────────────────────
  const pairs = s.get(scene.pairs);
  const listOut = s.get(scene.listOut);
  const overlap = s.get(scene.overlap);
  const listOp = 1 - listOut;
  if (pairs > 0.001 && listOp > 0.001) {
    const listEls: ReactNode[] = [];
    const nodesL: ReactNode[] = [];
    for (let p = 0; p < N; p++) {
      const u = smooth(stag(pairs, p, N, 1.2));
      if (u <= 0) continue;
      const y = LIST.y0 + p * LIST.dy;
      // the row being written glows while its pattern goes into the state
      const writing = naiveT > 0 && naiveT < 6.5 ? Math.exp(-((naiveT - p - 0.5) ** 2) * 4) : 0;
      const dimRow = overlap > 0 && p > 1 ? 1 - 0.75 * overlap : 1;
      const lit = (p === 0 ? probe : 0) + writing;
      for (let i = 0; i < D; i++) {
        const hiCell = overlap > 0 && p < 2 && OVER[i];
        nodesL.push(
          <rect key={`lk${p}-${i}`} x={LIST.kx + i * LIST.p} y={y} width={LIST.c} height={LIST.c + 4} rx={3} fill={cellColor(KEYS[p][i])} stroke={hiCell ? '#ffffff' : POS_LIT} strokeOpacity={hiCell ? overlap : 0.25 + 0.6 * clamp01(lit)} strokeWidth={hiCell ? 2.5 : 1} />,
        );
        nodesL.push(
          <rect key={`lv${p}-${i}`} x={LIST.vx + i * LIST.p} y={y} width={LIST.c} height={LIST.c + 4} rx={3} fill={cellColor(VALS[p][i])} stroke={POS_LIT} strokeOpacity={0.25 + 0.6 * clamp01((p === 0 ? ansRow : 0) + writing)} opacity={overlap > 0 ? 1 - 0.75 * overlap : 1} />,
        );
      }
      nodesL.push(
        <path key={`la${p}`} d={`M${LIST.kx + D * LIST.p + 8},${y + 10.5} L${LIST.vx - 14},${y + 10.5} M${LIST.vx - 22},${y + 4} L${LIST.vx - 14},${y + 10.5} L${LIST.vx - 22},${y + 17}`} fill="none" stroke={DIM} strokeWidth={2} opacity={overlap > 0 ? 1 - 0.75 * overlap : 1} />,
      );
      listEls.push(
        <g key={`row${p}`} opacity={u * dimRow} transform={`translate(${(1 - u) * 30}, 0)`}>
          {nodesL.splice(0)}
        </g>,
      );
    }
    listEls.push(
      <g key="listhead">
        <Label x={LIST.kx} y={116} size={24} color={SOFT} weight={600} opacity={smooth(pairs * 3)}>6 pairs (an example)</Label>
        <Label x={LIST.kx + D * LIST.p / 2} y={LIST.y0 + N * LIST.dy + 14} size={22} anchor="middle" color={DIM} opacity={smooth(pairs * 3)}>key</Label>
        <Label x={LIST.vx + D * LIST.p / 2} y={LIST.y0 + N * LIST.dy + 14} size={22} anchor="middle" color={DIM} opacity={smooth(pairs * 3)}>value</Label>
        <Label x={LIST.vx + D * LIST.p + 12} y={LIST.y0 + 18} size={22} color={POS_LIT} opacity={ansRow}>right value</Label>
        <Label x={LIST.vx + D * LIST.p / 2} y={LIST.y0 + LIST.dy + 50} size={24} anchor="middle" color={INK} weight={600} opacity={overlap}>keys overlap</Label>
      </g>,
    );
    nodes.push(<g key="list" opacity={listOp}>{listEls}</g>);
  }

  // ── line 1: answer bars vs right value ───────────────────────────────────
  const bars = s.get(scene.bars);
  if (bars > 0.001) {
    const x0 = 650;
    const p = 54;
    const base = 300;
    const k = 190;
    const els: ReactNode[] = [];
    for (let j = 0; j < D; j++) {
      const a = ANS_NAIVE[j] * k * smooth(bars);
      const v = VALS[0][j] * k;
      const x = x0 + j * p;
      els.push(<rect key={`ba${j}`} x={x} y={a >= 0 ? base - a : base} width={22} height={Math.max(1, Math.abs(a))} rx={3} fill={POS} />);
      els.push(<rect key={`bv${j}`} x={x + 24} y={v >= 0 ? base - v : base} width={22} height={Math.max(1, Math.abs(v))} rx={3} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="4 3" />);
      els.push(<line key={`be${j}`} x1={x + 11} y1={base - a} x2={x + 35} y2={base - v} stroke={TROUBLE} strokeWidth={3} opacity={smooth((bars - 0.5) * 2)} />);
    }
    nodes.push(
      <g key="bars" opacity={bars}>
        <line x1={x0 - 10} y1={base} x2={x0 + D * p} y2={base} stroke={FAINT} strokeWidth={2} />
        {els}
        <rect x={650} y={118} width={22} height={22} rx={3} fill={POS} />
        <Label x={682} y={138} size={24} color={POS_LIT} weight={600}>answer for pair 1</Label>
        <rect x={930} y={118} width={22} height={22} rx={3} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="4 3" />
        <Label x={962} y={138} size={24} color={SOFT}>right value</Label>
        <Label x={650} y={480} size={24} color={TROUBLE}>error = distance from the right value</Label>
      </g>,
    );
  }

  // ── line 2: mean recall error over eight passes ──────────────────────────
  const chart2 = s.get(scene.chart2);
  if (chart2 > 0.001) {
    const X = (t: number) => C2.x0 + (t / STEPS) * (C2.x1 - C2.x0);
    const Y = (e: number) => C2.y0 - (e / C2.max) * (C2.y0 - C2.y1);
    const upto = Math.max(0, naiveT);
    const pts: string[] = [];
    for (let t = 0; t <= Math.floor(upto); t++) pts.push(`${X(t)},${Y(HEBB.errs[t])}`);
    pts.push(`${X(upto)},${Y(at(HEBB.errs, upto))}`);
    const e = at(HEBB.errs, upto);
    const pass = Math.min(8, Math.max(1, Math.ceil(upto / N)));
    const worse = s.get(scene.worse);
    nodes.push(
      <g key="c2" opacity={chart2}>
        <Label x={640} y={130} size={26} color={SOFT}>mean recall error, a toy</Label>
        <Label x={640} y={232} size={96} weight={700} color={e > 1 ? TROUBLE : INK} family="ui-monospace, SFMono-Regular, Menlo, monospace">{e.toFixed(2)}</Label>
        <Label x={1200} y={130} size={28} anchor="end" color={INK}>pass {pass} of 8</Label>
        <line x1={C2.x0} y1={C2.y0} x2={C2.x1} y2={C2.y0} stroke={FAINT} strokeWidth={2} />
        <line x1={C2.x0} y1={Y(1)} x2={C2.x1} y2={Y(1)} stroke={SOFT} strokeWidth={1.5} strokeDasharray="6 6" opacity={0.8} />
        <Label x={C2.x1} y={Y(1) - 10} size={21} anchor="end" color={SOFT}>1.0 = empty memory</Label>
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={X(i * N)} y1={C2.y0} x2={X(i * N)} y2={C2.y0 + 8} stroke={FAINT} strokeWidth={2} />
        ))}
        <polyline points={pts.join(' ')} fill="none" stroke={TROUBLE} strokeWidth={4} strokeLinejoin="round" />
        <circle cx={X(upto)} cy={Y(e)} r={8} fill={TROUBLE} />
        <g opacity={worse}>
          <path d={`M${X(30)},${Y(2.2) - 34} L${X(44)},${Y(4.1) - 34}`} stroke={TROUBLE} strokeWidth={3} />
          <path d={`M${X(44) - 16},${Y(4.1) - 30} L${X(44)},${Y(4.1) - 34} L${X(44) - 8},${Y(4.1) - 18}`} fill="none" stroke={TROUBLE} strokeWidth={3} />
          <Label x={X(30) - 10} y={Y(2.2) - 44} size={26} anchor="end" color={TROUBLE} weight={600}>worse each pass</Label>
        </g>
      </g>,
    );
  }

  // ── line 3: value − answer = error, then only the error is written ───────
  const eq = s.get(scene.eq);
  nodes.push(
    <g key="eq" opacity={eq}>
      <MathLabel tex={String.raw`S \leftarrow S + \beta\, k\,(v - S^{\top}k)^{\top}`} x={920} y={110} fontSize={32} opacity={eq} />
      <ExampleTag x={920} y={162} text="beta = 0.55, an example" anchor="middle" />
    </g>,
  );
  const rowV = s.get(scene.rowV);
  const rowA = s.get(scene.rowA);
  const rowE = s.get(scene.rowE);
  const strike = s.get(scene.strike);
  const stamp = s.get(scene.stamp);
  if (rowV + rowA + rowE > 0.001) {
    nodes.push(
      <g key="rows">
        <Label x={ROWS.x - 24} y={ROWS.base[0] + 9} size={26} anchor="end" color={SOFT} opacity={rowV}>value</Label>
        <BarRow x={ROWS.x} base={ROWS.base[0]} values={VALS[0]} k={ROWS.k} color={SOFT} opacity={rowV} />
        {strike > 0.001 && <line x1={ROWS.x - 14} y1={ROWS.base[0] + 30} x2={ROWS.x - 14 + (D * ROWS.p + 20) * strike} y2={ROWS.base[0] - 30} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />}
        <Label x={ROWS.x - 24} y={ROWS.base[1] + 9} size={26} anchor="end" color={POS_LIT} opacity={rowA}>− answer</Label>
        <BarRow x={ROWS.x} base={ROWS.base[1]} values={ANS_D} k={ROWS.k} color={POS} opacity={rowA} />
        <Label x={ROWS.x - 24} y={ROWS.base[2] + 9} size={26} anchor="end" color={WRITE_LIT} weight={600} opacity={rowE * (stamp < 1 ? 1 : 1)}>= error</Label>
        <BarRow x={ROWS.x} base={ROWS.base[2]} values={ERR_D} k={ROWS.k} color={WRITE_LIT} opacity={rowE} />
      </g>,
    );
  }
  // the error flies to the state's value edge and is stamped in
  if (stamp > 0.001 && stamp < 2) {
    const u = smooth(Math.min(1, stamp));
    const fade = stamp > 1 ? 1 - (stamp - 1) : 1;
    const p = BASE.s / D;
    for (let j = 0; j < D; j++) {
      const sx = ROWS.x + j * ROWS.p;
      const sy = ROWS.base[2] - 15;
      const tx = BASE.x + j * p + 3;
      const ty = BASE.y - 62;
      nodes.push(
        <rect key={`se${j}`} x={lerp(sx, tx, u)} y={lerp(sy, ty, u)} width={lerp(22, p - 6, u)} height={30} rx={4} fill={cellColor(ERR_D[j], 0.4)} stroke={WRITE_LIT} strokeWidth={1.5} opacity={fade} />,
      );
    }
    nodes.push(
      <Label key="sel" x={BASE.x + BASE.s + 14} y={BASE.y - 40} size={22} color={WRITE_LIT} weight={600} opacity={u * fade}>error</Label>,
    );
  }

  // ── line 4: the bowl ─────────────────────────────────────────────────────
  const thumb = s.get(scene.thumb);
  const thumbX = s.get(scene.thumbX);
  if (thumb > 0.001)
    nodes.push(
      <g key="thumb" opacity={thumb}>
        <Label x={940} y={250} size={34} anchor="middle" color={SOFT}>a rule of thumb</Label>
        <line x1={810} y1={240} x2={810 + 260 * thumbX} y2={240} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />
      </g>,
    );
  const bowl = s.get(scene.bowl);
  if (bowl > 0.001) {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const e = -1 + (2 * i) / 60;
      pts.push(`${BOWL.cx + e * BOWL.w},${bowlY(e)}`);
    }
    const b = s.get(scene.ball);
    const e = ballE(b);
    const bx = BOWL.cx + e * BOWL.w;
    const by = bowlY(e) - 14;
    const n = Math.floor(b);
    const hop = Math.sin(Math.PI * (b - n)) * 26;
    const chips = s.get(scene.chips);
    const chipEls: ReactNode[] = [];
    for (let i = 0; i < 6; i++) {
      const u = stag(chips, i, 6, 0.2);
      const on = u > 0 ? 1 : 0;
      chipEls.push(
        <g key={`ch${i}`} opacity={smooth(chips * 4)}>
          <rect x={790 + i * 52} y={452} width={40} height={30} rx={8} fill={on ? '#1d3a2a' : '#141c2b'} stroke={on ? WRITE_LIT : FAINT} strokeWidth={2} />
          <Label x={810 + i * 52} y={474} size={20} anchor="middle" color={on ? WRITE_LIT : DIM}>{i + 1}</Label>
        </g>,
      );
    }
    nodes.push(
      <g key="bowl" opacity={bowl}>
        <defs>
          <linearGradient id={`${ID}-bowl`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={WRITE} stopOpacity={0} />
            <stop offset="100%" stopColor={WRITE} stopOpacity={0.28} />
          </linearGradient>
        </defs>
        <path d={`M${pts.join(' L')} Z`} fill={`url(#${ID}-bowl)`} />
        <polyline points={pts.join(' ')} fill="none" stroke={WRITE_LIT} strokeWidth={3} />
        {b > 0.01 && <path d={`M${BOWL.cx + E0 * BOWL.w},${bowlY(E0) - 14} Q${(BOWL.cx + E0 * BOWL.w + bx) / 2},${Math.min(bowlY(E0), by) - 40} ${bx},${by}`} fill="none" stroke={WRITE_LIT} strokeWidth={2} strokeDasharray="4 6" opacity={0.6 * (1 - smooth((b - 1.5) * 2))} />}
        <circle cx={bx} cy={by - hop} r={22} fill={WRITE_LIT} opacity={0.2} />
        <circle cx={bx} cy={by - hop} r={13} fill={INK} />
        <Label x={BOWL.cx + 40} y={bowlY(0.55) - 66} size={26} color={WRITE_LIT} weight={600} opacity={smooth((b - 0.4) * 3)}>one step downhill</Label>
        <Label x={BOWL.cx} y={bowlY(0) + 26} size={21} anchor="middle" color={DIM} opacity={smooth((b - 0.4) * 3)}>error</Label>
        {chipEls}
        <Label x={790 - 14} y={474} size={22} anchor="end" color={WRITE_LIT} opacity={smooth(chips * 4)}>one step per token</Label>
      </g>,
    );
  }
  const loss = s.get(scene.loss);
  nodes.push(<MathLabel key="loss" tex={String.raw`\text{loss} = \tfrac12\,\lVert S^{\top}k - v\rVert^2`} x={940} y={208} fontSize={28} opacity={loss} />);

  // ── line 5: the two runs, named; what they share ─────────────────────────
  const names = s.get(scene.names);
  const differ = s.get(scene.differ);
  if (names > 0.001) {
    nodes.push(
      <g key="names" opacity={names * (1 - naiveOut)}>
        <Label x={naiveBox.x + naiveBox.s / 2} y={naiveBox.y - 30} size={30 + 4 * differ} anchor="middle" weight={600} color={MEM_B_LIT}>naive write</Label>
      </g>,
    );
    nodes.push(
      <Label key="dname" x={deltaBox.x + deltaBox.s / 2} y={deltaBox.y - 30} size={30 + 4 * differ} anchor="middle" weight={600} color={WRITE_LIT} opacity={names}>delta rule</Label>,
    );
  }
  const ticks = s.get(scene.ticks);
  if (ticks > 0.001) {
    const items = ['6 pairs', 'same order', '10 × 10'];
    items.forEach((t, i) => {
      const u = clamp01(ticks - i);
      const fadeAll = Math.min(1, ticks);
      if (u <= 0) return;
      nodes.push(
        <g key={`tk${i}`} opacity={Math.min(u, fadeAll)}>
          <path d={`M790,${232 + i * 70} l10,10 l18,-22`} fill="none" stroke={RIGHT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <Label x={836} y={244 + i * 70} size={34} color={INK}>{t}</Label>
        </g>,
      );
    });
  }

  // ── line 6: both curves on one chart ─────────────────────────────────────
  const chart6 = s.get(scene.chart6) * (1 - s.get(scene.chart6Out));
  if (chart6 > 0.001) {
    const X = (t: number) => C6.x0 + (t / STEPS) * (C6.x1 - C6.x0);
    const Y = (e: number) => C6.y0 - (e / C6.max) * (C6.y0 - C6.y1);
    const line = (errs: number[], upto: number) => {
      if (upto <= 0) return '';
      const pts: string[] = [];
      for (let t = 0; t <= Math.floor(upto); t++) pts.push(`${X(t)},${Y(errs[t])}`);
      pts.push(`${X(upto)},${Y(at(errs, upto))}`);
      return pts.join(' ');
    };
    const drawingDelta = deltaT > 0.01;
    const axisTxt = 1 - s.get(scene.naiveOut);
    const curT = naiveT < 48 ? naiveT : deltaT; // the counter follows the curve that is being drawn
    const pass = Math.min(8, Math.max(1, Math.ceil(curT / N)));
    nodes.push(
      <g key="c6" opacity={chart6}>
        <line x1={C6.x0} y1={C6.y0} x2={C6.x1} y2={C6.y0} stroke={FAINT} strokeWidth={2} />
        <line x1={C6.x0} y1={C6.y0} x2={C6.x0} y2={C6.y1} stroke={FAINT} strokeWidth={2} />
        <line x1={C6.x0} y1={Y(1)} x2={C6.x1} y2={Y(1)} stroke={SOFT} strokeWidth={1.5} strokeDasharray="6 6" opacity={0.8} />
        <Label x={C6.x0 + 70} y={Y(1) - 14} size={21} color={SOFT}>1.0 = empty memory</Label>
        <Label x={C6.x0 - 10} y={Y(0) + 7} size={21} anchor="end" color={DIM}>0</Label>
        <Label x={C6.x0 - 10} y={Y(1) + 7} size={21} anchor="end" color={DIM}>1</Label>
        <Label x={C6.x0 - 10} y={Y(5) + 7} size={21} anchor="end" color={DIM}>5</Label>
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={X(i * N)} y1={C6.y0} x2={X(i * N)} y2={C6.y0 + 8} stroke={FAINT} strokeWidth={2} />
        ))}
        <Label x={C6.x0} y={C6.y0 + 32} size={21} color={DIM} opacity={axisTxt}>{naiveT < 48 ? 'naive write' : 'delta rule'}, pass {pass} of 8</Label>
        <Label x={C6.x1} y={C6.y0 + 32} size={21} anchor="end" color={DIM} opacity={axisTxt}>mean recall error</Label>
        {naiveT > 0 && <polyline points={line(HEBB.errs, naiveT)} fill="none" stroke={MEM_B} strokeWidth={4} strokeLinejoin="round" />}
        {naiveT > 0 && <circle cx={X(naiveT)} cy={Y(at(HEBB.errs, naiveT))} r={7} fill={MEM_B_LIT} />}
        {drawingDelta && <polyline points={line(DELTA.errs, deltaT)} fill="none" stroke={WRITE_LIT} strokeWidth={4} strokeLinejoin="round" />}
        {drawingDelta && <circle cx={X(deltaT)} cy={Y(at(DELTA.errs, deltaT))} r={7} fill={WRITE_LIT} />}
        <Label x={C6.x1} y={Y(4.52) - 18} size={28} anchor="end" weight={600} color={MEM_B_LIT} opacity={s.get(scene.nLbl)}>naive write: about 4.5</Label>
        <Label x={C6.x1} y={Y(0.1) - 16} size={28} anchor="end" weight={600} color={WRITE_LIT} opacity={s.get(scene.dLbl)}>delta rule: about 0.1</Label>
        <ExampleTag x={C6.x1} y={118} text="an example, computed" />
      </g>,
    );
  }

  // ── line 7: erase the key's rows, then write; one beta does both ─────────
  if (keyHi > 0.001) {
    const b = deltaBox;
    const p = cellP(b);
    for (let i = 0; i < D; i++) {
      const w = Math.abs(KEYS[0][i]);
      nodes.push(
        <rect key={`kh${i}`} x={b.x - 40} y={b.y + i * p + 3} width={24} height={p - 6} rx={4} fill={cellColor(KEYS[0][i])} stroke={POS_LIT} strokeOpacity={0.6} opacity={keyHi} />,
      );
      nodes.push(
        <rect key={`kr${i}`} x={b.x - 4} y={b.y + i * p + 1} width={b.s + 8} height={p - 2} rx={5} fill="none" stroke={erase > 0 && refill < 0.5 ? ERASE_LIT : WRITE_LIT} strokeWidth={2} opacity={keyHi * clamp01(w * 2.4) * 0.9} />,
      );
    }
    nodes.push(
      <Label key="khl" x={b.x - 28} y={b.y - 16} size={22} anchor="middle" color={POS_LIT} weight={600} opacity={keyHi}>key</Label>,
    );
  }
  const dial = s.get(scene.dial);
  if (dial > 0.001) {
    const gm = smooth(s.get(scene.groupMove));
    const dx = 300 * gm;
    const dy = 0;
    const sc = 1 + 0.4 * gm;
    const arrows = s.get(scene.arrows);
    const weld = s.get(scene.weld);
    const cut = s.get(scene.cutter);
    const motto = s.get(scene.motto);
    const spark = 0.5 + 0.5 * Math.sin(life * 14);
    const tipY = lerp(DIAL.y + 190, DIAL.y + 104, cut);
    nodes.push(
      <g key="dial" opacity={dial} transform={`translate(${DIAL.x + dx}, ${DIAL.y + dy}) scale(${sc}) translate(${-DIAL.x}, ${-DIAL.y})`}>
        <Label x={DIAL.x} y={DIAL.y - 82} size={34} anchor="middle" weight={700} color={INK} opacity={1 - motto}>beta</Label>
        <Label x={DIAL.x} y={DIAL.y - 82} size={30} anchor="middle" weight={700} color={INK} opacity={motto}>one beta = erase + write</Label>
        <Dial id={`${ID}-beta`} cx={DIAL.x} cy={DIAL.y} r={56} value={BETA} color="#5a6b8a" lit={INK} />
        <g opacity={arrows}>
          <path d={`M${DIAL.x - 30},${DIAL.y + 52} L${DIAL.x - 88},${DIAL.y + 126}`} stroke={ERASE_LIT} strokeWidth={4} strokeLinecap="round" />
          <path d={`M${DIAL.x - 88},${DIAL.y + 108} L${DIAL.x - 88},${DIAL.y + 126} L${DIAL.x - 70},${DIAL.y + 124}`} fill="none" stroke={ERASE_LIT} strokeWidth={4} strokeLinecap="round" />
          <path d={`M${DIAL.x + 30},${DIAL.y + 52} L${DIAL.x + 88},${DIAL.y + 126}`} stroke={WRITE_LIT} strokeWidth={4} strokeLinecap="round" />
          <path d={`M${DIAL.x + 88},${DIAL.y + 108} L${DIAL.x + 88},${DIAL.y + 126} L${DIAL.x + 70},${DIAL.y + 124}`} fill="none" stroke={WRITE_LIT} strokeWidth={4} strokeLinecap="round" />
          <Label x={DIAL.x - 96} y={DIAL.y + 160} size={28} anchor="middle" weight={600} color={ERASE_LIT}>erases old</Label>
          <Label x={DIAL.x + 96} y={DIAL.y + 160} size={28} anchor="middle" weight={600} color={WRITE_LIT}>writes new</Label>
        </g>
        {weld > 0.001 && (
          <g>
            <rect x={DIAL.x - 58} y={DIAL.y + 84} width={116 * Math.min(1, weld)} height={10} rx={5} fill="#ffd27a" />
            <circle cx={DIAL.x} cy={DIAL.y + 89} r={12 + 6 * spark} fill="#ffd27a" opacity={0.35 * Math.min(1, weld)} />
            <circle cx={DIAL.x} cy={DIAL.y + 89} r={4} fill="#ffffff" opacity={Math.min(1, weld)} />
          </g>
        )}
        {cut > 0.001 && (
          <g opacity={smooth(cut * 4)}>
            <line x1={DIAL.x} y1={tipY + 16} x2={DIAL.x} y2={DIAL.y + 200} stroke={TROUBLE} strokeWidth={3} strokeDasharray="7 6" />
            <path d={`M${DIAL.x - 9},${tipY + 16} L${DIAL.x},${tipY} L${DIAL.x + 9},${tipY + 16} Z`} fill={TROUBLE} />
          </g>
        )}
      </g>,
    );
  }

  return <Camera {...s.get(scene.cam)}>{nodes}</Camera>;
}
export const vizScene = () => scene;

// The Loop That Went Deep, chapter 3: a residual lane and its output meter; shocks that add up in a loop; the fourth
// root's rising curve against the square root's flat one; the paper's exponent sweep.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Arrow,
  BLOCKS,
  Backdrop,
  BraceH,
  CastDefs,
  Cross,
  GOOD,
  Glow,
  RED,
  RULE,
  RuleText,
  SIGNAL,
  SOFT,
  Signal,
  Slab,
  TEXT,
  Txt,
  WARM,
  clamp01,
  lerp,
  mix,
  span,
  stag,
  win,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const UID = 'arxiv-deeploop-3';
const D = voice.duration;

// ── the toy: a weight-tied Post-LN loop, width 8, 4 physical blocks, seeded. Each block's weights nudged by up to
// ±0.05; how far the output moves, for loop counts 1 to 8, at exponent p (α = (2N)^p, β = (8N)^−p, N = 4 × loops).
function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TOY = (() => {
  const Dw = 8;
  const M = 4;
  const rand = mulberry(21);
  const mkW = () => Array.from({ length: Dw }, () => Array.from({ length: Dw }, () => rand() * 2 - 1));
  const WS = Array.from({ length: M }, mkW);
  const DW = Array.from({ length: M }, () => Array.from({ length: Dw }, () => Array.from({ length: Dw }, () => (rand() * 2 - 1) * 0.05)));
  const X0 = Array.from({ length: Dw }, () => rand() * 2 - 1);
  const vnorm = (v: number[]) => Math.hypot(...v);
  const rms = (v: number[]) => {
    const r = vnorm(v) / Math.sqrt(v.length) || 1;
    return v.map((x) => x / r);
  };
  const run = (R: number, p: number, pert: boolean) => {
    const N = M * R;
    const alpha = Math.pow(2 * N, p);
    const beta = Math.pow(8 * N, -p);
    let h = [...X0];
    for (let r = 0; r < R; r++)
      for (let m = 0; m < M; m++) {
        const Wm = pert ? WS[m].map((row, i) => row.map((w, j) => w + DW[m][i][j])) : WS[m];
        const f = Wm.map((row) => Math.tanh(row.reduce((a, w, j) => a + beta * w * h[j], 0)));
        h = rms(h.map((x, i) => alpha * x + f[i]));
      }
    return h;
  };
  const curve = (p: number) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = run(i + 1, p, false);
      const b = run(i + 1, p, true);
      return vnorm(a.map((x, k) => x - b[k]));
    });
  return { quarter: curve(0.25), half: curve(0.5) };
})();
// toy: 0.076 → 0.136 at p = ¼; 0.024 → 0.026 at p = ½

// reported by the paper (Appendix C): exponent sweep at 3 loops, GPT-2 small, five seeds each
const SWEEP = [
  { p: '0.30', ok: 0 },
  { p: '0.35', ok: 1 },
  { p: '0.40', ok: 2 },
  { p: '0.45', ok: 2 },
  { p: '0.50', ok: 3 },
  { p: '0.55', ok: 5 },
  { p: '0.60', ok: 5 },
];
const LOSS = [
  { col: 3, v: 3.7 },
  { col: 4, v: 3.73 },
  { col: 5, v: 3.76 },
  { col: 6, v: 3.8 },
];

// ── times ──────────────────────────────────────────────────────────────────
const t = {
  postln: voice.on(0, 'post-layer-norm'),
  deepnorm: voice.on(0, 'Deep Norm'),
  resUp: voice.on(0, 'scaling the residual'),
  updDown: voice.on(0, 'the update down'),
  fourth: voice.on(0, 'fourth root'),
  l1: voice.at(1),
  different: voice.on(1, 'every layer is different'),
  perturbs: voice.on(1, 'Each layer perturbs'),
  depthMany: voice.on(1, 'depth many'),
  bounded: voice.on(1, 'stay bounded'),
  l2: voice.at(2),
  sameShock: voice.on(2, 'the same shock'),
  everyVisit: voice.on(2, 'every visit'),
  align: voice.on(2, 'If the visits align'),
  addUp: voice.on(2, 'add up'),
  toyNet: voice.on(2, 'toy network'),
  l3: voice.at(3),
  measure: voice.on(3, 'measure'),
  grows: voice.on(3, 'loop count grows'),
  fourthS: voice.on(3, 'fourth root scaling'),
  doubling: voice.on(3, 'nearly doubling'),
  eight: voice.on(3, 'eight loops'),
  l4: voice.at(4),
  exponent: voice.on(4, 'changes the exponent'),
  half: voice.on(4, 'becomes one half'),
  unrolled: voice.on(4, 'unrolled depth'),
  physical: voice.on(4, 'physical blocks'),
  loops: voice.on(4, 'number of loops'),
  l5: voice.at(5),
  anchor: voice.on(5, 'stronger anchor'),
  flat: voice.on(5, 'stays flat'),
  l6: voice.at(6),
  sweeping: voice.on(6, 'Sweeping'),
  pt45: voice.on(6, 'point four five'),
  atLeast: voice.on(6, 'at least three seeds'),
  everySeed: voice.on(6, 'Every seed trains'),
  l7: voice.at(7),
  creeps: voice.on(7, 'loss slowly creeps'),
  theory: voice.on(7, 'theory'),
  smallest: voice.on(7, 'smallest exponent'),
  l8: voice.at(8),
  oneExp: voice.on(8, 'One exponent'),
  unrolledB: voice.on(8, 'unrolled blocks'),
  branch: voice.on(8, 'branch input'),
};

// ── the lane ───────────────────────────────────────────────────────────────
const LANE_Y = 350;
const LANE_X0 = 80;
const LANE_X1 = 1050;
const NB = 6;
const blockX = (i: number) => 190 + i * 150;
const BLOCK_Y = 244;
const BW = 122;
const BH = 92;
const STD_HUES = ['#e06c75', '#e5c07b', '#61d68a', '#5fa8ee', '#c678dd', '#f0a35e'];
const METER = { x: 1150, base: 470, ceil: 172 };
const SHOCK_LEN = 60;
// untied: one shock per layer, independent, so they zig-zag and part cancel; looped and aligned: they stack straight up
const UNTIED_ANG = [0.95, -0.85, 1.0, -0.95, 0.9, -1.0];

// ── the chart ──────────────────────────────────────────────────────────────
const CX = (r: number) => 200 + ((r - 1) * 560) / 7;
const CY = (v: number) => 450 - (v / 0.15) * 290;
const curvePts = (vals: number[]): Pt[] => vals.map((v, i) => [CX(i + 1), CY(v)]);
const RED_PTS = curvePts(TOY.quarter);
const TEAL_PTS = curvePts(TOY.half);
const partial = (pts: Pt[], u: number): string => {
  if (u <= 0) return '';
  const n = pts.length - 1;
  const f = u * n;
  const k = Math.floor(f);
  const out = pts.slice(0, k + 1);
  if (k < n) out.push([lerp(pts[k][0], pts[k + 1][0], f - k), lerp(pts[k][1], pts[k + 1][1], f - k)]);
  return `M${out.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L')}`;
};
const fmt3 = (v: number) => v.toFixed(3);

// ── the grid ───────────────────────────────────────────────────────────────
const GX = (i: number) => 250 + i * 128;
const GY = (j: number) => 188 + j * 50;

// the lane drawn small in the corner while the chart is up
const THUMB = { k: 0.3, x: 890, y: 30 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── lane phases ──
  const laneIn = win(T, 0, 0.7);
  const toThumb = win(T, t.l3 + 0.1, 1.1, ease.move);
  const laneGone = win(T, t.l6 - 0.2, 0.5);
  const laneBack = win(T, t.l8 + 0.1, 1.0, ease.move);
  const laneO = T < t.l6 + 0.5 ? laneIn * (1 - laneGone) : laneBack;
  const thumbK = T < t.l8 ? lerp(1, THUMB.k, toThumb) : 1;
  const thumbX = T < t.l8 ? lerp(0, THUMB.x - LANE_X0 * THUMB.k, toThumb) : 0;
  const thumbY = T < t.l8 ? lerp(0, THUMB.y + 40 - (BLOCK_Y - 40) * THUMB.k, toThumb) : 0;
  const isLoop = T > t.l2 && T < t.l8;
  const loopU = win(T, t.l2 - 0.05, 1.0, ease.move);
  // α grows the skip path, β shrinks the blocks: DeepNorm in line 0, DeepLoop (stronger) in line 8
  const alphaU = T < t.l8 ? win(T, t.resUp - 0.1, 0.9, ease.move) : 1 + win(T, voice.on(8, 'moved') - 0.1, 1.0, ease.move);
  const betaU = T < t.l8 ? win(T, t.updDown - 0.1, 0.9, ease.move) : 1 + win(T, voice.on(8, 'moved') - 0.1, 1.0, ease.move);
  const laneW = 7 + 6 * alphaU;
  const bScale = 1 - 0.2 * betaU;
  const blockColor = (i: number) => (T >= t.l8 ? BLOCKS[i % 3] : mix(STD_HUES[i], BLOCKS[i % 3], loopU * (isLoop ? 1 : 0)));

  // the signal runs the lane
  const sigU = ((T * 0.22) % 1 + 1) % 1;
  const sigX = lerp(LANE_X0 + 20, LANE_X1 - 10, sigU);

  // line 0 labels
  const dnLbl = span(T, t.deepnorm - 0.1, t.l1 + 0.8, 0.5, 0.4);
  const skipLbl = span(T, t.resUp - 0.1, t.l1 + 0.8, 0.5, 0.4);
  const updLbl = span(T, t.updDown - 0.1, t.l1 + 0.8, 0.5, 0.4);
  const ruleO = span(T, t.fourth - 0.1, t.l2, 0.5, 0.4);
  const plnLbl = span(T, t.postln - 0.1, t.deepnorm - 0.1, 0.5, 0.4);

  // line 1: one shock per layer, zig-zag under the ceiling
  const meterO = Math.min(win(T, 0.3, 0.6), 1 - win(T, t.l3, 0.5));
  const shock1 = (i: number) => win(T, t.perturbs - 0.05 + i * 0.36, 0.35, ease.move);
  const ceilO = Math.min(win(T, t.perturbs - 0.1, 0.5), 1 - win(T, t.l3, 0.5));
  const boundLbl = span(T, t.depthMany - 0.1, t.l3, 0.5, 0.4);
  const oneEach = span(T, t.perturbs - 0.1, t.l2, 0.5, 0.4);
  const untiedOut = win(T, t.l2 - 0.1, 0.5);
  // line 2: the same shock at every visit; aligned, they stack past the ceiling
  const shock2 = (i: number) => win(T, t.sameShock - 0.05 + i * 0.3, 0.3, ease.move);
  const alignU = win(T, t.align - 0.1, 1.2, ease.move);
  const sameLbl = span(T, t.sameShock - 0.1, t.l3, 0.5, 0.4);
  const alignLbl = span(T, t.align - 0.1, t.l3, 0.5, 0.4);
  const returnArc = Math.min(win(T, t.l2 + 0.2, 0.9, ease.draw), 1 - win(T, t.l8, 0.3));

  // lines 3–5: chart
  const chartO = Math.min(win(T, t.measure - 0.1, 0.6), 1 - win(T, t.l6 - 0.1, 0.5));
  const xTicks = win(T, t.grows - 0.1, 0.8);
  const redP = win(T, t.fourthS - 0.1, 3.0, ease.draw);
  const redEnd = win(T, t.eight - 0.1, 0.5);
  const ratioO = span(T, t.doubling - 0.1, t.l5, 0.5, 0.4);
  const tealP = win(T, t.anchor - 0.1, 2.6, ease.draw);
  const tealLbl = win(T, t.flat - 0.1, 0.5);
  const toyTag = span(T, t.l3 + 0.6, t.l6 - 0.1, 0.5, 0.4);
  const proofO = span(T, t.flat + 0.4, t.l6 - 0.1, 0.5, 0.4);
  const thumbShock = (a: number) => (i: number) => win(T, a + i * 0.12, 0.25);
  const thumbShockA = thumbShock(t.l3 + 0.3);
  const thumbShockB = thumbShock(t.l5);
  // line 4: the rules
  const oldRow = span(T, t.exponent - 0.1, t.l5 + 1.0, 0.5, 0.4);
  const newRow = span(T, t.half - 0.1, t.l6 - 0.1, 0.6, 0.4);
  const nRow = span(T, t.physical - 0.1, t.l6 - 0.1, 0.5, 0.4);
  const nUnr = span(T, t.unrolled - 0.1, t.l6 - 0.1, 0.5, 0.4);

  // lines 6–7: the grid
  const gridO = Math.min(win(T, t.l6 + 0.3, 0.6), 1 - win(T, t.l8 - 0.2, 0.5));
  const fillP = win(T, t.sweeping - 0.1, 3.2, ease.linear);
  const failBr = win(T, t.atLeast - 0.1, 0.8, ease.draw) * (1 - win(T, t.l7 + 0.8, 0.5));
  const okBr = win(T, t.everySeed - 0.1, 0.8, ease.draw) * (1 - win(T, t.l7 + 0.8, 0.5));
  const lossP = win(T, t.creeps - 0.1, 1.4, ease.linear);
  const theoryO = win(T, t.theory - 0.1, 0.5);
  const smallestO = win(T, t.smallest - 0.2, 0.5);

  // line 8
  const pBig = win(T, t.oneExp - 0.1, 0.6, ease.pop);
  const ruleNew = win(T, voice.on(8, 'square root') - 0.1, 0.6);
  const nBlocks = win(T, t.unrolledB - 0.1, 0.6);
  const chip = win(T, t.branch - 0.1, 0.8, ease.move);

  // ── the lane, drawn in its own group so it can shrink into the corner ──
  const lane = (
    <g opacity={laneO} transform={thumbK !== 1 || thumbX !== 0 ? `translate(${thumbX},${thumbY}) scale(${thumbK})` : undefined}>
      {/* the skip path */}
      <line x1={LANE_X0} y1={LANE_Y} x2={LANE_X1} y2={LANE_Y} stroke={SIGNAL} strokeWidth={laneW} strokeLinecap="round" opacity={0.35} />
      <line x1={LANE_X0} y1={LANE_Y} x2={LANE_X1} y2={LANE_Y} stroke={SIGNAL} strokeWidth={2.5} strokeDasharray="14 12" strokeDashoffset={-T * 40} opacity={0.9} />
      <path d={`M${LANE_X1 - 14},${LANE_Y - 14} L${LANE_X1 + 6},${LANE_Y} L${LANE_X1 - 14},${LANE_Y + 14}`} fill="none" stroke={SIGNAL} strokeWidth={4} strokeLinecap="round" />
      {/* the return path of the loop */}
      {returnArc > 0 && (
        <path
          d={`M${LANE_X1 - 30},${LANE_Y + 8} C${LANE_X1 + 40},${LANE_Y + 150} ${LANE_X0 - 40},${LANE_Y + 150} ${LANE_X0 + 30},${LANE_Y + 8}`}
          fill="none"
          stroke={SIGNAL}
          strokeWidth={3}
          opacity={0.85}
          {...(returnArc < 1 ? { pathLength: 1, strokeDasharray: `${returnArc} 1` } : { strokeDasharray: '10 9', strokeDashoffset: -T * 20 })}
        />
      )}
      {Array.from({ length: NB }, (_, i) => {
        const x = blockX(i);
        const c = blockColor(i);
        const sh = isLoop ? shock2(i) : shock1(i);
        const shockOn = (T > t.perturbs - 0.1 && T < t.l3 + 0.6) || (T > t.l3 && T < t.l6);
        const thumbSh = T > t.l3 + 0.2 && T < t.l6 ? Math.max(thumbShockA(i) * (1 - win(T, t.l4, 0.4)), thumbShockB(i) * (1 - win(T, t.l6 - 0.3, 0.3))) : 0;
        const shockU = T < t.l3 ? sh : thumbSh;
        return (
          <g key={i}>
            <path d={`M${x - 70},${LANE_Y} C${x - 70},${BLOCK_Y + 20} ${x - 66},${BLOCK_Y} ${x - BW / 2},${BLOCK_Y}`} fill="none" stroke={SOFT} strokeWidth={2.5} opacity={0.75} />
            <path d={`M${x + BW / 2},${BLOCK_Y} C${x + 66},${BLOCK_Y} ${x + 70},${BLOCK_Y + 20} ${x + 70},${LANE_Y - 9}`} fill="none" stroke={SOFT} strokeWidth={2.5} opacity={0.75} />
            <circle cx={x + 70} cy={LANE_Y} r={9} fill="#0b1220" stroke={SOFT} strokeWidth={2.5} />
            <path d={`M${x + 64},${LANE_Y} h12 M${x + 70},${LANE_Y - 6} v12`} stroke={SOFT} strokeWidth={2.5} />
            <Slab id={UID} x={x} y={BLOCK_Y} w={BW * bScale} h={BH * bScale} color={c} />
            {shockOn && shockU > 0 && (
              <g>
                <circle cx={x + 18} cy={lerp(BLOCK_Y - 90, BLOCK_Y - 6, Math.min(1, shockU * 1.2))} r={9} fill={RED} stroke="#fff1f2" strokeWidth={2} opacity={1 - win(T, (T < t.l2 ? t.l2 : t.l3) - 0.1, 0.3)} />
                {shockU >= 1 && <circle cx={x + 18} cy={BLOCK_Y - 6} r={16} fill="none" stroke={RED} strokeWidth={2} opacity={0.6} />}
              </g>
            )}
          </g>
        );
      })}
      {/* the norm chip (line 8) */}
      {chip > 0 && (
        <g transform={`translate(${lerp(0, 0, chip)},${lerp(-80, 0, chip)})`} opacity={clamp01(chip * 2)}>
          <rect x={blockX(2) - 70 - 34} y={LANE_Y - 70 - 16} width={68} height={32} rx={8} fill="#f8fafc" stroke={WARM} strokeWidth={2.5} />
          <Txt x={blockX(2) - 70} y={LANE_Y - 70} size={22} color="#0b1220" halo={false} weight={700}>norm</Txt>
        </g>
      )}
      <Signal id={UID} x={sigX} y={LANE_Y} r={9} opacity={T < t.l3 + 0.2 || T > t.l8 ? 1 : 0} />
    </g>
  );

  // the meter at the lane's end: shocks as short arrows, stacked tail to head
  const meterPts = (aligned: number, count: (i: number) => number): { p: Pt; q: Pt; u: number }[] => {
    const out: { p: Pt; q: Pt; u: number }[] = [];
    let cur: Pt = [METER.x, METER.base];
    for (let i = 0; i < NB; i++) {
      const u = count(i);
      if (u <= 0) break;
      const a = lerp(UNTIED_ANG[i], 0, aligned);
      const q: Pt = [cur[0] + Math.sin(a) * SHOCK_LEN * u, cur[1] - Math.cos(a) * SHOCK_LEN * u];
      out.push({ p: cur, q, u });
      cur = q;
    }
    return out;
  };
  const meterArrows = T < t.l2 ? meterPts(0, shock1) : meterPts(alignU, shock2);
  const meterTop = meterArrows.length ? meterArrows[meterArrows.length - 1].q[1] : METER.base;
  const over = meterTop < METER.ceil;

  return (
    <g>
      <CastDefs id={UID} />
      <Backdrop id={UID} T={T} />

      {lane}

      {/* line 0 */}
      <Txt x={560} y={80} size={30} color={SOFT} opacity={plnLbl}>post-layer-norm: rescale after each layer</Txt>
      <Txt x={560} y={80} size={34} weight={700} opacity={dnLbl * (1 - ruleO)}>Deep Norm</Txt>
      <RuleText x={560} y={74} exp="¼" size={44} color={RED} opacity={ruleO} />
      <Txt x={560} y={120} size={24} color={SOFT} opacity={ruleO}>N = depth</Txt>
      <Txt x={LANE_X0 + 20} y={LANE_Y + 44} size={28} color={SIGNAL} anchor="start" opacity={skipLbl}>skip × α (up)</Txt>
      <Txt x={blockX(0) + 40} y={BLOCK_Y - 84} size={28} color={TEXT} opacity={updLbl}>update × β (down)</Txt>

      {/* lines 1–2: the meter */}
      {meterO > 0 && (
        <g opacity={meterO}>
          <line x1={METER.x - 50} y1={METER.base} x2={METER.x + 50} y2={METER.base} stroke={SOFT} strokeWidth={3} />
          <Txt x={METER.x} y={METER.base + 34} size={24} color={SOFT}>output shift</Txt>
          <g opacity={ceilO}>
            <line x1={METER.x - 70} y1={METER.ceil} x2={METER.x + 70} y2={METER.ceil} stroke={GOOD} strokeWidth={3} strokeDasharray="10 7" />
            <Txt x={METER.x - 78} y={METER.ceil - 4} size={26} color={GOOD} anchor="end" opacity={boundLbl}>bounded</Txt>
          </g>
          {over && <Glow x={METER.x} y={meterTop} r={70} color={RED} opacity={alignU} />}
          {meterArrows.map((m, i) => (
            <Arrow key={i} x1={m.p[0]} y1={m.p[1]} x2={m.q[0]} y2={m.q[1]} color={RED} width={5} head={14} opacity={T < t.l2 ? 1 - untiedOut : 1} />
          ))}
        </g>
      )}
      <Txt x={blockX(2) + 75} y={LANE_Y + 70} size={30} opacity={oneEach * (1 - untiedOut)}>one layer → one shock</Txt>
      <Txt x={560} y={92} size={34} opacity={sameLbl}>same shock, every visit</Txt>
      <Txt x={560} y={142} size={34} color={RED} opacity={alignLbl}>if they align, it adds up</Txt>

      {/* lines 3–5: the chart */}
      {chartO > 0 && (
        <g opacity={chartO}>
          <line x1={CX(1) - 30} y1={CY(0)} x2={CX(8) + 30} y2={CY(0)} stroke={SOFT} strokeWidth={2.5} />
          <line x1={CX(1) - 30} y1={CY(0)} x2={CX(1) - 30} y2={CY(0.15)} stroke={SOFT} strokeWidth={2.5} />
          {[0.05, 0.1, 0.15].map((v) => (
            <line key={v} x1={CX(1) - 30} y1={CY(v)} x2={CX(8) + 30} y2={CY(v)} stroke="#334155" strokeWidth={1} strokeDasharray="4 6" />
          ))}
          <Txt x={CX(1) - 42} y={CY(0.15)} size={20} color={SOFT} anchor="end">0.15</Txt>
          <Txt x={CX(1) - 42} y={CY(0)} size={20} color={SOFT} anchor="end">0</Txt>
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} x1={CX(i + 1)} y1={CY(0)} x2={CX(i + 1)} y2={CY(0) + 10} stroke={SOFT} strokeWidth={2} opacity={clamp01(xTicks * 8 - i)} />
          ))}
          <Txt x={CX(1)} y={CY(0) + 30} size={24} color={SOFT} opacity={xTicks}>1</Txt>
          <Txt x={CX(8)} y={CY(0) + 30} size={24} color={SOFT} opacity={xTicks}>8</Txt>
          <Txt x={CX(4.5)} y={CY(0) + 62} size={26} opacity={xTicks}>loop count</Txt>
          <Txt x={CX(1) - 14} y={CY(0.15) - 22} size={26} anchor="start">output shift</Txt>
          {/* red: fourth root */}
          {redP > 0 && <path d={partial(RED_PTS, redP)} fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
          {RED_PTS.map((p, i) => (redP > 0 && redP * 7 >= i - 0.001 ? <circle key={i} cx={p[0]} cy={p[1]} r={6} fill={RED} /> : null))}
          <Txt x={RED_PTS[0][0]} y={RED_PTS[0][1] - 30} size={26} color={RED} opacity={win(T, t.fourthS, 0.4)}>{fmt3(TOY.quarter[0])}</Txt>
          <Txt x={RED_PTS[7][0] + 18} y={RED_PTS[7][1]} size={30} color={RED} anchor="start" weight={700} opacity={redEnd}>
            {fmt3(TOY.quarter[7])}
          </Txt>
          <Txt x={CX(4)} y={CY(0.13) - 10} size={28} color={RED} opacity={win(T, t.fourthS + 0.4, 0.5)}>fourth root</Txt>
          {/* teal: square root */}
          {tealP > 0 && <path d={partial(TEAL_PTS, tealP)} fill="none" stroke={RULE} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
          {TEAL_PTS.map((p, i) => (tealP > 0 && tealP * 7 >= i - 0.001 ? <circle key={`t${i}`} cx={p[0]} cy={p[1]} r={6} fill={RULE} /> : null))}
          <Txt x={TEAL_PTS[7][0]} y={TEAL_PTS[7][1] - 30} size={30} color={RULE} weight={700} opacity={tealLbl}>
            ≈ 0.025
          </Txt>
          <Txt x={CX(4)} y={CY(0.026) + 32} size={28} color={RULE} opacity={win(T, t.anchor + 0.3, 0.5)}>square root</Txt>
        </g>
      )}
      <Txt x={1040} y={142} size={24} color={SOFT} opacity={toyTag}>toy network, computed</Txt>
      <Txt x={1040} y={250} size={34} color={RED} weight={700} opacity={ratioO}>0.136 ÷ 0.076 ≈ 1.8</Txt>
      <Txt x={1040} y={250} size={26} color={RULE} opacity={proofO}>proof: the bound stays O(1)</Txt>
      <Txt x={1040} y={282} size={22} color={SOFT} opacity={proofO}>at a fixed block count</Txt>
      <RuleText x={1040} y={330} exp="¼" size={30} color={RED} opacity={oldRow} />
      <RuleText x={1040} y={388} exp="½" size={30} color={RULE} opacity={newRow} />
      <Txt x={1040} y={446} size={28} opacity={nUnr}>
        N = blocks × loops
      </Txt>
      <Txt x={1040} y={486} size={30} color={WARM} weight={700} opacity={nRow}>
        = 4 × 8 = 32
      </Txt>

      {/* lines 6–7: the sweep */}
      {gridO > 0 && (
        <g opacity={gridO}>
          <Txt x={GX(0) - 70} y={140} size={24} color={SOFT} anchor="end">p</Txt>
          {SWEEP.map((c, i) => (
            <g key={c.p}>
              <Txt x={GX(i)} y={140} size={26} weight={700} color={i === 4 && theoryO > 0 ? RULE : TEXT}>{c.p}</Txt>
              {Array.from({ length: 5 }, (_, j) => {
                const u = stag(fillP, i * 5 + j, 35, 3);
                const ok = j < c.ok;
                return (
                  <g key={j}>
                    <circle cx={GX(i)} cy={GY(j)} r={18} fill="none" stroke="#475569" strokeWidth={2} opacity={1 - u} />
                    {u > 0 && ok && <circle cx={GX(i)} cy={GY(j)} r={16 * u} fill={GOOD} />}
                    {u > 0 && !ok && <Cross x={GX(i)} y={GY(j)} r={12} p={u} color={RED} width={5} />}
                  </g>
                );
              })}
            </g>
          ))}
          <BraceH x1={GX(0) - 30} x2={GX(3) + 30} y={110} down={false} p={failBr} color={RED} />
          <Txt x={(GX(0) + GX(3)) / 2} y={74} size={28} color={RED} opacity={failBr}>at least 3 of 5 stuck</Txt>
          <BraceH x1={GX(5) - 30} x2={GX(6) + 30} y={110} down={false} p={okBr} color={GOOD} />
          <Txt x={(GX(5) + GX(6)) / 2} y={74} size={28} color={GOOD} opacity={okBr}>5 of 5 train</Txt>
          <Txt x={1190} y={196} size={22} color={SOFT} anchor="middle" opacity={win(T, t.sweeping - 0.1, 0.5)}>reported:</Txt>
          <Txt x={1190} y={226} size={22} color={SOFT} anchor="middle" opacity={win(T, t.sweeping - 0.1, 0.5)}>3 loops,</Txt>
          <Txt x={1190} y={256} size={22} color={SOFT} anchor="middle" opacity={win(T, t.sweeping - 0.1, 0.5)}>GPT-2 small</Txt>
          <g opacity={win(T, t.sweeping + 0.4, 0.5) * (1 - win(T, t.l7 + 0.8, 0.5))}>
            <circle cx={1160} cy={330} r={11} fill={GOOD} />
            <Txt x={1180} y={330} size={22} anchor="start" color={GOOD}>trained</Txt>
            <Cross x={1160} y={372} r={9} color={RED} width={4} />
            <Txt x={1180} y={372} size={22} anchor="start" color={RED}>stuck</Txt>
          </g>
          {/* line 7: loss creeping up, runs that trained, step 2000 */}
          {LOSS.map((l, k) => {
            const u = stag(lossP, k, 4, 1.5);
            const y = 482 - (l.v - 3.7) * 300;
            const prev = k > 0 ? LOSS[k - 1] : null;
            return (
              <g key={l.col} opacity={u}>
                {prev && <line x1={GX(prev.col)} y1={482 - (prev.v - 3.7) * 300} x2={GX(l.col)} y2={y} stroke={WARM} strokeWidth={3} opacity={0.7} />}
                <circle cx={GX(l.col)} cy={y} r={6} fill={WARM} />
                <Txt x={GX(l.col)} y={y - 24} size={26} color={WARM} weight={700}>{l.v.toFixed(2)}</Txt>
              </g>
            );
          })}
          <Txt x={GX(6) + 36} y={452} size={24} color={WARM} anchor="start" opacity={win(T, t.creeps - 0.1, 0.5)}>loss, nats</Txt>
          {theoryO > 0 && <rect x={GX(4) - 40} y={118} width={80} height={GY(4) - 118 + 32} rx={16} fill="none" stroke={RULE} strokeWidth={3.5} opacity={theoryO} />}
          <Txt x={GX(1) + 20} y={446} size={26} color={RULE} opacity={smallestO}>theory: ½ = smallest</Txt>
          <Txt x={GX(1) + 20} y={478} size={26} color={RULE} opacity={smallestO}>bounded exponent</Txt>
        </g>
      )}

      {/* line 8 */}
      <Txt x={640} y={92} size={64} weight={800} color={WARM} opacity={pBig}>
        p: ¼ → ½
      </Txt>
      <RuleText x={640} y={444} exp="½" size={40} color={RULE} opacity={ruleNew} />
      <Txt x={640} y={496} size={30} opacity={nBlocks}>
        N = blocks × loops
      </Txt>
      <Txt x={LANE_X0 + 20} y={LANE_Y + 44} size={28} color={SIGNAL} anchor="start" opacity={win(T, voice.on(8, 'moved'), 0.5) * laneBack}>
        skip × α
      </Txt>
    </g>
  );

}
export const vizScene = () => scene;

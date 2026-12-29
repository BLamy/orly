// The Loop That Went Deep, chapter 1: a twelve-layer tower folds into three reused blocks, unrolls, computes, and cracks.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BLOCKS,
  BLOCK_NAMES,
  Backdrop,
  BraceH,
  BraceV,
  CastDefs,
  DIM,
  GOOD,
  Glow,
  RED,
  RISE,
  SIGNAL,
  SOFT,
  Signal,
  Slab,
  TEXT,
  Txt,
  WARM,
  clamp01,
  lerp,
  loopArcPath,
  loopPoint,
  mix,
  mono,
  smooth,
  span,
  stag,
  win,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const UID = 'arxiv-deeploop-1';
const D = voice.duration;

// ── the toy: a tiny weight-tied block h ← h + ½·tanh(W h), six numbers, applied eight times (seeded) ─────────
function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TOY: Pt[] = (() => {
  const Dm = 6;
  const rand = mulberry(11);
  const W = Array.from({ length: Dm }, () => Array.from({ length: Dm }, () => (rand() * 2 - 1) * 0.9));
  let h = Array.from({ length: Dm }, () => rand() * 2 - 1);
  const out: Pt[] = [[h[0], h[1]]];
  for (let r = 0; r < 8; r++) {
    const f = W.map((row) => Math.tanh(row.reduce((a, w, j) => a + w * h[j], 0)));
    h = h.map((x, i) => x + 0.5 * f[i]);
    out.push([h[0], h[1]]);
  }
  return out;
})();
const PLANE = { x0: 470, x1: 850, y0: 128, y1: 500, dx0: -1.15, dx1: 1.1, dy0: -2.3, dy1: -0.1 };
const px = (v: number) => lerp(PLANE.x0, PLANE.x1, (v - PLANE.dx0) / (PLANE.dx1 - PLANE.dx0));
const py = (v: number) => lerp(PLANE.y1, PLANE.y0, (v - PLANE.dy0) / (PLANE.dy1 - PLANE.dy0));
const TOY_PTS: Pt[] = TOY.map(([a, b]) => [px(a), py(b)]);
const TOY_C = '#a78bfa';

// ── times, all from the recording ──────────────────────────────────────────
const t = {
  token: voice.on(0, 'Token'),
  flow: voice.on(0, 'flow up'),
  resid: voice.on(0, 'residual stream'),
  l1: voice.at(1),
  weights: voice.on(1, 'its own set'),
  twelveBlocks: voice.on(1, 'twelve blocks'),
  memory: voice.on(1, 'paid for'),
  compact: voice.on(2, 'compact'),
  run: voice.on(2, 'run the signal'),
  three: voice.on(3, 'Three'),
  visited: voice.on(3, 'visited'),
  deep: voice.on(3, 'twelve layers deep'),
  quarter: voice.on(3, 'a quarter'),
  unroll: voice.on(4, 'Unroll'),
  colors: voice.on(4, 'same colors'),
  sameW: voice.on(4, 'The same weights'),
  l5: voice.at(5),
  here: voice.on(5, 'Here is'),
  tiny: voice.on(5, 'tiny'),
  applied: voice.on(5, 'applied'),
  hidden: voice.on(5, 'hidden state'),
  l6: voice.at(6),
  unrolled: voice.on(6, 'unrolled depth'),
  calls: voice.on(6, 'N'),
  physical: voice.on(6, 'physical blocks'),
  loops: voice.on(6, 'number of loops'),
  l7: voice.at(7),
  revisit: voice.on(7, 'revisiting'),
  breaks: voice.on(7, 'breaks'),
  grads: voice.on(7, 'Gradients'),
  standard: voice.on(7, 'standard stack'),
  l8: voice.at(8),
  whatBreaks: voice.on(8, 'what breaks'),
  fix: voice.on(8, 'one line fix'),
};
const VISIT_T = (k: number) => t.applied + k * 0.62; // visit k+1 of 8
const LAP1 = 1.45; // seconds a lap while the stack idles
const LAPC = 0.85; // seconds a lap while the four visits are counted

// ── geometry ───────────────────────────────────────────────────────────────
type Box = { x: number; y: number; w: number; h: number; c: string; o: number };
const hsl2hex = (h: number, s: number, l: number) => {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};
const HUES = Array.from({ length: 12 }, (_, i) => hsl2hex((350 + i * 27) % 360, 0.72, 0.6));
const LAYER_H = 26;
const LAYER_STEP = 34;
const layerY = (i: number) => 487 - i * LAYER_STEP;
const towerX = (T: number) => lerp(640, 600, win(T, t.l1, 1.0, ease.move));

const SX = 600;
const SY = [430, 330, 230];
const SW = 280;
const SH = 78;
const LOOP_TOP = 165;
const LOOP_BOT = 500;
const LOOP_OUT = 230;

const ROW_Y = 290;
const rowX = (j: number) => 640 + (j - 5.5) * 92;
const ROW_W = 78;
const ROW_H = 140;

const TOYBOX = { x: 260, y: 300, w: 150, h: 104 };

const BX = 560;
const BY = [330, 234, 138];
const BW = 340;
const BH = 80;
const B_TOP = 76;
const B_BOT = 398;
const B_OUT = 270;

const GAUGE_X = 190;
const COL_X = 1010;
const cellY = (i: number) => 487 - i * LAYER_STEP;

// ── each of the twelve copies goes through the same chain of shapes ────────────
type Step = { at: number; dur: number; to: (j: number) => Box; e?: (u: number) => number; lag?: (j: number) => number };
const stackBox = (j: number): Box => ({ x: SX, y: SY[j % 3], w: SW, h: SH, c: BLOCKS[j % 3], o: j < 3 ? 1 : 0 });
const rowBox = (j: number): Box => ({ x: rowX(j), y: ROW_Y, w: ROW_W, h: ROW_H, c: BLOCKS[j % 3], o: 1 });
const toyBox = (j: number): Box => ({ ...TOYBOX, c: TOY_C, o: j === 0 ? 1 : 0 });
const bigBox = (j: number): Box => ({ x: BX, y: BY[j % 3], w: BW, h: BH, c: BLOCKS[j % 3], o: j < 3 ? 1 : 0 });
const STEPS: Step[] = [
  { at: t.compact, dur: 1.25, to: stackBox, e: ease.move, lag: (j) => (3 - Math.floor(j / 3)) * 0.1 },
  { at: t.unroll + 0.05, dur: 1.4, to: rowBox, e: ease.move, lag: (j) => Math.floor(j / 3) * 0.12 },
  { at: t.l5 + 0.1, dur: 1.2, to: toyBox, e: ease.move, lag: (j) => (11 - j) * 0.03 },
  { at: t.l6 + 0.2, dur: 1.3, to: rowBox, e: ease.move, lag: (j) => j * 0.03 },
  { at: t.l7 + 0.5, dur: 1.3, to: stackBox, e: ease.move, lag: (j) => (3 - Math.floor(j / 3)) * 0.12 },
  { at: t.l8 - 0.6, dur: 1.4, to: bigBox, e: ease.move },
];
function copyBox(j: number, T: number): Box {
  const grow = win(T, 0.05 + j * 0.11, 0.55);
  let b: Box = { x: towerX(T), y: layerY(j), w: 300, h: LAYER_H, c: HUES[j], o: grow };
  for (const s of STEPS) {
    const u = win(T, s.at + (s.lag ? s.lag(j) : 0), s.dur, s.e);
    if (u <= 0) break;
    const to = s.to(j);
    b = {
      x: lerp(b.x, to.x, u),
      y: lerp(b.y, to.y, u),
      w: lerp(b.w, to.w, u),
      h: lerp(b.h, to.h, u),
      c: mix(b.c, to.c, u),
      // copies that merge into another fade only near the end; copies that come out of one show at once
      o: to.o < b.o ? lerp(b.o, to.o, smooth((u - 0.55) / 0.45)) : lerp(b.o, to.o, smooth(u / 0.2)),
    };
  }
  return b;
}

// ── the signal's path, phase by phase ─────────────────────────────────────────
function lapQ(T: number): number {
  // continuous laps: idle until the count, four quick counted laps, idle again
  const a = t.run;
  const c0 = t.visited;
  if (T < c0) return (T - a) / LAP1;
  const q0 = (c0 - a) / LAP1;
  if (T < c0 + 4 * LAPC) return q0 + (T - c0) / LAPC;
  return q0 + 4 + (T - c0 - 4 * LAPC) / LAP1;
}
// the counted laps start on a whole lap: shift the idle laps so q0 is an integer
const Q_SHIFT = (() => {
  const q0 = (t.visited - t.run) / LAP1;
  return Math.ceil(q0) - q0;
})();
function signalAt(T: number): { p: Pt; o: number; r: number } | null {
  if (T >= t.token - 0.1 && T < t.weights + 0.6) {
    const u = win(T, t.flow, 4.6, ease.linear);
    const o = Math.min(win(T, t.token - 0.1, 0.4), 1 - win(T, t.weights, 0.5));
    return { p: [towerX(T), lerp(530, 92, u)], o, r: 10 };
  }
  if (T >= t.run - 0.4 && T < t.unroll + 0.4) {
    const q = Math.max(0, lapQ(T) + Q_SHIFT);
    const o = Math.min(win(T, t.run - 0.4, 0.4), 1 - win(T, t.unroll, 0.35));
    return { p: loopPoint(q, SX, LOOP_TOP, LOOP_BOT, LOOP_OUT), o, r: 10 };
  }
  const rowRun = (a: number, b: number) => {
    const u = (((T - a) / 3.2) % 1 + 1) % 1;
    const o = Math.min(win(T, a, 0.4), 1 - win(T, b, 0.35));
    return { p: [lerp(rowX(0) - 70, rowX(11) + 70, u), ROW_Y] as Pt, o, r: 9 };
  };
  if (T >= t.unroll + 1.5 && T < t.l5 + 0.4) return rowRun(t.unroll + 1.5, t.l5);
  if (T >= t.l6 + 1.6 && T < t.l7 + 0.4) return rowRun(t.l6 + 1.6, t.l7);
  if (T >= t.revisit - 0.3 && T < t.l8 - 0.6) {
    const q = Math.max(0, (T - t.revisit) / 0.5);
    const o = Math.min(win(T, t.revisit - 0.3, 0.3), 1 - win(T, t.l8 - 1, 0.35));
    return { p: loopPoint(q, SX, LOOP_TOP, LOOP_BOT, LOOP_OUT), o, r: 10 };
  }
  if (T >= t.l8 + 0.6) {
    const q = (T - t.l8 - 0.6) / 2.2;
    return { p: loopPoint(q, BX, B_TOP, B_BOT, B_OUT), o: win(T, t.l8 + 0.6, 0.5), r: 12 };
  }
  return null;
}

// the four counted laps: when the dot passes block b on lap k
const passT = (k: number, b: number) => t.visited + (k + (RISE * (LOOP_BOT - SY[b])) / (LOOP_BOT - LOOP_TOP)) * LAPC;
// the revisits of line 7: lap k passes block b
const revisitT = (k: number, b: number) => t.revisit + (k + (RISE * (LOOP_BOT - SY[b])) / (LOOP_BOT - LOOP_TOP)) * 0.5;

// the crack through the final loop
const CRACK: Pt[] = [
  [418, 70],
  [470, 128],
  [452, 170],
  [532, 214],
  [508, 262],
  [598, 300],
  [578, 352],
  [664, 396],
  [700, 440],
];
const CRACK_D = `M${CRACK.map((p) => p.join(',')).join(' L')}`;
const SPARK: Pt = [532, 214];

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
  const sig = signalAt(T);
  const boxes = Array.from({ length: 12 }, (_, j) => copyBox(j, T));
  const tx = towerX(T);

  // brightness of a block the signal is passing
  const litOf = (b: Box) => {
    if (!sig || sig.o < 0.05) return 0;
    const dx = Math.abs(sig.p[0] - b.x) / (b.w / 2 + 6);
    const dy = Math.abs(sig.p[1] - b.y) / (b.h / 2 + 6);
    return dx < 1 && dy < 1 ? (1 - Math.max(dx * 0.4, dy)) * sig.o : 0;
  };

  // line 0: the residual stream, with one tick per layer passed
  const streamO = Math.min(win(T, t.flow, 0.3), 1 - win(T, t.weights, 0.5));
  const streamTop = sig && T < t.weights + 0.6 ? sig.p[1] : 92;
  const residLbl = span(T, t.resid - 0.1, t.weights - 0.3, 0.5, 0.4);
  const towerLbl = span(T, 0.4, t.compact - 0.1, 0.6, 0.5);
  const tokenLbl = span(T, t.token - 0.1, t.flow + 1.2, 0.4, 0.5);

  // line 1: weights slide out, a brace, memory
  const slabOut = (i: number) => Math.min(win(T, t.weights + i * 0.13, 0.55, ease.move), 1 - win(T, t.compact - 0.2, 0.6, ease.move));
  const braceP = win(T, t.twelveBlocks, 0.8, ease.draw) * (1 - win(T, t.compact - 0.3, 0.5));
  const memFill = win(T, t.memory, 1.0, ease.linear);
  const gaugeO = Math.min(win(T, t.memory - 0.1, 0.4), 1 - win(T, t.unroll - 0.1, 0.4));
  const drain = win(T, t.compact + 0.3, 1.0, ease.move);

  // lines 2–3: the stack
  const stackOn = T > t.compact + 0.9 && T < t.unroll + 0.2;
  const namesO = Math.min(win(T, t.compact + 1.0, 0.5), 1 - win(T, t.unroll - 0.2, 0.3));
  const arcO = Math.min(win(T, t.run - 0.5, 0.6), 1 - win(T, t.unroll, 0.6));
  const arcDraw = win(T, t.run - 0.5, 0.9, ease.draw);
  const countLap = T < t.visited ? 0 : Math.min(4, Math.floor((T - t.visited) / LAPC) + 1);
  const lapLbl = span(T, t.visited - 0.05, t.deep + 0.1, 0.3, 0.3);
  const eqLbl = span(T, t.deep + 0.1, t.unroll - 0.1, 0.4, 0.4);
  const colO = Math.min(win(T, t.visited - 0.1, 0.4), 1 - win(T, t.unroll - 0.1, 0.4));
  const cellsFilled = Array.from({ length: 12 }, (_, n) => win(T, passT(Math.floor(n / 3), n % 3) - 0.05, 0.25));
  const filledCount = cellsFilled.filter((v) => v > 0.5).length;
  const quarterO = Math.min(win(T, t.quarter - 0.1, 0.5, ease.pop), 1 - win(T, t.unroll - 0.1, 0.4));

  // line 4: same colours joined
  const joinP = win(T, t.colors, 1.2, ease.draw);
  const joinO = 1 - win(T, t.l5, 0.4);
  const sameLbl = span(T, t.sameW - 0.1, t.l5 + 0.2, 0.5, 0.4);

  // line 5: the toy plane
  const planeO = Math.min(win(T, t.here - 0.1, 0.6), 1 - win(T, t.l6, 0.5));
  const visitsDone = Array.from({ length: 8 }, (_, k) => win(T, VISIT_T(k), 0.42, ease.move));
  const nDone = visitsDone.filter((v) => v > 0).length;
  let hx = TOY_PTS[0];
  visitsDone.forEach((v, k) => {
    if (v > 0) hx = [lerp(TOY_PTS[k][0], TOY_PTS[k + 1][0], v), lerp(TOY_PTS[k][1], TOY_PTS[k + 1][1], v)];
  });
  const toyPulse = visitsDone.reduce((m, v) => Math.max(m, v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0), 0);
  const toyLbl = span(T, t.tiny - 0.1, t.l6, 0.5, 0.4);
  const hiddenLbl = span(T, t.hidden - 0.1, t.l6, 0.5, 0.4);
  const toyLoopO = Math.min(win(T, t.applied - 0.3, 0.4), 1 - win(T, t.l6, 0.4));

  // line 6: N
  const nBrace = win(T, t.unrolled - 0.1, 0.9, ease.draw) * (1 - win(T, t.l7, 0.4));
  const nLbl = span(T, t.unrolled - 0.1, t.l7, 0.5, 0.4);
  const nLetter = span(T, t.calls - 0.1, t.l7, 0.4, 0.4);
  const kP = win(T, t.physical - 0.1, 0.7, ease.draw) * (1 - win(T, t.l7, 0.4));
  const rP = (g: number) => win(T, t.loops - 0.1 + g * 0.22, 0.5, ease.draw) * (1 - win(T, t.l7, 0.4));
  const formulaO = span(T, voice.after(6, 'loops') - 0.4, t.l7 + 0.4, 0.5, 0.4);
  const kLit = T > t.physical - 0.1 && T < t.l7 ? win(T, t.physical - 0.1, 0.4) : 0;

  // line 7: revisits, the cracked rule, gradients piling up
  const cardO = Math.min(win(T, t.revisit + 0.4, 0.5), 1 - win(T, t.l8 - 0.6, 0.4));
  const crackP = win(T, t.breaks - 0.05, 0.6, ease.draw);
  const cardSplit = win(T, t.breaks + 0.3, 0.8, ease.move);
  const pipsO = Math.min(win(T, t.revisit - 0.2, 0.3), 1 - win(T, t.l8 - 0.6, 0.4));
  const gradO = Math.min(win(T, t.grads - 0.1, 0.3), 1 - win(T, t.l8 - 0.6, 0.4));
  const gradP = win(T, t.grads - 0.1, 1.6, ease.linear);

  // line 8: the cracked loop and the question
  const bigArcO = win(T, t.l8 + 0.2, 0.6);
  const bigCrack = win(T, t.whatBreaks - 0.05, 0.8, ease.draw);
  const sparkO = win(T, t.fix - 0.05, 0.5, ease.pop);
  const q1 = win(T, t.whatBreaks - 0.1, 0.6);
  const q2 = win(T, t.fix - 0.05, 0.6);
  const crackShift = 4 * bigCrack;

  return (
    <g>
      <CastDefs id={UID} />
      <Backdrop id={UID} T={T} />

      {/* line 0–1: the residual stream behind the tower */}
      {streamO > 0 && (
        <g opacity={streamO}>
          <line x1={tx} y1={530} x2={tx} y2={streamTop} stroke={SIGNAL} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
        </g>
      )}

      {/* line 1: each layer's own weights */}
      {Array.from({ length: 12 }, (_, i) => {
        const u = slabOut(i);
        if (u <= 0) return null;
        return <Slab key={`w${i}`} id={UID} x={lerp(tx, 830, u)} y={layerY(i)} w={84} h={LAYER_H} color={HUES[i]} opacity={clamp01(u * 3)} dots={false} />;
      })}
      <BraceV x={892} y1={layerY(11) - 14} y2={layerY(0) + 14} p={braceP} color={SOFT} />
      <Txt x={930} y={270} size={88} color={WARM} anchor="start" weight={700} opacity={braceP}>12</Txt>
      <Txt x={930} y={334} size={30} color={TEXT} anchor="start" opacity={braceP}>sets of weights</Txt>
      <Txt x={830} y={86} size={28} color={SOFT} opacity={span(T, t.weights + 0.3, t.compact - 0.2, 0.5, 0.4)}>weights</Txt>

      {/* the copies: tower layers, then the stack, the row, the toy block, the row, the stack */}
      {boxes.map((b, j) => {
        if (b.o <= 0.01) return null;
        const isToy = T > t.l5 + 0.5 && T < t.l6 + 0.6;
        return <Slab key={j} id={UID} x={b.x} y={b.y} w={b.w} h={b.h} color={b.c} opacity={b.o} lit={isToy ? (j === 0 ? toyPulse : 0) : litOf(b)} />;
      })}

      {/* line 0: the ticks, one per layer the signal has passed */}
      {streamO > 0 &&
        Array.from({ length: 12 }, (_, i) => {
          if (!sig || streamTop > layerY(i)) return null;
          const k = clamp01((layerY(i) - streamTop) / 30);
          return (
            <g key={`tk${i}`} opacity={streamO}>
              <line x1={tx} y1={layerY(i)} x2={tx + 26 * k} y2={layerY(i) - 10 * k} stroke="#fff7ed" strokeWidth={3} strokeLinecap="round" />
              <circle cx={tx} cy={layerY(i)} r={3.5} fill="#fff7ed" />
            </g>
          );
        })}
      <Txt x={tx} y={60} size={34} opacity={towerLbl}>
        12 layers
        <tspan fill={SOFT} fontSize={22} fontWeight={500}>
          {'  · an example'}
        </tspan>
      </Txt>
      <Txt x={810} y={300} size={30} color={SIGNAL} anchor="start" opacity={residLbl * (1 - win(T, t.l1, 0.4))}>← residual stream</Txt>
      <Txt x={tx - 26} y={530} size={26} color={SIGNAL} anchor="end" opacity={tokenLbl}>token</Txt>

      {/* line 1–3: the memory gauge */}
      {gaugeO > 0 && (
        <g opacity={gaugeO}>
          <rect x={GAUGE_X - 30} y={cellY(11) - 17} width={60} height={cellY(0) - cellY(11) + 34} rx={10} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray={drain > 0 ? '6 6' : undefined} />
          {Array.from({ length: 12 }, (_, i) => {
            const f = clamp01(memFill * 12 - i);
            if (f <= 0) return null;
            const gone = i >= 3 ? drain : 0;
            const c = i < 3 ? mix(HUES[i], BLOCKS[i], drain) : HUES[i];
            return <rect key={i} x={GAUGE_X - 22} y={cellY(i) - 12 + gone * 60} width={44} height={24} rx={5} fill={c} opacity={f * (1 - gone)} />;
          })}
          <Txt x={GAUGE_X} y={62} size={28} color={TEXT}>memory</Txt>
          <Txt x={GAUGE_X + 46} y={cellY(11)} size={24} color={SOFT} anchor="start" opacity={drain * quarterO}>12</Txt>
          <Txt x={GAUGE_X + 46} y={cellY(2)} size={24} color={TEXT} anchor="start" opacity={drain * quarterO}>3</Txt>
        </g>
      )}
      <Txt x={340} y={300} size={110} color={WARM} weight={700} opacity={quarterO}>¼</Txt>
      <Txt x={340} y={376} size={26} color={SOFT} opacity={quarterO}>3 ÷ 12</Txt>

      {/* lines 2–3: the loop's return path and block names */}
      {arcO > 0 && (
        <path
          d={loopArcPath(SX, LOOP_TOP, LOOP_BOT, LOOP_OUT)}
          fill="none"
          stroke={SIGNAL}
          strokeWidth={3}
          opacity={arcO * 0.9}
          {...(arcDraw < 1 ? { pathLength: 1, strokeDasharray: `${arcDraw} 1` } : { strokeDasharray: '10 9', strokeDashoffset: -T * 14 })}
        />
      )}
      {arcO > 0 && (
        <path d={`M${SX + 12},${LOOP_BOT - 12} L${SX},${LOOP_BOT} L${SX + 12},${LOOP_BOT + 12}`} fill="none" stroke={SIGNAL} strokeWidth={3} opacity={arcO * arcDraw} />
      )}
      {stackOn &&
        BLOCK_NAMES.map((n, b) => (
          <Txt key={n} x={SX} y={SY[b]} size={26} color="#06121a" halo={false} weight={700} opacity={namesO}>
            {n}
          </Txt>
        ))}
      <Txt x={SX} y={112} size={38} opacity={lapLbl}>
        {`loop ${Math.max(1, countLap)} of 4`}
      </Txt>
      <Txt x={SX} y={112} size={36} opacity={eqLbl}>
        3 blocks × 4 loops
      </Txt>

      {/* line 3: the depth column */}
      {colO > 0 && (
        <g opacity={colO}>
          {Array.from({ length: 12 }, (_, n) => {
            const f = cellsFilled[n];
            return (
              <g key={n}>
                <rect x={COL_X - 26} y={cellY(n) - 13} width={52} height={26} rx={5} fill="none" stroke={DIM} strokeWidth={1.5} opacity={0.6 * (1 - f)} />
                {f > 0 && <rect x={COL_X - 26} y={cellY(n) - 13} width={52} height={26} rx={5} fill={BLOCKS[n % 3]} opacity={f} />}
              </g>
            );
          })}
          <Txt x={COL_X} y={62} size={28} opacity={1 - win(T, t.deep - 0.1, 0.3)}>depth</Txt>
          <Txt x={COL_X} y={62} size={28} opacity={win(T, t.deep - 0.1, 0.3)}>layers deep</Txt>
          <Txt x={COL_X + 50} y={300} size={84} anchor="start" weight={700} color={filledCount === 12 ? WARM : TEXT} opacity={filledCount > 0 ? 1 : 0}>
            {filledCount}
          </Txt>
        </g>
      )}

      {/* line 4: same colours joined */}
      {joinO > 0 && joinP > 0 &&
        Array.from({ length: 9 }, (_, k) => {
          const j = k;
          const b = j % 3;
          const x1 = rowX(j);
          const x2 = rowX(j + 3);
          const hgt = 46 + b * 22;
          const y0 = ROW_Y - ROW_H / 2 - 6;
          const u = stag(joinP, k, 9, 3);
          return (
            <path
              key={`j${k}`}
              d={`M${x1},${y0} C${x1},${y0 - hgt} ${x2},${y0 - hgt} ${x2},${y0}`}
              fill="none"
              stroke={BLOCKS[b]}
              strokeWidth={3}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - u}
              opacity={joinO}
            />
          );
        })}
      <Txt x={640} y={ROW_Y + ROW_H / 2 + 56} size={30} color={SOFT} opacity={span(T, t.unroll + 1.5, t.l5, 0.5, 0.4)}>
        unrolled in time →
      </Txt>
      <Txt x={640} y={96} size={36} opacity={sameLbl}>
        same color = same weights
      </Txt>

      {/* line 5: the toy hidden state */}
      {planeO > 0 && (
        <g opacity={planeO}>
          <rect x={PLANE.x0 - 14} y={PLANE.y0 - 14} width={PLANE.x1 - PLANE.x0 + 28} height={PLANE.y1 - PLANE.y0 + 28} rx={18} fill="#0b1220" opacity={0.55} stroke="#2a3550" strokeWidth={1.5} />
          {Array.from({ length: 11 * 11 }, (_, k) => {
            const i = k % 11;
            const j = Math.floor(k / 11);
            return <circle key={k} cx={lerp(PLANE.x0, PLANE.x1, i / 10)} cy={lerp(PLANE.y0, PLANE.y1, j / 10)} r={1.4} fill="#64748b" opacity={0.5} />;
          })}
          {visitsDone.map((v, k) =>
            v > 0 ? (
              <line key={k} x1={TOY_PTS[k][0]} y1={TOY_PTS[k][1]} x2={lerp(TOY_PTS[k][0], TOY_PTS[k + 1][0], v)} y2={lerp(TOY_PTS[k][1], TOY_PTS[k + 1][1], v)} stroke={TOY_C} strokeWidth={3.5} strokeLinecap="round" />
            ) : null,
          )}
          {TOY_PTS.map((p, k) => (k === 0 || visitsDone[k - 1] >= 1 ? <circle key={`p${k}`} cx={p[0]} cy={p[1]} r={5} fill={TOY_C} opacity={0.75} /> : null))}
          <Txt x={TOY_PTS[0][0] + 18} y={TOY_PTS[0][1] - 4} size={30} anchor="start" font={mono} color={SOFT}>h₀</Txt>
          <circle cx={hx[0]} cy={hx[1]} r={20} fill="none" stroke="#fff7ed" strokeWidth={2.5} opacity={nDone > 0 ? 0.9 : 0} />
          <Signal id={UID} x={hx[0]} y={hx[1]} r={11} />
          <Txt x={hx[0]} y={hx[1] - 40} size={28} color={SIGNAL} opacity={hiddenLbl}>hidden state</Txt>
        </g>
      )}
      <Txt x={1060} y={260} size={30} color={SOFT} opacity={planeO * (nDone > 0 ? 1 : 0)}>visit</Txt>
      <Txt x={1060} y={330} size={84} weight={700} color={nDone === 8 ? WARM : TEXT} opacity={planeO * (nDone > 0 ? 1 : 0)}>
        {`${nDone} of 8`}
      </Txt>
      {toyLoopO > 0 && (
        <g opacity={toyLoopO}>
          <path d={`M${TOYBOX.x + 84},${TOYBOX.y - 24} C${TOYBOX.x + 150},${TOYBOX.y - 120} ${TOYBOX.x - 150},${TOYBOX.y - 120} ${TOYBOX.x - 84},${TOYBOX.y - 24}`} fill="none" stroke={TOY_C} strokeWidth={3} strokeDasharray="8 7" strokeDashoffset={-T * 18} />
          <path d={`M${TOYBOX.x - 84},${TOYBOX.y - 24} l-4,-16 M${TOYBOX.x - 84},${TOYBOX.y - 24} l14,-8`} stroke={TOY_C} strokeWidth={3} strokeLinecap="round" />
        </g>
      )}
      <Txt x={TOYBOX.x} y={TOYBOX.y + 88} size={26} color={TOY_C} opacity={toyLbl}>tiny made-up block</Txt>
      <Txt x={TOYBOX.x} y={TOYBOX.y + 120} size={22} color={SOFT} opacity={toyLbl}>not a real model</Txt>

      {/* line 6: N = K × R */}
      {kLit > 0 &&
        [0, 1, 2].map((j) => <rect key={`kl${j}`} x={rowX(j) - ROW_W / 2 - 5} y={ROW_Y - ROW_H / 2 - 5} width={ROW_W + 10} height={ROW_H + 10} rx={14} fill="none" stroke="#fff7ed" strokeWidth={2.5} opacity={kLit} />)}
      <BraceH x1={rowX(0) - 40} x2={rowX(11) + 40} y={ROW_Y + ROW_H / 2 + 22} down={false} p={nBrace} color={SOFT} />
      <Txt x={640} y={ROW_Y + ROW_H / 2 + 72} size={34} opacity={nLbl}>
        unrolled depth
        <tspan fill={WARM} fontWeight={700} opacity={nLetter}>
          {'  N'}
        </tspan>
      </Txt>
      {[0, 1, 2, 3].map((g) => {
        const p = g === 0 ? Math.max(kP, rP(0)) : rP(g);
        return <BraceH key={`g${g}`} x1={rowX(g * 3) - 36} x2={rowX(g * 3 + 2) + 36} y={ROW_Y - ROW_H / 2 - 18} down p={p} color={g === 0 ? WARM : SOFT} />;
      })}
      <Txt x={rowX(1)} y={ROW_Y - ROW_H / 2 - 60} size={32} color={WARM} opacity={kP}>K = 3</Txt>
      <Txt x={rowX(10)} y={ROW_Y - ROW_H / 2 - 60} size={32} color={TEXT} opacity={rP(3)}>R = 4</Txt>
      <Txt x={640} y={478} size={46} weight={700} opacity={formulaO} font={mono}>
        N = K × R = 3 × 4 = <tspan fill={WARM}>12</tspan>
      </Txt>

      {/* line 7: the loop is visited again; the rule cracks; gradients pile up */}
      {T > t.l7 + 1 && T < t.l8 &&
        [0, 1, 2].map((b) => (
          <g key={`pp${b}`} opacity={pipsO}>
            {[0, 1, 2, 3].map((k) => {
              const on = win(T, revisitT(k, b) - 0.05, 0.2);
              return <circle key={k} cx={SX + 52 + k * 22} cy={SY[b]} r={7} fill={on > 0 ? '#fff7ed' : 'none'} stroke="#fff7ed" strokeWidth={2} opacity={0.35 + 0.65 * on} />;
            })}
          </g>
        ))}
      {T > t.l7 + 1 && T < t.l8 && (
        <Txt x={SX + 85} y={126} size={24} color={SOFT} opacity={pipsO}>
          visits
        </Txt>
      )}
      {T > t.l7 + 1 && T < t.l8 && (
        <path d={loopArcPath(SX, LOOP_TOP, LOOP_BOT, LOOP_OUT)} fill="none" stroke={SIGNAL} strokeWidth={3} strokeDasharray="10 9" opacity={pipsO * 0.9} />
      )}
      {cardO > 0 && (
        <g opacity={cardO}>
          <g transform={`rotate(${2.5 * cardSplit},1055,250)`}>
            <rect x={890} y={170} width={330} height={160} rx={18} fill="#111827" stroke={SOFT} strokeWidth={2} />
            <Txt x={1055} y={210} size={24} color={SOFT}>the usual rule</Txt>
            <Txt x={1055} y={256} size={30}>one layer,</Txt>
            <Txt x={1055} y={296} size={30}>one set of weights</Txt>
          <path d="M1000,165 L1030,205 L1018,232 L1062,252 L1076,290 L1100,336" fill="none" stroke={RED} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - crackP} />
          </g>
          <Txt x={1055} y={386} size={28} color={RED} opacity={win(T, t.breaks + 0.5, 0.5)}>a loop breaks it</Txt>
        </g>
      )}
      {gradO > 0 &&
        Array.from({ length: 12 }, (_, n) => {
          const b = n % 3;
          const k = Math.floor(n / 3);
          const u = stag(gradP, n, 12, 2.5);
          if (u <= 0) return null;
          const tipX = SX - SW / 2 - 6;
          const tipY = SY[b] - 6 + k * 4;
          const fromX = 250;
          const fromY = SY[b] + (k - 1.5) * 34;
          const x = lerp(fromX, tipX, smooth(u));
          const y = lerp(fromY, tipY, smooth(u));
          const ang = Math.atan2(tipY - fromY, tipX - fromX);
          return (
            <g key={`g${n}`} opacity={gradO}>
              <line x1={x - Math.cos(ang) * 90} y1={y - Math.sin(ang) * 90} x2={x - Math.cos(ang) * 12} y2={y - Math.sin(ang) * 12} stroke={GOOD} strokeWidth={3.5} strokeLinecap="round" />
              <path d={`M${x},${y} l${-Math.cos(ang - 0.45) * 15},${-Math.sin(ang - 0.45) * 15} l${Math.cos(ang - 0.45) * 15 - Math.cos(ang + 0.45) * 15},${Math.sin(ang - 0.45) * 15 - Math.sin(ang + 0.45) * 15} Z`} fill={GOOD} />
            </g>
          );
        })}
      <Txt x={200} y={150} size={30} color={GOOD} opacity={gradO}>gradients</Txt>
      
      {/* line 8: the cracked loop */}
      {T > t.l8 - 0.6 && (
        <g>
          <path d={loopArcPath(BX, B_TOP, B_BOT, B_OUT)} fill="none" stroke={SIGNAL} strokeWidth={4} strokeDasharray="12 10" strokeDashoffset={-T * 14} opacity={bigArcO * 0.9} />
          <path d={`M${BX + 14},${B_BOT - 14} L${BX},${B_BOT} L${BX + 14},${B_BOT + 14}`} fill="none" stroke={SIGNAL} strokeWidth={4} opacity={bigArcO} />
          {bigCrack > 0 && (
            <g>
              <path d={CRACK_D} fill="none" stroke="#05070c" strokeWidth={12 * bigCrack} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - bigCrack} transform={`translate(${-crackShift * 0.3},0)`} />
              <path d={CRACK_D} fill="none" stroke={RED} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - bigCrack} />
            </g>
          )}
          {sparkO > 0 && (
            <g>
              <Glow x={SPARK[0]} y={SPARK[1]} r={70 * sparkO} color={WARM} />
              <circle cx={SPARK[0]} cy={SPARK[1]} r={16 * sparkO} fill="none" stroke={WARM} strokeWidth={3} />
              <path d={`M${SPARK[0]},${SPARK[1] - 26 * sparkO} L${SPARK[0] + 6},${SPARK[1] - 6} L${SPARK[0] + 26 * sparkO},${SPARK[1]} L${SPARK[0] + 6},${SPARK[1] + 6} L${SPARK[0]},${SPARK[1] + 26 * sparkO} L${SPARK[0] - 6},${SPARK[1] + 6} L${SPARK[0] - 26 * sparkO},${SPARK[1]} L${SPARK[0] - 6},${SPARK[1] - 6} Z`} fill="#fff7ed" />
            </g>
          )}
          <Txt x={640} y={458} size={38} opacity={q1}>What breaks when depth loops back on itself?</Txt>
          <Txt x={640} y={504} size={32} color={WARM} opacity={q2}>…and what one line fixes it?</Txt>
        </g>
      )}

      {/* the signal, always on top */}
      {sig && sig.o > 0 && <Signal id={UID} x={sig.p[0]} y={sig.p[1]} r={sig.r} opacity={sig.o} />}
    </g>
  );
}
export const vizScene = () => scene;

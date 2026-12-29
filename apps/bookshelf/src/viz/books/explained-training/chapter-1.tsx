// Training, chapter 1: one stretched blue bowl, walked by plain steps, split into its two axes, then crossed by momentum and Adam.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  ADAM,
  BALL,
  BOWL_HI,
  Arrow,
  Backdrop,
  Bowl,
  DIAL,
  DIM,
  HALO,
  Dial,
  INK,
  MOM,
  Marble,
  MarbleDefs,
  NOISE,
  RIGHT,
  SOFT,
  Trail,
  Txt,
  along,
  bowlRings,
  clamp01,
  lerp,
  ringPath,
  smooth,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);

const ID = 'explained-training-1';

// ── the bowl: L(x, y) = ½(1·x² + 25·y²) ────────────────────────────────────
const LAM_MIN = 1;
const LAM_MAX = 25;
const S = 160; // px per unit
const CX = 640;
const CY = 340;
const toScreen = (p: Pt): Pt => [CX + S * p[0], CY - S * p[1]];
const SHAPE = { min: [0, 0] as Pt, hxx: LAM_MIN, hxy: 0, hyy: LAM_MAX };
const SEMI = [0.35, 0.7, 1.1, 1.5, 2.0, 2.5, 3.0, 3.6, 4.2, 4.9, 5.6, 6.4, 7.3, 8.2];
const RINGS = bowlRings(SHAPE, SEMI.map((a) => (a * a) / 2), toScreen);
const PATHS = RINGS.map(ringPath);
const GENTLE_RING = 5; // semi-axes 2.5 and 0.5

// ── exact gradient-descent iterates (each coordinate scales by 1 − ηλ) ─────
const START: Pt = [-2.6, 0.9];
const TOL = 0.05;
function runGD(eta: number, n: number): Pt[] {
  let [x, y] = START;
  const pts: Pt[] = [[x, y]];
  for (let i = 0; i < n; i++) {
    x *= 1 - eta * LAM_MIN;
    y *= 1 - eta * LAM_MAX;
    pts.push([x, y]);
  }
  return pts;
}
const ETA_SMALL = 0.01;
const ETA_DIV = 0.084;
const ETA_STAR = 2 / (LAM_MIN + LAM_MAX);
const ETA_SAFE = 1 / LAM_MAX;
const SMALL = runGD(ETA_SMALL, 200);
const DIV = runGD(ETA_DIV, 12);
const GOOD = runGD(ETA_STAR, 50);
function stepsToTol(eta: number, lam: number, v0: number) {
  const f = Math.abs(1 - eta * lam);
  if (f === 0) return 1;
  return Math.ceil(Math.log(TOL / Math.abs(v0)) / Math.log(f));
}
const STEPS_GENTLE = stepsToTol(ETA_SAFE, LAM_MIN, START[0]); // 97
const STEPS_STEEP = stepsToTol(ETA_SAFE, LAM_MAX, START[1]); // 1
const STEPS_OPT = Math.max(stepsToTol(ETA_STAR, LAM_MIN, START[0]), stepsToTol(ETA_STAR, LAM_MAX, START[1])); // 50

// heavy-ball momentum with the classical settings: β = 4/9, η = 1/9
const KAPPA = LAM_MAX / LAM_MIN;
const MOM_BETA = ((Math.sqrt(KAPPA) - 1) / (Math.sqrt(KAPPA) + 1)) ** 2;
const MOM_LR = 4 / (Math.sqrt(LAM_MIN) + Math.sqrt(LAM_MAX)) ** 2;
const MOMV: Pt[] = [[0, 0]];
const MOMENTUM: Pt[] = (() => {
  let [x, y] = START;
  let vx = 0;
  let vy = 0;
  const pts: Pt[] = [[x, y]];
  for (let i = 0; i < 20; i++) {
    vx = MOM_BETA * vx - MOM_LR * LAM_MIN * x;
    vy = MOM_BETA * vy - MOM_LR * LAM_MAX * y;
    x += vx;
    y += vy;
    pts.push([x, y]);
    MOMV.push([vx, vy]);
  }
  return pts;
})();
const STEPS_MOM = MOMENTUM.findIndex(([x, y]) => Math.abs(x) < TOL && Math.abs(y) < TOL); // 16

// Adam, defaults β1 0.9, β2 0.999, ε 1e-8, step 0.3
const ADAM_RUN: Pt[] = (() => {
  let [x, y] = START;
  let mx = 0;
  let my = 0;
  let vx = 0;
  let vy = 0;
  const pts: Pt[] = [[x, y]];
  for (let i = 1; i <= 60; i++) {
    const gx = LAM_MIN * x;
    const gy = LAM_MAX * y;
    mx = 0.9 * mx + 0.1 * gx;
    my = 0.9 * my + 0.1 * gy;
    vx = 0.999 * vx + 0.001 * gx * gx;
    vy = 0.999 * vy + 0.001 * gy * gy;
    x -= (0.3 * (mx / (1 - 0.9 ** i))) / (Math.sqrt(vx / (1 - 0.999 ** i)) + 1e-8);
    y -= (0.3 * (my / (1 - 0.9 ** i))) / (Math.sqrt(vy / (1 - 0.999 ** i)) + 1e-8);
    pts.push([x, y]);
  }
  return pts;
})();

const SMALL_S = SMALL.map(toScreen);
const DIV_S = DIV.map(toScreen);
const GOOD_S = GOOD.map(toScreen);
const MOM_S = MOMENTUM.map(toScreen);
const ADAM_S = ADAM_RUN.map(toScreen);
const RUNS = [SMALL_S, DIV_S, GOOD_S, MOM_S, ADAM_S];
const START_S = toScreen(START);

/** a step that jumps, then rests: whole steps are visible as hops */
const hop = (f: number) => {
  const i = Math.floor(f);
  return i + smooth(f - i);
};

// ── the split: each axis alone is a parabola ½λv² ──────────────────────────
const BASE = 390;
const HS = 85;
const VS = 28;
const GX = 360;
const SXP = 920;
const NP = 41;
const gentleAt = (v: number): Pt => [GX + HS * v, BASE - VS * 0.5 * LAM_MIN * v * v];
const steepAt = (v: number): Pt => [SXP + HS * v, BASE - VS * 0.5 * LAM_MAX * v * v];
const GENTLE_V = Array.from({ length: NP }, (_, i) => -2.6 + (5.2 * i) / (NP - 1));
const STEEP_V = Array.from({ length: NP }, (_, i) => -0.9 + (1.8 * i) / (NP - 1));
function morphPath(vs: number[], from: (v: number) => Pt, to: (v: number) => Pt, u: number) {
  return vs
    .map((v, i) => {
      const a = from(v);
      const b = to(v);
      return `${i ? 'L' : 'M'}${lerp(a[0], b[0], u).toFixed(1)},${lerp(a[1], b[1], u).toFixed(1)}`;
    })
    .join('');
}
const GENTLE_PTS = GENTLE_V.map(gentleAt);
const STEEP_PTS = STEEP_V.map(steepAt);
// the shared η axis under both parabolas
const ETA_X0 = 330;
const ETA_PX = 5667; // px per unit of η (0.12 → 680 px)
const ETA_END = 0.12;
const etaX = (eta: number) => ETA_X0 + ETA_PX * eta;
const BAR_G = 448;
const BAR_S = 486;
// gentle-axis iterates at η = 0.04 (×0.96 a step)
const GENTLE_SAFE: number[] = [START[0]];
for (let i = 0; i < STEPS_GENTLE; i++) GENTLE_SAFE.push(GENTLE_SAFE[i] * (1 - ETA_SAFE * LAM_MIN));

// ── readouts on the dial ───────────────────────────────────────────────────
const READOUT = ['= step size', 'η = 0.01', 'η = 0.084', 'η ≈ 0.077'];
const READ_COLOR = [DIAL, BALL, NOISE, RIGHT];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: 0, dur: T, ease: ease.linear });

  // line 0 — the bowl, its two directions
  const bowlIn = tl.channel('bowlIn', 0);
  tl.tween(bowlIn, 1, { at: 0, dur: 2.4, ease: ease.enter });
  const gentle = tl.channel('gentle', 0);
  tl.tween(gentle, 1, { at: voice.on(0, 'gentle') - 0.1, dur: 0.9, ease: ease.move });
  const steep = tl.channel('steep', 0);
  tl.tween(steep, 1, { at: voice.on(0, 'twenty-five') - 0.1, dur: 0.8, ease: ease.move });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(0, 'Along') - 0.1, dur: 0.8, ease: ease.enter });

  // line 1 — eigenvalues and the condition number
  const eig = tl.channel('eig', 0);
  tl.tween(eig, 1, { at: voice.on(1, 'eigenvalues') - 0.1, dur: 0.6, ease: ease.enter });
  const kap = tl.channel('kap', 0);
  tl.tween(kap, 1, { at: voice.on(1, 'twenty-five') - 0.1, dur: 0.7, ease: ease.enter });
  const kapName = tl.channel('kapName', 0);
  tl.tween(kapName, 1, { at: voice.on(1, 'condition') - 0.1, dur: 0.6, ease: ease.enter });
  const axesOut = voice.on(2, 'knob');
  for (const c of [gentle, steep, ring, eig]) tl.tween(c, 0, { at: axesOut, dur: 0.6, ease: ease.move });
  for (const c of [kap, kapName]) tl.tween(c, 0, { at: voice.on(2, 'learning'), dur: 0.5, ease: ease.move });

  // line 2 — the ball and the dial
  const ballIn = tl.channel('ballIn', 0);
  tl.tween(ballIn, 1, { at: voice.at(2), dur: 0.6, ease: ease.pop });
  const downhill = tl.channel('downhill', 0);
  tl.tween(downhill, 1, { at: voice.on(2, 'descent'), dur: 0.7, ease: ease.move });
  tl.tween(downhill, 0, { at: voice.on(3, 'tiny'), dur: 0.4, ease: ease.move });
  const dialIn = tl.channel('dialIn', 0);
  tl.tween(dialIn, 1, { at: voice.on(2, 'learning') - 0.1, dur: 0.6, ease: ease.enter });
  const eta = tl.channel('eta', 0.02);
  tl.tween(eta, 0.03, { at: voice.on(2, 'Watch'), dur: 1.2, ease: ease.pulse });
  tl.tween(eta, 0.02, { at: voice.on(2, 'Watch') + 1.2, dur: 1.0, ease: ease.pulse });
  const mode = tl.channel('mode', 0);

  // run selector and per-run progress; `slide` brings the ball back to the start
  const run = tl.channel('run', 0);
  const slide = tl.channel('slide', 1);
  const prog = [0, 1, 2, 3, 4].map((i) => tl.channel(`prog${i}`, 0));
  const trail = [0, 1, 2, 3, 4].map((i) => tl.channel(`trail${i}`, 0));
  const count = tl.channel('count', 0);
  const startRun = (i: number, at: number) => {
    tl.set(run, i, at);
    tl.set(slide, 0, at);
    tl.tween(slide, 1, { at, dur: 0.7, ease: ease.move });
    tl.set(trail[i], 1, at);
  };

  // line 3 — a tiny step: 200 steps, still crawling
  tl.set(mode, 1, voice.on(3, 'tiny'));
  tl.tween(eta, ETA_SMALL, { at: voice.on(3, 'tiny') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(prog[0], 200, { at: voice.on(3, 'steep axis') - 0.15, dur: voice.after(3, 'Two hundred steps') - voice.on(3, 'steep axis') + 0.15, ease: (u) => u });
  tl.tween(count, 1, { at: voice.on(3, 'steep axis') - 0.15, dur: 0.3, ease: ease.enter });
  tl.set(trail[0], 1, voice.on(3, 'steep axis') - 0.15);
  tl.tween(count, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(trail[0], 0, { at: voice.at(4), dur: 0.6, ease: ease.move });

  // line 4 — past the threshold: it diverges
  startRun(1, voice.at(4) + 0.3);
  tl.set(trail[1], 0, voice.at(4) + 0.3);
  const redTick = tl.channel('redTick', 0);
  tl.tween(redTick, 1, { at: voice.on(4, 'critical') - 0.1, dur: 0.5, ease: ease.enter });
  tl.set(mode, 2, voice.on(4, 'critical'));
  tl.tween(eta, ETA_DIV, { at: voice.on(4, 'critical') - 0.1, dur: 1.1, ease: ease.move });
  tl.set(trail[1], 1, voice.on(4, 'overshoots') - 0.1);
  tl.tween(prog[1], 12, { at: voice.on(4, 'overshoots') - 0.1, dur: voice.after(4, 'diverges') - voice.on(4, 'overshoots') + 0.1, ease: (u) => u });
  tl.tween(trail[1], 0, { at: voice.at(5) + 0.2, dur: 0.6, ease: ease.move });

  // line 5 — the best shared step: about 50 steps
  startRun(2, voice.at(5) + 0.2);
  tl.set(trail[2], 0, voice.at(5) + 0.2);
  const greenTick = tl.channel('greenTick', 0);
  tl.tween(greenTick, 1, { at: voice.on(5, 'just under') - 0.1, dur: 0.5, ease: ease.enter });
  tl.set(mode, 3, voice.on(5, 'just under'));
  tl.tween(eta, ETA_STAR, { at: voice.on(5, 'just under') - 0.1, dur: 0.8, ease: ease.move });
  tl.set(trail[2], 1, voice.on(5, 'Even') - 0.1);
  tl.tween(prog[2], STEPS_OPT, { at: voice.on(5, 'Even') - 0.1, dur: voice.after(5, 'fifty') - voice.on(5, 'Even') + 0.1, ease: (u) => u });
  tl.tween(count, 1, { at: voice.on(5, 'Even') - 0.1, dur: 0.3, ease: ease.enter });
  const splitAt = voice.on(6, 'Split') - 0.1;
  tl.tween(count, 0, { at: splitAt - 0.9, dur: 0.5, ease: ease.move });
  tl.tween(trail[2], 0, { at: splitAt - 0.9, dur: 0.6, ease: ease.move });
  for (const c of [redTick, greenTick, dialIn]) tl.tween(c, 0, { at: splitAt - 0.9, dur: 0.6, ease: ease.move });
  startRun(2, splitAt - 0.9); // the ball slides back to the start before the bowl splits
  tl.set(prog[2], 0, splitAt - 0.9);

  // line 6 — split into two parabolas, each with its safe range
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: splitAt, dur: 1.4, ease: ease.move });
  const axisNames = tl.channel('axisNames', 0);
  tl.tween(axisNames, 1, { at: voice.on(6, 'two axes'), dur: 0.6, ease: ease.enter });
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, { at: voice.on(6, 'safe range') - 0.1, dur: 1.0, ease: ease.draw });

  // line 7 — the narrow window, one shared rate, the shallow axis starved
  const narrow = tl.channel('narrow', 0);
  tl.tween(narrow, 1, { at: voice.on(7, 'narrow') - 0.1, dur: 0.5, ease: ease.enter });
  const shared = tl.channel('shared', 0);
  tl.tween(shared, 1, { at: voice.on(7, 'One shared') - 0.1, dur: 0.6, ease: ease.enter });
  const sharedEta = tl.channel('sharedEta', ETA_STAR);
  const starved = tl.channel('starved', 0);
  tl.tween(starved, 1, { at: voice.on(7, 'starved') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(starved, 0, { at: voice.at(8), dur: 0.4, ease: ease.move });

  // line 8 — tuned for the steep axis: 1 step against 97; a round bowl; κ
  tl.tween(sharedEta, ETA_SAFE, { at: voice.at(8) - 0.05, dur: 0.9, ease: ease.move });
  const steepHop = tl.channel('steepHop', 0);
  tl.tween(steepHop, 1, { at: voice.on(8, 'lands') - 0.05, dur: 0.6, ease: ease.move });
  const gentleRun = tl.channel('gentleRun', 0);
  tl.tween(gentleRun, STEPS_GENTLE, { at: voice.on(8, 'shallow') - 0.1, dur: voice.after(8, 'ninety-seven') - voice.on(8, 'shallow') + 0.1, ease: (u) => u });
  const counters = tl.channel('counters', 0);
  tl.tween(counters, 1, { at: voice.on(8, 'lands') - 0.05, dur: 0.4, ease: ease.enter });
  for (const c of [bars, shared, narrow]) tl.tween(c, 0, { at: voice.on(8, 'lands') + 0.2, dur: 0.5, ease: ease.move });
  const round = tl.channel('round', 0);
  tl.tween(round, 1, { at: voice.on(8, 'round') - 0.1, dur: 0.6, ease: ease.enter });
  const roundHop = tl.channel('roundHop', 0);
  tl.tween(roundHop, 1, { at: voice.on(8, 'one step#2') - 0.1, dur: 0.6, ease: ease.move });
  const slow = tl.channel('slow', 0);
  tl.tween(slow, 1, { at: voice.on(8, 'condition') - 0.1, dur: 0.6, ease: ease.enter });
  const mergeAt = voice.at(9);
  for (const c of [counters, round, slow, axisNames]) tl.tween(c, 0, { at: mergeAt - 0.2, dur: 0.5, ease: ease.move });

  // line 9 — back to the bowl: momentum, 16 steps
  tl.tween(split, 0, { at: mergeAt, dur: 1.3, ease: ease.move });
  tl.set(steepHop, 0, mergeAt + 1.3);
  tl.set(gentleRun, 0, mergeAt + 1.3);
  tl.set(run, 3, mergeAt + 1.3);
  tl.set(trail[3], 1, voice.on(9, 'Velocity') - 0.1);
  tl.tween(prog[3], STEPS_MOM, { at: voice.on(9, 'Velocity') - 0.1, dur: voice.after(9, 'sixteen') - voice.on(9, 'Velocity') + 0.1, ease: (u) => u });
  const vel = tl.channel('vel', 0);
  tl.tween(vel, 1, { at: voice.on(9, 'Velocity') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vel, 0, { at: voice.end(9) + 0.3, dur: 0.5, ease: ease.move });
  const momName = tl.channel('momName', 0);
  tl.tween(momName, 1, { at: voice.at(9) + 1.4, dur: 0.6, ease: ease.enter });
  const momCount = tl.channel('momCount', 0);
  tl.tween(momCount, 1, { at: voice.on(9, 'Velocity') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(momCount, 0, { at: voice.on(11, 'own') - 0.1, dur: 0.5, ease: ease.move });

  // line 10 — 25 shrinks to its square root, 5
  const gap = tl.channel('gap', 0);
  tl.tween(gap, 1, { at: voice.on(10, 'condition') - 0.1, dur: 0.6, ease: ease.enter });
  const root = tl.channel('root', 0);
  tl.tween(root, 1, { at: voice.on(10, 'square root') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(gap, 0, { at: voice.on(11, 'own') + 0.6, dur: 0.6, ease: ease.move });

  // line 11 — Adam: its own step on each axis; the bowl stays stretched
  tl.set(run, 4, voice.at(11));
  tl.set(slide, 0, voice.at(11));
  tl.tween(slide, 1, { at: voice.at(11), dur: 0.8, ease: ease.move });
  tl.set(trail[4], 1, voice.on(11, 'own') - 0.1);
  tl.tween(prog[4], 60, { at: voice.on(11, 'own') - 0.1, dur: 4.2, ease: (u) => u });
  const adamName = tl.channel('adamName', 0);
  tl.tween(adamName, 1, { at: voice.on(11, 'own') - 0.1, dur: 0.6, ease: ease.enter });
  const notCurv = tl.channel('notCurv', 0);
  tl.tween(notCurv, 1, { at: voice.on(11, 'not curvature') - 0.1, dur: 0.6, ease: ease.enter });
  const stretched = tl.channel('stretched', 0);
  tl.tween(stretched, 1, { at: voice.on(11, 'stays stretched') - 0.1, dur: 0.7, ease: ease.enter });
  const worse = tl.channel('worse', 0);
  tl.tween(worse, 1, { at: voice.on(11, 'generalize') - 0.1, dur: 0.6, ease: ease.enter });
  for (const c of [notCurv, stretched, worse]) tl.tween(c, 0, { at: voice.at(12) + 0.6, dur: 0.6, ease: ease.move });

  // line 12 — the crawl returns; stretched valleys; other tricks aim elsewhere
  tl.tween(trail[0], 1, { at: voice.at(12) + 0.4, dur: 0.6, ease: ease.enter });
  tl.set(prog[0], 200, voice.at(12));
  const valleys = tl.channel('valleys', 0);
  tl.tween(valleys, 1, { at: voice.on(12, 'stretched') - 0.1, dur: 0.6, ease: ease.enter });
  const tricks = tl.channel('tricks', 0);
  tl.tween(tricks, 1, { at: voice.on(12, 'batch') - 0.1, dur: 0.8, ease: ease.move });
  const noiseT = tl.channel('noiseT', 0);
  tl.tween(noiseT, 1, { at: voice.on(12, 'gradient noise') - 0.1, dur: 0.8, ease: ease.move });

  return {
    tl, flow, bowlIn, gentle, steep, ring, eig, kap, kapName, ballIn, downhill, dialIn, eta, mode, run, slide, prog, trail, count,
    redTick, greenTick, split, axisNames, bars, narrow, shared, sharedEta, starved, steepHop, gentleRun, counters, round, roundHop,
    slow, vel, momName, momCount, gap, root, adamName, notCurv, stretched, worse, valleys, tricks, noiseT,
  };
}
const scene = buildScene();

function ballPos(s: SceneState): Pt {
  const r = Math.round(s.get(scene.run));
  const f = s.get(scene.prog[r]);
  const pts = RUNS[r];
  const at = r === 0 ? along(pts, f) : along(pts, hop(f));
  const sl = s.get(scene.slide);
  if (sl >= 1) return at;
  // coming back to the start from wherever the previous run ended
  const prevEnd: Pt[] = [START_S, DIV_S[DIV_S.length - 1], GOOD_S[GOOD_S.length - 1], GOOD_S[0], MOM_S[STEPS_MOM]];
  const from = r === 2 && s.t > voice.at(6) ? GOOD_S[GOOD_S.length - 1] : prevEnd[r];
  const u = smooth(sl);
  return [lerp(from[0], START_S[0], u), lerp(from[1], START_S[1], u)];
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const flow = g(scene.flow);
  const split = g(scene.split);
  const su = smooth(split);
  const bowlOp = 1 - su;
  const [bx, by] = ballPos(s);
  const ballIn = g(scene.ballIn);
  const run = Math.round(g(scene.run));

  // dial
  const mode = Math.round(g(scene.mode));
  const dialIn = g(scene.dialIn);

  // the line-0 arrows on one ring: semi-axes 2.5 (gentle) and 0.5 (steep)
  const gentle = g(scene.gentle);
  const steep = g(scene.steep);
  const eig = g(scene.eig);
  const ringU = g(scene.ring);
  const [gx2] = toScreen([2.5, 0]);
  const [, sy2] = toScreen([0, 0.5]);

  // split geometry
  const gentleD = morphPath(GENTLE_V, (v) => toScreen([v, 0]), gentleAt, su);
  const steepD = morphPath(STEEP_V, (v) => toScreen([0, v]), steepAt, su);
  const gRun = g(scene.gentleRun);
  const gV = GENTLE_SAFE[Math.min(GENTLE_SAFE.length - 1, Math.floor(gRun))] * (1 - (gRun % 1)) + GENTLE_SAFE[Math.min(GENTLE_SAFE.length - 1, Math.floor(gRun) + 1)] * (gRun % 1);
  const sHop = g(scene.steepHop);
  const steepV = lerp(START[1], 0, smooth(sHop));
  const gBall = gentleAt(gV);
  const sBallBase = steepAt(steepV);
  const sBall: Pt = [sBallBase[0], sBallBase[1] - 60 * Math.sin(Math.PI * clamp01(sHop))];
  // ball splits into its two coordinates
  const ballA: Pt = [lerp(bx, gBall[0], su), lerp(by, gBall[1], su)];
  const ballB: Pt = [lerp(bx, sBall[0], su), lerp(by, sBall[1], su)];

  const bars = g(scene.bars);
  const shared = g(scene.shared);
  const sharedEta = g(scene.sharedEta);
  const narrow = g(scene.narrow);
  const counters = g(scene.counters);
  const round = g(scene.round);
  const roundHop = g(scene.roundHop);
  const slow = g(scene.slow);
  const axisNames = g(scene.axisNames);

  // momentum velocity arrow
  const p3 = g(scene.prog[3]);
  const vi = Math.min(MOMV.length - 1, Math.max(1, Math.ceil(p3)));
  const vNow = MOMV[vi];
  const vel = g(scene.vel);

  // gap bar (line 10): 18 px per unit of gap
  const gapU = g(scene.gap);
  const rootU = smooth(g(scene.root));
  const gapVal = lerp(25, 5, rootU);

  const count = g(scene.count);
  const countText = run === 0 ? `step ${Math.floor(g(scene.prog[0]))}` : run === 2 ? (g(scene.prog[2]) >= STEPS_OPT - 0.01 ? `about ${STEPS_OPT} steps` : `step ${Math.floor(g(scene.prog[2]))}`) : '';
  const momStep = Math.floor(p3 + 1e-6);

  const round0: Pt = [700, 170];

  return (
    <>
      <Backdrop id={ID} cx={CX} cy={CY} />
      <MarbleDefs id={`${ID}-ball`} />

      {/* the bowl */}
      <Bowl rings={RINGS} paths={PATHS} center={[CX, CY]} reveal={g(scene.bowlIn)} flow={flow * 6} opacity={bowlOp} />
      {ringU > 0 && bowlOp > 0 && (
        <path d={PATHS[GENTLE_RING]} fill="none" stroke={BOWL_HI} strokeWidth={3.5} opacity={ringU * 0.9 * bowlOp} />
      )}
      <Arrow x1={CX} y1={CY} x2={gx2} y2={CY} color={INK} grow={gentle} opacity={Math.min(1, gentle * 3)} width={6} head={20} />
      <Arrow x1={CX} y1={CY} x2={CX} y2={sy2} color={NOISE} grow={steep} opacity={Math.min(1, steep * 3)} width={6} head={18} />
      <Txt x={(CX + gx2) / 2 + 40} y={CY - 18} size={34} anchor="middle" opacity={gentle}>
        gentle
      </Txt>
      <Txt x={(CX + gx2) / 2 + 40} y={CY + 46} size={28} color={SOFT} anchor="middle" opacity={eig}>
        eigenvalue 1
      </Txt>
      <Txt x={CX - 22} y={sy2 - 10} size={34} color={NOISE} anchor="end" opacity={steep}>
        25× steeper
      </Txt>
      <Txt x={CX - 22} y={sy2 + 30} size={28} color={SOFT} anchor="end" opacity={eig}>
        eigenvalue 25
      </Txt>
      <Txt x={270} y={130} size={30} color={SOFT} anchor="middle" opacity={eig * (1 - g(scene.ballIn))}>
        eigenvalue = curvature
      </Txt>
      {/* the condition number */}
      <Txt x={980} y={150} size={92} color={INK} anchor="middle" weight={700} opacity={g(scene.kap)}>
        25 ÷ 1 = 25
      </Txt>
      <Txt x={980} y={198} size={34} color={BALL} anchor="middle" opacity={g(scene.kapName)}>
        condition number
      </Txt>
      <Txt x={1230} y={578} size={22} color={DIM} anchor="end" opacity={Math.min(1, g(scene.bowlIn) * 2)}>
        an example bowl
      </Txt>

      {/* paths on the bowl */}
      <g opacity={bowlOp}>
        <Trail pts={SMALL_S} upto={g(scene.prog[0])} color={BALL} opacity={g(scene.trail[0])} dotR={2.4} width={3} />
        <Trail pts={DIV_S} upto={hop(g(scene.prog[1]))} color={NOISE} opacity={g(scene.trail[1])} width={4} dotR={4} />
        <Trail pts={GOOD_S} upto={hop(g(scene.prog[2]))} color={RIGHT} opacity={g(scene.trail[2])} width={3.5} dotR={3.4} />
        <Trail pts={MOM_S} upto={hop(p3)} color={MOM} opacity={g(scene.trail[3])} width={4} dotR={4} />
        <Trail pts={ADAM_S} upto={hop(g(scene.prog[4]))} color={ADAM} opacity={g(scene.trail[4])} width={4} dotR={3.4} />
      </g>
      {/* the downhill arrow at the start: −∇L = (2.6, −22.5), scaled */}
      <Arrow x1={START_S[0]} y1={START_S[1]} x2={START_S[0] + 2.6 * 5} y2={START_S[1] + 22.5 * 5} color={BALL} grow={g(scene.downhill)} opacity={Math.min(1, g(scene.downhill) * 2)} width={5} head={16} />
      <Txt x={START_S[0] + 30} y={START_S[1] + 80} size={26} color={BALL} opacity={g(scene.downhill)}>
        downhill
      </Txt>
      {/* momentum's velocity */}
      {vel > 0 && run === 3 && p3 > 0.2 && (
        <>
          <Arrow x1={bx} y1={by} x2={bx + vNow[0] * S * 2.5} y2={by} color={MOM} width={6} head={18} opacity={vel} />
          <Txt x={bx + vNow[0] * S * 2.5 + 14} y={by + 9} size={26} color={MOM} opacity={vel}>
            velocity
          </Txt>
        </>
      )}

      {/* step counters on the bowl */}
      <Txt x={430} y={150} size={44} color={run === 2 ? RIGHT : BALL} anchor="middle" weight={700} opacity={count * bowlOp}>
        {countText}
      </Txt>
      <Txt x={900} y={250} size={48} color={MOM} anchor="middle" weight={700} opacity={g(scene.momCount)}>
        {momStep >= STEPS_MOM ? `${STEPS_MOM} steps` : `step ${momStep}`}
      </Txt>
      <Txt x={220} y={112} size={32} color={MOM} anchor="end" opacity={g(scene.momName)}>
        momentum
      </Txt>
      <Txt x={500} y={462} size={32} color={ADAM} anchor="middle" opacity={g(scene.adamName)}>
        Adam
      </Txt>
      <Txt x={330} y={318} size={30} color={BALL} anchor="middle" opacity={g(scene.valleys)}>
        crawl
      </Txt>

      {/* line 10: the gap, 25 → its square root */}
      {gapU > 0 && (
        <g opacity={gapU}>
          <Txt x={760} y={86} size={30} color={SOFT}>
            {g(scene.root) < 0.02 ? 'condition number' : 'its square root'}
          </Txt>
          <rect x={760} y={104} width={18 * gapVal} height={26} rx={6} fill={rootU < 0.5 ? BALL : MOM} />
          <Txt x={740} y={142} size={84} anchor="end" weight={700} color={rootU < 0.5 ? BALL : MOM}>
            {rootU < 0.5 ? '25' : '5'}
          </Txt>
          <Txt x={760 + 18 * gapVal + 18} y={130} size={34} color={MOM} opacity={clamp01(rootU * 2 - 1)}>
            √25 = 5
          </Txt>
        </g>
      )}

      {/* line 11 tags */}
      <Txt x={1230} y={120} size={30} color={ADAM} anchor="end" opacity={g(scene.notCurv)}>
        steps follow gradient size,
      </Txt>
      <Txt x={1230} y={160} size={30} color={ADAM} anchor="end" opacity={g(scene.notCurv)}>
        not curvature
      </Txt>
      <Txt x={1230} y={430} size={32} color={BOWL_HI} anchor="end" opacity={g(scene.stretched)}>
        the bowl stays stretched
      </Txt>
      <Txt x={1230} y={474} size={30} color={NOISE} anchor="end" opacity={g(scene.worse)}>
        may generalize worse
      </Txt>

      {/* line 12 */}
      <Txt x={1230} y={450} size={30} color={INK} anchor="end" opacity={g(scene.valleys)}>
        momentum, Adam: stretched valleys
      </Txt>
      <g opacity={g(scene.tricks)} transform={`translate(${40 * (1 - g(scene.tricks))},0)`}>
        <Txt x={1230} y={100} size={30} color={SOFT} anchor="end">
          batch norm → higher rates
        </Txt>
      </g>
      <g opacity={g(scene.noiseT)} transform={`translate(${40 * (1 - g(scene.noiseT))},0)`}>
        <Txt x={1230} y={145} size={30} color={SOFT} anchor="end">
          noise → escape local minima
        </Txt>
      </g>

      {/* the split: two parabolas */}
      {su > 0 && (
        <g>
          <path d={gentleD} fill="none" stroke={BOWL_HI} strokeWidth={5} strokeLinecap="round" opacity={0.95 * clamp01(su * 4)} />
          <path d={steepD} fill="none" stroke={BOWL_HI} strokeWidth={5} strokeLinecap="round" opacity={0.95 * clamp01(su * 4)} />
          {[GENTLE_PTS, STEEP_PTS].map((pts, k) =>
            Array.from({ length: 7 }, (_, j) => {
              const f = (((j / 7 + flow * (k ? 9 : 6)) % 1) + 1) % 1;
              const p = along(pts, f * (pts.length - 1));
              return <circle key={`${k}-${j}`} cx={p[0]} cy={p[1]} r={3} fill="#e6f3ff" opacity={0.8 * clamp01(su * 3 - 2)} />;
            }),
          )}
        </g>
      )}
      <Txt x={GX} y={250} size={32} anchor="middle" opacity={axisNames}>
        gentle axis: λ = 1
      </Txt>
      <Txt x={SXP} y={82} size={32} anchor="middle" opacity={axisNames}>
        steep axis: λ = 25
      </Txt>
      {bars > 0 && (
        <g>
          <Txt x={ETA_X0 - 16} y={BAR_G + 9} size={24} color={SOFT} anchor="end" opacity={bars}>
            gentle
          </Txt>
          <Txt x={ETA_X0 - 16} y={BAR_S + 9} size={24} color={SOFT} anchor="end" opacity={bars}>
            steep
          </Txt>
          <rect x={ETA_X0} y={BAR_G - 8} width={(etaX(ETA_END) - ETA_X0) * bars} height={16} rx={5} fill={RIGHT} opacity={0.8 * Math.min(1, bars * 2)} />
          <path d={`M${etaX(ETA_END) * 1 + 4},${BAR_G - 14} l22,14 l-22,14 Z`} fill={RIGHT} opacity={clamp01(bars * 3 - 2)} />
          <Txt x={etaX(ETA_END) + 36} y={BAR_G + 9} size={24} color={RIGHT} opacity={clamp01(bars * 3 - 2)}>
            safe to 2
          </Txt>
          <rect x={ETA_X0} y={BAR_S - 8} width={(etaX(0.08) - ETA_X0) * bars} height={16} rx={5} fill={RIGHT} opacity={0.8 * Math.min(1, bars * 2)} />
          {narrow > 0 && <rect x={ETA_X0 - 4} y={BAR_S - 13} width={etaX(0.08) - ETA_X0 + 8} height={26} rx={8} fill="none" stroke={RIGHT} strokeWidth={3} opacity={narrow} />}
          <Txt x={etaX(0.08) + 16} y={BAR_S + 9} size={24} color={RIGHT} opacity={clamp01(bars * 3 - 2)}>
            {narrow > 0.5 ? 'window: 0 to 0.08' : 'safe to 0.08'}
          </Txt>
        </g>
      )}
      {shared > 0 && (
        <g opacity={shared}>
          <line x1={etaX(sharedEta)} y1={BAR_G - 30} x2={etaX(sharedEta)} y2={BAR_S + 20} stroke={HALO} strokeWidth={9} strokeLinecap="round" />
          <line x1={etaX(sharedEta)} y1={BAR_G - 30} x2={etaX(sharedEta)} y2={BAR_S + 20} stroke={DIAL} strokeWidth={5} strokeLinecap="round" />
          <Txt x={etaX(sharedEta)} y={BAR_G - 40} size={28} color={DIAL} anchor="middle">
            {`one shared η = ${sharedEta > 0.06 ? '0.077' : '0.04'}`}
          </Txt>
        </g>
      )}
      <Txt x={gBall[0] + 8} y={gBall[1] - 34} size={28} color={NOISE} anchor="middle" opacity={g(scene.starved)}>
        starved
      </Txt>
      <Txt x={GX} y={200} size={48} color={BALL} anchor="middle" weight={700} opacity={counters * clamp01(gRun * 3)}>
        {`${Math.min(STEPS_GENTLE, Math.floor(gRun + 1e-6))} steps`}
      </Txt>
      <Txt x={SXP + 100} y={330} size={48} color={BALL} anchor="start" weight={700} opacity={counters}>
        {`${STEPS_STEEP} step`}
      </Txt>
      {/* a round bowl: one rate lands both axes in one hop */}
      {round > 0 && (
        <g opacity={round}>
          {[0.25, 0.5, 0.75, 1].map((k) => (
            <circle key={k} cx={round0[0]} cy={round0[1]} r={64 * k} fill={BOWL_HI} fillOpacity={0.05} stroke={BOWL_HI} strokeOpacity={0.35 + 0.4 * (1 - k)} strokeWidth={2} />
          ))}
          <Marble id={`${ID}-ball`} x={lerp(round0[0] - 50, round0[0], smooth(roundHop))} y={lerp(round0[1] - 30, round0[1], smooth(roundHop)) - 36 * Math.sin(Math.PI * roundHop)} r={11} />
          <Txt x={round0[0]} y={272} size={28} anchor="middle">
            round bowl: 1 step
          </Txt>
        </g>
      )}
      <Txt x={640} y={455} size={80} color={BALL} anchor="middle" weight={700} opacity={slow}>
        κ = 25
      </Txt>
      <Txt x={640} y={496} size={30} anchor="middle" opacity={slow}>
        measures the slowdown
      </Txt>

      {/* the ball (splits into its two coordinates) */}
      {su <= 0.001 ? (
        <Marble id={`${ID}-ball`} x={bx} y={by} opacity={ballIn} />
      ) : (
        <>
          <Marble id={`${ID}-ball`} x={ballA[0]} y={ballA[1]} />
          <Marble id={`${ID}-ball`} x={ballB[0]} y={ballB[1]} />
        </>
      )}

      {/* the step-size dial */}
      <Dial
        cx={1080}
        cy={150}
        r={70}
        max={0.1}
        value={g(scene.eta)}
        opacity={dialIn}
        readout={READOUT[mode]}
        readoutColor={READ_COLOR[mode]}
        ticks={[
          { v: 0.08, color: NOISE, opacity: g(scene.redTick) },
          { v: ETA_STAR, color: RIGHT, opacity: g(scene.greenTick) },
        ]}
      />
      <Txt x={1080} y={232} size={26} color={NOISE} anchor="middle" opacity={g(scene.redTick) * dialIn}>
        threshold 2 ÷ 25 = 0.08
      </Txt>
      <Txt x={1080} y={268} size={26} color={RIGHT} anchor="middle" opacity={g(scene.greenTick) * dialIn}>
        2 ÷ 26 ≈ 0.077
      </Txt>
    </>
  );
}
export const vizScene = () => scene;

// Training, chapter 3: the loss map of a two-knob line, probed by 64 tugs, raced by three batch sizes, then charged per example read.
import { Timeline, ease, mulberry32, gaussian, voiceTrack } from '../../core';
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
  Dial,
  HALO,
  INK,
  MOM,
  Marble,
  MarbleDefs,
  NOISE,
  RIGHT,
  SOFT,
  Txt,
  along,
  bowlRings,
  clamp01,
  lerp,
  ringPath,
  smooth,
  stag,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-training-3';

// ── the dataset: 64 seeded noisy points around y = 1.4x + 0.5 ─────────────
const N = 64;
const DATA_X: number[] = [];
const DATA_Y: number[] = [];
{
  const rand = mulberry32(7);
  const normal = gaussian(rand);
  for (let i = 0; i < N; i++) {
    const x = -2 + 4 * rand();
    DATA_X.push(x);
    DATA_Y.push(1.4 * x + 0.5 + 0.8 * normal());
  }
}
const MEAN_X = DATA_X.reduce((a, b) => a + b, 0) / N;
const MEAN_X2 = DATA_X.reduce((a, b) => a + b * b, 0) / N;
const [W_STAR, C_STAR] = (() => {
  const my = DATA_Y.reduce((a, b) => a + b, 0) / N;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < N; i++) {
    sxx += (DATA_X[i] - MEAN_X) ** 2;
    sxy += (DATA_X[i] - MEAN_X) * (DATA_Y[i] - my);
  }
  const w = sxy / sxx;
  return [w, my - w * MEAN_X] as const;
})();
const gradI = (w: number, c: number, i: number): Pt => {
  const r = w * DATA_X[i] + c - DATA_Y[i];
  return [r * DATA_X[i], r];
};
const LOSS = (w: number, c: number) => {
  let s = 0;
  for (let i = 0; i < N; i++) {
    const r = w * DATA_X[i] + c - DATA_Y[i];
    s += 0.5 * r * r;
  }
  return s / N;
};
const START: Pt = [-0.4, 2.0];
const FAN: Pt[] = DATA_X.map((_, i) => gradI(START[0], START[1], i));
const G_BAR: Pt = [FAN.reduce((a, g) => a + g[0], 0) / N, FAN.reduce((a, g) => a + g[1], 0) / N];
// an example minibatch of 8
const MINI: number[] = (() => {
  const r = mulberry32(24);
  const out: number[] = [];
  while (out.length < 8) {
    const i = Math.floor(r() * N);
    if (!out.includes(i)) out.push(i);
  }
  return out;
})();
const G_MINI: Pt = [MINI.reduce((a, i) => a + FAN[i][0], 0) / 8, MINI.reduce((a, i) => a + FAN[i][1], 0) / 8];

// measured spread of the batch-mean gradient, 400 batches each (with replacement)
const SIZES = [1, 8, 64];
const SPREAD = (() => {
  const rand = mulberry32(99);
  const K = 400;
  return SIZES.map((b) => {
    const est: Pt[] = [];
    for (let k = 0; k < K; k++) {
      let gw = 0;
      let gc = 0;
      for (let j = 0; j < b; j++) {
        const [a, d] = FAN[Math.floor(rand() * N)];
        gw += a;
        gc += d;
      }
      est.push([gw / b, gc / b]);
    }
    const mw = est.reduce((a, e) => a + e[0], 0) / K;
    const mc = est.reduce((a, e) => a + e[1], 0) / K;
    const sw = Math.sqrt(est.reduce((a, e) => a + (e[0] - mw) ** 2, 0) / K);
    const sc = Math.sqrt(est.reduce((a, e) => a + (e[1] - mc) ** 2, 0) / K);
    return { b, est, sw, sc };
  });
})();

// minibatch SGD: same start, same rate, only the batch size differs
const LR = 0.28;
function sgd(b: number, seed: number, steps: number) {
  const rand = mulberry32(seed);
  let [w, c] = START;
  const pts: Pt[] = [[w, c]];
  const loss = [LOSS(w, c)];
  for (let s = 0; s < steps; s++) {
    let gw = 0;
    let gc = 0;
    for (let j = 0; j < b; j++) {
      const [a, d] = gradI(w, c, Math.floor(rand() * N));
      gw += a;
      gc += d;
    }
    w -= (LR * gw) / b;
    c -= (LR * gc) / b;
    pts.push([w, c]);
    loss.push(LOSS(w, c));
  }
  return { b, pts, loss };
}
const RACE = [sgd(1, 11, 60), sgd(8, 12, 60), sgd(64, 13, 60)];
const BUDGET = [sgd(1, 21, 640), sgd(8, 22, 80), sgd(64, 23, 10)];
const L0 = LOSS(START[0], START[1]);

// ── stage ──────────────────────────────────────────────────────────────────
const SXW = 260;
const SYC = 170;
const base = (p: Pt): Pt => [120 + (p[0] + 1.2) * SXW, 560 - (p[1] + 0.2) * SYC];
type Cam = { x: number; y: number; k: number };
const HOME: Cam = { x: 640, y: 360, k: 1 };
const viewOf = (c: Cam) => (p: Pt): Pt => {
  const [bx, by] = base(p);
  return [640 + c.k * (bx - c.x), 360 + c.k * (by - c.y)];
};
const H_START = LOSS(START[0], START[1]) - LOSS(W_STAR, C_STAR);
const LEVELS = Array.from({ length: 13 }, (_, k) => H_START * ((k + 1) / 8) ** 2);
const RINGS_W = bowlRings({ min: [W_STAR, C_STAR], hxx: MEAN_X2, hxy: MEAN_X, hyy: 1 }, LEVELS, (p) => p, 120);
/** px of map per unit of (−gradient) drawn as an arrow */
const ARROW_K = 0.3;
const RUN_C = [BALL, MOM, ADAM];
const fmt2 = (v: number) => v.toFixed(2);

// data plot box
type Box = { x0: number; x1: number; y0: number; y1: number };
const DATA_BIG: Box = { x0: 200, x1: 1080, y0: 500, y1: 90 };
const DATA_SMALL: Box = { x0: 940, x1: 1220, y0: 238, y1: 56 };
const DY0 = -3.2;
const DY1 = 4.6;

// loss-per-example panel
const PANEL_R: Box = { x0: 800, x1: 1210, y0: 470, y1: 150 };
const PANEL_BIG: Box = { x0: 200, x1: 1080, y0: 470, y1: 120 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: 0, dur: T, ease: ease.linear });
  const cam = tl.channel<Cam>('cam', HOME);

  // line 0: 64 points, a line with two knobs
  const dataIn = tl.channel('dataIn', 0);
  tl.tween(dataIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const pts = tl.channel('pts', 0);
  tl.tween(pts, 1, { at: voice.on(0, 'sixty') - 0.1, dur: 1.4, ease: ease.enter });
  const line = tl.channel('line', 0);
  tl.tween(line, 1, { at: voice.on(0, 'line') - 0.1, dur: 0.8, ease: ease.draw });
  const kSlope = tl.channel('kSlope', 0);
  tl.tween(kSlope, 1, { at: voice.on(0, 'slope') - 0.1, dur: 0.6, ease: ease.pop });
  const kInt = tl.channel('kInt', 0);
  tl.tween(kInt, 1, { at: voice.on(0, 'intercept') - 0.1, dur: 0.6, ease: ease.pop });
  const wiggle = tl.channel('wiggle', 0);
  tl.tween(wiggle, 1, { at: voice.on(0, 'trying'), dur: 1.6, ease: ease.linear });

  // line 1: the map
  const box = tl.channel<Box>('box', DATA_BIG);
  tl.tween(box, DATA_SMALL, { at: voice.at(1), dur: 1.3, ease: ease.move });
  for (const c of [kSlope, kInt]) tl.tween(c, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  const mapIn = tl.channel('mapIn', 0);
  tl.tween(mapIn, 1, { at: voice.at(1) + 0.4, dur: 2.0, ease: ease.enter });
  const dot = tl.channel('dot', 0);
  tl.tween(dot, 1, { at: voice.on(1, 'one point') - 0.1, dur: 0.5, ease: ease.pop });
  const loop = tl.channel('loop', 0);
  tl.tween(loop, 1, { at: voice.on(1, 'point') + 0.2, dur: 2.2, ease: ease.move });
  const height = tl.channel('height', 0);
  tl.tween(height, 1, { at: voice.on(1, 'Height') - 0.1, dur: 0.6, ease: ease.enter });
  const best = tl.channel('best', 0);
  tl.tween(best, 1, { at: voice.on(1, 'best fit') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(height, 0, { at: voice.on(2, 'ask') , dur: 0.5, ease: ease.move });

  // line 2: 64 tugs
  const fan = tl.channel('fan', 0);
  tl.tween(fan, 1, { at: voice.on(2, 'ask') - 0.1, dur: voice.after(2, 'answers') - voice.on(2, 'ask') + 0.1, ease: (u) => u });
  const tugs = tl.channel('tugs', 0);
  tl.tween(tugs, 1, { at: voice.on(2, 'sixty') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(best, 0, { at: voice.on(2, 'ask'), dur: 0.5, ease: ease.move });

  // line 3: the average; a minibatch; leftover noise
  const mean = tl.channel('mean', 0);
  tl.tween(mean, 1, { at: voice.on(3, 'average') - 0.1, dur: 0.8, ease: ease.move });
  const fanOut = tl.channel('fanOut', 0);
  tl.tween(fanOut, 1, { at: voice.on(3, 'minibatch') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(tugs, 0, { at: voice.on(3, 'minibatch') - 0.1, dur: 0.5, ease: ease.move });
  const mini = tl.channel('mini', 0);
  tl.tween(mini, 1, { at: voice.on(3, 'averages') - 0.1, dur: 0.8, ease: ease.move });
  const gap = tl.channel('gap', 0);
  tl.tween(gap, 1, { at: voice.on(3, 'leftover') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: the spread of 400 estimates; rings for 1, 8, 64
  const tip = viewOf(HOME)([START[0] - ARROW_K * G_BAR[0], START[1] - ARROW_K * G_BAR[1]]);
  tl.tween(cam, { x: tip[0] + 60, y: tip[1] + 20, k: 1.55 }, { at: voice.at(4), dur: 1.4, ease: ease.move });
  for (const c of [fanOut]) tl.set(c, 2, voice.at(4) + 0.6);
  for (const c of [mini, gap]) tl.tween(c, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(dataIn, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(dataIn, 1, { at: voice.at(5) + 0.4, dur: 0.6, ease: ease.enter });
  const cloud = tl.channel('cloud', 0);
  tl.tween(cloud, 1, { at: voice.on(4, 'four hundred') - 0.1, dur: 0.9, ease: ease.enter });
  const morph = tl.channel('morph', 0); // 0 = batch 1, 1 = batch 8, 2 = batch 64
  tl.tween(morph, 1, { at: voice.on(4, 'shrinks') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(morph, 2, { at: voice.on(4, 'square') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(cloud, 0, { at: voice.on(4, 'One ring') - 0.1, dur: 0.5, ease: ease.move });
  const ring = [voice.on(4, 'one,'), voice.on(4, 'eight'), voice.on(4, 'sixty')].map((at, i) => {
    const c = tl.channel(`ring${i}`, 0);
    tl.tween(c, 1, { at: at - 0.1, dur: 0.6, ease: ease.enter });
    return c;
  });
  const ringsOut = voice.at(5) - 0.1;
  for (const c of ring) tl.tween(c, 0, { at: ringsOut, dur: 0.5, ease: ease.move });
  tl.tween(mean, 0, { at: ringsOut, dur: 0.5, ease: ease.move });

  // line 5: three runners, same start, same rate
  tl.tween(cam, HOME, { at: voice.at(5), dur: 1.3, ease: ease.move });
  tl.tween(dot, 0, { at: voice.on(5, 'Three') - 0.1, dur: 0.3, ease: ease.move });
  const runners = tl.channel('runners', 0);
  tl.tween(runners, 1, { at: voice.on(5, 'Three') - 0.1, dur: 0.8, ease: ease.move });
  const sameStart = tl.channel('sameStart', 0);
  tl.tween(sameStart, 1, { at: voice.on(5, 'same starting') - 0.1, dur: 0.5, ease: ease.enter });
  const dialIn = tl.channel('dialIn', 0);
  tl.tween(dialIn, 1, { at: voice.on(5, 'same learning') - 0.1, dur: 0.6, ease: ease.enter });
  const sizeHi = tl.channel('sizeHi', 0);
  tl.tween(sizeHi, 1, { at: voice.on(5, 'one,') - 0.1, dur: 1.2, ease: (u) => u });
  tl.tween(sameStart, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });

  // line 6: the race
  const race = tl.channel('race', 0);
  const raceGo = voice.at(6);
  tl.tween(race, 60, { at: raceGo, dur: voice.on(6, 'snaps') - raceGo, ease: (u) => u });
  const raceTag = tl.channel('raceTag', 0);
  tl.tween(raceTag, 1, { at: raceGo, dur: 0.5, ease: ease.enter });
  const lineFollow = tl.channel('lineFollow', 0);
  tl.set(lineFollow, 1, raceGo);
  const hi = [voice.on(6, 'Batch one'), voice.on(6, 'Batch eight'), voice.on(6, 'Batch sixty')];

  // line 7: steps aren't the cost — examples are
  const dataOut = voice.at(7);
  tl.tween(dataIn, 0, { at: dataOut, dur: 0.6, ease: ease.move });
  tl.tween(raceTag, 0, { at: dataOut, dur: 0.5, ease: ease.move });
  tl.tween(dialIn, 0, { at: dataOut, dur: 0.5, ease: ease.move });
  tl.tween(cam, { x: 840, y: 360, k: 0.82 }, { at: voice.on(7, 'Every step') - 0.1, dur: 1.2, ease: ease.move });
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: voice.on(7, 'Every step') - 0.1, dur: voice.after(7, 'examples') - voice.on(7, 'Every step'), ease: (u) => u });
  const costTag = tl.channel('costTag', 0);
  tl.tween(costTag, 1, { at: voice.on(7, 'honest') - 0.1, dur: 0.6, ease: ease.enter });

  // line 8: charge by examples read; the story flips
  const l8 = voice.at(8);
  tl.tween(cards, 0, { at: l8, dur: 0.6, ease: ease.move });
  tl.tween(costTag, 0, { at: l8, dur: 0.6, ease: ease.move });
  const panel = tl.channel('panel', 0);
  tl.tween(panel, 1, { at: l8 + 0.3, dur: 0.7, ease: ease.enter });
  const pbox = tl.channel<Box>('pbox', PANEL_R);
  const budgetTag = tl.channel('budgetTag', 0);
  tl.tween(budgetTag, 1, { at: voice.on(8, 'Charge') , dur: 0.6, ease: ease.enter });
  const reset = tl.channel('reset', 0); // runners slide back to the start for the budget runs
  tl.tween(reset, 1, { at: l8, dur: 0.9, ease: ease.move });
  const ex = tl.channel('ex', 0);
  const exGo = voice.on(8, 'each run');
  tl.tween(ex, 60, { at: exGo, dur: voice.on(8, 'still') - exGo, ease: (u) => u });
  tl.tween(ex, 64, { at: voice.on(8, 'very first') - 0.1, dur: voice.end(8) - voice.on(8, 'very first') + 0.1, ease: (u) => u });
  const dom = tl.channel('dom', 128);
  const flips = tl.channel('flips', 0);
  tl.tween(flips, 1, { at: voice.on(8, 'race ahead') - 0.1, dur: 0.6, ease: ease.enter });
  const firstMove = tl.channel('firstMove', 0);
  tl.tween(firstMove, 1, { at: voice.on(8, 'very first') - 0.1, dur: 0.6, ease: ease.enter });

  // line 9: batch 8 between; a sketch of the critical batch size
  tl.tween(ex, 640, { at: voice.at(9), dur: voice.after(9, 'between') - voice.at(9) + 0.4, ease: ease.move });
  tl.tween(dom, 640, { at: voice.at(9), dur: voice.after(9, 'between') - voice.at(9) + 0.4, ease: ease.move });
  tl.tween(firstMove, 0, { at: voice.at(9), dur: 0.4, ease: ease.move });
  tl.tween(flips, 0, { at: voice.at(9), dur: 0.4, ease: ease.move });
  const sketchAt = voice.on(9, 'Big') - 0.3;
  const mapOut = tl.channel('mapOut', 0);
  tl.tween(mapOut, 1, { at: sketchAt, dur: 0.6, ease: ease.move });
  tl.tween(panel, 0, { at: sketchAt, dur: 0.6, ease: ease.move });
  tl.tween(budgetTag, 0, { at: sketchAt, dur: 0.6, ease: ease.move });
  const axis = tl.channel('axis', 0);
  tl.tween(axis, 0.55, { at: sketchAt + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(axis, 1, { at: voice.on(9, 'far larger') - 0.1, dur: 1.0, ease: ease.move });
  const gpu = tl.channel('gpu', 0);
  tl.tween(gpu, 1, { at: voice.on(9, 'GPU') - 0.1, dur: 0.6, ease: ease.enter });
  const crit = tl.channel('crit', 0);
  tl.tween(crit, 1, { at: voice.on(9, 'critical') - 0.1, dur: 1.0, ease: ease.draw });
  const few = tl.channel('few', 0);
  tl.tween(few, 1, { at: voice.on(9, 'few steps') - 0.1, dur: 0.6, ease: ease.enter });
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.on(9, 'grows') - 0.1, dur: 1.0, ease: ease.move });
  const sketchOn = tl.channel('sketchOn', 1);
  const l10 = Math.max(voice.at(10), voice.on(9, 'grows') + 1.0);
  tl.tween(sketchOn, 0, { at: l10, dur: 0.5, ease: ease.move });

  // line 10: a dial, not a virtue
  const bdial = tl.channel('bdial', 0);
  tl.tween(bdial, 1, { at: l10 + 0.4, dur: 0.6, ease: ease.enter });
  const bval = tl.channel('bval', 1);
  tl.tween(bval, 64, { at: voice.on(10, 'dial') - 0.1, dur: 1.4, ease: ease.move });
  const noiseR = tl.channel('noiseR', 0);
  tl.tween(noiseR, 1, { at: voice.on(10, 'square root') - 0.1, dur: 1.0, ease: ease.move });
  const costR = tl.channel('costR', 0);
  tl.tween(costR, 1, { at: voice.on(10, 'charges') - 0.1, dur: 1.2, ease: ease.move });
  const l11 = voice.at(11);
  for (const c of [bdial, noiseR, costR]) tl.tween(c, 0, { at: l11 + 0.4, dur: 0.6, ease: ease.move });

  // line 11: loss against examples read, large
  tl.set(pbox, PANEL_BIG, l11 + 0.4);
  tl.tween(panel, 1, { at: l11 + 0.6, dur: 0.8, ease: ease.enter });
  const tagSmall = tl.channel('tagSmall', 0);
  tl.tween(tagSmall, 1, { at: voice.on(11, 'more of the data') - 0.1, dur: 0.6, ease: ease.enter });
  const tagLarge = tl.channel('tagLarge', 0);
  tl.tween(tagLarge, 1, { at: voice.on(11, 'trade') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, flow, cam, dataIn, pts, line, kSlope, kInt, wiggle, box, mapIn, dot, loop, height, best, fan, tugs, mean, fanOut, mini, gap,
    cloud, morph, ring, runners, sameStart, dialIn, sizeHi, race, raceTag, lineFollow, hi, cards, costTag, panel, pbox, budgetTag,
    reset, ex, dom, flips, firstMove, mapOut, axis, gpu, crit, few, grow, sketchOn, bdial, bval, noiseR, costR, tagSmall, tagLarge,
  };
}
const scene = buildScene();

/** where run k stands after `e` examples of the equal-budget runs */
const budgetAt = (k: number, e: number): Pt => {
  const b = SIZES[k];
  const step = Math.min(BUDGET[k].pts.length - 1, Math.floor(e / b + 1e-9));
  return BUDGET[k].pts[step];
};
const lossCurve = (k: number, upto: number, X: (e: number) => number, Y: (l: number) => number) => {
  const b = SIZES[k];
  const run = BUDGET[k];
  let d = `M${X(0).toFixed(1)},${Y(run.loss[0]).toFixed(1)}`;
  const steps = Math.min(run.loss.length - 1, Math.floor(upto / b + 1e-9));
  for (let s = 1; s <= steps; s++) {
    d += `L${X(s * b).toFixed(1)},${Y(run.loss[s - 1]).toFixed(1)}L${X(s * b).toFixed(1)},${Y(run.loss[s]).toFixed(1)}`;
  }
  d += `L${X(upto).toFixed(1)},${Y(run.loss[steps]).toFixed(1)}`;
  return d;
};

/** three label heights pushed apart to at least 26px, keeping their order */
function spread3(ys: number[]): number[] {
  const idx = [0, 1, 2].sort((a, b) => ys[a] - ys[b]);
  const out = [...ys];
  for (let j = 1; j < 3; j++) out[idx[j]] = Math.max(out[idx[j]], out[idx[j - 1]] + 30);
  return out;
}

function Cards({ x, n, shown, color, bottom = 470, w = 84 }: { x: number; n: number; shown: number; color: string; bottom?: number; w?: number }) {
  const k = Math.min(n, Math.floor(shown * n + 1e-6));
  return (
    <g>
      {Array.from({ length: k }, (_, i) => (
        <rect key={i} x={x - w / 2} y={bottom - (i + 1) * 4.4} width={w} height={3.4} rx={1.5} fill={color} opacity={0.92} />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const flow = g(scene.flow);
  const cam = g(scene.cam);
  const view = viewOf(cam);
  const mapIn = g(scene.mapIn);
  const mapOp = 1 - g(scene.mapOut);
  const ringsS = RINGS_W.map((r) => r.map(view));
  const paths = ringsS.map(ringPath);
  const center = view([W_STAR, C_STAR]);
  const startS = view(START);

  // the dot: the current line on the map
  const loop = g(scene.loop);
  const la = 2 * Math.PI * loop;
  const dotW: Pt = [START[0] + 0.32 * Math.sin(la), START[1] + 0.26 * (1 - Math.cos(la)) * -1];
  const dotS = view(dotW);

  // runners
  const race = g(scene.race);
  const reset = g(scene.reset);
  const ex = g(scene.ex);
  const runPos = (k: number): Pt => {
    const r = RACE[k].pts;
    const p = along(r, race);
    if (s.t < voice.at(8)) return p;
    const end = r[r.length - 1];
    if (reset < 1) {
      const u = smooth(reset);
      return [lerp(end[0], START[0], u), lerp(end[1], START[1], u)];
    }
    return budgetAt(k, ex);
  };
  const runners = g(scene.runners);
  const lineW: Pt = g(scene.lineFollow) > 0.5 ? runPos(2) : dotW;

  // data plot
  const b = g(scene.box);
  const dataIn = g(scene.dataIn);
  const big = clamp01((b.x1 - b.x0 - 280) / 600);
  const DX = (x: number) => b.x0 + ((x + 2.1) / 4.2) * (b.x1 - b.x0);
  const DYp = (y: number) => b.y0 + ((y - DY0) / (DY1 - DY0)) * (b.y1 - b.y0);
  const ptsU = g(scene.pts);
  const fanU = g(scene.fan);
  const nFan = fanU * N;
  // order the tugs from left to right in the data, so the spray sweeps
  const lineU = g(scene.line);
  const wig = Math.sin(Math.PI * 2 * g(scene.wiggle)) * 0.25 * (1 - big * 0) * (g(scene.wiggle) < 1 ? 1 : 0);
  const lw = lineW[0] + wig;
  const lc = lineW[1];

  // fan / mean / minibatch arrows (map space)
  const arrowEnd = (gv: Pt, len = ARROW_K): Pt => {
    const tipW: Pt = [START[0] - len * gv[0], START[1] - len * gv[1]];
    return view(tipW);
  };
  const capEnd = (gv: Pt): Pt => {
    const e = arrowEnd(gv);
    const dx = e[0] - startS[0];
    const dy = e[1] - startS[1];
    const L = Math.hypot(dx, dy);
    const cap = 230 * cam.k;
    if (L <= cap) return e;
    return [startS[0] + (dx / L) * cap, startS[1] + (dy / L) * cap];
  };
  const fanOut = g(scene.fanOut);
  const meanU = g(scene.mean);
  const miniU = g(scene.mini);
  const meanEnd = arrowEnd(G_BAR);
  const miniEnd = arrowEnd(G_MINI);

  // noise cloud of 400 estimates around the true tip
  const cloud = g(scene.cloud);
  const morph = g(scene.morph);
  const mi = Math.min(1, Math.floor(morph));
  const mu = smooth(morph - mi);
  const estAt = (k: number): Pt => {
    const a = SPREAD[mi].est[k];
    const c = SPREAD[Math.min(2, mi + 1)].est[k];
    const gv: Pt = [lerp(a[0], c[0], mu), lerp(a[1], c[1], mu)];
    return arrowEnd(gv);
  };
  const pxW = SXW * ARROW_K * cam.k;
  const pxC = SYC * ARROW_K * cam.k;

  // loss panel
  const pb = g(scene.pbox);
  const panel = g(scene.panel);
  const dom = g(scene.dom);
  const PX = (e: number) => pb.x0 + ((pb.x1 - pb.x0) * Math.min(e, dom)) / dom;
  const PY = (l: number) => pb.y0 + ((pb.y1 - pb.y0) * l) / (L0 * 1.05);
  const exShown = s.t >= voice.at(11) ? 640 : ex;
  const headYs = [0, 1, 2].map((k) => PY(BUDGET[k].loss[Math.min(BUDGET[k].loss.length - 1, Math.floor(Math.min(exShown, dom) / SIZES[k] + 1e-9))]) + 8);
  const endYs = [0, 1, 2].map((k) => PY(BUDGET[k].loss[BUDGET[k].loss.length - 1]) + 8);

  // sketch of the critical batch size (log axis 1 … 8,000)
  const axis = g(scene.axis);
  const AXL = 180;
  const AXR = 1100;
  const AXY = 440;
  const lx = (B: number) => AXL + ((AXR - AXL) * Math.log10(B)) / Math.log10(8000);
  const crit = g(scene.crit);
  const bc = Math.pow(10, lerp(Math.log10(64), Math.log10(900), smooth(g(scene.grow))));
  const ly = (v: number) => AXY - 260 * Math.min(1, Math.log10(v) / 1.2);
  const curve = (f: (B: number) => number) => {
    let d = '';
    for (let k = 0; k <= 80; k++) {
      const B = Math.pow(10, (Math.log10(8000) * k) / 80);
      d += `${k ? 'L' : 'M'}${lx(B).toFixed(1)},${ly(f(B)).toFixed(1)}`;
    }
    return d;
  };

  const bdial = g(scene.bdial);
  const bval = g(scene.bval);

  return (
    <>
      <Backdrop id={ID} cx={center[0]} cy={center[1]} />
      <MarbleDefs id={`${ID}-b0`} color={RUN_C[0]} />
      <MarbleDefs id={`${ID}-b1`} color={RUN_C[1]} />
      <MarbleDefs id={`${ID}-b2`} color={RUN_C[2]} />

      {/* the map */}
      <g opacity={mapOp}>
        <Bowl rings={ringsS} paths={paths} center={center} reveal={mapIn} flow={flow * 5} opacity={Math.min(1, mapIn * 2)} beads={8} />
        <Txt x={center[0] + 24} y={center[1] + 50} size={28} anchor="start" opacity={g(scene.best)}>
          {`best fit: slope ${fmt2(W_STAR)}, intercept ${fmt2(C_STAR)}`}
        </Txt>
        <Txt x={center[0] + 30} y={center[1] - 150} size={30} color={BOWL_HI} opacity={g(scene.height)}>
          height = average mistake
        </Txt>
        <Txt x={760} y={600 - 30} size={24} color={SOFT} anchor="middle" opacity={Math.min(1, mapIn * 2) * (1 - big) * (1 - clamp01(fanU * 3))}>
          slope →
        </Txt>
        <Txt x={60} y={330} size={24} color={SOFT} opacity={Math.min(1, mapIn * 2) * (1 - big) * (1 - clamp01(fanU * 3))}>
          ↑ intercept
        </Txt>

        {/* 64 tugs from the dot: each point's own downhill direction */}
        {nFan > 0 && fanOut < 2 &&
          FAN.map((gv, i) => {
            const u = clamp01(nFan - i);
            if (u <= 0) return null;
            const inMini = MINI.includes(i);
            const op = inMini ? 1 : 1 - fanOut;
            if (op <= 0.01) return null;
            const e = capEnd(gv);
            return (
              <line key={i} x1={startS[0]} y1={startS[1]} x2={lerp(startS[0], e[0], u)} y2={lerp(startS[1], e[1], u)} stroke={inMini && fanOut > 0 ? MOM : '#ffe7a8'} strokeWidth={inMini && fanOut > 0 ? 3 : 2} opacity={op * 0.85} strokeLinecap="round" />
            );
          })}
        <Txt x={startS[0] - 30} y={startS[1] - 120} size={30} anchor="end" opacity={g(scene.tugs)}>
          {`${Math.min(N, Math.floor(nFan + 1e-6))} points → ${Math.min(N, Math.floor(nFan + 1e-6))} tugs`}
        </Txt>
        <Arrow x1={startS[0]} y1={startS[1]} x2={meanEnd[0]} y2={meanEnd[1]} color={INK} width={8} head={22} grow={meanU} opacity={Math.min(1, meanU * 3)} />
        <Txt x={meanEnd[0] - 10} y={meanEnd[1] + 60} size={28} anchor="end" opacity={meanU * (s.t < voice.at(4) ? 1 : 0)}>
          true gradient = average of all 64
        </Txt>
        <Arrow x1={startS[0]} y1={startS[1]} x2={miniEnd[0]} y2={miniEnd[1]} color={MOM} width={6} head={18} grow={miniU} opacity={Math.min(1, miniU * 3)} />
        <Txt x={miniEnd[0] + 20} y={miniEnd[1] - 34} size={28} color={MOM} opacity={miniU}>
          minibatch = average of 8
        </Txt>
        {g(scene.gap) > 0 && (
          <g opacity={g(scene.gap)}>
            <line x1={meanEnd[0]} y1={meanEnd[1]} x2={miniEnd[0]} y2={miniEnd[1]} stroke={NOISE} strokeWidth={5} strokeLinecap="round" />
            <Txt x={Math.max(meanEnd[0], miniEnd[0]) + 30} y={(meanEnd[1] + miniEnd[1]) / 2 + 30} size={28} color={NOISE}>
              leftover noise
            </Txt>
          </g>
        )}

        {/* 400 batch estimates around the true tip, then measured rings */}
        {cloud > 0 &&
          SPREAD[0].est.map((_, k) => {
            const p = estAt(k);
            return <circle key={k} cx={p[0]} cy={p[1]} r={2.6} fill={NOISE} opacity={0.7 * cloud} />;
          })}
        <Txt x={meanEnd[0] + 30} y={meanEnd[1] - 190} size={28} color={NOISE} opacity={cloud}>
          {['400 batches of 1', '400 batches of 8', '400 batches of 64'][Math.round(morph)]}
        </Txt>
        {SPREAD.map((sp, i) => {
          const u = g(scene.ring[i]);
          if (u <= 0.002) return null;
          const rx = sp.sw * pxW;
          const ry = sp.sc * pxC;
          const lyy = meanEnd[1] - 120 + i * 46;
          const lxx = meanEnd[0] + 240;
          return (
            <g key={i} opacity={u}>
              <ellipse cx={meanEnd[0]} cy={meanEnd[1]} rx={rx * smooth(u)} ry={ry * smooth(u)} fill={NOISE} fillOpacity={0.07} stroke={HALO} strokeWidth={8} />
              <ellipse cx={meanEnd[0]} cy={meanEnd[1]} rx={rx * smooth(u)} ry={ry * smooth(u)} fill="none" stroke={[NOISE, '#ff9fb3', '#ffd6df'][i]} strokeWidth={4} />
              <line x1={meanEnd[0] + rx} y1={meanEnd[1]} x2={lxx - 10} y2={lyy - 8} stroke={SOFT} strokeWidth={1.5} opacity={0.7} />
              <Txt x={lxx} y={lyy} size={28} color={[NOISE, '#ff9fb3', '#ffd6df'][i]}>
                {`batch ${sp.b}: spread ${fmt2(sp.sw)}`}
              </Txt>
            </g>
          );
        })}
        <Txt x={meanEnd[0] + 240} y={meanEnd[1] + 30} size={22} color={DIM} opacity={g(scene.ring[0])}>
          400 batches each (an example)
        </Txt>

        {/* the runners */}
        {runners > 0 &&
          [0, 1, 2].map((k) => {
            const r = RACE[k].pts;
            const trailUpto = s.t < voice.at(8) ? race : 0;
            let d = '';
            const last = Math.floor(trailUpto);
            for (let i = 0; i <= last; i++) {
              const q = view(r[i]);
              d += `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`;
            }
            if (trailUpto > last) {
              const q = view(along(r, trailUpto));
              d += `L${q[0].toFixed(1)},${q[1].toFixed(1)}`;
            }
            const trailOp = s.t < voice.at(8) ? 1 : 1 - smooth(reset);
            return d && trailOp > 0 ? <path key={k} d={d} fill="none" stroke={RUN_C[k]} strokeWidth={k === 2 ? 4 : 3} strokeLinejoin="round" opacity={0.9 * trailOp} /> : null;
          })}
        {runners > 0 &&
          [0, 1, 2].map((k) => {
            const p = view(runPos(k));
            const off = s.t < voice.at(6) ? [(k - 1) * 30, (k - 1) * 0] : [0, 0];
            const hiU = s.t >= scene.hi[k] && s.t < scene.hi[k] + 4 ? 1 : 0;
            const sz = g(scene.sizeHi);
            const pulse = clamp01(sz * 3 - k) * (1 - clamp01(sz * 3 - k - 1));
            const lo = [[-24, 8], [0, -32], [22, 36]][k];
            const lx2 = p[0] + off[0] * runners + lo[0];
            const ly2 = p[1] + off[1] + lo[1];
            return (
              <g key={k}>
                <Marble id={`${ID}-b${k}`} x={p[0] + off[0] * runners} y={p[1] + off[1]} r={12 + 3 * hiU} opacity={Math.min(1, runners * 2)} />
                <Txt x={lx2} y={ly2} size={26 + 6 * (hiU + pulse)} color={RUN_C[k]} anchor={k === 0 ? 'end' : k === 1 ? 'middle' : 'start'} opacity={Math.min(1, runners * 2) * mapOp * (s.t < voice.at(8) ? 1 : 0)}>
                  {`batch ${SIZES[k]}`}
                </Txt>
              </g>
            );
          })}
        <Txt x={startS[0] - 20} y={startS[1] + 64} size={26} color={SOFT} anchor="middle" opacity={g(scene.sameStart)}>
          same start
        </Txt>

        {/* the single dot of lines 1–4 */}
        <Marble id={`${ID}-b0`} x={dotS[0]} y={dotS[1]} r={13} opacity={g(scene.dot)} />
        <Txt x={dotS[0] - 24} y={dotS[1] - 22} size={28} color={BALL} anchor="end" opacity={g(scene.dot) * (s.t < voice.at(2) ? 1 : 0)}>
          this line
        </Txt>
      </g>

      {/* the data: 64 points and the current line */}
      {dataIn > 0 && (
        <g opacity={dataIn}>
          <rect x={b.x0 - 18} y={b.y1 - 14} width={b.x1 - b.x0 + 36} height={b.y0 - b.y1 + 28} rx={14} fill={HALO} opacity={0.35 + 0.5 * (1 - big)} stroke="#334155" strokeWidth={1.5} strokeOpacity={1 - big} />
          <line x1={DX(-2.1)} y1={DYp(0)} x2={DX(2.1)} y2={DYp(0)} stroke="#475569" strokeWidth={1.5} />
          <line x1={DX(0)} y1={b.y0} x2={DX(0)} y2={b.y1} stroke="#475569" strokeWidth={1.5} />
          {DATA_X.map((x, i) => {
            const u = stag(ptsU, i, N, 6);
            if (u <= 0) return null;
            const lit = nFan > i && nFan < i + 6 && fanOut < 0.5;
            return <circle key={i} cx={DX(x)} cy={DYp(DATA_Y[i])} r={(lit ? 2.2 : 1) * lerp(3.4, 6, big) * u} fill={lit ? '#ffe7a8' : '#cbd5e1'} opacity={0.9} />;
          })}
          {lineU > 0 && (
            <line
              x1={DX(-2.1)}
              y1={DYp(lw * -2.1 + lc)}
              x2={DX(lerp(-2.1, 2.1, lineU))}
              y2={DYp(lw * lerp(-2.1, 2.1, lineU) + lc)}
              stroke={BALL}
              strokeWidth={lerp(3, 5, big)}
              strokeLinecap="round"
            />
          )}
          {g(scene.kInt) > 0 && (
            <g opacity={g(scene.kInt)}>
              <circle cx={DX(0)} cy={DYp(lc)} r={14} fill="none" stroke={INK} strokeWidth={4} />
              <Txt x={DX(0) - 24} y={DYp(lc) - 18} size={32} anchor="end">
                intercept
              </Txt>
            </g>
          )}
          {g(scene.kSlope) > 0 && (
            <g opacity={g(scene.kSlope)}>
              <circle cx={DX(1.6)} cy={DYp(lw * 1.6 + lc)} r={14} fill="none" stroke={INK} strokeWidth={4} />
              <Txt x={DX(1.6) + 22} y={DYp(lw * 1.6 + lc) - 20} size={32}>
                slope
              </Txt>
            </g>
          )}
          <Txt x={b.x0} y={b.y1 - 24} size={lerp(22, 28, big)} color={SOFT} opacity={clamp01(ptsU * 2)}>
            64 points (an example)
          </Txt>
          <Txt x={b.x1} y={b.y0 + 38} size={26} color={BALL} anchor="end" opacity={lineU * big}>
            line: y = slope·x + intercept
          </Txt>
        </g>
      )}

      {/* the race tag and the shared rate */}
      <Txt x={60} y={590 - 30} size={22} color={DIM} opacity={g(scene.raceTag)}>
        60 steps each (an example)
      </Txt>
      <Dial cx={640} cy={112} r={50} max={0.5} value={LR} opacity={g(scene.dialIn)} readout="same η = 0.28" caption="learning rate" />

      {/* line 7: what one step costs, in examples read */}
      {g(scene.cards) > 0 && (
        <g opacity={Math.min(1, g(scene.cards) * 3)}>
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <Cards x={880 + k * 130} n={SIZES[k]} shown={clamp01(g(scene.cards) * 1.2)} color={RUN_C[k]} />
              <Txt x={880 + k * 130} y={500} size={26} color={RUN_C[k]} anchor="middle">
                {`batch ${SIZES[k]}`}
              </Txt>
              <Txt x={880 + k * 130} y={460 - SIZES[k] * 4.4} size={30} color={INK} anchor="middle" weight={700}>
                {`${Math.min(SIZES[k], Math.floor(clamp01(g(scene.cards) * 1.2) * SIZES[k] + 1e-6))}`}
              </Txt>
            </g>
          ))}
          <Txt x={1010} y={70} size={28} anchor="middle">
            1 step of batch 64 = 64 examples
          </Txt>
        </g>
      )}
      <Txt x={1010} y={110} size={30} color={BALL} anchor="middle" opacity={g(scene.costTag)}>
        cost = examples read
      </Txt>

      {/* loss against examples read */}
      {panel > 0 && (
        <g opacity={panel}>
          <rect x={pb.x0 - 50} y={pb.y1 - 50} width={pb.x1 - pb.x0 + 70} height={pb.y0 - pb.y1 + 100} rx={16} fill={HALO} opacity={0.7} />
          <line x1={pb.x0} y1={pb.y0} x2={pb.x1} y2={pb.y0} stroke={SOFT} strokeWidth={2.5} />
          <line x1={pb.x0} y1={pb.y0} x2={pb.x0} y2={pb.y1} stroke={SOFT} strokeWidth={2.5} />
          <Txt x={pb.x0 - 12} y={pb.y1 - 16} size={24} color={SOFT}>
            loss
          </Txt>
          <Txt x={pb.x1} y={pb.y0 + 30} size={24} color={SOFT} anchor="end">
            {`examples read → ${Math.round(dom)}`}
          </Txt>
          {[2, 1, 0].map((k) => (
            <path key={k} d={lossCurve(k, Math.min(exShown, dom), PX, PY)} fill="none" stroke={RUN_C[k]} strokeWidth={k === 0 ? 3 : 4} strokeLinejoin="round" />
          ))}
          {s.t < voice.at(11) &&
            [0, 1, 2].map((k) => {
              const st = Math.min(BUDGET[k].loss.length - 1, Math.floor(Math.min(exShown, dom) / SIZES[k] + 1e-9));
              void st;
              return (
                <Txt key={k} x={Math.min(PX(Math.min(exShown, dom)) + 10, 1128)} y={spread3(headYs)[k]} size={24} color={RUN_C[k]} opacity={k === 2 ? 1 - g(scene.firstMove) : 1}>
                  {`batch ${SIZES[k]}`}
                </Txt>
              );
            })}
          {s.t >= voice.at(11) &&
            [0, 1, 2].map((k) => (
              <Txt key={k} x={PX(640) + 12} y={spread3(endYs)[k]} size={26} color={RUN_C[k]}>
                {`batch ${SIZES[k]}`}
              </Txt>
            ))}
          <Txt x={PX(0) + 30} y={PY(L0) + 34} size={26} color={ADAM} opacity={g(scene.firstMove)}>
            batch 64: still on its first step
          </Txt>
          <Txt x={PX(16)} y={PY(L0 * 0.62)} size={28} color={BALL} opacity={g(scene.flips)}>
            batch 1 races ahead
          </Txt>
          <Txt x={PX(30)} y={PY(L0 * 0.86)} size={30} color={BALL} opacity={g(scene.tagSmall)}>
            small batch: more progress per example
          </Txt>
          <Txt x={PX(150)} y={PY(L0 * 0.68)} size={30} color={ADAM} opacity={g(scene.tagLarge)}>
            large batch: fewer steps
          </Txt>
        </g>
      )}
      <Txt x={1010} y={68} size={26} anchor="middle" opacity={g(scene.budgetTag)}>
        640 examples each
      </Txt>
      <Txt x={1010} y={100} size={26} color={SOFT} anchor="middle" opacity={g(scene.budgetTag)}>
        640 × 1 = 80 × 8 = 10 × 64
      </Txt>

      {/* line 9: a sketch of the critical batch size */}
      {axis > 0 && g(scene.sketchOn) > 0 && (
        <g opacity={g(scene.sketchOn)}>
          <line x1={AXL} y1={AXY} x2={lerp(AXL, AXR, axis)} y2={AXY} stroke={SOFT} strokeWidth={3} />
          {[1, 8, 64, 8000].map((B) =>
            lx(B) <= lerp(AXL, AXR, axis) + 1 ? (
              <g key={B}>
                <line x1={lx(B)} y1={AXY} x2={lx(B)} y2={AXY + 10} stroke={SOFT} strokeWidth={3} />
                <Txt x={lx(B)} y={AXY + 40} size={26} color={SOFT} anchor="middle">
                  {B === 8000 ? '8,000' : `${B}`}
                </Txt>
              </g>
            ) : null,
          )}
          <Txt x={AXL} y={AXY + 80} size={26} color={SOFT} opacity={axis}>
            batch size
          </Txt>
          <Txt x={AXR} y={AXY + 80} size={22} color={DIM} anchor="end" opacity={axis}>
            a sketch, not data
          </Txt>
          {axis > 0.99 && (
            <g opacity={clamp01((axis - 0.99) * 100)}>
              <line x1={lx(8000)} y1={AXY} x2={lx(8000)} y2={AXY - 340} stroke={INK} strokeWidth={3} />
              <path d={`M${lx(8000)},${AXY - 340} l-60,15 l60,15 Z`} fill={BALL} />
              <Txt x={lx(8000) - 72} y={AXY - 336} size={28} anchor="end">
                ImageNet: batches of 8,000
              </Txt>
            </g>
          )}
          {g(scene.gpu) > 0 && (
            <g opacity={g(scene.gpu)}>
              <rect x={lx(8000) + 22} y={AXY - 260} width={64} height={64} rx={8} fill={RIGHT} opacity={0.95} />
              {[0, 1, 2, 3].map((i) => (
                <g key={i}>
                  <line x1={lx(8000) + 14} y1={AXY - 249 + i * 14} x2={lx(8000) + 22} y2={AXY - 249 + i * 14} stroke={RIGHT} strokeWidth={3} />
                  <line x1={lx(8000) + 86} y1={AXY - 249 + i * 14} x2={lx(8000) + 94} y2={AXY - 249 + i * 14} stroke={RIGHT} strokeWidth={3} />
                </g>
              ))}
              <Txt x={lx(8000) + 54} y={AXY - 220} size={22} color={HALO} anchor="middle" weight={800}>
                GPU
              </Txt>
            </g>
          )}
          {crit > 0 && (
            <g opacity={Math.min(1, crit * 2)}>
              <path d={curve((B) => 1 + bc / B)} fill="none" stroke={BOWL_HI} strokeWidth={5} strokeDasharray={`${2000 * crit} 2000`} />
              <path d={curve((B) => 1 + B / bc)} fill="none" stroke={NOISE} strokeWidth={5} strokeDasharray={`${2000 * crit} 2000`} />
              <Txt x={lx(1.3)} y={ly(10) - 16} size={28} color={BOWL_HI}>
                steps needed
              </Txt>
              <Txt x={Math.min(lx(bc * 4) + 14, 990)} y={ly(1 + 4) + 34} size={28} color={NOISE}>
                examples needed
              </Txt>
              <line x1={lx(bc)} y1={AXY} x2={lx(bc)} y2={AXY - 250} stroke={INK} strokeWidth={3} strokeDasharray="10 8" />
              <Txt x={lx(bc)} y={AXY - 262} size={30} anchor="middle">
                critical size
              </Txt>
            </g>
          )}
          <Txt x={lx(bc) + 20} y={AXY - 30} size={26} color={SOFT} opacity={g(scene.few) * (1 - g(scene.grow))}>
            past it: few steps saved
          </Txt>
          <Txt x={640} y={AXY + 80} size={28} color={INK} anchor="middle" opacity={g(scene.grow)}>
            moves right as training goes on →
          </Txt>
        </g>
      )}

      {/* line 10: batch size is a dial: the noise ring shrinks as 1/√B, the cost grows as B */}
      {bdial > 0 && (
        <g opacity={bdial}>
          <Dial cx={640} cy={300} r={110} max={64} value={bval} readout={`batch ${Math.round(bval)}`} caption="batch size: a dial, not a virtue" />
          <ellipse cx={250} cy={290} rx={120 / Math.sqrt(bval)} ry={120 / Math.sqrt(bval)} fill={NOISE} fillOpacity={0.12} stroke={NOISE} strokeWidth={4} />
          <Txt x={250} y={140} size={30} color={NOISE} anchor="middle">
            noise
          </Txt>
          <Txt x={250} y={470} size={32} color={NOISE} anchor="middle" opacity={g(scene.noiseR)}>
            batch 64: noise ÷ 8
          </Txt>
          <Cards x={1030} n={64} shown={bval / 64} color={ADAM} bottom={420} w={110} />
          <Txt x={1030} y={140} size={30} color={ADAM} anchor="middle">
            cost
          </Txt>
          <Txt x={1030} y={470} size={32} color={ADAM} anchor="middle" opacity={g(scene.costR)}>
            batch 64: cost × 64
          </Txt>
        </g>
      )}
    </>
  );
}
export const vizScene = () => scene;

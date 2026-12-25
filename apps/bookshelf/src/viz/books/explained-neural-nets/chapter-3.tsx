// Neural Networks, chapter 3: the loss landscape of y = a·sin(b·x) on 40 noisy points (seed 7), drawn as a real heat
// map with real contours. One point on the plane is one curve; the plane rotates onto itself (two deepest valleys);
// and two real gradient-descent walks (rate 0.05, 350 steps) from two starts end in the dent (0.607) and the valley
// (0.072).
import { contours, geoPath } from 'd3';
import { CanvasLayer, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  Arrow,
  CastDefs,
  DATA,
  DIM,
  GREEN_LIT,
  INK,
  Label,
  Plate,
  Ring,
  SOFT,
  TEAL_LIT,
  TROUBLE,
  TRUTH,
  Wire,
  bump,
  clamp,
  fx,
  lerp,
  pathOf,
  serif,
  smooth,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-neural-nets-3';

// ── the data and the loss ──
type P2 = readonly [number, number]; // (a, b)
const N = 40;
const gauss = gaussian(mulberry32(7));
const XS = Array.from({ length: N }, (_, i) => -Math.PI + (2 * Math.PI * i) / (N - 1));
const YS = XS.map((x) => Math.sin(2 * x) + 0.25 * gauss());
const LOSS = (a: number, b: number) => {
  let s = 0;
  for (let i = 0; i < N; i++) {
    const e = YS[i] - a * Math.sin(b * XS[i]);
    s += e * e;
  }
  return s / N;
};
const FD = 1e-4;
const grad = (a: number, b: number): P2 => [(LOSS(a + FD, b) - LOSS(a - FD, b)) / (2 * FD), (LOSS(a, b + FD) - LOSS(a, b - FD)) / (2 * FD)];
const FLAT = LOSS(0, 0); // the flat line y = 0: the mean of y², 0.611

// ── the grid: b across, a up ──
const B0 = -5.2;
const B1 = 5.2;
const A0 = -2.6;
const A1 = 2.6;
const NX = 261;
const NY = 131;
const GRID: number[] = (() => {
  const g = new Array<number>(NX * NY);
  for (let j = 0; j < NY; j++) {
    const a = A1 - ((A1 - A0) * j) / (NY - 1);
    for (let i = 0; i < NX; i++) g[j * NX + i] = LOSS(a, B0 + ((B1 - B0) * i) / (NX - 1));
  }
  return g;
})();
const LMIN = Math.min(...GRID);
const LMAX = Math.max(...GRID);
const tOf = (L: number) => clamp((Math.log(L) - Math.log(LMIN)) / (Math.log(LMAX) - Math.log(LMIN)));
const STOPS: [number, [number, number, number]][] = [
  [0, [3, 22, 26]],
  [0.22, [13, 84, 86]],
  [0.45, [44, 112, 120]],
  [0.62, [104, 104, 140]],
  [0.8, [196, 120, 64]],
  [1, [246, 206, 140]],
];
function heatRGB(t: number): [number, number, number] {
  let k = 0;
  while (k < STOPS.length - 2 && t > STOPS[k + 1][0]) k++;
  const [t0, c0] = STOPS[k];
  const [t1, c1] = STOPS[k + 1];
  const u = clamp((t - t0) / (t1 - t0));
  return [lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u), lerp(c0[2], c1[2], u)];
}
const heatCSS = (t: number) => {
  const [r, g, b] = heatRGB(t);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
};
const LEVELS = [0.1, 0.16, 0.25, 0.4, 0.615, 0.64, 0.68, 0.85, 1.2, 1.7, 2.4, 3.4, 4.8];
const CONTOURS: string[] = (() => {
  const logG = GRID.map((v) => Math.log(v));
  const cs = contours().size([NX, NY]).thresholds(LEVELS.map(Math.log))(logG);
  const path = geoPath();
  return cs.map((c) => path(c) ?? '');
})();
let HEAT: HTMLCanvasElement | null = null;
function heatImage(): HTMLCanvasElement {
  if (HEAT) return HEAT;
  const cv = document.createElement('canvas');
  cv.width = NX;
  cv.height = NY;
  const ctx = cv.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(NX, NY);
    for (let k = 0; k < NX * NY; k++) {
      const [r, g, b] = heatRGB(tOf(GRID[k]));
      img.data[4 * k] = r;
      img.data[4 * k + 1] = g;
      img.data[4 * k + 2] = b;
      img.data[4 * k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  HEAT = cv;
  return cv;
}

// ── landmarks, found numerically ──
function descend(start: P2, steps: number, lr: number): P2[] {
  let [a, b] = start;
  const pts: P2[] = [[a, b]];
  for (let i = 0; i < steps; i++) {
    const [ga, gb] = grad(a, b);
    a -= lr * ga;
    b -= lr * gb;
    pts.push([a, b]);
  }
  return pts;
}
const gridMin = (ok: (a: number, b: number) => boolean): P2 => {
  let best: P2 = [0, 0];
  let bv = Infinity;
  for (let j = 1; j < NY - 1; j++) {
    const a = A1 - ((A1 - A0) * j) / (NY - 1);
    for (let i = 1; i < NX - 1; i++) {
      const b = B0 + ((B1 - B0) * i) / (NX - 1);
      const v = GRID[j * NX + i];
      if (v < bv && ok(a, b)) {
        bv = v;
        best = [a, b];
      }
    }
  }
  const run = descend(best, 400, 0.02);
  return run[run.length - 1];
};
const GLOBAL = gridMin((_, b) => b > 0); // ≈ (1.056, 2.000), 0.073
const MIRROR: P2 = [-GLOBAL[0], -GLOBAL[1]];
// the saddle on the flat ridge a = 0, near b = 1: where ∂L/∂a = 0 along a = 0
const SADDLE: P2 = (() => {
  let lo = 0.5;
  let hi = 1.5;
  const f = (b: number) => XS.reduce((s, x, i) => s + YS[i] * Math.sin(b * x), 0);
  for (let k = 0; k < 60; k++) {
    const m = (lo + hi) / 2;
    if (f(lo) * f(m) <= 0) hi = m;
    else lo = m;
  }
  return [0, (lo + hi) / 2];
})();
// its curvature: the downhill and uphill directions (in a, b)
const SADDLE_DIRS = (() => {
  const h = 0.01;
  const [a, b] = SADDLE;
  const L0 = LOSS(a, b);
  const Laa = (LOSS(a + h, b) - 2 * L0 + LOSS(a - h, b)) / (h * h);
  const Lbb = (LOSS(a, b + h) - 2 * L0 + LOSS(a, b - h)) / (h * h);
  const Lab = (LOSS(a + h, b + h) - LOSS(a + h, b - h) - LOSS(a - h, b + h) + LOSS(a - h, b - h)) / (4 * h * h);
  const tr = Laa + Lbb;
  const det = Laa * Lbb - Lab * Lab;
  const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const vec = (lam: number): P2 => {
    const v: P2 = Math.abs(Lab) > 1e-9 ? [Lab, lam - Laa] : [1, 0];
    const m = Math.hypot(v[0], v[1]);
    return [v[0] / m, v[1] / m];
  };
  return { down: vec(tr / 2 - disc), up: vec(tr / 2 + disc) };
})();
const CRAWL = descend([SADDLE[0] + SADDLE_DIRS.down[0] * 0.02, SADDLE[1] + SADDLE_DIRS.down[1] * 0.02], 40, 0.05);
const STEPS = 350;
const START_BAD: P2 = [-1.8, 3.2];
const START_GOOD: P2 = [1.6, 3.4];
const RUN_BAD = descend(START_BAD, STEPS, 0.05); // → (−0.079, 3.418), 0.607
const RUN_GOOD = descend(START_GOOD, STEPS, 0.05); // → (1.047, 1.988), 0.072
// the dent: where the first walk settles, followed to the bottom
const DENT: P2 = (() => {
  const run = descend(RUN_BAD[STEPS], 3000, 0.05);
  return run[run.length - 1];
})(); // ≈ (−0.088, 3.440), 0.607
const pathAt = (pts: readonly P2[], u: number): P2 => {
  const f = clamp(u) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  const t = f - i;
  return [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)];
};
const L_BAD = LOSS(...RUN_BAD[STEPS]);
const L_GOOD = LOSS(...RUN_GOOD[STEPS]);
const L_GLOBAL = LOSS(...GLOBAL);
const L_DENT = LOSS(...DENT);

// ── layout ──
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface View {
  b0: number;
  b1: number;
  a0: number;
  a1: number;
}
const DP_CENTER: Rect = { x: 200, y: 80, w: 880, h: 420 };
const DP_LEFT: Rect = { x: 44, y: 120, w: 470, h: 300 };
const DP_INSET: Rect = { x: 44, y: 56, w: 256, h: 170 };
const DP_HALF: Rect = { x: 44, y: 96, w: 540, h: 320 };
const PL_HIDDEN: Rect = { x: 900, y: 170, w: 340, h: 170 };
const PL_RIGHT: Rect = { x: 556, y: 120, w: 684, h: 342 };
const PL_STAGE: Rect = { x: 330, y: 56, w: 910, h: 455 };
const PL_HALF: Rect = { x: 620, y: 150, w: 620, h: 310 };
const V_FULL: View = { b0: B0, b1: B1, a0: A0, a1: A1 };
const zoomAt = ([a, b]: P2, k: number): View => {
  const hb = (B1 - B0) / 2 / k;
  const ha = (A1 - A0) / 2 / k;
  const bc = clamp(b, B0 + hb, B1 - hb);
  const ac = clamp(a, A0 + ha, A1 - ha);
  return { b0: bc - hb, b1: bc + hb, a0: ac - ha, a1: ac + ha };
};
const YD = 2.3; // data plot y range ±YD

// ── the timeline ──
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (c: ChannelRef<number>, at: number, dur = 0.5, to = 1) => tl.tween(c, to, { at, dur, ease: ease.enter });
  const off = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });
  const dp = tl.channel<Rect>('dp', DP_CENTER);
  const pl = tl.channel<Rect>('pl', PL_HIDDEN);
  const view = tl.channel<View>('view', V_FULL);
  const ab = tl.channel<{ a: number; b: number }>('ab', { a: 1, b: 1 });
  const toAB = (a: number, b: number, at: number, dur = 0.8) => tl.tween(ab, { a, b }, { at, dur, ease: ease.move });
  const layout = (d: Rect, p: Rect, at: number, dur = 1.1) => {
    tl.tween(dp, d, { at, dur, ease: ease.move });
    tl.tween(pl, p, { at, dur, ease: ease.move });
  };

  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0 — two knobs, a wave, forty noisy points
  const dpO = ch('dpO');
  on(dpO, 0, 0.4);
  const dots = ch('dots');
  tl.tween(dots, 1, { at: 0.1, dur: 1.4, ease: ease.linear });
  const curveIn = ch('curveIn');
  tl.tween(curveIn, 1, { at: voice.on(0, 'model'), dur: 1.0, ease: ease.draw });
  const formula = ch('formula');
  on(formula, voice.on(0, 'two knobs'));
  const aGuide = ch('aGuide');
  on(aGuide, voice.on(0, 'height'));
  toAB(1.7, 1, voice.on(0, 'height'), 0.6);
  toAB(0.55, 1, voice.on(0, 'wave') - 0.1, 0.7);
  toAB(1, 1, voice.on(0, 'the other') - 0.2, 0.5);
  const bLbl = ch('bLbl');
  on(bLbl, voice.on(0, 'fast'));
  toAB(1, 2.6, voice.on(0, 'how fast'), 0.6);
  toAB(1, 1, voice.on(0, 'wiggles') + 0.4, 0.7);
  off(aGuide, voice.on(0, 'the other'));
  const ptsLbl = ch('ptsLbl');
  on(ptsLbl, voice.on(0, 'these'));
  const ptsPulse = ch('ptsPulse');
  tl.tween(ptsPulse, 1, { at: voice.on(0, 'noisy'), dur: 1.0, ease: ease.linear });
  off(ptsLbl, voice.at(2));

  // line 1 — one point in a plane is one curve
  layout(DP_LEFT, PL_RIGHT, voice.on(1, 'Every'), 1.2);
  const plO = ch('plO');
  on(plO, voice.on(1, 'Every') + 0.3, 0.8);
  const probe = ch('probe');
  tl.tween(probe, 1, { at: voice.on(1, 'one point'), dur: 0.5, ease: ease.pop });
  const tie = ch('tie');
  on(tie, voice.on(1, 'point'));
  toAB(0.5, 1, voice.on(1, 'Slide'), 0.7);
  toAB(1, 2, voice.on(1, 'curve follows'), 0.8);
  toAB(-0.1, 3.4, voice.on(1, 'follows') + 0.6, 1.0);
  const oneOne = ch('oneOne');
  on(oneOne, voice.on(1, 'one point#2'));
  off(oneOne, voice.at(2) + 0.3);

  // line 2 — whiskers, squares, the loss
  const whisk = ch('whisk');
  tl.tween(whisk, 1, { at: voice.on(2, 'whiskers'), dur: 0.9, ease: ease.enter });
  const sq = ch('sq');
  tl.tween(sq, 1, { at: voice.on(2, 'Squaring'), dur: 0.6, ease: ease.move });
  const fly = ch('fly');
  tl.tween(fly, 1, { at: voice.on(2, 'averaging'), dur: 1.0, ease: ease.move });
  const lossNum = ch('lossNum');
  tl.tween(lossNum, 1, { at: voice.on(2, 'single number'), dur: 0.5, ease: ease.pop });
  toAB(0.35, 3.15, voice.on(2, 'the loss') + 0.3, 0.8);
  toAB(-0.1, 3.4, voice.end(2) + 0.2, 0.8);
  tl.tween(whisk, 0, { at: voice.on(2, 'averaging'), dur: 0.5, ease: ease.move });
  const missLbl = ch('missLbl');
  on(missLbl, voice.on(2, 'measure'));
  off(missLbl, voice.at(3));

  // line 3 — colour the plane; the landscape takes the stage
  const wash = ch('wash');
  tl.tween(wash, 1, { at: voice.on(3, 'color'), dur: 1.9, ease: ease.enter });
  const bar = ch('bar');
  on(bar, voice.on(3, 'number'));
  const title = ch('title');
  on(title, voice.on(3, 'loss landscape'));
  off(title, voice.at(4));
  layout(DP_INSET, PL_STAGE, voice.on(3, 'terrain'), 1.2);
  off(lossNum, voice.on(3, 'terrain'));
  off(probe, voice.on(3, 'terrain'));
  off(tie, voice.on(3, 'terrain'));
  const contourO = ch('contourO');
  on(contourO, voice.on(3, 'number'), 1.0);

  // line 4 — not a bowl: ripples
  const bowl = ch('bowl');
  tl.tween(bowl, 1, { at: voice.on(4, 'smooth bowl'), dur: 0.9, ease: ease.draw });
  const slice = ch('slice');
  tl.tween(slice, 1, { at: voice.on(4, 'surface ripples') - 0.1, dur: 1.4, ease: ease.draw });
  const glowC = ch('glowC');
  tl.tween(glowC, 1, { at: voice.on(4, 'ripples'), dur: 1.6, ease: ease.linear });
  const notBowl = ch('notBowl');
  on(notBowl, voice.on(4, 'smooth bowl'));
  const manyDips = ch('manyDips');
  on(manyDips, voice.on(4, 'ripples'));
  off(bowl, voice.end(4) + 0.2);
  off(slice, voice.end(4) + 0.2);
  off(notBowl, voice.end(4) + 0.2);
  off(manyDips, voice.end(4) + 0.2);

  // line 5 — a saddle
  tl.tween(view, zoomAt(SADDLE, 2), { at: voice.at(5), dur: 1.4, ease: ease.move });
  const sad = ch('sad');
  on(sad, voice.on(5, 'flat'));
  const sadTxt = ch('sadTxt');
  on(sadTxt, voice.on(5, 'no valley'));
  const down = ch('down');
  tl.tween(down, 1, { at: voice.on(5, 'downhill'), dur: 0.7, ease: ease.enter });
  const up = ch('up');
  tl.tween(up, 1, { at: voice.on(5, 'uphill'), dur: 0.7, ease: ease.enter });
  const sadName = ch('sadName');
  on(sadName, voice.on(5, 'saddle'));
  const crawl = ch('crawl');
  on(crawl, voice.on(5, 'gradients'), 0.3);
  const crawlP = ch('crawlP');
  tl.tween(crawlP, 1, { at: voice.on(5, 'gradients'), dur: voice.end(5) + 1.0 - voice.on(5, 'gradients'), ease: ease.linear });
  for (const c of [sad, sadTxt, down, up, sadName, crawl]) off(c, voice.at(6));

  // line 6 — the dent, a local minimum
  tl.tween(view, zoomAt(DENT, 2), { at: voice.on(6, 'over here'), dur: 1.3, ease: ease.move });
  toAB(DENT[0], DENT[1], voice.on(6, 'over here'), 1.0);
  const dent = ch('dent');
  tl.tween(dent, 1, { at: voice.on(6, 'shallow dent'), dur: 0.5, ease: ease.pop });
  const dentName = ch('dentName');
  on(dentName, voice.on(6, 'local minimum'));
  const gauge = ch('gauge');
  tl.tween(gauge, 1, { at: voice.on(6, 'real valley'), dur: 0.9, ease: ease.move });
  off(dent, voice.at(7));
  off(dentName, voice.at(7));
  off(gauge, voice.at(7));

  // line 7 — the symmetry: two deepest valleys, one curve
  tl.tween(view, V_FULL, { at: voice.at(7), dur: 1.2, ease: ease.move });
  toAB(GLOBAL[0], GLOBAL[1], voice.at(7), 1.0);
  const gRing = ch('gRing');
  tl.tween(gRing, 1, { at: voice.on(7, 'symmetry'), dur: 0.5, ease: ease.pop });
  const rot = ch('rot');
  tl.tween(rot, 1, { at: voice.on(7, 'flip'), dur: 1.6, ease: ease.move });
  tl.set(rot, 0, voice.on(7, 'flip') + 1.62);
  const swapped = ch('swapped');
  tl.set(swapped, 1, voice.on(7, 'flip') + 1.62);
  const gRing2 = ch('gRing2');
  tl.tween(gRing2, 1, { at: voice.on(7, 'twice'), dur: 0.5, ease: ease.pop });
  const coords = ch('coords');
  on(coords, voice.on(7, 'Two deepest'));
  const twin = ch('twin');
  on(twin, voice.on(7, 'same curve'));
  const sameLbl = ch('sameLbl');
  on(sameLbl, voice.on(7, 'same curve'));
  for (const c of [gRing, gRing2, coords, twin, sameLbl]) off(c, voice.at(8) - 0.1);

  // line 8 — a ball, rolled by gradient descent, into the dent
  const ball1 = ch('ball1');
  tl.tween(ball1, 1, { at: voice.on(8, 'drop'), dur: 0.7, ease: ease.enter });
  const start1 = ch('start1');
  on(start1, voice.on(8, 'ball'));
  const run1 = ch('run1');
  tl.tween(run1, 1, { at: voice.on(8, 'gradient'), dur: voice.on(8, 'stays') - voice.on(8, 'gradient'), ease: ease.linear });
  const steps = ch('steps');
  on(steps, voice.on(8, 'gradient'));
  off(steps, voice.at(9));
  off(start1, voice.at(9));
  // the same dent ring as line 6, back where the ball comes to rest
  const dent2 = ch('dent2');
  tl.tween(dent2, 1, { at: voice.on(8, 'shallow dent'), dur: 0.5, ease: ease.pop });
  off(dent2, voice.at(10));

  // line 9 — look left: barely better than a flat line
  layout(DP_HALF, PL_HALF, voice.on(9, 'Look'), 1.1);
  const flat = ch('flat');
  tl.tween(flat, 1, { at: voice.on(9, 'barely'), dur: 0.8, ease: ease.draw });
  const nums = ch('nums');
  on(nums, voice.on(9, 'barely'));
  off(nums, voice.end(10) + 0.2);
  off(flat, voice.end(10) + 0.2);
  const basinTxt = ch('basinTxt');
  on(basinTxt, voice.on(9, 'wrong basin'));
  off(basinTxt, voice.at(10));

  // line 10 — another start, the deepest valley
  const ball2 = ch('ball2');
  tl.tween(ball2, 1, { at: voice.on(10, 'Start'), dur: 0.7, ease: ease.enter });
  const start2 = ch('start2');
  on(start2, voice.on(10, 'Start'));
  const run2 = ch('run2');
  tl.tween(run2, 1, { at: voice.on(10, 'very same'), dur: voice.on(10, 'snaps') - voice.on(10, 'very same'), ease: ease.linear });
  const live = ch('live');
  on(live, voice.on(10, 'very same'));
  off(live, voice.end(10) + 0.2);
  off(start2, voice.at(11));

  // line 11 — same rule, different start
  layout(DP_INSET, PL_STAGE, voice.at(11), 1.1);
  const startRings = ch('startRings');
  on(startRings, voice.on(11, 'Same'));
  const sameRule = ch('sameRule');
  on(sameRule, voice.on(11, 'same rule'));
  const diff = ch('diff');
  on(diff, voice.on(11, 'different'));
  off(sameRule, voice.at(12));
  off(diff, voice.at(12) + 0.4);
  off(startRings, voice.at(12));

  // line 12 — valleys, saddles, basins
  const nValley = ch('nValley');
  on(nValley, voice.on(12, 'valleys'));
  const nSaddle = ch('nSaddle');
  on(nSaddle, voice.on(12, 'saddles'));
  const nBasin = ch('nBasin');
  on(nBasin, voice.on(12, 'basins'));
  const toy = ch('toy');
  on(toy, voice.on(12, 'walk'));

  return {
    tl, life, dp, pl, view, ab, dpO, dots, curveIn, formula, aGuide, bLbl, ptsLbl, ptsPulse, plO, probe, tie, oneOne, whisk,
    sq, fly, lossNum, missLbl, wash, bar, title, contourO, bowl, slice, glowC, notBowl, manyDips, sad, sadTxt, down, up,
    sadName, crawl, crawlP, dent, dentName, gauge, gRing, rot, swapped, gRing2, coords, twin, sameLbl, ball1, start1, run1,
    steps, dent2, flat, nums, basinTxt, ball2, start2, run2, live, startRings, sameRule, diff, nValley, nSaddle, nBasin, toy,
  };
}
const scene = buildScene();

// ── drawing the heat map ──
function planeMap(s: SceneState) {
  const r = s.get(scene.pl);
  const v = s.get(scene.view);
  const X = (b: number) => r.x + ((b - v.b0) / (v.b1 - v.b0)) * r.w;
  const Y = (a: number) => r.y + ((v.a1 - a) / (v.a1 - v.a0)) * r.h;
  return { r, v, X, Y, cx: X(0), cy: Y(0) };
}
function drawHeat(ctx: CanvasRenderingContext2D, s: SceneState) {
  const { r, X, Y, cx, cy } = planeMap(s);
  const wash = s.get(scene.wash);
  if (wash <= 0 || s.get(scene.plO) <= 0) return;
  const ab = s.get(scene.ab);
  const rot = s.get(scene.rot);
  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(r.x, r.y, r.w, r.h, 18);
  else ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  if (wash < 1) {
    // the colour spreads out from the point that was just measured
    const px = X(ab.b);
    const py = Y(ab.a);
    ctx.beginPath();
    ctx.arc(px, py, 1400 * Math.pow(wash, 1.6), 0, Math.PI * 2);
    ctx.clip();
  }
  ctx.globalAlpha = s.get(scene.plO);
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI * smooth(rot));
  ctx.translate(-cx, -cy);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(heatImage(), X(B0), Y(A1), X(B1) - X(B0), Y(A0) - Y(A1));
  ctx.restore();
}

function Ball({ uid, x, y, u, r = 12 }: { uid: string; x: number; y: number; u: number; r?: number }) {
  if (u <= 0) return null;
  const drop = 1 - smooth(u);
  return (
    <g opacity={clamp(u * 2)}>
      <ellipse cx={x + 3} cy={y + 5} rx={r * (1 + drop)} ry={r * 0.55 * (1 + drop)} fill="#000" opacity={0.45 * smooth(u)} />
      <circle cx={x} cy={y - 60 * drop} r={r} fill={`url(#${uid}-ball)`} stroke="#05070d" strokeWidth={1.5} />
      <circle cx={x - r * 0.35} cy={y - 60 * drop - r * 0.35} r={r * 0.25} fill="#fff" opacity={0.8} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const { r: P, X: PX, Y: PY, cx, cy } = planeMap(s);
  const dp = s.get(scene.dp);
  const dX = (x: number) => dp.x + 18 + ((x + Math.PI) / (2 * Math.PI)) * (dp.w - 36);
  const dY = (y: number) => dp.y + dp.h / 2 - (y / YD) * (dp.h / 2 - 12);
  const small = dp.w < 300;

  // which (a, b) the curve shows
  const r1 = n(scene.run1);
  const r2 = n(scene.run2);
  let cur: P2 = [s.get(scene.ab).a, s.get(scene.ab).b];
  if (r2 > 0) cur = pathAt(RUN_GOOD, r2);
  else if (r1 > 0 && n(scene.gRing) <= 0) cur = pathAt(RUN_BAD, r1);
  if (n(scene.swapped) > 0 && n(scene.twin) > 0 && r1 <= 0) cur = [GLOBAL[0], GLOBAL[1]];
  const [ca, cb] = cur;
  const lossNow = LOSS(ca, cb);
  const curveIn = n(scene.curveIn);
  const xsC = Array.from({ length: 181 }, (_, i) => -Math.PI + (2 * Math.PI * i) / 180);
  const curveD = curveIn > 0 ? pathOf(xsC.filter((_, i) => i <= 180 * curveIn).map((x) => [dX(x), dY(ca * Math.sin(cb * x))] as const)) : '';

  // the probe on the plane
  const probe = n(scene.probe);
  const ppx = PX(cb);
  const ppy = PY(ca);
  const rot = smooth(n(scene.rot));
  const rotT = `rotate(${180 * rot}, ${cx}, ${cy})`;

  const whisk = n(scene.whisk);
  const sq = smooth(n(scene.sq));
  const fly = smooth(n(scene.fly));

  const b1p = pathAt(RUN_BAD, r1);
  const b2p = pathAt(RUN_GOOD, r2);
  const trail = (pts: readonly P2[], u: number) => {
    const m = Math.max(1, Math.round(u * (pts.length - 1)));
    const out: (readonly [number, number])[] = [];
    for (let i = 0; i <= m; i += 2) out.push([PX(pts[i][1]), PY(pts[i][0])]);
    const last = pathAt(pts, u);
    out.push([PX(last[1]), PY(last[0])]);
    return pathOf(out);
  };
  const sheenX = P.x + P.w * ((life * 6) % 1.4 - 0.2);

  return (
    <g>
      <CastDefs uid={ID} light={0.5 + 0.5 * Math.sin(life * Math.PI * 2 * 1.2)} />
      <clipPath id={`${ID}-pclip`}>
        <rect x={P.x} y={P.y} width={P.w} height={P.h} rx={18} />
      </clipPath>
      <linearGradient id={`${ID}-sweep`} x1="0" y1="0" x2="1" y2="0.3">
        <stop offset="0" stopColor="#fff" stopOpacity={0} />
        <stop offset="0.5" stopColor="#fff" stopOpacity={0.07} />
        <stop offset="1" stopColor="#fff" stopOpacity={0} />
      </linearGradient>

      {/* ── the plane ── */}
      {n(scene.plO) > 0 && (
        <g opacity={n(scene.plO)}>
          <Plate uid={ID} x={P.x} y={P.y} w={P.w} h={P.h} r={18} />
          <CanvasLayer state={s} draw={drawHeat} />
          <g clipPath={`url(#${ID}-pclip)`}>
            {/* the contours */}
            {n(scene.contourO) > 0 && (
              <g transform={rotT}>
                <g
                  transform={`translate(${PX(B0)}, ${PY(A1)}) scale(${(PX(B1) - PX(B0)) / (NX - 1)}, ${(PY(A0) - PY(A1)) / (NY - 1)})`}
                  fill="none"
                  stroke="#e8f4ff"
                  strokeOpacity={(0.16 + 0.35 * bump(n(scene.glowC))) * n(scene.contourO) * n(scene.wash)}
                  strokeWidth={1.2}
                >
                  {CONTOURS.map((d, i) => (
                    <path key={i} d={d} vectorEffect="non-scaling-stroke" />
                  ))}
                </g>
              </g>
            )}
            {/* axes through zero, before the colour comes */}
            <g stroke="#c9dcff" strokeOpacity={0.18 * (1 - 0.6 * n(scene.wash))} strokeWidth={1.5}>
              <line x1={P.x} y1={PY(0)} x2={P.x + P.w} y2={PY(0)} />
              <line x1={PX(0)} y1={P.y} x2={PX(0)} y2={P.y + P.h} />
            </g>
            <rect x={sheenX - 180} y={P.y} width={360} height={P.h} fill={`url(#${ID}-sweep)`} />

            {/* line 4: the slice along a = 1, and a bowl for comparison */}
            {(n(scene.slice) > 0 || n(scene.bowl) > 0) && (() => {
              const base = PY(1);
              const H = 120;
              const k = (L: number) => base - (H * L) / 2.2;
              const bs = Array.from({ length: 209 }, (_, i) => B0 + (10.4 * i) / 208);
              const prof = bs.filter((_, i) => i <= 208 * n(scene.slice)).map((b) => [PX(b), k(LOSS(1, b))] as const);
              const bowlPts = bs.filter((_, i) => i <= 208 * n(scene.bowl)).map((b) => [PX(b), k(0.073 + 0.04 * (b - 2) * (b - 2))] as const);
              return (
                <g>
                  <line x1={P.x} y1={base} x2={P.x + P.w} y2={base} stroke="#fff" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="6 6" />
                  {n(scene.bowl) > 0 && <path d={pathOf(bowlPts)} fill="none" stroke={TRUTH} strokeWidth={3} strokeDasharray="10 8" opacity={0.9} />}
                  {prof.length > 1 && (
                    <>
                      <path d={pathOf([...prof, [prof[prof.length - 1][0], base], [prof[0][0], base]])} fill="#fff" opacity={0.1} />
                      <path d={pathOf(prof)} fill="none" stroke="#fff" strokeWidth={3.5} />
                    </>
                  )}
                </g>
              );
            })()}

            {/* the valleys, the dent, the saddle */}
            {n(scene.gRing) > 0 && (
              <g transform={rotT}>
                <Ring x={n(scene.swapped) > 0 ? PX(MIRROR[1]) : PX(GLOBAL[1])} y={n(scene.swapped) > 0 ? PY(MIRROR[0]) : PY(GLOBAL[0])} r={20} color={GREEN_LIT} w={4} o={clamp(n(scene.gRing))} />
              </g>
            )}
            {n(scene.gRing2) > 0 && <Ring x={PX(GLOBAL[1])} y={PY(GLOBAL[0])} r={20} color={GREEN_LIT} w={4} o={clamp(n(scene.gRing2))} />}
            {n(scene.dent) > 0 && <Ring x={PX(DENT[1])} y={PY(DENT[0])} r={22 + 4 * Math.sin(life * 300)} color={TROUBLE} w={4} o={clamp(n(scene.dent))} />}
            {n(scene.dent2) > 0 && <Ring x={PX(DENT[1])} y={PY(DENT[0])} r={22} color={TROUBLE} w={4} o={clamp(n(scene.dent2))} />}
            {n(scene.sad) > 0 && (
              <g opacity={n(scene.sad)}>
                <line x1={P.x} y1={PY(0)} x2={P.x + P.w} y2={PY(0)} stroke="#fff" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="4 7" />
                <circle cx={PX(SADDLE[1])} cy={PY(SADDLE[0])} r={9} fill="#fff" />
              </g>
            )}
            {(['down', 'up'] as const).map((k) => {
              const u = n(scene[k]);
              if (u <= 0) return null;
              const dir = SADDLE_DIRS[k];
              const L = 0.55;
              const col = k === 'down' ? GREEN_LIT : TROUBLE;
              const x0 = PX(SADDLE[1]);
              const y0 = PY(SADDLE[0]);
              return (
                <g key={k}>
                  <Arrow x1={x0} y1={y0} x2={PX(SADDLE[1] + dir[1] * L)} y2={PY(SADDLE[0] + dir[0] * L)} color={col} w={6} head={20} grow={u} />
                  <Arrow x1={x0} y1={y0} x2={PX(SADDLE[1] - dir[1] * L)} y2={PY(SADDLE[0] - dir[0] * L)} color={col} w={6} head={20} grow={u} />
                  {(() => {
                    // the name sits just past the arrow tip that points right
                    const sg = dir[1] >= 0 ? 1 : -1;
                    const tx = PX(SADDLE[1] + sg * dir[1] * L * 1.12);
                    const ty = PY(SADDLE[0] + sg * dir[0] * L * 1.12);
                    return (
                      <Label x={tx + 10} y={ty + (k === 'down' ? 30 : -14)} size={28} color={col} weight={800} o={clamp(u * 2 - 0.6)}>
                        {k === 'down' ? 'downhill' : 'uphill'}
                      </Label>
                    );
                  })()}
                </g>
              );
            })}
            {n(scene.crawl) > 0 && (() => {
              const p = pathAt(CRAWL, n(scene.crawlP));
              return <Ball uid={ID} x={PX(p[1])} y={PY(p[0])} u={n(scene.crawl)} r={10} />;
            })()}

            {/* the two walks */}
            {r1 > 0 && <path d={trail(RUN_BAD, r1)} fill="none" stroke="#fff" strokeWidth={3} strokeOpacity={0.85} strokeLinecap="round" />}
            {r2 > 0 && <path d={trail(RUN_GOOD, r2)} fill="none" stroke="#fff" strokeWidth={3} strokeOpacity={0.85} strokeLinecap="round" />}
            {n(scene.startRings) > 0 && (
              <g opacity={n(scene.startRings)}>
                <Ring x={PX(START_BAD[1])} y={PY(START_BAD[0])} r={16} color="#fff" w={3} />
                <Ring x={PX(START_GOOD[1])} y={PY(START_GOOD[0])} r={16} color="#fff" w={3} />
              </g>
            )}
            <Ball uid={ID} x={PX(b1p[1])} y={PY(b1p[0])} u={n(scene.ball1)} />
            <Ball uid={ID} x={PX(b2p[1])} y={PY(b2p[0])} u={n(scene.ball2)} />
            {n(scene.diff) > 0 && (
              <g opacity={n(scene.diff)}>
                <Ring x={PX(RUN_BAD[STEPS][1])} y={PY(RUN_BAD[STEPS][0])} r={22} color={TROUBLE} w={4} />
                <Ring x={PX(RUN_GOOD[STEPS][1])} y={PY(RUN_GOOD[STEPS][0])} r={22} color={GREEN_LIT} w={4} />
              </g>
            )}

            {/* the probe: one point, one curve */}
            {probe > 0 && (
              <g>
                <circle cx={ppx} cy={ppy} r={26} fill={`url(#${ID}-glow)`} opacity={clamp(probe)} />
                <circle cx={ppx} cy={ppy} r={11 * clamp(probe)} fill={AMBER} stroke="#fff" strokeWidth={3} />
              </g>
            )}
          </g>
          {/* axis names */}
          <Label x={P.x + P.w - 12} y={P.y + P.h + 30} size={24} color={SOFT} anchor="end" o={1}>
            {'b: speed \u2192'}
          </Label>
          <Label x={P.x + 16} y={P.y + 32} size={24} color={SOFT}>
            {'a: height \u2191'}
          </Label>
        </g>
      )}

      {/* the tie between the point and its curve */}
      {n(scene.tie) > 0 && probe > 0 && (
        <path
          d={`M${ppx},${ppy}C${ppx - 120},${ppy - 140} ${dp.x + dp.w + 80},${dp.y - 40} ${dp.x + dp.w - 10},${dp.y + 20}`}
          fill="none"
          stroke={AMBER}
          strokeWidth={2}
          strokeDasharray="5 6"
          opacity={0.6 * n(scene.tie)}
        />
      )}

      {/* ── the data and the candidate curve ── */}
      {n(scene.dpO) > 0 && (
        <g opacity={n(scene.dpO)}>
          <Plate uid={ID} x={dp.x} y={dp.y} w={dp.w} h={dp.h} r={18} />
          <line x1={dp.x + 10} y1={dY(0)} x2={dp.x + dp.w - 10} y2={dY(0)} stroke="#c9dcff" strokeOpacity={0.14} strokeWidth={1.5} />
          {/* line 0: height guides */}
          {n(scene.aGuide) > 0 && (
            <g opacity={n(scene.aGuide)}>
              {[1, -1].map((sg) => (
                <line key={sg} x1={dp.x + 14} y1={dY(sg * ca)} x2={dp.x + dp.w - 14} y2={dY(sg * ca)} stroke={TEAL_LIT} strokeWidth={2} strokeDasharray="6 6" />
              ))}
              <Arrow x1={dX(Math.PI / 4)} y1={dY(0)} x2={dX(Math.PI / 4)} y2={dY(ca)} color={TEAL_LIT} w={3} head={12} />
              <Label x={dX(Math.PI / 4) + 16} y={dY(ca / 2) + 10} size={30} color={TEAL_LIT} weight={700}>
                a: height
              </Label>
            </g>
          )}
          {/* whiskers, squares flying to the point */}
          {whisk > 0 &&
            XS.map((x, i) => {
              const y0 = dY(YS[i]);
              const y1 = dY(ca * Math.sin(cb * x));
              return <line key={i} x1={dX(x)} y1={y0} x2={dX(x)} y2={lerp(y0, y1, clamp(whisk * 1.4))} stroke={TROUBLE} strokeWidth={2.5} opacity={clamp(whisk * 2)} />;
            })}
          {sq > 0 &&
            fly < 1 &&
            XS.map((x, i) => {
              const e = YS[i] - ca * Math.sin(cb * x);
              const side = Math.abs(dY(0) - dY(e)) * 0.7 * lerp(1, 0.2, fly);
              const x0 = dX(x);
              const y0 = (dY(YS[i]) + dY(ca * Math.sin(cb * x))) / 2;
              const u = smooth(stag(fly, i, N, 10));
              const bx = lerp(x0, ppx, u);
              const by = lerp(y0, ppy, u);
              return <rect key={i} x={bx - (side * sq) / 2} y={by - (side * sq) / 2} width={side * sq} height={side * sq} fill={TROUBLE} fillOpacity={0.35} stroke={TROUBLE} strokeWidth={1.5} opacity={1 - u * 0.7} />;
            })}
          {/* the data */}
          {XS.map((x, i) => {
            const u = stag(n(scene.dots), i, N, 4);
            if (u <= 0) return null;
            const pu = bump(stag(n(scene.ptsPulse), i, N, 6));
            const rr = (small ? 3.6 : 5.6) * ease.pop(u) * (1 + 0.5 * pu);
            return <circle key={i} cx={dX(x)} cy={dY(YS[i])} r={rr} fill={DATA} stroke="#05070d" strokeWidth={1.2} />;
          })}
          {/* line 9: the flat line */}
          {n(scene.flat) > 0 && (
            <line x1={dX(-Math.PI)} y1={dY(0)} x2={lerp(dX(-Math.PI), dX(Math.PI), n(scene.flat))} y2={dY(0)} stroke="#fff" strokeWidth={3} strokeDasharray="10 8" />
          )}
          {/* line 7: the twin curve (−a)·sin(−b·x), the same */}
          {n(scene.twin) > 0 && (
            <path
              d={pathOf(xsC.map((x) => [dX(x), dY(-GLOBAL[0] * Math.sin(-GLOBAL[1] * x))] as const))}
              fill="none"
              stroke="#fff"
              strokeWidth={2.5}
              strokeDasharray="7 7"
              opacity={n(scene.twin)}
            />
          )}
          <Wire d={curveD} w={small ? 3.5 : 5} />
        </g>
      )}

      {/* labels on the data plot */}
      <Label x={dp.x + dp.w / 2} y={dp.y - 16} size={small ? 24 : 34} color={INK} anchor="middle" font={serif} o={n(scene.formula) * n(scene.dpO)}>
        <tspan>y = </tspan>
        <tspan fill={TEAL_LIT} fontStyle="italic">a</tspan>
        <tspan> · sin(</tspan>
        <tspan fill={AMBER} fontStyle="italic">b</tspan>
        <tspan> · x)</tspan>
      </Label>
      <Label x={dp.x + dp.w - 24} y={dp.y + 44} size={30} color={AMBER} anchor="end" weight={700} o={n(scene.bLbl) * (small ? 0 : 1) * (1 - n(scene.plO))}>
        b: speed
      </Label>
      <Label x={dp.x + 24} y={dp.y + dp.h - 20} size={26} color={SOFT} o={n(scene.ptsLbl)}>
        40 noisy points
      </Label>
      <Label x={dp.x + dp.w - 20} y={dp.y + dp.h - 20} size={26} color={TROUBLE} anchor="end" o={n(scene.missLbl)}>
        miss → square → average
      </Label>

      {/* the probe's readout */}
      {probe > 0 && (() => {
        const left = ppx > 960;
        const lx = left ? ppx - 22 : ppx + 22;
        const an = left ? 'end' : 'start';
        return (
          <g opacity={clamp(probe)}>
            <Label x={lx} y={ppy - 20} size={24} color={INK} weight={600} anchor={an}>
              {`b ${fx(cb, 1)} · a ${fx(ca, 1)}`}
            </Label>
            {n(scene.lossNum) > 0 && (
              <g opacity={clamp(n(scene.lossNum))}>
                <Label x={lx} y={ppy + 66} size={64} color={TROUBLE} weight={800} anchor={an}>
                  {lossNow.toFixed(3)}
                </Label>
                <Label x={lx} y={ppy + 100} size={26} color={SOFT} anchor={an}>
                  loss
                </Label>
              </g>
            )}
          </g>
        );
      })()}
      <Label x={P.x + P.w / 2} y={P.y + P.h + 34} size={28} color={INK} anchor="middle" weight={700} o={n(scene.oneOne)}>
        one point = one curve
      </Label>

      {/* the colour bar */}
      {n(scene.bar) > 0 && (() => {
        const x0 = 110;
        const x1 = 236;
        const y = 466;
        const showing = P.x > 300 && dp.w < 300;
        return (
          <g opacity={n(scene.bar) * (showing ? 1 : 0) * (1 - n(scene.gauge))}>
            {Array.from({ length: 24 }, (_, i) => (
              <rect key={i} x={lerp(x0, x1, i / 24)} y={y - 16} width={(x1 - x0) / 24 + 0.5} height={18} fill={heatCSS(i / 23)} />
            ))}
            <Label x={x0 - 8} y={y} size={22} color={SOFT} anchor="end">
              low
            </Label>
            <Label x={x1 + 8} y={y} size={22} color={SOFT}>
              high
            </Label>
            <Label x={(x0 + x1) / 2} y={y - 30} size={24} color={INK} anchor="middle" weight={700}>
              loss
            </Label>
          </g>
        );
      })()}
      <Label x={P.x + P.w / 2} y={P.y + 48} size={34} color={INK} anchor="middle" weight={800} o={n(scene.title)}>
        loss landscape
      </Label>

      {/* line 4 */}
      <Label x={PX(-2.2)} y={PY(1) + 44} size={30} color={TRUTH} anchor="middle" weight={700} o={n(scene.notBowl)}>
        a bowl would be one dip
      </Label>
      <Label x={PX(3.0)} y={PY(1) + 90} size={32} color={INK} anchor="middle" weight={800} o={n(scene.manyDips)}>
        not a bowl: many dips
      </Label>

      {/* line 5 */}
      <Label x={PX(SADDLE[1])} y={PY(SADDLE[0]) - 110} size={34} color={INK} anchor="middle" weight={800} o={n(scene.sadName)}>
        saddle
      </Label>
      <Label x={PX(SADDLE[1])} y={PY(SADDLE[0]) + 150} size={28} color={SOFT} anchor="middle" o={n(scene.sadTxt)}>
        flat, but not a valley
      </Label>
      <Label x={P.x + 20} y={PY(0) - 12} size={24} color={SOFT} o={n(scene.sad)}>
        {`a = 0: loss ${FLAT.toFixed(3)} all along`}
      </Label>

      {/* line 6 */}
      <Label x={PX(DENT[1])} y={PY(DENT[0]) - 46} size={34} color={TROUBLE} anchor="middle" weight={800} o={n(scene.dentName)}>
        local minimum
      </Label>
      <Label x={PX(DENT[1])} y={PY(DENT[0]) + 58} size={24} color={TROUBLE} anchor="middle" weight={700} o={Math.max(n(scene.dent), n(scene.dent2))}>
        {`a ${fx(DENT[0])} · b ${fx(DENT[1])}`}
      </Label>
      {n(scene.gauge) > 0 && (() => {
        const base = 470;
        const k = 260;
        const g = smooth(n(scene.gauge));
        const bars = [
          { x: 160, v: L_DENT, c: TROUBLE, name: 'this dent' },
          { x: 250, v: L_GLOBAL, c: GREEN_LIT, name: 'best' },
        ];
        return (
          <g opacity={clamp(n(scene.gauge) * 2)}>
            <line x1={120} y1={base} x2={290} y2={base} stroke={DIM} strokeWidth={2} />
            {bars.map((b, i) => (
              <g key={i}>
                <rect x={b.x - 24} y={base - k * b.v * g} width={48} height={k * b.v * g} rx={4} fill={b.c} opacity={0.85} />
                <Label x={b.x} y={base - k * b.v * g - 14} size={32} color={b.c} anchor="middle" weight={800}>
                  {b.v.toFixed(3)}
                </Label>
                <Label x={b.x} y={base + 30} size={22} color={SOFT} anchor="middle">
                  {b.name}
                </Label>
              </g>
            ))}
          </g>
        );
      })()}

      {/* line 7 */}
      {n(scene.coords) > 0 && (
        <g opacity={n(scene.coords)}>
          <Label x={PX(GLOBAL[1])} y={PY(GLOBAL[0]) - 32} size={26} color={GREEN_LIT} anchor="middle" weight={700}>
            {`a ${fx(GLOBAL[0])} · b ${fx(GLOBAL[1])}`}
          </Label>
          <Label x={PX(MIRROR[1])} y={PY(MIRROR[0]) + 50} size={26} color={GREEN_LIT} anchor="middle" weight={700}>
            {`a ${fx(MIRROR[0])} · b ${fx(MIRROR[1])}`}
          </Label>
        </g>
      )}
      <Label x={dp.x + dp.w / 2} y={dp.y + dp.h + 34} size={26} color={INK} anchor="middle" weight={700} o={n(scene.sameLbl)}>
        same curve
      </Label>

      {/* lines 8–11: starts, steps, numbers */}
      <Label x={PX(START_BAD[1]) - 24} y={PY(START_BAD[0]) + 8} size={24} color={INK} anchor="end" o={n(scene.start1)}>
        {`start a ${fx(START_BAD[0], 1)} · b ${fx(START_BAD[1], 1)}`}
      </Label>
      <Label x={PX(START_GOOD[1]) - 24} y={PY(START_GOOD[0]) + 8} size={24} color={INK} anchor="end" o={n(scene.start2)}>
        {`start a ${fx(START_GOOD[0], 1)} · b ${fx(START_GOOD[1], 1)}`}
      </Label>
      {n(scene.steps) > 0 && (
        <g opacity={n(scene.steps)}>
          <Label x={170} y={320} size={56} color={INK} anchor="middle" weight={800}>
            {Math.round(r1 * STEPS)}
          </Label>
          <Label x={170} y={356} size={24} color={SOFT} anchor="middle">
            {`step, of ${STEPS}`}
          </Label>
        </g>
      )}
      {n(scene.nums) > 0 && (
        <g opacity={n(scene.nums)}>
          <Label x={dp.x + dp.w * 0.27} y={dp.y + dp.h + 52} size={40} color={SOFT} anchor="middle" weight={800}>
            {FLAT.toFixed(3)}
          </Label>
          <Label x={dp.x + dp.w * 0.27} y={dp.y + dp.h + 82} size={22} color={SOFT} anchor="middle">
            flat line
          </Label>
          <Label x={dp.x + dp.w * 0.73} y={dp.y + dp.h + 52} size={40} color={TROUBLE} anchor="middle" weight={800}>
            {L_BAD.toFixed(3)}
          </Label>
          <Label x={dp.x + dp.w * 0.73} y={dp.y + dp.h + 82} size={22} color={SOFT} anchor="middle">
            {'the dent\u2019s curve'}
          </Label>
        </g>
      )}
      <Label x={P.x + P.w / 2} y={P.y - 18} size={28} color={INK} anchor="middle" weight={700} o={n(scene.basinTxt)}>
        started in the wrong basin
      </Label>
      {n(scene.live) > 0 && (
        <g opacity={n(scene.live)}>
          <Label x={dp.x + dp.w - 20} y={dp.y + 52} size={48} color={lossNow < 0.2 ? GREEN_LIT : TROUBLE} anchor="end" weight={800}>
            {lossNow.toFixed(3)}
          </Label>
          <Label x={dp.x + dp.w - 20} y={dp.y + 80} size={22} color={SOFT} anchor="end">
            loss now
          </Label>
        </g>
      )}
      {n(scene.diff) > 0 && (
        <g opacity={n(scene.diff) * (1 - n(scene.nValley))}>
          <Label x={PX(RUN_BAD[STEPS][1]) + 30} y={PY(RUN_BAD[STEPS][0]) + 46} size={34} color={TROUBLE} weight={800}>
            {L_BAD.toFixed(3)}
          </Label>
          <Label x={PX(RUN_GOOD[STEPS][1]) - 30} y={PY(RUN_GOOD[STEPS][0]) + 50} size={34} color={GREEN_LIT} anchor="end" weight={800}>
            {L_GOOD.toFixed(3)}
          </Label>
        </g>
      )}
      <Label x={170} y={300} size={30} color={INK} anchor="middle" weight={800} o={n(scene.sameRule)}>
        same rule
      </Label>
      <Label x={170} y={346} size={30} color={AMBER} anchor="middle" weight={800} o={clamp(n(scene.diff) * 3) * (1 - n(scene.nValley))}>
        different start
      </Label>

      {/* line 12 */}
      <Label x={PX(GLOBAL[1]) - 26} y={PY(GLOBAL[0]) + 10} size={30} color={GREEN_LIT} anchor="end" weight={800} o={n(scene.nValley)}>
        valley
      </Label>
      <Label x={PX(SADDLE[1]) - 10} y={PY(SADDLE[0]) + 44} size={30} color={INK} anchor="middle" weight={800} o={n(scene.nSaddle)}>
        saddle
      </Label>
      <Label x={PX(DENT[1]) - 26} y={PY(DENT[0]) + 100} size={30} color={TROUBLE} anchor="end" weight={800} o={n(scene.nBasin)}>
        basin of the dent
      </Label>
      <Label x={170} y={380} size={24} color={DIM} anchor="middle" weight={500} o={n(scene.toy)}>
        a toy: 2 knobs
      </Label>
    </g>
  );
}
export const vizScene = () => scene;

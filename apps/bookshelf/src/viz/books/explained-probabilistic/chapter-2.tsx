// Probabilistic ML, chapter 2: a cloud of curves (a Gaussian process) bends through six observations and
// settles into an exact blue band, pinched at the dots and wide in the gap; then the n³ bill.
import { MathLabel, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BLUE,
  BLUE_LIT,
  CREAM,
  CastDefs,
  DIM,
  DataDot,
  FITS,
  GP_NOISE_VAR,
  INK,
  K_OBS,
  Label,
  RIGHT,
  SOFT,
  TROUBLE,
  Tick,
  XO,
  YO,
  bandPath,
  bump,
  clamp01,
  evalCubic,
  gpMean,
  gpSd,
  lerp,
  lin,
  mix,
  rbf,
  solve,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-probabilistic-2';

// ── the grid: 81 inputs, 0.05 apart, so the six observations sit on it ─────
const N = 81;
const GX: number[] = Array.from({ length: N }, (_, i) => i * 0.05);
const OBS_IDX = XO.map((x) => Math.round(x / 0.05));

function chol(M: number[][]): number[][] {
  const n = M.length;
  const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = M[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) L[i][j] = Math.sqrt(Math.max(1e-10, s + 1e-6));
      else L[i][j] = s / L[j][j];
    }
  }
  return L;
}
const mulL = (L: number[][], z: number[]) => L.map((row, i) => row.slice(0, i + 1).reduce((s, v, k) => s + v * z[k], 0));
const zOf = (seed: number) => {
  const g = gaussian(mulberry32(seed));
  return GX.map(() => g());
};

// three prior draws chosen for their character at ℓ = 0.5: smooth, wavy, wandering
const CHOSEN = [243, 33, 21];
const NAMES = ['smooth', 'wavy', 'wandering'];
const TINTS = ['#5aa9ff', '#9fe3ff', '#9aa2ff'];
const ZS = CHOSEN.map(zOf);

// the same three draws under other length scales (same random numbers), for the morph
const ELLS: number[] = Array.from({ length: 25 }, (_, i) => 0.2 * Math.pow(1.5 / 0.2, i / 24));
const BY_ELL: number[][][] = ELLS.map((ell) => {
  const L = chol(GX.map((a) => GX.map((b) => rbf(a, b, ell))));
  return ZS.map((z) => mulL(L, z));
});
function chosenAt(ell: number, k: number): number[] {
  if (Math.abs(ell - 0.5) < 1e-6) return PRIOR3[k];
  const f = Math.log(ell / ELLS[0]) / Math.log(ELLS[ELLS.length - 1] / ELLS[0]);
  const p = clamp01(f) * (ELLS.length - 1);
  const i = Math.min(ELLS.length - 2, Math.floor(p));
  const u = p - i;
  return BY_ELL[i][k].map((v, j) => lerp(v, BY_ELL[i + 1][k][j], u));
}

// the prior at ℓ = 0.5, and a cloud of draws that drift slowly through it (cos/sin of two draws is still a draw)
const L05 = chol(GX.map((a) => GX.map((b) => rbf(a, b))));
const PRIOR3 = ZS.map((z) => mulL(L05, z));
const N_CLOUD = 42;
const CLOUD_A = Array.from({ length: N_CLOUD }, (_, i) => mulL(L05, zOf(500 + i)));
const CLOUD_B = Array.from({ length: N_CLOUD }, (_, i) => mulL(L05, zOf(900 + i)));
const EPS = (() => {
  const g = gaussian(mulberry32(77));
  const sd = Math.sqrt(GP_NOISE_VAR);
  return Array.from({ length: N_CLOUD + 3 }, () => [XO.map(() => sd * g()), XO.map(() => sd * g())]);
})();

// conditioning on the six observations, pathwise: f + K(x, X)(K + σ²I)⁻¹(y − f(X) − ε)
const KINV_COLS: number[][] = XO.map((_, j) => solve(K_OBS, XO.map((__, i) => (i === j ? 1 : 0))));
const M_COND: number[][] = GX.map((x) => XO.map((_, j) => XO.reduce((s, a, i) => s + rbf(x, a) * KINV_COLS[j][i], 0)));
function condition(f: number[], eps: number[], c: number): number[] {
  if (c <= 0) return f;
  const r = XO.map((_, j) => YO[j] - f[OBS_IDX[j]] - eps[j]);
  return f.map((v, i) => v + c * M_COND[i].reduce((s, m, j) => s + m * r[j], 0));
}

/** where to name each of the three: the input where it stands furthest from the other two */
const TAG_POS: [number, boolean][] = PRIOR3.map((f, j) => {
  let best = 0;
  let bx = 2;
  let above = true;
  for (let i = 10; i <= 70; i++) {
    const others = PRIOR3.filter((_, o) => o !== j).map((g) => g[i]);
    const d = Math.min(...others.map((v) => Math.abs(v - f[i])));
    if (d > best) {
      best = d;
      bx = GX[i];
      above = others.every((v) => v < f[i]) || (others.some((v) => v < f[i]) && f[i] > 0.6) || others.every((v) => v > f[i] + 1.2);
    }
  }
  return [bx, above];
});

const MEAN = GX.map(gpMean);
const SD = GX.map(gpSd);
const SD_OBS = gpSd(1.0); // 0.07
const SD_GAP = gpSd(2.2); // 0.78

// twelve refits of a flexible curve on resamplings of the same six points (the ensemble's way)
const REFITS: number[][] = (() => {
  const rand = mulberry32(31);
  const out: number[][] = [];
  while (out.length < 12) {
    const idx = XO.map(() => Math.floor(rand() * XO.length));
    if (new Set(idx).size < 3) continue;
    const xs = idx.map((i) => XO[i]);
    const ys = idx.map((i) => YO[i]);
    const ell = 0.32 + rand() * 0.6;
    const K = xs.map((a, i) => xs.map((b, j) => rbf(a, b, ell) + (i === j ? 0.02 : 0)));
    const al = solve(K, ys);
    out.push(GX.map((x) => xs.reduce((s, a, i) => s + rbf(x, a, ell) * al[i], 0)));
  }
  return out;
})();

// the kernel matrices: 6 × 6 for these points, 12 × 12 for twice as many
const X12 = [...XO, 0.1, 0.7, 1.25, 2.2, 3.15, 3.6].sort((a, b) => a - b);
const K6 = XO.map((a) => XO.map((b) => rbf(a, b)));
const K12 = X12.map((a) => X12.map((b) => rbf(a, b)));

// a question mark of dots, for the posterior that stops having a formula
const QMARK: [number, number][] = (() => {
  const cx = 1180;
  const cy = 300;
  const r = 30;
  const pts: [number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const a = Math.PI + (i / 25) * 1.5 * Math.PI;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  for (let i = 1; i <= 4; i++) pts.push([cx, cy + r + i * 7]);
  pts.push([cx, cy + r + 56]);
  return pts;
})();
const QSTART: [number, number][] = (() => {
  const rand = mulberry32(8);
  return QMARK.map(() => {
    const x = 3.86 + rand() * 0.14;
    const i = Math.round(x / 0.05);
    return [x, MEAN[i] + (rand() * 2 - 1) * SD[i]];
  });
})();

// ── stage ──────────────────────────────────────────────────────────────────
const X0 = 130;
const X1 = 1150;
const sx0 = lin(0, 4, X0, X1);
const sy0 = lin(2.6, -2.6, 120, 560);
// chapter 1's chart, where the twelve curves come from
const sx1 = lin(0, 4, 130, 1150);
const sy1 = lin(2.4, -5.4, 70, 560);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const axes = tl.channel('axes', 0);
  const old = tl.channel('old', 1);
  const fromCh1 = tl.channel('fromCh1', 0);
  const oneLbl = tl.channel('oneLbl', 0);
  const cloud = tl.channel('cloud', 0);
  const gpLbl = tl.channel('gpLbl', 0);
  const distLbl = tl.channel('distLbl', 0);
  const bell = tl.channel('bell', 0);
  const noData = tl.channel('noData', 0);
  const three = tl.channel('three', 0);
  const threeLbl = tl.channel('threeLbl', 0);
  const trace = tl.channel('trace', 0);
  const tags = tl.channel('tags', 0);
  const plaus = tl.channel('plaus', 0);
  const kern = tl.channel('kern', 0);
  const pair = tl.channel('pair', 0);
  const ruler = tl.channel('ruler', 0);
  const ell = tl.channel('ell', 0.5);
  const ellLbl = tl.channel('ellLbl', 0);
  const learned = tl.channel('learned', 0);
  const dots = tl.channel('dots', 0);
  const obsLbl = tl.channel('obsLbl', 0);
  const cond = tl.channel('cond', 0);
  const formula = tl.channel('formula', 0);
  const loop = tl.channel('loop', 0);
  const loopX = tl.channel('loopX', 0);
  const mean = tl.channel('mean', 0);
  const meanLbl = tl.channel('meanLbl', 0);
  const band = tl.channel('band', 0);
  const bandLbl = tl.channel('bandLbl', 0);
  const exact = tl.channel('exact', 0);
  const notEst = tl.channel('notEst', 0);
  const brA = tl.channel('brA', 0);
  const brB = tl.channel('brB', 0);
  const sum = tl.channel('sum', 0);
  const post = tl.channel('post', 0);
  const postOp = tl.channel('postOp', 1);
  const postLbl = tl.channel('postLbl', 0);
  const thread = tl.channel('thread', 0);
  const gap = tl.channel('gap', 0);
  const glow = tl.channel('glow', 0);
  const ignLbl = tl.channel('ignLbl', 0);
  const refits = tl.channel('refits', 0);
  const refitLbl = tl.channel('refitLbl', 0);
  const rowLbl = tl.channel('rowLbl', 1);
  const closed = tl.channel('closed', 0);
  const side = tl.channel('side', 0);
  const mat = tl.channel('mat', 0);
  const rows = tl.channel('rows', 0);
  const grow = tl.channel('grow', 0);
  const cost = tl.channel('cost', 0);
  const small = tl.channel('small', 0);
  const cube = tl.channel('cube', 0);
  const qm = tl.channel('qm', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · from one curve at a time to a distribution over every curve
  tl.tween(axes, 1, { at: 0, dur: 1.0, ease: ease.draw });
  tl.tween(oneLbl, 1, { at: voice.on(0, 'one curve'), dur: 0.5, ease: ease.enter });
  const gp = voice.on(0, 'Gaussian');
  tl.tween(oneLbl, 0, { at: gp, dur: 0.4, ease: ease.move });
  tl.tween(gpLbl, 1, { at: gp, dur: 0.5, ease: ease.enter });
  tl.tween(fromCh1, 1, { at: gp, dur: 1.8, ease: ease.move });
  tl.tween(cloud, 1, { at: gp + 0.5, dur: 2.2, ease: ease.linear });
  tl.tween(distLbl, 1, { at: voice.on(0, 'probability'), dur: 0.5, ease: ease.enter });
  tl.tween(bell, 1, { at: voice.on(0, 'every curve'), dur: 0.8, ease: ease.enter });

  // 1 · three draws before any data
  tl.tween(gpLbl, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(distLbl, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(noData, 1, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(bell, 0, { at: voice.at(1) + 0.9, dur: 0.6, ease: ease.move });
  tl.tween(three, 1, { at: voice.on(1, 'three curves'), dur: 1.2, ease: ease.move });
  tl.tween(threeLbl, 1, { at: voice.on(1, 'three curves'), dur: 0.5, ease: ease.enter });
  tl.tween(trace, 1, { at: voice.on(1, 'Smooth'), dur: 0.9, ease: ease.linear });
  tl.tween(trace, 2, { at: voice.on(1, 'wavy'), dur: 0.9, ease: ease.linear });
  tl.tween(trace, 3, { at: voice.on(1, 'wandering'), dur: 0.9, ease: ease.linear });
  tl.tween(tags, 1, { at: voice.on(1, 'Smooth'), dur: 0.3, ease: ease.enter });
  tl.tween(tags, 2, { at: voice.on(1, 'wavy'), dur: 0.3, ease: ease.enter });
  tl.tween(tags, 3, { at: voice.on(1, 'wandering'), dur: 0.3, ease: ease.enter });
  tl.tween(plaus, 1, { at: voice.on(1, 'all plausible'), dur: 0.6, ease: ease.enter });

  // 2 · the kernel, and its length scale
  const t2 = voice.end(1) + 1.9;
  tl.tween(tags, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(plaus, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(threeLbl, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(kern, 1, { at: voice.on(2, 'kernel'), dur: 0.7, ease: ease.enter });
  tl.tween(noData, 0, { at: voice.on(2, 'kernel') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(pair, 1, { at: voice.on(2, 'two nearby'), dur: 0.6, ease: ease.enter });
  const ls = voice.on(2, 'length scale');
  tl.tween(ruler, 1, { at: ls, dur: 0.5, ease: ease.enter });
  tl.tween(ellLbl, 1, { at: ls, dur: 0.4, ease: ease.enter });
  tl.tween(pair, 0, { at: ls, dur: 0.4, ease: ease.move });
  tl.tween(ell, 0.2, { at: ls + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ell, 1.5, { at: voice.on(2, 'fast'), dur: 1.0, ease: ease.move });
  tl.tween(ell, 0.5, { at: voice.after(2, 'wiggle') + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(learned, 1, { at: voice.after(2, 'wiggle') + 0.9, dur: 0.5, ease: ease.enter });

  // 3 · six observations, and conditioning is just a formula
  const obs = voice.on(3, 'observe');
  tl.tween(kern, 0, { at: obs, dur: 0.5, ease: ease.move });
  tl.tween(ruler, 0, { at: obs, dur: 0.5, ease: ease.move });
  tl.tween(dots, 1, { at: voice.on(3, 'six'), dur: 1.0, ease: ease.linear });
  tl.tween(obsLbl, 1, { at: voice.on(3, 'six'), dur: 0.5, ease: ease.enter });
  const cg = voice.on(3, 'Conditioning');
  tl.tween(ellLbl, 0, { at: cg - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(learned, 0, { at: cg - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(formula, 1, { at: cg, dur: 0.6, ease: ease.enter });
  tl.tween(cond, 1, { at: cg, dur: 2.0, ease: ease.move });
  tl.tween(loop, 1, { at: voice.on(3, 'no training'), dur: 0.4, ease: ease.enter });
  tl.tween(loopX, 1, { at: voice.on(3, 'loop'), dur: 0.4, ease: ease.enter });

  // 4 · the posterior: a mean and an exact band
  const t4 = voice.end(3) + 1.6;
  tl.tween(formula, 0, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(loop, 0, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(mean, 1, { at: voice.on(4, 'mean'), dur: 1.3, ease: ease.draw });
  tl.tween(meanLbl, 1, { at: voice.on(4, 'mean'), dur: 0.5, ease: ease.enter });
  tl.tween(band, 1, { at: voice.on(4, 'band'), dur: 1.0, ease: ease.move });
  tl.tween(bandLbl, 1, { at: voice.on(4, 'standard'), dur: 0.5, ease: ease.enter });
  tl.tween(exact, 1, { at: voice.on(4, 'computed'), dur: 0.5, ease: ease.pop });
  tl.tween(notEst, 1, { at: voice.on(4, 'not estimated'), dur: 0.5, ease: ease.enter });

  // 5 · pinched at the data, ballooning in the gap
  const t5 = voice.end(4) + 1.8;
  tl.tween(exact, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(notEst, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(meanLbl, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(bandLbl, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(brA, 1, { at: voice.on(5, 'pinches'), dur: 0.6, ease: ease.enter });
  tl.tween(brB, 1, { at: voice.on(5, 'balloons'), dur: 0.7, ease: ease.enter });
  tl.tween(sum, 1, { at: voice.on(5, 'roughly'), dur: 0.6, ease: ease.enter });

  // 6 · whole curves from the posterior
  tl.tween(post, 3, { at: voice.on(6, 'draw'), dur: 2.6, ease: ease.linear });
  tl.tween(postLbl, 1, { at: voice.on(6, 'draw'), dur: 0.5, ease: ease.enter });
  tl.tween(thread, 1, { at: voice.on(6, 'threads'), dur: 1.0, ease: ease.linear });
  tl.tween(gap, 1, { at: voice.on(6, 'invents'), dur: 0.8, ease: ease.enter });

  // 7 · ignorance, in closed form
  const ep = voice.on(7, 'epistemic');
  tl.tween(brA, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(brB, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(sum, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(postOp, 0, { at: ep, dur: 0.7, ease: ease.move });
  tl.tween(postLbl, 0, { at: ep, dur: 0.5, ease: ease.move });
  tl.tween(gap, 0, { at: ep, dur: 0.5, ease: ease.move });
  tl.tween(glow, 1, { at: ep, dur: 0.8, ease: ease.enter });
  tl.tween(ignLbl, 1, { at: ep, dur: 0.5, ease: ease.enter });
  tl.tween(refits, 1, { at: voice.on(7, 'ensemble'), dur: 1.2, ease: ease.draw });
  tl.tween(refitLbl, 1, { at: voice.on(7, 'ensemble'), dur: 0.5, ease: ease.enter });
  tl.tween(closed, 1, { at: voice.on(7, 'closed'), dur: 0.5, ease: ease.enter });

  // 8 · the price: one row per observation, cost as the cube
  tl.tween(side, 1, { at: voice.on(8, 'price'), dur: 1.3, ease: ease.move });
  tl.tween(closed, 0, { at: voice.on(8, 'price'), dur: 0.5, ease: ease.move });
  tl.tween(ignLbl, 0, { at: voice.on(8, 'price'), dur: 0.5, ease: ease.move });
  tl.tween(refitLbl, 0, { at: voice.on(8, 'grows'), dur: 0.5, ease: ease.move });
  tl.tween(rowLbl, 0, { at: voice.on(8, 'grows'), dur: 0.5, ease: ease.move });
  tl.tween(mat, 1, { at: voice.on(8, 'inverts'), dur: 0.7, ease: ease.enter });
  tl.tween(rows, 1, { at: voice.on(8, 'one row'), dur: 1.4, ease: ease.linear });
  tl.tween(cost, 1, { at: voice.on(8, 'cost'), dur: 0.5, ease: ease.enter });
  tl.tween(grow, 1, { at: voice.on(8, 'grows'), dur: 0.9, ease: ease.move });
  tl.tween(cube, 1, { at: voice.on(8, 'cube'), dur: 0.8, ease: ease.move });

  // 9 · small data, exact doubt; and beyond the formula, a question
  const sd = voice.on(9, 'Small data');
  tl.tween(side, 0, { at: sd, dur: 1.2, ease: ease.move });
  tl.tween(mat, 0, { at: sd, dur: 0.5, ease: ease.move });
  tl.tween(cost, 0, { at: sd, dur: 0.5, ease: ease.move });
  tl.tween(refits, 0, { at: sd, dur: 0.6, ease: ease.move });
  tl.tween(ignLbl, 1, { at: sd + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(glow, 0.4, { at: sd, dur: 0.8, ease: ease.move });
  tl.tween(small, 1, { at: sd, dur: 0.6, ease: ease.enter });
  tl.tween(qm, 1, { at: voice.on(9, 'stops'), dur: 1.8, ease: ease.move });

  return {
    tl, life, axes, old, fromCh1, oneLbl, cloud, gpLbl, distLbl, bell, noData, three, threeLbl, trace, tags, plaus, kern, pair,
    ruler, ell, ellLbl, learned, dots, obsLbl, cond, formula, loop, loopX, mean, meanLbl, band, bandLbl, exact, notEst, brA,
    brB, sum, post, postOp, postLbl, thread, gap, glow, ignLbl, refits, refitLbl, rowLbl, closed, side, mat, rows, grow, cost, small, cube, qm,
  };
}
const scene = buildScene();

/** a polyline through grid values */
function gridPath(vals: number[], sx: (x: number) => number, sy: (y: number) => number, upto = 4): string {
  const pts: string[] = [];
  for (let i = 0; i < N; i++) {
    const x = GX[i];
    if (x > upto + 1e-9) {
      const j = i - 1;
      const u = (upto - GX[j]) / 0.05;
      pts.push(`${sx(upto).toFixed(1)},${sy(lerp(vals[j], vals[i], u)).toFixed(1)}`);
      break;
    }
    pts.push(`${sx(x).toFixed(1)},${sy(vals[i]).toFixed(1)}`);
  }
  return pts.length > 1 ? `M${pts.join('L')}` : '';
}
const at = (vals: number[], x: number) => {
  const p = Math.max(0, Math.min(N - 1, x / 0.05));
  const i = Math.min(N - 2, Math.floor(p));
  return lerp(vals[i], vals[i + 1], p - i);
};

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const axes = s.get(scene.axes);
  const fromCh1 = s.get(scene.fromCh1);
  const cloud = s.get(scene.cloud);
  const three = s.get(scene.three);
  const trace = s.get(scene.trace);
  const tags = s.get(scene.tags);
  const plaus = s.get(scene.plaus);
  const kern = s.get(scene.kern);
  const pair = s.get(scene.pair);
  const ruler = s.get(scene.ruler);
  const ell = s.get(scene.ell);
  const dots = s.get(scene.dots);
  const cond = s.get(scene.cond);
  const mean = s.get(scene.mean);
  const band = s.get(scene.band);
  const brA = s.get(scene.brA);
  const brB = s.get(scene.brB);
  const post = s.get(scene.post);
  const postOp = s.get(scene.postOp);
  const thread = s.get(scene.thread);
  const gap = s.get(scene.gap);
  const glow = s.get(scene.glow);
  const refits = s.get(scene.refits);
  const side = s.get(scene.side);
  const mat = s.get(scene.mat);
  const rows = s.get(scene.rows);
  const grow = s.get(scene.grow);
  const cost = s.get(scene.cost);
  const cube = s.get(scene.cube);
  const qm = s.get(scene.qm);

  // the chart slides aside and shrinks while the bill is shown
  const k = lerp(1, 0.6, side);
  const sx = (x: number) => X0 + (sx0(x) - X0) * k + 10 * side;
  const sy = (y: number) => 340 + (sy0(y) - 340) * k;

  // the cloud: the twelve old curves become twelve prior draws, then many more join; after the data, all bend through it
  const theta = life * 0.12;
  const cloudCurves: { vals: number[]; op: number }[] = [];
  const cloudShown = Math.max(cloud, 0);
  const cloudBack = s.get(scene.dots) > 0 || cond > 0 ? 1 : 0;
  const cloudFade = (1 - three) * (1 - cloudBack) + cloudBack * (1 - band);
  if (cloudFade > 0.003 && fromCh1 > 0) {
    for (let i = 3; i < N_CLOUD; i++) {
      const extra = i >= 12;
      if (!extra && fromCh1 < 1) continue;
      const vis = extra ? stag(cloudShown, i - 12, N_CLOUD - 12, 6) : 1;
      const op = (cloudBack ? clamp01((dots - 0.0) * 3) : vis) * cloudFade;
      if (op <= 0.003) continue;
      const f = CLOUD_A[i].map((a, j) => a * Math.cos(theta + i) + CLOUD_B[i][j] * Math.sin(theta + i));
      const e = EPS[i];
      const eps = e[0].map((v, j) => v * Math.cos(theta + i) + e[1][j] * Math.sin(theta + i));
      cloudCurves.push({ vals: condition(f, eps, cond), op });
    }
  }
  const oldOp = s.get(scene.old) * (1 - fromCh1);

  // the three chosen draws (they live through the length-scale morph, then condition with the rest)
  const threeVals = [0, 1, 2].map((j) => condition(chosenAt(ell, j), EPS[N_CLOUD + j][0], cond));
  const threeOp = 1 - band;

  const bandTop = MEAN.map((m, i) => m + SD[i]);
  const bandBot = MEAN.map((m, i) => m - SD[i]);
  const qCut = lerp(4, 3.86, clamp01(qm * 1.6));

  const breathe = 0.5 + 0.5 * Math.sin(life * 1.4);
  const kx = 1.6;

  return (
    <>
      <CastDefs uid={UID} />
      <defs>
        <clipPath id={`${UID}-clip`}>
          <rect x={X0} y={60} width={X1 - X0 + 2} height={520} />
        </clipPath>
        <linearGradient id={`${UID}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE} stopOpacity="0.5" />
          <stop offset="0.5" stopColor={BLUE} stopOpacity="0.28" />
          <stop offset="1" stopColor={BLUE} stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${UID}-vignette)`} />

      {/* axes */}
      <g opacity={axes}>
        <line x1={sx(0)} y1={sy(0)} x2={sx(4 * axes)} y2={sy(0)} stroke={DIM} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="2 6" />
        <line x1={sx(0)} y1={sy(-2.6)} x2={sx(4 * axes)} y2={sy(-2.6)} stroke={DIM} strokeWidth={2} />
        <line x1={sx(0)} y1={sy(-2.6)} x2={sx(0)} y2={sy(-2.6) - (sy(-2.6) - sy(2.6)) * axes} stroke={DIM} strokeWidth={2} />
        <Label x={sx(4) - 6} y={sy(-2.6) - 14} size={22} color={DIM} anchor="end" weight={500} opacity={(1 - side) * (1 - kern)}>
          input x
        </Label>
      </g>

      <g clipPath={`url(#${UID}-clip)`}>
        {/* the gap, where the samples invent their stories */}
        {gap > 0.003 && <rect x={sx(1.55)} y={sy(2.6)} width={sx(2.85) - sx(1.55)} height={sy(-2.6) - sy(2.6)} fill={BLUE} opacity={0.07 * gap} />}

        {/* chapter 1's twelve curves, morphing into twelve prior draws */}
        {oldOp > 0.003 || fromCh1 < 1
          ? FITS.map((c, i) => {
              const target = i < 3 ? PRIOR3[i] : CLOUD_A[i].map((a, j) => a * Math.cos(theta + i) + CLOUD_B[i][j] * Math.sin(theta + i));
              const pts = GX.map((x, j) => {
                const xc = Math.min(x, 3.45);
                const ax = sx1(xc);
                const ay = sy1(Math.max(-7, evalCubic(c, xc)));
                return `${lerp(ax, sx(x), fromCh1).toFixed(1)},${lerp(ay, sy(target[j]), fromCh1).toFixed(1)}`;
              });
              if (fromCh1 >= 1) return null;
              return <path key={i} d={`M${pts.join('L')}`} fill="none" stroke={BLUE} strokeWidth={2} opacity={0.9} />;
            })
          : null}

        {/* the cloud of curves */}
        {cloudCurves.map((c, i) => (
            <path key={i} d={gridPath(c.vals, sx, sy)} fill="none" stroke={BLUE} strokeWidth={1.4} opacity={0.42 * c.op} />
          ))}

        {/* the band */}
        {band > 0.003 && (
          <g>
            <path
              d={bandPath((x) => at(MEAN, x) - at(SD, x) * band, (x) => at(MEAN, x) + at(SD, x) * band, 0, qCut, 120, sx, sy)}
              fill={`url(#${UID}-band)`}
              opacity={0.75 + 0.25 * glow * breathe}
            />
            <path d={gridPath(bandTop.map((v, i) => lerp(MEAN[i], v, band)), sx, sy, qCut)} fill="none" stroke={BLUE_LIT} strokeWidth={1.6} opacity={0.8} />
            <path d={gridPath(bandBot.map((v, i) => lerp(MEAN[i], v, band)), sx, sy, qCut)} fill="none" stroke={BLUE_LIT} strokeWidth={1.6} opacity={0.8} />
          </g>
        )}

        {/* twelve refits on resampled points, the ensemble's approximation */}
        {refits > 0.003 &&
          REFITS.map((r, i) => (
            <path key={i} d={gridPath(r, sx, sy, 4 * clamp01(refits * 1.3 - i * 0.025))} fill="none" stroke={BLUE_LIT} strokeWidth={1.5} strokeDasharray="5 5" opacity={0.85} />
          ))}

        {/* the three chosen draws */}
        {fromCh1 >= 1 &&
          threeOp > 0.003 &&
          threeVals.map((v, j) => {
            const bold = three;
            return (
              <g key={j}>
                <path d={gridPath(v, sx, sy)} fill="none" stroke={TINTS[j]} strokeWidth={lerp(1.4, 7, bold)} opacity={0.12 * bold * threeOp} />
                <path d={gridPath(v, sx, sy)} fill="none" stroke={mix(BLUE, TINTS[j], bold)} strokeWidth={lerp(1.4, 3.2, bold)} opacity={lerp(0.42, 1, bold) * threeOp} />
              </g>
            );
          })}

        {/* posterior draws, drawn out of the band */}
        {post > 0.003 &&
          postOp > 0.003 &&
          [0, 1, 2].map((j) => {
            const u = clamp01(post - j);
            if (u <= 0) return null;
            const v = condition(PRIOR3[j], EPS[N_CLOUD + j][0], 1);
            return (
              <g key={j} opacity={postOp}>
                <path d={gridPath(v, sx, sy, 4 * u)} fill="none" stroke={TINTS[j]} strokeWidth={7} opacity={0.14} />
                <path d={gridPath(v, sx, sy, 4 * u)} fill="none" stroke={TINTS[j]} strokeWidth={3} />
              </g>
            );
          })}

        {/* the posterior mean */}
        {mean > 0.003 && <path d={gridPath(MEAN, sx, sy, Math.min(4 * mean, qCut))} fill="none" stroke="#ffffff" strokeWidth={3.4} />}
      </g>

      {/* the trace beads and their names */}
      {three > 0.5 &&
        [0, 1, 2].map((j) => {
          const u = clamp01(trace - j);
          if (u <= 0 || u >= 1) return null;
          const x = 4 * u;
          return <circle key={j} cx={sx(x)} cy={sy(at(threeVals[j], x))} r={9} fill="#ffffff" stroke={TINTS[j]} strokeWidth={3} />;
        })}
      {[0, 1, 2].map((j) => {
        const op = clamp01(tags - j) * three;
        if (op <= 0.003) return null;
        const [tx, above] = TAG_POS[j];
        const ty = sy(at(threeVals[j], tx)) + (above ? -22 : 42);
        return (
          <Label key={j} x={sx(tx)} y={ty} size={30} color={TINTS[j]} anchor="middle" opacity={op}>
            {NAMES[j]}
          </Label>
        );
      })}

      {/* labels of the opening */}
      <Label x={X0 + 30} y={400} size={30} color={BLUE_LIT} opacity={s.get(scene.oneLbl)}>
        one curve at a time
      </Label>
      <Label x={640} y={78} size={38} weight={700} color={INK} anchor="middle" opacity={s.get(scene.gpLbl)}>
        Gaussian process
      </Label>
      <Label x={640} y={112} size={28} color={BLUE_LIT} anchor="middle" opacity={s.get(scene.distLbl)}>
        a probability distribution over curves
      </Label>
      <Bell x={sx(3.7)} y0={sy(0)} op={s.get(scene.bell)} sy={sy} />
      <Label x={640} y={86} size={34} weight={700} color={INK} anchor="middle" opacity={s.get(scene.noData)}>
        no data yet
      </Label>
      <Label x={X0 + 20} y={150} size={26} color={SOFT} opacity={s.get(scene.threeLbl)}>
        3 draws from the prior
      </Label>
      {plaus > 0.003 && (
        <g opacity={plaus * (1 - side)}>
          <Tick x={X0 + 50} y={196} s={1} color={RIGHT} u={plaus} />
          <Label x={X0 + 80} y={206} size={26} color={RIGHT}>
            all plausible
          </Label>
        </g>
      )}

      {/* the kernel: how strongly neighbours agree, and how far that reaches */}
      {kern > 0.003 && (
        <g opacity={kern}>
          <Label x={640} y={78} size={32} color={INK} anchor="middle">
            kernel = how much nearby inputs agree
          </Label>
          <path
            d={bandPath(() => -2.6, (x) => -2.6 + 0.9 * rbf(x, kx, ell), Math.max(0, kx - 3 * ell), Math.min(4, kx + 3 * ell), 60, sx, sy)}
            fill={BLUE}
            opacity={0.3}
          />
          <path d={bandPath(() => -2.6, (x) => -2.6 + 0.9 * rbf(x, kx, ell), Math.max(0, kx - 3 * ell), Math.min(4, kx + 3 * ell), 60, sx, sy)} fill="none" stroke={BLUE_LIT} strokeWidth={2} />
        </g>
      )}
      {pair > 0.003 && (
        <g opacity={pair}>
          {[kx, kx + 0.25].map((x) => (
            <circle key={x} cx={sx(x)} cy={sy(at(threeVals[0], x))} r={8} fill="#ffffff" stroke={TINTS[0]} strokeWidth={3} />
          ))}
          <path
            d={`M${sx(kx)},${sy(at(threeVals[0], kx)) - 22} v-10 H${sx(kx + 0.25)} v10`}
            fill="none"
            stroke={INK}
            strokeWidth={2.5}
          />
          <Label x={(sx(kx) + sx(kx + 0.25)) / 2} y={sy(at(threeVals[0], kx)) - 44} size={24} color={SOFT} anchor="middle">
            must agree
          </Label>
        </g>
      )}
      {ruler > 0.003 && (
        <g opacity={ruler}>
          <line x1={sx(kx)} y1={sy(-2.6) - 14} x2={sx(kx + ell)} y2={sy(-2.6) - 14} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <line x1={sx(kx)} y1={sy(-2.6) - 24} x2={sx(kx)} y2={sy(-2.6) - 4} stroke={INK} strokeWidth={3} />
          <line x1={sx(kx + ell)} y1={sy(-2.6) - 24} x2={sx(kx + ell)} y2={sy(-2.6) - 4} stroke={INK} strokeWidth={3} />
        </g>
      )}
      <Label x={sx(kx + ell / 2)} y={sy(-2.6) - 100} size={30} color={INK} anchor="middle" opacity={s.get(scene.ellLbl)}>
        {Math.abs(ell - 0.5) < 0.005 ? 'ℓ = 0.5, an example' : `ℓ = ${ell.toFixed(2)}`}
      </Label>
      <Label x={sx(kx + ell / 2)} y={sy(-2.6) - 136} size={24} color={DIM} weight={500} anchor="middle" opacity={s.get(scene.learned)}>
        in practice, learned from data
      </Label>

      {/* the six observations */}
      {XO.map((x, i) => {
        const u = stag(dots, i, XO.length, 3);
        if (u <= 0) return null;
        const e = ease.enter(u);
        const pulse = bump(stag(thread, i, XO.length, 2));
        return (
          <g key={i}>
            {pulse > 0.01 && <circle cx={sx(x)} cy={sy(YO[i])} r={14 + 10 * pulse} fill="none" stroke={CREAM} strokeWidth={2} opacity={pulse} />}
            <DataDot x={sx(x)} y={sy(YO[i]) - 50 * (1 - e)} r={8.5} color={CREAM} opacity={e} />
          </g>
        );
      })}
      <Label x={X0 + 20} y={sy(-2.6) - 18} size={22} color={DIM} weight={500} opacity={s.get(scene.obsLbl) * (1 - side)}>
        6 observations, an example
      </Label>

      {/* the formula, and no training loop */}
      {s.get(scene.formula) > 0.003 && (
        <MathLabel tex="\text{mean} = k_*^{\top} \,(K + \sigma^2 I)^{-1}\, y" x={560} y={80} fontSize={40} color={INK} opacity={s.get(scene.formula)} />
      )}
      {s.get(scene.loop) > 0.003 && (
        <g opacity={s.get(scene.loop)}>
          <path d="M1010,62 a22,22 0 1 1 -6,-15" fill="none" stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <path d="M1000,40 l10,8 l-12,4 z" fill={SOFT} />
          <line x1={980} y1={52} x2={1032} y2={104} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" opacity={s.get(scene.loopX)} />
          <Label x={1046} y={92} size={26} color={SOFT}>
            no training loop
          </Label>
        </g>
      )}

      {/* names for the posterior */}
      <Label x={sx(0.55)} y={sy(1.75)} size={28} color={INK} opacity={s.get(scene.meanLbl)}>
        posterior mean
      </Label>
      <Label x={sx(2.2)} y={sy(-1.45)} size={28} color={BLUE_LIT} anchor="middle" opacity={s.get(scene.bandLbl)}>
        ± 1 standard deviation
      </Label>
      {s.get(scene.exact) > 0.003 && (
        <g transform={`translate(${sx(3.15)},${sy(1.55)}) rotate(-8) scale(${0.6 + 0.4 * s.get(scene.exact)})`} opacity={s.get(scene.exact)}>
          <rect x={-74} y={-32} width={148} height={56} rx={8} fill="none" stroke={RIGHT} strokeWidth={4} />
          <text x={0} y={10} textAnchor="middle" fontSize={34} fontWeight={800} fill={RIGHT} fontFamily="ui-sans-serif, system-ui" letterSpacing={3}>
            EXACT
          </text>
        </g>
      )}
      {s.get(scene.notEst) > 0.003 && (
        <g opacity={s.get(scene.notEst)}>
          <Label x={sx(3.15)} y={sy(1.55) + 64} size={28} color={DIM} anchor="middle">
            estimated
          </Label>
          <line x1={sx(3.15) - 70} y1={sy(1.55) + 54} x2={sx(3.15) + 70} y2={sy(1.55) + 54} stroke={TROUBLE} strokeWidth={4} />
        </g>
      )}

      {/* pinch and balloon */}
      {brA > 0.003 && (
        <g opacity={brA}>
          <Bracket x={sx(1.0)} y0={sy(at(MEAN, 1.0) + SD_OBS)} y1={sy(at(MEAN, 1.0) - SD_OBS)} />
          <Label x={sx(1.0)} y={sy(at(MEAN, 1.0) + SD_OBS) - 36} size={30} color={BLUE_LIT} anchor="middle">
            {`± ${SD_OBS.toFixed(2)}`}
          </Label>
        </g>
      )}
      {brB > 0.003 && (
        <g opacity={brB}>
          <Bracket x={sx(2.2)} y0={sy(at(MEAN, 2.2) + SD_GAP * brB)} y1={sy(at(MEAN, 2.2) - SD_GAP * brB)} />
          <Label x={sx(2.2)} y={sy(at(MEAN, 2.2) - SD_GAP) + 44} size={30} color={BLUE_LIT} anchor="middle">
            {`± ${SD_GAP.toFixed(2)}`}
          </Label>
        </g>
      )}
      <g opacity={s.get(scene.sum)}>
        <Label x={640} y={84} size={52} weight={700} color={INK} anchor="middle">
          {`${SD_GAP.toFixed(2)} ÷ ${SD_OBS.toFixed(2)} ≈ ${Math.round(SD_GAP / SD_OBS)}`}
        </Label>
        <Label x={640} y={116} size={22} color={DIM} anchor="middle" weight={500}>
          about ten times · this example
        </Label>
      </g>
      <Label x={X0 + 20} y={150} size={26} color={SOFT} opacity={s.get(scene.postLbl) * postOp}>
        3 draws from the posterior
      </Label>

      {/* ignorance, two ways */}
      <Label x={sx(2.2)} y={sy(1.95)} size={38} weight={700} color={BLUE} anchor="middle" opacity={s.get(scene.ignLbl)}>
        ignorance
      </Label>
      <Label x={sx(2.2)} y={sy(1.95) + 34} size={26} color={BLUE_LIT} anchor="middle" opacity={s.get(scene.closed)}>
        Gaussian process: closed form
      </Label>
      <Label x={sx(2.2)} y={sy(-1.9)} size={26} color={BLUE_LIT} anchor="middle" opacity={s.get(scene.refitLbl)}>
        ensemble: 12 refits, approximate
      </Label>

      {/* the bill: one row per observation, and the cube */}
      {mat > 0.003 && <Matrix op={mat} grow={grow} rows={rows} rowLbl={s.get(scene.rowLbl)} />}
      {cost > 0.003 && (
        <g opacity={cost}>
          <line x1={1090} y1={470} x2={1220} y2={470} stroke={DIM} strokeWidth={2} />
          <rect x={1100} y={470 - 30} width={44} height={30} rx={4} fill={BLUE} />
          <rect x={1162} y={470 - 30 - 210 * cube} width={44} height={30 + 210 * cube} rx={4} fill={BLUE_LIT} opacity={grow} />
          <Label x={1122} y={500} size={22} color={SOFT} anchor="middle">
            6
          </Label>
          <Label x={1184} y={500} size={22} color={SOFT} anchor="middle" opacity={grow}>
            12
          </Label>
          <Label x={1155} y={432 - 210 * cube} size={24} color={BLUE_LIT} anchor="middle" opacity={grow}>
            {`${(1 + 7 * cube).toFixed(0)}× work`}
          </Label>
        </g>
      )}
      <Label x={980} y={560} size={28} color={INK} anchor="middle" opacity={cube * cost}>
        2× the data = 2³ = 8× the work
      </Label>

      {/* the end: small data, exact doubt */}
      <Label x={640} y={80} size={34} weight={700} color={INK} anchor="middle" opacity={s.get(scene.small)}>
        small data, exact doubt
      </Label>
      <Label x={640} y={114} size={24} color={DIM} anchor="middle" weight={500} opacity={s.get(scene.small)}>
        cost grows as n³
      </Label>
      {qm > 0.003 &&
        QMARK.map(([tx, ty], i) => {
          const [ux, uy] = QSTART[i];
          const u = ease.move(clamp01(qm * 1.3 - (i / QMARK.length) * 0.3));
          return <circle key={i} cx={lerp(sx(ux), tx, u)} cy={lerp(sy(uy), ty, u)} r={i === QMARK.length - 1 ? 7 : 4} fill={BLUE_LIT} opacity={0.9} />;
        })}
    </>
  );
}

function Bracket({ x, y0, y1 }: { x: number; y0: number; y1: number }) {
  return (
    <g stroke={INK} strokeWidth={3} strokeLinecap="round">
      <line x1={x} y1={y0} x2={x} y2={y1} />
      <line x1={x - 12} y1={y0} x2={x + 12} y2={y0} />
      <line x1={x - 12} y1={y1} x2={x + 12} y2={y1} />
    </g>
  );
}

/** a bell on its side at one input: the chances of the curve's value there */
function Bell({ x, y0, op, sy }: { x: number; y0: number; op: number; sy: (y: number) => number }) {
  if (op <= 0.003) return null;
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const v = -2.4 + (4.8 * i) / 40;
    pts.push(`${(x + 90 * Math.exp(-0.5 * v * v) * op).toFixed(1)},${sy(v).toFixed(1)}`);
  }
  return (
    <g opacity={op}>
      <line x1={x} y1={sy(2.4)} x2={x} y2={sy(-2.4)} stroke={INK} strokeWidth={2} strokeDasharray="4 5" />
      <path d={`M${x},${sy(2.4)} L${pts.join('L')} L${x},${sy(-2.4)} Z`} fill={BLUE} opacity={0.25} />
      <path d={`M${pts.join('L')}`} fill="none" stroke={BLUE_LIT} strokeWidth={2.5} />
      <Label x={x - 12} y={y0 - 120} size={24} color={BLUE_LIT} anchor="end">
        Gaussian = bell-shaped
      </Label>
      <Label x={x - 12} y={y0 - 92} size={24} color={BLUE_LIT} anchor="end">
        chances
      </Label>
    </g>
  );
}

/** the kernel matrix, one row per observation; it doubles to 12 × 12 */
function Matrix({ op, grow, rows, rowLbl }: { op: number; grow: number; rows: number; rowLbl: number }) {
  const size = 260;
  const x0 = 790;
  const y0 = 170;
  const n = grow < 0.5 ? 6 : 12;
  const K = n === 6 ? K6 : K12;
  const cell = size / n;
  const fade = grow < 0.5 ? 1 - grow * 2 : (grow - 0.5) * 2;
  const lit = Math.floor(rows * 6.999);
  const cells = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const v = K[i][j];
      const rowLit = n === 6 && rows > 0 && rows < 1 && i === lit ? 0.35 : 0;
      cells.push(
        <rect
          key={`${i}-${j}`}
          x={x0 + j * cell + 1}
          y={y0 + i * cell + 1}
          width={cell - 2}
          height={cell - 2}
          rx={2}
          fill={mix('#16233a', BLUE_LIT, Math.min(1, v + rowLit))}
          opacity={0.35 + 0.65 * Math.min(1, v + rowLit + 0.15)}
        />,
      );
    }
  return (
    <g opacity={op}>
      <g opacity={fade}>{cells}</g>
      <rect x={x0 - 4} y={y0 - 4} width={size + 8} height={size + 8} rx={6} fill="none" stroke={DIM} strokeWidth={1.5} />
      <Label x={x0 + size / 2} y={y0 - 22} size={28} color={INK} anchor="middle">
        {grow < 0.5 ? 'n = 6 points: 6 × 6' : 'n = 12 points: 12 × 12'}
      </Label>
      <Label x={x0 + size / 2} y={y0 + size + 40} size={24} color={SOFT} anchor="middle" opacity={rowLbl}>
        one row per observation
      </Label>
    </g>
  );
}

export const vizScene = () => scene;

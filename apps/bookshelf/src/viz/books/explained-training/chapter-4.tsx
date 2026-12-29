// Training, chapter 4: one curve plot. Twelve noisy points, thirty resampled training sets, a flexible and a stiff
// model fitted to every one, a slice at one input, the three-part ledger, a sketch of double descent, and the recap.
import { Timeline, ease, mulberry32, gaussian, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import { ADAM, BALL, BOWL, BOWL_HI, DIM, HALO, INK, MOM, Marble, MarbleDefs, NOISE, SOFT, Txt, Backdrop, clamp01, lerp, smooth, stag } from './cast';
import type { Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-training-4';

// ── the truth, the noise, thirty seeded training sets of twelve ───────────
const TRUE_F = (x: number) => 0.65 * Math.sin(2.6 * x) + 0.25 * x;
const SIGMA = 0.13;
const NOISE_VAR = SIGMA * SIGMA; // 0.0169
const N_SETS = 30;
const N_PTS = 12;

interface Dataset {
  xs: number[];
  ys: number[];
}
const SETS: Dataset[] = [];
{
  const rand = mulberry32(11);
  const gauss = gaussian(rand);
  for (let s = 0; s < N_SETS; s++) {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < N_PTS; i++) {
      const x = -0.95 + (1.9 * i) / (N_PTS - 1) + 0.06 * (rand() - 0.5);
      xs.push(x);
      ys.push(TRUE_F(x) + SIGMA * gauss());
    }
    SETS.push({ xs, ys });
  }
}

// ── least squares by hand: normal equations, Gaussian elimination ─────────
function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / piv;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / M[r][r];
  }
  return x;
}
function fitPoly(ds: Dataset, deg: number): number[] {
  const m = deg + 1;
  const A: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const b = new Array<number>(m).fill(0);
  for (let i = 0; i < ds.xs.length; i++) {
    const pows = [1];
    for (let p = 1; p <= deg; p++) pows.push(pows[p - 1] * ds.xs[i]);
    for (let r = 0; r < m; r++) {
      b[r] += pows[r] * ds.ys[i];
      for (let c = 0; c < m; c++) A[r][c] += pows[r] * pows[c];
    }
  }
  for (let r = 0; r < m; r++) A[r][r] += 1e-9; // numerical stability only
  return solveLinear(A, b);
}
const evalPoly = (c: readonly number[], x: number) => {
  let s = 0;
  for (let p = c.length - 1; p >= 0; p--) s = s * x + c[p];
  return s;
};
const STIFF = SETS.map((ds) => fitPoly(ds, 2));
const FLEX = SETS.map((ds) => fitPoly(ds, 9));

// ── the decomposition at the probe input x = 0.55 ─────────────────────────
const X0 = 0.55;
const TRUTH0 = TRUE_F(X0); // ≈ 0.781
interface Ledger {
  preds: number[];
  mean: number;
  bias2: number;
  variance: number;
  measured: number;
  lo: number;
  hi: number;
}
function ledger(fits: readonly number[][]): Ledger {
  const preds = fits.map((c) => evalPoly(c, X0));
  const mean = preds.reduce((a, b) => a + b, 0) / preds.length;
  const bias2 = (mean - TRUTH0) ** 2;
  const variance = preds.reduce((a, p) => a + (p - mean) ** 2, 0) / preds.length;
  // check: 4,000 fresh noisy targets at x0, cycled over the thirty models
  const g = gaussian(mulberry32(99));
  let ese = 0;
  for (let k = 0; k < 4000; k++) ese += (preds[k % preds.length] - (TRUTH0 + SIGMA * g())) ** 2;
  return { preds, mean, bias2, variance, measured: ese / 4000, lo: Math.min(...preds), hi: Math.max(...preds) };
}
const LS = ledger(STIFF); // bias² 0.0481, variance 0.0028
const LF = ledger(FLEX); // bias² 0.0007, variance 0.0116
const f4 = (v: number) => v.toFixed(4);
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
/** the sum of the three parts as printed, so the arithmetic on stage is exact */
const shownSum = (l: Ledger) => f4(r4(l.bias2) + r4(l.variance) + r4(NOISE_VAR));

// ── curves sampled once ────────────────────────────────────────────────────
const CLIP = 1.32;
const clip = (v: number) => Math.max(-CLIP, Math.min(CLIP, v));
const NS = 110;
const XS = Array.from({ length: NS + 1 }, (_, j) => -1 + (2 * j) / NS);
const TV = XS.map(TRUE_F);
const FV = FLEX.map((c) => XS.map((x) => evalPoly(c, x)));
const SV = STIFF.map((c) => XS.map((x) => evalPoly(c, x)));
const meanOf = (V: number[][]) => XS.map((_, j) => V.reduce((a, r) => a + r[j], 0) / V.length);
const stdOf = (V: number[][], m: number[]) => XS.map((_, j) => Math.sqrt(V.reduce((a, r) => a + (r[j] - m[j]) ** 2, 0) / V.length));
const MF = meanOf(FV);
const SF = stdOf(FV, MF);
const MS = meanOf(SV);
const SS = stdOf(SV, MS);
const GAP_XS = [-0.82, -0.58, 0.32, 0.62, 0.9];
// the pointwise mean of thirty polynomials is the polynomial with the mean coefficients
const MS_COEF = STIFF[0].map((_, i) => STIFF.reduce((a, c) => a + c[i], 0) / STIFF.length);

// ── the sketch of error against model size (a sketch, not data) ───────────
const skBias = (c: number) => 0.06 + 0.8 * Math.exp(-6 * c);
const skVar = (c: number) => 0.05 * Math.exp(5.545 * c);
const skU = (c: number) => skBias(c) + skVar(c);
const C_A = 0.45;
const C_P = 0.55;
const PEAK = 1.04;
function skTotal(c: number) {
  if (c <= C_A) return skU(c);
  if (c >= C_P) return 0.28 + (PEAK - 0.28) * Math.exp(-(c - C_P) / 0.12);
  // Hermite from the U at C_A to the peak at C_P
  const h = C_P - C_A;
  const u = (c - C_A) / h;
  const y0 = skU(C_A);
  const m0 = (skU(C_A + 1e-4) - skU(C_A - 1e-4)) / 2e-4;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
  const h10 = u ** 3 - 2 * u ** 2 + u;
  const h01 = -2 * u ** 3 + 3 * u ** 2;
  return h00 * y0 + h10 * h * m0 + h01 * PEAK;
}
const U_MIN_C = Math.log(4.8 / 0.27725) / 11.545; // where the U bottoms out

// ── recap data: the stretched valley of chapter 1, walked again ───────────
const VALLEY_CRAWL: Pt[] = [];
{
  let x = -2.6;
  let y = 0.9;
  VALLEY_CRAWL.push([x, y]);
  for (let k = 0; k < 200; k++) {
    x -= 0.01 * x;
    y -= 0.01 * 25 * y;
    if (k % 4 === 3) VALLEY_CRAWL.push([x, y]);
  }
}
const VALLEY_MOM: Pt[] = [];
{
  let x = -2.6;
  let y = 0.9;
  let vx = 0;
  let vy = 0;
  VALLEY_MOM.push([x, y]);
  for (let k = 0; k < 16; k++) {
    vx = (4 / 9) * vx - (1 / 9) * x;
    vy = (4 / 9) * vy - (1 / 9) * 25 * y;
    x += vx;
    y += vy;
    VALLEY_MOM.push([x, y]);
  }
}
const CLOUD: Pt[] = [];
{
  const g = gaussian(mulberry32(5));
  for (let i = 0; i < 44; i++) CLOUD.push([g() * 0.5, g() * 0.5]);
}

// ── stage geometry ────────────────────────────────────────────────────────
const PY = (y: number) => 290 - 160 * y;
const PLOT_WIDE = { x0: 100, x1: 860 };
const PLOT_NARROW = { x0: 64, x1: 680 };
// the slice columns: magnified 2.5× about the truth
const COL_S = 880;
const COL_F = 1110;
const COL_Y = 290;
const COL_Z = 400;
const colY = (v: number) => COL_Y - (v - TRUTH0) * COL_Z;
// the ledger
const BAR_W = 150;
const BAR_S = 470;
const BAR_F = 840;
const BAR_BASE = 480;
const BAR_K = 5000; // px per unit of squared error
// the sketch
const SX0 = 200;
const SX1 = 1080;
const SY0 = 470;
const SX = (c: number) => lerp(SX0, SX1, c);
const SY = (v: number) => SY0 - 330 * (v / 1.1);

/** a polyline through curve values, clipped at the frame */
function curvePath(vals: readonly number[], X: (x: number) => number, from = 0, to = 1) {
  const j0 = Math.round(from * NS);
  const j1 = Math.round(to * NS);
  let d = '';
  for (let j = j0; j <= j1; j++) d += `${j === j0 ? 'M' : 'L'}${X(XS[j]).toFixed(1)},${PY(clip(vals[j])).toFixed(1)}`;
  return d;
}
function bandPath(mid: readonly number[], half: readonly number[], X: (x: number) => number) {
  let d = '';
  for (let j = 0; j <= NS; j++) d += `${j === 0 ? 'M' : 'L'}${X(XS[j]).toFixed(1)},${PY(clip(mid[j] + half[j])).toFixed(1)}`;
  for (let j = NS; j >= 0; j--) d += `L${X(XS[j]).toFixed(1)},${PY(clip(mid[j] - half[j])).toFixed(1)}`;
  return d + 'Z';
}
function fnPath(f: (c: number) => number, c0: number, c1: number, n = 90) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const c = lerp(c0, c1, i / n);
    d += `${i === 0 ? 'M' : 'L'}${SX(c).toFixed(1)},${SY(Math.min(1.1, f(c))).toFixed(1)}`;
  }
  return d;
}

// pips on a die face, in unit coordinates
const PIPS: Record<number, Pt[]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: 0, dur: T, ease: ease.linear });
  const on = (n: number, w: string) => voice.on(n, w) - 0.1;
  const fadeIn = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 1, { at, dur, ease: ease.enter });
  const fadeOut = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });
  const ch = (name: string, v = 0) => tl.channel(name, v);

  // the plot frame is there from the first frame
  const frame = ch('frame');
  fadeIn(frame, 0, 0.5);
  const px0 = ch('px0', PLOT_WIDE.x0);
  const px1 = ch('px1', PLOT_WIDE.x1);

  // line 0: twelve points, one flexible fit
  const pts = ch('pts');
  tl.tween(pts, 1, { at: on(0, 'Twelve'), dur: 1.9, ease: ease.linear });
  const ptsTag = ch('ptsTag');
  fadeIn(ptsTag, on(0, 'points,'));
  const fit = ch('fit'); // the bold flexible fit, drawn left to right
  tl.tween(fit, 1, { at: on(0, 'degree'), dur: 2.2, ease: ease.draw });
  const degTag = ch('degTag');
  fadeIn(degTag, on(0, 'nine,'));
  const thread = ch('thread'); // a light running along the fit, through the points
  tl.tween(thread, 1, { at: on(0, 'threads'), dur: 2.2, ease: ease.move });
  fadeOut(ptsTag, voice.at(1));
  fadeOut(degTag, voice.at(1));

  // line 1: the smooth truth, the noise, one roll of the dice
  const truth = ch('truth');
  tl.tween(truth, 1, { at: on(1, 'smooth'), dur: 1.4, ease: ease.draw });
  const fitDim = ch('fitDim');
  tl.tween(fitDim, 1, { at: on(1, 'smooth'), dur: 0.8, ease: ease.move });
  const resid = ch('resid');
  tl.tween(resid, 1, { at: on(1, 'noise,'), dur: 0.8, ease: ease.enter });
  const sumTag = ch('sumTag');
  fadeIn(sumTag, on(1, 'noise,'));
  const die = ch('die');
  fadeIn(die, on(1, 'one'), 0.4);
  const roll = ch('roll'); // quarter-turns of the die
  tl.tween(roll, 4, { at: on(1, 'roll'), dur: 0.9, ease: ease.move });

  // line 2: roll again; fresh points; the fit whips
  fadeOut(resid, on(2, 'roll'), 0.4);
  fadeOut(sumTag, on(2, 'roll'), 0.4);
  tl.tween(roll, 8, { at: on(2, 'roll'), dur: 0.9, ease: ease.move });
  const sameTag = ch('sameTag');
  fadeIn(sameTag, on(2, 'Same'));
  const dset = ch('dset'); // which training set the points show
  tl.tween(dset, 1, { at: on(2, 'fresh'), dur: 0.8, ease: ease.move });
  const fset = ch('fset'); // which training set the bold fit belongs to
  tl.tween(fset, 1, { at: on(2, 'whips'), dur: 0.8, ease: ease.move });

  // line 3: thirty times: spaghetti
  fadeOut(sameTag, voice.at(3));
  tl.tween(dset, N_SETS - 1, { at: on(3, 'thirty'), dur: voice.on(3, 'cloud') - voice.on(3, 'thirty'), ease: ease.linear });
  tl.tween(roll, 8 + 4 * (N_SETS - 2), { at: on(3, 'thirty'), dur: voice.on(3, 'cloud') - voice.on(3, 'thirty'), ease: ease.linear });
  const spag = ch('spag');
  tl.set(spag, 1, on(3, 'thirty'));
  const fitOut = ch('fitOut');
  fadeOut(fitDim, on(3, 'thirty'), 0.01);
  tl.tween(fitOut, 1, { at: on(3, 'thirty'), dur: 0.5, ease: ease.move });
  const ptsOut = ch('ptsOut');
  tl.tween(ptsOut, 1, { at: on(3, 'cloud'), dur: 0.6, ease: ease.move });
  const spagTag = ch('spagTag');
  fadeIn(spagTag, on(3, 'cloud'));
  const wild = ch('wild'); // "depends wildly": the spaghetti brightens
  tl.tween(wild, 1, { at: on(3, 'wildly'), dur: 0.5, ease: ease.enter });
  tl.tween(wild, 0, { at: on(3, 'wildly') + 0.6, dur: 0.9, ease: ease.move });

  // line 4: that spread is variance; the mean hugs the truth
  fadeOut(spagTag, voice.at(4), 0.4);
  const band = ch('band');
  fadeIn(band, on(4, 'spread'), 0.7);
  const varTag = ch('varTag');
  fadeIn(varTag, on(4, 'spread'));
  const fmean = ch('fmean');
  tl.tween(fmean, 1, { at: on(4, 'average'), dur: 1.4, ease: ease.draw });
  const meanTag = ch('meanTag');
  fadeIn(meanTag, on(4, 'mean'));
  const hug = ch('hug');
  tl.tween(hug, 1, { at: on(4, 'hugs'), dur: 0.5, ease: ease.enter });
  tl.tween(hug, 0, { at: on(4, 'hugs') + 0.7, dur: 1.0, ease: ease.move });

  // line 5: the same thirty datasets, a stiff model
  const l5 = voice.at(5);
  fadeOut(spag, l5, 0.7);
  fadeOut(band, l5, 0.5);
  fadeOut(fmean, l5, 0.5);
  fadeOut(varTag, l5, 0.4);
  fadeOut(meanTag, l5, 0.4);
  const sameSets = ch('sameSets');
  fadeIn(sameSets, on(5, 'same'));
  const stiffTag = ch('stiffTag');
  fadeIn(stiffTag, on(5, 'stiff'));
  const stiffIn = ch('stiffIn');
  tl.tween(stiffIn, 1, { at: on(5, 'fits'), dur: 1.3, ease: ease.linear });
  tl.tween(roll, 8 + 4 * (N_SETS - 2) + 12, { at: on(5, 'fits'), dur: 1.3, ease: ease.move });
  const sband = ch('sband');
  fadeIn(sband, on(5, 'spread'), 0.6);
  const neverTag = ch('neverTag');
  fadeIn(neverTag, on(5, 'far'));

  // line 6: the average misses the bends: bias
  const l6 = voice.at(6);
  fadeOut(sameSets, l6, 0.4);
  fadeOut(die, l6, 0.5);
  fadeOut(sband, l6, 0.5);
  fadeOut(neverTag, l6, 0.4);
  const smean = ch('smean');
  tl.tween(smean, 1, { at: on(6, 'average'), dur: 1.2, ease: ease.draw });
  const bundleDim = ch('bundleDim');
  tl.tween(bundleDim, 1, { at: on(6, 'average'), dur: 0.8, ease: ease.move });
  const gaps = ch('gaps');
  tl.tween(gaps, 1, { at: on(6, 'bends'), dur: 1.0, ease: ease.linear });
  fadeOut(stiffTag, on(6, 'extra'), 0.4);
  const dataTag = ch('dataTag');
  fadeIn(dataTag, on(6, 'extra'));
  const gapPulse = ch('gapPulse');
  tl.tween(gapPulse, 1, { at: on(6, 'fixes'), dur: 1.2, ease: ease.linear });
  const biasTag = ch('biasTag');
  fadeIn(biasTag, on(6, 'wrong'));

  // line 7: freeze one input; a vertical slice
  const l7 = voice.at(7);
  for (const c of [smean, gaps, dataTag, biasTag]) fadeOut(c, l7, 0.5);
  tl.tween(px0, PLOT_NARROW.x0, { at: l7, dur: 1.2, ease: ease.move });
  tl.tween(px1, PLOT_NARROW.x1, { at: l7, dur: 1.2, ease: ease.move });
  tl.tween(spag, 0.5, { at: l7, dur: 0.8, ease: ease.move });
  tl.tween(bundleDim, 0.4, { at: l7, dur: 0.8, ease: ease.move });
  const slice = ch('slice');
  tl.tween(slice, 1, { at: on(7, 'input'), dur: 0.9, ease: ease.draw });
  const sliceTag = ch('sliceTag');
  fadeIn(sliceTag, on(7, 'vertical'));
  const sdots = ch('sdots');
  tl.tween(sdots, 1, { at: on(7, 'Every'), dur: 1.0, ease: ease.linear });
  const dotTag = ch('dotTag');
  fadeIn(dotTag, on(7, 'dot'));
  const goS = ch('goS');
  tl.tween(goS, 1, { at: on(7, 'thirty stiff'), dur: 1.1, ease: ease.move });
  const goF = ch('goF');
  tl.tween(goF, 1, { at: on(7, 'thirty flexible'), dur: 1.1, ease: ease.move });
  const curvesOut = ch('curvesOut');
  tl.tween(curvesOut, 0.6, { at: voice.end(7), dur: 0.8, ease: ease.move });

  // line 8: two targets
  const l8 = voice.at(8);
  fadeOut(dotTag, l8, 0.4);
  const rings = ch('rings');
  fadeIn(rings, on(8, 'stiff'), 0.6);
  const tagS = ch('tagS');
  fadeIn(tagS, on(8, 'cluster'));
  const tagF = ch('tagF');
  fadeIn(tagF, on(8, 'scatter'));
  const brS = ch('brS');
  tl.tween(brS, 1, { at: on(8, 'Bias'), dur: 0.6, ease: ease.enter });
  const brF = ch('brF');
  tl.tween(brF, 1, { at: on(8, 'variance,'), dur: 0.6, ease: ease.enter });

  // line 9: the accounting
  const plotOut = ch('plotOut');
  tl.tween(plotOut, 1, { at: on(9, 'accounting.'), dur: 0.7, ease: ease.move });
  const barS = ch('barS'); // the stiff bar rises (as an outline of its total)
  tl.tween(barS, 1, { at: on(9, 'Expected'), dur: 1.0, ease: ease.enter });
  const head = ch('head');
  fadeIn(head, on(9, 'splits'));
  const partB = ch('partB');
  fadeIn(partB, on(9, 'squared bias'), 0.6);
  const partV = ch('partV');
  fadeIn(partV, on(9, 'variance,'), 0.6);
  const partN = ch('partN');
  fadeIn(partN, on(9, 'noise'), 0.6);

  // line 10: the numbers add up
  const nums = ch('nums');
  fadeIn(nums, on(10, 'numbers'));
  const barF = ch('barF');
  tl.tween(barF, 1, { at: on(10, 'numbers'), dur: 1.0, ease: ease.enter });
  const sums = ch('sums');
  fadeIn(sums, on(10, 'add'));
  const check = ch('check');
  fadeIn(check, on(10, 'third'));
  const hiB = ch('hiB');
  tl.tween(hiB, 1, { at: on(10, 'mostly bias;'), dur: 1.2, ease: ease.linear });
  const hiV = ch('hiV');
  tl.tween(hiV, 1, { at: on(10, 'mostly variance'), dur: 1.2, ease: ease.linear });
  const floor = ch('floor');
  tl.tween(floor, 1, { at: on(10, 'same noise'), dur: 0.7, ease: ease.draw });

  // line 11: two habits; the classic U; huge models beat the trade
  const l11 = voice.at(11);
  const ledgerOut = ch('ledgerOut');
  tl.tween(ledgerOut, 1, { at: l11, dur: 0.6, ease: ease.move });
  const axes = ch('axes');
  tl.tween(axes, 1, { at: l11 + 0.3, dur: 0.7, ease: ease.draw });
  const habits = ch('habits');
  tl.tween(habits, 1, { at: on(11, 'two'), dur: 1.0, ease: ease.draw });
  const litB = ch('litB');
  tl.tween(litB, 1, { at: on(11, 'wrong the same'), dur: 0.4, ease: ease.enter });
  tl.tween(litB, 0, { at: on(11, 'wrong the same') + 1.3, dur: 0.5, ease: ease.move });
  const litV = ch('litV');
  tl.tween(litV, 1, { at: on(11, 'wrong a different'), dur: 0.4, ease: ease.enter });
  tl.tween(litV, 0, { at: on(11, 'wrong a different') + 1.6, dur: 0.5, ease: ease.move });
  const uCurve = ch('uCurve');
  tl.tween(uCurve, 1, { at: on(11, 'Classically'), dur: 0.9, ease: ease.draw });
  const seesaw = ch('seesaw');
  fadeIn(seesaw, on(11, 'trade'), 0.3);
  const tilt = ch('tilt');
  tl.tween(tilt, 1, { at: on(11, 'trade'), dur: 1.4, ease: ease.linear });
  const huge = ch('huge');
  tl.tween(huge, 1, { at: on(11, 'Huge'), dur: 1.3, ease: ease.draw });
  const hugeTag = ch('hugeTag');
  fadeIn(hugeTag, on(11, 'models'));

  // line 12: the whole book, four marks
  const sketchOut = ch('sketchOut');
  tl.tween(sketchOut, 1, { at: on(12, 'book.'), dur: 0.6, ease: ease.move });
  const recap = ch('recap');
  tl.tween(recap, 1, { at: on(12, 'book.') + 0.6, dur: 0.7, ease: ease.enter });
  const mValley = ch('mValley');
  fadeIn(mValley, on(12, 'stretched'), 0.7);
  const mSched = ch('mSched');
  fadeIn(mSched, on(12, 'schedules'), 0.7);
  const mBatch = ch('mBatch');
  fadeIn(mBatch, on(12, 'batches'), 0.7);
  const mHabit = ch('mHabit');
  fadeIn(mHabit, on(12, 'two habits'), 0.7);

  return {
    tl, flow, frame, px0, px1, pts, ptsTag, fit, degTag, thread, truth, fitDim, resid, sumTag, die, roll, sameTag, dset, fset,
    spag, fitOut, ptsOut, spagTag, wild, band, varTag, fmean, meanTag, hug, sameSets, stiffTag, stiffIn, sband, neverTag,
    smean, bundleDim, gaps, dataTag, gapPulse, biasTag, slice, sliceTag, sdots, dotTag, goS, goF, curvesOut, rings, tagS, tagF,
    brS, brF, plotOut, barS, head, partB, partV, partN, nums, barF, sums, check, hiB, hiV, floor, ledgerOut, axes, habits,
    litB, litV, uCurve, seesaw, tilt, huge, hugeTag, sketchOut, recap, mValley, mSched, mBatch, mHabit,
  };
}
const scene = buildScene();

/** a die, tumbling through quarter-turns */
function Die({ x, y, size, roll, opacity }: { x: number; y: number; size: number; roll: number; opacity: number }) {
  if (opacity <= 0.002) return null;
  const k = Math.floor(roll + 1e-6);
  const frac = roll - k;
  const face = ((k * 5 + 2) % 6) + 1;
  const ang = roll * 90;
  const squash = 1 - 0.22 * Math.sin(Math.PI * frac);
  const lift = -14 * Math.sin(Math.PI * frac);
  const h = size / 2;
  return (
    <g opacity={opacity} transform={`translate(${x},${y + lift}) rotate(${ang.toFixed(2)}) scale(${squash.toFixed(3)},1)`}>
      <rect x={-h} y={-h} width={size} height={size} rx={size * 0.18} fill={INK} stroke={HALO} strokeWidth={3} />
      {PIPS[face].map(([u, v], i) => (
        <circle key={i} cx={u * size * 0.27} cy={v * size * 0.27} r={size * 0.085} fill={HALO} />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const flow = g(scene.flow);
  const t = s.t;
  const x0 = g(scene.px0);
  const x1 = g(scene.px1);
  const PX = (x: number) => x0 + ((x + 1.05) / 2.1) * (x1 - x0);
  const plotOp = (1 - g(scene.plotOut)) * g(scene.frame);
  const curvesOp = 1 - g(scene.curvesOut);

  // the data points: set dset (interpolated while the dice roll)
  const dset = g(scene.dset);
  const ka = Math.min(N_SETS - 1, Math.floor(dset));
  const kb = Math.min(N_SETS - 1, ka + 1);
  const fr = smooth(dset - ka);
  const ptsU = g(scene.pts);
  const ptsOp = 1 - g(scene.ptsOut);
  const ptsNow: Pt[] = SETS[ka].xs.map((x, i) => [lerp(x, SETS[kb].xs[i], fr), lerp(SETS[ka].ys[i], SETS[kb].ys[i], fr)]);

  // the bold flexible fit
  const fset = g(scene.fset);
  const fitU = g(scene.fit);
  const fitOp = (1 - 0.55 * g(scene.fitDim)) * (1 - g(scene.fitOut));
  const fitVals = XS.map((_, j) => lerp(FV[0][j], FV[1][j], smooth(fset)));
  const thread = g(scene.thread);
  const threadX = lerp(-1, 1, thread);

  const spag = g(scene.spag);
  const wild = g(scene.wild);
  const stiffIn = g(scene.stiffIn);
  const bundleOp = 1 - 0.6 * g(scene.bundleDim);
  const hug = g(scene.hug);
  const truthU = g(scene.truth);

  // slice dots: from the slice to the magnified columns
  const sx = PX(X0);
  const goS = g(scene.goS);
  const goF = g(scene.goF);
  const sdots = g(scene.sdots);
  const rings = g(scene.rings);

  // ledger
  const ledgerOp = 1 - g(scene.ledgerOut);
  const barS = g(scene.barS);
  const barF = g(scene.barF);
  const nums = g(scene.nums);
  const pulse = (u: number) => (u > 0 && u < 1 ? Math.sin(Math.PI * u * 2) ** 2 : 0);

  // sketch
  const skOp = 1 - g(scene.sketchOut);
  const axes = g(scene.axes);

  // the column of a ledger bar
  const barBlocks = (l: Ledger) => [
    { v: NOISE_VAR, c: NOISE, part: g(scene.partN) },
    { v: l.variance, c: MOM, part: g(scene.partV) },
    { v: l.bias2, c: BALL, part: g(scene.partB) },
  ];
  const Bar = ({ x, l, rise, isS }: { x: number; l: Ledger; rise: number; isS: boolean }) => {
    if (rise <= 0.002) return null;
    const blocks = barBlocks(l);
    const total = NOISE_VAR + l.variance + l.bias2;
    let y = BAR_BASE;
    const tops: number[] = [];
    const labelYs: number[] = [];
    for (let i = 0; i < 3; i++) {
      const h = blocks[i].v * BAR_K * rise;
      tops.push(y - h);
      labelYs.push(y - h / 2 + 9);
      y -= h;
    }
    const out = blocks.map((b, i) => {
      const h = b.v * BAR_K * rise;
      const part = isS ? b.part : 1;
      const hi = i === 2 ? pulse(g(scene.hiB)) * (isS ? 1 : 0) : i === 1 ? pulse(g(scene.hiV)) * (isS ? 0 : 1) : pulse(g(scene.floor));
      return <rect key={i} x={x} y={tops[i]} width={BAR_W} height={h} fill={b.c} opacity={(0.2 + 0.75 * part) * rise} stroke={hi > 0 ? INK : 'none'} strokeWidth={3 * hi} />;
    });
    for (let i = 1; i < 3; i++) labelYs[i] = Math.min(labelYs[i], labelYs[i - 1] - 34);
    labelYs[1] = Math.min(labelYs[1], tops[0] - 12);
    const top = BAR_BASE - total * BAR_K * rise;
    return (
      <g>
        <rect x={x} y={top} width={BAR_W} height={BAR_BASE - top} fill="none" stroke={INK} strokeWidth={2.5} opacity={0.8 * rise} />
        {out}
        {blocks.map((b, i) => (
          <Txt key={i} x={x + BAR_W + 16} y={labelYs[i]} size={26} color={b.c} opacity={nums * rise}>
            {f4(b.v)}
          </Txt>
        ))}
        <Txt x={x + BAR_W / 2} y={top - 18} size={34} anchor="middle" weight={700} opacity={g(scene.sums) * rise}>
          {`= ${shownSum(l)}`}
        </Txt>
        <Txt x={x + BAR_W / 2} y={BAR_BASE + 38} size={30} color={isS ? ADAM : MOM} anchor="middle" opacity={(isS ? nums : 1) * rise}>
          {isS ? 'stiff' : 'flexible'}
        </Txt>
        <Txt x={x + BAR_W / 2} y={BAR_BASE + 72} size={24} color={SOFT} anchor="middle" opacity={g(scene.check) * rise}>
          {`measured ${f4(l.measured)} ✓`}
        </Txt>
      </g>
    );
  };

  // recap geometry
  const VX = 222;
  const VY = 260;
  const VK = 22;
  const vmap = (p: Pt): Pt => [VX + p[0] * VK, VY + p[1] * VK];
  const SCX = 500;
  const BCX = 742;
  const HCX = 1050;
  const recap = g(scene.recap);
  const mark = (m: number) => recap * (0.28 + 0.72 * m);

  return (
    <>
      <Backdrop id={ID} cx={640} cy={300} />
      <MarbleDefs id={`${ID}-ball`} />
      <MarbleDefs id={`${ID}-sched`} color={BALL} />

      {/* ── the plot ───────────────────────────────────────────── */}
      {plotOp > 0.002 && (
        <g opacity={plotOp}>
          <rect x={PX(-1.05) - 14} y={64} width={PX(1.05) - PX(-1.05) + 28} height={452} rx={16} fill={HALO} opacity={0.45} />
          <line x1={PX(-1.05)} y1={PY(0)} x2={PX(1.05)} y2={PY(0)} stroke="#334155" strokeWidth={2} />
          <line x1={PX(0)} y1={PY(CLIP)} x2={PX(0)} y2={PY(-CLIP)} stroke="#334155" strokeWidth={2} />

          {/* the hidden truth */}
          {truthU > 0 && (
            <path
              d={curvePath(TV, PX, 0, truthU)}
              fill="none"
              stroke={BOWL_HI}
              strokeWidth={4 + 3 * hug}
              strokeDasharray="12 9"
              strokeDashoffset={-flow * 400}
              opacity={(0.85 + 0.15 * hug) * curvesOp}
            />
          )}

          {/* thirty flexible fits */}
          {spag > 0.002 &&
            FV.map((v, i) => {
              const u = i < 2 ? 1 : clamp01((dset - i) * 2 + 1);
              if (u <= 0) return null;
              return <path key={i} d={curvePath(v, PX)} fill="none" stroke={MOM} strokeWidth={2} opacity={(0.42 + 0.35 * wild) * u * spag * curvesOp} />;
            })}
          {g(scene.band) > 0.002 && <path d={bandPath(MF, SF, PX)} fill={MOM} opacity={0.26 * g(scene.band)} stroke={MOM} strokeWidth={1.5} strokeOpacity={0.5 * g(scene.band)} />}
          {g(scene.fmean) > 0.002 && (
            <path d={curvePath(MF, PX, 0, g(scene.fmean))} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" opacity={Math.min(1, g(scene.fmean) * 4)} />
          )}

          {/* thirty stiff fits */}
          {stiffIn > 0 &&
            SV.map((v, i) => {
              const u = stag(stiffIn, i, N_SETS, 3);
              if (u <= 0) return null;
              return <path key={i} d={curvePath(v, PX)} fill="none" stroke={ADAM} strokeWidth={2.2} opacity={0.6 * u * bundleOp * curvesOp} />;
            })}
          {g(scene.sband) > 0.002 && <path d={bandPath(MS, SS, PX)} fill={ADAM} opacity={0.22 * g(scene.sband)} stroke={ADAM} strokeWidth={1.5} strokeOpacity={0.7 * g(scene.sband)} />}
          {g(scene.smean) > 0.002 && <path d={curvePath(MS, PX, 0, g(scene.smean))} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" opacity={Math.min(1, g(scene.smean) * 4)} />}
          {g(scene.gaps) > 0 &&
            GAP_XS.map((gx, i) => {
              const u = stag(g(scene.gaps), i, GAP_XS.length, 2);
              if (u <= 0) return null;
              const a = PY(evalPoly(MS_COEF, gx));
              const b = PY(TRUE_F(gx));
              const pz = 1 + 0.5 * Math.sin(Math.PI * clamp01(g(scene.gapPulse) * 2 - i * 0.2));
              return (
                <g key={i} opacity={u * g(scene.gaps)}>
                  <line x1={PX(gx)} y1={a} x2={PX(gx)} y2={lerp(a, b, u)} stroke={BALL} strokeWidth={7 * pz} strokeLinecap="round" />
                  <circle cx={PX(gx)} cy={b} r={6} fill={BOWL_HI} />
                </g>
              );
            })}

          {/* the bold fit of lines 0–2 */}
          {fitU > 0 && fitOp > 0.002 && (
            <path d={curvePath(fitVals, PX, 0, fitU)} fill="none" stroke={MOM} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={fitOp} />
          )}
          {thread > 0 && thread < 1 && (
            <circle cx={PX(threadX)} cy={PY(clip(evalPoly(FLEX[0], threadX)))} r={10} fill={INK} opacity={Math.sin(Math.PI * thread)} />
          )}

          {/* noise: each point's gap to the truth */}
          {g(scene.resid) > 0.002 &&
            ptsNow.map(([x, y], i) => (
              <line key={i} x1={PX(x)} y1={PY(y)} x2={PX(x)} y2={lerp(PY(y), PY(TRUE_F(x)), g(scene.resid))} stroke={NOISE} strokeWidth={4} strokeLinecap="round" opacity={g(scene.resid)} />
            ))}

          {/* the twelve points */}
          {ptsU > 0 &&
            ptsOp > 0.002 &&
            ptsNow.map(([x, y], i) => {
              const u = stag(ptsU, i, N_PTS, 2);
              if (u <= 0) return null;
              const near = thread > 0 && thread < 1 ? Math.max(0, 1 - Math.abs(threadX - x) * 8) : 0;
              const breathe = 0.5 + 0.5 * Math.sin(flow * 140 + i);
              return (
                <g key={i} opacity={ptsOp}>
                  <circle cx={PX(x)} cy={PY(y)} r={(13 + 3 * breathe) * u} fill={INK} opacity={0.1 + 0.25 * near} />
                  <circle cx={PX(x)} cy={PY(y)} r={(7 + 4 * near) * u} fill={INK} stroke={HALO} strokeWidth={2} />
                </g>
              );
            })}

          {/* the slice */}
          {g(scene.slice) > 0 && (
            <g opacity={curvesOp * 0.6 + 0.4}>
              <line x1={sx} y1={PY(CLIP) - 4} x2={sx} y2={lerp(PY(CLIP) - 4, PY(-CLIP) + 4, g(scene.slice))} stroke={INK} strokeWidth={3} strokeDasharray="8 7" opacity={curvesOp} />
              <circle cx={sx} cy={PY(TRUTH0)} r={8} fill={BOWL_HI} opacity={g(scene.slice) * curvesOp} />
            </g>
          )}

          {/* labels on the plot */}
          <Txt x={PX(-1.05)} y={50} size={28} color={SOFT} opacity={g(scene.ptsTag)}>
            12 points (an example)
          </Txt>
          <Txt x={PX(-1.05)} y={566} size={28} color={MOM} opacity={g(scene.degTag)}>
            degree 9 = a very bendy curve
          </Txt>
          <Txt x={PX(-1.05)} y={50} size={30} opacity={g(scene.sumTag)}>
            data = truth + noise
          </Txt>
          <Txt x={PX(1) + 8} y={PY(TRUE_F(1)) - 26} size={26} color={BOWL_HI} opacity={truthU >= 1 ? curvesOp * (t < voice.at(7) ? 1 : 0) : 0}>
            truth
          </Txt>
          <Txt x={PX(-1.05)} y={50} size={30} opacity={g(scene.sameTag)}>
            same truth, same noise
          </Txt>
          <Txt x={PX(-1.05)} y={50} size={30} opacity={g(scene.spagTag)}>
            30 samples → 30 fits
          </Txt>
          <Txt x={PX(-1.05)} y={50} size={30} color={MOM} opacity={g(scene.varTag)}>
            variance = how much the fits spread
          </Txt>
          <Txt x={PX(-1.05)} y={566} size={30} opacity={g(scene.meanTag)}>
            average of 30 fits ≈ the truth
          </Txt>
          <Txt x={PX(-1.05)} y={50} size={30} color={ADAM} opacity={g(scene.stiffTag)}>
            stiff = degree 2, a parabola
          </Txt>
          <Txt x={PX(-1.05)} y={566} size={30} color={ADAM} opacity={g(scene.neverTag)}>
            spread: far smaller, never zero
          </Txt>
          <Txt x={PX(-1.05)} y={50} size={30} opacity={g(scene.dataTag)}>
            more data doesn't close the gaps
          </Txt>
          <Txt x={PX(-1.05)} y={566} size={30} color={BALL} opacity={g(scene.biasTag)}>
            bias = off the same way every time
          </Txt>
          <Txt x={sx} y={50} size={28} anchor="middle" opacity={g(scene.sliceTag)}>
            x = 0.55 (an example)
          </Txt>
          <Txt x={PX(-1.05)} y={566} size={28} opacity={g(scene.dotTag)}>
            one dot = one model's answer
          </Txt>
        </g>
      )}

      {/* the die */}
      <Die x={1070} y={200} size={96} roll={g(scene.roll)} opacity={g(scene.die) * plotOp} />
      <Txt x={1070} y={300} size={30} anchor="middle" opacity={g(scene.die) * (1 - g(scene.sameSets)) * plotOp}>
        {`sample ${Math.min(N_SETS, Math.floor(dset + 1e-6) + 1)}`}
      </Txt>
      <Txt x={1070} y={300} size={30} anchor="middle" opacity={g(scene.die) * g(scene.sameSets) * plotOp}>
        same 30 samples
      </Txt>

      {/* slice dots and the two targets */}
      {sdots > 0 && plotOp > 0.002 && (
        <g opacity={plotOp}>
          {rings > 0 &&
            [COL_S, COL_F].map((cx) => (
              <g key={cx} opacity={rings}>
                {[108, 72, 36].map((r, i) => (
                  <circle key={r} cx={cx} cy={COL_Y} r={r} fill={i === 2 ? BOWL : 'none'} fillOpacity={0.35} stroke={BOWL_HI} strokeWidth={2.5} opacity={0.75} />
                ))}
              </g>
            ))}
          {goS > 0 && (
            <g opacity={Math.min(1, goS * 3)}>
              <line x1={COL_S - 116} y1={COL_Y} x2={COL_F + 116} y2={COL_Y} stroke={BOWL_HI} strokeWidth={3} strokeDasharray="10 8" />
              <Txt x={COL_S - 124} y={COL_Y + 9} size={26} color={BOWL_HI} anchor="end">
                truth
              </Txt>
            </g>
          )}
          {[LS, LF].map((l, f) =>
            l.preds.map((p, i) => {
              const u = stag(sdots, i, N_SETS, 6);
              if (u <= 0) return null;
              const go = smooth(f === 0 ? goS : goF);
              const cx = lerp(sx, f === 0 ? COL_S : COL_F, go);
              const cy = lerp(PY(p), colY(p), go);
              return <circle key={`${f}-${i}`} cx={cx} cy={cy} r={6 * u} fill={f === 0 ? ADAM : MOM} stroke={HALO} strokeWidth={1.5} opacity={0.9} />;
            }),
          )}
          {/* the brackets: bias on the stiff target, spread on the flexible one */}
          {g(scene.brS) > 0 && (
            <g opacity={g(scene.brS)}>
              <line x1={COL_S + 26} y1={COL_Y} x2={COL_S + 26} y2={lerp(COL_Y, colY(LS.mean), g(scene.brS))} stroke={BALL} strokeWidth={6} strokeLinecap="round" />
              <line x1={COL_S - 14} y1={colY(LS.mean)} x2={COL_S + 34} y2={colY(LS.mean)} stroke={BALL} strokeWidth={4} />
            </g>
          )}
          {g(scene.brF) > 0 && (
            <g opacity={g(scene.brF)}>
              <line x1={COL_F + 26} y1={colY(LF.lo)} x2={COL_F + 26} y2={lerp(colY(LF.lo), colY(LF.hi), g(scene.brF))} stroke={MOM} strokeWidth={6} strokeLinecap="round" />
            </g>
          )}
          <Txt x={COL_S} y={474} size={30} color={ADAM} anchor="middle" opacity={goS * (1 - g(scene.tagS))}>
            stiff
          </Txt>
          <Txt x={COL_F} y={474} size={30} color={MOM} anchor="middle" opacity={goF * (1 - g(scene.tagF))}>
            flexible
          </Txt>
          <Txt x={COL_S} y={474} size={28} color={ADAM} anchor="middle" opacity={g(scene.tagS)}>
            stiff: tight, off target
          </Txt>
          <Txt x={1236} y={140} size={28} color={MOM} anchor="end" opacity={g(scene.tagF)}>
            flexible: wide, on target
          </Txt>
        </g>
      )}

      {/* ── the ledger ─────────────────────────────────────────── */}
      {barS > 0 && ledgerOp > 0.002 && (
        <g opacity={ledgerOp}>
          <Txt x={640} y={64} size={34} anchor="middle" weight={700} opacity={g(scene.head)}>
            error² = bias² + variance + noise
          </Txt>
          {[
            { name: 'bias²', c: BALL, y: BAR_BASE - (NOISE_VAR + LS.variance + LS.bias2 / 2) * BAR_K + 9, u: g(scene.partB) },
            { name: 'variance', c: MOM, y: BAR_BASE - (NOISE_VAR + LS.variance / 2) * BAR_K - 4, u: g(scene.partV) },
            { name: 'noise', c: NOISE, y: BAR_BASE - (NOISE_VAR / 2) * BAR_K + 14, u: g(scene.partN) },
          ].map((p) => (
            <Txt key={p.name} x={BAR_S - 18} y={p.y} size={30} color={p.c} anchor="end" opacity={p.u * barS}>
              {p.name}
            </Txt>
          ))}
          <Bar x={BAR_S} l={LS} rise={smooth(barS)} isS />
          <Bar x={BAR_F} l={LF} rise={smooth(barF)} isS={false} />
          {g(scene.floor) > 0 && (
            <line
              x1={BAR_S - 10}
              y1={BAR_BASE - NOISE_VAR * BAR_K}
              x2={lerp(BAR_S - 10, BAR_F + BAR_W + 10, g(scene.floor))}
              y2={BAR_BASE - NOISE_VAR * BAR_K}
              stroke={INK}
              strokeWidth={3}
              strokeDasharray="10 7"
            />
          )}
          <line x1={BAR_S - 30} y1={BAR_BASE} x2={BAR_F + BAR_W + 30} y2={BAR_BASE} stroke={SOFT} strokeWidth={3} opacity={barS} />
          <Txt x={1236} y={64} size={22} color={DIM} anchor="end" opacity={nums}>
            an example, at x = 0.55
          </Txt>
        </g>
      )}

      {/* ── the sketch: error against model size ───────────────── */}
      {axes > 0 && skOp > 0.002 && (
        <g opacity={skOp}>
          <line x1={SX0} y1={SY0} x2={lerp(SX0, SX1, axes)} y2={SY0} stroke={SOFT} strokeWidth={3} />
          <line x1={SX0} y1={SY0} x2={SX0} y2={lerp(SY0, SY(1.1), axes)} stroke={SOFT} strokeWidth={3} />
          <Txt x={SX1} y={SY0 + 40} size={28} color={SOFT} anchor="end" opacity={axes}>
            model size →
          </Txt>
          <Txt x={SX0 + 14} y={SY(1.1) + 6} size={28} color={SOFT} opacity={axes}>
            test error
          </Txt>
          <Txt x={SX0} y={SY0 + 40} size={22} color={DIM} opacity={axes}>
            a sketch, not data
          </Txt>
          {g(scene.habits) > 0 && (
            <g>
              <path d={fnPath(skBias, 0, 0.5 * g(scene.habits))} fill="none" stroke={BALL} strokeWidth={5 + 3 * g(scene.litB)} strokeLinecap="round" />
              <path d={fnPath(skVar, 0, 0.5 * g(scene.habits))} fill="none" stroke={MOM} strokeWidth={5 + 3 * g(scene.litV)} strokeLinecap="round" />
              <Txt x={SX(0.03)} y={SY(0.3)} size={30 + 4 * g(scene.litB)} color={BALL} opacity={g(scene.habits)}>
                bias²
              </Txt>
              <Txt x={SX(0.4) + 10} y={SY(0.32)} size={30 + 4 * g(scene.litV)} color={MOM} opacity={g(scene.habits)}>
                variance
              </Txt>
            </g>
          )}
          {g(scene.uCurve) > 0 && (
            <g>
              <path d={fnPath(skTotal, 0, C_A * g(scene.uCurve))} fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
              <Txt x={SX(U_MIN_C)} y={SY(skU(U_MIN_C)) - 56} size={30} anchor="middle" opacity={g(scene.uCurve)}>
                the classic U
              </Txt>
            </g>
          )}
          {g(scene.seesaw) > 0 && (
            <g opacity={g(scene.seesaw) * (1 - g(scene.huge))} transform={`translate(${SX(0.33)},${SY(0.98)})`}>
              <path d="M-16,30 L16,30 L0,4 Z" fill={SOFT} />
              <g transform={`rotate(${(12 * Math.sin(g(scene.tilt) * Math.PI * 3)).toFixed(2)})`}>
                <line x1={-80} y1={0} x2={80} y2={0} stroke={SOFT} strokeWidth={5} strokeLinecap="round" />
                <circle cx={-66} cy={-14} r={13} fill={BALL} />
                <circle cx={66} cy={-14} r={13} fill={MOM} />
              </g>
            </g>
          )}
          {g(scene.huge) > 0 && <path d={fnPath(skTotal, C_A, lerp(C_A, 1, g(scene.huge)), 120)} fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />}
          <Txt x={SX(1) + 40} y={SY(0.8)} size={30} anchor="end" opacity={g(scene.hugeTag)}>
            very large models:
          </Txt>
          <Txt x={SX(1) + 40} y={SY(0.8) + 38} size={30} anchor="end" opacity={g(scene.hugeTag)}>
            error falls again
          </Txt>
        </g>
      )}

      {/* ── the recap: four marks ──────────────────────────────── */}
      {recap > 0 && (
        <g opacity={mark(g(scene.mValley))}>
          {[1.3, 2.6, 5.2, 8.2].map((a) => (
            <ellipse key={a} cx={VX} cy={VY} rx={a * VK} ry={(a / 5) * VK} fill={BOWL} fillOpacity={0.18} stroke={BOWL_HI} strokeWidth={2} opacity={0.8} />
          ))}
          <path d={VALLEY_CRAWL.map((p, i) => `${i ? 'L' : 'M'}${vmap(p)[0].toFixed(1)},${vmap(p)[1].toFixed(1)}`).join('')} fill="none" stroke={BALL} strokeWidth={4.5} strokeDasharray="2 6" strokeLinecap="round" />
          <path d={VALLEY_MOM.map((p, i) => `${i ? 'L' : 'M'}${vmap(p)[0].toFixed(1)},${vmap(p)[1].toFixed(1)}`).join('')} fill="none" stroke={MOM} strokeWidth={2.5} strokeLinejoin="round" opacity={0.85} />
          {(() => {
            const u = (flow * 9) % 1;
            const idx = u * (VALLEY_MOM.length - 1);
            const a = VALLEY_MOM[Math.floor(idx)];
            const b = VALLEY_MOM[Math.min(VALLEY_MOM.length - 1, Math.floor(idx) + 1)];
            const p = vmap([lerp(a[0], b[0], idx % 1), lerp(a[1], b[1], idx % 1)]);
            return <Marble id={`${ID}-ball`} x={p[0]} y={p[1]} r={9} />;
          })()}
          <Txt x={VX} y={410} size={32} anchor="middle" opacity={g(scene.mValley)}>
            valley
          </Txt>
        </g>
      )}
      {recap > 0 && (
        <g opacity={mark(g(scene.mSched))}>
          {(() => {
            const sch = (u: number) => (u < 0.12 ? u / 0.12 : 0.5 * (1 + Math.cos((Math.PI * (u - 0.12)) / 0.88)));
            const W = 190;
            const H = 120;
            const X = (u: number) => SCX - W / 2 + u * W;
            const Y = (v: number) => VY + H / 2 - v * H;
            let d = '';
            for (let i = 0; i <= 80; i++) d += `${i ? 'L' : 'M'}${X(i / 80).toFixed(1)},${Y(sch(i / 80)).toFixed(1)}`;
            const u = (flow * 7) % 1;
            return (
              <>
                <line x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(0)} stroke={SOFT} strokeWidth={2.5} />
                <path d={d} fill="none" stroke={BALL} strokeWidth={5} strokeLinecap="round" />
                <Marble id={`${ID}-sched`} x={X(u)} y={Y(sch(u))} r={9} />
              </>
            );
          })()}
          <Txt x={SCX} y={410} size={32} anchor="middle" opacity={g(scene.mSched)}>
            schedule
          </Txt>
        </g>
      )}
      {recap > 0 && (
        <g opacity={mark(g(scene.mBatch))}>
          <circle cx={BCX} cy={VY} r={72} fill={NOISE} fillOpacity={0.12} stroke={NOISE} strokeWidth={3} strokeDasharray="8 6" />
          {CLOUD.map(([cx, cy], i) => {
            const a = flow * 60 + i;
            return <circle key={i} cx={BCX + cx * 80 + 4 * Math.sin(a)} cy={VY + cy * 80 + 4 * Math.cos(a * 1.3)} r={4} fill={NOISE} opacity={0.85} />;
          })}
          <path d={`M${BCX - 9},${VY - 9} L${BCX + 9},${VY + 9} M${BCX + 9},${VY - 9} L${BCX - 9},${VY + 9}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <Txt x={BCX} y={410} size={32} anchor="middle" opacity={g(scene.mBatch)}>
            batch
          </Txt>
        </g>
      )}
      {recap > 0 && (
        <g opacity={mark(g(scene.mHabit))}>
          {[0, 1].map((f) => {
            const cx = HCX - 86 + f * 172;
            return (
              <g key={f}>
                {[80, 53, 27].map((r, i) => (
                  <circle key={r} cx={cx} cy={VY} r={r} fill={i === 2 ? BOWL : 'none'} fillOpacity={0.35} stroke={BOWL_HI} strokeWidth={2} opacity={0.7} />
                ))}
                {(f === 0 ? LS : LF).preds.map((p, i) => (
                  <circle key={i} cx={cx} cy={VY - (p - TRUTH0) * 280 + 2 * Math.sin(flow * 50 + i)} r={5.5} fill={f === 0 ? ADAM : MOM} stroke={HALO} strokeWidth={1.2} />
                ))}
              </g>
            );
          })}
          <Txt x={HCX} y={410} size={36} anchor="middle" weight={700} opacity={g(scene.mHabit)}>
            bias · variance
          </Txt>
        </g>
      )}
    </>
  );
}

export const vizScene = () => scene;

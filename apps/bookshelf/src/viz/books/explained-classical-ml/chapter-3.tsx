// Classical ML, chapter 3: one jittery tree becomes thirty, their average is calm; then six stumps take turns on the
// points the last one missed, the mistakes swell, and their weighted vote separates the clouds.
import { Camera, CAMERA_HOME, CanvasLayer, Timeline, cameraInterp, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  BLUE,
  Boundary,
  CastDefs,
  DIM,
  Dot,
  Fade,
  INK,
  Label,
  Note,
  RIGHT,
  SCORE,
  SOFT,
  Scoreboard,
  VIOLET,
  WRONG,
  boundaryPath,
  bump,
  clamp,
  clamp01,
  lerp,
  paintField,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-classical-ml-3';

// ── Part A · bagging: sixty noisy samples of a smooth curve (the old scene's run) ──
const TRUTH = (x: number) => Math.sin((2.4 * x * Math.PI) / 2);
const NA = 60;
const DATA = (() => {
  const rand = mulberry32(33);
  const g = gaussian(rand);
  return Array.from({ length: NA }, () => {
    const x = rand() * 2 - 1;
    return { x, y: TRUTH(x) + g() * 0.3 };
  });
})();
type Sample = { x: number; y: number };
type TreeFn = (x: number) => number;
function fitTree(s: Sample[], depth: number): TreeFn {
  const mean = s.reduce((a, p) => a + p.y, 0) / s.length;
  if (depth === 0 || s.length < 6) return () => mean;
  let best: { t: number; sse: number; L: Sample[]; R: Sample[] } | null = null;
  const xs = [...new Set(s.map((p) => p.x))].sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) {
    const t = (xs[i - 1] + xs[i]) / 2;
    const L = s.filter((p) => p.x <= t);
    const R = s.filter((p) => p.x > t);
    if (L.length < 3 || R.length < 3) continue;
    const mL = L.reduce((a, p) => a + p.y, 0) / L.length;
    const mR = R.reduce((a, p) => a + p.y, 0) / R.length;
    const sse = L.reduce((a, p) => a + (p.y - mL) ** 2, 0) + R.reduce((a, p) => a + (p.y - mR) ** 2, 0);
    if (!best || sse < best.sse) best = { t, sse, L, R };
  }
  if (!best) return () => mean;
  const fL = fitTree(best.L, depth - 1);
  const fR = fitTree(best.R, depth - 1);
  const tSplit = best.t;
  return (x) => (x <= tSplit ? fL(x) : fR(x));
}
const B = 30;
const BOOTS: number[][] = [];
const TREES: TreeFn[] = (() => {
  const br = mulberry32(44);
  return Array.from({ length: 300 }, () => {
    const idx = Array.from({ length: NA }, () => Math.floor(br() * NA));
    BOOTS.push(idx);
    return fitTree(
      idx.map((i) => DATA[i]),
      4,
    );
  });
})();
const MULT: number[][] = BOOTS.slice(0, B).map((idx) => {
  const m = new Array<number>(NA).fill(0);
  idx.forEach((i) => m[i]++);
  return m;
});
const TREE0 = fitTree(DATA, 4);
const GRID_N = 200;
const XS = Array.from({ length: GRID_N }, (_, i) => -1 + (2 * i) / (GRID_N - 1));
const CURVE0 = XS.map((x) => TREE0(x));
const CURVES = TREES.slice(0, B).map((f) => XS.map((x) => f(x)));
const AVG = XS.map((_, i) => CURVES.reduce((a, c) => a + c[i], 0) / B);
const X0 = 0.3;
const PRED300 = TREES.map((f) => f(X0));
const MEAN0 = PRED300.reduce((a, b) => a + b, 0) / PRED300.length;
const STD_SINGLE = Math.sqrt(PRED300.reduce((a, p) => a + (p - MEAN0) ** 2, 0) / PRED300.length); // 0.058
const BAGGED10 = Array.from({ length: 10 }, (_, gi) => TREES.slice(gi * 30, gi * 30 + 30).reduce((a, f) => a + f(X0), 0) / 30);
const MEANB = BAGGED10.reduce((a, b) => a + b, 0) / 10;
const STD_BAGGED = Math.sqrt(BAGGED10.reduce((a, p) => a + (p - MEANB) ** 2, 0) / 10); // 0.011
const S1 = STD_SINGLE.toFixed(3);
const S30 = STD_BAGGED.toFixed(3);
const RATIO = Math.round(Number(S1) ** 2 / Number(S30) ** 2); // 28

const APLOT = { x: 70, y: 168, w: 1140, h: 380 };
const ax = (x: number) => APLOT.x + ((x + 1) / 2) * APLOT.w;
const ay = (y: number) => APLOT.y + APLOT.h / 2 - (y / 1.75) * (APLOT.h / 2);
const stairPath = (vals: number[]) => {
  let d = '';
  for (let i = 0; i < GRID_N; i++) {
    const x = ax(XS[i]);
    const y = ay(vals[i]);
    if (i === 0) d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
    else if (Math.abs(vals[i] - vals[i - 1]) > 1e-9) d += ` L${x.toFixed(1)} ${ay(vals[i - 1]).toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} L${ax(1).toFixed(1)} ${ay(vals[GRID_N - 1]).toFixed(1)}`;
};
const STAIR0 = stairPath(CURVE0);
const STAIRS = CURVES.map(stairPath);
const AVG_D = XS.map((x, i) => `${i ? 'L' : 'M'}${ax(x).toFixed(1)} ${ay(AVG[i]).toFixed(1)}`).join(' ');
const TRUTH_D = Array.from({ length: 120 }, (_, i) => {
  const x = -1 + (2 * i) / 119;
  return `${i ? 'L' : 'M'}${ax(x).toFixed(1)} ${ay(TRUTH(x)).toFixed(1)}`;
}).join(' ');
const IX0 = Math.round(((X0 + 1) / 2) * (GRID_N - 1));
const CAM_X0: CameraState = { x: ax(X0), y: ay(MEAN0), k: 6.5 };
// the 300 one-tree predictions as a strip, sorted into a little beeswarm
const SWARM = PRED300.map((v, i) => ({ v, j: ((i * 37) % 61) / 60 - 0.5 }));

// ── Part B · AdaBoost with stumps on sixty points (seed chosen so the committee of six makes no mistakes) ──
interface BPt {
  x: number;
  y: number;
  c: -1 | 1;
}
const BPTS: BPt[] = (() => {
  const r = mulberry32(33);
  const g = gaussian(r);
  const P: BPt[] = [];
  for (let i = 0; i < 30; i++) P.push({ x: -0.75 + g() * 0.5, y: -0.45 + g() * 0.5, c: -1 });
  for (let i = 0; i < 30; i++) P.push({ x: 0.75 + g() * 0.5, y: 0.45 + g() * 0.5, c: 1 });
  return P;
})();
const NB = BPTS.length;
interface Stump {
  ax: 'x' | 'y';
  t: number;
  sgn: 1 | -1;
  err: number;
  alpha: number;
}
const stumpSays = (s: Stump, p: { x: number; y: number }) => (p[s.ax] > s.t ? 1 : -1) * s.sgn;
const ROUNDS = 6;
const BOOST: { stump: Stump; weights: number[]; ensErr: number; wrong: number[] }[] = (() => {
  let w = BPTS.map(() => 1 / NB);
  const stumps: Stump[] = [];
  const out: { stump: Stump; weights: number[]; ensErr: number; wrong: number[] }[] = [];
  for (let round = 0; round < ROUNDS; round++) {
    let best: Stump | null = null;
    for (const a of ['x', 'y'] as const)
      for (const sgn of [1, -1] as const) {
        const vals = [...new Set(BPTS.map((p) => p[a]))].sort((p, q) => p - q);
        for (let i = 0; i <= vals.length; i++) {
          const t = i === 0 ? vals[0] - 0.01 : i === vals.length ? vals[i - 1] + 0.01 : (vals[i - 1] + vals[i]) / 2;
          let err = 0;
          for (let j = 0; j < NB; j++) if ((BPTS[j][a] > t ? 1 : -1) * sgn !== BPTS[j].c) err += w[j];
          if (!best || err < best.err) best = { ax: a, t, sgn, err, alpha: 0 };
        }
      }
    const stump = best!;
    stump.alpha = 0.5 * Math.log((1 - stump.err) / Math.max(stump.err, 1e-9));
    stumps.push(stump);
    let Z = 0;
    for (let j = 0; j < NB; j++) {
      w[j] *= Math.exp(-stump.alpha * BPTS[j].c * stumpSays(stump, BPTS[j]));
      Z += w[j];
    }
    w = w.map((v) => v / Z);
    const wrong: number[] = [];
    BPTS.forEach((p, j) => {
      let F = 0;
      for (const st of stumps) F += st.alpha * stumpSays(st, p);
      if (Math.sign(F) !== p.c) wrong.push(j);
    });
    out.push({ stump, weights: [...w], ensErr: wrong.length, wrong });
  }
  return out;
})(); // mistakes after each round: 4, 4, 1, 1, 0, 0
const R1_WRONG = BPTS.map((p, j) => (stumpSays(BOOST[0].stump, p) !== p.c ? j : -1)).filter((j) => j >= 0);

const BDATA = { x0: -1.9, x1: 2.3, y0: -1.6, y1: 1.8 };
const BPLOT = { x: 80, y: 46, w: 600, h: 486 };
const bx = (x: number) => BPLOT.x + ((x - BDATA.x0) / (BDATA.x1 - BDATA.x0)) * BPLOT.w;
const by = (y: number) => BPLOT.y + BPLOT.h - ((y - BDATA.y0) / (BDATA.y1 - BDATA.y0)) * BPLOT.h;
// the committee's field after each round
const FC = 150;
const FR = 122;
const FIELDS: Float32Array[] = [0, 1, 2, 3, 4, 5, 6].map((k) => {
  const f = new Float32Array(FC * FR);
  for (let gy = 0; gy < FR; gy++)
    for (let gx = 0; gx < FC; gx++) {
      const p = { x: BDATA.x0 + ((gx + 0.5) / FC) * (BDATA.x1 - BDATA.x0), y: BDATA.y1 - ((gy + 0.5) / FR) * (BDATA.y1 - BDATA.y0) };
      let F = 0;
      for (let r = 0; r < k; r++) F += BOOST[r].stump.alpha * stumpSays(BOOST[r].stump, p);
      f[gy * FC + gx] = k === 0 ? 0.5 : 0.5 + 0.5 * Math.tanh(F * 1.5);
    }
  return f;
});
let fieldMemo: { k: number; v: Float32Array; d: string } | null = null;
function fieldAt(kf: number) {
  if (fieldMemo && fieldMemo.k === kf) return fieldMemo;
  const f = clamp(kf, 0, ROUNDS);
  const i = Math.min(ROUNDS - 1, Math.floor(f));
  const t = f - i;
  const v = new Float32Array(FC * FR);
  for (let j = 0; j < v.length; j++) v[j] = FIELDS[i][j] + (FIELDS[i + 1][j] - FIELDS[i][j]) * t;
  fieldMemo = { k: kf, v, d: f >= 1 ? boundaryPath(v, FC, FR, BPLOT) : '' };
  return fieldMemo;
}
const weightAt = (f: number, j: number) => {
  if (f <= 0) return 1 / NB;
  const i = Math.min(ROUNDS - 1, Math.floor(f - 1e-6));
  const prev = i === 0 ? 1 / NB : BOOST[i - 1].weights[j];
  return prev + (BOOST[i].weights[j] - prev) * Math.min(1, f - i);
};
const radiusOf = (w: number) => clamp(11 * Math.sqrt(w * NB), 3.5, 34);

// table of rounds on the right
const TAB = { x: 742, y0: 268, dy: 44, barX: 872, barPer: 150, numX: 1225 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const L = voice.on.bind(voice);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = ch('life');
  const aO = ch('aO', 1);
  const axisIn = ch('axisIn');
  const truth = ch('truth');
  const truthLbl = ch('truthLbl');
  const dotsIn = ch('dotsIn');
  const sb60 = ch('sb60');
  const tree0 = ch('tree0');
  const treeLbl = ch('treeLbl');
  const chase = ch('chase');
  const rs = ch('rs');
  const varLbl = ch('varLbl');
  const bagLbl = ch('bagLbl');
  const sbBoot = ch('sbBoot');
  const bootLbl = ch('bootLbl');
  const grow = ch('grow');
  const optLbl = ch('optLbl');
  const one = ch('one');
  const arrows = ch('arrows');
  const avg = ch('avg');
  const avgLbl = ch('avgLbl');
  const zoomFade = ch('zoomFade');
  const strip1 = ch('strip1');
  const strip2 = ch('strip2');
  const val1 = ch('val1');
  const val2 = ch('val2');
  const ratio = ch('ratio');
  const indLbl = ch('indLbl');
  const bars = ch('bars');
  const div30 = ch('div30');
  const notInd = ch('notInd');
  const iconsO = ch('iconsO');
  const parallel = ch('parallel');
  const chain = ch('chain');
  const marks = ch('marks');
  const bO = ch('bO');
  const bDots = ch('bDots');
  const stumpLbl = ch('stumpLbl');
  const eqLbl = ch('eqLbl');
  const sbRound = ch('sbRound');
  const roundN = ch('roundN');
  const fieldF = ch('fieldF');
  const fieldO = ch('fieldO');
  const wrongO = ch('wrongO');
  const r1Lbl = ch('r1Lbl');
  const heavy = ch('heavy');
  const light = ch('light');
  const swell = ch('swell');
  const hlLbl = ch('hlLbl');
  const llLbl = ch('llLbl');
  const preview = ch('preview');
  const wF = ch('wF');
  const stumpsN = ch('stumpsN');
  const rows = ch('rows');
  const betterLbl = ch('betterLbl');
  const voteLbl = ch('voteLbl');
  const errHdr = ch('errHdr');
  const err12 = ch('err12');
  const err34 = ch('err34');
  const err56 = ch('err56');
  const glow = ch('glow');
  const commLbl = ch('commLbl');
  const fin = ch('fin');
  const lblAvg = ch('lblAvg');
  const lblStack = ch('lblStack');
  const kaggle = ch('kaggle');
  const kagLbl = ch('kagLbl');

  const D = voice.duration;
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 · sixty noisy measurements, one jittery tree
  tl.tween(axisIn, 1, { at: 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(truth, 1, { at: 0.1, dur: 2.0, ease: ease.draw });
  tl.tween(dotsIn, 1, { at: 0.3, dur: 2.4, ease: ease.linear });
  tl.tween(sb60, 1, { at: L(0, 'Sixty') + 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(truthLbl, 1, { at: L(0, 'smooth') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tree0, 1, { at: L(0, 'this') - 0.05, dur: 1.6, ease: ease.draw });
  tl.tween(treeLbl, 1, { at: L(0, 'jittery') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(chase, 1, { at: L(0, 'chases') - 0.05, dur: 1.6, ease: ease.linear });

  // 1 · resample, and the staircase jumps
  tl.tween(rs, 1, { at: L(1, 'Resample') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(rs, 2, { at: L(1, 'jumps') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(rs, 3, { at: L(1, 'disease') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(varLbl, 1, { at: L(1, 'High') - 0.05, dur: 0.5, ease: ease.enter });

  // 2 · bagging: thirty resamples, thirty trees
  tl.tween(sb60, 0, { at: L(2, 'Draw') - 0.2, dur: 0.3, ease: ease.move });
  tl.tween(varLbl, 0, { at: L(2, 'bagging') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(bagLbl, 1, { at: L(2, 'bagging') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sbBoot, 1, { at: L(2, 'thirty') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(rs, B, { at: L(2, 'thirty') - 0.05, dur: L(2, 'fit') - L(2, 'thirty') - 0.3, ease: ease.linear });
  tl.tween(bootLbl, 1, { at: L(2, 'with replacement') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(grow, 1, { at: L(2, 'fit') - 0.05, dur: 1.8, ease: ease.linear });
  tl.tween(bagLbl, 0, { at: L(2, 'opinions') - 0.6, dur: 0.3, ease: ease.move });
  tl.tween(bootLbl, 0, { at: L(2, 'opinions') - 0.6, dur: 0.3, ease: ease.move });
  tl.tween(optLbl, 1, { at: L(2, 'opinions') - 0.3, dur: 0.5, ease: ease.enter });

  // 3 · each twitchy, errors in all directions, the average cancels
  tl.tween(sbBoot, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(one, 1, { at: L(3, 'individual') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(one, 0, { at: L(3, 'But'), dur: 0.5, ease: ease.move });
  tl.tween(arrows, 1, { at: L(3, 'errors') - 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(avg, 1, { at: L(3, 'average') - 0.05, dur: 1.2, ease: ease.draw });
  tl.tween(avgLbl, 1, { at: L(3, 'average') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(optLbl, 0, { at: L(3, 'average') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(arrows, 0, { at: L(3, 'cancel') - 0.05, dur: 0.6, ease: ease.move });

  // 4 · one fixed input: the spreads
  const t4 = L(4, 'At');
  tl.tween(cam, CAM_X0, { at: t4, dur: 1.5, ease: ease.move });
  tl.tween(zoomFade, 1, { at: t4, dur: 0.8, ease: ease.move });
  tl.tween(avgLbl, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(strip1, 1, { at: L(4, 'one tree') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(val1, 1, { at: L(4, 'six') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(strip2, 1, { at: L(4, 'thirty') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(val2, 1, { at: L(4, 'one hundredth') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ratio, 1, { at: L(4, 'twenty') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 · divide by the number of voters, if they were independent
  tl.tween(indLbl, 1, { at: L(5, 'independent') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bars, 1, { at: L(5, 'divides') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(div30, 1, { at: L(5, 'number') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(notInd, 1, { at: L(5, 'never') - 0.05, dur: 0.5, ease: ease.enter });

  // 6 · bagging in parallel, boosting one at a time
  const t6 = voice.at(6);
  tl.tween(cam, CAMERA_HOME, { at: t6, dur: 1.0, ease: ease.move });
  tl.tween(aO, 0, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(iconsO, 1, { at: t6 + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(parallel, 1, { at: L(6, 'parallel') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(chain, 1, { at: L(6, 'one at a time') - 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(marks, 1, { at: L(6, 'obsess') - 0.05, dur: 1.0, ease: ease.linear });

  // 7 · sixty points, a stump, round one
  const t7 = voice.at(7);
  tl.tween(iconsO, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(bO, 1, { at: t7, dur: 0.6, ease: ease.enter });
  tl.tween(bDots, 1, { at: t7 + 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(stumpsN, 1, { at: L(7, 'stump') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(stumpLbl, 1, { at: L(7, 'stump') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(eqLbl, 1, { at: L(7, 'equal') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sbRound, 1, { at: L(7, 'Round') - 0.05, dur: 0.4, ease: ease.enter });
  tl.set(roundN, 1, L(7, 'Round') - 0.05);
  tl.tween(fieldO, 1, { at: L(7, 'best') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(fieldF, 1, { at: L(7, 'best') - 0.05, dur: 0.01, ease: ease.linear });
  tl.tween(wrongO, 1, { at: L(7, 'misclassifies') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(r1Lbl, 1, { at: L(7, 'four') - 0.05, dur: 0.5, ease: ease.enter });

  // 8 · reweighting
  tl.tween(stumpLbl, 0, { at: voice.at(8), dur: 0.4, ease: ease.move });
  tl.tween(eqLbl, 0, { at: L(8, 'Every') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(heavy, 1, { at: L(8, 'grows') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(hlLbl, 1, { at: L(8, 'grows') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(light, 1, { at: L(8, 'shrinks') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(llLbl, 1, { at: L(8, 'shrinks') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(swell, 1, { at: L(8, 'swell') - 0.2, dur: 1.2, ease: ease.linear });
  tl.tween(preview, 1, { at: L(8, 'next') - 0.05, dur: 2.0, ease: ease.move });

  // 9 · round two, three; each stump's vote
  const t9 = voice.at(9);
  for (const c of [r1Lbl, hlLbl, llLbl]) tl.tween(c, 0, { at: t9, dur: 0.4, ease: ease.move });
  tl.set(wF, 1, t9);
  tl.tween(preview, 0, { at: t9 + 0.3, dur: 0.3, ease: ease.move });
  tl.tween(stumpsN, 2, { at: t9, dur: 0.7, ease: ease.draw });
  tl.set(roundN, 2, t9);
  tl.tween(fieldF, 2, { at: t9 + 0.4, dur: 0.9, ease: ease.move });
  tl.tween(wF, 2, { at: L(9, 'Reweight') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(stumpsN, 3, { at: L(9, 'cut again') - 0.05, dur: 0.7, ease: ease.draw });
  tl.set(roundN, 3, L(9, 'cut again') - 0.05);
  tl.tween(fieldF, 3, { at: L(9, 'cut again') + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(wF, 3, { at: L(9, 'cut again') + 0.6, dur: 0.8, ease: ease.move });
  tl.tween(rows, 3, { at: L(9, 'Each') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(betterLbl, 1, { at: L(9, 'accuracy') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(voteLbl, 1, { at: L(9, 'weighted') - 0.05, dur: 0.5, ease: ease.enter });

  // 10 · six rounds; mistakes 4 → 1 → 0
  const t10 = L(10, 'Six') - 0.05;
  [0, 0.8, 1.6].forEach((dt, k) => {
    const n = 4 + k;
    tl.tween(stumpsN, n, { at: t10 + dt, dur: 0.6, ease: ease.draw });
    tl.set(roundN, n, t10 + dt);
    tl.tween(fieldF, n, { at: t10 + dt + 0.2, dur: 0.6, ease: ease.move });
    tl.tween(wF, n, { at: t10 + dt + 0.2, dur: 0.6, ease: ease.move });
    tl.tween(rows, n, { at: t10 + dt, dur: 0.4, ease: ease.linear });
  });
  tl.tween(betterLbl, 0, { at: L(10, 'training') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(errHdr, 1, { at: L(10, 'training') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(err12, 1, { at: L(10, 'four') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(err34, 1, { at: L(10, 'one') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(err56, 1, { at: L(10, 'zero') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(glow, 1, { at: L(10, 'committee') - 0.3, dur: 1.4, ease: ease.linear });
  tl.tween(commLbl, 1, { at: L(10, 'committee') - 0.3, dur: 0.5, ease: ease.enter });

  // 11 · average vs stack; 17 of 29
  const t11 = voice.at(11);
  for (const c of [rows, sbRound, voteLbl, errHdr, err12, err34, err56, commLbl]) tl.tween(c, 0, { at: t11, dur: 0.5, ease: ease.move });
  tl.tween(fin, 1, { at: t11 + 0.1, dur: 1.4, ease: ease.move });
  tl.tween(aO, 1, { at: t11 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(lblAvg, 1, { at: L(11, 'average') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblStack, 1, { at: L(11, 'stack') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(kaggle, 1, { at: L(11, '17') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(kagLbl, 1, { at: L(11, 'XGBoost') - 0.05, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, aO, axisIn, truth, truthLbl, dotsIn, sb60, tree0, treeLbl, chase, rs, varLbl, bagLbl, sbBoot, bootLbl,
    grow, optLbl, one, arrows, avg, avgLbl, zoomFade, strip1, strip2, val1, val2, ratio, indLbl, bars, div30, notInd,
    iconsO, parallel, chain, marks, bO, bDots, stumpLbl, eqLbl, sbRound, roundN, fieldF, fieldO, wrongO, r1Lbl, heavy,
    light, swell, hlLbl, llLbl, preview, wF, stumpsN, rows, betterLbl, voteLbl, errHdr, err12, err34, err56, glow,
    commLbl, fin, lblAvg, lblStack, kaggle, kagLbl,
  };
}
const scene = buildScene();

/** A small tree (bagging's strong voter) or a stump (boosting's weak one). */
function TreeIcon({ x, y, h, stump = false, opacity = 1, sway = 0 }: { x: number; y: number; h: number; stump?: boolean; opacity?: number; sway?: number }) {
  if (opacity <= 0.004) return null;
  if (stump)
    return (
      <g opacity={opacity} transform={`rotate(${sway} ${x} ${y})`}>
        <line x1={x} y1={y} x2={x} y2={y - h * 0.55} stroke="#c9d6e6" strokeWidth={4} strokeLinecap="round" />
        <line x1={x - h * 0.35} y1={y - h * 0.55} x2={x + h * 0.35} y2={y - h * 0.55} stroke={VIOLET} strokeWidth={5} strokeLinecap="round" />
      </g>
    );
  return (
    <g opacity={opacity} transform={`rotate(${sway} ${x} ${y})`}>
      <line x1={x} y1={y} x2={x} y2={y - h * 0.3} stroke="#c9d6e6" strokeWidth={3.5} strokeLinecap="round" />
      <path d={`M${x} ${y - h} L${x - h * 0.34} ${y - h * 0.28} L${x + h * 0.34} ${y - h * 0.28} Z`} fill={VIOLET} fillOpacity={0.75} stroke={VIOLET} strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const c = g(scene.cam);
  const k = c.k;
  const sw = 1 / k; // keep strokes steady under the zoom
  const life = g(scene.life);
  const T = life * voice.duration;
  const aO = g(scene.aO);
  const fin = g(scene.fin);
  const finS = smooth(fin);
  const zoomFade = g(scene.zoomFade);
  const rs = g(scene.rs);
  const grow = g(scene.grow);
  const avg = g(scene.avg);
  const strip1 = g(scene.strip1);
  const strip2 = g(scene.strip2);
  const bars = g(scene.bars);
  const bO = g(scene.bO);

  // which resample is shown, and the staircase that goes with it
  const rsI = Math.floor(rs);
  const rsT = rs - rsI;
  const curStair = rs < 0.5 ? STAIR0 : STAIRS[Math.min(B - 1, Math.max(0, Math.round(rs) - 1))];
  const multAt = (j: number) => {
    if (rs <= 0) return 1;
    const a = rsI <= 0 ? 1 : MULT[Math.min(B - 1, rsI - 1)][j];
    const b = MULT[Math.min(B - 1, rsI)][j];
    return lerp(a, b, smooth(Math.min(1, rsT * 1.6)));
  };
  const treesO = lerp(1 - zoomFade, 0.55, finS);

  // zoomed strip geometry, in screen space
  const toScreenY = (v: number) => (ay(v) - c.y) * k + 360;
  const S1X = 470;
  const S2X = 810;
  const BAR_BASE = 520;
  const BAR_H = 300;

  // part A transform for the closing frame
  const aScale = lerp(1, 0.47, finS);
  const aTx = lerp(0, 50 - APLOT.x * 0.47, finS);
  const aTy = lerp(0, 70 - APLOT.y * 0.47, finS);
  const bScale = lerp(1, 0.56, finS);
  const bTx = lerp(0, 760 - BPLOT.x * 0.56, finS);
  const bTy = lerp(0, 60 - BPLOT.y * 0.56, finS);

  // part B state
  const roundN = Math.round(g(scene.roundN));
  const fieldF = g(scene.fieldF);
  const field = fieldAt(fieldF);
  const wF = g(scene.wF);
  const heavy = g(scene.heavy);
  const light = g(scene.light);
  const stumpsN = g(scene.stumpsN);
  const wrongSet = roundN >= 1 ? BOOST[Math.min(ROUNDS, roundN) - 1].wrong : [];
  const rows = g(scene.rows);
  const errs = [g(scene.err12), g(scene.err12), g(scene.err34), g(scene.err34), g(scene.err56), g(scene.err56)];
  const kag = g(scene.kaggle);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <clipPath id={`${UID}-bplot`}>
          <rect x={BPLOT.x} y={BPLOT.y} width={BPLOT.w} height={BPLOT.h} rx={16} />
        </clipPath>
      </defs>

      {/* ── Part A ─────────────────────────────────────────────────── */}
      {aO > 0.004 && (
        <g opacity={aO} transform={`translate(${aTx} ${aTy}) scale(${aScale})`}>
          <Camera {...c}>
            {/* zero line */}
            <line x1={APLOT.x} x2={APLOT.x + APLOT.w} y1={ay(0)} y2={ay(0)} stroke="#9fb4cf" strokeOpacity={0.22 * g(scene.axisIn) * (1 - finS)} strokeWidth={1.5 * sw} />
            {/* the hidden curve */}
            <defs>
              <clipPath id={`${UID}-truthclip`}>
                <rect x={APLOT.x - 20} y={APLOT.y - 40} width={(APLOT.w + 40) * g(scene.truth)} height={APLOT.h + 80} />
              </clipPath>
            </defs>
            {g(scene.truth) > 0 && (
              <path d={TRUTH_D} fill="none" stroke="#9fb4cf" strokeOpacity={0.55} strokeWidth={2.5 * sw} strokeDasharray={`${8 * sw} ${7 * sw}`} strokeDashoffset={-T * 9 * sw} clipPath={`url(#${UID}-truthclip)`} />
            )}
            {/* the many trees */}
            {treesO > 0.004 &&
              grow > 0 &&
              STAIRS.map((d, i) => {
                const u = stag(grow, i, B, 4);
                if (u <= 0) return null;
                const isOne = i === 7;
                const o = treesO * (isOne ? lerp(0.45, 1, g(scene.one)) : 0.45);
                return (
                  <path
                    key={i}
                    d={d}
                    fill="none"
                    stroke={isOne && g(scene.one) > 0 ? '#ffffff' : VIOLET}
                    strokeOpacity={o}
                    strokeWidth={(isOne ? lerp(1.6, 3.5, g(scene.one)) : 1.6) * sw}
                    pathLength={1}
                    strokeDasharray={u < 1 ? `${u} 1` : undefined}
                  />
                );
              })}
            {/* the single tree (and its resampled versions) */}
            {g(scene.tree0) > 0 && grow < 1 && (
              <path
                d={curStair}
                fill="none"
                stroke={VIOLET}
                strokeWidth={(4 + 3 * bump(g(scene.chase) * 2)) * sw}
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray={g(scene.tree0) < 1 ? `${g(scene.tree0)} 1` : undefined}
                opacity={1 - grow}
              />
            )}
            {/* arrows: each tree's error at one input */}
            {g(scene.arrows) > 0.004 &&
              CURVES.map((cv, i) => {
                const x = ax(X0) + (i - 14.5) * 3.2;
                const y0 = ay(TRUTH(X0));
                const y1 = ay(cv[IX0]);
                return <line key={i} x1={x} x2={x} y1={y0} y2={lerp(y0, y1, g(scene.arrows))} stroke={cv[IX0] > TRUTH(X0) ? AMBER : BLUE} strokeWidth={2.4} opacity={g(scene.arrows)} />;
              })}
            {/* the average */}
            {avg > 0.004 && (
              <path d={AVG_D} fill="none" stroke="#ffffff" strokeWidth={6 * sw} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={avg < 1 ? `${avg} 1` : undefined} />
            )}
            {/* the fixed input */}
            {(g(scene.arrows) > 0 || zoomFade > 0) && fin < 1 && (
              <line x1={ax(X0)} x2={ax(X0)} y1={APLOT.y} y2={APLOT.y + APLOT.h} stroke="#ffffff" strokeOpacity={0.4 * (1 - finS)} strokeWidth={1.5 * sw} strokeDasharray={`${6 * sw} ${6 * sw}`} />
            )}
            {/* the sixty samples */}
            {DATA.map((p, j) => {
              const u = stag(g(scene.dotsIn), j, NA, 10);
              if (u <= 0) return null;
              const m = multAt(j);
              const r = (m <= 0.05 ? 7 : 7 + 2.6 * (m - 1)) * sw;
              return (
                <circle
                  key={j}
                  cx={ax(p.x)}
                  cy={ay(p.y)}
                  r={Math.max(2 * sw, r * Math.min(1, u * 1.4))}
                  fill={m <= 0.05 ? 'none' : `url(#${UID}-grey)`}
                  stroke={m <= 0.05 ? '#8c97a8' : '#05070d'}
                  strokeOpacity={m <= 0.05 ? 0.7 : 0.5}
                  strokeWidth={1.4 * sw}
                  opacity={(1 - zoomFade * (1 - finS)) * clamp01(u * 3)}
                />
              );
            })}
          </Camera>
        </g>
      )}

      {/* part A labels (screen space) */}
      <Fade o={aO * (1 - zoomFade) * (1 - finS)}>
        <Label x={ax(1) - 4} y={ay(TRUTH(1)) - 26} text="hidden curve" size={28} color="#b8c7da" anchor="end" opacity={g(scene.truthLbl)} />
        <Label x={ax(-0.52)} y={ay(1.55)} text="one tree" size={30} color={VIOLET} weight={700} opacity={g(scene.treeLbl) * (1 - grow)} />
        <Note x={APLOT.x} y={APLOT.y + APLOT.h + 30} text="our own example data" opacity={clamp01(g(scene.dotsIn) * 3)} />
        <Label x={APLOT.x} y={84} text="variance =" size={34} color={INK} anchor="start" weight={700} opacity={g(scene.varLbl)} />
        <Label x={APLOT.x} y={128} text="the answer jumps with the data" size={32} color={SOFT} anchor="start" opacity={g(scene.varLbl)} />
        <Label x={APLOT.x} y={84} text="bagging" size={36} color={VIOLET} anchor="start" weight={750} opacity={g(scene.bagLbl)} />
        <Label x={APLOT.x} y={128} text="bootstrap = pick 60 of 60, repeats allowed" size={30} color={SOFT} anchor="start" opacity={g(scene.bootLbl)} />
        <Label x={APLOT.x} y={84} text="30 resamples → 30 trees" size={34} color={VIOLET} anchor="start" weight={700} opacity={g(scene.optLbl)} />
        <Label x={ax(X0) + 70} y={ay(1.62)} text="average of 30 trees" size={32} color="#ffffff" anchor="start" weight={700} opacity={g(scene.avgLbl)} />
      </Fade>
      <Scoreboard label="noisy points" value="60" opacity={g(scene.sb60)} y={128} size={80} />
      <Scoreboard label="resampled datasets" value={`${Math.max(1, Math.min(B, Math.floor(rs + 0.001)))}`} opacity={g(scene.sbBoot)} y={128} size={80} color={VIOLET} />

      {/* ── the zoomed measurement at one input ─────────────────────── */}
      {zoomFade > 0.004 && aO > 0.004 && fin <= 0 && (
        <g opacity={aO}>
          {/* one tree: 300 refits */}
          {strip1 > 0.004 && (
            <g opacity={1 - smooth(bars)}>
              {SWARM.map((p, i) => {
                const u = clamp01(strip1 * 1.5 - (i / 300) * 0.5);
                const y = lerp(toScreenY(MEAN0) - 300, toScreenY(p.v), smooth(u));
                return u > 0 ? <circle key={i} cx={S1X + p.j * 120} cy={y} r={4.2} fill={VIOLET} fillOpacity={0.8 * clamp01(u * 3)} /> : null;
              })}
              <path
                d={`M${S1X + 84} ${toScreenY(MEAN0 + STD_SINGLE)} h12 V${toScreenY(MEAN0 - STD_SINGLE)} h-12`}
                fill="none"
                stroke={INK}
                strokeWidth={3}
                opacity={g(scene.val1)}
              />
            </g>
          )}
          {/* the 30-tree average: ten independent groups */}
          {strip2 > 0.004 && (
            <g opacity={1 - smooth(bars)}>
              {BAGGED10.map((v, i) => {
                const u = clamp01(strip2 * 1.5 - (i / 10) * 0.5);
                const y = lerp(toScreenY(MEANB) - 300, toScreenY(v), smooth(u));
                return u > 0 ? <circle key={i} cx={S2X + ((i * 7) % 10 - 4.5) * 12} cy={y} r={6} fill="#ffffff" fillOpacity={0.95 * clamp01(u * 3)} /> : null;
              })}
              <path d={`M${S2X + 84} ${toScreenY(MEANB + STD_BAGGED)} h12 V${toScreenY(MEANB - STD_BAGGED)} h-12`} fill="none" stroke={INK} strokeWidth={3} opacity={g(scene.val2)} />
            </g>
          )}
          {/* variance bars */}
          {bars > 0.004 && (
            <g>
              <rect x={S1X - 60} y={BAR_BASE - BAR_H * smooth(bars)} width={120} height={BAR_H * smooth(bars)} rx={10} fill={VIOLET} fillOpacity={0.85} />
              <rect x={S2X - 60} y={BAR_BASE - (BAR_H / RATIO) * smooth(bars)} width={120} height={(BAR_H / RATIO) * smooth(bars)} rx={4} fill="#ffffff" />
              <line x1={S1X - 90} x2={S2X + 200} y1={BAR_BASE} y2={BAR_BASE} stroke="#9fb4cf" strokeOpacity={0.5} strokeWidth={2} />
              {g(scene.div30) > 0 && (
                <g opacity={g(scene.div30)}>
                  <line x1={S2X - 80} x2={S2X + 80} y1={BAR_BASE - BAR_H / 30} y2={BAR_BASE - BAR_H / 30} stroke={RIGHT} strokeWidth={3} strokeDasharray="8 6" strokeDashoffset={-T * 12} />
                  <Label x={S2X} y={BAR_BASE - 40} text="÷ 30 if independent" size={28} color={RIGHT} weight={700} />
                </g>
              )}
              <Label x={S1X} y={BAR_BASE + 40} text="1 voter" size={28} color={DIM} />
              <Label x={S2X} y={BAR_BASE + 40} text="30 voters" size={28} color={DIM} />
              <Label x={S1X - 90} y={BAR_BASE - BAR_H - 20} text="variance" size={28} color={DIM} anchor="start" opacity={smooth(bars)} />
            </g>
          )}
          <Label x={S1X} y={150} text="one tree" size={32} color={VIOLET} weight={700} opacity={strip1 * (1 - smooth(bars))} />
          <Label x={S1X} y={206} text={`spread ${S1}`} size={44} color={INK} weight={750} opacity={g(scene.val1) * (1 - smooth(bars))} />
          <Label x={S2X} y={150} text="30-tree average" size={32} color="#ffffff" weight={700} opacity={strip2 * (1 - smooth(bars))} />
          <Label x={S2X} y={206} text={`spread ${S30}`} size={44} color={INK} weight={750} opacity={g(scene.val2) * (1 - smooth(bars))} />
          <Label x={640} y={92} text={`${S1}² ÷ ${S30}² ≈ ${RATIO}`} size={44} color={SCORE} weight={750} opacity={g(scene.ratio)} />
          <Label x={1225} y={250} text="independent errors:" size={30} color={INK} anchor="end" weight={700} opacity={g(scene.indLbl)} />
          <Label x={1225} y={294} text="variance ÷ number of voters" size={28} color={SOFT} anchor="end" opacity={g(scene.indLbl) * g(scene.div30)} />
          <Label x={1225} y={380} text="trees are never" size={28} color={WRONG} anchor="end" weight={700} opacity={g(scene.notInd)} />
          <Label x={1225} y={418} text="fully independent" size={28} color={WRONG} anchor="end" weight={700} opacity={g(scene.notInd)} />
        </g>
      )}

      {/* ── bagging vs boosting ─────────────────────────────────────── */}
      <Fade o={g(scene.iconsO)}>
        <Label x={330} y={130} text="bagging: in parallel, strong" size={32} color={VIOLET} weight={700} opacity={g(scene.parallel)} />
        {Array.from({ length: 30 }, (_, i) => {
          const col = i % 10;
          const row = Math.floor(i / 10);
          const p = g(scene.parallel);
          const h = 92 * (0.6 + 0.4 * smooth(p));
          return <TreeIcon key={i} x={92 + col * 48 + (row % 2) * 12} y={260 + row * 110} h={h} opacity={clamp01(p * 2)} sway={3 * Math.sin(T * 1.7 + i * 0.9)} />;
        })}
        <Label x={950} y={130} text="boosting: one by one, weak" size={32} color={SCORE} weight={700} opacity={clamp01(g(scene.chain) * 3)} />
        {Array.from({ length: 6 }, (_, i) => {
          const u = stag(g(scene.chain), i, 6, 0.5);
          const x = 720 + i * 92;
          const y = 360;
          const m = stag(g(scene.marks), i, 6, 0.5);
          return (
            <g key={i} opacity={u}>
              <TreeIcon x={x} y={y} h={70} stump sway={4 * Math.sin(T * 2.1 + i * 1.3)} />
              {i < 5 && <path d={`M${x + 26} ${y - 38} L${x + 64} ${y - 38} M${x + 56} ${y - 45} L${x + 64} ${y - 38} L${x + 56} ${y - 31}`} stroke="#9fb4cf" strokeWidth={2.5} fill="none" />}
              {i > 0 && m > 0 && <circle cx={x} cy={y - 74} r={8} fill={WRONG} opacity={m} />}
            </g>
          );
        })}
        <Label x={950} y={470} text="each fixes the last one's mistakes" size={28} color={WRONG} opacity={g(scene.marks)} />
      </Fade>

      {/* ── Part B: boosting ───────────────────────────────────────── */}
      {bO > 0.004 && (
        <g opacity={bO} transform={`translate(${bTx} ${bTy}) scale(${bScale})`}>
          <rect x={BPLOT.x} y={BPLOT.y} width={BPLOT.w} height={BPLOT.h} rx={16} fill="#0b1220" fillOpacity={0.6} />
          <g clipPath={`url(#${UID}-bplot)`}>
            <g transform={`translate(${((life * 500) % 32) - 32} 0)`}>
              <rect x={BPLOT.x} y={BPLOT.y} width={BPLOT.w + 64} height={BPLOT.h} fill={`url(#${UID}-lattice)`} />
            </g>
          </g>
          {g(scene.fieldO) > 0.004 && fieldF >= 1 && (
            <CanvasLayer
              state={s}
              x={BPLOT.x}
              y={BPLOT.y}
              width={BPLOT.w}
              height={BPLOT.h}
              draw={(ctx) => paintField(ctx, field.v, FC, FR, { x: 0, y: 0, w: BPLOT.w, h: BPLOT.h }, g(scene.fieldO) * 0.85)}
            />
          )}
          <rect x={BPLOT.x} y={BPLOT.y} width={BPLOT.w} height={BPLOT.h} rx={16} fill="none" stroke="#9fb4cf" strokeOpacity={0.25} strokeWidth={1.5} />
          {/* stump lines */}
          <g clipPath={`url(#${UID}-bplot)`}>
            {BOOST.map((b, r) => {
              const u = clamp01(stumpsN - r);
              if (u <= 0) return null;
              const st = b.stump;
              const latest = r === Math.ceil(stumpsN) - 1;
              const col = latest ? '#ffffff' : SCORE;
              const o = latest ? 0.95 : 0.55;
              if (st.ax === 'x') {
                const x = bx(st.t);
                return <line key={r} x1={x} x2={x} y1={BPLOT.y} y2={lerp(BPLOT.y, BPLOT.y + BPLOT.h, u)} stroke={col} strokeOpacity={o} strokeWidth={latest ? 3.5 : 2} strokeDasharray={latest ? undefined : '9 7'} />;
              }
              const y = by(st.t);
              return <line key={r} x1={BPLOT.x} x2={lerp(BPLOT.x, BPLOT.x + BPLOT.w, u)} y1={y} y2={y} stroke={col} strokeOpacity={o} strokeWidth={latest ? 3.5 : 2} strokeDasharray={latest ? undefined : '9 7'} />;
            })}
            {/* the committee's boundary */}
            <Boundary d={field.d} opacity={g(scene.fieldO) * clamp01(fieldF - 1)} width={3.5 + 2.5 * bump(g(scene.glow))} />
            {/* the next learner, pulled toward the heavy points */}
            {g(scene.preview) > 0.004 && (
              <line x1={BPLOT.x} x2={BPLOT.x + BPLOT.w} y1={lerp(by(1.6), by(BOOST[1].stump.t), smooth(g(scene.preview)))} y2={lerp(by(1.6), by(BOOST[1].stump.t), smooth(g(scene.preview)))} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2.5} strokeDasharray="6 8" />
            )}
          </g>
          {/* points, sized by weight */}
          {BPTS.map((p, j) => {
            const u = stag(g(scene.bDots), j, NB, 10);
            if (u <= 0) return null;
            let w: number;
            if (wF <= 0) {
              const isWrong = R1_WRONG.includes(j);
              const w1 = BOOST[0].weights[j];
              const tt = isWrong ? smooth(heavy) : smooth(light);
              w = lerp(1 / NB, w1, tt);
            } else w = weightAt(wF, j);
            const r = radiusOf(w) * (1 + 0.12 * bump(g(scene.swell) * 2) * (R1_WRONG.includes(j) && wF <= 0 ? 1 : 0));
            const isW = wrongSet.includes(j) && g(scene.wrongO) > 0;
            return (
              <g key={j}>
                <Dot uid={UID} x={bx(p.x)} y={by(p.y)} r={r * (u < 1 ? clamp01(u * 1.3) : 1)} cls={p.c === 1 ? 'amber' : 'blue'} opacity={clamp01(u * 3)} />
                {isW && <circle cx={bx(p.x)} cy={by(p.y)} r={r + 6} fill="none" stroke={WRONG} strokeWidth={3} opacity={g(scene.wrongO)} />}
              </g>
            );
          })}
          <Label
            x={BOOST[0].stump.ax === 'x' ? bx(BOOST[0].stump.t) + 12 : BPLOT.x + 12}
            y={BPLOT.y + 40}
            text="stump = one cut"
            size={30}
            color={INK}
            anchor="start"
            weight={700}
            opacity={g(scene.stumpLbl)}
          />
          <Label x={BPLOT.x + BPLOT.w - 16} y={by(BOOST[1].stump.t) - 14} text="next learner" size={26} color={SOFT} anchor="end" opacity={clamp01(g(scene.preview) * 5) * (1 - smooth(clamp01((roundN - 1) * 2)))} />
          <Note x={BPLOT.x + 4} y={BPLOT.y + BPLOT.h + 30} text="our own example data" opacity={clamp01(g(scene.bDots) * 3) * (1 - finS)} />
        </g>
      )}

      {/* boosting labels, right column */}
      <Scoreboard label="round" value={`${Math.max(1, roundN)}`} opacity={g(scene.sbRound)} />
      <Label x={742} y={300} text="each dot weighs 1 ÷ 60" size={32} color={INK} anchor="start" weight={700} opacity={g(scene.eqLbl)} />
      <Label x={742} y={380} text="round 1: 4 wrong" size={34} color={WRONG} anchor="start" weight={750} opacity={g(scene.r1Lbl)} />
      <Label x={742} y={300} text="wrong → heavier" size={34} color={WRONG} anchor="start" weight={700} opacity={g(scene.hlLbl)} />
      <Label x={742} y={450} text="right → lighter" size={34} color={SOFT} anchor="start" weight={700} opacity={g(scene.llLbl)} />
      {rows > 0.004 && (
        <g>
          <Label x={TAB.barX} y={TAB.y0 - 34} text="vote" size={26} color={DIM} anchor="start" opacity={clamp01(rows)} />
          <Label x={TAB.numX} y={TAB.y0 - 34} text="mistakes" size={26} color={DIM} anchor="end" opacity={g(scene.errHdr)} />
          {BOOST.map((b, r) => {
            const u = clamp01(rows - r);
            if (u <= 0) return null;
            const y = TAB.y0 + r * TAB.dy;
            const e = b.ensErr;
            return (
              <g key={r} opacity={clamp01(u * 2)}>
                <Label x={TAB.x} y={y + 9} text={`round ${r + 1}`} size={26} color={SOFT} anchor="start" />
                <rect x={TAB.barX} y={y - 9} width={b.stump.alpha * TAB.barPer * smooth(u)} height={20} rx={10} fill={SCORE} />
                <Label x={TAB.numX} y={y + 10} text={`${e}`} size={30} color={e === 0 ? RIGHT : WRONG} anchor="end" weight={750} opacity={errs[r]} />
              </g>
            );
          })}
          <Label x={TAB.barX} y={TAB.y0 + 6 * TAB.dy + 14} text="better stump = bigger vote" size={28} color={SCORE} anchor="start" weight={700} opacity={g(scene.betterLbl)} />
          <Label x={TAB.x} y={TAB.y0 + 6 * TAB.dy + 14} text="weighted vote of 6 stumps" size={28} color={INK} anchor="start" weight={700} opacity={g(scene.commLbl)} />
        </g>
      )}
      {g(scene.voteLbl) > 0.004 && rows < 3.5 && (
        <Label x={TAB.x} y={TAB.y0 + 3 * TAB.dy + 14} text="+ together: a weighted vote" size={28} color={INK} anchor="start" weight={700} opacity={g(scene.voteLbl) * (1 - clamp01(rows - 3))} />
      )}

      {/* ── closing: average vs stack, and the Kaggle count ─────────── */}
      <Label x={50 + (APLOT.w * 0.47) / 2} y={372} text="average errors away" size={32} color={VIOLET} weight={700} opacity={g(scene.lblAvg)} />
      <Label x={760 + (BPLOT.w * 0.56) / 2} y={372} text="stack specialists on failures" size={32} color={SCORE} weight={700} opacity={g(scene.lblStack)} />
      {kag > 0.004 && (
        <g>
          <Label x={640} y={440} text="17 of 29 Kaggle winners, 2015" size={34} color={INK} weight={750} opacity={clamp01(kag * 3)} />
          {Array.from({ length: 29 }, (_, i) => {
            const u = clamp01(kag * 1.4 - (i / 29) * 0.4);
            const x = 640 - (29 * 38 - 6) / 2 + i * 38;
            const filled = i < 17;
            return <rect key={i} x={x} y={462} width={32} height={40} rx={6} fill={filled ? SCORE : '#2a3446'} fillOpacity={filled ? 0.95 : 0.9} opacity={u} />;
          })}
          <Label x={640 - (29 * 38 - 6) / 2 + (17 * 38 - 6) / 2} y={546} text="used XGBoost: boosting" size={30} color={SCORE} weight={700} opacity={g(scene.kagLbl)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

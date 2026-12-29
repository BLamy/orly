// Classical ML, chapter 1: eighty remembered dots paint their own map; the vote dial k reshapes it, leave-one-out
// measures it, and in a hundred dimensions "near" dissolves into a ring of equal distances.
import { Camera, CAMERA_HOME, CanvasLayer, Timeline, cameraInterp, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import type { ReactElement } from 'react';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  BLUE,
  Boundary,
  CastDefs,
  DIM,
  Dot,
  Fade,
  GREY,
  INK,
  Label,
  Mark,
  Note,
  QRing,
  RIGHT,
  SCORE,
  SOFT,
  Scoreboard,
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
const UID = 'explained-classical-ml-1';

// ── the eighty remembered points (the old scene's seeded data) ─────────────
interface Pt {
  x: number;
  y: number;
  c: 0 | 1;
}
const POINTS: Pt[] = (() => {
  const rand = mulberry32(7);
  const g = gaussian(rand);
  const pts: Pt[] = [];
  for (let i = 0; i < 40; i++) pts.push({ x: -1.1 + g() * 0.85, y: -0.5 + g() * 0.85, c: 0 });
  for (let i = 0; i < 40; i++) pts.push({ x: 1.1 + g() * 0.85, y: 0.5 + g() * 0.85, c: 1 });
  return pts;
})();
const N = POINTS.length;
const cls = (c: 0 | 1) => (c === 1 ? 'amber' : 'blue') as 'amber' | 'blue';
const ccol = (c: 0 | 1) => (c === 1 ? AMBER : BLUE);

const DATA = { x0: -3.1, x1: 3.9, y0: -2.6, y1: 2.4 };
const PLOT = { x: 60, y: 58, w: 700, h: 500 };
const sx = (x: number) => PLOT.x + ((x - DATA.x0) / (DATA.x1 - DATA.x0)) * PLOT.w;
const sy = (y: number) => PLOT.y + PLOT.h - ((y - DATA.y0) / (DATA.y1 - DATA.y0)) * PLOT.h;
const PX = POINTS.map((p) => sx(p.x));
const PY = POINTS.map((p) => sy(p.y));

const d2 = (ax: number, ay: number, bx: number, by: number) => (ax - bx) ** 2 + (ay - by) ** 2;
/** every stored point, nearest first */
function order(x: number, y: number, skip = -1): number[] {
  const o: { d: number; i: number }[] = [];
  for (let i = 0; i < N; i++) if (i !== skip) o.push({ d: d2(POINTS[i].x, POINTS[i].y, x, y), i });
  o.sort((a, b) => a.d - b.d);
  return o.map((q) => q.i);
}

// ── the painted maps, one per k on the dial (plus "everyone") ──────────────
const COLS = 140;
const ROWS = 100;
const KS = [1, 3, 7, 15, 25, 39];
const FIELDS: Float32Array[] = (() => {
  const out = KS.map(() => new Float32Array(COLS * ROWS));
  for (let gy = 0; gy < ROWS; gy++)
    for (let gx = 0; gx < COLS; gx++) {
      const x = DATA.x0 + ((gx + 0.5) / COLS) * (DATA.x1 - DATA.x0);
      const y = DATA.y1 - ((gy + 0.5) / ROWS) * (DATA.y1 - DATA.y0);
      const i = gy * COLS + gx;
      const o = order(x, y);
      let dA = Infinity;
      let dB = Infinity;
      for (const j of o) {
        const d = Math.sqrt(d2(POINTS[j].x, POINTS[j].y, x, y));
        if (POINTS[j].c === 1) dA = Math.min(dA, d);
        else dB = Math.min(dB, d);
        if (dA < Infinity && dB < Infinity) break;
      }
      // k = 1: which class is nearer, as a signed distance so the edge is the exact Voronoi edge
      out[0][i] = 0.5 + 0.5 * clamp((dB - dA) * 3, -1, 1);
      let amber = 0;
      let m = 0;
      for (let ki = 1; ki < KS.length; ki++) {
        while (m < KS[ki]) amber += POINTS[o[m++]].c;
        out[ki][i] = amber / KS[ki];
      }
    }
  // a light blur on the vote fractions so the drawn edge runs between cells, not along them
  for (let ki = 1; ki < KS.length; ki++) {
    const src = out[ki];
    const dst = new Float32Array(COLS * ROWS);
    for (let gy = 0; gy < ROWS; gy++)
      for (let gx = 0; gx < COLS; gx++) {
        let s = 0;
        let n = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const xx = gx + dx;
            const yy = gy + dy;
            if (xx < 0 || yy < 0 || xx >= COLS || yy >= ROWS) continue;
            s += src[yy * COLS + xx];
            n++;
          }
        dst[gy * COLS + gx] = s / n;
      }
    out[ki] = dst;
  }
  // everyone votes: forty against forty, so the tie-break gives the same answer everywhere
  out.push(new Float32Array(COLS * ROWS).fill(0.62));
  return out;
})();
let fieldMemo: { kf: number; v: Float32Array; d: string } | null = null;
function fieldAt(kf: number): { v: Float32Array; d: string } {
  if (fieldMemo && fieldMemo.kf === kf) return fieldMemo;
  const f = clamp(kf, 0, FIELDS.length - 1);
  const i = Math.min(FIELDS.length - 2, Math.floor(f));
  const t = f - i;
  const A = FIELDS[i];
  const B = FIELDS[i + 1];
  const v = new Float32Array(COLS * ROWS);
  for (let j = 0; j < v.length; j++) v[j] = A[j] + (B[j] - A[j]) * t;
  const d = boundaryPath(v, COLS, ROWS, PLOT);
  fieldMemo = { kf, v, d };
  return fieldMemo;
}

// ── leave-one-out, run for real ─────────────────────────────────────────────
const LOO_ERR: number[] = KS.map((k) => {
  let err = 0;
  for (let i = 0; i < N; i++) {
    const o = order(POINTS[i].x, POINTS[i].y, i);
    let s = 0;
    for (let m = 0; m < k; m++) s += POINTS[o[m]].c;
    if ((s / k >= 0.5 ? 1 : 0) !== POINTS[i].c) err++;
  }
  return err;
}); // 9, 6, 7, 7, 7, 8
const BEST = Math.min(...LOO_ERR);
const SWEET = LOO_ERR.map((e) => e <= BEST + 1 && e < Math.max(LOO_ERR[0], LOO_ERR[LOO_ERR.length - 1]));
const NN1 = POINTS.map((p, i) => order(p.x, p.y, i)[0]);
const MISS1 = POINTS.map((p, i) => POINTS[NN1[i]].c !== p.c);

// ── the island: the point whose neighbours all wear the other colour ───────
const ISLAND = (() => {
  let best = 0;
  let bestOther = -1;
  POINTS.forEach((p, i) => {
    const o = order(p.x, p.y, i).slice(0, 8);
    const other = o.filter((j) => POINTS[j].c !== p.c).length;
    if (other > bestOther) {
      bestOther = other;
      best = i;
    }
  });
  return best;
})();
/** the spot deepest inside the island's own cell, where the question will sit */
const ISLE_Q = (() => {
  const p = POINTS[ISLAND];
  let best = { x: p.x, y: p.y, m: -1 };
  for (let a = 0; a < 48; a++)
    for (let r = 0.02; r <= 0.2; r += 0.01) {
      const x = p.x + Math.cos((a / 48) * Math.PI * 2) * r;
      const y = p.y + Math.sin((a / 48) * Math.PI * 2) * r;
      const o = order(x, y);
      if (o[0] !== ISLAND) continue;
      const m = Math.sqrt(d2(POINTS[o[1]].x, POINTS[o[1]].y, x, y)) - Math.sqrt(d2(p.x, p.y, x, y));
      if (m > best.m) best = { x, y, m };
    }
  return best;
})();

// ── the leave-one-out order: three slow, a miss on "count", the island last ─
const LOO_ORDER: number[] = (() => {
  const hits = [3, 9, 16].filter((i) => !MISS1[i]);
  const firstMiss = MISS1.findIndex((m, i) => m && i !== ISLAND);
  const rest = POINTS.map((_, i) => i)
    .filter((i) => !hits.includes(i) && i !== firstMiss && i !== ISLAND)
    .sort((a, b) => POINTS[a].x - POINTS[b].x);
  return [...hits, firstMiss, ...rest, ISLAND];
})();
const LOO_RANK = new Array<number>(N);
LOO_ORDER.forEach((p, r) => (LOO_RANK[p] = r));

// ── a spot in the blue cloud whose three nearest are blue and clearly apart from it ─
const NEAR_SPOT = (() => {
  let best = { x: -1.05, y: -0.55, score: -1 };
  for (let x = -2.0; x <= -0.6; x += 0.05)
    for (let y = -1.4; y <= 0.4; y += 0.05) {
      const o = order(x, y);
      if (!o.slice(0, 6).every((j) => POINTS[j].c === 0)) continue;
      const d1 = Math.sqrt(d2(POINTS[o[0]].x, POINTS[o[0]].y, x, y));
      const d3 = Math.sqrt(d2(POINTS[o[2]].x, POINTS[o[2]].y, x, y));
      const d4 = Math.sqrt(d2(POINTS[o[3]].x, POINTS[o[3]].y, x, y));
      if (d1 < 0.28 || d3 > 0.55) continue;
      const score = d4 - d3; // the circle through the third separates cleanly from the fourth
      if (score > best.score) best = { x, y, score };
    }
  return best;
})();

// ── the question ring's route (data units), a smooth curve through waypoints ─
const W: [number, number][] = [
  [3.55, 2.05], // 0 enters at the edge
  [-0.35, 1.45], // 1 the first question
  [0.35, 0.95],
  [-0.3, 0.25],
  [0.45, -0.45],
  [-0.1, -1.25], // 5 end of the slide
  [ISLE_Q.x, ISLE_Q.y], // 6 inside the island
  [NEAR_SPOT.x, NEAR_SPOT.y], // 7 in the blue cloud
  [0.4, -0.1], // 8 the middle
];
function tourAt(u: number): [number, number] {
  const f = clamp(u, 0, W.length - 1);
  const i = Math.min(W.length - 2, Math.floor(f));
  const t = f - i;
  const p0 = W[Math.max(0, i - 1)];
  const p1 = W[i];
  const p2 = W[i + 1];
  const p3 = W[Math.min(W.length - 1, i + 2)];
  const cr = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
}
const TRAIL = Array.from({ length: 64 }, (_, i) => {
  const u = 1 + (4 * i) / 63;
  const [x, y] = tourAt(u);
  return { u, x: sx(x), y: sy(y), c: POINTS[order(x, y)[0]].c };
});
const PAINT_C = { gx: ((sx(W[5][0]) - PLOT.x) / PLOT.w) * COLS, gy: ((sy(W[5][1]) - PLOT.y) / PLOT.h) * ROWS };
const PAINT_R = Math.hypot(Math.max(PAINT_C.gx, COLS - PAINT_C.gx), Math.max(PAINT_C.gy, ROWS - PAINT_C.gy)) + 8;

// first-question check order: a wave outward from the ring
const Q0 = tourAt(1);
const CHECK_RANK = new Array<number>(N);
order(Q0[0], Q0[1]).forEach((p, r) => (CHECK_RANK[p] = r));

// more data: the same two clouds, five times as many points
const SWELL = (() => {
  const r = mulberry32(99);
  const g = gaussian(r);
  const out: { x: number; y: number; c: 0 | 1; o: number }[] = [];
  for (let i = 0; i < 400; i++) {
    const c: 0 | 1 = i % 2 === 0 ? 0 : 1;
    const x = (c ? 1.1 : -1.1) + g() * 0.85;
    const y = (c ? 0.5 : -0.5) + g() * 0.85;
    if (x < DATA.x0 + 0.1 || x > DATA.x1 - 0.1 || y < DATA.y0 + 0.1 || y > DATA.y1 - 0.1) continue;
    out.push({ x: sx(x), y: sy(y), c, o: r() });
  }
  return out;
})();

// pop-in order of the eighty
const POP_RANK = (() => {
  const r = mulberry32(5);
  const idx = POINTS.map((_, i) => ({ i, k: r() }));
  idx.sort((a, b) => a.k - b.k);
  const rank = new Array<number>(N);
  idx.forEach((o, n) => (rank[o.i] = n));
  return rank;
})();

// ── the curse of dimensionality, measured on 100 uniform points ────────────
function draw(d: number, seed = 11): number[][] {
  const r = mulberry32(seed);
  return Array.from({ length: 100 }, () => Array.from({ length: d }, () => r()));
}
const distOf = (P: number[][]) => P.map((p) => Math.sqrt(p.reduce((s, v) => s + (v - 0.5) ** 2, 0)));
const D1 = distOf(draw(1));
const D100 = distOf(draw(100));
const SET2 = draw(2);
const stat = (D: number[]) => {
  const mn = Math.min(...D);
  const mx = Math.max(...D);
  return { mn, mx, c: (mx - mn) / mn, near: D.indexOf(mn), far: D.indexOf(mx) };
};
const S1 = stat(D1); // contrast 243.7
const S100 = stat(D100); // contrast 0.29
const S2 = stat(distOf(SET2));
const ROW = { x0: 200, x1: 1000, y1: 262, y2: 432 };
const jit = (i: number) => (((i * 7919) % 23) / 22 - 0.5) * 26;
const SETUP = { cx: 420, cy: 312, side: 400 };
const ANN = { r: 205 };
const setPos = (i: number): [number, number] => [SETUP.cx + (SET2[i][0] - 0.5) * SETUP.side, SETUP.cy - (SET2[i][1] - 0.5) * SETUP.side];
const tagBeside = (i: number): [number, number, 'start' | 'end'] => {
  const [x, y] = setPos(i);
  const right = x >= SETUP.cx;
  return [x + (right ? 16 : -16), y + (y >= SETUP.cy ? 34 : -16), right ? 'start' : 'end'];
};
const NEAR_TAG = tagBeside(S2.near);
const FAR_TAG = tagBeside(S2.far);
const GOLD = Math.PI * (3 - Math.sqrt(5));
const hopNoise = (i: number, h: number) => Math.sin(i * 12.9898 + h * 78.233) * 43758.5453 % 1;

// ── layout on the right ────────────────────────────────────────────────────
const COLX = 800;
const VOTE = { x: 800, y: 262, w: 425, h: 34 };
const CHART = { x0: 814, pitch: 74, bw: 54, base: 450, per: 26 };
const barX = (i: number) => CHART.x0 + CHART.pitch * i;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const L = voice.on.bind(voice);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const plotIn = tl.channel('plotIn', 0);
  const trainO = tl.channel('trainO', 0);
  const dotsIn = tl.channel('dotsIn', 0);
  const dotsO = tl.channel('dotsO', 1);
  const sb80 = tl.channel('sb80', 0);
  const ringO = tl.channel('ringO', 0);
  const tour = tl.channel('tour', 0);
  const chk = tl.channel('chk', 0);
  const chkO = tl.channel('chkO', 1);
  const tallyO = tl.channel('tallyO', 0);
  const tallyRed = tl.channel('tallyRed', 0);
  const swell = tl.channel('swell', 0);
  const sbK = tl.channel('sbK', 0);
  const kShow = tl.channel('kShow', 1);
  const kVote = tl.channel('kVote', 1);
  const links = tl.channel('links', 0);
  const fillU = tl.channel('fillU', 0);
  const voteO = tl.channel('voteO', 0);
  const trailO = tl.channel('trailO', 0);
  const paint = tl.channel('paint', 0);
  const fieldO = tl.channel('fieldO', 1);
  const kf = tl.channel('kf', 0);
  const mapLbl = tl.channel('mapLbl', 0);
  const bdDraw = tl.channel('bdDraw', 0);
  const bdLbl = tl.channel('bdLbl', 0);
  const jag = tl.channel('jag', 0);
  const isleO = tl.channel('isleO', 0);
  const oneLbl = tl.channel('oneLbl', 0);
  const majLbl = tl.channel('majLbl', 0);
  const allLbl = tl.channel('allLbl', 0);
  const allLbl2 = tl.channel('allLbl2', 0);
  const loo = tl.channel('loo', 0);
  const looO = tl.channel('looO', 0);
  const sbLoo = tl.channel('sbLoo', 0);
  const looLbl = tl.channel('looLbl', 0);
  const missO = tl.channel('missO', 1);
  const bar1 = tl.channel('bar1', 0);
  const bar6 = tl.channel('bar6', 0);
  const barMid = tl.channel('barMid', 0);
  const green = tl.channel('green', 0);
  const brace = tl.channel('brace', 0);
  const tagTw = tl.channel('tagTw', 0);
  const tagBl = tl.channel('tagBl', 0);
  const chartO = tl.channel('chartO', 1);
  const nearO = tl.channel('nearO', 0);
  const dimLbl = tl.channel('dimLbl', 0);
  const drift = tl.channel('drift', 0);
  const setO = tl.channel('setO', 0);
  const setIn = tl.channel('setIn', 0);
  const nfLine = tl.channel('nfLine', 0);
  const formO = tl.channel('formO', 0);
  const row1 = tl.channel('row1', 0);
  const row2 = tl.channel('row2', 0);
  const val1 = tl.channel('val1', 0);
  const val2 = tl.channel('val2', 0);
  const rowsO = tl.channel('rowsO', 1);
  const ann = tl.channel('ann', 0);
  const hop = tl.channel('hop', 0);
  const sketchO = tl.channel('sketchO', 0);
  const split = tl.channel('split', 0);
  const lowLbl = tl.channel('lowLbl', 0);
  const highLbl = tl.channel('highLbl', 0);
  const annO = tl.channel('annO', 1);
  const pose = tl.channel('pose', 0);
  const fin = tl.channel('fin', 0);
  const dial = tl.channel('dial', 2);
  const tag1 = tl.channel('tag1', 0);
  const tag2 = tl.channel('tag2', 0);
  const tag3 = tl.channel('tag3', 0);
  const badge = tl.channel('badge', 0);

  const D = voice.duration;
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 · keep every example
  tl.tween(plotIn, 1, { at: 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(trainO, 1, { at: L(0, 'Training') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(trainO, 0, { at: L(0, 'all') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(dotsIn, 1, { at: L(0, 'keep') - 0.08, dur: 3.0, ease: ease.linear });
  tl.tween(sb80, 1, { at: L(0, 'eighty') - 0.05, dur: 0.5, ease: ease.enter });

  // 1 · every question checks every example
  tl.tween(ringO, 1, { at: L(1, 'question') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(tour, 1, { at: L(1, 'question') + 0.15, dur: 1.1, ease: ease.move });
  tl.tween(chk, 1, { at: L(1, 'every') - 0.05, dur: 1.9, ease: ease.linear });
  tl.tween(tallyO, 1, { at: L(1, 'Brute') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(tallyRed, 1, { at: L(1, 'infeasible') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(swell, 1, { at: L(1, 'infeasible') - 0.05, dur: 1.5, ease: ease.move });
  tl.tween(chkO, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(swell, 0, { at: L(2, 'k') + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(tallyO, 0, { at: L(2, 'k') + 0.1, dur: 0.5, ease: ease.move });

  // 2 · k = 1: copy the closest label
  tl.tween(sb80, 0, { at: L(2, 'k') - 0.1, dur: 0.35, ease: ease.move });
  tl.tween(sbK, 1, { at: L(2, 'k') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(links, 1, { at: L(2, 'closest') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(fillU, 1, { at: L(2, 'copy') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(voteO, 1, { at: L(2, 'One neighbor') - 0.05, dur: 0.5, ease: ease.enter });

  // 3 · slide, flip, paint
  tl.tween(tour, 5, { at: L(3, 'Slide') - 0.05, dur: 5.3, ease: ease.move });
  tl.tween(trailO, 1, { at: L(3, 'Slide'), dur: 0.3, ease: ease.enter });
  tl.tween(paint, 1, { at: L(3, 'Paint') - 0.05, dur: 3.3, ease: ease.draw });
  tl.tween(trailO, 0, { at: L(3, 'Paint') + 2.6, dur: 0.8, ease: ease.move });
  tl.tween(mapLbl, 1, { at: L(3, 'map') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(mapLbl, 0, { at: L(4, 'decision') - 0.15, dur: 0.35, ease: ease.move });

  // 4 · the jagged boundary and its island
  tl.tween(bdDraw, 1, { at: L(4, 'decision') - 0.05, dur: 1.4, ease: ease.draw });
  tl.tween(bdLbl, 1, { at: L(4, 'decision') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(jag, 1, { at: L(4, 'jagged') - 0.05, dur: 1.1, ease: ease.linear });
  tl.tween(tour, 6, { at: L(4, 'noisy') - 0.05, dur: 1.8, ease: ease.move });
  const zoomK = 2.3;
  const isx = sx(POINTS[ISLAND].x);
  const isy = sy(POINTS[ISLAND].y);
  const CAM_ISLE: CameraState = { x: isx + 210 / zoomK, y: isy + 40 / zoomK, k: zoomK };
  tl.tween(bdLbl, 0, { at: L(4, 'carves') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(cam, CAM_ISLE, { at: L(4, 'carves') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(isleO, 1, { at: L(4, 'island') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(oneLbl, 1, { at: L(4, 'one vote') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 · seven voters outvote the island
  const t7 = L(5, 'seven') - 0.05;
  tl.set(kShow, 7, t7);
  tl.set(kVote, 7, t7);
  tl.tween(links, 7, { at: t7, dur: 0.9, ease: ease.linear });
  tl.tween(fillU, 0, { at: t7, dur: 0.3, ease: ease.move });
  tl.tween(oneLbl, 0, { at: t7, dur: 0.4, ease: ease.move });
  tl.tween(kf, 2, { at: t7 + 0.4, dur: 3.0, ease: ease.move });
  tl.tween(isleO, 0, { at: L(5, 'lone'), dur: 0.6, ease: ease.move });
  tl.tween(fillU, 1, { at: L(5, 'outvoted') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(majLbl, 1, { at: L(5, 'outvoted') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cam, CAMERA_HOME, { at: L(5, 'relaxes') - 0.3, dur: 1.4, ease: ease.move });

  // 6 · twenty five, then everyone
  const t25 = L(6, 'twenty') - 0.05;
  tl.tween(majLbl, 0, { at: t25 - 0.2, dur: 0.4, ease: ease.move });
  tl.set(kShow, 25, t25);
  tl.set(kVote, 25, t25);
  tl.tween(links, 25, { at: t25, dur: 0.9, ease: ease.linear });
  tl.tween(kf, 4, { at: t25 + 0.1, dur: 2.4, ease: ease.move });
  const tAll = L(6, 'ask') - 0.05;
  tl.set(kShow, 80, tAll);
  tl.set(kVote, 80, tAll);
  tl.tween(links, 80, { at: tAll, dur: 1.1, ease: ease.linear });
  tl.tween(kf, 6, { at: tAll + 0.3, dur: 2.2, ease: ease.move });
  tl.tween(allLbl, 1, { at: tAll, dur: 0.5, ease: ease.enter });
  tl.tween(allLbl2, 1, { at: L(6, 'same') - 0.05, dur: 0.5, ease: ease.enter });

  // 7 · leave one out
  const t7s = voice.at(7);
  for (const ch of [links, ringO, allLbl, allLbl2, voteO, sbK]) tl.tween(ch, 0, { at: t7s, dur: 0.5, ease: ease.move });
  tl.tween(fieldO, 0, { at: t7s, dur: 0.8, ease: ease.move });
  tl.tween(looO, 1, { at: L(7, 'Hide') - 0.3, dur: 0.3, ease: ease.enter });
  const tHide = L(7, 'Hide') - 0.05;
  tl.tween(loo, 3, { at: tHide, dur: 3.6, ease: ease.linear });
  tl.tween(loo, 4, { at: tHide + 3.6, dur: 0.8, ease: ease.linear });
  tl.tween(sbLoo, 1, { at: L(7, 'count') - 0.1, dur: 0.45, ease: ease.enter });
  const tRest = tHide + 4.6;
  const tNine = L(8, 'nine');
  tl.tween(loo, 80, { at: tRest, dur: ((tNine - 0.7 - tRest) * 76) / 75.5, ease: ease.linear });
  tl.tween(looLbl, 1, { at: L(7, 'leave') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(looLbl, 0, { at: tNine - 0.6, dur: 0.4, ease: ease.move });

  // 8 · the six bars
  tl.tween(bar1, 1, { at: tNine - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(sbLoo, 0, { at: tNine + 0.9, dur: 0.4, ease: ease.move });
  tl.tween(looO, 0, { at: tNine + 0.5, dur: 0.5, ease: ease.move });
  tl.tween(tagTw, 1, { at: L(8, 'too') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(missO, 0, { at: L(8, 'Thirty') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(bar6, 1, { at: L(8, 'eight') - 0.6, dur: 0.7, ease: ease.enter });
  tl.tween(tagBl, 1, { at: L(8, 'too#2') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(barMid, 1, { at: L(8, 'middle') - 0.05, dur: 1.1, ease: ease.linear });
  tl.tween(green, 1, { at: L(8, 'six') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(brace, 1, { at: L(8, 'sweet') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(chartO, 0, { at: voice.at(9), dur: 0.6, ease: ease.move });

  // 9 · near means similar, until it doesn't
  tl.set(tour, 7, voice.at(9));
  tl.set(fillU, 0, voice.at(9));
  tl.tween(ringO, 1, { at: L(9, 'Its') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(nearO, 1, { at: L(9, 'near') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(dimLbl, 1, { at: L(9, 'high') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(drift, 1, { at: L(9, 'near#2') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(tour, 8, { at: L(9, 'near#2') - 0.05, dur: 1.6, ease: ease.move });

  // 10 · measure it: one dimension, a hundred dimensions
  const t10 = voice.at(10);
  for (const ch of [dotsO, ringO, nearO, dimLbl, plotIn]) tl.tween(ch, 0, { at: t10, dur: 0.6, ease: ease.move });
  tl.tween(setO, 1, { at: t10, dur: 0.5, ease: ease.enter });
  tl.tween(setIn, 1, { at: L(10, 'hundred') - 0.1, dur: 1.2, ease: ease.enter });
  tl.tween(formO, 1, { at: L(10, 'gap') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(nfLine, 1, { at: L(10, 'nearest') - 0.05, dur: 0.5, ease: ease.draw });
  tl.tween(nfLine, 2, { at: L(10, 'farthest') - 0.05, dur: 0.5, ease: ease.draw });
  tl.tween(row1, 1, { at: L(10, 'one dimension') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(val1, 1, { at: L(10, 'two hundred') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(row2, 1, { at: L(10, 'hundred dimensions') - 0.25, dur: 1.2, ease: ease.move });
  tl.tween(val2, 1, { at: L(10, 'twenty nine') - 0.05, dur: 0.5, ease: ease.enter });

  // 11 · everyone the same distance away
  const t11 = voice.at(11);
  tl.tween(rowsO, 0, { at: t11 + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(formO, 0, { at: t11 + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(ann, 1, { at: t11 + 0.4, dur: 1.4, ease: ease.move });
  const tHop = L(11, 'closest#2') - 0.05;
  tl.tween(sketchO, 1, { at: tHop, dur: 0.4, ease: ease.enter });
  [0, 0.5, 1.0, 1.45].forEach((dt, h) => tl.tween(hop, h + 1, { at: tHop + dt, dur: 0.3, ease: ease.move }));
  const tSplit = L(11, 'Distance based') - 0.05;
  tl.tween(split, 1, { at: tSplit, dur: 1.3, ease: ease.move });
  tl.set(kf, 2, tSplit);
  tl.set(drift, 0, tSplit);
  tl.set(tour, 1, tSplit);
  tl.tween(pose, 1, { at: tSplit - 0.01, dur: 0.01, ease: ease.linear });
  for (const ch of [dotsO, plotIn, fieldO]) tl.tween(ch, 1, { at: tSplit, dur: 1.0, ease: ease.enter });
  tl.set(bdDraw, 1, tSplit);
  tl.tween(lowLbl, 1, { at: L(11, 'low') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(highLbl, 1, { at: L(11, 'dissolves') - 0.05, dur: 0.5, ease: ease.enter });

  // 12 · the dial
  const t12 = voice.at(12);
  for (const ch of [annO, lowLbl, highLbl, sketchO]) tl.tween(ch, 0, { at: t12, dur: 0.6, ease: ease.move });
  tl.tween(pose, 0, { at: t12 + 0.2, dur: 1.4, ease: ease.move });
  tl.set(kVote, 7, t12);
  tl.set(kShow, 7, t12);
  tl.tween(ringO, 1, { at: t12 + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(fillU, 1, { at: t12 + 1.1, dur: 0.5, ease: ease.move });
  tl.tween(badge, 1, { at: t12 + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(fin, 1, { at: L(12, 'one dial') - 0.05, dur: 1.2, ease: ease.linear });
  const tSmall = L(12, 'Small') - 0.05;
  tl.tween(dial, 0, { at: tSmall, dur: 0.9, ease: ease.move });
  tl.tween(kf, 0, { at: tSmall, dur: 1.0, ease: ease.move });
  tl.set(kShow, 1, tSmall);
  tl.set(kVote, 1, tSmall);
  tl.tween(tag1, 1, { at: tSmall, dur: 0.5, ease: ease.enter });
  const tLarge = L(12, 'large') - 0.05;
  tl.tween(dial, 5, { at: tLarge, dur: 1.0, ease: ease.move });
  tl.tween(kf, 5, { at: tLarge, dur: 1.1, ease: ease.move });
  tl.set(kShow, 39, tLarge);
  tl.set(kVote, 39, tLarge);
  tl.tween(tag2, 1, { at: tLarge, dur: 0.5, ease: ease.enter });
  const tVal = L(12, 'validation') - 0.05;
  tl.tween(dial, 1, { at: tVal, dur: 1.0, ease: ease.move });
  tl.tween(kf, 1, { at: tVal, dur: 1.1, ease: ease.move });
  tl.set(kShow, 3, tVal);
  tl.set(kVote, 3, tVal);
  tl.tween(tag3, 1, { at: tVal, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, plotIn, trainO, dotsIn, dotsO, sb80, ringO, tour, chk, chkO, tallyO, tallyRed, swell, sbK, kShow,
    kVote, links, fillU, voteO, trailO, paint, fieldO, kf, mapLbl, bdDraw, bdLbl, jag, isleO, oneLbl, majLbl, allLbl,
    allLbl2, loo, looO, sbLoo, looLbl, missO, bar1, bar6, barMid, green, brace, tagTw, tagBl, chartO, nearO, dimLbl,
    drift, setO, setIn, nfLine, formO, row1, row2, val1, val2, rowsO, ann, hop, sketchO, split, lowLbl, highLbl, annO,
    pose, fin, dial, tag1, tag2, tag3, badge,
  };
}
const scene = buildScene();

/** the vote of the k nearest at a data spot: counts and the winner (ties go amber, as in the map) */
function voteAt(x: number, y: number, k: number) {
  const o = order(x, y);
  let amber = 0;
  for (let m = 0; m < k; m++) amber += POINTS[o[m]].c;
  return { o, amber, blue: k - amber, win: (amber * 2 >= k ? 1 : 0) as 0 | 1 };
}

const kText = (k: number) => (k >= 80 ? 'k = all' : `k = ${k}`);

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(ch: ChannelRef<T>): T => s.get(ch);
  const c = g(scene.cam);
  const life = g(scene.life);
  const plotIn = g(scene.plotIn);
  const dotsIn = g(scene.dotsIn);
  const dotsO = g(scene.dotsO);
  const ringO = g(scene.ringO);
  const tour = g(scene.tour);
  const chk = g(scene.chk);
  const chkO = g(scene.chkO);
  const swell = g(scene.swell);
  const finOn = g(scene.fin) > 0;
  const dialK = KS[clamp(Math.round(g(scene.dial)), 0, KS.length - 1)];
  const kVote = finOn ? dialK : Math.round(g(scene.kVote));
  const kShow = finOn ? dialK : Math.round(g(scene.kShow));
  const links = g(scene.links);
  const fillU = g(scene.fillU);
  const paint = g(scene.paint);
  const fieldO = g(scene.fieldO);
  const kf = g(scene.kf);
  const bdDraw = g(scene.bdDraw);
  const jag = g(scene.jag);
  const isleO = g(scene.isleO);
  const loo = g(scene.loo);
  const looO = g(scene.looO);
  const missO = g(scene.missO);
  const nearO = g(scene.nearO);
  const drift = g(scene.drift);
  const split = g(scene.split);
  const pose = g(scene.pose);
  const zoomU = clamp01((c.k - 1) / (2.3 - 1));
  const rs = 1 / Math.pow(c.k, 0.6); // marks keep a steady size while the camera zooms

  // the question
  const [qx, qy] = tourAt(tour);
  const QX = sx(qx);
  const QY = sy(qy);
  const v = voteAt(qx, qy, Math.min(N, kVote));
  const answer = kVote === 1 ? POINTS[v.o[0]].c : v.win;
  // did the nearest just change? (a flash on the flip)
  const [px0, py0] = tourAt(tour - 0.06);
  const flip = kVote === 1 && tour > 1.05 && tour < 5 && order(px0, py0)[0] !== v.o[0] ? 1 : 0;

  // the field
  const field = fieldAt(kf);
  const fieldAlpha = fieldO * (paint > 0 ? 1 : 0) * plotIn;
  const paintR = paint * PAINT_R;

  // dots: positions, also when they drift out to one distance (a sketch of high dimensions)
  const [cx8, cy8] = tourAt(8);
  const ringCx = sx(cx8);
  const ringCy = sy(cy8);
  const near3 = order(W[7][0], W[7][1]).slice(0, 3);
  const nearR = Math.sqrt(d2(POINTS[near3[2]].x, POINTS[near3[2]].y, W[7][0], W[7][1])) * (PLOT.w / (DATA.x1 - DATA.x0)) + 14;
  const DR = 205;
  const dotPos = (i: number): [number, number] => {
    if (drift <= 0) return [PX[i], PY[i]];
    const a = Math.atan2(PY[i] - ringCy, PX[i] - ringCx);
    const tx = ringCx + Math.cos(a) * DR;
    const ty = ringCy + Math.sin(a) * DR;
    const u = smooth(drift);
    return [lerp(PX[i], tx, u), lerp(PY[i], ty, u)];
  };

  // leave-one-out state
  const looState = POINTS.map((_, i) => clamp(loo - LOO_RANK[i], 0, 1.0001));
  const missCount = POINTS.reduce((n, _, i) => n + (MISS1[i] && looState[i] >= 0.5 ? 1 : 0), 0);

  // plot pose for the split screen
  const poseS = lerp(1, 0.6, pose);
  const poseTx = lerp(0, 330 - (PLOT.x + PLOT.w / 2) * 0.6, pose);
  const poseTy = lerp(0, 300 - (PLOT.y + PLOT.h / 2) * 0.6, pose);

  // curse rows
  const setO = g(scene.setO);
  const setIn = g(scene.setIn);
  const row1 = g(scene.row1);
  const row2 = g(scene.row2);
  const rowsO = g(scene.rowsO);
  const ann = g(scene.ann);
  const hop = g(scene.hop);
  const annO = g(scene.annO);
  const annCx = lerp(640, 960, smooth(split));
  const annCy = lerp(310, 320, smooth(split));
  const annS = lerp(1, 0.78, smooth(split));
  const hopR = (i: number) => {
    const h0 = Math.floor(hop);
    const t = hop - h0;
    const n = (h: number) => (h <= 0 ? 0 : hopNoise(i, h));
    return 1 + 0.06 * lerp(n(h0), n(h0 + 1), smooth(t));
  };
  const annRad = D100.map((d, i) => (d / S100.mx) * ANN.r * hopR(i));
  let annNear = 0;
  annRad.forEach((r, i) => {
    if (r < annRad[annNear]) annNear = i;
  });

  // chart
  const bar1 = g(scene.bar1);
  const bar6 = g(scene.bar6);
  const barMid = g(scene.barMid);
  const fin = g(scene.fin);
  const chartO = g(scene.chartO);
  const green = g(scene.green);
  const brace = g(scene.brace);
  const dial = g(scene.dial);
  const finU = (i: number) => stag(fin, i, 6, 2);
  const barU = (i: number) =>
    Math.max(chartO * (i === 0 ? bar1 : i === 5 ? bar6 : stag(barMid, i - 1, 4, 1.5)), finU(i));
  const greenU = Math.max(green * chartO, g(scene.tag3));
  const braceU = brace * chartO;
  const chartVisible = KS.some((_, i) => barU(i) > 0.004);

  const sbLoo = g(scene.sbLoo);
  const lattice = (life * 640) % 32;

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <clipPath id={`${UID}-plot`}>
          <rect x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} rx={18} />
        </clipPath>
        <linearGradient id={`${UID}-side`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#05070d" stopOpacity="0" />
          <stop offset="0.18" stopColor="#05070d" stopOpacity="0.88" />
          <stop offset="1" stopColor="#05070d" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      <Camera {...c}>
        <g transform={`translate(${poseTx} ${poseTy}) scale(${poseS})`}>
          <Fade o={plotIn}>
            {/* the table the points lie on */}
            <rect x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} rx={18} fill="#0b1220" fillOpacity={0.55} />
            <g clipPath={`url(#${UID}-plot)`}>
              <g transform={`translate(${lattice - 32} ${lattice * 0.5 - 32})`}>
                <rect x={PLOT.x} y={PLOT.y} width={PLOT.w + 64} height={PLOT.h + 64} fill={`url(#${UID}-lattice)`} />
              </g>
            </g>
            {fieldAlpha > 0.004 && (
              <CanvasLayer
                state={s}
                x={PLOT.x}
                y={PLOT.y}
                width={PLOT.w}
                height={PLOT.h}
                draw={(ctx) =>
                  paintField(
                    ctx,
                    field.v,
                    COLS,
                    ROWS,
                    { x: 0, y: 0, w: PLOT.w, h: PLOT.h },
                    fieldAlpha * 0.92,
                    paint >= 1 ? undefined : (gx, gy) => clamp01((paintR - Math.hypot(gx - PAINT_C.gx, gy - PAINT_C.gy)) / 6),
                  )
                }
              />
            )}
            <rect x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} rx={18} fill="none" stroke="#9fb4cf" strokeOpacity={0.22} strokeWidth={1.5} />
          </Fade>

          {/* the boundary */}
          <g clipPath={`url(#${UID}-plot)`}>
            <Boundary d={field.d} draw={bdDraw} opacity={fieldAlpha} width={(3.2 + 3 * bump(jag)) * rs} />
          </g>

          {/* the trail of answers the sliding question leaves */}
          <Fade o={g(scene.trailO)}>
            {TRAIL.map((p, i) =>
              p.u <= tour ? <circle key={i} cx={p.x} cy={p.y} r={10 * rs} fill={ccol(p.c)} fillOpacity={0.4} /> : null,
            )}
          </Fade>

          {/* more data: the cloud swells */}
          {swell > 0.004 &&
            SWELL.map((p, i) => {
              const u = clamp01(swell * 1.6 - p.o * 0.6);
              return u > 0 ? <circle key={i} cx={p.x} cy={p.y} r={4.2 * u} fill={ccol(p.c)} fillOpacity={0.75} /> : null;
            })}

          {/* links from the question to its voters */}
          {ringO > 0.004 && links > 0.004 && (
            <g opacity={ringO}>
              {v.o.slice(0, Math.ceil(links)).map((j, m) => {
                const u = clamp01(links - m);
                const [jx, jy] = dotPos(j);
                return (
                  <line
                    key={j}
                    x1={QX}
                    y1={QY}
                    x2={lerp(QX, jx, u)}
                    y2={lerp(QY, jy, u)}
                    stroke={links > 30 ? '#ffffff' : ccol(POINTS[j].c)}
                    strokeOpacity={links > 30 ? 0.32 : 0.85}
                    strokeWidth={(links > 30 ? 1.2 : 2.6) * rs}
                  />
                );
              })}
            </g>
          )}

          {/* the first question checks every stored example */}
          {chk > 0 && chk < 1 && ringO > 0 &&
            POINTS.map((_, i) => {
              const u = chk * (N + 6) - CHECK_RANK[i];
              if (u <= 0 || u >= 6) return null;
              return <line key={i} x1={QX} y1={QY} x2={PX[i]} y2={PY[i]} stroke="#ffffff" strokeOpacity={0.7 * (1 - u / 6)} strokeWidth={1.6} />;
            })}

          {/* leave-one-out links */}
          {looO > 0.004 &&
            POINTS.map((p, i) => {
              const u = looState[i];
              if (u <= 0 || u >= 1) return null;
              const j = NN1[i];
              return (
                <g key={i} opacity={bump(u) * looO}>
                  <circle cx={PX[i]} cy={PY[i]} r={22} fill="#ffffff" fillOpacity={0.1} stroke="#ffffff" strokeWidth={2.5} />
                  <line x1={PX[i]} y1={PY[i]} x2={PX[j]} y2={PY[j]} stroke={MISS1[i] ? WRONG : '#ffffff'} strokeWidth={4} />
                </g>
              );
            })}

          {/* the eighty */}
          <Fade o={dotsO}>
            {POINTS.map((p, i) => {
              const u = stag(dotsIn, POP_RANK[i], N, 8);
              if (u <= 0) return null;
              const sc = u < 1 ? 1 + 0.35 * Math.sin(Math.PI * u) : 1;
              const [x, y] = dotPos(i);
              const lu = looState[i];
              const hollow = looO > 0 && lu > 0 && lu < 1 ? bump(lu) : 0;
              const checked = chk > 0 && chkO > 0 && CHECK_RANK[i] < chk * (N + 6) - 1;
              const miss = MISS1[i] && lu >= 0.5 && missO > 0;
              const inNear = nearO > 0 && drift < 0.5 && near3.includes(i);
              return (
                <g key={i}>
                  <Dot uid={UID} x={x} y={y} r={11 * rs * sc * (drift > 0 ? lerp(1, 0.8, drift) : 1)} cls={cls(p.c)} opacity={clamp01(u * 3)} hollow={hollow} />
                  {checked && <circle cx={x} cy={y} r={13} fill="none" stroke="#ffffff" strokeOpacity={0.55 * chkO} strokeWidth={1.5} />}
                  {miss && <circle cx={x} cy={y} r={15} fill="none" stroke={WRONG} strokeOpacity={missO} strokeWidth={3.2} />}
                  {inNear && <circle cx={x} cy={y} r={15} fill="none" stroke="#ffffff" strokeOpacity={nearO} strokeWidth={3} />}
                </g>
              );
            })}
          </Fade>

          {/* the island, ringed in trouble-red */}
          <Fade o={isleO}>
            <circle cx={isx_()} cy={isy_()} r={30 * rs} fill="none" stroke={WRONG} strokeWidth={3 * rs} strokeDasharray={`${7 * rs} ${5 * rs}`} />
          </Fade>

          {/* near = similar: a circle catching three neighbours */}
          {nearO > 0.004 && drift < 1 && (
            <circle
              cx={lerp(sx(W[7][0]), ringCx, smooth(drift))}
              cy={lerp(sy(W[7][1]), ringCy, smooth(drift))}
              r={lerp(nearR, DR, smooth(drift))}
              fill="#ffffff"
              fillOpacity={0.05 * nearO}
              stroke="#ffffff"
              strokeOpacity={0.6 * nearO}
              strokeWidth={2}
              strokeDasharray="8 6"
            />
          )}

          {/* the question */}
          {ringO > 0.004 && (
            <g>
              {flip > 0 && <circle cx={QX} cy={QY} r={34 * rs} fill={ccol(answer)} fillOpacity={0.35} />}
              <g transform={`translate(${QX} ${QY}) scale(${rs}) translate(${-QX} ${-QY})`}>
                <QRing x={QX} y={QY} fill={ccol(answer)} fillU={fillU * (kVote >= 80 ? 0.85 : 1)} opacity={ringO} />
              </g>
            </g>
          )}

          {/* the map's k, in the last frame */}
          <Fade o={g(scene.badge)}>
            <rect x={PLOT.x + 16} y={PLOT.y + 16} width={150} height={54} rx={14} fill="#05070d" fillOpacity={0.7} />
            <Label x={PLOT.x + 91} y={PLOT.y + 55} text={kText(kShow)} size={36} color={SCORE} weight={750} />
          </Fade>
        </g>

        {/* low dimensions: works */}
        <Fade o={g(scene.lowLbl)}>
          <Mark x={150} y={108} ok size={36} />
          <Label x={180} y={120} text="low dimensions" size={34} color={INK} anchor="start" />
        </Fade>
      </Camera>

      {/* sidebar shade while the camera is zoomed */}
      {zoomU > 0.01 && <rect x={720} y={0} width={560} height={720} fill={`url(#${UID}-side)`} opacity={zoomU} />}

      {/* the island's name, in screen space */}
      <Fade o={isleO}>
        <Label
          x={(isx_() - c.x) * c.k + 640 - 48}
          y={(isy_() - c.y) * c.k + 360 + 60}
          text="one noisy point"
          size={30}
          color={WRONG}
          anchor="end"
        />
      </Fade>

      {/* ── the right column ─────────────────────────────────────────── */}
      <Fade o={g(scene.trainO)}>
        <Label x={COLX + 10} y={300} text="training:" size={36} color={DIM} anchor="start" />
        <Label x={COLX + 10} y={372} text="nothing" size={64} color={INK} anchor="start" weight={750} />
      </Fade>
      <Scoreboard label="labeled points" value="80" opacity={g(scene.sb80)} />
      <Scoreboard label="how many neighbors vote" value={kText(kShow)} opacity={g(scene.sbK)} />
      <Scoreboard label="mistakes out of 80, k = 1" value={`${missCount}`} opacity={sbLoo} color={missCount > 0 ? WRONG : SCORE} />
      <Note x={PLOT.x + 4} y={PLOT.y + PLOT.h + 32} text="our own example data" opacity={clamp01(dotsIn * 4) * dotsO * plotIn * (1 - zoomU) * (1 - pose) * (1 - smooth(drift))} />

      {/* 1 question = 80 checks */}
      <Fade o={g(scene.tallyO)}>
        <Label x={COLX + 10} y={360} text="1 question" size={38} color={INK} anchor="start" />
        <Label x={COLX + 10} y={418} text="= 80 checks" size={38} color={g(scene.tallyRed) > 0.5 ? WRONG : SCORE} anchor="start" weight={750} />
        <Label x={COLX + 10} y={476} text="more data = slower" size={30} color={WRONG} anchor="start" opacity={g(scene.tallyRed)} />
      </Fade>

      {/* the vote */}
      <Fade o={g(scene.voteO)}>
        <Label x={VOTE.x} y={VOTE.y - 14} text="the vote" size={26} color={DIM} anchor="start" />
        {(() => {
          const k = Math.min(N, kVote);
          const gap = k <= 25 ? 3 : 1;
          const w = (VOTE.w - gap * (k - 1)) / k;
          return Array.from({ length: k }, (_, m) => {
            const isBlue = m < v.blue;
            return <rect key={m} x={VOTE.x + m * (w + gap)} y={VOTE.y} width={Math.max(0.8, w)} height={VOTE.h} rx={Math.min(6, w / 2)} fill={isBlue ? BLUE : AMBER} />;
          });
        })()}
      </Fade>

      {/* what the map is */}
      <Fade o={g(scene.mapLbl)}>
        <Label x={COLX + 10} y={380} text="map =" size={34} color={DIM} anchor="start" />
        <Label x={COLX + 10} y={428} text="the answer at every spot" size={32} color={INK} anchor="start" />
      </Fade>
      <Fade o={g(scene.bdLbl)}>
        <Label x={COLX + 10} y={380} text="boundary =" size={34} color={INK} anchor="start" weight={700} />
        <Label x={COLX + 10} y={428} text="where the answer flips" size={32} color={SOFT} anchor="start" />
      </Fade>
      <Fade o={g(scene.oneLbl)}>
        <Label x={COLX + 10} y={400} text="k = 1:" size={36} color={SCORE} anchor="start" weight={700} />
        <Label x={COLX + 10} y={450} text="one vote wins" size={34} color={INK} anchor="start" />
      </Fade>
      <Fade o={g(scene.majLbl)}>
        <Label x={COLX + 10} y={400} text="majority of 7" size={36} color={INK} anchor="start" weight={700} />
        <Label x={COLX + 10} y={450} text="wins" size={36} color={INK} anchor="start" weight={700} />
      </Fade>
      <Fade o={g(scene.allLbl)}>
        <Label x={COLX + 10} y={390} text="k = everyone:" size={34} color={SCORE} anchor="start" weight={700} />
        <Label x={COLX + 10} y={440} text="one answer everywhere" size={32} color={INK} anchor="start" opacity={g(scene.allLbl2)} />
      </Fade>

      {/* leave one out */}
      <Fade o={g(scene.looLbl)}>
        <Label x={COLX + 10} y={340} text="leave one out =" size={34} color={INK} anchor="start" weight={700} />
        <Label x={COLX + 10} y={390} text="hide a point, guess it," size={30} color={SOFT} anchor="start" />
        <Label x={COLX + 10} y={432} text="check" size={30} color={SOFT} anchor="start" />
      </Fade>

      {/* the six leave-one-out bars, the dial of k */}
      {chartVisible && (
        <g>
          <line x1={CHART.x0 - 36} x2={barX(5) + 36} y1={CHART.base} y2={CHART.base} stroke="#9fb4cf" strokeOpacity={0.45 * Math.max(barU(0), finU(0))} strokeWidth={2} />
          {KS.map((k, i) => {
            const u = barU(i);
            if (u <= 0.004) return null;
            const h = LOO_ERR[i] * CHART.per * smooth(u);
            const x = barX(i);
            const sweet = SWEET[i] && greenU > 0;
            const edge = i === 0 || i === 5;
            const warn = i === 0 ? Math.max(g(scene.tagTw) * chartO, g(scene.tag1)) : Math.max(g(scene.tagBl) * chartO, g(scene.tag2));
            const col = sweet ? (greenU >= 1 ? RIGHT : lerpHex(SCORE, RIGHT, greenU)) : edge ? lerpHex(SCORE, WRONG, warn) : SCORE;
            const active = fin > 0 && Math.abs(dial - i) < 0.5;
            return (
              <g key={k} opacity={clamp01(u * 2)}>
                <rect x={x - CHART.bw / 2} y={CHART.base - h} width={CHART.bw} height={h} rx={8} fill={col} fillOpacity={0.88} />
                <rect x={x - CHART.bw / 2} y={CHART.base - h} width={CHART.bw} height={Math.min(h, 10)} rx={5} fill="#ffffff" fillOpacity={0.25} />
                {active && <rect x={x - CHART.bw / 2 - 6} y={CHART.base - h - 6} width={CHART.bw + 12} height={h + 12} rx={12} fill="none" stroke="#ffffff" strokeWidth={3.5} />}
                <Label x={x} y={CHART.base - h - 14} text={`${LOO_ERR[i]}`} size={34} color={INK} weight={750} opacity={clamp01(u * 3 - 2)} />
                <Label x={x} y={CHART.base + 34} text={`${k}`} size={28} color={active ? INK : DIM} weight={active ? 800 : 600} />
              </g>
            );
          })}
          <Label x={CHART.x0 - 40} y={CHART.base + 34} text="k" size={28} color={DIM} anchor="end" italic opacity={fin > 0 ? 0 : 1} />
          {/* sweet spot brace over bars 2–5 */}
          {braceU > 0.004 && (
            <g opacity={braceU}>
              <path
                d={`M${barX(1) - 26} 238 q0 -12 12 -12 L${(barX(1) + barX(4)) / 2 - 10} 226 q10 0 10 -10 q0 10 10 10 L${barX(4) + 14} 226 q12 0 12 12`}
                fill="none"
                stroke={RIGHT}
                strokeWidth={3.5}
                pathLength={1}
                strokeDasharray={`${braceU} 1`}
              />
              <Label x={(barX(1) + barX(4)) / 2} y={200} text="the sweet spot" size={30} color={RIGHT} weight={700} />
            </g>
          )}
        </g>
      )}
      <Label x={CHART.x0 - 26} y={150} text="too twitchy" size={30} color={WRONG} anchor="start" opacity={g(scene.tagTw) * chartO} />
      <Label x={1225} y={150} text="too blurry" size={30} color={WRONG} anchor="end" opacity={g(scene.tagBl) * chartO} />
      <Label x={CHART.x0 - 26} y={108} text="small k memorizes noise" size={30} color={WRONG} anchor="start" opacity={g(scene.tag1)} />
      <Label x={1225} y={150} text="large k blurs the signal" size={30} color={WRONG} anchor="end" opacity={g(scene.tag2)} />
      <Label x={(barX(1) + barX(4)) / 2} y={206} text="validation picks k" size={30} color={RIGHT} weight={700} opacity={g(scene.tag3)} />

      {/* near = similar, and what a dimension is */}
      <Fade o={nearO}>
        <Label x={COLX + 10} y={300} text={drift > 0.3 ? 'near = similar?' : 'near = similar'} size={40} color={INK} anchor="start" weight={700} />
      </Fade>
      <Fade o={g(scene.dimLbl)}>
        <Label x={COLX + 10} y={380} text="dimension =" size={32} color={SCORE} anchor="start" weight={700} />
        <Label x={COLX + 10} y={424} text="one measurement per point" size={28} color={SOFT} anchor="start" />
      </Fade>
      <Note x={COLX + 10} y={470} text="a sketch, not data" opacity={smooth(drift) * nearO} />

      {/* ── the measurement: 100 random points ───────────────────────── */}
      {setO * rowsO > 0.004 && (
        <g opacity={setO * rowsO}>
          {(() => {
            const out: ReactElement[] = [];
            const rowY = (r: number) => (r === 1 ? ROW.y1 : ROW.y2);
            // the query rings
            const q1x = lerp(SETUP.cx, ROW.x0, smooth(row1));
            const q1y = lerp(SETUP.cy, ROW.y1, smooth(row1));
            // axis lines
            if (row1 > 0) out.push(<line key="a1" x1={ROW.x0} x2={ROW.x1} y1={ROW.y1} y2={ROW.y1} stroke="#9fb4cf" strokeOpacity={0.35 * row1} strokeWidth={2} />);
            if (row2 > 0) out.push(<line key="a2" x1={ROW.x0} x2={ROW.x1} y1={ROW.y2} y2={ROW.y2} stroke="#9fb4cf" strokeOpacity={0.35 * row2} strokeWidth={2} />);
            // setup box
            const half = SETUP.side / 2;
            if (row1 < 1)
              out.push(
                <rect key="box" x={SETUP.cx - half} y={SETUP.cy - half} width={SETUP.side} height={SETUP.side} rx={10} fill="none" stroke="#9fb4cf" strokeOpacity={0.3 * setIn * (1 - row1)} strokeWidth={1.5} />,
              );
            // near/far lines in the setup
            const nf = g(scene.nfLine);
            const p2 = (i: number): [number, number] => [SETUP.cx + (SET2[i][0] - 0.5) * SETUP.side, SETUP.cy - (SET2[i][1] - 0.5) * SETUP.side];
            if (nf > 0 && row1 < 1) {
              const [nx, ny] = p2(S2.near);
              const [fx, fy] = p2(S2.far);
              const un = clamp01(nf);
              const uf = clamp01(nf - 1);
              out.push(<line key="nl" x1={SETUP.cx} y1={SETUP.cy} x2={lerp(SETUP.cx, nx, un)} y2={lerp(SETUP.cy, ny, un)} stroke={RIGHT} strokeWidth={3} opacity={1 - row1} />);
              if (uf > 0) out.push(<line key="fl" x1={SETUP.cx} y1={SETUP.cy} x2={lerp(SETUP.cx, fx, uf)} y2={lerp(SETUP.cy, fy, uf)} stroke={WRONG} strokeWidth={3} opacity={1 - row1} />);
            }
            // dots: setup → row 1, and a copy → row 2
            for (let i = 0; i < 100; i++) {
              const u = stag(setIn, i, 100, 12);
              if (u <= 0) continue;
              const [ax, ay] = p2(i);
              const r1x = ROW.x0 + (D1[i] / S1.mx) * (ROW.x1 - ROW.x0);
              const r1y = ROW.y1 + jit(i);
              const t1 = smooth(clamp01(row1 * 1.3 - (i / 100) * 0.3));
              const x = lerp(ax, r1x, t1);
              const y = lerp(ay, r1y, t1);
              const lit = i === S1.near || i === S1.far ? (i === S1.near ? RIGHT : WRONG) : null;
              out.push(<circle key={`d${i}`} cx={x} cy={y} r={6.5 * Math.min(1, u * 1.5)} fill={lit && row1 > 0.5 ? lit : GREY} fillOpacity={0.9} />);
              if (row2 > 0 && ann <= 0) {
                const r2x = ROW.x0 + (D100[i] / S100.mx) * (ROW.x1 - ROW.x0);
                const r2y = ROW.y2 + jit(i + 31);
                const t2 = smooth(clamp01(row2 * 1.3 - (i / 100) * 0.3));
                const lit2 = i === S100.near ? RIGHT : i === S100.far ? WRONG : null;
                out.push(<circle key={`e${i}`} cx={lerp(r1x, r2x, t2)} cy={lerp(r1y, r2y, t2)} r={6.5} fill={lit2 && row2 > 0.6 ? lit2 : GREY} fillOpacity={0.9 * clamp01(t2 * 4)} />);
              }
            }
            out.push(
              <g key="q1" transform={`translate(${q1x} ${q1y}) scale(0.8) translate(${-q1x} ${-q1y})`}>
                <QRing x={q1x} y={q1y} opacity={setIn > 0 ? 1 : 0} mark="" />
              </g>,
            );
            if (row2 > 0 && ann <= 0)
              out.push(
                <g key="q2" transform={`translate(${ROW.x0} ${ROW.y2}) scale(0.8) translate(${-ROW.x0} ${-ROW.y2})`}>
                  <QRing x={ROW.x0} y={ROW.y2} opacity={clamp01(row2 * 3)} mark="" />
                </g>,
              );
            // gaps: nearest to farthest
            const gapBar = (r: number, S: typeof S1, u: number) => {
              const x0 = ROW.x0 + (S.mn / S.mx) * (ROW.x1 - ROW.x0);
              const y = rowY(r) - 30;
              return (
                <g key={`gap${r}`} opacity={u}>
                  <path d={`M${x0} ${y + 8} L${x0} ${y} L${ROW.x1} ${y} L${ROW.x1} ${y + 8}`} fill="none" stroke={SCORE} strokeWidth={3} />
                </g>
              );
            };
            const v1 = g(scene.val1);
            const v2 = g(scene.val2);
            if (v1 > 0) out.push(gapBar(1, S1, v1));
            if (v2 > 0 && ann <= 0) out.push(gapBar(2, S100, v2));
            return out;
          })()}
          <Note x={SETUP.cx - SETUP.side / 2} y={SETUP.cy + SETUP.side / 2 + 32} text="our own random draw" opacity={setIn * (1 - g(scene.row1))} />
          <Note x={ROW.x0 - 30} y={ROW.y2 + 64} text="our own random draw" opacity={g(scene.row1)} />
          <Label x={NEAR_TAG[0]} y={NEAR_TAG[1]} text="nearest" size={28} color={RIGHT} anchor={NEAR_TAG[2]} opacity={clamp01(g(scene.nfLine)) * (1 - g(scene.row1))} />
          <Label x={FAR_TAG[0]} y={FAR_TAG[1]} text="farthest" size={28} color={WRONG} anchor={FAR_TAG[2]} opacity={clamp01(g(scene.nfLine) - 1) * (1 - g(scene.row1))} />
          <Label x={ROW.x0 - 30} y={ROW.y1 - 52} text="1 dimension" size={32} color={INK} anchor="start" opacity={g(scene.row1)} />
          <Label x={ROW.x0 - 30} y={ROW.y2 - 52} text="100 dimensions" size={32} color={INK} anchor="start" opacity={g(scene.row2) * (ann > 0 ? 0 : 1)} />
          <Label x={1225} y={ROW.y1 + 24} text={S1.c.toFixed(1)} size={72} color={SCORE} anchor="end" weight={750} opacity={g(scene.val1)} />
          <Label x={1225} y={ROW.y2 + 24} text={S100.c.toFixed(2)} size={72} color={SCORE} anchor="end" weight={750} opacity={g(scene.val2) * (ann > 0 ? 0 : 1)} />
        </g>
      )}
      <Label x={1225} y={130} text="(farthest − nearest) ÷ nearest" size={32} color={SOFT} anchor="end" opacity={g(scene.formO)} />

      {/* everyone about the same distance away */}
      {ann > 0.004 && annO > 0.004 && (
        <g opacity={annO}>
          {D100.map((_, i) => {
            const r1x = ROW.x0 + (D100[i] / S100.mx) * (ROW.x1 - ROW.x0);
            const r1y = ROW.y2 + jit(i + 31);
            const a = i * GOLD;
            const tx = annCx + Math.cos(a) * annRad[i] * annS;
            const ty = annCy + Math.sin(a) * annRad[i] * annS;
            const u = smooth(clamp01(ann * 1.25 - (i / 100) * 0.25));
            const lit = i === annNear;
            return (
              <g key={i}>
                <circle cx={lerp(r1x, tx, u)} cy={lerp(r1y, ty, u)} r={lit ? 8 : 6.5} fill={lit && u > 0.9 ? RIGHT : GREY} fillOpacity={0.92} />
                {lit && u > 0.9 && <circle cx={tx} cy={ty} r={14} fill="none" stroke="#ffffff" strokeWidth={2.5} />}
              </g>
            );
          })}
          {ann > 0.6 &&
            D100.map((_, i) => {
              const a = i * GOLD;
              return (
                <line
                  key={`s${i}`}
                  x1={annCx}
                  y1={annCy}
                  x2={annCx + Math.cos(a) * (annRad[i] - 8) * annS}
                  y2={annCy + Math.sin(a) * (annRad[i] - 8) * annS}
                  stroke="#9fb4cf"
                  strokeOpacity={0.16 * clamp01((ann - 0.6) / 0.4)}
                  strokeWidth={1.2}
                />
              );
            })}
          <g transform={`translate(${annCx} ${annCy}) scale(${annS}) translate(${-annCx} ${-annCy})`}>
            <QRing x={lerp(ROW.x0, annCx, smooth(ann))} y={lerp(ROW.y2, annCy, smooth(ann))} mark="?" />
          </g>
          <Label x={annCx - ANN.r - 40} y={annCy - ANN.r + 10} text="100 dimensions" size={32} color={INK} anchor="end" opacity={clamp01((ann - 0.5) * 2) * (1 - split)} />
          <Label x={annCx} y={annCy + ANN.r * annS + 52} text="nearest by accident" size={28} color={RIGHT} opacity={g(scene.sketchO) * (1 - split)} />
          <Note x={annCx} y={annCy + ANN.r * annS + 88} anchor="middle" text="a sketch, not data" opacity={g(scene.sketchO) * (1 - split)} />
          <Fade o={g(scene.highLbl)}>
            <Mark x={annCx - 150} y={108} ok={false} size={34} />
            <Label x={annCx - 122} y={120} text="high dimensions" size={34} color={INK} anchor="start" />
          </Fade>
        </g>
      )}
    </g>
  );
}

function isx_() {
  return PX[ISLAND];
}
function isy_() {
  return PY[ISLAND];
}
function lerpHex(a: string, b: string, u: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (sh: number) => Math.round(lerp((pa >> sh) & 255, (pb >> sh) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((q) => q.toString(16).padStart(2, '0')).join('')}`;
}

export const vizScene = () => scene;

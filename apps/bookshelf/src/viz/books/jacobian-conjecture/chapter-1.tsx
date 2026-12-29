// Jacobian Conjecture, chapter 1: one sheet of flat space warps, is measured patch by patch, unwinds, and lifts into
// the glass box of complex three-space.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  C,
  Check,
  DetBadge,
  FONT,
  GlassBox,
  Label,
  Strike,
  TEXT,
  YearBar,
  clamp01,
  lerp,
  pathOf,
  project,
  seg,
  smooth,
} from './cast';
import type { View } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------------------------------------------
// The grid: normalised coordinates (x, y) ∈ [−1, 1]², drawn at G with half-size H. Each warp is a real planar
// polynomial map; the drawn grid is base + Σ weightₖ · (Mₖ(p) − p).
// ---------------------------------------------------------------------------------------------------------------

const G = { x: 400, y: 300, h: 200 };
const N = 9; // grid lines each way: spacing 0.25
const SAMPLES = 28;

type Map2 = (x: number, y: number) => [number, number];
// Line 1: a general polynomial map, det = (1 + 2ax)(1 + 2ay), which is 2 at the patch centre (0.625, 0.625).
const A1 = (Math.SQRT2 - 1) / 1.25;
const MA: Map2 = (x, y) => [x + A1 * (x * x - 1 / 3) + 0.3 * (y * y - 1 / 3), y + A1 * (y * y - 1 / 3)];
const detMA = (x: number, y: number) => (1 + 2 * A1 * x) * (1 + 2 * A1 * y);
// Line 2: a constant-determinant swirl, two shears composed (det = 1 everywhere).
const MS: Map2 = (x, y) => {
  const x1 = x + 0.34 * (y * y - 1 / 3);
  return [x1, y + 0.3 * (x1 * x1 - 1 / 3)];
};
// Line 4: the planar shear (x, y) → (x + y², y), recentred.
const MH: Map2 = (x, y) => [x + y * y - 0.5, y];
// Other constant-Jacobian planar examples that unwind the same way.
const E1: Map2 = (x, y) => [x, y + 0.42 * x * x * x];
const E2: Map2 = (x, y) => {
  const y1 = y + 0.32 * (x * x - 1 / 3);
  return [x + 0.28 * (y1 * y1 - 1 / 3), y1];
};
const E3: Map2 = (x, y) => [x + 0.38 * y * y * y, y - 0.2 * (x * x - 1 / 3)];
// Line 5: x plus cubic terms.
const MK: Map2 = (x, y) => [x + 0.45 * y * y * y, y];
const MAPS = [MA, MS, MH, E1, E2, E3, MK];

// The patch: one grid cell, centred at (0.625, 0.625) for line 1, then sliding.
const CELL = 0.25;
const PATCH_PATH: [number, number][] = [
  [0.625, 0.625],
  [-0.2, 0.62],
  [-0.62, 0.1],
  [-0.4, -0.6],
  [0.4, -0.55],
  [0.62, 0.15],
];
function patchAt(p: number): [number, number] {
  const f = clamp01(p) * (PATCH_PATH.length - 1);
  const k = Math.min(Math.floor(f), PATCH_PATH.length - 2);
  const u = smooth(f - k);
  return [lerp(PATCH_PATH[k][0], PATCH_PATH[k + 1][0], u), lerp(PATCH_PATH[k][1], PATCH_PATH[k + 1][1], u)];
}

// Checks on the grid for "the local test passes everywhere".
const CHECKS: [number, number][] = [];
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) CHECKS.push([-0.75 + i * 0.5, 0.75 - j * 0.5]);

// Spots for the little local inverse arrows.
const INV_SPOTS: [number, number][] = [
  [-0.6, 0.55],
  [0.45, 0.6],
  [-0.1, -0.05],
  [-0.55, -0.6],
  [0.6, -0.5],
];

// The glass box the grid lifts into.
const BOX_C = { x: 430, y: 352 };

// Smale's list: 18 slots.
const LADDER = { x: 780, y0: 92, gap: 23.5 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const gridIn = tl.channel('gridIn', 0);
  const w = MAPS.map((_, i) => tl.channel(`w${i}`, 0));
  const unwind = tl.channel('unwind', 0); // the shear sliding back row by row
  const years = tl.channel('years', 0);
  const yearsOn = tl.channel('yearsOn', 0);
  const big87 = tl.channel('big87', 0);
  const complexLbl = tl.channel('complexLbl', 0);
  const undo = tl.channel('undo', 0);
  const patch = tl.channel('patch', 0);
  const patchPos = tl.channel('patchPos', 0);
  const zoom = tl.channel('zoom', 0);
  const ratio = tl.channel('ratio', 0);
  const same = tl.channel('same', 0);
  const fold = tl.channel('fold', 0);
  const foldX = tl.channel('foldX', 0);
  const sweep = tl.channel('sweep', -1);
  const inv = tl.channel('inv', 0);
  const marker = tl.channel('marker', 0);
  const keller = tl.channel('keller', 0);
  const checks = tl.channel('checks', 0);
  const ask = tl.channel('ask', 0);
  const shearLbl = tl.channel('shearLbl', 0);
  const invLbl = tl.channel('invLbl', 0);
  const allLbl = tl.channel('allLbl', 0);
  const hundred = tl.channel('hundred', 0);
  const axis = tl.channel('axis', 0);
  const dmax = tl.channel('dmax', 3);
  const band2 = tl.channel('band2', 0);
  const cubicLbl = tl.channel('cubicLbl', 0);
  const band100 = tl.channel('band100', 0);
  const real = tl.channel('real', 0);
  const crack = tl.channel('crack', 0);
  const stamp94 = tl.channel('stamp94', 0);
  const openLbl = tl.channel('openLbl', 0);
  const ladder = tl.channel('ladder', 0);
  const slot16 = tl.channel('slot16', 0);
  const slot1 = tl.channel('slot1', 0);
  const caseC = tl.channel('caseC', 0);
  const lift = tl.channel('lift', 0);
  const box = tl.channel('box', 0);
  const formulas = tl.channel('formulas', 0);
  const strip = tl.channel('strip', 0);
  const cal = tl.channel('cal', 0);
  const clock = tl.channel('clock', 0);
  const badge = tl.channel('badge', 0);
  const stones = tl.channel('stones', 0);
  const stoneLit = tl.channel('stoneLit', 0);
  const stoneLast = tl.channel('stoneLast', 0);

  // ---- line 0: eighty-seven years; the map warps; can you undo it?
  tl.tween(gridIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(yearsOn, 1, { at: voice.on(0, 'eighty-seven') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(years, 1, { at: voice.on(0, 'eighty-seven'), dur: 1.3, ease: ease.move });
  tl.tween(big87, 1, { at: voice.on(0, 'eighty-seven'), dur: 1.3, ease: ease.move });
  tl.tween(w[0], 1, { at: voice.on(0, 'polynomial'), dur: 1.3, ease: ease.move });
  tl.tween(complexLbl, 1, { at: voice.on(0, 'complex'), dur: 0.5, ease: ease.enter });
  tl.tween(undo, 1, { at: voice.on(0, 'undo'), dur: 0.6, ease: ease.draw });
  tl.tween(undo, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });

  // ---- line 1: warps again; the patch and its stretched copy; ×2
  tl.tween(w[0], 0.25, { at: voice.on(1, 'polynomial'), dur: 0.6, ease: ease.move });
  tl.tween(w[0], 1, { at: voice.on(1, 'warps'), dur: 1.0, ease: ease.move });
  tl.tween(complexLbl, 0, { at: voice.at(1), dur: 0.5 });
  tl.tween(patch, 1, { at: voice.on(1, 'every point') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(zoom, 1, { at: voice.on(1, 'Jacobian'), dur: 0.8, ease: ease.move });
  tl.tween(ratio, 1, { at: voice.on(1, 'exchange'), dur: 0.5, ease: ease.pop });

  // ---- line 2: constant, never zero, nothing folds, invertible
  tl.tween(big87, 0, { at: voice.at(2), dur: 0.5 });
  tl.tween(ratio, 0, { at: voice.on(2, 'constant') - 0.3, dur: 0.3 });
  tl.tween(w[0], 0, { at: voice.on(2, 'constant'), dur: 1.2, ease: ease.move });
  tl.tween(w[1], 1, { at: voice.on(2, 'constant'), dur: 1.2, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(2, 'constant'), dur: 0.5, ease: ease.enter });
  tl.tween(patchPos, 1, { at: voice.on(2, 'constant') + 0.2, dur: 6.4, ease: ease.linear });
  tl.tween(fold, 1, { at: voice.on(2, 'never'), dur: 0.5, ease: ease.move });
  tl.tween(foldX, 1, { at: voice.on(2, 'zero') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(fold, 0, { at: voice.on(2, 'Then'), dur: 0.6, ease: ease.pop });
  tl.tween(foldX, 0, { at: voice.after(2, 'anywhere'), dur: 0.4 });
  tl.tween(sweep, 1, { at: voice.on(2, 'nothing'), dur: 1.6, ease: ease.linear });
  tl.tween(inv, 1, { at: voice.on(2, 'perfectly'), dur: 0.7, ease: ease.enter });

  // ---- line 3: Keller 1939; the local test passes everywhere; one input for every output?
  tl.tween(zoom, 0, { at: voice.at(3), dur: 0.5 });
  tl.tween(same, 0, { at: voice.at(3), dur: 0.5 });
  tl.tween(patch, 0, { at: voice.at(3), dur: 0.5 });
  tl.tween(inv, 0, { at: voice.at(3), dur: 0.5 });
  tl.tween(marker, 1, { at: voice.on(3, '1939') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(keller, 1, { at: voice.on(3, '1939') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(checks, 1, { at: voice.on(3, 'local'), dur: 1.6, ease: ease.linear });
  tl.tween(ask, 1, { at: voice.on(3, 'one input'), dur: 0.6, ease: ease.pop });

  // ---- line 4: the planar shear, slid back; every planar map to degree 100 unwinds
  tl.tween(checks, 0, { at: voice.at(4), dur: 0.4 });
  tl.tween(ask, 0, { at: voice.at(4), dur: 0.4 });
  tl.tween(keller, 0, { at: voice.at(4), dur: 0.4 });
  tl.tween(yearsOn, 0, { at: voice.at(4), dur: 0.4 });
  tl.tween(w[1], 0, { at: voice.on(4, 'planar'), dur: 1.0, ease: ease.move });
  tl.tween(w[2], 1, { at: voice.on(4, 'planar'), dur: 1.0, ease: ease.move });
  tl.tween(shearLbl, 1, { at: voice.on(4, 'planar'), dur: 0.5, ease: ease.enter });
  tl.tween(unwind, 1, { at: voice.on(4, 'Slide'), dur: 1.9, ease: ease.linear });
  tl.tween(invLbl, 1, { at: voice.on(4, 'Slide'), dur: 0.5, ease: ease.enter });
  tl.tween(shearLbl, 0, { at: voice.on(4, 'Every') - 0.3, dur: 0.3 });
  tl.tween(invLbl, 0, { at: voice.on(4, 'Every') - 0.3, dur: 0.3 });
  const ex = [voice.on(4, 'Every'), voice.on(4, 'with'), voice.on(4, 'degree')];
  [3, 4, 5].forEach((k, i) => {
    tl.tween(w[k], 1, { at: ex[i], dur: 0.8, ease: ease.move });
    tl.tween(w[k], 0, { at: ex[i] + 0.9, dur: 0.8, ease: ease.move });
  });
  tl.tween(allLbl, 1, { at: voice.on(4, 'Every'), dur: 0.5, ease: ease.enter });
  tl.tween(hundred, 1, { at: voice.on(4, 'degree') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(hundred, 0, { at: voice.at(5), dur: 0.4 });

  // ---- line 5: partial credit; degree two; special cubic maps
  tl.tween(allLbl, 0, { at: voice.at(5), dur: 0.4 });
  tl.tween(axis, 1, { at: voice.at(5), dur: 0.9, ease: ease.draw });
  tl.tween(band2, 1, { at: voice.on(5, 'Degree'), dur: 0.8, ease: ease.move });
  tl.tween(w[6], 1, { at: voice.on(5, 'squeezed'), dur: 1.3, ease: ease.move });
  tl.tween(cubicLbl, 1, { at: voice.on(5, 'special') - 0.1, dur: 0.5, ease: ease.enter });

  // ---- line 6: the plane to degree 100; the real cousin fell in 1994; the complex question would not move
  tl.tween(cubicLbl, 0, { at: voice.at(6), dur: 0.4 });
  tl.tween(w[6], 0, { at: voice.at(6), dur: 1.0, ease: ease.move });
  tl.tween(dmax, 100, { at: voice.on(6, 'checked'), dur: 1.3, ease: ease.move });
  tl.tween(band100, 1, { at: voice.on(6, 'checked') + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(real, 1, { at: voice.on(6, 'real'), dur: 0.6, ease: ease.enter });
  tl.tween(crack, 1, { at: voice.on(6, 'fell'), dur: 0.8, ease: ease.move });
  tl.tween(stamp94, 1, { at: voice.on(6, 'nineties'), dur: 0.5, ease: ease.pop });
  tl.tween(openLbl, 1, { at: voice.on(6, 'complex'), dur: 0.5, ease: ease.enter });

  // ---- line 7: Smale's list; 16; Riemann 1; nobody had found a counterexample
  for (const ch of [axis, band2, band100, real, stamp94]) tl.tween(ch, 0, { at: voice.at(7), dur: 0.5 });
  tl.tween(openLbl, 0, { at: voice.at(7), dur: 0.5 });
  tl.tween(ladder, 1, { at: voice.on(7, 'list'), dur: 1.0, ease: ease.move });
  tl.tween(slot16, 1, { at: voice.on(7, 'number') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(slot1, 1, { at: voice.on(7, 'Riemann'), dur: 0.6, ease: ease.pop });
  tl.tween(caseC, 1, { at: voice.on(7, 'Nobody'), dur: 1.0, ease: ease.move });

  // ---- line 8: a three-line map of complex three-space, hours after the final
  tl.tween(ladder, 0, { at: voice.at(8), dur: 0.5 });
  tl.tween(slot1, 0, { at: voice.at(8), dur: 0.5 });
  tl.tween(slot16, 0, { at: voice.at(8), dur: 0.5 });
  tl.tween(caseC, 0, { at: voice.at(8), dur: 0.6 });
  tl.tween(cal, 1, { at: voice.on(8, 'World') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(clock, 1, { at: voice.on(8, 'World'), dur: 1.6, ease: ease.move });
  tl.tween(formulas, 1, { at: voice.on(8, 'three-line'), dur: 0.9, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(8, 'complex'), dur: 1.4, ease: ease.move });
  tl.tween(box, 1, { at: voice.on(8, 'complex') + 0.5, dur: 1.2, ease: ease.draw });
  tl.tween(badge, 1, { at: voice.on(8, 'constant'), dur: 0.5, ease: ease.pop });

  // ---- line 9: four chapters, four stones
  tl.tween(cal, 0, { at: voice.at(9), dur: 0.5 });
  tl.tween(badge, 0, { at: voice.at(9), dur: 0.5 });
  tl.tween(strip, 1, { at: voice.at(9), dur: 0.9, ease: ease.move });
  tl.tween(stones, 1, { at: voice.on(9, 'next'), dur: 1.0, ease: ease.move });
  tl.tween(stoneLit, 1, { at: voice.on(9, 'careful'), dur: 0.5, ease: ease.enter });
  tl.tween(stoneLit, 2, { at: voice.on(9, 'fraction'), dur: 0.5, ease: ease.enter });
  tl.tween(stoneLast, 1, { at: voice.on(9, 'covering'), dur: 0.6, ease: ease.pop });

  return {
    tl, cam, life, gridIn, w, unwind, years, yearsOn, big87, complexLbl, undo, patch, patchPos, zoom, ratio, same, fold,
    foldX, sweep, inv, marker, keller, checks, ask, shearLbl, invLbl, allLbl, hundred, axis, dmax, band2, cubicLbl, band100,
    real, crack, stamp94, openLbl, ladder, slot16, slot1, caseC, lift, box, formulas, strip, cal, clock, badge, stones,
    stoneLit, stoneLast,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------

function deform(x: number, y: number, ws: number[], unwind: number): [number, number] {
  let X = x;
  let Y = y;
  ws.forEach((wk, k) => {
    if (wk <= 0) return;
    let wt = wk;
    if (k === 2) {
      // the shear slides back row by row, top row first
      const row = (1 - y) / 2;
      wt = wk * (1 - clamp01(unwind * 1.7 - row * 0.7));
    }
    const [mx, my] = MAPS[k](x, y);
    X += wt * (mx - x);
    Y += wt * (my - y);
  });
  return [X, Y];
}

export function Render({ s }: { s: SceneState }) {
  const g = scene;
  const t = s.get(g.life);
  const ws = g.w.map((c) => s.get(c));
  const unwind = s.get(g.unwind);
  const lift = s.get(g.lift);
  const box = s.get(g.box);
  const view: View = { cx: BOX_C.x, cy: BOX_C.y, s: 128, yaw: -0.62 + 0.16 * Math.sin(t * 0.22), pitch: 0.42 };

  const toScreen = (x: number, y: number): [number, number] => {
    const [X, Y] = deform(x, y, ws, unwind);
    const flat: [number, number] = [G.x + G.h * X, G.y - G.h * Y];
    if (lift <= 0) return flat;
    const p = project(view, X * 0.92, Y * 0.92, 0);
    const l = smooth(lift);
    return [lerp(flat[0], p[0], l), lerp(flat[1], p[1], l)];
  };

  // grid lines, with a slow band of light drifting across them
  const band = ((t * 0.16) % 1.8) - 0.4;
  const sweep = s.get(g.sweep);
  const gridIn = s.get(g.gridIn);
  const lines: { d: string; o: number }[] = [];
  for (let i = 0; i < N; i++) {
    const c = -1 + (2 * i) / (N - 1);
    const a: [number, number][] = [];
    const b: [number, number][] = [];
    for (let k = 0; k <= SAMPLES; k++) {
      const q = -1 + (2 * k) / SAMPLES;
      a.push(toScreen(c, q));
      b.push(toScreen(q, c));
    }
    const pos = i / (N - 1);
    const glow = Math.exp(-((pos - band) ** 2) / 0.02) * 0.35 + (sweep > -1 ? Math.exp(-((pos - sweep) ** 2) / 0.01) * 0.6 : 0);
    const edge = i === 0 || i === N - 1;
    lines.push({ d: pathOf(a), o: (edge ? 0.95 : 0.5) + glow });
    lines.push({ d: pathOf(b), o: (edge ? 0.95 : 0.5) + glow });
  }
  // the filled sheet under the lines
  const outline: [number, number][] = [];
  for (let k = 0; k <= SAMPLES; k++) outline.push(toScreen(-1 + (2 * k) / SAMPLES, -1));
  for (let k = 0; k <= SAMPLES; k++) outline.push(toScreen(1, -1 + (2 * k) / SAMPLES));
  for (let k = SAMPLES; k >= 0; k--) outline.push(toScreen(-1 + (2 * k) / SAMPLES, 1));
  for (let k = SAMPLES; k >= 0; k--) outline.push(toScreen(-1, -1 + (2 * k) / SAMPLES));

  // the patch
  const patch = s.get(g.patch);
  const [pcx, pcy] = patchAt(s.get(g.patchPos));
  const patchPoly = (map: (x: number, y: number) => [number, number]): [number, number][] => {
    const out: [number, number][] = [];
    const h = CELL / 2;
    const side = (x0: number, y0: number, x1: number, y1: number) => {
      for (let k = 0; k < 6; k++) out.push(map(lerp(x0, x1, k / 6), lerp(y0, y1, k / 6)));
    };
    side(pcx - h, pcy - h, pcx + h, pcy - h);
    side(pcx + h, pcy - h, pcx + h, pcy + h);
    side(pcx + h, pcy + h, pcx - h, pcy + h);
    side(pcx - h, pcy + h, pcx - h, pcy - h);
    return out;
  };

  // zoom: old square and new patch, side by side, both enlarged 1.7×
  const zoom = s.get(g.zoom);
  const fold = s.get(g.fold);
  const Z = 1.7 * G.h;
  const oldC = { x: 845, y: 382 };
  const newC = { x: 1005, y: 382 };
  const [mcx, mcy] = deform(pcx, pcy, ws, unwind);
  const newPoly = patchPoly((x, y) => {
    const [X, Y] = deform(x, y, ws, unwind);
    let dx = (X - mcx) * Z;
    let dy = -(Y - mcy) * Z;
    // the fold warning flattens the patch onto a line
    dy *= 1 - 0.97 * fold;
    dx *= 1 + 0.25 * fold;
    return [newC.x + dx, newC.y + dy];
  });
  const oldPoly = patchPoly((x, y) => [oldC.x + (x - pcx) * Z, oldC.y - (y - pcy) * Z]);
  const ratio = s.get(g.ratio);
  const same = s.get(g.same);
  const foldX = s.get(g.foldX);
  const detHere = detMA(pcx, pcy);

  // years
  const years = s.get(g.years);
  const yearsOn = s.get(g.yearsOn);
  const big87 = s.get(g.big87);
  const marker = s.get(g.marker);
  const keller = s.get(g.keller);

  // ladder of degrees
  const axis = s.get(g.axis);
  const dmax = s.get(g.dmax);
  const AX = { x0: 790, x1: 1170, y: 300 };
  const dx = (d: number) => lerp(AX.x0, AX.x1, (d - 1) / (dmax - 1));
  const band2 = s.get(g.band2);
  const band100 = s.get(g.band100);
  const ticks = [1, 2, 3, 10, 25, 50, 75, 100].filter((d) => d <= dmax + 0.01);

  // real cousin
  const real = s.get(g.real);
  const crack = s.get(g.crack);
  const stamp94 = s.get(g.stamp94);

  const ladder = s.get(g.ladder);
  const slot16 = s.get(g.slot16);
  const slot1 = s.get(g.slot1);
  const caseC = s.get(g.caseC);

  const formulas = s.get(g.formulas);
  const strip = s.get(g.strip);
  const cal = s.get(g.cal);
  const clock = s.get(g.clock);
  const badge = s.get(g.badge);
  const stones = s.get(g.stones);
  const stoneLit = s.get(g.stoneLit);
  const stoneLast = s.get(g.stoneLast);

  const checks = s.get(g.checks);
  const inv = s.get(g.inv);
  const undo = s.get(g.undo);
  const formulaLines = ['(1 + xy)³·z + y²(1 + xy)(4 + 3xy)', 'y + 3x(1 + xy)²·z + 3xy²(4 + 3xy)', '2x − 3x²y − x³z'];

  const STONES = [
    { label: 'a careful derivative', y: 214 },
    { label: 'fraction arithmetic', y: 292 },
    { label: 'crushed surfaces', y: 370 },
    { label: 'covering spaces', y: 448 },
  ];

  return (
    <Camera {...s.get(g.cam)}>
      <defs>
        <radialGradient id="jacobian-conjecture-1-sheet" cx="0.45" cy="0.4" r="0.75">
          <stop offset="0" stopColor={C.gridDeep} stopOpacity={0.55} />
          <stop offset="1" stopColor={C.gridDeep} stopOpacity={0.12} />
        </radialGradient>
        <linearGradient id="jacobian-conjecture-1-case" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dbeafe" stopOpacity={0.22} />
          <stop offset="0.4" stopColor="#dbeafe" stopOpacity={0.04} />
          <stop offset="1" stopColor="#dbeafe" stopOpacity={0.12} />
        </linearGradient>
      </defs>

      {/* the glass box of three-space, behind the lifted grid */}
      <GlassBox v={view} id="jacobian-conjecture-1-box" grow={box} opacity={box > 0 ? 1 : 0} />

      {/* the sheet of flat space */}
      <g opacity={gridIn * (1 - 0.35 * smooth(lift))}>
        <path d={pathOf(outline, true)} fill="url(#jacobian-conjecture-1-sheet)" />
        {lines.map((l, i) => (
          <path key={i} d={l.d} fill="none" stroke={C.grid} strokeOpacity={Math.min(1, l.o)} strokeWidth={lift > 0.5 ? 1.4 : 2} strokeLinejoin="round" />
        ))}
      </g>

      {/* complex space */}
      <Label x={G.x} y={572} size={26} color={C.muted} opacity={s.get(g.complexLbl)}>
        complex space: numbers like 3 + 2i
      </Label>

      {/* can you undo it? */}
      {undo > 0 && (
        <g opacity={clamp01(undo * 2)}>
          <rect x={G.x - G.h} y={G.y - G.h} width={2 * G.h} height={2 * G.h} fill="none" stroke={C.white} strokeOpacity={0.45} strokeWidth={2} strokeDasharray="8 8" />
          <path
            d={`M${G.x + 250},${G.y - 120} C ${G.x + 320},${G.y - 40} ${G.x + 300},${G.y + 80} ${G.x + 215},${G.y + 130}`}
            fill="none"
            stroke={C.white}
            strokeWidth={4}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${clamp01(undo)} 1`}
          />
          <path d={`M${G.x + 215},${G.y + 130} l 22,-2 M${G.x + 215},${G.y + 130} l 8,-20`} stroke={C.white} strokeWidth={4} strokeLinecap="round" opacity={seg(undo, 0.85, 1)} />
          <Label x={G.x + 345} y={G.y + 40} size={96} weight={700} color={C.white} opacity={seg(undo, 0.6, 1)}>
            ?
          </Label>
        </g>
      )}

      {/* the patch on the grid */}
      {patch > 0 && (
        <g opacity={patch}>
          <path d={pathOf(patchPoly(toScreen), true)} fill={C.white} fillOpacity={0.28} stroke={C.white} strokeWidth={3} strokeLinejoin="round" />
        </g>
      )}

      {/* local inverses */}
      {inv > 0 &&
        INV_SPOTS.map(([x, y], i) => {
          const [sx, sy] = toScreen(x, y);
          const p = clamp01(inv * 1.6 - i * 0.12);
          return (
            <g key={i} opacity={p} transform={`translate(${sx},${sy}) rotate(${-t * 40})`}>
              <path d="M 16,0 A 16,16 0 1 1 0,-16" fill="none" stroke={C.right} strokeWidth={3.5} strokeLinecap="round" />
              <path d="M 0,-16 l 8,-6 M 0,-16 l 8,6" stroke={C.right} strokeWidth={3.5} strokeLinecap="round" />
            </g>
          );
        })}

      {/* checks everywhere */}
      {checks > 0 &&
        CHECKS.map(([x, y], i) => {
          const [sx, sy] = toScreen(x, y);
          return <Check key={i} x={sx} y={sy} size={26} p={clamp01(checks * 2.2 - i * 0.075)} />;
        })}

      {/* the glass case: nobody had found a counterexample */}
      {caseC > 0 && (
        <g opacity={clamp01(caseC * 1.5)} transform={`translate(0, ${(1 - smooth(caseC)) * -60})`}>
          <rect x={G.x - G.h - 28} y={G.y - G.h - 28} width={2 * G.h + 56} height={2 * G.h + 56} rx={18} fill="url(#jacobian-conjecture-1-case)" stroke="#dbeafe" strokeOpacity={0.7} strokeWidth={2.5} />
          <path d={`M${G.x - G.h - 8},${G.y - G.h + 40} L${G.x - G.h + 60},${G.y - G.h - 10}`} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={5} strokeLinecap="round" />
          <Label x={G.x} y={G.y + G.h + 70} size={28} color={C.white} opacity={seg(caseC, 0.5, 1)}>
            no counterexample
          </Label>
        </g>
      )}

      {/* the complex question stays put */}
      <Label x={G.x} y={G.y + G.h + 60} size={28} color={C.white} opacity={s.get(g.openLbl)}>
        complex: still open
      </Label>

      {/* ------------------------------------------------ right column */}

      {/* eighty-seven years */}
      {yearsOn > 0 && (
        <g opacity={yearsOn}>
          <g opacity={big87}>
            <Label x={960} y={130} size={120} weight={700} family={FONT.mono} color={C.ring} anchor="end">
              {Math.round(87 * clamp01(big87))}
            </Label>
            <Label x={980} y={130} size={36} color={TEXT} anchor="start">
              years
            </Label>
          </g>
          <YearBar x={790} y={190} w={360} fill={years} marker={marker > 0 ? 0 : -1} showSum={big87} />
          {keller > 0 && (
            <g opacity={keller} transform={`translate(0, ${(1 - keller) * -16})`}>
              <line x1={790} y1={150} x2={790} y2={176} stroke={C.white} strokeWidth={2} />
              <Label x={790} y={135} size={32} weight={600} color={C.white} anchor="start">
                Keller, 1939
              </Label>
            </g>
          )}
        </g>
      )}

      {/* the zoom: old patch, new patch, ×2 */}
      {zoom > 0 && (
        <g opacity={zoom}>
          <Label x={925} y={296} size={32} weight={600} color={C.white}>
            Jacobian determinant
          </Label>
          <path d={pathOf(oldPoly, true)} fill={C.gridDeep} fillOpacity={0.5} stroke={C.grid} strokeWidth={2.5} />
          <path
            d={pathOf(newPoly, true)}
            fill={fold > 0.5 ? C.wall : C.white}
            fillOpacity={0.25}
            stroke={fold > 0.5 ? C.wall : C.white}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path d={`M ${oldC.x + 62},${oldC.y} L ${newC.x - 72},${oldC.y}`} stroke={C.muted} strokeWidth={3} />
          <path d={`M ${newC.x - 72},${oldC.y} l -12,-8 M ${newC.x - 72},${oldC.y} l -12,8`} stroke={C.muted} strokeWidth={3} strokeLinecap="round" />
          <Label x={oldC.x} y={480} size={26} color={C.muted}>
            old
          </Label>
          <Label x={newC.x} y={480} size={26} color={C.muted}>
            new
          </Label>
          {ratio > 0 && (
            <g opacity={ratio}>
              <Label x={1160} y={408} size={92} weight={700} family={FONT.mono} color={C.white}>
                {`×${Math.round(detHere * 10) / 10 === 2 ? '2' : (Math.round(detHere * 10) / 10).toString()}`}
              </Label>
              <Label x={1160} y={448} size={22} color={C.muted}>
                an example
              </Label>
              <Label x={925} y={528} size={26} color={TEXT}>
                new size ÷ old size
              </Label>
            </g>
          )}
          {same > 0 && (
            <Label x={925} y={528} size={28} color={C.white} opacity={same * (1 - foldX)}>
              same number everywhere
            </Label>
          )}
          {foldX > 0 && (
            <g opacity={foldX}>
              <Label x={925} y={528} size={28} color={C.wall}>
                zero would mean a fold
              </Label>
              <Strike x1={newC.x - 80} y1={newC.y - 40} x2={newC.x + 80} y2={newC.y + 40} p={foldX} />
              <Strike x1={newC.x - 80} y1={newC.y + 40} x2={newC.x + 80} y2={newC.y - 40} p={foldX} />
            </g>
          )}
        </g>
      )}

      {/* the local test, the question */}
      <Label x={790} y={330} size={32} color={C.right} anchor="start" opacity={checks > 0 ? clamp01(checks * 3) : 0}>
        local test ✓ everywhere
      </Label>
      {s.get(g.ask) > 0 && (
        <g opacity={s.get(g.ask)}>
          <Label x={790} y={420} size={32} color={C.white} anchor="start">
            one input per output?
          </Label>
          <Label x={1188} y={424} size={110} weight={700} color={C.white}>
            ?
          </Label>
        </g>
      )}

      {/* the shear and its inverse */}
      <Label x={790} y={250} size={24} color={C.muted} anchor="start" opacity={s.get(g.shearLbl)}>
        an example
      </Label>
      <Label x={790} y={295} size={34} family={FONT.mono} color={C.white} anchor="start" opacity={s.get(g.shearLbl)}>
        (x, y) → (x + y², y)
      </Label>
      <Label x={790} y={370} size={24} color={C.muted} anchor="start" opacity={s.get(g.invLbl)}>
        inverse
      </Label>
      <Label x={790} y={415} size={34} family={FONT.mono} color={C.right} anchor="start" opacity={s.get(g.invLbl)}>
        (x − y², y)
      </Label>
      {s.get(g.allLbl) > 0 && (
        <g opacity={s.get(g.allLbl)}>
          <Label x={790} y={290} size={30} color={TEXT} anchor="start">
            every planar map
          </Label>
          <Label x={790} y={330} size={30} color={TEXT} anchor="start">
            with constant Jacobian,
          </Label>
          <Label x={790} y={410} size={72} weight={700} family={FONT.mono} color={C.right} anchor="start" opacity={s.get(g.hundred)}>
            ≤ 100
          </Label>
          <Label x={790} y={450} size={26} color={C.muted} anchor="start" opacity={s.get(g.hundred)}>
            degree: all unwind
          </Label>
        </g>
      )}

      {/* the degree axis */}
      {axis > 0 && (
        <g opacity={axis}>
          <line x1={AX.x0} y1={AX.y} x2={lerp(AX.x0, AX.x1, smooth(axis))} y2={AX.y} stroke={C.muted} strokeWidth={2.5} />
          <Label x={AX.x0} y={AX.y + 74} size={24} color={C.muted} anchor="start">
            degree
          </Label>
          {ticks.map((d) => (
            <g key={d}>
              <line x1={dx(d)} y1={AX.y - 8} x2={dx(d)} y2={AX.y + 8} stroke={C.muted} strokeWidth={2} />
              <Label x={dx(d)} y={AX.y + 38} size={24} family={FONT.mono} color={C.muted} opacity={d <= 3 ? clamp01(1.5 - (dmax - 3) / 8) : clamp01((dmax - d) / 10 + 1)}>
                {d}
              </Label>
            </g>
          ))}
          {band2 > 0 && (
            <g opacity={band2}>
              <rect x={dx(1) - 6} y={AX.y - 40} width={Math.max(10, (dx(2) - dx(1)) * smooth(band2) + 12)} height={22} rx={6} fill={C.right} fillOpacity={0.85} />
              <Label x={AX.x0} y={AX.y - 62} size={30} color={C.right} anchor="start" opacity={1 - band100}>
                degree 2: always invertible
              </Label>
            </g>
          )}
          {band100 > 0 && (
            <g opacity={band100}>
              <rect x={dx(1) - 6} y={AX.y - 70} width={(dx(100) - dx(1)) * smooth(band100) + 12} height={22} rx={6} fill={C.right} fillOpacity={0.6} />
              <line x1={dx(100)} y1={AX.y - 110} x2={dx(100)} y2={AX.y} stroke={C.white} strokeWidth={2.5} opacity={seg(band100, 0.7, 1)} />
              <path d={`M${dx(100)},${AX.y - 110} l 28,9 l -28,9 Z`} fill={C.white} opacity={seg(band100, 0.7, 1)} />
              <Label x={AX.x1} y={AX.y - 128} size={30} color={C.right} anchor="end">
                plane: checked to degree 100
              </Label>
              <Label x={AX.x0} y={AX.y - 25} size={20} color={C.right} anchor="start" opacity={0}>
                .
              </Label>
            </g>
          )}
        </g>
      )}
      {s.get(g.cubicLbl) > 0 && (
        <g opacity={s.get(g.cubicLbl)}>
          <circle cx={dx(3)} cy={AX.y} r={14} fill="none" stroke={C.ring} strokeWidth={3} />
          <Label x={AX.x0} y={AX.y + 140} size={30} color={C.ring} anchor="start">
            enough: x + cubic terms
          </Label>
        </g>
      )}

      {/* the real cousin: a flat real grid that tears */}
      {real > 0 && (
        <g opacity={real}>
          {[0, 1].map((half) => {
            const off = (half ? 1 : -1) * 16 * smooth(crack);
            const rot = (half ? 1 : -1) * 4 * smooth(crack);
            const x0 = 860;
            const y0 = 385;
            const W = 150;
            const cells = 5;
            let d = '';
            for (let i = 0; i <= cells; i++) {
              const yy = y0 + (i * W) / cells / 1.6;
              d += `M${x0},${yy}L${x0 + W},${yy}`;
              const xx = x0 + (i * W) / cells;
              d += `M${xx},${y0}L${xx},${y0 + W / 1.6}`;
            }
            return (
              <g key={half} clipPath={`url(#jacobian-conjecture-1-half${half})`} transform={`translate(${off},0) rotate(${rot} ${x0 + W / 2} ${y0 + 47})`}>
                <path d={d} stroke={C.grid} strokeWidth={1.8} fill="none" />
              </g>
            );
          })}
          <defs>
            <clipPath id="jacobian-conjecture-1-half0">
              <path d="M 840,370 L 940,370 L 925,410 L 945,440 L 930,500 L 840,500 Z" />
            </clipPath>
            <clipPath id="jacobian-conjecture-1-half1">
              <path d="M 940,370 L 1040,370 L 1040,500 L 930,500 L 945,440 L 925,410 Z" />
            </clipPath>
          </defs>
          <path d="M 940,372 L 925,410 L 945,440 L 930,498" fill="none" stroke={C.wall} strokeWidth={3.5} opacity={crack} strokeLinejoin="round" />
          <Label x={790} y={540} size={28} color={TEXT} anchor="start">
            real cousin fell:
          </Label>
          <Label x={1010} y={540} size={34} weight={700} family={FONT.mono} color={C.wall} anchor="start" opacity={stamp94}>
            1994
          </Label>
        </g>
      )}

      {/* Smale's list */}
      {ladder > 0 && (
        <g>
          <Label x={LADDER.x - 10} y={66} size={26} color={C.muted} anchor="start" opacity={ladder}>
            Smale's 1998 list: 18 problems
          </Label>
          {Array.from({ length: 18 }, (_, i) => {
            const p = clamp01(ladder * 2.2 - (17 - i) * 0.07);
            const y = LADDER.y0 + i * LADDER.gap;
            const lit = i === 15 ? slot16 : i === 0 ? slot1 : 0;
            const col = i === 15 ? C.ring : C.white;
            return (
              <g key={i} opacity={p}>
                <rect x={LADDER.x} y={y} width={70} height={15} rx={4} fill={lit > 0 ? col : C.muted} fillOpacity={lit > 0 ? 0.35 + 0.6 * lit : 0.22} />
              </g>
            );
          })}
          <Label x={LADDER.x + 90} y={LADDER.y0 + 16} size={30} weight={600} color={C.white} anchor="start" opacity={slot1}>
            1 · Riemann hypothesis
          </Label>
          <Label x={LADDER.x + 90} y={LADDER.y0 + 15 * LADDER.gap + 16} size={30} weight={600} color={C.ring} anchor="start" opacity={slot16}>
            16 · Jacobian conjecture
          </Label>
        </g>
      )}

      {/* the three-line map, then the strip */}
      {formulas > 0 &&
        formulaLines.map((f, i) => {
          const st = smooth(strip);
          const size = lerp(30, 22, st);
          const x = lerp(640, 640, st);
          const y = lerp(62 + i * 42, 50 + i * 28, st);
          const p = clamp01(formulas * 2.4 - i * 0.5);
          return (
            <Label key={i} x={x} y={y} size={size} family={FONT.mono} color={C.white} opacity={p}>
              {f}
            </Label>
          );
        })}

      {/* the calendar page and clock */}
      {cal > 0 && (
        <g opacity={cal} transform={`translate(1000, 300)`}>
          <rect x={-120} y={-110} width={240} height={200} rx={16} fill="#0b111c" fillOpacity={0.9} stroke={C.white} strokeOpacity={0.5} strokeWidth={2} />
          <rect x={-120} y={-110} width={240} height={46} rx={16} fill={C.wall} fillOpacity={0.8} />
          <rect x={-120} y={-80} width={240} height={16} fill={C.wall} fillOpacity={0.8} />
          <Label x={0} y={-78} size={26} weight={700} color="#ffffff">
            July 2026
          </Label>
          <circle cx={0} cy={18} r={50} fill="none" stroke={C.white} strokeWidth={3} />
          <line x1={0} y1={18} x2={0} y2={-10} stroke={C.white} strokeWidth={4} strokeLinecap="round" transform={`rotate(${lerp(0, 300, clock)} 0 18)`} />
          <line x1={0} y1={18} x2={0} y2={-20} stroke={C.ring} strokeWidth={3} strokeLinecap="round" transform={`rotate(${lerp(0, 3600, clock)} 0 18)`} />
          <Label x={0} y={130} size={28} color={C.white}>
            World Cup final
          </Label>
        </g>
      )}
      <DetBadge x={1000} y={520} opacity={badge} text="det = constant" scale={0.95} />

      {/* the four stepping stones */}
      {stones > 0 && (
        <g>
          <path
            d={`M ${BOX_C.x + 190},${BOX_C.y - 40} C 690,320 700,250 760,214`}
            fill="none"
            stroke={C.muted}
            strokeOpacity={0.45}
            strokeWidth={2}
            strokeDasharray="4 8"
            opacity={stones}
          />
          {STONES.map((st, i) => {
            const p = clamp01(stones * 2.2 - i * 0.35);
            const last = i === 3;
            const lit = last ? stoneLast : clamp01(stoneLit - i);
            const color = last ? C.pPlus : C.ring;
            const showLabel = last ? stoneLast : i === 2 ? stoneLast : lit;
            return (
              <g key={i} opacity={p} transform={`translate(0, ${(1 - smooth(p)) * 20})`}>
                <ellipse cx={790} cy={st.y + 6} rx={36} ry={12} fill="#000" opacity={0.35} />
                <ellipse cx={790} cy={st.y} rx={36} ry={14} fill={i === 2 ? C.gridDeep : color} fillOpacity={0.25 + 0.6 * lit} stroke={i === 2 ? C.grid : color} strokeWidth={2} />
                <Label x={845} y={st.y + 10} size={30} color={i === 2 ? C.muted : last ? C.pPlus : C.white} anchor="start" opacity={showLabel}>
                  {st.label}
                </Label>
              </g>
            );
          })}
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;

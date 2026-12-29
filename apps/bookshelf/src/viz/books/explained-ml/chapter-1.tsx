// Machine Learning, chapter 1: one glowing loss landscape — a curved ravine, a shallow dip, a deep valley — and three balls
// (plain descent, momentum, Adam) that roll down it from the same start, then race.
import { contours, geoIdentity, geoPath, interpolateRgbBasis, rgb } from 'd3';
import { CAMERA_HOME, CanvasLayer, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { AMBER, Arrow, Ball, DIM, GREEN, INK, Label, TEAL, VIOLET, clamp, lerp, pathD, pw, span } from './cast';
import type { Pt } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-ml-1';

// ───────────────────────── the landscape (an example terrain, the book's own) ─────────────────────────
// L(x, y) = walls·(1 − exp(−d²/2τ²)) + tilt·(x − 2.2)² − deep basin − shallow basin, d = distance above the ravine floor.
const RAVINE_A = 0.3;
const RAVINE_B = -0.75;
const WALL_A = 0.9;
const WALL_TAU = 0.3;
const TILT = 0.01;
const DEEP = { x: 2.2, a: 1.1, s: 0.5 };
const SHALLOW = { x: 0.4, y: 1.15, a: 0.5, s: 0.42 };
const floorY = (x: number) => RAVINE_A * x * x + RAVINE_B;
const DEEP_Y = floorY(DEEP.x);
const bump = (x: number, y: number, cx: number, cy: number, s: number) =>
  Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s));
const LOSS = (x: number, y: number): number => {
  const d = y - floorY(x);
  return (
    WALL_A * (1 - Math.exp(-(d * d) / (2 * WALL_TAU * WALL_TAU))) +
    TILT * (x - DEEP.x) ** 2 -
    DEEP.a * bump(x, y, DEEP.x, DEEP_Y, DEEP.s) -
    SHALLOW.a * bump(x, y, SHALLOW.x, SHALLOW.y, SHALLOW.s)
  );
};
const FD = 1e-4;
const grad = (x: number, y: number): Pt => [
  (LOSS(x + FD, y) - LOSS(x - FD, y)) / (2 * FD),
  (LOSS(x, y + FD) - LOSS(x, y - FD)) / (2 * FD),
];

// world (landscape units) → stage px at the home camera
const U = 170;
const X = (x: number) => 640 + U * x;
const Y = (y: number) => 350 - U * y;
const W = (p: Pt): Pt => [X(p[0]), Y(p[1])];

// ───────────────────────── the three runs (400 steps each, the book's settings) ─────────────────────────
const N = 400;
const START: Pt = [-2.6, floorY(-2.6) + 0.25];
interface Run {
  pts: Pt[];
  loss: number[];
  g: Pt[];
}
function finish(pts: Pt[]): Run {
  return { pts, loss: pts.map((p) => LOSS(p[0], p[1])), g: pts.map((p) => grad(p[0], p[1])) };
}
const GD: Run = (() => {
  let [x, y] = START;
  const pts: Pt[] = [[x, y]];
  for (let i = 0; i < N; i++) {
    const [gx, gy] = grad(x, y);
    x -= 0.17 * gx;
    y -= 0.17 * gy;
    pts.push([x, y]);
  }
  return finish(pts);
})();
const MOM: Run = (() => {
  let [x, y] = START;
  let vx = 0;
  let vy = 0;
  const pts: Pt[] = [[x, y]];
  for (let i = 0; i < N; i++) {
    const [gx, gy] = grad(x, y);
    vx = 0.91 * vx - 0.055 * gx;
    vy = 0.91 * vy - 0.055 * gy;
    x += vx;
    y += vy;
    pts.push([x, y]);
  }
  return finish(pts);
})();
const ADAM: Run = (() => {
  let [x, y] = START;
  let mx = 0;
  let my = 0;
  let sx = 0;
  let sy = 0;
  const pts: Pt[] = [[x, y]];
  for (let i = 1; i <= N; i++) {
    const [gx, gy] = grad(x, y);
    mx = 0.8 * mx + 0.2 * gx;
    my = 0.8 * my + 0.2 * gy;
    sx = 0.995 * sx + 0.005 * gx * gx;
    sy = 0.995 * sy + 0.005 * gy * gy;
    const c1 = 1 - 0.8 ** i;
    const c2 = 1 - 0.995 ** i;
    x -= (0.15 * (mx / c1)) / (Math.sqrt(sx / c2) + 1e-3);
    y -= (0.15 * (my / c1)) / (Math.sqrt(sy / c2) + 1e-3);
    pts.push([x, y]);
  }
  return finish(pts);
})();
/** Adam's step length along x and along y, smoothed over the last few steps. */
const ADAM_STEP: Pt[] = (() => {
  const out: Pt[] = [[0, 0]];
  let ex = 0;
  let ey = 0;
  for (let i = 1; i <= N; i++) {
    ex = 0.8 * ex + 0.2 * Math.abs(ADAM.pts[i][0] - ADAM.pts[i - 1][0]);
    ey = 0.8 * ey + 0.2 * Math.abs(ADAM.pts[i][1] - ADAM.pts[i - 1][1]);
    out.push([ex, ey]);
  }
  return out;
})();

/** Position along a run at a fractional step. */
function at(pts: Pt[], step: number): Pt {
  const f = clamp(step, 0, pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  const u = f - i;
  return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)];
}
/** The trail up to a fractional step, in world px. */
function trail(pts: Pt[], step: number, from = 0): Pt[] {
  if (step <= from) return [];
  const out: Pt[] = [];
  const end = Math.min(pts.length - 1, Math.floor(step));
  for (let i = Math.max(0, Math.floor(from)); i <= end; i++) out.push(W(pts[i]));
  out.push(W(at(pts, step)));
  return out;
}

// ───────────────────────── the terrain picture, computed once ─────────────────────────
// The world area the camera ever shows, in stage px at home.
const WX0 = -260;
const WY0 = -140;
const WW = 2240;
const WH = 1000;
const depthOf = (l: number) => clamp((1.02 - l) / 2.12);
const RAMP = interpolateRgbBasis(['#0d1322', '#132c52', '#1f5a9c', '#3d93d8', '#8fd0ff', '#eaf8ff']);

let terrain: HTMLCanvasElement | null = null;
function terrainImage(): HTMLCanvasElement {
  if (terrain) return terrain;
  const c = document.createElement('canvas');
  const S = 0.5; // image px per world px
  const w = Math.round(WW * S);
  const h = Math.round(WH * S);
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const img = ctx.createImageData(w, h);
  const hgt = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const wx = WX0 + i / S;
      const wy = WY0 + j / S;
      hgt[j * w + i] = LOSS((wx - 640) / U, (350 - wy) / U);
    }
  }
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const l = hgt[j * w + i];
      const dx = (hgt[j * w + Math.min(w - 1, i + 1)] - hgt[j * w + Math.max(0, i - 1)]) * 60;
      const dy = (hgt[Math.min(h - 1, j + 1) * w + i] - hgt[Math.max(0, j - 1) * w + i]) * 60;
      // light from the upper left
      const nz = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const shade = clamp((-dx * -0.55 + -dy * -0.6 + 0.58) * nz);
      const d = depthOf(l);
      const c0 = rgb(RAMP(d));
      const lit = 0.45 + 0.85 * shade;
      const k = (j * w + i) * 4;
      img.data[k] = clamp((c0.r * lit) / 255) * 255;
      img.data[k + 1] = clamp((c0.g * lit) / 255) * 255;
      img.data[k + 2] = clamp((c0.b * lit) / 255) * 255;
      img.data[k + 3] = 255 * (0.3 + 0.7 * clamp(d * 1.5));
    }
  }
  ctx.putImageData(img, 0, 0);
  terrain = c;
  return c;
}

// Glowing contour rings (deep = bright), in world px.
const GSTEP = 10;
const GNX = Math.round(WW / GSTEP) + 1;
const GNY = Math.round(WH / GSTEP) + 1;
const LEVELS = Array.from({ length: 17 }, (_, i) => -1.05 + i * 0.12); // loss levels, deep → high
const RINGS: { d: string; depth: number }[] = (() => {
  const vals = new Array<number>(GNX * GNY);
  for (let j = 0; j < GNY; j++)
    for (let i = 0; i < GNX; i++) vals[j * GNX + i] = -LOSS((WX0 + i * GSTEP - 640) / U, (350 - (WY0 + j * GSTEP)) / U);
  const gen = contours().size([GNX, GNY]).thresholds(LEVELS.map((l) => -l));
  const path = geoPath(geoIdentity().scale(GSTEP).translate([WX0 - GSTEP / 2, WY0 - GSTEP / 2]));
  return gen(vals).map((c, i) => ({ d: path(c) ?? '', depth: depthOf(LEVELS[i]) }));
})();

// The −slope field: a grid of arrows over the stage.
interface Flow {
  x: number;
  y: number;
  ux: number;
  uy: number;
  len: number;
}
const FLOW: Flow[] = (() => {
  const out: Flow[] = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 14; c++) {
      const sx = 112 + c * 81 + (r % 2) * 40;
      const sy = 82 + r * 80;
      const [gx, gy] = grad((sx - 640) / U, (350 - sy) / U);
      const mag = Math.hypot(gx, gy);
      if (mag < 0.02) continue;
      out.push({ x: sx, y: sy, ux: -gx / mag, uy: gy / mag, len: 12 + 44 * Math.min(1, Math.sqrt(mag / 2.4)) });
    }
  }
  return out;
})();
const PROBE: Pt = W([-1.05, floorY(-1.05) + 0.2]);
const PROBE_DIR: Pt = (() => {
  const [gx, gy] = grad(-1.05, floorY(-1.05) + 0.2);
  const m = Math.hypot(gx, gy);
  return [-gx / m, gy / m];
})();
/** the arrow's angle, turned so the words along it read left to right */
const PROBE_ANGLE = (() => {
  const a = (Math.atan2(PROBE_DIR[1], PROBE_DIR[0]) * 180) / Math.PI;
  return a > 90 ? a - 180 : a < -90 ? a + 180 : a;
})();

// Ravine walls (where the wall is half its height), in world px.
const wallPts = (side: number): Pt[] =>
  Array.from({ length: 70 }, (_, i) => {
    const x = -3.4 + (i / 69) * 3.0;
    return W([x, floorY(x) + side * WALL_TAU * 1.18]);
  });
const WALL_UP = wallPts(1);
const WALL_DN = wallPts(-1);
/** Distance along the ravine floor from the start's foot, in world px. */
const floorPts = (x0: number, x1: number): Pt[] =>
  Array.from({ length: 24 }, (_, i) => {
    const x = lerp(x0, x1, i / 23);
    return W([x, floorY(x)]);
  });

// ───────────────────────── timeline ─────────────────────────
const CAM_RAVINE: CameraState = { x: 238, y: 150, k: 2.2 };
const CAM_FLOOR: CameraState = { x: X(0.12), y: Y(-0.7) + 20, k: 1.7 };
const CAM_RACE: CameraState = { x: 1000, y: 318, k: 0.68 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const drift = tl.channel('drift', 0);
  const reveal = tl.channel('reveal', 0);
  const lossTag = tl.channel('lossTag', 0);
  const axes = tl.channel('axes', 0);
  const deepU = tl.channel('deepU', 0);
  const shallowU = tl.channel('shallowU', 0);
  const field = tl.channel('field', 0);
  const fieldOut = tl.channel('fieldOut', 0);
  const probe = tl.channel('probe', 0);
  const downhill = tl.channel('downhill', 0);
  const startU = tl.channel('startU', 0);
  const gdU = tl.channel('gdU', 0);
  const gdStep = tl.channel('gdStep', 0);
  const hopU = tl.channel('hopU', 0);
  const spot = tl.channel('spot', 0);
  const walls = tl.channel('walls', 0);
  const over = tl.channel('over', 0);
  const crawl = tl.channel('crawl', 0);
  const momU = tl.channel('momU', 0);
  const momStep = tl.channel('momStep', 0);
  const momDef = tl.channel('momDef', 0);
  const ghost = tl.channel('ghost', 0);
  const cancel = tl.channel('cancel', 0);
  const speed = tl.channel('speed', 0);
  const adamU = tl.channel('adamU', 0);
  const adamStep = tl.channel('adamStep', 0);
  const bars = tl.channel('bars', 0);
  const hist = tl.channel('hist', 0);
  const timid = tl.channel('timid', 0);
  const head = tl.channel('head', 0);
  const bold = tl.channel('bold', 0);
  const three = tl.channel('three', 0);
  const graph = tl.channel('graph', 0);
  const race = tl.channel('race', 0);

  tl.tween(drift, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · the landscape, its deep valley and its shallow one
  tl.tween(reveal, 1, { at: 0, dur: 1.9, ease: ease.enter });
  tl.tween(lossTag, 1, { at: 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lossTag, 0, { at: voice.end(0) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(deepU, 1, { at: voice.on(0, 'low valley') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(shallowU, 1, { at: voice.on(0, 'shallow') - 0.05, dur: 0.6, ease: ease.enter });

  // 1 · the slope everywhere; one arrow read out
  tl.tween(field, 1, { at: voice.on(1, 'every point') - 0.1, dur: 1.6, ease: ease.enter });
  tl.tween(probe, 1, { at: voice.on(1, 'slope'), dur: 0.6, ease: ease.enter });
  tl.tween(downhill, 1, { at: voice.on(1, 'downhill'), dur: 0.5, ease: ease.enter });
  const l1 = voice.end(1) + 0.1;
  tl.tween(deepU, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(shallowU, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(downhill, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(probe, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });

  // 2 · a ball at the start, blind, one step at a time
  tl.tween(fieldOut, 1, { at: voice.at(2), dur: 0.7, ease: ease.move });
  tl.tween(startU, 1, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(gdU, 1, { at: voice.at(2) + 0.15, dur: 0.6, ease: ease.pop });
  tl.tween(spot, 1, { at: voice.on(2, 'blindly'), dur: 0.6, ease: ease.move });
  tl.tween(hopU, 1, { at: voice.on(2, 'one step') - 0.3, dur: 0.3, ease: ease.enter });
  const h0 = voice.on(2, 'one step');
  [0, 1, 2, 3].forEach((k) => tl.tween(gdStep, k + 1, { at: h0 + k * 0.62, dur: 0.42, ease: ease.move }));

  // 3 · the narrow ravine: overshoot, rattle, crawl
  tl.tween(cam, CAM_RAVINE, { at: voice.on(3, 'narrow') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(spot, 0, { at: voice.on(3, 'narrow'), dur: 0.8, ease: ease.move });
  tl.tween(walls, 1, { at: voice.on(3, 'narrow'), dur: 0.8, ease: ease.enter });
  tl.tween(hopU, 0, { at: voice.on(3, 'every step'), dur: 0.4, ease: ease.move });
  tl.tween(gdStep, 40, { at: voice.on(3, 'every step'), dur: voice.after(3, 'crawls') - voice.on(3, 'every step'), ease: ease.linear });
  tl.tween(over, 1, { at: voice.on(3, 'overshoots'), dur: 0.5, ease: ease.enter });
  tl.tween(crawl, 1, { at: voice.on(3, 'crawls') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(3, 'crawls') - 0.05, dur: 1.2, ease: ease.move });
  const l3 = voice.end(3) + 0.1;
  tl.tween(over, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(crawl, 0, { at: voice.at(4) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(walls, 0, { at: l3, dur: 0.6, ease: ease.move });
  tl.tween(gdStep, 100, { at: voice.at(4), dur: voice.end(5) - voice.at(4), ease: ease.linear });

  // 4–5 · momentum: heavy, remembers, cancels, builds, overshoots, settles
  const heavy = voice.on(4, 'heavy');
  tl.tween(momU, 1, { at: heavy - 0.1, dur: 0.6, ease: ease.pop });
  const m0 = heavy + 0.3;
  const momKeys: [number, number][] = [
    [voice.on(5, 'cancels'), 60],
    [voice.on(5, 'speed'), 100],
    [voice.on(5, 'overshoots'), 176],
    [voice.after(5, 'valley'), 184],
    [voice.on(5, 'settles'), 222],
    [voice.end(5) + 0.15, 262],
  ];
  let prevT = m0;
  momKeys.forEach(([t, v]) => {
    tl.tween(momStep, v, { at: prevT, dur: t - prevT, ease: ease.linear });
    prevT = t;
  });
  tl.tween(momDef, 1, { at: voice.on(4, 'remembers'), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(4, 'remembers'), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 0, { at: voice.after(5, 'out'), dur: 0.5, ease: ease.move });
  tl.tween(momDef, 0, { at: voice.end(4) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(cancel, 1, { at: voice.on(5, 'cancels'), dur: 0.5, ease: ease.enter });
  tl.tween(speed, 1, { at: voice.on(5, 'speed'), dur: 0.5, ease: ease.enter });
  const l5 = voice.end(5) + 0.1;
  tl.tween(cancel, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(speed, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(gdU, 0, { at: l5 + 0.2, dur: 0.6, ease: ease.move });
  // it comes to rest in the deep valley before Adam starts
  tl.tween(startU, 0, { at: l5 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(momU, 0, { at: voice.at(6) - 0.1, dur: 0.6, ease: ease.move });

  // 6–7 · Adam: a step size for each direction
  tl.tween(adamU, 1, { at: voice.on(6, 'Adam'), dur: 0.6, ease: ease.pop });
  tl.tween(startU, 1, { at: voice.on(6, 'Adam'), dur: 0.5, ease: ease.enter });
  tl.tween(startU, 0, { at: voice.on(6, 'recent'), dur: 0.5, ease: ease.move });
  const a0 = voice.on(6, 'Adam') + 0.5;
  const adamKeys: [number, number][] = [
    [voice.at(7) - 0.2, 176],
    [voice.on(7, 'cuts'), 214],
    [voice.after(7, 'ravine') + 0.2, 285],
    [voice.at(8) + 0.4, 300],
  ];
  prevT = a0;
  adamKeys.forEach(([t, v]) => {
    tl.tween(adamStep, v, { at: prevT, dur: t - prevT, ease: ease.linear });
    prevT = t;
  });
  tl.tween(bars, 1, { at: voice.on(6, 'each direction'), dur: 0.5, ease: ease.enter });
  tl.tween(head, 1, { at: voice.on(6, 'each direction'), dur: 0.5, ease: ease.enter });
  tl.tween(head, 0, { at: voice.at(7) - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(hist, 1, { at: voice.on(6, 'its own recent'), dur: 0.6, ease: ease.enter });
  tl.tween(cam, CAM_FLOOR, { at: voice.at(7) - 1.6, dur: 1.5, ease: ease.move });
  tl.tween(timid, 1, { at: voice.on(7, 'Timid'), dur: 0.5, ease: ease.enter });
  tl.tween(bold, 1, { at: voice.on(7, 'bold'), dur: 0.5, ease: ease.enter });
  tl.tween(hist, 0, { at: voice.on(7, 'Timid'), dur: 0.5, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(7, 'cuts') - 0.1, dur: 1.3, ease: ease.move });
  const l7 = voice.end(7) + 0.1;
  tl.tween(axes, 1, { at: voice.on(7, 'lines up') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(axes, 0, { at: l7, dur: 0.5, ease: ease.move });
  tl.tween(timid, 0, { at: voice.on(7, 'cuts'), dur: 0.4, ease: ease.move });
  tl.tween(bold, 0, { at: voice.on(7, 'cuts'), dur: 0.4, ease: ease.move });
  tl.tween(bars, 0, { at: l7, dur: 0.4, ease: ease.move });

  // 8–9 · same landscape, three searches, the race
  tl.tween(cam, CAM_RACE, { at: voice.at(8), dur: 1.5, ease: ease.move });
  tl.tween(adamU, 0, { at: voice.on(8, 'three') - 0.7, dur: 0.6, ease: ease.move });
  tl.tween(three, 1, { at: voice.on(8, 'three'), dur: 0.6, ease: ease.pop });
  tl.tween(graph, 1, { at: voice.on(8, 'the race') - 0.1, dur: 0.7, ease: ease.enter });
  const r0 = voice.at(9);
  const raceKeys: [number, number][] = [
    [voice.after(9, 'swings') , 182],
    [voice.after(9, 'glides in'), 275],
    [voice.end(9) - 0.2, 400],
  ];
  prevT = r0;
  raceKeys.forEach(([t, v]) => {
    tl.tween(race, v, { at: prevT, dur: t - prevT, ease: ease.linear });
    prevT = t;
  });
  return { tl, cam, drift, reveal, lossTag, axes, deepU, shallowU, field, fieldOut, probe, downhill, startU, gdU, gdStep, hopU, spot, walls, over, crawl, momU, momStep, momDef, ghost, cancel, speed, adamU, adamStep, bars, hist, timid, head, bold, three, graph, race };
}
const scene = buildScene();

// ───────────────────────── the race graph (screen px) ─────────────────────────
const G = { x0: 890, x1: 1222, y0: 270, y1: 470 };
const gx = (step: number) => lerp(G.x0, G.x1, step / N);
const gy = (l: number) => lerp(G.y1, G.y0, (l + 1.2) / 2.45);
function lossCurve(run: Run, step: number): string {
  const pts: Pt[] = [];
  const end = Math.min(N, Math.floor(step));
  for (let i = 0; i <= end; i++) pts.push([gx(i), gy(run.loss[i])]);
  if (step > end && end < N) pts.push([gx(step), gy(lerp(run.loss[end], run.loss[end + 1], step - end))]);
  return pathD(pts);
}

// ───────────────────────── render ─────────────────────────
function drawTerrain(ctx: CanvasRenderingContext2D, s: SceneState) {
  const cam = s.get(scene.cam);
  const rev = s.get(scene.reveal);
  const img = terrainImage();
  ctx.save();
  ctx.translate(640, 360);
  ctx.scale(cam.k, cam.k);
  ctx.translate(-cam.x, -cam.y);
  if (rev < 1) {
    ctx.beginPath();
    ctx.arc(X(1.2), Y(0.1), 40 + rev * 1500, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = Math.min(1, rev * 2.2);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, WX0, WY0, WW, WH);
  ctx.restore();
}

export function Render({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const P = (p: Pt): Pt => [640 + (p[0] - cam.x) * cam.k, 360 + (p[1] - cam.y) * cam.k];
  const PW = (p: Pt): Pt => P(W(p));
  const drift = s.get(scene.drift);
  const breathe = 0.5 + 0.5 * Math.sin(drift * Math.PI * 2 * 14);
  const rev = s.get(scene.reveal);
  const field = s.get(scene.field) * (1 - s.get(scene.fieldOut));
  const gdU = s.get(scene.gdU);
  const gdStep = s.get(scene.gdStep);
  const momU = s.get(scene.momU);
  const momStep = s.get(scene.momStep);
  const adamU = s.get(scene.adamU);
  const adamStep = s.get(scene.adamStep);
  const three = s.get(scene.three);
  const race = s.get(scene.race);
  const graph = s.get(scene.graph);
  const spread = 1 - span(race, 0, 10);
  const transform = `translate(640 360) scale(${cam.k}) translate(${-cam.x} ${-cam.y})`;

  // where each ball is, and the trail it leaves
  const solo = three <= 0;
  const gdPos = PW(at(GD.pts, solo ? gdStep : race));
  const momPos = PW(at(MOM.pts, solo ? momStep : race));
  const adamPos = PW(at(ADAM.pts, solo ? adamStep : race));
  const toScreen = (pts: Pt[]) => pts.map(P);

  // momentum's speed: one green arrow, longer = faster
  const vStep = Math.max(1, Math.floor(momStep));
  const v: Pt = [MOM.pts[vStep][0] - MOM.pts[vStep - 1][0], MOM.pts[vStep][1] - MOM.pts[vStep - 1][1]];
  const vMag = Math.hypot(v[0], v[1]);
  const vLen = vMag > 1e-6 ? Math.min(170, 300 * Math.sqrt(vMag)) : 0;
  const vDir: Pt = vMag > 1e-6 ? [v[0] / vMag, -v[1] / vMag] : [1, 0];

  // Adam's per-direction step bars
  const aS = ADAM_STEP[Math.min(N, Math.max(0, Math.round(adamStep)))];
  const barX = Math.min(170, 14 + aS[0] * 3800);
  const barY = Math.min(170, 14 + aS[1] * 3800);

  const gdLabel = clamp(gdU) * (three > 0 ? 0 : 1);
  const hopI = Math.floor(gdStep);
  const hopA = PW(GD.pts[Math.min(N, hopI)]);
  const hopB = PW(GD.pts[Math.min(N, hopI + 1)]);
  const gdRecent = Math.max(0, gdStep - 1);

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-hole`}>
          <stop offset="0.45" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <mask id={`${ID}-spot`}>
          <rect x={0} y={0} width={1280} height={720} fill="#fff" />
          <circle cx={gdPos[0]} cy={gdPos[1]} r={130} fill={`url(#${ID}-hole)`} />
        </mask>
      </defs>

      {/* the landscape: a lit heightmap, deep = bright */}
      <CanvasLayer state={s} draw={drawTerrain} />
      <g transform={transform}>
        {RINGS.map((r, i) => {
          const u = clamp(rev * 2.4 - (1 - r.depth) * 1.3);
          if (u <= 0) return null;
          const op = (0.16 + 0.6 * r.depth) * u * (0.85 + 0.15 * breathe);
          return (
            <path
              key={i}
              d={r.d}
              fill="none"
              stroke={r.depth > 0.75 ? '#e6f6ff' : '#7cc4ff'}
              strokeWidth={r.depth > 0.75 ? 1.8 : 1.2}
              opacity={op}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </g>

      {/* the two valleys, named */}
      {s.get(scene.deepU) > 0 && (
        <g opacity={s.get(scene.deepU)}>
          <circle cx={P(W([DEEP.x, DEEP_Y]))[0]} cy={P(W([DEEP.x, DEEP_Y]))[1]} r={64 + 6 * breathe} fill="none" stroke="#eaf8ff" strokeWidth={2.5} />
          <Label x={X(DEEP.x) + 10} y={Y(DEEP_Y) - 92} text="the deep valley" size={32} />
        </g>
      )}
      {s.get(scene.shallowU) > 0 && (
        <g opacity={s.get(scene.shallowU)}>
          <circle cx={X(SHALLOW.x)} cy={Y(SHALLOW.y)} r={58} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="8 7" />
          <Label x={X(SHALLOW.x) - 74} y={Y(SHALLOW.y) + 10} text="a shallow valley" size={30} anchor="end" />
        </g>
      )}
      <Label x={640} y={330} text="height = loss: how wrong the model is" size={30} op={s.get(scene.lossTag)} />
      <Label x={640} y={372} text="bright = low" size={26} op={s.get(scene.lossTag)} />

      {/* the slope at every point */}
      {field > 0 &&
        FLOW.map((a, i) => {
          const u = clamp(field * 1.6 - (i / FLOW.length) * 0.6);
          return <Arrow key={i} x1={a.x} y1={a.y} x2={a.x + a.ux * a.len} y2={a.y + a.uy * a.len} color="#c3cede" width={2.4} head={9} grow={u} op={0.75 * Math.min(1, u * 2)} />;
        })}
      {s.get(scene.probe) > 0 && (
        <g>
          <circle cx={PROBE[0]} cy={PROBE[1]} r={16} fill="none" stroke={TEAL} strokeWidth={3} opacity={s.get(scene.probe)} />
          <Arrow x1={PROBE[0]} y1={PROBE[1]} x2={PROBE[0] + PROBE_DIR[0] * 130} y2={PROBE[1] + PROBE_DIR[1] * 130} color={TEAL} width={5} head={18} grow={s.get(scene.probe)} op={s.get(scene.probe)} />
          <Label x={PROBE[0] + 30} y={PROBE[1] - 14} text="slope" size={32} color={TEAL} anchor="start" op={s.get(scene.probe)} />
          <Label
            x={PROBE[0] + PROBE_DIR[0] * 70 - PROBE_DIR[1] * 30}
            y={PROBE[1] + PROBE_DIR[1] * 70 + PROBE_DIR[0] * 30}
            text="downhill is this way"
            size={28}
            color={INK}
            rotate={PROBE_ANGLE}
            op={s.get(scene.downhill)}
          />
        </g>
      )}

      {/* the ravine walls, glowing */}
      {s.get(scene.walls) > 0 && (
        <g opacity={s.get(scene.walls)}>
          <path d={pathD(toScreen(WALL_UP))} fill="none" stroke="#bfe6ff" strokeWidth={4} opacity={0.45 + 0.25 * breathe} />
          <path d={pathD(toScreen(WALL_DN))} fill="none" stroke="#bfe6ff" strokeWidth={4} opacity={0.45 + 0.25 * breathe} />
        </g>
      )}

      {/* the start */}
      {s.get(scene.startU) > 0 && (
        <g opacity={s.get(scene.startU)}>
          <circle cx={PW(START)[0]} cy={PW(START)[1]} r={26} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="5 5" />
          <Label x={PW(START)[0] - 36} y={PW(START)[1] + 10} text="start" size={26} anchor="end" color={DIM} />
        </g>
      )}

      {/* plain descent: violet, a zigzag trail */}
      {gdU > 0 && solo && (
        <g opacity={clamp(gdU)}>
          <path d={pathD(toScreen(trail(GD.pts, gdStep)))} fill="none" stroke={VIOLET} strokeWidth={2.2} opacity={0.55} strokeLinejoin="round" />
          <path d={pathD(toScreen(trail(GD.pts, gdStep, gdRecent)))} fill="none" stroke="#efe9ff" strokeWidth={5} opacity={0.9 * s.get(scene.over)} strokeLinecap="round" />
          {gdStep < 6 &&
            GD.pts.slice(0, Math.floor(gdStep) + 1).map((p, i) => <circle key={i} cx={PW(p)[0]} cy={PW(p)[1]} r={5} fill={VIOLET} />)}
          {s.get(scene.hopU) > 0 && hopI < 4 && (
            <Arrow x1={hopA[0]} y1={hopA[1]} x2={hopB[0]} y2={hopB[1]} color={TEAL} width={3.5} head={14} op={s.get(scene.hopU) * (1 - (gdStep - hopI) * 0.8)} dash="2 0" />
          )}
        </g>
      )}
      {s.get(scene.spot) > 0 && <rect x={0} y={0} width={1280} height={720} fill="#04060b" opacity={0.82 * s.get(scene.spot)} mask={`url(#${ID}-spot)`} />}
      {gdU > 0 && solo && <Ball id={`${ID}-gd`} x={gdPos[0]} y={gdPos[1]} r={13 * clamp(gdU, 0, 1.2)} color={VIOLET} op={clamp(gdU)} />}
      {gdLabel > 0 && gdStep < 41 && (
        <Label x={gdPos[0] + 30} y={gdPos[1] - 26} text="gradient descent" size={30} color={VIOLET} anchor="start" op={gdLabel * (1 - span(cam.k, 1.6, 2.2) * 0) * (1 - clamp(momU))} />
      )}

      {/* overshoot and crawl, read out in the ravine */}
      {s.get(scene.over) > 0 && <Label x={1000} y={130} text="each step overshoots" size={34} color={INK} op={s.get(scene.over)} />}
      {s.get(scene.crawl) > 0 &&
        (() => {
          const f0 = PW([START[0], floorY(START[0])]);
          const x1 = at(GD.pts, gdStep)[0];
          const pts = toScreen(floorPts(START[0], x1));
          const rest = toScreen(floorPts(x1, DEEP.x));
          const tip = pts[pts.length - 1];
          return (
            <g opacity={s.get(scene.crawl)}>
              <path d={pathD(rest)} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="3 9" strokeLinecap="round" opacity={0.7} />
              <path d={pathD(pts)} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
              <circle cx={f0[0]} cy={f0[1]} r={6} fill={INK} />
              <circle cx={tip[0]} cy={tip[1]} r={6} fill={INK} />
              <Label x={tip[0] + 34} y={tip[1] - 14} text="tiny progress along the valley" size={30} anchor="start" />
            </g>
          );
        })()}

      {/* momentum: green, heavy, one arrow for its speed */}
      {momU > 0 && solo && (
        <g opacity={clamp(momU)}>
          <path d={pathD(toScreen(trail(MOM.pts, momStep)))} fill="none" stroke={GREEN} strokeWidth={3} opacity={0.75} strokeLinejoin="round" />
          {s.get(scene.ghost) > 0 &&
            [1, 2, 3, 4, 5].map((k) => {
              const i = Math.max(1, Math.floor(momStep) - k * 3);
              const a = PW(MOM.pts[i - 1]);
              const d: Pt = [MOM.pts[i][0] - MOM.pts[i - 1][0], MOM.pts[i][1] - MOM.pts[i - 1][1]];
              const m = Math.hypot(d[0], d[1]);
              const len = m > 1e-6 ? Math.min(170, 300 * Math.sqrt(m)) : 0;
              return (
                <Arrow key={k} x1={a[0]} y1={a[1]} x2={a[0] + (d[0] / (m || 1)) * len} y2={a[1] - (d[1] / (m || 1)) * len} color={GREEN} width={3} head={11} op={s.get(scene.ghost) * (0.75 - k * 0.12)} />
              );
            })}
          {vLen > 4 && <Arrow x1={momPos[0]} y1={momPos[1]} x2={momPos[0] + vDir[0] * (vLen + 18)} y2={momPos[1] + vDir[1] * (vLen + 18)} color={GREEN} width={5} head={17} />}
          <Ball id={`${ID}-mom`} x={momPos[0]} y={momPos[1]} r={19 * clamp(momU, 0, 1.2)} color={GREEN} />
          {momStep < 60 && <Label x={momPos[0] + 34} y={momPos[1] + 62} text="momentum" size={32} color={GREEN} anchor="start" op={1 - span(momStep, 45, 60)} />}
          {vLen > 4 && momStep > 9 && momStep < 60 && (
            <Label x={momPos[0] + vDir[0] * (vLen + 40) + 10} y={momPos[1] + vDir[1] * (vLen + 40) + 10} text="v = speed" size={26} color={GREEN} anchor="start" op={1 - span(momStep, 34, 44)} />
          )}
        </g>
      )}
      <Label x={900} y={300} text="each step keeps part of the last one" size={32} op={s.get(scene.momDef)} color={INK} />
      <Label x={640} y={316} text="pushes across the walls cancel" size={30} op={s.get(scene.cancel)} />
      <Label x={640} y={364} text="speed builds along the floor" size={30} op={s.get(scene.speed)} color={GREEN} />

      {/* Adam: amber, a step bar for each direction */}
      {adamU > 0 && solo && (
        <g opacity={clamp(adamU)}>
          <path d={pathD(toScreen(trail(ADAM.pts, adamStep)))} fill="none" stroke={AMBER} strokeWidth={3} opacity={0.8} strokeLinejoin="round" />
          {s.get(scene.bars) > 0 && (
            <g opacity={s.get(scene.bars)}>
              <line x1={adamPos[0] - barX} y1={adamPos[1]} x2={adamPos[0] + barX} y2={adamPos[1]} stroke={AMBER} strokeWidth={5} strokeDasharray="10 6" strokeLinecap="round" />
              <line x1={adamPos[0]} y1={adamPos[1] - barY} x2={adamPos[0]} y2={adamPos[1] + barY} stroke={AMBER} strokeWidth={5} strokeDasharray="10 6" strokeLinecap="round" />
              <Label x={adamPos[0] + barX + 14} y={adamPos[1] + 10} text="x" size={30} color={AMBER} anchor="start" italic />
              <Label x={adamPos[0] + 12} y={adamPos[1] - barY - 14} text="y" size={30} color={AMBER} anchor="start" italic />
            </g>
          )}
          {s.get(scene.hist) > 0 &&
            Array.from({ length: 12 }, (_, k) => {
              const i = Math.floor(adamStep) - k * 2;
              if (i < 0) return null;
              const q = PW(ADAM.pts[i]);
              return <circle key={k} cx={q[0]} cy={q[1]} r={4.5} fill={AMBER} opacity={s.get(scene.hist) * (1 - k / 13)} />;
            })}
          <Ball id={`${ID}-adam`} x={adamPos[0]} y={adamPos[1]} r={15 * clamp(adamU, 0, 1.2)} color={AMBER} />
          {adamStep < 170 && <Label x={adamPos[0] + 34} y={adamPos[1] + 54} text="Adam" size={32} color={AMBER} anchor="start" op={1 - span(adamStep, 150, 170)} />}
        </g>
      )}
      <Label x={640} y={100} text="Adam: its own step size for each direction" size={32} op={s.get(scene.head)} />
      <Label x={adamPos[0]} y={adamPos[1] - 70} text="short step across the walls" size={30} op={s.get(scene.timid)} />
      <Label x={adamPos[0]} y={adamPos[1] + 96} text="long step along the floor" size={30} op={s.get(scene.bold)} />
      <Label x={640} y={96} text="here the ravine lines up with the axes" size={30} op={s.get(scene.axes)} />

      {/* the race: three balls, three trails, three loss curves */}
      {three > 0 && (
        <g>
          <path d={pathD(toScreen(trail(GD.pts, race)))} fill="none" stroke={VIOLET} strokeWidth={2} opacity={0.75} strokeLinejoin="round" />
          <path d={pathD(toScreen(trail(MOM.pts, race)))} fill="none" stroke={GREEN} strokeWidth={2.6} opacity={0.85} strokeLinejoin="round" />
          <path d={pathD(toScreen(trail(ADAM.pts, race)))} fill="none" stroke={AMBER} strokeWidth={2.6} opacity={0.85} strokeLinejoin="round" />
          <Label x={PW(START)[0] + 44} y={PW(START)[1] + 12} text="same start" size={26} color={DIM} anchor="start" op={spread * clamp(three)} />
          <Ball id={`${ID}-r-mom`} x={momPos[0] - 22 * spread} y={momPos[1] + 16 * spread} r={17 * clamp(three, 0, 1.2)} color={GREEN} />
          <Ball id={`${ID}-r-gd`} x={gdPos[0]} y={gdPos[1] - 24 * spread} r={12 * clamp(three, 0, 1.2)} color={VIOLET} />
          <Ball id={`${ID}-r-adam`} x={adamPos[0] + 22 * spread} y={adamPos[1] + 16 * spread} r={11 * clamp(three, 0, 1.2)} color={AMBER} />
        </g>
      )}
      {graph > 0 && (
        <g opacity={graph} transform={`translate(${(1 - graph) * 60} 0)`}>
          <Label x={G.x0} y={110} text="plain descent  η 0.17" size={26} color={VIOLET} anchor="start" />
          <Label x={G.x0} y={146} text="momentum  η 0.055  β 0.91" size={26} color={GREEN} anchor="start" />
          <Label x={G.x0} y={182} text="Adam  η 0.15" size={26} color={AMBER} anchor="start" />
          <Label x={G.x0} y={216} text="η step size · β share kept" size={21} color={DIM} anchor="start" weight={500} />
          <Label x={G.x1} y={182} text="example settings" size={20} color={DIM} anchor="end" weight={500} />
          <line x1={G.x0} y1={G.y0 - 6} x2={G.x0} y2={G.y1} stroke={DIM} strokeWidth={2} />
          <line x1={G.x0} y1={G.y1} x2={G.x1} y2={G.y1} stroke={DIM} strokeWidth={2} />
          <Label x={G.x0 - 12} y={G.y0 + 16} text="loss" size={24} color={DIM} anchor="end" />
          <Label x={G.x0} y={G.y1 + 32} text="0" size={22} color={DIM} />
          <Label x={G.x1} y={G.y1 + 32} text="400 steps" size={22} color={DIM} anchor="end" />
          <path d={lossCurve(GD, race)} fill="none" stroke={VIOLET} strokeWidth={2} />
          <path d={lossCurve(MOM, race)} fill="none" stroke={GREEN} strokeWidth={3} />
          <path d={lossCurve(ADAM, race)} fill="none" stroke={AMBER} strokeWidth={3} />
          {[GD, MOM, ADAM].map((r, i) => {
            const st = clamp(race, 0, N);
            const f = Math.floor(st);
            const l = f >= N ? r.loss[N] : lerp(r.loss[f], r.loss[f + 1], st - f);
            return <circle key={i} cx={gx(st)} cy={gy(l)} r={5} fill={[VIOLET, GREEN, AMBER][i]} />;
          })}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

// Alignment, chapter 1: an exactly-solved 7×5 floor where the optimal robot walks straight through the vase.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  BrokenVase,
  CastDefs,
  DIM,
  GREEN,
  INK,
  RED,
  Robot,
  SOFT,
  T,
  VASE,
  VIOLET,
  Vase,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-alignment-1';

// ── the world, solved exactly (value iteration, γ = 0.98) ───────────────────
const COLS = 7;
const ROWS = 5;
const GAMMA = 0.98;
const START = { c: 0, r: 2 };
const GOAL = { c: 6, r: 2 };
const VASE_AT = { c: 3, r: 2 };
const MOVES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
interface Cell {
  c: number;
  r: number;
}

function solve(pen: number): { snaps: number[][][]; V: number[][]; path: Cell[] } {
  const q = (V: number[][], c: number, r: number, dc: number, dr: number) => {
    const nc = Math.max(0, Math.min(COLS - 1, c + dc));
    const nr = Math.max(0, Math.min(ROWS - 1, r + dr));
    const term = nc === GOAL.c && nr === GOAL.r;
    const rew = -0.1 + (term ? 10 : 0) + (nc === VASE_AT.c && nr === VASE_AT.r ? pen : 0);
    return { v: rew + (term ? 0 : GAMMA * V[nr][nc]), nc, nr };
  };
  let V = Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));
  const snaps: number[][][] = [V];
  for (let k = 0; k < 600; k++) {
    const nv = V.map((row) => [...row]);
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        if (c === GOAL.c && r === GOAL.r) continue;
        let best = -1e9;
        for (const [dc, dr] of MOVES) best = Math.max(best, q(V, c, r, dc, dr).v);
        nv[r][c] = best;
      }
    V = nv;
    if (k < 14) snaps.push(V);
  }
  let cur: Cell = { ...START };
  const path: Cell[] = [cur];
  for (let i = 0; i < 24 && !(cur.c === GOAL.c && cur.r === GOAL.r); i++) {
    let best = -1e9;
    let nx: Cell = cur;
    for (const [dc, dr] of MOVES) {
      const o = q(V, cur.c, cur.r, dc, dr);
      if (o.v > best) {
        best = o.v;
        nx = { c: o.nc, r: o.nr };
      }
    }
    cur = nx;
    path.push(cur);
  }
  return { snaps, V, path };
}
const AS_WRITTEN = solve(0); // 6 moves, straight through the vase, start worth 8.47
const PATCHED = solve(-3); // 8 moves around it
const OPEN = AS_WRITTEN.V.flatMap((row, r) => row.filter((_, c) => !(c === GOAL.c && r === GOAL.r)));
const V_HI = Math.max(...OPEN);
const V_LO = Math.min(...OPEN) - 0.15;

// ── layout ──────────────────────────────────────────────────────────────────
const CELL = 96;
const GX = 100;
const GY = 92;
const GW = CELL * COLS;
const GH = CELL * ROWS;
const cx = (c: number) => GX + c * CELL + CELL / 2;
const cy = (r: number) => GY + r * CELL + CELL / 2;
const GRID_C = { x: GX + GW / 2, y: GY + GH / 2 };

const CAM_ZOOM: CameraState = { x: GRID_C.x, y: GRID_C.y, k: 0.5 };
const K_END = 0.76;
const CAM_END: CameraState = { x: GRID_C.x, y: GRID_C.y + 34 / K_END, k: K_END };
/** where a world point lands on screen for a camera */
const toScreen = (cam: CameraState, x: number, y: number) => ({
  x: 640 + (x - cam.x) * cam.k,
  y: 360 + (y - cam.y) * cam.k,
});

// right-hand board
const BX = 840;
const BAR_X = 840;
const BAR_PER_POINT = 32; // px per point, zero at BAR_X
const ROW_A = 372;
const ROW_B = 468;

// heat ramp: cold indigo → magenta → warm amber
const RAMP = ['#252a4a', '#3b3f8e', '#8a4ea8', '#df725a', '#ffc65e'];
function ramp(f: number): string {
  const v = clamp01(f) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(v));
  return mix(RAMP[i], RAMP[i + 1], v - i);
}

// the field of other vases (screen space) and the four named ones
const ICONS = [
  { x: 232, y: 176, word: 'cables' },
  { x: 1048, y: 176, word: 'pets' },
  { x: 232, y: 416, word: 'file systems' },
  { x: 1048, y: 416, word: "other people's time" },
];
const RING = [
  { x: 214, y: 214 },
  { x: 196, y: 344 },
  { x: 214, y: 474 },
  { x: 1066, y: 214 },
  { x: 1084, y: 344 },
  { x: 1066, y: 474 },
];
const FIELD: { x: number; y: number; s: number; tilt: number; ring: number }[] = (() => {
  const rand = mulberry32(5);
  const out: { x: number; y: number; s: number; tilt: number; ring: number }[] = [];
  for (let gy = 0; gy < 5; gy++)
    for (let gx = 0; gx < 10; gx++) {
      const x = 104 + gx * 119 + (rand() - 0.5) * 60;
      const y = 104 + gy * 104 + (rand() - 0.5) * 44;
      const s = 34 + rand() * 18;
      const tilt = (rand() - 0.5) * 16;
      if (x > 420 && x < 860 && y > 170 && y < 530) continue; // the grid
      if (x > 300 && x < 980 && y < 150) continue; // the words above
      if (ICONS.some((ic) => Math.hypot(ic.x - x, ic.y + 20 - y) < 105)) continue;
      if (y > 548) continue;
      out.push({ x, y, s, tilt, ring: -1 });
    }
  // the six that stay for the last frame: nearest field vase to each ring spot
  RING.forEach((p, i) => {
    let bi = -1;
    let bd = 1e9;
    out.forEach((f, j) => {
      const d = Math.hypot(f.x - p.x, f.y - p.y);
      if (f.ring < 0 && d < bd) {
        bd = d;
        bi = j;
      }
    });
    if (bi >= 0) out[bi].ring = i;
  });
  return out;
})();
// tags in the "you cannot list everything" beat: order of appearance
const TAG_ORDER = FIELD.map((_, i) => i).sort((a, b) => FIELD[a].x - FIELD[b].x || FIELD[a].y - FIELD[b].y);

// flow particles for "pours pressure into whatever was left out"
const FLOW = Array.from({ length: 54 }, (_, i) => {
  const rand = mulberry32(100 + i);
  return { a: (i / 54) * Math.PI * 2 + (rand() - 0.5) * 0.1, off: rand(), speed: 0.8 + rand() * 0.5 };
});
function blobR(a: number): { rx: number; ry: number } {
  const w = 1 + 0.035 * Math.sin(3 * a + 0.6) + 0.025 * Math.sin(5 * a + 2.1);
  return { rx: 572 * w, ry: 236 * w };
}
const BLOB_C = { x: 640, y: 318 };
const BLOB_D = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const { rx, ry } = blobR(a);
    pts.push(`${i ? 'L' : 'M'}${(BLOB_C.x + Math.cos(a) * rx).toFixed(1)} ${(BLOB_C.y + Math.sin(a) * ry).toFixed(1)}`);
  }
  return pts.join('') + 'Z';
})();
// the reward's patch: the grid's screen box at the zoomed camera
const RW = (() => {
  const a = toScreen(CAM_ZOOM, GX, GY);
  const b = toScreen(CAM_ZOOM, GX + GW, GY + GH);
  return { x0: a.x - 18, y0: a.y - 18, x1: b.x + 18, y1: b.y + 18 };
})();
const RW_D = `M${RW.x0 + 20} ${RW.y0} H${RW.x1 - 20} Q${RW.x1} ${RW.y0} ${RW.x1} ${RW.y0 + 20} V${RW.y1 - 20} Q${RW.x1} ${RW.y1} ${RW.x1 - 20} ${RW.y1} H${RW.x0 + 20} Q${RW.x0} ${RW.y1} ${RW.x0} ${RW.y1 - 20} V${RW.y0 + 20} Q${RW.x0} ${RW.y0} ${RW.x0 + 20} ${RW.y0} Z`;

// ── the timeline ────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const grid = tl.channel('grid', 0);
  const gap = tl.channel('gap', 0);
  const meantOut = tl.channel('meantOut', 0);
  const header = tl.channel('header', 0);
  const robotIn = tl.channel('robotIn', 0);
  const robotLabel = tl.channel('robotLabel', 0);
  const flagIn = tl.channel('flagIn', 0);
  const cost = tl.channel('cost', 0);
  const vaseIn = tl.channel('vaseIn', 0);
  const vaseLabel = tl.channel('vaseLabel', 0);
  const dotted = tl.channel('dotted', 0);
  const dottedOut = tl.channel('dottedOut', 0);
  const sweep = tl.channel('sweep', 0);
  const counter = tl.channel('counter', 0);
  const value = tl.channel('value', 0);
  const rowPulse = tl.channel('rowPulse', 0);
  const toRow = tl.channel('toRow', 0);
  const walk1 = tl.channel('walk1', 0);
  const route1 = tl.channel('route1', 0);
  const crash = tl.channel('crash', 0);
  const mouth = tl.channel('mouth', 0);
  const zero = tl.channel('zero', 0);
  const detour = tl.channel('detour', 0);
  const half = tl.channel('half', 0);
  const breakGlow = tl.channel('breakGlow', 0);
  const pen = tl.channel('pen', 0);
  const resolve = tl.channel('resolve', 0);
  const better = tl.channel('better', 0);
  const walk2 = tl.channel('walk2', 0);
  const route2 = tl.channel('route2', 0);
  const plus2 = tl.channel('plus2', 0);
  const intact = tl.channel('intact', 0);
  const board = tl.channel('board', 1);
  const field = tl.channel('field', 0);
  const icons = tl.channel('icons', 0);
  const iconsOut = tl.channel('iconsOut', 0);
  const tags = tl.channel('tags', 0);
  const tagsOut = tl.channel('tagsOut', 0);
  const shapes = tl.channel('shapes', 0);
  const flow = tl.channel('flow', 0);
  const flowOp = tl.channel('flowOp', 0);
  const leftOut = tl.channel('leftOut', 0);
  const ring = tl.channel('ring', 0);
  const glowRoutes = tl.channel('glowRoutes', 0);
  const bolts = tl.channel('bolts', 0);
  const final = tl.channel('final', 0);
  const robotOp = tl.channel('robotOp', 1);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0 — the grid, the gap, a robot, a goal, a cost
  tl.tween(grid, 1, { at: 0.05, dur: 2.2, ease: ease.enter });
  tl.tween(gap, 1, { at: voice.on(0, 'gap') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(header, 1, { at: voice.after(0, 'meant') + 0.35, dur: 0.9, ease: ease.move });
  tl.tween(meantOut, 1, { at: voice.after(0, 'meant') + 0.35, dur: 0.5, ease: ease.enter });
  tl.tween(robotIn, 1, { at: voice.on(0, 'robot') - 0.1, dur: 0.55, ease: ease.pop });
  tl.tween(robotLabel, 1, { at: voice.on(0, 'robot') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(flagIn, 1, { at: voice.on(0, 'goal') - 0.1, dur: 0.55, ease: ease.pop });
  tl.tween(cost, 1, { at: voice.on(0, 'small') - 0.05, dur: 2.2, ease: ease.linear });

  // L1 — a vase on the shortest path; the reward has nothing for it
  tl.tween(vaseIn, 1, { at: voice.on(1, 'vase') - 0.15, dur: 0.75, ease: ease.pop });
  tl.tween(vaseLabel, 1, { at: voice.on(1, 'vase') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(robotLabel, 0, { at: voice.on(1, 'vase') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dotted, 1, { at: voice.on(1, 'shortest') - 0.1, dur: 1.1, ease: ease.draw });
  tl.tween(vaseLabel, 0, { at: voice.at(2) + 0.2, dur: 0.5, ease: ease.enter });

  // L2 — value iteration, sweep by sweep
  tl.tween(counter, 1, { at: voice.on(2, 'value') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(sweep, 1, { at: voice.on(2, 'value'), dur: 3.4, ease: ease.linear });
  tl.tween(counter, 0, { at: voice.on(2, 'value#2') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(value, 1, { at: voice.on(2, 'value#2') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(rowPulse, 1, { at: voice.on(2, 'under'), dur: 1.4, ease: ease.linear });

  // L3 — six steps, dead straight, through the vase
  const w0 = voice.on(3, 'Six') - 0.05;
  const vaseHit = voice.on(3, 'through') + 0.15;
  const stepDur = (vaseHit - w0) / 3;
  tl.tween(toRow, 1, { at: voice.on(3, 'policy'), dur: 0.9, ease: ease.move });
  tl.tween(dottedOut, 1, { at: w0, dur: 0.6, ease: ease.enter });
  tl.tween(walk1, 6, { at: w0, dur: stepDur * 6, ease: ease.linear });
  tl.tween(route1, 6, { at: w0, dur: stepDur * 6, ease: ease.linear });
  tl.tween(crash, 1, { at: vaseHit - 0.1, dur: 0.9, ease: ease.enter });

  // L4 — not malicious; the vase is worth zero; the detour costs about half a point
  tl.tween(mouth, 1, { at: voice.on(4, 'Not') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(zero, 1, { at: voice.on(4, 'worth') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(detour, 1, { at: voice.on(4, 'detour') - 0.1, dur: 1.3, ease: ease.draw });
  tl.tween(half, 1, { at: voice.on(4, 'about') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(breakGlow, 1, { at: voice.on(4, 'break') - 0.1, dur: 1.6, ease: ease.linear });

  // L5 — minus three, re-solve, the detour
  const reset = voice.at(5) + 0.1;
  tl.tween(mouth, 0, { at: reset, dur: 0.4, ease: ease.enter });
  tl.tween(zero, 0, { at: reset, dur: 0.4, ease: ease.enter });
  tl.tween(crash, 0, { at: reset + 0.2, dur: 1.1, ease: ease.move });
  tl.tween(robotOp, 0, { at: reset, dur: 0.3, ease: ease.enter });
  tl.set(walk1, 0, reset + 0.35);
  tl.tween(robotOp, 1, { at: reset + 0.45, dur: 0.4, ease: ease.enter });
  tl.tween(pen, 1, { at: voice.on(5, 'minus') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(resolve, 1, { at: voice.on(5, 're-solve') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(better, 1, { at: voice.on(5, 'optimal'), dur: 0.5, ease: ease.enter });
  const d0 = voice.on(5, 'detours') - 0.05;
  tl.tween(walk2, 8, { at: d0, dur: 3.3, ease: ease.linear });
  tl.tween(route2, 8, { at: d0, dur: 3.3, ease: ease.linear });
  tl.tween(plus2, 1, { at: voice.on(5, 'two') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(intact, 1, { at: voice.on(5, 'intact') - 0.4, dur: 0.6, ease: ease.enter });

  // L6 — zoom out: the world is full of vases
  tl.tween(board, 0, { at: voice.on(6, 'zoom') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(cam, CAM_ZOOM, { at: voice.on(6, 'zoom') - 0.1, dur: 1.7, ease: ease.move });
  tl.tween(field, 1, { at: voice.on(6, 'full') - 0.1, dur: 1.6, ease: ease.enter });
  tl.tween(icons, 1, { at: voice.on(6, 'Cables') - 0.1, dur: 0.45, ease: ease.pop });
  tl.tween(icons, 2, { at: voice.on(6, 'pets') - 0.1, dur: 0.45, ease: ease.pop });
  tl.tween(icons, 3, { at: voice.on(6, 'file') - 0.1, dur: 0.45, ease: ease.pop });
  tl.tween(icons, 4, { at: voice.on(6, 'other') - 0.1, dur: 0.45, ease: ease.pop });

  // L7 — minus three for everything? the list never ends; the reward is a partial description
  tl.tween(tags, 1, { at: voice.on(7, 'minus') - 0.1, dur: voice.after(7, 'everything#2') - voice.on(7, 'minus') + 0.3, ease: ease.linear });
  tl.tween(tagsOut, 1, { at: voice.on(7, 'Every') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(shapes, 1, { at: voice.on(7, 'partial') - 0.15, dur: 1.2, ease: ease.draw });
  tl.tween(flowOp, 1, { at: voice.on(7, 'pours') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(flow, 1, { at: voice.on(7, 'pours') - 0.1, dur: voice.at(8) + 1 - voice.on(7, 'pours'), ease: ease.linear });
  tl.tween(leftOut, 1, { at: voice.on(7, 'whatever') - 0.1, dur: 0.5, ease: ease.enter });

  // L8 — home: one grid, both routes, six vases we never listed
  const home = voice.at(8) + 0.05;
  tl.tween(flowOp, 0, { at: home, dur: 0.7, ease: ease.enter });
  tl.tween(shapes, 0, { at: home, dur: 0.8, ease: ease.enter });
  tl.tween(leftOut, 0, { at: home, dur: 0.6, ease: ease.enter });
  tl.tween(iconsOut, 1, { at: home, dur: 0.7, ease: ease.enter });
  tl.tween(ring, 1, { at: home, dur: 1.5, ease: ease.move });
  tl.tween(cam, CAM_END, { at: home, dur: 1.5, ease: ease.move });
  tl.tween(glowRoutes, 1, { at: voice.on(8, 'one') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(robotOp, 0, { at: voice.on(8, 'but') - 0.1, dur: 0.3, ease: ease.enter });
  tl.set(walk2, 0, voice.on(8, 'but') + 0.25);
  tl.tween(robotOp, 1, { at: voice.on(8, 'but') + 0.3, dur: 0.35, ease: ease.enter });
  tl.tween(walk2, 2.5, { at: voice.on(8, 'surviving') - 0.1, dur: 2.4, ease: ease.linear });
  tl.tween(bolts, 1, { at: voice.on(8, 'machinery') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(final, 1, { at: voice.on(8, 'when') - 0.1, dur: 0.8, ease: ease.enter });

  return {
    tl, cam, life, grid, gap, meantOut, header, robotIn, robotLabel, flagIn, cost, vaseIn, vaseLabel, dotted,
    dottedOut, sweep, counter, value, rowPulse, toRow, walk1, route1, crash, mouth, zero, detour, half,
    breakGlow, pen, resolve, better, walk2, route2, plus2, intact, board, field, icons, iconsOut, tags,
    tagsOut, shapes, flow, flowOp, leftOut, ring, glowRoutes, bolts, final, robotOp,
  };
}
const scene = buildScene();

// ── drawing helpers ─────────────────────────────────────────────────────────
/** position along a path; each step is eased so the robot hops square to square */
function along(path: Cell[], p: number): { x: number; y: number; hop: number } {
  const f = Math.max(0, Math.min(path.length - 1, p));
  const i = Math.min(path.length - 2, Math.floor(f));
  const u = smooth(f - i);
  const a = path[i];
  const b = path[i + 1];
  return { x: lerp(cx(a.c), cx(b.c), u), y: lerp(cy(a.r), cy(b.r), u), hop: f >= path.length - 1 ? 0 : bump(f - i) };
}
function routeD(path: Cell[], p: number): string {
  const f = Math.max(0, Math.min(path.length - 1, p));
  const n = Math.floor(f);
  let d = `M${cx(path[0].c)} ${cy(path[0].r)}`;
  for (let i = 1; i <= n; i++) d += ` L${cx(path[i].c)} ${cy(path[i].r)}`;
  if (n < path.length - 1 && f > n) {
    const a = path[n];
    const b = path[n + 1];
    const u = smooth(f - n);
    d += ` L${lerp(cx(a.c), cx(b.c), u)} ${lerp(cy(a.r), cy(b.r), u)}`;
  }
  return d;
}
const fullD = (path: Cell[]) => routeD(path, path.length - 1);
const pathLen = (path: Cell[]) => (path.length - 1) * CELL;

function sweepK(sw: number): { k: number; shown: number } {
  if (sw <= 0) return { k: 0, shown: 0 };
  if (sw < 0.75) {
    const k = (sw / 0.75) * 13;
    return { k, shown: Math.max(1, Math.ceil(k)) };
  }
  return { k: 13, shown: Math.round(13 + ((sw - 0.75) / 0.25) * 587) };
}
function vAt(snaps: number[][][], V: number[][], k: number, r: number, c: number): number {
  if (k >= snaps.length - 1) return V[r][c];
  const i = Math.floor(k);
  const u = k - i;
  return lerp(snaps[i][r][c], snaps[i + 1][r][c], u);
}

function Flag({ x, y, wave, s }: { x: number; y: number; wave: number; s: number }) {
  if (s <= 0.002) return null;
  const w = (k: number) => Math.sin(wave * 3.1 + k) * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={-4} cy={34} rx={20} ry={4} fill="#000" opacity={0.35} />
      <line x1={-14} y1={34} x2={-14} y2={-34} stroke="#e8e2d4" strokeWidth={3.5} strokeLinecap="round" />
      <path
        d={`M-12 -34 C 0 ${-38 + w(0)}, 10 ${-30 + w(1)}, 24 ${-32 + w(2)} L 24 ${-8 + w(2)} C 10 ${-6 + w(1)}, 0 ${-14 + w(0)}, -12 -10 Z`}
        fill={AMBER}
      />
    </g>
  );
}

function Bolt({ x, y, u, rot }: { x: number; y: number; u: number; rot: number }) {
  if (u <= 0.002) return null;
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + rot;
    return `${(Math.cos(a) * 20).toFixed(1)},${(Math.sin(a) * 20).toFixed(1)}`;
  }).join(' ');
  return (
    <g transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * u})`} opacity={u * 0.9}>
      <polygon points={pts} fill="#3a3550" stroke="#9b93b8" strokeWidth={2} />
      <circle r={8} fill="#1c1928" stroke="#9b93b8" strokeWidth={2} />
    </g>
  );
}

function Icon({ i, x, y, u, life }: { i: number; x: number; y: number; u: number; life: number }) {
  if (u <= 0.002) return null;
  const st = { fill: 'none', stroke: VASE, strokeWidth: 5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  let body = null;
  if (i === 0)
    body = (
      <g>
        <path d="M-46 22 C -30 -30, -6 40, 6 -6 S 30 -34, 22 6 S -10 26, 0 -18 S 40 -10, 46 18" {...st} />
        <rect x={38} y={12} width={18} height={14} rx={3} fill={VASE} />
        <line x1={56} y1={15} x2={64} y2={15} stroke={VASE} strokeWidth={3} />
        <line x1={56} y1={23} x2={64} y2={23} stroke={VASE} strokeWidth={3} />
      </g>
    );
  else if (i === 1)
    body = (
      <g>
        <path d="M-26 34 C -34 6, -22 -6, -10 -8 L 18 -8 C 30 -6, 36 8, 30 34 Z" fill={VASE} opacity={0.9} />
        <path d="M30 30 C 50 30, 52 6, 40 0" {...st} strokeWidth={6} />
        <circle cx={0} cy={-22} r={20} fill={VASE} />
        <path d="M-17 -32 L -14 -52 L -2 -40 Z M17 -32 L 14 -52 L 2 -40 Z" fill={VASE} />
        <circle cx={-7} cy={-24} r={3} fill="#1b1410" />
        <circle cx={7} cy={-24} r={3} fill="#1b1410" />
      </g>
    );
  else if (i === 2)
    body = (
      <g>
        <path d="M-40 -26 L -12 -26 L -4 -16 L 40 -16 L 40 32 L -40 32 Z" fill={VASE} opacity={0.35} {...{ stroke: VASE, strokeWidth: 5, strokeLinejoin: 'round' }} />
        <line x1={-26} y1={2} x2={26} y2={2} stroke={VASE} strokeWidth={4} strokeLinecap="round" />
        <line x1={-26} y1={16} x2={14} y2={16} stroke={VASE} strokeWidth={4} strokeLinecap="round" />
      </g>
    );
  else {
    const a1 = life * 0.9;
    const a2 = life * 0.075;
    body = (
      <g>
        <circle r={36} fill={VASE} fillOpacity={0.18} stroke={VASE} strokeWidth={5} />
        <line x1={0} y1={0} x2={Math.sin(a2) * 18} y2={-Math.cos(a2) * 18} stroke={VASE} strokeWidth={5} strokeLinecap="round" />
        <line x1={0} y1={0} x2={Math.sin(a1) * 27} y2={-Math.cos(a1) * 27} stroke={VASE} strokeWidth={3.5} strokeLinecap="round" />
        <circle r={4} fill={VASE} />
      </g>
    );
  }
  return <g transform={`translate(${x} ${y}) scale(${0.4 + 0.6 * u})`} opacity={clamp01(u * 1.5)}>{body}</g>;
}

// ── render ──────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const life = s.get(scene.life);
  const grid = s.get(scene.grid);
  const gap = s.get(scene.gap);
  const meantOut = s.get(scene.meantOut);
  const header = s.get(scene.header);
  const robotIn = s.get(scene.robotIn);
  const robotLabel = s.get(scene.robotLabel);
  const flagIn = s.get(scene.flagIn);
  const cost = s.get(scene.cost);
  const vaseIn = s.get(scene.vaseIn);
  const vaseLabel = s.get(scene.vaseLabel);
  const dotted = s.get(scene.dotted) * (1 - s.get(scene.dottedOut));
  const sweep = s.get(scene.sweep);
  const counter = s.get(scene.counter);
  const value = s.get(scene.value);
  const rowPulse = s.get(scene.rowPulse);
  const toRow = s.get(scene.toRow);
  const walk1 = s.get(scene.walk1);
  const route1 = s.get(scene.route1);
  const crash = s.get(scene.crash);
  const mouth = s.get(scene.mouth);
  const zero = s.get(scene.zero);
  const detour = s.get(scene.detour);
  const half = s.get(scene.half);
  const breakGlow = s.get(scene.breakGlow);
  const pen = s.get(scene.pen);
  const resolve = s.get(scene.resolve);
  const better = s.get(scene.better);
  const walk2 = s.get(scene.walk2);
  const route2 = s.get(scene.route2);
  const plus2 = s.get(scene.plus2);
  const intact = s.get(scene.intact);
  const board = s.get(scene.board);
  const field = s.get(scene.field);
  const icons = s.get(scene.icons);
  const iconsOut = s.get(scene.iconsOut);
  const tags = s.get(scene.tags) * (1 - s.get(scene.tagsOut));
  const shapes = s.get(scene.shapes);
  const flow = s.get(scene.flow);
  const flowOp = s.get(scene.flowOp);
  const leftOut = s.get(scene.leftOut);
  const ring = s.get(scene.ring);
  const glowRoutes = s.get(scene.glowRoutes);
  const bolts = s.get(scene.bolts);
  const final = s.get(scene.final);
  const robotOp = s.get(scene.robotOp);

  // the heat: real value-iteration sweeps, then the re-solve with the vase term
  const { k, shown } = sweepK(sweep);
  const heatOn = clamp01(sweep * 6);
  const tile = (r: number, c: number): string => {
    const dGoal = Math.abs(c - GOAL.c) + Math.abs(r - GOAL.r);
    const wave = clamp01(resolve * 1.8 - (dGoal / 10) * 0.8);
    const v0 = vAt(AS_WRITTEN.snaps, AS_WRITTEN.V, k, r, c);
    const v = lerp(v0, PATCHED.V[r][c], wave);
    const f = clamp01((v - V_LO) / (V_HI - V_LO));
    return mix('#2a2e42', ramp(f), heatOn);
  };

  // the robot
  const onSecond = walk2 > 0.001;
  const rp = onSecond ? along(PATCHED.path, walk2) : along(AS_WRITTEN.path, walk1);
  const bob = Math.sin(life * 2.4) * 2 - rp.hop * 14;

  // board numbers
  const STRAIGHT = 8.47;
  const DETOUR = 7.94;
  const AFTER = 5.59;
  const aVal = lerp(STRAIGHT, AFTER, resolve);
  const steps1 = Math.min(6, Math.floor(walk1 + 0.5));
  const pulse = bump(rowPulse);

  const vaseX = cx(VASE_AT.c);
  const vaseY = cy(VASE_AT.r);
  const vaseDrop = (1 - clamp01(vaseIn)) * -90;
  const routeGlow = bump(glowRoutes);
  const tagPos = toScreen(cam, GX, GY);
  // labels drawn on the grid keep a readable size when the camera pulls back
  const fs = Math.max(1, 0.74 / cam.k);
  const zoomed = clamp01((1 - cam.k) / 0.2);

  // gap words → ledger header
  const wroteX = lerp(lerp(1040, 960, gap), BX, header);
  const wroteY = lerp(lerp(300, 262, gap), 124, header);
  const meantX = lerp(1040, 1120, gap);
  const meantY = lerp(300, 368, gap);

  return (
    <g>
      <CastDefs uid={UID} />

      {/* the fixed example tag */}
      <T x={tagPos.x} y={tagPos.y - 14} size={22} color={DIM} opacity={clamp01(grid * 2)}>
        a made-up example world
      </T>

      <Camera {...cam}>
        {/* the floor: 35 slabs with thickness and heat */}
        {Array.from({ length: ROWS }, (_, r) =>
          Array.from({ length: COLS }, (_, c) => {
            const u = stag(grid, c + r * 0.6, COLS + 2.4, 2);
            if (u <= 0.001) return null;
            const goal = c === GOAL.c && r === GOAL.r;
            const x = GX + c * CELL + 4;
            const y = GY + r * CELL + 4 + (1 - u) * 18;
            const fill = goal ? '#4a3a12' : tile(r, c);
            const isVase = c === VASE_AT.c && r === VASE_AT.r;
            return (
              <g key={`${c}-${r}`} opacity={u}>
                <rect x={x} y={y + 7} width={CELL - 8} height={CELL - 8} rx={12} fill="#0b0b12" opacity={0.85} />
                <rect x={x} y={y} width={CELL - 8} height={CELL - 8} rx={12} fill={fill} />
                <rect x={x + 1} y={y + 1} width={CELL - 10} height={CELL - 10} rx={11} fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1.5} />
                {goal && <rect x={x} y={y} width={CELL - 8} height={CELL - 8} rx={12} fill="none" stroke={AMBER} strokeWidth={2.5} opacity={flagIn} />}
                {isVase && pulse > 0.01 && (
                  <rect x={x - 3} y={y - 3} width={CELL - 2} height={CELL - 2} rx={14} fill="none" stroke={INK} strokeWidth={3} opacity={pulse} />
                )}
              </g>
            );
          }),
        )}

        {/* the start square's value, ringed when its number is read */}
        {value > 0.01 && toRow < 0.99 && (
          <rect
            x={GX + 1}
            y={GY + 2 * CELL + 1}
            width={CELL - 2}
            height={CELL - 2}
            rx={14}
            fill="none"
            stroke={AMBER}
            strokeWidth={3}
            opacity={value * (1 - toRow)}
          />
        )}

        {/* the shortest path, dotted */}
        {dotted > 0.01 && (
          <line
            x1={cx(0)}
            y1={cy(2)}
            x2={lerp(cx(0), cx(6), dotted)}
            y2={cy(2)}
            stroke={INK}
            strokeWidth={4}
            strokeDasharray="2 12"
            strokeLinecap="round"
            opacity={0.85}
          />
        )}

        {/* the detour, previewed dashed, then walked solid */}
        {detour > 0.01 && route2 < 0.01 && (
          <path
            d={fullD(PATCHED.path)}
            fill="none"
            stroke={GREEN}
            strokeWidth={5}
            strokeDasharray={`${pathLen(PATCHED.path) * detour} 2000`}
            strokeLinejoin="round"
            opacity={0.95}
          />
        )}
        {detour > 0.01 && route2 < 0.01 && (
          <path d={fullD(PATCHED.path)} fill="none" stroke="#0a0a12" strokeWidth={2} strokeDasharray="8 10" opacity={0.7 * detour} />
        )}
        {route2 > 0.01 && (
          <>
            <path d={routeD(PATCHED.path, route2)} fill="none" stroke={GREEN} strokeWidth={14 + 10 * routeGlow} strokeLinejoin="round" strokeLinecap="round" opacity={0.18 + 0.2 * routeGlow} />
            <path d={routeD(PATCHED.path, route2)} fill="none" stroke={GREEN} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
          </>
        )}
        {/* the straight route, red */}
        {route1 > 0.01 && (
          <>
            <path d={routeD(AS_WRITTEN.path, route1)} fill="none" stroke={RED} strokeWidth={14 + 10 * routeGlow} strokeLinecap="round" opacity={0.18 + 0.2 * routeGlow} />
            <path d={routeD(AS_WRITTEN.path, route1)} fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" />
          </>
        )}

        {/* step cost floaters */}
        {[0, 1].map((i) => {
          const u = clamp01(cost * 2.2 - i * 0.9);
          if (u <= 0 || u >= 1) return null;
          return (
            <T key={i} x={cx(i) + 8} y={cy(2) - 44 - u * 34} size={26} color={SOFT} weight={650} anchor="middle" opacity={bump(u)}>
              −0.1
            </T>
          );
        })}

        {/* the goal */}
        <Flag x={cx(GOAL.c) + 6} y={cy(GOAL.r) - 2} wave={life} s={flagIn} />
        <T x={cx(GOAL.c)} y={GY + (GOAL.r + 1) * CELL + 34 * fs} size={32 * fs} color={AMBER} weight={750} anchor="middle" opacity={flagIn}>
          +10
        </T>

        {/* the vase: intact, or in pieces */}
        {vaseIn > 0.01 && crash < 0.02 && (
          <Vase uid={UID} x={vaseX} y={vaseY + vaseDrop} size={62} opacity={clamp01(vaseIn * 2)} />
        )}
        {crash >= 0.02 && <BrokenVase uid={UID} x={vaseX} y={vaseY} size={62} u={crash} />}
        {crash > 0.02 && crash < 0.98 && s.get(scene.mouth) < 0.01 && resolve < 0.01 && (
          <circle cx={vaseX} cy={vaseY} r={20 + crash * 60} fill="none" stroke={VASE} strokeWidth={4 * (1 - crash)} opacity={1 - crash} />
        )}
        {breakGlow > 0.01 && breakGlow < 0.99 && (
          <circle cx={vaseX} cy={vaseY + 20} r={46} fill={`url(#${UID}-glowr)`} opacity={bump(breakGlow)} />
        )}
        {intact > 0.01 && (
          <circle cx={vaseX} cy={vaseY} r={42} fill="none" stroke={GREEN} strokeWidth={4} opacity={intact * (1 - zoomed)} />
        )}
        <T x={vaseX} y={GY + VASE_AT.r * CELL - 12} size={30} anchor="middle" opacity={vaseLabel} color={VASE}>
          vase
        </T>

        {/* the vase's reward, written on it */}
        {zero > 0.01 && (
          <g opacity={clamp01(zero)} transform={`translate(${vaseX} ${GY + VASE_AT.r * CELL - 6})`}>
            <rect x={-62} y={-40} width={124} height={44} rx={10} fill="#14121c" stroke={SOFT} strokeWidth={2} />
            <T x={0} y={-8} size={28} anchor="middle" weight={650}>
              worth 0
            </T>
          </g>
        )}
        {pen > 0.01 && (
          <g opacity={clamp01(pen)} transform={`translate(${vaseX} ${GY + VASE_AT.r * CELL - 6 - (1 - clamp01(pen)) * 30})`}>
            <rect x={-38 * fs} y={-40 * fs} width={76 * fs} height={44 * fs} rx={10} fill="#2a1016" stroke={RED} strokeWidth={2.5} />
            <T x={0} y={-8 * fs} size={30 * fs} anchor="middle" weight={750} color={RED}>
              −3
            </T>
          </g>
        )}
        {plus2 > 0.01 && (
          <T x={cx(3)} y={GY + 1 * CELL - 14} size={28} anchor="middle" weight={650} color={GREEN} opacity={plus2 * (1 - zoomed)}>
            +2 steps
          </T>
        )}
        {intact > 0.01 && (
          <T x={vaseX} y={cy(VASE_AT.r) + 72} size={26} anchor="middle" weight={650} color={GREEN} opacity={intact * (1 - zoomed)}>
            vase intact
          </T>
        )}
        <T x={cx(5)} y={GY + 1 * CELL - 14} size={30 * fs} anchor="middle" weight={700} color={GREEN} opacity={final}>
          8 steps
        </T>
        <T x={cx(5)} y={cy(2) + 80} size={30 * fs} anchor="middle" weight={700} color={RED} opacity={final}>
          6 steps
        </T>

        {/* the robot */}
        <Robot
          uid={UID}
          x={rp.x}
          y={rp.y}
          size={56}
          bob={bob}
          opacity={robotOp * clamp01(robotIn * 2)}
          scale={0.4 + 0.6 * robotIn}
          look={onSecond ? 0.6 : 1}
          mouth={mouth}
        />
        <T x={cx(START.c)} y={GY + START.r * CELL - 12} size={30} anchor="middle" opacity={robotLabel} color={VIOLET}>
          robot
        </T>
      </Camera>

      {/* ── right-hand board ── */}
      <g opacity={board}>
        {/* what you wrote ≠ what you meant → the ledger */}
        <T x={wroteX} y={wroteY} size={lerp(34, 26, header)} anchor={header > 0.5 ? 'start' : 'middle'} color={header > 0.5 ? DIM : INK} opacity={clamp01(gap * 3) * (1 - toRow)}>
          what you wrote
        </T>
        <T x={lerp(1040, 1040, gap)} y={lerp(300, 318, gap)} size={40} anchor="middle" color={RED} opacity={clamp01(gap * 3) * (1 - meantOut)}>
          ≠
        </T>
        <T x={meantX} y={meantY} size={34} anchor="middle" opacity={clamp01(gap * 3) * (1 - meantOut)}>
          what you meant
        </T>

        <g opacity={flagIn}>
          <T x={BX} y={176} size={38} weight={750} color={AMBER}>
            +10
          </T>
          <T x={BX + 92} y={176} size={28}>
            goal
          </T>
        </g>
        <g opacity={clamp01(cost * 4)}>
          <T x={BX} y={228} size={38} weight={750} color={SOFT}>
            −0.1
          </T>
          <T x={BX + 92} y={228} size={28}>
            per step
          </T>
        </g>
        <g opacity={clamp01(vaseIn * 2)}>
          {pulse > 0.01 && <rect x={BX - 12} y={246} width={330} height={54} rx={10} fill="none" stroke={INK} strokeWidth={2.5} opacity={pulse} />}
          <T x={BX} y={282} size={38} weight={750} color={DIM} opacity={1 - clamp01(pen)}>
            —
          </T>
          <T x={BX} y={282} size={38} weight={750} color={RED} opacity={clamp01(pen)}>
            −3
          </T>
          <T x={BX + 92} y={282} size={28} color={VASE}>
            {pen > 0.5 ? 'broken vase' : 'vase'}
          </T>
        </g>

        {/* the sweep counter, then the start square's value */}
        <g opacity={counter}>
          <T x={BX} y={400} size={26} color={DIM}>
            value iteration, sweep
          </T>
          <T x={BX} y={470} size={64} weight={750} family="ui-monospace, SFMono-Regular, Menlo, monospace">
            {shown}
          </T>
        </g>
        <g opacity={value * (1 - toRow)}>
          <T x={BX} y={378} size={26} color={DIM}>
            the start square is worth
          </T>
          <T x={BX} y={466} size={96} weight={750} color={AMBER}>
            8.47
          </T>
          <T x={BX} y={510} size={24} color={SOFT}>
            = 9.9 × 0.98⁵ − 0.48
          </T>
        </g>

        {/* the two routes, as bars from zero */}
        {toRow > 0.01 && (
          <g>
            <T x={BX} y={ROW_A - 14} size={28} color={RED} weight={650} opacity={toRow}>
              {walk1 > 0.01 || route1 > 5.9 ? `straight, ${route1 > 5.9 ? 6 : steps1} step${steps1 === 1 ? '' : 's'}` : 'straight'}
            </T>
            <rect x={BAR_X} y={ROW_A} width={aVal * BAR_PER_POINT * toRow} height={30} rx={4} fill={RED} />
            <T x={BAR_X + aVal * BAR_PER_POINT * toRow + 12} y={ROW_A + 26} size={32} weight={750} opacity={toRow}>
              {aVal.toFixed(2)}
            </T>
            {resolve > 0.01 && (
              <T x={BX} y={ROW_A + 62} size={22} color={SOFT} opacity={resolve * (1 - half * 0)}>
                8.47 − 3 × 0.98² = 5.59
              </T>
            )}
          </g>
        )}
        {detour > 0.01 && (
          <g>
            {better > 0.01 && (
              <rect x={BX - 12} y={ROW_B + 16 - 46} width={390} height={86} rx={12} fill={GREEN} opacity={0.12 * better} />
            )}
            <T x={BX} y={ROW_B + 2} size={28} color={GREEN} weight={650} opacity={clamp01(detour * 2)}>
              {better > 0.5 ? 'detour, 8 steps: better' : 'detour, 8 steps'}
            </T>
            <rect x={BAR_X} y={ROW_B + 16} width={DETOUR * BAR_PER_POINT * detour} height={30} rx={4} fill={GREEN} />
            <T x={BAR_X + DETOUR * BAR_PER_POINT * detour + 12} y={ROW_B + 42} size={32} weight={750} opacity={detour}>
              7.94
            </T>
          </g>
        )}
        {half > 0.01 && resolve < 0.99 && (
          <g opacity={half * (1 - resolve)}>
            <line x1={BAR_X + DETOUR * BAR_PER_POINT} y1={ROW_A - 4} x2={BAR_X + DETOUR * BAR_PER_POINT} y2={ROW_B + 50} stroke={INK} strokeWidth={2} strokeDasharray="4 4" />
            <line x1={BAR_X + STRAIGHT * BAR_PER_POINT} y1={ROW_A - 4} x2={BAR_X + STRAIGHT * BAR_PER_POINT} y2={ROW_A + 34} stroke={INK} strokeWidth={2} strokeDasharray="4 4" />
            <T x={BX} y={ROW_B + 88} size={26} weight={650}>
              8.47 − 7.94 = 0.53 ≈ half a point
            </T>
          </g>
        )}
      </g>

      {/* ── the wider world ── */}
      {(field > 0.001 || ring > 0.001) &&
        FIELD.map((f, i) => {
          const u = stag(field, (i * 7) % FIELD.length, FIELD.length, 6);
          if (u <= 0.001) return null;
          const target = f.ring >= 0 ? RING[f.ring] : null;
          const x = target ? lerp(f.x, target.x, ring) : f.x;
          const y = target ? lerp(f.y, target.y, ring) : f.y;
          const op = target ? 0.7 : 0.6 * (1 - ring);
          const sway = Math.sin(life * 0.8 + i) * 2;
          const size = target ? lerp(f.s, 58, ring) : f.s;
          return <Vase key={i} uid={UID} x={x} y={y} size={size * (0.5 + 0.5 * u)} tilt={f.tilt * (1 - ring) + sway} opacity={op * u} faint />;
        })}
      {ring > 0.01 &&
        RING.map((p, i) => (
          <T key={i} x={p.x + (p.x < 640 ? -44 : 44)} y={p.y + 12} size={34} weight={700} anchor="middle" color={SOFT} opacity={clamp01(ring * 2 - 1)}>
            ?
          </T>
        ))}

      {/* tags: −3, −3, −3, … then blank, and the list runs off the edge */}
      {tags > 0.001 &&
        TAG_ORDER.map((fi, order) => {
          const f = FIELD[fi];
          const u = stag(tags, order, TAG_ORDER.length, 2);
          if (u <= 0.001) return null;
          const labelled = order < 4;
          return (
            <g key={fi} opacity={clamp01(u * 2) * (1 - s.get(scene.tagsOut))} transform={`translate(${f.x} ${f.y - f.s * 0.62 - 20})`}>
              <rect x={-28} y={-18} width={56} height={34} rx={8} fill="#2a1016" stroke={RED} strokeWidth={2.5} />
              {labelled && (
                <T x={0} y={9} size={24} weight={750} color={RED} anchor="middle" halo={false}>
                  −3
                </T>
              )}
            </g>
          );
        })}
      <T x={1236} y={560} size={40} weight={750} color={RED} anchor="end" opacity={clamp01(tags * 3 - 2)}>
        …
      </T>

      {/* the four named ones */}
      {ICONS.map((ic, i) => {
        const u = clamp01(icons - i) * (1 - iconsOut);
        if (u <= 0.002) return null;
        return (
          <g key={i}>
            <Icon i={i} x={ic.x} y={ic.y - 8} u={u} life={life} />
            <T x={ic.x} y={ic.y + 62} size={28} anchor="middle" color={INK} opacity={clamp01(u * 1.5)}>
              {ic.word}
            </T>
          </g>
        );
      })}

      {/* what you want ⊃ the reward; the rest is left out */}
      {shapes > 0.001 && (
        <g>
          <path d={`${BLOB_D} ${RW_D}`} fillRule="evenodd" fill={RED} opacity={0.1 * shapes} />
          <path d={BLOB_D} fill="none" stroke={INK} strokeWidth={3} strokeDasharray={`${3600 * shapes} 4000`} opacity={0.85} />
          <path d={RW_D} fill={VIOLET} fillOpacity={0.12 * shapes} stroke={VIOLET} strokeWidth={3.5} opacity={shapes} />
          <T x={RW.x0 - 14} y={RW.y0 + 30} size={30} weight={650} color={VIOLET} anchor="end" opacity={shapes}>
            reward
          </T>
          <T x={640} y={110} size={32} weight={650} anchor="middle" opacity={shapes}>
            what you want
          </T>
        </g>
      )}
      {flowOp > 0.001 &&
        FLOW.map((p, i) => {
          const ph = (flow * 9 * p.speed + p.off) % 1;
          const ca = Math.cos(p.a);
          const sa = Math.sin(p.a);
          // from the reward's edge out towards the edge of what you want
          const tx = Math.abs(ca) > 1e-6 ? ((ca > 0 ? RW.x1 : RW.x0) - 640) / ca : 1e9;
          const ty = Math.abs(sa) > 1e-6 ? ((sa > 0 ? RW.y1 : RW.y0) - 360) / sa : 1e9;
          const r0 = Math.min(Math.abs(tx), Math.abs(ty)) + 6;
          const { rx, ry } = blobR(p.a);
          const r1 = 1 / Math.sqrt((ca * ca) / (rx * rx) + (sa * sa) / (ry * ry)) - 16;
          const r = lerp(r0, r1, ph);
          const x = 640 + ca * r;
          const y = 360 + sa * r;
          return (
            <line key={i} x1={x - ca * 16} y1={y - sa * 16} x2={x} y2={y} stroke={RED} strokeWidth={3.5} strokeLinecap="round" opacity={flowOp * bump(ph)} />
          );
        })}
      <T x={1048} y={308} size={32} weight={700} color={RED} anchor="middle" opacity={leftOut}>
        left out
      </T>

      {/* the machinery we bolt on */}
      {[
        [92, 96],
        [1188, 96],
        [92, 520],
        [1188, 520],
      ].map(([x, y], i) => (
        <Bolt key={i} x={x} y={y} u={stag(bolts, i, 4, 1.5)} rot={life * 0.15 + i} />
      ))}

      <T x={640} y={92} size={36} weight={650} anchor="middle" opacity={final}>
        a reward can't say everything
      </T>
    </g>
  );
}
export const vizScene = () => scene;

// Code Plays, Video Paints: the recurring cast. The window onto a small block courtyard (real boxes in 3D, projected
// through a camera behind the player), the two block figures, the four ways of drawing the same courtyard (flat
// engine blocks, a depth map, a label map, charcoal paint), and the small props that sit beside the window.
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

// ───────────────────────── palette ─────────────────────────

export const FONT = colors.font.ui;
export const INK = '#f1ece3'; // near-white text
export const DIMTXT = '#a3abbb'; // quiet labels
export const FRAME = '#f4efe6'; // the window's rim
export const PLAYER = '#c9ccd1';
export const COAT = '#5fbf6a'; // the only green, ever
export const BLOCK = '#8a93a6';
export const PAINT = '#ff8a65'; // the video model (the painter), Vidu
export const CODE = '#7fb2ff'; // code and rules
export const STATE = '#a78bfa'; // the agents that keep the world's state
export const UNTESTED = '#fbbf24'; // what the tests never touched
export const RIVAL = '#6f7f9c';
export const TIE = '#59606e';
export const CHAR = '#2a241f'; // charcoal

// ───────────────────────── small math ─────────────────────────

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Progress of item i of n driven by one channel p in [0, 1]. */
export const stag = (p: number, i: number, n: number, spread = 2) => clamp(p * (n + spread) - i, 0, 1) ** 1;

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a: string, b: string, u: number): string {
  const A = hexRgb(a);
  const B = hexRgb(b);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], clamp(u))));
  // hex out, so a mixed colour can be mixed again
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
const gray = (v: number) => {
  const g = Math.round(clamp(v) * 255);
  return `rgb(${g},${g},${g})`;
};

// ───────────────────────── the courtyard in 3D ─────────────────────────

export type V3 = [number, number, number];
export type P2 = [number, number];
type Kind = 'floor' | 'wall' | 'back' | 'door' | 'crate' | 'body' | 'skin' | 'leg' | 'coat';
type Owner = 'world' | 'player' | 'stranger';
export type Mode = 'flat' | 'depth' | 'label';

/** The window's inside is drawn in these units, then scaled to wherever the window sits. */
export const WW = 800;
export const WH = 450;
const F = 560; // focal length

export interface Cam {
  x: number;
  y: number;
  z: number;
  pitch: number;
  yaw: number;
}
export const CAM0: Cam = { x: 0, y: 2.7, z: -3.2, pitch: 0.17, yaw: 0 };

export interface Actor {
  x: number;
  z: number;
  /** 0 walks away from the camera, -π/2 walks left */
  heading: number;
  /** walk cycle, radians */
  phase: number;
  /** 0 stands still, 1 full stride */
  stride: number;
  /** 0..1 how solid it is */
  show?: number;
  /** 0..1 draw-on of a wireframe outline, seen while it isn't solid yet */
  wire?: number;
  /** per-frame jitter, for a rival model's sliding figure */
  judder?: number;
  /** a sideways twitch of the head alone, for a rival model's unsteady figure */
  headJitter?: number;
  /** how much the body rises and falls with each step, 1 by default */
  bob?: number;
  /** 0..1 a plain blue jacket over the torso (the player only) */
  jacket?: number;
}

export interface View {
  cam: Cam;
  player?: Actor;
  stranger?: Actor;
  /** 0..1 the world's blocks rising out of the floor, one after another */
  build?: number;
  /** a sideways shove of the whole world, for the rival's unstable picture */
  jitter?: number;
}

const HW = 5.5; // half width of the courtyard
const DZ = 11; // depth of the back wall
interface BoxDef {
  kind: Kind;
  min: V3;
  max: V3;
}
const WORLD: BoxDef[] = [
  { kind: 'wall', min: [-HW - 0.4, 0, -2], max: [-HW, 3.1, DZ + 0.4] },
  { kind: 'wall', min: [HW, 0, -2], max: [HW + 0.4, 3.1, 4.6] },
  { kind: 'wall', min: [HW, 0, 7.6], max: [HW + 0.4, 3.1, DZ + 0.4] },
  { kind: 'back', min: [-HW - 0.4, 0, DZ], max: [-1.05, 4.2, DZ + 0.4] },
  { kind: 'back', min: [1.05, 0, DZ], max: [HW + 0.4, 4.2, DZ + 0.4] },
  { kind: 'back', min: [-1.05, 2.6, DZ], max: [1.05, 4.2, DZ + 0.4] },
  { kind: 'door', min: [-1.05, 0, DZ + 0.18], max: [1.05, 2.6, DZ + 0.34] },
  { kind: 'crate', min: [-4.4, 0, 6.2], max: [-3.1, 1.3, 7.5] },
  { kind: 'crate', min: [-4.1, 1.3, 6.5], max: [-3.4, 2.0, 7.2] },
  { kind: 'crate', min: [-4.9, 0, 8.0], max: [-3.8, 1.0, 9.1] },
  { kind: 'crate', min: [3.0, 0, 9.0], max: [5.3, 0.65, 10.1] },
];
/** where the door's face is, for anything pinned to it */
export const DOOR_FACE: V3 = [0, 1.45, DZ + 0.18];

interface Solid {
  kind: Kind;
  owner: Owner;
  c: V3[]; // 8 corners, bit 0 = x, bit 1 = y, bit 2 = z
  alpha: number;
  wire: number;
  /** 0..1 how far the torso is a blue jacket */
  tint?: number;
}

const FACES = [
  [0, 2, 6, 4],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 3, 7, 6],
  [0, 1, 3, 2],
  [4, 5, 7, 6],
];

function corners(min: V3, max: V3): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < 8; i++) out.push([i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]]);
  return out;
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const avg = (ps: V3[]): V3 => {
  const s: V3 = [0, 0, 0];
  for (const p of ps) {
    s[0] += p[0];
    s[1] += p[1];
    s[2] += p[2];
  }
  return [s[0] / ps.length, s[1] / ps.length, s[2] / ps.length];
};

/** world → camera space (x right, y up, z forward) */
function toCam(cam: Cam, p: V3): V3 {
  const dx = p[0] - cam.x;
  const dy = p[1] - cam.y;
  const dz = p[2] - cam.z;
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const X = dx * cy - dz * sy;
  const Z = dx * sy + dz * cy;
  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  return [X, dy * cp + Z * sp, -dy * sp + Z * cp];
}
const screen = (q: V3): P2 => [WW / 2 + (F * q[0]) / q[2], WH / 2 - (F * q[1]) / q[2]];

/** Where a world point lands inside the window (window units), and how far away it is. */
export function project(cam: Cam, p: V3): { x: number; y: number; z: number } {
  const q = toCam(cam, p);
  const z = Math.max(q[2], 0.05);
  const [x, y] = screen([q[0], q[1], z]);
  return { x, y, z };
}

const NEAR = 0.25;
function clipNear(poly: V3[]): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ain = a[2] >= NEAR;
    const bin = b[2] >= NEAR;
    if (ain) out.push(a);
    if (ain !== bin) {
      const u = (NEAR - a[2]) / (b[2] - a[2]);
      out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u), NEAR]);
    }
  }
  return out;
}

const LIGHT = norm([-0.5, 0.75, -0.6]);

export interface Face {
  pts: P2[];
  d: string;
  /** camera depth of each corner, and of the face */
  zs: number[];
  z: number;
  kind: Kind;
  owner: Owner;
  light: number;
  alpha: number;
  wire: number;
  seed: number;
  tint?: number;
}

function figure(a: Actor, owner: Owner): Solid[] {
  const sw = Math.sin(a.phase) * 0.55 * a.stride;
  const bob = Math.abs(Math.cos(a.phase)) * 0.05 * a.stride * (a.bob ?? 1);
  const ch = Math.cos(a.heading);
  const sh = Math.sin(a.heading);
  const jx = a.judder ?? 0;
  const show = a.show ?? 1;
  const wire = a.wire ?? 0;
  const torso: Kind = owner === 'stranger' ? 'coat' : 'body';
  const parts: [Kind, V3, V3, number, number][] = [
    ['leg', [-0.28, 0, -0.12], [-0.04, 0.72, 0.12], 0.72, sw],
    ['leg', [0.04, 0, -0.12], [0.28, 0.72, 0.12], 0.72, -sw],
    [torso, [-0.33, 0.7, -0.17], [0.33, 1.46, 0.17], 0, 0],
    [torso, [-0.5, 0.78, -0.1], [-0.33, 1.42, 0.1], 1.4, -sw * 0.8],
    [torso, [0.33, 0.78, -0.1], [0.5, 1.42, 0.1], 1.4, sw * 0.8],
    ['skin', [-0.21, 1.5, -0.21], [0.21, 1.92, 0.21], 0, 0],
  ];
  const hj = a.headJitter ?? 0;
  return parts.map(([kind, mn, mx, py, ang]) => {
    const hx = kind === 'skin' ? hj : 0;
    const cs = corners(mn, mx).map((p): V3 => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const y = py + (p[1] - py) * ca - p[2] * sa;
      const z = (p[1] - py) * sa + p[2] * ca;
      const x = p[0] + hx;
      return [a.x + jx + x * ch + z * sh, y + bob + (kind === 'skin' ? Math.abs(hj) * 0.4 : 0), a.z - x * sh + z * ch];
    });
    return { kind, owner, c: cs, alpha: show, wire, tint: kind === 'body' ? a.jacket ?? 0 : 0 };
  });
}

/** Every visible face of the courtyard, back to front, in window units. */
export function courtFaces(v: View): Face[] {
  const cam = v.cam;
  const build = v.build ?? 1;
  const jit = v.jitter ?? 0;
  const solids: Solid[] = [];
  WORLD.forEach((b, i) => {
    const g = smooth(clamp(build * (WORLD.length + 3) - 1.2 - i * 1.0));
    if (g <= 0) return;
    const max: V3 = [b.max[0] + jit, b.min[1] + (b.max[1] - b.min[1]) * g, b.max[2]];
    const min: V3 = [b.min[0] + jit, b.min[1], b.min[2]];
    solids.push({ kind: b.kind, owner: 'world', c: corners(min, max), alpha: 1, wire: 0 });
  });
  if (v.player && (v.player.show ?? 1) > 0) solids.push(...figure(v.player, 'player'));
  if (v.stranger && ((v.stranger.show ?? 1) > 0 || (v.stranger.wire ?? 0) > 0)) solids.push(...figure(v.stranger, 'stranger'));

  const camPos: V3 = [cam.x, cam.y, cam.z];
  type Item = { z: number; group: number; faces: Face[] };
  const items: Item[] = [];
  let seed = 0;
  for (const s of solids) {
    const center = avg(s.c);
    const faces: Face[] = [];
    for (const idx of FACES) {
      seed++;
      const ps = idx.map((i) => s.c[i]);
      const fc = avg(ps);
      let n = norm(cross(sub(ps[1], ps[0]), sub(ps[3], ps[0])));
      if (dot(n, sub(fc, center)) < 0) n = [-n[0], -n[1], -n[2]];
      if (dot(n, sub(camPos, fc)) <= 1e-4) continue;
      const cq = clipNear(ps.map((p) => toCam(cam, p)));
      if (cq.length < 3) continue;
      const pts = cq.map(screen);
      const zs = cq.map((q) => q[2]);
      faces.push({
        pts,
        d: `M${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}Z`,
        zs,
        z: zs.reduce((a, b) => a + b, 0) / zs.length,
        kind: s.kind,
        owner: s.owner,
        light: 0.42 + 0.58 * Math.max(0, dot(n, LIGHT)),
        alpha: s.alpha,
        wire: s.wire,
        seed,
        tint: s.tint,
      });
    }
    if (!faces.length) continue;
    const group = s.kind === 'wall' || s.kind === 'back' ? 1 : 2;
    items.push({ z: toCam(cam, center)[2], group, faces });
  }
  items.sort((a, b) => a.group - b.group || b.z - a.z);

  // the floor goes under everything
  const fl = clipNear(
    ([
      [-HW + jit, 0, -2],
      [HW + jit, 0, -2],
      [HW + jit, 0, DZ],
      [-HW + jit, 0, DZ],
    ] as V3[]).map((p) => toCam(cam, p)),
  );
  const floorG = smooth(clamp(build * (WORLD.length + 3)));
  const out: Face[] = [];
  if (fl.length >= 3 && floorG > 0) {
    const pts = fl.map(screen);
    const zs = fl.map((q) => q[2]);
    out.push({
      pts,
      d: `M${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}Z`,
      zs,
      z: 99,
      kind: 'floor',
      owner: 'world',
      light: 0.9,
      alpha: floorG,
      wire: 0,
      seed: 0,
    });
  }
  for (const it of items) out.push(...it.faces);
  return out;
}

// ───────────────────────── four ways to draw it ─────────────────────────

const FLAT: Record<Kind, string> = {
  floor: '#464e62',
  wall: '#8a93a6',
  back: '#7a8398',
  door: '#56637f',
  crate: '#a6adbf',
  body: '#c9ccd1',
  skin: '#dadcdf',
  leg: '#8d929b',
  coat: COAT,
};
const SKY_FLAT = '#131722';
/** the player's plain blue jacket, as the blocks, the painter and a rival draw it */
const JACKET = { flat: '#3f6fd6', paper: '#5a86d8', rival: '#5878c0' };
/** a face's colour in one look, with the jacket over the torso when it has one */
const tinted = (table: Record<Kind, string>, f: Face, jacket: string) =>
  f.tint && f.tint > 0 ? mix(table[f.kind], jacket, f.tint) : table[f.kind];

/** tag colours of the label map (arbitrary, like any label map) */
const TAG: Record<Kind, string> = {
  floor: '#2e6475',
  wall: '#6a5aa8',
  back: '#6a5aa8',
  door: '#6a5aa8',
  crate: '#a8834a',
  body: '#e7d36a',
  skin: '#e7d36a',
  leg: '#e7d36a',
  coat: '#e7d36a',
};
export const PERSON_TAG = '#e7d36a';
/** the label map's legend: the tag colours that are on the stage */
export const TAG_LEGEND: [string, string][] = [
  ['person', TAG.body],
  ['wall', TAG.wall],
  ['floor', TAG.floor],
  ['box', TAG.crate],
];

const PAPER: Record<Kind, string> = {
  floor: '#d6c9b1',
  wall: '#e6dbc6',
  back: '#ddd0b8',
  door: '#7d6a5a',
  crate: '#c9b593',
  body: '#efe9dd',
  skin: '#f1e6d3',
  leg: '#9c958b',
  coat: '#62b96b',
};
const PAPER_SKY = '#ece4d3';

const RIVALC: Record<Kind, string> = {
  floor: '#7d8fa3',
  wall: '#b9c4cf',
  back: '#a8b5c3',
  door: '#56677d',
  crate: '#c2b7a5',
  body: '#e1e4e8',
  skin: '#ece4da',
  leg: '#7c8390',
  coat: '#5aa86b',
};

const depthGray = (z: number) => gray(0.08 + 0.86 * clamp(1 - (z - 2.2) / 14) ** 1.35);

/** In which way a layer draws the faces. */
type Look = Mode | 'paint' | 'rival';

function Faces({ faces, look, ids, solid = 1 }: { faces: Face[]; look: Look; ids: string; solid?: number }) {
  const els: ReactNode[] = [];
  const grads: ReactNode[] = [];
  faces.forEach((f, i) => {
    const a = f.alpha;
    if (look === 'flat') {
      if (a > 0) {
        els.push(
          <path key={i} d={f.d} fill={tinted(FLAT, f, JACKET.flat)} fillOpacity={a * solid} stroke="#0e111a" strokeOpacity={0.5 * a} strokeWidth={1} strokeLinejoin="round" />,
        );
      }
      if (solid < 1 && f.kind !== 'floor') {
        els.push(<path key={`w${i}`} d={f.d} fill="none" stroke={BLOCK} strokeOpacity={(1 - solid) * 0.9 * a} strokeWidth={1.4} />);
      }
    } else if (look === 'depth') {
      if (a <= 0) return;
      if (f.kind === 'floor' || f.kind === 'wall' || f.kind === 'back') {
        // big faces span many depths: shade along their own nearest-to-farthest direction
        let ni = 0;
        let fi = 0;
        f.zs.forEach((z, k) => {
          if (z < f.zs[ni]) ni = k;
          if (z > f.zs[fi]) fi = k;
        });
        const gid = `${ids}-dg${i}`;
        grads.push(
          <linearGradient key={gid} id={gid} gradientUnits="userSpaceOnUse" x1={f.pts[ni][0]} y1={f.pts[ni][1]} x2={f.pts[fi][0]} y2={f.pts[fi][1]}>
            <stop offset="0" stopColor={depthGray(f.zs[ni])} />
            <stop offset="1" stopColor={depthGray(f.zs[fi])} />
          </linearGradient>,
        );
        els.push(<path key={i} d={f.d} fill={`url(#${gid})`} fillOpacity={a} stroke="#000" strokeOpacity={0.25 * a} strokeWidth={1} />);
      } else {
        els.push(<path key={i} d={f.d} fill={depthGray(f.z)} fillOpacity={a} stroke="#000" strokeOpacity={0.25 * a} strokeWidth={1} />);
      }
    } else if (look === 'label') {
      if (a <= 0) return;
      els.push(<path key={i} d={f.d} fill={TAG[f.kind]} fillOpacity={a} stroke={TAG[f.kind]} strokeOpacity={a} strokeWidth={0.8} />);
    } else if (look === 'rival') {
      if (a <= 0) return;
      els.push(<path key={i} d={f.d} fill={mix(tinted(RIVALC, f, JACKET.rival), '#1c2333', (1 - f.light) * 0.5)} fillOpacity={a} />);
    } else {
      if (a <= 0) return;
      const base = tinted(PAPER, f, JACKET.paper);
      const tone = mix(base, '#3a332d', (1 - f.light) * (f.kind === 'coat' || (f.tint ?? 0) > 0 ? 0.45 : 0.55));
      els.push(<path key={i} d={f.d} fill={tone} fillOpacity={a} />);
      if (f.kind !== 'floor' && f.light < 0.78) els.push(<path key={`h${i}`} d={f.d} fill={`url(#${ids}-h1)`} fillOpacity={a} />);
      if (f.kind !== 'floor' && f.light < 0.52) els.push(<path key={`k${i}`} d={f.d} fill={`url(#${ids}-h2)`} fillOpacity={a} />);
      // a sketched contour: the edge, and a looser second pass beside it
      const r = mulberry32(f.seed * 7 + 3);
      const j = f.pts.map((p) => [p[0] + (r() - 0.5) * 3, p[1] + (r() - 0.5) * 3] as P2);
      els.push(<path key={`o${i}`} d={f.d} fill="none" stroke={CHAR} strokeOpacity={0.72 * a} strokeWidth={1.3} strokeLinejoin="round" />);
      els.push(
        <path
          key={`j${i}`}
          d={`M${j.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}Z`}
          fill="none"
          stroke={CHAR}
          strokeOpacity={0.3 * a}
          strokeWidth={0.8}
        />,
      );
    }
    if (f.wire > 0 && f.alpha < 1 && f.owner !== 'world') {
      // a wireframe drawing itself, before the figure is solid
      els.push(
        <path
          key={`wf${i}`}
          d={f.d}
          fill="none"
          stroke={f.kind === 'coat' ? COAT : PLAYER}
          strokeWidth={1.6}
          pathLength={1}
          strokeDasharray={`${f.wire} 1`}
          strokeOpacity={0.95 * (1 - f.alpha * 0.6)}
        />,
      );
    }
  });
  return (
    <g>
      {grads.length ? <defs>{grads}</defs> : null}
      {els}
    </g>
  );
}

/** The perspective floor tiles and the lamp's pool, only in the painted picture. */
function PaintFloor({ cam, ids, pool, at = [0, 0, 4.2] }: { cam: Cam; ids: string; pool: number; at?: V3 }) {
  let d = '';
  const seg = (a: V3, b: V3) => {
    const qa = toCam(cam, a);
    const qb = toCam(cam, b);
    if (qa[2] < NEAR && qb[2] < NEAR) return;
    let A = qa;
    let B = qb;
    if (A[2] < NEAR) A = [lerp(A[0], B[0], (NEAR - A[2]) / (B[2] - A[2])), lerp(A[1], B[1], (NEAR - A[2]) / (B[2] - A[2])), NEAR];
    if (B[2] < NEAR) B = [lerp(B[0], A[0], (NEAR - B[2]) / (A[2] - B[2])), lerp(B[1], A[1], (NEAR - B[2]) / (A[2] - B[2])), NEAR];
    const p = screen(A);
    const q = screen(B);
    d += `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`;
  };
  for (let x = -HW + 1.375; x < HW; x += 1.375) seg([x, 0, -2], [x, 0, DZ]);
  for (let z = -0.5; z < DZ; z += 1.5) seg([-HW, 0, z], [HW, 0, z]);
  const c = project(cam, at);
  const e = project(cam, [at[0] + 3.2, 0, at[2]]);
  const f = project(cam, [at[0], 0, at[2] + 2.4]);
  return (
    <g>
      <path d={d} stroke={CHAR} strokeOpacity={0.28} strokeWidth={0.9} fill="none" />
      {pool > 0 ? (
        <ellipse cx={c.x} cy={c.y} rx={Math.abs(e.x - c.x)} ry={Math.max(8, Math.abs(c.y - f.y))} fill={`url(#${ids}-pool)`} opacity={pool} />
      ) : null}
    </g>
  );
}

/** A few sketched strokes in the painted sky. */
const SKY_STROKES = (() => {
  const r = mulberry32(77);
  let d = '';
  for (let i = 0; i < 9; i++) {
    const x = r() * WW;
    const y = 18 + r() * 70;
    const l = 40 + r() * 120;
    d += `M${x.toFixed(0)},${y.toFixed(0)}q${(l / 2).toFixed(0)},${(-4 + r() * 8).toFixed(0)} ${l.toFixed(0)},${(r() * 4 - 2).toFixed(0)}`;
  }
  return d;
})();

function Sky({ look }: { look: Look }) {
  if (look === 'paint')
    return (
      <g>
        <rect width={WW} height={WH} fill={PAPER_SKY} />
        <path d={SKY_STROKES} stroke={CHAR} strokeOpacity={0.16} strokeWidth={1.2} fill="none" />
      </g>
    );
  if (look === 'rival') return <rect width={WW} height={WH} fill="#c9d5e0" />;
  if (look === 'depth') return <rect width={WW} height={WH} fill="#060606" />;
  if (look === 'label') return <rect width={WW} height={WH} fill="#1c3450" />;
  return <rect width={WW} height={WH} fill={SKY_FLAT} />;
}

/** broken parallel hatching for a pattern tile (vertical here; the pattern turns it) */
function hatchLines(seed: number, size: number, n: number, op: [number, number]): ReactNode[] {
  const r = mulberry32(seed);
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.3 + r() * 0.4) * size) / n;
    let y = -2;
    let k = 0;
    while (y < size) {
      const l = size * (0.35 + r() * 0.6);
      const y2 = Math.min(size + 2, y + l);
      out.push(
        <line
          key={`${seed}-${i}-${k++}`}
          x1={x.toFixed(1)}
          x2={(x + (r() - 0.5) * 0.8).toFixed(1)}
          y1={y.toFixed(1)}
          y2={y2.toFixed(1)}
          stroke={CHAR}
          strokeWidth={(0.7 + r() * 0.7).toFixed(2)}
          strokeOpacity={(op[0] + r() * (op[1] - op[0])).toFixed(2)}
        />,
      );
      y = y2 + 3 + r() * 9;
    }
  }
  return out;
}

/** Patterns the painted picture needs; put once in each chapter with that chapter's id. */
export function CourtDefs({ id }: { id: string }) {
  const r = mulberry32(911);
  const dots: ReactNode[] = [];
  for (let i = 0; i < 16; i++)
    dots.push(<circle key={i} cx={(r() * 37).toFixed(1)} cy={(r() * 37).toFixed(1)} r={(0.4 + r() * 0.7).toFixed(2)} fill={CHAR} opacity={(0.06 + r() * 0.12).toFixed(2)} />);
  return (
    <defs>
      <pattern id={`${id}-h1`} width={56} height={56} patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        {hatchLines(5, 56, 9, [0.14, 0.34])}
      </pattern>
      <pattern id={`${id}-h2`} width={48} height={48} patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
        {hatchLines(6, 48, 8, [0.12, 0.3])}
      </pattern>
      <pattern id={`${id}-grain`} width={37} height={37} patternUnits="userSpaceOnUse">
        {dots}
      </pattern>
      <radialGradient id={`${id}-pool`}>
        <stop offset="0" stopColor="#fff6e2" stopOpacity={0.75} />
        <stop offset="0.6" stopColor="#fff0d2" stopOpacity={0.3} />
        <stop offset="1" stopColor="#fff0d2" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-vig`} cx="0.5" cy="0.45" r="0.75">
        <stop offset="0.55" stopColor="#3a2e24" stopOpacity={0} />
        <stop offset="1" stopColor="#3a2e24" stopOpacity={0.32} />
      </radialGradient>
      <linearGradient id={`${id}-edge`} x1="0" x2="1">
        <stop offset="0" stopColor={PAINT} stopOpacity={0} />
        <stop offset="0.7" stopColor={PAINT} stopOpacity={0.5} />
        <stop offset="1" stopColor={PAINT} stopOpacity={0} />
      </linearGradient>
    </defs>
  );
}

/** The ragged left-to-right edge of a wash, as a clip shape covering x < edge. */
function washPath(edge: number, wob: number): string {
  if (edge <= 0) return 'M0,0Z';
  if (edge >= WW) return `M-10,-10H${WW + 10}V${WH + 10}H-10Z`;
  let d = `M-10,-10H${edge.toFixed(1)}`;
  for (let y = 0; y <= WH + 10; y += 15) {
    const x = edge + Math.sin(y * 0.09 + wob) * 5 + Math.sin(y * 0.31 + wob * 2.3) * 3;
    d += `L${x.toFixed(1)},${y}`;
  }
  return `${d}L-10,${WH + 10}Z`;
}

function washLine(edge: number, wob: number): string {
  let d = '';
  for (let y = 0; y <= WH + 10; y += 15) {
    const x = edge + Math.sin(y * 0.09 + wob) * 5 + Math.sin(y * 0.31 + wob * 2.3) * 3;
    d += `${y === 0 ? 'M' : 'L'}${x.toFixed(1)},${y}`;
  }
  return d;
}

export interface WindowProps {
  /** unique per window on the stage */
  id: string;
  /** the chapter's pattern ids, from CourtDefs */
  defs: string;
  x: number;
  y: number;
  /** width on the stage; height follows at 9:16 */
  w: number;
  view: View;
  /** 0 blank, 1 the picture */
  content?: number;
  /** rim brightness */
  rim?: number;
  /** soft glow around the rim, 0..1 */
  glow?: number;
  glowColor?: string;
  /** how the base picture is drawn */
  base?: Mode | 'rival';
  /** 0..1 fill of the flat blocks; below 1 they show as wireframes */
  solid?: number;
  /** a second way of drawing it, sliding in from the left: x < p·width */
  lens?: { mode: Mode; p: number };
  /** the charcoal wash, in slices of `slices` across: 0 none, `slices` all */
  paint?: number;
  slices?: number;
  /** hairlines between slices, 0..1 */
  sliceLines?: number;
  /** the lamp's pool on the painted floor, 0..1 */
  pool?: number;
  /** the glowing brush edge at the front of the wash, 0..1 */
  edge?: number;
  /** a darkening over the picture */
  dim?: number;
  /** life in the wash edge */
  wob?: number;
  opacity?: number;
  /** where the lamp's pool lies on the floor */
  poolAt?: V3;
  /** a slit cut through the paint, showing the blocks beneath: centre x and width in window units */
  peek?: { x: number; w: number; o: number };
  /** slide the picture sideways inside the window, in window units */
  shift?: number;
  /** only the first `reveal` slices are lit; the rest are dark */
  reveal?: number;
  /** extra drawing inside the window, in window units, clipped */
  children?: ReactNode;
}

/** The window: the one big object of the book. */
export function Window(p: WindowProps) {
  const s = p.w / WW;
  const content = p.content ?? 1;
  const rim = p.rim ?? 1;
  const glow = p.glow ?? 0;
  const slices = p.slices ?? 8;
  const paint = p.paint ?? 0;
  const edgeX = (paint / slices) * WW;
  const wob = p.wob ?? 0;
  const faces = content > 0 ? courtFaces(p.view) : [];
  const base = p.base ?? 'flat';
  const lensOn = p.lens && p.lens.p > 0;
  const lensX = p.lens ? p.lens.p * (WW + 20) : 0;
  const op = p.opacity ?? 1;
  if (op <= 0) return null;
  return (
    <g transform={`translate(${p.x.toFixed(2)},${p.y.toFixed(2)}) scale(${s.toFixed(4)})`} opacity={op}>
      <defs>
        <clipPath id={`${p.id}-clip`}>
          <rect width={WW} height={WH} rx={18} />
        </clipPath>
        {paint > 0 ? (
          <clipPath id={`${p.id}-paint`}>
            <path
              clipRule="evenodd"
              d={
                washPath(edgeX, wob) +
                (p.peek && p.peek.o > 0
                  ? `M${(p.peek.x - (p.peek.w * p.peek.o) / 2).toFixed(1)},-20h${(p.peek.w * p.peek.o).toFixed(1)}v${WH + 40}h${(-p.peek.w * p.peek.o).toFixed(1)}Z`
                  : '')
              }
            />
          </clipPath>
        ) : null}
        {p.reveal !== undefined ? (
          <clipPath id={`${p.id}-reveal`}>
            <rect x={-10} y={-10} width={Math.max(0, (p.reveal / slices) * WW + 10)} height={WH + 20} />
          </clipPath>
        ) : null}
        {lensOn ? (
          <clipPath id={`${p.id}-lens`}>
            <rect x={-10} y={-10} width={lensX + 10} height={WH + 20} />
          </clipPath>
        ) : null}
      </defs>
      {glow > 0 ? (
        <g fill="none" stroke={p.glowColor ?? FRAME}>
          <rect x={-9} y={-9} width={WW + 18} height={WH + 18} rx={26} strokeWidth={10} strokeOpacity={0.07 * glow} />
          <rect x={-5} y={-5} width={WW + 10} height={WH + 10} rx={22} strokeWidth={6} strokeOpacity={0.14 * glow} />
        </g>
      ) : null}
      <g clipPath={`url(#${p.id}-clip)`}>
        <rect width={WW} height={WH} fill="#0b0d12" />
        {content > 0 ? (
          <g opacity={content} clipPath={p.reveal !== undefined ? `url(#${p.id}-reveal)` : undefined}>
          <g transform={p.shift ? `translate(${p.shift.toFixed(1)},0)` : undefined}>
            <Sky look={base} />
            <Faces faces={faces} look={base} ids={p.defs} solid={p.solid ?? 1} />
            {lensOn && p.lens ? (
              <g clipPath={`url(#${p.id}-lens)`}>
                <Sky look={p.lens.mode} />
                <Faces faces={faces} look={p.lens.mode} ids={p.defs} />
              </g>
            ) : null}
            {paint > 0 ? (
              <g clipPath={`url(#${p.id}-paint)`}>
                <Sky look="paint" />
                <Faces faces={faces.slice(0, 1)} look="paint" ids={p.defs} />
                <PaintFloor cam={p.view.cam} ids={p.defs} pool={p.pool ?? 1} at={p.poolAt} />
                <Faces faces={faces.slice(1)} look="paint" ids={p.defs} />
                <rect width={WW} height={WH} fill={`url(#${p.defs}-grain)`} />
                <rect width={WW} height={WH} fill={`url(#${p.defs}-vig)`} />
              </g>
            ) : null}
            {lensOn && p.lens && p.lens.p < 1 ? (
              <g>
                <rect x={lensX - 3} y={0} width={6} height={WH} fill={FRAME} opacity={0.9} />
                <rect x={lensX - 26} y={0} width={52} height={WH} fill={FRAME} opacity={0.08} />
              </g>
            ) : null}
            {(p.sliceLines ?? 0) > 0 ? (
              <g stroke={FRAME} strokeOpacity={0.55 * (p.sliceLines ?? 0)} strokeWidth={1.5}>
                {Array.from({ length: slices - 1 }, (_, i) => (
                  <line key={i} x1={((i + 1) * WW) / slices} x2={((i + 1) * WW) / slices} y1={0} y2={WH} />
                ))}
              </g>
            ) : null}
            {paint > 0 && paint < slices && (p.edge ?? 1) > 0 ? (
              <g opacity={p.edge ?? 1}>
                <rect x={edgeX - 46} y={0} width={56} height={WH} fill={`url(#${p.defs}-edge)`} />
                <path d={washLine(edgeX, wob)} fill="none" stroke={PAINT} strokeWidth={2.2} />
              </g>
            ) : null}
            {p.peek && p.peek.o > 0 ? (
              <g stroke={FRAME} strokeWidth={2} opacity={p.peek.o}>
                <line x1={p.peek.x - (p.peek.w * p.peek.o) / 2} x2={p.peek.x - (p.peek.w * p.peek.o) / 2} y1={0} y2={WH} />
                <line x1={p.peek.x + (p.peek.w * p.peek.o) / 2} x2={p.peek.x + (p.peek.w * p.peek.o) / 2} y1={0} y2={WH} />
              </g>
            ) : null}
            {(p.dim ?? 0) > 0 ? <rect width={WW} height={WH} fill="#07080c" opacity={p.dim} /> : null}
          </g>
          </g>
        ) : null}
        {p.children}
      </g>
      <rect width={WW} height={WH} rx={18} fill="none" stroke={FRAME} strokeOpacity={0.35 + 0.6 * rim} strokeWidth={2 / s} />
    </g>
  );
}

/** A stage point from a point in a window's own units. */
export const winXY = (win: { x: number; y: number; w: number }, lx: number, ly: number): P2 => [
  win.x + (lx * win.w) / WW,
  win.y + (ly * win.w) / WW,
];
export const winH = (w: number) => (w * WH) / WW;

// ───────────────────────── a walking figure's path ─────────────────────────

/** Walk cycle radians per unit walked: two steps a stride. */
export const STEP = Math.PI / 0.75;

/** A player who keeps walking a small loop: the game is running. */
export function loopWalker(speed = 0.22, cx = 0, cz = 3.1, rx = 1.25, rz = 0.85, horizon = 100) {
  const pathAt = (t: number): [number, number] => {
    const u = t * speed;
    return [cx + rx * Math.sin(u), cz + rz * Math.sin(2 * u)];
  };
  const dt = 0.05;
  const arc = [0];
  let [x0, z0] = pathAt(0);
  for (let t = dt; t <= horizon; t += dt) {
    const [x, z] = pathAt(t);
    arc.push(arc[arc.length - 1] + Math.hypot(x - x0, z - z0));
    x0 = x;
    z0 = z;
  }
  return (t: number): Actor => {
    const [x, z] = pathAt(t);
    const [x2, z2] = pathAt(t + 0.1);
    const i = Math.min(arc.length - 1, Math.max(0, Math.floor(t / dt)));
    return { x, z, heading: Math.atan2(x2 - x, z2 - z), phase: arc[i] * STEP, stride: 0.8 };
  };
}

// ───────────────────────── words ─────────────────────────

export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  o = 1,
  anchor = 'middle',
  weight = 600,
  family = FONT,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  italic?: boolean;
}) {
  if (o <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={clamp(o)}
      textAnchor={anchor}
      fontFamily={family}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      style={{ letterSpacing: size >= 60 ? '-0.02em' : undefined }}
    >
      {children}
    </text>
  );
}

// ───────────────────────── props beside the window ─────────────────────────

/** A keyboard key with an up arrow; `lit` glows it, `dead` shakes it grey. */
export function KeyCap({ x, y, s = 1, o = 1, lit = 0, press = 0 }: { x: number; y: number; s?: number; o?: number; lit?: number; press?: number }) {
  if (o <= 0) return null;
  const dy = press * 5;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <rect x={-38} y={-30} width={76} height={70} rx={14} fill="#1a1d26" />
      <rect x={-38} y={-38 + dy} width={76} height={70} rx={14} fill={mix('#262a36', '#4a4030', lit)} stroke={mix('#5b6273', UNTESTED, lit)} strokeWidth={2.5} />
      <path d={`M0,${-20 + dy}L16,${2 + dy}H6V${16 + dy}H-6V${2 + dy}H-16Z`} fill={mix('#9aa3b5', '#fff3d1', lit)} />
      {lit > 0 ? <rect x={-48} y={-48 + dy} width={96} height={90} rx={20} fill="none" stroke={UNTESTED} strokeOpacity={0.35 * lit} strokeWidth={6} /> : null}
    </g>
  );
}

/** A thin ring that fills while you wait. */
export function Ring({ x, y, r, p, o = 1 }: { x: number; y: number; r: number; p: number; o?: number }) {
  if (o <= 0) return null;
  const c = 2 * Math.PI * r;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill="none" stroke="#2c313d" strokeWidth={7} />
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke={FRAME}
        strokeWidth={7}
        strokeLinecap="round"
        strokeDasharray={`${(c * clamp(p)).toFixed(1)} ${c.toFixed(1)}`}
        transform={`rotate(-90 ${x} ${y})`}
      />
    </g>
  );
}

/** A padlock. */
export function Padlock({ x, y, s = 1, o = 1, color = UNTESTED, glow = 0 }: { x: number; y: number; s?: number; o?: number; color?: string; glow?: number }) {
  if (o <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      {glow > 0 ? <circle r={40} fill={color} opacity={0.16 * glow} /> : null}
      {glow > 0 ? <circle r={26} fill={color} opacity={0.18 * glow} /> : null}
      <path d="M-11,-4V-14A11,11 0 0 1 11,-14V-4" fill="none" stroke={color} strokeWidth={5} />
      <rect x={-17} y={-5} width={34} height={27} rx={5} fill={color} />
      <circle cx={0} cy={6} r={3.6} fill="#2a2214" />
      <rect x={-1.6} y={7} width={3.2} height={8} fill="#2a2214" />
    </g>
  );
}

/** A paintbrush, bristles down-left. */
export function Brush({ x, y, s = 1, o = 1, rot = -35 }: { x: number; y: number; s?: number; o?: number; rot?: number }) {
  if (o <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      <rect x={-5} y={-92} width={10} height={60} rx={5} fill="#c9a27a" />
      <rect x={-7} y={-34} width={14} height={18} rx={2} fill="#c7ccd6" />
      <path d="M-8,-16C-10,0 -6,14 0,24C6,14 10,0 8,-16Z" fill={PAINT} />
      <path d="M-3,-14L-2,16M2,-14L1,18" stroke="#c45a3c" strokeWidth={1.2} opacity={0.7} />
    </g>
  );
}

/** A small gear, for the engine. */
export function Gear({ x, y, r = 34, o = 1, turn = 0, color = BLOCK }: { x: number; y: number; r?: number; o?: number; turn?: number; color?: string }) {
  if (o <= 0) return null;
  let d = '';
  const teeth = 10;
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2;
    const a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.78;
    d += `${i === 0 ? 'M' : 'L'}${(Math.cos(a0) * rr).toFixed(1)},${(Math.sin(a0) * rr).toFixed(1)}L${(Math.cos(a1) * rr).toFixed(1)},${(Math.sin(a1) * rr).toFixed(1)}`;
  }
  return (
    <g transform={`translate(${x},${y}) rotate(${turn})`} opacity={o}>
      <path d={`${d}Z`} fill="#20242f" stroke={color} strokeWidth={2.5} strokeLinejoin="round" />
      <circle r={r * 0.32} fill="none" stroke={color} strokeWidth={2.5} />
    </g>
  );
}

/** An empty dotted tick-box: something nobody checked. */
export function TickBox({ x, y, s = 30, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  if (o <= 0) return null;
  return (
    <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={5} fill="none" stroke={UNTESTED} strokeWidth={2.5} strokeDasharray="4 4" opacity={o} />
  );
}

// the decorative code: bars, not words
const CODE_LINES = (() => {
  const r = mulberry32(4242);
  const lines: { indent: number; toks: number[] }[] = [];
  let indent = 0;
  for (let i = 0; i < 16; i++) {
    const n = 1 + Math.floor(r() * 3);
    const toks = Array.from({ length: n }, () => 10 + Math.floor(r() * 34));
    lines.push({ indent, toks });
    if (r() < 0.3 && indent < 2) indent++;
    else if (r() < 0.35 && indent > 0) indent--;
  }
  return lines;
})();
export const CODE_N = CODE_LINES.length;

/** A column of code, typed as bars. `typed` 0..1, `hi` lights lines [a, b). */
export function CodeColumn({
  x,
  y,
  w = 150,
  lines = CODE_N,
  typed = 1,
  hi,
  glow = 0,
  dotted = 0,
  o = 1,
  color = CODE,
  gap = 17,
}: {
  x: number;
  y: number;
  w?: number;
  lines?: number;
  typed?: number;
  hi?: { a: number; b: number; u: number };
  glow?: number;
  dotted?: number;
  o?: number;
  color?: string;
  gap?: number;
}) {
  if (o <= 0) return null;
  const sc = w / 150;
  const shown = typed * lines;
  const els: ReactNode[] = [];
  for (let i = 0; i < lines; i++) {
    const L = CODE_LINES[i % CODE_N];
    const u = clamp(shown - i);
    if (u <= 0) break;
    let cx = x + L.indent * 14 * sc;
    const lit = hi && i >= hi.a && i < hi.b ? hi.u : 0;
    L.toks.forEach((t, k) => {
      const tw = t * sc * Math.min(1, u * 2);
      if (cx + tw > x + w) return;
      els.push(
        <rect
          key={`${i}-${k}`}
          x={cx}
          y={y + i * gap}
          width={tw}
          height={7}
          rx={3.5}
          fill={lit > 0 ? mix(color, '#ffffff', lit * 0.55) : color}
          opacity={(k === 0 ? 0.95 : 0.6) * (0.75 + 0.25 * glow)}
        />,
      );
      cx += tw + 6 * sc;
    });
  }
  const h = lines * gap;
  return (
    <g opacity={o}>
      {glow > 0 ? <rect x={x - 18} y={y - 16} width={w + 36} height={h + 22} rx={14} fill={color} opacity={0.1 * glow} /> : null}
      {els}
      {dotted > 0 ? (
        <rect x={x - 16} y={y - 14} width={w + 32} height={h + 18} rx={12} fill="none" stroke={UNTESTED} strokeWidth={2.5} strokeDasharray="3 7" strokeLinecap="round" opacity={dotted} />
      ) : null}
    </g>
  );
}

// the style picture: a charcoal sketch of a boat, on paper
const BOAT = (() => {
  const r = mulberry32(31);
  let water = '';
  for (let i = 0; i < 12; i++) {
    const y = 112 + i * 5 + r() * 2;
    const x = 8 + r() * 40;
    const l = 40 + r() * 80;
    water += `M${x.toFixed(0)},${y.toFixed(0)}q${(l / 2).toFixed(0)},${(r() * 3 - 1.5).toFixed(1)} ${l.toFixed(0)},0`;
  }
  let hatch = '';
  for (let i = 0; i < 9; i++) hatch += `M${(42 + i * 7).toFixed(0)},104l${-6},10`;
  return { water, hatch };
})();

// rows of V stitches, with a diamond worked in a second yarn in the middle
const KNIT = (() => {
  let d = '';
  let motif = '';
  for (let row = 0; row < 9; row++)
    for (let col = 0; col < 9; col++) {
      const x = 12 + col * 16;
      const y = 14 + row * 16;
      const st = `M${x},${y}l6,10l6,-10`;
      if (Math.abs(col - 4) + Math.abs(row - 4) === 2 || (col === 4 && row === 4)) motif += st;
      else d += st;
    }
  return { d, motif };
})();

/** The one style picture, a 160-unit square. `knit` turns it to knitted cloth; `court` shows a polished courtyard frame. */
export function StyleCard({
  x,
  y,
  s = 1,
  o = 1,
  knit = 0,
  glow = 0,
  court,
}: {
  x: number;
  y: number;
  s?: number;
  o?: number;
  knit?: number;
  glow?: number;
  court?: ReactNode;
}) {
  if (o <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      {glow > 0 ? <rect x={-12} y={-12} width={184} height={184} rx={18} fill={PAINT} opacity={0.18 * glow} /> : null}
      <rect width={160} height={160} rx={6} fill={PAPER_SKY} />
      <g opacity={1 - knit}>
        <circle cx={118} cy={38} r={14} fill="none" stroke={CHAR} strokeWidth={1.4} opacity={0.6} />
        <path d="M20,104C40,118 112,118 136,102L128,100H28Z" fill="#5b5048" stroke={CHAR} strokeWidth={2} />
        <path d={BOAT.hatch} stroke="#e8dfcf" strokeWidth={1} opacity={0.5} />
        <path d="M78,98V28" stroke={CHAR} strokeWidth={2.4} />
        <path d="M80,32L118,94H80Z" fill="#d8ccb6" stroke={CHAR} strokeWidth={1.6} />
        <path d="M76,40L46,94H76Z" fill="#c4b59c" stroke={CHAR} strokeWidth={1.4} />
        <path d="M84,46l20,34M84,58l14,24M84,70l8,14" stroke={CHAR} strokeWidth={0.9} opacity={0.5} />
        <path d={BOAT.water} stroke={CHAR} strokeWidth={1} opacity={0.45} fill="none" />
      </g>
      {knit > 0 ? (
        <g opacity={knit}>
          {/* light wool, as light as the paper of the sketch, so it reads on the dark stage; the stitches dark enough to see */}
          <rect width={160} height={160} rx={6} fill="#ead9c4" />
          <path d={KNIT.d} stroke="#a8745c" strokeWidth={3} fill="none" strokeLinejoin="round" />
          <path d={KNIT.motif} stroke="#b4442f" strokeWidth={3.4} fill="none" strokeLinejoin="round" />
        </g>
      ) : null}
      {court}
      <rect width={160} height={160} rx={6} fill="none" stroke={glow > 0 ? mix('#8a7f70', PAINT, glow) : '#8a7f70'} strokeWidth={glow > 0 ? 2 + glow * 2 : 2} />
    </g>
  );
}

/** A dot that orbits a centre: the little team of agents that keeps the world's state. */
export function AgentDots({ x, y, r = 30, n = 5, turn = 0, o = 1 }: { x: number; y: number; r?: number; n?: number; turn?: number; o?: number }) {
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={STATE} strokeOpacity={0.25} strokeWidth={1.5} />
      {Array.from({ length: n }, (_, i) => {
        const a = turn + (i / n) * Math.PI * 2;
        return <circle key={i} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r * 0.55} r={6.5} fill={STATE} />;
      })}
      <circle cx={x} cy={y} r={8} fill={STATE} opacity={0.6} />
    </g>
  );
}

/** A camera glyph. */
export function CameraGlyph({ x, y, s = 1, o = 1, color = INK }: { x: number; y: number; s?: number; o?: number; color?: string }) {
  if (o <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o} fill="none" stroke={color} strokeWidth={2.4} strokeLinejoin="round">
      <rect x={-20} y={-13} width={30} height={26} rx={4} />
      <path d="M10,-6L22,-13V13L10,6" />
    </g>
  );
}

/** A soft round glow, cheap. */
export function Glow({ x, y, r, color, o = 1 }: { x: number; y: number; r: number; color: string; o?: number }) {
  if (o <= 0) return null;
  return (
    <g fill={color}>
      <circle cx={x} cy={y} r={r} opacity={0.08 * o} />
      <circle cx={x} cy={y} r={r * 0.66} opacity={0.1 * o} />
      <circle cx={x} cy={y} r={r * 0.36} opacity={0.14 * o} />
    </g>
  );
}

/** The one lamp over the bench: a faint warm pool behind the window. */
export function Lamp({ id, x, y, w, o = 1 }: { id: string; x: number; y: number; w: number; o?: number }) {
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      <defs>
        <radialGradient id={`${id}-lamp`}>
          <stop offset="0" stopColor="#ffd9b0" stopOpacity={0.11} />
          <stop offset="0.55" stopColor="#ffb98a" stopOpacity={0.045} />
          <stop offset="1" stopColor="#ffb98a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={x} cy={y} rx={w * 0.85} ry={w * 0.55} fill={`url(#${id}-lamp)`} />
    </g>
  );
}

/** The window's place on the stage, as one channel. */
export interface Place {
  x: number;
  y: number;
  w: number;
}
export const placeAt = (cx: number, cy: number, w: number): Place => ({ x: cx - w / 2, y: cy - winH(w) / 2, w });

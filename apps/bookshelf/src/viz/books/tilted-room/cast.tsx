// The Tilted Room: the recurring cast — a real room drawn on a glass ball, its flat (equirectangular) maps,
// the amber window pin, the thread between two maps, the score bar and the feature strip.
//
// The room is a box around the camera. Every mark is a 3D line on its walls, normalised onto the unit sphere, so a
// tilt is a true rotation and a map is the true longitude/latitude unrolling of the rotated directions.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const INK = '#e8eef5';
export const MAPC = '#9fb3c8';
export const AMBER = '#ffb454';
export const TEACH = '#5ad1c5';
export const STUD = '#ff7a6b';
export const DIM = '#8da2be';
export const FONT = colors.font.ui;

// ───────────────────────── small math ─────────────────────────

export type V3 = [number, number, number];
export type Quat = [number, number, number, number]; // w, x, y, z
export type M3 = number[]; // row-major 3×3
export type P2 = [number, number];

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
const TAU = Math.PI * 2;

export const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

export const qIdent: Quat = [1, 0, 0, 0];
export function qAxis(axis: V3, deg: number): Quat {
  const [x, y, z] = norm(axis);
  const h = (deg * Math.PI) / 360;
  const s = Math.sin(h);
  return [Math.cos(h), x * s, y * s, z * s];
}
export function qMul(a: Quat, b: Quat): Quat {
  const [aw, ax, ay, az] = a;
  const [bw, bx, by, bz] = b;
  return [
    aw * bw - ax * bx - ay * by - az * bz,
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
  ];
}
const qNorm = (q: Quat): Quat => {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
/** Channel interpolator for rotations (normalised lerp along the short way). */
export const quatInterp = (a: Quat, b: Quat) => {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const c: Quat = d < 0 ? [-b[0], -b[1], -b[2], -b[3]] : [b[0], b[1], b[2], b[3]];
  return (u: number): Quat => qNorm([lerp(a[0], c[0], u), lerp(a[1], c[1], u), lerp(a[2], c[2], u), lerp(a[3], c[3], u)]);
};
export function qMat(q: Quat): M3 {
  const [w, x, y, z] = q;
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
    2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
    2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y),
  ];
}
export function mMul(a: M3, b: M3): M3 {
  const r: number[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]);
  return r;
}
export const apply = (m: M3, v: V3): V3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
export const transpose = (m: M3): M3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
export const I3: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** How we look at the ball from outside: turn it about the vertical (yaw), then lean its top toward us (pitch). */
export function viewMat(yawDeg: number, pitchDeg: number): M3 {
  const y = (yawDeg * Math.PI) / 180;
  const p = (pitchDeg * Math.PI) / 180;
  const rz: M3 = [Math.cos(y), -Math.sin(y), 0, Math.sin(y), Math.cos(y), 0, 0, 0, 1];
  const ry: M3 = [Math.cos(p), 0, Math.sin(p), 0, 1, 0, -Math.sin(p), 0, Math.cos(p)];
  return mMul(ry, rz);
}

/** The camera tilting a quarter turn: the window (straight ahead, +x) is carried up to the zenith (+z). */
export const TILT: Quat = qAxis([0, 1, 0], -90);
export const tiltBy = (deg: number): Quat => qAxis([0, 1, 0], -deg);

// ───────────────────────── the room ─────────────────────────

const RW = 1; // window wall at x = +RW
const RD = 1.25; // side walls at y = ±RD
const FL = -0.85; // floor
const CE = 0.72; // ceiling

function line3(a: V3, b: V3, n = 26): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    out.push(norm([lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]));
  }
  return out;
}
function ring3(corners: V3[], n = 18): V3[] {
  const out: V3[] = [];
  corners.forEach((c, i) => {
    const d = corners[(i + 1) % corners.length];
    const part = line3(c, d, n);
    out.push(...part.slice(0, -1));
  });
  out.push(out[0]);
  return out;
}
function circle3(c: V3, r: number, n = 28): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    out.push(norm([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), c[2]]));
  }
  return out;
}

const X = [-RW, RW];
const Y = [-RD, RD];
const edges: V3[][] = [];
for (const x of X) for (const y of Y) edges.push(line3([x, y, FL], [x, y, CE], 30));
for (const z of [FL, CE]) {
  edges.push(line3([-RW, -RD, z], [RW, -RD, z], 30));
  edges.push(line3([-RW, RD, z], [RW, RD, z], 30));
  edges.push(line3([-RW, -RD, z], [-RW, RD, z], 30));
  edges.push(line3([RW, -RD, z], [RW, RD, z], 30));
}
// the door, on the wall to the right of the window
const DOOR: V3[] = [
  [0.12, RD, FL],
  [0.12, RD, 0.36],
  [0.66, RD, 0.36],
  [0.66, RD, FL],
];
const door: V3[][] = [
  [...line3(DOOR[0], DOOR[1]), ...line3(DOOR[1], DOOR[2]).slice(1), ...line3(DOOR[2], DOOR[3]).slice(1)],
  line3([0.56, RD, -0.2], [0.56, RD, -0.12], 4),
];
// the lamp, hanging from the ceiling between the window and the left wall
const LAMP_AT: V3 = [0.42, -0.5, 0.46];
const lamp: V3[][] = [
  line3([LAMP_AT[0], LAMP_AT[1], CE], [LAMP_AT[0], LAMP_AT[1], 0.56], 8),
  circle3([LAMP_AT[0], LAMP_AT[1], 0.47], 0.15),
  circle3([LAMP_AT[0], LAMP_AT[1], 0.56], 0.05, 14),
];
export const LAMP_DIR = norm([LAMP_AT[0], LAMP_AT[1], 0.43]);
// the window, straight ahead, a little below eye level so that a quarter tilt leaves it just short of the zenith
const WZ0 = -0.36;
const WZ1 = 0.24;
const WY = 0.42;
const WIN: V3[] = [
  [RW, -WY, WZ0],
  [RW, WY, WZ0],
  [RW, WY, WZ1],
  [RW, -WY, WZ1],
];
export const WIN_RING = ring3(WIN, 22);
const winBars: V3[][] = [line3([RW, 0, WZ0], [RW, 0, WZ1], 16), line3([RW, -WY, -0.06], [RW, WY, -0.06], 16)];
export const WIN_DIR = norm([RW, 0, -0.06]);
export const DOOR_DIR = norm([0.12, RD, 0.36]);
export const FLOOR_RING = ring3(
  [
    [RW, -RD, FL],
    [RW, RD, FL],
    [-RW, RD, FL],
    [-RW, -RD, FL],
  ],
  24,
);
export const CEIL_RING = ring3(
  [
    [RW, -RD, CE],
    [-RW, -RD, CE],
    [-RW, RD, CE],
    [RW, RD, CE],
  ],
  24,
);

export const ROOM_LINES: V3[][] = [...edges, ...door, ...lamp];
/** The door as a closed region, and the window wall (floor to ceiling) as one. */
export const DOOR_RING = ring3(DOOR, 16);
export const WALL_RING = ring3(
  [
    [RW, -RD, FL],
    [RW, RD, FL],
    [RW, RD, CE],
    [RW, -RD, CE],
  ],
  28,
);
export const WIN_LINES: V3[][] = [WIN_RING, ...winBars];

/** A few spots that can be matched between two views (door corner, lamp, window). */
export const MATCH_DIRS: V3[] = [DOOR_DIR, LAMP_DIR, WIN_DIR];

// the camera's own grid of directions: meridians every 30°, parallels every 30°
const GRAT: V3[][] = [];
const ll = (lon: number, lat: number): V3 => {
  const a = (lon * Math.PI) / 180;
  const b = (lat * Math.PI) / 180;
  return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
};
for (let lon = -180; lon < 180; lon += 30) {
  const pts: V3[] = [];
  for (let lat = -90; lat <= 90; lat += 6) pts.push(ll(lon, lat));
  GRAT.push(pts);
}
for (const lat of [-60, -30, 0, 30, 60]) {
  const pts: V3[] = [];
  for (let lon = -180; lon <= 180; lon += 6) pts.push(ll(lon, lat));
  GRAT.push(pts);
}
export { ll as dirOf };

// ───────────────────────── projections ─────────────────────────

const lonlat = (v: V3): P2 => [Math.atan2(v[1], v[0]), Math.asin(clamp(v[2], -1, 1))];

/** A direction's place on a flat map centred at (cx, cy), w wide (h = w/2). */
export function mapXY(v: V3, cx: number, cy: number, w: number): P2 {
  const [lon, lat] = lonlat(v);
  return [cx + (lon / Math.PI) * (w / 2), cy - (lat / (Math.PI / 2)) * (w / 4)];
}
/** A direction's place on the ball (after the view is applied): x, y and how far it faces us. */
export function ballXY(v: V3, cx: number, cy: number, r: number): [number, number, number] {
  return [cx + v[1] * r, cy - v[2] * r, v[0]];
}
/** Where on a map a point (x, y) looks, as a direction. */
export function mapDir(x: number, y: number, cx: number, cy: number, w: number): V3 {
  const lon = ((x - cx) / (w / 2)) * Math.PI;
  const lat = (-(y - cy) / (w / 4)) * (Math.PI / 2);
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

/** Lines on a map, unwrapped across the seam and drawn again one map-width either side (clip to the map). */
function mapLines(lines: V3[][], m: M3, cx: number, cy: number, w: number): string {
  let d = '';
  const sx = w / TAU;
  const sy = w / 4 / (Math.PI / 2);
  for (const line of lines) {
    const lons: number[] = [];
    const lats: number[] = [];
    let prev = 0;
    line.forEach((p, i) => {
      const [lon0, lat] = lonlat(apply(m, p));
      let lon = lon0;
      if (i > 0) {
        while (lon - prev > Math.PI) lon -= TAU;
        while (lon - prev < -Math.PI) lon += TAU;
      }
      prev = lon;
      lons.push(lon);
      lats.push(lat);
    });
    const lo = Math.min(...lons);
    const hi = Math.max(...lons);
    for (let k = -2; k <= 2; k++) {
      if (hi + k * TAU < -Math.PI || lo + k * TAU > Math.PI) continue;
      lons.forEach((lon, i) => {
        d += `${i ? 'L' : 'M'}${f1(cx + (lon + k * TAU) * sx)} ${f1(cy - lats[i] * sy)}`;
      });
    }
  }
  return d;
}

/** A filled region on a map; a ring that goes round a pole is closed along that pole's edge. */
export function mapFill(ring: V3[], m: M3, cx: number, cy: number, w: number): string {
  const lons: number[] = [];
  const lats: number[] = [];
  let prev = 0;
  ring.forEach((p, i) => {
    const [lon0, lat] = lonlat(apply(m, p));
    let lon = lon0;
    if (i > 0) {
      while (lon - prev > Math.PI) lon -= TAU;
      while (lon - prev < -Math.PI) lon += TAU;
    }
    prev = lon;
    lons.push(lon);
    lats.push(lat);
  });
  const turn = lons[lons.length - 1] - lons[0];
  if (Math.abs(turn) > Math.PI) {
    let k = 0;
    for (let i = 1; i < lats.length; i++) if (Math.abs(lats[i]) > Math.abs(lats[k])) k = i;
    const pole = lats[k] > 0 ? Math.PI / 2 : -Math.PI / 2;
    lons.push(lons[lons.length - 1], lons[0]);
    lats.push(pole, pole);
  }
  const sx = w / TAU;
  const sy = w / 4 / (Math.PI / 2);
  const lo = Math.min(...lons);
  const hi = Math.max(...lons);
  let d = '';
  for (let k = -2; k <= 2; k++) {
    if (hi + k * TAU < -Math.PI || lo + k * TAU > Math.PI) continue;
    lons.forEach((lon, i) => {
      d += `${i ? 'L' : 'M'}${f1(cx + (lon + k * TAU) * sx)} ${f1(cy - lats[i] * sy)}`;
    });
    d += 'Z';
  }
  return d;
}

/** Lines on the ball, split into the half facing us and the half seen through the glass. */
function ballLines(lines: V3[][], m: M3, cx: number, cy: number, r: number): [string, string] {
  let front = '';
  let back = '';
  for (const line of lines) {
    let side = 0;
    let last: [number, number, number] | null = null;
    for (const p of line) {
      const q = ballXY(apply(m, p), cx, cy, r);
      const s = q[2] >= 0 ? 1 : -1;
      if (s !== side) {
        if (last) {
          // start the new run where the old one ended, so the line has no gap at the rim
          const start = `M${f1(last[0])} ${f1(last[1])}`;
          if (s > 0) front += start;
          else back += start;
        } else if (s > 0) front += `M${f1(q[0])} ${f1(q[1])}`;
        else back += `M${f1(q[0])} ${f1(q[1])}`;
        side = s;
      }
      const seg = `L${f1(q[0])} ${f1(q[1])}`;
      if (s > 0) front += seg;
      else back += seg;
      last = q;
    }
  }
  return [front, back];
}

/** A small filled region on the ball: the part facing us (or the back part), pushed onto the rim where it turns away. */
function ballFill(ring: V3[], m: M3, cx: number, cy: number, r: number, facing: 1 | -1): string {
  const pts = ring.map((p) => ballXY(apply(m, p), cx, cy, r));
  if (!pts.some((q) => q[2] * facing > 0)) return '';
  return (
    pts
      .map((q, i) => {
        let x = q[0];
        let y = q[1];
        if (q[2] * facing < 0) {
          const dx = x - cx;
          const dy = y - cy;
          const l = Math.hypot(dx, dy) || 1;
          x = cx + (dx / l) * r;
          y = cy + (dy / l) * r;
        }
        return `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`;
      })
      .join('') + 'Z'
  );
}

// ───────────────────────── the room ball ─────────────────────────

export interface BallProps {
  id: string;
  cx: number;
  cy: number;
  r: number;
  /** the room's rotation (the camera's tilt) */
  room: M3;
  /** how we look at the ball */
  view: M3;
  opacity?: number;
  /** 0..1, the amber pin in the window */
  pin?: number;
  /** a slow breathing phase, for the glow */
  breath?: number;
  /** how bright the room drawing is */
  ink?: number;
  /** 0..1, the camera's own faint grid */
  grid?: number;
  /** draw an empty ball (just the glass and the grid) */
  bare?: boolean;
  children?: ReactNode;
}

export function RoomBall({ id, cx, cy, r, room, view, opacity = 1, pin = 0, breath = 0, ink = 1, grid = 1, bare = false, children }: BallProps) {
  if (opacity <= 0.001 || r <= 0.5) return null;
  const m = mMul(view, room);
  const [gf, gb] = ballLines(GRAT, view, cx, cy, r);
  const [rf, rb] = bare ? ['', ''] : ballLines(ROOM_LINES, m, cx, cy, r);
  const [wf, wb] = bare ? ['', ''] : ballLines(WIN_LINES, m, cx, cy, r);
  const winF = bare ? '' : ballFill(WIN_RING, m, cx, cy, r, 1);
  const winB = bare ? '' : ballFill(WIN_RING, m, cx, cy, r, -1);
  const pinP = ballXY(apply(m, WIN_DIR), cx, cy, r);
  const lampP = ballXY(apply(m, LAMP_DIR), cx, cy, r);
  const sw = Math.max(1.1, r / 110);
  const glow = 0.8 + 0.2 * Math.sin(breath * TAU);
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-glass`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#dbe7f5" stopOpacity={0.16} />
          <stop offset="55%" stopColor="#8fa6c4" stopOpacity={0.07} />
          <stop offset="92%" stopColor="#0b1018" stopOpacity={0.35} />
          <stop offset="100%" stopColor="#dbe7f5" stopOpacity={0.12} />
        </radialGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor={INK} stopOpacity={0} />
          <stop offset="84%" stopColor={INK} stopOpacity={0.09} />
          <stop offset="100%" stopColor={INK} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-shine`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.32} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r * 1.22} fill={`url(#${id}-halo)`} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-glass)`} />
      {grid > 0 && (
        <>
          <path d={gb} fill="none" stroke={MAPC} strokeOpacity={0.07 * grid} strokeWidth={1} />
          <path d={gf} fill="none" stroke={MAPC} strokeOpacity={0.2 * grid} strokeWidth={1} />
        </>
      )}
      {winB && <path d={winB} fill={AMBER} fillOpacity={0.12 * ink} />}
      <path d={rb} fill="none" stroke={INK} strokeOpacity={0.2 * ink} strokeWidth={sw * 0.8} strokeLinejoin="round" />
      <path d={wb} fill="none" stroke={AMBER} strokeOpacity={0.3 * ink} strokeWidth={sw * 0.8} />
      {winF && (
        <>
          <path d={winF} fill={AMBER} fillOpacity={0.5 * glow * ink} />
          <path d={winF} fill="none" stroke={AMBER} strokeOpacity={0.25 * ink} strokeWidth={sw * 7} strokeLinejoin="round" />
        </>
      )}
      <path d={rf} fill="none" stroke={INK} strokeOpacity={0.13 * ink} strokeWidth={sw * 5} strokeLinejoin="round" strokeLinecap="round" />
      <path d={rf} fill="none" stroke={INK} strokeOpacity={0.92 * ink} strokeWidth={sw * 1.4} strokeLinejoin="round" strokeLinecap="round" />
      <path d={wf} fill="none" stroke={AMBER} strokeOpacity={ink} strokeWidth={sw * 2} strokeLinejoin="round" />
      {!bare && lampP[2] > -0.2 && (
        <circle cx={lampP[0]} cy={lampP[1]} r={sw * 5} fill={INK} opacity={0.35 * ink * clamp(lampP[2] * 3 + 0.6)} />
      )}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeOpacity={0.75} strokeWidth={Math.max(1.4, r / 90)} />
      <ellipse
        cx={cx - r * 0.38}
        cy={cy - r * 0.48}
        rx={r * 0.32}
        ry={r * 0.17}
        transform={`rotate(-32 ${cx - r * 0.38} ${cy - r * 0.48})`}
        fill={`url(#${id}-shine)`}
      />
      {pin > 0 && !bare && <Pin x={pinP[0]} y={pinP[1]} s={Math.max(0.7, r / 190)} opacity={pin * (pinP[2] >= 0 ? 1 : 0.35)} breath={breath} />}
      {children}
    </g>
  );
}

/** The pin's place on a ball. */
export function ballPin(room: M3, view: M3, cx: number, cy: number, r: number): [number, number, number] {
  return ballXY(apply(mMul(view, room), WIN_DIR), cx, cy, r);
}

// ───────────────────────── the flat map ─────────────────────────

export interface MapProps {
  id: string;
  cx: number;
  cy: number;
  w: number;
  room: M3;
  opacity?: number;
  /** frame colour */
  edge?: string;
  edgeWidth?: number;
  /** 0..1 how bright the room drawing is */
  ink?: number;
  breath?: number;
  pin?: number;
  /** draw over the picture, inside the map's clip */
  children?: ReactNode;
  /** draw under the room lines, inside the clip */
  under?: ReactNode;
}

export function RoomMap({ id, cx, cy, w, room, opacity = 1, edge = MAPC, edgeWidth = 2, ink = 1, breath = 0, pin = 0, children, under }: MapProps) {
  if (opacity <= 0.001 || w < 2) return null;
  const h = w / 2;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const sw = Math.max(1, w / 360);
  const lines = mapLines(ROOM_LINES, room, cx, cy, w);
  const wl = mapLines(WIN_LINES, room, cx, cy, w);
  const win = mapFill(WIN_RING, room, cx, cy, w);
  const floor = mapFill(FLOOR_RING, room, cx, cy, w);
  const glow = 0.82 + 0.18 * Math.sin(breath * TAU);
  const pinP = mapXY(apply(room, WIN_DIR), cx, cy, w);
  const lampP = mapXY(apply(room, LAMP_DIR), cx, cy, w);
  const gx: number[] = [];
  for (let i = 1; i < 12; i++) gx.push(x0 + (i * w) / 12);
  const gy = [1, 2, 3, 4, 5].map((i) => y0 + (i * h) / 6);
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect x={x0} y={y0} width={w} height={h} />
        </clipPath>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0c1119" stopOpacity={0.9} />
          <stop offset="100%" stopColor="#111823" stopOpacity={0.9} />
        </linearGradient>
      </defs>
      <rect x={x0 - 10} y={y0 - 10} width={w + 20} height={h + 20} rx={6} fill="none" stroke={edge} strokeOpacity={0.08} strokeWidth={10} />
      <rect x={x0} y={y0} width={w} height={h} fill={`url(#${id}-bg)`} />
      <g clipPath={`url(#${id}-clip)`}>
        {gx.map((x) => (
          <line key={`x${x}`} x1={x} x2={x} y1={y0} y2={y0 + h} stroke={MAPC} strokeOpacity={0.12} strokeWidth={1} />
        ))}
        {gy.map((y) => (
          <line key={`y${y}`} x1={x0} x2={x0 + w} y1={y} y2={y} stroke={MAPC} strokeOpacity={0.12} strokeWidth={1} />
        ))}
        <path d={floor} fill={MAPC} fillOpacity={0.07 * ink} />
        {under}
        <path d={win} fill={AMBER} fillOpacity={0.5 * glow * ink} />
        <path d={lines} fill="none" stroke={INK} strokeOpacity={0.12 * ink} strokeWidth={sw * 4.5} strokeLinejoin="round" />
        <path d={lines} fill="none" stroke={INK} strokeOpacity={0.85 * ink} strokeWidth={sw * 1.3} strokeLinejoin="round" />
        <path d={wl} fill="none" stroke={AMBER} strokeOpacity={0.3 * ink} strokeWidth={sw * 6} strokeLinejoin="round" />
        <path d={wl} fill="none" stroke={AMBER} strokeOpacity={ink} strokeWidth={sw * 1.8} strokeLinejoin="round" />
        <circle cx={lampP[0]} cy={lampP[1]} r={sw * 6} fill={INK} opacity={0.3 * ink} />
        {children}
      </g>
      <rect x={x0} y={y0} width={w} height={h} fill="none" stroke={edge} strokeWidth={edgeWidth} />
      {pin > 0 && <Pin x={pinP[0]} y={pinP[1]} s={Math.max(0.7, w / 560)} opacity={pin} breath={breath} />}
    </g>
  );
}

/** Where a direction (in the room's own frame) sits on a map with this rotation. */
export function mapPin(room: M3, cx: number, cy: number, w: number, dir: V3 = WIN_DIR): P2 {
  return mapXY(apply(room, dir), cx, cy, w);
}

// ───────────────────────── unrolling ─────────────────────────

/**
 * The ball peeling open into its map. u = 0 is the ball seen straight on (window at the centre), u = 1 the map.
 * The projection family runs from orthographic to equirectangular: x = sin(aλ)/a · lerp(cos φ, 1, u),
 * y = lerp(sin φ, φ, u), with a running from 1 to 0, so the back of the ball swings round as the map opens.
 */
export interface UnrollProps {
  id: string;
  u: number;
  ball: { cx: number; cy: number; r: number };
  map: { cx: number; cy: number; w: number };
  room: M3;
  /** how the ball is seen at u = 0; ease it to I3 as u reaches 1 (see unrollView) */
  view?: M3;
  opacity?: number;
  breath?: number;
  edge?: string;
  /** 0..1 how bright the room drawing is */
  ink?: number;
}

/** The unrolling projection: where (lon, lat) lands at stage u, and which longitudes are still in front. */
function unrollProj(u: number, ball: { cx: number; cy: number; r: number }, map: { cx: number; cy: number; w: number }) {
  const a = lerp(1, 0.0001, u);
  const cx = lerp(ball.cx, map.cx, u);
  const cy = lerp(ball.cy, map.cy, u);
  const s = lerp(ball.r, map.w / TAU, u);
  const fold = Math.PI / 2 / a;
  const proj = (lon: number, lat: number): P2 => {
    const x = (Math.sin(a * lon) / a) * lerp(Math.cos(lat), 1, u);
    const y = lerp(Math.sin(lat), lat, u);
    return [cx + x * s, cy - y * s];
  };
  return { proj, fold };
}

/** Lines through the unrolling projection: [in front, seen through the glass]. */
export function unrollPaths(
  lines: V3[][],
  m: M3,
  u: number,
  ball: { cx: number; cy: number; r: number },
  map: { cx: number; cy: number; w: number },
): [string, string] {
  const { proj, fold } = unrollProj(u, ball, map);
  let bright = '';
  let faint = '';
  for (const line of lines) {
    let prevLon = 0;
    let prevVis: boolean | null = null;
    let prevP: P2 | null = null;
    line.forEach((p, i) => {
      const [lon, lat] = lonlat(apply(m, p));
      const vis = Math.abs(lon) <= fold + 1e-9;
      const pt = proj(lon, lat);
      const jump = i > 0 && Math.abs(lon - prevLon) > Math.PI;
      const s2 = `${f1(pt[0])} ${f1(pt[1])}`;
      if (i === 0 || jump || vis !== prevVis) {
        const startAt = !jump && prevP && vis !== prevVis ? `M${f1(prevP[0])} ${f1(prevP[1])}L${s2}` : `M${s2}`;
        if (vis) bright += startAt;
        else faint += startAt;
      } else if (vis) bright += `L${s2}`;
      else faint += `L${s2}`;
      prevLon = lon;
      prevVis = vis;
      prevP = pt;
    });
  }
  return [bright, faint];
}

export function Unroll({ id, u, ball, map, room, view = I3, opacity = 1, breath = 0, edge = MAPC, ink = 1 }: UnrollProps) {
  if (opacity <= 0.001) return null;
  const { proj } = unrollProj(u, ball, map);
  // how far the drawing can reach at this stage, so nothing (the smeared window above all) leaves its panel
  const a = lerp(1, 0.0001, u);
  const sc = lerp(ball.r, map.w / TAU, u);
  const reachX = sc * (a >= 0.5 ? 1 / a : Math.sin(a * Math.PI) / a) + 3;
  const reachY = sc * lerp(1, Math.PI / 2, u) + 3;
  const m = mMul(view, room);
  const fill = (ring: V3[]): string => {
    const pts = ring.map((p) => lonlat(apply(m, p)));
    const lons = pts.map((q) => q[0]);
    const lats = pts.map((q) => q[1]);
    for (let i = 1; i < lons.length; i++) {
      while (lons[i] - lons[i - 1] > Math.PI) lons[i] -= TAU;
      while (lons[i] - lons[i - 1] < -Math.PI) lons[i] += TAU;
    }
    const turn = lons[lons.length - 1] - lons[0];
    const all: P2[] = lons.map((l, i) => [l, lats[i]]);
    if (Math.abs(turn) > Math.PI) {
      const pole = lats.reduce((m2, v) => (Math.abs(v) > Math.abs(m2) ? v : m2), 0) > 0 ? Math.PI / 2 : -Math.PI / 2;
      const l1 = lons[lons.length - 1];
      const l0 = lons[0];
      for (let i = 0; i <= 24; i++) all.push([lerp(l1, l0, i / 24), pole]);
    }
    const wraps = Math.abs(turn) > Math.PI;
    const shift = wraps ? 0 : Math.round(lons.reduce((a2, b) => a2 + b, 0) / lons.length / TAU) * TAU;
    // a ring round a pole spans a whole map width: draw it again one width either side, in one path, so the
    // overlap is filled once and the clip keeps only what lies on the map
    const copies = wraps ? [0, TAU, -TAU] : [0];
    return copies
      .map(
        (k) =>
          all.map(([lon, lat], i) => {
            const p = proj(lon - shift + k, lat);
            return `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`;
          }).join('') + 'Z',
      )
      .join('');
  };
  const [gf, gb] = unrollPaths(GRAT, view, u, ball, map);
  const [rf, rb] = unrollPaths(ROOM_LINES, m, u, ball, map);
  const [wf, wb] = unrollPaths(WIN_LINES, m, u, ball, map);
  const win = fill(WIN_RING);
  const sw = lerp(Math.max(1.1, ball.r / 110), Math.max(1, map.w / 360), u);
  const glow = 0.82 + 0.18 * Math.sin(breath * TAU);
  const glass = clamp(1 - u * 2.2);
  const frame = clamp(u * 1.6 - 0.5);
  const br = lerp(ball.r, ball.r * 1.5, u);
  const bcx = lerp(ball.cx, map.cx, u);
  const bcy = lerp(ball.cy, map.cy, u);
  // the panel grows round the drawing as it opens, and is exactly the map's frame at u = 1
  const halfW = Math.min(reachX, map.w / 2);
  const halfH = Math.min(reachY, map.w / 4);
  const x0 = bcx - halfW;
  const y0 = bcy - halfH;
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={`${id}-reach`}>
          <rect x={frame > 0 ? x0 : bcx - reachX} y={frame > 0 ? y0 : bcy - reachY} width={frame > 0 ? halfW * 2 : reachX * 2} height={frame > 0 ? halfH * 2 : reachY * 2} />
        </clipPath>
      </defs>
      {glass > 0 && <circle cx={bcx} cy={bcy} r={br} fill="#c9d8ea" fillOpacity={0.06 * glass} stroke={INK} strokeOpacity={0.75 * glass} strokeWidth={1.8} />}
      {frame > 0 && <rect x={x0} y={y0} width={halfW * 2} height={halfH * 2} fill="#0d131c" fillOpacity={0.9 * frame} stroke={edge} strokeOpacity={frame} strokeWidth={2} />}
      <g clipPath={`url(#${id}-reach)`}>
      <path d={gb} fill="none" stroke={MAPC} strokeOpacity={0.07 * (1 - u)} strokeWidth={1} />
      <path d={gf} fill="none" stroke={MAPC} strokeOpacity={lerp(0.2, 0.12, u)} strokeWidth={1} />
      <path d={win} fill={AMBER} fillOpacity={0.5 * glow * ink} />
      <path d={rb} fill="none" stroke={INK} strokeOpacity={0.2 * ink} strokeWidth={sw * 0.8} />
      <path d={wb} fill="none" stroke={AMBER} strokeOpacity={0.3 * ink} strokeWidth={sw * 0.8} />
      <path d={rf} fill="none" stroke={INK} strokeOpacity={0.12 * ink} strokeWidth={sw * 4.5} strokeLinejoin="round" />
      <path d={rf} fill="none" stroke={INK} strokeOpacity={0.9 * ink} strokeWidth={sw * 1.35} strokeLinejoin="round" />
      <path d={wf} fill="none" stroke={AMBER} strokeOpacity={0.3 * ink} strokeWidth={sw * 6} />
      <path d={wf} fill="none" stroke={AMBER} strokeOpacity={ink} strokeWidth={sw * 1.9} />
      </g>
    </g>
  );
}

/** The view for unrolling at stage u: from the ball's view at 0 to straight-on at 1. */
export const unrollView = (view: Quat, u: number): M3 => qMat(quatInterp(view, qIdent)(u));

/** The quaternion for viewMat(yaw, pitch). */
export const viewQuat = (yawDeg: number, pitchDeg: number): Quat => qMul(qAxis([0, 1, 0], pitchDeg), qAxis([0, 0, 1], yawDeg));

/** The 16 × 8 patch grid as lines on the sphere (meridians and parallels every 22.5°). */
export const GRID16: V3[][] = (() => {
  const out: V3[][] = [];
  for (let k = 0; k <= 16; k++) {
    const lon = -180 + k * 22.5;
    const pts: V3[] = [];
    for (let lat = -90; lat <= 90; lat += 4.5) pts.push(ll(k === 16 ? 179.999 : k === 0 ? -179.999 : lon, lat));
    out.push(pts);
  }
  for (let j = 1; j < 8; j++) {
    const lat = -90 + j * 22.5;
    const pts: V3[] = [];
    for (let lon = -180; lon <= 180; lon += 4.5) pts.push(ll(Math.max(-179.999, Math.min(179.999, lon)), lat));
    out.push(pts);
  }
  return out;
})();

/** Is this direction (in the room's own frame) looking at the window? */
export function inWindow(d: V3): boolean {
  if (d[0] <= 0) return false;
  const y = (d[1] / d[0]) * RW;
  const z = (d[2] / d[0]) * RW;
  return Math.abs(y) < WY && z > WZ0 && z < WZ1;
}

/** An ordinary flat photo of the room looking toward `lonDeg` (a 90° perspective view), drawn in a w × h box. */
export function viewPaths(lonDeg: number, x: number, y: number, w: number, h: number): { lines: string; win: string } {
  const m = qMat(qAxis([0, 0, 1], -lonDeg));
  const f = w / 2.8; // a wide lens, about 110° across
  const one = (ls: V3[][]) => {
    let d = '';
    for (const line of ls) {
      let pen = false;
      for (const p of line) {
        const q = apply(m, p);
        if (q[0] < 0.08) {
          pen = false;
          continue;
        }
        const sx = x + w / 2 + (q[1] / q[0]) * f;
        const sy = y + h / 2 - (q[2] / q[0]) * f;
        d += `${pen ? 'L' : 'M'}${f1(sx)} ${f1(sy)}`;
        pen = true;
      }
    }
    return d;
  };
  return { lines: one(ROOM_LINES), win: one(WIN_LINES) };
}

// ───────────────────────── pin, thread, labels ─────────────────────────

export function Pin({ x, y, s = 1, opacity = 1, breath = 0 }: { x: number; y: number; s?: number; opacity?: number; breath?: number }) {
  if (opacity <= 0.001) return null;
  const b = 1 + 0.12 * Math.sin(breath * TAU);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={22 * s * b} fill={AMBER} opacity={0.1} />
      <circle cx={x} cy={y} r={12 * s * b} fill={AMBER} opacity={0.22} />
      <circle cx={x} cy={y} r={6.5 * s} fill={AMBER} stroke="#1a1206" strokeWidth={1.2} />
      <circle cx={x - 1.8 * s} cy={y - 1.8 * s} r={2.2 * s} fill="#fff6e6" />
    </g>
  );
}

/** Points along a gently sagging curve from a to b; `bend` lifts the middle (negative = up on screen). */
export function curve(a: P2, b: P2, bend: number, n = 40, upto = 1): P2[] {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const c: P2 = [mx + (-dy / l) * bend, my + (dx / l) * bend];
  const out: P2[] = [];
  const m = Math.max(1, Math.round(n * upto));
  for (let i = 0; i <= m; i++) {
    const t = (i / n) * 1;
    const tt = Math.min(t, upto);
    const u1 = 1 - tt;
    out.push([u1 * u1 * a[0] + 2 * u1 * tt * c[0] + tt * tt * b[0], u1 * u1 * a[1] + 2 * u1 * tt * c[1] + tt * tt * b[1]]);
  }
  return out;
}
export const pathOf = (pts: P2[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join('');

export function Thread({
  from,
  to,
  bend = -40,
  progress = 1,
  opacity = 1,
  color = AMBER,
  width = 2.2,
  dash,
}: {
  from: P2;
  to: P2;
  bend?: number;
  progress?: number;
  opacity?: number;
  color?: string;
  width?: number;
  /** a dash pattern, for a dashed thread */
  dash?: string;
}) {
  if (opacity <= 0.001 || progress <= 0.001) return null;
  const d = pathOf(curve(from, to, bend, 48, progress));
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={color} strokeOpacity={dash ? 0.12 : 0.22} strokeWidth={width * 4} strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap={dash ? 'butt' : 'round'} strokeDasharray={dash} />
    </g>
  );
}

export function Label({
  x,
  y,
  children,
  size = 30,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? colors.font.mono : FONT}
      opacity={opacity}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {children}
    </text>
  );
}

// ───────────────────────── score bar ─────────────────────────

/**
 * A slim vertical bar standing on `base`, `perPoint` pixels per point of the match score, with the number on top.
 * `value` is the bar's height in points; `shown` is the number written (null for none).
 */
export function ScoreBar({
  x,
  base,
  perPoint,
  value,
  full = 100,
  shown = null,
  numberSize = 96,
  color = INK,
  opacity = 1,
  width = 26,
  track = true,
}: {
  x: number;
  base: number;
  perPoint: number;
  value: number;
  full?: number;
  shown?: string | null;
  numberSize?: number;
  color?: string;
  opacity?: number;
  width?: number;
  track?: boolean;
}) {
  if (opacity <= 0.001) return null;
  const hpx = Math.max(0, value * perPoint);
  const top = base - hpx;
  return (
    <g opacity={opacity}>
      {track && (
        <rect x={x - width / 2} y={base - full * perPoint} width={width} height={full * perPoint} rx={width / 2} fill="none" stroke={MAPC} strokeOpacity={0.28} strokeWidth={1.5} />
      )}
      {hpx > 0.5 && (
        <>
          <rect x={x - width / 2 - 5} y={top - 5} width={width + 10} height={hpx + 10} rx={width / 2 + 5} fill={color} opacity={0.1} />
          <rect x={x - width / 2} y={top} width={width} height={hpx} rx={Math.min(width / 2, hpx / 2)} fill={color} />
        </>
      )}
      {shown != null && (
        <Label x={x} y={top - 18} size={numberSize} weight={700} color={color}>
          {shown}
        </Label>
      )}
    </g>
  );
}

// ───────────────────────── feature strip ─────────────────────────

/** A patch's description: a column of glowing bars, growing left (dir = -1) or right (dir = 1) from x. */
export function FeatureStrip({
  x,
  y,
  values,
  dir,
  color,
  rowH = 26,
  maxLen = 150,
  opacity = 1,
  grow = 1,
}: {
  x: number;
  y: number;
  values: number[];
  dir: 1 | -1;
  color: string;
  rowH?: number;
  maxLen?: number;
  opacity?: number;
  grow?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      {values.map((v, i) => {
        const g = clamp(grow * (values.length * 0.5 + 1) - i * 0.5);
        const len = Math.max(0, v * maxLen * g);
        const yy = y + i * rowH;
        const x0 = dir > 0 ? x : x - len;
        return (
          <g key={i}>
            <rect x={x0 - 3} y={yy - 3} width={len + 6} height={rowH * 0.62 + 6} rx={6} fill={color} opacity={0.12} />
            <rect x={x0} y={yy} width={len} height={rowH * 0.62} rx={4} fill={color} />
          </g>
        );
      })}
    </g>
  );
}

// ───────────────────────── student blocks ─────────────────────────

/** The student's four hiding blocks, in patches of a 16 × 8 grid: [col, row, cols, rows]. Half the patches. */
export const BLOCKS: [number, number, number, number][] = [
  [1, 0, 4, 4],
  [10, 0, 4, 4],
  [5, 4, 4, 4],
  [12, 4, 4, 4],
];
export const isHidden = (c: number, r: number) => BLOCKS.some(([bc, br, w, h]) => c >= bc && c < bc + w && r >= br && r < br + h);

/** Dark blocks sliding onto a map from below (p = 0 → off, 1 → in place). Draw inside the map's clip. */
export function Blocks({ cx, cy, w, p, edge = STUD, glow = 0 }: { cx: number; cy: number; w: number; p: number; edge?: string; glow?: number }) {
  if (p <= 0.001) return null;
  const h = w / 2;
  const cw = w / 16;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  return (
    <g>
      {BLOCKS.map(([c, r, bw, bh], i) => {
        const q = clamp(p * 1.6 - i * 0.2);
        const e = 1 - Math.pow(1 - q, 3);
        const dy = (1 - e) * (h + 20);
        return (
          <g key={i} transform={`translate(0 ${f1(dy)})`}>
            <rect x={x0 + c * cw + 1} y={y0 + r * cw + 1} width={bw * cw - 2} height={bh * cw - 2} rx={3} fill="#06090e" fillOpacity={0.96} />
            <rect
              x={x0 + c * cw + 1}
              y={y0 + r * cw + 1}
              width={bw * cw - 2}
              height={bh * cw - 2}
              rx={3}
              fill="none"
              stroke={edge}
              strokeOpacity={0.25 + 0.6 * glow}
              strokeWidth={1.5 + glow}
            />
          </g>
        );
      })}
    </g>
  );
}

/** A faint 16 × 8 patch grid over a map. */
export function PatchGrid({ cx, cy, w, opacity = 1, color = INK }: { cx: number; cy: number; w: number; opacity?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  const h = w / 2;
  const cw = w / 16;
  let d = '';
  for (let i = 1; i < 16; i++) d += `M${f1(cx - w / 2 + i * cw)} ${f1(cy - h / 2)}v${f1(h)}`;
  for (let j = 1; j < 8; j++) d += `M${f1(cx - w / 2)} ${f1(cy - h / 2 + j * cw)}h${f1(w)}`;
  return <path d={d} fill="none" stroke={color} strokeOpacity={0.3 * opacity} strokeWidth={1} />;
}

/** Centre of patch (c, r) on a map. */
export const patchXY = (c: number, r: number, cx: number, cy: number, w: number): P2 => [cx - w / 2 + (c + 0.5) * (w / 16), cy - w / 4 + (r + 0.5) * (w / 16)];

// How to Build a Shed: the pieces every chapter shares. A small orthographic 3D view (one projection that can turn
// from side, to top-down, to isometric, so the same object is always the one on the stage), shaded boards and blocks,
// the wireframe cube, the sloping lawn, the amber level line, the measuring tapes, and a readable label.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const FONT = colors.font.ui;

// ---------------------------------------------------------------------------------------------------------------
// Colours. The shed is blue, boards green-tan, sheets sand, the lawn green, the level line amber.
// Rose is always trouble, emerald always right.
// ---------------------------------------------------------------------------------------------------------------
export const SHED = '#41607f';
export const SHED_LINE = '#7fa8d8';
export const BOARD = '#a9b58a';
export const SHEET = '#d8c28f';
export const LAWN = '#6f9a5b';
export const SOIL = '#5a3f2a';
export const LEVEL = '#e0a030';
export const TAPE_A = '#d9702c';
export const TAPE_B = '#5aa9f0';
export const STONE = '#9aa1a8';
export const STEEL = '#c3cad2';
export const INK = '#f1f3f6';
export const DIM = '#b6c0cc';
export const BAD = '#fb7185';
export const GOOD = '#34d399';
export const BRICK = '#a8463a';
export const HALO = 'rgba(8,10,16,0.82)';

// ---------------------------------------------------------------------------------------------------------------
// Small helpers.
// ---------------------------------------------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, given one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread - 1) - i, 0, 1);
/** a window: rises over [a, a+r], falls over [b-r, b] */
export const win = (t: number, a: number, b: number, r = 0.4): number => clamp(Math.min((t - a) / r, (b - t) / r));
export const DEG = Math.PI / 180;

// ---------------------------------------------------------------------------------------------------------------
// The view. World units are feet: x runs left to right along the front, y runs from front to back, z is up.
// yaw turns the object about its vertical axis, pitch tips the eye from level (side view, 0) to straight down (90).
// (fx, fy, fz) is the world point drawn at (cx, cy); s is pixels per foot.
// ---------------------------------------------------------------------------------------------------------------
export interface View {
  yaw: number;
  pitch: number;
  s: number;
  cx: number;
  cy: number;
  fx: number;
  fy: number;
  fz: number;
}
export type V3 = [number, number, number];
export type P2 = [number, number, number]; // screen x, screen y, depth (bigger is further away)

export const view = (yaw: number, pitch: number, s: number, cx: number, cy: number, fx = 4, fy = 4, fz = 4): View => ({
  yaw,
  pitch,
  s,
  cx,
  cy,
  fx,
  fy,
  fz,
});

export type Proj = (x: number, y: number, z: number) => P2;

export function projector(v: View): Proj {
  const cy = Math.cos(v.yaw * DEG);
  const sy = Math.sin(v.yaw * DEG);
  const cp = Math.cos(v.pitch * DEG);
  const sp = Math.sin(v.pitch * DEG);
  return (x, y, z) => {
    const dx = x - v.fx;
    const dy = y - v.fy;
    const dz = z - v.fz;
    const rx = dx * cy - dy * sy;
    const ry = dx * sy + dy * cy;
    return [v.cx + rx * v.s, v.cy - (dz * cp + ry * sp) * v.s, ry * cp - dz * sp];
  };
}

/** The direction the light comes from, in world space (from the upper front left). */
const LIGHT: V3 = norm([-0.45, -0.6, 0.85]);
function norm(a: V3): V3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

const shadeCache = new Map<string, string>();
/** base hex scaled by a light factor (0..1.3) */
export function shade(hex: string, f: number): string {
  const q = Math.round(f * 24) / 24;
  const key = `${hex}|${q}`;
  const hit = shadeCache.get(key);
  if (hit) return hit;
  const n = parseInt(hex.slice(1), 16);
  const ch = (c: number) => Math.round(clamp(c * q + (q > 1 ? (q - 1) * 60 : 0), 0, 255));
  const out = `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
  shadeCache.set(key, out);
  return out;
}

export function mix(a: string, b: string, u: number): string {
  const na = parseInt(a.slice(1), 16);
  const nb = parseInt(b.slice(1), 16);
  const c = (sh: number) => Math.round(lerp((na >> sh) & 255, (nb >> sh) & 255, clamp(u)));
  return `#${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Solids. A box is eight corners; a transform can tilt it (walls rising, boards dropping). Faces are culled by their
// screen winding and shaded by their world normal, and all solids are sorted back to front.
// ---------------------------------------------------------------------------------------------------------------
export interface Solid {
  /** eight corners in the order of box(): x varies fastest, then y, then z */
  pts: V3[];
  color: string;
  op?: number;
  /** outline colour; defaults to a darker shade */
  edge?: string;
  /** extra depth bias, to settle sorting between touching solids */
  bias?: number;
  /** mark a box as a glowing highlight */
  glow?: string;
  /** drawn after every solid of a lower layer, whatever the depth (sheets over joists, say) */
  layer?: number;
}

export function box(x0: number, y0: number, z0: number, dx: number, dy: number, dz: number): V3[] {
  const pts: V3[] = [];
  for (let k = 0; k < 2; k++)
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) pts.push([x0 + i * dx, y0 + j * dy, z0 + k * dz]);
  return pts;
}

/** turn points about an axis parallel to x through (y, z) */
export function rotX(pts: V3[], py: number, pz: number, a: number): V3[] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return pts.map(([x, y, z]) => [x, py + (y - py) * c - (z - pz) * s, pz + (y - py) * s + (z - pz) * c]);
}
/** turn points about an axis parallel to y through (x, z) */
export function rotY(pts: V3[], px: number, pz: number, a: number): V3[] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return pts.map(([x, y, z]) => [px + (x - px) * c - (z - pz) * s, y, pz + (x - px) * s + (z - pz) * c]);
}
/** turn points about a vertical axis through (x, y) */
export function rotZ(pts: V3[], px: number, py: number, a: number): V3[] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return pts.map(([x, y, z]) => [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c, z]);
}
export function shift(pts: V3[], dx: number, dy: number, dz: number): V3[] {
  return pts.map(([x, y, z]) => [x + dx, y + dy, z + dz]);
}

const FACES: number[][] = [
  [0, 2, 3, 1], // bottom
  [4, 5, 7, 6], // top
  [0, 1, 5, 4], // front (y0)
  [2, 6, 7, 3], // back
  [0, 4, 6, 2], // left
  [1, 3, 7, 5], // right
];

interface Drawn {
  d: string;
  fill: string;
  stroke: string;
  op: number;
  depth: number;
  glow?: string;
}

export function drawSolids(solids: Solid[], P: Proj): Drawn[] {
  const out: { depth: number; layer: number; faces: Drawn[] }[] = [];
  for (const so of solids) {
    const op = so.op ?? 1;
    if (op <= 0.003) continue;
    const sp = so.pts.map((p) => P(p[0], p[1], p[2]));
    let depth = 0;
    for (const p of sp) depth += p[2];
    depth = depth / 8 + (so.bias ?? 0);
    const faces: Drawn[] = [];
    for (const f of FACES) {
      const a = sp[f[0]];
      const b = sp[f[1]];
      const c = sp[f[2]];
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      // faces are wound so that the outside is counter-clockwise in world terms; screen y is flipped
      if (cross > -1e-6) continue;
      const wa = so.pts[f[0]];
      const wb = so.pts[f[1]];
      const wc = so.pts[f[2]];
      const u: V3 = [wb[0] - wa[0], wb[1] - wa[1], wb[2] - wa[2]];
      const v: V3 = [wc[0] - wa[0], wc[1] - wa[1], wc[2] - wa[2]];
      const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
      const lit = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
      const f2 = 0.62 + 0.5 * Math.max(0, lit);
      const d = `M${f.map((i) => `${sp[i][0].toFixed(1)},${sp[i][1].toFixed(1)}`).join('L')}Z`;
      faces.push({ d, fill: shade(so.color, f2), stroke: so.edge ?? shade(so.color, f2 * 0.62), op, depth, glow: so.glow });
    }
    out.push({ depth, layer: so.layer ?? 0, faces });
  }
  out.sort((p, q) => p.layer - q.layer || q.depth - p.depth);
  return out.flatMap((o) => o.faces);
}

export function Solids({ solids, P }: { solids: Solid[]; P: Proj }) {
  const faces = drawSolids(solids, P);
  return (
    <g strokeLinejoin="round">
      {faces.map((f, i) => (
        <path key={i} d={f.d} fill={f.fill} stroke={f.glow ?? f.stroke} strokeWidth={f.glow ? 2.5 : 1} opacity={f.op} />
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The shed as a frame: twelve edges of an 8 ft cube, drawn bottom ring, posts, top ring by one 0..1 progress.
// ---------------------------------------------------------------------------------------------------------------
export const CUBE_EDGES: [V3, V3][] = (() => {
  const c = (i: number, j: number, k: number): V3 => [i * 8, j * 8, k * 8];
  const ring = (k: number): [V3, V3][] => [
    [c(0, 0, k), c(1, 0, k)],
    [c(1, 0, k), c(1, 1, k)],
    [c(1, 1, k), c(0, 1, k)],
    [c(0, 1, k), c(0, 0, k)],
  ];
  const posts: [V3, V3][] = [
    [c(0, 0, 0), c(0, 0, 1)],
    [c(1, 0, 0), c(1, 0, 1)],
    [c(1, 1, 0), c(1, 1, 1)],
    [c(0, 1, 0), c(0, 1, 1)],
  ];
  return [...ring(0), ...posts, ...ring(1)];
})();

export function CubeFrame({
  P,
  draw = 1,
  op = 1,
  lift = 0,
  color = SHED_LINE,
  width = 3.5,
  hi = [],
  hiColor = INK,
  faces = 0,
}: {
  P: Proj;
  draw?: number;
  op?: number;
  lift?: number;
  color?: string;
  width?: number;
  /** indexes of edges to light up */
  hi?: number[];
  hiColor?: string;
  /** opacity of the flat translucent panels */
  faces?: number;
}) {
  if (op <= 0.003) return null;
  const segs = CUBE_EDGES.map(([a, b], i) => {
    const u = stag(draw, i, 12, 3);
    const pa = P(a[0], a[1], a[2] + lift);
    const pb = P(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u) + lift);
    return { pa, pb, u, i, depth: (pa[2] + P(b[0], b[1], b[2] + lift)[2]) / 2 };
  });
  const corner = (i: number, j: number, k: number) => P(i * 8, j * 8, k * 8 + lift);
  const panel = (q: P2[]) => `M${q.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}Z`;
  return (
    <g opacity={op} strokeLinecap="round">
      {faces > 0 && (
        <g fill={SHED} opacity={faces}>
          <path d={panel([corner(0, 0, 0), corner(1, 0, 0), corner(1, 0, 1), corner(0, 0, 1)])} opacity={0.28} />
          <path d={panel([corner(1, 0, 0), corner(1, 1, 0), corner(1, 1, 1), corner(1, 0, 1)])} opacity={0.2} />
          <path d={panel([corner(0, 0, 1), corner(1, 0, 1), corner(1, 1, 1), corner(0, 1, 1)])} opacity={0.36} />
        </g>
      )}
      {segs.map((g) =>
        g.u > 0 ? (
          <g key={g.i}>
            <line x1={g.pa[0]} y1={g.pa[1]} x2={g.pb[0]} y2={g.pb[1]} stroke={hi.includes(g.i) ? hiColor : color} strokeWidth={width + 7} opacity={0.13} />
            <line
              x1={g.pa[0]}
              y1={g.pa[1]}
              x2={g.pb[0]}
              y2={g.pb[1]}
              stroke={hi.includes(g.i) ? hiColor : color}
              strokeWidth={hi.includes(g.i) ? width + 1.5 : width}
            />
          </g>
        ) : null,
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The lawn: a slab of soil whose top falls `drop` feet across the 8 ft footprint (x = 0 high, x = 8 low), with
// optional bumps. Drawn as its sloping top surface and its front cut face.
// ---------------------------------------------------------------------------------------------------------------
export interface LawnOpts {
  drop: number;
  bumps?: number;
  x0?: number;
  x1?: number;
  y0?: number;
  y1?: number;
  depth?: number;
  /** where a thumb pushes in: x position and how deep (ft) */
  dentX?: number;
  dent?: number;
  /** extra glow on the grass line, 0..1 */
  pulse?: number;
  /** soil packed dark under these x ranges */
  packed?: [number, number, number][];
}

/** stones in the soil: position across, depth fraction, size (px) */
const PEBBLES: [number, number, number][] = Array.from({ length: 70 }, (_, i) => {
  const h = (n: number) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return [h(i * 3 + 1), h(i * 3 + 2) ** 1.3, 1.5 + 3 * h(i * 3 + 3)];
});

export function lawnZ(o: LawnOpts, x: number): number {
  let z = (-o.drop * x) / 8;
  const b = o.bumps ?? 0;
  if (b) z += b * Math.sin(Math.PI * clamp(x / 8)) * (0.22 * Math.sin(x * 1.9 + 0.4) + 0.14 * Math.sin(x * 4.3 + 1.1) + 0.08 * Math.sin(x * 7.7));
  if (o.dent && o.dentX !== undefined) z -= o.dent * Math.exp(-((x - o.dentX) ** 2) / 0.18);
  return z;
}

export function Lawn({ o, P, id, op = 1 }: { o: LawnOpts; P: Proj; id: string; op?: number }) {
  if (op <= 0.003) return null;
  const x0 = o.x0 ?? -5;
  const x1 = o.x1 ?? 13;
  const y0 = o.y0 ?? -3;
  const y1 = o.y1 ?? 11;
  const bot = o.depth ?? 3;
  const N = 60;
  const xs = Array.from({ length: N + 1 }, (_, i) => lerp(x0, x1, i / N));
  const front = xs.map((x) => P(x, y0, lawnZ(o, x)));
  const back = xs.map((x) => P(x, y1, lawnZ(o, x)));
  const f = (p: P2) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const top = `M${front.map(f).join('L')}L${back.slice().reverse().map(f).join('L')}Z`;
  const bl = P(x1, y0, lawnZ({ drop: o.drop }, x1) - bot);
  const br = P(x0, y0, lawnZ({ drop: o.drop }, x0) - bot);
  const cut = `M${front.map(f).join('L')}L${f(bl)}L${f(br)}Z`;
  const grass = `M${front.map(f).join('L')}`;
  const pulse = o.pulse ?? 0;
  return (
    <g opacity={op}>
      <defs>
        <linearGradient id={`${id}-soil`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6e4e33" />
          <stop offset="1" stopColor="#2c1f15" stopOpacity={0.2} />
        </linearGradient>
        <linearGradient id={`${id}-grass`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#5f8a4c" />
          <stop offset="1" stopColor="#3d5c33" stopOpacity={0.35} />
        </linearGradient>
      </defs>
      <path d={top} fill={`url(#${id}-grass)`} />
      <path d={cut} fill={`url(#${id}-soil)`} />
      <g fill="#a58463" opacity={clamp((Math.abs(P(0, y0, 0)[1] - P(0, y0, -1)[1]) - 8) / 20)}>
        {PEBBLES.map(([px, pf, pr], i) => {
          const x = lerp(x0, x1, px);
          const z = lawnZ(o, x) - 0.18 - pf * (bot - 0.5);
          const q = P(x, y0, z);
          return <ellipse key={i} cx={q[0]} cy={q[1]} rx={pr * 1.5} ry={pr} opacity={0.18 + 0.3 * (1 - pf)} />;
        })}
      </g>
      {(o.packed ?? []).map(([a, b, k], i) => {
        const q = [P(a, y0, lawnZ(o, a) - 0.05), P(b, y0, lawnZ(o, b) - 0.05), P(b, y0, lawnZ(o, b) - 0.9), P(a, y0, lawnZ(o, a) - 0.9)];
        return <path key={i} d={`M${q.map(f).join('L')}Z`} fill="#2a1a0f" opacity={0.75 * k} />;
      })}
      {pulse > 0 && <path d={grass} fill="none" stroke={LAWN} strokeWidth={14} opacity={0.25 * pulse} strokeLinecap="round" />}
      <path d={grass} fill="none" stroke="#86b86c" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The level line: one long dashed amber line through a world height, drawn across by `draw`.
// ---------------------------------------------------------------------------------------------------------------
export function LevelLine({
  P,
  z,
  y = 0,
  x0 = -3,
  x1 = 11,
  draw = 1,
  op = 1,
  color = LEVEL,
}: {
  P: Proj;
  z: number;
  y?: number;
  x0?: number;
  x1?: number;
  draw?: number;
  op?: number;
  color?: string;
}) {
  if (op <= 0.003 || draw <= 0) return null;
  const a = P(x0, y, z);
  const b = P(lerp(x0, x1, draw), y, z);
  return (
    <g opacity={op}>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={12} opacity={0.12} strokeLinecap="round" />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={3.5} strokeDasharray="18 10" />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Text with a dark halo, so it reads on either theme and over drawings.
// ---------------------------------------------------------------------------------------------------------------
export function Label({
  x,
  y,
  children,
  size = 30,
  color = INK,
  anchor = 'middle',
  weight = 600,
  op = 1,
  rotate = 0,
  mono = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  op?: number;
  rotate?: number;
  mono?: boolean;
}) {
  if (op <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={mono ? colors.font.mono : FONT}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={op}
      stroke={HALO}
      strokeWidth={Math.max(4, size * 0.16)}
      strokeLinejoin="round"
      paintOrder="stroke"
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
    >
      {children}
    </text>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A dimension line between two screen points, with end ticks and its text in the middle (offset along the normal).
// ---------------------------------------------------------------------------------------------------------------
export function Dim({
  a,
  b,
  text,
  op = 1,
  color = INK,
  size = 30,
  off = 30,
  draw = 1,
}: {
  a: [number, number];
  b: [number, number];
  text?: string;
  op?: number;
  color?: string;
  size?: number;
  off?: number;
  draw?: number;
}) {
  if (op <= 0.003) return null;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const u = clamp(draw);
  const pa: [number, number] = [mx - (dx / 2) * u, my - (dy / 2) * u];
  const pb: [number, number] = [mx + (dx / 2) * u, my + (dy / 2) * u];
  const t = 9;
  return (
    <g opacity={op} stroke={color} strokeWidth={2.5} strokeLinecap="round">
      <line x1={pa[0]} y1={pa[1]} x2={pb[0]} y2={pb[1]} />
      <line x1={pa[0] - nx * t} y1={pa[1] - ny * t} x2={pa[0] + nx * t} y2={pa[1] + ny * t} />
      <line x1={pb[0] - nx * t} y1={pb[1] - ny * t} x2={pb[0] + nx * t} y2={pb[1] + ny * t} />
      {text && (
        <Label x={mx + nx * off} y={my + ny * off} size={size} color={color} op={clamp(u * 2 - 1)}>
          {text}
        </Label>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A measuring tape pulled from corner to corner: drawn by `draw`, with its reading in a pill at its middle.
// ---------------------------------------------------------------------------------------------------------------
export function Tape({
  a,
  b,
  color,
  text,
  draw = 1,
  op = 1,
  size = 30,
  at = 0.5,
}: {
  a: [number, number];
  b: [number, number];
  color: string;
  text?: string;
  draw?: number;
  op?: number;
  size?: number;
  /** where along the tape the reading sits */
  at?: number;
}) {
  if (op <= 0.003 || draw <= 0) return null;
  const u = clamp(draw);
  const e: [number, number] = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const m: [number, number] = [lerp(a[0], b[0], at), lerp(a[1], b[1], at)];
  const w = text ? text.length * size * 0.56 + 26 : 0;
  return (
    <g opacity={op}>
      <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke={color} strokeWidth={14} opacity={0.18} strokeLinecap="round" />
      <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke={color} strokeWidth={5} strokeLinecap="round" />
      <circle cx={a[0]} cy={a[1]} r={8} fill={color} />
      <circle cx={e[0]} cy={e[1]} r={6} fill={color} />
      {text && u > 0.6 && (
        <g opacity={clamp((u - 0.6) / 0.3)}>
          <rect x={m[0] - w / 2} y={m[1] - size * 0.72} width={w} height={size * 1.44} rx={size * 0.5} fill="#10141c" stroke={color} strokeWidth={2.5} />
          <text x={m[0]} y={m[1] + 1} fontFamily={FONT} fontSize={size} fontWeight={700} fill={color} textAnchor="middle" dominantBaseline="middle">
            {text}
          </text>
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A soft round glow and a check mark.
// ---------------------------------------------------------------------------------------------------------------
export function Glow({ x, y, r, color, op = 1 }: { x: number; y: number; r: number; color: string; op?: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op} fill={color}>
      <circle cx={x} cy={y} r={r} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.66} opacity={0.12} />
      <circle cx={x} cy={y} r={r * 0.36} opacity={0.2} />
    </g>
  );
}

export function Check({ x, y, size = 40, color = GOOD, op = 1, draw = 1 }: { x: number; y: number; size?: number; color?: string; op?: number; draw?: number }) {
  if (op <= 0.003 || draw <= 0) return null;
  const L = size * 1.25;
  return (
    <path
      d={`M${x - size * 0.45},${y} L${x - size * 0.12},${y + size * 0.33} L${x + size * 0.5},${y - size * 0.38}`}
      fill="none"
      stroke={color}
      strokeWidth={size * 0.16}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={L}
      strokeDashoffset={L * (1 - clamp(draw))}
      opacity={op}
    />
  );
}

/** A soft pool of light behind the hero, so the dark stage has depth. */
export function Backlight({ id, x = 640, y = 330, r = 520, color = SHED_LINE, op = 0.16 }: { id: string; x?: number; y?: number; r?: number; color?: string; op?: number }) {
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-back`}>
          <stop offset="0" stopColor={color} stopOpacity={op} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.72} fill={`url(#${id}-back)`} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The clutter: two bikes, a lawnmower, a wheelbarrow and a bundle of garden tools, drawn as line silhouettes about
// 160 px wide around (0, 0), standing on y = 0.
// ---------------------------------------------------------------------------------------------------------------
const CLUTTER_INK = '#d7cbb8';
export function Bike({ color = CLUTTER_INK }: { color?: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
      <circle cx={-48} cy={-34} r={32} />
      <circle cx={48} cy={-34} r={32} />
      <path d="M-48,-34 L-14,-34 L22,-80 L-22,-80 Z M-14,-34 L-30,-92 M48,-34 L28,-96 L44,-100 M-40,-94 L-20,-94" />
    </g>
  );
}
export function Mower({ color = CLUTTER_INK }: { color?: string }) {
  return (
    <g stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-62,-20 L-56,-52 L30,-52 L44,-20 Z" fill={color} fillOpacity={0.18} />
      <path d="M30,-52 L76,-122 M66,-124 L90,-112" fill="none" />
      <circle cx={-40} cy={-14} r={14} fill="none" />
      <circle cx={28} cy={-14} r={14} fill="none" />
      <path d="M-30,-52 L-22,-66 L4,-66 L10,-52" fill="none" />
    </g>
  );
}
export function Barrow({ color = CLUTTER_INK }: { color?: string }) {
  return (
    <g stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-70,-74 L40,-74 L18,-34 L-46,-34 Z" fill={color} fillOpacity={0.18} />
      <circle cx={-56} cy={-22} r={20} fill="none" />
      <path d="M-46,-34 L-56,-22 M18,-34 L22,0 M30,-58 L84,-46" fill="none" />
    </g>
  );
}
export function Tools({ color = CLUTTER_INK }: { color?: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-34,0 L-10,-150 M-26,-148 L8,-142 M-22,-150 L-24,-138 M-10,-148 L-12,-136 M2,-146 L0,-134" />
      <path d="M0,0 L4,-150 M-10,-150 L18,-150" />
      <path d="M10,-6 Q14,8 0,14 Q-14,8 -10,-6 Z" fill={color} fillOpacity={0.25} />
      <path d="M30,0 L18,-148 M10,-150 L30,-150" />
      <path d="M22,-4 L44,6 L40,-14 Z" fill={color} fillOpacity={0.25} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Wall frames. A frame is a list of members, each a four-cornered shape in the wall's own plane (u across, v up),
// given a thickness w. `placeWall` puts the plane into the world: origin, and the directions of u, v and w.
// ---------------------------------------------------------------------------------------------------------------
export type Quad = [[number, number], [number, number], [number, number], [number, number]]; // (u0,v0) (u1,v0) (u0,v1) (u1,v1)
export const rect = (u0: number, v0: number, du: number, dv: number): Quad => [
  [u0, v0],
  [u0 + du, v0],
  [u0, v0 + dv],
  [u0 + du, v0 + dv],
];
/** a member along a sloped line from a to b (left to right), `wdt` wide, below the line */
export function sloped(a: [number, number], b: [number, number], wdt: number): Quad {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = dy / L;
  const ny = -dx / L;
  const lo = (p: [number, number]): [number, number] => [p[0] + nx * wdt, p[1] + ny * wdt];
  return dx >= 0 ? [lo(a), lo(b), a, b] : [lo(b), lo(a), b, a];
}

/** 2x4 face width in the wall plane, ft (drawn a little wider than 1.5 in so it reads) */
export const STICK = 0.15;
/** wall height: 96 in less a 6 3/8 in platform */
export const WALL_H = 89.625 / 12;
/** the roof's rise across a 48 in half span at 22.5 degrees */
export const PEAK = 4 * Math.tan(22.5 * DEG);

export interface FrameSpec {
  width: number;
  height?: number;
  peak?: boolean;
  /** stud positions across, ft */
  studs: number[];
  /** a rough opening [u0, v0, u1, v1]: header above, sill below, cripples cut */
  window?: [number, number, number, number];
  door?: [number, number, number];
}

export function frameMembers(f: FrameSpec): Quad[] {
  const h = f.height ?? WALL_H;
  const s = STICK;
  const out: Quad[] = [rect(0, 0, f.width, s), rect(0, h - s, f.width, s)];
  const inOpening = (u: number) =>
    (f.window && u > f.window[0] - s && u < f.window[2]) || (f.door && u > f.door[0] - s && u < f.door[1]);
  f.studs.forEach((u) => {
    const x = clamp(u - s / 2, 0, f.width - s);
    if (!inOpening(x)) out.push(rect(x, s, s, h - 2 * s));
  });
  if (f.window) {
    const [u0, v0, u1, v1] = f.window;
    out.push(rect(u0 - s, s, s, h - 2 * s), rect(u1, s, s, h - 2 * s), rect(u0, v1, u1 - u0, s * 1.6), rect(u0, v0 - s, u1 - u0, s));
  }
  if (f.door) {
    const [u0, u1, v1] = f.door;
    out.push(rect(u0 - s, s, s, h - 2 * s), rect(u1, s, s, h - 2 * s), rect(u0, v1, u1 - u0, s * 1.6));
  }
  if (f.peak) {
    const mid = f.width / 2;
    out.push(sloped([0, h], [mid, h + PEAK], s), sloped([mid, h + PEAK], [f.width, h], s));
  }
  return out;
}

export interface Placement {
  o: V3;
  u: V3;
  v: V3;
  w: V3;
}
/** a wall whose bottom edge runs along x from (x0, y0, z0); tilt 0 = lying flat (v along +y), 1 = standing (v up),
 *  with its outside face toward -y once it stands */
export function frontWall(x0: number, y0: number, z0: number, tilt: number, thick: number): Placement {
  const a = (tilt * Math.PI) / 2;
  return { o: [x0, y0 + thick * Math.sin(a), z0], u: [1, 0, 0], v: [0, Math.cos(a), Math.sin(a)], w: [0, -Math.sin(a), Math.cos(a)] };
}
export function placeQuad(q: Quad, p: Placement, w0: number, w1: number): V3[] {
  const at = (uv: [number, number], w: number): V3 => [
    p.o[0] + uv[0] * p.u[0] + uv[1] * p.v[0] + w * p.w[0],
    p.o[1] + uv[0] * p.u[1] + uv[1] * p.v[1] + w * p.w[1],
    p.o[2] + uv[0] * p.u[2] + uv[1] * p.v[2] + w * p.w[2],
  ];
  return [at(q[0], w0), at(q[1], w0), at(q[2], w0), at(q[3], w0), at(q[0], w1), at(q[1], w1), at(q[2], w1), at(q[3], w1)];
}
export function placeFrame(f: FrameSpec, p: Placement, color: string, op = 1, thick = 0.29, layer = 0, shear = 0): Solid[] {
  const h = f.height ?? WALL_H;
  return frameMembers(f).map((q) => {
    const sq = shear ? (q.map(([u, v]) => [u + (shear * v) / h, v]) as Quad) : q;
    return { pts: placeQuad(sq, p, 0, thick), color, op, layer };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// The finished foundation and platform, as chapters 4 and 5 see it: the sloping lawn, eight supports, and the
// 8 ft platform (rim and deck) with its top at PLAT_TOP.
// ---------------------------------------------------------------------------------------------------------------
export const SLOPE: LawnOpts = { drop: 1, bumps: 0.6 };
/** the platform measures 6 3/8 in */
export const PLAT_TOP = 6.375 / 12;
const SUPPORT_POINTS: [number, number][] = [
  [0, 0],
  [4, 0],
  [8, 0],
  [0, 4],
  [8, 4],
  [0, 8],
  [4, 8],
  [8, 8],
];
export function foundation(op = 1, lift = 0, deck = 1): Solid[] {
  const out: Solid[] = [];
  SUPPORT_POINTS.forEach((p) => {
    const cx = clamp(p[0], 0.5, 7.55);
    const cy = clamp(p[1], 0.38, 7.62);
    if (p[0] < 8) out.push({ pts: box(cx - 0.5, cy - 0.33, -0.7, 1, 0.66, 0.67), color: STONE, op });
    else {
      const gz = lawnZ(SLOPE, cx) - 0.06;
      const pts: V3[] = [];
      for (let k = 0; k < 2; k++)
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 2; i++) {
            const w = k ? 0.32 : 0.48;
            pts.push([cx + (i ? w : -w), cy + (j ? w : -w), gz + k * 0.55]);
          }
      out.push({ pts, color: '#b7b2a8', op });
      out.push({ pts: box(cx - 0.15, cy - 0.23, gz + 0.55, 0.3, 0.46, -0.03 - gz - 0.55), color: BOARD, op });
    }
  });
  out.push({ pts: box(0, 0, lift, 8, 8, PLAT_TOP - 0.07), color: BOARD, op, layer: 1 });
  out.push({ pts: box(0, 0, lift + PLAT_TOP - 0.07, 8, 8, 0.07), color: SHEET, op: op * deck, layer: 1.1 });
  return out;
}

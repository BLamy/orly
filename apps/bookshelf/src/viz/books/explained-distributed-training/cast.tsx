// Distributed Training: the recurring cast.
// The tower is always a real box, seen from slightly above and slowly turning: four slabs stacked bottom to top,
// weights (blue, 2 bytes), gradients (orange, 2), moments (violet, 8), master copy (green, 4). Each slab is ruled into
// one band per byte, so the 16 bytes of training state per parameter can be counted on its side. Heights are always
// GiB × the chapter's scale. The chip ceiling is always a red dashed line at 74.5 GiB. A device is a dark rounded
// panel with "device N" on top. Chunks 0 to 3 keep their four colours. Tokens are small white dots.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ───────────────────────────────────────────────────────────────
export const INK = '#eef2f7';
export const SOFT = '#c3cfdf';
export const DIM = '#8fa3bf';
export const HALO = '#05080f';
export const WEIGHTS = '#1f6fb2';
export const WEIGHTS_LIT = '#5aa3e8';
export const GRADS = '#e8892b';
export const GRADS_LIT = '#f5a75a';
export const MOMENTS = '#7a4fc4';
export const MOMENTS_LIT = '#a98be8';
export const MASTER = '#2e9d6a';
export const MASTER_LIT = '#55c993';
export const CEIL = '#d64550';
export const CEIL_LIT = '#f26d78';
export const RIGHT = '#34d399';
export const PANEL_FILL = '#1b2230';
export const PANEL_LINE = '#3a4660';
export const TOKEN = '#f2f4f8';
export const CHUNK = ['#2aa5a0', '#e0b030', '#d9648c', '#5aa9e6'];
export const EXPERT = '#7a4fc4';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── the book's numbers ────────────────────────────────────────────────────
export const PARAMS = 6_573_522_944;
export const GIB = 2 ** 30;
/** GiB for a given number of bytes per parameter */
export const gib = (bytesPerParam: number) => (PARAMS * bytesPerParam) / GIB;
export const W_GIB = gib(2); // 12.24
export const G_GIB = gib(2); // 12.24
export const M_GIB = gib(8); // 48.98
export const MC_GIB = gib(4); // 24.49
export const TOTAL_GIB = gib(16); // 97.96
export const CEIL_GIB = 80e9 / GIB; // 74.51

export interface SlabKind {
  name: string;
  bytes: number;
  color: string;
  lit: string;
}
export const SLABS: SlabKind[] = [
  { name: 'weights', bytes: 2, color: WEIGHTS, lit: WEIGHTS_LIT },
  { name: 'gradients', bytes: 2, color: GRADS, lit: GRADS_LIT },
  { name: 'moments', bytes: 8, color: MOMENTS, lit: MOMENTS_LIT },
  { name: 'master copy', bytes: 4, color: MASTER, lit: MASTER_LIT },
];

// ── small maths ───────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
/** brightness: 1 is the colour itself, below darkens toward black, above lightens toward white */
export const shade = (c: string, b: number) => (b < 1 ? mix(c, '#000000', 1 - b) : mix(c, '#ffffff', b - 1));

// ── text ──────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 600,
  opacity = 1,
  family = ui,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  family?: string;
  children: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={family}
      opacity={opacity}
      stroke={HALO}
      strokeWidth={Math.max(3, size / 7)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── the box: a real orthographic projection of a turning prism ───────────
/** how flat the footprint looks (sine of the view's elevation) */
export const SQUASH = 0.36;

export interface View {
  cx: number;
  baseY: number;
  /** turn about the vertical axis, radians */
  theta: number;
}

/** screen point of world point (x, y up, z toward the viewer) */
export function proj(v: View, x: number, y: number, z: number): [number, number] {
  const c = Math.cos(v.theta);
  const s = Math.sin(v.theta);
  const X = x * c + z * s;
  const Z = -x * s + z * c;
  return [v.cx + X, v.baseY - y + Z * SQUASH];
}

export interface BoxSpec {
  /** centre of the footprint */
  x: number;
  z: number;
  w: number;
  d: number;
  y0: number;
  h: number;
  color: string;
  opacity?: number;
  /** heights, from y0, of the lines ruled across the sides */
  bands?: number[];
  /** 0..1, a rim of light along the top edges */
  rim?: number;
  /** a dashed outline only: a box that is not there yet */
  ghost?: boolean;
  /** outline colour (default: a lighter edge of the box's own colour) */
  edge?: string;
}

const pts = (p: [number, number][]) => p.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ');

export function Box({ v, b }: { v: View; b: BoxSpec }) {
  const op = b.opacity ?? 1;
  if (op <= 0.01 || b.h <= 0.05) return null;
  const hw = b.w / 2;
  const hd = b.d / 2;
  const y1 = b.y0 + b.h;
  const P = (sx: number, sz: number, y: number) => proj(v, b.x + sx * hw, y, b.z + sz * hd);
  const c = Math.cos(v.theta);
  const s = Math.sin(v.theta);
  // the four sides: corner pairs (counter-clockwise from above) and the normal's screen components
  const sides: { a: [number, number]; bb: [number, number]; xn: number; zn: number }[] = [
    { a: [1, 1], bb: [1, -1], xn: c, zn: -s }, // +x
    { a: [-1, -1], bb: [-1, 1], xn: -c, zn: s }, // -x
    { a: [-1, 1], bb: [1, 1], xn: s, zn: c }, // +z
    { a: [1, -1], bb: [-1, -1], xn: -s, zn: -c }, // -z
  ];
  const vis = sides.filter((f) => f.zn > 0.001);
  const top = [P(-1, -1, y1), P(1, -1, y1), P(1, 1, y1), P(-1, 1, y1)];
  if (b.ghost) {
    const edges: [number, number][][] = [top];
    for (const f of vis) edges.push([P(f.a[0], f.a[1], b.y0), P(f.bb[0], f.bb[1], b.y0), P(f.bb[0], f.bb[1], y1), P(f.a[0], f.a[1], y1)]);
    return (
      <g opacity={op}>
        {edges.map((e, i) => (
          <polygon key={i} points={pts(e)} fill="none" stroke={b.edge ?? b.color} strokeWidth={2} strokeDasharray="7 6" strokeLinejoin="round" />
        ))}
      </g>
    );
  }
  const edge = b.edge ?? shade(b.color, 1.35);
  const rim = b.rim ?? 0.55;
  return (
    <g opacity={op}>
      {vis.map((f, i) => {
        const bright = 0.78 - 0.22 * f.xn;
        const face = [P(f.a[0], f.a[1], b.y0), P(f.bb[0], f.bb[1], b.y0), P(f.bb[0], f.bb[1], y1), P(f.a[0], f.a[1], y1)];
        return (
          <g key={i}>
            <polygon points={pts(face)} fill={shade(b.color, bright)} stroke={shade(b.color, bright * 0.7)} strokeWidth={1} strokeLinejoin="round" />
            {(b.bands ?? []).map((by, j) => {
              const l = P(f.a[0], f.a[1], b.y0 + by);
              const r = P(f.bb[0], f.bb[1], b.y0 + by);
              return <line key={j} x1={l[0]} y1={l[1]} x2={r[0]} y2={r[1]} stroke="#ffffff" strokeOpacity={0.2} strokeWidth={1.2} />;
            })}
          </g>
        );
      })}
      <polygon points={pts(top)} fill={shade(b.color, 1.22)} stroke={edge} strokeWidth={1.4} strokeLinejoin="round" />
      {rim > 0 && (
        <polyline
          points={pts(vis.length === 2 ? [P(-1, -1, y1), P(-1, 1, y1), P(1, 1, y1), P(1, -1, y1)] : [top[3], top[2]])}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={rim * 0.7}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

/** Draw boxes far to near so nearer ones cover farther ones. */
export function Boxes({ v, boxes }: { v: View; boxes: BoxSpec[] }) {
  const c = Math.cos(v.theta);
  const s = Math.sin(v.theta);
  const depth = (b: BoxSpec) => -b.x * s + b.z * c;
  const order = boxes
    .map((b, i) => ({ b, i, k: depth(b) }))
    .sort((p, q) => (Math.abs(p.k - q.k) > 0.5 ? p.k - q.k : p.b.y0 - q.b.y0 || p.i - q.i));
  return (
    <g>
      {order.map(({ b, i }) => (
        <Box key={i} v={v} b={b} />
      ))}
    </g>
  );
}

/** Rightmost screen x of a footprint w × d at turn theta, relative to cx, and the depth of that corner. */
export function rightEdge(w: number, d: number, theta: number): { dx: number; dz: number } {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const corners: [number, number][] = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  let best = { dx: -Infinity, dz: 0 };
  for (const [a, bz] of corners) {
    const X = (a * w) / 2 * c + (bz * d) / 2 * s;
    const Z = (-a * w) / 2 * s + (bz * d) / 2 * c;
    if (X > best.dx) best = { dx: X, dz: Z * SQUASH };
  }
  return best;
}
export function leftEdge(w: number, d: number, theta: number): { dx: number; dz: number } {
  const r = rightEdge(w, d, theta + Math.PI);
  return { dx: -r.dx, dz: r.dz };
}

/** The four slabs as boxes, from GiB heights; optional per-slab overrides. */
export function towerBoxes(o: {
  scale: number;
  gibs: number[];
  w: number;
  d: number;
  x?: number;
  z?: number;
  y0?: number;
  opacity?: number[] | number;
  colors?: string[];
  bands?: boolean;
  gap?: number;
}): BoxSpec[] {
  const out: BoxSpec[] = [];
  let y = o.y0 ?? 0;
  o.gibs.forEach((g, i) => {
    const h = g * o.scale;
    const bytes = SLABS[i].bytes;
    const op = typeof o.opacity === 'number' ? o.opacity : (o.opacity?.[i] ?? 1);
    const per = h / bytes;
    out.push({
      x: o.x ?? 0,
      z: o.z ?? 0,
      w: o.w,
      d: o.d,
      y0: y,
      h,
      color: o.colors?.[i] ?? SLABS[i].color,
      opacity: op,
      bands: o.bands === false || per < 5 ? [] : Array.from({ length: bytes - 1 }, (_, j) => per * (j + 1)),
    });
    y += h + (h > 0.05 ? (o.gap ?? 0) : 0);
  });
  return out;
}

// ── device ────────────────────────────────────────────────────────────────
export function Device({
  x,
  y,
  w,
  h,
  label,
  opacity = 1,
  size = 24,
  stroke = PANEL_LINE,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  opacity?: number;
  size?: number;
  stroke?: string;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={16} fill={PANEL_FILL} stroke={stroke} strokeWidth={2} />
      {label && (
        <Txt x={x} y={y - h / 2 + size + 8} size={size} anchor="middle" color={SOFT} weight={600}>
          {label}
        </Txt>
      )}
      {children}
    </g>
  );
}

// ── chunk ─────────────────────────────────────────────────────────────────
export function Chunk({
  x,
  y,
  s,
  value,
  color,
  opacity = 1,
  ring = 0,
  ringColor = '#ffffff',
  pulse = 0,
  fade = 0,
}: {
  x: number;
  y: number;
  s: number;
  value: number | string;
  color: string;
  opacity?: number;
  ring?: number;
  ringColor?: string;
  pulse?: number;
  /** 0..1, greyed out as half-finished */
  fade?: number;
}) {
  if (opacity <= 0.01) return null;
  const k = 1 + 0.16 * pulse;
  const fill = mix(color, '#2a3242', fade * 0.8);
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${k})`}>
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.18} fill={fill} fillOpacity={0.92} stroke={shade(fill, 1.35)} strokeWidth={1.5} />
      <text
        x={0}
        y={s * 0.17}
        textAnchor="middle"
        fontSize={s * 0.52}
        fontWeight={750}
        fontFamily={mono}
        fill={fade > 0.5 ? '#aab4c4' : '#ffffff'}
        stroke="rgba(0,0,0,0.35)"
        strokeWidth={2}
        paintOrder="stroke"
      >
        {value}
      </text>
      {ring > 0.01 && (
        <rect x={-s / 2 - 6} y={-s / 2 - 6} width={s + 12} height={s + 12} rx={s * 0.24} fill="none" stroke={ringColor} strokeWidth={3.5} opacity={ring} />
      )}
    </g>
  );
}

// ── the chip ceiling ──────────────────────────────────────────────────────
export function Ceiling({ x1, x2, y, opacity = 1, solid = 0 }: { x1: number; x2: number; y: number; opacity?: number; solid?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {solid > 0.01 && <rect x={x1} y={y - 3 - 7 * solid} width={x2 - x1} height={6 + 14 * solid} fill={CEIL} opacity={0.35 + 0.55 * solid} rx={3} />}
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={CEIL_LIT} strokeWidth={3} strokeDasharray={solid > 0.5 ? undefined : '14 9'} />
    </g>
  );
}

// ── a bracket along a vertical span, opening to the right (side = 1) or left (side = -1) ──
export function Bracket({ x, y1, y2, side = 1, color = SOFT, opacity = 1 }: { x: number; y1: number; y2: number; side?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const t = 12 * side;
  return (
    <path
      d={`M ${x + t} ${y1} L ${x} ${y1} L ${x} ${y2} L ${x + t} ${y2}`}
      fill="none"
      stroke={color}
      strokeWidth={2.5}
      opacity={opacity}
      strokeLinejoin="round"
    />
  );
}

/** a filled arrowhead pointing along (dx, dy) at (x, y) */
export function Arrowhead({ x, y, dx, dy, size = 12, color = SOFT, opacity = 1 }: { x: number; y: number; dx: number; dy: number; size?: number; color?: string; opacity?: number }) {
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return <polygon points={`${-size},${-size * 0.6} ${size * 0.4},0 ${-size},${size * 0.6}`} transform={`translate(${x},${y}) rotate(${deg})`} fill={color} opacity={opacity} />;
}

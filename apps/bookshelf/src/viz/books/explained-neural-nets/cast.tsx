// Neural Networks: the recurring cast. Blue and rose family beads (class +1 / −1), the amber model wire (always the
// brightest thing), the pale truth ghost, white held-out rings, vermilion trouble (wrong side, misses), green for right,
// teal for the dial / handle / big captions, and the plate: the dark glass slab every plot sits on.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ──
export const BLUE = '#3b82f6';
export const BLUE_LIT = '#7fb0ff';
export const ROSE = '#e5547c';
export const ROSE_LIT = '#ff8fb0';
export const AMBER = '#f2a33a';
export const AMBER_HI = '#ffe0a8';
export const TRUTH = '#9aa5b1';
export const GREEN = '#3cb371';
export const GREEN_LIT = '#5fd99a';
export const TEAL = '#198a8a';
export const TEAL_LIT = '#35c2bd';
export const TROUBLE = '#ff5d3a';
export const VIOLET = '#a78bfa';
export const DATA = '#e6edf6';
export const INK = colors.TEXT;
export const SOFT = '#c3cfdf';
export const DIM = '#8593a8';
export const ui = colors.font.ui;
export const serif = colors.font.math;

// ── small maths ──
export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp(p * (n + spread) - i);
/** 0 → 1 → 0 over u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const minus = (s: string) => s.replace(/-/g, '\u2212');
export const fx = (v: number, d = 2) => minus(v.toFixed(d));
/** a polyline path through screen points */
export const pathOf = (pts: readonly (readonly [number, number])[]) =>
  pts.length ? 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') : '';

// ── defs: gradients shared by the cast; render once per chapter with its own id prefix ──
export function CastDefs({ uid, light = 0.5 }: { uid: string; light?: number }) {
  const bead = (id: string, hi: string, mid: string, lo: string) => (
    <radialGradient id={`${uid}-${id}`} cx="0.36" cy="0.32" r="0.75">
      <stop offset="0" stopColor={hi} />
      <stop offset="0.45" stopColor={mid} />
      <stop offset="1" stopColor={lo} />
    </radialGradient>
  );
  return (
    <defs>
      {bead('blue', '#bcd6ff', BLUE, '#1d3f8f')}
      {bead('rose', '#ffc2d3', ROSE, '#7d1d3a')}
      {bead('pale', '#ffffff', '#dfe7f2', '#7d8ba1')}
      {bead('ball', '#ffffff', '#e9eef6', '#6f7b90')}
      <linearGradient id={`${uid}-plate`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#1b2438" stopOpacity={0.96} />
        <stop offset="1" stopColor="#0c1220" stopOpacity={0.96} />
      </linearGradient>
      <radialGradient id={`${uid}-sheen`} cx={0.2 + 0.6 * light} cy="0.12" r="0.75">
        <stop offset="0" stopColor="#9fc7ff" stopOpacity={0.13} />
        <stop offset="0.5" stopColor="#9fc7ff" stopOpacity={0.03} />
        <stop offset="1" stopColor="#9fc7ff" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c9dcff" stopOpacity={0.5} />
        <stop offset="0.5" stopColor="#c9dcff" stopOpacity={0.1} />
        <stop offset="1" stopColor="#c9dcff" stopOpacity={0.05} />
      </linearGradient>
      <pattern id={`${uid}-grain`} width={20} height={20} patternUnits="userSpaceOnUse">
        <circle cx={10} cy={10} r={1.1} fill="#dbe7ff" opacity={0.09} />
      </pattern>
      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor={AMBER} stopOpacity={0.5} />
        <stop offset="1" stopColor={AMBER} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-wglow`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.55} />
        <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/** The plate every plot sits on: a dark glass slab with a dotted grain, a sheen and a lit rim. */
export function Plate({ uid, x, y, w, h, o = 1, r = 22 }: { uid: string; x: number; y: number; w: number; h: number; o?: number; r?: number }) {
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      <rect x={x + 6} y={y + 12} width={w} height={h} rx={r} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-plate)`} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-grain)`} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-sheen)`} />
      <rect x={x + 0.75} y={y + 0.75} width={w - 1.5} height={h - 1.5} rx={r} fill="none" stroke={`url(#${uid}-rim)`} strokeWidth={1.5} />
    </g>
  );
}

export type BeadKind = 'blue' | 'rose' | 'pale';
/** A family bead (or a pale data bead): a shaded sphere with a dark rim and a glint. */
export function Bead({ uid, x, y, r = 11, kind, o = 1 }: { uid: string; x: number; y: number; r?: number; kind: BeadKind; o?: number }) {
  if (o <= 0 || r <= 0) return null;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${kind})`} stroke="#05070d" strokeOpacity={0.55} strokeWidth={1.2} />
      <circle cx={x - r * 0.33} cy={y - r * 0.36} r={r * 0.22} fill="#fff" opacity={0.55} />
    </g>
  );
}

/** The model: a thick amber wire with a soft glow and a bright core. */
export function Wire({ d, o = 1, w = 5, color = AMBER }: { d: string; o?: number; w?: number; color?: string }) {
  if (o <= 0 || !d) return null;
  return (
    <g opacity={o} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={color} strokeWidth={w * 3.6} opacity={0.13} />
      <path d={d} stroke={color} strokeWidth={w} />
      <path d={d} stroke={AMBER_HI} strokeWidth={Math.max(1, w * 0.3)} opacity={0.75} />
    </g>
  );
}

/** The hidden truth: a thin pale ghost. */
export function Ghost({ d, o = 1, w = 2.5 }: { d: string; o?: number; w?: number }) {
  if (o <= 0 || !d) return null;
  return (
    <g opacity={o} fill="none" strokeLinecap="round">
      <path d={d} stroke={TRUTH} strokeWidth={w * 4} opacity={0.12} />
      <path d={d} stroke={TRUTH} strokeWidth={w} strokeDasharray="1 0" />
    </g>
  );
}

/** Text with a dark halo so it reads over anything. */
export function Label({
  x,
  y,
  size = 26,
  color = INK,
  anchor = 'start',
  weight = 600,
  o = 1,
  font = ui,
  italic = false,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  o?: number;
  font?: string;
  italic?: boolean;
  children: ReactNode;
}) {
  if (o <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      opacity={o}
      stroke="#05070d"
      strokeOpacity={0.7}
      strokeWidth={size * 0.16}
      paintOrder="stroke"
      strokeLinejoin="round"
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {children}
    </text>
  );
}

export function Ring({ x, y, r, color = '#fff', o = 1, w = 3 }: { x: number; y: number; r: number; color?: string; o?: number; w?: number }) {
  if (o <= 0 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={w} opacity={o} />;
}

/** A straight arrow with a solid head; `grow` draws it from the tail. */
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  color,
  w = 4,
  head = 14,
  o = 1,
  grow = 1,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  w?: number;
  head?: number;
  o?: number;
  grow?: number;
}) {
  if (o <= 0 || grow <= 0) return null;
  const ex = x1 + (x2 - x1) * grow;
  const ey = y1 + (y2 - y1) * grow;
  const L = Math.hypot(ex - x1, ey - y1);
  if (L < 1) return null;
  const ux = (ex - x1) / L;
  const uy = (ey - y1) / L;
  const hh = Math.min(head, L * 0.6);
  const bx = ex - ux * hh;
  const by = ey - uy * hh;
  return (
    <g opacity={o}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <polygon points={`${ex},${ey} ${bx - uy * hh * 0.55},${by + ux * hh * 0.55} ${bx + uy * hh * 0.55},${by - ux * hh * 0.55}`} fill={color} />
    </g>
  );
}

// ── the XOR square: two blue on one diagonal, two rose on the other, and a line that can't split them ──
export const XOR_PTS: readonly { x: number; y: number; kind: 'blue' | 'rose' }[] = [
  { x: 0, y: 0, kind: 'blue' },
  { x: 1, y: 1, kind: 'blue' },
  { x: 0, y: 1, kind: 'rose' },
  { x: 1, y: 0, kind: 'rose' },
];

export function XorSquare({
  uid,
  cx,
  cy,
  size,
  o = 1,
  angle,
  lineO = 1,
  offset = 0,
  miss = 0,
}: {
  uid: string;
  cx: number;
  cy: number;
  size: number;
  o?: number;
  /** the trying line's angle, radians */
  angle: number;
  lineO?: number;
  /** the trying line's shift off centre, as a fraction of size */
  offset?: number;
  /** a trouble ring on the rose point at (0, 1), the one left on the blue side by a line that cuts off (1, 0) */
  miss?: number;
}) {
  if (o <= 0) return null;
  const half = size / 2;
  const pad = size * 0.32;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const ox = cx - dy * offset * size;
  const oy = cy + dx * offset * size;
  const L = (half + pad - 10) / Math.max(Math.abs(dx), Math.abs(dy)) - Math.abs(offset) * size;
  return (
    <g opacity={o}>
      <rect x={cx - half - pad} y={cy - half - pad} width={size + 2 * pad} height={size + 2 * pad} rx={18} fill="#111a2b" stroke="#c9dcff" strokeOpacity={0.16} />
      {lineO > 0 && <Wire d={`M${ox - dx * L},${oy - dy * L}L${ox + dx * L},${oy + dy * L}`} o={lineO} w={4.5} />}
      {XOR_PTS.map((p, i) => (
        <Bead key={i} uid={uid} x={cx - half + p.x * size} y={cy + half - p.y * size} r={size * 0.11} kind={p.kind} />
      ))}
      {miss > 0 && <Ring x={cx - half} y={cy - half} r={size * 0.11 + 8} color={TROUBLE} w={3.5} o={miss} />}
    </g>
  );
}

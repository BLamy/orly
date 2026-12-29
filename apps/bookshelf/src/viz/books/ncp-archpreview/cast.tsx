// Four Tokens Ahead: the recurring cast. Chalk-white token squares, the green concept bead (a lit sphere with a rim of
// light), amber codeword chips, the grey baseline and green concept-model lanes, and the round check stamp (green tick
// when it passes, amber triangle when only approximate). Plus the small helpers every chapter uses to time and place.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const SOFT = '#c9cfd8'; // secondary words that still read on brown or green backgrounds
export const DIM = '#8a8f98';
export const TOKEN = '#e8e6df';
export const TOKEN_SHADE = '#b9b4a6';
export const INK = '#23262d'; // writing on a chalk token
export const CONCEPT = '#3a8b3a';
export const CONCEPT_LIT = '#69c96a'; // the same green, bright enough for words and rims
export const CONCEPT_DEEP = '#16401a';
export const CODE = '#e0a030';
export const CODE_LIT = '#f3c264';
export const BASE = '#8a8f98';
export const BASE_LIT = '#b5bac2';
export const TROUBLE = '#e5605b';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) => clamp01((p * (n + spread - 1) - i) / spread);
/** a single bump 0→1→0 over [at, at+dur] */
export const bump = (T: number, at: number, dur: number) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};

function hex(c: string): [number, number, number] {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
/** mix two #rrggbb colours */
export function mix(a: string, b: string, u: number): string {
  const A = hex(a);
  const B = hex(b);
  const k = clamp01(u);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
export function rgba(c: string, a: number): string {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}

// ── text ───────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 30,
  color = TEXT,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  halo = true,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  font?: string;
  halo?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={opacity}
      stroke={halo ? 'rgba(6,8,10,0.85)' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.14) : undefined}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

/** A small rounded tag that says the values beside it are made up. */
export function ExampleTag({
  x,
  y,
  text = 'an example',
  opacity = 1,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  text?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (opacity <= 0.01) return null;
  const w = text.length * 12 + 30;
  const left = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={opacity}>
      <rect x={left} y={y - 19} width={w} height={38} rx={19} fill="rgba(8,10,12,0.75)" stroke={DIM} strokeWidth={1.5} strokeDasharray="5 4" />
      <Txt x={left + w / 2} y={y + 1} size={22} color={SOFT} weight={600} halo={false}>
        {text}
      </Txt>
    </g>
  );
}

// ── shared gradients ───────────────────────────────────────────────────────
/** Render once per chapter, with that chapter's own id prefix. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-chalk`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#f7f5ef" />
        <stop offset="0.6" stopColor={TOKEN} />
        <stop offset="1" stopColor={TOKEN_SHADE} />
      </linearGradient>
      <radialGradient id={`${id}-bead`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#b4f0a8" />
        <stop offset="0.28" stopColor="#5bbd5c" />
        <stop offset="0.7" stopColor={CONCEPT} />
        <stop offset="1" stopColor={CONCEPT_DEEP} />
      </radialGradient>
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={CONCEPT_LIT} stopOpacity="0.55" />
        <stop offset="0.55" stopColor={CONCEPT} stopOpacity="0.18" />
        <stop offset="1" stopColor={CONCEPT} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-chip`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f6cd7a" />
        <stop offset="0.5" stopColor={CODE} />
        <stop offset="1" stopColor="#9c6510" />
      </linearGradient>
      <radialGradient id={`${id}-ghost`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#5d6a5d" />
        <stop offset="1" stopColor="#1c221c" />
      </radialGradient>
    </defs>
  );
}

// ── the cast ───────────────────────────────────────────────────────────────
/** A chalk token square. `lit` adds a bright rim, `tint` washes it green (part of a concept's span). */
export function Token({
  id,
  x,
  y,
  size,
  lit = 0,
  tint = 0,
  opacity = 1,
  dim = 0,
}: {
  id: string;
  x: number;
  y: number;
  size: number;
  lit?: number;
  tint?: number;
  opacity?: number;
  dim?: number;
}) {
  if (opacity <= 0.01) return null;
  const h = size / 2;
  const r = size * 0.2;
  return (
    <g opacity={opacity}>
      {lit > 0.01 && (
        <rect x={x - h - 7} y={y - h - 7} width={size + 14} height={size + 14} rx={r + 6} fill="none" stroke="#ffffff" strokeOpacity={0.85 * lit} strokeWidth={3} />
      )}
      <rect x={x - h + 3} y={y - h + 5} width={size} height={size} rx={r} fill="rgba(0,0,0,0.45)" />
      <rect x={x - h} y={y - h} width={size} height={size} rx={r} fill={`url(#${id}-chalk)`} />
      {tint > 0.01 && <rect x={x - h} y={y - h} width={size} height={size} rx={r} fill={CONCEPT_LIT} opacity={0.5 * tint} />}
      {dim > 0.01 && <rect x={x - h} y={y - h} width={size} height={size} rx={r} fill="#101214" opacity={0.6 * dim} />}
      <rect x={x - h + 1.5} y={y - h + 1.5} width={size - 3} height={size - 3} rx={r - 1} fill="none" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={1.5} />
    </g>
  );
}

/** The concept bead: a lit green sphere with a soft halo. `glow` brightens the halo. */
export function Bead({
  id,
  x,
  y,
  r,
  glow = 0,
  opacity = 1,
  ghost = 0,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  glow?: number;
  opacity?: number;
  ghost?: number;
}) {
  if (opacity <= 0.01 || r <= 0.5) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * (1.9 + 0.5 * glow)} fill={`url(#${id}-glow)`} opacity={0.45 + 0.55 * glow} />
      <circle cx={x + r * 0.08} cy={y + r * 0.14} r={r} fill="rgba(0,0,0,0.45)" />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-bead)`} />
      {ghost > 0.01 && <circle cx={x} cy={y} r={r} fill={`url(#${id}-ghost)`} opacity={ghost} />}
      <circle cx={x} cy={y} r={r - 1.5} fill="none" stroke="#c9f5c0" strokeOpacity={0.35 + 0.4 * glow} strokeWidth={2} />
      <ellipse cx={x - r * 0.32} cy={y - r * 0.38} rx={r * 0.32} ry={r * 0.18} fill="#ffffff" opacity={0.35} transform={`rotate(-28 ${x - r * 0.32} ${y - r * 0.38})`} />
    </g>
  );
}

/** An amber codeword chip. */
export function Chip({
  id,
  x,
  y,
  w,
  h,
  lit = 0,
  opacity = 1,
  dim = 0,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lit?: number;
  opacity?: number;
  dim?: number;
}) {
  if (opacity <= 0.01) return null;
  const r = Math.min(w, h) * 0.22;
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={r + 4} fill={CODE_LIT} opacity={0.35 * lit} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id}-chip)`} />
      {dim > 0.01 && <rect x={x} y={y} width={w} height={h} rx={r} fill="#0c0d10" opacity={0.7 * dim} />}
      <rect x={x + 1} y={y + 1} width={w - 2} height={Math.max(1, h * 0.3)} rx={r} fill="#fff3d0" opacity={0.28} />
    </g>
  );
}

/** A round stamp: a green tick when a check passes, an amber triangle when it is only approximate. */
export function Stamp({ x, y, r, kind, opacity = 1, scale = 1 }: { x: number; y: number; r: number; kind: 'pass' | 'approx' | 'fail'; opacity?: number; scale?: number }) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const color = kind === 'pass' ? CONCEPT_LIT : kind === 'approx' ? CODE : TROUBLE;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle r={r} fill="rgba(8,10,12,0.8)" stroke={color} strokeWidth={r * 0.12} />
      <circle r={r * 0.8} fill="none" stroke={color} strokeOpacity={0.45} strokeWidth={r * 0.04} />
      {kind === 'pass' && (
        <path d={`M ${-r * 0.42} ${r * 0.02} L ${-r * 0.12} ${r * 0.32} L ${r * 0.45} ${-r * 0.32}`} fill="none" stroke={color} strokeWidth={r * 0.17} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {kind === 'approx' && (
        <g>
          <path d={`M 0 ${-r * 0.5} L ${r * 0.5} ${r * 0.38} L ${-r * 0.5} ${r * 0.38} Z`} fill="none" stroke={color} strokeWidth={r * 0.11} strokeLinejoin="round" />
          <line x1={0} y1={-r * 0.18} x2={0} y2={r * 0.1} stroke={color} strokeWidth={r * 0.1} strokeLinecap="round" />
          <circle cx={0} cy={r * 0.24} r={r * 0.055} fill={color} />
        </g>
      )}
      {kind === 'fail' && (
        <path d={`M ${-r * 0.33} ${-r * 0.33} L ${r * 0.33} ${r * 0.33} M ${r * 0.33} ${-r * 0.33} L ${-r * 0.33} ${r * 0.33}`} stroke={color} strokeWidth={r * 0.16} strokeLinecap="round" />
      )}
    </g>
  );
}

/** A horizontal curly brace from x1 to x2 whose tip points down (dir 1) or up (dir -1) by `depth`. */
export function bracePath(x1: number, x2: number, y: number, depth: number, dir = 1): string {
  const m = (x1 + x2) / 2;
  const d = depth * dir;
  const q = Math.min(18, (x2 - x1) / 6);
  return [
    `M ${x1} ${y}`,
    `Q ${x1} ${y + d * 0.5} ${x1 + q} ${y + d * 0.5}`,
    `L ${m - q} ${y + d * 0.5}`,
    `Q ${m} ${y + d * 0.5} ${m} ${y + d}`,
    `Q ${m} ${y + d * 0.5} ${m + q} ${y + d * 0.5}`,
    `L ${x2 - q} ${y + d * 0.5}`,
    `Q ${x2} ${y + d * 0.5} ${x2} ${y}`,
  ].join(' ');
}

/** An arrowhead at (x, y) pointing along angle `a` (radians). */
export function head(x: number, y: number, a: number, s = 14): string {
  const l = a + Math.PI * 0.82;
  const r = a - Math.PI * 0.82;
  return `M ${x + Math.cos(l) * s} ${y + Math.sin(l) * s} L ${x} ${y} L ${x + Math.cos(r) * s} ${y + Math.sin(r) * s}`;
}

/** A point along a quadratic curve, and its direction. */
export function quadAt(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, u: number) {
  const a = (1 - u) * (1 - u);
  const b = 2 * (1 - u) * u;
  const c = u * u;
  const dx = 2 * (1 - u) * (cx - x0) + 2 * u * (x1 - cx);
  const dy = 2 * (1 - u) * (cy - y0) + 2 * u * (y1 - cy);
  return { x: a * x0 + b * cx + c * x1, y: a * y0 + b * cy + c * y1, a: Math.atan2(dy, dx) };
}

/** A quadratic arrow drawn to progress u (0..1), with its head at the drawn end. */
export function Arc({
  x0,
  y0,
  cx,
  cy,
  x1,
  y1,
  u,
  color,
  width = 4,
  opacity = 1,
  dash,
  headSize = 14,
}: {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  u: number;
  color: string;
  width?: number;
  opacity?: number;
  dash?: string;
  headSize?: number;
}) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const n = 24;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const p = quadAt(x0, y0, cx, cy, x1, y1, (u * i) / n);
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  const end = quadAt(x0, y0, cx, cy, x1, y1, u);
  return (
    <g opacity={opacity}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <path d={head(end.x, end.y, end.a, headSize)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

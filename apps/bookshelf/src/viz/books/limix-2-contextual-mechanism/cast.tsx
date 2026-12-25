// The Masked Mechanism: the recurring cast. The cell tile (slate, red rim, value in mono, a coloured column badge on its
// top edge), the amber blank that every missing value turns into, the token strip of thin bars, the violet task
// slots, and the soft light the whole table sits in.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, mulberry32, gaussian } from '../../core';

export const C = {
  ink: '#eef2f8',
  dim: '#a7b3c8',
  red: '#e23a44',
  amber: '#fbbf24',
  teal: '#2dd4bf',
  violet: '#c084fc',
  bad: '#fb7185',
  good: '#34d399',
  slateTop: '#3b4658',
  slateBot: '#252d3c',
  side: '#10141d',
  grey: '#6b7587',
} as const;

/** One hue per column, the same in every chapter. */
export const COL = {
  age: '#5ab0ff',
  income: '#4ade80',
  city: '#9d8cff',
  balance: '#e2b04a',
  visits: '#22d3ee',
} as const;
export type ColName = keyof typeof COL;

export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Item i of n revealed by one channel p in 0..1, with `spread` items overlapping. */
export const stag = (p: number, i: number, n: number, spread = 3) => clamp(p * (n + spread) - i, 0, 1);
/** A bump: 0 → 1 → 0 as u runs 0..1. */
export const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));

const mixers = new Map<string, (u: number) => string>();
/** Blend two hex colours. */
export function mix(a: string, b: string, u: number): string {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const k = a + '|' + b;
  let f = mixers.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixers.set(k, f);
  }
  return f(u);
}

/** Deterministic bar heights for a token strip, in -1..1. */
export function tokenHeights(n: number, seed: number): number[] {
  const r = mulberry32(seed);
  const g = gaussian(r);
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(clamp(Math.abs(g()) * 0.45 + 0.08, 0.06, 1));
  return out;
}

// ───────────────────────── defs ─────────────────────────

/** Gradients and the blank's hatch, with ids unique to one chapter. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.slateTop} />
        <stop offset="1" stopColor={C.slateBot} />
      </linearGradient>
      <linearGradient id={`${id}-blank`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5a4410" />
        <stop offset="1" stopColor="#33260a" />
      </linearGradient>
      <pattern id={`${id}-hatch`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="10" height="10" fill="none" />
        <line x1="0" y1="0" x2="0" y2="10" stroke={C.amber} strokeWidth="2.2" opacity="0.18" />
      </pattern>
      <radialGradient id={`${id}-pool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#2a3550" stopOpacity="0.55" />
        <stop offset="0.6" stopColor="#1a2236" stopOpacity="0.25" />
        <stop offset="1" stopColor="#0a0e1a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-amberglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={C.amber} stopOpacity="0.45" />
        <stop offset="1" stopColor={C.amber} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-violetglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={C.violet} stopOpacity="0.45" />
        <stop offset="1" stopColor={C.violet} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** The soft pool of light the hero sits in. */
export function Pool({ id, x, y, rx, ry, opacity = 1 }: { id: string; x: number; y: number; rx: number; ry: number; opacity?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id}-pool)`} opacity={opacity} />;
}

// ───────────────────────── the tile ─────────────────────────

export interface TileProps {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  value?: string;
  /** the column badge colour; null for no badge */
  hue?: string | null;
  /** text inside the badge (the column name), shown when there is room */
  badge?: string;
  badgeSize?: number;
  /** 0 = the value, 1 = the amber blank */
  blank?: number;
  glow?: number;
  glowColor?: string;
  opacity?: number;
  /** 0 = flat, 1 = full thickness and shading */
  depth?: number;
  /** 0..1, how much the tile is pushed back */
  dim?: number;
  fontSize?: number;
  /** the moving sheen, 0..1 at this tile */
  sheen?: number;
  rim?: string;
  /** leave out the blank's '?' (it is written elsewhere, with its row) */
  noMark?: boolean;
  /** what the tile shows inside instead of a value */
  children?: ReactNode;
}

/** A cell: a thick rounded slate tile with a red rim, its value large, its column badge on the top edge. */
export function Tile(p: TileProps) {
  const {
    id, x, y, w, h, value = '', hue = null, badge, badgeSize, blank = 0, glow = 0, glowColor = C.red,
    opacity = 1, depth = 1, dim = 0, fontSize, sheen = 0, rim = C.red, noMark = false, children,
  } = p;
  if (opacity <= 0.001) return null;
  const r = Math.min(10, h * 0.18);
  const th = 6 * depth;
  const fs = fontSize ?? Math.min(h * 0.5, w * 0.24);
  const bs = badgeSize ?? Math.max(13, Math.min(22, h * 0.26));
  const showText = !!badge && bs >= 15;
  const bw = showText ? Math.min(w - 12, badge.length * bs * 0.62 + 18) : Math.min(w * 0.42, 46);
  const bh = showText ? bs * 1.35 : Math.max(7, bs * 0.55);
  const vis = 1 - dim * 0.62;
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`} opacity={opacity * vis}>
      {glow > 0.01 && (
        <>
          <rect x={-7} y={-7} width={w + 14} height={h + th + 14} rx={r + 6} fill="none" stroke={glowColor} strokeWidth={10} opacity={0.16 * glow} />
          <rect x={-3} y={-3} width={w + 6} height={h + th + 6} rx={r + 3} fill="none" stroke={glowColor} strokeWidth={3} opacity={0.5 * glow} />
        </>
      )}
      {th > 0.3 && <rect x={0} y={th} width={w} height={h} rx={r} fill={C.side} />}
      <rect width={w} height={h} rx={r} fill={depth > 0.5 ? `url(#${id}-tile)` : mix('#2f3848', C.slateTop, depth * 2)} stroke={mix(rim, C.amber, blank)} strokeWidth={2} strokeOpacity={0.55 + 0.45 * depth} />
      {blank > 0.01 && (
        <g opacity={blank}>
          <rect width={w} height={h} rx={r} fill={`url(#${id}-blank)`} stroke={C.amber} strokeWidth={2.4} />
          <rect width={w} height={h} rx={r} fill={`url(#${id}-hatch)`} />
          {!noMark && <text x={w / 2} y={h / 2 + fs * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={fs * 1.1} fill={C.amber}>?</text>}
        </g>
      )}
      {depth > 0.05 && <rect x={r} y={1.5} width={w - 2 * r} height={2} rx={1} fill="#ffffff" opacity={(0.1 + 0.4 * sheen) * depth} />}
      {blank < 0.99 && value && (
        <text x={w / 2} y={h / 2 + fs * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={fs} fill={C.ink} opacity={1 - blank}>{value}</text>
      )}
      {children}
      {hue && (
        <g>
          <rect x={10} y={-bh * 0.62} width={bw} height={bh} rx={Math.min(5, bh / 2)} fill={hue} />
          {showText && (
            <text x={10 + bw / 2} y={-bh * 0.62 + bh / 2 + bs * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={bs} fill="#0b1020">{badge}</text>
          )}
        </g>
      )}
    </g>
  );
}

// ───────────────────────── token strip ─────────────────────────

/** A token drawn as n thin bars around a centre line, one path. `progress` reveals it left to right. */
export function Strip({ x, y, w, h, heights, color, progress = 1, opacity = 1, count }: {
  x: number; y: number; w: number; h: number; heights: number[]; color: string; progress?: number; opacity?: number; count?: number;
}) {
  if (opacity <= 0.001 || progress <= 0) return null;
  const n = count ?? heights.length;
  const step = w / n;
  const shown = Math.ceil(n * clamp(progress));
  let d = '';
  for (let i = 0; i < shown; i++) {
    const hh = heights[i % heights.length] * h * 0.5;
    const cx = x + step * (i + 0.5);
    d += `M${cx.toFixed(1)},${(y - hh).toFixed(1)}V${(y + hh).toFixed(1)}`;
  }
  return <path d={d} stroke={color} strokeWidth={Math.max(1, step * 0.62)} opacity={opacity} strokeLinecap="butt" />;
}

// ───────────────────────── words and marks ─────────────────────────

export function Label({ x, y, children, size = 28, color = C.ink, anchor = 'start', opacity = 1, weight = 600, mono = false }: {
  x: number; y: number; children: ReactNode; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; opacity?: number; weight?: number; mono?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text x={x} y={y} fontFamily={mono ? MONO : FONT} fontSize={size} fontWeight={weight} fill={color} textAnchor={anchor} opacity={opacity}>
      {children}
    </text>
  );
}

/** A cross for "no", drawn in the trouble colour. */
export function Cross({ x, y, s = 22, opacity = 1, color = C.bad, width = 6 }: { x: number; y: number; s?: number; opacity?: number; color?: string; width?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - s} y1={y - s} x2={x + s} y2={y + s} />
      <line x1={x + s} y1={y - s} x2={x - s} y2={y + s} />
    </g>
  );
}

/** A check for "right". */
export function Check({ x, y, s = 18, opacity = 1, color = C.good }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  return (
    <path d={`M${x - s},${y} L${x - s * 0.3},${y + s * 0.7} L${x + s},${y - s * 0.8}`} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={opacity} />
  );
}

/** A straight arrow with a head, drawn on by `p`. */
export function Arrow({ x1, y1, x2, y2, p = 1, color = C.ink, width = 4, opacity = 1, head = 14, dash }: {
  x1: number; y1: number; x2: number; y2: number; p?: number; color?: string; width?: number; opacity?: number; head?: number; dash?: string;
}) {
  if (opacity <= 0.001 || p <= 0.001) return null;
  const ex = lerp(x1, x2, p);
  const ey = lerp(y1, y2, p);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx1 = ex - head * Math.cos(a - 0.45);
  const hy1 = ey - head * Math.sin(a - 0.45);
  const hx2 = ex - head * Math.cos(a + 0.45);
  const hy2 = ey - head * Math.sin(a + 0.45);
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={ex - Math.cos(a) * head * 0.6} y2={ey - Math.sin(a) * head * 0.6} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <path d={`M${ex},${ey} L${hx1},${hy1} L${hx2},${hy2} Z`} fill={color} />
    </g>
  );
}

/** A quadratic curved arrow from (x1,y1) to (x2,y2) through control (cx,cy), drawn on by p. */
export function CurveArrow({ x1, y1, cx, cy, x2, y2, p = 1, color = C.ink, width = 3.5, opacity = 1, head = 13 }: {
  x1: number; y1: number; cx: number; cy: number; x2: number; y2: number; p?: number; color?: string; width?: number; opacity?: number; head?: number;
}) {
  if (opacity <= 0.001 || p <= 0.001) return null;
  const N = 24;
  const m = Math.max(1, Math.round(N * clamp(p)));
  const pt = (t: number): [number, number] => [
    (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2,
    (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2,
  ];
  let d = `M${x1.toFixed(1)},${y1.toFixed(1)}`;
  for (let i = 1; i <= m; i++) {
    const [px, py] = pt((i / N) * 1);
    d += `L${px.toFixed(1)},${py.toFixed(1)}`;
  }
  const tEnd = m / N;
  const [ex, ey] = pt(tEnd);
  const [bx, by] = pt(Math.max(0, tEnd - 0.04));
  const a = Math.atan2(ey - by, ex - bx);
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path d={`M${ex + Math.cos(a) * 4},${ey + Math.sin(a) * 4} L${ex - head * Math.cos(a - 0.45)},${ey - head * Math.sin(a - 0.45)} L${ex - head * Math.cos(a + 0.45)},${ey - head * Math.sin(a + 0.45)} Z`} fill={color} />
    </g>
  );
}

// ───────────────────────── task slots ─────────────────────────

/** Four violet task slots side by side; `single` 1 stacks them into one token in the middle, `join` 1 closes the gaps
 *  into one wide bar, `fill` lights them. */
export function TaskSlots({ x, y, w, h, join = 0, fill = 1, opacity = 1, single = 0, glow = 0 }: {
  x: number; y: number; w: number; h: number; join?: number; fill?: number; opacity?: number; single?: number; glow?: number;
}) {
  if (opacity <= 0.001) return null;
  const gap = lerp(8, 0, join);
  const sw = (w - 3 * gap) / 4;
  const sq = Math.min(sw, h);
  const hh = lerp(sq, h * 0.7, join);
  const y0 = y + (h - hh) / 2;
  const fillC = mix('#3a2a52', C.violet, fill);
  const solid = join > 0.97;
  const one = lerp(sw, Math.min(w * 0.5, h * 1.5), single);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - 8} y={y0 - 8} width={w + 16} height={hh + 16} rx={10} fill="none" stroke={C.violet} strokeWidth={8} opacity={0.22 * glow} />}
      {[0, 1, 2, 3].map((i) => {
        const bx = lerp(x + i * (sw + gap), x + w / 2 - one / 2, single);
        return (
          <rect key={i} x={bx} y={y0} width={lerp(sw, one, single) + (solid ? 0.6 : 0)} height={hh} rx={lerp(4, 2, join)} fill={fillC} stroke={C.violet} strokeWidth={solid ? 0 : 2} />
        );
      })}
      {join > 0.5 && <rect x={x} y={y0} width={w} height={hh} rx={5} fill="none" stroke={C.violet} strokeWidth={2.4} opacity={join * 2 - 1} />}
    </g>
  );
}

// Long Context: the recurring cast.
// A clock dial is always a dark glass disc with a blue rim; its hands start at twelve o'clock and turn
// clockwise. The query is always an orange hand marked Q, the key a thinner teal hand marked K. The sink is
// always a gold block at the very left of a row. Red means never seen in training, or thrown away; green
// means seen in training, familiar.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const HAND = '#1f6fb2';
export const HAND_LIT = '#5aa9ec';
export const HAND_PALE = '#a9d1f5';
export const HAND_DEEP = '#0f3a63';
export const Q = '#f2a33a';
export const Q_LIT = '#ffc978';
export const K = '#2fb5a5';
export const K_LIT = '#6fe3d4';
export const SINK = '#e8c547';
export const SINK_LIT = '#fbe58f';
export const SINK_DEEP = '#7d6514';
export const DANGER = '#e05a4f';
export const DANGER_LIT = '#f47f73';
export const RIGHT = '#34d399';
export const RIGHT_LIT = '#7ef0c0';
export const TILE = '#3b4658';
export const TILE_LIT = '#62708a';
export const SOFT = '#eef2f8';
export const DIM = '#a3b2c8';
export const HALO = 'var(--bp-bg, #0a0e1a)';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small arithmetic ───────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all derived from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const linePath = (pts: [number, number][]) =>
  pts.length ? `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}` : '';

// ── clock geometry: angle 0 at twelve o'clock, growing clockwise ──────────
export const clockX = (cx: number, r: number, a: number) => cx + r * Math.sin(a);
export const clockY = (cy: number, r: number, a: number) => cy - r * Math.cos(a);
/** An arc along the rim from angle a0 to a1 (clockwise when a1 > a0). Handles more than one turn by
 *  capping at a full circle. */
export function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  let lo = Math.min(a0, a1);
  let hi = Math.max(a0, a1);
  if (hi - lo >= Math.PI * 2 - 1e-4) {
    lo = 0;
    hi = Math.PI * 2 - 1e-4;
  }
  const large = hi - lo > Math.PI ? 1 : 0;
  return `M${clockX(cx, r, lo).toFixed(2)},${clockY(cy, r, lo).toFixed(2)}A${r},${r} 0 ${large} 1 ${clockX(cx, r, hi).toFixed(
    2,
  )},${clockY(cy, r, hi).toFixed(2)}`;
}
/** A filled pie slice from a0 to a1. */
export function wedgePath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  let lo = Math.min(a0, a1);
  let hi = Math.max(a0, a1);
  if (hi - lo >= Math.PI * 2 - 1e-4) {
    return `M${cx - r},${cy}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`;
  }
  if (hi - lo < 1e-5) hi = lo + 1e-5;
  const large = hi - lo > Math.PI ? 1 : 0;
  return `M${cx},${cy}L${clockX(cx, r, lo).toFixed(2)},${clockY(cy, r, lo).toFixed(2)}A${r},${r} 0 ${large} 1 ${clockX(
    cx,
    r,
    hi,
  ).toFixed(2)},${clockY(cy, r, hi).toFixed(2)}Z`;
}

// ── text ───────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = SOFT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={family}
      fontWeight={weight}
      fill={color}
      opacity={Math.min(1, opacity)}
      textAnchor={anchor}
      stroke={HALO}
      strokeWidth={size * 0.18}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

// ── paints, once per chapter ───────────────────────────────────────────────
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-face`} cx="0.42" cy="0.36" r="0.75">
        <stop offset="0" stopColor="#1c3350" />
        <stop offset="0.6" stopColor="#0f1c2e" />
        <stop offset="1" stopColor="#070d17" />
      </radialGradient>
      <linearGradient id={`${id}-rim`} x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor={HAND_PALE} />
        <stop offset="0.35" stopColor={HAND_LIT} />
        <stop offset="1" stopColor={HAND_DEEP} />
      </linearGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor={HAND_LIT} stopOpacity="0.32" />
        <stop offset="1" stopColor={HAND_LIT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-redglow`}>
        <stop offset="0" stopColor={DANGER} stopOpacity="0.4" />
        <stop offset="1" stopColor={DANGER} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-goldglow`}>
        <stop offset="0" stopColor={SINK} stopOpacity="0.55" />
        <stop offset="1" stopColor={SINK} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-gold`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={SINK_LIT} />
        <stop offset="0.45" stopColor={SINK} />
        <stop offset="1" stopColor={SINK_DEEP} />
      </linearGradient>
      <linearGradient id={`${id}-tile`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={TILE_LIT} />
        <stop offset="1" stopColor="#222a37" />
      </linearGradient>
      <linearGradient id={`${id}-blue`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={HAND_PALE} />
        <stop offset="0.4" stopColor={HAND_LIT} />
        <stop offset="1" stopColor={HAND} />
      </linearGradient>
      <linearGradient id={`${id}-red`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={DANGER_LIT} />
        <stop offset="1" stopColor="#8f2c24" />
      </linearGradient>
      <linearGradient id={`${id}-orange`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={Q_LIT} />
        <stop offset="1" stopColor="#a0661a" />
      </linearGradient>
      <linearGradient id={`${id}-green`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={RIGHT_LIT} />
        <stop offset="1" stopColor="#167a56" />
      </linearGradient>
    </defs>
  );
}

/** A clock dial: dark glass face, blue rim, twelve ticks. Hands go in as children. */
export function Dial({
  id,
  cx,
  cy,
  r,
  opacity = 1,
  glow = 0.6,
  ticks = 12,
  children,
}: {
  id: string;
  cx: number;
  cy: number;
  r: number;
  opacity?: number;
  glow?: number;
  ticks?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.001 || r <= 0.5) return null;
  const rimW = Math.max(2, r * 0.045);
  return (
    <g opacity={Math.min(1, opacity)}>
      {glow > 0 && <circle cx={cx} cy={cy} r={r * 1.45} fill={`url(#${id}-glow)`} opacity={glow} />}
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-face)`} />
      {Array.from({ length: ticks }, (_, i) => {
        const a = (i / ticks) * Math.PI * 2;
        const big = i % 3 === 0;
        const r0 = r * (big ? 0.84 : 0.89);
        return (
          <line
            key={i}
            x1={clockX(cx, r0, a)}
            y1={clockY(cy, r0, a)}
            x2={clockX(cx, r * 0.95, a)}
            y2={clockY(cy, r * 0.95, a)}
            stroke={HAND_PALE}
            strokeOpacity={big ? 0.55 : 0.28}
            strokeWidth={Math.max(1, r * (big ? 0.022 : 0.014))}
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={`url(#${id}-rim)`} strokeWidth={rimW} />
      <circle cx={cx} cy={cy} r={r - rimW * 1.4} fill="none" stroke="#ffffff" strokeOpacity={0.06} strokeWidth={1.2} />
      {children}
    </g>
  );
}

/** A clock hand from the dial's centre, at clock angle `a`. */
export function Hand({
  cx,
  cy,
  r,
  a,
  color,
  width,
  opacity = 1,
  tip = true,
}: {
  cx: number;
  cy: number;
  r: number;
  a: number;
  color: string;
  width: number;
  opacity?: number;
  tip?: boolean;
}) {
  if (opacity <= 0.001) return null;
  const x = clockX(cx, r, a);
  const y = clockY(cy, r, a);
  return (
    <g opacity={Math.min(1, opacity)}>
      <line x1={cx} y1={cy} x2={x} y2={y} stroke={HALO} strokeWidth={width + 4} strokeLinecap="round" opacity={0.6} />
      <line x1={cx} y1={cy} x2={x} y2={y} stroke={color} strokeWidth={width} strokeLinecap="round" />
      {tip && <circle cx={x} cy={y} r={width * 0.95} fill={color} />}
      <circle cx={cx} cy={cy} r={width * 0.9} fill={color} />
    </g>
  );
}

/** A token block: a rounded tile with a light top edge. `gold` makes it the sink. */
export function Block({
  id,
  x,
  y,
  w,
  h,
  gold = false,
  red = false,
  opacity = 1,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  gold?: boolean;
  red?: boolean;
  opacity?: number;
}) {
  if (opacity <= 0.001) return null;
  const fill = red ? `url(#${id}-red)` : gold ? `url(#${id}-gold)` : `url(#${id}-tile)`;
  const rx = Math.min(8, w * 0.22);
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} />
      <rect
        x={x + 1.5}
        y={y + 1.5}
        width={Math.max(0, w - 3)}
        height={Math.max(0, h * 0.35)}
        rx={rx * 0.8}
        fill="#ffffff"
        opacity={0.1}
      />
    </g>
  );
}

// The Math: the recurring cast — the sky-blue arrow, the plane, the amber and green stretch directions, the amber
// window and the big white number — plus the small helpers every chapter shares.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────

/** the arrow, and anything being built */
export const SKY = '#38bdf8';
export const SKY_HI = '#bae6fd';
/** the window, the first stretch direction (×3): the thing doing the looking */
export const AMBER = '#f59e0b';
export const AMBER_HI = '#fcd34d';
/** the second stretch direction (×2), and "right" */
export const GREEN = '#22c55e';
export const GREEN_HI = '#86efac';
/** trouble */
export const ROSE = '#fb7185';
/** the plane */
export const PLANE = '#94a3b8';
/** ĵ, the second basis arrow */
export const VIOLET = '#a78bfa';
/** near-white text and the big number */
export const INK = '#f1f5f9';
export const DIM = '#9fb0c6';
export const NIGHT = '#05070d';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;
export const SERIF = colors.font.math;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Item i of n driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const pathD = (pts: Pt[], close = false) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';

// ───────────────────────── words ─────────────────────────

/** A label with a dark halo so it reads over grids and glows. */
export function Label({
  x,
  y,
  children,
  size = 30,
  color = INK,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  font = FONT,
  rotate = 0,
  halo = true,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  font?: string;
  rotate?: number;
  halo?: boolean;
}) {
  if (opacity <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fill={color}
      opacity={opacity}
      textAnchor={anchor}
      dominantBaseline="middle"
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      style={
        halo
          ? { paintOrder: 'stroke', stroke: NIGHT, strokeWidth: Math.max(5, size * 0.2), strokeLinejoin: 'round', strokeOpacity: 0.85 }
          : undefined
      }
    >
      {children}
    </text>
  );
}

/** The number: a big white result with its short name beside it, the same size every time it appears. */
export const NUMBER_SIZE = 84;
export function BigNumber({
  x,
  y,
  value,
  name,
  opacity = 1,
  color = INK,
  nameColor = DIM,
  anchor = 'middle',
  namePos = 'below',
  size = NUMBER_SIZE,
}: {
  x: number;
  y: number;
  value: ReactNode;
  name?: ReactNode;
  opacity?: number;
  color?: string;
  nameColor?: string;
  anchor?: 'start' | 'middle' | 'end';
  namePos?: 'below' | 'above';
  size?: number;
}) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <Label x={x} y={y} size={size} weight={700} color={color} anchor={anchor}>
        {value}
      </Label>
      {name != null && (
        <Label x={x} y={namePos === 'below' ? y + size * 0.62 : y - size * 0.62} size={30} weight={600} color={nameColor} anchor={anchor}>
          {name}
        </Label>
      )}
    </g>
  );
}

// ───────────────────────── the arrow ─────────────────────────

/** The arrow: a bold line with a round tip dot and a soft glow. */
export function Spoke({
  x1,
  y1,
  x2,
  y2,
  color = SKY,
  width = 6,
  opacity = 1,
  dot = true,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  width?: number;
  opacity?: number;
  dot?: boolean;
}) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width * 2.6} strokeLinecap="round" opacity={0.16} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeLinecap="round" />
      {dot && <circle cx={x2} cy={y2} r={width * 0.95} fill={INK} />}
    </g>
  );
}

/** A vector with a triangular head, for the plane. */
export function Vector({
  x1,
  y1,
  x2,
  y2,
  color,
  width = 6,
  opacity = 1,
  head = 20,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width?: number;
  opacity?: number;
  head?: number;
}) {
  if (opacity <= 0.002) return null;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy);
  if (L < 0.5) return null;
  const ux = dx / L;
  const uy = dy / L;
  const h = Math.min(head, L * 0.6);
  const bx = x2 - ux * h;
  const by = y2 - uy * h;
  const w = h * 0.55;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width * 2.8} strokeLinecap="round" opacity={0.18} />
      <line x1={x1} y1={y1} x2={bx + ux * 2} y2={by + uy * 2} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path d={`M${x2},${y2}L${bx - uy * w},${by + ux * w}L${bx + uy * w},${by - ux * w}Z`} fill={color} strokeLinejoin="round" />
    </g>
  );
}

// ───────────────────────── the window ─────────────────────────

/** The window: a 3×3 frame with a thick amber outline. */
export function WindowFrame({
  x,
  y,
  cell,
  opacity = 1,
  width = 5,
  color = AMBER,
}: {
  x: number;
  y: number;
  cell: number;
  opacity?: number;
  width?: number;
  color?: string;
}) {
  if (opacity <= 0.002) return null;
  const s = cell * 3;
  return (
    <g opacity={opacity}>
      <rect x={x - 4} y={y - 4} width={s + 8} height={s + 8} rx={8} fill="none" stroke={color} strokeWidth={width * 3} opacity={0.18} />
      {[1, 2].map((i) => (
        <g key={i}>
          <line x1={x + i * cell} y1={y} x2={x + i * cell} y2={y + s} stroke={color} strokeWidth={Math.max(1.5, width * 0.4)} opacity={0.7} />
          <line x1={x} y1={y + i * cell} x2={x + s} y2={y + i * cell} stroke={color} strokeWidth={Math.max(1.5, width * 0.4)} opacity={0.7} />
        </g>
      ))}
      <rect x={x} y={y} width={s} height={s} rx={4} fill="none" stroke={color} strokeWidth={width} />
    </g>
  );
}

/** A soft pool of light behind the hero (layered circles; cheaper than a filter). */
export function Pool({ x, y, r, color, opacity = 1, id }: { x: number; y: number; r: number; color: string; opacity?: number; id: string }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor={color} stopOpacity={0.16} />
          <stop offset="55%" stopColor={color} stopOpacity={0.05} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
    </g>
  );
}

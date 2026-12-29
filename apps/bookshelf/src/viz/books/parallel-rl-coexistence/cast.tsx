// The Geometry of Coexistence: the recurring cast.
// Math is always orange, Science cyan-teal, Logic violet, Code lime, in that order.
// Red always means supervision and trouble (SFT); mint always means reinforcement learning (RL).
// White is always the base model, W_base. The weight grid is always 10 by 10: a lit cell is a weight that changed.
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

export const MATH = '#f28a2e';
export const SCIENCE = '#22d3ee';
export const LOGIC = '#a78bfa';
export const CODE = '#a3e635';
export const SFT = '#fb7185';
export const RL = '#6ee7b7';
export const GOLD = '#fde047';
export const WHITE = '#f8fafc';
export const GAME = '#94a3b8';
export const INK = colors.TEXT;
export const SOFT = '#cbd5e1';
export const DIM = '#94a3b8';
export const CELL = '#303b52';
export const CELL_EDGE = '#3a4560';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

export interface Task {
  key: 'math' | 'science' | 'logic' | 'code';
  name: string;
  color: string;
}
export const TASKS: Task[] = [
  { key: 'math', name: 'Math', color: MATH },
  { key: 'science', name: 'Science', color: SCIENCE },
  { key: 'logic', name: 'Logic', color: LOGIC },
  { key: 'code', name: 'Code', color: CODE },
];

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

/** Rough width of a run of text. */
export function textWidth(text: string, size: number, weight = 600): number {
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,!|:·'.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.66;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.54;
  }
  return w * size * (weight >= 700 ? 1.04 : 1);
}

/** Text with a dark halo so it reads on anything. */
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  family = ui,
  halo = true,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  family?: string;
  halo?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      fontFamily={family}
      letterSpacing={spacing}
      stroke={halo ? colors.BG : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.14) : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** The SFT or RL pill. */
export function Badge({
  x,
  y,
  kind,
  opacity = 1,
  scale = 1,
}: {
  x: number;
  y: number;
  kind: 'SFT' | 'RL';
  opacity?: number;
  scale?: number;
}) {
  if (opacity <= 0.001) return null;
  const color = kind === 'SFT' ? SFT : RL;
  const w = kind === 'SFT' ? 92 : 72;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <rect x={-w / 2} y={-22} width={w} height={44} rx={22} fill={color} opacity={0.16} />
      <rect x={-w / 2} y={-22} width={w} height={44} rx={22} fill="none" stroke={color} strokeWidth={2.5} />
      <text y={10} textAnchor="middle" fontSize={28} fontWeight={800} fill={color} fontFamily={ui} letterSpacing={1}>
        {kind}
      </text>
    </g>
  );
}

/** A soft glow made from stacked translucent circles. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.001 || r <= 0) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.06} />
      <circle cx={x} cy={y} r={r * 0.66} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.4} fill={color} opacity={0.12} />
    </g>
  );
}

/** W_base, or any checkpoint: a lit pearl. */
export function Pearl({
  x,
  y,
  r = 12,
  color = WHITE,
  opacity = 1,
  uid,
}: {
  x: number;
  y: number;
  r?: number;
  color?: string;
  opacity?: number;
  uid: string;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y} r={r * 4} color={color} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-pearl)`} />
      {color !== WHITE && <circle cx={x} cy={y} r={r} fill={color} opacity={0.7} />}
      <circle cx={x - r * 0.32} cy={y - r * 0.36} r={r * 0.32} fill="#ffffff" opacity={0.85} />
    </g>
  );
}

/** Shared gradients; put once in every chapter. */
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-pearl`} cx="38%" cy="34%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="55%" stopColor="#e2e8f0" />
        <stop offset="100%" stopColor="#64748b" />
      </radialGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.38} />
        <stop offset="45%" stopColor="#ffffff" stopOpacity={0.06} />
        <stop offset="100%" stopColor="#000000" stopOpacity={0.28} />
      </linearGradient>
      <radialGradient id={`${uid}-vignette`} cx="50%" cy="45%" r="65%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.035} />
        <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/** An arrow with a rounded shaft, a glow and a solid head. */
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  color,
  width = 8,
  opacity = 1,
  head = 1,
  glow = true,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width?: number;
  opacity?: number;
  head?: number;
  glow?: boolean;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (opacity <= 0.001 || len < 0.5) return null;
  const ux = dx / len;
  const uy = dy / len;
  const hl = Math.min(len * 0.45, width * 3.2) * head;
  const hw = width * 1.9 * head;
  const bx = x2 - ux * hl;
  const by = y2 - uy * hl;
  const px = -uy;
  const py = ux;
  return (
    <g opacity={opacity}>
      {glow && <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width * 2.6} strokeLinecap="round" opacity={0.14} />}
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke="#ffffff" strokeWidth={width * 0.28} strokeLinecap="round" opacity={0.35} />
      {hl > 0.5 && (
        <path
          d={`M${x2 + ux * 1.5},${y2 + uy * 1.5} L${bx + px * hw},${by + py * hw} L${bx - px * hw},${by - py * hw} Z`}
          fill={color}
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

// ── the weight grid ───────────────────────────────────────────────────────
export const GRID_N = 10;
export const CELLS = GRID_N * GRID_N;

/** A repeatable choice of `count` distinct cells out of 100, optionally avoiding some. */
export function pickCells(seed: number, count: number, avoid: number[] = []): number[] {
  const rand = mulberry32(seed);
  const pool = Array.from({ length: CELLS }, (_, i) => i).filter((i) => !avoid.includes(i));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count).sort((a, b) => a - b);
}

/** A fixed per-cell phase, for a slow shimmer. */
const PHASE = (() => {
  const r = mulberry32(77);
  return Array.from({ length: CELLS }, () => r() * Math.PI * 2);
})();

export interface CellPaint {
  /** colour of the lit cell */
  color: string;
  /** 0 = dark base cell, 1 = fully lit */
  u: number;
}

/**
 * The weight grid, centred on (x, y), `size` wide. `paint(i)` says how lit cell i is.
 * `life` is any slowly running number; it makes the cells breathe.
 */
export function WeightGrid({
  x,
  y,
  size,
  paint,
  opacity = 1,
  life = 0,
  frame = true,
  frameColor = CELL_EDGE,
  scale = 1,
}: {
  x: number;
  y: number;
  size: number;
  paint?: (i: number) => CellPaint | null;
  opacity?: number;
  life?: number;
  frame?: boolean;
  frameColor?: string;
  scale?: number;
}) {
  if (opacity <= 0.001 || scale <= 0.001) return null;
  const s = size * scale;
  const pitch = s / GRID_N;
  const gap = Math.max(1, pitch * 0.14);
  const cs = pitch - gap;
  const x0 = x - s / 2;
  const y0 = y - s / 2;
  const cells: ReactNode[] = [];
  for (let i = 0; i < CELLS; i++) {
    const r = Math.floor(i / GRID_N);
    const c = i % GRID_N;
    const p = paint ? paint(i) : null;
    const u = p ? clamp01(p.u) : 0;
    const breath = 0.5 + 0.5 * Math.sin(life * 1.3 + PHASE[i]);
    const cx = x0 + c * pitch + gap / 2;
    const cy = y0 + r * pitch + gap / 2;
    if (u < 0.02) {
      cells.push(
        <rect key={i} x={cx} y={cy} width={cs} height={cs} rx={cs * 0.18} fill={CELL} opacity={0.75 + 0.25 * breath} />,
      );
    } else {
      cells.push(
        <g key={i}>
          <rect x={cx} y={cy} width={cs} height={cs} rx={cs * 0.18} fill={mix(CELL, p!.color, u)} />
          <rect
            x={cx + cs * 0.12}
            y={cy + cs * 0.1}
            width={cs * 0.76}
            height={cs * 0.3}
            rx={cs * 0.12}
            fill="#ffffff"
            opacity={u * (0.16 + 0.12 * breath)}
          />
        </g>,
      );
    }
  }
  return (
    <g opacity={opacity}>
      {frame && (
        <rect
          x={x0 - pitch * 0.35}
          y={y0 - pitch * 0.35}
          width={s + pitch * 0.7}
          height={s + pitch * 0.7}
          rx={pitch * 0.5}
          fill="#0b1020"
          fillOpacity={0.55}
          stroke={frameColor}
          strokeWidth={2}
        />
      )}
      {cells}
    </g>
  );
}

/** centre of cell i in a grid centred on (x, y) of width size */
export function cellCenter(i: number, x: number, y: number, size: number): [number, number] {
  const pitch = size / GRID_N;
  const r = Math.floor(i / GRID_N);
  const c = i % GRID_N;
  return [x - size / 2 + (c + 0.5) * pitch, y - size / 2 + (r + 0.5) * pitch];
}

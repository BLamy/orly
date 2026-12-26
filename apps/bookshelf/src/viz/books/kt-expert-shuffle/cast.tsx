// The Expert Shuffle: the recurring cast. The wall of experts (6 layers x 16
// experts, with the same made-up heat in every chapter), the purple card seat,
// the two lanes, the risk lamp, and the one green thing: the live reshuffle.
import { interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';
import type { ReactNode } from 'react';

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
/** Progress of item i of n driven by one channel p (0..1). */
export const stag = (p: number, i: number, n: number, spread = 3): number =>
  clamp01(p * (n + spread) - i) ;
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};

// ---------------------------------------------------------------------------
// Palette (plan look.cast)
// ---------------------------------------------------------------------------
export const COLD = '#3b4252';
export const HOT = '#f2b134';
export const PURPLE = '#8b5cf6';
export const PURPLE_SOFT = '#b9a2ff';
export const BLUE = '#4f8fd8';
export const GREEN = '#4cb84c';
export const AMBER = '#f59e0b';
export const RED = '#e5484d';
export const INK = colors.TEXT;
export const MUTED = colors.MUTED;
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

export const heatColor = interpolateRgb(COLD, HOT);

// ---------------------------------------------------------------------------
// The made-up heat. Row 1 is the plan's toy row; the other rows hold the same
// sixteen values in shuffled columns, so every row sums to 3.23.
// ---------------------------------------------------------------------------
export const ROWS = 6;
export const COLS = 16;
export const HEAT: number[][] = [
  [0.05, 0.12, 0.9, 0.08, 0.1, 0.7, 0.06, 0.09, 0.11, 0.5, 0.07, 0.1, 0.08, 0.12, 0.06, 0.09],
  [0.5, 0.9, 0.08, 0.1, 0.09, 0.07, 0.12, 0.09, 0.7, 0.06, 0.05, 0.06, 0.08, 0.11, 0.12, 0.1],
  [0.1, 0.12, 0.06, 0.7, 0.06, 0.05, 0.12, 0.5, 0.09, 0.11, 0.08, 0.9, 0.08, 0.1, 0.09, 0.07],
  [0.09, 0.1, 0.06, 0.08, 0.05, 0.12, 0.07, 0.5, 0.06, 0.1, 0.09, 0.08, 0.12, 0.11, 0.9, 0.7],
  [0.09, 0.08, 0.06, 0.5, 0.06, 0.08, 0.9, 0.12, 0.05, 0.11, 0.1, 0.1, 0.09, 0.7, 0.07, 0.12],
  [0.1, 0.5, 0.08, 0.07, 0.12, 0.12, 0.06, 0.06, 0.1, 0.09, 0.9, 0.08, 0.7, 0.09, 0.11, 0.05],
];
export const HEAT_MAX = 0.9;
/** Display brightness 0..1 of a cell's heat. */
export const glowOf = (v: number): number => Math.pow(v / HEAT_MAX, 0.8);
export const TOTAL_HEAT = HEAT.flat().reduce((a, b) => a + b, 0);

/** Rank of each cell in its row (0 = hottest). Ties broken by column. */
export const RANK: number[][] = HEAT.map((row) => {
  const order = row.map((v, c) => ({ v, c })).sort((a, b) => b.v - a.v || a.c - b.c);
  const rank = new Array<number>(COLS).fill(0);
  order.forEach((o, i) => (rank[o.c] = i));
  return rank;
});

export type Mask = boolean[][];
export const BUDGET = 4;
export const maskUniform: Mask = HEAT.map((row) => row.map((_, c) => c % 4 === 0));
export const maskFrequency: Mask = RANK.map((row) => row.map((k) => k < BUDGET));
export const maskFront: Mask = HEAT.map((row, r) => row.map((_, c) => r === 0 || (r === 1 && c < 8)));
const rand42 = mulberry32(42);
export const maskRandom: Mask = HEAT.map((row) => {
  const picks = new Set<number>();
  while (picks.size < BUDGET) picks.add(Math.floor(rand42() * COLS));
  return row.map((_, c) => picks.has(c));
});
/** The ten hottest cells over the whole wall (about 10% of 96). */
export const maskRatio: Mask = (() => {
  const all = HEAT.flatMap((row, r) => row.map((v, c) => ({ v, r, c }))).sort(
    (a, b) => b.v - a.v || a.r - b.r || a.c - b.c,
  );
  const top = new Set(all.slice(0, 10).map((o) => o.r * COLS + o.c));
  return HEAT.map((row, r) => row.map((_, c) => top.has(r * COLS + c)));
})();
export const captured = (m: Mask): number => {
  let got = 0;
  m.forEach((row, r) => row.forEach((on, c) => (got += on ? HEAT[r][c] : 0)));
  return got / TOTAL_HEAT;
};

// ---------------------------------------------------------------------------
// Wall geometry
// ---------------------------------------------------------------------------
export const WALL = { x0: 150, y0: 165, pitch: 52, cell: 44 };
export const WALL_W = COLS * WALL.pitch - (WALL.pitch - WALL.cell);
export const WALL_H = ROWS * WALL.pitch - (WALL.pitch - WALL.cell);
export const cellX = (c: number): number => WALL.x0 + c * WALL.pitch;
export const cellY = (r: number): number => WALL.y0 + r * WALL.pitch;

export interface CellLook {
  /** brightness 0..1 */
  b: number;
  /** card seat ring 0..1 */
  ring?: number;
  /** column position, may be fractional (for sliding) */
  col?: number;
  dy?: number;
  op?: number;
  scale?: number;
  ringColor?: string;
  /** a white highlight outline */
  mark?: number;
  ringPad?: number;
  ringW?: number;
}

/** Shared gradients for the wall. Put once in a chapter's <defs>. */
export function WallDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.28} />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity={0.04} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.28} />
      </linearGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor={HOT} stopOpacity={0.55} />
        <stop offset="1" stopColor={HOT} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-pglow`}>
        <stop offset="0" stopColor={PURPLE} stopOpacity={0.5} />
        <stop offset="1" stopColor={PURPLE} stopOpacity={0} />
      </radialGradient>
    </>
  );
}

/** One expert cell: a lit rounded tile with a rim of light, and its card seat. */
export function ExpertCell({ x, y, size, look, id }: { x: number; y: number; size: number; look: CellLook; id: string }) {
  const { b, ring = 0, op = 1, scale = 1, ringColor = PURPLE, mark = 0, ringPad = 5, ringW = 5 } = look;
  if (op <= 0.001) return null;
  const s = size * scale;
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = s * 0.2;
  return (
    <g opacity={op}>
      {b > 0.35 && (
        <circle cx={cx} cy={cy} r={s * 1.05} fill={`url(#${id}-glow)`} opacity={clamp01((b - 0.35) * 1.6)} />
      )}
      {ring > 0.01 && <circle cx={cx} cy={cy} r={s * 0.95} fill={`url(#${id}-pglow)`} opacity={ring * 0.7} />}
      <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} rx={r} fill={heatColor(clamp01(b))} />
      <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} rx={r} fill={`url(#${id}-shade)`} />
      <rect
        x={cx - s / 2 + 0.75}
        y={cy - s / 2 + 0.75}
        width={s - 1.5}
        height={s - 1.5}
        rx={r}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.1 + 0.25 * b}
        strokeWidth={1.5}
      />
      {ring > 0.01 && (
        <rect
          x={cx - (s / 2 + ringPad) * (1.4 - 0.4 * ring)}
          y={cy - (s / 2 + ringPad) * (1.4 - 0.4 * ring)}
          width={(s + 2 * ringPad) * (1.4 - 0.4 * ring)}
          height={(s + 2 * ringPad) * (1.4 - 0.4 * ring)}
          rx={r + ringPad * 0.8}
          fill="none"
          stroke={ringColor}
          strokeWidth={ringW}
          opacity={ring}
        />
      )}
      {mark > 0.01 && (
        <rect
          x={cx - s / 2 - 9}
          y={cy - s / 2 - 9}
          width={s + 18}
          height={s + 18}
          rx={r + 7}
          fill="none"
          stroke="#ffffff"
          strokeWidth={2.5}
          opacity={mark}
        />
      )}
    </g>
  );
}

/** The whole wall. `look(r, c)` describes each cell; `rowIn(r)` reveals rows. */
export function ExpertWall({
  id,
  look,
  x0 = WALL.x0,
  y0 = WALL.y0,
  pitch = WALL.pitch,
  cell = WALL.cell,
}: {
  id: string;
  look: (r: number, c: number) => CellLook;
  x0?: number;
  y0?: number;
  pitch?: number;
  cell?: number;
}) {
  const out: ReactNode[] = [];
  const rings: ReactNode[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const L = look(r, c);
      const col = L.col ?? c;
      const x = x0 + col * pitch;
      const y = y0 + r * pitch + (L.dy ?? 0);
      // ringed cells draw last so their rings sit on top of neighbours
      (L.ring && L.ring > 0.01 ? rings : out).push(
        <ExpertCell key={`${r}-${c}`} x={x} y={y} size={cell} look={L} id={id} />,
      );
    }
  return (
    <g>
      {out}
      {rings}
    </g>
  );
}

/** "Layer 1" ... "Layer 6" to the left of the wall. */
export function LayerLabels({ op = 1, reveal, firstOnly = false, x0 = WALL.x0, y0 = WALL.y0, pitch = WALL.pitch, cell = WALL.cell, size = 22 }: {
  op?: number;
  reveal?: (r: number) => number;
  firstOnly?: boolean;
  x0?: number;
  y0?: number;
  pitch?: number;
  cell?: number;
  size?: number;
}) {
  if (op <= 0.001) return null;
  return (
    <g opacity={op}>
      {Array.from({ length: ROWS }, (_, r) => {
        const o = reveal ? reveal(r) : 1;
        if (o <= 0.001 || (firstOnly && r > 0)) return null;
        return (
          <text
            key={r}
            x={x0 - 16 - (1 - o) * 20}
            y={y0 + r * pitch + cell / 2 + size * 0.35}
            fill={MUTED}
            fontFamily={FONT}
            fontSize={size}
            textAnchor="end"
            opacity={o}
          >
            {r === 0 ? 'Layer 1' : r + 1}
          </text>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Words on the stage
// ---------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'start',
  op = 1,
  weight = 500,
  mono = false,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  op?: number;
  weight?: number;
  mono?: boolean;
  spacing?: number;
}) {
  if (op <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fontFamily={mono ? MONO : FONT}
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      opacity={op}
      letterSpacing={spacing}
    >
      {children}
    </text>
  );
}

/** A flag name being typed: shows the first `p` share of its characters. */
export function TypedFlag({ x, y, text, p, size = 26, color = INK, anchor = 'start', op = 1 }: {
  x: number;
  y: number;
  text: string;
  p: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  op?: number;
}) {
  if (p <= 0 || op <= 0.001) return null;
  const n = Math.round(clamp01(p) * text.length);
  const w = text.length * size * 0.6;
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={op}>
      <rect x={left - 14} y={y - size * 0.95} width={w + 28} height={size * 1.45} rx={10} fill="#11151f" stroke="#ffffff" strokeOpacity={0.14} />
      <text x={left} y={y} fill={color} fontFamily={MONO} fontSize={size} xmlSpace="preserve">
        {text.slice(0, n)}
        {p < 1 ? '▍' : ''}
      </text>
    </g>
  );
}

/** Small honest badge for made-up values. */
export function MadeUp({ x, y, text, op = 1, anchor = 'start' }: { x: number; y: number; text: string; op?: number; anchor?: 'start' | 'middle' | 'end' }) {
  if (op <= 0.001) return null;
  const w = text.length * 11.2 + 28;
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={op}>
      <rect x={left} y={y - 22} width={w} height={32} rx={16} fill="none" stroke={MUTED} strokeOpacity={0.7} strokeDasharray="4 4" strokeWidth={1.5} />
      <text x={left + w / 2} y={y} fill={MUTED} fontFamily={FONT} fontSize={20} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

/** A soft vignette under everything, so the stage reads as a lit room, not a void. */
export function Backdrop({ id, cx = 640, cy = 320, color = '#8b5cf6', op = 0.1 }: { id: string; cx?: number; cy?: number; color?: string; op?: number }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-bg`} cx={cx / 1280} cy={cy / 720} r="0.7">
          <stop offset="0" stopColor={color} stopOpacity={op} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${id}-bg)`} />
    </>
  );
}

/** A thin flag-like double-chevron swap arrow, always green (the live reshuffle). */
export function SwapArrow({ x1, y1, x2, y2, p = 1, op = 1, bend = -60 }: { x1: number; y1: number; x2: number; y2: number; p?: number; op?: number; bend?: number }) {
  if (op <= 0.001 || p <= 0) return null;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + bend;
  const d = `M${x1},${y1} Q${mx},${my} ${x2},${y2}`;
  const len = Math.hypot(x2 - x1, y2 - y1) * 1.25;
  const ang = Math.atan2(y2 - my, x2 - mx);
  const head = 14;
  return (
    <g opacity={op}>
      <path d={d} fill="none" stroke={GREEN} strokeWidth={4} strokeLinecap="round" strokeDasharray={`${len * p} ${len}`} />
      {p > 0.95 && (
        <path
          d={`M${x2 - head * Math.cos(ang - 0.45)},${y2 - head * Math.sin(ang - 0.45)} L${x2},${y2} L${x2 - head * Math.cos(ang + 0.45)},${y2 - head * Math.sin(ang + 0.45)}`}
          fill="none"
          stroke={GREEN}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The lanes (chapter 3)
// ---------------------------------------------------------------------------
export const LAYER_TINTS = ['#a78bfa', '#7c6cf0', '#9b7cf8', '#8a70ee'];
export const CPU_TINTS = ['#6aa4e6', '#4f8fd8', '#5f9ae0', '#4684cf'];

/** Diagonal hatching for waiting. Put once in a chapter's <defs>. */
export function HatchDefs({ id, shift = 0 }: { id: string; shift?: number }) {
  return (
    <>
      <pattern id={`${id}-hatch`} width={12} height={12} patternUnits="userSpaceOnUse" patternTransform={`rotate(45) translate(${shift % 12},0)`}>
        <rect width={12} height={12} fill="#ffffff" fillOpacity={0.03} />
        <line x1={0} y1={0} x2={0} y2={12} stroke="#cbd5e1" strokeOpacity={0.35} strokeWidth={3} />
      </pattern>
      <pattern id={`${id}-hatchR`} width={12} height={12} patternUnits="userSpaceOnUse" patternTransform={`rotate(45) translate(${shift % 12},0)`}>
        <rect width={12} height={12} fill={RED} fillOpacity={0.08} />
        <line x1={0} y1={0} x2={0} y2={12} stroke={RED} strokeOpacity={0.6} strokeWidth={3} />
      </pattern>
      <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.3} />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.02} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.25} />
      </linearGradient>
    </>
  );
}

/** A solid piece of work on a lane, with shading. */
export function WorkBar({ x, y, w, h, color, id, op = 1, outline = 0, label }: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  id: string;
  op?: number;
  outline?: number;
  label?: string;
}) {
  if (op <= 0.001 || w <= 0.5) return null;
  return (
    <g opacity={op}>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={color} />
      <rect x={x} y={y} width={w} height={h} rx={10} fill={`url(#${id}-bar)`} />
      {outline > 0.01 && <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={12} fill="none" stroke="#ffffff" strokeWidth={3} opacity={outline} />}
      {label && w > 50 && (
        <text x={x + w / 2} y={y + h / 2 + 8} fill="#0b0d14" fontFamily={FONT} fontSize={22} fontWeight={700} textAnchor="middle">
          {label}
        </text>
      )}
    </g>
  );
}

/** Risk lamp: green -> amber -> red, with a glow. */
export function RiskLamp({ x, y, r = 34, color, op = 1, id }: { x: number; y: number; r?: number; color: string; op?: number; id: string }) {
  if (op <= 0.001) return null;
  return (
    <g opacity={op}>
      <circle cx={x} cy={y} r={r * 2.4} fill={color} opacity={0.12} />
      <circle cx={x} cy={y} r={r * 1.6} fill={color} opacity={0.16} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-lampshine)`} />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
    </g>
  );
}
export function LampDefs({ id }: { id: string }) {
  return (
    <radialGradient id={`${id}-lampshine`} cx="0.35" cy="0.3" r="0.7">
      <stop offset="0" stopColor="#ffffff" stopOpacity={0.6} />
      <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.05} />
      <stop offset="1" stopColor="#000000" stopOpacity={0.25} />
    </radialGradient>
  );
}

// ---------------------------------------------------------------------------
// The project's benchmark (Qwen3-Next-80B-A3B-Instruct-FP8, 4x RTX 4090)
// ---------------------------------------------------------------------------
export const RATIOS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
export const BENCH = {
  random: [53.01, 56.63, 58.75, 62.86, 66.81, 70.38, 71.33, 74.4, 79.71, 88.82, 112.61],
  uniform: [52.96, 56.57, 60.28, 62.08, 66.82, 65.25, 72.8, 76.17, 79.2, 81.06, 112.32],
  front: [54.18, 57.18, 58.82, 63.87, 67.45, 73.65, 77.95, 81.59, 89.2, 98.14, 111.82],
  frequency: [52.72, 58.6, 61.92, 66.5, 72.78, 76.19, 82.33, 89.37, 100.67, 107.15, 114.26],
  dynamic: [53.37, 70.22, 74.73, 75.55, 80.98, 81.17, 82.3, 88.7, 92.31, 95.04, 112.99],
} as const;
export type StratKey = keyof typeof BENCH;
/** One color per strategy, the same in chapters 2 and 4. */
export const STRAT_COLOR: Record<StratKey, string> = {
  random: '#9aa5b8',
  uniform: '#5b9cf0',
  front: '#e879c6',
  frequency: HOT,
  dynamic: GREEN,
};
export const STRAT_NAME: Record<StratKey, string> = {
  random: 'random',
  uniform: 'uniform',
  front: 'front-loading',
  frequency: 'frequency',
  dynamic: 'dynamic update',
};

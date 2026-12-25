// Where Examples End: the recurring cast. The puzzle board and its examples, the amber memory note, the teal
// thinking bars, gray word chips, the nested-frame board and the rows of score pips.
import { interpolateRgb } from 'd3';
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

// ── palette ─────────────────────────────────────────────────────────────────────
export const INK = '#eef2f7'; // near-white text
export const BOARD = '#cbd5e1'; // the puzzle board's outline
export const EXAMPLE = '#94a3b8'; // example boards
export const MEMORY = '#f2b84b'; // the memory note
export const THINK = '#4fd1c5'; // silent thinking, and a right answer
export const WORDS = '#8b8f98'; // words, and the divider
export const CELL = '#5b8def'; // a colored input cell
export const DIVIDER = '#6b7280';
export const WRONG = colors.NEGATIVE; // trouble
export const RIGHT = THINK;
export const FONT = colors.font.ui;
export const EMPTY = 'rgba(2, 4, 10, 0.55)';

// ── small maths ─────────────────────────────────────────────────────────────────
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** item i of n's own progress, from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 2) => clamp(p * (n + spread) - i, 0, 1);
/** 0 → 1 → 0 bump over u in 0..1 */
export const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));

// ── shared defs ─────────────────────────────────────────────────────────────────
/** Gradients every chapter uses; ids carry the chapter's own prefix. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.34" />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.04" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
      </linearGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.28" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-slab`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#5a3c0c" />
        <stop offset="0.5" stopColor="#3a2608" />
        <stop offset="1" stopColor="#231604" />
      </linearGradient>
      <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8ff0e6" />
        <stop offset="0.25" stopColor={THINK} />
        <stop offset="1" stopColor="#0f5c56" />
      </linearGradient>
      <linearGradient id={`${id}-input`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9ab8ff" />
        <stop offset="0.3" stopColor={CELL} />
        <stop offset="1" stopColor="#2b4f9e" />
      </linearGradient>
    </defs>
  );
}

// ── text ────────────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  opacity = 1,
  weight = 600,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
  spacing?: number;
}) {
  if (opacity <= 0.005) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={FONT}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      letterSpacing={spacing}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {children}
    </text>
  );
}

// ── the toy puzzle (illustration, in the style of ARC task 0520fde7) ───────────
export type Bits = number[]; // 9 cells, row by row
export interface Pair {
  a: Bits;
  b: Bits;
}
export const both = (p: Pair): Bits => p.a.map((v, i) => (v && p.b[i] ? 1 : 0));

export const QUERY: Pair = { a: [1, 0, 1, 0, 1, 1, 1, 0, 0], b: [1, 1, 0, 0, 1, 0, 1, 0, 1] };
export const EXAMPLES: Pair[] = [
  { a: [1, 1, 0, 0, 1, 0, 0, 0, 1], b: [0, 1, 0, 1, 1, 0, 0, 1, 1] },
  { a: [0, 0, 1, 1, 1, 0, 1, 0, 1], b: [1, 0, 1, 0, 1, 0, 1, 1, 0] },
  { a: [1, 0, 0, 1, 0, 1, 0, 1, 1], b: [1, 1, 0, 0, 0, 1, 0, 1, 0] },
];

/** One square cell: flat color with a soft sheen, or a dark hole. */
export function Cell({
  x,
  y,
  s,
  color,
  id,
  opacity = 1,
  glow = 0,
}: {
  x: number;
  y: number;
  s: number;
  color: string | null;
  id: string;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.005) return null;
  const r = Math.max(1.5, s * 0.09);
  const inset = Math.max(0.8, s * 0.06);
  if (!color) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <rect x={x - s * 0.12} y={y - s * 0.12} width={s * 1.24} height={s * 1.24} rx={s * 0.25} fill={color} opacity={0.3 * glow} />
      )}
      <rect x={x + inset} y={y + inset} width={s - 2 * inset} height={s - 2 * inset} rx={r} fill={color} />
      <rect x={x + inset} y={y + inset} width={s - 2 * inset} height={s - 2 * inset} rx={r} fill={`url(#${id}-sheen)`} />
    </g>
  );
}

/** A dark grid with a thin pale outline. `paint(c, r)` returns a color or null. */
export function Grid({
  x,
  y,
  s,
  cols,
  rows,
  paint,
  id,
  outline = BOARD,
  opacity = 1,
  cellOpacity,
  glow,
  lineOpacity = 1,
}: {
  x: number;
  y: number;
  s: number;
  cols: number;
  rows: number;
  paint: (c: number, r: number) => string | null;
  id: string;
  outline?: string;
  opacity?: number;
  cellOpacity?: (c: number, r: number) => number;
  glow?: (c: number, r: number) => number;
  lineOpacity?: number;
}) {
  if (opacity <= 0.005) return null;
  const w = cols * s;
  const h = rows * s;
  let lines = '';
  for (let c = 1; c < cols; c++) lines += `M${x + c * s},${y}v${h}`;
  for (let r = 1; r < rows; r++) lines += `M${x},${y + r * s}h${w}`;
  const cells: ReactNode[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const color = paint(c, r);
      if (!color) continue;
      cells.push(
        <Cell
          key={`${c}-${r}`}
          x={x + c * s}
          y={y + r * s}
          s={s}
          color={color}
          id={id}
          opacity={cellOpacity ? cellOpacity(c, r) : 1}
          glow={glow ? glow(c, r) : 0}
        />,
      );
    }
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} fill={EMPTY} rx={Math.max(2, s * 0.08)} />
      <path d={lines} stroke={BOARD} strokeOpacity={0.09 * lineOpacity} strokeWidth={1} fill="none" />
      {cells}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={Math.max(2, s * 0.08)}
        fill="none"
        stroke={outline}
        strokeOpacity={0.75}
        strokeWidth={Math.max(1, s * 0.035)}
      />
    </g>
  );
}

/** The puzzle: two 3×3 halves with a one-cell gray column between them. */
export function PuzzleBoard({
  x,
  y,
  s,
  pair,
  id,
  opacity = 1,
  cellOpacity,
  glow,
  outline,
}: {
  x: number;
  y: number;
  s: number;
  pair: Pair;
  id: string;
  opacity?: number;
  /** per cell of a half: side 0 = left, 1 = right; k = 0..8 */
  cellOpacity?: (side: number, k: number) => number;
  glow?: (side: number, k: number) => number;
  outline?: string;
}) {
  return (
    <Grid
      x={x}
      y={y}
      s={s}
      cols={7}
      rows={3}
      id={id}
      opacity={opacity}
      outline={outline}
      paint={(c, r) => {
        if (c === 3) return DIVIDER;
        const side = c < 3 ? 0 : 1;
        const k = r * 3 + (side ? c - 4 : c);
        return (side ? pair.b : pair.a)[k] ? `url(#${id}-input)` : null;
      }}
      cellOpacity={(c, r) => {
        if (c === 3 || !cellOpacity) return 1;
        const side = c < 3 ? 0 : 1;
        return cellOpacity(side, r * 3 + (side ? c - 4 : c));
      }}
      glow={
        glow
          ? (c, r) => {
              if (c === 3) return 0;
              const side = c < 3 ? 0 : 1;
              return glow(side, r * 3 + (side ? c - 4 : c));
            }
          : undefined
      }
    />
  );
}

/** Center of a puzzle-board cell: side 0 left half, 1 right half. */
export const boardCell = (x: number, y: number, s: number, side: number, k: number) => ({
  x: x + ((side ? 4 : 0) + (k % 3)) * s + s / 2,
  y: y + Math.floor(k / 3) * s + s / 2,
});

/** A 3×3 answer grid. `lit` brings its colored cells up; `ask` turns it into a bare question-mark slot. */
export function AnswerBoard({
  x,
  y,
  s,
  bits,
  id,
  lit = 1,
  opacity = 1,
  ask = 0,
  glow,
  color = RIGHT,
  wrongAt = -1,
  wrong = 0,
}: {
  x: number;
  y: number;
  s: number;
  bits: Bits;
  id: string;
  lit?: number;
  opacity?: number;
  ask?: number;
  glow?: (k: number) => number;
  color?: string;
  wrongAt?: number;
  wrong?: number;
}) {
  if (opacity <= 0.005) return null;
  const w = s * 3;
  return (
    <g opacity={opacity}>
      <Grid
        x={x}
        y={y}
        s={s}
        cols={3}
        rows={3}
        id={id}
        opacity={1 - ask}
        paint={(c, r) => (r * 3 + c === wrongAt && wrong > 0.5 ? WRONG : bits[r * 3 + c] ? color : null)}
        cellOpacity={() => lit}
        glow={glow ? (c, r) => glow(r * 3 + c) : undefined}
      />
      {ask > 0.01 && (
        <g opacity={ask}>
          <rect
            x={x}
            y={y}
            width={w}
            height={w}
            rx={s * 0.12}
            fill="none"
            stroke={BOARD}
            strokeOpacity={0.8}
            strokeWidth={2.5}
            strokeDasharray="10 9"
          />
          <Label x={x + w / 2} y={y + w / 2 + w * 0.17} size={w * 0.5} color={BOARD} weight={300}>
            ?
          </Label>
        </g>
      )}
    </g>
  );
}

/** A small example: a puzzle board, a little arrow, and its answer. Width = 7s + 1.2s + 3s. */
export function ExamplePair({
  x,
  y,
  s,
  pair,
  id,
  opacity = 1,
  glow = 0,
}: {
  x: number;
  y: number;
  s: number;
  pair: Pair;
  id: string;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.005) return null;
  const ax = x + 7 * s + 1.2 * s;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <rect
          x={x - 6}
          y={y - 6}
          width={11.2 * s + 12}
          height={3 * s + 12}
          rx={6}
          fill="none"
          stroke={INK}
          strokeOpacity={0.6 * glow}
          strokeWidth={2}
        />
      )}
      <PuzzleBoard x={x} y={y} s={s} pair={pair} id={id} outline={EXAMPLE} />
      <path
        d={`M${x + 7 * s + 0.25 * s},${y + 1.5 * s}h${0.7 * s}`}
        stroke={EXAMPLE}
        strokeWidth={1.5}
        markerEnd="none"
      />
      <path
        d={`M${x + 7 * s + 0.75 * s},${y + 1.5 * s - 0.22 * s}l${0.2 * s},${0.22 * s}l${-0.2 * s},${0.22 * s}`}
        stroke={EXAMPLE}
        strokeWidth={1.5}
        fill="none"
      />
      <AnswerBoard x={ax} y={y} s={s} bits={both(pair)} id={id} />
    </g>
  );
}
export const pairWidth = (s: number) => 11.2 * s;

// ── the memory note ─────────────────────────────────────────────────────────────
const SLAB_COLS = 4;
const SLAB_ROWS = 16;
const slabPatterns: number[][] = (() => {
  const rand = mulberry32(2608);
  return Array.from({ length: 6 }, (_, k) =>
    Array.from({ length: SLAB_COLS * SLAB_ROWS }, () => (k === 0 ? 0 : 0.15 + 0.85 * rand() ** 1.6)),
  );
})();
/** the amber of each example's line, so a later line can carry an earlier one's tint */
export const LINE_TINTS = ['#ffd27a', '#ff9f43', '#ffe9b0'];

/**
 * A tall, narrow amber slab: the model's running memory. It never changes height. `written` is how many examples
 * have been read into it (continuous); each one rewrites the dots in place and lays down one glowing line.
 */
export function MemoryNote({
  x,
  y,
  w,
  h,
  id,
  written,
  opacity = 1,
  blend = 0,
  dashed = 0,
  pulse = 0,
  stripes = true,
  sweep = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  id: string;
  /** draw one glowing line per example read */
  stripes?: boolean;
  /** rewrite the dots row by row, top to bottom, with a bright scan line */
  sweep?: boolean;
  written: number;
  opacity?: number;
  /** how far the earlier lines' tint has bled into the later ones */
  blend?: number;
  /** 1 = an empty dashed outline (before it exists) */
  dashed?: number;
  pulse?: number;
}) {
  if (opacity <= 0.005) return null;
  const solid = 1 - dashed;
  const k = clamp(written, 0, 5);
  const k0 = Math.floor(k);
  const u = smooth(k - k0);
  const pA = slabPatterns[k0];
  const pB = slabPatterns[Math.min(5, k0 + 1)];
  const dots: ReactNode[] = [];
  const padX = w * 0.2;
  const padY = h * 0.06;
  const dx = (w - 2 * padX) / (SLAB_COLS - 1);
  const dy = (h - 2 * padY) / (SLAB_ROWS - 1);
  const f = k - k0;
  const rowU = (r: number) => (sweep ? smooth(f * 1.5 - (0.5 * r) / (SLAB_ROWS - 1)) : u);
  if (solid > 0.01)
    for (let r = 0; r < SLAB_ROWS; r++)
      for (let c = 0; c < SLAB_COLS; c++) {
        const i = r * SLAB_COLS + c;
        const v = lerp(pA[i], pB[i], rowU(r));
        dots.push(
          <circle
            key={i}
            cx={x + padX + c * dx}
            cy={y + padY + r * dy}
            r={1.6 + 2.4 * v}
            fill={MEMORY}
            opacity={(0.12 + 0.8 * v) * solid}
          />,
        );
      }
  const lines: ReactNode[] = [];
  for (let i = 0; i < (stripes ? 3 : 0); i++) {
    const a = clamp(written - i);
    if (a <= 0.01) continue;
    const ly = y + h * (0.28 + 0.22 * i);
    const prev = i > 0 ? LINE_TINTS[i - 1] : LINE_TINTS[0];
    const fresh = clamp(1 - (written - i - 1) * 1.2); // bright when just written
    lines.push(
      <g key={i} opacity={a * solid}>
        <defs>
          <linearGradient id={`${id}-line${i}`} x1="0" x2="1">
            <stop offset="0" stopColor={i > 0 ? prev : LINE_TINTS[i]} stopOpacity={i > 0 ? blend : 1} />
            <stop offset={i > 0 ? 0.25 + 0.5 * blend : 0} stopColor={LINE_TINTS[i]} />
            <stop offset="1" stopColor={LINE_TINTS[i]} />
          </linearGradient>
        </defs>
        <rect x={x + 6} y={ly - 7} width={(w - 12) * a} height={14} rx={7} fill={MEMORY} opacity={0.18 + 0.25 * fresh} />
        <rect x={x + 8} y={ly - 2} width={(w - 16) * a} height={4} rx={2} fill={`url(#${id}-line${i})`} />
      </g>,
    );
  }
  return (
    <g opacity={opacity}>
      {solid > 0.01 && (
        <g opacity={solid}>
          <rect x={x - 22} y={y - 22} width={w + 44} height={h + 44} rx={30} fill={MEMORY} opacity={0.05 + 0.08 * pulse} />
          <rect x={x - 9} y={y - 9} width={w + 18} height={h + 18} rx={18} fill={MEMORY} opacity={0.07 + 0.1 * pulse} />
          <rect x={x} y={y} width={w} height={h} rx={12} fill={`url(#${id}-slab)`} />
        </g>
      )}
      {dots}
      {sweep && f > 0.01 && f < 0.99 && (
        <g opacity={bump(f)}>
          <rect x={x + 4} y={y + padY + clamp(f * 1.5 - 0.25, 0, 1) * (h - 2 * padY) - 3} width={w - 8} height={6} rx={3} fill="#ffe6b0" />
          <rect x={x - 6} y={y + padY + clamp(f * 1.5 - 0.25, 0, 1) * (h - 2 * padY) - 12} width={w + 12} height={24} rx={12} fill={MEMORY} opacity={0.3} />
        </g>
      )}
      {lines}
      {solid > 0.01 && (
        <g opacity={solid}>
          <rect x={x} y={y} width={w} height={h} rx={12} fill="none" stroke={MEMORY} strokeWidth={2} strokeOpacity={0.9} />
          <path d={`M${x + 10},${y + 2.5}h${w - 20}`} stroke="#ffe6b0" strokeOpacity={0.55} strokeWidth={1.5} />
        </g>
      )}
      {dashed > 0.01 && (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={12}
          fill="none"
          stroke={MEMORY}
          strokeOpacity={0.75 * dashed}
          strokeWidth={2}
          strokeDasharray="9 8"
        />
      )}
    </g>
  );
}

// ── the thinking bars ───────────────────────────────────────────────────────────
const BAR_N = 48;
const barPatterns: number[][] = (() => {
  const rand = mulberry32(98880);
  return Array.from({ length: 24 }, () => {
    const raw = Array.from({ length: BAR_N }, () => rand());
    // smooth it a little so it reads as one signal rather than noise
    return raw.map((_, i) => {
      const a = raw[(i + BAR_N - 1) % BAR_N];
      const b = raw[i];
      const c = raw[(i + 1) % BAR_N];
      return 0.18 + 0.82 * clamp((a + 2 * b + c) / 4 + (b - 0.5) * 0.5);
    });
  });
})();
/** heights 0..1 for pass p (continuous; whole numbers are the passes) */
export function barHeights(pass: number, n: number, settle = 0): number[] {
  const p = Math.max(0, pass) % 23;
  const k0 = Math.floor(p);
  const u = smooth((p - k0) * 1.6);
  const A = barPatterns[k0];
  const B = barPatterns[k0 + 1];
  return Array.from({ length: n }, (_, i) => {
    const j = Math.floor((i * BAR_N) / n);
    const v = lerp(A[j], B[j], u);
    return lerp(v, 0.45 + 0.12 * Math.sin(i * 0.9), settle);
  });
}

/** A row of upright teal bars standing on `base`, centered on cx. */
export function ThinkingBars({
  cx,
  base,
  width,
  maxH,
  heights,
  id,
  opacity = 1,
  grow = 1,
  color,
}: {
  cx: number;
  base: number;
  width: number;
  maxH: number;
  heights: number[];
  id: string;
  opacity?: number;
  /** 0..1, the bars rise from the base */
  grow?: number;
  color?: string;
}) {
  if (opacity <= 0.005) return null;
  const n = heights.length;
  const pitch = width / n;
  const bw = pitch * 0.7;
  const x0 = cx - width / 2;
  return (
    <g opacity={opacity}>
      <ellipse cx={cx} cy={base + 4} rx={width * 0.55} ry={10} fill={THINK} opacity={0.12} />
      <path d={`M${x0 - 6},${base + 1.5}h${width + 12}`} stroke={THINK} strokeOpacity={0.45} strokeWidth={1.5} />
      {heights.map((v, i) => {
        const g = clamp(grow * 1.5 - (i / n) * 0.5); // rises left to right
        const hh = Math.max(2, v * maxH * g);
        const bx = x0 + i * pitch + (pitch - bw) / 2;
        return (
          <g key={i}>
            <rect x={bx} y={base - hh} width={bw} height={hh} rx={Math.min(6, bw / 3)} fill={color ?? `url(#${id}-bar)`} />
            <rect x={bx + bw * 0.18} y={base - hh + 3} width={bw * 0.22} height={Math.max(0, hh - 8)} rx={bw * 0.11} fill="#e6fffb" opacity={0.18} />
          </g>
        );
      })}
    </g>
  );
}
/** the thinking list: always this many fat bars */
export const LIST_N = 16;

/** Outlines of a few other bar profiles, drawn over the same row: candidates held at once. */
export function BarSilhouettes({
  cx,
  base,
  width,
  maxH,
  profiles,
  opacity = 1,
  colors: tints,
}: {
  cx: number;
  base: number;
  width: number;
  maxH: number;
  profiles: number[][];
  opacity?: number;
  colors: string[];
}) {
  if (opacity <= 0.005) return null;
  return (
    <g opacity={opacity}>
      {profiles.map((hs, j) => {
        const n = hs.length;
        const pitch = width / n;
        const x0 = cx - width / 2;
        let d = `M${x0},${base}`;
        hs.forEach((v, i) => {
          const y = base - v * maxH;
          d += `V${y}H${x0 + (i + 1) * pitch}`;
        });
        d += `V${base}`;
        return (
          <g key={j}>
            <path d={d} fill={tints[j]} fillOpacity={0.07} stroke={tints[j]} strokeOpacity={0.9} strokeWidth={2} strokeLinejoin="round" />
          </g>
        );
      })}
    </g>
  );
}

// ── words ───────────────────────────────────────────────────────────────────────
export const chipWidth = (word: string, size = 22) => word.length * size * 0.56 + size * 0.9;

/** A blank token pill: a word too far back to read, still in the chain. */
export function TokenPill({ x, y, w, opacity = 1 }: { x: number; y: number; w: number; opacity?: number }) {
  if (opacity <= 0.005) return null;
  return <rect x={x} y={y - 11} width={w} height={22} rx={11} fill="#2a2d33" stroke={WORDS} strokeOpacity={0.5} strokeWidth={1} opacity={opacity} />;
}

/** A small gray chat-bubble word. */
export function WordChip({
  x,
  y,
  word,
  size = 22,
  opacity = 1,
}: {
  x: number;
  y: number;
  word: string;
  size?: number;
  opacity?: number;
}) {
  if (opacity <= 0.005) return null;
  const w = chipWidth(word, size);
  const h = size * 1.6;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#2a2d33" stroke={WORDS} strokeOpacity={0.7} strokeWidth={1.2} />
      <text x={x + w / 2} y={y + size * 0.36} fontFamily={FONT} fontSize={size} fontWeight={500} fill="#c7cad1" textAnchor="middle">
        {word}
      </text>
    </g>
  );
}

// ── the padlock ─────────────────────────────────────────────────────────────────
export function Padlock({ x, y, s = 1, color = BOARD, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.005) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d="M-11,-4v-9a11,11 0 0 1 22,0v9" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
      <rect x={-16} y={-5} width={32} height={26} rx={5} fill={color} />
      <circle cx={0} cy={6} r={3.5} fill="#1b2030" />
      <rect x={-1.5} y={6} width={3} height={8} fill="#1b2030" />
    </g>
  );
}

// ── the nested-frame board ──────────────────────────────────────────────────────
/** Grid of 23×23: frame k (1 innermost) is the ring 11 − 2k cells in from the center; the 3×3 middle is inside them all. */
export const NEST_R = 11;
/** cells across the board when it shows `depth` frames (one empty ring outside the outermost frame) */
export const nestSide = (depth: number) => 2 * (2 * Math.max(1, depth) + 1) + 1;

export function NestedBoard({
  cx,
  cy,
  s,
  depth,
  id,
  opacity = 1,
  fill = 1,
  wrongAt = -1,
  wrong = 0,
  highlight,
  flicker = 0,
  outline = BOARD,
  frameColor = CELL,
  redFrame = 0,
  redAmount = 0,
}: {
  cx: number;
  cy: number;
  s: number;
  /** frames shown, continuous: frame k grows in as depth goes from k−1 to k */
  depth: number;
  id: string;
  opacity?: number;
  /** how far the 3×3 answer cells are colored in */
  fill?: number;
  /** which of the 9 middle cells is the wrong one, and how wrong it is (0..1) */
  wrongAt?: number;
  wrong?: number;
  /** extra glow on frame k (1-based) */
  highlight?: (k: number) => number;
  flicker?: number;
  outline?: string;
  frameColor?: string;
  /** frame k (1-based) outlined in red, by redAmount */
  redFrame?: number;
  redAmount?: number;
}) {
  if (opacity <= 0.005) return null;
  // the board's outline grows smoothly with the depth
  const side = lerp(nestSide(Math.floor(depth)), nestSide(Math.ceil(depth)), smooth(depth - Math.floor(depth)));
  const half = (side * s) / 2;
  const frames: ReactNode[] = [];
  const fullFrames = Math.ceil(depth);
  for (let k = 1; k <= fullFrames; k++) {
    const a = clamp(depth - (k - 1));
    if (a <= 0.01) continue;
    const ring = 2 * k; // cells from the center ring outward
    const r = ring * s; // half-size to the frame's center line
    const hl = highlight ? highlight(k) : 0;
    const scale = lerp(0.6, 1, smooth(a));
    frames.push(
      <g key={k} opacity={smooth(a)}>
        {hl > 0.01 && (
          <rect
            x={cx - r * scale}
            y={cy - r * scale}
            width={2 * r * scale}
            height={2 * r * scale}
            fill="none"
            stroke="#a9c4ff"
            strokeOpacity={0.35 * hl}
            strokeWidth={s * 1.9}
            rx={s * 0.4}
          />
        )}
        <rect
          x={cx - r * scale}
          y={cy - r * scale}
          width={2 * r * scale}
          height={2 * r * scale}
          fill="none"
          stroke={hl > 0.01 ? interpolateRgb(frameColor, '#e8f0ff')(clamp(hl) * 0.55) : frameColor}
          strokeWidth={s * 0.86}
          rx={s * 0.15}
        />
        <rect
          x={cx - r * scale - s * 0.43}
          y={cy - r * scale - s * 0.43}
          width={2 * r * scale + s * 0.86}
          height={2 * r * scale + s * 0.86}
          fill="none"
          stroke="#c9dafc"
          strokeOpacity={0.35 + 0.4 * hl}
          strokeWidth={1}
          rx={s * 0.2}
        />
      </g>,
    );
  }
  const inner: ReactNode[] = [];
  for (let k = 0; k < 9; k++) {
    const c = (k % 3) - 1;
    const r = Math.floor(k / 3) - 1;
    const isWrong = k === wrongAt && wrong > 0.01;
    const f = clamp(fill * (1 - flicker * (0.5 + 0.5 * Math.sin(k * 2.3 + flicker * 40))));
    if (f <= 0.01 && !isWrong) continue;
    inner.push(
      <Cell
        key={k}
        x={cx + c * s - s / 2}
        y={cy + r * s - s / 2}
        s={s}
        id={id}
        color={isWrong ? WRONG : RIGHT}
        opacity={isWrong ? Math.max(f, wrong) : f}
        glow={isWrong ? wrong : 0}
      />,
    );
  }
  let grid = '';
  for (let i = 1; i < side; i++) {
    grid += `M${cx - half + i * s},${cy - half}v${2 * half}M${cx - half},${cy - half + i * s}h${2 * half}`;
  }
  return (
    <g opacity={opacity}>
      <rect x={cx - half} y={cy - half} width={2 * half} height={2 * half} fill={EMPTY} rx={s * 0.3} />
      {s >= 8 && <path d={grid} stroke={BOARD} strokeOpacity={0.07} strokeWidth={1} />}
      {frames}
      {redFrame > 0 && redAmount > 0.01 && (
        <g opacity={redAmount}>
          <rect
            x={cx - 2 * redFrame * s}
            y={cy - 2 * redFrame * s}
            width={4 * redFrame * s}
            height={4 * redFrame * s}
            rx={s * 0.15}
            fill="none"
            stroke={WRONG}
            strokeOpacity={0.3}
            strokeWidth={s * 1.8}
          />
          <rect
            x={cx - 2 * redFrame * s}
            y={cy - 2 * redFrame * s}
            width={4 * redFrame * s}
            height={4 * redFrame * s}
            rx={s * 0.15}
            fill="none"
            stroke={WRONG}
            strokeWidth={s * 0.9}
          />
        </g>
      )}
      {inner}
      <rect
        x={cx - half}
        y={cy - half}
        width={2 * half}
        height={2 * half}
        fill="none"
        stroke={outline}
        strokeOpacity={0.8}
        strokeWidth={Math.max(1, s * 0.12)}
        rx={s * 0.3}
      />
    </g>
  );
}
/** half-size in px of the nested board at a depth */
export const nestHalf = (depth: number, s: number) => (nestSide(depth) * s) / 2;

// ── score pips ──────────────────────────────────────────────────────────────────
/** n small squares in rows of `per`; the first `lit` (continuous) light up in `color`. Returns its own height. */
export function Pips({
  cx,
  y,
  n,
  lit,
  per = 12,
  size = 14,
  gap = 5,
  color = RIGHT,
  opacity = 1,
  order,
}: {
  cx: number;
  y: number;
  n: number;
  lit: number;
  per?: number;
  size?: number;
  gap?: number;
  color?: string;
  opacity?: number;
  /** which pips light first (a permutation of 0..n-1); default left to right */
  order?: number[];
}) {
  if (opacity <= 0.005) return null;
  const cols = Math.min(per, n);
  const w = cols * size + (cols - 1) * gap;
  const x0 = cx - w / 2;
  const rank = new Array<number>(n);
  (order ?? Array.from({ length: n }, (_, i) => i)).forEach((p, r) => (rank[p] = r));
  return (
    <g opacity={opacity}>
      {Array.from({ length: n }, (_, i) => {
        const a = clamp(lit - rank[i]);
        const px = x0 + (i % per) * (size + gap);
        const py = y + Math.floor(i / per) * (size + gap);
        return (
          <g key={i}>
            <rect x={px} y={py} width={size} height={size} rx={3} fill="rgba(2,4,10,0.6)" stroke={BOARD} strokeOpacity={0.3} />
            {a > 0.01 && <rect x={px} y={py} width={size} height={size} rx={3} fill={color} opacity={a} />}
          </g>
        );
      })}
    </g>
  );
}

// ── small input → output pairs, for the nesting and sorting examples ───────────
/** A little arrow from (x, y) of length w. */
export function PairArrow({ x, y, w, color = EXAMPLE, opacity = 1 }: { x: number; y: number; w: number; color?: string; opacity?: number }) {
  if (opacity <= 0.005) return null;
  const h = Math.min(6, w * 0.3);
  return (
    <g opacity={opacity}>
      <path d={`M${x},${y}h${w - 2}`} stroke={color} strokeWidth={1.8} />
      <path d={`M${x + w - h - 2},${y - h}l${h},${h}l${-h},${h}`} stroke={color} strokeWidth={1.8} fill="none" />
    </g>
  );
}

/** Width of a nesting example pair: input, arrow, output. */
export const nestPairWidth = (depth: number, s: number, gap = 26) => 2 * nestHalf(depth, s) * 2 + gap;

/** A nesting example: the frames alone → the same frames with the cells inside every frame colored. (x, top) is its top-left. */
export function NestPair({
  x,
  top,
  depth,
  s,
  id,
  opacity = 1,
  glow = 0,
  outline = EXAMPLE,
  gap = 26,
}: {
  x: number;
  top: number;
  depth: number;
  s: number;
  id: string;
  opacity?: number;
  glow?: number;
  outline?: string;
  gap?: number;
}) {
  if (opacity <= 0.005) return null;
  const h = nestHalf(depth, s);
  const w = nestPairWidth(depth, s, gap);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <rect x={x - 6} y={top - 6} width={w + 12} height={2 * h + 12} rx={6} fill="none" stroke={INK} strokeOpacity={0.7 * glow} strokeWidth={2} />
      )}
      <NestedBoard cx={x + h} cy={top + h} s={s} depth={depth} id={id} fill={0} outline={outline} />
      <PairArrow x={x + 2 * h + 6} y={top + h} w={gap - 12} color={outline} />
      <NestedBoard cx={x + 3 * h + gap} cy={top + h} s={s} depth={depth} id={id} fill={1} outline={outline} />
    </g>
  );
}

// ── sorting bars ────────────────────────────────────────────────────────────────
/** heights of the eight bars, by bar id (an example) */
export const SORT_H = [0.55, 0.25, 0.9, 0.4, 0.7, 0.15, 1.0, 0.65];
export const SORT_TINT = ['#5b8def', '#7aa2ff', '#4b7be0', '#8fb3ff', '#6a95f2', '#9dbcff', '#3f6fd6', '#82a8fb'];
/** bar ids from shortest to tallest */
export const SORTED_IDS = [5, 1, 3, 0, 7, 4, 2, 6];

/** A row of colored bars standing on `base`, left edge x, in the given order of ids (null = an empty dotted slot). */
export function BarRow({
  x,
  base,
  pitch,
  h,
  ids,
  opacity = 1,
  slots = 0,
  frame,
}: {
  x: number;
  base: number;
  pitch: number;
  h: number;
  ids: (number | null)[];
  opacity?: number;
  /** draw dotted empty slots for nulls, by this amount */
  slots?: number;
  frame?: string;
}) {
  if (opacity <= 0.005) return null;
  const bw = pitch * 0.72;
  return (
    <g opacity={opacity}>
      {frame && <rect x={x - 4} y={base - h - 4} width={ids.length * pitch + 8} height={h + 8} rx={3} fill="rgba(2,4,10,0.55)" stroke={frame} strokeOpacity={0.8} />}
      {ids.map((id, i) => {
        const bx = x + i * pitch + (pitch - bw) / 2;
        if (id === null)
          return slots > 0.01 ? (
            <rect key={i} x={bx} y={base - h * 0.6} width={bw} height={h * 0.6} rx={Math.min(4, bw / 4)} fill="none" stroke={INK} strokeOpacity={0.7 * slots} strokeWidth={1.6} strokeDasharray="5 5" />
          ) : null;
        const hh = SORT_H[id] * h;
        return <rect key={i} x={bx} y={base - hh} width={bw} height={hh} rx={Math.min(4, bw / 4)} fill={SORT_TINT[id]} />;
      })}
      <path d={`M${x - 3},${base + 1}h${ids.length * pitch + 6}`} stroke={BOARD} strokeOpacity={0.5} strokeWidth={1.2} />
    </g>
  );
}

/** A sorting example: a mixed row → the same bars sorted. Width = 2·n·pitch + gap. */
export function SortPair({
  x,
  base,
  pitch,
  h,
  ids,
  opacity = 1,
  glow = 0,
  gap = 26,
}: {
  x: number;
  base: number;
  pitch: number;
  h: number;
  ids: number[];
  opacity?: number;
  glow?: number;
  gap?: number;
}) {
  if (opacity <= 0.005) return null;
  const n = ids.length;
  const sorted = [...ids].sort((a, b) => SORT_H[a] - SORT_H[b]);
  const w = 2 * n * pitch + gap;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <rect x={x - 8} y={base - h - 8} width={w + 16} height={h + 14} rx={6} fill="none" stroke={INK} strokeOpacity={0.7 * glow} strokeWidth={2} />
      )}
      <BarRow x={x} base={base} pitch={pitch} h={h} ids={ids} frame={EXAMPLE} />
      <PairArrow x={x + n * pitch + 6} y={base - h / 2} w={gap - 12} />
      <BarRow x={x + n * pitch + gap} base={base} pitch={pitch} h={h} ids={sorted} frame={EXAMPLE} />
    </g>
  );
}

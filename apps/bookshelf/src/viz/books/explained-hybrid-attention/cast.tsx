// Hybrid Attention: the recurring cast.
// Attention layer = a blue slab with thickness; its memory is a shelf of key|value tiles that only grows.
// Recurrent layer = an amber slab holding a small fixed grid of glowing cells (its state).
// Needle / query  = gold. Trouble = rose. Right = green. Text near-white.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const BLUE = '#2f6fd6';
export const BLUE_LIT = '#86b6ff';
export const BLUE_DEEP = '#132f63';
export const AMBER = '#e08a2e';
export const AMBER_LIT = '#ffc47e';
export const AMBER_DEEP = '#4a2808';
export const GOLD = '#f2b705';
export const GOLD_LIT = '#ffe27a';
export const TROUBLE = '#fb7185';
export const RIGHT = '#34d399';
export const INK = '#eef2f8';
export const SOFT = '#c6d2e2';
export const DIM = '#8da2be';
export const FAINT = '#34405a';
export const GREY = '#7c8798';
export const NIGHT = '#0b1020';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const hash = (a: number, b = 0, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
type RGB = [number, number, number];
const rgbCache = new Map<string, RGB>();
const hexRGB = (h: string): RGB => {
  let c = rgbCache.get(h);
  if (!c) {
    const p = parseInt(h.slice(1), 16);
    c = [(p >> 16) & 255, (p >> 8) & 255, p & 255];
    rgbCache.set(h, c);
  }
  return c;
};
const hex2 = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
/** mix two hex colours (u = 0 gives a); returns hex so it can be mixed again */
export const mix = (a: string, b: string, u: number) => {
  const x = hexRGB(a);
  const y = hexRGB(b);
  const v = clamp01(u);
  return `#${hex2(lerp(x[0], y[0], v))}${hex2(lerp(x[1], y[1], v))}${hex2(lerp(x[2], y[2], v))}`;
};
/** 0 = amber (recurrent), 1 = blue (attention) */
export const layerColor = (blue: number) => mix(AMBER, BLUE, blue);
export const layerLit = (blue: number) => mix(AMBER_LIT, BLUE_LIT, blue);

// ── text ───────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  size = 28,
  fill = INK,
  anchor = 'middle',
  weight = 600,
  op = 1,
  font = ui,
  halo = true,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  op?: number;
  font?: string;
  halo?: boolean;
  children: ReactNode;
}) {
  if (op <= 0.01) return null;
  if (!halo)
    return (
      <text x={x} y={y} fontSize={size} fontFamily={font} fontWeight={weight} fill={fill} textAnchor={anchor} opacity={op}>
        {children}
      </text>
    );
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fill={fill}
      textAnchor={anchor}
      opacity={op}
      stroke={NIGHT}
      strokeWidth={size > 50 ? 6 : 4}
      strokeOpacity={0.7}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

// ── shared gradients ───────────────────────────────────────────────────────
/** Put once per frame; every Slab / Tile with the same id uses these. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.3} />
        <stop offset="45%" stopColor="#ffffff" stopOpacity={0.04} />
        <stop offset="100%" stopColor="#000000" stopOpacity={0.32} />
      </linearGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.55} />
        <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-gold`}>
        <stop offset="0%" stopColor={GOLD} stopOpacity={0.7} />
        <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-blue`}>
        <stop offset="0%" stopColor={BLUE_LIT} stopOpacity={0.6} />
        <stop offset="100%" stopColor={BLUE} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-amber`}>
        <stop offset="0%" stopColor={AMBER_LIT} stopOpacity={0.6} />
        <stop offset="100%" stopColor={AMBER} stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

// ── a layer: a slab with thickness ─────────────────────────────────────────
export interface SlabProps {
  id: string;
  /** left of the front face */
  x: number;
  /** top of the front face */
  y: number;
  w: number;
  h: number;
  /** depth of the top face, in px up and right */
  d?: number;
  color: string;
  lit?: string;
  glow?: number;
  op?: number;
}

export function Slab({ id, x, y, w, h, d = h * 0.9, color, lit, glow = 0, op = 1 }: SlabProps) {
  if (op <= 0.01) return null;
  const dx = d * 0.55;
  const dy = d * 0.5;
  const top = mix(color, '#ffffff', 0.28);
  const side = mix(color, '#000000', 0.42);
  const rim = lit ?? mix(color, '#ffffff', 0.55);
  return (
    <g opacity={op}>
      {glow > 0.01 && (
        <>
          <rect x={x - 14} y={y - dy - 12} width={w + dx + 28} height={h + dy + 24} rx={14} fill={rim} opacity={0.1 * glow} />
          <rect x={x - 6} y={y - dy - 5} width={w + dx + 12} height={h + dy + 10} rx={8} fill={rim} opacity={0.18 * glow} />
        </>
      )}
      <polygon points={`${x},${y} ${x + w},${y} ${x + w + dx},${y - dy} ${x + dx},${y - dy}`} fill={top} />
      <polygon
        points={`${x + w},${y} ${x + w + dx},${y - dy} ${x + w + dx},${y - dy + h} ${x + w},${y + h}`}
        fill={side}
      />
      <rect x={x} y={y} width={w} height={h} fill={color} />
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-sheen)`} />
      <line x1={x} y1={y} x2={x + w} y2={y} stroke={rim} strokeWidth={1.6} />
      {glow > 0.01 && (
        <line x1={x + dx} y1={y - dy} x2={x + w + dx} y2={y - dy} stroke="#ffffff" strokeOpacity={0.6 * glow} strokeWidth={1.4} />
      )}
    </g>
  );
}

/** A column of slabs, index 0 at the bottom (input at the bottom). */
export function Stack({
  id,
  x,
  yBottom,
  n,
  pitch,
  w,
  h,
  d,
  blueOf,
  glowOf,
  opOf,
  dxOf,
}: {
  id: string;
  x: number;
  /** bottom of the lowest slab's front face */
  yBottom: number;
  n: number;
  pitch: number;
  w: number;
  h: number;
  d?: number;
  /** 0 amber .. 1 blue */
  blueOf: (i: number) => number;
  glowOf?: (i: number) => number;
  opOf?: (i: number) => number;
  dxOf?: (i: number) => number;
}) {
  const out: ReactNode[] = [];
  // draw from the top down so lower slabs' top faces sit over upper ones' bottoms
  for (let i = n - 1; i >= 0; i--) {
    const b = blueOf(i);
    out.push(
      <Slab
        key={i}
        id={id}
        x={x + (dxOf ? dxOf(i) : 0)}
        y={yBottom - h - i * pitch}
        w={w}
        h={h}
        d={d}
        color={layerColor(b)}
        lit={layerLit(b)}
        glow={glowOf ? glowOf(i) : 0}
        op={opOf ? opOf(i) : 1}
      />,
    );
  }
  return <g>{out}</g>;
}

// ── a key|value tile ───────────────────────────────────────────────────────
export function KVTile({
  x,
  y,
  w,
  h,
  keyFill,
  valFill,
  op = 1,
  glow = 0,
  glowColor = GOLD,
  stroke = '#0b1020',
  mark,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  keyFill: string;
  valFill: string;
  op?: number;
  glow?: number;
  glowColor?: string;
  stroke?: string;
  /** 0..1 height of a small bar drawn in the value half (a copied number) */
  mark?: number;
}) {
  if (op <= 0.01) return null;
  const r = Math.min(5, w * 0.16);
  const half = w / 2;
  return (
    <g opacity={op}>
      {glow > 0.01 && (
        <>
          <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={r + 8} fill={glowColor} opacity={0.18 * glow} />
          <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={r + 3} fill={glowColor} opacity={0.35 * glow} />
        </>
      )}
      <rect x={x} y={y} width={half} height={h} rx={r} fill={keyFill} />
      <rect x={x + half - r} y={y} width={r} height={h} fill={keyFill} />
      <rect x={x + half} y={y} width={half} height={h} rx={r} fill={valFill} />
      <rect x={x + half} y={y} width={r} height={h} fill={valFill} />
      <rect x={x} y={y} width={w} height={h * 0.38} rx={r} fill="#ffffff" opacity={0.14} />
      <line x1={x + half} y1={y + 2} x2={x + half} y2={y + h - 2} stroke={stroke} strokeWidth={1.4} />
      {mark !== undefined && (
        <rect
          x={x + half + half * 0.28}
          y={y + h - 3 - Math.max(0, h - 6) * clamp01(mark)}
          width={half * 0.44}
          height={Math.max(0, h - 6) * clamp01(mark)}
          rx={1.5}
          fill="#ffffff"
          opacity={0.85}
        />
      )}
    </g>
  );
}

// ── the recurrent state: a small fixed grid of amber cells ────────────────
export function StateCells({
  x,
  y,
  cols,
  rows,
  cell,
  gap = 6,
  values,
  op = 1,
  outline,
}: {
  x: number;
  y: number;
  cols: number;
  rows: number;
  cell: number;
  gap?: number;
  /** row-major, 0..1 brightness */
  values: number[];
  op?: number;
  /** index of a cell to ring in gold */
  outline?: number;
}) {
  if (op <= 0.01) return null;
  const out: ReactNode[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const v = clamp01(values[i] ?? 0);
      const cx = x + c * (cell + gap);
      const cy = y + r * (cell + gap);
      if (v > 0.25)
        out.push(
          <rect
            key={`g${i}`}
            x={cx - 6}
            y={cy - 6}
            width={cell + 12}
            height={cell + 12}
            rx={cell * 0.24}
            fill={AMBER}
            opacity={0.28 * (v - 0.25)}
          />,
        );
      out.push(
        <rect
          key={`c${i}`}
          x={cx}
          y={cy}
          width={cell}
          height={cell}
          rx={cell * 0.16}
          fill={v < 0.6 ? mix(AMBER_DEEP, AMBER, 0.1 + (0.9 * v) / 0.6) : mix(AMBER, AMBER_LIT, ((v - 0.6) / 0.4) * 0.75)}
          stroke={outline === i ? GOLD_LIT : mix(AMBER_DEEP, AMBER, 0.6)}
          strokeWidth={outline === i ? 3 : 1.2}
        />,
      );
      out.push(
        <rect key={`s${i}`} x={cx + 2} y={cy + 2} width={cell - 4} height={cell * 0.32} rx={cell * 0.12} fill="#ffffff" opacity={0.08 + 0.12 * v} />,
      );
    }
  return <g opacity={op}>{out}</g>;
}

// ── the query: a gold key pointing left ────────────────────────────────────
export function QueryKey({ x, y, s = 1, op = 1, glow = 1 }: { x: number; y: number; s?: number; op?: number; glow?: number }) {
  if (op <= 0.01) return null;
  // tip at (x, y), bow to the right
  return (
    <g opacity={op} transform={`translate(${x},${y}) scale(${s})`}>
      {glow > 0.01 && <circle cx={52} cy={0} r={46} fill={GOLD} opacity={0.16 * glow} />}
      <path
        d="M0,-5 L52,-5 L52,5 L22,5 L22,14 L15,14 L15,5 L9,5 L9,11 L3,11 L3,5 L0,5 Z"
        fill={GOLD}
        stroke={GOLD_LIT}
        strokeWidth={1}
      />
      <circle cx={68} cy={0} r={18} fill="none" stroke={GOLD} strokeWidth={9} />
      <circle cx={68} cy={0} r={18} fill="none" stroke={GOLD_LIT} strokeWidth={2} opacity={0.7} />
    </g>
  );
}

/** A little chip: the accelerator. */
export function Chip({ cx, cy, s = 60, op = 1, glow = 0 }: { cx: number; cy: number; s?: number; op?: number; glow?: number }) {
  if (op <= 0.01) return null;
  const pins: ReactNode[] = [];
  const n = 5;
  for (let i = 0; i < n; i++) {
    const u = -s / 2 + (s / (n + 1)) * (i + 1);
    pins.push(<line key={`t${i}`} x1={cx + u} y1={cy - s / 2} x2={cx + u} y2={cy - s / 2 - s * 0.16} stroke={SOFT} strokeWidth={s * 0.045} />);
    pins.push(<line key={`b${i}`} x1={cx + u} y1={cy + s / 2} x2={cx + u} y2={cy + s / 2 + s * 0.16} stroke={SOFT} strokeWidth={s * 0.045} />);
    pins.push(<line key={`l${i}`} x1={cx - s / 2} y1={cy + u} x2={cx - s / 2 - s * 0.16} y2={cy + u} stroke={SOFT} strokeWidth={s * 0.045} />);
    pins.push(<line key={`r${i}`} x1={cx + s / 2} y1={cy + u} x2={cx + s / 2 + s * 0.16} y2={cy + u} stroke={SOFT} strokeWidth={s * 0.045} />);
  }
  return (
    <g opacity={op}>
      {glow > 0.01 && <circle cx={cx} cy={cy} r={s * 1.1} fill={BLUE_LIT} opacity={0.18 * glow} />}
      {pins}
      <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} rx={s * 0.1} fill="#1b2336" stroke={SOFT} strokeWidth={2} />
      <rect x={cx - s * 0.28} y={cy - s * 0.28} width={s * 0.56} height={s * 0.56} rx={s * 0.06} fill="#2b3754" stroke={DIM} strokeWidth={1.5} />
    </g>
  );
}

/** A soft dark vignette so the middle of the stage reads as lit. */
export function Vignette({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-vig`} cx="50%" cy="42%" r="70%">
          <stop offset="0%" stopColor="#6a3f9e" stopOpacity={0.09} />
          <stop offset="60%" stopColor="#6a3f9e" stopOpacity={0.02} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${id}-vig)`} />
    </>
  );
}

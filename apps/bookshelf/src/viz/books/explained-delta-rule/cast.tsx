// The Delta Rule: the recurring cast.
// The grid  = the memory, a 16 × 16 slab of cells. Zero is dark grey, positive warm orange, negative cool blue.
//             Every write it has taken shows as one more thin sheet under it.
// Key       = teal signed bar of 16 segments along the grid's left edge.
// Value     = amber signed bar of 16 segments along the grid's top edge.
// Recall    = white number on a purple (#6a3f9e) chip with its name above.
// Trouble   = rose. Right / better = green.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const INK = colors.TEXT;
export const SOFT = '#cdd6e4';
export const DIM = '#9aabc4';
export const ZERO = '#2a2f3b';
export const POS = '#f97316';
export const POS_LIT = '#ffd2a8';
export const NEG = '#4f9cf9';
export const NEG_LIT = '#c6defd';
export const KEY = '#2dd4bf';
export const VAL = '#fbbf24';
export const PURPLE = '#6a3f9e';
export const PURPLE_LIT = '#b48ae8';
export const TROUBLE = '#fb7185';
export const RIGHT = '#34d399';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all driven from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 over u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
/** deterministic hash in 0..1 */
export const hash = (a: number, b = 0, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
type RGB = [number, number, number];
const rgbCache = new Map<string, RGB>();
const hexRGB = (h: string): RGB => {
  let c = rgbCache.get(h);
  if (!c) {
    const m = /rgb\((\d+),(\d+),(\d+)\)/.exec(h);
    if (m) c = [Number(m[1]), Number(m[2]), Number(m[3])];
    else {
      const p = parseInt(h.slice(1), 16);
      c = [(p >> 16) & 255, (p >> 8) & 255, p & 255];
    }
    rgbCache.set(h, c);
  }
  return c;
};
/** mix two hex colours, u = 0 gives a */
export const mix = (a: string, b: string, u: number) => {
  const x = hexRGB(a);
  const y = hexRGB(b);
  const v = clamp01(u);
  return `rgb(${Math.round(lerp(x[0], y[0], v))},${Math.round(lerp(x[1], y[1], v))},${Math.round(lerp(x[2], y[2], v))})`;
};

// ── vectors and matrices ───────────────────────────────────────────────────
export type Vec = number[];
export type Mat = number[][];
export const zeros = (r: number, c = r): Mat => Array.from({ length: r }, () => Array.from({ length: c }, () => 0));
export const lerpMat = (a: Mat, b: Mat, u: number): Mat => a.map((r, i) => r.map((x, j) => lerp(x, b[i][j], u)));
export const outer = (k: Vec, v: Vec): Mat => k.map((ki) => v.map((vj) => ki * vj));
export const addMat = (a: Mat, b: Mat, s = 1): Mat => a.map((r, i) => r.map((x, j) => x + s * b[i][j]));
/** read = Sᵀ k */
export const readOut = (S: Mat, k: Vec): Vec => S[0].map((_, j) => k.reduce((a, ki, i) => a + ki * S[i][j], 0));
export const dot = (x: Vec, y: Vec) => x.reduce((a, xi, i) => a + xi * y[i], 0);
export const cosine = (x: Vec, y: Vec) => {
  const n = Math.hypot(...x) * Math.hypot(...y);
  return n < 1e-12 ? 0 : dot(x, y) / n;
};
export const unitVec = (rand: () => number, d: number): Vec => {
  const v = Array.from({ length: d }, () => rand() * 2 - 1);
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
};
/** a snapshot list, read at a fractional position (between write i and i + 1) */
export const stateAt = (states: Mat[], u: number): Mat => {
  const n = states.length - 1;
  const f = Math.max(0, Math.min(n, u));
  const i = Math.floor(f);
  if (i >= n) return states[n];
  return lerpMat(states[i], states[i + 1], f - i);
};

// ── text ───────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  size = 28,
  color = INK,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  family = ui,
  children,
  spacing,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  family?: string;
  spacing?: number;
  children: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      fontWeight={weight}
      textAnchor={anchor}
      fontFamily={family}
      opacity={opacity}
      letterSpacing={spacing}
    >
      {children}
    </text>
  );
}

// ── the grid ───────────────────────────────────────────────────────────────
export const cellColor = (v: number, heat: number) => {
  const a = Math.pow(clamp01(Math.abs(v) / heat), 0.75);
  return mix(ZERO, v >= 0 ? POS : NEG, a);
};

export interface GridProps {
  /** unique prefix for gradient ids */
  id: string;
  /** top-left of the cells */
  x: number;
  y: number;
  values: Mat;
  /** the value drawn at full colour */
  heat: number;
  pitch?: number;
  opacity?: number;
  /** slow phase, radians, for the shimmer */
  life?: number;
  /** 0..1 flash of the rim */
  pulse?: number;
  /** sheets under the slab: one per write taken */
  sheets?: number;
  /** sideways lean of the sheet stack, px per sheet */
  lean?: number;
  /** colour of the sheet edges */
  sheetTint?: string;
  /** 0..1 brightness boost per cell (same shape as values) */
  glow?: Mat;
  /** per-row multiplier of the cell colour */
  rowGain?: Vec;
  /** a soft band of light moving across: 0..1 position, undefined = none */
  sweep?: number;
  /** cells drawn so far, in raster order 0..1 (for the first appearance) */
  build?: number;
  children?: ReactNode;
}

export function MemoryGrid({
  id,
  x,
  y,
  values,
  heat,
  pitch = 24,
  opacity = 1,
  life = 0,
  pulse = 0,
  sheets = 0,
  lean = 0,
  sheetTint = '#4a5368',
  glow,
  rowGain,
  sweep,
  build = 1,
  children,
}: GridProps) {
  if (opacity <= 0.01) return null;
  const n = values.length;
  const m = values[0].length;
  const W = m * pitch;
  const H = n * pitch;
  const pad = Math.max(6, pitch * 0.32);
  const cell = pitch * 0.82;
  const off = (pitch - cell) / 2;
  const r = cell * 0.2;
  const stack: ReactNode[] = [];
  const shown = Math.max(0, sheets);
  const whole = Math.ceil(shown);
  for (let s = whole; s >= 1; s--) {
    const u = clamp01(shown - (s - 1));
    const d = s * 3.2;
    stack.push(
      <rect
        key={`s${s}`}
        x={x - pad + d + lean * s}
        y={y - pad + d}
        width={W + pad * 2}
        height={H + pad * 2}
        rx={pad * 0.9}
        fill="#11141b"
        stroke={sheetTint}
        strokeOpacity={0.85 * u}
        strokeWidth={1.4}
        opacity={u}
      />,
    );
  }
  const cells: ReactNode[] = [];
  const total = n * m;
  for (let i = 0; i < n; i++) {
    const g = rowGain ? rowGain[i] : 1;
    for (let j = 0; j < m; j++) {
      const idx = i * m + j;
      const b = build >= 1 ? 1 : clamp01((build * (total + 40) - idx) / 40);
      if (b <= 0) continue;
      const v = values[i][j] * g;
      const shimmer = 0.07 * Math.sin(life + hash(i, j) * 6.283);
      let fill = cellColor(v * (1 + shimmer), heat);
      let lit = glow ? glow[i][j] : 0;
      if (sweep !== undefined) {
        const dpos = (j + i * 0.6) / (m + n * 0.6) - sweep;
        lit = Math.max(lit, 0.55 * Math.exp(-(dpos * dpos) / 0.004));
      }
      if (lit > 0.01) fill = mix(fill, '#ffffff', lit * 0.55);
      cells.push(
        <rect
          key={idx}
          x={x + j * pitch + off}
          y={y + i * pitch + off}
          width={cell}
          height={cell}
          rx={r}
          fill={fill}
          opacity={b}
        />,
      );
    }
  }
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1d2230" />
          <stop offset="100%" stopColor="#0c0f15" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c9b8ec" stopOpacity={0.9} />
          <stop offset="45%" stopColor="#6a5a8e" stopOpacity={0.7} />
          <stop offset="100%" stopColor="#2c2f3d" stopOpacity={0.9} />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.08} />
          <stop offset="40%" stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0%" stopColor={PURPLE} stopOpacity={0.32} />
          <stop offset="100%" stopColor={PURPLE} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={x + W / 2} cy={y + H / 2} rx={W * 0.85} ry={H * 0.85} fill={`url(#${id}-halo)`} />
      {stack}
      <rect
        x={x - pad}
        y={y - pad}
        width={W + pad * 2}
        height={H + pad * 2}
        rx={pad * 0.9}
        fill={`url(#${id}-face)`}
        stroke={`url(#${id}-rim)`}
        strokeWidth={2}
      />
      {pulse > 0.01 && (
        <rect
          x={x - pad - 3}
          y={y - pad - 3}
          width={W + pad * 2 + 6}
          height={H + pad * 2 + 6}
          rx={pad}
          fill="none"
          stroke={PURPLE_LIT}
          strokeWidth={3}
          opacity={pulse}
        />
      )}
      {cells}
      <rect x={x - pad} y={y - pad} width={W + pad * 2} height={H + pad * 2} rx={pad * 0.9} fill={`url(#${id}-sheen)`} />
      {children}
    </g>
  );
}


// ── key and value bars ─────────────────────────────────────────────────────
/**
 * A signed bar of segments: one per channel, its length is the component.
 * side 'left' runs down the left edge of a grid (x is the grid's left edge, bars grow leftward from a baseline);
 * side 'top' runs along the top edge (y is the grid's top edge, bars grow upward).
 */
export function VecBar({
  x,
  y,
  values,
  pitch = 24,
  side,
  color,
  scale = 70,
  gap = 14,
  depth = 40,
  opacity = 1,
  reveal = 1,
  ghost = false,
}: {
  x: number;
  y: number;
  values: Vec;
  pitch?: number;
  side: 'left' | 'top';
  color: string;
  /** px per unit of component */
  scale?: number;
  /** distance from the grid edge to the strip */
  gap?: number;
  /** strip depth (baseline sits in its middle) */
  depth?: number;
  opacity?: number;
  reveal?: number;
  /** outline only, for a stored value laid under a read */
  ghost?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const n = values.length;
  const w = pitch * 0.62;
  const items: ReactNode[] = [];
  const half = depth / 2;
  for (let i = 0; i < n; i++) {
    const u = stag(reveal, i, n, 4);
    if (u <= 0) continue;
    const L = Math.max(-half, Math.min(half, values[i] * scale)) * u;
    const c = pitch * (i + 0.5);
    if (side === 'left') {
      const base = x - gap - half;
      const x0 = L >= 0 ? base - L : base;
      items.push(
        <rect
          key={i}
          x={x0}
          y={y + c - w / 2}
          width={Math.max(1.5, Math.abs(L))}
          height={w}
          rx={2}
          fill={ghost ? 'none' : color}
          stroke={ghost ? color : 'none'}
          strokeWidth={ghost ? 1.6 : 0}
          opacity={ghost ? 0.9 : L >= 0 ? 1 : 0.7}
        />,
      );
    } else {
      const base = y - gap - half;
      const y0 = L >= 0 ? base - L : base;
      items.push(
        <rect
          key={i}
          x={x + c - w / 2}
          y={y0}
          width={w}
          height={Math.max(1.5, Math.abs(L))}
          rx={2}
          fill={ghost ? 'none' : color}
          stroke={ghost ? color : 'none'}
          strokeWidth={ghost ? 1.6 : 0}
          opacity={ghost ? 0.9 : L >= 0 ? 1 : 0.7}
        />,
      );
    }
  }
  const len = pitch * n * clamp01(reveal * 1.4);
  const line =
    side === 'left' ? (
      <line x1={x - gap - half} y1={y} x2={x - gap - half} y2={y + len} stroke={color} strokeOpacity={0.45} strokeWidth={1.2} />
    ) : (
      <line x1={x} y1={y - gap - half} x2={x + len} y2={y - gap - half} stroke={color} strokeOpacity={0.45} strokeWidth={1.2} />
    );
  return (
    <g opacity={opacity}>
      {line}
      {items}
    </g>
  );
}

// ── the recall readout ─────────────────────────────────────────────────────
export function RecallChip({
  id,
  x,
  y,
  label,
  value,
  w = 260,
  h = 128,
  size = 84,
  opacity = 1,
  valueColor = '#ffffff',
  fill = PURPLE,
  note,
  scale = 1,
}: {
  id: string;
  /** centre of the chip */
  x: number;
  y: number;
  label: string;
  value: string;
  w?: number;
  h?: number;
  size?: number;
  opacity?: number;
  valueColor?: string;
  fill?: string;
  /** a short line under the chip */
  note?: string;
  scale?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={`${id}-chip`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mix(fill, '#ffffff', 0.14)} />
          <stop offset="100%" stopColor={mix(fill, '#000000', 0.25)} />
        </linearGradient>
      </defs>
      <Txt x={0} y={-h / 2 - 16} size={26} color={SOFT} weight={600}>
        {label}
      </Txt>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={22} fill={`url(#${id}-chip)`} stroke={PURPLE_LIT} strokeOpacity={0.55} strokeWidth={1.5} />
      <rect x={-w / 2 + 6} y={-h / 2 + 5} width={w - 12} height={h * 0.32} rx={16} fill="#ffffff" opacity={0.07} />
      <text x={0} y={size * 0.35} fontSize={size} fill={valueColor} fontWeight={700} textAnchor="middle" fontFamily={ui}>
        {value}
      </text>
      {note && (
        <Txt x={0} y={h / 2 + 34} size={22} color={DIM} weight={500}>
          {note}
        </Txt>
      )}
    </g>
  );
}

/** a rounded tag with text, sized from the text length */
export function Tag({
  x,
  y,
  text,
  size = 26,
  color = INK,
  fill = '#1a1f2b',
  stroke = '#3b4357',
  opacity = 1,
  scale = 1,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  fill?: string;
  stroke?: string;
  opacity?: number;
  scale?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.56 + size * 1.2;
  const h = size * 1.7;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={stroke} strokeWidth={1.5} />
      <text x={0} y={size * 0.36} fontSize={size} fill={color} fontWeight={600} textAnchor="middle" fontFamily={ui}>
        {text}
      </text>
    </g>
  );
}

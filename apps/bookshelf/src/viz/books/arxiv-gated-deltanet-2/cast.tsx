// Erase, Then Write: the recurring cast.
// The state   = a square slab of glowing cells in a blue frame (always 352 px wide). Rows are key channels,
//               columns are value channels. Empty cells are navy, positive values glow blue, negative gold.
// Memory A    = teal. Memory B = orange. Where they overlap, striped teal and orange.
// Erase gate  = red strip of cells along the rows (left of the state).
// Write gate  = green strip of cells along the columns (above the state).
// Decay       = purple strip of cells along the rows (right of the state).
// Trouble     = rose. Right / better = green.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const INK = colors.TEXT;
export const SOFT = '#c3cfdf';
export const DIM = '#8da2be';
export const FAINT = '#3a4660';
export const FRAME = '#1f6fb2';
export const RIM = '#6cb4f5';
export const NAVY = '#0f1a2e';
export const POS = '#4ea3ff';
export const POS_LIT = '#c4e2ff';
export const NEG = '#f2b134';
export const NEG_LIT = '#ffe6a8';
export const MEM_A = '#1aa6a6';
export const MEM_A_LIT = '#4fdbd4';
export const MEM_B = '#e8871e';
export const MEM_B_LIT = '#ffb45e';
export const ERASE = '#c0392b';
export const ERASE_LIT = '#ff7a69';
export const WRITE = '#2e9e5b';
export const WRITE_LIT = '#62d993';
export const DECAY = '#7a4fb5';
export const DECAY_LIT = '#bb9af2';
export const TROUBLE = '#fb7185';
/** amber: caveats and costs */
export const WARM_TAG = '#fbbf24';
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
    const p = parseInt(h.slice(1), 16);
    c = [(p >> 16) & 255, (p >> 8) & 255, p & 255];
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
export type Mat = number[][];
export const zeros = (n: number): Mat => Array.from({ length: n }, () => Array.from({ length: n }, () => 0));
export const lerpMat = (a: Mat, b: Mat, u: number): Mat => a.map((r, i) => r.map((x, j) => lerp(x, b[i][j], u)));
export const outer = (k: number[], v: number[]): Mat => k.map((ki) => v.map((vj) => ki * vj));
export const readOut = (S: Mat, k: number[]): number[] =>
  S[0].map((_, j) => k.reduce((a, ki, i) => a + ki * S[i][j], 0));
export const cosine = (x: number[], y: number[]) => {
  const nx = Math.hypot(...x);
  const ny = Math.hypot(...y);
  if (nx < 1e-9 || ny < 1e-9) return 0;
  return x.reduce((a, xi, i) => a + xi * y[i], 0) / (nx * ny);
};

// ── the state ──────────────────────────────────────────────────────────────
export const GRID_SIZE = 352;

export interface GridProps {
  /** unique prefix for gradient ids, e.g. 'gdn2-1' */
  id: string;
  /** top-left of the cells */
  x: number;
  y: number;
  values: Mat;
  /** the value that glows at full strength */
  heat: number;
  size?: number;
  opacity?: number;
  /** slow phase for the shimmer, in radians */
  life?: number;
  /** 0..1, a flash of the frame */
  pulse?: number;
  /** frame colour */
  tint?: string;
  /** per-row brightness multiplier */
  rowGain?: number[];
  /** how strongly cells are drawn at all (0 = only the slab) */
  cellsIn?: number;
  /** below 1 lifts faint values so a single write is visible */
  gamma?: number;
  /** 0..1 position of a slow band of light crossing the slab (wraps) */
  sweep?: number;
  children?: ReactNode;
}

export function StateGrid({
  id,
  x,
  y,
  values,
  heat,
  size = GRID_SIZE,
  opacity = 1,
  life = 0,
  pulse = 0,
  tint = FRAME,
  rowGain,
  cellsIn = 1,
  gamma = 1,
  sweep,
  children,
}: GridProps) {
  if (opacity <= 0.001) return null;
  const n = values.length;
  const pitch = size / n;
  const cell = pitch * 0.84;
  const off = (pitch - cell) / 2;
  const pad = Math.max(10, pitch * 0.32);
  const glows: ReactNode[] = [];
  const cells: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const g = rowGain ? rowGain[i] : 1;
    for (let j = 0; j < n; j++) {
      const v = values[i][j];
      const shimmer = 1 + 0.06 * Math.sin(life + hash(i, j) * 6.28);
      const a = clamp01(Math.pow(clamp01(Math.abs(v) / heat), gamma) * g * cellsIn) * shimmer;
      const positive = v >= 0;
      const cx = x + j * pitch + off;
      const cy = y + i * pitch + off;
      cells.push(
        <rect
          key={`c${i}-${j}`}
          x={cx}
          y={cy}
          width={cell}
          height={cell}
          rx={cell * 0.18}
          fill={a < 0.02 ? NAVY : mix(NAVY, positive ? POS : NEG, Math.min(1, a * 1.15))}
          stroke={a > 0.55 ? (positive ? POS_LIT : NEG_LIT) : '#1c2a45'}
          strokeOpacity={a > 0.55 ? (a - 0.55) * 1.6 : 0.9 * cellsIn + 0.1}
          strokeWidth={1.2}
        />,
      );
      if (a > 0.18)
        glows.push(
          <circle
            key={`g${i}-${j}`}
            cx={cx + cell / 2}
            cy={cy + cell / 2}
            r={pitch * 0.9}
            fill={`url(#${id}-${positive ? 'gp' : 'gn'})`}
            opacity={Math.min(0.85, (a - 0.18) * 1.1)}
          />,
        );
    }
  }
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-gp`}>
          <stop offset="0%" stopColor={POS} stopOpacity={0.55} />
          <stop offset="100%" stopColor={POS} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-gn`}>
          <stop offset="0%" stopColor={NEG} stopOpacity={0.55} />
          <stop offset="100%" stopColor={NEG} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#13213b" />
          <stop offset="100%" stopColor="#070d1a" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={tint === FRAME ? RIM : tint} />
          <stop offset="55%" stopColor={tint} />
          <stop offset="100%" stopColor={tint} stopOpacity={0.5} />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.07} />
          <stop offset="45%" stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
      </defs>
      {/* thickness: the slab's lower edge and its shadow */}
      <rect x={x - pad + 10} y={y - pad + 16} width={size + pad * 2} height={size + pad * 2} rx={18} fill="#02050c" opacity={0.55} />
      <rect x={x - pad} y={y - pad + 7} width={size + pad * 2} height={size + pad * 2} rx={16} fill="#0a1a33" />
      <rect
        x={x - pad}
        y={y - pad}
        width={size + pad * 2}
        height={size + pad * 2}
        rx={16}
        fill={`url(#${id}-body)`}
        stroke={`url(#${id}-rim)`}
        strokeWidth={2.2 + pulse * 4}
      />
      {pulse > 0.01 && (
        <rect
          x={x - pad - 6 * pulse}
          y={y - pad - 6 * pulse}
          width={size + pad * 2 + 12 * pulse}
          height={size + pad * 2 + 12 * pulse}
          rx={20}
          fill="none"
          stroke={tint === FRAME ? RIM : tint}
          strokeOpacity={0.6 * pulse}
          strokeWidth={2}
        />
      )}
      {glows}
      {cells}
      <rect x={x - pad} y={y - pad} width={size + pad * 2} height={size + pad * 2} rx={16} fill={`url(#${id}-sheen)`} pointerEvents="none" />
      {sweep !== undefined && (
        <>
          <defs>
            <linearGradient
              id={`${id}-sw`}
              gradientUnits="userSpaceOnUse"
              x1={x - size + (sweep % 1) * size * 3}
              y1={y}
              x2={x - size + (sweep % 1) * size * 3 + size * 0.7}
              y2={y + size * 0.7}
            >
              <stop offset="0%" stopColor="#ffffff" stopOpacity={0} />
              <stop offset="50%" stopColor="#ffffff" stopOpacity={0.07} />
              <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <rect x={x - pad} y={y - pad} width={size + pad * 2} height={size + pad * 2} rx={16} fill={`url(#${id}-sw)`} pointerEvents="none" />
        </>
      )}
      {children}
    </g>
  );
}

// ── gate strips ────────────────────────────────────────────────────────────
export interface StripProps {
  x: number;
  y: number;
  values: number[];
  color: string;
  lit: string;
  /** 'v' runs down the rows, 'h' runs along the columns */
  dir: 'v' | 'h';
  pitch?: number;
  cell?: number;
  opacity?: number;
  /** per-cell 0..1 extra glow */
  glow?: number[];
  /** how many cells have arrived (0..n), for unrolling */
  shown?: number;
  nums?: boolean;
  /** largest value the colour scale means (1 by default) */
  max?: number;
}

export function Strip({ x, y, values, color, lit, dir, pitch = 44, cell = 36, opacity = 1, glow, shown, nums, max = 1 }: StripProps) {
  if (opacity <= 0.001) return null;
  const n = values.length;
  const out: ReactNode[] = [];
  const off = (pitch - cell) / 2;
  for (let i = 0; i < n; i++) {
    const u = shown === undefined ? 1 : clamp01(shown - i);
    if (u <= 0) continue;
    const v = clamp01(values[i] / max);
    const gx = dir === 'v' ? x : x + i * pitch + off;
    const gy = dir === 'v' ? y + i * pitch + off : y;
    const g = glow ? glow[i] : 0;
    const s = cell * (0.6 + 0.4 * u);
    const dx = (cell - s) / 2;
    if (g > 0.02)
      out.push(
        <rect key={`h${i}`} x={gx - 6} y={gy - 6} width={cell + 12} height={cell + 12} rx={10} fill={lit} opacity={0.35 * g} />,
      );
    out.push(
      <rect
        key={`s${i}`}
        x={gx + dx}
        y={gy + dx}
        width={s}
        height={s}
        rx={7}
        fill={mix('#141a26', color, 0.12 + 0.88 * v)}
        stroke={v > 0.7 || g > 0.3 ? lit : color}
        strokeWidth={1.6}
        opacity={u}
      />,
    );
    if (nums && u > 0.6)
      out.push(
        <text
          key={`n${i}`}
          x={gx + cell / 2}
          y={gy + cell / 2 + 7}
          textAnchor="middle"
          fontFamily={ui}
          fontSize={20}
          fontWeight={600}
          fill="#ffffff"
          opacity={(u - 0.6) * 2.5}
        >
          {fmtGate(values[i])}
        </text>,
      );
  }
  return <g opacity={opacity}>{out}</g>;
}

export const fmtGate = (v: number) => (Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(1).replace(/^0/, ''));

// ── a dial ─────────────────────────────────────────────────────────────────
export interface DialProps {
  cx: number;
  cy: number;
  r: number;
  /** 0..1 around a 270° sweep */
  value: number;
  color: string;
  lit: string;
  opacity?: number;
  id: string;
  /** draw only half: 'left' or 'right' */
  half?: 'left' | 'right';
}

const polar = (cx: number, cy: number, r: number, a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

export function Dial({ cx, cy, r, value, color, lit, opacity = 1, id }: DialProps) {
  if (opacity <= 0.001) return null;
  const a0 = Math.PI * 0.75;
  const sweep = Math.PI * 1.5;
  const a = a0 + sweep * clamp01(value);
  const [sx, sy] = polar(cx, cy, r * 0.82, a0);
  const [ex, ey] = polar(cx, cy, r * 0.82, a0 + sweep);
  const [vx, vy] = polar(cx, cy, r * 0.82, a);
  const [nx, ny] = polar(cx, cy, r * 0.62, a);
  const large = sweep * clamp01(value) > Math.PI ? 1 : 0;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-knob`} cx="35%" cy="30%">
          <stop offset="0%" stopColor="#3a4a66" />
          <stop offset="100%" stopColor="#0c1424" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r * 1.25} fill={color} opacity={0.1} />
      <path d={`M${sx},${sy} A${r * 0.82},${r * 0.82} 0 1 1 ${ex},${ey}`} fill="none" stroke="#25324a" strokeWidth={r * 0.14} strokeLinecap="round" />
      {value > 0.005 && (
        <path d={`M${sx},${sy} A${r * 0.82},${r * 0.82} 0 ${large} 1 ${vx},${vy}`} fill="none" stroke={lit} strokeWidth={r * 0.14} strokeLinecap="round" />
      )}
      <circle cx={cx} cy={cy} r={r * 0.6} fill={`url(#${id}-knob)`} stroke={color} strokeWidth={2} />
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={lit} strokeWidth={r * 0.09} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={r * 0.1} fill={lit} />
    </g>
  );
}

// ── text ───────────────────────────────────────────────────────────────────
export interface LabelProps {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  italic?: boolean;
  family?: string;
}

export function Label({ x, y, children, size = 26, color = INK, anchor = 'start', weight = 500, opacity = 1, italic, family = ui }: LabelProps) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={family}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      fontStyle={italic ? 'italic' : undefined}
    >
      {typeof children === 'string' && children.includes('\n')
        ? children.split('\n').map((line, i) => (
            <tspan key={i} x={x} dy={i === 0 ? 0 : size * 1.18}>
              {line}
            </tspan>
          ))
        : children}
    </text>
  );
}

/** the small honest tag for made-up or computed example values */
export function ExampleTag({ x, y, text, opacity = 1, anchor = 'end' }: { x: number; y: number; text: string; opacity?: number; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <Label x={x} y={y} size={21} color={DIM} anchor={anchor} italic opacity={opacity}>
      {text}
    </Label>
  );
}

/** a bracket along a vertical span, opening to the right (side 1) or left (side -1) */
export function VBracket({ x, y0, y1, color, side = 1, opacity = 1, w = 2.5 }: { x: number; y0: number; y1: number; color: string; side?: 1 | -1; opacity?: number; w?: number }) {
  if (opacity <= 0.001) return null;
  const t = 9 * side;
  return (
    <path
      d={`M${x + t},${y0} L${x},${y0} L${x},${y1} L${x + t},${y1}`}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

// ── the control panel: the state with erase (left), write (top) and decay (right) ──
/** the toy gates from chapter 3, reused wherever the panel appears */
export const ERASE_GATE = [1, 1, 1, 1, 0.4, 0.4, 0.4, 0.4];
export const WRITE_GATE = [1, 0.2, 0.2, 0.2, 0.5, 0.2, 1, 0.2];
/** chapter 4's example decay rates per step, slowest to fastest */
export const ALPHAS = [0.998, 0.996, 0.992, 0.983, 0.966, 0.936, 0.891, 0.836];
/** how bright a decay cell is drawn: what the channel keeps after 60 steps */
export const DECAY_SHADE = ALPHAS.map((a) => Math.pow(a, 60));
/** the stored pattern of chapters 4 and 5: two bright rows (2 and 6) over faint noise */
export const PATTERN: Mat = Array.from({ length: 8 }, (_, i) =>
  Array.from({ length: 8 }, (_, j) => {
    if (i === 2 || i === 6) return (j % 3 === 1 ? -1 : 1) * (0.85 + 0.1 * hash(i, j, 5));
    return (hash(i, j, 7) > 0.5 ? 1 : -1) * (0.12 + 0.22 * hash(i, j, 8));
  }),
);

export interface PanelProps {
  id: string;
  cx: number;
  cy: number;
  scale?: number;
  values: Mat;
  life?: number;
  opacity?: number;
  eShown?: number;
  wShown?: number;
  dShown?: number;
  eVals?: number[];
  wVals?: number[];
  dVals?: number[];
  eGlow?: number[];
  wGlow?: number[];
  dGlow?: number[];
  labels?: number;
  pulse?: number;
  rowGain?: number[];
  children?: ReactNode;
}

export function Panel({
  id,
  cx,
  cy,
  scale = 1,
  values,
  life = 0,
  opacity = 1,
  eShown = 8,
  wShown = 8,
  dShown = 8,
  eVals = ERASE_GATE,
  wVals = WRITE_GATE,
  dVals = DECAY_SHADE,
  eGlow,
  wGlow,
  dGlow,
  labels = 1,
  pulse = 0,
  rowGain,
  children,
}: PanelProps) {
  if (opacity <= 0.001) return null;
  const h = GRID_SIZE / 2;
  const lab = (u: number) => labels * clamp01(u);
  return (
    <g opacity={opacity} transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <StateGrid id={id} x={-h} y={-h} values={values} heat={1} gamma={0.8} life={life} sweep={life * 0.05} pulse={pulse} rowGain={rowGain} />
      <Strip x={-h - 60} y={-h} values={eVals} color={ERASE} lit={ERASE_LIT} dir="v" shown={eShown} glow={eGlow} />
      <Strip x={-h} y={-h - 60} values={wVals} color={WRITE} lit={WRITE_LIT} dir="h" shown={wShown} glow={wGlow} />
      <Strip x={h + 24} y={-h} values={dVals} color={DECAY} lit={DECAY_LIT} dir="v" shown={dShown} glow={dGlow} />
      <Label x={-h - 74} y={9} size={30} anchor="end" weight={700} color={ERASE_LIT} opacity={lab(eShown / 4)}>
        erase
      </Label>
      <Label x={h + 14} y={-h - 33} size={30} weight={700} color={WRITE_LIT} opacity={lab(wShown / 4)}>
        write
      </Label>
      <Label x={h + 74} y={9} size={30} weight={700} color={DECAY_LIT} opacity={lab(dShown / 4)}>
        decay
      </Label>
      {children}
    </g>
  );
}

// Computer Vision: the recurring cast, and the real arithmetic every chapter draws from.
// Pixels run charcoal → white. A kernel is a teal 3×3 stencil, negative weights cool blue, positive warm orange.
// The window that reads a grid is always an amber rounded outline. A fired cell glows teal-white.
// The verdict meter is a tall cream bar named "square". Coral always marks a change; green always means "same".
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const PIX0 = '#1b2124';
export const PIX1 = '#f2f6f7';
export const TEALK = '#198a8a'; // kernel frame
export const TEAL_LIT = '#5fd8d2'; // kernel rim, kernel names
export const NEG = '#5aa9f0'; // negative weight
export const POS = '#f59a4a'; // positive weight
export const WIN = '#f2b134'; // the reading window
export const FIRE = '#7ff0e8'; // a fired cell
export const METER = '#e8e2c8';
export const FLASH = '#ef6f5e'; // something changed
export const SAME = '#34d399'; // nothing changed / right
export const VIOLET = '#b49cff'; // the horizontal-edge map, when two maps share a sheet
export const INK = colors.TEXT;
export const SOFT = '#d6dee3';
export const DIM = '#9fb0b8';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
/** overshooting pop for a 0..1 progress */
export const popIn = (u: number) => {
  const v = clamp01(u);
  const c = 1.7;
  return v <= 0 ? 0 : 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2);
};
/** a window of time: 0 before a, 1 between a+fade and b, 0 after b+fade */
export const span = (t: number, a: number, b: number, fadeIn = 0.4, fadeOut = 0.4) =>
  Math.min(clamp01((t - a) / fadeIn), 1 - clamp01((t - b) / fadeOut));

const hexRgb = (h: string): [number, number, number] => {
  const p = parseInt(h.slice(1), 16);
  return [(p >> 16) & 255, (p >> 8) & 255, p & 255];
};
export const mix = (a: string, b: string, u: number) => {
  const pa = hexRgb(a);
  const pb = hexRgb(b);
  const w = clamp01(u);
  return `#${[0, 1, 2].map((i) => Math.round(lerp(pa[i], pb[i], w)).toString(16).padStart(2, '0')).join('')}`;
};
export const fmt = (v: number) => (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2));
export const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0');

/** pixel tone: 0 charcoal, 1 white */
export const pixColor = (v: number) => mix(PIX0, PIX1, v);
/** a fired cell: flat dark at 0, teal, then teal-white at 1 */
export function fireColor(v: number): string {
  const u = clamp01(v);
  if (u < 0.02) return '#172123';
  if (u < 0.5) return mix('#1a3537', '#1e9d96', (u - 0.02) / 0.48);
  if (u < 0.85) return mix('#1e9d96', FIRE, (u - 0.5) / 0.35);
  return mix(FIRE, '#f2fffe', (u - 0.85) / 0.15);
}

// ── the arithmetic ─────────────────────────────────────────────────────────
export type Grid = number[][];
export const K_VERT: Grid = [
  [-1, 0, 1],
  [-2, 0, 2],
  [-1, 0, 1],
];
export const K_HORZ: Grid = [
  [-1, -2, -1],
  [0, 0, 0],
  [1, 2, 1],
];
export const K_CHECK: Grid = [
  [1, -1, 1],
  [-1, 1, -1],
  [1, -1, 1],
];

/** valid sliding sum, no padding: output (i, j) reads rows i..i+2, columns j..j+2 */
export function conv(img: Grid, k: Grid): Grid {
  const n = img.length - 2;
  const m = img[0].length - 2;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_, j) => {
      let s = 0;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += k[a][b] * img[i + a][j + b];
      return s;
    }),
  );
}
export const absMax = (g: Grid) => g.reduce((m, r) => r.reduce((mm, v) => Math.max(mm, Math.abs(v)), m), 0);
export const normAbs = (g: Grid, by = absMax(g)) => g.map((r) => r.map((v) => Math.abs(v) / by));
export const makeGrid = <T = number,>(n: number, f: (r: number, c: number) => T, m = n): T[][] =>
  Array.from({ length: n }, (_, r) => Array.from({ length: m }, (_, c) => f(r, c)));

/** the 2×2, stride-2 max pool */
export const pool2 = (g: Grid): Grid =>
  makeGrid(Math.floor(g.length / 2), (i, j) =>
    Math.max(g[2 * i][2 * j], g[2 * i][2 * j + 1], g[2 * i + 1][2 * j], g[2 * i + 1][2 * j + 1]),
  );

/** chapter 1's example image: a bright square upper left, a checker patch lower right */
export const IMG1: Grid = makeGrid(12, (r, c) => {
  if (r >= 1 && r <= 6 && c >= 1 && c <= 6) return 1;
  if (r >= 8 && c >= 8) return (r + c) % 2 === 0 ? 0.95 : 0.08;
  return 0.04;
});

/** chapter 2's bar, columns c0 and c0 + 1, rows 2..9 */
export const barImage = (c0: number): Grid =>
  makeGrid(12, (r, c) => (r >= 2 && r <= 9 && (c === c0 || c === c0 + 1) ? 1 : 0.04));
export const barMap = (c0: number): Grid => normAbs(conv(barImage(c0), K_VERT), 3.84);

/** chapters 3 and 5: the 14×14 hollow square */
export const RING: Grid = makeGrid(14, (r, c) =>
  ((r === 3 || r === 10) && c >= 3 && c <= 10) || ((c === 3 || c === 10) && r >= 3 && r <= 10) ? 1 : 0.04,
);

/** chapter 3's hand-built three-layer network, run on any 14×14 image. Edge maps are divided by the clean
 *  image's largest sum (3.84), the corner product by the clean image's largest product, so a covered image is
 *  measured on the same scale. */
export interface Net {
  v: Grid;
  h: Grid;
  cornerRaw: Grid;
  corner: Grid;
  shape: Grid;
  score: number;
}
const RAW_PEAK = (() => {
  const v = normAbs(conv(RING, K_VERT), 3.84);
  const h = normAbs(conv(RING, K_HORZ), 3.84);
  let m = 0;
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 10; j++) {
      let mv = 0;
      let mh = 0;
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 3; b++) {
          mv = Math.max(mv, v[i + a][j + b]);
          mh = Math.max(mh, h[i + a][j + b]);
        }
      m = Math.max(m, mv * mh);
    }
  return m;
})();
export function runNet(img: Grid): Net {
  const v = normAbs(conv(img, K_VERT), 3.84);
  const h = normAbs(conv(img, K_HORZ), 3.84);
  const cornerRaw = makeGrid(10, (i, j) => {
    let mv = 0;
    let mh = 0;
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) {
        mv = Math.max(mv, v[i + a][j + b]);
        mh = Math.max(mh, h[i + a][j + b]);
      }
    return (mv * mh) / RAW_PEAK;
  });
  const corner = cornerRaw.map((r) => r.map((c) => Math.max(0, c - 0.6) / 0.4));
  const shape = makeGrid(3, (i, j) => (corner[i][j] + corner[i][j + 7] + corner[i + 7][j] + corner[i + 7][j + 7]) / 4);
  const score = Math.max(...shape.flat());
  return { v, h, cornerRaw, corner, shape, score };
}
export const NET_CLEAN = runNet(RING);
/** the four corner taps of the winning template, top-left, top-right, bottom-left, bottom-right */
export const TAPS: [number, number][] = [
  [1, 1],
  [1, 8],
  [8, 1],
  [8, 8],
];

/** cover a 4×4 block at (r0, c0) with the background value */
export const occlude = (img: Grid, r0: number, c0: number): Grid =>
  img.map((row, r) => row.map((v, c) => (r >= r0 && r < r0 + 4 && c >= c0 && c < c0 + 4 ? 0.04 : v)));

/** the occlusion experiment: 6×6 positions, two pixels apart */
export const OCC = makeGrid(6, (a, b) => {
  const net = runNet(occlude(RING, 2 * a, 2 * b));
  return { score: net.score, lamps: TAPS.map(([i, j]) => net.corner[i][j]) };
});

// ── drawing parts ──────────────────────────────────────────────────────────

export function Txt({
  x,
  y,
  children,
  size = 28,
  fill = INK,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  family = ui,
  halo = true,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  fill?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  family?: string;
  halo?: boolean;
  italic?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={weight}
      fill={fill}
      textAnchor={anchor}
      opacity={Math.min(1, opacity)}
      fontFamily={family}
      fontStyle={italic ? 'italic' : undefined}
      dominantBaseline="central"
      style={{ fontVariantNumeric: 'tabular-nums', paintOrder: 'stroke' }}
      stroke={halo ? '#070a0b' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      strokeOpacity={halo ? 0.85 : undefined}
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

/** gradients every chapter uses; put once, with the chapter's id prefix */
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-halo`}>
        <stop offset="0" stopColor={FIRE} stopOpacity="0.55" />
        <stop offset="0.45" stopColor={FIRE} stopOpacity="0.16" />
        <stop offset="1" stopColor={FIRE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-whalo`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.6" />
        <stop offset="0.4" stopColor="#ffffff" stopOpacity="0.18" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-amb`}>
        <stop offset="0" stopColor={WIN} stopOpacity="0.5" />
        <stop offset="0.5" stopColor={WIN} stopOpacity="0.12" />
        <stop offset="1" stopColor={WIN} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-stage`} cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor="#2a6f6c" stopOpacity="0.16" />
        <stop offset="1" stopColor="#2a6f6c" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-plate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1c2629" />
        <stop offset="1" stopColor="#0c1112" />
      </linearGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${uid}-meter`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#b9ae84" />
        <stop offset="1" stopColor="#fff8dc" />
      </linearGradient>
      <linearGradient id={`${uid}-kernel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#123b3c" />
        <stop offset="1" stopColor="#0b1d1e" />
      </linearGradient>
    </defs>
  );
}

/** the soft teal light behind the hero, so the stage is never flat */
export function StageGlow({ uid, x = 640, y = 320, r = 560, opacity = 1 }: { uid: string; x?: number; y?: number; r?: number; opacity?: number }) {
  return <ellipse cx={x} cy={y} rx={r} ry={r * 0.72} fill={`url(#${uid}-stage)`} opacity={opacity} />;
}

/** the dark backing plate a grid sits in, with a rim of light along its top edge */
export function Plate({ uid, x, y, w, h, opacity = 1, pad = 10, rim = '#3a4a4f' }: { uid: string; x: number; y: number; w: number; h: number; opacity?: number; pad?: number; rim?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - pad} y={y - pad + 6} width={w + 2 * pad} height={h + 2 * pad} rx={14} fill="#000" opacity={0.35} />
      <rect x={x - pad} y={y - pad} width={w + 2 * pad} height={h + 2 * pad} rx={14} fill={`url(#${uid}-plate)`} stroke={rim} strokeWidth={1.5} />
      <path d={`M${x - pad + 14},${y - pad + 0.75} H${x + w + pad - 14}`} stroke="#8fa9b0" strokeOpacity={0.45} strokeWidth={1.5} />
    </g>
  );
}

/**
 * A grid of flat square cells. `color(v, r, c)` paints a cell; `alpha(r, c)` fades single cells; `glow` puts a soft
 * halo behind cells brighter than 0.55 (fired maps).
 */
export function CellGrid({
  x,
  y,
  cell,
  grid,
  color,
  gap = 3,
  alpha,
  glow,
  opacity = 1,
  rx = 3,
}: {
  x: number;
  y: number;
  cell: number;
  grid: Grid;
  color: (v: number, r: number, c: number) => string;
  gap?: number;
  alpha?: (r: number, c: number) => number;
  glow?: string;
  opacity?: number;
  rx?: number;
}) {
  if (opacity <= 0.01) return null;
  const out: ReactNode[] = [];
  const halos: ReactNode[] = [];
  const s = cell - gap;
  grid.forEach((row, r) =>
    row.forEach((v, c) => {
      const a = alpha ? alpha(r, c) : 1;
      if (a <= 0.01) return;
      const cx = x + c * cell + gap / 2;
      const cy = y + r * cell + gap / 2;
      if (glow && v > 0.55)
        halos.push(
          <rect key={`h${r}-${c}`} x={cx - 5} y={cy - 5} width={s + 10} height={s + 10} rx={rx + 5} fill={glow} opacity={(v - 0.55) * 0.5 * a} />,
        );
      out.push(<rect key={`${r}-${c}`} x={cx} y={cy} width={s} height={s} rx={rx} fill={color(v, r, c)} opacity={a} />);
    }),
  );
  return (
    <g opacity={opacity}>
      {halos}
      {out}
    </g>
  );
}

/** a number printed inside a cell, dark on bright cells and light on dark ones */
export function CellNum({ x, y, cell, r, c, text, bg, size, opacity = 1, color }: { x: number; y: number; cell: number; r: number; c: number; text: string; bg: number; size: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <Txt x={x + (c + 0.5) * cell} y={y + (r + 0.5) * cell} size={size} weight={700} fill={color ?? (bg > 0.55 ? '#0d1213' : '#e9f1f2')} opacity={opacity} halo={false}>
      {text}
    </Txt>
  );
}

/** the amber window: a rounded outline around a block of cells */
export function WindowBox({ uid, x, y, w, h, opacity = 1, width = 5, glow = false }: { uid: string; x: number; y: number; w: number; h: number; opacity?: number; width?: number; glow?: boolean }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {glow && <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} rx={18} fill={`url(#${uid}-amb)`} />}
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={9} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={width + 4} />
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={9} fill="none" stroke={WIN} strokeWidth={width} />
    </g>
  );
}

/** a coral outline around a changed cell */
export function Flash({ x, y, s, opacity = 1, color = FLASH, width = 4 }: { x: number; y: number; s: number; opacity?: number; color?: string; width?: number }) {
  if (opacity <= 0.01) return null;
  return <rect x={x - 2} y={y - 2} width={s + 4} height={s + 4} rx={5} fill="none" stroke={color} strokeWidth={width} opacity={opacity} />;
}

/**
 * The kernel: a 3×3 stencil in a teal frame with its weights printed big. `weights` may be fractional while it
 * morphs; `turn` rotates the stencil (degrees) while the numbers stay upright.
 */
export function Stencil({
  uid,
  cx,
  cy,
  cell,
  weights,
  opacity = 1,
  turn = 0,
  numbers = 1,
  tint = 1,
  digits = 0,
  size,
  glow = 0,
}: {
  uid: string;
  cx: number;
  cy: number;
  cell: number;
  weights: Grid;
  opacity?: number;
  turn?: number;
  /** how far the numbers are shown */
  numbers?: number | ((r: number, c: number) => number);
  /** how far the sign colours are shown */
  tint?: number | ((r: number, c: number) => number);
  digits?: number;
  size?: number;
  glow?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = cell * 3;
  const x0 = cx - w / 2;
  const y0 = cy - w / 2;
  const fs = size ?? cell * 0.4;
  const cells: ReactNode[] = [];
  const nums: ReactNode[] = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const v = weights[r][c];
      const tu = typeof tint === 'number' ? tint : tint(r, c);
      const nu = typeof numbers === 'number' ? numbers : numbers(r, c);
      const strength = clamp01(Math.abs(v) / 2) * 0.55 + (Math.abs(v) > 0.05 ? 0.35 : 0);
      const base = v < 0 ? NEG : POS;
      const fill = Math.abs(v) < 0.05 ? '#2a3335' : mix('#2a3335', base, strength * tu);
      cells.push(<rect key={`${r}-${c}`} x={x0 + c * cell + 4} y={y0 + r * cell + 4} width={cell - 8} height={cell - 8} rx={6} fill={fill} />);
      if (nu > 0.01) {
        const t = digits > 0 ? (v < 0 ? `−${Math.abs(v).toFixed(digits)}` : v.toFixed(digits)) : signed(Math.round(v));
        // numbers stay upright while the stencil turns
        const ang = (-turn * Math.PI) / 180;
        const lx = (c + 0.5) * cell - w / 2;
        const ly = (r + 0.5) * cell - w / 2;
        const rx = lx * Math.cos(-ang) - ly * Math.sin(-ang);
        const ry = lx * Math.sin(-ang) + ly * Math.cos(-ang);
        nums.push(
          <Txt key={`n${r}-${c}`} x={cx + rx} y={cy + ry} size={fs} weight={800} fill="#f4fbfb" opacity={nu * opacity} halo={false}>
            {t}
          </Txt>,
        );
      }
    }
  return (
    <g>
      <g opacity={opacity} transform={`rotate(${turn} ${cx} ${cy})`}>
        {glow > 0 && <rect x={x0 - 26} y={y0 - 26} width={w + 52} height={w + 52} rx={30} fill={`url(#${uid}-halo)`} opacity={glow} />}
        <rect x={x0 - 8} y={y0 - 8 + 7} width={w + 16} height={w + 16} rx={14} fill="#000" opacity={0.35} />
        <rect x={x0 - 8} y={y0 - 8} width={w + 16} height={w + 16} rx={14} fill={`url(#${uid}-kernel)`} stroke={TEALK} strokeWidth={5} />
        <rect x={x0 - 8} y={y0 - 8} width={w + 16} height={w + 16} rx={14} fill="none" stroke={TEAL_LIT} strokeOpacity={0.5} strokeWidth={1.5} />
        {cells}
      </g>
      {/* numbers outside the rotated group so they stay level */}
      <g>{nums}</g>
    </g>
  );
}

/** The verdict meter: a tall bar from 0 to 1, named "square", filled to `value`. `blocks` splits it into four
 *  quarters (each 0.25), `lit` says which quarters are full. */
export function Meter({
  uid,
  x,
  y,
  w = 54,
  h,
  value,
  opacity = 1,
  label = 'square',
  readout,
  blocks = 0,
  lit,
  floor,
  flicker = 0,
}: {
  uid: string;
  x: number;
  y: number;
  w?: number;
  h: number;
  value: number;
  opacity?: number;
  label?: string;
  readout?: string;
  blocks?: number;
  lit?: number[];
  floor?: number;
  flicker?: number;
}) {
  if (opacity <= 0.01) return null;
  const fillH = h * clamp01(value);
  return (
    <g opacity={opacity}>
      <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={12} fill="#0e1314" stroke="#4a5558" strokeWidth={2} />
      <rect x={x} y={y + h - fillH} width={w} height={fillH} rx={6} fill={`url(#${uid}-meter)`} opacity={blocks > 0.5 ? 0.15 : 1} />
      {flicker > 0 && <rect x={x} y={y + h - fillH} width={w} height={4} fill="#ffffff" opacity={flicker} />}
      {blocks > 0.01 &&
        [0, 1, 2, 3].map((i) => {
          const on = lit ? lit[i] : 1;
          const by = y + h - (i + 1) * (h / 4);
          return (
            <g key={i} opacity={blocks}>
              <rect x={x + 2} y={by + 3} width={w - 4} height={h / 4 - 6} rx={5} fill={METER} opacity={0.12 + 0.88 * on} />
              <rect x={x + 2} y={by + 3} width={w - 4} height={h / 4 - 6} rx={5} fill="none" stroke={on > 0.5 ? METER : FLASH} strokeWidth={2.5} strokeDasharray={on > 0.5 ? undefined : '6 5'} />
            </g>
          );
        })}
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <line key={t} x1={x + w + 6} x2={x + w + 16} y1={y + h - t * h} y2={y + h - t * h} stroke={DIM} strokeWidth={2} />
      ))}
      {floor !== undefined && (
        <line x1={x - 22} x2={x + w + 22} y1={y + h - 0.75 * h} y2={y + h - 0.75 * h} stroke={FLASH} strokeWidth={3} strokeDasharray="8 6" opacity={floor} />
      )}
      <Txt x={x + w / 2} y={y + h + 34} size={28} fill={METER} weight={700}>
        {label}
      </Txt>
      {readout && (
        <Txt x={x + w / 2} y={y - 40} size={40} fill={METER} weight={800}>
          {readout}
        </Txt>
      )}
    </g>
  );
}

/** a curved attention arc between two points on a baseline */
export function arcPath(x1: number, x2: number, y: number, lift: number) {
  const mx = (x1 + x2) / 2;
  return `M${x1},${y} Q${mx},${y - lift} ${x2},${y}`;
}

/** a hand-drawn-looking stamp */
export function Stamp({ x, y, text, opacity = 1, rotate = -6, size = 26, color = WIN }: { x: number; y: number; text: string; opacity?: number; rotate?: number; size?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.56 + 30;
  const h = size + 22;
  const k = 1 + 0.25 * (1 - clamp01(opacity * 1.4));
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${rotate}) scale(${k})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="#0b0f10" fillOpacity={0.85} stroke={color} strokeWidth={3.5} />
      <Txt x={0} y={1} size={size} fill={color} weight={800} halo={false}>
        {text}
      </Txt>
    </g>
  );
}

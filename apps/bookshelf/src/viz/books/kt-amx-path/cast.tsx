// The AMX Path: the recurring cast. The slab (amber bytes), a tile (green 16 × 64 grid),
// the core (a dark chip with eight tile slots), the cache pyramid (blue floors) and the
// REPORTED stamp. Every chapter draws them from here so they keep one look.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette: amber is data, green is tiles and the AMX path, blue is memory,
// red only for a miss or a warning, grey-violet for the stamp.
// ---------------------------------------------------------------------------
export const AMBER = '#d9a441';
export const AMBER_LIT = '#f2c66a';
export const AMBER_DEEP = '#9a6a1c';
export const GREEN = '#3a8b3a';
export const GREEN_LIT = '#62c462';
export const GREEN_DEEP = '#245a24';
export const CORE = '#2f3a4a';
export const CORE_EDGE = '#56677f';
export const BLUE = '#4f86c6';
export const STAMP = '#7a6f9b';
export const STAMP_LIT = '#b3a7dc';
export const RED = colors.NEGATIVE;
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

/** Pyramid floors, from the base up: lighter as they rise. */
export const FLOOR_BLUES = ['#2b4d78', '#3a679c', '#4f86c6', '#7aa8dc'];

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** progress of t through [a, b], clamped */
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const smooth = (u: number): number => u * u * (3 - 2 * u);
/** per-item progress from one channel: item i of n with some overlap */
export const stag = (p: number, i: number, n: number, spread = 3): number => clamp(p * (n + spread) - i, 0, 1);
export const fmt = (n: number): string => Math.round(n).toLocaleString('en-US');

/** Many rectangles as one path: one SVG element however many cells. */
export function rectsPath(rects: readonly (readonly [number, number, number, number])[]): string {
  let d = '';
  for (const [x, y, w, h] of rects) {
    if (w <= 0.05 || h <= 0.05) continue;
    d += `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}z`;
  }
  return d;
}

/** Grid lines of a cols × rows grid as one path. */
export function gridPath(x: number, y: number, w: number, h: number, cols: number, rows: number): string {
  let d = '';
  for (let c = 1; c < cols; c++) {
    const xx = x + (w * c) / cols;
    d += `M${xx.toFixed(1)} ${y.toFixed(1)}V${(y + h).toFixed(1)}`;
  }
  for (let r = 1; r < rows; r++) {
    const yy = y + (h * r) / rows;
    d += `M${x.toFixed(1)} ${yy.toFixed(1)}H${(x + w).toFixed(1)}`;
  }
  return d;
}

/** A repeatable hash in [0, 1) for texture: same cell, same value, every frame. */
export const hash = (a: number, b: number, s = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

// ---------------------------------------------------------------------------
// Text with a dark halo so it reads on any of the reader's backgrounds.
// ---------------------------------------------------------------------------
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 500,
  opacity = 1,
  font = UI,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  font?: string;
  spacing?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={font}
      opacity={opacity}
      letterSpacing={spacing}
      style={{ paintOrder: 'stroke', stroke: colors.BG, strokeWidth: Math.max(3, size * 0.14), strokeLinejoin: 'round' }}
    >
      {children}
    </text>
  );
}

// ---------------------------------------------------------------------------
// A tile: 16 rows × 64 byte-cells, green. `fill` is how many rows hold data
// (0 to 16, fractional rows fill left to right). Empty tiles are outlines.
// ---------------------------------------------------------------------------
export function Tile({
  x,
  y,
  w,
  h,
  fill = 0,
  lit = 1,
  opacity = 1,
  seed = 0,
  cols = 64,
  rows = 16,
  tag,
  tagSize = 20,
  color = GREEN,
  bright = GREEN_LIT,
  zoom = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: number;
  lit?: number;
  opacity?: number;
  seed?: number;
  cols?: number;
  rows?: number;
  tag?: string;
  tagSize?: number;
  color?: string;
  bright?: string;
  /** camera zoom the tile is seen at, so lines stay crisp */
  zoom?: number;
}) {
  if (opacity <= 0.01) return null;
  const rh = h / rows;
  const cw = w / cols;
  const lw = 1 / zoom;
  const full = Math.floor(clamp(fill, 0, rows));
  const part = clamp(fill, 0, rows) - full;
  const filled: [number, number, number, number][] = [];
  if (full > 0) filled.push([x, y, w, full * rh]);
  if (part > 0 && full < rows) filled.push([x, y + full * rh, w * part, rh]);
  // texture: brighter cells scattered through the filled area, like numbers
  const lits: [number, number, number, number][] = [];
  const step = cols > 32 ? 2 : 1;
  for (let r = 0; r < rows; r++) {
    const rowFill = r < full ? 1 : r === full ? part : 0;
    if (rowFill <= 0) break;
    for (let c = 0; c < cols; c += step) {
      if (c / cols > rowFill) break;
      if (hash(r, c, seed) > 0.62) lits.push([x + c * cw + 0.3 * lw, y + r * rh + 0.3 * lw, cw * step - 0.6 * lw, rh - 0.6 * lw]);
    }
  }
  const showGrid = (w * zoom) / cols > 2.2;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={3} fill="#0c1410" opacity={0.85} />
      {filled.length > 0 && <path d={rectsPath(filled)} fill={color} opacity={0.35 + 0.55 * lit} />}
      {lits.length > 0 && <path d={rectsPath(lits)} fill={bright} opacity={0.25 + 0.55 * lit} />}
      {showGrid && <path d={gridPath(x, y, w, h, cols, rows)} stroke="#0a120c" strokeWidth={(cols > 32 ? 0.8 : 1.4) * lw} opacity={0.75} fill="none" />}
      {!showGrid && <path d={gridPath(x, y, w, h, 1, rows)} stroke="#0a120c" strokeWidth={0.8 * lw} opacity={0.6} fill="none" />}
      <rect x={x} y={y} width={w} height={h} rx={3} fill="none" stroke={GREEN_LIT} strokeWidth={2 * lw} opacity={0.5 + 0.5 * lit} />
      {tag && (
        <Label x={x + w / 2} y={y + h + tagSize + 8} size={tagSize} color={GREEN_LIT} anchor="middle" font={MONO}>
          {tag}
        </Label>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The core: a rounded dark chip with a lit rim and pins along its edges.
// Slots are drawn by the caller with <Tile>, so each chapter can fill them.
// ---------------------------------------------------------------------------
export function CoreChip({
  x,
  y,
  w,
  h,
  id,
  glow = 0,
  opacity = 1,
  pins = true,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  id: string;
  glow?: number;
  opacity?: number;
  pins?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const r = Math.min(28, Math.min(w, h) * 0.12);
  const pinPath: string[] = [];
  if (pins && w > 120) {
    const n = Math.max(4, Math.round(w / 40));
    for (let i = 0; i < n; i++) {
      const px = x + r + ((w - 2 * r) * (i + 0.5)) / n;
      pinPath.push(`M${px.toFixed(1)} ${(y - 9).toFixed(1)}v6M${px.toFixed(1)} ${(y + h + 3).toFixed(1)}v6`);
    }
    const m = Math.max(3, Math.round(h / 40));
    for (let i = 0; i < m; i++) {
      const py = y + r + ((h - 2 * r) * (i + 0.5)) / m;
      pinPath.push(`M${(x - 9).toFixed(1)} ${py.toFixed(1)}h6M${(x + w + 3).toFixed(1)} ${py.toFixed(1)}h6`);
    }
  }
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#3b4a5e" />
          <stop offset="0.55" stopColor={CORE} />
          <stop offset="1" stopColor="#1c242f" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stopColor={GREEN_LIT} stopOpacity={0.22} />
          <stop offset="1" stopColor={GREEN_LIT} stopOpacity={0} />
        </radialGradient>
      </defs>
      {glow > 0.01 && (
        <rect x={x - 40} y={y - 40} width={w + 80} height={h + 80} rx={r + 30} fill={`url(#${id}-glow)`} opacity={glow} />
      )}
      {pinPath.length > 0 && <path d={pinPath.join('')} stroke={CORE_EDGE} strokeWidth={3} strokeLinecap="round" opacity={0.8} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id}-body)`} />
      <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={r} fill="none" stroke="#8aa0bd" strokeOpacity={0.35 + 0.4 * glow} strokeWidth={2} />
      <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} rx={Math.max(2, r - 8)} fill="none" stroke="#0e141c" strokeOpacity={0.6} strokeWidth={1.5} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The REPORTED stamp: round, grey-violet, tilted.
// ---------------------------------------------------------------------------
export function Stamp({
  x,
  y,
  r,
  opacity = 1,
  tilt = -9,
  scale = 1,
  ink = STAMP_LIT,
  pad = '#2a2638',
}: {
  x: number;
  y: number;
  r: number;
  opacity?: number;
  tilt?: number;
  scale?: number;
  /** the ink: lighter on the dark stage, darker on paper */
  ink?: string;
  pad?: string;
}) {
  if (opacity <= 0.01) return null;
  const fs = r * 0.42;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${scale})`} opacity={opacity}>
      <circle r={r} fill={STAMP} fillOpacity={0.12} stroke={ink} strokeWidth={Math.max(2, r * 0.07)} />
      <circle r={r * 0.8} fill="none" stroke={ink} strokeWidth={Math.max(1, r * 0.025)} strokeDasharray={`${r * 0.08} ${r * 0.05}`} />
      <rect x={-r * 1.12} y={-fs * 0.72} width={r * 2.24} height={fs * 1.3} fill={pad} stroke={ink} strokeWidth={Math.max(1.5, r * 0.04)} />
      <text y={fs * 0.36} fontSize={fs} fill={ink} textAnchor="middle" fontWeight={800} fontFamily={UI} letterSpacing={fs * 0.06}>
        REPORTED
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// The cache pyramid. Floors from the base up: main memory, L3, L2, L1, then the
// tile registers at the tip. Geometry is shared so chapter 3 and the chapter 4
// icon draw the same building.
// ---------------------------------------------------------------------------
export interface Floor {
  key: 'mem' | 'l3' | 'l2' | 'l1' | 'tiles';
  name: string;
  latency: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function pyramidFloors(cx: number, base: number, scale = 1): Floor[] {
  const spec: [Floor['key'], string, string, number, number][] = [
    ['mem', 'main memory', '82.5 ns', 640, 130],
    ['l3', 'L3', '11.75 ns', 500, 80],
    ['l2', 'L2', '3.5 ns', 370, 80],
    ['l1', 'L1', '1 ns', 250, 80],
    ['tiles', 'tile registers', '', 150, 70],
  ];
  const out: Floor[] = [];
  let y = base;
  for (const [key, name, latency, w, h] of spec) {
    const ww = w * scale;
    const hh = h * scale;
    y -= hh;
    out.push({ key, name, latency, x: cx - ww / 2, y, w: ww, h: hh });
  }
  return out;
}

/** One floor: a slab with a lit top edge and a darker front, like a stepped block. */
export function FloorBlock({
  f,
  i,
  id,
  build = 1,
  glow = 0,
  miss = 0,
  opacity = 1,
}: {
  f: Floor;
  i: number;
  id: string;
  build?: number;
  glow?: number;
  miss?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01 || build <= 0.01) return null;
  const base = f.key === 'tiles' ? GREEN : FLOOR_BLUES[i];
  const w = f.w * (0.6 + 0.4 * build);
  const x = f.x + (f.w - w) / 2;
  const hh = f.h * build;
  const y = f.y + f.h - hh;
  const lip = Math.min(10, hh * 0.15);
  return (
    <g opacity={opacity * clamp(build * 1.5)}>
      <defs>
        <linearGradient id={`${id}-f${i}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={base} stopOpacity={0.95} />
          <stop offset="1" stopColor={base} stopOpacity={0.45} />
        </linearGradient>
      </defs>
      {glow > 0.01 && (
        <rect x={x - 14} y={y - 14} width={w + 28} height={hh + 28} rx={16} fill={f.key === 'tiles' ? GREEN_LIT : '#9cc4f0'} opacity={0.18 * glow} />
      )}
      <rect x={x} y={y} width={w} height={hh} rx={6} fill={`url(#${id}-f${i})`} />
      <rect x={x} y={y} width={w} height={lip} rx={4} fill="#ffffff" opacity={0.18 + 0.2 * glow} />
      <rect x={x} y={y} width={w} height={hh} rx={6} fill="none" stroke="#cfe2fb" strokeOpacity={0.25 + 0.5 * glow} strokeWidth={1.5} />
      {miss > 0.01 && <rect x={x} y={y} width={w} height={hh} rx={6} fill={RED} opacity={0.55 * miss} />}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Little icons the last chapter folds the book back into.
// ---------------------------------------------------------------------------
/** The seven precision strips of chapter 1, as one icon. */
export const MENU_BITS = [16, 8, 8, 8, 4, 4, 0];
export function StripsIcon({ x, y, w, opacity = 1, amx = 0 }: { x: number; y: number; w: number; opacity?: number; amx?: number }) {
  if (opacity <= 0.01) return null;
  const rowH = w * 0.085;
  const gap = w * 0.05;
  return (
    <g opacity={opacity}>
      {MENU_BITS.map((b, i) => {
        const len = b === 0 ? w * 0.42 : (w * b) / 16;
        const isAmx = i === 3 || i === 4;
        const col = isAmx && amx > 0 ? GREEN_LIT : AMBER;
        const yy = y + i * (rowH + gap);
        if (b === 0) {
          const d = `M${x} ${yy}h${len}l-6 ${rowH * 0.3}l8 ${rowH * 0.25}l-7 ${rowH * 0.45}H${x}z`;
          return <path key={i} d={d} fill={AMBER} opacity={0.75} />;
        }
        return <rect key={i} x={x} y={yy} width={len} height={rowH} rx={2} fill={col} opacity={0.9} />;
      })}
    </g>
  );
}

/** The cache pyramid as an icon (floors only). */
export function PyramidIcon({ cx, base, scale, id, opacity = 1 }: { cx: number; base: number; scale: number; id: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const fl = pyramidFloors(cx, base, scale);
  return (
    <g opacity={opacity}>
      {fl.map((f, i) => (
        <FloorBlock key={f.key} f={f} i={i} id={id} />
      ))}
    </g>
  );
}

// Inference: the recurring cast. The steel-blue wall of weight tiles (14 by 8, always labelled in GB) and the green
// read bar that sweeps it, the pale-gold compute bar and chip, the memory pipe, the amber-and-blue cache rows, the
// mint drafter, one colour per stream, and the four small attack tags (cache, batching, speculation, compression).
import type { ReactNode } from 'react';
import { interpolateRgb, hsl } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────

/** the weights: steel blue, always */
export const WEIGHT = '#4f6d8f';
export const WEIGHT_HI = '#a9cdf2';
export const WEIGHT_LO = '#1c2a3d';
/** the read bar: green, always */
export const READ = '#6ad46f';
export const READ_DEEP = '#3a8b3a';
/** compute: pale gold, always */
export const COMPUTE = '#e8c872';
export const COMPUTE_LO = '#3a3220';
/** the cache: key cells cool grey-blue, value cells amber */
export const KEY = '#93add0';
export const VALUE = '#e0a030';
/** the drafter: light mint */
export const DRAFT = '#9fd8a8';
/** right / trouble */
export const GOOD = '#34d399';
export const BAD = '#fb7185';
export const INK = '#eef2f7';
export const DIM = '#9fb0c6';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;
export const BG = colors.BG;

// ───────────────────────── small math ─────────────────────────

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** Item i of n driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

/** Stream colours: the first 24 are 24 distinct hues 13° apart (none of them the trouble red), the rest sit between. */
export const STREAM = Array.from({ length: 32 }, (_, i) => {
  if (i < 24) {
    const h = 30 + ((i * 7) % 24) * 13;
    return hsl(h, 0.66, i % 2 ? 0.7 : 0.6).formatHex();
  }
  const h = 36 + (((i - 24) * 3) % 8) * 39;
  return hsl(h, 0.5, 0.78).formatHex();
});

// ───────────────────────── text ─────────────────────────

export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  halo = true,
  children,
}: {
  x: number;
  y: number;
  text?: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
  halo?: boolean;
  children?: ReactNode;
}) {
  if (opacity < 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={mono ? MONO : FONT}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      opacity={opacity}
      style={
        halo
          ? { paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: Math.max(4, size * 0.16), strokeLinejoin: 'round' }
          : undefined
      }
    >
      {text}
      {children}
    </text>
  );
}

/** A soft glow made of stacked translucent circles (no filters). */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      {[1, 0.7, 0.45].map((k) => (
        <circle key={k} cx={x} cy={y} r={r * k} fill={color} opacity={0.08 + (1 - k) * 0.12} />
      ))}
    </g>
  );
}

// ───────────────────────── the weights wall ─────────────────────────

export const COLS = 14;
export const ROWS = 8;
export const GAP_K = 0.16; // gap as a fraction of the pitch

export const wallSize = (pitch: number, cols = COLS, rows = ROWS) => ({
  w: cols * pitch - pitch * GAP_K,
  h: rows * pitch - pitch * GAP_K,
});

/** Shared gradients for a wall; render once per chapter inside <defs>. */
export function WallDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.22} />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity={0.04} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.25} />
      </linearGradient>
      <radialGradient id={`${id}-halo`}>
        <stop offset="0" stopColor={WEIGHT} stopOpacity={0.32} />
        <stop offset="0.6" stopColor={WEIGHT} stopOpacity={0.1} />
        <stop offset="1" stopColor={WEIGHT} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={READ} stopOpacity={0} />
        <stop offset="0.8" stopColor={READ} stopOpacity={0.35} />
        <stop offset="1" stopColor={READ} stopOpacity={0.6} />
      </linearGradient>
    </>
  );
}

/**
 * The 14 GB of weights as a slab of tiles with thickness. `sweep` is the read bar's position from 0 (left edge) to
 * 1 (right edge); tiles it has passed glow and fade behind it. `scale` shrinks the slab in place about its bottom-left
 * corner, keeping its shape (area ∝ bytes).
 */
export function Wall({
  id,
  x,
  y,
  pitch,
  cols = COLS,
  rows = ROWS,
  base = WEIGHT,
  hi = WEIGHT_HI,
  appear = 1,
  sweep = null,
  trail = 0.35,
  lit = 0,
  shimmer = 0,
  opacity = 1,
  dim = 0,
}: {
  id: string;
  x: number;
  y: number;
  pitch: number;
  cols?: number;
  rows?: number;
  base?: string;
  hi?: string;
  appear?: number;
  sweep?: number | null;
  trail?: number;
  lit?: number;
  shimmer?: number;
  opacity?: number;
  dim?: number;
}) {
  if (opacity < 0.01 || appear <= 0) return null;
  const { w, h } = wallSize(pitch, cols, rows);
  const tile = pitch * (1 - GAP_K);
  const d = Math.max(6, pitch * 0.36); // thickness
  const r = Math.max(1.5, pitch * 0.1);
  const tiles: ReactNode[] = [];
  const loC = mix(base, '#0b1220', 0.62 + dim * 0.25);
  const hiTop = Math.max(1.5, tile * 0.16);
  for (let c = 0; c < cols; c++) {
    const u = (c + 0.5) / cols;
    let glow = 0;
    if (sweep !== null && sweep >= u - 0.5 / cols) glow = Math.exp(-Math.max(0, sweep - u) / trail);
    if (sweep !== null && sweep > 1.02) glow *= clamp(1 - (sweep - 1.02) * 4);
    for (let rr = 0; rr < rows; rr++) {
      const k = c * rows + rr;
      // wave in from the left-top corner
      const a = clamp((appear * (cols + rows + 6) - (c + rr)) / 6);
      if (a <= 0) continue;
      const wave = 0.5 + 0.5 * Math.sin(shimmer * 1.1 + c * 0.5 - rr * 0.32 + ((k * 7919) % 13) * 0.45);
      // idle tiles sit at steel blue; a read lifts them to the bright edge colour
      const idle = (0.5 + wave * 0.22 - rr * 0.025) * (1 - dim * 0.6);
      const on = clamp(Math.max(lit, glow));
      const fill = on > 0.01 ? mix(mix(loC, base, idle * 1.4), hi, on) : mix(loC, base, idle * 1.4);
      const tx = x + c * pitch + (tile * (1 - a)) / 2;
      const ty = y + rr * pitch + (tile * (1 - a)) / 2;
      tiles.push(<rect key={k} x={tx} y={ty} width={tile * a} height={tile * a} rx={r} fill={fill} opacity={a} />);
      if (pitch >= 18)
        tiles.push(
          <rect key={`h${k}`} x={tx + r * 0.6} y={ty + r * 0.5} width={Math.max(0, tile * a - r * 1.2)} height={hiTop * a} rx={hiTop / 2} fill="#ffffff" opacity={(0.1 + on * 0.25) * a} />,
        );
    }
  }
  const bx = x + clamp(sweep ?? 0, 0, 1) * w;
  const showBar = sweep !== null && sweep > -0.02 && sweep < 1.04;
  return (
    <g opacity={opacity}>
      <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.85} ry={h * 0.95} fill={`url(#${id}-halo)`} opacity={clamp(appear * 2) * (1 - dim)} />
      {/* the slab: back, top and side faces give it thickness */}
      <polygon
        points={`${x - 4},${y - 4} ${x + d - 4},${y - d - 4} ${x + w + d + 4},${y - d - 4} ${x + w + 4},${y - 4}`}
        fill={mix(base, '#0b1220', 0.35)}
        opacity={clamp(appear * 2) * 0.9}
      />
      <polygon
        points={`${x + w + 4},${y - 4} ${x + w + d + 4},${y - d - 4} ${x + w + d + 4},${y + h - d + 4} ${x + w + 4},${y + h + 4}`}
        fill={mix(base, '#05080f', 0.62)}
        opacity={clamp(appear * 2) * 0.95}
      />
      <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={r + 2} fill="#0a111c" opacity={clamp(appear * 2) * 0.9} />
      {tiles}
      <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={r + 2} fill={`url(#${id}-sheen)`} opacity={clamp(appear * 2)} />
      <rect
        x={x - 4}
        y={y - 4}
        width={w + 8}
        height={h + 8}
        rx={r + 2}
        fill="none"
        stroke={hi}
        strokeOpacity={0.35 * clamp(appear * 2)}
        strokeWidth={1.5}
      />
      {showBar && (
        <g>
          <rect x={bx - 60} y={y - 14} width={60} height={h + 28} fill={`url(#${id}-bar)`} />
          <rect x={bx - 7} y={y - 18} width={14} height={h + 36} rx={7} fill={READ} opacity={0.3} />
          <rect x={bx - 2.5} y={y - 18} width={5} height={h + 36} rx={2.5} fill="#e9ffe9" />
        </g>
      )}
    </g>
  );
}

/** A dashed outline where a wall used to be. */
export function Ghost({ x, y, w, h, opacity = 1, color = WEIGHT_HI }: { x: number; y: number; w: number; h: number; opacity?: number; color?: string }) {
  if (opacity < 0.01) return null;
  return (
    <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={4} fill="none" stroke={color} strokeOpacity={0.55 * opacity} strokeWidth={2} strokeDasharray="8 7" />
  );
}

// ───────────────────────── the chip, the pipe, the clock ─────────────────────────

/** The chip's arithmetic: a gold die with pins. `work` 0..1 lights it. */
export function Chip({ x, y, size, work = 0, opacity = 1 }: { x: number; y: number; size: number; work?: number; opacity?: number }) {
  if (opacity < 0.01) return null;
  const s = size;
  const pins: ReactNode[] = [];
  const np = 6;
  for (let i = 0; i < np; i++) {
    const o = -s / 2 + (s * (i + 0.5)) / np;
    const pl = s * 0.1;
    pins.push(<rect key={`t${i}`} x={x + o - 3} y={y - s / 2 - pl} width={6} height={pl} fill={COMPUTE} opacity={0.5} />);
    pins.push(<rect key={`b${i}`} x={x + o - 3} y={y + s / 2} width={6} height={pl} fill={COMPUTE} opacity={0.5} />);
    pins.push(<rect key={`r${i}`} x={x + s / 2} y={y + o - 3} width={pl} height={6} fill={COMPUTE} opacity={0.5} />);
  }
  const core = mix(COMPUTE_LO, COMPUTE, work);
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y} r={s * 0.95} color={COMPUTE} opacity={work} />
      {pins}
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.08} fill="#1d1a12" stroke={COMPUTE} strokeOpacity={0.7} strokeWidth={2} />
      <rect x={x - s * 0.32} y={y - s * 0.32} width={s * 0.64} height={s * 0.64} rx={s * 0.05} fill={core} opacity={0.9} />
      {[0, 1, 2, 3].map((i) => (
        <line
          key={i}
          x1={x - s * 0.32}
          x2={x + s * 0.32}
          y1={y - s * 0.32 + (s * 0.64 * (i + 1)) / 5}
          y2={y - s * 0.32 + (s * 0.64 * (i + 1)) / 5}
          stroke="#000"
          strokeOpacity={0.18}
          strokeWidth={2}
        />
      ))}
    </g>
  );
}

/** The memory pipe: a thick tube with bytes flowing along it. `flow` is a running phase; `draw` 0..1 grows it. */
export function Pipe({
  x1,
  x2,
  y,
  thick = 34,
  flow = 0,
  draw = 1,
  glow = 0,
  opacity = 1,
}: {
  x1: number;
  x2: number;
  y: number;
  thick?: number;
  flow?: number;
  draw?: number;
  glow?: number;
  opacity?: number;
}) {
  if (opacity < 0.01 || draw <= 0) return null;
  const xe = lerp(x1, x2, draw);
  const L = xe - x1;
  const dots: ReactNode[] = [];
  const step = 26;
  const off = (flow * 60) % step;
  for (let px = x1 + off; px < xe - 4; px += step)
    dots.push(<rect key={px} x={px} y={y - 4} width={12} height={8} rx={3} fill={READ} opacity={0.75} />);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x1 - 8} y={y - thick / 2 - 10} width={L + 16} height={thick + 20} rx={(thick + 20) / 2} fill={READ} opacity={0.18 * glow} />}
      <rect x={x1} y={y - thick / 2} width={L} height={thick} rx={thick / 2} fill="#13241a" stroke={READ_DEEP} strokeWidth={2} />
      <rect x={x1 + 6} y={y - thick / 2 + 4} width={Math.max(0, L - 12)} height={thick * 0.22} rx={thick * 0.11} fill="#ffffff" opacity={0.08} />
      {dots}
    </g>
  );
}

/** A clock ring that fills as `fill` goes 0..1. */
export function ClockRing({ x, y, r, fill, color = READ, opacity = 1 }: { x: number; y: number; r: number; fill: number; color?: string; opacity?: number }) {
  if (opacity < 0.01) return null;
  const a = clamp(fill) * Math.PI * 2;
  const large = a > Math.PI ? 1 : 0;
  const ex = x + r * Math.sin(a);
  const ey = y - r * Math.cos(a);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeOpacity={0.2} strokeWidth={r * 0.22} />
      {fill > 0.999 ? (
        <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={r * 0.22} />
      ) : fill > 0.001 ? (
        <path d={`M ${x} ${y - r} A ${r} ${r} 0 ${large} 1 ${ex} ${ey}`} fill="none" stroke={color} strokeWidth={r * 0.22} strokeLinecap="round" />
      ) : null}
      <line x1={x} y1={y} x2={x + r * 0.62 * Math.sin(a)} y2={y - r * 0.62 * Math.cos(a)} stroke={INK} strokeWidth={Math.max(2, r * 0.08)} strokeLinecap="round" />
      <circle cx={x} cy={y} r={Math.max(2, r * 0.1)} fill={INK} />
    </g>
  );
}

/** One token: a small rounded square with a highlight. */
export function Token({ x, y, s = 18, color = READ, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.25} fill={color} />
      <rect x={x - s / 2 + 2} y={y - s / 2 + 2} width={s - 4} height={s * 0.3} rx={s * 0.12} fill="#fff" opacity={0.25} />
    </g>
  );
}

// ───────────────────────── the cache ─────────────────────────

/** Fill for a cache cell: key cells cool grey-blue, value cells amber, brightness by its value 0..1. */
export const keyFill = (v: number) => mix('#1b2534', KEY, 0.25 + 0.75 * clamp(v));
export const valFill = (v: number) => mix('#2a1c08', VALUE, 0.25 + 0.75 * clamp(v));

// ───────────────────────── the four attack tags ─────────────────────────

export type Attack = 'cache' | 'batching' | 'speculation' | 'compression';
export const ATTACKS: Attack[] = ['cache', 'batching', 'speculation', 'compression'];

/** A small plain picture of each attack: a cache grid, lanes, a token strip, a smaller wall. Centred on x, y. */
export function AttackIcon({ kind, x, y, s = 1, opacity = 1 }: { kind: Attack; x: number; y: number; s?: number; opacity?: number }) {
  if (opacity < 0.01) return null;
  const parts: ReactNode[] = [];
  if (kind === 'cache') {
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 6; c++)
        parts.push(
          <rect key={`${r}-${c}`} x={-33 + c * 11 + (c >= 3 ? 4 : 0)} y={-22 + r * 11} width={9} height={9} rx={1.5} fill={c < 3 ? KEY : VALUE} opacity={0.55 + 0.45 * ((r * 3 + c) % 3) / 2} />,
        );
  } else if (kind === 'batching') {
    for (let r = 0; r < 5; r++)
      parts.push(<rect key={r} x={-34 + ((r * 13) % 20)} y={-22 + r * 9.5} width={48 - ((r * 13) % 20) + 20} height={7} rx={3.5} fill={STREAM[r * 3]} />);
  } else if (kind === 'speculation') {
    for (let c = 0; c < 5; c++)
      parts.push(<rect key={c} x={-36 + c * 15} y={-7} width={12} height={14} rx={3} fill={c < 4 ? (c < 3 ? GOOD : DRAFT) : WEIGHT_HI} opacity={c === 3 ? 0.6 : 1} />);
  } else {
    parts.push(<rect key="g" x={-30} y={-22} width={48} height={44} rx={3} fill="none" stroke={WEIGHT_HI} strokeOpacity={0.6} strokeDasharray="4 4" strokeWidth={1.5} />);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++) parts.push(<rect key={`${r}-${c}`} x={-30 + c * 9} y={-5 + r * 9} width={7} height={7} rx={1.5} fill={WEIGHT_HI} />);
  }
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {parts}
    </g>
  );
}

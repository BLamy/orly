// When Memory Matters: the recurring cast. The tape (slate ticks, one per message, oldest at the left), the probe
// (an amber tall tick in a ring), the recent thread (blue), the earlier evidence (violet), the gold set (a violet
// outlined card), and the green check / red cross. Every chapter draws them from here, so each keeps one shape,
// one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------
export const AMBER = '#e8a317'; // the probe (the book's accent, lifted for the dark stage)
export const AMBER_LIT = '#f7c955';
export const BLUE = '#5ea8ff'; // the recent thread
export const BLUE_DEEP = '#1d3f6e';
export const VIOLET = '#b38cff'; // earlier evidence, the gold set
export const VIOLET_DEEP = '#3d2a6b';
export const GREEN = '#34d399'; // verified, right
export const RED = '#fb7185'; // failed, withheld, trouble
export const SLATE = '#7f8da6'; // the tape
export const SLATE_DIM = '#3a4558';
export const SLATE_LIT = '#d4dcea';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';
export const CARD = 'var(--bp-panel, #0d1321)';

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** 0 → 1 between a and b */
export const span = (v: number, a: number, b: number): number => clamp((v - a) / (b - a));
/** progress of item i of n, from one channel running 0..1 */
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = clamp(u);
  return `#${pa.map((v, k) => Math.round(v + (pb[k] - v) * c).toString(16).padStart(2, '0')).join('')}`;
};
export const fmt = (n: number): string => Math.round(n).toLocaleString('en-US');

/** a repeatable 0..1 value for an integer */
export function hash(n: number): number {
  let h = (n | 0) * 374761393 + 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}
function valueNoise(x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i * 7919 + 13), hash((i + 1) * 7919 + 13), u);
}
/** How tall message m's tick is (0.2..1): a long message is a tall tick. */
export function tickH(m: number): number {
  return clamp(0.18 + 0.5 * valueNoise(m / 23) + 0.42 * Math.pow(hash(m), 1.6), 0.15, 1);
}

// ---------------------------------------------------------------------------
// Text with a dark halo so it reads on any of the reader's backgrounds.
// ---------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  italic = false,
  halo = true,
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
  mono?: boolean;
  italic?: boolean;
  halo?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      letterSpacing={spacing}
      opacity={Math.min(1, opacity)}
      style={halo ? { paintOrder: 'stroke', stroke: HALO, strokeWidth: size * 0.18, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** A rounded pill label. Width is estimated from the text. */
export function Tag({
  x,
  y,
  children,
  color = DIM,
  opacity = 1,
  anchor = 'middle',
  size = 22,
  dashed = false,
  mono = false,
}: {
  x: number;
  y: number;
  children: string;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  size?: number;
  dashed?: boolean;
  mono?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const w = children.length * size * (mono ? 0.62 : 0.54) + size * 1.2;
  const h = size * 1.6;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect
        x={x0}
        y={y - h / 2}
        width={w}
        height={h}
        rx={h / 2}
        fill={HALO}
        fillOpacity={0.9}
        stroke={color}
        strokeWidth={1.8}
        strokeDasharray={dashed ? '6 5' : undefined}
      />
      <text
        x={x0 + w / 2}
        y={y + size * 0.36}
        fontSize={size}
        fontFamily={mono ? MONO : UI}
        fontWeight={600}
        textAnchor="middle"
        fill={color}
      >
        {children}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Shared gradients. Each chapter mounts <CastDefs id=…/> once, with its own prefix.
// ---------------------------------------------------------------------------
export function CastDefs({ id }: { id: string }) {
  const glow = (name: string, c: string) => (
    <radialGradient id={`${id}-${name}`} key={name}>
      <stop offset="0%" stopColor={c} stopOpacity={0.55} />
      <stop offset="45%" stopColor={c} stopOpacity={0.18} />
      <stop offset="100%" stopColor={c} stopOpacity={0} />
    </radialGradient>
  );
  return (
    <defs>
      {glow('amber', AMBER)}
      {glow('violet', VIOLET)}
      {glow('blue', BLUE)}
      {glow('green', GREEN)}
      {glow('red', RED)}
      {glow('slate', SLATE_LIT)}
      <radialGradient id={`${id}-room`} cx="50%" cy="42%" r="65%">
        <stop offset="0%" stopColor="#9fb3d9" stopOpacity={0.07} />
        <stop offset="100%" stopColor="#9fb3d9" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.07} />
        <stop offset="100%" stopColor="#ffffff" stopOpacity={0.015} />
      </linearGradient>
    </defs>
  );
}

/** A soft light behind something; `name` is one of the CastDefs glows. */
export function Glow({ id, name, x, y, r, opacity = 1 }: { id: string; name: string; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-${name})`} opacity={Math.min(1, opacity)} />;
}

/** The faint light of the room, behind everything. */
export function Room({ id }: { id: string }) {
  return <rect x={0} y={0} width={1280} height={720} fill={`url(#${id}-room)`} />;
}

// ---------------------------------------------------------------------------
// The tape: one tick per message.
// ---------------------------------------------------------------------------
export interface TapeRun {
  /** first and last message index of this run (inclusive) */
  a: number;
  b: number;
  color: string;
  opacity?: number;
  width?: number;
  /** multiply tick height */
  grow?: number;
}

/**
 * Ticks for messages m0..m1 placed by `x(m)`. `scale` is pixels per message: the tape thins itself to about one
 * tick per `gap` pixels, fading the in-between ticks in as it is zoomed, so it never turns to a grey smear.
 * Each run is one <path>, so a tape of thousands of messages costs a handful of elements.
 */
export function Tape({
  x,
  y,
  amp,
  m0,
  m1,
  scale,
  runs,
  gap = 2.6,
  left = 30,
  right = 1250,
  opacity = 1,
}: {
  x: (m: number) => number;
  y: number;
  amp: number;
  m0: number;
  m1: number;
  scale: number;
  runs: TapeRun[];
  gap?: number;
  left?: number;
  right?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const q = gap / Math.max(scale, 1e-6);
  const S = Math.max(1, Math.pow(2, Math.ceil(Math.log2(Math.max(q, 1)))));
  const half = S / 2;
  const fine = S > 1 ? clamp(S / q - 1) : 0;
  const out: ReactNode[] = [];
  runs.forEach((r, ri) => {
    const a = Math.max(r.a, m0);
    const b = Math.min(r.b, m1);
    if (b < a) return;
    let main = '';
    let thin = '';
    const step = S > 1 ? half : 1;
    const start = Math.ceil(a / step) * step;
    for (let m = start; m <= b; m += step) {
      const px = x(m);
      if (px < left || px > right) continue;
      const h = amp * tickH(m) * (r.grow ?? 1);
      const seg = `M${px.toFixed(1)} ${(y - h).toFixed(1)}V${(y + h).toFixed(1)}`;
      if (S === 1 || m % S === 0) main += seg;
      else thin += seg;
    }
    const w = r.width ?? 1.6;
    const o = r.opacity ?? 1;
    if (main) out.push(<path key={`m${ri}`} d={main} stroke={r.color} strokeWidth={w} opacity={o} strokeLinecap="round" />);
    if (thin && fine > 0.02)
      out.push(<path key={`t${ri}`} d={thin} stroke={r.color} strokeWidth={w} opacity={o * fine} strokeLinecap="round" />);
  });
  return <g opacity={Math.min(1, opacity)}>{out}</g>;
}

/** The probe: a tall amber tick in a ring, with a soft glow. `u` 0..1 brings it in. */
export function Probe({
  id,
  x,
  y,
  amp,
  u = 1,
  ring = 1,
  color = AMBER,
}: {
  id: string;
  x: number;
  y: number;
  amp: number;
  u?: number;
  ring?: number;
  color?: string;
}) {
  if (u <= 0.01) return null;
  const h = amp * 1.35 * smooth(u);
  const r = amp * 1.05;
  const ru = clamp(ring);
  return (
    <g>
      <Glow id={id} name="amber" x={x} y={y} r={r * 2.6} opacity={u} />
      <line x1={x} y1={y - h} x2={x} y2={y + h} stroke={color} strokeWidth={3.2} strokeLinecap="round" opacity={clamp(u * 2)} />
      {ru > 0.01 && (
        <circle
          cx={x}
          cy={y}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={3}
          strokeDasharray={`${2 * Math.PI * r * ru} ${2 * Math.PI * r}`}
          transform={`rotate(-90 ${x} ${y})`}
          opacity={clamp(u * 2)}
        />
      )}
    </g>
  );
}

/** A single coloured tick standing out on the tape (recent thread, earlier evidence). */
export function Tick({ x, y, amp, color, u = 1, width = 3 }: { x: number; y: number; amp: number; color: string; u?: number; width?: number }) {
  if (u <= 0.01) return null;
  return <line x1={x} y1={y - amp} x2={x} y2={y + amp} stroke={color} strokeWidth={width} strokeLinecap="round" opacity={Math.min(1, u)} />;
}

// ---------------------------------------------------------------------------
// Marks
// ---------------------------------------------------------------------------
/** Solid green check (verified) or red cross (failed / withheld). */
export function Mark({ x, y, r = 18, kind, u = 1 }: { x: number; y: number; r?: number; kind: 'check' | 'cross'; u?: number }) {
  if (u <= 0.01) return null;
  const c = kind === 'check' ? GREEN : RED;
  const s = 0.6 + 0.4 * clamp(u);
  const d =
    kind === 'check'
      ? `M${-r * 0.45} ${r * 0.02}L${-r * 0.12} ${r * 0.34}L${r * 0.5} ${-r * 0.36}`
      : `M${-r * 0.36} ${-r * 0.36}L${r * 0.36} ${r * 0.36}M${r * 0.36} ${-r * 0.36}L${-r * 0.36} ${r * 0.36}`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={Math.min(1, u)}>
      <circle r={r} fill={c} />
      <path d={d} stroke={HALO} strokeWidth={r * 0.22} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** A padlock: something kept from the system. */
export function Lock({ x, y, s = 1, color = RED, u = 1 }: { x: number; y: number; s?: number; color?: string; u?: number }) {
  if (u <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={Math.min(1, u)}>
      <path d="M-9 -4 V-11 A9 9 0 0 1 9 -11 V-4" fill="none" stroke={color} strokeWidth={4} />
      <rect x={-14} y={-5} width={28} height={22} rx={4} fill={color} />
      <circle cx={0} cy={5} r={3} fill={HALO} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------
/** A card: dark, softly shaded, with an outline in its role colour. Dashed means made up, never data. */
export function Card({
  id,
  x,
  y,
  w,
  h,
  color = SLATE,
  dashed = false,
  opacity = 1,
  fill = true,
  stroke = 2,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  dashed?: boolean;
  opacity?: number;
  fill?: boolean;
  stroke?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      {fill && <rect x={x} y={y} width={w} height={h} rx={14} fill={CARD} fillOpacity={0.94} />}
      {fill && <rect x={x} y={y} width={w} height={h} rx={14} fill={`url(#${id}-card)`} />}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={dashed ? '9 7' : undefined}
      />
      {children}
    </g>
  );
}

/** Grey bars where words would be: the books never show real message text. */
export function Bars({
  x,
  y,
  w,
  rows,
  seed = 1,
  gap = 16,
  color = SLATE,
  opacity = 0.75,
  thick = 7,
}: {
  x: number;
  y: number;
  w: number;
  rows: number;
  seed?: number;
  gap?: number;
  color?: string;
  opacity?: number;
  thick?: number;
}) {
  let d = '';
  for (let r = 0; r < rows; r++) {
    let cx = x;
    const end = x + w * (r === rows - 1 ? 0.35 + 0.4 * hash(seed * 31 + r) : 1);
    let k = 0;
    while (cx < end - 8) {
      const len = 14 + 34 * hash(seed * 977 + r * 53 + k);
      const e = Math.min(end, cx + len);
      d += `M${cx.toFixed(1)} ${(y + r * gap).toFixed(1)}H${e.toFixed(1)}`;
      cx = e + 8;
      k++;
    }
  }
  return <path d={d} stroke={color} strokeWidth={thick} strokeLinecap="round" opacity={opacity} />;
}

/** A gentle curve from one point to another, bowing by `bow` (negative bows up). */
export function arc(x1: number, y1: number, x2: number, y2: number, bow: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${(mx + nx * bow).toFixed(1)} ${(my + ny * bow).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** Points on a quadratic curve, for something travelling along an arc. */
export function arcAt(x1: number, y1: number, x2: number, y2: number, bow: number, u: number): { x: number; y: number } {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / len) * bow;
  const cy = my + (dx / len) * bow;
  const a = (1 - u) * (1 - u);
  const b = 2 * (1 - u) * u;
  const c = u * u;
  return { x: a * x1 + b * cx + c * x2, y: a * y1 + b * cy + c * y2 };
}

/** Dots as one path: thousands of them for the price of one element. */
export function dotsPath(pts: { x: number; y: number; r: number }[]): string {
  let d = '';
  for (const p of pts) {
    if (p.r <= 0.05) continue;
    d += `M${(p.x - p.r).toFixed(1)} ${p.y.toFixed(1)}a${p.r.toFixed(2)} ${p.r.toFixed(2)} 0 1 0 ${(2 * p.r).toFixed(2)} 0a${p.r.toFixed(2)} ${p.r.toFixed(2)} 0 1 0 ${(-2 * p.r).toFixed(2)} 0`;
  }
  return d;
}

/** Draw a path on: dash it to `u` of its rough length. */
export function drawDash(u: number, len: number): { strokeDasharray: string; strokeDashoffset: number } {
  return { strokeDasharray: `${len} ${len}`, strokeDashoffset: len * (1 - clamp(u)) };
}

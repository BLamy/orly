// Transformers: the recurring cast.
// A token is a cream chip with a dark word. A vector is a row of thin vertical bars on a baseline: teal above,
// red below. Attention is an orange arc between chips, thicker for a bigger weight. An edit is a green bar
// stacked on a vector bar. A candidate next word is a violet bar. Orange is kept for what the model attends to
// or chooses; red is trouble; green is right.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ───────────────────────────────────────────────────────────────
export const INK = '#f2ead8'; // near-white cream text
export const SOFT = '#cfc6b2';
export const DIM = '#9a9384';
export const CHIP = '#f2ead8';
export const CHIP_INK = '#1c1915';
export const POS = '#35b8b0';
export const NEG = '#e0584c';
export const ATTN = '#e07b1a';
export const ATTN_HI = '#ffa64d';
export const EDIT = '#6fcf6f';
export const WORDBAR = '#8a7cf0';
export const RIGHT = '#6fcf6f';
export const TROUBLE = '#e0584c';
export const GOLD = '#f2c14e';
export const SKY = '#5ec2e8';
export const LILAC = '#c3a6f0';
export const ROSE = '#f08aa6';
export const HALO = '#0a0d14';
export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const serif = colors.font.math;

// the three heads of chapter 3, and the three waves of chapter 2
export const HEAD_COLORS = [SKY, ATTN, LILAC] as const;

// ── small maths ───────────────────────────────────────────────────────────
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1): number => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number): number => Math.sin(Math.PI * clamp01(u));
export function mix(a: string, b: string, u: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
export const dot = (a: readonly number[], b: readonly number[]): number => a.reduce((s, v, i) => s + v * b[i], 0);
export const norm = (v: readonly number[]): number => Math.sqrt(dot(v, v));

// ── shared gradients ──────────────────────────────────────────────────────
/** Put once in each chapter's SVG; `id` is unique to the book and chapter. */
export function Defs({ id, children }: { id: string; children?: ReactNode }) {
  return (
    <defs>
      <linearGradient id={`${id}-chip`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fffaf0" />
        <stop offset="0.55" stopColor="#f2ead8" />
        <stop offset="1" stopColor="#ddd1b6" />
      </linearGradient>
      <linearGradient id={`${id}-pos`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#7ee6de" />
        <stop offset="0.35" stopColor="#3fc4bb" />
        <stop offset="1" stopColor="#23857f" />
      </linearGradient>
      <linearGradient id={`${id}-neg`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ff9a8e" />
        <stop offset="0.35" stopColor="#e8645a" />
        <stop offset="1" stopColor="#a93a31" />
      </linearGradient>
      <linearGradient id={`${id}-edit`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#b4f5a8" />
        <stop offset="0.35" stopColor="#74d874" />
        <stop offset="1" stopColor="#3f9a45" />
      </linearGradient>
      <linearGradient id={`${id}-word`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#bdb3ff" />
        <stop offset="0.35" stopColor="#8f82f4" />
        <stop offset="1" stopColor="#5b4fc0" />
      </linearGradient>
      <linearGradient id={`${id}-pick`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffc27a" />
        <stop offset="0.35" stopColor="#f08a2a" />
        <stop offset="1" stopColor="#b25a0c" />
      </linearGradient>
      <radialGradient id={`${id}-glowO`}>
        <stop offset="0" stopColor={ATTN} stopOpacity="0.55" />
        <stop offset="0.45" stopColor={ATTN} stopOpacity="0.18" />
        <stop offset="1" stopColor={ATTN} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowC`}>
        <stop offset="0" stopColor={INK} stopOpacity="0.35" />
        <stop offset="0.5" stopColor={INK} stopOpacity="0.1" />
        <stop offset="1" stopColor={INK} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-vignette`} cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.05" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      {children}
    </defs>
  );
}

/** A soft pool of light behind the hero, so it doesn't float in a flat void. */
export function Pool({ id, x, y, rx, ry, opacity = 1 }: { id: string; x: number; y: number; rx: number; ry: number; opacity?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id}-vignette)`} opacity={opacity} />;
}

/** Soft round glow, orange or cream. */
export function Glow({ id, x, y, r, warm = true, opacity = 1 }: { id: string; x: number; y: number; r: number; warm?: boolean; opacity?: number }) {
  if (opacity <= 0.001 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-${warm ? 'glowO' : 'glowC'})`} opacity={opacity} />;
}

// ── text ──────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  family = ui,
  halo = true,
  italic = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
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
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={family}
      fontStyle={italic ? 'italic' : undefined}
      opacity={opacity}
      dominantBaseline="middle"
      stroke={halo ? HALO : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      strokeOpacity={halo ? 0.75 : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

// ── the token chip ────────────────────────────────────────────────────────
export function Chip({
  id,
  x,
  y,
  word,
  w = 150,
  h = 70,
  fs,
  opacity = 1,
  rot = 0,
  glow = 0,
  scale = 1,
  ink = CHIP_INK,
}: {
  id: string;
  x: number;
  y: number;
  word: string;
  w?: number;
  h?: number;
  fs?: number;
  opacity?: number;
  rot?: number;
  glow?: number;
  scale?: number;
  ink?: string;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const size = fs ?? h * 0.52;
  const r = Math.min(14, h * 0.22);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      {glow > 0.01 && <Glow id={id} x={0} y={0} r={w * 0.95} opacity={glow} />}
      <ellipse cx={0} cy={h * 0.62} rx={w * 0.5} ry={h * 0.12} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2 + 5} width={w} height={h} rx={r} fill="#a89a7a" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} fill={`url(#${id}-chip)`} />
      <rect x={-w / 2 + 2} y={-h / 2 + 2} width={w - 4} height={h * 0.3} rx={r - 2} fill="#fff" opacity={0.25} />
      {glow > 0.01 && (
        <rect x={-w / 2 - 3} y={-h / 2 - 3} width={w + 6} height={h + 6} rx={r + 3} fill="none" stroke={ATTN} strokeWidth={4} opacity={glow} />
      )}
      <text
        x={0}
        y={1}
        fontSize={size}
        fontWeight={700}
        fontFamily={ui}
        fill={ink}
        textAnchor="middle"
        dominantBaseline="middle"
      >
        {word}
      </text>
    </g>
  );
}

// ── the vector: a row of thin vertical bars on a baseline ─────────────────
export interface BarsProps {
  id: string;
  /** centre of the row, and the baseline */
  x: number;
  y: number;
  values: readonly number[];
  /** px per unit */
  unit: number;
  pitch?: number;
  bw?: number;
  opacity?: number;
  /** how far each bar has grown, 0..1 */
  grow?: number;
  baseline?: boolean;
  /** override fill for every bar (e.g. a gradient url) */
  fill?: string;
}
export function Bars({ id, x, y, values, unit, pitch = 30, bw = 20, opacity = 1, grow = 1, baseline = true, fill }: BarsProps) {
  if (opacity <= 0.01) return null;
  const n = values.length;
  const x0 = x - ((n - 1) * pitch) / 2;
  return (
    <g opacity={opacity}>
      {baseline && (
        <line
          x1={x0 - pitch * 0.5}
          x2={x0 + (n - 1) * pitch + pitch * 0.5}
          y1={y}
          y2={y}
          stroke={INK}
          strokeOpacity={0.55}
          strokeWidth={2}
          strokeLinecap="round"
        />
      )}
      {values.map((v, i) => {
        const h = v * unit * grow;
        const bx = x0 + i * pitch - bw / 2;
        const top = h >= 0 ? y - h : y;
        const hh = Math.abs(h);
        if (hh < 0.4) return null;
        return (
          <g key={i}>
            <rect
              x={bx}
              y={top}
              width={bw}
              height={hh}
              rx={Math.min(3, bw / 4, hh / 2)}
              fill={fill ?? `url(#${id}-${v >= 0 ? 'pos' : 'neg'})`}
            />
            <rect
              x={bx}
              y={h >= 0 ? top : top + hh - 2}
              width={bw}
              height={Math.min(2, hh)}
              fill="#fff"
              opacity={0.45}
            />
          </g>
        );
      })}
    </g>
  );
}

/** x position of bar i in a Bars row */
export const barX = (x: number, n: number, pitch: number, i: number): number => x - ((n - 1) * pitch) / 2 + i * pitch;

// ── the attention arc ─────────────────────────────────────────────────────
/** An arc from (x1, y) to (x2, y) bowing up by h (down if h < 0). `w` is the stroke width. */
export function arcPath(x1: number, x2: number, y: number, h: number): string {
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y} Q ${mx} ${y - h * 2} ${x2} ${y}`;
}
export function Arc({
  x1,
  x2,
  y,
  h,
  w,
  color = ATTN,
  opacity = 1,
  progress = 1,
  head = true,
}: {
  x1: number;
  x2: number;
  y: number;
  h: number;
  w: number;
  color?: string;
  opacity?: number;
  progress?: number;
  head?: boolean;
}) {
  if (opacity <= 0.01 || progress <= 0.001 || w <= 0.05) return null;
  const d = arcPath(x1, x2, y, h);
  const p = clamp01(progress);
  // tip point and tangent at parameter p
  const mx = (x1 + x2) / 2;
  const cyq = y - h * 2;
  const bx = (t: number) => (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
  const by = (t: number) => (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cyq + t * t * y;
  // the curve's length, for the draw-on
  let len = 0;
  for (let k = 1; k <= 16; k++) len += Math.hypot(bx(k / 16) - bx((k - 1) / 16), by(k / 16) - by((k - 1) / 16));
  len += 2;
  const tx = bx(p);
  const ty = by(p);
  const dx = tx - bx(Math.max(0, p - 0.02));
  const dy = ty - by(Math.max(0, p - 0.02));
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  const hs = 5 + w * 1.6;
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={color} strokeOpacity={0.22} strokeWidth={w + 8} strokeLinecap="round" strokeDasharray={`${len * p} ${len * 2}`} />
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={`${len * p} ${len * 2}`} />
      {head && p > 0.6 && (
        <path
          d={`M ${hs * 0.4} 0 L ${-hs} ${-hs * 0.7} L ${-hs} ${hs * 0.7} Z`}
          fill={color}
          transform={`translate(${tx} ${ty}) rotate(${ang})`}
          opacity={clamp01((p - 0.6) * 4)}
        />
      )}
    </g>
  );
}

/** A straight arrow from (x1,y1) to (x2,y2), drawn to fraction p. */
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  color = INK,
  w = 4,
  p = 1,
  opacity = 1,
  glow = 0,
  dash,
  headSize,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  w?: number;
  p?: number;
  opacity?: number;
  glow?: number;
  dash?: string;
  headSize?: number;
}) {
  if (opacity <= 0.01 || p <= 0.001) return null;
  const q = clamp01(p);
  const ex = lerp(x1, x2, q);
  const ey = lerp(y1, y2, q);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hs = headSize ?? 8 + w * 2;
  const bx = ex - Math.cos(ang) * hs * 0.8;
  const by = ey - Math.sin(ang) * hs * 0.8;
  const deg = (ang * 180) / Math.PI;
  return (
    <g opacity={opacity}>
      {glow > 0 && <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeOpacity={0.25 * glow} strokeWidth={w + 12} strokeLinecap="round" />}
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} />
      <path d={`M ${hs * 0.25} 0 L ${-hs} ${-hs * 0.62} L ${-hs * 0.7} 0 L ${-hs} ${hs * 0.62} Z`} fill={color} transform={`translate(${ex} ${ey}) rotate(${deg})`} />
    </g>
  );
}

// ── the word bar (chapter 5, and its thumbnail) ───────────────────────────
export function WordBar({
  id,
  x,
  base,
  h,
  w,
  pick = 0,
  opacity = 1,
}: {
  id: string;
  x: number;
  base: number;
  h: number;
  w: number;
  pick?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const hh = Math.max(0, h);
  return (
    <g opacity={opacity}>
      {hh > 0.5 && (
        <>
          <rect x={x - w / 2} y={base - hh} width={w} height={hh} rx={Math.min(5, hh / 2)} fill={`url(#${id}-word)`} />
          {pick > 0.01 && (
            <rect x={x - w / 2} y={base - hh} width={w} height={hh} rx={Math.min(5, hh / 2)} fill={`url(#${id}-pick)`} opacity={pick} />
          )}
          <rect x={x - w / 2} y={base - hh} width={w} height={Math.min(3, hh)} rx={1.5} fill="#fff" opacity={0.5} />
        </>
      )}
    </g>
  );
}

/** A little pencil, for the editors of chapter 4. */
export function Pencil({ x, y, s = 1, opacity = 1, color = EDIT }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(-40) scale(${s})`} opacity={opacity}>
      <rect x={-6} y={-26} width={12} height={36} rx={2} fill={color} />
      <rect x={-6} y={-30} width={12} height={6} rx={2} fill={ROSE} />
      <path d="M -6 10 L 6 10 L 0 22 Z" fill="#e9d3a8" />
      <path d="M -2 18 L 2 18 L 0 22 Z" fill={CHIP_INK} />
    </g>
  );
}

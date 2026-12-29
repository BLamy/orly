// The Three Anchors: the recurring cast. The model (a thick teal block with its weights as little tiles inside), task
// cards (white), the three anchors as ropes (amber = data/replay, violet = function/distillation, coral = weight/SI),
// the adapter slot (bright cyan), and the small helpers every chapter uses to place words and time things.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const SOFT = '#c3cedd'; // secondary words that still read on brown or green
export const DIM = '#7d8aa0';
export const MODEL = '#198a8a';
export const MODEL_LIT = '#3fc6c0';
export const MODEL_DEEP = '#0c4747';
export const CARD = '#f2f2ee';
export const DATA = '#e8a33d'; // replay, the data anchor
export const FUNC = '#8a6fe0'; // distillation, the function anchor
export const FUNC_LIT = '#ab96f2';
export const WEIGHT = '#e8645a'; // Synaptic Intelligence, the weight anchor
export const WEIGHT_LIT = '#f28b82';
export const SLOT = '#5ad1c9'; // the adapter slot
export const TROUBLE = '#f43f5e';
export const RIGHT = '#34d399';
export const ICE = '#a9c7dd'; // the frozen copy
export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const math = colors.font.math;

export const ANCHORS = [
  { key: 'data', name: 'data', color: DATA, lit: '#f3bd68' },
  { key: 'function', name: 'function', color: FUNC, lit: FUNC_LIT },
  { key: 'weights', name: 'weights', color: WEIGHT, lit: WEIGHT_LIT },
] as const;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) =>
  clamp01((p * (n + spread - 1) - i) / spread);
export const smooth = (u: number) => {
  const k = clamp01(u);
  return k * k * (3 - 2 * k);
};

function hex(c: string): [number, number, number] {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
/** mix two #rrggbb colours */
export function mix(a: string, b: string, u: number): string {
  const A = hex(a);
  const B = hex(b);
  const k = clamp01(u);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
export const shade = (c: string, k: number) => mix(c, '#05070c', k);
export const tint = (c: string, k: number) => mix(c, '#ffffff', k);
export function rgba(c: string, a: number): string {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}

// ── text ───────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  halo = true,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  font?: string;
  halo?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={opacity}
      letterSpacing={spacing}
      stroke={halo ? 'rgba(6,8,12,0.85)' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.14) : undefined}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

/** A small rounded stamp that says the values beside it are made up. */
export function ExampleTag({ x, y, text = 'an example', opacity = 1, anchor = 'start' }: { x: number; y: number; text?: string; opacity?: number; anchor?: 'start' | 'middle' | 'end' }) {
  if (opacity <= 0.003) return null;
  const w = text.length * 11 + 26;
  const left = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={opacity}>
      <rect x={left} y={y - 17} width={w} height={34} rx={17} fill="rgba(10,14,22,0.7)" stroke={DIM} strokeWidth={1.5} strokeDasharray="5 4" />
      <Txt x={left + w / 2} y={y + 1} size={20} color={SOFT} weight={600} halo={false}>
        {text}
      </Txt>
    </g>
  );
}

// ── shared defs ────────────────────────────────────────────────────────────
/** Gradients every chapter uses. Render once per chapter with its own id prefix. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#25a9a4" />
        <stop offset="0.55" stopColor={MODEL} />
        <stop offset="1" stopColor="#0f5656" />
      </linearGradient>
      <linearGradient id={`${id}-ice`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#5d7a90" />
        <stop offset="1" stopColor="#2a3b4a" />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.34" />
        <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.06" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
      </linearGradient>
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={MODEL_LIT} stopOpacity="0.4" />
        <stop offset="0.55" stopColor={MODEL_LIT} stopOpacity="0.1" />
        <stop offset="1" stopColor={MODEL_LIT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-pool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#7dd3fc" stopOpacity="0.09" />
        <stop offset="1" stopColor="#7dd3fc" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#dcdcd4" />
      </linearGradient>
    </defs>
  );
}

/** A soft pool of light under the hero so the stage never reads as an empty void. */
export function Pool({ id, x, y, r, opacity = 1 }: { id: string; x: number; y: number; r: number; opacity?: number }) {
  return <ellipse cx={x} cy={y} rx={r} ry={r * 0.62} fill={`url(#${id}-pool)`} opacity={opacity} />;
}

/** Glow: a radial teal (or any) halo. */
export function Glow({ id, x, y, r, opacity = 1 }: { id: string; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-glow)`} opacity={opacity} />;
}

// ── the model ──────────────────────────────────────────────────────────────
/** Weight tiles inside the model: deterministic gentle variation, so it reads as a texture of numbers. */
export const TILE_SEED = Array.from({ length: 200 }, (_, i) => {
  const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
});

export function ModelBlock({
  id,
  x,
  y,
  w,
  h,
  opacity = 1,
  glow = 0,
  label = 'MODEL',
  labelSize = 34,
  cols = 8,
  rows = 4,
  tile,
  ghost = false,
  depth = 14,
  breathe = 0,
}: {
  id: string;
  /** centre */
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  glow?: number;
  label?: string;
  labelSize?: number;
  cols?: number;
  rows?: number;
  /** colour and offset of tile i: lets a chapter recolour or shove the weights */
  tile?: (i: number, c: number, r: number) => { color?: string; dx?: number; dy?: number; op?: number; s?: number } | null;
  ghost?: boolean;
  depth?: number;
  /** 0..1 shimmer phase for the tiles */
  breathe?: number;
}) {
  if (opacity <= 0.003) return null;
  const left = x - w / 2;
  const top = y - h / 2;
  const rx = Math.min(30, h * 0.16);
  const pad = Math.min(26, h * 0.16, w * 0.1);
  const labelH = label ? labelSize + 18 : 0;
  const gw = Math.max(1, w - pad * 2);
  const gh = Math.max(1, h - pad * 2 - labelH);
  const cw = gw / cols;
  const ch = gh / rows;
  const ts = Math.min(cw, ch) * 0.72;
  const tiles: ReactNode[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const t = tile?.(i, c, r);
      if (t === null) continue;
      const seed = TILE_SEED[i % TILE_SEED.length];
      const shimmer = 0.5 + 0.5 * Math.sin((breathe + seed) * Math.PI * 2);
      const base = ghost ? mix('#6f8ea6', '#b9d2e4', seed) : mix('#2fb9b1', '#a7f3eb', seed * 0.7 + shimmer * 0.3);
      const s = ts * (t?.s ?? 1);
      const cx = left + pad + cw * (c + 0.5) + (t?.dx ?? 0);
      const cy = top + pad + labelH + ch * (r + 0.5) + (t?.dy ?? 0);
      tiles.push(
        <rect
          key={i}
          x={cx - s / 2}
          y={cy - s / 2}
          width={s}
          height={s}
          rx={s * 0.18}
          fill={t?.color ?? base}
          opacity={(t?.op ?? 1) * (ghost ? 0.55 : 0.5 + 0.3 * seed)}
        />,
      );
    }
  return (
    <g opacity={opacity}>
      {glow > 0.003 && <circle cx={x} cy={y} r={Math.max(w, h) * 0.85} fill={`url(#${id}-glow)`} opacity={glow} />}
      <rect x={left + depth * 0.6} y={top + depth} width={w} height={h} rx={rx} fill={ghost ? '#1b2632' : MODEL_DEEP} />
      <rect x={left} y={top} width={w} height={h} rx={rx} fill={ghost ? `url(#${id}-ice)` : `url(#${id}-face)`} />
      <rect x={left} y={top} width={w} height={h} rx={rx} fill={`url(#${id}-sheen)`} />
      <rect
        x={left + 1.5}
        y={top + 1.5}
        width={w - 3}
        height={h - 3}
        rx={rx - 1}
        fill="none"
        stroke={ghost ? '#c7dcea' : '#8ff0e8'}
        strokeOpacity={ghost ? 0.45 : 0.55 + glow * 0.4}
        strokeWidth={2.5}
      />
      {tiles}
      {label && (
        <Txt x={x} y={top + pad + labelSize * 0.55} size={labelSize} weight={800} spacing={4} color={ghost ? '#dbe9f3' : '#effffd'} halo={false}>
          {label}
        </Txt>
      )}
    </g>
  );
}

/** A small snowflake: the frozen copy. */
export function Snowflake({ x, y, r, color = '#e4f1fb', opacity = 1 }: { x: number; y: number; r: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  const arms = [0, 60, 120];
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity} stroke={color} strokeWidth={Math.max(2, r * 0.13)} strokeLinecap="round" fill="none">
      {arms.map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <line x1={-r} y1={0} x2={r} y2={0} />
          <path d={`M${r * 0.55},${-r * 0.25} L${r * 0.75},0 L${r * 0.55},${r * 0.25} M${-r * 0.55},${-r * 0.25} L${-r * 0.75},0 L${-r * 0.55},${r * 0.25}`} />
        </g>
      ))}
    </g>
  );
}

// ── task cards ─────────────────────────────────────────────────────────────
export function Card({
  id,
  x,
  y,
  w,
  h,
  opacity = 1,
  dim = 0,
  stroke,
  children,
  rot = 0,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  /** 0 bright white … 1 a dark sealed box */
  dim?: number;
  stroke?: string;
  children?: ReactNode;
  rot?: number;
}) {
  if (opacity <= 0.003) return null;
  const rx = Math.min(10, w * 0.18);
  return (
    <g opacity={opacity} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>
      <rect x={x - w / 2 + 2} y={y - h / 2 + 4} width={w} height={h} rx={rx} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={rx} fill={dim > 0.5 ? mix('#dcdcd4', '#323a47', dim) : `url(#${id}-card)`} opacity={1} />
      {dim > 0 && dim <= 0.5 && <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={rx} fill="#323a47" opacity={dim * 2 * 0.9} />}
      {stroke && <rect x={x - w / 2 - 3} y={y - h / 2 - 3} width={w + 6} height={h + 6} rx={rx + 3} fill="none" stroke={stroke} strokeWidth={3} />}
      {children}
    </g>
  );
}

// ── anchors ────────────────────────────────────────────────────────────────
/** A rope from a to b that sags by `sag`, drawn on `progress` 0..1, with a twisted highlight. */
export function ropePath(a: [number, number], b: [number, number], sag: number): string {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2 + sag;
  return `M${a[0]},${a[1]} Q${mx},${my} ${b[0]},${b[1]}`;
}
export function Rope({
  a,
  b,
  sag = 30,
  color,
  progress = 1,
  width = 9,
  opacity = 1,
  phase = 0,
}: {
  a: [number, number];
  b: [number, number];
  sag?: number;
  color: string;
  progress?: number;
  width?: number;
  opacity?: number;
  phase?: number;
}) {
  if (opacity <= 0.003 || progress <= 0.001) return null;
  const d = ropePath(a, b, sag);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.abs(sag) * 0.8 + 10;
  const shown = len * clamp01(progress);
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round">
      <path d={d} stroke={shade(color, 0.55)} strokeWidth={width + 4} strokeDasharray={`${shown} ${len * 2}`} />
      <path d={d} stroke={color} strokeWidth={width} strokeDasharray={`${shown} ${len * 2}`} />
      <path
        d={d}
        stroke={tint(color, 0.45)}
        strokeWidth={width * 0.4}
        strokeDasharray={`${width * 0.9} ${width * 0.9}`}
        strokeDashoffset={-phase * width * 1.8}
        opacity={0.75 * clamp01(progress * 4 - 3)}
      />
    </g>
  );
}

/** A tape reel: the data anchor's icon. */
export function Reel({ x, y, r, color = DATA, turn = 0, opacity = 1 }: { x: number; y: number; r: number; color?: string; turn?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <circle r={r} fill={shade(color, 0.6)} stroke={color} strokeWidth={3} />
      <circle r={r * 0.62} fill={shade(color, 0.25)} />
      <g transform={`rotate(${turn * 360})`}>
        {[0, 120, 240].map((a) => (
          <circle key={a} cx={Math.cos((a * Math.PI) / 180) * r * 0.36} cy={Math.sin((a * Math.PI) / 180) * r * 0.36} r={r * 0.15} fill={shade(color, 0.7)} />
        ))}
      </g>
      <circle r={r * 0.12} fill={tint(color, 0.5)} />
    </g>
  );
}

/** A tiny bar chart of next-word chances: the function anchor's icon. */
export function ChanceBars({ x, y, w, h, values, color = FUNC, opacity = 1, gap = 0.25 }: { x: number; y: number; w: number; h: number; values: number[]; color?: string; opacity?: number; gap?: number }) {
  if (opacity <= 0.003) return null;
  const bw = w / values.length;
  return (
    <g opacity={opacity}>
      {values.map((v, i) => (
        <rect key={i} x={x + i * bw + (bw * gap) / 2} y={y - v * h} width={bw * (1 - gap)} height={Math.max(0.5, v * h)} rx={Math.min(3, bw * 0.2)} fill={color} />
      ))}
    </g>
  );
}

/** A coil spring from a to b with `coils` turns: the weight anchor's icon. */
export function springPath(a: [number, number], b: [number, number], coils: number, amp: number): string {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const lead = Math.min(10, len * 0.12);
  const pts: string[] = [`M${a[0]},${a[1]}`, `L${a[0] + ux * lead},${a[1] + uy * lead}`];
  const n = coils * 2;
  for (let i = 0; i <= n; i++) {
    const u = lead + ((len - lead * 2) * i) / n;
    const side = i === 0 || i === n ? 0 : i % 2 ? 1 : -1;
    pts.push(`L${a[0] + ux * u + nx * amp * side},${a[1] + uy * u + ny * amp * side}`);
  }
  pts.push(`L${b[0]},${b[1]}`);
  return pts.join(' ');
}
export function Spring({ a, b, coils = 6, amp = 9, width = 3, color = WEIGHT, opacity = 1 }: { a: [number, number]; b: [number, number]; coils?: number; amp?: number; width?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return <path d={springPath(a, b, coils, amp)} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" opacity={opacity} />;
}

// ── the adapter slot ───────────────────────────────────────────────────────
/** Thin tall rounded slot. `fill` 0 = outlined and empty, 1 = filled bright; `fillColor` for a task's stripe. */
export function Slot({ x, y, w, h, fill = 0, fillColor = SLOT, opacity = 1, glow = 0, children }: { x: number; y: number; w: number; h: number; fill?: number; fillColor?: string; opacity?: number; glow?: number; children?: ReactNode }) {
  if (opacity <= 0.003) return null;
  const r = Math.min(w / 2, 14);
  return (
    <g opacity={opacity}>
      {glow > 0.003 && <rect x={x - w / 2 - 10} y={y - h / 2 - 10} width={w + 20} height={h + 20} rx={r + 10} fill={SLOT} opacity={glow * 0.18} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill="rgba(8,14,20,0.75)" stroke={SLOT} strokeWidth={3} />
      {fill > 0.003 && <rect x={x - w / 2 + 5} y={y + h / 2 - 5 - (h - 10) * clamp01(fill)} width={w - 10} height={(h - 10) * clamp01(fill)} rx={r - 4} fill={fillColor} opacity={0.92} />}
      {children}
    </g>
  );
}

/** A cross for "no". */
export function Cross({ x, y, r, color = TROUBLE, width = 6, opacity = 1 }: { x: number; y: number; r: number; color?: string; width?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x + r} y2={y + r} />
      <line x1={x + r} y1={y - r} x2={x - r} y2={y + r} />
    </g>
  );
}

/** Horizontal brace from x1 to x2 at y, pointing up (dir -1) or down (dir 1). */
export function BraceH({ x1, x2, y, dir = -1, color = SOFT, opacity = 1, width = 3 }: { x1: number; x2: number; y: number; dir?: 1 | -1; color?: string; opacity?: number; width?: number }) {
  if (opacity <= 0.003) return null;
  const m = (x1 + x2) / 2;
  const k = 12 * dir;
  return (
    <path
      d={`M${x1},${y} Q${x1},${y + k} ${x1 + 14},${y + k} L${m - 10},${y + k} Q${m},${y + k} ${m},${y + k * 2} Q${m},${y + k} ${m + 10},${y + k} L${x2 - 14},${y + k} Q${x2},${y + k} ${x2},${y}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      opacity={opacity}
      strokeLinecap="round"
    />
  );
}

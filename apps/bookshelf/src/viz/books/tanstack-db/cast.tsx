// TanStack DB: the recurring cast. The store (a thick magenta glass box), a row (a white card; synced = solid edge,
// optimistic = dashed pink edge), the backend (a grey server tower), a request (a blue dot), a delta (a glowing yellow
// chip) and a transaction (a pill with its state word).
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const MAG = '#e0489f'; // the store's rim (brighter cut of the book's #b0277a so it holds on dark)
export const MAG_DEEP = '#b0277a';
export const PINK = '#f9a8d4'; // optimistic edge
export const CARD = '#f5f3ef';
export const CARD_INK = '#1c2030';
export const CARD_LINE = '#b9bfcc';
export const SERVER = '#8a94a6';
export const BLUE = '#5b9cff'; // a request
export const DELTA = '#facc15'; // a delta chip
export const GREEN = '#34d399'; // right / completed
export const RED = '#fb7185'; // trouble / failed
export const INK = '#eef1f6';
export const DIM = '#9aa6b8';
export const SHADOW = '#05070c';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** Item i of n driven by one channel p in 0..1; each takes `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.4) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
export const pathD = (pts: Pt[]) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') : '';
/** A point on a quadratic curve a → c → b. */
export const quad = (a: Pt, c: Pt, b: Pt, t: number): Pt => {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
};
/** A breathing 0..1 value from a steadily rising clock. */
export const breathe = (clock: number, period = 2.4, phase = 0) =>
  0.5 + 0.5 * Math.sin(((clock + phase) / period) * Math.PI * 2);

// ───────────────────────── defs ─────────────────────────
/** Gradients shared by the cast. `p` is the chapter's id prefix, e.g. `tanstack-db-1`. */
export function CastDefs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient id={`${p}-store`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a1630" stopOpacity="0.95" />
        <stop offset="1" stopColor="#1a0c18" stopOpacity="0.95" />
      </linearGradient>
      <radialGradient id={`${p}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={MAG} stopOpacity="0.45" />
        <stop offset="1" stopColor={MAG} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${p}-yglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={DELTA} stopOpacity="0.7" />
        <stop offset="1" stopColor={DELTA} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${p}-bglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={BLUE} stopOpacity="0.8" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${p}-server`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4a5262" />
        <stop offset="0.55" stopColor="#363d4b" />
        <stop offset="1" stopColor="#262b36" />
      </linearGradient>
      <linearGradient id={`${p}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#e6e3dd" />
      </linearGradient>
    </defs>
  );
}

// ───────────────────────── text ─────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  op = 1,
  anchor = 'middle',
  weight = 600,
  font = FONT,
  halo = true,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  op?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  font?: string;
  halo?: boolean;
}) {
  if (op <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={op}
      textAnchor={anchor}
      dominantBaseline="middle"
      fontFamily={font}
      fontWeight={weight}
      stroke={halo ? SHADOW : 'none'}
      strokeWidth={halo ? size * 0.16 : 0}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

/** A soft round glow from layered translucent circles. */
export function Glow({ x, y, r, color, op = 1 }: { x: number; y: number; r: number; color: string; op?: number }) {
  if (op <= 0.001) return null;
  return (
    <g opacity={op}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.66} fill={color} opacity={0.12} />
      <circle cx={x} cy={y} r={r * 0.38} fill={color} opacity={0.2} />
    </g>
  );
}

/** A line with an arrow head; `u` draws it on from the start. */
export function Arrow({
  a,
  b,
  color,
  width = 4,
  op = 1,
  u = 1,
  dash,
  head = 14,
  bow = 0,
}: {
  a: Pt;
  b: Pt;
  color: string;
  width?: number;
  op?: number;
  u?: number;
  dash?: string;
  head?: number;
  bow?: number;
}) {
  if (op <= 0.001 || u <= 0.001) return null;
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const c: Pt = [mx + (dy / len) * bow, my - (dx / len) * bow];
  const n = 24;
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) pts.push(quad(a, c, b, (clamp(u) * i) / n));
  const tip = pts[pts.length - 1];
  const prev = pts[Math.max(0, pts.length - 2)];
  const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
  const h1: Pt = [tip[0] - head * Math.cos(ang - 0.45), tip[1] - head * Math.sin(ang - 0.45)];
  const h2: Pt = [tip[0] - head * Math.cos(ang + 0.45), tip[1] - head * Math.sin(ang + 0.45)];
  return (
    <g opacity={op}>
      <path d={pathD(pts)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <path d={pathD([h1, tip, h2])} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

// ───────────────────────── the store ─────────────────────────
/** The store: one big rounded glass box with a thick magenta rim and a soft glow. */
export function StoreBox({
  p,
  x,
  y,
  w,
  h,
  op = 1,
  glow = 0.4,
  rim = MAG,
  glint,
  children,
}: {
  p: string;
  x: number;
  y: number;
  w: number;
  h: number;
  op?: number;
  glow?: number;
  rim?: string;
  /** 0..1 position of a light travelling round the rim; omit for none */
  glint?: number;
  children?: ReactNode;
}) {
  if (op <= 0.001) return null;
  const r = Math.min(34, w * 0.1);
  const per = 2 * (w + h - 4 * r) + 2 * Math.PI * r;
  return (
    <g opacity={op}>
      <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.78} ry={h * 0.74} fill={`url(#${p}-glow)`} opacity={glow} />
      <rect x={x + 6} y={y + 12} width={w} height={h} rx={r} fill={SHADOW} opacity={0.5} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${p}-store)`} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={rim} strokeWidth={7} />
      <rect x={x + 9} y={y + 9} width={w - 18} height={h - 18} rx={r - 8} fill="none" stroke="#ffffff" strokeOpacity={0.1} strokeWidth={2} />
      <path
        d={`M${x + r},${y + 4} L${x + w - r},${y + 4}`}
        stroke="#ffd1ea"
        strokeOpacity={0.45}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      {glint !== undefined && (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={r}
          fill="none"
          stroke="#ffe1f1"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={`${per * 0.09} ${per * 0.91}`}
          strokeDashoffset={-per * (glint % 1)}
          opacity={0.85}
        />
      )}
      {children}
    </g>
  );
}

// ───────────────────────── a row ─────────────────────────
/** A row: a white card. Synced rows have a solid edge, optimistic rows a dashed pink edge. Centered on x, y. */
export function RowCard({
  p,
  x,
  y,
  w = 200,
  h = 46,
  title,
  size = 24,
  op = 1,
  optimistic = 0,
  struck = 0,
  check,
  lines = false,
  lift = 0,
  hot = 0,
  hotColor = DELTA,
  ink = CARD_INK,
}: {
  p: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  title?: string;
  size?: number;
  op?: number;
  /** 0 synced (solid edge) … 1 optimistic (dashed pink edge, glassy) */
  optimistic?: number;
  /** 0..1 strike-through drawn on */
  struck?: number;
  /** undefined: no checkbox; 0..1 tick drawn */
  check?: number;
  /** draw grey text lines instead of a title */
  lines?: boolean;
  lift?: number;
  hot?: number;
  hotColor?: string;
  ink?: string;
}) {
  if (op <= 0.001) return null;
  const x0 = x - w / 2;
  const y0 = y - h / 2 - lift;
  const o = clamp(optimistic);
  const tx = check !== undefined ? x0 + h * 0.95 : x0 + 16;
  return (
    <g opacity={op}>
      {hot > 0 && <rect x={x0 - 7} y={y0 - 7} width={w + 14} height={h + 14} rx={14} fill="none" stroke={hotColor} strokeWidth={4} opacity={hot} />}
      <rect x={x0 + 3} y={y0 + 6} width={w} height={h} rx={9} fill={SHADOW} opacity={0.45 * (1 - o * 0.6)} />
      <rect x={x0} y={y0} width={w} height={h} rx={9} fill={`url(#${p}-card)`} opacity={1 - o * 0.12} />
      {o > 0 && <rect x={x0} y={y0} width={w} height={h} rx={9} fill="#ffd6ec" opacity={0.35 * o} />}
      <rect
        x={x0}
        y={y0}
        width={w}
        height={h}
        rx={9}
        fill="none"
        stroke={mix('#7d8597', '#ec4899', o)}
        strokeWidth={2 + o * 2.5}
        strokeDasharray={o > 0.5 ? '9 6' : undefined}
      />
      {check !== undefined && (
        <g>
          <rect x={x0 + h * 0.25} y={y0 + h * 0.25} width={h * 0.5} height={h * 0.5} rx={5} fill={check > 0.05 ? '#1f9d63' : '#ffffff'} stroke="#5a6170" strokeWidth={2} />
          {check > 0.01 && (
            <path
              d={pathD([
                [x0 + h * 0.34, y0 + h * 0.5],
                [x0 + h * 0.45, y0 + h * 0.62],
                [x0 + h * 0.66, y0 + h * 0.36],
              ])}
              fill="none"
              stroke="#ffffff"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={40}
              strokeDashoffset={40 * (1 - clamp(check))}
            />
          )}
        </g>
      )}
      {title && (
        <text x={tx} y={y0 + h / 2} fontSize={size} fill={ink} fontFamily={FONT} fontWeight={600} dominantBaseline="middle">
          {title}
        </text>
      )}
      {lines && !title && (
        <g>
          <rect x={x0 + 14} y={y0 + h * 0.3} width={w * 0.52} height={h * 0.16} rx={3} fill={CARD_LINE} />
          <rect x={x0 + 14} y={y0 + h * 0.58} width={w * 0.32} height={h * 0.12} rx={3} fill={CARD_LINE} opacity={0.7} />
        </g>
      )}
      {struck > 0 && (
        <line
          x1={tx - 6}
          y1={y0 + h / 2}
          x2={lerp(tx - 6, x0 + w - 12, clamp(struck))}
          y2={y0 + h / 2}
          stroke={RED}
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

// ───────────────────────── the backend ─────────────────────────
/** The backend: a grey server tower with rack slots and small lights. `clock` makes the lights breathe. */
export function Server({
  p,
  x,
  y,
  w = 150,
  h = 260,
  op = 1,
  clock = 0,
  slots = 5,
  dim = 0,
  children,
}: {
  p: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  op?: number;
  clock?: number;
  slots?: number;
  dim?: number;
  children?: ReactNode;
}) {
  if (op <= 0.001) return null;
  const pad = 14;
  const sh = (h - pad * 2) / slots;
  return (
    <g opacity={op * (1 - dim * 0.6)}>
      <rect x={x + 6} y={y + 12} width={w} height={h} rx={14} fill={SHADOW} opacity={0.5} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill={`url(#${p}-server)`} stroke={SERVER} strokeWidth={3} />
      <path d={`M${x + 14},${y + 3} L${x + w - 14},${y + 3}`} stroke="#c9d1de" strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" />
      {Array.from({ length: slots }, (_, i) => {
        const sy = y + pad + i * sh;
        const on = breathe(clock, 1.7 + i * 0.37, i * 0.9);
        return (
          <g key={i}>
            <rect x={x + pad} y={sy + 4} width={w - pad * 2} height={sh - 8} rx={6} fill="#1a1e27" stroke="#5b6475" strokeWidth={1.5} />
            <circle cx={x + pad + 14} cy={sy + sh / 2} r={4.5} fill={GREEN} opacity={0.35 + 0.65 * on} />
            <rect x={x + pad + 28} y={sy + sh / 2 - 2} width={(w - pad * 2) * 0.45} height={4} rx={2} fill="#5b6475" />
          </g>
        );
      })}
      {children}
    </g>
  );
}

// ───────────────────────── a request, a delta, a transaction ─────────────────────────
export function ReqDot({ p, x, y, r = 9, op = 1, color = BLUE }: { p: string; x: number; y: number; r?: number; op?: number; color?: string }) {
  if (op <= 0.001) return null;
  return (
    <g opacity={op}>
      <circle cx={x} cy={y} r={r * 3.2} fill={color === BLUE ? `url(#${p}-bglow)` : color} opacity={color === BLUE ? 0.9 : 0.18} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#ffffff" opacity={0.6} />
    </g>
  );
}

/** A delta: a glowing yellow chip with its text. Centered on x, y. */
export function DeltaChip({
  p,
  x,
  y,
  text,
  size = 26,
  op = 1,
  w,
  scale = 1,
}: {
  p: string;
  x: number;
  y: number;
  text: string;
  size?: number;
  op?: number;
  w?: number;
  scale?: number;
}) {
  if (op <= 0.001) return null;
  const cw = w ?? text.length * size * 0.6 + 30;
  const ch = size * 1.7;
  return (
    <g opacity={op} transform={`translate(${x},${y}) scale(${scale})`}>
      <ellipse cx={0} cy={0} rx={cw * 0.85} ry={ch * 1.3} fill={`url(#${p}-yglow)`} />
      <rect x={-cw / 2} y={-ch / 2} width={cw} height={ch} rx={ch / 2} fill={DELTA} />
      <rect x={-cw / 2 + 6} y={-ch / 2 + 3} width={cw - 12} height={ch * 0.3} rx={ch * 0.15} fill="#ffffff" opacity={0.35} />
      <text x={0} y={1} fontSize={size} fill="#2a2000" fontFamily={FONT} fontWeight={800} textAnchor="middle" dominantBaseline="middle">
        {text}
      </text>
    </g>
  );
}

export type TxState = 'pending' | 'persisting' | 'completed' | 'failed';
export const TX_COLOR: Record<TxState, string> = {
  pending: '#9aa6b8',
  persisting: '#cbd5e1',
  completed: GREEN,
  failed: RED,
};
/** A transaction: a pill with its state word inside. Centered on x, y. */
export function TxPill({
  x,
  y,
  state,
  prefix = '',
  size = 28,
  op = 1,
  w,
  color,
}: {
  x: number;
  y: number;
  state: string;
  prefix?: string;
  size?: number;
  op?: number;
  w?: number;
  color?: string;
}) {
  if (op <= 0.001) return null;
  const c = color ?? TX_COLOR[state as TxState] ?? '#9aa6b8';
  const text = prefix + state;
  const pw = w ?? text.length * size * 0.58 + 44;
  const ph = size * 1.75;
  return (
    <g opacity={op}>
      <rect x={x - pw / 2 + 3} y={y - ph / 2 + 6} width={pw} height={ph} rx={ph / 2} fill={SHADOW} opacity={0.5} />
      <rect x={x - pw / 2} y={y - ph / 2} width={pw} height={ph} rx={ph / 2} fill="#141821" stroke={c} strokeWidth={4} />
      <circle cx={x - pw / 2 + ph * 0.5} cy={y} r={size * 0.22} fill={c} />
      <text x={x + ph * 0.18} y={y + 1} fontSize={size} fill={c} fontFamily={FONT} fontWeight={700} textAnchor="middle" dominantBaseline="middle">
        {text}
      </text>
    </g>
  );
}

/** A small round clock face; `turn` is hand rotations. */
export function Clock({ x, y, r = 14, turn = 0, color = INK, face = '#10131b', op = 1 }: { x: number; y: number; r?: number; turn?: number; color?: string; face?: string; op?: number }) {
  if (op <= 0.001) return null;
  const a = turn * Math.PI * 2 - Math.PI / 2;
  const b = (turn / 12) * Math.PI * 2 - Math.PI / 2;
  return (
    <g opacity={op}>
      <circle cx={x} cy={y} r={r} fill={face} stroke={color} strokeWidth={2.5} />
      <line x1={x} y1={y} x2={x + Math.cos(a) * r * 0.75} y2={y + Math.sin(a) * r * 0.75} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x + Math.cos(b) * r * 0.5} y2={y + Math.sin(b) * r * 0.5} stroke={color} strokeWidth={2.6} strokeLinecap="round" />
    </g>
  );
}

/** A sketch-label pill: small grey rounded tag for "an example" notes. */
export function Note({ x, y, text, op = 1, anchor = 'middle', size = 21 }: { x: number; y: number; text: string; op?: number; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  return <Label x={x} y={y} text={text} size={size} color={DIM} op={op} anchor={anchor} weight={500} />;
}

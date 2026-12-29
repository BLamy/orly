// The Runbook Remembers: the recurring cast.
// Green is always the runbook (its stations and legal arrows). Amber is always the pointer, the run's one "now".
// Grey is always the trace: noisy marks, never where the truth lives. The cream card with the blue head is always
// a run's ledger. Red-orange is always a gate, and the colour of trouble. White is the goto token.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const GREEN = '#3a8b3a';
export const GREEN_TOP = '#4fae4f';
export const GREEN_BOT = '#245f24';
export const GREEN_DEEP = '#123312';
export const GREEN_LIT = '#86dc86';
export const AMBER = '#f2a900';
export const AMBER_LIT = '#ffd35c';
export const TRACE = '#8a8f98';
export const BLUE = '#3b6fb6';
export const BLUE_LIT = '#7fa9e6';
export const CREAM = '#f3ead6';
export const CREAM_RULE = '#d8ccb2';
export const CARD_INK = '#1f2735';
export const RED = '#e2553a';
export const RED_LIT = '#ff7d5e';
export const WHITE = '#ffffff';
export const INK = colors.TEXT;
export const SOFT = '#d9e0ea';
export const DIM = '#9fabbd';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
/** repeatable hash noise in 0..1 */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
});
export const rectAt = (cx: number, cy: number, w: number, h: number): Rect => ({ x: cx - w / 2, y: cy - h / 2, w, h });

export const PHASES = ['prepare', 'execute', 'verify', 'handoff'] as const;

/** The board as chapter 1 leaves it: four stations on the left, the ledger card on the right. */
export const BOARD_FULL = PHASES.map((_, i) => rectAt(205 + 290 * i, 300, 230, 150));
export const BOARD_LEFT = PHASES.map((_, i) => rectAt(158 + 210 * i, 240, 184, 150));
export const LEDGER_RIGHT: Rect = { x: 922, y: 96, w: 314, h: 350 };

// ── text ───────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = SOFT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
  halo = false,
  italic = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  halo?: boolean;
  italic?: boolean;
}) {
  if (opacity <= 0.004) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fillOpacity={opacity}
      fontSize={size}
      fontWeight={weight}
      fontFamily={family}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      stroke={halo ? 'rgba(0,0,0,0.6)' : undefined}
      strokeOpacity={halo ? opacity : undefined}
      strokeWidth={halo ? 6 : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

/** Rough width of a run of text. */
export function textWidth(text: string, size: number, weight = 600, isMono = false): number {
  if (isMono) return text.length * size * 0.6;
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,:!|·'.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.66;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.53;
  }
  return w * size * (weight >= 700 ? 1.04 : 1);
}

// ── gradients, one set per chapter ─────────────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-station`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={GREEN_TOP} />
        <stop offset="1" stopColor={GREEN_BOT} />
      </linearGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.04" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${uid}-amberGlow`}>
        <stop offset="0" stopColor={AMBER} stopOpacity="0.55" />
        <stop offset="1" stopColor={AMBER} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-greenGlow`}>
        <stop offset="0" stopColor={GREEN_LIT} stopOpacity="0.45" />
        <stop offset="1" stopColor={GREEN_LIT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-redGlow`}>
        <stop offset="0" stopColor={RED_LIT} stopOpacity="0.6" />
        <stop offset="1" stopColor={RED_LIT} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fbf4e4" />
        <stop offset="1" stopColor="#e9dec6" />
      </linearGradient>
      <linearGradient id={`${uid}-cardHead`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4a80cc" />
        <stop offset="1" stopColor="#2f5f9f" />
      </linearGradient>
      <linearGradient id={`${uid}-gate`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ff7a55" />
        <stop offset="0.5" stopColor={RED} />
        <stop offset="1" stopColor="#9c2d18" />
      </linearGradient>
      <linearGradient id={`${uid}-traceFade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.12" stopColor="#fff" stopOpacity="1" />
        <stop offset="0.9" stopColor="#fff" stopOpacity="1" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <mask id={`${uid}-traceMask`} maskContentUnits="objectBoundingBox">
        <rect x="0" y="0" width="1" height="1" fill={`url(#${uid}-traceFade)`} />
      </mask>
    </defs>
  );
}

// ── the runbook: a green station ───────────────────────────────────────────
export function Station({
  r,
  uid,
  name,
  nameOpacity = 1,
  opacity = 1,
  lit = 0,
  fontSize = 30,
  nameY,
  children,
}: {
  r: Rect;
  uid: string;
  name?: string;
  nameOpacity?: number;
  opacity?: number;
  lit?: number;
  fontSize?: number;
  /** where the name sits, from the top of the station; default centred */
  nameY?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.004 || r.w < 1) return null;
  const rx = Math.min(22, r.h * 0.2, r.w * 0.2);
  const depth = Math.min(9, r.h * 0.07);
  return (
    <g opacity={opacity}>
      {lit > 0.004 && (
        <ellipse
          cx={r.x + r.w / 2}
          cy={r.y + r.h / 2}
          rx={r.w * 0.85}
          ry={r.h * 0.95}
          fill={`url(#${uid}-greenGlow)`}
          opacity={lit}
        />
      )}
      <rect x={r.x} y={r.y + depth} width={r.w} height={r.h} rx={rx} fill={GREEN_DEEP} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rx} fill={`url(#${uid}-station)`} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rx} fill={`url(#${uid}-sheen)`} />
      <rect
        x={r.x + 0.75}
        y={r.y + 0.75}
        width={r.w - 1.5}
        height={r.h - 1.5}
        rx={rx}
        fill="none"
        stroke={mix(GREEN_LIT, '#ffffff', lit * 0.5)}
        strokeOpacity={0.55 + 0.45 * lit}
        strokeWidth={1.5 + lit * 1.5}
      />
      {children}
      {name && (
        <Label
          x={r.x + r.w / 2}
          y={nameY !== undefined ? r.y + nameY : r.y + r.h / 2 + fontSize * 0.36}
          text={name}
          size={fontSize}
          weight={650}
          color="#f4fbf3"
          opacity={nameOpacity}
        />
      )}
    </g>
  );
}

/** A legal move: a green arrow from one station edge to the next. `p` draws it. */
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  p = 1,
  color = GREEN_LIT,
  opacity = 1,
  width = 4,
  head = 13,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  p?: number;
  color?: string;
  opacity?: number;
  width?: number;
  head?: number;
}) {
  if (opacity <= 0.004 || p <= 0.004) return null;
  const ex = lerp(x1, x2, p);
  const ey = lerp(y1, y2, p);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = ex - Math.cos(a) * head;
  const hy = ey - Math.sin(a) * head;
  const px = Math.cos(a + Math.PI / 2) * head * 0.62;
  const py = Math.sin(a + Math.PI / 2) * head * 0.62;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path d={`M${ex},${ey} L${hx + px},${hy + py} L${hx - px},${hy - py} Z`} fill={color} />
    </g>
  );
}

// ── the pointer: one amber halo, the run's "now" ───────────────────────────
export function Pointer({
  r,
  uid,
  opacity = 1,
  label = 'now',
  labelOpacity = 1,
  pad = 12,
  pulse = 0,
}: {
  r: Rect;
  uid: string;
  opacity?: number;
  label?: string;
  labelOpacity?: number;
  pad?: number;
  pulse?: number;
}) {
  if (opacity <= 0.004) return null;
  const x = r.x - pad;
  const y = r.y - pad;
  const w = r.w + pad * 2;
  const h = r.h + pad * 2;
  const rx = Math.min(30, h * 0.25);
  return (
    <g opacity={opacity}>
      <ellipse cx={x + w / 2} cy={y} rx={w * 0.5} ry={34} fill={`url(#${uid}-amberGlow)`} opacity={0.7 + pulse * 0.3} />
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={rx + 3} fill="none" stroke={AMBER} strokeOpacity={0.22} strokeWidth={10} />
      <rect x={x} y={y} width={w} height={h} rx={rx} fill="none" stroke={AMBER} strokeWidth={5} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx={rx - 2} fill="none" stroke={AMBER_LIT} strokeOpacity={0.5} strokeWidth={1.2} />
      {label && (
        <g opacity={labelOpacity}>
          <circle cx={x + w / 2 - textWidth(label, 26, 700) / 2 - 14} cy={y - 21} r={6} fill={AMBER} />
          <Label x={x + w / 2 + 6} y={y - 12} text={label} size={26} weight={700} color={AMBER_LIT} />
        </g>
      )}
    </g>
  );
}

// ── the trace: rows of grey marks that scroll upward ───────────────────────
interface TraceRow {
  indent: number;
  segs: [number, number][]; // [offset, width] in 0..1 of the ribbon width
  shade: number;
}
const traceRows: TraceRow[] = Array.from({ length: 64 }, (_, i) => {
  const indent = hash(i * 3.1) < 0.3 ? 0.06 : hash(i * 7.7) < 0.2 ? 0.12 : 0;
  const n = 1 + Math.floor(hash(i * 1.9) * 5);
  const segs: [number, number][] = [];
  let at = indent;
  for (let k = 0; k < n && at < 0.92; k++) {
    const w = 0.03 + hash(i * 13.3 + k * 5.1) * 0.16;
    segs.push([at, Math.min(w, 0.97 - at)]);
    at += w + 0.015 + hash(i * 2.3 + k) * 0.02;
  }
  return { indent, segs, shade: 0.45 + hash(i * 9.9) * 0.55 };
});
export const TRACE_ROW_H = 15;

/** Grey marks scrolling upward through a rectangle. `scroll` is in rows. */
export function Trace({
  r,
  uid,
  scroll,
  opacity = 1,
  flicker = 0,
  color = TRACE,
  maskId,
}: {
  r: Rect;
  uid: string;
  scroll: number;
  opacity?: number;
  flicker?: number;
  color?: string;
  maskId?: string;
}) {
  if (opacity <= 0.004 || r.h < 2) return null;
  const rows = Math.ceil(r.h / TRACE_ROW_H) + 1;
  const base = Math.floor(scroll);
  const frac = scroll - base;
  let dim = '';
  let bright = '';
  for (let k = 0; k < rows; k++) {
    const idx = base + k;
    const row = traceRows[((idx % 64) + 64) % 64];
    const y = r.y + (k - frac) * TRACE_ROW_H + 4;
    if (y < r.y - 2 || y > r.y + r.h - 6) continue;
    const hot = flicker > 0 && hash(idx * 1.37 + Math.floor(scroll * 3) * 0.71) < flicker * 0.18;
    for (const [o, w] of row.segs) {
      const seg = `M${(r.x + o * r.w).toFixed(1)},${y.toFixed(1)}h${(w * r.w).toFixed(1)}v6h${(-w * r.w).toFixed(1)}Z`;
      if (hot) bright += seg;
      else dim += seg;
    }
  }
  const clip = `${uid}-traceClip`;
  return (
    <g opacity={opacity} mask={maskId ? `url(#${maskId})` : undefined}>
      <clipPath id={clip}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d={dim} fill={color} fillOpacity={0.55} />
        {bright && <path d={bright} fill="#d2d6dc" fillOpacity={0.9} />}
      </g>
    </g>
  );
}

// ── the ledger: a cream card with a blue head and ruled rows ───────────────
export function LedgerCard({
  r,
  uid,
  title,
  opacity = 1,
  glow = 0,
  rows = 0,
  rowH = 52,
  headH = 56,
  titleSize = 28,
  children,
}: {
  r: Rect;
  uid: string;
  title: string;
  opacity?: number;
  glow?: number;
  /** ruled lines to draw under the head */
  rows?: number;
  rowH?: number;
  headH?: number;
  titleSize?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.004 || r.h < 4) return null;
  const rules: ReactNode[] = [];
  for (let i = 1; i <= rows; i++) {
    const y = r.y + headH + rowH * i;
    if (y > r.y + r.h - 8) break;
    rules.push(<line key={i} x1={r.x + 18} x2={r.x + r.w - 18} y1={y} y2={y} stroke={CREAM_RULE} strokeWidth={1.5} />);
  }
  return (
    <g opacity={opacity}>
      {glow > 0.004 && (
        <rect
          x={r.x - 14}
          y={r.y - 14}
          width={r.w + 28}
          height={r.h + 28}
          rx={26}
          fill="none"
          stroke={BLUE_LIT}
          strokeOpacity={0.5 * glow}
          strokeWidth={12}
        />
      )}
      <rect x={r.x + 6} y={r.y + 10} width={r.w} height={r.h} rx={16} fill="#000" fillOpacity={0.35} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={16} fill={`url(#${uid}-card)`} />
      <path
        d={`M${r.x},${r.y + headH} V${r.y + 16} Q${r.x},${r.y} ${r.x + 16},${r.y} H${r.x + r.w - 16} Q${r.x + r.w},${r.y} ${r.x + r.w},${r.y + 16} V${r.y + headH} Z`}
        fill={`url(#${uid}-cardHead)`}
      />
      <Label x={r.x + 22} y={r.y + headH / 2 + titleSize * 0.36} text={title} size={titleSize} weight={700} color="#ffffff" anchor="start" />
      {rules}
      {children}
    </g>
  );
}

// ── the gate: red-orange bar across the corridor ───────────────────────────
/** `open` 0 = solid and blocking, 1 = thin outline. `lit` brightens it. */
export function Gate({
  x,
  y,
  h,
  uid,
  w = 18,
  open = 0,
  lit = 1,
  opacity = 1,
  flash = 0,
}: {
  x: number;
  y: number;
  h: number;
  uid: string;
  w?: number;
  open?: number;
  lit?: number;
  opacity?: number;
  flash?: number;
}) {
  if (opacity <= 0.004 || h < 1) return null;
  const solid = 1 - clamp01(open);
  const shade = 0.35 + 0.65 * lit;
  return (
    <g opacity={opacity}>
      {flash > 0.004 && <ellipse cx={x} cy={y + h / 2} rx={w * 3.4} ry={h * 0.62} fill={`url(#${uid}-redGlow)`} opacity={flash} />}
      <rect x={x - w / 2 + 3} y={y + 4} width={w} height={h} rx={w / 2.4} fill="#000" fillOpacity={0.35 * solid} />
      <rect x={x - w / 2} y={y} width={w} height={h} rx={w / 2.4} fill={`url(#${uid}-gate)`} fillOpacity={solid * shade} />
      <rect
        x={x - w / 2}
        y={y}
        width={w}
        height={h}
        rx={w / 2.4}
        fill="none"
        stroke={mix(RED, RED_LIT, lit)}
        strokeOpacity={0.45 + 0.55 * Math.max(lit, open)}
        strokeWidth={lerp(1.6, 2.6, clamp01(open))}
      />
      <rect x={x - w / 2 + 3} y={y + 6} width={2.4} height={Math.max(0, h - 12)} rx={1.2} fill="#ffd2c4" fillOpacity={0.45 * solid * shade} />
    </g>
  );
}

// ── the token: a white tag carrying a goto request ─────────────────────────
export function Token({
  x,
  y,
  text = 'goto verify',
  opacity = 1,
  scale = 1,
  tilt = 0,
}: {
  x: number;
  y: number;
  text?: string;
  opacity?: number;
  scale?: number;
  tilt?: number;
}) {
  if (opacity <= 0.004) return null;
  const tw = textWidth(text, 24, 700, true);
  const w = tw + 46;
  const h = 44;
  return (
    <g transform={`translate(${x},${y}) rotate(${tilt}) scale(${scale})`} opacity={opacity}>
      <rect x={-w / 2 + 3} y={-h / 2 + 5} width={w} height={h} rx={12} fill="#000" fillOpacity={0.4} />
      <path
        d={`M${-w / 2 + 14},${-h / 2} H${w / 2 - 12} Q${w / 2},${-h / 2} ${w / 2},${-h / 2 + 12} V${h / 2 - 12} Q${w / 2},${h / 2} ${w / 2 - 12},${h / 2} H${-w / 2 + 14} L${-w / 2},0 Z`}
        fill="#ffffff"
      />
      <circle cx={-w / 2 + 16} cy={0} r={4.5} fill="#3a4050" />
      <Label x={-w / 2 + 28} y={8.5} text={text} size={24} weight={700} family={mono} color="#141a24" anchor="start" />
    </g>
  );
}
export const tokenWidth = (text = 'goto verify') => textWidth(text, 24, 700, true) + 46;

// ── small objects ──────────────────────────────────────────────────────────
/** A file with a folded corner. `fill` 0 = an empty dashed outline, 1 = a solid page. */
export function FileIcon({
  x,
  y,
  w = 56,
  h = 70,
  fill = 1,
  opacity = 1,
  color = CREAM,
  lines = 3,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  fill?: number;
  opacity?: number;
  color?: string;
  lines?: number;
}) {
  if (opacity <= 0.004) return null;
  const c = w * 0.3;
  const d = `M${x - w / 2},${y - h / 2} H${x + w / 2 - c} L${x + w / 2},${y - h / 2 + c} V${y + h / 2} H${x - w / 2} Z`;
  const ls: ReactNode[] = [];
  for (let i = 0; i < lines; i++) {
    const ly = y - h / 2 + h * (0.42 + i * 0.17);
    ls.push(
      <line key={i} x1={x - w / 2 + w * 0.18} x2={x + w / 2 - w * (i === lines - 1 ? 0.4 : 0.18)} y1={ly} y2={ly} stroke="#8c7f66" strokeWidth={2.4} strokeLinecap="round" opacity={fill} />,
    );
  }
  return (
    <g opacity={opacity}>
      <path d={d} fill={color} fillOpacity={fill} stroke={fill < 0.5 ? DIM : '#b8ab90'} strokeWidth={2.2} strokeDasharray={fill < 0.5 ? '7 6' : undefined} />
      <path d={`M${x + w / 2 - c},${y - h / 2} V${y - h / 2 + c} H${x + w / 2}`} fill="none" stroke={fill < 0.5 ? DIM : '#b8ab90'} strokeWidth={2} />
      {ls}
    </g>
  );
}

/** A red cross, drawn stroke by stroke as p goes 0 → 1. */
export function Cross({ x, y, size = 40, p = 1, opacity = 1, color = RED_LIT, width = 7 }: { x: number; y: number; size?: number; p?: number; opacity?: number; color?: string; width?: number }) {
  if (opacity <= 0.004 || p <= 0.004) return null;
  const s = size / 2;
  const a = clamp01(p * 2);
  const b = clamp01(p * 2 - 1);
  return (
    <g opacity={opacity} stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - s} y1={y - s} x2={x - s + 2 * s * a} y2={y - s + 2 * s * a} />
      {b > 0 && <line x1={x + s} y1={y - s} x2={x + s - 2 * s * b} y2={y - s + 2 * s * b} />}
    </g>
  );
}

/** A tick, drawn as p goes 0 → 1. */
export function Tick({ x, y, size = 34, p = 1, opacity = 1, color = GREEN_LIT, width = 6 }: { x: number; y: number; size?: number; p?: number; opacity?: number; color?: string; width?: number }) {
  if (opacity <= 0.004 || p <= 0.004) return null;
  const s = size / 2;
  const pts: [number, number][] = [
    [x - s, y],
    [x - s * 0.3, y + s * 0.7],
    [x + s, y - s * 0.75],
  ];
  const l1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
  const l2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
  const len = (l1 + l2) * clamp01(p);
  return (
    <polyline
      points={pts.map((q) => q.join(',')).join(' ')}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={`${len} 999`}
      opacity={opacity}
    />
  );
}

/** A padlock; `shut` 0 = shackle up, 1 = closed. */
export function Padlock({ x, y, size = 40, shut = 1, opacity = 1, color = SOFT }: { x: number; y: number; size?: number; shut?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.004) return null;
  const w = size;
  const h = size * 0.78;
  const lift = (1 - clamp01(shut)) * size * 0.32;
  return (
    <g opacity={opacity}>
      <path
        d={`M${x - w * 0.28},${y - h / 2 - lift} V${y - h / 2 - w * 0.22 - lift} A${w * 0.28},${w * 0.28} 0 0 1 ${x + w * 0.28},${y - h / 2 - w * 0.22 - lift} V${y - h / 2 + 2}`}
        fill="none"
        stroke={color}
        strokeWidth={size * 0.12}
        strokeLinecap="round"
      />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={size * 0.14} fill={color} />
      <circle cx={x} cy={y - h * 0.05} r={size * 0.09} fill="#2a2f3a" />
      <rect x={x - size * 0.035} y={y - h * 0.05} width={size * 0.07} height={h * 0.26} fill="#2a2f3a" />
    </g>
  );
}

/** A funnel: wide mouth on top, narrow spout below. */
export function Funnel({ x, y, w = 120, h = 120, opacity = 1, color = '#8fd3d0' }: { x: number; y: number; w?: number; h?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.004) return null;
  const top = y - h / 2;
  const d = `M${x - w / 2},${top} H${x + w / 2} L${x + w * 0.09},${top + h * 0.62} V${top + h} H${x - w * 0.09} V${top + h * 0.62} Z`;
  return (
    <g opacity={opacity}>
      <path d={d} fill={color} fillOpacity={0.2} stroke={color} strokeWidth={3.5} strokeLinejoin="round" />
      <ellipse cx={x} cy={top} rx={w / 2} ry={w * 0.1} fill={color} fillOpacity={0.28} stroke={color} strokeWidth={3} />
    </g>
  );
}

/** Free work inside a phase: looping scribbles kept inside a box. `t` turns them; `p` grows them in. */
export function Scribbles({ r, uid, t, p = 1, opacity = 1, color = '#e9f7e6' }: { r: Rect; uid: string; t: number; p?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.004 || p <= 0.004) return null;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const paths: string[] = [];
  for (let k = 0; k < 3; k++) {
    const pts: string[] = [];
    const a = 2 + k;
    const b = 3 + ((k * 2) % 3);
    const ph = t * (0.9 + k * 0.35) + k * 1.7;
    const n = 90;
    for (let i = 0; i <= n * p; i++) {
      const u = (i / n) * Math.PI * 2;
      const x = cx + (r.w / 2) * 0.86 * Math.sin(a * u + ph) * (0.75 + 0.25 * Math.cos(u * 5 + k));
      const y = cy + (r.h / 2) * 0.82 * Math.sin(b * u + ph * 0.7);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    paths.push(`M${pts.join('L')}`);
  }
  const clip = `${uid}-scribClip`;
  return (
    <g opacity={opacity}>
      <clipPath id={clip}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={10} />
      </clipPath>
      <g clipPath={`url(#${clip})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {paths.map((d, k) => (
          <path key={k} d={d} stroke={color} strokeOpacity={0.5 - k * 0.1} strokeWidth={2.4 - k * 0.5} />
        ))}
      </g>
    </g>
  );
}

/** One small rounded tag with words in it, e.g. "an example" or "made-up id". */
export function Tag({
  x,
  y,
  text,
  size = 22,
  color = DIM,
  opacity = 1,
  anchor = 'middle',
  fill = 'rgba(255,255,255,0.06)',
  family = ui,
  weight = 600,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  fill?: string;
  family?: string;
  weight?: number;
}) {
  if (opacity <= 0.004) return null;
  const w = textWidth(text, size, weight, family === mono) + size * 1.1;
  const h = size * 1.6;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={color} strokeOpacity={0.5} strokeWidth={1.5} />
      <Label x={x0 + w / 2} y={y + size * 0.35} text={text} size={size} color={color} weight={weight} family={family} />
    </g>
  );
}

/** One ledger row as a single line of text: a quiet key, then the bold value. */
export function RowText({
  x,
  y,
  k,
  v,
  opacity = 1,
  keySize = 21,
  valueSize = 28,
  valueColor = CARD_INK,
  italic = false,
  gap = 14,
}: {
  x: number;
  y: number;
  k: string;
  v: string;
  opacity?: number;
  keySize?: number;
  valueSize?: number;
  valueColor?: string;
  italic?: boolean;
  gap?: number;
}) {
  if (opacity <= 0.004) return null;
  return (
    <text x={x} y={y} fillOpacity={opacity} fontFamily={ui} fontSize={keySize}>
      <tspan fill="#6a7487" fontSize={keySize} fontWeight={700}>
        {k}
      </tspan>
      <tspan
        dx={gap}
        fill={valueColor}
        fontSize={italic ? valueSize * 0.82 : valueSize}
        fontWeight={italic ? 500 : 800}
        fontStyle={italic ? 'italic' : undefined}
        fontFamily={italic ? ui : mono}
      >
        {v}
      </tspan>
    </text>
  );
}

/** The clean board the runbook sits on: a dark panel with a faint dot grid. */
export function BoardPanel({ r, uid, opacity = 1 }: { r: Rect; uid: string; opacity?: number }) {
  if (opacity <= 0.004) return null;
  const id = `${uid}-dots`;
  return (
    <g opacity={opacity}>
      <pattern id={id} x={r.x} y={r.y} width={22} height={22} patternUnits="userSpaceOnUse">
        <circle cx={11} cy={11} r={1.3} fill="#ffffff" fillOpacity={0.09} />
      </pattern>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={28} fill="#ffffff" fillOpacity={0.025} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={28} fill={`url(#${id})`} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={28} fill="none" stroke={GREEN_LIT} strokeOpacity={0.16} strokeWidth={1.5} />
    </g>
  );
}

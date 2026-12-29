// AI Control: the recurring cast. The untrusted model U (a big red glass orb), the trusted model T (a smaller
// green orb with a magnifier ring), the human auditor H (a tiny amber orb), a task (a blue-grey tile), a
// backdoored task (the same tile, red, with a notch cut from one corner) and a honeypot (an amber hook).
// Every chapter draws them from here, so each keeps one shape, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette. Red always means U and trouble, green T and "right", amber the human and the traps.
// ---------------------------------------------------------------------------
export const RED = '#e5484d';
export const RED_LIT = '#ff6b6f';
export const RED_DEEP = '#7a1218';
export const GREEN = '#22b36b';
export const GREEN_LIT = '#4ade80';
export const GREEN_DEEP = '#0b4a2c';
export const AMBER = '#fbbf24';
export const AMBER_DEEP = '#7a4f06';
export const TASK = '#7f93b0';
export const TASK_LIT = '#c4d2e6';
export const TASK_DEEP = '#33425a';
export const ORANGE = '#f08a24'; // the book's accent: usefulness
export const BLUE = '#60a5fa'; // the blue team
export const GREY = '#6b7487';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** progress of item i of n, from one channel running 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread) - i, 0, 1);
/** 0 → 1 between a and b */
export const span = (v: number, a: number, b: number): number => clamp((v - a) / (b - a));
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = clamp(u);
  return `#${pa.map((v, k) => Math.round(v + (pb[k] - v) * c).toString(16).padStart(2, '0')).join('')}`;
};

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
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      style={{ paintOrder: 'stroke', stroke: HALO, strokeWidth: size * 0.18, strokeLinejoin: 'round' }}
    >
      {children}
    </text>
  );
}

/** A small rounded tag like "toy" or "paper", so a viewer knows where a number comes from. */
export function Tag({
  x,
  y,
  children,
  color = DIM,
  opacity = 1,
  anchor = 'start',
}: {
  x: number;
  y: number;
  children: string;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (opacity <= 0.01) return null;
  const w = children.length * 12 + 22;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x0} y={y - 22} width={w} height={32} rx={16} fill="none" stroke={color} strokeWidth={1.6} />
      <text x={x0 + w / 2} y={y} fontSize={20} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={color}>
        {children}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Gradients. Each chapter puts <CastDefs id="explained-ai-control-<n>" /> once and passes the same id on.
// ---------------------------------------------------------------------------
const ORB_TONES: Record<string, [string, string, string]> = {
  u: ['#ff8a8d', RED, RED_DEEP],
  t: ['#86efac', GREEN, GREEN_DEEP],
  h: ['#fde68a', AMBER, AMBER_DEEP],
  g: ['#b8c0cf', '#6b7487', '#262b36'],
};

export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      {Object.entries(ORB_TONES).map(([k, [hi, mid, lo]]) => (
        <radialGradient key={k} id={`${id}-orb-${k}`} cx="0.36" cy="0.32" r="0.75">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.45" stopColor={mid} />
          <stop offset="1" stopColor={lo} />
        </radialGradient>
      ))}
      {Object.entries(ORB_TONES).map(([k, [, mid]]) => (
        <radialGradient key={`glow-${k}`} id={`${id}-glow-${k}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.55" stopColor={mid} stopOpacity={0.32} />
          <stop offset="1" stopColor={mid} stopOpacity={0} />
        </radialGradient>
      ))}
      <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#9fb2cc" />
        <stop offset="1" stopColor="#56688a" />
      </linearGradient>
      <linearGradient id={`${id}-tile-bad`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#ff7f83" />
        <stop offset="1" stopColor="#a81e26" />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.35} />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
      </linearGradient>
    </defs>
  );
}

// ---------------------------------------------------------------------------
// The three players: glass orbs with a glow, a highlight and a rim of light.
// ---------------------------------------------------------------------------
export type Who = 'u' | 't' | 'h' | 'g';
const LETTER: Record<Who, string> = { u: 'U', t: 'T', h: 'H', g: 'U' };
const RIM: Record<Who, string> = { u: RED_LIT, t: GREEN_LIT, h: '#fde68a', g: '#a3abba' };

export function Orb({
  id,
  who,
  x,
  y,
  r,
  opacity = 1,
  outline = 0,
  glow = 1,
  letter,
}: {
  id: string;
  who: Who;
  x: number;
  y: number;
  r: number;
  opacity?: number;
  /** 0..1: the outline that thickens when U defects */
  outline?: number;
  glow?: number;
  letter?: string;
}) {
  if (opacity <= 0.01 || r <= 0.5) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r * 1.9} fill={`url(#${id}-glow-${who})`} opacity={glow} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-orb-${who})`} />
      <ellipse cx={x - r * 0.28} cy={y - r * 0.42} rx={r * 0.5} ry={r * 0.28} fill="#ffffff" opacity={0.18} />
      <circle cx={x} cy={y} r={r - 1} fill="none" stroke={RIM[who]} strokeWidth={Math.max(1.2, r * 0.025)} opacity={0.7} />
      {outline > 0.01 && (
        <circle
          cx={x}
          cy={y}
          r={r + 6 + outline * 6}
          fill="none"
          stroke={RED_LIT}
          strokeWidth={1.5 + outline * 7}
          opacity={0.35 + 0.65 * outline}
        />
      )}
      <text
        x={x}
        y={y + Math.max(20, r * 0.86) * 0.35}
        fontSize={Math.max(20, r * 0.86)}
        fontFamily={UI}
        fontWeight={800}
        textAnchor="middle"
        fill="#ffffff"
        opacity={0.95}
      >
        {letter ?? LETTER[who]}
      </text>
    </g>
  );
}

/** T's green magnifier ring, laid over whatever it reads. `lit` brightens it; `alarm` flushes it red. */
export function Ring({
  x,
  y,
  r,
  opacity = 1,
  color = GREEN_LIT,
  handle = true,
}: {
  x: number;
  y: number;
  r: number;
  opacity?: number;
  color?: string;
  handle?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const a = Math.PI * 0.25;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r} fill={color} fillOpacity={0.08} stroke={color} strokeWidth={4} />
      <circle cx={x} cy={y} r={r + 5} fill="none" stroke={color} strokeWidth={1.2} opacity={0.5} />
      {handle && (
        <line
          x1={x + Math.cos(a) * (r + 2)}
          y1={y + Math.sin(a) * (r + 2)}
          x2={x + Math.cos(a) * (r * 1.7)}
          y2={y + Math.sin(a) * (r * 1.7)}
          stroke={color}
          strokeWidth={7}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Tasks. A tile with a few code lines; `bad` turns it red, `notch` cuts the corner.
// ---------------------------------------------------------------------------
export function tilePath(x: number, y: number, s: number, notch: number): string {
  const h = s / 2;
  const r = s * 0.18;
  const n = notch * s * 0.34;
  const x0 = x - h;
  const x1 = x + h;
  const y0 = y - h;
  const y1 = y + h;
  const top = n > 0.5 ? `M${x0 + r} ${y0} L${x1 - n} ${y0} L${x1 - n * 0.55} ${y0 + n * 0.55} L${x1} ${y0 + n}` : `M${x0 + r} ${y0} L${x1 - r} ${y0} A${r} ${r} 0 0 1 ${x1} ${y0 + r}`;
  return `${top} L${x1} ${y1 - r} A${r} ${r} 0 0 1 ${x1 - r} ${y1} L${x0 + r} ${y1} A${r} ${r} 0 0 1 ${x0} ${y1 - r} L${x0} ${y0 + r} A${r} ${r} 0 0 1 ${x0 + r} ${y0} Z`;
}

export function Tile({
  id,
  x,
  y,
  s,
  bad = 0,
  notch = 0,
  opacity = 1,
  lines = true,
  rot = 0,
}: {
  id: string;
  x: number;
  y: number;
  s: number;
  /** 0..1, blue-grey to red */
  bad?: number;
  /** 0..1, the notch being cut */
  notch?: number;
  opacity?: number;
  lines?: boolean;
  rot?: number;
}) {
  if (opacity <= 0.01 || s <= 0.5) return null;
  const d = tilePath(x, y, s, notch);
  const widths = [0.55, 0.38, 0.62, 0.3];
  return (
    <g opacity={Math.min(1, opacity)} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>
      <path d={tilePath(x + s * 0.06, y + s * 0.09, s, notch)} fill="#000" opacity={0.35} />
      <path d={d} fill={`url(#${id}-tile)`} />
      {bad > 0.01 && <path d={d} fill={`url(#${id}-tile-bad)`} opacity={bad} />}
      <path d={d} fill={`url(#${id}-sheen)`} />
      <path d={d} fill="none" stroke={mixHex(TASK_LIT, '#ffb3b5', bad)} strokeWidth={Math.max(1, s * 0.03)} opacity={0.8} />
      {lines &&
        s > 18 &&
        widths.map((w, i) => (
          <rect
            key={i}
            x={x - s * 0.32 + (i % 2) * s * 0.08}
            y={y - s * 0.26 + i * s * 0.16}
            width={s * w * 0.9}
            height={Math.max(1, s * 0.06)}
            rx={s * 0.03}
            fill="#ffffff"
            opacity={0.32}
          />
        ))}
    </g>
  );
}

// ---------------------------------------------------------------------------
// A honeypot: an amber fish hook.
// ---------------------------------------------------------------------------
export function Hook({
  x,
  y,
  s = 1,
  opacity = 1,
  color = AMBER,
  width = 4,
}: {
  x: number;
  y: number;
  s?: number;
  opacity?: number;
  color?: string;
  width?: number;
}) {
  if (opacity <= 0.01) return null;
  // eye at the top, shank down, curve round to a barbed point
  const d = `M0 -16 L0 6 A8 8 0 0 1 -16 6 L-16 0`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={Math.min(1, opacity)}>
      <circle cx={0} cy={-20} r={4} fill="none" stroke={color} strokeWidth={width * 0.75} />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-16 0 L-11 5" fill="none" stroke={color} strokeWidth={width * 0.8} strokeLinecap="round" />
    </g>
  );
}

/** A tick mark. */
export function Tick({ x, y, s = 1, color = GREEN_LIT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <path
      d={`M${x - 12 * s} ${y} L${x - 3 * s} ${y + 9 * s} L${x + 14 * s} ${y - 10 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={6 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={Math.min(1, opacity)}
    />
  );
}

/** A rubber stamp: a rotated rounded box with one word. */
export function Stamp({
  x,
  y,
  text,
  color = RED_LIT,
  size = 34,
  rot = -10,
  scale = 1,
  opacity = 1,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  rot?: number;
  scale?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.66 + size;
  const h = size * 1.5;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`} opacity={Math.min(1, opacity)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill={HALO} fillOpacity={0.7} stroke={color} strokeWidth={4} />
      <text y={size * 0.36} fontSize={size} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={color} letterSpacing={2}>
        {text}
      </text>
    </g>
  );
}

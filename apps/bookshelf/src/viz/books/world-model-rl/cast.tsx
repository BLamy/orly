// The Imagined Experiment: the recurring cast. A trajectory is a pale-blue glowing dot, a sandbox run
// is an amber box with a clock, the world model is a big violet lens, an anchor is an amber ring, a
// score pair is a violet bead joined to an amber bead, a corrected score is green, a cost bar is red.
// Violet always means imagined, amber always means real, green always means corrected.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const BLUE = '#7cc4ff';
export const BLUE_DEEP = '#2f6fae';
export const AMBER = '#ffb347';
export const AMBER_DEEP = '#a8651a';
export const VIOLET = '#b79cff';
export const VIOLET_DEEP = '#5b3fb0';
export const GREEN = '#5fd68a';
export const RED = '#ff5c6c';
export const CRIMSON = '#a01f3c';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

/** The eight groups' tints: one family of blues, a little different row to row. */
export const ROW_TINTS = ['#9fd4ff', '#86c8ff', '#7cc4ff', '#6fb8f5', '#8fc0ff', '#79b0f0', '#94ccff', '#6aaee8'];

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** progress of t through [a, b], clamped */
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const smooth = (u: number): number => u * u * (3 - 2 * u);
export const easeOut = (u: number): number => 1 - (1 - u) * (1 - u) * (1 - u);
/** per-item progress from one channel: item i of n with some overlap */
export const stag = (p: number, i: number, n: number, spread = 3): number => clamp(p * (n + spread) - i, 0, 1);
export const fmt = (n: number): string => Math.round(n).toLocaleString('en-US');
/** a repeatable hash in [0, 1) */
export const hash = (a: number, b: number, s = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

// ---------------------------------------------------------------------------
// Gradients. Each chapter puts <CastDefs id="world-model-rl-<n>" /> once at the top.
// ---------------------------------------------------------------------------
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-dot`} cx="38%" cy="34%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="35%" stopColor={BLUE} />
        <stop offset="100%" stopColor={BLUE_DEEP} />
      </radialGradient>
      <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={BLUE} stopOpacity={0.55} />
        <stop offset="100%" stopColor={BLUE} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-amberglow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={AMBER} stopOpacity={0.5} />
        <stop offset="100%" stopColor={AMBER} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-violetglow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={VIOLET} stopOpacity={0.5} />
        <stop offset="100%" stopColor={VIOLET} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-greenglow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={GREEN} stopOpacity={0.5} />
        <stop offset="100%" stopColor={GREEN} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-lens`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#e4d8ff" stopOpacity={0.95} />
        <stop offset="30%" stopColor={VIOLET} stopOpacity={0.75} />
        <stop offset="75%" stopColor={VIOLET_DEEP} stopOpacity={0.55} />
        <stop offset="100%" stopColor="#2a1a5e" stopOpacity={0.7} />
      </linearGradient>
      <linearGradient id={`${id}-box`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd08a" />
        <stop offset="100%" stopColor={AMBER_DEEP} />
      </linearGradient>
      <linearGradient id={`${id}-red`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ff8a95" />
        <stop offset="100%" stopColor="#b8323f" />
      </linearGradient>
      <linearGradient id={`${id}-green`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#9af0b6" />
        <stop offset="100%" stopColor="#2c8a52" />
      </linearGradient>
    </defs>
  );
}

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
      opacity={Math.min(1, opacity)}
      style={{ paintOrder: 'stroke', stroke: colors.BG, strokeWidth: Math.max(3, size * 0.14), strokeLinejoin: 'round' }}
    >
      {children}
    </text>
  );
}

// ---------------------------------------------------------------------------
// A trajectory: a glowing pale-blue dot. `ghost` turns it into a violet outline.
// ---------------------------------------------------------------------------
export function Dot({
  id,
  x,
  y,
  r,
  lit = 0,
  opacity = 1,
  ghost = 0,
  tint,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  lit?: number;
  opacity?: number;
  ghost?: number;
  tint?: string;
}) {
  if (opacity <= 0.01 || r <= 0.2) return null;
  const solid = 1 - ghost;
  return (
    <g opacity={opacity}>
      {solid > 0.01 && (
        <circle cx={x} cy={y} r={r * (2.1 + lit * 0.9)} fill={`url(#${id}-glow)`} opacity={(0.55 + lit * 0.45) * solid} />
      )}
      {solid > 0.01 && <circle cx={x} cy={y} r={r} fill={tint ?? `url(#${id}-dot)`} opacity={solid} />}
      {solid > 0.01 && tint && <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.36} fill="#ffffff" opacity={0.55 * solid} />}
      {lit > 0.01 && <circle cx={x} cy={y} r={r * 0.6} fill="#ffffff" opacity={lit * 0.8 * solid} />}
      {ghost > 0.01 && (
        <circle cx={x} cy={y} r={r} fill={VIOLET} fillOpacity={0.12 * ghost} stroke={VIOLET} strokeWidth={2.2} opacity={ghost} />
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// A sandbox run: an amber rounded box around a clock face. `hand` is the hand's angle in turns.
// ---------------------------------------------------------------------------
export function Sandbox({
  id,
  x,
  y,
  s,
  hand,
  opacity = 1,
  face = 1,
  grey = 0,
}: {
  id: string;
  x: number;
  y: number;
  /** side length */
  s: number;
  hand: number;
  opacity?: number;
  /** how much of the clock face shows */
  face?: number;
  /** 0 amber, 1 greyed out */
  grey?: number;
}) {
  if (opacity <= 0.01 || s <= 0.5) return null;
  const h = s / 2;
  const a = hand * Math.PI * 2 - Math.PI / 2;
  const rr = h * 0.62;
  const stroke = grey > 0.5 ? '#6b7280' : AMBER;
  return (
    <g opacity={opacity}>
      <rect x={x - h} y={y - h} width={s} height={s} rx={s * 0.2} fill={grey > 0.5 ? '#2a2f3a' : `url(#${id}-box)`} fillOpacity={0.28} stroke={stroke} strokeWidth={Math.max(1.5, s * 0.06)} />
      {face > 0.01 && (
        <g opacity={face}>
          <circle cx={x} cy={y} r={rr} fill="none" stroke={stroke} strokeWidth={Math.max(1, s * 0.04)} opacity={0.75} />
          <line x1={x} y1={y} x2={x + Math.cos(a) * rr * 0.92} y2={y + Math.sin(a) * rr * 0.92} stroke={grey > 0.5 ? '#9ca3af' : '#fff1d6'} strokeWidth={Math.max(1.4, s * 0.07)} strokeLinecap="round" />
          <circle cx={x} cy={y} r={Math.max(1.2, s * 0.06)} fill={grey > 0.5 ? '#9ca3af' : '#fff1d6'} />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The world model: a big violet lens (a vesica), with a lit rim and fine inner arcs.
// ---------------------------------------------------------------------------
export function lensPath(cx: number, cy: number, w: number, h: number): string {
  // two circular arcs meeting at the top and bottom points
  const half = h / 2;
  const bulge = Math.max(0.5, w / 2);
  const R = (half * half + bulge * bulge) / (2 * bulge);
  return `M${cx} ${cy - half} A${R} ${R} 0 0 1 ${cx} ${cy + half} A${R} ${R} 0 0 1 ${cx} ${cy - half}Z`;
}

export function Lens({
  id,
  cx,
  cy,
  w,
  h,
  glow = 0,
  phase = 0,
  opacity = 1,
}: {
  id: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  glow?: number;
  /** a slow linear channel: the inner arcs drift with it */
  phase?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01 || h <= 1) return null;
  const arcs: ReactNode[] = [];
  for (let i = 1; i <= 5; i++) {
    const f = ((i / 6 + phase * 0.05) % 1) * 0.9;
    arcs.push(<path key={i} d={lensPath(cx, cy, w * f, h * (0.5 + f * 0.5))} fill="none" stroke="#efe8ff" strokeWidth={1.2} opacity={0.18 + 0.12 * Math.sin(i + phase)} />);
  }
  return (
    <g opacity={opacity}>
      <ellipse cx={cx} cy={cy} rx={w * (1.3 + glow * 0.4)} ry={h * 0.62} fill={`url(#${id}-violetglow)`} opacity={0.5 + glow * 0.5} />
      <path d={lensPath(cx, cy, w, h)} fill={`url(#${id}-lens)`} />
      {arcs}
      <path d={lensPath(cx, cy, w, h)} fill="none" stroke="#e9e0ff" strokeWidth={2.5} opacity={0.85} />
      <path d={lensPath(cx - w * 0.12, cy - h * 0.05, w * 0.35, h * 0.6)} fill="#ffffff" opacity={0.1 + glow * 0.15} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// A bead: a shaded ball in one of the cast colours.
// ---------------------------------------------------------------------------
export function Bead({ x, y, r, color, opacity = 1, ring = 0 }: { x: number; y: number; r: number; color: string; opacity?: number; ring?: number }) {
  if (opacity <= 0.01 || r <= 0.2) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.9} fill={color} opacity={0.14} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.38} fill="#ffffff" opacity={0.5} />
      {ring > 0.01 && <circle cx={x} cy={y} r={r * 1.55} fill="none" stroke={color} strokeWidth={2} opacity={ring} />}
    </g>
  );
}

/** A score pair: violet predicted bead joined to an amber measured bead. */
export function Pair({ x1, y1, x2, y2, r, opacity = 1 }: { x1: number; y1: number; x2: number; y2: number; r: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#d8cfe8" strokeWidth={Math.max(2, r * 0.35)} strokeLinecap="round" opacity={0.7} />
      <Bead x={x1} y={y1} r={r} color={VIOLET} />
      <Bead x={x2} y={y2} r={r} color={AMBER} />
    </g>
  );
}

/** A curly brace from (x1,y1) to (x2,y2), bulging to the left of the direction of travel by `depth`. */
export function bracePath(x1: number, y1: number, x2: number, y2: number, depth: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = uy;
  const ny = -ux;
  const p = (along: number, out: number) => `${(x1 + ux * along + nx * out).toFixed(1)} ${(y1 + uy * along + ny * out).toFixed(1)}`;
  const q = depth;
  return `M${p(0, 0)} Q${p(0, q * 0.5)} ${p(q * 0.6, q * 0.5)} L${p(len / 2 - q * 0.6, q * 0.5)} Q${p(len / 2, q * 0.5)} ${p(len / 2, q)} Q${p(len / 2, q * 0.5)} ${p(len / 2 + q * 0.6, q * 0.5)} L${p(len - q * 0.6, q * 0.5)} Q${p(len, q * 0.5)} ${p(len, 0)}`;
}

/** A rounded cost bar of GPU-hours. `w` is its drawn length. */
export function CostBar({ id, x, y, w, h, kind, opacity = 1 }: { id: string; x: number; y: number; w: number; h: number; kind: 'red' | 'green'; opacity?: number }) {
  if (opacity <= 0.01 || w <= 0.5) return null;
  const c = kind === 'red' ? RED : GREEN;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - h * 0.25} width={w} height={h * 1.5} rx={h * 0.75} fill={c} opacity={0.1} />
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={`url(#${id}-${kind})`} />
      <rect x={x + h * 0.3} y={y + h * 0.14} width={Math.max(0, w - h * 0.6)} height={h * 0.18} rx={h * 0.09} fill="#ffffff" opacity={0.28} />
    </g>
  );
}

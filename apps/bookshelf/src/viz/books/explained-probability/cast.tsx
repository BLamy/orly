// Probability — the recurring cast: the amber guess, the blue evidence, the rose truth, a die, a ping,
// the robot, and the small helpers every chapter uses to place them.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ───────────── palette (the plan's look.cast) ─────────────
export const AMBER = '#fbbf24'; // the guess: what we currently believe (the only amber thing)
export const AMBER_HI = '#fde68a';
export const AMBER_LO = '#b45309';
export const BLUE = '#60a5fa'; // the evidence: one observation, a die roll, a ping
export const BLUE_HI = '#dbeafe';
export const BLUE_LO = '#1d4ed8';
export const ROSE = '#fb7185'; // the truth: the sick, the real robot
export const ROSE_LO = '#9f1239';
export const GREEN = '#34d399'; // right
export const INK = '#f1f5f9'; // text
export const DIM = '#a3b1c6'; // secondary text
export const GREY = '#7d8ba3'; // a person nobody has tested yet, an empty slot
export const SHADOW = '#05070c';

export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────── maths ─────────────
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const t = clamp(u);
  return t * t * (3 - 2 * t);
};
/** 0 → 1 as v goes from a to b */
export const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
/** progress of item i of n from one channel p in 0..1 */
export const stagger = (p: number, i: number, n: number, spread = 1.5) => clamp(p * (n + spread) - i, 0, 1);
/** a bump that rises and falls back as u goes 0 → 1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp(u));
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

// ───────────── text ─────────────
export function T({
  x, y, size = 28, color = INK, weight = 500, anchor = 'start', o = 1, family = UI, children, halo = false, italic,
}: {
  x: number; y: number; size?: number; color?: string; weight?: number; anchor?: 'start' | 'middle' | 'end';
  o?: number; family?: string; children: ReactNode; halo?: boolean; italic?: boolean;
}) {
  if (o < 0.01) return null;
  return (
    <text
      x={x} y={y} fontSize={size} fill={color} fontWeight={weight} textAnchor={anchor} opacity={o}
      fontFamily={family} fontStyle={italic ? 'italic' : undefined}
      stroke={halo ? SHADOW : undefined} strokeWidth={halo ? size * 0.22 : undefined}
      strokeOpacity={halo ? 0.85 : undefined} strokeLinejoin="round"
      style={halo ? { paintOrder: 'stroke' } : undefined}
    >
      {children}
    </text>
  );
}

/** A line struck through a word that has just been ruled out. */
export function Strike({ x1, x2, y, u, color = ROSE }: { x1: number; x2: number; y: number; u: number; color?: string }) {
  if (u < 0.01) return null;
  return <line x1={x1} y1={y} x2={lerp(x1, x2, u)} y2={y} stroke={color} strokeWidth={5} strokeLinecap="round" />;
}

// ───────────── a die ─────────────
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** A white die with real thickness: a darker side face and a lit top face. `face` 0 draws a blank "meh" face. */
export function Die({
  x, y, size, face, rot = 0, o = 1, id,
}: { x: number; y: number; size: number; face: number; rot?: number; o?: number; id: string }) {
  if (o < 0.01) return null;
  const h = size / 2;
  const pip = size * 0.095;
  const d = size * 0.26;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o}>
      <rect x={-h + size * 0.07} y={-h + size * 0.1} width={size} height={size} rx={size * 0.2} fill={SHADOW} opacity={0.55} />
      <rect x={-h} y={-h} width={size} height={size} rx={size * 0.2} fill={`url(#${id}-die)`} />
      <rect x={-h} y={-h} width={size} height={size} rx={size * 0.2} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={Math.max(1, size * 0.02)} />
      {face > 0 &&
        PIPS[face].map(([px, py], i) => <circle key={i} cx={px * d} cy={py * d} r={pip} fill="#1e293b" />)}
      {face === 0 && (
        <g stroke="#1e293b" strokeWidth={size * 0.06} strokeLinecap="round" fill="none">
          <line x1={-d * 0.9} y1={-d * 0.55} x2={-d * 0.45} y2={-d * 0.55} />
          <line x1={d * 0.45} y1={-d * 0.55} x2={d * 0.9} y2={-d * 0.55} />
          <line x1={-d * 0.7} y1={d * 0.6} x2={d * 0.7} y2={d * 0.6} />
        </g>
      )}
    </g>
  );
}

export function DieDefs({ id }: { id: string }) {
  return (
    <linearGradient id={`${id}-die`} x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stopColor="#ffffff" />
      <stop offset="0.55" stopColor="#e5e9f0" />
      <stop offset="1" stopColor="#aab4c3" />
    </linearGradient>
  );
}

// ───────────── a ping (one observation) ─────────────
export function Ping({
  x, y, size = 11, o = 1, color = BLUE, width = 4, glow = true,
}: { x: number; y: number; size?: number; o?: number; color?: string; width?: number; glow?: boolean }) {
  if (o < 0.01) return null;
  return (
    <g opacity={o} strokeLinecap="round">
      {glow && <circle cx={x} cy={y} r={size * 1.9} fill={color} opacity={0.16} />}
      <g stroke={color} strokeWidth={width}>
        <line x1={x - size} y1={y - size} x2={x + size} y2={y + size} />
        <line x1={x - size} y1={y + size} x2={x + size} y2={y - size} />
      </g>
    </g>
  );
}

// ───────────── the robot (the truth, on wheels) ─────────────
/** Sits with its wheels on y. `spin` turns the wheels; `blink` 0..1 lights the antenna. */
export function Robot({
  x, y, s = 1, o = 1, spin = 0, blink = 0, id,
}: { x: number; y: number; s?: number; o?: number; spin?: number; blink?: number; id: string }) {
  if (o < 0.01) return null;
  const wheel = (cx: number) => (
    <g transform={`translate(${cx} -9) rotate(${spin})`}>
      <circle r={9} fill="#1f2937" stroke={ROSE} strokeWidth={2.5} />
      <line x1={-6} y1={0} x2={6} y2={0} stroke={ROSE} strokeWidth={2} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <ellipse cx={0} cy={1} rx={30} ry={4} fill={SHADOW} opacity={0.5} />
      <rect x={-26} y={-50} width={52} height={36} rx={10} fill={`url(#${id}-robot)`} />
      <rect x={-17} y={-43} width={34} height={16} rx={6} fill="#2a0a14" />
      <circle cx={-8} cy={-35} r={3.6} fill={ROSE} />
      <circle cx={8} cy={-35} r={3.6} fill={ROSE} />
      <line x1={0} y1={-50} x2={0} y2={-62} stroke={ROSE} strokeWidth={2.5} />
      <circle cx={0} cy={-64} r={4 + blink * 2} fill={ROSE} opacity={0.6 + 0.4 * blink} />
      {wheel(-15)}
      {wheel(15)}
    </g>
  );
}

export function RobotDefs({ id }: { id: string }) {
  return (
    <linearGradient id={`${id}-robot`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fda4af" />
      <stop offset="0.5" stopColor={ROSE} />
      <stop offset="1" stopColor={ROSE_LO} />
    </linearGradient>
  );
}

// ───────────── curves ─────────────
/** An SVG path through f sampled on [x0, x1] (in stage px). `close` drops it to the baseline for a fill. */
export function curvePath(f: (x: number) => number, x0: number, x1: number, n = 120, close?: number): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    d += `${i ? 'L' : 'M'}${x.toFixed(1)},${f(x).toFixed(1)}`;
  }
  if (close !== undefined) d += `L${x1.toFixed(1)},${close}L${x0.toFixed(1)},${close}Z`;
  return d;
}

/** Normal density. */
export const npdf = (x: number, mu: number, sd: number) =>
  Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));

/** A vertical amber/blue/whatever gradient for filling a hump: bright at the top, gone at the floor. */
export function HumpGradient({ id, color, top = 0.55 }: { id: string; color: string; top?: number }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={color} stopOpacity={top} />
      <stop offset="1" stopColor={color} stopOpacity={0.04} />
    </linearGradient>
  );
}

/** A soft radial glow, for layered light behind a hero. */
export function GlowGradient({ id, color }: { id: string; color: string }) {
  return (
    <radialGradient id={id}>
      <stop offset="0" stopColor={color} stopOpacity={0.35} />
      <stop offset="0.5" stopColor={color} stopOpacity={0.1} />
      <stop offset="1" stopColor={color} stopOpacity={0} />
    </radialGradient>
  );
}

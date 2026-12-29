// Training T-Rex: the recurring cast. The green chip (one worker), the orange micro-batch card, the blue index tape,
// the hexagonal problem crystal, the grey gate, the verdict stamp, and the small helpers every chapter uses.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const C = {
  chip: '#3a8b3a',
  chipDeep: '#1d4a20',
  chipLit: '#7ee08a',
  chipRim: '#8fe39a',
  stage: ['#a7f3b0', '#6fd982', '#46bb63', '#2f9a4e'] as readonly string[],
  orange: '#fb923c',
  orangeHi: '#fed7aa',
  tape: '#60a5fa',
  tapeDeep: '#1e3a5f',
  tapeHi: '#bfdbfe',
  gate: '#94a3b8',
  bad: '#fb7185',
  good: '#34d399',
  amber: '#fbbf24',
  violet: '#a78bfa',
  text: colors.TEXT,
  muted: colors.MUTED,
} as const;

export const UI = colors.font.ui;
export const MONO = colors.font.mono;

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** progress of v through [a, b] */
export const seg = (v: number, a: number, b: number): number => clamp01((v - a) / (b - a));
/** item i of n, staggered from one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp01(p * (n + spread) - i);
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** small overshoot, for stamps */
export const popS = (u: number): number => {
  const c = 1.9;
  const v = clamp01(u) - 1;
  return 1 + (c + 1) * v * v * v + c * v * v;
};
/** estimated text width (no measuring in a pure render) */
export const tw = (text: string, size: number, mono = false): number => text.length * size * (mono ? 0.6 : 0.54);
/** a number with thousands separators */
export const fmt = (n: number): string => Math.round(n).toLocaleString('en-US');

// ------------------------------------------------------------------ text

export function T({
  x,
  y,
  children,
  size = 28,
  color = C.text,
  o = 1,
  anchor = 'start',
  weight = 600,
  mono = false,
  ls,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  ls?: number;
}) {
  if (o <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={o}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : UI}
      letterSpacing={ls}
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

/** soft glow made of layered translucent shapes (cheaper than a filter) */
export function Glow({ x, y, r, color, o = 1 }: { x: number; y: number; r: number; color: string; o?: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.07} />
      <circle cx={x} cy={y} r={r * 0.66} fill={color} opacity={0.09} />
      <circle cx={x} cy={y} r={r * 0.36} fill={color} opacity={0.12} />
    </g>
  );
}

// ------------------------------------------------------------------ chip (one worker)

/** gradient defs for the chip, once per chapter */
export function ChipDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-chip`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4fae52" />
        <stop offset="1" stopColor="#1f5523" />
      </linearGradient>
      <linearGradient id={`${id}-chipLit`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c8f7cf" />
        <stop offset="1" stopColor="#55c968" />
      </linearGradient>
    </>
  );
}

/**
 * One chip: a rounded body with a lighter die in the middle. `lit` 0..1 brightens it; `tint` recolors the die.
 * (x, y) is the centre.
 */
export function Chip({
  id,
  x,
  y,
  w,
  h,
  lit = 0,
  tint,
  o = 1,
  rim,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lit?: number;
  tint?: string;
  o?: number;
  rim?: string;
}) {
  if (o <= 0.002) return null;
  const r = Math.min(w, h) * 0.16;
  const dw = w * 0.56;
  const dh = h * 0.56;
  return (
    <g opacity={o}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill={`url(#${id}-chip)`} stroke={rim ?? C.chipRim} strokeOpacity={0.55} strokeWidth={1} />
      {lit > 0.01 && <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill={`url(#${id}-chipLit)`} opacity={lit} />}
      <rect x={x - dw / 2} y={y - dh / 2} width={dw} height={dh} rx={r * 0.6} fill={tint ?? '#7ccf84'} opacity={0.35 + 0.4 * lit} />
    </g>
  );
}

// ------------------------------------------------------------------ micro-batch card

/** An orange card with a dot: one training sequence. (x, y) centre. */
export function Card({ x, y, w = 56, h = 36, o = 1, color = C.orange }: { x: number; y: number; w?: number; h?: number; o?: number; color?: string }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      <rect x={x - w / 2 + 5} y={y - h / 2 - 5} width={w} height={h} rx={6} fill={color} opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill="#2a1708" stroke={color} strokeWidth={2.5} />
      <circle cx={x - w / 2 + h / 2} cy={y} r={h * 0.22} fill={color} />
      <line x1={x - w / 2 + h * 0.9} y1={y - h * 0.12} x2={x + w / 2 - 8} y2={y - h * 0.12} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.8} />
      <line x1={x - w / 2 + h * 0.9} y1={y + h * 0.16} x2={x + w / 2 - 14} y2={y + h * 0.16} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.5} />
    </g>
  );
}

// ------------------------------------------------------------------ hexagon (a problem structure)

export function hexPoints(x: number, y: number, r: number, push: readonly number[] = [], rot = 0): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = rot + (Math.PI / 3) * i - Math.PI / 2;
    const rr = r * (1 + (push[i] ?? 0));
    pts.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export function Hex({
  x,
  y,
  r,
  color,
  o = 1,
  push,
  fillO = 0.28,
  sw = 2.5,
  rot = 0,
}: {
  x: number;
  y: number;
  r: number;
  color: string;
  o?: number;
  push?: readonly number[];
  fillO?: number;
  sw?: number;
  rot?: number;
}) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      <polygon points={hexPoints(x, y, r, push, rot)} fill={color} fillOpacity={fillO} stroke={color} strokeWidth={sw} strokeLinejoin="round" />
      <polygon points={hexPoints(x, y - r * 0.08, r * 0.55, push, rot)} fill={color} fillOpacity={0.22} />
    </g>
  );
}

// ------------------------------------------------------------------ verdict stamp

/** A round stamp: a check for pass, a cross for fail, with an optional word. (x, y) centre. */
export function Stamp({
  x,
  y,
  r = 44,
  pass,
  u = 1,
  word,
  wordSize = 30,
  o = 1,
}: {
  x: number;
  y: number;
  r?: number;
  pass: boolean;
  u?: number;
  word?: string;
  wordSize?: number;
  o?: number;
}) {
  if (u <= 0.002 || o <= 0.002) return null;
  const s = lerp(1.8, 1, popS(u));
  const col = pass ? C.good : C.bad;
  const k = r * 0.45;
  return (
    <g opacity={clamp01(u * 2) * o} transform={`translate(${x} ${y}) scale(${s}) rotate(${pass ? -6 : 8})`}>
      <circle r={r} fill="#0b0f14" fillOpacity={0.6} stroke={col} strokeWidth={4} />
      <circle r={r - 7} fill="none" stroke={col} strokeWidth={1.5} opacity={0.6} />
      {pass ? (
        <path d={`M ${-k} 0 L ${-k * 0.25} ${k * 0.75} L ${k} ${-k * 0.7}`} fill="none" stroke={col} strokeWidth={r * 0.16} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d={`M ${-k} ${-k} L ${k} ${k} M ${k} ${-k} L ${-k} ${k}`} stroke={col} strokeWidth={r * 0.16} strokeLinecap="round" />
      )}
      {word && (
        <text x={r + 14} y={2} fontSize={wordSize} fontWeight={800} fill={col} fontFamily={UI} dominantBaseline="middle" letterSpacing={2}>
          {word}
        </text>
      )}
    </g>
  );
}

// ------------------------------------------------------------------ node block (one server of 16 chips)

/** A server: 16 chips in a 4 x 4 block. (x, y) centre. `lit` per chip via a function. */
export function NodeBlock({
  id,
  x,
  y,
  pitch = 22,
  lit = () => 0,
  o = 1,
  frame = C.chipRim,
  frameO = 0.4,
}: {
  id: string;
  x: number;
  y: number;
  pitch?: number;
  lit?: (i: number) => number;
  o?: number;
  frame?: string;
  frameO?: number;
}) {
  if (o <= 0.002) return null;
  const s = pitch * 4;
  const cw = pitch * 0.8;
  const chips: ReactNode[] = [];
  for (let i = 0; i < 16; i++) {
    const cx = x - s / 2 + pitch * (i % 4) + pitch / 2;
    const cy = y - s / 2 + pitch * Math.floor(i / 4) + pitch / 2;
    chips.push(<Chip key={i} id={id} x={cx} y={cy} w={cw} h={cw} lit={lit(i)} />);
  }
  return (
    <g opacity={o}>
      <rect x={x - s / 2 - 8} y={y - s / 2 - 8} width={s + 16} height={s + 16} rx={10} fill="#0c1510" fillOpacity={0.7} stroke={frame} strokeOpacity={frameO} strokeWidth={2} />
      {chips}
    </g>
  );
}

/** a curly brace from (x1, y) to (x2, y), opening downwards when `down` */
export function braceH(x1: number, x2: number, y: number, h = 12, down = true): string {
  const m = (x1 + x2) / 2;
  const d = down ? 1 : -1;
  return `M ${x1} ${y} q 0 ${d * h} ${h} ${d * h} L ${m - h} ${y + d * h} q ${h} 0 ${h} ${d * h} q 0 ${-d * h} ${h} ${-d * h} L ${x2 - h} ${y + d * h} q ${h} 0 ${h} ${-d * h}`;
}
/** a curly brace from (x, y1) to (x, y2), opening to the right when `right` */
export function braceV(x: number, y1: number, y2: number, w = 12, right = false): string {
  const m = (y1 + y2) / 2;
  const d = right ? 1 : -1;
  return `M ${x} ${y1} q ${d * w} 0 ${d * w} ${w} L ${x + d * w} ${m - w} q 0 ${w} ${d * w} ${w} q ${-d * w} 0 ${-d * w} ${w} L ${x + d * w} ${y2 - w} q 0 ${w} ${-d * w} ${w}`;
}

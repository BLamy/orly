// Proof or It Didn't Happen: the recurring cast. The slate kernel stamp, the orange judge, the violet proposer hand,
// formula tiles, the ruled proof sheet, ticks and crosses, and the small text helpers every chapter uses.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const C = {
  kernel: '#2f9e8f',
  kernelHi: '#6fd6c6',
  kernelDark: '#17524b',
  slate: '#334150',
  slateHi: '#5b6c80',
  slateDark: '#1a222c',
  judge: '#e8943a',
  judgeHi: '#ffc27a',
  judgeDark: '#9a5414',
  prop: '#6a3f9e',
  propHi: '#b38ae6',
  propDark: '#3b2160',
  pass: '#3fae5a',
  passHi: '#6ad884',
  fail: '#d6454a',
  failHi: '#f2777a',
  paper: '#e9e4d8',
  paperDark: '#c9c2b2',
  ink: '#2a2833',
  inkSoft: '#6d6878',
  grain: '#8da2be',
  text: colors.TEXT,
  muted: colors.MUTED,
} as const;

export const UI = colors.font.ui;
export const MONO = colors.font.mono;

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** progress of v through [a, b] */
export const seg = (v: number, a: number, b: number): number => clamp01((v - a) / (b - a));
/** item i of n from one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp01(p * (n + spread) - i);
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** small overshoot, for stamps and badges */
export const popS = (u: number): number => {
  const c = 1.9;
  const v = clamp01(u) - 1;
  return 1 + (c + 1) * v * v * v + c * v * v;
};
/** a bump 0 → 1 → 0 over u in [0, 1] */
export const bump = (u: number): number => Math.sin(Math.PI * clamp01(u));
/** estimated text width (no measuring in a pure render) */
export const tw = (text: string, size: number, mono = false): number => text.length * size * (mono ? 0.6 : 0.54);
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
      opacity={clamp01(o)}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : UI}
      letterSpacing={ls}
    >
      {children}
    </text>
  );
}

// ------------------------------------------------------------------ marks

/** A tick; (x, y) is its centre, r about half its width. */
export function Tick({ x, y, r, color = C.pass, o = 1, w, draw = 1 }: { x: number; y: number; r: number; color?: string; o?: number; w?: number; draw?: number }) {
  if (o <= 0.002 || draw <= 0) return null;
  const d = `M ${x - r * 0.62} ${y + r * 0.02} L ${x - r * 0.16} ${y + r * 0.5} L ${x + r * 0.7} ${y - r * 0.52}`;
  const len = r * 2.0;
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={w ?? r * 0.32}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={clamp01(o)}
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp01(draw))}
    />
  );
}

/** A cross; (x, y) is its centre. */
export function Cross({ x, y, r, color = C.fail, o = 1, w, draw = 1 }: { x: number; y: number; r: number; color?: string; o?: number; w?: number; draw?: number }) {
  if (o <= 0.002 || draw <= 0) return null;
  const a = clamp01(draw * 2);
  const b = clamp01(draw * 2 - 1);
  const k = r * 0.6;
  return (
    <g opacity={clamp01(o)} stroke={color} strokeWidth={w ?? r * 0.3} strokeLinecap="round" fill="none">
      <line x1={x - k} y1={y - k} x2={x - k + 2 * k * a} y2={y - k + 2 * k * a} />
      {b > 0 && <line x1={x + k} y1={y - k} x2={x + k - 2 * k * b} y2={y - k + 2 * k * b} />}
    </g>
  );
}

/** Soft glow from layered translucent circles. */
export function Glow({ x, y, r, color, o = 1 }: { x: number; y: number; r: number; color: string; o?: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={clamp01(o)}>
      {[1, 0.75, 0.52, 0.32].map((k, i) => (
        <circle key={i} cx={x} cy={y} r={r * k} fill={color} opacity={0.06 + i * 0.035} />
      ))}
    </g>
  );
}

/** A round stamp impression: a ring with a tick or a cross inside. */
export function Seal({ x, y, r, ok, o = 1, s = 1, label }: { x: number; y: number; r: number; ok: boolean; o?: number; s?: number; label?: string }) {
  if (o <= 0.002) return null;
  const col = ok ? C.pass : C.fail;
  return (
    <g opacity={clamp01(o)} transform={`translate(${x} ${y}) scale(${s}) rotate(-8)`}>
      <circle r={r} fill={col} opacity={0.16} />
      <circle r={r} fill="none" stroke={col} strokeWidth={r * 0.09} />
      <circle r={r * 0.82} fill="none" stroke={col} strokeWidth={r * 0.03} opacity={0.8} />
      {label ? (
        <text y={r * 0.12} fontSize={r * 0.36} textAnchor="middle" fill={col} fontFamily={UI} fontWeight={800} letterSpacing={1}>
          {label}
        </text>
      ) : ok ? (
        <Tick x={0} y={0} r={r * 0.6} color={col} />
      ) : (
        <Cross x={0} y={0} r={r * 0.62} color={col} />
      )}
    </g>
  );
}

// ------------------------------------------------------------------ the kernel

/**
 * The kernel: a heavy slate stamp with one round slot. (x, y) is the middle of its face, the bottom edge that
 * presses down. At s = 1 it is 176 wide and 200 tall. `slot` colours the round slot (lit 0..1).
 */
export function Kernel({
  uid,
  x,
  y,
  s = 1,
  o = 1,
  slot = C.kernelHi,
  lit = 0,
  grey = 0,
}: {
  uid: string;
  x: number;
  y: number;
  s?: number;
  o?: number;
  slot?: string;
  lit?: number;
  grey?: number;
}) {
  if (o <= 0.002 || s <= 0.001) return null;
  const g = clamp01(grey);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o) * (1 - 0.55 * g)}>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.slateHi} />
          <stop offset="0.45" stopColor={C.slate} />
          <stop offset="1" stopColor={C.slateDark} />
        </linearGradient>
        <linearGradient id={`${uid}-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.kernelHi} />
          <stop offset="1" stopColor={C.kernelDark} />
        </linearGradient>
        <radialGradient id={`${uid}-knob`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#8a9bb0" />
          <stop offset="0.5" stopColor={C.slate} />
          <stop offset="1" stopColor={C.slateDark} />
        </radialGradient>
        <radialGradient id={`${uid}-slot`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={slot} stopOpacity={0.35 + 0.65 * lit} />
          <stop offset="1" stopColor="#05080d" stopOpacity={1} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={6} rx={100} ry={10} fill="#000" opacity={0.35} />
      <rect x={-13} y={-160} width={26} height={44} fill={`url(#${uid}-body)`} />
      <circle cx={0} cy={-176} r={25} fill={`url(#${uid}-knob)`} />
      <path d="M -14 -190 A 18 18 0 0 1 10 -196" stroke="#c4d0de" strokeWidth={3} fill="none" opacity={0.6} strokeLinecap="round" />
      <rect x={-54} y={-126} width={108} height={20} rx={7} fill={`url(#${uid}-body)`} />
      <rect x={-80} y={-110} width={160} height={92} rx={14} fill={`url(#${uid}-body)`} />
      <path d="M -66 -109 L 66 -109" stroke="#aebdcf" strokeWidth={2.5} opacity={0.55} strokeLinecap="round" />
      <rect x={-80} y={-44} width={160} height={9} fill={C.kernel} opacity={0.9} />
      <circle cx={0} cy={-76} r={21} fill="#0b1016" />
      <circle cx={0} cy={-76} r={17} fill={`url(#${uid}-slot)`} />
      {lit > 0.01 && <circle cx={0} cy={-76} r={17 + 10 * lit} fill={slot} opacity={0.18 * lit} />}
      <circle cx={0} cy={-76} r={21} fill="none" stroke={C.kernel} strokeWidth={2} opacity={0.8} />
      <rect x={-88} y={-22} width={176} height={22} rx={5} fill={`url(#${uid}-face)`} />
      <path d="M -82 -21 L 82 -21" stroke="#c8fff6" strokeWidth={1.5} opacity={0.6} />
    </g>
  );
}

// ------------------------------------------------------------------ the judge

/** The judge: a round orange speech-bubble face. (x, y) is its centre; r its radius. */
export function Judge({
  uid,
  x,
  y,
  r = 60,
  o = 1,
  lean = 0,
  look = 0,
  smile = 0.4,
  grey = 0,
}: {
  uid: string;
  x: number;
  y: number;
  r?: number;
  o?: number;
  lean?: number;
  look?: number;
  smile?: number;
  grey?: number;
}) {
  if (o <= 0.002 || r <= 0.5) return null;
  const k = r / 60;
  const ex = 4 * look;
  return (
    <g transform={`translate(${x} ${y}) rotate(${lean}) scale(${k})`} opacity={clamp01(o) * (1 - 0.55 * clamp01(grey))}>
      <defs>
        <radialGradient id={`${uid}-face`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor={C.judgeHi} />
          <stop offset="0.55" stopColor={C.judge} />
          <stop offset="1" stopColor={C.judgeDark} />
        </radialGradient>
      </defs>
      <path d="M -34 44 L -52 76 L -8 56 Z" fill={C.judgeDark} />
      <circle r={60} fill={`url(#${uid}-face)`} />
      <path d="M -40 -38 A 52 52 0 0 1 10 -54" stroke="#ffe2bd" strokeWidth={4} fill="none" opacity={0.55} strokeLinecap="round" />
      <ellipse cx={-20} cy={-10} rx={11} ry={13} fill="#fff7ea" />
      <ellipse cx={20} cy={-10} rx={11} ry={13} fill="#fff7ea" />
      <circle cx={-20 + ex} cy={-8} r={5.5} fill="#3a2208" />
      <circle cx={20 + ex} cy={-8} r={5.5} fill="#3a2208" />
      <path d={`M -20 24 Q 0 ${24 + 18 * smile} 20 24`} stroke="#5a300c" strokeWidth={4.5} fill="none" strokeLinecap="round" />
    </g>
  );
}

// ------------------------------------------------------------------ the proposer

/**
 * The proposer: a violet open hand, palm up, reaching right. (x, y) is the top of the fingers, where a tile rests;
 * s = 1 is about 150 wide.
 */
export function Hand({ uid, x, y, s = 1, o = 1, grey = 0, flip = false }: { uid: string; x: number; y: number; s?: number; o?: number; grey?: number; flip?: boolean }) {
  if (o <= 0.002 || s <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={clamp01(o) * (1 - 0.55 * clamp01(grey))}>
      <defs>
        <linearGradient id={`${uid}-hand`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.propHi} />
          <stop offset="0.5" stopColor={C.prop} />
          <stop offset="1" stopColor={C.propDark} />
        </linearGradient>
      </defs>
      <rect x={-150} y={-2} width={46} height={40} rx={8} fill={C.propDark} />
      <path
        d="M -110 0 C -96 -4 -60 -2 -20 0 L 26 0 C 40 0 44 8 40 14 C 36 18 30 18 24 18 L -10 18 C 6 20 8 26 4 30 C 0 34 -10 34 -20 34 C -50 38 -90 40 -110 36 Z"
        fill={`url(#${uid}-hand)`}
      />
      <path d="M -100 1 C -70 -2 -40 -1 24 1" stroke="#e3d1ff" strokeWidth={2.5} fill="none" opacity={0.6} strokeLinecap="round" />
      <path d="M -10 18 L 22 18" stroke={C.propDark} strokeWidth={2} opacity={0.7} />
      <path d="M -70 2 C -66 -16 -54 -30 -44 -30 C -36 -30 -36 -22 -40 -14 C -44 -8 -48 -2 -50 2 Z" fill={`url(#${uid}-hand)`} />
    </g>
  );
}

// ------------------------------------------------------------------ tiles and sheets

/** A formula tile with a little thickness. (x, y) is its centre. */
export function Tile({
  x,
  y,
  w,
  h = 54,
  text,
  size = 26,
  fill = C.paper,
  ink = C.ink,
  edge,
  o = 1,
  rot = 0,
  s = 1,
  ring,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  text?: string;
  size?: number;
  fill?: string;
  ink?: string;
  edge?: string;
  o?: number;
  rot?: number;
  s?: number;
  ring?: string;
}) {
  if (o <= 0.002 || s <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={clamp01(o)}>
      <rect x={-w / 2} y={-h / 2 + 5} width={w} height={h} rx={9} fill={edge ?? '#00000088'} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={9} fill={fill} />
      <rect x={-w / 2 + 3} y={-h / 2 + 2} width={w - 6} height={h * 0.32} rx={7} fill="#ffffff" opacity={0.14} />
      {ring && <rect x={-w / 2 - 4} y={-h / 2 - 4} width={w + 8} height={h + 13} rx={12} fill="none" stroke={ring} strokeWidth={3} />}
      {text && (
        <text y={size * 0.36} fontSize={size} textAnchor="middle" fill={ink} fontFamily={MONO} fontWeight={700}>
          {text}
        </text>
      )}
    </g>
  );
}

/** Ruled paper. (x, y) top-left. Lines every `rule` px from `top`. */
export function Paper({
  x,
  y,
  w,
  h,
  o = 1,
  rule = 0,
  top = 0,
  margin = 0,
  frame,
  frameW = 6,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  o?: number;
  rule?: number;
  top?: number;
  margin?: number;
  frame?: string;
  frameW?: number;
  children?: ReactNode;
}) {
  if (o <= 0.002 || w <= 1 || h <= 1) return null;
  const lines: number[] = [];
  if (rule > 0) for (let ly = y + top; ly < y + h - 6; ly += rule) lines.push(ly);
  return (
    <g opacity={clamp01(o)}>
      <rect x={x + 10} y={y + 14} width={w} height={h} rx={10} fill="#000" opacity={0.4} />
      <rect x={x} y={y} width={w} height={h} rx={10} fill={C.paper} />
      <rect x={x} y={y + h * 0.55} width={w} height={h * 0.45} rx={10} fill={C.paperDark} opacity={0.25} />
      {lines.map((ly) => (
        <line key={ly} x1={x + 14} x2={x + w - 14} y1={ly} y2={ly} stroke="#9fb4c8" strokeWidth={1.5} opacity={0.55} />
      ))}
      {margin > 0 && <line x1={x + margin} x2={x + margin} y1={y + 10} y2={y + h - 10} stroke="#d98a8a" strokeWidth={1.5} opacity={0.6} />}
      {frame && <rect x={x - frameW / 2} y={y - frameW / 2} width={w + frameW} height={h + frameW} rx={12} fill="none" stroke={frame} strokeWidth={frameW} />}
      {children}
    </g>
  );
}

/** A plain speech bubble; (x, y) top-left, tail at the bottom-left by default. */
export function Bubble({
  x,
  y,
  w,
  h,
  o = 1,
  fill = '#f4f1ea',
  stroke,
  tail = 'bl',
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  o?: number;
  fill?: string;
  stroke?: string;
  tail?: 'bl' | 'br' | 'none';
  children?: ReactNode;
}) {
  if (o <= 0.002) return null;
  const tx = tail === 'br' ? x + w - 40 : x + 34;
  const tailPath = tail === 'none' ? '' : tail === 'br' ? `M ${tx} ${y + h - 2} L ${tx + 22} ${y + h + 26} L ${tx - 14} ${y + h - 2} Z` : `M ${tx} ${y + h - 2} L ${tx - 22} ${y + h + 26} L ${tx + 14} ${y + h - 2} Z`;
  return (
    <g opacity={clamp01(o)}>
      {tailPath && <path d={tailPath} fill={fill} stroke={stroke} strokeWidth={stroke ? 3 : 0} />}
      <rect x={x} y={y} width={w} height={h} rx={Math.min(26, h / 2)} fill={fill} stroke={stroke} strokeWidth={stroke ? 3 : 0} />
      {tailPath && stroke && <path d={tailPath.replace(/ Z$/, '')} fill={fill} />}
      {children}
    </g>
  );
}

/** A plain person: head and shoulders. (x, y) is the top of the head. */
export function Person({ x, y, s = 1, color = '#cbd5e1', o = 1 }: { x: number; y: number; s?: number; color?: string; o?: number }) {
  if (o <= 0.002) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)} fill={color}>
      <circle cx={0} cy={22} r={22} />
      <path d="M -40 96 C -40 64 -24 52 0 52 C 24 52 40 64 40 96 Z" />
    </g>
  );
}

/** A small robot head. (x, y) is its centre. */
export function Robot({ x, y, s = 1, color = '#94a3b8', o = 1 }: { x: number; y: number; s?: number; color?: string; o?: number }) {
  if (o <= 0.002) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)}>
      <line x1={0} y1={-44} x2={0} y2={-30} stroke={color} strokeWidth={4} />
      <circle cx={0} cy={-48} r={6} fill={color} />
      <rect x={-34} y={-30} width={68} height={56} rx={14} fill={color} />
      <circle cx={-13} cy={-4} r={7} fill="#0b1220" />
      <circle cx={13} cy={-4} r={7} fill="#0b1220" />
      <rect x={-14} y={12} width={28} height={5} rx={2} fill="#0b1220" />
    </g>
  );
}

/** A magnifying glass. (x, y) is the lens centre. */
export function Magnifier({ x, y, r = 34, color = '#e2e8f0', o = 1, rot = 0 }: { x: number; y: number; r?: number; color?: string; o?: number; rot?: number }) {
  if (o <= 0.002) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={clamp01(o)}>
      <circle r={r} fill="#9fd3ff" opacity={0.12} />
      <circle r={r} fill="none" stroke={color} strokeWidth={r * 0.2} />
      <line x1={r * 0.74} y1={r * 0.74} x2={r * 1.9} y2={r * 1.9} stroke={color} strokeWidth={r * 0.32} strokeLinecap="round" />
    </g>
  );
}

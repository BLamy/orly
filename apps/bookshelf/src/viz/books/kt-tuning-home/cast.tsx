// Tuning at Home: the recurring cast. Weights are blue (ice-blue when frozen), gradients amber, optimizer state red,
// the adapter lime, a card green, processor memory purple, experts orange.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const WEIGHT = '#1f6fb2';
export const WEIGHT_LIT = '#5aa6e8';
export const ICE = '#a9d4f2';
export const GRAD = '#e0a030';
export const OPT = '#c8453b';
export const ADAPTER = '#7bc043';
export const ADAPTER_LIT = '#b6f07a';
export const CARD = '#2e9e5b';
export const CARD_LIT = '#5fd38c';
export const CPU = '#6a4fb3';
export const CPU_LIT = '#a48cf0';
export const EXPERT = '#e8873a';
export const ROUTER = '#2dd4bf';
export const STOCK = '#4a5566';
export const TROUBLE = '#fb7185';
export const RIGHT = '#34d399';
export const INK = colors.TEXT;
export const SOFT = '#b4c2d4';
export const BGHEX = '#0a0e1a';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 → 1 over [a, b] of p, smoothed */
export const smooth = (p: number, a = 0, b = 1) => {
  const u = clamp01((p - a) / (b - a));
  return u * u * (3 - 2 * u);
};
/** a short rise and fall, 0 at both ends */
export const bump = (p: number) => Math.sin(Math.PI * clamp01(p));
/** in, then out */
export const vis = (inn: number, out = 0) => clamp01(inn) * (1 - clamp01(out));
export const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** item i of n, driven by one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 3) => clamp01(p * (n + spread) - i) ;

export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const k = clamp01(t);
  const ch = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, k));
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

/** Gradients shared by every chapter; ids made unique by `uid`. */
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-stage`} cx="50%" cy="45%" r="60%">
        <stop offset="0%" stopColor="#3a5a80" stopOpacity={0.26} />
        <stop offset="100%" stopColor="#3a5a80" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${uid}-shadeX`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.22} />
        <stop offset="35%" stopColor="#ffffff" stopOpacity={0.04} />
        <stop offset="100%" stopColor="#000000" stopOpacity={0.3} />
      </linearGradient>
      <linearGradient id={`${uid}-shadeY`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.18} />
        <stop offset="100%" stopColor="#000000" stopOpacity={0.25} />
      </linearGradient>
      {(['glowBlue', 'glowLime', 'glowGreen', 'glowPurple', 'glowRed', 'glowOrange', 'glowWhite', 'glowTeal'] as const).map((k) => {
        const c = { glowBlue: WEIGHT_LIT, glowLime: ADAPTER_LIT, glowGreen: CARD_LIT, glowPurple: CPU_LIT, glowRed: TROUBLE, glowOrange: EXPERT, glowWhite: '#ffffff', glowTeal: ROUTER }[k];
        return (
          <radialGradient key={k} id={`${uid}-${k}`}>
            <stop offset="0%" stopColor={c} stopOpacity={0.55} />
            <stop offset="100%" stopColor={c} stopOpacity={0} />
          </radialGradient>
        );
      })}
    </defs>
  );
}

export type GlowKind = 'glowBlue' | 'glowLime' | 'glowGreen' | 'glowPurple' | 'glowRed' | 'glowOrange' | 'glowWhite' | 'glowTeal';

export function StageLight({ uid, x = 640, y = 300, rx = 720, ry = 430 }: { uid: string; x?: number; y?: number; rx?: number; ry?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${uid}-stage)`} />;
}

export function Glow({ uid, kind, x, y, r, opacity = 1 }: { uid: string; kind: GlowKind; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.01 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${kind})`} opacity={opacity} />;
}

export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  anchor = 'middle',
  opacity = 1,
  weight = 600,
  family = ui,
  halo = true,
}: {
  x: number;
  y: number;
  text: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
  family?: string;
  halo?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={family}
      fontWeight={weight}
      textAnchor={anchor}
      fill={color}
      opacity={opacity}
      style={halo ? { stroke: BGHEX, strokeWidth: Math.max(3, size * 0.14), strokeLinejoin: 'round', paintOrder: 'stroke' } : undefined}
    >
      {text}
    </text>
  );
}

/**
 * A solid block with thickness: a shaded front face, a lit top and a dark side.
 * (x, y) is the front face's top-left corner.
 */
export function Block({
  uid,
  x,
  y,
  w,
  h,
  color,
  depth = 26,
  opacity = 1,
  rim = 0.5,
  top = true,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  depth?: number;
  opacity?: number;
  rim?: number;
  top?: boolean;
}) {
  if (opacity <= 0.01 || w <= 0 || h <= 0.2) return null;
  const dx = depth;
  const dy = depth * 0.55;
  return (
    <g opacity={opacity}>
      <path d={`M${x + w},${y} l${dx},${-dy} v${h} l${-dx},${dy} Z`} fill={mix(color, '#000000', 0.45)} />
      {top && <path d={`M${x},${y} l${dx},${-dy} h${w} l${-dx},${dy} Z`} fill={mix(color, '#ffffff', 0.3)} />}
      <rect x={x} y={y} width={w} height={h} fill={color} />
      <rect x={x} y={y} width={w} height={h} fill={`url(#${uid}-shadeX)`} />
      {rim > 0 && <line x1={x} y1={y} x2={x + w} y2={y} stroke="#ffffff" strokeOpacity={rim} strokeWidth={1.5} />}
    </g>
  );
}

/** A small padlock: the sign of frozen weights. */
export function Padlock({ x, y, s = 1, opacity = 1, color = '#e9f5ff' }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d="M-11,-4 v-9 a11,11 0 0 1 22,0 v9" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
      <rect x={-17} y={-5} width={34} height={27} rx={5} fill={color} />
      <circle cx={0} cy={7} r={4} fill="#1a3550" />
      <rect x={-1.6} y={8} width={3.2} height={8} rx={1.5} fill="#1a3550" />
    </g>
  );
}

/** A graphics card: a green board with a fan pair and its name on it. */
export function Card({
  uid,
  x,
  y,
  w,
  h,
  opacity = 1,
  glow = 0,
  spin = 0,
  name = 'RTX 4090',
  nameSize = 22,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  glow?: number;
  spin?: number;
  name?: string;
  nameSize?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const r = Math.min(14, h * 0.14);
  const fanR = Math.min(h * 0.26, w * 0.15);
  const fy = y + h * 0.4;
  const fans = [x + w * 0.3, x + w * 0.7].map((fx, i) => (
    <g key={i} transform={`translate(${fx},${fy}) rotate(${(spin * 360 * (i ? -1 : 1)) % 360})`}>
      <circle r={fanR} fill="#0d2a1b" stroke={CARD_LIT} strokeOpacity={0.5} strokeWidth={1.5} />
      {[0, 1, 2, 3, 4].map((b) => (
        <path key={b} d={`M0,0 Q${fanR * 0.5},${-fanR * 0.25} ${fanR * 0.88},${-fanR * 0.1}`} transform={`rotate(${b * 72})`} stroke={CARD_LIT} strokeOpacity={0.55} strokeWidth={2} fill="none" />
      ))}
      <circle r={fanR * 0.2} fill={CARD} />
    </g>
  ));
  return (
    <g opacity={opacity}>
      <Glow uid={uid} kind="glowGreen" x={x + w / 2} y={y + h / 2} r={Math.max(w, h) * 0.85} opacity={0.2 + 0.6 * glow} />
      <rect x={x + 4} y={y + 7} width={w} height={h} rx={r} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={mix(CARD, '#06140c', 0.55)} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-shadeY)`} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={mix(CARD, CARD_LIT, glow)} strokeWidth={3} />
      {fans}
      {name && <Label x={x + w / 2} y={y + h - Math.max(8, h * 0.1)} text={name} size={nameSize} color="#d8ffe6" weight={700} halo={false} />}
      {children}
    </g>
  );
}

/** Processor memory: one wide purple bar with a lit rim and a row of chip pins. */
export function CpuBar({ uid, x, y, w, h, opacity = 1, glow = 0 }: { uid: string; x: number; y: number; w: number; h: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01 || w <= 0) return null;
  const pins: ReactNode[] = [];
  const n = Math.max(4, Math.floor(w / 26));
  for (let i = 0; i < n; i++) {
    const px = x + 14 + (i * (w - 28)) / (n - 1);
    pins.push(<rect key={i} x={px - 4} y={y + h} width={8} height={8} rx={1.5} fill={CPU_LIT} opacity={0.6} />);
  }
  return (
    <g opacity={opacity}>
      <Glow uid={uid} kind="glowPurple" x={x + w / 2} y={y + h / 2} r={w * 0.55} opacity={0.18 + 0.5 * glow} />
      {pins}
      <rect x={x} y={y} width={w} height={h} rx={12} fill={mix(CPU, '#0b0618', 0.55)} />
      <rect x={x} y={y} width={w} height={h} rx={12} fill={`url(#${uid}-shadeY)`} />
      <rect x={x} y={y} width={w} height={h} rx={12} fill="none" stroke={mix(CPU, CPU_LIT, 0.4 + 0.6 * glow)} strokeWidth={3} />
    </g>
  );
}

/** The adapter: a thin bright-lime sliver with its own glow. */
export function Sliver({ uid, x, y, w, h, opacity = 1, glow = 0 }: { uid: string; x: number; y: number; w: number; h: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01 || w <= 0) return null;
  return (
    <g opacity={opacity}>
      <Glow uid={uid} kind="glowLime" x={x + w / 2} y={y + h / 2} r={Math.max(w, h) * 0.7 + 10} opacity={0.35 + 0.65 * glow} />
      <rect x={x} y={y} width={w} height={h} rx={Math.min(3, h / 2, w / 2)} fill={mix(ADAPTER, ADAPTER_LIT, glow)} />
      <rect x={x} y={y} width={w} height={Math.max(1, h * 0.35)} rx={Math.min(3, h / 2)} fill="#ffffff" opacity={0.25} />
    </g>
  );
}

/** A bracket: a vertical line with ticks, on the left or right of a span. */
export function VBracket({ x, y0, y1, side, color, opacity = 1, width = 3 }: { x: number; y0: number; y1: number; side: 'left' | 'right'; color: string; opacity?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  const t = side === 'left' ? 14 : -14;
  return <path d={`M${x + t},${y0} H${x} V${y1} H${x + t}`} fill="none" stroke={color} strokeWidth={width} opacity={opacity} strokeLinejoin="round" />;
}

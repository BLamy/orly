// KTransformers: the recurring cast. The card is blue, the processor and system memory are amber, the token is white.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const CARD = '#4aa3ff';
export const CARD_LIT = '#9fd0ff';
export const CPU = '#e0a040';
export const CPU_LIT = '#ffd28a';
export const WALL = '#41607f';
export const WALL_IDLE = '#263445';
export const TOKEN = '#ffffff';
export const TROUBLE = '#fb7185';
export const RIGHT = '#34d399';
export const INK = colors.TEXT;
export const SOFT = '#a9b8cc';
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
/** a short rise and fall, 0 at both ends, 1 in the middle */
export const bump = (p: number) => Math.sin(Math.PI * clamp01(p));
/** visible while it is coming in and gone when it has gone out */
export const vis = (inn: number, out = 0) => clamp01(inn) * (1 - clamp01(out));
export const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** mix two #rrggbb colours */
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const k = clamp01(t);
  const ch = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, k));
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

/** Gradients shared by every chapter; ids are made unique by `uid`. */
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-stage`} cx="50%" cy="45%" r="60%">
        <stop offset="0%" stopColor="#3b5675" stopOpacity={0.28} />
        <stop offset="100%" stopColor="#3b5675" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-gCard`}>
        <stop offset="0%" stopColor={CARD} stopOpacity={0.55} />
        <stop offset="100%" stopColor={CARD} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-gWall`}>
        <stop offset="0%" stopColor="#5b84ad" stopOpacity={0.4} />
        <stop offset="100%" stopColor="#5b84ad" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-gCpu`}>
        <stop offset="0%" stopColor={CPU} stopOpacity={0.5} />
        <stop offset="100%" stopColor={CPU} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-gToken`}>
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.9} />
        <stop offset="35%" stopColor="#dbeafe" stopOpacity={0.35} />
        <stop offset="100%" stopColor="#dbeafe" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-gTrouble`}>
        <stop offset="0%" stopColor={TROUBLE} stopOpacity={0.5} />
        <stop offset="100%" stopColor={TROUBLE} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-gRight`}>
        <stop offset="0%" stopColor={RIGHT} stopOpacity={0.5} />
        <stop offset="100%" stopColor={RIGHT} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${uid}-cardBody`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#173a63" />
        <stop offset="100%" stopColor="#0b1a2e" />
      </linearGradient>
      <linearGradient id={`${uid}-cardFill`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#2d7fd6" />
        <stop offset="100%" stopColor={CARD_LIT} />
      </linearGradient>
      <linearGradient id={`${uid}-cpuBody`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f2b75a" />
        <stop offset="45%" stopColor="#b97a24" />
        <stop offset="100%" stopColor="#5a3a10" />
      </linearGradient>
      <linearGradient id={`${uid}-zoneCard`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#14365c" />
        <stop offset="100%" stopColor="#0a1626" />
      </linearGradient>
      <linearGradient id={`${uid}-zoneCpu`} x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#4a3210" />
        <stop offset="100%" stopColor="#1b1208" />
      </linearGradient>
      <linearGradient id={`${uid}-plate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1a2436" />
        <stop offset="100%" stopColor="#0c121e" />
      </linearGradient>
    </defs>
  );
}

export function StageLight({ uid, x = 640, y = 320, rx = 700, ry = 420, opacity = 1 }: { uid: string; x?: number; y?: number; rx?: number; ry?: number; opacity?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${uid}-stage)`} opacity={opacity} />;
}

export function Glow({ uid, kind, x, y, r, opacity = 1 }: { uid: string; kind: 'gWall' | 'gCard' | 'gCpu' | 'gToken' | 'gTrouble' | 'gRight'; x: number; y: number; r: number; opacity?: number }) {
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
      style={halo ? { stroke: BGHEX, strokeWidth: Math.max(3, size * 0.16), strokeLinejoin: 'round', paintOrder: 'stroke' } : undefined}
    >
      {text}
    </text>
  );
}

/** The token: one white dot with a soft glow. */
export function TokenDot({ uid, x, y, r = 9, opacity = 1 }: { uid: string; x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 4} fill={`url(#${uid}-gToken)`} />
      <circle cx={x} cy={y} r={r} fill={TOKEN} />
    </g>
  );
}

/**
 * The card: a tall vault with a bright blue rim. `fill` is how full its memory is (0 … 1).
 */
export function CardVault({ uid, x, y, w, h, fill = 0, glow = 0, opacity = 1, over = 0 }: { uid: string; x: number; y: number; w: number; h: number; fill?: number; glow?: number; opacity?: number; over?: number }) {
  if (opacity <= 0.01) return null;
  const r = Math.min(8, w * 0.12);
  const fh = (h - 6) * clamp01(fill);
  return (
    <g opacity={opacity}>
      <Glow uid={uid} kind="gCard" x={x + w / 2} y={y + h / 2} r={Math.max(w, h) * (0.6 + 0.25 * glow)} opacity={0.25 + 0.55 * glow} />
      <rect x={x + 5} y={y + 7} width={w} height={h} rx={r} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-cardBody)`} />
      {fh > 0 && <rect x={x + 3} y={y + h - 3 - fh} width={w - 6} height={fh} rx={Math.max(1, r - 3)} fill={`url(#${uid}-cardFill)`} opacity={0.92} />}
      {over > 0 && <rect x={x} y={y} width={w} height={h} rx={r} fill={TROUBLE} opacity={0.35 * over} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={CARD} strokeWidth={3} />
      <rect x={x + 2} y={y + 2} width={w - 4} height={Math.min(10, h * 0.06)} rx={r} fill="#ffffff" opacity={0.12} />
    </g>
  );
}

/** A processor chip: a dark square with pins and an amber rim. */
export function Chip({ x, y, s, opacity = 1, glow = 0, children }: { x: number; y: number; s: number; opacity?: number; glow?: number; children?: ReactNode }) {
  if (opacity <= 0.01) return null;
  const pins = 6;
  const pin = s * 0.08;
  const marks: ReactNode[] = [];
  for (let i = 0; i < pins; i++) {
    const t = (i + 0.5) / pins;
    const p = -s / 2 + t * s;
    marks.push(<rect key={`t${i}`} x={x + p - pin / 3} y={y - s / 2 - pin} width={pin * 0.66} height={pin} fill={CPU} />);
    marks.push(<rect key={`b${i}`} x={x + p - pin / 3} y={y + s / 2} width={pin * 0.66} height={pin} fill={CPU} />);
    marks.push(<rect key={`l${i}`} x={x - s / 2 - pin} y={y + p - pin / 3} width={pin} height={pin * 0.66} fill={CPU} />);
    marks.push(<rect key={`r${i}`} x={x + s / 2} y={y + p - pin / 3} width={pin} height={pin * 0.66} fill={CPU} />);
  }
  return (
    <g opacity={opacity}>
      {marks}
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.08} fill="#1d1408" stroke={mix(CPU, CPU_LIT, glow)} strokeWidth={2.5} />
      <rect x={x - s * 0.3} y={y - s * 0.3} width={s * 0.6} height={s * 0.6} rx={s * 0.05} fill="none" stroke={CPU} strokeOpacity={0.5} strokeWidth={1.5} />
      {children}
    </g>
  );
}

/** A thread pool: an amber ring, slowly turning. */
export function PoolRing({ x, y, r, turn = 0, opacity = 1, glow = 0 }: { x: number; y: number; r: number; turn?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const dots: ReactNode[] = [];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2;
    dots.push(<circle key={i} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r} r={r * 0.11} fill={CPU_LIT} opacity={0.55 + 0.45 * Math.sin(a * 2 + turn)} />);
  }
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.5} fill={CPU} opacity={0.08 + 0.12 * glow} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={CPU} strokeWidth={3} />
      {dots}
    </g>
  );
}

/** An expert tile: hot is blue, cold is amber, idle is slate. */
export function Tile({ x, y, w, h, color, lit = 0, opacity = 1 }: { x: number; y: number; w: number; h: number; color: string; lit?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={6} fill={color} opacity={0.25 * lit} />}
      <rect x={x} y={y} width={w} height={h} rx={3} fill={BGHEX} />
      <rect x={x} y={y} width={w} height={h} rx={3} fill={color} opacity={0.35 + 0.65 * lit} />
      <rect x={x} y={y} width={w} height={h} rx={3} fill="none" stroke={color} strokeWidth={1.5} />
      <rect x={x + 2} y={y + 2} width={w - 4} height={Math.min(4, h * 0.2)} rx={2} fill="#fff" opacity={0.18 + 0.2 * lit} />
    </g>
  );
}

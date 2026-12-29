// The Long Game: the recurring cast. The purple store tile (striped awning, a shelf of goods), the blue agent with a
// headset, the amber order parcel with its order_id tag and sealed question box, coins (green in, red out), and the
// small helpers every chapter uses to turn one channel into many motions.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, ease } from '../../core';
import type { ChannelRef, Ease, Timeline } from '../../core';

// ───────────────────────── palette ─────────────────────────
// The plan's purple #6a3f9e is the deep end of the store; lighter tints carry it on a near-black stage.
export const PURPLE_DEEP = '#6a3f9e';
export const PURPLE = '#9b6fe3';
export const PURPLE_HI = '#cdb6ff';
export const AMBER = '#fbbf24'; // the order
export const AMBER_DEEP = '#c98a12';
export const GREEN = '#34d399'; // money in, right
export const GREEN_TXT = '#6ee7b7';
export const RED = '#fb7185'; // money out, trouble
export const RED_TXT = '#fda4af';
export const BLUE = '#60a5fa'; // the agent
export const BLUE_HI = '#bfdbfe';
export const TEAL = '#2dd4bf'; // demand
export const INK = '#eef2f8';
export const DIM = '#aab6c9';
export const FOG = '#8a93a6';
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** Item i of n driven by one channel p in 0..1. */
export const stag = (p: number, i: number, n: number, w = 0.35) => clamp((p * (n - 1 + 1 / w) - i) * w);
const mixCache = new Map<string, (u: number) => string>();
export const mix = (a: string, b: string, u: number) => {
  const k = a + '|' + b;
  let f = mixCache.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixCache.set(k, f);
  }
  return f(clamp(u));
};
export const frac = (v: number) => v - Math.floor(v);
/** Deterministic hash noise in 0..1. */
export const hash = (i: number, salt = 0) => frac(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453);
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

// ───────────────────────── cues: named 0..1 channels ─────────────────────────
export class Cues {
  private map = new Map<string, ChannelRef<number>>();
  constructor(readonly tl: Timeline) {}
  ch(name: string, init = 0): ChannelRef<number> {
    let c = this.map.get(name);
    if (!c) {
      c = this.tl.channel<number>(name, init);
      this.map.set(name, c);
    }
    return c;
  }
  to(name: string, v: number, at: number, dur = 0.6, e: Ease = ease.enter): number {
    return this.tl.tween(this.ch(name), v, { at, dur, ease: e });
  }
  in(name: string, at: number, dur = 0.55, e: Ease = ease.enter): number {
    return this.to(name, 1, at, dur, e);
  }
  out(name: string, at: number, dur = 0.5, e: Ease = ease.move): number {
    return this.to(name, 0, at, dur, e);
  }
  set(name: string, v: number, at: number): number {
    return this.tl.set(this.ch(name), v, at);
  }
}

/** Reads cue values by name from a sampled state. */
export type Get = (name: string) => number;

// ───────────────────────── text ─────────────────────────
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  font = UI,
  italic = false,
  spacing,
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
  italic?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      opacity={opacity}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {children}
    </text>
  );
}

// ───────────────────────── the store ─────────────────────────
/** Gradients for the store tile; render once per chapter inside <defs>. */
export function StoreDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-store-body`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8a5cc9" />
        <stop offset="1" stopColor="#4a2a78" />
      </linearGradient>
      <radialGradient id={`${id}-store-glow`}>
        <stop offset="0" stopColor={PURPLE} stopOpacity="0.55" />
        <stop offset="1" stopColor={PURPLE} stopOpacity="0" />
      </radialGradient>
    </>
  );
}

/** A shopfront tile centred on (x, y): striped awning, a lit shelf of goods, a door. About 160 × 140 at s = 1. */
export function StoreTile({
  id,
  x,
  y,
  s = 1,
  opacity = 1,
  glow = 0,
  goods = 1,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  opacity?: number;
  glow?: number;
  /** how full the shelf is, 0..1 */
  goods?: number;
}) {
  if (opacity <= 0.003 || s <= 0.01) return null;
  const stripes = 7;
  const w = 160;
  const sw = w / stripes;
  const goodsN = 8;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <circle r={130} fill={`url(#${id}-store-glow)`} opacity={0.35 + glow * 0.65} />
      {/* body */}
      <rect x={-72} y={-28} width={144} height={98} rx={8} fill={`url(#${id}-store-body)`} stroke={PURPLE_HI} strokeOpacity={0.55} strokeWidth={2} />
      {/* shelf window */}
      <rect x={-58} y={-12} width={74} height={50} rx={4} fill="#1c1030" stroke={PURPLE_HI} strokeOpacity={0.35} />
      <line x1={-58} y1={14} x2={16} y2={14} stroke={PURPLE_HI} strokeOpacity={0.5} strokeWidth={2} />
      {Array.from({ length: goodsN }, (_, i) => {
        const on = clamp(goods * goodsN - i);
        if (on <= 0) return null;
        const col = i % 4;
        const row = Math.floor(i / 4);
        const c = [AMBER, GREEN, PURPLE_HI, TEAL][(i * 3) % 4];
        return <rect key={i} x={-53 + col * 17} y={-7 + row * 26} width={12} height={16} rx={2} fill={c} opacity={0.9 * on} />;
      })}
      {/* door */}
      <rect x={26} y={2} width={34} height={68} rx={4} fill="#2a1747" stroke={PURPLE_HI} strokeOpacity={0.4} />
      <circle cx={52} cy={38} r={2.5} fill={PURPLE_HI} />
      {/* awning */}
      {Array.from({ length: stripes }, (_, i) => (
        <path
          key={i}
          d={`M${-w / 2 + i * sw},-56 h${sw} v26 q${-sw / 2},12 ${-sw},0 z`}
          fill={i % 2 ? '#f3ecff' : PURPLE}
          opacity={i % 2 ? 0.92 : 1}
        />
      ))}
      <rect x={-w / 2 - 4} y={-62} width={w + 8} height={8} rx={3} fill={PURPLE_HI} />
    </g>
  );
}

// ───────────────────────── the agent ─────────────────────────
/** A round figure with a headset, centred on its head at (x, y). About 90 wide, 130 tall at s = 1. */
export function Agent({ x, y, s = 1, lit = 0, opacity = 1 }: { x: number; y: number; s?: number; lit?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  const body = mix('#2f5f9e', BLUE, 0.4 + lit * 0.6);
  const head = mix('#3d74bd', '#8cc2ff', 0.3 + lit * 0.7);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {lit > 0.01 && <circle r={78} fill={BLUE} opacity={0.12 * lit} />}
      {lit > 0.01 && <circle r={54} fill={BLUE} opacity={0.14 * lit} />}
      <path d="M-46,92 C-46,52 -26,38 0,38 C26,38 46,52 46,92 Z" fill={body} />
      <circle r={30} fill={head} />
      <circle cx={-9} cy={-9} r={11} fill="#ffffff" opacity={0.18} />
      {/* headset */}
      <path d="M-33,2 A33,33 0 0 1 33,2" fill="none" stroke={BLUE_HI} strokeWidth={5} strokeLinecap="round" />
      <rect x={-39} y={-6} width={11} height={20} rx={4} fill={BLUE_HI} />
      <rect x={28} y={-6} width={11} height={20} rx={4} fill={BLUE_HI} />
      <path d="M-34,12 Q-30,28 -12,26" fill="none" stroke={BLUE_HI} strokeWidth={3} strokeLinecap="round" />
      <circle cx={-11} cy={26} r={3.5} fill={BLUE_HI} />
    </g>
  );
}

// ───────────────────────── the order parcel ─────────────────────────
export function ParcelDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-parcel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd56b" />
        <stop offset="1" stopColor="#d9961a" />
      </linearGradient>
      <linearGradient id={`${id}-parcel-late`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff9aa9" />
        <stop offset="1" stopColor="#d9475f" />
      </linearGradient>
      <linearGradient id={`${id}-qbox`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2b2f3d" />
        <stop offset="1" stopColor="#11131a" />
      </linearGradient>
    </>
  );
}

/** One parcel card centred on (x, y), w wide (height 0.66 w): tape, three lines, an order_id tag. */
export function Parcel({
  id,
  x,
  y,
  w = 200,
  late = 0,
  opacity = 1,
  tagGlow = 0,
  ghost = false,
}: {
  id: string;
  x: number;
  y: number;
  w?: number;
  late?: number;
  opacity?: number;
  tagGlow?: number;
  ghost?: boolean;
}) {
  if (opacity <= 0.003) return null;
  const k = w / 200;
  if (ghost)
    return (
      <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity}>
        <rect x={-100} y={-66} width={200} height={132} rx={14} fill={AMBER} fillOpacity={0.08} stroke={AMBER} strokeWidth={4} strokeDasharray="12 9" />
      </g>
    );
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity}>
      <rect x={-100} y={-66} width={200} height={132} rx={14} fill={`url(#${id}-parcel)`} />
      {late > 0.003 && <rect x={-100} y={-66} width={200} height={132} rx={14} fill={`url(#${id}-parcel-late)`} opacity={late} />}
      <rect x={-100} y={-66} width={200} height={132} rx={14} fill="none" stroke="#fff6d6" strokeOpacity={0.55} strokeWidth={2.5} />
      <rect x={-14} y={-66} width={28} height={132} fill="#fff3c4" opacity={0.28} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={-78} y={-32 + i * 22} width={i === 2 ? 40 : 52} height={8} rx={4} fill="#3b2606" opacity={0.42} />
      ))}
      {/* order_id tag */}
      <rect x={24} y={20} width={64} height={32} rx={6} fill="#fff8e1" stroke={tagGlow > 0.01 ? '#ffffff' : 'none'} strokeWidth={3 * tagGlow} />
      <rect x={32} y={30} width={14} height={12} rx={2} fill="#3b2606" opacity={0.6} />
      <rect x={50} y={30} width={30} height={5} rx={2} fill="#3b2606" opacity={0.5} />
      <rect x={50} y={38} width={20} height={4} rx={2} fill="#3b2606" opacity={0.4} />
    </g>
  );
}

/** The sealed box with a question mark, centred on (x, y). `open` lifts the lid and lets light out. */
export function QBox({ id, x, y, s = 1, open = 0, opacity = 1 }: { id: string; x: number; y: number; s?: number; open?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {open > 0.01 && <ellipse cx={0} cy={-34} rx={60 * open} ry={50 * open} fill={AMBER} opacity={0.25 * open} />}
      <rect x={-36} y={-26} width={72} height={56} rx={8} fill={`url(#${id}-qbox)`} stroke="#9aa3b5" strokeOpacity={0.7} strokeWidth={2} />
      <g transform={`translate(0,${-26 - 30 * open}) rotate(${-28 * open})`}>
        <rect x={-40} y={-12} width={80} height={14} rx={5} fill="#3a3f50" stroke="#9aa3b5" strokeOpacity={0.7} strokeWidth={2} />
      </g>
      <text x={0} y={18} textAnchor="middle" fontSize={40} fontWeight={800} fill={AMBER} opacity={1 - open} fontFamily={UI}>
        ?
      </text>
    </g>
  );
}

/** A coin: a disc with a rim and an optional figure on it. */
export function Coin({ x, y, r = 26, color, label, opacity = 1 }: { x: number; y: number; r?: number; color: string; label?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y + r * 0.16} r={r} fill={mix(color, '#000000', 0.45)} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x} cy={y} r={r * 0.78} fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={2} />
      {label && (
        <text x={x} y={y + r * 0.36} textAnchor="middle" fontSize={r * 0.95} fontWeight={800} fill="#1a0a10" fontFamily={UI}>
          {label}
        </text>
      )}
    </g>
  );
}

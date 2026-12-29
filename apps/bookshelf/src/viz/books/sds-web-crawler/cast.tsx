// The Web Crawler: the recurring cast. The pale green link chip (bigger and brighter the higher it ranks), the white
// page card with its barcode signature, the green crawler ring, the slate-blue host box with its load meter, the
// frontier ladder's geometry, and a few small marks (ticks, crosses, timer dials, arrows).
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const TEXT = colors.TEXT;
export const MUTED = '#a3b2c8';
export const GREEN = '#3a8b3a'; // the crawler, the book's accent
export const GREEN_LIT = '#6fdc6f'; // the crawler's rim, a fresh landing, "right"
export const CHIP = '#cdf3c4'; // link chip
export const CHIP_DEEP = '#7fc77a';
export const CHIP_INK = '#10301a';
export const CARD = '#f3f5f8'; // page card
export const CARD_LINE = '#a3adbb';
export const INK = '#1a2230'; // barcode bars
export const HOST = '#7088c8'; // host box, slate blue
export const HOST_DEEP = '#33416e';
export const AMBER = '#f5b83d'; // the signature, a question, attention
export const RED = '#ff6b72'; // trouble: flood, duplicate, crossed out
export const GREY = '#5b6577';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ───────────────────────── small maths ─────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};
/** progress of a window [a, a + d] at time t, smoothed */
export const win = (t: number, a: number, d: number) => smooth((t - a) / d);
/** fade in from a over fi; fade out from b over fo */
export const life = (t: number, a: number, b: number, fi = 0.45, fo = 0.45) => {
  if (t < a || t > b + fo) return 0;
  const i = clamp01((t - a) / fi);
  const o = t > b ? clamp01(1 - (t - b) / fo) : 1;
  return smooth(i) * smooth(o);
};
export const bump = (t: number, c: number, w: number) => Math.max(0, 1 - Math.abs(t - c) / w);
export function mix(a: string, b: string, u: number): string {
  return interpolateRgb(a, b)(clamp01(u));
}
export function fmt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

// ───────────────────────── text ─────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  italic = false,
  halo = true,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  font?: string;
  italic?: boolean;
  halo?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      opacity={opacity}
      letterSpacing={spacing}
      stroke={halo ? 'rgba(5,8,12,0.88)' : undefined}
      strokeWidth={halo ? size * 0.16 : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** the small, readable note that says a value is made up or assumed */
export function Note({ x, y, text, opacity = 1, anchor = 'start', size = 22 }: { x: number; y: number; text: string; opacity?: number; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  return (
    <Txt x={x} y={y} size={size} weight={500} italic color={MUTED} opacity={opacity} anchor={anchor}>
      {text}
    </Txt>
  );
}

// ───────────────────────── gradients, once per chapter ─────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.6" />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.2" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-chip`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#eefced" />
        <stop offset="0.5" stopColor={CHIP} />
        <stop offset="1" stopColor={CHIP_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-chip-dim`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8fb08c" />
        <stop offset="1" stopColor="#4d6e4c" />
      </linearGradient>
      <linearGradient id={`${uid}-chip-grey`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9aa3b1" />
        <stop offset="1" stopColor="#5d6677" />
      </linearGradient>
      <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.7" stopColor={CARD} />
        <stop offset="1" stopColor="#cfd6e0" />
      </linearGradient>
      <linearGradient id={`${uid}-ring`} x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stopColor="#9cf09c" />
        <stop offset="0.45" stopColor="#4caf4c" />
        <stop offset="1" stopColor="#1f5a1f" />
      </linearGradient>
      <linearGradient id={`${uid}-host`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#9fb3e6" />
        <stop offset="0.5" stopColor={HOST} />
        <stop offset="1" stopColor={HOST_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
      </linearGradient>
    </defs>
  );
}

/** soft glow from a radial gradient, no filter */
export function Glow({ uid, x, y, r, color, opacity = 1 }: { uid: string; x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 0.8} fill={color} opacity={0.07} />
      <circle cx={x} cy={y} r={r * 0.75} fill={`url(#${uid}-glow)`} />
    </g>
  );
}

// ───────────────────────── barcode: a page's signature ─────────────────────────
/** A repeatable barcode for a string: widths of alternating bars and gaps. */
export function barsFor(key: string, n = 14): number[] {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    out.push(1 + ((h >>> 0) % 3));
  }
  return out;
}

export function Barcode({
  x,
  y,
  w,
  h,
  bars,
  color = INK,
  opacity = 1,
  reveal = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  bars: number[];
  color?: string;
  opacity?: number;
  /** 0..1, how much of it has been printed, left to right */
  reveal?: number;
}) {
  if (opacity <= 0.003) return null;
  const total = bars.reduce((a, b) => a + b, 0) * 2 - bars[bars.length - 1];
  const unit = w / total;
  let cx = x;
  const out: ReactNode[] = [];
  bars.forEach((b, i) => {
    const bw = b * unit;
    if ((cx - x + bw) / w <= reveal + 1e-6) out.push(<rect key={i} x={cx} y={y} width={bw} height={h} fill={color} />);
    cx += bw + bars[(i + 3) % bars.length] * unit * 0.9;
  });
  return <g opacity={opacity}>{out}</g>;
}

// ───────────────────────── link chip ─────────────────────────
export type ChipTone = 'chip' | 'dim' | 'grey';
export function Chip({
  uid,
  x,
  y,
  w,
  h,
  label,
  size,
  opacity = 1,
  glow = 0,
  flash = 0,
  tone = 'chip',
  ghost = false,
  red = 0,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  size?: number;
  opacity?: number;
  glow?: number;
  /** a green flash as it lands */
  flash?: number;
  tone?: ChipTone;
  /** an empty dashed outline where a chip was */
  ghost?: boolean;
  /** 0..1 red outline */
  red?: number;
}) {
  if (opacity <= 0.003) return null;
  const r = h / 2;
  if (ghost) {
    return (
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill="none" stroke={CHIP_DEEP} strokeWidth={2} strokeDasharray="7 6" opacity={opacity * 0.8} />
    );
  }
  const fs = size ?? Math.max(20, h * 0.5);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <g opacity={glow}>
          <rect x={x - w / 2 - 14} y={y - h / 2 - 12} width={w + 28} height={h + 24} rx={r + 12} fill={GREEN_LIT} opacity={0.12} />
          <rect x={x - w / 2 - 7} y={y - h / 2 - 6} width={w + 14} height={h + 12} rx={r + 6} fill={GREEN_LIT} opacity={0.22} />
        </g>
      )}
      {flash > 0.01 && <rect x={x - w / 2 - 6} y={y - h / 2 - 6} width={w + 12} height={h + 12} rx={r + 6} fill="none" stroke={GREEN_LIT} strokeWidth={4} opacity={flash} />}
      <rect x={x - w / 2} y={y - h / 2 + 3} width={w} height={h} rx={r} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill={`url(#${uid}-chip${tone === 'chip' ? '' : `-${tone}`})`} />
      <rect x={x - w / 2 + 3} y={y - h / 2 + 2} width={w - 6} height={h * 0.42} rx={r * 0.8} fill="#ffffff" opacity={tone === 'chip' ? 0.35 : 0.15} />
      {red > 0.01 && <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill="none" stroke={RED} strokeWidth={3.5} opacity={red} />}
      {label ? (
        <text x={x} y={y + fs * 0.35} fontSize={fs} fontFamily={ui} fontWeight={650} textAnchor="middle" fill={tone === 'chip' ? CHIP_INK : '#0c1218'}>
          {label}
        </text>
      ) : (
        <rect x={x - w * 0.3} y={y - 2.5} width={w * 0.6} height={5} rx={2.5} fill={CHIP_INK} opacity={0.3} />
      )}
    </g>
  );
}

// ───────────────────────── page card ─────────────────────────
export function Card({
  uid,
  x,
  y,
  w,
  h,
  bars,
  opacity = 1,
  lines = 1,
  barColor = INK,
  barReveal = 1,
  title,
  lineColor = CARD_LINE,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  bars?: number[];
  opacity?: number;
  /** 0..1, how much of the three text lines is still on the card */
  lines?: number;
  barColor?: string;
  barReveal?: number;
  title?: string;
  lineColor?: string;
}) {
  if (opacity <= 0.003) return null;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const pad = w * 0.12;
  const lineH = Math.max(3, h * 0.045);
  const lw = [0.78, 0.62, 0.7];
  return (
    <g opacity={opacity}>
      <rect x={x0 + 4} y={y0 + 6} width={w} height={h} rx={Math.min(14, w * 0.08)} fill="#000" opacity={0.4} />
      <rect x={x0} y={y0} width={w} height={h} rx={Math.min(14, w * 0.08)} fill={`url(#${uid}-card)`} />
      {title && (
        <text x={x0 + pad} y={y0 + h * 0.16} fontSize={Math.max(20, h * 0.1)} fontFamily={ui} fontWeight={700} fill={INK}>
          {title}
        </text>
      )}
      {lines > 0.01 &&
        lw.map((f, i) => (
          <rect key={i} x={x0 + pad} y={y0 + h * (title ? 0.3 : 0.18) + i * h * 0.13} width={(w - pad * 2) * f} height={lineH} rx={lineH / 2} fill={lineColor} opacity={lines} />
        ))}
      {bars && <Barcode x={x0 + pad} y={y0 + h * 0.7} w={w - pad * 2} h={h * 0.2} bars={bars} color={barColor} reveal={barReveal} />}
    </g>
  );
}

// ───────────────────────── crawler ring ─────────────────────────
export function Ring({
  uid,
  x,
  y,
  r,
  spin = 0,
  opacity = 1,
  thick,
  glow = 0.6,
  idle = 0,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  /** turns of the bright highlight */
  spin?: number;
  opacity?: number;
  thick?: number;
  glow?: number;
  /** 0..1, greys the ring when it has nothing to do */
  idle?: number;
}) {
  if (opacity <= 0.003) return null;
  const sw = thick ?? Math.max(5, Math.min(14, r * 0.17));
  const a = spin * Math.PI * 2;
  const arc = (from: number, to: number) => {
    const p0 = [x + r * Math.cos(from), y + r * Math.sin(from)];
    const p1 = [x + r * Math.cos(to), y + r * Math.sin(to)];
    return `M${p0[0]},${p0[1]} A${r},${r} 0 0 1 ${p1[0]},${p1[1]}`;
  };
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <circle cx={x} cy={y} r={r + sw * 1.4} fill="none" stroke={GREEN_LIT} strokeWidth={sw * 2.6} opacity={0.1 * glow * (1 - idle)} />}
      <circle cx={x} cy={y + sw * 0.35} r={r} fill="none" stroke="#000" strokeWidth={sw} opacity={0.35} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={idle > 0.5 ? '#4b5a4b' : `url(#${uid}-ring)`} strokeWidth={sw} />
      <circle cx={x} cy={y} r={r - sw * 0.5} fill="none" stroke="#0a1a0a" strokeWidth={1.2} opacity={0.5} />
      <path d={arc(a, a + 0.9)} fill="none" stroke="#e6ffe6" strokeWidth={sw * 0.32} strokeLinecap="round" opacity={0.75 * (1 - idle * 0.8)} />
      <path d={arc(a + Math.PI, a + Math.PI + 0.35)} fill="none" stroke="#e6ffe6" strokeWidth={sw * 0.25} strokeLinecap="round" opacity={0.4 * (1 - idle * 0.8)} />
    </g>
  );
}

// ───────────────────────── host: a server box with a load meter ─────────────────────────
export function loadColor(load: number): string {
  return load < 0.5 ? mix(GREEN_LIT, AMBER, load / 0.5) : mix(AMBER, RED, (load - 0.5) / 0.5);
}
export function Host({
  uid,
  x,
  y,
  w,
  h,
  load = 0,
  opacity = 1,
  dim = 0,
  shake = 0,
  meter = true,
  bays = 3,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  load?: number;
  opacity?: number;
  dim?: number;
  shake?: number;
  meter?: boolean;
  bays?: number;
}) {
  if (opacity <= 0.003) return null;
  const x0 = x - w / 2 + shake;
  const y0 = y - h / 2;
  const mw = Math.max(5, w * 0.08);
  const bodyW = meter ? w - mw * 2.2 : w;
  const bayH = (h * 0.72) / bays;
  const lc = loadColor(load);
  return (
    <g opacity={opacity}>
      <rect x={x0 + 4} y={y0 + 6} width={bodyW} height={h} rx={Math.min(12, w * 0.06)} fill="#000" opacity={0.4} />
      <rect x={x0} y={y0} width={bodyW} height={h} rx={Math.min(12, w * 0.06)} fill={`url(#${uid}-host)`} />
      {Array.from({ length: bays }, (_, i) => {
        const by = y0 + h * 0.14 + i * bayH;
        return (
          <g key={i}>
            <rect x={x0 + bodyW * 0.1} y={by} width={bodyW * 0.8} height={bayH * 0.72} rx={Math.min(5, bayH * 0.2)} fill={HOST_DEEP} opacity={0.75} />
            <circle cx={x0 + bodyW * 0.2} cy={by + bayH * 0.36} r={Math.max(2, bayH * 0.12)} fill={lc} />
            <rect x={x0 + bodyW * 0.32} y={by + bayH * 0.3} width={bodyW * 0.48} height={Math.max(2, bayH * 0.12)} rx={1} fill="#cdd8f5" opacity={0.35} />
          </g>
        );
      })}
      {dim > 0.01 && <rect x={x0} y={y0} width={bodyW} height={h} rx={Math.min(12, w * 0.06)} fill="#05070b" opacity={dim * 0.7} />}
      {meter && (
        <g>
          <rect x={x0 + bodyW + mw * 0.9} y={y0} width={mw} height={h} rx={mw / 2} fill="#141b29" stroke="#2c3850" strokeWidth={1} />
          <rect x={x0 + bodyW + mw * 0.9} y={y0 + h * (1 - clamp01(load))} width={mw} height={h * clamp01(load)} rx={mw / 2} fill={lc} />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── timer dial ─────────────────────────
/** a thin ring with a sweeping arc: u = 0..1 of one period */
export function Dial({ x, y, r, u, color = GREEN_LIT, opacity = 1, width = 4, track = true }: { x: number; y: number; r: number; u: number; color?: string; opacity?: number; width?: number; track?: boolean }) {
  if (opacity <= 0.003) return null;
  const f = clamp01(u);
  const a0 = -Math.PI / 2;
  const a1 = a0 + f * Math.PI * 2 * 0.9999;
  const large = f > 0.5 ? 1 : 0;
  const d = `M${x + r * Math.cos(a0)},${y + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${x + r * Math.cos(a1)},${y + r * Math.sin(a1)}`;
  return (
    <g opacity={opacity}>
      {track && <circle cx={x} cy={y} r={r} fill="none" stroke="#334155" strokeWidth={width} />}
      {f > 0.002 && <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />}
    </g>
  );
}

// ───────────────────────── marks ─────────────────────────
export function Cross({ x, y, s = 20, color = RED, opacity = 1, w = 6, u = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number; w?: number; u?: number }) {
  if (opacity <= 0.003 || u <= 0) return null;
  const a = clamp01(u * 2);
  const b = clamp01(u * 2 - 1);
  return (
    <g opacity={opacity} stroke={color} strokeWidth={w} strokeLinecap="round">
      <line x1={x - s} y1={y - s} x2={x - s + 2 * s * a} y2={y - s + 2 * s * a} />
      {b > 0 && <line x1={x + s} y1={y - s} x2={x + s - 2 * s * b} y2={y - s + 2 * s * b} />}
    </g>
  );
}
export function Tick({ x, y, s = 20, color = GREEN_LIT, opacity = 1, w = 6, u = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number; w?: number; u?: number }) {
  if (opacity <= 0.003 || u <= 0) return null;
  const len = s * 2.6;
  return (
    <path
      d={`M${x - s},${y} L${x - s * 0.3},${y + s * 0.7} L${x + s},${y - s * 0.8}`}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp01(u))}
      opacity={opacity}
    />
  );
}
/** an arrow head at (x, y) pointing along angle a (radians) */
export function Head({ x, y, a, s = 12, color = GREEN_LIT, opacity = 1 }: { x: number; y: number; a: number; s?: number; color?: string; opacity?: number }) {
  const p = (da: number, r: number) => `${x + r * Math.cos(a + da)},${y + r * Math.sin(a + da)}`;
  return <polygon points={`${x},${y} ${p(Math.PI - 0.45, s)} ${p(Math.PI + 0.45, s)}`} fill={color} opacity={opacity} />;
}
/** point and angle along a quadratic curve */
export function quad(p0: [number, number], c: [number, number], p1: [number, number], u: number): { x: number; y: number; a: number } {
  const v = 1 - u;
  const x = v * v * p0[0] + 2 * v * u * c[0] + u * u * p1[0];
  const y = v * v * p0[1] + 2 * v * u * c[1] + u * u * p1[1];
  const dx = 2 * v * (c[0] - p0[0]) + 2 * u * (p1[0] - c[0]);
  const dy = 2 * v * (c[1] - p0[1]) + 2 * u * (p1[1] - c[1]);
  return { x, y, a: Math.atan2(dy, dx) };
}
/** the part of a quadratic curve from 0 to u, as a path */
export function quadPath(p0: [number, number], c: [number, number], p1: [number, number], u = 1): string {
  const n = 24;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const q = quad(p0, c, p1, (i / n) * clamp01(u));
    pts.push(`${q.x.toFixed(1)},${q.y.toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}

// ───────────────────────── the frontier ladder ─────────────────────────
export interface LadderGeom {
  x: number;
  y0: number;
  gap: number;
  /** width of the top chip */
  w0: number;
  h0: number;
  /** how much narrower each rung is */
  dw: number;
  dh: number;
  /** rungs shown before the tail fades */
  shown: number;
}
export const LADDER: LadderGeom = { x: 330, y0: 156, gap: 49, w0: 300, h0: 52, dw: 12, dh: 2, shown: 8 };
export const slotY = (g: LadderGeom, i: number) => g.y0 + i * g.gap;
export const slotW = (g: LadderGeom, i: number) => g.w0 - Math.max(0, i) * g.dw;
export const slotH = (g: LadderGeom, i: number) => g.h0 - Math.max(0, i) * g.dh;
/** opacity of a rung: the tail past `shown` fades away */
export const slotA = (g: LadderGeom, i: number) => clamp01(g.shown - i + 0.3);
/** a chip's tone by its rank: the top ones are the brightest */
export const slotTone = (i: number): ChipTone => (i < 4.5 ? 'chip' : 'dim');

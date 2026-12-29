// ORLY Loop: the recurring cast. The teal Issue card, the five-station ring in the top right corner, the Gate (a thick
// bar that turns green with a tick or red with a cross), the amber Human badge, the teal Book with a snake biting its
// tail on the cover, and a few marks (ticks, crosses, pills, file sheets) that every chapter draws the same way.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const TEAL = '#198a8a';
export const TEAL_HI = '#46c9bf';
export const TEAL_GLOW = '#7ff0e4';
export const TEAL_DEEP = '#0c3d40';
export const GOOD = '#34d399';
export const BAD = '#f2645f';
export const AMBER = '#f0a830';
export const WARN = '#fde047';
export const INK = '#eef2f7';
export const DIM = '#a3aec2';
export const SLATE = '#3b4a5c';
export const SLATE_HI = '#5b6b80';
export const PAPER = '#eef3f6';
export const PAPER_INK = '#11202a';
export const VIOLET = '#a78bfa';

export const UI = colors.font.ui;
export const MONO = colors.font.mono;

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** progress of a sub-step inside [a, b] of a 0..1 value */
export const seg = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));
/** smooth step */
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** in, hold, out: 0 → 1 over the first value, 1 → 0 over the second */
export const env = (inU: number, outU: number): number => clamp01(inU) * (1 - clamp01(outU));

// ───────────────────────── text ─────────────────────────
export function T({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 500,
  opacity = 1,
  mono = false,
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
  mono?: boolean;
  italic?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      textAnchor={anchor}
      opacity={opacity}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
    >
      {children}
    </text>
  );
}

/** a soft glow: a few translucent circles, cheaper than a filter */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.06} />
      <circle cx={x} cy={y} r={r * 0.7} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.45} fill={color} opacity={0.1} />
    </g>
  );
}

// ───────────────────────── marks ─────────────────────────
/** a tick in a filled disc; u draws it in */
export function Tick({ x, y, r = 22, u = 1, color = GOOD }: { x: number; y: number; r?: number; u?: number; color?: string }) {
  if (u <= 0.001) return null;
  const s = r / 22;
  const pop = 0.6 + 0.4 * Math.min(1, u * 1.6);
  return (
    <g transform={`translate(${x} ${y}) scale(${pop})`} opacity={Math.min(1, u * 2)}>
      <circle r={r} fill={color} />
      <path
        d={`M${-10 * s},${0.5 * s} L${-3 * s},${8 * s} L${11 * s},${-8 * s}`}
        fill="none"
        stroke="#06281d"
        strokeWidth={5 * s}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={`${clamp01(u * 1.4 - 0.2)} 1`}
      />
    </g>
  );
}

/** a cross in a filled disc */
export function Cross({ x, y, r = 22, u = 1, color = BAD }: { x: number; y: number; r?: number; u?: number; color?: string }) {
  if (u <= 0.001) return null;
  const s = r / 22;
  const pop = 0.6 + 0.4 * Math.min(1, u * 1.6);
  const d = 8 * s;
  return (
    <g transform={`translate(${x} ${y}) scale(${pop})`} opacity={Math.min(1, u * 2)}>
      <circle r={r} fill={color} />
      <path d={`M${-d},${-d} L${d},${d} M${d},${-d} L${-d},${d}`} stroke="#2a0706" strokeWidth={5 * s} strokeLinecap="round" />
    </g>
  );
}

/** a red strike drawn across a box (x0,y0)-(x1,y1) */
export function Strike({ x0, y0, x1, y1, u = 1, color = BAD, width = 7 }: { x0: number; y0: number; x1: number; y1: number; u?: number; color?: string; width?: number }) {
  if (u <= 0.001) return null;
  return (
    <path
      d={`M${x0},${y0} L${x1},${y1}`}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      pathLength={1}
      strokeDasharray={`${clamp01(u)} 1`}
    />
  );
}

/** a rounded pill label like a GitHub label */
export function Pill({
  x,
  y,
  text,
  color = TEAL,
  size = 26,
  opacity = 1,
  scale = 1,
  ink = '#ffffff',
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  opacity?: number;
  scale?: number;
  ink?: string;
}) {
  if (opacity <= 0.001) return null;
  const w = text.length * size * 0.56 + size * 1.3;
  const h = size * 1.55;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={color} />
      <rect x={-w / 2 + 2} y={-h / 2 + 2} width={w - 4} height={h * 0.42} rx={h * 0.21} fill="#ffffff" opacity={0.14} />
      <text y={size * 0.35} textAnchor="middle" fontSize={size} fontFamily={UI} fontWeight={700} fill={ink}>
        {text}
      </text>
    </g>
  );
}
export const pillWidth = (text: string, size = 26) => text.length * size * 0.56 + size * 1.3;

/** a sheet of paper with a folded corner and a few text lines */
export function Sheet({ x, y, w = 70, h = 90, opacity = 1, color = '#d7e0e8', lines = 4 }: { x: number; y: number; w?: number; h?: number; opacity?: number; color?: string; lines?: number }) {
  if (opacity <= 0.001) return null;
  const f = w * 0.26;
  return (
    <g transform={`translate(${x - w / 2} ${y - h / 2})`} opacity={opacity}>
      <path d={`M0,0 H${w - f} L${w},${f} V${h} H0 Z`} fill={color} />
      <path d={`M${w - f},0 V${f} H${w}`} fill="#9fb0bf" />
      {Array.from({ length: lines }, (_, i) => (
        <rect key={i} x={w * 0.14} y={h * 0.3 + i * (h * 0.14)} width={w * (i % 2 ? 0.52 : 0.68)} height={Math.max(2, h * 0.05)} rx={1} fill="#7d8e9e" />
      ))}
    </g>
  );
}

// ───────────────────────── the Human ─────────────────────────
/** the amber person badge: a disc with a head and shoulders, and a raised hand */
export function Human({ x, y, r = 34, opacity = 1, hand = true, scale = 1 }: { x: number; y: number; r?: number; opacity?: number; hand?: boolean; scale?: number }) {
  if (opacity <= 0.001) return null;
  const s = r / 34;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <circle r={r * 1.5} fill={AMBER} opacity={0.08} />
      <circle r={r} fill="#3a2a0e" stroke={AMBER} strokeWidth={4 * s} />
      <circle cy={-9 * s} r={10.5 * s} fill={AMBER} />
      <path d={`M${-19 * s},${22 * s} Q${-19 * s},${5 * s} 0,${5 * s} Q${19 * s},${5 * s} ${19 * s},${22 * s} Q0,${30 * s} ${-19 * s},${22 * s} Z`} fill={AMBER} />
      {hand && (
        <g transform={`translate(${r * 0.95} ${-r * 0.55})`}>
          <rect x={-6 * s} y={-14 * s} width={12 * s} height={22 * s} rx={6 * s} fill={AMBER} stroke="#3a2a0e" strokeWidth={2.5 * s} />
          <rect x={-4 * s} y={-24 * s} width={3.5 * s} height={14 * s} rx={1.7 * s} fill={AMBER} />
          <rect x={1 * s} y={-24 * s} width={3.5 * s} height={14 * s} rx={1.7 * s} fill={AMBER} />
        </g>
      )}
    </g>
  );
}

/** a small grey or teal author badge (somebody, not the deciding Human) */
export function Person({ x, y, r = 26, color = SLATE_HI, ring = '#0e151d', opacity = 1 }: { x: number; y: number; r?: number; color?: string; ring?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const s = r / 26;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={r} fill={ring} stroke={color} strokeWidth={3.5 * s} />
      <circle cy={-6 * s} r={8.5 * s} fill={color} />
      <path d={`M${-15 * s},${19 * s} Q${-15 * s},${5 * s} 0,${5 * s} Q${15 * s},${5 * s} ${15 * s},${19 * s} Z`} fill={color} />
    </g>
  );
}

// ───────────────────────── the Gate ─────────────────────────
/** A thick vertical bar across a path. `pass` turns it green with a tick, `stop` red with a cross. */
export function Gate({
  x,
  y0,
  y1,
  pass = 0,
  stop = 0,
  warn = 0,
  opacity = 1,
  mark = true,
  w = 26,
}: {
  x: number;
  y0: number;
  y1: number;
  pass?: number;
  stop?: number;
  warn?: number;
  opacity?: number;
  mark?: boolean;
  w?: number;
}) {
  if (opacity <= 0.001) return null;
  const col = pass > 0.5 ? GOOD : stop > 0.5 ? BAD : warn > 0.5 ? WARN : '#8796a8';
  const glow = Math.max(pass, stop, warn);
  const mid = (y0 + y1) / 2;
  return (
    <g opacity={opacity}>
      {glow > 0 && <rect x={x - w * 1.6} y={y0 - 14} width={w * 3.2} height={y1 - y0 + 28} rx={w * 1.6} fill={col} opacity={0.12 * glow} />}
      <rect x={x - w / 2} y={y0} width={w} height={y1 - y0} rx={w / 2} fill={col} />
      <rect x={x - w / 2 + 4} y={y0 + 8} width={w * 0.28} height={y1 - y0 - 16} rx={3} fill="#ffffff" opacity={0.22} />
      {/* the posts */}
      <rect x={x - w / 2 - 8} y={y0 - 6} width={w + 16} height={12} rx={6} fill="#c3ccd6" />
      <rect x={x - w / 2 - 8} y={y1 - 6} width={w + 16} height={12} rx={6} fill="#c3ccd6" />
      {mark && pass > 0 && <Tick x={x} y={mid} r={24} u={pass} />}
      {mark && stop > 0 && pass <= 0 && <Cross x={x} y={mid} r={24} u={stop} />}
    </g>
  );
}

// ───────────────────────── the snake ─────────────────────────
/** An ouroboros on a circle, `u` how much of it is drawn (0..1). The tail sits at angle `a0` (radians, 0 = right,
 *  clockwise in screen space) and the head travels clockwise from it; at u = 1 its jaw closes on the tail. */
export function Snake({
  cx,
  cy,
  r,
  u = 1,
  a0 = -Math.PI / 2,
  width = 16,
  opacity = 1,
  color = TEAL,
  belly = TEAL_HI,
  id,
  span: spanFrac = 0.93,
}: {
  span?: number;
  cx: number;
  cy: number;
  r: number;
  u?: number;
  a0?: number;
  width?: number;
  opacity?: number;
  color?: string;
  belly?: string;
  id: string;
}) {
  if (opacity <= 0.001 || u <= 0.001) return null;
  const N = 54;
  const span = Math.PI * 2 * spanFrac * clamp01(u);
  // The tail is at a0; the body grows from the tail clockwise to the head.
  const pts: { x: number; y: number; w: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const a = a0 + span * f;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), w: width * (0.25 + 0.75 * Math.min(1, f * 3.2)) });
  }
  const head = pts[N];
  const ah = a0 + span;
  const dir = ah + Math.PI / 2; // tangent, clockwise
  const segs: ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const p = pts[i];
    const q = pts[i + 1];
    segs.push(<line key={`b${i}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={color} strokeWidth={q.w} strokeLinecap="round" />);
  }
  const scales: ReactNode[] = [];
  for (let i = 2; i < N; i += 2) {
    const p = pts[i];
    scales.push(<circle key={`s${i}`} cx={p.x} cy={p.y} r={p.w * 0.16} fill={belly} opacity={0.55} />);
  }
  const hs = width / 16;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-head`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor={TEAL_GLOW} />
          <stop offset="1" stopColor={color} />
        </radialGradient>
      </defs>
      {segs}
      {scales}
      <g transform={`translate(${head.x} ${head.y}) rotate(${(dir * 180) / Math.PI})`}>
        <ellipse cx={6 * hs} cy={0} rx={17 * hs} ry={12 * hs} fill={`url(#${id}-head)`} />
        <circle cx={10 * hs} cy={-5 * hs} r={2.8 * hs} fill="#071b1c" />
        <path d={`M${14 * hs},${4 * hs} L${24 * hs},${3 * hs}`} stroke="#071b1c" strokeWidth={2 * hs} strokeLinecap="round" />
      </g>
    </g>
  );
}

// ───────────────────────── the Book ─────────────────────────
/** the small teal book with the snake on its cover */
export function Book({ x, y, s = 1, opacity = 1, id }: { x: number; y: number; s?: number; opacity?: number; id: string }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-cover`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#27a8a4" />
          <stop offset="1" stopColor="#0f5f60" />
        </linearGradient>
      </defs>
      <rect x={-38} y={-50} width={80} height={100} rx={6} fill="#e9f1f1" />
      <rect x={-42} y={-52} width={80} height={100} rx={6} fill={`url(#${id}-cover)`} stroke={TEAL_GLOW} strokeOpacity={0.5} strokeWidth={1.5} />
      <rect x={-42} y={-52} width={11} height={100} rx={4} fill="#0b4b4c" />
      <Snake cx={4} cy={-4} r={20} width={7} id={`${id}-snake`} color="#d8fffa" belly="#1b6f6c" />
    </g>
  );
}

// ───────────────────────── the station ring ─────────────────────────
export const RING_C = { x: 1166, y: 114, r: 50 } as const;
export const ringAngle = (i: number) => -Math.PI / 2 + (i * Math.PI * 2) / 5;

/** Five numbered dots in a ring in the top right corner. `lit` dots are teal (a fractional last one is lighting),
 *  `close` draws the sixth arc from 5 back to 1. `label` sits to the left of the ring. */
export function StationRing({
  lit,
  close = 0,
  opacity = 1,
  label,
  labelU = 1,
  pulse = -1,
  pulseU = 0,
  below = false,
}: {
  below?: boolean;
  lit: number;
  close?: number;
  opacity?: number;
  label?: string;
  labelU?: number;
  pulse?: number;
  pulseU?: number;
}) {
  if (opacity <= 0.001) return null;
  const { x: cx, y: cy, r } = RING_C;
  const arcs: ReactNode[] = [];
  for (let i = 0; i < 5; i++) {
    const a = ringAngle(i) + 0.32;
    const b = ringAngle(i + 1) - 0.32;
    const litArc = i < 4 ? clamp01(lit - (i + 1)) : clamp01(close);
    const p = (ang: number) => `${cx + r * Math.cos(ang)},${cy + r * Math.sin(ang)}`;
    arcs.push(<path key={`a${i}`} d={`M${p(a)} A${r},${r} 0 0 1 ${p(b)}`} fill="none" stroke="#4a5868" strokeWidth={4} strokeDasharray={i === 4 ? '3 6' : undefined} />);
    if (litArc > 0) {
      const m = a + (b - a) * litArc;
      arcs.push(<path key={`l${i}`} d={`M${p(a)} A${r},${r} 0 0 1 ${p(m)}`} fill="none" stroke={TEAL_HI} strokeWidth={5} strokeLinecap="round" />);
    }
  }
  return (
    <g opacity={opacity}>
      {arcs}
      {Array.from({ length: 5 }, (_, i) => {
        const a = ringAngle(i);
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a);
        const u = clamp01(lit - i);
        const pu = pulse === i ? pulseU : 0;
        return (
          <g key={i}>
            {u > 0 && <circle cx={x} cy={y} r={15 + 13 * u} fill={TEAL_HI} opacity={0.18 * u} />}
            {pu > 0 && <circle cx={x} cy={y} r={17 + 6 * pu} fill="none" stroke={TEAL_HI} strokeWidth={2.5} opacity={0.9 * pu} />}
            <circle cx={x} cy={y} r={16} fill={u > 0.5 ? TEAL : '#141c26'} stroke={u > 0.5 ? TEAL_GLOW : '#6a7a8c'} strokeWidth={2.5} />
            <text x={x} y={y + 7} textAnchor="middle" fontSize={20} fontWeight={800} fontFamily={UI} fill={u > 0.5 ? '#ffffff' : '#a3aec2'}>
              {i + 1}
            </text>
          </g>
        );
      })}
      {label && labelU > 0 && (
        <text x={below ? cx + r + 16 : cx - r - 34} y={below ? cy + r + 58 : cy + 9} textAnchor="end" fontSize={28} fontWeight={700} fontFamily={UI} fill={INK} opacity={labelU}>
          {label}
        </text>
      )}
    </g>
  );
}

// ───────────────────────── the Issue card ─────────────────────────
/** The tall rounded card with a teal edge and a white title bar. Children are drawn in card space (0,0 is its top
 *  left). `flip` (0..1..0) squashes it horizontally for the turn from form to issue. */
export function IssueCard({
  x,
  y,
  w,
  h,
  title,
  titleSize = 30,
  children,
  opacity = 1,
  scale = 1,
  flip = 1,
  edge = TEAL,
  grey = 0,
  id,
  bar = 58,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title?: ReactNode;
  titleSize?: number;
  children?: ReactNode;
  opacity?: number;
  scale?: number;
  flip?: number;
  edge?: string;
  grey?: number;
  id: string;
  bar?: number;
}) {
  if (opacity <= 0.001) return null;
  const sx = scale * Math.max(0.02, flip);
  return (
    <g transform={`translate(${x + (w * scale) / 2} ${y}) scale(${sx} ${scale}) translate(${-w / 2} 0)`} opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor={grey > 0.5 ? '#232a33' : '#15303a'} />
          <stop offset="1" stopColor={grey > 0.5 ? '#151a20' : '#0b171e'} />
        </linearGradient>
      </defs>
      <rect x={-14} y={-14} width={w + 28} height={h + 28} rx={30} fill={grey > 0.5 ? '#8796a8' : TEAL_HI} opacity={0.05} />
      <rect x={-6} y={-6} width={w + 12} height={h + 12} rx={24} fill={grey > 0.5 ? '#8796a8' : TEAL_HI} opacity={0.08} />
      <rect x={0} y={0} width={w} height={h} rx={20} fill={`url(#${id}-body)`} stroke={grey > 0.5 ? '#6b7888' : edge} strokeWidth={4} />
      <rect x={10} y={8} width={w - 20} height={3} rx={1.5} fill="#ffffff" opacity={0.12} />
      <path d={`M2,${bar} V20 Q2,2 20,2 H${w - 20} Q${w - 2},2 ${w - 2},20 V${bar} Z`} fill={grey > 0.5 ? '#c9d1da' : PAPER} />
      {title !== undefined && (
        <text x={24} y={bar / 2 + titleSize * 0.36} fontSize={titleSize} fontWeight={750} fontFamily={UI} fill={PAPER_INK}>
          {title}
        </text>
      )}
      {children}
    </g>
  );
}

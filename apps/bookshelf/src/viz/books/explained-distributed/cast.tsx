// Distributed Systems: the recurring cast.
// A server is always a rounded square with a dark slate face, a thick outline in its colour and its name large inside;
// a dead one has a dashed red outline and a red cross. An item (a key, a word, a row, a log entry) is always a circle:
// near-white until someone owns it, then its owner's colour. A message is always a pink dot with a short tail, the only
// thing that travels between machines. Server A is green, B sky blue, C violet, D amber. Red always means lost,
// dropped or wrong; green always means right, lit or committed.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ───────────────────────────────────────────────────────────────
export const INK = '#eef2f7';
export const SOFT = '#c6d2e2';
export const DIM = '#93a6c0';
export const HALO = '#05080f';
export const SLATE = '#1a2335';
export const SLATE_HI = '#2a3650';
export const SLATE_LINE = '#45577a';
export const ITEM = '#e2e8f0';
export const MSG = '#f472b6';
export const LOST = '#f87171';
export const RIGHT = '#34d399';
export const GOLD = '#fbbf24';
export const OWNER = { A: '#34d399', B: '#38bdf8', C: '#a78bfa', D: '#fbbf24' } as const;
export type Owner = keyof typeof OWNER;
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ───────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1; each item takes `spread` slots of the run */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01((p * (n - 1 + spread) - i) / spread);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
/** brightness: 1 is the colour itself, below darkens toward black, above lightens toward white */
export const shade = (c: string, b: number) => (b < 1 ? mix(c, '#000000', 1 - b) : mix(c, '#ffffff', b - 1));

// ── text ──────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 600,
  opacity = 1,
  family = ui,
  strike = false,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  family?: string;
  strike?: boolean;
  children: ReactNode;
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
      fontFamily={family}
      opacity={opacity}
      stroke={HALO}
      strokeWidth={Math.max(3, size / 7)}
      strokeLinejoin="round"
      paintOrder="stroke"
      textDecoration={strike ? 'line-through' : undefined}
    >
      {children}
    </text>
  );
}

/** soft glow made of layered translucent circles */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {[1.9, 1.5, 1.2].map((k, i) => (
        <circle key={i} cx={x} cy={y} r={r * k} fill={color} opacity={0.07 + i * 0.04} />
      ))}
    </g>
  );
}

// ── the server ────────────────────────────────────────────────────────────
/** A rounded square with its name large inside. `dead` (0..1) brings the dashed red outline and the cross. */
export function Server({
  x,
  y,
  size = 72,
  name,
  color,
  opacity = 1,
  dead = 0,
  glow = 0,
  nameSize,
  sub,
  subColor = SOFT,
}: {
  x: number;
  y: number;
  size?: number;
  name: string;
  color: string;
  opacity?: number;
  dead?: number;
  glow?: number;
  nameSize?: number;
  sub?: string;
  subColor?: string;
}) {
  if (opacity <= 0.01) return null;
  const h = size / 2;
  const line = mix(color, LOST, dead);
  const fs = nameSize ?? Math.round(size * 0.46);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <Glow x={x} y={y} r={size * 0.62} color={color} opacity={glow} />}
      <rect x={x - h} y={y - h + 4} width={size} height={size} rx={size * 0.22} fill="#000000" opacity={0.35} />
      <rect
        x={x - h}
        y={y - h}
        width={size}
        height={size}
        rx={size * 0.22}
        fill={mix(SLATE, '#120c10', dead)}
        stroke={line}
        strokeWidth={Math.max(3, size * 0.075)}
        strokeDasharray={dead > 0.5 ? `${size * 0.14} ${size * 0.1}` : undefined}
      />
      <rect
        x={x - h + size * 0.1}
        y={y - h + size * 0.08}
        width={size * 0.8}
        height={size * 0.22}
        rx={size * 0.1}
        fill="#ffffff"
        opacity={0.05 * (1 - dead)}
      />
      <Txt x={x} y={y + (sub ? -size * 0.04 : fs * 0.36)} size={fs} anchor="middle" weight={800} color={mix(INK, DIM, dead)}>
        {name}
      </Txt>
      {sub && (
        <Txt x={x} y={y + size * 0.34} size={Math.max(20, Math.round(size * 0.17))} anchor="middle" weight={600} color={subColor}>
          {sub}
        </Txt>
      )}
      {dead > 0.01 && (
        <g opacity={clamp01(dead * 1.4)} stroke={LOST} strokeWidth={Math.max(4, size * 0.09)} strokeLinecap="round">
          <line x1={x - h * 0.62} y1={y - h * 0.62} x2={x - h * 0.62 + size * 0.62 * clamp01(dead * 2)} y2={y - h * 0.62 + size * 0.62 * clamp01(dead * 2)} />
          <line
            x1={x + h * 0.62}
            y1={y - h * 0.62}
            x2={x + h * 0.62 - size * 0.62 * clamp01(dead * 2 - 1)}
            y2={y - h * 0.62 + size * 0.62 * clamp01(dead * 2 - 1)}
          />
        </g>
      )}
    </g>
  );
}

// ── the item ──────────────────────────────────────────────────────────────
/** a plain circle with a soft top light, near-white until owned */
export function Item({
  x,
  y,
  r,
  color = ITEM,
  opacity = 1,
  ring,
  ringWidth = 3,
  children,
  textColor = '#0b1020',
  textSize,
  dashed = false,
}: {
  x: number;
  y: number;
  r: number;
  color?: string;
  opacity?: number;
  ring?: string;
  ringWidth?: number;
  children?: ReactNode;
  textColor?: string;
  textSize?: number;
  dashed?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={dashed ? 'none' : color} stroke={dashed ? color : shade(color, 0.7)} strokeWidth={dashed ? 3 : 1.5} strokeDasharray={dashed ? '7 5' : undefined} />
      {!dashed && <circle cx={x - r * 0.28} cy={y - r * 0.32} r={r * 0.42} fill="#ffffff" opacity={0.22} />}
      {ring && <circle cx={x} cy={y} r={r + ringWidth + 2} fill="none" stroke={ring} strokeWidth={ringWidth} />}
      {children !== undefined && (
        <text
          x={x}
          y={y + (textSize ?? r * 0.8) * 0.35}
          fontSize={textSize ?? r * 0.8}
          fill={textColor}
          textAnchor="middle"
          fontWeight={800}
          fontFamily={ui}
        >
          {children}
        </text>
      )}
    </g>
  );
}

// ── the message ───────────────────────────────────────────────────────────
/** a pink dot with a short tail, at progress u along the line from (x1,y1) to (x2,y2) */
export function Message({
  x1,
  y1,
  x2,
  y2,
  u,
  r = 9,
  color = MSG,
  opacity = 1,
  arc = 0,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  u: number;
  r?: number;
  color?: string;
  opacity?: number;
  /** bulge of the path, as a fraction of its length (positive bends left of travel) */
  arc?: number;
}) {
  if (opacity <= 0.01 || u <= 0 || u >= 1) return null;
  const at = (v: number) => pathPoint(x1, y1, x2, y2, v, arc);
  const head = at(u);
  const tail = [0.05, 0.1, 0.15].map((d) => at(Math.max(0, u - d)));
  return (
    <g opacity={opacity}>
      {tail.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={r * (0.75 - i * 0.2)} fill={color} opacity={0.45 - i * 0.12} />
      ))}
      <circle cx={head.x} cy={head.y} r={r * 1.9} fill={color} opacity={0.18} />
      <circle cx={head.x} cy={head.y} r={r} fill={color} />
      <circle cx={head.x - r * 0.3} cy={head.y - r * 0.3} r={r * 0.35} fill="#ffffff" opacity={0.5} />
    </g>
  );
}

/** a point on a straight or gently bent path */
export function pathPoint(x1: number, y1: number, x2: number, y2: number, u: number, arc = 0) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const b = 4 * arc * u * (1 - u);
  return { x: x1 + dx * u - dy * b, y: y1 + dy * u + dx * b };
}

/** the thin line a message travels along */
export function Wire({
  x1,
  y1,
  x2,
  y2,
  opacity = 1,
  color = SLATE_LINE,
  width = 3,
  dash,
  draw = 1,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  opacity?: number;
  color?: string;
  width?: number;
  dash?: string;
  draw?: number;
}) {
  if (opacity <= 0.01 || draw <= 0) return null;
  return (
    <line
      x1={x1}
      y1={y1}
      x2={lerp(x1, x2, draw)}
      y2={lerp(y1, y2, draw)}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
      opacity={opacity}
    />
  );
}

/** the lost-or-overruled mark: a dashed red box around a thing and a red line through it */
export function Struck({
  x,
  y,
  w,
  h,
  u,
  opacity = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0..1 draws the line through */
  u: number;
  opacity?: number;
}) {
  if (opacity <= 0.01 || u <= 0) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={10} fill="none" stroke={LOST} strokeWidth={3} strokeDasharray="10 7" opacity={clamp01(u * 2)} />
      <line x1={x - w / 2 + 8} y1={y} x2={x - w / 2 + 8 + (w - 16) * clamp01(u * 1.5 - 0.3)} y2={y} stroke={LOST} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

/** a tick drawn on, in the colour that means right */
export function Tick({ x, y, s = 1, u, color = RIGHT }: { x: number; y: number; s?: number; u: number; color?: string }) {
  if (u <= 0) return null;
  const len = 60 * s;
  return (
    <path
      d={`M${x - 18 * s} ${y} l${12 * s} ${12 * s} l${24 * s} ${-26 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={7 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp01(u))}
    />
  );
}

/** a red cross drawn on */
export function Cross({ x, y, s = 1, u, color = LOST }: { x: number; y: number; s?: number; u: number; color?: string }) {
  if (u <= 0) return null;
  const a = clamp01(u * 2);
  const b = clamp01(u * 2 - 1);
  const d = 18 * s;
  return (
    <g stroke={color} strokeWidth={7 * s} strokeLinecap="round">
      <line x1={x - d} y1={y - d} x2={x - d + 2 * d * a} y2={y - d + 2 * d * a} />
      {b > 0 && <line x1={x + d} y1={y - d} x2={x + d - 2 * d * b} y2={y - d + 2 * d * b} />}
    </g>
  );
}

/** a number that rolls from one value to another as u goes 0 → 1 */
export function rollText(from: number, to: number, u: number) {
  return String(Math.round(lerp(from, to, clamp01(u))));
}

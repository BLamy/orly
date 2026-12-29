// Machine Learning: the recurring cast — the three descent balls (violet plain, green momentum, amber Adam),
// the sky-blue forward tickets and rose blame tickets, the word tiles with their Query / Key / Value bars,
// and the grey-blue noise fog. Same name, shape and colour in every chapter.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────

export const INK = '#eef2f8';
export const DIM = '#9aa8bd';
export const VIOLET = '#a78bfa'; // plain descent ball · Value
export const GREEN = '#4ade80'; // momentum ball
export const AMBER = '#fbbf24'; // Adam ball · Query
export const SKY = '#38bdf8'; // forward numbers
export const ROSE = '#fb7185'; // blame · trouble
export const TEAL = '#2dd4bf'; // Key
export const FOG = '#94a3b8'; // noise fog
export const RIGHT = '#34d399'; // right / target
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** Item i of n driven by one 0..1 channel; each item takes `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.35) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
export const pathD = (pts: Pt[]) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') : '';
/** Piecewise-linear lookup: keys are [t, value] pairs sorted by t. */
export function pw(t: number, keys: [number, number][]): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1] = keys[i];
      return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0 || 1);
    }
  }
  return keys[keys.length - 1][1];
}

// ───────────────────────── text ─────────────────────────

/** A label with a soft dark halo so it holds on any of the reader's backgrounds. */
export function Label({
  x,
  y,
  text,
  size = 30,
  color = INK,
  op = 1,
  anchor = 'middle',
  weight = 600,
  font = FONT,
  rotate = 0,
  italic = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  op?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  font?: string;
  rotate?: number;
  italic?: boolean;
}) {
  if (op <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={size}
      fontWeight={weight}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      fill={color}
      opacity={clamp(op)}
      stroke={colors.BG}
      strokeWidth={size * 0.22}
      strokeLinejoin="round"
      paintOrder="stroke"
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
    >
      {text}
    </text>
  );
}

// ───────────────────────── marks ─────────────────────────

/** Soft glow from layered translucent circles (cheaper than a filter). */
export function Glow({ x, y, r, color, op = 1 }: { x: number; y: number; r: number; color: string; op?: number }) {
  if (op <= 0.003 || r <= 0) return null;
  return (
    <g opacity={clamp(op)}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.06} />
      <circle cx={x} cy={y} r={r * 0.66} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.4} fill={color} opacity={0.12} />
    </g>
  );
}

/** An arrow from (x1,y1) to (x2,y2); `grow` draws it out from the tail. */
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  color,
  width = 3,
  head = 12,
  op = 1,
  grow = 1,
  dash,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width?: number;
  head?: number;
  op?: number;
  grow?: number;
  dash?: string;
}) {
  if (op <= 0.003 || grow <= 0) return null;
  const ex = x1 + (x2 - x1) * grow;
  const ey = y1 + (y2 - y1) * grow;
  const len = Math.hypot(ex - x1, ey - y1);
  if (len < 0.5) return null;
  const ux = (ex - x1) / len;
  const uy = (ey - y1) / len;
  const h = Math.min(head, len * 0.6);
  const bx = ex - ux * h;
  const by = ey - uy * h;
  const w = h * 0.55;
  return (
    <g opacity={clamp(op)}>
      <line x1={x1} y1={y1} x2={bx + ux * 1} y2={by + uy * 1} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <path d={`M${ex},${ey}L${bx - uy * w},${by + ux * w}L${bx + uy * w},${by - ux * w}Z`} fill={color} />
    </g>
  );
}

/** A shaded ball: radial gradient body, rim light, soft halo. `id` must be unique per book/chapter/ball. */
export function Ball({
  id,
  x,
  y,
  r,
  color,
  op = 1,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  color: string;
  op?: number;
}) {
  if (op <= 0.003 || r <= 0) return null;
  return (
    <g opacity={clamp(op)}>
      <defs>
        <radialGradient id={id} cx="0.36" cy="0.32" r="0.75">
          <stop offset="0" stopColor={mix(color, '#ffffff', 0.7)} />
          <stop offset="0.45" stopColor={color} />
          <stop offset="1" stopColor={mix(color, '#05070d', 0.55)} />
        </radialGradient>
      </defs>
      <Glow x={x} y={y} r={r * 2.8} color={color} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={mix(color, '#ffffff', 0.5)} strokeWidth={1.2} opacity={0.7} />
    </g>
  );
}

/** A rounded number ticket: sky-blue for a forward number, rose for blame. */
export function Ticket({
  x,
  y,
  text,
  color,
  op = 1,
  size = 30,
  w,
  glow = 0,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  op?: number;
  size?: number;
  w?: number;
  glow?: number;
}) {
  if (op <= 0.003) return null;
  const width = w ?? Math.max(size * 2.6, text.length * size * 0.62 + size * 0.9);
  const h = size * 1.55;
  return (
    <g opacity={clamp(op)}>
      {glow > 0 && <Glow x={x} y={y} r={width * 0.9} color={color} op={glow} />}
      <rect x={x - width / 2} y={y - h / 2} width={width} height={h} rx={h * 0.3} fill={mix(color, '#05070d', 0.78)} stroke={color} strokeWidth={2.5} />
      <rect x={x - width / 2 + 4} y={y - h / 2 + 3} width={width - 8} height={h * 0.32} rx={h * 0.2} fill="#ffffff" opacity={0.07} />
      <text x={x} y={y + size * 0.36} textAnchor="middle" fontSize={size} fontWeight={700} fontFamily={MONO} fill={mix(color, '#ffffff', 0.55)}>
        {text}
      </text>
    </g>
  );
}

/** A word tile: a rounded glass card with the word, and a row of four cells for its vector under it. */
export function WordTile({
  x,
  y,
  word,
  vec,
  op = 1,
  cells = 1,
  w = 150,
  glow = 0,
  tint,
  edge,
}: {
  x: number;
  y: number;
  word: string;
  vec: number[];
  op?: number;
  cells?: number;
  w?: number;
  glow?: number;
  tint?: string;
  edge?: ReactNode;
}) {
  if (op <= 0.003) return null;
  const h = 78;
  const cw = (w - 26) / 4;
  return (
    <g opacity={clamp(op)}>
      {glow > 0 && <Glow x={x} y={y} r={w * 0.9} color={tint ?? INK} op={glow} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={16} fill={mix(tint ?? '#cbd5e1', '#0b0f18', 0.82)} stroke={tint ?? '#e5e7eb'} strokeWidth={2} />
      <rect x={x - w / 2 + 5} y={y - h / 2 + 4} width={w - 10} height={22} rx={12} fill="#ffffff" opacity={0.06} />
      {edge}
      <text x={x} y={y + 12} textAnchor="middle" fontSize={34} fontWeight={650} fontFamily={FONT} fill={INK}>
        {word}
      </text>
      {cells > 0 &&
        vec.map((v, i) => {
          const u = clamp(cells * 4 - i);
          return (
            <rect
              key={i}
              x={x - w / 2 + 8 + i * (cw + 3.3)}
              y={y + h / 2 + 10}
              width={cw}
              height={18}
              rx={4}
              fill={cellColor(v)}
              opacity={u}
            />
          );
        })}
    </g>
  );
}

/** A vector value −1..1 as a cell colour: cool for negative, warm-white for positive. */
export function cellColor(v: number): string {
  return v >= 0 ? mix('#3b4252', '#f1f5f9', clamp(v)) : mix('#3b4252', '#60a5fa', clamp(-v));
}

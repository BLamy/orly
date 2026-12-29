// The Loop That Went Deep: the recurring cast. The signal (an orange dot), the three blocks (teal, blue, green: the
// same colour always means the same weights), the shared-W box, gradient arrows, the red shock, and the two rules
// (old fourth root in red, DeepLoop square root in teal, baseline in grey). Every chapter draws them the same way.
import type { ReactNode } from 'react';
import { colors, ease, mulberry32 } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const SOFT = '#b6c3d6'; // secondary text that still reads on brown or green
export const DIM = '#6b7a91';
export const SIGNAL = '#fb923c'; // the signal, the shared-W outline
export const SIGNAL_LIT = '#fdba74';
export const B1 = '#2dd4bf'; // block 1, teal
export const B2 = '#60a5fa'; // block 2, blue
export const B3 = '#4ade80'; // block 3, green
export const BLOCKS = [B1, B2, B3] as const;
export const BLOCK_NAMES = ['block 1', 'block 2', 'block 3'] as const;
export const RED = '#fb7185'; // trouble, the shock, the old fourth-root rule
export const RULE = '#2dd4bf'; // the DeepLoop square-root rule
export const GOOD = '#34d399'; // aligned gradients, runs that trained
export const GREY = '#94a3b8'; // random control, the baseline
export const WARM = '#fbbf24'; // the one number that matters
export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const math = colors.font.math;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) =>
  clamp01((p * (n + spread - 1) - i) / spread);
export const smooth = (u: number) => {
  const k = clamp01(u);
  return k * k * (3 - 2 * k);
};

function hex(c: string): [number, number, number] {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
/** mix two #rrggbb colours */
export function mix(a: string, b: string, u: number): string {
  const A = hex(a);
  const B = hex(b);
  const k = clamp01(u);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
export const shade = (c: string, k: number) => mix(c, '#05070c', k);
export const tint = (c: string, k: number) => mix(c, '#ffffff', k);

export type Pt = [number, number];

// ── text ───────────────────────────────────────────────────────────────────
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
  halo = true,
  italic = false,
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
  halo?: boolean;
  italic?: boolean;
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
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={opacity}
      letterSpacing={spacing}
      stroke={halo ? 'rgba(6,8,12,0.88)' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.15) : undefined}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

// ── shared defs ────────────────────────────────────────────────────────────
/** Gradients every chapter uses. Render once, inside the scene, with the chapter's own id prefix. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.42" />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.08" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.28" />
      </linearGradient>
      <linearGradient id={`${id}-sheenx`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.3" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.04" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
      </linearGradient>
      <radialGradient id={`${id}-pool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#7dd3fc" stopOpacity="0.13" />
        <stop offset="0.6" stopColor="#7dd3fc" stopOpacity="0.04" />
        <stop offset="1" stopColor="#7dd3fc" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-warmpool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={SIGNAL} stopOpacity="0.16" />
        <stop offset="1" stopColor={SIGNAL} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-dot`} cx="0.38" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#fff4e6" />
        <stop offset="0.45" stopColor={SIGNAL_LIT} />
        <stop offset="1" stopColor="#c2410c" />
      </radialGradient>
    </defs>
  );
}

/** A soft pool of light behind the hero, and slow drifting motes so the stage is never quite still. */
const MOTES = (() => {
  const r = mulberry32(4242);
  return Array.from({ length: 34 }, () => ({ x: r() * 1280, y: 40 + r() * 560, s: 0.6 + r() * 1.6, v: 4 + r() * 9, ph: r() * 6.28 }));
})();
export function Backdrop({ id, T, cx = 640, cy = 320, r = 520 }: { id: string; T: number; cx?: number; cy?: number; r?: number }) {
  return (
    <g pointerEvents="none">
      <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.72} fill={`url(#${id}-pool)`} />
      {MOTES.map((m, i) => {
        const x = (((m.x + T * m.v) % 1320) + 1320) % 1320 - 20;
        const y = m.y + Math.sin(T * 0.35 + m.ph) * 10;
        return <circle key={i} cx={x} cy={y} r={m.s} fill="#cbd5e1" opacity={0.1 + 0.06 * Math.sin(T * 0.8 + m.ph)} />;
      })}
    </g>
  );
}

/** soft round glow made of layered translucent circles */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity} pointerEvents="none">
      {[1, 0.7, 0.45, 0.25].map((k, i) => (
        <circle key={i} cx={x} cy={y} r={r * k} fill={color} opacity={0.05 + i * 0.035} />
      ))}
    </g>
  );
}

// ── the signal ─────────────────────────────────────────────────────────────
export function Signal({ id, x, y, r = 10, opacity = 1 }: { id: string; x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y} r={r * 3.4} color={SIGNAL} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-dot)`} stroke="#fff7ed" strokeWidth={1.5} />
    </g>
  );
}

// ── a block: a slab with thickness, a sheen, a rim of light and a grid of weights ─────────────────────────
export function Slab({
  id,
  x,
  y,
  w,
  h,
  color,
  opacity = 1,
  depth,
  lit = 0,
  dots = true,
  r,
}: {
  id: string;
  /** centre */
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  opacity?: number;
  depth?: number;
  /** 0..1 extra brightness when the signal passes */
  lit?: number;
  dots?: boolean;
  r?: number;
}) {
  if (opacity <= 0.003 || w < 1 || h < 1) return null;
  const d = depth ?? Math.min(12, h * 0.22);
  const rr = r ?? Math.min(12, h * 0.28, w * 0.2);
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const face = lit > 0 ? mix(color, '#ffffff', lit * 0.35) : color;
  const cols = Math.max(2, Math.floor((w - 24) / 22));
  const rows = Math.max(1, Math.floor((h - 18) / 18));
  return (
    <g opacity={opacity}>
      {lit > 0 && <Glow x={x} y={y} r={Math.max(w, h) * 0.75} color={color} opacity={lit} />}
      <rect x={x0 + d * 0.5} y={y0 + d} width={w} height={h} rx={rr} fill={shade(color, 0.62)} />
      <rect x={x0} y={y0} width={w} height={h} rx={rr} fill={shade(face, 0.25)} />
      <rect x={x0} y={y0} width={w} height={h} rx={rr} fill={`url(#${id}-sheen)`} />
      {dots && h >= 26 && w >= 50 &&
        Array.from({ length: rows * cols }, (_, k) => {
          const i = k % cols;
          const j = Math.floor(k / cols);
          const px = x0 + 12 + ((w - 24) * (i + 0.5)) / cols;
          const py = y0 + 9 + ((h - 18) * (j + 0.5)) / rows;
          const v = Math.sin(i * 12.9898 + j * 78.233 + color.length) * 43758.5453;
          const f = v - Math.floor(v);
          return <circle key={k} cx={px} cy={py} r={1.6 + f * 1.6} fill={tint(color, 0.55)} opacity={0.35 + f * 0.45} />;
        })}
      <rect x={x0 + 0.75} y={y0 + 0.75} width={w - 1.5} height={h - 1.5} rx={rr} fill="none" stroke={tint(color, 0.45)} strokeWidth={1.5} />
    </g>
  );
}

// ── arrows ─────────────────────────────────────────────────────────────────
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  color,
  width = 3,
  head = 12,
  opacity = 1,
  dash,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width?: number;
  head?: number;
  opacity?: number;
  dash?: string;
}) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (opacity <= 0.003 || L < 0.5) return null;
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const hh = Math.min(head, L * 0.6);
  const bx = x2 - ux * hh;
  const by = y2 - uy * hh;
  const nx = -uy * hh * 0.5;
  const ny = ux * hh * 0.5;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={bx + ux * 1} y2={by + uy * 1} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <path d={`M${x2},${y2} L${bx + nx},${by + ny} L${bx - nx},${by - ny} Z`} fill={color} />
    </g>
  );
}

/** A curly brace from (x1,y) to (x2,y), opening downward when `down`. `p` draws it from the middle out. */
export function BraceH({ x1, x2, y, down = true, color = SOFT, p = 1, width = 2.5 }: { x1: number; x2: number; y: number; down?: boolean; color?: string; p?: number; width?: number }) {
  if (p <= 0.001) return null;
  const m = (x1 + x2) / 2;
  const half = ((x2 - x1) / 2) * p;
  const a = m - half;
  const b = m + half;
  const s = down ? 1 : -1;
  const q = 14 * s;
  const d = `M${a},${y + q} Q${a},${y} ${a + 14},${y} L${m - 14},${y} Q${m},${y} ${m},${y - q * 0.9} Q${m},${y} ${m + 14},${y} L${b - 14},${y} Q${b},${y} ${b},${y + q}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
}
export function BraceV({ x, y1, y2, right = true, color = SOFT, p = 1, width = 2.5 }: { x: number; y1: number; y2: number; right?: boolean; color?: string; p?: number; width?: number }) {
  if (p <= 0.001) return null;
  const m = (y1 + y2) / 2;
  const half = ((y2 - y1) / 2) * p;
  const a = m - half;
  const b = m + half;
  const s = right ? 1 : -1;
  const q = 14 * s;
  const d = `M${x - q},${a} Q${x},${a} ${x},${a + 14} L${x},${m - 14} Q${x},${m} ${x + q * 0.9},${m} Q${x},${m} ${x},${m + 14} L${x},${b - 14} Q${x},${b} ${x - q},${b}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
}

/** A tick in a circle, drawn on by `p`. */
export function Check({ x, y, r, p = 1, color = GOOD }: { x: number; y: number; r: number; p?: number; color?: string }) {
  if (p <= 0.001) return null;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.16 * p} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={Math.max(2.5, r * 0.1)} opacity={p} />
      <path
        d={`M${x - r * 0.45},${y + r * 0.02} L${x - r * 0.1},${y + r * 0.36} L${x + r * 0.48},${y - r * 0.34}`}
        fill="none"
        stroke={color}
        strokeWidth={Math.max(3, r * 0.17)}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
      />
    </g>
  );
}

/** An X drawn on, for runs that failed and things crossed out. */
export function Cross({ x, y, r, p = 1, color = RED, width = 5 }: { x: number; y: number; r: number; p?: number; color?: string; width?: number }) {
  if (p <= 0.001) return null;
  const a = clamp01(p * 2);
  const b = clamp01(p * 2 - 1);
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** The loop's path for a vertical stack: up through the blocks, over the top to the right, down the right side and
 *  back in under the bottom. A rounded "C" so it clears the blocks. `q` in laps; 0..RISE of each lap is the rise. */
export const RISE = 0.5;
export function loopPoint(q: number, cx: number, top: number, bottom: number, out: number, rad = 46): Pt {
  const u = ((q % 1) + 1) % 1;
  if (u < RISE) return [cx, lerp(bottom, top, u / RISE)];
  const k = (u - RISE) / (1 - RISE);
  const xr = cx + out;
  const straightTop = out - rad;
  const straightSide = bottom - top - 2 * rad;
  const arc = (Math.PI / 2) * rad;
  const total = 2 * straightTop + straightSide + 2 * arc;
  let d = k * total;
  if (d < straightTop) return [cx + d, top];
  d -= straightTop;
  if (d < arc) {
    const a = d / rad;
    return [xr - rad + Math.sin(a) * rad, top + rad - Math.cos(a) * rad];
  }
  d -= arc;
  if (d < straightSide) return [xr, top + rad + d];
  d -= straightSide;
  if (d < arc) {
    const a = d / rad;
    return [xr - rad + Math.cos(a) * rad, bottom - rad + Math.sin(a) * rad];
  }
  d -= arc;
  return [xr - rad - d, bottom];
}
/** The return part of the loop as an SVG path (top → round the right → bottom). */
export function loopArcPath(cx: number, top: number, bottom: number, out: number, rad = 46): string {
  const xr = cx + out;
  return `M${cx},${top} L${xr - rad},${top} A${rad},${rad} 0 0 1 ${xr},${top + rad} L${xr},${bottom - rad} A${rad},${rad} 0 0 1 ${xr - rad},${bottom} L${cx},${bottom}`;
}

/** The scaling rule, written with real superscripts: α = (2N)^p, β = (8N)^−p. */
export function RuleText({
  x,
  y,
  exp,
  size = 34,
  color,
  anchor = 'middle',
  opacity = 1,
  only,
}: {
  x: number;
  y: number;
  exp: string;
  size?: number;
  color: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  /** draw only α or only β */
  only?: 'a' | 'b';
}) {
  if (opacity <= 0.003) return null;
  const up = -size * 0.42;
  const sup = size * 0.62;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={math}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={opacity}
      stroke="rgba(6,8,12,0.88)"
      strokeWidth={Math.max(3, size * 0.14)}
      paintOrder="stroke"
    >
      {only !== 'b' && (
        <>
          <tspan>α = (2N)</tspan>
          <tspan dy={up} fontSize={sup}>
            {exp}
          </tspan>
        </>
      )}
      {only !== 'a' && (
        <>
          <tspan dy={only === 'b' ? 0 : -up} dx={only === 'b' ? 0 : size * 0.9}>
            β = (8N)
          </tspan>
          <tspan dy={up} fontSize={sup}>
            −{exp}
          </tspan>
        </>
      )}
    </text>
  );
}

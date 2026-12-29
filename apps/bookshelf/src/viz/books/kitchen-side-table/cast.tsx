// The Side Table: the parts every chapter shares. Pale softwood boards with grain and a darker rim, the teal
// triangle mark, the steel bar clamp with its red handle, the glue bead, the setting dial A/B/C, the green tick and
// the red cross, and a label that stays readable on a dark, warm or green backdrop.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const FONT = colors.font.ui;

// ---------------------------------------------------------------------------------------------------------------
// Colours. The same thing is the same colour in every chapter.
// ---------------------------------------------------------------------------------------------------------------
export const INK = '#f4efe6';
export const DIM = '#c3b8a8';
export const WOOD = '#d9b27c';
export const WOOD_HI = '#ead0a2';
export const WOOD_LO = '#b88c55';
export const RIM = '#8f673b';
export const GRAIN = '#a27a48';
export const END = '#e7c48f';
export const MARK = '#2f6f74'; // the triangle, drawn on wood
export const MARK_LIT = '#5fb8bd'; // teal for words on the dark stage
export const STEEL = '#8a949c';
export const HANDLE = '#c9423a';
export const GLUE = '#f1d86b';
export const GOOD = '#3aa76d';
export const GOOD_LIT = '#4fd08a';
export const BAD = '#d94f4f';
export const BAD_LIT = '#ff6b6b';
export const SET_A = '#2f8a90';
export const SET_B = '#e0a030';
export const SET_C = '#c9577a';
export const SET_COLOR = [SET_A, SET_B, SET_C] as const;
export const SET_NAME = ['A', 'B', 'C'] as const;
export const STAIN = '#6b3f1d';

// ---------------------------------------------------------------------------------------------------------------
// Small helpers.
// ---------------------------------------------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n from one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread - 1) - i, 0, 1);
/** fixed pseudo-random number in 0..1 from an integer */
export const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export type Pt = [number, number];
export const lerpPt = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

// ---------------------------------------------------------------------------------------------------------------
// Gradients. Each chapter renders <Defs id="kitchen-side-table-N" /> once.
// ---------------------------------------------------------------------------------------------------------------
export function Defs({ id }: { id: string }) {
  return (
    <defs>
      {/* across the width of a plank whose length runs along local x */}
      <linearGradient id={`${id}-plank`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={WOOD_HI} />
        <stop offset="0.35" stopColor={WOOD} />
        <stop offset="0.85" stopColor="#cfa46c" />
        <stop offset="1" stopColor={WOOD_LO} />
      </linearGradient>
      <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e6c48f" />
        <stop offset="1" stopColor="#cda06a" />
      </linearGradient>
      <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c99a62" />
        <stop offset="1" stopColor="#a87b47" />
      </linearGradient>
      <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#9c6f3e" />
        <stop offset="1" stopColor="#845a30" />
      </linearGradient>
      <radialGradient id={`${id}-end`} cx="0.5" cy="1.4" r="1.6">
        <stop offset="0" stopColor="#c7955c" />
        <stop offset="0.5" stopColor="#e2bd86" />
        <stop offset="1" stopColor="#d6ab72" />
      </radialGradient>
      <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d8dde1" />
        <stop offset="0.45" stopColor="#9aa3aa" />
        <stop offset="1" stopColor="#5f676d" />
      </linearGradient>
      <linearGradient id={`${id}-steelV`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5f676d" />
        <stop offset="0.4" stopColor="#d8dde1" />
        <stop offset="1" stopColor="#7d868c" />
      </linearGradient>
      <linearGradient id={`${id}-handle`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ef6a5e" />
        <stop offset="1" stopColor="#9c2c25" />
      </linearGradient>
      <radialGradient id={`${id}-spot`} cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor="#ffdcae" stopOpacity="0.13" />
        <stop offset="0.6" stopColor="#ffdcae" stopOpacity="0.04" />
        <stop offset="1" stopColor="#ffdcae" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowG`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GOOD_LIT} stopOpacity="0.55" />
        <stop offset="1" stopColor={GOOD_LIT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowR`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={BAD_LIT} stopOpacity="0.6" />
        <stop offset="1" stopColor={BAD_LIT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glass`} cx="0.35" cy="0.3" r="0.9">
        <stop offset="0" stopColor="#8fd0a8" />
        <stop offset="1" stopColor="#2f6b4c" />
      </radialGradient>
    </defs>
  );
}

/** A warm pool of light behind the hero. */
export function Spot({ id, cx = 640, cy = 320, rx = 640, ry = 400, opacity = 1 }: { id: string; cx?: number; cy?: number; rx?: number; ry?: number; opacity?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-spot)`} opacity={opacity} />;
}

// ---------------------------------------------------------------------------------------------------------------
// Words.
// ---------------------------------------------------------------------------------------------------------------
export function Label({
  x,
  y,
  children,
  size = 30,
  color = INK,
  anchor = 'middle',
  weight = 700,
  opacity = 1,
  font = FONT,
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
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={font}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      stroke="#0b0907"
      strokeOpacity={0.55}
      strokeWidth={Math.max(3, size * 0.14)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Tick and cross.
// ---------------------------------------------------------------------------------------------------------------
export function Tick({ x, y, s = 1, opacity = 1, color = GOOD_LIT }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <circle r={22} fill="#0f2a1c" stroke={color} strokeWidth={3} />
      <path d="M-10,1 L-3,9 L11,-8" fill="none" stroke={color} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
export function Cross({ x, y, s = 1, opacity = 1, color = BAD_LIT, ring = true }: { x: number; y: number; s?: number; opacity?: number; color?: string; ring?: boolean }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {ring && <circle r={22} fill="#2e1010" stroke={color} strokeWidth={3} />}
      <path d="M-9,-9 L9,9 M9,-9 L-9,9" fill="none" stroke={color} strokeWidth={5.5} strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Grain: long wavy lines along a plank, in the plank's own coordinates (length along x).
// ---------------------------------------------------------------------------------------------------------------
const grainCache = new Map<string, string[]>();
export function grain(seed: number, len: number, wid: number, n = 6): string[] {
  const key = `${seed}|${Math.round(len)}|${Math.round(wid)}|${n}`;
  const hit = grainCache.get(key);
  if (hit) return hit;
  const out: string[] = [];
  const steps = Math.max(4, Math.min(18, Math.round(len / 30)));
  for (let i = 0; i < n; i++) {
    const r = (j: number) => hash(seed * 53 + i * 11 + j);
    const f = (i + 0.5 + (r(1) - 0.5) * 0.7) / n;
    const a = 0.025 + r(2) * 0.05;
    const k = 1.2 + r(3) * 2.2;
    const ph = r(4) * 6.28;
    let d = '';
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const v = clamp(f + a * Math.sin(u * k * 6.28 + ph) + a * 0.5 * Math.sin(u * k * 15 + ph * 3), 0.06, 0.94);
      d += `${s ? 'L' : 'M'}${(-len / 2 + u * len).toFixed(1)},${(-wid / 2 + v * wid).toFixed(1)}`;
    }
    out.push(d);
  }
  grainCache.set(key, out);
  return out;
}

/**
 * A plank seen from above. Centre (cx, cy), length along its own x axis, turned by `angle` degrees.
 * Children are drawn in the plank's own coordinates, so a pencil mark turns with it.
 */
export function Plank({
  id,
  cx,
  cy,
  len,
  wid,
  angle = 0,
  seed = 1,
  opacity = 1,
  shade = 0,
  tint,
  tintO = 0,
  lift = 0,
  sheen = -1,
  children,
}: {
  id: string;
  cx: number;
  cy: number;
  len: number;
  wid: number;
  angle?: number;
  seed?: number;
  opacity?: number;
  shade?: number; // 0..1 darker, for parts that sit behind
  tint?: string;
  tintO?: number;
  lift?: number; // 0..1 picked up: a shadow underneath
  sheen?: number; // -1 none, else 0..1 a band of light running along the plank
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const g = grain(seed, len, wid, wid > 60 ? 7 : 4);
  const sw = Math.min(len, wid) > 30 ? 2.5 : 1.5;
  return (
    <g transform={`translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${angle.toFixed(2)})`} opacity={opacity}>
      {lift > 0 && <rect x={-len / 2 + 10 * lift} y={-wid / 2 + 16 * lift} width={len} height={wid} rx={4} fill="#000" opacity={0.35 * lift} />}
      <rect x={-len / 2} y={-wid / 2} width={len} height={wid} rx={3} fill={`url(#${id}-plank)`} />
      {g.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={GRAIN} strokeWidth={i % 3 === 0 ? 2 : 1.2} opacity={0.55} />
      ))}
      {sheen >= 0 && sheen <= 1 && (
        <rect x={-len / 2 + (sheen * 1.4 - 0.2) * len - len * 0.08} y={-wid / 2} width={len * 0.16} height={wid} fill="#fff6e0" opacity={0.28} />
      )}
      {tint && tintO > 0 && <rect x={-len / 2} y={-wid / 2} width={len} height={wid} rx={3} fill={tint} opacity={tintO} />}
      {shade > 0 && <rect x={-len / 2} y={-wid / 2} width={len} height={wid} rx={3} fill="#1a1008" opacity={shade} />}
      <rect x={-len / 2} y={-wid / 2} width={len} height={wid} rx={3} fill="none" stroke={RIM} strokeWidth={sw} />
      {children}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The triangle mark, cut into the pieces each board carries.
// Boards stand side by side as vertical strips; the triangle is given in group coordinates (origin = group centre).
// ---------------------------------------------------------------------------------------------------------------
export type Seg = [Pt, Pt];
/** Clip a segment to x0..x1. */
export function clipX(a: Pt, b: Pt, x0: number, x1: number): Seg | null {
  const lo = Math.max(Math.min(a[0], b[0]), x0);
  const hi = Math.min(Math.max(a[0], b[0]), x1);
  if (hi <= lo) return null;
  const at = (x: number): Pt => [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
  return [at(lo), at(hi)];
}
/** Each board's pieces of the triangle, in the board's own coordinates (board length along local x, angle 90). */
export function fragments(tri: Pt[], boardX: number[], bw: number): Seg[][] {
  return boardX.map((bx) => {
    const segs: Seg[] = [];
    for (let e = 0; e < 3; e++) {
      const s = clipX(tri[e], tri[(e + 1) % 3], bx - bw / 2, bx + bw / 2);
      // group (dx, dy) relative to the board centre -> plank local for angle 90: (lx, ly) = (dy, -dx)
      if (s) segs.push(s.map(([x, y]) => [y, -(x - bx)] as Pt) as Seg);
    }
    return segs;
  });
}
export function MarkSegs({ segs, w = 10, color = MARK, opacity = 1, draw = 1 }: { segs: Seg[]; w?: number; color?: string; opacity?: number; draw?: number }) {
  if (opacity <= 0.01 || draw <= 0) return null;
  return (
    <g opacity={opacity}>
      {segs.map(([a, b], i) => {
        const e: Pt = lerpPt(a, b, clamp(draw));
        return <line key={i} x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke={color} strokeWidth={w} strokeLinecap="butt" />;
      })}
    </g>
  );
}
/** A closed triangle drawn on progressively, perimeter order, 0..1. */
export function trianglePath(tri: Pt[], p: number): string {
  const lens = [0, 1, 2].map((e) => Math.hypot(tri[(e + 1) % 3][0] - tri[e][0], tri[(e + 1) % 3][1] - tri[e][1]));
  const total = lens[0] + lens[1] + lens[2];
  let left = clamp(p) * total;
  let d = `M${tri[0][0]},${tri[0][1]}`;
  for (let e = 0; e < 3 && left > 0; e++) {
    const u = Math.min(1, left / lens[e]);
    const q = lerpPt(tri[e], tri[(e + 1) % 3], u);
    d += `L${q[0].toFixed(1)},${q[1].toFixed(1)}`;
    left -= lens[e];
  }
  if (p >= 1) d += 'Z';
  return d;
}

// ---------------------------------------------------------------------------------------------------------------
// A bar clamp lying horizontally: a steel bar from x0 to x1, a fixed jaw at x0 and a sliding jaw at jawX that presses
// to the left, driven by a screw from a red handle at the right end.
// ---------------------------------------------------------------------------------------------------------------
export function BarClamp({
  id,
  x0,
  x1,
  y,
  fixedX,
  jawX,
  jawTop,
  opacity = 1,
  turn = 0,
}: {
  id: string;
  x0: number;
  x1: number;
  y: number; // bar centre line
  fixedX: number; // inner face of the fixed jaw (presses to the right)
  jawX: number; // inner face of the sliding jaw (presses to the left)
  jawTop: number; // top of both jaws
  opacity?: number;
  turn?: number; // handle turn, for life
}) {
  if (opacity <= 0.01) return null;
  const jh = y - jawTop + 10;
  const hx = x1 + 6;
  const sq = Math.cos(turn * 6.28) * 0.35 + 0.65;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - 7} width={x1 - x0} height={14} rx={3} fill={`url(#${id}-steel)`} stroke="#4a5156" strokeWidth={1.5} />
      {/* fixed jaw */}
      <rect x={fixedX - 30} y={jawTop} width={30} height={jh} rx={4} fill={`url(#${id}-steelV)`} stroke="#4a5156" strokeWidth={1.5} />
      {/* sliding jaw */}
      <rect x={jawX} y={jawTop} width={30} height={jh} rx={4} fill={`url(#${id}-steelV)`} stroke="#4a5156" strokeWidth={1.5} />
      {/* screw and handle */}
      <line x1={jawX + 30} y1={jawTop + jh * 0.45} x2={hx} y2={jawTop + jh * 0.45} stroke="#b9c0c5" strokeWidth={7} />
      <rect x={hx} y={jawTop + jh * 0.45 - 16 * sq} width={56} height={32 * sq} rx={12 * sq} fill={`url(#${id}-handle)`} stroke="#6e1f1a" strokeWidth={1.5} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The setting dial: three sectors A, B, C round a hub and a pointer.
// ---------------------------------------------------------------------------------------------------------------
export const DIAL_MID = [-90 - 120, -90, -90 + 120]; // sector middles, degrees from +x, clockwise on screen: A left-top, B top, C right-top
export function arcPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string {
  const rad = (a: number) => (a * Math.PI) / 180;
  const p = (r: number, a: number) => `${(cx + r * Math.cos(rad(a))).toFixed(1)},${(cy + r * Math.sin(rad(a))).toFixed(1)}`;
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${p(r1, a0)} A${r1},${r1} 0 ${large} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0},${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}
export function Dial({
  cx,
  cy,
  r,
  pointer,
  lit = [1, 1, 1],
  opacity = 1,
  letters = 1,
  pointerColor = INK,
}: {
  cx: number;
  cy: number;
  r: number;
  pointer: number; // degrees
  lit?: number[];
  opacity?: number;
  letters?: number;
  pointerColor?: string;
}) {
  if (opacity <= 0.01) return null;
  const rad = (pointer * Math.PI) / 180;
  return (
    <g opacity={opacity}>
      <circle cx={cx} cy={cy} r={r + 14} fill="#1b1612" stroke="#4d4238" strokeWidth={3} />
      {DIAL_MID.map((m, i) => (
        <g key={i}>
          <path d={arcPath(cx, cy, r * 0.42, r, m - 58, m + 58)} fill={SET_COLOR[i]} opacity={0.3 + 0.7 * (lit[i] ?? 1)} />
        </g>
      ))}
      {/* ticks round the rim */}
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i * 10 * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={cx + (r + 3) * Math.cos(a)}
            y1={cy + (r + 3) * Math.sin(a)}
            x2={cx + (r + (i % 3 === 0 ? 12 : 8)) * Math.cos(a)}
            y2={cy + (r + (i % 3 === 0 ? 12 : 8)) * Math.sin(a)}
            stroke="#8b7d6e"
            strokeWidth={2}
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r * 0.4} fill="#211b16" stroke="#5a4d41" strokeWidth={2} />
      <path
        d={`M${cx + Math.cos(rad) * r * 0.95},${cy + Math.sin(rad) * r * 0.95} L${cx + Math.cos(rad + 1.75) * r * 0.12},${cy + Math.sin(rad + 1.75) * r * 0.12} L${cx + Math.cos(rad - 1.75) * r * 0.12},${cy + Math.sin(rad - 1.75) * r * 0.12} Z`}
        fill={pointerColor}
        stroke="#0b0907"
        strokeWidth={2}
      />
      <circle cx={cx} cy={cy} r={r * 0.1} fill="#e9e1d4" stroke="#0b0907" strokeWidth={2} />
      {letters > 0 &&
        DIAL_MID.map((m, i) => (
          <Label
            key={i}
            x={cx + r * 0.74 * Math.cos(((m + 30) * Math.PI) / 180)}
            y={cy + r * 0.74 * Math.sin(((m + 30) * Math.PI) / 180) + r * 0.1}
            size={Math.max(28, r * 0.26)}
            weight={800}
            opacity={letters}
          >
            {SET_NAME[i]}
          </Label>
        ))}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A loose tenon: a flat tongue with rounded ends.
// ---------------------------------------------------------------------------------------------------------------
export function Tenon({ x, y, w, h, angle = 0, opacity = 1, color = END }: { x: number; y: number; w: number; h: number; angle?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${angle})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={color} stroke={RIM} strokeWidth={2.5} />
      {[-0.25, 0, 0.25].map((f, i) => (
        <line key={i} x1={-w / 2 + h * 0.4} y1={f * h} x2={w / 2 - h * 0.4} y2={f * h} stroke={GRAIN} strokeWidth={1.5} opacity={0.7} />
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A solid block drawn from three faces of a box, for the table in chapter 4. A box is [x, y, z] min and size, in
// inches: x across the front, y up, z away from us.
// ---------------------------------------------------------------------------------------------------------------
export interface Box {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}
export type Project = (x: number, y: number, z: number) => Pt;
export function oblique(ox: number, oy: number, s: number, ang = 32, depth = 0.55): Project {
  const c = Math.cos((ang * Math.PI) / 180) * depth;
  const sn = Math.sin((ang * Math.PI) / 180) * depth;
  return (x, y, z) => [ox + (x + z * c) * s, oy - (y + z * sn) * s];
}
const poly = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('') + 'Z';
export function BoxShape({ id, b, P, opacity = 1, tint, tintO = 0, stroke = RIM }: { id: string; b: Box; P: Project; opacity?: number; tint?: string; tintO?: number; stroke?: string }) {
  if (opacity <= 0.01) return null;
  const { x, y, z, w, h, d } = b;
  const front = poly([P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z)]);
  const top = poly([P(x, y + h, z), P(x + w, y + h, z), P(x + w, y + h, z + d), P(x, y + h, z + d)]);
  const side = poly([P(x + w, y, z), P(x + w, y, z + d), P(x + w, y + h, z + d), P(x + w, y + h, z)]);
  return (
    <g opacity={opacity}>
      <path d={side} fill={`url(#${id}-side)`} stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />
      <path d={top} fill={`url(#${id}-face)`} stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />
      <path d={front} fill={`url(#${id}-front)`} stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />
      {tint && tintO > 0 && (
        <g opacity={tintO}>
          <path d={side} fill={tint} />
          <path d={top} fill={tint} />
          <path d={front} fill={tint} />
        </g>
      )}
    </g>
  );
}
/** Sort boxes back to front for this oblique view (far, low, left first). */
export function depthKey(b: Box): number {
  return -(b.z + b.d / 2) * 3 + (b.y + b.h / 2) * 0.2 + (b.x + b.w / 2) * 0.5;
}

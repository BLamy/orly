// Agents: the recurring cast. The white claim bubble with its orange rim, paper cards with a folded corner (green
// evidence, violet thought, orange action), the ruled notebook page, the red dead node, the steel-blue context window,
// the chain link, the critic's gate and the balance beam — plus the small timing helpers every chapter uses.
import type { ReactNode } from 'react';
import { colors, ease, mulberry32 } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const CLAIM = '#e07b1a';
export const CLAIM_LIT = '#ff9b3d';
export const EVID = '#3fb67a';
export const EVID_LIT = '#5edb98';
export const THOUGHT = '#8b7bd8';
export const THOUGHT_LIT = '#ab9ff5';
export const FAIL = '#e5484d';
export const FAIL_LIT = '#ff6f73';
export const WIN = '#4da3ff';
export const WIN_LIT = '#86c1ff';
export const PAPER = '#f4ecdb';
export const PAPER_DEEP = '#ddcdb0';
export const INK = '#2a2318';
export const INK_SOFT = '#6e624f';
export const SOFT = '#c8d2e0';
export const DIM = '#93a1b8';
export const GREY = '#5f6b80';
/** text colours that read on the paper */
export const CLAIM_INK = '#b35a07';
export const EVID_INK = '#1f7a4a';
export const THOUGHT_INK = '#5a4bb0';
export const FAIL_INK = '#b8252b';

export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const hand = colors.font.math;

// ── small maths ────────────────────────────────────────────────────────────
export type P = [number, number];
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  dur <= 0 ? (T >= at ? 1 : 0) : e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) => clamp01((p * (n + spread - 1) - i) / spread);
/** one soft pulse 0→1→0 starting at `at` */
export const blip = (T: number, at: number, dur = 0.9) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};
/** the value of the last step whose time has come */
export function stepAt<V>(T: number, steps: [number, V][], before: V): V {
  let v = before;
  for (const [t, s] of steps) if (T >= t) v = s;
  return v;
}
/** A number that moves to each new value when its time comes, eased over `dur`. */
export function track(T: number, keys: [number, number][], v0 = 0, dur = 0.8, e: (u: number) => number = ease.move) {
  let v = v0;
  for (const [at, to] of keys) {
    if (T <= at) break;
    v = v + (to - v) * e(clamp01((T - at) / dur));
  }
  return v;
}

function hex(c: string): [number, number, number] {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function mix(a: string, b: string, u: number): string {
  const A = hex(a);
  const B = hex(b);
  const k = clamp01(u);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
export function rgba(c: string, a: number): string {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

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
  italic?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      fontWeight={weight}
      textAnchor={anchor}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
      opacity={opacity}
    >
      {children}
    </text>
  );
}

/** Text that types itself out: the first `u` share of its characters. */
export const typed = (s: string, u: number) => s.slice(0, Math.round(clamp01(u) * s.length));

// ── shared gradients ───────────────────────────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fbf5e9" />
        <stop offset="1" stopColor="#eadfc8" />
      </linearGradient>
      <linearGradient id={`${uid}-bubble`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#f1ebe2" />
      </linearGradient>
      <linearGradient id={`${uid}-steel`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1a2a44" />
        <stop offset="0.45" stopColor="#24385a" />
        <stop offset="1" stopColor="#152238" />
      </linearGradient>
      <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c9d3e2" />
        <stop offset="0.5" stopColor="#8d9bb2" />
        <stop offset="1" stopColor="#5d6a80" />
      </linearGradient>
      <radialGradient id={`${uid}-vignette`} cx="0.5" cy="0.45" r="0.75">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.035" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
      </radialGradient>
    </defs>
  );
}

/** Soft light behind a thing: layered translucent circles. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} pointerEvents="none">
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.06} />
      <circle cx={x} cy={y} r={r * 0.7} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.42} fill={color} opacity={0.12} />
    </g>
  );
}

/** Slow drifting motes over the whole stage: the life underneath every chapter. */
const DUST = (() => {
  const r = mulberry32(77);
  return Array.from({ length: 34 }, () => ({ x: r() * 1280, y: r() * 600, vx: (r() - 0.5) * 6, vy: -2 - r() * 5, s: 0.8 + r() * 1.6, p: r() * 6 }));
})();
export function Dust({ T, opacity = 1 }: { T: number; opacity?: number }) {
  return (
    <g opacity={opacity} pointerEvents="none">
      {DUST.map((d, i) => {
        const x = (((d.x + d.vx * T) % 1280) + 1280) % 1280;
        const y = (((d.y + d.vy * T) % 620) + 620) % 620;
        return <circle key={i} cx={x} cy={y} r={d.s} fill="#b8c6dc" opacity={0.12 + 0.1 * Math.sin(T * 0.6 + d.p)} />;
      })}
    </g>
  );
}

// ── paper ──────────────────────────────────────────────────────────────────
/** A paper card with a folded top-right corner and a coloured edge on the left. (x, y) is its top-left corner. */
export function Card({
  x,
  y,
  w,
  h,
  edge,
  uid,
  opacity = 1,
  glow = 0,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  edge: string;
  uid: string;
  opacity?: number;
  glow?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const r = 7;
  const f = Math.min(16, h * 0.32);
  const body = `M ${x + r} ${y} H ${x + w - f} L ${x + w} ${y + f} V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
  const stripe = `M ${x + r} ${y} H ${x + 10} V ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={12} fill="none" stroke={edge} strokeWidth={5} opacity={glow * 0.8} />
      )}
      {glow > 0.01 && (
        <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={18} fill={edge} opacity={glow * 0.14} />
      )}
      <path d={body} transform="translate(3 6)" fill="#000" opacity={0.35} />
      <path d={body} fill={`url(#${uid}-paper)`} />
      <path d={stripe} fill={edge} />
      <path d={`M ${x + w - f} ${y} V ${y + f} H ${x + w} Z`} fill={PAPER_DEEP} />
      <path d={`M ${x + 12} ${y + 1.5} H ${x + w - f - 1}`} stroke="#fff" strokeWidth={1.5} opacity={0.7} />
      {children}
    </g>
  );
}

/** The claim bubble: white, orange rim, a tail. Centred on (cx, cy). */
export function Bubble({
  cx,
  cy,
  w,
  h,
  uid,
  children,
  opacity = 1,
  tail = 'down',
  dashed = false,
  glow = 0,
  rim = CLAIM,
}: {
  cx: number;
  cy: number;
  w: number;
  h: number;
  uid: string;
  children?: ReactNode;
  opacity?: number;
  tail?: 'down' | 'up' | 'left' | 'right' | 'none';
  dashed?: boolean;
  glow?: number;
  rim?: string;
}) {
  if (opacity <= 0.01) return null;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const r = Math.min(h / 2, 22);
  let t = '';
  if (tail === 'down') t = `M ${x + w * 0.22} ${y + h - 1} L ${x + w * 0.16} ${y + h + 20} L ${x + w * 0.34} ${y + h - 1} Z`;
  if (tail === 'up') t = `M ${x + w * 0.22} ${y + 1} L ${x + w * 0.16} ${y - 20} L ${x + w * 0.34} ${y + 1} Z`;
  if (tail === 'left') t = `M ${x + 1} ${cy - 10} L ${x - 20} ${cy + 8} L ${x + 1} ${cy + 10} Z`;
  if (tail === 'right') t = `M ${x + w - 1} ${cy - 10} L ${x + w + 20} ${cy + 8} L ${x + w - 1} ${cy + 10} Z`;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={r + 10} fill={rim} opacity={glow * 0.22} />}
      <rect x={x + 3} y={y + 6} width={w} height={h} rx={r} fill="#000" opacity={0.3} />
      {t && <path d={t} fill={`url(#${uid}-bubble)`} stroke={rim} strokeWidth={3} strokeLinejoin="round" strokeDasharray={dashed ? '8 6' : undefined} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-bubble)`} stroke={rim} strokeWidth={3.5} strokeDasharray={dashed ? '10 7' : undefined} />
      {t && (
        <path
          d={t}
          transform={tail === 'down' ? 'translate(0 -4)' : tail === 'up' ? 'translate(0 4)' : tail === 'left' ? 'translate(4 0)' : 'translate(-4 0)'}
          fill="#f6f1e9"
          stroke="none"
        />
      )}
      {children}
    </g>
  );
}

/** A ruled notebook page, top-left at (x, y). */
export function Page({ x, y, w, h, uid, opacity = 1, rules = true }: { x: number; y: number; w: number; h: number; uid: string; opacity?: number; rules?: boolean }) {
  if (opacity <= 0.01) return null;
  const lines: number[] = [];
  for (let ly = y + 74; ly < y + h - 16; ly += 34) lines.push(ly);
  return (
    <g opacity={opacity}>
      <rect x={x + 6} y={y + 12} width={w} height={h} rx={10} fill="#000" opacity={0.4} />
      <rect x={x} y={y} width={w} height={h} rx={10} fill={`url(#${uid}-paper)`} />
      {rules &&
        lines.map((ly) => <line key={ly} x1={x + 14} x2={x + w - 14} y1={ly} y2={ly} stroke="#8fb3d9" strokeWidth={1.2} opacity={0.45} />)}
      {rules && <line x1={x + 34} x2={x + 34} y1={y + 10} y2={y + h - 10} stroke="#e58a8a" strokeWidth={1.5} opacity={0.6} />}
      <rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke="#fff" strokeWidth={1.5} opacity={0.5} />
    </g>
  );
}

// ── icons, centred on (x, y) ───────────────────────────────────────────────
export function Wrench({ x, y, s = 1, color = CLAIM, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-45)`} opacity={opacity}>
      <rect x={-3.2} y={-2} width={6.4} height={16} rx={3} fill={color} />
      <path d="M -8 -8 A 8 8 0 1 0 8 -8 L 3.5 -8 L 3.5 -2.5 L -3.5 -2.5 L -3.5 -8 Z" fill={color} />
    </g>
  );
}
export function Magnifier({ x, y, s = 1, color = INK, opacity = 1, width = 3 }: { x: number; y: number; s?: number; color?: string; opacity?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round">
      <circle cx={-2} cy={-2} r={8} />
      <line x1={4} y1={4} x2={11} y2={11} strokeWidth={width * 1.4} />
    </g>
  );
}
export function Eye({ x, y, s = 1, color = EVID, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M -13 0 Q 0 -11 13 0 Q 0 11 -13 0 Z" fill="none" stroke={color} strokeWidth={2.6} strokeLinejoin="round" />
      <circle r={4.2} fill={color} />
    </g>
  );
}
export function Check({ x, y, s = 1, color = EVID, opacity = 1, width = 4 }: { x: number; y: number; s?: number; color?: string; opacity?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <path
      d={`M ${x - 9 * s} ${y} L ${x - 3 * s} ${y + 7 * s} L ${x + 10 * s} ${y - 8 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}
export function XMark({ x, y, s = 1, color = FAIL, opacity = 1, width = 4 }: { x: number; y: number; s?: number; color?: string; opacity?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  const d = 8 * s;
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round" opacity={opacity}>
      <line x1={x - d} y1={y - d} x2={x + d} y2={y + d} />
      <line x1={x + d} y1={y - d} x2={x - d} y2={y + d} />
    </g>
  );
}
export function Lock({ x, y, s = 1, color = WIN_LIT, opacity = 1, open = 0 }: { x: number; y: number; s?: number; color?: string; opacity?: number; open?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d={`M -7 -2 V -9 A 7 7 0 0 1 7 -9 V ${-2 - open * 7}`} fill="none" stroke={color} strokeWidth={3.2} />
      <rect x={-11} y={-3} width={22} height={17} rx={3} fill={color} />
      <circle cx={0} cy={5} r={2.6} fill="#0b1222" />
    </g>
  );
}
export function Play({ x, y, s = 1, color = EVID, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <circle r={16} fill={color} opacity={0.2} />
      <path d="M -5 -8 L 9 0 L -5 8 Z" fill={color} />
    </g>
  );
}
export function Calculator({ x, y, s = 1, color = CLAIM_INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <rect x={-10} y={-13} width={20} height={26} rx={3} fill="none" stroke={color} strokeWidth={2.4} />
      <rect x={-6} y={-9} width={12} height={5} fill={color} />
      {[-4, 1, 6].map((yy) => [-5, 0, 5].map((xx) => <circle key={`${xx},${yy}`} cx={xx} cy={yy + 2} r={1.5} fill={color} />))}
    </g>
  );
}
/** A small Mars rover, side view, facing right. */
export function Rover({ x, y, s = 1, color = '#d9c7a6', opacity = 1, flip = false }: { x: number; y: number; s?: number; color?: string; opacity?: number; flip?: boolean }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={opacity}>
      <line x1={-14} y1={-8} x2={-14} y2={-26} stroke={color} strokeWidth={2.5} />
      <rect x={-19} y={-31} width={11} height={6} rx={1.5} fill={color} />
      <rect x={-22} y={-10} width={40} height={11} rx={3} fill={color} />
      <rect x={-26} y={-14} width={20} height={4} rx={1} fill={color} opacity={0.7} />
      <path d="M -20 2 L -10 8 L 2 2 L 14 8" stroke={color} strokeWidth={2} fill="none" />
      {[-20, -4, 13].map((wx) => (
        <circle key={wx} cx={wx} cy={10} r={5} fill="#0b1222" stroke={color} strokeWidth={2.2} />
      ))}
    </g>
  );
}

// ── trees and failure ──────────────────────────────────────────────────────
/** A node with a red X, its outline greyed: what a failed check leaves behind. */
export function DeadNode({ x, y, r = 16, opacity = 1, grey = 1 }: { x: number; y: number; r?: number; opacity?: number; grey?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={mix('#3a1a20', '#1c2230', grey)} stroke={mix(FAIL, GREY, grey * 0.7)} strokeWidth={2.5} />
      <XMark x={x} y={y} s={r / 16} color={FAIL_LIT} width={3.5} />
    </g>
  );
}

// ── the context window ─────────────────────────────────────────────────────
export interface Slab {
  /** height in stage units */
  h: number;
  color: string;
  opacity?: number;
}
/** The tall rounded steel-blue bar, filling from the bottom with slabs. (x, y) is its top-left. */
export function WindowBar({
  x,
  y,
  w,
  h,
  uid,
  slabs,
  rim = WIN,
  glow = 0,
  opacity = 1,
  clipId,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  uid: string;
  slabs: Slab[];
  rim?: string;
  glow?: number;
  opacity?: number;
  clipId: string;
}) {
  if (opacity <= 0.01 || h < 16) return null;
  const r = Math.min(22, w / 2, h / 2);
  let yy = y + h - 6;
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={clipId}>
          <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} rx={Math.max(2, r - 6)} />
        </clipPath>
      </defs>
      {glow > 0.01 && <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} rx={r + 14} fill={rim} opacity={glow * 0.16} />}
      <rect x={x + 5} y={y + 10} width={w} height={h} rx={r} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-steel)`} stroke={rim} strokeWidth={3} />
      <g clipPath={`url(#${clipId})`}>
        {slabs.map((sl, i) => {
          const top = yy - sl.h;
          yy = top;
          return (
            <g key={i} opacity={sl.opacity ?? 1}>
              <rect x={x + 6} y={top} width={w - 12} height={Math.max(0, sl.h)} fill={sl.color} />
              {sl.h > 3 && <rect x={x + 6} y={top} width={w - 12} height={Math.min(2, sl.h)} fill="#fff" opacity={0.25} />}
            </g>
          );
        })}
      </g>
      <rect x={x + 7} y={y + 8} width={Math.max(2, w * 0.08)} height={h - 16} rx={2} fill="#fff" opacity={0.08} />
    </g>
  );
}

// ── the chain ──────────────────────────────────────────────────────────────
/** One chain link, a stadium ring centred on (x, y), lying horizontally. */
export function Link({
  x,
  y,
  w = 56,
  h = 30,
  color = '#9fb0c8',
  opacity = 1,
  width = 7,
  fill = 'none',
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  color?: string;
  opacity?: number;
  width?: number;
  fill?: string;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2 + 1.5} y={y - h / 2 + 3} width={w} height={h} rx={h / 2} fill="none" stroke="#000" strokeWidth={width} opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={color} strokeWidth={width} />
      <rect x={x - w / 2 + 3} y={y - h / 2 - 1.5} width={w - 6} height={h / 2} rx={h / 4} fill="none" stroke="#fff" strokeWidth={1.4} opacity={0.35} />
    </g>
  );
}

// ── the gate ───────────────────────────────────────────────────────────────
/** The critic's gate: two posts and a lintel, centred on x, from `top` to `bottom`. */
export function Gate({
  x,
  top,
  bottom,
  width = 120,
  uid,
  color = '#9fb0c8',
  glow = 0,
  glowColor = EVID,
  opacity = 1,
}: {
  x: number;
  top: number;
  bottom: number;
  width?: number;
  uid: string;
  color?: string;
  glow?: number;
  glowColor?: string;
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const pw = 22;
  const lx = x - width / 2;
  const rx = x + width / 2 - pw;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={lx - 16} y={top - 16} width={width + 32} height={bottom - top + 32} rx={20} fill={glowColor} opacity={glow * 0.18} />}
      <rect x={lx} y={top + 22} width={pw} height={bottom - top - 22} rx={5} fill={`url(#${uid}-metal)`} />
      <rect x={rx} y={top + 22} width={pw} height={bottom - top - 22} rx={5} fill={`url(#${uid}-metal)`} />
      <rect x={lx - 10} y={top} width={width + 20} height={26} rx={6} fill={`url(#${uid}-metal)`} stroke={glow > 0.01 ? glowColor : color} strokeWidth={2} />
      <rect x={lx - 10} y={bottom - 4} width={pw + 20} height={10} rx={3} fill={color} opacity={0.5} />
      <rect x={rx - 10} y={bottom - 4} width={pw + 20} height={10} rx={3} fill={color} opacity={0.5} />
    </g>
  );
}

// ── the balance ────────────────────────────────────────────────────────────
/** Where the two pans hang from, for a beam pivoting at (x, y), half-length L, tilted `deg` (right end down). */
export function beamEnds(x: number, y: number, L: number, deg: number): [P, P] {
  const a = (deg * Math.PI) / 180;
  return [
    [x - L * Math.cos(a), y - L * Math.sin(a)],
    [x + L * Math.cos(a), y + L * Math.sin(a)],
  ];
}
export function Beam({ x, y, L, deg, uid, opacity = 1, post = 0 }: { x: number; y: number; L: number; deg: number; uid: string; opacity?: number; post?: number }) {
  if (opacity <= 0.01) return null;
  const [a, b] = beamEnds(x, y, L, deg);
  return (
    <g opacity={opacity}>
      {post > 0 && <rect x={x - 6} y={y} width={12} height={post} rx={4} fill={`url(#${uid}-metal)`} />}
      <line x1={a[0]} y1={a[1] + 4} x2={b[0]} y2={b[1] + 4} stroke="#000" strokeWidth={9} strokeLinecap="round" opacity={0.3} />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#b9c5d8" strokeWidth={8} strokeLinecap="round" />
      <path d={`M ${x - 16} ${y + 18} L ${x} ${y - 4} L ${x + 16} ${y + 18} Z`} fill={`url(#${uid}-metal)`} />
      <circle cx={x} cy={y} r={7} fill="#e6edf6" />
      <circle cx={a[0]} cy={a[1]} r={5} fill="#e6edf6" />
      <circle cx={b[0]} cy={b[1]} r={5} fill="#e6edf6" />
    </g>
  );
}

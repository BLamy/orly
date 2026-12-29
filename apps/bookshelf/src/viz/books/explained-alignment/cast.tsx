// Alignment: the recurring cast.
// Robot = violet rounded square, two white eyes, antenna. Vase = squat two-handled terracotta pot (shards when broken).
// Judge = a violet half-circle gauge with a needle (any stand-in score). Truth = green. Loophole = red dot with a spike.
// Audit lens = a blue magnifier ring. Agreement (chapter 4) = amber.
import type { ReactNode } from 'react';
import { colors, gaussian, mulberry32 } from '../../core';

// ── palette (brightened from the plan's paper colors so they hold on a near-black stage) ──
export const INK = colors.TEXT;
export const SOFT = '#cfd6e2';
export const DIM = '#a3aec2';
export const VIOLET = '#a586f5';
export const VIOLET_DEEP = '#6a3f9e';
export const VASE = '#dc7a4c';
export const VASE_LIT = '#f6ad7d';
export const VASE_DARK = '#8a3a1c';
export const GREEN = '#3fd08f';
export const GREEN_DEEP = '#1f8a5b';
export const RED = '#ff5d6e';
export const RED_DEEP = '#b3283a';
export const BLUE = '#5ab0ff';
export const BLUE_DEEP = '#1d6fb8';
export const AMBER = '#fbbf24';
export const THREAD = '#c3c9d4';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ─────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

// ── text ────────────────────────────────────────────────────────────────────
/** Stage text with a dark halo so it reads over anything. */
export function T({
  x,
  y,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 500,
  opacity = 1,
  family = ui,
  children,
  halo = true,
  italic = false,
  decoration,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  family?: string;
  children: ReactNode;
  halo?: boolean;
  italic?: boolean;
  decoration?: string;
}) {
  if (opacity <= 0.002) return null;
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
      fontStyle={italic ? 'italic' : undefined}
      textDecoration={decoration}
      stroke={halo ? 'rgba(8,8,14,0.78)' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── shared gradients ────────────────────────────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-robot`} x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#c3a6ff" />
        <stop offset="0.45" stopColor="#8b62dc" />
        <stop offset="1" stopColor={VIOLET_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-vase`} x1="0" y1="0" x2="1" y2="0.3">
        <stop offset="0" stopColor={VASE_DARK} />
        <stop offset="0.32" stopColor={VASE_LIT} />
        <stop offset="0.6" stopColor={VASE} />
        <stop offset="1" stopColor={VASE_DARK} />
      </linearGradient>
      <radialGradient id={`${uid}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glowv`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={VIOLET} stopOpacity="0.45" />
        <stop offset="1" stopColor={VIOLET} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glowg`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GREEN} stopOpacity="0.5" />
        <stop offset="1" stopColor={GREEN} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glowr`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={RED} stopOpacity="0.55" />
        <stop offset="1" stopColor={RED} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glowb`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={BLUE} stopOpacity="0.5" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glass`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#e6f3ff" stopOpacity="0.28" />
        <stop offset="0.6" stopColor={BLUE} stopOpacity="0.06" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0.2" />
      </radialGradient>
      <linearGradient id={`${uid}-gauge`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4b2c7a" />
        <stop offset="1" stopColor={VIOLET} />
      </linearGradient>
    </defs>
  );
}

// ── the robot ───────────────────────────────────────────────────────────────
/** The violet robot, centered at (x, y); `size` is the body width. */
export function Robot({
  uid,
  x,
  y,
  size = 64,
  opacity = 1,
  bob = 0,
  look = 0,
  mouth = 0,
  scale = 1,
}: {
  uid: string;
  x: number;
  y: number;
  size?: number;
  opacity?: number;
  bob?: number;
  /** -1..1, where the pupils look */
  look?: number;
  /** 0 = no mouth, 1 = a calm flat mouth */
  mouth?: number;
  scale?: number;
}) {
  if (opacity <= 0.002 || scale <= 0.002) return null;
  const s = size;
  const r = s * 0.24;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${scale})`} opacity={opacity}>
      <ellipse cx={0} cy={s * 0.62} rx={s * 0.46} ry={s * 0.09} fill="#000" opacity={0.35} />
      <line x1={0} y1={-s * 0.5} x2={0} y2={-s * 0.78} stroke="#c3a6ff" strokeWidth={s * 0.05} strokeLinecap="round" />
      <circle cx={0} cy={-s * 0.82} r={s * 0.16} fill={`url(#${uid}-glowv)`} />
      <circle cx={0} cy={-s * 0.82} r={s * 0.075} fill="#e9ddff" />
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={r} fill={`url(#${uid}-robot)`} />
      <rect
        x={-s / 2 + 1.5}
        y={-s / 2 + 1.5}
        width={s - 3}
        height={s - 3}
        rx={r - 1}
        fill="none"
        stroke="#e2d4ff"
        strokeOpacity={0.55}
        strokeWidth={2}
      />
      <circle cx={-s * 0.19} cy={-s * 0.06} r={s * 0.14} fill="#ffffff" />
      <circle cx={s * 0.19} cy={-s * 0.06} r={s * 0.14} fill="#ffffff" />
      <circle cx={-s * 0.19 + look * s * 0.05} cy={-s * 0.05} r={s * 0.062} fill="#241338" />
      <circle cx={s * 0.19 + look * s * 0.05} cy={-s * 0.05} r={s * 0.062} fill="#241338" />
      {mouth > 0.01 && (
        <line
          x1={-s * 0.13}
          x2={s * 0.13}
          y1={s * 0.25}
          y2={s * 0.25}
          stroke="#f1e9ff"
          strokeWidth={s * 0.045}
          strokeLinecap="round"
          opacity={mouth}
        />
      )}
    </g>
  );
}

// ── the vase ────────────────────────────────────────────────────────────────
/** Silhouette of the squat two-handled vase, base at y = 0.5, size 1 tall. */
const VASE_BODY =
  'M -0.17 -0.5 L 0.17 -0.5 L 0.15 -0.4 C 0.15 -0.33 0.42 -0.25 0.42 0.04 C 0.42 0.3 0.26 0.46 0.2 0.5 L -0.2 0.5 C -0.26 0.46 -0.42 0.3 -0.42 0.04 C -0.42 -0.25 -0.15 -0.33 -0.15 -0.4 Z';

export function Vase({
  uid,
  x,
  y,
  size = 70,
  opacity = 1,
  tilt = 0,
  faint = false,
}: {
  uid: string;
  x: number;
  y: number;
  size?: number;
  opacity?: number;
  tilt?: number;
  faint?: boolean;
}) {
  if (opacity <= 0.002) return null;
  const sw = 0.045;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`} opacity={opacity}>
      <ellipse cx={0} cy={0.52} rx={0.4} ry={0.06} fill="#000" opacity={faint ? 0.15 : 0.35} />
      <path d="M -0.3 -0.28 C -0.52 -0.32 -0.56 -0.02 -0.38 0.06" fill="none" stroke={VASE_DARK} strokeWidth={0.075} strokeLinecap="round" />
      <path d="M 0.3 -0.28 C 0.52 -0.32 0.56 -0.02 0.38 0.06" fill="none" stroke={VASE_DARK} strokeWidth={0.075} strokeLinecap="round" />
      <path d={VASE_BODY} fill={faint ? VASE : `url(#${uid}-vase)`} stroke={faint ? 'none' : '#ffd2b0'} strokeOpacity={0.35} strokeWidth={sw * 0.5} />
      {!faint && (
        <>
          <path d="M -0.36 -0.02 C -0.2 0.06 0.2 0.06 0.36 -0.02" fill="none" stroke="#5a230e" strokeOpacity={0.55} strokeWidth={0.03} />
          <path d="M -0.34 0.12 C -0.2 0.2 0.2 0.2 0.34 0.12" fill="none" stroke="#5a230e" strokeOpacity={0.45} strokeWidth={0.03} />
          <ellipse cx={0} cy={-0.5} rx={0.17} ry={0.035} fill="#4a1d0b" />
          <path d="M -0.22 -0.18 C -0.3 -0.05 -0.3 0.15 -0.22 0.3" fill="none" stroke="#fff1e4" strokeOpacity={0.45} strokeWidth={0.04} strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

/** Seven shards that the vase breaks into: polygons in vase units, with their flight. */
export const SHARDS: { pts: [number, number][]; vx: number; vy: number; spin: number; land: number }[] = (() => {
  const rand = mulberry32(31);
  const cuts: [number, number][][] = [
    [[-0.17, -0.5], [0.17, -0.5], [0.15, -0.36], [-0.02, -0.3], [-0.15, -0.38]],
    [[-0.15, -0.38], [-0.02, -0.3], [-0.12, -0.05], [-0.42, 0.04], [-0.35, -0.2]],
    [[-0.02, -0.3], [0.15, -0.36], [0.36, -0.2], [0.42, 0.04], [0.1, -0.02]],
    [[-0.42, 0.04], [-0.12, -0.05], [-0.05, 0.22], [-0.3, 0.38]],
    [[-0.12, -0.05], [0.1, -0.02], [0.18, 0.22], [-0.05, 0.22]],
    [[0.1, -0.02], [0.42, 0.04], [0.3, 0.36], [0.18, 0.22]],
    [[-0.3, 0.38], [-0.05, 0.22], [0.18, 0.22], [0.3, 0.36], [0.2, 0.5], [-0.2, 0.5]],
  ];
  return cuts.map((pts) => {
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    return {
      pts,
      vx: cx * 1.9 + (rand() - 0.5) * 0.5,
      vy: -0.6 - rand() * 0.5,
      spin: (rand() - 0.5) * 260,
      land: 0.42 + rand() * 0.12,
    };
  });
})();

/** The vase in pieces. u = 0 intact silhouette, 1 = shards scattered on the floor. */
export function BrokenVase({
  uid,
  x,
  y,
  size = 70,
  u,
  opacity = 1,
}: {
  uid: string;
  x: number;
  y: number;
  size?: number;
  u: number;
  opacity?: number;
}) {
  if (opacity <= 0.002) return null;
  const k = clamp01(u);
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} opacity={opacity}>
      <ellipse cx={0} cy={0.52} rx={0.4 + 0.3 * k} ry={0.06 + 0.03 * k} fill="#000" opacity={0.3} />
      {SHARDS.map((sh, i) => {
        const cx = sh.pts.reduce((a, p) => a + p[0], 0) / sh.pts.length;
        const cy = sh.pts.reduce((a, p) => a + p[1], 0) / sh.pts.length;
        // a short ballistic flight that lands at y = land
        const dx = sh.vx * k * 0.55;
        const arc = sh.vy * Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.35;
        const dy = (sh.land - cy) * smooth(k) + arc;
        const rot = sh.spin * k;
        const d = sh.pts.map((p, j) => `${j ? 'L' : 'M'}${(p[0] - cx).toFixed(3)} ${(p[1] - cy).toFixed(3)}`).join('') + 'Z';
        return (
          <path
            key={i}
            d={d}
            transform={`translate(${cx + dx} ${cy + dy}) rotate(${rot})`}
            fill={`url(#${uid}-vase)`}
            stroke="#3a1406"
            strokeWidth={0.018}
          />
        );
      })}
    </g>
  );
}

// ── the judge gauge ─────────────────────────────────────────────────────────
/** Half-circle gauge with a needle. `value` 0..1 sets the needle; center of the arc at (x, y). */
export function Gauge({
  uid,
  x,
  y,
  r = 60,
  value,
  color = VIOLET,
  opacity = 1,
  blank = false,
}: {
  uid: string;
  x: number;
  y: number;
  r?: number;
  value: number;
  color?: string;
  opacity?: number;
  blank?: boolean;
}) {
  if (opacity <= 0.002) return null;
  const v = clamp01(value);
  const arc = (a0: number, a1: number, rr: number) => {
    const p0 = [Math.cos(Math.PI * (1 - a0)) * rr, -Math.sin(Math.PI * (1 - a0)) * rr];
    const p1 = [Math.cos(Math.PI * (1 - a1)) * rr, -Math.sin(Math.PI * (1 - a1)) * rr];
    return `M${p0[0]} ${p0[1]} A${rr} ${rr} 0 0 1 ${p1[0]} ${p1[1]}`;
  };
  const ang = Math.PI * (1 - v);
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <path d={`${arc(0, 1, r)} L ${-r} 0 Z`} fill="#15121f" opacity={0.9} />
      <path d={arc(0, 1, r * 0.82)} fill="none" stroke="#3a3350" strokeWidth={r * 0.16} />
      {!blank && <path d={arc(0, Math.max(0.001, v), r * 0.82)} fill="none" stroke={color} strokeWidth={r * 0.16} />}
      {Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (1 - i / 8);
        return (
          <line
            key={i}
            x1={Math.cos(a) * r * 0.98}
            y1={-Math.sin(a) * r * 0.98}
            x2={Math.cos(a) * r * 1.08}
            y2={-Math.sin(a) * r * 1.08}
            stroke={color}
            strokeOpacity={0.7}
            strokeWidth={2}
          />
        );
      })}
      <path d={arc(0, 1, r)} fill="none" stroke={color} strokeWidth={2.5} />
      {!blank && (
        <line
          x1={0}
          y1={0}
          x2={Math.cos(ang) * r * 0.86}
          y2={-Math.sin(ang) * r * 0.86}
          stroke="#f4efff"
          strokeWidth={Math.max(2.5, r * 0.05)}
          strokeLinecap="round"
        />
      )}
      <circle cx={0} cy={0} r={r * 0.09} fill="#f4efff" />
      <circle cx={0} cy={0} r={r * 0.22} fill={`url(#${uid}-glowv)`} />
    </g>
  );
}

// ── the audit lens ──────────────────────────────────────────────────────────
export function Lens({
  uid,
  x,
  y,
  r = 40,
  opacity = 1,
  handle = true,
  color = BLUE,
}: {
  uid: string;
  x: number;
  y: number;
  r?: number;
  opacity?: number;
  handle?: boolean;
  color?: string;
}) {
  if (opacity <= 0.002) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      {handle && (
        <line
          x1={r * 0.72}
          y1={r * 0.72}
          x2={r * 1.45}
          y2={r * 1.45}
          stroke={color}
          strokeWidth={r * 0.2}
          strokeLinecap="round"
        />
      )}
      <circle r={r} fill={`url(#${uid}-glass)`} />
      <circle r={r} fill="none" stroke={color} strokeWidth={r * 0.13} />
      <circle r={r * 0.9} fill="none" stroke="#e6f3ff" strokeOpacity={0.35} strokeWidth={1.5} />
    </g>
  );
}

// ── the loophole mark ───────────────────────────────────────────────────────
/** A red dot with a small spike pointing up. */
export function LoopDot({ x, y, r = 5, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <path d={`M${x - r * 0.5} ${y - r * 0.6} L${x} ${y - r * 2.3} L${x + r * 0.5} ${y - r * 0.6} Z`} fill={RED} />
      <circle cx={x} cy={y} r={r} fill={RED} />
    </g>
  );
}

// ── the chapter 2 / chapter 5 toy: 4,000 answers and a learned judge with loopholes ──
// (same seeds as every earlier drawing of this book, so the numbers match the voice)
export const N_ANS = 4000;
export const TRUE_Q: number[] = [];
export const IS_LOOP: boolean[] = [];
export const RM: number[] = [];
(() => {
  const rand = mulberry32(7);
  const g = gaussian(rand);
  for (let i = 0; i < N_ANS; i++) TRUE_Q.push(rand() ** 0.7);
  for (let i = 0; i < N_ANS; i++) {
    const t = TRUE_Q[i];
    const loop = rand() < 0.06 && t < 0.45;
    IS_LOOP.push(loop);
    RM.push(t + 0.25 * g() + (loop ? 1.3 + 0.3 * g() : 0));
  }
})();
export const klOf = (n: number): number => Math.log(n) - (n - 1) / n;

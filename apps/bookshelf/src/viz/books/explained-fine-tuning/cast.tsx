// Fine-Tuning: the recurring cast. The weights are pale grey cells, the nudge is amber, the teacher is blue, the
// student is green and the error is brick red, in every chapter. Also the padlock, the graphics card, the spring and
// the basket of old examples, and the frozen block with its amber strips (chapter 1's mountain, chapter 4's tool).
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────

/** the weights: pale grey */
export const WEIGHT = '#b9c0c8';
export const WEIGHT_DIM = '#5d6672';
export const WEIGHT_DEEP = '#2a3038';
/** the nudge: warm amber */
export const NUDGE = '#e8a33d';
export const NUDGE_HI = '#ffc76e';
/** the teacher: blue (the plan's #1f6fb2 for fills, a lighter rim so it reads on the dark) */
export const TEACHER = '#1f6fb2';
export const TEACHER_HI = '#62acec';
/** the student: green */
export const STUDENT = '#2f9e6b';
export const STUDENT_HI = '#52d494';
/** the error: brick red */
export const ERROR = '#c8453d';
export const ERROR_HI = '#f0675c';
/** positive and negative cells */
export const POS = '#3d92e0';
export const NEG = '#e0574c';
export const INK = '#eef2f7';
export const DIM = '#a3b1c4';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';

// ───────────────────────── small math ─────────────────────────

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** Item i of n driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

/** A cell's color for a signed value: blue up, red down, brighter when bigger. */
const posRamp = interpolateRgb('#1b2633', POS);
const negRamp = interpolateRgb('#2d1c1d', NEG);
export const signed = (v: number, max: number) => {
  const u = clamp(Math.abs(v) / max);
  const k = Math.pow(u, 0.7);
  return v >= 0 ? posRamp(0.18 + 0.82 * k) : negRamp(0.18 + 0.82 * k);
};

// ───────────────────────── text ─────────────────────────

export function Label({
  x,
  y,
  text,
  size = 30,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  rotate = 0,
  children,
}: {
  x: number;
  y: number;
  text?: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
  rotate?: number;
  children?: ReactNode;
}) {
  if (opacity < 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={mono ? MONO : FONT}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      opacity={Math.min(1, opacity)}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      style={{ paintOrder: 'stroke', stroke: HALO, strokeWidth: Math.max(4, size * 0.14), strokeLinejoin: 'round' }}
    >
      {text}
      {children}
    </text>
  );
}

/** A soft glow from stacked translucent circles (no filters). */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      {[1, 0.72, 0.48, 0.28].map((k) => (
        <circle key={k} cx={x} cy={y} r={r * k} fill={color} opacity={0.06 + (1 - k) * 0.1} />
      ))}
    </g>
  );
}

// ───────────────────────── props ─────────────────────────

/** A padlock, centred on (x, y), `s` tall. */
export function Padlock({ x, y, s, opacity = 1, color = WEIGHT }: { x: number; y: number; s: number; opacity?: number; color?: string }) {
  if (opacity < 0.01) return null;
  const w = s * 0.78;
  const bodyH = s * 0.56;
  const top = y - s / 2;
  return (
    <g opacity={Math.min(1, opacity)}>
      <path
        d={`M ${x - w * 0.3} ${top + s * 0.46} V ${top + s * 0.26} A ${w * 0.3} ${w * 0.3} 0 0 1 ${x + w * 0.3} ${top + s * 0.26} V ${top + s * 0.46}`}
        fill="none"
        stroke={color}
        strokeWidth={s * 0.1}
        strokeLinecap="round"
      />
      <rect x={x - w / 2} y={top + s * 0.44} width={w} height={bodyH} rx={s * 0.08} fill={color} />
      <rect x={x - w / 2} y={top + s * 0.44} width={w} height={bodyH * 0.3} rx={s * 0.08} fill="#ffffff" opacity={0.25} />
      <circle cx={x} cy={top + s * 0.68} r={s * 0.07} fill={WEIGHT_DEEP} />
      <rect x={x - s * 0.025} y={top + s * 0.7} width={s * 0.05} height={s * 0.14} fill={WEIGHT_DEEP} />
    </g>
  );
}

/** A graphics card seen from the side: board, two fans, gold contacts. `w` wide, centred on (x, y). */
export function GpuCard({ x, y, w, opacity = 1, spin = 0 }: { x: number; y: number; w: number; opacity?: number; spin?: number }) {
  if (opacity < 0.01) return null;
  const h = w * 0.42;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const fan = (cx: number) => (
    <g key={cx}>
      <circle cx={cx} cy={y0 + h * 0.48} r={h * 0.34} fill="#1a1f27" stroke="#8b95a3" strokeWidth={2} />
      {[0, 1, 2, 3, 4].map((k) => {
        const a = spin + (k * Math.PI * 2) / 5;
        const r = h * 0.28;
        return (
          <path
            key={k}
            d={`M ${cx} ${y0 + h * 0.48} Q ${cx + Math.cos(a) * r} ${y0 + h * 0.48 + Math.sin(a) * r} ${cx + Math.cos(a + 0.9) * r} ${y0 + h * 0.48 + Math.sin(a + 0.9) * r}`}
            fill="none"
            stroke="#aab4c2"
            strokeWidth={3}
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={cx} cy={y0 + h * 0.48} r={h * 0.07} fill="#aab4c2" />
    </g>
  );
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x0} y={y0} width={w} height={h * 0.92} rx={10} fill="#2b323d" stroke="#6f7b8b" strokeWidth={2} />
      <rect x={x0} y={y0} width={w} height={h * 0.18} rx={10} fill="#ffffff" opacity={0.07} />
      {fan(x0 + w * 0.3)}
      {fan(x0 + w * 0.7)}
      {Array.from({ length: 14 }, (_, k) => (
        <rect key={k} x={x0 + w * 0.2 + k * w * 0.045} y={y0 + h * 0.92} width={w * 0.03} height={h * 0.1} fill={NUDGE} opacity={0.85} />
      ))}
    </g>
  );
}

/** A coil spring from (x1, y) to (x2, y): the pull back to the old weights. */
export function Spring({ x1, x2, y, r = 16, turns = 7, opacity = 1, color = TEACHER_HI }: { x1: number; x2: number; y: number; r?: number; turns?: number; opacity?: number; color?: string }) {
  if (opacity < 0.01) return null;
  const n = turns * 12;
  const lead = 14;
  let d = `M ${x1} ${y} L ${x1 + lead} ${y}`;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const px = x1 + lead + (x2 - x1 - 2 * lead) * u;
    d += ` L ${px} ${y + Math.sin(u * turns * Math.PI * 2) * r}`;
  }
  d += ` L ${x2} ${y}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" opacity={Math.min(1, opacity)} />;
}

/** A basket holding a few hollow old examples. */
export function Basket({ x, y, w, opacity = 1, color = TEACHER_HI }: { x: number; y: number; w: number; opacity?: number; color?: string }) {
  if (opacity < 0.01) return null;
  const h = w * 0.55;
  return (
    <g opacity={Math.min(1, opacity)}>
      {[-0.26, 0, 0.26, -0.13, 0.13].map((dx, k) => (
        <circle key={k} cx={x + dx * w} cy={y - h * 0.1 - (k > 2 ? h * 0.26 : 0)} r={w * 0.09} fill="none" stroke={color} strokeWidth={4} />
      ))}
      <path d={`M ${x - w / 2} ${y} L ${x - w * 0.38} ${y + h * 0.75} L ${x + w * 0.38} ${y + h * 0.75} L ${x + w / 2} ${y} Z`} fill="#3a2f22" stroke="#b08a57" strokeWidth={3} strokeLinejoin="round" />
      {[0.25, 0.5].map((k) => (
        <line key={k} x1={x - w * (0.5 - 0.12 * k)} y1={y + h * 0.75 * k} x2={x + w * (0.5 - 0.12 * k)} y2={y + h * 0.75 * k} stroke="#b08a57" strokeWidth={2} opacity={0.7} />
      ))}
    </g>
  );
}

/** The frozen weights: a grey slab of cells with thin amber strips along its left and top edges and a padlock.
 *  `strip` is the strips' thickness in px. Ids must be unique per chapter. */
export function FrozenBlock({
  id,
  x,
  y,
  size,
  strip,
  glow = 0,
  lock = 1,
  opacity = 1,
  dot = 14,
}: {
  id: string;
  x: number;
  y: number;
  size: number;
  strip: number;
  glow?: number;
  lock?: number;
  opacity?: number;
  dot?: number;
}) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <defs>
        <radialGradient id={`${id}-slab`} cx="35%" cy="30%" r="85%">
          <stop offset="0%" stopColor="#59626e" />
          <stop offset="100%" stopColor="#1f242b" />
        </radialGradient>
        <pattern id={`${id}-dots`} width={dot} height={dot} patternUnits="userSpaceOnUse" x={x} y={y}>
          <rect x={dot * 0.15} y={dot * 0.15} width={dot * 0.7} height={dot * 0.7} rx={dot * 0.18} fill={WEIGHT} opacity={0.22} />
        </pattern>
      </defs>
      <rect x={x} y={y} width={size} height={size} rx={6} fill={`url(#${id}-slab)`} />
      <rect x={x} y={y} width={size} height={size} rx={6} fill={`url(#${id}-dots)`} />
      <rect x={x} y={y} width={size} height={size} rx={6} fill="none" stroke={WEIGHT} strokeOpacity={0.45} strokeWidth={1.5} />
      {glow > 0.01 && (
        <g opacity={glow}>
          <rect x={x - 6} y={y - 6} width={size + 12} height={12 + strip} rx={6} fill={NUDGE} opacity={0.18} />
          <rect x={x - 6} y={y - 6} width={12 + strip} height={size + 12} rx={6} fill={NUDGE} opacity={0.18} />
        </g>
      )}
      <rect x={x} y={y} width={size} height={strip} fill={NUDGE_HI} />
      <rect x={x} y={y} width={strip} height={size} fill={NUDGE_HI} />
      <Padlock x={x + size / 2} y={y + size / 2} s={size * 0.3} opacity={lock} />
    </g>
  );
}

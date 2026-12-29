// Model the Mind: the recurring cast.
// Teal is always the physical world, amber always a mind. Green marks a right prediction, rose a wrong one.
// The target (the person whose next action we predict) is a round-headed slate figure whose eyes show where
// they look. The mug is orange. The plan's darker teal and slate are lifted so they read on a near-black stage.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const WORLD = '#3cc6d9';
export const WORLD_LIT = '#8be6f2';
export const WORLD_DEEP = '#0f5870';
export const WORLD_FILL = '#0b3644';
export const MIND = '#f2b632';
export const MIND_LIT = '#ffd977';
export const MIND_DEEP = '#6e510c';
export const MIND_FILL = '#3a2c0a';
export const TARGET = '#9fb3c8';
export const TARGET_DEEP = '#3b4d61';
export const MUG = '#e8833a';
export const MUG_LIT = '#ffb27a';
export const RIGHT = '#34d399';
export const WRONG = '#fb7185';
export const GOLD = '#f5c84c';
export const SOFT = '#e8eef6';
export const DIM = '#a3b3c9';
export const GREY = '#64708a';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small arithmetic ───────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all derived from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** Rough width of a run of text. */
export function textWidth(text: string, size: number, weight = 600, family: string = ui): number {
  if (family === mono) return text.length * size * 0.6;
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,!|·:\''.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.66;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.53;
  }
  return w * size * (weight >= 700 ? 1.04 : 1);
}

export function Label({
  x,
  y,
  text,
  size = 28,
  color = SOFT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
}) {
  if (opacity <= 0.004) return null;
  return (
    <text x={x} y={y} fill={color} fillOpacity={opacity} fontSize={size} fontWeight={weight} fontFamily={family} textAnchor={anchor}>
      {text}
    </text>
  );
}

/** A soft glow made of stacked translucent circles (cheaper than a filter). */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      {[1, 0.72, 0.5, 0.32].map((f, i) => (
        <circle key={i} cx={x} cy={y} r={r * f} fill={color} fillOpacity={0.07 + i * 0.03} />
      ))}
    </g>
  );
}

// ── the target ─────────────────────────────────────────────────────────────
/**
 * The target, standing with feet at (x, y), `h` tall. `gx, gy` in -1..1 is where the pupils look.
 * `ghost` draws a dashed outline copy (a predicted position, not the person).
 */
export function Target({
  x,
  y,
  h = 200,
  gx = 0,
  gy = 0,
  opacity = 1,
  ghost = false,
  ghostColor = TARGET,
  lean = 0,
  breathe = 0,
  uid,
}: {
  x: number;
  y: number;
  h?: number;
  gx?: number;
  gy?: number;
  opacity?: number;
  ghost?: boolean;
  ghostColor?: string;
  lean?: number;
  breathe?: number;
  uid: string;
}) {
  if (opacity <= 0.004) return null;
  const s = h / 200;
  const b = breathe * 2;
  // local coordinates: feet at (0,0), head centre at (0,-160)
  const torso = `M -34 ${-112 + b} Q -40 ${-118 + b} -30 ${-124 + b} L 30 ${-124 + b} Q 40 ${-118 + b} 34 ${-112 + b} L 28 -52 Q 26 -44 18 -44 L -18 -44 Q -26 -44 -28 -52 Z`;
  const legs = 'M -16 -46 L -18 -4 M 16 -46 L 18 -4';
  const head = { cx: 0, cy: -158 + b, r: 30 };
  if (ghost) {
    return (
      <g transform={`translate(${x} ${y}) rotate(${lean}) scale(${s})`} opacity={opacity}>
        <path d={torso} fill={ghostColor} fillOpacity={0.12} stroke={ghostColor} strokeWidth={3 / s} strokeDasharray={`${8 / s} ${6 / s}`} />
        <path d={legs} stroke={ghostColor} strokeWidth={5 / s} strokeDasharray={`${8 / s} ${6 / s}`} strokeLinecap="round" fill="none" />
        <circle {...head} fill={ghostColor} fillOpacity={0.12} stroke={ghostColor} strokeWidth={3 / s} strokeDasharray={`${8 / s} ${6 / s}`} />
      </g>
    );
  }
  const ex = gx * 6;
  const ey = gy * 6;
  return (
    <g transform={`translate(${x} ${y}) rotate(${lean}) scale(${s})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#c3d2e2" />
          <stop offset="0.55" stopColor={TARGET} />
          <stop offset="1" stopColor={TARGET_DEEP} />
        </linearGradient>
        <radialGradient id={`${uid}-head`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#e3ebf4" />
          <stop offset="0.6" stopColor={TARGET} />
          <stop offset="1" stopColor={TARGET_DEEP} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={0} rx={40} ry={7} fill="#000" fillOpacity={0.35} />
      <path d={legs} stroke={TARGET_DEEP} strokeWidth={14} strokeLinecap="round" fill="none" />
      <path d={torso} fill={`url(#${uid}-body)`} stroke="#dbe6f1" strokeOpacity={0.35} strokeWidth={1.5} />
      <circle {...head} fill={`url(#${uid}-head)`} stroke="#dbe6f1" strokeOpacity={0.45} strokeWidth={1.5} />
      {[-11, 11].map((dx) => (
        <g key={dx}>
          <ellipse cx={dx + ex * 0.35} cy={head.cy - 2 + ey * 0.35} rx={7.5} ry={8.5} fill="#f6f9fc" />
          <circle cx={dx + ex * 0.75} cy={head.cy - 2 + ey * 0.8} r={4} fill="#121a24" />
        </g>
      ))}
    </g>
  );
}

// ── the mug ────────────────────────────────────────────────────────────────
/** The mug, bottom centre at (x, y), about 34·s wide. `ghost` draws it as a dashed outline in `color`. */
export function Mug({
  x,
  y,
  s = 1,
  opacity = 1,
  ghost = false,
  color = MUG,
  fillOpacity = 0.22,
}: {
  x: number;
  y: number;
  s?: number;
  opacity?: number;
  ghost?: boolean;
  color?: string;
  fillOpacity?: number;
}) {
  if (opacity <= 0.004) return null;
  const body = 'M -15 -34 L 15 -34 L 13 -4 Q 12 0 8 0 L -8 0 Q -12 0 -13 -4 Z';
  const handle = 'M 14 -28 Q 27 -28 26 -18 Q 25 -9 13 -10';
  if (ghost) {
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
        <path d={body} fill={color} fillOpacity={fillOpacity} stroke={color} strokeWidth={2.4 / s} strokeDasharray={`${5 / s} ${3.5 / s}`} />
        <path d={handle} fill="none" stroke={color} strokeWidth={2.4 / s} strokeDasharray={`${5 / s} ${3.5 / s}`} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d={handle} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
      <path d={body} fill={color} />
      <path d="M -11 -30 L -9.5 -6" stroke={MUG_LIT} strokeWidth={3.5} strokeLinecap="round" opacity={0.8} />
      <ellipse cx={0} cy={-34} rx={15} ry={3.2} fill="#7a3a12" />
    </g>
  );
}

// ── marks ──────────────────────────────────────────────────────────────────
/** A solid green check, drawn by `p` (0..1), in a disc of radius r. */
export function Check({ x, y, r = 26, p = 1, opacity = 1 }: { x: number; y: number; r?: number; p?: number; opacity?: number }) {
  if (opacity <= 0.004 || p <= 0) return null;
  const len = r * 2.1;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={r * Math.min(1, p * 1.6)} fill={RIGHT} />
      <path
        d={`M ${-r * 0.45} ${r * 0.02} L ${-r * 0.1} ${r * 0.36} L ${r * 0.5} ${-r * 0.34}`}
        fill="none"
        stroke="#06261a"
        strokeWidth={r * 0.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - clamp01(p * 1.4 - 0.3))}
      />
    </g>
  );
}

/** A solid rose cross, drawn by `p` (0..1), in a disc of radius r. */
export function Cross({ x, y, r = 26, p = 1, opacity = 1 }: { x: number; y: number; r?: number; p?: number; opacity?: number }) {
  if (opacity <= 0.004 || p <= 0) return null;
  const a = r * 0.36;
  const u1 = clamp01(p * 2 - 0.4);
  const u2 = clamp01(p * 2 - 1);
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={r * Math.min(1, p * 1.6)} fill={WRONG} />
      <path d={`M ${-a} ${-a} L ${-a + 2 * a * u1} ${-a + 2 * a * u1}`} stroke="#3a0a14" strokeWidth={r * 0.2} strokeLinecap="round" />
      {u2 > 0 && <path d={`M ${a} ${-a} L ${a - 2 * a * u2} ${-a + 2 * a * u2}`} stroke="#3a0a14" strokeWidth={r * 0.2} strokeLinecap="round" />}
    </g>
  );
}

/** A rounded card with a coloured rim and a darker body; `dashed` for a belief or a guess. */
export function Card({
  x,
  y,
  w,
  h,
  color,
  fill,
  opacity = 1,
  dashed = false,
  glow = 0,
  r = 12,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  fill: string;
  opacity?: number;
  dashed?: boolean;
  glow?: number;
  r?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      {glow > 0 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={r + 6} fill={color} fillOpacity={0.18 * glow} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={color} strokeWidth={2.5} strokeDasharray={dashed ? '9 6' : undefined} />
      <rect x={x + 2} y={y + 2} width={w - 4} height={Math.min(h * 0.4, 18)} rx={r - 2} fill="#ffffff" fillOpacity={0.05} />
      {children}
    </g>
  );
}

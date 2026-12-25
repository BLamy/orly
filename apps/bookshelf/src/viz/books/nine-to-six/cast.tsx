// Nine to Six: the recurring cast. The clock, slips of work, the agent's nib, colleagues' lamps, the ledger.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ── palette (the plan's look.cast) ───────────────────────────────────────────
export const CREAM = '#e9dfc8'; // the clock's line work
export const PAPER = '#f3ead2'; // a slip
export const AMBER = '#e8a838'; // the agent, and what is done
export const LAMP = '#4fb3a9'; // a colleague's lamp, lit
export const LEDGER = '#cfc6ad'; // ledger lines
export const MISS = '#e5604d'; // late, dropped, forbidden
export const GOOD = '#6fd08c'; // a check that passes
export const DARK = '#1b1813'; // an unlit thing
export const INK = colors.TEXT;
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;
export const SERIF = colors.font.math;

// ── small helpers ────────────────────────────────────────────────────────────
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** progress of item i of n driven by one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 3) => clamp(p * (n + spread) - i * 1, 0, spread) / spread;
export const mix = (a: string, b: string, t: number) => interpolateRgb(a, b)(clamp(t));
export const smooth = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
/** 0 → 1 → 0 bump between a and b */
export const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

/** clock angle in degrees (0 = twelve, clockwise) to a point */
export const polar = (cx: number, cy: number, r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
};
export const arcPath = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  if (Math.abs(a1 - a0) < 0.01) return '';
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 1 : 0;
  return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${large} ${sweep} ${x1.toFixed(2)},${y1.toFixed(2)}`;
};
/** angle of a time of day on a twelve-hour dial */
export const hourDeg = (h: number) => (((h % 12) + 12) % 12) * 30;
/** the working day's arc: nine (270°) clockwise to six (540°) */
export const dayDeg = (h: number) => 270 + (clamp(h, 9, 18) - 9) * 30;
export const hhmm = (h: number) => {
  const m = Math.round(h * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

// ── text ─────────────────────────────────────────────────────────────────────
export function T({
  x,
  y,
  size = 28,
  color = INK,
  o = 1,
  anchor = 'middle',
  weight = 600,
  font = FONT,
  italic = false,
  spacing,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  font?: string;
  italic?: boolean;
  spacing?: number;
  children: ReactNode;
}) {
  if (o <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={clamp(o)}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
    >
      {children}
    </text>
  );
}

// ── the clock ────────────────────────────────────────────────────────────────
const MINUTE_TICKS = Array.from({ length: 60 }, (_, i) => i);

export interface ClockProps {
  id: string;
  cx: number;
  cy: number;
  r: number;
  /** time of day in hours, 9.1167 = 09:07 */
  hours: number;
  /** whole clock opacity */
  o?: number;
  /** 0..1 the room's lights going out: rim and face dim, the hand stays */
  dark?: number;
  /** slow rim-light angle, degrees */
  sheen?: number;
  /** 0..1 the whole nine-to-six arc brightened */
  dayGlow?: number;
  /** 0..1 the six o'clock end glowing */
  sixGlow?: number;
  /** an extra mark on the rim */
  mark?: { h: number; glow: number; color?: string };
  /** 0..1 hand visibility */
  hand?: number;
  /** numerals 9, 12, 3, 6 */
  numerals?: number;
  children?: ReactNode;
}

export function Clock({
  id,
  cx,
  cy,
  r,
  hours,
  o = 1,
  dark = 0,
  sheen = 0,
  dayGlow = 0,
  sixGlow = 0,
  mark,
  hand = 1,
  numerals = 1,
  children,
}: ClockProps) {
  if (o <= 0.002) return null;
  const lineO = lerp(1, 0.22, dark);
  const handDeg = hourDeg(hours);
  const litTo = dayDeg(hours);
  const arcR = r - 10;
  const [hx, hy] = polar(cx, cy, r * 0.74, handDeg);
  const [tx, ty] = polar(cx, cy, -r * 0.1, handDeg);
  const [sx, sy] = polar(cx, cy, arcR, 540);
  const [nx, ny] = polar(cx, cy, arcR, 270);
  return (
    <g opacity={clamp(o)}>
      <defs>
        <radialGradient id={`${id}-face`} cx="42%" cy="36%" r="70%">
          <stop offset="0%" stopColor="#2b251c" />
          <stop offset="70%" stopColor="#15120e" />
          <stop offset="100%" stopColor="#0c0a08" />
        </radialGradient>
        <linearGradient id={`${id}-bezel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6d604a" />
          <stop offset="45%" stopColor="#2a241b" />
          <stop offset="100%" stopColor="#4a3f2f" />
        </linearGradient>
      </defs>
      {/* bezel: a ring with thickness */}
      <circle cx={cx} cy={cy} r={r + 12} fill={`url(#${id}-bezel)`} opacity={lerp(0.9, 0.3, dark)} />
      <circle cx={cx} cy={cy} r={r + 12} fill="none" stroke={CREAM} strokeOpacity={0.18 * lineO} strokeWidth={1.2} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-face)`} />
      <circle cx={cx} cy={cy} r={r} fill="#000" opacity={dark * 0.45} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={CREAM} strokeOpacity={0.55 * lineO} strokeWidth={2} />
      {/* travelling rim light */}
      <path d={arcPath(cx, cy, r + 6, sheen, sheen + 50)} stroke={CREAM} strokeOpacity={0.28 * lineO} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d={arcPath(cx, cy, r + 6, sheen + 12, sheen + 38)} stroke="#fff8e6" strokeOpacity={0.3 * lineO} strokeWidth={2} fill="none" strokeLinecap="round" />
      {/* ticks */}
      {MINUTE_TICKS.map((i) => {
        const hour = i % 5 === 0;
        const [x0, y0] = polar(cx, cy, r - (hour ? 34 : 26), i * 6);
        const [x1, y1] = polar(cx, cy, r - 22, i * 6);
        return (
          <line
            key={i}
            x1={x0}
            y1={y0}
            x2={x1}
            y2={y1}
            stroke={CREAM}
            strokeOpacity={(hour ? 0.75 : 0.28) * lineO}
            strokeWidth={hour ? 2.4 : 1}
          />
        );
      })}
      {numerals > 0.01 &&
        [
          [12, 0],
          [3, 90],
          [6, 180],
          [9, 270],
        ].map(([n, deg]) => {
          const [x, y] = polar(cx, cy, r - 58, deg);
          return (
            <T key={n} x={x} y={y + 9} size={Math.max(22, r * 0.1)} color={CREAM} o={0.55 * lineO * numerals} weight={500} font={SERIF}>
              {n}
            </T>
          );
        })}
      {/* the working day: nine to six */}
      <path d={arcPath(cx, cy, arcR, 270, 540)} stroke={AMBER} strokeOpacity={lerp(0.22, 0.1, dark) + dayGlow * 0.5} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d={arcPath(cx, cy, arcR, 270, litTo)} stroke={AMBER} strokeOpacity={lerp(0.95, 0.35, dark)} strokeWidth={5} fill="none" strokeLinecap="round" />
      {dayGlow > 0.01 && (
        <>
          <path d={arcPath(cx, cy, arcR, 270, lerp(270, 540, dayGlow))} stroke={AMBER} strokeOpacity={0.9} strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d={arcPath(cx, cy, arcR, 270, lerp(270, 540, dayGlow))} stroke={AMBER} strokeOpacity={0.14} strokeWidth={22} fill="none" strokeLinecap="round" />
        </>
      )}
      <path d={arcPath(cx, cy, arcR, 270, litTo)} stroke={AMBER} strokeOpacity={0.1 * lineO} strokeWidth={18} fill="none" strokeLinecap="round" />
      {/* the two ends */}
      <circle cx={nx} cy={ny} r={6} fill={AMBER} opacity={lerp(1, 0.4, dark)} />
      <circle cx={sx} cy={sy} r={6 + sixGlow * 4} fill={AMBER} opacity={lerp(0.6, 0.3, dark) + sixGlow * 0.4} />
      {sixGlow > 0.01 && (
        <>
          <circle cx={sx} cy={sy} r={34} fill={AMBER} opacity={0.12 * sixGlow} />
          <circle cx={sx} cy={sy} r={20} fill={AMBER} opacity={0.22 * sixGlow} />
        </>
      )}
      {mark && mark.glow > 0.01 && <RimMark cx={cx} cy={cy} r={arcR} h={mark.h} glow={mark.glow} color={mark.color ?? AMBER} />}
      {children}
      {/* the one hand */}
      {hand > 0.01 && (
        <g opacity={hand}>
          <line x1={tx} y1={ty} x2={hx} y2={hy} stroke={AMBER} strokeOpacity={0.18} strokeWidth={14} strokeLinecap="round" />
          <line x1={tx} y1={ty} x2={hx} y2={hy} stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={11} fill={AMBER} />
          <circle cx={cx} cy={cy} r={4} fill="#2b2117" />
        </g>
      )}
    </g>
  );
}

export function RimMark({ cx, cy, r, h, glow, color = AMBER }: { cx: number; cy: number; r: number; h: number; glow: number; color?: string }) {
  const [x, y] = polar(cx, cy, r, dayDeg(h));
  const [x0, y0] = polar(cx, cy, r - 16, dayDeg(h));
  const [x1, y1] = polar(cx, cy, r + 16, dayDeg(h));
  return (
    <g opacity={clamp(glow)}>
      <circle cx={x} cy={y} r={30} fill={color} opacity={0.14} />
      <circle cx={x} cy={y} r={16} fill={color} opacity={0.25} />
      <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={color} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

// ── a slip of work ──────────────────────────────────────────────────────────
export function Slip({
  x,
  y,
  w = 120,
  h = 80,
  rot = 0,
  o = 1,
  scale = 1,
  tone = PAPER,
  glow = 0,
  glowColor = AMBER,
  lines = 3,
  label,
  labelSize = 24,
  labelColor = '#2a241b',
  labelO = 1,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  rot?: number;
  o?: number;
  scale?: number;
  tone?: string;
  glow?: number;
  glowColor?: string;
  lines?: number;
  label?: string;
  labelSize?: number;
  labelColor?: string;
  /** 0..1 the label's own opacity; below 1 the slip shows plain lines through it */
  labelO?: number;
  children?: ReactNode;
}) {
  if (o <= 0.002 || scale <= 0.001) return null;
  const f = Math.min(w, h) * 0.24;
  const lineO = label ? 1 - clamp(labelO) : 1;
  const x0 = -w / 2;
  const y0 = -h / 2;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`} opacity={clamp(o)}>
      {glow > 0.01 && (
        <>
          <rect x={x0 - 14} y={y0 - 14} width={w + 28} height={h + 28} rx={18} fill={glowColor} opacity={0.12 * glow} />
          <rect x={x0 - 6} y={y0 - 6} width={w + 12} height={h + 12} rx={10} fill={glowColor} opacity={0.22 * glow} />
        </>
      )}
      <rect x={x0 + 3} y={y0 + 5} width={w} height={h} rx={3} fill="#000" opacity={0.35} />
      <path d={`M${x0},${y0} H${x0 + w - f} L${x0 + w},${y0 + f} V${y0 + h} H${x0} Z`} fill={tone} />
      <path d={`M${x0 + w - f},${y0} V${y0 + f} H${x0 + w} Z`} fill="#000" opacity={0.22} />
      {lineO > 0.01 &&
        Array.from({ length: lines }, (_, i) => (
          <rect
            key={i}
            x={x0 + w * 0.14}
            y={y0 + h * (0.3 + (i * 0.5) / Math.max(1, lines))}
            width={w * (i === lines - 1 ? 0.42 : 0.66)}
            height={Math.max(2, h * 0.06)}
            rx={1}
            fill="#2a241b"
            opacity={0.28 * lineO}
          />
        ))}
      {label && labelO > 0.01 && (
        <text x={0} y={labelSize * 0.35} fontSize={labelSize} fill={labelColor} opacity={clamp(labelO)} textAnchor="middle" fontFamily={FONT} fontWeight={650}>
          {label}
        </text>
      )}
      {children}
    </g>
  );
}

// ── the agent: an amber pen nib ─────────────────────────────────────────────
export function Nib({
  id,
  x,
  y,
  s = 34,
  rot = 0,
  o = 1,
  glow = 0.6,
  color = AMBER,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  rot?: number;
  o?: number;
  glow?: number;
  color?: string;
}) {
  if (o <= 0.002) return null;
  // tip at (0, s), body above
  const p = `M0,${s} L${0.48 * s},${-0.05 * s} Q${0.5 * s},${-0.55 * s} ${0.3 * s},${-0.78 * s} L${-0.3 * s},${-0.78 * s} Q${-0.5 * s},${-0.55 * s} ${-0.48 * s},${-0.05 * s} Z`;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={clamp(o)}>
      <defs>
        <linearGradient id={`${id}-nib`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffd88a" />
          <stop offset="50%" stopColor={color} />
          <stop offset="100%" stopColor="#8a5a14" />
        </linearGradient>
      </defs>
      {glow > 0.01 && (
        <>
          <circle cx={0} cy={0} r={s * 1.9} fill={color} opacity={0.06 * glow} />
          <circle cx={0} cy={0} r={s * 1.2} fill={color} opacity={0.12 * glow} />
        </>
      )}
      <path d={p} fill={`url(#${id}-nib)`} stroke="#ffe2a6" strokeOpacity={0.6} strokeWidth={1.2} />
      <line x1={0} y1={s * 0.96} x2={0} y2={-0.12 * s} stroke="#3a2710" strokeWidth={Math.max(1.2, s * 0.05)} />
      <circle cx={0} cy={-0.18 * s} r={s * 0.1} fill="#3a2710" />
      <rect x={-0.3 * s} y={-0.78 * s} width={0.6 * s} height={0.12 * s} fill="#fff2cc" opacity={0.35} />
    </g>
  );
}

// ── a model: a plain card with a page and a toolbox, never a name, never a nib ──
export const MODEL_TOOL = '#7f9a9c';
export function ModelCard({
  x,
  y,
  w = 90,
  o = 1,
  dim = 0,
  glow = 0,
  glowColor = GOOD,
}: {
  /** centre */
  x: number;
  y: number;
  w?: number;
  o?: number;
  /** 0..1 stepped back */
  dim?: number;
  glow?: number;
  glowColor?: string;
}) {
  if (o <= 0.002) return null;
  const k = w / 90;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={clamp(o) * lerp(1, 0.38, clamp(dim))}>
      {glow > 0.01 && <rect x={-53} y={-31} width={106} height={62} rx={16} fill={glowColor} opacity={0.16 * glow} />}
      <rect x={-42} y={-19} width={90} height={46} rx={10} fill="#000" opacity={0.35} />
      <rect x={-45} y={-23} width={90} height={46} rx={10} fill="#2b261f" stroke={CREAM} strokeOpacity={0.55} strokeWidth={1.4} />
      <rect x={-45} y={-23} width={90} height={14} rx={10} fill={CREAM} opacity={0.06} />
      {/* a page */}
      <path d="M-31,-13 H-15 L-9,-7 V13 H-31 Z" fill={PAPER} />
      <path d="M-15,-13 V-7 H-9 Z" fill="#000" opacity={0.25} />
      <rect x={-27} y={-3} width={13} height={2.2} rx={1} fill="#2a241b" opacity={0.4} />
      <rect x={-27} y={3} width={10} height={2.2} rx={1} fill="#2a241b" opacity={0.4} />
      {/* a toolbox */}
      <path d="M12,-7 V-11 Q12,-13 14,-13 H24 Q26,-13 26,-11 V-7" fill="none" stroke={MODEL_TOOL} strokeWidth={2.4} />
      <rect x={4} y={-7} width={30} height={20} rx={3} fill={MODEL_TOOL} />
      <rect x={4} y={0} width={30} height={2.4} fill="#1b1813" opacity={0.5} />
      <rect x={17} y={-1} width={4} height={5} rx={1} fill={CREAM} opacity={0.8} />
    </g>
  );
}

// ── a colleague's lamp ──────────────────────────────────────────────────────
export function Lamp({
  x,
  y,
  s = 24,
  level = 0,
  color = LAMP,
  o = 1,
  stem = true,
  ring = 0,
  ringColor = LAMP,
}: {
  x: number;
  y: number;
  s?: number;
  /** 0 dark … 1 lit */
  level?: number;
  color?: string;
  o?: number;
  stem?: boolean;
  /** 0..1 a thin ring around the head: notified, waiting */
  ring?: number;
  ringColor?: string;
}) {
  if (o <= 0.002) return null;
  const lv = clamp(level);
  const head = mix('#2a251d', color, lv);
  return (
    <g transform={`translate(${x},${y})`} opacity={clamp(o)}>
      {lv > 0.01 && (
        <>
          <circle cx={0} cy={0} r={s * 2.6} fill={color} opacity={0.07 * lv} />
          <circle cx={0} cy={0} r={s * 1.6} fill={color} opacity={0.14 * lv} />
        </>
      )}
      {stem && (
        <>
          <line x1={0} y1={s * 0.7} x2={0} y2={s * 1.9} stroke={CREAM} strokeOpacity={0.45} strokeWidth={2} />
          <ellipse cx={0} cy={s * 1.95} rx={s * 0.6} ry={s * 0.16} fill={CREAM} opacity={0.35} />
        </>
      )}
      <circle cx={0} cy={0} r={s * 0.75} fill={head} stroke={mix('#6b604c', color, lv)} strokeWidth={1.5} />
      <circle cx={-s * 0.22} cy={-s * 0.24} r={s * 0.26} fill="#fff" opacity={0.08 + 0.22 * lv} />
      {ring > 0.01 && (
        <path
          d={arcPath(0, 0, s * 1.08, 0, 360 * Math.min(ring, 0.997))}
          fill="none"
          stroke={ringColor}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.9}
        />
      )}
    </g>
  );
}

// ── a check mark, drawn by p ────────────────────────────────────────────────
export function Tick({ x, y, s = 30, p = 1, color = GOOD, o = 1, w = 5 }: { x: number; y: number; s?: number; p?: number; color?: string; o?: number; w?: number }) {
  if (p <= 0.001 || o <= 0.002) return null;
  const len = s * 1.75;
  return (
    <path
      d={`M${x - s * 0.5},${y} L${x - s * 0.15},${y + s * 0.36} L${x + s * 0.55},${y - s * 0.42}`}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={`${len * clamp(p)} ${len}`}
      opacity={clamp(o)}
    />
  );
}

// ── a stamp ─────────────────────────────────────────────────────────────────
export function Stamp({
  x,
  y,
  w,
  h,
  text,
  size = 40,
  color = MISS,
  p,
  rot = -8,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  size?: number;
  color?: string;
  /** 0..1 the stamp falling */
  p: number;
  rot?: number;
}) {
  if (p <= 0.001) return null;
  const k = lerp(1.7, 1, smooth(p));
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${k})`} opacity={clamp(p * 1.4)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill="#120c0a" fillOpacity={0.72} stroke={color} strokeWidth={6} />
      <rect x={-w / 2 + 10} y={-h / 2 + 10} width={w - 20} height={h - 20} rx={6} fill="none" stroke={color} strokeWidth={1.5} opacity={0.7} />
      <text x={0} y={size * 0.36} fontSize={size} fill={color} textAnchor="middle" fontFamily={FONT} fontWeight={800} letterSpacing={1}>
        {text}
      </text>
    </g>
  );
}

// ── a colleague's desk: a lamp, an in-tray and a job title, never wired to another ──
/** the paper's job titles from its sample day, split for a nameplate */
export const DESK_TITLES: string[][] = [
  ['Sales', 'Manager'],
  ['Finance', 'Manager'],
  ['Accountant'],
  ['Support', 'Manager'],
  ['Operations', 'Manager'],
  ['IT', 'Specialist'],
  ['Marketing', 'Manager'],
];
export const DESK_W = 132;
/** where a desk's lamp head sits, relative to the desk's top centre, at scale 1 */
export const DESK_LAMP = { x: -36, y: -46 };
/** where a desk's in-tray sits, relative to the desk's top centre, at scale 1 */
export const DESK_TRAY = { x: 30, y: -12 };

export function Desk({
  id,
  x,
  y,
  s = 1,
  o = 1,
  title,
  titleO = 1,
  titleColor = CREAM,
  level = 0,
  lampColor = LAMP,
  ring = 0,
  ringColor = LAMP,
  tray = 0,
  trayLift = 0,
  trayTone = PAPER,
  at = 0,
  glow = 0,
}: {
  id: string;
  /** top centre of the desk */
  x: number;
  y: number;
  s?: number;
  o?: number;
  title?: string[];
  titleO?: number;
  titleColor?: string;
  level?: number;
  lampColor?: string;
  ring?: number;
  ringColor?: string;
  /** 0..1 a piece of work lying in the in-tray */
  tray?: number;
  trayLift?: number;
  trayTone?: string;
  /** 0..1 the @ mark on the tray: notified */
  at?: number;
  /** 0..1 a warm wash over the whole desk */
  glow?: number;
}) {
  if (o <= 0.002 || s <= 0.001) return null;
  const hw = DESK_W / 2;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={clamp(o)}>
      <defs>
        <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3a3124" />
          <stop offset="100%" stopColor="#1a1611" />
        </linearGradient>
      </defs>
      {glow > 0.01 && <rect x={-hw - 16} y={-70} width={DESK_W + 32} height={150} rx={20} fill={AMBER} opacity={0.1 * glow} />}
      {/* shadow, feet */}
      <ellipse cx={0} cy={70} rx={hw + 6} ry={7} fill="#000" opacity={0.35} />
      <rect x={-hw + 6} y={58} width={9} height={11} rx={2} fill="#2a241b" />
      <rect x={hw - 15} y={58} width={9} height={11} rx={2} fill="#2a241b" />
      {/* top surface, seen a little from above */}
      <path d={`M${-hw},0 L${-hw + 9},-13 L${hw - 9},-13 L${hw},0 Z`} fill="#4a3f2f" stroke={CREAM} strokeOpacity={0.3} strokeWidth={1} />
      {/* the piece in the tray sits behind the tray's front */}
      {tray > 0.01 && (
        <g transform={`translate(${DESK_TRAY.x},${DESK_TRAY.y - 8 - trayLift}) rotate(-4)`} opacity={clamp(tray)}>
          <rect x={-17} y={-11} width={34} height={22} rx={2} fill={trayTone} />
          <rect x={-11} y={-4} width={20} height={2.5} fill="#2a241b" opacity={0.35} />
          <rect x={-11} y={2} width={13} height={2.5} fill="#2a241b" opacity={0.35} />
        </g>
      )}
      {/* in-tray */}
      <path
        d={`M${DESK_TRAY.x - 22},${DESK_TRAY.y + 6} L${DESK_TRAY.x + 22},${DESK_TRAY.y + 6} L${DESK_TRAY.x + 19},${DESK_TRAY.y - 8} L${DESK_TRAY.x - 19},${DESK_TRAY.y - 8} Z`}
        fill="#1d1912"
        stroke={CREAM}
        strokeOpacity={0.6}
        strokeWidth={1.4}
      />
      {/* front panel with the nameplate */}
      <rect x={-hw} y={0} width={DESK_W} height={58} rx={3} fill={`url(#${id}-front)`} stroke={CREAM} strokeOpacity={0.28} strokeWidth={1} />
      {title &&
        titleO > 0.01 &&
        title.map((line, i) => (
          <text
            key={i}
            x={0}
            y={(title.length === 1 ? 36 : 25 + i * 22) as number}
            fontSize={20}
            fill={titleColor}
            opacity={clamp(titleO)}
            textAnchor="middle"
            fontFamily={FONT}
            fontWeight={600}
          >
            {line}
          </text>
        ))}
      {/* the lamp, standing on the desk */}
      <Lamp x={DESK_LAMP.x} y={DESK_LAMP.y} s={21} level={level} color={lampColor} ring={ring} ringColor={ringColor} />
      {/* notified */}
      {at > 0.01 && (
        <g transform={`translate(${DESK_TRAY.x + 24},${DESK_TRAY.y - 26}) scale(${lerp(1.8, 1, smooth(at))})`} opacity={clamp(at * 1.5)}>
          <circle cx={0} cy={0} r={15} fill="#2a1d0a" stroke={AMBER} strokeWidth={2} />
          <text x={0} y={7} fontSize={21} fill={AMBER} textAnchor="middle" fontFamily={FONT} fontWeight={800}>
            @
          </text>
        </g>
      )}
    </g>
  );
}

// ── a ledger page ───────────────────────────────────────────────────────────
export interface RowLook {
  /** row fill colour */
  tone?: string;
  /** 0..1 how strongly the row is tinted */
  tint?: number;
  /** date cell colour */
  date?: string;
  dateGlow?: number;
  o?: number;
  /** horizontal slide, px */
  dx?: number;
}

export function LedgerPage({
  id,
  x,
  y,
  w,
  h,
  rows,
  look,
  o = 1,
  header = true,
  dateCol = 0.72,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rows: number;
  look?: (i: number) => RowLook;
  o?: number;
  header?: boolean;
  /** where the date column starts, as a share of the width */
  dateCol?: number;
}) {
  if (o <= 0.002) return null;
  const top = header ? 46 : 18;
  const rh = (h - top - 14) / rows;
  const dx0 = x + w * dateCol;
  return (
    <g opacity={clamp(o)}>
      <defs>
        <linearGradient id={`${id}-page`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#25211a" />
          <stop offset="100%" stopColor="#15130f" />
        </linearGradient>
      </defs>
      <rect x={x + 6} y={y + 10} width={w} height={h} rx={6} fill="#000" opacity={0.4} />
      <rect x={x} y={y} width={w} height={h} rx={6} fill={`url(#${id}-page)`} stroke={LEDGER} strokeOpacity={0.55} strokeWidth={1.5} />
      {header && (
        <>
          <rect x={x + 18} y={y + 18} width={w * 0.3} height={8} rx={2} fill={LEDGER} opacity={0.5} />
          <rect x={dx0} y={y + 18} width={w * 0.14} height={8} rx={2} fill={LEDGER} opacity={0.5} />
        </>
      )}
      <line x1={dx0 - 12} y1={y + top - 6} x2={dx0 - 12} y2={y + h - 10} stroke={LEDGER} strokeOpacity={0.18} />
      {Array.from({ length: rows }, (_, i) => {
        const L = look?.(i) ?? {};
        const ro = L.o ?? 1;
        if (ro <= 0.002) return null;
        const ry = y + top + i * rh;
        const tone = L.tone ?? LEDGER;
        const tint = L.tint ?? 0;
        const sl = L.dx ?? 0;
        return (
          <g key={i} opacity={ro} transform={sl ? `translate(${sl},0)` : undefined}>
            {tint > 0.01 && <rect x={x + 8} y={ry + 2} width={w - 16} height={rh - 4} rx={3} fill={tone} opacity={0.22 * tint} />}
            <line x1={x + 10} y1={ry + rh} x2={x + w - 10} y2={ry + rh} stroke={LEDGER} strokeOpacity={0.12} />
            <rect
              x={x + 18}
              y={ry + rh * 0.4}
              width={w * (0.38 + ((i * 37) % 11) / 60)}
              height={Math.max(3, rh * 0.2)}
              rx={2}
              fill={tint > 0.5 ? tone : LEDGER}
              opacity={0.38 + 0.5 * tint}
            />
            {L.dateGlow && L.dateGlow > 0.01 ? (
              <rect x={dx0 - 6} y={ry + rh * 0.18} width={w * 0.2 + 12} height={rh * 0.64} rx={rh * 0.3} fill={L.date ?? AMBER} opacity={0.25 * L.dateGlow} />
            ) : null}
            <rect x={dx0} y={ry + rh * 0.36} width={w * 0.2} height={Math.max(3, rh * 0.28)} rx={3} fill={L.date ?? LEDGER} opacity={L.date ? 0.95 : 0.4} />
          </g>
        );
      })}
    </g>
  );
}

/** row centre helper for LedgerPage geometry */
export const ledgerRowY = (y: number, h: number, rows: number, i: number, header = true) => {
  const top = header ? 46 : 18;
  const rh = (h - top - 14) / rows;
  return { cy: y + top + i * rh + rh / 2, rh };
};

/** a ring bar drawn around a centre, from twelve o'clock, to scale (1 = full circle) */
export function RingBar({ cx, cy, r, share, color, w = 18, o = 1 }: { cx: number; cy: number; r: number; share: number; color: string; w?: number; o?: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeOpacity={0.12} strokeWidth={w} />
      {share > 0.001 && (
        <>
          <path d={arcPath(cx, cy, r, 0, 360 * Math.min(share, 0.9999))} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={w + 14} strokeLinecap="butt" />
          <path d={arcPath(cx, cy, r, 0, 360 * Math.min(share, 0.9999))} fill="none" stroke={color} strokeWidth={w} strokeLinecap="butt" />
        </>
      )}
    </g>
  );
}

// ── the company handbook: a thick book seen a little from the side ──────────
export function Handbook({
  id,
  x,
  y,
  w = 150,
  h = 200,
  d = 40,
  o = 1,
  scale = 1,
  edges = 24,
  edgeGlow = 0,
  fan = 0,
  tab = 0,
  children,
}: {
  id: string;
  /** 0..1 a label plate on the cover: Company Handbook */
  tab?: number;
  /** centre of the cover */
  x: number;
  y: number;
  w?: number;
  h?: number;
  /** thickness of the page block */
  d?: number;
  o?: number;
  scale?: number;
  /** page edges drawn on the fore-edge */
  edges?: number;
  /** 0..1 the page edges glowing amber */
  edgeGlow?: number;
  /** 0..1 a few pages fanning out of the cover */
  fan?: number;
  children?: ReactNode;
}) {
  if (o <= 0.002 || scale <= 0.001) return null;
  const x0 = -w / 2;
  const y0 = -h / 2;
  const x1 = w / 2;
  const y1 = h / 2;
  const sk = 0.45;
  const edgeColor = mix(CREAM, AMBER, edgeGlow);
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={clamp(o)}>
      <defs>
        <linearGradient id={`${id}-cover`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6b4f2a" />
          <stop offset="100%" stopColor="#33240f" />
        </linearGradient>
        <linearGradient id={`${id}-block`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d9ceb2" />
          <stop offset="100%" stopColor="#a99d80" />
        </linearGradient>
      </defs>
      <rect x={x0 + 10} y={y0 + 14} width={w + d} height={h} rx={6} fill="#000" opacity={0.4} />
      {/* page block: top and fore-edge */}
      <path d={`M${x0},${y0} L${x0 + d},${y0 - d * sk} L${x1 + d},${y0 - d * sk} L${x1},${y0} Z`} fill="#bfb396" />
      <path d={`M${x1},${y0} L${x1 + d},${y0 - d * sk} L${x1 + d},${y1 - d * sk} L${x1},${y1} Z`} fill={`url(#${id}-block)`} />
      {Array.from({ length: edges }, (_, i) => {
        const f = (i + 0.5) / edges;
        return (
          <line
            key={i}
            x1={x1 + d * f}
            y1={y0 - d * sk * f + 3}
            x2={x1 + d * f}
            y2={y1 - d * sk * f - 3}
            stroke={edgeColor}
            strokeOpacity={0.35 + 0.5 * edgeGlow}
            strokeWidth={edgeGlow > 0.05 ? 0.9 : 0.6}
          />
        );
      })}
      {edgeGlow > 0.01 && (
        <path d={`M${x1},${y0} L${x1 + d},${y0 - d * sk} L${x1 + d},${y1 - d * sk} L${x1},${y1} Z`} fill={AMBER} opacity={0.12 * edgeGlow} />
      )}
      {/* fanning pages */}
      {fan > 0.01 &&
        [0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i}
            x={x0 + 6}
            y={y0 + 6}
            width={w - 10}
            height={h - 12}
            rx={2}
            fill={PAPER}
            opacity={0.9 - i * 0.1}
            transform={`rotate(${-fan * (8 + i * 9)}, ${x0 + 4}, ${y1})`}
          />
        ))}
      {/* cover */}
      <rect x={x0} y={y0} width={w} height={h} rx={5} fill={`url(#${id}-cover)`} stroke={CREAM} strokeOpacity={0.35} strokeWidth={1.2} />
      <rect x={x0} y={y0} width={w * 0.12} height={h} rx={4} fill="#000" opacity={0.25} />
      <rect x={x0 + w * 0.26} y={y0 + h * 0.2} width={w * 0.56} height={h * 0.05} rx={2} fill={AMBER} opacity={0.75} />
      <rect x={x0 + w * 0.26} y={y0 + h * 0.3} width={w * 0.4} height={h * 0.03} rx={2} fill={CREAM} opacity={0.4} />
      <rect x={x0 + w * 0.2} y={y0 + h * 0.12} width={w * 0.68} height={h * 0.76} rx={3} fill="none" stroke={AMBER} strokeOpacity={0.3} />
      {tab > 0.01 && (
        <g opacity={clamp(tab)} transform={`translate(${x0 + w * 0.54},${y0 + h * 0.62}) scale(${lerp(1.25, 1, smooth(tab))})`}>
          <rect x={-w * 0.46} y={-30} width={w * 0.92} height={60} rx={4} fill={PAPER} stroke={AMBER} strokeWidth={1.5} />
          <text x={0} y={-6} fontSize={20} fill="#2a241b" textAnchor="middle" fontFamily={FONT} fontWeight={700}>
            Company
          </text>
          <text x={0} y={18} fontSize={20} fill="#2a241b" textAnchor="middle" fontFamily={FONT} fontWeight={700}>
            Handbook
          </text>
        </g>
      )}
      {children}
    </g>
  );
}

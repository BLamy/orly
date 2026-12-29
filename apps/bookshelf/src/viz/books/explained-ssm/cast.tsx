// State-Space Models: the recurring cast.
// The signal is always a white line with a white "now" dot. The state is always violet glass: a case of
// bars or cells that never gains a cell. The KV cache is always orange slabs that only pile up. Teal is the
// readout / recalled answer, gold the flagged token, light grey a gate dial. Rose means trouble, green right.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const SIGNAL = '#f2f2f2';
export const STATE = '#9b6fd6';
export const STATE_LIT = '#d6c0fb';
export const STATE_DEEP = '#3e2566';
export const STATE_RIM = '#8a5cc8';
export const STATE_FILL = '#1a1229';
export const CACHE = '#e07a2f';
export const CACHE_LIT = '#f6a868';
export const CACHE_DEEP = '#8a4114';
export const READ = '#2fb5a8';
export const READ_LIT = '#6fe0d4';
export const FLAG = '#f2c14e';
export const FLAG_LIT = '#ffe08f';
export const GATE = '#cfcfd6';
export const TILE = '#4a4858';
export const TILE_LIT = '#6e6b80';
export const TROUBLE = '#fb7185';
export const RIGHT = '#34d399';
export const SOFT = '#ececf2';
export const DIM = '#a7a3b8';
export const HALO = 'var(--bp-bg, #14111c)';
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
/** a counter that steps: integer part, then a quick ease into the next integer */
export const stepped = (u: number, snap = 0.35) => {
  const i = Math.floor(u);
  return i + smooth((u - i) / snap);
};
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
/** sample an array at a fractional index, clamped */
export const sampleAt = (arr: number[], u: number) => {
  const f = Math.max(0, Math.min(arr.length - 1, u));
  const i = Math.floor(f);
  if (i >= arr.length - 1) return arr[arr.length - 1];
  return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
};
export const linePath = (pts: [number, number][]) =>
  pts.length ? `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}` : '';

// ── text ───────────────────────────────────────────────────────────────────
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
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={family}
      fontWeight={weight}
      fill={color}
      opacity={Math.min(1, opacity)}
      textAnchor={anchor}
      stroke={HALO}
      strokeWidth={size * 0.16}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

// ── gradients, once per chapter ────────────────────────────────────────────
/** Shared paints. Every id is prefixed with the chapter's own id. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-bar`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#4a2c7c" />
        <stop offset="0.3" stopColor={STATE} />
        <stop offset="0.48" stopColor={STATE_LIT} />
        <stop offset="0.62" stopColor={STATE} />
        <stop offset="1" stopColor="#3a2262" />
      </linearGradient>
      <linearGradient id={`${id}-gold`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#8a6418" />
        <stop offset="0.3" stopColor={FLAG} />
        <stop offset="0.48" stopColor={FLAG_LIT} />
        <stop offset="0.62" stopColor={FLAG} />
        <stop offset="1" stopColor="#7a5612" />
      </linearGradient>
      <linearGradient id={`${id}-case`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#2a1c43" />
        <stop offset="0.55" stopColor={STATE_FILL} />
        <stop offset="1" stopColor="#120c1d" />
      </linearGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor={STATE} stopOpacity="0.5" />
        <stop offset="1" stopColor={STATE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-warm`}>
        <stop offset="0" stopColor={CACHE} stopOpacity="0.45" />
        <stop offset="1" stopColor={CACHE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-goldglow`}>
        <stop offset="0" stopColor={FLAG} stopOpacity="0.55" />
        <stop offset="1" stopColor={FLAG} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-dot`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.35" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-slab`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor={CACHE_DEEP} />
        <stop offset="0.25" stopColor={CACHE} />
        <stop offset="0.5" stopColor={CACHE_LIT} />
        <stop offset="1" stopColor="#b55a1c" />
      </linearGradient>
    </defs>
  );
}

/** The violet glass case that holds the state. Drawn in its own coordinates. */
export function StateCase({
  id,
  x,
  y,
  w,
  h,
  opacity = 1,
  glow = 0,
  rx = 18,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  glow?: number;
  rx?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      {glow > 0 && (
        <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.75} ry={h * 0.8} fill={`url(#${id}-glow)`} opacity={glow} />
      )}
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={`url(#${id}-case)`} stroke={STATE_RIM} strokeWidth={2.5} />
      <rect
        x={x + 6}
        y={y + 5}
        width={w - 12}
        height={h - 10}
        rx={rx - 4}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.07}
        strokeWidth={1.5}
      />
      <line x1={x + rx} y1={y + 1.5} x2={x + w - rx} y2={y + 1.5} stroke={STATE_LIT} strokeOpacity={0.35} strokeWidth={1.5} />
      {children}
    </g>
  );
}

/** One violet glass bar standing on (or hanging from) a baseline. */
export function GlassBar({
  id,
  x,
  base,
  w,
  h,
  opacity = 1,
  gold = false,
  glow = 0,
}: {
  id: string;
  x: number;
  base: number;
  w: number;
  /** signed height in px: positive grows up */
  h: number;
  opacity?: number;
  gold?: boolean;
  glow?: number;
}) {
  if (opacity <= 0.001) return null;
  const top = h >= 0 ? base - h : base;
  const hh = Math.max(1, Math.abs(h));
  const cap = h >= 0 ? top : base + hh;
  const lit = gold ? FLAG_LIT : STATE_LIT;
  return (
    <g opacity={Math.min(1, opacity)}>
      {glow > 0 && (
        <rect x={x - 8} y={top - 8} width={w + 16} height={hh + 16} rx={10} fill={gold ? FLAG : STATE} opacity={0.18 * glow} />
      )}
      <rect x={x} y={top} width={w} height={hh} rx={Math.min(6, hh / 2)} fill={`url(#${id}-${gold ? 'gold' : 'bar'})`} />
      <rect x={x + 2} y={cap - 2} width={w - 4} height={4} rx={2} fill={lit} opacity={0.85} />
    </g>
  );
}

/** A gate: a small round dial with a needle from 0 to 1. */
export function Gate({
  x,
  y,
  r = 30,
  value,
  label,
  opacity = 1,
  color = GATE,
  labelSize = 22,
  labelBelow = true,
}: {
  x: number;
  y: number;
  r?: number;
  value: number;
  label?: string;
  opacity?: number;
  color?: string;
  labelSize?: number;
  labelBelow?: boolean;
}) {
  if (opacity <= 0.001) return null;
  const a0 = (-210 * Math.PI) / 180;
  const a1 = (30 * Math.PI) / 180;
  const ang = lerp(a0, a1, clamp01(value));
  const arc = (from: number, to: number, rr: number) => {
    const large = to - from > Math.PI ? 1 : 0;
    return `M${x + rr * Math.cos(from)},${y + rr * Math.sin(from)} A${rr},${rr} 0 ${large} 1 ${x + rr * Math.cos(to)},${y + rr * Math.sin(to)}`;
  };
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r} fill="#1c1a26" stroke={color} strokeOpacity={0.55} strokeWidth={2} />
      <path d={arc(a0, a1, r * 0.78)} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={r * 0.14} strokeLinecap="round" />
      <path d={arc(a0, ang, r * 0.78)} fill="none" stroke={color} strokeWidth={r * 0.14} strokeLinecap="round" />
      <line
        x1={x}
        y1={y}
        x2={x + r * 0.72 * Math.cos(ang)}
        y2={y + r * 0.72 * Math.sin(ang)}
        stroke="#ffffff"
        strokeWidth={Math.max(2, r * 0.09)}
        strokeLinecap="round"
      />
      <circle cx={x} cy={y} r={r * 0.13} fill="#ffffff" />
      {label && (
        <Label
          x={x}
          y={labelBelow ? y + r + labelSize + 4 : y - r - 10}
          text={label}
          size={labelSize}
          color={color}
          weight={600}
        />
      )}
    </g>
  );
}

/** A token tile. Plain grey, or gold with a flag. Optionally shows its own numbers as tiny bars. */
export function Tile({
  x,
  y,
  s,
  vec,
  flag = false,
  opacity = 1,
  glow = 0,
}: {
  x: number;
  y: number;
  s: number;
  vec?: number[];
  flag?: boolean;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.001) return null;
  const fill = flag ? '#5a4614' : TILE;
  const rim = flag ? FLAG : TILE_LIT;
  const n = vec ? vec.length : 0;
  return (
    <g opacity={Math.min(1, opacity)}>
      {glow > 0 && <circle cx={x} cy={y} r={s * 1.1} fill={flag ? FLAG : '#ffffff'} opacity={0.16 * glow} />}
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.16} fill={fill} stroke={rim} strokeWidth={flag ? 2.5 : 1.5} />
      {vec &&
        vec.map((v, i) => {
          const bw = (s * 0.74) / n;
          const bx = x - s * 0.37 + i * bw;
          const bh = v * s * 0.36;
          return (
            <rect
              key={i}
              x={bx + bw * 0.15}
              y={bh >= 0 ? y - bh : y}
              width={bw * 0.7}
              height={Math.max(0.8, Math.abs(bh))}
              fill={flag ? FLAG_LIT : '#c9c6d6'}
              opacity={0.9}
            />
          );
        })}
      {flag && (
        <g>
          <line x1={x + s * 0.32} y1={y - s / 2} x2={x + s * 0.32} y2={y - s * 1.0} stroke={FLAG} strokeWidth={2.5} />
          <path d={`M${x + s * 0.32},${y - s * 1.0} L${x + s * 0.72},${y - s * 0.86} L${x + s * 0.32},${y - s * 0.72} Z`} fill={FLAG} />
        </g>
      )}
    </g>
  );
}

/** One orange slab of KV cache, with a lit top face and a shaded side. */
export function Slab({
  id,
  x,
  y,
  w,
  h,
  d = 12,
  opacity = 1,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  d?: number;
  opacity?: number;
}) {
  if (opacity <= 0.001) return null;
  const dx = d * 0.9;
  const dy = d * 0.5;
  return (
    <g opacity={Math.min(1, opacity)}>
      <path d={`M${x},${y} L${x + dx},${y - dy} L${x + w + dx},${y - dy} L${x + w},${y} Z`} fill={CACHE_LIT} />
      <path d={`M${x + w},${y} L${x + w + dx},${y - dy} L${x + w + dx},${y + h - dy} L${x + w},${y + h} Z`} fill={CACHE_DEEP} />
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-slab)`} />
    </g>
  );
}

/** The white "now" dot with its soft halo. */
export function NowDot({ id, x, y, r = 7, opacity = 1 }: { id: string; x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r * 4} fill={`url(#${id}-dot)`} />
      <circle cx={x} cy={y} r={r} fill="#ffffff" />
    </g>
  );
}

/** A vertical recall meter: a dark track, a zero line, a teal fill from zero to the value. `value` null = blank. */
export function Meter({
  x,
  top,
  zero,
  bottom,
  value,
  w = 36,
  color = READ,
  opacity = 1,
}: {
  x: number;
  /** y of 1.0 */
  top: number;
  /** y of 0 */
  zero: number;
  /** bottom of the track */
  bottom: number;
  value: number | null;
  w?: number;
  color?: string;
  opacity?: number;
}) {
  if (opacity <= 0.001) return null;
  const vy = value === null ? zero : zero - (zero - top) * value;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x - w / 2 - 4} y={top - 10} width={w + 8} height={bottom - top + 20} rx={(w + 8) / 2} fill="#181522" stroke={GATE} strokeOpacity={0.35} strokeWidth={1.5} />
      <line x1={x - w / 2 - 12} y1={top} x2={x + w / 2 + 12} y2={top} stroke={GATE} strokeOpacity={0.6} strokeWidth={2} />
      <line x1={x - w / 2 - 12} y1={zero} x2={x + w / 2 + 12} y2={zero} stroke={GATE} strokeOpacity={0.6} strokeWidth={2} />
      {value !== null && (
        <>
          <rect x={x - w / 2} y={Math.min(vy, zero)} width={w} height={Math.max(2, Math.abs(zero - vy))} rx={6} fill={color} opacity={0.9} />
          <rect x={x - w / 2 - 10} y={vy - 2.5} width={w + 20} height={5} rx={2.5} fill="#ffffff" />
          <circle cx={x} cy={vy} r={w * 0.9} fill={color} opacity={0.15} />
        </>
      )}
    </g>
  );
}

/** A small card with a tick (green) or a cross (rose) and one line of text. */
export function Verdict({
  x,
  y,
  w,
  text,
  ok,
  opacity = 1,
  mark = 1,
}: {
  x: number;
  y: number;
  w: number;
  text: string;
  ok: boolean;
  opacity?: number;
  /** how far the tick or cross has been drawn, 0..1 */
  mark?: number;
}) {
  if (opacity <= 0.001) return null;
  const col = ok ? RIGHT : TROUBLE;
  const cx = x + 34;
  const cy = y;
  const m = clamp01(mark);
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x} y={y - 32} width={w} height={64} rx={14} fill="#1b1826" stroke={col} strokeOpacity={0.7} strokeWidth={2} />
      <circle cx={cx} cy={cy} r={18} fill={col} opacity={0.18 + 0.2 * m} />
      {ok ? (
        <path
          d={`M${cx - 9},${cy + 1} L${cx - 2},${cy + 8} L${cx + 10},${cy - 8}`}
          fill="none"
          stroke={col}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={`${m} 1`}
        />
      ) : (
        <g stroke={col} strokeWidth={4} strokeLinecap="round">
          <line x1={cx - 8} y1={cy - 8} x2={cx - 8 + 16 * clamp01(m * 2)} y2={cy - 8 + 16 * clamp01(m * 2)} />
          {m > 0.5 && <line x1={cx + 8} y1={cy - 8} x2={cx + 8 - 16 * clamp01(m * 2 - 1)} y2={cy - 8 + 16 * clamp01(m * 2 - 1)} />}
        </g>
      )}
      <Label x={x + 64} y={y + 9} text={text} size={24} anchor="start" />
    </g>
  );
}

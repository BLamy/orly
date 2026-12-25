// From Reset to Radio: the recurring cast. The same thing keeps the same
// name, shape and colour in every chapter.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const F = colors.font;

/** The book's hero colour: crimson. Fills use the deep tone, rims and text the bright one. */
export const CRIMSON = '#ef4a6f';
export const CRIMSON_DEEP = '#a01f3c';
/** Always means trouble (overflow). */
export const TROUBLE = '#ff8a4c';
/** Always means right (checked, chosen, ready). */
export const RIGHT = colors.POSITIVE;
export const BLUE = '#60a5fa';
export const GREY = '#8b95a8';
export const LANE = '#1a2132';
export const LANE_EDGE = '#3a4560';

/** Task colours, the same in every chapter. */
export const TASK = {
  main: CRIMSON,
  loop: colors.WARM,
  timer: colors.POSITIVE,
  idle: GREY,
  wifi: BLUE,
} as const;

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0→1 as p goes from a to b. */
export const ramp = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);

/** A text label. Near-white by default, with a dark halo so it reads on anything. */
export function Label({
  x,
  y,
  children,
  size = 28,
  color = colors.TEXT,
  anchor = 'middle',
  opacity = 1,
  weight = 600,
  mono = false,
  halo = true,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
  mono?: boolean;
  halo?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? F.mono : F.ui}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      stroke={halo ? colors.BG : undefined}
      strokeWidth={halo ? 5 : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
      dominantBaseline="central"
    >
      {children}
    </text>
  );
}

/** The question pinned in the corner of every chapter. */
export function QuestionTag({ opacity = 1 }: { opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={44} y={40} width={4} height={28} rx={2} fill={CRIMSON} />
      <text x={58} y={54} fontSize={20} fontFamily={F.ui} fontWeight={500} fill={colors.MUTED} dominantBaseline="central">
        What sits under one packet?
      </text>
    </g>
  );
}

/** One byte: a square with two hex digits. */
export function ByteSquare({
  x,
  y,
  hex,
  size = 64,
  opacity = 1,
  color = '#f1f5f9',
  glow = 0,
}: {
  x: number;
  y: number;
  hex: string;
  size?: number;
  opacity?: number;
  color?: string;
  glow?: number;
}) {
  if (opacity <= 0.001) return null;
  const h = size / 2;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      {glow > 0 && <rect x={-h - 6} y={-h - 6} width={size + 12} height={size + 12} rx={14} fill={color} opacity={0.18 * glow} />}
      <rect x={-h} y={-h} width={size} height={size} rx={size * 0.16} fill="#0b0f19" stroke={color} strokeWidth={2.5} />
      <rect x={-h + 4} y={-h + 4} width={size - 8} height={size * 0.3} rx={size * 0.1} fill="#ffffff" opacity={0.05} />
      <text y={2} textAnchor="middle" dominantBaseline="central" fontFamily={F.mono} fontWeight={700} fontSize={size * 0.46} fill={color}>
        {hex}
      </text>
    </g>
  );
}

/** A small amber diamond that announces something bigger. */
export function EventToken({ x, y, r = 14, opacity = 1, color = colors.WARM }: { x: number; y: number; r?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={r * 1.9} fill={color} opacity={0.14} />
      <path d={`M0 ${-r} L${r} 0 L0 ${r} L${-r} 0 Z`} fill={color} stroke="#fff7df" strokeWidth={1.5} />
      <path d={`M0 ${-r} L${r} 0 L0 0 Z`} fill="#ffffff" opacity={0.28} />
    </g>
  );
}

/** The packet: a capsule. Green going down, blue coming up. */
export function Capsule({
  x,
  y,
  w = 120,
  h = 46,
  color = RIGHT,
  opacity = 1,
  glow = 1,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  color?: string;
  opacity?: number;
  glow?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <rect x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} rx={(h + 28) / 2} fill={color} opacity={0.12 * glow} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={color} />
      <rect x={-w / 2 + 6} y={-h / 2 + 4} width={w - 12} height={h * 0.34} rx={h * 0.17} fill="#ffffff" opacity={0.32} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={1.5} />
      {children}
    </g>
  );
}

/** A rounded task tag. */
export function TaskTag({
  x,
  y,
  w,
  h = 44,
  color,
  label,
  opacity = 1,
  size = 24,
  textColor = '#0b0f19',
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  color: string;
  label?: string;
  opacity?: number;
  size?: number;
  textColor?: string;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(12, h / 2)} fill={color} />
      <rect x={x + 4} y={y + 3} width={Math.max(0, w - 8)} height={h * 0.3} rx={6} fill="#ffffff" opacity={0.25} />
      {label && (
        <text x={x + w / 2} y={y + h / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={size} fill={textColor}>
          {label}
        </text>
      )}
    </g>
  );
}

// ---- The small recap icons of chapter 4, drawn from the heroes of chapters 1 to 3 ----

/** The flash strip, small: a slab with coloured partitions, one crimson. */
export function FlashIcon({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const parts = [
    { w: 14, c: '#64748b' },
    { w: 16, c: colors.WARM },
    { w: 26, c: colors.SECONDARY },
    { w: 26, c: CRIMSON },
    { w: 26, c: colors.TEAL },
  ];
  let cx = -54;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-58} y={-20} width={116} height={40} rx={9} fill={LANE} stroke={CRIMSON_DEEP} strokeWidth={2} />
      {parts.map((p, i) => {
        const r = <rect key={i} x={cx} y={-15} width={p.w - 3} height={30} rx={4} fill={p.c} opacity={p.c === CRIMSON ? 1 : 0.55} />;
        cx += p.w + 0.5;
        return r;
      })}
    </g>
  );
}

/** Two core rails with task blocks. */
export function RailsIcon({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-12, 12].map((dy, r) => (
        <g key={r}>
          <rect x={-58} y={dy - 9} width={116} height={18} rx={6} fill={LANE} stroke={LANE_EDGE} strokeWidth={1.5} />
          {(r === 0
            ? [[-56, 30, TASK.main], [-24, 18, TASK.loop], [-4, 34, TASK.main], [32, 24, TASK.idle]]
            : [[-56, 22, TASK.timer], [-32, 40, TASK.loop], [10, 46, TASK.idle]]
          ).map(([sx, w, c], i) => (
            <rect key={i} x={sx as number} y={dy - 7} width={(w as number) - 2} height={14} rx={4} fill={c as string} />
          ))}
        </g>
      ))}
      <line x1={36} y1={-28} x2={36} y2={28} stroke={CRIMSON} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** A thin crimson sliver beside a long task bar. */
export function SliverIcon({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-58} y={-12} width={116} height={24} rx={6} fill={LANE} stroke={LANE_EDGE} strokeWidth={1.5} />
      <rect x={-52} y={-10} width={5} height={20} rx={2} fill={CRIMSON} />
      <rect x={-40} y={-10} width={94} height={20} rx={5} fill={colors.POSITIVE} />
    </g>
  );
}

/** A queue tube carrying one amber token. */
export function TubeIcon({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-58} y={-15} width={116} height={30} rx={15} fill={LANE} stroke={LANE_EDGE} strokeWidth={2} />
      <EventToken x={8} y={0} r={10} />
    </g>
  );
}

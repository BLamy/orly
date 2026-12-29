// The Answer Audits Itself — the recurring cast: the palette (the plan's look.cast, lifted for a dark stage),
// small maths helpers, big text, the tape card, the dashed "paper only" card, the padlock and small glyphs.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ───────────── palette ─────────────
/** the guess, the answer card, "supported / kept" */
export const GREEN = '#3a8b3a';
export const GREEN_HI = '#74d874';
export const GREEN_DEEP = '#143a17';
/** the four constraint lenses (cast hues, brightened so they read on near-black) */
export const DATE = '#5b93f0';
export const LOC = '#a77ef0';
export const SRC = '#f0a43a';
export const REL = '#ee6a98';
/** still open */
export const AMBER = '#fbbf24';
export const AMBER_DEEP = '#4a3505';
/** trouble, rejected, lost */
export const ROSE = '#fb7185';
export const ROSE_DEEP = '#4a1420';
/** the tape */
export const SLATE = '#5b6b7a';
export const SLATE_HI = '#9fb0c2';
export const SLATE_DEEP = '#1c242d';
/** paper only */
export const GREY = '#8a8f98';
/** turning points (chapter 5) */
export const GOLD = '#f5c84c';
export const INK = '#eef2f7';
export const DIM = '#8da2be';

export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────── maths ─────────────
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const t = clamp(u);
  return t * t * (3 - 2 * t);
};
/** 0 → 1 as v goes from a to b */
export const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
/** progress of item i of n from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) => clamp(p * (n + spread) - i, 0, 1);
/** mix two #rrggbb colours */
export function mix(a: string, b: string, u: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const t = clamp(u);
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

// ───────────── text ─────────────
export function T({
  x, y, size = 28, color = INK, weight = 600, anchor = 'start', o = 1, family = UI, children, italic, halo,
}: {
  x: number; y: number; size?: number; color?: string; weight?: number; anchor?: 'start' | 'middle' | 'end';
  o?: number; family?: string; children: ReactNode; italic?: boolean; halo?: boolean;
}) {
  if (o < 0.01) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={color} fontWeight={weight} textAnchor={anchor} opacity={o}
      fontFamily={family} fontStyle={italic ? 'italic' : undefined}
      stroke={halo ? '#080b10' : undefined} strokeWidth={halo ? 7 : undefined} strokeOpacity={halo ? 0.85 : undefined}
      strokeLinejoin="round" paintOrder={halo ? 'stroke' : undefined}>
      {children}
    </text>
  );
}

/** A soft glow from stacked translucent circles (cheaper than a filter). */
export function Glow({ x, y, r, color, o = 1 }: { x: number; y: number; r: number; color: string; o?: number }) {
  if (o < 0.01) return null;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.07} />
      <circle cx={x} cy={y} r={r * 0.66} fill={color} opacity={0.1} />
      <circle cx={x} cy={y} r={r * 0.4} fill={color} opacity={0.16} />
    </g>
  );
}

// ───────────── cards ─────────────
export type Tint = 'slate' | 'green' | 'amber' | 'rose' | 'gold' | 'paper';
const TINTS: Record<Tint, { top: string; bot: string; rim: string }> = {
  slate: { top: '#33404d', bot: '#1d252e', rim: '#8a9aab' },
  green: { top: '#2f6b31', bot: '#163a18', rim: '#74d874' },
  amber: { top: '#6b5012', bot: '#3a2a06', rim: '#fbbf24' },
  rose: { top: '#6b2533', bot: '#3a1119', rim: '#fb7185' },
  gold: { top: '#6e5a1c', bot: '#3b300b', rim: '#f5c84c' },
  paper: { top: '#d9dee6', bot: '#b9c0cb', rim: '#f1f4f8' },
};

/** Card gradients for one scene; ids are `${id}-card-<tint>`. */
export function CardDefs({ id }: { id: string }) {
  return (
    <defs>
      {(Object.keys(TINTS) as Tint[]).map((k) => (
        <linearGradient key={k} id={`${id}-card-${k}`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor={TINTS[k].top} />
          <stop offset="1" stopColor={TINTS[k].bot} />
        </linearGradient>
      ))}
      <radialGradient id={`${id}-vignette`} cx="0.5" cy="0.45" r="0.75">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.035" />
        <stop offset="1" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A rounded tape card with thickness (a darker slab under it) and a rim of light. */
export function Card({
  id, x, y, w, h, tint = 'slate', o = 1, rim, children, r = 12, lift = 0, dashed,
}: {
  id: string; x: number; y: number; w: number; h: number; tint?: Tint; o?: number; rim?: string;
  children?: ReactNode; r?: number; lift?: number; dashed?: boolean;
}) {
  if (o < 0.01) return null;
  const t = TINTS[tint];
  const rr = Math.min(r, w / 2, h / 2);
  if (dashed)
    return (
      <g opacity={o}>
        <rect x={x} y={y} width={w} height={h} rx={rr} fill="#8a8f98" fillOpacity={0.06} stroke={GREY}
          strokeWidth={2.5} strokeDasharray="10 7" />
        {children}
      </g>
    );
  return (
    <g opacity={o}>
      <rect x={x + 2} y={y + 5 + lift * 0.4} width={w} height={h} rx={rr} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={rr} fill={`url(#${id}-card-${tint})`} />
      <rect x={x + 0.75} y={y + 0.75} width={w - 1.5} height={h - 1.5} rx={rr} fill="none"
        stroke={rim ?? t.rim} strokeOpacity={0.75} strokeWidth={1.5} />
      <rect x={x + rr * 0.6} y={y + 2} width={Math.max(0, w - rr * 1.2)} height={1.5} fill="#fff" opacity={0.14} />
      {children}
    </g>
  );
}

/** A few grey text-lines inside a card. */
export function Lines({ x, y, w, n, gap = 12, color = '#c7d0da', o = 0.45, seed = 1 }: {
  x: number; y: number; w: number; n: number; gap?: number; color?: string; o?: number; seed?: number;
}) {
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const f = 0.55 + 0.4 * Math.abs(Math.sin((i + 1) * 12.9898 * seed));
    out.push(<rect key={i} x={x} y={y + i * gap} width={Math.max(0, w * f)} height={4} rx={2} fill={color} opacity={o} />);
  }
  return <g>{out}</g>;
}

/** A padlock: what is kept. */
export function Padlock({ x, y, s = 1, color = GREEN_HI, o = 1 }: { x: number; y: number; s?: number; color?: string; o?: number }) {
  if (o < 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <path d="M-11,-4 V-13 A11,11 0 0 1 11,-13 V-4" fill="none" stroke={color} strokeWidth={4.5} />
      <rect x={-16} y={-5} width={32} height={26} rx={5} fill={color} />
      <circle cx={0} cy={6} r={3.5} fill="#0b1a0c" />
    </g>
  );
}

/** A tick mark. */
export function Tick({ x, y, s = 1, color = GREEN_HI, o = 1, w = 5 }: { x: number; y: number; s?: number; color?: string; o?: number; w?: number }) {
  if (o < 0.01) return null;
  return (
    <path d={`M${x - 12 * s},${y} L${x - 3 * s},${y + 9 * s} L${x + 14 * s},${y - 11 * s}`} fill="none"
      stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />
  );
}

/** A cross. */
export function Cross({ x, y, s = 1, color = ROSE, o = 1, w = 5 }: { x: number; y: number; s?: number; color?: string; o?: number; w?: number }) {
  if (o < 0.01) return null;
  return (
    <g stroke={color} strokeWidth={w} strokeLinecap="round" opacity={o}>
      <line x1={x - 11 * s} y1={y - 11 * s} x2={x + 11 * s} y2={y + 11 * s} />
      <line x1={x + 11 * s} y1={y - 11 * s} x2={x - 11 * s} y2={y + 11 * s} />
    </g>
  );
}

/** A small flag on a pole. */
export function Flag({ x, y, color, o = 1, s = 1 }: { x: number; y: number; color: string; o?: number; s?: number }) {
  if (o < 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <line x1={0} y1={0} x2={0} y2={-38} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <path d="M0,-38 L24,-31 L0,-23 Z" fill={color} />
    </g>
  );
}

/** The dashed grey "paper only" card. */
export function PaperOnly({ x, y, w, h, name, o = 1, size = 26 }: { x: number; y: number; w: number; h: number; name: string; o?: number; size?: number }) {
  if (o < 0.01) return null;
  return (
    <g opacity={o}>
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#8a8f98" fillOpacity={0.07} stroke={GREY} strokeWidth={2.5} strokeDasharray="10 7" />
      <T x={x + w / 2} y={y + h / 2 - 4} size={size} anchor="middle" family={MONO} color="#c9ced6">{name}</T>
      <T x={x + w / 2} y={y + h / 2 + 28} size={22} anchor="middle" color={GREY} weight={500}>paper only</T>
    </g>
  );
}

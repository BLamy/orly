// Durable Evals: the recurring cast. The benchmark (green, the S-curve of a made-up 300-question test), model A
// (orange) and model B (sky blue), always half a point of ability apart, a question (a small white dot that turns red
// when it leaks), the noise band (a soft grey smear), and the few props more than one chapter needs: the issue card,
// the sieve, the padlock, the canary, the tick. Every chapter draws them from here, so each keeps one shape, one name
// and one colour.
import type { ReactNode } from 'react';
import { colors, gaussian, mulberry32 } from '../../core';

// ---------------------------------------------------------------------------
// Palette. Green: the benchmark still tells models apart. Grey: it has gone flat. Red: damage.
// ---------------------------------------------------------------------------
export const GREEN = '#3a8b3a';
export const GREEN_LIT = '#5fd068';
export const GREEN_DEEP = '#123d17';
export const A_COL = '#f59e0b';
export const B_COL = '#38bdf8';
export const Q_COL = '#f1f5f9';
export const RED = '#ef4444';
export const RED_LIT = '#f87171';
export const GREY = '#9ca3af';
export const GREY_DIM = '#5b6472';
export const YELLOW = '#facc15';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** progress of item i of n, from one channel running 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread) - i, 0, 1);
/** 0 → 1 between a and b */
export const span = (v: number, a: number, b: number): number => clamp((v - a) / (b - a));
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = clamp(u);
  return `#${pa.map((v, k) => Math.round(v + (pb[k] - v) * c).toString(16).padStart(2, '0')).join('')}`;
};
export const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));

// ---------------------------------------------------------------------------
// The made-up 300-question benchmark of chapters two and five. Difficulties from a seeded standard normal; a model of
// ability a scores the mean over the items of σ(1.7(a − b)). The seed is the one whose computed gaps are the ones the
// narration reads: 13.3, 11.7, 6.9, 2.7, 0.7 points for models half a point apart, and 13.2 for a refreshed pool.
// ---------------------------------------------------------------------------
const itemRand = gaussian(mulberry32(162373));
export const ITEMS: number[] = Array.from({ length: 300 }, () => itemRand());
/** expected score 0..1 of a model of ability a, with every item shifted by `shift` */
export const benchScore = (a: number, shift = 0): number => {
  let s = 0;
  for (const b of ITEMS) s += sigmoid(1.7 * (a - b - shift));
  return s / ITEMS.length;
};

// ---------------------------------------------------------------------------
// Text with a dark halo so it reads on any of the reader's backgrounds.
// ---------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
  italic?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      style={{ paintOrder: 'stroke', stroke: HALO, strokeWidth: size * 0.18, strokeLinejoin: 'round' }}
    >
      {children}
    </text>
  );
}

/** A rounded tag like "an example", so a viewer knows where a number comes from. */
export function Tag({
  x,
  y,
  children,
  color = DIM,
  opacity = 1,
  anchor = 'start',
  size = 20,
}: {
  x: number;
  y: number;
  children: string;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  size?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = children.length * size * 0.56 + 26;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x0} y={y - size * 1.1} width={w} height={size * 1.6} rx={size * 0.8} fill={HALO} fillOpacity={0.6} stroke={color} strokeWidth={1.6} />
      <text x={x0 + w / 2} y={y} fontSize={size} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={color}>
        {children}
      </text>
    </g>
  );
}

/** A square bracket. Vertical when x1 === x2, else horizontal; `side` is which way its feet point. */
export function Bracket({
  x1,
  y1,
  x2,
  y2,
  color = INK,
  width = 3,
  foot = 10,
  opacity = 1,
  side = 1,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  width?: number;
  foot?: number;
  opacity?: number;
  side?: 1 | -1;
}) {
  if (opacity <= 0.01) return null;
  const vertical = Math.abs(x1 - x2) < 0.5;
  const f = foot * side;
  const d = vertical
    ? `M${x1 - f},${y1} H${x1} V${y2} H${x1 - f}`
    : `M${x1},${y1 - f} V${y1} H${x2} V${y2 - f}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" opacity={Math.min(1, opacity)} />;
}

// ---------------------------------------------------------------------------
// Gradients. Each chapter puts <CastDefs id="explained-durable-evals-<n>" /> once and passes the same id on.
// ---------------------------------------------------------------------------
const ORBS: Record<string, [string, string, string]> = {
  a: ['#fde68a', A_COL, '#7c4a03'],
  b: ['#bae6fd', B_COL, '#0b4a6e'],
  g: ['#d1fae5', GREEN_LIT, GREEN_DEEP],
  r: ['#fecaca', RED, '#6b1111'],
  w: ['#ffffff', '#dbe3ee', '#7d8899'],
  n: ['#e5e7eb', GREY, '#3a3f48'],
  y: ['#fef9c3', YELLOW, '#7a5d03'],
};

export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      {Object.entries(ORBS).map(([k, [hi, mid, lo]]) => (
        <radialGradient key={k} id={`${id}-orb-${k}`} cx="0.36" cy="0.32" r="0.75">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.45" stopColor={mid} />
          <stop offset="1" stopColor={lo} />
        </radialGradient>
      ))}
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glow-g`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GREEN_LIT} stopOpacity="0.5" />
        <stop offset="1" stopColor={GREEN_LIT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glow-r`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={RED} stopOpacity="0.5" />
        <stop offset="1" stopColor={RED} stopOpacity="0" />
      </radialGradient>
      {/* the noise band: a soft vertical smear, strongest in the middle */}
      <linearGradient id={`${id}-noise`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={GREY} stopOpacity="0" />
        <stop offset="0.3" stopColor={GREY} stopOpacity="0.32" />
        <stop offset="0.5" stopColor={GREY} stopOpacity="0.42" />
        <stop offset="0.7" stopColor={GREY} stopOpacity="0.32" />
        <stop offset="1" stopColor={GREY} stopOpacity="0" />
      </linearGradient>
      {/* the benchmark panel's fill: a faint green glass */}
      <linearGradient id={`${id}-panel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={GREEN} stopOpacity="0.16" />
        <stop offset="1" stopColor={GREEN} stopOpacity="0.03" />
      </linearGradient>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1e293b" />
        <stop offset="1" stopColor="#111827" />
      </linearGradient>
    </defs>
  );
}

/** A soft round glow, cheaper than a filter. */
export function Glow({ id, x, y, r, tone = '', opacity = 1 }: { id: string; x: number; y: number; r: number; tone?: '' | 'g' | 'r'; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-glow${tone ? `-${tone}` : ''})`} opacity={Math.min(1, opacity)} />;
}

/** Model A or model B: a big lit ball with its letter inside. */
export function ModelDot({
  id,
  which,
  x,
  y,
  r = 22,
  opacity = 1,
}: {
  id: string;
  which: 'A' | 'B';
  x: number;
  y: number;
  r?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const col = which === 'A' ? A_COL : B_COL;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r * 1.9} fill={col} opacity={0.12} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-orb-${which === 'A' ? 'a' : 'b'})`} stroke={col} strokeWidth={1.5} />
      <text x={x} y={y + r * 0.36} fontSize={r * 1.05} fontFamily={UI} fontWeight={800} textAnchor="middle" fill="#0b1020">
        {which}
      </text>
    </g>
  );
}

/** A question: a small white ball, red once it has leaked. `leak` 0..1 blends the two. */
export function QDot({ id, x, y, r = 6, leak = 0, opacity = 1 }: { id: string; x: number; y: number; r?: number; leak?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const tone = leak > 0.5 ? 'r' : 'w';
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-orb-${tone})`} opacity={Math.min(1, opacity)} />;
}

/** The noise band: a soft grey smear from y1 to y2 (y1 < y2), w wide, centred on x. */
export function NoiseBand({ id, x, y1, y2, w = 60, opacity = 1 }: { id: string; x: number; y1: number; y2: number; w?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <rect x={x - w / 2} y={y1} width={w} height={Math.max(1, y2 - y1)} rx={w / 2.4} fill={`url(#${id}-noise)`} opacity={Math.min(1, opacity)} />;
}

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------
export function TickMark({ x, y, s = 1, color = GREEN_LIT, width = 6, draw = 1, opacity = 1 }: { x: number; y: number; s?: number; color?: string; width?: number; draw?: number; opacity?: number }) {
  if (opacity <= 0.01 || draw <= 0) return null;
  const len = 62 * s;
  return (
    <path
      d={`M${x - 22 * s},${y + 2 * s} L${x - 6 * s},${y + 18 * s} L${x + 24 * s},${y - 18 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={`${len * draw} ${len}`}
      opacity={Math.min(1, opacity)}
    />
  );
}

export function CrossMark({ x, y, s = 1, color = RED, width = 6, opacity = 1 }: { x: number; y: number; s?: number; color?: string; width?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const k = 16 * s;
  return (
    <path
      d={`M${x - k},${y - k} L${x + k},${y + k} M${x + k},${y - k} L${x - k},${y + k}`}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      opacity={Math.min(1, opacity)}
    />
  );
}

/** A padlock; `open` 0..1 lifts the shackle. */
export function Padlock({ x, y, s = 1, open = 0, color = INK, opacity = 1 }: { x: number; y: number; s?: number; open?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const lift = 14 * s * clamp(open);
  return (
    <g opacity={Math.min(1, opacity)}>
      <path
        d={`M${x - 14 * s},${y - 4 * s - lift} V${y - 18 * s - lift} a${14 * s},${14 * s} 0 0 1 ${28 * s},0 V${y - 4 * s - (open > 0.5 ? lift + 8 * s : 0)}`}
        fill="none"
        stroke={color}
        strokeWidth={5 * s}
        strokeLinecap="round"
      />
      <rect x={x - 22 * s} y={y - 6 * s} width={44 * s} height={34 * s} rx={7 * s} fill={color} />
      <circle cx={x} cy={y + 9 * s} r={4.5 * s} fill={HALO} />
    </g>
  );
}

/** A small yellow bird: the canary. */
export function Canary({ id, x, y, s = 1, opacity = 1 }: { id: string; x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-26,6 Q-40,0 -46,-10 Q-34,-4 -22,-2 Z" fill="#d4a106" />
      <ellipse cx={-4} cy={4} rx={26} ry={18} fill={`url(#${id}-orb-y)`} />
      <circle cx={18} cy={-12} r={14} fill={`url(#${id}-orb-y)`} />
      <path d="M30,-14 L42,-10 L30,-7 Z" fill="#f97316" />
      <circle cx={22} cy={-15} r={2.6} fill="#111" />
      <path d="M-14,2 Q-2,-10 10,4" fill="none" stroke="#b58705" strokeWidth={3} strokeLinecap="round" />
      <path d="M-6,22 V30 M4,22 V30" stroke="#b58705" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** A magnifying glass. */
export function Magnifier({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={24 * s} fill={color} fillOpacity={0.08} stroke={color} strokeWidth={5 * s} />
      <path d={`M${x + 17 * s},${y + 17 * s} L${x + 38 * s},${y + 38 * s}`} stroke={color} strokeWidth={8 * s} strokeLinecap="round" />
    </g>
  );
}

/** One GitHub issue as a card: a title bar, a few lines of text; `pass` paints its edge green, red or neutral. */
export function TaskCard({
  id,
  x,
  y,
  w,
  h,
  edge = GREY_DIM,
  fill,
  opacity = 1,
  lines = 3,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  edge?: string;
  fill?: string;
  opacity?: number;
  lines?: number;
}) {
  if (opacity <= 0.01) return null;
  const pad = w * 0.1;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) * 0.12} fill={fill ?? `url(#${id}-card)`} stroke={edge} strokeWidth={Math.max(1.2, w * 0.02)} />
      {Array.from({ length: lines }, (_, i) => (
        <rect
          key={i}
          x={x + pad}
          y={y + h * (0.22 + (0.6 * i) / Math.max(1, lines))}
          width={(w - 2 * pad) * (i === 0 ? 0.55 : i % 2 ? 0.9 : 0.75)}
          height={Math.max(1.5, h * 0.07)}
          rx={1}
          fill={i === 0 ? INK : DIM}
          opacity={i === 0 ? 0.8 : 0.45}
        />
      ))}
    </g>
  );
}

/** A sieve: a wide bowl of mesh seen from the side. `open` 0..1 is how much of its mesh is lit. */
export function Sieve({
  x,
  y,
  w,
  color = GREEN_LIT,
  opacity = 1,
  shimmer = 0,
}: {
  x: number;
  y: number;
  w: number;
  color?: string;
  opacity?: number;
  shimmer?: number;
}) {
  if (opacity <= 0.01) return null;
  const h = w * 0.26;
  const holes: JSX.Element[] = [];
  const cols = 14;
  for (let r = 0; r < 3; r++) {
    const n = cols - r * 2;
    for (let c = 0; c < n; c++) {
      const u = (c + 0.5) / n;
      const hx = x - w * 0.42 * (1 - r * 0.16) + u * w * 0.84 * (1 - r * 0.16);
      const hy = y + h * (0.28 + r * 0.24);
      const tw = 0.5 + 0.5 * Math.sin(shimmer * Math.PI * 2 + c * 0.9 + r * 1.7);
      holes.push(<circle key={`${r}-${c}`} cx={hx} cy={hy} r={w * 0.011} fill={color} opacity={0.35 + 0.5 * tw} />);
    }
  }
  return (
    <g opacity={Math.min(1, opacity)}>
      <path d={`M${x - w / 2},${y} Q${x},${y + h * 2} ${x + w / 2},${y}`} fill={color} fillOpacity={0.08} stroke={color} strokeWidth={4} />
      <ellipse cx={x} cy={y} rx={w / 2} ry={h * 0.18} fill="none" stroke={color} strokeWidth={4} />
      <path d={`M${x + w / 2},${y} h${w * 0.12}`} stroke={color} strokeWidth={8} strokeLinecap="round" />
      {holes}
    </g>
  );
}

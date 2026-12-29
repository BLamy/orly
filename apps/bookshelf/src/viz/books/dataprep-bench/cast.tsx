// Proving Training Data — the recurring cast: the chunk tile and its stamps, the ledger row,
// the dataset clouds, the dashed Dolly-only mark, and the shared palette.
import type { ReactNode } from 'react';
import { colors, mulberry32, gaussian } from '../../core';

// ---------------------------------------------------------------- palette
// Purple is the thing being tested, teal the trusted reference, green accepted,
// amber skipped or warning, rose trouble, grey the Dolly-only baseline.
export const P = {
  purple: '#8b5fd0',
  purpleLight: '#c4a5f5',
  purpleDeep: '#4b2a80',
  teal: '#2cc4b0',
  tealLight: '#8ef0e0',
  green: '#3fd68a',
  amber: '#fbbf24',
  rose: '#fb7185',
  grey: '#a0a7b2',
  greyDeep: '#5d6470',
  text: colors.TEXT,
  muted: colors.MUTED,
  bg: colors.BG,
} as const;

export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ---------------------------------------------------------------- helpers
export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** progress of u through [a, b], clamped */
export const seg = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** item i of n progressing out of one channel, with `spread` items moving at once */
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp01(p * (n + spread) - i);

// ---------------------------------------------------------------- text
/** Stage text with a dark halo so it reads over anything. */
export function Label({
  x,
  y,
  children,
  size = 28,
  color = P.text,
  anchor = 'start',
  weight = 600,
  opacity = 1,
  mono = false,
  halo = true,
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
  halo?: boolean;
}) {
  if (opacity <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : FONT}
      fontWeight={weight}
      textAnchor={anchor}
      fill={color}
      opacity={opacity}
      style={halo ? { paintOrder: 'stroke', stroke: P.bg, strokeWidth: size * 0.22, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

// ---------------------------------------------------------------- gradients
/** Gradients every chapter uses. `id` must be unique to the chapter, like `dataprep-bench-1`. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#a47ae6" />
        <stop offset="0.55" stopColor="#7444bf" />
        <stop offset="1" stopColor="#4b2a80" />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.22" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}-glowP`}>
        <stop offset="0" stopColor={P.purple} stopOpacity="0.55" />
        <stop offset="1" stopColor={P.purple} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowT`}>
        <stop offset="0" stopColor={P.teal} stopOpacity="0.5" />
        <stop offset="1" stopColor={P.teal} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowG`}>
        <stop offset="0" stopColor={P.green} stopOpacity="0.5" />
        <stop offset="1" stopColor={P.green} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowA`}>
        <stop offset="0" stopColor={P.amber} stopOpacity="0.5" />
        <stop offset="1" stopColor={P.amber} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowR`}>
        <stop offset="0" stopColor={P.rose} stopOpacity="0.6" />
        <stop offset="1" stopColor={P.rose} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5a3496" />
        <stop offset="0.45" stopColor="#9a6ee0" />
        <stop offset="1" stopColor="#6a3fb0" />
      </linearGradient>
      <linearGradient id={`${id}-barGrey`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4d535c" />
        <stop offset="0.45" stopColor="#8d949e" />
        <stop offset="1" stopColor="#5d646e" />
      </linearGradient>
    </defs>
  );
}

// ---------------------------------------------------------------- chunk tile
export type Verdict = 'kept' | 'skipped';

/** The path of a tile: a rounded page with its top-right corner folded down. */
export function tilePath(x: number, y: number, w: number, h: number, fold: number): string {
  const r = Math.min(6, h / 3);
  const f = fold;
  return [
    `M${x + r},${y}`,
    `L${x + w - f},${y}`,
    `L${x + w},${y + f}`,
    `L${x + w},${y + h - r}`,
    `Q${x + w},${y + h} ${x + w - r},${y + h}`,
    `L${x + r},${y + h}`,
    `Q${x},${y + h} ${x},${y + h - r}`,
    `L${x},${y + r}`,
    `Q${x},${y} ${x + r},${y}`,
    'Z',
  ].join(' ');
}

/** The tile body: shaded page, rim of light, folded corner. Contents go in `children`. */
export function ChunkTile({
  id,
  x,
  y,
  w,
  h,
  fold = 10,
  opacity = 1,
  glow = 0,
  glowColor = P.purple,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fold?: number;
  opacity?: number;
  glow?: number;
  glowColor?: string;
  children?: ReactNode;
}) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <rect
          x={x - 8}
          y={y - 8}
          width={w + 16}
          height={h + 16}
          rx={12}
          fill="none"
          stroke={glowColor}
          strokeWidth={6}
          opacity={0.35 * glow}
        />
      )}
      <path d={tilePath(x, y, w, h, fold)} fill={`url(#${id}-tile)`} />
      <path d={tilePath(x, y, w, h, fold)} fill="none" stroke={P.purpleLight} strokeWidth={1.3} opacity={0.75} />
      {fold > 0.5 && (
        <path
          d={`M${x + w - fold},${y} L${x + w - fold},${y + fold} L${x + w},${y + fold} Z`}
          fill="#d9c6fb"
          opacity={0.85}
        />
      )}
      {children}
    </g>
  );
}

/** The verdict stamp: a green check for kept, an amber dash for skipped. */
export function Stamp({ x, y, r = 13, verdict, u = 1 }: { x: number; y: number; r?: number; verdict: Verdict; u?: number }) {
  if (u <= 0.002) return null;
  const s = u < 1 ? 1 + 0.35 * Math.sin(Math.PI * u) : 1;
  const color = verdict === 'kept' ? P.green : P.amber;
  return (
    <g transform={`translate(${x},${y}) scale(${s * Math.min(1, u * 1.6)})`} opacity={Math.min(1, u * 2)}>
      <circle r={r} fill="#0c1410" stroke={color} strokeWidth={2.4} />
      {verdict === 'kept' ? (
        <path
          d={`M${-r * 0.45},${0} L${-r * 0.12},${r * 0.35} L${r * 0.5},${-r * 0.38}`}
          fill="none"
          stroke={color}
          strokeWidth={r * 0.24}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <line x1={-r * 0.45} x2={r * 0.45} y1={0} y2={0} stroke={color} strokeWidth={r * 0.26} strokeLinecap="round" />
      )}
    </g>
  );
}

/** A red cross, for a sample the rubric stops. */
export function Cross({ x, y, r = 14, u = 1 }: { x: number; y: number; r?: number; u?: number }) {
  if (u <= 0.002) return null;
  const s = Math.min(1, u * 1.5);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={r} fill="#1a0c10" stroke={P.rose} strokeWidth={2.4} />
      <path
        d={`M${-r * 0.4},${-r * 0.4} L${r * 0.4},${r * 0.4} M${r * 0.4},${-r * 0.4} L${-r * 0.4},${r * 0.4}`}
        stroke={P.rose}
        strokeWidth={r * 0.24}
        strokeLinecap="round"
      />
    </g>
  );
}

// ---------------------------------------------------------------- clouds
export interface Dot {
  x: number;
  y: number;
  r: number;
  /** a per-dot phase for drifting */
  ph: number;
}

/** A loose gaussian cloud of dots, repeatable from its seed. */
export function makeCloud(seed: number, n: number, rx: number, ry: number): Dot[] {
  const rand = mulberry32(seed);
  const g = gaussian(rand);
  const out: Dot[] = [];
  while (out.length < n) {
    const x = g() * rx * 0.5;
    const y = g() * ry * 0.5;
    if ((x / rx) ** 2 + (y / ry) ** 2 > 1) continue;
    out.push({ x, y, r: 3.2 + rand() * 3.2, ph: rand() * Math.PI * 2 });
  }
  return out;
}

/** Draw a cloud at (cx, cy); `drift` is a slowly increasing number that makes it breathe. */
export function Cloud({
  dots,
  cx,
  cy,
  color,
  light,
  drift = 0,
  opacity = 1,
  grow = 1,
  scale = 1,
  glowId,
}: {
  dots: Dot[];
  cx: number;
  cy: number;
  color: string;
  light: string;
  drift?: number;
  opacity?: number;
  grow?: number;
  scale?: number;
  glowId?: string;
}) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      {glowId && <ellipse cx={cx} cy={cy} rx={190 * scale} ry={150 * scale} fill={`url(#${glowId})`} opacity={0.55} />}
      {dots.map((d, i) => {
        const u = clamp01(grow * 1.4 - (i / dots.length) * 0.4);
        if (u <= 0) return null;
        const px = cx + (d.x + 3 * Math.sin(drift + d.ph)) * scale;
        const py = cy + (d.y + 3 * Math.cos(drift * 0.8 + d.ph)) * scale;
        return (
          <g key={i}>
            <circle cx={px} cy={py} r={d.r * u + 2.5} fill={color} opacity={0.22} />
            <circle cx={px} cy={py} r={d.r * u} fill={i % 3 === 0 ? light : color} />
          </g>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------- Dolly-only mark
/** The dashed grey Dolly-only line, from (x1, y) to (x2, y). */
export function DollyLine({ x1, x2, y, opacity = 1, draw = 1 }: { x1: number; x2: number; y: number; opacity?: number; draw?: number }) {
  if (opacity <= 0.002 || draw <= 0.002) return null;
  return (
    <line
      x1={x1}
      x2={lerp(x1, x2, draw)}
      y1={y}
      y2={y}
      stroke={P.grey}
      strokeWidth={3}
      strokeDasharray="10 7"
      opacity={opacity}
    />
  );
}

// ---------------------------------------------------------------- dust
const dustRand = mulberry32(7);
const DUST = Array.from({ length: 34 }, () => ({
  x: dustRand() * 1280,
  y: dustRand() * 720,
  r: 0.8 + dustRand() * 1.6,
  sp: 0.4 + dustRand() * 0.8,
  ph: dustRand() * Math.PI * 2,
}));

/** Faint motes drifting upward: the slow life under every chapter. `t` is seconds. */
export function Dust({ t, color = '#b8a6e0' }: { t: number; color?: string }) {
  return (
    <g>
      {DUST.map((d, i) => {
        const y = ((d.y - t * 6 * d.sp) % 720 + 720) % 720;
        const x = d.x + 14 * Math.sin(t * 0.15 * d.sp + d.ph);
        return <circle key={i} cx={x} cy={y} r={d.r} fill={color} opacity={0.18 + 0.12 * Math.sin(t * 0.4 + d.ph)} />;
      })}
    </g>
  );
}

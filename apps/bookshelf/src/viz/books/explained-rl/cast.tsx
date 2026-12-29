// Reinforcement Learning: the recurring cast.
// The agent is always a round off-white token with two dark eyes. Gold always means what pays: the reward square,
// coins, the trophy. Crimson always means what the learner believes is valuable: belief bars in chapter 1, the
// value glow that fills squares from chapter 2 on. Walls are slate blocks with hatching; the board is a grid of
// dark tiles. Red-orange means trouble, green means right.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ───────────────────────────────────────────────────────────────
export const INK = '#f3efe6';
export const SOFT = '#c9ced8';
export const DIM = '#97a0b2';
export const AGENT = '#f4f1ea';
export const GOLD = '#f2b632';
export const GOLD_HI = '#ffdc7a';
export const GOLD_LO = '#b47a10';
export const VALUE = '#a01f3c';
export const VALUE_HOT = '#de3a63';
export const VALUE_LIT = '#f5658c';
export const WALL = '#3a4150';
export const TILE = '#1d212b';
export const TROUBLE = '#ff6a4d';
export const RIGHT = '#34d399';
export const HALO = '#07090d';
export const GREEDY = '#8a93a6';
export const EPS = '#e8a33d';
export const UCB = '#3fb6a8';
export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const serif = colors.font.math;

// ── small maths ───────────────────────────────────────────────────────────
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1): number => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number): number => Math.sin(Math.PI * clamp01(u));
export function mix(a: string, b: string, u: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
/** the crimson of a value glow: u = 0 is a bare tile, 1 the deepest crimson */
export function heat(u: number): string {
  const v = clamp01(u);
  return v < 0.72 ? mix(TILE, VALUE, v / 0.72) : mix(VALUE, VALUE_HOT, (v - 0.72) / 0.28);
}
/** how a value is written on a square */
export function fmtV(v: number): string {
  if (v >= 0.995) return '1';
  if (Math.abs(v * 10 - Math.round(v * 10)) < 0.005) return v.toFixed(1);
  return v.toFixed(2);
}

// ── grid geometry ─────────────────────────────────────────────────────────
export interface Grid {
  x0: number;
  y0: number;
  cell: number;
  cols: number;
  rows: number;
}
export const cx = (g: Grid, c: number): number => g.x0 + (c + 0.5) * g.cell;
export const cy = (g: Grid, r: number): number => g.y0 + (r + 0.5) * g.cell;

// ── the 6×6 world of chapters 2 and 3 ─────────────────────────────────────
export const W6 = { cols: 6, rows: 6 };
export const WALLS6: readonly [number, number][] = [
  [2, 1],
  [2, 2],
  [2, 3],
  [4, 4],
];
export const GOAL6 = { c: 5, r: 0 };
export const START6 = { c: 0, r: 5 };
export const isWall6 = (c: number, r: number): boolean => WALLS6.some(([wc, wr]) => wc === c && wr === r);
export const MOVES = [
  { dc: 0, dr: -1 },
  { dc: 1, dr: 0 },
  { dc: 0, dr: 1 },
  { dc: -1, dr: 0 },
] as const;
export function step6(c: number, r: number, a: number): { c: number; r: number } {
  const nc = c + MOVES[a].dc;
  const nr = r + MOVES[a].dr;
  return nc >= 0 && nc < 6 && nr >= 0 && nr < 6 && !isWall6(nc, nr) ? { c: nc, r: nr } : { c, r };
}
/** Value iteration on the 6×6 world, gamma 0.9, every sweep kept: VI6[k][r][c] after k sweeps (0..12). */
export const VI6: number[][][] = (() => {
  const out: number[][][] = [Array.from({ length: 6 }, () => new Array<number>(6).fill(0))];
  for (let k = 1; k <= 12; k++) {
    const V = out[k - 1];
    const next = V.map((row) => [...row]);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (isWall6(c, r) || (c === GOAL6.c && r === GOAL6.r)) continue;
        let best = -Infinity;
        for (let a = 0; a < 4; a++) {
          const s2 = step6(c, r, a);
          const goal = s2.c === GOAL6.c && s2.r === GOAL6.r;
          best = Math.max(best, (goal ? 1 : 0) + 0.9 * (goal ? 0 : V[s2.r][s2.c]));
        }
        next[r][c] = best;
      }
    }
    out.push(next);
  }
  return out;
})();
export const V6 = VI6[12];
/** the route up the left column and along the top row: 10 moves */
export const ROUTE6: { c: number; r: number }[] = [
  { c: 0, r: 5 },
  { c: 0, r: 4 },
  { c: 0, r: 3 },
  { c: 0, r: 2 },
  { c: 0, r: 1 },
  { c: 0, r: 0 },
  { c: 1, r: 0 },
  { c: 2, r: 0 },
  { c: 3, r: 0 },
  { c: 4, r: 0 },
  { c: 5, r: 0 },
];
/** the best neighbour's move in every square under V6 (up first, then right, on ties) */
export function bestMove6(c: number, r: number, V: number[][] = V6): number {
  let best = -Infinity;
  let arg = 0;
  for (let a = 0; a < 4; a++) {
    const s2 = step6(c, r, a);
    if (s2.c === c && s2.r === r) continue;
    const goal = s2.c === GOAL6.c && s2.r === GOAL6.r;
    const v = goal ? 1 : 0.9 * V[s2.r][s2.c];
    if (v > best + 1e-9) {
      best = v;
      arg = a;
    }
  }
  return arg;
}

// ── shared defs: one block per chapter, ids carry the chapter's prefix ────
export function Defs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#262b37" />
        <stop offset="1" stopColor="#191c25" />
      </linearGradient>
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.42" r="0.62">
        <stop offset="0" stopColor="#ff8fae" stopOpacity="0.55" />
        <stop offset="0.55" stopColor="#ff4f7d" stopOpacity="0.12" />
        <stop offset="1" stopColor="#ff4f7d" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={GOLD_HI} />
        <stop offset="0.5" stopColor={GOLD} />
        <stop offset="1" stopColor={GOLD_LO} />
      </linearGradient>
      <radialGradient id={`${id}-goldglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GOLD} stopOpacity="0.45" />
        <stop offset="1" stopColor={GOLD} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-token`} cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.55" stopColor={AGENT} />
        <stop offset="1" stopColor="#bdb5a4" />
      </radialGradient>
      <radialGradient id={`${id}-shadow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000" stopOpacity="0.55" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a5265" />
        <stop offset="1" stopColor="#2e3441" />
      </linearGradient>
      <pattern id={`${id}-hatch`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="12" stroke="#5d6579" strokeWidth="3" />
      </pattern>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1c202b" />
        <stop offset="1" stopColor="#12151c" />
      </linearGradient>
    </defs>
  );
}

// ── labels ────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  font = ui,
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
  font?: string;
  halo?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={font}
      opacity={opacity}
      stroke={halo ? HALO : 'none'}
      strokeWidth={halo ? Math.max(3, size * 0.16) : 0}
      strokeOpacity={0.75}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** a rounded pill with a word in it */
export function Pill({
  x,
  y,
  text,
  color,
  size = 28,
  opacity = 1,
  fill = '#151922',
  w,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  size?: number;
  opacity?: number;
  fill?: string;
  w?: number;
}) {
  if (opacity <= 0.001) return null;
  const width = w ?? text.length * size * 0.56 + size * 1.3;
  const h = size * 1.7;
  return (
    <g opacity={opacity}>
      <rect x={x - width / 2} y={y - h / 2} width={width} height={h} rx={h / 2} fill={fill} stroke={color} strokeWidth={2.5} />
      <text x={x} y={y + size * 0.36} fontSize={size} fill={color} textAnchor="middle" fontWeight={700} fontFamily={ui}>
        {text}
      </text>
    </g>
  );
}

// ── the agent ─────────────────────────────────────────────────────────────
export function Token({
  id,
  x,
  y,
  r,
  look = [0, 0],
  squash = 0,
  opacity = 1,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  /** where the eyes look, -1..1 each way */
  look?: [number, number];
  /** a bump: >0 flattens it against what it hit */
  squash?: number;
  opacity?: number;
}) {
  if (opacity <= 0.001) return null;
  const sx = 1 + 0.22 * squash * Math.abs(look[1]) - 0.18 * squash * Math.abs(look[0]);
  const sy = 1 + 0.22 * squash * Math.abs(look[0]) - 0.18 * squash * Math.abs(look[1]);
  const ex = look[0] * r * 0.22;
  const ey = look[1] * r * 0.2 - r * 0.08;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <ellipse cx={0} cy={r * 0.78} rx={r * 1.05} ry={r * 0.36} fill={`url(#${id}-shadow)`} />
      <g transform={`scale(${sx},${sy})`}>
        <circle r={r} fill={`url(#${id}-token)`} stroke="#fffaf0" strokeOpacity={0.6} strokeWidth={1.5} />
        <ellipse cx={ex - r * 0.3} cy={ey} rx={r * 0.12} ry={r * 0.17} fill="#1a1c22" />
        <ellipse cx={ex + r * 0.3} cy={ey} rx={r * 0.12} ry={r * 0.17} fill="#1a1c22" />
        <circle cx={ex - r * 0.27} cy={ey - r * 0.07} r={r * 0.04} fill="#fff" />
        <circle cx={ex + r * 0.33} cy={ey - r * 0.07} r={r * 0.04} fill="#fff" />
      </g>
    </g>
  );
}

// ── board pieces ──────────────────────────────────────────────────────────
/** one dark tile, optionally filled with value glow (u in 0..1) */
export function Tile({
  id,
  x,
  y,
  s,
  glow = 0,
  opacity = 1,
  tint,
}: {
  id: string;
  x: number;
  y: number;
  s: number;
  glow?: number;
  opacity?: number;
  tint?: string;
}) {
  if (opacity <= 0.001) return null;
  const g = 3;
  return (
    <g opacity={opacity}>
      <rect x={x + g} y={y + g} width={s - 2 * g} height={s - 2 * g} rx={8} fill={`url(#${id}-tile)`} />
      {glow > 0.005 && (
        <>
          <rect x={x + g} y={y + g} width={s - 2 * g} height={s - 2 * g} rx={8} fill={heat(glow)} />
          <rect x={x + g} y={y + g} width={s - 2 * g} height={s - 2 * g} rx={8} fill={`url(#${id}-glow)`} opacity={clamp01(glow * 1.3)} />
        </>
      )}
      {tint && <rect x={x + g} y={y + g} width={s - 2 * g} height={s - 2 * g} rx={8} fill={tint} />}
      <rect
        x={x + g + 0.5}
        y={y + g + 0.5}
        width={s - 2 * g - 1}
        height={s - 2 * g - 1}
        rx={7.5}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.06 + glow * 0.16}
      />
    </g>
  );
}

export function WallBlock({ id, x, y, s, opacity = 1, drop = 0 }: { id: string; x: number; y: number; s: number; opacity?: number; drop?: number }) {
  if (opacity <= 0.001) return null;
  const g = 3;
  const dy = -drop * 60;
  return (
    <g opacity={opacity} transform={`translate(0,${dy})`}>
      <rect x={x + g} y={y + g} width={s - 2 * g} height={s - 2 * g} rx={6} fill={`url(#${id}-wall)`} />
      <rect x={x + g} y={y + g} width={s - 2 * g} height={s - 2 * g} rx={6} fill={`url(#${id}-hatch)`} opacity={0.5} />
      <rect x={x + g} y={y + g} width={s - 2 * g} height={5} rx={2.5} fill="#ffffff" opacity={0.12} />
      <rect x={x + g + 0.5} y={y + g + 0.5} width={s - 2 * g - 1} height={s - 2 * g - 1} rx={6} fill="none" stroke="#7a849b" strokeOpacity={0.35} />
    </g>
  );
}

/** the gold square that pays */
export function GoldSquare({
  id,
  x,
  y,
  s,
  text = '+1',
  opacity = 1,
  flash = 0,
}: {
  id: string;
  x: number;
  y: number;
  s: number;
  text?: string;
  opacity?: number;
  flash?: number;
}) {
  if (opacity <= 0.001) return null;
  const g = 3;
  return (
    <g opacity={opacity}>
      <circle cx={x + s / 2} cy={y + s / 2} r={s * (0.95 + flash * 0.5)} fill={`url(#${id}-goldglow)`} opacity={0.8 + flash * 0.2} />
      <rect x={x + g} y={y + g} width={s - 2 * g} height={s - 2 * g} rx={8} fill={`url(#${id}-gold)`} />
      <rect x={x + g + 4} y={y + g + 4} width={s - 2 * g - 8} height={s - 2 * g - 8} rx={6} fill="none" stroke="#fff3c4" strokeOpacity={0.55} strokeWidth={1.5} />
      {text && (
        <text x={x + s / 2} y={y + s / 2 + s * 0.13} fontSize={s * 0.36} fill="#3b2500" textAnchor="middle" fontWeight={800} fontFamily={ui}>
          {text}
        </text>
      )}
      {flash > 0.01 && <rect x={x + g} y={y + g} width={s - 2 * g} height={s - 2 * g} rx={8} fill="#fff8de" opacity={flash * 0.7} />}
    </g>
  );
}

export function Coin({ id, x, y, r, text = '+1', opacity = 1, spin = 0 }: { id: string; x: number; y: number; r: number; text?: string; opacity?: number; spin?: number }) {
  if (opacity <= 0.001) return null;
  const sx = Math.max(0.08, Math.abs(Math.cos(spin * Math.PI)));
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${sx},1)`}>
      <circle r={r * 1.6} fill={`url(#${id}-goldglow)`} />
      <circle r={r} fill={GOLD_LO} />
      <circle r={r * 0.92} cy={-r * 0.05} fill={`url(#${id}-gold)`} />
      <circle r={r * 0.7} cy={-r * 0.05} fill="none" stroke="#fff1bd" strokeOpacity={0.6} strokeWidth={Math.max(1, r * 0.06)} />
      {text && sx > 0.4 && (
        <text y={r * 0.3} fontSize={r * 0.85} fill="#3b2500" textAnchor="middle" fontWeight={800} fontFamily={ui}>
          {text}
        </text>
      )}
    </g>
  );
}

/** the gold cup of chapter 5 */
export function Trophy({ id, x, y, s, opacity = 1, dust = 0 }: { id: string; x: number; y: number; s: number; opacity?: number; dust?: number }) {
  if (opacity <= 0.001) return null;
  const k = s / 100;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${k})`}>
      <circle r={70} fill={`url(#${id}-goldglow)`} opacity={1 - dust * 0.8} />
      <path d="M-30 -36 H30 V-8 C30 18 14 30 0 30 C-14 30 -30 18 -30 -8 Z" fill={`url(#${id}-gold)`} />
      <path d="M-30 -28 C-48 -28 -48 0 -26 4" fill="none" stroke={GOLD} strokeWidth={6} />
      <path d="M30 -28 C48 -28 48 0 26 4" fill="none" stroke={GOLD} strokeWidth={6} />
      <rect x={-6} y={28} width={12} height={12} fill={GOLD_LO} />
      <rect x={-20} y={38} width={40} height={9} rx={3} fill={`url(#${id}-gold)`} />
      <path d="M-18 -30 C-18 -6 -12 10 -4 18" fill="none" stroke="#fff5cc" strokeOpacity={0.6} strokeWidth={3} />
      {dust > 0.01 && (
        <g opacity={dust} stroke="#c9ced8" strokeWidth={1.4} fill="none" strokeOpacity={0.8}>
          <path d="M-46 -46 L-10 -10 M-46 -46 L-40 -6 M-46 -46 L-6 -40" />
          <path d="M-38 -38 Q-30 -30 -38 -22 M-30 -42 Q-24 -32 -16 -36 M-28 -28 Q-22 -22 -26 -14" />
          <path d="M46 -46 L14 -14 M46 -46 L40 -8 M46 -46 L8 -40" />
          <path d="M36 -38 Q28 -30 36 -22 M30 -42 Q22 -32 16 -36" />
        </g>
      )}
    </g>
  );
}

/** a rulebook card: a closed book with a few ruled lines */
export function Rulebook({ x, y, s, opacity = 1, grey = 0, tear = 0 }: { x: number; y: number; s: number; opacity?: number; grey?: number; tear?: number }) {
  if (opacity <= 0.001) return null;
  const k = s / 100;
  const cover = mix('#c9a45c', '#5d6474', grey);
  const page = mix('#f4ecd8', '#8a909c', grey);
  const half = (side: -1 | 1) => (
    <g transform={`translate(${side * tear * 30},${tear * tear * 120}) rotate(${side * tear * 18})`}>
      <g clipPath={undefined}>
        <rect x={side < 0 ? -40 : 0} y={-50} width={40} height={100} fill={side < 0 ? cover : page} rx={side < 0 ? 6 : 2} />
      </g>
    </g>
  );
  if (tear > 0.001) {
    return (
      <g opacity={opacity} transform={`translate(${x},${y}) scale(${k})`}>
        {half(-1)}
        {half(1)}
      </g>
    );
  }
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${k})`}>
      <rect x={-38} y={-50} width={80} height={100} rx={6} fill="#000" opacity={0.3} transform="translate(5,6)" />
      <rect x={-40} y={-50} width={80} height={100} rx={6} fill={cover} />
      <rect x={-30} y={-46} width={66} height={92} rx={3} fill={page} />
      {[-30, -16, -2, 12, 26].map((yy) => (
        <line key={yy} x1={-22} x2={28} y1={yy} y2={yy} stroke={mix('#7a5a22', '#4a505c', grey)} strokeWidth={4} strokeLinecap="round" opacity={0.7} />
      ))}
      <rect x={-40} y={-50} width={10} height={100} rx={4} fill={mix('#9c7a38', '#454b58', grey)} />
    </g>
  );
}

/** a short burst where something hit a wall */
export function Bonk({ x, y, u, size = 22 }: { x: number; y: number; u: number; size?: number }) {
  if (u <= 0 || u >= 1) return null;
  const k = 0.5 + u * 0.9;
  const o = 1 - u;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={o}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return <line key={i} x1={Math.cos(a) * size * 0.4} y1={Math.sin(a) * size * 0.4} x2={Math.cos(a) * size} y2={Math.sin(a) * size} stroke="#ffd3c4" strokeWidth={3} strokeLinecap="round" />;
      })}
    </g>
  );
}

/** a card with one line of large formula; parts can light up */
export interface Part {
  t: string;
  lit?: number;
  color?: string;
  italic?: boolean;
}
export function Formula({
  x,
  y,
  parts,
  size = 34,
  opacity = 1,
  anchor = 'middle',
  base = INK,
  lit = VALUE_LIT,
}: {
  x: number;
  y: number;
  parts: Part[];
  size?: number;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  base?: string;
  lit?: string;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} fontFamily={serif} opacity={opacity} fill={base} stroke={HALO} strokeWidth={5} strokeOpacity={0.7} paintOrder="stroke">
      {parts.map((p, i) => (
        <tspan key={i} fill={p.color ?? mix(base.startsWith('#') ? base : INK, lit, p.lit ?? 0)} fontStyle={p.italic ? 'italic' : 'normal'} fontWeight={(p.lit ?? 0) > 0.5 ? 700 : 500}>
          {p.t}
        </tspan>
      ))}
    </text>
  );
}

/** the formula card: a rounded dark card behind a formula */
export function Card({ x, y, w, h, opacity = 1, id, glow = 0, children }: { x: number; y: number; w: number; h: number; opacity?: number; id: string; glow?: number; children?: ReactNode }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill={`url(#${id}-card)`} stroke={mix('#3a2230', VALUE_LIT, glow)} strokeWidth={2 + glow * 2} />
      <rect x={x - w / 2 + 2} y={y - h / 2 + 2} width={w - 4} height={6} rx={3} fill="#ffffff" opacity={0.05} />
      {children}
    </g>
  );
}

/** an arrow head at (x, y) pointing along angle a (radians) */
export function Head({ x, y, a, s = 14, color }: { x: number; y: number; a: number; s?: number; color: string }) {
  const p = (da: number, l: number) => `${x + Math.cos(a + da) * l},${y + Math.sin(a + da) * l}`;
  return <polygon points={`${x},${y} ${p(Math.PI - 0.45, s)} ${p(Math.PI + 0.45, s)}`} fill={color} />;
}

/** a straight arrow between two points, drawn to fraction u */
export function Arrow({ x1, y1, x2, y2, u = 1, color, width = 4, head = 16, opacity = 1, dash }: { x1: number; y1: number; x2: number; y2: number; u?: number; color: string; width?: number; head?: number; opacity?: number; dash?: string }) {
  if (u <= 0.001 || opacity <= 0.001) return null;
  const xe = lerp(x1, x2, u);
  const ye = lerp(y1, y2, u);
  const a = Math.atan2(y2 - y1, x2 - x1);
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={xe - Math.cos(a) * head * 0.6} y2={ye - Math.sin(a) * head * 0.6} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <Head x={xe} y={ye} a={a} s={head} color={color} />
    </g>
  );
}

/** points along a polyline, at fraction u of its length */
export function along(pts: [number, number][], u: number): { x: number; y: number; a: number } {
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(l);
    total += l;
  }
  let d = clamp01(u) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const t = lens[i] ? Math.min(1, d / lens[i]) : 0;
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      return { x: lerp(ax, bx, t), y: lerp(ay, by, t), a: Math.atan2(by - ay, bx - ax) };
    }
    d -= lens[i];
  }
  return { x: pts[0][0], y: pts[0][1], a: 0 };
}

/** the polyline up to fraction u of its length, as an SVG path */
export function partial(pts: [number, number][], u: number): string {
  if (pts.length < 2 || u <= 0) return '';
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(l);
    total += l;
  }
  let d = clamp01(u) * total;
  let out = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < lens.length; i++) {
    if (d >= lens[i]) {
      out += `L${pts[i + 1][0].toFixed(1)} ${pts[i + 1][1].toFixed(1)}`;
      d -= lens[i];
    } else {
      const t = lens[i] ? d / lens[i] : 0;
      out += `L${lerp(pts[i][0], pts[i + 1][0], t).toFixed(1)} ${lerp(pts[i][1], pts[i + 1][1], t).toFixed(1)}`;
      break;
    }
  }
  return out;
}

// A Million Tokens Deep: the recurring cast. Cream token squares, the glowing amber state disc S, the violet global
// layer, layer slabs drawn with thickness, teal layer-output chips, grey expert dots, the GPU / CPU cache blocks, the
// green sandbox, and the small timing and colour helpers every chapter uses.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (plan look.cast) ───────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const INK = '#eef2f7';
export const SOFT = '#c9d2de';
export const DIM = '#9aa8bd';
export const TOKEN = '#f2e8cf';
export const AMBER = '#c79100';
export const AMBER_LIT = '#f3c445';
export const AMBER_TEXT = '#f5c84c';
export const VIOLET = '#7c6cf0';
export const VIOLET_LIT = '#a99dff';
export const ORANGE = '#ff7a1a';
export const RED = '#e5484d';
export const RED_TEXT = '#ff7377';
export const GREEN = '#34d399';
export const CHIP = '#2bb3a3';
export const CHIP_LIT = '#5fd9c9';
export const EXPERT = '#6b7280';
export const GPU = '#3b82f6';
export const GPU_LIT = '#7fb0ff';
export const CPU = '#8b9bb4';
export const SANDBOX = '#4cb782';
export const SANDBOX_LIT = '#7fe0ae';

export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) =>
  clamp01((p * (n + spread - 1) - i) / spread);
/** a single soft pulse 0→1→0 starting at `at` */
export const blip = (T: number, at: number, dur = 0.9) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};
/** piecewise: the value of the last step whose time has come */
export function stepAt<V>(T: number, steps: [number, V][], before: V): V {
  let v = before;
  for (const [t, s] of steps) if (T >= t) v = s;
  return v;
}

function hex(c: string): [number, number, number] {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function mix(a: string, b: string, u: number): string {
  const A = hex(a);
  const B = hex(b);
  const k = clamp01(u);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
export function rgba(c: string, a: number): string {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}

export type P = [number, number];
export function qbez(a: P, c: P, b: P, u: number): P {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
}
/** the first `u` of a quadratic bezier, as a path */
export function qpartial(a: P, c: P, b: P, u: number): string {
  // de Casteljau split at u
  const c1: P = [lerp(a[0], c[0], u), lerp(a[1], c[1], u)];
  const e = qbez(a, c, b, u);
  return `M ${a[0]} ${a[1]} Q ${c1[0]} ${c1[1]} ${e[0]} ${e[1]}`;
}

// ── text ───────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  italic = false,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  font?: string;
  italic?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      fontWeight={weight}
      textAnchor={anchor}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
      opacity={opacity}
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

/** "an example" and its kin: one small, readable note beside made-up values. */
export function Example({ x, y, opacity = 1, children = 'an example', anchor = 'middle' }: {
  x: number;
  y: number;
  opacity?: number;
  children?: ReactNode;
  anchor?: 'start' | 'middle' | 'end';
}) {
  return (
    <Txt x={x} y={y} size={22} color={DIM} weight={500} italic opacity={opacity} anchor={anchor}>
      {children}
    </Txt>
  );
}

/** a red line drawn through something, left to right by `u` */
export function Strike({ x1, y1, x2, y2, u, width = 5, color = RED }: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  u: number;
  width?: number;
  color?: string;
}) {
  if (u <= 0.001) return null;
  return (
    <line x1={x1} y1={y1} x2={lerp(x1, x2, u)} y2={lerp(y1, y2, u)} stroke={color} strokeWidth={width} strokeLinecap="round" />
  );
}

export function Check({ x, y, s = 1, u = 1, color = GREEN }: { x: number; y: number; s?: number; u?: number; color?: string }) {
  if (u <= 0.01) return null;
  const len = 46 * s;
  return (
    <path
      d={`M ${x - 14 * s} ${y} L ${x - 4 * s} ${y + 11 * s} L ${x + 16 * s} ${y - 13 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={6 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - u)}
    />
  );
}

// ── shared gradients (ids carry book + chapter) ────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-s`} cx="0.38" cy="0.34" r="0.72">
        <stop offset="0" stopColor="#ffe9a8" />
        <stop offset="0.4" stopColor={AMBER_LIT} />
        <stop offset="0.85" stopColor={AMBER} />
        <stop offset="1" stopColor="#7d5a00" />
      </radialGradient>
      <radialGradient id={`${uid}-halo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(AMBER_LIT, 0.5)} />
        <stop offset="0.45" stopColor={rgba(AMBER_LIT, 0.14)} />
        <stop offset="1" stopColor={rgba(AMBER_LIT, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-vhalo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(VIOLET_LIT, 0.42)} />
        <stop offset="0.5" stopColor={rgba(VIOLET, 0.12)} />
        <stop offset="1" stopColor={rgba(VIOLET, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-rhalo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(RED, 0.5)} />
        <stop offset="0.5" stopColor={rgba(RED, 0.14)} />
        <stop offset="1" stopColor={rgba(RED, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-ghalo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(SANDBOX_LIT, 0.38)} />
        <stop offset="0.5" stopColor={rgba(SANDBOX, 0.1)} />
        <stop offset="1" stopColor={rgba(SANDBOX, 0)} />
      </radialGradient>
      <linearGradient id={`${uid}-token`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fffaf0" />
        <stop offset="1" stopColor="#d9cba8" />
      </linearGradient>
      <linearGradient id={`${uid}-chip`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={CHIP_LIT} />
        <stop offset="1" stopColor="#1b8073" />
      </linearGradient>
      <linearGradient id={`${uid}-violet`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#9d91ff" />
        <stop offset="1" stopColor="#4b3fb8" />
      </linearGradient>
      <linearGradient id={`${uid}-amberface`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5a4100" />
        <stop offset="1" stopColor={AMBER_LIT} />
      </linearGradient>
    </defs>
  );
}

// ── the state disc S ──────────────────────────────────────────────────────
/** The fixed-size memory carried forward: a glowing amber disc with the letter S.
 *  `keep` (0..1) shrinks the bright core while the rim stays: the part that survives the forget step. */
export function StateDisc({ uid, x, y, r, opacity = 1, glow = 1, keep = 1, letter = true }: {
  uid: string;
  x: number;
  y: number;
  r: number;
  opacity?: number;
  glow?: number;
  keep?: number;
  letter?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <circle cx={x} cy={y} r={r * 2.1} fill={`url(#${uid}-halo)`} opacity={glow} />}
      <circle cx={x} cy={y} r={r} fill="#2a1f05" stroke={AMBER} strokeWidth={Math.max(2, r * 0.06)} />
      <circle cx={x} cy={y} r={r * (0.35 + 0.65 * keep)} fill={`url(#${uid}-s)`} opacity={0.45 + 0.55 * keep} />
      <circle cx={x - r * 0.32} cy={y - r * 0.36} r={r * 0.22} fill="#fff6d8" opacity={0.25 * keep} />
      {letter && (
        <text
          x={x}
          y={y + r * 0.04}
          fontSize={r * 0.95}
          fontWeight={800}
          fill="#2a1a00"
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily={ui}
          fontStyle="italic"
        >
          S
        </text>
      )}
    </g>
  );
}

// ── a token ────────────────────────────────────────────────────────────────
export function Token({ uid, x, y, size, opacity = 1, lit = 0, color }: {
  uid: string;
  x: number;
  y: number;
  /** side, centred on (x, y) */
  size: number;
  opacity?: number;
  /** 0..1 amber glow around it */
  lit?: number;
  color?: string;
}) {
  if (opacity <= 0.01) return null;
  const r = size * 0.22;
  return (
    <g opacity={opacity}>
      {lit > 0.01 && (
        <rect
          x={x - size / 2 - 5}
          y={y - size / 2 - 5}
          width={size + 10}
          height={size + 10}
          rx={r + 4}
          fill="none"
          stroke={AMBER_LIT}
          strokeWidth={3}
          opacity={lit}
        />
      )}
      <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx={r} fill={color ?? `url(#${uid}-token)`} />
    </g>
  );
}

// ── a layer slab, drawn with thickness ─────────────────────────────────────
/** A slab seen from slightly above: a top face (parallelogram leaning right by `skew`) and a front edge `h` thick.
 *  (x, y) is the top-left corner of the top face's back edge. */
export function slabPoints(x: number, y: number, w: number, d: number, skew: number) {
  // back-left, back-right, front-right, front-left
  const bl: P = [x + skew, y];
  const br: P = [x + w + skew, y];
  const fr: P = [x + w, y + d];
  const fl: P = [x, y + d];
  return { bl, br, fr, fl };
}
/** a point on the top face: u across (0 left → 1 right), v front-to-back (0 back → 1 front) */
export function slabAt(x: number, y: number, w: number, d: number, skew: number, u: number, v: number): P {
  return [x + skew * (1 - v) + w * u, y + d * v];
}
export function Slab({ x, y, w, d, h, skew, top, edge, stroke, opacity = 1, children }: {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  skew: number;
  top: string;
  edge: string;
  stroke?: string;
  opacity?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const { bl, br, fr, fl } = slabPoints(x, y, w, d, skew);
  const pts = (ps: P[]) => ps.map((p) => p.join(',')).join(' ');
  return (
    <g opacity={opacity}>
      <polygon points={pts([fl, fr, [fr[0], fr[1] + h], [fl[0], fl[1] + h]])} fill={edge} />
      <polygon points={pts([br, fr, [fr[0], fr[1] + h], [br[0], br[1] + h]])} fill={edge} opacity={0.7} />
      <polygon points={pts([bl, br, fr, fl])} fill={top} stroke={stroke} strokeWidth={stroke ? 2 : 0} />
      {children}
    </g>
  );
}

// ── a layer-output chip ────────────────────────────────────────────────────
export function Chip({ uid, x, y, w = 64, h = 26, opacity = 1, color, glow = 0, children }: {
  uid: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  opacity?: number;
  color?: string;
  glow?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <rect x={x - w / 2 - 6} y={y - h / 2 - 6} width={w + 12} height={h + 12} rx={h / 2 + 6} fill={rgba(CHIP_LIT, 0.25 * glow)} />
      )}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h * 0.32} fill={color ?? `url(#${uid}-chip)`} />
      {children}
    </g>
  );
}

// ── an expert ──────────────────────────────────────────────────────────────
/** grey when idle, amber when used, red when overheated, dashed when starved */
export function Expert({ x, y, r, lit = 0, hot = 0, starved = 0, opacity = 1 }: {
  x: number;
  y: number;
  r: number;
  lit?: number;
  hot?: number;
  starved?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const fill = hot > 0 ? mix(mix(EXPERT, AMBER_LIT, lit), RED, hot) : mix(EXPERT, AMBER_LIT, lit);
  if (starved > 0.5) {
    return (
      <circle cx={x} cy={y} r={r} fill="none" stroke={EXPERT} strokeWidth={Math.max(2, r * 0.12)} strokeDasharray={`${r * 0.5} ${r * 0.35}`} opacity={opacity} />
    );
  }
  return <circle cx={x} cy={y} r={r} fill={fill} opacity={opacity} />;
}

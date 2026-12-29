// Graph Learning: the recurring cast. The same ten-node graph in every chapter (community A, nodes 0 to 4, coral on
// the left; community B, nodes 5 to 9, blue on the right; the amber bridge 4–5 between them), its shaded discs, the
// feature blend from coral to blue, and the small timing helpers every chapter uses.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const CORAL = '#e5534b';
export const CORAL_LIT = '#ff7b72';
export const BLUE = '#4f8ff7';
export const BLUE_LIT = '#7fb0ff';
export const AMBER = '#f5a623';
export const AMBER_LIT = '#ffc25c';
export const EDGE = '#8a93a6';
export const GOOD = '#34d399';
export const GREY = '#9aa3b5';
export const DIM = '#8da2be';
export const INK = '#e8edf5';
export const TEXT = colors.TEXT;
export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const serif = colors.font.math;

// ── the graph ───────────────────────────────────────────────────────────────
export const N = 10;
/** 7 edges in A, 7 in B, and the bridge last */
export const EDGES: [number, number][] = [
  [0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [3, 4], [0, 4],
  [5, 6], [5, 7], [6, 7], [6, 8], [7, 8], [8, 9], [5, 9],
  [4, 5],
];
export const BRIDGE = 14;
export const NB: number[][] = Array.from({ length: N }, () => []);
for (const [a, b] of EDGES) {
  NB[a].push(b);
  NB[b].push(a);
}
export const DEG = NB.map((n) => n.length);
export const ADJ: number[][] = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => (NB[i].includes(j) ? 1 : 0)));
export const isA = (i: number) => i < 5;
export const commColor = (i: number) => (isA(i) ? CORAL : BLUE);

/** Node places in graph units: x from about −0.95 to 0.9, y from −0.34 to 0.40. Same in every chapter. */
export const GPOS: [number, number][] = [
  [-0.5, -0.34], // 0
  [-0.93, -0.06], // 1
  [-0.66, 0.08], // 2
  [-0.5, 0.36], // 3
  [-0.2, 0.0], // 4
  [0.2, 0.0], // 5
  [0.52, -0.34], // 6
  [0.55, 0.06], // 7
  [0.9, -0.06], // 8
  [0.6, 0.4], // 9
];

export interface Place {
  cx: number;
  cy: number;
  s: number;
}
export const at = (i: number, p: Place): [number, number] => [p.cx + GPOS[i][0] * p.s, p.cy + GPOS[i][1] * p.s];
export const placeLerp = (a: Place, b: Place, u: number): Place => ({
  cx: lerp(a.cx, b.cx, u),
  cy: lerp(a.cy, b.cy, u),
  s: lerp(a.s, b.s, u),
});
/** a slow drift so the graph is never quite still */
export const drift = (i: number, T: number, amp = 3): [number, number] => [
  Math.sin(T * 0.55 + i * 1.7) * amp,
  Math.cos(T * 0.47 + i * 2.3) * amp,
];

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at0: number, dur: number, e: (u: number) => number = ease.enter) =>
  dur <= 0 ? (T >= at0 ? 1 : 0) : e(clamp01((T - at0) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) => clamp01((p * (n + spread - 1) - i) / spread);
/** one soft pulse 0→1→0 starting at `at` */
export const blip = (T: number, at0: number, dur = 0.9) => {
  const u = (T - at0) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};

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
  return `rgba(${r},${g},${b},${clamp01(a)})`;
}
/** a feature's colour: red share 1 → coral, 0 → blue, in between the purple blend */
export const featColor = (red: number) => mix(BLUE, CORAL, red);

// ── shared paint ───────────────────────────────────────────────────────────
/** Gradients every chapter uses. `uid` keeps the ids unique per chapter. */
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-gloss`} cx="0.36" cy="0.3" r="0.75">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.55} />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity={0.12} />
        <stop offset="0.7" stopColor="#000000" stopOpacity={0} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.38} />
      </radialGradient>
      <radialGradient id={`${uid}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.5} />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity={0.16} />
        <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-pool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#6d7fa8" stopOpacity={0.14} />
        <stop offset="1" stopColor="#6d7fa8" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/** A soft round glow made of a radial gradient tinted by the colour underneath. */
export function Glow({ uid, x, y, r, color, opacity = 1 }: { uid: string; x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={rgba(color, 0.22)} opacity={0.6} />
      <circle cx={x} cy={y} r={r * 0.62} fill={rgba(color, 0.22)} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-glow)`} opacity={0.35} />
    </g>
  );
}

/** Pie slice of a disc: the red share from twelve o'clock clockwise. */
function wedge(x: number, y: number, r: number, share: number): string {
  const a = Math.PI * 2 * clamp01(share);
  const x1 = x + r * Math.sin(a);
  const y1 = y - r * Math.cos(a);
  const large = a > Math.PI ? 1 : 0;
  return `M ${x} ${y} L ${x} ${y - r} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

/**
 * One node: a shaded disc with its number. `red` given → the disc is a feature (coral share and blue share);
 * otherwise it is filled with `fill`. `rim` is the ring colour.
 */
export function Disc({
  uid,
  x,
  y,
  r,
  label,
  fill = '#1b2233',
  red,
  rim,
  rimW = 2.5,
  opacity = 1,
  glow = 0,
  glowColor,
  labelColor = '#ffffff',
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  label?: string;
  fill?: string;
  red?: number;
  rim?: string;
  rimW?: number;
  opacity?: number;
  glow?: number;
  glowColor?: string;
  labelColor?: string;
}) {
  if (opacity <= 0.003 || r <= 0.5) return null;
  const pie = red !== undefined;
  const share = pie ? clamp01(red) : 0;
  const base = pie ? featColor(share) : fill;
  return (
    <g opacity={opacity}>
      {glow > 0.003 && <Glow uid={uid} x={x} y={y} r={r * 2.3} color={glowColor ?? base} opacity={glow} />}
      <circle cx={x} cy={y + r * 0.12} r={r * 1.04} fill="#000" opacity={0.35} />
      {pie ? (
        <>
          <circle cx={x} cy={y} r={r} fill={share >= 0.999 ? CORAL : BLUE} />
          {share > 0.001 && share < 0.999 && <path d={wedge(x, y, r, share)} fill={CORAL} />}
          {/* the blend shows through as a tint over both shares */}
          <circle cx={x} cy={y} r={r} fill={base} opacity={share > 0.001 && share < 0.999 ? 0.18 : 0} />
        </>
      ) : (
        <circle cx={x} cy={y} r={r} fill={fill} />
      )}
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-gloss)`} />
      {rim && <circle cx={x} cy={y} r={r - rimW / 2} fill="none" stroke={rim} strokeWidth={rimW} />}
      {label !== undefined && (
        <text
          x={x}
          y={y + r * 0.36}
          textAnchor="middle"
          fontSize={Math.max(20, r * 1.0)}
          fontWeight={700}
          fontFamily={ui}
          fill={labelColor}
          style={{ paintOrder: 'stroke' }}
          stroke="rgba(0,0,0,0.45)"
          strokeWidth={3}
        >
          {label}
        </text>
      )}
    </g>
  );
}

/** Text with a dark halo so it holds on any backdrop. */
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  family = ui,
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
  family?: string;
  italic?: boolean;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={size}
      fontWeight={weight}
      fontFamily={family}
      fontStyle={italic ? 'italic' : undefined}
      fill={color}
      opacity={opacity}
      style={{ paintOrder: 'stroke' }}
      stroke="rgba(6,9,18,0.82)"
      strokeWidth={Math.max(3, size * 0.16)}
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

/** An edge between two points; `u` draws it on from a to b. */
export function EdgeLine({
  a,
  b,
  u = 1,
  color = EDGE,
  width = 3,
  opacity = 0.7,
  dash,
}: {
  a: [number, number];
  b: [number, number];
  u?: number;
  color?: string;
  width?: number;
  opacity?: number;
  dash?: string;
}) {
  if (u <= 0.002 || opacity <= 0.003) return null;
  return (
    <line
      x1={a[0]}
      y1={a[1]}
      x2={lerp(a[0], b[0], u)}
      y2={lerp(a[1], b[1], u)}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={dash}
      opacity={opacity}
    />
  );
}

/** A small dot travelling along an edge (a message), with a soft tail. */
export function Pulse({ a, b, u, color, r = 7, opacity = 1 }: { a: [number, number]; b: [number, number]; u: number; color: string; r?: number; opacity?: number }) {
  if (u <= 0 || u >= 1 || opacity <= 0.003) return null;
  const f = Math.sin(Math.PI * u);
  const x = lerp(a[0], b[0], u);
  const y = lerp(a[1], b[1], u);
  const tx = lerp(a[0], b[0], Math.max(0, u - 0.12));
  const ty = lerp(a[1], b[1], Math.max(0, u - 0.12));
  return (
    <g opacity={opacity * Math.min(1, f * 2.2)}>
      <line x1={tx} y1={ty} x2={x} y2={y} stroke={color} strokeWidth={r * 0.9} strokeLinecap="round" opacity={0.35} />
      <circle cx={x} cy={y} r={r * 1.9} fill={color} opacity={0.22} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.4} fill="#fff" opacity={0.6} />
    </g>
  );
}

/** A soft pool of light under the hero, so the dark has a centre. */
export function Pool({ uid, x, y, rx, ry, opacity = 1 }: { uid: string; x: number; y: number; rx: number; ry: number; opacity?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${uid}-pool)`} opacity={opacity} />;
}

// Jacobian Conjecture, the recurring cast: the grid of flat space, the glass boxes (a real 3D projection), the three
// visitors and their landing ring, the det badge, the stack of sheets, the year bar, and the map's own arithmetic.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const C = {
  grid: '#7fa3cb', // the grid of flat space (steel blue, lifted for contrast)
  gridDeep: '#41607f', // the book's steel blue, for fills
  glass: '#9cc2ea',
  p0: '#5ab4ff', // P0 and the flat plane x = 0
  pPlus: '#a78bfa', // P+ and the curved surface
  pMinus: '#f472b6', // P−
  ring: '#fbbf24', // the landing ring, the target
  teal: '#2dd4bf', // the gear u
  wall: '#ff7043', // the wall, trouble
  right: '#34d399', // checked, right
  white: '#f4f7fb',
  muted: '#9fb0c6',
} as const;

export const VISITOR = [C.p0, C.pPlus, C.pMinus] as const;
export const FONT = colors.font;
export const TEXT = colors.TEXT;

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** Progress of u through [a, b], clamped. */
export const seg = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
export const fmt = (n: number, d = 1): string => (n < 0 ? '−' : '') + Math.abs(n).toFixed(d);

// ---------------------------------------------------------------------------------------------------------------
// The map itself, and its Jacobian (u = 1 + xy). Checked for this book: det ≡ −2 by full expansion.
// ---------------------------------------------------------------------------------------------------------------

export function mapF(x: number, y: number, z: number): [number, number, number] {
  const u = 1 + x * y;
  const w = 4 + 3 * x * y;
  return [u * u * u * z + y * y * u * w, y + 3 * x * u * u * z + 3 * x * y * y * w, 2 * x - 3 * x * x * y - x * x * x * z];
}

export function jac(x: number, y: number, z: number): number[][] {
  const u = 1 + x * y;
  return [
    [
      3 * u * u * y * z + y * y * y * (4 + 3 * x * y) + 3 * y * y * y * u,
      3 * u * u * x * z + 2 * y * u * (4 + 3 * x * y) + x * y * y * (4 + 3 * x * y) + 3 * x * y * y * u,
      u * u * u,
    ],
    [3 * u * u * z + 6 * x * y * u * z + 12 * y * y + 18 * x * y * y * y, 1 + 6 * x * x * u * z + 24 * x * y + 27 * x * x * y * y, 3 * x * u * u],
    [2 - 6 * x * y - 3 * x * x * z, -3 * x * x, -x * x * x],
  ];
}

export function det3(m: number[][]): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

/** The x³ coefficient of the fibre cubic: the wall is c3 = 0. */
export const c3 = (a: number, b: number, c: number): number => 27 * a * a * c * c - 18 * a * b * c + 16 * a + b * b * b * c - b * b;

// ---- complex numbers and root tracking -------------------------------------------------------------------------

export type Cx = [number, number];
const cadd = (...ps: Cx[]): Cx => ps.reduce<Cx>((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]);
const cmul = (...ps: Cx[]): Cx => ps.reduce<Cx>((p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]], [1, 0]);
const csc = (k: number, p: Cx): Cx => [k * p[0], k * p[1]];
const csub = (p: Cx, q: Cx): Cx => [p[0] - q[0], p[1] - q[1]];
const cdiv = (p: Cx, q: Cx): Cx => {
  const d = q[0] * q[0] + q[1] * q[1] || 1e-12;
  return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d];
};

/** c3 for a complex target. */
export function c3c(a: Cx, b: Cx, c: Cx): Cx {
  return cadd(csc(27, cmul(a, a, c, c)), csc(-18, cmul(a, b, c)), csc(16, a), cmul(b, b, b, c), csc(-1, cmul(b, b)));
}

/** One Durand–Kerner run for the monic cubic x³ + m[0]x² + m[1]x + m[2]. */
function dk(m: Cx[], start: Cx[], iters: number): Cx[] {
  let r = start;
  for (let k = 0; k < iters; k++) {
    r = r.map((ri, i) => {
      let d: Cx = [1, 0];
      for (let j = 0; j < 3; j++) if (j !== i) d = cmul(d, csub(ri, r[j]));
      const x2 = cmul(ri, ri);
      const val = cadd(cmul(x2, ri), cmul(m[0], x2), cmul(m[1], ri), m[2]);
      return csub(ri, cdiv(val, d));
    });
  }
  return r;
}

/**
 * The three x-roots of c3·x³ + (4 − 3v2v3)·x − 2v3 = 0 along a path of complex targets, each root kept on its own
 * branch by continuation from the previous sample.
 */
export function trackX(path: (t: number) => [Cx, Cx, Cx], n: number, seed: Cx[]): Cx[][] {
  const out: Cx[][] = [];
  let r = seed;
  for (let k = 0; k < n; k++) {
    const [a, b, c] = path(k / (n - 1));
    const A = c3c(a, b, c);
    const m: Cx[] = [[0, 0], cdiv(cadd([4, 0], csc(-3, cmul(b, c))), A), cdiv(csc(-2, c), A)];
    r = dk(m, r.map((z) => [z[0] + 1e-7, z[1] + 1e-7] as Cx), k ? 40 : 200);
    out.push(r);
  }
  return out;
}

/** The three s-roots (s = 1/x) of 2v3·s³ + (3v2v3 − 4)·s² − c3 = 0 along a real path of targets. */
export function trackS(path: (t: number) => [number, number, number], n: number): Cx[][] {
  const out: Cx[][] = [];
  let r: Cx[] = [
    [0.4, 0.9],
    [-0.65, 0.72],
    [0.98, -0.31],
  ];
  for (let k = 0; k < n; k++) {
    const [a, b, c] = path(k / (n - 1));
    const m: Cx[] = [[(3 * b * c - 4) / (2 * c), 0], [0, 0], [-c3(a, b, c) / (2 * c), 0]];
    r = dk(m, r.map((z) => [z[0] + 1e-6, z[1] + 2e-6] as Cx), k ? 60 : 200);
    out.push(r);
  }
  return out;
}

/** Sample a tracked root path at τ ∈ [0, 1]. */
export function rootsAt(samples: Cx[][], tau: number): Cx[] {
  const f = clamp01(tau) * (samples.length - 1);
  const k = Math.min(Math.floor(f), samples.length - 2);
  const u = f - k;
  return samples[k].map((r, i) => [lerp(r[0], samples[k + 1][i][0], u), lerp(r[1], samples[k + 1][i][1], u)] as Cx);
}

// ---------------------------------------------------------------------------------------------------------------
// A real 3D projection: yaw about the vertical z axis, then a downward pitch. Box units run from −1 to 1.
// ---------------------------------------------------------------------------------------------------------------

export interface View {
  cx: number;
  cy: number;
  s: number;
  yaw: number;
  pitch: number;
}

export function project(v: View, x: number, y: number, z: number): [number, number, number] {
  const cy = Math.cos(v.yaw);
  const sy = Math.sin(v.yaw);
  const x1 = x * cy - y * sy;
  const y1 = x * sy + y * cy;
  const cp = Math.cos(v.pitch);
  const sp = Math.sin(v.pitch);
  return [v.cx + v.s * x1, v.cy - v.s * (z * cp + y1 * sp), y1 * cp - z * sp];
}

export const pts = (p: [number, number][]): string => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');
export const pathOf = (p: [number, number][], close = false): string =>
  p.length ? 'M' + p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';

const CORNERS: [number, number, number][] = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];
const EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 4],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];

function hull(p: [number, number][]): [number, number][] {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [];
  for (const q of s) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up: [number, number][] = [];
  for (const q of [...s].reverse()) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

/** A glass box with x, y, z axes through its centre. `grow` draws the edges on (0 → 1). */
export function GlassBox({
  v,
  id,
  color = C.glass,
  opacity = 1,
  grow = 1,
  axes = true,
  axisLabels = true,
  label,
  labelColor,
  children,
}: {
  v: View;
  id: string;
  color?: string;
  opacity?: number;
  grow?: number;
  axes?: boolean;
  axisLabels?: boolean;
  label?: string;
  labelColor?: string;
  children?: ReactNode;
}) {
  if (opacity <= 0.001) return null;
  const P = CORNERS.map((c) => project(v, c[0], c[1], c[2]));
  const far = P.reduce((m, p, i) => (p[2] > P[m][2] ? i : m), 0);
  const H = hull(P.map((p) => [p[0], p[1]] as [number, number]));
  const top = [4, 5, 6, 7].map((i) => [P[i][0], P[i][1]] as [number, number]);
  const ax = (x: number, y: number, z: number) => project(v, x, y, z);
  const axisEnds: [string, [number, number, number], [number, number, number]][] = [
    ['x', ax(-1, 0, 0), ax(1.18, 0, 0)],
    ['y', ax(0, -1, 0), ax(0, 1.18, 0)],
    ['z', ax(0, 0, -1), ax(0, 0, 1.16)],
  ];
  const topY = Math.min(...P.map((p) => p[1]));
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.16} />
          <stop offset="0.55" stopColor={color} stopOpacity={0.05} />
          <stop offset="1" stopColor={color} stopOpacity={0.11} />
        </linearGradient>
      </defs>
      <polygon points={pts(H)} fill={`url(#${id}-glass)`} opacity={grow} />
      <polygon points={pts(top)} fill={color} fillOpacity={0.05 * grow} />
      {axes &&
        axisEnds.map(([name, a, b]) => (
          <g key={name} opacity={grow}>
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeOpacity={0.42} strokeWidth={1.4} />
            {axisLabels && (
              <text
                x={b[0] + (b[0] - a[0]) * 0.06}
                y={b[1] + (b[1] - a[1]) * 0.06 + 9}
                fill={color}
                fontFamily={FONT.math}
                fontStyle="italic"
                fontSize={28}
                textAnchor="middle"
                opacity={0.9}
              >
                {name}
              </text>
            )}
          </g>
        ))}
      {children}
      {EDGES.map(([a, b], i) => {
        const back = a === far || b === far;
        const pa = P[a];
        const pb = P[b];
        const g = clamp01(grow * 1.4 - (i / EDGES.length) * 0.4);
        if (g <= 0) return null;
        return (
          <line
            key={i}
            x1={pa[0]}
            y1={pa[1]}
            x2={lerp(pa[0], pb[0], g)}
            y2={lerp(pa[1], pb[1], g)}
            stroke={color}
            strokeOpacity={back ? 0.28 : 0.85}
            strokeWidth={back ? 1.2 : 2}
            strokeDasharray={back ? '5 6' : undefined}
            strokeLinecap="round"
          />
        );
      })}
      {label && (
        <text
          x={v.cx}
          y={topY - 22}
          fill={labelColor ?? color}
          fontFamily={FONT.ui}
          fontSize={30}
          fontWeight={600}
          textAnchor="middle"
          opacity={grow}
        >
          {label}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Small marks
// ---------------------------------------------------------------------------------------------------------------

/** A bright visitor dot with a soft glow. */
export function Dot({ x, y, color, r = 11, opacity = 1 }: { x: number; y: number; color: string; r?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 3.2} fill={color} opacity={0.1} />
      <circle cx={x} cy={y} r={r * 1.9} fill={color} opacity={0.18} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.32} cy={y - r * 0.36} r={r * 0.36} fill="#ffffff" opacity={0.6} />
    </g>
  );
}

/** The amber landing ring. */
export function Ring({ x, y, r = 20, opacity = 1, pulse = 0 }: { x: number; y: number; r?: number; opacity?: number; pulse?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * (1.6 + 0.5 * pulse)} fill="none" stroke={C.ring} strokeOpacity={0.25 * (1 - pulse)} strokeWidth={2} />
      <circle cx={x} cy={y} r={r * 1.5} fill={C.ring} opacity={0.08} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={C.ring} strokeWidth={4} />
    </g>
  );
}

/** The det badge: a monospaced plate that reads det = −2. */
export function DetBadge({ x, y, opacity = 1, scale = 1, text = 'det = −2' }: { x: number; y: number; opacity?: number; scale?: number; text?: string }) {
  if (opacity <= 0.001) return null;
  const w = 26 + text.length * 19.5;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-30} width={w} height={60} rx={14} fill="#0b111c" fillOpacity={0.88} stroke={C.white} strokeOpacity={0.55} strokeWidth={1.6} />
      <text x={0} y={11} fill={C.white} fontFamily={FONT.mono} fontSize={32} fontWeight={600} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

/** A label with a dark halo so it reads over lines. */
export function Label({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  anchor = 'middle',
  weight = 500,
  family = FONT.ui,
  opacity = 1,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  opacity?: number;
  italic?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fontFamily={family}
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      opacity={opacity}
      fontStyle={italic ? 'italic' : undefined}
      stroke={colors.BG}
      strokeWidth={size * 0.22}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** A check mark centred at (x, y); `p` draws it on. */
export function Check({ x, y, size = 22, p = 1, color = C.right, width = 4 }: { x: number; y: number; size?: number; p?: number; color?: string; width?: number }) {
  if (p <= 0) return null;
  const d = `M${x - size * 0.5},${y} L${x - size * 0.12},${y + size * 0.38} L${x + size * 0.55},${y - size * 0.45}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${p} 1`} />;
}

/** A strike line drawn on from left to right. */
export function Strike({ x1, y1, x2, y2, p, color = C.wall, width = 5 }: { x1: number; y1: number; x2: number; y2: number; p: number; color?: string; width?: number }) {
  if (p <= 0) return null;
  return <line x1={x1} y1={y1} x2={lerp(x1, x2, clamp01(p))} y2={lerp(y1, y2, clamp01(p))} stroke={color} strokeWidth={width} strokeLinecap="round" />;
}

// ---------------------------------------------------------------------------------------------------------------
// The year bar: 1939 to 2026, filling across.
// ---------------------------------------------------------------------------------------------------------------

export function YearBar({
  x,
  y,
  w,
  fill,
  opacity = 1,
  marker = -1,
  showSum = 1,
}: {
  x: number;
  y: number;
  w: number;
  fill: number;
  opacity?: number;
  /** 0..1 position of a marker along the bar, or −1 for none */
  marker?: number;
  showSum?: number;
}) {
  if (opacity <= 0.001) return null;
  const f = clamp01(fill);
  return (
    <g opacity={opacity}>
      <line x1={x} y1={y} x2={x + w} y2={y} stroke={C.muted} strokeOpacity={0.35} strokeWidth={6} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x + w * f} y2={y} stroke={C.ring} strokeWidth={6} strokeLinecap="round" />
      <circle cx={x} cy={y} r={7} fill={C.ring} />
      <circle cx={x + w * f} cy={y} r={7} fill={C.ring} opacity={f > 0.01 ? 1 : 0} />
      <Label x={x} y={y + 40} size={28} family={FONT.mono} color={C.white}>
        1939
      </Label>
      <Label x={x + w} y={y + 40} size={28} family={FONT.mono} color={C.white} opacity={clamp01(f * 4 - 3)}>
        2026
      </Label>
      {marker >= 0 && <circle cx={x + w * marker} cy={y} r={13} fill="none" stroke={C.white} strokeWidth={3} />}
      {showSum > 0 && (
        <Label x={x + w / 2} y={y - 22} size={22} color={C.muted} opacity={showSum * clamp01(f * 4 - 3)}>
          worked out: 2026 − 1939 = 87
        </Label>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A planar quad in 3D with grid lines: a sheet of space. `corners` are four projected points in order.
// ---------------------------------------------------------------------------------------------------------------

export function Sheet({
  corners,
  color,
  opacity = 1,
  lines = 8,
  fillOpacity = 0.14,
  edge = 0.9,
}: {
  corners: [number, number][];
  color: string;
  opacity?: number;
  lines?: number;
  fillOpacity?: number;
  edge?: number;
}) {
  if (opacity <= 0.001) return null;
  const [a, b, c, d] = corners;
  const at = (u: number, w: number): [number, number] => [
    lerp(lerp(a[0], b[0], u), lerp(d[0], c[0], u), w),
    lerp(lerp(a[1], b[1], u), lerp(d[1], c[1], u), w),
  ];
  let g = '';
  for (let i = 1; i < lines; i++) {
    const u = i / lines;
    const p = at(u, 0);
    const q = at(u, 1);
    const r = at(0, u);
    const s = at(1, u);
    g += `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}M${r[0].toFixed(1)},${r[1].toFixed(1)}L${s[0].toFixed(1)},${s[1].toFixed(1)}`;
  }
  return (
    <g opacity={opacity}>
      <polygon points={pts(corners)} fill={color} fillOpacity={fillOpacity} />
      <path d={g} stroke={color} strokeOpacity={0.32} strokeWidth={1} fill="none" />
      <polygon points={pts(corners)} fill="none" stroke={color} strokeOpacity={edge} strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
}

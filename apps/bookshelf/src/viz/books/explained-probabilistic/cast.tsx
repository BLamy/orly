// Probabilistic ML: the recurring cast, and the toy experiments every chapter shares.
// Blue = ignorance (epistemic), always. Amber = noise (aleatoric), always. Cream dots = noisy data, teal = clean data.
// Magenta = the walker. Green-grey = the truth / target. Rose = trouble. Emerald = right / caught.
import type { ReactNode } from 'react';
import { colors, gaussian, mulberry32 } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const INK = colors.TEXT;
export const SOFT = '#d6dde8';
export const DIM = '#9aa8bd';
export const FAINT = '#56627a';
export const BLUE = '#5aa9ff';
export const BLUE_LIT = '#a9d1ff';
export const AMBER = '#f5a623';
export const AMBER_LIT = '#ffd27a';
export const CREAM = '#f3ead8';
export const CLEAN = '#2dd4bf';
export const MAGENTA = '#e0479e';
export const MAGENTA_DEEP = '#b0277a';
export const TRUTH = '#5fd0a0';
export const TROUBLE = '#fb7185';
export const RIGHT = '#34d399';
export const VIOLET = '#a78bfa';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const fmt = (v: number) => Math.round(v).toLocaleString('en-US');
/** a scale from a domain to a range, as a plain function */
export const lin = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

/** "M x,y L …" through f sampled on [x0, x1] */
export function curvePath(
  f: (x: number) => number,
  x0: number,
  x1: number,
  n: number,
  sx: (x: number) => number,
  sy: (y: number) => number,
  yClip?: [number, number],
): string {
  if (x1 <= x0) return '';
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    let y = f(x);
    if (yClip) y = Math.max(yClip[0], Math.min(yClip[1], y));
    pts.push(`${sx(x).toFixed(1)},${sy(y).toFixed(1)}`);
  }
  return `M${pts.join('L')}`;
}

/** a closed band between lo(x) and hi(x) */
export function bandPath(
  lo: (x: number) => number,
  hi: (x: number) => number,
  x0: number,
  x1: number,
  n: number,
  sx: (x: number) => number,
  sy: (y: number) => number,
): string {
  if (x1 <= x0) return '';
  const up: string[] = [];
  const dn: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    up.push(`${sx(x).toFixed(1)},${sy(hi(x)).toFixed(1)}`);
    dn.unshift(`${sx(x).toFixed(1)},${sy(lo(x)).toFixed(1)}`);
  }
  return `M${up.join('L')}L${dn.join('L')}Z`;
}

// ── text ───────────────────────────────────────────────────────────────────
/** A label with a dark halo, so lines and dots behind it never cut through it. */
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 600,
  opacity = 1,
  family = ui,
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
  family?: string;
  halo?: boolean;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={family}
      opacity={opacity}
      stroke={halo ? colors.BG : undefined}
      strokeWidth={halo ? Math.max(4, size * 0.22) : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── glows ──────────────────────────────────────────────────────────────────
/** Radial glows in each cast colour: `${uid}-glow-blue` and so on. */
export function CastDefs({ uid }: { uid: string }) {
  const glows: [string, string][] = [
    ['blue', BLUE],
    ['amber', AMBER],
    ['cream', CREAM],
    ['clean', CLEAN],
    ['magenta', MAGENTA],
    ['truth', TRUTH],
    ['trouble', TROUBLE],
    ['right', RIGHT],
    ['white', '#ffffff'],
  ];
  return (
    <defs>
      {glows.map(([name, c]) => (
        <radialGradient key={name} id={`${uid}-glow-${name}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={c} stopOpacity="0.55" />
          <stop offset="0.45" stopColor={c} stopOpacity="0.18" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      ))}
      <radialGradient id={`${uid}-vignette`} cx="0.5" cy="0.45" r="0.75">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.035" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A soft halo behind a point. */
export function Glow({ uid, name, x, y, r, opacity = 1 }: { uid: string; name: string; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.003 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-glow-${name})`} opacity={opacity} />;
}

/** A data point: a solid dot with a lit rim, big enough for a phone. */
export function DataDot({ x, y, r = 6, color = CREAM, opacity = 1 }: { x: number; y: number; r?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003 || r <= 0.05) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r + 3} fill={color} opacity={0.16} />
      <circle cx={x} cy={y} r={r} fill={color} stroke="#0a0e1a" strokeWidth={1.2} />
      <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.34} fill="#ffffff" opacity={0.55} />
    </g>
  );
}

/** The walker: a bright magenta bead with a glow. */
export function Walker({ uid, x, y, r = 9, opacity = 1, color = MAGENTA }: { uid: string; x: number; y: number; r?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 4} fill={`url(#${uid}-glow-magenta)`} />
      <circle cx={x} cy={y} r={r} fill={color} stroke="#ffffff" strokeWidth={2} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.3} fill="#ffffff" opacity={0.7} />
    </g>
  );
}

/** A tick mark (✓) drawn as a stroke, with progress u. */
export function Tick({ x, y, s = 1, color = RIGHT, u = 1, opacity = 1 }: { x: number; y: number; s?: number; color?: string; u?: number; opacity?: number }) {
  if (u <= 0.003 || opacity <= 0.003) return null;
  const len = 46 * s;
  return (
    <path
      d={`M${x - 14 * s},${y} L${x - 4 * s},${y + 11 * s} L${x + 17 * s},${y - 13 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={6 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp01(u))}
      opacity={opacity}
    />
  );
}

/** A cross mark (✕). */
export function Cross({ x, y, s = 1, color = TROUBLE, u = 1, opacity = 1 }: { x: number; y: number; s?: number; color?: string; u?: number; opacity?: number }) {
  if (u <= 0.003 || opacity <= 0.003) return null;
  const a = clamp01(u * 2);
  const b = clamp01(u * 2 - 1);
  const d = 13 * s;
  return (
    <g stroke={color} strokeWidth={6 * s} strokeLinecap="round" opacity={opacity}>
      <line x1={x - d} y1={y - d} x2={x - d + 2 * d * a} y2={y - d + 2 * d * a} />
      {b > 0 && <line x1={x + d} y1={y - d} x2={x + d - 2 * d * b} y2={y - d + 2 * d * b} />}
    </g>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// The toy experiments. Computed once, here, so every chapter draws the same numbers.
// ════════════════════════════════════════════════════════════════════════════

// ── chapter 1 and 5: a made-up dataset and a bootstrap ensemble of cubics ──
export const TRUE_F = (x: number): number => Math.sin(1.5 * x);
export const NOISE_LEFT = 0.3;
export const NOISE_RIGHT = 0.05;

export interface Pt {
  x: number;
  y: number;
}

export const DATA: Pt[] = (() => {
  const rand = mulberry32(7);
  const g = gaussian(rand);
  const pts: Pt[] = [];
  for (let i = 0; i < 35; i++) {
    const x = rand() * 1.4;
    pts.push({ x, y: TRUE_F(x) + NOISE_LEFT * g() });
  }
  for (let i = 0; i < 15; i++) {
    const x = 1.4 + rand() * 1.2;
    pts.push({ x, y: TRUE_F(x) + NOISE_RIGHT * g() });
  }
  return pts;
})();
export const N_NOISY = 35;

export type Cubic = [number, number, number, number];

export function fitCubic(xs: number[], ys: number[]): Cubic {
  const A: number[][] = Array.from({ length: 4 }, () => new Array<number>(5).fill(0));
  for (let k = 0; k < xs.length; k++) {
    const p = [1, xs[k], xs[k] ** 2, xs[k] ** 3];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) A[i][j] += p[i] * p[j];
      A[i][4] += p[i] * ys[k];
    }
  }
  for (let i = 0; i < 4; i++) {
    let piv = i;
    for (let r = i + 1; r < 4; r++) if (Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r;
    [A[i], A[piv]] = [A[piv], A[i]];
    for (let r = 0; r < 4; r++) {
      if (r === i) continue;
      const m = A[r][i] / A[i][i];
      for (let c = i; c < 5; c++) A[r][c] -= m * A[i][c];
    }
  }
  return [0, 1, 2, 3].map((i) => A[i][4] / A[i][i]) as Cubic;
}

export const evalCubic = (c: Cubic, x: number): number => c[0] + c[1] * x + c[2] * x * x + c[3] * x ** 3;

/** the single fit on all 50 points */
export const FIT_ALL: Cubic = fitCubic(
  DATA.map((p) => p.x),
  DATA.map((p) => p.y),
);

/** the bootstrap resamples (indexes into DATA) and the 12 refits */
export const N_FITS = 12;
export const RESAMPLES: number[][] = (() => {
  const rand = mulberry32(1013);
  return Array.from({ length: N_FITS }, () => Array.from({ length: DATA.length }, () => Math.floor(rand() * DATA.length)));
})();
export const FITS: Cubic[] = RESAMPLES.map((idx) =>
  fitCubic(
    idx.map((i) => DATA[i].x),
    idx.map((i) => DATA[i].y),
  ),
);

export const meanFit = (x: number): number => FITS.reduce((s, c) => s + evalCubic(c, x), 0) / N_FITS;
export const spreadAt = (x: number): number => {
  const m = meanFit(x);
  return Math.sqrt(FITS.reduce((a, c) => a + (evalCubic(c, x) - m) ** 2, 0) / N_FITS);
};
/** ≈ 19.6: spread of the twelve curves at x = 3.4 over spread at x = 0.7 */
export const SPREAD_RATIO = spreadAt(3.4) / spreadAt(0.7);
export const FAN_X_MAX = 3.45;

/** chapter 5's learned noise term: root-mean-square residual on the training data, ≈ 0.25 */
export const SIGMA_HAT: number = Math.sqrt(DATA.reduce((a, p) => a + (p.y - meanFit(p.x)) ** 2, 0) / DATA.length);
/** half-widths of the claimed 90% bands */
export const Z90 = 1.645;
export const halfEpi = (x: number) => Z90 * spreadAt(x);
export const halfTotal = (x: number) => Z90 * Math.sqrt(spreadAt(x) ** 2 + SIGMA_HAT ** 2);
export const halfNoise = () => Z90 * NOISE_LEFT;

// ── chapter 2 and 5: a Gaussian process on six observations ────────────────
export const GP_ELL = 0.5;
export const GP_NOISE_VAR = 0.005;
export const rbf = (a: number, b: number, ell = GP_ELL): number => Math.exp(-((a - b) ** 2) / (2 * ell * ell));
export const XO: number[] = [0.4, 1.0, 1.5, 2.9, 3.4, 3.8];
export const YO: number[] = (() => {
  const g = gaussian(mulberry32(11));
  return XO.map((x) => TRUE_F(x) + 0.05 * g());
})();

/** solve M z = b (M small, Gauss-Jordan with pivoting) */
export function solve(M: number[][], b: number[]): number[] {
  const m = M.length;
  const A = M.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < m; i++) {
    let piv = i;
    for (let r = i + 1; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r;
    [A[i], A[piv]] = [A[piv], A[i]];
    for (let r = 0; r < m; r++) {
      if (r === i) continue;
      const mu = A[r][i] / A[i][i];
      for (let c = i; c <= m; c++) A[r][c] -= mu * A[i][c];
    }
  }
  return A.map((r, i) => r[m] / A[i][i]);
}

export const K_OBS: number[][] = XO.map((a) => XO.map((b) => rbf(a, b) + (a === b ? GP_NOISE_VAR : 0)));
const GP_ALPHA = solve(K_OBS, YO);
export const gpMean = (x: number): number => XO.reduce((s, a, i) => s + rbf(a, x) * GP_ALPHA[i], 0);
export const gpSd = (x: number): number => {
  const ks = XO.map((a) => rbf(a, x));
  const v = solve(K_OBS, ks);
  return Math.sqrt(Math.max(0, 1 - ks.reduce((s, kv, i) => s + kv * v[i], 0)));
};

// ── chapter 3, 4 and 5: a 6,000-step Metropolis chain on a banana ──────────
export const LOGP = (x: number, y: number): number => -0.5 * ((x * x) / 4) - (0.5 * (y - 1.2 * ((x * x) / 4 - 1)) ** 2) / 0.3;
export const BANANA = (x: number, y: number): number => Math.exp(LOGP(x, y));
export const MH_STEP = 0.9;
export const N_STEPS = 6000;
export const BURN = 1000;
export const START: [number, number] = [-2.5, 2.2];

export interface ChainStep {
  /** position after this step */
  x: number;
  y: number;
  /** what was proposed to get here */
  px: number;
  py: number;
  ok: boolean;
  /** min(1, p(new) / p(old)) */
  ratio: number;
  /** the uniform draw it was compared with */
  u: number;
}

export function runChain(seed: number, start: [number, number], step: number, n: number): ChainStep[] {
  const rand = mulberry32(seed);
  const g = gaussian(rand);
  let [x, y] = start;
  const out: ChainStep[] = [{ x, y, px: x, py: y, ok: true, ratio: 1, u: 0 }];
  for (let t = 0; t < n; t++) {
    const nx = x + step * g();
    const ny = y + step * g();
    const u = rand();
    const lr = LOGP(nx, ny) - LOGP(x, y);
    const ok = Math.log(u + 1e-12) < lr;
    if (ok) {
      x = nx;
      y = ny;
    }
    out.push({ x, y, px: nx, py: ny, ok, ratio: Math.min(1, Math.exp(lr)), u });
  }
  return out;
}

/** CHAIN[t] is where the walker stands after t steps (CHAIN[0] is the start) */
export const CHAIN: ChainStep[] = runChain(5, START, MH_STEP, N_STEPS);
export const ACC_RATE = CHAIN.slice(1).filter((p) => p.ok).length / N_STEPS; // 0.448

// ── chapter 4 and 5: two islands, and one Gaussian fitted to them ──────────
export interface Mode {
  x: number;
  y: number;
  s: number;
  w: number;
}
export const MODES: Mode[] = [
  { x: -1.2, y: 0.6, s: 0.55, w: 0.65 },
  { x: 1.4, y: -0.5, s: 0.45, w: 0.35 },
];
export const ISLANDS = (x: number, y: number): number =>
  MODES.reduce((s, m) => s + (m.w * Math.exp(-((x - m.x) ** 2 + (y - m.y) ** 2) / (2 * m.s * m.s))) / (2 * Math.PI * m.s * m.s), 0);

/** μx, μy, σx, σy */
export type Theta = [number, number, number, number];
const KG = 40;
const KXS: number[] = Array.from({ length: KG }, (_, i) => -3 + (6 * i) / (KG - 1));
const KDX = 6 / (KG - 1);
const P_GRID: number[] = KXS.flatMap((x) => KXS.map((y) => Math.max(ISLANDS(x, y), 1e-12)));
export const qDens = ([mx, my, a, b]: Theta, x: number, y: number) =>
  Math.exp(-((x - mx) ** 2 / (2 * a * a) + (y - my) ** 2 / (2 * b * b))) / (2 * Math.PI * a * b);

/** KL(q ‖ p) by quadrature on a 40 × 40 grid */
export function klOf(th: Theta): number {
  let s = 0;
  let k = 0;
  for (const x of KXS)
    for (const y of KXS) {
      const q = qDens(th, x, y);
      const p = P_GRID[k++];
      if (q < 1e-12) continue;
      s += q * Math.log(q / p) * KDX * KDX;
    }
  return s;
}

export const VI_STEPS = 60;
export const Q_START: Theta = [0, 1.5, 0.9, 0.9];
export const TRAJ: Theta[] = (() => {
  let th: Theta = [...Q_START];
  const out: Theta[] = [[...th]];
  for (let it = 0; it < VI_STEPS; it++) {
    const grad = th.map((_, i) => {
      const e = 0.02;
      const a = [...th] as Theta;
      const b = [...th] as Theta;
      a[i] += e;
      b[i] -= e;
      return (klOf(a) - klOf(b)) / (2 * e);
    });
    th = th.map((v, i) => Math.max(i >= 2 ? 0.15 : -3, v - 0.25 * grad[i])) as Theta;
    out.push([...th]);
  }
  return out;
})();
export const KL_TRAJ: number[] = TRAJ.map(klOf);
export const KL_FINAL = KL_TRAJ[VI_STEPS]; // 0.42
export const Q_FINAL: Theta = TRAJ[VI_STEPS];
export const WIDE_Q: Theta = [0, 0, 1.6, 1.2];
export const KL_WIDE = klOf(WIDE_Q); // 1.86

/** draws from the two islands (exact), for scatters of "samples" */
export const ISLAND_DRAWS: Pt[] = (() => {
  const rand = mulberry32(404);
  const g = gaussian(rand);
  return Array.from({ length: 900 }, () => {
    const m = rand() < MODES[0].w ? MODES[0] : MODES[1];
    return { x: m.x + m.s * g(), y: m.y + m.s * g() };
  });
})();

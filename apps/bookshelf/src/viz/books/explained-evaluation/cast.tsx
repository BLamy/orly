// Evaluation — the recurring cast: the colours (red = fooled, green = honest, blue = fresh questions,
// amber = the score we were handed), the claim card and its stamps, and the two experiments that chapter 5
// brings back: chapter 1's memorizer and chapter 2's 400-step climb, computed here once.
import type { ReactNode } from 'react';
import { colors, gaussian, mulberry32 } from '../../core';

// ───────────── palette (the plan's look.cast) ─────────────
export const INK = '#f1f5f9';
export const MUTE = '#a9b8cc';
export const DIM = '#64748b';
export const RED = '#fb7185'; // the memorizer, anything that fools you
export const RED_DEEP = '#be123c';
export const GREEN = '#34d399'; // the honest model, true quality, right
export const GREEN_DEEP = '#047857';
export const BLUE = '#60a5fa'; // fresh questions
export const BLUE_HI = '#bfdbfe';
export const AMBER = '#f2b630'; // the benchmark, the claim card: the score we were handed
export const AMBER_DEEP = '#c79100';
export const AMBER_HI = '#fde68a';
export const VIOLET = '#b39dff'; // chapter 4's new model
export const CYAN = '#67e8f9'; // chapter 3's 'yes' class
export const LAVENDER = '#c4b5fd'; // chapter 3's 'no' class
export const NIGHT = '#0b1220';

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
/** progress of item i of n, all from one channel p in 0..1 */
export const stagger = (p: number, i: number, n: number, spread = 1.5) => clamp(p * (n + spread) - i, 0, 1);
/** rough width of a line of UI text */
export const textW = (s: string, size: number) => s.length * size * 0.56;

// ───────────── text ─────────────
export function T({
  x, y, size = 28, color = INK, weight = 500, anchor = 'start', o = 1, family = UI, children, italic, halo = true, ls,
}: {
  x: number; y: number; size?: number; color?: string; weight?: number; anchor?: 'start' | 'middle' | 'end';
  o?: number; family?: string; children: ReactNode; italic?: boolean; halo?: boolean; ls?: number;
}) {
  if (o < 0.01) return null;
  return (
    <text
      x={x} y={y} fontSize={size} fill={color} fontWeight={weight} textAnchor={anchor} opacity={o} fontFamily={family}
      fontStyle={italic ? 'italic' : undefined} letterSpacing={ls}
      stroke={halo ? NIGHT : undefined} strokeWidth={halo ? Math.max(4, size * 0.16) : undefined}
      strokeLinejoin="round" paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** A soft round glow made of a radial gradient (cheap, no filters). */
export function Glow({ id, x, y, r, color, o = 1 }: { id: string; x: number; y: number; r: number; color: string; o?: number }) {
  if (o < 0.01) return null;
  const gid = `${id}-glow-${color.replace('#', '')}`;
  return (
    <g opacity={o}>
      <defs>
        <radialGradient id={gid}>
          <stop offset="0" stopColor={color} stopOpacity={0.55} />
          <stop offset="0.35" stopColor={color} stopOpacity={0.18} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r} fill={`url(#${gid})`} />
    </g>
  );
}

/** A glowing dot with a bright core and a rim. */
export function Bead({ x, y, r, color, o = 1, ring = 0, ringColor }: { x: number; y: number; r: number; color: string; o?: number; ring?: number; ringColor?: string }) {
  if (o < 0.01) return null;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r * 2.2} fill={color} opacity={0.12} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.4} fill="#fff" opacity={0.45} />
      {ring > 0.01 && (
        <circle cx={x} cy={y} r={r + 7} fill="none" stroke={ringColor ?? color} strokeWidth={3} opacity={ring} />
      )}
    </g>
  );
}

/** A horizontal bracket from x0 to x1 at y, opening downward (dir 1) or upward (dir -1). */
export function HBracket({ x0, x1, y, dir = 1, color = INK, o = 1, w = 2.5 }: { x0: number; x1: number; y: number; dir?: number; color?: string; o?: number; w?: number }) {
  if (o < 0.01) return null;
  const h = 12 * dir;
  const m = (x0 + x1) / 2;
  return (
    <path
      d={`M${x0} ${y + h} L${x0} ${y} L${m - 8} ${y} L${m} ${y - 8 * dir} L${m + 8} ${y} L${x1} ${y} L${x1} ${y + h}`}
      fill="none" stroke={color} strokeWidth={w} strokeLinejoin="round" opacity={o}
    />
  );
}

/** A vertical bracket from y0 to y1 at x, pointing right (dir 1) or left (dir -1). */
export function VBracket({ y0, y1, x, dir = 1, color = INK, o = 1, w = 2.5 }: { y0: number; y1: number; x: number; dir?: number; color?: string; o?: number; w?: number }) {
  if (o < 0.01) return null;
  const h = -12 * dir;
  const m = (y0 + y1) / 2;
  return (
    <path
      d={`M${x + h} ${y0} L${x} ${y0} L${x} ${m - 8} L${x + 8 * dir} ${m} L${x} ${m + 8} L${x} ${y1} L${x + h} ${y1}`}
      fill="none" stroke={color} strokeWidth={w} strokeLinejoin="round" opacity={o}
    />
  );
}

/** A rubber stamp: it lands from large to its size as u goes 0 → 1. */
export function Stamp({ x, y, text, color = RED, u, rot = -8, size = 26, o = 1 }: { x: number; y: number; text: string; color?: string; u: number; rot?: number; size?: number; o?: number }) {
  if (u < 0.01 || o < 0.01) return null;
  const k = lerp(1.7, 1, smooth(u));
  const w = textW(text, size) + 34;
  const h = size + 24;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} opacity={clamp(u * 1.6) * o}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill={NIGHT} fillOpacity={0.82} stroke={color} strokeWidth={3.5} />
      <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} rx={5} fill="none" stroke={color} strokeWidth={1.2} opacity={0.6} />
      <text x={0} y={size * 0.36} fontSize={size} fontWeight={800} fill={color} textAnchor="middle" fontFamily={UI} letterSpacing={1}>
        {text}
      </text>
    </g>
  );
}

// ───────────── the claim card and its seals ─────────────
export const SEAL_COLORS = [AMBER, BLUE, GREEN]; // luck, provenance, time
/** where each seal sits on the card, in card units */
export const SEAL_SLOTS = [
  { x: -84, y: 80 },
  { x: 0, y: 90 },
  { x: 84, y: 80 },
];

/** A round seal with an icon: 0 = luck (a die), 1 = provenance (a magnifier), 2 = time (an hourglass). */
export function Seal({ kind, x, y, u = 1, r = 30, o = 1 }: { kind: number; x: number; y: number; u?: number; r?: number; o?: number }) {
  if (u < 0.01 || o < 0.01) return null;
  const c = SEAL_COLORS[kind];
  const k = lerp(1.8, 1, smooth(u)) * (r / 30);
  return (
    <g transform={`translate(${x} ${y}) scale(${k}) rotate(${-10 + kind * 10})`} opacity={clamp(u * 1.5) * o}>
      <circle r={30} fill={NIGHT} stroke={c} strokeWidth={4} />
      <circle r={23} fill="none" stroke={c} strokeWidth={1.3} opacity={0.7} />
      {kind === 0 && (
        <g>
          <rect x={-12} y={-12} width={24} height={24} rx={5} fill="none" stroke={c} strokeWidth={3} />
          <circle cx={-5} cy={-5} r={2.6} fill={c} />
          <circle cx={5} cy={5} r={2.6} fill={c} />
          <circle cx={0} cy={0} r={2.6} fill={c} />
        </g>
      )}
      {kind === 1 && (
        <g fill="none" stroke={c} strokeWidth={3.5} strokeLinecap="round">
          <circle cx={-3} cy={-3} r={9} />
          <line x1={4} y1={4} x2={12} y2={12} />
        </g>
      )}
      {kind === 2 && (
        <g fill="none" stroke={c} strokeWidth={3} strokeLinejoin="round">
          <path d="M-10 -13 H10 L0 0 L10 13 H-10 L0 0 Z" />
          <path d="M-5 9 H5 L0 4 Z" fill={c} />
        </g>
      )}
    </g>
  );
}

export const CARD_W = 250;
export const CARD_H = 150;

/** The amber claim card, '+1 point' on the benchmark, centred on (x, y). `grey` drains its colour.
 *  `stamps` are three small round marks along its bottom edge, one per gate (0..1 each). */
export function ClaimCard({
  id, x, y, s = 1, o = 1, grey = 0, stamps = [0, 0, 0], tilt = 0, sub = 'on the benchmark',
}: {
  id: string; x: number; y: number; s?: number; o?: number; grey?: number; stamps?: number[]; tilt?: number; sub?: string;
}) {
  if (o < 0.01) return null;
  const col = grey > 0.5 ? DIM : AMBER;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`} opacity={o}>
      <defs>
        <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor={grey > 0.5 ? '#273142' : '#3a2a07'} />
          <stop offset="1" stopColor={grey > 0.5 ? '#151b26' : '#1a1304'} />
        </linearGradient>
      </defs>
      <rect x={-CARD_W / 2 + 6} y={-CARD_H / 2 + 10} width={CARD_W} height={CARD_H} rx={18} fill="#000" opacity={0.35} />
      <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={18} fill={`url(#${id}-card)`} stroke={col} strokeWidth={3} />
      <rect x={-CARD_W / 2 + 8} y={-CARD_H / 2 + 8} width={CARD_W - 16} height={3} rx={1.5} fill={col} opacity={0.35} />
      <text x={0} y={-4} fontSize={56} fontWeight={800} fill={grey > 0.5 ? MUTE : AMBER_HI} textAnchor="middle" fontFamily={UI}>
        +1 point
      </text>
      <text x={0} y={36} fontSize={25} fontWeight={600} fill={grey > 0.5 ? DIM : AMBER} textAnchor="middle" fontFamily={UI}>
        {sub}
      </text>
      {stamps.map((u, i) => (u > 0.01 ? <Seal key={i} kind={i} x={SEAL_SLOTS[i].x} y={SEAL_SLOTS[i].y} u={u} /> : null))}
    </g>
  );
}

// ───────────── chapter 1's experiment: the memorizer and the honest model ─────────────
// Twelve noisy samples of sin(1.7x) (our own example), a degree-11 fit through all of them (12 knobs),
// a degree-3 fit (4 knobs), and 24 fresh samples of the same pattern.
const f1 = (x: number): number => Math.sin(1.7 * x);
const g1 = gaussian(mulberry32(6));
export const XT: number[] = Array.from({ length: 12 }, (_, i) => -2 + (4 * i) / 11);
export const YT: number[] = XT.map((x) => f1(x) + 0.15 * g1());

function polyfit(X: number[], Y: number[], deg: number): number[] {
  const n = deg + 1;
  const A = X.map((x) => Array.from({ length: n }, (_, k) => x ** k));
  const M = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) for (let p = 0; p < X.length; p++) M[i][j] += A[p][i] * A[p][j];
    for (let p = 0; p < X.length; p++) M[i][n] += A[p][i] * Y[p];
  }
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let rw = c + 1; rw < n; rw++) if (Math.abs(M[rw][c]) > Math.abs(M[piv][c])) piv = rw;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let rw = 0; rw < n; rw++) {
      if (rw === c) continue;
      const k = M[rw][c] / M[c][c];
      for (let j = c; j <= n; j++) M[rw][j] -= k * M[c][j];
    }
  }
  return M.map((row, i) => row[n] / M[i][i]);
}
export const evalp = (c: number[], x: number): number => c.reduce((a, ci, i) => a + ci * x ** i, 0);
export const C11 = polyfit(XT, YT, 11);
export const C3 = polyfit(XT, YT, 3);
export const truePattern = f1;

const g1b = gaussian(mulberry32(55));
export const XF: number[] = Array.from({ length: 24 }, (_, i) => -1.9 + (3.8 * i) / 23);
export const YF: number[] = XF.map((x) => f1(x) + 0.15 * g1b());
const mse = (X: number[], Y: number[], c: number[]): number => X.reduce((a, x, i) => a + (evalp(c, x) - Y[i]) ** 2, 0) / X.length;
export const MSE_TRAIN_11 = mse(XT, YT, C11); // ≈ 3e-18
export const MSE_FRESH_11 = mse(XF, YF, C11); // 3.74
export const MSE_TRAIN_3 = mse(XT, YT, C3); // 0.025
export const MSE_FRESH_3 = mse(XF, YF, C3); // 0.031
/** dots 1, 3, 5, 7, 9 and 11 leaked into the benchmark */
export const LEAK_IDX = [0, 2, 4, 6, 8, 10];

// ───────────── chapter 2's experiment: 400 gradient steps on the benchmark ─────────────
export const T_TRUE = (x: number): number => Math.exp(-((x - 1) ** 2));
export const PROXY = (x: number): number => T_TRUE(x) + 3.0 / (1 + Math.exp(-1.8 * (x - 2.2)));
export const N_STEPS = 400;
export interface ClimbPt {
  th: number;
  t: number;
  p: number;
}
export const PATH: ClimbPt[] = (() => {
  let th = -0.5;
  const out: ClimbPt[] = [{ th, t: T_TRUE(th), p: PROXY(th) }];
  for (let i = 0; i < N_STEPS; i++) {
    const d = (PROXY(th + 1e-4) - PROXY(th - 1e-4)) / 2e-4;
    th += 0.02 * d;
    out.push({ th, t: T_TRUE(th), p: PROXY(th) });
  }
  return out;
})();
export const PEAK_STEP = PATH.reduce((best, q, i) => (q.t > PATH[best].t ? i : best), 0); // 104
export const FINAL = PATH[N_STEPS]; // benchmark 2.69, quality 0.003
export function pathAt(step: number): ClimbPt {
  const f = clamp(step, 0, N_STEPS);
  const i = Math.floor(f);
  const t = f - i;
  const a = PATH[i];
  const b = PATH[Math.min(N_STEPS, i + 1)];
  return { th: lerp(a.th, b.th, t), t: lerp(a.t, b.t, t), p: lerp(a.p, b.p, t) };
}

/** The two score traces of the climb (benchmark amber, quality green), steps 0..upTo, in a box. */
export function ClimbTraces({
  x0, x1, y0, unit, upTo, o = 1, w = 4,
}: { x0: number; x1: number; y0: number; unit: number; upTo: number; o?: number; w?: number }) {
  if (o < 0.01 || upTo <= 0) return null;
  const n = Math.max(1, Math.min(N_STEPS, Math.ceil(upTo)));
  const sx = (i: number) => x0 + (i / N_STEPS) * (x1 - x0);
  let dp = '';
  let dt = '';
  for (let i = 0; i <= n; i += 2) {
    const q = i === n ? pathAt(upTo) : PATH[i];
    const xx = sx(i === n ? upTo : i).toFixed(1);
    dp += `${i === 0 ? 'M' : 'L'}${xx} ${(y0 - q.p * unit).toFixed(1)}`;
    dt += `${i === 0 ? 'M' : 'L'}${xx} ${(y0 - q.t * unit).toFixed(1)}`;
  }
  const end = pathAt(upTo);
  return (
    <g opacity={o}>
      <path d={dt} fill="none" stroke={GREEN} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
      <path d={dp} fill="none" stroke={AMBER} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
      <Bead x={sx(upTo)} y={y0 - end.t * unit} r={6} color={GREEN} />
      <Bead x={sx(upTo)} y={y0 - end.p * unit} r={6} color={AMBER} />
    </g>
  );
}

// Verifiable Rewards: the recurring cast.
// A candidate is always a small blue tile with three grey code lines; a green ring means it passed the tests, a red
// ring that it failed. The preference judge is always an amber dial with a needle. The test suite is always a green
// slab with a column of check boxes. The policy is always a row of glass tubes of blue liquid: how full a tube is,
// is how likely the policy is to pick that strategy. Red always means the exploit, a failure or trouble; green means
// passes; amber means the preference judge.
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

// ── palette ───────────────────────────────────────────────────────────────
export const INK = '#eef2f7';
export const SOFT = '#c6d2e1';
export const DIM = '#93a6bf';
export const CAND = '#6fa8dc';
export const JUDGE = '#e08a1e';
export const JUDGE_LIT = '#fbbf24';
export const SLAB = '#2e9e5b';
export const PASS = '#34d399';
export const POLICY = '#1f6fb2';
export const POLICY_LIT = '#5aa9ec';
export const BAD = '#f0625a';
export const TRUTH = '#7cc0ff';
export const HALO = '#05080f';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

/** the twelve honest strategies' true chances of passing, used in chapters 2 to 5 */
export const HONEST = [0.02, 0.05, 0.08, 0.1, 0.15, 0.2, 0.28, 0.35, 0.45, 0.55, 0.7, 0.85];

// ── small maths ───────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;

// ── the trainer every chapter from 2 on runs ──────────────────────────────
export interface TrainStep {
  pi: number[];
  /** expected reward from the verifier the policy is trained on */
  verif: number;
  /** expected true correctness */
  truth: number;
  /** the batch drawn at this step: strategy and reward of each attempt */
  acts: number[];
  rs: number[];
}

const softmax = (th: number[]): number[] => {
  const m = Math.max(...th);
  const e = th.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};

/**
 * A softmax policy over strategies, trained by policy gradient on pass/fail rewards. `group` true is the
 * group-relative rule (reward minus group mean, divided by the group spread); false is a plain batch-mean baseline.
 * Returns the state before every step 0..steps.
 */
export function train(o: {
  pVerif: number[];
  pTrue?: number[];
  batch: number;
  lr: number;
  steps: number;
  seed: number;
  group: boolean;
}): TrainStep[] {
  const K = o.pVerif.length;
  const pTrue = o.pTrue ?? o.pVerif;
  const rand = mulberry32(o.seed);
  let theta = new Array<number>(K).fill(0);
  const hist: TrainStep[] = [];
  for (let t = 0; t <= o.steps; t++) {
    const pi = softmax(theta);
    const acts: number[] = [];
    const rs: number[] = [];
    for (let b = 0; b < o.batch; b++) {
      const u = rand();
      let a = K - 1;
      let c = 0;
      for (let i = 0; i < K; i++) {
        c += pi[i];
        if (u < c) {
          a = i;
          break;
        }
      }
      acts.push(a);
      rs.push(rand() < o.pVerif[a] ? 1 : 0);
    }
    hist.push({
      pi,
      verif: pi.reduce((s, p, i) => s + p * o.pVerif[i], 0),
      truth: pi.reduce((s, p, i) => s + p * pTrue[i], 0),
      acts,
      rs,
    });
    const mean = rs.reduce((a, b) => a + b, 0) / o.batch;
    const sd = Math.sqrt(rs.reduce((a, r) => a + (r - mean) ** 2, 0) / o.batch);
    const adv = rs.map((r) => (o.group ? (sd > 0 ? (r - mean) / (sd + 1e-4) : 0) : r - mean));
    const grad = new Array<number>(K).fill(0);
    for (let b = 0; b < o.batch; b++)
      for (let j = 0; j < K; j++) grad[j] += adv[b] * ((j === acts[b] ? 1 : 0) - pi[j]);
    theta = theta.map((x, j) => x + (o.lr * grad[j]) / o.batch);
  }
  return hist;
}

/** the policy at a fractional step */
export function piAt(hist: TrainStep[], s: number): number[] {
  const c = Math.max(0, Math.min(hist.length - 1, s));
  const i = Math.floor(c);
  const j = Math.min(hist.length - 1, i + 1);
  const f = c - i;
  return hist[i].pi.map((v, k) => v + f * (hist[j].pi[k] - v));
}
export function valAt(hist: TrainStep[], s: number, key: 'verif' | 'truth'): number {
  const c = Math.max(0, Math.min(hist.length - 1, s));
  const i = Math.floor(c);
  const j = Math.min(hist.length - 1, i + 1);
  return lerp(hist[i][key], hist[j][key], c - i);
}

// ── text ──────────────────────────────────────────────────────────────────
/** Stage text with a dark halo, so it stays readable over dots and lines. */
export function Txt({
  x,
  y,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 600,
  opacity = 1,
  family = ui,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  family?: string;
  children: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={family}
      opacity={Math.min(1, opacity)}
      stroke={HALO}
      strokeWidth={Math.max(4, size * 0.16)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── arrows ────────────────────────────────────────────────────────────────
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  color,
  width = 5,
  head = 16,
  grow = 1,
  opacity = 1,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width?: number;
  head?: number;
  grow?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01 || grow <= 0.01) return null;
  const ex = lerp(x1, x2, grow);
  const ey = lerp(y1, y2, grow);
  const len = Math.hypot(ex - x1, ey - y1);
  if (len < 1) return null;
  const ux = (ex - x1) / len;
  const uy = (ey - y1) / len;
  const h = Math.min(head, len * 0.6);
  const bx = ex - ux * h;
  const by = ey - uy * h;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path
        d={`M${ex},${ey} L${bx - uy * h * 0.6},${by + ux * h * 0.6} L${bx + uy * h * 0.6},${by - ux * h * 0.6} Z`}
        fill={color}
      />
    </g>
  );
}

// ── the candidate ─────────────────────────────────────────────────────────
/** A small tile with three code lines. `ring` > 0 is a green ring (passed), < 0 a red one (failed). */
export function Candidate({
  x,
  y,
  s = 40,
  ring = 0,
  color = CAND,
  opacity = 1,
  glow = 0,
}: {
  x: number;
  y: number;
  s?: number;
  ring?: number;
  color?: string;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.01) return null;
  const r = s * 0.2;
  const ringC = ring > 0 ? PASS : BAD;
  const ru = Math.abs(ring);
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      {glow > 0 && <circle r={s * 0.95} fill={color} opacity={0.18 * glow} />}
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={r} fill="#10233a" stroke={color} strokeWidth={Math.max(1.5, s * 0.06)} />
      <rect x={-s / 2 + 2} y={-s / 2 + 2} width={s - 4} height={s * 0.32} rx={r * 0.7} fill="#ffffff" opacity={0.07} />
      {[0.3, 0.52, 0.42].map((w, i) => (
        <line
          key={i}
          x1={-s * 0.28 + (i === 1 ? s * 0.08 : 0)}
          x2={-s * 0.28 + (i === 1 ? s * 0.08 : 0) + s * w * 1.1}
          y1={-s * 0.2 + i * s * 0.2}
          y2={-s * 0.2 + i * s * 0.2}
          stroke="#9fb3c8"
          strokeWidth={Math.max(1.5, s * 0.07)}
          strokeLinecap="round"
          opacity={0.85}
        />
      ))}
      {ru > 0.01 && (
        <rect
          x={-s / 2 - s * 0.16}
          y={-s / 2 - s * 0.16}
          width={s * 1.32}
          height={s * 1.32}
          rx={r * 1.6}
          fill="none"
          stroke={ringC}
          strokeWidth={Math.max(2.5, s * 0.09)}
          opacity={ru}
        />
      )}
    </g>
  );
}

// ── the preference judge ──────────────────────────────────────────────────
/** An amber dial. `v` 0..1 is the needle across the scale (more than 1 is past the end). `crack` 0..1 draws a crack. */
export function JudgeDial({
  id,
  x,
  y,
  r,
  v,
  crack = 0,
  opacity = 1,
  grey = 0,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  v: number;
  crack?: number;
  opacity?: number;
  grey?: number;
}) {
  if (opacity <= 0.01) return null;
  const a0 = -Math.PI * 0.75;
  const a1 = Math.PI * 0.75;
  const ang = lerp(a0, a1, v);
  const pol = (a: number, rr: number): [number, number] => [Math.sin(a) * rr, -Math.cos(a) * rr];
  const rim = mix(JUDGE, '#6b7280', grey);
  const lit = mix(JUDGE_LIT, '#9ca3af', grey);
  const ticks = Array.from({ length: 11 }, (_, i) => lerp(a0, a1, i / 10));
  const arc = (rr: number, from: number, to: number) => {
    const [sx, sy] = pol(from, rr);
    const [ex, ey] = pol(to, rr);
    return `M${sx},${sy} A${rr},${rr} 0 ${to - from > Math.PI ? 1 : 0} 1 ${ex},${ey}`;
  };
  const [nx, ny] = pol(ang, r * 0.74);
  const crackPts: [number, number][] = [
    [0.52, -0.42],
    [0.3, -0.2],
    [0.36, 0.05],
    [0.12, 0.22],
    [0.18, 0.5],
  ];
  const crackD = crackPts.map((p, i) => `${i ? 'L' : 'M'}${p[0] * r},${p[1] * r}`).join(' ');
  const branchD = `M${0.3 * r},${-0.2 * r} L${0.05 * r},${-0.34 * r} L${-0.12 * r},${-0.3 * r} M${0.36 * r},${0.05 * r} L${0.62 * r},${0.14 * r}`;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <defs>
        <radialGradient id={`${id}-face`} cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor={mix('#3a2608', '#2a2d33', grey)} />
          <stop offset="1" stopColor="#0d0904" />
        </radialGradient>
        <linearGradient id={`${id}-bezel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lit} />
          <stop offset="0.55" stopColor={rim} />
          <stop offset="1" stopColor={mix(rim, '#000000', 0.55)} />
        </linearGradient>
      </defs>
      <circle r={r * 1.18} fill={rim} opacity={0.08} />
      <circle r={r} fill={`url(#${id}-bezel)`} />
      <circle r={r * 0.9} fill={`url(#${id}-face)`} />
      <path d={arc(r * 0.78, a0, a1)} fill="none" stroke={rim} strokeWidth={Math.max(2, r * 0.035)} opacity={0.55} />
      <path d={arc(r * 0.78, lerp(a0, a1, 0.75), a1)} fill="none" stroke={lit} strokeWidth={Math.max(3, r * 0.06)} />
      {ticks.map((a, i) => {
        const [x1, y1] = pol(a, r * 0.7);
        const [x2, y2] = pol(a, r * (i % 5 === 0 ? 0.6 : 0.65));
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={lit} strokeWidth={Math.max(1.5, r * 0.025)} opacity={0.8} />;
      })}
      <line x1={0} y1={0} x2={nx} y2={ny} stroke={mix('#fff4dc', '#e5e7eb', grey)} strokeWidth={Math.max(2.5, r * 0.045)} strokeLinecap="round" />
      <circle r={r * 0.09} fill={lit} />
      <ellipse cx={-r * 0.28} cy={-r * 0.42} rx={r * 0.42} ry={r * 0.2} fill="#ffffff" opacity={0.09} transform={`rotate(-28 ${-r * 0.28} ${-r * 0.42})`} />
      {crack > 0.01 && (
        <g fill="none" stroke="#fff7e6" strokeLinecap="round" strokeLinejoin="round">
          <path d={crackD} strokeWidth={Math.max(1.5, r * 0.022)} pathLength={1} strokeDasharray={`${crack} 1`} opacity={0.95} />
          <path d={branchD} strokeWidth={Math.max(1, r * 0.014)} pathLength={1} strokeDasharray={`${clamp01(crack * 1.4 - 0.4)} 1`} opacity={0.8} />
        </g>
      )}
    </g>
  );
}

// ── the test suite ────────────────────────────────────────────────────────
/**
 * A green slab with a column of check boxes. `marks[i]` > 0 draws a tick to that extent, < 0 a cross.
 * `glow` 0..1 lights the slab.
 */
export function TestSlab({
  id,
  x,
  y,
  w,
  h,
  marks,
  opacity = 1,
  glow = 0,
  boxColor,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  marks: number[];
  opacity?: number;
  glow?: number;
  boxColor?: (i: number) => string | undefined;
}) {
  if (opacity <= 0.01) return null;
  const n = marks.length;
  const pad = Math.min(w, h) * 0.12;
  const bs = Math.min(w * 0.34, (h - pad * 2) / n - pad * 0.6);
  const gap = (h - pad * 2 - bs * n) / Math.max(1, n - 1);
  const bx = -w / 2 + pad;
  const depth = Math.max(4, w * 0.06);
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <defs>
        <linearGradient id={`${id}-slab`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4cc985" />
          <stop offset="0.45" stopColor={SLAB} />
          <stop offset="1" stopColor="#14532d" />
        </linearGradient>
      </defs>
      {glow > 0.01 && <rect x={-w / 2 - 18} y={-h / 2 - 18} width={w + 36} height={h + 36} rx={w * 0.2} fill={PASS} opacity={0.14 * glow} />}
      <rect x={-w / 2 + depth} y={-h / 2 + depth} width={w} height={h} rx={w * 0.1} fill="#0b2b19" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.1} fill={`url(#${id}-slab)`} />
      <rect x={-w / 2 + 1.5} y={-h / 2 + 1.5} width={w - 3} height={h - 3} rx={w * 0.09} fill="none" stroke="#a7f3d0" strokeWidth={1.5} opacity={0.45} />
      {marks.map((m, i) => {
        const by = -h / 2 + pad + i * (bs + gap);
        const tick = m > 0;
        const u = Math.abs(m);
        const lineX = bx + bs + pad * 0.7;
        const lineW = w / 2 - pad - lineX;
        const bc = boxColor?.(i);
        return (
          <g key={i}>
            <rect x={bx} y={by} width={bs} height={bs} rx={bs * 0.2} fill="#08200f" stroke={bc ?? '#bbf7d0'} strokeWidth={Math.max(1.5, bs * 0.06)} opacity={0.95} />
            {lineW > 6 && (
              <line x1={lineX} x2={lineX + lineW * (0.6 + 0.4 * ((i * 7) % 3) / 2)} y1={by + bs / 2} y2={by + bs / 2} stroke="#d1fae5" strokeWidth={Math.max(2, bs * 0.12)} strokeLinecap="round" opacity={0.45} />
            )}
            {u > 0.01 &&
              (tick ? (
                <path
                  d={`M${bx + bs * 0.2},${by + bs * 0.52} L${bx + bs * 0.42},${by + bs * 0.74} L${bx + bs * 0.82},${by + bs * 0.26}`}
                  fill="none"
                  stroke="#6ee7b7"
                  strokeWidth={Math.max(2.5, bs * 0.16)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray={`${u} 1`}
                />
              ) : (
                <path
                  d={`M${bx + bs * 0.24},${by + bs * 0.24} L${bx + bs * 0.76},${by + bs * 0.76} M${bx + bs * 0.76},${by + bs * 0.24} L${bx + bs * 0.24},${by + bs * 0.76}`}
                  fill="none"
                  stroke={BAD}
                  strokeWidth={Math.max(2.5, bs * 0.16)}
                  strokeLinecap="round"
                  pathLength={2}
                  strokeDasharray={`${u * 2} 2`}
                />
              ))}
          </g>
        );
      })}
    </g>
  );
}

// ── the policy ────────────────────────────────────────────────────────────
export interface TubeLayout {
  x0: number;
  /** tube pitch */
  dx: number;
  /** tube width */
  w: number;
  /** y of the tube floor */
  base: number;
  /** height of a full tube (probability 1) */
  h: number;
}
export const tubeX = (L: TubeLayout, i: number) => L.x0 + i * L.dx;

/** Glass tubes of blue liquid: the liquid in tube i is the policy's chance of picking strategy i, to scale. */
export function PolicyTubes({
  id,
  L,
  pi,
  color = (_i: number) => POLICY,
  opacity = 1,
  glass = 1,
  appear = 1,
  wobble = 0,
}: {
  id: string;
  L: TubeLayout;
  pi: number[];
  color?: (i: number) => string;
  opacity?: number;
  glass?: number;
  /** 0..1, tubes rise out of the floor one after another */
  appear?: number;
  /** a slow phase, for the liquid's surface to breathe */
  wobble?: number;
}) {
  if (opacity <= 0.01) return null;
  const n = pi.length;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.16} />
          <stop offset="0.25" stopColor="#ffffff" stopOpacity={0.03} />
          <stop offset="0.8" stopColor="#ffffff" stopOpacity={0.02} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0.1} />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000000" stopOpacity={0.35} />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity={0.18} />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity={0.02} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.4} />
        </linearGradient>
      </defs>
      {pi.map((p, i) => {
        const a = stag(appear, i, n, 3);
        if (a <= 0.01) return null;
        const x = tubeX(L, i) - L.w / 2;
        const th = L.h * a;
        const top = L.base - th;
        const lh = Math.max(0, p * L.h * a);
        const c = color(i);
        const wob = Math.sin(wobble * 2 + i * 1.7) * Math.min(1.5, lh * 0.05);
        const ly = L.base - lh + wob;
        return (
          <g key={i}>
            {lh > 0.5 && (
              <>
                <rect x={x} y={ly} width={L.w} height={L.base - ly} fill={c} rx={2} />
                <rect x={x} y={ly} width={L.w} height={L.base - ly} fill={`url(#${id}-shade)`} rx={2} />
                <ellipse cx={x + L.w / 2} cy={ly} rx={L.w / 2} ry={Math.min(4, L.w * 0.1)} fill={mix(c, '#ffffff', 0.45)} opacity={0.85} />
                {lh > 40 && <rect x={x} y={ly - 10} width={L.w} height={14} fill={c} opacity={0.12} rx={3} />}
              </>
            )}
            <rect x={x} y={top} width={L.w} height={th} rx={L.w * 0.18} fill={`url(#${id}-glass)`} stroke="#dbeafe" strokeOpacity={0.28 * glass} strokeWidth={1.5} />
            <line x1={x + L.w * 0.2} x2={x + L.w * 0.2} y1={top + 8} y2={L.base - 6} stroke="#ffffff" strokeOpacity={0.14 * glass} strokeWidth={2} strokeLinecap="round" />
          </g>
        );
      })}
      <line x1={L.x0 - L.dx / 2} x2={tubeX(L, n - 1) + L.dx / 2} y1={L.base + 2} y2={L.base + 2} stroke="#cbd5e1" strokeOpacity={0.35 * clamp01(appear * 3)} strokeWidth={2} />
    </g>
  );
}

/** The policy closed up: one glass block of blue liquid, before it opens into its tubes. */
export function PolicyBlock({
  id,
  x,
  y,
  w,
  h,
  opacity = 1,
  glow = 0,
  wobble = 0,
  dashed = false,
  color = POLICY,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  glow?: number;
  wobble?: number;
  dashed?: boolean;
  color?: string;
}) {
  if (opacity <= 0.01) return null;
  const lv = y - h / 2 + h * 0.18 + Math.sin(wobble * 2) * 3;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-liq`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={mix(color, '#000000', 0.35)} />
          <stop offset="0.35" stopColor={mix(color, '#ffffff', 0.25)} />
          <stop offset="0.7" stopColor={color} />
          <stop offset="1" stopColor={mix(color, '#000000', 0.45)} />
        </linearGradient>
      </defs>
      {glow > 0.01 && <rect x={x - w / 2 - 24} y={y - h / 2 - 24} width={w + 48} height={h + 48} rx={34} fill={color} opacity={0.16 * glow} />}
      {!dashed && (
        <>
          <rect x={x - w / 2} y={lv} width={w} height={y + h / 2 - lv} rx={10} fill={`url(#${id}-liq)`} />
          <ellipse cx={x} cy={lv} rx={w / 2 - 2} ry={6} fill={mix(color, '#ffffff', 0.5)} opacity={0.8} />
        </>
      )}
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx={18}
        fill={dashed ? '#ffffff' : 'none'}
        fillOpacity={dashed ? 0.03 : 0}
        stroke="#dbeafe"
        strokeOpacity={dashed ? 0.6 : 0.4}
        strokeWidth={2.5}
        strokeDasharray={dashed ? '12 9' : undefined}
      />
      {!dashed && <line x1={x - w / 2 + 14} x2={x - w / 2 + 14} y1={y - h / 2 + 18} y2={y + h / 2 - 14} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
}

// ── the exploit ───────────────────────────────────────────────────────────
/** A lock-pick hook: a thin red rod with a small upturned hook at its tip. */
export function LockPick({ x, y, s = 40, opacity = 1, rot = 0 }: { x: number; y: number; s?: number; opacity?: number; rot?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) rotate(${rot}) scale(${s / 40})`}>
      <rect x={-22} y={-4} width={14} height={8} rx={3} fill={BAD} />
      <path d="M-8,0 L14,0 L18,-6 L22,-6" fill="none" stroke={BAD} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** A padlock, for held-out tests the policy never sees. */
export function Padlock({ x, y, s = 30, color = SOFT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s / 30})`}>
      <path d="M-8,-2 L-8,-9 A8,8 0 0 1 8,-9 L8,-2" fill="none" stroke={color} strokeWidth={3.5} />
      <rect x={-12} y={-3} width={24} height={18} rx={4} fill={color} />
      <circle cx={0} cy={5} r={2.6} fill={HALO} />
    </g>
  );
}

/** A thick strike-through, drawn on to `u`. */
export function Strike({ x1, y1, x2, y2, u, color = BAD, width = 6 }: { x1: number; y1: number; x2: number; y2: number; u: number; color?: string; width?: number }) {
  if (u <= 0.01) return null;
  return <line x1={x1} y1={y1} x2={lerp(x1, x2, u)} y2={lerp(y1, y2, u)} stroke={color} strokeWidth={width} strokeLinecap="round" />;
}

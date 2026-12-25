// Synthetic Data: the recurring cast. The true world (teal bell), the model (coral filled bell), a sample
// (amber dot), the filter (violet gate) and a kept sample (green ring with a check), plus the toy runs
// that chapters 1 to 3 and 5 all draw from (seed 25, fifty samples a generation, thirty generations).
import type { ReactNode } from 'react';
import { colors, gaussian, mulberry32 } from '../../core';

export const BOOK = 'explained-synthetic-data';

// The plan's colours, lifted a little where the plan's hex is too dark to read on a near-black stage.
export const TRUTH = '#2ec4c0'; // the true world (plan: teal #198a8a)
export const TRUTH_DEEP = '#198a8a';
export const MODEL = '#ef6457'; // the model, and trouble (plan: coral #e0574f)
export const SAMPLE = '#f0b429'; // a sample
export const FILTER = '#a07cff'; // the filter (plan: violet #8b5cf6)
export const FILTER_DEEP = '#8b5cf6';
export const KEPT = '#45c486'; // a kept sample (plan: green #3fb37f)
export const INK = '#eef2f7'; // near-white words
export const QUIET = '#9aa6b8'; // muted words, still readable
export const FONT = colors.font.ui;

// ---------------------------------------------------------------------------------------------
// Small maths.
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
/** Progress of `p` through [a, b], clamped. */
export const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
/** Staggered progress of item i of n, from one channel running 0 to 1. */
export const stag = (p: number, i: number, n: number, spread = 3) => clamp(p * (n + spread) - i, 0, spread) / spread;
export const gauss = (x: number, mu: number, sd: number) =>
  Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
/** Standard normal tail P(Z > z). */
export function normTail(z: number): number {
  // Abramowitz and Stegun 26.2.17
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? p : 1 - p;
}

// ---------------------------------------------------------------------------------------------
// The toy runs. The same recursion as the old scenes: start at mean 0 and spread 1, draw fifty
// samples from the current fit, refit mean and spread by maximum likelihood, repeat thirty times.
export const M = 50;
export const GENS = 30;
export interface Gen {
  mu: number;
  sd: number;
  samples: number[];
}
function runLoop(filtered: boolean): Gen[] {
  const rand = mulberry32(25);
  const g = gaussian(rand);
  const phi = (x: number, m: number, s: number) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / s;
  let mu = 0;
  let sd = 1;
  const hist: Gen[] = [{ mu, sd, samples: [] }];
  for (let gen = 1; gen <= GENS; gen++) {
    const xs: number[] = [];
    let guard = 0;
    while (xs.length < M && guard < 100000) {
      guard++;
      const x = mu + sd * g();
      if (filtered) {
        const acc = Math.min(1, phi(x, 0, 1) / phi(x, mu, sd));
        if (rand() >= acc) continue;
      }
      xs.push(x);
    }
    const m = xs.reduce((a, b) => a + b, 0) / M;
    const v = xs.reduce((a, x) => a + (x - m) ** 2, 0) / M;
    mu = m;
    sd = Math.sqrt(v);
    hist.push({ mu, sd, samples: xs });
  }
  return hist;
}
export const RAW: Gen[] = runLoop(false);
export const FILT: Gen[] = runLoop(true);
/** The fifty draws of chapter 1: the first generation of the run. */
export const SAMPLES1 = RAW[1].samples;

export function genAt(run: Gen[], u: number): { mu: number; sd: number } {
  const s = clamp(u, 0, GENS);
  const i = Math.floor(s);
  const j = Math.min(GENS, i + 1);
  const f = s - i;
  return { mu: lerp(run[i].mu, run[j].mu, f), sd: lerp(run[i].sd, run[j].sd, f) };
}

/** Dot-plot positions: each sample sits in a bin of width w, stacked in the order drawn. */
export function dotStack(xs: number[], w: number): { v: number; bin: number; k: number }[] {
  const count = new Map<number, number>();
  return xs.map((v) => {
    const b = Math.floor(v / w);
    const k = count.get(b) ?? 0;
    count.set(b, k + 1);
    return { v, bin: (b + 0.5) * w, k };
  });
}

// ---------------------------------------------------------------------------------------------
// Drawing.

/** A bell curve as a stroke path and a closed area path, in stage units. */
export function bellPaths(
  mu: number,
  sd: number,
  X: (v: number) => number,
  Y: (d: number) => number,
  lo = -3.4,
  hi = 3.4,
  n = 140,
): { line: string; area: string } {
  let line = '';
  for (let i = 0; i <= n; i++) {
    const v = lo + ((hi - lo) * i) / n;
    line += `${i === 0 ? 'M' : 'L'}${X(v).toFixed(1)} ${Y(gauss(v, mu, sd)).toFixed(1)}`;
  }
  const area = `${line}L${X(hi).toFixed(1)} ${Y(0).toFixed(1)}L${X(lo).toFixed(1)} ${Y(0).toFixed(1)}Z`;
  return { line, area };
}

/** Area under the curve between v0 and v1, closed to the baseline. */
export function bellSlice(
  mu: number,
  sd: number,
  X: (v: number) => number,
  Y: (d: number) => number,
  v0: number,
  v1: number,
  n = 40,
): string {
  let d = `M${X(v0).toFixed(1)} ${Y(0).toFixed(1)}`;
  for (let i = 0; i <= n; i++) {
    const v = v0 + ((v1 - v0) * i) / n;
    d += `L${X(v).toFixed(1)} ${Y(gauss(v, mu, sd)).toFixed(1)}`;
  }
  return `${d}L${X(v1).toFixed(1)} ${Y(0).toFixed(1)}Z`;
}

/** Gradients the cast uses. `ch` keeps ids unique per chapter. */
export function CastDefs({ ch }: { ch: number }) {
  const id = (s: string) => `${BOOK}-${ch}-${s}`;
  return (
    <defs>
      <linearGradient id={id('model')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={MODEL} stopOpacity={0.62} />
        <stop offset="0.55" stopColor={MODEL} stopOpacity={0.28} />
        <stop offset="1" stopColor={MODEL} stopOpacity={0.06} />
      </linearGradient>
      <linearGradient id={id('filt')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={FILTER} stopOpacity={0.6} />
        <stop offset="0.6" stopColor={FILTER} stopOpacity={0.24} />
        <stop offset="1" stopColor={FILTER} stopOpacity={0.05} />
      </linearGradient>
      <linearGradient id={id('truth')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={TRUTH} stopOpacity={0.4} />
        <stop offset="1" stopColor={TRUTH} stopOpacity={0.03} />
      </linearGradient>
      <radialGradient id={id('dot')} cx="0.35" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#fff3c4" />
        <stop offset="0.45" stopColor={SAMPLE} />
        <stop offset="1" stopColor="#b9790c" />
      </radialGradient>
      <radialGradient id={id('kept')} cx="0.35" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#d7ffe9" />
        <stop offset="0.45" stopColor={KEPT} />
        <stop offset="1" stopColor="#1f7a50" />
      </radialGradient>
      <linearGradient id={id('gate')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d9ccff" />
        <stop offset="0.4" stopColor={FILTER} />
        <stop offset="1" stopColor="#5b3cc4" />
      </linearGradient>
      <radialGradient id={id('halo')} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.5} />
        <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/**
 * The model or the truth as an object: a soft filled body, a glow under the rim, a bright rim,
 * and a sheen of light that travels along it (`sheen` runs 0 to 1 and repeats).
 */
export function Bell({
  mu,
  sd,
  X,
  Y,
  color,
  fill,
  opacity = 1,
  width = 5,
  dashed = false,
  sheen,
  lo,
  hi,
}: {
  mu: number;
  sd: number;
  X: (v: number) => number;
  Y: (d: number) => number;
  color: string;
  fill?: string;
  opacity?: number;
  width?: number;
  dashed?: boolean;
  sheen?: number;
  lo?: number;
  hi?: number;
}) {
  if (opacity <= 0.002) return null;
  const { line, area } = bellPaths(mu, sd, X, Y, lo, hi);
  const peakX = X(mu);
  const peakY = Y(gauss(mu, mu, sd));
  const s = sheen === undefined ? null : ((sheen % 1) + 1) % 1;
  return (
    <g opacity={opacity}>
      {fill && <path d={area} fill={fill} />}
      {!dashed && <path d={line} fill="none" stroke={color} strokeOpacity={0.16} strokeWidth={width * 4} strokeLinejoin="round" />}
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={dashed ? width * 0.7 : width}
        strokeDasharray={dashed ? '14 11' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {s !== null && !dashed && (
        // a travelling glint: a soft bright spot that rides the rim
        <SheenSpot mu={mu} sd={sd} X={X} Y={Y} s={s} lo={lo ?? -3.4} hi={hi ?? 3.4} />
      )}
      {!dashed && <circle cx={peakX} cy={peakY} r={width * 0.9} fill="#ffffff" opacity={0.35} />}
    </g>
  );
}

function SheenSpot({
  mu,
  sd,
  X,
  Y,
  s,
  lo,
  hi,
}: {
  mu: number;
  sd: number;
  X: (v: number) => number;
  Y: (d: number) => number;
  s: number;
  lo: number;
  hi: number;
}) {
  // ride from left to right through the body of the curve, where it can be seen
  const a = Math.max(lo, mu - 2.6 * sd);
  const b = Math.min(hi, mu + 2.6 * sd);
  const v = a + (b - a) * s;
  const fade = Math.sin(Math.PI * s);
  return (
    <g opacity={fade}>
      <circle cx={X(v)} cy={Y(gauss(v, mu, sd))} r={16} fill="#ffffff" opacity={0.12} />
      <circle cx={X(v)} cy={Y(gauss(v, mu, sd))} r={6} fill="#ffffff" opacity={0.55} />
    </g>
  );
}

/** A number line with whole-number ticks. */
export function NumberLine({
  X,
  y,
  lo = -3,
  hi = 3,
  opacity = 1,
  labels = true,
  size = 22,
  only,
}: {
  X: (v: number) => number;
  y: number;
  lo?: number;
  hi?: number;
  opacity?: number;
  labels?: boolean;
  size?: number;
  only?: number[];
}) {
  if (opacity <= 0) return null;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo); t <= hi; t++) ticks.push(t);
  return (
    <g opacity={opacity}>
      <line x1={X(lo - 0.25)} x2={X(hi + 0.25)} y1={y} y2={y} stroke={QUIET} strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={X(t)} x2={X(t)} y1={y} y2={y + 8} stroke={QUIET} strokeOpacity={0.7} strokeWidth={2} />
          {labels && (!only || only.includes(t)) && (
            <text x={X(t)} y={y + 8 + size} textAnchor="middle" fill={QUIET} fontSize={size} fontFamily={FONT}>
              {t < 0 ? `−${-t}` : t}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}

/** One sample: an amber bead with a highlight. */
export function Dot({ x, y, r = 8, ch, opacity = 1, kept = 0 }: { x: number; y: number; r?: number; ch: number; opacity?: number; kept?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={`url(#${BOOK}-${ch}-dot)`} />
      {kept > 0 && <circle cx={x} cy={y} r={r} fill={`url(#${BOOK}-${ch}-kept)`} opacity={kept} />}
      {kept > 0 && <circle cx={x} cy={y} r={r + 4} fill="none" stroke={KEPT} strokeWidth={2.5} opacity={kept} />}
    </g>
  );
}

/** A check mark, centered on (x, y), `s` is its width. `p` draws it. */
export function Check({ x, y, s = 20, color = KEPT, p = 1, width = 4 }: { x: number; y: number; s?: number; color?: string; p?: number; width?: number }) {
  if (p <= 0) return null;
  const d = `M${x - s * 0.5} ${y} L${x - s * 0.12} ${y + s * 0.38} L${x + s * 0.5} ${y - s * 0.42}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
}

/** A cross, centered on (x, y). */
export function Cross({ x, y, s = 20, color = MODEL, p = 1, width = 5 }: { x: number; y: number; s?: number; color?: string; p?: number; width?: number }) {
  if (p <= 0) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - s / 2} y1={y - s / 2} x2={x - s / 2 + s * a} y2={y - s / 2 + s * a} />
      {b > 0 && <line x1={x + s / 2} y1={y - s / 2} x2={x + s / 2 - s * b} y2={y - s / 2 + s * b} />}
    </g>
  );
}

/**
 * The filter: a thick violet bar across the path of the samples, with two posts at its ends.
 * `open` (0 to 1) blows a gap in the middle of it.
 */
export function Gate({
  x0,
  x1,
  y,
  ch,
  opacity = 1,
  open = 0,
  glow = 0,
  h = 14,
}: {
  x0: number;
  x1: number;
  y: number;
  ch: number;
  opacity?: number;
  open?: number;
  glow?: number;
  h?: number;
}) {
  if (opacity <= 0.01) return null;
  const mid = (x0 + x1) / 2;
  const gap = ((x1 - x0) / 2) * open;
  const bars: [number, number][] = open > 0.001 ? [[x0, mid - gap], [mid + gap, x1]] : [[x0, x1]];
  return (
    <g opacity={opacity}>
      {bars.map(([a, b], i) =>
        b - a > 2 ? (
          <g key={i}>
            <rect x={a} y={y - h * 1.6} width={b - a} height={h * 3.2} rx={h * 1.6} fill={FILTER} opacity={0.12 + 0.18 * glow} />
            <rect x={a} y={y - h / 2} width={b - a} height={h} rx={h / 2} fill={`url(#${BOOK}-${ch}-gate)`} />
            <rect x={a + 6} y={y - h / 2 + 2} width={Math.max(0, b - a - 12)} height={2.5} rx={1.2} fill="#ffffff" opacity={0.45} />
          </g>
        ) : null,
      )}
      {[x0, x1].map((px) => (
        <g key={px}>
          <rect x={px - 6} y={y - 30} width={12} height={60} rx={6} fill={`url(#${BOOK}-${ch}-gate)`} />
          <circle cx={px} cy={y - 30} r={8} fill="#d9ccff" />
        </g>
      ))}
    </g>
  );
}

/** Words with a dark halo, so they read over shapes. */
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  italic = false,
  halo = true,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  italic?: boolean;
  halo?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={size}
      fontWeight={weight}
      fontFamily={FONT}
      fontStyle={italic ? 'italic' : undefined}
      fill={color}
      opacity={opacity}
      letterSpacing={spacing}
      stroke={halo ? colors.BG : undefined}
      strokeWidth={halo ? Math.max(4, size * 0.18) : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** A small tag that says what kind of figure is on the stage ("one run of a toy"). */
export function Tag({ x, y, children, opacity = 1, anchor = 'middle', color = QUIET }: { x: number; y: number; children: ReactNode; opacity?: number; anchor?: 'start' | 'middle' | 'end'; color?: string }) {
  return (
    <Txt x={x} y={y} size={22} weight={500} italic color={color} opacity={opacity} anchor={anchor}>
      {children}
    </Txt>
  );
}

/** A miniature of the coral model curve, used as an icon of "the model". */
export function MiniBell({ x, y, w, h, color = MODEL, sd = 1, mu = 0, opacity = 1, ch, fillKey = 'model' }: { x: number; y: number; w: number; h: number; color?: string; sd?: number; mu?: number; opacity?: number; ch: number; fillKey?: string }) {
  const X = (v: number) => x + (v / 3.2) * (w / 2);
  const peak = gauss(0, 0, 1);
  const Y = (d: number) => y - (d / peak) * h;
  return <Bell mu={mu} sd={sd} X={X} Y={Y} color={color} fill={`url(#${BOOK}-${ch}-${fillKey})`} width={3.5} opacity={opacity} lo={-3.2} hi={3.2} />;
}

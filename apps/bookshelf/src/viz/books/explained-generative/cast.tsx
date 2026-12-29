// Generative Models: the recurring cast. Grey data dots, the teal / orange / violet model, bright green new points
// with a white rim, red error segments, the orange forger and the rose detective, the shared data sets and real runs
// (the 300-point mixture and its EM fit, the tilted 160-point cloud and its linear autoencoder), the small tiles that
// stand for each chapter, and the timing and colour helpers every chapter uses.
import type { ReactNode } from 'react';
import { colors, ease, gaussian, mulberry32 } from '../../core';

// ── palette (plan look.cast) ───────────────────────────────────────────────
export const INK = '#eef2f7';
export const SOFT = '#c3ccd8';
export const DIM = '#8d99a8';
export const GREY = '#9aa3ad'; // the data
export const TEAL = '#2fbcb4'; // the model (plan #198a8a, lifted to read on near-black)
export const TEAL_DEEP = '#198a8a';
export const ORANGE = '#f59e3b';
export const VIOLET = '#a78bfa';
export const GREEN = '#4ade80'; // new points, and "right"
export const RED = '#ff5d5d'; // the error, and trouble
export const ROSE = '#f472b6'; // the detective
export const BLUE = '#60a5fa';
export const RING_COLORS = [TEAL, ORANGE, VIOLET] as const;

export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const BG = colors.BG;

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
/** a piecewise-linear map of the clock: keys are [time, value] pairs in time order */
export function keyed(T: number, keys: [number, number][], e: (u: number) => number = (u) => u): number {
  if (T <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    const [t0, v0] = keys[i - 1];
    if (T <= t1) return v0 + (v1 - v0) * e((T - t0) / Math.max(1e-6, t1 - t0));
  }
  return keys[keys.length - 1][1];
}
/** whole steps that ease into each other: every integer is a real step, the frames between are blends */
export const ticked = (f: number) => {
  const i = Math.floor(f);
  const u = f - i;
  return i + u * u * (3 - 2 * u);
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
  return `rgba(${r},${g},${b},${a})`;
}
export type P = [number, number];
export const fmt = (v: number, d = 2) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);

// ── text ───────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  halo = true,
  italic = false,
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
  halo?: boolean;
  italic?: boolean;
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
      opacity={opacity}
      dominantBaseline="middle"
      stroke={halo ? BG : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── dots ───────────────────────────────────────────────────────────────────
/** a new point: bright green with a thin white rim — always the model's output */
export function NewDot({ x, y, r = 5, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01 || r <= 0.05) return null;
  return <circle cx={x} cy={y} r={r} fill={GREEN} stroke="#ffffff" strokeWidth={1.2} opacity={opacity} />;
}

/** shared gradient defs: a soft glow per colour, ids unique to the chapter */
export function GlowDefs({ uid }: { uid: string }) {
  const stops = (c: string) => (
    <>
      <stop offset="0%" stopColor={c} stopOpacity={0.55} />
      <stop offset="45%" stopColor={c} stopOpacity={0.22} />
      <stop offset="100%" stopColor={c} stopOpacity={0} />
    </>
  );
  return (
    <defs>
      {[
        ['teal', TEAL],
        ['orange', ORANGE],
        ['violet', VIOLET],
        ['green', GREEN],
        ['grey', GREY],
        ['red', RED],
        ['rose', ROSE],
        ['white', '#ffffff'],
      ].map(([n, c]) => (
        <radialGradient key={n} id={`${uid}-glow-${n}`} cx="50%" cy="50%" r="50%">
          {stops(c)}
        </radialGradient>
      ))}
      <radialGradient id={`${uid}-floor`} cx="50%" cy="45%" r="60%">
        <stop offset="0%" stopColor="#7fa6c8" stopOpacity={0.09} />
        <stop offset="70%" stopColor="#7fa6c8" stopOpacity={0.03} />
        <stop offset="100%" stopColor="#7fa6c8" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}
export const glow = (uid: string, name: 'teal' | 'orange' | 'violet' | 'green' | 'grey' | 'red' | 'rose' | 'white') =>
  `url(#${uid}-glow-${name})`;
export const RING_GLOW = ['teal', 'orange', 'violet'] as const;

// ── chapter 1's data and its real EM run ───────────────────────────────────
export interface Comp {
  m: P;
  s: number;
  pi: number;
}
const TRUE_COMPS = [
  { m: [-1.6, -0.8], s: 0.45 },
  { m: [1.4, -1.0], s: 0.5 },
  { m: [0.1, 1.3], s: 0.4 },
] as const;
export const EM_DATA: P[] = (() => {
  const g = gaussian(mulberry32(5));
  const out: P[] = [];
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 100; i++) out.push([TRUE_COMPS[k].m[0] + TRUE_COMPS[k].s * g(), TRUE_COMPS[k].m[1] + TRUE_COMPS[k].s * g()]);
  }
  return out;
})();
export function pdf2(x: P, mu: P, s: number): number {
  const d0 = x[0] - mu[0];
  const d1 = x[1] - mu[1];
  return Math.exp(-(d0 * d0 + d1 * d1) / (2 * s * s)) / (2 * Math.PI * s * s);
}
export const EM_ITERS = 30;
/** the recorded run: isotropic components, one snapshot per whole iteration (vote, then move) */
export const EM: { comps: Comp[]; ll: number }[] = (() => {
  let mus: P[] = [
    [-0.5, 0],
    [0, 0.3],
    [0.5, 0],
  ];
  let sig = [0.8, 0.8, 0.8];
  let pi = [1 / 3, 1 / 3, 1 / 3];
  const snaps: { comps: Comp[]; ll: number }[] = [];
  const snapshot = () => ({
    comps: mus.map((m, k) => ({ m: [m[0], m[1]] as P, s: sig[k], pi: pi[k] })),
    ll: EM_DATA.reduce((a, x) => a + Math.log(mus.reduce((b, mu, k) => b + pi[k] * pdf2(x, mu, sig[k]), 0)), 0),
  });
  snaps.push(snapshot());
  for (let it = 0; it < EM_ITERS; it++) {
    const R = EM_DATA.map((x) => {
      const w = mus.map((mu, k) => pi[k] * pdf2(x, mu, sig[k]));
      const Z = w.reduce((a, b) => a + b, 0);
      return w.map((v) => v / Z);
    });
    const N = mus.map((_, k) => R.reduce((a, r) => a + r[k], 0));
    mus = mus.map((_, k) => [
      R.reduce((a, r, i) => a + r[k] * EM_DATA[i][0], 0) / N[k],
      R.reduce((a, r, i) => a + r[k] * EM_DATA[i][1], 0) / N[k],
    ]);
    sig = sig.map((_, k) =>
      Math.sqrt(
        R.reduce((a, r, i) => {
          const d0 = EM_DATA[i][0] - mus[k][0];
          const d1 = EM_DATA[i][1] - mus[k][1];
          return a + r[k] * (d0 * d0 + d1 * d1);
        }, 0) /
          (2 * N[k]),
      ),
    );
    pi = N.map((n) => n / EM_DATA.length);
    snaps.push(snapshot());
  }
  return snaps;
})();
export const EM_FINAL = EM[EM_ITERS].comps;
/** components at fractional iteration f; centre and width may run on separate clocks */
export function emAt(f: number, fWidth: number = f): Comp[] {
  const at = (g: number) => {
    const c = Math.max(0, Math.min(EM_ITERS, g));
    const i = Math.min(EM_ITERS - 1, Math.floor(c));
    return { i, t: c - i };
  };
  const a = at(f);
  const b = at(fWidth);
  return EM[0].comps.map((_, k) => {
    const A = EM[a.i].comps[k];
    const B = EM[a.i + 1].comps[k];
    const As = EM[b.i].comps[k];
    const Bs = EM[b.i + 1].comps[k];
    return {
      m: [lerp(A.m[0], B.m[0], a.t), lerp(A.m[1], B.m[1], a.t)] as P,
      s: lerp(As.s, Bs.s, b.t),
      pi: lerp(A.pi, B.pi, a.t),
    };
  });
}
export const llAt = (f: number) => {
  const c = Math.max(0, Math.min(EM_ITERS, f));
  const i = Math.min(EM_ITERS - 1, Math.floor(c));
  return lerp(EM[i].ll, EM[i + 1].ll, c - i);
};
/** which ring a point most likely came from, under the given components */
export function vote(x: P, comps: Comp[]): number {
  let best = 0;
  let bv = -1;
  comps.forEach((c, k) => {
    const v = c.pi * pdf2(x, c.m, c.s);
    if (v > bv) {
      bv = v;
      best = k;
    }
  });
  return best;
}
/** new points from the FITTED mixture: pick a ring by its share (u), then draw from it */
export const EM_SAMPLES: { p: P; k: number; u: number }[] = (() => {
  const r = mulberry32(77);
  const g = gaussian(r);
  const out: { p: P; k: number; u: number }[] = [];
  for (let i = 0; i < 300; i++) {
    const u = r();
    let k = 0;
    let acc = EM_FINAL[0].pi;
    while (k < 2 && u >= acc) {
      k++;
      acc += EM_FINAL[k].pi;
    }
    out.push({ p: [EM_FINAL[k].m[0] + EM_FINAL[k].s * g(), EM_FINAL[k].m[1] + EM_FINAL[k].s * g()], k, u });
  }
  return out;
})();

// ── chapters 2 and 3: the tilted cloud and the real linear autoencoder ─────
export const CLOUD_DIR: P = (() => {
  const n = Math.hypot(1, 0.62);
  return [1 / n, 0.62 / n];
})();
export const CLOUD: P[] = (() => {
  const g = gaussian(mulberry32(4));
  const out: P[] = [];
  for (let i = 0; i < 160; i++) {
    const t = 1.3 * g();
    const e = 0.28 * g();
    out.push([t * CLOUD_DIR[0] - e * CLOUD_DIR[1], t * CLOUD_DIR[1] + e * CLOUD_DIR[0]]);
  }
  return out;
})();
export interface AeSnap {
  w: P;
  v: P;
  loss: number;
}
export const AE_STEPS = 150;
export const AE_RUN: AeSnap[] = (() => {
  const w: P = [0.9, -0.5];
  const v: P = [-0.3, 0.8];
  const n = CLOUD.length;
  const lr = 0.08;
  const lossOf = () =>
    CLOUD.reduce((a, x) => {
      const z = w[0] * x[0] + w[1] * x[1];
      return a + (v[0] * z - x[0]) ** 2 + (v[1] * z - x[1]) ** 2;
    }, 0) / n;
  const snaps: AeSnap[] = [{ w: [w[0], w[1]], v: [v[0], v[1]], loss: lossOf() }];
  for (let it = 0; it < AE_STEPS; it++) {
    const gw = [0, 0];
    const gv = [0, 0];
    for (const x of CLOUD) {
      const z = w[0] * x[0] + w[1] * x[1];
      const e0 = v[0] * z - x[0];
      const e1 = v[1] * z - x[1];
      gv[0] += 2 * e0 * z;
      gv[1] += 2 * e1 * z;
      const ev = e0 * v[0] + e1 * v[1];
      gw[0] += 2 * ev * x[0];
      gw[1] += 2 * ev * x[1];
    }
    w[0] -= (lr * gw[0]) / n;
    w[1] -= (lr * gw[1]) / n;
    v[0] -= (lr * gv[0]) / n;
    v[1] -= (lr * gv[1]) / n;
    snaps.push({ w: [w[0], w[1]], v: [v[0], v[1]], loss: lossOf() });
  }
  return snaps;
})();
export const AE_FINAL = AE_RUN[AE_STEPS];
export function aeAt(f: number): AeSnap {
  const c = Math.max(0, Math.min(AE_STEPS, f));
  const i = Math.min(AE_STEPS - 1, Math.floor(c));
  const t = c - i;
  const A = AE_RUN[i];
  const B = AE_RUN[i + 1];
  return {
    w: [lerp(A.w[0], B.w[0], t), lerp(A.w[1], B.w[1], t)],
    v: [lerp(A.v[0], B.v[0], t), lerp(A.v[1], B.v[1], t)],
    loss: lerp(A.loss, B.loss, t),
  };
}
export const aeRecon = (x: P, s: AeSnap): P => {
  const z = s.w[0] * x[0] + s.w[1] * x[1];
  return [s.v[0] * z, s.v[1] * z];
};
export const unit = (v: P): P => {
  const n = Math.hypot(v[0], v[1]);
  return [v[0] / n, v[1] / n];
};
/** the exact principal direction of the cloud */
export const PCA_DIR: P = (() => {
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const x of CLOUD) {
    sxx += x[0] * x[0];
    sxy += x[0] * x[1];
    syy += x[1] * x[1];
  }
  const tr = sxx + syy;
  const det = sxx * syy - sxy * sxy;
  const lam = tr / 2 + Math.sqrt((tr * tr) / 4 - det);
  return unit([sxy, lam - sxx]);
})();
/** the plain autoencoder's codes at the end of chapter 2 */
export const AE_CODES: number[] = CLOUD.map((x) => AE_FINAL.w[0] * x[0] + AE_FINAL.w[1] * x[1]);
/** the point chapter 2 lights up: far along the cloud, with some sideways scatter */
export const LIT = (() => {
  let best = 0;
  let bv = -Infinity;
  CLOUD.forEach((x, i) => {
    const along = x[0] * CLOUD_DIR[0] + x[1] * CLOUD_DIR[1];
    const side = -x[0] * CLOUD_DIR[1] + x[1] * CLOUD_DIR[0];
    const v = along > 1.3 && along < 2.1 && side > 0.15 ? -Math.abs(along - 1.7) - Math.abs(side - 0.3) : -Infinity;
    if (v > bv) {
      bv = v;
      best = i;
    }
  });
  return best;
})();

// ── chapter 4's two humps ──────────────────────────────────────────────────
export const realPdf = (x: number) =>
  0.5 * (Math.exp(-((x + 2) ** 2) / 0.5) + Math.exp(-((x - 2) ** 2) / 0.5)) / (0.5 * Math.sqrt(2 * Math.PI));
export const normPdf = (x: number, mu: number, s: number) =>
  Math.exp(-((x - mu) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));

// ── chapter 5's spiral ─────────────────────────────────────────────────────
export const SPIRAL: P[] = (() => {
  const r = mulberry32(12);
  const g = gaussian(r);
  const out: P[] = [];
  for (let i = 0; i < 240; i++) {
    const t = r() * 1.8 * Math.PI + 0.4;
    const rad = 0.34 * t;
    out.push([rad * Math.cos(t) + 0.07 * g(), rad * Math.sin(t) + 0.07 * g()]);
  }
  return out;
})();

// ── icons ──────────────────────────────────────────────────────────────────
/** the forger: an orange pen nib in a ring */
export function Forger({ x, y, r = 34, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const k = r / 34;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={opacity}>
      <circle r={34} fill={rgba(ORANGE, 0.14)} stroke={ORANGE} strokeWidth={2.5} />
      <path d="M0 -22 L13 2 L5 20 L-5 20 L-13 2 Z" fill={ORANGE} />
      <line x1={0} y1={-6} x2={0} y2={12} stroke="#1b1206" strokeWidth={2.4} />
      <circle cx={0} cy={-6} r={3.2} fill="#1b1206" />
    </g>
  );
}
/** the detective: a rose magnifier in a ring */
export function Detective({ x, y, r = 34, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const k = r / 34;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={opacity}>
      <circle r={34} fill={rgba(ROSE, 0.14)} stroke={ROSE} strokeWidth={2.5} />
      <circle cx={-5} cy={-5} r={12} fill="none" stroke={ROSE} strokeWidth={4.5} />
      <line x1={4} y1={4} x2={17} y2={17} stroke={ROSE} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}
export function Padlock({ x, y, s = 1, color = SOFT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M-8 -4 V-11 A8 8 0 0 1 8 -11 V-4" fill="none" stroke={color} strokeWidth={3} />
      <rect x={-12} y={-5} width={24} height={19} rx={3} fill={color} />
    </g>
  );
}

// ── tiles: one small picture per chapter ───────────────────────────────────
export const TILE_W = 220;
export const TILE_H = 160;

function tileMap(cx: number, cy: number, w: number, h: number, span: [number, number], centre: P = [0, 0]) {
  const k = Math.min(w / span[0], h / span[1]);
  return (p: P): P => [cx + (p[0] - centre[0]) * k, cy - (p[1] - centre[1]) * k];
}

export function RingsMini({ cx, cy, w = TILE_W, h = TILE_H }: { cx: number; cy: number; w?: number; h?: number }) {
  const m = tileMap(cx, cy, w * 0.86, h * 0.86, [6, 5], [0.2, -0.2]);
  const k = Math.min((w * 0.86) / 6, (h * 0.86) / 5);
  return (
    <g>
      {EM_DATA.filter((_, i) => i % 3 === 0).map((p, i) => {
        const [x, y] = m(p);
        return <circle key={i} cx={x} cy={y} r={1.6} fill={GREY} opacity={0.75} />;
      })}
      {EM_FINAL.map((c, i) => {
        const [x, y] = m(c.m);
        return <circle key={i} cx={x} cy={y} r={c.s * k * 1.6} fill="none" stroke={RING_COLORS[i]} strokeWidth={2} />;
      })}
      {EM_SAMPLES.filter((_, i) => i % 6 === 0).map((s, i) => {
        const [x, y] = m(s.p);
        return <circle key={i} cx={x} cy={y} r={2} fill={GREEN} />;
      })}
    </g>
  );
}
export function LineMini({ cx, cy, w = TILE_W, h = TILE_H }: { cx: number; cy: number; w?: number; h?: number }) {
  const m = tileMap(cx, cy, w * 0.9, h * 0.9, [6.4, 4.4]);
  const d = unit(AE_FINAL.v);
  const a = m([-3.1 * d[0], -3.1 * d[1]]);
  const b = m([3.1 * d[0], 3.1 * d[1]]);
  return (
    <g>
      {CLOUD.filter((_, i) => i % 2 === 0).map((p, i) => {
        const [x, y] = m(p);
        return <circle key={i} cx={x} cy={y} r={1.7} fill={GREY} opacity={0.8} />;
      })}
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={ORANGE} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}
export function BellMini({ cx, cy, w = TILE_W, h = TILE_H }: { cx: number; cy: number; w?: number; h?: number }) {
  const x0 = cx - w * 0.42;
  const x1 = cx + w * 0.42;
  const base = cy + h * 0.3;
  const top = h * 0.62;
  const zx = (z: number) => lerp(x0, x1, (z + 3) / 6);
  let d = '';
  for (let i = 0; i <= 48; i++) {
    const z = -3 + (6 * i) / 48;
    d += `${i ? 'L' : 'M'}${zx(z).toFixed(1)} ${(base - top * Math.exp(-z * z / 2)).toFixed(1)}`;
  }
  return (
    <g>
      <path d={`${d}L${x1} ${base}L${x0} ${base}Z`} fill={rgba(GREEN, 0.12)} />
      <path d={d} fill="none" stroke={GREEN} strokeWidth={2.4} />
      <line x1={x0} y1={base} x2={x1} y2={base} stroke={SOFT} strokeWidth={1.5} />
      {AE_CODES.filter((_, i) => i % 4 === 0).map((z, i) => (
        <line key={i} x1={zx(z * 0.6)} y1={base - 7} x2={zx(z * 0.6)} y2={base + 7} stroke={TEAL} strokeWidth={1.4} />
      ))}
    </g>
  );
}
export function HumpsMini({ cx, cy, w = TILE_W, h = TILE_H, blur = true }: { cx: number; cy: number; w?: number; h?: number; blur?: boolean }) {
  const x0 = cx - w * 0.44;
  const x1 = cx + w * 0.44;
  const base = cy + h * 0.32;
  const sy = h * 0.7;
  const xx = (v: number) => lerp(x0, x1, (v + 4) / 8);
  const path = (f: (v: number) => number) => {
    let d = '';
    for (let i = 0; i <= 64; i++) {
      const v = -4 + (8 * i) / 64;
      d += `${i ? 'L' : 'M'}${xx(v).toFixed(1)} ${(base - sy * f(v)).toFixed(1)}`;
    }
    return d;
  };
  const real = path(realPdf);
  return (
    <g>
      <path d={`${real}L${x1} ${base}L${x0} ${base}Z`} fill={rgba(GREY, 0.3)} />
      <path d={real} fill="none" stroke={GREY} strokeWidth={2} />
      <path d={path((v) => (blur ? normPdf(v, 0, 2) : normPdf(v, 2, 0.5)))} fill="none" stroke={ORANGE} strokeWidth={2.6} />
      <line x1={x0} y1={base} x2={x1} y2={base} stroke={SOFT} strokeWidth={1.5} />
    </g>
  );
}
export function SpiralMini({ cx, cy, w = TILE_W, h = TILE_H, opacity = 1 }: { cx: number; cy: number; w?: number; h?: number; opacity?: number }) {
  const m = tileMap(cx, cy, w * 0.82, h * 0.88, [4, 4], [-0.15, 0.15]);
  return (
    <g opacity={opacity}>
      {SPIRAL.filter((_, i) => i % 2 === 0).map((p, i) => {
        const [x, y] = m(p);
        return <circle key={i} cx={x} cy={y} r={1.8} fill={BLUE} />;
      })}
    </g>
  );
}
/** a tile frame with its picture and a name under it */
export function Tile({
  cx,
  cy,
  label,
  opacity = 1,
  w = TILE_W,
  h = TILE_H,
  color = SOFT,
  stroke = 'rgba(160,180,200,0.35)',
  dashed = false,
  children,
}: {
  cx: number;
  cy: number;
  label?: string;
  opacity?: number;
  w?: number;
  h?: number;
  color?: string;
  stroke?: string;
  dashed?: boolean;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        rx={14}
        fill="rgba(140,160,190,0.07)"
        stroke={stroke}
        strokeWidth={1.6}
        strokeDasharray={dashed ? '7 6' : undefined}
      />
      {children}
      {label && (
        <Txt x={cx} y={cy + h / 2 + 26} size={26} color={color}>
          {label}
        </Txt>
      )}
    </g>
  );
}

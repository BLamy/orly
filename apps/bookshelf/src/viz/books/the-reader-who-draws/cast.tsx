// The Reader Who Draws: the recurring cast.
//
// - the reader: a stack of thin glowing glass plates, seen a little from above (teal)
// - the head: a small gold block on top of the stack, an eighth of its height
// - the canvas: a 64×64 pixel square that is grey static, and clears into a ray-cast street at dusk with a shop sign
// - raw detail: a thin orange pipe of grain
// - outside models (the bolted-on painter, the VAE, rival models): violet
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { CanvasLayer, colors, gaussian, mulberry32 } from '../../core';
import type { SceneState } from '../../core';

// ───────────────────────── palette ─────────────────────────

export const READER = '#5fd0c5';
export const HEAD = '#ffd166';
export const CANVAS = '#8a93a6';
export const DETAIL = '#ff8a5b';
export const OTHER = '#a78bfa';
export const BAD = '#fb7185';
export const GOOD = '#34d399';
export const INK = '#eef3f8';
export const DIM = '#9aa9bd';
export const FONT = colors.font.ui;
export const BG = colors.BG;

// ───────────────────────── small math ─────────────────────────

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** progress of item i of n, driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 2) => clamp(p * (n + spread) - i, 0, 1);
const mixCache = new Map<string, (u: number) => string>();
export function mix(a: string, b: string, u: number): string {
  const k = a + b;
  let f = mixCache.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixCache.set(k, f);
  }
  return f(clamp(u));
}
export const frac = (v: number) => v - Math.floor(v);

// ───────────────────────── the reader ─────────────────────────

export const N_PLATES = 12;
export const PL = { W: 200, T: 9, P: 27, DX: 46, DY: -24 };
export const STACK_H = (N_PLATES - 1) * PL.P + PL.T; // 306
export const HEAD_H = Math.round(STACK_H / 8); // 38
/** y of the top of the stack's top plate (front face) */
export const stackTop = (base: number, scale = 1) => base - STACK_H * scale;

const PLATE_DIM = '#17302f';
const PLATE_LIT = '#5fd0c5';
const PLATE_HOT = '#d9fffb';

export interface ReaderProps {
  id: string;
  /** centre of the front face */
  x: number;
  /** bottom of the stack */
  base: number;
  scale?: number;
  /** 0 dark .. 1 full glow, for the whole stack or per plate (0 = bottom) */
  glow?: number | ((i: number) => number);
  /** plates rising in, 0..1 */
  rise?: number;
  /** a band of light running up the stack, 0 bottom .. 1 top; outside that range nothing */
  pulse?: number;
  /** linear phase for the shimmering dots */
  flow?: number;
  /** an outline traced round the whole stack, 0..1 */
  outline?: number;
  opacity?: number;
  /** draw only as a dashed outline, the way the original model is shown */
  ghost?: boolean;
  /** per plate, a colour to tint it toward and how far (0..1) */
  tint?: (i: number) => [string, number] | null;
}

export function Reader({ id, x, base, scale = 1, glow = 1, rise = 1, pulse = -9, flow = 0, outline = 0, opacity = 1, ghost = false, tint }: ReaderProps) {
  if (opacity <= 0.001) return null;
  const { W, T, P, DX, DY } = PL;
  const g = (i: number) => clamp(typeof glow === 'number' ? glow : glow(i));
  let mean = 0;
  for (let i = 0; i < N_PLATES; i++) mean += g(i) * stag(rise, i, N_PLATES, 3);
  mean /= N_PLATES;
  const sil = `M${-W / 2 - 10},10 L${W / 2 + 10},10 L${W / 2 + DX + 10},${DY + 6} L${W / 2 + DX + 10},${-STACK_H + DY - 10} L${-W / 2 + DX - 6},${-STACK_H + DY - 10} L${-W / 2 - 10},${-STACK_H - 6} Z`;
  if (ghost) {
    return (
      <g transform={`translate(${x},${base}) scale(${scale})`} opacity={opacity}>
        <path d={sil} fill="none" stroke={DIM} strokeWidth={2.5 / scale} strokeDasharray="10 8" strokeLinejoin="round" />
        {Array.from({ length: N_PLATES }, (_, i) => {
          const y0 = -i * P - T;
          return <path key={i} d={`M${-W / 2},${y0 + T} L${W / 2},${y0 + T} L${W / 2 + DX},${y0 + T + DY}`} fill="none" stroke={DIM} strokeOpacity={0.45} strokeWidth={1.5} />;
        })}
      </g>
    );
  }
  const plates: ReactNode[] = [];
  for (let i = 0; i < N_PLATES; i++) {
    const r = smooth(stag(rise, i, N_PLATES, 3));
    if (r <= 0) continue;
    const gi = g(i);
    const hot = pulse > -1 ? Math.exp(-((i / (N_PLATES - 1) - pulse) ** 2) / 0.012) : 0;
    const y0 = -i * P - T - (1 - r) * 40;
    let front = mix(mix(PLATE_DIM, PLATE_LIT, gi), PLATE_HOT, hot * 0.8);
    let side = mix(mix('#0d1d1d', '#2c8a82', gi), '#9ff5ec', hot * 0.6);
    let top = mix(mix('#122626', '#3fb3a9', gi), PLATE_HOT, hot * 0.6);
    const tt = tint ? tint(i) : null;
    if (tt && tt[1] > 0) {
      front = mix(front, tt[0], tt[1]);
      side = mix(side, mix(tt[0], '#000000', 0.4), tt[1]);
      top = mix(top, mix(tt[0], '#000000', 0.2), tt[1]);
    }
    plates.push(
      <g key={i} opacity={r}>
        <path d={`M${-W / 2},${y0} L${W / 2},${y0} L${W / 2 + DX},${y0 + DY} L${-W / 2 + DX},${y0 + DY} Z`} fill={top} fillOpacity={0.22 + 0.3 * gi} stroke={top} strokeOpacity={0.5 + 0.4 * gi} strokeWidth={1} />
        <rect x={-W / 2} y={y0} width={W} height={T} fill={front} />
        <rect x={-W / 2} y={y0} width={W} height={T} fill={`url(#${id}-sheen)`} opacity={0.35 + 0.65 * gi} />
        <path d={`M${W / 2},${y0} L${W / 2 + DX},${y0 + DY} L${W / 2 + DX},${y0 + DY + T} L${W / 2},${y0 + T} Z`} fill={side} />
        <line x1={-W / 2} y1={y0} x2={W / 2} y2={y0} stroke={mix('#3a6e6a', '#eafffd', gi * 0.7 + hot * 0.3)} strokeWidth={1.4} />
        {gi > 0.04 &&
          Array.from({ length: 7 }, (_, k) => {
            const w = 0.5 + 0.5 * Math.sin(flow * Math.PI * 2 + k * 0.9 + i * 0.63);
            return (
              <circle
                key={k}
                cx={-W / 2 + DX / 2 + (k + 0.5) * (W / 7)}
                cy={y0 + DY / 2}
                r={2.3}
                fill={PLATE_HOT}
                opacity={gi * (0.15 + 0.75 * w * w) + hot * 0.5}
              />
            );
          })}
      </g>,
    );
  }
  return (
    <g transform={`translate(${x},${base}) scale(${scale})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-sheen`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.45} />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity={0.05} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.35} />
        </linearGradient>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0" stopColor={READER} stopOpacity={0.5} />
          <stop offset="0.5" stopColor={READER} stopOpacity={0.14} />
          <stop offset="1" stopColor={READER} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={DX / 2} cy={-STACK_H / 2} rx={W * 1.25} ry={STACK_H * 0.85} fill={`url(#${id}-halo)`} opacity={mean} />
      {plates}
      {outline > 0 && (
        <path d={sil} fill="none" stroke="#eafffd" strokeWidth={2.5 / scale} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - outline} opacity={0.9} />
      )}
    </g>
  );
}

// ───────────────────────── the head ─────────────────────────

export interface HeadProps {
  id: string;
  /** centre of the front face */
  x: number;
  /** bottom of the block */
  base: number;
  scale?: number;
  /** 1 bright and working, 0 dark and idle */
  glow?: number;
  opacity?: number;
  /** linear phase, for the emitters */
  flow?: number;
}

export function Head({ id, x, base, scale = 1, glow = 1, opacity = 1, flow = 0 }: HeadProps) {
  if (opacity <= 0.001) return null;
  const { W, DX, DY } = PL;
  const H = HEAD_H;
  const front = mix('#3b3527', HEAD, glow);
  const side = mix('#2a251b', '#c9952e', glow);
  const top = mix('#4a4332', '#fff0c2', glow);
  return (
    <g transform={`translate(${x},${base}) scale(${scale})`} opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-hglow`}>
          <stop offset="0" stopColor={HEAD} stopOpacity={0.55} />
          <stop offset="1" stopColor={HEAD} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-hface`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.4} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.25} />
        </linearGradient>
      </defs>
      <ellipse cx={DX / 2} cy={-H / 2 + DY / 2} rx={W * 0.9} ry={H * 2.4} fill={`url(#${id}-hglow)`} opacity={glow * 0.9} />
      <path d={`M${-W / 2},${-H} L${W / 2},${-H} L${W / 2 + DX},${-H + DY} L${-W / 2 + DX},${-H + DY} Z`} fill={top} />
      <rect x={-W / 2} y={-H} width={W} height={H} fill={front} />
      <rect x={-W / 2} y={-H} width={W} height={H} fill={`url(#${id}-hface)`} />
      <path d={`M${W / 2},${-H} L${W / 2 + DX},${-H + DY} L${W / 2 + DX},${DY} L${W / 2},0 Z`} fill={side} />
      {Array.from({ length: 8 }, (_, k) => {
        const w = 0.5 + 0.5 * Math.sin(flow * Math.PI * 2 * 1.3 - k * 0.8);
        return <rect key={k} x={-W / 2 + 14 + k * 23} y={-H / 2 - 5} width={10} height={10} rx={1.5} fill={mix('#5a4e33', '#fffaf0', glow * (0.35 + 0.65 * w))} />;
      })}
    </g>
  );
}

// ───────────────────────── the picture, as pixels ─────────────────────────

export const PIX = 64;
export const PATCH = 8;
export const NP = PIX / PATCH; // patches per side

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const mixv = (a: RGB, b: RGB, u: number): RGB => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const hash = (a: number, b: number) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const sstep = (a: number, b: number, v: number) => smooth(clamp((v - a) / (b - a)));

/** The sign, in pixel coordinates (it faces the camera, so it is a plain rectangle). */
export const SIGN = { x0: 39, y0: 17, x1: 61, y1: 26 };
const LETTERS: Record<string, string[]> = {
  O: ['0110', '1001', '1001', '1001', '0110'],
  P: ['1110', '1001', '1110', '1000', '1000'],
  E: ['1111', '1000', '1110', '1000', '1111'],
  N: ['1001', '1101', '1011', '1001', '1001'],
};
/** is (px, py) a lit letter pixel of OPEN on the sign? */
function signLetter(px: number, py: number): boolean {
  const lx = px - (SIGN.x0 + 2);
  const ly = py - (SIGN.y0 + 3);
  if (ly < 0 || ly > 4 || lx < 0) return false;
  const li = Math.floor(lx / 5);
  const cx = lx % 5;
  const word = 'OPEN';
  if (li >= word.length || cx > 3) return false;
  return LETTERS[word[li]][ly][cx] === '1';
}

function raster(night: boolean): Float32Array {
  const out = new Float32Array(PIX * PIX * 3);
  const VX = 32;
  const VY = 31;
  const F = 30;
  const h = 1.9;
  const WALL = 5.2;
  const ROAD = 3.3;
  const sky = night
    ? { hor: hex('#33407a'), mid: hex('#141d44'), top: hex('#060a1c') }
    : { hor: hex('#f6ad62'), mid: hex('#83608e'), top: hex('#1b2850') };
  const haze = night ? hex('#1c2550') : hex('#e89a68');
  const left = ['#7d4b3d', '#5d4c6b', '#8c6a47', '#6b3f3a'].map(hex);
  const right = ['#3e5b68', '#6c5242', '#4b5e4c', '#3b4a63'].map(hex);
  const lit = night ? hex('#ffd98a') : hex('#ffcf7a');
  const darkWin = hex('#1d2333');
  const SS = 3;
  for (let py = 0; py < PIX; py++)
    for (let px = 0; px < PIX; px++) {
      const acc: RGB = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const fx = px + (sx + 0.5) / SS;
          const fy = py + (sy + 0.5) / SS;
          const dx = (fx - VX) / F;
          const dy = -(fy - VY) / F;
          let c: RGB | null = null;
          let Z = 0;
          // walls
          if (Math.abs(dx) > 1e-4) {
            const t = WALL / Math.abs(dx);
            const Y = h + dy * t;
            const side = dx < 0 ? 0 : 1;
            const seg = Math.floor(t / 7);
            const Hb = 6.5 + 9 * hash(seg, side + 3);
            if (Y >= 0 && Y <= Hb) {
              Z = t;
              const pal = side === 0 ? left : right;
              let base = pal[Math.floor(hash(seg, side + 7) * pal.length)];
              base = mixv(base, [0, 0, 0], side === 0 ? 0 : 0.18);
              if (night) base = mixv(base, [0.02, 0.03, 0.08], 0.65);
              const wz = frac(t / 2.3);
              const wy = frac(Y / 2.1);
              if (Y < 2.5) {
                const shop = wz > 0.15 && wz < 0.85 && Y > 0.3 && Y < 2.1;
                c = shop ? (hash(Math.floor(t / 2.3), side + 11) > 0.45 ? mixv(lit, base, 0.25) : mixv(darkWin, base, 0.3)) : mixv(base, [0, 0, 0], 0.25);
              } else if (wz > 0.28 && wz < 0.72 && wy > 0.3 && wy < 0.78 && Y < Hb - 0.6) {
                c = hash(Math.floor(t / 2.3) * 7 + Math.floor(Y / 2.1), side) > (night ? 0.35 : 0.55) ? lit : darkWin;
              } else c = base;
              // the top edge catches the light
              if (Hb - Y < 0.35) c = mixv(c, [1, 0.85, 0.65], night ? 0.15 : 0.45);
            }
          }
          // ground
          if (dy < 0) {
            const t = h / -dy;
            if (!c || t < Z) {
              const X = dx * t;
              if (Math.abs(X) <= WALL) {
                Z = t;
                if (Math.abs(X) < ROAD) {
                  c = hex('#2a2e3a');
                  if (Math.abs(X) < 0.12 && frac(t / 3) < 0.5) c = hex('#e8c46a');
                  if (night) c = mixv(c, [0, 0, 0], 0.35);
                } else c = night ? hex('#2a2d3a') : hex('#5c606c');
                if (Math.abs(Math.abs(X) - ROAD) < 0.08) c = hex('#9aa0aa');
              }
            }
          }
          if (c) {
            const f = 1 - Math.exp(-Z / 38);
            c = mixv(c, haze, f * 0.9);
          } else {
            // sky
            const v = clamp((VY - fy) / VY);
            let s = mixv(sky.hor, sky.mid, sstep(0, 0.5, v));
            s = mixv(s, sky.top, sstep(0.45, 1, v));
            if (!night) {
              const d = Math.hypot(fx - 31, fy - 25);
              s = mixv(s, hex('#fff2cf'), clamp(1.15 - d / 3.4) + 0.35 * Math.exp(-d / 6));
            } else if (hash(px * 3.1, py * 1.7) > 0.965) s = mixv(s, [1, 1, 1], 0.8);
            c = s;
          }
          acc[0] += c[0];
          acc[1] += c[1];
          acc[2] += c[2];
        }
      const o = (py * PIX + px) * 3;
      out[o] = acc[0] / (SS * SS);
      out[o + 1] = acc[1] / (SS * SS);
      out[o + 2] = acc[2] / (SS * SS);
    }
  // the sign (and its bracket) in pixel space
  for (let py = SIGN.y0 - 2; py <= SIGN.y1; py++)
    for (let px = SIGN.x0; px < PIX; px++) {
      const o = (py * PIX + px) * 3;
      let c: RGB | null = null;
      if (py < SIGN.y0) {
        if (py === SIGN.y0 - 2 && px > SIGN.x1 - 3) c = hex('#1a1a22');
        else if ((px === SIGN.x0 + 4 || px === SIGN.x1 - 4) && py === SIGN.y0 - 1) c = hex('#1a1a22');
      } else if (px <= SIGN.x1) {
        const edge = px === SIGN.x0 || px === SIGN.x1 || py === SIGN.y0 || py === SIGN.y1;
        c = edge ? hex('#e9edf5') : signLetter(px, py) ? hex(night ? '#fff3b0' : '#ffe08a') : hex('#1d2440');
      }
      if (c) {
        out[o] = c[0];
        out[o + 1] = c[1];
        out[o + 2] = c[2];
      }
    }
  return out;
}

function blur(src: Float32Array, passes: number): Float32Array {
  let a = src.slice();
  let b = new Float32Array(a.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < PIX; y++)
      for (let x = 0; x < PIX; x++)
        for (let ch = 0; ch < 3; ch++) {
          let s = 0;
          let n = 0;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const xx = x + dx;
              const yy = y + dy;
              if (xx < 0 || yy < 0 || xx >= PIX || yy >= PIX) continue;
              s += a[(yy * PIX + xx) * 3 + ch];
              n++;
            }
          b[(y * PIX + x) * 3 + ch] = s / n;
        }
    [a, b] = [b, a];
  }
  return a;
}

export const STREET = raster(false);
export const NIGHT = raster(true);
/** the head's guesses, from rough to exact */
export const GUESSES = [blur(STREET, 14), blur(STREET, 5), blur(STREET, 1), STREET];

/** three frames of the same grey grain, so the static can shimmer */
export const STATIC: Float32Array[] = [11, 23, 37].map((seed) => {
  const g = gaussian(mulberry32(seed));
  const f = new Float32Array(PIX * PIX);
  for (let i = 0; i < f.length; i++) f[i] = clamp(0.5 + 0.2 * g());
  return f;
});

/** a fixed colour error for each patch, for the seams */
export const PATCH_ERR: RGB[] = (() => {
  const r = mulberry32(91);
  return Array.from({ length: NP * NP }, () => [(r() - 0.5) * 0.34, (r() - 0.5) * 0.34, (r() - 0.5) * 0.34] as RGB);
})();

export interface PaintOpts {
  /** 0 pure static .. 1 the picture */
  clear: number;
  /** which guess the picture is: 0 roughest .. 3 exact */
  sharp?: number;
  /** linear phase for the static to shimmer */
  shimmer?: number;
  /** 0 smooth .. 1 each patch off on its own with visible edges */
  seams?: number;
  /** per patch (index py*8+px), how much is hidden under static */
  mask?: (p: number) => number;
  /** blend toward the night version (an edit) */
  night?: number;
  /** clearing sweeps from left to right instead of all at once (0..1 width of the edge) */
  sweep?: number;
  /** the picture is laid on in rough brush strokes, 0 none .. 1 all of them (multiplies `clear`) */
  strokes?: number;
}

/** When each pixel is reached by a brush: ten wobbly horizontal strokes, laid down in a scattered order, each
 *  dragged across in alternating directions. 0 first .. 1 last. */
const STROKE_SEQ = [3, 7, 1, 5, 0, 8, 2, 6, 4, 9];
const STROKE_ORDER: Float32Array = (() => {
  const N = 10;
  const order = STROKE_SEQ;
  const out = new Float32Array(PIX * PIX);
  for (let py = 0; py < PIX; py++)
    for (let px = 0; px < PIX; px++) {
      const wob = 2.6 * Math.sin(px * 0.21 + py * 0.05) + 1.4 * Math.sin(px * 0.53 + 1.3);
      const band = clamp(Math.floor(((py + wob) / PIX) * N), 0, N - 1);
      const along = band % 2 === 0 ? px / PIX : 1 - px / PIX;
      out[py * PIX + px] = (order[band] + along * 0.9) / N;
    }
  return out;
})();

/** where the brush is while `strokes` runs, as a fraction of the canvas [across, down]; null when it isn't painting */
export function strokeHead(strokes: number): [number, number] | null {
  const s = strokes * 1.08 * 10 - 0.4;
  const n = Math.floor(s);
  if (n < 0 || n >= 10) return null;
  const along = clamp((s - n) / 0.9);
  const band = STROKE_SEQ.indexOf(n);
  return [band % 2 === 0 ? along : 1 - along, (band + 0.5) / 10];
}

/** colour of one pixel, 0..1 */
export function pixelAt(px: number, py: number, o: PaintOpts): RGB {
  const sharp = clamp(o.sharp ?? 3, 0, 3);
  const si = Math.min(2, Math.floor(sharp));
  const sf = sharp - si;
  const i = py * PIX + px;
  const k = i * 3;
  const A = GUESSES[si];
  const B = GUESSES[si + 1];
  let r = A[k] + (B[k] - A[k]) * sf;
  let g = A[k + 1] + (B[k + 1] - A[k + 1]) * sf;
  let b = A[k + 2] + (B[k + 2] - A[k + 2]) * sf;
  const nt = o.night ?? 0;
  if (nt > 0) {
    r += (NIGHT[k] - r) * nt;
    g += (NIGHT[k + 1] - g) * nt;
    b += (NIGHT[k + 2] - b) * nt;
  }
  const p = Math.floor(py / PATCH) * NP + Math.floor(px / PATCH);
  const seams = o.seams ?? 0;
  if (seams > 0) {
    const e = PATCH_ERR[p];
    r += e[0] * seams;
    g += e[1] * seams;
    b += e[2] * seams;
    const lx = px % PATCH;
    const ly = py % PATCH;
    if (lx === 0 || ly === 0 || lx === PATCH - 1 || ly === PATCH - 1) {
      const d = 1 - 0.3 * seams;
      r *= d;
      g *= d;
      b *= d;
    }
  }
  let a = clamp(o.clear);
  if (o.sweep) a = clamp((o.clear * (1 + o.sweep) - px / PIX) / o.sweep);
  if (o.mask) a *= 1 - clamp(o.mask(p));
  if (o.strokes !== undefined) a *= clamp((o.strokes * 1.08 - STROKE_ORDER[i]) / 0.08);
  if (a < 1) {
    const n = STATIC[Math.floor(Math.abs(o.shimmer ?? 0)) % 3][i];
    const nr = n * 0.93;
    const ng = n * 0.98;
    const nb = n * 1.08;
    r = nr + (r - nr) * a;
    g = ng + (g - ng) * a;
    b = nb + (b - nb) * a;
  }
  return [clamp(r), clamp(g), clamp(b)];
}

let scratch: { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData } | null = null;

/** paint the 64×64 picture into a canvas context, scaled to size×size at (x, y) */
export function paintPixels(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, o: PaintOpts) {
  if (!scratch) {
    const c = document.createElement('canvas');
    c.width = PIX;
    c.height = PIX;
    const sctx = c.getContext('2d');
    if (!sctx) return;
    scratch = { c, ctx: sctx, img: sctx.createImageData(PIX, PIX) };
  }
  const d = scratch.img.data;
  for (let py = 0; py < PIX; py++)
    for (let px = 0; px < PIX; px++) {
      const [r, g, b] = pixelAt(px, py, o);
      const q = (py * PIX + px) * 4;
      d[q] = r * 255;
      d[q + 1] = g * 255;
      d[q + 2] = b * 255;
      d[q + 3] = 255;
    }
  scratch.ctx.putImageData(scratch.img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scratch.c, x, y, size, size);
}

export interface PixelCanvasProps extends PaintOpts {
  s: SceneState;
  id: string;
  /** top-left */
  x: number;
  y: number;
  size: number;
  opacity?: number;
  /** the frame round it */
  frame?: number;
  /** the patch grid drawn over it */
  grid?: number;
  /** glow behind it */
  glow?: number;
  glowColor?: string;
}

export function PixelCanvas(props: PixelCanvasProps) {
  const { s, id, x, y, size, opacity = 1, frame = 1, grid = 0, glow = 0.6, glowColor = '#c9d3e6' } = props;
  if (opacity <= 0.001) return null;
  const S = Math.ceil(size);
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-cglow`}>
          <stop offset="0" stopColor={glowColor} stopOpacity={0.22} />
          <stop offset="1" stopColor={glowColor} stopOpacity={0} />
        </radialGradient>
      </defs>
      {glow > 0 && <ellipse cx={x + size / 2} cy={y + size / 2} rx={size * 0.95} ry={size * 0.95} fill={`url(#${id}-cglow)`} opacity={glow} />}
      <CanvasLayer state={s} x={x} y={y} width={S} height={S} draw={(ctx) => paintPixels(ctx, 0, 0, size, props)} />
      {grid > 0 &&
        Array.from({ length: NP - 1 }, (_, k) => {
          const v = ((k + 1) / NP) * size;
          const len = size * clamp(grid * 1.6 - k * 0.08);
          return (
            <g key={k} stroke="#0b0f18" strokeWidth={2} opacity={Math.min(1, grid * 1.5)}>
              <line x1={x + v} y1={y} x2={x + v} y2={y + len} />
              <line x1={x} y1={y + v} x2={x + len} y2={y + v} />
            </g>
          );
        })}
      {frame > 0 && <rect x={x - 1.5} y={y - 1.5} width={size + 3} height={size + 3} rx={3} fill="none" stroke={CANVAS} strokeWidth={2.5} opacity={frame} />}
    </g>
  );
}

/** stage position of a pixel coordinate on a canvas at (x, y, size) */
export const onCanvas = (x: number, y: number, size: number, px: number, py: number): [number, number] => [x + (px / PIX) * size, y + (py / PIX) * size];

// ───────────────────────── beams, labels, numbers ─────────────────────────

export type P2 = [number, number];

/** a point on a quadratic curve from a to b, bent sideways by `bend` */
export function curvePoint(a: P2, b: P2, bend: number, t: number): P2 {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const nx = -(b[1] - a[1]);
  const ny = b[0] - a[0];
  const l = Math.hypot(nx, ny) || 1;
  const c: P2 = [mx + (nx / l) * bend, my + (ny / l) * bend];
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}
export function curvePath(a: P2, b: P2, bend: number): string {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const nx = -(b[1] - a[1]);
  const ny = b[0] - a[0];
  const l = Math.hypot(nx, ny) || 1;
  return `M${a[0]},${a[1]} Q${mx + (nx / l) * bend},${my + (ny / l) * bend} ${b[0]},${b[1]}`;
}

export interface BeamProps {
  from: P2;
  to: P2;
  bend?: number;
  /** how much of the beam is drawn, 0..1 */
  draw: number;
  /** linear phase moving the marks along it */
  flow: number;
  color: string;
  width?: number;
  opacity?: number;
  marks?: number;
  /** size of the marks */
  mark?: number;
  /** marks as little squares of grain instead of dots */
  grain?: boolean;
}

export function Beam({ from, to, bend = 0, draw, flow, color, width = 3, opacity = 1, marks = 10, mark = 3.5, grain = false }: BeamProps) {
  if (opacity <= 0.001 || draw <= 0.001) return null;
  const d = curvePath(from, to, bend);
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={width * 4} strokeLinecap="round" pathLength={1} strokeDasharray={`${draw} 2`} />
      <path d={d} fill="none" stroke={color} strokeOpacity={0.85} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray={`${draw} 2`} />
      {Array.from({ length: marks }, (_, k) => {
        const t = frac(k / marks + flow);
        if (t > draw) return null;
        const [px, py] = curvePoint(from, to, bend, t);
        const fade = Math.min(1, t * 6, (draw - t) * 8);
        if (grain) {
          const g = 0.55 + 0.45 * hash(k, 3);
          return <rect key={k} x={px - mark / 2} y={py - mark / 2} width={mark} height={mark} fill={mix('#6b7385', color, g)} opacity={fade} />;
        }
        return <circle key={k} cx={px} cy={py} r={mark} fill="#ffffff" opacity={0.85 * fade} />;
      })}
    </g>
  );
}

export interface LabelProps {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  italic?: boolean;
  /** typed on: 0..1 of the characters shown */
  typed?: number;
  spacing?: number;
}

export function Label({ x, y, children, size = 30, color = INK, opacity = 1, anchor = 'middle', weight = 600, italic = false, typed, spacing = 0 }: LabelProps) {
  if (opacity <= 0.001) return null;
  let content = children;
  if (typed !== undefined && typeof children === 'string') {
    const n = Math.round(clamp(typed) * children.length);
    if (n === 0) return null;
    content = children.slice(0, n);
  }
  return (
    <text
      x={x}
      y={y}
      fontFamily={FONT}
      fontSize={size}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      fill={color}
      opacity={opacity}
      textAnchor={anchor}
      letterSpacing={spacing}
      stroke={BG}
      strokeWidth={size > 50 ? 8 : 5}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {content}
    </text>
  );
}

/** the book's question, across the top of the stage */
export const QUESTION = 'Read, draw, and not forget?';
export const QUESTION_Y = 66;

export interface VialProps {
  id: string;
  /** left edge */
  x: number;
  /** bottom of the liquid */
  base: number;
  w: number;
  /** height of the glass */
  h: number;
  /** height of the liquid, px */
  fill: number;
  color?: string;
  opacity?: number;
  /** the glass itself, 0..1 */
  glass?: number;
  /** linear phase for the surface to move */
  wave?: number;
  /** an earlier, higher level: the gap down to `fill` is shown as a loss */
  was?: number;
  /** skip the shading, when vials are packed side by side into one tank */
  flat?: boolean;
}

/** a score as a glass vial of liquid: the liquid's height is the score */
export function Vial({ id, x, base, w, h, fill, color = READER, opacity = 1, glass = 1, wave = 0, was = 0, flat = false }: VialProps) {
  if (opacity <= 0.001) return null;
  const top = base - Math.max(0, fill);
  const n = Math.max(4, Math.round(w / 12));
  const amp = Math.min(2.2, w / 40);
  let surf = `M${x},${base} L${x},${top}`;
  for (let k = 0; k <= n; k++) {
    const xx = x + (k / n) * w;
    surf += ` L${xx},${top + Math.sin(wave * Math.PI * 2 + k * 0.9) * amp}`;
  }
  surf += ` L${x + w},${base} Z`;
  const r = Math.min(12, w * 0.22);
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-liq`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.28} />
          <stop offset="0.4" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </linearGradient>
      </defs>
      {glass > 0 && <rect x={x - 5} y={base - h} width={w + 10} height={h + 5} rx={r} fill="#0d161e" fillOpacity={0.7 * glass} />}
      {fill > 0.5 && (
        <g>
          <path d={surf} fill={color} fillOpacity={0.8} />
          {!flat && <path d={surf} fill={`url(#${id}-liq)`} />}
          <line x1={x} x2={x + w} y1={top} y2={top} stroke={mix(color, '#ffffff', 0.55)} strokeWidth={3} strokeLinecap="round" />
        </g>
      )}
      {was > fill + 0.5 && <rect x={x} y={base - was} width={w} height={Math.max(0, was - Math.max(0, fill) - 3)} fill={BAD} opacity={0.3} />}
      {was > fill + 0.5 && <line x1={x - 6} x2={x + w + 6} y1={base - was} y2={base - was} stroke={INK} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="6 6" />}
      {glass > 0 && (
        <g opacity={glass}>
          <rect x={x - 5} y={base - h} width={w + 10} height={h + 5} rx={r} fill="none" stroke="#d6e2ee" strokeOpacity={0.45} strokeWidth={2} />
          <line x1={x + 3} x2={x + 3} y1={base - h + r} y2={base - 8} stroke="#ffffff" strokeOpacity={0.22} strokeWidth={3} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

/** the scale every average and HallusionBench bar shares (score 0..1) */
export const SCORE = { base: 500, per: 600 };
export const scoreY = (v: number) => SCORE.base - v * SCORE.per;

// ───────────────────────── the bolted-on painter (chapter 1, and its ghost in chapter 4) ─────────────────────────

/** a boxy violet machine with a clamp, a lens and a nozzle; (x, y) is the top-left of its front face */
export function Painter({ id, x, y, o, clampOn = 1, rot = 0 }: { id: string; x: number; y: number; o: number; clampOn?: number; rot?: number }) {
  if (o <= 0.001) return null;
  const W = 130;
  const H = 112;
  const DX = 30;
  const DY = -16;
  return (
    <g opacity={o} transform={`translate(${x},${y}) rotate(${rot})`}>
      <defs>
        <linearGradient id={`${id}-pface`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.3} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </linearGradient>
      </defs>
      <rect x={-62} y={38} width={66} height={18} rx={4} fill="#4c3f73" stroke={OTHER} strokeWidth={1.5} />
      {[-48, -14].map((bx) => (
        <circle key={bx} cx={bx} cy={47} r={4} fill={mix('#4c3f73', '#f1ecff', clampOn)} />
      ))}
      <path d={`M0,0 L${W},0 L${W + DX},${DY} L${DX},${DY} Z`} fill="#c7b6ff" opacity={0.9} />
      <rect x={0} y={0} width={W} height={H} fill="#7b62d6" />
      <rect x={0} y={0} width={W} height={H} fill={`url(#${id}-pface)`} />
      <path d={`M${W},0 L${W + DX},${DY} L${W + DX},${H + DY} L${W},${H} Z`} fill="#4e3d96" />
      <circle cx={W / 2} cy={H / 2} r={24} fill="#2a2150" stroke="#e5dcff" strokeWidth={3} />
      <circle cx={W / 2} cy={H / 2} r={9} fill="#e5dcff" opacity={0.8} />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={14} y={14 + k * 9} width={26} height={4} rx={2} fill="#e5dcff" opacity={0.5} />
      ))}
      <path d={`M${W + DX * 0.5},${H / 2 - 14} L${W + DX + 24},${H / 2 - 4} L${W + DX + 24},${H / 2 + 6} L${W + DX * 0.5},${H / 2 + 14} Z`} fill="#a58cf5" />
    </g>
  );
}
/** where the painter's nozzle is, relative to (x, y) */
export const PAINTER_NOZZLE: P2 = [184, 57];

// ───────────────────────── the dial (the gate) ─────────────────────────

export interface DialProps {
  x: number;
  y: number;
  r: number;
  /** 0 shut .. 1 open */
  value: number;
  scale?: number;
  opacity?: number;
  /** a warm halo, 0..1 */
  glow?: number;
  /** "shut" and "open" written at the ends of the scale, 0..1 */
  marks?: number;
  ticks?: number;
}

export const dialAngle = (v: number) => -130 + 260 * v;

export function Dial({ x, y, r, value, scale = 1, opacity = 1, glow = 0, marks = 0, ticks = 11 }: DialProps) {
  if (opacity <= 0.001 || scale <= 0.001) return null;
  const tickEls: ReactNode[] = [];
  for (let k = 0; k < ticks; k++) {
    const a = (dialAngle(k / (ticks - 1)) * Math.PI) / 180;
    const end = k === 0 || k === ticks - 1;
    tickEls.push(
      <line
        key={k}
        x1={Math.sin(a) * (r - r * 0.12)}
        y1={-Math.cos(a) * (r - r * 0.12)}
        x2={Math.sin(a) * (r - r * (end ? 0.4 : 0.3))}
        y2={-Math.cos(a) * (r - r * (end ? 0.4 : 0.3))}
        stroke={end ? INK : DIM}
        strokeWidth={Math.max(1.2, r / 22) * (end ? 1.6 : 1)}
      />,
    );
  }
  const ms = (dialAngle(0) * Math.PI) / 180;
  const me = (dialAngle(1) * Math.PI) / 180;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <circle r={r + Math.max(6, r * 0.22)} fill={DETAIL} opacity={0.06 + 0.3 * glow} />
      <circle r={r} fill="#111b25" stroke="#c9d3e0" strokeWidth={Math.max(1.5, r / 15)} />
      {tickEls}
      <g transform={`rotate(${dialAngle(value)})`}>
        <line x1={0} y1={r * 0.17} x2={0} y2={-r * 0.78} stroke={DETAIL} strokeWidth={Math.max(2, r / 9)} strokeLinecap="round" />
      </g>
      <circle r={Math.max(2.5, r * 0.15)} fill="#e9edf5" />
      {marks > 0 && (
        <g opacity={marks}>
          <Label x={Math.sin(ms) * r - 8} y={-Math.cos(ms) * r + 26} size={22} anchor="end" weight={600} color={INK}>
            shut
          </Label>
          <Label x={Math.sin(me) * r + 8} y={-Math.cos(me) * r + 26} size={22} anchor="start" weight={600} color={INK}>
            open
          </Label>
        </g>
      )}
    </g>
  );
}

// ───────────────────────── six reading tests, early in training (Table 5, after 10k steps) ─────────────────────────

export const TESTS6 = ['MMBench', 'MMStar', 'AI2D', 'RealWorldQA', 'HallusionBench', 'OCRBench'];
/** trained only to read */
export const READ6 = [0.693, 0.507, 0.72, 0.624, 0.39, 0.692];
/** trained to read and draw */
export const DRAW6 = [0.612, 0.491, 0.656, 0.565, 0.213, 0.635];
export const HB6 = 4;
export const MMB6 = 0;
/** a score card: a glass of liquid whose height is the score, to scale (`per` px for a score of 1) */
export const CARD = { w: 54, h: 255, per: 330, step: 96, x0: 690, base: 435 };
/** centre of card k in the row */
export const cardX = (k: number) => CARD.x0 + k * CARD.step;

export interface ScoreCardProps {
  id: string;
  /** centre */
  x: number;
  base: number;
  /** the score, 0..1 */
  value: number;
  /** an earlier score, drawn as a dashed line; below it, the loss shows red. 0 = none */
  mark?: number;
  markO?: number;
  name: string;
  /** which of two staggered rows the name sits in, so long names never touch */
  row?: number;
  nameO?: number;
  nameSize?: number;
  nameColor?: string;
  opacity?: number;
  /** a highlight round the card, 0..1 */
  hot?: number;
  wave?: number;
  color?: string;
  /** stretch the glass sideways (the card stays on the same scale) */
  widen?: number;
}

export function ScoreCard({ id, x, base, value, mark = 0, markO = 1, name, row = 0, nameO = 1, nameSize = 21, nameColor = INK, opacity = 1, hot = 0, wave = 0, color = READER, widen = 1 }: ScoreCardProps) {
  if (opacity <= 0.001) return null;
  const w = CARD.w * widen;
  const x0 = x - w / 2;
  const fill = value * CARD.per;
  const my = base - mark * CARD.per;
  return (
    <g opacity={opacity}>
      {hot > 0.001 && <rect x={x0 - 14} y={base - CARD.h - 12} width={w + 28} height={CARD.h + 24} rx={16} fill="none" stroke={HEAD} strokeWidth={3} opacity={hot * 0.9} />}
      <Vial id={id} x={x0} base={base} w={w} h={CARD.h} fill={fill} color={color} wave={wave} />
      {mark > 0 && markO > 0.001 && fill < mark * CARD.per - 3 && <rect x={x0} y={my} width={w} height={Math.max(0, mark * CARD.per - fill - 2)} fill={BAD} opacity={0.35 * markO} />}
      {mark > 0 && markO > 0.001 && <line x1={x0 - 9} x2={x0 + w + 9} y1={my} y2={my} stroke={INK} strokeWidth={2.5} strokeDasharray="7 6" opacity={0.85 * markO} />}
      <Label x={x} y={base + 34 + row * 27} size={nameSize} weight={600} color={nameColor} opacity={nameO}>
        {name}
      </Label>
    </g>
  );
}

// ───────────────────────── seven reading tests, the finished model (Table 2) ─────────────────────────

export const TESTS7 = ['MathVista', 'MMBench', 'RealWorldQA', 'MMStar', 'HallusionBench', 'AI2D', 'OCRBench'];
/** [original reader (Qwen3-VL-4B-Instruct), Beers] */
export const T7: [number, number][] = [
  [73.7, 74.6],
  [85.1, 82.0],
  [70.9, 66.8],
  [69.8, 70.5],
  [57.6, 58.8],
  [84.1, 83.7],
  [88.1, 82.7],
];
export const OCR7 = 6;

// ───────────────────────── the seven reading tests as one column of rows (ch2 line 8, ch4 lines 4 and 7) ─────────────────────────

export interface RowsGeom {
  /** x of the zero line; names sit to its left, right-aligned */
  x: number;
  /** baseline of the column's head */
  y: number;
  /** px for a score of 100 */
  width: number;
  /** distance between rows */
  rowH?: number;
}
const ROWS_FIRST = 64;
/** centre line of row k */
export const rowY = (g: RowsGeom, k: number) => g.y + ROWS_FIRST + k * (g.rowH ?? 38);
/** x where a bar of score v ends */
export const rowX = (g: RowsGeom, v: number) => g.x + (v / 100) * g.width;
/** the four tests where Beers scored lower, the three where it scored higher */
export const FELL7 = T7.map(([o, b]) => b < o);

export interface ReadingRowsProps extends RowsGeom {
  /** rows growing, 0..1 (staggered top to bottom) */
  up: number;
  /** the head "reading tests, scored out of 100" and the key, 0..1 */
  head?: number;
  /** red ticks on the four shorter Beers bars, 0..1 */
  ticks?: number;
  /** green ticks on the three longer Beers bars, 0..1 */
  good?: number;
  /** the OCRBench row picked out (a frame round it), 0..1 */
  mark?: number;
  /** "text in images" written under "OCRBench", 0..1 */
  ocrNote?: number;
  /** the other rows dimmed while OCRBench is picked out, 0..1 */
  dimOthers?: number;
  /** the filled bar's name in the key (chapter 4 says which Beers it is) */
  beersName?: string;
  opacity?: number;
}

/** Seven rows, one per test: the name at the left, the original reader as an outlined bar and Beers as a filled teal
 *  bar under it, both from one zero line, to scale. */
export function ReadingRows({ x, y, width, rowH = 38, up, head = 1, ticks = 0, good = 0, mark = 0, ocrNote = 0, dimOthers = 0, beersName = 'Beers', opacity = 1 }: ReadingRowsProps) {
  if (opacity <= 0.001 || up <= 0.001) return null;
  const geom = { x, y, width, rowH };
  const BH = 12;
  const rows: ReactNode[] = [];
  T7.forEach(([orig, beers], k) => {
    const u = smooth(stag(up, k, 7, 2));
    if (u <= 0.001) return;
    const cy = rowY(geom, k);
    const xo = x + (orig / 100) * width * u;
    const xb = x + (beers / 100) * width * u;
    const fell = FELL7[k];
    const isOcr = k === OCR7;
    const o = isOcr ? 1 : 1 - 0.7 * dimOthers;
    rows.push(
      <g key={k} opacity={o}>
        <Label x={x - 16} y={cy + (isOcr && ocrNote > 0.001 ? 0 : 7)} size={20} anchor="end" weight={600} color={isOcr ? mix(INK, HEAD, mark) : INK} opacity={u}>
          {TESTS7[k]}
        </Label>
        <rect x={x} y={cy - BH - 1} width={Math.max(0, xo - x)} height={BH} fill="none" stroke="#c3cedb" strokeWidth={2} strokeDasharray="5 4" />
        <rect x={x} y={cy + 1} width={Math.max(0, xb - x)} height={BH} fill={READER} fillOpacity={0.9} />
        <rect x={x} y={cy + 1} width={Math.max(0, xb - x)} height={3} fill="#eafffd" opacity={0.7} />
        {fell && ticks > 0.001 && (
          <g opacity={ticks * u}>
            <rect x={xb} y={cy + 2} width={Math.max(0, xo - xb)} height={BH - 2} fill={BAD} opacity={0.45} />
            <rect x={xb - 2} y={cy - BH - 3} width={5} height={2 * BH + 8} rx={1.5} fill={BAD} />
          </g>
        )}
        {!fell && good > 0.001 && (
          <g opacity={good * u}>
            <rect x={xb - 3} y={cy - BH - 3} width={5} height={2 * BH + 8} rx={1.5} fill={GOOD} />
          </g>
        )}
      </g>,
    );
  });
  const cyO = rowY(geom, OCR7);
  return (
    <g opacity={opacity}>
      <line x1={x} x2={x} y1={rowY(geom, 0) - 20} y2={rowY(geom, 6) + 20} stroke={DIM} strokeWidth={2} opacity={smooth(clamp(up * 4))} />
      {head > 0.001 && (
        <g opacity={head}>
          <Label x={x - 166} y={y} size={22} anchor="start" weight={600} color={INK}>
            reading tests, scored out of 100
          </Label>
          <rect x={x - 166} y={y + 17} width={24} height={11} fill="none" stroke="#c3cedb" strokeWidth={2} strokeDasharray="4 3" />
          <Label x={x - 134} y={y + 29} size={20} anchor="start" weight={500} color={INK}>
            original reader
          </Label>
          <rect x={x + 30} y={y + 17} width={24} height={11} fill={READER} />
          <Label x={x + 62} y={y + 29} size={20} anchor="start" weight={600} color={READER}>
            {beersName}
          </Label>
        </g>
      )}
      {rows}
      {mark > 0.001 && (
        <rect x={x - 186} y={cyO - 22} width={Math.max(0, (88.1 / 100) * width + 200)} height={ocrNote > 0.001 ? 52 : 44} rx={10} fill="none" stroke={HEAD} strokeWidth={2.5} opacity={mark * 0.9} />
      )}
      <Label x={x - 16} y={cyO + 22} size={20} anchor="end" weight={500} color={INK} opacity={ocrNote * smooth(stag(up, OCR7, 7, 2))}>
        text in images
      </Label>
    </g>
  );
}

export interface PairsProps {
  /** left edge of the first pair */
  x0: number;
  step: number;
  /** width of one bar */
  w: number;
  base: number;
  /** px per point */
  per: number;
  /** bars rising, 0..1 (staggered) */
  up: number;
  /** red ticks on the four that fell, 0..1 */
  ticks?: number;
  /** test names under the pairs, 0..1 */
  names?: number;
  nameSize?: number;
  /** keep every name at full strength through a focus (drawn outside the dimmed pair) */
  keepNames?: boolean;
  /** each name's colour (default INK) */
  nameColor?: (k: number) => string;
  /** move the legend up (negative) or down, px */
  legendDy?: number;
  /** the two staggered name rows, as [first row below the base, gap to the second] */
  nameRows?: [number, number];
  /** "original reader" and "Beers" written above the right end, 0..1 */
  legend?: number;
  /** one pair picked out, the others dimmed, 0..1 */
  focus?: number;
  focusOn?: number;
  opacity?: number;
}

export const pairCenter = (p: { x0: number; step: number; w: number }, k: number) => p.x0 + k * p.step + p.w + 1.5;

export function ReadingPairs({ x0, step, w, base, per, up, ticks = 0, names = 1, nameSize = 21, keepNames = false, nameColor, nameRows = [30, 26], legend = 0, legendDy = 0, focus = 0, focusOn = OCR7, opacity = 1 }: PairsProps) {
  if (opacity <= 0.001 || up <= 0.001) return null;
  const els: ReactNode[] = [];
  const kept: ReactNode[] = [];
  T7.forEach(([orig, beers], k) => {
    const u = smooth(stag(up, k, 7, 2));
    if (u <= 0.001) return;
    const dimmed = k === focusOn ? 1 : 1 - 0.75 * focus;
    const gx = x0 + k * step;
    const bx = gx + w + 3;
    const ho = orig * per * u;
    const hb = beers * per * u;
    const fell = beers < orig;
    const name = (o: number) => (
      <Label key={`n${k}`} x={gx + w + 1.5} y={base + nameRows[0] + (k % 2) * nameRows[1]} size={nameSize} weight={600} color={nameColor ? nameColor(k) : INK} opacity={o}>
        {TESTS7[k]}
      </Label>
    );
    if (keepNames) kept.push(name(names * u));
    els.push(
      <g key={k} opacity={dimmed}>
        <rect x={gx} y={base - ho} width={w} height={ho} fill="none" stroke="#c3cedb" strokeWidth={2} strokeDasharray="5 4" />
        <rect x={bx} y={base - hb} width={w} height={hb} fill={READER} fillOpacity={0.88} />
        <rect x={bx} y={base - hb} width={w * 0.35} height={hb} fill="#ffffff" opacity={0.18} />
        <rect x={bx} y={base - hb} width={w} height={3} fill="#eafffd" opacity={0.8} />
        {fell && ticks > 0.001 && (
          <g opacity={ticks * u}>
            <rect x={bx - 1} y={base - hb - 2} width={w + 2} height={5} fill={BAD} />
            <path d={`M${bx + w / 2 - 7},${base - ho - 16} L${bx + w / 2 + 7},${base - ho - 16} L${bx + w / 2},${base - ho - 6} Z`} fill={BAD} />
          </g>
        )}
        {!keepNames && name(names * u * (k === focusOn ? 1 : 1 - focus))}
      </g>,
    );
  });
  const right = x0 + 6 * step + 2 * w + 3;
  return (
    <g opacity={opacity}>
      <line x1={x0 - 14} x2={right + 14} y1={base} y2={base} stroke={DIM} strokeWidth={2} opacity={smooth(clamp(up * 3))} />
      {els}
      {kept}
      {legend > 0.001 && (
        <g opacity={legend} transform={legendDy ? `translate(0,${legendDy})` : undefined}>
          <rect x={right - 330} y={base - 92 * per - 36} width={18} height={24} fill="none" stroke="#c3cedb" strokeWidth={2} strokeDasharray="4 3" />
          <Label x={right - 304} y={base - 92 * per - 16} size={22} anchor="start" weight={500} color={DIM}>
            original reader
          </Label>
          <rect x={right - 82} y={base - 92 * per - 36} width={18} height={24} fill={READER} />
          <Label x={right - 56} y={base - 92 * per - 16} size={22} anchor="start" weight={600} color={READER}>
            Beers
          </Label>
        </g>
      )}
    </g>
  );
}

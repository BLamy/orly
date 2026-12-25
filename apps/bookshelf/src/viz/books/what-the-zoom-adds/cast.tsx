// What the Zoom Adds: the recurring cast. The street photograph is a real one-point perspective scene (every mark is
// a 3D line projected through one camera); the model's blocky view is computed from that same photograph's own
// brightness, cell by cell, so the shop sign really does turn into a smudge. Also: the sky-blue box, the white-bordered
// crop, the black square, the small everyday picture, a thin gauge and the zoom switch.
import { interpolateRgb } from 'd3';
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

export const PHOTO = '#9fb3c8';
export const VIEW = '#5c6b7a';
export const BOX = '#8fd3ff';
export const CROP = '#f2f8ff';
export const BLACK = '#2a2f36';
export const INK = '#eef3f8';
export const MUTED = '#9aabbf';
export const BAD = '#fb7185';
export const GOOD = '#34d399';
export const FONT = colors.font.ui;

// ───────────────────────── small math ─────────────────────────

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
export const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
});
export const center = (r: Rect): [number, number] => [r.x + r.w / 2, r.y + r.h / 2];
/** a rect of the given width and the photograph's shape, centred on a point */
export const photoRect = (cx: number, cy: number, w: number): Rect => ({ x: cx - w / 2, y: cy - (w * 0.625) / 2, w, h: w * 0.625 });
/** where a region of the photograph lands when the whole photograph is drawn at `r` */
export const subRect = (r: Rect, src: Rect): Rect => {
  const s = r.w / PW;
  return { x: r.x + src.x * s, y: r.y + src.y * s, w: src.w * s, h: src.h * s };
};
/** the first `p` of a string, for text typing in */
export const typed = (text: string, p: number) => text.slice(0, Math.round(clamp(p) * text.length));

// ───────────────────────── the street photograph ─────────────────────────
// Photo units: 1600 × 1000. Camera 1.6 m above the road, looking down the street.

export const PW = 1600;
export const PH = 1000;
export const FULL: Rect = { x: 0, y: 0, w: PW, h: PH };
const F = 760;
const VX = 800;
const VY = 470;
const EYE = 1.6;
type P = [number, number];
const pr = (X: number, Y: number, Z: number): P => [VX + (F * X) / Z, VY - (F * (Y - EYE)) / Z];

type Layer = 'end' | 'road' | 'dash' | 'walk' | 'faceL' | 'faceR' | 'shop' | 'win' | 'lit' | 'awning' | 'car' | 'person' | 'sign';
const LAYERS: Layer[] = ['end', 'road', 'dash', 'walk', 'faceL', 'faceR', 'shop', 'win', 'lit', 'awning', 'car', 'person', 'sign'];
const LUM: Record<Layer, (x: number, y: number) => number> = {
  end: () => 0.22,
  road: (_x, y) => 0.02 + 0.07 * clamp((PH - y) / (PH - VY)),
  dash: () => 0.32,
  walk: () => 0.09,
  faceL: (x) => 0.04 + 0.17 * clamp(x / (VX - 50)),
  faceR: (x) => 0.04 + 0.18 * clamp((PW - x) / (PW - VX - 50)),
  shop: () => 0.28,
  win: () => 0.17,
  lit: () => 0.5,
  awning: () => 0.22,
  car: () => 0.12,
  person: () => 0.06,
  sign: () => 1,
};
const fills: { pts: P[]; layer: Layer }[] = [];
const lines: { pts: P[]; fine: boolean }[] = [];
const fill = (layer: Layer, pts: P[]) => fills.push({ layer, pts });
const line = (pts: P[], fine = false) => lines.push({ pts, fine });

/** a rectangle on a wall that runs along the street (the plane X = const) */
const wallQuad = (X: number, Z0: number, Z1: number, Y0: number, Y1: number): P[] => [
  pr(X, Y0, Z0),
  pr(X, Y1, Z0),
  pr(X, Y1, Z1),
  pr(X, Y0, Z1),
];
/** a rectangle facing the camera (the plane Z = const) */
const faceQuad = (Z: number, X0: number, X1: number, Y0: number, Y1: number): P[] => [
  pr(X0, Y0, Z),
  pr(X0, Y1, Z),
  pr(X1, Y1, Z),
  pr(X1, Y0, Z),
];
const groundQuad = (Y: number, X0: number, X1: number, Z0: number, Z1: number): P[] => [
  pr(X0, Y, Z0),
  pr(X1, Y, Z0),
  pr(X1, Y, Z1),
  pr(X0, Y, Z1),
];

const END = 95;
const rand = mulberry32(2612);
{
  // the building that closes the street, with the bookshop
  fill('end', faceQuad(END, -6, 6, 0, 15));
  line([pr(-6, 15, END), pr(6, 15, END)]);
  line([pr(-6, 14.5, END), pr(6, 14.5, END)], true);
  line([pr(-6, 3.6, END), pr(6, 3.6, END)], true);
  for (const fy of [6.2, 9.4, 12.4])
    for (const fx of [-4.6, -2, 0.6, 3.2]) {
      fill(rand() < 0.35 ? 'lit' : 'win', faceQuad(END, fx, fx + 1.4, fy, fy + 1.8));
    }
  fill('shop', faceQuad(END, -5.2, -0.6, 0.5, 2.9));
  line([pr(-2.9, 0.5, END), pr(-2.9, 2.9, END)], true);
  fill('win', faceQuad(END, 2.4, 3.8, 0, 2.6));
  line([pr(3.1, 0, END), pr(3.1, 2.6, END)], true);
  fill('shop', faceQuad(END, 4.2, 5.6, 0.6, 2.9));
  // a person at the shop door, and a plant by it
  fill('person', faceQuad(END - 0.5, 1.45, 1.95, 0, 1.45));
  fill('person', faceQuad(END - 0.5, 1.53, 1.87, 1.5, 1.8));
  fill('awning', faceQuad(END - 0.4, -0.2, 0.4, 0, 0.55));
  line([pr(0, 0.55, END - 0.4), pr(-0.35, 1.1, END - 0.4)], true);
  line([pr(0, 0.55, END - 0.4), pr(0.1, 1.2, END - 0.4)], true);
  line([pr(0, 0.55, END - 0.4), pr(0.4, 1.05, END - 0.4)], true);
  // the sign
  fill('sign', faceQuad(END - 0.3, 0.6, 5.4, 3.0, 5.0));

  // road, kerbs, the sidewalks and their far edge
  fill('road', groundQuad(0, -4, 4, 1.2, END));
  fill('walk', groundQuad(0.15, -6, -4, 1.2, END));
  fill('walk', groundQuad(0.15, 4, 6, 1.2, END));
  for (const X of [-4, 4]) line([pr(X, 0.15, 1.2), pr(X, 0.15, END)]);
  for (const X of [-6, 6]) line([pr(X, 0, 1.2), pr(X, 0, END)]);
  line([pr(-6, 0, END), pr(6, 0, END)]);
  for (let z = 3; z < END - 3; z += 5.5) fill('dash', groundQuad(0, -0.09, 0.09, z, z + 2.4));
  // overhead tram wires, with their cross-spans
  for (const X of [-1.6, 1.6]) line([pr(X, 6.6, 1.2), pr(X, 6.6, END)], true);
  for (let z = 6; z < END; z += 14) line([pr(-6, 7, z), pr(6, 7, z)], true);

  // the two rows of buildings
  const left: [number, number, number][] = [
    [1.2, 16, 16],
    [16, 27, 11],
    [27, 38, 19],
    [38, 52, 9],
    [52, 66, 14],
    [66, 80, 10],
    [80, END, 13],
  ];
  const right: [number, number, number][] = [
    [1.2, 13, 12],
    [13, 30, 18],
    [30, 41, 10],
    [41, 55, 15],
    [55, 70, 8],
    [70, 82, 12],
    [82, END, 16],
  ];
  for (const [side, rows] of [
    [-1, left],
    [1, right],
  ] as const) {
    const X = 6 * side;
    rows.forEach(([z0, z1, h], bi) => {
      fill(side < 0 ? 'faceL' : 'faceR', wallQuad(X, z0, z1, 0, h));
      line([pr(X, 0, z0), pr(X, h, z0), pr(X, h, z1), pr(X, 0, z1)]);
      line([pr(X, h - 0.5, z0), pr(X, h - 0.5, z1)], true);
      line([pr(X, 3.6, z0), pr(X, 3.6, z1)], true);
      // ground-floor shopfronts
      for (let z = z0 + 0.8; z + 3 < z1; z += 4) fill(rand() < 0.5 ? 'shop' : 'win', wallQuad(X, z, z + 3, 0.5, 3));
      // an awning on every other building
      if (bi % 2 === 0) {
        const a0 = z0 + 0.6;
        const a1 = z1 - 0.6;
        const out = X - side * 1.4;
        fill('awning', [pr(X, 3.4, a0), pr(X, 3.4, a1), pr(out, 2.8, a1), pr(out, 2.8, a0)]);
      }
      // the upper windows
      for (let y = 4.4; y + 2.2 < h - 0.6; y += 3.2)
        for (let z = z0 + 1; z + 1.3 < z1 - 0.5; z += 2.6) fill(rand() < 0.2 && z > 22 ? 'lit' : 'win', wallQuad(X, z, z + 1.3, y, y + 1.9));
    });
  }

  // street lamps
  for (const X of [-4.5, 4.5])
    for (let z = 9; z < 90; z += 14) {
      const arm = X - Math.sign(X) * 1;
      line([pr(X, 0.15, z), pr(X, 5.4, z), pr(arm, 5.6, z)]);
      fill('lit', faceQuad(z, arm - 0.25, arm + 0.25, 5.35, 5.6));
    }

  // two parked cars
  for (const [x0, x1, z] of [
    [-3.9, -2.1, 18],
    [2.1, 3.9, 40],
  ] as const) {
    fill('car', faceQuad(z, x0, x1, 0.3, 1.1));
    fill('car', faceQuad(z + 0.8, x0 + 0.2, x1 - 0.2, 1.1, 1.55));
    line([pr(x0, 0.3, z), pr(x0, 1.1, z), pr(x1, 1.1, z), pr(x1, 0.3, z), pr(x0, 0.3, z)]);
    line([pr(x0 + 0.2, 1.1, z + 0.8), pr(x0 + 0.2, 1.55, z + 0.8), pr(x1 - 0.2, 1.55, z + 0.8), pr(x1 - 0.2, 1.1, z + 0.8)], true);
    fill('lit', faceQuad(z - 0.01, x0 + 0.1, x0 + 0.45, 0.65, 0.85));
    fill('lit', faceQuad(z - 0.01, x1 - 0.45, x1 - 0.1, 0.65, 0.85));
  }

  // people on the sidewalks
  for (const [x, z] of [
    [-5, 12],
    [4.8, 26],
    [-4.7, 47],
    [5.1, 63],
  ] as const) {
    fill('person', faceQuad(z, x - 0.25, x + 0.25, 0.15, 1.5));
    fill('person', faceQuad(z, x - 0.16, x + 0.16, 1.52, 1.85));
    line([pr(x - 0.25, 0.15, z), pr(x - 0.25, 1.5, z), pr(x + 0.25, 1.5, z), pr(x + 0.25, 0.15, z)], true);
  }
}

/** the shop sign, in photo units */
const SIGN_A = pr(0.6, 5.0, END - 0.3);
const SIGN_B = pr(5.4, 3.0, END - 0.3);
const SIGN_W0 = SIGN_B[0] - SIGN_A[0];
const SIGN_H0 = SIGN_B[1] - SIGN_A[1];
export const SIGN: Rect = { x: SIGN_A[0], y: SIGN_A[1], w: SIGN_B[0] - SIGN_A[0], h: SIGN_B[1] - SIGN_A[1] };
/** the box the model draws around the sign, in photo units (the photograph's shape) */
export const SIGN_BOX: Rect = { x: SIGN.x + SIGN.w / 2 - 52, y: SIGN.y + SIGN.h / 2 - 34.5, w: 104, h: 65 };
/** the empty top-left corner where the box drifts off to when the view is too small to find the sign */
export const LOST_BOX: Rect = { x: 470, y: 120, w: 128, h: 80 };
/** a lit window up the right-hand street, where a second box can go */
export const WINDOW_BOX: Rect = { x: 1030, y: 250, w: 128, h: 80 };

// the sign's lettering, drawn as strokes on a 10 × 14 grid per letter
const GLYPHS = [
  'M1 1V13H6Q9 13 9 10Q9 7 6 7H1M6 7Q8.5 7 8.5 4Q8.5 1 6 1H1',
  'M5 1Q9 1 9 7Q9 13 5 13Q1 13 1 7Q1 1 5 1Z',
  'M5 1Q9 1 9 7Q9 13 5 13Q1 13 1 7Q1 1 5 1Z',
  'M1 1V13M9 1L1 8.5M3.8 6L9 13',
  'M9 3Q8 1 5 1Q1 1 1 4Q1 6.5 5 7Q9 7.5 9 10Q9 13 5 13Q2 13 1 11',
]
  .map((d, i) => d.replace(/([MLHVQ])([^MLHVQZ]*)/g, (_m, c: string, args: string) => {
    const n = args.trim().split(/\s+/).map(Number);
    if (c === 'H') return `H${n[0] + i * 10}`;
    if (c === 'V') return `V${n[0]}`;
    return c + n.map((v, k) => (k % 2 === 0 ? v + i * 10 : v)).join(' ');
  }))
  .join('');
const GLYPH_S = Math.min((SIGN_W0 * 0.84) / 50, (SIGN_H0 * 0.72) / 14);

const dOf = (pts: P[], close = true) =>
  pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') + (close ? 'Z' : '');
const LAYER_D: Record<Layer, string> = Object.fromEntries(LAYERS.map((l) => [l, ''])) as Record<Layer, string>;
for (const f of fills) LAYER_D[f.layer] += dOf(f.pts);
const MAIN_D = lines
  .filter((l) => !l.fine)
  .map((l) => dOf(l.pts, false))
  .join('');
const FINE_D = lines
  .filter((l) => l.fine)
  .map((l) => dOf(l.pts, false))
  .join('');

const LAYER_FILL: Record<Layer, (pre: string) => string> = {
  end: () => '#1c2836',
  road: (pre) => `url(#${pre}-road)`,
  walk: () => '#121a24',
  faceL: (pre) => `url(#${pre}-faceL)`,
  faceR: (pre) => `url(#${pre}-faceR)`,
  shop: () => '#2c3d4f',
  dash: () => '#7d8ea2',
  win: () => '#18232f',
  lit: () => '#a9bccf',
  awning: () => '#263443',
  car: () => '#141c25',
  person: () => '#0a0f15',
  sign: () => '#e6eef6',
};
const LAYER_STROKE: Partial<Record<Layer, number>> = { shop: 0.7, win: 0.55, awning: 0.7, end: 0.9, faceL: 0.8, faceR: 0.8 };

/** Gradients the photograph uses; draw once per chapter, before any photograph. */
export function StreetDefs({ pre }: { pre: string }) {
  return (
    <defs>
      <linearGradient id={`${pre}-sky`} x1="0" y1="0" x2="0" y2={VY} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#070b11" />
        <stop offset="1" stopColor="#1d2a39" />
      </linearGradient>
      <linearGradient id={`${pre}-road`} x1="0" y1={PH} x2="0" y2={VY} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#06090d" />
        <stop offset="1" stopColor="#141d27" />
      </linearGradient>
      <linearGradient id={`${pre}-faceL`} x1="0" y1="0" x2={VX - 50} y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#0a1017" />
        <stop offset="1" stopColor="#223142" />
      </linearGradient>
      <linearGradient id={`${pre}-faceR`} x1={PW} y1="0" x2={VX + 50} y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#0b1219" />
        <stop offset="1" stopColor="#253547" />
      </linearGradient>
      <radialGradient id={`${pre}-glow`}>
        <stop offset="0" stopColor={BOX} stopOpacity="0.32" />
        <stop offset="1" stopColor={BOX} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** The street, in photo units (0..1600 × 0..1000). */
export function StreetArt({ pre, lit = 0 }: { pre: string; lit?: number }) {
  return (
    <g>
      <rect width={PW} height={PH} fill={`url(#${pre}-sky)`} />
      {LAYERS.map((l) => (
        <path
          key={l}
          d={LAYER_D[l]}
          fill={LAYER_FILL[l](pre)}
          fillOpacity={l === 'lit' ? 0.75 : 1}
          stroke={LAYER_STROKE[l] ? PHOTO : 'none'}
          strokeWidth={LAYER_STROKE[l]}
          strokeOpacity={0.75}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <path d={MAIN_D} fill="none" stroke={PHOTO} strokeWidth={1.1} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d={FINE_D} fill="none" stroke={PHOTO} strokeWidth={0.6} strokeOpacity={0.8} vectorEffect="non-scaling-stroke" />
      <rect x={SIGN.x} y={SIGN.y} width={SIGN.w} height={SIGN.h} fill="none" stroke="#5f7286" strokeWidth={0.9} />
      <rect x={SIGN.x - 3} y={SIGN.y - 3} width={SIGN.w + 6} height={SIGN.h + 6} fill="none" stroke={CROP} strokeOpacity={lit * 0.9} strokeWidth={1.4} />
      <path
        d={GLYPHS}
        transform={`translate(${SIGN.x + (SIGN.w - 50 * GLYPH_S) / 2} ${SIGN.y + (SIGN.h - 14 * GLYPH_S) / 2}) scale(${GLYPH_S})`}
        fill="none"
        stroke="#16202b"
        strokeWidth={2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/**
 * A region of the street photograph (`src`, photo units) drawn into `r` (stage units), clipped to it.
 * `src = FULL` is the whole photograph; `src = SIGN_BOX` is the crop.
 */
export function PhotoWindow({
  pre,
  id,
  r,
  src = FULL,
  opacity = 1,
  lit = 0,
}: {
  pre: string;
  id: string;
  r: Rect;
  src?: Rect;
  opacity?: number;
  lit?: number;
}) {
  if (opacity <= 0.001 || r.w < 1) return null;
  const s = r.w / src.w;
  return (
    <g opacity={opacity}>
      <clipPath id={`${pre}-${id}`}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} />
      </clipPath>
      <g clipPath={`url(#${pre}-${id})`}>
        <g transform={`translate(${r.x - src.x * s} ${r.y - src.y * s}) scale(${s})`}>
          <StreetArt pre={pre} lit={lit} />
        </g>
      </g>
    </g>
  );
}

/** a hairline frame around a photograph */
export function PhotoFrame({ r, opacity = 1, color = '#3d4f61' }: { r: Rect; opacity?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  return <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke={color} strokeWidth={1.2} opacity={opacity} />;
}

// ───────────────────────── brightness, and the blocky view ─────────────────────────
// The photograph is rasterised once, here, onto a 320 × 200 grid of 5-unit cells: fills in paint order, then every
// line as ink along its length. The model's view at n cells across is the average of that grid over each cell.

const G = 5;
const NX = PW / G;
const NY = PH / G;
const LUMA = new Float32Array(NX * NY);
{
  const inside = (pts: P[], x: number, y: number) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  for (let i = 0; i < NY; i++) {
    const y = (i + 0.5) * G;
    const sky = y < VY ? 0.04 + 0.1 * (y / VY) : 0.04;
    for (let j = 0; j < NX; j++) LUMA[i * NX + j] = sky;
  }
  const ordered = [...fills].sort((a, b) => LAYERS.indexOf(a.layer) - LAYERS.indexOf(b.layer));
  for (const f of ordered) {
    const xs = f.pts.map((p) => p[0]);
    const ys = f.pts.map((p) => p[1]);
    const j0 = Math.max(0, Math.floor(Math.min(...xs) / G));
    const j1 = Math.min(NX - 1, Math.ceil(Math.max(...xs) / G));
    const i0 = Math.max(0, Math.floor(Math.min(...ys) / G));
    const i1 = Math.min(NY - 1, Math.ceil(Math.max(...ys) / G));
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) if (inside(f.pts, (j + 0.5) * G, (i + 0.5) * G)) LUMA[i * NX + j] = LUM[f.layer]((j + 0.5) * G, (i + 0.5) * G);
    if (f.layer === 'win' || f.layer === 'shop') lines.push({ pts: [...f.pts, f.pts[0]], fine: true });
  }
  for (const l of lines) {
    const ink = (l.fine ? 0.5 : 0.9) / (G * G);
    for (let k = 1; k < l.pts.length; k++) {
      const [ax, ay] = l.pts[k - 1];
      const [bx, by] = l.pts[k];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.max(1, Math.ceil(len / 1.5));
      const step = len / steps;
      for (let s = 0; s < steps; s++) {
        const u = (s + 0.5) / steps;
        const j = Math.floor((ax + (bx - ax) * u) / G);
        const i = Math.floor((ay + (by - ay) * u) / G);
        if (i >= 0 && i < NY && j >= 0 && j < NX) LUMA[i * NX + j] += ink * step;
      }
    }
  }
}

const LEVELS = 14;
const rampLow = interpolateRgb('#07090c', VIEW);
const rampHigh = interpolateRgb(VIEW, '#d2dce6');
const levelColor = (k: number) => {
  const u = k / (LEVELS - 1);
  return u < 0.55 ? rampLow(u / 0.55) : rampHigh((u - 0.55) / 0.45);
};
const toLevel = (lum: number) => Math.round(Math.pow(clamp(lum / 0.5), 0.8) * (LEVELS - 1));

/** average brightness of the photograph over a region, photo units */
function meanLum(x0: number, y0: number, x1: number, y1: number) {
  const j0 = clamp(Math.floor(x0 / G), 0, NX - 1);
  const j1 = clamp(Math.ceil(x1 / G) - 1, j0, NX - 1);
  const i0 = clamp(Math.floor(y0 / G), 0, NY - 1);
  const i1 = clamp(Math.ceil(y1 / G) - 1, i0, NY - 1);
  let s = 0;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) s += LUMA[i * NX + j];
  return s / ((i1 - i0 + 1) * (j1 - j0 + 1));
}

export interface Tiles {
  /** one path per grey level, in photo units */
  paths: { d: string; fill: string }[];
  src: Rect;
}

/** The region `src` of the photograph seen through nx × ny cells; `gap` is the dark seam between tiles, 0..1. */
export function tiles(src: Rect, nx: number, ny: number, gap = 0.1): Tiles {
  const cw = src.w / nx;
  const ch = src.h / ny;
  const g = Math.min(cw, ch) * gap;
  const ds: string[] = Array.from({ length: LEVELS }, () => '');
  for (let i = 0; i < ny; i++)
    for (let j = 0; j < nx; j++) {
      const x = src.x + j * cw;
      const y = src.y + i * ch;
      const k = toLevel(meanLum(x, y, x + cw, y + ch));
      ds[k] += `M${(x + g / 2).toFixed(1)} ${(y + g / 2).toFixed(1)}h${(cw - g).toFixed(1)}v${(ch - g).toFixed(1)}h${(g - cw).toFixed(1)}Z`;
    }
  return { src, paths: ds.map((d, k) => ({ d, fill: levelColor(k) })).filter((p) => p.d) };
}

/** The whole photograph at n cells across, stretched back up `up` times with smooth (bilinear) filling. */
export function softTiles(n: number, up: number): Tiles {
  const m = Math.round(n * 0.625);
  const cw = PW / n;
  const grid: number[] = [];
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) grid.push(meanLum(j * cw, i * cw, (j + 1) * cw, (i + 1) * cw));
  const at = (i: number, j: number) => grid[clamp(i, 0, m - 1) * n + clamp(j, 0, n - 1)];
  const N = n * up;
  const M = m * up;
  const fw = PW / N;
  const ds: string[] = Array.from({ length: LEVELS }, () => '');
  for (let i = 0; i < M; i++)
    for (let j = 0; j < N; j++) {
      const gy = (i + 0.5) / up - 0.5;
      const gx = (j + 0.5) / up - 0.5;
      const i0 = Math.floor(gy);
      const j0 = Math.floor(gx);
      const fy = gy - i0;
      const fx = gx - j0;
      const v = lerp(lerp(at(i0, j0), at(i0, j0 + 1), fx), lerp(at(i0 + 1, j0), at(i0 + 1, j0 + 1), fx), fy);
      ds[toLevel(v)] += `M${(j * fw).toFixed(1)} ${(i * fw).toFixed(1)}h${(fw + 0.6).toFixed(1)}v${(fw + 0.6).toFixed(1)}h${(-fw - 0.6).toFixed(1)}Z`;
    }
  return { src: FULL, paths: ds.map((d, k) => ({ d, fill: levelColor(k) })).filter((p) => p.d) };
}

/** the model's view of the whole photograph at n cells across */
export const VIEWS: Record<number, Tiles> = {};
for (const n of [64, 32, 16, 8]) VIEWS[n] = tiles(FULL, n, Math.round(n * 0.625), n >= 64 ? 0.06 : 0.1);

/** Tiles drawn into a stage rect `r` (which shows `t.src`). */
export function TileView({ t, r, opacity = 1, clip }: { t: Tiles; r: Rect; opacity?: number; clip?: string }) {
  if (opacity <= 0.001 || r.w < 1) return null;
  const s = r.w / t.src.w;
  return (
    <g opacity={opacity} clipPath={clip ? `url(#${clip})` : undefined}>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="#05070a" />
      <g transform={`translate(${r.x - t.src.x * s} ${r.y - t.src.y * s}) scale(${s})`}>
        {t.paths.map((p, i) => (
          <path key={i} d={p.d} fill={p.fill} />
        ))}
      </g>
    </g>
  );
}

// ───────────────────────── the small everyday picture ─────────────────────────
// A mug on a table by a window, in its own units (800 × 500). Big, plain shapes: nothing in it is too small to see.

export const EW = 800;
export const EH = 500;
/** the box around the mug, in the everyday picture's units */
export const MUG_BOX: Rect = { x: 372, y: 218, w: 224, h: 140 };

export function EverydayArt({ pre }: { pre: string }) {
  const line = { fill: 'none', stroke: '#c4d3e1', strokeWidth: 1.6, vectorEffect: 'non-scaling-stroke' as const, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <g>
      <rect width={EW} height={EH} fill={`url(#${pre}-room)`} />
      {/* a bright window with a plant on the sill */}
      <rect x={90} y={46} width={250} height={256} fill={`url(#${pre}-day)`} />
      <path d="M90 46h250v256H90Z M215 46v256 M90 174h250" {...line} strokeWidth={3} stroke="#d9e4ee" />
      <path d="M78 302h274v14H78Z" fill="#33465a" stroke="#c4d3e1" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
      <path d="M182 302 q-10 -70 -62 -96 M188 302 q8 -86 -14 -150 M196 302 q34 -54 86 -70 M190 302 q-34 -30 -70 -24" {...line} stroke={GOOD} strokeOpacity={0.8} strokeWidth={2.2} />
      <path d="M150 302 h80 l-10 -0 l-6 0" fill="none" />
      <path d="M156 316 h68 l-8 44 h-52Z" fill="#46596d" stroke="#c4d3e1" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
      {/* the table */}
      <rect x={0} y={360} width={EW} height={140} fill="#18212b" />
      <path d="M0 360H800" {...line} strokeWidth={2.4} />
      <path d="M570 360 l18 -20 h150 l-18 20Z" fill="#3a4f66" stroke="#c4d3e1" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
      <path d="M574 352 l18 -20 h150" {...line} strokeOpacity={0.6} />
      {/* the mug */}
      <path d="M420 250 h120 v95 q0 15 -15 15 h-90 q-15 0 -15 -15Z" fill="#e8eff6" stroke="#ffffff" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
      <path d="M420 290 h120" stroke={BOX} strokeOpacity={0.55} strokeWidth={6} />
      <ellipse cx={480} cy={250} rx={60} ry={9} fill="#5b4636" stroke="#ffffff" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
      <path d="M540 272 q40 0 40 32 q0 30 -40 30" fill="none" stroke="#e8eff6" strokeWidth={9} />
      <path d="M455 230 q-12 -20 4 -38 M485 228 q-12 -22 6 -44 M512 230 q-10 -18 4 -34" {...line} strokeOpacity={0.75} />
    </g>
  );
}

export function EverydayDefs({ pre }: { pre: string }) {
  return (
    <defs>
      <linearGradient id={`${pre}-room`} x1="0" y1="0" x2="0" y2={EH} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#1f2b38" />
        <stop offset="1" stopColor="#2a3846" />
      </linearGradient>
      <linearGradient id={`${pre}-day`} x1="0" y1="46" x2="0" y2="302" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#7d9bb9" />
        <stop offset="1" stopColor="#b9cde0" />
      </linearGradient>
    </defs>
  );
}

/** brightness of the everyday picture at a point, in its own units: the same shapes EverydayArt draws */
function everydayLum(x: number, y: number) {
  const inR = (x0: number, y0: number, x1: number, y1: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  // the mug, its coffee and its handle
  if (inR(420, 241, 540, 259) && ((x - 480) / 60) ** 2 + ((y - 250) / 9) ** 2 <= 1) return 0.16;
  if (inR(420, 250, 540, 360)) return 0.48;
  const hr = ((x - 540) / 40) ** 2 + ((y - 303) / 31) ** 2;
  if (x > 540 && hr <= 1.25 && hr >= 0.75) return 0.45;
  // the book on the table, the plant pot, the sill
  if (inR(570, 340, 740, 360)) return 0.2;
  if (inR(156, 316, 224, 360)) return 0.22;
  if (inR(78, 302, 352, 316)) return 0.2;
  // the window: its frame, the plant against it, the bright panes
  if (inR(87, 43, 343, 305)) {
    if (Math.abs(x - 90) < 4 || Math.abs(x - 215) < 4 || Math.abs(x - 340) < 4 || Math.abs(y - 46) < 4 || Math.abs(y - 174) < 4) return 0.5;
    if (((x - 192) / 78) ** 2 + ((y - 262) / 62) ** 2 <= 1) return 0.2;
    return 0.3 + 0.12 * ((y - 46) / 256);
  }
  if (y >= 358 && y <= 362) return 0.32;
  if (y > 360) return 0.06;
  return 0.09 + 0.04 * (y / 360);
}

/** The everyday picture seen through nx × ny cells: the squeezed whole picture, blocky like the model's view. */
export function everydayTiles(nx: number, ny: number, gap = 0.08): Tiles {
  const cw = EW / nx;
  const ch = EH / ny;
  const g = Math.min(cw, ch) * gap;
  const ds: string[] = Array.from({ length: LEVELS }, () => '');
  for (let i = 0; i < ny; i++)
    for (let j = 0; j < nx; j++) {
      const x = j * cw;
      const y = i * ch;
      let sum = 0;
      for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) sum += everydayLum(x + ((a + 0.5) * cw) / 5, y + ((b + 0.5) * ch) / 5);
      const k = toLevel(sum / 25);
      ds[k] += `M${(x + g / 2).toFixed(1)} ${(y + g / 2).toFixed(1)}h${(cw - g).toFixed(1)}v${(ch - g).toFixed(1)}h${(g - cw).toFixed(1)}Z`;
    }
  return { src: { x: 0, y: 0, w: EW, h: EH }, paths: ds.map((d, k) => ({ d, fill: levelColor(k) })).filter((p) => p.d) };
}

/** the everyday picture drawn into a stage rect of its shape (w : h = 1.6) */
export function Everyday({ pre, id, r, opacity = 1, src }: { pre: string; id: string; r: Rect; opacity?: number; src?: Rect }) {
  if (opacity <= 0.001 || r.w < 1) return null;
  const sr = src ?? { x: 0, y: 0, w: EW, h: EH };
  const s = r.w / sr.w;
  return (
    <g opacity={opacity}>
      <clipPath id={`${pre}-${id}`}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} />
      </clipPath>
      <g clipPath={`url(#${pre}-${id})`}>
        <g transform={`translate(${r.x - sr.x * s} ${r.y - sr.y * s}) scale(${s})`}>
          <EverydayArt pre={pre} />
        </g>
      </g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke="#3d4f61" strokeWidth={1.2} />
    </g>
  );
}
/** where the mug's box lands when the everyday picture is drawn at `r` */
export const mugRect = (r: Rect): Rect => {
  const s = r.w / EW;
  return { x: r.x + MUG_BOX.x * s, y: r.y + MUG_BOX.y * s, w: MUG_BOX.w * s, h: MUG_BOX.h * s };
};

// ───────────────────────── the box, the crop, the black square ─────────────────────────

/** The sky-blue box: corner ticks first (draw 0..0.4), then its edges (0.4..1). `glow` adds a soft halo. */
export function FocusBox({
  r,
  draw = 1,
  opacity = 1,
  glow = 0,
  width = 2,
  color = BOX,
  dash,
}: {
  r: Rect;
  draw?: number;
  opacity?: number;
  glow?: number;
  width?: number;
  color?: string;
  dash?: string;
}) {
  if (opacity <= 0.001 || draw <= 0) return null;
  const t = Math.min(r.w, r.h) * 0.3;
  const c = span(draw, 0, 0.4);
  const e = span(draw, 0.35, 1);
  const L = t * c;
  const { x, y, w, h } = r;
  const ticks = `M${x} ${y + L}V${y}H${x + L} M${x + w - L} ${y}H${x + w}V${y + L} M${x + w} ${y + h - L}V${y + h}H${x + w - L} M${x + L} ${y + h}H${x}V${y + h - L}`;
  const per = 2 * (w + h);
  return (
    <g opacity={opacity}>
      {glow > 0 && (
        <>
          <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={6} fill="none" stroke={color} strokeOpacity={0.18 * glow} strokeWidth={10} />
          <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={3} fill="none" stroke={color} strokeOpacity={0.3 * glow} strokeWidth={4} />
        </>
      )}
      {e > 0 && (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill="none"
          stroke={color}
          strokeWidth={width * 0.7}
          strokeDasharray={dash ?? `${per * e} ${per}`}
          strokeOpacity={dash ? e : 1}
        />
      )}
      {c > 0 && <path d={ticks} fill="none" stroke={color} strokeWidth={width * 1.6} strokeLinecap="square" />}
    </g>
  );
}

/** the crop's bright white border, with a soft shadow under it */
export function CropFrame({ r, opacity = 1, border = 1 }: { r: Rect; opacity?: number; border?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} pointerEvents="none">
      <rect x={r.x - 2} y={r.y - 2} width={r.w + 4} height={r.h + 4} fill="none" stroke={CROP} strokeWidth={3.5} strokeOpacity={border} />
      <rect x={r.x - 9} y={r.y - 9} width={r.w + 18} height={r.h + 18} rx={6} fill="none" stroke={CROP} strokeOpacity={0.08 * border} strokeWidth={8} />
    </g>
  );
}

/** a shadow card behind a lifted crop */
export function Lift({ r, opacity = 1 }: { r: Rect; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={r.x - 4} y={r.y + 8} width={r.w + 8} height={r.h + 8} rx={8} fill="#000" opacity={0.35} />
      <rect x={r.x - 1} y={r.y + 3} width={r.w + 2} height={r.h + 2} rx={4} fill="#000" opacity={0.4} />
    </g>
  );
}

export function BlackSquare({ r, opacity = 1 }: { r: Rect; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="#030405" stroke="#4a525c" strokeWidth={1.5} opacity={opacity} />;
}

// ───────────────────────── text, marks, gauges ─────────────────────────

export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  anchor = 'middle',
  opacity = 1,
  weight = 600,
  font = FONT,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
  font?: string;
}) {
  if (opacity <= 0.001 || !text) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={font}
      fontWeight={weight}
      fontSize={size}
      fill={color}
      opacity={opacity}
      paintOrder="stroke"
      stroke="#05070a"
      strokeOpacity={0.85}
      strokeWidth={Math.max(4, size * 0.2)}
      strokeLinejoin="round"
    >
      {text}
    </text>
  );
}

/** an arrowhead at (x, y) pointing along `ang` radians */
export function Head({ x, y, ang, size = 12, color = INK, opacity = 1 }: { x: number; y: number; ang: number; size?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const a1 = ang + Math.PI * 0.82;
  const a2 = ang - Math.PI * 0.82;
  return (
    <path
      d={`M${x} ${y}L${x + Math.cos(a1) * size} ${y + Math.sin(a1) * size}L${x + Math.cos(a2) * size} ${y + Math.sin(a2) * size}Z`}
      fill={color}
      opacity={opacity}
    />
  );
}

/** a check mark in a disc */
export function Check({ x, y, r = 22, p = 1, color = GOOD, opacity = 1 }: { x: number; y: number; r?: number; p?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001 || p <= 0) return null;
  const s = 0.6 + 0.4 * smooth(clamp(p * 1.6));
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={r} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={2.5} />
      <path
        d={`M${-r * 0.45} ${r * 0.02}L${-r * 0.1} ${r * 0.36}L${r * 0.5} ${-r * 0.34}`}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={`${clamp(p * 1.4)} 1`}
      />
    </g>
  );
}

/** a cross made of two strokes, drawn in */
export function Cross({ x, y, size = 26, p = 1, color = BAD, opacity = 1 }: { x: number; y: number; size?: number; p?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001 || p <= 0) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  return (
    <g opacity={opacity} stroke={color} strokeWidth={5} strokeLinecap="round">
      <line x1={x - size} y1={y - size} x2={x - size + 2 * size * a} y2={y - size + 2 * size * a} />
      {b > 0 && <line x1={x + size} y1={y - size} x2={x + size - 2 * size * b} y2={y - size + 2 * size * b} />}
    </g>
  );
}

/**
 * A thin vertical gauge: a hairline track from `base` up to `top`, a zero tick, and a bright bar from `from` to
 * `value` (in points; `scale` px per point). The bar's tip carries a short needle.
 */
export function Gauge({
  x,
  base,
  top,
  scale,
  value,
  from = 0,
  color = GOOD,
  opacity = 1,
}: {
  x: number;
  base: number;
  top: number;
  scale: number;
  value: number;
  from?: number;
  color?: string;
  opacity?: number;
}) {
  if (opacity <= 0.001) return null;
  const y0 = base - from * scale;
  const y1 = base - value * scale;
  return (
    <g opacity={opacity}>
      <line x1={x} y1={base} x2={x} y2={top} stroke="#4b5b6c" strokeWidth={1.5} />
      <line x1={x - 12} y1={base} x2={x + 12} y2={base} stroke={MUTED} strokeWidth={2} />
      <rect x={x - 4} y={Math.min(y0, y1)} width={8} height={Math.max(0.6, Math.abs(y1 - y0))} rx={2} fill={color} />
      <rect x={x - 10} y={Math.min(y0, y1) - 3} width={20} height={Math.max(0.6, Math.abs(y1 - y0)) + 6} rx={6} fill={color} opacity={0.14} />
      <line x1={x - 18} y1={y1} x2={x + 18} y2={y1} stroke={color} strokeWidth={2} />
    </g>
  );
}

/** a pill switch labelled "zoom"; `on` 0..1 slides the knob */
export function ZoomSwitch({ x, y, on, opacity = 1 }: { x: number; y: number; on: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const col = interpolateRgb('#3a4654', BOX)(clamp(on));
  return (
    <g opacity={opacity}>
      <Label x={x - 12} y={y + 10} text="zoom" size={28} anchor="end" />
      <rect x={x} y={y - 17} width={68} height={34} rx={17} fill={col} fillOpacity={0.3 + 0.4 * on} stroke={col} strokeWidth={2} />
      <circle cx={x + 17 + 34 * clamp(on)} cy={y} r={12} fill={on > 0.5 ? CROP : '#9aa8b6'} />
      <Label x={x + 80} y={y + 10} text={on > 0.5 ? 'on' : 'off'} size={26} anchor="start" color={on > 0.5 ? BOX : MUTED} weight={700} />
    </g>
  );
}

export function Group({ children, opacity = 1 }: { children: ReactNode; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return <g opacity={opacity}>{children}</g>;
}

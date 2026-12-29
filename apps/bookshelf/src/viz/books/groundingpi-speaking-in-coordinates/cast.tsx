// Speaking in Coordinates: the recurring cast.
// The street picture (navy sky, grey road, big red car left, smaller blue car right) is always the hero.
// Amber is always a coordinate token, teal always a marker token, lilac always words, white the payload None,
// blue (#1f6fb2, lit) always the box, violet always a visual embedding. Green means passed, rose means trouble.
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

export const AMBER = '#f0b429';
export const AMBER_LIT = '#ffd88a';
export const TEAL = '#2bb3a3';
export const TEAL_LIT = '#7fe3d6';
export const LILAC = '#b79cff';
export const LILAC_LIT = '#ddd0ff';
export const BOX = '#1f6fb2';
export const BOX_LIT = '#5fb0ff';
export const VIOLET = '#8b7cf6';
export const VIOLET_LIT = '#c3baff';
export const RED_CAR = '#e0484f';
export const BLUE_CAR = '#3b5f8f';
export const SKY = '#162440';
export const GOOD = '#34d399';
export const BAD = '#fb7185';
export const INK = colors.TEXT;
export const SOFT = '#d5deea';
export const DIM = '#9aabc4';
export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const HALO = 'rgba(7, 11, 20, 0.88)';

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

// ── the example picture: 1000 × 600, boxes on the 0..999 grid ──────────────
export const RED_BOX = [100, 200, 500, 650] as const;
export const BLUE_BOX = [620, 420, 930, 800] as const;
export const POINT = [300, 425] as const;
/** the made-up tiny box around the hanging traffic light (only its x is ever written) */
export const TINY = [600, 45, 620, 115] as const;

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** grid value → stage position inside a picture frame */
export const gx = (f: Frame, v: number) => f.x + (v / 999) * f.w;
export const gy = (f: Frame, v: number) => f.y + (v / 999) * f.h;
export const gridRect = (f: Frame, b: readonly number[]) => ({
  x: gx(f, b[0]),
  y: gy(f, b[1]),
  w: gx(f, b[2]) - gx(f, b[0]),
  h: gy(f, b[3]) - gy(f, b[1]),
});

// local picture units: 1000 × 600
const L = (b: readonly number[]) => ({
  x: (b[0] / 999) * 1000,
  y: (b[1] / 999) * 600,
  w: ((b[2] - b[0]) / 999) * 1000,
  h: ((b[3] - b[1]) / 999) * 600,
});
const HORIZON = 330;
const R = L(RED_BOX);
const B = L(BLUE_BOX);
const T = L(TINY);

const rnd = mulberry32(20260917);
const STARS = Array.from({ length: 34 }, () => ({ x: rnd() * 1000, y: rnd() * 190, r: 0.8 + rnd() * 1.6, a: 0.25 + rnd() * 0.6 }));
const BUILDINGS: { x: number; w: number; top: number; tone: number }[] = [];
for (let x = -10; x < 1010; ) {
  const w = 60 + rnd() * 70;
  BUILDINGS.push({ x, w, top: 150 + rnd() * 120, tone: rnd() });
  x += w + 4 + rnd() * 10;
}
const WINDOWS: { x: number; y: number; on: number }[] = [];
for (const b of BUILDINGS) {
  for (let yy = b.top + 14; yy < HORIZON - 16; yy += 22) {
    for (let xx = b.x + 10; xx < b.x + b.w - 12; xx += 18) {
      const v = rnd();
      if (v < 0.22) WINDOWS.push({ x: xx, y: yy, on: 0.35 + rnd() * 0.55 });
    }
  }
}

// silhouette of a side-view car in unit box coordinates (front at the left)
const CAR_BODY =
  'M0.02 0.80 L0.02 0.58 Q0.03 0.48 0.12 0.46 L0.28 0.44 L0.38 0.10 Q0.40 0.05 0.46 0.05 L0.86 0.05 Q0.93 0.05 0.95 0.12 L0.98 0.46 Q0.995 0.50 0.995 0.58 L0.995 0.80 Q0.99 0.86 0.94 0.86 L0.06 0.86 Q0.02 0.86 0.02 0.80 Z';
const WIN_FRONT = 'M0.315 0.43 L0.405 0.13 Q0.415 0.11 0.44 0.11 L0.60 0.11 L0.60 0.43 Z';
const WIN_REAR = 'M0.63 0.11 L0.85 0.11 Q0.895 0.11 0.905 0.17 L0.93 0.43 L0.63 0.43 Z';

function Car({ uid, b, color, lit, deep }: { uid: string; b: { x: number; y: number; w: number; h: number }; color: string; lit: string; deep: string }) {
  const t = `translate(${b.x},${b.y}) scale(${b.w},${b.h})`;
  const wr = 0.135 * b.h;
  const wy = b.y + 0.86 * b.h;
  const wheels = [0.21, 0.79].map((u) => b.x + u * b.w);
  return (
    <g>
      <ellipse cx={b.x + b.w / 2} cy={b.y + b.h * 0.99} rx={b.w * 0.52} ry={b.h * 0.035} fill="#000" opacity={0.45} />
      <path d={CAR_BODY} transform={t} fill={`url(#${uid}-body-${color.slice(1)})`} />
      <path d={CAR_BODY} transform={t} fill="none" stroke={lit} strokeWidth={1.6} vectorEffect="non-scaling-stroke" opacity={0.7} />
      <path d={WIN_FRONT} transform={t} fill={`url(#${uid}-glass)`} />
      <path d={WIN_REAR} transform={t} fill={`url(#${uid}-glass)`} />
      <path d="M0.12 0.47 L0.97 0.47" transform={t} stroke={lit} strokeWidth={2} vectorEffect="non-scaling-stroke" opacity={0.55} />
      <path d="M0.615 0.46 L0.615 0.82" transform={t} stroke={deep} strokeWidth={2} vectorEffect="non-scaling-stroke" />
      {wheels.map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={wy} r={wr * 1.18} fill={deep} />
          <circle cx={cx} cy={wy} r={wr} fill="#0d1017" />
          <circle cx={cx} cy={wy} r={wr * 0.52} fill="#7d8799" />
          <circle cx={cx} cy={wy} r={wr * 0.2} fill="#c9d1de" />
        </g>
      ))}
      <ellipse cx={b.x + 0.035 * b.w} cy={b.y + 0.56 * b.h} rx={0.02 * b.w} ry={0.035 * b.h} fill="#fff1c2" />
      <circle cx={b.x + 0.02 * b.w} cy={b.y + 0.56 * b.h} r={0.09 * b.h} fill="#ffe9a8" opacity={0.16} />
      <rect x={b.x + 0.975 * b.w} y={b.y + 0.52 * b.h} width={0.02 * b.w} height={0.08 * b.h} rx={2} fill="#ff5a5a" />
    </g>
  );
}

/** The street picture, drawn in its own 1000 × 600 units and placed in a frame.
 *  `reveal` wipes it on from the left. */
export function StreetPicture({
  uid,
  f,
  reveal = 1,
  opacity = 1,
  light = 0,
}: {
  uid: string;
  f: Frame;
  reveal?: number;
  opacity?: number;
  /** slow 0..1 cycle for the lamp's flicker and window glow */
  light?: number;
}) {
  if (opacity <= 0.001 || reveal <= 0.001) return null;
  const s = f.w / 1000;
  const glowA = 0.22 + 0.05 * Math.sin(light * Math.PI * 2);
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={`${uid}-pic`}>
          <rect x={f.x} y={f.y} width={f.w * reveal} height={f.h} rx={10} />
        </clipPath>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1428" />
          <stop offset="0.55" stopColor={SKY} />
          <stop offset="1" stopColor="#2a3e63" />
        </linearGradient>
        <linearGradient id={`${uid}-road`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b414d" />
          <stop offset="1" stopColor="#262a33" />
        </linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b9d6f2" stopOpacity={0.85} />
          <stop offset="0.5" stopColor="#4d6a90" stopOpacity={0.9} />
          <stop offset="1" stopColor="#1c2a42" stopOpacity={0.95} />
        </linearGradient>
        <linearGradient id={`${uid}-body-${RED_CAR.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8a8f" />
          <stop offset="0.45" stopColor={RED_CAR} />
          <stop offset="1" stopColor="#8a2026" />
        </linearGradient>
        <linearGradient id={`${uid}-body-${BLUE_CAR.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d9cc6" />
          <stop offset="0.45" stopColor={BLUE_CAR} />
          <stop offset="1" stopColor="#1f3350" />
        </linearGradient>
        <radialGradient id={`${uid}-lamp`}>
          <stop offset="0" stopColor="#ffe6a3" stopOpacity={0.9} />
          <stop offset="1" stopColor="#ffe6a3" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${uid}-moon`}>
          <stop offset="0" stopColor="#f4f1e6" stopOpacity={0.5} />
          <stop offset="1" stopColor="#f4f1e6" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g clipPath={`url(#${uid}-pic)`}>
        <g transform={`translate(${f.x},${f.y}) scale(${s})`}>
          <rect x={0} y={0} width={1000} height={HORIZON + 2} fill={`url(#${uid}-sky)`} />
          <circle cx={880} cy={78} r={70} fill={`url(#${uid}-moon)`} />
          <circle cx={880} cy={78} r={22} fill="#efeadb" />
          <circle cx={871} cy={72} r={20} fill="#18264a" opacity={0.35} />
          {STARS.map((st, i) => (
            <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#dfe8ff" opacity={st.a * (0.75 + 0.25 * Math.sin(light * 6.28 * 3 + i))} />
          ))}
          {BUILDINGS.map((b, i) => (
            <rect key={i} x={b.x} y={b.top} width={b.w} height={HORIZON - b.top + 2} fill={mix('#142038', '#22324f', b.tone)} />
          ))}
          {WINDOWS.map((w, i) => (
            <rect key={i} x={w.x} y={w.y} width={8} height={10} fill="#ffcf73" opacity={w.on * (0.7 + 0.3 * Math.sin(light * 6.28 * 2 + i * 1.7))} />
          ))}
          {/* the wire and the small hanging traffic light */}
          <path d="M0 22 Q500 52 1000 20" fill="none" stroke="#0a0f1c" strokeWidth={2.4} />
          <line x1={T.x + T.w / 2} y1={36} x2={T.x + T.w / 2} y2={T.y + 2} stroke="#0a0f1c" strokeWidth={2} />
          <rect x={T.x + 2} y={T.y + 3} width={T.w - 4} height={T.h - 6} rx={3} fill="#0d121c" />
          {['#5b2324', '#5b4a1e', '#3dff9a'].map((c, i) => (
            <circle key={c} cx={T.x + T.w / 2} cy={T.y + 13 + i * 11} r={3.6} fill={c} />
          ))}
          <circle cx={T.x + T.w / 2} cy={T.y + 35} r={9} fill="#3dff9a" opacity={0.18} />
          {/* the road */}
          <rect x={0} y={HORIZON} width={1000} height={600 - HORIZON} fill={`url(#${uid}-road)`} />
          <rect x={0} y={HORIZON} width={1000} height={16} fill="#555c6b" />
          <rect x={0} y={HORIZON + 16} width={1000} height={3} fill="#1f232b" />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={i * 124 - 20} y={548} width={70} height={6} rx={3} fill="#d9dde4" opacity={0.55} />
          ))}
          {/* a street lamp between the cars */}
          <rect x={568} y={150} width={6} height={HORIZON + 10 - 150} fill="#0d121c" />
          <path d="M571 152 Q571 136 590 136 L604 136" fill="none" stroke="#0d121c" strokeWidth={5} />
          <ellipse cx={604} cy={140} rx={14} ry={5} fill="#ffe9b0" />
          <circle cx={604} cy={150} r={70} fill={`url(#${uid}-lamp)`} opacity={glowA * 2} />
          <ellipse cx={604} cy={HORIZON + 40} rx={120} ry={18} fill="#ffe6a3" opacity={glowA * 0.35} />
          <Car uid={uid} b={B} color={BLUE_CAR} lit="#a9c2e6" deep="#16243a" />
          <Car uid={uid} b={R} color={RED_CAR} lit="#ffb3b6" deep="#5e1418" />
        </g>
      </g>
      <rect x={f.x} y={f.y} width={f.w * reveal} height={f.h} rx={10} fill="none" stroke="#5d7396" strokeOpacity={0.55} strokeWidth={1.5} />
    </g>
  );
}

/** Approximate colour of the picture around a local point (1000 × 600 units), for the mosaic. */
export function pictureColorAt(lx: number, ly: number): string {
  const inCar = (b: { x: number; y: number; w: number; h: number }) => {
    const u = (lx - b.x) / b.w;
    const v = (ly - b.y) / b.h;
    if (u < 0.02 || u > 0.995 || v < 0.05 || v > 1) return null;
    if (v > 0.86) return Math.abs(u - 0.21) < 0.14 || Math.abs(u - 0.79) < 0.14 ? 'wheel' : null;
    if (v > 0.45) return 'body';
    const slope = 0.28 + (0.44 - v) * (0.1 / 0.34);
    if (u < slope || u > 0.97) return null;
    return v > 0.11 && u > 0.31 && u < 0.93 ? 'glass' : 'body';
  };
  const r = inCar(R);
  if (r === 'body') return RED_CAR;
  if (r === 'glass') return '#4d6a90';
  if (r === 'wheel') return '#15181f';
  const b = inCar(B);
  if (b === 'body') return BLUE_CAR;
  if (b === 'glass') return '#4d6a90';
  if (b === 'wheel') return '#15181f';
  if (ly >= HORIZON) return ly < HORIZON + 16 ? '#555c6b' : mix('#3b414d', '#262a33', (ly - HORIZON) / 270);
  for (const bd of BUILDINGS) if (lx >= bd.x && lx < bd.x + bd.w && ly >= bd.top) return mix('#142038', '#22324f', bd.tone);
  return mix('#0b1428', SKY, ly / 180);
}

/** Average colour of a rectangle of the picture, in local units. */
export function tileColor(x0: number, y0: number, w: number, h: number): string {
  let r = 0;
  let g = 0;
  let b = 0;
  const n = 6;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const c = parseInt(pictureColorAt(x0 + ((i + 0.5) / n) * w, y0 + ((j + 0.5) / n) * h).slice(1), 16);
      r += (c >> 16) & 255;
      g += (c >> 8) & 255;
      b += c & 255;
    }
  const k = n * n;
  const h2 = (v: number) => Math.round(v / k).toString(16).padStart(2, '0');
  return `#${h2(r)}${h2(g)}${h2(b)}`;
}

// ── tokens ─────────────────────────────────────────────────────────────────
export type Kind = 'coord' | 'marker' | 'phrase' | 'none';
export interface Tok {
  kind: Kind;
  text: string;
}
export const SIZE: Record<Kind, number> = { coord: 26, marker: 20, phrase: 22, none: 24 };
export const CHIP_H = 48;
const PAD = 11;
export function chipWidth(t: Tok, scale = 1): number {
  const size = SIZE[t.kind];
  const per = t.kind === 'phrase' ? 0.53 : 0.6;
  return (t.text.length * per * size + PAD * 2 + (t.kind === 'phrase' ? 6 : 0)) * scale;
}
const FILL: Record<Kind, [string, string]> = {
  coord: [AMBER, AMBER_LIT],
  marker: [TEAL, TEAL_LIT],
  phrase: [LILAC, LILAC_LIT],
  none: ['#e8edf5', '#ffffff'],
};

export const coordTok = (v: number): Tok => ({ kind: 'coord', text: `<${v}>` });
export const ANSWER: Tok[] = [
  { kind: 'marker', text: 'phrase start' },
  { kind: 'phrase', text: 'the red car' },
  { kind: 'marker', text: 'phrase end' },
  { kind: 'marker', text: 'box start' },
  ...RED_BOX.map(coordTok),
  { kind: 'marker', text: 'box end' },
];
export const NONE_ANSWER: Tok[] = [
  { kind: 'marker', text: 'phrase start' },
  { kind: 'phrase', text: 'the yellow car' },
  { kind: 'marker', text: 'phrase end' },
  { kind: 'marker', text: 'box start' },
  { kind: 'none', text: 'None' },
  { kind: 'marker', text: 'box end' },
];

/** Centres of a row of chips, laid out around cx. A wider gap goes after index `split`. */
export function rowLayout(toks: Tok[], cx: number, gap = 7, scale = 1, split = -1, splitGap = 20): number[] {
  const ws = toks.map((t) => chipWidth(t, scale));
  const total = ws.reduce((a, b) => a + b, 0) + gap * scale * (toks.length - 1) + (split >= 0 ? (splitGap - gap) * scale : 0);
  let x = cx - total / 2;
  return ws.map((w, i) => {
    const c = x + w / 2;
    x += w + gap * scale + (i === split ? (splitGap - gap) * scale : 0);
    return c;
  });
}

export type ChipState = 'normal' | 'ok' | 'bad' | 'grey';
/** A rounded token chip centred at (x, y). */
export function Chip({
  t,
  x,
  y,
  scale = 1,
  opacity = 1,
  glow = 0,
  state = 'normal',
  textOverride,
}: {
  t: Tok;
  x: number;
  y: number;
  scale?: number;
  opacity?: number;
  glow?: number;
  state?: ChipState;
  textOverride?: string;
}) {
  if (opacity <= 0.001 || scale <= 0.001) return null;
  const w = chipWidth(t, scale);
  const h = CHIP_H * scale;
  let [base, lit] = FILL[t.kind];
  if (state === 'bad') [base, lit] = [BAD, '#ffc2cc'];
  if (state === 'grey') [base, lit] = ['#56627a', '#7f8aa0'];
  const r = t.kind === 'marker' ? 8 * scale : h / 2;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <>
          <rect x={x - w / 2 - 10 * scale} y={y - h / 2 - 10 * scale} width={w + 20 * scale} height={h + 20 * scale} rx={r + 10 * scale} fill={base} opacity={0.12 * glow} />
          <rect x={x - w / 2 - 5 * scale} y={y - h / 2 - 5 * scale} width={w + 10 * scale} height={h + 10 * scale} rx={r + 5 * scale} fill={base} opacity={0.2 * glow} />
        </>
      )}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill={base} fillOpacity={0.2 + 0.12 * glow} stroke={base} strokeWidth={2 * scale} />
      <rect x={x - w / 2 + 3 * scale} y={y - h / 2 + 3 * scale} width={w - 6 * scale} height={h * 0.38} rx={Math.max(1, r - 3 * scale)} fill="#ffffff" opacity={0.07} />
      <text
        x={x}
        y={y + SIZE[t.kind] * scale * 0.36}
        textAnchor="middle"
        fontFamily={t.kind === 'phrase' ? ui : mono}
        fontSize={SIZE[t.kind] * scale}
        fontWeight={t.kind === 'phrase' ? 600 : 700}
        fill={lit}
      >
        {textOverride ?? t.text}
      </text>
    </g>
  );
}

// ── the box: thick blue outline with square corner ticks ───────────────────
export function BoxOutline({
  x,
  y,
  w,
  h,
  draw = 1,
  opacity = 1,
  color = BOX_LIT,
  dashed = false,
  width = 4,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  draw?: number;
  opacity?: number;
  color?: string;
  dashed?: boolean;
  width?: number;
}) {
  if (opacity <= 0.001) return null;
  const per = 2 * (w + h);
  const tick = Math.min(22, w * 0.3, h * 0.3);
  const corners: [number, number, number, number][] = [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x + w, y + h, -1, -1],
    [x, y + h, 1, -1],
  ];
  return (
    <g opacity={opacity}>
      {draw > 0 && (
        <>
          <rect x={x} y={y} width={w} height={h} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={width + 6} strokeDasharray={`${per * draw} ${per}`} />
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill="none"
            stroke={color}
            strokeWidth={width}
            strokeDasharray={dashed ? '10 7' : `${per * draw} ${per}`}
          />
        </>
      )}
      {corners.map(([cx, cy, sx, sy], i) => (
        <path key={i} d={`M${cx} ${cy + sy * tick} L${cx} ${cy} L${cx + sx * tick} ${cy}`} fill="none" stroke={color} strokeWidth={width + 2.5} strokeLinecap="square" />
      ))}
    </g>
  );
}

/** One square corner tick, pointing into the box from corner (x, y). */
export function CornerTick({ x, y, sx, sy, opacity = 1, size = 22, color = BOX_LIT }: { x: number; y: number; sx: number; sy: number; opacity?: number; size?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={14} fill={color} opacity={0.18} />
      <path d={`M${x} ${y + sy * size} L${x} ${y} L${x + sx * size} ${y}`} fill="none" stroke={color} strokeWidth={6} strokeLinecap="square" />
    </g>
  );
}

// ── the crosshair: the pointer that picks a place ──────────────────────────
export function Crosshair({ x, y, opacity = 1, color = '#f4f7fb', r = 18, spin = 0 }: { x: number; y: number; opacity?: number; color?: string; r?: number; spin?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <circle r={r * 2.2} fill={color} opacity={0.08} />
      <circle r={r} fill="none" stroke={HALO} strokeWidth={7} />
      <circle r={r} fill="none" stroke={color} strokeWidth={3} strokeDasharray={`${r * 1.2} ${r * 0.37}`} transform={`rotate(${spin})`} />
      {[0, 90, 180, 270].map((a) => (
        <line key={a} x1={r * 0.45} x2={r * 1.7} y1={0} y2={0} stroke={color} strokeWidth={3} strokeLinecap="round" transform={`rotate(${a})`} />
      ))}
      <circle r={3.5} fill={color} />
    </g>
  );
}

// ── a visual embedding: a tall thin bar of violet stripes ──────────────────
const embRand = mulberry32(777);
export const EMB_VALUES = Array.from({ length: 40 }, () => Array.from({ length: 14 }, () => embRand()));
export function EmbeddingBar({
  x,
  y,
  w = 20,
  h = 120,
  seed = 0,
  opacity = 1,
  glow = 0,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  seed?: number;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.001) return null;
  const vals = EMB_VALUES[seed % EMB_VALUES.length];
  const n = vals.length;
  const sh = h / n;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - w / 2 - 6} y={y - h / 2 - 6} width={w + 12} height={h + 12} rx={8} fill={VIOLET} opacity={0.22 * glow} />}
      <rect x={x - w / 2 - 2} y={y - h / 2 - 2} width={w + 4} height={h + 4} rx={4} fill="#1b1640" stroke={VIOLET} strokeWidth={1.5} />
      {vals.map((v, i) => (
        <rect key={i} x={x - w / 2} y={y - h / 2 + i * sh + 0.5} width={w} height={Math.max(0.5, sh - 1)} fill={mix('#3a2f8f', '#d6ceff', v)} />
      ))}
    </g>
  );
}

// ── text ───────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  children,
  size = 26,
  color = SOFT,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  halo = false,
  family = ui,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  halo?: boolean;
  family?: string;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={family}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      style={halo ? { paintOrder: 'stroke', stroke: HALO, strokeWidth: Math.max(4, size * 0.22), strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** A square bracket under (or over, dir = -1) a span, drawn on with `draw`. */
export function Bracket({ x1, x2, y, dir = 1, color = DIM, opacity = 1, draw = 1, depth = 10 }: { x1: number; x2: number; y: number; dir?: number; color?: string; opacity?: number; draw?: number; depth?: number }) {
  if (opacity <= 0.001 || draw <= 0.001) return null;
  const mid = (x1 + x2) / 2;
  const half = ((x2 - x1) / 2) * draw;
  return (
    <path
      d={`M${mid - half} ${y} L${mid - half} ${y + dir * depth} L${mid + half} ${y + dir * depth} L${mid + half} ${y} M${mid} ${y + dir * depth} L${mid} ${y + dir * (depth + 7)}`}
      fill="none"
      stroke={color}
      strokeWidth={2.5}
      opacity={opacity}
      strokeLinejoin="round"
    />
  );
}

export function Check({ x, y, s = 1, color = GOOD, opacity = 1, draw = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number; draw?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={15} fill={color} opacity={0.2} />
      <path d="M-7 0 L-2 6 L8 -6" fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${draw} 1`} />
    </g>
  );
}

export function Cross({ x, y, s = 1, color = BAD, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={18} fill={color} opacity={0.22} />
      <path d="M-8 -8 L8 8 M8 -8 L-8 8" stroke={color} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

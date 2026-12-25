// The Shared Map: the recurring cast. One dark sphere (the map), drawn as a real orthographic projection with a
// graticule and a skin of dots, turning slowly; gold for the sentence, teal for a photo, pink for a video, grey for a
// wrong answer; the language model as a stack of glass layers; and the cards that become points on the sphere.
import type { ReactNode } from 'react';
import { geoGraticule, geoInterpolate, geoOrthographic, geoPath, interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const MAP = '#2a3a40'; // the map
export const GOLD = '#f2c14e'; // the sentence
export const TEAL = '#5ad1c4'; // a photo, and the WeMM family
export const PINK = '#e07a9a'; // a video
export const GREY = '#8a949a'; // a wrong answer
export const TROUBLE = '#ff6a4d'; // something going wrong
export const RIGHT = '#4ade80'; // right
export const OTHER = '#9fb2c8'; // other people's models
export const WECHAT = '#2fbf71';
export const TXT = '#eef4f2';
export const MUTE = '#a7b8bb';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export type P = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const lerpP = (a: P, b: P, u: number): P => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** item i of n driven by one 0..1 channel */
export const stag = (p: number, i: number, n: number, w = 0.4) => clamp((p * (n - 1 + 1 / w) - i) * w);
/** rises 0→1 then falls back */
export const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));
const mixers = new Map<string, (u: number) => string>();
export const mix = (a: string, b: string, u: number) => {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const k = a + b;
  let f = mixers.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixers.set(k, f);
  }
  return f(u);
};

// ───────────────────────── the sphere ─────────────────────────
/** Where the sphere is and how it is turned. spin and tilt in degrees. */
export interface View {
  cx: number;
  cy: number;
  r: number;
  spin: number;
  tilt: number;
}
export const TILT = 16;
export const view = (cx: number, cy: number, r: number, spin: number, tilt = TILT): View => ({ cx, cy, r, spin, tilt });

const RAD = Math.PI / 180;
export interface Spot {
  x: number;
  y: number;
  /** depth: 1 facing us, 0 on the rim, negative behind */
  z: number;
  /** how visible a mark there is */
  a: number;
}
/** Orthographic projection of a point on the sphere (lon, lat in degrees). */
export function onGlobe(v: View, lon: number, lat: number): Spot {
  const p = (lon + v.spin) * RAD;
  const l = lat * RAD;
  const t = v.tilt * RAD;
  const X = Math.cos(l) * Math.sin(p);
  const Y = Math.sin(l);
  const Z = Math.cos(l) * Math.cos(p);
  const Y2 = Y * Math.cos(t) - Z * Math.sin(t);
  const Z2 = Y * Math.sin(t) + Z * Math.cos(t);
  return { x: v.cx + v.r * X, y: v.cy - v.r * Y2, z: Z2, a: clamp((Z2 + 0.02) / 0.22) };
}
/** the longitude that faces us at this spin */
export const front = (spin: number) => -spin;

const projector = (v: View) =>
  geoOrthographic().translate([v.cx, v.cy]).scale(v.r).rotate([v.spin, -v.tilt]).clipAngle(90).precision(0.5);

const GRATICULE = geoGraticule().step([30, 30])();
/** A great-circle arc along the surface, clipped to the side facing us. */
export function arcPath(v: View, a: P, b: P): string {
  return geoPath(projector(v))({ type: 'LineString', coordinates: [a, b] }) ?? '';
}
export function linePath(v: View, pts: P[]): string {
  return geoPath(projector(v))({ type: 'LineString', coordinates: pts }) ?? '';
}
/** A small circle on the surface around a point, radius in degrees. */
export function ringPath(v: View, c: P, deg: number): string {
  const pts: P[] = [];
  for (let i = 0; i <= 48; i++) {
    const b = (i / 48) * 2 * Math.PI;
    pts.push(offset(c, deg * Math.cos(b), deg * Math.sin(b)));
  }
  return geoPath(projector(v))({ type: 'LineString', coordinates: pts }) ?? '';
}
/** a point a few degrees east/north of another, corrected for latitude */
export const offset = (c: P, east: number, north: number): P => [
  c[0] + east / Math.max(0.2, Math.cos(c[1] * RAD)),
  c[1] + north,
];
/** along the great circle from a to b */
export function glide(a: P, b: P, u: number): P {
  if (u <= 0) return a;
  if (u >= 1) return b;
  return geoInterpolate(a, b)(u) as P;
}

/** the sphere's skin: an even lattice of dots */
const SKIN: P[] = (() => {
  const n = 260;
  const out: P[] = [];
  const golden = 180 * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const lat = Math.asin(1 - (2 * (i + 0.5)) / n) / RAD;
    out.push([((i * golden) % 360) - 180, lat]);
  }
  return out;
})();

/** Gradients for one chapter's spheres. Put once inside the scene's <svg>. */
export function GlobeDefs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-body`} cx="0.36" cy="0.3" r="0.78">
        <stop offset="0" stopColor="#4a6870" />
        <stop offset="0.35" stopColor={MAP} />
        <stop offset="0.78" stopColor="#141f23" />
        <stop offset="1" stopColor="#0b1316" />
      </radialGradient>
      <radialGradient id={`${id}-rim`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0.82" stopColor={TEAL} stopOpacity="0" />
        <stop offset="0.97" stopColor={TEAL} stopOpacity="0.22" />
        <stop offset="1" stopColor={TEAL} stopOpacity="0.5" />
      </radialGradient>
      <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0.6" stopColor={TEAL} stopOpacity="0.14" />
        <stop offset="1" stopColor={TEAL} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#cfeff0" stopOpacity="0.22" />
        <stop offset="1" stopColor="#7fb7c0" stopOpacity="0.05" />
      </linearGradient>
      <linearGradient id={`${id}-glasslit`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={TEAL} stopOpacity="0.55" />
        <stop offset="1" stopColor={TEAL} stopOpacity="0.12" />
      </linearGradient>
    </defs>
  );
}

/**
 * The map. `ghost` draws the faint larger teacher sphere: outline, graticule and skin only.
 */
export function Globe({
  id,
  v,
  o = 1,
  ghost = false,
  skin = 1,
}: {
  id: string;
  v: View;
  o?: number;
  ghost?: boolean;
  skin?: number;
}) {
  if (o <= 0.002 || v.r < 2) return null;
  const grat = geoPath(projector(v))(GRATICULE) ?? '';
  const dots: ReactNode[] = [];
  if (skin > 0) {
    for (let i = 0; i < SKIN.length; i++) {
      const s = onGlobe(v, SKIN[i][0], SKIN[i][1]);
      if (s.z <= 0.02) continue;
      dots.push(
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={(v.r / 240) * (0.7 + 0.9 * s.z)}
          fill="#bfe9e4"
          opacity={skin * (0.05 + 0.3 * s.z * s.z) * (ghost ? 0.6 : 1)}
        />,
      );
    }
  }
  return (
    <g opacity={o}>
      <circle cx={v.cx} cy={v.cy} r={v.r * 1.22} fill={`url(#${id}-halo)`} opacity={ghost ? 0.5 : 1} />
      {ghost ? (
        <circle cx={v.cx} cy={v.cy} r={v.r} fill="#1a2a30" opacity={0.35} />
      ) : (
        <circle cx={v.cx} cy={v.cy} r={v.r} fill={`url(#${id}-body)`} />
      )}
      <path d={grat} fill="none" stroke="#9fdcd5" strokeOpacity={ghost ? 0.14 : 0.16} strokeWidth={1} />
      {dots}
      <circle cx={v.cx} cy={v.cy} r={v.r} fill={`url(#${id}-rim)`} />
      <circle
        cx={v.cx}
        cy={v.cy}
        r={v.r}
        fill="none"
        stroke={TEAL}
        strokeOpacity={ghost ? 0.35 : 0.45}
        strokeWidth={ghost ? 1.5 : 1.6}
        strokeDasharray={ghost ? '2 7' : undefined}
      />
    </g>
  );
}

// ───────────────────────── points ─────────────────────────
/** A point on the map, with a soft halo. `half` paints the right half in a second colour (a mixed item). */
export function Dot({
  x,
  y,
  r = 10,
  color,
  o = 1,
  glow = 1,
  half,
}: {
  x: number;
  y: number;
  r?: number;
  color: string;
  o?: number;
  glow?: number;
  half?: string;
}) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      {glow > 0 && <circle cx={x} cy={y} r={r * 3.2} fill={color} opacity={0.1 * glow} />}
      {glow > 0 && <circle cx={x} cy={y} r={r * 1.9} fill={color} opacity={0.2 * glow} />}
      <circle cx={x} cy={y} r={r} fill={color} />
      {half && <path d={`M${x},${y - r} A${r},${r} 0 0 1 ${x},${y + r} Z`} fill={half} />}
      <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.36} fill="#ffffff" opacity={0.45} />
    </g>
  );
}

/** a point placed on the sphere, faded and shrunk as it turns away */
export function GlobeDot({
  v,
  at,
  r = 10,
  color,
  o = 1,
  glow = 1,
  half,
}: {
  v: View;
  at: P;
  r?: number;
  color: string;
  o?: number;
  glow?: number;
  half?: string;
}) {
  const s = onGlobe(v, at[0], at[1]);
  const k = v.r / 240;
  return <Dot x={s.x} y={s.y} r={r * k * (0.7 + 0.3 * s.z)} color={color} o={o * s.a} glow={glow} half={half} />;
}

// ───────────────────────── text ─────────────────────────
export function Label({
  x,
  y,
  children,
  size = 28,
  color = TXT,
  o = 1,
  anchor = 'middle',
  weight = 600,
  mono = false,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  italic?: boolean;
}) {
  if (o <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={mono ? MONO : FONT}
      fontSize={size}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      fill={color}
      opacity={o}
      textAnchor={anchor}
      dominantBaseline="middle"
      stroke="#071013"
      strokeOpacity={0.75}
      strokeWidth={size > 50 ? 6 : 4}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** The sentence: a ribbon of amber text. */
export function Ribbon({
  x,
  y,
  text,
  size = 34,
  o = 1,
  k = 1,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  o?: number;
  k?: number;
}) {
  if (o <= 0.002 || k <= 0.01) return null;
  const w = text.length * size * 0.52 + size * 1.2;
  const h = size * 1.6;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${k})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill="#2b2108" stroke={GOLD} strokeWidth={2} />
      <rect x={-w / 2 + 4} y={-h / 2 + 4} width={w - 8} height={h / 2 - 4} rx={h / 3} fill={GOLD} opacity={0.08} />
      <text
        x={0}
        y={1}
        fontFamily={FONT}
        fontSize={size}
        fontWeight={600}
        fill={GOLD}
        textAnchor="middle"
        dominantBaseline="middle"
      >
        {text}
      </text>
    </g>
  );
}

// ───────────────────────── cards ─────────────────────────
export type Pic = 'rabbit' | 'hare' | 'lawn' | 'cartoon' | 'chart' | 'receipt' | 'streets' | 'frame1' | 'frame2' | 'frame3';

/** what's inside a 100×100 card, centred on 0,0 */
function Picture({ pic }: { pic: Pic }) {
  const sky = <rect x={-50} y={-50} width={100} height={100} fill="#183338" />;
  const grass = (
    <>
      <path d="M-50,22 Q-20,8 10,18 T50,14 V50 H-50 Z" fill="#2f6b4a" />
      <path d="M-50,34 Q-10,24 20,32 T50,30 V50 H-50 Z" fill="#3f8a5c" />
    </>
  );
  const bunny = (dx: number, fur: string, ears = 1) => (
    <g transform={`translate(${dx},0)`} fill={fur}>
      <ellipse cx={0} cy={14} rx={17} ry={12} />
      <circle cx={13} cy={0} r={9} />
      <ellipse cx={10} cy={-16 * ears} rx={3.4} ry={11 * ears} transform={`rotate(-12 10 ${-16 * ears})`} />
      <ellipse cx={17} cy={-15 * ears} rx={3.4} ry={11 * ears} transform={`rotate(10 17 ${-15 * ears})`} />
      <circle cx={-16} cy={11} r={4.5} fill="#ffffff" opacity={0.9} />
    </g>
  );
  switch (pic) {
    case 'rabbit':
      return (
        <>
          {sky}
          {grass}
          {bunny(-6, '#e9e2d4')}
        </>
      );
    case 'frame1':
    case 'frame2':
    case 'frame3': {
      const dx = pic === 'frame1' ? -22 : pic === 'frame2' ? -4 : 14;
      const hop = pic === 'frame2' ? -10 : 0;
      return (
        <>
          {sky}
          {grass}
          <g transform={`translate(0,${hop})`}>{bunny(dx, '#e9e2d4')}</g>
        </>
      );
    }
    case 'hare':
      return (
        <>
          {sky}
          {grass}
          {bunny(-6, '#b08a5e', 1.35)}
        </>
      );
    case 'lawn':
      return (
        <>
          <rect x={-50} y={-50} width={100} height={100} fill="#3f8a5c" />
          {[-40, -24, -8, 8, 24, 40].map((x) => (
            <rect key={x} x={x - 8} y={-50} width={8} height={100} fill="#4f9d6a" />
          ))}
        </>
      );
    case 'cartoon':
      return (
        <>
          <rect x={-50} y={-50} width={100} height={100} fill="#f7d9e6" />
          <ellipse cx={-13} cy={-24} rx={8} ry={22} fill="#ffffff" stroke="#3a2b33" strokeWidth={3} />
          <ellipse cx={13} cy={-24} rx={8} ry={22} fill="#ffffff" stroke="#3a2b33" strokeWidth={3} />
          <circle cx={0} cy={14} r={26} fill="#ffffff" stroke="#3a2b33" strokeWidth={3} />
          <circle cx={-9} cy={9} r={4.5} fill="#3a2b33" />
          <circle cx={9} cy={9} r={4.5} fill="#3a2b33" />
          <circle cx={0} cy={20} r={3.5} fill="#e07a9a" />
        </>
      );
    case 'chart':
      return (
        <>
          <rect x={-50} y={-50} width={100} height={100} fill="#eef1f4" />
          {[18, 38, 26, 58].map((h, i) => (
            <rect key={i} x={-34 + i * 18} y={34 - h} width={12} height={h} fill="#5b7bd5" />
          ))}
          <path d="M-40,34 H40" stroke="#334" strokeWidth={2} />
        </>
      );
    case 'receipt':
      return (
        <>
          <rect x={-50} y={-50} width={100} height={100} fill="#2a3236" />
          <path d="M-26,-42 H26 V36 l-6.5,6 l-6.5,-6 l-6.5,6 l-6.5,-6 l-6.5,6 l-6.5,-6 l-6.5,6 l-6.5,-6 Z" fill="#f4f1e8" />
          {[-30, -18, -6, 6, 18].map((y) => (
            <rect key={y} x={-18} y={y} width={y === 18 ? 36 : 26} height={4} fill="#9aa0a6" />
          ))}
        </>
      );
    case 'streets':
      return (
        <>
          <rect x={-50} y={-50} width={100} height={100} fill="#e9e4d6" />
          <path d="M-50,-14 H50 M-50,22 H50 M-18,-50 V50 M20,-50 V50" stroke="#ffffff" strokeWidth={8} />
          <path d="M-50,40 L50,-40" stroke="#f2b84b" strokeWidth={7} />
          <circle cx={-34} cy={-34} r={9} fill="#9cd39f" />
        </>
      );
  }
}

/** A photo: a square card with a teal (or grey, when it is a wrong answer) border. 100 units across. */
export function PhotoCard({
  id,
  x,
  y,
  s = 1,
  pic = 'rabbit',
  grey = 0,
  o = 1,
  rot = 0,
  flip = 1,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  pic?: Pic;
  grey?: number;
  o?: number;
  rot?: number;
  flip?: number;
}) {
  if (o <= 0.002 || s <= 0.005) return null;
  const border = mix(TEAL, GREY, grey);
  return (
    <g opacity={o} transform={`translate(${x},${y}) rotate(${rot}) scale(${s * flip},${s})`}>
      <rect x={-56} y={-56} width={112} height={112} rx={10} fill="#0c1619" stroke={border} strokeWidth={4} />
      <clipPath id={`${id}-clip`}>
        <rect x={-48} y={-48} width={96} height={96} rx={5} />
      </clipPath>
      <g clipPath={`url(#${id}-clip)`}>
        <Picture pic={pic} />
        {grey > 0 && <rect x={-50} y={-50} width={100} height={100} fill="#4b5459" opacity={0.62 * grey} />}
      </g>
    </g>
  );
}

/** A video: three frames in a pink strip with sprocket holes. 340 × 130 units. */
export function VideoStrip({
  id,
  x,
  y,
  s = 1,
  o = 1,
  grey = 0,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  o?: number;
  grey?: number;
}) {
  if (o <= 0.002 || s <= 0.005) return null;
  const border = mix(PINK, GREY, grey);
  const frames: Pic[] = ['frame1', 'frame2', 'frame3'];
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-170} y={-65} width={340} height={130} rx={10} fill="#1c0f15" stroke={border} strokeWidth={4} />
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i}>
          <rect x={-160 + i * 27.5} y={-60} width={12} height={7} rx={2} fill={border} opacity={0.7} />
          <rect x={-160 + i * 27.5} y={53} width={12} height={7} rx={2} fill={border} opacity={0.7} />
        </g>
      ))}
      {frames.map((f, i) => (
        <g key={f} transform={`translate(${(i - 1) * 108},0) scale(0.92)`}>
          <clipPath id={`${id}-f${i}`}>
            <rect x={-50} y={-50} width={100} height={100} rx={4} />
          </clipPath>
          <g clipPath={`url(#${id}-f${i})`}>
            <Picture pic={f} />
            {grey > 0 && <rect x={-50} y={-50} width={100} height={100} fill="#4b5459" opacity={0.62 * grey} />}
          </g>
        </g>
      ))}
    </g>
  );
}

/** lines of amber text drawn as bars, inside a box w × h centred on 0,0 */
export function TextLines({ w, h, rows, o = 1, seed = 3 }: { w: number; h: number; rows: number; o?: number; seed?: number }) {
  const rand = mulberry32(seed);
  const gap = h / rows;
  return (
    <g opacity={o}>
      {Array.from({ length: rows }, (_, i) => {
        const len = i === rows - 1 ? 0.55 : 0.82 + rand() * 0.18;
        return (
          <rect
            key={i}
            x={-w / 2}
            y={-h / 2 + i * gap + gap * 0.3}
            width={w * len}
            height={gap * 0.42}
            rx={gap * 0.2}
            fill={GOLD}
            opacity={0.85}
          />
        );
      })}
    </g>
  );
}

/**
 * An article: a column of amber text with a teal photo beside it. 300 × 210 units.
 * `tear` pulls the words half and the picture half apart along a jagged crack.
 */
export function ArticleCard({
  id,
  x,
  y,
  s = 1,
  o = 1,
  tear = 0,
  grey = 0,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  o?: number;
  tear?: number;
  grey?: number;
}) {
  if (o <= 0.002 || s <= 0.005) return null;
  const crack = 'M12,-105 L0,-70 L18,-40 L2,-8 L20,22 L4,56 L16,105';
  const leftClip = `${crack} L-200,105 L-200,-105 Z`;
  const rightClip = `${crack} L200,105 L200,-105 Z`;
  const body = (
    <>
      <rect x={-150} y={-105} width={300} height={210} rx={12} fill="#1b1608" stroke={mix(GOLD, GREY, grey)} strokeWidth={4} />
      <g transform="translate(-62,0)">
        <TextLines w={120} h={170} rows={8} />
      </g>
      <g transform="translate(78,0)">
        <PhotoCard id={`${id}-ph`} x={0} y={0} s={1.05} grey={grey} />
      </g>
      {grey > 0 && <rect x={-150} y={-105} width={300} height={210} rx={12} fill="#3d4448" opacity={0.5 * grey} />}
    </>
  );
  const d = tear * 120;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${s})`}>
      <clipPath id={`${id}-l`}>
        <path d={leftClip} />
      </clipPath>
      <clipPath id={`${id}-r`}>
        <path d={rightClip} />
      </clipPath>
      <g transform={`translate(${-d},${tear * 10}) rotate(${-tear * 7})`} clipPath={`url(#${id}-l)`}>
        {body}
      </g>
      <g transform={`translate(${d},${tear * -6}) rotate(${tear * 6})`} clipPath={`url(#${id}-r)`}>
        {body}
      </g>
      {tear > 0.01 && tear < 0.4 && (
        <path d={crack} fill="none" stroke="#fff3c4" strokeWidth={3} opacity={bump(tear / 0.4)} />
      )}
    </g>
  );
}

// ───────────────────────── the language model ─────────────────────────
/**
 * The language model: a stack of glass layers, read left to right. `lit` 0..1 lights them teal;
 * `sweep` (0..n) runs a bright band through the layers; `last` lights the final layer.
 */
export function Model({
  id,
  x,
  y,
  h = 360,
  n = 7,
  gap = 26,
  o = 1,
  lit = 0,
  sweep = -1,
  last = 0,
}: {
  id: string;
  x: number;
  y: number;
  h?: number;
  n?: number;
  gap?: number;
  o?: number;
  lit?: number;
  sweep?: number;
  last?: number;
}) {
  if (o <= 0.002) return null;
  const w = 46;
  const skew = 34;
  const x0 = x - ((n - 1) * gap) / 2;
  return (
    <g opacity={o}>
      <ellipse cx={x} cy={y + h / 2 + 10} rx={(n * gap) / 1.4 + 40} ry={16} fill={TEAL} opacity={0.06 + 0.1 * lit} />
      {Array.from({ length: n }, (_, i) => {
        const px = x0 + i * gap;
        const band = sweep >= 0 ? clamp(1 - Math.abs(sweep - i) / 1.2) : 0;
        const isLast = i === n - 1 ? last : 0;
        const glow = Math.max(lit * 0.7, band, isLast);
        const d = `M${px - w / 2},${y - h / 2 + skew / 2} L${px + w / 2},${y - h / 2 - skew / 2} L${px + w / 2},${
          y + h / 2 - skew / 2
        } L${px - w / 2},${y + h / 2 + skew / 2} Z`;
        return (
          <g key={i}>
            <path d={d} fill={`url(#${id}-glass)`} stroke="#bfe3e6" strokeOpacity={0.35} strokeWidth={1.2} />
            {glow > 0.01 && (
              <path d={d} fill={`url(#${id}-glasslit)`} stroke={TEAL} strokeOpacity={0.9 * glow} strokeWidth={2} opacity={glow} />
            )}
            <path
              d={`M${px - w / 2},${y - h / 2 + skew / 2} L${px + w / 2},${y - h / 2 - skew / 2}`}
              stroke="#ffffff"
              strokeOpacity={0.35 + 0.4 * glow}
              strokeWidth={2}
            />
          </g>
        );
      })}
    </g>
  );
}

// ───────────────────────── tiles that go into the model ─────────────────────────
export type TileKind = 'word' | 'pic' | 'frame';
export const TILE_COLOR: Record<TileKind, string> = { word: GOLD, pic: TEAL, frame: PINK };
/** One input piece: a word tile shows its word, a picture tile a piece of the photo, a frame tile a film frame. */
export function Tile({
  id,
  x,
  y,
  kind,
  word = '',
  s = 56,
  o = 1,
  piece = 0,
}: {
  id: string;
  x: number;
  y: number;
  kind: TileKind;
  word?: string;
  s?: number;
  o?: number;
  piece?: number;
}) {
  if (o <= 0.002) return null;
  const c = TILE_COLOR[kind];
  const w = kind === 'word' ? Math.max(s, word.length * s * 0.32 + s * 0.5) : s;
  return (
    <g opacity={o} transform={`translate(${x},${y})`}>
      <rect x={-w / 2} y={-s / 2} width={w} height={s} rx={8} fill="#0d1517" stroke={c} strokeWidth={3} />
      {kind === 'word' && (
        <text x={0} y={1} fontFamily={FONT} fontSize={s * 0.42} fontWeight={600} fill={GOLD} textAnchor="middle" dominantBaseline="middle">
          {word}
        </text>
      )}
      {kind !== 'word' && (
        <g>
          <clipPath id={`${id}-t`}>
            <rect x={-s / 2 + 5} y={-s / 2 + 5} width={s - 10} height={s - 10} rx={4} />
          </clipPath>
          <g clipPath={`url(#${id}-t)`}>
            <g transform={`scale(${(s - 10) / 100}) translate(${kind === 'pic' ? 40 - piece * 30 : 0},0)`}>
              <Picture pic={kind === 'pic' ? 'rabbit' : 'frame2'} />
            </g>
          </g>
          {kind === 'frame' && (
            <>
              <rect x={-s / 2 + 3} y={-s / 2 + 1} width={s - 6} height={4} fill={PINK} opacity={0.8} />
              <rect x={-s / 2 + 3} y={s / 2 - 5} width={s - 6} height={4} fill={PINK} opacity={0.8} />
            </>
          )}
        </g>
      )}
    </g>
  );
}

/** a column of numbers that flickers: the list of numbers an item becomes */
export function NumberColumn({
  x,
  y,
  rows = 6,
  tick,
  o = 1,
  color = TXT,
  size = 22,
  seed = 1,
}: {
  x: number;
  y: number;
  rows?: number;
  tick: number;
  o?: number;
  color?: string;
  size?: number;
  seed?: number;
}) {
  if (o <= 0.002) return null;
  // `tick` < 0 holds the same values in every frame
  const rand = mulberry32(seed * 977 + (tick < 0 ? 0 : Math.floor(tick)) * 31);
  return (
    <g opacity={o}>
      {Array.from({ length: rows }, (_, i) => {
        const v = rand() * 2 - 1;
        const txt = (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2);
        return (
          <Label key={i} x={x} y={y + (i - (rows - 1) / 2) * size * 1.15} size={size} mono color={color} weight={500}>
            {txt}
          </Label>
        );
      })}
    </g>
  );
}

// ───────────────────────── icons ─────────────────────────
export function Speaker({ x, y, s = 1, o = 1, cross = 0 }: { x: number; y: number; s?: number; o?: number; cross?: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-34,-14 H-16 L6,-36 V36 L-16,14 H-34 Z" fill="#d9e4e6" />
      <path d="M18,-18 Q30,0 18,18 M28,-30 Q48,0 28,30" fill="none" stroke="#d9e4e6" strokeWidth={6} strokeLinecap="round" />
      {cross > 0 && (
        <path
          d="M-46,-46 L46,46"
          stroke={TROUBLE}
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray={130}
          strokeDashoffset={130 * (1 - cross)}
        />
      )}
    </g>
  );
}

export function Padlock({ x, y, s = 1, o = 1, color = OTHER }: { x: number; y: number; s?: number; o?: number; color?: string }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-11,-4 V-14 A11,11 0 0 1 11,-14 V-4" fill="none" stroke={color} strokeWidth={4.5} />
      <rect x={-17} y={-5} width={34} height={26} rx={5} fill={color} />
      <circle cx={0} cy={6} r={3.6} fill="#0c1316" />
    </g>
  );
}

export function DocPage({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-40,-52 H18 L40,-30 V52 H-40 Z" fill="#e8ecef" />
      <path d="M18,-52 V-30 H40" fill="#bfc8ce" />
      {[-26, -12, 2].map((yy) => (
        <rect key={yy} x={-28} y={yy} width={yy === 2 ? 34 : 54} height={6} rx={2} fill="#7d8b94" />
      ))}
      <rect x={-28} y={16} width={30} height={24} fill="#7fa7c9" />
      <rect x={8} y={16} width={20} height={6} fill="#7d8b94" />
      <rect x={8} y={28} width={20} height={6} fill="#7d8b94" />
    </g>
  );
}

// ───────────────────────── the dense map of pairs ─────────────────────────
export interface CloudDot {
  at: P;
  color: string;
  /** 0..1: the order it fills in; the first tenth survive the curation */
  rank: number;
}
/** Pairs in neighbourhoods: each neighbourhood holds one or two kinds of things. Made up, a sketch of the idea. */
export const CLOUD: CloudDot[] = (() => {
  const rand = mulberry32(2608);
  const hoods: { c: P; kinds: string[] }[] = [];
  const n = 14;
  const golden = 180 * (3 - Math.sqrt(5));
  const sets = [
    [GOLD, TEAL],
    [GOLD, PINK],
    [TEAL, PINK],
    [GOLD, TEAL],
    [PINK, GOLD],
  ];
  for (let i = 0; i < n; i++) {
    const lat = (Math.asin(1 - (2 * (i + 0.5)) / n) / RAD) * 0.9;
    hoods.push({ c: [((i * golden) % 360) - 180, lat], kinds: sets[i % sets.length] });
  }
  const out: CloudDot[] = [];
  for (let k = 0; k < 420; k++) {
    const h = hoods[Math.floor(rand() * hoods.length)];
    const a = rand() * 2 * Math.PI;
    const d = Math.sqrt(rand()) * 17;
    const p = offset(h.c, d * Math.cos(a), d * Math.sin(a));
    const b = rand() * 2 * Math.PI;
    const q = offset(p, 2.6 * Math.cos(b), 2.6 * Math.sin(b));
    const rank = rand();
    out.push({ at: p, color: h.kinds[0], rank });
    out.push({ at: q, color: h.kinds[1], rank });
  }
  return out;
})();

/** the cloud, drawn: `fill` 0..1 how much of it is there; `keep` hides everything ranked above it */
export function Cloud({ v, fill = 1, keep = 1, o = 1 }: { v: View; fill?: number; keep?: number; o?: number }) {
  if (o <= 0.002 || fill <= 0) return null;
  const k = v.r / 240;
  const out: ReactNode[] = [];
  for (let i = 0; i < CLOUD.length; i++) {
    const c = CLOUD[i];
    const show = clamp((fill - c.rank) / 0.08) * clamp((keep - c.rank) / 0.03 + 1);
    if (show <= 0.01) continue;
    const s = onGlobe(v, c.at[0], c.at[1]);
    if (s.a <= 0.01) continue;
    out.push(
      <circle key={i} cx={s.x} cy={s.y} r={k * 3.6 * (0.6 + 0.4 * s.z)} fill={c.color} opacity={o * show * s.a * (0.45 + 0.5 * s.z)} />,
    );
  }
  return <g>{out}</g>;
}

// ───────────────────────── the three training choices the authors tested ─────────────────────────
export const CHOICES = ['one task per batch', 'task instruction', 'duplicate filter'];
export const CARD_W = 236;
export const CARD_H = 50;
/**
 * One training choice, written on a small card. `glow` lights it; `out` 0..1 is how far it has been pulled out of
 * its tray (it slides by `dx`, turns dashed and dims, unless it is glowing).
 */
export function RecipeCard({
  x,
  y,
  text,
  o = 1,
  glow = 0,
  out = 0,
  dx = 40,
}: {
  x: number;
  y: number;
  text: string;
  o?: number;
  glow?: number;
  out?: number;
  dx?: number;
}) {
  if (o <= 0.002) return null;
  const px = x + dx * out;
  const dim = 1 - 0.55 * out * (1 - glow); // a card that is being talked about stays bright, even pulled out
  return (
    <g opacity={o}>
      {glow > 0.01 && (
        <rect
          x={px - CARD_W / 2 - 8}
          y={y - CARD_H / 2 - 8}
          width={CARD_W + 16}
          height={CARD_H + 16}
          rx={16}
          fill="#ffffff"
          opacity={0.1 * glow}
        />
      )}
      <rect
        x={px - CARD_W / 2}
        y={y - CARD_H / 2}
        width={CARD_W}
        height={CARD_H}
        rx={10}
        fill="#101c20"
        fillOpacity={dim}
        stroke={mix('#8fa5ad', '#ffffff', glow)}
        strokeWidth={2 + glow}
        strokeDasharray={out > 0.5 ? '7 6' : undefined}
        opacity={dim}
      />
      <text
        x={px}
        y={y + 1}
        fontFamily={FONT}
        fontSize={23}
        fontWeight={600}
        fill={TXT}
        opacity={dim}
        textAnchor="middle"
        dominantBaseline="middle"
      >
        {text}
      </text>
    </g>
  );
}

/** a small "an example" note that explains that something is made up */
export function Example({ x, y, o = 1, text = 'an example', anchor = 'middle' }: { x: number; y: number; o?: number; text?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <Label x={x} y={y} size={21} color={MUTE} o={o} weight={500} italic anchor={anchor}>
      {text}
    </Label>
  );
}

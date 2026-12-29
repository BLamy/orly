// Koa.js — the recurring cast: the onion (a half-onion dome standing on a floor), the request dot, the ctx chip,
// the status stamp, the error spark, the logger's clock, and small helpers to place them.
//
// The onion is drawn cut in half and standing on its cut: each middleware is a half-ring band. A request dives in
// along the left (the "in" halves, before `await next()`), turns at the floor in the hollow centre, and climbs back
// out along the right (the "out" halves, after it).
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const { font } = colors;
export const TEXT = colors.TEXT;
export const MUTED = colors.MUTED;
export const BG = colors.BG;

export const K = {
  cream: '#f2e6c9',
  creamDark: '#a89a7a',
  amber: '#d98c1f',
  amberLight: '#f3b65a',
  amberDark: '#7a4a0c',
  teal: '#198a8a',
  tealRim: '#5fd0d0',
  tealLight: '#8ee6e6',
  red: '#c0392b',
  green: '#2e9e5b',
  greenLight: '#5fd08e',
  violet: '#8e5bd6',
  violetLight: '#b993f0',
  spark: '#e0483d',
  sparkLight: '#ff8a7a',
  paper: '#f4f1ea',
  ink: '#1b1a17',
  grey: '#8f98a3',
  greyDark: '#4b535d',
  warn: '#f2c14e',
} as const;

// ------------------------------------------------------------------ numbers

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const seg = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
/** a pulse that rises over `up` after `a`, holds, and falls over `down` before `b` */
export const env = (t: number, a: number, b: number, up = 0.4, down = 0.4): number =>
  Math.min(seg(t, a, a + up), 1 - seg(t, b - down, b));
export const smooth = (u: number): number => u * u * (3 - 2 * u);

const RAD = Math.PI / 180;
/** a point at `deg` (maths angle: 0 = right, 90 = up) and radius r around (cx, cy) */
export function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  return [cx + r * Math.cos(deg * RAD), cy - r * Math.sin(deg * RAD)];
}

/** An arc from angle a0 to a1 (a0 > a1, so it runs left to right over the top). */
export function arcD(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = Math.abs(a0 - a1) > 180 ? 1 : 0;
  return `M${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${large} 1 ${x1.toFixed(1)},${y1.toFixed(1)}`;
}

/** A band between radii r0 and r1 from angle a0 to a1 (a0 > a1). r0 = 0 gives a wedge. */
export function bandD(cx: number, cy: number, r0: number, r1: number, a0 = 180, a1 = 0): string {
  const [ox0, oy0] = polar(cx, cy, r1, a0);
  const [ox1, oy1] = polar(cx, cy, r1, a1);
  const large = Math.abs(a0 - a1) > 180 ? 1 : 0;
  if (r0 <= 0.5) {
    return `M${cx},${cy} L${ox0.toFixed(1)},${oy0.toFixed(1)} A${r1},${r1} 0 ${large} 1 ${ox1.toFixed(1)},${oy1.toFixed(1)} Z`;
  }
  const [ix1, iy1] = polar(cx, cy, r0, a1);
  const [ix0, iy0] = polar(cx, cy, r0, a0);
  return (
    `M${ox0.toFixed(1)},${oy0.toFixed(1)} A${r1},${r1} 0 ${large} 1 ${ox1.toFixed(1)},${oy1.toFixed(1)} ` +
    `L${ix1.toFixed(1)},${iy1.toFixed(1)} A${r0},${r0} 0 ${large} 0 ${ix0.toFixed(1)},${iy0.toFixed(1)} Z`
  );
}

/** The V-shaped trip: q from 0 to 1 dives along angle aIn from radius r0 to the floor centre, 1 to 2 climbs out
 *  along aOut. */
export interface Trip {
  cx: number;
  cy: number;
  aIn: number;
  aOut: number;
  r0: number;
}
export function tripXY(o: Trip, q: number): [number, number] {
  if (q <= 1) return polar(o.cx, o.cy, o.r0 * (1 - q), o.aIn);
  return polar(o.cx, o.cy, o.r0 * (q - 1), o.aOut);
}
/** the q at which the dot is at radius r, going in or coming out */
export const qIn = (o: Trip, r: number): number => 1 - r / o.r0;
export const qOut = (o: Trip, r: number): number => 1 + r / o.r0;
/** the trip drawn as a path, from q = a to q = b */
export function tripD(o: Trip, a: number, b: number): string {
  if (b <= a) return '';
  const pts: [number, number][] = [tripXY(o, a)];
  if (a < 1 && b > 1) pts.push([o.cx, o.cy]);
  pts.push(tripXY(o, b));
  return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

// ------------------------------------------------------------------ text

export function Txt({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  anchor = 'middle',
  weight = 600,
  mono = false,
  opacity = 1,
  halo = false,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  opacity?: number;
  halo?: boolean;
  italic?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? font.mono : font.ui}
      fontStyle={italic ? 'italic' : undefined}
      opacity={opacity}
      style={halo ? { paintOrder: 'stroke', stroke: BG, strokeWidth: 7, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** Words written along a band of the onion, centred on angle `at`. */
export function ArcLabel({
  id,
  cx,
  cy,
  r,
  at,
  span = 50,
  text,
  size = 28,
  color = K.ink,
  opacity = 1,
  weight = 800,
}: {
  id: string;
  cx: number;
  cy: number;
  r: number;
  at: number;
  span?: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  weight?: number;
}) {
  if (opacity <= 0.001) return null;
  const base = r - size * 0.34;
  return (
    <g opacity={opacity}>
      <defs>
        <path id={id} d={arcD(cx, cy, base, at + span / 2, at - span / 2)} />
      </defs>
      <text fontSize={size} fontWeight={weight} fill={color} fontFamily={font.ui} letterSpacing={1}>
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </g>
  );
}

// ------------------------------------------------------------------ the onion

export interface BandLook {
  base: string;
  light: string;
  dark: string;
}
export const AMBER_LOOK: BandLook = { base: K.amber, light: K.amberLight, dark: K.amberDark };
export const CREAM_LOOK: BandLook = { base: '#e6d8b5', light: '#fbf3df', dark: '#8f8366' };
export const TEAL_LOOK: BandLook = { base: '#2a9d9d', light: '#7fdcdc', dark: '#0d4a4a' };
export const VIOLET_LOOK: BandLook = { base: '#8e6fd0', light: '#c3aef2', dark: '#44307a' };
export const SLATE_LOOK: BandLook = { base: '#5d7486', light: '#9bb3c4', dark: '#2a3a47' };

/** One middleware: a half-ring band with shading, fibres and a rim of light. */
export function Band({
  id,
  cx,
  cy,
  r0,
  r1,
  a0 = 180,
  a1 = 0,
  look,
  opacity = 1,
  glow = 0,
  glowColor,
  dx = 0,
  dy = 0,
  dim = 0,
  ghost = 0,
}: {
  id: string;
  cx: number;
  cy: number;
  r0: number;
  r1: number;
  a0?: number;
  a1?: number;
  look: BandLook;
  opacity?: number;
  /** 0..1, a soft light around it */
  glow?: number;
  glowColor?: string;
  dx?: number;
  dy?: number;
  /** 0..1 darkens it (paused, waiting) */
  dim?: number;
  /** 0..1 turns it into a dashed outline */
  ghost?: number;
}) {
  if (opacity <= 0.001) return null;
  const mid = (r0 + r1) / 2;
  const fibres = [0.22, 0.45, 0.68, 0.86].map((u) => r0 + (r1 - r0) * u);
  const inner = Math.max(0, r0 / r1);
  return (
    <g transform={dx || dy ? `translate(${dx},${dy})` : undefined} opacity={opacity}>
      <defs>
        <radialGradient id={id} cx={cx} cy={cy} r={r1} gradientUnits="userSpaceOnUse">
          <stop offset={inner} stopColor={look.dark} />
          <stop offset={inner + (1 - inner) * 0.55} stopColor={look.base} />
          <stop offset={0.985} stopColor={look.light} />
          <stop offset={1} stopColor={look.light} />
        </radialGradient>
      </defs>
      {glow > 0.01 && (
        <>
          <path d={bandD(cx, cy, Math.max(0, r0 - 18), r1 + 18, a0, a1)} fill={glowColor ?? look.light} opacity={glow * 0.12} />
          <path d={bandD(cx, cy, Math.max(0, r0 - 8), r1 + 8, a0, a1)} fill={glowColor ?? look.light} opacity={glow * 0.22} />
        </>
      )}
      <g opacity={1 - ghost}>
        <path d={bandD(cx, cy, r0, r1, a0, a1)} fill={`url(#${id})`} />
        {fibres.map((r, i) => (
          <path key={i} d={arcD(cx, cy, r, a0, a1)} fill="none" stroke={look.light} strokeOpacity={0.22} strokeWidth={1.3} />
        ))}
        <path d={arcD(cx, cy, mid, a0, a1)} fill="none" stroke={look.dark} strokeOpacity={0.25} strokeWidth={1} />
        {dim > 0.01 && <path d={bandD(cx, cy, r0, r1, a0, a1)} fill="#0b141b" opacity={dim * 0.62} />}
        <path d={arcD(cx, cy, r1, a0, a1)} fill="none" stroke={K.cream} strokeWidth={3} strokeOpacity={0.9 - dim * 0.4} />
        {r0 > 0.5 && <path d={arcD(cx, cy, r0, a0, a1)} fill="none" stroke="#06090c" strokeOpacity={0.45} strokeWidth={2} />}
      </g>
      {ghost > 0.01 && (
        <path
          d={bandD(cx, cy, r0, r1, a0, a1)}
          fill={look.base}
          fillOpacity={0.1 * ghost}
          stroke={look.light}
          strokeWidth={2.5}
          strokeDasharray="9 8"
          opacity={ghost}
        />
      )}
    </g>
  );
}

/** The hollow centre where the request turns; `lit` makes it glow green (a resolved promise). */
export function Hollow({ id, cx, cy, r, lit = 0, opacity = 1 }: { id: string; cx: number; cy: number; r: number; lit?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={id} cx={cx} cy={cy} r={r} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor={K.greenLight} stopOpacity={0.95} />
          <stop offset={0.7} stopColor={K.green} stopOpacity={0.55} />
          <stop offset={1} stopColor={K.green} stopOpacity={0.15} />
        </radialGradient>
      </defs>
      <path d={bandD(cx, cy, 0, r)} fill="#070c10" opacity={0.75} />
      {lit > 0.01 && (
        <>
          <path d={bandD(cx, cy, 0, r + 26)} fill={K.green} opacity={lit * 0.12} />
          <path d={bandD(cx, cy, 0, r)} fill={`url(#${id})`} opacity={lit} />
        </>
      )}
    </g>
  );
}

/** The floor the onion stands on. */
export function Floor({ cx, cy, half, opacity = 1 }: { cx: number; cy: number; half: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <ellipse cx={cx} cy={cy + 6} rx={half * 0.9} ry={12} fill="#000" opacity={0.35} />
      <line x1={cx - half} y1={cy} x2={cx + half} y2={cy} stroke={K.cream} strokeOpacity={0.35} strokeWidth={2} />
      <line x1={cx - half * 0.7} y1={cy} x2={cx + half * 0.7} y2={cy} stroke={K.cream} strokeOpacity={0.4} strokeWidth={2} />
    </g>
  );
}

/** A soft pool of light behind the hero. */
export function Backlight({ id, cx, cy, r, color, opacity = 1 }: { id: string; cx: number; cy: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={id} cx={cx} cy={cy} r={r} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor={color} stopOpacity={0.22} />
          <stop offset={0.55} stopColor={color} stopOpacity={0.07} />
          <stop offset={1} stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
    </g>
  );
}

// ------------------------------------------------------------------ the request and its chip

/** The request: a glowing teal dot. */
export function Dot({
  x,
  y,
  r = 15,
  color = K.teal,
  rim = K.tealRim,
  opacity = 1,
}: {
  x: number;
  y: number;
  r?: number;
  color?: string;
  rim?: string;
  opacity?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 3} fill={rim} opacity={0.09} />
      <circle cx={x} cy={y} r={r * 1.9} fill={rim} opacity={0.2} />
      <circle cx={x} cy={y} r={r} fill={color} stroke={rim} strokeWidth={3} />
      <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.36} fill="#ffffff" opacity={0.55} />
    </g>
  );
}

/** The error: a jagged red spark. */
export function Spark({ x, y, r = 18, spin = 0, opacity = 1 }: { x: number; y: number; r?: number; spin?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const pts: string[] = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + spin;
    const rr = i % 2 ? r * 0.58 : r * (i % 4 === 0 ? 1.12 : 0.95);
    pts.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`);
  }
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 2.8} fill={K.spark} opacity={0.1} />
      <circle cx={x} cy={y} r={r * 1.7} fill={K.spark} opacity={0.22} />
      <polygon points={pts.join(' ')} fill={K.spark} stroke={K.sparkLight} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={x} cy={y} r={r * 0.3} fill="#ffe0da" opacity={0.85} />
    </g>
  );
}

/** The ctx chip that rides on the dot: a rounded teal card with a word on it. */
export function Chip({
  x,
  y,
  w = 120,
  h = 58,
  label = 'ctx',
  size = 30,
  opacity = 1,
  fill = K.teal,
  rim = K.tealRim,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  label?: string;
  size?: number;
  opacity?: number;
  fill?: string;
  rim?: string;
  children?: ReactNode;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2 + 4} y={y - h / 2 + 7} width={w} height={h} rx={14} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={14} fill={fill} stroke={rim} strokeWidth={3} />
      <rect x={x - w / 2 + 6} y={y - h / 2 + 5} width={w - 12} height={h * 0.32} rx={9} fill="#ffffff" opacity={0.1} />
      {label && (
        <text x={x} y={y + size * 0.35} fontSize={size} fontWeight={800} fill="#f3fffe" textAnchor="middle" fontFamily={font.mono}>
          {label}
        </text>
      )}
      {children}
    </g>
  );
}

export interface Status {
  code: string;
  color: string;
}
export const S404: Status = { code: '404', color: K.red };
export const S200: Status = { code: '200', color: K.green };
export const S418: Status = { code: '418', color: K.violet };
export const S500: Status = { code: '500', color: '#7b8590' };

/** The status stamp. `flip` 0..1 turns it like a card from `a` to `b`. */
export function Stamp({
  x,
  y,
  a,
  b,
  flip = 0,
  w = 130,
  h = 76,
  scale = 1,
  rot = 0,
  opacity = 1,
}: {
  x: number;
  y: number;
  a: Status;
  b?: Status;
  flip?: number;
  w?: number;
  h?: number;
  scale?: number;
  rot?: number;
  opacity?: number;
}) {
  if (opacity <= 0.001 || scale <= 0.001) return null;
  const f = clamp01(flip);
  const sx = Math.max(0.02, Math.abs(Math.cos(Math.PI * f)));
  const s = f < 0.5 || !b ? a : b;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale * sx},${scale})`} opacity={opacity}>
      <rect x={-w / 2 + 3} y={-h / 2 + 6} width={w} height={h} rx={16} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill={s.color} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={3} />
      <rect x={-w / 2 + 7} y={-h / 2 + 7} width={w - 14} height={h - 14} rx={11} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="6 5" />
      <text y={h * 0.23} fontSize={h * 0.62} fontWeight={900} fill="#ffffff" textAnchor="middle" fontFamily={font.ui} letterSpacing={1}>
        {s.code}
      </text>
    </g>
  );
}

/** The logger's clock. Angles are clock angles in degrees (0 = twelve, clockwise). The wedge from `start` to `hand`
 *  is the time it has measured. */
export function Clock({
  x,
  y,
  r = 42,
  start,
  hand,
  lit = 1,
  opacity = 1,
  color = K.amber,
}: {
  x: number;
  y: number;
  r?: number;
  start: number | null;
  hand: number;
  lit?: number;
  opacity?: number;
  color?: string;
}) {
  if (opacity <= 0.001) return null;
  const p = (deg: number, rr: number): [number, number] => [x + rr * Math.sin(deg * RAD), y - rr * Math.cos(deg * RAD)];
  let wedge = '';
  if (start !== null && hand > start + 0.5) {
    const [sx, sy] = p(start, r - 6);
    const [hx, hy] = p(hand, r - 6);
    const large = hand - start > 180 ? 1 : 0;
    wedge = `M${x},${y} L${sx.toFixed(1)},${sy.toFixed(1)} A${r - 6},${r - 6} 0 ${large} 1 ${hx.toFixed(1)},${hy.toFixed(1)} Z`;
  }
  const [hx, hy] = p(hand, r - 9);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r + 10} fill={color} opacity={0.14 * lit} />
      <circle cx={x} cy={y} r={r} fill="#0e1820" stroke={K.cream} strokeWidth={4} />
      {Array.from({ length: 12 }, (_, i) => {
        const [ax, ay] = p(i * 30, r - 4);
        const [bx, by] = p(i * 30, r - (i % 3 === 0 ? 13 : 9));
        return <line key={i} x1={ax} y1={ay} x2={bx} y2={by} stroke={K.cream} strokeOpacity={0.7} strokeWidth={i % 3 === 0 ? 3 : 2} />;
      })}
      {wedge && <path d={wedge} fill={color} opacity={0.7} />}
      {start !== null &&
        (() => {
          const [ax, ay] = p(start, r + 2);
          const [bx, by] = p(start, r - 16);
          return <line x1={ax} y1={ay} x2={bx} y2={by} stroke={K.tealRim} strokeWidth={4} strokeLinecap="round" />;
        })()}
      <line x1={x} y1={y} x2={hx} y2={hy} stroke={K.cream} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={5} fill={K.cream} />
    </g>
  );
}

/** An arrowhead at (x, y) pointing along angle `deg` (screen degrees, 0 = right, 90 = down). */
export function Head({ x, y, deg, size = 14, color }: { x: number; y: number; deg: number; size?: number; color: string }) {
  return (
    <polygon
      points={`0,0 ${-size},${-size * 0.6} ${-size * 0.7},0 ${-size},${size * 0.6}`}
      transform={`translate(${x},${y}) rotate(${deg})`}
      fill={color}
    />
  );
}

/** A dashed-on stroke: the visible fraction `u` of a path of length `len`. */
export const drawOn = (u: number, len: number) => ({
  strokeDasharray: `${len} ${len}`,
  strokeDashoffset: (1 - clamp01(u)) * len,
});

// Scaling to Millions: the parts every chapter shares. The cut-open box, the blue web server, the purple database
// drum with its health ring, the amber request dots (a write is bigger and ringed, a read is small and blue), the
// round meter, the people, and the labels.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ---------------------------------------------------------------------------------------------------------------
// Colours. Green is healthy, amber is strained, red is failing. The cast keeps its colour in every chapter.
// ---------------------------------------------------------------------------------------------------------------
export const INK = '#eef0f6';
export const DIM = '#a9b3c8';
export const BOX = '#e8e8f0';
export const WEB = '#4aa3ff';
export const WEB_HI = '#9dcbff';
export const DB = '#6a3f9e';
export const DB_HI = '#b48cec';
export const REQ = '#f2b134';
export const READ = '#8fd0ff';
export const METER = '#8be0a4';
export const GOOD = '#34d399';
export const WARN = '#fbbf24';
export const BAD = '#fb5f74';
export const FILES = '#2dd4bf';
export const GREY = '#7d8596';
export const HALO = '#070a14';

// ---------------------------------------------------------------------------------------------------------------
// Small helpers.
// ---------------------------------------------------------------------------------------------------------------
export type Pt = { x: number; y: number };
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, given one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread - 1) - i, 0, 1);
/** a fixed pseudo-random number in 0..1 from an integer */
export const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const hex = (c: string): [number, number, number] => {
  const v = parseInt(c.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};
/** mix two #rrggbb colours */
export const mix = (a: string, b: string, u: number): string => {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  const k = clamp(u);
  const c = (x: number, y: number) => Math.round(x + (y - x) * k);
  return `rgb(${c(r1, r2)},${c(g1, g2)},${c(b1, b2)})`;
};
/** health 1 → green, 0.5 → amber, 0 → red */
export const healthColor = (h: number): string => (h > 0.5 ? mix(WARN, GOOD, (h - 0.5) * 2) : mix(BAD, WARN, h * 2));

/** a point a fraction u of the way along a polyline */
export function along(path: Pt[], u: number): Pt {
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const l = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    lens.push(l);
    total += l;
  }
  let d = clamp(u) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] === 0 ? 0 : clamp(d / lens[i]);
      return { x: lerp(path[i].x, path[i + 1].x, k), y: lerp(path[i].y, path[i + 1].y, k) };
    }
    d -= lens[i];
  }
  return path[path.length - 1];
}
export const polyD = (path: Pt[]): string => path.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');

// ---------------------------------------------------------------------------------------------------------------
// Gradients. Each chapter renders <Defs id="sds-scaling-aws-N" /> once and passes the same id to the parts.
// ---------------------------------------------------------------------------------------------------------------
export function Defs({ id, children }: { id: string; children?: ReactNode }) {
  const glow = (name: string, c: string, o = 0.5) => (
    <radialGradient key={name} id={`${id}-${name}`}>
      <stop offset="0" stopColor={c} stopOpacity={o} />
      <stop offset="0.5" stopColor={c} stopOpacity={o * 0.3} />
      <stop offset="1" stopColor={c} stopOpacity="0" />
    </radialGradient>
  );
  return (
    <defs>
      {glow('glow-box', '#8ea2ff', 0.22)}
      {glow('glow-web', WEB, 0.45)}
      {glow('glow-db', DB_HI, 0.45)}
      {glow('glow-req', REQ, 0.9)}
      {glow('glow-read', READ, 0.9)}
      {glow('glow-good', GOOD, 0.5)}
      {glow('glow-bad', BAD, 0.55)}
      {glow('glow-warn', WARN, 0.5)}
      {glow('glow-files', FILES, 0.45)}
      <linearGradient id={`${id}-slab`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3d4778" />
        <stop offset="1" stopColor="#222947" />
      </linearGradient>
      <linearGradient id={`${id}-back`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1c2346" />
        <stop offset="1" stopColor="#141a35" />
      </linearGradient>
      <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1d2445" />
        <stop offset="1" stopColor="#2c3561" />
      </linearGradient>
      <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#10152b" />
        <stop offset="1" stopColor="#181f3d" />
      </linearGradient>
      <linearGradient id={`${id}-wallr`} x1="1" y1="0" x2="0" y2="0">
        <stop offset="0" stopColor="#10152b" />
        <stop offset="1" stopColor="#181f3d" />
      </linearGradient>
      <linearGradient id={`${id}-web`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6db6ff" />
        <stop offset="1" stopColor="#2a72c9" />
      </linearGradient>
      <linearGradient id={`${id}-drum`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#2f1a50" />
        <stop offset="0.32" stopColor="#8e62cf" />
        <stop offset="0.55" stopColor="#6a3f9e" />
        <stop offset="1" stopColor="#28153f" />
      </linearGradient>
      <linearGradient id={`${id}-drumtop`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#c6a3f5" />
        <stop offset="1" stopColor="#7d52bb" />
      </linearGradient>
      <linearGradient id={`${id}-grey`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3b404c" />
        <stop offset="0.35" stopColor="#8a909c" />
        <stop offset="1" stopColor="#353a45" />
      </linearGradient>
      <pattern id={`${id}-tiles`} width={36} height={36} patternUnits="userSpaceOnUse">
        <path d="M36,0 L0,0 L0,36" fill="none" stroke="#3a4472" strokeWidth={1.2} />
      </pattern>
      {children}
    </defs>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Text with a dark halo, so it reads over anything.
// ---------------------------------------------------------------------------------------------------------------
export function Label({
  x,
  y,
  children,
  size = 30,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={mono ? MONO : FONT}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      stroke={HALO}
      strokeWidth={Math.max(4, size * 0.2)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The box: one machine, cut open like a dollhouse. Geometry first, so a chapter can place things inside it.
// cx/by are the bottom centre of the front opening; w/h its size.
// ---------------------------------------------------------------------------------------------------------------
export interface RoomGeom {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  bx0: number;
  bx1: number;
  by0: number;
  by1: number;
  /** y of the middle of the floor, where things stand */
  floor: number;
  cx: number;
  w: number;
  h: number;
  slab: number;
  depth: number;
}
export function roomGeom(cx: number, by: number, w: number, h: number, depth = 1): RoomGeom {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = by - h;
  const y1 = by;
  const dx = Math.min(w * 0.1, 60) * depth;
  const bx0 = x0 + dx;
  const bx1 = x1 - dx;
  const by0 = y0 + Math.min(h * 0.12, 42) * depth;
  const by1 = y1 - Math.min(h * 0.17, 56) * depth;
  return { x0, x1, y0, y1, bx0, bx1, by0, by1, floor: (by1 + y1) / 2 + h * 0.01, cx, w, h, slab: Math.max(10, Math.min(16, w * 0.026)), depth };
}

/** The box's outer shell and inside faces. Draw what stands inside it after this. */
export function Room({
  id,
  g,
  opacity = 1,
  red = 0,
  rim = BOX,
  glow = 1,
}: {
  id: string;
  g: RoomGeom;
  opacity?: number;
  red?: number;
  rim?: string;
  glow?: number;
}) {
  if (opacity <= 0.01) return null;
  const { x0, x1, y0, y1, bx0, bx1, by0, by1, slab: s } = g;
  const quad = (pts: number[][]) => `M${pts.map((p) => p.join(',')).join('L')}Z`;
  const stroke = red > 0 ? mix('#e8e8f0', BAD, red) : rim;
  // a few floor tiles that run to the back wall
  const tiles: ReactNode[] = [];
  for (let i = 1; i < 6; i++) {
    const u = i / 6;
    tiles.push(<line key={`t${i}`} x1={lerp(x0, x1, u)} y1={y1} x2={lerp(bx0, bx1, u)} y2={by1} />);
  }
  for (let i = 1; i < 3; i++) {
    const u = (i / 3) ** 1.4;
    tiles.push(<line key={`r${i}`} x1={lerp(bx0, x0, u)} y1={lerp(by1, y1, u)} x2={lerp(bx1, x1, u)} y2={lerp(by1, y1, u)} />);
  }
  return (
    <g opacity={opacity}>
      {glow > 0 && (
        <ellipse
          cx={(x0 + x1) / 2}
          cy={(y0 + y1) / 2}
          rx={g.w * 0.85}
          ry={g.h * 0.95}
          fill={`url(#${id}-glow-${red > 0.3 ? 'bad' : 'box'})`}
          opacity={glow}
        />
      )}
      <rect x={x0 - s} y={y0 - s} width={g.w + 2 * s} height={g.h + 2 * s} rx={s * 1.8} fill={`url(#${id}-slab)`} />
      <path d={quad([[x0, y0], [x1, y0], [bx1, by0], [bx0, by0]])} fill="#0c1024" />
      <path d={quad([[x0, y0], [bx0, by0], [bx0, by1], [x0, y1]])} fill={`url(#${id}-wall)`} />
      <path d={quad([[x1, y0], [bx1, by0], [bx1, by1], [x1, y1]])} fill={`url(#${id}-wallr)`} />
      <path d={quad([[x0, y1], [x1, y1], [bx1, by1], [bx0, by1]])} fill={`url(#${id}-floor)`} />
      <g stroke="#3a4472" strokeWidth={1.2} opacity={0.7}>
        {tiles}
      </g>
      <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} fill={`url(#${id}-back)`} />
      {g.depth < 0.99 && (
        <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} fill={`url(#${id}-tiles)`} opacity={(1 - g.depth) * 0.8} />
      )}
      <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} fill="none" stroke="#3a4472" strokeWidth={1.5} />
      <g stroke="#323b66" strokeWidth={1.5}>
        <line x1={x0} y1={y0} x2={bx0} y2={by0} />
        <line x1={x1} y1={y0} x2={bx1} y2={by0} />
        <line x1={x0} y1={y1} x2={bx0} y2={by1} />
        <line x1={x1} y1={y1} x2={bx1} y2={by1} />
      </g>
      {red > 0 && (
        <rect x={x0 - s} y={y0 - s} width={g.w + 2 * s} height={g.h + 2 * s} rx={s * 1.8} fill={BAD} opacity={red * 0.28} />
      )}
      <rect x={x0} y={y0} width={g.w} height={g.h} rx={4} fill="none" stroke="#5a6699" strokeWidth={1.5} />
      <rect
        x={x0 - s}
        y={y0 - s}
        width={g.w + 2 * s}
        height={g.h + 2 * s}
        rx={s * 1.8}
        fill="none"
        stroke={stroke}
        strokeWidth={5}
      />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The web server: a blue block with a browser window on its face. x/y is the centre of its bottom edge.
// ---------------------------------------------------------------------------------------------------------------
export function WebServer({
  id,
  x,
  y,
  w = 120,
  h = 140,
  opacity = 1,
  grey = 0,
  red = 0,
  rim,
  glow = 0,
}: {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  opacity?: number;
  grey?: number;
  red?: number;
  rim?: string;
  glow?: number;
}) {
  if (opacity <= 0.01) return null;
  const x0 = x - w / 2;
  const y0 = y - h;
  const top = Math.max(6, h * 0.08);
  const fill = grey > 0.5 ? `url(#${id}-grey)` : `url(#${id}-web)`;
  const win = { x: x0 + w * 0.13, y: y0 + h * 0.16, w: w * 0.74, h: h * 0.46 };
  return (
    <g opacity={opacity}>
      {glow > 0 && <ellipse cx={x} cy={y - h / 2} rx={w * 1.1} ry={h * 0.9} fill={`url(#${id}-glow-web)`} opacity={glow} />}
      <ellipse cx={x} cy={y + 2} rx={w * 0.62} ry={Math.max(4, w * 0.08)} fill="#000" opacity={0.35} />
      <path
        d={`M${x0 + 6},${y0} L${x0 + w - 6},${y0} L${x0 + w + 4},${y0 - top} L${x0 + 16},${y0 - top} Z`}
        fill={grey > 0.5 ? '#9aa0ab' : WEB_HI}
        opacity={0.9}
      />
      <rect x={x0} y={y0} width={w} height={h} rx={Math.min(12, w * 0.1)} fill={fill} />
      {grey > 0 && grey <= 0.5 && <rect x={x0} y={y0} width={w} height={h} rx={Math.min(12, w * 0.1)} fill={GREY} opacity={grey * 2} />}
      {red > 0 && <rect x={x0} y={y0} width={w} height={h} rx={Math.min(12, w * 0.1)} fill={BAD} opacity={red * 0.75} />}
      <rect
        x={x0}
        y={y0}
        width={w}
        height={h}
        rx={Math.min(12, w * 0.1)}
        fill="none"
        stroke={rim ?? (grey > 0.5 ? '#c3c7cf' : WEB_HI)}
        strokeWidth={rim ? 4 : 2}
      />
      <rect x={win.x} y={win.y} width={win.w} height={win.h} rx={4} fill="#0d1a30" opacity={0.85} />
      <rect x={win.x} y={win.y} width={win.w} height={win.h * 0.22} rx={4} fill="#e9f2ff" opacity={0.9} />
      {[0, 1, 2].map((k) => (
        <circle key={k} cx={win.x + win.h * 0.12 + k * win.h * 0.16} cy={win.y + win.h * 0.11} r={win.h * 0.05} fill="#2a72c9" />
      ))}
      <rect x={win.x + win.w * 0.12} y={win.y + win.h * 0.42} width={win.w * 0.7} height={win.h * 0.09} rx={2} fill="#9dcbff" />
      <rect x={win.x + win.w * 0.12} y={win.y + win.h * 0.62} width={win.w * 0.48} height={win.h * 0.09} rx={2} fill="#5d8fca" />
      {[0, 1].map((k) => (
        <rect
          key={k}
          x={x0 + w * 0.13}
          y={y0 + h * (0.72 + k * 0.11)}
          width={w * 0.74}
          height={Math.max(3, h * 0.045)}
          rx={2}
          fill="#0d1a30"
          opacity={0.45}
        />
      ))}
      <circle cx={x0 + w * 0.82} cy={y0 + h * 0.885} r={Math.max(2.5, w * 0.03)} fill={red > 0.4 ? BAD : GOOD} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The database: a purple drum with a ring around its waist that is its health. x/y is the centre of the bottom.
// health < 0 hides the ring.
// ---------------------------------------------------------------------------------------------------------------
function ellipseArc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): string {
  if (a1 <= a0) return '';
  const n = Math.max(2, Math.ceil(((a1 - a0) / Math.PI) * 24));
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    d += `${i ? 'L' : 'M'}${(cx + rx * Math.cos(a)).toFixed(1)},${(cy + ry * Math.sin(a)).toFixed(1)}`;
  }
  return d;
}
export function Drum({
  id,
  x,
  y,
  r = 70,
  h = 130,
  opacity = 1,
  health = -1,
  grey = 0,
  glow = 0,
  glowColor = 'db',
  tint,
  ringW,
}: {
  id: string;
  x: number;
  y: number;
  r?: number;
  h?: number;
  opacity?: number;
  health?: number;
  grey?: number;
  glow?: number;
  glowColor?: 'db' | 'warn' | 'bad' | 'good';
  tint?: string;
  ringW?: number;
}) {
  if (opacity <= 0.01) return null;
  const ry = r * 0.3;
  const top = y - h;
  const waist = y - h * 0.5;
  const rr = r * 1.22;
  const rry = ry * 1.25;
  const rw = ringW ?? Math.max(6, r * 0.11);
  const PI = Math.PI;
  const hc = health >= 0 ? healthColor(health) : GOOD;
  const lo = PI / 2 - clamp(health) * PI;
  const hi = PI / 2 + clamp(health) * PI;
  // the ring: back half (angles PI..2PI) behind the drum, front half (0..PI) in front
  const back = health >= 0 && (
    <g fill="none" strokeLinecap="round">
      <path d={ellipseArc(x, waist, rr, rry, PI, 2 * PI)} stroke="#2a2f45" strokeWidth={rw} />
      {lo < 0 && <path d={ellipseArc(x, waist, rr, rry, lo + 2 * PI, 2 * PI)} stroke={hc} strokeWidth={rw} />}
      {hi > PI && <path d={ellipseArc(x, waist, rr, rry, PI, hi)} stroke={hc} strokeWidth={rw} />}
    </g>
  );
  const front = health >= 0 && (
    <g fill="none" strokeLinecap="round">
      <path d={ellipseArc(x, waist, rr, rry, 0, PI)} stroke="#2a2f45" strokeWidth={rw} />
      <path d={ellipseArc(x, waist, rr, rry, Math.max(0, lo), Math.min(PI, hi))} stroke={hc} strokeWidth={rw} />
    </g>
  );
  const body = grey > 0.5 ? `url(#${id}-grey)` : `url(#${id}-drum)`;
  return (
    <g opacity={opacity}>
      {glow > 0 && (
        <ellipse cx={x} cy={waist} rx={r * 2.1} ry={h * 1.05} fill={`url(#${id}-glow-${glowColor})`} opacity={glow} />
      )}
      <ellipse cx={x} cy={y + 4} rx={r * 1.15} ry={ry * 1.1} fill="#000" opacity={0.35} />
      {back}
      <path d={`M${x - r},${top} L${x - r},${y} A${r},${ry} 0 0 0 ${x + r},${y} L${x + r},${top} Z`} fill={body} />
      {tint && <path d={`M${x - r},${top} L${x - r},${y} A${r},${ry} 0 0 0 ${x + r},${y} L${x + r},${top} Z`} fill={tint} opacity={0.35} />}
      {grey > 0 && grey <= 0.5 && (
        <path d={`M${x - r},${top} L${x - r},${y} A${r},${ry} 0 0 0 ${x + r},${y} L${x + r},${top} Z`} fill={GREY} opacity={grey * 2} />
      )}
      {[0.33, 0.66].map((k) => (
        <path
          key={k}
          d={`M${x - r},${top + h * k} A${r},${ry} 0 0 0 ${x + r},${top + h * k}`}
          fill="none"
          stroke={grey > 0.5 ? '#a0a5ae' : DB_HI}
          strokeWidth={1.6}
          opacity={0.55}
        />
      ))}
      <ellipse cx={x} cy={top} rx={r} ry={ry} fill={grey > 0.5 ? '#b5b9c2' : `url(#${id}-drumtop)`} />
      <ellipse cx={x} cy={top} rx={r} ry={ry} fill="none" stroke={grey > 0.5 ? '#d5d8de' : '#dcc6fb'} strokeWidth={2} />
      <path
        d={`M${x - r},${top} L${x - r},${y} A${r},${ry} 0 0 0 ${x + r},${y} L${x + r},${top}`}
        fill="none"
        stroke={grey > 0.5 ? '#9ca1aa' : DB_HI}
        strokeWidth={2}
        opacity={0.8}
      />
      {front}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A round meter with a needle. value 0..1; green up to 0.6, amber to 0.8, red beyond.
// ---------------------------------------------------------------------------------------------------------------
export function Meter({
  x,
  y,
  r,
  value,
  label,
  size = 22,
  opacity = 1,
  scale = 1,
}: {
  x: number;
  y: number;
  r: number;
  value: number;
  label?: string;
  size?: number;
  opacity?: number;
  scale?: number;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const A0 = (210 * Math.PI) / 180;
  const A1 = (-30 * Math.PI) / 180;
  const ang = (v: number) => A0 + (A1 - A0) * clamp(v);
  const arc = (v0: number, v1: number, rad: number) => {
    const n = 16;
    let d = '';
    for (let i = 0; i <= n; i++) {
      const a = ang(v0 + ((v1 - v0) * i) / n);
      d += `${i ? 'L' : 'M'}${(rad * Math.cos(a)).toFixed(1)},${(-rad * Math.sin(a)).toFixed(1)}`;
    }
    return d;
  };
  const a = ang(value);
  const zone = value > 0.8 ? BAD : value > 0.6 ? WARN : METER;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <circle r={r * 1.08} fill="#0b1024" stroke={METER} strokeWidth={Math.max(2.5, r * 0.07)} />
      <path d={arc(0, 0.6, r * 0.8)} stroke={METER} strokeWidth={r * 0.14} fill="none" opacity={0.9} />
      <path d={arc(0.6, 0.8, r * 0.8)} stroke={WARN} strokeWidth={r * 0.14} fill="none" />
      <path d={arc(0.8, 1, r * 0.8)} stroke={BAD} strokeWidth={r * 0.14} fill="none" />
      <line x1={0} y1={0} x2={r * 0.78 * Math.cos(a)} y2={-r * 0.78 * Math.sin(a)} stroke={INK} strokeWidth={Math.max(2.5, r * 0.08)} strokeLinecap="round" />
      <circle r={r * 0.13} fill={zone} />
      {label && (
        <Label x={0} y={r * 1.08 + size + 4} size={size} color={INK}>
          {label}
        </Label>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// People and request dots.
// ---------------------------------------------------------------------------------------------------------------
export function Person({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <circle cx={0} cy={-34} r={9} fill={color} />
      <path d="M-14,0 Q-14,-22 0,-22 Q14,-22 14,0 Z" fill={color} />
    </g>
  );
}

export function ReqDot({ id, x, y, r = 6, opacity = 1, color = REQ }: { id: string; x: number; y: number; r?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const g = color === READ ? 'read' : 'req';
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 2.6} fill={`url(#${id}-glow-${g})`} opacity={0.6} />
      <circle cx={x} cy={y} r={r} fill={color} />
    </g>
  );
}
export function WriteDot({ id, x, y, r = 9, opacity = 1 }: { id: string; x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 2.4} fill={`url(#${id}-glow-req)`} opacity={0.6} />
      <circle cx={x} cy={y} r={r * 1.55} fill="none" stroke={REQ} strokeWidth={Math.max(2, r * 0.28)} />
      <circle cx={x} cy={y} r={r} fill={REQ} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Small icons.
// ---------------------------------------------------------------------------------------------------------------
export function Padlock({ x, y, s = 1, color = INK, opacity = 1, open = 0 }: { x: number; y: number; s?: number; color?: string; opacity?: number; open?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d={`M-9,-4 L-9,-14 A9,9 0 0 1 9,-14 L9,${-4 - open * 8}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
      <rect x={-14} y={-5} width={28} height={22} rx={4} fill={color} />
      <circle cx={0} cy={5} r={3.2} fill={HALO} />
    </g>
  );
}

export function XMark({ x, y, size, color = BAD, opacity = 1, width = 16, draw = 1 }: { x: number; y: number; size: number; color?: string; opacity?: number; width?: number; draw?: number }) {
  if (opacity <= 0.01 || draw <= 0) return null;
  const a = clamp(draw * 2);
  const b = clamp(draw * 2 - 1);
  return (
    <g opacity={opacity} stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - size} y1={y - size} x2={x - size + 2 * size * a} y2={y - size + 2 * size * a} />
      {b > 0 && <line x1={x + size} y1={y - size} x2={x + size - 2 * size * b} y2={y - size + 2 * size * b} />}
    </g>
  );
}

export function Check({ x, y, s = 1, color = GOOD, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <path
      d={`M${x - 12 * s},${y} L${x - 3 * s},${y + 9 * s} L${x + 13 * s},${y - 10 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={5 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

/** A file chip: a sheet with a folded corner. */
export function FileChip({ x, y, s = 1, color = FILES, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d="M-14,-18 L6,-18 L14,-10 L14,18 L-14,18 Z" fill={color} />
      <path d="M6,-18 L6,-10 L14,-10 Z" fill="#0b1024" opacity={0.35} />
      <rect x={-8} y={-4} width={16} height={3} rx={1} fill="#0b1024" opacity={0.4} />
      <rect x={-8} y={4} width={12} height={3} rx={1} fill="#0b1024" opacity={0.4} />
    </g>
  );
}

/** An arrowhead-ended straight arrow. */
export function Arrow({ x1, y1, x2, y2, color = INK, width = 4, head = 12, opacity = 1 }: { x1: number; y1: number; x2: number; y2: number; color?: string; width?: number; head?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = x2 - head * Math.cos(a);
  const hy = y2 - head * Math.sin(a);
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path
        d={`M${x2},${y2} L${hx - head * 0.6 * Math.sin(a)},${hy + head * 0.6 * Math.cos(a)} L${hx + head * 0.6 * Math.sin(a)},${hy - head * 0.6 * Math.cos(a)} Z`}
        fill={color}
      />
    </g>
  );
}

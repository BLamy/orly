// The Key-Value Store: the recurring cast — the tilted hash ring, the five machines A to E, the orange user:42 key,
// the copy card, the yellow hint note, the W / R dials, and the label style every chapter shares.
//
// The ring is the hash space seen at a slant: position s in [0, 1) starts at the seam at the bottom and grows
// clockwise (bottom → left → top → right). Points at the back of the ring are drawn a little smaller and dimmer.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────

export const INK = '#eef2f8';
export const DIM = '#9aa9c0';
export const KEY = '#e8913a'; // user:42, the only orange thing
export const CARD = '#f2efe6';
export const CARD_INK = '#1d2230';
export const HINT = '#f2d45c';
export const BAD = '#fb7185'; // loss, errors
export const GOOD = '#34d399'; // success
export const DEAD = '#4a505c';
export const RINGC = '#7fa7d9';
export const HALO = 'rgba(6, 8, 14, 0.82)';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

export type NodeId = 'A' | 'B' | 'C' | 'D' | 'E';
export const NODE_IDS: NodeId[] = ['A', 'B', 'C', 'D', 'E'];
export const NODE_COLOR: Record<NodeId, string> = {
  A: '#5b7fb5',
  B: '#198a8a',
  C: '#4aa86b',
  D: '#8e6bbf',
  E: '#d96a5b',
};
/** The same hue, lifted for small marks (dots, lines) on the dark stage. */
export const NODE_LIGHT: Record<NodeId, string> = {
  A: '#8eb0e6',
  B: '#3fc6c6',
  C: '#7fd39b',
  D: '#b99ae6',
  E: '#f09484',
};
export const NODE_S: Record<NodeId, number> = { A: 0.055, B: 0.35, C: 0.615, D: 0.845, E: 0.945 };
export const OUR_S = 0.302; // user:42

// ───────────────────────── small math ─────────────────────────

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
export const TAU = Math.PI * 2;
/** A bump that rises and falls once across [a, b]. */
export const bump = (p: number, a: number, b: number) => Math.sin(Math.PI * span(p, a, b));

type EaseFn = (u: number) => number;
const cubicOut: EaseFn = (u) => 1 - (1 - u) ** 3;
export const cubicInOut: EaseFn = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
export const backOut: EaseFn = (u) => {
  const c = 1.70158;
  return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2;
};
/** 0 → 1 between `at` and `at + dur` on the chapter clock, eased. */
export const ramp = (t: number, at: number, dur: number, e: EaseFn = cubicInOut) => e(clamp((t - at) / dur));
/** In at `a` (over `fi`), out from `b` (over `fo`). */
export const win = (t: number, a: number, b: number, fi = 0.45, fo = 0.45) =>
  Math.min(cubicOut(clamp((t - a) / fi)), 1 - cubicInOut(clamp((t - b) / fo)));

// ───────────────────────── the ring ─────────────────────────

export interface RingGeom {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}
export const RING: RingGeom = { cx: 640, cy: 290, rx: 330, ry: 178 };

export interface RingPt {
  x: number;
  y: number;
  /** -1 at the back (top), +1 at the front (bottom) */
  depth: number;
  /** tangent direction (unit), pointing clockwise */
  tx: number;
  ty: number;
}

export function ringPt(s: number, g: RingGeom = RING): RingPt {
  const th = Math.PI / 2 + TAU * s;
  const c = Math.cos(th);
  const sn = Math.sin(th);
  const tx = -g.rx * sn;
  const ty = g.ry * c;
  const l = Math.hypot(tx, ty) || 1;
  return { x: g.cx + g.rx * c, y: g.cy + g.ry * sn, depth: sn, tx: tx / l, ty: ty / l };
}
/** Perspective scale for things standing on the ring. */
export const depthScale = (d: number) => 0.9 + 0.1 * d;

/** SVG path along the ring from s0 to s1 (clockwise, s1 may exceed 1). */
export function arcPath(s0: number, s1: number, g: RingGeom = RING, steps = 48): string {
  const n = Math.max(2, Math.ceil(steps * Math.abs(s1 - s0) * 2));
  let d = '';
  for (let i = 0; i <= n; i++) {
    const p = ringPt(lerp(s0, s1, i / n), g);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }
  return d;
}

const TICKS = 96;
/**
 * The ring as an object: a glowing band with thickness and fine tick marks (the hash space's texture) that drift
 * slowly with `spin`. `reveal` draws it on from the seam.
 */
export function Ring({ g = RING, spin = 0, opacity = 1, color = RINGC }: { g?: RingGeom; spin?: number; opacity?: number; color?: string }) {
  if (opacity <= 0) return null;
  const ticks: ReactNode[] = [];
  for (let i = 0; i < TICKS; i++) {
    const s = (i / TICKS + spin / TICKS) % 1;
    const p = ringPt(s, g);
    const nx = -p.ty;
    const ny = p.tx;
    const len = i % 8 === 0 ? 9 : 4;
    const a = 0.22 + 0.25 * (p.depth + 1) * 0.5;
    ticks.push(
      <line key={i} x1={p.x - nx * len} y1={p.y - ny * len} x2={p.x + nx * len} y2={p.y + ny * len} stroke={color} strokeWidth={1.4} opacity={a} />,
    );
  }
  return (
    <g opacity={opacity}>
      <ellipse cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} fill="none" stroke={color} strokeWidth={46} opacity={0.05} />
      <ellipse cx={g.cx} cy={g.cy + 9} rx={g.rx} ry={g.ry} fill="none" stroke="#0b1220" strokeWidth={16} opacity={0.9} />
      <ellipse cx={g.cx} cy={g.cy + 6} rx={g.rx} ry={g.ry} fill="none" stroke={color} strokeWidth={14} opacity={0.22} />
      <ellipse cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} fill="none" stroke={color} strokeWidth={14} opacity={0.35} />
      <ellipse cx={g.cx} cy={g.cy - 3} rx={g.rx} ry={g.ry} fill="none" stroke="#dbe8ff" strokeWidth={1.6} opacity={0.55} />
      {ticks}
    </g>
  );
}

// ───────────────────────── a machine ─────────────────────────

const crackPath = (h: number) =>
  `M${-h * 0.9},${-h * 0.15} L${-h * 0.35},${h * 0.05} L${-h * 0.1},${-h * 0.25} L${h * 0.25},${h * 0.1} L${h * 0.5},${-h * 0.05} L${h * 0.95},${h * 0.2}`;

/**
 * A node: a rounded square with one big letter. `lit` fills it with its colour (it holds a copy), `dead` turns it
 * grey and cracked, `glow` puts a soft halo behind it.
 */
export function NodeTile({
  id,
  x,
  y,
  size = 64,
  lit = 0,
  dead = 0,
  glow = 0,
  opacity = 1,
}: {
  id: NodeId;
  x: number;
  y: number;
  size?: number;
  lit?: number;
  dead?: number;
  glow?: number;
  opacity?: number;
}) {
  if (opacity <= 0) return null;
  const c = NODE_COLOR[id];
  const h = size / 2;
  const base = mix(mix('#121826', c, 0.28 + 0.72 * lit), DEAD, dead);
  const edge = mix(mix(NODE_LIGHT[id], '#ffffff', lit * 0.35), '#6b717c', dead);
  const letter = mix(INK, '#a5abb5', dead);
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      {glow > 0 && (
        <g opacity={glow}>
          <circle r={size * 1.25} fill={NODE_LIGHT[id]} opacity={0.07} />
          <circle r={size * 0.95} fill={NODE_LIGHT[id]} opacity={0.1} />
          <circle r={size * 0.72} fill={NODE_LIGHT[id]} opacity={0.14} />
        </g>
      )}
      <rect x={-h + 2} y={-h + 6} width={size} height={size} rx={size * 0.22} fill="#05070c" opacity={0.55} />
      <rect x={-h} y={-h} width={size} height={size} rx={size * 0.22} fill={base} stroke={edge} strokeWidth={3} />
      <rect x={-h + 5} y={-h + 4} width={Math.max(0, size - 10)} height={size * 0.34} rx={size * 0.16} fill="#ffffff" opacity={0.1 * (1 - dead)} />
      <text y={size * 0.19} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={size * 0.56} fill={letter}>
        {id}
      </text>
      {dead > 0 && (
        <path d={crackPath(h)} fill="none" stroke="#11141a" strokeWidth={3.5} strokeLinejoin="round" opacity={dead} />
      )}
    </g>
  );
}

// ───────────────────────── the key, the copy, the hint ─────────────────────────

/** The user:42 key chip. Always this size, always orange. */
export function KeyChip({ x, y, opacity = 1, scale = 1, text = 'user:42' }: { x: number; y: number; opacity?: number; scale?: number; text?: string }) {
  if (opacity <= 0) return null;
  const w = 14 + text.length * 14.5;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <rect x={-w / 2 - 6} y={-24} width={w + 12} height={48} rx={16} fill={KEY} opacity={0.18} />
      <rect x={-w / 2} y={-19} width={w} height={38} rx={12} fill={KEY} />
      <rect x={-w / 2 + 4} y={-16} width={w - 8} height={12} rx={6} fill="#ffffff" opacity={0.2} />
      <text y={8.5} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={24} fill="#2a1606">
        {text}
      </text>
    </g>
  );
}

/** A copy of user:42: a cream card with an orange key stripe and its version. */
export function CopyCard({
  x,
  y,
  v = 'v1',
  opacity = 1,
  scale = 1,
  stale = 0,
  trail,
}: {
  x: number;
  y: number;
  v?: string;
  opacity?: number;
  scale?: number;
  /** dims the card to show it is old */
  stale?: number;
  /** a trail behind a card in flight: direction it came from (unit) and length */
  trail?: { dx: number; dy: number; len: number };
}) {
  if (opacity <= 0) return null;
  const fill = mix(CARD, '#8b8a86', stale * 0.6);
  return (
    <g opacity={opacity}>
      {trail && trail.len > 2 && (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              cx={x - trail.dx * trail.len * (i + 1) * 0.2}
              cy={y - trail.dy * trail.len * (i + 1) * 0.2}
              r={9 - i * 1.5}
              fill={CARD}
              opacity={0.32 - i * 0.06}
            />
          ))}
        </g>
      )}
      <g transform={`translate(${x},${y}) scale(${scale})`}>
        <rect x={-36} y={-21} width={72} height={42} rx={8} fill="#05070c" opacity={0.45} transform="translate(2,4)" />
        <rect x={-36} y={-21} width={72} height={42} rx={8} fill={fill} />
        <rect x={-36} y={-21} width={14} height={42} rx={6} fill={KEY} />
        <rect x={-28} y={-21} width={6} height={42} fill={KEY} />
        <text x={8} y={9.5} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={27} fill={CARD_INK}>
          {v}
        </text>
      </g>
    </g>
  );
}

/** The yellow sticky note: "for C". */
export function HintNote({ x, y, opacity = 1, scale = 1, rot = -6, text = 'for C' }: { x: number; y: number; opacity?: number; scale?: number; rot?: number; text?: string }) {
  if (opacity <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      <rect x={-42} y={-20} width={84} height={40} rx={3} fill="#05070c" opacity={0.4} transform="translate(2,3)" />
      <rect x={-42} y={-20} width={84} height={40} rx={3} fill={HINT} />
      <path d="M30,20 L42,8 L42,20 Z" fill="#c9ab38" />
      <text y={8} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} fill="#3a2f05">
        {text}
      </text>
    </g>
  );
}

// ───────────────────────── a dial ─────────────────────────

const dialAngle = (v: number, max: number) => -135 + (270 * v) / max;
const polar = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)] as const;
};

/**
 * A big round dial (W, R or N) with ticks 1..max and a needle. The value shown in its centre is `shown`
 * (blank when it is null), so a dial that is turning can be read only when it has settled.
 */
export function Dial({
  x,
  y,
  r = 70,
  name,
  value,
  shown,
  max = 3,
  color = '#9fc4ff',
  lit = 1,
  opacity = 1,
}: {
  x: number;
  y: number;
  r?: number;
  name: string;
  value: number;
  shown: string | null;
  max?: number;
  color?: string;
  lit?: number;
  opacity?: number;
}) {
  if (opacity <= 0) return null;
  const [ax, ay] = polar(r * 0.8, -135);
  const [bx, by] = polar(r * 0.8, 135);
  const [vx, vy] = polar(r * 0.8, dialAngle(value, max));
  const [nx, ny] = polar(r * 0.62, dialAngle(value, max));
  const big = value / max > 0.5 ? 1 : 0;
  const ticks: ReactNode[] = [];
  for (let i = 0; i <= max; i++) {
    const [x1, y1] = polar(r * 0.92, dialAngle(i, max));
    const [x2, y2] = polar(r * 1.02, dialAngle(i, max));
    ticks.push(
      <g key={i}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={DIM} strokeWidth={3} />
      </g>,
    );
  }
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <circle r={r * 1.35} fill={color} opacity={0.05 * lit} />
      <circle r={r} fill="#0d1422" stroke={mix('#3b4760', color, lit)} strokeWidth={3} />
      <circle r={r - 6} fill="none" stroke="#ffffff" strokeWidth={1} opacity={0.08} />
      <path d={`M${ax},${ay} A${r * 0.8},${r * 0.8} 0 1 1 ${bx},${by}`} fill="none" stroke="#273248" strokeWidth={10} strokeLinecap="round" />
      {value > 0.01 && (
        <path
          d={`M${ax},${ay} A${r * 0.8},${r * 0.8} 0 ${big} 1 ${vx},${vy}`}
          fill="none"
          stroke={color}
          strokeWidth={10}
          strokeLinecap="round"
          opacity={0.5 + 0.5 * lit}
        />
      )}
      {ticks}
      <line x1={0} y1={0} x2={nx} y2={ny} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.85} />
      <circle r={7} fill={INK} />
      {shown !== null && (
        <text y={r * 0.62} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={r * 0.5} fill={INK}>
          {shown}
        </text>
      )}
      <text y={-r - 18} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={36} fill={mix(DIM, color, lit)}>
        {name}
      </text>
    </g>
  );
}
/** What a dial reads once it has settled within a hair of a whole number. */
export const dialShown = (v: number) => (Math.abs(v - Math.round(v)) < 0.04 && Math.round(v) > 0 ? String(Math.round(v)) : null);

// ───────────────────────── words ─────────────────────────

export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  font = FONT,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  font?: string;
}) {
  if (opacity <= 0) return null;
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
      stroke={HALO}
      strokeWidth={Math.max(4, size * 0.2)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** A stamped word in a rounded frame (done, error, strong consistency…). */
export function Stamp({
  x,
  y,
  text,
  color,
  opacity = 1,
  scale = 1,
  rot = -4,
  size = 34,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  opacity?: number;
  scale?: number;
  rot?: number;
  size?: number;
}) {
  if (opacity <= 0) return null;
  const w = text.length * size * 0.58 + 40;
  const h = size * 1.6;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill="#0a0d16" opacity={0.85} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill="none" stroke={color} strokeWidth={4} />
      <text y={size * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={size} fill={color}>
        {text}
      </text>
    </g>
  );
}

/** A soft pool of light under the hero, so it sits in the dark rather than on it. */
export function Pool({ x, y, rx, ry, color = '#5b7fb5', opacity = 1 }: { x: number; y: number; rx: number; ry: number; color?: string; opacity?: number }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      {[1, 0.75, 0.5].map((k, i) => (
        <ellipse key={i} cx={x} cy={y} rx={rx * k} ry={ry * k} fill={color} opacity={0.035 + i * 0.012} />
      ))}
    </g>
  );
}

/** A check mark in a disc. */
export function Check({ x, y, r = 18, color = GOOD, opacity = 1, scale = 1 }: { x: number; y: number; r?: number; color?: string; opacity?: number; scale?: number }) {
  if (opacity <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <circle r={r} fill={color} />
      <path d={`M${-r * 0.45},${0} L${-r * 0.1},${r * 0.35} L${r * 0.5},${-r * 0.35}`} fill="none" stroke="#062417" strokeWidth={r * 0.22} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

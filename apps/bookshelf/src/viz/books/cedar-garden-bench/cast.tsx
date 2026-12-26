// The Cedar Bench: the pieces every chapter shares. Cedar boards with grain and lit cut ends, the four length
// colours, the steel screw, the clamp, the level, the glue line, the dowel and a readable label.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const FONT = colors.font.ui;

// ---------------------------------------------------------------------------------------------------------------
// Colours. Green is always 48, blue 18, amber 14½, rust 3½. Rose is trouble, teal is right.
// ---------------------------------------------------------------------------------------------------------------
export const INK = '#f3eee6';
export const DIMINK = '#b9b0a3';
export const WOOD = '#a2653a';
export const WOOD_HI = '#c08050';
export const WOOD_LO = '#7a4526';
export const CUT = '#c98a4f';
export const STEEL = '#aeb4bb';
export const GLUE = '#e6d36a';
export const DOWEL = '#d9b184';
export const BAD = '#fb7185';
export const GOOD = '#2dd4bf';
export const STUB = '#8f8a84';

export type Len = 48 | 18 | 14.5 | 3.5;
export const LEN_COLOR: Record<Len, string> = { 48: '#62b35b', 18: '#4f94dc', 14.5: '#e3a93b', 3.5: '#dc6a3e' };
export const LEN_NAME: Record<Len, string> = { 48: '48', 18: '18', 14.5: '14½', 3.5: '3½' };

// ---------------------------------------------------------------------------------------------------------------
// Small helpers.
// ---------------------------------------------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, given one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread - 1) - i, 0, 1);

/** Pseudo-random but fixed numbers from an integer. */
export const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------------------------------------------------------------------------------------------------------------
// Gradients. Each chapter renders <WoodDefs id="cedar-garden-bench-N" /> once and passes the same id to the parts.
// ---------------------------------------------------------------------------------------------------------------
export function WoodDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c48653" />
        <stop offset="0.18" stopColor="#ad6d3f" />
        <stop offset="0.75" stopColor="#9a5d33" />
        <stop offset="1" stopColor="#74411f" />
      </linearGradient>
      <linearGradient id={`${id}-faceV`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#c48653" />
        <stop offset="0.2" stopColor="#ad6d3f" />
        <stop offset="0.78" stopColor="#9a5d33" />
        <stop offset="1" stopColor="#74411f" />
      </linearGradient>
      <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d39a68" />
        <stop offset="1" stopColor="#bb7d4c" />
      </linearGradient>
      <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#6c3d20" />
        <stop offset="1" stopColor="#5a321a" />
      </linearGradient>
      <linearGradient id={`${id}-end`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e0a872" />
        <stop offset="1" stopColor="#b97c47" />
      </linearGradient>
      <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#6f767e" />
        <stop offset="0.35" stopColor="#e4e8ec" />
        <stop offset="0.6" stopColor="#aeb4bb" />
        <stop offset="1" stopColor="#5d636a" />
      </linearGradient>
      <linearGradient id={`${id}-steelH`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e4e8ec" />
        <stop offset="0.5" stopColor="#aeb4bb" />
        <stop offset="1" stopColor="#5d636a" />
      </linearGradient>
      <radialGradient id={`${id}-spot`} cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor="#ffd9a8" stopOpacity="0.11" />
        <stop offset="0.6" stopColor="#ffd9a8" stopOpacity="0.035" />
        <stop offset="1" stopColor="#ffd9a8" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-dowelEnd`} cx="0.45" cy="0.4" r="0.6">
        <stop offset="0" stopColor="#ecd0a6" />
        <stop offset="1" stopColor="#c99a68" />
      </radialGradient>
    </defs>
  );
}

/** A warm pool of light behind the hero, so it sits on something. */
export function Spotlight({ id, cx = 640, cy = 320, rx = 620, ry = 380, opacity = 1 }: { id: string; cx?: number; cy?: number; rx?: number; ry?: number; opacity?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-spot)`} opacity={opacity} />;
}

// ---------------------------------------------------------------------------------------------------------------
// Grain. A handful of long wavy lines, made in "inches along the board" so a piece cut from a board keeps the grain
// of the place it came from.
// ---------------------------------------------------------------------------------------------------------------
interface GrainLine {
  f: number; // across the board, 0..1
  a: number; // wave height, fraction of the board's width
  k: number; // waves per inch
  ph: number;
  w: number; // stroke width
  o: number; // opacity
}
const grainCache = new Map<number, GrainLine[]>();
function grainLines(seed: number): GrainLine[] {
  let g = grainCache.get(seed);
  if (!g) {
    g = [];
    const n = 6;
    for (let i = 0; i < n; i++) {
      const r = (j: number) => hash(seed * 31 + i * 7 + j);
      g.push({
        f: (i + 0.5 + (r(1) - 0.5) * 0.6) / n,
        a: 0.03 + r(2) * 0.06,
        k: 0.05 + r(3) * 0.09,
        ph: r(4) * 6.28,
        w: 0.8 + r(5) * 1.4,
        o: 0.22 + r(6) * 0.25,
      });
    }
    grainCache.set(seed, g);
  }
  return g;
}

/**
 * Grain paths for a horizontal face x..x+w, y..y+h, which shows inches [from, from + w/ppi] of the board.
 * `bend(u)` (u = 0..1 along the piece) moves points, for a bowing board.
 */
export function grainPaths(
  seed: number,
  x: number,
  y: number,
  w: number,
  h: number,
  ppi: number,
  from = 0,
  bend?: (u: number) => [number, number],
): { d: string; w: number; o: number }[] {
  const lines = grainLines(seed);
  const steps = Math.max(3, Math.min(24, Math.round(w / 28)));
  return lines.map((g) => {
    let d = '';
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const inch = from + (u * w) / ppi;
      const yy = y + h * clamp(g.f + g.a * Math.sin(inch * g.k * 6.28 + g.ph) + 0.5 * g.a * Math.sin(inch * g.k * 17 + g.ph * 2), 0.05, 0.95);
      const [bx, by] = bend ? bend(u) : [0, 0];
      d += `${s ? 'L' : 'M'}${(x + u * w + bx).toFixed(1)},${(yy + by).toFixed(1)}`;
    }
    return { d, w: g.w, o: g.o };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// A flat cedar board, seen on its face. (Chapter 1's cutting rows.)
// ---------------------------------------------------------------------------------------------------------------
export interface BoardProps {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  ppi: number;
  from?: number; // inches into the board this piece starts at, for the grain
  seed?: number;
  outline?: string;
  outlineW?: number;
  label?: string;
  labelSize?: number;
  opacity?: number;
  tint?: string;
  tintO?: number;
  grey?: number; // 0..1, how far towards a pale grey leftover
  endL?: boolean; // show a lit cut end on the left
  endR?: boolean;
  glow?: number;
}
export function Board(p: BoardProps) {
  const { id, x, y, w, h, ppi, from = 0, seed = 1, outline, outlineW = 4, label, labelSize = 26, opacity = 1, tint, tintO = 0, grey = 0, endL, endR, glow = 0 } = p;
  if (opacity <= 0.001 || w <= 0.2) return null;
  const grain = grainPaths(seed, x, y, w, h, ppi, from);
  const endW = Math.min(5, w / 3);
  return (
    <g opacity={opacity}>
      {glow > 0 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={8} fill={outline ?? CUT} opacity={0.22 * glow} />}
      <rect x={x} y={y} width={w} height={h} rx={2} fill={`url(#${id}-face)`} />
      {grain.map((g, i) => (
        <path key={i} d={g.d} fill="none" stroke="#5e3218" strokeWidth={g.w} opacity={g.o} vectorEffect="non-scaling-stroke" />
      ))}
      <rect x={x} y={y} width={w} height={Math.max(1.5, h * 0.08)} fill="#f0c08a" opacity={0.35} />
      {endL && <rect x={x} y={y} width={endW} height={h} fill={CUT} opacity={0.9} />}
      {endR && <rect x={x + w - endW} y={y} width={endW} height={h} fill={CUT} opacity={0.9} />}
      {tint && tintO > 0 && <rect x={x} y={y} width={w} height={h} rx={2} fill={tint} opacity={tintO} />}
      {grey > 0 && <rect x={x} y={y} width={w} height={h} rx={2} fill={STUB} opacity={grey * 0.85} />}
      {outline && h > outlineW && <rect x={x + outlineW / 2} y={y + outlineW / 2} width={Math.max(0, w - outlineW)} height={h - outlineW} rx={2} fill="none" stroke={outline} strokeWidth={outlineW} />}
      {label && (
        <Label x={x + w / 2} y={y + h / 2 + labelSize * 0.36} size={labelSize} weight={800}>
          {label}
        </Label>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A board with thickness, in an oblique view: a front face, a lit top face and a dark right side. Horizontal boards
// show their end grain on the right side; vertical ones (legs) show it on top.
// ---------------------------------------------------------------------------------------------------------------
export interface SlabProps {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  dx: number; // depth offset of the back face
  dy: number;
  ppi: number;
  vertical?: boolean;
  seed?: number;
  outline?: string;
  outlineW?: number;
  label?: string;
  labelSize?: number;
  labelColor?: string;
  opacity?: number;
  frontGlow?: string; // a colour washed over the front face
  frontGlowO?: number;
  topGlow?: string;
  topGlowO?: number;
  bend?: number; // bow of the middle, along the depth direction, in units of (dx,dy)
  bendV?: number; // bow of the middle, straight up (negative) or down, in px
  hideSide?: boolean;
}
export function Slab(p: SlabProps) {
  const { id, x, y, w, h, dx, dy, ppi, vertical, seed = 3, outline, outlineW = 3.5, label, labelSize = 28, labelColor = INK, opacity = 1, frontGlow, frontGlowO = 0, topGlow, topGlowO = 0, bend: bendD = 0, bendV = 0, hideSide } = p;
  const bend = bendD || bendV ? 1 : 0;
  if (opacity <= 0.001) return null;
  const bendAt = (u: number): [number, number] => {
    const s = Math.sin(Math.PI * u);
    return [s * bendD * dx, s * (bendD * dy + bendV)];
  };
  const N = bend ? 16 : 1;
  // front face outline (bent along the top and bottom edges)
  let front = '';
  let top = '';
  if (bend) {
    const topEdge: string[] = [];
    const botEdge: string[] = [];
    const backEdge: string[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const [bx, by] = bendAt(u);
      topEdge.push(`${(x + u * w + bx).toFixed(1)},${(y + by).toFixed(1)}`);
      botEdge.push(`${(x + u * w + bx).toFixed(1)},${(y + h + by).toFixed(1)}`);
      backEdge.push(`${(x + u * w + bx + dx).toFixed(1)},${(y + by + dy).toFixed(1)}`);
    }
    front = `M${topEdge.join('L')}L${botEdge.reverse().join('L')}Z`;
    top = `M${topEdge.join('L')}L${backEdge.reverse().join('L')}Z`;
  } else {
    front = `M${x},${y}h${w}v${h}h${-w}Z`;
    top = `M${x},${y}L${x + w},${y}L${x + w + dx},${y + dy}L${x + dx},${y + dy}Z`;
  }
  const [ex, ey] = bendAt(1);
  const side = `M${x + w + ex},${y + ey}L${x + w + ex + dx},${y + ey + dy}L${x + w + ex + dx},${y + h + ey + dy}L${x + w + ex},${y + h + ey}Z`;
  const grain = vertical ? [] : grainPaths(seed, x, y, w, h, ppi, 0, bend ? bendAt : undefined);
  const vgrain = vertical ? grainPaths(seed, y, x, h, w, ppi) : [];
  return (
    <g opacity={opacity}>
      <path d={top} fill={vertical ? `url(#${id}-end)` : `url(#${id}-top)`} />
      {topGlow && topGlowO > 0 && <path d={top} fill={topGlow} opacity={topGlowO} />}
      {!hideSide && <path d={side} fill={vertical ? `url(#${id}-side)` : `url(#${id}-end)`} />}
      {!vertical && !hideSide && (
        <g opacity={0.45} fill="none" stroke="#8a5229" strokeWidth={1.2}>
          <path d={`M${x + w + ex + dx * 0.15},${y + ey + h + dy * 0.15} q${dx * 0.5},${-h * 0.6} ${dx * 0.9},${-h * 0.95 + dy * 0.1}`} />
          <path d={`M${x + w + ex + dx * 0.45},${y + ey + h + dy * 0.45} q${dx * 0.25},${-h * 0.35} ${dx * 0.5},${-h * 0.6}`} />
        </g>
      )}
      <path d={front} fill={vertical ? `url(#${id}-faceV)` : `url(#${id}-face)`} />
      {grain.map((g, i) => (
        <path key={i} d={g.d} fill="none" stroke="#5e3218" strokeWidth={g.w} opacity={g.o} />
      ))}
      {vgrain.map((g, i) => (
        <path key={i} d={g.d} transform={`matrix(0,1,1,0,0,0)`} fill="none" stroke="#5e3218" strokeWidth={g.w} opacity={g.o} />
      ))}
      {frontGlow && frontGlowO > 0 && <path d={front} fill={frontGlow} opacity={frontGlowO} />}
      {outline && <path d={front} fill="none" stroke={outline} strokeWidth={outlineW} strokeLinejoin="round" />}
      {label && (
        <Label x={x + w / 2 + ex * 0.5} y={y + h / 2 + labelSize * 0.36} size={labelSize} weight={800} color={labelColor}>
          {label}
        </Label>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Words on the stage: a dark halo behind each letter keeps them readable on wood and on the dark.
// ---------------------------------------------------------------------------------------------------------------
export function Label({
  x,
  y,
  size = 28,
  color = INK,
  weight = 650,
  anchor = 'middle',
  opacity = 1,
  halo = true,
  children,
  rotate,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  halo?: boolean;
  children: ReactNode;
  rotate?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={FONT}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      stroke={halo ? 'rgba(12,8,4,0.7)' : 'none'}
      strokeWidth={halo ? Math.max(3, size * 0.14) : 0}
      paintOrder="stroke"
      strokeLinejoin="round"
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
    >
      {children}
    </text>
  );
}

/** A dimension line with end ticks. */
export function Dim({ x1, y1, x2, y2, color = INK, opacity = 1, w = 2.5, tick = 10 }: { x1: number; y1: number; x2: number; y2: number; color?: string; opacity?: number; w?: number; tick?: number }) {
  if (opacity <= 0.001) return null;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(a) * tick;
  const ny = Math.cos(a) * tick;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={w} strokeLinecap="round">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <line x1={x1 - nx} y1={y1 - ny} x2={x1 + nx} y2={y1 + ny} />
      <line x1={x2 - nx} y1={y2 - ny} x2={x2 + nx} y2={y2 + ny} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A screw, pointing down, its head's top at (x, y). `turn` scrolls the thread so it looks driven.
// ---------------------------------------------------------------------------------------------------------------
export function Screw({ id, x, y, len, d = 14, turn = 0, opacity = 1, angle = 0 }: { id: string; x: number; y: number; len: number; d?: number; turn?: number; opacity?: number; angle?: number }) {
  if (opacity <= 0.001) return null;
  const headH = d * 0.45;
  const headW = d * 1.9;
  const tip = d * 1.1;
  const shank = Math.max(0, len - headH - tip);
  const pitch = d * 0.55;
  const threads: ReactNode[] = [];
  const off = ((turn % 1) + 1) % 1;
  for (let i = -1; i * pitch < shank + tip * 0.6; i++) {
    const yy = y + headH + pitch * (i + off);
    if (yy < y + headH || yy > y + headH + shank + tip * 0.6) continue;
    const taper = yy > y + headH + shank ? 1 - (yy - y - headH - shank) / tip : 1;
    threads.push(<line key={i} x1={x - (d / 2 + 2) * taper} y1={yy} x2={x + (d / 2 + 2) * taper} y2={yy + pitch * 0.5} stroke="#5a6068" strokeWidth={1.6} />);
  }
  return (
    <g opacity={opacity} transform={angle ? `rotate(${angle} ${x} ${y})` : undefined}>
      <path d={`M${x - d / 2},${y + headH}h${d}v${shank}L${x},${y + headH + shank + tip}L${x - d / 2},${y + headH + shank}Z`} fill={`url(#${id}-steel)`} />
      {threads}
      <path d={`M${x - headW / 2},${y + headH}Q${x - headW / 2},${y} ${x},${y}Q${x + headW / 2},${y} ${x + headW / 2},${y + headH}Z`} fill={`url(#${id}-steelH)`} />
    </g>
  );
}

/** A screw head seen end-on, with its cross slot. */
export function ScrewHead({ id, x, y, r, turn = 0, opacity = 1 }: { id: string; x: number; y: number; r: number; turn?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const a = turn * 360;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r + 3} fill="#3a2414" opacity={0.6} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-steelH)`} />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#5d636a" strokeWidth={2} />
      <g transform={`rotate(${a} ${x} ${y})`} stroke="#3c4148" strokeWidth={r * 0.18} strokeLinecap="round">
        <line x1={x - r * 0.55} y1={y} x2={x + r * 0.55} y2={y} />
        <line x1={x} y1={y - r * 0.55} x2={x} y2={y + r * 0.55} />
      </g>
    </g>
  );
}

/** A dowel seen end-on: a tan disc with growth rings. */
export function DowelEnd({ id, x, y, r, opacity = 1, rings = false }: { id: string; x: number; y: number; r: number; opacity?: number; rings?: boolean }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-dowelEnd)`} />
      {(r > 10 || rings) && (
        <g fill="none" stroke="#a87a4a" strokeWidth={Math.max(0.8, r * 0.03)} opacity={0.55}>
          <circle cx={x + r * 0.15} cy={y + r * 0.1} r={r * 0.3} />
          <circle cx={x + r * 0.12} cy={y + r * 0.08} r={r * 0.55} />
          <circle cx={x + r * 0.08} cy={y + r * 0.05} r={r * 0.8} />
        </g>
      )}
      <circle cx={x} cy={y} r={r} fill="none" stroke="#8a6238" strokeWidth={Math.max(1, r * 0.05)} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// An F-clamp, standing upright: its jaws close on (x, yTop) and (x, yBot); the bar runs on the `side` (−1 left,
// +1 right). `open` lifts the top jaw away by that many pixels.
// ---------------------------------------------------------------------------------------------------------------
export function Clamp({ id, x, yTop, yBot, side = -1, open = 0, reach = 46, opacity = 1, scale = 1 }: { id: string; x: number; yTop: number; yBot: number; side?: number; open?: number; reach?: number; opacity?: number; scale?: number }) {
  if (opacity <= 0.001) return null;
  const s = scale;
  const barX = x + side * reach * s;
  const top = yTop - open;
  const jawW = (reach + 14) * s;
  const jx = side < 0 ? barX - 6 * s : x - 14 * s;
  const bw = 12 * s;
  return (
    <g opacity={opacity}>
      {/* bar */}
      <rect x={barX - bw / 2} y={top - 44 * s} width={bw} height={yBot - top + 74 * s} rx={3} fill={`url(#${id}-steel)`} />
      {/* fixed bottom jaw */}
      <rect x={jx} y={yBot} width={jawW} height={16 * s} rx={4} fill="#3b4049" stroke="#20242a" strokeWidth={1.5} />
      <rect x={x - 12 * s} y={yBot} width={24 * s} height={6 * s} rx={2} fill="#d2d6db" />
      {/* sliding top jaw */}
      <rect x={jx} y={top - 16 * s} width={jawW} height={16 * s} rx={4} fill="#3b4049" stroke="#20242a" strokeWidth={1.5} />
      <rect x={x - 12 * s} y={top - 6 * s} width={24 * s} height={6 * s} rx={2} fill="#d2d6db" />
      {/* screw and handle */}
      <rect x={x - 3 * s} y={top - 46 * s} width={6 * s} height={30 * s} fill={`url(#${id}-steel)`} />
      <rect x={x - 9 * s} y={top - 70 * s} width={18 * s} height={26 * s} rx={8 * s} fill="#2c2f35" stroke="#555b64" strokeWidth={1.5} />
    </g>
  );
}

/** A spirit level lying with its bottom edge at y, centred on x. `bubble` −1..1 moves the bubble. */
export function Level({ x, y, w = 300, bubble = 0, opacity = 1, angle = 0 }: { x: number; y: number; w?: number; bubble?: number; opacity?: number; angle?: number }) {
  if (opacity <= 0.001) return null;
  const h = 34;
  const vw = 74;
  const bx = x + bubble * (vw / 2 - 12);
  const off = Math.abs(bubble) > 0.3;
  return (
    <g opacity={opacity} transform={angle ? `rotate(${angle} ${x} ${y})` : undefined}>
      <rect x={x - w / 2} y={y - h} width={w} height={h} rx={5} fill="#c9ced4" stroke="#7d848c" strokeWidth={2} />
      <rect x={x - w / 2} y={y - h} width={w} height={8} rx={4} fill="#eef1f4" opacity={0.7} />
      <rect x={x - w / 2 + 4} y={y - h + 4} width={26} height={h - 8} rx={4} fill="#d9a032" />
      <rect x={x + w / 2 - 30} y={y - h + 4} width={26} height={h - 8} rx={4} fill="#d9a032" />
      <rect x={x - vw / 2} y={y - h + 7} width={vw} height={h - 14} rx={10} fill="#bfe6a0" stroke="#5e7d47" strokeWidth={2} />
      <line x1={x - 13} y1={y - h + 7} x2={x - 13} y2={y - 7} stroke="#2c3a22" strokeWidth={2} />
      <line x1={x + 13} y1={y - h + 7} x2={x + 13} y2={y - 7} stroke="#2c3a22" strokeWidth={2} />
      <ellipse cx={bx} cy={y - h / 2} rx={10} ry={7} fill={off ? '#fff6d6' : '#f6fff0'} stroke={off ? BAD : '#5e7d47'} strokeWidth={2} />
    </g>
  );
}

/** A glue bottle, standing, its nozzle up. */
export function GlueBottle({ x, y, s = 1, opacity = 1, angle = 0 }: { x: number; y: number; s?: number; opacity?: number; angle?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`}>
      <path d="M-30,0 h60 v-90 q0,-14 -14,-18 h-32 q-14,4 -14,18 Z" fill="#f2ead2" stroke="#b7ab86" strokeWidth={2} />
      <rect x={-30} y={-70} width={60} height={34} fill={GLUE} />
      <path d="M-10,-108 h20 l-4,-26 h-12 Z" fill="#e85d3a" />
      <path d="M-3,-134 h6 l-2,-16 h-2 Z" fill="#e85d3a" />
    </g>
  );
}

/** A red cross over something. */
export function Cross({ x, y, r, opacity = 1, color = BAD }: { x: number; y: number; r: number; opacity?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={Math.max(6, r * 0.14)} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x + r} y2={y + r} />
      <line x1={x + r} y1={y - r} x2={x - r} y2={y + r} />
    </g>
  );
}

/** A clock dial: hand at `hours` of `of` (24 or 60 for minutes). */
export function Dial({ x, y, r, value, of, ticks, opacity = 1, color = INK, fill = 'rgba(20,14,8,0.82)', marks = [] }: { x: number; y: number; r: number; value: number; of: number; ticks: number; opacity?: number; color?: string; fill?: string; marks?: { at: number; color: string; o: number }[] }) {
  if (opacity <= 0.001) return null;
  const a = (v: number) => (v / of) * Math.PI * 2 - Math.PI / 2;
  const sweep = clamp(value / of, 0, 0.9999);
  const large = sweep > 0.5 ? 1 : 0;
  const ea = a(value);
  const arc = sweep > 0.001 ? `M${x},${y}L${x},${y - r * 0.86}A${r * 0.86},${r * 0.86} 0 ${large} 1 ${x + Math.cos(ea) * r * 0.86},${y + Math.sin(ea) * r * 0.86}Z` : '';
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={color} strokeWidth={4} />
      {arc && <path d={arc} fill={color} opacity={0.18} />}
      {Array.from({ length: ticks }, (_, i) => {
        const t = a((i / ticks) * of);
        const big = i % (ticks / 4) === 0;
        return <line key={i} x1={x + Math.cos(t) * r * (big ? 0.78 : 0.86)} y1={y + Math.sin(t) * r * (big ? 0.78 : 0.86)} x2={x + Math.cos(t) * r * 0.95} y2={y + Math.sin(t) * r * 0.95} stroke={color} strokeWidth={big ? 4 : 2} opacity={big ? 0.9 : 0.5} />;
      })}
      {marks.map((m, i) =>
        m.o > 0 ? <line key={`m${i}`} x1={x + Math.cos(a(m.at)) * r * 0.5} y1={y + Math.sin(a(m.at)) * r * 0.5} x2={x + Math.cos(a(m.at)) * r * 1.08} y2={y + Math.sin(a(m.at)) * r * 1.08} stroke={m.color} strokeWidth={5} opacity={m.o} strokeLinecap="round" /> : null,
      )}
      <line x1={x} y1={y} x2={x + Math.cos(ea) * r * 0.8} y2={y + Math.sin(ea) * r * 0.8} stroke={color} strokeWidth={6} strokeLinecap="round" />
      <circle cx={x} cy={y} r={8} fill={color} />
    </g>
  );
}

/** A padlock; `shut` 0 is open, 1 closed. */
export function Padlock({ x, y, s = 1, shut, opacity = 1, color = STEEL }: { x: number; y: number; s?: number; shut: number; opacity?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  const lift = (1 - shut) * 22;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M-20,${-20 - lift} v-18 a20,20 0 0 1 40,0 v${18 + lift * (1 - shut)}`} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" transform={shut < 1 ? `rotate(${-(1 - shut) * 25} 20 ${-20})` : undefined} />
      <rect x={-34} y={-22} width={68} height={56} rx={10} fill="#c9a24a" stroke="#7a5f22" strokeWidth={2.5} />
      <circle cx={0} cy={2} r={7} fill="#3a2c10" />
      <rect x={-3} y={2} width={6} height={16} rx={2} fill="#3a2c10" />
    </g>
  );
}

/** A soft dark cloud with falling rain; `rain` 0..1 scrolls the drops. */
export function RainCloud({ x, y, s = 1, rain = 0, opacity = 1 }: { x: number; y: number; s?: number; rain?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const drops: ReactNode[] = [];
  for (let i = 0; i < 9; i++) {
    const dx = -80 + i * 20;
    const ph = (rain * 3 + hash(i) ) % 1;
    const dy = 20 + ph * 110;
    drops.push(<line key={i} x1={dx} y1={dy} x2={dx - 5} y2={dy + 16} stroke="#9cc4e8" strokeWidth={3} strokeLinecap="round" opacity={0.85 * (1 - ph)} />);
  }
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      {drops}
      <g fill="#5b6675">
        <circle cx={-50} cy={0} r={34} />
        <circle cx={0} cy={-18} r={46} />
        <circle cx={52} cy={0} r={32} />
        <rect x={-84} y={0} width={168} height={30} rx={15} />
      </g>
      <g fill="#7a8696" opacity={0.6}>
        <circle cx={-8} cy={-28} r={30} />
      </g>
    </g>
  );
}

/** An orbital / belt sander seen from the side, its pad on y. */
export function Sander({ x, y, w = 170, belt = false, run = 0, opacity = 1 }: { x: number; y: number; w?: number; belt?: boolean; run?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const wob = belt ? 0 : Math.sin(run * 60) * 2;
  return (
    <g opacity={opacity} transform={`translate(${x + wob} ${y})`}>
      {belt ? (
        <>
          <rect x={-w / 2} y={-34} width={w} height={34} rx={17} fill="#2f3238" stroke="#5d636a" strokeWidth={2} />
          <rect x={-w / 2 + 6} y={-6} width={w - 12} height={6} fill="#6d5a3a" />
          <circle cx={-w / 2 + 17} cy={-17} r={12} fill="#555b64" />
          <circle cx={w / 2 - 17} cy={-17} r={12} fill="#555b64" />
          <path d={`M${-w / 2 + 30},-34 q${w * 0.2},-46 ${w * 0.55},-40 l10,6 q-30,0 -40,34 Z`} fill="#c8553a" />
          <rect x={-w / 4} y={-56} width={w / 2} height={22} rx={6} fill="#c8553a" />
        </>
      ) : (
        <>
          <rect x={-w / 2} y={-14} width={w} height={14} rx={4} fill="#3b4049" />
          <path d={`M${-w / 2 + 10},-14 q0,-60 ${w / 2 - 10},-64 q${w / 2 - 10},4 ${w / 2 - 10},64 Z`} fill="#2f7a9a" />
          <ellipse cx={0} cy={-80} rx={30} ry={12} fill="#24596f" />
        </>
      )}
    </g>
  );
}

/** A wine glass, its foot at (x, y). */
export function WineGlass({ x, y, s = 1, opacity = 1, tilt = 0 }: { x: number; y: number; s?: number; opacity?: number; tilt?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      <ellipse cx={0} cy={-2} rx={22} ry={5} fill="rgba(230,240,250,0.55)" stroke="#e6edf6" strokeWidth={2} />
      <line x1={0} y1={-2} x2={0} y2={-44} stroke="#e6edf6" strokeWidth={3} />
      <path d="M-24,-96 q0,44 24,52 q24,-8 24,-52 Z" fill="rgba(230,240,250,0.18)" stroke="#e6edf6" strokeWidth={2.5} />
      <path d="M-21,-76 q2,26 21,32 q19,-6 21,-32 Z" fill="#8e1f3a" />
    </g>
  );
}

/** Sawdust drifting in the light: `t` in seconds, nothing else moves them. */
export function Motes({ t, n = 18, x0 = 80, x1 = 1200, y0 = 60, y1 = 560, opacity = 1 }: { t: number; n?: number; x0?: number; x1?: number; y0?: number; y1?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const els: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const sp = 6 + hash(i * 3 + 1) * 10;
    const h = y1 - y0;
    const yy = y1 - ((hash(i * 3 + 2) * h + t * sp) % h);
    const xx = x0 + hash(i * 3 + 3) * (x1 - x0) + Math.sin(t * 0.4 + i) * 14;
    const r = 1.2 + hash(i * 5) * 1.8;
    const fade = Math.sin(((yy - y0) / h) * Math.PI);
    els.push(<circle key={i} cx={xx} cy={yy} r={r} fill="#ffe2b8" opacity={0.35 * fade} />);
  }
  return <g opacity={opacity}>{els}</g>;
}

// Awakening Static Worlds: the recurring cast. The World (a steel-blue block with a frost edge and a padlock),
// the Membrane (a translucent red ring with port dots), the Learner (an amber circle with one eye), the Action
// (a white square), the Observation (a cyan dot) and the Verifier (a green stamp with a check). Every chapter
// draws them from here, so each keeps one shape, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette (look.cast in the plan). Red is the layer we add, blue the frozen original, green the trusted verdict.
// ---------------------------------------------------------------------------
export const WORLD = '#5b7c99';
export const WORLD_LIT = '#9cc0de'; // blue text on the dark
export const FROST = '#dcefff';
export const RED = '#d6202b';
export const RED_LIT = '#ff5a61'; // red strokes and text that must read on the dark
export const AMBER = '#f2b134';
export const ACT = '#f4f4f6';
export const OBS = '#35c4e0';
export const GREEN = '#2fb36d';
export const GREEN_LIT = '#4ade80';
/** trouble: a failed attempt, a broken candidate. Never the membrane's red. */
export const FAIL = '#ff7ab6';
/** the original environments in result charts */
export const GREY = '#8a97aa';
/** the harness agent, the model that writes layers (chapter 4) */
export const AGENT = '#b79cff';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';
export const ID = 'envharness-adaptive-worlds';

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** progress of item i of n, from one channel running 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread) - i, 0, 1);
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
/** 0 → 1 between a and b */
export const span = (v: number, a: number, b: number): number => clamp((v - a) / (b - a));
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = clamp(u);
  return `#${pa.map((v, k) => Math.round(v + (pb[k] - v) * c).toString(16).padStart(2, '0')).join('')}`;
};
/** the first part of a string, from a 0..1 progress */
export const typed = (s: string, u: number): string => {
  const a = Array.from(s);
  return a.slice(0, Math.round(clamp(u) * a.length)).join('');
};
/** a point along a quadratic curve */
export const quad = (
  a: [number, number],
  c: [number, number],
  b: [number, number],
  u: number,
): [number, number] => {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
};

/** A rounded rectangle as a path that starts at the middle of its left side and runs clockwise, so a
 *  pathLength-1 dash draws it from the side that faces the learner. */
export function roundedPath(cx: number, cy: number, w: number, h: number, r: number): string {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  const rr = Math.min(r, w / 2, h / 2);
  return [
    `M${x0} ${cy}`,
    `L${x0} ${y0 + rr}`,
    `A${rr} ${rr} 0 0 1 ${x0 + rr} ${y0}`,
    `L${x1 - rr} ${y0}`,
    `A${rr} ${rr} 0 0 1 ${x1} ${y0 + rr}`,
    `L${x1} ${y1 - rr}`,
    `A${rr} ${rr} 0 0 1 ${x1 - rr} ${y1}`,
    `L${x0 + rr} ${y1}`,
    `A${rr} ${rr} 0 0 1 ${x0} ${y1 - rr}`,
    'Z',
  ].join(' ');
}

// ---------------------------------------------------------------------------
// Text with a dark halo so it reads on any of the reader's backgrounds.
// ---------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  halo = true,
  italic = false,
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
  halo?: boolean;
  italic?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      style={halo ? { paintOrder: 'stroke', stroke: HALO, strokeWidth: size * 0.2, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** A soft round glow made of a few translucent circles. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} pointerEvents="none">
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.05} />
      <circle cx={x} cy={y} r={r * 0.72} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.46} fill={color} opacity={0.12} />
    </g>
  );
}

/** Shared gradients. Same ids and content in every chapter. */
export function CastDefs() {
  return (
    <defs>
      <linearGradient id={`${ID}-world`} x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#7c9dbb" />
        <stop offset="0.55" stopColor="#557590" />
        <stop offset="1" stopColor="#34506a" />
      </linearGradient>
      <linearGradient id={`${ID}-world-side`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#22344a" />
        <stop offset="1" stopColor="#121d2a" />
      </linearGradient>
      <radialGradient id={`${ID}-learner`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#ffe3a3" />
        <stop offset="0.45" stopColor="#f2b134" />
        <stop offset="1" stopColor="#a86a0c" />
      </radialGradient>
      <radialGradient id={`${ID}-verifier`} cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#7ae6a6" />
        <stop offset="0.5" stopColor="#2fb36d" />
        <stop offset="1" stopColor="#13643a" />
      </radialGradient>
      <radialGradient id={`${ID}-fail`} cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffc2dd" />
        <stop offset="0.5" stopColor="#ff7ab6" />
        <stop offset="1" stopColor="#9b2f63" />
      </radialGradient>
      <radialGradient id={`${ID}-obs`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#c8f5ff" />
        <stop offset="0.5" stopColor="#35c4e0" />
        <stop offset="1" stopColor="#146a80" />
      </radialGradient>
    </defs>
  );
}

// ---------------------------------------------------------------------------
// The World: a steel-blue block with thickness, a rim of light and a texture of rule tiles.
// ---------------------------------------------------------------------------
const TILE_SEED = Array.from({ length: 144 }, (_, i) => {
  const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
});

export function World({
  cx,
  cy,
  size,
  h,
  frost = 0,
  lock = 0,
  dim = 0,
  shimmer = 0,
  opacity = 1,
  tiles = true,
  children,
}: {
  cx: number;
  cy: number;
  size: number;
  /** height, if it is not square */
  h?: number;
  frost?: number;
  lock?: number;
  dim?: number;
  /** a slow 0..∞ phase that makes the tiles breathe */
  shimmer?: number;
  opacity?: number;
  tiles?: boolean;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const w = size;
  const hh = h ?? size;
  const x0 = cx - w / 2;
  const y0 = cy - hh / 2;
  const r = Math.min(w, hh) * 0.13;
  const depth = Math.min(w, hh) * 0.035;
  const n = 8;
  const cell = (w - 2 * r * 0.6) / n;
  const rows = Math.max(1, Math.round((hh - 2 * r * 0.6) / cell));
  const tx0 = cx - (cell * n) / 2;
  const ty0 = cy - (cell * rows) / 2;
  return (
    <g opacity={opacity}>
      {/* thickness */}
      <rect x={x0 + depth} y={y0 + depth * 1.3} width={w} height={hh} rx={r} fill={`url(#${ID}-world-side)`} />
      <rect x={x0} y={y0} width={w} height={hh} rx={r} fill={`url(#${ID}-world)`} />
      {/* the frozen rules: a texture of tiles */}
      {tiles &&
        Array.from({ length: n * rows }, (_, i) => {
          const col = i % n;
          const row = Math.floor(i / n);
          const seed = TILE_SEED[i % TILE_SEED.length];
          const a = 0.1 + 0.16 * seed + 0.07 * Math.sin(shimmer * 2.2 + seed * 9 + col * 0.6 - row * 0.4);
          return (
            <rect
              key={i}
              x={tx0 + col * cell + cell * 0.16}
              y={ty0 + row * cell + cell * 0.16}
              width={cell * 0.68}
              height={cell * 0.68}
              rx={cell * 0.14}
              fill="#d8ecff"
              opacity={a}
            />
          );
        })}
      {children}
      {/* rim of light along the top and left */}
      <path
        d={`M${x0 + 2} ${y0 + hh - r} L${x0 + 2} ${y0 + r} A${r - 2} ${r - 2} 0 0 1 ${x0 + r} ${y0 + 2} L${x0 + w - r} ${y0 + 2}`}
        fill="none"
        stroke="#e6f3ff"
        strokeWidth={2.2}
        opacity={0.5}
        strokeLinecap="round"
      />
      {dim > 0.01 && <rect x={x0} y={y0} width={w} height={hh} rx={r} fill="#0b1018" opacity={dim * 0.55} />}
      {frost > 0.01 && <Frost x0={x0} y0={y0} w={w} h={hh} r={r} u={frost} />}
      {lock > 0.01 && <Padlock x={x0 + w - r * 0.95} y={y0 + r * 0.95} s={Math.min(w, hh) * 0.1} opacity={lock} />}
    </g>
  );
}

function Frost({ x0, y0, w, h, r, u }: { x0: number; y0: number; w: number; h: number; r: number; u: number }) {
  const corners: [number, number, number][] = [
    [x0 + r * 0.45, y0 + r * 0.45, 0],
    [x0 + w - r * 0.45, y0 + h - r * 0.45, 2],
    [x0 + r * 0.45, y0 + h - r * 0.45, 1],
  ];
  return (
    <g opacity={clamp(u)}>
      <rect x={x0} y={y0} width={w} height={h} rx={r} fill="none" stroke={FROST} strokeWidth={7} opacity={0.35} />
      <rect x={x0 + 3} y={y0 + 3} width={w - 6} height={h - 6} rx={r - 3} fill="none" stroke={FROST} strokeWidth={1.6} opacity={0.9} />
      {corners.map(([x, y, k]) => {
        const L = 9 + 7 * clamp(u * 1.4 - 0.2);
        return (
          <g key={k} stroke={FROST} strokeWidth={1.6} strokeLinecap="round" opacity={0.85}>
            {[0, 60, 120].map((a) => {
              const rad = ((a + k * 15) * Math.PI) / 180;
              return (
                <line key={a} x1={x - Math.cos(rad) * L} y1={y - Math.sin(rad) * L} x2={x + Math.cos(rad) * L} y2={y + Math.sin(rad) * L} />
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

export function Padlock({ x, y, s, opacity = 1, color = FROST }: { x: number; y: number; s: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y})`}>
      <path
        d={`M${-s * 0.32} ${-s * 0.05} L${-s * 0.32} ${-s * 0.38} A${s * 0.32} ${s * 0.32} 0 0 1 ${s * 0.32} ${-s * 0.38} L${s * 0.32} ${-s * 0.05}`}
        fill="none"
        stroke={color}
        strokeWidth={s * 0.14}
      />
      <rect x={-s * 0.5} y={-s * 0.08} width={s} height={s * 0.78} rx={s * 0.14} fill={color} />
      <circle cx={0} cy={s * 0.25} r={s * 0.1} fill="#2a3e54" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The Membrane: a translucent red band hugging the world, with port dots. `draw` grows it around.
// ---------------------------------------------------------------------------
export function Membrane({
  cx,
  cy,
  w,
  h,
  r,
  draw = 1,
  opacity = 1,
  band = 22,
  glow = 0,
  edge = 0,
  id,
}: {
  cx: number;
  cy: number;
  /** outer size of the band's centre line */
  w: number;
  h: number;
  r: number;
  draw?: number;
  opacity?: number;
  band?: number;
  /** 0..1: the whole rim glows */
  glow?: number;
  /** 0..1: a bright arc on the side facing the learner */
  edge?: number;
  id: string;
}) {
  if (opacity <= 0.01 || draw <= 0.001) return null;
  const d = roundedPath(cx, cy, w, h, r);
  const dash = draw >= 0.999 ? undefined : `${draw} 1`;
  const fill = clamp((draw - 0.85) / 0.15);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <path d={d} fill="none" stroke={RED_LIT} strokeWidth={band + 26} opacity={0.1 * glow} strokeLinejoin="round" />
      )}
      <path d={d} fill="none" stroke={RED} strokeWidth={band} opacity={0.3 + 0.12 * glow} pathLength={1} strokeDasharray={dash} strokeLinejoin="round" />
      <path
        d={roundedPath(cx, cy, w - band, h - band, Math.max(4, r - band / 2))}
        fill="none"
        stroke={RED_LIT}
        strokeWidth={1.6}
        opacity={0.8 * fill}
      />
      <path
        d={roundedPath(cx, cy, w + band, h + band, r + band / 2)}
        fill="none"
        stroke={RED_LIT}
        strokeWidth={2.4}
        opacity={0.95}
        pathLength={1}
        strokeDasharray={dash}
      />
      {edge > 0.01 && (
        <path
          d={`M${cx - w / 2 - band / 2} ${cy + h / 2 - r} L${cx - w / 2 - band / 2} ${cy - h / 2 + r}`}
          stroke={RED_LIT}
          strokeWidth={26}
          strokeLinecap="round"
          opacity={0.3 * edge}
        />
      )}
      {edge > 0.01 && (
        <path
          d={`M${cx - w / 2 - band / 2} ${cy + h / 2 - r} L${cx - w / 2 - band / 2} ${cy - h / 2 + r}`}
          stroke="#ffd0d2"
          strokeWidth={7}
          strokeLinecap="round"
          opacity={edge}
          key={id}
        />
      )}
    </g>
  );
}

/** A port on the membrane's rim. `lit` 0..1 */
export function Port({ x, y, lit = 0, opacity = 1, r = 8 }: { x: number; y: number; lit?: number; opacity?: number; r?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <circle cx={x} cy={y} r={r * 2.6} fill={RED_LIT} opacity={0.18 * lit} />}
      <circle cx={x} cy={y} r={r} fill={mixHex('#5a1216', '#ffd3d5', lit)} stroke={RED_LIT} strokeWidth={2} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The Learner: an amber circle with one eye, looking right toward the world.
// ---------------------------------------------------------------------------
export function Learner({
  x,
  y,
  r,
  glow = 0.4,
  eye = 1,
  opacity = 1,
  look = 1,
}: {
  x: number;
  y: number;
  r: number;
  glow?: number;
  /** 1 open, 0 closed */
  eye?: number;
  opacity?: number;
  /** -1 looks left, 1 looks right */
  look?: number;
}) {
  if (opacity <= 0.01) return null;
  const ex = x + r * 0.38 * look;
  const ey = y - r * 0.12;
  const er = r * 0.16;
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y} r={r * (1.5 + 0.8 * glow)} color={AMBER} opacity={0.5 + 0.8 * glow} />
      <circle cx={x} cy={y} r={r} fill={`url(#${ID}-learner)`} />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#ffe0a0" strokeWidth={1.5} opacity={0.6} />
      {eye > 0.15 ? (
        <ellipse cx={ex} cy={ey} rx={er} ry={er * clamp(eye)} fill="#2a1a04" />
      ) : (
        <line x1={ex - er} y1={ey} x2={ex + er} y2={ey} stroke="#2a1a04" strokeWidth={er * 0.5} strokeLinecap="round" />
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Tokens. Action: a white square. Observation: a cyan dot.
// ---------------------------------------------------------------------------
export function ActionToken({
  x,
  y,
  s = 22,
  opacity = 1,
  morph = 0,
  rot = 0,
}: {
  x: number;
  y: number;
  s?: number;
  opacity?: number;
  /** 0 square → 1 a diamond: the same move, reshaped by the membrane */
  morph?: number;
  rot?: number;
}) {
  if (opacity <= 0.01) return null;
  const m = clamp(morph);
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${rot + 45 * m})`}>
      <rect x={-s / 2 + 2} y={-s / 2 + 3} width={s} height={s} rx={s * 0.16} fill="#000" opacity={0.35} />
      <rect
        x={-s / 2}
        y={-s / 2}
        width={s}
        height={s}
        rx={s * (0.16 + 0.1 * m)}
        fill={ACT}
        stroke={m > 0.02 ? RED_LIT : 'none'}
        strokeWidth={2.5 * m}
      />
    </g>
  );
}

export function ObsToken({
  x,
  y,
  r = 12,
  opacity = 1,
  trim = 0,
}: {
  x: number;
  y: number;
  r?: number;
  opacity?: number;
  /** 0 whole → 1 trimmed: the membrane cut part of it away */
  trim?: number;
}) {
  if (opacity <= 0.01) return null;
  const rr = r * (1 - 0.3 * clamp(trim));
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={rr * 1.9} fill={OBS} opacity={0.14} />
      <circle cx={x} cy={y} r={rr} fill={`url(#${ID}-obs)`} stroke={trim > 0.02 ? RED_LIT : 'none'} strokeWidth={2.5 * clamp(trim)} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The Verifier: a green round stamp with a check mark. `fail` turns it into a cross on the trouble colour.
// ---------------------------------------------------------------------------
export function Verifier({
  x,
  y,
  r,
  lit = 1,
  fail = 0,
  opacity = 1,
  lock = 0,
}: {
  x: number;
  y: number;
  r: number;
  /** 0 dark, 1 lit */
  lit?: number;
  fail?: number;
  opacity?: number;
  lock?: number;
}) {
  if (opacity <= 0.01) return null;
  const f = clamp(fail);
  const L = clamp(lit);
  const col = f > 0.5 ? FAIL : GREEN_LIT;
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y} r={r * 2.4} color={col} opacity={L} />
      <circle cx={x} cy={y} r={r} fill={`url(#${ID}-${f > 0.5 ? 'fail' : 'verifier'})`} opacity={0.35 + 0.65 * L} />
      <circle cx={x} cy={y} r={r * 0.8} fill="none" stroke="#eafff2" strokeWidth={1.6} strokeDasharray="3 4" opacity={0.6} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={col} strokeWidth={2.4} />
      {f > 0.5 ? (
        <path
          d={`M${x - r * 0.32} ${y - r * 0.32} L${x + r * 0.32} ${y + r * 0.32} M${x + r * 0.32} ${y - r * 0.32} L${x - r * 0.32} ${y + r * 0.32}`}
          stroke="#2a0718"
          strokeWidth={r * 0.17}
          strokeLinecap="round"
        />
      ) : (
        <path
          d={`M${x - r * 0.4} ${y + r * 0.02} L${x - r * 0.1} ${y + r * 0.32} L${x + r * 0.42} ${y - r * 0.3}`}
          fill="none"
          stroke="#06301a"
          strokeWidth={r * 0.17}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.4 + 0.6 * L}
        />
      )}
      {lock > 0.01 && <Padlock x={x + r * 0.78} y={y - r * 0.72} s={r * 0.42} opacity={lock} color="#c9f7da" />}
    </g>
  );
}

/** A small pill with a word in it: a benchmark chip, a tag. */
export function Chip({
  x,
  y,
  text,
  size = 22,
  color = INK,
  stroke = WORLD_LIT,
  fill = '#142233',
  opacity = 1,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  stroke?: string;
  fill?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.56 + size * 1.1;
  const h = size * 1.6;
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={opacity}>
      <rect x={left} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={stroke} strokeWidth={2} />
      <text x={left + w / 2} y={y + size * 0.36} fontSize={size} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={color}>
        {text}
      </text>
    </g>
  );
}

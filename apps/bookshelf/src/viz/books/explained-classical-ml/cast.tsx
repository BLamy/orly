// Classical ML: the recurring cast.
// Blue is always one class, amber always the other. A white ring with a ? is always the new question.
// A thick white edge is always the boundary where the answer flips. The pale-blue number in the top right
// corner is the scoreboard (k, bits, rounds, mistakes). Green always means right, rose always means wrong.
import { contours, geoPath, geoTransform } from 'd3';
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
// The plan's class blue (#41607f) is the shaded side of every blue dot and the paint of the blue field;
// the lit body is a lighter step of the same hue so a dot still reads on a near-black stage.
export const BLUE = '#5b8bc2';
export const BLUE_LIT = '#b4d3f2';
export const BLUE_DEEP = '#41607f';
export const AMBER = '#e0a030';
export const AMBER_LIT = '#ffe0a0';
export const AMBER_DEEP = '#8a5c12';
export const GREY = '#8c97a8';
export const GREY_LIT = '#dfe5ee';
export const GREY_DEEP = '#4a5363';
export const RING = '#ffffff';
export const EDGE = '#f2f2f2';
export const SCORE = '#9fc4e8';
export const RIGHT = '#34d399';
export const WRONG = '#fb7185';
export const VIOLET = '#a78bfa';
export const TEALC = '#2dd4bf';
export const INK = colors.TEXT;
export const SOFT = '#d3deeb';
export const DIM = '#9aabc2';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

export type Cls = 'blue' | 'amber' | 'grey';
export const clsColor = (c: Cls) => (c === 'blue' ? BLUE : c === 'amber' ? AMBER : GREY);

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
/** overshooting pop for a 0..1 progress */
export const popIn = (u: number) => {
  const v = clamp01(u);
  const c = 1.9;
  return v <= 0 ? 0 : 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2);
};

export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const hexRgb = (h: string): [number, number, number] => {
  const p = parseInt(h.slice(1), 16);
  return [(p >> 16) & 255, (p >> 8) & 255, p & 255];
};

/** Rough width of a run of text, for laying pieces side by side. */
export function textWidth(text: string, size: number, weight = 600): number {
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,!|:;'.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.66;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.53;
  }
  return w * size * (weight >= 700 ? 1.04 : 1);
}

// ── shared gradients ───────────────────────────────────────────────────────
/** Put once in every chapter, with the chapter's own id prefix. */
export function CastDefs({ uid }: { uid: string }) {
  const sphere = (id: string, lit: string, body: string, deep: string) => (
    <radialGradient id={`${uid}-${id}`} cx="0.5" cy="0.5" r="0.5" fx="0.34" fy="0.3">
      <stop offset="0" stopColor={lit} />
      <stop offset="0.45" stopColor={body} />
      <stop offset="1" stopColor={deep} />
    </radialGradient>
  );
  return (
    <defs>
      {sphere('blue', BLUE_LIT, BLUE, BLUE_DEEP)}
      {sphere('amber', AMBER_LIT, AMBER, AMBER_DEEP)}
      {sphere('grey', GREY_LIT, GREY, GREY_DEEP)}
      {sphere('white', '#ffffff', '#e8eef7', '#9fb0c8')}
      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="0.4" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-vignette`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000000" stopOpacity="0.55" />
        <stop offset="1" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <pattern id={`${uid}-lattice`} width="32" height="32" patternUnits="userSpaceOnUse">
        <circle cx="16" cy="16" r="1.3" fill="#9fb4cf" fillOpacity="0.22" />
      </pattern>
    </defs>
  );
}

/** A glossy round data point. */
export function Dot({
  uid,
  x,
  y,
  r = 11,
  cls,
  opacity = 1,
  ring,
  hollow = 0,
}: {
  uid: string;
  x: number;
  y: number;
  r?: number;
  cls: Cls;
  opacity?: number;
  /** a coloured ring drawn around it */
  ring?: string;
  /** 0 = solid, 1 = only its outline (hidden from the vote) */
  hollow?: number;
}) {
  if (opacity <= 0.004 || r <= 0.2) return null;
  const col = clsColor(cls);
  return (
    <g opacity={opacity}>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={`url(#${uid}-${cls})`}
        fillOpacity={1 - hollow}
        stroke={hollow > 0 ? col : '#05070d'}
        strokeOpacity={hollow > 0 ? 0.5 + hollow * 0.5 : 0.55}
        strokeWidth={hollow > 0 ? 1.5 + hollow * 1.5 : 1.4}
      />
      {ring && <circle cx={x} cy={y} r={r + 6} fill="none" stroke={ring} strokeWidth={3.5} />}
    </g>
  );
}

/** The new question: a white ring with a ? above it; it fills with the answer's colour. */
export function QRing({
  x,
  y,
  r = 17,
  fill,
  fillU = 0,
  opacity = 1,
  mark = '?',
  markSize = 34,
}: {
  x: number;
  y: number;
  r?: number;
  fill?: string;
  fillU?: number;
  opacity?: number;
  mark?: string;
  markSize?: number;
}) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 2.4} fill="#ffffff" fillOpacity={0.07} />
      <circle cx={x} cy={y} r={r} fill="#0b111c" fillOpacity={0.75} />
      {fill && fillU > 0 && <circle cx={x} cy={y} r={r - 2} fill={fill} fillOpacity={fillU} />}
      <circle cx={x} cy={y} r={r} fill="none" stroke={RING} strokeWidth={4.5} />
      {mark && (
        <text
          x={x}
          y={y - r - 10}
          textAnchor="middle"
          fill={RING}
          fontSize={markSize}
          fontWeight={800}
          fontFamily={ui}
          stroke="#05070d"
          strokeWidth={5}
          strokeOpacity={0.6}
          paintOrder="stroke"
        >
          {mark}
        </text>
      )}
    </g>
  );
}

// ── text ───────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  text,
  size = 30,
  color = SOFT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
  halo = true,
  italic = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  halo?: boolean;
  italic?: boolean;
}) {
  if (opacity <= 0.004) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fillOpacity={opacity}
      fontSize={size}
      fontWeight={weight}
      fontFamily={family}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      stroke={halo ? '#05070d' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      strokeOpacity={halo ? 0.55 * opacity : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

/** "our own example data" and its kin: one small readable note beside the thing it describes. */
export function Note({
  x,
  y,
  text,
  opacity = 1,
  anchor = 'start',
}: {
  x: number;
  y: number;
  text: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  return <Label x={x} y={y} text={text} size={22} color={DIM} opacity={opacity} anchor={anchor} weight={500} italic />;
}

/** The one big number in the top right corner, with its name above it. */
export function Scoreboard({
  label,
  value,
  opacity = 1,
  color = SCORE,
  x = 1225,
  y = 178,
  size = 104,
  labelColor = DIM,
}: {
  label: string;
  value: string;
  opacity?: number;
  color?: string;
  x?: number;
  y?: number;
  size?: number;
  labelColor?: string;
}) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      <Label x={x} y={y - size * 0.86} text={label} size={28} color={labelColor} anchor="end" weight={600} />
      <Label x={x} y={y} text={value} size={size} color={color} anchor="end" weight={750} />
    </g>
  );
}

/** A green tick or a rose cross. */
export function Mark({ x, y, ok, size = 34, opacity = 1 }: { x: number; y: number; ok: boolean; size?: number; opacity?: number }) {
  if (opacity <= 0.004) return null;
  const s = size / 2;
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={size * 0.16}>
      {ok ? (
        <path d={`M${x - s} ${y} L${x - s * 0.25} ${y + s * 0.7} L${x + s} ${y - s * 0.75}`} stroke={RIGHT} />
      ) : (
        <path d={`M${x - s * 0.8} ${y - s * 0.8} L${x + s * 0.8} ${y + s * 0.8} M${x + s * 0.8} ${y - s * 0.8} L${x - s * 0.8} ${y + s * 0.8}`} stroke={WRONG} />
      )}
    </g>
  );
}

// ── painted two-class fields ───────────────────────────────────────────────
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

let scratch: HTMLCanvasElement | null = null;
/**
 * Paint a two-class field: values in 0..1 on a cols × rows grid (row 0 at the top), 0 = blue, 1 = amber.
 * `alpha` is the paint strength; `mask(gx, gy)` in 0..1 limits where paint has arrived.
 */
export function paintField(
  ctx: CanvasRenderingContext2D,
  values: ArrayLike<number>,
  cols: number,
  rows: number,
  rect: Rect,
  alpha: number,
  mask?: (gx: number, gy: number) => number,
  tints: { blue: string; amber: string } = { blue: BLUE_DEEP, amber: AMBER_DEEP },
) {
  if (alpha <= 0.004 || typeof document === 'undefined') return;
  if (!scratch) scratch = document.createElement('canvas');
  if (scratch.width !== cols || scratch.height !== rows) {
    scratch.width = cols;
    scratch.height = rows;
  }
  const sctx = scratch.getContext('2d');
  if (!sctx) return;
  const img = sctx.createImageData(cols, rows);
  const b = hexRgb(tints.blue);
  const a = hexRgb(tints.amber);
  for (let gy = 0; gy < rows; gy++)
    for (let gx = 0; gx < cols; gx++) {
      const i = gy * cols + gx;
      const v = values[i];
      const side = v >= 0.5 ? a : b;
      const conf = Math.min(1, Math.abs(v - 0.5) * 2);
      const m = mask ? mask(gx, gy) : 1;
      const o = i * 4;
      img.data[o] = side[0];
      img.data[o + 1] = side[1];
      img.data[o + 2] = side[2];
      img.data[o + 3] = Math.round(255 * alpha * m * (0.55 + 0.45 * conf));
    }
  sctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(scratch, rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
}

/** SVG path of the 0.5 level of a grid field (the boundary), in stage units. */
export function boundaryPath(values: ArrayLike<number>, cols: number, rows: number, rect: Rect, level = 0.5): string {
  const arr = Array.from(values);
  const sx = rect.w / cols;
  const sy = rect.h / rows;
  const proj = geoTransform({
    point(x: number, y: number) {
      this.stream.point(rect.x + x * sx, rect.y + y * sy);
    },
  });
  const [c] = contours().size([cols, rows]).thresholds([level])(arr);
  return c ? geoPath(proj)(c) ?? '' : '';
}

/** A glowing white boundary line. */
export function Boundary({
  d,
  opacity = 1,
  width = 4,
  draw = 1,
  color = EDGE,
}: {
  d: string;
  opacity?: number;
  width?: number;
  /** 0..1, how much of the line has been drawn */
  draw?: number;
  color?: string;
}) {
  if (!d || opacity <= 0.004 || draw <= 0.002) return null;
  const dash = draw < 0.999 ? { pathLength: 1, strokeDasharray: `${draw} ${1 - draw + 0.001}` } : {};
  return (
    <g opacity={opacity} fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} stroke={color} strokeOpacity={0.2} strokeWidth={width * 3.5} {...dash} />
      <path d={d} stroke={color} strokeWidth={width} {...dash} />
    </g>
  );
}

/** Wrap a group with an opacity, and draw nothing at 0. */
export function Fade({ o, children }: { o: number; children: ReactNode }) {
  if (o <= 0.004) return null;
  return <g opacity={Math.min(1, o)}>{children}</g>;
}

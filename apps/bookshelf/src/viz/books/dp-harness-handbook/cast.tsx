// The Harness Handbook: the recurring cast.
// Slate tiles are always the harness's files, laid out as one field seen in perspective.
// Amber is always "this behavior's code"; sky blue is always the Handbook; white is the planner;
// grey is the planner without the Handbook; rose always means trouble (missed, wrong).
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const SKY = '#38bdf8';
export const SKY_LIT = '#7dd3fc';
export const SKY_DEEP = '#0b3550';
export const AMBER = '#fbbf24';
export const AMBER_LIT = '#fde68a';
export const AMBER_DEEP = '#8a5a08';
export const ROSE = '#fb7185';
export const GREEN = '#34d399';
export const GREY = '#94a3b8';
export const WHITE = '#f8fafc';
export const MODEL = '#c4b5fd';
export const SLATE = '#334155';
export const INK = colors.TEXT;
export const SOFT = '#cbd5e1';
export const DIM = '#8da2be';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ─────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
/** repeatable 0..1 noise for an integer */
export const hash = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export type Pt = [number, number];
export const pts = (p: Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

// ── the harness map: one field of file tiles ────────────────────────────────
export const COLS = 30;
export const ROWS = 16;
export const PITCH = 30;
export const TILE = 23;
/** world position of a tile's centre; row 0 is the far edge */
export const tileXY = (c: number, r: number): Pt => [(c - (COLS - 1) / 2) * PITCH, (r - (ROWS - 1) / 2) * PITCH];
export const tileIndex = (c: number, r: number) => r * COLS + c;

/** The places one behavior lives: scattered across four far-apart regions. */
export const SITES: Pt[] = [
  [4, 2],
  [7, 12],
  [12, 5],
  [19, 13],
  [25, 4],
  [27, 10],
];

export interface View {
  cx: number;
  cy: number;
  s: number;
  /** 90 looks straight down; lower tilts the field away */
  elev: number;
  /** turn about the vertical, degrees */
  yaw: number;
}
export const VIEW_HOME: View = { cx: 640, cy: 334, s: 1.06, elev: 52, yaw: 0 };

export type Projector = (X: number, Y: number, Z?: number) => [number, number, number];
const F = 1500;
export function projector(v: View): Projector {
  const e = (v.elev * Math.PI) / 180;
  const y = (v.yaw * Math.PI) / 180;
  const se = Math.sin(e);
  const ce = Math.cos(e);
  const sy = Math.sin(y);
  const cy = Math.cos(y);
  return (X, Y, Z = 0) => {
    const xr = X * cy - Y * sy;
    const yr = X * sy + Y * cy;
    const yoff = yr * se - Z * ce;
    const depth = yr * ce + Z * se;
    const p = F / (F - depth);
    return [v.cx + xr * p * v.s, v.cy + yoff * p * v.s, p * v.s];
  };
}
/** screen point above a tile */
export const tileAt = (P: Projector, c: number, r: number, z = 0): Pt => {
  const [X, Y] = tileXY(c, r);
  const [x, y] = P(X, Y, z);
  return [x, y];
};

const ROW_FILL = Array.from({ length: ROWS }, (_, r) => mix('#1f2a3c', '#334155', r / (ROWS - 1)));
const ROW_STROKE = Array.from({ length: ROWS }, (_, r) => mix('#3b4a60', '#64748b', r / (ROWS - 1)));
/** a tile's own colour, brightened toward `to` by u */
export const tileFill = (r: number, u = 0, to = '#94a3b8') => (u <= 0 ? ROW_FILL[r] : mix(ROW_FILL[r], to, u));

export interface TileLook {
  fill?: string;
  stroke?: string;
  sw?: number;
  op?: number;
  scale?: number;
  /** height above the field, world units; a raised tile shows its sides */
  lift?: number;
  /** a soft pool of light under the tile */
  glow?: number;
  glowColor?: 'amber' | 'sky' | 'white' | 'rose';
}

function hull(p: Pt[]): Pt[] {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: Pt[] = [];
  for (const q of s) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up: Pt[] = [];
  for (let i = s.length - 1; i >= 0; i--) {
    const q = s[i];
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

const GLOWS = { amber: AMBER, sky: SKY, white: WHITE, rose: ROSE } as const;

export function FieldDefs({ id }: { id: string }) {
  return (
    <defs>
      {(Object.keys(GLOWS) as (keyof typeof GLOWS)[]).map((k) => (
        <radialGradient key={k} id={`${id}-glow-${k}`}>
          <stop offset="0%" stopColor={GLOWS[k]} stopOpacity={0.55} />
          <stop offset="45%" stopColor={GLOWS[k]} stopOpacity={0.18} />
          <stop offset="100%" stopColor={GLOWS[k]} stopOpacity={0} />
        </radialGradient>
      ))}
      <radialGradient id={`${id}-floor`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.1} />
        <stop offset="60%" stopColor="#38bdf8" stopOpacity={0.035} />
        <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-amber-top`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={AMBER_LIT} />
        <stop offset="100%" stopColor={AMBER} />
      </linearGradient>
      <radialGradient id={`${id}-lens`} cx="38%" cy="34%" r="70%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.5} />
        <stop offset="55%" stopColor="#e2e8f0" stopOpacity={0.12} />
        <stop offset="100%" stopColor="#e2e8f0" stopOpacity={0.05} />
      </radialGradient>
      <linearGradient id={`${id}-cone`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.3} />
        <stop offset="100%" stopColor="#ffffff" stopOpacity={0.06} />
      </linearGradient>
      <linearGradient id={`${id}-page`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0%" stopColor="#0f4468" />
        <stop offset="100%" stopColor="#082236" />
      </linearGradient>
      <linearGradient id={`${id}-band`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={SKY} stopOpacity={0.34} />
        <stop offset="100%" stopColor={SKY} stopOpacity={0.14} />
      </linearGradient>
    </defs>
  );
}

/**
 * The field of tiles. `look(c, r)` styles one tile; leave it out for the calm grid.
 * `crop` draws only part of it: [c0, c1, r0, r1], inclusive.
 */
export function Field({
  id,
  view,
  look,
  op = 1,
  crop,
  floor = 1,
}: {
  id: string;
  view: View;
  look?: (c: number, r: number) => TileLook | null;
  op?: number;
  crop?: [number, number, number, number];
  floor?: number;
}) {
  if (op <= 0.003) return null;
  const P = projector(view);
  const [c0, c1, r0, r1] = crop ?? [0, COLS - 1, 0, ROWS - 1];
  const out: ReactNode[] = [];
  const h0 = TILE / 2;
  // a soft pool of light under the whole field
  const [fx, fy, fp] = P(0, 0, 0);
  const fw = ((c1 - c0 + 1) * PITCH * 0.75 + 120) * fp;
  const fh = fw * Math.sin((view.elev * Math.PI) / 180) * (((r1 - r0 + 1) / (c1 - c0 + 1)) * 1.2 + 0.25);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const L = look ? look(c, r) : null;
      const sc = L?.scale ?? 1;
      const o = L?.op ?? 1;
      if (sc <= 0.02 || o <= 0.01) continue;
      const [X, Y] = tileXY(c, r);
      const h = h0 * sc;
      const z = L?.lift ?? 0;
      const top: Pt[] = [
        [X - h, Y - h],
        [X + h, Y - h],
        [X + h, Y + h],
        [X - h, Y + h],
      ].map(([a, b]) => {
        const [x, y] = P(a, b, z);
        return [x, y] as Pt;
      });
      const k = tileIndex(c, r);
      if (L?.glow && L.glow > 0.01) {
        const [gx, gy, gp] = P(X, Y, 0);
        const rx = 58 * gp;
        out.push(
          <ellipse
            key={`g${k}`}
            cx={gx}
            cy={gy}
            rx={rx}
            ry={rx * Math.max(0.35, Math.sin((view.elev * Math.PI) / 180))}
            fill={`url(#${id}-glow-${L.glowColor ?? 'amber'})`}
            opacity={L.glow * o}
          />,
        );
      }
      const fill = L?.fill ?? ROW_FILL[r];
      if (z > 0.5) {
        const base = [
          [X - h, Y - h],
          [X + h, Y - h],
          [X + h, Y + h],
          [X - h, Y + h],
        ].map(([a, b]) => {
          const [x, y] = P(a, b, 0);
          return [x, y] as Pt;
        });
        out.push(<polygon key={`s${k}`} points={pts(hull([...base, ...top]))} fill={mix(fill, '#000000', 0.45)} opacity={o} />);
      }
      out.push(
        <polygon
          key={`t${k}`}
          points={pts(top)}
          fill={fill}
          stroke={L?.stroke ?? ROW_STROKE[r]}
          strokeWidth={L?.sw ?? 1}
          strokeOpacity={L?.stroke ? 1 : 0.7}
          opacity={o}
        />,
      );
    }
  }
  return (
    <g opacity={op}>
      {floor > 0 && <ellipse cx={fx} cy={fy} rx={fw} ry={fh} fill={`url(#${id}-floor)`} opacity={floor} />}
      {out}
    </g>
  );
}

/** A thread strung over the field between tiles, arching a little between each pair. */
export function Thread({
  view,
  sites,
  lifts,
  p,
  op = 1,
  color = AMBER,
  arc = 46,
  width = 3,
  dash,
}: {
  view: View;
  sites: Pt[];
  lifts?: number[];
  p: number;
  op?: number;
  color?: string;
  arc?: number;
  width?: number;
  dash?: string;
}) {
  if (op <= 0.003 || p <= 0.001 || sites.length < 2) return null;
  const P = projector(view);
  const line: Pt[] = [];
  for (let i = 0; i < sites.length - 1; i++) {
    const [a, b] = [tileXY(...sites[i]), tileXY(...sites[i + 1])];
    const za = lifts?.[i] ?? 0;
    const zb = lifts?.[i + 1] ?? 0;
    for (let k = i === 0 ? 0 : 1; k <= 14; k++) {
      const u = k / 14;
      const [x, y] = P(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(za, zb, u) + arc * Math.sin(Math.PI * u));
      line.push([x, y]);
    }
  }
  const d = 'M' + line.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L');
  const da = dash ?? `${clamp01(p)} 1`;
  return (
    <g opacity={op} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} pathLength={1} stroke={color} strokeWidth={width * 4} strokeOpacity={0.14} strokeDasharray={dash ? undefined : da} />
      <path d={d} pathLength={dash ? undefined : 1} stroke={color} strokeWidth={width} strokeDasharray={da} />
    </g>
  );
}

/** The planner: a round white lens hovering over the field, lighting a small patch under it. */
export const LENS_Z = 120;
export function Lens({
  id,
  view,
  X,
  Y,
  R,
  op = 1,
  spot = 1,
  color = WHITE,
}: {
  id: string;
  view: View;
  X: number;
  Y: number;
  /** radius of the lit patch, world units */
  R: number;
  op?: number;
  spot?: number;
  color?: string;
}) {
  if (op <= 0.003) return null;
  const P = projector(view);
  const [lx, ly, lp] = P(X, Y, LENS_Z);
  const lr = 30 * lp;
  const ring: Pt[] = [];
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2;
    const [x, y] = P(X + Math.cos(a) * R, Y + Math.sin(a) * R, 0);
    ring.push([x, y]);
  }
  let left = ring[0];
  let right = ring[0];
  for (const q of ring) {
    if (q[0] < left[0]) left = q;
    if (q[0] > right[0]) right = q;
  }
  const hx = lx + lr * 0.72;
  const hy = ly + lr * 0.72;
  return (
    <g opacity={op}>
      <g opacity={spot}>
        <polygon points={pts([[lx - lr * 0.8, ly], [lx + lr * 0.8, ly], right, left])} fill={`url(#${id}-cone)`} />
        <polygon points={pts(ring)} fill="#ffffff" fillOpacity={0.13} stroke="#ffffff" strokeOpacity={0.45} strokeWidth={1.5} />
      </g>
      <line x1={hx} y1={hy} x2={hx + lr * 0.75} y2={hy + lr * 0.75} stroke={color} strokeWidth={7 * lp} strokeLinecap="round" />
      <circle cx={lx} cy={ly} r={lr + 8} fill={color} opacity={0.08} />
      <circle cx={lx} cy={ly} r={lr} fill={`url(#${id}-lens)`} stroke={color} strokeWidth={3.5 * lp} />
      <path
        d={`M${lx - lr * 0.62},${ly - lr * 0.1} A${lr * 0.64},${lr * 0.64} 0 0 1 ${lx - lr * 0.05},${ly - lr * 0.62}`}
        stroke="#ffffff"
        strokeWidth={2.4}
        strokeOpacity={0.8}
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}
/** where the lens body sits on screen */
export const lensAt = (view: View, X: number, Y: number): Pt => {
  const [x, y] = projector(view)(X, Y, LENS_Z);
  return [x, y];
};

// ── the Handbook page ───────────────────────────────────────────────────────
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const PAGE_TOP = 62;
/** The three bands of a page: L1 wide, L2 medium, L3 narrow. `split` 0 is one block of text. */
export function pageBands(x: number, y: number, w: number, h: number, split: number): Rect[] {
  const pad = Math.min(18, w * 0.06);
  const top = y + PAGE_TOP * Math.min(1, h / 380);
  const bottom = y + h - pad;
  const gap = 14 * split;
  const bh = (bottom - top - gap * 2) / 3;
  const inner = w - pad * 2;
  const widths = [1, lerp(1, 0.76, split), lerp(1, 0.52, split)];
  return widths.map((f, i) => ({ x: x + w / 2 - (inner * f) / 2, y: top + i * (bh + gap), w: inner * f, h: bh }));
}

export function Page({
  id,
  x,
  y,
  w,
  h,
  split = 0,
  op = 1,
  title = 1,
  levels = 1,
  glow = 0,
  titleSize = 28,
  lit = [1, 1, 1],
  lines = true,
  frame = 1,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  split?: number;
  op?: number;
  title?: number;
  levels?: number;
  glow?: number;
  titleSize?: number;
  /** brightness of each band, 0..1 */
  lit?: number[];
  /** draw lines of text in the bands */
  lines?: boolean;
  /** opacity of the sheet itself, apart from its bands */
  frame?: number;
  children?: ReactNode;
}) {
  if (op <= 0.003) return null;
  const bands = pageBands(x, y, w, h, split);
  const lineRows: ReactNode[] = [];
  if (lines) bands.forEach((b, i) => {
    const rows = Math.max(1, Math.floor((b.h - 14) / 15));
    for (let k = 0; k < rows; k++) {
      const lw = (b.w - 40) * (0.55 + 0.4 * hash(i * 17 + k * 3 + 1));
      const lx = b.x + (split > 0.5 ? 54 * Math.min(1, b.w / 200) : 16);
      const ww = Math.max(10, Math.min(lw, b.x + b.w - 14 - lx));
      lineRows.push(
        <rect key={`${i}-${k}`} x={lx} y={b.y + 10 + k * 15} width={ww} height={5} rx={2.5} fill={SKY_LIT} opacity={0.32 * (0.35 + 0.65 * (lit[i] ?? 1))} />,
      );
    }
  });
  return (
    <g opacity={op}>
      <g opacity={frame}>
        {glow > 0.01 && (
          <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} rx={22} fill={SKY} opacity={0.12 * glow} />
        )}
        <rect x={x + 10} y={y + 12} width={w} height={h} rx={14} fill="#000000" opacity={0.35} />
        <rect x={x + 5} y={y + 5} width={w} height={h} rx={14} fill="#0a2a40" stroke={SKY} strokeOpacity={0.35} strokeWidth={1.2} />
        <rect x={x} y={y} width={w} height={h} rx={14} fill={`url(#${id}-page)`} stroke={SKY} strokeWidth={2.4} />
        <line x1={x + 16} y1={y + 1.5} x2={x + w - 16} y2={y + 1.5} stroke={SKY_LIT} strokeWidth={1.5} opacity={0.8} />
      </g>
      {title > 0.01 && (
        <text x={x + w / 2} y={y + PAGE_TOP * Math.min(1, h / 380) * 0.62 + titleSize * 0.36} textAnchor="middle" fontFamily={ui} fontSize={titleSize} fontWeight={700} fill={WHITE} opacity={title}>
          Harness Handbook
        </text>
      )}
      {bands.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={8}
          fill={`url(#${id}-band)`}
          fillOpacity={split * (0.3 + 0.7 * (lit[i] ?? 1))}
          stroke={SKY}
          strokeOpacity={split * (0.3 + 0.7 * (lit[i] ?? 1))}
          strokeWidth={1.6}
        />
      ))}
      {lineRows}
      {levels > 0.01 &&
        split > 0.01 &&
        bands.map((b, i) => (
          <text key={`L${i}`} x={b.x + 12} y={b.y + Math.min(b.h / 2 + 10, 36)} fontFamily={ui} fontSize={28} fontWeight={800} fill={SKY_LIT} opacity={levels * split * (0.35 + 0.65 * (lit[i] ?? 1))}>
            L{i + 1}
          </text>
        ))}
      {children}
    </g>
  );
}

// ── words ───────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
  halo = true,
}: {
  x: number;
  y: number;
  text: ReactNode;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  halo?: boolean;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={family}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      opacity={opacity}
      style={halo ? { paintOrder: 'stroke', stroke: colors.BG, strokeWidth: size * 0.22, strokeLinejoin: 'round' } : undefined}
    >
      {text}
    </text>
  );
}

/** Rough width of a run of text, for sizing a pill around it. */
export function textWidth(text: string, size: number, weight = 600): number {
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,!|:·\'’'.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.66;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.54;
  }
  return w * size * (weight >= 700 ? 1.05 : 1);
}

/** A word in a rounded pill. */
export function Tag({
  x,
  y,
  text,
  color = SOFT,
  size = 24,
  opacity = 1,
  anchor = 'middle',
  fill = '#0b1220',
  textColor,
  weight = 600,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  fill?: string;
  textColor?: string;
  weight?: number;
}) {
  if (opacity <= 0.003) return null;
  const w = textWidth(text, size, weight) + size * 1.1;
  const h = size * 1.6;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} fillOpacity={0.92} stroke={color} strokeWidth={1.8} />
      <text x={x0 + w / 2} y={y + size * 0.35} textAnchor="middle" fontFamily={ui} fontSize={size} fontWeight={weight} fill={textColor ?? color}>
        {text}
      </text>
    </g>
  );
}

/** A small check mark. */
export function Check({ x, y, s = 1, color = GREEN, opacity = 1, p = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number; p?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <path
      d={`M${x - 9 * s},${y} L${x - 2 * s},${y + 7 * s} L${x + 10 * s},${y - 8 * s}`}
      pathLength={1}
      strokeDasharray={`${clamp01(p)} 1`}
      fill="none"
      stroke={color}
      strokeWidth={4 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}
export function Cross({ x, y, s = 1, color = ROSE, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g stroke={color} strokeWidth={4 * s} strokeLinecap="round" opacity={opacity}>
      <line x1={x - 8 * s} y1={y - 8 * s} x2={x + 8 * s} y2={y + 8 * s} />
      <line x1={x + 8 * s} y1={y - 8 * s} x2={x - 8 * s} y2={y + 8 * s} />
    </g>
  );
}

/** the request card: a ticket with one line on it */
export function Request({ x, y, w, text, opacity = 1, size = 30 }: { x: number; y: number; w: number; text: string; opacity?: number; size?: number }) {
  if (opacity <= 0.003) return null;
  const h = size * 2.5;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2 + 6} y={y - h / 2 + 8} width={w} height={h} rx={12} fill="#000000" opacity={0.4} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12} fill="#141c2b" stroke={WHITE} strokeWidth={2.2} />
      <rect x={x - w / 2} y={y - h / 2} width={10} height={h} rx={5} fill={WHITE} opacity={0.9} />
      <text x={x + 5} y={y + size * 0.36} textAnchor="middle" fontFamily={ui} fontSize={size} fontWeight={600} fill={WHITE}>
        {text}
      </text>
    </g>
  );
}

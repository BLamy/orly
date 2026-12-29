// One Project, Many Environments: the recurring cast.
// Blue (#1f6fb2) is always the project defaults slab. Production is green, staging amber, a pull request
// preview violet. Grey means "no world named" (later: "project defaults"). Red always means trouble.
// The slab is drawn as a thick plate lying in a plane that can tilt toward the viewer; environment sheets are
// glass panes floating above it, their fields lined up exactly over the slab's slots.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const BLUE = '#1f6fb2';
export const BLUE_LIT = '#5aa8ec';
export const BLUE_TOP = '#2a7fc9';
export const BLUE_DEEP = '#0c2c4d';
export const BLUE_SIDE = '#123f6b';
export const PROD = '#2f9e63';
export const PROD_LIT = '#5fd394';
export const STAGE = '#e0a030';
export const STAGE_LIT = '#f5c46a';
export const PREV = '#8a63d2';
export const PREV_LIT = '#b79bf0';
export const LOCAL = '#2dd4bf';
export const GREY = '#94a3b8';
export const GREY_DEEP = '#334155';
export const RED = '#fb7185';
export const OK = '#34d399';
export const SOFT = '#e2e8f0';
export const DIM = '#9fb0c8';
export const SLATE = '#475569';
export const SLATE_DEEP = '#1e293b';
export const INK = colors.TEXT;
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small arithmetic ───────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all derived from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** Rough width of a run of text. */
export function textWidth(text: string, size: number, weight = 600, family: string = ui): number {
  if (family === mono) return text.length * size * 0.6;
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,!|·:'.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.66;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.53;
  }
  return w * size * (weight >= 700 ? 1.04 : 1);
}

// ── words ──────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = SOFT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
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
}) {
  if (opacity <= 0.004) return null;
  return (
    <text x={x} y={y} fill={color} fillOpacity={opacity} fontSize={size} fontWeight={weight} fontFamily={family} textAnchor={anchor}>
      {text}
    </text>
  );
}

/** Text typed in letter by letter: `shown` letters of it are visible, with a caret while typing. */
export function Typed({
  x,
  y,
  text,
  shown,
  size = 30,
  color = SOFT,
  opacity = 1,
  caret = false,
  anchor = 'start',
}: {
  x: number;
  y: number;
  text: string;
  shown: number;
  size?: number;
  color?: string;
  opacity?: number;
  caret?: boolean;
  anchor?: 'start' | 'middle';
}) {
  if (opacity <= 0.004) return null;
  const n = Math.max(0, Math.min(text.length, Math.round(shown)));
  const part = text.slice(0, n);
  const w = textWidth(part, size, 500, mono);
  const x0 = anchor === 'middle' ? x - textWidth(text, size, 500, mono) / 2 : x;
  return (
    <g opacity={opacity}>
      {n > 0 && (
        <text x={x0} y={y} fill={color} fontSize={size} fontWeight={500} fontFamily={mono}>
          {part}
        </text>
      )}
      {caret && <rect x={x0 + w + 2} y={y - size * 0.82} width={3} height={size * 0.98} fill={color} />}
    </g>
  );
}

// ── the plane the slab lies in ─────────────────────────────────────────────
/** Where the slab sits and how far it is tipped toward the viewer (tilt 0 = face-on, 1 = lying down). */
export interface View {
  cx: number;
  cy: number;
  k: number;
  tilt: number;
}

function basis(v: View) {
  const A = -0.11 * v.tilt;
  const sq = 1 - 0.46 * v.tilt;
  return { a: v.k * Math.cos(A), b: v.k * Math.sin(A) * sq, c: -v.k * Math.sin(A), d: v.k * Math.cos(A) * sq };
}

/** SVG transform that draws plane coordinates (u, v) at height h above the slab's face. */
export function planeMatrix(v: View, h = 0): string {
  const { a, b, c, d } = basis(v);
  return `matrix(${a} ${b} ${c} ${d} ${v.cx} ${v.cy - h * v.k})`;
}

/** Screen position of plane point (u, v) at height h. */
export function proj(v: View, u: number, w: number, h = 0): [number, number] {
  const { a, b, c, d } = basis(v);
  return [v.cx + a * u + c * w, v.cy + b * u + d * w - h * v.k];
}

/** The blue project-defaults slab: a thick plate with shading and a rim of light. Children are drawn on its face, in plane units. */
export function Slab({
  view,
  w,
  d,
  uid,
  opacity = 1,
  glow = 0,
  children,
}: {
  view: View;
  w: number;
  d: number;
  uid: string;
  opacity?: number;
  glow?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.004) return null;
  const thick = 30;
  const layers = 7;
  const r = 26;
  const [sx, sy] = proj(view, 0, d * 0.15, -thick - 10);
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${uid}-slab-top`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b93df" />
          <stop offset="45%" stopColor={BLUE} />
          <stop offset="100%" stopColor="#164f8a" />
        </linearGradient>
        <linearGradient id={`${uid}-slab-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#bfe1ff" stopOpacity={0.95} />
          <stop offset="40%" stopColor="#7cc0ff" stopOpacity={0.45} />
          <stop offset="100%" stopColor="#7cc0ff" stopOpacity={0.12} />
        </linearGradient>
        <radialGradient id={`${uid}-slab-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={BLUE_LIT} stopOpacity={0.5} />
          <stop offset="60%" stopColor={BLUE} stopOpacity={0.16} />
          <stop offset="100%" stopColor={BLUE} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${uid}-slab-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#000" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse
        cx={sx}
        cy={sy + 18 * view.k}
        rx={w * 0.62 * view.k}
        ry={d * 0.42 * view.k * (1 - 0.4 * view.tilt) + 20}
        fill={`url(#${uid}-slab-shadow)`}
      />
      <ellipse
        cx={view.cx}
        cy={view.cy}
        rx={w * 0.72 * view.k}
        ry={d * 0.9 * view.k * (1 - 0.4 * view.tilt) + 40}
        fill={`url(#${uid}-slab-glow)`}
        opacity={0.55 + 0.45 * glow}
      />
      {Array.from({ length: layers }, (_, i) => {
        const h = -thick + (thick * i) / (layers - 1);
        return (
          <g key={i} transform={planeMatrix(view, h)}>
            <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={r} fill={mix('#081d33', BLUE_SIDE, i / (layers - 1))} />
          </g>
        );
      })}
      <g transform={planeMatrix(view, 0)}>
        <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={r} fill={`url(#${uid}-slab-top)`} />
        <rect
          x={-w / 2 + 1.5}
          y={-d / 2 + 1.5}
          width={w - 3}
          height={d - 3}
          rx={r - 1}
          fill="none"
          stroke={`url(#${uid}-slab-rim)`}
          strokeWidth={3}
        />
        {glow > 0.01 && (
          <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={r} fill="none" stroke="#cfe8ff" strokeOpacity={0.8 * glow} strokeWidth={5} />
        )}
        {children}
      </g>
    </g>
  );
}

/** A recessed slot on the slab's face (plane units). lit 0..1 brightens its border. */
export function Slot({ x, y, w, h, lit = 0, empty = false }: { x: number; y: number; w: number; h: number; lit?: number; empty?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#0b2744" fillOpacity={empty ? 0.35 : 0.78} />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        fill="none"
        stroke={mix('#5f9fd8', '#e6f3ff', lit)}
        strokeOpacity={0.45 + 0.55 * lit}
        strokeWidth={2 + 2 * lit}
      />
    </g>
  );
}

/** Grey unreadable lines standing for a block of instructions (plane units). */
export function TextLines({ x, y, w, n, color = '#9cc3e6', opacity = 1, gap = 16 }: { x: number; y: number; w: number; n: number; color?: string; opacity?: number; gap?: number }) {
  if (opacity <= 0.004) return null;
  const widths = [1, 0.82, 0.93, 0.6, 0.88, 0.7];
  return (
    <g opacity={opacity}>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x} y={y + i * gap} width={w * widths[i % widths.length]} height={7} rx={3.5} fill={color} fillOpacity={0.7} />
      ))}
    </g>
  );
}

/** A glass environment sheet floating at height h. Its fields sit at the given plane rectangles; fill[i] 0..1 makes field i solid. */
export function Sheet({
  view,
  w,
  d,
  h,
  color,
  fields,
  fill,
  opacity = 1,
  dash = 1,
  lit = 0,
  du = 0,
}: {
  view: View;
  w: number;
  d: number;
  h: number;
  color: string;
  fields: { x: number; y: number; w: number; h: number }[];
  fill: number[];
  opacity?: number;
  dash?: number;
  lit?: number;
  du?: number;
}) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity} transform={planeMatrix(view, h)}>
      <g transform={`translate(${du} 0)`}>
        <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={22} fill={color} fillOpacity={0.13 + 0.06 * lit} />
        <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={22} fill="none" stroke={mix(color, '#ffffff', 0.25)} strokeOpacity={0.95} strokeWidth={3} />
        <rect x={-w / 2 + 4} y={-d / 2 + 4} width={w - 8} height={d - 8} rx={19} fill="none" stroke="#ffffff" strokeOpacity={0.18 + 0.3 * lit} strokeWidth={1.5} />
        {fields.map((f, i) => {
          const u = clamp01(fill[i] ?? 0);
          return (
            <g key={i}>
              {dash > 0.01 && u < 0.99 && (
                <rect
                  x={f.x}
                  y={f.y}
                  width={f.w}
                  height={f.h}
                  rx={14}
                  fill="none"
                  stroke={mix(color, '#ffffff', 0.35)}
                  strokeOpacity={0.9 * dash * (1 - u)}
                  strokeWidth={2.5}
                  strokeDasharray="10 8"
                />
              )}
              {u > 0.01 && <rect x={f.x} y={f.y} width={f.w} height={f.h} rx={14} fill={color} fillOpacity={0.92 * u} stroke={mix(color, '#ffffff', 0.5)} strokeOpacity={u} strokeWidth={2.5} />}
            </g>
          );
        })}
      </g>
    </g>
  );
}

// ── the run token ──────────────────────────────────────────────────────────
/** A white token with a tag on a short stem. tag: the world's name; color: the world's color (grey = none). */
export function RunToken({
  x,
  y,
  r = 18,
  tag,
  color = GREY,
  opacity = 1,
  tagSize = 22,
  tagSide = 'right',
  tagOpacity = 1,
}: {
  x: number;
  y: number;
  r?: number;
  tag?: string;
  color?: string;
  opacity?: number;
  tagSize?: number;
  tagSide?: 'right' | 'up';
  tagOpacity?: number;
}) {
  if (opacity <= 0.004) return null;
  const tw = tag ? textWidth(tag, tagSize, 700) + tagSize * 0.9 : 0;
  const th = tagSize * 1.45;
  const tx = tagSide === 'right' ? x + r + 8 : x - tw / 2;
  const ty = tagSide === 'right' ? y - th / 2 : y - r - 10 - th;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.7} fill="#ffffff" fillOpacity={0.07} />
      <circle cx={x} cy={y} r={r} fill="#f8fafc" />
      <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.42} fill="#ffffff" />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#cbd5e1" strokeWidth={2} />
      {tag && tagOpacity > 0.004 && (
        <g opacity={tagOpacity}>
          <rect x={tx} y={ty} width={tw} height={th} rx={th / 2} fill={mix(color, '#0b1220', 0.55)} stroke={color} strokeWidth={2.5} />
          <text x={tx + tw / 2} y={ty + th * 0.7} fill={mix(color, '#ffffff', 0.55)} fontSize={tagSize} fontWeight={700} fontFamily={ui} textAnchor="middle">
            {tag}
          </text>
        </g>
      )}
    </g>
  );
}

// ── a journey tile ─────────────────────────────────────────────────────────
export const JOURNEYS = ['sign in', 'search', 'checkout', 'profile'];
export const TILE_W = 150;
export const TILE_H = 54;

/** One rounded slate tile with one word; checkout carries a small card icon. */
export function JourneyTile({ x, y, name, opacity = 1, color = '#cbd5e1', edge = SLATE, card = 0 }: { x: number; y: number; name: string; opacity?: number; color?: string; edge?: string; card?: number }) {
  if (opacity <= 0.004) return null;
  const hasCard = name === 'checkout';
  const tx = hasCard ? x + 16 : x;
  return (
    <g opacity={opacity}>
      <rect x={x - TILE_W / 2} y={y - TILE_H / 2} width={TILE_W} height={TILE_H} rx={14} fill={SLATE_DEEP} stroke={edge} strokeWidth={2.5} />
      <text x={tx} y={y + 8} fill={color} fontSize={23} fontWeight={650} fontFamily={ui} textAnchor="middle">
        {name}
      </text>
      {hasCard && (
        <g transform={`translate(${x - TILE_W / 2 + 9} ${y - 9})`} opacity={0.55 + 0.45 * card}>
          <rect width={24} height={18} rx={4} fill={mix('#64748b', STAGE, card)} />
          <rect y={4} width={24} height={4} fill="#0f172a" fillOpacity={0.7} />
        </g>
      )}
    </g>
  );
}

/** A soft halo, cheaper than a filter. */
export function Halo({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} fillOpacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.66} fill={color} fillOpacity={0.1} />
      <circle cx={x} cy={y} r={r * 0.38} fill={color} fillOpacity={0.14} />
    </g>
  );
}

/** A check mark centred at x, y. */
export function Tick({ x, y, s = 1, color = OK, opacity = 1, width = 5 }: { x: number; y: number; s?: number; color?: string; opacity?: number; width?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <path
      d={`M ${x - 14 * s} ${y} L ${x - 4 * s} ${y + 10 * s} L ${x + 16 * s} ${y - 12 * s}`}
      fill="none"
      stroke={color}
      strokeOpacity={opacity}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** A cross centred at x, y. */
export function Cross({ x, y, s = 1, color = RED, opacity = 1, width = 5 }: { x: number; y: number; s?: number; color?: string; opacity?: number; width?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <path
      d={`M ${x - 12 * s} ${y - 12 * s} L ${x + 12 * s} ${y + 12 * s} M ${x + 12 * s} ${y - 12 * s} L ${x - 12 * s} ${y + 12 * s}`}
      stroke={color}
      strokeOpacity={opacity}
      strokeWidth={width}
      strokeLinecap="round"
    />
  );
}

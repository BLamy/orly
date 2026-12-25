// Experts in a Smaller Room: the recurring cast. The token (a strip of fine cells, cream at full width, gold once
// squeezed), the expert (an upright slab with thickness: teal resting, amber when it fires, gold in the latent room),
// the memory shelf (slate), wires (blue), gates (gold funnels) and cost tags (red only when they are a cost).
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';
import type { ChannelRef, Timeline } from '../../core';

export const CREAM = '#f2e6c9';
export const GOLD = '#c79100';
export const GOLD_LIT = '#f2c14e';
export const TEAL_E = '#3fa7a0';
export const AMBER = '#ffb547';
export const SLATE = '#5b6b7a';
export const SLATE_LIT = '#93a7ba';
export const WIRE = '#4a8fe0';
export const WIRE_LIT = '#9cc8ff';
export const COST = '#ef6461';
export const RIGHT = '#34d399';
export const INK = colors.TEXT;
export const SOFT = '#c3cbd8';
export const DIM = '#7d889b';
export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 over u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));

/** Mix two '#rrggbb' colours. */
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** A channel that is 0, rises to 1 at `on` and (optionally) falls back to 0 at `off`. */
export function vis(tl: Timeline, name: string, on: number, off?: number, din = 0.5, dout = 0.5): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at: on, dur: din, ease: ease.enter });
  if (off !== undefined) tl.tween(ch, 0, { at: off, dur: dout, ease: ease.move });
  return ch;
}

/** A channel that steps through values: [[at, value, dur?], ...] with ease.move. */
export function steps(tl: Timeline, name: string, initial: number, keys: [number, number, number?][]): ChannelRef<number> {
  const ch = tl.channel(name, initial);
  for (const [at, v, d] of keys) tl.tween(ch, v, { at, dur: d ?? 0.9, ease: ease.move });
  return ch;
}

export type Tone = 'teal' | 'gold' | 'cream' | 'red' | 'slate';
const TONES: Record<Tone, { a: string; b: string; c: string; top: string; side: string; rim: string }> = {
  teal: { a: '#24706b', b: '#3fa7a0', c: '#215f5b', top: '#73cfc7', side: '#174a47', rim: '#9fe6df' },
  gold: { a: '#9a7000', b: '#d9a21a', c: '#8a6400', top: '#f5d27a', side: '#6a4d00', rim: '#ffe39a' },
  cream: { a: '#cdbf9f', b: '#f2e6c9', c: '#bfb193', top: '#fffaf0', side: '#9d9177', rim: '#ffffff' },
  red: { a: '#8f2f2c', b: '#d9534f', c: '#7d2826', top: '#f08a86', side: '#5e1d1b', rim: '#ffb3b0' },
  slate: { a: '#3e4a56', b: '#5b6b7a', c: '#36414c', top: '#8596a6', side: '#2a333c', rim: '#a9bccd' },
};
export const toneTop = (t: Tone) => TONES[t].top;
export const toneFace = (t: Tone) => TONES[t].b;

/** Gradients for the cast. Render once per chapter with that chapter's id prefix. */
export function CastDefs({ uid }: { uid: string }) {
  const glow = (id: string, c: string, a = 0.6) => (
    <radialGradient id={`${uid}-${id}`} key={id}>
      <stop offset="0" stopColor={c} stopOpacity={a} />
      <stop offset="0.4" stopColor={c} stopOpacity={a * 0.35} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  );
  return (
    <defs>
      {(Object.keys(TONES) as Tone[]).map((t) => (
        <linearGradient key={t} id={`${uid}-slab-${t}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={TONES[t].a} />
          <stop offset="0.38" stopColor={TONES[t].b} />
          <stop offset="1" stopColor={TONES[t].c} />
        </linearGradient>
      ))}
      <linearGradient id={`${uid}-fire`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#ff9d2e" />
        <stop offset="0.6" stopColor="#ffc35c" />
        <stop offset="1" stopColor="#ffe4a3" />
      </linearGradient>
      <linearGradient id={`${uid}-shade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.16} />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity={0} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.28} />
      </linearGradient>
      <linearGradient id={`${uid}-gate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={GOLD} stopOpacity={0.12} />
        <stop offset="1" stopColor={GOLD} stopOpacity={0.5} />
      </linearGradient>
      <linearGradient id={`${uid}-gate-up`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor={GOLD} stopOpacity={0.12} />
        <stop offset="1" stopColor={GOLD} stopOpacity={0.5} />
      </linearGradient>
      <linearGradient id={`${uid}-shelf`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7b8c9c" />
        <stop offset="0.15" stopColor="#56656f" />
        <stop offset="1" stopColor="#2b343c" />
      </linearGradient>
      <linearGradient id={`${uid}-page`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1d222c" stopOpacity={0.92} />
        <stop offset="1" stopColor="#12161d" stopOpacity={0.92} />
      </linearGradient>
      {glow('g-amber', '#ffb547', 0.7)}
      {glow('g-gold', GOLD_LIT, 0.55)}
      {glow('g-cream', CREAM, 0.4)}
      {glow('g-wire', WIRE, 0.6)}
      {glow('g-teal', TEAL_E, 0.45)}
      {glow('g-red', COST, 0.55)}
      {glow('g-slate', SLATE_LIT, 0.45)}
    </defs>
  );
}

export function Glow({ uid, x, y, r, kind, opacity = 1, sy = 1 }: { uid: string; x: number; y: number; r: number; kind: 'amber' | 'gold' | 'cream' | 'wire' | 'teal' | 'red' | 'slate'; opacity?: number; sy?: number }) {
  if (opacity <= 0.005 || r <= 0) return null;
  return <ellipse cx={x} cy={y} rx={r} ry={r * sy} fill={`url(#${uid}-g-${kind})`} opacity={opacity} />;
}

/** Text with a dark halo so it reads over anything. */
export function Label({
  x,
  y,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  font = ui,
  children,
  italic = false,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  font?: string;
  italic?: boolean;
  children: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      opacity={opacity}
      stroke={HALO}
      strokeWidth={Math.max(3, size * 0.16)}
      strokeLinejoin="round"
      style={{ paintOrder: 'stroke' }}
    >
      {children}
    </text>
  );
}

/**
 * The expert: an upright slab with thickness. `x` is the left of the front face, `base` its bottom. Height is the
 * inner width m, width is the width of the token it reads. `fire` lights it amber.
 */
export function Slab({
  uid,
  x,
  base,
  w,
  h,
  tone = 'teal',
  fire = 0,
  opacity = 1,
  depth = 0,
  rows = 0,
  fill = 0,
  dim = 0,
  glow = true,
}: {
  uid: string;
  x: number;
  base: number;
  w: number;
  h: number;
  tone?: Tone;
  fire?: number;
  opacity?: number;
  /** thickness drawn up and to the right */
  depth?: number;
  /** faint unit rows across the face */
  rows?: number;
  /** amber fill level from the bottom, 0..1 */
  fill?: number;
  /** darken 0..1 */
  dim?: number;
  glow?: boolean;
}) {
  if (opacity <= 0.01 || w <= 0.2) return null;
  const T = TONES[tone];
  const y = base - h;
  const dx = depth * 0.8;
  const dy = depth * 0.6;
  const r = Math.min(6, w * 0.22, h * 0.1);
  const rowEls: ReactNode[] = [];
  if (rows > 0 && w > 8) {
    const step = h / rows;
    for (let i = 1; i < rows; i++)
      rowEls.push(<line key={i} x1={x + 2} x2={x + w - 2} y1={y + i * step} y2={y + i * step} stroke="#000" strokeOpacity={0.18} strokeWidth={1} />);
  }
  return (
    <g opacity={opacity}>
      {glow && fire > 0.02 && <Glow uid={uid} x={x + w / 2} y={y + h / 2} r={Math.max(w, h) * 0.9} kind="amber" opacity={fire * 0.9} sy={h / Math.max(w, h) > 1 ? 0.8 : 1} />}
      {depth > 0 && (
        <>
          <path d={`M${x + w},${y} l${dx},${-dy} v${h} l${-dx},${dy} Z`} fill={fire > 0.5 ? mix(T.side, '#a35a00', fire) : T.side} />
          <path d={`M${x},${y} l${dx},${-dy} h${w} l${-dx},${dy} Z`} fill={mix(T.top, '#ffe2a0', fire)} />
        </>
      )}
      <rect x={x} y={y} width={w} height={h} rx={depth > 0 ? 1.5 : r} fill={`url(#${uid}-slab-${tone})`} />
      {fill > 0.005 && <rect x={x + 1} y={base - h * fill} width={Math.max(0, w - 2)} height={h * fill} fill={`url(#${uid}-fire)`} opacity={0.9} />}
      {fire > 0.01 && <rect x={x} y={y} width={w} height={h} rx={depth > 0 ? 1.5 : r} fill={`url(#${uid}-fire)`} opacity={fire * 0.92} />}
      {rowEls}
      <rect x={x} y={y} width={w} height={h} rx={depth > 0 ? 1.5 : r} fill={`url(#${uid}-shade)`} />
      {dim > 0.01 && <rect x={x} y={y} width={w} height={h} rx={depth > 0 ? 1.5 : r} fill="#05070c" opacity={dim * 0.7} />}
      <line x1={x + 0.5} x2={x + 0.5} y1={y + 1} y2={base - 1} stroke={T.rim} strokeOpacity={0.55} strokeWidth={1} />
    </g>
  );
}

/** The token: a strip of `cells` fine cells. `u` mixes cream (0) to gold (1). `lit` sweeps light left to right. */
export function Strip({
  x,
  y,
  w,
  h,
  cells = 32,
  u = 0,
  lit = 0,
  litW = 0.18,
  opacity = 1,
  count = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  cells?: number;
  u?: number;
  /** position of a light band 0..1 (0 or 1 means none) */
  lit?: number;
  litW?: number;
  opacity?: number;
  /** fraction of cells drawn, left to right */
  count?: number;
}) {
  if (opacity <= 0.01 || w <= 0.5) return null;
  const base = mix(CREAM, GOLD, u);
  const dark = mix('#a89a7c', '#7a5900', u);
  const els: ReactNode[] = [];
  const cw = w / cells;
  const shown = Math.round(cells * clamp01(count));
  const gap = Math.min(1.5, cw * 0.18);
  for (let i = 0; i < shown; i++) {
    const c = (i + 0.5) / cells;
    const band = lit > 0 && lit < 1 ? Math.max(0, 1 - Math.abs(c - lit) / litW) : 0;
    const shade = 0.78 + 0.22 * Math.sin(i * 2.3 + 1.1) * Math.sin(i * 0.7);
    els.push(
      <rect
        key={i}
        x={x + i * cw + gap / 2}
        y={y + 1}
        width={Math.max(0.4, cw - gap)}
        height={h - 2}
        fill={band > 0 ? mix(base, '#ffffff', band * 0.85) : mix(dark, base, shade)}
      />,
    );
  }
  return (
    <g opacity={opacity}>
      <rect x={x - 2} y={y - 2} width={w + 4} height={h + 4} rx={4} fill="none" stroke={base} strokeOpacity={0.45} strokeWidth={1.2} />
      {els}
    </g>
  );
}

/** A gate: a gold funnel from width `w1` at y1 to `w2` at y2, centred on cx. */
export function Gate({ uid, cx, y1, y2, w1, w2, opacity = 1, glow = 0 }: { uid: string; cx: number; y1: number; y2: number; w1: number; w2: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const up = w2 > w1;
  const d = `M${cx - w1 / 2},${y1} L${cx + w1 / 2},${y1} L${cx + w2 / 2},${y2} L${cx - w2 / 2},${y2} Z`;
  return (
    <g opacity={opacity}>
      <path d={d} fill={`url(#${uid}-${up ? 'gate-up' : 'gate'})`} />
      <path d={d} fill={GOLD_LIT} opacity={glow * 0.25} />
      <line x1={cx - w1 / 2} y1={y1} x2={cx - w2 / 2} y2={y2} stroke={GOLD_LIT} strokeWidth={2.5} strokeLinecap="round" />
      <line x1={cx + w1 / 2} y1={y1} x2={cx + w2 / 2} y2={y2} stroke={GOLD_LIT} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

/** A horizontal bracket over [x1, x2] at y, ticks pointing down. */
export function Bracket({ x1, x2, y, color = INK, opacity = 1, draw = 1, tick = 12, width = 2.5 }: { x1: number; x2: number; y: number; color?: string; opacity?: number; draw?: number; tick?: number; width?: number }) {
  if (opacity <= 0.01 || draw <= 0) return null;
  const mid = (x1 + x2) / 2;
  const half = ((x2 - x1) / 2) * clamp01(draw);
  return (
    <g opacity={opacity} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${mid - half},${y + tick} V${y} H${mid + half} V${y + tick}`} />
    </g>
  );
}

/** A tick (check mark) drawn on with `u`. */
export function Tick({ x, y, s = 30, color = RIGHT, u = 1, opacity = 1, width = 5 }: { x: number; y: number; s?: number; color?: string; u?: number; opacity?: number; width?: number }) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const len = s * 1.6;
  return (
    <path
      d={`M${x - s * 0.5},${y} L${x - s * 0.12},${y + s * 0.38} L${x + s * 0.55},${y - s * 0.45}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp01(u))}
      opacity={opacity}
    />
  );
}

/** A soft stage light behind the hero. */
export function StageLight({ uid, x, y, r, kind = 'teal', opacity = 0.5 }: { uid: string; x: number; y: number; r: number; kind?: 'amber' | 'gold' | 'cream' | 'wire' | 'teal' | 'red' | 'slate'; opacity?: number }) {
  return <Glow uid={uid} x={x} y={y} r={r} kind={kind} opacity={opacity} sy={0.55} />;
}

export function fmt(v: number, digits = 0) {
  return v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

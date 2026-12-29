// Effect, the good parts: the recurring cast. The type strip Effect<A, E, R> (A green, E coral, R blue) pinned at the
// top; value capsules (coral errors, green results, amber programs); the orange defect bolt on its dashed lane; the
// amber layer block with studs (builds), a failure band (can fail) and notches (needs); the teal scope plates; and the
// blue typed-map board of key sockets.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, ease } from '../../core';
import type { ChannelRef, Ease, SceneState, Timeline } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const OK = '#3fb27f'; // A: success
export const OK_TXT = '#6fe0a8';
export const ERR = '#e5604d'; // E: typed errors
export const ERR_TXT = '#ff8f7d';
export const REQ = '#4f8cff'; // R: requirements
export const REQ_TXT = '#8db6ff';
export const DEFECT = '#ff7a45';
export const AMBER = '#c79100'; // the program, the book's accent
export const AMBER_TXT = '#f2c23a';
export const SCOPE = '#2bb6a8';
export const SCOPE_TXT = '#5fe0d2';
export const INK = '#eef2f7';
export const DIM = '#a7b3c6';
export const FAINT = '#5d6a80';
export const NEVER = '#8493ab'; // a slot that says never: nothing is left in it
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** Item i of n driven by one channel p in 0..1. */
export const stag = (p: number, i: number, n: number, w = 0.4) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
/** Width of monospace text. */
export const mw = (text: string, fs: number) => text.length * fs * 0.6;
/** A rough width of sans-serif text. */
export const uw = (text: string, fs: number, bold = false) => text.length * fs * (bold ? 0.58 : 0.54);
/** A slow pulse 0..1 from seconds. */
export const pulse = (t: number, period = 2.4) => 0.5 - 0.5 * Math.cos((t / period) * Math.PI * 2);

// ───────────────────────── cues: named 0..1 channels ─────────────────────────
/** Named number channels, so a chapter can say `cue.in('bolt', at)` and read `v('bolt')`. */
export class Cues {
  private map = new Map<string, ChannelRef<number>>();
  constructor(readonly tl: Timeline) {}
  ch(name: string, init = 0): ChannelRef<number> {
    let c = this.map.get(name);
    if (!c) {
      c = this.tl.channel<number>(name, init);
      this.map.set(name, c);
    }
    return c;
  }
  to(name: string, v: number, at: number, dur = 0.6, e: Ease = ease.enter): number {
    return this.tl.tween(this.ch(name), v, { at, dur, ease: e });
  }
  in(name: string, at: number, dur = 0.6, e: Ease = ease.enter): number {
    return this.to(name, 1, at, dur, e);
  }
  out(name: string, at: number, dur = 0.5, e: Ease = ease.move): number {
    return this.to(name, 0, at, dur, e);
  }
  move(name: string, v: number, at: number, dur = 1): number {
    return this.to(name, v, at, dur, ease.move);
  }
  set(name: string, v: number, at: number): number {
    return this.tl.set(this.ch(name), v, at);
  }
  reader(s: SceneState): (name: string) => number {
    return (name: string) => {
      const c = this.map.get(name);
      if (!c) throw new Error(`no cue "${name}"`);
      return s.get(c);
    };
  }
}

// ───────────────────────── shared gradients ─────────────────────────
export type Tone = 'coral' | 'green' | 'amber' | 'blue' | 'teal' | 'slate';
const TONES: Record<Tone, [string, string, string]> = {
  coral: ['#f58a76', '#e5604d', '#a8392a'],
  green: ['#62d9a0', '#3fb27f', '#21784f'],
  amber: ['#f0c03a', '#c79100', '#7d5b00'],
  blue: ['#82adff', '#4f8cff', '#2a5bc4'],
  teal: ['#5fe0d2', '#2bb6a8', '#167a70'],
  slate: ['#56627a', '#3a4559', '#252d3c'],
};
export const toneColor = (t: Tone) => TONES[t][1];
export const fillOf = (id: string, t: Tone) => `url(#${id}-cap-${t})`;

/** Put once in every chapter's <defs>. `id` is unique to the chapter, like effect-good-parts-2-1. */
export function CastDefs({ id }: { id: string }) {
  return (
    <>
      {(Object.keys(TONES) as Tone[]).map((t) => (
        <linearGradient key={t} id={`${id}-cap-${t}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={TONES[t][0]} />
          <stop offset="0.45" stopColor={TONES[t][1]} />
          <stop offset="1" stopColor={TONES[t][2]} />
        </linearGradient>
      ))}
      <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${id}-glassfill`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd0c6" stopOpacity="0.16" />
        <stop offset="1" stopColor="#e5604d" stopOpacity="0.06" />
      </linearGradient>
      <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
        <stop offset="0.4" stopColor="#ffffff" stopOpacity="0.14" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-shadow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000000" stopOpacity="0.55" />
        <stop offset="1" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-pool`} cx="0.5" cy="0.45" r="0.55">
        <stop offset="0" stopColor="#7d8db5" stopOpacity="0.16" />
        <stop offset="0.6" stopColor="#7d8db5" stopOpacity="0.05" />
        <stop offset="1" stopColor="#7d8db5" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-block`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a2e0c" />
        <stop offset="1" stopColor="#1c1606" />
      </linearGradient>
      <linearGradient id={`${id}-blocktop`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6b5414" />
        <stop offset="1" stopColor="#3f310b" />
      </linearGradient>
      <linearGradient id={`${id}-board`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#16244a" />
        <stop offset="1" stopColor="#0c1430" />
      </linearGradient>
      <linearGradient id={`${id}-key`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a3f72" />
        <stop offset="1" stopColor="#1a2a52" />
      </linearGradient>
      <linearGradient id={`${id}-strip`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#26314a" />
        <stop offset="1" stopColor="#141b2b" />
      </linearGradient>
    </>
  );
}

/** A soft pool of light behind the hero, and a few slow motes, so the dark has depth and is never quite still. */
const MOTES = Array.from({ length: 26 }, (_, i) => {
  const a = Math.sin(i * 91.7) * 43758.5453;
  const b = Math.sin(i * 12.9 + 4.1) * 23421.631;
  const fa = a - Math.floor(a);
  const fb = b - Math.floor(b);
  return { x: 60 + fa * 1160, y: 60 + fb * 520, r: 1.2 + ((i * 7) % 5) * 0.35, sp: 4 + ((i * 13) % 9) };
});
export function Backdrop({ id, t, cx = 640, cy = 330 }: { id: string; t: number; cx?: number; cy?: number }) {
  return (
    <g pointerEvents="none">
      <ellipse cx={cx} cy={cy} rx={720} ry={420} fill={`url(#${id}-pool)`} />
      {MOTES.map((m, i) => {
        const y = 40 + ((m.y - t * m.sp - 40 + 1040) % 520);
        const o = 0.1 + 0.12 * pulse(t + i * 0.7, 5 + (i % 4));
        return <circle key={i} cx={m.x + Math.sin(t * 0.2 + i) * 8} cy={y} r={m.r} fill="#c9d4ea" opacity={o} />;
      })}
    </g>
  );
}

// ───────────────────────── text ─────────────────────────
export function Label({
  x,
  y,
  text,
  fs = 26,
  color = INK,
  o = 1,
  anchor = 'middle',
  weight = 600,
  mono = false,
  italic = false,
}: {
  x: number;
  y: number;
  text: string;
  fs?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  italic?: boolean;
}) {
  if (o <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      opacity={o}
      fontSize={fs}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      dominantBaseline="central"
    >
      {text}
    </text>
  );
}

// ───────────────────────── the type strip ─────────────────────────
export interface SlotItem {
  text: string;
  o?: number;
  /** vertical offset inside the slot */
  dy?: number;
  color?: string;
  /** strike-through progress 0..1 */
  strike?: number;
  fs?: number;
}
export interface SlotSpec {
  letter: string;
  color: string;
  txt: string;
  /** inner width */
  w: number;
  /** inner height (default 58) */
  h?: number;
  items: SlotItem[];
  /** 0..1 brighter fill */
  lit?: number;
  /** 0..1 fade the whole slot */
  dim?: number;
  /** 0..1 draws a ring round the slot */
  ring?: number;
  /** 0..1 how open the slot is (0 = not there at all) */
  open?: number;
}
export interface StripLayout {
  total: number;
  height: number;
  headW: number;
  /** slot centers and widths, local units, x relative to the strip center */
  cx: number[];
  w: number[];
}
export const STRIP_FS = 30;
const GAP = 30;
export const slotW = (text: string, fs = STRIP_FS) => mw(text, fs) + 40;

export function stripLayout(head: string, slots: { w: number; h?: number; open?: number }[], fs = STRIP_FS): StripLayout {
  const headW = mw(head + '<', fs) + 30;
  const tail = mw('>', fs) + 34;
  const ws = slots.map((s) => s.w * (s.open ?? 1));
  const gaps = slots.map((s, i) => (i === 0 ? 0 : GAP * (s.open ?? 1)));
  const total = headW + ws.reduce((a, w) => a + w, 0) + gaps.reduce((a, g) => a + g, 0) + tail;
  const height = Math.max(84, ...slots.map((s) => (s.h ?? 58) + 26));
  const cx: number[] = [];
  let x = -total / 2 + headW;
  slots.forEach((_, i) => {
    x += gaps[i];
    cx.push(x + ws[i] / 2);
    x += ws[i];
  });
  return { total, height, headW, cx, w: ws };
}

/** Effect<A, E, R>, centred at x, y, scaled by k. */
export function TypeStrip({
  id,
  x,
  y,
  k = 1,
  head = 'Effect',
  slots,
  o = 1,
  glow = 0,
  letters = 1,
}: {
  id: string;
  x: number;
  y: number;
  k?: number;
  head?: string;
  slots: SlotSpec[];
  o?: number;
  glow?: number;
  letters?: number;
}) {
  if (o <= 0.01) return null;
  const L = stripLayout(head, slots);
  const fs = STRIP_FS;
  const H = L.height;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={o}>
      {glow > 0.01 && (
        <rect x={-L.total / 2 - 14} y={-H / 2 - 14} width={L.total + 28} height={H + 28} rx={(H + 28) / 2} fill={AMBER} opacity={0.12 * glow} />
      )}
      <rect x={-L.total / 2} y={-H / 2} width={L.total} height={H} rx={Math.min(42, H / 2)} fill={`url(#${id}-strip)`} stroke="#4a5878" strokeWidth={2} />
      <rect x={-L.total / 2 + 18} y={-H / 2 + 3} width={L.total - 36} height={H * 0.36} rx={H * 0.18} fill={`url(#${id}-shine)`} opacity={0.18} />
      <text x={-L.total / 2 + 26} y={2} fill={INK} fontSize={fs} fontFamily={MONO} fontWeight={700} dominantBaseline="central">
        {head}
        <tspan fill={DIM}>{'<'}</tspan>
      </text>
      {slots.map((s, i) => {
        const cx = L.cx[i];
        const sw = L.w[i];
        const h = s.h ?? 58;
        const lit = s.lit ?? 0;
        const open = s.open ?? 1;
        const so = (1 - 0.62 * (s.dim ?? 0)) * clamp(open * 1.6 - 0.4);
        const ring = s.ring ?? 0;
        if (so <= 0.01) return null;
        return (
          <g key={s.letter} opacity={so}>
            <rect x={cx - sw / 2} y={-h / 2} width={sw} height={h} rx={14} fill={s.color} fillOpacity={0.1 + 0.22 * lit} stroke={s.color} strokeOpacity={0.55 + 0.45 * lit} strokeWidth={2 + lit} />
            {s.items.map((it, j) => {
              const io = it.o ?? 1;
              if (io <= 0.01) return null;
              const ifs = it.fs ?? fs - 2;
              const tw = mw(it.text, ifs);
              const st = it.strike ?? 0;
              return (
                <g key={j} opacity={io}>
                  <text x={cx} y={(it.dy ?? 0) + 2} fill={it.color ?? s.txt} fontSize={ifs} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central">
                    {it.text}
                  </text>
                  {st > 0.01 && <line x1={cx - tw / 2 - 4} x2={cx - tw / 2 - 4 + (tw + 8) * st} y1={it.dy ?? 0} y2={it.dy ?? 0} stroke={INK} strokeWidth={3} />}
                </g>
              );
            })}
            {letters > 0.01 && (
              <text x={cx} y={H / 2 + 22} fill={s.txt} fontSize={26} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central" opacity={letters}>
                {s.letter}
              </text>
            )}
            {ring > 0.01 && (
              <rect
                x={cx - sw / 2 - 10}
                y={-h / 2 - 10}
                width={sw + 20}
                height={h + 20}
                rx={22}
                fill="none"
                stroke={s.txt}
                strokeWidth={4}
                pathLength={1}
                strokeDasharray={`${ring} 1`}
              />
            )}
            {i > 0 && (
              <text x={cx - sw / 2 - GAP / 2 - 2} y={8} fill={DIM} fontSize={fs} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central">
                ,
              </text>
            )}
          </g>
        );
      })}
      <text x={L.total / 2 - 26} y={2} fill={DIM} fontSize={fs} fontFamily={MONO} fontWeight={700} textAnchor="end" dominantBaseline="central">
        {'>'}
      </text>
    </g>
  );
}

/** Where slot i sits on the stage. */
export function slotPoint(head: string, slots: { w: number; h?: number; open?: number }[], i: number, x: number, y: number, k: number) {
  const L = stripLayout(head, slots);
  return { x: x + L.cx[i] * k, y, w: L.w[i] * k };
}

// ───────────────────────── value capsule ─────────────────────────
/** A rounded pill: its name on top, a field below. `glass` turns the shell see-through. */
export function Capsule({
  id,
  x,
  y,
  w,
  h,
  tone,
  name,
  field,
  o = 1,
  glass = 0,
  k = 1,
  nameFs = 30,
  fieldFs = 24,
  rot = 0,
  shadow = true,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: Tone;
  name?: string;
  field?: string;
  o?: number;
  glass?: number;
  k?: number;
  nameFs?: number;
  fieldFs?: number;
  rot?: number;
  shadow?: boolean;
  children?: ReactNode;
}) {
  if (o <= 0.01 || k <= 0.01) return null;
  const r = h / 2;
  const solid = 1 - glass;
  const c = TONES[tone];
  const nameY = field ? -h * 0.16 : 0;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} opacity={o}>
      {shadow && <ellipse cx={0} cy={h / 2 + 10} rx={w * 0.48} ry={10} fill={`url(#${id}-shadow)`} opacity={0.8 * solid + 0.2} />}
      {glass > 0.01 && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} fill={`url(#${id}-glassfill)`} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} fill={fillOf(id, tone)} opacity={solid} />
      {children}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} fill="none" stroke={c[0]} strokeWidth={2.5 + glass * 1.5} strokeOpacity={0.75 + 0.25 * glass} />
      <rect x={-w / 2 + r * 0.55} y={-h / 2 + 4} width={w - r * 1.1} height={h * 0.34} rx={h * 0.17} fill={`url(#${id}-shine)`} opacity={0.55 * solid + 0.35 * glass} />
      {name && (
        <text x={0} y={nameY + 1} fill="#ffffff" fontSize={nameFs} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central" opacity={solid}>
          {name}
        </text>
      )}
      {field && (
        <text x={0} y={h * 0.2} fill="#ffffff" fillOpacity={0.9} fontSize={fieldFs} fontFamily={MONO} fontWeight={500} textAnchor="middle" dominantBaseline="central" opacity={solid}>
          {field}
        </text>
      )}
    </g>
  );
}

/** Capsule width that fits its name and field. */
export const capW = (name: string, field = '', nameFs = 30, fieldFs = 24) => Math.max(mw(name, nameFs), mw(field, fieldFs)) + 64;

// ───────────────────────── defect bolt ─────────────────────────
const BOLT = 'M 6 -34 L -14 4 L 0 4 L -8 34 L 16 -6 L 2 -6 L 12 -34 Z';
/** The jagged orange defect, centred at x, y. */
export function Bolt({ x, y, k = 1, o = 1, rot = 0 }: { x: number; y: number; k?: number; o?: number; rot?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} opacity={o}>
      <circle r={40} fill={DEFECT} opacity={0.12} />
      <circle r={24} fill={DEFECT} opacity={0.16} />
      <path d={BOLT} fill={DEFECT} stroke="#ffd2b8" strokeWidth={1.5} strokeLinejoin="round" />
    </g>
  );
}

// ───────────────────────── the layer block ─────────────────────────
export interface Stud {
  label: string;
  /** studs in this group */
  n?: number;
  o?: number;
  color?: string;
}
/** A chunky amber building block: studs on top (what it builds), a band through the middle (what can fail), notches
 *  underneath (what it still needs). x, y is the centre of its front face. */
export function LayerBlock({
  id,
  x,
  y,
  w,
  h,
  title,
  titleO = 1,
  studs = [],
  band = [],
  bandO = 1,
  notches = [],
  o = 1,
  k = 1,
  lit = 0,
  studSide = false,
  notchSide = false,
  titleUi = false,
  titleFs = 32,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
  titleO?: number;
  /** stud labels to the right of the top face instead of above it */
  studSide?: boolean;
  /** notch labels to the right instead of below */
  notchSide?: boolean;
  titleUi?: boolean;
  titleFs?: number;
  studs?: Stud[];
  band?: { text: string; o?: number; color?: string }[];
  bandO?: number;
  notches?: { label: string; o?: number; closed?: number; hot?: number }[];
  o?: number;
  k?: number;
  lit?: number;
  children?: ReactNode;
}) {
  if (o <= 0.01 || k <= 0.01) return null;
  const D = 18; // depth of the top face
  const studW = 34;
  const GROUP_GAP = 1.6;
  const totalStuds = studs.reduce((a, s) => a + (s.n ?? 2), 0) + GROUP_GAP * Math.max(0, studs.length - 1) || 1;
  const pitch = Math.min(64, (w - 60) / totalStuds);
  let sx = -((totalStuds - 1) * pitch) / 2;
  const groups = studs.map((s) => {
    const n = s.n ?? 2;
    const xs = Array.from({ length: n }, (_, i) => sx + i * pitch);
    sx += (n + GROUP_GAP) * pitch;
    return { ...s, xs };
  });
  const nn = notches.length;
  const notchXs = notches.map((_, i) => (nn === 1 ? 0 : -w * 0.25 + (i * w * 0.5) / (nn - 1)));
  // the face, with notch bites along the bottom edge
  const left = -w / 2;
  const right = w / 2;
  const top = -h / 2;
  const bot = h / 2;
  const NR = 22;
  let face = `M ${left + 14} ${top} L ${right - 14} ${top} Q ${right} ${top} ${right} ${top + 14} L ${right} ${bot - 14} Q ${right} ${bot} ${right - 14} ${bot}`;
  const sorted = notches.map((n, i) => ({ n, x: notchXs[i] })).sort((a, b) => b.x - a.x);
  for (const { n, x: nx } of sorted) {
    const depth = NR * (1 - (n.closed ?? 0));
    if (depth < 0.5) continue;
    face += ` L ${nx + NR} ${bot} A ${NR} ${depth} 0 0 0 ${nx - NR} ${bot}`;
  }
  face += ` L ${left + 14} ${bot} Q ${left} ${bot} ${left} ${bot - 14} L ${left} ${top + 14} Q ${left} ${top} ${left + 14} ${top} Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={o}>
      <ellipse cx={0} cy={bot + 22} rx={w * 0.52} ry={14} fill={`url(#${id}-shadow)`} />
      {lit > 0.01 && <rect x={left - 16} y={top - D - 40} width={w + 32 + D} height={h + D + 72} rx={30} fill={AMBER} opacity={0.14 * lit} />}
      {/* top face */}
      <path d={`M ${left + 6} ${top} L ${left + 6 + D} ${top - D} L ${right + D - 6} ${top - D} L ${right - 6} ${top} Z`} fill={`url(#${id}-blocktop)`} stroke={AMBER} strokeWidth={2} strokeLinejoin="round" />
      {/* side face */}
      <path d={`M ${right} ${top + 6} L ${right + D} ${top - D + 6} L ${right + D} ${bot - D} L ${right} ${bot - 6} Z`} fill="#2a2108" stroke={AMBER} strokeWidth={2} strokeLinejoin="round" />
      {/* studs */}
      {groups.map((g, gi) => {
        const go = g.o ?? 1;
        if (go <= 0.01) return null;
        const c = g.color ?? AMBER_TXT;
        const gx = (g.xs[0] + g.xs[g.xs.length - 1]) / 2 + D / 2;
        return (
          <g key={gi} opacity={go}>
            {g.xs.map((px, j) => (
              <g key={j} transform={`translate(${px + D / 2} ${top - D / 2})`}>
                <rect x={-studW / 2} y={-16} width={studW} height={16} fill="#5a4610" stroke={c} strokeWidth={2} />
                <ellipse cx={0} cy={-16} rx={studW / 2} ry={6} fill="#8a6c18" stroke={c} strokeWidth={2} />
                <ellipse cx={0} cy={0} rx={studW / 2} ry={6} fill="none" stroke={c} strokeWidth={2} strokeDasharray="0 0" opacity={0} />
              </g>
            ))}
            {g.label && (studSide ? <Label x={right + D + 22} y={top - D / 2 - 6} text={g.label} fs={28} mono color={c} weight={700} anchor="start" /> : <Label x={gx} y={top - D - 46} text={g.label} fs={28} mono color={c} weight={700} />)}
          </g>
        );
      })}
      <path d={face} fill={`url(#${id}-block)`} stroke={AMBER} strokeWidth={3} strokeLinejoin="round" />
      <rect x={left + 14} y={top + 4} width={w - 28} height={h * 0.18} rx={8} fill={`url(#${id}-shine)`} opacity={0.12} />
      {title && <Label x={0} y={top + 6 + titleFs * 1.05} text={title} fs={titleFs} mono={!titleUi} weight={700} color={INK} o={titleO} />}
      {/* failure band */}
      {band.length > 0 && bandO > 0.01 && (
        <g opacity={bandO}>
          <rect x={left + 24} y={8} width={w - 48} height={50} rx={10} fill={ERR} fillOpacity={0.12} stroke={ERR} strokeOpacity={0.6} strokeWidth={2} />
          {band.map((b, i) => (
            <Label key={i} x={0} y={33} text={b.text} fs={26} mono weight={700} color={b.color ?? ERR_TXT} o={b.o ?? 1} />
          ))}
        </g>
      )}
      {children}
      {/* notches */}
      {notches.map((n, i) => {
        const no = n.o ?? 1;
        const hot = n.hot ?? 0;
        const closed = n.closed ?? 0;
        if (no <= 0.01) return null;
        return (
          <g key={i} opacity={no}>
            {closed < 0.98 && (
              <path d={`M ${notchXs[i] - NR} ${bot} A ${NR} ${NR * (1 - closed)} 0 0 0 ${notchXs[i] + NR} ${bot}`} fill="none" stroke={REQ_TXT} strokeWidth={3 + hot * 2} opacity={0.6 + 0.4 * hot} />
            )}
            {notchSide ? (
              <Label x={right + D + 22} y={bot - 4} text={n.label} fs={26} mono weight={700} color={REQ_TXT} anchor="start" />
            ) : (
              <Label x={notchXs[i]} y={bot + 44} text={n.label} fs={26} mono weight={700} color={REQ_TXT} />
            )}
          </g>
        );
      })}
    </g>
  );
}

// ───────────────────────── scope plate ─────────────────────────
/** A teal slab in the scope's stack. Its front face can split into an acquire half and a release half. */
export function Plate({
  id,
  x,
  y,
  w,
  h = 66,
  label,
  o = 1,
  split = 0,
  left = 'acquire',
  right = 'release',
  check = 0,
  glow = 0,
  tone = 'teal',
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h?: number;
  label: string;
  o?: number;
  split?: number;
  left?: string;
  right?: string;
  check?: number;
  glow?: number;
  tone?: Tone;
}) {
  if (o <= 0.01) return null;
  const D = 16;
  const c = TONES[tone];
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      {glow > 0.01 && <rect x={-w / 2 - 14} y={-h / 2 - D - 12} width={w + D + 28} height={h + D + 24} rx={18} fill={c[1]} opacity={0.2 * glow} />}
      <path d={`M ${-w / 2} ${-h / 2} L ${-w / 2 + D} ${-h / 2 - D} L ${w / 2 + D} ${-h / 2 - D} L ${w / 2} ${-h / 2} Z`} fill={c[0]} opacity={0.85} />
      <path d={`M ${w / 2} ${-h / 2} L ${w / 2 + D} ${-h / 2 - D} L ${w / 2 + D} ${h / 2 - D} L ${w / 2} ${h / 2} Z`} fill={c[2]} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={fillOf(id, tone)} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill="none" stroke={c[0]} strokeWidth={2} />
      <Label x={0} y={1} text={label} fs={30} mono weight={700} color="#ffffff" o={1 - split} />
      {split > 0.01 && (
        <g opacity={split}>
          <line x1={0} x2={0} y1={-h / 2 + 6} y2={h / 2 - 6} stroke="#0b2b28" strokeWidth={3} />
          <Label x={-w / 4} y={1} text={left} fs={26} mono weight={700} color="#ffffff" />
          <Label x={w / 4} y={1} text={right} fs={26} mono weight={700} color="#ffffff" />
        </g>
      )}
      {check > 0.01 && (
        <g transform={`translate(${w / 2 - 26} ${-h / 2 + 2})`} opacity={clamp(check * 2)}>
          <circle r={16} fill={OK} stroke="#ffffff" strokeWidth={2} />
          <path d="M -7 0 L -2 6 L 8 -6" fill="none" stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${clamp(check * 1.5 - 0.3)} 1`} />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the typed map board ─────────────────────────
export interface BoardRow {
  key: string;
  /** a second line under the key, like its identifier string */
  sub?: string;
  subO?: number;
  /** key plate visible 0..1 */
  keyO?: number;
  /** key plate drop: 0 seated, 1 far above */
  keyDrop?: number;
  plug?: string;
  plugTone?: Tone;
  /** 0 plug far below the socket .. 1 plug seated */
  seat?: number;
  /** 0 dotted socket .. 1 solid */
  solid?: number;
  /** words inside an empty socket */
  note?: string;
  noteO?: number;
  o?: number;
  hot?: number;
}
export const BOARD_ROW = 100;
export const boardHead = (titled: number) => 26 + 80 * titled;
export const boardH = (rows: number, titled: number) => boardHead(titled) + rows * BOARD_ROW + 16;
/** Where row i's socket sits, relative to the board centre. */
export function boardSocket(w: number, rows: number, titled: number, i: number) {
  const h = boardH(rows, titled);
  const cy = -h / 2 + boardHead(titled) + BOARD_ROW * i + BOARD_ROW / 2;
  const keyW = w * 0.5;
  const sx = -w / 2 + keyW + 20 + (w / 2 - 40) / 2;
  return { x: sx, y: cy, w: w / 2 - 40, keyX: -w / 2 + 20 + (keyW - 10) / 2 };
}
/** A board of key plates (left) and sockets with implementation plugs (right). x, y is its centre. */
export function Board({
  id,
  x,
  y,
  w,
  rows,
  rowsShown,
  title,
  titleO = 0,
  titleHot = 0,
  heads = 0,
  o = 1,
  k = 1,
  glow = 0,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  rows: BoardRow[];
  /** how many rows the frame makes room for (animatable) */
  rowsShown?: number;
  title?: string;
  titleO?: number;
  titleHot?: number;
  heads?: number;
  o?: number;
  k?: number;
  glow?: number;
  children?: ReactNode;
}) {
  if (o <= 0.01 || k <= 0.01) return null;
  const n = rowsShown ?? rows.length;
  const titled = Math.max(titleO * 0.75, heads);
  const h = boardH(n, titled);
  const y0 = -h / 2;
  const keyW = w * 0.5;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={o}>
      <ellipse cx={0} cy={h / 2 + 18} rx={w * 0.5} ry={14} fill={`url(#${id}-shadow)`} />
      {glow > 0.01 && <rect x={-w / 2 - 18} y={y0 - 18} width={w + 36} height={h + 36} rx={36} fill={REQ} opacity={0.16 * glow} />}
      <rect x={-w / 2} y={y0} width={w} height={h} rx={24} fill={`url(#${id}-board)`} stroke={REQ} strokeWidth={3} />
      <rect x={-w / 2 + 16} y={y0 + 5} width={w - 32} height={22} rx={11} fill={`url(#${id}-shine)`} opacity={0.12} />
      {title && titleO > 0.01 && (
        <text x={0} y={y0 + 40} fill={REQ_TXT} fontSize={32} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central" opacity={titleO}>
          {title}
        </text>
      )}
      {titleHot > 0.01 && <rect x={-w / 2 + 40} y={y0 + 18} width={w - 80} height={46} rx={14} fill={REQ} opacity={0.2 * titleHot} />}
      {heads > 0.01 && (
        <g opacity={heads}>
          <Label x={-w / 2 + 20 + (keyW - 10) / 2} y={y0 + 82} text="keys" fs={22} color={DIM} weight={600} />
          <Label x={-w / 2 + keyW + 20 + (w / 2 - 40) / 2} y={y0 + 82} text="implementations" fs={22} color={DIM} weight={600} />
        </g>
      )}
      {rows.map((r, i) => {
        const ro = r.o ?? 1;
        if (ro <= 0.01) return null;
        const so = boardSocket(w, n, titled, i);
        const cy = so.y;
        const seat = r.seat ?? 0;
        const solid = r.solid ?? 0;
        const tone = r.plugTone ?? 'blue';
        const keyO = r.keyO ?? 1;
        const kd = (r.keyDrop ?? 0) * -140;
        const pw = so.w - 26;
        const hot = r.hot ?? 0;
        return (
          <g key={i} opacity={ro}>
            {/* socket */}
            {hot > 0.01 && <rect x={so.x - so.w / 2 - 10} y={cy - 44} width={so.w + 20} height={88} rx={20} fill={REQ} opacity={0.25 * hot} />}
            <rect x={so.x - so.w / 2} y={cy - 34} width={so.w} height={68} rx={16} fill="#091022" stroke={REQ_TXT} strokeWidth={2.5 + solid} strokeDasharray={solid > 0.5 ? undefined : '9 8'} opacity={0.95} />
            {r.note && (r.noteO ?? 0) > 0.01 && <Label x={so.x} y={cy} text={r.note} fs={22} color={DIM} weight={500} o={(r.noteO ?? 0) * (1 - clamp(seat * 2))} />}
            {r.plug && seat > 0.01 && (
              <g transform={`translate(${so.x} ${cy + (1 - seat) * 150})`} opacity={clamp(seat * 3)}>
                <rect x={-pw / 2} y={-26} width={pw} height={52} rx={13} fill={fillOf(id, tone)} stroke={TONES[tone][0]} strokeWidth={2} />
                <rect x={-pw / 2 + 10} y={-23} width={pw - 20} height={16} rx={8} fill={`url(#${id}-shine)`} opacity={0.4} />
                <Label x={0} y={1} text={r.plug} fs={26} mono weight={700} color="#ffffff" />
              </g>
            )}
            {/* key plate */}
            {keyO > 0.01 && (
              <g opacity={keyO} transform={`translate(0 ${kd})`}>
                <rect x={-w / 2 + 20} y={cy - 38} width={keyW - 10} height={76} rx={14} fill={`url(#${id}-key)`} stroke={REQ_TXT} strokeWidth={2} />
                <circle cx={-w / 2 + 48} cy={cy} r={10} fill="none" stroke={REQ_TXT} strokeWidth={3.5} />
                <path d={`M ${-w / 2 + 58} ${cy} L ${-w / 2 + 72} ${cy}`} stroke={REQ_TXT} strokeWidth={3.5} />
                <text x={-w / 2 + 86} y={r.sub ? cy - 13 : cy + 1} fill={INK} fontSize={30} fontFamily={MONO} fontWeight={800} dominantBaseline="central">
                  {r.key}
                </text>
                {r.sub && (
                  <text x={-w / 2 + 80} y={cy + 20} fill={REQ_TXT} fontSize={21} fontFamily={MONO} fontWeight={600} dominantBaseline="central" opacity={r.subO ?? 1}>
                    {r.sub}
                  </text>
                )}
              </g>
            )}
          </g>
        );
      })}
      {children}
    </g>
  );
}

// ───────────────────────── strip states ─────────────────────────
/** Crossfade a strip between whole type states. `states[i]` is [first, second, third] slot text; `st` walks between
 *  neighbouring states (0 → 1 → 2 …). Generic letters are drawn dim. */
export function stripFrom(
  states: string[][],
  st: number,
  base: { letter: string; color: string; txt: string }[],
  generic: string[] = ['A', 'E', 'R', 'ROut', 'RIn'],
): SlotSpec[] {
  const weights = states.map((_, i) => clamp(1 - Math.abs(st - i)));
  return base.map((b, j) => {
    const texts = new Map<string, number>();
    let w = 0;
    states.forEach((row, i) => {
      if (weights[i] <= 0) return;
      texts.set(row[j], (texts.get(row[j]) ?? 0) + weights[i]);
      w += weights[i] * (generic.includes(row[j]) ? mw(row[j], 28) + 36 : slotW(row[j], 28));
    });
    return {
      letter: b.letter,
      color: mix(b.color, NEVER, texts.get('never') ?? 0),
      txt: b.txt,
      w,
      items: [...texts.entries()].map(([text, o]) => ({ text, o: smooth(clamp(o * 2 - 1)), color: generic.includes(text) || text === 'never' ? DIM : undefined })),
    };
  });
}

// Effect Internals: the recurring cast. Instruction cards (tinted by op: Success green, Sync amber, OnSuccess blue,
// OnFailure violet, Failure/Interrupt red) that nest inside each other; the program nest of four cards; the fiber
// machine (panel, 'current' slot, stack column, interruptible switch); stack-frame tabs with success/failure dots;
// the teal shield; round exit tokens; and the grey thread lane.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, ease } from '../../core';
import type { ChannelRef, Ease, SceneState, Timeline } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const INK = '#eef2f7';
export const DIM = '#a9b6c9';
export const FAINT = '#6b7890';
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

export type Tone = 'green' | 'amber' | 'blue' | 'violet' | 'red' | 'teal' | 'gray';
/** [base, bright text, deep] for each op tint. */
export const TONE: Record<Tone, [string, string, string]> = {
  green: ['#2f9e6e', '#74e8b4', '#14422f'],
  amber: ['#e0a030', '#f8cd72', '#5a3d0c'],
  blue: ['#3b82c4', '#95c6f6', '#16324f'],
  violet: ['#8a63d2', '#c8adf8', '#33245a'],
  red: ['#d6202b', '#ff8086', '#560c12'],
  teal: ['#0f9d9a', '#4fe6e0', '#06403f'],
  gray: ['#5b6678', '#c4cedc', '#232a36'],
};
export const base = (t: Tone) => TONE[t][0];
export const bright = (t: Tone) => TONE[t][1];
export const deep = (t: Tone) => TONE[t][2];
export const LANE = '#4b5563';

// ───────────────────────── small math ─────────────────────────
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
/** A slow pulse 0..1 from seconds. */
export const wave = (t: number, period = 2.4) => 0.5 - 0.5 * Math.cos((t / period) * Math.PI * 2);
/** Rough widths of text. */
export const mw = (text: string, fs: number) => text.length * fs * 0.6;
export const uw = (text: string, fs: number, bold = false) => text.length * fs * (bold ? 0.6 : 0.54);
/** A point on a quadratic curve. */
export const qbez = (a: [number, number], c: [number, number], b: [number, number], u: number): [number, number] => {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
};

// ───────────────────────── cues: named 0..1 channels ─────────────────────────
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

// ───────────────────────── defs ─────────────────────────
/** Put once in every chapter's <defs>. `id` is unique to the chapter, like effect-internals-1. */
export function CastDefs({ id }: { id: string }) {
  return (
    <>
      {(Object.keys(TONE) as Tone[]).map((t) => (
        <g key={t}>
          <linearGradient id={`${id}-card-${t}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={mix(base(t), '#0b0f17', 0.18)} />
            <stop offset="0.5" stopColor={mix(base(t), '#0b0f17', 0.42)} />
            <stop offset="1" stopColor={mix(base(t), '#0b0f17', 0.62)} />
          </linearGradient>
          <linearGradient id={`${id}-wrap-${t}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={mix(base(t), '#0b0f17', 0.62)} />
            <stop offset="1" stopColor={mix(base(t), '#0b0f17', 0.84)} />
          </linearGradient>
          <radialGradient id={`${id}-glow-${t}`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={base(t)} stopOpacity="0.55" />
            <stop offset="0.45" stopColor={base(t)} stopOpacity="0.18" />
            <stop offset="1" stopColor={base(t)} stopOpacity="0" />
          </radialGradient>
        </g>
      ))}
      <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#253045" />
        <stop offset="0.5" stopColor="#182131" />
        <stop offset="1" stopColor="#111823" />
      </linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#9fb4d6" stopOpacity="0.16" />
        <stop offset="0.25" stopColor="#9fb4d6" stopOpacity="0.05" />
        <stop offset="0.8" stopColor="#9fb4d6" stopOpacity="0.03" />
        <stop offset="1" stopColor="#9fb4d6" stopOpacity="0.14" />
      </linearGradient>
      <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}-shield`} cx="0.5" cy="1" r="1">
        <stop offset="0" stopColor="#0f9d9a" stopOpacity="0.08" />
        <stop offset="0.75" stopColor="#0f9d9a" stopOpacity="0.2" />
        <stop offset="1" stopColor="#4fe6e0" stopOpacity="0.42" />
      </radialGradient>
      <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.4" />
        <stop offset="0.4" stopColor="#ffffff" stopOpacity="0.1" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-vignette`} cx="0.5" cy="0.5" r="0.75">
        <stop offset="0.55" stopColor="#d6202b" stopOpacity="0" />
        <stop offset="1" stopColor="#d6202b" stopOpacity="0.5" />
      </radialGradient>
    </>
  );
}

// ───────────────────────── text ─────────────────────────
export function T({
  x,
  y,
  size = 28,
  color = INK,
  weight = 500,
  anchor = 'middle',
  mono = false,
  o = 1,
  italic = false,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  mono?: boolean;
  o?: number;
  italic?: boolean;
  children: ReactNode;
}) {
  if (o <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      fontWeight={weight}
      textAnchor={anchor}
      fontFamily={mono ? MONO : UI}
      fontStyle={italic ? 'italic' : undefined}
      opacity={o}
    >
      {children}
    </text>
  );
}

/** A soft glow disc. */
export function Glow({ id, x, y, r, tone, o = 1 }: { id: string; x: number; y: number; r: number; tone: Tone; o?: number }) {
  if (o <= 0.002) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-glow-${tone})`} opacity={o} />;
}

/** A red cross, drawn in by `p`. */
export function Cross({ x, y, r, p, o = 1, w = 8 }: { x: number; y: number; r: number; p: number; o?: number; w?: number }) {
  if (p <= 0 || o <= 0) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  return (
    <g opacity={o} stroke="#ff4d57" strokeWidth={w} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** A green tick, drawn in by `p`. */
export function Tick({ x, y, r, p, o = 1, color = '#74e8b4', w = 7 }: { x: number; y: number; r: number; p: number; o?: number; color?: string; w?: number }) {
  if (p <= 0 || o <= 0) return null;
  const pts: [number, number][] = [
    [x - r, y],
    [x - r * 0.3, y + r * 0.7],
    [x + r, y - r * 0.7],
  ];
  const l1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
  const l2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
  const len = l1 + l2;
  return (
    <path
      d={`M${pts[0][0]},${pts[0][1]} L${pts[1][0]},${pts[1][1]} L${pts[2][0]},${pts[2][1]}`}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp(p))}
      opacity={o}
    />
  );
}

// ───────────────────────── instruction card ─────────────────────────
export interface CardProps {
  id: string;
  /** center */
  x: number;
  y: number;
  w: number;
  h: number;
  tone: Tone;
  op: string;
  arg?: string;
  /** show the thin evaluate row at the bottom */
  evalRow?: boolean;
  /** extra brightness on each row, 0..1 */
  opLit?: number;
  argLit?: number;
  evalLit?: number;
  o?: number;
  s?: number;
  opSize?: number;
  argSize?: number;
  /** frost/ghost: draw the outline dashed */
  dashed?: boolean;
  /** extra glow around the whole card */
  glow?: number;
  /** write 'evaluate()' in the bottom row */
  evalText?: boolean;
}

/** One instruction: the op tag in bold on top, its argument below, a thin evaluate row at the bottom. */
export function Card({
  id,
  x,
  y,
  w,
  h,
  tone,
  op,
  arg,
  evalRow = true,
  opLit = 0,
  argLit = 0,
  evalLit = 0,
  o = 1,
  s = 1,
  opSize = 30,
  argSize = 26,
  dashed = false,
  glow = 0,
  evalText = true,
}: CardProps) {
  if (o <= 0.002 || s <= 0.01) return null;
  const W = w;
  const H = h;
  const evalH = evalRow ? Math.min(46, H * 0.27) : 0;
  const body = H - evalH;
  const opY = arg ? -H / 2 + body * 0.36 : -H / 2 + body * 0.5;
  const argY = -H / 2 + body * 0.76;
  const evalY = H / 2 - evalH / 2;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      {glow > 0 && <circle r={Math.max(W, H) * 0.85} fill={`url(#${id}-glow-${tone})`} opacity={glow} />}
      <rect x={-W / 2} y={-H / 2 + 7} width={W} height={H} rx={18} fill={deep(tone)} opacity={0.9} />
      <rect
        x={-W / 2}
        y={-H / 2}
        width={W}
        height={H}
        rx={18}
        fill={`url(#${id}-card-${tone})`}
        stroke={bright(tone)}
        strokeWidth={2.5}
        strokeDasharray={dashed ? '10 8' : undefined}
      />
      <rect x={-W / 2 + 6} y={-H / 2 + 4} width={W - 12} height={Math.min(40, H * 0.3)} rx={14} fill={`url(#${id}-shine)`} />
      {opLit > 0 && <rect x={-W / 2 + 10} y={opY - opSize * 0.95} width={W - 20} height={opSize * 1.4} rx={10} fill="#ffffff" opacity={0.12 * opLit} />}
      {arg && argLit > 0 && <rect x={-W / 2 + 10} y={argY - argSize * 0.95} width={W - 20} height={argSize * 1.4} rx={10} fill="#ffffff" opacity={0.12 * argLit} />}
      <text y={opY} textAnchor="middle" fontFamily={UI} fontWeight={750} fontSize={opSize} fill={INK} opacity={0.8 + 0.2 * opLit}>
        {op}
      </text>
      {arg && (
        <text y={argY} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={argSize} fill={mix(bright(tone), '#ffffff', 0.35)} opacity={0.75 + 0.25 * argLit}>
          {arg}
        </text>
      )}
      {evalRow && (
        <g>
          <line x1={-W / 2 + 14} x2={W / 2 - 14} y1={H / 2 - evalH} y2={H / 2 - evalH} stroke={bright(tone)} strokeOpacity={0.35} />
          {evalLit > 0 && <rect x={-W / 2 + 4} y={H / 2 - evalH + 3} width={W - 8} height={evalH - 7} rx={12} fill={bright(tone)} opacity={0.28 * evalLit} />}
          {evalH >= 30 && evalText && (
            <text y={evalY + 7} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={mix(DIM, '#ffffff', evalLit)} opacity={0.9}>
              evaluate()
            </text>
          )}
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the program nest ─────────────────────────
// Leaf-relative geometry at scale 1: the Success(2) leaf is centred at (0,0); each wrapper adds a header band
// on top (op tag + function chip), padding at the sides and a thin evaluate strip at the bottom.
export const LEAF_W = 380;
export const LEAF_H = 160;
export const PAD = 18;
export const HEAD = 66;
export const BOT = 28;

export interface Level {
  tone: Tone;
  tag: string;
  chip: string;
  /** short name, used on a stack frame */
  name: string;
  okDot: boolean;
  errDot: boolean;
}
export const LEVELS: Level[] = [
  { tone: 'green', tag: 'Success', chip: '2', name: 'Success(2)', okDot: false, errDot: false },
  { tone: 'blue', tag: 'OnSuccess', chip: 'n => n × 21', name: 'n × 21', okDot: true, errDot: false },
  { tone: 'blue', tag: 'OnSuccess', chip: 'n => "answer: " + n', name: 'format', okDot: true, errDot: false },
  { tone: 'violet', tag: 'OnFailure', chip: 'recover', name: 'recover', okDot: false, errDot: true },
];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Rect of level i (1..3), leaf-relative at scale 1. Level 0 is the leaf. */
export function levelRect(i: number): Rect {
  return {
    x: -LEAF_W / 2 - i * PAD,
    y: -LEAF_H / 2 - i * HEAD,
    w: LEAF_W + 2 * i * PAD,
    h: LEAF_H + i * (HEAD + BOT),
  };
}
export const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
});
/** Centre of level i relative to the leaf, at scale 1. */
export function levelCenter(i: number): [number, number] {
  const r = levelRect(i);
  return [r.x + r.w / 2, r.y + r.h / 2];
}

/** The header of a wrapper: op tag on the left, function chip on the right. */
export function WrapperHeader({
  r,
  lv,
  o = 1,
  tagO = 1,
  chipO = 1,
  tagSize = 26,
  chipSize = 21,
}: {
  r: Rect;
  lv: Level;
  o?: number;
  tagO?: number;
  chipO?: number;
  tagSize?: number;
  chipSize?: number;
}) {
  if (o <= 0.002) return null;
  const cy = r.y + HEAD / 2 + 2;
  const cw = mw(lv.chip, chipSize) + 22;
  return (
    <g opacity={o}>
      <T x={r.x + PAD + 4} y={cy + tagSize * 0.36} size={tagSize} weight={750} anchor="start" color={bright(lv.tone)} o={tagO}>
        {lv.tag}
      </T>
      {chipO > 0.002 && (
        <g opacity={chipO}>
          <rect x={r.x + r.w - PAD - cw} y={cy - 19} width={cw} height={38} rx={10} fill="#0b0f17" stroke={bright(lv.tone)} strokeOpacity={0.55} />
          <text x={r.x + r.w - PAD - cw / 2} y={cy + chipSize * 0.36} textAnchor="middle" fontFamily={MONO} fontSize={chipSize} fill={INK}>
            {lv.chip}
          </text>
        </g>
      )}
    </g>
  );
}

export interface NestProps {
  id: string;
  /** leaf centre on the stage */
  ax: number;
  ay: number;
  s: number;
  /** growth of levels 1..3, each 0..1 */
  grow: [number, number, number];
  /** levels above this one are not drawn (peeled away) */
  top?: number;
  o?: number;
  /** the leaf card */
  leaf?: Partial<CardProps> & { show?: number };
  /** brightness on each level's outline, index 0..3 */
  lit?: number[];
  /** thin arrows from each wrapper down to the card it holds */
  link?: number;
  /** visibility of each wrapper's tag and chip, index 0..2 for levels 1..3 */
  tagO?: number[];
  chipO?: number[];
}

export function Nest({ id, ax, ay, s, grow, top = 3, o = 1, leaf, lit = [0, 0, 0, 0], link = 0, tagO = [1, 1, 1], chipO = [1, 1, 1] }: NestProps) {
  if (o <= 0.002) return null;
  // text never drops under ~21px on the stage: tags grow as the nest shrinks, chips leave
  const tagSize = Math.max(26, 21.5 / s);
  const chipFit = clamp((s - 0.9) / 0.07);
  const levels: ReactNode[] = [];
  for (let i = Math.min(3, top); i >= 1; i--) {
    const g = grow[i - 1];
    if (g <= 0.001) continue;
    const lv = LEVELS[i];
    const r = lerpRect(levelRect(i - 1), levelRect(i), smooth(g));
    const l = lit[i] ?? 0;
    levels.push(
      <g key={i} opacity={clamp(g * 3)}>
        <rect x={r.x} y={r.y + 6} width={r.w} height={r.h} rx={22} fill={deep(lv.tone)} opacity={0.85} />
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={22} fill={`url(#${id}-wrap-${lv.tone})`} stroke={mix(base(lv.tone), bright(lv.tone), 0.5 + 0.5 * l)} strokeWidth={2.5 + 2 * l} />
        <rect x={r.x + 6} y={r.y + 4} width={r.w - 12} height={30} rx={16} fill={`url(#${id}-shine)`} opacity={0.6} />
        <line x1={r.x + 16} x2={r.x + r.w - 16} y1={r.y + r.h - BOT * g} y2={r.y + r.h - BOT * g} stroke={bright(lv.tone)} strokeOpacity={0.25 * g} />
        <WrapperHeader r={r} lv={lv} o={clamp(g * 2 - 1)} tagO={tagO[i - 1] ?? 1} chipO={(chipO[i - 1] ?? 1) * chipFit} tagSize={tagSize} />
        {link > 0 && g > 0.99 && (
          <g opacity={link} stroke={bright(lv.tone)} strokeWidth={2.5} fill={bright(lv.tone)}>
            <line x1={r.x + PAD + 14} y1={r.y + HEAD - 8} x2={r.x + PAD + 14} y2={r.y + HEAD + 10} />
            <path d={`M${r.x + PAD + 7},${r.y + HEAD + 6} L${r.x + PAD + 14},${r.y + HEAD + 16} L${r.x + PAD + 21},${r.y + HEAD + 6} Z`} stroke="none" />
          </g>
        )}
      </g>,
    );
  }
  const lf = leaf ?? {};
  const show = lf.show ?? 1;
  return (
    <g transform={`translate(${ax},${ay}) scale(${s})`} opacity={o}>
      {levels}
      {show > 0.002 && (
        <Card
          id={id}
          x={0}
          y={0}
          w={LEAF_W}
          h={LEAF_H}
          tone="green"
          op='op: "Success"'
          arg="value: 2"
          opSize={Math.max(30, 22 / (s * (lf.s ?? 1)))}
          argSize={Math.max(26, 21 / (s * (lf.s ?? 1)))}
          evalText={s * (lf.s ?? 1) > 0.97}
          {...lf}
          o={show * (lf.o ?? 1)}
        />
      )}
    </g>
  );
}

// ───────────────────────── stack frame tab ─────────────────────────
export function FrameTab({
  x,
  y,
  w = 220,
  h = 64,
  tone,
  name,
  okDot,
  errDot,
  o = 1,
  lit = 0,
  okLit = 0,
  errLit = 0,
  dim = 0,
  ghost = false,
  size = 26,
}: {
  /** centre */
  x: number;
  y: number;
  w?: number;
  h?: number;
  tone: Tone;
  name: string;
  okDot: boolean;
  errDot: boolean;
  o?: number;
  lit?: number;
  okLit?: number;
  errLit?: number;
  dim?: number;
  ghost?: boolean;
  size?: number;
}) {
  if (o <= 0.002) return null;
  const dx = w / 2 - 26;
  return (
    <g transform={`translate(${x},${y})`} opacity={o * (1 - 0.55 * dim)}>
      {!ghost && <rect x={-w / 2} y={-h / 2 + 5} width={w} height={h} rx={12} fill={deep(tone)} />}
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={12}
        fill={ghost ? 'none' : mix(base(tone), '#0b0f17', 0.45 - 0.25 * lit)}
        stroke={ghost ? bright(tone) : mix(bright(tone), '#ffffff', lit * 0.6)}
        strokeWidth={ghost ? 2.5 : 2 + 2 * lit}
        strokeDasharray={ghost ? '9 7' : undefined}
      />
      <text x={-w / 2 + 18} y={size * 0.36} fontFamily={UI} fontWeight={700} fontSize={size} fill={ghost ? DIM : INK}>
        {name}
      </text>
      {okDot && !ghost && (
        <g>
          {okLit > 0 && <circle cx={dx - (errDot ? 30 : 0)} cy={0} r={22} fill="#2f9e6e" opacity={0.35 * okLit} />}
          <circle cx={dx - (errDot ? 30 : 0)} cy={0} r={11} fill={mix('#1f6b4b', '#74e8b4', okLit)} stroke="#74e8b4" strokeWidth={2} />
        </g>
      )}
      {errDot && !ghost && (
        <g>
          {errLit > 0 && <circle cx={dx} cy={0} r={22} fill="#d6202b" opacity={0.4 * errLit} />}
          <circle cx={dx} cy={0} r={11} fill={mix('#8a1d24', '#ff8086', errLit)} stroke="#ff8086" strokeWidth={2} />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── machine parts ─────────────────────────
/** The fiber's body: a steel panel with a rim of light and a title. */
export function MachinePanel({ id, x, y, w, h, o = 1, glow = 0, tint = '#74e8b4', children }: { id: string; x: number; y: number; w: number; h: number; o?: number; glow?: number; tint?: string; children?: ReactNode }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      <rect x={x} y={y + 10} width={w} height={h} rx={30} fill="#05070c" opacity={0.55} />
      <rect x={x} y={y} width={w} height={h} rx={30} fill={`url(#${id}-steel)`} stroke={mix('#5b6b85', tint, glow)} strokeWidth={2.5 + 2 * glow} />
      <rect x={x + 8} y={y + 6} width={w - 16} height={46} rx={24} fill={`url(#${id}-shine)`} opacity={0.35} />
      {children}
    </g>
  );
}

/** The 'current' slot: a dashed well that turns solid once it holds a card. */
export function Slot({ x, y, w, h, solid = 1, o = 1, glow = 0, color = '#8da2be' }: { x: number; y: number; w: number; h: number; solid?: number; o?: number; glow?: number; color?: string }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      <rect x={x} y={y} width={w} height={h} rx={22} fill="#090d15" opacity={0.75} />
      <rect x={x} y={y} width={w} height={h} rx={22} fill="none" stroke={mix(color, '#ffffff', glow * 0.5)} strokeWidth={2.5 + glow * 2} strokeDasharray={solid >= 1 ? undefined : `${10 + 30 * solid} ${9 * (1 - solid) + 0.01}`} />
    </g>
  );
}

/** The stack column: a tall glass tube. */
export function Column({ id, x, y, w, h, o = 1, glow = 0 }: { id: string; x: number; y: number; w: number; h: number; o?: number; glow?: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      <rect x={x} y={y} width={w} height={h} rx={18} fill="#080b12" opacity={0.85} />
      <rect x={x} y={y} width={w} height={h} rx={18} fill={`url(#${id}-glass)`} stroke={mix('#5b6b85', '#c4cedc', glow)} strokeWidth={2 + glow * 2} />
      <line x1={x + 14} x2={x + w - 14} y1={y + h - 6} y2={y + h - 6} stroke="#8da2be" strokeOpacity={0.4} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** The interruptible switch: a pill with a knob, green when on, slate when off. */
export function Switch({ x, y, on, o = 1, glow = 0, s = 1 }: { x: number; y: number; on: number; o?: number; glow?: number; s?: number }) {
  if (o <= 0.002) return null;
  const w = 92;
  const h = 44;
  const knob = lerp(-w / 2 + h / 2, w / 2 - h / 2, on);
  const fill = mix('#3a4559', '#2f9e6e', on);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      {glow > 0 && <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} rx={(h + 20) / 2} fill={on > 0.5 ? '#2f9e6e' : '#0f9d9a'} opacity={0.35 * glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={mix('#8da2be', '#74e8b4', on)} strokeWidth={2} />
      <circle cx={knob} cy={0} r={h / 2 - 5} fill="#f1f5f9" />
    </g>
  );
}

/** The teal shield: a half-dome over [x, x+w], resting on y (its base). `drop` 0..1 brings it down from above. */
export function Shield({ id, x, y, w, h, drop, o = 1 }: { id: string; x: number; y: number; w: number; h: number; drop: number; o?: number }) {
  if (drop <= 0.002 || o <= 0.002) return null;
  const lift = (1 - drop) * 120;
  const cx = x + w / 2;
  const by = y - lift;
  const d = `M${x},${by} L${x},${by - h * 0.45} Q${x},${by - h} ${cx},${by - h} Q${x + w},${by - h} ${x + w},${by - h * 0.45} L${x + w},${by}`;
  return (
    <g opacity={o * clamp(drop * 1.6)}>
      <path d={d + ' Z'} fill={`url(#${id}-shield)`} />
      <path d={d} fill="none" stroke="#4fe6e0" strokeWidth={4} strokeLinejoin="round" />
      <path d={`M${x + 18},${by - h * 0.45} Q${x + 18},${by - h + 18} ${cx},${by - h + 18}`} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={3} />
    </g>
  );
}

export type ExitKind = 'success' | 'failure' | 'interrupt';
/** A round token carrying a final result. */
export function ExitToken({ id, x, y, r = 46, kind, label, o = 1, s = 1, sub }: { id: string; x: number; y: number; r?: number; kind: ExitKind; label?: string; o?: number; s?: number; sub?: string }) {
  if (o <= 0.002 || s <= 0.01) return null;
  const tone: Tone = kind === 'success' ? 'green' : 'red';
  const clip = `${id}-tok-${Math.round(x)}-${Math.round(y)}`;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <circle r={r * 1.7} fill={`url(#${id}-glow-${tone})`} opacity={0.8} />
      <circle r={r} cy={5} fill={deep(tone)} />
      <circle r={r} fill={`url(#${id}-card-${tone})`} stroke={bright(tone)} strokeWidth={3} />
      {kind === 'interrupt' && (
        <g>
          <clipPath id={clip}>
            <circle r={r - 2} />
          </clipPath>
          <g clipPath={`url(#${clip})`} stroke="#ffffff" strokeOpacity={0.22} strokeWidth={9}>
            {[-3, -2, -1, 0, 1, 2, 3].map((k) => (
              <line key={k} x1={k * 22 - r} y1={r} x2={k * 22 + r} y2={-r} />
            ))}
          </g>
        </g>
      )}
      <ellipse cx={0} cy={-r * 0.45} rx={r * 0.62} ry={r * 0.3} fill="#ffffff" opacity={0.14} />
      {label && (
        <text y={sub ? -2 : r * 0.16} textAnchor="middle" fontFamily={UI} fontWeight={750} fontSize={Math.max(20, r * 0.42)} fill={INK}>
          {label}
        </text>
      )}
      {sub && (
        <text y={r * 0.46} textAnchor="middle" fontFamily={MONO} fontSize={Math.max(20, r * 0.34)} fill={INK} opacity={0.9}>
          {sub}
        </text>
      )}
    </g>
  );
}

/** A loop of arrows around a rounded rectangle, flowing with `phase` (any number; 1 = one dash period). */
export function LoopRing({ x, y, w, h, r = 40, phase, color = '#8da2be', o = 1, width = 4 }: { x: number; y: number; w: number; h: number; r?: number; phase: number; color?: string; o?: number; width?: number }) {
  if (o <= 0.002) return null;
  const per = 2 * (w + h) - 8 * r + 2 * Math.PI * r;
  const n = Math.max(6, Math.round(per / 90));
  const dash = per / n;
  const d = `M${x + r},${y} H${x + w - r} A${r},${r} 0 0 1 ${x + w},${y + r} V${y + h - r} A${r},${r} 0 0 1 ${x + w - r},${y + h} H${x + r} A${r},${r} 0 0 1 ${x},${y + h - r} V${y + r} A${r},${r} 0 0 1 ${x + r},${y} Z`;
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={`${dash * 0.55} ${dash * 0.45}`}
      strokeDashoffset={-phase * dash}
      opacity={o}
    />
  );
}

/** A point and heading at fraction u (0..1, clockwise from the top-left corner's end) along a rounded rectangle. */
export function rrPoint(x: number, y: number, w: number, h: number, r: number, u: number): [number, number, number] {
  const sides = [w - 2 * r, h - 2 * r, w - 2 * r, h - 2 * r];
  const arc = (Math.PI * r) / 2;
  const per = sides.reduce((a, b) => a + b, 0) + 4 * arc;
  let d = (((u % 1) + 1) % 1) * per;
  const corners: [number, number, number][] = [
    [x + w - r, y + r, -Math.PI / 2],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, Math.PI / 2],
    [x + r, y + r, Math.PI],
  ];
  const starts: [number, number, number][] = [
    [x + r, y, 0],
    [x + w, y + r, Math.PI / 2],
    [x + w - r, y + h, Math.PI],
    [x, y + h - r, -Math.PI / 2],
  ];
  for (let k = 0; k < 4; k++) {
    const [sx, sy, a] = starts[k];
    if (d <= sides[k]) return [sx + Math.cos(a) * d, sy + Math.sin(a) * d, a];
    d -= sides[k];
    if (d <= arc) {
      const [cx, cy, a0] = corners[k];
      const th = a0 + d / r;
      return [cx + r * Math.cos(th), cy + r * Math.sin(th), th + Math.PI / 2];
    }
    d -= arc;
  }
  return [x + r, y, 0];
}

/** The run loop's wheel: a thin rounded loop around a slot, drawn in by `draw`, with arrowheads riding it at `phase`. */
export function Wheel({ x, y, w, h, r = 36, phase, draw = 1, color = '#c4cedc', o = 1, heads = 4, width = 3 }: { x: number; y: number; w: number; h: number; r?: number; phase: number; draw?: number; color?: string; o?: number; heads?: number; width?: number }) {
  if (o <= 0.002 || draw <= 0) return null;
  const per = 2 * (w + h) - 8 * r + 2 * Math.PI * r;
  const d = `M${x + r},${y} H${x + w - r} A${r},${r} 0 0 1 ${x + w},${y + r} V${y + h - r} A${r},${r} 0 0 1 ${x + w - r},${y + h} H${x + r} A${r},${r} 0 0 1 ${x},${y + h - r} V${y + r} A${r},${r} 0 0 1 ${x + r},${y} Z`;
  return (
    <g opacity={o}>
      <path d={d} fill="none" stroke={color} strokeOpacity={0.55} strokeWidth={width} strokeDasharray={per} strokeDashoffset={per * (1 - clamp(draw))} />
      {draw >= 1 &&
        Array.from({ length: heads }, (_, k) => {
          const [px, py, a] = rrPoint(x, y, w, h, r, phase + k / heads);
          const deg = (a * 180) / Math.PI;
          return <path key={k} d="M-9,-10 L9,0 L-9,10 Z" fill={color} transform={`translate(${px},${py}) rotate(${deg})`} />;
        })}
    </g>
  );
}

/** A fiber as a small chip: a rounded panel with its name and a tiny stack inside. */
export function FiberChip({ id, x, y, w = 170, h = 74, name, o = 1, s = 1, tone = 'gray', glow = 0, children }: { id: string; x: number; y: number; w?: number; h?: number; name: string; o?: number; s?: number; tone?: Tone; glow?: number; children?: ReactNode }) {
  if (o <= 0.002 || s <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      {glow > 0 && <rect x={-w / 2 - 12} y={-h / 2 - 12} width={w + 24} height={h + 24} rx={24} fill={base(tone)} opacity={0.28 * glow} />}
      <rect x={-w / 2} y={-h / 2 + 6} width={w} height={h} rx={16} fill="#05070c" opacity={0.6} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill={`url(#${id}-steel)`} stroke={mix('#7a8aa6', bright(tone), tone === 'gray' ? 0.3 : 0.8)} strokeWidth={2.5} />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={w / 2 - 34} y={h / 2 - 16 - k * 13} width={20} height={9} rx={3} fill={bright(tone)} opacity={0.55} />
      ))}
      <text x={-w / 2 + 18} y={9} fontFamily={UI} fontWeight={750} fontSize={28} fill={INK}>
        {name}
      </text>
      {children}
    </g>
  );
}

/** Slow drifting dust, for life underneath. Positions are fixed at module scope by the caller. */
export function Dust({ pts, t, o = 1, color = '#8da2be' }: { pts: [number, number, number, number][]; t: number; o?: number; color?: string }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o} fill={color}>
      {pts.map(([x, y, r, sp], i) => {
        const yy = ((y - t * sp * 6) % 760 + 760) % 760 - 20;
        const xx = x + Math.sin(t * 0.21 + i) * 14;
        return <circle key={i} cx={xx} cy={yy} r={r} opacity={0.12 + 0.12 * Math.sin(i * 1.7 + t * 0.5) ** 2} />;
      })}
    </g>
  );
}

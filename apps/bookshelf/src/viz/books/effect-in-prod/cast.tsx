// Effect in Prod: the recurring cast. The teal request token; the fiber, a rounded bar that fills as it runs (red
// outline when detached); the grey dashed scope outline (solid once closed); red failure and green success dots; the
// amber armour of an uninterruptible region; and the small tiles the last chapter lines up.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, ease } from '../../core';
import type { ChannelRef, Ease, SceneState, Timeline } from '../../core';

// ───────────────────────── palette ─────────────────────────
// The plan's teal (#198a8a) is the deep end of the fiber's gradient; lighter tints carry it on a dark stage.
export const TEAL_HI = '#6fe3d8';
export const TEAL = '#27aaa2';
export const TEAL_DEEP = '#198a8a';
export const TEAL_TXT = '#7eeadf';
export const RED = '#e5534f'; // failure, danger, detached
export const RED_TXT = '#ff8b86';
export const GREEN = '#3fb95a'; // success
export const GREEN_TXT = '#74e08e';
export const SCOPE = '#9fb0c2'; // scope outlines
export const AMBER = '#f5b82e'; // armour: uninterruptible
export const AMBER_TXT = '#ffd36b';
export const GREY = '#5b6779';
export const INK = '#eef2f7';
export const DIM = '#aab6c8';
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
const mixCache = new Map<string, (u: number) => string>();
export const mix = (a: string, b: string, u: number) => {
  const k = a + b;
  let f = mixCache.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixCache.set(k, f);
  }
  return f(clamp(u));
};
/** A rough width of sans-serif text. */
export const uw = (text: string, fs: number, bold = true) => text.length * fs * (bold ? 0.56 : 0.52);
export const mw = (text: string, fs: number) => text.length * fs * 0.6;
/** A slow pulse 0..1 from seconds. */
export const wave = (t: number, period = 2.4) => 0.5 - 0.5 * Math.cos((t / period) * Math.PI * 2);
export const frac = (v: number) => v - Math.floor(v);

/** A window keyed to a moment: 0 before `at`, eased to 1 over `dur`. `T` is the chapter's linear clock channel. */
export const win = (T: number, at: number, dur: number, e: Ease = ease.enter) => e(clamp((T - at) / dur));
/** In at `a` over `da`, out at `b` over `db`. */
export const env = (T: number, a: number, da: number, b: number, db = 0.5) =>
  win(T, a, da) * (1 - win(T, b, db, ease.move));
/** A one-shot bump 0→1→0 over `dur` starting at `at`. */
export const bump = (T: number, at: number, dur = 0.9) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI);
};

/** Deterministic hash noise in 0..1, for fixed scatter that needs no PRNG state. */
export const hash = (i: number, salt = 0) => frac(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453);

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
/** Put once in every chapter's <defs>; `g` is unique to the chapter, like effect-in-prod-1. */
export function CastDefs({ g }: { g: string }) {
  const lin = (name: string, stops: [number, string, number?][]) => (
    <linearGradient id={`${g}-${name}`} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, c, a], i) => (
        <stop key={i} offset={o} stopColor={c} stopOpacity={a ?? 1} />
      ))}
    </linearGradient>
  );
  return (
    <>
      {lin('teal', [
        [0, '#7ae8dd'],
        [0.45, '#2fb3aa'],
        [1, '#136a67'],
      ])}
      {lin('red', [
        [0, '#ff8f8a'],
        [0.45, '#e5534f'],
        [1, '#8f2523'],
      ])}
      {lin('green', [
        [0, '#8ce8a2'],
        [0.45, '#3fb95a'],
        [1, '#1f6f33'],
      ])}
      {lin('amber', [
        [0, '#ffe08a'],
        [0.45, '#f5b82e'],
        [1, '#9a6a0a'],
      ])}
      {lin('grey', [
        [0, '#8a96a8'],
        [0.45, '#5b6779'],
        [1, '#343c4a'],
      ])}
      {lin('track', [
        [0, '#1f2938'],
        [1, '#121925'],
      ])}
      {lin('shine', [
        [0, '#ffffff', 0.5],
        [0.5, '#ffffff', 0.08],
        [1, '#ffffff', 0],
      ])}
      <radialGradient id={`${g}-pool`} cx="0.5" cy="0.45" r="0.55">
        <stop offset="0" stopColor="#3fb3aa" stopOpacity="0.13" />
        <stop offset="0.6" stopColor="#3fb3aa" stopOpacity="0.04" />
        <stop offset="1" stopColor="#3fb3aa" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${g}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${g}-shadow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000000" stopOpacity="0.5" />
        <stop offset="1" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${g}-ball-teal`} cx="0.38" cy="0.32" r="0.7">
        <stop offset="0" stopColor="#b6fff6" />
        <stop offset="0.4" stopColor="#2fb3aa" />
        <stop offset="1" stopColor="#0f5654" />
      </radialGradient>
      <radialGradient id={`${g}-ball-red`} cx="0.38" cy="0.32" r="0.7">
        <stop offset="0" stopColor="#ffc2bf" />
        <stop offset="0.4" stopColor="#e5534f" />
        <stop offset="1" stopColor="#701b19" />
      </radialGradient>
      <radialGradient id={`${g}-ball-green`} cx="0.38" cy="0.32" r="0.7">
        <stop offset="0" stopColor="#c9ffd5" />
        <stop offset="0.4" stopColor="#3fb95a" />
        <stop offset="1" stopColor="#185a28" />
      </radialGradient>
      <radialGradient id={`${g}-ball-grey`} cx="0.38" cy="0.32" r="0.7">
        <stop offset="0" stopColor="#c7d0dc" />
        <stop offset="0.4" stopColor="#5b6779" />
        <stop offset="1" stopColor="#262c37" />
      </radialGradient>
      <radialGradient id={`${g}-ball-amber`} cx="0.38" cy="0.32" r="0.7">
        <stop offset="0" stopColor="#fff1c2" />
        <stop offset="0.4" stopColor="#f5b82e" />
        <stop offset="1" stopColor="#7a5206" />
      </radialGradient>
    </>
  );
}

export type Tone = 'teal' | 'red' | 'green' | 'amber' | 'grey';
export const TONE_COLOR: Record<Tone, string> = { teal: TEAL, red: RED, green: GREEN, amber: AMBER, grey: GREY };

// ───────────────────────── backdrop ─────────────────────────
const MOTES = Array.from({ length: 28 }, (_, i) => ({
  x: 60 + hash(i, 1) * 1160,
  y: 60 + hash(i, 2) * 520,
  r: 1.1 + hash(i, 3) * 1.6,
  sp: 3 + hash(i, 4) * 7,
}));
/** A soft pool of light behind the hero and a few slow motes, so the dark has depth and is never quite still. */
export function Backdrop({ g, t, cx = 640, cy = 320 }: { g: string; t: number; cx?: number; cy?: number }) {
  return (
    <g pointerEvents="none">
      <ellipse cx={cx} cy={cy} rx={700} ry={400} fill={`url(#${g}-pool)`} />
      {MOTES.map((m, i) => {
        const y = 40 + ((m.y - t * m.sp - 40 + 1040) % 520);
        const o = 0.08 + 0.12 * wave(t + i * 0.7, 5 + (i % 4));
        return <circle key={i} cx={m.x + Math.sin(t * 0.2 + i) * 8} cy={y} r={m.r} fill="#cfe9e6" opacity={o} />;
      })}
    </g>
  );
}

// ───────────────────────── text ─────────────────────────
export function Label({
  x,
  y,
  text,
  fs = 28,
  color = INK,
  o = 1,
  anchor = 'middle',
  weight = 650,
  mono = false,
  halo = true,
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
  halo?: boolean;
}) {
  if (o <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      opacity={clamp(o)}
      fontSize={fs}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      textAnchor={anchor}
      stroke={halo ? '#070a10' : undefined}
      strokeWidth={halo ? Math.max(4, fs * 0.2) : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

/** A rounded tag: a word on a tinted plate, sitting beside the thing it names. */
export function Tag({
  x,
  y,
  text,
  color = INK,
  fs = 24,
  o = 1,
  anchor = 'middle',
  s = 1,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  fs?: number;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  s?: number;
}) {
  if (o <= 0.01) return null;
  const w = uw(text, fs) + fs * 1.1;
  const h = fs * 1.55;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return (
    <g opacity={clamp(o)} transform={`translate(${x0 + w / 2} ${y}) scale(${s}) translate(${-w / 2} 0)`}>
      <rect x={0} y={-h / 2} width={w} height={h} rx={h / 2} fill="#0b1018" stroke={color} strokeWidth={2} strokeOpacity={0.85} />
      <rect x={0} y={-h / 2} width={w} height={h} rx={h / 2} fill={color} opacity={0.14} />
      <text x={w / 2} y={fs * 0.35} fill={color} fontSize={fs} fontFamily={UI} fontWeight={700} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

// ───────────────────────── the fiber ─────────────────────────
/**
 * A fiber: a rounded bar on a dark track that fills left to right as it runs. `sheen` (0..1) sweeps a highlight along
 * the filled part, so a running fiber is visibly alive. `ring` draws an outline in that colour (red for detached).
 */
export function Fiber({
  g,
  x,
  y,
  w,
  h = 56,
  fill = 1,
  tone = 'teal',
  label,
  fs = 26,
  o = 1,
  s = 1,
  sheen,
  ring,
  ringW = 4,
  glow = 0,
  labelColor = INK,
  track = true,
}: {
  g: string;
  /** centre */
  x: number;
  y: number;
  w: number;
  h?: number;
  fill?: number;
  tone?: Tone;
  label?: string;
  fs?: number;
  o?: number;
  s?: number;
  sheen?: number;
  ring?: string;
  ringW?: number;
  glow?: number;
  labelColor?: string;
  track?: boolean;
}) {
  if (o <= 0.01 || s <= 0.01) return null;
  const r = h / 2;
  const fw = fill <= 0 ? 0 : Math.max(h * 0.9, w * clamp(fill));
  const x0 = -w / 2;
  const sx = sheen === undefined ? null : x0 + fw * frac(sheen);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp(o)}>
      <ellipse cx={0} cy={r + 10} rx={w * 0.55} ry={14} fill={`url(#${g}-shadow)`} />
      {glow > 0.01 && (
        <ellipse cx={0} cy={0} rx={w * 0.62 + 30} ry={h * 1.1} fill={TONE_COLOR[tone]} opacity={0.18 * glow} />
      )}
      {track && <rect x={x0} y={-r} width={w} height={h} rx={r} fill={`url(#${g}-track)`} stroke="#334055" strokeWidth={2} />}
      {fw > 0 && (
        <>
          <rect x={x0} y={-r} width={fw} height={h} rx={r} fill={`url(#${g}-${tone})`} />
          <rect x={x0 + 6} y={-r + 4} width={Math.max(0, fw - 12)} height={h * 0.42} rx={h * 0.21} fill={`url(#${g}-shine)`} />
          {sx !== null && fw > h * 1.4 && (
            <rect
              x={clamp(sx - 22, x0 + 4, x0 + fw - 20)}
              y={-r + 3}
              width={18}
              height={h - 6}
              rx={9}
              fill="#ffffff"
              opacity={0.22}
            />
          )}
        </>
      )}
      {ring && <rect x={x0 - 3} y={-r - 3} width={w + 6} height={h + 6} rx={r + 3} fill="none" stroke={ring} strokeWidth={ringW} />}
      {label && (
        <text
          x={0}
          y={fs * 0.36}
          fill={labelColor}
          fontSize={fs}
          fontFamily={UI}
          fontWeight={700}
          textAnchor="middle"
          stroke="#06302e"
          strokeOpacity={0.55}
          strokeWidth={3}
          paintOrder="stroke"
        >
          {label}
        </text>
      )}
    </g>
  );
}

// ───────────────────────── request token ─────────────────────────
/** The request: a large teal rounded token that we follow through the book. */
export function RequestToken({
  g,
  x,
  y,
  w = 230,
  h = 70,
  o = 1,
  s = 1,
  label = 'request',
  tone = 'teal',
  fs = 32,
  glow = 0.6,
}: {
  g: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  o?: number;
  s?: number;
  label?: string;
  tone?: Tone;
  fs?: number;
  glow?: number;
}) {
  if (o <= 0.01 || s <= 0.01) return null;
  const r = h * 0.32;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp(o)}>
      <ellipse cx={0} cy={h / 2 + 12} rx={w * 0.55} ry={16} fill={`url(#${g}-shadow)`} />
      <ellipse cx={0} cy={0} rx={w * 0.75} ry={h * 1.2} fill={TONE_COLOR[tone]} opacity={0.12 * glow} />
      <rect x={-w / 2} y={-h / 2 + 6} width={w} height={h} rx={r} fill="#0a3533" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} fill={`url(#${g}-${tone})`} />
      <rect x={-w / 2 + 8} y={-h / 2 + 5} width={w - 16} height={h * 0.4} rx={r * 0.7} fill={`url(#${g}-shine)`} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} fill="none" stroke="#c9fff8" strokeOpacity={0.45} strokeWidth={2} />
      <text
        x={0}
        y={fs * 0.36}
        fill="#ffffff"
        fontSize={fs}
        fontFamily={UI}
        fontWeight={800}
        textAnchor="middle"
        stroke="#073b38"
        strokeOpacity={0.6}
        strokeWidth={3}
        paintOrder="stroke"
      >
        {label}
      </text>
    </g>
  );
}

// ───────────────────────── scope ─────────────────────────
/** A scope: a big dashed rounded outline; `closed` 0..1 turns the dashes solid. `draw` 0..1 draws it on. */
export function ScopeOutline({
  x,
  y,
  w,
  h,
  draw = 1,
  closed = 0,
  o = 1,
  color = SCOPE,
  r = 34,
  label,
  labelO = 1,
  flash = 0,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  draw?: number;
  closed?: number;
  o?: number;
  color?: string;
  r?: number;
  label?: string;
  labelO?: number;
  flash?: number;
}) {
  if (o <= 0.01 || draw <= 0.001) return null;
  const per = 2 * (w + h) - (8 - 2 * Math.PI) * r;
  const dash = lerp(18, per, closed * closed);
  const gap = lerp(12, 0, closed);
  const c = flash > 0 ? mix(color, '#ffffff', flash * 0.6) : color;
  return (
    <g opacity={clamp(o)}>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={color} opacity={0.05 + 0.05 * closed} />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill="none"
        stroke={c}
        strokeWidth={3.5 + 1.5 * closed + 2 * flash}
        strokeDasharray={draw < 1 ? `${per * draw} ${per}` : `${dash} ${gap}`}
        strokeLinecap="round"
      />
      {label && <Label x={x + 26} y={y - 14} text={label} fs={28} color={c} anchor="start" o={labelO * clamp(draw * 2 - 1)} />}
    </g>
  );
}

// ───────────────────────── dots and marks ─────────────────────────
/** A shaded ball: red for a failed attempt, green for a success, teal for the request. */
export function Ball({ g, x, y, r, tone = 'teal', o = 1, glow = 0 }: { g: string; x: number; y: number; r: number; tone?: Tone; o?: number; glow?: number }) {
  if (o <= 0.01 || r <= 0.1) return null;
  return (
    <g opacity={clamp(o)}>
      {glow > 0.01 && <circle cx={x} cy={y} r={r * 2.4} fill={TONE_COLOR[tone]} opacity={0.22 * glow} />}
      <circle cx={x} cy={y} r={r} fill={`url(#${g}-ball-${tone})`} />
    </g>
  );
}

export function Check({ x, y, size = 24, color = '#ffffff', w = 5, u = 1, o = 1 }: { x: number; y: number; size?: number; color?: string; w?: number; u?: number; o?: number }) {
  if (u <= 0.01 || o <= 0.01) return null;
  const L = size * 1.9;
  return (
    <path
      d={`M${x - size * 0.55} ${y + size * 0.02} L${x - size * 0.12} ${y + size * 0.45} L${x + size * 0.6} ${y - size * 0.42}`}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={`${L * u} ${L}`}
      opacity={o}
    />
  );
}

export function Cross({ x, y, size = 20, color = '#ffffff', w = 5, u = 1, o = 1 }: { x: number; y: number; size?: number; color?: string; w?: number; u?: number; o?: number }) {
  if (u <= 0.01 || o <= 0.01) return null;
  const a = clamp(u * 2);
  const b = clamp(u * 2 - 1);
  return (
    <g stroke={color} strokeWidth={w} strokeLinecap="round" opacity={o}>
      <line x1={x - size / 2} y1={y - size / 2} x2={x - size / 2 + size * a} y2={y - size / 2 + size * a} />
      {b > 0 && <line x1={x + size / 2} y1={y - size / 2} x2={x + size / 2 - size * b} y2={y - size / 2 + size * b} />}
    </g>
  );
}

/** A small clock face; `hand` 0..1 is a full turn. */
export function ClockFace({ x, y, r, hand = 0, color = INK, o = 1, sweep = 0, sweepColor = AMBER }: { x: number; y: number; r: number; hand?: number; color?: string; o?: number; sweep?: number; sweepColor?: string }) {
  if (o <= 0.01) return null;
  const a = hand * Math.PI * 2 - Math.PI / 2;
  const sw = clamp(sweep);
  const ea = sw * Math.PI * 2 - Math.PI / 2;
  const large = sw > 0.5 ? 1 : 0;
  return (
    <g opacity={clamp(o)}>
      <circle cx={x} cy={y} r={r} fill="#0d141f" stroke={color} strokeWidth={3} />
      {sw > 0.001 && sw < 0.999 && (
        <path
          d={`M${x} ${y} L${x} ${y - r + 4} A${r - 4} ${r - 4} 0 ${large} 1 ${x + (r - 4) * Math.cos(ea)} ${y + (r - 4) * Math.sin(ea)} Z`}
          fill={sweepColor}
          opacity={0.45}
        />
      )}
      {sw >= 0.999 && <circle cx={x} cy={y} r={r - 4} fill={sweepColor} opacity={0.45} />}
      {Array.from({ length: 12 }, (_, i) => {
        const t = (i / 12) * Math.PI * 2;
        return <line key={i} x1={x + Math.cos(t) * (r - 3)} y1={y + Math.sin(t) * (r - 3)} x2={x + Math.cos(t) * (r - (i % 3 ? 7 : 11))} y2={y + Math.sin(t) * (r - (i % 3 ? 7 : 11))} stroke={color} strokeWidth={i % 3 ? 1.5 : 2.5} opacity={0.7} />;
      })}
      <line x1={x} y1={y} x2={x + Math.cos(a) * r * 0.72} y2={y + Math.sin(a) * r * 0.72} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={3.5} fill={color} />
    </g>
  );
}

// ───────────────────────── crumble ─────────────────────────
const crumbleCache = new Map<number, { fx: number; fy: number; dx: number; dy: number; r: number; d: number }[]>();
function crumbleBits(seed: number) {
  let c = crumbleCache.get(seed);
  if (!c) {
    c = Array.from({ length: 34 }, (_, i) => ({
      fx: hash(i, seed),
      fy: hash(i, seed + 0.5),
      dx: (hash(i, seed + 1.3) - 0.5) * 90,
      dy: -20 - hash(i, seed + 2.1) * 70,
      r: 2 + hash(i, seed + 3.7) * 3.5,
      d: hash(i, seed + 4.9) * 0.35,
    }));
    crumbleCache.set(seed, c);
  }
  return c;
}
/** A thing dissolving into drifting dots: `u` 0..1 from intact to gone. Draw it where the thing was. */
export function Crumble({ x, y, w, h, u, color = RED, seed = 1 }: { x: number; y: number; w: number; h: number; u: number; color?: string; seed?: number }) {
  if (u <= 0.001 || u >= 0.999) return null;
  return (
    <g>
      {crumbleBits(seed).map((b, i) => {
        const k = clamp((u - b.d) / (1 - b.d));
        if (k <= 0 || k >= 1) return null;
        const e = 1 - (1 - k) * (1 - k);
        return (
          <circle
            key={i}
            cx={x - w / 2 + b.fx * w + b.dx * e}
            cy={y - h / 2 + b.fy * h + b.dy * e}
            r={b.r * (1 - k * 0.6)}
            fill={color}
            opacity={(1 - k) * 0.9}
          />
        );
      })}
    </g>
  );
}

// ───────────────────────── a little helper ─────────────────────────
export function When({ on, children }: { on: boolean; children: ReactNode }) {
  return on ? <>{children}</> : null;
}

/** An arrow from (x1,y1) to (x2,y2), drawn on by `u`. */
export function Arrow({ x1, y1, x2, y2, u = 1, color = INK, w = 4, o = 1, head = 14, dash }: { x1: number; y1: number; x2: number; y2: number; u?: number; color?: string; w?: number; o?: number; head?: number; dash?: string }) {
  if (u <= 0.01 || o <= 0.01) return null;
  const ex = lerp(x1, x2, u);
  const ey = lerp(y1, y2, u);
  const a = Math.atan2(y2 - y1, x2 - x1);
  return (
    <g opacity={clamp(o)}>
      <line x1={x1} y1={y1} x2={ex - Math.cos(a) * head * 0.6} y2={ey - Math.sin(a) * head * 0.6} stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} />
      <path
        d={`M${ex} ${ey} L${ex - Math.cos(a - 0.45) * head} ${ey - Math.sin(a - 0.45) * head} L${ex - Math.cos(a + 0.45) * head} ${ey - Math.sin(a + 0.45) * head} Z`}
        fill={color}
      />
    </g>
  );
}

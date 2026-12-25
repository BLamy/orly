// A Week With Replay QA: the recurring cast. The app as a tilted field of dots (grey-blue until
// walked, mint once walked), the amber agent in its browser frame, the tape (a film strip with a
// mint playhead), the red break, the 'you' card, the checkout screen, and a few small icons.
// Every chapter draws them from here so they keep one look and one colour.
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------
export const MINT = '#34d399';
export const MINT_LIT = '#a7f3d0';
export const RED = '#fb7185';
export const RED_DEEP = '#9f1239';
export const AMBER = '#fbbf24';
export const AMBER_LIT = '#fde68a';
export const DOT = '#5b6f93'; // an unwalked moment, grey-blue
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const SHEET = '#141b2b'; // a card or a page
export const SHEET_TOP = '#1d2638';
export const EDGE = '#3a4761';
export const BAR = '#4a5876'; // grey bars inside a tiny screen

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const smooth = (u: number): number => u * u * (3 - 2 * u);
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const hash = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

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
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : UI}
      fontStyle={italic ? 'italic' : undefined}
      opacity={opacity}
      style={
        halo
          ? { paintOrder: 'stroke', stroke: colors.BG, strokeWidth: Math.max(4, size * 0.18), strokeLinejoin: 'round' }
          : undefined
      }
    >
      {children}
    </text>
  );
}

/** A rounded pill with a word in it. */
export function Chip({
  x,
  y,
  text,
  color,
  size = 24,
  opacity = 1,
  filled = false,
  anchor = 'middle',
  scale = 1,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  size?: number;
  opacity?: number;
  filled?: boolean;
  anchor?: 'start' | 'middle' | 'end';
  scale?: number;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const w = text.length * size * 0.56 + size * 1.2;
  const h = size * 1.55;
  const x0 = anchor === 'start' ? 0 : anchor === 'end' ? -w : -w / 2;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <rect
        x={x0}
        y={-h / 2}
        width={w}
        height={h}
        rx={h / 2}
        fill={filled ? color : '#0d1220'}
        fillOpacity={filled ? 0.95 : 0.9}
        stroke={color}
        strokeWidth={2.5}
      />
      <text
        x={x0 + w / 2}
        y={size * 0.36}
        fontSize={size}
        fontFamily={UI}
        fontWeight={700}
        textAnchor="middle"
        fill={filled ? '#0b1020' : color}
      >
        {text}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// The field: the app as 26 by 16 moments on a tilted plane (an example app).
// u runs left to right (0..25), v from far (0) to near (15).
// ---------------------------------------------------------------------------
export const COLS = 26;
export const ROWS = 16;
export const N_DOTS = COLS * ROWS;
export const idx = (i: number, j: number): number => j * COLS + i;

const jrand = mulberry32(731);
/** world position of every dot, a little jittered so it reads as a place, not graph paper */
export const DOT_UV: { u: number; v: number }[] = Array.from({ length: N_DOTS }, (_, k) => ({
  u: (k % COLS) + (jrand() - 0.5) * 0.34,
  v: Math.floor(k / COLS) + (jrand() - 0.5) * 0.34,
}));

export interface FieldView {
  cx: number;
  cy: number;
  /** turn of the plane about its vertical axis, radians */
  yaw: number;
  /** size: 1 fills the stage width */
  k: number;
  /** 0 = seen from straight above, larger = more of a slope */
  tilt?: number;
}

const SPACING = 38;
const DEPTH = 1500;

/** where a field point lands on the stage, and how near it is (s≈1 in the middle) */
export function project(u: number, v: number, view: FieldView): { x: number; y: number; s: number } {
  const tilt = view.tilt ?? 0.95;
  const X0 = (u - (COLS - 1) / 2) * SPACING;
  const Z0 = (v - (ROWS - 1) / 2) * SPACING;
  const c = Math.cos(view.yaw);
  const sn = Math.sin(view.yaw);
  const X = X0 * c - Z0 * sn;
  const Z = X0 * sn + Z0 * c;
  const depth = DEPTH - Z * Math.sin(tilt);
  const s = (DEPTH / depth) * view.k;
  return { x: view.cx + X * s, y: view.cy + Z * Math.cos(tilt) * s, s };
}

export const dotAt = (k: number, view: FieldView) => project(DOT_UV[k].u, DOT_UV[k].v, view);

/** A walk across the field: keeps roughly to a heading, never steps on itself. */
export function walk(seed: number, si: number, sj: number, len: number, heading: [number, number], avoid?: (i: number, j: number) => boolean): number[] {
  const r = mulberry32(seed);
  let i = si;
  let j = sj;
  let [hi, hj] = heading;
  const seen = new Set<number>([idx(i, j)]);
  const out = [idx(i, j)];
  for (let step = 0; step < len - 1; step++) {
    const options: { i: number; j: number; w: number; di: number; dj: number }[] = [];
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
        if (seen.has(idx(ni, nj))) continue;
        if (avoid && avoid(ni, nj)) continue;
        const along = (di * hi + dj * hj) / (Math.hypot(di, dj) * Math.hypot(hi, hj) || 1);
        options.push({ i: ni, j: nj, di, dj, w: Math.exp(along * 2.2) * (0.4 + r()) });
      }
    }
    if (!options.length) break;
    let total = 0;
    for (const o of options) total += o.w;
    let pick = r() * total;
    let chosen = options[0];
    for (const o of options) {
      pick -= o.w;
      if (pick <= 0) {
        chosen = o;
        break;
      }
    }
    i = chosen.i;
    j = chosen.j;
    hi = hi * 0.6 + chosen.di * 0.4;
    hj = hj * 0.6 + chosen.dj * 0.4;
    seen.add(idx(i, j));
    out.push(idx(i, j));
  }
  return out;
}

/** Monday's trails (an example crawl, not a measured one). A is the one the agent is seen walking. */
export const TRAIL_A = walk(11, 3, 9, 15, [1, -0.3]);
export const TRAIL_B = walk(23, 6, 3, 10, [1, 0.4]);
export const TRAIL_C = walk(37, 13, 13, 10, [1, -0.2]);
export const TRAIL_D = walk(41, 19, 2, 11, [0.4, 1]);
export const TRAIL_E = walk(57, 21, 11, 9, [-1, 0.3]);
export const TRAIL_F = walk(63, 10, 7, 8, [1, 0.6]);
/** where the agent goes on after A, in the evening: starts on A's last dot */
export const TRAIL_G = walk(79, TRAIL_A[TRAIL_A.length - 1] % COLS, Math.floor(TRAIL_A[TRAIL_A.length - 1] / COLS), 12, [0.3, 1]);
export const MONDAY_TRAILS = [TRAIL_A, TRAIL_B, TRAIL_C, TRAIL_D, TRAIL_E, TRAIL_F, TRAIL_G];

/** A point part-way along a trail, in field units: p runs 0..len-1. */
export function trailUV(trail: number[], p: number): { u: number; v: number } {
  const q = clamp(p, 0, trail.length - 1);
  const a = Math.floor(q);
  const b = Math.min(trail.length - 1, a + 1);
  const f = q - a;
  const A = DOT_UV[trail[a]];
  const B = DOT_UV[trail[b]];
  return { u: lerp(A.u, B.u, f), v: lerp(A.v, B.v, f) };
}

/** Add one trail's light to a per-dot array: drawn up to p (0..len-1). */
export function lightTrail(lit: Float32Array, trail: number[], p: number, amount = 1): void {
  if (p <= -0.5) return;
  for (let n = 0; n < trail.length; n++) {
    const l = clamp((p - n) * 1.6 + 1) * amount;
    if (l > lit[trail[n]]) lit[trail[n]] = l;
  }
}

/** The path of a trail drawn up to p, as an SVG path on the stage. */
export function trailPath(trail: number[], p: number, view: FieldView): string {
  if (p <= 0) return '';
  const q = Math.min(p, trail.length - 1);
  let d = '';
  for (let n = 0; n <= Math.floor(q); n++) {
    const pt = dotAt(trail[n], view);
    d += `${n ? 'L' : 'M'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }
  if (q % 1 > 0) {
    const uv = trailUV(trail, q);
    const pt = project(uv.u, uv.v, view);
    d += `L${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }
  return d;
}

export function FieldDefs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-lit`}>
        <stop offset="0" stopColor="#ecfdf5" />
        <stop offset="0.22" stopColor={MINT} />
        <stop offset="0.34" stopColor={MINT} stopOpacity="0.45" />
        <stop offset="1" stopColor={MINT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-dim`} cx="0.4" cy="0.35">
        <stop offset="0" stopColor="#8a9cc0" />
        <stop offset="1" stopColor="#3a4866" />
      </radialGradient>
      <radialGradient id={`${id}-agent`} cx="0.38" cy="0.32" r="0.8">
        <stop offset="0" stopColor="#fff7d6" />
        <stop offset="0.4" stopColor={AMBER} />
        <stop offset="1" stopColor="#b45309" />
      </radialGradient>
      <radialGradient id={`${id}-agenthalo`}>
        <stop offset="0" stopColor={AMBER} stopOpacity="0.45" />
        <stop offset="1" stopColor={AMBER} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-floor`} cx="0.5" cy="0.55" r="0.6">
        <stop offset="0" stopColor="#1e2a44" stopOpacity="0.55" />
        <stop offset="1" stopColor="#1e2a44" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-sheet`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SHEET_TOP} />
        <stop offset="1" stopColor={SHEET} />
      </linearGradient>
    </defs>
  );
}

/**
 * The field itself. `bright` 0..1 takes the dots from almost black to their dim grey-blue,
 * `lit` (one value per dot) turns them mint, `glint` (per dot, optional) flashes them white.
 */
export function Field({
  id,
  view,
  bright,
  lit,
  glint,
  red,
}: {
  id: string;
  view: FieldView;
  bright: number;
  lit: Float32Array;
  glint?: Float32Array;
  /** dots drawn as trouble (index → 0..1) */
  red?: Map<number, number>;
}) {
  const out: ReactNode[] = [];
  const order: number[] = [];
  for (let k = 0; k < N_DOTS; k++) order.push(k);
  for (let k = 0; k < N_DOTS; k++) {
    const p = dotAt(k, view);
    const l = lit[k];
    const g = glint ? glint[k] : 0;
    const rd = red?.get(k) ?? 0;
    const r = 4.2 * p.s;
    if (l < 0.98 && rd < 0.98) {
      out.push(
        <circle
          key={`d${k}`}
          cx={p.x}
          cy={p.y}
          r={r * (1 + g * 0.6)}
          fill={g > 0.02 ? '#e6edf6' : `url(#${id}-dim)`}
          opacity={(0.18 + 0.72 * bright) * (1 - l) * (1 - rd) + g * 0.6}
        />,
      );
    }
    if (l > 0.02) {
      out.push(
        <circle key={`l${k}`} cx={p.x} cy={p.y} r={r * (2.2 + 1.4 * l)} fill={`url(#${id}-lit)`} opacity={l} />,
      );
    }
    if (rd > 0.02) {
      out.push(<circle key={`r${k}`} cx={p.x} cy={p.y} r={r * 2.6} fill={RED} opacity={0.25 * rd} />);
      out.push(<circle key={`rc${k}`} cx={p.x} cy={p.y} r={r * 1.3} fill={RED} opacity={rd} />);
    }
  }
  return <g>{out}</g>;
}

/** A trail's glowing line. */
export function TrailLine({ d, opacity = 1, width = 1 }: { d: string; opacity?: number; width?: number }) {
  if (!d || opacity <= 0.01) return null;
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={MINT} strokeWidth={14 * width} strokeOpacity={0.12} />
      <path d={d} stroke={MINT} strokeWidth={5 * width} strokeOpacity={0.35} />
      <path d={d} stroke={MINT_LIT} strokeWidth={2 * width} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The agent: an amber dot with a ring, 'agent' above it, and a thin browser frame
// around it when it is in the app.
// ---------------------------------------------------------------------------
export function Agent({
  id,
  x,
  y,
  opacity = 1,
  scale = 1,
  frame = 0,
  bar = 0,
  label = 1,
  pulse = 0,
}: {
  id: string;
  x: number;
  y: number;
  opacity?: number;
  scale?: number;
  /** 0..1 the browser frame around it */
  frame?: number;
  /** 0..1 the frame's little address bar */
  bar?: number;
  label?: number;
  /** any number; its fractional part breathes the ring */
  pulse?: number;
}) {
  if (opacity <= 0.01) return null;
  const br = 0.5 + 0.5 * Math.sin(pulse * Math.PI * 2);
  const fw = 112;
  const fh = 84;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      {frame > 0.01 && (
        <g opacity={frame}>
          <rect
            x={-fw / 2}
            y={-fh / 2 + 6}
            width={fw}
            height={fh}
            rx={10}
            fill="#0d1220"
            fillOpacity={0.55}
            stroke={AMBER}
            strokeOpacity={0.75}
            strokeWidth={2}
          />
          {bar > 0.01 && (
            <g opacity={bar}>
              <line x1={-fw / 2} y1={-fh / 2 + 26} x2={fw / 2} y2={-fh / 2 + 26} stroke={AMBER} strokeOpacity={0.5} strokeWidth={1.5} />
              <circle cx={-fw / 2 + 12} cy={-fh / 2 + 16} r={3.5} fill={AMBER} opacity={0.8} />
              <circle cx={-fw / 2 + 23} cy={-fh / 2 + 16} r={3.5} fill={AMBER} opacity={0.5} />
              <rect x={-fw / 2 + 34} y={-fh / 2 + 11} width={(fw - 46) * bar} height={10} rx={5} fill={AMBER} opacity={0.35} />
            </g>
          )}
        </g>
      )}
      <circle r={34} fill={`url(#${id}-agenthalo)`} />
      <circle r={19 + br * 3} fill="none" stroke={AMBER} strokeWidth={2.5} strokeOpacity={0.55 + 0.35 * br} />
      <circle r={11} fill={`url(#${id}-agent)`} />
      {label > 0.01 && (
        <Txt x={0} y={frame > 0.5 ? -fh / 2 - 6 : -30} size={26} color={AMBER} opacity={label} weight={700}>
          agent
        </Txt>
      )}
    </g>
  );
}

/** A ripple where the agent lands, u 0..1 from landing to gone. */
export function Ripple({ x, y, u, color = AMBER, r = 40 }: { x: number; y: number; u: number; color?: string; r?: number }) {
  if (u <= 0 || u >= 1) return null;
  return <circle cx={x} cy={y} r={8 + r * u} fill="none" stroke={color} strokeWidth={3 * (1 - u)} opacity={1 - u} />;
}

// ---------------------------------------------------------------------------
// You: a rounded card with the word 'you' and grey typing lines that keep moving.
// ---------------------------------------------------------------------------
export function YouCard({
  x,
  y,
  t,
  opacity = 1,
  scale = 1,
  title = 'you',
}: {
  x: number;
  y: number;
  /** time, seconds: the typing runs on it */
  t: number;
  opacity?: number;
  scale?: number;
  title?: string;
}) {
  if (opacity <= 0.01) return null;
  const w = 220;
  const h = 104;
  const lines = [0, 1, 2].map((i) => {
    const cycle = 2.6 + i * 0.7;
    const ph = ((t + i * 1.3) % cycle) / cycle;
    const full = [150, 118, 136][i];
    return full * clamp(ph * 1.25);
  });
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <rect x={0} y={0} width={w} height={h} rx={18} fill={SHEET} stroke={EDGE} strokeWidth={2} />
      <rect x={1} y={1} width={w - 2} height={h * 0.45} rx={17} fill="#fff" opacity={0.03} />
      <text x={20} y={40} fontSize={30} fontWeight={700} fontFamily={UI} fill={INK}>
        {title}
      </text>
      {lines.map((lw, i) => (
        <rect key={i} x={20 + (i === 0 ? 62 : 0)} y={i === 0 ? 22 : 52 + (i - 1) * 18} width={i === 0 ? lw * 0.75 : lw} height={8} rx={4} fill={BAR} />
      ))}
      {/* the caret */}
      <rect x={20 + lines[2] + 3} y={68} width={3} height={14} fill={INK} opacity={Math.floor(t * 2.2) % 2 ? 0.9 : 0.2} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The tape: a film strip of tiny screens, sprocket holes along both edges, a mint playhead.
// ---------------------------------------------------------------------------
export interface TapeProps {
  id: string;
  x: number;
  y: number;
  w: number;
  h?: number;
  n: number;
  /** 0..1 how much of it has been filmed / unrolled, from the left */
  reveal?: number;
  opacity?: number;
  /** frame index of each numbered step tick (1, 2, 3, 4...) */
  ticks?: number[];
  /** how many ticks are shown, may be fractional */
  tickShow?: number;
  /** which ticks glow (count from the first) */
  tickLit?: number;
  tickColor?: string;
  breakFrame?: number;
  breakP?: number;
  /** red tint over frames from this index on */
  redFrom?: number;
  redP?: number;
  /** 0..1 across the strip, or undefined */
  playhead?: number;
  playOpacity?: number;
  /** 0..1 a mint light along the whole strip */
  glow?: number;
  /** 0..1 dims it */
  dim?: number;
  /** a ring of this colour around a frame */
  ringFrame?: number;
  ringP?: number;
  ringColor?: string;
}

export function tapeFrameX(x: number, w: number, n: number, i: number): number {
  const fw = (w - 16) / n;
  return x + 8 + fw * (i + 0.5);
}

export function Tape(p: TapeProps) {
  const { id, x, y, w, n } = p;
  const h = p.h ?? 92;
  const reveal = p.reveal ?? 1;
  const opacity = (p.opacity ?? 1) * (1 - 0.6 * (p.dim ?? 0));
  if (opacity <= 0.01 || reveal <= 0) return null;
  const fw = (w - 16) / n;
  const shown = w * reveal;
  const holeY = 9;
  const fy = y + 18;
  const fh = h - 36;
  const frames: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const fx = x + 8 + fw * i;
    const visible = clamp((shown - (fx - x)) / fw);
    if (visible <= 0) break;
    const red = p.redFrom !== undefined && i >= p.redFrom ? (p.redP ?? 0) : 0;
    frames.push(
      <g key={i} opacity={visible}>
        <rect x={fx + 3} y={fy} width={fw - 6} height={fh} rx={4} fill="#202a3d" stroke="#3b4862" strokeWidth={1.2} />
        <rect x={fx + 8} y={fy + 6} width={fw - 16} height={6} rx={3} fill={BAR} />
        <rect x={fx + 8} y={fy + 18} width={(fw - 16) * (0.5 + 0.4 * hash(i, 3))} height={5} rx={2.5} fill={BAR} opacity={0.75} />
        <rect x={fx + 8} y={fy + 28} width={(fw - 16) * (0.35 + 0.5 * hash(i, 7))} height={5} rx={2.5} fill={BAR} opacity={0.6} />
        {red > 0.01 && <rect x={fx + 3} y={fy} width={fw - 6} height={fh} rx={4} fill={RED} opacity={0.42 * red} />}
      </g>,
    );
  }
  const glow = p.glow ?? 0;
  const ticks = p.ticks ?? [];
  const tickShow = p.tickShow ?? ticks.length;
  const tickLit = p.tickLit ?? 0;
  const tc = p.tickColor ?? MINT;
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect x={x} y={y - 40} width={shown} height={h + 80} />
        </clipPath>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2132" />
          <stop offset="0.5" stopColor="#0c111c" />
          <stop offset="1" stopColor="#151b2a" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        {glow > 0.01 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={16} fill={MINT} opacity={0.22 * glow} />}
        <rect x={x} y={y} width={w} height={h} rx={10} fill={`url(#${id}-body)`} stroke={glow > 0.01 ? MINT : '#33405a'} strokeOpacity={glow > 0.01 ? 0.4 + 0.6 * glow : 1} strokeWidth={2} />
        <line x1={x + 10} y1={y + holeY} x2={x + w - 10} y2={y + holeY} stroke="#6b7a96" strokeWidth={6} strokeDasharray="7 9" opacity={0.55} />
        <line x1={x + 10} y1={y + h - holeY} x2={x + w - 10} y2={y + h - holeY} stroke="#6b7a96" strokeWidth={6} strokeDasharray="7 9" opacity={0.55} />
        {frames}
      </g>
      {ticks.map((f, i) => {
        const a = clamp(tickShow - i);
        if (a <= 0.01) return null;
        const cx = tapeFrameX(x, w, n, f);
        const litU = clamp(tickLit - i);
        return (
          <g key={`t${i}`} opacity={a}>
            <line x1={cx} y1={y - 4} x2={cx} y2={y + 14} stroke={litU > 0.5 ? tc : '#94a3b8'} strokeWidth={3} />
            <circle cx={cx} cy={y - 22} r={17} fill={litU > 0.01 ? tc : '#1b2335'} fillOpacity={litU > 0.01 ? 0.25 + 0.7 * litU : 1} stroke={litU > 0.01 ? tc : '#94a3b8'} strokeWidth={2.5} />
            <text x={cx} y={y - 14} fontSize={22} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={litU > 0.6 ? '#0b1020' : INK}>
              {i + 1}
            </text>
          </g>
        );
      })}
      {p.breakFrame !== undefined && (p.breakP ?? 0) > 0.01 && (
        <BreakMark x={tapeFrameX(x, w, n, p.breakFrame)} y={y + h / 2} p={p.breakP ?? 0} h={h} />
      )}
      {p.ringFrame !== undefined && (p.ringP ?? 0) > 0.01 && (
        <circle
          cx={tapeFrameX(x, w, n, p.ringFrame)}
          cy={y + h / 2}
          r={lerp(110, h * 0.62, smooth(clamp(p.ringP ?? 0)))}
          fill="none"
          stroke={p.ringColor ?? INK}
          strokeWidth={4}
          opacity={clamp((p.ringP ?? 0) * 2)}
        />
      )}
      {p.playhead !== undefined && (p.playOpacity ?? 1) > 0.01 && (
        <g opacity={p.playOpacity ?? 1}>
          <line x1={x + 8 + (w - 16) * p.playhead} y1={y - 10} x2={x + 8 + (w - 16) * p.playhead} y2={y + h + 10} stroke={MINT} strokeWidth={3} />
          <circle cx={x + 8 + (w - 16) * p.playhead} cy={y + h + 16} r={12} fill={MINT} stroke="#0b1020" strokeWidth={2.5} />
        </g>
      )}
    </g>
  );
}

/** The break: a red notch cut into a frame and a red ring around it. */
export function BreakMark({ x, y, p, h = 92 }: { x: number; y: number; p: number; h?: number }) {
  if (p <= 0.01) return null;
  const a = clamp(p * 1.5);
  const r = lerp(h * 1.2, h * 0.58, smooth(clamp(p)));
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={RED} strokeWidth={4} opacity={a} />
      <circle cx={x} cy={y} r={h * 0.58} fill={RED} opacity={0.12 * a} />
      <path d={`M${x - 9} ${y - h / 2} L${x} ${y - h / 2 + 15} L${x + 9} ${y - h / 2} Z`} fill={RED} opacity={a} />
      <path d={`M${x - 9} ${y + h / 2} L${x} ${y + h / 2 - 15} L${x + 9} ${y + h / 2} Z`} fill={RED} opacity={a} />
    </g>
  );
}

/** A small film-strip icon: the movie of a walk. */
export function FilmIcon({ x, y, s = 1, opacity = 1, color = MINT }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01 || s <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <rect x={-16} y={-11} width={32} height={22} rx={4} fill="#0d1220" stroke={color} strokeWidth={2.5} />
      <line x1={-12} y1={-6.5} x2={12} y2={-6.5} stroke={color} strokeWidth={2.5} strokeDasharray="3 3" />
      <line x1={-12} y1={6.5} x2={12} y2={6.5} stroke={color} strokeWidth={2.5} strokeDasharray="3 3" />
      <path d="M-3 -3 L4 0 L-3 3 Z" fill={color} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The checkout page, drawn in its own 400 × 260 box and placed with a transform.
// ---------------------------------------------------------------------------
export function CheckoutScreen({
  x,
  y,
  scale,
  opacity = 1,
  click = 0,
  spin = 0,
  spinAngle = 0,
  error = 0,
  tip = 0,
  loading = 0,
  ok = 0,
  ring,
}: {
  x: number;
  y: number;
  scale: number;
  opacity?: number;
  /** 0..1 a ring pulsing out of the pay button */
  click?: number;
  /** 0..1 how visible the spinner is */
  spin?: number;
  spinAngle?: number;
  /** 0..1 the page flipping to its error */
  error?: number;
  /** 0..1 the page tipping over */
  tip?: number;
  /** 0..1 a loading bar */
  loading?: number;
  /** 0..1 the order confirmation */
  ok?: number;
  ring?: string;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const words = clamp((scale - 0.55) / 0.25); // words only when big enough to read
  const W = 400;
  const H = 260;
  const flip = Math.abs(Math.cos(Math.PI * clamp(error)));
  const showErr = error > 0.5;
  const showOk = ok > 0.5;
  const sx = error > 0.01 && error < 0.99 ? flip : ok > 0.01 && ok < 0.99 ? Math.abs(Math.cos(Math.PI * ok)) : 1;
  const rim = ring ?? (showErr ? RED : showOk ? MINT : '#4b5a78');
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <g transform={`rotate(${tip * 12}, 0, ${H}) translate(${W / 2},0) scale(${sx},1) translate(${-W / 2},0)`}>
        <rect x={-6} y={-6} width={W + 12} height={H + 12} rx={20} fill={rim} opacity={0.18} />
        <rect x={0} y={0} width={W} height={H} rx={16} fill="#111827" stroke={rim} strokeWidth={3} />
        <rect x={0} y={0} width={W} height={34} rx={16} fill="#1f2937" />
        <rect x={0} y={20} width={W} height={14} fill="#1f2937" />
        <circle cx={20} cy={17} r={5} fill="#64748b" />
        <circle cx={38} cy={17} r={5} fill="#64748b" />
        <rect x={60} y={10} width={W - 80} height={14} rx={7} fill="#0b1220" />
        {!showErr && !showOk && (
          <g>
            <g opacity={words}>
              <text x={28} y={78} fontSize={30} fontWeight={800} fontFamily={UI} fill={INK}>
                Checkout
              </text>
              <text x={28} y={124} fontSize={24} fontFamily={UI} fill={DIM}>
                Jacket
              </text>
            </g>
            <rect x={28} y={56} width={160} height={24} rx={6} fill={BAR} opacity={1 - words} />
            <rect x={28} y={106} width={90} height={20} rx={6} fill={BAR} opacity={0.7 * (1 - words)} />
            <rect x={250} y={106} width={120} height={20} rx={6} fill={BAR} opacity={0.6} />
            <rect x={28} y={142} width={W - 56} height={2} fill="#334155" />
            {/* pay button */}
            <rect x={W - 190} y={176} width={162} height={56} rx={12} fill={MINT} opacity={0.92 - 0.4 * spin} />
            <text x={W - 109} y={214} fontSize={28} fontWeight={800} fontFamily={UI} textAnchor="middle" fill="#0b1020" opacity={words * (1 - spin)}>
              Pay
            </text>
            {click > 0.01 && click < 0.99 && (
              <circle cx={W - 109} cy={204} r={30 + 60 * click} fill="none" stroke={INK} strokeWidth={5 * (1 - click)} opacity={1 - click} />
            )}
            {spin > 0.01 && (
              <g opacity={spin} transform={`rotate(${spinAngle}, ${W - 109}, 204)`}>
                <circle cx={W - 109} cy={204} r={15} fill="none" stroke="#0b1020" strokeWidth={5} strokeOpacity={0.25} />
                <path d={`M${W - 109} 189 A15 15 0 0 1 ${W - 94} 204`} fill="none" stroke="#0b1020" strokeWidth={5} strokeLinecap="round" />
              </g>
            )}
            {loading > 0.01 && (
              <g>
                <rect x={28} y={164} width={W - 240} height={8} rx={4} fill="#1f2937" />
                <rect x={28} y={164} width={(W - 240) * loading} height={8} rx={4} fill={MINT} />
              </g>
            )}
          </g>
        )}
        {showErr && (
          <g>
            <rect x={14} y={46} width={W - 28} height={H - 60} rx={12} fill={RED} opacity={0.2} />
            <CartIcon x={W / 2} y={128} s={2} color={RED} />
            <line x1={W / 2 - 46} y1={88} x2={W / 2 + 46} y2={168} stroke={RED} strokeWidth={8} strokeLinecap="round" />
            <text x={W / 2} y={224} fontSize={33} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={RED} opacity={words}>
              Something went wrong
            </text>
          </g>
        )}
        {showOk && (
          <g>
            <rect x={14} y={46} width={W - 28} height={H - 60} rx={12} fill={MINT} opacity={0.14} />
            <circle cx={W / 2} cy={120} r={44} fill="none" stroke={MINT} strokeWidth={7} />
            <path d={`M${W / 2 - 20} 120 L${W / 2 - 4} 136 L${W / 2 + 22} 104`} fill="none" stroke={MINT} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
            <text x={W / 2} y={214} fontSize={30} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={MINT} opacity={words}>
              Order placed
            </text>
          </g>
        )}
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Small icons
// ---------------------------------------------------------------------------
export function CartIcon({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-18 -14 L-12 -14 L-6 8 L14 8 L18 -8 L-9 -8" />
      <circle cx={-3} cy={15} r={3} fill={color} />
      <circle cx={11} cy={15} r={3} fill={color} />
    </g>
  );
}

export function CheckMark({ x, y, r, p, color = MINT, opacity = 1 }: { x: number; y: number; r: number; p: number; color?: string; opacity?: number }) {
  if (p <= 0 || opacity <= 0.01) return null;
  return (
    <path
      d={`M${x - r * 0.6} ${y} l${r * 0.45} ${r * 0.45} l${r * 0.95} ${-r * 1.0}`}
      fill="none"
      stroke={color}
      strokeWidth={r * 0.32}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      strokeDasharray={`${p} 1`}
      opacity={opacity}
    />
  );
}

/** A clock face; `h` is the hour (fractional), 0..12. */
export function Clock({ x, y, r, h, opacity = 1 }: { x: number; y: number; r: number; h: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const ah = ((h % 12) / 12) * Math.PI * 2;
  const am = (h % 1) * Math.PI * 2;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={SHEET} stroke={INK} strokeWidth={3} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <line key={i} x1={x + Math.sin(a) * r * 0.8} y1={y - Math.cos(a) * r * 0.8} x2={x + Math.sin(a) * r * 0.92} y2={y - Math.cos(a) * r * 0.92} stroke={DIM} strokeWidth={2} />;
      })}
      <line x1={x} y1={y} x2={x + Math.sin(ah) * r * 0.5} y2={y - Math.cos(ah) * r * 0.5} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x + Math.sin(am) * r * 0.75} y2={y - Math.cos(am) * r * 0.75} stroke={MINT} strokeWidth={3} strokeLinecap="round" />
      <circle cx={x} cy={y} r={4} fill={INK} />
    </g>
  );
}

export function Moon({ x, y, r, opacity = 1 }: { x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 2.4} fill="#e0e7ff" opacity={0.06} />
      <circle cx={x} cy={y} r={r * 1.5} fill="#e0e7ff" opacity={0.08} />
      <circle cx={x} cy={y} r={r} fill="#e8ecf8" />
      <circle cx={x + r * 0.45} cy={y - r * 0.2} r={r * 0.85} fill="#0b1020" opacity={0.92} />
    </g>
  );
}

/** An eye; `open` 0..1. */
export function Eye({ x, y, w, open, color = MINT, opacity = 1 }: { x: number; y: number; w: number; open: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const h = (w * 0.36) * open;
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y} rx={w * 0.75} ry={w * 0.4} fill={color} opacity={0.08 * open} />
      <path d={`M${x - w / 2} ${y} Q${x} ${y - h * 1.5} ${x + w / 2} ${y} Q${x} ${y + h * 1.5} ${x - w / 2} ${y} Z`} fill="#0b1020" stroke={color} strokeWidth={w * 0.045} strokeLinejoin="round" />
      {open > 0.15 && (
        <g>
          <circle cx={x} cy={y} r={Math.min(w * 0.17, h * 0.95)} fill={color} opacity={0.9} />
          <circle cx={x} cy={y} r={Math.min(w * 0.075, h * 0.45)} fill="#0b1020" />
          <circle cx={x - w * 0.05} cy={y - w * 0.05} r={w * 0.025} fill="#fff" opacity={0.9} />
        </g>
      )}
    </g>
  );
}

/** A browser-style address bar with typed text. */
export function AddressBar({
  x,
  y,
  w,
  h,
  text,
  typed,
  opacity = 1,
  enter = 0,
  size = 32,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  /** 0..1 how much of it is typed */
  typed: number;
  opacity?: number;
  /** 0..1 a mint pulse on the enter key */
  enter?: number;
  size?: number;
}) {
  if (opacity <= 0.01) return null;
  const n = Math.round(text.length * clamp(typed));
  const pulse = enter > 0 && enter < 1 ? Math.sin(enter * Math.PI) : 0;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={SHEET} stroke={pulse > 0.05 ? MINT : EDGE} strokeWidth={2.5} />
      <circle cx={x + h * 0.55} cy={y + h / 2} r={h * 0.17} fill="none" stroke={DIM} strokeWidth={3} />
      <line x1={x + h * 0.67} y1={y + h * 0.62} x2={x + h * 0.78} y2={y + h * 0.74} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
      <text x={x + h * 1.05} y={y + h / 2 + size * 0.35} fontSize={size} fontFamily={MONO} fill={INK} fontWeight={500}>
        {text.slice(0, n)}
      </text>
      {/* enter key */}
      <rect x={x + w - h * 1.5} y={y + h * 0.16} width={h * 1.3} height={h * 0.68} rx={h * 0.2} fill={MINT} opacity={0.15 + 0.85 * pulse} />
      <path d={`M${x + w - h * 0.5} ${y + h * 0.36} v${h * 0.16} h${-h * 0.5}`} fill="none" stroke={pulse > 0.3 ? '#0b1020' : MINT} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${x + w - h * 0.92} ${y + h * 0.44} l${-h * 0.1} ${h * 0.08} l${h * 0.1} ${h * 0.08}`} fill="none" stroke={pulse > 0.3 ? '#0b1020' : MINT} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** A pointing hand (a cursor). */
export function Hand({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path
        d="M0 0 L0 -30 Q0 -36 6 -36 Q12 -36 12 -30 L12 -12 L12 -16 Q12 -21 17 -21 Q22 -21 22 -16 L22 -10 Q22 -15 27 -15 Q32 -15 32 -10 L32 -6 Q32 -10 36 -10 Q41 -10 41 -5 L41 12 Q41 28 26 30 L12 30 Q4 30 -2 22 L-12 8 Q-15 3 -10 0 Q-6 -2 -2 3 Z"
        fill="#e6edf6"
        stroke="#0b1020"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** A speech bubble with a few words in it. */
export function Bubble({
  x,
  y,
  text,
  size = 30,
  opacity = 1,
  scale = 1,
  color = INK,
  tail = 'left',
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  opacity?: number;
  scale?: number;
  color?: string;
  tail?: 'left' | 'right' | 'none';
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const w = text.length * size * 0.55 + size * 1.4;
  const h = size * 2;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2.4} fill={SHEET} stroke={color} strokeWidth={2.5} />
      {tail !== 'none' && (
        <path
          d={tail === 'left' ? `M${-w / 4} ${h / 2 - 1} l-10 22 l26 -22` : `M${w / 4} ${h / 2 - 1} l10 22 l-26 -22`}
          fill={SHEET}
          stroke={color}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      )}
      <rect x={-w / 2 + 6} y={h / 2 - 6} width={w - 12} height={5} fill={SHEET} />
      <text x={0} y={size * 0.36} fontSize={size} fontFamily={UI} fontWeight={700} textAnchor="middle" fill={color}>
        {text}
      </text>
    </g>
  );
}

// Where They Look: the recurring cast. The reply (a tall lit card holding twelve lines of blurred words, numbered at
// the left), the answered line (amber), the marker (a cyan ring in the right gutter), the dim tail, the message card
// with its thread, the reading window, and a few small parts (eye, check, gauge, ghost copies of the reply).
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const REPLY = '#aab4c8';
export const AMBER = '#ffb347';
export const AMBER_HI = '#ffd9a0';
export const CYAN = '#5ad1ff';
export const DIM = '#3a4152';
export const CARD = '#e8ecf4';
export const ROSE = '#fb7185';
export const GREEN = '#34d399';
export const INK = '#eef2f7';
export const MUTED = '#8da2be';
export const NUM = '#7f8aa0';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Item i of n driven by one channel p in 0..1; each item takes `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const typed = (s: string, u: number) => s.slice(0, Math.round(clamp(u) * s.length));
const mixCache = new Map<string, (t: number) => string>();
/** Color between a and b (hex only). */
export function mix(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const key = a + b;
  let f = mixCache.get(key);
  if (!f) {
    f = interpolateRgb(a, b);
    mixCache.set(key, f);
  }
  return f(t);
}
/** A number rolled to `u` of its way, with thousands commas. */
export const rolled = (to: number, u: number) => Math.round(to * clamp(u)).toLocaleString('en-US');

// ───────────────────────── the reply's geometry ─────────────────────────
export const N = 12;
/** The column in its home place: bars start at x, rows `gap` apart from `top`. */
export const COL = { x: 214, top: 96, gap: 36, w: 390, h: 15 };
export const rowY = (i: number) => COL.top + i * COL.gap;
export const rowMid = (i: number) => rowY(i) + COL.h / 2;
/** Fraction of the full width each line runs, like ragged text. */
export const LEN = [0.93, 0.8, 0.86, 0.97, 0.7, 0.9, 0.64, 0.92, 0.8, 0.75, 0.87, 0.52];
/** Where the marker ring sits: the right gutter. */
export const MARK_X = COL.x + COL.w + 36;
/** The card the reply is printed on. */
export const SHEET = { x: COL.x - 78, y: COL.top - 42, w: COL.w + 78 + 82, h: (N - 1) * COL.gap + COL.h + 84 };

/** Each line's words, as [start, end] fractions of the line. Fixed, seeded. */
export const WORDS: [number, number][][] = (() => {
  const rand = mulberry32(2611568);
  const out: [number, number][][] = [];
  for (let i = 0; i < N * 3 + 6; i++) {
    const widths: number[] = [];
    let total = 0;
    while (total < 1) {
      const w = 0.07 + rand() * 0.2;
      widths.push(w);
      total += w + 0.035;
    }
    const scale = 1 / (total - 0.035);
    let at = 0;
    const line: [number, number][] = [];
    for (const w of widths) {
      line.push([at * scale, Math.min(1, (at + w) * scale)]);
      at += w + 0.035;
    }
    out.push(line);
  }
  return out;
})();

/** The words of line `i` as one path inside the rect. */
export function wordsPath(i: number, x: number, y: number, w: number, h: number): string {
  const r = h / 2;
  let d = '';
  for (const [a, b] of WORDS[i % WORDS.length]) {
    const x0 = x + a * w;
    const x1 = Math.max(x0 + h, x + b * w);
    d += `M${(x0 + r).toFixed(1)},${y.toFixed(1)}H${(x1 - r).toFixed(1)}A${r},${r} 0 0 1 ${(x1 - r).toFixed(1)},${(y + h).toFixed(1)}H${(x0 + r).toFixed(1)}A${r},${r} 0 0 1 ${(x0 + r).toFixed(1)},${y.toFixed(1)}Z`;
  }
  return d;
}

export const rr = (x: number, y: number, w: number, h: number, r: number) => {
  const q = Math.min(r, w / 2, h / 2);
  return `M${x + q},${y}H${x + w - q}A${q},${q} 0 0 1 ${x + w},${y + q}V${y + h - q}A${q},${q} 0 0 1 ${x + w - q},${y + h}H${x + q}A${q},${q} 0 0 1 ${x},${y + h - q}V${y + q}A${q},${q} 0 0 1 ${x + q},${y}Z`;
};

// ───────────────────────── text ─────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  op = 1,
  anchor = 'start',
  weight = 600,
  mono = false,
  spacing,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  op?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  spacing?: number;
}) {
  if (op <= 0.003 || !text) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={clamp(op)}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : FONT}
      letterSpacing={spacing}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {text}
    </text>
  );
}

// ───────────────────────── the reply ─────────────────────────
export interface BarState {
  /** solid color of the words */
  tone: string;
  /** 0..1 */
  op: number;
  /** 0 solid words, 1 only their outlines */
  hollow: number;
  /** amber glow behind the line, 0..1 */
  glow: number;
  /** hollow amber frame round the line, 0..1 */
  outline: number;
  /** fraction of the full width */
  len: number;
  /** offset from the home row, px */
  dx: number;
  dy: number;
  /** degrees */
  tilt: number;
  /** the line number: color and opacity */
  numColor: string;
  numOp: number;
  /** blur-ish softness: draws a wider faint copy, 0..1 */
  soft: number;
}

export const bar = (i: number, o: Partial<BarState> = {}): BarState => ({
  tone: REPLY,
  op: 1,
  hollow: 0,
  glow: 0,
  outline: 0,
  len: LEN[i],
  dx: 0,
  dy: 0,
  tilt: 0,
  numColor: NUM,
  numOp: 1,
  soft: 0,
  ...o,
});

/** The amber halo behind a line. */
export function Halo({ x, y, w, h, op, color = AMBER }: { x: number; y: number; w: number; h: number; op: number; color?: string }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={clamp(op)}>
      {[22, 13, 6].map((p, k) => (
        <path key={p} d={rr(x - p, y - p, w + 2 * p, h + 2 * p, h / 2 + p)} fill={color} opacity={[0.07, 0.11, 0.18][k]} />
      ))}
    </g>
  );
}

/** One line of the reply at its own row, plus its number. */
export function Line({ i, s, numbers = 1, pulse = 0 }: { i: number; s: BarState; numbers?: number; pulse?: number }) {
  if (s.op <= 0.003) return null;
  const x = COL.x + s.dx;
  const y = rowY(i) + s.dy;
  const w = COL.w * s.len;
  const h = COL.h;
  const d = wordsPath(i, x, y, w, h);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pad = 9 + pulse * 3;
  return (
    <g opacity={clamp(s.op)} transform={s.tilt ? `rotate(${s.tilt} ${cx} ${cy})` : undefined}>
      <Halo x={x} y={y} w={w} h={h} op={s.glow} />
      {s.soft > 0.01 && <path d={d} fill="none" stroke={s.tone} strokeWidth={6} opacity={0.18 * s.soft} />}
      {s.hollow < 0.999 && <path d={d} fill={s.tone} opacity={1 - s.hollow} />}
      {s.hollow > 0.001 && <path d={d} fill="none" stroke={s.tone} strokeWidth={1.6} opacity={s.hollow} />}
      {s.outline > 0.003 && (
        <path
          d={rr(x - pad, y - pad, w + 2 * pad, h + 2 * pad, 10)}
          fill="none"
          stroke={AMBER}
          strokeWidth={2.6}
          opacity={clamp(s.outline)}
        />
      )}
      {numbers > 0.003 && s.numOp > 0.003 && (
        <Label x={COL.x - 26 + s.dx} y={cy + 8} text={String(i + 1)} size={22} color={s.numColor} anchor="end" weight={600} op={numbers * s.numOp} />
      )}
    </g>
  );
}

/** The card the reply is printed on: a dark slab with a rim of light. */
export function Sheet({ id, op = 1, x = SHEET.x, y = SHEET.y, w = SHEET.w, h = SHEET.h, life = 0 }: { id: string; op?: number; x?: number; y?: number; w?: number; h?: number; life?: number }) {
  if (op <= 0.003) return null;
  const shine = 0.5 + 0.5 * Math.sin(life * Math.PI * 2);
  return (
    <g opacity={clamp(op)}>
      <defs>
        <linearGradient id={`${id}-sheet`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#1f2738" />
          <stop offset="1" stopColor="#0c1019" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.42} />
          <stop offset={0.3 + 0.2 * shine} stopColor="#ffffff" stopOpacity={0.08} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <ellipse cx={x + w / 2} cy={y + h + 10} rx={w * 0.48} ry={18} fill="#000" opacity={0.35} />
      <path d={rr(x, y, w, h, 26)} fill={`url(#${id}-sheet)`} opacity={0.94} />
      <path d={rr(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 25)} fill="none" stroke={`url(#${id}-rim)`} strokeWidth={1.5} />
    </g>
  );
}

export const SHEET_C = { x: SHEET.x + SHEET.w / 2, y: SHEET.y + SHEET.h / 2 };
/** Transform that puts the reply's centre at (cx, cy) at scale k. */
export const placeAt = (cx: number, cy: number, k: number) => `translate(${(cx - SHEET_C.x * k).toFixed(1)} ${(cy - SHEET_C.y * k).toFixed(1)}) scale(${k.toFixed(4)})`;

/** The whole reply: its card and its twelve lines, placed with `at` (see placeAt). */
export function Reply({ id, bars, numbers = 1, at, op = 1, life = 0, sheet = 1, children, under }: { id: string; bars: BarState[]; numbers?: number; at?: string; op?: number; life?: number; sheet?: number; children?: ReactNode; under?: ReactNode }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={clamp(op)} transform={at}>
      <Sheet id={id} op={sheet} life={life} />
      {under}
      {bars.map((b, i) => (
        <Line key={i} i={i} s={b} numbers={numbers} />
      ))}
      {children}
    </g>
  );
}

/** The marker: a cyan ring with a soft glow. */
export function Marker({ x, y, op = 1, r = 15, color = CYAN, life = 0, fill = 0 }: { x: number; y: number; op?: number; r?: number; color?: string; life?: number; fill?: number }) {
  if (op <= 0.003) return null;
  const breathe = 1 + 0.06 * Math.sin(life * Math.PI * 2 * 30);
  return (
    <g opacity={clamp(op)} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <circle r={r * 2 * breathe} fill={color} opacity={0.06} />
      <circle r={r * 1.45 * breathe} fill={color} opacity={0.1} />
      {fill > 0 && <circle r={r - 2} fill={color} opacity={0.35 * fill} />}
      <circle r={r} fill="none" stroke={color} strokeWidth={3.2} />
    </g>
  );
}

/** The user's message: a pale rounded card. */
export function Card({ x, y, text, op = 1, size = 26, w, cover = 0, italic = false }: { x: number; y: number; text: string; op?: number; size?: number; w?: number; cover?: number; italic?: boolean }) {
  if (op <= 0.003) return null;
  const width = w ?? text.length * size * 0.52 + 48;
  const h = size + 34;
  return (
    <g opacity={clamp(op)}>
      <path d={rr(x + 3, y + 6, width, h, 18)} fill="#000" opacity={0.3} />
      <path d={rr(x, y, width, h, 18)} fill={CARD} />
      <text x={x + 24} y={y + h / 2 + size * 0.35} fontSize={size} fill="#1a2132" fontWeight={600} fontFamily={FONT} fontStyle={italic ? 'italic' : undefined}>
        {text}
      </text>
      {cover > 0.003 && <path d={rr(x - 4, y - 4, (width + 8) * clamp(cover), h + 8, 18)} fill="#05070b" stroke="#2a3142" strokeWidth={1.5} />}
    </g>
  );
}
export const cardW = (text: string, size = 26) => text.length * size * 0.52 + 48;
export const cardH = (size = 26) => size + 34;

/** A thread from (x0,y0) to (x1,y1), drawn to `p`, bowing sideways. */
export function Thread({ x0, y0, x1, y1, p = 1, op = 1, color = CARD, width = 2.2, bow = 0.35, dot = 0 }: { x0: number; y0: number; x1: number; y1: number; p?: number; op?: number; color?: string; width?: number; bow?: number; dot?: number }) {
  if (op <= 0.003 || p <= 0.003) return null;
  const mx = (x0 + x1) / 2;
  const d = `M${x0},${y0}C${lerp(x0, mx, 1 - bow)},${y0} ${lerp(x1, mx, 1 - bow)},${y1} ${x1},${y1}`;
  // a dot riding along it (0..1), evaluated on the bezier
  let dotEl: ReactNode = null;
  if (dot > 0 && dot < 1) {
    const t = dot;
    const c1x = lerp(x0, mx, 1 - bow);
    const c2x = lerp(x1, mx, 1 - bow);
    const bx = (1 - t) ** 3 * x0 + 3 * (1 - t) ** 2 * t * c1x + 3 * (1 - t) * t * t * c2x + t ** 3 * x1;
    const by = (1 - t) ** 3 * y0 + 3 * (1 - t) ** 2 * t * y0 + 3 * (1 - t) * t * t * y1 + t ** 3 * y1;
    dotEl = (
      <g>
        <circle cx={bx} cy={by} r={11} fill={color} opacity={0.18} />
        <circle cx={bx} cy={by} r={5} fill={color} />
      </g>
    );
  }
  return (
    <g opacity={clamp(op)}>
      <path d={d} fill="none" stroke={color} strokeWidth={width * 3} opacity={0.12} pathLength={1} strokeDasharray={`${clamp(p)} 2`} strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={width} pathLength={1} strokeDasharray={`${clamp(p)} 2`} strokeLinecap="round" />
      {p >= 0.98 && <circle cx={x1} cy={y1} r={4.5} fill={color} />}
      {dotEl}
    </g>
  );
}

/** A check mark drawn on to `p`. */
export function Check({ x, y, s = 1, p = 1, color = GREEN, op = 1 }: { x: number; y: number; s?: number; p?: number; color?: string; op?: number }) {
  if (op <= 0.003 || p <= 0.003) return null;
  return (
    <g opacity={clamp(op)} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={17} fill={color} opacity={0.16} />
      <path d="M-8,0 L-2.5,6 L9,-7" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${clamp(p)} 2`} />
    </g>
  );
}

/** An eye outline; `cross` draws a slash over it. */
export function Eye({ x, y, s = 1, op = 1, cross = 0, color = CYAN, look = 0 }: { x: number; y: number; s?: number; op?: number; cross?: number; color?: string; look?: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={clamp(op)} transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse rx={70} ry={42} fill={color} opacity={0.06} />
      <path d="M-62,0 Q0,-52 62,0 Q0,52 -62,0 Z" fill="none" stroke={color} strokeWidth={3.5} strokeLinejoin="round" />
      <circle cx={look * 14} cy={4} r={19} fill="none" stroke={color} strokeWidth={3.5} />
      <circle cx={look * 14} cy={4} r={7} fill={color} />
      {cross > 0.003 && (
        <path d="M-58,44 L58,-44" stroke={ROSE} strokeWidth={4.5} strokeLinecap="round" pathLength={1} strokeDasharray={`${clamp(cross)} 2`} />
      )}
    </g>
  );
}

/** A ghost copy of the reply: twelve plain bars on a faint slab, one optionally amber. */
export function Ghost({ x, y, k = 1, op = 1, amber = -1, amberOp = 1, tone = REPLY, slab = 1 }: { x: number; y: number; k?: number; op?: number; amber?: number; amberOp?: number; tone?: string; slab?: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={clamp(op)} transform={`translate(${x} ${y}) scale(${k})`}>
      {slab > 0 && <path d={rr(SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26)} fill="#151b28" stroke="#ffffff" strokeOpacity={0.14} strokeWidth={1.5 / k} opacity={slab} />}
      {LEN.map((len, i) => {
        const on = i === amber ? clamp(amberOp) : 0;
        return (
          <g key={i}>
            {on > 0 && <Halo x={COL.x} y={rowY(i)} w={COL.w * len} h={COL.h} op={on} />}
            <path d={rr(COL.x, rowY(i), COL.w * len, COL.h, COL.h / 2)} fill={on > 0 ? mix(tone, AMBER, on) : tone} opacity={on > 0 ? 0.55 + 0.45 * on : 0.55} />
          </g>
        );
      })}
    </g>
  );
}

/** A horizontal gauge, full scale 0..100, with the fill to `value`. */
export function Gauge({ x, y, w, h = 26, value, op = 1, color = CYAN, track = '#2a3244', mark, markColor = INK }: { x: number; y: number; w: number; h?: number; value: number; op?: number; color?: string; track?: string; mark?: number; markColor?: string }) {
  if (op <= 0.003) return null;
  const fw = (w * clamp(value, 0, 100)) / 100;
  return (
    <g opacity={clamp(op)}>
      <path d={rr(x, y, w, h, h / 2)} fill={track} />
      {fw > 0.5 && <path d={rr(x, y, Math.max(fw, h), h, h / 2)} fill={color} opacity={fw < h ? fw / h : 1} />}
      <path d={rr(x, y, w, h, h / 2)} fill="none" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={1.2} />
      {mark !== undefined && <line x1={x + (w * mark) / 100} x2={x + (w * mark) / 100} y1={y - 10} y2={y + h + 10} stroke={markColor} strokeWidth={2.5} />}
    </g>
  );
}

/** A bracket down the right side of rows a..b, at x. */
export function Bracket({ x, a, b, op = 1, color = MUTED, p = 1 }: { x: number; a: number; b: number; op?: number; color?: string; p?: number }) {
  if (op <= 0.003 || p <= 0.003) return null;
  const y0 = rowY(a) - 6;
  const y1 = rowY(b) + COL.h + 6;
  const d = `M${x - 10},${y0} Q${x},${y0} ${x},${y0 + 12} V${y1 - 12} Q${x},${y1} ${x - 10},${y1}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={2.5} opacity={clamp(op)} pathLength={1} strokeDasharray={`${clamp(p)} 2`} strokeLinecap="round" />;
}

/** Faint motes drifting up through the dark, so the stage is never quite still. */
const MOTES = (() => {
  const rand = mulberry32(115680);
  return Array.from({ length: 34 }, () => ({ x: 50 + rand() * 1180, y: rand() * 720, r: 0.8 + rand() * 1.8, v: 0.4 + rand() * 0.9, o: 0.08 + rand() * 0.16 }));
})();
export function Motes({ life, op = 1, color = '#cfd8ea' }: { life: number; op?: number; color?: string }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op}>
      {MOTES.map((m, k) => {
        const y = (((m.y - life * m.v * 900) % 760) + 760) % 760 - 20;
        const x = m.x + Math.sin(life * 40 * m.v + k) * 6;
        return <circle key={k} cx={x.toFixed(1)} cy={y.toFixed(1)} r={m.r} fill={color} opacity={m.o} />;
      })}
    </g>
  );
}

/** The reading window: a bright frame; everything outside it is in shadow (drawn by the caller). */
export function WindowFrame({ x, y, w, h, op = 1 }: { x: number; y: number; w: number; h: number; op?: number }) {
  if (op <= 0.003 || w <= 1) return null;
  const c = Math.min(26, w / 3);
  const corners = `M${x},${y + c}V${y}H${x + c} M${x + w - c},${y}H${x + w}V${y + c} M${x + w},${y + h - c}V${y + h}H${x + w - c} M${x + c},${y + h}H${x}V${y + h - c}`;
  return (
    <g opacity={clamp(op)}>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#ffffff" opacity={0.06} />
      <rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke="#ffffff" strokeWidth={1.6} opacity={0.55} />
      <path d={corners} fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

// A Fast Path with a Thoughtful Fallback: the recurring cast (SMALL, BIG, task card, example tag, padlock, labels)
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';

export const C = {
  small: '#fb7185',
  smallHi: '#fecdd3',
  smallLo: '#9f1239',
  smallInk: '#3f0a17',
  big: '#6366f1',
  bigHi: '#c7d2fe',
  bigMid: '#818cf8',
  bigLo: '#1e1b4b',
  card: '#f8fafc',
  unsure: '#fbbf24',
  ok: '#34d399',
  tag: '#facc15',
  bad: '#ef4444',
  text: colors.TEXT,
  muted: colors.MUTED,
  dim: '#334155',
} as const;

export const FONT = colors.font.ui;

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: string, b: string, t: number) => interpolateRgb(a, b)(clamp(t));
/** progress of v through [a, b], clamped */
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

export interface Pt {
  x: number;
  y: number;
}
export const quad = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
});

/** A route of legs; p = 0 is the first point, p = k the k-th. A leg may bend through (cx, cy). */
export interface Leg {
  x: number;
  y: number;
  s?: number;
  cx?: number;
  cy?: number;
}
export function route(legs: Leg[], p: number): { x: number; y: number; s: number } {
  const i = Math.min(legs.length - 2, Math.max(0, Math.floor(p)));
  const u = clamp(p - i);
  const a = legs[i];
  const b = legs[i + 1];
  const c = b.cx !== undefined && b.cy !== undefined ? { x: b.cx, y: b.cy } : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const q = quad(a, c, b, u);
  return { x: q.x, y: q.y, s: lerp(a.s ?? 1, b.s ?? 1, u) };
}

/** Rough width of a label, for placing things beside it. */
export const textW = (s: string, size: number, bold = true) => s.length * size * (bold ? 0.58 : 0.53);

export function Label({
  x,
  y,
  children,
  size = 28,
  color = C.text,
  anchor = 'middle',
  o = 1,
  weight = 600,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  o?: number;
  weight?: number;
  spacing?: number;
}) {
  if (o <= 0.004) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontFamily={FONT}
      fontWeight={weight}
      opacity={Math.min(1, o)}
      letterSpacing={spacing}
      stroke="#060912"
      strokeOpacity={0.55}
      strokeWidth={size > 40 ? 6 : 4}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

/** Soft glow from stacked translucent circles (cheaper than a filter). */
export function Glow({ x, y, r, color, o = 1 }: { x: number; y: number; r: number; color: string; o?: number }) {
  if (o <= 0.004) return null;
  return (
    <g opacity={Math.min(1, o)}>
      {[1, 0.78, 0.58, 0.4, 0.25].map((k) => (
        <circle key={k} cx={x} cy={y} r={r * k} fill={color} opacity={0.07} />
      ))}
    </g>
  );
}

export function CheckMark({ x, y, s = 1, o = 1, color = C.ok, disc = true }: { x: number; y: number; s?: number; o?: number; color?: string; disc?: boolean }) {
  if (o <= 0.004 || s <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, o)}>
      {disc && <circle r={20} fill={color} />}
      <path d="M-10,0 L-3,8 L11,-9" fill="none" stroke={disc ? '#05261a' : color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function CrossMark({ x, y, s = 1, o = 1, color = C.bad }: { x: number; y: number; s?: number; o?: number; color?: string }) {
  if (o <= 0.004 || s <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, o)}>
      <circle r={24} fill={color} />
      <path d="M-10,-10 L10,10 M10,-10 L-10,10" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}

/** Small gauge used on SMALL's face; v in 0..1, threshold at 0.55. */
export function MiniDial({ x, y, r, v, o = 1 }: { x: number; y: number; r: number; v: number; o?: number }) {
  if (o <= 0.004) return null;
  const a = Math.PI * (1 - v);
  const t = Math.PI * (1 - 0.55);
  const arc = (a0: number, a1: number) =>
    `M${x + r * Math.cos(a0)},${y - r * Math.sin(a0)} A${r},${r} 0 0 1 ${x + r * Math.cos(a1)},${y - r * Math.sin(a1)}`;
  return (
    <g opacity={o}>
      <path d={arc(Math.PI, t)} fill="none" stroke="#7c2d12" strokeOpacity={0.9} strokeWidth={r * 0.34} />
      <path d={arc(t, 0)} fill="none" stroke="#064e3b" strokeOpacity={0.9} strokeWidth={r * 0.34} />
      <line x1={x} y1={y} x2={x + r * 0.95 * Math.cos(a)} y2={y - r * 0.95 * Math.sin(a)} stroke={C.smallInk} strokeWidth={r * 0.16} strokeLinecap="round" />
      <circle cx={x} cy={y} r={r * 0.18} fill={C.smallInk} />
    </g>
  );
}

export const SMALL_W = 170;
export const SMALL_H = 110;

/**
 * SMALL model: a coral block with a dial on its face. (x, y) is the block's centre.
 * `dial` is the needle (0..1); `dialO` shows the face dial; `name` the words on its face.
 */
export function SmallModel({
  id,
  x,
  y,
  s = 1,
  o = 1,
  glow = 0,
  dial = 0.3,
  dialO = 1,
  name = 1,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  o?: number;
  glow?: number;
  dial?: number;
  dialO?: number;
  name?: number;
}) {
  if (o <= 0.004 || s <= 0.01) return null;
  const w = SMALL_W;
  const h = SMALL_H;
  const nx = lerp(0, 36, dialO);
  const big = dialO < 0.5;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, o)}>
      <defs>
        <linearGradient id={`${id}-small-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fda4af" />
          <stop offset="0.55" stopColor={C.small} />
          <stop offset="1" stopColor="#e11d48" />
        </linearGradient>
      </defs>
      <Glow x={0} y={0} r={150} color={C.small} o={glow} />
      <rect x={-w / 2 + 8} y={-h / 2 + 12} width={w} height={h} rx={22} fill={C.smallLo} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={22} fill={`url(#${id}-small-face)`} />
      <path d={`M${-w / 2 + 18},${-h / 2 + 3} H${w / 2 - 18}`} stroke="#fff1f2" strokeOpacity={0.75} strokeWidth={3} strokeLinecap="round" />
      <MiniDial x={-46} y={14} r={28} v={dial} o={dialO} />
      {name > 0.01 && (
        <g opacity={name}>
          <text x={nx} y={s < 0.85 ? 14 : 4} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={big ? 30 : 26} fill={C.smallInk}>
            SMALL
          </text>
          {s >= 0.85 && (
            <text x={nx} y={32} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={big ? 22 : 21} fill={C.smallInk}>
              model
            </text>
          )}
        </g>
      )}
    </g>
  );
}

// BIG's body is 320 dots (16 × 20): one dot per billion parameters when the chapter needs it.
export const BIG_W = 150;
export const BIG_H = 330;
const DOT_COLS = 16;
const DOT_ROWS = 20;
export const BIG_DOTS: { x: number; y: number; k: number }[] = (() => {
  const out: { x: number; y: number; k: number }[] = [];
  for (let r = 0; r < DOT_ROWS; r++)
    for (let c = 0; c < DOT_COLS; c++) out.push({ x: -BIG_W / 2 + 13 + c * ((BIG_W - 26) / (DOT_COLS - 1)), y: -BIG_H + 108 + r * 10.6, k: out.length });
  return out;
})();
/** the 18 dots that light when "18B activated" is shown: scattered, like experts picked per token */
export const BIG_LIT: number[] = (() => {
  const rand = mulberry32(53);
  const picked = new Set<number>();
  while (picked.size < 18) picked.add(Math.floor(rand() * BIG_DOTS.length));
  return [...picked];
})();
const LIT_ORDER = new Map(BIG_LIT.map((k, i) => [k, i]));
const TWINKLE = (() => {
  const rand = mulberry32(7);
  return BIG_DOTS.map(() => rand() * Math.PI * 2);
})();

/**
 * BIG model: a tall indigo tower. (x, base) is the middle of its foot.
 * `lit` lights the 18 active dots one after another (0..1).
 */
export function BigModel({
  id,
  x,
  base,
  s = 1,
  o = 1,
  glow = 0,
  dim = 0,
  lit = 0,
  life = 0,
  heat = 0,
}: {
  id: string;
  x: number;
  base: number;
  s?: number;
  o?: number;
  glow?: number;
  dim?: number;
  lit?: number;
  life?: number;
  heat?: number;
}) {
  if (o <= 0.004 || s <= 0.01) return null;
  const w = BIG_W;
  const h = BIG_H;
  const d = 16;
  return (
    <g transform={`translate(${x},${base}) scale(${s})`} opacity={Math.min(1, o) * (1 - 0.55 * dim)}>
      <defs>
        <linearGradient id={`${id}-big-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix('#818cf8', '#c4b5fd', heat)} />
          <stop offset="0.45" stopColor={mix(C.big, '#8b5cf6', heat)} />
          <stop offset="1" stopColor="#312e81" />
        </linearGradient>
        <linearGradient id={`${id}-big-side`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4338ca" />
          <stop offset="1" stopColor="#1e1b4b" />
        </linearGradient>
      </defs>
      <Glow x={0} y={-h * 0.55} r={230} color={heat > 0 ? mix(C.big, '#f0abfc', heat) : C.big} o={glow} />
      <path d={`M${w / 2},${-h} l${d},${-d * 0.7} V${-d * 0.7} l${-d},${d * 0.7} Z`} fill={`url(#${id}-big-side)`} />
      <path d={`M${-w / 2},${-h} l${d},${-d * 0.7} H${w / 2 + d} l${-d},${d * 0.7} Z`} fill="#a5b4fc" opacity={0.9} />
      <rect x={-w / 2} y={-h} width={w} height={h} rx={6} fill={`url(#${id}-big-face)`} />
      <rect x={-w / 2} y={-h} width={5} height={h} fill="#e0e7ff" opacity={0.45} />
      <rect x={-w / 2 + 14} y={-h + 18} width={w - 28} height={70} rx={10} fill={C.bigLo} />
      <text x={0} y={-h + 54} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill="#e0e7ff">
        BIG
      </text>
      <text x={0} y={-h + 78} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={Math.min(25, 20.5 / s)} fill={C.bigHi}>
        model
      </text>
      {BIG_DOTS.map((p) => {
        const order = LIT_ORDER.get(p.k);
        const on = order === undefined ? 0 : clamp(lit * 19 - order);
        const tw = 0.22 + 0.16 * Math.sin(life * 1.7 + TWINKLE[p.k]) + 0.35 * heat;
        return <circle key={p.k} cx={p.x} cy={p.y} r={on > 0 ? 2.4 + 1.6 * on : 2.3} fill={on > 0 ? mix('#c7d2fe', '#ffffff', on) : '#e0e7ff'} opacity={on > 0 ? 0.3 + 0.7 * on : tw * (1 - 0.6 * clamp(lit * 3))} />;
      })}
    </g>
  );
}

/**
 * Task card: white, folded corner. `ok` turns it green with a check, `unsure` amber with a question mark,
 * `page` draws a little web page on it instead of lines.
 */
export function TaskCard({
  x,
  y,
  s = 1,
  o = 1,
  ok = 0,
  unsure = 0,
  page = 0,
}: {
  x: number;
  y: number;
  s?: number;
  o?: number;
  ok?: number;
  unsure?: number;
  page?: number;
}) {
  if (o <= 0.004 || s <= 0.01) return null;
  const w = 78;
  const h = 98;
  const f = 20;
  const fill = unsure > 0 ? mix(C.card, C.unsure, unsure) : mix(C.card, C.ok, ok);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, o)}>
      <rect x={-w / 2 + 5} y={-h / 2 + 7} width={w} height={h} rx={9} fill="#000" opacity={0.35} />
      <path d={`M${-w / 2 + 9},${-h / 2} H${w / 2 - f} L${w / 2},${-h / 2 + f} V${h / 2 - 9} Q${w / 2},${h / 2} ${w / 2 - 9},${h / 2} H${-w / 2 + 9} Q${-w / 2},${h / 2} ${-w / 2},${h / 2 - 9} V${-h / 2 + 9} Q${-w / 2},${-h / 2} ${-w / 2 + 9},${-h / 2} Z`} fill={fill} />
      <path d={`M${w / 2 - f},${-h / 2} V${-h / 2 + f - 4} Q${w / 2 - f},${-h / 2 + f} ${w / 2 - f + 4},${-h / 2 + f} H${w / 2} Z`} fill="#cbd5e1" />
      <g opacity={1 - Math.max(ok, unsure)}>
        {page > 0.01 ? (
          <g opacity={page}>
            <rect x={-w / 2 + 8} y={-h / 2 + 10} width={w - 34} height={12} rx={3} fill="#94a3b8" />
            <rect x={-w / 2 + 8} y={-h / 2 + 30} width={w - 16} height={26} rx={4} fill="#a5b4fc" />
            <rect x={-w / 2 + 8} y={-h / 2 + 62} width={w - 30} height={8} rx={3} fill="#cbd5e1" />
            <rect x={-w / 2 + 8} y={-h / 2 + 76} width={28} height={12} rx={4} fill={C.small} />
          </g>
        ) : (
          [0, 1, 2, 3].map((i) => <rect key={i} x={-w / 2 + 10} y={-h / 2 + 26 + i * 16} width={i === 3 ? 30 : w - 20 - (i % 2) * 10} height={7} rx={3.5} fill="#94a3b8" />)
        )}
      </g>
      {ok > 0.01 && (
        <path d="M-18,2 L-5,16 L20,-14" fill="none" stroke="#064e3b" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={ok} />
      )}
      {unsure > 0.01 && (
        <text x={0} y={20} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={60} fill="#451a03" opacity={unsure}>
          ?
        </text>
      )}
    </g>
  );
}

/** Yellow tag on anything made up: "an example", "a sketch, not measured". */
export function ExampleTag({ x, y, text = 'an example', o = 1, anchor = 'start' }: { x: number; y: number; text?: string; o?: number; anchor?: 'start' | 'middle' | 'end' }) {
  if (o <= 0.004) return null;
  const w = text.length * 11.2 + 40;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={Math.min(1, o)}>
      <path d={`M${x0 + 14},${y - 17} H${x0 + w - 6} Q${x0 + w},${y - 17} ${x0 + w},${y - 11} V${y + 11} Q${x0 + w},${y + 17} ${x0 + w - 6},${y + 17} H${x0 + 14} L${x0},${y} Z`} fill={C.tag} />
      <circle cx={x0 + 13} cy={y} r={3.5} fill="#713f12" />
      <text x={x0 + 24} y={y + 7.5} fontFamily={FONT} fontWeight={700} fontSize={21} fill="#422006">
        {text}
      </text>
    </g>
  );
}

/** Padlock: closed = decided in advance and frozen. */
export function Padlock({ x, y, s = 1, o = 1, closed = 1, color = C.ok }: { x: number; y: number; s?: number; o?: number; closed?: number; color?: string }) {
  if (o <= 0.004 || s <= 0.01) return null;
  const lift = (1 - closed) * 18;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, o)}>
      <path d={`M-16,${-4 - lift} V${-22 - lift} A16,16 0 0 1 16,${-22 - lift} V${-4 - lift * (closed > 0.98 ? 1 : 0.2)}`} fill="none" stroke="#cbd5e1" strokeWidth={8} strokeLinecap="round" />
      <rect x={-27} y={-8} width={54} height={44} rx={9} fill={color} />
      <rect x={-27} y={-8} width={54} height={8} rx={4} fill="#fff" opacity={0.3} />
      <circle cx={0} cy={11} r={5.5} fill="#052e1c" />
      <rect x={-2.5} y={12} width={5} height={13} rx={2} fill="#052e1c" />
    </g>
  );
}

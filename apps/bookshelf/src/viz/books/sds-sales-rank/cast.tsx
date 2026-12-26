// The Sales Rank: the recurring cast. Receipt, pair tag, machine, leaderboard, object store, clock, and the
// two category colours. Every chapter draws these the same way, in the same colours.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ──
export const TEXT = colors.TEXT;
export const MUTED = colors.MUTED;
export const CREAM = '#f6f0e4';
export const CREAM_SHADE = '#ddd3bf';
export const RED = '#d6202b'; // the receipt stripe, the key outline, the crown
export const RED_LIT = '#f0525b'; // red that has to be read on the dark
export const INK = '#1d2433';
export const PAPER_INK = '#2a2f3a';
export const SLATE = '#55627a';
export const SLATE_LIT = '#8494b0';
export const GREEN = '#2e9e5b';
export const GREEN_LIT = '#4fd18a';
export const CAT1 = '#3b7dd8';
export const CAT1_LIT = '#7fb0f5';
export const CAT2 = '#e3a31b';
export const CAT2_LIT = '#f5c55a';
export const TROUBLE = '#fb7185';
export const GOLD = '#fbbf24';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ──
export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, from one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp01(p * (n + spread) - i);
/** where u sits between a and b, 0..1 */
export const win = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));

// ── text ──
export function Label({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  font?: string;
  spacing?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={opacity}
      letterSpacing={spacing}
    >
      {children}
    </text>
  );
}

/** A soft glow made of layered translucent circles (cheaper than a filter). */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      {[1, 0.72, 0.5, 0.32].map((k, i) => (
        <circle key={i} cx={x} cy={y} r={r * k} fill={color} opacity={0.07 + i * 0.03} />
      ))}
    </g>
  );
}

// ── the receipt ──
/** The outline of a slip with a torn bottom edge, top-left at 0,0. */
export function slipPath(w: number, h: number, tooth = 14, depth = 6): string {
  const n = Math.max(2, Math.round(w / tooth));
  const step = w / n;
  let d = `M0,4 Q0,0 4,0 L${w - 4},0 Q${w},0 ${w},4 L${w},${h - depth}`;
  for (let i = n - 1; i >= 0; i--) {
    const x0 = i * step;
    d += ` L${x0 + step / 2},${h} L${x0},${h - depth}`;
  }
  return d + ' Z';
}

/** Defs every chapter needs; ids carry the chapter so books drawn side by side never collide. */
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fffaf0" />
        <stop offset="0.55" stopColor={CREAM} />
        <stop offset="1" stopColor={CREAM_SHADE} />
      </linearGradient>
      <linearGradient id={`${uid}-slate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6b7a95" />
        <stop offset="1" stopColor="#3d4759" />
      </linearGradient>
      <linearGradient id={`${uid}-ink`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a3348" />
        <stop offset="1" stopColor="#151b28" />
      </linearGradient>
      <radialGradient id={`${uid}-pool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.07" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A cream receipt slip: torn bottom, red stripe down the left, a soft shadow under it. Children are drawn in its
 *  own coordinates (0,0 is its top-left). */
export function Slip({
  uid,
  x,
  y,
  w,
  h,
  opacity = 1,
  scale = 1,
  rotate = 0,
  stripe = RED,
  tooth,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  scale?: number;
  rotate?: number;
  stripe?: string;
  tooth?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.003 || scale <= 0.001) return null;
  const d = slipPath(w, h, tooth ?? Math.max(10, Math.min(18, w / 24)), Math.max(3, Math.min(7, h / 9)));
  const sw = Math.max(4, Math.min(9, w / 70));
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) rotate(${rotate}) scale(${scale})`}>
      <path d={d} transform="translate(5,7)" fill="#000" opacity={0.35} />
      <path d={d} fill={`url(#${uid}-paper)`} />
      <rect x={0} y={0} width={sw} height={h - 7} fill={stripe} />
      <line x1={4} y1={1} x2={w - 4} y2={1} stroke="#fff" strokeWidth={1.5} opacity={0.8} />
      {children}
    </g>
  );
}

/** Rows of dark marks standing for printed text too small to read (texture, not words). */
export function InkMarks({
  x,
  y,
  w,
  rows,
  pitch,
  seed,
  color = PAPER_INK,
  height = 5,
  opacity = 0.75,
}: {
  x: number;
  y: number;
  w: number;
  rows: number;
  pitch: number;
  seed: number;
  color?: string;
  height?: number;
  opacity?: number;
}) {
  const out: ReactNode[] = [];
  let s = seed * 9301 + 49297;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let r = 0; r < rows; r++) {
    let cx = x;
    const end = x + w * (0.55 + 0.45 * rnd());
    while (cx < end) {
      const len = 8 + rnd() * 30;
      const l = Math.min(len, end - cx);
      if (l > 3) out.push(<rect key={`${r}-${cx}`} x={cx} y={y + r * pitch} width={l} height={height} rx={1.5} fill={color} />);
      cx += len + 6 + rnd() * 6;
    }
  }
  return <g opacity={opacity}>{out}</g>;
}

// ── the pair tag ──
/** A rounded tag split in two: the key on the left in a red outline, the value on the right on dark ink.
 *  x,y is its centre. `cat` picks the category colour of the key text. */
export function PairTag({
  x,
  y,
  w,
  h = 54,
  split = 0.72,
  keyText,
  valueText,
  cat,
  opacity = 1,
  scale = 1,
  flipX = 1,
  keyGlow = 0,
  valueSize = 30,
  keySize = 22,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  split?: number;
  keyText: ReactNode;
  valueText: ReactNode;
  cat: 1 | 2;
  opacity?: number;
  scale?: number;
  /** -1..1, a card turning over (drawn as a horizontal squash) */
  flipX?: number;
  keyGlow?: number;
  valueSize?: number;
  keySize?: number;
}) {
  if (opacity <= 0.003) return null;
  const kw = w * split;
  const vw = w - kw;
  const c = cat === 1 ? CAT1 : CAT2;
  const cl = cat === 1 ? CAT1_LIT : CAT2_LIT;
  const sx = Math.max(0.02, Math.abs(flipX));
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${sx * scale},${scale})`}>
      <rect x={-w / 2 + 4} y={-h / 2 + 6} width={w} height={h} rx={12} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill="#141a26" stroke={c} strokeWidth={2} strokeOpacity={0.55} />
      {keyGlow > 0.01 && (
        <rect x={-w / 2 - 6} y={-h / 2 - 6} width={kw + 12} height={h + 12} rx={16} fill={GOLD} opacity={0.22 * keyGlow} />
      )}
      <rect x={-w / 2 + 4} y={-h / 2 + 4} width={kw - 8} height={h - 8} rx={9} fill={c} fillOpacity={0.16} stroke={RED} strokeWidth={3} />
      <rect x={-w / 2 + kw} y={-h / 2 + 4} width={vw - 4} height={h - 8} rx={9} fill={INK} />
      {sx > 0.35 && <text x={-w / 2 + kw / 2} y={1} fontSize={keySize} fontFamily={mono} fontWeight={700} fill={cl} textAnchor="middle" dominantBaseline="middle">
        {keyText}
      </text>}
      {sx > 0.35 && <text x={-w / 2 + kw + vw / 2 - 2} y={1} fontSize={valueSize} fontFamily={mono} fontWeight={700} fill="#f4f6fb" textAnchor="middle" dominantBaseline="middle">
        {valueText}
      </text>}
    </g>
  );
}

// ── the machine ──
/** A flat slate square with a green power dot. `lit` brightens it to say "this one". */
export function Machine({
  uid,
  x,
  y,
  size,
  lit = 0,
  power = 1,
  opacity = 1,
}: {
  uid: string;
  x: number;
  y: number;
  size: number;
  lit?: number;
  power?: number;
  opacity?: number;
}) {
  if (opacity <= 0.003 || size <= 0.5) return null;
  const s = size;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      {lit > 0.01 && <rect x={-s / 2 - 10} y={-s / 2 - 10} width={s + 20} height={s + 20} rx={s * 0.2} fill={GREEN_LIT} opacity={0.18 * lit} />}
      <rect x={-s / 2 + 3} y={-s / 2 + 5} width={s} height={s} rx={s * 0.14} fill="#000" opacity={0.35} />
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.14} fill={`url(#${uid}-slate)`} stroke={lit > 0.5 ? GREEN_LIT : SLATE_LIT} strokeWidth={lit > 0.5 ? 3 : 1.5} strokeOpacity={0.4 + 0.6 * lit} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={-s * 0.32} y={-s * 0.26 + i * s * 0.17} width={s * 0.42} height={Math.max(2, s * 0.06)} rx={1} fill="#1f2635" opacity={0.7} />
      ))}
      <circle cx={s * 0.27} cy={s * 0.27} r={Math.max(3, s * 0.075)} fill={power > 0.5 ? GREEN_LIT : '#2b3445'} opacity={0.35 + 0.65 * power} />
      {power > 0.5 && <circle cx={s * 0.27} cy={s * 0.27} r={Math.max(6, s * 0.15)} fill={GREEN_LIT} opacity={0.22 * power} />}
    </g>
  );
}

// ── leaderboard row ──
/** One row of a ranked list: rank, name, number. `crown` puts the red bar on the leader. */
export function BoardRow({
  x,
  y,
  w,
  h = 56,
  rank,
  name,
  value,
  cat,
  crown = 0,
  opacity = 1,
  nameSize = 28,
  valueSize = 32,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  rank?: ReactNode;
  name: ReactNode;
  value?: ReactNode;
  cat: 1 | 2 | 0;
  crown?: number;
  opacity?: number;
  nameSize?: number;
  valueSize?: number;
}) {
  if (opacity <= 0.003) return null;
  const c = cat === 1 ? CAT1 : cat === 2 ? CAT2 : SLATE_LIT;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <rect x={4} y={6} width={w} height={h} rx={10} fill="#000" opacity={0.3} />
      <rect x={0} y={0} width={w} height={h} rx={10} fill="#f2f4f8" />
      <rect x={0} y={0} width={10} height={h} rx={4} fill={c} />
      {crown > 0.01 && <rect x={-2} y={-2} width={w + 4} height={h + 4} rx={12} fill="none" stroke={RED} strokeWidth={5} opacity={crown} />}
      {rank !== '' && rank !== undefined && (
        <text x={34} y={h / 2 + 1} fontSize={24} fontFamily={ui} fontWeight={800} fill="#6b7486" textAnchor="middle" dominantBaseline="middle">
          {rank}
        </text>
      )}
      <text x={rank !== '' && rank !== undefined ? 58 : 30} y={h / 2 + 1} fontSize={nameSize} fontFamily={mono} fontWeight={700} fill={INK} dominantBaseline="middle">
        {name}
      </text>
      {value !== undefined && (
        <text x={w - 18} y={h / 2 + 1} fontSize={valueSize} fontFamily={mono} fontWeight={800} fill={INK} textAnchor="end" dominantBaseline="middle">
          {value}
        </text>
      )}
    </g>
  );
}

/** The red crown bar that sits on a leader's row. */
export function Crown({ x, y, w, opacity = 1 }: { x: number; y: number; w: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - 12} width={w} height={9} rx={4.5} fill={RED} />
      <path d={`M${x + w / 2 - 22},${y - 14} l8,-16 l14,10 l14,-10 l8,16 Z`} fill={RED} />
    </g>
  );
}

// ── the object store ──
/** A storage bucket: a cream-rimmed pail, drawn with thickness. x,y is the centre of its mouth. */
export function Bucket({
  uid,
  x,
  y,
  w,
  h,
  opacity = 1,
  fill = 0,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  /** 0..1, how high the receipts inside reach */
  fill?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.003) return null;
  const rx = w / 2;
  const ry = w * 0.12;
  const bw = w * 0.78;
  const body = `M${-rx},0 L${-bw / 2},${h} A${bw / 2},${ry * 0.8} 0 0 0 ${bw / 2},${h} L${rx},0 Z`;
  const fy = h - fill * (h - ry);
  const fw = lerp(bw, w, 1 - fy / h) / 2;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <ellipse cx={0} cy={h + 16} rx={bw * 0.6} ry={14} fill="#000" opacity={0.3} />
      <path d={body} fill={`url(#${uid}-bucket)`} />
      <path d={body} fill="none" stroke="#9fb4d6" strokeWidth={2} strokeOpacity={0.5} />
      <ellipse cx={0} cy={0} rx={rx} ry={ry} fill="#0e1422" stroke="#c7d6ee" strokeWidth={3} />
      {fill > 0.01 && <ellipse cx={0} cy={Math.max(fy, 2)} rx={fw * 0.94} ry={ry * 0.8 * (fw / rx)} fill={CREAM} opacity={0.9} />}
      {children}
    </g>
  );
}

export function BucketDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-bucket`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#25324a" />
        <stop offset="0.35" stopColor="#4a5f85" />
        <stop offset="0.6" stopColor="#33445f" />
        <stop offset="1" stopColor="#1b2436" />
      </linearGradient>
    </defs>
  );
}

// ── the clock ring ──
/** A clock face whose hand sits at `turn` (whole turns). `sweep` fills the ring as an arc, 0..1. */
export function ClockRing({
  x,
  y,
  r,
  turn,
  sweep = 0,
  opacity = 1,
  color = GOLD,
}: {
  x: number;
  y: number;
  r: number;
  turn: number;
  sweep?: number;
  opacity?: number;
  color?: string;
}) {
  if (opacity <= 0.003) return null;
  const a = turn * Math.PI * 2 - Math.PI / 2;
  const s = clamp01(sweep);
  const ea = -Math.PI / 2 + s * Math.PI * 2 * 0.9999;
  const arc =
    s > 0.001
      ? `M${x},${y - r} A${r},${r} 0 ${s > 0.5 ? 1 : 0} 1 ${x + r * Math.cos(ea)},${y + r * Math.sin(ea)}`
      : '';
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="#111726" stroke="#3a4560" strokeWidth={6} />
      {arc && <path d={arc} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" />}
      {Array.from({ length: 12 }, (_, i) => {
        const t = (i / 12) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={x + Math.cos(t) * r * 0.78}
            y1={y + Math.sin(t) * r * 0.78}
            x2={x + Math.cos(t) * r * 0.9}
            y2={y + Math.sin(t) * r * 0.9}
            stroke="#8da2be"
            strokeWidth={i % 3 === 0 ? 4 : 2}
          />
        );
      })}
      <line x1={x} y1={y} x2={x + Math.cos(a) * r * 0.7} y2={y + Math.sin(a) * r * 0.7} stroke={color} strokeWidth={5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={6} fill={color} />
    </g>
  );
}

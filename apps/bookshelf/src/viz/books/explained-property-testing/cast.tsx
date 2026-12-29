// Testing Without an Oracle: the recurring cast.
// The subject = a squat slate machine (input slot left, lit window right), only its label changes.
// Answer card = cream card with a hand-written number; where there is none, a dashed empty outline.
// Verdicts = round green tick / round crimson cross, same size everywhere. Witness = thick gold outline + gold flag.
// Crimson always means wrong, green always means checked and fine, gold always means "look here".
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const INK = colors.TEXT;
export const SOFT = '#cfd6e2';
export const DIM = '#98a3b6';
export const SLATE = '#3b4654';
export const SLATE_HI = '#56657a';
export const SLATE_LO = '#252d38';
export const RIM = '#c3cfdd';
export const STEEL = '#8fb3d9'; // the subject's light, neutral tiles
export const CREAM = '#f1e6cc';
export const CREAM_DEEP = '#d8c9a6';
export const PAPER_INK = '#2b2620';
export const GREEN = '#3aa86b';
export const GREEN_LIT = '#62d897';
export const CRIMSON = '#a01f3c';
export const CRIMSON_LIT = '#ff5f80';
export const CRIMSON_MID = '#d0365a';
export const GOLD = '#e3a82b';
export const GOLD_LIT = '#ffcf5a';
export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const serif = colors.font.math;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const commas = (n: number) => Math.round(n).toLocaleString('en-US');

// ── the median of this book, and its bug ───────────────────────────────────
/** the language default sort: compares as text */
export const buggyMedian = (xs: number[]): number => {
  const s = [...xs].sort();
  return s[Math.floor(s.length / 2)];
};
export const trueMedian = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

// ── shared gradients (one set per chapter, ids carry the chapter) ──────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-slate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5a6a80" />
        <stop offset="0.18" stopColor="#465365" />
        <stop offset="1" stopColor="#272f3a" />
      </linearGradient>
      <linearGradient id={`${uid}-slate-side`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.10" />
        <stop offset="0.12" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="0.88" stopColor="#000000" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
      </linearGradient>
      <radialGradient id={`${uid}-window`} cx="0.5" cy="0.45" r="0.7">
        <stop offset="0" stopColor="#e9f3ff" />
        <stop offset="0.45" stopColor={STEEL} />
        <stop offset="1" stopColor="#3b5878" />
      </radialGradient>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#fbf3df" />
        <stop offset="1" stopColor={CREAM_DEEP} />
      </linearGradient>
      <radialGradient id={`${uid}-glow-gold`}>
        <stop offset="0" stopColor={GOLD_LIT} stopOpacity="0.55" />
        <stop offset="1" stopColor={GOLD_LIT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-steel`}>
        <stop offset="0" stopColor={STEEL} stopOpacity="0.35" />
        <stop offset="1" stopColor={STEEL} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-crimson`}>
        <stop offset="0" stopColor={CRIMSON_LIT} stopOpacity="0.45" />
        <stop offset="1" stopColor={CRIMSON_LIT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-green`}>
        <stop offset="0" stopColor={GREEN_LIT} stopOpacity="0.45" />
        <stop offset="1" stopColor={GREEN_LIT} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

// ── the subject machine ────────────────────────────────────────────────────
/** centred on (x, y); w × h body. `lit` brightens the window; `windowColor` tints it. */
export function Machine({
  uid,
  x,
  y,
  w,
  h,
  label,
  labelSize = 30,
  lit = 1,
  opacity = 1,
  windowText,
  windowTextColor = PAPER_INK,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  labelSize?: number;
  lit?: number;
  opacity?: number;
  windowText?: string;
  windowTextColor?: string;
  children?: ReactNode;
}) {
  if (opacity <= 0.001) return null;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const depth = Math.min(16, h * 0.12);
  const ww = Math.min(w * 0.3, h * 0.7);
  const wh = h * 0.52;
  const wx = x0 + w - ww - w * 0.08;
  const wy = y - wh / 2 + depth * 0.2;
  return (
    <g opacity={opacity}>
      {/* glow under */}
      <ellipse cx={x} cy={y0 + h + 6} rx={w * 0.55} ry={h * 0.12} fill="#000" opacity={0.35} />
      {/* top face for thickness */}
      <path
        d={`M${x0 + 10},${y0} L${x0 + w - 10},${y0} L${x0 + w - 2},${y0 + depth} L${x0 + 2},${y0 + depth} Z`}
        fill="#6b7c93"
        opacity={0.9}
      />
      <rect x={x0} y={y0 + depth * 0.6} width={w} height={h - depth * 0.6} rx={12} fill={`url(#${uid}-slate)`} />
      <rect x={x0} y={y0 + depth * 0.6} width={w} height={h - depth * 0.6} rx={12} fill={`url(#${uid}-slate-side)`} />
      <rect
        x={x0 + 0.75}
        y={y0 + depth * 0.6 + 0.75}
        width={w - 1.5}
        height={h - depth * 0.6 - 1.5}
        rx={11.5}
        fill="none"
        stroke={RIM}
        strokeOpacity={0.55}
        strokeWidth={1.5}
      />
      {/* input slot */}
      <rect x={x0 - 4} y={y - h * 0.16} width={w * 0.07 + 4} height={h * 0.32} rx={4} fill="#11161d" />
      <rect x={x0 - 4} y={y - h * 0.16} width={w * 0.07 + 4} height={h * 0.32} rx={4} fill="none" stroke={RIM} strokeOpacity={0.35} />
      {/* rivets */}
      {[0.12, 0.88].map((fx) => (
        <circle key={fx} cx={x0 + w * fx} cy={y0 + h - 12} r={2.5} fill="#8796ab" opacity={0.6} />
      ))}
      {/* output window */}
      <rect x={wx - 5} y={wy - 5} width={ww + 10} height={wh + 10} rx={10} fill="#141a22" />
      <rect x={wx} y={wy} width={ww} height={wh} rx={7} fill={`url(#${uid}-window)`} opacity={0.35 + 0.65 * lit} />
      <rect x={wx} y={wy} width={ww} height={wh * 0.35} rx={7} fill="#ffffff" opacity={0.12 * lit} />
      {windowText !== undefined && (
        <text
          x={wx + ww / 2}
          y={wy + wh / 2 + Math.min(wh * 0.6, ww * 0.42) * 0.36}
          textAnchor="middle"
          fontFamily={ui}
          fontWeight={800}
          fontSize={Math.min(wh * 0.6, ww * 0.42)}
          fill={windowTextColor}
        >
          {windowText}
        </text>
      )}
      {label && (
        <text
          x={x0 + (wx - x0) / 2 + w * 0.02}
          y={y + labelSize * 0.36 + depth * 0.25}
          textAnchor="middle"
          fontFamily={ui}
          fontWeight={700}
          fontSize={labelSize}
          fill="#eef3f9"
          letterSpacing={0.5}
        >
          {label}
        </text>
      )}
      {children}
    </g>
  );
}

// ── answer card ────────────────────────────────────────────────────────────
/** centred on (x, y). `write` 0..1 reveals the number left to right; `empty` draws the dashed outline instead. */
export function AnswerCard({
  uid,
  x,
  y,
  w,
  h,
  value,
  write = 1,
  empty = false,
  opacity = 1,
  fontSize,
  rot = 0,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  value?: string;
  write?: number;
  empty?: boolean;
  opacity?: number;
  fontSize?: number;
  rot?: number;
}) {
  if (opacity <= 0.001) return null;
  const fs = fontSize ?? h * 0.62;
  if (empty) {
    return (
      <g opacity={opacity} transform={`rotate(${rot} ${x} ${y})`}>
        <rect
          x={x - w / 2}
          y={y - h / 2}
          width={w}
          height={h}
          rx={Math.min(8, h * 0.12)}
          fill="#f1e6cc"
          fillOpacity={0.04}
          stroke={CREAM}
          strokeWidth={Math.max(2, h * 0.035)}
          strokeDasharray={`${Math.max(6, h * 0.11)} ${Math.max(5, h * 0.08)}`}
        />
      </g>
    );
  }
  const corner = Math.min(w, h) * 0.22;
  const clip = `${uid}-cw-${Math.round(x)}-${Math.round(y)}`;
  return (
    <g opacity={opacity} transform={`rotate(${rot} ${x} ${y})`}>
      <rect x={x - w / 2 + 3} y={y - h / 2 + 5} width={w} height={h} rx={5} fill="#000" opacity={0.35} />
      <path
        d={`M${x - w / 2},${y - h / 2 + 5} q0,-5 5,-5 L${x + w / 2 - corner},${y - h / 2} L${x + w / 2},${y - h / 2 + corner} L${x + w / 2},${y + h / 2 - 5} q0,5 -5,5 L${x - w / 2 + 5},${y + h / 2} q-5,0 -5,-5 Z`}
        fill={`url(#${uid}-paper)`}
      />
      <path
        d={`M${x + w / 2 - corner},${y - h / 2} L${x + w / 2 - corner},${y - h / 2 + corner} L${x + w / 2},${y - h / 2 + corner} Z`}
        fill={CREAM_DEEP}
      />
      {value !== undefined && write > 0 && (
        <>
          <clipPath id={clip}>
            <rect x={x - w / 2} y={y - h / 2} width={w * clamp01(write)} height={h} />
          </clipPath>
          <text
            x={x}
            y={y + fs * 0.35}
            textAnchor="middle"
            fontFamily={serif}
            fontStyle="italic"
            fontWeight={700}
            fontSize={fs}
            fill={PAPER_INK}
            clipPath={`url(#${clip})`}
          >
            {value}
          </text>
        </>
      )}
    </g>
  );
}

// ── verdict marks ──────────────────────────────────────────────────────────
export function Tick({ x, y, r = 18, u = 1, opacity = 1 }: { x: number; y: number; r?: number; u?: number; opacity?: number }) {
  if (u <= 0.001 || opacity <= 0.001) return null;
  const s = r / 18;
  const len = 30 * s;
  return (
    <g opacity={opacity * clamp01(u * 3)}>
      <circle cx={x} cy={y} r={r * (0.7 + 0.3 * clamp01(u * 2))} fill={GREEN} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={GREEN_LIT} strokeWidth={1.5 * s} opacity={0.8} />
      <path
        d={`M${x - 8 * s},${y + 0.5 * s} L${x - 2.5 * s},${y + 6 * s} L${x + 8.5 * s},${y - 6 * s}`}
        fill="none"
        stroke="#fff"
        strokeWidth={3.6 * s}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - clamp01(u * 1.6 - 0.4))}
      />
    </g>
  );
}

export function Cross({ x, y, r = 18, u = 1, opacity = 1 }: { x: number; y: number; r?: number; u?: number; opacity?: number }) {
  if (u <= 0.001 || opacity <= 0.001) return null;
  const s = r / 18;
  const a = clamp01(u * 1.6 - 0.4);
  const d = 7 * s;
  return (
    <g opacity={opacity * clamp01(u * 3)}>
      <circle cx={x} cy={y} r={r * (0.7 + 0.3 * clamp01(u * 2))} fill={CRIMSON} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={CRIMSON_LIT} strokeWidth={1.5 * s} opacity={0.85} />
      <line x1={x - d} y1={y - d} x2={x - d + 2 * d * clamp01(a * 2)} y2={y - d + 2 * d * clamp01(a * 2)} stroke="#fff" strokeWidth={3.6 * s} strokeLinecap="round" />
      {a > 0.5 && (
        <line x1={x + d} y1={y - d} x2={x + d - 2 * d * clamp01(a * 2 - 1)} y2={y - d + 2 * d * clamp01(a * 2 - 1)} stroke="#fff" strokeWidth={3.6 * s} strokeLinecap="round" />
      )}
    </g>
  );
}

/** a big hand-drawn cross over something (e.g. the empty card): two strokes drawn by u */
export function StrikeX({ x, y, r, u, color = CRIMSON_LIT, width = 6 }: { x: number; y: number; r: number; u: number; color?: string; width?: number }) {
  if (u <= 0.001) return null;
  const a = clamp01(u * 2);
  const b = clamp01(u * 2 - 1);
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

// ── the witness flag ───────────────────────────────────────────────────────
export function Flag({ x, y, s = 1, opacity = 1, wave = 0 }: { x: number; y: number; s?: number; opacity?: number; wave?: number }) {
  if (opacity <= 0.001) return null;
  const k = Math.sin(wave) * 3 * s;
  return (
    <g opacity={opacity}>
      <line x1={x} y1={y} x2={x} y2={y - 34 * s} stroke={GOLD_LIT} strokeWidth={2.5 * s} strokeLinecap="round" />
      <path d={`M${x},${y - 34 * s} q${12 * s},${-4 * s + k} ${24 * s},${2 * s} l${-6 * s},${7 * s} l${6 * s},${7 * s} q${-12 * s},${-5 * s - k} ${-24 * s},${-2 * s} Z`} fill={GOLD} />
    </g>
  );
}

// ── the hand that writes the answers ───────────────────────────────────────
/** pen tip at (x, y) */
export function Hand({ x, y, s = 1, opacity = 1, lift = 0 }: { x: number; y: number; s?: number; opacity?: number; lift?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y - lift * 10 * s}) scale(${s}) rotate(${-8 + lift * 14})`}>
      {/* pen */}
      <path d="M0,0 L6,-10 L40,-46 L46,-40 L12,-6 Z" fill="#e7edf5" stroke="#1a2029" strokeWidth={1.5} />
      <path d="M0,0 L6,-10 L12,-6 Z" fill={PAPER_INK} />
      {/* hand */}
      <path
        d="M22,-20 q-6,6 2,12 q10,6 20,-2 q14,-10 22,-24 q4,-10 -6,-14 q-10,-4 -20,4 q-10,8 -18,24 Z"
        fill="#d9c1a3"
        stroke="#2a2320"
        strokeWidth={1.5}
      />
      <path d="M30,-24 q8,-8 16,-6" fill="none" stroke="#2a2320" strokeWidth={1.3} opacity={0.6} />
    </g>
  );
}

// ── a person (the human judge) ─────────────────────────────────────────────
export function Person({ x, y, s = 1, opacity = 1, color = SOFT }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-46} r={15} fill={color} />
      <path d="M-28,0 q0,-28 28,-28 q28,0 28,28 Z" fill={color} />
    </g>
  );
}

// ── a rubber stamp ─────────────────────────────────────────────────────────
/** u 0..1: drops from large to its place */
export function Stamp({
  x,
  y,
  text,
  color,
  u,
  rot = -8,
  size = 30,
  opacity = 1,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  u: number;
  rot?: number;
  size?: number;
  opacity?: number;
}) {
  if (u <= 0.001 || opacity <= 0.001) return null;
  const k = 1 + 0.6 * (1 - clamp01(u));
  const w = text.length * size * 0.66 + size * 0.9;
  const h = size * 1.5;
  return (
    <g opacity={opacity * clamp01(u * 2.5)} transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill="#0b0d10" fillOpacity={0.55} stroke={color} strokeWidth={3.5} />
      <text x={0} y={size * 0.36} textAnchor="middle" fontFamily={ui} fontWeight={900} fontSize={size} letterSpacing={2} fill={color}>
        {text}
      </text>
    </g>
  );
}

/** a short label, optional dark pill behind it so it reads over marks */
export function Label({
  x,
  y,
  text,
  size = 26,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  pill = false,
  family = ui,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  pill?: boolean;
  family?: string;
}) {
  if (opacity <= 0.001) return null;
  const w = text.length * size * 0.54 + size * 0.8;
  const px = anchor === 'middle' ? x - w / 2 : anchor === 'start' ? x - size * 0.4 : x - w + size * 0.4;
  return (
    <g opacity={opacity}>
      {pill && <rect x={px} y={y - size * 0.95} width={w} height={size * 1.35} rx={size * 0.3} fill="#07090c" fillOpacity={0.72} />}
      <text x={x} y={y} textAnchor={anchor} fontFamily={family} fontWeight={weight} fontSize={size} fill={color}>
        {text}
      </text>
    </g>
  );
}

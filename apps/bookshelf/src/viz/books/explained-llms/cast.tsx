// Language Models: the recurring cast. The tape (dark rounded chips with warm-white monospaced letters, spaces as
// underscores), the gold marker (a thick gold outline on whatever the rule is acting on), the odds bars (blue, the true
// or chosen one gold) and the big number (one white readout). Every chapter draws them from here, so each keeps one
// shape, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette. Gold is the rule / the thing that is right now being acted on; blue the model's odds; red trouble;
// green right.
// ---------------------------------------------------------------------------
export const PAPER = '#f2efe6'; // the tape's letters
export const GOLD = '#c79100'; // the marker
export const GOLD_LIT = '#f3bd2e'; // gold text and glow, readable on every background
export const BLUE = '#4f8fd6'; // the odds bars
export const BLUE_LIT = '#8fbcf2';
export const WHITE = '#ffffff'; // the big number
export const RED = '#fb7185'; // trouble
export const GREEN = '#34d399'; // right
export const GREY = '#8b95a7';
export const DIM = '#a3adbd';
export const INK = colors.TEXT;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** progress of item i of n, from one channel running 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread) - i, 0, 1);
/** 0 → 1 between a and b */
export const span = (v: number, a: number, b: number): number => clamp((v - a) / (b - a));
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = clamp(u);
  return `#${pa.map((v, k) => Math.round(v + (pb[k] - v) * c).toString(16).padStart(2, '0')).join('')}`;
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
  italic?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      style={{ paintOrder: 'stroke', stroke: HALO, strokeWidth: size * 0.16, strokeLinejoin: 'round' }}
    >
      {children}
    </text>
  );
}

/** The big number: one white readout, with a smaller unit after it. */
export function BigNum({
  x,
  y,
  value,
  unit,
  size = 112,
  color = WHITE,
  unitColor = DIM,
  opacity = 1,
  anchor = 'end',
}: {
  x: number;
  y: number;
  value: string;
  unit?: string;
  size?: number;
  color?: string;
  unitColor?: string;
  opacity?: number;
  anchor?: 'start' | 'end';
}) {
  if (opacity <= 0.01) return null;
  // the unit sits after the number; with anchor 'end' the whole readout ends at x
  const unitW = unit ? unit.length * size * 0.32 * 0.56 + size * 0.12 : 0;
  const numX = anchor === 'end' ? x - unitW : x;
  return (
    <g opacity={Math.min(1, opacity)}>
      <text
        x={numX}
        y={y}
        fontSize={size}
        fontFamily={UI}
        fontWeight={700}
        textAnchor={anchor === 'end' ? 'end' : 'start'}
        fill={color}
        style={{ paintOrder: 'stroke', stroke: HALO, strokeWidth: size * 0.08, fontVariantNumeric: 'tabular-nums' }}
      >
        {value}
        {unit && anchor === 'start' && (
          <tspan fontSize={size * 0.32} fontWeight={600} fill={unitColor} dx={size * 0.14}>
            {unit}
          </tspan>
        )}
      </text>
      {unit && anchor === 'end' && (
        <text
          x={x}
          y={y}
          fontSize={size * 0.32}
          fontFamily={UI}
          fontWeight={600}
          textAnchor="end"
          fill={unitColor}
          style={{ paintOrder: 'stroke', stroke: HALO, strokeWidth: 4 }}
        >
          {unit}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Gradients. Each chapter puts <CastDefs id="explained-llms-<n>" /> once and passes the same id on.
// ---------------------------------------------------------------------------
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-chip`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a3f4c" />
        <stop offset="0.5" stopColor="#262a34" />
        <stop offset="1" stopColor="#181b22" />
      </linearGradient>
      <linearGradient id={`${id}-chipfused`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a4436" />
        <stop offset="0.5" stopColor="#2e2a22" />
        <stop offset="1" stopColor="#1c1a15" />
      </linearGradient>
      <linearGradient id={`${id}-blue`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9cc6f6" />
        <stop offset="0.25" stopColor={BLUE} />
        <stop offset="1" stopColor="#24456e" />
      </linearGradient>
      <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe08a" />
        <stop offset="0.25" stopColor={GOLD_LIT} />
        <stop offset="1" stopColor="#6e5000" />
      </linearGradient>
      <linearGradient id={`${id}-green`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#a7f3d0" />
        <stop offset="0.25" stopColor={GREEN} />
        <stop offset="1" stopColor="#0f5a40" />
      </linearGradient>
      <linearGradient id={`${id}-white`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.3" stopColor="#d9dde6" />
        <stop offset="1" stopColor="#5d6577" />
      </linearGradient>
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GOLD_LIT} stopOpacity="0.55" />
        <stop offset="0.5" stopColor={GOLD} stopOpacity="0.18" />
        <stop offset="1" stopColor={GOLD} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-light`} cx="0.5" cy="0.42" r="0.6">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.07" />
        <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.02" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A soft pool of light behind the subject: no edges, just the dark getting a little lighter. */
export function Spotlight({ id, cx = 640, cy = 300, rx = 620, ry = 340 }: { id: string; cx?: number; cy?: number; rx?: number; ry?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-light)`} />;
}

/** Slow motes of dust drifting through the dark, so the stage is never quite still. `t` is seconds. */
const MOTES = (() => {
  let a = 7;
  const r = () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
  return Array.from({ length: 26 }, () => ({ x: r() * 1280, y: r() * 600, s: 0.6 + r() * 1.6, v: 4 + r() * 8, ph: r() * 6.28 }));
})();
export function Dust({ t, opacity = 1 }: { t: number; opacity?: number }) {
  return (
    <g opacity={opacity}>
      {MOTES.map((m, i) => {
        const x = (((m.x + t * m.v) % 1320) + 1320) % 1320 - 20;
        const y = m.y + Math.sin(t * 0.3 + m.ph) * 14;
        return <circle key={i} cx={x} cy={y} r={m.s} fill={PAPER} opacity={0.12 + 0.1 * Math.sin(t * 0.7 + m.ph)} />;
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The tape's chip: a dark rounded tile with thickness (a darker lip under it), a lit top edge and a rim.
// The letter is drawn by the caller, so a whole row can share one text element.
// ---------------------------------------------------------------------------
export function Chip({
  id,
  x0,
  x1,
  cy,
  h,
  fused = false,
  rim,
  rimW,
  dashed = false,
  opacity = 1,
  rx = 12,
}: {
  id: string;
  x0: number;
  x1: number;
  cy: number;
  h: number;
  fused?: boolean;
  rim?: string;
  rimW?: number;
  dashed?: boolean;
  opacity?: number;
  rx?: number;
}) {
  if (opacity <= 0.01 || x1 - x0 < 1) return null;
  const w = x1 - x0;
  const y0 = cy - h / 2;
  const r = Math.min(rx, w / 2);
  if (dashed) {
    return (
      <g opacity={Math.min(1, opacity)}>
        <rect x={x0} y={y0} width={w} height={h} rx={r} fill="rgba(199,145,0,0.06)" stroke={rim ?? GOLD_LIT} strokeWidth={rimW ?? 2.5} strokeDasharray="8 6" />
      </g>
    );
  }
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x0} y={y0 + 5} width={w} height={h} rx={r} fill="#07080b" opacity={0.75} />
      <rect x={x0} y={y0} width={w} height={h} rx={r} fill={`url(#${id}-${fused ? 'chipfused' : 'chip'})`} stroke={rim ?? (fused ? '#a88a4a' : '#5d6475')} strokeWidth={rimW ?? (fused ? 2 : 1.4)} />
      <line x1={x0 + r * 0.8} x2={x1 - r * 0.8} y1={y0 + 2.5} y2={y0 + 2.5} stroke="#ffffff" strokeOpacity={fused ? 0.22 : 0.16} strokeWidth={1.4} />
    </g>
  );
}

/** The gold marker: a thick glowing gold outline around the span [x0, x1] at height cy. */
export function Marker({ x0, x1, cy, h, opacity = 1, pad = 7, color = GOLD_LIT }: { x0: number; x1: number; cy: number; h: number; opacity?: number; pad?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const x = x0 - pad;
  const y = cy - h / 2 - pad;
  const w = x1 - x0 + pad * 2;
  const hh = h + pad * 2;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x - 3} y={y - 3} width={w + 6} height={hh + 6} rx={17} fill="none" stroke={color} strokeOpacity={0.22} strokeWidth={9} />
      <rect x={x} y={y} width={w} height={hh} rx={14} fill="none" stroke={color} strokeWidth={3.5} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Small icons of each chapter's object, for the book's last picture.
// Each is drawn in a 160×110 box centred on (x, y).
// ---------------------------------------------------------------------------
export function IconTape({ id, x, y, lit = 0 }: { id: string; x: number; y: number; lit?: number }) {
  const chips: [number, number, boolean][] = [
    [-74, -40, true],
    [-34, -16, false],
    [-12, 40, true],
    [44, 66, false],
  ];
  return (
    <g>
      {chips.map(([a, b, f], i) => (
        <Chip key={i} id={id} x0={x + a} x1={x + b} cy={y} h={34} fused={f} rx={7} rim={f && lit > 0 ? mixHex('#a88a4a', GOLD_LIT, lit) : undefined} />
      ))}
    </g>
  );
}

export function IconBars({ id, x, y }: { id: string; x: number; y: number }) {
  const hs = [14, 22, 70, 18, 30, 12, 24];
  return (
    <g>
      {hs.map((h, i) => (
        <rect key={i} x={x - 70 + i * 20} y={y + 40 - h} width={14} height={h} rx={3} fill={`url(#${id}-${i === 2 ? 'gold' : 'blue'})`} />
      ))}
      <line x1={x - 76} x2={x + 74} y1={y + 40} y2={y + 40} stroke={GREY} strokeWidth={1.5} />
    </g>
  );
}

export function IconLine({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <line x1={x - 70} y1={y + 42} x2={x + 70} y2={y + 42} stroke={GREY} strokeWidth={1.5} />
      <line x1={x - 70} y1={y - 44} x2={x - 70} y2={y + 42} stroke={GREY} strokeWidth={1.5} />
      <line x1={x - 60} y1={y - 34} x2={x + 66} y2={y + 30} stroke={GOLD_LIT} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

export function IconPlane({ x, y }: { x: number; y: number }) {
  const pts: [number, number][] = [
    [-48, 22],
    [-22, 14],
    [2, -2],
    [26, -14],
    [48, -30],
  ];
  return (
    <g>
      <line x1={x - 70} y1={y + 42} x2={x + 70} y2={y + 42} stroke={GREY} strokeWidth={1.5} />
      <line x1={x - 70} y1={y - 44} x2={x - 70} y2={y + 42} stroke={GREY} strokeWidth={1.5} />
      <line x1={x - 64} y1={y + 32} x2={x + 66} y2={y - 40} stroke={GOLD_LIT} strokeWidth={4} strokeLinecap="round" />
      {pts.map(([a, b], i) => (
        <circle key={i} cx={x + a} cy={y + b} r={6} fill={PAPER} />
      ))}
    </g>
  );
}

export function IconCards({ id, x, y }: { id: string; x: number; y: number }) {
  const hs = [4, 4, 4, 52, 48, 4];
  return (
    <g>
      {hs.map((h, i) => (
        <g key={i}>
          <rect x={x - 72 + i * 24} y={y + 14} width={20} height={28} rx={4} fill={`url(#${id}-chip)`} stroke="#5d6475" strokeWidth={1.2} />
          <rect x={x - 70 + i * 24} y={y + 8 - h} width={16} height={h} rx={3} fill={`url(#${id}-${h > 10 ? 'gold' : 'blue'})`} />
        </g>
      ))}
    </g>
  );
}

// Coherence Theater: the recurring cast.
// Green (#3ecf8e) always means a correction channel that is alive; red (#ef6b6b) always means priced out / trouble;
// amber (#f5a524) is the summary and the polished story it tells. Report cards are slate with a green dot and always
// slide left to right. The marker is a white dot with a thin trail.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const GREEN = '#3ecf8e';
export const GREEN_DEEP = '#0f3a2a';
export const RED = '#ef6b6b';
export const RED_DEEP = '#3d1518';
export const AMBER = '#f5a524';
export const AMBER_LIT = '#ffd27a';
export const EMBER = '#f0703c'; // the summary once it is treated as settled fact
export const SLATE = '#1b2433';
export const SLATE_RIM = '#53647f';
export const STEEL = '#7d8ba3';
export const NAVY = '#0c1424';
export const SOFT = '#dbe3ee';
export const DIM = '#9aabc4';
export const WHITE = '#f8fafc';
export const INK = colors.TEXT;
export const ui = colors.font.ui;
export const serif = colors.font.math;
export const mono = colors.font.mono;

// ── small arithmetic ───────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** Rough width of a run of text. */
export function textWidth(text: string, size: number, weight = 600): number {
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,:;!|·’\''.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.86;
    else if (ch >= 'A' && ch <= 'Z') w += 0.66;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.54;
  }
  return w * size * (weight >= 700 ? 1.04 : 1);
}

// ── words ──────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  text,
  size = 26,
  color = SOFT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
  italic = false,
  strike = 0,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  italic?: boolean;
  /** 0..1, a line drawn through the words from left to right */
  strike?: number;
}) {
  if (opacity <= 0.001) return null;
  const w = textWidth(text, size, weight);
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return (
    <g opacity={opacity}>
      <text
        x={x}
        y={y}
        fill={color}
        fontSize={size}
        fontWeight={weight}
        fontFamily={family}
        fontStyle={italic ? 'italic' : undefined}
        textAnchor={anchor}
        style={{ paintOrder: 'stroke', stroke: 'rgba(5,8,16,0.85)', strokeWidth: size * 0.16, strokeLinejoin: 'round' }}
      >
        {text}
      </text>
      {strike > 0 && (
        <line
          x1={x0 - 6}
          x2={x0 - 6 + (w + 12) * clamp01(strike)}
          y1={y - size * 0.33}
          y2={y - size * 0.33}
          stroke={RED}
          strokeWidth={Math.max(3, size * 0.12)}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/** A small tag in a corner that says a picture is a sketch, or where it comes from. */
export function CornerTag({ text, opacity = 1, x = 1236, y = 70 }: { text: string; opacity?: number; x?: number; y?: number }) {
  if (opacity <= 0.001) return null;
  const w = textWidth(text, 20, 500) + 26;
  return (
    <g opacity={opacity}>
      <rect x={x - w} y={y - 24} width={w} height={34} rx={17} fill="rgba(10,15,28,0.75)" stroke="#3b4a63" />
      <text x={x - w / 2} y={y - 1} textAnchor="middle" fontSize={20} fontWeight={500} fontFamily={ui} fill={DIM}>
        {text}
      </text>
    </g>
  );
}

/** A rubber stamp that lands with a little overshoot. `u` 0..1 is its landing. */
export function Stamp({
  x,
  y,
  text,
  color = RED,
  u,
  size = 30,
  rotate = -8,
  opacity = 1,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  u: number;
  size?: number;
  rotate?: number;
  opacity?: number;
}) {
  if (u <= 0.001 || opacity <= 0.001) return null;
  const k = u < 1 ? lerp(1.8, 1, smooth(u)) : 1;
  const w = textWidth(text.toUpperCase(), size, 800) + size * 1.1;
  const h = size * 1.6;
  return (
    <g transform={`translate(${x},${y}) rotate(${rotate}) scale(${k})`} opacity={clamp01(u * 2) * opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="rgba(10,12,20,0.72)" stroke={color} strokeWidth={4} />
      <rect x={-w / 2 + 6} y={-h / 2 + 6} width={w - 12} height={h - 12} rx={5} fill="none" stroke={color} strokeWidth={1.5} opacity={0.6} />
      <text y={size * 0.36} textAnchor="middle" fontSize={size} fontWeight={800} fontFamily={ui} fill={color} letterSpacing={1}>
        {text.toUpperCase()}
      </text>
    </g>
  );
}

// ── the stage itself ───────────────────────────────────────────────────────
/** A dim theatre: a warm wash from above and a soft dark vignette. Translucent, so the reader's theme shows through. */
export function Backdrop({ id, warm = 1 }: { id: string; warm?: number }) {
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-wash`} cx="50%" cy="-10%" r="85%">
          <stop offset="0%" stopColor="#ffd9a0" stopOpacity={0.09 * warm} />
          <stop offset="55%" stopColor="#ffd9a0" stopOpacity={0.025 * warm} />
          <stop offset="100%" stopColor="#ffd9a0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-vig`} cx="50%" cy="45%" r="75%">
          <stop offset="60%" stopColor="#000" stopOpacity={0} />
          <stop offset="100%" stopColor="#000" stopOpacity={0.45} />
        </radialGradient>
      </defs>
      <rect width={1280} height={720} fill={`url(#${id}-wash)`} />
      <rect width={1280} height={720} fill={`url(#${id}-vig)`} />
    </g>
  );
}

// ── the report ─────────────────────────────────────────────────────────────
/** A slate report card: two grey text lines and a green dot. `wobble` 0..1 makes its lines untidy. */
export function ReportCard({
  x,
  y,
  w = 96,
  h = 62,
  opacity = 1,
  wobble = 0,
  check = 0,
  seed = 0,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  opacity?: number;
  wobble?: number;
  check?: number;
  seed?: number;
}) {
  if (opacity <= 0.001) return null;
  const line = (yy: number, len: number, k: number) => {
    if (wobble <= 0.01) return `M${-w / 2 + 14},${yy} h${len}`;
    const a = wobble * 4;
    const ph = seed * 1.7 + k;
    let d = `M${-w / 2 + 14},${yy + Math.sin(ph) * a}`;
    for (let i = 1; i <= 6; i++) d += ` L${-w / 2 + 14 + (len * i) / 6},${yy + Math.sin(ph + i * 1.9) * a}`;
    return d;
  };
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <rect x={-w / 2 + 3} y={-h / 2 + 5} width={w} height={h} rx={9} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={9} fill={SLATE} stroke={SLATE_RIM} strokeWidth={1.5} />
      <path d={`M${-w / 2 + 9},${-h / 2 + 1.5} h${w - 18}`} stroke="#8fa3c2" strokeWidth={1.2} opacity={0.5} />
      <path d={line(-h / 2 + 24, w * 0.56, 0)} stroke="#8e9ab0" strokeWidth={5} strokeLinecap="round" fill="none" />
      <path d={line(-h / 2 + 40, w * 0.42, 2)} stroke="#5f6c84" strokeWidth={5} strokeLinecap="round" fill="none" />
      <circle cx={w / 2 - 15} cy={-h / 2 + 15} r={6} fill={GREEN} />
      {check > 0.01 && (
        <g transform={`translate(${w / 2 - 20},${h / 2 - 16}) scale(${lerp(0.4, 1, smooth(check))})`} opacity={clamp01(check * 2)}>
          <circle r={13} fill={GREEN_DEEP} stroke={GREEN} strokeWidth={2} />
          <path d="M-6,0 L-1.5,5 L6.5,-5" stroke={GREEN} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

// ── a correction channel ───────────────────────────────────────────────────
/**
 * A long pipe from x1 to x2 at height y. `alive` 1 is a thick green pipe with pulses moving along it (`flow` is
 * distance travelled); 0 is a thin red dashed line with no pulses and a red cross at its end.
 */
export function Channel({
  x1,
  x2,
  y,
  alive,
  flow,
  opacity = 1,
  lit = 1,
  cross = true,
}: {
  x1: number;
  x2: number;
  y: number;
  alive: number;
  flow: number;
  opacity?: number;
  lit?: number;
  cross?: boolean;
}) {
  if (opacity <= 0.001 || x2 <= x1 + 1) return null;
  const a = clamp01(alive);
  const col = mix(RED, GREEN, a);
  const thick = lerp(3, 14, a);
  const len = x2 - x1;
  const pulses: ReactNode[] = [];
  if (a > 0.05 && lit > 0.05) {
    const gap = 120;
    const off = ((flow % gap) + gap) % gap;
    for (let px = x1 + off; px < x2; px += gap) {
      const edge = Math.min(px - x1, x2 - px) / 30;
      pulses.push(
        <g key={px} opacity={a * lit * clamp01(edge)}>
          <ellipse cx={px} cy={y} rx={26} ry={9} fill="#b8ffe0" opacity={0.25} />
          <ellipse cx={px} cy={y} rx={11} ry={4.5} fill="#eafff5" />
        </g>,
      );
    }
  }
  return (
    <g opacity={opacity}>
      {a > 0.02 && <line x1={x1} x2={x2} y1={y} y2={y} stroke={GREEN} strokeWidth={thick + 16} strokeLinecap="round" opacity={0.1 * a * lit} />}
      <line
        x1={x1}
        x2={x2}
        y1={y}
        y2={y}
        stroke={a > 0.02 ? mix('#16251f', col, lerp(0.35, 1, lit)) : col}
        strokeWidth={thick}
        strokeLinecap="round"
        strokeDasharray={a < 0.98 ? `${lerp(14, len, a * a)} ${lerp(12, 0, a)}` : undefined}
      />
      {a > 0.02 && <line x1={x1 + 6} x2={x2 - 6} y1={y - thick * 0.25} y2={y - thick * 0.25} stroke="#d6ffec" strokeWidth={1.5} opacity={0.4 * a * lit} strokeLinecap="round" />}
      {pulses}
      {cross && a < 0.6 && (
        <g transform={`translate(${x2 + 18},${y})`} opacity={clamp01((0.6 - a) * 3)} stroke={RED} strokeWidth={4} strokeLinecap="round">
          <line x1={-9} y1={-9} x2={9} y2={9} />
          <line x1={-9} y1={9} x2={9} y2={-9} />
        </g>
      )}
    </g>
  );
}

// ── the summary ────────────────────────────────────────────────────────────
/** The amber summary card. `settled` 0..1 turns it red-orange, as when it is treated as fact. */
export function SummaryCard({
  x,
  y,
  w = 220,
  h = 140,
  opacity = 1,
  settled = 0,
  label = 'the summary',
  labelSize = 24,
  glow = 1,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  opacity?: number;
  settled?: number;
  label?: string;
  labelSize?: number;
  glow?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.001) return null;
  const col = mix(AMBER, EMBER, settled);
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <rect x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} rx={26} fill={col} opacity={0.08 * glow} />
      <rect x={-w / 2 + 4} y={-h / 2 + 8} width={w} height={h} rx={16} fill="#000" opacity={0.4} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill={mix('#2a1d08', '#2c140a', settled)} stroke={col} strokeWidth={3} />
      <path d={`M${-w / 2 + 14},${-h / 2 + 2} h${w - 28}`} stroke={AMBER_LIT} strokeWidth={1.5} opacity={0.6} />
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={-w / 2 + 20}
          y={-h / 2 + 50 + i * 20}
          width={(w - 40) * [0.86, 0.72, 0.5][i]}
          height={7}
          rx={3.5}
          fill={col}
          opacity={0.45}
        />
      ))}
      {label && (
        <text x={-w / 2 + 20} y={-h / 2 + 34} fontSize={labelSize} fontWeight={700} fontFamily={ui} fill={mix(AMBER_LIT, '#ffb08a', settled)}>
          {label}
        </text>
      )}
      {children}
    </g>
  );
}

// ── the marker ─────────────────────────────────────────────────────────────
export function Marker({ x, y, trail = [], opacity = 1, r = 11 }: { x: number; y: number; trail?: [number, number][]; opacity?: number; r?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      {trail.length > 1 && (
        <polyline points={trail.map((p) => p.join(',')).join(' ')} fill="none" stroke={WHITE} strokeWidth={3} opacity={0.35} strokeLinecap="round" strokeLinejoin="round" />
      )}
      <circle cx={x} cy={y} r={r * 2.4} fill={WHITE} opacity={0.1} />
      <circle cx={x} cy={y} r={r * 1.5} fill={WHITE} opacity={0.18} />
      <circle cx={x} cy={y} r={r} fill={WHITE} />
    </g>
  );
}

// ── people ─────────────────────────────────────────────────────────────────
/** A simple standing figure, feet at y. */
export function Person({ x, y, s = 1, color = '#a9b6cb', opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity} fill={color}>
      <circle cx={0} cy={-78} r={14} />
      <path d="M-22,0 L-22,-38 Q-22,-58 0,-58 Q22,-58 22,-38 L22,0 Z" />
    </g>
  );
}

/** A theatre seat silhouette with a head, seen from behind; bottom at y. */
export function Seat({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <circle cx={0} cy={-52} r={13} fill="#05070d" />
      <path d="M-20,0 L-20,-28 Q-20,-40 0,-40 Q20,-40 20,-28 L20,0 Z" fill="#05070d" />
      <rect x={-28} y={-30} width={56} height={30} rx={8} fill="#2a1418" stroke="#4a2228" />
    </g>
  );
}

/** an arrowhead path pointing along +x, centred on its tip */
export const ARROW_HEAD = 'M0,0 L-14,-8 L-10,0 L-14,8 Z';

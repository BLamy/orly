// Electric Stream Protocol: the recurring cast. The stream (a dark tape with blue rails and big numbered
// cells), the amber offset flag, the green reader cursor, the coral writer pen, the violet digest chip,
// and a few props (database, dispatch door, small icons). Every chapter draws them from here so each
// thing keeps one shape, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette (plan look.cast)
// ---------------------------------------------------------------------------
export const BLUE = '#5b86e5';
export const BLUE_LIT = '#9db8ff';
export const BLUE_DEEP = '#22397a';
export const AMBER = '#f0a93b';
export const AMBER_LIT = '#ffd27a';
export const GREEN = '#3fae6a';
export const GREEN_LIT = '#7fe0a2';
export const CORAL = '#ee6c5a';
export const VIOLET = '#8a6fd6';
export const VIOLET_LIT = '#c3b1ff';
export const TEAL = '#2dd4bf';
export const TROUBLE = '#ff4f7b';
export const RIGHT = '#4ade80';
export const GREY = '#6b7385';
export const STEEL = '#aab6c8';
export const INK = colors.TEXT;
export const SOFT = '#c3cede';
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const DARK = '#0b1020';

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const smooth = (u: number): number => u * u * (3 - 2 * u);
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const off = (n: number): string => String(n).padStart(4, '0');
export const wave = (t: number, period = 2.4): number => 0.5 - 0.5 * Math.cos((t / period) * Math.PI * 2);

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

/** A small rounded "example" tag: what's made up says so, in plain words. */
export function Tag({
  x,
  y,
  text,
  opacity = 1,
  color = SOFT,
  anchor = 'middle',
  size = 21,
}: {
  x: number;
  y: number;
  text: string;
  opacity?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  size?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.56 + 26;
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={opacity}>
      <rect x={left} y={y - size * 0.95} width={w} height={size * 1.5} rx={size * 0.75} fill={DARK} fillOpacity={0.7} stroke={color} strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={left + w / 2} y={y + size * 0.05} fontSize={size} fill={color} textAnchor="middle" fontFamily={UI} fontWeight={500} fontStyle="italic">
        {text}
      </text>
    </g>
  );
}

/** A red cross drawn stroke by stroke. */
export function Cross({ x, y, r, p, opacity = 1 }: { x: number; y: number; r: number; p: number; opacity?: number }) {
  if (p <= 0 || opacity <= 0.01) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  return (
    <g opacity={opacity} stroke={TROUBLE} strokeWidth={Math.max(5, r * 0.2)} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** A red strike through a label. */
export function Strike({ x0, x1, y, p, opacity = 1 }: { x0: number; x1: number; y: number; p: number; opacity?: number }) {
  if (p <= 0 || opacity <= 0.01) return null;
  return <line x1={x0} y1={y + 3} x2={lerp(x0, x1, p)} y2={y - 3} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" opacity={opacity} />;
}

/** A green tick. */
export function Tick({ x, y, r, p, opacity = 1, color = RIGHT }: { x: number; y: number; r: number; p: number; opacity?: number; color?: string }) {
  if (p <= 0 || opacity <= 0.01) return null;
  const d = `M${x - r * 0.7} ${y}L${x - r * 0.2} ${y + r * 0.5}L${x + r * 0.75} ${y - r * 0.6}`;
  return (
    <path d={d} fill="none" stroke={color} strokeWidth={Math.max(4, r * 0.3)} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${p} 1`} opacity={opacity} />
  );
}

/** A soft glow made of a radial gradient (cheap, no filter). */
export function Glow({ id, x, y, r, color, opacity = 1 }: { id: string; x: number; y: number; r: number; color: 'blue' | 'green' | 'amber' | 'violet' | 'coral' | 'teal' | 'red'; opacity?: number }) {
  if (opacity <= 0.01 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-glow-${color})`} opacity={opacity} />;
}

/** A horizontal curly brace, opening downwards (`down`) or upwards. */
export function Brace({ x0, x1, y, down = true, color = SOFT, opacity = 1, p = 1 }: { x0: number; x1: number; y: number; down?: boolean; color?: string; opacity?: number; p?: number }) {
  if (opacity <= 0.01 || p <= 0) return null;
  const s = down ? 1 : -1;
  const h = 16 * s;
  const m = (x0 + x1) / 2;
  const d = `M${x0} ${y}q0 ${h} ${h * s} ${h}L${m - 14} ${y + h}q14 0 14 ${h}q0 ${-h} 14 ${-h}L${x1 - h * s} ${y + h}q${h * s} 0 ${h * s} ${-h}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" opacity={opacity} pathLength={1} strokeDasharray={`${p} 1`} />;
}

// ---------------------------------------------------------------------------
// Shared gradients. Put <Defs id="electric-stream-protocol-N" /> once per chapter.
// ---------------------------------------------------------------------------
const GLOWS: Record<string, string> = {
  blue: BLUE,
  green: GREEN,
  amber: AMBER,
  violet: VIOLET,
  coral: CORAL,
  teal: TEAL,
  red: TROUBLE,
};

export function Defs({ id }: { id: string }) {
  return (
    <defs>
      {Object.entries(GLOWS).map(([k, c]) => (
        <radialGradient key={k} id={`${id}-glow-${k}`}>
          <stop offset="0" stopColor={c} stopOpacity="0.55" />
          <stop offset="0.45" stopColor={c} stopOpacity="0.18" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      ))}
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.42" />
        <stop offset="0.28" stopColor="#fff" stopOpacity="0.06" />
        <stop offset="0.7" stopColor="#000" stopOpacity="0.05" />
        <stop offset="1" stopColor="#000" stopOpacity="0.32" />
      </linearGradient>
      <linearGradient id={`${id}-band`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1a2850" />
        <stop offset="0.5" stopColor="#0c1430" />
        <stop offset="1" stopColor="#060b1c" />
      </linearGradient>
      <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={BLUE_LIT} stopOpacity="0" />
        <stop offset="0.5" stopColor={BLUE_LIT} stopOpacity="0.28" />
        <stop offset="1" stopColor={BLUE_LIT} stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5d6b82" />
        <stop offset="0.35" stopColor="#c9d3e2" />
        <stop offset="0.7" stopColor="#8794aa" />
        <stop offset="1" stopColor="#4a566b" />
      </linearGradient>
      <linearGradient id={`${id}-flag`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={AMBER_LIT} />
        <stop offset="1" stopColor="#c57d12" />
      </linearGradient>
      <radialGradient id={`${id}-reader`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#c9ffd9" />
        <stop offset="0.4" stopColor={GREEN_LIT} />
        <stop offset="1" stopColor="#1d6b3c" />
      </radialGradient>
      <radialGradient id={`${id}-vignette`} cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor={BLUE} stopOpacity="0.13" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A faint blue light behind the hero, so the stage has depth. */
export function Backdrop({ id, cx = 640, cy = 330, rx = 720, ry = 380 }: { id: string; cx?: number; cy?: number; rx?: number; ry?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-vignette)`} />;
}

// ---------------------------------------------------------------------------
// The stream: a dark tape with blue rails and moving sprocket marks.
// ---------------------------------------------------------------------------
export function TapeBand({
  id,
  x0,
  x1,
  y,
  h = 132,
  lit = 1,
  phase = 0,
  opacity = 1,
  rail = BLUE,
  shine = 0,
}: {
  id: string;
  x0: number;
  x1: number;
  y: number;
  h?: number;
  lit?: number;
  /** any number; slides the sprocket marks and the highlight along */
  phase?: number;
  opacity?: number;
  rail?: string;
  /** 0..1 strength of a moving highlight */
  shine?: number;
}) {
  if (opacity <= 0.01 || x1 <= x0) return null;
  const top = y - h / 2;
  const marks: ReactNode[] = [];
  const step = 30;
  const shift = ((phase * 40) % step + step) % step;
  for (let x = x0 + 14 + shift; x < x1 - 10; x += step) {
    marks.push(<rect key={`t${x}`} x={x - 5} y={top + 6} width={10} height={6} rx={2} fill={rail} opacity={0.22 + 0.4 * lit} />);
    marks.push(<rect key={`b${x}`} x={x - 5} y={top + h - 12} width={10} height={6} rx={2} fill={rail} opacity={0.22 + 0.4 * lit} />);
  }
  const span = x1 - x0;
  const sx = x0 + ((((phase * 0.09) % 1) + 1) % 1) * (span + 400) - 300;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={top + 8} width={span} height={h} rx={18} fill="#000" opacity={0.35} />
      <rect x={x0} y={top} width={span} height={h} rx={18} fill={`url(#${id}-band)`} />
      {marks}
      <line x1={x0 + 10} x2={x1 - 10} y1={top + 18} y2={top + 18} stroke={rail} strokeWidth={2.5} opacity={0.3 + 0.6 * lit} />
      <line x1={x0 + 10} x2={x1 - 10} y1={top + h - 18} y2={top + h - 18} stroke={rail} strokeWidth={2.5} opacity={0.3 + 0.6 * lit} />
      <rect x={x0} y={top} width={span} height={h} rx={18} fill="none" stroke={rail} strokeOpacity={0.25 + 0.5 * lit} strokeWidth={2} />
      {shine > 0.01 && (
        <rect x={Math.max(x0, sx)} y={top + 2} width={Math.max(0, Math.min(300, x1 - Math.max(x0, sx)))} height={h - 4} rx={16} fill={`url(#${id}-shine)`} opacity={shine} />
      )}
    </g>
  );
}

/** An empty place on the tape. */
export function Slot({ x, y, size = 92, opacity = 1, color = BLUE }: { x: number; y: number; size?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx={size * 0.16} fill="none" stroke={color} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="8 7" opacity={opacity} />;
}

/** One numbered cell of the stream. */
export function Cell({
  id,
  x,
  y,
  size = 92,
  label,
  color = BLUE,
  rim = BLUE_LIT,
  textColor = '#ffffff',
  opacity = 1,
  scale = 1,
  textSize,
  sub,
  dashed = false,
}: {
  id: string;
  x: number;
  y: number;
  size?: number;
  label?: string;
  color?: string;
  rim?: string;
  textColor?: string;
  opacity?: number;
  scale?: number;
  textSize?: number;
  sub?: string;
  dashed?: boolean;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const s = size;
  const r = s * 0.16;
  const fs = textSize ?? Math.min(s * 0.3, 34);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <rect x={-s / 2} y={-s / 2 + 5} width={s} height={s} rx={r} fill="#000" opacity={0.35} />
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={r} fill={color} />
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={r} fill={`url(#${id}-shade)`} />
      <rect x={-s / 2 + 1} y={-s / 2 + 1} width={s - 2} height={s - 2} rx={r} fill="none" stroke={rim} strokeWidth={2} strokeOpacity={0.85} strokeDasharray={dashed ? '6 5' : undefined} />
      {label && (
        <text x={0} y={sub ? -2 : fs * 0.36} fontSize={fs} fill={textColor} textAnchor="middle" fontFamily={MONO} fontWeight={700}>
          {label}
        </text>
      )}
      {sub && (
        <text x={0} y={fs * 0.9 + 4} fontSize={Math.max(20, fs * 0.62)} fill={textColor} fillOpacity={0.85} textAnchor="middle" fontFamily={MONO} fontWeight={600}>
          {sub}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The offset flag: an amber bookmark on a pole, its number on the cloth.
// ---------------------------------------------------------------------------
export function Flag({
  id,
  x,
  y,
  h = 110,
  label,
  opacity = 1,
  flutter = 0,
  color,
  w,
  textColor = '#2a1700',
  lean = 0,
}: {
  id: string;
  /** foot of the pole */
  x: number;
  y: number;
  h?: number;
  label?: string;
  opacity?: number;
  /** any number; ripples the cloth */
  flutter?: number;
  color?: string;
  w?: number;
  textColor?: string;
  /** degrees */
  lean?: number;
}) {
  if (opacity <= 0.01) return null;
  const cw = w ?? Math.max(70, (label?.length ?? 2) * 16 + 34);
  const ch = 44;
  const ripple = Math.sin(flutter * 2.2) * 4;
  const top = -h;
  const cloth = `M0 ${top}L${cw} ${top + ripple * 0.5}L${cw - 14} ${top + ch / 2}L${cw} ${top + ch - ripple * 0.5}L0 ${top + ch}Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${lean})`} opacity={opacity}>
      <line x1={0} y1={0} x2={0} y2={top - 6} stroke="#e8ecf4" strokeWidth={4} strokeLinecap="round" />
      <circle cx={0} cy={top - 8} r={5} fill="#e8ecf4" />
      <path d={cloth} fill={color ?? `url(#${id}-flag)`} stroke={AMBER_LIT} strokeWidth={1.5} strokeOpacity={0.6} />
      {label && (
        <text x={(cw - 14) / 2 + 2} y={top + ch / 2 + 8.5} fontSize={24} fill={textColor} textAnchor="middle" fontFamily={MONO} fontWeight={800}>
          {label}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The reader: a green cursor with a ring that breathes.
// ---------------------------------------------------------------------------
export function Reader({ id, x, y, r = 20, opacity = 1, breath = 0, label, ghost = false }: { id: string; x: number; y: number; r?: number; opacity?: number; breath?: number; label?: string; ghost?: boolean }) {
  if (opacity <= 0.01) return null;
  if (ghost) {
    return <circle cx={x} cy={y} r={r} fill="none" stroke={GREEN_LIT} strokeWidth={2.5} strokeDasharray="5 5" opacity={opacity * 0.8} />;
  }
  const ring = r * (1.45 + 0.25 * breath);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={ring} fill="none" stroke={GREEN_LIT} strokeWidth={3} opacity={0.75 - 0.4 * breath} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-reader)`} />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#d8ffe4" strokeWidth={1.5} opacity={0.7} />
      {label && (
        <text x={x} y={y + r * 0.36} fontSize={r * 1.0} fill="#062612" textAnchor="middle" fontFamily={UI} fontWeight={800}>
          {label}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The writer: a coral pen, nib at (x, y), leaning right.
// ---------------------------------------------------------------------------
export function Pen({ x, y, opacity = 1, angle = 32, scale = 1 }: { x: number; y: number; opacity?: number; angle?: number; scale?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} opacity={opacity}>
      <path d="M0 0L-11 -30L11 -30Z" fill="#f7d4cc" />
      <path d="M0 0L-4 -12L4 -12Z" fill="#3a1410" />
      <rect x={-13} y={-120} width={26} height={92} rx={8} fill={CORAL} />
      <rect x={-13} y={-120} width={10} height={92} rx={5} fill="#fff" opacity={0.22} />
      <rect x={-13} y={-48} width={26} height={8} fill="#b9493b" />
      <rect x={-9} y={-128} width={18} height={12} rx={4} fill="#b9493b" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The digest chip: violet pill with a short hex string, always "example digest".
// ---------------------------------------------------------------------------
export function DigestChip({ x, y, text = '7a19', opacity = 1, caption = 'example digest', scale = 1 }: { x: number; y: number; text?: string; opacity?: number; caption?: string | null; scale?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-64} y={-28} width={128} height={56} rx={28} fill={VIOLET} />
      <rect x={-64} y={-28} width={128} height={28} rx={14} fill="#fff" opacity={0.14} />
      <rect x={-64} y={-28} width={128} height={56} rx={28} fill="none" stroke={VIOLET_LIT} strokeWidth={2} />
      <text x={0} y={11} fontSize={32} fill="#fff" textAnchor="middle" fontFamily={MONO} fontWeight={800}>
        {text}
      </text>
      {caption && (
        <text x={0} y={56} fontSize={20} fill={VIOLET_LIT} textAnchor="middle" fontFamily={UI} fontStyle="italic" style={{ paintOrder: 'stroke', stroke: colors.BG, strokeWidth: 4 }}>
          {caption}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
/** A database cylinder. */
export function Db({ id, x, y, w = 96, h = 112, opacity = 1, lit = 0 }: { id: string; x: number; y: number; w?: number; h?: number; opacity?: number; lit?: number }) {
  if (opacity <= 0.01) return null;
  const ry = w * 0.2;
  const top = y - h / 2;
  return (
    <g opacity={opacity}>
      <Glow id={id} x={x} y={y} r={w * 1.3} color="blue" opacity={lit} />
      <path d={`M${x - w / 2} ${top}v${h}a${w / 2} ${ry} 0 0 0 ${w} 0v${-h}`} fill={`url(#${id}-steel)`} />
      {[0.33, 0.66].map((f) => (
        <path key={f} d={`M${x - w / 2} ${top + h * f}a${w / 2} ${ry} 0 0 0 ${w} 0`} fill="none" stroke="#2b3446" strokeWidth={2} opacity={0.6} />
      ))}
      <ellipse cx={x} cy={top} rx={w / 2} ry={ry} fill="#dfe6f1" stroke="#8794aa" strokeWidth={2} />
      <ellipse cx={x} cy={top} rx={w / 2} ry={ry} fill={BLUE_LIT} opacity={lit * 0.6} />
    </g>
  );
}

/** The dispatch door: a thick steel frame with a scanning light. */
export function Door({ id, x, y, w = 150, h = 250, opacity = 1, scan = 0, light = 0, lightColor = 'blue' }: { id: string; x: number; y: number; w?: number; h?: number; opacity?: number; scan?: number; light?: number; lightColor?: 'blue' | 'green' | 'red' }) {
  if (opacity <= 0.01) return null;
  const t = 22;
  const top = y - h / 2;
  const glowCol = lightColor === 'green' ? RIGHT : lightColor === 'red' ? TROUBLE : BLUE_LIT;
  const sy = top + t + (h - t) * (0.5 - 0.5 * Math.cos(scan * Math.PI * 2));
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={top} width={w} height={h} rx={10} fill={glowCol} opacity={0.06 + 0.14 * light} />
      <line x1={x - w / 2 + t} x2={x + w / 2 - t} y1={sy} y2={sy} stroke={glowCol} strokeWidth={3} opacity={0.25 + 0.5 * light} />
      <rect x={x - w / 2 - t} y={top - t} width={t} height={h + t} rx={5} fill={`url(#${id}-steel)`} />
      <rect x={x + w / 2} y={top - t} width={t} height={h + t} rx={5} fill={`url(#${id}-steel)`} />
      <rect x={x - w / 2 - t - 8} y={top - t - 14} width={w + 2 * t + 16} height={t + 4} rx={6} fill={`url(#${id}-steel)`} />
      <circle cx={x} cy={top - t / 2 - 2} r={6} fill={glowCol} opacity={0.4 + 0.6 * light} />
    </g>
  );
}

/** A chat-bubble icon. */
export function MessageIcon({ x, y, s = 1, color = SOFT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M-34 -26h68a10 10 0 0 1 10 10v30a10 10 0 0 1 -10 10h-40l-16 14v-14h-12a10 10 0 0 1 -10 -10v-30a10 10 0 0 1 10 -10z" fill={DARK} stroke={color} strokeWidth={3.5} strokeLinejoin="round" />
      <line x1={-24} x2={24} y1={-8} y2={-8} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <line x1={-24} x2={8} y1={6} y2={6} stroke={color} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

/** A document icon. */
export function FileIcon({ x, y, s = 1, color = SOFT, opacity = 1, fill = DARK }: { x: number; y: number; s?: number; color?: string; opacity?: number; fill?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M-26 -34h34l18 18v50h-52z" fill={fill} stroke={color} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M8 -34v18h18" fill="none" stroke={color} strokeWidth={3.5} strokeLinejoin="round" />
      {[-4, 8, 20].map((yy) => (
        <line key={yy} x1={-16} x2={16} y1={yy} y2={yy} stroke={color} strokeWidth={3.5} strokeLinecap="round" opacity={0.8} />
      ))}
    </g>
  );
}

/** A save (floppy) icon. */
export function SaveIcon({ x, y, s = 1, color = SOFT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M-30 -30h48l12 12v48h-60z" fill={DARK} stroke={color} strokeWidth={3.5} strokeLinejoin="round" />
      <rect x={-18} y={-30} width={30} height={18} fill="none" stroke={color} strokeWidth={3.5} />
      <rect x={-18} y={6} width={36} height={24} rx={3} fill={color} opacity={0.85} />
    </g>
  );
}

/** A screen (a client / a peer). */
export function ScreenIcon({ x, y, s = 1, color = SOFT, opacity = 1, lit = 0 }: { x: number; y: number; s?: number; color?: string; opacity?: number; lit?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <rect x={-42} y={-30} width={84} height={56} rx={7} fill={DARK} stroke={color} strokeWidth={3.5} />
      <rect x={-34} y={-22} width={68} height={40} rx={3} fill={color} opacity={0.12 + 0.4 * lit} />
      <path d="M-14 38h28M0 26v12" stroke={color} strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
}

/** A server box. */
export function ServerIcon({ x, y, s = 1, color = STEEL, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      {[-34, -6, 22].map((yy) => (
        <g key={yy}>
          <rect x={-46} y={yy} width={92} height={24} rx={5} fill={DARK} stroke={color} strokeWidth={3} />
          <circle cx={-32} cy={yy + 12} r={4} fill={RIGHT} opacity={0.8} />
          <line x1={-14} x2={30} y1={yy + 12} y2={yy + 12} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.6} />
        </g>
      ))}
    </g>
  );
}

/** A cloud (code host). */
export function CloudIcon({ x, y, s = 1, color = SOFT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M-30 22a20 20 0 0 1 -2 -40a26 26 0 0 1 48 -6a18 18 0 0 1 16 46z" fill={DARK} stroke={color} strokeWidth={3.5} strokeLinejoin="round" />
    </g>
  );
}

/** A gear (a worker). */
export function GearIcon({ x, y, s = 1, color = SOFT, opacity = 1, turn = 0 }: { x: number; y: number; s?: number; color?: string; opacity?: number; turn?: number }) {
  if (opacity <= 0.01) return null;
  const teeth: ReactNode[] = [];
  for (let i = 0; i < 8; i++) {
    teeth.push(<rect key={i} x={-6} y={-30} width={12} height={14} rx={2} fill={color} transform={`rotate(${i * 45})`} />);
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${turn})`} opacity={opacity}>
      {teeth}
      <circle r={20} fill={DARK} stroke={color} strokeWidth={5} />
      <circle r={7} fill={color} />
    </g>
  );
}

/** A browser window. */
export function BrowserIcon({ x, y, s = 1, color = SOFT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <rect x={-40} y={-30} width={80} height={60} rx={7} fill={DARK} stroke={color} strokeWidth={3.5} />
      <line x1={-40} x2={40} y1={-14} y2={-14} stroke={color} strokeWidth={3} />
      {[-30, -21, -12].map((cx) => (
        <circle key={cx} cx={cx} cy={-22} r={3} fill={color} />
      ))}
    </g>
  );
}

/** A folder (the working tree). */
export function FolderShape({ x, y, w, h, opacity = 1, lit = 0 }: { x: number; y: number; w: number; h: number; opacity?: number; lit?: number }) {
  if (opacity <= 0.01) return null;
  const l = x - w / 2;
  const t = y - h / 2;
  return (
    <g opacity={opacity}>
      <path d={`M${l} ${t + 18}a14 14 0 0 1 14 -14h${w * 0.3}l22 22h${w * 0.7 - 50}a14 14 0 0 1 14 14v${h - 40}a14 14 0 0 1 -14 14h${-w + 28}a14 14 0 0 1 -14 -14z`} fill="#3b4f7a" />
      <path d={`M${l} ${t + 46}a14 14 0 0 1 14 -14h${w - 28}a14 14 0 0 1 14 14v${h - 60}a14 14 0 0 1 -14 14h${-w + 28}a14 14 0 0 1 -14 -14z`} fill="#5872a8" />
      <path d={`M${l} ${t + 46}a14 14 0 0 1 14 -14h${w - 28}a14 14 0 0 1 14 14v30h${-w}z`} fill="#fff" opacity={0.1} />
      <path d={`M${l} ${t + 46}a14 14 0 0 1 14 -14h${w - 28}a14 14 0 0 1 14 14v${h - 60}a14 14 0 0 1 -14 14h${-w + 28}a14 14 0 0 1 -14 -14z`} fill="none" stroke={lit > 0 ? GREEN_LIT : '#8ea6d8'} strokeWidth={2.5 + lit * 1.5} opacity={0.7 + 0.3 * lit} />
    </g>
  );
}

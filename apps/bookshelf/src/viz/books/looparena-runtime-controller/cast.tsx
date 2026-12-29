// The Runtime Controller: the recurring cast (Worker column, Reporter copy, Controller seat, Evidence Packet,
// Loop Contract, Evaluator gate, Workspace folder, Type I/II/III colours) and small drawing helpers.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';

export const C = {
  worker: '#6b86b8',
  workerHi: '#b4c6ea',
  workerLo: '#2a3a5c',
  reporter: '#2ec4b6',
  gold: '#c79100',
  goldHi: '#f5cf5a',
  goldText: '#f0c246',
  cream: '#f4ead2',
  creamLo: '#d9c9a3',
  ink: '#3a2f1c',
  violet: '#9b7cf0',
  violetHi: '#cbb8ff',
  green: '#3ecf8e',
  grey: '#8a94a6',
  t1: '#ef6f6c',
  t2: '#4cc9f0',
  t3: '#8bd450',
  bad: '#ff5470',
  warn: '#fbbf24',
  text: colors.TEXT,
  muted: colors.MUTED,
} as const;

export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: string, b: string, t: number) => interpolateRgb(a, b)(clamp(t));
/** progress of v through [a, b], clamped */
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
/** smooth 0..1 */
export const smooth = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
/** item i of n, given one progress channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) => clamp(p * (n + spread) - i, 0, 1);

export interface Pt {
  x: number;
  y: number;
}

/** Gradient ids, unique to one chapter. */
export function gradIds(id: string) {
  return {
    block: `${id}-block`,
    blockHi: `${id}-block-hi`,
    gold: `${id}-gold`,
    goldGlow: `${id}-gold-glow`,
    seat: `${id}-seat`,
    cream: `${id}-cream`,
    violet: `${id}-violet`,
    folder: `${id}-folder`,
    vignette: `${id}-vignette`,
  };
}

export function CastDefs({ id }: { id: string }) {
  const g = gradIds(id);
  return (
    <defs>
      <linearGradient id={g.block} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8aa3d1" />
        <stop offset="0.55" stopColor={C.worker} />
        <stop offset="1" stopColor="#465e8c" />
      </linearGradient>
      <linearGradient id={g.blockHi} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#d6e2fb" />
        <stop offset="0.5" stopColor="#9db5e6" />
        <stop offset="1" stopColor="#6b86b8" />
      </linearGradient>
      <linearGradient id={g.gold} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffe08a" />
        <stop offset="0.45" stopColor={C.gold} />
        <stop offset="1" stopColor="#7a5600" />
      </linearGradient>
      <radialGradient id={g.goldGlow}>
        <stop offset="0" stopColor={C.goldHi} stopOpacity="0.55" />
        <stop offset="0.5" stopColor={C.gold} stopOpacity="0.18" />
        <stop offset="1" stopColor={C.gold} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={g.seat} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#fff1c2" />
        <stop offset="0.35" stopColor={C.goldHi} />
        <stop offset="0.8" stopColor={C.gold} />
        <stop offset="1" stopColor="#6b4a00" />
      </radialGradient>
      <linearGradient id={g.cream} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#fbf5e6" />
        <stop offset="1" stopColor="#e9dcbc" />
      </linearGradient>
      <linearGradient id={g.violet} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#b9a2ff" />
        <stop offset="0.6" stopColor={C.violet} />
        <stop offset="1" stopColor="#5d43b5" />
      </linearGradient>
      <linearGradient id={g.folder} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#aab3c3" />
        <stop offset="1" stopColor="#5d6678" />
      </linearGradient>
      <radialGradient id={g.vignette} cx="0.5" cy="0.45" r="0.7">
        <stop offset="0" stopColor="#1b2540" stopOpacity="0.55" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** Soft background light behind the hero, cheap: one radial gradient. */
export function Backlight({ id, x, y, r, opacity = 1 }: { id: string; x: number; y: number; r: number; opacity?: number }) {
  return <ellipse cx={x} cy={y} rx={r} ry={r * 0.8} fill={`url(#${gradIds(id).vignette})`} opacity={opacity} />;
}

export function Label({
  x,
  y,
  text,
  size = 30,
  color = C.text,
  anchor = 'start',
  weight = 700,
  opacity = 1,
  mono = false,
  rotate = 0,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
  rotate?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : FONT}
      opacity={opacity}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
    >
      {text}
    </text>
  );
}

/** Rough width of a label at a size, for placing things beside it. */
export const textW = (text: string, size: number) => text.length * size * 0.56;

/** fixed per-block "lines of text" marks, so the blocks look like conversation turns */
const MARKS: number[][] = (() => {
  const rand = mulberry32(4711);
  return Array.from({ length: 40 }, () => [0.45 + rand() * 0.45, 0.25 + rand() * 0.5]);
})();

/** One rounded turn block. */
export function Block({
  x,
  y,
  w,
  h,
  id,
  seed = 0,
  hi = 0,
  glow = 0,
  dashed = false,
  stroke,
  fill,
  label,
  labelColor = '#0d1626',
  opacity = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  id: string;
  seed?: number;
  hi?: number;
  glow?: number;
  dashed?: boolean;
  stroke?: string;
  fill?: string;
  label?: string;
  labelColor?: string;
  opacity?: number;
}) {
  if (opacity <= 0.001) return null;
  const g = gradIds(id);
  const r = Math.min(10, h * 0.35);
  const m = MARKS[seed % MARKS.length];
  const lx = label ? x + 52 : x + 14;
  const lw = w - (lx - x) - 12;
  return (
    <g opacity={opacity}>
      {glow > 0 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={r + 6} fill={C.workerHi} opacity={0.28 * glow} />}
      {dashed ? (
        <rect x={x} y={y} width={w} height={h} rx={r} fill={fill ?? C.reporter} fillOpacity={0.14} stroke={stroke ?? C.reporter} strokeWidth={2.2} strokeDasharray="7 5" />
      ) : (
        <>
          <rect x={x} y={y + 3} width={w} height={h} rx={r} fill="#0b1222" opacity={0.55} />
          <rect x={x} y={y} width={w} height={h} rx={r} fill={fill ?? `url(#${hi > 0.5 ? g.blockHi : g.block})`} />
          <rect x={x + 1.5} y={y + 1.5} width={w - 3} height={h * 0.42} rx={r - 1} fill="#fff" opacity={0.13} />
          {stroke && <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={stroke} strokeWidth={3} />}
        </>
      )}
      {h >= 22 && (
        <>
          <rect x={lx} y={y + h * 0.3} width={lw * m[0]} height={3} rx={1.5} fill={dashed ? C.reporter : '#0d1626'} opacity={0.35} />
          <rect x={lx} y={y + h * 0.58} width={lw * m[1]} height={3} rx={1.5} fill={dashed ? C.reporter : '#0d1626'} opacity={0.35} />
        </>
      )}
      {label && (
        <text x={x + 10} y={y + h / 2 + 7} fontSize={20} fontWeight={800} fill={dashed ? C.reporter : labelColor} fontFamily={MONO}>
          {label}
        </text>
      )}
    </g>
  );
}

export function Wrench({ x, y, s = 1, color = C.workerHi, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-40)`} opacity={opacity}>
      <circle r={17} fill="#16213a" stroke={color} strokeWidth={2} transform="rotate(40)" />
      <rect x={-2.6} y={-2} width={5.2} height={14} rx={2} fill={color} />
      <path d="M-7,-4 A8,8 0 1 1 7,-4 L3,-4 L3,-9 L-3,-9 L-3,-4 Z" fill={color} />
    </g>
  );
}

export function Magnifier({ x, y, s = 1, color = C.reporter, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <circle r={14} fill={color} fillOpacity={0.15} stroke={color} strokeWidth={4} />
      <circle cx={-4} cy={-5} r={4} fill="#fff" opacity={0.35} />
      <line x1={10} y1={10} x2={22} y2={22} stroke={color} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}

export function Padlock({ x, y, s = 1, color = C.goldHi, opacity = 1, open = 0 }: { x: number; y: number; s?: number; color?: string; opacity?: number; open?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d={`M-9,-2 V-11 A9,9 0 0 1 9,-11 V${-2 - open * 10}`} fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" transform={`translate(0 ${-open * 6})`} />
      <rect x={-14} y={-3} width={28} height={22} rx={5} fill={color} />
      <rect x={-12} y={-1} width={24} height={7} rx={3} fill="#fff" opacity={0.25} />
      <circle cx={0} cy={8} r={3} fill="#1a1406" />
    </g>
  );
}

export function Folder({ id, x, y, s = 1, opacity = 1, color }: { id: string; x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  const g = gradIds(id);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M-46,-30 H-14 L-6,-22 H46 V32 H-46 Z" fill={color ?? '#6d7689'} />
      <rect x={-46} y={-16} width={92} height={48} rx={5} fill={color ?? `url(#${g.folder})`} />
      <rect x={-42} y={-13} width={84} height={6} rx={3} fill="#fff" opacity={0.22} />
    </g>
  );
}

/** A pencil, pointing down-left; `struck` adds a red line through it. */
export function Pencil({ x, y, s = 1, rot = 0, color = C.reporter, opacity = 1 }: { x: number; y: number; s?: number; rot?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={opacity}>
      <rect x={-7} y={-46} width={14} height={36} rx={2} fill={color} />
      <rect x={-7} y={-52} width={14} height={7} rx={2} fill="#f4a3b4" />
      <path d="M-7,-10 L7,-10 L0,6 Z" fill="#f1d9a8" />
      <path d="M-2.5,-1.5 L2.5,-1.5 L0,6 Z" fill="#222" />
    </g>
  );
}

export function Cross({ x, y, r = 30, color = C.bad, p = 1, width = 7 }: { x: number; y: number; r?: number; color?: string; p?: number; width?: number }) {
  if (p <= 0) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

export function Check({ x, y, s = 1, color = C.green, p = 1, width = 7 }: { x: number; y: number; s?: number; color?: string; p?: number; width?: number }) {
  if (p <= 0) return null;
  // path length ≈ 70 at s=1
  const len = 70;
  return (
    <path
      d={`M${x - 22 * s},${y} L${x - 6 * s},${y + 16 * s} L${x + 26 * s},${y - 20 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={`${len * s} ${len * s}`}
      strokeDashoffset={len * s * (1 - clamp(p))}
    />
  );
}

/** The Controller seat: a gold disc with a crown-like dial, no toolbox. */
export function Seat({ id, x, y, r = 40, glow = 0, dial = 0, opacity = 1, s = 1 }: { id: string; x: number; y: number; r?: number; glow?: number; dial?: number; opacity?: number; s?: number }) {
  if (opacity <= 0.001 || s <= 0.001) return null;
  const g = gradIds(id);
  const teeth = [-0.55, 0, 0.55];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <circle r={r * 2.4} fill={`url(#${g.goldGlow})`} opacity={0.5 + 0.5 * glow} />
      {teeth.map((a, i) => {
        const tx = Math.sin(a) * r * 0.98;
        const ty = -Math.cos(a) * r * 0.98;
        return <path key={i} d={`M${tx - 7},${ty + 2} L${tx},${ty - 13} L${tx + 7},${ty + 2} Z`} fill={C.goldHi} transform={`rotate(${(a * 180) / Math.PI} ${tx} ${ty})`} />;
      })}
      <circle r={r} fill={`url(#${g.seat})`} />
      <circle r={r - 4} fill="none" stroke="#fff6d8" strokeWidth={1.5} opacity={0.6} />
      <circle r={r * 0.55} fill="#2a1d00" opacity={0.35} />
      {[...Array(9)].map((_, i) => {
        const a = (-120 + i * 30) * (Math.PI / 180);
        return <line key={i} x1={Math.sin(a) * r * 0.42} y1={-Math.cos(a) * r * 0.42} x2={Math.sin(a) * r * 0.52} y2={-Math.cos(a) * r * 0.52} stroke="#fff3c4" strokeWidth={2} opacity={0.7} />;
      })}
      <line x1={0} y1={0} x2={Math.sin(dial) * r * 0.48} y2={-Math.cos(dial) * r * 0.48} stroke="#1a1200" strokeWidth={3.5} strokeLinecap="round" />
      <circle r={4} fill="#1a1200" />
    </g>
  );
}

/** The Evaluator: a green turnstile. `spin` turns its arms. */
export function Gate({ x, y, s = 1, spin = 0, opacity = 1, lit = 0 }: { x: number; y: number; s?: number; spin?: number; opacity?: number; lit?: number }) {
  if (opacity <= 0.001) return null;
  const arms = [0, 1, 2].map((i) => spin + (i * Math.PI * 2) / 3);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={66} rx={58} ry={9} fill="#000" opacity={0.35} />
      <rect x={-50} y={-70} width={14} height={136} rx={5} fill="#1f6b4c" />
      <rect x={36} y={-70} width={14} height={136} rx={5} fill="#1f6b4c" />
      <rect x={-56} y={-82} width={112} height={18} rx={8} fill={C.green} />
      <rect x={-52} y={-80} width={104} height={6} rx={3} fill="#fff" opacity={0.3} />
      <circle cx={0} cy={-73} r={5} fill={mix('#0d3b28', '#d9ffe9', lit)} />
      {arms.map((a, i) => {
        const dx = Math.cos(a) * 34;
        const front = Math.sin(a);
        return (
          <line key={i} x1={0} y1={0} x2={dx} y2={front * 8} stroke={C.green} strokeWidth={7} strokeLinecap="round" opacity={0.55 + 0.45 * (front > 0 ? 1 : 0.5)} />
        );
      })}
      <circle r={9} fill={C.green} />
      <circle r={4} fill="#0d3b28" />
    </g>
  );
}

/** Evidence Packet card: cream, folded corner top-right. Children are drawn in card coordinates (0..w, 0..h). */
export function Card({ id, x, y, w, h, opacity = 1, children, shake = 0, frame = 0 }: { id: string; x: number; y: number; w: number; h: number; opacity?: number; children?: ReactNode; shake?: number; frame?: number }) {
  if (opacity <= 0.001) return null;
  const g = gradIds(id);
  const f = Math.min(34, w * 0.14);
  return (
    <g transform={`translate(${x + shake} ${y})`} opacity={opacity}>
      <rect x={6} y={10} width={w} height={h} rx={12} fill="#000" opacity={0.35} />
      <path d={`M12,0 H${w - f} L${w},${f} V${h - 12} Q${w},${h} ${w - 12},${h} H12 Q0,${h} 0,${h - 12} V12 Q0,0 12,0 Z`} fill={`url(#${g.cream})`} />
      <path d={`M${w - f},0 V${f - 6} Q${w - f},${f} ${w - f + 6},${f} H${w} Z`} fill={C.creamLo} />
      <path d={`M14,3 H${w - f - 2}`} stroke="#fff" strokeWidth={2} opacity={0.7} />
      {frame > 0 && (
        <rect
          x={-7}
          y={-7}
          width={w + 14}
          height={h + 14}
          rx={18}
          fill="none"
          stroke={C.green}
          strokeWidth={5}
          pathLength={100}
          strokeDasharray={`${frame * 100} 100`}
        />
      )}
      {children}
    </g>
  );
}

/** Loop Contract ticket: violet, notched sides. Children drawn in ticket coordinates. */
export function Ticket({ id, x, y, w, h, opacity = 1, s = 1, children }: { id: string; x: number; y: number; w: number; h: number; opacity?: number; s?: number; children?: ReactNode }) {
  if (opacity <= 0.001 || s <= 0.001) return null;
  const g = gradIds(id);
  const n = 11;
  const d = `M14,0 H${w - 14} Q${w},0 ${w},14 V${h / 2 - n} A${n},${n} 0 0 0 ${w},${h / 2 + n} V${h - 14} Q${w},${h} ${w - 14},${h} H14 Q0,${h} 0,${h - 14} V${h / 2 + n} A${n},${n} 0 0 0 0,${h / 2 - n} V14 Q0,0 14,0 Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d={d} fill="#000" opacity={0.35} transform="translate(5 8)" />
      <path d={d} fill={`url(#${g.violet})`} />
      <path d={`M16,3 H${w - 16}`} stroke="#fff" strokeWidth={2} opacity={0.45} />
      {children}
    </g>
  );
}

/** A big pill button on the ticket. */
export function Pill({ x, y, w, h, text, lit, opacity = 1, color = C.violet, size = 28 }: { x: number; y: number; w: number; h: number; text: string; lit: number; opacity?: number; color?: string; size?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      {lit > 0 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={h / 2 + 6} fill="#fff" opacity={0.25 * lit} />}
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={mix('#2d2160', '#f6f1ff', lit)} stroke={mix('#cbb8ff', '#ffffff', lit)} strokeWidth={2} />
      <text x={x + w / 2} y={y + h / 2 + size * 0.36} textAnchor="middle" fontSize={size} fontWeight={800} fontFamily={FONT} fill={mix('#d9ccff', color === C.violet ? '#3b2584' : color, lit)}>
        {text}
      </text>
    </g>
  );
}

/** A small corner tag that stays on every frame. */
export function Tag({ x, y, text, opacity = 1, anchor = 'end' }: { x: number; y: number; text: string; opacity?: number; anchor?: 'start' | 'end' }) {
  if (opacity <= 0.001) return null;
  const w = textW(text, 20) + 26;
  const x0 = anchor === 'end' ? x - w : x;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - 22} width={w} height={32} rx={16} fill="#1a2238" stroke="#3a4766" strokeWidth={1.5} />
      <text x={x0 + w / 2} y={y} textAnchor="middle" fontSize={20} fontWeight={700} fontFamily={FONT} fill={C.muted}>
        {text}
      </text>
    </g>
  );
}

/** A stamp: rotated outlined word. */
export function Stamp({ x, y, text, color, p = 1, rot = -8, size = 30 }: { x: number; y: number; text: string; color: string; p?: number; rot?: number; size?: number }) {
  if (p <= 0.001) return null;
  const w = textW(text, size) + 34;
  const h = size + 20;
  const k = 1 + 0.6 * (1 - clamp(p));
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} opacity={clamp(p * 1.4)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="#0b1020" fillOpacity={0.75} stroke={color} strokeWidth={4} />
      <text y={size * 0.36} textAnchor="middle" fontSize={size} fontWeight={900} fontFamily={FONT} fill={color} letterSpacing={1}>
        {text}
      </text>
    </g>
  );
}

/** Quadratic bezier point. */
export const quad = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
});

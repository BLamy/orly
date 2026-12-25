// Electric Agents: the recurring cast. The stream (a thick red tape with a glowing tip), the
// event blocks that sit on it, the runner (a slate tape player), the model (a purple badge),
// the readers (phone, teammate, supervisor), the tables, the wake entry and the laptop.
// Every chapter draws them from here so they keep one look and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------
export const RED = '#d6202b';
export const RED_LIT = '#ff5a63';
export const RED_DEEP = '#6e0b12';
export const RUNNER = '#334155';
export const RUNNER_LIT = '#64748b';
export const MODEL = '#7c3aed';
export const MODEL_LIT = '#b79cff';
export const READER = '#38bdf8';
export const TABLE = '#f1f5f9';
export const TROUBLE = '#fb7185';
export const RIGHT = '#34d399';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const DARK_INK = '#0b1020';

/** Event colours, fixed in every chapter. */
export const EV = {
  run: '#8aa0d8',
  step: '#8aa0d8',
  text: '#34d399',
  tool: '#fbbf24',
  inbox: '#38bdf8',
  state: '#f472b6',
  wake: '#14b8a6',
} as const;
export type EvKind = keyof typeof EV;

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
          ? { paintOrder: 'stroke', stroke: colors.BG, strokeWidth: Math.max(4, size * 0.16), strokeLinejoin: 'round' }
          : undefined
      }
    >
      {children}
    </text>
  );
}

/** A red line drawn through a label, `p` from 0 to 1. */
export function Strike({ x0, x1, y, p, opacity = 1 }: { x0: number; x1: number; y: number; p: number; opacity?: number }) {
  if (p <= 0 || opacity <= 0.01) return null;
  return (
    <line
      x1={x0}
      y1={y + 2}
      x2={lerp(x0, x1, p)}
      y2={y - 2}
      stroke={TROUBLE}
      strokeWidth={5}
      strokeLinecap="round"
      opacity={opacity}
    />
  );
}

/** A big red cross, drawn stroke by stroke. */
export function Cross({ x, y, r, p, opacity = 1 }: { x: number; y: number; r: number; p: number; opacity?: number }) {
  if (p <= 0 || opacity <= 0.01) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  return (
    <g opacity={opacity} stroke={TROUBLE} strokeWidth={r * 0.22} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** A green tick. */
export function Tick({ x, y, r, p, opacity = 1 }: { x: number; y: number; r: number; p: number; opacity?: number }) {
  if (p <= 0 || opacity <= 0.01) return null;
  const len1 = r * 0.7;
  const len2 = r * 1.4;
  const d = `M${x - r * 0.6} ${y}l${len1 * 0.7} ${len1 * 0.7}l${len2 * 0.75} ${-len2 * 0.95}`;
  return (
    <path
      d={d}
      fill="none"
      stroke={RIGHT}
      strokeWidth={r * 0.32}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      strokeDasharray={`${p} 1`}
      opacity={opacity}
    />
  );
}

// ---------------------------------------------------------------------------
// The stream: a thick red tape. `x1` is where it ends (its tip), `glow` lights
// the whole tape, `shimmer` (any number) slides a soft highlight along it, and
// `tip` brightens the growing end.
// ---------------------------------------------------------------------------
export function TapeDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-tape`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={RED_LIT} />
        <stop offset="0.18" stopColor={RED} />
        <stop offset="0.78" stopColor="#a8141e" />
        <stop offset="1" stopColor={RED_DEEP} />
      </linearGradient>
      <radialGradient id={`${id}-tip`}>
        <stop offset="0" stopColor="#ffe3e5" stopOpacity="0.95" />
        <stop offset="0.25" stopColor={RED_LIT} stopOpacity="0.7" />
        <stop offset="1" stopColor={RED} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0.22" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}-halo`}>
        <stop offset="0" stopColor={RED} stopOpacity="0.45" />
        <stop offset="1" stopColor={RED} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-block`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
        <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.25" />
      </linearGradient>
      <radialGradient id={`${id}-model`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#d9c8ff" />
        <stop offset="0.35" stopColor="#9b6bff" />
        <stop offset="1" stopColor="#3b1580" />
      </radialGradient>
      <linearGradient id={`${id}-runner`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#556377" />
        <stop offset="0.12" stopColor="#3b4759" />
        <stop offset="1" stopColor="#1c2431" />
      </linearGradient>
    </defs>
  );
}

export function Tape({
  id,
  x0,
  x1,
  y,
  h,
  glow = 0,
  shimmer = 0,
  tip = 1,
  opacity = 1,
  tipGlow = true,
}: {
  id: string;
  x0: number;
  x1: number;
  y: number;
  h: number;
  glow?: number;
  shimmer?: number;
  tip?: number;
  opacity?: number;
  tipGlow?: boolean;
}) {
  if (opacity <= 0.01 || x1 - x0 < 2) return null;
  const w = x1 - x0;
  const top = y - h / 2;
  // sprocket holes along both edges, one path
  let holes = '';
  const step = 26;
  for (let hx = x0 + 14; hx < x1 - 10; hx += step) {
    holes += `M${hx.toFixed(1)} ${(top + 5).toFixed(1)}h10v6h-10z`;
  }
  const shineW = 260;
  const shineX = x0 - shineW + (((shimmer % 1) + 1) % 1) * (w + shineW);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <ellipse cx={(x0 + x1) / 2} cy={y} rx={w * 0.58} ry={h * 1.6} fill={`url(#${id}-halo)`} opacity={glow} />
      )}
      {/* thickness: the underside */}
      <rect x={x0} y={top + 6} width={w} height={h} rx={10} fill="#3a0509" />
      <rect x={x0} y={top} width={w} height={h} rx={10} fill={`url(#${id}-tape)`} />
      <path d={holes} fill="#2a0306" opacity={0.55} />
      <clipPath id={`${id}-tclip-${Math.round(x0)}-${Math.round(y)}`}>
        <rect x={x0} y={top} width={w} height={h} rx={10} />
      </clipPath>
      <rect
        x={shineX}
        y={top}
        width={shineW}
        height={h}
        fill={`url(#${id}-shine)`}
        clipPath={`url(#${id}-tclip-${Math.round(x0)}-${Math.round(y)})`}
      />
      <line x1={x0 + 8} y1={top + 1.5} x2={x1 - 8} y2={top + 1.5} stroke="#ffb3b8" strokeWidth={2} opacity={0.7} />
      {glow > 0.01 && (
        <rect x={x0} y={top} width={w} height={h} rx={10} fill="none" stroke="#ffd0d3" strokeWidth={3} opacity={glow * 0.8} />
      )}
      {tipGlow && tip > 0.01 && (
        <g opacity={tip}>
          <circle cx={x1} cy={y} r={h * 1.25} fill={`url(#${id}-tip)`} />
          <circle cx={x1} cy={y} r={h * 0.18} fill="#fff4f5" />
        </g>
      )}
    </g>
  );
}

/** One event on the tape: a chunky coloured block with its name on it. */
export function Block({
  id,
  x,
  y,
  w,
  h,
  color,
  label,
  size = 20,
  opacity = 1,
  glow = 0,
  dy = 0,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  label?: string;
  size?: number;
  opacity?: number;
  glow?: number;
  dy?: number;
}) {
  if (opacity <= 0.01) return null;
  const yy = y + dy;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <rect x={x - 6} y={yy - h / 2 - 6} width={w + 12} height={h + 12} rx={12} fill={color} opacity={glow * 0.35} />
      )}
      <rect x={x} y={yy - h / 2 + 4} width={w} height={h} rx={8} fill="#000" opacity={0.35} />
      <rect x={x} y={yy - h / 2} width={w} height={h} rx={8} fill={color} />
      <rect x={x} y={yy - h / 2} width={w} height={h} rx={8} fill={`url(#${id}-block)`} />
      {label &&
        label.split('\n').map((ln, i, all) => (
          <text
            key={i}
            x={x + w / 2}
            y={yy + size * 0.36 + (i - (all.length - 1) / 2) * size * 1.05}
            fontSize={size}
            fontWeight={800}
            fontFamily={UI}
            fill={DARK_INK}
            textAnchor="middle"
          >
            {ln}
          </text>
        ))}
    </g>
  );
}

/** A triangle marker pointing up at the tape: a reader's position. */
export function Marker({ x, y, color = READER, s = 1, opacity = 1 }: { x: number; y: number; color?: string; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <path
      d={`M${x} ${y}l${13 * s} ${20 * s}h${-26 * s}z`}
      fill={color}
      stroke={colors.BG}
      strokeWidth={2}
      opacity={opacity}
    />
  );
}

// ---------------------------------------------------------------------------
// The runner: a slate tape player. Drawn centred on (x, y), where y is the tape
// line: the tape runs through its lower slot. `reel` turns its two reels.
// ---------------------------------------------------------------------------
export function Runner({
  id,
  x,
  y,
  s = 1,
  reel = 0,
  opacity = 1,
  hot = 0,
  open = 0,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  reel?: number;
  opacity?: number;
  /** 0..1: flickering red, about to die */
  hot?: number;
  /** 0..1: the face lifted away, the inside showing */
  open?: number;
}) {
  if (opacity <= 0.01 || s <= 0.01) return null;
  const W = 170;
  const H = 150;
  const reelR = 30;
  const spokes = (cx: number, cy: number) => {
    let d = '';
    for (let i = 0; i < 3; i++) {
      const a = reel + (i * Math.PI * 2) / 3;
      d += `M${cx + Math.cos(a) * 8} ${cy + Math.sin(a) * 8}L${cx + Math.cos(a) * (reelR - 6)} ${cy + Math.sin(a) * (reelR - 6)}`;
    }
    return d;
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      {/* body sits above the tape, with a slot the tape passes through */}
      <rect x={-W / 2} y={-H + 26} width={W} height={H} rx={16} fill="#000" opacity={0.35} transform="translate(0 6)" />
      <rect x={-W / 2} y={-H + 26} width={W} height={H} rx={16} fill={`url(#${id}-runner)`} stroke={RUNNER_LIT} strokeWidth={2.5} />
      {hot > 0.01 && (
        <rect x={-W / 2} y={-H + 26} width={W} height={H} rx={16} fill={TROUBLE} opacity={hot * 0.55} />
      )}
      {/* window with two reels */}
      <rect x={-W / 2 + 16} y={-H + 40} width={W - 32} height={64} rx={10} fill="#0e141d" opacity={1 - open * 0.6} />
      {[-38, 38].map((dx) => (
        <g key={dx}>
          <circle cx={dx} cy={-H + 72} r={reelR} fill="#1b2330" stroke="#8394ad" strokeWidth={2.5} />
          <circle cx={dx} cy={-H + 72} r={reelR * (dx < 0 ? 0.78 : 0.55)} fill={RED} opacity={0.75} />
          <path d={spokes(dx, -H + 72)} stroke="#dbe3ee" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={dx} cy={-H + 72} r={5} fill="#dbe3ee" />
        </g>
      ))}
      {/* read head: the bright slot just above the tape */}
      <rect x={-26} y={-6} width={52} height={12} rx={4} fill="#cbd5e1" />
      <rect x={-20} y={-3} width={40} height={6} rx={3} fill="#fff" opacity={0.85} />
    </g>
  );
}

/** The model: a purple round badge. */
export function ModelBadge({
  id,
  x,
  y,
  r,
  label = 'model',
  opacity = 1,
  flip = 1,
  glow = 0,
  size,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  label?: string;
  opacity?: number;
  /** -1..1: horizontal squash, for flipping like a coin */
  flip?: number;
  glow?: number;
  size?: number;
}) {
  if (opacity <= 0.01 || r < 1) return null;
  const fs = size ?? Math.max(20, r * 0.42);
  return (
    <g opacity={opacity} transform={`translate(${x} ${y})`}>
      {glow > 0.01 && <circle r={r * 1.5} fill={MODEL} opacity={glow * 0.3} />}
      <g transform={`scale(${Math.max(0.02, Math.abs(flip))} 1)`}>
        <circle r={r} fill={`url(#${id}-model)`} stroke={MODEL_LIT} strokeWidth={Math.max(2, r * 0.05)} />
        <ellipse cx={-r * 0.3} cy={-r * 0.45} rx={r * 0.35} ry={r * 0.16} fill="#fff" opacity={0.25} />
        <text y={fs * 0.36} fontSize={fs} fontWeight={800} fontFamily={UI} fill="#fff" textAnchor="middle">
          {label}
        </text>
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Readers: outline icons, about 64 units tall, centred on (x, y).
// ---------------------------------------------------------------------------
export type ReaderKind = 'phone' | 'teammate' | 'supervisor';
export function ReaderIcon({
  kind,
  x,
  y,
  s = 1,
  color = READER,
  opacity = 1,
}: {
  kind: ReaderKind;
  x: number;
  y: number;
  s?: number;
  color?: string;
  opacity?: number;
}) {
  if (opacity <= 0.01 || s <= 0.01) return null;
  const common = { fill: 'none', stroke: color, strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <circle r={44} fill={color} opacity={0.1} />
      {kind === 'phone' && (
        <g {...common}>
          <rect x={-19} y={-32} width={38} height={64} rx={8} />
          <line x1={-6} y1={24} x2={6} y2={24} />
          <rect x={-12} y={-22} width={24} height={36} rx={2} strokeWidth={2.5} opacity={0.7} />
        </g>
      )}
      {kind === 'teammate' && (
        <g {...common}>
          <circle cx={0} cy={-14} r={13} />
          <path d="M-26 30c0-18 11-28 26-28s26 10 26 28" />
        </g>
      )}
      {kind === 'supervisor' && (
        <g {...common}>
          <rect x={-24} y={-20} width={48} height={40} rx={10} />
          <line x1={0} y1={-20} x2={0} y2={-31} />
          <circle cx={0} cy={-34} r={4} fill={color} />
          <circle cx={-10} cy={-2} r={4.5} fill={color} />
          <circle cx={10} cy={-2} r={4.5} fill={color} />
          <line x1={-9} y1={11} x2={9} y2={11} />
          <line x1={-30} y1={-4} x2={-30} y2={6} />
          <line x1={30} y1={-4} x2={30} y2={6} />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// A table: a pale rounded panel with a bold title. Rows are drawn by the caller.
// ---------------------------------------------------------------------------
export function TablePanel({
  x,
  y,
  w,
  h,
  title,
  opacity = 1,
  glow = 0,
  children,
  titleSize = 26,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
  opacity?: number;
  glow?: number;
  children?: ReactNode;
  titleSize?: number;
}) {
  if (opacity <= 0.01 || w < 2 || h < 2) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={20} fill={TABLE} opacity={glow * 0.14} />}
      <rect x={x} y={y + 5} width={w} height={h} rx={14} fill="#000" opacity={0.3} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#1b2433" />
      <rect x={x} y={y} width={w} height={h} rx={14} fill={TABLE} opacity={0.09} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill="none" stroke={TABLE} strokeOpacity={0.55} strokeWidth={2} />
      {title && (
        <>
          <line x1={x + 14} y1={y + titleSize + 22} x2={x + w - 14} y2={y + titleSize + 22} stroke={TABLE} strokeOpacity={0.25} strokeWidth={2} />
          <Txt x={x + 18} y={y + titleSize + 8} size={titleSize} anchor="start" weight={800} color={TABLE} halo={false}>
            {title}
          </Txt>
        </>
      )}
      {children}
    </g>
  );
}

/** A status pill. */
export function Pill({
  x,
  y,
  text,
  color,
  size = 22,
  opacity = 1,
  anchor = 'start',
  scaleY = 1,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  size?: number;
  opacity?: number;
  anchor?: 'start' | 'middle';
  scaleY?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.62 + size * 1.1;
  const h = size * 1.5;
  const x0 = anchor === 'middle' ? x - w / 2 : x;
  return (
    <g opacity={opacity} transform={`translate(0 ${y}) scale(1 ${Math.max(0.02, scaleY)}) translate(0 ${-y})`}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={color} />
      <text x={x0 + w / 2} y={y + size * 0.35} fontSize={size} fontFamily={MONO} fontWeight={800} fill={DARK_INK} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}
export const pillWidth = (text: string, size = 22): number => text.length * size * 0.62 + size * 1.1;

// ---------------------------------------------------------------------------
// The wake entry: a teal block with a bell, pinned to the tape.
// ---------------------------------------------------------------------------
export function WakeEntry({
  id,
  x,
  y,
  w,
  h,
  opacity = 1,
  glow = 0,
  pin = 0,
  pinColor = '#e2e8f0',
  label,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  glow?: number;
  /** 0..1: the pin pushed in */
  pin?: number;
  pinColor?: string;
  label?: string;
}) {
  if (opacity <= 0.01) return null;
  const bx = label ? x + 26 : x + w / 2;
  return (
    <g opacity={opacity}>
      <Block id={id} x={x} y={y} w={w} h={h} color={EV.wake} glow={glow} />
      {/* bell */}
      <g transform={`translate(${bx} ${y - 2})`} fill={DARK_INK}>
        <path d="M-10 6c2-3 2-6 2-10a8 8 0 0 1 16 0c0 4 0 7 2 10z" />
        <circle cx={0} cy={9} r={3} />
      </g>
      {label && (
        <text x={x + 46} y={y + 7} fontSize={20} fontWeight={800} fontFamily={UI} fill={DARK_INK}>
          {label}
        </text>
      )}
      {pin > 0.01 && (
        <g opacity={clamp(pin * 2)} transform={`translate(${x + w / 2} ${y - h / 2 - 22 * (1 - pin) - 4})`}>
          <line x1={0} y1={0} x2={0} y2={-16} stroke="#cbd5e1" strokeWidth={3} />
          <circle cx={0} cy={-20} r={9} fill={pinColor} stroke={colors.BG} strokeWidth={2} />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// A laptop, front view, centred on its hinge at (x, y). `lid` 1 is open, 0 shut.
// The screen's contents are drawn by the caller in a 440 × 270 box at (0, 0).
// ---------------------------------------------------------------------------
export function Laptop({
  id,
  x,
  y,
  s = 1,
  lid = 1,
  screen = 1,
  opacity = 1,
  children,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  lid?: number;
  /** 0..1 how lit the screen is */
  screen?: number;
  opacity?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01 || s <= 0.01) return null;
  const SW = 480;
  const SH = 300;
  const lh = SH * clamp(lid, 0.035, 1);
  const open = lid > 0.04;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-lap-base`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9aa7ba" />
          <stop offset="1" stopColor="#3e4a5c" />
        </linearGradient>
        <linearGradient id={`${id}-lap-lid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b687c" />
          <stop offset="1" stopColor="#2c3646" />
        </linearGradient>
        <clipPath id={`${id}-lap-screen`}>
          <rect x={-SW / 2 + 20} y={-lh + 18} width={SW - 40} height={Math.max(0, lh - 34)} rx={6} />
        </clipPath>
      </defs>
      {/* base */}
      <path d={`M${-SW / 2 - 50} 0h${SW + 100}l-22 26h${-SW - 56}z`} fill={`url(#${id}-lap-base)`} />
      <rect x={-50} y={2} width={100} height={8} rx={4} fill="#1e2632" opacity={0.6} />
      {/* lid */}
      <rect
        x={-SW / 2}
        y={-lh}
        width={SW}
        height={lh}
        rx={open ? 16 : 6}
        fill={`url(#${id}-lap-lid)`}
        stroke="#8a97ab"
        strokeWidth={2}
      />
      {open && lid > 0.2 && (
        <g>
          <rect x={-SW / 2 + 20} y={-lh + 18} width={SW - 40} height={lh - 34} rx={6} fill="#070b12" />
          <g clipPath={`url(#${id}-lap-screen)`} opacity={screen * clamp((lid - 0.2) / 0.5)}>
            <g transform={`translate(${-SW / 2 + 20} ${-lh + 18}) scale(1 ${lid})`}>{children}</g>
          </g>
        </g>
      )}
    </g>
  );
}
export const LAPTOP_SCREEN = { w: 440, h: 266 } as const;

/** A closed padlock, `p` lowering the shackle. */
export function Padlock({ x, y, s = 1, p = 1, opacity = 1 }: { x: number; y: number; s?: number; p?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const lift = (1 - p) * 26;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path
        d={`M-24 ${-6 - lift}v-22a24 24 0 0 1 48 0v${22 + lift * 0.0}`}
        fill="none"
        stroke={TROUBLE}
        strokeWidth={10}
        strokeLinecap="round"
      />
      <rect x={-40} y={-8} width={80} height={64} rx={12} fill={TROUBLE} />
      <rect x={-40} y={-8} width={80} height={20} rx={12} fill="#fff" opacity={0.18} />
      <circle cx={0} cy={22} r={8} fill={DARK_INK} />
      <rect x={-3.5} y={22} width={7} height={18} rx={3} fill={DARK_INK} />
    </g>
  );
}

/** A curly-free bracket under a span: two ticks and a line. */
export function Bracket({
  x0,
  x1,
  y,
  color = INK,
  opacity = 1,
  down = true,
}: {
  x0: number;
  x1: number;
  y: number;
  color?: string;
  opacity?: number;
  down?: boolean;
}) {
  if (opacity <= 0.01 || x1 - x0 < 1) return null;
  const d = down ? 12 : -12;
  return (
    <path
      d={`M${x0} ${y}v${d}H${x1}v${-d}`}
      fill="none"
      stroke={color}
      strokeWidth={3}
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

/** Repeatable shards for something that shatters: polygons around a centre. */
export interface Shard {
  d: string;
  vx: number;
  vy: number;
  spin: number;
}
export function makeShards(w: number, h: number, n: number, seed: number): Shard[] {
  const out: Shard[] = [];
  for (let i = 0; i < n; i++) {
    const cx = (hash(i, seed) - 0.5) * w;
    const cy = (hash(i + 31, seed) - 0.5) * h;
    const r = 12 + hash(i + 7, seed) * 22;
    let d = '';
    const k = 3 + Math.floor(hash(i + 3, seed) * 3);
    for (let j = 0; j < k; j++) {
      const a = (j / k) * Math.PI * 2 + hash(i, j + seed) * 0.8;
      const rr = r * (0.6 + hash(j, i + seed) * 0.6);
      d += `${j ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
    }
    out.push({
      d: d + 'Z',
      vx: cx * 2.4 + (hash(i + 11, seed) - 0.5) * 160,
      vy: -120 - hash(i + 13, seed) * 160 + cy,
      spin: (hash(i + 17, seed) - 0.5) * 540,
    });
  }
  return out;
}
export function Shards({
  shards,
  x,
  y,
  t,
  color,
  opacity = 1,
}: {
  shards: Shard[];
  x: number;
  y: number;
  /** seconds since the break */
  t: number;
  color: string;
  opacity?: number;
}) {
  if (opacity <= 0.01 || t < 0) return null;
  return (
    <g opacity={opacity}>
      {shards.map((sh, i) => {
        const dx = sh.vx * t;
        const dy = sh.vy * t + 420 * t * t;
        return (
          <path
            key={i}
            d={sh.d}
            fill={i % 3 === 0 ? '#64748b' : color}
            stroke="#94a3b8"
            strokeWidth={1.5}
            transform={`translate(${x + dx} ${y + dy}) rotate(${sh.spin * t})`}
          />
        );
      })}
    </g>
  );
}

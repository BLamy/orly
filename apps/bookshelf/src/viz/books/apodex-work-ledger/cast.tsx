// The Work Ledger: the recurring cast. The coordinator (a crimson rounded square with a star on top), the task board
// (a warm-white ruled card), the four specialist sessions (rounded cards with a round badge on the left edge, each in
// its own colour), a report (an envelope with a one-word stamp), a work item (a small paper tab with its id), the
// spawn guard (a dashed ring), the lease key, a padlock and a gear for the runtime. Every chapter draws them from here
// so each keeps one look, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette (look.cast in the plan)
// ---------------------------------------------------------------------------
export const CRIMSON = '#a01f3c';
export const CRIMSON_LIT = '#ef5b7e'; // crimson words and rims that must read on the dark
export const CRIMSON_TOP = '#d0365c';
export const PAPER = '#f4ecdc';
export const PAPER_SHADE = '#ddd0b6';
export const PAPER_LINE = '#cdbfa2';
export const INK_DARK = '#2a221d';
export const INK_SOFT = '#6f624f';
export const SLATE = '#6b7a90';
export const SLATE_LIT = '#9aa9bf';
export const GOLD = '#f2c14e';
export const OK = '#34d399'; // right
export const BAD = '#fb7185'; // trouble
export const PART = '#f5b544'; // partial
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';

export interface Role {
  name: string;
  color: string;
  lit: string;
}
export const RESEARCHER: Role = { name: 'researcher', color: '#1f9d9d', lit: '#4fd1cd' };
export const CODE_READER: Role = { name: 'code-reader', color: '#4a7fd0', lit: '#82acf2' };
export const VERIFIER: Role = { name: 'verifier', color: '#3fa65a', lit: '#72d68e' };
export const PUBLISHER: Role = { name: 'publisher', color: '#e0982a', lit: '#f6bd62' };
export const ROLES = [RESEARCHER, CODE_READER, VERIFIER, PUBLISHER];

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** progress of item i of n from one channel running 0..1 */
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = clamp(u);
  return `#${pa.map((v, k) => Math.round(v + (pb[k] - v) * c).toString(16).padStart(2, '0')).join('')}`;
};
/** a point on a quadratic arc from a to b, lifted by `lift` at the middle */
export const arc = (ax: number, ay: number, bx: number, by: number, lift: number, u: number): [number, number] => {
  const c = clamp(u);
  return [lerp(ax, bx, c), lerp(ay, by, c) - lift * 4 * c * (1 - c)];
};
/** rough width of UI text, in stage units */
export const textW = (s: string, size: number, mono = false): number => s.length * size * (mono ? 0.6 : 0.53);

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
  spacing,
  haloColor = HALO,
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
  spacing?: number;
  haloColor?: string;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      letterSpacing={spacing}
      style={halo ? { paintOrder: 'stroke', stroke: haloColor, strokeWidth: size * 0.22, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** A small dashed pill, for 'an example' and the like. */
export function Tag({
  x,
  y,
  text,
  color = DIM,
  size = 20,
  opacity = 1,
  anchor = 'middle',
  dashed = true,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  dashed?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const w = textW(text, size) + size * 1.2;
  const h = size * 1.6;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={HALO} fillOpacity={0.9} stroke={color} strokeWidth={1.6} strokeDasharray={dashed ? '5 4' : undefined} />
      <text x={x0 + w / 2} y={y + size * 0.35} fontSize={size} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={color}>
        {text}
      </text>
    </g>
  );
}

/** A solid pill with a word in it (status / resolution chips, limit chips). */
export function Chip({
  x,
  y,
  w,
  text,
  color,
  fill,
  size = 20,
  opacity = 1,
  h,
  textColor,
  weight = 700,
}: {
  x: number;
  y: number;
  w: number;
  text: string;
  color: string;
  fill?: string;
  size?: number;
  opacity?: number;
  h?: number;
  textColor?: string;
  weight?: number;
}) {
  if (opacity <= 0.01) return null;
  const hh = h ?? size * 1.65;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x - w / 2} y={y - hh / 2} width={w} height={hh} rx={hh / 2} fill={fill ?? color} fillOpacity={fill ? 1 : 0.18} stroke={color} strokeWidth={2} />
      <text x={x} y={y + size * 0.36} fontSize={size} fontFamily={UI} fontWeight={weight} textAnchor="middle" fill={textColor ?? color}>
        {text}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Shared gradients. Each chapter puts <CastDefs p=… /> once and passes the same p to the parts.
// ---------------------------------------------------------------------------
export function CastDefs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient id={`${p}-coord`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#d23a61" />
        <stop offset="0.55" stopColor={CRIMSON} />
        <stop offset="1" stopColor="#5e0f22" />
      </linearGradient>
      <linearGradient id={`${p}-paper`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#fbf5e9" />
        <stop offset="1" stopColor="#e6dac2" />
      </linearGradient>
      <radialGradient id={`${p}-glow`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${p}-crimson-glow`}>
        <stop offset="0" stopColor={CRIMSON_LIT} stopOpacity="0.5" />
        <stop offset="1" stopColor={CRIMSON_LIT} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff0b8" />
        <stop offset="0.5" stopColor={GOLD} />
        <stop offset="1" stopColor="#b9831f" />
      </linearGradient>
      <linearGradient id={`${p}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.04" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
      </linearGradient>
      <pattern id={`${p}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="8" height="8" fill={SLATE} fillOpacity="0.35" />
        <line x1="0" y1="0" x2="0" y2="8" stroke={SLATE_LIT} strokeWidth="3" strokeOpacity="0.75" />
      </pattern>
    </defs>
  );
}

/** A soft halo of light, from a radial gradient. */
export function Glow({ p, x, y, r, opacity = 1, crimson = false }: { p: string; x: number; y: number; r: number; opacity?: number; crimson?: boolean }) {
  if (opacity <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${p}-${crimson ? 'crimson-glow' : 'glow'})`} opacity={opacity} />;
}

/** five-pointed star path centred on (x, y) */
export function starPath(x: number, y: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

// ---------------------------------------------------------------------------
// The coordinator: a crimson rounded square with a small star on top.
// ---------------------------------------------------------------------------
export function Coordinator({
  p,
  x,
  y,
  size = 96,
  lit = 0,
  opacity = 1,
  dark = 0,
}: {
  p: string;
  x: number;
  y: number;
  size?: number;
  lit?: number;
  opacity?: number;
  dark?: number;
}) {
  if (opacity <= 0.01) return null;
  const s = size;
  const r = s * 0.22;
  return (
    <g opacity={Math.min(1, opacity)}>
      <Glow p={p} x={x} y={y} r={s * (1.0 + 0.5 * lit)} opacity={0.35 + 0.65 * lit} crimson />
      <rect x={x - s / 2 + 4} y={y - s / 2 + 8} width={s} height={s} rx={r} fill="#000" opacity={0.35} />
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={r} fill={`url(#${p}-coord)`} />
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={r} fill={`url(#${p}-sheen)`} />
      <rect x={x - s / 2 + 1.5} y={y - s / 2 + 1.5} width={s - 3} height={s - 3} rx={r - 1} fill="none" stroke={mixHex(CRIMSON_LIT, '#ffd5df', lit)} strokeWidth={2 + lit * 1.5} strokeOpacity={0.9} />
      {/* a simple face of lines: the lead agent's plan */}
      {[0, 1, 2].map((i) => (
        <rect key={i} x={x - s * 0.28} y={y - s * 0.12 + i * s * 0.16} width={s * (i === 2 ? 0.34 : 0.56)} height={s * 0.065} rx={s * 0.03} fill="#ffe3ea" opacity={0.75} />
      ))}
      <path d={starPath(x, y - s / 2 - s * 0.02, s * 0.2)} fill={GOLD} stroke="#7a4b10" strokeWidth={1.2} />
      {dark > 0.01 && <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={r} fill="#0b0f18" opacity={0.6 * dark} />}
    </g>
  );
}

// ---------------------------------------------------------------------------
// A specialist session: a rounded card with a round badge on its left edge.
// ---------------------------------------------------------------------------
export function SessionCard({
  x,
  y,
  w,
  h,
  role,
  lit = 0.5,
  opacity = 1,
  name,
  nameSize = 26,
  grey = 0,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  role: Role;
  lit?: number;
  opacity?: number;
  name?: string;
  nameSize?: number;
  grey?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const col = mixHex(role.color, '#4a505c', grey);
  const rim = mixHex(role.lit, '#7c8494', grey);
  const br = h * 0.36;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x + 3} y={y + 6} width={w} height={h} rx={h * 0.28} fill="#000" opacity={0.3} />
      <rect x={x} y={y} width={w} height={h} rx={h * 0.28} fill={col} fillOpacity={0.16 + 0.22 * lit} stroke={rim} strokeWidth={2 + lit} strokeOpacity={0.55 + 0.45 * lit} />
      <circle cx={x} cy={y + h / 2} r={br} fill={col} stroke={rim} strokeWidth={2} />
      <circle cx={x - br * 0.25} cy={y + h / 2 - br * 0.3} r={br * 0.35} fill="#ffffff" opacity={0.25} />
      <Txt x={x + br + 14} y={y + h / 2 + nameSize * 0.36} size={nameSize} anchor="start" color={mixHex(rim, '#ffffff', 0.25)} halo={false}>
        {name ?? role.name}
      </Txt>
      {children}
    </g>
  );
}

// ---------------------------------------------------------------------------
// A work item: a small paper tab with its id.
// ---------------------------------------------------------------------------
export function ItemTab({
  x,
  y,
  id,
  w = 64,
  h = 40,
  opacity = 1,
  ring,
  dim = 0,
  fill = PAPER,
}: {
  x: number;
  y: number;
  id: string;
  w?: number;
  h?: number;
  opacity?: number;
  ring?: string;
  dim?: number;
  fill?: string;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x - w / 2 + 2} y={y - h / 2 + 4} width={w} height={h} rx={8} fill="#000" opacity={0.3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8} fill={fill} stroke={ring ?? PAPER_SHADE} strokeWidth={ring ? 3 : 1.5} />
      <text x={x} y={y + h * 0.2} fontSize={h * 0.55} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={INK_DARK}>
        {id}
      </text>
      {dim > 0.01 && <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8} fill="#0b0f18" opacity={0.55 * dim} />}
    </g>
  );
}

// ---------------------------------------------------------------------------
// A report: an envelope with a one-word stamp.
// ---------------------------------------------------------------------------
export type Stamp = 'COMPLETE' | 'PARTIAL' | 'FAILED' | '';
export const stampColor = (s: Stamp): string => (s === 'COMPLETE' ? OK : s === 'PARTIAL' ? PART : s === 'FAILED' ? BAD : SLATE_LIT);

export function Envelope({
  x,
  y,
  w = 74,
  stamp = '',
  stampIn = 1,
  opacity = 1,
  tint,
}: {
  x: number;
  y: number;
  w?: number;
  stamp?: Stamp;
  stampIn?: number;
  opacity?: number;
  tint?: string;
}) {
  if (opacity <= 0.01) return null;
  const h = w * 0.66;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const sc = stampColor(stamp);
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x0 + 2} y={y0 + 4} width={w} height={h} rx={5} fill="#000" opacity={0.3} />
      <rect x={x0} y={y0} width={w} height={h} rx={5} fill={PAPER} stroke={tint ?? PAPER_SHADE} strokeWidth={tint ? 3 : 1.5} />
      <path d={`M${x0 + 3},${y0 + 3} L${x},${y0 + h * 0.55} L${x0 + w - 3},${y0 + 3}`} fill="none" stroke={INK_SOFT} strokeWidth={1.6} />
      {stamp && stampIn > 0.01 && (
        <g transform={`translate(${x} ${y + h * 0.05}) rotate(-12) scale(${lerp(1.6, 1, clamp(stampIn))})`} opacity={clamp(stampIn * 1.5)}>
          <rect x={-w * 0.62} y={-13} width={w * 1.24} height={26} rx={4} fill={HALO} fillOpacity={0.85} stroke={sc} strokeWidth={2.5} />
          <text x={0} y={7} fontSize={19} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={sc} letterSpacing={0.5}>
            {stamp}
          </text>
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------
export function CheckMark({ x, y, s = 20, color = OK, opacity = 1, width = 4 }: { x: number; y: number; s?: number; color?: string; opacity?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  return <path d={`M${x - s * 0.5},${y} L${x - s * 0.12},${y + s * 0.4} L${x + s * 0.55},${y - s * 0.45}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" opacity={opacity} />;
}
export function CrossMark({ x, y, s = 20, color = BAD, opacity = 1, width = 4 }: { x: number; y: number; s?: number; color?: string; opacity?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  const h = s * 0.45;
  return (
    <path d={`M${x - h},${y - h} L${x + h},${y + h} M${x + h},${y - h} L${x - h},${y + h}`} stroke={color} strokeWidth={width} strokeLinecap="round" opacity={opacity} />
  );
}

/** A padlock; `open` lifts the shackle. */
export function Padlock({ x, y, s = 60, open = 0, color = '#e6edf6', opacity = 1, fillOpacity = 0.18 }: { x: number; y: number; s?: number; open?: number; color?: string; opacity?: number; fillOpacity?: number }) {
  if (opacity <= 0.01) return null;
  const bw = s;
  const bh = s * 0.78;
  const sw = s * 0.62;
  const lift = open * s * 0.35;
  const rot = open * -28;
  return (
    <g opacity={Math.min(1, opacity)}>
      <g transform={`translate(0 ${-lift}) rotate(${rot} ${x + sw / 2} ${y - bh * 0.1})`}>
        <path d={`M${x - sw / 2},${y} L${x - sw / 2},${y - s * 0.32} A${sw / 2},${sw / 2} 0 0 1 ${x + sw / 2},${y - s * 0.32} L${x + sw / 2},${y}`} fill="none" stroke={color} strokeWidth={s * 0.11} strokeLinecap="round" />
      </g>
      <rect x={x - bw / 2} y={y - s * 0.05} width={bw} height={bh} rx={s * 0.12} fill={color} fillOpacity={fillOpacity} stroke={color} strokeWidth={s * 0.06} />
      <circle cx={x} cy={y + bh * 0.33} r={s * 0.09} fill={color} />
      <rect x={x - s * 0.035} y={y + bh * 0.33} width={s * 0.07} height={bh * 0.3} fill={color} />
    </g>
  );
}

/** A gear, for the runtime. */
export function Gear({ x, y, r = 24, rot = 0, color = SLATE_LIT, opacity = 1 }: { x: number; y: number; r?: number; rot?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const teeth = 8;
  const pts: string[] = [];
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const rr = i % 4 < 2 ? r : r * 0.78;
    pts.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`);
  }
  return (
    <g opacity={Math.min(1, opacity)} transform={`rotate(${rot} ${x} ${y})`}>
      <path d={`M${pts.join('L')}Z`} fill={color} fillOpacity={0.3} stroke={color} strokeWidth={2.2} strokeLinejoin="round" />
      <circle cx={x} cy={y} r={r * 0.32} fill="none" stroke={color} strokeWidth={2.2} />
    </g>
  );
}

/** The lease key, gold. */
export function Key({ p, x, y, s = 1, rot = 0, opacity = 1 }: { p: string; x: number; y: number; s?: number; rot?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <circle cx={0} cy={0} r={34} fill={GOLD} opacity={0.18} />
      <circle cx={-14} cy={0} r={13} fill={`url(#${p}-gold)`} stroke="#8a5d12" strokeWidth={1.5} />
      <circle cx={-14} cy={0} r={5} fill="#3a2a10" />
      <path d="M-2,-4 L30,-4 L30,0 L34,0 L34,8 L28,8 L28,4 L22,4 L22,9 L16,9 L16,4 L-2,4 Z" fill={`url(#${p}-gold)`} stroke="#8a5d12" strokeWidth={1.2} />
    </g>
  );
}

/** The spawn guard: a dashed ring with a little plug where it attaches. */
export function GuardRing({
  x,
  y,
  r,
  turn = 0,
  opacity = 1,
  draw = 1,
  solid = 0,
  color = '#c9b8ff',
  plug = 1,
}: {
  x: number;
  y: number;
  r: number;
  turn?: number;
  opacity?: number;
  draw?: number;
  solid?: number;
  color?: string;
  plug?: number;
}) {
  if (opacity <= 0.01) return null;
  const C = 2 * Math.PI * r;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r} fill={color} fillOpacity={0.05} />
      <circle cx={x} cy={y} r={r + 9} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={10} strokeDasharray={`${C * draw} ${C}`} transform={`rotate(-90 ${x} ${y})`} />
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeDasharray={solid > 0.5 ? undefined : `${18} ${12}`}
        strokeDashoffset={-turn}
        opacity={draw >= 1 ? 1 : 0}
      />
      {draw < 1 && <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={5} strokeDasharray={`${C * draw} ${C}`} transform={`rotate(-90 ${x} ${y})`} />}
      {plug > 0.01 && (
        <g opacity={plug} transform={`translate(${x} ${y - r})`}>
          <line x1={0} y1={-6} x2={0} y2={-26} stroke={color} strokeWidth={4} />
          <rect x={-12} y={-44} width={24} height={20} rx={4} fill={HALO} stroke={color} strokeWidth={3} />
          <line x1={-5} y1={-44} x2={-5} y2={-54} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
          <line x1={5} y1={-44} x2={5} y2={-54} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}
export const GUARD = '#c9b8ff';

/** A warm-white board card with ruled lines; rows are drawn by the chapter. */
export function PaperCard({ p, x, y, w, h, opacity = 1, rx = 16 }: { p: string; x: number; y: number; w: number; h: number; opacity?: number; rx?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x + 6} y={y + 12} width={w} height={h} rx={rx} fill="#000" opacity={0.4} />
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={`url(#${p}-paper)`} />
      <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={rx - 1} fill="none" stroke="#fffaf0" strokeWidth={2} strokeOpacity={0.8} />
    </g>
  );
}

/** A miniature board: a small paper card with a few ruled rows (for re-injection and look-backs). */
export function MiniBoard({
  p,
  x,
  y,
  w,
  h,
  rows = 5,
  opacity = 1,
  done = [],
}: {
  p: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rows?: number;
  opacity?: number;
  done?: number[];
}) {
  if (opacity <= 0.01) return null;
  const top = h * 0.2;
  const rh = (h - top - h * 0.08) / rows;
  return (
    <g opacity={Math.min(1, opacity)}>
      <PaperCard p={p} x={x} y={y} w={w} h={h} rx={Math.min(10, h * 0.12)} />
      <rect x={x + w * 0.08} y={y + h * 0.07} width={w * 0.4} height={h * 0.07} rx={2} fill={INK_SOFT} opacity={0.7} />
      {Array.from({ length: rows }, (_, i) => (
        <g key={i}>
          <line x1={x + w * 0.06} x2={x + w * 0.94} y1={y + top + i * rh} y2={y + top + i * rh} stroke={PAPER_SHADE} strokeWidth={1} />
          <rect x={x + w * 0.08} y={y + top + i * rh + rh * 0.32} width={w * (0.36 + ((i * 37) % 20) / 100)} height={Math.max(2, rh * 0.32)} rx={1.5} fill={INK_SOFT} opacity={0.55} />
          {done.includes(i) && <circle cx={x + w * 0.86} cy={y + top + i * rh + rh * 0.5} r={Math.max(2.5, rh * 0.24)} fill="#2f9d63" />}
        </g>
      ))}
    </g>
  );
}

/** A file card (for chapter 4): a paper sheet with a folded corner and its name under it. */
export function filePath(x: number, y: number, w: number, h: number, notch = 0): string {
  const f = Math.min(w, h) * 0.28;
  // notch: a small tab cut into the bottom edge, so different files have different shapes
  const n = notch;
  return [
    `M${x},${y}`,
    `L${x + w - f},${y}`,
    `L${x + w},${y + f}`,
    `L${x + w},${y + h}`,
    n > 0 ? `L${x + w * 0.62},${y + h} L${x + w * 0.62},${y + h - n} L${x + w * 0.38},${y + h - n} L${x + w * 0.38},${y + h}` : '',
    `L${x},${y + h}`,
    'Z',
  ].join(' ');
}

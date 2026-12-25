// Electric Internals: the recurring cast. The tape (a strip of thick slate-blue cells with a glowing
// write head), the amber bookmark flag, the coral producer, the teal reader with its playhead, and the
// small marks (stamps, ticks, crosses) every chapter shares. Each chapter draws them from here so the
// same thing keeps one shape, one name and one colour across the book.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette (look.cast in the plan)
// ---------------------------------------------------------------------------
export const TAPE = '#41607f';
export const TAPE_LIT = '#8db4dc';
export const TAPE_DEEP = '#16253a';
export const TAPE_RAIL = '#0b1420';
export const BOOK = '#e0a338'; // the bookmark: amber
export const PROD = '#d9604c'; // the producer: coral
export const PROD_LIT = '#f28b74';
export const READ = '#2a9d8f'; // the reader: teal
export const READ_LIT = '#45d0bd';
export const TROUBLE = '#fb7185';
export const RIGHT = '#34d399';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const DARK = '#0b1020';

/** Entity colours for typed cells (chapters 3 and 4). */
export const ENT = {
  user: '#6fa8ff',
  message: '#9bdc6a',
  reaction: '#f59e5b',
} as const;
export type Ent = keyof typeof ENT;

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const hash = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Opacity of something that comes in with `a` (0..1) and leaves with `b` (0..1). */
export const vis = (a: number, b = 0): number => clamp(a) * (1 - clamp(b));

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
  halo?: boolean;
  italic?: boolean;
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
      fontStyle={italic ? 'italic' : undefined}
      opacity={opacity}
      style={
        halo
          ? { paintOrder: 'stroke', stroke: '#070a12', strokeWidth: Math.max(4, size * 0.16), strokeLinejoin: 'round' }
          : undefined
      }
    >
      {children}
    </text>
  );
}

/** One label over several lines. */
export function Lines({
  x,
  y,
  lines,
  size = 26,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  lh = 1.22,
}: {
  x: number;
  y: number;
  lines: string[];
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  lh?: number;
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
      fontFamily={UI}
      opacity={opacity}
      style={{ paintOrder: 'stroke', stroke: '#070a12', strokeWidth: Math.max(4, size * 0.16), strokeLinejoin: 'round' }}
    >
      {lines.map((l, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : size * lh}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

// ---------------------------------------------------------------------------
// Gradients every chapter needs. `id` must be unique per book and chapter.
// ---------------------------------------------------------------------------
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
        <stop offset="0.22" stopColor="#fff" stopOpacity="0.06" />
        <stop offset="0.7" stopColor="#000" stopOpacity="0.05" />
        <stop offset="1" stopColor="#000" stopOpacity="0.38" />
      </linearGradient>
      <radialGradient id={`${id}-head`}>
        <stop offset="0" stopColor="#e9f4ff" stopOpacity="0.95" />
        <stop offset="0.3" stopColor={TAPE_LIT} stopOpacity="0.55" />
        <stop offset="1" stopColor={TAPE_LIT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-pool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={TAPE} stopOpacity="0.28" />
        <stop offset="1" stopColor={TAPE} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0.2" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}

// ---------------------------------------------------------------------------
// One cell of the tape: a thick tile with a lit top edge and texture made of
// word marks. `tint` recolours it (typed cells), `lit` washes it with
// `litColor`, `marks` draws the little word strokes.
// ---------------------------------------------------------------------------
export function Cell({
  id,
  x,
  y,
  w,
  h,
  tint = TAPE,
  rim = TAPE_LIT,
  lit = 0,
  litColor = READ_LIT,
  opacity = 1,
  marks = true,
  seed = 0,
  dashed = false,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tint?: string;
  rim?: string;
  lit?: number;
  litColor?: string;
  opacity?: number;
  marks?: boolean;
  seed?: number;
  dashed?: boolean;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const r = Math.min(12, w * 0.14);
  const depth = Math.max(4, h * 0.07);
  const rows = h > 70 ? 3 : 2;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      {!dashed && <rect x={0} y={depth} width={w} height={h} rx={r} fill={TAPE_DEEP} />}
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        rx={r}
        fill={tint}
        fillOpacity={dashed ? 0.35 : 1}
        stroke={rim}
        strokeOpacity={dashed ? 1 : 0.6}
        strokeWidth={dashed ? 3 : 1.5}
        strokeDasharray={dashed ? '9 7' : undefined}
      />
      {!dashed && <rect x={0} y={0} width={w} height={h} rx={r} fill={`url(#${id}-shade)`} />}
      {lit > 0.01 && <rect x={0} y={0} width={w} height={h} rx={r} fill={litColor} opacity={lit * 0.55} />}
      {marks &&
        Array.from({ length: rows }, (_, row) => {
          const yy = h * (0.26 + (row * 0.48) / Math.max(1, rows - 1));
          const a = 0.28 + hash(seed, row) * 0.3;
          const b = 0.2 + hash(seed + 7, row) * 0.25;
          const pad = w * 0.14;
          const span = w - pad * 2;
          const w1 = span * a;
          const w2 = Math.max(4, span * b);
          return (
            <g key={row} fill="#fff" opacity={0.2}>
              <rect x={pad} y={yy - 3} width={w1} height={6} rx={3} />
              <rect x={pad + w1 + 6} y={yy - 3} width={Math.min(w2, span - w1 - 6)} height={6} rx={3} />
            </g>
          );
        })}
      {children}
    </g>
  );
}

/** The dark strip the cells sit in, from x0 to x1. */
export function Rail({ x0, x1, y, h, opacity = 1, stroke = TAPE }: { x0: number; x1: number; y: number; h: number; opacity?: number; stroke?: string }) {
  if (opacity <= 0.01 || x1 <= x0) return null;
  return (
    <rect
      x={x0}
      y={y - h / 2}
      width={x1 - x0}
      height={h}
      rx={Math.min(18, h / 2)}
      fill={TAPE_RAIL}
      fillOpacity={0.92}
      stroke={stroke}
      strokeWidth={2.5}
      opacity={opacity}
    />
  );
}

/** A soft highlight that slides along the tape (phase 0..1). */
export function Shine({ id, x0, x1, y, h, phase, opacity = 1 }: { id: string; x0: number; x1: number; y: number; h: number; phase: number; opacity?: number }) {
  if (opacity <= 0.01 || x1 - x0 < 60) return null;
  const w = 160;
  const cx = lerp(x0 - w, x1, phase - Math.floor(phase));
  const a = Math.max(x0, cx);
  const b = Math.min(x1, cx + w);
  if (b <= a) return null;
  return <rect x={a} y={y - h / 2} width={b - a} height={h} fill={`url(#${id}-shine)`} opacity={opacity} rx={8} />;
}

/** The glowing write head at x. */
export function Head({ id, x, y, h, pulse = 0.5, opacity = 1, color = TAPE_LIT }: { id: string; x: number; y: number; h: number; pulse?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const r = h * (0.75 + 0.12 * pulse);
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y} rx={r * 0.7} ry={r} fill={`url(#${id}-head)`} />
      <line x1={x} y1={y - h / 2 - 6} x2={x} y2={y + h / 2 + 6} stroke="#eaf4ff" strokeWidth={4} strokeLinecap="round" opacity={0.75 + 0.25 * pulse} />
      <line x1={x} y1={y - h / 2 - 6} x2={x} y2={y + h / 2 + 6} stroke={color} strokeWidth={10} strokeLinecap="round" opacity={0.25} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// A rounded box with shading: the producer (coral), the reader (teal), the
// client, agents… `dark` (0..1) switches it off.
// ---------------------------------------------------------------------------
export function Box({
  x,
  y,
  w,
  h,
  color,
  label,
  size = 30,
  dark = 0,
  opacity = 1,
  id,
  sub,
  subSize = 22,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  label?: ReactNode;
  size?: number;
  dark?: number;
  opacity?: number;
  id: string;
  sub?: ReactNode;
  subSize?: number;
}) {
  if (opacity <= 0.01) return null;
  const on = 1 - clamp(dark);
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2 + 7} width={w} height={h} rx={18} fill="#05070c" opacity={0.55} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill="#2a2f3a" stroke="#4b5566" strokeWidth={2} />
      <g opacity={on}>
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill={color} />
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill={`url(#${id}-shade)`} />
        <rect x={x - w / 2 + 1.5} y={y - h / 2 + 1.5} width={w - 3} height={h - 3} rx={17} fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={1.5} />
      </g>
      {label != null && (
        <text
          x={x}
          y={y + (sub ? -4 : size * 0.35)}
          fontSize={size}
          fontWeight={700}
          fontFamily={UI}
          textAnchor="middle"
          fill={on > 0.5 ? DARK : '#9aa3b2'}
        >
          {label}
        </text>
      )}
      {sub != null && (
        <text x={x} y={y + subSize + 4} fontSize={subSize} fontWeight={600} fontFamily={UI} textAnchor="middle" fill={on > 0.5 ? DARK : '#9aa3b2'} opacity={0.85}>
          {sub}
        </text>
      )}
    </g>
  );
}

/** The reader's playhead: teal corner brackets around a cell. */
export function Playhead({ x, y, w, h, color = READ_LIT, opacity = 1, glow = 0 }: { x: number; y: number; w: number; h: number; color?: string; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const p = 9;
  const c = Math.min(26, w * 0.3);
  const x0 = x - p;
  const y0 = y - p;
  const x1 = x + w + p;
  const y1 = y + h + p;
  const d = `M${x0} ${y0 + c}V${y0}H${x0 + c}M${x1 - c} ${y0}H${x1}V${y0 + c}M${x1} ${y1 - c}V${y1}H${x1 - c}M${x0 + c} ${y1}H${x0}V${y1 - c}`;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={10} fill={color} opacity={0.18 * glow} />}
      <path d={d} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** The bookmark: a tall amber flag on the line between two cells. */
export function Flag({
  x,
  yBase,
  height = 92,
  label,
  opacity = 1,
  rise = 1,
  color = BOOK,
  size = 32,
}: {
  x: number;
  yBase: number;
  height?: number;
  label?: string;
  opacity?: number;
  rise?: number;
  color?: string;
  size?: number;
}) {
  if (opacity <= 0.01 || rise <= 0.01) return null;
  const top = yBase - height * rise;
  const fw = label ? Math.max(58, label.length * size * 0.66 + 22) : 46;
  return (
    <g opacity={opacity}>
      <line x1={x} y1={yBase + 14} x2={x} y2={top} stroke={color} strokeWidth={5} strokeLinecap="round" />
      <circle cx={x} cy={yBase + 14} r={6} fill={color} />
      <path d={`M${x} ${top}h${fw}l-12 ${22}l12 ${22}h${-fw}z`} fill={color} />
      <path d={`M${x} ${top}h${fw}l-12 ${22}l12 ${22}h${-fw}z`} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={1.5} />
      {label && (
        <text x={x + (fw - 12) / 2 + 2} y={top + 22 + size * 0.34} fontSize={size} fontWeight={800} fontFamily={MONO} textAnchor="middle" fill={DARK}>
          {label}
        </text>
      )}
    </g>
  );
}

/** A word stamped on with a frame; `p` 0..1 drives the stamp-in. */
export function Stamp({
  x,
  y,
  text,
  color = TROUBLE,
  p,
  size = 56,
  rotate = -6,
  opacity = 1,
  mono = false,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  p: number;
  size?: number;
  rotate?: number;
  opacity?: number;
  mono?: boolean;
}) {
  if (p <= 0.01 || opacity <= 0.01) return null;
  const k = 1 + (1 - clamp(p)) * 0.8;
  const w = text.length * size * (mono ? 0.62 : 0.56) + size * 0.8;
  const h = size * 1.35;
  return (
    <g transform={`translate(${x},${y}) rotate(${rotate}) scale(${k})`} opacity={clamp(p * 1.6) * opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill="#0a0d14" fillOpacity={0.78} stroke={color} strokeWidth={5} />
      <text x={0} y={size * 0.35} fontSize={size} fontWeight={800} fontFamily={mono ? MONO : UI} textAnchor="middle" fill={color} letterSpacing={mono ? 0 : 1}>
        {text}
      </text>
    </g>
  );
}

/** A big red cross, drawn stroke by stroke. */
export function Cross({ x, y, r, p, opacity = 1, color = TROUBLE }: { x: number; y: number; r: number; p: number; opacity?: number; color?: string }) {
  if (p <= 0 || opacity <= 0.01) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  return (
    <g opacity={opacity} stroke={color} strokeWidth={Math.max(5, r * 0.22)} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** A green tick. */
export function Tick({ x, y, r, p, opacity = 1, color = RIGHT }: { x: number; y: number; r: number; p: number; opacity?: number; color?: string }) {
  if (p <= 0 || opacity <= 0.01) return null;
  const d = `M${x - r * 0.75} ${y}l${r * 0.5} ${r * 0.5}l${r} ${-r * 1.1}`;
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={Math.max(5, r * 0.3)}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      strokeDasharray={`${clamp(p)} 1`}
      opacity={opacity}
    />
  );
}

/** A line that draws itself from (x1,y1) to (x2,y2). */
export function DrawLine({
  x1,
  y1,
  x2,
  y2,
  p,
  color,
  width = 4,
  opacity = 1,
  dash,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  p: number;
  color: string;
  width?: number;
  opacity?: number;
  dash?: string;
}) {
  if (p <= 0.01 || opacity <= 0.01) return null;
  return (
    <line
      x1={x1}
      y1={y1}
      x2={lerp(x1, x2, clamp(p))}
      y2={lerp(y1, y2, clamp(p))}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={dash}
      opacity={opacity}
    />
  );
}

/** A small "example" tag, readable, muted. */
export function ExampleTag({ x, y, text = 'an example', anchor = 'middle', opacity = 1 }: { x: number; y: number; text?: string; anchor?: 'start' | 'middle' | 'end'; opacity?: number }) {
  return (
    <Txt x={x} y={y} size={22} color={DIM} anchor={anchor} weight={500} italic opacity={opacity}>
      {text}
    </Txt>
  );
}

/** A deep pool of light behind the hero, so the stage never looks empty. */
export function Pool({ id, x, y, rx, ry, opacity = 1 }: { id: string; x: number; y: number; rx: number; ry: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id}-pool)`} opacity={opacity} />;
}

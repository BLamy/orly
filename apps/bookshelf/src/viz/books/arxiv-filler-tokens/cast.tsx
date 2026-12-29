// Reading Between the Dots — the recurring cast: the dot row, the question card, the answer slot, the amber number
// chip, the teal lens and the attention arrow, plus small helpers every chapter shares.
import { interpolateRgb } from 'd3';
import type { ReactElement, ReactNode } from 'react';
import { colors } from '../../core';

// ── palette (plan look.cast) ────────────────────────────────────────────
export const VIOLET = '#6a3f9e'; // hidden work: the dots
export const VIOLET_HI = '#9d6fe0';
export const VIOLET_INK = '#c3a6f5'; // violet text on the dark
export const BLUE = '#2f6fb5'; // the question card
export const BLUE_HI = '#5b97de';
export const GREEN = '#2e9e6b'; // the answer slot, a right result
export const GREEN_HI = '#3fd18f';
export const AMBER = '#e0a21a'; // a number
export const AMBER_HI = '#fbbf24';
export const TEALC = '#1fa7a1'; // reading it: the lens
export const TEAL_HI = '#3ee0d6';
export const ARROW = '#a58ad6'; // attention
export const RED = '#fb7185'; // something breaks
export const GREY = '#6b7487'; // "no dots", off, inert
export const GREY_HI = '#9aa3b5';
export const INK = colors.TEXT;
export const SOFT = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ── maths helpers ──────────────────────────────────────────────────────
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const mix = (a: string, b: string, u: number): string => interpolateRgb(a, b)(clamp01(u));
/** progress of item i of n, when one channel p runs 0→1 over all of them */
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp01(p * (n - 1 + spread) - i) / 1;
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** quadratic Bézier point */
export const qpt = (
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  t: number,
): [number, number] => {
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const c = t * t;
  return [a * x1 + b * cx + c * x2, a * y1 + b * cy + c * y2];
};

// ── gradients: one block per chapter, ids prefixed by the chapter ────────
export function CastDefs({ id }: { id: string }): ReactElement {
  return (
    <defs>
      <radialGradient id={`${id}-dot`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#c9a8ff" />
        <stop offset="0.45" stopColor={VIOLET_HI} />
        <stop offset="1" stopColor="#3b1f63" />
      </radialGradient>
      <radialGradient id={`${id}-dotGrey`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#aeb6c6" />
        <stop offset="0.5" stopColor="#6f788b" />
        <stop offset="1" stopColor="#2c3240" />
      </radialGradient>
      <radialGradient id={`${id}-core`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#21123a" />
        <stop offset="0.8" stopColor="#170c2a" />
        <stop offset="1" stopColor="#3b1f63" />
      </radialGradient>
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={VIOLET_HI} stopOpacity="0.55" />
        <stop offset="0.55" stopColor={VIOLET} stopOpacity="0.18" />
        <stop offset="1" stopColor={VIOLET} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-tglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={TEAL_HI} stopOpacity="0.4" />
        <stop offset="1" stopColor={TEALC} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-gglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GREEN_HI} stopOpacity="0.5" />
        <stop offset="1" stopColor={GREEN} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-aglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={AMBER_HI} stopOpacity="0.55" />
        <stop offset="1" stopColor={AMBER} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glass`} cx="0.38" cy="0.34" r="0.8">
        <stop offset="0" stopColor={TEAL_HI} stopOpacity="0.2" />
        <stop offset="1" stopColor={TEALC} stopOpacity="0.05" />
      </radialGradient>
      <linearGradient id={`${id}-q`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3f84cf" />
        <stop offset="1" stopColor="#1f4f86" />
      </linearGradient>
      <linearGradient id={`${id}-ans`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#38b97e" />
        <stop offset="1" stopColor="#1d6e4a" />
      </linearGradient>
      <linearGradient id={`${id}-chip`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffc94a" />
        <stop offset="1" stopColor="#c4860c" />
      </linearGradient>
      <linearGradient id={`${id}-vbar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#a678ea" />
        <stop offset="1" stopColor="#4d2b80" />
      </linearGradient>
      <linearGradient id={`${id}-gbar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8a93a6" />
        <stop offset="1" stopColor="#424a5a" />
      </linearGradient>
      <linearGradient id={`${id}-tbar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4fe6dc" />
        <stop offset="1" stopColor="#137a75" />
      </linearGradient>
      <linearGradient id={`${id}-rbar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff9aa9" />
        <stop offset="1" stopColor="#a83a4c" />
      </linearGradient>
      <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5a6273" />
        <stop offset="1" stopColor="#323846" />
      </linearGradient>
    </defs>
  );
}

// ── text ───────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  children,
  size = 26,
  color = INK,
  anchor = 'middle',
  op = 1,
  weight = 500,
  font = UI,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  op?: number;
  weight?: number;
  font?: string;
  italic?: boolean;
}): ReactElement | null {
  if (op <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={clamp01(op)}
      textAnchor={anchor}
      dominantBaseline="middle"
      fontFamily={font}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : 'normal'}
    >
      {children}
    </text>
  );
}

/** the small grey tag for anything the book made up */
export function ExampleTag({
  x,
  y,
  text = 'an example',
  op = 1,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  text?: string;
  op?: number;
  anchor?: 'start' | 'middle' | 'end';
}): ReactElement | null {
  return (
    <Label x={x} y={y} size={21} color={SOFT} op={op} anchor={anchor} italic weight={400}>
      {text}
    </Label>
  );
}

// ── the dot ────────────────────────────────────────────────────────────
const TICKS: number[][] = Array.from({ length: 12 }, (_, s) =>
  Array.from({ length: 5 }, (_, k) => 0.35 + 0.6 * Math.abs(Math.sin(s * 12.9898 + k * 78.233) * 0.999)),
);

/**
 * One dot of the row. `lit` turns it from inert grey to working violet, `open` cuts it open to show its hidden
 * state (a short column of marks: numbers, not words), `hollow` empties it to a ring.
 */
export function Dot({
  id,
  x,
  y,
  r,
  lit = 1,
  open = 0,
  glow = 0,
  hollow = 0,
  op = 1,
  seed = 0,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  lit?: number;
  open?: number;
  glow?: number;
  hollow?: number;
  op?: number;
  seed?: number;
}): ReactElement | null {
  if (op <= 0.003 || r <= 0.5) return null;
  const fill = 1 - clamp01(hollow);
  const ticks = TICKS[seed % TICKS.length];
  const cr = r * 0.74 * clamp01(open);
  return (
    <g opacity={clamp01(op)}>
      {glow > 0.01 && <circle cx={x} cy={y} r={r * 2.1} fill={`url(#${id}-glow)`} opacity={clamp01(glow)} />}
      {fill > 0.01 && lit < 0.99 && (
        <circle cx={x} cy={y} r={r} fill={`url(#${id}-dotGrey)`} opacity={fill * (1 - clamp01(lit))} />
      )}
      {fill > 0.01 && lit > 0.01 && <circle cx={x} cy={y} r={r} fill={`url(#${id}-dot)`} opacity={fill * clamp01(lit)} />}
      <circle
        cx={x}
        cy={y}
        r={r - 1}
        fill="none"
        stroke={mix('#9aa3b5', '#d6c2ff', lit)}
        strokeOpacity={0.35 + 0.5 * clamp01(hollow)}
        strokeWidth={hollow > 0.5 ? 3 : 1.5}
      />
      {fill > 0.01 && (
        <ellipse
          cx={x - r * 0.32}
          cy={y - r * 0.4}
          rx={r * 0.32}
          ry={r * 0.18}
          fill="#fff"
          opacity={0.22 * fill}
          transform={`rotate(-30 ${x - r * 0.32} ${y - r * 0.4})`}
        />
      )}
      {cr > 1 && (
        <g>
          <circle cx={x} cy={y} r={cr} fill={`url(#${id}-core)`} stroke="#d6c2ff" strokeOpacity={0.5} strokeWidth={1.2} />
          <circle cx={x} cy={y} r={cr * 0.9} fill={`url(#${id}-glow)`} opacity={0.9} />
          {ticks.map((len, k) => {
            const yy = y + (k - 2) * cr * 0.3;
            const w = cr * 1.1 * len;
            return (
              <line
                key={k}
                x1={x - w / 2}
                x2={x + w / 2}
                y1={yy}
                y2={yy}
                stroke="#e2d3ff"
                strokeOpacity={0.75 * clamp01(open * 1.5 - 0.5)}
                strokeWidth={Math.max(1, cr * 0.1)}
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}
    </g>
  );
}

// ── question card and answer slot ──────────────────────────────────────
export function QuestionCard({
  id,
  x,
  y,
  w,
  h,
  lines,
  size = 24,
  op = 1,
  textOp = 1,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
  size?: number;
  op?: number;
  textOp?: number;
}): ReactElement | null {
  if (op <= 0.003) return null;
  const lh = size * 1.22;
  return (
    <g opacity={clamp01(op)}>
      <rect x={x - w / 2 + 3} y={y - h / 2 + 7} width={w} height={h} rx={16} fill="#000" opacity={0.3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={16} fill={`url(#${id}-q)`} />
      <rect
        x={x - w / 2 + 1}
        y={y - h / 2 + 1}
        width={w - 2}
        height={h - 2}
        rx={15}
        fill="none"
        stroke="#9cc6f5"
        strokeOpacity={0.5}
        strokeWidth={1.5}
      />
      {lines.map((ln, i) => (
        <text
          key={i}
          x={x}
          y={y + (i - (lines.length - 1) / 2) * lh}
          fontSize={size}
          fill="#f4f8ff"
          opacity={clamp01(textOp)}
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily={UI}
          fontWeight={600}
        >
          {ln}
        </text>
      ))}
    </g>
  );
}

export function AnswerSlot({
  id,
  x,
  y,
  w,
  h,
  value = '',
  fill = 0,
  op = 1,
  size = 60,
  empty = 'Answer:',
  emptySize = 26,
  bad = 0,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  value?: string;
  fill?: number;
  op?: number;
  size?: number;
  empty?: string;
  emptySize?: number;
  bad?: number;
}): ReactElement | null {
  if (op <= 0.003) return null;
  const f = clamp01(fill);
  const edge = mix(GREEN_HI, RED, bad);
  return (
    <g opacity={clamp01(op)}>
      {f > 0.01 && <circle cx={x} cy={y} r={Math.max(w, h) * 0.85} fill={`url(#${id}-gglow)`} opacity={f * 0.6 * (1 - bad)} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={16} fill="#0f2a20" stroke={edge} strokeWidth={2.5} />
      {f > 0.01 && (
        <rect
          x={x - w / 2}
          y={y - h / 2}
          width={w}
          height={h}
          rx={16}
          fill={bad > 0.5 ? `url(#${id}-rbar)` : `url(#${id}-ans)`}
          opacity={f}
        />
      )}
      {f < 0.99 && (
        <text
          x={x}
          y={y}
          fontSize={emptySize}
          fill={GREEN_HI}
          opacity={1 - f}
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily={UI}
          fontWeight={600}
        >
          {empty}
        </text>
      )}
      {f > 0.01 && (
        <text
          x={x}
          y={y + 2}
          fontSize={size}
          fill="#f2fff8"
          opacity={f}
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily={UI}
          fontWeight={800}
        >
          {value}
        </text>
      )}
    </g>
  );
}

// ── the amber number chip ───────────────────────────────────────────────
export function Chip({
  id,
  x,
  y,
  text,
  size = 40,
  op = 1,
  scale = 1,
  color,
  textOp = 1,
}: {
  id: string;
  x: number;
  y: number;
  text: string;
  size?: number;
  op?: number;
  scale?: number;
  color?: string;
  textOp?: number;
}): ReactElement | null {
  if (op <= 0.003 || scale <= 0.01) return null;
  const w = text.length * size * 0.62 + size * 0.7;
  const h = size * 1.3;
  return (
    <g opacity={clamp01(op)} transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-w / 2 + 2} y={-h / 2 + 4} width={w} height={h} rx={h * 0.3} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h * 0.3} fill={color ?? `url(#${id}-chip)`} />
      <rect
        x={-w / 2 + 1}
        y={-h / 2 + 1}
        width={w - 2}
        height={h - 2}
        rx={h * 0.3 - 1}
        fill="none"
        stroke="#fff3c4"
        strokeOpacity={0.55}
        strokeWidth={1.2}
      />
      <text
        x={0}
        y={2}
        fontSize={size}
        fill="#2b1a00"
        opacity={clamp01(textOp)}
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily={UI}
        fontWeight={800}
      >
        {text}
      </text>
    </g>
  );
}

// ── the teal lens ──────────────────────────────────────────────────────
export function Lens({
  id,
  x,
  y,
  r,
  op = 1,
  draw = 1,
  handle = 1,
  angle = 45,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  op?: number;
  draw?: number;
  handle?: number;
  angle?: number;
}): ReactElement | null {
  if (op <= 0.003 || draw <= 0.003) return null;
  const a = (angle * Math.PI) / 180;
  const hx1 = x + Math.cos(a) * r * 1.08;
  const hy1 = y + Math.sin(a) * r * 1.08;
  const hx2 = x + Math.cos(a) * r * (1.08 + 0.75 * clamp01(handle));
  const hy2 = y + Math.sin(a) * r * (1.08 + 0.75 * clamp01(handle));
  const d = clamp01(draw);
  return (
    <g opacity={clamp01(op)}>
      <circle cx={x} cy={y} r={r * 1.6} fill={`url(#${id}-tglow)`} opacity={d} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-glass)`} opacity={d} />
      {handle > 0.01 && (
        <line x1={hx1} y1={hy1} x2={hx2} y2={hy2} stroke={TEALC} strokeWidth={r * 0.2} strokeLinecap="round" opacity={d} />
      )}
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke={TEALC}
        strokeWidth={r * 0.14}
        pathLength={1}
        strokeDasharray={`${d} 1`}
        transform={`rotate(-90 ${x} ${y})`}
      />
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke={TEAL_HI}
        strokeWidth={r * 0.04}
        strokeOpacity={0.9}
        pathLength={1}
        strokeDasharray={`${d} 1`}
        transform={`rotate(-90 ${x} ${y})`}
      />
      <path
        d={`M ${x - r * 0.62} ${y - r * 0.2} A ${r * 0.68} ${r * 0.68} 0 0 1 ${x - r * 0.1} ${y - r * 0.66}`}
        fill="none"
        stroke="#e8fffd"
        strokeOpacity={0.45 * d}
        strokeWidth={r * 0.06}
        strokeLinecap="round"
      />
    </g>
  );
}

// ── the attention arrow ─────────────────────────────────────────────────
/** a curved arrow from (x1,y1) (the one looking) to (x2,y2) (where it looks); `bend` lifts the curve */
export function AttnArrow({
  x1,
  y1,
  x2,
  y2,
  w = 6,
  bend = -80,
  p = 1,
  op = 1,
  color = ARROW,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w?: number;
  bend?: number;
  p?: number;
  op?: number;
  color?: string;
}): ReactElement | null {
  if (op <= 0.003 || p <= 0.003) return null;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / len) * bend;
  const cy = my + (dx / len) * bend;
  const head = w * 2.6 + 6;
  // stop the line short of the head
  const tEnd = 1 - head / (len * 1.15);
  const [ex, ey] = qpt(x1, y1, cx, cy, x2, y2, tEnd);
  const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  const pp = clamp01(p);
  const [tx, ty] = qpt(x1, y1, cx, cy, x2, y2, Math.min(1, pp));
  const [bx, by] = qpt(x1, y1, cx, cy, x2, y2, Math.max(0, Math.min(1, pp) - 0.02));
  const ang = Math.atan2(ty - by, tx - bx);
  const headOp = clamp01((pp - tEnd + 0.05) * 12);
  const hx = x2 - Math.cos(ang) * 0;
  const hy = y2 - Math.sin(ang) * 0;
  void ex;
  void ey;
  return (
    <g opacity={clamp01(op)}>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={w}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={`${Math.min(pp, tEnd)} 1`}
        opacity={0.95}
      />
      {headOp > 0 && (
        <path
          d={`M ${hx} ${hy} L ${hx - Math.cos(ang - 0.45) * head} ${hy - Math.sin(ang - 0.45) * head} L ${
            hx - Math.cos(ang + 0.45) * head
          } ${hy - Math.sin(ang + 0.45) * head} Z`}
          fill={color}
          opacity={headOp}
        />
      )}
    </g>
  );
}
/** where an arrow's curve is at t, matching AttnArrow's control point */
export const arrowPt = (x1: number, y1: number, x2: number, y2: number, bend: number, t: number): [number, number] => {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  return qpt(x1, y1, mx + (-dy / len) * bend, my + (dx / len) * bend, x2, y2, t);
};

// ── small icons ────────────────────────────────────────────────────────
export function Eye({
  x,
  y,
  s = 1,
  op = 1,
  cross = 0,
  color = '#dfe7f2',
}: {
  x: number;
  y: number;
  s?: number;
  op?: number;
  cross?: number;
  color?: string;
}): ReactElement | null {
  if (op <= 0.003) return null;
  return (
    <g opacity={clamp01(op)} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -30 0 Q 0 -26 30 0 Q 0 26 -30 0 Z" fill="none" stroke={color} strokeWidth={3.5} strokeLinejoin="round" />
      <circle r={9} fill={color} />
      <circle r={4} fill="#0b0f18" />
      {cross > 0.01 && (
        <line
          x1={-30}
          y1={-26}
          x2={-30 + 60 * clamp01(cross)}
          y2={-26 + 52 * clamp01(cross)}
          stroke={RED}
          strokeWidth={6}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

export function Check({
  x,
  y,
  s = 1,
  p = 1,
  op = 1,
  color = GREEN_HI,
}: {
  x: number;
  y: number;
  s?: number;
  p?: number;
  op?: number;
  color?: string;
}): ReactElement | null {
  if (op <= 0.003 || p <= 0.003) return null;
  return (
    <g opacity={clamp01(op)} transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M -16 2 L -5 13 L 18 -12"
        fill="none"
        stroke={color}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={`${clamp01(p)} 1`}
      />
    </g>
  );
}

export function Padlock({
  x,
  y,
  s = 1,
  op = 1,
  color = '#cfd6e2',
}: {
  x: number;
  y: number;
  s?: number;
  op?: number;
  color?: string;
}): ReactElement | null {
  if (op <= 0.003) return null;
  return (
    <g opacity={clamp01(op)} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -14 -4 L -14 -16 A 14 14 0 0 1 14 -16 L 14 -4" fill="none" stroke={color} strokeWidth={5} />
      <rect x={-20} y={-6} width={40} height={32} rx={6} fill={color} />
      <circle cx={0} cy={8} r={4.5} fill="#1a1f2b" />
      <rect x={-2} y={8} width={4} height={10} fill="#1a1f2b" />
    </g>
  );
}

/** a big question mark with a soft violet-to-teal face */
export function BigQ({ x, y, size, op = 1 }: { x: number; y: number; size: number; op?: number }): ReactElement | null {
  return (
    <Label x={x} y={y} size={size} color={VIOLET_INK} op={op} weight={800} font={colors.font.math}>
      ?
    </Label>
  );
}

// The Progress Judge: the recurring cast. The verdict dot (hollow red ring when refuted, solid green when verified),
// the Builder tag (blue square, hammer), the Critic tag (orange diamond, magnifier), the progress critic (a teal eye
// that frames three runs), the run slot, and the small helpers every chapter uses to place words and time things.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const INK = '#e6edf6';
export const SOFT = '#c3cedd';
export const DIM = '#8da2be';
export const FAINT = '#4b5670';
export const RED = '#d9534f'; // refuted, trouble
export const RED_T = '#ef7b77'; // red, for words
export const GREEN = '#2e9e5b'; // verified
export const GREEN_T = '#5fd18e'; // green, for words
export const BLUE = '#3b6fd4'; // Builder
export const BLUE_T = '#86aaf2';
export const ORANGE = '#e08a1e'; // Critic
export const ORANGE_T = '#f2a948';
export const TEAL = '#198a8a'; // the progress critic and what it reads
export const TEAL_T = '#45c9c9';
export const TEAL_HI = '#6fe3e0';
export const CARD = '#172033';
export const CARD_EDGE = '#3a4762';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) =>
  clamp01((p * (n + spread - 1) - i) / spread);
/** a short bump 0→1→0 that peaks at `at` */
export const bump = (T: number, at: number, w = 0.5) => {
  const d = Math.abs(T - at) / w;
  return d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d);
};

function hex(c: string): [number, number, number] {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function mix(a: string, b: string, u: number): string {
  const A = hex(a);
  const B = hex(b);
  const k = clamp01(u);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
export function rgba(c: string, a: number): string {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}

// ── text ───────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  italic = false,
  spacing,
  rotate,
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
  italic?: boolean;
  spacing?: number;
  rotate?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      fontWeight={weight}
      textAnchor={anchor}
      opacity={opacity}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

/** "an example": the small tag every made-up value wears. */
export function ExampleTag({ x, y, opacity = 1, anchor = 'start', text = 'an example' }: { x: number; y: number; opacity?: number; anchor?: 'start' | 'middle' | 'end'; text?: string }) {
  if (opacity <= 0.01) return null;
  const w = text.length * 11.5 + 22;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - 16} width={w} height={32} rx={16} fill="rgba(141,162,190,0.12)" stroke="rgba(141,162,190,0.55)" strokeWidth={1.5} strokeDasharray="5 4" />
      <Txt x={x0 + w / 2} y={y + 1} size={21} color={SOFT} weight={500} italic>
        {text}
      </Txt>
    </g>
  );
}

/** "planned, not built yet": a dashed stamp. */
export function PlannedStamp({ x, y, opacity = 1, text = 'planned, not built yet', rotate = -4, size = 24 }: { x: number; y: number; opacity?: number; text?: string; rotate?: number; size?: number }) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.56 + 30;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x={-w / 2} y={-size * 0.95} width={w} height={size * 1.9} rx={8} fill="rgba(251,191,36,0.08)" stroke="#fbbf24" strokeWidth={2.5} strokeDasharray="9 6" />
      <Txt x={0} y={1} size={size} color="#fbd46a" weight={700} spacing={0.5}>
        {text}
      </Txt>
    </g>
  );
}

/** soft round glow made of layered circles (cheaper than a filter) */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={rgba(color, 0.06)} />
      <circle cx={x} cy={y} r={r * 0.7} fill={rgba(color, 0.08)} />
      <circle cx={x} cy={y} r={r * 0.42} fill={rgba(color, 0.12)} />
    </g>
  );
}

// ── the verdict dot ────────────────────────────────────────────────────────
/** One run's verdict. `green` 0 = hollow red ring (refuted), 1 = solid green (verified). `grey` drains the colour. */
export function VerdictDot({
  x,
  y,
  r = 14,
  green = 0,
  grey = 0,
  opacity = 1,
  glow = 0.6,
}: {
  x: number;
  y: number;
  r?: number;
  green?: number;
  grey?: number;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.01) return null;
  const base = mix(RED, GREEN, green);
  const c = mix(base, '#6b7280', grey);
  return (
    <g opacity={opacity}>
      {glow > 0 && <circle cx={x} cy={y} r={r * 2.1} fill={rgba(c, 0.13 * glow)} />}
      {glow > 0 && <circle cx={x} cy={y} r={r * 1.5} fill={rgba(c, 0.16 * glow)} />}
      <circle cx={x} cy={y} r={r} fill={rgba(c, 0.12 + 0.88 * green)} stroke={c} strokeWidth={Math.max(3, r * 0.3)} />
      {green < 0.5 && <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.22} fill="rgba(255,255,255,0.25)" />}
    </g>
  );
}

// ── Builder and Critic tags ───────────────────────────────────────────────
function Hammer({ s, swing = 0 }: { s: number; swing?: number }) {
  // drawn in a 100-unit box centred on 0; swing in degrees about the grip
  return (
    <g transform={`scale(${s / 100}) rotate(${swing} -10 26)`}>
      <rect x={-6} y={-14} width={12} height={46} rx={4} fill="#f4f7ff" />
      <rect x={-26} y={-30} width={48} height={20} rx={5} fill="#f4f7ff" />
      <rect x={18} y={-27} width={10} height={14} rx={3} fill="#f4f7ff" />
    </g>
  );
}
function Magnifier({ s }: { s: number }) {
  return (
    <g transform={`scale(${s / 100})`}>
      <circle cx={-6} cy={-6} r={20} fill="none" stroke="#fff8ee" strokeWidth={9} />
      <line x1={8} y1={8} x2={28} y2={28} stroke="#fff8ee" strokeWidth={11} strokeLinecap="round" />
    </g>
  );
}

/** blue square with a hammer; `size` is the tag's width */
export function BuilderTag({
  x,
  y,
  size = 70,
  opacity = 1,
  label = true,
  labelText = 'Builder',
  labelSize = 30,
  swing = 0,
  lit = 0,
  crossed = 0,
  labelBelow = true,
}: {
  x: number;
  y: number;
  size?: number;
  opacity?: number;
  label?: boolean;
  labelText?: string;
  labelSize?: number;
  swing?: number;
  lit?: number;
  crossed?: number;
  labelBelow?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const h = size / 2;
  return (
    <g opacity={opacity}>
      {lit > 0 && <rect x={x - h * 1.6} y={y - h * 1.6} width={size * 1.6} height={size * 1.6} rx={size * 0.4} fill={rgba(BLUE, 0.22 * lit)} />}
      <rect x={x - h} y={y - h} width={size} height={size} rx={size * 0.18} fill={BLUE} stroke={mix(BLUE, '#ffffff', 0.35 + 0.4 * lit)} strokeWidth={2.5} />
      <rect x={x - h + 4} y={y - h + 4} width={size - 8} height={size * 0.36} rx={size * 0.14} fill="rgba(255,255,255,0.10)" />
      <g transform={`translate(${x} ${y + size * 0.04})`}>
        <Hammer s={size * 0.72} swing={swing} />
      </g>
      {label && (
        <Txt x={x} y={labelBelow ? y + h + labelSize * 0.85 : y - h - labelSize * 0.75} size={labelSize} color={BLUE_T} weight={700}>
          {labelText}
        </Txt>
      )}
      {crossed > 0 && (
        <line x1={x - h * 1.3} y1={y + h * 1.3} x2={lerp(x - h * 1.3, x + h * 1.3, crossed)} y2={lerp(y + h * 1.3, y - h * 1.3, crossed)} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.9} />
      )}
    </g>
  );
}

/** orange diamond with a magnifier; `size` is the diamond's width */
export function CriticTag({
  x,
  y,
  size = 80,
  opacity = 1,
  label = true,
  labelText = 'Critic',
  labelSize = 30,
  lit = 0,
  crossed = 0,
  nod = 0,
  labelBelow = true,
}: {
  x: number;
  y: number;
  size?: number;
  opacity?: number;
  label?: boolean;
  labelText?: string;
  labelSize?: number;
  lit?: number;
  crossed?: number;
  nod?: number;
  labelBelow?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const h = size / 2;
  const dy = nod * size * 0.08;
  return (
    <g opacity={opacity}>
      {lit > 0 && <circle cx={x} cy={y} r={size * 0.85} fill={rgba(ORANGE, 0.22 * lit)} />}
      <g transform={`translate(${x} ${y + dy})`}>
        <path d={`M 0 ${-h} L ${h} 0 L 0 ${h} L ${-h} 0 Z`} fill={ORANGE} stroke={mix(ORANGE, '#ffffff', 0.35 + 0.4 * lit)} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={`M 0 ${-h + 5} L ${h - 5} 0 L ${-h + 5} 0 Z`} fill="rgba(255,255,255,0.10)" />
        <Magnifier s={size * 0.5} />
      </g>
      {label && (
        <Txt x={x} y={labelBelow ? y + h + labelSize * 0.8 : y - h - labelSize * 0.7} size={labelSize} color={ORANGE_T} weight={700}>
          {labelText}
        </Txt>
      )}
      {crossed > 0 && (
        <line x1={x - h} y1={y + h} x2={lerp(x - h, x + h, crossed)} y2={lerp(y + h, y - h, crossed)} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.9} />
      )}
    </g>
  );
}

// ── the progress critic: a teal eye-shaped lens ──────────────────────────
export function lensPath(w: number, h: number): string {
  const a = w / 2;
  return `M ${-a} 0 C ${-a * 0.45} ${-h * 0.68} ${a * 0.45} ${-h * 0.68} ${a} 0 C ${a * 0.45} ${h * 0.68} ${-a * 0.45} ${h * 0.68} ${-a} 0 Z`;
}

/**
 * The judge. `iris` 0 = a hollow lens that frames what is under it; 1 = a full eye with an iris.
 * `lookX/lookY` move the iris (−1..1). `open` closes the lids (0) or opens them (1).
 */
export function JudgeEye({
  id,
  x,
  y,
  w,
  h,
  iris = 1,
  open = 1,
  lookX = 0,
  lookY = 0,
  opacity = 1,
  rotate = 0,
  grey = 0,
  glow = 1,
  fillAlpha = 0.18,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  iris?: number;
  open?: number;
  lookX?: number;
  lookY?: number;
  opacity?: number;
  rotate?: number;
  grey?: number;
  glow?: number;
  fillAlpha?: number;
}) {
  if (opacity <= 0.01 || w < 2) return null;
  const hh = Math.max(1, h * (0.08 + 0.92 * open));
  const rim = mix(TEAL_T, '#6b7280', grey);
  const deep = mix(TEAL, '#4b5563', grey);
  const ir = Math.min(hh * 0.36, w * 0.16);
  const ix = lookX * (w * 0.5 - ir * 1.6) * 0.8;
  const iy = lookY * Math.max(0, hh * 0.3 - ir * 0.4);
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <defs>
        <radialGradient id={`${id}-g`} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor={rgba(deep, fillAlpha * 1.6)} />
          <stop offset="100%" stopColor={rgba(deep, fillAlpha * 0.5)} />
        </radialGradient>
        <radialGradient id={`${id}-i`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor={mix(TEAL_HI, '#9ca3af', grey)} />
          <stop offset="55%" stopColor={mix(TEAL, '#6b7280', grey)} />
          <stop offset="100%" stopColor={mix('#0b3b3b', '#374151', grey)} />
        </radialGradient>
        <clipPath id={`${id}-c`}>
          <path d={lensPath(w, hh)} />
        </clipPath>
      </defs>
      {glow > 0 && <path d={lensPath(w * 1.12, hh * 1.3)} fill={rgba(deep, 0.12 * glow)} />}
      {glow > 0 && <path d={lensPath(w * 1.05, hh * 1.14)} fill={rgba(deep, 0.14 * glow)} />}
      <path d={lensPath(w, hh)} fill={`url(#${id}-g)`} />
      {iris > 0.01 && (
        <g clipPath={`url(#${id}-c)`} opacity={iris}>
          <circle cx={ix} cy={iy} r={ir * 1.02} fill={`url(#${id}-i)`} />
          <circle cx={ix} cy={iy} r={ir * 0.42} fill="#041616" />
          <circle cx={ix - ir * 0.32} cy={iy - ir * 0.34} r={ir * 0.16} fill="rgba(255,255,255,0.85)" />
        </g>
      )}
      <path d={lensPath(w, hh)} fill="none" stroke={rim} strokeWidth={Math.max(3, w * 0.014)} strokeLinejoin="round" />
    </g>
  );
}

// ── the run slot ───────────────────────────────────────────────────────────
/** `fill`: 0 empty outline, 1 filled; `state` the fill colour. `dashed` for slots a person may open. */
export function RunSlot({
  x,
  y,
  w,
  h,
  n,
  fill = 0,
  color = RED,
  dashed = false,
  opacity = 1,
  lit = 0,
  numSize = 34,
  locked = 0,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  n?: string | number;
  fill?: number;
  color?: string;
  dashed?: boolean;
  opacity?: number;
  lit?: number;
  numSize?: number;
  locked?: number;
}) {
  if (opacity <= 0.01) return null;
  const r = Math.min(18, h * 0.22);
  const edge = fill > 0.5 ? mix(color, '#ffffff', 0.25) : mix('#5b6782', INK, lit);
  return (
    <g opacity={opacity}>
      {lit > 0 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={r + 5} fill={rgba('#cbd5e1', 0.1 * lit)} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill="rgba(148,163,184,0.05)" stroke={edge} strokeWidth={dashed ? 2.5 : 2.5} strokeDasharray={dashed ? '9 6' : undefined} />
      {fill > 0 && (
        <rect x={x + 3} y={y + 3 + (h - 6) * (1 - fill)} width={w - 6} height={(h - 6) * fill} rx={r - 3} fill={color} opacity={0.92} />
      )}
      {fill > 0 && <rect x={x + 6} y={y + 6 + (h - 12) * (1 - fill)} width={w - 12} height={Math.min(h * 0.22, (h - 12) * fill)} rx={r - 6} fill="rgba(255,255,255,0.12)" />}
      {n !== undefined && (
        <Txt x={x + w / 2} y={y + h / 2 + 2} size={numSize} color={fill > 0.5 ? '#ffffff' : mix(DIM, INK, lit)} weight={700}>
          {n}
        </Txt>
      )}
      {locked > 0 && (
        <g opacity={locked}>
          <rect x={x + w - 28} y={y + 16} width={20} height={15} rx={3} fill={INK} />
          <path d={`M ${x + w - 24} ${y + 16} v -4 a 6 6 0 0 1 12 0 v 4`} fill="none" stroke={INK} strokeWidth={3} />
        </g>
      )}
    </g>
  );
}

/** a green tick, drawn on with `u` */
export function Tick({ x, y, s = 22, u = 1, color = GREEN_T, width = 5 }: { x: number; y: number; s?: number; u?: number; color?: string; width?: number }) {
  if (u <= 0.01) return null;
  const len = s * 2.2;
  return (
    <path
      d={`M ${x - s * 0.6} ${y} L ${x - s * 0.15} ${y + s * 0.45} L ${x + s * 0.7} ${y - s * 0.5}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - u)}
    />
  );
}

/** a red cross, drawn on with `u` */
export function Cross({ x, y, s = 20, u = 1, color = RED_T, width = 6 }: { x: number; y: number; s?: number; u?: number; color?: string; width?: number }) {
  if (u <= 0.01) return null;
  const a = clamp01(u * 2);
  const b = clamp01(u * 2 - 1);
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - s} y1={y - s} x2={x - s + 2 * s * a} y2={y - s + 2 * s * a} />
      {b > 0 && <line x1={x + s} y1={y - s} x2={x + s - 2 * s * b} y2={y - s + 2 * s * b} />}
    </g>
  );
}

/** a small person: head and shoulders */
export function Person({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-22} r={15} fill={color} />
      <path d="M -28 22 C -28 -4 28 -4 28 22 Z" fill={color} />
    </g>
  );
}

/** points along a polyline, cut at u ∈ [0, n-1] */
export function polyTo(pts: { x: number; y: number }[], u: number): string {
  if (pts.length === 0) return '';
  const n = Math.max(0, Math.min(u, pts.length - 1));
  const whole = Math.floor(n);
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i <= whole; i++) d += ` L ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
  const f = n - whole;
  if (f > 0 && whole < pts.length - 1) {
    const a = pts[whole];
    const b = pts[whole + 1];
    d += ` L ${(a.x + (b.x - a.x) * f).toFixed(1)} ${(a.y + (b.y - a.y) * f).toFixed(1)}`;
  }
  return d;
}

/** a smooth Catmull-Rom curve through points (as a path) */
export function smoothPath(pts: { x: number; y: number }[], closed = false): string {
  const n = pts.length;
  if (n < 2) return '';
  const P = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1);
    const p1 = P(i);
    const p2 = P(i + 1);
    const p3 = P(i + 2);
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

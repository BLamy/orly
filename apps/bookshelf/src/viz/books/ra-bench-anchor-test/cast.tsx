// The Anchor Test: the recurring cast. The real anchor (a storm clip in a warm-white film frame with a crimson anchor
// pin), the generated clip (the same scene, blue, dashed, with a spark), the crimson ID thread, the reviewer stamps,
// the nine generation sources with their real clip counts, and the small timing and colour helpers every chapter uses.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (plan look.cast) ───────────────────────────────────────────────
export const INK = '#eef2f7';
export const SOFT = '#c9d2de';
export const DIM = '#9aa8bd';
export const WHITE = '#f4efe6'; // real anchor
export const CRIMSON = '#a01f3c'; // pin + thread
export const CRIMSON_LIT = '#e2456b'; // the thread and its text, readable on the dark
export const BLUE = '#5aa9ff'; // generated clip
export const BLUE_LIT = '#9ccbff';
export const GREEN = '#3fbf7f'; // reviewer: REAL / right
export const GREEN_LIT = '#6fe0a6';
export const RED = '#e5484d'; // reviewer: GENERATED / trouble
export const RED_LIT = '#ff7a7e';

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
/** a single soft pulse 0→1→0 starting at `at` */
export const blip = (T: number, at: number, dur = 0.9) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};
/** 1,830 */
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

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

// ── the nine generation sources (release_inventory.json, main.source_counts) ─
export interface Source {
  key: string;
  name: string;
  open: boolean;
  count: number;
}
export const SOURCES: Source[] = [
  { key: 'wan22_dynamic', name: 'Wan2.2 dynamic', open: true, count: 1830 },
  { key: 'wan22_lightning', name: 'Wan2.2-Lightning', open: true, count: 1830 },
  { key: 'ltx', name: 'LTX', open: true, count: 1830 },
  { key: 'omniweaving', name: 'OmniWeaving', open: true, count: 1830 },
  { key: 'happy_horse', name: 'HappyHorse', open: false, count: 1787 },
  { key: 'runway', name: 'Runway', open: false, count: 1805 },
  { key: 'kling', name: 'Kling', open: false, count: 1790 },
  { key: 'seedance2', name: 'Seedance2.0', open: false, count: 1524 },
  { key: 'hailuo', name: 'Hailuo', open: false, count: 1830 },
];
export const ANCHORS = 1830;
export const GENERATED = 16056;
export const ANCHOR_ID = 'L1-01_L2-01a_0003__scene_003';

// ── the storm clip ─────────────────────────────────────────────────────────
// The real anchor's first row in the manifest is a hurricane clip, so every frame in the book shows the same storm
// scene: a bruised sky, a light break on the horizon, a wind-bent palm, a shore house and rain. Drawn in unit
// coordinates and scaled to any frame; `look` = 0 is the real clip, 1 the generated copy (cooler, bluer).

/** gradients shared by every storm frame of one chapter; put once inside the stage */
export function StormDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-sky0`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#262c36" />
        <stop offset="0.55" stopColor="#5a5f66" />
        <stop offset="1" stopColor="#b59a7c" />
      </linearGradient>
      <linearGradient id={`${id}-sky1`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#14213a" />
        <stop offset="0.55" stopColor="#2f4f7c" />
        <stop offset="1" stopColor="#7fb2e8" />
      </linearGradient>
      <linearGradient id={`${id}-sea0`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b4a52" />
        <stop offset="1" stopColor="#11181d" />
      </linearGradient>
      <linearGradient id={`${id}-sea1`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#24456e" />
        <stop offset="1" stopColor="#0a1426" />
      </linearGradient>
      <radialGradient id={`${id}-break0`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffe2b0" stopOpacity="0.95" />
        <stop offset="1" stopColor="#ffe2b0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-break1`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#d4ecff" stopOpacity="0.95" />
        <stop offset="1" stopColor="#d4ecff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

const RAIN = Array.from({ length: 18 }, (_, i) => ({ u: ((i * 0.618) % 1) * 1.15 - 0.05, v: (i * 0.377) % 1, l: 0.07 + ((i * 7) % 5) * 0.012 }));

/**
 * The storm scene, filling (x, y, w, h). `t` drives rain and sway (seconds), `variant` nudges the generated copies
 * so the nine generators are the same scene but not identical.
 */
export function Storm({
  id,
  clip,
  x,
  y,
  w,
  h,
  t,
  look = 0,
  variant = 0,
  opacity = 1,
}: {
  id: string;
  clip: string;
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  look?: 0 | 1;
  variant?: number;
  opacity?: number;
}) {
  if (opacity <= 0.001 || w < 2 || h < 2) return null;
  const X = (u: number) => x + u * w;
  const Y = (v: number) => y + v * h;
  const hor = 0.62 + (variant % 3) * 0.015;
  const sway = Math.sin(t * 1.7 + variant) * 0.025;
  const lean = 0.07 + sway;
  const cloudShift = ((variant * 37) % 9) / 90;
  const cloud = look ? '#0d1830' : '#1b1f26';
  const waveCol = look ? '#8fc0f0' : '#c9c2b4';
  const trunkTop: [number, number] = [0.22 + lean, 0.42];
  const fronds = [-2, -1, 0, 1, 2].map((k) => {
    const a = -0.4 + k * 0.55 + sway * 6;
    const ex = trunkTop[0] + Math.cos(a) * 0.11 + 0.03;
    const ey = trunkTop[1] + Math.sin(a) * 0.12 + 0.07;
    return `M${X(trunkTop[0])},${Y(trunkTop[1])} Q${X(trunkTop[0] + Math.cos(a) * 0.07)},${Y(trunkTop[1] - 0.03)} ${X(ex)},${Y(ey)}`;
  });
  const rainLen = h > 60;
  return (
    <g opacity={opacity}>
      <clipPath id={clip}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={x} y={y} width={w} height={h * hor + 1} fill={`url(#${id}-sky${look})`} />
        <ellipse cx={X(0.74 - cloudShift)} cy={Y(hor - 0.03)} rx={w * 0.3} ry={h * 0.1} fill={`url(#${id}-break${look})`} />
        <ellipse cx={X(0.22 + cloudShift)} cy={Y(0.12)} rx={w * 0.42} ry={h * 0.2} fill={cloud} opacity={0.9} />
        <ellipse cx={X(0.66 + cloudShift)} cy={Y(0.05)} rx={w * 0.4} ry={h * 0.17} fill={cloud} opacity={0.85} />
        <ellipse cx={X(0.95)} cy={Y(0.22)} rx={w * 0.25} ry={h * 0.12} fill={cloud} opacity={0.7} />
        <rect x={x} y={Y(hor)} width={w} height={h * (1 - hor) + 1} fill={`url(#${id}-sea${look})`} />
        {[0, 1, 2].map((k) => {
          const vy = hor + 0.07 + k * 0.1;
          const amp = 0.012 + k * 0.006;
          const ph = t * (1.2 + k * 0.3) + k * 2;
          let d = '';
          for (let i = 0; i <= 12; i++) {
            const u = i / 12;
            d += `${i ? 'L' : 'M'}${X(u)},${Y(vy + Math.sin(u * 14 + ph) * amp)}`;
          }
          return <path key={k} d={d} fill="none" stroke={waveCol} strokeOpacity={0.35 - k * 0.07} strokeWidth={Math.max(0.6, h * 0.008)} />;
        })}
        {/* shore and house */}
        <path d={`M${X(0.55)},${Y(hor + 0.01)} L${X(1)},${Y(hor - 0.04)} L${X(1)},${Y(hor + 0.06)} L${X(0.55)},${Y(hor + 0.03)} Z`} fill={look ? '#0b1322' : '#15130f'} />
        <rect x={X(0.78)} y={Y(hor - 0.11)} width={w * 0.09} height={h * 0.08} fill={look ? '#0b1322' : '#15130f'} />
        <path d={`M${X(0.77)},${Y(hor - 0.11)} L${X(0.825)},${Y(hor - 0.17)} L${X(0.88)},${Y(hor - 0.11)} Z`} fill={look ? '#0b1322' : '#15130f'} />
        <rect x={X(0.81)} y={Y(hor - 0.085)} width={w * 0.018} height={h * 0.025} fill={look ? '#bfe0ff' : '#ffd79a'} opacity={0.85} />
        {/* the palm, bent by the wind */}
        <path d={`M${X(0.0)},${Y(1)} Q${X(0.08)},${Y(0.88)} ${X(0.34)},${Y(0.84)} L${X(0.34)},${Y(1)} Z`} fill={look ? '#070d18' : '#0d0c0a'} />
        <path
          d={`M${X(0.16)},${Y(0.92)} Q${X(0.17 + lean * 0.3)},${Y(0.65)} ${X(trunkTop[0])},${Y(trunkTop[1])}`}
          fill="none"
          stroke={look ? '#070d18' : '#0d0c0a'}
          strokeWidth={Math.max(1, w * 0.014)}
          strokeLinecap="round"
        />
        {fronds.map((d, k) => (
          <path key={k} d={d} fill="none" stroke={look ? '#070d18' : '#0d0c0a'} strokeWidth={Math.max(0.8, w * 0.009)} strokeLinecap="round" />
        ))}
        {/* rain */}
        {rainLen &&
          RAIN.map((r, k) => {
            const v = (r.v + t * 0.9) % 1.1 - 0.05;
            const u = r.u + v * 0.12;
            return (
              <line
                key={k}
                x1={X(u)}
                y1={Y(v)}
                x2={X(u + r.l * 0.35)}
                y2={Y(v + r.l)}
                stroke={look ? '#cfe6ff' : '#e9e4da'}
                strokeOpacity={0.32}
                strokeWidth={Math.max(0.6, w * 0.0025)}
              />
            );
          })}
      </g>
    </g>
  );
}

/** the crimson anchor pin: a disc with a small anchor drawn in it */
export function Pin({ x, y, r = 16, opacity = 1, glow = 0 }: { x: number; y: number; r?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.001) return null;
  const s = r / 16;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {glow > 0 && <circle r={16 + 14 * glow} fill={CRIMSON_LIT} opacity={0.22 * glow} />}
      <circle r={16} fill={CRIMSON} stroke="#ffd0da" strokeOpacity={0.55} strokeWidth={1.5} />
      <circle cy={-7.5} r={2.6} fill="none" stroke="#fff4f6" strokeWidth={1.8} />
      <line x1={0} y1={-5} x2={0} y2={8} stroke="#fff4f6" strokeWidth={2} strokeLinecap="round" />
      <line x1={-5} y1={-2} x2={5} y2={-2} stroke="#fff4f6" strokeWidth={1.8} strokeLinecap="round" />
      <path d="M-8,2 Q-7,9 0,9 Q7,9 8,2" fill="none" stroke="#fff4f6" strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

/** a four-point spark: the mark of a generated clip */
export function Spark({ x, y, r = 10, color = BLUE_LIT, opacity = 1 }: { x: number; y: number; r?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const q = r * 0.28;
  return (
    <path
      d={`M${x},${y - r} Q${x + q},${y - q} ${x + r},${y} Q${x + q},${y + q} ${x},${y + r} Q${x - q},${y + q} ${x - r},${y} Q${x - q},${y - q} ${x},${y - r} Z`}
      fill={color}
      opacity={opacity}
    />
  );
}

/** The real anchor: storm scene, warm-white film frame with sprocket edges, crimson pin on the top-left corner. */
export function AnchorFrame({
  id,
  name,
  x,
  y,
  w,
  h,
  t,
  opacity = 1,
  pin = 1,
  pinGlow = 0,
  light = 1,
  film = true,
}: {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  opacity?: number;
  pin?: number;
  pinGlow?: number;
  /** 0..1 how lit the picture is */
  light?: number;
  film?: boolean;
}) {
  if (opacity <= 0.001) return null;
  const band = film ? Math.max(6, h * 0.075) : 0;
  const holes = film ? Math.max(4, Math.floor(w / Math.max(14, h * 0.09))) : 0;
  const hw = Math.max(3, h * 0.035);
  return (
    <g opacity={opacity}>
      <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.75} ry={h * 0.85} fill={`url(#${id}-halo)`} opacity={light} />
      {film && <rect x={x - 3} y={y - band - 3} width={w + 6} height={h + 2 * band + 6} rx={4} fill="#0c0b0a" stroke={WHITE} strokeOpacity={0.18} />}
      {film &&
        Array.from({ length: holes }, (_, i) => {
          const hx = x + ((i + 0.5) * w) / holes - hw / 2;
          return (
            <g key={i}>
              <rect x={hx} y={y - band / 2 - 3 - hw / 2} width={hw} height={hw} rx={1} fill={WHITE} opacity={0.35} />
              <rect x={hx} y={y + h + band / 2 + 3 - hw / 2} width={hw} height={hw} rx={1} fill={WHITE} opacity={0.35} />
            </g>
          );
        })}
      <Storm id={id} clip={`${id}-clip-${name}`} x={x} y={y} w={w} h={h} t={t} look={0} />
      {light < 1 && <rect x={x} y={y} width={w} height={h} fill="#05070b" opacity={(1 - light) * 0.75} />}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={WHITE} strokeWidth={Math.max(1.5, w * 0.005)} />
      <Pin x={x} y={y} r={Math.max(9, Math.min(22, w * 0.045))} opacity={pin} glow={pinGlow} />
    </g>
  );
}

/** A generated copy: the same scene, cooler, in a dashed blue frame with a spark on the top-right corner. */
export function GenFrame({
  id,
  name,
  x,
  y,
  w,
  h,
  t,
  variant = 0,
  opacity = 1,
  spark = 1,
  stroke = BLUE,
}: {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  variant?: number;
  opacity?: number;
  spark?: number;
  stroke?: string;
}) {
  if (opacity <= 0.001) return null;
  const sw = Math.max(1.5, w * 0.007);
  return (
    <g opacity={opacity}>
      <Storm id={id} clip={`${id}-clip-${name}`} x={x} y={y} w={w} h={h} t={t} look={1} variant={variant} />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={stroke} strokeWidth={sw} strokeDasharray={`${sw * 4} ${sw * 2.5}`} />
      <Spark x={x + w} y={y} r={Math.max(6, Math.min(14, w * 0.04))} opacity={spark} />
    </g>
  );
}

/** the crimson ID thread: a gently sagging curve, drawn up to `p` */
export function threadPath(x1: number, y1: number, x2: number, y2: number, sag = 0.12) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + Math.hypot(x2 - x1, y2 - y1) * sag;
  return { d: `M${x1},${y1} Q${mx},${my} ${x2},${y2}`, mx, my };
}
export function Thread({
  x1,
  y1,
  x2,
  y2,
  p = 1,
  sag = 0.12,
  width = 2.5,
  opacity = 1,
  color = CRIMSON_LIT,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  p?: number;
  sag?: number;
  width?: number;
  opacity?: number;
  color?: string;
}) {
  if (p <= 0.001 || opacity <= 0.001) return null;
  const { d } = threadPath(x1, y1, x2, y2, sag);
  return (
    <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 2`} opacity={opacity} />
  );
}

/** a reviewer stamp: green ✓ REAL or red ✕ GENERATED */
export function Stamp({ x, y, r = 22, kind, p = 1 }: { x: number; y: number; r?: number; kind: 'real' | 'gen'; p?: number }) {
  if (p <= 0.001) return null;
  const k = 1.6 - 0.6 * p; // lands from a little above, larger
  const c = kind === 'real' ? GREEN : RED;
  const s = r / 22;
  return (
    <g transform={`translate(${x},${y}) scale(${k * s}) rotate(${kind === 'real' ? -8 : 10})`} opacity={clamp01(p * 1.6)}>
      <circle r={22} fill={rgba(c, 0.2)} stroke={c} strokeWidth={3} />
      <circle r={17} fill="none" stroke={c} strokeWidth={1.2} strokeOpacity={0.7} />
      {kind === 'real' ? (
        <path d="M-9,1 L-3,7 L10,-7" fill="none" stroke={kind === 'real' ? GREEN_LIT : RED_LIT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M-8,-8 L8,8 M8,-8 L-8,8" fill="none" stroke={RED_LIT} strokeWidth={4} strokeLinecap="round" />
      )}
    </g>
  );
}

/** a label, one line, with sane defaults */
export function Label({
  x,
  y,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 600,
  opacity = 1,
  family = ui,
  children,
  spacing,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  family?: string;
  spacing?: number;
  children: ReactNode;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} fontWeight={weight} fontFamily={family} opacity={opacity} letterSpacing={spacing}>
      {children}
    </text>
  );
}

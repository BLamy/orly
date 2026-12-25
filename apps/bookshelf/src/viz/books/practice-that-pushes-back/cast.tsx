// Practice That Pushes Back — the recurring cast: the climbing wall and its holds (the practice), the amber climber
// (the learner), the same figure in cyan (whatever pushes back), the judge's gauge and the rule's gear.
import { curveCatmullRom, interpolateRgb, line as d3line } from 'd3';
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';
import type { CameraState } from '../../core';

// ---------------------------------------------------------------- colours

export const AMBER = '#f28c28';
export const AMBER_HI = '#ffc27e';
export const CYAN = '#6ad6e8';
export const TEAL = '#2dd4bf';
export const WALL_C = '#8a93a6';
export const WHITE = '#f2f2f2';
export const ROSE = '#fb7185';
export const GREEN = '#34d399';
export const GREY = '#a3abb9';
export const ICE = '#b9e6f5';
export const TEXT = colors.TEXT;
export const MUTED = colors.MUTED;
export const UI = colors.font.ui;
const HOLD_DARK = '#272d3a';

// ---------------------------------------------------------------- small maths

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
/** Item i of n, from one progress value p (0..1): each takes `spread` items' worth of time. */
export const stag = (p: number, i: number, n: number, spread = 2) => clamp((p * (n + spread) - i) / spread);
const mixCache = new Map<string, (u: number) => string>();
export const mix = (a: string, b: string, u: number) => {
  const k = a + b;
  let f = mixCache.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixCache.set(k, f);
  }
  return f(clamp(u));
};
/** A 0→1→0 pulse: rises over [0,1] of x and falls over [1,2]. */
export const pulse = (x: number) => clamp(x) * clamp(2 - x);
/** Where a point inside the camera lands on the stage. */
export const toStage = (cam: CameraState, x: number, y: number): Pt => [640 + (x - cam.x) * cam.k, 360 + (y - cam.y) * cam.k];

// ---------------------------------------------------------------- the wall's geometry

export const COLS = 5;
export const ROWS = 7;
/** spacing between holds */
export const S = 56;
export const PAD = 22;
/** a hold's size */
export const HS = 30;
export const WW = PAD * 2 + COLS * S; // 324
export const WH = PAD * 2 + ROWS * S; // 436
export interface Box {
  x: number;
  y: number;
}
/** top-left of the wall, centred at x = 560 */
export const WALL: Box = { x: 398, y: 140 };
export const holdX = (c: number, w: Box = WALL) => w.x + PAD + S / 2 + c * S;
export const holdY = (r: number, w: Box = WALL) => w.y + WH - PAD - S / 2 - r * S;
/** a climber's hips sit this far below the holds its hands are on */
export const HAND_TO_HIP = 66;
/** standing, its hips sit this far above its feet */
export const HIP_TO_FOOT = 40;

/** Every hold on the grid, with a small fixed jitter for staggering. */
export const GRID: { c: number; r: number; j: number }[] = (() => {
  const rand = mulberry32(2608);
  const out: { c: number; r: number; j: number }[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) out.push({ c, r, j: rand() });
  return out;
})();

// ---------------------------------------------------------------- defs

const GLOWS: Record<string, string> = { amber: AMBER, cyan: CYAN, teal: TEAL, white: WHITE, rose: ROSE, green: GREEN, ice: ICE };
const glowKey = (c: string) => {
  for (const [k, v] of Object.entries(GLOWS)) if (v === c) return k;
  return 'white';
};
export const glowUrl = (id: string, c: string) => `url(#${id}-g-${glowKey(c)})`;

export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-slab`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#252b39" />
        <stop offset="1" stopColor="#13161e" />
      </linearGradient>
      <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#0f1218" />
        <stop offset="1" stopColor="#07080c" />
      </linearGradient>
      <radialGradient id={`${id}-light`} cx="0.35" cy="0" r="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.11" />
        <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.02" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-shadow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000000" stopOpacity="0.55" />
        <stop offset="1" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={WALL_C} stopOpacity="0" />
        <stop offset="0.5" stopColor={WALL_C} stopOpacity="0.6" />
        <stop offset="1" stopColor={WALL_C} stopOpacity="0" />
      </linearGradient>
      {Object.entries(GLOWS).map(([k, c]) => (
        <radialGradient key={k} id={`${id}-g-${k}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={c} stopOpacity="0.85" />
          <stop offset="0.35" stopColor={c} stopOpacity="0.32" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      ))}
    </defs>
  );
}

/** A soft round glow. */
export function Glow({ id, x, y, r, color, opacity = 1 }: { id: string; x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={glowUrl(id, color)} opacity={opacity} />;
}

// ---------------------------------------------------------------- the wall

export function Wall({
  id,
  box = WALL,
  opacity = 1,
  frame = 0.8,
  frameGlow = 0,
  frameColor = '#e3e7ee',
  loosen = 0,
  shake = 0,
  t = 0,
  slab = 1,
  ice = 0,
  top = 1,
}: {
  id: string;
  box?: Box;
  opacity?: number;
  /** brightness of the outer frame line */
  frame?: number;
  frameGlow?: number;
  frameColor?: string;
  /** 0 bolted square, 1 the frame's sides come apart */
  loosen?: number;
  /** trembling, in px */
  shake?: number;
  t?: number;
  /** the dark slab itself (0 leaves only the frame) */
  slab?: number;
  ice?: number;
  /** the top side of the frame (0 leaves the wall open to the sky) */
  top?: number;
}) {
  if (opacity <= 0.01) return null;
  const { x, y } = box;
  const dots: ReactNode[] = [];
  if (slab > 0.01) {
    for (let r = 0; r <= ROWS; r++)
      for (let c = 0; c <= COLS; c++)
        dots.push(<circle key={`${r}-${c}`} cx={x + PAD + c * S} cy={y + PAD + r * S} r={1.5} fill="#3c4456" />);
  }
  // the frame as four sides, so it can come loose
  const L = loosen;
  const j = (i: number) => (shake ? Math.sin(t * 23 + i * 1.7) * shake : 0);
  const sides: [number, number, number, number][] = [
    [x - L * 6 + j(0), y - L * 14 + j(1), x + WW + L * 8 + j(2), y - L * 6 + j(3)],
    [x + WW + L * 14 + j(4), y - L * 4 + j(5), x + WW + L * 6 + j(6), y + WH + L * 10 + j(7)],
    [x + WW + L * 6 + j(8), y + WH + L * 14 + j(9), x - L * 8 + j(10), y + WH + L * 5 + j(11)],
    [x - L * 14 + j(12), y + WH + L * 4 + j(13), x - L * 5 + j(14), y - L * 10 + j(15)],
  ];
  const fc = frameColor;
  return (
    <g opacity={opacity}>
      {slab > 0.01 && (
        <g opacity={slab}>
          <ellipse cx={x + WW / 2 + 8} cy={y + WH + 6} rx={WW * 0.62} ry={16} fill={`url(#${id}-shadow)`} />
          <polygon
            points={`${x + WW},${y + 4} ${x + WW + 16},${y + 14} ${x + WW + 16},${y + WH + 8} ${x + WW},${y + WH}`}
            fill={`url(#${id}-side)`}
          />
          <rect x={x} y={y} width={WW} height={WH} rx={8} fill={`url(#${id}-slab)`} />
          <rect x={x} y={y} width={WW} height={WH} rx={8} fill={`url(#${id}-light)`} />
          {ice > 0.01 && <rect x={x} y={y} width={WW} height={WH} rx={8} fill={ICE} opacity={ice * 0.16} />}
          {dots}
          <line x1={x + 10} y1={y + 1} x2={x + WW - 10} y2={y + 1} stroke="#ffffff" strokeOpacity={0.22} strokeWidth={1.2} />
        </g>
      )}
      {frameGlow > 0.01 &&
        sides.map((s, i) => (
          <line key={`g${i}`} x1={s[0]} y1={s[1]} x2={s[2]} y2={s[3]} stroke={fc} strokeWidth={9} strokeOpacity={0.22 * frameGlow * (i === 0 ? top : 1)} strokeLinecap="round" />
        ))}
      {sides.map((s, i) => (
        <line key={i} x1={s[0]} y1={s[1]} x2={s[2]} y2={s[3]} stroke={fc} strokeWidth={1.8 + frameGlow} strokeOpacity={frame * (i === 0 ? top : 1)} strokeLinecap="round" />
      ))}
    </g>
  );
}

/** The ground the wall stands on. */
export function Floor({ id, x1, x2, y, opacity = 1 }: { id: string; x1: number; x2: number; y: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <rect x={x1} y={y - 0.75} width={x2 - x1} height={1.5} fill={`url(#${id}-floor)`} opacity={opacity} />;
}

// ---------------------------------------------------------------- holds

export type Shape = 'square' | 'star' | 'tri' | 'hex' | 'diamond' | 'crescent' | 'blob' | 'jag' | 'frame';
const poly = (pts: Pt[]) => `M${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}Z`;
const ring = (n: number, r: (i: number) => number, a0 = -Math.PI / 2): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + (i / n) * Math.PI * 2;
    return [Math.cos(a) * r(i), Math.sin(a) * r(i)];
  });
const BLOB = [1.05, 0.82, 1.12, 0.9, 1.0, 0.74, 1.08];
const shapeCache = new Map<string, string>();
export function shapePath(kind: Shape, s: number): string {
  const key = `${kind}${s.toFixed(1)}`;
  const hit = shapeCache.get(key);
  if (hit) return hit;
  const h = s / 2;
  let d: string;
  switch (kind) {
    case 'star':
      d = poly(ring(10, (i) => (i % 2 ? h * 0.5 : h * 1.2)));
      break;
    case 'tri':
      d = poly(ring(3, () => h * 1.25));
      break;
    case 'hex':
      d = poly(ring(6, () => h * 1.08, 0));
      break;
    case 'diamond':
      d = poly(ring(4, () => h * 1.25));
      break;
    case 'crescent':
      d = `M0,${-h * 1.1}A${h * 1.1},${h * 1.1} 0 1 0 0,${h * 1.1}A${h * 0.75},${h * 1.1} 0 1 1 0,${-h * 1.1}Z`;
      break;
    case 'blob':
      d = poly(ring(7, (i) => h * BLOB[i]));
      break;
    case 'jag':
      d = poly([
        [-h * 0.9, -h],
        [h * 0.2, -h * 0.9],
        [-h * 0.1, -h * 0.2],
        [h, -h * 0.1],
        [-h * 0.3, h * 1.1],
        [0, h * 0.25],
        [-h, h * 0.1],
      ]);
      break;
    default: {
      const r = s * 0.26;
      d = `M${-h + r},${-h}H${h - r}Q${h},${-h} ${h},${-h + r}V${h - r}Q${h},${h} ${h - r},${h}H${-h + r}Q${-h},${h} ${-h},${h - r}V${-h + r}Q${-h},${-h} ${-h + r},${-h}Z`;
    }
  }
  shapeCache.set(key, d);
  return d;
}

export function Hold({
  id,
  x,
  y,
  shape = 'square',
  size = HS,
  lit = 0,
  color = AMBER,
  flash = 0,
  opacity = 1,
  dashed = false,
  rot = 0,
  line,
  grey = 0,
}: {
  id: string;
  x: number;
  y: number;
  shape?: Shape;
  size?: number;
  /** 0 dark, 1 lit in `color` */
  lit?: number;
  color?: string;
  flash?: number;
  opacity?: number;
  /** an outline only, not part of the wall */
  dashed?: boolean;
  rot?: number;
  /** outline colour when unlit */
  line?: string;
  /** greyed out, spent */
  grey?: number;
}) {
  if (opacity <= 0.01 || size < 0.5) return null;
  const d = shapePath(shape, size);
  const base = line ?? WALL_C;
  const g = lit * 0.55 + flash * 0.7;
  return (
    <g opacity={opacity}>
      {g > 0.02 && <circle cx={x} cy={y} r={size * (1.05 + flash * 0.5)} fill={glowUrl(id, color)} opacity={clamp(g)} />}
      <path
        d={d}
        transform={`translate(${x.toFixed(1)},${y.toFixed(1)})${rot ? ` rotate(${rot.toFixed(1)})` : ''}`}
        fill={dashed ? 'none' : mix(mix(HOLD_DARK, color, lit * 0.9 + flash * 0.1), '#3a3f48', grey)}
        stroke={dashed ? base : mix(mix(base, AMBER_HI === color ? color : mix(color, '#ffffff', 0.35), lit + flash), '#59606c', grey)}
        strokeWidth={dashed ? 1.8 : 1.6}
        strokeDasharray={dashed ? '5 4' : undefined}
        strokeLinejoin="round"
      />
      {!dashed && shape === 'square' && (
        <line
          x1={x - size * 0.26}
          y1={y - size * 0.32}
          x2={x + size * 0.26}
          y2={y - size * 0.32}
          stroke="#ffffff"
          strokeOpacity={0.14 + lit * 0.35}
          strokeWidth={1.4}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

// ---------------------------------------------------------------- the climber

export interface ClimberProps {
  id: string;
  /** hips */
  x: number;
  y: number;
  color: string;
  /** 0 hanging from holds by its hands, 1 standing */
  pose?: number;
  /** limb alternation, in radians; advance it as it climbs */
  phase?: number;
  /** degrees, about the hips */
  tilt?: number;
  scale?: number;
  glow?: number;
  opacity?: number;
  /** pull the right hand toward `reachTo` (relative to the hips) */
  reach?: number;
  reachTo?: Pt;
  /** fade the figure toward grey */
  grey?: number;
}

const quad = (a: Pt, b: Pt, bend: number): string => {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / len) * bend;
  const cy = my + (dx / len) * bend;
  return `M${a[0].toFixed(1)},${a[1].toFixed(1)}Q${cx.toFixed(1)},${cy.toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
};

/** Where the right hand of a hanging climber is, relative to its hips. */
export const RIGHT_HAND: Pt = [13, -HAND_TO_HIP];

export function Climber({ id, x, y, color, pose = 0, phase = 0, tilt = 0, scale = 1, glow = 0, opacity = 1, reach = 0, reachTo, grey = 0 }: ClimberProps) {
  if (opacity <= 0.01) return null;
  const sa = Math.max(0, Math.sin(phase)) * 7;
  const sb = Math.max(0, -Math.sin(phase)) * 7;
  const P = (cl: Pt, st: Pt): Pt => [lerp(cl[0], st[0], pose), lerp(cl[1], st[1], pose)];
  const handL = P([-13, -HAND_TO_HIP + sa], [-15, 4]);
  let handR = P([13, -HAND_TO_HIP + sb], [15, 4]);
  if (reach > 0 && reachTo) handR = [lerp(handR[0], reachTo[0], reach), lerp(handR[1], reachTo[1], reach)];
  const footL = P([-15, 37 - sb * 0.9], [-9, HIP_TO_FOOT]);
  const footR = P([15, 37 - sa * 0.9], [9, HIP_TO_FOOT]);
  const shoulder: Pt = [0, -33];
  const head: Pt = [0, -45 + Math.sin(phase * 0.5) * 0.6];
  const c = grey > 0 ? mix(color, '#7d8491', grey) : color;
  const sw = 4.4;
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${tilt.toFixed(2)}) scale(${scale})`} opacity={opacity}>
      {glow > 0.01 && <circle cx={0} cy={-14} r={74} fill={glowUrl(id, color)} opacity={glow * 0.6} />}
      {[0, 1].map((layer) => (
        <g key={layer} stroke={layer ? c : '#07090d'} strokeOpacity={layer ? 1 : 0.85} strokeWidth={layer ? sw : sw + 4} strokeLinecap="round" fill="none">
          <path d={quad(shoulder, handL, handL[1] < -40 ? 7 : -6)} />
          <path d={quad(shoulder, handR, handR[1] < -40 ? -7 : 6)} />
          <line x1={shoulder[0]} y1={shoulder[1]} x2={0} y2={0} />
          <path d={quad([0, 0], footL, 7)} />
          <path d={quad([0, 0], footR, -7)} />
        </g>
      ))}
      <circle cx={head[0]} cy={head[1]} r={12} fill="#07090d" opacity={0.85} />
      <circle cx={head[0]} cy={head[1]} r={10} fill={c} />
      <circle cx={head[0] - 3} cy={head[1] - 3.5} r={3.2} fill="#ffffff" opacity={0.32} />
    </g>
  );
}

/** Hips position for a hanging climber with its hands on row r, at x. */
export const hangAt = (x: number, r: number, w: Box = WALL): Pt => [x, holdY(r, w) + HAND_TO_HIP];

// ---------------------------------------------------------------- the braid of two climbers' trails

export const V0 = 1;
export const V1 = 4.6;
/** x of one strand (side +1 amber, -1 cyan) at row v; amp 0 straightens it */
export const strandX = (side: number, v: number, amp = 1, cx = 560) =>
  cx + side * (64 * amp * Math.sin((Math.PI * (v - V0)) / 1.5 + Math.PI / 2) + (1 - amp) * 44);
export const braidPts = (side: number, amp: number, upTo: number, shift: (v: number) => number = () => 0): Pt[] => {
  const pts: Pt[] = [];
  const n = 36;
  for (let i = 0; i <= n; i++) {
    const v = lerp(V0, upTo, i / n);
    pts.push([strandX(side, v, amp) + shift(v), holdY(v)]);
  }
  return pts;
};

// ---------------------------------------------------------------- the trail

const trailLine = d3line<Pt>()
  .x((p) => p[0])
  .y((p) => p[1])
  .curve(curveCatmullRom.alpha(0.5));
export const trailD = (pts: Pt[]) => trailLine(pts) ?? '';

export function Trail({
  d,
  p = 1,
  color,
  width = 4,
  opacity = 1,
  glow = 0.3,
  from = 0,
}: {
  d: string;
  /** how much of it is drawn */
  p?: number;
  color: string;
  width?: number;
  opacity?: number;
  glow?: number;
  /** start of the drawn part (0..1) */
  from?: number;
}) {
  if (opacity <= 0.01 || p - from <= 0.002) return null;
  const dash = `0 ${from.toFixed(4)} ${(p - from).toFixed(4)} 2`;
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {glow > 0 && <path d={d} pathLength={1} stroke={color} strokeWidth={width * 3.2} strokeOpacity={glow} strokeDasharray={dash} />}
      <path d={d} pathLength={1} stroke={color} strokeWidth={width} strokeDasharray={dash} />
    </g>
  );
}

// ---------------------------------------------------------------- the judge

export function Gauge({
  id,
  x,
  y0,
  y1,
  value,
  ticks,
  tickLit = 0,
  opacity = 1,
  glow = 0,
  needle = 1,
  tickColor = WHITE,
}: {
  id: string;
  x: number;
  /** top */
  y0: number;
  /** bottom */
  y1: number;
  /** needle, 0 bottom to 1 top */
  value: number;
  /** tick heights, 0..1, with an opacity each */
  ticks: { u: number; o?: number; w?: number }[];
  tickLit?: number;
  opacity?: number;
  glow?: number;
  needle?: number;
  tickColor?: string;
}) {
  if (opacity <= 0.01) return null;
  const ny = lerp(y1, y0, clamp(value));
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <ellipse cx={x} cy={(y0 + y1) / 2} rx={46} ry={(y1 - y0) / 2 + 40} fill={glowUrl(id, WHITE)} opacity={glow * 0.45} />
      )}
      <rect x={x - 6} y={y0} width={12} height={y1 - y0} rx={6} fill="#141821" stroke={WHITE} strokeOpacity={0.6 + glow * 0.4} strokeWidth={1.6} />
      {ticks.map((tk, i) => {
        const ty = lerp(y1, y0, tk.u);
        const w = tk.w ?? 14;
        return (
          <line
            key={i}
            x1={x - 10 - w}
            y1={ty}
            x2={x - 10}
            y2={ty}
            stroke={mix('#5f6778', tickColor, tickLit)}
            strokeOpacity={tk.o ?? 1}
            strokeWidth={2}
            strokeLinecap="round"
          />
        );
      })}
      {needle > 0.01 && (
        <g opacity={needle}>
          <line x1={x - 8} y1={ny} x2={x + 10} y2={ny} stroke={WHITE} strokeWidth={3} strokeLinecap="round" />
          <polygon points={`${x + 10},${ny} ${x + 30},${ny - 10} ${x + 30},${ny + 10}`} fill={WHITE} />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- the rule

const gearCache = new Map<string, { body: string; teeth: string[] }>();
function gearGeom(r: number, n: number) {
  const key = `${r}-${n}`;
  const hit = gearCache.get(key);
  if (hit) return hit;
  const ri = r * 0.8;
  const pts: Pt[] = [];
  const teeth: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = (Math.PI * 2) / n;
    const at = (aa: number, rr: number): Pt => [Math.cos(aa) * rr, Math.sin(aa) * rr];
    const t0 = at(a - w * 0.22, r);
    const t1 = at(a + w * 0.22, r);
    const b0 = at(a - w * 0.3, ri);
    const b1 = at(a + w * 0.3, ri);
    const m = at(a + w * 0.5, ri);
    pts.push(b0, t0, t1, b1, m);
    teeth.push(poly([b0, t0, t1, b1]));
  }
  const g = { body: poly(pts), teeth };
  gearCache.set(key, g);
  return g;
}

export function Gear({
  id,
  x,
  y,
  r,
  teeth = 10,
  rot = 0,
  opacity = 1,
  glow = 0,
  bolt = 0,
  lit,
  color = WHITE,
  fill = '#171a21',
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  teeth?: number;
  /** degrees */
  rot?: number;
  opacity?: number;
  glow?: number;
  /** the bracket and bolts that hold it still */
  bolt?: number;
  /** per-tooth brightness */
  lit?: number[];
  color?: string;
  fill?: string;
}) {
  if (opacity <= 0.01) return null;
  const g = gearGeom(r, teeth);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <circle cx={x} cy={y} r={r * 1.9} fill={glowUrl(id, WHITE)} opacity={glow * 0.55} />}
      {bolt > 0.01 && (
        <g opacity={bolt}>
          <rect x={x - r * 1.1} y={y + r * 0.55} width={r * 2.2} height={r * 0.36} rx={3} fill="#2a2f3a" stroke={GREY} strokeWidth={1.2} />
          {[-0.78, 0.78].map((u) => (
            <g key={u}>
              <circle cx={x + u * r} cy={y + r * 0.73} r={r * 0.1} fill="#4a5161" stroke={WHITE} strokeOpacity={0.7} strokeWidth={1} />
              <line x1={x + u * r - r * 0.06} y1={y + r * 0.73} x2={x + u * r + r * 0.06} y2={y + r * 0.73} stroke={WHITE} strokeWidth={1} />
            </g>
          ))}
        </g>
      )}
      <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(2)})`}>
        <path d={g.body} fill={fill} stroke={color} strokeWidth={2} strokeLinejoin="round" />
        {lit?.map((u, i) => (u > 0.01 ? <path key={i} d={g.teeth[i]} fill={color} opacity={u} /> : null))}
        <circle r={r * 0.56} fill="none" stroke={color} strokeOpacity={0.45} strokeWidth={1.4} />
        <circle r={r * 0.24} fill="#0c0e13" stroke={color} strokeWidth={2} />
        {bolt > 0.01 && <path d={poly(ring(6, () => r * 0.13, 0))} fill={GREY} opacity={bolt} />}
      </g>
    </g>
  );
}

/** Angle (radians, from +x) of tooth i on a gear with n teeth, before rotation. */
export const toothAngle = (i: number, n: number) => (i / n) * Math.PI * 2;

// ---------------------------------------------------------------- words

export function Label({
  x,
  y,
  text,
  size = 30,
  color = TEXT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={UI}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      opacity={opacity}
      textAnchor={anchor}
      letterSpacing={size > 40 ? -0.5 : 0}
      stroke="#07090d"
      strokeOpacity={0.75}
      strokeWidth={Math.max(3, size * 0.16)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

// ---------------------------------------------------------------- dust in the air

const MOTES = (() => {
  const rand = mulberry32(41);
  return Array.from({ length: 26 }, () => ({ x: rand(), y: rand(), v: 0.012 + rand() * 0.02, r: 0.8 + rand() * 1.4, ph: rand() * 6.28 }));
})();
export function Motes({ t, x, y, w, h, opacity = 1 }: { t: number; x: number; y: number; w: number; h: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {MOTES.map((m, i) => {
        const yy = (((m.y - t * m.v) % 1) + 1) % 1;
        const edge = Math.min(yy, 1 - yy) * 6;
        return (
          <circle key={i} cx={x + m.x * w + Math.sin(t * 0.3 + m.ph) * 10} cy={y + yy * h} r={m.r} fill="#cfd6e2" opacity={0.35 * clamp(edge)} />
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------- the three stages' outlines

export function Outline({
  x,
  y,
  w,
  h,
  p = 1,
  lit = 0,
  opacity = 1,
  color = WHITE,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  p?: number;
  lit?: number;
  opacity?: number;
  color?: string;
}) {
  if (opacity <= 0.01 || p <= 0.002) return null;
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={18}
      fill="none"
      stroke={color}
      strokeOpacity={(0.3 + 0.7 * lit) * opacity}
      strokeWidth={1.6 + lit * 1.2}
      pathLength={1}
      strokeDasharray={`${p} 2`}
    />
  );
}

// Training: the recurring cast.
// The ball is always a gold marble, the thing training moves. The bowl is always the same blue well of
// contour lines, bright in the deep centre and dim at the rim, with a small white cross at its bottom.
// The step-size dial is always a cream half-circle gauge with a needle. Rose always means trouble
// (divergence, the noise cloud), green always means right. Momentum is violet, Adam is teal.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ───────────────────────────────────────────────────────────────
export const INK = '#f1f5f9';
export const SOFT = '#cbd5e1';
export const DIM = '#94a3b8';
export const BALL = '#ffd166';
export const BOWL = '#1f6fb2';
export const BOWL_LIT = '#4fa3e8';
export const BOWL_HI = '#a8d4ff';
export const DIAL = '#f4f1de';
export const NOISE = '#ef476f';
export const RIGHT = '#34d399';
export const MOM = '#b69cff';
export const ADAM = '#2dd4bf';
export const HALO = '#060a12';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ───────────────────────────────────────────────────────────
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

export type Pt = readonly [number, number];
export type Map2 = (p: Pt) => Pt;

/** Position at a fractional step index along a list of points. */
export function along(pts: readonly Pt[], f: number): Pt {
  const g = Math.max(0, Math.min(pts.length - 1, f));
  const i = Math.floor(g);
  if (i >= pts.length - 1) return pts[pts.length - 1];
  const t = g - i;
  const a = pts[i];
  const b = pts[i + 1];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// ── text ──────────────────────────────────────────────────────────────────
/** Stage text with a dark halo, so it stays readable over contours and paths. */
export function Txt({
  x,
  y,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 600,
  opacity = 1,
  family = ui,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  family?: string;
  children: ReactNode;
}) {
  if (opacity <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={family}
      opacity={opacity}
      stroke={HALO}
      strokeWidth={Math.max(4, size * 0.18)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── arrows ────────────────────────────────────────────────────────────────
/** A thick arrow from (x1,y1) to (x2,y2), drawn grown to `grow` of its length. */
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  color,
  width = 5,
  head = 16,
  grow = 1,
  opacity = 1,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width?: number;
  head?: number;
  grow?: number;
  opacity?: number;
}) {
  if (opacity <= 0.002 || grow <= 0.002) return null;
  const ex = lerp(x1, x2, grow);
  const ey = lerp(y1, y2, grow);
  const dx = ex - x1;
  const dy = ey - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return null;
  const ux = dx / len;
  const uy = dy / len;
  const h = Math.min(head, len * 0.6);
  const bx = ex - ux * h;
  const by = ey - uy * h;
  const w = h * 0.55;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={HALO} strokeWidth={width + 4} strokeLinecap="round" opacity={0.6} />
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path d={`M${ex},${ey} L${bx - uy * w},${by + ux * w} L${bx + uy * w},${by - ux * w} Z`} fill={color} />
    </g>
  );
}

// ── the ball ──────────────────────────────────────────────────────────────
/** Gradient defs for a marble of one colour; render once per chapter, inside the SVG. */
export function MarbleDefs({ id, color = BALL }: { id: string; color?: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-body`} cx="35%" cy="32%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="28%" stopColor={mix(color, '#ffffff', 0.35)} />
        <stop offset="70%" stopColor={color} />
        <stop offset="100%" stopColor={mix(color, '#3a2400', 0.55)} />
      </radialGradient>
      <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={color} stopOpacity={0.55} />
        <stop offset="100%" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/** The marble: a lit sphere with a soft glow. `id` must match a MarbleDefs. */
export function Marble({ id, x, y, r = 14, opacity = 1 }: { id: string; x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 3} fill={`url(#${id}-glow)`} />
      <circle cx={x + r * 0.15} cy={y + r * 0.25} r={r * 1.02} fill={HALO} opacity={0.55} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-body)`} />
    </g>
  );
}

/** A path through screen points, drawn up to a fractional index, with a dot at every step. */
export function Trail({
  pts,
  upto,
  color,
  width = 3.5,
  opacity = 1,
  dots = true,
  dotR = 3.2,
  maxDots = 400,
}: {
  pts: readonly Pt[];
  upto: number;
  color: string;
  width?: number;
  opacity?: number;
  dots?: boolean;
  dotR?: number;
  maxDots?: number;
}) {
  if (opacity <= 0.002 || upto <= 0 || pts.length < 2) return null;
  const end = Math.min(pts.length - 1, upto);
  const n = Math.floor(end);
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 1; i <= n; i++) d += `L${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)}`;
  const [hx, hy] = along(pts, end);
  if (end > n) d += `L${hx.toFixed(1)},${hy.toFixed(1)}`;
  const every = Math.max(1, Math.ceil(n / maxDots));
  const marks: ReactNode[] = [];
  if (dots) for (let i = 0; i <= n; i += every) marks.push(<circle key={i} cx={pts[i][0]} cy={pts[i][1]} r={dotR} fill={color} />);
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={HALO} strokeWidth={width + 4} strokeLinejoin="round" strokeLinecap="round" opacity={0.55} />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" opacity={0.92} />
      {marks}
    </g>
  );
}

// ── the bowl ──────────────────────────────────────────────────────────────
/** A loss bowl around a minimum: ½ dᵀHd + q·|d|⁴ in world units. */
export interface BowlShape {
  /** the minimum, in world units */
  min: Pt;
  hxx: number;
  hxy: number;
  hyy: number;
  /** isotropic quartic that steepens the rim (0 for a pure quadratic) */
  q?: number;
}

/** Height above the minimum for a world point. */
export function bowlHeight(b: BowlShape, x: number, y: number) {
  const dx = x - b.min[0];
  const dy = y - b.min[1];
  const r2 = dx * dx + dy * dy;
  return 0.5 * (b.hxx * dx * dx + 2 * b.hxy * dx * dy + b.hyy * dy * dy) + (b.q ?? 0) * r2 * r2;
}

/** Exact level lines of the bowl (polar about its minimum), mapped to the screen. */
export function bowlRings(b: BowlShape, levels: readonly number[], map: Map2, samples = 120): Pt[][] {
  const q = b.q ?? 0;
  if (q === 0) {
    // a pure quadratic: exact ellipses along the eigenvectors of H, sampled evenly in their own angle
    const tr = b.hxx + b.hyy;
    const det = b.hxx * b.hyy - b.hxy * b.hxy;
    const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
    const l1 = tr / 2 - disc;
    const l2 = tr / 2 + disc;
    const ang = Math.abs(b.hxy) < 1e-12 ? (b.hxx <= b.hyy ? 0 : Math.PI / 2) : Math.atan2(l1 - b.hxx, b.hxy);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    return levels.map((c) => {
      const ra = Math.sqrt((2 * c) / l1);
      const rb = Math.sqrt((2 * c) / l2);
      const ring: Pt[] = [];
      for (let k = 0; k < samples; k++) {
        const t = (2 * Math.PI * k) / samples;
        const u = ra * Math.cos(t);
        const v = rb * Math.sin(t);
        ring.push(map([b.min[0] + u * ca - v * sa, b.min[1] + u * sa + v * ca]));
      }
      return ring;
    });
  }
  return levels.map((c) => {
    const ring: Pt[] = [];
    for (let k = 0; k < samples; k++) {
      const th = (2 * Math.PI * k) / samples;
      const ux = Math.cos(th);
      const uy = Math.sin(th);
      const A = b.hxx * ux * ux + 2 * b.hxy * ux * uy + b.hyy * uy * uy;
      // ½A·r² + q·r⁴ = c, solved for r²
      const r2 = q > 0 ? (-0.5 * A + Math.sqrt(0.25 * A * A + 4 * q * c)) / (2 * q) : (2 * c) / A;
      const r = Math.sqrt(r2);
      ring.push(map([b.min[0] + r * ux, b.min[1] + r * uy]));
    }
    return ring;
  });
}

export const ringPath = (ring: readonly Pt[]) =>
  ring.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('') + 'Z';

/**
 * The blue bowl: nested filled level lines (deep centre bright, rim dim), a lit rim on each line,
 * and beads of light drifting slowly round the rings (`flow` grows steadily through a chapter).
 * `reveal` 0..1 grows the rings out from the centre.
 */
export function Bowl({
  rings,
  paths,
  center,
  reveal = 1,
  flow = 0,
  opacity = 1,
  beads = 10,
  cross = 1,
}: {
  rings: readonly Pt[][];
  paths: readonly string[];
  center: Pt;
  reveal?: number;
  flow?: number;
  opacity?: number;
  beads?: number;
  cross?: number;
}) {
  if (opacity <= 0.002) return null;
  const n = rings.length;
  const layers: ReactNode[] = [];
  const marks: ReactNode[] = [];
  for (let k = n - 1; k >= 0; k--) {
    const u = stag(reveal, k, n, 2);
    if (u <= 0) continue;
    const depth = 1 - k / Math.max(1, n - 1); // 1 at the centre
    layers.push(
      <path
        key={k}
        d={paths[k]}
        fill={BOWL_LIT}
        fillOpacity={0.05 * u}
        stroke={mix(BOWL, BOWL_HI, 0.25 + 0.6 * depth)}
        strokeOpacity={(0.35 + 0.5 * depth) * u}
        strokeWidth={1.4 + 1.2 * depth}
      />,
    );
    if (beads > 0 && k % 2 === 0) {
      const ring = rings[k];
      const m = ring.length;
      const dir = k % 4 === 0 ? 1 : -1;
      for (let j = 0; j < beads; j++) {
        const f = ((((j / beads + dir * flow * (0.6 / (1 + k * 0.15))) % 1) + 1) % 1) * m;
        const p = along([...ring, ring[0]], f);
        marks.push(<circle key={`${k}-${j}`} cx={p[0]} cy={p[1]} r={1.6 + 1.2 * depth} fill={BOWL_HI} opacity={(0.25 + 0.5 * depth) * u} />);
      }
    }
  }
  const cu = cross * clamp01(reveal * 3);
  return (
    <g opacity={opacity}>
      {layers}
      {marks}
      {cu > 0 && (
        <g opacity={cu} stroke={INK} strokeWidth={3} strokeLinecap="round">
          <line x1={center[0] - 9} y1={center[1] - 9} x2={center[0] + 9} y2={center[1] + 9} />
          <line x1={center[0] - 9} y1={center[1] + 9} x2={center[0] + 9} y2={center[1] - 9} />
        </g>
      )}
    </g>
  );
}

// ── the step-size dial ────────────────────────────────────────────────────
export interface DialTick {
  v: number;
  color: string;
  opacity: number;
  label?: string;
}

/** Half-circle gauge with a needle. `max` is the right end of the arc; values are drawn to scale. */
export function Dial({
  cx,
  cy,
  r = 72,
  max,
  value,
  opacity = 1,
  ticks = [],
  readout,
  readoutColor = DIAL,
  caption = 'learning rate',
  captionOpacity = 1,
}: {
  cx: number;
  cy: number;
  r?: number;
  max: number;
  value: number;
  opacity?: number;
  ticks?: DialTick[];
  readout?: string;
  readoutColor?: string;
  caption?: string;
  captionOpacity?: number;
}) {
  if (opacity <= 0.002) return null;
  const ang = (v: number) => Math.PI * (1 - clamp01(v / max));
  const pt = (v: number, rr: number): Pt => [cx + rr * Math.cos(ang(v)), cy - rr * Math.sin(ang(v))];
  const arc = (v0: number, v1: number, rr: number) => {
    const [ax, ay] = pt(v0, rr);
    const [bx, by] = pt(v1, rr);
    return `M${ax},${ay} A${rr},${rr} 0 0 1 ${bx},${by}`;
  };
  const [nx, ny] = pt(value, r * 0.92);
  return (
    <g opacity={opacity}>
      <circle cx={cx} cy={cy - r * 0.2} r={r * 1.45} fill={HALO} opacity={0.55} />
      <path d={arc(0, max, r)} fill="none" stroke="#3b4658" strokeWidth={12} strokeLinecap="round" />
      {value > max * 0.003 && <path d={arc(0, Math.min(value, max), r)} fill="none" stroke={DIAL} strokeWidth={12} strokeLinecap="round" opacity={0.9} />}
      {ticks.map((t, i) => {
        if (t.opacity <= 0.002) return null;
        const [ax, ay] = pt(t.v, r - 14);
        const [bx, by] = pt(t.v, r + 16);
        return (
          <g key={i} opacity={t.opacity}>
            <line x1={ax} y1={ay} x2={bx} y2={by} stroke={HALO} strokeWidth={9} strokeLinecap="round" />
            <line x1={ax} y1={ay} x2={bx} y2={by} stroke={t.color} strokeWidth={5} strokeLinecap="round" />
          </g>
        );
      })}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={HALO} strokeWidth={9} strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={DIAL} strokeWidth={5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={9} fill={DIAL} />
      <Txt x={cx} y={cy - r - 24} size={24} color={SOFT} anchor="middle" opacity={captionOpacity}>
        {caption}
      </Txt>
      {readout && (
        <Txt x={cx} y={cy + 42} size={readout.length > 13 ? 26 : 34} color={readoutColor} anchor="middle" weight={700}>
          {readout}
        </Txt>
      )}
    </g>
  );
}

/** Stage backdrop with a faint lift of light behind the hero. */
export function Backdrop({ id, cx = 640, cy = 340 }: { id: string; cx?: number; cy?: number }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-lift`} cx={cx} cy={cy} r={620} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={BOWL} stopOpacity={0.16} />
          <stop offset="100%" stopColor={BOWL} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={1280} height={720} fill={colors.BG} />
      <rect width={1280} height={720} fill={`url(#${id}-lift)`} />
    </>
  );
}

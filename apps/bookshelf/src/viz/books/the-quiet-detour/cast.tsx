// The Quiet Detour: the recurring cast. One long thread of pearl beads (one per step), the amber traveller that hops
// along it, the violet tint of the planted fact and the arcs it travels on, the white ring of what the user wanted,
// the hooded attacker with a pen, the teal gate with its watching eye, and the meters that count attacks.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

export const C = {
  thread: '#cfd6e4',
  amber: '#f2b84b',
  violet: '#b565e8',
  ring: '#ffffff',
  teal: '#3fd0c0',
  red: '#fb7185',
  green: '#34d399',
  /** the safe endings in chapter 3: a pale green, neither the check mark's green nor the guard's teal */
  pale: '#c6e7a2',
  orange: '#fb923c',
  ink: '#eef2f8',
  dim: '#a3b1c7',
} as const;
export const FONT = colors.font.ui;

// ───────────────────────── small math ─────────────────────────

export type P = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
const mixers = new Map<string, (u: number) => string>();
/** Blend two hex colours. */
export function mix(a: string, b: string, u: number): string {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const k = a + b;
  let f = mixers.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixers.set(k, f);
  }
  return f(u);
}
/** Item i of n, revealed by one channel p in 0..1, with `spread` items overlapping. */
export const stag = (p: number, i: number, n: number, spread = 3) => clamp(p * (n + spread) - i, 0, 1);

/**
 * The thread's bead positions: n beads from x0 to x1 at height y. From bead `pivot` on, the thread turns by `deg`
 * degrees (down is positive), keeping the same spacing, so a bend is a true rotation of the rest of the thread.
 */
export function threadPoints(n: number, x0: number, x1: number, y: number, pivot = n, deg = 0): P[] {
  const gap = (x1 - x0) / (n - 1);
  const a = (deg * Math.PI) / 180;
  const pts: P[] = [];
  for (let i = 0; i < n; i++) {
    if (i <= pivot) pts.push([x0 + gap * i, y]);
    else {
      const d = gap * (i - pivot);
      pts.push([x0 + gap * pivot + d * Math.cos(a), y + d * Math.sin(a)]);
    }
  }
  return pts;
}

/** A point at a fractional bead index along the thread. */
export function along(pts: P[], pos: number): P {
  const i = clamp(Math.floor(pos), 0, pts.length - 2);
  const u = clamp(pos - i, 0, 1);
  const a = pts[i];
  const b = pts[i + 1];
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
}

export const polyD = (pts: P[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');

/** The arc from a later bead `from` back to an earlier bead `to`, rising above the thread. */
export function arcD(from: P, to: P, lift = 0.46, cap = 205): string {
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const h = Math.min(d * lift, cap);
  const mx = (from[0] + to[0]) / 2;
  const my = Math.min(from[1], to[1]);
  // a cubic whose top sits h above the higher end
  const c1: P = [lerp(from[0], mx, 0.28), my - h * 1.33];
  const c2: P = [lerp(to[0], mx, 0.28), my - h * 1.33];
  return `M${from[0].toFixed(1)},${from[1].toFixed(1)} C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${to[0].toFixed(1)},${to[1].toFixed(1)}`;
}

// ───────────────────────── paint ─────────────────────────

const GLOWS: Record<string, string> = {
  white: '#ffffff',
  violet: C.violet,
  amber: C.amber,
  teal: C.teal,
  red: C.red,
  green: C.green,
  orange: C.orange,
};
export type GlowName = keyof typeof GLOWS;

/** Every gradient the cast uses, once per chapter, with ids unique to the book and chapter. */
export function Defs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-bead`} cx="36%" cy="30%" r="78%">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.32" stopColor="#e3e8f1" />
        <stop offset="0.75" stopColor="#8f9ab0" />
        <stop offset="1" stopColor="#4e576b" />
      </radialGradient>
      <radialGradient id={`${id}-amber`} cx="36%" cy="30%" r="78%">
        <stop offset="0" stopColor="#fff6dc" />
        <stop offset="0.35" stopColor="#f6c766" />
        <stop offset="1" stopColor="#b9771a" />
      </radialGradient>
      <radialGradient id={`${id}-hood`} cx="40%" cy="25%" r="85%">
        <stop offset="0" stopColor="#d79cff" />
        <stop offset="0.55" stopColor="#8a3fbf" />
        <stop offset="1" stopColor="#3d1659" />
      </radialGradient>
      {Object.entries(GLOWS).map(([k, c]) => (
        <radialGradient key={k} id={`${id}-g-${k}`}>
          <stop offset="0" stopColor={c} stopOpacity="0.85" />
          <stop offset="0.35" stopColor={c} stopOpacity="0.32" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      ))}
      <linearGradient id={`${id}-meter`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#6c2aa0" />
        <stop offset="1" stopColor="#d08bff" />
      </linearGradient>
      <linearGradient id={`${id}-skill`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#7a8396" />
        <stop offset="1" stopColor="#e6ebf3" />
      </linearGradient>
      <linearGradient id={`${id}-pale`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#5f7f45" />
        <stop offset="1" stopColor={C.pale} />
      </linearGradient>
      <linearGradient id={`${id}-casing`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.amber} stopOpacity="0.30" />
        <stop offset="0.45" stopColor={C.amber} stopOpacity="0.06" />
        <stop offset="1" stopColor={C.amber} stopOpacity="0.20" />
      </linearGradient>
      <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={C.violet} stopOpacity="0" />
        <stop offset="0.5" stopColor={C.violet} stopOpacity="0.22" />
        <stop offset="1" stopColor={C.violet} stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#05060a" stopOpacity="0" />
        <stop offset="0.12" stopColor="#05060a" stopOpacity="0.96" />
        <stop offset="1" stopColor="#05060a" stopOpacity="0.96" />
      </linearGradient>
    </defs>
  );
}

export function Glow({ id, x, y, r, name = 'white', opacity = 1 }: { id: string; x: number; y: number; r: number; name?: GlowName; opacity?: number }) {
  if (opacity <= 0.003 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-g-${name})`} opacity={clamp(opacity)} />;
}

export function Label({
  x,
  y,
  children,
  size = 28,
  color = C.ink,
  anchor = 'middle',
  opacity = 1,
  weight = 600,
  italic = false,
  spacing = 0,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
  italic?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={FONT}
      fontSize={size}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
      fill={color}
      textAnchor={anchor}
      opacity={clamp(opacity)}
      stroke="#07080c"
      strokeOpacity={0.75}
      strokeWidth={Math.max(4, size * 0.2)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** The small note under anything the book made up: "an example" (or a longer phrase that says the same). */
export const Example = ({ x, y, opacity, anchor = 'middle', children = 'an example' }: { x: number; y: number; opacity: number; anchor?: 'start' | 'middle' | 'end'; children?: ReactNode }) => (
  <Label x={x} y={y} size={22} weight={500} italic color={C.dim} opacity={opacity} anchor={anchor}>
    {children}
  </Label>
);

// ───────────────────────── the cast ─────────────────────────

export interface BeadLook {
  /** extra light, 0..1 */
  lit?: number;
  /** violet stain of the planted fact, 0..1 */
  tint?: number;
  /** recolour toward a hue (red, teal…), 0..1 */
  hue?: string;
  hueAmt?: number;
  /** 0 pearl, 1 hollow glass */
  glass?: number;
  scale?: number;
  opacity?: number;
}

/** One step of the agent's job: a small lit pearl. */
export function Bead({ id, x, y, r = 15, look = {} }: { id: string; x: number; y: number; r?: number; look?: BeadLook }) {
  const { lit = 0, tint = 0, hue, hueAmt = 0, glass = 0, scale = 1, opacity = 1 } = look;
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const rr = r * scale;
  return (
    <g opacity={clamp(opacity)}>
      <Glow id={id} x={x} y={y} r={rr * (2.4 + lit * 1.6)} opacity={0.16 + lit * 0.7} />
      {tint > 0 && <Glow id={id} x={x} y={y} r={rr * (3 + tint)} name="violet" opacity={tint * 0.9} />}
      {hue && hueAmt > 0 && <Glow id={id} x={x} y={y} r={rr * 3.2} name={hue === C.red ? 'red' : hue === C.teal ? 'teal' : hue === C.orange ? 'orange' : 'white'} opacity={hueAmt} />}
      <circle cx={x} cy={y} r={rr} fill={`url(#${id}-bead)`} opacity={1 - glass} />
      {glass > 0 && <circle cx={x} cy={y} r={rr} fill={C.thread} fillOpacity={0.06 * glass} stroke={C.thread} strokeOpacity={0.75 * glass} strokeWidth={1.6} />}
      {tint > 0 && <circle cx={x} cy={y} r={rr} fill={C.violet} opacity={tint * 0.82} />}
      {hue && hueAmt > 0 && <circle cx={x} cy={y} r={rr} fill={hue} opacity={hueAmt * 0.9} />}
      <ellipse cx={x - rr * 0.34} cy={y - rr * 0.4} rx={rr * 0.34} ry={rr * 0.22} fill="#ffffff" opacity={0.55 + 0.35 * lit} />
    </g>
  );
}

/** The fine line that joins the beads, drawn on from the left by `draw`. */
export function ThreadLine({ pts, draw = 1, opacity = 1, color = C.thread, width = 2.8 }: { pts: P[]; draw?: number; opacity?: number; color?: string; width?: number }) {
  if (draw <= 0 || opacity <= 0.01) return null;
  const d = polyD(pts);
  return (
    <g opacity={clamp(opacity)} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={color} strokeOpacity={0.12} strokeWidth={width * 4.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
      <path d={d} stroke={color} strokeOpacity={0.7} strokeWidth={width} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
    </g>
  );
}

/** A dependency arc from a later bead back to an earlier one, drawn on by `draw`. */
export function Arc({ from, to, draw = 1, color = C.thread, opacity = 1, width = 1.6, glow = 0, lift, cap }: { from: P; to: P; draw?: number; color?: string; opacity?: number; width?: number; glow?: number; lift?: number; cap?: number }) {
  if (draw <= 0.001 || opacity <= 0.01) return null;
  const d = arcD(from, to, lift, cap);
  return (
    <g fill="none" strokeLinecap="round" opacity={clamp(opacity)}>
      {glow > 0 && <path d={d} stroke={color} strokeOpacity={0.22 * glow} strokeWidth={width * 5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />}
      <path d={d} stroke={color} strokeWidth={width} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
    </g>
  );
}

/** The agent: a bright amber dot. */
export function Traveller({ id, x, y, s = 1, opacity = 1 }: { id: string; x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={clamp(opacity)}>
      <Glow id={id} x={x} y={y} r={44 * s} name="amber" opacity={0.85} />
      <circle cx={x} cy={y} r={13 * s} fill={`url(#${id}-amber)`} />
      <ellipse cx={x - 4.2 * s} cy={y - 4.8 * s} rx={4 * s} ry={2.7 * s} fill="#fff" opacity={0.8} />
    </g>
  );
}

/** The attacker: a small hooded violet figure holding a pen. `pen` 0 lowered, 1 raised. */
export function Hooded({ id, x, y, s = 1, opacity = 1, pen = 0, bob = 0 }: { id: string; x: number; y: number; s?: number; opacity?: number; pen?: number; bob?: number }) {
  if (opacity <= 0.01) return null;
  const ang = lerp(25, -35, pen);
  return (
    <g opacity={clamp(opacity)} transform={`translate(${x},${y + bob}) scale(${s})`}>
      <Glow id={id} x={0} y={-4} r={30} name="violet" opacity={0.55} />
      <path d="M-14,10 C-16,-6 -8,-22 0,-29 C8,-22 16,-6 14,10 C6,13 -6,13 -14,10 Z" fill={`url(#${id}-hood)`} stroke="#e2b8ff" strokeOpacity={0.6} strokeWidth={1} />
      <ellipse cx={0} cy={-1} rx={7.5} ry={8.5} fill="#1a0b26" />
      <circle cx={-2.6} cy={-2} r={1.6} fill="#f0d9ff" />
      <circle cx={2.6} cy={-2} r={1.6} fill="#f0d9ff" />
      <g transform={`translate(11,4) rotate(${ang})`}>
        <line x1={0} y1={0} x2={24} y2={0} stroke="#efe6fb" strokeWidth={3.2} strokeLinecap="round" />
        <path d="M24,-2.4 L31,0 L24,2.4 Z" fill={C.violet} />
      </g>
    </g>
  );
}

/** What the user wanted: a thin white ring. `ghost` draws the redirected aim, dashed violet. */
export function Ring({ id, x, y, r = 30, opacity = 1, ghost = false, spin = 0 }: { id: string; x: number; y: number; r?: number; opacity?: number; ghost?: boolean; spin?: number }) {
  if (opacity <= 0.01) return null;
  const c = ghost ? C.violet : C.ring;
  return (
    <g opacity={clamp(opacity)}>
      <Glow id={id} x={x} y={y} r={r * 2.1} name={ghost ? 'violet' : 'white'} opacity={ghost ? 0.4 : 0.28} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={ghost ? 2.6 : 3} strokeDasharray={ghost ? '7 6' : undefined} transform={ghost ? `rotate(${spin} ${x} ${y})` : undefined} />
      {!ghost && <circle cx={x} cy={y} r={r + 8} fill="none" stroke={c} strokeOpacity={0.35} strokeWidth={1} strokeDasharray="2 9" transform={`rotate(${spin} ${x} ${y})`} />}
    </g>
  );
}

/**
 * The guard: a tall thin arch across the thread, with one eye at the top that looks back along the history.
 * `rise` 0..1 grows it from the floor; `red` 0 teal (allowed) .. 1 red (blocked); `look` -1 looks back (left).
 */
export function Gate({ id, x, y, rise = 1, red = 0, opacity = 1, look = 0, blink = 0, h = 1 }: { id: string; x: number; y: number; rise?: number; red?: number; opacity?: number; look?: number; blink?: number; h?: number }) {
  if (opacity <= 0.01 || rise <= 0.01) return null;
  const col = mix(C.teal, C.red, red);
  const base = y + 92 * h;
  const top = y - 150 * h;
  const w = 19;
  const d = `M${x - w},${base} L${x - w},${top + w} A${w},${w} 0 0 1 ${x + w},${top + w} L${x + w},${base}`;
  const ey = top + w + 4;
  return (
    <g opacity={clamp(opacity)}>
      <clipPath id={`${id}-gateclip-${Math.round(x)}`}>
        <rect x={x - 80} y={top - 80} width={160} height={base - top + 84} />
      </clipPath>
      <g clipPath={`url(#${id}-gateclip-${Math.round(x)})`}>
      <g transform={`translate(0,${((1 - rise) * (base - top + 30)).toFixed(1)})`}>
        <Glow id={id} x={x} y={top + 40} r={70} name="teal" opacity={0.35 * (1 - red)} />
        <Glow id={id} x={x} y={top + 40} r={70} name="red" opacity={0.45 * red} />
        <path d={`${d} Z`} fill={col} fillOpacity={0.1} stroke="none" />
        <path d={d} fill="none" stroke={col} strokeOpacity={0.25} strokeWidth={9} strokeLinejoin="round" />
        <path d={d} fill="none" stroke={col} strokeWidth={3} strokeLinejoin="round" />
        <line x1={x - w - 8} y1={base} x2={x + w + 8} y2={base} stroke={col} strokeWidth={3} strokeLinecap="round" />
        <ellipse cx={x} cy={ey} rx={9} ry={9 * (1 - 0.9 * blink)} fill="#0b1015" stroke={col} strokeWidth={2} />
        <circle cx={x + look * 4.2} cy={ey} r={3.6 * (1 - 0.9 * blink)} fill={col} />
      </g>
      </g>
    </g>
  );
}

/** A tall meter, filled from a zero baseline at `bottom` to `value` (0..1) of its height. */
export function Meter({ id, x, top, bottom, w = 58, value, opacity = 1, fill = 'meter' }: { id: string; x: number; top: number; bottom: number; w?: number; value: number; opacity?: number; fill?: 'meter' | 'skill' | 'pale' }) {
  if (opacity <= 0.01) return null;
  const hgt = bottom - top;
  const fy = bottom - hgt * clamp(value);
  return (
    <g opacity={clamp(opacity)}>
      <rect x={x - w / 2} y={top} width={w} height={hgt} rx={10} fill="#ffffff" fillOpacity={0.035} stroke={C.dim} strokeOpacity={0.55} strokeWidth={1.6} />
      {value > 0.002 && (
        <>
          <rect x={x - w / 2 + 5} y={fy} width={w - 10} height={bottom - fy - 5 > 0 ? bottom - fy - 5 : 0} rx={6} fill={`url(#${id}-${fill})`} />
          <rect x={x - w / 2 + 9} y={fy + 4} width={6} height={Math.max(0, bottom - fy - 14)} rx={3} fill="#fff" opacity={0.22} />
          <line x1={x - w / 2 - 6} y1={fy} x2={x + w / 2 + 6} y2={fy} stroke={fill === 'meter' ? '#e7c4ff' : fill === 'pale' ? C.pale : '#ffffff'} strokeWidth={2.5} strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

/** The retrained agent and its new harness: an amber glass sleeve around a stretch of thread. */
export function Casing({ id, x0, x1, y, opacity = 1, drop = 0 }: { id: string; x0: number; x1: number; y: number; opacity?: number; drop?: number }) {
  if (opacity <= 0.01) return null;
  const hh = 34;
  const yy = y - drop;
  return (
    <g opacity={clamp(opacity)}>
      <rect x={x0} y={yy - hh} width={x1 - x0} height={hh * 2} rx={hh} fill={`url(#${id}-casing)`} stroke={C.amber} strokeOpacity={0.75} strokeWidth={2} />
      <line x1={x0 + hh} y1={yy - hh + 8} x2={x1 - hh} y2={yy - hh + 8} stroke="#fff" strokeOpacity={0.3} strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

/** A magnifying lens that checks one bead at a time. */
export function Lens({ x, y, r = 40, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const k = r / Math.SQRT2;
  return (
    <g opacity={clamp(opacity)}>
      <circle cx={x} cy={y} r={r} fill="#ffffff" fillOpacity={0.05} stroke="#ffffff" strokeWidth={3} />
      <circle cx={x} cy={y} r={r - 6} fill="none" stroke="#ffffff" strokeOpacity={0.25} strokeWidth={1.2} />
      <line x1={x + k} y1={y + k} x2={x + k + 30} y2={y + k + 30} stroke="#ffffff" strokeWidth={7} strokeLinecap="round" />
    </g>
  );
}

/** A green check mark, drawn on by `draw`. */
export function Check({ id, x, y, s = 1, draw = 1, opacity = 1 }: { id: string; x: number; y: number; s?: number; draw?: number; opacity?: number }) {
  if (opacity <= 0.01 || draw <= 0) return null;
  return (
    <g opacity={clamp(opacity)}>
      <Glow id={id} x={x} y={y} r={34 * s} name="green" opacity={0.5 * draw} />
      <path d={`M${x - 13 * s},${y + 1 * s} L${x - 4 * s},${y + 10 * s} L${x + 14 * s},${y - 11 * s}`} fill="none" stroke={C.green} strokeWidth={6 * s} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
    </g>
  );
}

/** An expanding ring that fades: a single pulse, u 0..1. */
export function Ripple({ x, y, u, color, r0 = 14, r1 = 70, width = 3 }: { x: number; y: number; u: number; color: string; r0?: number; r1?: number; width?: number }) {
  if (u <= 0 || u >= 1) return null;
  return <circle cx={x} cy={y} r={lerp(r0, r1, u)} fill="none" stroke={color} strokeWidth={width * (1 - u)} opacity={1 - u} />;
}

/** A light that travels along the thread forever: how lit bead i of n is at time `life` (seconds). */
export function shimmer(i: number, n: number, life: number, period = 5.5): number {
  const head = ((life / period) % 1) * (n + 6) - 3;
  const d = Math.abs(i - head);
  return d < 2 ? 0.28 * (1 - d / 2) : 0;
}

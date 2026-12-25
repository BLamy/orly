// The Dropped Bottle: the recurring cast. The arm hangs from an overhead rail and is driven by the policy box that
// rides on it through a cable; the green bottle; the cream bowl on the right; the teal critic ring around the
// gripper; the bench; and small shared parts (labels, the skill folder).
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

export const ARM = '#c9ced6';
export const ARM_DARK = '#6f7782';
export const BOTTLE = '#3f9d6b';
export const BOTTLE_DARK = '#1d5a3b';
export const BOWL = '#efe6d2';
export const BOWL_DARK = '#b8ab8f';
export const TEAL = '#4fd1c5';
export const AMBER = '#fbbf24';
export const INK = '#eef2f7';
export const DIM = '#93a3b8';
export const ICE = '#a9d8ff';
/** the policy's own signal: neutral */
export const SIGNAL = '#aab6c6';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** Item i of n driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
export const pathD = (pts: Pt[], close = false) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';
const rad = (deg: number) => (deg * Math.PI) / 180;
/** rotate a local point by `deg` (clockwise on screen) */
export const rot = (p: Pt, deg: number): Pt => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
};

// ───────────────────────── the bench and the rail ─────────────────────────

export const RAIL_Y = 110;
export const BENCH_Y = 470;

export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-glass`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor={BOTTLE_DARK} />
        <stop offset="0.38" stopColor={BOTTLE} />
        <stop offset="0.62" stopColor="#4fb27e" />
        <stop offset="1" stopColor="#173f2b" />
      </linearGradient>
      <linearGradient id={`${id}-bowl`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={BOWL} />
        <stop offset="1" stopColor={BOWL_DARK} />
      </linearGradient>
      <linearGradient id={`${id}-bowlIn`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#a99d84" />
        <stop offset="1" stopColor="#d9cfb9" />
      </linearGradient>
      <linearGradient id={`${id}-slab`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#8b96a8" stopOpacity="0.16" />
        <stop offset="1" stopColor="#8b96a8" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${id}-steel`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#e4e8ee" />
        <stop offset="1" stopColor="#9aa2ad" />
      </linearGradient>
    </defs>
  );
}

export function Bench({ id, x0 = 70, x1 = 1210, y = BENCH_Y, opacity = 1 }: { id: string; x0?: number; x1?: number; y?: number; opacity?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y} width={x1 - x0} height={70} fill={`url(#${id}-slab)`} />
      <line x1={x0} x2={x1} y1={y} y2={y} stroke="#5d6676" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

export function Rail({ x0 = 50, x1 = 1230, y = RAIL_Y, opacity = 1 }: { x0?: number; x1?: number; y?: number; opacity?: number }) {
  if (opacity < 0.01) return null;
  const bolts: number[] = [];
  for (let x = x0 + 30; x < x1 - 10; x += 120) bolts.push(x);
  return (
    <g opacity={opacity}>
      <line x1={x0} x2={x1} y1={y} y2={y} stroke="#3c4452" strokeWidth={8} strokeLinecap="round" />
      <line x1={x0} x2={x1} y1={y - 2} y2={y - 2} stroke="#5b6472" strokeWidth={2} strokeLinecap="round" />
      {bolts.map((x) => (
        <circle key={x} cx={x} cy={y} r={2.2} fill="#7b8594" />
      ))}
    </g>
  );
}

// ───────────────────────── the arm ─────────────────────────

const L1 = 125;
const L2 = 125;
/** wrist to the point the fingers close on */
export const HAND_DROP = 46;
const SHOULDER_DROP = 34;

export interface ArmPose {
  /** carriage (policy box) x on the rail */
  cx: number;
  /** where the fingers close (the grip centre) */
  hx: number;
  hy: number;
  /** gripper tilt in degrees */
  tilt?: number;
  /** distance between the inner faces of the fingers */
  gap: number;
}

export function armJoints(p: ArmPose, railY = RAIL_Y) {
  const S: Pt = [p.cx, railY + SHOULDER_DROP];
  const t = rad(p.tilt ?? 0);
  const W: Pt = [p.hx + Math.sin(t) * HAND_DROP, p.hy - Math.cos(t) * HAND_DROP];
  const dx = W[0] - S[0];
  const dy = W[1] - S[1];
  const d = Math.min(Math.hypot(dx, dy), L1 + L2 - 0.5);
  const a = Math.atan2(dy, dx);
  const b = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const ang = a + b; // elbow trails to the left
  const E: Pt = [S[0] + L1 * Math.cos(ang), S[1] + L1 * Math.sin(ang)];
  return { S, E, W };
}

/** The arm and its gripper (not the policy box, which is drawn by <Brain/> on top of the rail). */
export function Arm({
  pose,
  railY = RAIL_Y,
  opacity = 1,
  ghost = false,
  shake = 0,
}: {
  pose: ArmPose;
  railY?: number;
  opacity?: number;
  ghost?: boolean;
  /** finger tremble, px */
  shake?: number;
}) {
  if (opacity < 0.01) return null;
  const { S, E, W } = armJoints(pose, railY);
  const tilt = pose.tilt ?? 0;
  const g = pose.gap / 2;
  if (ghost) {
    const st = { stroke: ARM, strokeWidth: 2, fill: 'none', strokeDasharray: '7 6', strokeLinecap: 'round' as const };
    return (
      <g opacity={opacity}>
        <path d={pathD([S, E, W])} {...st} strokeWidth={3} />
        <g transform={`translate(${W[0]},${W[1]}) rotate(${tilt})`}>
          <rect x={-Math.max(40, g + 11)} y={0} width={2 * Math.max(40, g + 11)} height={12} rx={4} {...st} />
          <rect x={-g - 11 + shake} y={8} width={11} height={60} rx={3} {...st} />
          <rect x={g - shake} y={8} width={11} height={60} rx={3} {...st} />
        </g>
      </g>
    );
  }
  const seg = (a: Pt, b: Pt, w: number) => (
    <g>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={ARM_DARK} strokeWidth={w + 7} strokeLinecap="round" />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={ARM} strokeWidth={w} strokeLinecap="round" />
      <line x1={a[0] - 2} y1={a[1] - 3} x2={b[0] - 2} y2={b[1] - 3} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
  return (
    <g opacity={opacity}>
      {seg(S, E, 17)}
      {seg(E, W, 14)}
      <circle cx={S[0]} cy={S[1]} r={16} fill="#2a303a" stroke={ARM} strokeWidth={4.5} />
      <circle cx={S[0]} cy={S[1]} r={5} fill={ARM} />
      <circle cx={E[0]} cy={E[1]} r={14} fill="#2a303a" stroke={ARM} strokeWidth={4} />
      <circle cx={E[0]} cy={E[1]} r={4.5} fill={ARM} />
      <g transform={`translate(${W[0]},${W[1]}) rotate(${tilt})`}>
        <circle cx={0} cy={0} r={10} fill="#2a303a" stroke={ARM} strokeWidth={3.5} />
        {/* the bar the fingers slide on reaches as far as they open */}
        <rect x={-Math.max(42, g + 11)} y={4} width={2 * Math.max(42, g + 11)} height={13} rx={4} fill={ARM} stroke={ARM_DARK} strokeWidth={2} />
        <rect x={-g - 11 - shake} y={12} width={11} height={60} rx={3} fill={ARM} stroke={ARM_DARK} strokeWidth={2} />
        <rect x={g + shake} y={12} width={11} height={60} rx={3} fill={ARM} stroke={ARM_DARK} strokeWidth={2} />
      </g>
    </g>
  );
}

/** Just the gripper, as a dashed outline: a remembered grip. (x, y) is the grip point. */
export function GripperGhost({ x, y, gap = 56, tilt = 0, color = ARM, opacity = 1 }: { x: number; y: number; gap?: number; tilt?: number; color?: string; opacity?: number }) {
  if (opacity < 0.01) return null;
  const g = gap / 2;
  const st = { stroke: color, strokeWidth: 2.5, fill: 'none', strokeDasharray: '6 5' };
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) rotate(${tilt}) translate(0,${-HAND_DROP})`}>
      <line x1={0} x2={0} y1={-34} y2={0} {...st} />
      <rect x={-42} y={4} width={84} height={13} rx={4} {...st} />
      <rect x={-g - 11} y={12} width={11} height={60} rx={3} {...st} />
      <rect x={g} y={12} width={11} height={60} rx={3} {...st} />
    </g>
  );
}

/** The point on a finger's inner face, for marks drawn on it. side −1 = left finger. */
export function fingerPoint(pose: ArmPose, side: -1 | 1, down = 0): Pt {
  const { W } = armJoints(pose);
  const local: Pt = [side * (pose.gap / 2 + 5.5), 42 + down];
  const r = rot(local, pose.tilt ?? 0);
  return [W[0] + r[0], W[1] + r[1]];
}

// ───────────────────────── the policy box and its cable ─────────────────────────

export const BRAIN_W = 150;
export const BRAIN_H = 54;

export function Brain({
  x,
  y = RAIL_Y,
  label = 0,
  glow = 0,
  crack = 0,
  ice = 0,
  dim = 0,
  opacity = 1,
}: {
  x: number;
  y?: number;
  label?: number;
  glow?: number;
  crack?: number;
  ice?: number;
  /** greyed out: paused while something else has control */
  dim?: number;
  opacity?: number;
}) {
  if (opacity < 0.01) return null;
  const w = BRAIN_W;
  const h = BRAIN_H;
  const fill = mix(mix('#1b2029', '#1d3b55', ice), '#15181e', dim);
  const stroke = mix(mix(SIGNAL, ICE, ice), '#4b5462', dim);
  const pins = [-50, -25, 0, 25, 50];
  const crackPts: Pt[] = [
    [-56, -h / 2],
    [-49, -13],
    [-60, -1],
    [-50, 11],
    [-57, h / 2],
  ];
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      {glow > 0.01 && <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} rx={20} fill={SIGNAL} opacity={0.18 * glow} />}
      {pins.map((px) => (
        <g key={px}>
          <line x1={px} x2={px} y1={-h / 2 - 7} y2={-h / 2} stroke={stroke} strokeWidth={3} />
          <line x1={px} x2={px} y1={h / 2} y2={h / 2 + 7} stroke={stroke} strokeWidth={3} />
        </g>
      ))}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill={fill} stroke={stroke} strokeWidth={3} />
      {ice > 0.01 && (
        <g opacity={ice} stroke="#e8f6ff" strokeWidth={1.6} strokeLinecap="round">
          <path d={`M${w / 2 - 6},${-h / 2 + 16} l-10,-10 M${w / 2 - 6},${-h / 2 + 26} l-16,-16 M${w / 2 - 6},${h / 2 - 12} l-8,8`} />
          <rect x={-w / 2 + 3} y={-h / 2 + 3} width={w - 6} height={h - 6} rx={9} fill="#cfeaff" fillOpacity={0.1} stroke="none" />
        </g>
      )}
      {label > 0.01 && (
        <text x={0} y={9} textAnchor="middle" fontFamily={FONT} fontSize={27} fontWeight={650} fill={mix(mix(INK, '#e6f5ff', ice), '#6b7585', dim)} opacity={label}>
          policy
        </text>
      )}
      {crack > 0.01 && (
        <g>
          <path d={pathD(crackPts)} fill="none" stroke="#07090d" strokeWidth={7} strokeLinejoin="round" pathLength={1} strokeDasharray={`${crack} 1`} />
          <path d={pathD(crackPts)} fill="none" stroke={mix(AMBER, '#e8f6ff', ice)} strokeWidth={2.5} strokeLinejoin="round" pathLength={1} strokeDasharray={`${crack} 1`} />
           <path d="M-60,-1 L-75,6 M-49,-13 L-40,-22" fill="none" stroke={mix(AMBER, '#e8f6ff', ice)} strokeWidth={2} opacity={clamp(crack * 2 - 1)} />
        </g>
      )}
    </g>
  );
}

/** The cable from the policy box down to the wrist, as a sagging quadratic curve. */
export function cableCurve(bx: number, by: number, W: Pt): [Pt, Pt, Pt] {
  const a: Pt = [bx + 52, by + BRAIN_H / 2 + 4];
  const b: Pt = [W[0] + 8, W[1] - 4];
  const c: Pt = [Math.max(a[0], b[0]) + 70, (a[1] + b[1]) / 2 + 40];
  return [a, c, b];
}
export const quadAt = ([a, c, b]: [Pt, Pt, Pt], u: number): Pt => {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
};
export const quadD = ([a, c, b]: [Pt, Pt, Pt]) => `M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`;

// ───────────────────────── the bottle ─────────────────────────

/** Bottle drawn with its origin at the grip point; base at +112, lip at −104. */
const BOTTLE_PATH = (() => {
  const r = 27;
  const n = 10;
  return [
    `M${-r},112`,
    `L${-r},-12`,
    `C${-r},-34 ${-n},-36 ${-n},-56`,
    `L${-n},-92`,
    `L${-n - 2},-96 L${-n - 2},-104 L${n + 2},-104 L${n + 2},-96 L${n},-92`,
    `L${n},-56`,
    `C${n},-36 ${r},-34 ${r},-12`,
    `L${r},112 Z`,
  ].join(' ');
})();

export function Bottle({
  id,
  x,
  y,
  angle = 0,
  opacity = 1,
  ghost = false,
  tint,
}: {
  id: string;
  x: number;
  y: number;
  angle?: number;
  opacity?: number;
  ghost?: boolean;
  tint?: string;
}) {
  if (opacity < 0.01) return null;
  if (ghost) {
    return (
      <g transform={`translate(${x},${y}) rotate(${angle})`} opacity={opacity}>
        <path d={BOTTLE_PATH} fill="none" stroke={tint ?? BOTTLE} strokeWidth={2} strokeDasharray="6 5" />
      </g>
    );
  }
  return (
    <g transform={`translate(${x},${y}) rotate(${angle})`} opacity={opacity}>
      <path d={BOTTLE_PATH} fill={`url(#${id}-glass)`} stroke="#5fc08f" strokeWidth={1.5} strokeOpacity={0.6} />
      <rect x={-12} y={-104} width={24} height={30} rx={3} fill="#12301f" opacity={0.85} />
      <rect x={-27} y={22} width={54} height={46} fill="#e9e1cc" opacity={0.82} />
      <line x1={-18} x2={18} y1={38} y2={38} stroke="#7a6e55" strokeWidth={2} opacity={0.6} />
      <line x1={-12} x2={12} y1={50} y2={50} stroke="#7a6e55" strokeWidth={2} opacity={0.45} />
      <line x1={-16} x2={-16} y1={-4} y2={104} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.75} />
      <line x1={-5} x2={-5} y1={-86} y2={-58} stroke="#ffffff" strokeWidth={2} strokeLinecap="round" opacity={0.55} />
      {tint && <path d={BOTTLE_PATH} fill={tint} opacity={0.35} />}
    </g>
  );
}

export const SLIDE_T = 0.38;
/** Pose of a bottle that slips out of a moving hand and falls onto the bench: over onto its side, forward (to the
 *  right), or `upright`, rocking to rest. `tau` is seconds since the slip, `handX` where the hand is now, `xRelease`
 *  where it was SLIDE_T after the slip, `speed` how fast it was going then. */
export function slipPose(tau: number, handX: number, xRelease: number, hy: number, speed: number, opts: { upright?: boolean } = {}) {
  const tSlide = SLIDE_T;
  if (tau <= 0) return { x: handX, y: hy, angle: 0 };
  if (tau < tSlide) {
    const u = smooth(tau / tSlide);
    return { x: handX, y: hy + 40 * u, angle: (opts.upright ? 6 : 14) * u };
  }
  const xr = xRelease;
  const a0 = opts.upright ? 6 : 14;
  const yr = hy + 40;
  // free fall until the front-bottom corner reaches the bench
  const a1 = opts.upright ? 4 : 22;
  const corner = (a: number) => rot([27, 112], a);
  const yHit = BENCH_Y - corner(a1)[1];
  const g = 2600;
  const tFall = Math.sqrt((2 * Math.max(1, yHit - yr)) / g);
  const dt = tau - tSlide;
  const v = speed * 0.9;
  if (dt < tFall) {
    const u = dt / tFall;
    return { x: xr + v * dt, y: yr + 0.5 * g * dt * dt, angle: lerp(a0, a1, u) };
  }
  const xHit = xr + v * tFall;
  if (opts.upright) {
    // lands on its base and rocks to rest
    const k = dt - tFall;
    const settleX = xHit + 8 * (1 - Math.exp(-k * 6));
    const rock = a1 * Math.exp(-k * 3.5) * Math.cos(k * 14);
    const baseY = BENCH_Y - 112;
    return { x: settleX, y: baseY + Math.abs(Math.sin(rad(rock))) * 6, angle: rock };
  }
  const C: Pt = [xHit + corner(a1)[0], BENCH_Y];
  const tTop = 0.5;
  const k = dt - tFall;
  if (k < tTop) {
    const q = k / tTop;
    const a = lerp(a1, 90, q * q);
    const o = rot([-27, -112], a);
    return { x: C[0] + o[0], y: C[1] + o[1], angle: a };
  }
  const q = clamp((k - tTop) / 0.6);
  const o = rot([-27, -112], 90);
  return { x: C[0] + o[0] + 16 * (1 - (1 - q) * (1 - q)), y: C[1] + o[1] - 7 * Math.sin(Math.PI * q) * (1 - q), angle: 90 };
}

// ───────────────────────── the bowl ─────────────────────────

/** The bowl's inside (drawn behind whatever is in it); (x, y) is the centre of the rim. */
export function BowlBack({ id, x, y, w = 122, opacity = 1 }: { id: string; x: number; y: number; w?: number; opacity?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y} rx={w} ry={14} fill={`url(#${id}-bowlIn)`} />
    </g>
  );
}
export function BowlFront({ id, x, y, w = 122, depth = 60, opacity = 1 }: { id: string; x: number; y: number; w?: number; depth?: number; opacity?: number }) {
  if (opacity < 0.01) return null;
  const d = [
    `M${x - w},${y}`,
    `C${x - w},${y + depth * 0.7} ${x - w * 0.55},${y + depth} ${x - w * 0.3},${y + depth}`,
    `L${x + w * 0.3},${y + depth}`,
    `C${x + w * 0.55},${y + depth} ${x + w},${y + depth * 0.7} ${x + w},${y}`,
    `A${w},14 0 0 1 ${x - w},${y} Z`,
  ].join(' ');
  return (
    <g opacity={opacity}>
      <rect x={x - w * 0.32} y={y + depth - 2} width={w * 0.64} height={BENCH_Y - (y + depth) + 2} rx={3} fill={BOWL_DARK} />
      <path d={d} fill={`url(#${id}-bowl)`} />
      <path d={`M${x - w},${y} A${w},14 0 0 0 ${x + w},${y}`} fill="none" stroke="#fffaf0" strokeWidth={3} />
      <path d={`M${x - w * 0.8},${y + 22} C${x - w * 0.7},${y + depth * 0.8} ${x - w * 0.45},${y + depth * 0.9} ${x - w * 0.3},${y + depth * 0.92}`} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** A soft contact shadow on the bench. */
export function Shadow({ x, w, y = BENCH_Y, opacity = 1 }: { x: number; w: number; y?: number; opacity?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y + 3} rx={w * 0.62} ry={7} fill="#000" opacity={0.28} />
      <ellipse cx={x} cy={y + 2} rx={w * 0.45} ry={4} fill="#000" opacity={0.35} />
    </g>
  );
}

// ───────────────────────── the critic ring ─────────────────────────

export function CriticRing({
  x,
  y,
  r = 66,
  amber = 0,
  opacity = 1,
  beat = 0,
}: {
  x: number;
  y: number;
  r?: number;
  /** 0 teal (watching, fine) .. 1 amber (failure noticed) */
  amber?: number;
  opacity?: number;
  /** a brief brightening */
  beat?: number;
}) {
  if (opacity < 0.01) return null;
  const c = mix(TEAL, AMBER, amber);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={22} strokeOpacity={0.06 + 0.08 * beat} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={10} strokeOpacity={0.14 + 0.16 * beat} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={3 + 1.5 * beat} />
    </g>
  );
}

/** An empty, waiting ring: a thin dashed outline. */
export function EmptyRing({ x, y, r = 66, draw = 1, spin = 0, opacity = 1 }: { x: number; y: number; r?: number; draw?: number; spin?: number; opacity?: number }) {
  if (opacity < 0.01 || draw < 0.01) return null;
  const C = 2 * Math.PI * r;
  return (
    <g opacity={opacity} transform={`rotate(${spin - 90} ${x} ${y})`}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={TEAL} strokeOpacity={0.12} strokeWidth={10} strokeDasharray={`${C * draw} ${C}`} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={TEAL} strokeOpacity={0.85} strokeWidth={2} strokeDasharray={`${C * draw} ${C}`} />
    </g>
  );
}

// ───────────────────────── words ─────────────────────────

export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  children,
}: {
  x: number;
  y: number;
  text?: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
  children?: ReactNode;
}) {
  if (opacity < 0.01) return null;
  return (
    <text x={x} y={y} textAnchor={anchor} fontFamily={mono ? MONO : FONT} fontSize={size} fontWeight={weight} fill={color} opacity={opacity}>
      {text ?? children}
    </text>
  );
}

/** A card: a rounded tag with a word on it. */
export function Tag({
  x,
  y,
  text,
  color = INK,
  edge = DIM,
  size = 24,
  opacity = 1,
  w,
  mono = false,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  edge?: string;
  size?: number;
  opacity?: number;
  w?: number;
  mono?: boolean;
}) {
  if (opacity < 0.01) return null;
  const width = w ?? text.length * size * (mono ? 0.62 : 0.56) + 30;
  const h = size + 20;
  return (
    <g opacity={opacity}>
      <rect x={x - width / 2} y={y - h / 2} width={width} height={h} rx={10} fill="#141922" stroke={edge} strokeWidth={2.5} />
      <text x={x} y={y + size * 0.36} textAnchor="middle" fontFamily={mono ? MONO : FONT} fontSize={size} fontWeight={600} fill={color}>
        {text}
      </text>
    </g>
  );
}

// ───────────────────────── the skill folder ─────────────────────────

export const SKILL_FILES = ['SKILL.md', 'tools/', 'plans/', 'params/'];

/** The kept repair: a teal folder; `files` 0..1 fans out its four file names. */
export function SkillFolder({
  x,
  y,
  s = 1,
  files = 0,
  opacity = 1,
  glow = 0,
  label = 1,
}: {
  x: number;
  y: number;
  s?: number;
  files?: number;
  opacity?: number;
  glow?: number;
  label?: number;
}) {
  if (opacity < 0.01) return null;
  const W = 150;
  const H = 110;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {glow > 0.01 && <rect x={-W / 2 - 16} y={-H / 2 - 30} width={W + 32} height={H + 46} rx={24} fill={TEAL} opacity={0.16 * glow} />}
      <path
        d={`M${-W / 2},${-H / 2 + 6} q0,-6 6,-6 h44 l12,-14 h${W - 68} q6,0 6,6 v${H + 8} q0,6 -6,6 h${-W + 12} q-6,0 -6,-6 Z`}
        fill="#123a3a"
        stroke={TEAL}
        strokeWidth={3}
      />
      <line x1={-W / 2 + 10} x2={W / 2 - 10} y1={-H / 2 + 14} y2={-H / 2 + 14} stroke={TEAL} strokeOpacity={0.4} strokeWidth={2} />
      {label > 0.01 && (
        <text x={0} y={14} textAnchor="middle" fontFamily={FONT} fontSize={30} fontWeight={700} fill={TEAL} opacity={label}>
          skill
        </text>
      )}
      {SKILL_FILES.map((f, i) => {
        const u = stag(files, i, SKILL_FILES.length, 0.45);
        if (u < 0.01) return null;
        const fy = -H / 2 + 6 + i * 44;
        return (
          <g key={f} opacity={u} transform={`translate(${W / 2 + 26 + (1 - u) * -30},${fy})`}>
            <rect x={0} y={-17} width={26} height={32} rx={3} fill="none" stroke={INK} strokeWidth={2} />
            <path d="M16,-17 v9 h10" fill="none" stroke={INK} strokeWidth={2} />
            <text x={38} y={9} fontFamily={MONO} fontSize={26} fontWeight={600} fill={INK}>
              {f}
            </text>
          </g>
        );
      })}
    </g>
  );
}

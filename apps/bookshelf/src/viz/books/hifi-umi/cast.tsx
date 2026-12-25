// Teach Without the Robot: the recurring cast. The rig (a person from the chest up with head cameras and two
// grippers), teal camera cones, the yellow trigger pulse, marker cubes, violet / orange hand ribbons, episode cards,
// and the violet-vs-slate pair that always means UMI vs real-robot teleoperation.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';
import type { ChannelRef, Timeline } from '../../core';

// ── palette (plan look.cast) ──
export const RIG = '#d9c9f0';
export const RIG_DIM = '#8d7fae';
export const CAM = '#3fc1b0';
export const CAM_LIT = '#8ff0e1';
export const PULSE = '#ffd23f';
export const VIOLET = '#6a3f9e'; // UMI, left hand, kept episode
export const VIOLET_LIT = '#b18ae6'; // the same violet, lit enough to read as text / a line on the dark
export const ORANGE = '#f28c38'; // right hand
export const SLATE = '#7a8ba8'; // real-robot teleoperation
export const SLATE_LIT = '#a9b8d0';
export const GREY = '#565b68'; // a discarded episode
export const BAD = '#fb7185';
export const GOOD = '#34d399';
export const INK = colors.TEXT;
export const SOFT = '#c9c3d8';
export const DIM = '#8a8499';
export const HALO = 'var(--bp-bg, #0a0e1a)';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ──
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, u: number) => {
  const A = hex(a);
  const B = hex(b);
  const k = clamp01(u);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
};
export type Pt = [number, number];

/** 0 → 1 at `on`, back to 0 at `off`. */
export function vis(tl: Timeline, name: string, on: number, off?: number, din = 0.5, dout = 0.5): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at: on, dur: din, ease: ease.enter });
  if (off !== undefined) tl.tween(ch, 0, { at: off, dur: dout, ease: ease.move });
  return ch;
}

/** A channel that moves through values: [[at, value, dur?], ...] with ease.move. */
export function steps(tl: Timeline, name: string, initial: number, keys: [number, number, number?][]): ChannelRef<number> {
  const ch = tl.channel(name, initial);
  for (const [at, v, d] of keys) tl.tween(ch, v, { at, dur: d ?? 0.9, ease: ease.move });
  return ch;
}

// ── text ──
export function Label({
  x,
  y,
  size = 30,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  font = ui,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  font?: string;
  children: ReactNode;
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
      fontFamily={font}
      opacity={opacity}
      stroke={HALO}
      strokeWidth={size > 60 ? 10 : 6}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** A red line drawn through a word, left to right. */
export function Strike({ x1, x2, y, u, color = BAD, opacity = 1 }: { x1: number; x2: number; y: number; u: number; color?: string; opacity?: number }) {
  if (u <= 0.001 || opacity <= 0.01) return null;
  return <line x1={x1} y1={y} x2={lerp(x1, x2, clamp01(u))} y2={y - 3} stroke={color} strokeWidth={5} strokeLinecap="round" opacity={opacity} />;
}

export function Bracket({ x1, x2, y, color = INK, opacity = 1, tick = 14, width = 3, down = false }: { x1: number; x2: number; y: number; color?: string; opacity?: number; tick?: number; width?: number; down?: boolean }) {
  if (opacity <= 0.01) return null;
  const t = down ? tick : -tick;
  return (
    <path d={`M${x1},${y + t} L${x1},${y} L${x2},${y} L${x2},${y + t}`} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" opacity={opacity} />
  );
}

export function Check({ x, y, s = 30, color = GOOD, u = 1, opacity = 1 }: { x: number; y: number; s?: number; color?: string; u?: number; opacity?: number }) {
  if (u <= 0.001 || opacity <= 0.01) return null;
  return (
    <path
      d={`M${x - s * 0.5},${y} L${x - s * 0.12},${y + s * 0.4} L${x + s * 0.6},${y - s * 0.45}`}
      fill="none"
      stroke={color}
      strokeWidth={s * 0.16}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      strokeDasharray={`${clamp01(u)} 1`}
      opacity={opacity}
    />
  );
}

/** A soft glow made from layered circles. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {[1, 0.7, 0.45, 0.25].map((k, i) => (
        <circle key={i} cx={x} cy={y} r={r * k} fill={color} opacity={0.08 + i * 0.05} />
      ))}
    </g>
  );
}

// ── the rig ──
export interface Pose {
  /** right and left hand, relative to the head centre, at scale 1 */
  rx: number;
  ry: number;
  lx: number;
  ly: number;
  /** gripper opening 0..1 */
  rOpen?: number;
  lOpen?: number;
}
export const POSE_REST: Pose = { rx: -125, ry: 285, lx: 125, ly: 285 };

/** Where the rig's parts are on the stage. The figure faces us, so its right hand is on our left. */
export function rigPoints(x: number, y: number, s: number, p: Pose) {
  const P = (dx: number, dy: number): Pt => [x + dx * s, y + dy * s];
  return {
    head: P(0, 0),
    camR: P(-22, -28),
    camL: P(22, -28),
    chest: P(0, 190),
    shR: P(-148, 150),
    shL: P(148, 150),
    handR: P(p.rx, p.ry),
    handL: P(p.lx, p.ly),
    // the two fisheye cameras on each gripper: one on the outer side, one on the inner
    gR: [P(p.rx - 26, p.ry + 26), P(p.rx + 26, p.ry + 26)] as [Pt, Pt],
    gL: [P(p.lx + 26, p.ly + 26), P(p.lx - 26, p.ly + 26)] as [Pt, Pt],
    jawR: P(p.rx, p.ry + 78),
    jawL: P(p.lx, p.ly + 78),
    cubeR: P(p.rx, p.ry - 40),
    cubeL: P(p.lx, p.ly - 40),
    s,
  };
}

function elbow(sh: Pt, hand: Pt, l1: number, l2: number, side: number): Pt {
  const dx = hand[0] - sh[0];
  const dy = hand[1] - sh[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1);
  const a = Math.atan2(dy, dx);
  const cosB = clamp01((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const b = Math.acos(cosB) * side;
  return [sh[0] + l1 * Math.cos(a + b), sh[1] + l1 * Math.sin(a + b)];
}

export function RigDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a2e57" />
        <stop offset="0.6" stopColor="#221a35" />
        <stop offset="1" stopColor="#221a35" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={RIG} />
        <stop offset="0.75" stopColor={RIG} stopOpacity="0.7" />
        <stop offset="1" stopColor={RIG} stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${uid}-face`} cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#4a3c6c" />
        <stop offset="1" stopColor="#231b37" />
      </radialGradient>
      <linearGradient id={`${uid}-arm`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3e3260" />
        <stop offset="1" stopColor="#2a2142" />
      </linearGradient>
    </defs>
  );
}

/** Gripper with its marker cube; drawn at the hand point. */
export function Gripper({ x, y, s, open = 0.5, color = RIG, cube = 1, opacity = 1 }: { x: number; y: number; s: number; open?: number; color?: string; cube?: number; opacity?: number }) {
  const g = 13 + open * 14;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s})`}>
      {/* fingers */}
      <path d={`M${-g},40 L${-g - 4},84 L${-g + 6},84 L${-g + 8},40 Z`} fill="#2e2548" stroke={color} strokeWidth={2.4} strokeLinejoin="round" />
      <path d={`M${g},40 L${g + 4},84 L${g - 6},84 L${g - 8},40 Z`} fill="#2e2548" stroke={color} strokeWidth={2.4} strokeLinejoin="round" />
      {/* body */}
      <rect x={-34} y={10} width={68} height={34} rx={9} fill="#342a52" stroke={color} strokeWidth={2.6} />
      {/* handle in the fist */}
      <circle cx={0} cy={0} r={24} fill="#3b2f5e" stroke={color} strokeWidth={2.6} />
      {cube > 0.01 && <MarkerCube x={0} y={-40} size={30} opacity={cube} />}
    </g>
  );
}

export function Rig({
  uid,
  x,
  y,
  s,
  pose,
  opacity = 1,
  cube = 1,
  headCams = 1,
  rimColor,
  handTint,
}: {
  uid: string;
  x: number;
  y: number;
  s: number;
  pose: Pose;
  opacity?: number;
  cube?: number;
  headCams?: number;
  rimColor?: string;
  handTint?: [string, string];
}) {
  if (opacity <= 0.01) return null;
  const P = rigPoints(x, y, s, pose);
  const rim = rimColor ?? `url(#${uid}-rim)`;
  const eR = elbow(P.shR, P.handR, 128 * s, 125 * s, 1);
  const eL = elbow(P.shL, P.handL, 128 * s, 125 * s, -1);
  const T = (dx: number, dy: number) => `${x + dx * s},${y + dy * s}`;
  const torso = `M${T(-26, 62)} C${T(-30, 100)} ${T(-70, 118)} ${T(-130, 130)} C${T(-175, 140)} ${T(-182, 190)} ${T(-178, 260)} L${T(-168, 400)} L${T(168, 400)} L${T(178, 260)} C${T(182, 190)} ${T(175, 140)} ${T(130, 130)} C${T(70, 118)} ${T(30, 100)} ${T(26, 62)} Z`;
  const arm = (sh: Pt, el: Pt, h: Pt) => `M${sh[0]},${sh[1]} L${el[0]},${el[1]} L${h[0]},${h[1]}`;
  const tint = handTint ?? [RIG, RIG];
  return (
    <g opacity={opacity}>
      <path d={torso} fill={`url(#${uid}-body)`} stroke={rim} strokeWidth={2.6} />
      {/* collar */}
      <path d={`M${T(-60, 122)} Q${T(0, 175)} ${T(60, 122)}`} fill="none" stroke={RIG_DIM} strokeWidth={2} opacity={0.7} />
      {/* neck */}
      <path d={`M${T(-26, 52)} L${T(-26, 100)} M${T(26, 52)} L${T(26, 100)}`} stroke={RIG} strokeWidth={2.4} opacity={0.8} />
      {/* head */}
      <ellipse cx={P.head[0]} cy={P.head[1]} rx={58 * s} ry={72 * s} fill={`url(#${uid}-face)`} stroke={RIG} strokeWidth={2.8} />
      <path d={`M${T(-36, -50)} Q${T(0, -86)} ${T(36, -50)}`} fill="none" stroke={RIG_DIM} strokeWidth={2} opacity={0.6} />
      {/* head strap and the stereo pair */}
      {headCams > 0.01 && (
        <g opacity={headCams}>
          <path d={`M${T(-58, -22)} Q${T(0, -40)} ${T(58, -22)}`} fill="none" stroke={RIG} strokeWidth={5 * s + 1} />
          <rect x={x - 40 * s} y={y - 40 * s} width={80 * s} height={24 * s} rx={8 * s} fill="#2b2345" stroke={RIG} strokeWidth={2.4} />
          <circle cx={P.camR[0]} cy={P.camR[1]} r={8 * s} fill={CAM} />
          <circle cx={P.camL[0]} cy={P.camL[1]} r={8 * s} fill={CAM} />
        </g>
      )}
      {/* arms over the torso */}
      {(
        [
          [P.shR, eR, P.handR],
          [P.shL, eL, P.handL],
        ] as [Pt, Pt, Pt][]
      ).map(([sh, el, h], i) => (
        <g key={i}>
          <path d={arm(sh, el, h)} fill="none" stroke={RIG} strokeWidth={44 * s + 5} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
          <path d={arm(sh, el, h)} fill="none" stroke={`url(#${uid}-arm)`} strokeWidth={44 * s} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      <Gripper x={P.handR[0]} y={P.handR[1]} s={s} open={pose.rOpen ?? 0.5} cube={cube} color={tint[0]} />
      <Gripper x={P.handL[0]} y={P.handL[1]} s={s} open={pose.lOpen ?? 0.5} cube={cube} color={tint[1]} />
    </g>
  );
}

// ── camera ──
/** A camera: a filled dot with a view cone. angle in degrees (0 = right, 90 = down). */
export function Cone({ x, y, angle, spread, len, opacity = 1, color = CAM, dot = 7, lit = 0 }: { x: number; y: number; angle: number; spread: number; len: number; opacity?: number; color?: string; dot?: number; lit?: number }) {
  if (opacity <= 0.01) return null;
  const a0 = ((angle - spread / 2) * Math.PI) / 180;
  const a1 = ((angle + spread / 2) * Math.PI) / 180;
  const large = spread > 180 ? 1 : 0;
  const wedge = (r: number) =>
    `M${x},${y} L${x + r * Math.cos(a0)},${y + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${x + r * Math.cos(a1)},${y + r * Math.sin(a1)} Z`;
  return (
    <g opacity={opacity}>
      {[1, 0.72, 0.46, 0.24].map((k, i) => (
        <path key={i} d={wedge(len * k)} fill={color} opacity={0.07 + i * 0.03} />
      ))}
      <path
        d={`M${x + len * Math.cos(a0)},${y + len * Math.sin(a0)} L${x},${y} L${x + len * Math.cos(a1)},${y + len * Math.sin(a1)}`}
        fill="none"
        stroke={color}
        strokeWidth={2}
        opacity={0.75}
      />
      {lit > 0.01 && <circle cx={x} cy={y} r={dot * 2.6} fill={PULSE} opacity={0.35 * lit} />}
      <circle cx={x} cy={y} r={dot} fill={lit > 0.01 ? mix(CAM, PULSE, lit) : color} stroke="#0b1418" strokeWidth={1.5} />
    </g>
  );
}

// ── marker cube: a small black-and-white patterned cube ──
export function MarkerCube({ x, y, size, opacity = 1, glow = 0 }: { x: number; y: number; size: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const h = size / 2;
  const q = h * 0.5;
  // isometric: top diamond, left and right faces
  const top = `M${x},${y - h} L${x + h},${y - q} L${x},${y} L${x - h},${y - q} Z`;
  const left = `M${x - h},${y - q} L${x},${y} L${x},${y + h} L${x - h},${y + q} Z`;
  const right = `M${x + h},${y - q} L${x},${y} L${x},${y + h} L${x + h},${y + q} Z`;
  const L = (u: number, v: number): Pt => [x - h + u * h, y - q + u * q + v * h];
  const R = (u: number, v: number): Pt => [x + u * h, y + v * h - u * q];
  const quad = (f: (u: number, v: number) => Pt, u0: number, v0: number, d: number) => {
    const a = f(u0, v0);
    const b = f(u0 + d, v0);
    const c = f(u0 + d, v0 + d);
    const e = f(u0, v0 + d);
    return `M${a[0]},${a[1]} L${b[0]},${b[1]} L${c[0]},${c[1]} L${e[0]},${e[1]} Z`;
  };
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <Glow x={x} y={y} r={size * 1.6} color="#ffffff" opacity={glow} />}
      <path d={top} fill="#f4f4f6" stroke="#111" strokeWidth={1} />
      <path d={left} fill="#d8d8de" stroke="#111" strokeWidth={1} />
      <path d={right} fill="#bdbdc6" stroke="#111" strokeWidth={1} />
      <path d={quad(L, 0.15, 0.15, 0.35) + quad(L, 0.5, 0.5, 0.35)} fill="#111" />
      <path d={quad(R, 0.5, 0.15, 0.35) + quad(R, 0.15, 0.5, 0.35)} fill="#111" />
      <path
        d={`M${x - h * 0.3},${y - q - h * 0.18} L${x},${y - q - h * 0.33} L${x + h * 0.3},${y - q - h * 0.18} L${x},${y - q - h * 0.03} Z`}
        fill="#111"
      />
    </g>
  );
}

// ── trajectory ribbon ──
export function Ribbon({ d, color, width = 6, draw = 1, opacity = 1, dash }: { d: string; color: string; width?: number; draw?: number; opacity?: number; dash?: string }) {
  if (opacity <= 0.01 || draw <= 0.001) return null;
  const da = dash ?? `${clamp01(draw)} 1`;
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={color} strokeWidth={width * 4} opacity={0.12} pathLength={1} strokeDasharray={dash ? undefined : da} />
      <path d={d} stroke={color} strokeWidth={width * 2} opacity={0.25} pathLength={1} strokeDasharray={dash ? undefined : da} />
      <path d={d} stroke={color} strokeWidth={width} pathLength={dash ? undefined : 1} strokeDasharray={da} />
      <path d={d} stroke="#ffffff" strokeWidth={width * 0.28} opacity={0.5} pathLength={dash ? undefined : 1} strokeDasharray={da} />
    </g>
  );
}

export const linePath = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

// ── episode card ──
export function EpisodeCard({ x, y, w, h, tone = 'kept', opacity = 1, glow = 0, rot = 0 }: { x: number; y: number; w: number; h: number; tone?: 'kept' | 'grey' | 'red' | 'lit'; opacity?: number; glow?: number; rot?: number }) {
  if (opacity <= 0.01) return null;
  const fill = tone === 'kept' ? VIOLET : tone === 'grey' ? GREY : tone === 'red' ? '#9c3446' : '#8a5fc8';
  const rim = tone === 'kept' ? VIOLET_LIT : tone === 'grey' ? '#7d8290' : tone === 'red' ? BAD : '#d9c4ff';
  return (
    <g opacity={opacity} transform={rot ? `rotate(${rot},${x + w / 2},${y + h / 2})` : undefined}>
      {glow > 0.01 && <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={Math.min(w, h) * 0.22 + 3} fill={rim} opacity={0.35 * glow} />}
      <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) * 0.2} fill={fill} stroke={rim} strokeWidth={1.6} />
      <rect x={x + w * 0.16} y={y + h * 0.22} width={w * 0.68} height={h * 0.14} rx={h * 0.07} fill="#ffffff" opacity={0.28} />
    </g>
  );
}

// The Fighter Stays Down: the recurring cast. One courtyard seen from slightly above (a real perspective projection
// with a slow orbit), two jointed fighters who fall by real rotation, the engine's flat gray boxes that tip about an
// edge, the video model as a warm orb, and the 0:04 scrubber.
import { interpolateRgb } from 'd3';
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const BOOK = 'the-fighter-stays-down';
export const RED = '#e5484d';
export const BLUE = '#4a8fe7';
export const GRAY = '#8b8f98';
export const AMBER = '#f2b84b';
export const BAD = '#fb7185';
export const GOOD = '#34d399';
export const INK = '#f4efe6';
export const MUTED = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

export const FW = 960;
export const FH = 468;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
/** progress of item i of n driven by one 0..1 channel */
export const stagger = (p: number, i: number, n: number, spread = 1) => clamp(p * (n + spread) - i, 0, 1);
const mixCache = new Map<string, (t: number) => string>();
export const mix = (a: string, b: string, t: number): string => {
  const key = a + b;
  let f = mixCache.get(key);
  if (!f) {
    f = interpolateRgb(a, b);
    mixCache.set(key, f);
  }
  return f(clamp(t));
};
/** a slow, deterministic flicker in 0..1 from a time-like value */
export const flicker = (t: number, seed = 0) =>
  0.5 + 0.5 * Math.sin(t * 9.1 + seed) * Math.sin(t * 3.7 + seed * 2.3);

// ---------------------------------------------------------------- the view

const PITCH = (24 * Math.PI) / 180;
const SIN_P = Math.sin(PITCH);
const COS_P = Math.cos(PITCH);
const DIST = 10;
const FOCAL = 1110;

export interface View {
  yaw: number;
  zoom: number;
  /** world point the view centres on */
  fx: number;
  fy: number;
  fz: number;
  /** where that point lands in the frame */
  cx: number;
  cy: number;
}
export const view = (o: Partial<View> = {}): View => ({
  yaw: 0,
  zoom: 1,
  fx: 0,
  fy: 0,
  fz: 0,
  cx: FW / 2,
  cy: 344,
  ...o,
});
export interface Pt {
  x: number;
  y: number;
  /** pixels per world unit here */
  s: number;
}
export function project(v: View, x: number, y: number, z: number): Pt {
  const dx = x - v.fx;
  const dy = y - v.fy;
  const dz = z - v.fz;
  const c = Math.cos(v.yaw);
  const sn = Math.sin(v.yaw);
  const xr = dx * c - dz * sn;
  const zr = dx * sn + dz * c;
  const depth = Math.max(0.6, DIST - dy * SIN_P - zr * COS_P);
  const up = dy * COS_P - zr * SIN_P;
  const k = (FOCAL * v.zoom) / depth;
  return { x: v.cx + xr * k, y: v.cy - up * k, s: k };
}
/** the slow orbit every chapter runs under its picture */
export const orbitYaw = (phase: number, amp = 0.16) => amp * Math.sin(phase);

// ---------------------------------------------------------------- the frame

export interface Frame {
  x: number;
  y: number;
  k: number;
}
export const FRAME_HOME: Frame = { x: 160, y: 28, k: 1 };
export const toStage = (f: Frame, p: { x: number; y: number }) => ({ x: f.x + p.x * f.k, y: f.y + p.y * f.k });

/** A video frame: everything inside is drawn in 800×450 frame units and clipped to the frame. */
export function Shot({
  frame,
  id,
  children,
  opacity = 1,
  border = 0.28,
  borderColor = '#ffffff',
}: {
  frame: Frame;
  id: string;
  children: ReactNode;
  opacity?: number;
  border?: number;
  borderColor?: string;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${frame.x}, ${frame.y}) scale(${frame.k})`} opacity={opacity}>
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect x={0} y={0} width={FW} height={FH} rx={16} />
        </clipPath>
      </defs>
      <rect x={-6} y={-6} width={FW + 12} height={FH + 12} rx={20} fill="#000" opacity={0.35} />
      <g clipPath={`url(#${id}-clip)`}>{children}</g>
      <rect
        x={0}
        y={0}
        width={FW}
        height={FH}
        rx={16}
        fill="none"
        stroke={borderColor}
        strokeOpacity={border}
        strokeWidth={2 / frame.k}
      />
    </g>
  );
}

// ---------------------------------------------------------------- the courtyard

const poly = (pts: Pt[]) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
const seg = (a: Pt, b: Pt) => `M${a.x.toFixed(1)},${a.y.toFixed(1)}L${b.x.toFixed(1)},${b.y.toFixed(1)}`;

/** The courtyard: sky, a stone back wall with two columns, a tiled floor and a pool of light.
 *  `paint` 0 is the engine's flat gray world, 1 the video model's warm painted one. */
export function World({
  v,
  paint,
  id,
  light = paint,
  studio = 0,
  dim = 0,
  reveal = 1,
}: {
  v: View;
  paint: number;
  id: string;
  light?: number;
  studio?: number;
  dim?: number;
  /** below 1 the courtyard is still being built: floor lines draw first, then the wall and columns */
  reveal?: number;
}) {
  const floorLines = clamp(reveal / 0.6);
  const walls = clamp((reveal - 0.55) / 0.45);
  const P = (x: number, y: number, z: number) => project(v, x, y, z);
  const skyTop = mix('#141518', '#100b10', paint);
  const skyLow = mix('#1d1f23', '#2e1d16', paint);
  const wall = mix('#2a2c31', '#4a3424', paint);
  const wallLow = mix('#25272b', '#2f2118', paint);
  const joint = mix('#8b8f98', '#120c08', paint);
  const floorFar = mix('#25272b', '#3d2c1e', paint);
  const floorNear = mix('#1b1c1f', '#1d140e', paint);
  const tile = mix('#8b8f98', '#e2c294', paint);
  const WZ = -5;
  const WH = 3.4;
  // stone courses and staggered joints, as one path
  let joints = '';
  for (let r = 1; r <= 4; r++) joints += seg(P(-12, (r * WH) / 4, WZ), P(12, (r * WH) / 4, WZ));
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < 18; i++) {
      const x = -12 + i * 1.35 + (r % 2) * 0.67;
      joints += seg(P(x, (r * WH) / 4, WZ), P(x, ((r + 1) * WH) / 4, WZ));
    }
  }
  let grid = '';
  for (let x = -11; x <= 11; x++) grid += seg(P(x, 0, WZ), P(x, 0, 7));
  for (let z = -4; z <= 6; z++) grid += seg(P(-12, 0, z), P(12, 0, z));
  const c0 = P(0, 0, 0.2);
  const cols = [-6.6, 6.6].map((cx) => [P(cx - 0.35, 0, -4.6), P(cx + 0.35, 0, -4.6), P(cx + 0.35, WH + 0.3, -4.6), P(cx - 0.35, WH + 0.3, -4.6)]);
  const wallTopL = P(-12, WH, WZ);
  const wallTopR = P(12, WH, WZ);
  const floorBackL = P(-12, 0, WZ);
  const floorBackR = P(12, 0, WZ);
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="1" stopColor={skyLow} />
        </linearGradient>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={wall} />
          <stop offset="1" stopColor={wallLow} />
        </linearGradient>
        <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={floorFar} />
          <stop offset="1" stopColor={floorNear} />
        </linearGradient>
        <radialGradient id={`${id}-pool`}>
          <stop offset="0" stopColor="#ffd9a0" stopOpacity={0.42 * light} />
          <stop offset="0.55" stopColor="#f2b84b" stopOpacity={0.14 * light} />
          <stop offset="1" stopColor="#f2b84b" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-col`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={mix('#33353a', '#6b4e36', paint)} />
          <stop offset="0.5" stopColor={mix('#33353a', '#8a6a4b', paint)} />
          <stop offset="1" stopColor={mix('#33353a', '#3a2a1d', paint)} />
        </linearGradient>
      </defs>
      <rect x={-20} y={-20} width={FW + 40} height={FH + 40} fill={`url(#${id}-sky)`} />
      <g opacity={walls}>
        <polygon points={poly([wallTopL, wallTopR, floorBackR, floorBackL])} fill={`url(#${id}-wall)`} />
        <path d={joints} stroke={joint} strokeOpacity={lerp(0.22, 0.55, paint)} strokeWidth={1.2} fill="none" />
      </g>
      <polygon points={poly([floorBackL, floorBackR, P(12, 0, 8), P(-12, 0, 8)])} fill={`url(#${id}-floor)`} opacity={clamp(reveal * 4)} />
      {floorLines > 0.001 && (
        <path
          d={grid}
          stroke={tile}
          strokeOpacity={lerp(0.5, lerp(0.26, 0.16, paint), walls)}
          strokeWidth={lerp(1.6, 1.1, walls)}
          fill="none"
          pathLength={reveal < 1 ? 1 : undefined}
          strokeDasharray={reveal < 1 ? '1 1' : undefined}
          strokeDashoffset={reveal < 1 ? 1 - floorLines : undefined}
        />
      )}
      {cols.map((c, i) => (
        <polygon key={i} points={poly(c)} fill={`url(#${id}-col)`} opacity={walls} />
      ))}
      {light > 0.01 && (
        <ellipse cx={c0.x} cy={c0.y} rx={c0.s * 3.6} ry={c0.s * 3.6 * SIN_P * 1.15} fill={`url(#${id}-pool)`} />
      )}
      {studio > 0.01 && (
        <g opacity={studio}>
          <polygon
            points={`-20,-20 ${FW + 20},-20 ${FW + 20},${floorBackR.y + 4} -20,${floorBackL.y + 4}`}
            fill="#6a7486"
          />
          <ellipse cx={FW / 2} cy={floorBackL.y - 90} rx={300} ry={170} fill="#8d97a8" opacity={0.55} />
        </g>
      )}
      {dim > 0.01 && <rect x={-20} y={-20} width={FW + 40} height={FH + 40} fill="#140c06" opacity={dim} />}
    </g>
  );
}

// ---------------------------------------------------------------- the fighters

type J = [number, number];
interface Skeleton {
  footB: J;
  kneeB: J;
  footF: J;
  kneeF: J;
  hip: J;
  neck: J;
  head: J;
  shB: J;
  elB: J;
  fiB: J;
  shF: J;
  elF: J;
  fiF: J;
}
/** fighting guard, facing +x, feet at the origin, height 1.8 */
const GUARD: Skeleton = {
  footB: [-0.22, 0],
  kneeB: [-0.14, 0.46],
  footF: [0.24, 0],
  kneeF: [0.2, 0.47],
  hip: [0, 0.94],
  neck: [0.03, 1.4],
  head: [0.05, 1.64],
  shB: [-0.06, 1.38],
  elB: [0.1, 1.12],
  fiB: [0.24, 1.4],
  shF: [0.1, 1.38],
  elF: [0.32, 1.17],
  fiF: [0.4, 1.46],
};
/** a portrait's stiff, square-on stance */
const STUDIO: Skeleton = {
  footB: [-0.11, 0],
  kneeB: [-0.1, 0.47],
  footF: [0.11, 0],
  kneeF: [0.1, 0.47],
  hip: [0, 0.94],
  neck: [0, 1.4],
  head: [0, 1.64],
  shB: [-0.2, 1.38],
  elB: [-0.23, 1.12],
  fiB: [-0.24, 0.86],
  shF: [0.2, 1.38],
  elF: [0.23, 1.12],
  fiF: [0.24, 0.86],
};
/** limbs of a body that has landed loose: arms thrown back over the head, one knee up (before the fall rotation) */
const SPRAWL: Skeleton = {
  footB: [-0.05, 0],
  kneeB: [-0.02, 0.47],
  footF: [0.34, 0.12],
  kneeF: [0.36, 0.55],
  hip: [0, 0.94],
  neck: [0.02, 1.4],
  head: [0.05, 1.64],
  shB: [0.0, 1.38],
  elB: [0.18, 1.62],
  fiB: [0.16, 1.92],
  shF: [0.06, 1.38],
  elF: [0.4, 1.5],
  fiF: [0.62, 1.66],
};
const KEYS = Object.keys(GUARD) as (keyof Skeleton)[];

export interface Pose {
  /** 0 standing, 1 flat on the floor */
  fall: number;
  /** limbs thrown loose */
  fling: number;
  /** stiff portrait stance */
  stiff: number;
}
export const STAND: Pose = { fall: 0, fling: 0, stiff: 0 };

function posed(p: Pose, breath: number, wob: number): Skeleton {
  const out = {} as Skeleton;
  const a = (clamp(p.fall, -0.2, 1.05) * Math.PI) / 2;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const bob = 0.012 * Math.sin(breath) * (1 - clamp(p.fall));
  KEYS.forEach((k, i) => {
    const g = GUARD[k];
    const s = STUDIO[k];
    const w = SPRAWL[k];
    let x = lerp(lerp(g[0], s[0], p.stiff), w[0], p.fling);
    let y = lerp(lerp(g[1], s[1], p.stiff), w[1], p.fling);
    if (y > 0.3) y += bob * (y / 1.6);
    if (wob > 0) {
      x += wob * 0.07 * Math.sin(breath * 1.7 + i * 2.1);
      y += wob * 0.07 * Math.cos(breath * 1.3 + i * 1.7);
    }
    // fall backwards about the feet, and lie on the floor rather than in it
    const rx = x * ca - y * sa;
    let ry = x * sa + y * ca + 0.14 * sa;
    ry = Math.max(0.03, ry);
    out[k] = [rx, ry];
  });
  return out;
}

export interface FighterProps {
  v: View;
  x: number;
  z?: number;
  facing: 1 | -1;
  pose: Pose;
  jacket: string;
  /** 0 the engine's flat gray, 1 painted */
  paint?: number;
  /** 1 solid, 0 a loose dashed sketch */
  solid?: number;
  /** a pale outline of the fighter, for ghosts */
  ghost?: number;
  /** a jointed gray mannequin with hard edges */
  mannequin?: boolean;
  /** how much of the painted layer is left; below 1 it thins to a film */
  film?: number;
  phase?: number;
  size?: number;
  opacity?: number;
  id: string;
}

const SKIN = '#e2a77c';
const SKIN_DARK = '#9c6444';
const PANTS = '#2c2732';
const HAIR = '#2a1a13';

export function Fighter({
  v,
  x,
  z = 0,
  facing,
  pose,
  jacket,
  paint = 1,
  solid = 1,
  ghost = 0,
  mannequin = false,
  film = 1,
  phase = 0,
  size = 1,
  opacity = 1,
  id,
}: FighterProps) {
  if (opacity <= 0.001) return null;
  const sk = posed(pose, phase, 1 - solid);
  const slide = -0.26 * clamp(pose.fall) * facing;
  const P = (j: J) => project(v, x + slide + j[0] * facing * size, j[1] * size, z);
  const pts = {} as Record<keyof Skeleton, Pt>;
  KEYS.forEach((k) => (pts[k] = P(sk[k])));
  const s = pts.hip.s * size;
  const line = (...js: Pt[]) =>
    js.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');
  const armB = line(pts.shB, pts.elB, pts.fiB);
  const armF = line(pts.shF, pts.elF, pts.fiF);
  const legB = line(pts.hip, pts.kneeB, pts.footB);
  const legF = line(pts.hip, pts.kneeF, pts.footF);
  const tA = P([lerp(sk.hip[0], sk.neck[0], 0.12), lerp(sk.hip[1], sk.neck[1], 0.12)]);
  const tB = P([lerp(sk.hip[0], sk.neck[0], 0.86), lerp(sk.hip[1], sk.neck[1], 0.86)]);
  const torso = line(tA, tB);
  const headR = 0.135 * s;
  // body axis on screen, for the hair and the light
  const ux = (pts.neck.x - pts.hip.x) / Math.max(1, Math.hypot(pts.neck.x - pts.hip.x, pts.neck.y - pts.hip.y));
  const uy = (pts.neck.y - pts.hip.y) / Math.max(1, Math.hypot(pts.neck.x - pts.hip.x, pts.neck.y - pts.hip.y));
  const bx = -uy * facing;
  const by = ux * facing;
  // the jacket: broad at the shoulders, narrower at the waist, a hem below the belt
  const nx = -uy;
  const ny = ux;
  const N = pts.neck;
  const H = pts.hip;
  const jacketPts = [
    [N.x + nx * 0.22 * s - ux * 0.03 * s, N.y + ny * 0.22 * s - uy * 0.03 * s],
    [N.x - nx * 0.22 * s - ux * 0.03 * s, N.y - ny * 0.22 * s - uy * 0.03 * s],
    [H.x - nx * 0.16 * s - ux * 0.14 * s, H.y - ny * 0.16 * s - uy * 0.14 * s],
    [H.x + nx * 0.16 * s - ux * 0.14 * s, H.y + ny * 0.16 * s - uy * 0.14 * s],
  ]
    .map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`)
    .join(' ');
  const litPts = [
    [N.x + nx * 0.1 * s - ux * 0.06 * s, N.y + ny * 0.1 * s - uy * 0.06 * s],
    [N.x - nx * 0.06 * s - ux * 0.06 * s, N.y - ny * 0.06 * s - uy * 0.06 * s],
    [H.x - nx * 0.05 * s, H.y - ny * 0.05 * s],
    [H.x + nx * 0.08 * s, H.y + ny * 0.08 * s],
  ]
    .map((q) => `${(q[0] - 0.03 * s * facing).toFixed(1)},${(q[1] - 0.02 * s).toFixed(1)}`)
    .join(' ');
  // a soft shadow on the floor under the body
  const F = (j: J) => project(v, x + slide + j[0] * facing * size, 0, z);
  const shadow = line(F(sk.footB), F(sk.hip), F(sk.neck), F(sk.head)) + line(F(sk.hip), F(sk.footF));

  if (ghost > 0) {
    const g = '#f6e7d2';
    return (
      <g opacity={opacity * ghost} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[armB, legB, legF, armF].map((d, i) => (
          <path key={i} d={d} stroke={g} strokeOpacity={0.35} strokeWidth={0.13 * s} />
        ))}
        <path d={torso} stroke={g} strokeOpacity={0.35} strokeWidth={0.36 * s} />
        <circle cx={pts.head.x} cy={pts.head.y} r={headR} fill={g} fillOpacity={0.35} />
        {[armB, legB, legF, armF, torso].map((d, i) => (
          <path key={`o${i}`} d={d} stroke={g} strokeOpacity={0.7} strokeWidth={1.6} strokeDasharray="5 6" />
        ))}
      </g>
    );
  }

  if (mannequin) {
    const m = GRAY;
    const edge = '#c9ccd2';
    const joints = [pts.kneeB, pts.kneeF, pts.elB, pts.elF, pts.hip, pts.shB, pts.shF, pts.neck];
    const hex = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      return `${(pts.head.x + Math.cos(a) * headR * 1.05).toFixed(1)},${(pts.head.y + Math.sin(a) * headR * 1.1).toFixed(1)}`;
    }).join(' ');
    return (
      <g opacity={opacity} fill="none" strokeLinecap="butt" strokeLinejoin="miter">
        <path d={shadow} stroke="#000" strokeOpacity={0.3} strokeWidth={0.32 * s} strokeLinecap="round" strokeLinejoin="round" />
        {[armB, legB, legF].map((d, i) => (
          <g key={i}>
            <path d={d} stroke={edge} strokeWidth={0.13 * s + 3} />
            <path d={d} stroke={m} strokeWidth={0.13 * s} />
          </g>
        ))}
        <path d={torso} stroke={edge} strokeWidth={0.34 * s + 3} />
        <path d={torso} stroke={m} strokeWidth={0.34 * s} />
        <path d={armF} stroke={edge} strokeWidth={0.12 * s + 3} />
        <path d={armF} stroke={m} strokeWidth={0.12 * s} />
        <polygon points={hex} fill={m} stroke={edge} strokeWidth={2} />
        {joints.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={0.05 * s} fill="#6c7078" stroke={edge} strokeWidth={1.5} />
        ))}
      </g>
    );
  }

  const p = clamp(paint);
  const jk = mix(GRAY, jacket, p);
  const jkLit = mix(GRAY, mix(jacket, '#ffe9c8', 0.42), p);
  const jkDark = mix(GRAY, mix(jacket, '#140a08', 0.45), p);
  const skin = mix(GRAY, SKIN, p);
  const skinDark = mix(GRAY, SKIN_DARK, p);
  const pants = mix(GRAY, PANTS, p);
  const hair = mix(GRAY, HAIR, p);
  const lx = -0.022 * s;
  const ly = -0.03 * s;
  const fill = solid * film;
  const limb = (d: string, w: number, c: string, lit: string, dark: string, key: string) => (
    <g key={key}>
      {p > 0.05 && <path d={d} stroke={c} strokeOpacity={0.16 * p * fill} strokeWidth={w * s * 1.55} />}
      <path d={d} stroke={dark} strokeOpacity={fill} strokeWidth={w * s} />
      <path d={d} stroke={lit} strokeOpacity={fill * (0.35 + 0.65 * p)} strokeWidth={w * s * 0.5} transform={`translate(${lx}, ${ly})`} />
    </g>
  );
  const sketch = 1 - solid;
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <radialGradient id={`${id}-head`} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor={mix(skin, '#ffe7cf', 0.35 * p)} />
          <stop offset="1" stopColor={skinDark} />
        </radialGradient>
      </defs>
      <path d={shadow} stroke="#000" strokeOpacity={0.34 * fill} strokeWidth={0.34 * s} />
      {limb(armB, 0.12, jk, jkLit, jkDark, 'ab')}
      {limb(legB, 0.155, pants, mix(pants, '#6b6175', p), pants, 'lb')}
      {limb(legF, 0.155, pants, mix(pants, '#6b6175', p), pants, 'lf')}
      {[pts.footB, pts.footF].map((f, i) => (
        <ellipse key={`sh${i}`} cx={f.x + 0.05 * s * facing} cy={f.y - 0.02 * s} rx={0.1 * s} ry={0.05 * s} fill={mix(GRAY, '#17120f', p)} fillOpacity={fill} />
      ))}
      {p > 0.05 && <polygon points={jacketPts} fill={jk} fillOpacity={0.16 * p * fill} stroke={jk} strokeOpacity={0.16 * p * fill} strokeWidth={0.2 * s} />}
      <polygon points={jacketPts} fill={jkDark} fillOpacity={fill} stroke={jkDark} strokeOpacity={fill} strokeWidth={0.08 * s} />
      <polygon points={litPts} fill={jkLit} fillOpacity={fill * (0.25 + 0.6 * p)} stroke={jkLit} strokeOpacity={fill * (0.25 + 0.6 * p)} strokeWidth={0.08 * s} />
      <line x1={H.x + nx * 0.16 * s - ux * 0.02 * s} y1={H.y + ny * 0.16 * s - uy * 0.02 * s} x2={H.x - nx * 0.16 * s - ux * 0.02 * s} y2={H.y - ny * 0.16 * s - uy * 0.02 * s} stroke={mix(GRAY, '#1a1210', p)} strokeOpacity={fill * p} strokeWidth={0.05 * s} strokeLinecap="butt" />
      <circle
        cx={pts.head.x + (bx * 0.03 - ux * 0.02) * s}
        cy={pts.head.y + (by * 0.03 - uy * 0.02) * s}
        r={headR * 1.04}
        fill={hair}
        fillOpacity={fill}
      />
      <circle
        cx={pts.head.x - bx * 0.012 * s}
        cy={pts.head.y - by * 0.012 * s}
        r={headR * 0.92}
        fill={`url(#${id}-head)`}
        fillOpacity={fill}
      />
      {limb(armF, 0.12, jk, jkLit, jkDark, 'af')}
      {[pts.fiB, pts.fiF].map((f, i) => (
        <circle key={i} cx={f.x} cy={f.y} r={0.062 * s} fill={skin} fillOpacity={fill} />
      ))}
      {sketch > 0.01 &&
        [armB, legB, legF, torso, armF].map((d, i) => (
          <path
            key={`sk${i}`}
            d={d}
            stroke={mix(jacket, '#ffffff', 0.35)}
            strokeOpacity={sketch * 0.85}
            strokeWidth={i === 3 ? 0.3 * s : 2}
            strokeDasharray={i === 3 ? `3 ${0.05 * s}` : '6 7'}
            fill="none"
          />
        ))}
      {sketch > 0.01 && (
        <circle cx={pts.head.x} cy={pts.head.y} r={headR} stroke={INK} strokeOpacity={sketch * 0.7} strokeWidth={2} strokeDasharray="5 6" />
      )}
    </g>
  );
}

/** a fighter's joints on screen (frame units), and its pixels per world unit */
export function fighterJoints(v: View, x: number, facing: 1 | -1, pose: Pose, size = 1, z = 0): { pts: Record<string, Pt>; s: number } {
  const sk = posed(pose, 0, 0);
  const slide = -0.26 * clamp(pose.fall) * facing;
  const pts: Record<string, Pt> = {};
  KEYS.forEach((k) => (pts[k] = project(v, x + slide + sk[k][0] * facing * size, sk[k][1] * size, z)));
  return { pts, s: pts.hip.s * size };
}

/** where a fighter's head is, for tags and question marks */
export function headPoint(v: View, x: number, facing: 1 | -1, pose: Pose, size = 1, z = 0): Pt {
  const sk = posed(pose, 0, 0);
  const slide = -0.26 * clamp(pose.fall) * facing;
  return project(v, x + slide + sk.head[0] * facing * size, sk.head[1] * size, z);
}

// ---------------------------------------------------------------- the engine's boxes

type V3 = [number, number, number];
const FACES = [
  [4, 5, 7, 6],
  [0, 2, 3, 1],
  [1, 3, 7, 5],
  [0, 4, 6, 2],
  [2, 6, 7, 3],
  [0, 1, 5, 4],
];
export const BOX_W = 0.56;
export const BOX_D = 0.42;
export const BOX_H = 1.8;

export function boxCorners(x: number, z: number, facing: 1 | -1, tip: number, lift = 0): V3[] {
  const a = (clamp(tip, 0, 1) * Math.PI) / 2;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const pivot = x - (facing * BOX_W) / 2;
  const out: V3[] = [];
  for (let i = 0; i < 8; i++) {
    const u = i & 1 ? BOX_W : 0;
    const yy = i & 2 ? BOX_H : 0;
    const zz = i & 4 ? BOX_D / 2 : -BOX_D / 2;
    const rx = u * ca - yy * sa;
    const ry = u * sa + yy * ca;
    out.push([pivot + facing * rx, ry + lift, z + zz]);
  }
  return out;
}

/** The engine's stand-in: a flat, unshaded gray block with hard edges.
 *  `trace` draws it as a dashed outline only, the way it sits under paint. */
export function GrayBox({
  v,
  x,
  z = 0,
  facing,
  tip,
  lift = 0,
  opacity = 1,
  trace = 0,
  glow = 0,
  dx = 0,
}: {
  v: View;
  x: number;
  z?: number;
  facing: 1 | -1;
  tip: number;
  lift?: number;
  opacity?: number;
  trace?: number;
  glow?: number;
  dx?: number;
}) {
  if (opacity <= 0.001) return null;
  const c = boxCorners(x + dx, z, facing, tip, lift).map((q) => project(v, q[0], q[1], q[2]));
  const faces = FACES.map((f) => f.map((i) => c[i]));
  const visible = faces.filter((q) => {
    let a = 0;
    for (let i = 0; i < 4; i++) {
      const p0 = q[i];
      const p1 = q[(i + 1) % 4];
      a += p0.x * p1.y - p1.x * p0.y;
    }
    return a * facing < 0;
  });
  const solidA = 1 - trace;
  const edge = mix('#c9ccd2', AMBER, glow);
  return (
    <g opacity={opacity}>
      {glow > 0.01 &&
        visible.map((q, i) => (
          <polygon key={`g${i}`} points={poly(q)} fill="none" stroke={AMBER} strokeOpacity={0.35 * glow} strokeWidth={14} strokeLinejoin="round" />
        ))}
      {visible.map((q, i) => (
        <polygon
          key={i}
          points={poly(q)}
          fill={GRAY}
          fillOpacity={solidA}
          stroke={edge}
          strokeOpacity={lerp(1, 0.85, trace)}
          strokeWidth={lerp(2, 2.2, trace)}
          strokeDasharray={trace > 0.5 ? '7 6' : undefined}
          strokeLinejoin="miter"
        />
      ))}
    </g>
  );
}
/** the top-centre of a box, for its tag */
export function boxTop(v: View, x: number, facing: 1 | -1, tip: number, lift = 0, z = 0): Pt {
  const c = boxCorners(x, z, facing, tip, lift);
  const top = c.reduce((m, q) => (q[1] > m ? q[1] : m), -1);
  const xs = c.filter((q) => q[1] > top - 0.05).map((q) => q[0]);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  return project(v, mx, top, z);
}

// ---------------------------------------------------------------- tags, labels

const monoW = (text: string, size: number) => text.length * size * 0.61;
const uiW = (text: string, size: number) => text.length * size * 0.54;

/** a flat gray engine tag: hard corners, dark text */
export function Tag({
  x,
  y,
  text,
  size = 26,
  opacity = 1,
  anchor = 'middle',
  tone = 'gray',
  edge,
  edgeOp = 1,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  tone?: 'gray' | 'amber' | 'bad' | 'good';
  /** a colored rim, e.g. the jacket of the fighter the tag belongs to */
  edge?: string;
  edgeOp?: number;
}) {
  if (opacity <= 0.001) return null;
  const w = monoW(text, size) + size * 0.8;
  const h = size * 1.45;
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const fill = tone === 'gray' ? GRAY : tone === 'amber' ? AMBER : tone === 'bad' ? BAD : GOOD;
  return (
    <g opacity={opacity}>
      <rect x={left} y={y - h / 2} width={w} height={h} rx={3} fill={fill} />
      {edge && edgeOp > 0.001 && (
        <rect x={left - 2} y={y - h / 2 - 2} width={w + 4} height={h + 4} rx={4} fill="none" stroke={edge} strokeWidth={4} opacity={edgeOp} />
      )}
      <text
        x={left + w / 2}
        y={y + size * 0.36}
        textAnchor="middle"
        fontFamily={MONO}
        fontSize={size}
        fontWeight={600}
        fill="#121316"
      >
        {text}
      </text>
    </g>
  );
}
export const tagWidth = (text: string, size = 26) => monoW(text, size) + size * 0.8;

/**
 * One tag whose text changes, `from` to `to` as `u` goes 0 to 1. The plate
 * eases between the two widths; the old text is gone before the new one
 * shows, so the two never overprint.
 */
export function FlipTag({
  x,
  y,
  from,
  to,
  u,
  size = 26,
  opacity = 1,
  edge,
  edgeOp = 1,
}: {
  x: number;
  y: number;
  from: string;
  to: string;
  u: number;
  size?: number;
  opacity?: number;
  edge?: string;
  edgeOp?: number;
}) {
  if (opacity <= 0.001) return null;
  const k = clamp(u);
  const w = lerp(monoW(from, size), monoW(to, size), k) + size * 0.8;
  const h = size * 1.45;
  const left = x - w / 2;
  const word = (text: string, op: number) =>
    op > 0.001 && (
      <text x={x} y={y + size * 0.36} textAnchor="middle" fontFamily={MONO} fontSize={size} fontWeight={600} fill="#121316" opacity={op}>
        {text}
      </text>
    );
  return (
    <g opacity={opacity}>
      <rect x={left} y={y - h / 2} width={w} height={h} rx={3} fill={GRAY} />
      {edge && edgeOp > 0.001 && (
        <rect x={left - 2} y={y - h / 2 - 2} width={w + 4} height={h + 4} rx={4} fill="none" stroke={edge} strokeWidth={4} opacity={edgeOp} />
      )}
      {word(from, clamp(1 - k * 2))}
      {word(to, clamp(k * 2 - 1))}
    </g>
  );
}

export function Label({
  x,
  y,
  text,
  size = 30,
  color = INK,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  mono = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={mono ? MONO : UI}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      opacity={opacity}
      style={{ paintOrder: 'stroke' }}
      stroke="#0b0807"
      strokeOpacity={0.55}
      strokeWidth={size * 0.12}
    >
      {text}
    </text>
  );
}
export const labelWidth = (text: string, size = 30) => uiW(text, size);

// ---------------------------------------------------------------- the scrubber

export const T_END = 8;
/** The video's own timeline, along the bottom of the frame, with one marker fixed at 0:04. Drawn in stage units. */
export function Scrubber({
  frame,
  t,
  opacity = 1,
  mark = 1,
  glow = 0,
}: {
  frame: Frame;
  t: number;
  opacity?: number;
  mark?: number;
  glow?: number;
}) {
  if (opacity <= 0.001) return null;
  const x0 = frame.x + 90 * frame.k;
  const x1 = frame.x + (FW - 90) * frame.k;
  const y = frame.y + (FH - 30) * frame.k;
  const X = (s: number) => lerp(x0, x1, clamp(s / T_END));
  const xm = X(4);
  const xh = X(t);
  return (
    <g opacity={opacity}>
      <line x1={x0} y1={y} x2={x1} y2={y} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={4} strokeLinecap="round" />
      <line x1={x0} y1={y} x2={xh} y2={y} stroke={AMBER} strokeOpacity={0.75} strokeWidth={4} strokeLinecap="round" />
      {glow > 0.01 && <circle cx={xm} cy={y} r={22} fill={AMBER} opacity={0.25 * glow} />}
      <g opacity={mark}>
        <line x1={xm} y1={y - 13} x2={xm} y2={y + 13} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
        <Label x={xm} y={y - 22} text="0:04" size={26} color={AMBER} mono weight={700} />
      </g>
      <circle cx={xh} cy={y} r={8} fill={INK} />
    </g>
  );
}

// ---------------------------------------------------------------- the video model

/** The video model: a warm orb of paint, its specks turning slowly. */
export function ModelOrb({
  x,
  y,
  r = 60,
  phase = 0,
  opacity = 1,
  id,
  heat = 0,
}: {
  x: number;
  y: number;
  r?: number;
  phase?: number;
  opacity?: number;
  id: string;
  heat?: number;
}) {
  if (opacity <= 0.001) return null;
  const specks = Array.from({ length: 16 }, (_, i) => {
    const a = phase * (0.6 + (i % 3) * 0.2) + i * 2.399;
    const rr = r * (0.35 + 0.55 * ((i * 0.618) % 1));
    return { x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr * 0.85, r: 2.5 + (i % 4) };
  });
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-orb`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fff1d0" />
          <stop offset="0.35" stopColor={AMBER} />
          <stop offset="1" stopColor="#8a4a12" />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r * 1.9} fill={AMBER} opacity={0.07 + 0.08 * heat} />
      <circle cx={x} cy={y} r={r * 1.35} fill={AMBER} opacity={0.1 + 0.1 * heat} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-orb)`} />
      {specks.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff6e0" opacity={0.55} />
      ))}
    </g>
  );
}

// ---------------------------------------------------------------- the engine's icon

/** The engine: a flat gray cube, the same in every chapter. */
export function EngineIcon({ x, y, size, opacity = 1, lit = 0 }: { x: number; y: number; size: number; opacity?: number; lit?: number }) {
  if (opacity <= 0.001) return null;
  const w = size;
  const h = size * 1.1;
  const d = size * 0.38;
  const edge = mix('#c9ccd2', '#ffffff', lit);
  return (
    <g opacity={opacity} stroke={edge} strokeWidth={2} strokeLinejoin="miter">
      <polygon fill={GRAY} points={`${x - w / 2},${y - h / 2} ${x + w / 2},${y - h / 2} ${x + w / 2},${y + h / 2} ${x - w / 2},${y + h / 2}`} />
      <polygon fill={mix(GRAY, '#ffffff', 0.18)} points={`${x - w / 2},${y - h / 2} ${x - w / 2 + d},${y - h / 2 - d * 0.7} ${x + w / 2 + d},${y - h / 2 - d * 0.7} ${x + w / 2},${y - h / 2}`} />
      <polygon fill={mix(GRAY, '#000000', 0.18)} points={`${x + w / 2},${y - h / 2} ${x + w / 2 + d},${y - h / 2 - d * 0.7} ${x + w / 2 + d},${y + h / 2 - d * 0.7} ${x + w / 2},${y + h / 2}`} />
    </g>
  );
}

// ---------------------------------------------------------------- a check and a cross

export function Check({ x, y, size = 40, p = 1, opacity = 1 }: { x: number; y: number; size?: number; p?: number; opacity?: number }) {
  if (opacity <= 0.001 || p <= 0) return null;
  const L = size * 1.9;
  return (
    <path
      d={`M${x - size * 0.5},${y} L${x - size * 0.12},${y + size * 0.4} L${x + size * 0.55},${y - size * 0.45}`}
      fill="none"
      stroke={GOOD}
      strokeWidth={size * 0.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={L}
      strokeDashoffset={L * (1 - clamp(p))}
      opacity={opacity}
    />
  );
}
export function Cross({ x, y, size = 40, p = 1, opacity = 1 }: { x: number; y: number; size?: number; p?: number; opacity?: number }) {
  if (opacity <= 0.001 || p <= 0) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  const s = size / 2;
  return (
    <g opacity={opacity} stroke={BAD} strokeWidth={size * 0.2} strokeLinecap="round">
      <line x1={x - s} y1={y - s} x2={x - s + 2 * s * a} y2={y - s + 2 * s * a} />
      {b > 0 && <line x1={x + s} y1={y - s} x2={x + s - 2 * s * b} y2={y - s + 2 * s * b} />}
    </g>
  );
}

// ---------------------------------------------------------------- a portrait card

/** A reference portrait: head and shoulders, square-on, on a flat studio backdrop, in a frame of the fighter's colour. */
export function Portrait({
  x,
  y,
  w = 150,
  jacket,
  opacity = 1,
  id,
}: {
  x: number;
  y: number;
  w?: number;
  jacket: string;
  opacity?: number;
  id: string;
}) {
  if (opacity <= 0.001) return null;
  const h = w * 1.25;
  const cx = x + w / 2;
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={`${id}-pc`}>
          <rect x={x} y={y} width={w} height={h} rx={8} />
        </clipPath>
        <radialGradient id={`${id}-pf`} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#ffe2c6" />
          <stop offset="1" stopColor={SKIN_DARK} />
        </radialGradient>
      </defs>
      <g clipPath={`url(#${id}-pc)`}>
        <rect x={x} y={y} width={w} height={h} fill="#6a7486" />
        <ellipse cx={cx} cy={y + h * 0.35} rx={w * 0.55} ry={h * 0.4} fill="#8d97a8" opacity={0.6} />
        <path
          d={`M${x + w * 0.08},${y + h} Q${x + w * 0.12},${y + h * 0.68} ${cx},${y + h * 0.66} Q${x + w * 0.88},${y + h * 0.68} ${x + w * 0.92},${y + h} Z`}
          fill={jacket}
        />
        <path
          d={`M${x + w * 0.2},${y + h} Q${x + w * 0.22},${y + h * 0.74} ${cx},${y + h * 0.71}`}
          stroke={mix(jacket, '#ffe9c8', 0.4)}
          strokeWidth={w * 0.05}
          fill="none"
          opacity={0.7}
        />
        <rect x={cx - w * 0.07} y={y + h * 0.52} width={w * 0.14} height={h * 0.16} fill={SKIN_DARK} />
        <ellipse cx={cx} cy={y + h * 0.37} rx={w * 0.23} ry={w * 0.27} fill={HAIR} />
        <ellipse cx={cx} cy={y + h * 0.41} rx={w * 0.2} ry={w * 0.24} fill={`url(#${id}-pf)`} />
        <circle cx={cx - w * 0.075} cy={y + h * 0.4} r={w * 0.018} fill="#2a1a13" />
        <circle cx={cx + w * 0.075} cy={y + h * 0.4} r={w * 0.018} fill="#2a1a13" />
        <path d={`M${cx - w * 0.06},${y + h * 0.5} Q${cx},${y + h * 0.52} ${cx + w * 0.06},${y + h * 0.5}`} stroke="#7a3f2c" strokeWidth={2.5} fill="none" />
      </g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="none" stroke={jacket} strokeWidth={5} />
    </g>
  );
}

// Holes That Follow: the recurring cast. The flange (a lit plate with two round holes and two ribs, drawn as a real
// 3D solid), its triangle skin, the rule (teal) and fixed (amber) construction lines, the ruler, the score meter and
// the size dial. Every chapter draws these with the same proportions and colors.
import type { ReactNode } from 'react';
import { Delaunay, interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';

// ───────────────────────── colors ─────────────────────────

export const FLANGE = '#9fb4c7';
export const RULE = '#5ad1b8';
export const FIXED = '#f2a65a';
export const RULER = '#e6edf3';
export const METER = '#c9d1d9';
export const BAD = '#fb7185';
export const GOOD = '#8ee07c';
export const INK = '#eef3f8';
export const DIM = '#9fb0c4';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export type V3 = [number, number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Item i of n driven by one channel p in 0..1. */
export const stag = (p: number, i: number, n: number, w = 0.35) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const pathD = (pts: Pt[], close = true) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';

// ───────────────────────── the part ─────────────────────────

/** plate width, thickness, hole radius, rib width and rib height, in mm */
export const W = 24;
export const T = 3;
export const R = 3.5;
export const RW = 1.5;
export const RH = 2.6;
/** The design: holes a quarter of the length from the middle, each rib an eighth of the length from the middle
 *  (5 mm out at 40 mm, 8 mm out at 64 mm), so the ribs stretch with the plate exactly as a mesh would. */
export const ruleHoles = (L: number) => [-L / 4, L / 4];
export const ribsFor = (L: number) => [-L / 8, L / 8];
/** The fixed program: holes at ±10 mm whatever the length. */
export const fixedHoles = () => [-10, 10];

// ───────────────────────── the view ─────────────────────────

/** An orthographic camera looking at the table from the front and above. */
export interface View {
  cx: number;
  cy: number;
  /** px per mm */
  s: number;
  /** turn about the vertical axis, radians */
  yaw: number;
  /** angle above the table, radians (π/2 is straight down) */
  elev: number;
}
export const ELEV = 0.98;
/** The drafting view: as good as straight down (circles stay round to half a percent), with a sliver of the plate's
 *  front edge still showing. Every drawing of construction lines uses it; only the bare solid tilts to ELEV. */
export const PLAN = 1.47;

export interface Cam {
  P: (p: V3) => Pt;
  eye: V3;
  v: View;
}
export function camera(v: View): Cam {
  const cf = Math.cos(v.yaw);
  const sf = Math.sin(v.yaw);
  const se = Math.sin(v.elev);
  const ce = Math.cos(v.elev);
  return {
    v,
    P: ([x, y, z]) => {
      const xr = x * cf - y * sf;
      const yr = x * sf + y * cf;
      return [v.cx + v.s * xr, v.cy + v.s * (yr * se - z * ce)];
    },
    eye: [sf * ce, cf * ce, se],
  };
}

export type Pose = (p: V3) => V3;
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const LIGHT: V3 = (() => {
  const l: V3 = [-0.35, 0.45, 1];
  const n = Math.hypot(...l);
  return [l[0] / n, l[1] / n, l[2] / n];
})();
const metal = interpolateRgb('#121b25', '#d9e6f1');

/** The two poses of a part that may be stretched along x and hinged open at x0; `gap` pulls the hinged piece
 *  away along x, so the part is torn in two. */
export function posesFor(xs: number, hinge?: { x0: number; a: number; gap?: number } | null) {
  const base: Pose = ([x, y, z]) => [x * xs, y, z];
  if (!hinge || (hinge.a < 1e-4 && (hinge.gap ?? 0) < 1e-4)) return { base, right: base, x0: Infinity };
  const c = Math.cos(hinge.a);
  const s = Math.sin(hinge.a);
  const x0 = hinge.x0;
  const g = hinge.gap ?? 0;
  const right: Pose = ([x, y, z]) => {
    const dx = x - x0;
    const dz = z - T;
    return base([x0 + g + dx * c - dz * s, y, T + dx * s + dz * c]);
  };
  return { base, right, x0 };
}

function faceShade(pose: Pose, at: V3, n: V3, eye: V3): { vis: boolean; col: string } {
  const a = pose(at);
  const b = pose([at[0] + n[0], at[1] + n[1], at[2] + n[2]]);
  const m: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(...m) || 1;
  const nn: V3 = [m[0] / len, m[1] / len, m[2] / len];
  const k = 0.16 + 0.62 * Math.max(0, dot(nn, LIGHT));
  return { vis: dot(nn, eye) > 1e-3, col: metal(k) };
}

/** a circle of radius r around (hx, 0) on the plane z, as world points */
export function ring(hx: number, z: number, r = R, n = 40, y0 = 0): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    out.push([hx + r * Math.cos(t), y0 + r * Math.sin(t), z]);
  }
  return out;
}

export interface FlangeProps {
  id: string;
  view: View;
  L: number;
  holes: number[];
  ribs: number[];
  /** stretch everything along x, the way a mesh is stretched */
  xs?: number;
  hinge?: { x0: number; a: number; gap?: number } | null;
  /** 0..1: the ribs glow red where a hole cuts them */
  cut?: number;
  /** px: draw the red cut edges this thick, with a glow round them (default 3, no glow) */
  cutWidth?: number;
  /** 0..1: the hole rims light up in `rimColor` */
  rim?: number;
  rimColor?: string;
  opacity?: number;
  shadow?: boolean;
}

/** The flange as a solid: plate, two through-holes, two ribs, lit from above. */
export function Flange(p: FlangeProps) {
  const { view, L, holes, ribs, id } = p;
  const op = p.opacity ?? 1;
  if (op <= 0.001) return null;
  const cam = camera(view);
  const { P, eye } = cam;
  const xs = p.xs ?? 1;
  const poses = posesFor(xs, p.hinge);
  const cut = p.cut ?? 0;
  const rim = p.rim ?? 0;
  const pieces: { a: number; b: number; pose: Pose }[] =
    poses.x0 < L / 2 ? [
      { a: -L / 2, b: poses.x0, pose: poses.base },
      { a: poses.x0, b: L / 2, pose: poses.right },
    ] : [{ a: -L / 2, b: L / 2, pose: poses.base }];
  const proj = (pose: Pose, pts: V3[]) => pts.map((q) => P(pose(q)));
  const out: ReactNode[] = [];

  if (p.shadow !== false) {
    const c = P([0, 2, 0]);
    out.push(
      <ellipse key="sh" cx={c[0]} cy={c[1] + 10} rx={(L * xs * 0.5 + 6) * view.s} ry={(W * 0.5 + 5) * view.s * Math.sin(view.elev)}
        fill={`url(#${id}-shadow)`} />,
    );
  }

  pieces.forEach((pc, pi) => {
    const { a, b, pose } = pc;
    const myHoles = holes.filter((h) => h > a && h < b);
    const faces: { pts: V3[]; n: V3 }[] = [
      { pts: [[a, W / 2, 0], [b, W / 2, 0], [b, W / 2, T], [a, W / 2, T]], n: [0, 1, 0] },
      { pts: [[a, -W / 2, 0], [b, -W / 2, 0], [b, -W / 2, T], [a, -W / 2, T]], n: [0, -1, 0] },
      { pts: [[b, -W / 2, 0], [b, W / 2, 0], [b, W / 2, T], [b, -W / 2, T]], n: [1, 0, 0] },
      { pts: [[a, -W / 2, 0], [a, W / 2, 0], [a, W / 2, T], [a, -W / 2, T]], n: [-1, 0, 0] },
      { pts: [[a, -W / 2, 0], [b, -W / 2, 0], [b, W / 2, 0], [a, W / 2, 0]], n: [0, 0, -1] },
    ];
    faces.forEach((f, fi) => {
      const sh = faceShade(pose, f.pts[0], f.n, eye);
      if (!sh.vis) return;
      out.push(<path key={`f${pi}-${fi}`} d={pathD(proj(pose, f.pts))} fill={sh.col} stroke={sh.col} strokeWidth={0.6} />);
    });
    // hole walls: the far inside of each bore, seen past its near rim
    myHoles.forEach((hx, hi) => {
      const top = pathD(proj(pose, ring(hx, T)));
      const bot = pathD(proj(pose, ring(hx, 0)));
      out.push(<path key={`w${pi}-${hi}`} d={top + bot} fillRule="evenodd" fill={`url(#${id}-bore)`} />);
    });
    const top = faceShade(pose, [a, 0, T], [0, 0, 1], eye);
    if (top.vis) {
      const rect: V3[] = [[a, -W / 2, T], [b, -W / 2, T], [b, W / 2, T], [a, W / 2, T]];
      const d = pathD(proj(pose, rect)) + myHoles.map((hx) => pathD(proj(pose, ring(hx, T)))).join('');
      out.push(<path key={`t${pi}`} d={d} fillRule="evenodd" fill={top.col} />);
      out.push(<path key={`s${pi}`} d={d} fillRule="evenodd" fill={`url(#${id}-sheen)`} />);
      // a rim of light along the plate's edges
      out.push(<path key={`r${pi}`} d={pathD(proj(pose, [[a, -W / 2, T], [b, -W / 2, T]]), false)} stroke="#f2f8ff" strokeOpacity={0.75} strokeWidth={1.6} />);
      out.push(<path key={`r2${pi}`} d={pathD(proj(pose, [[a, W / 2, T], [b, W / 2, T]]), false)} stroke="#dbe8f4" strokeOpacity={0.55} strokeWidth={1.2} />);
      if (rim > 0.001) {
        myHoles.forEach((hx, hi) => {
          const d2 = pathD(proj(pose, ring(hx, T)));
          out.push(<path key={`rg${pi}-${hi}`} d={d2} fill="none" stroke={p.rimColor ?? INK} strokeOpacity={0.3 * rim} strokeWidth={9} />);
          out.push(<path key={`rl${pi}-${hi}`} d={d2} fill="none" stroke={p.rimColor ?? INK} strokeOpacity={rim} strokeWidth={2.6} />);
        });
      }
    }
    // ribs, each casting a short shadow away from the light
    ribs.filter((c) => c > a && c < b).forEach((c, ri) => {
      const sx = (-LIGHT[0] / LIGHT[2]) * RH;
      const sy = (-LIGHT[1] / LIGHT[2]) * RH;
      const y0 = -W / 2;
      const y1 = W / 2;
      const shPts: V3[] = [
        [c - RW / 2, y0, T], [c + RW / 2, y0, T], [c + RW / 2 + sx, Math.max(y0, y0 + sy), T],
        [c + RW / 2 + sx, y1 + sy, T], [c + RW / 2, y1, T], [c - RW / 2, y1, T],
      ];
      out.push(<path key={`rs${pi}-${ri}`} d={pathD(proj(pose, shPts))} fill="#000" fillOpacity={0.3} />);
    });
    ribs.filter((c) => c > a && c < b).forEach((c, ri) => {
      out.push(<Rib key={`rib${pi}-${ri}`} c={c} holes={myHoles} pose={pose} cam={cam} cut={cut} cutWidth={p.cutWidth} />);
    });
  });

  return <g opacity={op}>{out}</g>;
}

/** One rib: a bar across the plate, split where a hole passes through it. */
function Rib({ c, holes, pose, cam, cut, cutWidth }: { c: number; holes: number[]; pose: Pose; cam: Cam; cut: number; cutWidth?: number }) {
  const { P, eye } = cam;
  const x0 = c - RW / 2;
  const x1 = c + RW / 2;
  const z0 = T;
  const z1 = T + RH;
  const h = (x: number) => {
    let m = 0;
    for (const hx of holes) {
      const d = Math.abs(x - hx);
      if (d < R) m = Math.max(m, Math.sqrt(R * R - d * d));
    }
    return m;
  };
  const N = 14;
  const xsS: number[] = [];
  for (let i = 0; i <= N; i++) xsS.push(lerp(x0, x1, i / N));
  const cutAny = xsS.some((x) => h(x) > 0.01);
  const pr = (pts: V3[]) => pathD(pts.map((q) => P(pose(q))));
  const redMix = interpolateRgb(metal(0.8), BAD);
  const red = cutAny ? cut : 0;
  const topCol = metal(0.8);
  const frontShade = faceShade(pose, [x0, W / 2, z0], [0, 1, 0], eye);
  const right = faceShade(pose, [x1, 0, z0], [1, 0, 0], eye);
  const left = faceShade(pose, [x0, 0, z0], [-1, 0, 0], eye);
  const out: ReactNode[] = [];
  // the back piece's top, then the wall a hole leaves in it, then the near faces and the front piece's top
  const backTop: V3[] = [[x0, -W / 2, z1], [x1, -W / 2, z1], ...xsS.slice().reverse().map((x): V3 => [x, -h(x), z1])];
  // order the back top so the polygon runs x0→x1 along the back edge then x1→x0 along the cut
  out.push(<path key="bt" d={pr(backTop)} fill={topCol} />);
  if (cutAny) {
    const wall: V3[] = [...xsS.map((x): V3 => [x, -h(x), z1]), ...xsS.slice().reverse().map((x): V3 => [x, -h(x), z0])];
    out.push(<path key="cw" d={pr(wall)} fill={redMix(0.25 + 0.75 * red)} />);
  }
  const sideFace = (x: number, sh: { vis: boolean; col: string }, k: string) => {
    if (!sh.vis) return;
    const hh = h(x);
    out.push(<path key={k + 'b'} d={pr([[x, -W / 2, z0], [x, -hh, z0], [x, -hh, z1], [x, -W / 2, z1]])} fill={sh.col} />);
    out.push(<path key={k + 'f'} d={pr([[x, hh, z0], [x, W / 2, z0], [x, W / 2, z1], [x, hh, z1]])} fill={sh.col} />);
  };
  sideFace(x1, right, 'sr');
  sideFace(x0, left, 'sl');
  if (frontShade.vis) {
    out.push(<path key="ff" d={pr([[x0, W / 2, z0], [x1, W / 2, z0], [x1, W / 2, z1], [x0, W / 2, z1]])} fill={frontShade.col} />);
  }
  const frontTop: V3[] = [...xsS.map((x): V3 => [x, h(x), z1]), [x1, W / 2, z1], [x0, W / 2, z1]];
  out.push(<path key="ft" d={pr(frontTop)} fill={topCol} />);
  out.push(<path key="hl" d={pathD([P(pose([x0, -W / 2, z1])), P(pose([x1, -W / 2, z1]))], false)} stroke="#f2f8ff" strokeOpacity={0.6} strokeWidth={1.2} />);
  if (red > 0.01) {
    // red only where the hole bites the bar: a band along each cut edge, and the edge itself
    const RR = R + 0.9;
    const h2 = (x: number) => {
      let m = 0;
      for (const hx of holes) {
        const d = Math.abs(x - hx);
        if (d < RR) m = Math.max(m, Math.sqrt(RR * RR - d * d));
      }
      return Math.min(W / 2, m);
    };
    const band = (sgn: number) => pr([
      ...xsS.map((x): V3 => [x, sgn * h2(x), z1 + 0.02]),
      ...xsS.slice().reverse().map((x): V3 => [x, sgn * h(x), z1 + 0.02]),
    ]);
    out.push(<path key="rb1" d={band(-1)} fill={BAD} fillOpacity={0.85 * red} />);
    out.push(<path key="rb2" d={band(1)} fill={BAD} fillOpacity={0.85 * red} />);
    const edge = (sgn: number) => pathD(xsS.filter((x) => h(x) > 0.01).map((x) => P(pose([x, sgn * h(x), z1]))), false);
    const cw = cutWidth ?? 3;
    if (cutWidth !== undefined) {
      out.push(<path key="rg1" d={edge(-1)} fill="none" stroke={BAD} strokeWidth={cw * 3} strokeOpacity={0.3 * red} strokeLinecap="round" />);
      out.push(<path key="rg2" d={edge(1)} fill="none" stroke={BAD} strokeWidth={cw * 3} strokeOpacity={0.3 * red} strokeLinecap="round" />);
    }
    out.push(<path key="re1" d={edge(-1)} fill="none" stroke={BAD} strokeWidth={cw} strokeOpacity={red} strokeLinecap="round" />);
    out.push(<path key="re2" d={edge(1)} fill="none" stroke={BAD} strokeWidth={cw} strokeOpacity={red} strokeLinecap="round" />);
  }
  return <g>{out}</g>;
}

/** Gradients every flange needs; put one inside <defs> per chapter. */
export function FlangeDefs({ id }: { id: string }) {
  return (
    <>
      <radialGradient id={`${id}-shadow`}>
        <stop offset="0" stopColor="#000" stopOpacity={0.55} />
        <stop offset="0.7" stopColor="#000" stopOpacity={0.25} />
        <stop offset="1" stopColor="#000" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-bore`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#202c38" />
        <stop offset="1" stopColor="#4c5e70" />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.2} />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.02} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.2} />
      </linearGradient>
      <linearGradient id={`${id}-sweep`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0} />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.75} />
        <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
      </linearGradient>
      <radialGradient id={`${id}-pool`}>
        <stop offset="0" stopColor={FLANGE} stopOpacity={0.1} />
        <stop offset="1" stopColor={FLANGE} stopOpacity={0} />
      </radialGradient>
    </>
  );
}

/** A soft pool of light on the table under the part. */
export function Pool({ id, x, y, rx, ry, opacity = 1 }: { id: string; x: number; y: number; rx: number; ry: number; opacity?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id}-pool)`} opacity={opacity} />;
}

/** The bright band that passes over a part when its recipe runs; u goes 0→1 left to right. */
export function Sweep({ id, view, L, xs = 1, u }: { id: string; view: View; L: number; xs?: number; u: number }) {
  if (u <= 0 || u >= 1) return null;
  const { P } = camera(view);
  const xc = lerp(-L / 2 - 3, L / 2 + 3, u);
  const a = clamp(xc - 4, -L / 2, L / 2) * xs;
  const b = clamp(xc + 4, -L / 2, L / 2) * xs;
  if (b - a < 0.05) return null;
  const pts = [P([a, -W / 2, T + 0.05]), P([b, -W / 2, T + 0.05]), P([b, W / 2, T + 0.05]), P([a, W / 2, T + 0.05])];
  return <path d={pathD(pts)} fill={`url(#${id}-sweep)`} opacity={Math.sin(u * Math.PI) * 0.9 + 0.1} style={{ mixBlendMode: 'screen' }} />;
}

// ───────────────────────── construction lines ─────────────────────────

export interface DraftProps {
  view: View;
  L: number;
  holes: number[];
  color: string;
  xs?: number;
  /** draw-on progress of the outline, the holes and the center marks */
  outline?: number;
  circles?: number;
  marks?: number;
  opacity?: number;
  /** extra halo, 0..1 */
  glow?: number;
  /** lines a little above the plate top, so they read over the ribs */
  z?: number;
  width?: number;
  /** shift on screen */
  dx?: number;
  dy?: number;
  /** draw-on progress of each circle on its own (overrides `circles`) */
  circleEach?: number[];
  /** a dash pattern in px for every line, once drawn (two programs laid exactly on each other) */
  pattern?: string;
  patternOffset?: number;
}

/** The recipe drawn as thin construction lines on the plate's top. */
export function Draft(p: DraftProps) {
  const op = p.opacity ?? 1;
  if (op <= 0.001) return null;
  const { P } = camera({ ...p.view, cx: p.view.cx + (p.dx ?? 0), cy: p.view.cy + (p.dy ?? 0) });
  const xs = p.xs ?? 1;
  const z = p.z ?? T;
  const Q = (x: number, y: number) => P([x * xs, y, z]);
  const L = p.L;
  const sw = p.width ?? 2;
  const outline = p.outline ?? 1;
  const circles = p.circles ?? 1;
  const marks = p.marks ?? 1;
  const glow = p.glow ?? 0;
  const rect = pathD([Q(-L / 2, -W / 2), Q(L / 2, -W / 2), Q(L / 2, W / 2), Q(-L / 2, W / 2)]);
  const holes = p.holes.map((hx) => pathD(ring(hx, z, R, 48).map(([x, y]) => Q(x, y))));
  const m = 1.6;
  const crosses = p.holes.map((hx) => `M${Q(hx - R - m, 0).join(',')}L${Q(hx + R + m, 0).join(',')}M${Q(hx, -R - m).join(',')}L${Q(hx, R + m).join(',')}`);
  const center = `M${Q(-L / 2 - 2, 0).join(',')}L${Q(L / 2 + 2, 0).join(',')}`;
  const line = (d: string, u: number, k: string, w = sw, dash?: string) => {
    if (u <= 0.001) return null;
    const pat = !dash && p.pattern && u >= 1 ? p.pattern : undefined;
    return (
      <g key={k}>
        {glow > 0.01 && <path d={d} fill="none" stroke={p.color} strokeOpacity={0.28 * glow} strokeWidth={w + 8} pathLength={1} strokeDasharray={u < 1 ? `${u} 1` : undefined} strokeLinecap="round" />}
        <path d={d} fill="none" stroke={p.color} strokeWidth={w} pathLength={dash || pat ? undefined : 1}
          strokeDasharray={dash ?? pat ?? (u < 1 ? `${u} 1` : undefined)} strokeDashoffset={pat ? p.patternOffset ?? 0 : undefined}
          strokeOpacity={dash ? u : 1} strokeLinecap={pat ? 'butt' : 'round'} />
      </g>
    );
  };
  return (
    <g opacity={op}>
      {line(rect, outline, 'o')}
      {line(center, marks, 'c', 1.2, '14 5 3 5')}
      {holes.map((d, i) => line(d, p.circleEach?.[i] ?? circles, 'h' + i))}
      {crosses.map((d, i) => line(d, Math.min(marks, p.circleEach?.[i] ?? 1), 'x' + i, 1.4))}
    </g>
  );
}

/** A dimension line along x on the plate top, from xa to xb at depth y, with end ticks. Returns the label anchor too. */
export function dimension(view: View, xa: number, xb: number, y: number, xs = 1, z = T) {
  const { P } = camera(view);
  const a = P([xa * xs, y, z]);
  const b = P([xb * xs, y, z]);
  const ea = P([xa * xs, 0, z]);
  const eb = P([xb * xs, 0, z]);
  return { a, b, ea, eb, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Pt };
}

export function Dim({ view, xa, xb, y, xs = 1, color, u = 1, opacity = 1, width = 2, ext = true, z = T }: {
  view: View; xa: number; xb: number; y: number; xs?: number; color: string; u?: number; opacity?: number; width?: number; ext?: boolean; z?: number;
}) {
  if (opacity <= 0.001 || u <= 0.001) return null;
  const d = dimension(view, xa, xb, y, xs, z);
  const bx = lerp(d.a[0], d.b[0], u);
  const by = lerp(d.a[1], d.b[1], u);
  const tick = (q: Pt) => `M${q[0]},${q[1] - 9}L${q[0]},${q[1] + 9}`;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={width} strokeLinecap="round" fill="none">
      {ext && <path d={`M${d.ea[0]},${d.ea[1]}L${d.a[0]},${d.a[1]}`} strokeOpacity={0.55} strokeDasharray="3 4" strokeWidth={1.3} />}
      {ext && u > 0.98 && <path d={`M${d.eb[0]},${d.eb[1]}L${d.b[0]},${d.b[1]}`} strokeOpacity={0.55} strokeDasharray="3 4" strokeWidth={1.3} />}
      <path d={`M${d.a[0]},${d.a[1]}L${bx},${by}`} />
      <path d={tick(d.a)} />
      {u > 0.98 && <path d={tick(d.b)} />}
    </g>
  );
}

// ───────────────────────── text ─────────────────────────

export function Txt({ x, y, children, size = 28, color = INK, anchor = 'middle', weight = 600, opacity = 1, font = FONT, italic }: {
  x: number; y: number; children: ReactNode; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number; opacity?: number; font?: string; italic?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} fontWeight={weight} fontFamily={font} opacity={opacity}
      fontStyle={italic ? 'italic' : undefined}
      stroke="rgba(6,9,14,0.8)" strokeWidth={size * 0.16} paintOrder="stroke" strokeLinejoin="round" dominantBaseline="middle">
      {children}
    </text>
  );
}

// ───────────────────────── the ruler ─────────────────────────

/** A ruler on the table in front of the plate, as long as the plate. The label sits in a gap at its middle. */
export function Ruler({ view, L, xs = 1, label, opacity = 1, u = 1, ghostL, ghostLabel, ghostOpacity = 0, y = W / 2 + 5, labelSize = 34, color = RULER }: {
  view: View; L: number; xs?: number; label?: string; opacity?: number; u?: number;
  ghostL?: number; ghostLabel?: string; ghostOpacity?: number; y?: number; labelSize?: number; color?: string;
}) {
  if (opacity <= 0.001) return null;
  const { P } = camera(view);
  const half = (L * xs) / 2;
  const a = P([-half * u, y, 0]);
  const b = P([half * u, y, 0]);
  const gap = label ? labelSize * 0.34 * label.length + 22 : 0;
  const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ux = (b[0] - a[0]) / len;
  const uy = (b[1] - a[1]) / len;
  const g1: Pt = [mid[0] - ux * gap / 2, mid[1] - uy * gap / 2];
  const g2: Pt = [mid[0] + ux * gap / 2, mid[1] + uy * gap / 2];
  const ticks: string[] = [];
  const step = 2;
  const n = Math.floor((2 * half * u) / step);
  for (let i = 0; i <= n; i++) {
    const x = -half * u + i * step;
    const q = P([x, y, 0]);
    const along = Math.abs(q[0] - mid[0]);
    if (label && along < gap / 2 + 2) continue;
    const big = i % 5 === 0;
    ticks.push(`M${q[0].toFixed(1)},${q[1].toFixed(1)}L${q[0].toFixed(1)},${(q[1] - (big ? 9 : 5)).toFixed(1)}`);
  }
  const g = ghostL !== undefined ? P([(ghostL * xs) / 2, y, 0]) : null;
  return (
    <g opacity={opacity}>
      <g stroke={color} strokeWidth={1.6} strokeLinecap="round" fill="none">
        {label ? (
          <>
            <path d={`M${a[0]},${a[1]}L${g1[0]},${g1[1]}`} />
            <path d={`M${g2[0]},${g2[1]}L${b[0]},${b[1]}`} />
          </>
        ) : (
          <path d={`M${a[0]},${a[1]}L${b[0]},${b[1]}`} />
        )}
        <path d={ticks.join('')} strokeWidth={1.1} strokeOpacity={0.7} />
        <path d={`M${a[0]},${a[1] - 16}L${a[0]},${a[1] + 8}M${b[0]},${b[1] - 16}L${b[0]},${b[1] + 8}`} strokeWidth={2.2} />
      </g>
      {label && <Txt x={mid[0]} y={mid[1] - 1} size={labelSize} color={color} weight={650}>{label}</Txt>}
      {g && ghostOpacity > 0.001 && (
        <g opacity={ghostOpacity}>
          <path d={`M${g[0]},${g[1] - 22}L${g[0]},${g[1] + 10}`} stroke={DIM} strokeWidth={2} strokeDasharray="4 4" />
          <Txt x={g[0]} y={g[1] + 32} size={24} color={DIM} weight={600}>{ghostLabel}</Txt>
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the meter ─────────────────────────

/** The overlap score: a slim vertical bar that fills from the bottom. */
export function Meter({ x, y, h, v, opacity = 1, color = METER, value, valueOpacity = 1, label, labelOpacity = 1, pulse = 0, grey = 0 }: {
  x: number; y: number; h: number; v: number; opacity?: number; color?: string; value?: string; valueOpacity?: number;
  label?: string; labelOpacity?: number; pulse?: number;
  /** 0..1: the fill empties to a dashed outline, a reading of something that is no longer on the stage */
  grey?: number;
}) {
  if (opacity <= 0.001) return null;
  const w = 18;
  const fh = h * clamp(v);
  return (
    <g opacity={opacity}>
      {pulse > 0.01 && <rect x={x - w / 2 - 8} y={y - 8} width={w + 16} height={h + 16} rx={14} fill={color} opacity={0.12 * pulse} />}
      <rect x={x - w / 2} y={y} width={w} height={h} rx={w / 2} fill="#ffffff" fillOpacity={0.05} stroke={color} strokeOpacity={0.55} strokeWidth={1.5} />
      {fh > 0.5 && <rect x={x - w / 2 + 3} y={y + h - fh + 3} width={w - 6} height={Math.max(0, fh - 6)} rx={(w - 6) / 2} fill={color} fillOpacity={1 - 0.9 * grey} />}
      {fh > 0.5 && grey > 0.01 && <rect x={x - w / 2 + 3} y={y + h - fh + 3} width={w - 6} height={Math.max(0, fh - 6)} rx={(w - 6) / 2} fill="none"
        stroke={color} strokeWidth={1.6} strokeDasharray="4 4" opacity={grey} />}
      {[0.25, 0.5, 0.75].map((k) => (
        <path key={k} d={`M${x + w / 2 + 2},${y + h * (1 - k)}L${x + w / 2 + 8},${y + h * (1 - k)}`} stroke={color} strokeOpacity={0.4} strokeWidth={1.2} />
      ))}
      {value && <Txt x={x} y={y - 30} size={38} color={INK} weight={700} opacity={valueOpacity}>{value}</Txt>}
      {label && <Txt x={x} y={y + h + 30} size={24} color={color} weight={600} opacity={labelOpacity}>{label}</Txt>}
    </g>
  );
}

// ───────────────────────── the size dial ─────────────────────────

/** A knob that sets the one number allowed to change. `turn` 0..1 sweeps its pointer through 270°. */
export function Dial({ x, y, r = 58, turn, opacity = 1, marked = 1, lit = 0, grey = 0, color = RULE, label, labelOpacity = 1, id }: {
  x: number; y: number; r?: number; turn: number; opacity?: number; marked?: number; lit?: number; grey?: number; color?: string;
  label?: string; labelOpacity?: number; id: string;
}) {
  if (opacity <= 0.001) return null;
  const a0 = Math.PI * 0.75;
  const ang = a0 + turn * Math.PI * 1.5;
  const col = interpolateRgb(color, '#6b7785')(grey);
  const ticks: string[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = a0 + (i / 12) * Math.PI * 1.5;
    const r1 = r + 8;
    const r2 = r + (i % 3 === 0 ? 20 : 14);
    ticks.push(`M${x + r1 * Math.cos(a)},${y + r1 * Math.sin(a)}L${x + r2 * Math.cos(a)},${y + r2 * Math.sin(a)}`);
  }
  // the arc of how far it has been turned
  const arcPts: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = a0 + (i / 40) * turn * Math.PI * 1.5;
    arcPts.push([x + (r + 4) * Math.cos(a), y + (r + 4) * Math.sin(a)]);
  }
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-knob`} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#dbe6f0" />
          <stop offset="0.55" stopColor="#7d90a3" />
          <stop offset="1" stopColor="#2b3846" />
        </radialGradient>
      </defs>
      {lit > 0.01 && <circle cx={x} cy={y} r={r + 30} fill={col} opacity={0.14 * lit} />}
      <path d={ticks.join('')} stroke={col} strokeWidth={2} strokeLinecap="round" opacity={marked * (1 - 0.5 * grey)} />
      {turn > 0.005 && marked > 0.01 && <path d={pathD(arcPts, false)} fill="none" stroke={col} strokeWidth={4} strokeLinecap="round" opacity={marked} />}
      <circle cx={x} cy={y + 5} r={r} fill="#000" opacity={0.35} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-knob)`} opacity={1 - 0.4 * grey} />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#eef5fb" strokeOpacity={0.5} strokeWidth={1.5} />
      <circle cx={x} cy={y} r={r * 0.72} fill="none" stroke="#1b2531" strokeOpacity={0.35} strokeWidth={1.5} />
      <path d={`M${x + r * 0.2 * Math.cos(ang)},${y + r * 0.2 * Math.sin(ang)}L${x + r * 0.86 * Math.cos(ang)},${y + r * 0.86 * Math.sin(ang)}`}
        stroke={grey > 0.5 ? '#9aa5b1' : '#0e1620'} strokeWidth={6} strokeLinecap="round" />
      {label && <Txt x={x} y={y + r + 44} size={28} color={col} opacity={labelOpacity * marked}>{label}</Txt>}
    </g>
  );
}

// ───────────────────────── the triangle skin ─────────────────────────

/** The mesh a generator hands back, built once for the flange at rest (L = 40, holes at ±10). */
export interface MeshData {
  pts: V3[];
  tris: [number, number, number][];
  /** centroid x of each triangle */
  cx: number[];
  /** a fixed random 0..1 per triangle */
  rnd: number[];
  /** indices of the vertices on each hole's rim, in order */
  rims: number[][];
}
export const MESH_L = 40;
export const MESH: MeshData = (() => {
  const rand = mulberry32(17181);
  const L = MESH_L;
  const holes = ruleHoles(L);
  const ribs = ribsFor(L);
  const xy: Pt[] = [];
  const nearRib = (x: number) => ribs.some((c) => Math.abs(x - c) < RW / 2 + 1.1);
  const inHole = (x: number, y: number, pad: number) => holes.some((h) => Math.hypot(x - h, y) < R + pad);
  const cols: number[] = [];
  for (let i = 0; i <= 14; i++) cols.push(-L / 2 + (i * L) / 14);
  const rows: number[] = [];
  for (let j = 0; j <= 8; j++) rows.push(-W / 2 + (j * W) / 8);
  for (const x0 of cols) {
    for (const y0 of rows) {
      const edgeX = Math.abs(Math.abs(x0) - L / 2) < 1e-6;
      const edgeY = Math.abs(Math.abs(y0) - W / 2) < 1e-6;
      if (!edgeX && nearRib(x0)) continue;
      const x = edgeX ? x0 : x0 + (rand() - 0.5) * 1.1;
      const y = edgeY ? y0 : y0 + (rand() - 0.5) * 1.2;
      if (!edgeX && nearRib(x)) continue;
      if (inHole(x, y, 1.0)) continue;
      xy.push([x, y]);
    }
  }
  // rib edges: a top line and a foot line on each side
  for (const c of ribs) {
    for (const off of [-RW / 2 - 0.15, -RW / 2, RW / 2, RW / 2 + 0.15]) {
      for (const y0 of rows) xy.push([c + off, y0]);
    }
  }
  const rims: number[][] = [];
  for (const h of holes) {
    const rimIdx: number[] = [];
    const n = 18;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      rimIdx.push(xy.length);
      xy.push([h + R * Math.cos(t), R * Math.sin(t)]);
    }
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * Math.PI * 2;
      xy.push([h + (R + 1.5) * Math.cos(t), (R + 1.5) * Math.sin(t)]);
    }
    rims.push(rimIdx);
  }
  const del = Delaunay.from(xy);
  const tris: [number, number, number][] = [];
  const cx: number[] = [];
  const rnd: number[] = [];
  const t = del.triangles;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i];
    const b = t[i + 1];
    const c = t[i + 2];
    const mx = (xy[a][0] + xy[b][0] + xy[c][0]) / 3;
    const my = (xy[a][1] + xy[b][1] + xy[c][1]) / 3;
    if (inHole(mx, my, 0)) continue;
    tris.push([a, b, c]);
    cx.push(mx);
    rnd.push(rand());
  }
  const onRib = (x: number) => ribs.some((c) => Math.abs(x - c) <= RW / 2 + 1e-6);
  const pts: V3[] = xy.map(([x, y]) => [x, y, onRib(x) ? T + RH + 0.05 : T + 0.05]);
  return { pts, tris, cx, rnd, rims };
})();

export interface SkinProps {
  view: View;
  xs?: number;
  hinge?: { x0: number; a: number; gap?: number } | null;
  opacity?: number;
  color?: string;
  /** a ripple travelling left to right: position 0..1 and strength */
  wave?: number;
  waveAmt?: number;
  /** the hole rims of the mesh, lit */
  rim?: number;
  rimColor?: string;
  /** 0..1: the skin peels up and away from the left end */
  lift?: number;
  /** 0..1: the skin rips along tearX; the triangles at the rip shake loose and some fall away */
  tear?: number;
  /** where the skin tears (mm along the plate) */
  tearX?: number;
  /** 0..1: the loose triangles at the rip drift apart along the seam and fade; at 1 they are gone */
  drift?: number;
}

/** The triangle skin, posed with the flange. */
export function Skin(p: SkinProps) {
  const op = p.opacity ?? 1;
  if (op <= 0.001) return null;
  const { P } = camera(p.view);
  const poses = posesFor(p.xs ?? 1, p.hinge);
  const wave = p.wave ?? -1;
  const waveAmt = p.waveAmt ?? 0;
  const lift = p.lift ?? 0;
  const color = p.color ?? '#d8e8f6';
  const L = MESH_L;
  const BANDS = 12;
  const bandOf = (x: number) => clamp(Math.floor(((x + L / 2) / L) * BANDS), 0, BANDS - 1);
  const waveX = lerp(-L / 2 - 6, L / 2 + 6, wave);
  const bump = (x: number) => (waveAmt > 0 ? waveAmt * Math.exp(-(((x - waveX) / 3.2) ** 2)) : 0);
  const pose = (q: V3) => (q[0] > poses.x0 ? poses.right(q) : poses.base(q));
  const screen: Pt[] = MESH.pts.map((q) => {
    const b = bump(q[0]);
    return P(pose([q[0], q[1], q[2] + 1.6 * b]));
  });
  const bands: string[][] = Array.from({ length: BANDS }, () => []);
  const loose: { d: string; k: number }[] = [];
  const peel: { d: string; k: number }[] = [];
  const tear = p.tear ?? 0;
  const drift = p.drift ?? 0;
  MESH.tris.forEach(([a, b, c], i) => {
    const xa = MESH.pts[a][0];
    const xb = MESH.pts[b][0];
    const xc = MESH.pts[c][0];
    const tx = p.tearX ?? poses.x0;
    const straddle = tx < Infinity && Math.min(xa, xb, xc) < tx && Math.max(xa, xb, xc) > tx;
    const atRip = tear > 0 && tx < Infinity && (straddle || Math.abs(MESH.cx[i] - tx) < 2.4);
    // once they have drifted away, the loose triangles are gone for good
    if (atRip && drift >= 1) return;
    if (atRip && lift <= 0) {
      const dist = MESH.cx[i] - tx;
      {
        // a loose triangle at the rip: it goes with one side, juts ragged over the gap, and some of them fall
        const r = MESH.rnd[i];
        const side = straddle ? (r < 0.5 ? -1 : 1) : Math.sign(dist);
        const ps = side > 0 ? poses.right : poses.base;
        const fall = straddle && r > 0.3 ? smooth(clamp(tear * 1.5 - (r - 0.3) * 0.9)) : 0;
        const shake = tear * (straddle ? 1 : 0.45);
        // drifting: spread out along the seam (y), a little away from it, and up, while fading
        const dr = smooth(drift);
        const cyMid = (MESH.pts[a][1] + MESH.pts[b][1] + MESH.pts[c][1]) / 3;
        const along = dr * ((cyMid >= 0 ? 1 : -1) * (2 + r * 6));
        const q = [a, b, c].map((v) => {
          const w = MESH.pts[v];
          return P(ps([w[0] + side * shake * (0.3 + r * 0.9) * 0.6 + side * dr * 1.5, w[1] + fall * (r - 0.5) * 3 + along, w[2] + shake * r * 0.9 - fall * 7 + dr * 3]));
        });
        loose.push({ d: pathD(q), k: Math.max(fall, dr) });
        return;
      }
    }
    if (lift > 0) {
      // each triangle leaves in turn, from the left end, drifting up and turning to nothing
      const k = clamp((lift * 1.6 - ((MESH.cx[i] + L / 2) / L) * 0.8 - MESH.rnd[i] * 0.25) / 0.55);
      if (k >= 1) return;
      if (k > 0) {
        const up = smooth(k) * 9 + MESH.rnd[i] * 4 * k;
        const drift = k * (MESH.rnd[i] - 0.3) * 6;
        const q = [a, b, c].map((v) => {
          const w = MESH.pts[v];
          return P(pose([w[0] + drift, w[1] - k * 3, w[2] + up]));
        });
        peel.push({ d: pathD(q), k });
        return;
      }
    }
    const d = `M${screen[a][0].toFixed(1)},${screen[a][1].toFixed(1)}L${screen[b][0].toFixed(1)},${screen[b][1].toFixed(1)}L${screen[c][0].toFixed(1)},${screen[c][1].toFixed(1)}Z`;
    bands[bandOf(MESH.cx[i])].push(d);
  });
  return (
    <g opacity={op} strokeLinejoin="round">
      {bands.map((ds, i) => {
        if (!ds.length) return null;
        const bx = -L / 2 + ((i + 0.5) / BANDS) * L;
        const glow = bump(bx);
        return (
          <path key={i} d={ds.join('')} fill={color} fillOpacity={0.04 + 0.1 * glow} stroke={color}
            strokeOpacity={clamp(0.55 + 0.45 * glow)} strokeWidth={0.9 + 0.8 * glow} />
        );
      })}
      {loose.map((q, i) => (q.k < 0.99 ? (
        <path key={'l' + i} d={q.d} fill={color} fillOpacity={0.16 * (1 - q.k)} stroke="#ffffff" strokeOpacity={0.95 * (1 - q.k)} strokeWidth={1.5} />
      ) : null))}
      {peel.map((q, i) => (
        <path key={'p' + i} d={q.d} fill={color} fillOpacity={0.12 * (1 - q.k)} stroke={color} strokeOpacity={0.8 * (1 - q.k)} strokeWidth={0.9} />
      ))}
      {(p.rim ?? 0) > 0.01 && lift <= 0 &&
        MESH.rims.map((idx, i) => (
          <path key={'rim' + i} d={pathD(idx.map((v) => screen[v]))} fill="none" stroke={p.rimColor ?? INK} strokeWidth={3}
            strokeOpacity={p.rim} strokeLinejoin="round" />
        ))}
    </g>
  );
}

// ───────────────────────── the photo ─────────────────────────

/** A photograph of the flange, tilted on the table: what a model must estimate numbers from. The same card in chapters
 *  3 and 4. `ribQ` and `spaceQ` (0..1) draw a dashed bracket with a ? over the rib height and over the hole spacing:
 *  values that can only be read off the picture. `w` is the card's width in px; (x, y) its center. */
export function PhotoCard({ id, x, y, w = 300, rot = -6, op, ribQ = 0, spaceQ = 0, qSize = 26, qStroke = 2.2, ribText, spaceText, textK = 0, textSize }: {
  id: string; x: number; y: number; w?: number; rot?: number; op: number; ribQ?: number; spaceQ?: number;
  /** the size of the ? marks, and the width of the dashed brackets */
  qSize?: number; qStroke?: number;
  /** words that take the place of each ? as `textK` goes 0..1 */
  ribText?: string; spaceText?: string; textK?: number;
  /** the size of those words (default: the size of the ? marks) */
  textSize?: number;
}) {
  const ts = textSize ?? qSize;
  if (op <= 0.001) return null;
  const h = w * 0.74;
  const pad = w * 0.05;
  const k = w / 300;
  const v: View = { cx: 0, cy: 8 * k, s: 5.6 * k, yaw: 0, elev: 0.62 };
  const { P } = camera(v);
  const rx = ribsFor(40)[1] + RW / 2 + 0.9;
  const r0 = P([rx, W / 2, T - 0.3]);
  const r1 = P([rx, W / 2, T + RH + 0.3]);
  const sy = -W / 2 - 3.2;
  const s0 = P([-10, sy, T]);
  const s1 = P([10, sy, T]);
  const tick = 7 * k;
  /** arrowheads grow with the stroke, so a heavier arrow still reads as one */
  const hd = Math.max(5, qStroke * 2.3);
  return (
    <g opacity={op} transform={`translate(${x},${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 10} width={w} height={h} rx={4} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill="#f3f1ec" />
      <rect x={-w / 2 + pad} y={-h / 2 + pad} width={w - 2 * pad} height={h - 2 * pad * 1.6} fill="#1d2630" />
      <Flange id={id} view={v} L={40} holes={ruleHoles(40)} ribs={ribsFor(40)} shadow={false} />
      {ribQ > 0.001 && (
        <g opacity={ribQ} stroke={INK} strokeWidth={qStroke} fill="none" strokeLinecap="round">
          {/* a dashed arrow with a head at each end (a bar with ticks reads as a text cursor) */}
          <path d={`M${r0[0] + 4},${r0[1]}L${r1[0] + 4},${r1[1]}`} strokeDasharray="4 4" />
          <path d={`M${r0[0] + 4 - hd},${r0[1] - hd}L${r0[0] + 4},${r0[1]}L${r0[0] + 4 + hd},${r0[1] - hd}M${r1[0] + 4 - hd},${r1[1] + hd}L${r1[0] + 4},${r1[1]}L${r1[0] + 4 + hd},${r1[1] + hd}`} strokeLinejoin="round" />
          <Txt x={r0[0] + 22 * k} y={(r0[1] + r1[1]) / 2} size={qSize} anchor="start" weight={800} opacity={ribText ? 1 - textK : 1}>?</Txt>
          {ribText && <Txt x={r0[0] + 4} y={r0[1] + 22 * k} size={ts} weight={750} opacity={textK}>{ribText}</Txt>}
        </g>
      )}
      {spaceQ > 0.001 && (
        <g opacity={spaceQ} stroke={INK} strokeWidth={qStroke} fill="none" strokeLinecap="round">
          <path d={`M${s0[0]},${s0[1]}L${s1[0]},${s1[1]}`} strokeDasharray="5 5" />
          <path d={`M${s0[0]},${s0[1] - tick}L${s0[0]},${s0[1] + tick}M${s1[0]},${s1[1] - tick}L${s1[0]},${s1[1] + tick}`} />
          <Txt x={(s0[0] + s1[0]) / 2} y={s0[1] - 18 * k} size={qSize} weight={800} opacity={spaceText ? 1 - textK : 1}>?</Txt>
          {spaceText && <Txt x={(s0[0] + s1[0]) / 2} y={s0[1] - 18 * k} size={ts} weight={750} opacity={textK}>{spaceText}</Txt>}
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the paper ─────────────────────────

/** The paper, named once in a quiet line at the top left. */
export function PaperTag({ opacity }: { opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <Txt x={60} y={44} size={22} anchor="start" color={DIM} weight={550} opacity={opacity}>3D Coding, a survey · arXiv 2612.17181</Txt>
  );
}

// ───────────────────────── the 71 benchmarks ─────────────────────────

/** The wall of the 71 benchmark suites the survey tabulates, in the same layout in chapters 3 and 4. */
export const BENCH = { cols: 12, tile: 54, gap: 12, x: 90, y: 120, n: 71 };
export const benchTile = (i: number): Pt => [
  BENCH.x + (i % BENCH.cols) * (BENCH.tile + BENCH.gap),
  BENCH.y + Math.floor(i / BENCH.cols) * (BENCH.tile + BENCH.gap),
];
/** The column beside the wall, where its numbers stand. */
export const BENCH_TEXT_X = 1075;

export function BenchWall({ fill, lit, litK, opacity = 1, color = RULE }: {
  fill: number; lit: number[]; litK: number; opacity?: number; color?: string;
}) {
  if (opacity <= 0.001 || fill <= 0.001) return null;
  const T0 = BENCH.tile;
  return (
    <g opacity={opacity}>
      {Array.from({ length: BENCH.n }, (_, i) => {
        const u = stag(fill, i, BENCH.n, 0.25);
        if (u <= 0.001) return null;
        const [x, y] = benchTile(i);
        const k = lit.includes(i) ? litK : 0;
        const sz = T0 * (1 + 0.5 * k);
        const cx = x + T0 / 2;
        const cy = y + T0 / 2;
        return (
          <rect key={i} x={cx - sz / 2} y={cy - sz / 2} width={sz} height={sz} rx={8} opacity={u}
            fill={k > 0.01 ? color : FLANGE} fillOpacity={0.2 + 0.75 * k} stroke={FLANGE} strokeOpacity={0.35} />
        );
      })}
    </g>
  );
}

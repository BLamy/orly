// The Room Around the Model: the recurring cast. The small model's blue cube, the amber lattice
// (the harness) built around it, the builder's tall frame, the question card, the dot scoreboard.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ── palette (the plan's look.cast) ───────────────────────────────────────────
export const BLUE = '#8fc7ff'; // the small model, never changes
export const AMBER = '#e8a64c'; // built by the strong model: builder, harness
export const PAPER = '#f2efe6'; // a question card
export const INKD = '#2a2620'; // ink on a card
export const GOOD = '#34d399'; // right
export const BAD = '#fb7185'; // wrong
export const BIG = '#d9dde6'; // the bigger model, a larger pale cube
export const GEM = '#c4b5fd'; // the Gemini model (chapter 4)
export const DIM = '#3a4152'; // an unlit dot
export const INK = colors.TEXT;
export const MUTED = colors.MUTED;
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;
/** the four tests, by the colour of a card's edge: BigToM teal, Hi-ToM violet, MMToM-QA pink, MuMA-ToM grey-blue */
export const TESTS = ['#2dd4bf', '#a78bfa', '#f9a8d4', '#a9b8d0'] as const;
export const TEST_NAMES = ['BigToM', 'Hi-ToM', 'MMToM-QA', 'MuMA-ToM'] as const;
/** questions in each test (3,900 in all) */
export const TEST_COUNTS = [1200, 1200, 600, 900] as const;
/** the second target's name (chapters 2 and 4) */
export const GEMINI = 'Gemini-3.5-flash';

// ── small helpers ────────────────────────────────────────────────────────────
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** progress of item i of n driven by one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 3) =>
  clamp(p * (n + spread) - i, 0, spread) / spread;
export const mix = (a: string, b: string, t: number) => interpolateRgb(a, b)(clamp(t));
export const smooth = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
/** 0 → 1 → 0 between a and b */
export const bump = (t: number, a: number, b: number) =>
  t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI);
export const f2 = (n: number) => n.toFixed(2);
/** 3900 → "3,900" */
export const thousands = (n: number) => Math.round(n).toLocaleString('en-US');

// ── text ─────────────────────────────────────────────────────────────────────
export function T({
  x,
  y,
  size = 30,
  color = INK,
  o = 1,
  anchor = 'middle',
  weight = 600,
  font = FONT,
  spacing,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  font?: string;
  spacing?: number;
  children: ReactNode;
}) {
  if (o <= 0.01) return null;
  return (
    <text
      x={f2(x)}
      y={f2(y)}
      fontSize={size}
      fill={color}
      opacity={clamp(o)}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={font}
      letterSpacing={spacing}
    >
      {children}
    </text>
  );
}

// ── 3-D: a tiny orthographic projector ───────────────────────────────────────
export type V3 = [number, number, number];
export interface View {
  cx: number;
  cy: number;
  /** pixels per unit */
  s: number;
  /** turn about the vertical axis, radians */
  yaw: number;
  /** camera tilt down, radians */
  pitch: number;
}
export interface P2 {
  x: number;
  y: number;
  /** larger is nearer */
  d: number;
}
export function project(p: V3, v: View): P2 {
  const [x, y, z] = p;
  const c = Math.cos(v.yaw);
  const sn = Math.sin(v.yaw);
  const xr = x * c - z * sn;
  const zr = x * sn + z * c;
  const cp = Math.cos(v.pitch);
  const sp = Math.sin(v.pitch);
  return { x: v.cx + xr * v.s, y: v.cy - (y * cp - zr * sp) * v.s, d: zr * cp + y * sp };
}
const normalDepth = (n: V3, v: View) => project(n, { ...v, cx: 0, cy: 0, s: 1 }).d;
const poly = (pts: P2[]) => pts.map((p) => `${f2(p.x)},${f2(p.y)}`).join(' ');

// ── the small model: a pale-blue glowing cube ────────────────────────────────
const CUBE_V: V3[] = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];
const CUBE_F: { idx: [number, number, number, number]; n: V3 }[] = [
  { idx: [4, 5, 6, 7], n: [0, 0, 1] },
  { idx: [1, 0, 3, 2], n: [0, 0, -1] },
  { idx: [5, 1, 2, 6], n: [1, 0, 0] },
  { idx: [0, 4, 7, 3], n: [-1, 0, 0] },
  { idx: [7, 6, 2, 3], n: [0, 1, 0] },
  { idx: [0, 1, 5, 4], n: [0, -1, 0] },
];
const LIGHT: V3 = [-0.45, 0.8, 0.4];

export interface CubeProps {
  id: string;
  x: number;
  y: number;
  /** half the edge, px */
  size?: number;
  yaw?: number;
  pitch?: number;
  color?: string;
  o?: number;
  /** extra glow 0..1 (a pulse when it is called) */
  glow?: number;
}

export function Cube({ id, x, y, size = 40, yaw = 0.6, pitch = 0.42, color = BLUE, o = 1, glow = 0 }: CubeProps) {
  if (o <= 0.01) return null;
  const v: View = { cx: x, cy: y, s: size, yaw, pitch };
  const pts = CUBE_V.map((p) => project(p, v));
  const faces = CUBE_F.map((f) => ({ ...f, nd: normalDepth(f.n, v) }))
    .filter((f) => f.nd > 0.02)
    .sort((a, b) => a.nd - b.nd);
  const gid = `${id}-cubeglow`;
  return (
    <g opacity={clamp(o)}>
      <defs>
        <radialGradient id={gid}>
          <stop offset="0" stopColor={color} stopOpacity={0.55 + 0.35 * glow} />
          <stop offset="0.45" stopColor={color} stopOpacity={0.16 + 0.2 * glow} />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={f2(x)} cy={f2(y)} r={f2(size * (2.6 + 1.4 * glow))} fill={`url(#${gid})`} />
      {faces.map((f) => {
        const q = f.idx.map((i) => pts[i]);
        // the face is lit by a fixed lamp, so it shades as the cube turns
        const c = Math.cos(yaw);
        const sn = Math.sin(yaw);
        const nw: V3 = [f.n[0] * c - f.n[2] * sn, f.n[1], f.n[0] * sn + f.n[2] * c];
        const lit = clamp(0.5 + 0.5 * (nw[0] * LIGHT[0] + nw[1] * LIGHT[1] + nw[2] * LIGHT[2]));
        const fill = lit > 0.5 ? mix(color, '#ffffff', (lit - 0.5) * 0.9) : mix('#0b1a33', color, 0.45 + lit);
        // a 3×3 grid of small marks, like the face of a chip
        const marks: ReactNode[] = [];
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 3; b++) {
            const u = (a + 1) / 4;
            const w = (b + 1) / 4;
            const px = lerp(lerp(q[0].x, q[1].x, u), lerp(q[3].x, q[2].x, u), w);
            const py = lerp(lerp(q[0].y, q[1].y, u), lerp(q[3].y, q[2].y, u), w);
            marks.push(
              <circle key={`${a}${b}`} cx={f2(px)} cy={f2(py)} r={f2(size * 0.07)} fill="#ffffff" opacity={0.35 + 0.3 * glow} />,
            );
          }
        return (
          <g key={f.idx.join()}>
            <polygon points={poly(q)} fill={fill} stroke="#eef7ff" strokeWidth={1.4} strokeLinejoin="round" strokeOpacity={0.85} />
            {marks}
          </g>
        );
      })}
    </g>
  );
}

// ── the harness: a lattice of amber rails and small gates ────────────────────
interface Rail {
  a: V3;
  b: V3;
}
const E = (a: V3, b: V3): Rail => ({ a, b });
/** the box's twelve edges: bottom, posts, top */
const EDGE_RAILS: Rail[] = [
  E([-1, -1, -1], [1, -1, -1]),
  E([1, -1, -1], [1, -1, 1]),
  E([1, -1, 1], [-1, -1, 1]),
  E([-1, -1, 1], [-1, -1, -1]),
  E([-1, -1, -1], [-1, 1, -1]),
  E([1, -1, -1], [1, 1, -1]),
  E([1, -1, 1], [1, 1, 1]),
  E([-1, -1, 1], [-1, 1, 1]),
  E([-1, 1, -1], [1, 1, -1]),
  E([1, 1, -1], [1, 1, 1]),
  E([1, 1, 1], [-1, 1, 1]),
  E([-1, 1, 1], [-1, 1, -1]),
];
/** a vertical rail down the middle of each side face */
const MID_RAILS: Rail[] = [
  E([0, -1, 1], [0, 1, 1]),
  E([1, -1, 0], [1, 1, 0]),
  E([0, -1, -1], [0, 1, -1]),
  E([-1, -1, 0], [-1, 1, 0]),
];
const ringRails = (y: number): Rail[] => [
  E([-1, y, -1], [1, y, -1]),
  E([1, y, -1], [1, y, 1]),
  E([1, y, 1], [-1, y, 1]),
  E([-1, y, 1], [-1, y, -1]),
];
/** gate centres: the side faces and the top */
const GATES: { c: V3; u: V3; w: V3 }[] = [
  { c: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0] },
  { c: [1, 0, 0], u: [0, 0, 1], w: [0, 1, 0] },
  { c: [0, 0, -1], u: [1, 0, 0], w: [0, 1, 0] },
  { c: [-1, 0, 0], u: [0, 0, 1], w: [0, 1, 0] },
];

export interface LatticeProps {
  view: View;
  /** half extents of the box, in view units */
  sx?: number;
  sy?: number;
  sz?: number;
  /** 0..1 how much of the lattice is built: edges, then middle rails, then the ring */
  build?: number;
  /** 0..1 the horizontal rings at y = ±1/3 (the gate's three sections) */
  rings?: number;
  /** 0..1 the four gates on the side faces */
  gates?: number;
  /** 0..1 brightness */
  glow?: number;
  o?: number;
  /** 0..1 the empty outline, dashed, shown before anything is built */
  outline?: number;
  /** a rail bowed outward by this much (view units), index into the built order */
  bend?: { rail: number; amt: number };
  layer?: 'back' | 'front' | 'all';
  color?: string;
}

export function Lattice({
  view,
  sx = 1,
  sy = 1,
  sz = 1,
  build = 1,
  rings = 0,
  gates = 0,
  glow = 0,
  o = 1,
  outline = 0,
  bend,
  layer = 'all',
  color = AMBER,
}: LatticeProps) {
  if (o <= 0.01) return null;
  const sc = (p: V3): V3 => [p[0] * sx, p[1] * sy, p[2] * sz];
  const P = (p: V3) => project(sc(p), view);
  const order = [...EDGE_RAILS, ...MID_RAILS, ...ringRails(0)];
  const n = order.length;
  const inLayer = (d: number) => layer === 'all' || (layer === 'back' ? d < 0 : d >= 0);
  const items: { d: number; el: ReactNode }[] = [];

  const railPath = (r: Rail, p: number, k: string, bow = 0) => {
    const a = P(r.a);
    const b = P(r.b);
    const mid: V3 = [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2, (r.a[2] + r.b[2]) / 2];
    const m = P(mid);
    const d = m.d;
    if (!inLayer(d)) return;
    // bowed rails curve away from the box's centre
    const out = P([mid[0] * (1 + bow), mid[1] * (1 + bow * 0.4), mid[2] * (1 + bow)]);
    const cx = 2 * out.x - (a.x + b.x) / 2;
    const cy = 2 * out.y - (a.y + b.y) / 2;
    const depthO = 0.45 + 0.55 * clamp((d / Math.max(sx, sy, sz) + 1.2) / 2.2);
    const len = Math.hypot(b.x - a.x, b.y - a.y) + Math.abs(bow) * view.s * 2 + 1;
    const dash = p < 1 ? { strokeDasharray: `${f2(len * p)} ${f2(len)}` } : {};
    const path = `M${f2(a.x)},${f2(a.y)} Q${f2(cx)},${f2(cy)} ${f2(b.x)},${f2(b.y)}`;
    items.push({
      d,
      el: (
        <g key={k} opacity={depthO}>
          <path d={path} fill="none" stroke={color} strokeWidth={7} strokeOpacity={0.1 + 0.12 * glow} strokeLinecap="round" {...dash} />
          <path d={path} fill="none" stroke={mix(color, '#fff3dc', 0.25 * glow)} strokeWidth={2.2} strokeLinecap="round" {...dash} />
        </g>
      ),
    });
  };

  if (outline > 0.01) {
    EDGE_RAILS.forEach((r, i) => {
      const a = P(r.a);
      const b = P(r.b);
      const m = P([(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2, (r.a[2] + r.b[2]) / 2]);
      if (!inLayer(m.d)) return;
      items.push({
        d: m.d - 10,
        el: (
          <line
            key={`ol${i}`}
            x1={f2(a.x)}
            y1={f2(a.y)}
            x2={f2(b.x)}
            y2={f2(b.y)}
            stroke={color}
            strokeWidth={1.6}
            strokeDasharray="5 7"
            opacity={0.7 * clamp(outline * 12 - i)}
          />
        ),
      });
    });
  }

  order.forEach((r, i) => {
    const p = stag(build, i, n, 1.6);
    if (p <= 0.001) return;
    const bow = bend && bend.rail === i ? bend.amt : 0;
    railPath(r, p, `r${i}`, bow);
  });
  if (rings > 0.01) {
    [-1 / 3, 1 / 3].forEach((y, j) =>
      ringRails(y).forEach((r, i) => railPath(r, clamp(rings * 1.4 - j * 0.4), `g${j}-${i}`)),
    );
  }
  // corner nodes once the edges meeting there exist
  if (build > 0.05) {
    CUBE_V.forEach((c, i) => {
      const p = P(c);
      if (!inLayer(p.d)) return;
      const on = clamp(build * 3 - 0.2);
      items.push({
        d: p.d + 0.01,
        el: <circle key={`n${i}`} cx={f2(p.x)} cy={f2(p.y)} r={3.6} fill={mix(color, '#fff3dc', 0.4)} opacity={on * (0.55 + 0.45 * clamp((p.d + 1.2) / 2.2))} />,
      });
    });
  }
  if (gates > 0.01) {
    GATES.forEach((g, i) => {
      const gp = clamp(gates * 1.6 - i * 0.2);
      if (gp <= 0) return;
      const c = sc(g.c);
      const k = 0.16 * gp;
      const corner = (a: number, b: number): V3 => [
        c[0] + (g.u[0] * a * sx + g.w[0] * b * sy * 0.8) * k,
        c[1] + (g.u[1] * a * sx + g.w[1] * b * sy * 0.8) * k,
        c[2] + (g.u[2] * a * sz + g.w[2] * b * sy * 0.8) * k,
      ];
      const q = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)].map((p) => project(p, view));
      const d = project(c, view).d;
      if (!inLayer(d)) return;
      items.push({
        d: d + 0.02,
        el: (
          <polygon
            key={`gt${i}`}
            points={poly(q)}
            fill="#1a130a"
            stroke={mix(color, '#fff3dc', 0.35)}
            strokeWidth={2}
            opacity={0.5 + 0.5 * clamp((d / Math.max(sx, sz) + 1.2) / 2.2)}
          />
        ),
      });
    });
  }
  items.sort((a, b) => a.d - b.d);
  return <g opacity={clamp(o)}>{items.map((it) => it.el)}</g>;
}

// ── the builder: a tall slim amber frame ─────────────────────────────────────
export function Builder({
  id,
  x,
  y,
  h = 300,
  w = 66,
  o = 1,
  glow = 0,
  flicker = 1,
}: {
  id: string;
  /** centre x, top y */
  x: number;
  y: number;
  h?: number;
  w?: number;
  o?: number;
  glow?: number;
  /** 0..1 how solid the outline is (it flickers in) */
  flicker?: number;
}) {
  if (o <= 0.01) return null;
  const gid = `${id}-builder`;
  const hid = `${id}-builderhalo`;
  const rungs = 7;
  return (
    <g opacity={clamp(o)}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={AMBER} stopOpacity={0.42 + 0.3 * glow} />
          <stop offset="0.6" stopColor={AMBER} stopOpacity={0.1} />
          <stop offset="1" stopColor={AMBER} stopOpacity="0.02" />
        </linearGradient>
        <radialGradient id={hid}>
          <stop offset="0" stopColor={AMBER} stopOpacity={0.28 + 0.25 * glow} />
          <stop offset="1" stopColor={AMBER} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={f2(x)} cy={f2(y + h * 0.4)} rx={f2(w * 1.8)} ry={f2(h * 0.62)} fill={`url(#${hid})`} />
      <rect x={f2(x - w / 2)} y={f2(y)} width={w} height={h} rx={w / 2} fill={`url(#${gid})`} stroke={AMBER} strokeWidth={2.6} strokeOpacity={flicker} />
      <rect x={f2(x - w / 2 + 9)} y={f2(y + 9)} width={w - 18} height={h - 18} rx={(w - 18) / 2} fill="none" stroke={AMBER} strokeWidth={1} strokeOpacity={0.45 * flicker} />
      {Array.from({ length: rungs }, (_, i) => {
        const yy = y + h * (0.3 + (i * 0.6) / rungs);
        return <line key={i} x1={f2(x - w / 2 + 14)} x2={f2(x + w / 2 - 14)} y1={f2(yy)} y2={f2(yy)} stroke={AMBER} strokeWidth={1.2} strokeOpacity={0.35 * flicker} />;
      })}
      {/* the lamp at its head */}
      <circle cx={f2(x)} cy={f2(y + w * 0.55)} r={9} fill="#fff1d6" opacity={0.85 * flicker} />
      <circle cx={f2(x)} cy={f2(y + w * 0.55)} r={18} fill={AMBER} opacity={(0.25 + 0.3 * glow) * flicker} />
    </g>
  );
}

// ── the question card ────────────────────────────────────────────────────────
export function Card({
  x,
  y,
  w,
  h,
  rot = 0,
  o = 1,
  s = 1,
  right = 0,
  wrong = 0,
  edge,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  rot?: number;
  o?: number;
  s?: number;
  /** 0..1 lit green */
  right?: number;
  /** 0..1 lit red */
  wrong?: number;
  /** colour of the card's top edge: which test it comes from */
  edge?: string;
  children?: ReactNode;
}) {
  if (o <= 0.01 || s <= 0.01) return null;
  const tint = right > wrong ? GOOD : BAD;
  const ta = Math.max(right, wrong);
  const fill = ta > 0.01 ? mix(PAPER, tint, 0.38 * ta) : PAPER;
  return (
    <g transform={`translate(${f2(x)},${f2(y)}) rotate(${f2(rot)}) scale(${f2(s)})`} opacity={clamp(o)}>
      <rect x={-w / 2 - 6} y={-h / 2 + 8} width={w + 12} height={h + 6} rx={18} fill="#000" opacity={0.28} />
      {ta > 0.01 && <rect x={-w / 2 - 7} y={-h / 2 - 7} width={w + 14} height={h + 14} rx={20} fill="none" stroke={tint} strokeWidth={6} opacity={0.5 * ta} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill={fill} />
      <rect x={-w / 2 + 1} y={-h / 2 + 1} width={w - 2} height={h * 0.45} rx={13} fill="#ffffff" opacity={0.25} />
      {edge && <rect x={-w / 2} y={-h / 2} width={w} height={9} rx={4} fill={edge} />}
      {ta > 0.01 && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill="none" stroke={tint} strokeWidth={3.5} opacity={ta} />}
      {children}
    </g>
  );
}

/** Sam's keys, as the small card that travels through the harness. Local coords, centred. */
export function KeysFace({ answer = 0, color = INKD }: { answer?: number; color?: string }) {
  return (
    <g>
      <text x={0} y={-8} fontSize={23} fontWeight={700} fill={color} textAnchor="middle" fontFamily={FONT} opacity={1 - answer}>
        Where will
      </text>
      <text x={0} y={22} fontSize={23} fontWeight={700} fill={color} textAnchor="middle" fontFamily={FONT} opacity={1 - answer}>
        Sam look?
      </text>
      <text x={0} y={10} fontSize={34} fontWeight={800} fill={color} textAnchor="middle" fontFamily={FONT} opacity={answer}>
        drawer
      </text>
    </g>
  );
}

// ── a padlock ────────────────────────────────────────────────────────────────
export function Lock({ x, y, s = 1, closed = 1, o = 1, color = BLUE }: { x: number; y: number; s?: number; closed?: number; o?: number; color?: string }) {
  if (o <= 0.01) return null;
  const lift = (1 - clamp(closed)) * 12;
  return (
    <g transform={`translate(${f2(x)},${f2(y)}) scale(${f2(s)})`} opacity={clamp(o)}>
      <path d={`M-11,${f2(-2 - lift)} v-10 a11,11 0 0 1 22,0 v${f2(10 + lift * 0.0)}`} fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" />
      <rect x={-17} y={-4} width={34} height={27} rx={5} fill="#0e1a2b" stroke={color} strokeWidth={3} />
      <circle cx={0} cy={7} r={3.6} fill={color} />
      <rect x={-1.6} y={8} width={3.2} height={8} rx={1.4} fill={color} />
    </g>
  );
}

// ── a grid of dots: one per answer ───────────────────────────────────────────
export function Dots({
  x,
  y,
  cols,
  rows,
  gap,
  r,
  color,
  o = 1,
  bottomUp = false,
}: {
  /** top-left of the first dot's cell */
  x: number;
  y: number;
  cols: number;
  rows: number;
  gap: number;
  r: number;
  /** colour of dot i, or null for unlit */
  color: (i: number) => { fill: string; o: number; r?: number };
  o?: number;
  bottomUp?: boolean;
}) {
  if (o <= 0.01) return null;
  const out: ReactNode[] = [];
  for (let i = 0; i < cols * rows; i++) {
    const c = i % cols;
    const rr = Math.floor(i / cols);
    const row = bottomUp ? rows - 1 - rr : rr;
    const st = color(i);
    if (st.o <= 0.01) continue;
    out.push(<circle key={i} cx={f2(x + c * gap + gap / 2)} cy={f2(y + row * gap + gap / 2)} r={f2(st.r ?? r)} fill={st.fill} opacity={clamp(st.o)} />);
  }
  return <g opacity={clamp(o)}>{out}</g>;
}

/** a soft round glow, cheap */
export function Glow({ id, x, y, r, color, o = 1 }: { id: string; x: number; y: number; r: number; color: string; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={clamp(o)}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={color} stopOpacity="0.5" />
          <stop offset="0.5" stopColor={color} stopOpacity="0.14" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={f2(x)} cy={f2(y)} r={f2(r)} fill={`url(#${id})`} />
    </g>
  );
}

/** A whole lattice as one path: cheap enough to draw dozens of times. */
export function MiniLattice({ view, color = AMBER, o = 1, width = 1.6 }: { view: View; color?: string; o?: number; width?: number }) {
  if (o <= 0.01) return null;
  const d = [...EDGE_RAILS, ...MID_RAILS]
    .map((r) => {
      const a = project(r.a, view);
      const b = project(r.b, view);
      return `M${f2(a.x)},${f2(a.y)}L${f2(b.x)},${f2(b.y)}`;
    })
    .join('');
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" opacity={clamp(o)} />;
}

/** a small blank card: a practice question, a hidden one */
export function MiniCard({ x, y, w = 64, h = 44, o = 1, fill = PAPER, rot = 0, children }: { x: number; y: number; w?: number; h?: number; o?: number; fill?: string; rot?: number; children?: ReactNode }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${f2(x)},${f2(y)}) rotate(${f2(rot)})`} opacity={clamp(o)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={7} fill={fill} />
      {children ?? (
        <g opacity={0.55}>
          <rect x={-w * 0.32} y={-h * 0.16} width={w * 0.64} height={4} rx={2} fill="#9a9384" />
          <rect x={-w * 0.32} y={h * 0.08} width={w * 0.4} height={4} rx={2} fill="#9a9384" />
        </g>
      )}
    </g>
  );
}

// The Pallet Bar: the recurring cast. Pallet faces with real boards, gaps and
// stringers; a small orthographic box renderer so the same pallets can be seen
// face-on, from above, or turned; the amber ruler; the stool; labels and icons.
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

// ---------------------------------------------------------------------------
// Palette (the plan's look.cast)
// ---------------------------------------------------------------------------
export const WOOD_FRONT = '#8a6339'; // front pallet, weathered warm grey-brown
export const WOOD_SIDE = '#a3763f'; // side pallets
export const WOOD_TOP = '#d9b982'; // the bar top, the new piece
export const WOOD_RAW = '#f0cf98'; // bright raw cut ends
export const WOOD_DARK = '#2a1c10'; // gaps, shadows inside a pallet
export const STRINGER = '#5a3e22'; // the thick runners, seen in the gaps
export const AMBER = '#d4913f'; // ruler line
export const AMBER_TEXT = '#f4bd6a'; // ruler numbers
export const KEEP = '#5cc985'; // passes
export const REJECT = '#f26b5e'; // rejected / trouble
export const STOOL = '#9aa0aa';
export const WATER = '#6cb8f0';
export const HALO = '#120c07';
export const TEXT = colors.TEXT;
export const MUTED = '#b6a894';
export const FONT = colors.font.ui;

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** progress of item i of n out of one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1.5): number =>
  clamp01((p * (n - 1 + spread) - i) / spread);
export const smooth = (u: number): number => {
  const t = clamp01(u);
  return t * t * (3 - 2 * t);
};
/** 0 → 1 over [a, b] of a value */
export const span = (x: number, a: number, b: number): number => clamp01((x - a) / (b - a));

// ---------------------------------------------------------------------------
// Board layouts
// ---------------------------------------------------------------------------
export interface BoardLayout {
  /** top of each board from the top edge, inches */
  y: number[];
  /** width (height on the face) of each board, inches */
  bw: number;
}
export function boards(height: number, n: number, bw: number): BoardLayout {
  const gap = n > 1 ? (height - n * bw) / (n - 1) : 0;
  return { y: Array.from({ length: n }, (_, i) => i * (bw + gap)), bw };
}
/** stringer centres along the length (three: both ends and the middle) */
export function stringers(length: number, sw = 3.5): number[] {
  return [sw / 2, length / 2, length - sw / 2];
}

// ---------------------------------------------------------------------------
// Grain: computed once per pallet, in board-local units
// ---------------------------------------------------------------------------
interface Grain {
  lines: { d: string; o: number }[][]; // per board
  knots: { x: number; y: number; r: number }[][];
  weather: number[]; // grey amount per board
  tone: number[]; // brightness jitter per board
  dents: { x: number; y: number; r: number }[];
  holes: { x: number; y: number }[];
  streaks: { x: number; y: number; w: number }[];
}
const grainCache = new Map<string, Grain>();
function grainFor(seed: number, length: number, layout: BoardLayout): Grain {
  const key = `${seed}|${length}|${layout.bw}|${layout.y.length}`;
  const hit = grainCache.get(key);
  if (hit) return hit;
  const rand = mulberry32(seed);
  const lines: Grain['lines'] = [];
  const knots: Grain['knots'] = [];
  const weather: number[] = [];
  const tone: number[] = [];
  layout.y.forEach((by) => {
    const per: { d: string; o: number }[] = [];
    const count = Math.max(3, Math.round(layout.bw * 0.9));
    for (let g = 0; g < count; g++) {
      const base = by + ((g + 0.5) / count) * layout.bw + (rand() - 0.5) * 0.4;
      const amp = 0.12 + rand() * 0.3;
      const freq = 0.05 + rand() * 0.08;
      const ph = rand() * 6.28;
      const steps = 10;
      let d = '';
      for (let s = 0; s <= steps; s++) {
        const x = (s / steps) * length;
        const y = Math.min(by + layout.bw - 0.15, Math.max(by + 0.15, base + Math.sin(x * freq + ph) * amp));
        d += `${s ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`;
      }
      per.push({ d, o: 0.18 + rand() * 0.25 });
    }
    lines.push(per);
    const ks: { x: number; y: number; r: number }[] = [];
    if (rand() < 0.7) ks.push({ x: 4 + rand() * (length - 8), y: by + layout.bw * (0.3 + rand() * 0.4), r: 0.35 + rand() * 0.5 });
    knots.push(ks);
    weather.push(0.15 + rand() * 0.35);
    tone.push(0.88 + rand() * 0.22);
  });
  const dents: Grain['dents'] = [];
  const holes: Grain['holes'] = [];
  const streaks: Grain['streaks'] = [];
  for (let i = 0; i < 5; i++) {
    const b = Math.floor(rand() * layout.y.length);
    dents.push({ x: 5 + rand() * (length - 10), y: layout.y[b] + layout.bw * (0.25 + rand() * 0.5), r: 0.5 + rand() * 0.6 });
  }
  for (let i = 0; i < 4; i++) {
    const b = Math.floor(rand() * layout.y.length);
    holes.push({ x: 8 + rand() * (length - 16), y: layout.y[b] + layout.bw * (0.3 + rand() * 0.4) });
  }
  for (let i = 0; i < 3; i++) {
    const b = Math.floor(rand() * layout.y.length);
    streaks.push({ x: 3 + rand() * (length - 20), y: layout.y[b] + layout.bw * (0.2 + rand() * 0.6), w: 8 + rand() * 10 });
  }
  const g: Grain = { lines, knots, weather, tone, dents, holes, streaks };
  grainCache.set(key, g);
  return g;
}

/** where a pallet's dents, nail holes and grey streaks are, in face inches */
export function palletMarks(seed: number, length: number, layout: BoardLayout) {
  const g = grainFor(seed, length, layout);
  return { dents: g.dents, holes: g.holes, streaks: g.streaks };
}

// ---------------------------------------------------------------------------
// Shared gradients; render once per chapter inside <defs>
// ---------------------------------------------------------------------------
export function WoodDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-bd`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity={0.28} />
        <stop offset="0.12" stopColor="#fff" stopOpacity={0.06} />
        <stop offset="0.8" stopColor="#000" stopOpacity={0.05} />
        <stop offset="1" stopColor="#000" stopOpacity={0.4} />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffe2a8" stopOpacity={0} />
        <stop offset="0.5" stopColor="#ffe2a8" stopOpacity={0.22} />
        <stop offset="1" stopColor="#ffe2a8" stopOpacity={0} />
      </linearGradient>
      <radialGradient id={`${id}-pool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffb85c" stopOpacity={0.2} />
        <stop offset="0.6" stopColor="#ffb85c" stopOpacity={0.06} />
        <stop offset="1" stopColor="#ffb85c" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-shadow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000" stopOpacity={0.55} />
        <stop offset="1" stopColor="#000" stopOpacity={0} />
      </radialGradient>
      <pattern id={`${id}-hatch`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="10" height="10" fill={AMBER} opacity={0.1} />
        <line x1="0" y1="0" x2="0" y2="10" stroke={AMBER} strokeWidth={3} opacity={0.6} />
      </pattern>
    </defs>
  );
}

/** a warm pool of light on the floor of the stage: the golden-hour lamp */
export function LightPool({ id, x, y, rx, ry, o = 1 }: { id: string; x: number; y: number; rx: number; ry: number; o?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id}-pool)`} opacity={o} />;
}

// ---------------------------------------------------------------------------
// The pallet face, drawn in inches, y down, from (0,0) to (length, height)
// ---------------------------------------------------------------------------
export interface Crack {
  board: number;
  /** across the length, 0..1 */
  at: number;
  /** how open, 0..1 */
  open: number;
}
export interface PalletFaceProps {
  id: string;
  length: number;
  height: number;
  layout: BoardLayout;
  tone?: string;
  seed?: number;
  cracks?: Crack[];
  /** grain contrast boost, 0..1 */
  bright?: number;
  /** how grey and weathered, 0..1 */
  grey?: number;
  /** bend of one board, inches (positive sags down) */
  bow?: { board: number; amt: number };
  /** board index → highlight colour */
  hi?: Record<number, string>;
  /** splinters still on the face, 0..1 */
  splinters?: number;
  /** show dents, holes and streaks */
  marks?: boolean;
  /** cast stringers behind the boards */
  sw?: number;
}
export function PalletFace(p: PalletFaceProps) {
  const { id, length, height, layout, tone = WOOD_FRONT, seed = 7, cracks = [], bright = 0, grey = 0.5 } = p;
  const sw = p.sw ?? 3.5;
  const g = grainFor(seed, length, layout);
  const ss = stringers(length, sw);
  const bw = layout.bw;
  return (
    <g>
      {/* the dark inside, with stringers behind the boards */}
      <rect x={0} y={0} width={length} height={height} fill={WOOD_DARK} />
      {ss.map((c, i) => (
        <g key={i}>
          <rect x={c - sw / 2} y={0} width={sw} height={height} fill={STRINGER} />
          <rect x={c - sw / 2} y={0} width={sw * 0.18} height={height} fill="#000" opacity={0.25} />
        </g>
      ))}
      {layout.y.map((by, b) => {
        const bow = p.bow && p.bow.board === b ? p.bow.amt : 0;
        const shape =
          bow === 0
            ? `M0,${by}H${length}V${by + bw}H0Z`
            : `M0,${by}Q${length / 2},${by + bow * 2} ${length},${by}V${by + bw}Q${length / 2},${by + bw + bow * 2} 0,${by + bw}Z`;
        const hi = p.hi?.[b];
        return (
          <g key={b}>
            <path d={shape} fill={tone} />
            <path d={shape} fill="#9aa1a6" opacity={g.weather[b] * grey} />
            <path d={shape} fill={g.tone[b] > 1 ? '#fff' : '#000'} opacity={Math.abs(g.tone[b] - 1) * 0.9} />
            {g.lines[b].map((l, j) => (
              <path
                key={j}
                d={l.d}
                transform={bow ? `translate(0 ${bow * 0.9})` : undefined}
                fill="none"
                stroke={bright > 0.01 ? '#ffd9a0' : '#2b1a0c'}
                strokeOpacity={bright > 0.01 ? l.o * (0.4 + bright * 1.2) : l.o * 1.3}
                strokeWidth={0.13}
              />
            ))}
            {g.knots[b].map((k, j) => (
              <ellipse key={j} cx={k.x} cy={k.y + bow * 0.9} rx={k.r * 1.8} ry={k.r} fill="#3a2513" opacity={0.65} />
            ))}
            <path d={shape} fill={`url(#${id}-bd)`} />
            {hi && <path d={shape} fill={hi} opacity={0.35} />}
            {/* nails where the board crosses a stringer */}
            {ss.map((c, j) => (
              <g key={j}>
                <circle cx={c - 0.7} cy={by + bw * 0.3 + bow} r={0.22} fill="#20170f" />
                <circle cx={c + 0.7} cy={by + bw * 0.7 + bow} r={0.22} fill="#20170f" />
              </g>
            ))}
          </g>
        );
      })}
      {cracks.map((c, i) => {
        const by = layout.y[c.board];
        if (by === undefined) return null;
        const x0 = c.at * length;
        const w = 0.15 + c.open * 1.1;
        const pts: string[] = [];
        const back: string[] = [];
        const n = 7;
        for (let s = 0; s <= n; s++) {
          const yy = by + (s / n) * bw;
          const jx = x0 + (s % 2 ? 1 : -1) * 0.9 + Math.sin(s * 2.3 + i) * 1.4;
          pts.push(`${(jx - w / 2).toFixed(2)},${yy.toFixed(2)}`);
          back.unshift(`${(jx + w / 2).toFixed(2)},${yy.toFixed(2)}`);
        }
        return <polygon key={i} points={[...pts, ...back].join(' ')} fill="#0b0604" />;
      })}
      {p.marks && (
        <g>
          {g.dents.map((d, i) => (
            <ellipse key={`d${i}`} cx={d.x} cy={d.y} rx={d.r * 1.6} ry={d.r} fill="#1d130a" opacity={0.55} />
          ))}
          {g.holes.map((h, i) => (
            <circle key={`h${i}`} cx={h.x} cy={h.y} r={0.3} fill="#000" opacity={0.9} />
          ))}
          {g.streaks.map((s, i) => (
            <rect key={`s${i}`} x={s.x} y={s.y - 0.25} width={s.w} height={0.5} fill="#c9ccc9" opacity={0.3} rx={0.25} />
          ))}
        </g>
      )}
      {(p.splinters ?? 0) > 0.01 &&
        g.dents.slice(0, 4).map((d, i) => (
          <path
            key={`sp${i}`}
            d={`M${d.x + 3},${d.y - 1} l2.2,-0.6 l-1.8,0.9 z`}
            fill={WOOD_RAW}
            opacity={p.splinters}
          />
        ))}
    </g>
  );
}

/** a pallet seen on its edge: two thin deck skins with the stringers between them */
export function PalletEdge({
  length,
  depth = 6,
  tone = WOOD_FRONT,
  sw = 3.5,
  stringerAt,
  rawEnd,
}: {
  length: number;
  depth?: number;
  tone?: string;
  sw?: number;
  stringerAt?: number[];
  /** 'start' | 'end': that end is a fresh cut */
  rawEnd?: 'start' | 'end';
}) {
  const skin = 0.75;
  const ss = stringerAt ?? stringers(length, sw);
  return (
    <g>
      <rect x={0} y={0} width={length} height={depth} fill={WOOD_DARK} />
      {ss.map((c, i) => (
        <rect key={i} x={c - sw / 2} y={skin} width={sw} height={depth - 2 * skin} fill={STRINGER} />
      ))}
      <rect x={0} y={0} width={length} height={skin} fill={tone} />
      <rect x={0} y={depth - skin} width={length} height={skin} fill={tone} />
      <rect x={0} y={0} width={length} height={skin * 0.35} fill="#fff" opacity={0.2} />
      <rect x={0} y={depth - skin} width={length} height={skin * 0.35} fill="#fff" opacity={0.2} />
      {rawEnd && (
        <rect x={rawEnd === 'start' ? 0 : length - 0.8} y={0} width={0.8} height={depth} fill={WOOD_RAW} />
      )}
    </g>
  );
}

/** the end of a pallet (depth wide, height tall): a stringer's side, or a fresh cut
 *  showing the raw ends of the boards on both decks */
export function PalletEnd({
  depth = 6,
  height,
  layout,
  tone = WOOD_FRONT,
  raw = false,
}: {
  depth?: number;
  height: number;
  layout: BoardLayout;
  tone?: string;
  raw?: boolean;
}) {
  const skin = 0.9;
  return (
    <g>
      <rect width={depth} height={height} fill={raw ? WOOD_DARK : STRINGER} />
      {!raw && <rect width={depth} height={height} fill="#fff" opacity={0.06} />}
      {layout.y.map((by, i) => (
        <g key={i}>
          <rect x={0} y={by} width={skin} height={layout.bw} fill={raw ? WOOD_RAW : tone} />
          <rect x={depth - skin} y={by} width={skin} height={layout.bw} fill={raw ? WOOD_RAW : tone} />
        </g>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Orthographic boxes
// ---------------------------------------------------------------------------
export type V3 = [number, number, number];
export interface View {
  /** turn about the vertical axis, degrees */
  yaw: number;
  /** look-down angle, degrees: 0 level, 90 straight down */
  tilt: number;
  k: number;
  cx: number;
  cy: number;
}
const D2R = Math.PI / 180;
export function rot(v: View, p: V3): V3 {
  const cy = Math.cos(v.yaw * D2R);
  const sy = Math.sin(v.yaw * D2R);
  const ct = Math.cos(v.tilt * D2R);
  const st = Math.sin(v.tilt * D2R);
  const x1 = p[0] * cy + p[2] * sy;
  const z1 = -p[0] * sy + p[2] * cy;
  const Y = p[1] * ct - z1 * st;
  const D = p[1] * st + z1 * ct;
  return [x1, Y, D];
}
/** world inches → [screen x, screen y, depth toward viewer] */
export function proj(v: View, p: V3): V3 {
  const r = rot(v, p);
  return [v.cx + v.k * r[0], v.cy - v.k * r[1], r[2]];
}
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];

export interface Face {
  key: string;
  o: V3;
  u: V3;
  v: V3;
  w: number;
  h: number;
  n: V3;
  draw: (w: number, h: number) => ReactNode;
  opacity?: number;
  /** inches toward the viewer when faces are sorted: a board lying on an open pallet covers its hollow */
  near?: number;
}
export type FaceName = 'front' | 'back' | 'top' | 'bottom' | 'left' | 'right';
export interface BoxSpec {
  key: string;
  /** local origin: left, bottom, back corner */
  o: V3;
  size: V3;
  /** local axes in world (default: identity) */
  ax?: V3;
  ay?: V3;
  az?: V3;
  draw: Partial<Record<FaceName, (w: number, h: number) => ReactNode>>;
  fill?: string;
  opacity?: number;
  /** sorts the top face this many inches nearer */
  topNear?: number;
}
export function boxFaces(b: BoxSpec): Face[] {
  const ax = b.ax ?? [1, 0, 0];
  const ay = b.ay ?? [0, 1, 0];
  const az = b.az ?? [0, 0, 1];
  const [lx, ly, lz] = b.size;
  const at = (x: number, y: number, z: number): V3 => add(b.o, add(mul(ax, x), add(mul(ay, y), mul(az, z))));
  const fill = b.fill ?? WOOD_FRONT;
  const plain = (w: number, h: number) => <rect width={w} height={h} fill={fill} />;
  const neg = (a: V3): V3 => mul(a, -1);
  const list: [FaceName, V3, V3, V3, number, number, V3][] = [
    ['front', at(0, ly, lz), ax, neg(ay), lx, ly, az],
    ['back', at(lx, ly, 0), neg(ax), neg(ay), lx, ly, neg(az)],
    ['top', at(0, ly, 0), ax, az, lx, lz, ay],
    ['bottom', at(0, 0, lz), ax, neg(az), lx, lz, neg(ay)],
    ['left', at(0, ly, 0), az, neg(ay), lz, ly, neg(ax)],
    ['right', at(lx, ly, lz), neg(az), neg(ay), lz, ly, ax],
  ];
  return list.map(([name, o, u, v, w, h, n]) => ({
    key: `${b.key}-${name}`,
    o,
    u,
    v,
    w,
    h,
    n,
    draw: b.draw[name] ?? plain,
    opacity: b.opacity,
    near: name === 'top' ? b.topNear : undefined,
  }));
}
const LIGHT: V3 = (() => {
  const l: V3 = [-0.35, 0.85, 0.45];
  const m = Math.hypot(...l);
  return [l[0] / m, l[1] / m, l[2] / m];
})();
/** draw faces back to front, each one an affine-mapped 2D drawing */
export function Solids({ view, faces }: { view: View; faces: Face[] }) {
  const vis = faces
    .map((f) => {
      const nd = rot(view, f.n)[2];
      const c = add(f.o, add(mul(f.u, f.w / 2), mul(f.v, f.h / 2)));
      return { f, nd, depth: rot(view, c)[2] + (f.near ?? 0) };
    })
    .filter((x) => x.nd > 0.02 && (x.f.opacity ?? 1) > 0.002)
    .sort((a, b) => a.depth - b.depth);
  return (
    <g>
      {vis.map(({ f, nd }) => {
        const o = proj(view, f.o);
        const pu = rot(view, f.u);
        const pv = rot(view, f.v);
        const m = `matrix(${view.k * pu[0]} ${-view.k * pu[1]} ${view.k * pv[0]} ${-view.k * pv[1]} ${o[0]} ${o[1]})`;
        const lambert = Math.max(0, f.n[0] * LIGHT[0] + f.n[1] * LIGHT[1] + f.n[2] * LIGHT[2]);
        const shade = 0.42 * (1 - lambert);
        // very oblique faces get a touch darker so edges read
        const edge = 0.18 * (1 - Math.min(1, nd * 2.5));
        return (
          <g key={f.key} transform={m} opacity={f.opacity ?? 1}>
            {f.draw(f.w, f.h)}
            <rect width={f.w} height={f.h} fill="#000" opacity={shade + edge} />
          </g>
        );
      })}
    </g>
  );
}

/** a dashed outline of a box: where a piece will go */
export function WireBox({
  view,
  o,
  size,
  p = 1,
  color = AMBER,
  op = 1,
  fill,
  dash = '10 8',
  width = 3,
}: {
  view: View;
  o: V3;
  size: V3;
  /** drawn amount 0..1 */
  p?: number;
  color?: string;
  op?: number;
  fill?: string;
  dash?: string;
  width?: number;
}) {
  if (op <= 0.002 || p <= 0.002) return null;
  const [lx, ly, lz] = size;
  const c = (x: number, y: number, z: number) => proj(view, [o[0] + x, o[1] + y, o[2] + z]);
  const pts = [c(0, 0, 0), c(lx, 0, 0), c(lx, ly, 0), c(0, ly, 0), c(0, 0, lz), c(lx, 0, lz), c(lx, ly, lz), c(0, ly, lz)];
  const E: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  // the face nearest the viewer, filled softly
  const front = [4, 5, 6, 7].map((i) => `${pts[i][0]},${pts[i][1]}`).join(' ');
  const top = [3, 2, 6, 7].map((i) => `${pts[i][0]},${pts[i][1]}`).join(' ');
  return (
    <g opacity={op}>
      {fill && <polygon points={front} fill={fill} opacity={0.12 * p} />}
      {fill && <polygon points={top} fill={fill} opacity={0.16 * p} />}
      {E.map(([a, b], i) => {
        const A = pts[a];
        const B = pts[b];
        return (
          <line
            key={i}
            x1={A[0]}
            y1={A[1]}
            x2={A[0] + (B[0] - A[0]) * p}
            y2={A[1] + (B[1] - A[1]) * p}
            stroke={color}
            strokeWidth={width}
            strokeDasharray={dash}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Ruler, labels, marks
// ---------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 30,
  color = TEXT,
  anchor = 'middle',
  weight = 600,
  o = 1,
  family = FONT,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  o?: number;
  family?: string;
}) {
  if (o <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={family}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={o}
      stroke={HALO}
      strokeWidth={Math.max(3, size * 0.14)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

export function Ruler({
  x1,
  y1,
  x2,
  y2,
  p = 1,
  label,
  off = -26,
  size = 32,
  color = AMBER,
  textColor = AMBER_TEXT,
  o = 1,
  tick = 10,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** drawn amount 0..1 */
  p?: number;
  label?: string;
  /** label offset, perpendicular, px (negative = left of direction) */
  off?: number;
  size?: number;
  color?: string;
  textColor?: string;
  o?: number;
  tick?: number;
}) {
  if (o <= 0.002 || p <= 0.002) return null;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const ex = x1 + dx * p;
  const ey = y1 + dy * p;
  const mx = (x1 + x2) / 2 + nx * off;
  const my = (y1 + y2) / 2 + ny * off;
  return (
    <g opacity={o}>
      <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={HALO} strokeWidth={6} strokeLinecap="round" opacity={0.6} />
      <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <line x1={x1 - nx * tick} y1={y1 - ny * tick} x2={x1 + nx * tick} y2={y1 + ny * tick} stroke={color} strokeWidth={3} strokeLinecap="round" />
      {p > 0.98 && (
        <line x1={x2 - nx * tick} y1={y2 - ny * tick} x2={x2 + nx * tick} y2={y2 + ny * tick} stroke={color} strokeWidth={3} strokeLinecap="round" />
      )}
      {label && (
        <Txt x={mx} y={my} size={size} color={textColor} o={smooth((p - 0.55) / 0.35)} weight={700}>
          {label}
        </Txt>
      )}
    </g>
  );
}

export function Tick({ x, y, s = 1, p = 1, color = KEEP }: { x: number; y: number; s?: number; p?: number; color?: string }) {
  if (p <= 0.002) return null;
  const L = 34;
  return (
    <path
      d={`M${x - 11 * s},${y} l${8 * s},${9 * s} l${16 * s},${-20 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={6 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={L * s}
      strokeDashoffset={L * s * (1 - p)}
    />
  );
}

export function Cross({ x, y, r = 14, p = 1, color = REJECT, w = 6 }: { x: number; y: number; r?: number; p?: number; color?: string; w?: number }) {
  if (p <= 0.002) return null;
  const a = clamp01(p * 2);
  const b = clamp01(p * 2 - 1);
  return (
    <g stroke={color} strokeWidth={w} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** a hand saw, side view, blade pointing left; about 220 px long at s = 1 */
export function Saw({ x, y, s = 1, o = 1, rot = 0 }: { x: number; y: number; s?: number; o?: number; rot?: number }) {
  if (o <= 0.002) return null;
  let teeth = '';
  for (let i = 0; i < 16; i++) teeth += `L${-150 + i * 9 + 4.5},${30 + i * 0.6 + 6} L${-150 + (i + 1) * 9},${30 + (i + 1) * 0.6}`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      <path d={`M-150,6 L-6,-6 L-6,40 L-150,30 Z`} fill="#c8ccd2" />
      <path d={`M-150,30 ${teeth} L-6,40`} fill="#c8ccd2" stroke="#9aa0a8" strokeWidth={1} />
      <path d={`M-150,6 L-6,-6`} stroke="#fff" strokeWidth={2} opacity={0.5} />
      <path d={`M-10,-14 h48 a16,16 0 0 1 16,16 v38 a16,16 0 0 1 -16,16 h-48 z`} fill="#7a3b22" />
      <rect x={6} y={2} width={30} height={26} rx={8} fill={HALO} opacity={0.9} />
    </g>
  );
}

/** bar stool, side view, in inches scaled by k; (x, y) is the floor under its centre */
export function Stool({ x, y, k, seat = 29, o = 1, color = STOOL }: { x: number; y: number; k: number; seat?: number; o?: number; color?: string }) {
  if (o <= 0.002) return null;
  const sw = 15; // seat width, in
  const leg = 1.1;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={o}>
      <line x1={-sw / 2 + 1.2} y1={-seat + 1.5} x2={-sw / 2 - 1.4} y2={0} stroke={color} strokeWidth={leg} strokeLinecap="round" />
      <line x1={sw / 2 - 1.2} y1={-seat + 1.5} x2={sw / 2 + 1.4} y2={0} stroke={color} strokeWidth={leg} strokeLinecap="round" />
      <line x1={-sw / 2 + 3.5} y1={-seat + 1.5} x2={-sw / 2 + 2.5} y2={0} stroke={color} strokeWidth={leg * 0.8} opacity={0.6} strokeLinecap="round" />
      <line x1={sw / 2 - 3.5} y1={-seat + 1.5} x2={sw / 2 - 2.5} y2={0} stroke={color} strokeWidth={leg * 0.8} opacity={0.6} strokeLinecap="round" />
      <line x1={-sw / 2 - 0.2} y1={-seat * 0.32} x2={sw / 2 + 0.2} y2={-seat * 0.32} stroke={color} strokeWidth={0.8} />
      <rect x={-sw / 2 - 0.6} y={-seat - 0.5} width={sw + 1.2} height={2.6} rx={1.3} fill={color} />
      <rect x={-sw / 2 - 0.6} y={-seat - 0.5} width={sw + 1.2} height={0.8} rx={0.4} fill="#fff" opacity={0.3} />
    </g>
  );
}

/** a small round clock face whose hand turns with `turn` (in turns) */
export function Clock({ x, y, r = 26, turn = 0, o = 1, color = AMBER_TEXT }: { x: number; y: number; r?: number; turn?: number; o?: number; color?: string }) {
  if (o <= 0.002) return null;
  const a = turn * Math.PI * 2;
  const b = (turn / 12) * Math.PI * 2;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill={HALO} stroke={color} strokeWidth={4} />
      <line x1={x} y1={y} x2={x + Math.sin(a) * r * 0.75} y2={y - Math.cos(a) * r * 0.75} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x + Math.sin(b) * r * 0.5} y2={y - Math.cos(b) * r * 0.5} stroke={color} strokeWidth={4.5} strokeLinecap="round" />
    </g>
  );
}

/** drifting motes of sawdust in the lamp light, driven by one linear clock */
const motes = (() => {
  const r = mulberry32(4242);
  return Array.from({ length: 22 }, () => ({ x: r() * 1280, y: 60 + r() * 520, s: 0.6 + r() * 1.4, v: 4 + r() * 10, ph: r() * 6.28, o: 0.15 + r() * 0.3 }));
})();
export function Motes({ t, o = 1 }: { t: number; o?: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      {motes.map((m, i) => {
        const x = (m.x + t * m.v + 1280) % 1280;
        const y = m.y + Math.sin(t * 0.4 + m.ph) * 14 - ((t * m.v * 0.3) % 40);
        return <circle key={i} cx={x} cy={y} r={m.s * 1.4} fill="#ffd79a" opacity={m.o} />;
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The bar, in world inches: x across the face, y up, z toward the customer.
// The front pallet stands on the floor from x -23.5 to 23.5, its face at z 6.
// The wings flank its ends, x ±(23.5..29.5), running back from z 6.
// ---------------------------------------------------------------------------
export const FRONT_LAYOUT = boards(40, 5, 6);
export const SIDE_STRINGERS = [1.75, 23.5, 45.25];

/** the front pallet; alpha 90 stands, 0 lies face up toward the back */
export function frontPallet(id: string, alpha = 90, opacity = 1, tone = WOOD_FRONT): Face[] {
  const a = (alpha * Math.PI) / 180;
  const ay: V3 = [0, Math.sin(a), -Math.cos(a)];
  const az: V3 = [0, Math.cos(a), Math.sin(a)];
  return boxFaces({
    key: 'front',
    o: [-23.5, 0, 0],
    ay,
    az,
    size: [47, 40, 6],
    opacity,
    draw: {
      front: (w, h) => <PalletFace id={id} length={w} height={h} layout={FRONT_LAYOUT} tone={tone} seed={13} bright={1} marks />,
      back: (w, h) => <PalletFace id={id} length={w} height={h} layout={FRONT_LAYOUT} tone="#6e5233" seed={77} />,
      top: (w) => <PalletEdge length={w} tone={tone} />,
      bottom: (w) => <PalletEdge length={w} tone={tone} />,
      left: () => <PalletEnd height={40} layout={FRONT_LAYOUT} tone={tone} />,
      right: () => <PalletEnd height={40} layout={FRONT_LAYOUT} tone={tone} />,
    },
  });
}

export interface WingPiece {
  key: string;
  /** -1 left, 1 right */
  side: number;
  /** piece of the 47-in side pallet, measured from its front end */
  a: number;
  b: number;
  /** extra gap out from the front pallet's end, in */
  gap?: number;
  /** turn about its own centre, degrees */
  psi?: number;
  /** slide back (−z), in */
  back?: number;
  /** lift, in */
  dy?: number;
  /** ends that are fresh cuts */
  rawA?: boolean;
  rawB?: boolean;
  opacity?: number;
  tone?: string;
  /** glow on the raw ends, 0..1 */
  rawGlow?: number;
}
export function wingFaces(id: string, w: WingPiece): Face[] {
  const L = w.b - w.a;
  const gap = w.gap ?? 0;
  const tone = w.tone ?? WOOD_SIDE;
  const x0 = w.side < 0 ? -29.5 - gap : 23.5 + gap;
  const ps = ((w.psi ?? 0) * Math.PI) / 180;
  const R = (v: V3): V3 => [v[0] * Math.cos(ps) + v[2] * Math.sin(ps), v[1], -v[0] * Math.sin(ps) + v[2] * Math.cos(ps)];
  const ax = R([0, 0, -1]);
  const az = R([1, 0, 0]);
  const c: V3 = [x0 + 3, w.dy ?? 0, 6 - (w.a + w.b) / 2 - (w.back ?? 0)];
  const o = add(c, add(mul(ax, -L / 2), mul(az, -3)));
  const ss = SIDE_STRINGERS.filter((s) => s > w.a + 1 && s < w.b - 1).map((s) => s - w.a);
  const glow = w.rawGlow ?? 0;
  const rawEnd = (on: boolean) => (on ? <PalletEnd height={40} layout={FRONT_LAYOUT} tone={tone} raw /> : <PalletEnd height={40} layout={FRONT_LAYOUT} tone={tone} />);
  const glowRect = (wd: number, h: number) => (glow > 0.01 ? <rect width={wd} height={h} fill={AMBER_TEXT} opacity={glow * 0.55} /> : null);
  return boxFaces({
    key: w.key,
    o,
    ax,
    az,
    size: [L, 40, 6],
    opacity: w.opacity,
    draw: {
      top: (wd) => (
        <g>
          <PalletEdge length={wd} tone={tone} stringerAt={ss} rawEnd={w.rawB ? 'end' : w.rawA ? 'start' : undefined} />
          {glow > 0.01 && w.rawB && <rect x={wd - 2.2} width={2.2} height={6} fill={AMBER_TEXT} opacity={glow * 0.8} />}
          {glow > 0.01 && w.rawA && <rect x={0} width={2.2} height={6} fill={AMBER_TEXT} opacity={glow * 0.8} />}
        </g>
      ),
      bottom: (wd) => <PalletEdge length={wd} tone={tone} stringerAt={ss} />,
      front: (wd, h) => <PalletFace id={id} length={wd} height={h} layout={FRONT_LAYOUT} tone={tone} seed={21 + w.side} sw={3.5} />,
      back: (wd, h) => <PalletFace id={id} length={wd} height={h} layout={FRONT_LAYOUT} tone={tone} seed={23 + w.side} />,
      left: (wd, h) => (
        <g>
          {rawEnd(!!w.rawA)}
          {w.rawA && glowRect(wd, h)}
        </g>
      ),
      right: (wd, h) => (
        <g>
          {rawEnd(!!w.rawB)}
          {w.rawB && glowRect(wd, h)}
        </g>
      ),
    },
  });
}

/** a clean planed board, drawn in inches */
export function Plank({ w, h, tone = WOOD_TOP, seed = 5, glass = 0 }: { w: number; h: number; tone?: string; seed?: number; glass?: number }) {
  const r = mulberry32(seed);
  const n = Math.max(4, Math.round(h * 0.7));
  const lines: string[] = [];
  for (let i = 0; i < n; i++) {
    const y0 = ((i + 0.5) / n) * h;
    const amp = 0.15 + r() * 0.3;
    const f = 0.04 + r() * 0.06;
    const ph = r() * 6;
    let d = '';
    for (let s = 0; s <= 12; s++) {
      const x = (s / 12) * w;
      d += `${s ? 'L' : 'M'}${x.toFixed(2)},${(y0 + Math.sin(x * f + ph) * amp).toFixed(2)}`;
    }
    lines.push(d);
  }
  return (
    <g opacity={1 - glass * 0.75}>
      <rect width={w} height={h} fill={tone} />
      {lines.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#8a6a3c" strokeOpacity={0.35} strokeWidth={0.12} />
      ))}
    </g>
  );
}

/** the bar top shelf, 65 x 17.5, sitting on the pallets with 8 in hanging out front */
export const SHELF = { x0: -32.5, z0: -3.5, w: 65, d: 17.5, t: 1.25 };
export function shelfFaces(dy = 0, opacity = 1, glass = 0): Face[] {
  const plank = (w: number, h: number) => <Plank w={w} h={h} glass={glass} />;
  const edge = (w: number, h: number) => <rect width={w} height={h} fill="#c9a46a" opacity={1 - glass * 0.75} />;
  return boxFaces({
    key: 'shelf',
    o: [SHELF.x0, 40 + dy, SHELF.z0],
    size: [SHELF.w, SHELF.t, SHELF.d],
    opacity,
    topNear: 16,
    draw: { top: plank, bottom: plank, front: edge, back: edge, left: edge, right: edge },
  });
}

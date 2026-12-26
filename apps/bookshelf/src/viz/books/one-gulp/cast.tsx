// One Gulp, the recurring cast: source sheets, sealed slabs, the old way's machine and clamp, the amber volume
// (a real orthographic projection of a cube) with its function cells, the row of core lights, and the clock ring.
import { colors, mulberry32 } from '../../core';

export const C = {
  sheet: '#7fd7ff',
  sheetDeep: '#2f9fe0',
  header: '#d4f3ff',
  block: '#3a3f4a',
  blockEdge: '#7a8396',
  amber: '#f2b04c',
  amberHi: '#ffd890',
  cell: '#ffe3a8',
  core: '#8be9a8',
  ghost: '#6b7280',
  steel: '#a3acbb',
  stain: '#b48cff',
  trouble: '#fb7185',
  white: '#ffffff',
  muted: '#9aa7ba',
} as const;

export const FONT = colors.font;

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** Progress of u through [a, b], clamped. */
export const seg = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};

// ---------------------------------------------------------------------------------------------------------------
// Gradients. Every chapter renders <CastDefs id="one-gulp-N" /> once and passes the same id to the parts.
// ---------------------------------------------------------------------------------------------------------------

export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={C.amberHi} stopOpacity={0.42} />
        <stop offset="1" stopColor={C.amber} stopOpacity={0.1} />
      </linearGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor={C.amber} stopOpacity={0.34} />
        <stop offset="0.45" stopColor={C.amber} stopOpacity={0.12} />
        <stop offset="1" stopColor={C.amber} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-cyan`}>
        <stop offset="0" stopColor={C.sheet} stopOpacity={0.3} />
        <stop offset="1" stopColor={C.sheet} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-stain`}>
        <stop offset="0" stopColor={C.stain} stopOpacity={0.75} />
        <stop offset="0.6" stopColor={C.stain} stopOpacity={0.3} />
        <stop offset="1" stopColor={C.stain} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-core`}>
        <stop offset="0" stopColor={C.core} stopOpacity={0.55} />
        <stop offset="1" stopColor={C.core} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-white`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.7} />
        <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-slab`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4b5260" />
        <stop offset="1" stopColor="#262a32" />
      </linearGradient>
      <linearGradient id={`${id}-mach`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#5d6574" />
        <stop offset="1" stopColor="#363b46" />
      </linearGradient>
      <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#c6ccd6" />
        <stop offset="0.5" stopColor="#8e97a6" />
        <stop offset="1" stopColor="#5b6371" />
      </linearGradient>
      <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff4dc" />
        <stop offset="1" stopColor={C.amber} />
      </linearGradient>
    </defs>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Words on the stage
// ---------------------------------------------------------------------------------------------------------------

export function Label({
  x,
  y,
  text,
  size = 30,
  color = colors.TEXT,
  anchor = 'middle',
  o = 1,
  weight = 600,
  mono = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  o?: number;
  weight?: number;
  mono?: boolean;
}) {
  if (o <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={clamp01(o)}
      textAnchor={anchor}
      fontFamily={mono ? FONT.mono : FONT.ui}
      fontWeight={weight}
    >
      {text}
    </text>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Sheet: one source file. A pale cyan page whose lines of code are real marks (indents and lengths from a seed).
// ---------------------------------------------------------------------------------------------------------------

const codeCache = new Map<string, { x: number; w: number }[]>();
/** Indent and length of each code line, as fractions of the page width. */
export function codeLines(seed: number, n: number): { x: number; w: number }[] {
  const key = `${seed}:${n}`;
  const hit = codeCache.get(key);
  if (hit) return hit;
  const rand = mulberry32(seed * 7919 + 11);
  let indent = 0;
  const out: { x: number; w: number }[] = [];
  for (let i = 0; i < n; i++) {
    const r = rand();
    if (i > 0 && r < 0.3 && indent < 2) indent++;
    else if (r > 0.75 && indent > 0) indent--;
    const x = 0.12 + indent * 0.1;
    out.push({ x, w: Math.min(0.88 - x, 0.18 + rand() * 0.5) });
  }
  codeCache.set(key, out);
  return out;
}

export function Sheet({
  cx,
  cy,
  w = 120,
  h = 150,
  o = 1,
  seed = 1,
  color = C.sheet,
  glow = 1,
  lines = 8,
  rot = 0,
  sx = 1,
  ink = 1,
  id,
}: {
  cx: number;
  cy: number;
  w?: number;
  h?: number;
  o?: number;
  seed?: number;
  color?: string;
  glow?: number;
  lines?: number;
  rot?: number;
  /** horizontal squash, for sliding into a slot */
  sx?: number;
  /** strength of the code marks */
  ink?: number;
  id: string;
}) {
  if (o <= 0.01) return null;
  const marks = codeLines(seed, lines);
  const top = -h / 2 + h * 0.14;
  const step = (h * 0.76) / lines;
  const lh = Math.max(3, Math.min(6, step * 0.42));
  return (
    <g transform={`translate(${cx},${cy}) rotate(${rot}) scale(${sx},1)`} opacity={clamp01(o)}>
      {glow > 0 && <ellipse rx={w * 0.95} ry={h * 0.85} fill={`url(#${id}-cyan)`} opacity={glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={7} fill={color} fillOpacity={0.13} stroke={color} strokeWidth={2} />
      <rect x={-w / 2 + 2} y={-h / 2 + 2} width={w - 4} height={3} rx={1.5} fill="#ffffff" opacity={0.35} />
      {marks.map((m, i) => (
        <rect
          key={i}
          x={-w / 2 + m.x * w}
          y={top + i * step}
          width={m.w * w}
          height={lh}
          rx={lh / 2}
          fill={color}
          opacity={0.85 * ink}
        />
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Slab: an object file. Dark, opaque, rounded, with a lighter rim, a thin seam and visible thickness.
// ---------------------------------------------------------------------------------------------------------------

export function Slab({
  cx,
  cy,
  w,
  h,
  d = 14,
  o = 1,
  seam = 1,
  id,
  edge = C.blockEdge,
}: {
  cx: number;
  cy: number;
  w: number;
  h: number;
  d?: number;
  o?: number;
  seam?: number;
  id: string;
  edge?: string;
}) {
  if (o <= 0.01) return null;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const dx = d;
  const dy = -d * 0.7;
  return (
    <g opacity={clamp01(o)}>
      <polygon
        points={`${x0},${y0} ${x0 + dx},${y0 + dy} ${x0 + w + dx},${y0 + dy} ${x0 + w},${y0}`}
        fill="#59606e"
        stroke={edge}
        strokeWidth={1}
      />
      <polygon
        points={`${x0 + w},${y0} ${x0 + w + dx},${y0 + dy} ${x0 + w + dx},${y0 + h + dy} ${x0 + w},${y0 + h}`}
        fill="#22262d"
        stroke={edge}
        strokeWidth={1}
      />
      <rect x={x0} y={y0} width={w} height={h} rx={5} fill={`url(#${id}-slab)`} stroke={edge} strokeWidth={1.5} />
      {seam > 0 && (
        <line x1={x0 + 10} x2={x0 + w - 10} y1={cy + h * 0.12} y2={cy + h * 0.12} stroke="#8b93a5" strokeOpacity={0.35 * seam} strokeWidth={1} />
      )}
      <line x1={x0 + 6} x2={x0 + w - 6} y1={y0 + 1.5} y2={y0 + 1.5} stroke="#c5cbd6" strokeOpacity={0.45} strokeWidth={1.2} />
    </g>
  );
}

/** The jagged path of the crack, as (fraction of height, sideways offset) pairs. */
const CRACK: [number, number][] = [
  [0, 0],
  [0.13, -9],
  [0.27, 7],
  [0.41, -5],
  [0.56, 11],
  [0.7, -7],
  [0.85, 6],
  [1, -2],
];

/**
 * The object file FTLC hands back: a slab with a crack down its front. `crack` draws the crack, `gap` pulls the
 * halves apart (px), `inner` lights the source text inside, `open` swings the halves away like doors.
 */
export function CrackedSlab({
  cx,
  cy,
  w,
  h,
  d = 22,
  o = 1,
  crack,
  gap,
  inner,
  open = 0,
  id,
  innerColor = C.sheet,
}: {
  cx: number;
  cy: number;
  w: number;
  h: number;
  d?: number;
  o?: number;
  crack: number;
  gap: number;
  inner: number;
  open?: number;
  id: string;
  innerColor?: string;
}) {
  if (o <= 0.01) return null;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const dx = d;
  const dy = -d * 0.7;
  const pts = CRACK.map(([f, off]) => [cx + off, y0 + f * h] as const);
  const g = gap / 2;
  const leftPoly = [
    `${x0},${y0}`,
    ...pts.map(([x, y]) => `${x - g},${y}`),
    `${x0},${y0 + h}`,
  ].join(' ');
  const rightPoly = [
    ...pts.map(([x, y]) => `${x + g},${y}`),
    `${x0 + w + g},${y0 + h}`,
    `${x0 + w + g},${y0}`,
  ].join(' ');
  const crackD = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join('');
  // the crack is drawn on from the top
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const marks = codeLines(41, 9);
  const sw = open; // doors swing: each half squashes toward its outer edge
  const leftT = `translate(${x0},0) scale(${1 - 0.88 * sw},1) translate(${-x0},0) translate(${-g * sw * 6},0)`;
  const rightEdge = x0 + w + g;
  const rightT = `translate(${rightEdge},0) scale(${1 - 0.88 * sw},1) translate(${-rightEdge},0) translate(${g * sw * 6},0)`;
  const innerO = clamp01(inner);
  return (
    <g opacity={clamp01(o)}>
      {/* inside: the source text, lit */}
      {innerO > 0.01 && (
        <g opacity={innerO}>
          <ellipse cx={cx} cy={cy} rx={w * 0.7} ry={h * 0.8} fill={`url(#${id}-cyan)`} />
          <ellipse cx={cx} cy={cy} rx={Math.max(20, gap * 1.6)} ry={h * 0.75} fill={`url(#${id}-cyan)`} />
          <rect x={x0 + 4} y={y0 + 4} width={w - 8} height={h - 8} rx={4} fill={innerColor} fillOpacity={0.1} />
          {marks.map((m, i) => (
            <rect
              key={i}
              x={x0 + 18 + m.x * 60}
              y={y0 + h * 0.12 + i * ((h * 0.8) / marks.length)}
              width={(w - 36 - m.x * 60) * (0.55 + m.w * 0.6)}
              height={7}
              rx={3}
              fill={innerColor}
              opacity={0.9}
            />
          ))}
        </g>
      )}
      {/* back wall top and side, so the slab keeps its thickness when it opens */}
      <polygon
        points={`${x0 + w + g},${y0} ${x0 + w + g + dx},${y0 + dy} ${x0 + w + g + dx},${y0 + h + dy} ${x0 + w + g},${y0 + h}`}
        fill="#1e2228"
        stroke={C.blockEdge}
        strokeWidth={1}
        opacity={1 - sw}
      />
      <polygon
        points={`${x0},${y0} ${x0 + dx},${y0 + dy} ${pts[0][0] - g + dx},${y0 + dy} ${pts[0][0] - g},${y0}`}
        fill="#59606e"
        stroke={C.blockEdge}
        strokeWidth={1}
        opacity={1 - sw}
      />
      <polygon
        points={`${pts[0][0] + g},${y0} ${pts[0][0] + g + dx},${y0 + dy} ${x0 + w + g + dx},${y0 + dy} ${x0 + w + g},${y0}`}
        fill="#59606e"
        stroke={C.blockEdge}
        strokeWidth={1}
        opacity={1 - sw}
      />
      <g transform={leftT}>
        <polygon points={leftPoly} fill={`url(#${id}-slab)`} stroke={C.blockEdge} strokeWidth={1.5} strokeLinejoin="round" />
        <line x1={x0 + 6} x2={cx - 12 - g} y1={y0 + 1.5} y2={y0 + 1.5} stroke="#c5cbd6" strokeOpacity={0.45} strokeWidth={1.2} />
      </g>
      <g transform={rightT}>
        <polygon points={rightPoly} fill={`url(#${id}-slab)`} stroke={C.blockEdge} strokeWidth={1.5} strokeLinejoin="round" />
        <line x1={cx + 12 + g} x2={x0 + w + g - 6} y1={y0 + 1.5} y2={y0 + 1.5} stroke="#c5cbd6" strokeOpacity={0.45} strokeWidth={1.2} />
      </g>
      {crack > 0 && gap < 2 && (
        <path
          d={crackD}
          fill="none"
          stroke={innerColor}
          strokeWidth={2}
          strokeDasharray={`${len * crack} ${len}`}
          opacity={0.9}
        />
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The old way: a plain grey machine and a steel clamp. `ghost` takes them to faint outlines.
// ---------------------------------------------------------------------------------------------------------------

export function Machine({
  cx,
  cy,
  s = 1,
  o = 1,
  ghost = 0,
  spin = 0,
  busy = 0,
  id,
}: {
  cx: number;
  cy: number;
  s?: number;
  o?: number;
  ghost?: number;
  /** turns the gear in the window */
  spin?: number;
  /** lights the lamp */
  busy?: number;
  id: string;
}) {
  if (o <= 0.01) return null;
  const W = 250;
  const H = 170;
  const D = 30;
  const fillO = 1 - ghost;
  const strokeO = lerp(1, 0.4, ghost);
  const x0 = -W / 2;
  const y0 = -H / 2;
  const teeth = 10;
  const gear: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2 + spin;
    const r = i % 2 ? 26 : 33;
    gear.push(`${Math.cos(a) * r},${Math.sin(a) * r}`);
  }
  return (
    <g transform={`translate(${cx},${cy}) scale(${s})`} opacity={clamp01(o)}>
      {/* top and side give it thickness */}
      <polygon
        points={`${x0},${y0} ${x0 + D},${y0 - D * 0.7} ${x0 + W + D},${y0 - D * 0.7} ${x0 + W},${y0}`}
        fill="#6c7482"
        fillOpacity={fillO}
        stroke={C.ghost}
        strokeOpacity={strokeO}
        strokeWidth={1.5}
        strokeDasharray={ghost > 0.5 ? '6 5' : undefined}
      />
      <polygon
        points={`${x0 + W},${y0} ${x0 + W + D},${y0 - D * 0.7} ${x0 + W + D},${y0 + H - D * 0.7} ${x0 + W},${y0 + H}`}
        fill="#2b2f37"
        fillOpacity={fillO}
        stroke={C.ghost}
        strokeOpacity={strokeO}
        strokeWidth={1.5}
        strokeDasharray={ghost > 0.5 ? '6 5' : undefined}
      />
      <rect
        x={x0}
        y={y0}
        width={W}
        height={H}
        rx={10}
        fill={`url(#${id}-mach)`}
        fillOpacity={fillO}
        stroke="#9aa2b1"
        strokeOpacity={strokeO}
        strokeWidth={2}
        strokeDasharray={ghost > 0.5 ? '6 5' : undefined}
      />
      {fillO > 0.02 && (
        <g opacity={fillO}>
          {/* intake and outlet slots */}
          <rect x={x0 - 6} y={-38} width={16} height={76} rx={4} fill="#14171c" stroke="#7d8594" strokeWidth={1.2} />
          <rect x={x0 + W - 10} y={-30} width={16} height={60} rx={4} fill="#14171c" stroke="#7d8594" strokeWidth={1.2} />
          {/* window with a turning gear */}
          <circle cx={-20} cy={-4} r={44} fill="#1b1e24" stroke="#808897" strokeWidth={2} />
          <g transform="translate(-20,-4)">
            <polygon points={gear.join(' ')} fill="#8a93a2" opacity={0.85} />
            <circle cx={0} cy={0} r={9} fill="#1b1e24" />
          </g>
          {/* vents and a lamp */}
          {[0, 1, 2].map((i) => (
            <rect key={i} x={50} y={-44 + i * 16} width={56} height={6} rx={3} fill="#22262d" />
          ))}
          <circle cx={78} cy={44} r={9} fill={busy > 0 ? '#e9edf3' : '#2a2f37'} opacity={0.35 + 0.65 * busy} />
          <line x1={x0 + 8} x2={x0 + W - 8} y1={y0 + 2} y2={y0 + 2} stroke="#d0d5dd" strokeOpacity={0.5} strokeWidth={1.5} />
        </g>
      )}
    </g>
  );
}

/** The linker: a steel C-clamp whose jaws close on a column (x0..x1) between yTop and yBot. */
export function Clamp({
  x0,
  x1,
  yTop,
  yBot,
  o = 1,
  ghost = 0,
  id,
}: {
  x0: number;
  x1: number;
  yTop: number;
  yBot: number;
  o?: number;
  ghost?: number;
  id: string;
}) {
  if (o <= 0.01) return null;
  const fillO = 1 - ghost;
  const strokeO = lerp(0.9, 0.4, ghost);
  const back = x1 + 46;
  const armT = yTop - 34;
  const armB = yBot + 34;
  const frame = `M${x0 - 8},${armT} L${back + 22},${armT} L${back + 22},${armB} L${x0 - 8},${armB} L${x0 - 8},${armB - 18} L${back},${armB - 18} L${back},${armT + 18} L${x0 - 8},${armT + 18} Z`;
  const dash = ghost > 0.5 ? '6 5' : undefined;
  return (
    <g opacity={clamp01(o)}>
      <path d={frame} fill={`url(#${id}-steel)`} fillOpacity={fillO} stroke="#d5dae2" strokeOpacity={strokeO} strokeWidth={1.5} strokeDasharray={dash} />
      {/* screw through the top arm, pushing the top jaw */}
      <rect x={(x0 + x1) / 2 - 5} y={armT - 30} width={10} height={yTop - armT + 26} fill="#aab2bf" fillOpacity={fillO} stroke="#d5dae2" strokeOpacity={strokeO} strokeDasharray={dash} />
      <rect x={(x0 + x1) / 2 - 34} y={armT - 38} width={68} height={10} rx={5} fill="#c6ccd6" fillOpacity={fillO} stroke="#d5dae2" strokeOpacity={strokeO} strokeDasharray={dash} />
      {/* jaws */}
      <rect x={x0 - 4} y={yTop - 14} width={x1 - x0 + 8} height={12} rx={3} fill="#c6ccd6" fillOpacity={fillO} stroke="#e5e9ef" strokeOpacity={strokeO} strokeDasharray={dash} />
      <rect x={x0 - 4} y={yBot + 2} width={x1 - x0 + 8} height={12} rx={3} fill="#c6ccd6" fillOpacity={fillO} stroke="#e5e9ef" strokeOpacity={strokeO} strokeDasharray={dash} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The volume: the whole program as one translucent amber cube, projected orthographically.
// ---------------------------------------------------------------------------------------------------------------

export interface View {
  cx: number;
  cy: number;
  /** half the cube's side, px */
  s: number;
  yaw: number;
  pitch: number;
}

export const PITCH = 0.42;

export function proj(v: View, x: number, y: number, z: number): [number, number, number] {
  const cyw = Math.cos(v.yaw);
  const syw = Math.sin(v.yaw);
  const cp = Math.cos(v.pitch);
  const sp = Math.sin(v.pitch);
  const x1 = x * cyw + z * syw;
  const z1 = -x * syw + z * cyw;
  const y2 = y * cp - z1 * sp;
  const z2 = y * sp + z1 * cp;
  return [v.cx + v.s * x1, v.cy - v.s * y2, z2];
}

const CORNERS: [number, number, number][] = Array.from({ length: 8 }, (_, i) => [
  i & 1 ? 1 : -1,
  i & 2 ? 1 : -1,
  i & 4 ? 1 : -1,
]);
const FACES: { idx: number[]; n: [number, number, number] }[] = [
  { idx: [1, 3, 7, 5], n: [1, 0, 0] },
  { idx: [0, 4, 6, 2], n: [-1, 0, 0] },
  { idx: [2, 6, 7, 3], n: [0, 1, 0] },
  { idx: [0, 1, 5, 4], n: [0, -1, 0] },
  { idx: [4, 5, 7, 6], n: [0, 0, 1] },
  { idx: [0, 2, 3, 1], n: [0, 0, -1] },
];

function facing(v: View, n: [number, number, number]): number {
  return proj({ ...v, cx: 0, cy: 0, s: 1 }, n[0], n[1], n[2])[2];
}

/** The screen polygon of each face of a cube centred at (ox, oy, oz) with half-side h (in volume units). */
export function cubeFaces(v: View, ox = 0, oy = 0, oz = 0, h = 1) {
  const pts = CORNERS.map(([x, y, z]) => proj(v, ox + x * h, oy + y * h, oz + z * h));
  return FACES.map((f) => ({
    pts: f.idx.map((i) => pts[i]),
    nz: facing(v, f.n),
    top: f.n[1] === 1,
  }));
}

const poly = (p: [number, number, number][]): string => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** The back walls (drawn before what is inside) or the front walls (drawn after). */
export function VolumeShell({
  v,
  id,
  layer,
  o = 1,
  bright = 1,
  color = C.amber,
}: {
  v: View;
  id: string;
  layer: 'back' | 'front';
  o?: number;
  bright?: number;
  color?: string;
}) {
  if (o <= 0.01 || v.s < 1) return null;
  const faces = cubeFaces(v);
  if (layer === 'back') {
    return (
      <g opacity={clamp01(o)}>
        <ellipse cx={v.cx} cy={v.cy} rx={v.s * 2.6} ry={v.s * 2.3} fill={`url(#${id}-glow)`} opacity={0.55 + 0.45 * bright} />
        {faces
          .filter((f) => f.nz <= 0)
          .map((f, i) => (
            <polygon key={i} points={poly(f.pts)} fill={color} fillOpacity={0.05 * bright} stroke={color} strokeOpacity={0.3} strokeWidth={1.2} />
          ))}
      </g>
    );
  }
  return (
    <g opacity={clamp01(o)}>
      {faces
        .filter((f) => f.nz > 0)
        .map((f, i) => (
          <polygon
            key={i}
            points={poly(f.pts)}
            fill={`url(#${id}-face)`}
            fillOpacity={(f.top ? 0.75 : 0.5) * bright}
            stroke={f.top ? C.amberHi : color}
            strokeOpacity={0.95}
            strokeWidth={f.top ? 2.4 : 2}
            strokeLinejoin="round"
          />
        ))}
    </g>
  );
}

// lines of text floating inside the volume, on parallel slices
const TEXT_SEGS: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [];
  const slices = [-0.62, -0.2, 0.22, 0.64];
  slices.forEach((z, si) => {
    const marks = codeLines(100 + si, 9);
    marks.forEach((m, i) => {
      const y = 0.72 - i * 0.18;
      const xa = -0.8 + m.x * 1.6;
      out.push([xa, xa + m.w * 1.6, y, z]);
    });
  });
  return out;
})();

/** The program's text, glowing inside the volume: lines that always face the viewer, anchored at real depths. */
export function VolumeText({ v, o = 1, color = C.cell }: { v: View; o?: number; color?: string }) {
  if (o <= 0.01 || v.s < 1) return null;
  const bands = ['', '', ''];
  for (const [xa, xb, y, z] of TEXT_SEGS) {
    const a = proj(v, -0.5, y * 0.88, z * 0.72);
    const x0 = a[0] + ((xa + 0.8) / 1.6) * v.s * 0.9 - v.s * 0.2;
    const len = ((xb - xa) / 1.6) * v.s * 1.05;
    const band = a[2] < -0.3 ? 0 : a[2] < 0.3 ? 1 : 2;
    bands[band] += `M${x0.toFixed(1)},${a[1].toFixed(1)}h${len.toFixed(1)}`;
  }
  const w = Math.max(2, v.s * 0.035);
  return (
    <g opacity={clamp01(o)} strokeLinecap="round" fill="none">
      <path d={bands[0]} stroke={color} strokeOpacity={0.2} strokeWidth={w} />
      <path d={bands[1]} stroke={color} strokeOpacity={0.4} strokeWidth={w} />
      <path d={bands[2]} stroke={color} strokeOpacity={0.7} strokeWidth={w} />
    </g>
  );
}

/** The volume's slow sway: always a three-quarter view, never face-on. */
export const volYaw = (t: number): number => 0.62 + 0.2 * Math.sin(t * 0.09);

/** Small solid cube, e.g. the FTLC mark inside its clock, or a piece breaking off. */
export function MiniCube({
  v,
  fill = C.amber,
  edge = C.amberHi,
  o = 1,
  opaque = false,
}: {
  v: View;
  fill?: string;
  edge?: string;
  o?: number;
  opaque?: boolean;
}) {
  if (o <= 0.01 || v.s < 0.5) return null;
  const faces = cubeFaces(v).filter((f) => f.nz > 0);
  return (
    <g opacity={clamp01(o)}>
      {faces.map((f, i) => (
        <polygon
          key={i}
          points={poly(f.pts)}
          fill={fill}
          fillOpacity={opaque ? (f.top ? 1 : 0.8) : f.top ? 0.55 : 0.3}
          stroke={edge}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Cells: one small cube per function, on an n×n×n grid inside the volume.
// ---------------------------------------------------------------------------------------------------------------

export const CELL_N = 7;
export const CELL_COUNT = CELL_N ** 3;
export const CELL_HALF = 0.085;

/** Volume coordinates of cell i. */
export function cellXYZ(i: number, n = CELL_N): [number, number, number] {
  const gx = i % n;
  const gy = Math.floor(i / n) % n;
  const gz = Math.floor(i / (n * n));
  const step = 1.5 / (n - 1);
  return [-0.75 + gx * step, 0.75 - gy * step, -0.75 + gz * step];
}

function hull(pts: [number, number][]): [number, number][] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: [number, number][] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** Outline and top face of a unit cell at the current view, as offsets from its centre (px per unit half). */
export function cellShape(v: View): { outline: [number, number][]; top: [number, number][] } {
  const u = { ...v, cx: 0, cy: 0 };
  const pts = CORNERS.map(([x, y, z]) => proj(u, x, y, z));
  const outline = hull(pts.map(([x, y]) => [x, y] as [number, number]));
  const top = [2, 6, 7, 3].map((i) => [pts[i][0], pts[i][1]] as [number, number]);
  return { outline, top };
}

export function shapePath(shape: [number, number][], x: number, y: number, k: number): string {
  return (
    shape.map(([dx, dy], i) => `${i ? 'L' : 'M'}${(x + dx * k).toFixed(1)},${(y + dy * k).toFixed(1)}`).join('') + 'Z'
  );
}

export interface CellLook {
  c: string;
  o: number;
  hollow?: boolean;
  k?: number;
  /** extra offset in volume units, e.g. a cell lifting out */
  d?: [number, number, number];
}

/**
 * All cells, grouped into a few paths by look, so hundreds of them stay cheap.
 * `look(i, depth)` returns how cell i appears (depth −1 back … 1 front), or null to skip it.
 */
export function Cells({ v, look, n = CELL_N, half = CELL_HALF }: { v: View; look: (i: number, depth: number) => CellLook | null; n?: number; half?: number }) {
  if (v.s < 1) return null;
  const shape = cellShape({ ...v, s: v.s * half });
  const groups = new Map<string, { c: string; o: number; hollow: boolean; d: string; t: string }>();
  const order: { i: number; z: number }[] = [];
  const count = n ** 3;
  for (let i = 0; i < count; i++) {
    const [x, y, z] = cellXYZ(i, n);
    order.push({ i, z: proj(v, x, y, z)[2] });
  }
  order.sort((a, b) => a.z - b.z);
  for (const { i, z } of order) {
    const L = look(i, z);
    if (!L || L.o <= 0.02) continue;
    const [x, y, zz] = cellXYZ(i, n);
    const [ox, oy, oz] = L.d ?? [0, 0, 0];
    const [sx, sy] = proj(v, x + ox, y + oy, zz + oz);
    const fog = 0.5 + 0.5 * clamp01((z + 1.2) / 2.4);
    const o = Math.round(clamp01(L.o * fog) * 10) / 10;
    if (o <= 0) continue;
    const key = `${L.c}|${o}|${L.hollow ? 1 : 0}`;
    let g = groups.get(key);
    if (!g) {
      g = { c: L.c, o, hollow: !!L.hollow, d: '', t: '' };
      groups.set(key, g);
    }
    const k = L.k ?? 1;
    g.d += shapePath(shape.outline, sx, sy, k);
    if (!L.hollow) g.t += shapePath(shape.top, sx, sy, k);
  }
  return (
    <g>
      {[...groups.values()].map((g, i) =>
        g.hollow ? (
          <path key={i} d={g.d} fill="#15120d" fillOpacity={0.6 * g.o} stroke={g.c} strokeOpacity={g.o} strokeWidth={1} />
        ) : (
          <g key={i}>
            <path d={g.d} fill={g.c} fillOpacity={g.o * 0.75} />
            <path d={g.t} fill="#ffffff" fillOpacity={g.o * 0.4} />
          </g>
        ),
      )}
    </g>
  );
}

/** Screen position of cell i (plus an optional offset in volume units). */
export function cellScreen(v: View, i: number, d: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const [x, y, z] = cellXYZ(i);
  return proj(v, x + d[0], y + d[1], z + d[2]);
}

/** One cell drawn on its own, larger or brighter than the crowd. */
export function OneCell({
  v,
  x,
  y,
  k = 1,
  c = C.cell,
  o = 1,
  halo = 0,
  hollow = false,
  stroke,
  id,
}: {
  v: View;
  x: number;
  y: number;
  k?: number;
  c?: string;
  o?: number;
  halo?: number;
  hollow?: boolean;
  stroke?: string;
  id: string;
}) {
  if (o <= 0.01) return null;
  const shape = cellShape({ ...v, s: v.s * CELL_HALF });
  return (
    <g opacity={clamp01(o)}>
      {halo > 0 && <circle cx={x} cy={y} r={v.s * CELL_HALF * 3.4 * k} fill={`url(#${id}-white)`} opacity={halo} />}
      <path
        d={shapePath(shape.outline, x, y, k)}
        fill={hollow ? '#15120d' : c}
        fillOpacity={hollow ? 0.7 : 0.9}
        stroke={stroke ?? (hollow ? C.amber : '#ffffff')}
        strokeOpacity={hollow ? 0.6 : 0.6}
        strokeWidth={stroke ? 3 : 1.2}
        strokeLinejoin="round"
      />
      {!hollow && <path d={shapePath(shape.top, x, y, k)} fill="#ffffff" fillOpacity={0.45} />}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Core lights, the clock ring, machine-code strips, price tags, the violet stain.
// ---------------------------------------------------------------------------------------------------------------

export function CoreLights({
  x,
  y,
  n,
  gap = 34,
  r = 10,
  lit,
  o = 1,
  color = C.core,
  show,
  id,
}: {
  x: number;
  y: number;
  n: number;
  gap?: number;
  r?: number;
  lit: (i: number) => number;
  /** per-pip opacity, so a pip can leave */
  show?: (i: number) => number;
  o?: number;
  color?: string;
  id: string;
}) {
  if (o <= 0.01 || n <= 0) return null;
  const x0 = x - ((n - 1) * gap) / 2;
  return (
    <g opacity={clamp01(o)}>
      {Array.from({ length: n }, (_, i) => {
        const l = clamp01(lit(i));
        const px = x0 + i * gap;
        const sh = show ? clamp01(show(i)) : 1;
        if (sh <= 0.01) return null;
        return (
          <g key={i} opacity={sh}>
            {l > 0.02 && <circle cx={px} cy={y} r={r * 2.6} fill={`url(#${id}-core)`} opacity={l} />}
            <circle cx={px} cy={y} r={r} fill="#18201b" stroke="#3f4d45" strokeWidth={1.5} />
            {l > 0.02 && <circle cx={px} cy={y} r={r} fill={color} opacity={l} />}
            {l > 0.02 && <circle cx={px - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#ffffff" opacity={0.6 * l} />}
          </g>
        );
      })}
    </g>
  );
}

export function arcPath(cx: number, cy: number, r: number, frac: number): string {
  const f = clamp01(frac);
  if (f >= 0.9999) return `M${cx},${cy - r}A${r},${r} 0 1 1 ${cx - 0.01},${cy - r}Z`;
  const a = -Math.PI / 2 + f * Math.PI * 2;
  const x = cx + r * Math.cos(a);
  const y = cy + r * Math.sin(a);
  return `M${cx},${cy - r}A${r},${r} 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(2)},${y.toFixed(2)}`;
}

/** A thin arc that fills clockwise from twelve o'clock, on a faint track. */
export function ClockRing({
  cx,
  cy,
  r,
  frac,
  color,
  o = 1,
  width = 10,
  track = 1,
}: {
  cx: number;
  cy: number;
  r: number;
  frac: number;
  color: string;
  o?: number;
  width?: number;
  track?: number;
}) {
  if (o <= 0.01) return null;
  const f = clamp01(frac);
  const a = -Math.PI / 2 + f * Math.PI * 2;
  return (
    <g opacity={clamp01(o)}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeOpacity={0.14 * track} strokeWidth={width} />
      {Array.from({ length: 60 }, (_, i) => {
        const t = (i / 60) * Math.PI * 2;
        const long = i % 5 === 0;
        const r0 = r + width / 2 + 4;
        const r1 = r0 + (long ? 10 : 5);
        return (
          <line
            key={i}
            x1={cx + r0 * Math.cos(t)}
            y1={cy + r0 * Math.sin(t)}
            x2={cx + r1 * Math.cos(t)}
            y2={cy + r1 * Math.sin(t)}
            stroke={color}
            strokeOpacity={(long ? 0.4 : 0.18) * track}
            strokeWidth={long ? 2 : 1}
          />
        );
      })}
      {f > 0 && <path d={arcPath(cx, cy, r, f)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />}
      {f > 0 && <circle cx={cx + r * Math.cos(a)} cy={cy + r * Math.sin(a)} r={width * 1.3} fill={color} opacity={0.35} />}
      {f > 0 && f < 0.03 && (
        <circle cx={cx + r * Math.cos(a)} cy={cy + r * Math.sin(a)} r={width * 2.4} fill={color} opacity={0.22} />
      )}
    </g>
  );
}

/** A strip of machine code: a thin bright bar with dark ticks, like bytes. */
export function CodeStrip({
  x,
  y,
  w,
  h = 10,
  o = 1,
  seed = 1,
  color = C.cell,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  o?: number;
  seed?: number;
  color?: string;
}) {
  if (o <= 0.01 || w <= 1) return null;
  const rand = mulberry32(seed);
  let ticks = '';
  for (let t = 4 + rand() * 6; t < w - 3; t += 5 + rand() * 9) ticks += `M${(x + t).toFixed(1)},${y + 2}v${h - 4}`;
  return (
    <g opacity={clamp01(o)}>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={color} />
      <path d={ticks} stroke="#3a2a10" strokeOpacity={0.55} strokeWidth={1.6} />
    </g>
  );
}

/** A blank price tag hanging on a short string from (ax, ay). */
export function PriceTag({ ax, ay, dx, dy, o = 1, swing = 0 }: { ax: number; ay: number; dx: number; dy: number; o?: number; swing?: number }) {
  if (o <= 0.01) return null;
  const x = ax + dx;
  const y = ay + dy;
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI + swing;
  return (
    <g opacity={clamp01(o)}>
      <line x1={ax} y1={ay} x2={x} y2={y} stroke={C.muted} strokeWidth={1.5} />
      <g transform={`translate(${x},${y}) rotate(${ang})`}>
        <path d="M0,0 L16,-16 L66,-16 Q72,-16 72,-10 L72,10 Q72,16 66,16 L16,16 Z" fill="#2c3139" stroke={C.blockEdge} strokeWidth={1.5} />
        <circle cx={14} cy={0} r={4} fill="#0d0f13" stroke={C.blockEdge} />
      </g>
    </g>
  );
}

export function Stain({ cx, cy, rx, ry, o = 1, id }: { cx: number; cy: number; rx: number; ry: number; o?: number; id: string }) {
  if (o <= 0.01) return null;
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-stain)`} opacity={clamp01(o)} />;
}

/** "19 min 7 s" from seconds, numerals large, units smaller. */
export function Duration({
  x,
  y,
  seconds,
  size = 84,
  color = '#ffffff',
  o = 1,
  decimals = 0,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  seconds: number;
  size?: number;
  color?: string;
  o?: number;
  decimals?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (o <= 0.01) return null;
  const unit = size * 0.48;
  const parts: { t: string; big: boolean }[] = [];
  if (seconds >= 60) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds - m * 60);
    parts.push({ t: String(m), big: true }, { t: ' min ', big: false }, { t: String(s), big: true }, { t: ' s', big: false });
  } else {
    parts.push({ t: seconds.toFixed(decimals), big: true }, { t: ' s', big: false });
  }
  return (
    <text x={x} y={y} fontSize={size} fill={color} opacity={clamp01(o)} textAnchor={anchor} fontFamily={FONT.ui} fontWeight={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {parts.map((p, i) => (
        <tspan key={i} fontSize={p.big ? size : unit} fontWeight={p.big ? 700 : 500}>
          {p.t}
        </tspan>
      ))}
    </text>
  );
}

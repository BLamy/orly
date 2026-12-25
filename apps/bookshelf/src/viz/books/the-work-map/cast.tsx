// The Work Map: the recurring cast. One silk thread of glowing pearl knots (the work), which loosens into a web of
// the same five jobs; the bad step in warm red; pale record tags hanging from the knots; amber suspect rings; the
// violet checker; and the bright evidence shard.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const SILK = '#7fd1c7'; // the work
export const SILK_HI = '#d9fbf5';
export const BAD = '#ff6b5e'; // the bad step
export const PAPER = '#e8e4d8'; // the record
export const GREY = '#5f6a6c'; // leaned on the bad step / dimmed
export const CHECKER = '#b69cff'; // the checker
export const SUSPECT = '#fbbf24'; // a suspect, a hypothesis
export const AGENT = '#ffe6a8'; // the working agent's light
export const TXT = '#f1eee6';
export const MUTE = '#a9b6b3';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export type P = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const lerpP = (a: P, b: P, u: number): P => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** item i of n driven by one 0..1 channel */
export const stag = (p: number, i: number, n: number, w = 0.35) => clamp((p * (n - 1 + 1 / w) - i) * w);
/** rises 0→1 then falls back, for a flash driven by a 0..1 channel */
export const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));
const mixers = new Map<string, (u: number) => string>();
/** colour between two hex colours */
export const mix = (a: string, b: string, u: number) => {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const k = a + b;
  let f = mixers.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixers.set(k, f);
  }
  return f(u);
};

// ───────────────────────── where the jobs sit ─────────────────────────
export type Job = 'logs' | 'repro' | 'code' | 'repair' | 'test';
export const JOBS: Job[] = ['logs', 'repro', 'code', 'repair', 'test'];
export const NAME: Record<Job, string> = { logs: 'logs', repro: 'reproduce', code: 'code', repair: 'repair', test: 'test' };

/** chapter 1: one thread across the stage */
export const LINE_Y = 300;
export const ANCHOR: P = [110, LINE_Y];
export const ON_LINE: Record<Job, P> = {
  logs: [280, LINE_Y],
  repro: [470, LINE_Y],
  code: [660, LINE_Y],
  repair: [850, LINE_Y],
  test: [1040, LINE_Y],
};
/** chapters 2 to 4: the web */
export const ON_WEB: Record<Job, P> = {
  logs: [380, 135],
  repro: [380, 285],
  code: [380, 435],
  repair: [740, 285],
  test: [1040, 285],
};
export const CHECK_AT: P = [620, 475];
/** two made-up jobs off to one side, never joined to repair or test */
export const OTHER: P[] = [
  [935, 120],
  [1075, 142],
];
export const OTHER_R = 20;
/** where the "other jobs" words sit (centred above the pair), and its "an example" tag (right of the pair) */
export const OTHER_LBL: P = [1005, 84];
export const OTHER_EX: P = [1108, 150];
/** where evidence is held up to each suspect */
export const SHARD_AT: Record<'logs' | 'repro' | 'code', P> = { logs: [455, 112], repro: [472, 244], code: [472, 480] };
/** the record tag hangs from just under a knot */
export const tagAt = (p: P, r = KNOT_R): P => [p[0], p[1] + r];
/** how far chapter 1's last frame has loosened the thread toward the web */
export const LOOSE = 0.2;
export const looseAt = (j: Job, u: number): P => lerpP(ON_LINE[j], ON_WEB[j], LOOSE * u);
export const EDGES: [Job, Job][] = [
  ['logs', 'repair'],
  ['repro', 'repair'],
  ['code', 'repair'],
  ['repair', 'test'],
];
export const KNOT_R = 34;

/** where a knot's name sits on the web */
export function webLabel(j: Job, p: P): { x: number; y: number; anchor: 'start' | 'middle' | 'end' } {
  if (j === 'logs' || j === 'repro' || j === 'code') return { x: p[0] - 58, y: p[1] + 10, anchor: 'end' };
  return { x: p[0], y: p[1] - 60, anchor: 'middle' };
}

// ───────────────────────── a sagging thread ─────────────────────────
export interface Curve {
  a: P;
  c: P;
  b: P;
  len: number;
}
/** a quadratic from a to b that sags by `sag` (positive = downward) */
export function curve(a: P, b: P, sag = 0): Curve {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  return { a, c: [mx + nx * sag * 2, my + ny * sag * 2], b, len };
}
export function at(cv: Curve, t: number): P {
  const u = 1 - t;
  return [
    u * u * cv.a[0] + 2 * u * t * cv.c[0] + t * t * cv.b[0],
    u * u * cv.a[1] + 2 * u * t * cv.c[1] + t * t * cv.b[1],
  ];
}
function tangent(cv: Curve, t: number): P {
  const x = 2 * (1 - t) * (cv.c[0] - cv.a[0]) + 2 * t * (cv.b[0] - cv.c[0]);
  const y = 2 * (1 - t) * (cv.c[1] - cv.a[1]) + 2 * t * (cv.b[1] - cv.c[1]);
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}
export const pathOf = (cv: Curve) =>
  `M${cv.a[0].toFixed(1)},${cv.a[1].toFixed(1)}Q${cv.c[0].toFixed(1)},${cv.c[1].toFixed(1)} ${cv.b[0].toFixed(1)},${cv.b[1].toFixed(1)}`;

/**
 * One silk thread: a soft glow under three fine braided strands, beaded with dew that twinkles with `life`
 * (seconds). `from`..`to` is the part that is drawn (0..1 along the curve). `arrow` puts a soft chevron before the
 * far knot.
 */
export function Silk({
  cv,
  from = 0,
  to = 1,
  color = SILK,
  op = 1,
  w = 2,
  life = 0,
  dew = true,
  arrow = false,
  endR = KNOT_R,
  braid = 1,
}: {
  cv: Curve;
  from?: number;
  to?: number;
  color?: string;
  op?: number;
  w?: number;
  life?: number;
  dew?: boolean;
  arrow?: boolean;
  endR?: number;
  braid?: number;
}) {
  if (op <= 0.003 || to - from <= 0.002) return null;
  const n = Math.max(4, Math.ceil((cv.len * (to - from)) / 9));
  const base: P[] = [];
  const norm: P[] = [];
  for (let i = 0; i <= n; i++) {
    const t = from + ((to - from) * i) / n;
    base.push(at(cv, t));
    const [tx, ty] = tangent(cv, t);
    norm.push([-ty, tx]);
  }
  const line = (pts: P[]) => 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L');
  const amp = 2.4 * braid * w * 0.5;
  const strand = (ph: number) =>
    line(
      base.map((p, i) => {
        const sAlong = ((from + ((to - from) * i) / n) * cv.len);
        // taper the braid to nothing at the knots
        const taper = Math.sin(Math.PI * clamp((from + ((to - from) * i) / n)));
        const o = amp * taper * Math.sin(sAlong / 15 + ph + life * 1.3);
        return [p[0] + norm[i][0] * o, p[1] + norm[i][1] * o];
      }),
    );
  const drops: ReactNode[] = [];
  if (dew) {
    const m = Math.max(2, Math.floor(cv.len / 30));
    for (let i = 1; i < m; i++) {
      const t = i / m;
      if (t < from || t > to) continue;
      const [x, y] = at(cv, t);
      const tw = 0.4 + 0.6 * Math.max(0, Math.sin(life * 1.7 + i * 2.39));
      drops.push(<circle key={i} cx={x} cy={y + 1} r={1.2 + ((i * 7) % 3) * 0.45} fill={SILK_HI} opacity={0.6 * tw} />);
    }
  }
  let head: ReactNode = null;
  if (arrow && to >= 0.98) {
    const t = clamp(1 - (endR + 14) / cv.len, 0, 1);
    const [x, y] = at(cv, t);
    const [tx, ty] = tangent(cv, t);
    const ang = (Math.atan2(ty, tx) * 180) / Math.PI;
    head = (
      <path
        d="M-11,-8 L1,0 L-11,8"
        transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(1)})`}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  const d = line(base);
  return (
    <g opacity={op} pointerEvents="none" fill="none" strokeLinecap="round">
      <path d={d} stroke={color} strokeWidth={w * 7} strokeOpacity={0.07} />
      <path d={d} stroke={color} strokeWidth={w * 2.6} strokeOpacity={0.16} />
      <path d={strand(0)} stroke={color} strokeWidth={w * 0.75} />
      <path d={strand(2.1)} stroke={color} strokeWidth={w * 0.75} strokeOpacity={0.85} />
      <path d={strand(4.2)} stroke={SILK_HI} strokeWidth={w * 0.45} strokeOpacity={0.7} />
      {drops}
      {head}
    </g>
  );
}

/** a bead of light running along a thread */
export function Spark({ x, y, r = 6, color = SILK_HI, op = 1 }: { x: number; y: number; r?: number; color?: string; op?: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op} pointerEvents="none">
      <circle cx={x} cy={y} r={r * 3.4} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 1.9} fill={color} opacity={0.18} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x} cy={y} r={r * 0.45} fill="#ffffff" />
    </g>
  );
}

// ───────────────────────── a knot ─────────────────────────
/** the shading gradients every knot shares; put once in each chapter */
export function Defs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-shade`} cx="0.36" cy="0.32" r="0.78">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.62} />
        <stop offset="0.38" stopColor="#ffffff" stopOpacity={0.08} />
        <stop offset="0.8" stopColor="#000000" stopOpacity={0.12} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.42} />
      </radialGradient>
      <radialGradient id={`${id}-halo`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.5} />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity={0.14} />
        <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-room`} cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor={SILK} stopOpacity={0.07} />
        <stop offset="1" stopColor={SILK} stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/** a faint pool of light behind the work */
export function Room({ id, x = 640, y = 300, op = 1 }: { id: string; x?: number; y?: number; op?: number }) {
  return <ellipse cx={x} cy={y} rx={640} ry={380} fill={`url(#${id}-room)`} opacity={op} pointerEvents="none" />;
}

/**
 * A knot of the work: a shaded glowing pearl. `fill` 1 is solid, 0 is a hollow ring (only planned).
 * `glow` scales the halo; `ring` 0..1 draws a progress ring around it.
 */
export function Knot({
  id,
  x,
  y,
  r = KNOT_R,
  color = SILK,
  fill = 1,
  glow = 1,
  op = 1,
  ring = 0,
  ringColor = SILK_HI,
  ember = 0,
  tag = 'k',
}: {
  id: string;
  x: number;
  y: number;
  r?: number;
  color?: string;
  fill?: number;
  glow?: number;
  op?: number;
  ring?: number;
  ringColor?: string;
  /** a red ember inside: the wrong idea carried in this step */
  ember?: number;
  /** unique within the frame (names the glow gradient) */
  tag?: string;
}) {
  if (op <= 0.003 || r <= 1) return null;
  const rr = r + 10;
  const halo = Math.min(1.6, glow);
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}>
      {halo > 0.01 && (
        <>
          <defs>
            <radialGradient id={`${id}-glow-${tag}`}>
              <stop offset="0" stopColor={color} stopOpacity={0.55} />
              <stop offset="0.3" stopColor={color} stopOpacity={0.2} />
              <stop offset="0.65" stopColor={color} stopOpacity={0.06} />
              <stop offset="1" stopColor={color} stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle r={r * 3.6} fill={`url(#${id}-glow-${tag})`} opacity={0.7 * halo} />
        </>
      )}
      <circle r={r} fill="#0c1110" opacity={0.85} />
      <circle r={r} fill={color} opacity={0.06 + 0.94 * fill} />
      <circle r={r} fill={`url(#${id}-shade)`} opacity={fill} />
      <circle r={r - 1} fill="none" stroke={mix(color, '#ffffff', 0.35)} strokeWidth={1.6 + 1.8 * (1 - fill)} opacity={0.9} />
      <ellipse cx={-r * 0.34} cy={-r * 0.4} rx={r * 0.28} ry={r * 0.17} fill="#ffffff" opacity={0.25 + 0.4 * fill} transform="rotate(-30)" />
      {ember > 0.01 && (
        <g opacity={ember}>
          <circle r={r * 0.62} fill={BAD} opacity={0.35} />
          <circle r={r * 0.38} fill={BAD} />
          <circle r={r * 0.16} cx={-r * 0.08} cy={-r * 0.08} fill="#ffd2c8" />
        </g>
      )}
      {ring > 0.003 && (
        <circle
          r={rr}
          fill="none"
          stroke={ringColor}
          strokeWidth={3}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${clamp(ring)} 2`}
          transform="rotate(-90)"
        />
      )}
    </g>
  );
}

/**
 * The two "other jobs" knots. `faint` 0..1 is how strongly they are drawn (they arrive faint); `dim` greys them out
 * of the search; `cross` 0..1 strikes them through. `back` (per knot) brings one back into the search.
 */
export function OtherJobs({
  id,
  op = 1,
  faint = 1,
  dim = 0,
  cross = 0,
  back = [0, 0],
  life = 0,
  pos = OTHER,
}: {
  id: string;
  op?: number;
  faint?: number;
  dim?: number;
  cross?: number;
  back?: number[];
  life?: number;
  pos?: P[];
}) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op}>
      {pos.map((p, i) => {
        const d = dim * (1 - (back[i] ?? 0));
        const x = p[0] + 2.5 * Math.sin(life * 0.7 + i * 2);
        const y = p[1] + 2.5 * Math.cos(life * 0.6 + i * 1.3);
        const color = mix(SILK, GREY, d * 0.9);
        const cr = cross * (1 - (back[i] ?? 0));
        return (
          <g key={i}>
            <Knot id={id} tag={`other${i}`} x={x} y={y} r={OTHER_R} color={color} glow={lerp(0.25, 0.8, faint) * (1 - 0.7 * d)} fill={lerp(0.35, 1, faint) * (1 - 0.6 * d)} op={lerp(0.45, 1, faint) * (1 - 0.35 * d)} />
            {cr > 0.003 && (
              <path
                d={`M${x - 26},${y - 26} L${x + 26},${y + 26}`}
                stroke={MUTE}
                strokeWidth={3.5}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={`${clamp(cr)} 2`}
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

// ───────────────────────── the record tag ─────────────────────────
/**
 * A pale tag hanging from a knot on a short string. `fill` 1 is filled in (it really happened), 0 an empty outline
 * (only proposed). `lit` brightens the outline. `swing` is a small angle in degrees.
 */
export function Tag({
  x,
  y,
  fill = 0,
  lit = 0,
  op = 1,
  swing = 0,
  string = 16,
  scale = 1,
}: {
  x: number;
  y: number;
  fill?: number;
  lit?: number;
  op?: number;
  swing?: number;
  string?: number;
  scale?: number;
}) {
  if (op <= 0.003) return null;
  const w = 32;
  const h = 40;
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${swing.toFixed(2)}) scale(${scale})`}>
      <line x1={0} y1={0} x2={0} y2={string} stroke={PAPER} strokeWidth={1.2} opacity={0.7} />
      {lit > 0.01 && <rect x={-w / 2 - 6} y={string - 6} width={w + 12} height={h + 12} rx={9} fill={PAPER} opacity={0.12 * lit} />}
      <path
        d={`M${-w / 2},${string + 7} L0,${string} L${w / 2},${string + 7} L${w / 2},${string + h} L${-w / 2},${string + h} Z`}
        fill={PAPER}
        fillOpacity={0.92 * fill}
        stroke={PAPER}
        strokeOpacity={0.55 + 0.45 * Math.max(lit, fill)}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <circle cx={0} cy={string + 7} r={2.2} fill="#0c1110" opacity={0.5 + 0.5 * fill} stroke={PAPER} strokeWidth={fill > 0.5 ? 0 : 1} />
      {fill > 0.05 && (
        <g opacity={fill} stroke="#3c3a33" strokeWidth={2} strokeLinecap="round">
          <line x1={-9} y1={string + 18} x2={9} y2={string + 18} />
          <line x1={-9} y1={string + 25} x2={5} y2={string + 25} />
          <path d={`M-6,${string + 32} l4,4 l8,-8`} fill="none" />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── suspects and evidence ─────────────────────────
/** an amber ring around a suspect knot: dashed and hollow while it's a guess, solid when blamed */
export function SuspectRing({ x, y, r = KNOT_R + 14, fill = 0, op = 1, q = 1, spin = 0 }: { x: number; y: number; r?: number; fill?: number; op?: number; q?: number; spin?: number }) {
  if (op <= 0.003) return null;
  const dash = lerp(7, 40, fill);
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}>
      {fill > 0.01 && <circle r={r} fill="none" stroke={SUSPECT} strokeWidth={14} opacity={0.12 * fill} />}
      <circle
        r={r}
        fill="none"
        stroke={SUSPECT}
        strokeWidth={lerp(2, 4.5, fill)}
        strokeDasharray={fill >= 0.99 ? undefined : `${dash} ${lerp(7, 0.01, fill)}`}
        transform={`rotate(${spin.toFixed(1)})`}
      />
      {q > 0.01 && (
        <text x={r * 0.78} y={-r * 0.62} fontFamily={FONT} fontWeight={700} fontSize={26} fill={SUSPECT} opacity={q} textAnchor="middle">
          ?
        </text>
      )}
    </g>
  );
}

/** a bright shard of evidence */
export function Shard({ x, y, op = 1, s = 1 }: { x: number; y: number; op?: number; s?: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s})`}>
      <circle r={26} fill="#eafcff" opacity={0.1} />
      <path d="M0,-17 L8,0 L0,17 L-8,0 Z" fill="#eafcff" />
      <path d="M0,-17 L8,0 L0,0 Z" fill="#ffffff" />
      <path d="M0,17 L-8,0 L0,0 Z" fill="#9fdcea" />
    </g>
  );
}

// ───────────────────────── words ─────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = TXT,
  op = 1,
  anchor = 'middle',
  weight = 500,
  family = FONT,
  italic = false,
  spacing,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  op?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  italic?: boolean;
  spacing?: number;
}) {
  if (op <= 0.003 || !text) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={family}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      opacity={op}
      textAnchor={anchor}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
      style={{ paintOrder: 'stroke' }}
      stroke="#05090a"
      strokeWidth={size > 40 ? 0 : 4}
      strokeOpacity={0.6}
    >
      {text}
    </text>
  );
}

/** the "an example" tag for made-up things that aren't from the paper, set like the other stage labels ("other jobs") */
export function Example({ x, y, op = 1, anchor = 'end', color = TXT }: { x: number; y: number; op?: number; anchor?: 'start' | 'middle' | 'end'; color?: string }) {
  return <Label x={x} y={y} text="an example" size={28} color={color} op={op} anchor={anchor} />;
}

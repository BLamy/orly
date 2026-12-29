// Five Doors: the recurring cast. Environment colors, the QA browser dot, the journey path, the recording strip,
// the bug card, the environment tags, the shop map, the week ring, the laptop, and small text helpers.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ------------------------------------------------------------------ palette

export const K = {
  prod: '#3a8b3a',
  prodHi: '#62c462',
  stage: '#d99a1e',
  stageHi: '#f2b640',
  prev: '#8a63d2',
  prevHi: '#ac8ff0',
  ci: '#2f7fd6',
  ciHi: '#62a6f0',
  local: '#d6458a',
  localHi: '#f070ac',
  qa: '#1fb5b5',
  qaHi: '#45dada',
  rec: '#6f86b3',
  recHi: '#9db1db',
  bug: '#d64545',
  bugHi: '#f47171',
  ok: '#34d399',
  white: '#f1f5f9',
  text: colors.TEXT,
  muted: colors.MUTED,
  card: '#121a2b',
  cardHi: '#1a2438',
  line: '#2b3650',
} as const;

export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ------------------------------------------------------------------ math

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** progress of v through [a, b] */
export const seg = (v: number, a: number, b: number): number => clamp01((v - a) / (b - a));
/** item i of n from one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp01(p * (n + spread) - i);
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** small overshoot for stamps */
export const popS = (u: number): number => {
  const c = 1.9;
  const v = clamp01(u) - 1;
  return 1 + (c + 1) * v * v * v + c * v * v;
};
/** estimated text width (no measuring in a pure render) */
export const tw = (text: string, size: number, mono = false): number => text.length * size * (mono ? 0.6 : 0.54);
export const rad = (deg: number): number => (deg * Math.PI) / 180;
export const polar = (cx: number, cy: number, r: number, deg: number): [number, number] => [
  cx + r * Math.cos(rad(deg)),
  cy + r * Math.sin(rad(deg)),
];

/** An annulus sector as a path, angles in degrees (0 = right, clockwise). */
export function arcBand(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string {
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const [x0, y0] = polar(cx, cy, r1, a0);
  const [x1, y1] = polar(cx, cy, r1, a1);
  const [x2, y2] = polar(cx, cy, r0, a1);
  const [x3, y3] = polar(cx, cy, r0, a0);
  return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3} Z`;
}
/** An open arc as a path. */
export function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  if (Math.abs(a1 - a0) < 0.01) return '';
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 1 : 0;
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  return `M${x0},${y0} A${r},${r} 0 ${large} ${sweep} ${x1},${y1}`;
}

// ------------------------------------------------------------------ text

export function T({
  x,
  y,
  children,
  size = 24,
  color = K.text,
  o = 1,
  anchor = 'start',
  weight = 500,
  mono = false,
  ls,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  ls?: number;
}) {
  if (o <= 0.004) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={Math.min(1, o)}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : UI}
      letterSpacing={ls}
    >
      {children}
    </text>
  );
}

export const pillW = (text: string, size = 22, mono = false): number => tw(text, size, mono) + size * 1.2;

/** A rounded tag with text in it. */
export function Pill({
  x,
  y,
  text,
  size = 22,
  color = K.text,
  stroke,
  fill = K.card,
  o = 1,
  mono = false,
  anchor = 'start',
  weight = 600,
  glow = 0,
  dashed = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  stroke?: string;
  fill?: string;
  o?: number;
  mono?: boolean;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  glow?: number;
  dashed?: boolean;
}) {
  if (o <= 0.004) return null;
  const w = pillW(text, size, mono);
  const hh = size + 16;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  const st = stroke ?? color;
  return (
    <g opacity={Math.min(1, o)}>
      {glow > 0 && (
        <rect x={x0 - 7} y={y - hh / 2 - 7} width={w + 14} height={hh + 14} rx={hh / 2 + 7} fill={st} opacity={0.22 * glow} />
      )}
      <rect
        x={x0}
        y={y - hh / 2}
        width={w}
        height={hh}
        rx={hh / 2}
        fill={fill}
        stroke={st}
        strokeWidth={2}
        strokeDasharray={dashed ? '6 5' : undefined}
      />
      <text
        x={x0 + w / 2}
        y={y + size * 0.36}
        textAnchor="middle"
        fontSize={size}
        fontWeight={weight}
        fill={color}
        fontFamily={mono ? MONO : UI}
      >
        {text}
      </text>
    </g>
  );
}

// ------------------------------------------------------------------ glow

/** A cheap soft glow: a few translucent circles. */
export function Glow({ x, y, r, color, o = 1 }: { x: number; y: number; r: number; color: string; o?: number }) {
  if (o <= 0.004) return null;
  return (
    <g opacity={Math.min(1, o)}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.06} />
      <circle cx={x} cy={y} r={r * 0.66} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.4} fill={color} opacity={0.12} />
    </g>
  );
}

/** Faint dust drifting across the dark, from one linear channel. Same everywhere, so chapters join up. */
const DUST = Array.from({ length: 46 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12543.123;
  const c = Math.sin(i * 39.425) * 9631.77;
  return { x: (a - Math.floor(a)) * 1280, y: (b - Math.floor(b)) * 720, r: 0.8 + (c - Math.floor(c)) * 1.6, v: 4 + (c - Math.floor(c)) * 8 };
});
export function Dust({ life, o = 1 }: { life: number; o?: number }) {
  return (
    <g opacity={0.5 * o}>
      {DUST.map((d, i) => {
        const x = (((d.x + life * d.v) % 1300) + 1300) % 1300 - 10;
        const y = d.y + Math.sin(life * 0.3 + i) * 6;
        return <circle key={i} cx={x} cy={y} r={d.r} fill="#c7d2fe" opacity={0.18 + 0.12 * Math.sin(life * 0.7 + i * 1.7)} />;
      })}
    </g>
  );
}

// ------------------------------------------------------------------ environments

export type Env = 'prod' | 'stage' | 'prev' | 'ci' | 'local';
export const ENV: Record<Env, { tag: string; name: string; c: string; hi: string }> = {
  prod: { tag: 'PRODUCTION', name: 'Production', c: K.prod, hi: K.prodHi },
  stage: { tag: 'STAGING', name: 'Staging', c: K.stage, hi: K.stageHi },
  prev: { tag: 'PREVIEW', name: 'Preview', c: K.prev, hi: K.prevHi },
  ci: { tag: 'CI JOB', name: 'CI job', c: K.ci, hi: K.ciHi },
  local: { tag: 'LOCAL', name: 'Local', c: K.local, hi: K.localHi },
};

/** The environment tag: a solid rounded chip in the environment's color. */
export function EnvTag({
  x,
  y,
  env,
  o = 1,
  size = 24,
  glow = 0,
  anchor = 'start',
  scale = 1,
}: {
  x: number;
  y: number;
  env: Env;
  o?: number;
  size?: number;
  glow?: number;
  anchor?: 'start' | 'middle' | 'end';
  scale?: number;
}) {
  if (o <= 0.004) return null;
  const e = ENV[env];
  const w = tw(e.tag, size, false) * 1.26 + size * 1.5;
  const h = size + 18;
  const x0 = anchor === 'start' ? 0 : anchor === 'middle' ? -w / 2 : -w;
  return (
    <g opacity={Math.min(1, o)} transform={`translate(${x},${y}) scale(${scale})`}>
      {glow > 0 && (
        <>
          <rect x={x0 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} rx={h / 2 + 14} fill={e.c} opacity={0.12 * glow} />
          <rect x={x0 - 7} y={-h / 2 - 7} width={w + 14} height={h + 14} rx={h / 2 + 7} fill={e.c} opacity={0.22 * glow} />
        </>
      )}
      <rect x={x0} y={-h / 2} width={w} height={h} rx={9} fill={e.c} />
      <rect x={x0} y={-h / 2} width={w} height={h / 2} rx={9} fill="#ffffff" opacity={0.12} />
      <text x={x0 + w / 2} y={size * 0.36} textAnchor="middle" fontSize={size} fontWeight={800} fill="#ffffff" fontFamily={UI} letterSpacing={1.5}>
        {e.tag}
      </text>
    </g>
  );
}
export const envTagW = (env: Env, size = 24): number => tw(ENV[env].tag, size, false) * 1.26 + size * 1.5;

// ------------------------------------------------------------------ QA browser

/** The QA browser: a white dot in a teal ring with a small cursor arrow. `click` 0..1 sends a ripple. */
export function QADot({
  x,
  y,
  o = 1,
  life = 0,
  click = 0,
  r = 13,
  cursor = true,
}: {
  x: number;
  y: number;
  o?: number;
  life?: number;
  click?: number;
  r?: number;
  cursor?: boolean;
}) {
  if (o <= 0.004) return null;
  const breathe = 0.5 + 0.5 * Math.sin(life * 3.2);
  return (
    <g opacity={Math.min(1, o)} transform={`translate(${x},${y})`}>
      <circle r={r * 2.6} fill={K.qa} opacity={0.08 + 0.05 * breathe} />
      <circle r={r * 1.7} fill={K.qa} opacity={0.14} />
      {click > 0 && click < 1 && <circle r={r * (1.2 + 2.4 * click)} fill="none" stroke={K.qaHi} strokeWidth={3} opacity={1 - click} />}
      <circle r={r} fill="#0b1622" stroke={K.qa} strokeWidth={4.5} />
      <circle r={r * 0.5} fill="#ffffff" />
      {cursor && (
        <path
          d={`M${r * 0.7},${r * 0.7} l0,${r * 1.55} l${r * 0.42},-${r * 0.38} l${r * 0.34},${r * 0.72} l${r * 0.26},-${r * 0.12} l-${r * 0.34},-${r * 0.7} l${r * 0.6},-${r * 0.02} z`}
          fill="#ffffff"
          stroke="#0b1622"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

// ------------------------------------------------------------------ journey

/** The example journey's five steps, relative to step 1 (home), in map units. */
export const JOURNEY_REL: [number, number][] = [
  [0, 0],
  [190, -80],
  [390, 0],
  [590, -80],
  [780, 0],
];
export const JOURNEY_PAGES = ['/', '/catalog', '/product/:id', '/cart', '/checkout'];

/** Point at progress u (0..1) along a polyline. */
export function along(pts: [number, number][], u: number): [number, number] {
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(l);
    total += l;
  }
  let d = clamp01(u) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const f = lens[i] ? Math.min(1, d / lens[i]) : 0;
      return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)];
    }
    d -= lens[i];
  }
  return pts[pts.length - 1];
}
export function polyLen(pts: [number, number][]): number {
  let t = 0;
  for (let i = 1; i < pts.length; i++) t += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return t;
}
/** u along the polyline at which vertex i sits */
export function vertexU(pts: [number, number][], i: number): number {
  return polyLen(pts.slice(0, i + 1)) / polyLen(pts);
}

/** A tick mark centred at (x, y). */
export function Tick({ x, y, s = 1, o = 1, color = K.ok, w = 4 }: { x: number; y: number; s?: number; o?: number; color?: string; w?: number }) {
  if (o <= 0.004 || s <= 0.01) return null;
  return (
    <path
      d={`M${x - 9 * s},${y + 1 * s} L${x - 3 * s},${y + 7 * s} L${x + 9 * s},${y - 6 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={w * Math.max(0.6, s)}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={Math.min(1, o)}
    />
  );
}
export function Cross({ x, y, s = 1, o = 1, color = K.bugHi, w = 4 }: { x: number; y: number; s?: number; o?: number; color?: string; w?: number }) {
  if (o <= 0.004 || s <= 0.01) return null;
  const d = 8 * s;
  return (
    <path
      d={`M${x - d},${y - d} L${x + d},${y + d} M${x + d},${y - d} L${x - d},${y + d}`}
      stroke={color}
      strokeWidth={w * Math.max(0.6, s)}
      strokeLinecap="round"
      opacity={Math.min(1, o)}
    />
  );
}

export interface StepState {
  /** 0..1 solid fill (recorded) */
  fill?: number;
  /** 0..1 green tick */
  tick?: number;
  /** 0..1 red cross */
  cross?: number;
  /** 0..1 how lit */
  lit?: number;
}

/** The journey: a thick white path through numbered step dots. `draw` 0..1 draws it on. */
export function Journey({
  pts,
  draw = 1,
  o = 1,
  steps = [],
  width = 9,
  r = 20,
  numbers = true,
  scan = -1,
  numSize,
}: {
  pts: [number, number][];
  draw?: number;
  o?: number;
  steps?: StepState[];
  width?: number;
  r?: number;
  numbers?: boolean;
  /** progress 0..1 of a scan glow along the path; <0 hides it */
  scan?: number;
  numSize?: number;
}) {
  if (o <= 0.004) return null;
  const L = polyLen(pts);
  const d = 'M' + pts.map((p) => `${p[0]},${p[1]}`).join(' L');
  const ns = numSize ?? r * 1.05;
  const [sx, sy] = scan >= 0 ? along(pts, scan) : [0, 0];
  return (
    <g opacity={Math.min(1, o)}>
      <path d={d} fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={width * 2.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${L * draw} ${L + 10}`} />
      <path d={d} fill="none" stroke="#ffffff" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${L * draw} ${L + 10}`} />
      {scan >= 0 && scan <= 1 && <Glow x={sx} y={sy} r={r * 2.8} color="#ffffff" o={0.9} />}
      {pts.map((p, i) => {
        const u = vertexU(pts, i);
        const shown = draw <= 0 ? 0 : clamp01((draw - u) * 8 + 1);
        if (shown <= 0) return null;
        const st = steps[i] ?? {};
        const fill = st.fill ?? 0;
        const tick = st.tick ?? 0;
        const cross = st.cross ?? 0;
        const ring = cross > 0 ? K.bugHi : tick > 0 ? K.ok : '#ffffff';
        return (
          <g key={i} opacity={shown}>
            {cross > 0 && <Glow x={p[0]} y={p[1]} r={r * 3} color={K.bug} o={cross} />}
            {tick > 0 && <Glow x={p[0]} y={p[1]} r={r * 2.4} color={K.ok} o={tick * 0.7} />}
            <circle cx={p[0]} cy={p[1]} r={r} fill="#0b1220" stroke={ring} strokeWidth={4} />
            {fill > 0 && <circle cx={p[0]} cy={p[1]} r={r * fill} fill="#ffffff" />}
            {numbers && cross < 0.5 && tick < 0.5 && (
              <text
                x={p[0]}
                y={p[1] + ns * 0.36}
                textAnchor="middle"
                fontSize={ns}
                fontWeight={800}
                fontFamily={UI}
                fill={fill > 0.5 ? '#0b1220' : '#ffffff'}
                opacity={1 - Math.max(tick, cross) * 2}
              >
                {i + 1}
              </text>
            )}
            <Tick x={p[0]} y={p[1]} s={(r / 20) * popS(tick)} o={tick} w={4.5} />
            <Cross x={p[0]} y={p[1]} s={(r / 20) * popS(cross)} o={cross} w={4.5} />
          </g>
        );
      })}
    </g>
  );
}

// ------------------------------------------------------------------ recording strip

/** The example recording's events, as fractions of the strip. The exception is the red one. */
export const REC_TICKS: { u: number; kind: 'click' | 'net' | 'err' | 'render' }[] = [
  { u: 0.12, kind: 'click' },
  { u: 0.25, kind: 'net' },
  { u: 0.4, kind: 'click' },
  { u: 0.53, kind: 'net' },
  { u: 0.7, kind: 'err' },
  { u: 0.85, kind: 'render' },
];

/** The recording strip: a long thin slate-blue band with event ticks and a play button at its left end. */
export function RecStrip({
  x,
  y,
  w,
  o = 1,
  unroll = 1,
  play = 0,
  head = -1,
  h = 30,
  pulse = 0,
}: {
  x: number;
  y: number;
  w: number;
  o?: number;
  unroll?: number;
  /** 0..1 how far the playhead has gone */
  play?: number;
  /** a magnifier at this fraction; <0 hides it */
  head?: number;
  h?: number;
  /** 0..1 a pulse on the play button */
  pulse?: number;
}) {
  if (o <= 0.004 || unroll <= 0.002) return null;
  const ww = w * unroll;
  const bx = x + h / 2;
  const tx0 = x + h + 8;
  const tw0 = w - h - 16;
  const pr = h * 0.5;
  return (
    <g opacity={Math.min(1, o)}>
      <rect x={x} y={y - h / 2} width={ww} height={h} rx={h / 2} fill="#18213a" stroke={K.rec} strokeWidth={2} />
      {play > 0 && <rect x={tx0} y={y - 3} width={Math.max(0, Math.min(tw0, ww - h - 8) * play)} height={6} rx={3} fill={K.recHi} opacity={0.55} />}
      {REC_TICKS.map((t, i) => {
        const tx = tx0 + t.u * tw0;
        if (tx > x + ww - 8) return null;
        const err = t.kind === 'err';
        const hh = err ? h * 0.7 : t.kind === 'click' ? h * 0.5 : h * 0.34;
        return <rect key={i} x={tx - (err ? 2.5 : 1.5)} y={y - hh / 2} width={err ? 5 : 3} height={hh} rx={1.5} fill={err ? K.bugHi : K.recHi} />;
      })}
      {pulse > 0 && pulse < 1 && <circle cx={bx} cy={y} r={pr * (1 + 1.8 * pulse)} fill="none" stroke={K.recHi} strokeWidth={3} opacity={1 - pulse} />}
      <circle cx={bx} cy={y} r={pr + 1} fill={K.rec} />
      <path d={`M${bx - pr * 0.32},${y - pr * 0.45} L${bx + pr * 0.5},${y} L${bx - pr * 0.32},${y + pr * 0.45} Z`} fill="#ffffff" />
      {head >= 0 && (
        <g transform={`translate(${tx0 + head * tw0},${y})`}>
          <circle r={h * 0.72} fill="#ffffff" fillOpacity={0.08} stroke="#ffffff" strokeWidth={3} />
          <line x1={h * 0.52} y1={h * 0.52} x2={h * 1.05} y2={h * 1.05} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

// ------------------------------------------------------------------ bug card

/** The bug card: red-edged, a bug icon, a title and a severity chip. The recording strip hangs under it. */
export function BugCard({
  x,
  y,
  w,
  h = 112,
  o = 1,
  title = 'Checkout throws a TypeError',
  chip = 'confirmed',
  titleSize = 28,
  chipO = 1,
  glow = 0,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  o?: number;
  title?: string | string[];
  chip?: string;
  titleSize?: number;
  chipO?: number;
  glow?: number;
  children?: ReactNode;
}) {
  if (o <= 0.004) return null;
  return (
    <g opacity={Math.min(1, o)}>
      {glow > 0 && <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={22} fill={K.bug} opacity={0.18 * glow} />}
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#1c1218" stroke={K.bug} strokeWidth={3} />
      <rect x={x} y={y} width={10} height={h} rx={5} fill={K.bug} />
      <BugIcon x={x + 44} y={y + 38} s={1} />
      {(Array.isArray(title) ? title : [title]).map((line, i) => (
        <text key={i} x={x + 76} y={y + 47 + i * titleSize * 1.2} fontSize={titleSize} fontWeight={700} fill={K.white} fontFamily={UI}>
          {line}
        </text>
      ))}
      {chipO > 0.004 && <Pill x={x + 30} y={y + h - 30} text={chip} size={20} color={K.bugHi} stroke={K.bug} fill="#2a1418" o={chipO} />}
      {children}
    </g>
  );
}

export function BugIcon({ x, y, s = 1, color = K.bugHi }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={0} cy={3} rx={9} ry={12} fill={color} />
      <circle cx={0} cy={-11} r={6} fill={color} />
      <path d="M-9,-2 L-16,-7 M9,-2 L16,-7 M-9,5 L-17,5 M9,5 L17,5 M-8,11 L-14,17 M8,11 L14,17" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      <line x1={0} y1={-6} x2={0} y2={14} stroke="#1c1218" strokeWidth={2} />
    </g>
  );
}

// ------------------------------------------------------------------ shop map

/** The example shop's pages, in map units (a 1000 by 460 window; the URL bar is the top 56). */
export const PAGES: { id: string; path: string; x: number; y: number }[] = [
  { id: 'home', path: '/', x: 110, y: 240 },
  { id: 'catalog', path: '/catalog', x: 300, y: 160 },
  { id: 'product', path: '/product/:id', x: 500, y: 240 },
  { id: 'cart', path: '/cart', x: 700, y: 160 },
  { id: 'checkout', path: '/checkout', x: 890, y: 240 },
  { id: 'help', path: '/help', x: 230, y: 378 },
  { id: 'account', path: '/account', x: 520, y: 390 },
  { id: 'orders', path: '/orders', x: 790, y: 378 },
];
export const PAGE_IX: Record<string, number> = Object.fromEntries(PAGES.map((p, i) => [p.id, i]));
export const ROADS: [string, string][] = [
  ['home', 'catalog'],
  ['catalog', 'product'],
  ['product', 'cart'],
  ['cart', 'checkout'],
  ['home', 'help'],
  ['catalog', 'help'],
  ['help', 'account'],
  ['product', 'account'],
  ['account', 'orders'],
  ['checkout', 'orders'],
];
export const MAP_W = 1000;
export const MAP_H = 460;
export const TILE_W = 128;
export const TILE_H = 88;

/** One page of the shop as a small screen: a header bar and a few content blocks. */
export function PageTile({
  x,
  y,
  s = 1,
  lit = 0,
  o = 1,
  kind = 0,
  tint = '#ffffff',
}: {
  x: number;
  y: number;
  s?: number;
  lit?: number;
  o?: number;
  kind?: number;
  tint?: string;
}) {
  if (o <= 0.004) return null;
  const w = TILE_W * s;
  const h = TILE_H * s;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const ink = lit > 0.5 ? 0.9 : 0.35 + 0.5 * lit;
  const b = (bx: number, by: number, bw: number, bh: number, key: string, op = 1) => (
    <rect key={key} x={x0 + bx * s} y={y0 + by * s} width={bw * s} height={bh * s} rx={2.5 * s} fill={tint} opacity={0.32 * ink * op} />
  );
  const blocks: ReactNode[] = [];
  if (kind % 3 === 0) {
    blocks.push(b(12, 24, 48, 34, 'a'), b(68, 24, 48, 34, 'b'), b(12, 64, 104, 8, 'c', 0.7), b(12, 76, 70, 6, 'd', 0.5));
  } else if (kind % 3 === 1) {
    for (let i = 0; i < 3; i++) blocks.push(b(12 + i * 36, 24, 30, 30, 'g' + i), b(12 + i * 36, 58, 30, 6, 'h' + i, 0.6));
    blocks.push(b(12, 70, 104, 8, 'r', 0.5));
  } else {
    blocks.push(b(12, 24, 104, 10, 'l1'), b(12, 40, 80, 8, 'l2', 0.7), b(12, 54, 92, 8, 'l3', 0.6), b(76, 68, 40, 12, 'btn', 1.4));
  }
  return (
    <g opacity={Math.min(1, o)}>
      {lit > 0 && <rect x={x0 - 10 * s} y={y0 - 10 * s} width={w + 20 * s} height={h + 20 * s} rx={16 * s} fill={tint} opacity={0.1 * lit} />}
      <rect x={x0} y={y0} width={w} height={h} rx={10 * s} fill="#101828" stroke={tint} strokeOpacity={0.25 + 0.65 * lit} strokeWidth={2.2} />
      <rect x={x0} y={y0} width={w} height={15 * s} rx={10 * s} fill={tint} opacity={0.1 + 0.25 * lit} />
      <circle cx={x0 + 10 * s} cy={y0 + 7.5 * s} r={2.6 * s} fill={tint} opacity={0.5 * ink} />
      <circle cx={x0 + 19 * s} cy={y0 + 7.5 * s} r={2.6 * s} fill={tint} opacity={0.5 * ink} />
      {blocks}
    </g>
  );
}

// ------------------------------------------------------------------ week ring

/** Monday at the top, clockwise; day 0 is Monday. */
export const ringAngle = (day: number, hour = 0): number => -90 + ((day + hour / 24) * 360) / 7;
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** The single production run of the example week: early Tuesday. The day means nothing. */
export const PROD_DAY = 1;
export const PROD_HOUR = 5;

/** The week ring: seven day sectors with names, optional 9 pm staging ticks and a production tick. */
export function WeekRing({
  cx,
  cy,
  r,
  o = 1,
  band = 46,
  labels = 1,
  prodTick = 1,
  stageTicks = [],
  life = 0,
  dayGlow = [],
  labelSize = 22,
}: {
  cx: number;
  cy: number;
  r: number;
  o?: number;
  band?: number;
  labels?: number;
  prodTick?: number;
  /** 0..1 for Mon..Fri 9 pm */
  stageTicks?: number[];
  life?: number;
  dayGlow?: number[];
  labelSize?: number;
}) {
  if (o <= 0.004) return null;
  const r0 = r - band;
  const shimmer = life;
  return (
    <g opacity={Math.min(1, o)}>
      <circle cx={cx} cy={cy} r={r + 18} fill="none" stroke="#ffffff" strokeOpacity={0.04} strokeWidth={30} />
      {DAYS.map((d, i) => {
        const a0 = ringAngle(i) + 0.8;
        const a1 = ringAngle(i + 1) - 0.8;
        const weekend = i >= 5;
        const g = dayGlow[i] ?? 0;
        return (
          <path
            key={d}
            d={arcBand(cx, cy, r0, r, a0, a1)}
            fill={weekend ? '#141b2c' : '#18223a'}
            stroke="#ffffff"
            strokeOpacity={0.1 + 0.25 * g}
            strokeWidth={1.5}
          />
        );
      })}
      {/* slow light moving round the band */}
      <path d={arcBand(cx, cy, r0, r, (shimmer * 6) % 360 - 90, (shimmer * 6) % 360 - 60)} fill="#ffffff" opacity={0.035} />
      {/* hour marks every 6 hours */}
      {Array.from({ length: 28 }, (_, k) => {
        if (k % 4 === 0) return null;
        const a = ringAngle(0, k * 6);
        const [x0, y0] = polar(cx, cy, r - 5, a);
        const [x1, y1] = polar(cx, cy, r - 11, a);
        return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={1.5} />;
      })}
      {labels > 0.004 &&
        DAYS.map((d, i) => {
          const [lx, ly] = polar(cx, cy, r - band / 2, ringAngle(i + 0.5));
          return (
            <text key={d} x={lx} y={ly + labelSize * 0.36} textAnchor="middle" fontSize={labelSize} fontWeight={600} fill={i >= 5 ? '#7b8aa6' : '#c3cee0'} fontFamily={UI} opacity={labels}>
              {d}
            </text>
          );
        })}
      {stageTicks.map((u, i) => {
        if (u <= 0.004) return null;
        const a = ringAngle(i, 21);
        const [x0, y0] = polar(cx, cy, r0 - 4, a);
        const [x1, y1] = polar(cx, cy, r + 4 + 10 * popS(u), a);
        const [gx, gy] = polar(cx, cy, r + 6, a);
        return (
          <g key={i} opacity={Math.min(1, u)}>
            <Glow x={gx} y={gy} r={22} color={K.stage} />
            <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={K.stageHi} strokeWidth={6} strokeLinecap="round" />
          </g>
        );
      })}
      {prodTick > 0.004 &&
        (() => {
          const a = ringAngle(PROD_DAY, PROD_HOUR);
          const [x0, y0] = polar(cx, cy, r0 - 4, a);
          const [x1, y1] = polar(cx, cy, r + 4 + 10 * popS(prodTick), a);
          const [gx, gy] = polar(cx, cy, r + 6, a);
          return (
            <g opacity={Math.min(1, prodTick)}>
              <Glow x={gx} y={gy} r={24} color={K.prod} />
              <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={K.prodHi} strokeWidth={6} strokeLinecap="round" />
            </g>
          );
        })()}
    </g>
  );
}

// ------------------------------------------------------------------ laptop

/** A laptop: screen (x, y, w, h is the screen) on a base. Children draw into the screen. */
export function Laptop({ x, y, w, h, o = 1, glow = 0, children }: { x: number; y: number; w: number; h: number; o?: number; glow?: number; children?: ReactNode }) {
  if (o <= 0.004) return null;
  const bez = 16;
  return (
    <g opacity={Math.min(1, o)}>
      {glow > 0 && <rect x={x - bez - 16} y={y - bez - 16} width={w + 2 * bez + 32} height={h + 2 * bez + 32} rx={34} fill={K.local} opacity={0.1 * glow} />}
      <rect x={x - bez} y={y - bez} width={w + 2 * bez} height={h + 2 * bez} rx={20} fill="#1b2233" stroke="#4a5670" strokeWidth={2} />
      <rect x={x} y={y} width={w} height={h} rx={6} fill="#0a101c" />
      <path
        d={`M${x - bez - 60},${y + h + bez + 4} L${x + w + bez + 60},${y + h + bez + 4} L${x + w + bez + 30},${y + h + bez + 26} L${x - bez - 30},${y + h + bez + 26} Z`}
        fill="#262f45"
        stroke="#4a5670"
        strokeWidth={2}
      />
      <rect x={x + w / 2 - 50} y={y + h + bez + 4} width={100} height={7} rx={3} fill="#151b2a" />
      {children}
    </g>
  );
}

/** A terminal window with a title bar; children are its lines. */
export function Terminal({ x, y, w, h, o = 1, live = 0, children }: { x: number; y: number; w: number; h: number; o?: number; live?: number; children?: ReactNode }) {
  if (o <= 0.004) return null;
  return (
    <g opacity={Math.min(1, o)}>
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#070b13" stroke={live > 0 ? K.ok : '#3a4560'} strokeOpacity={live > 0 ? 0.4 + 0.6 * live : 1} strokeWidth={2} />
      <rect x={x} y={y} width={w} height={30} rx={12} fill="#1a2233" />
      <rect x={x} y={y + 18} width={w} height={12} fill="#1a2233" />
      {['#f87171', '#fbbf24', '#34d399'].map((c, i) => (
        <circle key={c} cx={x + 20 + i * 18} cy={y + 15} r={5.5} fill={c} opacity={0.8} />
      ))}
      {children}
    </g>
  );
}

/** Text typed out: the first `u` fraction of the characters, with a caret while typing. */
export function typed(text: string, u: number): string {
  const n = Math.round(clamp01(u) * text.length);
  return text.slice(0, n);
}

/** A flip switch. */
export function Switch({ x, y, on, o = 1, color = K.ok }: { x: number; y: number; on: number; o?: number; color?: string }) {
  if (o <= 0.004) return null;
  const u = smooth(on);
  return (
    <g opacity={Math.min(1, o)}>
      <rect x={x} y={y - 16} width={58} height={32} rx={16} fill={u > 0.5 ? color : '#2a3349'} opacity={0.35 + 0.65 * Math.abs(u - 0.5) * 2} />
      <rect x={x} y={y - 16} width={58} height={32} rx={16} fill="none" stroke={u > 0.5 ? color : '#4a5670'} strokeWidth={2} />
      <circle cx={x + 16 + 26 * u} cy={y} r={12} fill="#ffffff" />
    </g>
  );
}

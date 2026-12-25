// Voices It Never Heard: the recurring cast.
//
// - the ring: a pale glowing band, seen at an angle, standing in the dark. Clips pass through it from left to right.
//   Its rim flashes mint when it calls a clip real and amber when it calls it fake. Its far inner wall is tiled with
//   swatches, one per voice maker it has met.
// - real clip: a smooth mint waveform ribbon
// - fake clip: an amber waveform ribbon with its maker's grain along both edges
// - swatch: a tile of one maker's grain on the ring's inner wall
// - dot grid: 100 dots; red ones are mistakes
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';

// ───────────────────────── palette ─────────────────────────

export const RING = '#e8eef2';
export const REAL = '#7fd6c1';
export const FAKE = '#f2a65a';
export const BAD = '#fb7185';
export const INK = '#eef3f8';
export const DIM = '#9aa9bd';
export const FONT = colors.font.ui;

// ───────────────────────── small math ─────────────────────────

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** progress of item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 2) => clamp(p * (n + spread) - i);
const mixCache = new Map<string, (u: number) => string>();
export function mix(a: string, b: string, u: number): string {
  const key = a + b;
  let f = mixCache.get(key);
  if (!f) {
    f = interpolateRgb(a, b);
    mixCache.set(key, f);
  }
  return f(clamp(u));
}
const f1 = (v: number) => v.toFixed(1);
type Pt = [number, number];

// ───────────────────────── text ─────────────────────────

export function Label({
  x,
  y,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  children: ReactNode;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={FONT}
      opacity={clamp(opacity)}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {children}
    </text>
  );
}

// ───────────────────────── makers' grain ─────────────────────────

export const MAKERS = 12;
/** every maker's grain is amber, each a slightly different shade */
const MAKER_TINT = ['#f2a65a', '#f7c47e', '#e88a48', '#f5b56b', '#ffd29a', '#e9975a', '#f0b070', '#fbbd77', '#e47f40', '#f8cb8c', '#ffb46a', '#eda065'];

/** One grain mark of maker m, centred on (x, y). Every mark is a stroke. */
export function markPath(m: number, x: number, y: number, s = 3.2): string {
  const c = (r: number) => `M${f1(x - r)},${f1(y)}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
  switch (((m % MAKERS) + MAKERS) % MAKERS) {
    case 0:
      return c(0.9);
    case 1:
      return `M${f1(x)},${f1(y - s)}V${f1(y + s)}`;
    case 2:
      return `M${f1(x - s)},${f1(y + s)}L${f1(x + s)},${f1(y - s)}`;
    case 3:
      return `M${f1(x - s)},${f1(y)}H${f1(x + s)}M${f1(x)},${f1(y - s)}V${f1(y + s)}`;
    case 4:
      return c(2.4);
    case 5:
      return `M${f1(x - s)},${f1(y + s * 0.5)}L${f1(x)},${f1(y - s * 0.6)}L${f1(x + s)},${f1(y + s * 0.5)}`;
    case 6:
      return `M${f1(x - s)},${f1(y)}H${f1(x + s)}`;
    case 7:
      return `M${f1(x - s)},${f1(y - s)}L${f1(x + s)},${f1(y + s)}M${f1(x - s)},${f1(y + s)}L${f1(x + s)},${f1(y - s)}`;
    case 8:
      return `M${f1(x - s * 0.7)},${f1(y - s * 0.7)}h${f1(s * 1.4)}v${f1(s * 1.4)}h${f1(-s * 1.4)}Z`;
    case 10:
      return `M${f1(x - s * 0.6)},${f1(y - s * 0.6)}h0.1M${f1(x + s * 0.6)},${f1(y + s * 0.6)}h0.1`;
    case 11:
      return `M${f1(x - s)},${f1(y)}q${f1(s * 0.5)},${f1(-s)} ${f1(s)},0t${f1(s)},0`;
    case 9:
    default:
      return `M${f1(x)},${f1(y - s)}L${f1(x + s)},${f1(y + s * 0.8)}L${f1(x - s)},${f1(y + s * 0.8)}Z`;
  }
}

/** Patterns, gradients and glows shared by the ring and the swatches. Render once per chapter. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      {Array.from({ length: MAKERS }, (_, m) => (
        <pattern key={m} id={`${id}-g${m}`} width={10} height={10} patternUnits="userSpaceOnUse">
          <rect width={10} height={10} fill={MAKER_TINT[m]} opacity={0.14 + 0.05 * (m % 4)} />
          <path d={markPath(m, 5, 5, 2.6)} fill="none" stroke={MAKER_TINT[m]} strokeWidth={1.5} strokeLinecap="round" />
        </pattern>
      ))}
      <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#2a3442" />
        <stop offset="0.55" stopColor="#151c27" />
        <stop offset="1" stopColor="#0b1018" />
      </linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={RING} stopOpacity={0.02} />
        <stop offset="0.45" stopColor={RING} stopOpacity={0.16} />
        <stop offset="0.7" stopColor={RING} stopOpacity={0.05} />
        <stop offset="1" stopColor={RING} stopOpacity={0.11} />
      </linearGradient>
      <radialGradient id={`${id}-halo`}>
        <stop offset="0" stopColor={RING} stopOpacity={0.09} />
        <stop offset="0.6" stopColor={RING} stopOpacity={0.03} />
        <stop offset="1" stopColor={RING} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-warm`}>
        <stop offset="0" stopColor={FAKE} stopOpacity={0.35} />
        <stop offset="1" stopColor={FAKE} stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/**
 * "More kinds": every slot its own maker, each a different colour and mark (pattern `${id}-k${k}`).
 * "More hours": the same three makers in one colour, stamped over and over (pattern `${id}-h${m}`, m = 0..2).
 */
export const KIND_TINT = ['#f2a65a', '#ffd166', '#ef7a6c', '#f7a8c4', '#c9a7f5', '#d8e27a', '#ffb98a'];
export const kindTint = (k: number) => KIND_TINT[k % KIND_TINT.length];
const HOUR_MARKS = [1, 6, 4];
export function KindsDefs({ id }: { id: string }) {
  return (
    <defs>
      {Array.from({ length: SLOTS }, (_, k) => (
        <pattern key={k} id={`${id}-k${k}`} width={10} height={10} patternUnits="userSpaceOnUse">
          <rect width={10} height={10} fill={kindTint(k)} opacity={0.22} />
          <path d={markPath(k % MAKERS, 5, 5, 2.8)} fill="none" stroke={kindTint(k)} strokeWidth={1.7} strokeLinecap="round" />
        </pattern>
      ))}
      {HOUR_MARKS.map((m, i) => (
        <pattern key={`h${i}`} id={`${id}-h${i}`} width={10} height={10} patternUnits="userSpaceOnUse">
          <rect width={10} height={10} fill={FAKE} opacity={0.2} />
          <path d={markPath(m, 5, 5, 2.6)} fill="none" stroke={FAKE} strokeWidth={1.5} strokeLinecap="round" />
        </pattern>
      ))}
    </defs>
  );
}

// ───────────────────────── the ring's geometry ─────────────────────────

export const RING_R = 200;
export const RING_L = 180;
export const THETA = (50 * Math.PI) / 180;
export const ROWS = 14;
export const COLS = 3;
export const SLOTS = ROWS * COLS;
const PHI_M = (10 * Math.PI) / 180;

export interface RingGeo {
  R: number;
  L: number;
  /** half-width of an edge ellipse */
  a: number;
  /** horizontal offset from the front edge to the back edge */
  d: number;
  /** x of the front edge's centre, so that the whole band is centred on 0 */
  X0: number;
  cs: number;
  sn: number;
}

/** The band: a short cylinder along the x axis, turned `theta` towards the viewer, drawn orthographically. */
export function ringGeo(theta = THETA, R = RING_R, L = RING_L): RingGeo {
  const cs = Math.cos(theta);
  const sn = Math.sin(theta);
  const d = L * cs;
  return { R, L, a: R * sn, d, X0: -d / 2, cs, sn };
}

/** A point on the band at angle phi round the axis (pi..2pi is the far half) and s along it (0 front, L back). */
export function bandPoint(g: RingGeo, phi: number, s: number): Pt {
  return [g.X0 + s * g.cs + g.R * Math.sin(phi) * g.sn, g.R * Math.cos(phi)];
}

export const rowPhi = (r: number) => Math.PI + PHI_M + (r / ROWS) * (Math.PI - 2 * PHI_M);

/** Slot k: row k / COLS from the top, column k % COLS from the front. */
export function slotQuad(g: RingGeo, k: number, inset = 1): Pt[] {
  const r = Math.floor(k / COLS);
  const c = k % COLS;
  const mr = 0.09 * inset;
  const mc = 0.1 * inset;
  const p0 = rowPhi(r + mr);
  const p1 = rowPhi(r + 1 - mr);
  const s0 = ((c + mc) / COLS) * g.L;
  const s1 = ((c + 1 - mc) / COLS) * g.L;
  return [bandPoint(g, p0, s0), bandPoint(g, p0, s1), bandPoint(g, p1, s1), bandPoint(g, p1, s0)];
}

export function slotCenter(g: RingGeo, k: number): Pt {
  const r = Math.floor(k / COLS);
  const c = k % COLS;
  return bandPoint(g, rowPhi(r + 0.5), ((c + 0.5) / COLS) * g.L);
}

/** Left end of a row of the wall, in ring-local coordinates (for labels beside a bay). */
export function rowLeft(g: RingGeo, r: number): Pt {
  return bandPoint(g, rowPhi(r), 0);
}

/** Every slot's outline, as one path: the empty wall's texture. */
export function slotsD(g: RingGeo): string {
  let d = '';
  for (let k = 0; k < SLOTS; k++) d += quadD(slotQuad(g, k));
  return d;
}

const quadD = (q: Pt[]) => `M${q.map((p) => `${f1(p[0])},${f1(p[1])}`).join('L')}Z`;

/** Half an ellipse from top to bottom: `side` -1 by the left, 1 by the right. */
function halfEllipse(cx: number, a: number, R: number, side: -1 | 1, reverse = false): string {
  const top = `${f1(cx)},${f1(-R)}`;
  const bot = `${f1(cx)},${f1(R)}`;
  // top→bottom by the left is anticlockwise on screen (sweep 0); by the right, clockwise (sweep 1)
  const sweep = side === 1 ? 1 : 0;
  return reverse ? `A${f1(a)},${R} 0 0,${1 - sweep} ${top}` : `A${f1(a)},${R} 0 0,${sweep} ${bot}`;
}

export function wallPath(g: RingGeo): string {
  const { X0, a, R, d } = g;
  return `M${f1(X0)},${-R}${halfEllipse(X0, a, R, -1)}L${f1(X0 + d)},${R}${halfEllipse(X0 + d, a, R, -1, true)}Z`;
}

export function glassPath(g: RingGeo): string {
  const { X0, a, R, d } = g;
  return `M${f1(X0)},${-R}${halfEllipse(X0, a, R, 1)}L${f1(X0 + d)},${R}${halfEllipse(X0 + d, a, R, 1, true)}Z`;
}

// ───────────────────────── swatches on the wall ─────────────────────────

export interface Tile {
  k: number;
  maker: number;
  /** 0..1 present */
  a: number;
  /** 0..1 glowing */
  lit?: number;
  /** 0..1 shown as an empty dark hollow where a swatch would be */
  hole?: number;
  /** 0..1 drawn faintly, as an outline that is barely there */
  ghost?: number;
  /** sliding from another slot: where it was, and how far it has come (0..1) */
  from?: number;
  move?: number;
  /** pushed off the wall by this much, in ring-local units */
  dx?: number;
  dy?: number;
  /** another pattern from the chapter's defs (e.g. 'k3' from KindsDefs), and its outline colour */
  pat?: string;
  tint?: string;
}

function tileQuad(g: RingGeo, t: Tile): Pt[] {
  let q = slotQuad(g, t.k);
  if (t.from !== undefined && t.move !== undefined && t.move < 1) {
    const a = slotQuad(g, t.from);
    const u = t.move;
    q = q.map((p, i) => [lerp(a[i][0], p[0], u), lerp(a[i][1], p[1], u)] as Pt);
  }
  if (t.dx || t.dy) q = q.map((p) => [p[0] + (t.dx ?? 0), p[1] + (t.dy ?? 0)] as Pt);
  return q;
}

function TileMark({ g, t, id }: { g: RingGeo; t: Tile; id: string }) {
  const out: ReactNode[] = [];
  const hq = quadD(slotQuad(g, t.k));
  const q = quadD(tileQuad(g, t));
  // "a maker it never met": an empty slot drawn as a bright dashed outline, never a dark tile
  if (t.hole && t.hole > 0.01) {
    out.push(
      <path key="h" d={hq} fill="none" stroke={INK} strokeWidth={1.8} strokeDasharray="4 3" opacity={0.9 * t.hole} />,
    );
  }
  // "not in training": a faint dark swatch, barely there
  if (t.ghost && t.ghost > 0.01) {
    out.push(
      <g key="g" opacity={t.ghost}>
        <path d={hq} fill={`url(#${id}-g${t.maker % MAKERS})`} opacity={0.35} />
        <path d={hq} fill="#05070a" opacity={0.55} stroke={FAKE} strokeOpacity={0.45} strokeWidth={1.2} />
      </g>,
    );
  }
  if (t.a > 0.01) {
    const lit = t.lit ?? 0;
    out.push(
      <path
        key="t"
        d={q}
        fill={t.pat ? `url(#${id}-${t.pat})` : `url(#${id}-g${t.maker % MAKERS})`}
        stroke={mix(t.tint ?? FAKE, '#fff4e6', lit)}
        strokeWidth={1 + lit * 1.4}
        opacity={t.a * (0.72 + 0.28 * lit)}
      />,
    );
    if (lit > 0.02) out.push(<path key="l" d={q} fill={FAKE} opacity={0.32 * lit * t.a} />);
  }
  return <>{out}</>;
}

// ───────────────────────── the ring ─────────────────────────

export interface RingProps {
  id: string;
  cx: number;
  cy: number;
  k?: number;
  theta?: number;
  tiles?: Tile[];
  /** 0..1 how brightly the rim flashes, and in what colour */
  flash?: number;
  flashColor?: string;
  opacity?: number;
  /** how far the band has drawn itself, 0..1 */
  draw?: number;
  /** clips and anything else that passes through, in stage coordinates */
  children?: ReactNode;
  /** marks on the band itself, in ring-local coordinates, drawn on top */
  front?: (g: RingGeo) => ReactNode;
  /** marks on the far wall, in ring-local coordinates, under the clips */
  back?: (g: RingGeo) => ReactNode;
}

export function Ring({
  id,
  cx,
  cy,
  k = 1,
  theta = THETA,
  tiles = [],
  flash = 0,
  flashColor = REAL,
  opacity = 1,
  draw = 1,
  children,
  front,
  back,
}: RingProps) {
  if (opacity <= 0.001) return <>{children}</>;
  const g = ringGeo(theta);
  const { X0, a, R, d } = g;
  const tf = `translate(${f1(cx)},${f1(cy)}) scale(${k.toFixed(3)})`;
  const rim = mix(RING, flashColor, flash);
  const circ = Math.PI * (3 * (a + R) - Math.sqrt((3 * a + R) * (a + 3 * R)));
  const dash = draw < 1 ? { strokeDasharray: `${circ}`, strokeDashoffset: circ * (1 - draw) } : {};
  const body = smooth(span(draw, 0.35, 1));
  return (
    <>
      <g transform={tf} opacity={opacity}>
        <ellipse cx={0} cy={0} rx={R * 1.45} ry={R * 1.25} fill={`url(#${id}-halo)`} opacity={body} />
        {flash > 0.01 && (
          <ellipse cx={0} cy={0} rx={a * 1.6} ry={R * 1.15} fill={flashColor} opacity={0.07 * flash} />
        )}
        <g opacity={body}>
          <path d={wallPath(g)} fill={`url(#${id}-wall)`} />
          <path d={slotsD(g)} fill="none" stroke={RING} strokeOpacity={0.09} strokeWidth={1} />
          {tiles.map((t) => (
            <TileMark key={t.k} g={g} t={t} id={id} />
          ))}
          {back?.(g)}
        </g>
        <ellipse cx={X0 + d} cy={0} rx={a} ry={R} fill="none" stroke={rim} strokeOpacity={0.5} strokeWidth={2} {...dash} />
      </g>
      {children}
      <g transform={tf} opacity={opacity}>
        <path d={glassPath(g)} fill={`url(#${id}-glass)`} opacity={body} />
        <path
          d={`M${f1(X0)},${-R}${halfEllipse(X0, a, R, 1)}`}
          fill="none"
          stroke={rim}
          strokeOpacity={0.12 + 0.3 * flash}
          strokeWidth={14 + 10 * flash}
          opacity={body}
        />
        <ellipse
          cx={X0}
          cy={0}
          rx={a}
          ry={R}
          fill="none"
          stroke={rim}
          strokeOpacity={0.1 + 0.32 * flash}
          strokeWidth={10 + 12 * flash}
          {...dash}
        />
        <ellipse cx={X0} cy={0} rx={a} ry={R} fill="none" stroke={rim} strokeWidth={3 + 1.5 * flash} {...dash} />
        <path
          d={`M${f1(X0 + d)},${-R}${halfEllipse(X0 + d, a, R, 1)}`}
          fill="none"
          stroke={rim}
          strokeOpacity={0.75}
          strokeWidth={2.2}
          opacity={body}
        />
        {front?.(g)}
      </g>
    </>
  );
}

/** A faint copy of the ring: just its two edges. */
export function RingGhost({
  cx,
  cy,
  k = 1,
  theta = THETA,
  opacity = 0.3,
  color = RING,
}: {
  cx: number;
  cy: number;
  k?: number;
  theta?: number;
  opacity?: number;
  color?: string;
}) {
  if (opacity <= 0.001) return null;
  const g = ringGeo(theta);
  return (
    <g transform={`translate(${f1(cx)},${f1(cy)}) scale(${k.toFixed(3)})`} opacity={opacity}>
      <path d={wallPath(g)} fill="#0b1018" opacity={0.85} />
      <ellipse cx={g.X0 + g.d} cy={0} rx={g.a} ry={g.R} fill="none" stroke={color} strokeWidth={1.6} />
      <ellipse cx={g.X0} cy={0} rx={g.a} ry={g.R} fill="none" stroke={color} strokeWidth={2.4} />
    </g>
  );
}

/** Where the verdict word sits over a ring. */
export const verdictY = (cy: number, k = 1) => cy - RING_R * k - 26;

// ───────────────────────── clips ─────────────────────────

const ENV_N = 72;
const envCache = new Map<number, number[]>();
/** A speech-like loudness envelope, 0..1, the same every time for a seed. */
export function envelope(seed: number): number[] {
  const hit = envCache.get(seed);
  if (hit) return hit;
  const rand = mulberry32(seed * 7919 + 13);
  const bumps = Array.from({ length: 4 }, () => ({ f: 1.5 + rand() * 3.5, p: rand() * 6.28, w: 0.4 + rand() * 0.6 }));
  const env: number[] = [];
  for (let i = 0; i < ENV_N; i++) {
    const u = i / (ENV_N - 1);
    let v = 0;
    for (const b of bumps) v += b.w * (0.5 + 0.5 * Math.sin(b.f * Math.PI * 2 * u + b.p));
    v /= bumps.reduce((s, b) => s + b.w, 0);
    env.push(Math.pow(Math.sin(Math.PI * u), 0.75) * (0.35 + 0.65 * v));
  }
  envCache.set(seed, env);
  return env;
}

/** Where a ribbon's grain marks sit (as the Ribbon draws them, fully drawn, without ripple). */
export function grainPoints(x: number, y: number, w: number, h: number, seed: number): Pt[] {
  const env = envelope(seed);
  const marks = Math.round(w / 11);
  const out: Pt[] = [];
  for (let j = 0; j < marks; j++) {
    const u = (j + 0.5) / marks;
    const i = Math.min(ENV_N - 1, Math.round(u * (ENV_N - 1)));
    if (env[i] < 0.08) continue;
    const px = x - w / 2 + (i / (ENV_N - 1)) * w;
    out.push([px, y - env[i] * h - 4], [px + 5, y + env[i] * h * 0.92 + 4]);
  }
  return out;
}

/** Wall fillings used in several chapters. */
export const VARIED: { k: number; maker: number }[] = Array.from({ length: SLOTS }, (_, k) => ({
  k,
  maker: (k * 7 + Math.floor(k / 3)) % MAKERS,
}));
/** the same few makers, stamped over and over */
export const REPEATED: { k: number; maker: number }[] = Array.from({ length: SLOTS }, (_, k) => ({ k, maker: k < SLOTS / 2 ? 1 : 6 }));

export interface RibbonProps {
  x: number;
  y: number;
  w?: number;
  h?: number;
  /** 'real', or the maker whose grain this fake carries */
  kind: 'real' | number;
  seed?: number;
  /** a steadily growing phase, so the wave inside keeps moving */
  phase?: number;
  opacity?: number;
  /** how much of the grain is showing, 0..1, sweeping in from the left */
  grain?: number;
  /** colour from mint (0) to amber (1); defaults from the kind */
  fake?: number;
  /** how bright the grain glows, 0..1 */
  grainGlow?: number;
  /** static smeared around it, 0..1 */
  noise?: number;
  /** a polished highlight running along it, 0..1 */
  sheen?: number;
  /** cut into pieces stitched back together, 0..1 */
  stitched?: number;
  /** drawn in, 0..1, from the left */
  draw?: number;
  /** a ripple running along the edge, 0..1 (the moment it turns) */
  ripple?: number;
}

export function Ribbon({
  x,
  y,
  w = 300,
  h = 62,
  kind,
  seed = 1,
  phase = 0,
  opacity = 1,
  grain,
  fake,
  grainGlow = 0,
  noise = 0,
  sheen = 0,
  stitched = 0,
  draw = 1,
  ripple = 0,
}: RibbonProps) {
  if (opacity <= 0.001 || draw <= 0.001) return null;
  const env = envelope(seed);
  const maker = kind === 'real' ? 0 : kind;
  const fk = fake ?? (kind === 'real' ? 0 : 1);
  const gr = grain ?? (kind === 'real' ? 0 : 1);
  const color = mix(REAL, FAKE, fk);
  const n = Math.max(2, Math.round(ENV_N * draw));
  const top: Pt[] = [];
  const bot: Pt[] = [];
  const mid: string[] = [];
  for (let i = 0; i < n; i++) {
    const u = i / (ENV_N - 1);
    const px = x - w / 2 + u * w;
    const rip = ripple > 0 ? 1 + 0.35 * Math.sin(u * 30 - ripple * 22) * Math.sin(Math.PI * ripple) : 1;
    const A = env[i] * h * rip;
    top.push([px, y - A]);
    bot.push([px, y + A * 0.92]);
    const c = A * 0.82 * Math.sin(u * 46 + phase * 5.2) * Math.cos(u * 7 - phase * 1.3);
    mid.push(`${f1(px)},${f1(y + c)}`);
  }
  const outline = `M${top.map((p) => `${f1(p[0])},${f1(p[1])}`).join('L')}L${bot
    .reverse()
    .map((p) => `${f1(p[0])},${f1(p[1])}`)
    .join('L')}Z`;
  bot.reverse();
  // grain: the maker's mark along both edges
  let grainD = '';
  const marks = Math.round(w / 11);
  if (gr > 0.01) {
    for (let j = 0; j < marks; j++) {
      const u = (j + 0.5) / marks;
      if (u > draw) break;
      if (stag(gr, j, marks, 6) <= 0.5) continue;
      const i = Math.min(ENV_N - 1, Math.round(u * (ENV_N - 1)));
      if (i >= n) break;
      const px = top[i][0];
      if (env[i] < 0.08) continue;
      grainD += markPath(maker, px, top[i][1] - 4, 2.8) + markPath(maker, px + 5, bot[i][1] + 4, 2.8);
    }
  }
  // static: speckles scattered around the ribbon
  let staticD = '';
  if (noise > 0.01) {
    const rand = mulberry32(seed * 31 + Math.floor(phase * 12));
    const count = Math.round(70 * noise);
    for (let j = 0; j < count; j++) {
      const u = rand();
      const px = x - w / 2 + u * w * draw;
      const py = y + (rand() - 0.5) * h * 2.6;
      staticD += `M${f1(px)},${f1(py)}h${f1(1.5 + rand() * 4)}`;
    }
  }
  // seams where the pieces were stitched
  let seamD = '';
  if (stitched > 0.01) {
    for (const u of [0.22, 0.41, 0.63, 0.8]) {
      const i = Math.round(u * (ENV_N - 1));
      if (i >= n) continue;
      const px = top[i][0];
      seamD += `M${f1(px)},${f1(top[i][1] - 10)}V${f1(bot[i][1] + 10)}`;
    }
  }
  return (
    <g opacity={clamp(opacity)}>
      <path d={outline} fill="none" stroke={color} strokeOpacity={0.16 + 0.2 * grainGlow} strokeWidth={9} strokeLinejoin="round" />
      <path d={outline} fill={color} fillOpacity={0.2} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <path d={`M${mid.join('L')}`} fill="none" stroke={mix(color, '#ffffff', 0.35)} strokeWidth={1.6} strokeOpacity={0.85} />
      {sheen > 0.01 && (
        <path d={`M${top.map((p) => `${f1(p[0])},${f1(p[1] + 3)}`).join('L')}`} fill="none" stroke="#ffffff" strokeWidth={2.4} opacity={0.75 * sheen} />
      )}
      {grainD && (
        <path
          d={grainD}
          fill="none"
          stroke={mix(FAKE, '#fff1dc', grainGlow)}
          strokeWidth={1.5 + grainGlow * 0.8}
          strokeLinecap="round"
          opacity={clamp(gr * 1.4)}
        />
      )}
      {staticD && <path d={staticD} stroke={DIM} strokeWidth={1.4} opacity={0.8 * noise} />}
      {seamD && <path d={seamD} stroke="#0a0d12" strokeWidth={5} opacity={stitched} />}
    </g>
  );
}

/** A flat swatch of maker m, centred on (x, y). */
export function Swatch({
  id,
  x,
  y,
  size = 70,
  maker,
  opacity = 1,
  lit = 0,
}: {
  id: string;
  x: number;
  y: number;
  size?: number;
  maker: number;
  opacity?: number;
  lit?: number;
}) {
  if (opacity <= 0.001) return null;
  const s = size / 2;
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <rect x={x - s - 8} y={y - s - 8} width={size + 16} height={size + 16} rx={6} fill={FAKE} opacity={0.18 * lit} />}
      <rect
        x={x - s}
        y={y - s}
        width={size}
        height={size}
        rx={3}
        fill={`url(#${id}-g${maker % MAKERS})`}
        stroke={mix(FAKE, '#fff4e6', lit)}
        strokeWidth={2}
      />
    </g>
  );
}

// ───────────────────────── clips passing through ─────────────────────────

export interface Pass {
  /** when the clip's middle crosses the ring */
  t: number;
  kind: 'real' | number;
  /** what the ring calls it; null leaves the ring dark */
  verdict: 'real' | 'fake' | null;
  /** the ring got it wrong */
  wrong?: boolean;
  seed?: number;
  y?: number;
  w?: number;
  h?: number;
  speed?: number;
  /** where it appears and where it is gone, stage x */
  from?: number;
  to?: number;
  noise?: number;
  sheen?: number;
  stitched?: number;
  /** flash the ring but don't show the word (for fast streams of clips) */
  quiet?: boolean;
}

export interface PassView {
  p: Pass;
  x: number;
  opacity: number;
}

export function passView(p: Pass, clock: number, ringX: number): PassView | null {
  const speed = p.speed ?? 330;
  const w = p.w ?? 300;
  const x = ringX + (clock - p.t) * speed;
  const from = p.from ?? 40 + w / 2;
  const to = p.to ?? 1240 - w / 2;
  if (x < from || x > to) return null;
  const opacity = Math.min(span(x, from, from + 160), 1 - span(x, to - 160, to));
  return opacity > 0.001 ? { p, x, opacity } : null;
}

const pulse = (dt: number) => (dt < -0.08 ? 0 : dt < 0.1 ? (dt + 0.08) / 0.18 : Math.exp(-(dt - 0.1) / 0.6));

export interface Verdict {
  amt: number;
  color: string;
  word: string;
  wrong: number;
  missed: number;
  /** opacity of the word: held while it matters, then a quick fade */
  tag: number;
}

const hold = (dt: number) => (dt < -0.06 ? 0 : dt < 0.06 ? (dt + 0.06) / 0.12 : dt < 1.1 ? 1 : Math.max(0, 1 - (dt - 1.1) / 0.2));

/** How the ring is lit by the clips that have just passed. */
export function verdictAt(passes: Pass[], clock: number): Verdict {
  let best: Verdict = { amt: 0, color: REAL, word: '', wrong: 0, missed: 0, tag: 0 };
  let latest = -Infinity;
  for (const p of passes) {
    const dt = clock - p.t;
    if (dt < -0.1 || dt > 4) continue;
    const u = pulse(dt);
    // a fake that slips through unflagged was called real: the ring flashes mint
    const said = p.verdict ?? (p.wrong ? 'real' : null);
    if (said !== null && u > best.amt) best = { ...best, amt: u, color: said === 'real' ? REAL : FAKE };
    // the word belongs to the most recent clip that has reached the ring
    if (!p.quiet && dt >= -0.06 && p.t > latest && said !== null) {
      latest = p.t;
      const h = hold(dt);
      best = { ...best, word: said, tag: h, wrong: p.wrong ? 1 : 0, missed: 0 };
    }
  }
  return best;
}

/**
 * The word over the ring. A right call is just the verdict ("real", "fake"). A mistake has exactly two names, coloured
 * by what the clip is and what it was called: "fake called real" (a missed fake) and "real called fake" (a false alarm).
 */
export function VerdictTag({ v, x, y, opacity = 1 }: { v: Verdict; x: number; y: number; opacity?: number }) {
  if (v.tag <= 0.001) return null;
  if (v.wrong || v.missed) {
    return <MistakeTag x={x} y={y} kind={v.word === 'fake' ? 'real called fake' : 'fake called real'} opacity={v.tag * opacity} />;
  }
  return (
    <Label x={x} y={y} size={34} color={v.word === 'real' ? REAL : FAKE} weight={700} opacity={v.tag * opacity}>
      {v.word}
    </Label>
  );
}

/** One of the book's two mistakes, written with its colours: the truth first, then what the ring called it. */
export function MistakeTag({
  x,
  y,
  kind,
  size = 34,
  anchor = 'middle',
  opacity = 1,
}: {
  x: number;
  y: number;
  kind: 'fake called real' | 'real called fake';
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
}) {
  const fakeFirst = kind === 'fake called real';
  return (
    <Label x={x} y={y} size={size} anchor={anchor} weight={700} opacity={opacity}>
      <tspan fill={fakeFirst ? FAKE : REAL}>{fakeFirst ? 'fake' : 'real'}</tspan>
      <tspan fill={INK} fontWeight={500}>
        {' called '}
      </tspan>
      <tspan fill={fakeFirst ? REAL : FAKE}>{fakeFirst ? 'real' : 'fake'}</tspan>
      <tspan fill={BAD}>{' ✗'}</tspan>
    </Label>
  );
}

/**
 * The cutoff's name, and under it the condition every error rate in the book is read at: "tuned on this set".
 * The same tag appears in chapter 1 and is struck out in chapter 4.
 */
export function CutoffTag({
  x,
  y,
  name = 1,
  tuned = 0,
  strike = 0,
  anchor = 'end',
}: {
  x: number;
  y: number;
  name?: number;
  tuned?: number;
  strike?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (name <= 0.001 && tuned <= 0.001) return null;
  // "tuned on this set" at 26px is about 205px wide
  const w = 205;
  const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
  return (
    <g>
      <Label x={x} y={y} size={30} anchor={anchor} opacity={name}>
        cutoff
      </Label>
      <Label x={x} y={y + 34} size={26} anchor={anchor} color={RING} weight={500} opacity={tuned * (1 - 0.45 * strike)}>
        tuned on this set
      </Label>
      {strike > 0.001 && (
        <line x1={x0 - 6} y1={y + 25} x2={x0 - 6 + (w + 12) * strike} y2={y + 25} stroke={BAD} strokeWidth={4} strokeLinecap="round" opacity={tuned} />
      )}
    </g>
  );
}

export function Passes({ passes, clock, ringX, phase }: { passes: Pass[]; clock: number; ringX: number; phase: number }) {
  return (
    <>
      {passes.map((p, i) => {
        const v = passView(p, clock, ringX);
        if (!v) return null;
        return (
          <Ribbon
            key={i}
            x={v.x}
            y={p.y ?? 0}
            w={p.w}
            h={p.h}
            kind={p.kind}
            seed={p.seed ?? i + 3}
            phase={phase + i * 0.37}
            opacity={v.opacity}
            noise={p.noise}
            sheen={p.sheen}
            stitched={p.stitched}
          />
        );
      })}
    </>
  );
}

// ───────────────────────── the dot grid ─────────────────────────

const circleD = (x: number, y: number, r: number) =>
  r <= 0.05 ? '' : `M${f1(x - r)},${f1(y)}a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0`;

/**
 * 100 dots, ten by ten from (x, y), read row by row. The first `red` are mistakes; up to `range` are the top of a
 * range, drawn as red rings.
 */
export function DotGrid({
  x,
  y,
  gap = 22,
  r = 7,
  shown = 1,
  red = 0,
  range = 0,
  opacity = 1,
}: {
  x: number;
  y: number;
  gap?: number;
  r?: number;
  shown?: number;
  red?: number;
  range?: number;
  opacity?: number;
}) {
  if (opacity <= 0.001 || shown <= 0.001) return null;
  let pale = '';
  let bad = '';
  let ring = '';
  for (let i = 0; i < 100; i++) {
    const u = stag(shown, i, 100, 14);
    if (u <= 0) continue;
    const cx = x + (i % 10) * gap;
    const cy = y + Math.floor(i / 10) * gap;
    const rr = r * smooth(u);
    if (i < Math.round(red)) bad += circleD(cx, cy, rr * 1.08);
    else if (i < Math.round(range)) ring += circleD(cx, cy, rr * 0.8);
    else pale += circleD(cx, cy, rr * 0.82);
  }
  return (
    <g opacity={opacity}>
      {pale && <path d={pale} fill={RING} fillOpacity={0.26} />}
      {ring && <path d={ring} fill={BAD} fillOpacity={0.18} stroke={BAD} strokeWidth={2} />}
      {bad && <path d={bad} fill={BAD} />}
    </g>
  );
}

/** Width of a dot grid with this gap. */
export const gridW = (gap = 22) => gap * 9;

// ───────────────────────── the sister's call ─────────────────────────

const PHONE_D =
  'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z';

/**
 * A thin phone handset, ringing: arcs pulse out to its right. `clock` drives the pulse, `ring` how strongly it rings.
 */
export function Handset({
  x,
  y,
  size = 96,
  opacity = 1,
  ring = 1,
  clock = 0,
  color = REAL,
}: {
  x: number;
  y: number;
  size?: number;
  opacity?: number;
  ring?: number;
  clock?: number;
  color?: string;
}) {
  if (opacity <= 0.001) return null;
  const k = size / 24;
  const shake = ring > 0.01 ? Math.sin(clock * 38) * 3 * ring * Math.max(0, Math.sin(clock * 3.1)) : 0;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={size * 0.95} fill={color} opacity={0.05} />
      <g transform={`translate(${f1(x)},${f1(y)}) rotate(${f1(shake)}) translate(${f1(-12 * k)},${f1(-12 * k)}) scale(${k.toFixed(3)})`}>
        <path d={PHONE_D} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={1.4} strokeLinejoin="round" />
      </g>
      {ring > 0.01 &&
        [0, 1, 2].map((i) => {
          const u = (clock * 0.9 + i / 3) % 1;
          const r = size * (0.62 + 0.75 * u);
          const a = 0.62;
          return (
            <path
              key={i}
              d={`M${f1(x + r * Math.cos(-a))},${f1(y + r * Math.sin(-a))}A${f1(r)},${f1(r)} 0 0,1 ${f1(x + r * Math.cos(a))},${f1(y + r * Math.sin(a))}`}
              fill="none"
              stroke={color}
              strokeWidth={3}
              strokeLinecap="round"
              opacity={ring * Math.sin(Math.PI * u) * 0.8}
            />
          );
        })}
    </g>
  );
}

// ───────────────────────── small parts on the band ─────────────────────────

/** A knob sitting on the ring's front edge at angle phi, turned to `turn` radians. */
export function Knob({ g, phi, turn, opacity = 1, blur = 0 }: { g: RingGeo; phi: number; turn: number; opacity?: number; blur?: number }) {
  if (opacity <= 0.001) return null;
  const [x, y] = bandPoint(g, phi, 0);
  const r = 17;
  return (
    <g opacity={opacity} transform={`translate(${f1(x)},${f1(y)})`}>
      <circle r={r + 6} fill={RING} opacity={0.08} />
      <circle r={r} fill="#111821" stroke={RING} strokeWidth={2.4} />
      {blur > 0.02 && <circle r={r - 5} fill="none" stroke={RING} strokeWidth={6} opacity={0.35 * blur} />}
      <line
        x1={0}
        y1={0}
        x2={Math.cos(turn) * (r - 3)}
        y2={Math.sin(turn) * (r - 3)}
        stroke={RING}
        strokeWidth={3}
        strokeLinecap="round"
        opacity={1 - 0.6 * blur}
      />
    </g>
  );
}

/** A horizontal cutoff bar across the ring's opening, in ring-local coordinates. */
export function CutoffBar({ g, y, draw = 1, opacity = 1, color = RING }: { g: RingGeo; y: number; draw?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.001 || draw <= 0.001) return null;
  // across the opening: from the back edge's left side to the front edge's right side at height y
  const half = (cx: number, side: number) => cx + side * g.a * Math.sqrt(Math.max(0, 1 - (y / g.R) ** 2));
  const x0 = half(g.X0 + g.d, -1) - 10;
  const x1 = half(g.X0, 1) + 10;
  const xe = lerp(x0, x1, draw);
  return (
    <g opacity={opacity}>
      <line x1={x0} y1={y} x2={xe} y2={y} stroke={color} strokeWidth={10} strokeOpacity={0.15} strokeLinecap="round" />
      <line x1={x0} y1={y} x2={xe} y2={y} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={lerp(x0, x1, 0.62 * draw)} cy={y} r={8} fill="#111821" stroke={color} strokeWidth={2.5} />
    </g>
  );
}

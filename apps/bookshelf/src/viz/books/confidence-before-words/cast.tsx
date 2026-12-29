// Confidence Before Words: the recurring cast.
// question = sky-blue pill · layer stack = slate slabs that light sky · marker = warm gold bead (the score)
// dial/rail = one track that is a half circle in chapter 1 and unrolls flat in chapters 2 and 3
// routes = human (red) · larger model (violet) · retrieval (amber) · local (green), in rail order, low score to high
// clues = alignment (sky) · convergence (pink) · learned (mint) · answer gate = slate bar that never opens
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const SKY = '#38bdf8';
export const SKY_LIT = '#bae6fd';
export const SLATE = '#94a3b8';
export const GOLD = '#fde68a';
export const GOLD_DEEP = '#f59e0b';
export const GATE = '#475569';
export const GREEN = '#4ade80';
export const AMBER = '#fbbf24';
export const VIOLET = '#a78bfa';
export const RED = '#f87171';
export const PINK = '#f0abfc';
export const MINT = '#6ee7b7';
export const SILVER = '#e2e8f0';
export const INK = '#eef2f8';
export const DIM = '#a3b3c9';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ───────────────────────────────────────────────────────────
export type Ease = (u: number) => number;
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased progress of a change that starts at `at` and lasts `dur` */
export const pr = (t: number, at: number, dur: number, e: Ease = ease.move) => e(clamp01((t - at) / dur));
/** comes in at `a`, goes out at `b` */
export const life = (t: number, a: number, b = Infinity, fin = 0.5, fout = 0.5) =>
  Math.min(pr(t, a, fin, ease.enter), 1 - pr(t, b, fout, ease.move));
/** progress of item i of n from one value p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** rough width of a run of text */
export const textW = (s: string, size: number) => s.length * size * 0.54;
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (p: number, sh: number) => (p >> sh) & 255;
  const c = (sh: number) => Math.round(lerp(ch(pa, sh), ch(pb, sh), clamp01(u)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

// ── text ──────────────────────────────────────────────────────────────────
export function Label({
  x, y, children, size = 28, color = INK, anchor = 'middle', weight = 600, opacity = 1, font = ui, rotate = 0,
}: {
  x: number; y: number; children: ReactNode; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end';
  weight?: number; opacity?: number; font?: string; rotate?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} fontWeight={weight} fontFamily={font}
      opacity={Math.min(1, opacity)} dominantBaseline="central"
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
    >
      {children}
    </text>
  );
}

// ── shared gradients ──────────────────────────────────────────────────────
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-slab`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#475569" />
        <stop offset="0.55" stopColor="#334155" />
        <stop offset="1" stopColor="#1e293b" />
      </linearGradient>
      <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#334155" />
        <stop offset="1" stopColor="#0f172a" />
      </linearGradient>
      <radialGradient id={`${id}-skyglow`}>
        <stop offset="0" stopColor={SKY} stopOpacity="0.55" />
        <stop offset="1" stopColor={SKY} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-goldglow`}>
        <stop offset="0" stopColor={GOLD} stopOpacity="0.7" />
        <stop offset="1" stopColor={GOLD} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-bead`} cx="0.38" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#fffbeb" />
        <stop offset="0.45" stopColor={GOLD} />
        <stop offset="1" stopColor={GOLD_DEEP} />
      </radialGradient>
      <radialGradient id={`${id}-vignette`} cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor="#38bdf8" stopOpacity="0.07" />
        <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
      </radialGradient>
      <pattern id={`${id}-hatch`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="14" height="14" fill="#334155" />
        <rect width="6" height="14" fill="#3e4c61" />
      </pattern>
    </defs>
  );
}

export function Backdrop({ id, cx = 640, cy = 300 }: { id: string; cx?: number; cy?: number }) {
  return <ellipse cx={cx} cy={cy} rx={640} ry={380} fill={`url(#${id}-vignette)`} />;
}

// ── the question ──────────────────────────────────────────────────────────
export const QUESTION = "what's the best restaurant";

export function QuestionPill({
  x, y, text = QUESTION, opacity = 1, size = 28, color = SKY, scale = 1, glow = 0,
}: { x: number; y: number; text?: string; opacity?: number; size?: number; color?: string; scale?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const w = textW(text, size) + 44;
  const h = size + 24;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${scale})`}>
      {glow > 0 && <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} rx={(h + 20) / 2} fill={color} opacity={0.18 * glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={color} fillOpacity={0.14} stroke={color} strokeWidth={2.5} />
      <text x={0} y={1} fontSize={size} fill={INK} textAnchor="middle" dominantBaseline="central" fontFamily={ui} fontWeight={600}>
        {text}
      </text>
    </g>
  );
}

// ── the layer stack ───────────────────────────────────────────────────────
export interface StackGeom {
  cx: number;
  top: number;
  n: number;
  pitch: number;
  w: number;
  dx: number;
  dy: number;
  th: number;
  /** extra gap opened between the early and the late half */
  split: number;
}
export const STACK: StackGeom = { cx: 640, top: 140, n: 10, pitch: 37, w: 260, dx: 36, dy: 17, th: 12, split: 0 };
export const slabY = (g: StackGeom, i: number) => g.top + i * g.pitch + (i >= g.n / 2 ? g.split / 2 : -g.split / 2);
const BARS = 12;
/** a deterministic flicker in 0..1 for bar j of slab i */
export const flicker = (i: number, j: number, t: number) =>
  0.5 + 0.5 * Math.sin(t * 3.1 + i * 1.3 + j * 2.17) * Math.cos(t * 1.7 + j * 0.61 + i * 0.9);

export function LayerStack({
  id, g, t, lit, act, finalGlow = 0, opacity = 1, rise = 1,
}: {
  id: string; g: StackGeom; t: number;
  /** how lit each slab is, 0..1 */
  lit: (i: number) => number;
  /** how strongly the activation bars show, 0..1 */
  act: number;
  finalGlow?: number;
  opacity?: number;
  /** 0..1: the stack assembling from the bottom up */
  rise?: number;
}) {
  if (opacity <= 0.01) return null;
  const out: ReactNode[] = [];
  const { cx, w, dx, dy, th, n } = g;
  for (let i = 0; i < n; i++) {
    const k = stag(rise, n - 1 - i, n, 3);
    if (k <= 0) continue;
    const y = slabY(g, i) + (1 - ease.enter(k)) * 40;
    const L = lit(i);
    const isFinal = i === n - 1;
    const F = isFinal ? finalGlow : 0;
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const top = `${x0},${y} ${x1},${y} ${x1 + dx},${y - dy} ${x0 + dx},${y - dy}`;
    const side = `${x1},${y} ${x1 + dx},${y - dy} ${x1 + dx},${y - dy + th} ${x1},${y + th}`;
    const bars: ReactNode[] = [];
    const amp = act * Math.max(L, F);
    if (amp > 0.02) {
      for (let j = 0; j < BARS; j++) {
        const u = (j + 0.5) / BARS;
        const bx = x0 + 14 + u * (w - 28) + dx * 0.5;
        const by = y - dy * 0.5;
        const v = flicker(i, j, t);
        const h = (5 + 20 * v) * amp * (isFinal ? 1.2 : 1);
        bars.push(
          <rect key={j} x={bx - 3.5} y={by - h} width={7} height={h} rx={2}
            fill={isFinal && F > 0 ? GOLD : SKY_LIT} opacity={0.55 + 0.45 * v} />,
        );
      }
    }
    out.push(
      <g key={i} opacity={k}>
        {(L > 0.05 || F > 0.05) && (
          <ellipse cx={cx + dx / 2} cy={y - dy / 2} rx={w * 0.75} ry={34}
            fill={`url(#${id}-${F > 0.05 ? 'goldglow' : 'skyglow'})`} opacity={Math.max(L * 0.7, F)} />
        )}
        <polygon points={side} fill="#0f172a" stroke={SLATE} strokeOpacity={0.35} strokeWidth={1} />
        <rect x={x0} y={y} width={w} height={th} fill={`url(#${id}-front)`} stroke={SLATE} strokeOpacity={0.35} strokeWidth={1} />
        <polygon points={top} fill={`url(#${id}-slab)`} stroke={SLATE} strokeOpacity={0.55 + 0.4 * L} strokeWidth={1.2} />
        {L > 0.02 && <polygon points={top} fill={SKY} opacity={0.32 * L} />}
        {F > 0.02 && <polygon points={top} fill={GOLD} opacity={0.22 * F} />}
        <line x1={x0} y1={y} x2={x1} y2={y} stroke={F > 0.05 ? GOLD : SKY_LIT} strokeWidth={1.6} opacity={0.25 + 0.6 * Math.max(L, F)} />
        {bars}
      </g>,
    );
  }
  return <g opacity={opacity}>{out}</g>;
}

// ── the marker ────────────────────────────────────────────────────────────
export function Marker({ id, x, y, r = 14, opacity = 1, pulse = 0 }: { id: string; x: number; y: number; r?: number; opacity?: number; pulse?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * (2.6 + 0.5 * pulse)} fill={`url(#${id}-goldglow)`} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-bead)`} stroke="#fffbeb" strokeWidth={1.5} />
    </g>
  );
}

// ── the dial that unrolls into a rail ─────────────────────────────────────
export interface TrackGeom {
  /** 0 = half-circle dial, 1 = flat rail */
  m: number;
  dcx: number;
  dcy: number;
  r: number;
  x0: number;
  x1: number;
  ry: number;
}
export const RAIL = { x0: 140, x1: 1140, ry: 290 };
export const DIAL = { dcx: 640, dcy: 410, r: 190 };
export const trackPt = (g: TrackGeom, u: number): [number, number] => {
  const a = Math.PI * (1 - u);
  const dx = g.dcx + g.r * Math.cos(a);
  const dy = g.dcy - g.r * Math.sin(a);
  return [lerp(dx, lerp(g.x0, g.x1, u), g.m), lerp(dy, g.ry, g.m)];
};
/** the direction pointing away from the track's inside (up on the rail, outward on the dial) */
export const trackNormal = (g: TrackGeom, u: number): [number, number] => {
  const a = Math.PI * (1 - u);
  const nx = Math.cos(a) * (1 - g.m);
  const ny = -Math.sin(a) * (1 - g.m) - g.m;
  const l = Math.hypot(nx, ny) || 1;
  return [nx / l, ny / l];
};
export const trackPath = (g: TrackGeom, a: number, b: number, steps = 40) => {
  let d = '';
  for (let s = 0; s <= steps; s++) {
    const [x, y] = trackPt(g, lerp(a, b, s / steps));
    d += `${s ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return d;
};

export interface Band {
  lo: number;
  hi: number;
  color: string;
  /** 0..1 */
  o: number;
}

export function Track({ g, bands = [], width = 22, opacity = 1, glow = 0 }: { g: TrackGeom; bands?: Band[]; width?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <path d={trackPath(g, 0, 1)} fill="none" stroke={GOLD} strokeWidth={width + 18} strokeLinecap="round" opacity={0.16 * glow} />}
      <path d={trackPath(g, 0, 1)} fill="none" stroke="#1e293b" strokeWidth={width + 6} strokeLinecap="round" />
      <path d={trackPath(g, 0, 1)} fill="none" stroke="#334155" strokeWidth={width} strokeLinecap="round" />
      {bands.map((b, i) =>
        b.o > 0.01 ? (
          <g key={i}>
            <path d={trackPath(g, b.lo, b.hi, 16)} fill="none" stroke={b.color} strokeWidth={width + 14} opacity={0.14 * b.o} />
            <path d={trackPath(g, b.lo, b.hi, 16)} fill="none" stroke={b.color} strokeWidth={width} opacity={0.85 * b.o} />
          </g>
        ) : null,
      )}
      <path d={trackPath(g, 0, 1)} fill="none" stroke="#ffffff" strokeWidth={1.5} opacity={0.18} transform="translate(0,-6)" />
    </g>
  );
}

/** a tick across the track at score u, with its number outside */
export function Tick({ g, u, label, opacity = 1, size = 26, color = INK, len = 22, labelSide = -1 }: {
  g: TrackGeom; u: number; label?: string; opacity?: number; size?: number; color?: string; len?: number;
  /** -1 puts the number on the inside (below a rail), +1 outside (above it) */
  labelSide?: number;
}) {
  if (opacity <= 0.01) return null;
  const [x, y] = trackPt(g, u);
  const [nx, ny] = trackNormal(g, u);
  const d = labelSide * (len + size * 0.75);
  return (
    <g opacity={opacity}>
      <line x1={x - nx * len} y1={y - ny * len} x2={x + nx * len} y2={y + ny * len} stroke={color} strokeWidth={3} strokeLinecap="round" />
      {label && <Label x={x + nx * d} y={y + ny * d} size={size} color={color} weight={600}>{label}</Label>}
    </g>
  );
}

// ── the answer gate ───────────────────────────────────────────────────────
export const GATE_Y = 562;
export function Gate({ id, opacity = 1, x0 = 80, x1 = 1200, y = GATE_Y, shake = 0, note = 0 }: {
  id: string; opacity?: number; x0?: number; x1?: number; y?: number; shake?: number;
  /** 0..1: the words "still closed" beside "answer" */
  note?: number;
}) {
  if (opacity <= 0.01) return null;
  const h = 34;
  const cx = (x0 + x1) / 2;
  const sx = Math.sin(shake * Math.PI * 6) * 5 * (1 - shake);
  const word = 'answer';
  const wW = textW(word, 24);
  return (
    <g opacity={opacity} transform={`translate(${sx} 0)`}>
      <rect x={x0} y={y - h / 2} width={x1 - x0} height={h} rx={8} fill={`url(#${id}-hatch)`} stroke={GATE} strokeWidth={2} />
      <rect x={cx - wW / 2 - 50 - note * 80} y={y - 15} width={wW + 70 + note * 160} height={30} rx={15} fill="#0f172a" stroke={SLATE} strokeOpacity={0.6} />
      <Padlock x={cx - wW / 2 - 26 - note * 80} y={y} s={0.8} color={SLATE} />
      <Label x={cx - 8 - note * 80} y={y + 1} size={22} color={SLATE} weight={700}>{word}</Label>
      <Label x={cx + wW / 2 + 6 - note * 80} y={y + 1} size={22} color={INK} weight={600} anchor="start" opacity={note}>still closed</Label>
    </g>
  );
}

// ── small icons ───────────────────────────────────────────────────────────
export function Padlock({ x, y, s = 1, color = INK, open = 0, opacity = 1 }: { x: number; y: number; s?: number; color?: string; open?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d={`M-8,-2 V-10 A8,8 0 0 1 8,-10 V${-2 - open * 10}`} fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
      <rect x={-12} y={-3} width={24} height={18} rx={4} fill={color} />
      <circle cx={0} cy={5} r={2.6} fill="#0f172a" />
    </g>
  );
}

export function PersonIcon({ x, y, s = 1, color = INK }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      <circle cx={0} cy={-7} r={6} />
      <path d="M-11,11 C-11,1 -6,-1 0,-1 C6,-1 11,1 11,11 Z" />
    </g>
  );
}

export function PageIcon({ x, y, s = 1, color = INK }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-9,-12 H4 L10,-6 V12 H-9 Z" fill="none" stroke={color} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M-5,-3 H6 M-5,2 H6 M-5,7 H3" stroke={color} strokeWidth={2} />
    </g>
  );
}

export function ChipIcon({ x, y, s = 1, color = INK }: { x: number; y: number; s?: number; color?: string }) {
  const pins = [-6, 0, 6];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={color} strokeWidth={2.2} fill="none">
      <rect x={-9} y={-9} width={18} height={18} rx={3} />
      <rect x={-4} y={-4} width={8} height={8} rx={1} fill={color} stroke="none" />
      {pins.map((p) => (
        <g key={p}>
          <line x1={p} y1={-9} x2={p} y2={-13} />
          <line x1={p} y1={9} x2={p} y2={13} />
          <line x1={-9} y1={p} x2={-13} y2={p} />
          <line x1={9} y1={p} x2={13} y2={p} />
        </g>
      ))}
    </g>
  );
}

// ── the four routes, in rail order (low score on the left) ────────────────
export interface Route {
  key: 'human' | 'large' | 'rag' | 'local';
  name: string;
  color: string;
  lo: number;
  hi: number;
  /** chip centre and size */
  x: number;
  w: number;
  h: number;
}
export const CHIP_Y = 432;
export const ROUTES: Route[] = [
  { key: 'human', name: 'Human review', color: RED, lo: 0, hi: 0.35, x: 205, w: 236, h: 82 },
  { key: 'large', name: 'Larger model', color: VIOLET, lo: 0.35, hi: 0.55, x: 500, w: 272, h: 104 },
  { key: 'rag', name: 'Retrieval (RAG)', color: AMBER, lo: 0.55, hi: 0.75, x: 795, w: 236, h: 82 },
  { key: 'local', name: 'Local model', color: GREEN, lo: 0.75, hi: 1, x: 1075, w: 236, h: 82 },
];
export const THRESHOLDS = [0.35, 0.55, 0.75];
/** which route a score goes to: each band includes its lower edge */
export const routeOf = (c: number) => (c >= 0.75 ? 3 : c >= 0.55 ? 2 : c >= 0.35 ? 1 : 0);

export function RouteChip({ r, appear = 1, lit = 0, y = CHIP_Y, dx = 0 }: { r: Route; appear?: number; lit?: number; y?: number; dx?: number }) {
  if (appear <= 0.01) return null;
  const x = r.x + dx;
  const { w, h, color } = r;
  const iconY = y - h / 2 + (r.key === 'large' ? 30 : 24);
  const textY = y + h / 2 - (r.key === 'large' ? 28 : 22);
  const iconColor = lit > 0.5 ? INK : color;
  return (
    <g opacity={appear} transform={`translate(0 ${(1 - appear) * 14})`}>
      {lit > 0.01 && <rect x={x - w / 2 - 12} y={y - h / 2 - 12} width={w + 24} height={h + 24} rx={24} fill={color} opacity={0.16 * lit} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={16} fill="#0f172a" stroke={color} strokeWidth={2.5} strokeOpacity={0.45 + 0.55 * lit} />
      {lit > 0.01 && <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={16} fill={color} opacity={0.26 * lit} />}
      {r.key === 'human' && <PersonIcon x={x} y={iconY} s={0.95} color={iconColor} />}
      {r.key === 'rag' && <PageIcon x={x} y={iconY} s={0.95} color={iconColor} />}
      {r.key === 'local' && <ChipIcon x={x} y={iconY} s={0.85} color={iconColor} />}
      {r.key === 'large' && <ChipIcon x={x} y={iconY} s={1.3} color={iconColor} />}
      <Label x={x} y={textY} size={26} color={lit > 0.5 ? INK : mix('#a3b3c9', '#eef2f8', lit)} weight={700}>{r.name}</Label>
    </g>
  );
}

// ── the three clues as small instruments ──────────────────────────────────
export function AlignMini({ x, y, r = 40, a1 = 15, a2 = 75, opacity = 1 }: { x: number; y: number; r?: number; a1?: number; a2?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const tip = (a: number, k: number): [number, number] => [x + Math.cos((a * Math.PI) / 180) * r * k, y - Math.sin((a * Math.PI) / 180) * r * k];
  const [ax, ay] = tip(a1, 0.8);
  const [bx, by] = tip(a2, 0.8);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={SKY} fillOpacity={0.08} stroke={SKY} strokeWidth={2} />
      <line x1={x} y1={y} x2={ax} y2={ay} stroke={SKY} strokeWidth={4} strokeLinecap="round" />
      <line x1={x} y1={y} x2={bx} y2={by} stroke={SILVER} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

export function ConvMini({ x, y, r = 40, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const dots: ReactNode[] = [];
  for (let row = 0; row < 5; row++) {
    const spread = lerp(0.85, 0.15, row / 4) * r;
    for (let k = 0; k < 5; k++) {
      dots.push(<circle key={`${row}-${k}`} cx={x + lerp(-spread, spread, k / 4)} cy={y - r * 0.7 + row * r * 0.35} r={r * 0.07} fill={PINK} />);
    }
  }
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={PINK} fillOpacity={0.08} stroke={PINK} strokeWidth={2} />
      {dots}
    </g>
  );
}

export function NetMini({ x, y, r = 40, opacity = 1, fill = 1 }: { x: number; y: number; r?: number; opacity?: number; fill?: number }) {
  if (opacity <= 0.01) return null;
  const cols = [4, 3, 2, 1];
  const pts = cols.map((n, c) => Array.from({ length: n }, (_, k) => [x + lerp(-0.55, 0.55, c / 3) * r, y + (k - (n - 1) / 2) * r * 0.36] as [number, number]));
  const lines: ReactNode[] = [];
  for (let c = 0; c < 3; c++)
    for (const a of pts[c])
      for (const b of pts[c + 1]) lines.push(<line key={`${c}-${a[1]}-${b[1]}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={MINT} strokeWidth={1} opacity={0.5} />);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={MINT} fillOpacity={0.08} stroke={MINT} strokeWidth={2} />
      {lines}
      {pts.flat().map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r={r * (i === 9 ? 0.12 : 0.075)} fill={i === 9 ? (fill > 0.5 ? MINT : '#0f172a') : MINT} stroke={MINT} strokeWidth={1.2} />
      ))}
    </g>
  );
}

/** a dashed empty slot with a question mark */
export function EmptySlot({ x, y, w, h, opacity = 1, color = DIM, q = true, size = 40 }: { x: number; y: number; w: number; h: number; opacity?: number; color?: string; q?: boolean; size?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12} fill="none" stroke={color} strokeWidth={2.5} strokeDasharray="9 7" />
      {q && <Label x={x} y={y + 2} size={size} color={color} weight={700}>?</Label>}
    </g>
  );
}

/** a red diagonal strike drawn across a word, 0..1 */
export function Strike({ x0, y0, x1, y1, p, color = RED }: { x0: number; y0: number; x1: number; y1: number; p: number; color?: string }) {
  if (p <= 0.01) return null;
  return <line x1={x0} y1={y0} x2={lerp(x0, x1, p)} y2={lerp(y0, y1, p)} stroke={color} strokeWidth={5} strokeLinecap="round" />;
}

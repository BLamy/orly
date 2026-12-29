// Search the Claim, Keep the Source: the recurring cast. The white paper page with grey lines and a DOI tag, the claim
// card (blue header strip, dark-blue glass body), the blue tether that runs from a card back to its paper, the amber
// evidence marker, the green tick and the red cross, and a few small marks (magnifier, padlock, flag, chips).
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, ease, mulberry32 } from '../../core';
import type { ChannelRef, Timeline } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const TEXT = colors.TEXT;
export const MUTED = '#a3b1c6';
export const BLUE = '#3b82f6'; // claim cards, tethers
export const BLUE_DEEP = '#2563eb'; // the card's header strip
export const BLUE_LIT = '#93c5fd'; // words about cards
export const AMBER = '#f59e0b'; // evidence
export const AMBER_LIT = '#fcd34d';
export const GOOD = '#22c55e'; // accepted, right
export const BAD = '#f05a5a'; // rejected, contradicted, wrong
export const GREY = '#7c879a';
export const VIOLET = '#a78bfa'; // the living taxonomy
export const PAPER = '#eef1f6';
export const INK = '#aab3c2'; // the grey text lines on a page
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ───────────────────────── small maths ─────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};
/** one item's share of a staggered 0→1 progress: item i of n, with `spread` items moving at once */
export const stag = (p: number, i: number, n: number, spread = 3) => clamp01(p * (n + spread) / spread - i / spread);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp01(u));
/** rough width of a run of text */
export const textW = (s: string, size: number, isMono = false) => s.length * size * (isMono ? 0.6 : 0.56);

/** One 0→1 channel per beat, all on the chapter's timeline, so the editor and the scrubber see them. */
export function beats(tl: Timeline) {
  return {
    /** rises to 1 at `at` */
    up(name: string, at: number, dur = 0.6, e = ease.enter): ChannelRef<number> {
      const c = tl.channel(name, 0);
      tl.tween(c, 1, { at, dur, ease: e });
      return c;
    },
    /** rises at `at`, falls at `out` */
    life(name: string, at: number, out: number, din = 0.5, dout = 0.5): ChannelRef<number> {
      const c = tl.channel(name, 0);
      tl.tween(c, 1, { at, dur: din, ease: ease.enter });
      tl.tween(c, 0, { at: out, dur: dout, ease: ease.move });
      return c;
    },
  };
}

// ───────────────────────── text ─────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  italic = false,
  halo = true,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  font?: string;
  italic?: boolean;
  halo?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      stroke={halo ? 'rgba(6,9,16,0.88)' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** the small readable tag that says a value is made up */
export function Tag({ x, y, text = 'an example', opacity = 1, anchor = 'start' }: { x: number; y: number; text?: string; opacity?: number; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <Txt x={x} y={y} size={22} weight={500} italic color={MUTED} opacity={opacity} anchor={anchor}>
      {text}
    </Txt>
  );
}

/** a rounded chip with a word on it; x is its left edge unless anchor says otherwise */
export function Chip({
  x,
  y,
  text,
  size = 22,
  fill = 'rgba(59,130,246,0.18)',
  stroke = BLUE,
  color = TEXT,
  anchor = 'start',
  isMono = false,
  opacity = 1,
  weight = 600,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  fill?: string;
  stroke?: string;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  isMono?: boolean;
  opacity?: number;
  weight?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = textW(text, size, isMono) + size * 1.1;
  const h = size * 1.6;
  const left = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={left} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={stroke} strokeWidth={2} />
      <text x={left + w / 2} y={y + size * 0.35} fontSize={size} fontFamily={isMono ? mono : ui} fontWeight={weight} fill={color} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}
export const chipW = (text: string, size = 22, isMono = false) => textW(text, size, isMono) + size * 1.1;

// ───────────────────────── gradients, once per chapter ─────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.6" stopColor={PAPER} />
        <stop offset="1" stopColor="#d9dfe8" />
      </linearGradient>
      <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0" stopColor="#1b3265" />
        <stop offset="1" stopColor="#0c1730" />
      </linearGradient>
      <linearGradient id={`${uid}-cardRed`} x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0" stopColor="#4a1a22" />
        <stop offset="1" stopColor="#220b10" />
      </linearGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.14" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-blueGlow`}>
        <stop offset="0" stopColor={BLUE} stopOpacity="0.45" />
        <stop offset="0.5" stopColor={BLUE} stopOpacity="0.12" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-amberGlow`}>
        <stop offset="0" stopColor={AMBER} stopOpacity="0.55" />
        <stop offset="0.5" stopColor={AMBER} stopOpacity="0.16" />
        <stop offset="1" stopColor={AMBER} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** a soft round glow, from a radial gradient */
export function Glow({ uid, x, y, r, kind = 'glow', opacity = 1 }: { uid: string; x: number; y: number; r: number; kind?: 'glow' | 'blueGlow' | 'amberGlow'; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${kind})`} opacity={Math.min(1, opacity)} />;
}

// ───────────────────────── the paper ─────────────────────────
const LINE_RAND = mulberry32(4242);
/** widths of a page's grey text lines (0 = paragraph gap), the same page every time */
export const PAGE_LINES: number[] = Array.from({ length: 64 }, (_, i) => {
  const r = LINE_RAND();
  if (i % 9 === 8) return 0;
  if (i % 9 === 7) return 0.35 + r * 0.3;
  return 0.82 + r * 0.18;
});

/** The page itself: shadow, white-to-grey body, folded corner. Local box (0,0)-(w,h); children are drawn on it. */
export function PageBody({ uid, w, h, children, fold = true }: { uid: string; w: number; h: number; children?: ReactNode; fold?: boolean }) {
  const f = Math.min(w, h) * 0.12;
  const outline = fold ? `M0,0 H${w - f} L${w},${f} V${h} H0 Z` : `M0,0 H${w} V${h} H0 Z`;
  return (
    <g>
      <path d={outline} transform={`translate(${w * 0.025},${h * 0.025})`} fill="#000" opacity={0.35} />
      <path d={outline} fill={`url(#${uid}-paper)`} stroke="#ffffff" strokeOpacity={0.9} strokeWidth={1.5} />
      {children}
      {fold && <path d={`M${w - f},0 V${f} H${w} Z`} fill="#c9d1dd" />}
    </g>
  );
}

/** A whole small page: body plus grey lines (and an optional amber line). x,y is its top-left. */
export function Page({
  uid,
  x,
  y,
  w,
  opacity = 1,
  amberRow = -1,
  amber = 0,
  rotate = 0,
  lines = 9,
  seed = 0,
  label,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  opacity?: number;
  amberRow?: number;
  amber?: number;
  rotate?: number;
  lines?: number;
  seed?: number;
  label?: string;
}) {
  if (opacity <= 0.01) return null;
  const h = w * 1.3;
  const m = w * 0.13;
  const pitch = (h - m * 2.2) / (lines + 1);
  const th = Math.max(1.5, pitch * 0.38);
  return (
    <g transform={`translate(${x},${y}) rotate(${rotate},${w / 2},${h / 2})`} opacity={Math.min(1, opacity)}>
      <PageBody uid={uid} w={w} h={h}>
        <rect x={m} y={m} width={(w - m * 2) * 0.62} height={th * 1.5} rx={th * 0.5} fill="#6b7686" />
        {Array.from({ length: lines }, (_, i) => {
          const lw = PAGE_LINES[(i + seed * 7) % PAGE_LINES.length] || 0.5;
          const ly = m + pitch * (i + 1.4);
          const isAmber = i === amberRow && amber > 0;
          return (
            <g key={i}>
              {isAmber && <rect x={m - 3} y={ly - th * 0.9} width={(w - m * 2) * 0.9 + 6} height={th * 2.8} rx={3} fill={AMBER} opacity={amber} />}
              <rect x={m} y={ly} width={(w - m * 2) * lw} height={th} rx={th / 2} fill={isAmber ? '#5b3a06' : INK} />
            </g>
          );
        })}
        {label && (
          <text x={w / 2} y={h - m * 0.7} fontSize={Math.max(20, w * 0.2)} fontFamily={ui} fontWeight={800} fill="#334155" textAnchor="middle">
            {label}
          </text>
        )}
      </PageBody>
    </g>
  );
}

// ───────────────────────── the claim card ─────────────────────────
/** Rounded card with the blue header strip. x,y is the top-left. `red` (0..1) turns it into a rejected card, `grey` greys it out. */
export function Card({
  uid,
  x,
  y,
  w,
  h,
  opacity = 1,
  red = 0,
  grey = 0,
  lift = 0,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  red?: number;
  grey?: number;
  lift?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const r = Math.min(16, h * 0.22, w * 0.12);
  const strip = r;
  const edge = mix(mix(BLUE, BAD, red), '#5b6576', grey);
  const head = mix(mix(BLUE_DEEP, BAD, red), '#4b5563', grey);
  return (
    <g opacity={Math.min(1, opacity)}>
      {lift > 0 && <rect x={x + 6} y={y + 10 + lift * 6} width={w} height={h} rx={r} fill="#000" opacity={0.35 * lift} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-card)`} />
      {red > 0.01 && <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-cardRed)`} opacity={red} />}
      {grey > 0.01 && <rect x={x} y={y} width={w} height={h} rx={r} fill="#1c212b" opacity={grey} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-sheen)`} />
      <path d={`M${x},${y + strip} V${y + r} A${r},${r} 0 0 1 ${x + r},${y} H${x + w - r} A${r},${r} 0 0 1 ${x + w},${y + r} V${y + strip} Z`} fill={head} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={edge} strokeWidth={2} />
      {children}
    </g>
  );
}

// ───────────────────────── the tether ─────────────────────────
export function cubicPoint(p: number[], t: number): [number, number] {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = p;
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3];
}
export function tetherCurve(x1: number, y1: number, x2: number, y2: number, bend = 0.45): number[] {
  const dx = x2 - x1;
  return [x1, y1, x1 + dx * bend, y1, x2 - dx * bend, y2, x2, y2];
}

/** The blue thread from a claim (x1,y1) back to its evidence (x2,y2). p draws it on; `pulse` (0..1, or <0 for none)
 *  is a bead of light running along it; `flow` slides a faint dash pattern so it is never quite still. */
export function Tether({
  x1,
  y1,
  x2,
  y2,
  p = 1,
  opacity = 1,
  pulse = -1,
  flow = 0,
  color = BLUE,
  width = 3,
  bend = 0.45,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  p?: number;
  opacity?: number;
  pulse?: number;
  flow?: number;
  color?: string;
  width?: number;
  bend?: number;
}) {
  if (opacity <= 0.01 || p <= 0.001) return null;
  const c = tetherCurve(x1, y1, x2, y2, bend);
  const d = `M${c[0]},${c[1]} C${c[2]},${c[3]} ${c[4]},${c[5]} ${c[6]},${c[7]}`;
  const [px, py] = pulse >= 0 && pulse <= 1 ? cubicPoint(c, pulse) : [0, 0];
  const [ex, ey] = cubicPoint(c, Math.min(1, p));
  return (
    <g opacity={Math.min(1, opacity)}>
      <path d={d} fill="none" stroke={color} strokeWidth={width * 3.2} strokeOpacity={0.16} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 2`} />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 2`} />
      {p >= 0.999 && (
        <path d={d} fill="none" stroke="#dbeafe" strokeWidth={width * 0.5} strokeOpacity={0.45} pathLength={1} strokeDasharray="0.02 0.05" strokeDashoffset={-flow} />
      )}
      <circle cx={c[0]} cy={c[1]} r={width * 1.6} fill={color} />
      <circle cx={ex} cy={ey} r={width * 1.6} fill={color} />
      {pulse >= 0 && pulse <= 1 && (
        <g>
          <circle cx={px} cy={py} r={width * 6} fill={color} opacity={0.25} />
          <circle cx={px} cy={py} r={width * 2.4} fill="#e0edff" />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── marks ─────────────────────────
export function Tick({ x, y, r = 18, p = 1, opacity = 1 }: { x: number; y: number; r?: number; p?: number; opacity?: number }) {
  if (p <= 0.01 || opacity <= 0.01) return null;
  const s = 0.6 + 0.4 * p;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, opacity) * Math.min(1, p * 2)}>
      <circle r={r} fill={GOOD} />
      <path d={`M${-r * 0.45},${r * 0.02} L${-r * 0.1},${r * 0.36} L${r * 0.48},${-r * 0.32}`} fill="none" stroke="#06240f" strokeWidth={r * 0.2} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${p} 2`} />
    </g>
  );
}
export function Cross({ x, y, r = 18, p = 1, opacity = 1 }: { x: number; y: number; r?: number; p?: number; opacity?: number }) {
  if (p <= 0.01 || opacity <= 0.01) return null;
  const s = 0.6 + 0.4 * p;
  const k = r * 0.38;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, opacity) * Math.min(1, p * 2)}>
      <circle r={r} fill={BAD} />
      <path d={`M${-k},${-k} L${k},${k} M${k},${-k} L${-k},${k}`} stroke="#2a0606" strokeWidth={r * 0.2} strokeLinecap="round" />
    </g>
  );
}
export function Magnifier({ x, y, r = 16, color = BLUE_LIT, opacity = 1 }: { x: number; y: number; r?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r} fill="rgba(147,197,253,0.12)" stroke={color} strokeWidth={r * 0.28} />
      <line x1={x + r * 0.72} y1={y + r * 0.72} x2={x + r * 1.7} y2={y + r * 1.7} stroke={color} strokeWidth={r * 0.36} strokeLinecap="round" />
    </g>
  );
}
export function Padlock({ x, y, s = 1, closed = 1, opacity = 1, color = BLUE_LIT }: { x: number; y: number; s?: number; closed?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const lift = (1 - closed) * 8;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, opacity)}>
      <path d={`M-8,${-4 - lift} V${-11 - lift} A8,8 0 0 1 8,${-11 - lift} V${-4 - lift * 0.2}`} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" />
      <rect x={-12} y={-5} width={24} height={19} rx={4} fill={color} />
      <circle cx={0} cy={4} r={2.6} fill="#0b1530" />
    </g>
  );
}
export function Flag({ x, y, s = 1, opacity = 1, color = AMBER_LIT }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, opacity)}>
      <line x1={0} y1={-16} x2={0} y2={14} stroke={TEXT} strokeWidth={3} strokeLinecap="round" />
      <path d="M1,-15 L20,-10 L1,-4 Z" fill={color} />
    </g>
  );
}
/** tiny pictograms for a figure, a table and a structured result */
export function FigureIcon({ x, y, s = 1, color = AMBER_LIT }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-14} y={-14} width={28} height={28} rx={4} fill="none" stroke={color} strokeWidth={2.2} />
      <rect x={-9} y={0} width={4} height={9} fill={color} />
      <rect x={-2} y={-6} width={4} height={15} fill={color} />
      <rect x={5} y={-3} width={4} height={12} fill={color} />
    </g>
  );
}
export function TableIcon({ x, y, s = 1, color = AMBER_LIT }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} fill="none" stroke={color} strokeWidth={2.2}>
      <rect x={-14} y={-14} width={28} height={28} rx={4} />
      <line x1={-14} y1={-4} x2={14} y2={-4} />
      <line x1={-14} y1={5} x2={14} y2={5} />
      <line x1={-3} y1={-14} x2={-3} y2={14} />
    </g>
  );
}
export function BracesIcon({ x, y, s = 1, color = AMBER_LIT }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-14} y={-14} width={28} height={28} rx={4} fill="none" stroke={color} strokeWidth={2.2} />
      <text x={0} y={6} fontSize={20} fontFamily={mono} fontWeight={700} fill={color} textAnchor="middle">
        {'{}'}
      </text>
    </g>
  );
}

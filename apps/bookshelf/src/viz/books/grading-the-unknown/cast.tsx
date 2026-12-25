// Grading the Unknown: the recurring cast. The gauge (a tall column of dark glass), the amber record line and its
// padlock, the brass stamp, the hollow claim bubble, the solid bound file, the agent made of code, the loupe, the clock
// ring and the grey haze of what nobody knows.
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

export const GLASS = '#e6eef7';
export const AMBER = '#ffb347';
export const BRASS = '#c9a25a';
export const CLAIM = '#9aa5b1';
export const FILE = '#6fd6b0';
export const PASS = '#4ade80';
export const GAP = '#ff7a45';
export const AGENT = '#8ab4f8';
export const INK = '#eef2f7';
export const DIM = '#8da2be';
export const FONT = colors.font.ui;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** Item i of n, driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const pathD = (pts: Pt[], close = false) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';

// ───────────────────────── text ─────────────────────────

export function Label({
  x,
  y,
  text,
  size = 30,
  color = INK,
  anchor = 'middle',
  opacity = 1,
  weight = 500,
  spacing = 0,
  mono = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
  spacing?: number;
  mono?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      opacity={opacity}
      fontFamily={mono ? colors.font.mono : FONT}
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      dominantBaseline="middle"
      letterSpacing={spacing}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {text}
    </text>
  );
}

// ───────────────────────── the gauge ─────────────────────────

export interface GaugeGeom {
  x: number;
  top: number;
  bot: number;
  w: number;
}
export const GAUGE: GaugeGeom = { x: 560, top: 70, bot: 470, w: 112 };
/** y of value v on a gauge that reads lo at its foot and hi at its top. */
export const gy = (g: GaugeGeom, v: number, lo: number, hi: number) => g.bot - ((v - lo) / (hi - lo)) * (g.bot - g.top);

/** The gauge's glass: a tall cylinder of dark glass, with fine ticks, a rim of light and a soft glow. `children` are
 *  drawn inside the glass (clipped to it); `over` on top of the glass. */
export function Gauge({
  id,
  g = GAUGE,
  rise = 1,
  opacity = 1,
  glow = 0.5,
  ticks = 1,
  children,
  over,
}: {
  id: string;
  g?: GaugeGeom;
  /** 0..1: how much of the column has risen from its foot */
  rise?: number;
  opacity?: number;
  glow?: number;
  ticks?: number;
  children?: ReactNode;
  over?: ReactNode;
}) {
  if (opacity <= 0.001) return null;
  const { x, bot, w } = g;
  const top = lerp(bot, g.top, rise);
  const h = bot - top;
  const ry = 11;
  const l = x - w / 2;
  const r = x + w / 2;
  const body = `M${l},${top} L${l},${bot} A${w / 2},${ry} 0 0 0 ${r},${bot} L${r},${top} A${w / 2},${ry} 0 0 0 ${l},${top} Z`;
  const nT = 40;
  const tickEls: ReactNode[] = [];
  if (ticks > 0.001 && h > 4) {
    for (let i = 1; i < nT; i++) {
      const ty = lerp(g.bot, g.top, i / nT);
      if (ty < top + 6) continue;
      const major = i % 5 === 0;
      tickEls.push(
        <line
          key={i}
          x1={l + 6}
          x2={l + 6 + (major ? 18 : 9)}
          y1={ty}
          y2={ty}
          stroke={GLASS}
          strokeWidth={major ? 1.4 : 1}
          opacity={(major ? 0.42 : 0.24) * ticks}
        />,
      );
    }
  }
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#0b1018" stopOpacity="0.92" />
          <stop offset="0.22" stopColor="#1d2836" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#141c27" stopOpacity="0.8" />
          <stop offset="0.86" stopColor="#202c3b" stopOpacity="0.85" />
          <stop offset="1" stopColor="#0b1018" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={`${id}-spec`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.02" />
        </linearGradient>
        <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={GLASS} stopOpacity="0.16" />
          <stop offset="0.55" stopColor={GLASS} stopOpacity="0.05" />
          <stop offset="1" stopColor={GLASS} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-base`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={GLASS} stopOpacity="0.32" />
          <stop offset="1" stopColor={GLASS} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <path d={body} />
        </clipPath>
      </defs>
      {/* glow */}
      <ellipse cx={x} cy={(top + bot) / 2} rx={w * 1.6} ry={h * 0.62 + 40} fill={`url(#${id}-halo)`} opacity={glow * 1.6} />
      <ellipse cx={x} cy={bot + 6} rx={w * 1.5} ry={22} fill={`url(#${id}-base)`} opacity={0.5 + glow * 0.5} />
      {/* body */}
      <path d={body} fill={`url(#${id}-glass)`} />
      <g clipPath={`url(#${id}-clip)`}>
        {tickEls}
        {children}
      </g>
      {/* specular stripe and rim light */}
      {h > 4 && (
        <>
          <rect x={l + w * 0.68} y={top + 8} width={w * 0.07} height={Math.max(0, h - 10)} rx={3} fill={`url(#${id}-spec)`} />
          <rect x={l + w * 0.8} y={top + 14} width={w * 0.025} height={Math.max(0, h - 24)} rx={1.5} fill={`url(#${id}-spec)`} opacity={0.7} />
        </>
      )}
      <path d={body} fill="none" stroke={GLASS} strokeOpacity={0.5 + glow * 0.3} strokeWidth={1.6} />
      <ellipse cx={x} cy={top} rx={w / 2} ry={ry} fill="#cfe0f0" fillOpacity={0.06} stroke={GLASS} strokeOpacity={0.75} strokeWidth={1.4} />
      {/* foot */}
      <path
        d={`M${l - 16},${bot + 4} A${w / 2 + 16},${ry + 6} 0 0 0 ${r + 16},${bot + 4} L${r + 16},${bot + 14} A${w / 2 + 16},${ry + 6} 0 0 1 ${l - 16},${bot + 14} Z`}
        fill="#18212d"
        stroke={GLASS}
        strokeOpacity={0.3}
      />
      {over}
    </g>
  );
}

/** A band of soft grey haze between two heights, inside the gauge: the stretch not read yet. Two faint bands of light
 *  drift slowly through it. `glow` warms it into one lit band. */
export function Haze({
  g = GAUGE,
  y1,
  y2,
  life,
  opacity = 1,
  glow = 0,
  pulse = 0,
}: {
  g?: GaugeGeom;
  /** top and bottom of the band */
  y1: number;
  y2: number;
  /** a steadily growing number (seconds) */
  life: number;
  opacity?: number;
  glow?: number;
  pulse?: number;
}) {
  if (opacity <= 0.001 || y2 - y1 < 0.5) return null;
  const l = g.x - g.w / 2 + 4;
  const w = g.w - 8;
  const hgt = y2 - y1;
  const bands = [0, 0.5].map((off, i) => {
    const bh = hgt * 0.34;
    const t = (((life * 0.06 + off) % 1) + 1) % 1;
    const yy = lerp(y2, y1 - bh, t);
    const a = Math.max(y1, yy);
    const b = Math.min(y2, yy + bh);
    return b - a > 0.5 ? <rect key={i} x={l} y={a} width={w} height={b - a} fill="#dbe4ee" opacity={0.07 + pulse * 0.08} /> : null;
  });
  return (
    <g opacity={opacity}>
      <rect x={l} y={y1} width={w} height={hgt} fill="#b8c4d2" opacity={0.11 + glow * 0.16 + pulse * 0.22} />
      {bands}
      {glow > 0.01 && <rect x={l} y={y1} width={w} height={hgt} fill="none" stroke={GLASS} strokeOpacity={glow * 0.55} strokeWidth={1.5} />}
    </g>
  );
}

export const ERR = '#ff6b5a';

/** The gauge's distance read as errors: one red bead per error, stacked up the column. Beads up to `known` are solid
 *  (it is known that fewer errors cannot do it); the ones above it, up to `top`, fade out into the haze. `known` may be
 *  fractional while it climbs. `fill` brings the solid beads in from the foot; `ghost` brings in the faded ones. */
export function ErrorColumn({
  g = GAUGE,
  lo,
  hi,
  known,
  top = 24,
  fill = 1,
  ghost = 1,
  life,
  opacity = 1,
}: {
  g?: GaugeGeom;
  lo: number;
  hi: number;
  known: number;
  top?: number;
  fill?: number;
  ghost?: number;
  life: number;
  opacity?: number;
}) {
  if (opacity <= 0.001 || (fill <= 0.001 && ghost <= 0.001)) return null;
  const x = g.x + 10;
  const els: ReactNode[] = [];
  const base = 16;
  for (let v = 1; v <= top; v++) {
    const y = gy(g, v, lo, hi);
    const solidU = v <= base ? stag(fill, v - 1, base, 0.3) : clamp(known - v + 1);
    const span8 = Math.max(1, top - base - 1);
    const ghostOp = v > base ? ghost * (0.85 - 0.6 * ((v - base - 1) / span8)) * (0.78 + 0.22 * Math.sin(life * 1.4 + v * 0.9)) : 0;
    // solid beads are known; the ones above fade out as hollow rings, not read yet
    const sOp = v <= base ? solidU : solidU * fill;
    if (sOp > 0.01)
      els.push(
        <g key={v} opacity={sOp}>
          <circle cx={x} cy={y} r={10} fill={ERR} opacity={0.2} />
          <circle cx={x} cy={y} r={5.4} fill={ERR} />
        </g>,
      );
    const hOp = v > base ? ghostOp * (1 - solidU) : 0;
    if (hOp > 0.01) els.push(<circle key={`h${v}`} cx={x} cy={y} r={4.6} fill="none" stroke={ERR} strokeWidth={1.8} opacity={hOp} />);
  }
  return <g opacity={opacity}>{els}</g>;
}

/** A tick across the gauge, with its label beside it. */
export function Mark({
  g = GAUGE,
  y,
  label,
  side = 'left',
  size = 72,
  color = INK,
  opacity = 1,
  grow = 1,
  weight = 600,
  gap = 34,
}: {
  g?: GaugeGeom;
  y: number;
  label?: string;
  side?: 'left' | 'right';
  size?: number;
  color?: string;
  opacity?: number;
  grow?: number;
  weight?: number;
  gap?: number;
}) {
  if (opacity <= 0.001) return null;
  const l = g.x - g.w / 2 - 14;
  const r = g.x + g.w / 2 + 14;
  const x1 = side === 'left' ? l : r;
  const x2 = lerp(x1, side === 'left' ? r : l, clamp(grow));
  return (
    <g opacity={opacity}>
      <line x1={x1} x2={x2} y1={y} y2={y} stroke={color} strokeWidth={3} strokeLinecap="round" />
      {label && (
        <Label
          x={side === 'left' ? l - gap + 14 : r + gap - 14}
          y={y + 2}
          text={label}
          size={size}
          weight={weight}
          color={color}
          anchor={side === 'left' ? 'end' : 'start'}
        />
      )}
    </g>
  );
}

/** The record line: a thin amber band across the gauge, with a padlock on its right when frozen. */
export function RecordLine({
  g = GAUGE,
  y,
  opacity = 1,
  grow = 1,
  lock = 0,
  pulse = 0,
  reach = 0,
}: {
  g?: GaugeGeom;
  y: number;
  opacity?: number;
  grow?: number;
  lock?: number;
  pulse?: number;
  /** how far the band reaches out to the right of the gauge, in px */
  reach?: number;
}) {
  if (opacity <= 0.001) return null;
  const l = g.x - g.w / 2 - 22;
  const r = g.x + g.w / 2 + 22 + reach;
  const x2 = lerp(l, r, clamp(grow));
  return (
    <g opacity={opacity}>
      <line x1={l} x2={x2} y1={y} y2={y} stroke={AMBER} strokeWidth={14 + pulse * 10} strokeOpacity={0.14 + pulse * 0.2} strokeLinecap="round" />
      <line x1={l} x2={x2} y1={y} y2={y} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
      {lock > 0.001 && <Padlock x={g.x + g.w / 2 + 40} y={y} closed={lock} opacity={clamp(lock * 3)} />}
    </g>
  );
}

export function Padlock({ x, y, closed, opacity = 1, s = 1 }: { x: number; y: number; closed: number; opacity?: number; s?: number }) {
  if (opacity <= 0.001) return null;
  const lift = (1 - clamp(closed)) * 9;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d={`M-8,${-6 - lift} L-8,${-14 - lift} A8,8 0 0 1 8,${-14 - lift} L8,${-6 - (lift > 0 ? lift : 0)}`} fill="none" stroke={AMBER} strokeWidth={3.2} />
      <rect x={-13} y={-7} width={26} height={21} rx={4} fill={AMBER} />
      <circle cx={0} cy={2} r={3} fill="#3a2508" />
    </g>
  );
}

// ───────────────────────── the brass stamp ─────────────────────────

/** A small brass press hanging from a rod. `y` is the bottom of its die at rest; `press` lowers it by `drop`. */
export function Stamp({
  id,
  x,
  y,
  press = 0,
  drop = 40,
  opacity = 1,
  crack = 0,
  plate = 0,
  plateColor = GAP,
  swing = 0,
  rodTop = 30,
  glow = 0,
  s = 1,
}: {
  id: string;
  x: number;
  y: number;
  press?: number;
  drop?: number;
  opacity?: number;
  /** 0..1: a hairline crack drawn across its head */
  crack?: number;
  /** 0..1: the rule plate on its front glows */
  plate?: number;
  plateColor?: string;
  /** degrees the head swings on its rod */
  swing?: number;
  rodTop?: number;
  glow?: number;
  /** size: the head and die are scaled about the bottom of the die */
  s?: number;
}) {
  if (opacity <= 0.001) return null;
  const dy = press * drop;
  const ay = y + dy;
  const scaled = `translate(${x},${ay}) scale(${s}) translate(${-x},${-ay})`;
  const rodEnd = ay - 86 * s + 4;
  const headTop = y - 86 + dy;
  const crackPts: Pt[] = [
    [-50, headTop + 16],
    [-30, headTop + 24],
    [-18, headTop + 18],
    [-2, headTop + 32],
    [12, headTop + 27],
    [26, headTop + 40],
    [44, headTop + 36],
    [52, headTop + 46],
  ];
  const nC = Math.max(2, Math.round(1 + crack * (crackPts.length - 1)));
  return (
    <g opacity={opacity} transform={`rotate(${swing},${x},${rodTop})`}>
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#6e5023" />
          <stop offset="0.3" stopColor="#e7c88a" />
          <stop offset="0.55" stopColor={BRASS} />
          <stop offset="1" stopColor="#5e4219" />
        </linearGradient>
        <radialGradient id={`${id}-sglow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={BRASS} stopOpacity="0.35" />
          <stop offset="1" stopColor={BRASS} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* rod and its bracket */}
      <rect x={x - 30} y={rodTop - 6} width={60} height={8} rx={3} fill="#5e4219" />
      <rect x={x - 4 * s} y={rodTop} width={8 * s} height={Math.max(0, rodEnd - rodTop)} fill={`url(#${id}-brass)`} />
      <g transform={scaled}>
      {glow > 0.01 && <ellipse cx={x} cy={headTop + 40} rx={120} ry={90} fill={`url(#${id}-sglow)`} opacity={glow} />}
      {/* head */}
      <path
        d={`M${x - 46},${headTop + 6} Q${x - 46},${headTop} ${x - 40},${headTop} L${x + 40},${headTop} Q${x + 46},${headTop} ${x + 46},${headTop + 6} L${x + 54},${headTop + 54} L${x - 54},${headTop + 54} Z`}
        fill={`url(#${id}-brass)`}
        stroke="#f3dca8"
        strokeOpacity={0.5}
      />
      {/* rule plate */}
      <rect x={x - 24} y={headTop + 18} width={48} height={22} rx={3} fill="#3b2a12" stroke="#f3dca8" strokeOpacity={0.4} />
      {plate > 0.01 && (
        <>
          <rect x={x - 32} y={headTop + 10} width={64} height={38} rx={8} fill={plateColor} opacity={plate * 0.28} />
          <rect x={x - 24} y={headTop + 18} width={48} height={22} rx={3} fill={plateColor} opacity={plate * 0.85} />
        </>
      )}
      {[0, 1, 2].map((i) => (
        <line key={i} x1={x - 17} x2={x + 17 - i * 8} y1={headTop + 24 + i * 5} y2={headTop + 24 + i * 5} stroke="#e7c88a" strokeOpacity={0.55} strokeWidth={1.6} />
      ))}
      {/* neck and die */}
      <rect x={x - 14} y={headTop + 54} width={28} height={14} fill="#7a5a28" />
      <rect x={x - 44} y={headTop + 68} width={88} height={18} rx={3} fill={`url(#${id}-brass)`} stroke="#f3dca8" strokeOpacity={0.45} />
      {crack > 0.001 && (
        <g transform={`translate(${x},0)`}>
          <path d={pathD(crackPts.slice(0, nC))} fill="none" stroke={GAP} strokeWidth={9} strokeOpacity={0.28} strokeLinejoin="round" />
          <path d={pathD(crackPts.slice(0, nC))} fill="none" stroke="#2a1406" strokeWidth={3.4} strokeLinejoin="round" />
          <path d={pathD(crackPts.slice(0, nC))} fill="none" stroke={GAP} strokeWidth={1.8} strokeLinejoin="round" />
        </g>
      )}
      </g>
    </g>
  );
}

/** A round ink mark left by the stamp: green with a tick when a thing passes, red-orange with a cross when not. */
export function Seal({ x, y, r = 26, u, pass = true, opacity = 1 }: { x: number; y: number; r?: number; u: number; pass?: boolean; opacity?: number }) {
  if (u <= 0.001 || opacity <= 0.001) return null;
  const c = pass ? PASS : GAP;
  const s = u < 1 ? 0.4 + 0.6 * u + Math.sin(u * Math.PI) * 0.25 : 1;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity * clamp(u * 2)}>
      <circle r={r + 6} fill={c} opacity={0.18} />
      <circle r={r} fill="none" stroke={c} strokeWidth={4} />
      {pass ? (
        <path d={`M${-r * 0.45},0 L${-r * 0.1},${r * 0.38} L${r * 0.5},${-r * 0.38}`} fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d={`M${-r * 0.4},${-r * 0.4} L${r * 0.4},${r * 0.4} M${r * 0.4},${-r * 0.4} L${-r * 0.4},${r * 0.4}`} stroke={c} strokeWidth={5} strokeLinecap="round" />
      )}
    </g>
  );
}

// ───────────────────────── the claim and the file ─────────────────────────

/** A pale hollow speech bubble: a claim, outlined in light, weighing nothing. */
export function Claim({
  x,
  y,
  w = 150,
  h = 104,
  opacity = 1,
  q = 0,
  scale = 1,
  text,
  textSize = 26,
  tail = 'left',
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  opacity?: number;
  /** 0..1: a question mark glows inside */
  q?: number;
  scale?: number;
  text?: string;
  textSize?: number;
  tail?: 'left' | 'right';
}) {
  if (opacity <= 0.001 || scale <= 0.001) return null;
  const l = -w / 2;
  const t = -h / 2;
  const tx = tail === 'left' ? l + 26 : -l - 26;
  const tdir = tail === 'left' ? -1 : 1;
  const d = `M${l + 22},${t} L${-l - 22},${t} Q${-l},${t} ${-l},${t + 22} L${-l},${-t - 22} Q${-l},${-t} ${-l - 22},${-t} L${tx + 14},${-t} L${tx + tdir * 18 - 6},${-t + 26} L${tx - 8},${-t} L${l + 22},${-t} Q${l},${-t} ${l},${-t - 22} L${l},${t + 22} Q${l},${t} ${l + 22},${t} Z`;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <path d={d} fill={CLAIM} fillOpacity={0.035} stroke={CLAIM} strokeWidth={6} strokeOpacity={0.14} strokeLinejoin="round" />
      <path d={d} fill="none" stroke={CLAIM} strokeWidth={2.2} strokeLinejoin="round" />
      {q > 0.001 && (
        <>
          <circle cx={0} cy={2} r={30} fill={CLAIM} opacity={0.1 * q} />
          <Label x={0} y={4} text="?" size={64} weight={600} color={INK} opacity={q} />
        </>
      )}
      {text && <Label x={0} y={2} text={text} size={textSize} color={INK} weight={500} />}
    </g>
  );
}

/** A thick bound file standing upright, with a ribbon: evidence a stamp can test. (x, y) is its centre. */
export function FileBook({
  id,
  x,
  y,
  w = 136,
  h = 176,
  opacity = 1,
  title,
  titleSize = 22,
  tilt = 0,
  scale = 1,
  color = FILE,
}: {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  opacity?: number;
  title?: string;
  titleSize?: number;
  tilt?: number;
  scale?: number;
  color?: string;
}) {
  if (opacity <= 0.001 || scale <= 0.001) return null;
  const l = -w / 2;
  const t = -h / 2;
  const th = 16;
  return (
    <g transform={`translate(${x},${y}) rotate(${tilt}) scale(${scale})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-cover`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={color} />
          <stop offset="1" stopColor="#2f7d65" />
        </linearGradient>
      </defs>
      {/* page block, seen from the side and below */}
      <path d={`M${l + 6},${-t} L${l + 6 + th},${-t + th * 0.6} L${-l + th},${-t + th * 0.6} L${-l + th},${t + th * 0.6} L${-l},${t} L${-l},${-t} Z`} fill="#d9e4dc" />
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={-l + th * f} x2={-l + th * f} y1={t + th * 0.6 * f + 4} y2={-t + th * 0.6 * f} stroke="#9fb2a6" strokeWidth={1} />
      ))}
      {/* ribbon */}
      <path d={`M${w * 0.18},${-t - 6} L${w * 0.18},${-t + 34} L${w * 0.18 + 7},${-t + 27} L${w * 0.18 + 14},${-t + 34} L${w * 0.18 + 14},${-t - 6} Z`} fill={BRASS} />
      {/* cover */}
      <rect x={l} y={t} width={w} height={h} rx={7} fill={`url(#${id}-cover)`} />
      <rect x={l} y={t} width={18} height={h} rx={5} fill="#24604e" />
      {[0.16, 0.84].map((f) => (
        <rect key={f} x={l} y={t + h * f - 5} width={18} height={10} fill="#1a4a3c" />
      ))}
      <rect x={l + 26} y={t + 10} width={w - 36} height={h - 20} rx={4} fill="none" stroke="#e9fff6" strokeOpacity={0.35} />
      {title && <Label x={9} y={t + 40} text={title} size={titleSize} weight={700} color="#0d2a22" />}
    </g>
  );
}

// ───────────────────────── the agent ─────────────────────────

/** The agent is made of short lines of code, packed into a small hooded silhouette (no face). */
const AGENT_DASHES = (() => {
  const rnd = mulberry32(77);
  const out: { x: number; y: number; len: number; ph: number }[] = [];
  const inside = (x: number, y: number) => {
    // head: circle at (0,-48) r 24; body: rounded trapezoid from y -20 to 60
    if (Math.hypot(x, y + 48) < 24) return true;
    if (y > -20 && y < 60) {
      const half = 26 + ((y + 20) / 80) * 22;
      return Math.abs(x) < half;
    }
    return false;
  };
  for (let y = -70; y <= 58; y += 7) {
    let x = -52;
    while (x < 52) {
      const len = 4 + Math.floor(rnd() * 14);
      if (inside(x, y) && inside(x + len, y)) out.push({ x, y, len, ph: rnd() * 6.28 });
      x += len + 3 + Math.floor(rnd() * 4);
    }
  }
  return out;
})();

export function Agent({ x, y, s = 1, opacity = 1, work = 0, color = AGENT }: { x: number; y: number; s?: number; opacity?: number; work?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <circle cx={0} cy={-48} r={34} fill={color} opacity={0.07} />
      <path d="M-40,-14 Q0,-30 40,-14 L58,62 Q0,72 -58,62 Z" fill={color} opacity={0.07} />
      {AGENT_DASHES.map((d, i) => (
        <line
          key={i}
          x1={d.x}
          x2={d.x + d.len}
          y1={d.y}
          y2={d.y}
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.62 + 0.38 * Math.sin(work * 3 + d.ph)}
        />
      ))}
    </g>
  );
}

// ───────────────────────── the loupe and the clock ─────────────────────────

export function Loupe({ id, x, y, r = 46, opacity = 1, angle = 40 }: { id: string; x: number; y: number; r?: number; opacity?: number; angle?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-lens`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="0.6" stopColor="#bfe9ff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#bfe9ff" stopOpacity="0.18" />
        </radialGradient>
      </defs>
      <g transform={`rotate(${angle})`}>
        <rect x={r - 2} y={-8} width={r * 1.3} height={16} rx={7} fill="#3a4656" stroke="#c7d3e0" strokeOpacity={0.5} />
      </g>
      <circle r={r} fill={`url(#${id}-lens)`} />
      <circle r={r} fill="none" stroke="#dfe8f2" strokeWidth={6} />
      <circle r={r - 5} fill="none" stroke="#ffffff" strokeOpacity={0.25} strokeWidth={1.5} />
    </g>
  );
}

export function ClockRing({ x, y, r, u, opacity = 1, color = GLASS }: { x: number; y: number; r: number; u: number; opacity?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  const a = clamp(u) * Math.PI * 2;
  const hx = x + r * Math.sin(a);
  const hy = y - r * Math.cos(a);
  const large = a > Math.PI ? 1 : 0;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeOpacity={0.14} strokeWidth={2} />
      {Array.from({ length: 12 }, (_, i) => {
        const t = (i / 12) * Math.PI * 2;
        return <line key={i} x1={x + (r - 7) * Math.sin(t)} y1={y - (r - 7) * Math.cos(t)} x2={x + (r + 7) * Math.sin(t)} y2={y - (r + 7) * Math.cos(t)} stroke={color} strokeOpacity={0.35} strokeWidth={2} />;
      })}
      {u > 0.001 && u < 0.9999 && <path d={`M${x},${y - r} A${r},${r} 0 ${large} 1 ${hx},${hy}`} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" />}
      {u >= 0.9999 && <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={3.5} />}
      {u > 0.001 && <circle cx={hx} cy={hy} r={6} fill={color} />}
    </g>
  );
}

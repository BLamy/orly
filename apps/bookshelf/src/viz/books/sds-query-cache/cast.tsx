// The Query Cache: the recurring cast. Query card, answer card, the memory cache, the heavy machinery, the HIT and
// MISS stamps and the TTL clock ring. Every chapter draws them the same way, in the same colours.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ──
export const TEXT = colors.TEXT;
export const MUTED = colors.MUTED;
export const SLATE = '#41607f'; // the query card
export const SLATE_TOP = '#5a7ea3';
export const SLATE_LIT = '#9cc0e6'; // slate that has to be read on the dark
export const CREAM = '#f1e8d4'; // the answer card
export const CREAM_SHADE = '#d9cdb2';
export const PAPER_INK = '#2a2f3a';
export const PAPER_GREY = '#a39a88';
export const STEEL = '#2f4a63'; // the memory cache
export const STEEL_RIM = '#6f93b8';
export const CHARCOAL = '#3a3a40'; // the heavy machinery
export const CHARCOAL_TOP = '#55555d';
export const GREEN = '#3f9d6a'; // HIT, right
export const GREEN_LIT = '#5fd393';
export const RED = '#d1573f'; // MISS, STALE, trouble
export const RED_LIT = '#f47b5f';
export const HEAT = '#fbbf24'; // recently used
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ──
export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, from one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp01(p * (n + spread) - i);
/** where u sits between a and b, 0..1 */
export const win = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));
/** a pulse 0→1→0 over u in 0..1 */
export const bump = (u: number): number => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));

/** mix two #rrggbb colours */
export function mix(a: string, b: string, u: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a);
  const B = p(b);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], clamp01(u))));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

// ── text ──
export function Label({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  spacing,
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
  spacing?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={opacity}
      letterSpacing={spacing}
    >
      {children}
    </text>
  );
}

/** A soft glow made of layered translucent circles (cheaper than a filter). */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      {[1, 0.72, 0.5, 0.32].map((k, i) => (
        <circle key={i} cx={x} cy={y} r={r * k} fill={color} opacity={0.06 + i * 0.03} />
      ))}
    </g>
  );
}

/** A soft rectangular glow behind a card. */
export function CardGlow({
  x,
  y,
  w,
  h,
  color,
  opacity = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  opacity?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      {[28, 18, 10].map((pad, i) => (
        <rect
          key={i}
          x={x - w / 2 - pad}
          y={y - h / 2 - pad}
          width={w + pad * 2}
          height={h + pad * 2}
          rx={18 + pad}
          fill={color}
          opacity={0.07 + i * 0.05}
        />
      ))}
    </g>
  );
}

/** Defs every chapter needs; ids carry the chapter so books drawn side by side never collide. */
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-slate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SLATE_TOP} />
        <stop offset="1" stopColor="#2f4762" />
      </linearGradient>
      <linearGradient id={`${uid}-cream`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fbf5e8" />
        <stop offset="0.6" stopColor={CREAM} />
        <stop offset="1" stopColor={CREAM_SHADE} />
      </linearGradient>
      <linearGradient id={`${uid}-steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3d5d7c" />
        <stop offset="1" stopColor="#1d3044" />
      </linearGradient>
      <linearGradient id={`${uid}-slot`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#14202e" />
        <stop offset="1" stopColor="#1c2c3e" />
      </linearGradient>
      <linearGradient id={`${uid}-iron`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={CHARCOAL_TOP} />
        <stop offset="1" stopColor="#24242a" />
      </linearGradient>
      <linearGradient id={`${uid}-pipe`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6f93b8" stopOpacity="0.32" />
        <stop offset="0.25" stopColor="#2f4a63" stopOpacity="0.28" />
        <stop offset="0.75" stopColor="#1d3044" stopOpacity="0.28" />
        <stop offset="1" stopColor="#6f93b8" stopOpacity="0.22" />
      </linearGradient>
      <radialGradient id={`${uid}-pool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#9cc0e6" stopOpacity="0.10" />
        <stop offset="1" stopColor="#9cc0e6" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** Split a query into at most two lines for a card. */
export function wrap2(text: string, most: number): string[] {
  if (text.length <= most) return [text];
  const words = text.split(' ');
  let best = 1;
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ').length;
    const b = words.slice(i).join(' ').length;
    const score = Math.max(a, b);
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

// ── the query card ──
/** A slate-blue query card centred on x,y, the question in white. */
export function QueryCard({
  uid,
  x,
  y,
  w,
  h,
  text,
  size = 28,
  opacity = 1,
  scale = 1,
  rotate = 0,
  lines,
  glow,
  glowOpacity = 0,
  font = ui,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  size?: number;
  opacity?: number;
  scale?: number;
  rotate?: number;
  lines?: string[];
  glow?: string;
  glowOpacity?: number;
  font?: string;
  children?: ReactNode;
}) {
  if (opacity <= 0.003 || scale <= 0.001) return null;
  const ls = lines ?? (text !== undefined ? [text] : []);
  const lh = size * 1.18;
  return (
    <g transform={`translate(${x},${y}) rotate(${rotate}) scale(${scale})`} opacity={opacity}>
      {glow && <CardGlow x={0} y={0} w={w} h={h} color={glow} opacity={glowOpacity} />}
      <rect x={-w / 2 + 3} y={-h / 2 + 7} width={w} height={h} rx={Math.min(18, h / 3)} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(18, h / 3)} fill={`url(#${uid}-slate)`} />
      <rect
        x={-w / 2 + 1.5}
        y={-h / 2 + 1.5}
        width={w - 3}
        height={h - 3}
        rx={Math.min(17, h / 3)}
        fill="none"
        stroke={SLATE_LIT}
        strokeOpacity={0.55}
        strokeWidth={2}
      />
      {ls.length > 0 && (
        <text x={0} y={(-(ls.length - 1) / 2) * lh} fontSize={size} fontFamily={font} fontWeight={600} fill="#ffffff" textAnchor="middle" dominantBaseline="central">
          {ls.map((l, i) => (
            <tspan key={i} x={0} dy={i === 0 ? 0 : lh}>
              {l}
            </tspan>
          ))}
        </text>
      )}
      {children}
    </g>
  );
}

// ── the answer card ──
/** A cream answer card centred on x,y: a bold title line and two grey snippet lines. */
export function AnswerCard({
  uid,
  x,
  y,
  w,
  h,
  opacity = 1,
  scale = 1,
  rotate = 0,
  title = 1,
  snippet = 1,
  tint,
  tintOpacity = 0,
  glow,
  glowOpacity = 0,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  scale?: number;
  rotate?: number;
  /** how much of the title line is drawn, 0..1 */
  title?: number;
  /** how much of the snippet lines are drawn, 0..1 */
  snippet?: number;
  tint?: string;
  tintOpacity?: number;
  glow?: string;
  glowOpacity?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.003 || scale <= 0.001) return null;
  const px = w * 0.12;
  const lw = w - px * 2;
  return (
    <g transform={`translate(${x},${y}) rotate(${rotate}) scale(${scale})`} opacity={opacity}>
      {glow && <CardGlow x={0} y={0} w={w} h={h} color={glow} opacity={glowOpacity} />}
      <rect x={-w / 2 + 3} y={-h / 2 + 7} width={w} height={h} rx={Math.min(14, h / 4)} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(14, h / 4)} fill={`url(#${uid}-cream)`} />
      {title > 0 && (
        <rect x={-w / 2 + px} y={-h * 0.27} width={lw * 0.78 * title} height={h * 0.15} rx={h * 0.05} fill={PAPER_INK} />
      )}
      {snippet > 0 && (
        <>
          <rect x={-w / 2 + px} y={h * 0.02} width={lw * snippet} height={h * 0.09} rx={h * 0.04} fill={PAPER_GREY} />
          <rect x={-w / 2 + px} y={h * 0.2} width={lw * 0.7 * snippet} height={h * 0.09} rx={h * 0.04} fill={PAPER_GREY} />
        </>
      )}
      {tint && tintOpacity > 0.003 && (
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(14, h / 4)} fill={tint} opacity={tintOpacity} />
      )}
      {children}
    </g>
  );
}

// ── a cache entry: the query on a slate band over its cream answer ──
export function EntryCard({
  uid,
  x,
  y,
  w,
  h,
  text,
  size = 22,
  opacity = 1,
  scale = 1,
  rotate = 0,
  grey = 0,
  glow,
  glowOpacity = 0,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  size?: number;
  opacity?: number;
  scale?: number;
  rotate?: number;
  /** 0 fresh, 1 fully greyed (expired / cold) */
  grey?: number;
  glow?: string;
  glowOpacity?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.003 || scale <= 0.001) return null;
  const band = h * 0.5;
  const lines = wrap2(text, Math.floor((w * 0.86) / (size * 0.52)));
  const lh = size * 1.12;
  const px = w * 0.12;
  const lw = w - px * 2;
  const rx = 14;
  return (
    <g transform={`translate(${x},${y}) rotate(${rotate}) scale(${scale})`} opacity={opacity}>
      {glow && <CardGlow x={0} y={0} w={w} h={h} color={glow} opacity={glowOpacity} />}
      <rect x={-w / 2 + 3} y={-h / 2 + 7} width={w} height={h} rx={rx} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={rx} fill={`url(#${uid}-cream)`} />
      <path
        d={`M${-w / 2},${-h / 2 + band} L${-w / 2},${-h / 2 + rx} Q${-w / 2},${-h / 2} ${-w / 2 + rx},${-h / 2} L${w / 2 - rx},${-h / 2} Q${w / 2},${-h / 2} ${w / 2},${-h / 2 + rx} L${w / 2},${-h / 2 + band} Z`}
        fill={`url(#${uid}-slate)`}
      />
      <text x={0} y={-h / 2 + band / 2 - ((lines.length - 1) / 2) * lh} fontSize={size} fontFamily={ui} fontWeight={600} fill="#ffffff" textAnchor="middle" dominantBaseline="central">
        {lines.map((l, i) => (
          <tspan key={i} x={0} dy={i === 0 ? 0 : lh}>
            {l}
          </tspan>
        ))}
      </text>
      <rect x={-w / 2 + px} y={-h / 2 + band + h * 0.1} width={lw * 0.8} height={h * 0.08} rx={h * 0.03} fill={PAPER_INK} />
      <rect x={-w / 2 + px} y={-h / 2 + band + h * 0.25} width={lw} height={h * 0.05} rx={h * 0.025} fill={PAPER_GREY} />
      <rect x={-w / 2 + px} y={-h / 2 + band + h * 0.35} width={lw * 0.65} height={h * 0.05} rx={h * 0.025} fill={PAPER_GREY} />
      {grey > 0.003 && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={rx} fill="#0b0f16" opacity={0.62 * grey} />}
      {children}
    </g>
  );
}

// ── the memory cache ──
/** The steel-blue memory cache panel, top-left at x,y. Slots are drawn by the caller on top. */
export function CachePanel({
  uid,
  x,
  y,
  w,
  h,
  opacity = 1,
  glow = 0,
  glowColor = STEEL_RIM,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  glow?: number;
  glowColor?: string;
  children?: ReactNode;
}) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.003 && <CardGlow x={x + w / 2} y={y + h / 2} w={w} h={h} color={glowColor} opacity={glow} />}
      <rect x={x + 4} y={y + 10} width={w} height={h} rx={26} fill="#000" opacity={0.4} />
      <rect x={x} y={y} width={w} height={h} rx={26} fill={`url(#${uid}-steel)`} />
      <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx={23} fill="none" stroke={STEEL_RIM} strokeWidth={5} />
      <rect x={x + 12} y={y + 12} width={w - 24} height={4} rx={2} fill="#ffffff" opacity={0.12} />
      {children}
    </g>
  );
}

/** One empty slot in the memory cache, centred on x,y. */
export function Slot({ uid, x, y, w, h, opacity = 1 }: { uid: string; x: number; y: number; w: number; h: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={14} fill={`url(#${uid}-slot)`} />
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx={14}
        fill="none"
        stroke="#000"
        strokeOpacity={0.5}
        strokeWidth={2}
      />
    </g>
  );
}

// ── the heavy machinery ──
function gearPath(r: number, teeth: number): string {
  const pts: string[] = [];
  const n = teeth * 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = i % 4 === 0 || i % 4 === 1 ? r : r * 0.8;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}
const GEAR_BIG = gearPath(1, 12);
const GEAR_SMALL = gearPath(1, 8);

/** A gear of radius r centred on x,y, turned by `angle` degrees. */
export function Gear({
  x,
  y,
  r,
  angle,
  small = false,
  color = '#6b6b75',
}: {
  x: number;
  y: number;
  r: number;
  angle: number;
  small?: boolean;
  color?: string;
}) {
  return (
    <g transform={`translate(${x},${y}) rotate(${angle})`}>
      <path d={small ? GEAR_SMALL : GEAR_BIG} transform={`scale(${r})`} fill={color} />
      <circle r={r * 0.55} fill="#2b2b31" />
      <circle r={r * 0.2} fill={color} />
    </g>
  );
}

/** The dark charcoal machinery block, top-left at x,y: two turning gears and a stack of pages. */
export function Machinery({
  uid,
  x,
  y,
  w,
  h,
  turn,
  opacity = 1,
  dim = 0,
  heat = 0,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** gear angle in degrees */
  turn: number;
  opacity?: number;
  /** 0 working, 1 idle and dark */
  dim?: number;
  /** a warm working glow, 0..1 */
  heat?: number;
}) {
  if (opacity <= 0.003) return null;
  const g1 = Math.min(w, h) * 0.26;
  const g2 = g1 * 0.62;
  const gx = x + w * 0.36;
  const gy = y + h * 0.42;
  return (
    <g opacity={opacity}>
      {heat > 0.003 && <CardGlow x={x + w / 2} y={y + h / 2} w={w} h={h} color="#c27a3a" opacity={heat * 0.8} />}
      <rect x={x + 5} y={y + 12} width={w} height={h} rx={16} fill="#000" opacity={0.45} />
      <rect x={x} y={y} width={w} height={h} rx={16} fill={`url(#${uid}-iron)`} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx={14} fill="none" stroke="#77777f" strokeWidth={3} />
      {/* rivets */}
      {[
        [x + 16, y + 16],
        [x + w - 16, y + 16],
        [x + 16, y + h - 16],
        [x + w - 16, y + h - 16],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={4} fill="#8a8a93" />
      ))}
      <Gear x={gx} y={gy} r={g1} angle={turn} />
      <Gear x={gx + g1 * 0.95 + g2 * 0.85} y={gy + g1 * 0.75} r={g2} angle={-turn * (g1 / g2) + 11} small color="#7c7c86" />
      {/* a stack of document pages */}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={x + w * 0.62 + i * 2}
          y={y + h * 0.66 - i * 9}
          width={w * 0.26}
          height={h * 0.2}
          rx={3}
          fill={i === 4 ? '#d9d4c7' : '#a8a397'}
          stroke="#2b2b31"
          strokeWidth={1.5}
        />
      ))}
      {dim > 0.003 && <rect x={x} y={y} width={w} height={h} rx={16} fill="#06080c" opacity={0.55 * dim} />}
    </g>
  );
}

// ── stamps ──
/** A big word, HIT / MISS / STALE, with a burst of colour behind it. `u` runs 0→1 as it lands. */
export function Stamp({
  x,
  y,
  word,
  color,
  size = 72,
  u,
  opacity = 1,
  rotate = -6,
}: {
  x: number;
  y: number;
  word: string;
  color: string;
  size?: number;
  u: number;
  opacity?: number;
  rotate?: number;
}) {
  if (u <= 0.003 || opacity <= 0.003) return null;
  const s = u < 1 ? 1.6 - 0.6 * smooth(u) : 1;
  const w = word.length * size * 0.72 + size * 0.7;
  const h = size * 1.35;
  return (
    <g transform={`translate(${x},${y}) rotate(${rotate}) scale(${s})`} opacity={opacity * clamp01(u * 2)}>
      <Glow x={0} y={0} r={w * 0.75} color={color} opacity={0.9 * (1 - 0.5 * clamp01(u))} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill="#0b0f16" opacity={0.55} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill="none" stroke={color} strokeWidth={6} />
      <text
        x={0}
        y={2}
        fontSize={size}
        fontFamily={ui}
        fontWeight={800}
        fill={color}
        textAnchor="middle"
        dominantBaseline="central"
        letterSpacing={size * 0.06}
      >
        {word}
      </text>
    </g>
  );
}

// ── the TTL clock ring ──
/** A ring that drains as an entry ages: `left` is the time remaining, 1 full, 0 expired. */
export function ClockRing({
  x,
  y,
  r,
  left,
  color,
  opacity = 1,
  width = 7,
}: {
  x: number;
  y: number;
  r: number;
  left: number;
  color: string;
  opacity?: number;
  width?: number;
}) {
  if (opacity <= 0.003) return null;
  const a = clamp01(left) * Math.PI * 2;
  const end = [x + Math.sin(a) * r, y - Math.cos(a) * r];
  const large = a > Math.PI ? 1 : 0;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r + width * 0.9} fill="#0b0f16" opacity={0.7} />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#ffffff" strokeOpacity={0.16} strokeWidth={width} />
      {left >= 0.999 ? (
        <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={width} />
      ) : left > 0.002 ? (
        <path
          d={`M${x},${y - r} A${r},${r} 0 ${large} 1 ${end[0]},${end[1]}`}
          fill="none"
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
        />
      ) : null}
      <line
        x1={x}
        y1={y}
        x2={x + Math.sin(a) * r * 0.6}
        y2={y - Math.cos(a) * r * 0.6}
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={x} cy={y} r={3} fill={color} />
    </g>
  );
}

/** A little key icon, for the canonical key. */
export function KeyIcon({ x, y, s = 1, color = HEAT }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle cx={-14} cy={0} r={11} fill="none" stroke={color} strokeWidth={6} />
      <rect x={-4} y={-3} width={30} height={6} rx={2} fill={color} />
      <rect x={16} y={0} width={5} height={10} rx={1} fill={color} />
      <rect x={8} y={0} width={5} height={8} rx={1} fill={color} />
    </g>
  );
}

/** A check mark. */
export function Check({ x, y, s = 1, color = GREEN_LIT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <path
      d={`M${x - 16 * s},${y} L${x - 4 * s},${y + 12 * s} L${x + 18 * s},${y - 14 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={7 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

// ── text width, estimated (the stage font is a proportional sans) ──
const NARROW = new Set(Array.from("iljtfI!.,:;'|"));
const WIDE = new Set(Array.from('mwMW'));
/** Roughly how wide a string is in the UI font at weight 600, erring a little wide. */
export function textWidth(str: string, size: number): number {
  let em = 0;
  for (const c of Array.from(str)) {
    if (c === ' ') em += 0.28;
    else if (NARROW.has(c)) em += 0.3;
    else if (WIDE.has(c)) em += c === c.toUpperCase() ? 0.98 : 0.86;
    else if (c >= 'A' && c <= 'Z') em += 0.72;
    else if (c === '<' || c === '>') em += 0.62;
    else if (c === '/') em += 0.38;
    else em += 0.58;
  }
  return em * size;
}

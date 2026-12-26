// The Budget App: the parts every chapter shares. The gold transaction tag, the blue job card, the four category
// colours, the red alert bell, the fingerprint a password becomes, the key ring, the phone, the bank vault and the
// glass meters the bins turn into.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ---------------------------------------------------------------------------------------------------------------
// Colours. Gold is money moving, blue is slow work waiting, red is only ever the alert (or a line crossed), green
// is right. The four categories never change colour.
// ---------------------------------------------------------------------------------------------------------------
export const INK = '#f2f4f8';
export const DIM = '#a3adbd';
export const GOLD = '#c79100';
export const GOLD_HI = '#f3c64f';
export const BLUE = '#4f8fd6';
export const BLUE_HI = '#9cc3f2';
export const RED = '#e5484d';
export const RED_HI = '#ff7a7e';
export const GOOD = '#34d399';
export const GREY = '#8a93a3';
export const WARM_BOX = '#f0a531';
export const HALO = '#07080c';

export type Cat = 'housing' | 'food' | 'gas' | 'shopping';
export const CATS: Cat[] = ['housing', 'food', 'gas', 'shopping'];
export const CAT_COLOR: Record<Cat, string> = {
  housing: '#8a7dd8',
  food: '#4caf7d',
  gas: '#e07b39',
  shopping: '#2bb0c9',
};
/** lighter versions, for text and rims */
export const CAT_HI: Record<Cat, string> = {
  housing: '#b3a9f0',
  food: '#7fd6a5',
  gas: '#f6a56d',
  shopping: '#6fd6e9',
};

// The budget meters, shared by chapters 2 and 3 so chapter 3 opens exactly where chapter 2 ends.
export const METER_X: Record<Cat, number> = { housing: 700, food: 850, gas: 1000, shopping: 1150 };
export const METER_W = 110;
export const METER_BOT = 540;
export const METER_TOP = 205;
export const PX_PER_DOLLAR = 1.25;
export const meterY = (dollars: number): number => METER_BOT - dollars * PX_PER_DOLLAR;
export const INCOME = 600;
export const TEMPLATE: Record<Cat, number> = { housing: 0.4, food: 0.2, gas: 0.1, shopping: 0.2 };

// ---------------------------------------------------------------------------------------------------------------
// Small helpers.
// ---------------------------------------------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, given one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread - 1) - i, 0, 1);
/** fixed pseudo-random number in 0..1 from an integer */
export const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const fmt = (n: number): string => Math.round(n).toLocaleString('en-US');

// ---------------------------------------------------------------------------------------------------------------
// Gradients. Each chapter renders <Defs id="sds-mint-N" /> once and passes the same id to the parts.
// ---------------------------------------------------------------------------------------------------------------
export function Defs({ id, children }: { id: string; children?: ReactNode }) {
  const glow = (name: string, c: string) => (
    <radialGradient key={name} id={`${id}-${name}`}>
      <stop offset="0" stopColor={c} stopOpacity="0.55" />
      <stop offset="0.45" stopColor={c} stopOpacity="0.18" />
      <stop offset="1" stopColor={c} stopOpacity="0" />
    </radialGradient>
  );
  return (
    <defs>
      {glow('glowGold', GOLD_HI)}
      {glow('glowBlue', BLUE)}
      {glow('glowRed', RED)}
      {glow('glowGood', GOOD)}
      {glow('glowWhite', '#dfe8ff')}
      {CATS.map((c) => glow(`glow-${c}`, CAT_COLOR[c]))}
      <linearGradient id={`${id}-tag`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a2e10" />
        <stop offset="1" stopColor="#1c1607" />
      </linearGradient>
      <linearGradient id={`${id}-tagGrey`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2b2f37" />
        <stop offset="1" stopColor="#17191e" />
      </linearGradient>
      <linearGradient id={`${id}-job`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6aa6ea" />
        <stop offset="1" stopColor="#3468a8" />
      </linearGradient>
      <linearGradient id={`${id}-glassV`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.18" stopColor="#ffffff" stopOpacity="0.05" />
        <stop offset="0.7" stopColor="#ffffff" stopOpacity="0.02" />
        <stop offset="0.9" stopColor="#ffffff" stopOpacity="0.1" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0.03" />
      </linearGradient>
      <linearGradient id={`${id}-liquidShade`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#000" stopOpacity="0.25" />
        <stop offset="0.3" stopColor="#fff" stopOpacity="0.18" />
        <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.35" />
      </linearGradient>
      <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d8dde6" />
        <stop offset="0.45" stopColor="#8a929f" />
        <stop offset="1" stopColor="#4a505a" />
      </linearGradient>
      <radialGradient id={`${id}-vault`} cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#7d8796" />
        <stop offset="0.6" stopColor="#4a525e" />
        <stop offset="1" stopColor="#262b33" />
      </radialGradient>
      {children}
    </defs>
  );
}

/** A soft glow: one circle filled with a radial gradient. */
export function Glow({ id, name, x, y, r, opacity = 1 }: { id: string; name: string; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-${name})`} opacity={opacity} />;
}

// ---------------------------------------------------------------------------------------------------------------
// A readable label: bold, with a dark halo so it holds over marks and on either theme.
// ---------------------------------------------------------------------------------------------------------------
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  opacity = 1,
  anchor = 'middle',
  weight = 650,
  mono = false,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  italic?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={opacity}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : FONT}
      fontStyle={italic ? 'italic' : undefined}
      stroke={HALO}
      strokeWidth={size * 0.2}
      strokeOpacity={0.75}
      strokeLinejoin="round"
      paintOrder="stroke"
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The transaction tag: seller on the left, amount on the right, gold edge. `tone` greys it for a stranger, or edges
// it with a category colour once it is named.
// ---------------------------------------------------------------------------------------------------------------
export const TAG_W = 190;
export const TAG_H = 54;
export function Tag({
  id,
  x,
  y,
  seller,
  amount,
  scale = 1,
  opacity = 1,
  rot = 0,
  tone,
  w = TAG_W,
  glow = 0,
}: {
  id: string;
  x: number;
  y: number;
  seller: string;
  amount: string;
  scale?: number;
  opacity?: number;
  rot?: number;
  tone?: string;
  w?: number;
  glow?: number;
}) {
  if (opacity <= 0.001 || scale <= 0.001) return null;
  const grey = tone === 'grey';
  const edge = grey ? '#9aa1ad' : (tone ?? GOLD);
  const h = TAG_H;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      {glow > 0 && <circle r={w * 0.7} fill={`url(#${id}-glowGold)`} opacity={glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill={`url(#${id}-${grey ? 'tagGrey' : 'tag'})`} stroke={edge} strokeWidth={3} strokeDasharray={grey ? '7 5' : undefined} />
      <rect x={-w / 2 + 4} y={-h / 2 + 3} width={w - 8} height={4} rx={2} fill="#fff" opacity={0.08} />
      <circle cx={-w / 2 + 16} cy={0} r={5} fill="none" stroke={edge} strokeWidth={2} opacity={0.8} />
      <text x={-w / 2 + 30} y={1} fontSize={23} fontWeight={650} fill={grey ? '#c9ced6' : INK} fontFamily={FONT} dominantBaseline="middle">
        {seller}
      </text>
      <text x={w / 2 - 14} y={1} fontSize={23} fontWeight={750} fill={grey ? '#c9ced6' : GOLD_HI} fontFamily={FONT} textAnchor="end" dominantBaseline="middle">
        {amount}
      </text>
    </g>
  );
}

/** A plain gold tag with no words, for streams of many. */
export function TagMark({ x, y, scale = 1, opacity = 1, color = GOLD }: { x: number; y: number; scale?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <rect x={-22} y={-9} width={44} height={18} rx={6} fill="#2a210b" stroke={color} strokeWidth={2.5} />
      <rect x={-12} y={-2} width={14} height={4} rx={2} fill={color} opacity={0.7} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The job card: blue, folded corner, the word job.
// ---------------------------------------------------------------------------------------------------------------
export function JobCard({ id, x, y, scale = 1, opacity = 1, rot = 0, glow = 0, word = true }: { id: string; x: number; y: number; scale?: number; opacity?: number; rot?: number; glow?: number; word?: boolean }) {
  if (opacity <= 0.001 || scale <= 0.001) return null;
  const w = 96;
  const h = 68;
  const f = 18;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      {glow > 0 && <circle r={90} fill={`url(#${id}-glowBlue)`} opacity={glow} />}
      <path d={`M${-w / 2},${-h / 2} H${w / 2 - f} L${w / 2},${-h / 2 + f} V${h / 2} H${-w / 2} Z`} fill={`url(#${id}-job)`} stroke={BLUE_HI} strokeWidth={2} />
      <path d={`M${w / 2 - f},${-h / 2} V${-h / 2 + f} H${w / 2} Z`} fill="#bcd6f5" opacity={0.85} />
      {word && (
        <text x={-4} y={3} fontSize={26} fontWeight={750} fill="#f5f9ff" fontFamily={FONT} textAnchor="middle" dominantBaseline="middle">
          job
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The alert bell. `ring` swings it (degrees); `glow` lights it.
// ---------------------------------------------------------------------------------------------------------------
export function Bell({ id, x, y, size = 60, ring = 0, opacity = 1, glow = 0, color = RED }: { id: string; x: number; y: number; size?: number; ring?: number; opacity?: number; glow?: number; color?: string }) {
  if (opacity <= 0.001 || size <= 0.5) return null;
  const s = size / 60;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      {glow > 0 && <circle r={70} fill={`url(#${id}-glowRed)`} opacity={glow} />}
      <g transform={`rotate(${ring} 0 -30)`}>
        <circle cx={0} cy={-31} r={5} fill={color} />
        <path d="M-24,14 C-24,-8 -20,-26 0,-27 C20,-26 24,-8 24,14 L31,22 H-31 Z" fill={color} stroke={RED_HI} strokeWidth={2} />
        <path d="M-14,8 C-14,-6 -11,-17 -2,-20" stroke="#fff" strokeOpacity={0.4} strokeWidth={4} fill="none" strokeLinecap="round" />
        <circle cx={ring * 0.25} cy={29} r={7} fill={color} stroke={RED_HI} strokeWidth={1.5} />
      </g>
      {glow > 0.05 && (
        <g stroke={RED_HI} strokeWidth={4} strokeLinecap="round" fill="none" opacity={glow}>
          <path d="M-40,-24 Q-48,-6 -40,12" />
          <path d="M40,-24 Q48,-6 40,12" />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The fingerprint a password becomes: broken concentric loops, the same every time.
// ---------------------------------------------------------------------------------------------------------------
const PRINT: { rx: number; ry: number; a0: number; a1: number }[] = Array.from({ length: 7 }, (_, i) => {
  const gap = 0.5 + hash(i + 3) * 1.1;
  const at = hash(i + 11) * Math.PI * 2;
  return { rx: 0.18 + i * 0.13, ry: (0.18 + i * 0.13) * 1.28, a0: at + gap / 2, a1: at + Math.PI * 2 - gap / 2 };
});
export function Fingerprint({ x, y, r, color = '#b8c0cc', opacity = 1, width = 3, draw = 1 }: { x: number; y: number; r: number; color?: string; opacity?: number; width?: number; draw?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round">
      {PRINT.map((p, i) => {
        const a1 = p.a0 + (p.a1 - p.a0) * clamp(draw * 1.4 - i * 0.06);
        if (a1 <= p.a0 + 0.01) return null;
        const large = a1 - p.a0 > Math.PI ? 1 : 0;
        const sx = Math.cos(p.a0) * p.rx * r;
        const sy = Math.sin(p.a0) * p.ry * r * 0.8;
        const ex = Math.cos(a1) * p.rx * r;
        const ey = Math.sin(a1) * p.ry * r * 0.8;
        return <path key={i} d={`M${sx},${sy} A${p.rx * r},${p.ry * r * 0.8} 0 ${large} 1 ${ex},${ey}`} />;
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A key, and a ring of three.
// ---------------------------------------------------------------------------------------------------------------
export function Key({ x, y, scale = 1, rot = 0, color = GOLD_HI, opacity = 1 }: { x: number; y: number; scale?: number; rot?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      <circle cx={0} cy={0} r={13} fill="none" stroke={color} strokeWidth={6} />
      <path d="M13,0 H58 M44,0 V11 M53,0 V9" stroke={color} strokeWidth={6} strokeLinecap="round" fill="none" />
    </g>
  );
}
export function KeyRing({ x, y, scale = 1, spin = 0, opacity = 1 }: { x: number; y: number; scale?: number; spin?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const colorsK = [GOLD_HI, '#e7d7a8', '#d9a93a'];
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <circle r={16} fill="none" stroke="#cfd5de" strokeWidth={4} />
      {[0, 1, 2].map((i) => {
        const a = spin + i * 120 + 90;
        const r = (a * Math.PI) / 180;
        return <Key key={i} x={Math.cos(r) * 16} y={Math.sin(r) * 16} rot={a} scale={0.85} color={colorsK[i]} />;
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A phone, a bank vault door.
// ---------------------------------------------------------------------------------------------------------------
export function Phone({ x, y, w = 120, h = 220, opacity = 1, lit = 0, children }: { x: number; y: number; w?: number; h?: number; opacity?: number; lit?: number; children?: ReactNode }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.17} fill="#1a1f29" stroke="#8b95a6" strokeWidth={3} />
      <rect x={-w / 2 + 8} y={-h / 2 + 16} width={w - 16} height={h - 34} rx={w * 0.09} fill="#0e1622" />
      <rect x={-w / 2 + 8} y={-h / 2 + 16} width={w - 16} height={h - 34} rx={w * 0.09} fill={GOLD_HI} opacity={0.06 + lit * 0.18} />
      <rect x={-w * 0.12} y={-h / 2 + 6} width={w * 0.24} height={4} rx={2} fill="#4b5363" />
      {children}
    </g>
  );
}

export function Vault({ id, x, y, r, open = 0, shake = 0, opacity = 1, spin = 0 }: { id: string; x: number; y: number; r: number; open?: number; shake?: number; opacity?: number; spin?: number }) {
  if (opacity <= 0.001) return null;
  // the door swings on its left hinge: it narrows to a sliver as it opens, uncovering a lit doorway
  const sx = 1 - 0.82 * open;
  return (
    <g transform={`translate(${x + shake} ${y})`} opacity={opacity}>
      <circle r={r * 1.12} fill="#1c2027" stroke="#5b6472" strokeWidth={4} />
      <circle r={r * 0.98} fill="#0b0d10" />
      {open > 0.01 && <circle r={r * 0.96} fill={`url(#${id}-glowGold)`} opacity={open} />}
      <g transform={`translate(${-r * 0.98} 0) scale(${sx} 1) translate(${r * 0.98} 0)`}>
        <circle r={r * 0.98} fill={`url(#${id}-vault)`} stroke="#9aa3b1" strokeWidth={3} />
        <circle r={r * 0.78} fill="none" stroke="#2a3038" strokeWidth={3} opacity={0.8} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <circle key={i} cx={Math.cos(a) * r * 0.88} cy={Math.sin(a) * r * 0.88} r={r * 0.035} fill="#c3cad4" opacity={0.7} />;
        })}
        <g transform={`rotate(${spin})`} stroke="#d5dbe3" strokeWidth={r * 0.06} strokeLinecap="round">
          {[0, 60, 120].map((a) => (
            <line key={a} x1={Math.cos((a * Math.PI) / 180) * r * 0.42} y1={Math.sin((a * Math.PI) / 180) * r * 0.42} x2={-Math.cos((a * Math.PI) / 180) * r * 0.42} y2={-Math.sin((a * Math.PI) / 180) * r * 0.42} />
          ))}
        </g>
        <circle r={r * 0.14} fill="#aab2bd" stroke="#e6eaf0" strokeWidth={2} />
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The budget meter: a glass tube with a coloured liquid level and, when it has one, a dashed budget line.
// `bin` (0..1) squashes it into a short open bin, as it is in chapter 2 before it becomes a meter.
// ---------------------------------------------------------------------------------------------------------------
export function Meter({
  id,
  cat,
  x,
  top,
  bottom,
  w,
  level,
  opacity = 1,
  dim = 0,
  over,
  liquid,
}: {
  id: string;
  cat: Cat;
  x: number;
  top: number;
  bottom: number;
  w: number;
  /** y of the liquid surface (bottom = empty) */
  level: number;
  opacity?: number;
  dim?: number;
  /** y above which the liquid turns red (a crossed line) */
  over?: number;
  liquid?: string;
}) {
  if (opacity <= 0.001) return null;
  const c = CAT_COLOR[cat];
  const hi = CAT_HI[cat];
  const L = x - w / 2;
  const h = bottom - top;
  const lv = Math.min(bottom, Math.max(top, level));
  const fillC = liquid ?? c;
  const clipId = `${id}-mclip-${cat}`;
  return (
    <g opacity={opacity * (1 - dim * 0.6)}>
      <clipPath id={clipId}>
        <rect x={L + 4} y={top} width={w - 8} height={h - 4} rx={w * 0.16} />
      </clipPath>
      <rect x={L} y={top} width={w} height={h} rx={w * 0.2} fill="#0d1118" opacity={0.85} />
      <g clipPath={`url(#${clipId})`}>
        {lv < bottom && (
          <>
            <rect x={L} y={lv} width={w} height={bottom - lv} fill={fillC} opacity={0.9} />
            {over !== undefined && lv < over && <rect x={L} y={lv} width={w} height={over - lv} fill={RED} />}
            <rect x={L} y={lv} width={w} height={bottom - lv} fill={`url(#${id}-liquidShade)`} />
            <ellipse cx={x} cy={lv} rx={w / 2} ry={5} fill="#fff" opacity={0.22} />
          </>
        )}
      </g>
      <rect x={L} y={top} width={w} height={h} rx={w * 0.2} fill={`url(#${id}-glassV)`} stroke={hi} strokeWidth={3} strokeOpacity={0.85} />
      <ellipse cx={x} cy={top + 2} rx={w / 2 - 3} ry={6} fill="none" stroke={hi} strokeWidth={2} opacity={0.6} />
    </g>
  );
}

/** A dashed budget line across a meter. */
export function BudgetLine({ x, w, y, color, opacity = 1, grow = 1, width = 4 }: { x: number; w: number; y: number; color: string; opacity?: number; grow?: number; width?: number }) {
  if (opacity <= 0.001 || grow <= 0.001) return null;
  const half = (w / 2 + 14) * grow;
  return <line x1={x - half} x2={x + half} y1={y} y2={y} stroke={color} strokeWidth={width} strokeDasharray="10 6" opacity={opacity} strokeLinecap="round" />;
}

// ---------------------------------------------------------------------------------------------------------------
// The funnel outline (the dictionary), used small in chapter 3's recap.
// ---------------------------------------------------------------------------------------------------------------
export function FunnelIcon({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M-24,-18 H24 L5,4 V20 L-5,24 V4 Z"
      fill="none"
      stroke={color}
      strokeWidth={4 / s}
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

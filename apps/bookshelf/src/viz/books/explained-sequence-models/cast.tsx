// Sequence Models: the recurring cast. Memory (a glowing glass disc that fills orange for positive, blue for
// negative), blame (a coral ribbon), the clue (a gold diamond with a plus), noise (small grey dots), the plain net
// (a memory disc with a red rim) and the gated cell (a disc riding a belt with two doors). Every chapter draws
// these, so the same thing keeps the same shape, colour and name.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';
import type { ChannelRef, Timeline } from '../../core';

export const MEM = '#e07b1a';
export const MEM_LIT = '#ffb35c';
export const MEM_NEG = '#3b8cf0';
export const MEM_NEG_LIT = '#8cc4ff';
export const BLAME = '#ff6b5a';
export const CLUE = '#f2c744';
export const NOISE = '#8a8f98';
export const PLAIN = '#e5484d';
export const RIGHT = '#34d399';
export const INK = colors.TEXT;
export const SOFT = '#b8c2d2';
export const DIM = '#5a6478';
export const GLASS = '#1a2130';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** progress of item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 over u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};

/** Mix two '#rrggbb' colours. */
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** A channel that is 0, rises to 1 at `on` and (optionally) falls back to 0 at `off`. */
export function vis(tl: Timeline, name: string, on: number, off?: number, din = 0.5, dout = 0.5): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at: on, dur: din, ease: ease.enter });
  if (off !== undefined) tl.tween(ch, 0, { at: off, dur: dout, ease: ease.move });
  return ch;
}

/** Gradients for the cast. Render once per chapter with that chapter's id prefix. */
export function CastDefs({ uid }: { uid: string }) {
  const glow = (id: string, c: string, a = 0.55) => (
    <radialGradient id={`${uid}-${id}`}>
      <stop offset="0" stopColor={c} stopOpacity={a} />
      <stop offset="0.45" stopColor={c} stopOpacity={a * 0.32} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  );
  const core = (id: string, hi: string, lit: string, base: string, deep: string) => (
    <radialGradient id={`${uid}-${id}`} cx="0.4" cy="0.35" r="0.7">
      <stop offset="0" stopColor={hi} />
      <stop offset="0.3" stopColor={lit} />
      <stop offset="0.78" stopColor={base} />
      <stop offset="1" stopColor={deep} />
    </radialGradient>
  );
  return (
    <defs>
      {glow('glowMem', MEM_LIT)}
      {glow('glowNeg', MEM_NEG_LIT)}
      {glow('glowBlame', BLAME, 0.6)}
      {glow('glowClue', CLUE, 0.6)}
      {glow('glowPlain', PLAIN, 0.5)}
      {glow('glowRight', RIGHT, 0.5)}
      {core('coreMem', '#fff1dc', MEM_LIT, MEM, '#7a3a05')}
      {core('coreNeg', '#e6f2ff', MEM_NEG_LIT, MEM_NEG, '#123c78')}
      <radialGradient id={`${uid}-glass`} cx="0.38" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#3a4458" />
        <stop offset="0.55" stopColor="#1c2333" />
        <stop offset="1" stopColor="#0d1119" />
      </radialGradient>
      <linearGradient id={`${uid}-clue`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff3bf" />
        <stop offset="0.45" stopColor={CLUE} />
        <stop offset="1" stopColor="#9c7410" />
      </linearGradient>
      <radialGradient id={`${uid}-noise`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#d5d9e0" />
        <stop offset="0.6" stopColor={NOISE} />
        <stop offset="1" stopColor="#4a4f58" />
      </radialGradient>
      <linearGradient id={`${uid}-belt`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffcf94" />
        <stop offset="0.25" stopColor={MEM} />
        <stop offset="0.8" stopColor="#8a4208" />
        <stop offset="1" stopColor="#4a2304" />
      </linearGradient>
    </defs>
  );
}

/** Soft glow behind something. */
export function Glow({ uid, x, y, r, kind = 'Mem', o = 1 }: { uid: string; x: number; y: number; r: number; kind?: string; o?: number }) {
  if (o <= 0.001) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-glow${kind})`} opacity={o} />;
}

/**
 * The memory disc: a dark glass disc whose glowing core grows and brightens with |v|.
 * v > 0 fills orange, v < 0 fills blue. `rim` overrides the rim colour (red for the plain net).
 */
export function MemoryDisc({
  uid,
  x,
  y,
  r,
  v,
  o = 1,
  rim,
  rimW = 2.5,
  glow = 1,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  v: number;
  o?: number;
  rim?: string;
  rimW?: number;
  glow?: number;
}) {
  if (o <= 0.001) return null;
  const a = Math.min(1, Math.abs(v));
  const neg = v < 0;
  const coreR = r * (0.12 + 0.8 * Math.sqrt(a));
  return (
    <g opacity={o}>
      {a > 0.02 && glow > 0 && (
        <circle cx={x} cy={y} r={r * (1.5 + 0.9 * a)} fill={`url(#${uid}-glow${neg ? 'Neg' : 'Mem'})`} opacity={glow * (0.35 + 0.65 * a)} />
      )}
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-glass)`} />
      {a > 0.01 && <circle cx={x} cy={y} r={coreR} fill={`url(#${uid}-${neg ? 'coreNeg' : 'coreMem'})`} opacity={0.55 + 0.45 * a} />}
      <circle cx={x} cy={y} r={r} fill="none" stroke={rim ?? (neg ? MEM_NEG_LIT : MEM_LIT)} strokeWidth={rimW} strokeOpacity={rim ? 1 : 0.45 + 0.5 * a} />
      <ellipse cx={x - r * 0.3} cy={y - r * 0.42} rx={r * 0.36} ry={r * 0.16} fill="#ffffff" opacity={0.13} />
    </g>
  );
}

/** The clue: a gold diamond with a plus. */
export function Clue({ uid, x, y, s, o = 1, glow = 1 }: { uid: string; x: number; y: number; s: number; o?: number; glow?: number }) {
  if (o <= 0.001) return null;
  return (
    <g opacity={o}>
      {glow > 0 && <circle cx={x} cy={y} r={s * 2.2} fill={`url(#${uid}-glowClue)`} opacity={glow} />}
      <path d={`M${x},${y - s} L${x + s},${y} L${x},${y + s} L${x - s},${y} Z`} fill={`url(#${uid}-clue)`} stroke="#fff3bf" strokeWidth={1.5} />
      <path d={`M${x - s * 0.42},${y} H${x + s * 0.42} M${x},${y - s * 0.42} V${y + s * 0.42}`} stroke="#5a3f00" strokeWidth={Math.max(2, s * 0.16)} strokeLinecap="round" />
    </g>
  );
}

/** One noise dot. */
export function NoiseDot({ uid, x, y, r = 8, o = 1 }: { uid: string; x: number; y: number; r?: number; o?: number }) {
  if (o <= 0.001) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-noise)`} opacity={o} />;
}

/** A stage label. Sizes are stage px; nothing under 20. */
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  o = 1,
  anchor = 'middle',
  weight = 600,
  font = ui,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  font?: string;
}) {
  if (o <= 0.001) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={color} opacity={o} textAnchor={anchor} fontWeight={weight} fontFamily={font}>
      {children}
    </text>
  );
}

/** tanh S-curve as a path, centred at (cx, cy), half-width w for x in [-xr, xr], half-height h. */
export function tanhPath(cx: number, cy: number, w: number, h: number, xr = 3, n = 48) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = -xr + (2 * xr * i) / n;
    d += `${i ? 'L' : 'M'}${(cx + (x / xr) * w).toFixed(1)},${(cy - Math.tanh(x) * h).toFixed(1)}`;
  }
  return d;
}

/** A padlock. */
export function Lock({ x, y, s, o = 1, color = INK, shut = 1 }: { x: number; y: number; s: number; o?: number; color?: string; shut?: number }) {
  if (o <= 0.001) return null;
  const lift = (1 - shut) * s * 0.35;
  return (
    <g opacity={o}>
      <path
        d={`M${x - s * 0.32},${y - lift} V${y - s * 0.38 - lift} A${s * 0.32},${s * 0.32} 0 0 1 ${x + s * 0.32},${y - s * 0.38 - lift} V${y - lift * 0.2}`}
        fill="none"
        stroke={color}
        strokeWidth={s * 0.11}
        strokeLinecap="round"
      />
      <rect x={x - s * 0.46} y={y - s * 0.05} width={s * 0.92} height={s * 0.68} rx={s * 0.1} fill={color} />
      <circle cx={x} cy={y + s * 0.26} r={s * 0.08} fill="#1a1a1a" />
    </g>
  );
}

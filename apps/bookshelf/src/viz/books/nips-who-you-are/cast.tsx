// Who You Are: the recurring cast. The magenta key bar (the book's one public key, 32 pairs of hex), the coats that wrap
// round it as rings (profile gold, alphabet teal, name blue, follows green, proofs orange), the white event card with its
// magenta seal, the grey relay shelf, and a few small marks (ticks, crosses, arrows, people, a phone, a padlock).
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';

// ───────────────────────── the key ─────────────────────────
/** NIP-19's own example key, used for "you" throughout the book. */
export const PUBKEY = '3bf0c63fcb93463407af97a5e5ee64fa883d107ef9e558472c4eb9aaaefa459d';
export const PAIRS = Array.from({ length: 32 }, (_, i) => PUBKEY.slice(i * 2, i * 2 + 2));
export const KEY_SHORT = '3bf0c63f…459d';
export const PK_BYTES = PAIRS.map((p) => parseInt(p, 16));

// ───────────────────────── bech32 (BIP-173), computed, not typed ─────────────────────────
export const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
function polymod(values: number[]): number {
  let chk = 1;
  for (const v of values) {
    const b = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((b >> i) & 1) chk ^= GEN[i];
  }
  return chk;
}
const hrpExpand = (hrp: string) => [...[...hrp].map((c) => c.charCodeAt(0) >> 5), 0, ...[...hrp].map((c) => c.charCodeAt(0) & 31)];
export function convertBits(bytes: number[], from: number, to: number): number[] {
  let acc = 0;
  let bits = 0;
  const out: number[] = [];
  for (const b of bytes) {
    acc = (acc << from) | b;
    bits += from;
    while (bits >= to) {
      bits -= to;
      out.push((acc >> bits) & ((1 << to) - 1));
    }
  }
  if (bits > 0) out.push((acc << (to - bits)) & ((1 << to) - 1));
  return out;
}
export function bech32Encode(hrp: string, bytes: number[]): string {
  const words = convertBits(bytes, 8, 5);
  const mod = polymod([...hrpExpand(hrp), ...words, 0, 0, 0, 0, 0, 0]) ^ 1;
  const checksum = Array.from({ length: 6 }, (_, i) => (mod >> (5 * (5 - i))) & 31);
  return `${hrp}1${[...words, ...checksum].map((c) => CHARSET[c]).join('')}`;
}
export const NPUB = bech32Encode('npub', PK_BYTES);
// NIP-19's own test vector: fail loudly if the encoder is wrong.
if (NPUB !== 'npub180cvv07tjdrrgpa0j7j7tmnyl2yr6yr7l8j4s3evf6u64th6gkwsyjh6w6') throw new Error(`bech32 self-test failed: ${NPUB}`);
/** the 52 five-bit numbers of the key */
export const WORDS5 = convertBits(PK_BYTES, 8, 5);
export const NPUB_DATA = NPUB.slice(5, 5 + 52);
export const NPUB_SUM = NPUB.slice(5 + 52);
export const NPUB_SHORT = 'npub180cvv0…';
/** 256 bits, most significant first */
export const BITS = PK_BYTES.flatMap((b) => Array.from({ length: 8 }, (_, i) => (b >> (7 - i)) & 1));

// ───────────────────────── palette ─────────────────────────
export const KEY = '#b0277a';
export const KEY_HI = '#e0479f';
export const KEY_RIM = '#ff9fd2';
export const KEY_DEEP = '#5e0f40';
export const GOLD = '#fbbf24';
export const TEAL = '#2dd4bf';
export const BLUE = '#60a5fa';
export const GREEN = '#34d399';
export const ORANGE = '#fb923c';
/** trouble */
export const BAD = '#fb7185';
/** right */
export const GOOD = '#4ade80';
export const INK = '#eef2f7';
export const DIM = '#a3aec2';
export const GREY = '#8a8f98';
export const NIGHT = '#0c1120';
export const PAPER = '#f6f2ea';
export const PAPER_INK = '#1c2333';
export const PAPER_DIM = '#6b7385';
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
/** monospace advance, as a share of the font size */
export const CH = 0.6;
export const mw = (text: string | number, size: number) => (typeof text === 'number' ? text : [...text].length) * size * CH;

export const COAT = {
  profile: { color: GOLD, label: 'profile' },
  alphabet: { color: TEAL, label: 'alphabet' },
  name: { color: BLUE, label: 'name at a domain' },
  follows: { color: GREEN, label: 'follows' },
  proofs: { color: ORANGE, label: 'proofs' },
} as const;

// ───────────────────────── small math ─────────────────────────
export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** item i of n driven by one 0..1 channel */
export const stag = (p: number, i: number, n: number, w = 0.35) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
/** a bump that rises and falls back over 0..1 */
export const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI));

// ───────────────────────── defs ─────────────────────────
export function CastDefs({ id }: { id: string }) {
  const coat = (name: string, c: string) => (
    <linearGradient key={name} id={`${id}-coat-${name}`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={mix(c, '#ffffff', 0.35)} />
      <stop offset="0.45" stopColor={c} />
      <stop offset="1" stopColor={mix(c, '#000000', 0.35)} />
    </linearGradient>
  );
  return (
    <defs>
      <linearGradient id={`${id}-key`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={KEY_HI} />
        <stop offset="0.5" stopColor={KEY} />
        <stop offset="1" stopColor="#7c1655" />
      </linearGradient>
      <linearGradient id={`${id}-alt`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7a86a0" />
        <stop offset="0.5" stopColor="#566078" />
        <stop offset="1" stopColor="#363d4f" />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.28" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}-halo`}>
        <stop offset="0" stopColor={KEY} stopOpacity="0.55" />
        <stop offset="1" stopColor={KEY} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-halo-good`}>
        <stop offset="0" stopColor={GOOD} stopOpacity="0.45" />
        <stop offset="1" stopColor={GOOD} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fdfbf6" />
        <stop offset="1" stopColor="#e7e1d3" />
      </linearGradient>
      <linearGradient id={`${id}-relay`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a3f4a" />
        <stop offset="1" stopColor="#23272f" />
      </linearGradient>
      <linearGradient id={`${id}-slate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1f2738" />
        <stop offset="1" stopColor="#141a27" />
      </linearGradient>
      {coat('gold', GOLD)}
      {coat('teal', TEAL)}
      {coat('blue', BLUE)}
      {coat('green', GREEN)}
      {coat('orange', ORANGE)}
    </defs>
  );
}
const COAT_GRAD: Record<string, string> = { [GOLD]: 'gold', [TEAL]: 'teal', [BLUE]: 'blue', [GREEN]: 'green', [ORANGE]: 'orange' };

// ───────────────────────── text ─────────────────────────
export function T({
  x,
  y,
  size = 28,
  color = INK,
  weight = 600,
  anchor = 'start',
  o = 1,
  mono = false,
  italic = false,
  spacing,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  o?: number;
  mono?: boolean;
  italic?: boolean;
  spacing?: number;
  children: ReactNode;
}) {
  if (o <= 0.005) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      fontWeight={weight}
      textAnchor={anchor}
      opacity={clamp(o)}
      fontFamily={mono ? MONO : UI}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
    >
      {children}
    </text>
  );
}

/** "an example" and the like: one small readable label beside made-up values */
export function Example({ x, y, o = 1, anchor = 'start', children }: { x: number; y: number; o?: number; anchor?: 'start' | 'middle' | 'end'; children: ReactNode }) {
  return (
    <T x={x} y={y} size={22} color={DIM} weight={500} italic anchor={anchor} o={o}>
      {children}
    </T>
  );
}

// ───────────────────────── the key bar ─────────────────────────
export const KEY_FULL = { w: 960, h: 150, r: 40, fs: 34, adv: 56 };
export const KEY_PILL = { w: 440, h: 100, r: 34, fs: 40 };
/** size of the key bar at scale s, full (short = 0) or pill (short = 1) */
export function keyBox(s: number, short = 0) {
  return { w: lerp(KEY_FULL.w, KEY_PILL.w, short) * s, h: lerp(KEY_FULL.h, KEY_PILL.h, short) * s, r: lerp(KEY_FULL.r, KEY_PILL.r, short) * s };
}
/** centre of pair i in a full key bar at the origin, scale 1 */
export function pairPos(i: number): Pt {
  const row = Math.floor(i / 16);
  const col = i % 16;
  const x0 = -(15 * KEY_FULL.adv + 2 * KEY_FULL.fs * CH) / 2;
  return [x0 + col * KEY_FULL.adv + KEY_FULL.fs * CH, row === 0 ? -11 : 36];
}

export function KeyBar({
  id,
  x,
  y,
  s = 1,
  o = 1,
  short = 0,
  glow = 0,
  sheen = -1,
  lit,
  pairColor,
  pairO,
  alt = false,
  text,
  hexOff = false,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  o?: number;
  /** 0 = 64 hex characters, 1 = the short form */
  short?: number;
  glow?: number;
  /** 0..1 position of a light band sweeping across, outside that range: none */
  sheen?: number;
  /** pairs counted so far (all, when absent) */
  lit?: number;
  pairColor?: (i: number) => string | undefined;
  pairO?: (i: number) => number;
  /** a different, made-up key: slate instead of magenta */
  alt?: boolean;
  /** the pill's text, for the made-up key */
  text?: string;
  /** draw the body only */
  hexOff?: boolean;
}) {
  if (o <= 0.005) return null;
  const b = keyBox(s, short);
  const hexO = clamp(1 - short * 2);
  const shortO = clamp(short * 2 - 1);
  const clip = `${id}-keyclip-${Math.round(x)}-${Math.round(y)}`;
  const body = alt ? `url(#${id}-alt)` : `url(#${id}-key)`;
  const rim = alt ? '#b7c0d4' : KEY_RIM;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y})`}>
      <ellipse cx={0} cy={b.h * 0.15} rx={b.w * 0.62} ry={b.h * 1.25} fill={alt ? 'none' : `url(#${id}-halo)`} opacity={0.45 + glow * 0.55} />
      <rect x={-b.w / 2} y={-b.h / 2 + 9 * s} width={b.w} height={b.h} rx={b.r} fill={alt ? '#262b38' : KEY_DEEP} />
      <rect x={-b.w / 2} y={-b.h / 2} width={b.w} height={b.h} rx={b.r} fill={body} />
      <rect x={-b.w / 2 + 6 * s} y={-b.h / 2 + 5 * s} width={b.w - 12 * s} height={b.h * 0.32} rx={b.r * 0.8} fill="#ffffff" opacity={0.1} />
      <rect x={-b.w / 2} y={-b.h / 2} width={b.w} height={b.h} rx={b.r} fill="none" stroke={rim} strokeWidth={2.2 * s + glow * 2} opacity={0.6 + glow * 0.4} />
      {sheen >= 0 && sheen <= 1 && (
        <>
          <clipPath id={clip}>
            <rect x={-b.w / 2} y={-b.h / 2} width={b.w} height={b.h} rx={b.r} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            <rect x={-b.w / 2 - 160 * s + sheen * (b.w + 320 * s)} y={-b.h / 2} width={160 * s} height={b.h} fill={`url(#${id}-sheen)`} transform={`skewX(-18)`} />
          </g>
        </>
      )}
      {hexO > 0.01 && !hexOff && (
        <g opacity={hexO} transform={`scale(${s * Math.min(1, (lerp(KEY_FULL.w, KEY_PILL.w, short) - 60) / 890)},${s})`}>
          {[0, 1].map((row) => (
            <text key={row} y={pairPos(row * 16)[1]} fontSize={KEY_FULL.fs} fontFamily={MONO} fontWeight={600} textAnchor="middle">
              {PAIRS.slice(row * 16, row * 16 + 16).map((p, j) => {
                const i = row * 16 + j;
                const counted = lit === undefined || i < lit;
                const now = lit !== undefined && i === Math.floor(lit) && lit < 32;
                const c = pairColor?.(i) ?? (now ? GOLD : INK);
                return (
                  <tspan key={i} x={pairPos(i)[0]} fill={c} fillOpacity={(counted || now ? 1 : 0.38) * (pairO?.(i) ?? 1)}>
                    {p}
                  </tspan>
                );
              })}
            </text>
          ))}
        </g>
      )}
      {shortO > 0.01 && (
        <text x={0} y={KEY_PILL.fs * 0.36 * s} fontSize={KEY_PILL.fs * s} fontFamily={MONO} fontWeight={700} fill={INK} textAnchor="middle" opacity={shortO}>
          {text ?? KEY_SHORT}
        </text>
      )}
    </g>
  );
}

// ───────────────────────── coats ─────────────────────────
export interface CoatSpec {
  color: string;
  label: string;
  /** 0..1 how far it has wrapped round */
  wrap: number;
  o?: number;
  glow?: number;
  /** an empty dashed outline waiting for a coat */
  empty?: boolean;
  /** opacity of the label inside the band */
  labelO?: number;
  dx?: number;
  dy?: number;
  /** 0..1 flash to white */
  flash?: number;
  /** ring index, when it differs from the position in the list */
  layer?: number;
}
/** centre-line rectangle of coat layer i around a box */
export function coatRect(box: { w: number; h: number; r: number }, i: number, band: number, gap: number) {
  const off = gap + i * band + band / 2;
  return { w: box.w + 2 * off, h: box.h + 2 * off, r: box.r + off };
}
function halfLoop(w: number, h: number, r: number, dir: 1 | -1) {
  // from top centre, round one side, to bottom centre
  const x = (w / 2) * dir;
  const sw = dir === 1 ? 1 : 0;
  return `M0,${-h / 2} L${x - r * dir},${-h / 2} A${r},${r} 0 0 ${sw} ${x},${-h / 2 + r} L${x},${h / 2 - r} A${r},${r} 0 0 ${sw} ${x - r * dir},${h / 2} L0,${h / 2}`;
}
export function Coats({
  id,
  x,
  y,
  box,
  coats,
  band = 40,
  gap = 14,
  labelSize,
}: {
  id: string;
  x: number;
  y: number;
  box: { w: number; h: number; r: number };
  coats: CoatSpec[];
  band?: number;
  gap?: number;
  labelSize?: number;
}) {
  const ls = labelSize ?? Math.max(22, band * 0.6);
  return (
    <g transform={`translate(${x},${y})`}>
      {coats
        .map((c, i) => ({ c, i }))
        .reverse()
        .map(({ c, i }) => {
          const o = c.o ?? 1;
          if (o <= 0.005 || (c.wrap <= 0.001 && !c.empty)) return null;
          const r = coatRect(box, c.layer ?? i, band, gap);
          const grad = COAT_GRAD[c.color] ? `url(#${id}-coat-${COAT_GRAD[c.color]})` : c.color;
          const dash = { pathLength: 1000, strokeDasharray: `${c.wrap * 1000} 1000` };
          const labelY = -r.h / 2 + ls * 0.36;
          const col = c.flash ? mix(c.color, '#ffffff', c.flash) : c.color;
          return (
            <g key={i} opacity={clamp(o)} transform={`translate(${c.dx ?? 0},${c.dy ?? 0})`}>
              {c.empty ? (
                <>
                  <rect x={-r.w / 2 - band / 2} y={-r.h / 2 - band / 2} width={r.w + band} height={r.h + band} rx={r.r + band / 2} fill="none" stroke={c.color} strokeWidth={2.5} strokeDasharray="10 9" />
                  <rect x={-r.w / 2 + band / 2} y={-r.h / 2 + band / 2} width={r.w - band} height={r.h - band} rx={Math.max(2, r.r - band / 2)} fill="none" stroke={c.color} strokeWidth={2.5} strokeDasharray="10 9" />
                  <T x={0} y={labelY} size={ls} color={c.color} weight={800} anchor="middle" o={c.labelO ?? 1}>
                    {c.label}
                  </T>
                </>
              ) : (
                <>
                  {(c.glow ?? 0) > 0.01 &&
                    ([1, -1] as const).map((d) => (
                      <path key={`g${d}`} d={halfLoop(r.w, r.h, r.r, d)} fill="none" stroke={c.color} strokeWidth={band + 22} opacity={0.22 * (c.glow ?? 0)} strokeLinecap="round" {...dash} />
                    ))}
                  {([1, -1] as const).map((d) => (
                    <path key={`b${d}`} d={halfLoop(r.w, r.h, r.r, d)} fill="none" stroke={c.flash ? col : grad} strokeWidth={band - 3} {...dash} />
                  ))}
                  {([1, -1] as const).map((d) => (
                    <path key={`h${d}`} d={halfLoop(r.w - band + 6, r.h - band + 6, Math.max(2, r.r - band / 2 + 3), d)} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.5} {...dash} />
                  ))}
                  <T x={0} y={labelY} size={ls} color={NIGHT} weight={800} anchor="middle" o={(c.labelO ?? 1) * clamp((c.wrap - 0.55) * 3)}>
                    {c.label}
                  </T>
                </>
              )}
            </g>
          );
        })}
    </g>
  );
}

// ───────────────────────── the event card ─────────────────────────
export function Card({ id, x, y, w, h, o = 1, children, lift = 0, tint = 0, tintColor = GOLD }: { id: string; x: number; y: number; w: number; h: number; o?: number; children?: ReactNode; lift?: number; tint?: number; tintColor?: string }) {
  if (o <= 0.005) return null;
  return (
    <g opacity={clamp(o)}>
      <rect x={x + 6} y={y + 12 + lift * 10} width={w} height={h} rx={20} fill="#000000" opacity={0.35 + lift * 0.15} />
      <rect x={x} y={y} width={w} height={h} rx={20} fill={`url(#${id}-paper)`} />
      {tint > 0.01 && <rect x={x} y={y} width={w} height={h} rx={20} fill={tintColor} opacity={tint} />}
      <rect x={x} y={y} width={w} height={h} rx={20} fill="none" stroke="#ffffff" strokeWidth={2} opacity={0.8} />
      {children}
    </g>
  );
}

export function Seal({ x, y, r = 40, o = 1, glow = 0, label = 'signed' }: { x: number; y: number; r?: number; o?: number; glow?: number; label?: string }) {
  if (o <= 0.005) return null;
  const pts = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const rr = i % 2 ? r * 0.9 : r;
    return `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`;
  }).join(' ');
  return (
    <g opacity={clamp(o)}>
      {glow > 0.01 && <circle cx={x} cy={y} r={r * 1.6} fill={KEY} opacity={0.35 * glow} />}
      <polygon points={pts} fill={KEY} stroke={KEY_HI} strokeWidth={2} />
      <circle cx={x} cy={y} r={r * 0.72} fill="none" stroke={KEY_RIM} strokeWidth={2} opacity={0.8} />
      <text x={x} y={y + r * 0.15} fontSize={Math.max(20, r * 0.42)} fontFamily={UI} fontWeight={800} fill="#ffffff" textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

// ───────────────────────── relay ─────────────────────────
export function Relay({ id, x, y, w, h, o = 1, label = 'relay', lit = 0 }: { id: string; x: number; y: number; w: number; h: number; o?: number; label?: string; lit?: number }) {
  if (o <= 0.005) return null;
  return (
    <g opacity={clamp(o)}>
      <rect x={x} y={y} width={w} height={h} rx={18} fill={`url(#${id}-relay)`} stroke={mix(GREY, '#e5e7eb', lit)} strokeWidth={2.5 + lit} />
      <rect x={x + 14} y={y + h - 26} width={w - 28} height={8} rx={4} fill={GREY} opacity={0.7} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + w - 26 - i * 18} cy={y + 26} r={5} fill={i === 0 ? GOOD : GREY} opacity={0.85} />
      ))}
      <T x={x + 20} y={y + 36} size={28} color={mix('#cfd3da', INK, lit)} weight={700}>
        {label}
      </T>
    </g>
  );
}

// ───────────────────────── marks ─────────────────────────
export function Tick({ x, y, s = 1, o = 1, p = 1, color = GOOD }: { x: number; y: number; s?: number; o?: number; p?: number; color?: string }) {
  if (o <= 0.005 || p <= 0.005) return null;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={26} fill={color} opacity={0.18} />
      <circle r={26} fill="none" stroke={color} strokeWidth={3} />
      <path d="M-12,1 L-3,10 L13,-9" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${clamp(p)} 1`} />
    </g>
  );
}
export function Cross({ x, y, s = 1, o = 1, p = 1, color = BAD }: { x: number; y: number; s?: number; o?: number; p?: number; color?: string }) {
  if (o <= 0.005 || p <= 0.005) return null;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={26} fill={color} opacity={0.18} />
      <circle r={26} fill="none" stroke={color} strokeWidth={3} />
      <path d="M-10,-10 L10,10 M10,-10 L-10,10" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${clamp(p)} 1`} />
    </g>
  );
}
/** a straight line through text, drawn left to right */
export function Strike({ x1, x2, y, p = 1, o = 1, color = BAD, w = 4 }: { x1: number; x2: number; y: number; p?: number; o?: number; color?: string; w?: number }) {
  if (o <= 0.005 || p <= 0.005) return null;
  return <line x1={x1} y1={y} x2={lerp(x1, x2, clamp(p))} y2={y} stroke={color} strokeWidth={w} strokeLinecap="round" opacity={clamp(o)} />;
}

/** an arrow drawn from a to b (p = how much of it), optionally bent by `bend` px */
export function Arrow({ a, b, p = 1, o = 1, color = INK, w = 4, bend = 0, head = 16, dash }: { a: Pt; b: Pt; p?: number; o?: number; color?: string; w?: number; bend?: number; head?: number; dash?: string }) {
  if (o <= 0.005 || p <= 0.005) return null;
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const c: Pt = [mx - (dy / len) * bend, my + (dx / len) * bend];
  const q = clamp(p);
  const at = (u: number): Pt => [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];
  const n = 24;
  const pts: Pt[] = Array.from({ length: n + 1 }, (_, i) => at((i / n) * q));
  const tip = pts[n];
  const prev = at(Math.max(0, q - 0.04));
  const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
  const hx = (k: number, s: number) => tip[0] - Math.cos(ang + s) * k;
  const hy = (k: number, s: number) => tip[1] - Math.sin(ang + s) * k;
  return (
    <g opacity={clamp(o)}>
      <path d={`M${pts.map((pt) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' L')}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} />
      {head > 0 && <path d={`M${hx(head, 0.45)},${hy(head, 0.45)} L${tip[0]},${tip[1]} L${hx(head, -0.45)},${hy(head, -0.45)}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

export function Person({ x, y, s = 1, o = 1, color = DIM, fill = 'none' }: { x: number; y: number; s?: number; o?: number; color?: string; fill?: string }) {
  if (o <= 0.005) return null;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y}) scale(${s})`}>
      <circle cx={0} cy={-18} r={14} fill={fill} stroke={color} strokeWidth={3.5} />
      <path d="M-26,26 Q-26,-2 0,-2 Q26,-2 26,26 Z" fill={fill} stroke={color} strokeWidth={3.5} strokeLinejoin="round" />
    </g>
  );
}

export function Padlock({ x, y, s = 1, o = 1, open = 0, color = INK }: { x: number; y: number; s?: number; o?: number; open?: number; color?: string }) {
  if (o <= 0.005) return null;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y}) scale(${s})`}>
      <path d={`M-18,-6 L-18,-28 A18,18 0 0 1 18,-28 L18,${lerp(-6, -22, open)}`} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" transform={`translate(0,${-open * 14})`} />
      <rect x={-30} y={-8} width={60} height={46} rx={9} fill={color} />
      <circle cx={0} cy={11} r={6} fill={NIGHT} />
      <rect x={-2.5} y={12} width={5} height={14} rx={2} fill={NIGHT} />
    </g>
  );
}

export function Phone({ x, y, w = 220, h = 380, o = 1, children }: { x: number; y: number; w?: number; h?: number; o?: number; children?: ReactNode }) {
  if (o <= 0.005) return null;
  return (
    <g opacity={clamp(o)}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={32} fill="#10151f" stroke="#c5cbd6" strokeWidth={4} />
      <rect x={x - w / 2 + 12} y={y - h / 2 + 30} width={w - 24} height={h - 60} rx={14} fill="#1a2232" />
      <rect x={x - 26} y={y - h / 2 + 12} width={52} height={8} rx={4} fill="#c5cbd6" opacity={0.6} />
      {children}
    </g>
  );
}

// ───────────────────────── life underneath ─────────────────────────
const DRIFT = (() => {
  const r = mulberry32(42);
  return Array.from({ length: 34 }, () => ({ x: r() * 1280, y: r() * 600 + 20, v: 4 + r() * 10, a: r() * Math.PI * 2, s: 1 + r() * 2.2, o: 0.08 + r() * 0.16 }));
})();
/** faint motes drifting slowly; t is seconds */
export function Drift({ t, color = KEY_RIM }: { t: number; color?: string }) {
  return (
    <g>
      {DRIFT.map((d, i) => {
        const x = (((d.x + t * d.v) % 1320) + 1320) % 1320 - 20;
        const y = d.y + Math.sin(t * 0.25 + d.a) * 14;
        return <circle key={i} cx={x} cy={y} r={d.s} fill={color} opacity={d.o} />;
      })}
    </g>
  );
}

// Sealed and Wrapped: the recurring cast. Alice (amber dot) always sends, Bob (sky dot) always receives, the
// eavesdropper is a grey lens that glows red over what it can read, an event card has one row per field (locked rows
// are scrambled green characters, readable rows plain white), and a key is a violet block with its byte count.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';
import { sha256Bytes } from '../../primitives';

// ───────────────────────── palette ─────────────────────────
export const ALICE = '#fbbf24';
export const BOB = '#38bdf8';
export const RED = '#f87171';
export const GREEN = '#34d399';
export const VIOLET = '#a78bfa';
export const NONCE = '#2dd4bf'; // the fresh 32-byte message nonce
export const C_KEY = '#818cf8'; // cipher key
export const C_NONCE = '#5eead4'; // cipher nonce
export const AUTH = '#f0abfc'; // authentication key and the MAC it makes
export const BLUR = '#fb923c'; // padding, blurred sizes and times
export const INK = '#eef2f7';
export const DIM = '#a3aec0';
export const GREY = '#7c8798';
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const MATH = colors.font.math;
/** Width of one monospace character, as a share of the font size. */
export const CH = 0.6;
export const mw = (text: string, size: number) => text.length * size * CH;
/** Code-like text. (The player sets one typeface for all stage text, so widths are only roughly CH × size.) */
export function Mono({ x, y, text, fs, color = INK, o = 1, weight = 400 }: { x: number; y: number; text: string; fs: number; color?: string; o?: number; weight?: number }) {
  if (o <= 0.01 || !text) return null;
  return (
    <text x={x} y={y} fill={color} fontSize={fs} fontFamily={MONO} opacity={o} fontWeight={weight}>
      {text}
    </text>
  );
}

// ───────────────────────── small math ─────────────────────────
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** Item i of n driven by one channel p in 0..1. */
export const stag = (p: number, i: number, n: number, w = 0.35) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));

// ───────────────────────── scrambled characters ─────────────────────────
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function hash32(a: number, b: number) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
/** n scrambled base64 characters; each one changes now and then as `t` (seconds) runs. */
export function glyphs(seed: number, n: number, t: number, rate = 2.2): string {
  let s = '';
  for (let i = 0; i < n; i++) {
    const phase = hash32(seed, i) % 1000;
    const tick = Math.floor(t * rate + phase / 1000);
    s += B64[hash32(seed * 31 + i, tick) % 64];
  }
  return s;
}
/** Plain text turning into scrambled characters from left to right as u goes 0 → 1. */
export function lockText(plain: string, seed: number, t: number, u: number, n = plain.length) {
  const g = glyphs(seed, n, t);
  const cut = Math.round(clamp(u) * n * 1.0001);
  if (cut <= 0) return { plain, locked: '' };
  if (cut >= n) return { plain: '', locked: g };
  return { plain: plain.slice(cut), locked: g.slice(0, cut) };
}

// ───────────────────────── defs ─────────────────────────
/** Shared gradients; every id is prefixed with the chapter's own id. */
export function CastDefs({ id }: { id: string }) {
  const halo = (name: string, c: string, a = 0.45) => (
    <radialGradient id={`${id}-halo-${name}`} key={name}>
      <stop offset="0" stopColor={c} stopOpacity={a} />
      <stop offset="0.45" stopColor={c} stopOpacity={a * 0.35} />
      <stop offset="1" stopColor={c} stopOpacity="0" />
    </radialGradient>
  );
  return (
    <defs>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#1f2633" />
        <stop offset="1" stopColor="#10141c" />
      </linearGradient>
      <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.06" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0.16" />
      </linearGradient>
      <linearGradient id={`${id}-key`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8b6fe8" />
        <stop offset="1" stopColor="#4c2fa6" />
      </linearGradient>
      <radialGradient id={`${id}-glass`} cx="0.38" cy="0.32" r="0.8">
        <stop offset="0" stopColor="#dbe4f0" stopOpacity="0.22" />
        <stop offset="0.6" stopColor="#9aa7ba" stopOpacity="0.07" />
        <stop offset="1" stopColor="#9aa7ba" stopOpacity="0.16" />
      </radialGradient>
      {halo('red', RED, 0.55)}
      {halo('green', GREEN, 0.4)}
      {halo('violet', VIOLET, 0.5)}
      {halo('alice', ALICE, 0.55)}
      {halo('bob', BOB, 0.55)}
      {halo('white', '#ffffff', 0.25)}
      {halo('blur', BLUR, 0.45)}
    </defs>
  );
}

/** A soft round glow made from a radial gradient. */
export function Halo({ id, name, x, y, r, o = 1 }: { id: string; name: string; x: number; y: number; r: number; o?: number }) {
  if (o <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-halo-${name})`} opacity={o} />;
}

// ───────────────────────── people ─────────────────────────
/** A round dot with the person's name under it. */
export function Person({
  id,
  x,
  y,
  name,
  color,
  r = 20,
  o = 1,
  fs = 28,
  label = 'below',
  glow = 0.6,
}: {
  id: string;
  x: number;
  y: number;
  name: string;
  color: string;
  r?: number;
  o?: number;
  fs?: number;
  label?: 'below' | 'above' | 'left' | 'right' | 'none';
  glow?: number;
}) {
  if (o <= 0.01) return null;
  const halo = color === ALICE ? 'alice' : color === BOB ? 'bob' : 'white';
  const lx = label === 'left' ? x - r - 12 : label === 'right' ? x + r + 12 : x;
  const ly = label === 'above' ? y - r - 14 : label === 'below' ? y + r + fs + 4 : y + fs * 0.35;
  const anchor = label === 'left' ? 'end' : label === 'right' ? 'start' : 'middle';
  return (
    <g opacity={o}>
      <Halo id={id} name={halo} x={x} y={y} r={r * 3.2} o={glow} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.42} fill="#ffffff" opacity={0.35} />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={1.5} />
      {label !== 'none' && (
        <text x={lx} y={ly} textAnchor={anchor} fill={color} fontSize={fs} fontWeight={650} fontFamily={UI}>
          {name}
        </text>
      )}
    </g>
  );
}

// ───────────────────────── the eavesdropper ─────────────────────────
/** A grey magnifying lens, big as a hand, that glows red over what it can read. */
export function Lens({ id, x, y, r = 70, glow = 0, o = 1, tilt = 40, color = RED }: { id: string; x: number; y: number; r?: number; glow?: number; o?: number; tilt?: number; color?: string }) {
  if (o <= 0.01) return null;
  const a = (tilt * Math.PI) / 180;
  const hx0 = x + Math.cos(a) * (r + 4);
  const hy0 = y + Math.sin(a) * (r + 4);
  const hx1 = x + Math.cos(a) * (r * 2.05);
  const hy1 = y + Math.sin(a) * (r * 2.05);
  return (
    <g opacity={o}>
      <line x1={hx0} y1={hy0} x2={hx1} y2={hy1} stroke="#3a4250" strokeWidth={r * 0.26} strokeLinecap="round" />
      <line x1={hx0} y1={hy0} x2={hx1} y2={hy1} stroke="#6b7586" strokeWidth={r * 0.16} strokeLinecap="round" />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-glass)`} />
      {glow > 0.01 && <circle cx={x} cy={y} r={r} fill={color} opacity={0.18 * glow} />}
      {glow > 0.01 && <Halo id={id} name={color === VIOLET ? 'violet' : 'red'} x={x} y={y} r={r * 1.6} o={glow * 0.8} />}
      <circle cx={x} cy={y} r={r} fill="none" stroke={mix('#9aa4b2', color, glow)} strokeWidth={r * 0.1} />
      <circle cx={x} cy={y} r={r - r * 0.05} fill="none" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={1.5} />
      <path d={`M${x - r * 0.55},${y - r * 0.25} A${r * 0.62},${r * 0.62} 0 0 1 ${x - r * 0.18},${y - r * 0.6}`} fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={r * 0.06} strokeLinecap="round" />
    </g>
  );
}

// ───────────────────────── locks, ticks, crosses ─────────────────────────
export function Lock({ x, y, s = 1, color = GREEN, o = 1, open = 0 }: { x: number; y: number; s?: number; color?: string; o?: number; open?: number }) {
  if (o <= 0.01) return null;
  const lift = open * 8;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <path d={`M-7,${-2 - lift} v-6 a7,7 0 0 1 14,0 v6`} fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
      <rect x={-11} y={-3} width={22} height={17} rx={4} fill={color} />
      <circle cx={0} cy={4.5} r={2.4} fill="#0b1210" />
    </g>
  );
}

export function Tick({ x, y, s = 1, color = GREEN, o = 1, u = 1 }: { x: number; y: number; s?: number; color?: string; o?: number; u?: number }) {
  if (o <= 0.01 || u <= 0) return null;
  const len = 46;
  return (
    <path
      d="M-14,1 L-4,11 L16,-12"
      transform={`translate(${x},${y}) scale(${s})`}
      fill="none"
      stroke={color}
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp(u))}
      opacity={o}
    />
  );
}

export function Cross({ x, y, s = 1, color = RED, o = 1, u = 1 }: { x: number; y: number; s?: number; color?: string; o?: number; u?: number }) {
  if (o <= 0.01 || u <= 0) return null;
  const a = clamp(u * 2);
  const b = clamp(u * 2 - 1);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} stroke={color} strokeWidth={5} strokeLinecap="round" opacity={o}>
      <line x1={-12} y1={-12} x2={-12 + 24 * a} y2={-12 + 24 * a} />
      {b > 0 && <line x1={12} y1={-12} x2={12 - 24 * b} y2={-12 + 24 * b} />}
    </g>
  );
}

// ───────────────────────── keys ─────────────────────────
/** A violet key block with its name and byte count written on it. */
export function KeyBlock({
  id,
  x,
  y,
  w,
  h = 64,
  name,
  bytes,
  o = 1,
  color = VIOLET,
  glow = 0,
  fs = 26,
  crack = 0,
  red = 0,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h?: number;
  name?: string;
  bytes?: string;
  o?: number;
  color?: string;
  glow?: number;
  fs?: number;
  crack?: number;
  red?: number;
}) {
  if (o <= 0.01) return null;
  const left = x - w / 2;
  const top = y - h / 2;
  const edge = mix(color, RED, red);
  const bowX = left + h * 0.5;
  return (
    <g opacity={o}>
      {glow > 0.01 && <Halo id={id} name={red > 0.5 ? 'red' : 'violet'} x={x} y={y} r={w * 0.7} o={glow} />}
      <rect x={left} y={top} width={w} height={h} rx={h * 0.22} fill={`url(#${id}-key)`} />
      {red > 0.01 && <rect x={left} y={top} width={w} height={h} rx={h * 0.22} fill={RED} opacity={0.55 * red} />}
      <rect x={left} y={top} width={w} height={h * 0.45} rx={h * 0.22} fill="#ffffff" opacity={0.1} />
      <rect x={left} y={top} width={w} height={h} rx={h * 0.22} fill="none" stroke={edge} strokeWidth={2.5} />
      {/* a key's bow and teeth, drawn into the block */}
      <circle cx={bowX} cy={y} r={h * 0.2} fill="none" stroke="#e9e2ff" strokeOpacity={0.85} strokeWidth={h * 0.07} />
      <path
        d={`M${bowX + h * 0.2},${y} h${h * 0.42} m${-h * 0.14},0 v${h * 0.14} m${-h * 0.14},${-h * 0.14} v${h * 0.1}`}
        fill="none"
        stroke="#e9e2ff"
        strokeOpacity={0.85}
        strokeWidth={h * 0.07}
        strokeLinecap="round"
      />
      {name && (
        <text x={left + h * 1.16} y={bytes ? y - fs * 0.12 : y + fs * 0.36} fill="#ffffff" fontSize={fs} fontWeight={650} fontFamily={UI}>
          {name}
        </text>
      )}
      {bytes && (
        <text x={left + h * 1.16} y={y + fs * 0.92} fill="#e9e2ff" fontSize={fs * 0.82} fontFamily={UI}>
          {bytes}
        </text>
      )}
      {crack > 0.01 && (
        <path
          d={`M${x - w * 0.08},${top - 2} l${w * 0.06},${h * 0.3} l${-w * 0.05},${h * 0.18} l${w * 0.07},${h * 0.22} l${-w * 0.03},${h * 0.32}`}
          fill="none"
          stroke="#fff1f1"
          strokeWidth={3.5}
          strokeLinejoin="round"
          strokeDasharray={h * 1.4}
          strokeDashoffset={h * 1.4 * (1 - clamp(crack))}
        />
      )}
    </g>
  );
}

// ───────────────────────── the event card ─────────────────────────
export interface CardRow {
  label: string;
  /** the readable value (or what it was before being locked) */
  value: string;
  /** 0 = plain white text, 1 = fully scrambled green */
  locked?: number;
  /** how many scrambled characters to show (defaults to the value's length) */
  n?: number;
  /** red light: a stranger can read this */
  hot?: number;
  /** the row's own opacity */
  o?: number;
  /** dim the row without hiding it */
  dim?: number;
  /** show a lock at the row's end */
  lock?: number;
  /** value colour when plain */
  color?: string;
  /** an empty, dashed slot (no value) */
  empty?: number;
  seed?: number;
  /** the row's slot (defaults to its index); fractional slots let rows slide */
  pos?: number;
  /** draw the value yourself, at the value column's x and the row's middle */
  custom?: (vx: number, cy: number) => ReactNode;
}

/** A dark rounded card with one row per field. Returns nothing itself but a <g>; geometry comes from cardGeom. */
export function cardGeom(o: { x: number; y: number; w: number; rowH: number; head: number; n: number; pad?: number }) {
  const pad = o.pad ?? 16;
  const h = o.head + o.n * o.rowH + pad;
  return {
    h,
    rowY: (i: number) => o.y + o.head + i * o.rowH + o.rowH / 2,
    right: o.x + o.w,
    bottom: o.y + h,
  };
}

export function EventCard({
  id,
  x,
  y,
  w,
  rows,
  t,
  rowH = 60,
  head = 64,
  fs = 28,
  labelW = 190,
  o = 1,
  rim = '#5b6577',
  rimGlow = 0,
  title,
  titleColor = DIM,
  tag,
  tagColor = DIM,
  slots,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  rows: CardRow[];
  t: number;
  rowH?: number;
  head?: number;
  fs?: number;
  labelW?: number;
  o?: number;
  rim?: string;
  rimGlow?: number;
  title?: string;
  titleColor?: string;
  tag?: string;
  tagColor?: string;
  /** how many row slots tall the card is (defaults to the number of rows) */
  slots?: number;
  children?: ReactNode;
}) {
  if (o <= 0.01) return null;
  const g = cardGeom({ x, y, w, rowH, head, n: slots ?? rows.length });
  const lfs = Math.max(20, fs * 0.78);
  return (
    <g opacity={o}>
      {/* thickness: a darker slab under the card */}
      <rect x={x + 6} y={y + 10} width={w} height={g.h} rx={22} fill="#000000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={g.h} rx={22} fill={`url(#${id}-card)`} />
      <rect x={x} y={y} width={w} height={g.h} rx={22} fill="none" stroke={`url(#${id}-rim)`} strokeWidth={2} />
      <rect x={x} y={y} width={w} height={g.h} rx={22} fill="none" stroke={rim} strokeWidth={2 + rimGlow * 2} strokeOpacity={0.5 + rimGlow * 0.5} />
      {title && (
        <text x={x + 28} y={y + head * 0.62} fill={titleColor} fontSize={Math.max(22, fs * 0.86)} fontWeight={650} fontFamily={UI}>
          {title}
        </text>
      )}
      {tag && (
        <text x={x + w - 28} y={y + head * 0.62} textAnchor="end" fill={tagColor} fontSize={22} fontFamily={UI}>
          {tag}
        </text>
      )}
      {rows.map((r, i) => {
        const ro = r.o ?? 1;
        if (ro <= 0.01) return null;
        const cy = g.rowY(r.pos ?? i);
        const hot = r.hot ?? 0;
        const dim = r.dim ?? 0;
        const lock = r.lock ?? 0;
        const empty = r.empty ?? 0;
        const vx = x + labelW;
        const { plain, locked } = lockText(r.value, (r.seed ?? i * 7 + 3) + 11, t, r.locked ?? 0, r.n);
        const bandX = x + 14;
        const bandW = w - 28;
        return (
          <g key={i} opacity={ro * (1 - 0.55 * dim)}>
            <rect x={bandX} y={cy - rowH / 2 + 5} width={bandW} height={rowH - 10} rx={12} fill="#ffffff" opacity={0.035} />
            {hot > 0.01 && (
              <>
                <rect x={bandX} y={cy - rowH / 2 + 5} width={bandW} height={rowH - 10} rx={12} fill={RED} opacity={0.2 * hot} />
                <rect x={bandX} y={cy - rowH / 2 + 5} width={bandW} height={rowH - 10} rx={12} fill="none" stroke={RED} strokeWidth={2.5} opacity={hot} />
              </>
            )}
            {empty > 0.01 && (
              <rect x={vx - 6} y={cy - rowH / 2 + 12} width={x + w - 40 - vx} height={rowH - 24} rx={8} fill="none" stroke={GREY} strokeWidth={2} strokeDasharray="8 7" opacity={empty} />
            )}
            <text y={cy + fs * 0.35} fontSize={fs} fontFamily={MONO}>
              <tspan x={x + 34} y={cy + lfs * 0.35} fill={hot > 0.5 ? '#ffd4d4' : DIM} fontSize={lfs}>
                {r.label}
              </tspan>
              {!r.custom && locked && (
                <tspan x={vx} y={cy + fs * 0.35} fill={GREEN} fontSize={fs}>
                  {locked}
                </tspan>
              )}
              {!r.custom && plain && (
                <tspan x={locked ? undefined : vx} y={cy + fs * 0.35} fill={r.color ?? INK} fontSize={fs}>
                  {plain}
                </tspan>
              )}
            </text>
            {r.custom && r.custom(vx, cy)}
            {lock > 0.01 && <Lock x={x + w - 42} y={cy - 5} s={1.05} o={lock} />}
          </g>
        );
      })}
      {children}
    </g>
  );
}

/** A plain label with a coloured dot or bar in front of it, for naming things beside them. */
export function Label({
  x,
  y,
  text,
  color = INK,
  fs = 28,
  o = 1,
  anchor = 'start',
  weight = 600,
  font = UI,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  fs?: number;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  font?: string;
}) {
  if (o <= 0.01) return null;
  return (
    <text x={x} y={y} textAnchor={anchor} fill={color} fontSize={fs} fontWeight={weight} fontFamily={font} opacity={o}>
      {text}
    </text>
  );
}

// ───────────────────────── the real key maths (module scope) ─────────────────────────
// HMAC-SHA256 and HKDF (RFC 5869), run on demo inputs so the bits drawn are the bits computed.
export const utf8 = (str: string) => new TextEncoder().encode(str);
export const concatBytes = (...arrs: Uint8Array[]) => {
  const out = new Uint8Array(arrs.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of arrs) {
    out.set(a, o);
    o += a.length;
  }
  return out;
};
export const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

export function hmacSha256(key: Uint8Array, msg: Uint8Array): Uint8Array {
  const BLOCK = 64;
  const k = key.length > BLOCK ? sha256Bytes(key) : key;
  const kp = new Uint8Array(BLOCK);
  kp.set(k);
  const ipad = kp.map((b) => b ^ 0x36);
  const opad = kp.map((b) => b ^ 0x5c);
  return sha256Bytes(concatBytes(opad, sha256Bytes(concatBytes(ipad, msg))));
}
export const hkdfExtract = (salt: Uint8Array, ikm: Uint8Array) => hmacSha256(salt, ikm);
export function hkdfExpand(prk: Uint8Array, info: Uint8Array, len: number): Uint8Array {
  const out: Uint8Array[] = [];
  let tPrev: Uint8Array = new Uint8Array(0);
  let have = 0;
  for (let i = 1; have < len; i++) {
    tPrev = hmacSha256(prk, concatBytes(tPrev, info, new Uint8Array([i])));
    out.push(tPrev);
    have += tPrev.length;
  }
  return concatBytes(...out).slice(0, len);
}
// RFC 4231 test case 2: fail loudly if the implementation is wrong.
if (toHex(hmacSha256(utf8('Jefe'), utf8('what do ya want for nothing?'))) !== '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843') {
  throw new Error('hmac-sha256 self-test failed');
}

/** A made-up point's x coordinate (honest ECDH needs field maths; everything after it is computed for real). */
export const SHARED_X = sha256Bytes(utf8('nip44 demo shared point x'));
/** conversation_key = HKDF-extract(SHA-256, IKM = shared_x, salt = 'nip44-v2') */
export const CONV_KEY = hkdfExtract(utf8('nip44-v2'), SHARED_X);
/** The demo message nonce (a live message uses 32 random bytes). */
export const DEMO_NONCE = sha256Bytes(utf8('nip44 demo message nonce'));
/** HKDF-expand(PRK = conversation_key, info = nonce, L = 76) */
export const RIBBON = hkdfExpand(CONV_KEY, DEMO_NONCE, 76);

export const bitsOf = (b: Uint8Array) => {
  const out: number[] = [];
  for (const byte of b) for (let k = 7; k >= 0; k--) out.push((byte >> k) & 1);
  return out;
};
/** A repeatable 0/1 flicker for unsettled bits. */
export const flicker = (i: number, tick: number) => hash32(i * 7 + 1, tick) & 1;

/** order[i] = the rank (0..n-1) at which item i settles, shuffled repeatably. */
export function mulberryOrder(n: number, seed: number): number[] {
  const rand = mulberry32(seed);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const order = new Array<number>(n);
  idx.forEach((item, rank) => (order[item] = rank));
  return order;
}

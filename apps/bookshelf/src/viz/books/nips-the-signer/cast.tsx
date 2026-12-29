// The Signer: the recurring cast. The note is a blue card with one row per field (empty rows dashed, filled rows
// solid); the secret key is a chunky gold key with "nsec" on its bow; the wall is a thick pale bar with a slot; the app
// is a grey window; the relay is a violet tower; the password lock is a green padlock. Red always means trouble.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const NOTE = '#60a5fa'; // the note and what is signed
export const NOTE_DEEP = '#1d4ed8';
export const GOLD = '#facc15'; // the secret key
export const GOLD_DEEP = '#a16207';
export const WALL = '#e2e8f0'; // the wall
export const APP = '#94a3b8'; // the app
export const RELAY = '#a78bfa'; // the relay
export const LOCK = '#4ade80'; // the password
export const RED = '#fb7185'; // trouble
export const OK = '#34d399'; // right, allowed
export const AMBER = '#fbbf24';
export const TEALC = '#2dd4bf'; // a request id
export const INK = '#eef2f7';
export const DIM = '#a3aec0';
export const GREY = '#7c8798';
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
/** Width of one monospace character, as a share of the font size. */
export const CH = 0.6;
export const mw = (text: string, size: number) => text.length * size * CH;
/** Rough width of sans text. */
export const tw = (text: string, size: number) => text.length * size * 0.56;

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
/** A point along a quadratic curve. */
export const qpt = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, u: number) => {
  const a = (1 - u) * (1 - u);
  const b = 2 * (1 - u) * u;
  const c = u * u;
  return { x: a * x0 + b * cx + c * x1, y: a * y0 + b * cy + c * y1 };
};

// ───────────────────────── hex characters ─────────────────────────
const HEX = '0123456789abcdef';
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function hash32(a: number, b: number) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
/** n fixed hex characters for a seed. */
export function hexOf(seed: number, n: number): string {
  let s = '';
  for (let i = 0; i < n; i++) s += HEX[hash32(seed, i) % 16];
  return s;
}
/** n scrambled characters that change now and then as t (seconds) runs. */
export function scramble(seed: number, n: number, t: number, rate = 3): string {
  let s = '';
  for (let i = 0; i < n; i++) {
    const phase = hash32(seed, i) % 1000;
    const tick = Math.floor(t * rate + phase / 1000);
    s += B64[hash32(seed * 31 + i, tick) % 64];
  }
  return s;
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
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#1c2a44" />
        <stop offset="1" stopColor="#0e1626" />
      </linearGradient>
      <linearGradient id={`${id}-cardgrey`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#262a31" />
        <stop offset="1" stopColor="#15181d" />
      </linearGradient>
      <linearGradient id={`${id}-row`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b82f6" stopOpacity="0.42" />
        <stop offset="1" stopColor="#1d4ed8" stopOpacity="0.28" />
      </linearGradient>
      <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fde68a" />
        <stop offset="0.45" stopColor="#facc15" />
        <stop offset="1" stopColor="#b45309" />
      </linearGradient>
      <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#94a3b8" />
        <stop offset="0.35" stopColor="#f1f5f9" />
        <stop offset="1" stopColor="#64748b" />
      </linearGradient>
      <linearGradient id={`${id}-wallh`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#94a3b8" />
        <stop offset="0.35" stopColor="#f1f5f9" />
        <stop offset="1" stopColor="#64748b" />
      </linearGradient>
      <linearGradient id={`${id}-win`} x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0" stopColor="#252c38" />
        <stop offset="1" stopColor="#141922" />
      </linearGradient>
      <linearGradient id={`${id}-tower`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5b21b6" />
        <stop offset="0.4" stopColor="#a78bfa" />
        <stop offset="1" stopColor="#4c1d95" />
      </linearGradient>
      <linearGradient id={`${id}-lock`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#86efac" />
        <stop offset="1" stopColor="#15803d" />
      </linearGradient>
      <linearGradient id={`${id}-env`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4c3a86" />
        <stop offset="1" stopColor="#2a1f52" />
      </linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4ade80" stopOpacity="0.34" />
        <stop offset="0.5" stopColor="#14532d" stopOpacity="0.2" />
        <stop offset="1" stopColor="#4ade80" stopOpacity="0.3" />
      </linearGradient>
      {halo('gold', GOLD, 0.55)}
      {halo('blue', NOTE, 0.5)}
      {halo('red', RED, 0.55)}
      {halo('violet', RELAY, 0.55)}
      {halo('green', LOCK, 0.45)}
      {halo('white', '#ffffff', 0.22)}
    </defs>
  );
}

/** A soft round glow made from a radial gradient. */
export function Halo({ id, name, x, y, r, o = 1 }: { id: string; name: string; x: number; y: number; r: number; o?: number }) {
  if (o <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-halo-${name})`} opacity={o} />;
}

// ───────────────────────── text ─────────────────────────
export function Label({
  x,
  y,
  text,
  fs = 28,
  color = INK,
  o = 1,
  anchor = 'middle',
  weight = 600,
  mono = false,
  strike = 0,
}: {
  x: number;
  y: number;
  text: string;
  fs?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  strike?: number;
}) {
  if (o <= 0.01 || !text) return null;
  const w = mono ? mw(text, fs) : tw(text, fs);
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return (
    <g opacity={o}>
      <text x={x} y={y} fill={color} fontSize={fs} fontWeight={weight} fontFamily={mono ? MONO : UI} textAnchor={anchor}>
        {text}
      </text>
      {strike > 0.01 && (
        <line x1={x0 - 6} y1={y - fs * 0.32} x2={x0 - 6 + (w + 12) * clamp(strike)} y2={y - fs * 0.32} stroke={RED} strokeWidth={4} strokeLinecap="round" />
      )}
    </g>
  );
}

/** A tick mark. */
export function Tick({ x, y, s = 1, o = 1, p = 1, color = OK }: { x: number; y: number; s?: number; o?: number; p?: number; color?: string }) {
  if (o <= 0.01 || p <= 0.01) return null;
  const len = 46;
  return (
    <path
      d={`M${x - 14 * s},${y} L${x - 4 * s},${y + 11 * s} L${x + 16 * s},${y - 13 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={6 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len * s}
      strokeDashoffset={len * s * (1 - clamp(p))}
      opacity={o}
    />
  );
}

/** A cross. */
export function Cross({ x, y, s = 1, o = 1, p = 1, color = RED, w = 6 }: { x: number; y: number; s?: number; o?: number; p?: number; color?: string; w?: number }) {
  if (o <= 0.01 || p <= 0.01) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  const r = 14 * s;
  return (
    <g opacity={o} stroke={color} strokeWidth={w * s} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** A tilted rubber stamp with a word in it. */
export function Stamp({ x, y, text, color = RED, fs = 34, o = 1, p = 1, rot = -8 }: { x: number; y: number; text: string; color?: string; fs?: number; o?: number; p?: number; rot?: number }) {
  if (o <= 0.01 || p <= 0.01) return null;
  const k = lerp(1.6, 1, smooth(p));
  const w = tw(text, fs) * 1.08 + 36;
  const h = fs + 22;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${k})`} opacity={o * clamp(p * 1.6)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="none" stroke={color} strokeWidth={4} />
      <text x={0} y={fs * 0.35} textAnchor="middle" fill={color} fontSize={fs} fontWeight={800} fontFamily={UI} letterSpacing={2}>
        {text}
      </text>
    </g>
  );
}

// ───────────────────────── the gold key ─────────────────────────
/**
 * The secret key: a chunky gold key with its name on the bow. (x, y) is the bow's centre; the shaft runs to the right
 * by default (rot turns it). `ghost` draws it as a dashed outline only.
 */
export function GoldKey({
  id,
  x,
  y,
  s = 1,
  rot = 0,
  o = 1,
  glow = 0,
  name = 'nsec',
  ghost = 0,
  color = GOLD,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  rot?: number;
  o?: number;
  glow?: number;
  name?: string;
  ghost?: number;
  color?: string;
}) {
  if (o <= 0.01) return null;
  const R = 52;
  const shaft = `M${R - 6},-13 H${R + 170} a13,13 0 0 1 0,26 H${R + 150} v26 h-22 v-16 h-18 v22 h-22 v-32 H${R - 6} Z`;
  const solid = 1 - clamp(ghost);
  const fill = color === GOLD ? `url(#${id}-gold)` : color;
  const nameFs = Math.max(name.length > 5 ? 22 : 28, Math.min(34, 20 / s));
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      {glow > 0.01 && <Halo id={id} name="gold" x={70} y={0} r={190} o={glow} />}
      <g opacity={solid}>
        <path d={shaft} fill={fill} stroke="#fff7d1" strokeOpacity={0.5} strokeWidth={1.5} />
        <path d={`M${R},-9 H${R + 176}`} stroke="#fffbe6" strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
        <circle cx={0} cy={0} r={R} fill={fill} stroke="#fff7d1" strokeOpacity={0.6} strokeWidth={2} />
        <circle cx={0} cy={0} r={R - 12} fill="#3b2a05" opacity={0.55} />
        <path d={`M${-R * 0.7},${-R * 0.42} A${R * 0.85},${R * 0.85} 0 0 1 ${R * 0.1},${-R * 0.82}`} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={4} strokeLinecap="round" />
        <text x={0} y={nameFs * 0.36} textAnchor="middle" fill="#fef3c7" fontSize={nameFs} fontWeight={800} fontFamily={UI} transform={rot ? `rotate(${-rot})` : undefined}>
          {name}
        </text>
      </g>
      {ghost > 0.01 && (
        <g opacity={ghost} fill="none" stroke={color} strokeWidth={3} strokeDasharray="10 8">
          <path d={shaft} />
          <circle cx={0} cy={0} r={R} />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the note ─────────────────────────
export interface Row {
  label: string;
  value: string;
  /** 0 = dashed empty slot, 1 = filled */
  fill: number;
  glow?: number;
  mono?: boolean;
  /** draw the value in this colour */
  color?: string;
  /** 0..1 how many of the row's value characters are already shown, if not tied to fill */
  reveal?: number;
  /** how visible the row is at all (default 1) */
  o?: number;
  /** how visible the value text is (default 1) */
  valueO?: number;
}

/**
 * A note card: rows of fields. (x, y) is the top-left; w the width. grey 0..1 drains its colour.
 * Returns nothing when o is 0.
 */
export function NoteCard({
  id,
  x,
  y,
  w,
  rows,
  rowH = 60,
  fs = 28,
  labelW = 140,
  o = 1,
  grey = 0,
  glow = 0,
  pulse = 0,
  dash = 0,
  s = 1,
  squeeze = 0,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  rows: Row[];
  rowH?: number;
  fs?: number;
  labelW?: number;
  o?: number;
  grey?: number;
  glow?: number;
  /** 0..1 pulse applied to the empty rows */
  pulse?: number;
  /** marching dash offset for empty rows */
  dash?: number;
  s?: number;
  /** 0..1 squeezes the card flat to pass through a slot */
  squeeze?: number;
}) {
  if (o <= 0.01) return null;
  const pad = 14;
  const h = rows.length * rowH + pad * 2;
  const edge = mix(NOTE, '#6b7280', grey);
  const sy = lerp(1, 0.08, smooth(squeeze));
  return (
    <g transform={`translate(${x},${y + (h * s * (1 - sy)) / 2}) scale(${s},${s * sy})`} opacity={o}>
      {glow > 0.01 && <Halo id={id} name="blue" x={w / 2} y={h / 2} r={Math.max(w, h) * 0.85} o={glow * (1 - grey)} />}
      <rect x={6} y={10} width={w} height={h} rx={18} fill="#000" opacity={0.35} />
      <rect x={0} y={0} width={w} height={h} rx={18} fill={`url(#${id}-card)`} />
      {grey > 0.01 && <rect x={0} y={0} width={w} height={h} rx={18} fill={`url(#${id}-cardgrey)`} opacity={grey} />}
      <rect x={0} y={0} width={w} height={h} rx={18} fill="none" stroke={edge} strokeWidth={3} />
      <rect x={2} y={2} width={w - 4} height={h * 0.4} rx={16} fill="#ffffff" opacity={0.035} />
      {rows.map((r, i) => {
        const ro = r.o ?? 1;
        if (ro <= 0.01) return null;
        const ry = pad + i * rowH;
        const f = clamp(r.fill);
        const rx0 = 10;
        const rw = w - 20;
        const rh = rowH - 10;
        const emptyO = 1 - f;
        const col = mix(r.color ?? INK, '#9ca3af', grey);
        const shown = r.reveal ?? f;
        const nChars = Math.round(r.value.length * clamp(shown));
        const text = r.value.slice(0, nChars);
        const pulseO = 0.55 + 0.45 * pulse;
        return (
          <g key={i} opacity={ro}>
            {f > 0.01 && (
              <rect x={rx0} y={ry + 5} width={rw * f} height={rh} rx={10} fill={grey > 0.5 ? '#2a2f37' : `url(#${id}-row)`} opacity={1} />
            )}
            {(r.glow ?? 0) > 0.01 && <rect x={rx0} y={ry + 5} width={rw} height={rh} rx={10} fill="none" stroke={GOLD} strokeWidth={4} opacity={r.glow} />}
            {emptyO > 0.01 && (
              <rect
                x={rx0}
                y={ry + 5}
                width={rw}
                height={rh}
                rx={10}
                fill="none"
                stroke={mix(NOTE, '#9ca3af', grey)}
                strokeWidth={2.5}
                strokeDasharray="12 9"
                strokeDashoffset={-dash}
                opacity={emptyO * pulseO}
              />
            )}
            <text x={rx0 + 18} y={ry + 5 + rh / 2 + fs * 0.35} fill={mix(NOTE, '#9ca3af', grey)} fontSize={fs} fontWeight={700} fontFamily={UI}>
              {r.label}
            </text>
            {text && (r.valueO ?? 1) > 0.01 && (
              <text opacity={r.valueO ?? 1} x={rx0 + labelW} y={ry + 5 + rh / 2 + fs * 0.35} fill={col} fontSize={fs} fontWeight={r.mono ? 500 : 600} fontFamily={r.mono ? MONO : UI}>
                {text}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
export const cardH = (n: number, rowH = 60) => n * rowH + 28;
/** y of the centre of row i, in stage units, for a card at top y with scale s. */
export const rowY = (y: number, i: number, rowH = 60, s = 1) => y + (14 + i * rowH + rowH / 2) * s;

/** A small note token (for notes in flight): a little card with three lines, blue when signed. */
export function MiniNote({ x, y, s = 1, signed = 0, o = 1, grey = 0 }: { x: number; y: number; s?: number; signed?: number; o?: number; grey?: number }) {
  if (o <= 0.01) return null;
  const c = mix(mix('#9ca3af', NOTE, clamp(1 - grey)), NOTE, 0);
  const sealC = mix('#6b7280', NOTE, signed);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <rect x={-34} y={-24} width={68} height={48} rx={8} fill="#18233a" stroke={grey > 0.5 ? '#9ca3af' : c} strokeWidth={2.5} />
      <line x1={-22} y1={-10} x2={18} y2={-10} stroke={grey > 0.5 ? '#9ca3af' : c} strokeWidth={4} strokeLinecap="round" opacity={0.8} />
      <line x1={-22} y1={1} x2={8} y2={1} stroke={grey > 0.5 ? '#9ca3af' : c} strokeWidth={4} strokeLinecap="round" opacity={0.8} />
      {signed > 0.01 ? (
        <rect x={-24} y={9} width={48 * signed} height={8} rx={4} fill={sealC} />
      ) : (
        <rect x={-24} y={9} width={48} height={8} rx={4} fill="none" stroke="#9ca3af" strokeDasharray="4 3" strokeWidth={1.5} />
      )}
    </g>
  );
}

// ───────────────────────── the wall ─────────────────────────
/** A thick pale vertical bar with a slot. Things pass through the slot; the key never does. */
export function Wall({
  id,
  x,
  y0,
  y1,
  w = 56,
  slotY,
  slotH = 80,
  o = 1,
  glow = 0,
  grow = 1,
}: {
  id: string;
  x: number;
  y0: number;
  y1: number;
  w?: number;
  slotY: number;
  slotH?: number;
  o?: number;
  glow?: number;
  grow?: number;
}) {
  if (o <= 0.01 || grow <= 0.01) return null;
  const top = lerp(y1, y0, grow);
  const s0 = slotY - slotH / 2;
  const s1 = slotY + slotH / 2;
  const segs: [number, number][] = [];
  if (top < s0) segs.push([top, s0]);
  if (y1 > s1) segs.push([Math.max(top, s1), y1]);
  return (
    <g opacity={o}>
      {glow > 0.01 && <rect x={x - w / 2 - 22} y={top - 10} width={w + 44} height={y1 - top + 20} rx={30} fill={WALL} opacity={0.12 * glow} />}
      {segs.map(([a, b], i) => (
        <g key={i}>
          <rect x={x - w / 2 + 8} y={a + 10} width={w} height={b - a} rx={8} fill="#000" opacity={0.35} />
          <rect x={x - w / 2} y={a} width={w} height={b - a} rx={8} fill={`url(#${id}-wall)`} />
          {/* brick seams, real marks on the face */}
          {Array.from({ length: Math.floor((b - a) / 34) }, (_, k) => (
            <line key={k} x1={x - w / 2 + 4} x2={x + w / 2 - 4} y1={a + 34 * (k + 1)} y2={a + 34 * (k + 1)} stroke="#64748b" strokeOpacity={0.45} strokeWidth={2} />
          ))}
        </g>
      ))}
      {top < s1 && (
        <g>
          <rect x={x - w / 2 - 4} y={s0 - 4} width={w + 8} height={6} rx={3} fill="#cbd5e1" />
          <rect x={x - w / 2 - 4} y={s1 - 2} width={w + 8} height={6} rx={3} fill="#cbd5e1" />
          <rect x={x - w / 2} y={s0 + 2} width={w} height={slotH - 4} fill="#05070c" opacity={0.75} />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the app ─────────────────────────
/** A grey rounded window with a title bar. */
export function AppWindow({
  id,
  x,
  y,
  w,
  h,
  title,
  o = 1,
  color = APP,
  glow = 0,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  o?: number;
  color?: string;
  glow?: number;
  children?: ReactNode;
}) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      {glow > 0.01 && <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} rx={30} fill={color} opacity={0.12 * glow} />}
      <rect x={x + 8} y={y + 12} width={w} height={h} rx={20} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={20} fill={`url(#${id}-win)`} stroke={color} strokeWidth={3} />
      <path d={`M${x},${y + 52} H${x + w}`} stroke={color} strokeOpacity={0.5} strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 26 + i * 22} cy={y + 26} r={7} fill={color} opacity={0.55} />
      ))}
      <text x={x + w / 2} y={y + 36} textAnchor="middle" fill={INK} fontSize={28} fontWeight={650} fontFamily={UI}>
        {title}
      </text>
      {children}
    </g>
  );
}

/** A laptop: a screen on a thin base. (x, y) is the screen's centre. */
export function Laptop({ id, x, y, w = 260, h = 170, o = 1, glow = 0, children }: { id: string; x: number; y: number; w?: number; h?: number; o?: number; glow?: number; children?: ReactNode }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      {glow > 0.01 && <Halo id={id} name="white" x={x} y={y} r={w * 0.9} o={glow} />}
      <rect x={x - w / 2 - 10} y={y - h / 2 - 10} width={w + 20} height={h + 20} rx={14} fill="#1e2530" stroke={APP} strokeWidth={3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill={`url(#${id}-win)`} />
      <path d={`M${x - w / 2 - 40},${y + h / 2 + 12} H${x + w / 2 + 40} l-16,18 H${x - w / 2 - 24} Z`} fill="#3a4352" stroke={APP} strokeWidth={2.5} />
      {children}
    </g>
  );
}

/** A phone. (x, y) is its centre. */
export function Phone({ id, x, y, w = 150, h = 280, o = 1, glow = 0, children }: { id: string; x: number; y: number; w?: number; h?: number; o?: number; glow?: number; children?: ReactNode }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      {glow > 0.01 && <Halo id={id} name="gold" x={x} y={y} r={h * 0.75} o={glow} />}
      <rect x={x - w / 2 + 6} y={y - h / 2 + 10} width={w} height={h} rx={26} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={26} fill="#1e2530" stroke={APP} strokeWidth={3} />
      <rect x={x - w / 2 + 10} y={y - h / 2 + 26} width={w - 20} height={h - 52} rx={10} fill={`url(#${id}-win)`} />
      <rect x={x - 18} y={y - h / 2 + 10} width={36} height={6} rx={3} fill={APP} opacity={0.5} />
      {children}
    </g>
  );
}

// ───────────────────────── the relay ─────────────────────────
/** A violet tower; (x, base) is the foot, h its height. */
export function Tower({ id, x, base, h = 260, o = 1, glow = 0, grow = 1, pulse = 0 }: { id: string; x: number; base: number; h?: number; o?: number; glow?: number; grow?: number; pulse?: number }) {
  if (o <= 0.01 || grow <= 0.01) return null;
  const hh = h * grow;
  const top = base - hh;
  const wB = 110;
  const wT = 46;
  return (
    <g opacity={o}>
      {glow > 0.01 && <Halo id={id} name="violet" x={x} y={top + hh * 0.35} r={hh * 0.8} o={glow} />}
      <path d={`M${x - wB / 2},${base} L${x - wT / 2},${top + 30} H${x + wT / 2} L${x + wB / 2},${base} Z`} fill={`url(#${id}-tower)`} stroke="#ddd6fe" strokeOpacity={0.5} strokeWidth={2} />
      {/* lattice: real cross-bracing */}
      {Array.from({ length: 5 }, (_, k) => {
        const u0 = k / 5;
        const u1 = (k + 1) / 5;
        const ya = lerp(base, top + 30, u0);
        const yb = lerp(base, top + 30, u1);
        const wa = lerp(wB, wT, u0) / 2 - 6;
        const wb2 = lerp(wB, wT, u1) / 2 - 6;
        return (
          <g key={k} stroke="#2e1065" strokeWidth={2.5} opacity={0.75}>
            <line x1={x - wa} y1={ya} x2={x + wb2} y2={yb} />
            <line x1={x + wa} y1={ya} x2={x - wb2} y2={yb} />
            <line x1={x - wb2} y1={yb} x2={x + wb2} y2={yb} />
          </g>
        );
      })}
      <rect x={x - 32} y={top + 8} width={64} height={26} rx={8} fill="#7c3aed" stroke="#ddd6fe" strokeOpacity={0.6} strokeWidth={2} />
      <line x1={x} y1={top + 8} x2={x} y2={top - 22} stroke="#ddd6fe" strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={top - 26} r={8} fill="#ede9fe" />
      {pulse > 0.01 &&
        [0, 1].map((k) => {
          const u = (pulse + k * 0.5) % 1;
          return <circle key={k} cx={x} cy={top - 26} r={14 + u * 50} fill="none" stroke={RELAY} strokeWidth={3} opacity={(1 - u) * 0.8} />;
        })}
    </g>
  );
}

// ───────────────────────── the password lock ─────────────────────────
/** A green padlock. (x, y) is the body's centre. open 0..1 lifts the shackle. */
export function Padlock({ id, x, y, s = 1, open = 0, o = 1, glow = 0 }: { id: string; x: number; y: number; s?: number; open?: number; o?: number; glow?: number }) {
  if (o <= 0.01) return null;
  const lift = smooth(open) * 22;
  const swing = smooth(clamp(open * 1.5 - 0.5)) * 30;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      {glow > 0.01 && <Halo id={id} name="green" x={0} y={0} r={90} o={glow} />}
      <g transform={`translate(0,${-lift}) rotate(${-swing}, 22, -20)`}>
        <path d="M-22,-18 v-16 a22,22 0 0 1 44,0 v16" fill="none" stroke="#bbf7d0" strokeWidth={9} strokeLinecap="round" />
      </g>
      <rect x={-34} y={-20} width={68} height={54} rx={10} fill={`url(#${id}-lock)`} stroke="#dcfce7" strokeOpacity={0.6} strokeWidth={2} />
      <circle cx={0} cy={2} r={7} fill="#14532d" />
      <rect x={-3} y={4} width={6} height={14} rx={2} fill="#14532d" />
    </g>
  );
}

// ───────────────────────── an envelope ─────────────────────────
/** A violet envelope, (x, y) its centre. Its face can show scrambled marks. */
export function Envelope({
  id,
  x,
  y,
  w = 200,
  h = 124,
  o = 1,
  open = 0,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  o?: number;
  open?: number;
  children?: ReactNode;
}) {
  if (o <= 0.01) return null;
  const fy = lerp(h * 0.45, -h * 0.45, smooth(open));
  return (
    <g transform={`translate(${x},${y})`} opacity={o}>
      <rect x={-w / 2 + 5} y={-h / 2 + 8} width={w} height={h} rx={10} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={`url(#${id}-env)`} stroke={RELAY} strokeWidth={3} />
      <path d={`M${-w / 2 + 4},${-h / 2 + 4} L0,${-h / 2 + fy} L${w / 2 - 4},${-h / 2 + 4}`} fill="none" stroke={RELAY} strokeWidth={2.5} strokeOpacity={0.8} />
      {children}
    </g>
  );
}

/** A small person: a head and shoulders. */
export function Person({ x, y, s = 1, color = DIM, o = 1 }: { x: number; y: number; s?: number; color?: string; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <circle cx={0} cy={-34} r={22} fill={color} />
      <path d="M-44,30 a44,40 0 0 1 88,0 Z" fill={color} />
    </g>
  );
}

/** The extension: a puzzle-piece panel; its knob points left at the wall. */
export function PuzzlePanel({ x, y, w, h, o = 1, glow = 0 }: { x: number; y: number; w: number; h: number; o?: number; glow?: number }) {
  if (o <= 0.01) return null;
  const k = 34;
  const my = y + h / 2;
  const d = `M${x + 20},${y} H${x + w - 20} a20,20 0 0 1 20,20 V${y + h - 20} a20,20 0 0 1 -20,20 H${x + 20} a20,20 0 0 1 -20,-20 V${my + k} a${k},${k} 0 0 0 0,${-2 * k} V${y + 20} a20,20 0 0 1 20,-20 Z`;
  return (
    <g opacity={o}>
      {glow > 0.01 && <path d={d} fill={GOLD} opacity={0.06 * glow} transform={`translate(0,0)`} />}
      <path d={d} fill="#1b1f2a" stroke={APP} strokeWidth={3} />
    </g>
  );
}

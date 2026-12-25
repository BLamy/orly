// The Event: the recurring cast. The dark-slate event card with its seven sky-blue field names, the 16 by 16 digest
// grid, the amber secret key block, the green public point, the sky client and violet relay boxes, the text frames
// that ride the wire, and the two verdict colours (green kept, rose refused).
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';
import { hexToBits, sha256Hex } from '../../primitives/sha256';

// ───────────────────────── palette ─────────────────────────

/** the event card, the client: sky blue */
export const SKY = '#38bdf8';
export const SKY_HI = '#bae6fd';
export const SKY_DEEP = '#0c4a6e';
/** the digest: pale sky cells */
export const DIGEST = '#e0f2fe';
/** the secret d: amber, always on the author's side */
export const AMBER = '#fbbf24';
/** the public point P, accepted, kept: green */
export const GREEN = '#4ade80';
/** refused, dropped: rose */
export const RED = '#fb7185';
/** the relay: violet */
export const VIOLET = '#a78bfa';
/** a change (flipped bits, the edited letter) */
export const ORANGE = '#fb923c';
export const INK = '#eef2f7';
export const DIM = '#9fb0c6';
export const SLATE = '#0f1b2d';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;
export const MATH = colors.font.math;
export const HALO = 'var(--bp-bg, #0a0e1a)';

// ───────────────────────── small math ─────────────────────────

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** Item i of n driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
/** monospace advance, as a fraction of the font size */
export const MONO_W = 0.6;
export const monoWidth = (s: string, size: number) => s.length * size * MONO_W;
/** a gentle 0..1 breathing value from a linear clock */
export const breathe = (t: number, period = 2.4) => 0.5 - 0.5 * Math.cos((t / period) * Math.PI * 2);

// ───────────────────────── the example event ─────────────────────────

export const PUBKEY = '8e0d3d3eb2881ec137a11debbcf7f9df8ea3401e976a8fb2ef9ee0e79a5e0ed7';
export const E_REF = 'b31c5a2f9e4d7c8a1f0b3d5e7a9c2e4f6a8b0d1c3e5f7a9b1d3f5a7c9e1b3d5f';
export const P_REF = '4c8a2e6f0b3d7a1c5e9f2b6d0a4c8e2f6b0d4a8c2e6f0a4b8d2c6e0f4a8b2d6e';
export const CREATED_AT = 1700000000;
export const CONTENT = 'GM nostr';

/** NIP-01 serialization: [0,pubkey,created_at,kind,tags,content], no whitespace */
export const serialize = (content: string) =>
  JSON.stringify([0, PUBKEY, CREATED_AT, 1, [['e', E_REF], ['p', P_REF]], content]);
export const SERIAL = serialize(CONTENT);
/** the real id: SHA-256 of the exact string */
export const ID = sha256Hex(SERIAL);
export const ID_BITS = hexToBits(ID);

/** a placeholder signature: 64 bytes of made-up hex, the same every time */
export const SIG = (() => {
  const r = mulberry32(1701);
  let s = '';
  for (let i = 0; i < 128; i++) s += Math.floor(r() * 16).toString(16);
  return s;
})();

export const short = (hex: string, a = 6, b = 4) => `${hex.slice(0, a)}…${hex.slice(-b)}`;

// ───────────────────────── text ─────────────────────────

export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  font,
  halo = true,
  children,
}: {
  x: number;
  y: number;
  text?: string | number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
  font?: string;
  halo?: boolean;
  children?: ReactNode;
}) {
  if (opacity < 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={font ?? (mono ? MONO : FONT)}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      opacity={opacity}
      style={
        halo
          ? { paintOrder: 'stroke', stroke: HALO, strokeWidth: Math.max(4, size * 0.16), strokeLinejoin: 'round' }
          : undefined
      }
    >
      {text}
      {children}
    </text>
  );
}

/** A word with a line struck through it, drawn as the line grows. */
export function Struck({
  x,
  y,
  text,
  size = 28,
  color = DIM,
  strike = 1,
  strikeColor = RED,
  anchor = 'middle',
  opacity = 1,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  strike?: number;
  strikeColor?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
}) {
  if (opacity < 0.01) return null;
  const w = text.length * size * 0.55;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={opacity}>
      <Label x={x} y={y} text={text} size={size} color={color} anchor={anchor} weight={500} />
      {strike > 0 && (
        <line
          x1={x0 - 6}
          y1={y - size * 0.32}
          x2={x0 - 6 + (w + 12) * clamp(strike)}
          y2={y - size * 0.32}
          stroke={strikeColor}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/** A soft glow made of stacked translucent circles (no filters). */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      {[1, 0.7, 0.45].map((k) => (
        <circle key={k} cx={x} cy={y} r={r * k} fill={color} opacity={0.07 + (1 - k) * 0.12} />
      ))}
    </g>
  );
}

/** A green tick in a ring. */
export function Check({ x, y, r = 22, u = 1, color = GREEN }: { x: number; y: number; r?: number; u?: number; color?: string }) {
  if (u <= 0.01) return null;
  const s = 0.6 + 0.4 * clamp(u * 1.4);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={clamp(u * 2)}>
      <circle r={r} fill="#0a1f14" stroke={color} strokeWidth={3} />
      <path
        d={`M${-r * 0.45},${r * 0.02} L${-r * 0.12},${r * 0.34} L${r * 0.48},${-r * 0.34}`}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - clamp(u * 1.5 - 0.3)}
      />
    </g>
  );
}

/** A rose cross in a ring. */
export function Cross({ x, y, r = 22, u = 1 }: { x: number; y: number; r?: number; u?: number }) {
  if (u <= 0.01) return null;
  const a = r * 0.36;
  return (
    <g transform={`translate(${x},${y})`} opacity={clamp(u * 2)}>
      <circle r={r} fill="#2a0f16" stroke={RED} strokeWidth={3} />
      <path d={`M${-a},${-a} L${a},${a} M${a},${-a} L${-a},${a}`} stroke={RED} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

// ───────────────────────── the event card ─────────────────────────

export const FIELDS = ['id', 'pubkey', 'created_at', 'kind', 'tags', 'content', 'sig'] as const;
export type Field = (typeof FIELDS)[number];
export const CARD_W = 660;
export const CARD_ROW = 50;
export const CARD_PAD = 22;
export const CARD_H = CARD_PAD * 2 + CARD_ROW * 7;
export const CARD_VAL_X = 222;
export const CARD_FS = 26;
/** y of a row's text baseline, in card units */
export const rowY = (i: number) => CARD_PAD + CARD_ROW * i + CARD_ROW / 2 + CARD_FS * 0.35;
/** centre of a row, in card units */
export const rowMid = (i: number) => CARD_PAD + CARD_ROW * i + CARD_ROW / 2;

export function CardDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#16263d" />
        <stop offset="0.55" stopColor="#0f1b2d" />
        <stop offset="1" stopColor="#0a1424" />
      </linearGradient>
      <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={SKY_HI} stopOpacity={0.95} />
        <stop offset="0.45" stopColor={SKY} stopOpacity={0.75} />
        <stop offset="1" stopColor={SKY} stopOpacity={0.35} />
      </linearGradient>
      <radialGradient id={`${id}-halo`}>
        <stop offset="0" stopColor={SKY} stopOpacity={0.22} />
        <stop offset="0.6" stopColor={SKY} stopOpacity={0.06} />
        <stop offset="1" stopColor={SKY} stopOpacity={0} />
      </radialGradient>
    </>
  );
}

/** a dashed empty slot in a value column */
export function EmptySlot({ x, y, w, pulse = 0, label = 'empty', color = SKY }: { x: number; y: number; w: number; pulse?: number; label?: string; color?: string }) {
  return (
    <g>
      <rect
        x={x}
        y={y - 18}
        width={w}
        height={36}
        rx={8}
        fill={color}
        fillOpacity={0.05 + 0.12 * pulse}
        stroke={color}
        strokeOpacity={0.55 + 0.45 * pulse}
        strokeWidth={2}
        strokeDasharray="8 7"
      />
      {label && (
        <text x={x + 14} y={y + 9} fontFamily={MONO} fontSize={26} fill={color} opacity={0.6 + 0.3 * pulse}>
          {label}
        </text>
      )}
    </g>
  );
}

export interface CardProps {
  id: string;
  x: number;
  y: number;
  k?: number;
  /** how far each row has appeared, 0..1 (default all shown) */
  rows?: number[];
  /** which row the pointer is on, -1 for none, and how strongly */
  focus?: number;
  focusAmt?: number;
  /** values to draw instead of the defaults */
  values?: Partial<Record<Field, ReactNode>>;
  /** card body appear 0..1 */
  body?: number;
  opacity?: number;
  /** small row numbers 1..7 on the left */
  numbers?: number;
  /** extra light on the rim */
  lit?: number;
}

/** The value text in a row: white monospace. */
export function Val({ i, text, color = INK, opacity = 1, x = CARD_VAL_X }: { i: number; text: string; color?: string; opacity?: number; x?: number }) {
  return (
    <text x={x} y={rowY(i)} fontFamily={MONO} fontSize={CARD_FS} fill={color} opacity={opacity}>
      {text}
    </text>
  );
}

export function EventCard({ id, x, y, k = 1, rows, focus = -1, focusAmt = 0, values = {}, body = 1, opacity = 1, numbers = 0, lit = 0 }: CardProps) {
  if (opacity < 0.01 || body <= 0) return null;
  const rowU = (i: number) => (rows ? rows[i] ?? 0 : 1);
  const hb = CARD_H * clamp(body);
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity}>
      <ellipse cx={CARD_W / 2} cy={CARD_H / 2} rx={CARD_W * 0.78} ry={CARD_H * 0.85} fill={`url(#${id}-halo)`} opacity={0.7 + 0.5 * lit} />
      {/* thickness */}
      <rect x={6} y={10} width={CARD_W} height={hb} rx={18} fill="#050a14" opacity={0.7} />
      <rect x={0} y={0} width={CARD_W} height={hb} rx={18} fill={`url(#${id}-card)`} />
      <rect x={0} y={0} width={CARD_W} height={hb} rx={18} fill="none" stroke={`url(#${id}-rim)`} strokeWidth={2.4 + lit * 1.6} />
      <rect x={18} y={1.5} width={CARD_W - 36} height={2} rx={1} fill="#ffffff" opacity={0.18 * clamp(body)} />
      {focus >= 0 && focusAmt > 0.01 && (
        <g opacity={focusAmt}>
          <rect x={10} y={CARD_PAD + CARD_ROW * focus + 3} width={CARD_W - 20} height={CARD_ROW - 6} rx={10} fill={SKY} opacity={0.14} />
          <path
            d={`M-34,${rowMid(focus) - 13} L-12,${rowMid(focus)} L-34,${rowMid(focus) + 13} Z`}
            fill={SKY}
          />
        </g>
      )}
      {FIELDS.map((f, i) => {
        const u = rowU(i);
        if (u <= 0.01) return null;
        const v = values[f];
        return (
          <g key={f} opacity={clamp(u * 1.5)} transform={`translate(${(1 - smooth(u)) * -16},0)`}>
            {i > 0 && <line x1={22} x2={CARD_W - 22} y1={CARD_PAD + CARD_ROW * i} y2={CARD_PAD + CARD_ROW * i} stroke={SKY} strokeOpacity={0.12} />}
            <text x={28} y={rowY(i)} fontFamily={MONO} fontSize={CARD_FS} fill={SKY} fontWeight={600}>
              {f}
            </text>
            {v}
          </g>
        );
      })}
      {numbers > 0.01 &&
        FIELDS.map((f, i) => {
          const u = clamp(numbers * 7 - i);
          if (u <= 0.01) return null;
          return (
            <g key={f} opacity={u}>
              <circle cx={-30} cy={rowMid(i)} r={17} fill="#0b1a2c" stroke={SKY} strokeWidth={2} />
              <text x={-30} y={rowMid(i) + 7} textAnchor="middle" fontFamily={FONT} fontSize={20} fontWeight={700} fill={SKY_HI}>
                {i + 1}
              </text>
            </g>
          );
        })}
    </g>
  );
}

/** stage position of a point given in card units */
export const cardPt = (c: { x: number; y: number; k: number }, ux: number, uy: number) => ({ x: c.x + ux * c.k, y: c.y + uy * c.k });

// ───────────────────────── the digest grid ─────────────────────────

/** the order in which cells settle, the same every time */
export const SETTLE_ORDER: number[] = (() => {
  const r = mulberry32(256);
  const idx = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const rank: number[] = new Array(256);
  idx.forEach((cell, n) => (rank[cell] = n / 256));
  return rank;
})();

const noiseBit = (i: number, step: number) => {
  let h = (i * 374761393 + step * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 3) & 1;
};

export function GridDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-on`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.5" stopColor={SKY_HI} />
        <stop offset="1" stopColor={SKY} />
      </linearGradient>
      <radialGradient id={`${id}-gridhalo`}>
        <stop offset="0" stopColor={SKY} stopOpacity={0.2} />
        <stop offset="1" stopColor={SKY} stopOpacity={0} />
      </radialGradient>
    </>
  );
}

export interface GridProps {
  id: string;
  x: number;
  y: number;
  cell: number;
  bits: number[];
  /** 0 = all noise, 1 = all settled to `bits` */
  settle?: number;
  /** a running clock that drives the flicker of unsettled cells */
  flick?: number;
  /** cells to mark as changed, and how strongly */
  diff?: boolean[];
  diffAmt?: number;
  appear?: number;
  opacity?: number;
}

export function DigestGrid({ id, x, y, cell, bits, settle = 1, flick = 0, diff, diffAmt = 0, appear = 1, opacity = 1 }: GridProps) {
  if (opacity < 0.01 || appear <= 0.01) return null;
  const W = cell * 16;
  const g = Math.max(1.5, cell * 0.14);
  const step = Math.floor(flick * 14);
  const cells: ReactNode[] = [];
  for (let i = 0; i < 256; i++) {
    const r = Math.floor(i / 16);
    const c = i % 16;
    const a = clamp(appear * 2.2 - (r + c) / 30);
    if (a <= 0.01) continue;
    const settled = settle >= 1 || SETTLE_ORDER[i] < settle;
    const on = settled ? bits[i] === 1 : noiseBit(i, step) === 1;
    const changed = diff && diff[i] && diffAmt > 0.01;
    const fill = changed ? mix('#1b2a3f', ORANGE, diffAmt) : on ? `url(#${id}-on)` : '#13233a';
    cells.push(
      <rect
        key={i}
        x={x + c * cell + g / 2}
        y={y + r * cell + g / 2}
        width={cell - g}
        height={cell - g}
        rx={cell * 0.16}
        fill={fill}
        opacity={a * (settled ? 1 : on ? 0.55 : 0.8)}
      />,
    );
  }
  return (
    <g opacity={opacity}>
      <rect x={x - W * 0.25} y={y - W * 0.25} width={W * 1.5} height={W * 1.5} fill={`url(#${id}-gridhalo)`} opacity={appear} />
      <rect x={x - 8} y={y - 8} width={W + 16} height={W + 16} rx={12} fill="#08111f" stroke={DIGEST} strokeOpacity={0.35 * appear} strokeWidth={2} opacity={appear} />
      {cells}
    </g>
  );
}

// ───────────────────────── the secret key ─────────────────────────

/** The amber key: a ring bow on the left and a long shaft holding the number. */
export function KeyBlock({
  x,
  y,
  w,
  h,
  opacity = 1,
  lit = 0,
  children,
  grey = 0,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  lit?: number;
  grey?: number;
  children?: ReactNode;
}) {
  if (opacity < 0.01) return null;
  const col = mix(AMBER, '#6b7280', grey);
  const bowR = h * 0.5;
  const sx = x + bowR * 1.6;
  return (
    <g opacity={opacity}>
      <Glow x={x + w / 2} y={y + h / 2} r={Math.max(w, h) * 0.6} color={col} opacity={0.35 + 0.5 * lit} />
      <circle cx={x + bowR} cy={y + h / 2} r={bowR} fill="#3a2908" stroke={col} strokeWidth={3} />
      <circle cx={x + bowR} cy={y + h / 2} r={bowR * 0.38} fill={HALO} stroke={col} strokeOpacity={0.6} strokeWidth={2} />
      <rect x={sx} y={y} width={w - (sx - x)} height={h} rx={14} fill="#3a2908" stroke={col} strokeWidth={3} />
      <rect x={sx + 10} y={y + 3} width={w - (sx - x) - 20} height={2} fill="#fff" opacity={0.2} />
      {/* teeth */}
      <path
        d={`M${x + w - 70},${y + h} v18 h16 v-10 h14 v14 h16 v-22`}
        fill="#3a2908"
        stroke={col}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {children}
    </g>
  );
}

// ───────────────────────── the public point ─────────────────────────

export function PubPoint({ x, y, r = 12, opacity = 1, pulse = 0, color = GREEN }: { x: number; y: number; r?: number; opacity?: number; pulse?: number; color?: string }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y} r={r * 4} color={color} opacity={0.8} />
      <circle cx={x} cy={y} r={r * (1.9 + 0.5 * pulse)} fill="none" stroke={color} strokeWidth={2.5} opacity={0.75 - 0.4 * pulse} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#fff" opacity={0.6} />
    </g>
  );
}

// ───────────────────────── client and relay ─────────────────────────

export function NodeBox({
  x,
  y,
  w,
  h,
  label,
  color,
  opacity = 1,
  lit = 0,
  size = 32,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  color: string;
  opacity?: number;
  lit?: number;
  size?: number;
}) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <Glow x={x + w / 2} y={y + h / 2} r={Math.max(w, h) * 0.75} color={color} opacity={0.4 + 0.6 * lit} />
      <rect x={x + 5} y={y + 8} width={w} height={h} rx={20} fill="#050a14" opacity={0.7} />
      <rect x={x} y={y} width={w} height={h} rx={20} fill={mix('#0b1220', color, 0.14 + 0.1 * lit)} stroke={color} strokeWidth={2.5 + lit * 1.5} />
      <rect x={x + 16} y={y + 2} width={w - 32} height={2} rx={1} fill="#fff" opacity={0.2} />
      <text x={x + w / 2} y={y + h / 2 + size * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={size} fill={INK}>
        {label}
      </text>
    </g>
  );
}

/** A plain-text frame on the wire: monospace text on a tinted pill. `hi` marks a character range to light up. */
export function WireFrame({
  x,
  y,
  text,
  color,
  size = 24,
  opacity = 1,
  anchor = 'middle',
  hi,
  hiColor,
  hiAmt = 0,
  dimRest = 0,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  size?: number;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  hi?: [number, number];
  hiColor?: string;
  hiAmt?: number;
  dimRest?: number;
}) {
  if (opacity < 0.01) return null;
  const w = monoWidth(text, size) + 28;
  const h = size * 1.7;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const cw = size * MONO_W;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={mix('#0b1220', color, 0.2)} stroke={color} strokeWidth={2.2} />
      {hi && hiAmt > 0.01 && (
        <rect
          x={x0 + 14 + hi[0] * cw - 3}
          y={y - h / 2 + 5}
          width={(hi[1] - hi[0]) * cw + 6}
          height={h - 10}
          rx={6}
          fill={hiColor ?? color}
          opacity={0.3 * hiAmt}
        />
      )}
      <text y={y + size * 0.35} fontFamily={MONO} fontSize={size} fill={INK} xmlSpace="preserve">
        {Array.from(text).map((chr, k) => {
          const inHi = hi && k >= hi[0] && k < hi[1];
          return (
            <tspan
              key={k}
              x={x0 + 14 + k * cw}
              fill={inHi ? mix(INK, hiColor ?? color, hiAmt) : undefined}
              fontWeight={inHi && hiAmt > 0.5 ? 700 : undefined}
              opacity={hi && !inHi ? 1 - 0.6 * dimRest : undefined}
            >
              {chr}
            </tspan>
          );
        })}
      </text>
    </g>
  );
}

/** width of a WireFrame for a given text */
export const frameWidth = (text: string, size = 24) => monoWidth(text, size) + 28;

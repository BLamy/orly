// Zaps: the recurring cast. The green nostr event card, the orange lightning invoice card, the slate wallet
// server (always on the right), the yellow 16 by 16 digest grid, the yellow receipt key 9630…8f31, the amber
// trust marker, relays, sat tokens and a few small icons. Every chapter draws them from here so they keep one
// look, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';
import { hexToBits, sha256Hex } from '../../primitives';

// ---------------------------------------------------------------------------
// Palette (look.cast in the plan): green is nostr, orange is lightning, yellow is the zap itself.
// ---------------------------------------------------------------------------
export const GREEN = '#4ade80';
export const GREEN_DIM = '#1f6f45';
export const ORANGE = '#fb923c';
export const ORANGE_DIM = '#7c4214';
export const YELLOW = '#facc15';
export const SLATE = '#94a3b8';
export const SLATE_LIT = '#cbd5e1';
export const SKY = '#7dd3fc';
export const RED = '#fb7185'; // trouble
export const RIGHT = '#2dd4bf'; // right, a match
export const AMBER = '#f59e0b'; // somebody's word
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ---------------------------------------------------------------------------
// Example data (all made up apart from the format; the stage says so)
// ---------------------------------------------------------------------------
export const KEY_SHORT = '9630…8f31';
export const RECIPIENT_SHORT = '8234…e6a2';
export const SENDER_SHORT = 'b1a6…9a1f';
export const NOTE_SHORT = '9ae3…94fb';
export const ADDRESS = 'derek@wallet.example';

/** The zap request of chapters 2 to 4. Its digest is computed for real. */
export const ZAP_REQUEST = {
  kind: 9734,
  pubkey: 'b1a6f4e29c8d0a3f5e7b9d1c3a5f7e9b1d3c5a7f9e1b3d5c7a9f1e3b5d7c9a1f',
  created_at: 1700003600,
  tags: [
    ['relays', 'wss://relay.damus.io', 'wss://nos.lol'],
    ['amount', '21000'],
    ['p', '82341f882b6eabcd2ba7f1ef90aad961cf074af15b9ef44a09f9d2a8fbfbe6a2'],
    ['e', '9ae37aa68f48645127299e9453eb5d908a0cbb6058ff340d528ed4d37c8994fb'],
  ],
  content: 'great note ⚡',
  sig: '…',
};
export const REQUEST_JSON = JSON.stringify(ZAP_REQUEST);
export const DESC_HASH = sha256Hex(REQUEST_JSON);
export const DESC_BITS = hexToBits(DESC_HASH);
/** The same request with one character of the content changed: "note" becomes "nate". */
export const TAMPERED_CONTENT = 'great nate ⚡';
export const TAMPERED_HASH = sha256Hex(JSON.stringify({ ...ZAP_REQUEST, content: TAMPERED_CONTENT }));
export const TAMPERED_BITS = hexToBits(TAMPERED_HASH);
/** first 10 and last 6 hex digits, as the plan asks */
export const HASH_SHORT = `${DESC_HASH.slice(0, 10)}…${DESC_HASH.slice(-6)}`;
export const TAMPERED_SHORT = `${TAMPERED_HASH.slice(0, 10)}…${TAMPERED_HASH.slice(-6)}`;

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const hash01 = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** the first n characters of a string, n from a 0..1 progress */
export const typed = (s: string, u: number): string => Array.from(s).slice(0, Math.round(clamp(u) * Array.from(s).length)).join('');
/** monospace advance, in stage units, for a font size */
export const monoW = (size: number, chars: number): number => size * 0.602 * chars;
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = clamp(u);
  return `#${pa.map((v, k) => Math.round(v + (pb[k] - v) * c).toString(16).padStart(2, '0')).join('')}`;
};

// ---------------------------------------------------------------------------
// Text with a dark halo so it reads on any of the reader's backgrounds.
// ---------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  halo = true,
  spacing,
  fit,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
  halo?: boolean;
  spacing?: number;
  /** force the text to exactly this width (for monospace layouts that must line up) */
  fit?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      letterSpacing={spacing}
      textLength={fit}
      lengthAdjust={fit ? 'spacingAndGlyphs' : undefined}
      style={halo ? { paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: size * 0.16, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** Shared gradients. Same ids and content in every chapter, so a repeat is harmless. */
export function CastDefs() {
  return (
    <defs>
      <linearGradient id="nips-zaps-green" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#14402a" />
        <stop offset="1" stopColor="#081a11" />
      </linearGradient>
      <linearGradient id="nips-zaps-orange" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#4a2a10" />
        <stop offset="1" stopColor="#1c0f05" />
      </linearGradient>
      <linearGradient id="nips-zaps-slate" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#2c3a50" />
        <stop offset="1" stopColor="#141b27" />
      </linearGradient>
      <linearGradient id="nips-zaps-yellow" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#3d3410" />
        <stop offset="1" stopColor="#181405" />
      </linearGradient>
      <linearGradient id="nips-zaps-server-front" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b4a61" />
        <stop offset="1" stopColor="#1b2433" />
      </linearGradient>
      <linearGradient id="nips-zaps-server-side" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1a2230" />
        <stop offset="1" stopColor="#10161f" />
      </linearGradient>
      <radialGradient id="nips-zaps-coin" cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#fff3b0" />
        <stop offset="0.45" stopColor="#facc15" />
        <stop offset="1" stopColor="#a16207" />
      </radialGradient>
      <radialGradient id="nips-zaps-seal" cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#86efac" />
        <stop offset="0.5" stopColor="#22a05a" />
        <stop offset="1" stopColor="#0f5130" />
      </radialGradient>
      <linearGradient id="nips-zaps-relay" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1d3a2b" />
        <stop offset="0.45" stopColor="#2f6b4b" />
        <stop offset="1" stopColor="#13271d" />
      </linearGradient>
    </defs>
  );
}

/** A soft round glow made of a few translucent circles. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} pointerEvents="none">
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.07} />
      <circle cx={x} cy={y} r={r * 0.66} fill={color} opacity={0.1} />
      <circle cx={x} cy={y} r={r * 0.36} fill={color} opacity={0.14} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Cards: the nostr event (green), the lightning invoice (orange), menus (orange), slate boxes.
// ---------------------------------------------------------------------------
export type Tone = 'green' | 'orange' | 'slate' | 'yellow';
export const TONE: Record<Tone, { edge: string; fill: string; rim: string }> = {
  green: { edge: GREEN, fill: 'url(#nips-zaps-green)', rim: '#bbf7d0' },
  orange: { edge: ORANGE, fill: 'url(#nips-zaps-orange)', rim: '#fed7aa' },
  slate: { edge: SLATE, fill: 'url(#nips-zaps-slate)', rim: '#e2e8f0' },
  yellow: { edge: YELLOW, fill: 'url(#nips-zaps-yellow)', rim: '#fef08a' },
};

/** A card with thickness: a shadow under it, a gradient face, a lit rim along the top and a soft halo. */
export function Card({
  x, y, w, h, tone, opacity = 1, dashed = false, glow = 0, r = 22, edge, march = 0, width = 3,
}: {
  x: number; y: number; w: number; h: number; tone: Tone; opacity?: number; dashed?: boolean; glow?: number;
  r?: number; edge?: string; march?: number; width?: number;
}) {
  if (opacity <= 0.01 || w < 2 || h < 2) return null;
  const t = TONE[tone];
  const stroke = edge ?? t.edge;
  const rr = Math.min(r, h / 2, w / 2);
  return (
    <g opacity={Math.min(1, opacity)}>
      {!dashed && <rect x={x + 6} y={y + 14} width={w - 4} height={h} rx={rr} fill="#000" opacity={0.35} />}
      {glow > 0.01 && (
        <rect x={x - 7} y={y - 7} width={w + 14} height={h + 14} rx={rr + 7} fill="none" stroke={stroke} strokeWidth={10} opacity={0.16 * glow} />
      )}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={rr}
        fill={dashed ? 'rgba(255,255,255,0.025)' : t.fill}
        stroke={stroke}
        strokeWidth={width}
        strokeDasharray={dashed ? '12 9' : undefined}
        strokeDashoffset={dashed ? -march : undefined}
      />
      {!dashed && (
        <path
          d={`M${x + rr},${y + 2.5} L${x + w - rr},${y + 2.5}`}
          stroke={t.rim}
          strokeWidth={1.6}
          opacity={0.55}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/** A monospace key/value row, as one text element. */
export function Row({
  x, y, k, v, kw, size = 26, kColor = DIM, vColor = INK, opacity = 1, weight = 600,
}: {
  x: number; y: number; k: string; v: ReactNode; kw: number; size?: number; kColor?: string; vColor?: string; opacity?: number; weight?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text y={y} fontSize={size} fontFamily={MONO} opacity={Math.min(1, opacity)}>
      <tspan x={x} fill={kColor} fontWeight={500}>
        {k}
      </tspan>
      <tspan x={x + kw} fill={vColor} fontWeight={weight}>
        {v}
      </tspan>
    </text>
  );
}

/** A soft band behind a row, for highlighting. */
export function Band({ x, y, w, h, color, opacity }: { x: number; y: number; w: number; h: number; color: string; opacity: number }) {
  if (opacity <= 0.01) return null;
  return <rect x={x} y={y} width={w} height={h} rx={10} fill={color} opacity={0.16 * opacity} stroke={color} strokeOpacity={0.55 * opacity} strokeWidth={1.5} />;
}

// ---------------------------------------------------------------------------
// The wallet server: a small rack, always on the right. Its lights blink from the chapter's slow clock.
// ---------------------------------------------------------------------------
export function WalletServer({
  x, y, s = 1, lit = 0, life = 0, opacity = 1, label = 'wallet.example', labelSize = 28,
}: {
  x: number; y: number; s?: number; lit?: number; life?: number; opacity?: number; label?: string | null; labelSize?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = 150;
  const h = 170;
  const d = 26; // depth
  const units = [0, 1, 2];
  return (
    <g opacity={Math.min(1, opacity)}>
      <g transform={`translate(${x},${y}) scale(${s})`}>
        <Glow x={0} y={0} r={170} color={SKY} opacity={0.25 + 0.75 * lit} />
        <ellipse cx={8} cy={h / 2 + 18} rx={w * 0.62} ry={12} fill="#000" opacity={0.35} />
        {/* top and side faces */}
        <path d={`M${-w / 2},${-h / 2} L${-w / 2 + d},${-h / 2 - d * 0.6} L${w / 2 + d},${-h / 2 - d * 0.6} L${w / 2},${-h / 2} Z`} fill="#4a5b76" />
        <path d={`M${w / 2},${-h / 2} L${w / 2 + d},${-h / 2 - d * 0.6} L${w / 2 + d},${h / 2 - d * 0.6} L${w / 2},${h / 2} Z`} fill="url(#nips-zaps-server-side)" />
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill="url(#nips-zaps-server-front)" stroke={mixHex('#64748b', '#bae6fd', lit)} strokeWidth={2} />
        {units.map((i) => {
          const uy = -h / 2 + 18 + i * 50;
          const on = (k: number) => 0.35 + 0.65 * (Math.sin(life * (2.1 + k * 0.7) + i * 1.9 + k) > 0.1 ? 1 : 0);
          return (
            <g key={i}>
              <rect x={-w / 2 + 12} y={uy} width={w - 24} height={36} rx={4} fill="#0f1621" stroke="#2b3a50" strokeWidth={1.2} />
              {[0, 1, 2, 3, 4].map((k) => (
                <rect key={k} x={-w / 2 + 24 + k * 9} y={uy + 12} width={4} height={12} rx={1.5} fill="#334155" />
              ))}
              <circle cx={w / 2 - 34} cy={uy + 18} r={4.2} fill={SKY} opacity={on(0) * (0.5 + 0.5 * lit)} />
              <circle cx={w / 2 - 22} cy={uy + 18} r={4.2} fill={GREEN} opacity={on(1) * (0.4 + 0.6 * lit)} />
            </g>
          );
        })}
      </g>
      {label && (
        <Txt x={x + 10 * s} y={y + (h / 2 + 50) * s} size={labelSize} color={SKY} weight={600}>
          {label}
        </Txt>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The digest: 16 by 16 squares, one per bit of a SHA-256 result. Bright for 1, dim for 0.
// ---------------------------------------------------------------------------
export function DigestGrid({
  x, y, cell, gap, bits, alt, altMix = 0, reveal = 1, opacity = 1, color = YELLOW, frame = true, flash = 0,
}: {
  x: number; y: number; cell: number; gap: number; bits: number[]; alt?: number[]; altMix?: number; reveal?: number;
  opacity?: number; color?: string; frame?: boolean; flash?: number;
}) {
  if (opacity <= 0.01) return null;
  const pitch = cell + gap;
  const size = 16 * pitch - gap;
  const out: ReactNode[] = [];
  for (let i = 0; i < 256; i++) {
    const r = Math.floor(i / 16);
    const c = i % 16;
    const order = hash01(i, 7);
    const u = clamp((reveal * 1.6 - order * 0.6) / 1);
    if (u <= 0) continue;
    const a = bits[i];
    const b = alt ? alt[i] : a;
    const differs = alt && a !== b;
    const mix = differs ? clamp(altMix * 1.4 - hash01(i, 3) * 0.4) : 0;
    const v = a + (b - a) * mix;
    const red = differs ? flash * bump(mix) + (altMix > 0.99 ? flash * 0.6 : 0) : 0;
    const fill = red > 0.05 ? mixHex(color === YELLOW ? '#facc15' : color, '#fb7185', clamp(red)) : color;
    const drop = (1 - smooth(u)) * 18;
    out.push(
      <rect
        key={i}
        x={x + c * pitch}
        y={y + r * pitch - drop}
        width={cell}
        height={cell}
        rx={Math.min(3, cell * 0.2)}
        fill={fill}
        opacity={(0.13 + 0.87 * v) * smooth(u)}
      />,
    );
  }
  return (
    <g opacity={Math.min(1, opacity)}>
      {frame && (
        <rect x={x - pitch * 0.6} y={y - pitch * 0.6} width={size + pitch * 1.2} height={size + pitch * 1.2} rx={pitch * 0.6} fill="#0b0a04" stroke={color} strokeOpacity={0.45} strokeWidth={1.5} />
      )}
      {out}
    </g>
  );
}
export const gridSize = (cell: number, gap: number): number => 16 * (cell + gap) - gap;

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------
/** The receipt key icon: a yellow key, s = 1 is about 64 wide. */
export function KeyIcon({ x, y, s = 1, color = YELLOW, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, opacity)}>
      <circle cx={-18} cy={0} r={14} fill="none" stroke={color} strokeWidth={6} />
      <circle cx={-18} cy={0} r={4} fill={color} opacity={0.5} />
      <path d="M-4,0 L32,0 M22,0 L22,11 M30,0 L30,9" stroke={color} strokeWidth={6} strokeLinecap="round" fill="none" />
    </g>
  );
}

/** The receipt key with its short hex beside it. (x, y) is the key's centre. */
export function ReceiptKey({ x, y, s = 1, opacity = 1, size = 28, glow = 0, hex = true }: { x: number; y: number; s?: number; opacity?: number; size?: number; glow?: number; hex?: boolean }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <Glow x={x} y={y} r={70 * s} color={YELLOW} opacity={glow} />
      <KeyIcon x={x} y={y} s={s} />
      {hex && (
        <Txt x={x + 46 * s} y={y + size * 0.36} size={size} color={YELLOW} anchor="start" mono weight={700}>
          {KEY_SHORT}
        </Txt>
      )}
    </g>
  );
}

export const BOLT_D = 'M0.58,0 L0.08,0.58 L0.44,0.58 L0.32,1 L0.92,0.36 L0.56,0.36 L0.7,0 Z';
/** A lightning bolt in a w by h box centred on (x, y). */
export function Bolt({ x, y, h, color = YELLOW, opacity = 1, stroke }: { x: number; y: number; h: number; color?: string; opacity?: number; stroke?: string }) {
  if (opacity <= 0.01) return null;
  const w = h * 0.7;
  return (
    <path
      d={BOLT_D}
      transform={`translate(${x - w / 2},${y - h / 2}) scale(${w},${h})`}
      fill={color}
      stroke={stroke}
      strokeWidth={stroke ? 0.04 : 0}
      strokeLinejoin="round"
      opacity={Math.min(1, opacity)}
    />
  );
}

/** One sat: a yellow coin with a bolt. */
export function SatToken({ x, y, r = 16, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r * 1.9} fill={YELLOW} opacity={0.12} />
      <circle cx={x} cy={y} r={r} fill="url(#nips-zaps-coin)" stroke="#a16207" strokeWidth={1.5} />
      <Bolt x={x} y={y} h={r * 1.15} color="#7c4a03" />
    </g>
  );
}

/** A wax seal: the signature. */
export function Seal({ x, y, r = 20, opacity = 1, glow = 0 }: { x: number; y: number; r?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const pts = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const rr = i % 2 ? r : r * 0.88;
    return `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`;
  }).join(' ');
  return (
    <g opacity={Math.min(1, opacity)}>
      <Glow x={x} y={y} r={r * 3.2} color={GREEN} opacity={glow} />
      <polygon points={pts} fill="url(#nips-zaps-seal)" stroke="#0f5130" strokeWidth={1} />
      <circle cx={x} cy={y} r={r * 0.58} fill="none" stroke="#bbf7d0" strokeWidth={1.6} opacity={0.7} />
      <path d={`M${x - r * 0.28},${y + r * 0.02} L${x - r * 0.06},${y + r * 0.24} L${x + r * 0.3},${y - r * 0.22}`} stroke="#ecfdf5" strokeWidth={2.2} fill="none" strokeLinecap="round" />
    </g>
  );
}

/** A check mark or a cross, drawn by u. */
export function Tick({ x, y, s = 1, u = 1, color = RIGHT, opacity = 1 }: { x: number; y: number; s?: number; u?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01 || u <= 0) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={22 * s * smooth(u * 1.5)} fill={color} opacity={0.18} />
      <path
        d={`M${x - 11 * s},${y + 1 * s} L${x - 3 * s},${y + 10 * s} L${x + 13 * s},${y - 10 * s}`}
        stroke={color}
        strokeWidth={5 * s}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - clamp(u)}
      />
    </g>
  );
}
export function Cross({ x, y, s = 1, u = 1, color = RED, opacity = 1 }: { x: number; y: number; s?: number; u?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01 || u <= 0) return null;
  const a = clamp(u * 2);
  const b = clamp(u * 2 - 1);
  const k = 16 * s;
  return (
    <g opacity={Math.min(1, opacity)} stroke={color} strokeWidth={6 * s} strokeLinecap="round">
      <line x1={x - k} y1={y - k} x2={x - k + 2 * k * a} y2={y - k + 2 * k * a} />
      {b > 0 && <line x1={x + k} y1={y - k} x2={x + k - 2 * k * b} y2={y - k + 2 * k * b} />}
    </g>
  );
}

/** A relay: a short stack of green-rimmed discs. (x, y) is its centre; s = 1 is about 120 wide. */
export function Relay({ x, y, s = 1, lit = 0, opacity = 1, label = 'relay', labelSize = 26, life = 0 }: { x: number; y: number; s?: number; lit?: number; opacity?: number; label?: string | null; labelSize?: number; life?: number }) {
  if (opacity <= 0.01) return null;
  const rx = 58;
  const ry = 16;
  const discs = [-30, 0, 30];
  return (
    <g opacity={Math.min(1, opacity)}>
      <g transform={`translate(${x},${y}) scale(${s})`}>
        <Glow x={0} y={0} r={130} color={GREEN} opacity={0.2 + 0.8 * lit} />
        {discs.map((dy, i) => (
          <g key={i}>
            <path d={`M${-rx},${dy} L${-rx},${dy + 18} A${rx},${ry} 0 0 0 ${rx},${dy + 18} L${rx},${dy} Z`} fill="url(#nips-zaps-relay)" />
            <ellipse cx={0} cy={dy} rx={rx} ry={ry} fill="#244a36" stroke={mixHex('#2f855a', '#86efac', lit)} strokeWidth={2} />
            <circle cx={rx - 16} cy={dy + 11} r={3} fill={GREEN} opacity={0.4 + 0.6 * (Math.sin(life * 2.6 + i * 2.1) > 0 ? 1 : 0.2)} />
          </g>
        ))}
      </g>
      {label && (
        <Txt x={x} y={y + 78 * s} size={labelSize} color={GREEN} weight={600}>
          {label}
        </Txt>
      )}
    </g>
  );
}

/** A small person: the sender, or anyone. (x, y) is the middle of the body; s = 1 is about 90 tall. */
export function Person({ x, y, s = 1, color = SLATE_LIT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, opacity)}>
      <circle cx={0} cy={-28} r={16} fill={color} />
      <path d="M-30,44 C-30,8 -18,-6 0,-6 C18,-6 30,8 30,44 Z" fill={color} />
    </g>
  );
}

/** A phone wallet. (x, y) is its centre; s = 1 is 90 by 160. */
export function Phone({ x, y, s = 1, opacity = 1, dashed = false, lit = 0, march = 0 }: { x: number; y: number; s?: number; opacity?: number; dashed?: boolean; lit?: number; march?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, opacity)}>
      <Glow x={0} y={0} r={120} color={ORANGE} opacity={lit} />
      <rect x={-45} y={-80} width={90} height={160} rx={16} fill={dashed ? 'none' : '#1e2633'} stroke={ORANGE} strokeWidth={3} strokeDasharray={dashed ? '9 7' : undefined} strokeDashoffset={-march} />
      {!dashed && <rect x={-36} y={-64} width={72} height={124} rx={6} fill="#2a1a0c" />}
      <Bolt x={0} y={-4} h={50} color={ORANGE} opacity={dashed ? 0.7 : 1} />
    </g>
  );
}

/** An envelope. (x, y) is its centre. */
export function Envelope({ x, y, w = 180, h = 120, color = GREEN, opacity = 1, seal = true, flap = 1 }: { x: number; y: number; w?: number; h?: number; color?: string; opacity?: number; seal?: boolean; flap?: number }) {
  if (opacity <= 0.01) return null;
  const l = x - w / 2;
  const t = y - h / 2;
  const fy = t + h * 0.55 * flap;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={l + 6} y={t + 12} width={w - 4} height={h} rx={10} fill="#000" opacity={0.35} />
      <rect x={l} y={t} width={w} height={h} rx={10} fill="url(#nips-zaps-green)" stroke={color} strokeWidth={3} />
      <path d={`M${l + 8},${t + h - 8} L${x},${t + h * 0.5} L${l + w - 8},${t + h - 8}`} stroke={color} strokeWidth={1.5} fill="none" opacity={0.45} />
      <path d={`M${l + 4},${t + 4} L${x},${fy} L${l + w - 4},${t + 4}`} stroke={color} strokeWidth={3} fill="none" strokeLinejoin="round" />
      {seal && <Seal x={x} y={fy} r={h * 0.15} />}
    </g>
  );
}

/** An open hand: "taking someone's word". (x, y) is its centre; s = 1 is about 60 tall. */
export function Hand({ x, y, s = 1, color = AMBER, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, opacity)} fill={color}>
      <rect x={-17} y={-30} width={8} height={30} rx={4} />
      <rect x={-7} y={-36} width={8} height={36} rx={4} />
      <rect x={3} y={-33} width={8} height={33} rx={4} />
      <rect x={13} y={-26} width={8} height={26} rx={4} />
      <path d="M-18,-6 L21,-6 L21,10 C21,22 12,30 1,30 C-10,30 -16,24 -22,14 L-32,-2 C-35,-7 -28,-12 -23,-7 L-18,-1 Z" />
    </g>
  );
}

/** The trust marker: a dashed amber outline with a hand at its corner, wherever the picture rests on someone's word. */
export function TrustMarker({ x, y, w, h, u = 1, march = 0, opacity = 1, r = 24 }: { x: number; y: number; w: number; h: number; u?: number; march?: number; opacity?: number; r?: number }) {
  if (opacity <= 0.01 || u <= 0) return null;
  const per = 2 * (w + h);
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={AMBER} fillOpacity={0.05 * u} stroke={AMBER} strokeWidth={3.5} strokeDasharray="14 10" strokeDashoffset={-march} opacity={clamp(u * 1.5)} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={AMBER} strokeWidth={10} opacity={0.12 * u} strokeDasharray={`${per * u} ${per}`} />
      <Hand x={x + w} y={y + 4} s={1.05 * smooth(u * 1.4)} />
    </g>
  );
}

/** A quadratic arc drawn up to `u`, with an arrowhead at its tip. */
export function Arc({
  x1, y1, cx, cy, x2, y2, u = 1, color, width = 4, dash, opacity = 1, head = true, march = 0,
}: {
  x1: number; y1: number; cx: number; cy: number; x2: number; y2: number; u?: number; color: string; width?: number;
  dash?: string; opacity?: number; head?: boolean; march?: number;
}) {
  if (opacity <= 0.01 || u <= 0.001) return null;
  const n = 36;
  const m = Math.max(1, Math.round(n * clamp(u)));
  const pts: [number, number][] = [];
  const at = (t: number): [number, number] => [
    (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2,
    (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2,
  ];
  for (let i = 0; i <= m; i++) pts.push(at((i / m) * clamp(u)));
  const [ex, ey] = pts[pts.length - 1];
  const [px, py] = pts[Math.max(0, pts.length - 2)];
  const ang = Math.atan2(ey - py, ex - px);
  const hs = width * 3.4;
  const d = `M${pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' L')}`;
  return (
    <g opacity={Math.min(1, opacity)}>
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} strokeDashoffset={-march} />
      {head && (
        <path
          d={`M${ex + Math.cos(ang) * hs * 0.4},${ey + Math.sin(ang) * hs * 0.4} L${ex + Math.cos(ang + 2.5) * hs},${ey + Math.sin(ang + 2.5) * hs} L${ex + Math.cos(ang - 2.5) * hs},${ey + Math.sin(ang - 2.5) * hs} Z`}
          fill={color}
        />
      )}
    </g>
  );
}
/** a point on the same quadratic, for things riding along an arc */
export const arcAt = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, t: number): [number, number] => [
  (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2,
  (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2,
];

/** A pill-shaped tag with a word in it. (x, y) is its centre. */
export function Pill({ x, y, text, size = 24, color = INK, edge = SLATE, opacity = 1, mono = false, fill = '#0d131d' }: { x: number; y: number; text: string; size?: number; color?: string; edge?: string; opacity?: number; mono?: boolean; fill?: string }) {
  if (opacity <= 0.01) return null;
  const w = (mono ? monoW(size, Array.from(text).length) : size * 0.56 * text.length) + size * 1.3;
  const h = size * 1.75;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={edge} strokeWidth={2} />
      <Txt x={x} y={y + size * 0.36} size={size} color={color} mono={mono} halo={false}>
        {text}
      </Txt>
    </g>
  );
}

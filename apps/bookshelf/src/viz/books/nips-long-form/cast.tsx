// Long Form: the recurring cast. The article page (a bright paper sheet with a green title bar, a
// summary line, two topic pills and thick body bars), the event card (a dark card of tag chips), the
// amber address plate (kind, author, label), the violet 16 by 16 hash grid, the grey relay slab, and
// a few icons. Every chapter draws them from here so they keep one look and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';
import { hexToBits, sha256Hex } from '../../primitives';

// ---------------------------------------------------------------------------
// Palette (look.cast in the plan)
// ---------------------------------------------------------------------------
export const GREEN = '#3a8b3a'; // the article page
export const GREEN_LIT = '#5cc25c';
export const CARD = '#2f4b7c'; // the event card
export const CARD_LIT = '#6f97dd';
export const CARD_FILL = '#111a2c';
export const CHIP_FILL = '#1a2742';
export const AMBER = '#d9822b'; // the address plate
export const AMBER_LIT = '#f4a352';
export const VIOLET = '#6b4fd3'; // the hash grid
export const VIOLET_LIT = '#9b7dff';
export const VIOLET_DARK = '#1e1842';
export const RELAY = '#7a8088';
export const RED = '#e5534b'; // rejected or gone
export const GOOD = '#34d399'; // right
export const FROZEN = '#6cb6ff'; // the hash link, frozen
export const HILITE = '#ffd84d'; // a reader's highlight
export const PAPER = '#f3efe4';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ---------------------------------------------------------------------------
// Example data shared by chapters (all made up, and the stage says so)
// ---------------------------------------------------------------------------
export const TITLE = 'Why Relays Matter';
export const SUMMARY = 'Dumb pipes, durable words.';
export const TOPICS = ['nostr', 'infrastructure'] as const;
export const LABEL = 'why-relays';
export const AUTHOR = '8e0d…';
export const HASH_V1 = 'a3f9…';
export const HASH_V2 = 'b71c…';
export const SENTENCE = 'Every post you have ever made lives on a relay.';

// The file in chapter 3: real SHA-256 over example bytes, and over a copy with one character changed.
// (The old scene's string has a NUL byte after .jpg; it is kept, so the count matches what was recorded.)
export const FILE_BYTES = 'nostr:sunset.jpg\u0000illustrative image payload — 1.2MB';
export const X_HEX = sha256Hex(FILE_BYTES);
export const X_BITS = hexToBits(X_HEX);
export const BAD_HEX = sha256Hex(FILE_BYTES.replace('sunset', 'sunse7'));
export const BAD_BITS = hexToBits(BAD_HEX);
export const FLIPPED = X_BITS.reduce((n, b, i) => n + (b !== BAD_BITS[i] ? 1 : 0), 0);
if (FLIPPED !== 134) throw new Error(`the tampered copy should differ in 134 bits, not ${FLIPPED}`);

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const smooth = (u: number): number => u * u * (3 - 2 * u);
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
/** 0 → 1 → 0 bump, for pulses. */
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const hash01 = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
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
  italic = false,
  spacing,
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
  italic?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      opacity={opacity}
      letterSpacing={spacing}
      style={halo ? { paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: size * 0.16, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** Shared gradients. Same ids and same content in every chapter, so a repeat is harmless. */
export function CastDefs() {
  return (
    <defs>
      <linearGradient id="nips-long-form-paper" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#fbf8f0" />
        <stop offset="1" stopColor="#e4ddcc" />
      </linearGradient>
      <linearGradient id="nips-long-form-title" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4aa64a" />
        <stop offset="1" stopColor="#2f7a2f" />
      </linearGradient>
      <linearGradient id="nips-long-form-card" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#18233b" />
        <stop offset="1" stopColor="#0c1322" />
      </linearGradient>
      <linearGradient id="nips-long-form-plate" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f0a04c" />
        <stop offset="0.55" stopColor="#d9822b" />
        <stop offset="1" stopColor="#a85f1a" />
      </linearGradient>
      <linearGradient id="nips-long-form-slab" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8d939b" />
        <stop offset="0.5" stopColor="#6c727a" />
        <stop offset="1" stopColor="#4c5158" />
      </linearGradient>
      <radialGradient id="nips-long-form-glow">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="nips-long-form-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2b3d7a" />
        <stop offset="0.55" stopColor="#e2725b" />
        <stop offset="1" stopColor="#ffc46b" />
      </linearGradient>
      <linearGradient id="nips-long-form-sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e88a5a" />
        <stop offset="1" stopColor="#1d3a63" />
      </linearGradient>
    </defs>
  );
}

/** A soft round glow made of a radial gradient. */
export function Glow({ x, y, r, color, opacity }: { x: number; y: number; r: number; color: string; opacity: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.18} />
      <circle cx={x} cy={y} r={r * 0.62} fill={color} opacity={0.22} />
      <circle cx={x} cy={y} r={r * 0.3} fill={color} opacity={0.25} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The article page. Unit page is 360 by 480; parts are placed by their top-left corner.
// ---------------------------------------------------------------------------
export const PAGE_W = 360;
export const PAGE_H = 480;
export const PART = {
  title: { x: 24, y: 26, w: 312, h: 66 },
  summary: { x: 24, y: 106, w: 312, h: 32 },
  pills: { x: 24, y: 152, w: 312, h: 36 },
  body: { x: 24, y: 214, w: 312, h: 240 },
} as const;
export type PartName = keyof typeof PART;
export const BODY_BARS = [312, 296, 312, 248, 312, 284, 176];
export const BAR_PITCH = 34;
export const BAR_H = 17;

/** Where a part's top-left sits for a page placed at (x, y) with scale s. */
export const partAt = (name: PartName, x: number, y: number, s: number) => ({
  x: x + PART[name].x * s,
  y: y + PART[name].y * s,
});

export function PageSheet({
  x, y, s = 1, opacity = 1, ghost = false, rim = 0,
}: { x: number; y: number; s?: number; opacity?: number; ghost?: boolean; rim?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {!ghost && <rect x={10} y={14} width={PAGE_W} height={PAGE_H} rx={16} fill="#000" opacity={0.35} />}
      <rect
        width={PAGE_W}
        height={PAGE_H}
        rx={16}
        fill={ghost ? 'none' : 'url(#nips-long-form-paper)'}
        stroke={ghost ? '#9aa1aa' : '#ffffff'}
        strokeOpacity={ghost ? 0.8 : 0.6}
        strokeWidth={ghost ? 3 / s : 2}
        strokeDasharray={ghost ? `${12 / s} ${9 / s}` : undefined}
      />
      {rim > 0 && <rect x={-5} y={-5} width={PAGE_W + 10} height={PAGE_H + 10} rx={20} fill="none" stroke={GREEN_LIT} strokeWidth={5} opacity={rim} />}
    </g>
  );
}

export function PageTitle({ x, y, s = 1, opacity = 1, glow = 0, bare = false }: { x: number; y: number; s?: number; opacity?: number; glow?: number; bare?: boolean }) {
  if (opacity <= 0.003) return null;
  const { w, h } = PART.title;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {glow > 0 && <rect x={-8} y={-8} width={w + 16} height={h + 16} rx={14} fill={GREEN_LIT} opacity={0.45 * glow} />}
      <rect width={w} height={h} rx={10} fill="url(#nips-long-form-title)" />
      <rect x={4} y={3} width={w - 8} height={6} rx={3} fill="#ffffff" opacity={0.18} />
      {bare ? (
        <rect x={40} y={h / 2 - 8} width={w - 80} height={16} rx={8} fill="#ffffff" opacity={0.85} />
      ) : (
        <text x={w / 2} y={h / 2 + 11} fontSize={31} fontWeight={800} fontFamily={UI} fill="#ffffff" textAnchor="middle">
          {TITLE}
        </text>
      )}
    </g>
  );
}

export function PageSummary({ x, y, s = 1, opacity = 1, glow = 0, bare = false }: { x: number; y: number; s?: number; opacity?: number; glow?: number; bare?: boolean }) {
  if (opacity <= 0.003) return null;
  const { w, h } = PART.summary;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {glow > 0 && <rect x={-8} y={-6} width={w + 16} height={h + 12} rx={10} fill={GREEN_LIT} opacity={0.4 * glow} />}
      {bare ? (
        <rect x={0} y={8} width={270} height={14} rx={7} fill="#8a8578" />
      ) : (
        <text x={0} y={h - 8} fontSize={24} fontStyle="italic" fontWeight={500} fontFamily={UI} fill="#4a4a44">
          {SUMMARY}
        </text>
      )}
    </g>
  );
}

export function PagePills({
  x, y, s = 1, opacity = 1, glow = 0, only, bare = false,
}: { x: number; y: number; s?: number; opacity?: number; glow?: number; only?: 0 | 1; bare?: boolean }) {
  if (opacity <= 0.003) return null;
  const pills = [
    { x: 0, w: 96, t: TOPICS[0] },
    { x: 108, w: 176, t: TOPICS[1] },
  ];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {pills.map((p, i) =>
        only !== undefined && only !== i ? null : (
          <g key={i} transform={only !== undefined ? `translate(${-p.x},0)` : undefined}>
            {glow > 0 && <rect x={p.x - 7} y={-7} width={p.w + 14} height={50} rx={25} fill={GREEN_LIT} opacity={0.45 * glow} />}
            <rect x={p.x} y={0} width={p.w} height={36} rx={18} fill="#d8ecd6" stroke={GREEN} strokeWidth={2.5} />
            {!bare && (
              <text x={p.x + p.w / 2} y={25} fontSize={21} fontWeight={700} fontFamily={UI} fill="#2a6a2a" textAnchor="middle">
                {p.t}
              </text>
            )}
          </g>
        ),
      )}
    </g>
  );
}

/** Thick grey body bars. `squash` 0..1 folds them into one line; `typo` underlines a word red. */
export function PageBody({
  x, y, s = 1, opacity = 1, glow = 0, squash = 0, typo = 0, color = '#bdb6a6',
}: { x: number; y: number; s?: number; opacity?: number; glow?: number; squash?: number; typo?: number; color?: string }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {glow > 0 && <rect x={-10} y={-10} width={PART.body.w + 20} height={PART.body.h + 14} rx={14} fill={GREEN_LIT} opacity={0.32 * glow} />}
      {BODY_BARS.map((w, i) => {
        const yy = lerp(i * BAR_PITCH, 0, squash);
        return <rect key={i} x={0} y={yy} width={w} height={BAR_H} rx={8} fill={color} />;
      })}
      {typo > 0 && (
        <g opacity={typo}>
          <rect x={150} y={BAR_PITCH * 2 - 6} width={92} height={BAR_H + 12} rx={6} fill="#fff" opacity={0.0} />
          <path
            d={`M150 ${BAR_PITCH * 2 + BAR_H + 6} q 7.5 -7 15 0 t 15 0 t 15 0 t 15 0 t 15 0 t 15 0`}
            fill="none"
            stroke={RED}
            strokeWidth={4}
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  );
}

/** The whole page at once, every part at home. */
export function ArticlePage({
  x, y, s = 1, opacity = 1, typo = 0, rim = 0, bare = false,
}: { x: number; y: number; s?: number; opacity?: number; typo?: number; rim?: number; bare?: boolean }) {
  if (opacity <= 0.003) return null;
  const at = (n: PartName) => partAt(n, x, y, s);
  return (
    <g opacity={opacity}>
      <PageSheet x={x} y={y} s={s} rim={rim} />
      <PageTitle {...at('title')} s={s} bare={bare} />
      <PageSummary {...at('summary')} s={s} bare={bare} />
      <PagePills {...at('pills')} s={s} bare={bare} />
      <PageBody {...at('body')} s={s} typo={typo} />
    </g>
  );
}

/** A grey ghost of the page: dashed outline, grey blocks. `fade` takes the blocks away, leaving the outline. */
export function GhostPage({ x, y, s = 1, opacity = 1, fade = 0 }: { x: number; y: number; s?: number; opacity?: number; fade?: number }) {
  if (opacity <= 0.003) return null;
  const at = (n: PartName) => partAt(n, x, y, s);
  const t = at('title');
  const b = at('body');
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={PAGE_W * s} height={PAGE_H * s} rx={16 * s} fill="#2b3038" opacity={1 - fade} />
      {fade < 0.999 && (
        <g opacity={1 - fade}>
          <rect x={t.x} y={t.y} width={PART.title.w * s} height={PART.title.h * s} rx={10 * s} fill="#5a616b" />
          {BODY_BARS.map((w, i) => (
            <rect key={i} x={b.x} y={b.y + i * BAR_PITCH * s} width={w * s} height={BAR_H * s} rx={8 * s} fill="#4a5058" />
          ))}
        </g>
      )}
      <rect x={x} y={y} width={PAGE_W * s} height={PAGE_H * s} rx={16 * s} fill="none" stroke="#a3aab4" strokeWidth={3} strokeDasharray="12 9" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The event card and its tag chips
// ---------------------------------------------------------------------------
export function CardShell({
  x, y, w, h, opacity = 1, edge = 0, label = 'event', glow = 0, edgeColor = GREEN_LIT,
}: { x: number; y: number; w: number; h: number; opacity?: number; edge?: number; label?: string; glow?: number; edgeColor?: string }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <rect x={x + 10} y={y + 14} width={w} height={h} rx={18} fill="#000" opacity={0.35} />
      {glow > 0 && <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={24} fill="none" stroke={CARD_LIT} strokeWidth={6} opacity={glow} />}
      <rect x={x} y={y} width={w} height={h} rx={18} fill="url(#nips-long-form-card)" stroke={CARD_LIT} strokeOpacity={0.75} strokeWidth={2.5} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={4} rx={2} fill="#ffffff" opacity={0.08} />
      {edge > 0 && <rect x={x - 2} y={y + 16} width={9} height={h - 32} rx={4.5} fill={edgeColor} opacity={edge} />}
      {label && (
        <text x={x + 26} y={y + 42} fontSize={22} fontFamily={MONO} fontWeight={700} fill={CARD_LIT} letterSpacing={2}>
          {label}
        </text>
      )}
    </g>
  );
}

export function Chip({
  x, y, w, h = 52, k, v, opacity = 1, glow = 0, kColor = CARD_LIT, vColor = '#f2f5fb', vSize = 24, kw = 0, mono = false, dashed = false,
}: {
  x: number; y: number; w: number; h?: number; k: string; v: ReactNode; opacity?: number; glow?: number;
  kColor?: string; vColor?: string; vSize?: number; kw?: number; mono?: boolean; dashed?: boolean;
}) {
  if (opacity <= 0.003) return null;
  const keyW = kw || Math.max(44, k.length * 14 + 28);
  return (
    <g opacity={opacity}>
      {glow > 0 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={14} fill={kColor} opacity={0.3 * glow} />}
      <rect
        x={x} y={y} width={w} height={h} rx={10}
        fill={CHIP_FILL}
        stroke={kColor}
        strokeOpacity={dashed ? 0.9 : 0.45}
        strokeWidth={2}
        strokeDasharray={dashed ? '9 7' : undefined}
      />
      <rect x={x} y={y} width={keyW} height={h} rx={10} fill={kColor} opacity={0.2} />
      <text y={y + h / 2 + 8} fontWeight={700} fontSize={Math.min(22, vSize)}>
        <tspan x={x + keyW / 2} fontSize={22} fontFamily={MONO} fill={kColor} textAnchor="middle">
          {k}
        </tspan>
        <tspan x={x + keyW + 14} y={y + h / 2 + vSize * 0.34} fontSize={vSize} fontFamily={mono ? MONO : UI} fontWeight={600} fill={vColor} textAnchor="start">
          {v}
        </tspan>
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// The address plate: kind · author · label
// ---------------------------------------------------------------------------
export interface PlateSeg {
  name: string;
  value: string;
  w: number;
  fill: number; // 0 = only the name, 1 = value printed
}
export function AddressPlate({
  x, y, h, segs, opacity = 1, glow = 0, nameSize = 22, valueSize = 30, names = 1, sheen = -1,
}: { x: number; y: number; h: number; segs: PlateSeg[]; opacity?: number; glow?: number; nameSize?: number; valueSize?: number; names?: number; sheen?: number }) {
  if (opacity <= 0.003) return null;
  const total = segs.reduce((a, s) => a + s.w, 0) + (segs.length - 1) * 6;
  let cx = x;
  return (
    <g opacity={opacity}>
      {glow > 0 && <rect x={x - 10} y={y - 10} width={total + 20} height={h + 20} rx={18} fill={AMBER_LIT} opacity={0.35 * glow} />}
      <rect x={x + 6} y={y + 9} width={total} height={h} rx={12} fill="#000" opacity={0.35} />
      {segs.map((s, i) => {
        const sx = cx;
        cx += s.w + 6;
        const filled = clamp(s.fill);
        return (
          <g key={i}>
            <rect x={sx} y={y} width={s.w} height={h} rx={10} fill={filled > 0 ? 'url(#nips-long-form-plate)' : '#3a2a18'} stroke={AMBER_LIT} strokeWidth={2.5} />
            {filled > 0 && <rect x={sx} y={y} width={s.w} height={h} rx={10} fill="#3a2a18" opacity={1 - filled} />}
            <rect x={sx + 4} y={y + 3} width={s.w - 8} height={5} rx={2.5} fill="#fff" opacity={0.22 * filled} />
            <text x={sx + s.w / 2} y={filled > 0.5 ? y + nameSize + 6 : y + h / 2 + nameSize * 0.35} fontSize={Math.min(nameSize, valueSize)} textAnchor="middle">
              {names > 0 && (
                <tspan x={sx + s.w / 2} fontSize={nameSize} fontFamily={UI} fontWeight={700} fill={filled > 0.5 ? '#3b1f05' : AMBER_LIT} opacity={names}>
                  {s.name}
                </tspan>
              )}
              {filled > 0.5 && (
                <tspan x={sx + s.w / 2} y={names > 0 ? y + h - 16 : y + h / 2 + valueSize * 0.36} fontSize={valueSize} fontFamily={MONO} fontWeight={800} fill="#1d0f02">
                  {s.value}
                </tspan>
              )}
            </text>
          </g>
        );
      })}
      {sheen >= 0 && sheen <= 1 && (
        <rect x={x + sheen * (total + 80) - 60} y={y + 2} width={26} height={h - 4} rx={8} fill="#fff" opacity={0.22 * Math.sin(sheen * Math.PI)} transform={`skewX(-18)`} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
      )}
    </g>
  );
}

/** Plate segment widths sized to fit the example values at a given value size. */
export const plateSegs = (fill: [number, number, number], scale = 1): PlateSeg[] => [
  { name: 'kind', value: '30023', w: 150 * scale, fill: fill[0] },
  { name: 'author', value: AUTHOR, w: 150 * scale, fill: fill[1] },
  { name: 'label', value: LABEL, w: 250 * scale, fill: fill[2] },
];

// ---------------------------------------------------------------------------
// The hash grid: 16 by 16, a lit cell is a 1
// ---------------------------------------------------------------------------
export function HashGrid({
  x, y, pitch, bits, reveal = 1, opacity = 1, diff, diffU = 0, scan = -1, glow = 0, tint, frame = true,
}: {
  x: number; y: number; pitch: number; bits: number[]; reveal?: number; opacity?: number;
  /** the other grid's bits: cells that differ turn red as diffU runs */
  diff?: number[]; diffU?: number;
  /** a cell index up to which cells are counted (highlighted) */
  scan?: number;
  glow?: number;
  tint?: string;
  frame?: boolean;
}) {
  if (opacity <= 0.003) return null;
  const cell = pitch * 0.84;
  const size = pitch * 16 - (pitch - cell);
  const cells: ReactNode[] = [];
  const rank = diff ? flipRank(bits, diff) : null;
  const nDiff = rank ? rank.n : 0;
  for (let i = 0; i < 256; i++) {
    const r = Math.floor(i / 16);
    const c = i % 16;
    const u = clamp(reveal * 20 - (r + c * 0.25));
    if (u <= 0) continue;
    let lit = bits[i] === 1;
    let bad = false;
    if (rank && rank.of[i] >= 0 && diffU * nDiff >= rank.of[i] + 1 - 1e-9) {
      lit = !lit;
      bad = true;
    }
    const counted = scan >= 0 && i <= scan;
    const fill = bad ? (lit ? '#ff7a70' : '#5a1a1c') : lit ? tint ?? VIOLET_LIT : VIOLET_DARK;
    cells.push(
      <rect
        key={i}
        x={x + c * pitch + (cell * (1 - u)) / 2}
        y={y + r * pitch + (cell * (1 - u)) / 2}
        width={cell * u}
        height={cell * u}
        rx={cell * 0.18}
        fill={fill}
        stroke={bad ? RED : counted ? '#ffffff' : undefined}
        strokeWidth={bad ? 2.2 : counted ? 1.4 : undefined}
        strokeOpacity={counted && !bad ? 0.55 : 1}
      />,
    );
  }
  return (
    <g opacity={opacity}>
      {glow > 0 && <rect x={x - 16} y={y - 16} width={size + 32} height={size + 32} rx={20} fill={VIOLET_LIT} opacity={0.22 * glow} />}
      {frame && <rect x={x - 10} y={y - 10} width={size + 20} height={size + 20} rx={14} fill="#0d0b1e" stroke={VIOLET} strokeWidth={2.5} />}
      {cells}
    </g>
  );
}
export const gridSize = (pitch: number): number => pitch * 16 - pitch * 0.16;

/** The order in which differing cells flip: a fixed scatter, set by a hash of the index. */
const rankCache = new Map<string, { of: number[]; n: number }>();
export function flipRank(a: number[], b: number[]): { of: number[]; n: number } {
  const key = a.join('') + b.join('');
  const hit = rankCache.get(key);
  if (hit) return hit;
  const idx: number[] = [];
  for (let i = 0; i < 256; i++) if (a[i] !== b[i]) idx.push(i);
  idx.sort((p, q) => hash01(p, 7) - hash01(q, 7));
  const of = new Array<number>(256).fill(-1);
  idx.forEach((i, k) => (of[i] = k));
  const out = { of, n: idx.length };
  rankCache.set(key, out);
  return out;
}
/** How many cells have flipped at a given diffU. */
export const flippedAt = (u: number, n: number): number => Math.min(n, Math.floor(u * n + 1e-9));

// ---------------------------------------------------------------------------
// The relay slab
// ---------------------------------------------------------------------------
export function RelaySlab({
  x, y, w, h, opacity = 1, label = 'relay', labelSize = 26, slots = 0,
}: { x: number; y: number; w: number; h: number; opacity?: number; label?: string; labelSize?: number; slots?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <rect x={x + 8} y={y + 12} width={w} height={h} rx={14} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill="url(#nips-long-form-slab)" stroke="#b5bac1" strokeWidth={2} />
      <rect x={x + 4} y={y + 3} width={w - 8} height={5} rx={2.5} fill="#fff" opacity={0.25} />
      {[0, 1].map((i) => (
        <circle key={i} cx={i ? x + w - 18 : x + 18} cy={y + 18} r={4} fill="#3b3f45" />
      ))}
      {Array.from({ length: slots }, (_, i) => (
        <rect key={i} x={x + 22 + i * ((w - 44) / slots)} y={y + h - 30} width={(w - 44) / slots - 10} height={12} rx={6} fill="#33373d" />
      ))}
      {label && (
        <text x={x + w / 2} y={y + labelSize + 14} fontSize={labelSize} fontFamily={UI} fontWeight={800} fill="#1f2226" textAnchor="middle" letterSpacing={3}>
          {label}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------
export function Cross({ x, y, r = 28, opacity = 1, color = RED, width = 9 }: { x: number; y: number; r?: number; opacity?: number; color?: string; width?: number }) {
  if (opacity <= 0.003) return null;
  const d = r * opacity;
  return (
    <g opacity={Math.min(1, opacity * 1.5)}>
      <path d={`M${x - d} ${y - d} L${x + d} ${y + d} M${x + d} ${y - d} L${x - d} ${y + d}`} stroke="#000" strokeOpacity={0.35} strokeWidth={width + 5} strokeLinecap="round" />
      <path d={`M${x - d} ${y - d} L${x + d} ${y + d} M${x + d} ${y - d} L${x - d} ${y + d}`} stroke={color} strokeWidth={width} strokeLinecap="round" />
    </g>
  );
}

export function Tick({ x, y, r = 28, opacity = 1, color = GOOD, width = 9 }: { x: number; y: number; r?: number; opacity?: number; color?: string; width?: number }) {
  if (opacity <= 0.003) return null;
  const u = clamp(opacity * 1.2);
  const len = r * 2.4;
  return (
    <path
      d={`M${x - r} ${y} L${x - r * 0.3} ${y + r * 0.7} L${x + r} ${y - r * 0.8}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - u)}
      opacity={Math.min(1, opacity * 2)}
    />
  );
}

/** "made-up example" badge. */
export function Badge({ x, y, opacity = 1, text = 'made-up example', anchor = 'start' }: { x: number; y: number; opacity?: number; text?: string; anchor?: 'start' | 'middle' | 'end' }) {
  if (opacity <= 0.003) return null;
  const w = text.length * 11 + 28;
  const bx = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={opacity}>
      <rect x={bx} y={y - 26} width={w} height={36} rx={18} fill="#2a2416" stroke={AMBER_LIT} strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={bx + w / 2} y={y - 1} fontSize={20} fontFamily={UI} fontWeight={600} fill="#f3d7b0" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

export function Lock({ x, y, s = 1, opacity = 1, color = '#f2f5fb' }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d="M-11 -4 V-13 a11 11 0 0 1 22 0 V-4" fill="none" stroke={color} strokeWidth={5} />
      <rect x={-17} y={-5} width={34} height={27} rx={5} fill={color} />
      <circle cx={0} cy={7} r={4} fill="#1a2742" />
    </g>
  );
}

export function Pencil({ x, y, s = 1, opacity = 1, angle = -40 }: { x: number; y: number; s?: number; opacity?: number; angle?: number }) {
  if (opacity <= 0.003) return null;
  // tip at (x, y)
  return (
    <g transform={`translate(${x},${y}) rotate(${angle}) scale(${s})`} opacity={opacity}>
      <path d="M0 0 L12 -6 L12 6 Z" fill="#3a2a18" />
      <path d="M12 -6 L20 -9 L20 9 L12 6 Z" fill="#f2d3a0" />
      <rect x={20} y={-9} width={70} height={18} fill={AMBER} />
      <rect x={20} y={-9} width={70} height={6} fill="#ffffff" opacity={0.25} />
      <rect x={90} y={-9} width={10} height={18} fill="#c9ccd1" />
      <rect x={100} y={-9} width={14} height={18} rx={4} fill="#e8838a" />
    </g>
  );
}

/** A mouse pointer, tip at (x, y). */
export function Pointer({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d="M0 0 L0 34 L9 26 L16 41 L22 38 L15 23 L27 23 Z" fill="#ffffff" stroke="#111" strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  );
}

/** A drawn sunset over water, in a w by h frame. `blur` 1 draws only soft blobs. */
export function Sunset({
  x, y, w, h, opacity = 1, blur = 0, id, broken = 0,
}: { x: number; y: number; w: number; h: number; opacity?: number; blur?: number; id: string; broken?: number }) {
  if (opacity <= 0.003) return null;
  const sharp = 1 - blur;
  return (
    <g opacity={opacity}>
      <clipPath id={id}>
        <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) * 0.06} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h * 0.62} fill="url(#nips-long-form-sky)" />
        <rect x={x} y={y + h * 0.62} width={w} height={h * 0.38} fill="url(#nips-long-form-sea)" />
        {/* soft version: big blobs */}
        <g opacity={blur}>
          <circle cx={x + w * 0.55} cy={y + h * 0.58} r={h * 0.38} fill="#ffcf73" opacity={0.55} />
          <circle cx={x + w * 0.2} cy={y + h * 0.3} r={h * 0.4} fill="#4a5aa0" opacity={0.4} />
          <circle cx={x + w * 0.85} cy={y + h * 0.8} r={h * 0.35} fill="#24406a" opacity={0.5} />
        </g>
        <g opacity={sharp}>
          <circle cx={x + w * 0.55} cy={y + h * 0.6} r={h * 0.16} fill="#ffe08a" />
          <circle cx={x + w * 0.55} cy={y + h * 0.6} r={h * 0.24} fill="#ffe08a" opacity={0.25} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={x + w * (0.44 + i * 0.015)} y={y + h * (0.67 + i * 0.07)} width={w * (0.22 - i * 0.03)} height={h * 0.025} rx={h * 0.012} fill="#ffe8a8" opacity={0.75 - i * 0.12} />
          ))}
          <path
            d={`M${x} ${y + h * 0.62} L${x + w * 0.1} ${y + h * 0.5} L${x + w * 0.22} ${y + h * 0.56} L${x + w * 0.34} ${y + h * 0.45} L${x + w * 0.44} ${y + h * 0.62} Z`}
            fill="#2a1f3d"
          />
          <path d={`M${x + w * 0.72} ${y + h * 0.62} L${x + w * 0.86} ${y + h * 0.52} L${x + w} ${y + h * 0.58} L${x + w} ${y + h * 0.62} Z`} fill="#33264a" />
        </g>
        {broken > 0 && (
          <g opacity={broken}>
            <rect x={x} y={y} width={w} height={h} fill="#3a0f14" opacity={0.75} />
            <path d={`M${x + w * 0.2} ${y} L${x + w * 0.45} ${y + h * 0.45} L${x + w * 0.35} ${y + h * 0.55} L${x + w * 0.6} ${y + h}`} stroke={RED} strokeWidth={5} fill="none" />
          </g>
        )}
      </g>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) * 0.06} fill="none" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={2.5} />
    </g>
  );
}

/** A photo file icon: a sheet with a folded corner and a sunset inside. */
export function PhotoFile({
  x, y, w, opacity = 1, id, broken = 0,
}: { x: number; y: number; w: number; opacity?: number; id: string; broken?: number }) {
  if (opacity <= 0.003) return null;
  const h = w * 1.22;
  const f = w * 0.24;
  return (
    <g opacity={opacity}>
      <path d={`M${x + 6} ${y + 10} h${w - f} l${f} ${f} v${h - f} h${-w} Z`} fill="#000" opacity={0.35} />
      <path d={`M${x} ${y} h${w - f} l${f} ${f} v${h - f} h${-w} Z`} fill="#eef0f4" stroke="#ffffff" strokeWidth={2} />
      <path d={`M${x + w - f} ${y} v${f} h${f}`} fill="#c7ccd6" />
      <Sunset x={x + w * 0.1} y={y + h * 0.28} w={w * 0.8} h={w * 0.62} id={id} broken={broken} />
      <rect x={x + w * 0.1} y={y + h * 0.84} width={w * 0.5} height={h * 0.05} rx={h * 0.025} fill="#9aa2b1" />
    </g>
  );
}

/** A dotted or solid arrow from a to b with an arrowhead. `u` draws it. */
export function Arrow({
  x1, y1, x2, y2, u = 1, color, width = 5, dash, opacity = 1, head = 16, bend = 0,
}: { x1: number; y1: number; x2: number; y2: number; u?: number; color: string; width?: number; dash?: string; opacity?: number; head?: number; bend?: number }) {
  if (opacity <= 0.003 || u <= 0.003) return null;
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend;
  const my = (y1 + y2) / 2 + (x2 - x1) * bend;
  const q = (t: number) => ({
    x: (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2,
    y: (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2,
  });
  const N = 24;
  const pts: string[] = [];
  for (let i = 0; i <= N; i++) {
    const p = q((i / N) * u);
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  const end = q(u);
  const prev = q(Math.max(0, u - 0.04));
  const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
  const hx = (a: number) => end.x + head * Math.cos(ang + a);
  const hy = (a: number) => end.y + head * Math.sin(ang + a);
  return (
    <g opacity={opacity}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <path d={`M${hx(Math.PI - 0.45)} ${hy(Math.PI - 0.45)} L${end.x} ${end.y} L${hx(Math.PI + 0.45)} ${hy(Math.PI + 0.45)}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

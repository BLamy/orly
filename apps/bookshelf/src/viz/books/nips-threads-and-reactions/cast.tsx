// Threads and Reactions: the recurring cast. Note cards with a round author badge (Alice blue, Bob
// green, Carol orange, Derek violet), the tag pills that are the real subject of the book (the blue e
// pill with its id, relay hint and marker boxes; the amber p pill holding a person's badge; plain
// lettered pills for k, q, t and the rest), and the grey relay tower. Every chapter draws them from
// here so the same thing keeps one shape, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette (look.cast in the plan). The *_LIT variants are the same hue raised
// for lines and text on a near-black stage.
// ---------------------------------------------------------------------------
export const ALICE = '#1f6fb2';
export const ALICE_LIT = '#62a8ec';
export const BOB = '#2f9e6b';
export const BOB_LIT = '#5fd39c';
export const CAROL = '#d9822b';
export const CAROL_LIT = '#f5a75c';
export const DEREK = '#8a5bd0';
export const DEREK_LIT = '#b691f2';
export const E_TAG = '#1f6fb2';
export const E_LIT = '#6cb4f4';
export const ROOT = '#2459c9'; // the 'root' marker, deep blue
export const ROOT_LIT = '#7aa7ff';
export const REPLY = '#13a596'; // the 'reply' marker, teal
export const REPLY_LIT = '#3ee0cc';
export const P_TAG = '#e0a526';
export const P_LIT = '#ffd47a';
export const RELAY = '#7b8794';
export const RELAY_LIT = '#b9c4d1';
export const BAD = '#fb7185'; // trouble
export const GOOD = '#34d399'; // right
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

export type Who = 'A' | 'B' | 'C' | 'D';
export const PEOPLE: Record<Who, { name: string; color: string; lit: string; key: string }> = {
  A: { name: 'Alice', color: ALICE, lit: ALICE_LIT, key: '7f3a9c…' },
  B: { name: 'Bob', color: BOB, lit: BOB_LIT, key: '5d1f7b…' },
  C: { name: 'Carol', color: CAROL, lit: CAROL_LIT, key: 'c84e21…' },
  D: { name: 'Derek', color: DEREK, lit: DEREK_LIT, key: 'a1e04d…' },
};
export const ALICE_NOTE = '91c3a5…';
export const BOB_NOTE = '2e6a0c…';
export const RELAY_URL = 'wss://relay.example';

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** 0→1 as t goes from a to b */
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const smooth = (u: number): number => u * u * (3 - 2 * u);
/** item i of n, revealed from one progress channel */
export const stag = (p: number, i: number, n: number, spread = 1): number => clamp(p * (n + spread) - i, 0, 1);
/** a soft 0→1→0 bump over [a, b] */
export const bump = (t: number, a: number, b: number): number => {
  const u = seg(t, a, b);
  return Math.sin(u * Math.PI);
};
export interface Pt {
  x: number;
  y: number;
}
export const mix = (a: Pt, b: Pt, u: number): Pt => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });
/** point on a quadratic curve from a to b that bows by `bow` (perpendicular, in px) */
export function quadAt(a: Pt, b: Pt, bow: number, u: number): Pt {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const c = { x: mx - (dy / len) * bow, y: my + (dx / len) * bow };
  const v = 1 - u;
  return { x: v * v * a.x + 2 * v * u * c.x + u * u * b.x, y: v * v * a.y + 2 * v * u * c.y + u * u * b.y };
}
export function quadPath(a: Pt, b: Pt, bow: number): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * bow;
  const cy = my + (dx / len) * bow;
  return `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
}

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
  rotate = 0,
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
  rotate?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : UI}
      opacity={opacity}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      style={
        halo
          ? { paintOrder: 'stroke', stroke: 'rgba(6,9,16,0.85)', strokeWidth: Math.max(4, size * 0.16), strokeLinejoin: 'round' }
          : undefined
      }
    >
      {children}
    </text>
  );
}

/** A soft round glow made of layered translucent circles (cheaper than a filter). */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} pointerEvents="none">
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.05} />
      <circle cx={x} cy={y} r={r * 0.72} fill={color} opacity={0.07} />
      <circle cx={x} cy={y} r={r * 0.45} fill={color} opacity={0.09} />
    </g>
  );
}

/** A soft glowing rounded rectangle behind something that is being talked about. */
export function RectGlow({
  x,
  y,
  w,
  h,
  r = 16,
  color,
  opacity = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  color: string;
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} pointerEvents="none">
      {[22, 14, 7].map((d, i) => (
        <rect key={i} x={x - d} y={y - d} width={w + 2 * d} height={h + 2 * d} rx={r + d} fill={color} opacity={0.07 + i * 0.03} />
      ))}
    </g>
  );
}

/** A line drawn on from its start; p is 0..1. */
export function DrawPath({
  d,
  p = 1,
  color,
  width = 4,
  opacity = 1,
  dash,
}: {
  d: string;
  p?: number;
  color: string;
  width?: number;
  opacity?: number;
  dash?: string;
}) {
  if (opacity <= 0.01 || p <= 0.001) return null;
  if (dash) {
    return (
      <g opacity={opacity}>
        <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      </g>
    );
  }
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      opacity={opacity}
      pathLength={1}
      strokeDasharray={`${p} 1`}
    />
  );
}

// ---------------------------------------------------------------------------
// Gradients. Each chapter mounts <CastDefs p="nips-threads-and-reactions-<n>" /> once.
// ---------------------------------------------------------------------------
export function CastDefs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient id={`${p}-card`} x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0" stopColor="#253047" />
        <stop offset="0.55" stopColor="#192233" />
        <stop offset="1" stopColor="#121927" />
      </linearGradient>
      <linearGradient id={`${p}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.12" stopColor="#ffffff" stopOpacity="0.03" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${p}-paper`} x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0" stopColor="#2a3040" />
        <stop offset="1" stopColor="#171c28" />
      </linearGradient>
      <linearGradient id={`${p}-tower`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5d6875" />
        <stop offset="0.45" stopColor="#8d99a7" />
        <stop offset="1" stopColor="#4a535e" />
      </linearGradient>
      {(Object.keys(PEOPLE) as Who[]).map((w) => (
        <radialGradient key={w} id={`${p}-badge-${w}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={PEOPLE[w].lit} />
          <stop offset="0.6" stopColor={PEOPLE[w].color} />
          <stop offset="1" stopColor="#0b1220" />
        </radialGradient>
      ))}
      <linearGradient id={`${p}-e`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3f8fdc" />
        <stop offset="1" stopColor={E_TAG} />
      </linearGradient>
      <linearGradient id={`${p}-p`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffc54d" />
        <stop offset="1" stopColor={P_TAG} />
      </linearGradient>
      <linearGradient id={`${p}-root`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a74f0" />
        <stop offset="1" stopColor={ROOT} />
      </linearGradient>
      <linearGradient id={`${p}-reply`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#25c7b5" />
        <stop offset="1" stopColor={REPLY} />
      </linearGradient>
    </defs>
  );
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------
export function Badge({
  p,
  x,
  y,
  r,
  who,
  opacity = 1,
  dark = 0,
}: {
  p: string;
  x: number;
  y: number;
  r: number;
  who: Who;
  opacity?: number;
  /** 0..1: greys the badge out (someone not told) */
  dark?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={`url(#${p}-badge-${who})`} />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={Math.max(1.5, r * 0.07)} />
      <text
        x={x}
        y={y + r * 0.42}
        fontSize={r * 1.2}
        fontWeight={800}
        fill="#ffffff"
        textAnchor="middle"
        fontFamily={UI}
      >
        {who}
      </text>
      {dark > 0.01 && <circle cx={x} cy={y} r={r + 1} fill="#0b0f18" opacity={dark * 0.7} />}
    </g>
  );
}

// ---------------------------------------------------------------------------
// A note card. Rect in stage units; above w≈520 it shows the full layout (big
// words, kind chip, id), below w≈400 the compact one (badge, name, words), and
// between them both layers cross-fade so a card can grow or shrink smoothly.
// ---------------------------------------------------------------------------
export interface CardRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const rectMix = (a: CardRect, b: CardRect, u: number): CardRect => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
});

export function CardFrame({
  p,
  r,
  color,
  opacity = 1,
  glow = 0,
  dashed = false,
}: {
  p: string;
  r: CardRect;
  color: string;
  opacity?: number;
  glow?: number;
  dashed?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const rad = Math.min(26, r.h * 0.14);
  return (
    <g opacity={opacity}>
      <RectGlow x={r.x} y={r.y} w={r.w} h={r.h} r={rad} color={color} opacity={glow} />
      <rect x={r.x + 6} y={r.y + 12} width={r.w} height={r.h} rx={rad} fill="#000000" opacity={0.35} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rad} fill={`url(#${p}-card)`} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rad} fill={`url(#${p}-sheen)`} />
      <rect
        x={r.x}
        y={r.y}
        width={r.w}
        height={r.h}
        rx={rad}
        fill="none"
        stroke={color}
        strokeOpacity={dashed ? 0.8 : 0.55}
        strokeWidth={dashed ? 3 : 2}
        strokeDasharray={dashed ? '10 8' : undefined}
      />
      <path
        d={`M${r.x + rad},${r.y + 1.5} H${r.x + r.w - rad}`}
        stroke="#ffffff"
        strokeOpacity={0.22}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </g>
  );
}

export function NoteCard({
  p,
  r,
  who,
  words,
  kind = 'kind 1',
  id,
  opacity = 1,
  glow = 0,
  shake = 0,
  wordsGlow = 0,
  kindGlow = 0,
  idGlow = 0,
  dashed = false,
  wordsSize,
  children,
}: {
  p: string;
  r: CardRect;
  who: Who;
  words?: string;
  kind?: string | null;
  id?: string;
  opacity?: number;
  glow?: number;
  /** a small horizontal shiver, in px (a doorbell ring) */
  shake?: number;
  wordsGlow?: number;
  kindGlow?: number;
  idGlow?: number;
  dashed?: boolean;
  wordsSize?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const person = PEOPLE[who];
  const full = clamp((r.w - 400) / 120);
  const rr = { ...r, x: r.x + shake };
  // full layout
  const fb = 34;
  const fx = rr.x + 28 + fb;
  const fy = rr.y + 26 + fb;
  // compact layout
  const cb = Math.min(26, r.h * 0.2);
  const cx = rr.x + 18 + cb;
  const cy = rr.y + 16 + cb;
  const ws = wordsSize ?? (full > 0.5 ? 36 : 22);
  return (
    <g opacity={opacity}>
      <CardFrame p={p} r={rr} color={person.lit} glow={glow} dashed={dashed} />
      {full > 0.01 && (
        <g opacity={full}>
          <Badge p={p} x={fx} y={fy} r={fb} who={who} />
          <Txt x={fx + fb + 18} y={fy - 2} size={32} weight={700} anchor="start" color={person.lit}>
            {person.name}
          </Txt>
          {id && (
            <g>
              <RectGlow x={fx + fb + 14} y={fy + 10} w={id.length * 13.5 + 10} h={30} r={8} color={E_LIT} opacity={idGlow} />
              <Txt x={fx + fb + 18} y={fy + 32} size={22} mono weight={500} anchor="start" color={idGlow > 0.3 ? E_LIT : DIM}>
                {id}
              </Txt>
            </g>
          )}
          {kind && (
            <g>
              <RectGlow x={rr.x + rr.w - 140} y={rr.y + 30} w={112} h={40} r={20} color={INK} opacity={kindGlow} />
              <rect x={rr.x + rr.w - 140} y={rr.y + 30} width={112} height={40} rx={20} fill="#0e1420" stroke={DIM} strokeOpacity={0.6} />
              <Txt x={rr.x + rr.w - 84} y={rr.y + 58} size={22} weight={600} color={INK} halo={false}>
                {kind}
              </Txt>
            </g>
          )}
          {words && (
            <g>
              <RectGlow x={rr.x + 26} y={rr.y + 118} w={rr.w - 52} h={52} r={10} color={person.lit} opacity={wordsGlow} />
              <Txt x={rr.x + 30} y={rr.y + 156} size={ws} weight={500} anchor="start" color={INK} halo={false}>
                {words}
              </Txt>
            </g>
          )}
        </g>
      )}
      {full < 0.99 && (
        <g opacity={1 - full}>
          <Badge p={p} x={cx} y={cy} r={cb} who={who} />
          <Txt x={cx + cb + 12} y={cy + 9} size={28} weight={700} anchor="start" color={person.lit}>
            {person.name}
          </Txt>
          {words && r.h > 90 && (
            <Txt x={rr.x + 20} y={cy + cb + 36} size={ws} weight={500} anchor="start" color={INK} halo={false}>
              {words}
            </Txt>
          )}
        </g>
      )}
      {children}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Tag pills
// ---------------------------------------------------------------------------
export const PILL_H = 50;
export const PILL_GAP = 8;
export const E_HEAD = 54;
export const E_ID = 156;
export const E_RELAY = 262;
export const E_MARK = 112;

/** An e tag: ["e", id, relay, marker]. Each box has its own 0..1 reveal; a box
 *  at 0 is not drawn and takes no room, so the pill can grow box by box. */
export function EPill({
  p,
  x,
  y,
  h = PILL_H,
  id,
  relay,
  marker,
  show = [1, 1, 1, 1],
  opacity = 1,
  glow = 0,
  markGlow = 0,
  relayW = E_RELAY,
  idW = E_ID,
}: {
  p: string;
  x: number;
  y: number;
  h?: number;
  id?: string;
  relay?: string;
  /** 'blank' draws an empty dashed box waiting for a marker */
  marker?: 'root' | 'reply' | 'blank' | null;
  show?: number[];
  opacity?: number;
  glow?: number;
  markGlow?: number;
  relayW?: number;
  idW?: number;
}) {
  if (opacity <= 0.01) return null;
  const parts: ReactNode[] = [];
  let cx = x;
  const s = (i: number) => clamp(show[i] ?? 0);
  const rad = h / 2;
  const total = pillWidth({ id, relay, marker, show, relayW, idW });
  // head
  if (s(0) > 0.01) {
    const w = E_HEAD * s(0);
    parts.push(
      <g key="h" opacity={s(0)}>
        <rect x={cx} y={y} width={w} height={h} rx={rad} fill={`url(#${p}-e)`} />
        <text x={cx + w / 2} y={y + h * 0.68} fontSize={h * 0.6} fontWeight={800} fill="#ffffff" textAnchor="middle" fontFamily={MONO}>
          e
        </text>
      </g>,
    );
    cx += w + PILL_GAP * s(0);
  }
  if (id && s(1) > 0.01) {
    const w = idW * s(1);
    parts.push(
      <g key="i" opacity={s(1)}>
        <rect x={cx} y={y} width={w} height={h} rx={12} fill="#123459" stroke={E_LIT} strokeOpacity={0.5} />
        <text x={cx + w / 2} y={y + h * 0.65} fontSize={24} fontWeight={600} fill="#d4e9ff" textAnchor="middle" fontFamily={MONO}>
          {id}
        </text>
      </g>,
    );
    cx += w + PILL_GAP * s(1);
  }
  if (relay && s(2) > 0.01) {
    const w = relayW * s(2);
    parts.push(
      <g key="r" opacity={s(2)}>
        <rect x={cx} y={y} width={w} height={h} rx={12} fill="#18212f" stroke={RELAY_LIT} strokeOpacity={0.45} />
        <text x={cx + w / 2} y={y + h * 0.64} fontSize={20} fontWeight={500} fill={RELAY_LIT} textAnchor="middle" fontFamily={MONO}>
          {relay}
        </text>
      </g>,
    );
    cx += w + PILL_GAP * s(2);
  }
  if (marker && s(3) > 0.01) {
    const w = E_MARK * s(3);
    const filled = marker === 'root' || marker === 'reply';
    parts.push(
      <g key="m" opacity={s(3)}>
        {filled && <RectGlow x={cx} y={y} w={w} h={h} r={rad} color={marker === 'root' ? ROOT_LIT : REPLY_LIT} opacity={markGlow} />}
        <rect
          x={cx}
          y={y}
          width={w}
          height={h}
          rx={rad}
          fill={filled ? `url(#${p}-${marker})` : '#0c111b'}
          stroke={filled ? '#ffffff' : E_LIT}
          strokeOpacity={filled ? 0.3 : 0.7}
          strokeWidth={2}
          strokeDasharray={filled ? undefined : '7 6'}
        />
        {filled && (
          <text x={cx + w / 2} y={y + h * 0.66} fontSize={26} fontWeight={800} fill="#ffffff" textAnchor="middle" fontFamily={UI}>
            {marker}
          </text>
        )}
      </g>,
    );
  }
  return (
    <g opacity={opacity}>
      <RectGlow x={x} y={y} w={total} h={h} r={rad} color={E_LIT} opacity={glow} />
      {parts}
    </g>
  );
}

export function pillWidth({
  id,
  relay,
  marker,
  show = [1, 1, 1, 1],
  relayW = E_RELAY,
  idW = E_ID,
}: {
  id?: string;
  relay?: string;
  marker?: string | null;
  show?: number[];
  relayW?: number;
  idW?: number;
}): number {
  const s = (i: number) => clamp(show[i] ?? 0);
  const boxes = [E_HEAD * s(0), id ? idW * s(1) : 0, relay ? relayW * s(2) : 0, marker ? E_MARK * s(3) : 0];
  const gaps = [s(0), id ? s(1) : 0, relay ? s(2) : 0, marker ? s(3) : 0];
  let w = 0;
  let last = 0;
  boxes.forEach((b, i) => {
    if (b > 0) {
      w += b + PILL_GAP * gaps[i];
      last = PILL_GAP * gaps[i];
    }
  });
  return w - last;
}

/** A p tag: ["p", key], drawn holding the person's badge. */
export const P_W = 270;
export function PPill({
  p,
  x,
  y,
  h = PILL_H,
  who,
  opacity = 1,
  glow = 0,
  showKey = true,
  w = P_W,
}: {
  p: string;
  x: number;
  y: number;
  h?: number;
  who: Who;
  opacity?: number;
  glow?: number;
  showKey?: boolean;
  w?: number;
}) {
  if (opacity <= 0.01) return null;
  const rad = h / 2;
  const bw = showKey ? w : E_HEAD + PILL_GAP + h + 8;
  return (
    <g opacity={opacity}>
      <RectGlow x={x} y={y} w={bw} h={h} r={rad} color={P_LIT} opacity={glow} />
      <rect x={x} y={y} width={bw} height={h} rx={rad} fill="#2e230b" stroke={P_TAG} strokeOpacity={0.7} strokeWidth={2} />
      <rect x={x} y={y} width={E_HEAD} height={h} rx={rad} fill={`url(#${p}-p)`} />
      <text x={x + E_HEAD / 2} y={y + h * 0.66} fontSize={h * 0.6} fontWeight={800} fill="#2a1d00" textAnchor="middle" fontFamily={MONO}>
        p
      </text>
      <Badge p={p} x={x + E_HEAD + PILL_GAP + h / 2 - 2} y={y + h / 2} r={h / 2 - 6} who={who} />
      {showKey && (
        <text x={x + E_HEAD + h + 22} y={y + h * 0.65} fontSize={24} fontWeight={600} fill={P_LIT} fontFamily={MONO}>
          {PEOPLE[who].key}
        </text>
      )}
    </g>
  );
}

/** Compact pills for small cards: an e head with its marker, a p head with a badge. */
export const MINI_H = 40;
export function MiniE({
  p,
  x,
  y,
  marker,
  opacity = 1,
  glow = 0,
}: {
  p: string;
  x: number;
  y: number;
  marker?: 'root' | 'reply' | null;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.01) return null;
  const h = MINI_H;
  const w = miniEWidth(marker);
  return (
    <g opacity={opacity}>
      <RectGlow x={x} y={y} w={w} h={h} r={h / 2} color={marker === 'reply' ? REPLY_LIT : ROOT_LIT} opacity={glow} />
      <rect x={x} y={y} width={38} height={h} rx={h / 2} fill={`url(#${p}-e)`} />
      <text x={x + 19} y={y + 28} fontSize={24} fontWeight={800} fill="#fff" textAnchor="middle" fontFamily={MONO}>
        e
      </text>
      {marker && (
        <g>
          <rect x={x + 43} y={y} width={w - 43} height={h} rx={h / 2} fill={`url(#${p}-${marker})`} stroke="#fff" strokeOpacity={0.3} />
          <text x={x + 43 + (w - 43) / 2} y={y + 28} fontSize={21} fontWeight={800} fill="#fff" textAnchor="middle" fontFamily={UI}>
            {marker}
          </text>
        </g>
      )}
    </g>
  );
}
export const miniEWidth = (marker?: string | null): number => (marker === 'reply' ? 118 : marker === 'root' ? 110 : 38);

export function MiniP({ p, x, y, who, opacity = 1, glow = 0 }: { p: string; x: number; y: number; who: Who; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const h = MINI_H;
  return (
    <g opacity={opacity}>
      <RectGlow x={x} y={y} w={MINI_P_W} h={h} r={h / 2} color={P_LIT} opacity={glow} />
      <rect x={x} y={y} width={MINI_P_W} height={h} rx={h / 2} fill="#2e230b" stroke={P_TAG} strokeOpacity={0.7} strokeWidth={2} />
      <rect x={x} y={y} width={38} height={h} rx={h / 2} fill={`url(#${p}-p)`} />
      <text x={x + 19} y={y + 28} fontSize={24} fontWeight={800} fill="#2a1d00" textAnchor="middle" fontFamily={MONO}>
        p
      </text>
      <Badge p={p} x={x + 38 + 20} y={y + h / 2} r={17} who={who} />
    </g>
  );
}
export const MINI_P_W = 84;

/** Any other single-letter tag: a coloured head letter and a value box. */
export function TagPill({
  x,
  y,
  h = PILL_H,
  letter,
  value,
  color,
  w,
  opacity = 1,
  glow = 0,
  valueSize = 24,
  headW = E_HEAD,
  dark = '#151c28',
  textColor,
}: {
  x: number;
  y: number;
  h?: number;
  letter: string;
  value?: string;
  color: string;
  w: number;
  opacity?: number;
  glow?: number;
  valueSize?: number;
  headW?: number;
  dark?: string;
  textColor?: string;
}) {
  if (opacity <= 0.01) return null;
  const rad = h / 2;
  return (
    <g opacity={opacity}>
      <RectGlow x={x} y={y} w={w} h={h} r={rad} color={color} opacity={glow} />
      <rect x={x} y={y} width={w} height={h} rx={rad} fill={dark} stroke={color} strokeOpacity={0.75} strokeWidth={2} />
      <rect x={x} y={y} width={headW} height={h} rx={rad} fill={color} />
      <text fontFamily={MONO} fontWeight={800} fontSize={Math.max(20, valueSize)}>
        <tspan x={x + headW / 2} y={y + h * 0.67} fontSize={letter.length > 2 ? h * 0.4 : h * 0.6} fill="#0b0f18" textAnchor="middle">
          {letter}
        </tspan>
        {value && (
          <tspan
            x={x + headW + (w - headW) / 2}
            y={y + h * 0.5 + valueSize * 0.36}
            fontSize={valueSize}
            fontWeight={600}
            fill={textColor ?? '#e8eef7'}
            textAnchor="middle"
          >
            {value}
          </tspan>
        )}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// A relay: a small grey server tower. (x, y) is the middle of its base.
// ---------------------------------------------------------------------------
export function RelayTower({
  p,
  x,
  y,
  s = 1,
  lit = 0,
  name,
  nameSize = 24,
  opacity = 1,
  tint,
}: {
  p: string;
  x: number;
  y: number;
  s?: number;
  lit?: number;
  name?: string;
  nameSize?: number;
  opacity?: number;
  tint?: string;
}) {
  if (opacity <= 0.01) return null;
  const w = 56 * s;
  const h = 96 * s;
  const led = tint ?? GOOD;
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y - h / 2} r={h * 0.9} color={tint ?? RELAY_LIT} opacity={lit} />
      <rect x={x - w / 2 + 4} y={y - h + 6} width={w} height={h} rx={8 * s} fill="#000" opacity={0.3} />
      <rect x={x - w / 2} y={y - h} width={w} height={h} rx={8 * s} fill={`url(#${p}-tower)`} stroke={tint ?? RELAY_LIT} strokeOpacity={0.6} strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect
            x={x - w / 2 + 8 * s}
            y={y - h + (12 + i * 28) * s}
            width={w - 16 * s}
            height={18 * s}
            rx={4 * s}
            fill="#232a33"
          />
          <circle cx={x + w / 2 - 15 * s} cy={y - h + (21 + i * 28) * s} r={3.5 * s} fill={lit > 0.2 ? led : '#4b5563'} />
          <rect x={x - w / 2 + 13 * s} y={y - h + (19 + i * 28) * s} width={16 * s} height={4 * s} rx={2} fill="#5b6672" />
        </g>
      ))}
      {name && (
        <Txt x={x} y={y + nameSize + 8} size={nameSize} weight={600} color={tint ?? RELAY_LIT}>
          {name}
        </Txt>
      )}
    </g>
  );
}

/** "an example": the small label beside made-up values. */
export function ExampleTag({ x, y, opacity = 1, anchor = 'start', text = 'an example' }: { x: number; y: number; opacity?: number; anchor?: 'start' | 'middle' | 'end'; text?: string }) {
  return (
    <Txt x={x} y={y} size={22} weight={500} color={DIM} anchor={anchor} opacity={opacity}>
      {text}
    </Txt>
  );
}

/** A soft ring that expands from a point (a ping, a notification). */
export function Ping({ x, y, u, color, r = 60 }: { x: number; y: number; u: number; color: string; r?: number }) {
  if (u <= 0.001 || u >= 0.999) return null;
  return (
    <g pointerEvents="none">
      {[0, 0.3, 0.6].map((d, i) => {
        const v = clamp((u - d) / 0.4);
        if (v <= 0 || v >= 1) return null;
        return <circle key={i} cx={x} cy={y} r={r * (0.3 + v)} fill="none" stroke={color} strokeWidth={4} opacity={1 - v} />;
      })}
    </g>
  );
}

/** A bell, drawn small; `ring` swings it. */
export function Bell({ x, y, s = 1, ring = 0, color = P_LIT, opacity = 1 }: { x: number; y: number; s?: number; ring?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const a = Math.sin(ring * Math.PI * 6) * 18 * (1 - ring);
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) rotate(${a}) scale(${s})`}>
      <path d="M-16,8 C-16,-14 -10,-22 0,-22 C10,-22 16,-14 16,8 L20,12 L-20,12 Z" fill={color} stroke="#2a1d00" strokeWidth={1.5} />
      <circle cx={0} cy={16} r={4.5} fill={color} />
      <circle cx={0} cy={-24} r={3} fill={color} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Reactions and reposts (chapters 3 and 5)
// ---------------------------------------------------------------------------
export const LIKE = '#34d399'; // '+'
export const FIRE = '#fb923c'; // '🔥'
export const DISLIKE = '#fb7185'; // '−'
export const QUOTE = '#a78bfa'; // the q tag

/** A heart, centred on (x, y); s = half width. */
export function Heart({ x, y, s = 20, color = DISLIKE, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const k = s / 20;
  return (
    <path
      opacity={opacity}
      transform={`translate(${x} ${y}) scale(${k})`}
      d="M0,16 C-6,10 -20,2 -20,-7 C-20,-15 -12,-20 -6,-18 C-3,-17 -1,-14 0,-12 C1,-14 3,-17 6,-18 C12,-20 20,-15 20,-7 C20,2 6,10 0,16 Z"
      fill={color}
      stroke="#ffffff"
      strokeOpacity={0.35}
      strokeWidth={1.5 / k}
    />
  );
}

/** A flame, centred on (x, y); s = half height. */
export function Flame({ x, y, s = 20, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const k = s / 20;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M0,20 C-12,20 -16,10 -14,2 C-12,-6 -6,-8 -6,-16 C0,-12 2,-6 2,-2 C4,-6 6,-10 5,-20 C14,-12 16,-2 14,6 C12,15 8,20 0,20 Z" fill={FIRE} />
      <path d="M0,20 C-6,20 -8,14 -6,9 C-4,4 -1,3 0,-2 C3,3 6,7 6,12 C6,17 4,20 0,20 Z" fill="#fde047" />
    </g>
  );
}

/** Two arrows chasing each other: a boost. */
export function BoostIcon({ x, y, s = 20, color = GOOD, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const k = s / 20;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${k})`} fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-14,4 V-6 Q-14,-10 -10,-10 H10" />
      <path d="M5,-16 L11,-10 L5,-4" />
      <path d="M14,-4 V6 Q14,10 10,10 H-10" />
      <path d="M-5,16 L-11,10 L-5,4" />
    </g>
  );
}

/** An envelope seen from the front; (x, y) top-left. */
export function Envelope({
  p,
  x,
  y,
  w,
  h,
  color = RELAY_LIT,
  opacity = 1,
  flap = 1,
  children,
}: {
  p: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  opacity?: number;
  /** 0 open (flap up), 1 closed */
  flap?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const fy = y + h * 0.42 * flap - h * 0.36 * (1 - flap);
  return (
    <g opacity={opacity}>
      <rect x={x + 8} y={y + 14} width={w} height={h} rx={18} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={18} fill={`url(#${p}-paper)`} stroke={color} strokeOpacity={0.7} strokeWidth={2.5} />
      {children}
      <path d={`M${x + 6},${y + 8} L${x + w / 2},${fy} L${x + w - 6},${y + 8}`} fill="none" stroke={color} strokeOpacity={0.55} strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  );
}

/** A page with a title bar and lines of text: a long-form article. (x, y) top-left. */
export function ArticlePage({ x, y, w, h, opacity = 1, accent = '#e2e8f0' }: { x: number; y: number; w: number; h: number; opacity?: number; accent?: string }) {
  if (opacity <= 0.01) return null;
  const lines = Math.max(2, Math.floor((h - 70) / 22));
  return (
    <g opacity={opacity}>
      <rect x={x + 5} y={y + 9} width={w} height={h} rx={10} fill="#000" opacity={0.3} />
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#e9edf3" />
      <rect x={x + 16} y={y + 18} width={w * 0.62} height={14} rx={4} fill="#334155" />
      {Array.from({ length: lines }, (_, i) => (
        <rect key={i} x={x + 16} y={y + 50 + i * 22} width={(w - 32) * (i % 3 === 2 ? 0.7 : 1)} height={8} rx={3} fill="#94a3b8" />
      ))}
      <rect x={x} y={y} width={6} height={h} rx={3} fill={accent} opacity={0.8} />
    </g>
  );
}

/** A file with a folded corner. (x, y) top-left. */
export function FileIcon({ x, y, w, h, opacity = 1, color = '#cbd5e1' }: { x: number; y: number; w: number; h: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const c = w * 0.3;
  return (
    <g opacity={opacity}>
      <path d={`M${x},${y} H${x + w - c} L${x + w},${y + c} V${y + h} H${x} Z`} fill="#1e293b" stroke={color} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${x + w - c},${y} V${y + c} H${x + w}`} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" />
      <rect x={x + w * 0.2} y={y + h * 0.5} width={w * 0.6} height={6} rx={3} fill={color} opacity={0.6} />
      <rect x={x + w * 0.2} y={y + h * 0.66} width={w * 0.45} height={6} rx={3} fill={color} opacity={0.6} />
    </g>
  );
}

/** A plain person: grey head and shoulders in a circle. */
export function Person({ x, y, r = 26, color = '#94a3b8', opacity = 1 }: { x: number; y: number; r?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="#1b2433" stroke={color} strokeWidth={2.5} />
      <circle cx={x} cy={y - r * 0.22} r={r * 0.3} fill={color} />
      <path d={`M${x - r * 0.55},${y + r * 0.62} Q${x},${y - r * 0.05} ${x + r * 0.55},${y + r * 0.62}`} fill={color} />
    </g>
  );
}

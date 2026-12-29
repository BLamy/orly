// Replay QA: the recurring cast.
// The tape is always a thick, rounded violet strip packed with ticks, time running left to right: a Replay
// recording. A moment is a dot: grey when nobody has looked, green when checked and fine, red when it is the
// bad one. The 500 is a red chip on the tape at the payment step; the 200 a green chip in the same spot on a
// newer tape. The finding card is a tall pale-rimmed card with a severity chip. Acme store is a small browser
// window with a plain checkout page, sky blue. Violet means the recording, red the failure, green the proof.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ───────────────────────────────────────────────────────────────
export const INK = '#f1f5f9';
export const SOFT = '#cbd5e1';
export const DIM = '#94a3b8';
export const TAPE = '#a78bfa';
export const TAPE_HI = '#ddd6fe';
export const TAPE_LO = '#4c3a8c';
export const GREY = '#64748b';
export const RED = '#f87171';
export const GREEN = '#4ade80';
export const CARD = '#e2e8f0';
export const ACME = '#38bdf8';
export const AMBER = '#fbbf24';
export const HALO = '#05070d';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ───────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 across u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
/** rough width of a line of text */
export const textW = (s: string, size: number, mono_ = false) => s.length * size * (mono_ ? 0.61 : 0.56);

// ── text ──────────────────────────────────────────────────────────────────
/** Stage text with a dark halo, so it stays readable over dots and ticks. */
export function Txt({
  x,
  y,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 600,
  opacity = 1,
  family = ui,
  halo = true,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  family?: string;
  halo?: boolean;
  children: ReactNode;
}) {
  if (opacity <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={family}
      opacity={Math.min(1, opacity)}
      stroke={halo ? HALO : 'none'}
      strokeWidth={halo ? Math.max(4, size * 0.16) : 0}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── backdrop ──────────────────────────────────────────────────────────────
export function Backdrop({ id, cx = 640, cy = 330, tint = TAPE }: { id: string; cx?: number; cy?: number; tint?: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-lift`} cx={cx} cy={cy} r={680} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={tint} stopOpacity={0.13} />
          <stop offset="100%" stopColor={tint} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={1280} height={720} fill={colors.BG} />
      <rect width={1280} height={720} fill={`url(#${id}-lift)`} />
    </>
  );
}

// ── arrows and threads ────────────────────────────────────────────────────
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  color,
  width = 5,
  head = 16,
  grow = 1,
  opacity = 1,
  both = false,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width?: number;
  head?: number;
  grow?: number;
  opacity?: number;
  both?: boolean;
}) {
  if (opacity <= 0.002 || grow <= 0.002) return null;
  const ex = lerp(x1, x2, grow);
  const ey = lerp(y1, y2, grow);
  const dx = ex - x1;
  const dy = ey - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return null;
  const ux = dx / len;
  const uy = dy / len;
  const h = Math.min(head, len * 0.4);
  const w = h * 0.6;
  const tip = (px: number, py: number, sx: number, sy: number) => {
    const bx = px - sx * h;
    const by = py - sy * h;
    return `M${px},${py} L${bx - sy * w},${by + sx * w} L${bx + sy * w},${by - sx * w} Z`;
  };
  const sx = both ? x1 + ux * h : x1;
  const sy = both ? y1 + uy * h : y1;
  return (
    <g opacity={opacity}>
      <line x1={sx} y1={sy} x2={ex - ux * h} y2={ey - uy * h} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path d={tip(ex, ey, ux, uy)} fill={color} />
      {both && <path d={tip(x1, y1, -ux, -uy)} fill={color} />}
    </g>
  );
}

/** A soft curved violet thread from a to b, drawn to `grow` of its length. */
export function Thread({
  a,
  b,
  grow = 1,
  color = TAPE,
  width = 3,
  opacity = 1,
  bend = 0.25,
}: {
  a: readonly [number, number];
  b: readonly [number, number];
  grow?: number;
  color?: string;
  width?: number;
  opacity?: number;
  bend?: number;
}) {
  if (opacity <= 0.002 || grow <= 0.002) return null;
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const nx = -(b[1] - a[1]) * bend;
  const ny = (b[0] - a[0]) * bend;
  const cx = mx + nx;
  const cy = my + ny;
  const d = `M${a[0]},${a[1]} Q${cx},${cy} ${b[0]},${b[1]}`;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.15 + 4;
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={width * 3} strokeLinecap="round" strokeDasharray={`${len * grow} ${len * 2}`} />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={`${len * grow} ${len * 2}`} />
    </g>
  );
}

// ── the tape ──────────────────────────────────────────────────────────────
export interface Tick {
  /** where along the tape, 0..1 */
  u: number;
  row: number;
  /** height, 0..1 of the row */
  h: number;
}

/** Deterministic packed ticks for a tape: busy bursts and quiet gaps, all from one seed. */
export function tapeTicks(seed: number, rows = 3, perRow = 120): Tick[] {
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: Tick[] = [];
  for (let r = 0; r < rows; r++) {
    let u = 0.004 + rnd() * 0.01;
    for (let k = 0; k < perRow && u < 0.995; k++) {
      out.push({ u, row: r, h: 0.45 + rnd() * 0.55 });
      u += (0.5 + rnd() * 1.1) / perRow;
    }
  }
  return out.sort((p, q) => p.u - q.u);
}

/**
 * The tape. `fill` is how much of it has been recorded (0..1); the rest is a dark blank strip.
 * `grey` turns it into yesterday's tape. Ticks are one path, so a tape costs a handful of elements.
 */
export function Tape({
  id,
  x,
  y,
  w,
  h,
  ticks,
  fill = 1,
  opacity = 1,
  glow = 0,
  grey = 0,
  rows = 3,
  blank = 1,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  ticks: readonly Tick[];
  fill?: number;
  opacity?: number;
  glow?: number;
  grey?: number;
  rows?: number;
  /** strength of the empty (not yet recorded) part */
  blank?: number;
}) {
  if (opacity <= 0.002) return null;
  const r = h / 2;
  const fw = Math.max(0, Math.min(w, w * fill));
  const body = mix(TAPE, '#475569', grey);
  const hi = mix(TAPE_HI, '#94a3b8', grey);
  const lo = mix(TAPE_LO, '#1e293b', grey);
  const pad = h * 0.14;
  const rowH = (h - pad * 2) / rows;
  let d = '';
  for (const t of ticks) {
    if (t.u > fill) break;
    const tx = x + r * 0.6 + t.u * (w - r * 1.2);
    const cy = y + pad + rowH * (t.row + 0.5);
    const hh = rowH * 0.78 * t.h;
    d += `M${tx.toFixed(1)},${(cy - hh / 2).toFixed(1)}v${hh.toFixed(1)}`;
  }
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={hi} stopOpacity={0.95} />
          <stop offset="18%" stopColor={body} />
          <stop offset="100%" stopColor={lo} />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x={x} y={y} width={w} height={h} rx={r} />
        </clipPath>
      </defs>
      {glow > 0.002 && (
        <rect x={x - 18} y={y - 18} width={w + 36} height={h + 36} rx={r + 18} fill={body} opacity={0.16 * glow} />
      )}
      {glow > 0.002 && (
        <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={r + 8} fill={body} opacity={0.2 * glow} />
      )}
      <rect x={x} y={y} width={w} height={h} rx={r} fill="#120f24" opacity={0.92 * blank} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={body} strokeOpacity={0.55 * blank} strokeWidth={2} strokeDasharray="10 8" />
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={x} y={y} width={fw} height={h} fill={`url(#${id}-body)`} />
        <path d={d} stroke="#1b1236" strokeOpacity={0.55} strokeWidth={4.5} strokeLinecap="round" fill="none" />
        <path d={d} stroke={hi} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <rect x={x} y={y + h - 5} width={fw} height={5} fill={lo} opacity={0.6} />
      </g>
    </g>
  );
}

/** x on the tape for a fraction u, matching the tick placement */
export const tapeX = (x: number, w: number, h: number, u: number) => x + (h / 2) * 0.6 + u * (w - h * 0.6);

/** A playhead: a bright vertical line with a cap. */
export function Playhead({ x, y1, y2, color = INK, opacity = 1 }: { x: number; y1: number; y2: number; color?: string; opacity?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeOpacity={0.25} strokeWidth={10} strokeLinecap="round" />
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <path d={`M${x - 10},${y1 - 12} L${x + 10},${y1 - 12} L${x},${y1 + 2} Z`} fill={color} />
    </g>
  );
}

// ── moments and chips ─────────────────────────────────────────────────────
/** A status chip: the 500 (red) or the 200 (green). Centered on (x, y). */
export function StatusChip({
  x,
  y,
  code,
  size = 40,
  opacity = 1,
  scale = 1,
  glow = 0,
}: {
  x: number;
  y: number;
  code: '500' | '200';
  size?: number;
  opacity?: number;
  scale?: number;
  glow?: number;
}) {
  if (opacity <= 0.002 || scale <= 0.002) return null;
  const c = code === '500' ? RED : GREEN;
  const w = size * 2.3;
  const h = size * 1.3;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${scale})`}>
      {glow > 0.002 && <rect x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} rx={h / 2 + 14} fill={c} opacity={0.22 * glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h * 0.32} fill={c} stroke={HALO} strokeWidth={3} />
      <rect x={-w / 2 + 4} y={-h / 2 + 3} width={w - 8} height={h * 0.32} rx={h * 0.16} fill="#ffffff" opacity={0.22} />
      <text x={0} y={size * 0.36} fontSize={size} fontWeight={800} fontFamily={ui} fill="#1a0b0b" textAnchor="middle">
        {code}
      </text>
    </g>
  );
}

/** A small rounded word chip. Centered on (x, y). */
export function Chip({
  x,
  y,
  label,
  color = TAPE,
  size = 26,
  opacity = 1,
  filled = false,
  scale = 1,
}: {
  x: number;
  y: number;
  label: string;
  color?: string;
  size?: number;
  opacity?: number;
  filled?: boolean;
  scale?: number;
}) {
  if (opacity <= 0.002 || scale <= 0.002) return null;
  const w = textW(label, size) + size * 1.2;
  const h = size * 1.6;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={filled ? color : '#0b0f1c'} stroke={color} strokeWidth={2.5} />
      <text x={0} y={size * 0.35} fontSize={size} fontWeight={700} fontFamily={ui} fill={filled ? '#0b0f1c' : color} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

/** A rubber stamp: outlined, tilted text. Centered on (x, y). */
export function Stamp({
  x,
  y,
  label,
  color,
  size = 26,
  opacity = 1,
  land = 1,
  angle = -8,
}: {
  x: number;
  y: number;
  label: string;
  color: string;
  size?: number;
  opacity?: number;
  /** 0 → 1 as it lands (it drops from bigger) */
  land?: number;
  angle?: number;
}) {
  if (opacity <= 0.002 || land <= 0.002) return null;
  const k = lerp(1.7, 1, smooth(land));
  const w = textW(label.toUpperCase(), size) * 1.08 + size * 1.1;
  const h = size * 1.7;
  return (
    <g opacity={opacity * Math.min(1, land * 2)} transform={`translate(${x},${y}) rotate(${angle}) scale(${k})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill={HALO} fillOpacity={0.7} stroke={color} strokeWidth={3.5} />
      <text x={0} y={size * 0.36} fontSize={size} fontWeight={800} fontFamily={ui} fill={color} textAnchor="middle" letterSpacing={1.5}>
        {label.toUpperCase()}
      </text>
    </g>
  );
}

// ── the Acme store browser ────────────────────────────────────────────────
export type AcmePage = 'blank' | 'products' | 'cart' | 'checkout' | 'failed' | 'fine';

/**
 * The browser window with the Acme store in it. (x, y) is the top-left; the page is drawn in local
 * coordinates under a 44px bar. `typed` is how many characters of the card number show.
 */
export function Browser({
  id,
  x,
  y,
  w,
  h,
  url = 'acme-store.example.com',
  page = 'products',
  typed = 0,
  opacity = 1,
  scale = 1,
  rec = 0,
  tint = 0,
  focus = -1,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  url?: string;
  page?: AcmePage;
  typed?: number;
  opacity?: number;
  scale?: number;
  /** red record lamp on the frame */
  rec?: number;
  /** violet wash, for a page being replayed */
  tint?: number;
  /** which product tile the pointer is over */
  focus?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.002 || scale <= 0.002) return null;
  const bar = 44;
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <g opacity={opacity} transform={`translate(${cx},${cy}) scale(${scale}) translate(${-cx},${-cy})`}>
      <defs>
        <clipPath id={`${id}-page`}>
          <rect x={x} y={y + bar} width={w} height={h - bar} rx={4} />
        </clipPath>
        <linearGradient id={`${id}-frame`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#111827" />
        </linearGradient>
      </defs>
      <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={20} fill={ACME} opacity={0.08} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#0b1220" stroke={ACME} strokeOpacity={0.7} strokeWidth={2} />
      <path d={`M${x},${y + bar} V${y + 14} Q${x},${y} ${x + 14},${y} H${x + w - 14} Q${x + w},${y} ${x + w},${y + 14} V${y + bar} Z`} fill={`url(#${id}-frame)`} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 22 + i * 20} cy={y + bar / 2} r={6} fill={['#f87171', '#fbbf24', '#4ade80'][i]} opacity={0.75} />
      ))}
      <rect x={x + 90} y={y + 9} width={w - 110} height={bar - 18} rx={(bar - 18) / 2} fill="#0b1220" stroke="#334155" strokeWidth={1.5} />
      <text x={x + 108} y={y + bar / 2 + 7} fontSize={20} fontFamily={mono} fill={SOFT}>
        {url}
      </text>
      {rec > 0.002 && (
        <g opacity={rec}>
          <circle cx={x + w - 34} cy={y + bar / 2} r={13} fill={RED} opacity={0.3} />
          <circle cx={x + w - 34} cy={y + bar / 2} r={8} fill={RED} />
        </g>
      )}
      <g clipPath={`url(#${id}-page)`}>
        <AcmeContent x={x} y={y + bar} w={w} h={h - bar} page={page} typed={typed} focus={focus} />
        {tint > 0.002 && <rect x={x} y={y + bar} width={w} height={h - bar} fill={TAPE} opacity={0.16 * tint} />}
        {children}
      </g>
    </g>
  );
}

export const CARD_NUMBER = '4242 4242 4242 4242';

function AcmeContent({ x, y, w, h, page, typed, focus }: { x: number; y: number; w: number; h: number; page: AcmePage; typed: number; focus: number }) {
  if (page === 'blank') return null;
  const head = (
    <g>
      <rect x={x} y={y} width={w} height={40} fill="#0f1b2e" />
      <text x={x + 18} y={y + 28} fontSize={22} fontWeight={800} fontFamily={ui} fill={ACME}>
        Acme store
      </text>
      <circle cx={x + w - 30} cy={y + 20} r={10} fill="none" stroke={ACME} strokeWidth={2} />
    </g>
  );
  const bx = x + 24;
  const by = y + 58;
  const iw = w - 48;
  if (page === 'products') {
    const n = 3;
    const tw = (iw - 24 * (n - 1)) / n;
    const th = Math.min(h - 80, 170);
    return (
      <g>
        {head}
        {Array.from({ length: n }, (_, i) => {
          const tx = bx + i * (tw + 24);
          return (
            <g key={i}>
              <rect x={tx} y={by} width={tw} height={th} rx={10} fill="#16233a" stroke={ACME} strokeWidth={focus === i ? 3 : 0} />
              <circle cx={tx + tw / 2} cy={by + th * 0.36} r={th * 0.2} fill={[ACME, '#a78bfa', '#fbbf24'][i]} opacity={0.55} />
              <rect x={tx + 14} y={by + th - 40} width={tw - 28} height={26} rx={13} fill={ACME} opacity={0.85} />
            </g>
          );
        })}
      </g>
    );
  }
  if (page === 'cart') {
    return (
      <g>
        {head}
        <rect x={bx} y={by} width={iw} height={64} rx={10} fill="#16233a" />
        <circle cx={bx + 36} cy={by + 32} r={20} fill={ACME} opacity={0.55} />
        <rect x={bx + 72} y={by + 24} width={iw * 0.4} height={16} rx={8} fill="#334155" />
        <rect x={bx + iw - 190} y={by + 92} width={190} height={44} rx={22} fill={ACME} />
        <text x={bx + iw - 95} y={by + 121} fontSize={22} fontWeight={700} fontFamily={ui} fill="#06111f" textAnchor="middle">
          Check out
        </text>
      </g>
    );
  }
  // checkout, failed, fine: the card form
  const shown = CARD_NUMBER.slice(0, Math.max(0, Math.min(CARD_NUMBER.length, Math.floor(typed))));
  return (
    <g>
      {head}
      <text x={bx} y={by + 6} fontSize={20} fontWeight={600} fontFamily={ui} fill={DIM}>
        Card number
      </text>
      <rect x={bx} y={by + 18} width={iw} height={48} rx={8} fill="#0b1220" stroke="#475569" strokeWidth={2} />
      <text x={bx + 16} y={by + 50} fontSize={24} fontFamily={mono} fill={INK}>
        {shown}
      </text>
      <rect x={bx} y={by + 84} width={160} height={46} rx={23} fill={page === 'failed' ? '#475569' : ACME} />
      <text x={bx + 80} y={by + 114} fontSize={22} fontWeight={700} fontFamily={ui} fill="#06111f" textAnchor="middle">
        Pay
      </text>
      {page === 'failed' && (
        <g>
          <rect x={bx + 184} y={by + 84} width={iw - 184} height={46} rx={10} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="8 6" />
          <path d={`M${bx + 200},${by + 96} l22,22 M${bx + 222},${by + 96} l-22,22`} stroke={RED} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      {page === 'fine' && (
        <path d={`M${bx + 196},${by + 108} l12,12 l24,-26`} stroke={GREEN} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </g>
  );
}

// ── the finding card ──────────────────────────────────────────────────────
/** The card body: a tall, rounded, pale-rimmed dark card. (x, y) top-left. */
export function CardBody({ id, x, y, w, h, opacity = 1, glow = 0, rim = CARD }: { id: string; x: number; y: number; w: number; h: number; opacity?: number; glow?: number; rim?: string }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c2333" />
          <stop offset="100%" stopColor="#0d1220" />
        </linearGradient>
      </defs>
      {glow > 0.002 && <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={30} fill={rim} opacity={0.1 * glow} />}
      <rect x={x + 6} y={y + 10} width={w} height={h} rx={20} fill={HALO} opacity={0.6} />
      <rect x={x} y={y} width={w} height={h} rx={20} fill={`url(#${id}-card)`} stroke={rim} strokeOpacity={0.85} strokeWidth={2.5} />
      <rect x={x + 16} y={y + 2} width={w - 32} height={2} fill="#ffffff" opacity={0.35} />
    </g>
  );
}

// ── the agent ─────────────────────────────────────────────────────────────
/** A small agent figure: a round head with a visor, a rounded body. `back` turns it away (visor gone). */
export function Agent({ x, y, s = 1, back = 0, opacity = 1 }: { x: number; y: number; s?: number; back?: number; opacity?: number }) {
  if (opacity <= 0.002) return null;
  const face = 1 - clamp01(back);
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-30,64 Q-30,26 0,26 Q30,26 30,64 Z" fill="#cbd5e1" />
      <circle cx={0} cy={0} r={24} fill="#e2e8f0" />
      <rect x={-17} y={-9} width={34 * face + 0.01} height={14} rx={7} fill={TAPE_LO} transform={`translate(${(1 - face) * 17},0)`} opacity={face} />
      <circle cx={-7 + (1 - face) * 7} cy={-2} r={2.6} fill={TAPE_HI} opacity={face} />
      <circle cx={7} cy={-2} r={2.6} fill={TAPE_HI} opacity={face} />
      <line x1={0} y1={-24} x2={0} y2={-34} stroke="#e2e8f0" strokeWidth={3} />
      <circle cx={0} cy={-36} r={4} fill={TAPE} />
    </g>
  );
}

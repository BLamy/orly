// Prompt Caching: the recurring cast.
// Tape = a strip of cells, one per piece of the request: tools amber, system blue, messages grey, new white.
// Read head = a tall orange scanner bar (orange always means work being done, a full-price read).
// Shelf = a green rack; a prefix filed on it keeps its cell colours and glows green (green = work saved, a cache read).
// Marker = a small green flag on one cell. Fuse = a gold ring around the shelved prefix that burns down.
// Receipt = white paper with monospaced field names. Red always means a miss.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const INK = colors.TEXT;
export const SOFT = '#cfd7e4';
export const DIM = '#9aa6ba';
export const TOOLS = '#e0a23a';
export const SYS = '#4f8fea';
export const MSG = '#8a94a6';
export const NEW = '#f3f5fb';
export const HEAD = '#ff8a3d';
export const HEAD_LIT = '#ffc596';
export const SHELF = '#3a8b3a';
export const GREEN = '#5fd16a';
export const MISS = '#f25f6a';
export const FUSE = '#f2bf3c';
export const WRITE = '#f4b740';
export const PAPER = '#f2efe6';
export const PAPER_INK = '#262833';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

export type Kind = 'tools' | 'sys' | 'msg' | 'new';
export const KIND_COLOR: Record<Kind, string> = { tools: TOOLS, sys: SYS, msg: MSG, new: NEW };

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
/** 19000 → "19,000" */
export const fmt = (v: number) => Math.round(v).toLocaleString('en-US');
/** rough width of a run of text, for placing things beside it */
export const textWidth = (s: string, size: number, isMono = false) => s.length * size * (isMono ? 0.6 : 0.53);

// ── shared gradients ───────────────────────────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-gloss`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.42" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${uid}-plank`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5cbf5c" />
        <stop offset="0.35" stopColor={SHELF} />
        <stop offset="1" stopColor="#1d4a1f" />
      </linearGradient>
      <radialGradient id={`${uid}-shelfglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GREEN} stopOpacity="0.34" />
        <stop offset="0.6" stopColor={GREEN} stopOpacity="0.1" />
        <stop offset="1" stopColor={GREEN} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-headglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={HEAD} stopOpacity="0.55" />
        <stop offset="1" stopColor={HEAD} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#fffdf7" />
        <stop offset="1" stopColor="#e4dfd2" />
      </linearGradient>
    </defs>
  );
}

// ── a cell of the tape ─────────────────────────────────────────────────────
/**
 * One piece of the request: a glossy tile with a little thickness and two lines of "letters".
 * `lit` lays the read head's orange over it; `simple` drops the letters for small cells.
 */
export function Cell({
  uid,
  x,
  y,
  w,
  h,
  fill,
  lit = 0,
  opacity = 1,
  simple = false,
  seed = 0,
  sheen = 0,
  edge,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  lit?: number;
  opacity?: number;
  simple?: boolean;
  seed?: number;
  sheen?: number;
  edge?: string;
}) {
  if (opacity <= 0.003 || w <= 0.5 || h <= 0.5) return null;
  const r = Math.min(5, w * 0.18, h * 0.18);
  const depth = Math.max(1.5, Math.min(4, h * 0.07));
  const a = 0.45 + 0.35 * ((seed * 37) % 10) / 10;
  const b = 0.3 + 0.35 * ((seed * 53) % 10) / 10;
  const mx = x + w * 0.18;
  const marks = `M${mx},${y + h * 0.5}h${w * a * 0.75}M${mx},${y + h * 0.7}h${w * b * 0.75}`;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y + depth} width={w} height={h} rx={r} fill={mix(fill, '#000000', 0.55)} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={edge ?? mix(fill, '#ffffff', 0.45)} strokeWidth={edge ? 2 : 1} />
      <rect x={x + 1} y={y + 1} width={w - 2} height={h * 0.48} rx={r} fill={`url(#${uid}-gloss)`} opacity={0.75 + 0.25 * sheen} />
      {!simple && h > 22 && (
        <path d={marks} stroke={mix(fill, '#0b1020', 0.42)} strokeWidth={Math.max(2, h * 0.07)} strokeLinecap="round" opacity={0.55} />
      )}
      {lit > 0.01 && (
        <rect x={x} y={y} width={w} height={h} rx={r} fill={HEAD} opacity={0.88 * lit} stroke={HEAD_LIT} strokeWidth={2} />
      )}
    </g>
  );
}

// ── the read head ──────────────────────────────────────────────────────────
/** A glowing orange scanner. `orient='v'` is a tall bar at x from y0 to y1; 'h' is a blade at y from x0 to x1. */
export function ReadHead({
  uid,
  at,
  from,
  to,
  orient = 'v',
  opacity = 1,
  shimmer = 0,
}: {
  uid: string;
  at: number;
  from: number;
  to: number;
  orient?: 'v' | 'h';
  opacity?: number;
  shimmer?: number;
}) {
  if (opacity <= 0.003) return null;
  const len = to - from;
  const g = 1 + 0.08 * Math.sin(shimmer);
  const bar = (w: number, fill: string, op: number, key: string) =>
    orient === 'v' ? (
      <rect key={key} x={at - w / 2} y={from} width={w} height={len} rx={w / 2} fill={fill} opacity={op} />
    ) : (
      <rect key={key} x={from} y={at - w / 2} width={len} height={w} rx={w / 2} fill={fill} opacity={op} />
    );
  const cap = (end: number, dir: number) =>
    orient === 'v'
      ? `M${at - 9},${end - dir * 12} L${at + 9},${end - dir * 12} L${at},${end} Z`
      : `M${end - dir * 12},${at - 9} L${end - dir * 12},${at + 9} L${end},${at} Z`;
  return (
    <g opacity={opacity}>
      {orient === 'v' ? (
        <ellipse cx={at} cy={(from + to) / 2} rx={34 * g} ry={len * 0.62} fill={`url(#${uid}-headglow)`} />
      ) : (
        <ellipse cx={(from + to) / 2} cy={at} rx={len * 0.62} ry={34 * g} fill={`url(#${uid}-headglow)`} />
      )}
      {bar(16, HEAD, 0.35, 'a')}
      {bar(7, HEAD, 1, 'b')}
      {bar(2.5, '#fff1e2', 1, 'c')}
      <path d={cap(from - 2, -1)} fill={HEAD} />
      <path d={cap(to + 2, 1)} fill={HEAD} />
    </g>
  );
}

// ── the shelf ──────────────────────────────────────────────────────────────
/** The soft green glow that sits behind a filed prefix. Draw it before the cells. */
export function ShelfGlow({ uid, x, y, w, h, opacity = 1 }: { uid: string; x: number; y: number; w: number; h: number; opacity?: number }) {
  if (opacity <= 0.003 || w <= 1) return null;
  return <ellipse cx={x + w / 2} cy={y} rx={w / 2 + 40} ry={h} fill={`url(#${uid}-shelfglow)`} opacity={opacity} />;
}

/** The green rack itself; y is its top surface. */
export function Shelf({ uid, x, y, w, opacity = 1 }: { uid: string; x: number; y: number; w: number; opacity?: number }) {
  if (opacity <= 0.003 || w <= 1) return null;
  const legs = [x + 28, x + w - 28];
  return (
    <g opacity={opacity}>
      {legs.map((lx, i) => (
        <path key={i} d={`M${lx - 10},${y + 14} L${lx + 10},${y + 14} L${lx},${y + 34} Z`} fill="#24592a" />
      ))}
      <rect x={x} y={y} width={w} height={16} rx={3} fill={`url(#${uid}-plank)`} />
      <rect x={x + 2} y={y} width={w - 4} height={2.5} rx={1} fill="#9be89b" opacity={0.8} />
    </g>
  );
}

// ── the marker ─────────────────────────────────────────────────────────────
/** A small green flag planted at (x, y) — y is the foot of the pole. */
export function Flag({
  x,
  y,
  h = 64,
  opacity = 1,
  wave = 0,
  color = GREEN,
  scale = 1,
}: {
  x: number;
  y: number;
  h?: number;
  opacity?: number;
  wave?: number;
  color?: string;
  scale?: number;
}) {
  if (opacity <= 0.003 || scale <= 0.01) return null;
  const top = y - h * scale;
  const fw = 34 * scale;
  const fh = 24 * scale;
  const s = Math.sin(wave) * 4 * scale;
  const d = `M${x},${top} C${x + fw * 0.35},${top - 4 + s} ${x + fw * 0.65},${top + 4 - s} ${x + fw},${top + 2 + s * 0.5}
    L${x + fw},${top + fh + s * 0.5} C${x + fw * 0.65},${top + fh + 4 - s} ${x + fw * 0.35},${top + fh - 4 + s} ${x},${top + fh} Z`;
  return (
    <g opacity={opacity}>
      <line x1={x} y1={y} x2={x} y2={top - 4} stroke="#e8f5e8" strokeWidth={2.5 * scale} strokeLinecap="round" />
      <path d={d} fill={color} stroke={mix(color, '#ffffff', 0.5)} strokeWidth={1} />
      <circle cx={x} cy={top - 5} r={3.5 * scale} fill="#e8f5e8" />
    </g>
  );
}

// ── the fuse ───────────────────────────────────────────────────────────────
/** Point at fraction s of a rounded rectangle's perimeter, from top centre, clockwise. */
export function rrPoint(x: number, y: number, w: number, h: number, r: number, s: number): [number, number] {
  const straightW = w - 2 * r;
  const straightH = h - 2 * r;
  const arc = (Math.PI * r) / 2;
  const segs: [number, (u: number) => [number, number]][] = [
    [straightW / 2, (u) => [x + w / 2 + u, y]],
    [arc, (u) => { const a = -Math.PI / 2 + u / r; return [x + w - r + r * Math.cos(a), y + r + r * Math.sin(a)]; }],
    [straightH, (u) => [x + w, y + r + u]],
    [arc, (u) => { const a = u / r; return [x + w - r + r * Math.cos(a), y + h - r + r * Math.sin(a)]; }],
    [straightW, (u) => [x + w - r - u, y + h]],
    [arc, (u) => { const a = Math.PI / 2 + u / r; return [x + r + r * Math.cos(a), y + h - r + r * Math.sin(a)]; }],
    [straightH, (u) => [x, y + h - r - u]],
    [arc, (u) => { const a = Math.PI + u / r; return [x + r + r * Math.cos(a), y + r + r * Math.sin(a)]; }],
    [straightW / 2, (u) => [x + r + u, y]],
  ];
  const total = segs.reduce((acc, [l]) => acc + l, 0);
  let left = clamp01(s) * total;
  for (const [l, f] of segs) {
    if (left <= l) return f(left);
    left -= l;
  }
  return [x + w / 2, y];
}

export function rrPath(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + w / 2},${y} H${x + w - r} A${r},${r} 0 0 1 ${x + w},${y + r} V${y + h - r} A${r},${r} 0 0 1 ${x + w - r},${y + h}
    H${x + r} A${r},${r} 0 0 1 ${x},${y + h - r} V${y + r} A${r},${r} 0 0 1 ${x + r},${y} Z`;
}

/** A gold fuse around a box. `frac` of it is left (1 = full); a spark burns at its end. */
export function Fuse({
  x,
  y,
  w,
  h,
  r = 26,
  frac,
  opacity = 1,
  draw = 1,
  life = 0,
  color = FUSE,
  width = 5,
  notches = 0,
  notchLit = 0,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  frac: number;
  opacity?: number;
  draw?: number;
  life?: number;
  color?: string;
  width?: number;
  notches?: number;
  notchLit?: number;
}) {
  if (opacity <= 0.003) return null;
  const d = rrPath(x, y, w, h, r);
  const f = clamp01(frac) * clamp01(draw);
  const [sx, sy] = rrPoint(x, y, w, h, r, f);
  const flick = 0.75 + 0.25 * Math.sin(life * 9.3) * Math.sin(life * 4.1);
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke="#4a3f28" strokeWidth={width - 1} opacity={0.55 * clamp01(draw)} pathLength={1} strokeDasharray={`${clamp01(draw)} 2`} />
      {f > 0.001 && (
        <>
          <path d={d} fill="none" stroke={color} strokeWidth={width + 8} opacity={0.16} pathLength={1} strokeDasharray={`${f} 2`} />
          <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray={`${f} 2`} />
        </>
      )}
      {Array.from({ length: notches }, (_, i) => {
        const [nx, ny] = rrPoint(x, y, w, h, r, i / notches);
        const on = clamp01(notchLit * notches - i);
        return <circle key={i} cx={nx} cy={ny} r={5 + 3 * on} fill={on > 0.5 ? '#fff4cf' : color} stroke="#2a2210" strokeWidth={1.5} />;
      })}
      {draw >= 1 && f > 0.002 && f < 0.999 && (
        <g>
          <circle cx={sx} cy={sy} r={16 * flick} fill={color} opacity={0.22} />
          <circle cx={sx} cy={sy} r={7 * flick} fill="#ffe7a0" />
          <circle cx={sx} cy={sy} r={3} fill="#ffffff" />
        </g>
      )}
    </g>
  );
}

// ── the receipt ────────────────────────────────────────────────────────────
export interface ReceiptLine {
  text: string;
  value?: string;
  color?: string;
  indent?: number;
  /** 0..1 how far the line is shown */
  show?: number;
  /** 0..1 a highlight band behind it */
  glow?: number;
}

/** White paper with a torn bottom edge; one monospaced line per meter. `unroll` grows it downward. */
export function Receipt({
  uid,
  x,
  y,
  w,
  lineH = 46,
  size = 24,
  lines,
  unroll = 1,
  opacity = 1,
  pad = 26,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  lineH?: number;
  size?: number;
  lines: ReceiptLine[];
  unroll?: number;
  opacity?: number;
  pad?: number;
}) {
  if (opacity <= 0.003 || unroll <= 0.001) return null;
  const fullH = pad * 2 + lines.length * lineH;
  const h = Math.max(14, fullH * clamp01(unroll));
  const teeth = Math.max(4, Math.round(w / 22));
  let zig = `M${x},${y} H${x + w} V${y + h}`;
  for (let i = teeth; i > 0; i--) {
    const tx = x + (w * (i - 0.5)) / teeth;
    zig += ` L${tx},${y + h + 8} L${x + (w * (i - 1)) / teeth},${y + h}`;
  }
  zig += ' Z';
  return (
    <g opacity={opacity}>
      <path d={zig} transform="translate(5,7)" fill="#000000" opacity={0.35} />
      <path d={zig} fill={`url(#${uid}-paper)`} />
      <clipPath id={`${uid}-rclip`}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      <g clipPath={`url(#${uid}-rclip)`}>
        {lines.map((l, i) => {
          const ly = y + pad + i * lineH + lineH / 2;
          const sh = l.show ?? 1;
          if (sh <= 0.003) return null;
          const lx = x + pad + 18 + (l.indent ?? 0);
          return (
            <g key={i} opacity={sh}>
              {(l.glow ?? 0) > 0.01 && (
                <rect x={x + 8} y={ly - lineH / 2 + 4} width={w - 16} height={lineH - 8} rx={6} fill={l.color ?? PAPER_INK} opacity={0.16 * (l.glow ?? 0)} />
              )}
              {l.color && <rect x={x + pad - 6 + (l.indent ?? 0)} y={ly - size * 0.42} width={9} height={size * 0.84} rx={2} fill={l.color} />}
              <text x={lx} y={ly + size * 0.35} fontFamily={mono} fontSize={size} fill={PAPER_INK} fontWeight={600}>
                {l.text}
              </text>
              {l.value && (
                <text x={x + w - pad} y={ly + size * 0.35} fontFamily={mono} fontSize={size} fill={PAPER_INK} fontWeight={700} textAnchor="end">
                  {l.value}
                </text>
              )}
            </g>
          );
        })}
      </g>
    </g>
  );
}

// ── text ───────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  size = 28,
  color = INK,
  anchor = 'start',
  weight = 600,
  opacity = 1,
  font = ui,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  font?: string;
  children: ReactNode;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} fontWeight={weight} fontFamily={font} opacity={opacity}>
      {children}
    </text>
  );
}

/** A square bracket under (or over) a run of cells, with its tips pointing at them. */
export function Bracket({
  x0,
  x1,
  y,
  dir = 1,
  color = SOFT,
  opacity = 1,
  draw = 1,
  width = 2.5,
  dashed = false,
}: {
  x0: number;
  x1: number;
  y: number;
  dir?: 1 | -1;
  color?: string;
  opacity?: number;
  draw?: number;
  width?: number;
  dashed?: boolean;
}) {
  if (opacity <= 0.003 || draw <= 0.003) return null;
  const tip = 10 * dir;
  const d = `M${x0},${y - tip} V${y} H${x1} V${y - tip}`;
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      opacity={opacity}
      strokeLinejoin="round"
      pathLength={dashed ? undefined : 1}
      strokeDasharray={dashed ? '8 6' : `${clamp01(draw)} 2`}
    />
  );
}

// WAL on S3: the recurring cast. The glass bucket, the blue fragment tiles (solid, or dashed when nothing points at
// them), the amber manifest card with its rows and its version ticket, the green and coral writers, the violet reader
// eye and its pins, white checksum badges, ticks and crosses, and the small helpers every chapter uses to time things.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const INK = '#eef2f7';
export const SOFT = '#c6d0de';
export const DIM = '#93a3ba';
export const BUCKET = '#4f7cac';
export const TILE = '#7aa2c8';
export const TILE_DEEP = '#3d6491';
export const AMBER = '#c79100';
export const AMBER_LIT = '#f1c24a';
export const TAG = '#e0b43a';
export const WRITER = '#3fb27f';
export const WRITER2 = '#e5604d';
export const READER = '#9b7be0';
export const CHECKSUM = '#f2f2f2';
export const GOOD = '#4cc98f';
export const BAD = '#f0605a';
export const NAVY = '#0b1626';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) =>
  clamp01((p * (n + spread - 1) - i) / spread);
/** a single soft pulse 0→1→0 starting at `at` */
export const blip = (T: number, at: number, dur = 0.9) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};

function hex(c: string): [number, number, number] {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function mix(a: string, b: string, u: number): string {
  const A = hex(a);
  const B = hex(b);
  const k = clamp01(u);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
export function rgba(c: string, a: number): string {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}

// ── text ───────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  font?: string;
  italic?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      fontWeight={weight}
      textAnchor={anchor}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      opacity={opacity}
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

/** "an example" and its kin: one small, readable note beside made-up values. */
export function Example({ x, y, opacity = 1, children = 'an example', anchor = 'middle' }: {
  x: number;
  y: number;
  opacity?: number;
  children?: ReactNode;
  anchor?: 'start' | 'middle' | 'end';
}) {
  return (
    <Txt x={x} y={y} size={22} color={DIM} weight={500} italic opacity={opacity} anchor={anchor}>
      {children}
    </Txt>
  );
}

// ── shared gradients (ids are per chapter) ─────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-tile`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={mix(TILE, '#ffffff', 0.28)} />
        <stop offset="0.55" stopColor={TILE} />
        <stop offset="1" stopColor={mix(TILE, NAVY, 0.32)} />
      </linearGradient>
      <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3d2c06" />
        <stop offset="1" stopColor="#231903" />
      </linearGradient>
      <linearGradient id={`${uid}-inner`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={rgba(BUCKET, 0.05)} />
        <stop offset="1" stopColor={rgba(BUCKET, 0.22)} />
      </linearGradient>
      <linearGradient id={`${uid}-front`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={rgba('#9cc0e6', 0.1)} />
        <stop offset="1" stopColor={rgba(BUCKET, 0.34)} />
      </linearGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="rgba(255,255,255,0)" />
        <stop offset="0.5" stopColor="rgba(220,235,255,0.16)" />
        <stop offset="1" stopColor="rgba(255,255,255,0)" />
      </linearGradient>
      <radialGradient id={`${uid}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(BUCKET, 0.22)} />
        <stop offset="1" stopColor={rgba(BUCKET, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-amberglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(AMBER_LIT, 0.4)} />
        <stop offset="1" stopColor={rgba(AMBER_LIT, 0)} />
      </radialGradient>
      <linearGradient id={`${uid}-ticket`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f3cd62" />
        <stop offset="1" stopColor="#c99a22" />
      </linearGradient>
    </defs>
  );
}

// ── the bucket ─────────────────────────────────────────────────────────────
export interface BucketGeo {
  cx: number;
  rimY: number;
  rx: number;
  ry: number;
  depth: number;
  rb: number;
}
/** The interior back of the bucket; draw first, then what is inside, then BucketFront. */
export function BucketBack({ g, uid, opacity = 1 }: { g: BucketGeo; uid: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const { cx, rimY, rx, ry, depth, rb } = g;
  const by = rimY + depth;
  const d = `M ${cx - rx} ${rimY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${rimY} L ${cx + rb} ${by} A ${rb} ${ry * 0.85} 0 0 1 ${cx - rb} ${by} Z`;
  return (
    <g opacity={opacity}>
      <ellipse cx={cx} cy={by + 10} rx={rx * 1.15} ry={60} fill={`url(#${uid}-glow)`} />
      <path d={d} fill={`url(#${uid}-inner)`} />
      <path d={`M ${cx - rx} ${rimY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${rimY}`} fill="none" stroke={mix(BUCKET, NAVY, 0.35)} strokeWidth={5} />
    </g>
  );
}
export function BucketFront({ g, uid, opacity = 1, sheen = 0, lit = 0 }: {
  g: BucketGeo;
  uid: string;
  opacity?: number;
  /** 0..1, where the light band sits across the front */
  sheen?: number;
  /** 0..1 extra glow on the outline */
  lit?: number;
}) {
  if (opacity <= 0.01) return null;
  const { cx, rimY, rx, ry, depth, rb } = g;
  const by = rimY + depth;
  const front = `M ${cx - rx} ${rimY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${rimY} L ${cx + rb} ${by} A ${rb} ${ry * 0.85} 0 0 1 ${cx - rb} ${by} Z`;
  const outline = `M ${cx - rx} ${rimY} L ${cx - rb} ${by} A ${rb} ${ry * 0.85} 0 0 0 ${cx + rb} ${by} L ${cx + rx} ${rimY}`;
  const sx = cx - rx + sheen * 2 * rx;
  const stroke = mix(BUCKET, '#bcd6f2', lit * 0.6);
  return (
    <g opacity={opacity}>
      <clipPath id={`${uid}-bclip`}>
        <path d={front} />
      </clipPath>
      <path d={front} fill={`url(#${uid}-front)`} />
      <rect x={sx - 90} y={rimY - ry} width={180} height={depth + ry * 2} fill={`url(#${uid}-sheen)`} clipPath={`url(#${uid}-bclip)`} />
      {lit > 0.01 && <path d={outline} fill="none" stroke={rgba('#bcd6f2', 0.25 * lit)} strokeWidth={18} strokeLinejoin="round" />}
      <path d={outline} fill="none" stroke={stroke} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
      <path d={`M ${cx - rx} ${rimY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${rimY}`} fill="none" stroke={mix(BUCKET, '#cfe2f7', 0.35 + lit * 0.4)} strokeWidth={7} />
    </g>
  );
}

// ── a fragment tile ────────────────────────────────────────────────────────
export function Tile({
  x,
  y,
  w,
  h,
  label,
  uid,
  dashed = 0,
  opacity = 1,
  glow = 0,
  tint,
  marks = 5,
  seed = 0,
  size = 26,
  labelOpacity = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: ReactNode;
  uid: string;
  /** 0 solid, 1 dashed outline only */
  dashed?: number;
  opacity?: number;
  glow?: number;
  /** recolour the face (e.g. warm candidates) */
  tint?: string;
  marks?: number;
  seed?: number;
  size?: number;
  labelOpacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const solid = 1 - dashed;
  const face = tint ? undefined : `url(#${uid}-tile)`;
  const r = Math.min(10, w / 6);
  const top = label !== undefined ? y + Math.min(h * 0.42, 46) : y + 12;
  const rows: ReactNode[] = [];
  const room = y + h - 12 - top;
  const n = Math.max(0, Math.min(marks, Math.floor(room / 13)));
  for (let i = 0; i < n; i++) {
    const len = 0.45 + 0.4 * (((seed * 7 + i * 13) % 10) / 10);
    rows.push(
      <rect key={i} x={x + w * 0.16} y={top + i * 13} width={(w * 0.68) * len} height={5} rx={2.5} fill={NAVY} opacity={0.28 * solid} />,
    );
  }
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={r + 8} fill={rgba('#a8cdf0', 0.28 * glow)} />}
      {solid > 0.01 && (
        <g opacity={solid}>
          <rect x={x} y={y + 6} width={w} height={h} rx={r} fill={mix(tint ?? TILE, NAVY, 0.55)} />
          <rect x={x} y={y} width={w} height={h} rx={r} fill={face ?? tint} />
          <rect x={x + 3} y={y + 2} width={w - 6} height={3} rx={1.5} fill="rgba(255,255,255,0.45)" />
          {rows}
        </g>
      )}
      {dashed > 0.01 && (
        <rect x={x} y={y} width={w} height={h} rx={r} fill={rgba(NAVY, 0.55 * dashed)} stroke={tint ?? TILE} strokeWidth={3} strokeDasharray="9 7" opacity={dashed} />
      )}
      {label !== undefined && labelOpacity > 0.01 && (
        <text
          x={x + w / 2}
          y={y + Math.min(h * 0.22, 24) + 2}
          fontSize={size}
          fontWeight={800}
          fontFamily={ui}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={mix(NAVY, tint ?? TILE, dashed)}
          opacity={labelOpacity}
        >
          {label}
        </text>
      )}
    </g>
  );
}

// ── the manifest card ──────────────────────────────────────────────────────
export interface CardRow {
  /** left text, e.g. "#3" */
  a: string;
  /** right text, e.g. "30-39" */
  b?: string;
  /** 0..1 */
  op?: number;
  /** 0..1 how far the right text is typed */
  bOp?: number;
  dashed?: number;
  /** lit 0..1 (violet for readers, amber for news) */
  hi?: number;
  hiColor?: string;
  color?: string;
  strike?: number;
  /** draw the row as a plain bar instead of text (an unchanged row of a copy) */
  bar?: boolean;
}
export function Card({
  x,
  y,
  w,
  rows,
  uid,
  rowH = 34,
  title = 'manifest',
  glow = 0,
  opacity = 1,
  minRows = 0,
  draft = 0,
  extraH = 0,
  size = 22,
  titleSize = 22,
  note,
}: {
  /** small italic words at the right of the header, e.g. "an example" */
  note?: string;
  x: number;
  y: number;
  w: number;
  rows: CardRow[];
  uid: string;
  rowH?: number;
  title?: string;
  glow?: number;
  opacity?: number;
  /** keep room for at least this many rows (smoothly, may be fractional) */
  minRows?: number;
  /** 0 the stored card, 1 a draft copy (lighter, dashed edge) */
  draft?: number;
  extraH?: number;
  size?: number;
  titleSize?: number;
}) {
  if (opacity <= 0.01) return null;
  const head = 44;
  const shown = rows.reduce((s, r) => s + (r.op ?? 1), 0);
  const n = Math.max(minRows, shown);
  const h = head + n * rowH + 14 + extraH;
  const cardFill = `url(#${uid}-card)`;
  let cy = y + head;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <>
          <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.95} ry={h * 0.75} fill={`url(#${uid}-amberglow)`} opacity={glow} />
          <rect x={x - 7} y={y - 7} width={w + 14} height={h + 14} rx={18} fill="none" stroke={rgba(AMBER_LIT, 0.45 * glow)} strokeWidth={6} />
        </>
      )}
      <rect x={x} y={y + 6} width={w} height={h} rx={12} fill="#120d02" opacity={0.7 * (1 - draft)} />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={12}
        fill={draft > 0.5 ? rgba('#2a1e04', 0.94) : cardFill}
        stroke={mix(AMBER, AMBER_LIT, glow)}
        strokeWidth={3}
        strokeDasharray={draft > 0.5 ? '10 7' : undefined}
      />
      <text x={x + 18} y={y + 24} fontSize={titleSize} fontWeight={700} fontFamily={ui} fill={AMBER_LIT} dominantBaseline="middle" letterSpacing={1}>
        {title}
      </text>
      {note && (
        <text x={x + w - 16} y={y + 25} fontSize={20} fontStyle="italic" fontWeight={500} fontFamily={ui} fill={'#93a3ba'} textAnchor="end" dominantBaseline="middle">
          {note}
        </text>
      )}
      <line x1={x + 12} x2={x + w - 12} y1={y + head - 2} y2={y + head - 2} stroke={rgba(AMBER, 0.6)} strokeWidth={1.5} />
      {rows.map((r, i) => {
        const op = r.op ?? 1;
        if (op <= 0.01) {
          cy += op * rowH;
          return null;
        }
        const ry = cy;
        cy += op * rowH;
        const col = r.color ?? '#f6dc94';
        const hi = r.hi ?? 0;
        return (
          <g key={i} opacity={op}>
            {hi > 0.01 && <rect x={x + 6} y={ry + 3} width={w - 12} height={rowH - 6} rx={6} fill={rgba(r.hiColor ?? AMBER_LIT, 0.3 * hi)} />}
            {(r.dashed ?? 0) > 0.01 && (
              <rect x={x + 8} y={ry + 4} width={w - 16} height={rowH - 8} rx={6} fill="none" stroke={rgba(col, 0.8)} strokeWidth={2} strokeDasharray="6 5" opacity={r.dashed} />
            )}
            {r.bar && <rect x={x + 22} y={ry + rowH / 2 - 4} width={w - 44} height={8} rx={4} fill={rgba(col, 0.45)} />}
            {!r.bar && <text y={ry + rowH / 2 + 1} fontSize={size} fontWeight={700} fontFamily={mono} fill={col} dominantBaseline="middle">
              <tspan x={x + 22}>{r.a}</tspan>
              {r.b !== undefined && (r.bOp ?? 1) > 0.01 && (
                <tspan x={x + w - 20} textAnchor="end" fontWeight={500} fillOpacity={r.bOp ?? 1}>
                  {r.b}
                </tspan>
              )}
            </text>}
            {(r.strike ?? 0) > 0.01 && (
              <line x1={x + 14} x2={x + 14 + (w - 28) * (r.strike ?? 0)} y1={ry + rowH / 2} y2={ry + rowH / 2} stroke={BAD} strokeWidth={4} strokeLinecap="round" />
            )}
          </g>
        );
      })}
    </g>
  );
}
export const cardHeight = (rows: number, rowH = 34, extraH = 0) => 44 + rows * rowH + 14 + extraH;
/** y of the middle of row i */
export const cardRowY = (y: number, i: number, rowH = 34) => y + 44 + i * rowH + rowH / 2;

// ── the version ticket ─────────────────────────────────────────────────────
export function Ticket({ x, y, from, to, flip = 0, uid, opacity = 1, glow = 0, scale = 1, color }: {
  x: number;
  y: number;
  from: string;
  to?: string;
  /** 0 shows `from`, 1 shows `to` (turning over in between) */
  flip?: number;
  uid: string;
  opacity?: number;
  glow?: number;
  scale?: number;
  color?: string;
}) {
  if (opacity <= 0.01) return null;
  const sy = Math.abs(Math.cos(Math.PI * clamp01(flip)));
  const text = flip < 0.5 || to === undefined ? from : to;
  const w = 78;
  const h = 42;
  const notch = `M ${-w / 2} ${-h / 2} H ${w / 2} V ${-7} A 7 7 0 0 0 ${w / 2} 7 V ${h / 2} H ${-w / 2} V 7 A 7 7 0 0 0 ${-w / 2} -7 Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(-6) scale(${scale} ${scale * Math.max(0.04, sy)})`} opacity={opacity}>
      {glow > 0.01 && <ellipse rx={w * 0.95} ry={h * 1.1} fill={rgba(AMBER_LIT, 0.35 * glow)} />}
      <path d={notch} transform="translate(0 3)" fill="#5a4106" />
      <path d={notch} fill={color ?? `url(#${uid}-ticket)`} stroke="#fff1c2" strokeWidth={1.2} strokeOpacity={0.6} />
      <line x1={-w / 2 + 14} x2={-w / 2 + 14} y1={-h / 2 + 5} y2={h / 2 - 5} stroke="#7a5a0a" strokeDasharray="3 3" strokeWidth={1.5} />
      <text x={7} y={2} fontSize={25} fontWeight={800} fontFamily={ui} fill="#2b1d00" textAnchor="middle" dominantBaseline="middle">
        {text}
      </text>
    </g>
  );
}

// ── the writer: a chunky arrow-hand ────────────────────────────────────────
export function Writer({ x, y, color = WRITER, dir = 1, opacity = 1, scale = 1, angle = 0, children }: {
  /** degrees, turning the hand about its tip */
  angle?: number;
  x: number;
  y: number;
  color?: string;
  /** 1 points right, -1 points left; the tip sits at (x, y) */
  dir?: number;
  opacity?: number;
  scale?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const body = 'M -150 -16 Q -158 -16 -158 -8 V 8 Q -158 16 -150 16 H -46 V 34 L 0 0 L -46 -34 V -16 Z';
  return (
    <g opacity={opacity}>
      <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${dir * scale} ${scale})`}>
        <path d={body} transform="translate(0 5)" fill={mix(color, NAVY, 0.6)} />
        <path d={body} fill={color} />
        <path d="M -150 -12 H -50 V -16" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={3} strokeLinecap="round" />
      </g>
      {children}
    </g>
  );
}

// ── the reader: a violet eye ───────────────────────────────────────────────
export function Eye({ x, y, look = 0, lookY = 0, opacity = 1, scale = 1, open = 1, id }: {
  /** unique per book, chapter and eye */
  id: string;
  x: number;
  y: number;
  /** -1..1 where the iris looks */
  look?: number;
  lookY?: number;
  opacity?: number;
  scale?: number;
  open?: number;
}) {
  if (opacity <= 0.01) return null;
  const rx = 46;
  const ry = 28 * Math.max(0.08, open);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <ellipse rx={rx + 16} ry={ry + 16} fill={rgba(READER, 0.16)} />
      <path d={`M ${-rx} 0 Q 0 ${-ry * 2} ${rx} 0 Q 0 ${ry * 2} ${-rx} 0 Z`} fill="#efe8ff" stroke={READER} strokeWidth={5} strokeLinejoin="round" />
      <clipPath id={id}>
        <path d={`M ${-rx} 0 Q 0 ${-ry * 2} ${rx} 0 Q 0 ${ry * 2} ${-rx} 0 Z`} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <circle cx={look * 16} cy={lookY * 8} r={19} fill={READER} />
        <circle cx={look * 16} cy={lookY * 8} r={9} fill="#1a1033" />
        <circle cx={look * 16 + 6} cy={lookY * 8 - 6} r={4} fill="#fff" />
      </g>
    </g>
  );
}

// ── a cursor pin ───────────────────────────────────────────────────────────
export function Pin({ x, y, opacity = 1, color = READER, len = 56, scale = 1 }: {
  x: number;
  /** where the needle point touches */
  y: number;
  opacity?: number;
  color?: string;
  len?: number;
  scale?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <line x1={0} y1={0} x2={0} y2={-len} stroke="#d9d2ee" strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={0} cy={-len - 12} r={15} fill={color} />
      <circle cx={-5} cy={-len - 17} r={5} fill="rgba(255,255,255,0.6)" />
    </g>
  );
}

// ── a checksum badge ───────────────────────────────────────────────────────
export function Badge({ x, y, text, opacity = 1, size = 26, color = CHECKSUM, glow = 0, fill = NAVY }: {
  x: number;
  y: number;
  text: ReactNode;
  opacity?: number;
  size?: number;
  color?: string;
  glow?: number;
  fill?: string;
}) {
  if (opacity <= 0.01) return null;
  const w = Math.max(size * 1.7, String(text).length * size * 0.62 + size * 0.9);
  const h = size * 1.5;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - w / 2 - 8} y={y - h / 2 - 8} width={w + 16} height={h + 16} rx={h / 2 + 8} fill={rgba(color, 0.22 * glow)} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={color} strokeWidth={2.5} />
      <text x={x} y={y + 1} fontSize={size} fontWeight={800} fontFamily={ui} fill={color} textAnchor="middle" dominantBaseline="middle">
        {text}
      </text>
    </g>
  );
}

// ── marks ──────────────────────────────────────────────────────────────────
export function Tick({ x, y, r = 26, p = 1, opacity = 1, color = GOOD }: { x: number; y: number; r?: number; p?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01 || p <= 0.01) return null;
  const len = r * 2.2;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * (0.6 + 0.4 * clamp01(p * 2))} fill={rgba(color, 0.18)} stroke={color} strokeWidth={3} />
      <path
        d={`M ${x - r * 0.45} ${y + r * 0.02} L ${x - r * 0.1} ${y + r * 0.36} L ${x + r * 0.5} ${y - r * 0.34}`}
        fill="none"
        stroke={color}
        strokeWidth={r * 0.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - clamp01(p * 1.4 - 0.3))}
      />
    </g>
  );
}
export function Cross({ x, y, r = 24, p = 1, opacity = 1, color = BAD }: { x: number; y: number; r?: number; p?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01 || p <= 0.01) return null;
  const a = r * 0.5 * clamp01(p * 1.5);
  return (
    <g opacity={opacity} stroke={color} strokeWidth={r * 0.24} strokeLinecap="round">
      <line x1={x - a} y1={y - a} x2={x + a} y2={y + a} />
      <line x1={x + a} y1={y - a} x2={x - a} y2={y + a} />
    </g>
  );
}

/** A padlock, optionally with a red slash through it. */
export function Padlock({ x, y, s = 1, slash = 0, opacity = 1 }: { x: number; y: number; s?: number; slash?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M -24 -6 V -26 A 24 24 0 0 1 24 -26 V -6" fill="none" stroke={SOFT} strokeWidth={9} />
      <rect x={-38} y={-8} width={76} height={60} rx={10} fill={mix(SOFT, NAVY, 0.25)} />
      <rect x={-34} y={-5} width={68} height={4} rx={2} fill="rgba(255,255,255,0.5)" />
      <circle cx={0} cy={18} r={8} fill={NAVY} />
      <rect x={-3.5} y={20} width={7} height={16} rx={3} fill={NAVY} />
      {slash > 0.01 && <SlashRing p={slash} r={64} cy={6} />}
    </g>
  );
}
/** The red "no" ring with a bar, drawn on. */
export function SlashRing({ p, r, cx = 0, cy = 0 }: { p: number; r: number; cx?: number; cy?: number }) {
  const c = 2 * Math.PI * r;
  const a = clamp01(p * 1.6);
  const b = clamp01(p * 1.6 - 0.6);
  const k = r * 0.707;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={BAD} strokeWidth={9} strokeDasharray={`${c * a} ${c}`} transform={`rotate(-90 ${cx} ${cy})`} />
      <line x1={cx - k} y1={cy - k} x2={cx - k + 2 * k * b} y2={cy - k + 2 * k * b} stroke={BAD} strokeWidth={9} strokeLinecap="round" />
    </g>
  );
}

/** A wire from a card row (leaving the card's left edge) to the top of a tile: left, a rounded corner, then down. */
export function wirePath(x0: number, y0: number, x1: number, y1: number, r = 14) {
  const rr = Math.min(r, Math.abs(x0 - x1) / 2, Math.abs(y1 - y0) / 2);
  const dir = x1 < x0 ? -1 : 1;
  return `M ${x0} ${y0} H ${x1 - dir * rr} Q ${x1} ${y0} ${x1} ${y0 + rr} V ${y1}`;
}
export function wireLength(x0: number, y0: number, x1: number, y1: number) {
  return Math.abs(x0 - x1) + Math.abs(y1 - y0);
}

/** A horizontal brace over [x1, x2] with its point up at y - 12. */
export function braceH(x1: number, x2: number, y: number) {
  const m = (x1 + x2) / 2;
  const r = 12;
  return `M ${x1} ${y + r} Q ${x1} ${y} ${x1 + r} ${y} H ${m - r} Q ${m} ${y} ${m} ${y - r} Q ${m} ${y} ${m + r} ${y} H ${x2 - r} Q ${x2} ${y} ${x2} ${y + r}`;
}

// Electric Streams: the recurring cast. The blue tape of square cells (words inside, positions under), the violet
// writer, the green readers, the amber bookmark flag, the red meter, small packets that travel, and the timing helpers.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const INK = '#eef3fa';
export const SOFT = '#c3d0e2';
export const DIM = '#93a5bf';
export const TAPE = '#1f6fb2';
export const TAPE_LIT = '#4f9de0';
export const TAPE_PALE = '#9cc8f0';
export const TAPE_DEEP = '#0f3658';
export const WRITER = '#6b4fbb';
export const WRITER_LIT = '#a48cf0';
export const READER = '#1f9d6b';
export const READER_LIT = '#3fd498';
export const FLAG = '#e8a317';
export const FLAG_LIT = '#f7c14d';
export const METER = '#d6453d';
export const METER_LIT = '#ff7a70';
export const GOOD = '#34d399';
export const BAD = '#fb6f6f';
export const GREY = '#6b7a90';
export const NAVY = '#07121f';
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
/** a single soft pulse 0→1→0 starting at `at` */
export const blip = (T: number, at: number, dur = 0.9) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};
/** how many of the events at `times` have happened by T */
export const countBy = (T: number, times: number[]) => times.filter((t) => T >= t).length;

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
/** a point on a quadratic arc from a to b, lifted by `lift` at the middle */
export function arc(ax: number, ay: number, bx: number, by: number, lift: number, u: number): [number, number] {
  const cx = (ax + bx) / 2;
  const cy = Math.min(ay, by) - lift;
  const v = 1 - u;
  return [v * v * ax + 2 * v * u * cx + u * u * bx, v * v * ay + 2 * v * u * cy + u * u * by];
}

// ── text ───────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  italic = false,
  rotate = 0,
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
  rotate?: number;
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
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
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
    <Txt x={x} y={y} size={21} color={DIM} weight={500} italic opacity={opacity} anchor={anchor}>
      {children}
    </Txt>
  );
}

// ── shared gradients (ids are per chapter) ─────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-cell`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a9be0" />
        <stop offset="0.45" stopColor={TAPE} />
        <stop offset="1" stopColor="#134a7a" />
      </linearGradient>
      <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#123a5e" />
        <stop offset="0.5" stopColor="#0b2541" />
        <stop offset="1" stopColor="#081b31" />
      </linearGradient>
      <radialGradient id={`${uid}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(TAPE_LIT, 0.32)} />
        <stop offset="1" stopColor={rgba(TAPE_LIT, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-flagglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(FLAG_LIT, 0.5)} />
        <stop offset="1" stopColor={rgba(FLAG_LIT, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-redglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(METER_LIT, 0.45)} />
        <stop offset="1" stopColor={rgba(METER_LIT, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-greenglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(READER_LIT, 0.45)} />
        <stop offset="1" stopColor={rgba(READER_LIT, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-violetglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(WRITER_LIT, 0.45)} />
        <stop offset="1" stopColor={rgba(WRITER_LIT, 0)} />
      </radialGradient>
    </defs>
  );
}

// ── the tape ───────────────────────────────────────────────────────────────
export interface TapeGeo {
  /** left edge of cell 0 */
  x0: number;
  /** top of the cells */
  y: number;
  /** cell pitch */
  w: number;
  /** cell height */
  h: number;
}
export const cellX = (g: TapeGeo, i: number) => g.x0 + i * g.w;
export const cellCX = (g: TapeGeo, i: number) => g.x0 + (i + 0.5) * g.w;
export const tapeCY = (g: TapeGeo) => g.y + g.h / 2;

export interface CellLook {
  word?: string;
  /** position number under the cell; omit to hide */
  num?: string | number;
  /** 0 = empty outline, 1 = filled */
  fill?: number;
  /** extra light on a filled cell (being read) */
  lit?: number;
  litColor?: string;
  /** 0..1 grey wash (dimmed / dropped) */
  dim?: number;
  /** vertical drop offset while landing */
  dy?: number;
  /** override the fill colour */
  tint?: string;
  /** dashed outline instead of solid (shared, not copied) */
  dashed?: boolean;
  opacity?: number;
}

/** The strip the cells sit in: a dark band with sprocket holes on both rails. `from`/`to` are x extents. */
export function TapeBody({ g, from, to, uid, opacity = 1, glow = 0 }: {
  g: TapeGeo;
  from: number;
  to: number;
  uid: string;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.01 || to - from < 1) return null;
  const rail = 16;
  const top = g.y - rail;
  const hgt = g.h + rail * 2;
  const holes: ReactNode[] = [];
  const pitch = 22;
  for (let x = from + 10; x < to - 10; x += pitch) {
    holes.push(<rect key={`t${x}`} x={x} y={top + 5} width={9} height={6} rx={2} fill="#05101c" />);
    holes.push(<rect key={`b${x}`} x={x} y={g.y + g.h + 5} width={9} height={6} rx={2} fill="#05101c" />);
  }
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <ellipse cx={(from + to) / 2} cy={g.y + g.h / 2} rx={(to - from) / 2 + 60} ry={g.h * 1.3} fill={`url(#${uid}-glow)`} opacity={glow} />
      )}
      <rect x={from} y={top} width={to - from} height={hgt} rx={8} fill={`url(#${uid}-body)`} stroke={rgba(TAPE_LIT, 0.55)} strokeWidth={1.5} />
      <line x1={from + 6} x2={to - 6} y1={top + 1.5} y2={top + 1.5} stroke={rgba(TAPE_PALE, 0.35)} strokeWidth={1.5} />
      {holes}
    </g>
  );
}

export function Cell({ g, i, c, uid }: {
  g: TapeGeo;
  i: number;
  c: CellLook;
  uid: string;
}) {
  const op = c.opacity ?? 1;
  if (op <= 0.01) return null;
  const x = cellX(g, i) + 4;
  const w = g.w - 8;
  const y = g.y + 4 + (c.dy ?? 0);
  const h = g.h - 8;
  const fill = c.fill ?? 0;
  const lit = c.lit ?? 0;
  const dim = c.dim ?? 0;
  const litColor = c.litColor ?? READER_LIT;
  return (
    <g opacity={op}>
      <rect x={x} y={y} width={w} height={h} rx={7} fill="rgba(4,14,26,0.6)" stroke={c.dashed ? TAPE_PALE : rgba(TAPE_LIT, 0.7)} strokeWidth={c.dashed ? 2 : 1.5} strokeDasharray={c.dashed ? '7 5' : undefined} />
      {fill > 0.01 && (
        <g opacity={fill}>
          <rect x={x} y={y} width={w} height={h} rx={7} fill={c.tint ?? `url(#${uid}-cell)`} opacity={c.dashed ? 0.35 : 1} />
          <line x1={x + 6} x2={x + w - 6} y1={y + 2} y2={y + 2} stroke="rgba(220,238,255,0.55)" strokeWidth={2} strokeLinecap="round" />
          {dim > 0.01 && <rect x={x} y={y} width={w} height={h} rx={7} fill="#26303f" opacity={dim * 0.8} />}
        </g>
      )}
      {lit > 0.01 && (
        <rect x={x - 2} y={y - 2} width={w + 4} height={h + 4} rx={9} fill={rgba(litColor, 0.28 * lit)} stroke={litColor} strokeWidth={3} opacity={lit} />
      )}
    </g>
  );
}

/** All the cells' words as one text, and all their position numbers as another (so a full tape reads as two labels). */
export function TapeText({ g, cells, wordSize = 22, numSize = 21, numGap = 38, first = 0 }: {
  g: TapeGeo;
  cells: CellLook[];
  wordSize?: number;
  numSize?: number;
  numGap?: number;
  /** index of cells[0] on the tape */
  first?: number;
}) {
  const words: ReactNode[] = [];
  const nums: ReactNode[] = [];
  cells.forEach((c, k) => {
    const i = first + k;
    const op = (c.opacity ?? 1) * Math.min(1, (c.fill ?? 0) * 1.4);
    const dim = c.dim ?? 0;
    const cx = cellCX(g, i);
    if (c.word && op > 0.01) {
      words.push(
        <tspan key={i} x={cx} y={g.y + g.h / 2 + (c.dy ?? 0) + wordSize * 0.36} fillOpacity={op} fill={mix(INK, '#9aa6b8', dim)}>
          {c.word}
        </tspan>,
      );
    }
    if (c.num !== undefined && op > 0.01) {
      nums.push(
        <tspan key={i} x={cx} y={g.y + g.h + numGap + numSize * 0.36} fillOpacity={op} fill={mix(TAPE_PALE, '#8090a6', dim)}>
          {String(c.num)}
        </tspan>,
      );
    }
  });
  return (
    <g>
      {words.length > 0 && (
        <text fontSize={wordSize} fontWeight={700} fontFamily={ui} textAnchor="middle">
          {words}
        </text>
      )}
      {nums.length > 0 && (
        <text fontSize={numSize} fontWeight={600} fontFamily={mono} textAnchor="middle">
          {nums}
        </text>
      )}
    </g>
  );
}

// ── the bookmark flag ──────────────────────────────────────────────────────
/** An amber flag planted at x on the tape's top edge (`baseY`), offset text on the pennant. */
export function Flag({ x, baseY, h = 92, text, opacity = 1, color = FLAG, textColor = '#1d1404', lift = 0, uid, glow = 0, size = 26, side = 'right' }: {
  x: number;
  baseY: number;
  h?: number;
  text: string;
  opacity?: number;
  color?: string;
  textColor?: string;
  /** hop height (the flag rises off the tape) */
  lift?: number;
  uid: string;
  glow?: number;
  size?: number;
  side?: 'right' | 'left';
}) {
  if (opacity <= 0.01) return null;
  const top = baseY - h - lift;
  const by = baseY - lift;
  const pw = Math.max(46, text.length * size * 0.62 + 22);
  const ph = size + 14;
  const px = side === 'right' ? x : x - pw;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <circle cx={x} cy={top + ph / 2} r={70} fill={`url(#${uid}-flagglow)`} opacity={glow} />}
      <line x1={x} x2={x} y1={top} y2={by + 8} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <path d={`M ${x - 7} ${by + 10} L ${x} ${by + 2} L ${x + 7} ${by + 10} Z`} fill={color} />
      <path
        d={side === 'right'
          ? `M ${px} ${top} H ${px + pw} L ${px + pw - 8} ${top + ph / 2} L ${px + pw} ${top + ph} H ${px} Z`
          : `M ${px + pw} ${top} H ${px} L ${px + 8} ${top + ph / 2} L ${px} ${top + ph} H ${px + pw} Z`}
        fill={color}
      />
      <Txt x={side === 'right' ? px + (pw - 8) / 2 : px + 8 + (pw - 8) / 2} y={top + ph / 2 + 1} size={size} weight={800} font={mono} color={textColor}>
        {text}
      </Txt>
    </g>
  );
}

// ── writer / reader boxes ──────────────────────────────────────────────────
export type Glyph = 'model' | 'browser' | 'producer' | 'server' | 'reader' | 'none';

function GlyphIcon({ kind, x, y, color }: { kind: Glyph; x: number; y: number; color: string }) {
  if (kind === 'none') return null;
  if (kind === 'browser' || kind === 'reader') {
    return (
      <g>
        <rect x={x - 17} y={y - 13} width={34} height={26} rx={4} fill="none" stroke={color} strokeWidth={2.5} />
        <line x1={x - 17} x2={x + 17} y1={y - 5} y2={y - 5} stroke={color} strokeWidth={2.5} />
        <circle cx={x - 12} cy={y - 9} r={1.6} fill={color} />
        <circle cx={x - 7} cy={y - 9} r={1.6} fill={color} />
      </g>
    );
  }
  if (kind === 'server') {
    return (
      <g>
        {[-9, 3].map((dy) => (
          <g key={dy}>
            <rect x={x - 16} y={y + dy - 5} width={32} height={11} rx={3} fill="none" stroke={color} strokeWidth={2.5} />
            <circle cx={x + 9} cy={y + dy + 0.5} r={2} fill={color} />
          </g>
        ))}
      </g>
    );
  }
  if (kind === 'producer') {
    return (
      <g>
        <path d={`M ${x - 16} ${y + 12} V ${y - 2} L ${x - 6} ${y - 8} V ${y - 2} L ${x + 4} ${y - 8} V ${y - 2} L ${x + 16} ${y - 8} V ${y + 12} Z`} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" />
      </g>
    );
  }
  // model: a chip with pins
  return (
    <g>
      <rect x={x - 12} y={y - 12} width={24} height={24} rx={4} fill="none" stroke={color} strokeWidth={2.5} />
      <circle cx={x} cy={y} r={4.5} fill={color} />
      {[-6, 0, 6].map((d) => (
        <g key={d} stroke={color} strokeWidth={2}>
          <line x1={x + d} x2={x + d} y1={y - 12} y2={y - 17} />
          <line x1={x + d} x2={x + d} y1={y + 12} y2={y + 17} />
          <line x1={x - 12} x2={x - 17} y1={y + d} y2={y + d} />
          <line x1={x + 12} x2={x + 17} y1={y + d} y2={y + d} />
        </g>
      ))}
    </g>
  );
}

/** A rounded box naming what it is, with a small glyph. (cx, cy) is its centre. */
export function Actor({ cx, cy, w = 190, h = 74, name, glyph, color, opacity = 1, scale = 1, glow = 0, dark = 0, uid, size = 28, glowId }: {
  cx: number;
  cy: number;
  w?: number;
  h?: number;
  name: string;
  glyph: Glyph;
  color: string;
  opacity?: number;
  scale?: number;
  glow?: number;
  /** 0..1 gone dark (closed tab) */
  dark?: number;
  uid: string;
  size?: number;
  glowId?: string;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const lit = mix(color, '#ffffff', 0.35);
  const stroke = mix(lit, '#4a5568', dark);
  const ink = mix(INK, '#6b7686', dark);
  const hasGlyph = glyph !== 'none';
  return (
    <g opacity={opacity} transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {glow > 0.01 && <ellipse cx={0} cy={0} rx={w * 0.8} ry={h * 1.2} fill={`url(#${uid}-${glowId ?? 'glow'})`} opacity={glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill={mix(mix(color, NAVY, 0.72), '#0b0f16', dark)} stroke={stroke} strokeWidth={2.5} />
      <line x1={-w / 2 + 14} x2={w / 2 - 14} y1={-h / 2 + 2} y2={-h / 2 + 2} stroke={rgba('#ffffff', 0.22 * (1 - dark))} strokeWidth={2} />
      {hasGlyph && <GlyphIcon kind={glyph} x={-w / 2 + 32} y={0} color={stroke} />}
      <Txt x={hasGlyph ? 18 : 0} y={1} size={size} weight={700} color={ink}>
        {name}
      </Txt>
    </g>
  );
}

// ── the meter ──────────────────────────────────────────────────────────────
export function Meter({ cx, cy, runs, opacity = 1, pulse = 0, uid }: {
  cx: number;
  cy: number;
  runs: number;
  opacity?: number;
  pulse?: number;
  uid: string;
}) {
  if (opacity <= 0.01) return null;
  const w = 250;
  const h = 96;
  return (
    <g opacity={opacity} transform={`translate(${cx} ${cy}) scale(${1 + 0.08 * pulse})`}>
      {pulse > 0.01 && <ellipse cx={0} cy={0} rx={w * 0.75} ry={h * 1.1} fill={`url(#${uid}-redglow)`} opacity={pulse} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={18} fill="#2a0e0d" stroke={METER_LIT} strokeWidth={2.5} />
      <Txt x={-w / 2 + 22} y={0} size={26} weight={600} color={METER_LIT} anchor="start">
        paid:
      </Txt>
      <Txt x={-w / 2 + 112} y={2} size={60} weight={800} color="#ffd9d5" anchor="middle" font={mono}>
        {String(runs)}
      </Txt>
      <Txt x={-w / 2 + 150} y={4} size={30} weight={700} color={METER_LIT} anchor="start">
        {runs === 1 ? 'run' : 'runs'}
      </Txt>
    </g>
  );
}

// ── packets, ticks, crosses, locks ─────────────────────────────────────────
export function Packet({ x, y, text, color = SOFT, opacity = 1, size = 22, fillDark = true, scale = 1, textColor }: {
  x: number;
  y: number;
  text: string;
  color?: string;
  opacity?: number;
  size?: number;
  fillDark?: boolean;
  scale?: number;
  textColor?: string;
}) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.6 + 26;
  const h = size + 16;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fillDark ? mix(color, NAVY, 0.78) : color} stroke={color} strokeWidth={2} />
      <Txt x={0} y={1} size={size} weight={700} font={mono} color={textColor ?? (fillDark ? mix(color, '#ffffff', 0.5) : NAVY)}>
        {text}
      </Txt>
    </g>
  );
}

export function Tick({ x, y, r = 16, color = GOOD, opacity = 1, draw = 1 }: { x: number; y: number; r?: number; color?: string; opacity?: number; draw?: number }) {
  if (opacity <= 0.01) return null;
  const len = r * 2.2;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={rgba(color, 0.18)} stroke={color} strokeWidth={2.5} />
      <path d={`M ${x - r * 0.45} ${y + r * 0.02} L ${x - r * 0.1} ${y + r * 0.38} L ${x + r * 0.5} ${y - r * 0.36}`} fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
    </g>
  );
}

export function Cross({ x, y, r = 30, color = BAD, opacity = 1, draw = 1, width = 7 }: { x: number; y: number; r?: number; color?: string; opacity?: number; draw?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  const d1 = clamp01(draw * 2);
  const d2 = clamp01(draw * 2 - 1);
  const L = r * 2 * Math.SQRT2;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x + r} y2={y + r} strokeDasharray={L} strokeDashoffset={L * (1 - d1)} />
      {d2 > 0 && <line x1={x + r} y1={y - r} x2={x - r} y2={y + r} strokeDasharray={L} strokeDashoffset={L * (1 - d2)} />}
    </g>
  );
}

/** A strike-through line drawn across a word of width w centred at x. */
export function Strike({ x, y, w, draw = 1, color = BAD, opacity = 1 }: { x: number; y: number; w: number; draw?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01 || draw <= 0.01) return null;
  return <line x1={x - w / 2} y1={y} x2={x - w / 2 + w * draw} y2={y} stroke={color} strokeWidth={4} strokeLinecap="round" opacity={opacity} />;
}

export function Padlock({ x, y, s = 1, color = SOFT, opacity = 1, open = 0 }: { x: number; y: number; s?: number; color?: string; opacity?: number; open?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M -7 -2 V -8 A 7 7 0 0 1 7 -8 V ${-2 - open * 6}`} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
      <rect x={-10} y={-3} width={20} height={15} rx={3} fill={color} />
      <circle cx={0} cy={4} r={2.2} fill={NAVY} />
    </g>
  );
}

/** A rewind arrow (two left-pointing triangles). */
export function Rewind({ x, y, s = 1, color = FLAG_LIT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      <path d="M 0 -11 L -14 0 L 0 11 Z" />
      <path d="M 14 -11 L 0 0 L 14 11 Z" />
    </g>
  );
}

/** A link glyph (two rounded rings), for an address. */
export function LinkIcon({ x, y, s = 1, color = TAPE_PALE, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s}) rotate(-35)`} fill="none" stroke={color} strokeWidth={3}>
      <rect x={-15} y={-5.5} width={17} height={11} rx={5.5} />
      <rect x={-2} y={-5.5} width={17} height={11} rx={5.5} />
    </g>
  );
}

/** The stream's address on a tag. */
export function UrlTag({ x, y, text, size = 24, opacity = 1, anchor = 'start', scale = 1 }: {
  x: number;
  y: number;
  text: string;
  size?: number;
  opacity?: number;
  anchor?: 'start' | 'middle';
  scale?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.6 + 58;
  const h = size + 20;
  const left = anchor === 'start' ? 0 : -w / 2;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={left} y={-h / 2} width={w} height={h} rx={10} fill="#0a2036" stroke={TAPE_LIT} strokeWidth={2} />
      <LinkIcon x={left + 24} y={0} s={size / 24} />
      <Txt x={left + 44} y={1} size={size} weight={600} font={mono} color={TAPE_PALE} anchor="start">
        {text}
      </Txt>
    </g>
  );
}

/** A soft dark backing behind words that sit over busy marks. */
export function Backing({ x, y, w, h, opacity = 1 }: { x: number; y: number; w: number; h: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill="rgba(6,12,22,0.82)" opacity={opacity} />;
}

/** The example answer every chapter's tape started from (chapter 1). */
export const ANSWER = ['The', 'spike', 'comes', 'from', 'a', 'cache', 'miss', 'storm', 'after', 'the', 'mid', 'night', 'key', 'flush'] as const;
/** The ten example messages of chapter 2, and the one appended after "now". */
export const MESSAGES = ['hello', 'plan?', 'step 1', 'step 2', 'run it', 'logs', 'diff', 'patch', 'green', 'done', 'ok'] as const;

// rr-dash: the recurring cast. The recording folder, the seven lanes and their chips, the amber address pin,
// the blue hit chip, the film strip of an execution. Every chapter draws these the same way.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const MUTED = '#9fb0c8';
export const DIM = '#5f6c82';
export const TEALD = '#198a8a'; // the recording
export const TEALL = '#3cc8c4'; // the recording, lit (text-safe)
export const AMBER = '#e8a317'; // the address: event 5120, rr replay
export const AMBERL = '#ffc84a';
export const RED = '#ff5d6c'; // trouble
export const GREEN = '#3ddc97'; // right
export const BLUE = '#3b82f6'; // hit chips
export const mono = colors.font.mono;
export const ui = colors.font.ui;

export type LaneKey = 'index' | 'sources' | 'hits' | 'points' | 'events' | 'linetrace' | 'stacks';
export const LANES: { key: LaneKey; color: string; ink: string }[] = [
  { key: 'index', color: '#e8e8ee', ink: '#f4f4f8' },
  { key: 'sources', color: '#8b6cf0', ink: '#b39cff' },
  { key: 'hits', color: '#3b82f6', ink: '#7fb0ff' },
  { key: 'points', color: '#e8a317', ink: '#ffc84a' },
  { key: 'events', color: '#2fa36b', ink: '#5fd69a' },
  { key: 'linetrace', color: '#198a8a', ink: '#3cc8c4' },
  { key: 'stacks', color: '#d6568a', ink: '#f286b2' },
];
export const lane = (k: LaneKey) => LANES.find((l) => l.key === k)!;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (dur din), out at `b` (dur dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** a short 0→1→0 bump starting at `at` */
export const bump = (T: number, at: number, dur = 0.8) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};
/** progress of item i of n when p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 2) => clamp01((p * (n + spread) - i) / spread);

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
  halo = true,
  spacing,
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
  halo?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={opacity}
      letterSpacing={spacing}
      stroke={halo ? 'rgba(6,9,16,0.85)' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

/** soft round glow made of layered translucent circles */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      {[1, 0.72, 0.48, 0.28].map((k, i) => (
        <circle key={i} cx={x} cy={y} r={r * k} fill={color} opacity={0.07 + i * 0.03} />
      ))}
    </g>
  );
}

// ── the recording: a teal folder ───────────────────────────────────────────
/** Shared gradients. Render once per chapter inside <defs> with that chapter's prefix. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-fback`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0f5d5c" />
        <stop offset="1" stopColor="#083534" />
      </linearGradient>
      <linearGradient id={`${id}-ffront`} x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0" stopColor="#23a7a4" />
        <stop offset="0.55" stopColor="#168482" />
        <stop offset="1" stopColor="#0d5b5a" />
      </linearGradient>
      <linearGradient id={`${id}-pin`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffd66b" />
        <stop offset="0.5" stopColor="#e8a317" />
        <stop offset="1" stopColor="#a86f06" />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.04" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.18" />
      </linearGradient>
      <linearGradient id={`${id}-panel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1a2233" />
        <stop offset="1" stopColor="#0e131e" />
      </linearGradient>
      <radialGradient id={`${id}-vignette`} cx="0.5" cy="0.45" r="0.7">
        <stop offset="0" stopColor="#198a8a" stopOpacity="0.10" />
        <stop offset="1" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

export function Folder({
  id,
  x,
  y,
  w,
  h,
  open = 0,
  opacity = 1,
  title = 'sample-cachesim-01',
  titleSize,
  scroll = 0,
  children,
}: {
  id: string;
  /** centre */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0 sealed, 1 the front flap folded down */
  open?: number;
  opacity?: number;
  title?: string;
  titleSize?: number;
  /** film ticks drift */
  scroll?: number;
  /** drawn between the back and the front: sheets inside the folder */
  children?: ReactNode;
}) {
  if (opacity <= 0.003) return null;
  const L = x - w / 2;
  const Tp = y - h / 2;
  const R = x + w / 2;
  const B = y + h / 2;
  const r = Math.min(22, w * 0.05);
  const tabW = w * 0.34;
  const tabH = h * 0.1;
  const back = `M${L + r},${Tp} H${L + tabW - r * 0.5} Q${L + tabW},${Tp} ${L + tabW + tabH * 0.8},${Tp + tabH} H${R - r} Q${R},${Tp + tabH} ${R},${Tp + tabH + r} V${B - r} Q${R},${B} ${R - r},${B} H${L + r} Q${L},${B} ${L},${B - r} V${Tp + r} Q${L},${Tp} ${L + r},${Tp} Z`;
  // the front flap folds down toward the viewer: shorter and leaning
  const fTop0 = Tp + tabH + h * 0.12;
  const fTop = lerp(fTop0, B - h * 0.38, open);
  const lean = open * w * 0.06;
  const front = `M${L + lean},${fTop + r} Q${L + lean},${fTop} ${L + lean + r},${fTop} H${R - lean - r} Q${R - lean},${fTop} ${R - lean},${fTop + r} L${R},${B - r} Q${R},${B} ${R - r},${B} H${L + r} Q${L},${B} ${L},${B - r} Z`;
  const fs = titleSize ?? Math.max(20, Math.min(40, w / 13));
  const ticks = Math.max(10, Math.floor(w / 16));
  const stripY = B - Math.max(14, h * 0.1);
  const stripH = Math.max(6, h * 0.045);
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={B + 8} rx={w * 0.5} ry={h * 0.06} fill="#000" opacity={0.35} />
      <Glow x={x} y={y} r={Math.max(w, h) * 0.75} color={TEALD} opacity={0.6} />
      <path d={back} fill={`url(#${id}-fback)`} stroke="#2fb3ae" strokeOpacity={0.35} strokeWidth={1.5} />
      {children}
      <path d={front} fill={`url(#${id}-ffront)`} stroke="#7fe6e0" strokeOpacity={0.55} strokeWidth={1.5} />
      <path d={front} fill={`url(#${id}-sheen)`} />
      <line x1={L + lean + r} y1={fTop + 1.5} x2={R - lean - r} y2={fTop + 1.5} stroke="#c9fffb" strokeOpacity={0.55} strokeWidth={2} />
      {title && (
        <Txt x={x} y={lerp((fTop + stripY) / 2, (fTop + stripY) / 2, open)} size={fs} font={mono} weight={600} color="#effffe">
          {title}
        </Txt>
      )}
      {/* film-like tick marks along the lower edge */}
      <g opacity={0.75}>
        <rect x={L + r} y={stripY - stripH / 2} width={w - 2 * r} height={stripH} rx={stripH / 2} fill="#062b2a" />
        {Array.from({ length: ticks }, (_, i) => {
          const u = ((i + (scroll % 1)) / ticks) % 1;
          const tx = L + r + 4 + u * (w - 2 * r - 8);
          return <rect key={i} x={tx} y={stripY - stripH / 2 + 1.5} width={3} height={stripH - 3} rx={1} fill="#7fe6e0" opacity={0.7} />;
        })}
      </g>
    </g>
  );
}

// ── a file sheet ───────────────────────────────────────────────────────────
export function Sheet({
  x,
  y,
  w,
  h,
  color,
  name,
  size = 26,
  opacity = 1,
  shake = 0,
  ink,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  name: string;
  size?: number;
  opacity?: number;
  shake?: number;
  ink?: string;
}) {
  if (opacity <= 0.003) return null;
  const dx = shake * Math.sin(shake * 40) * 6;
  const fold = Math.min(16, h * 0.35);
  return (
    <g opacity={opacity} transform={`translate(${dx},0)`}>
      <path
        d={`M${x - w / 2},${y - h / 2} H${x + w / 2 - fold} L${x + w / 2},${y - h / 2 + fold} V${y + h / 2} H${x - w / 2} Z`}
        fill="#e9eef6"
        stroke={color}
        strokeWidth={2}
      />
      <path d={`M${x + w / 2 - fold},${y - h / 2} V${y - h / 2 + fold} H${x + w / 2}`} fill="#c3cbd8" stroke={color} strokeWidth={1.5} />
      <rect x={x - w / 2} y={y - h / 2} width={8} height={h} fill={color} />
      <text
        x={x - w / 2 + 20}
        y={y + 1}
        fontFamily={mono}
        fontSize={size}
        fontWeight={700}
        fill={ink ?? '#141a26'}
        dominantBaseline="middle"
      >
        {name}
      </text>
    </g>
  );
}

// ── a lane: one stream, an append-only log ─────────────────────────────────
export const CHIP_W = 24;
export const CHIP_GAP = 6;

export function Lane({
  k,
  x0,
  x1,
  y,
  h = 40,
  fill = 0,
  from,
  opacity = 1,
  lit = 1,
  flash = 0,
  nameW = 168,
  nameSize = 26,
  showName = true,
  chipW = CHIP_W,
  drain = 0,
  sheen = -1,
}: {
  k: LaneKey;
  x0: number;
  x1: number;
  y: number;
  h?: number;
  /** how many chips have arrived (fractional = in flight) */
  fill?: number;
  /** where in-flight chips start (default: the rail's start) */
  from?: number;
  opacity?: number;
  /** 0 dim … 1 lit */
  lit?: number;
  flash?: number;
  nameW?: number;
  nameSize?: number;
  showName?: boolean;
  chipW?: number;
  /** 0..1: chips leave from the right end back to the left */
  drain?: number;
  /** a soft light travelling along the rail, 0..1 of its length (negative: none) */
  sheen?: number;
}) {
  if (opacity <= 0.003 || x1 - x0 < 4) return null;
  const L = lane(k);
  const railX = x0 + (showName ? nameW : 0);
  const railW = Math.max(0, x1 - railX);
  const cap = Math.max(0, Math.floor((railW - 12) / (chipW + CHIP_GAP)));
  const n = Math.min(cap, Math.ceil(fill));
  const start = from ?? railX + 6;
  const chipH = h - 14;
  const lit01 = clamp01(lit);
  const chips: ReactNode[] = [];
  const drained = Math.round(drain * n);
  for (let i = 0; i < n; i++) {
    // drain removes the newest (rightmost-in-time) first — they sit leftmost
    if (i >= n - drained) continue;
    const p = ease.move(clamp01((fill - i) / 1.6));
    if (p <= 0) continue;
    const slot = x1 - 8 - (i + 1) * (chipW + CHIP_GAP) + CHIP_GAP;
    const cx = lerp(start, slot, p);
    chips.push(
      <g key={i} opacity={clamp01(p * 4)}>
        <rect x={cx} y={y - chipH / 2} width={chipW} height={chipH} rx={5} fill={L.color} />
        <rect x={cx + 2} y={y - chipH / 2 + 2} width={chipW - 4} height={chipH * 0.35} rx={3} fill="#fff" opacity={0.22} />
      </g>,
    );
  }
  return (
    <g opacity={opacity * lerp(0.4, 1, lit01)}>
      <rect x={railX} y={y - h / 2} width={railW} height={h} rx={h / 2} fill={L.color} opacity={0.08 + flash * 0.25} />
      <rect x={railX} y={y - h / 2} width={railW} height={h} rx={h / 2} fill="none" stroke={L.color} strokeOpacity={0.45 + flash * 0.5} strokeWidth={1.5 + flash * 2} />
      <line x1={railX + h / 2} y1={y + h / 2 - 3} x2={x1 - h / 2} y2={y + h / 2 - 3} stroke={L.color} strokeOpacity={0.35} strokeWidth={1} />
      {sheen >= 0 && sheen <= 1 && (
        <ellipse cx={railX + sheen * railW} cy={y} rx={Math.min(90, railW * 0.15)} ry={h * 0.55} fill="#ffffff" opacity={0.07} />
      )}
      {chips}
      {showName && (
        <Txt x={x0 + nameW - 14} y={y + 1} size={nameSize} font={mono} weight={700} color={L.ink} anchor="end">
          {k}
        </Txt>
      )}
    </g>
  );
}

// ── the address pin ────────────────────────────────────────────────────────
export function Pin({
  id,
  x,
  y,
  s = 1,
  opacity = 1,
  label,
  labelSize = 30,
  pulse = 0,
  side = 'right',
  q = false,
}: {
  id: string;
  /** the pin's tip */
  x: number;
  y: number;
  s?: number;
  opacity?: number;
  label?: string;
  labelSize?: number;
  pulse?: number;
  side?: 'right' | 'left';
  /** a question mark in the head instead of the hole */
  q?: boolean;
}) {
  if (opacity <= 0.003) return null;
  const r = 20 * s;
  const hh = 62 * s;
  const d = `M0,0 C${-r * 0.3},${-hh * 0.45} ${-r},${-hh + r * 0.75} ${-r},${-hh} A${r} ${r} 0 1 1 ${r},${-hh} C${r},${-hh + r * 0.75} ${r * 0.3},${-hh * 0.45} 0,0 Z`;
  const fw = label ? label.length * labelSize * 0.62 + 28 : 0;
  const fh = labelSize * 1.5;
  const fx = side === 'right' ? r + 10 : -r - 10 - fw;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <Glow x={0} y={-hh} r={r * (2.6 + pulse * 2)} color={AMBER} opacity={0.6 + pulse * 0.4} />
      {pulse > 0 && <circle cx={0} cy={-hh} r={r * (1.2 + pulse * 1.6)} fill="none" stroke={AMBERL} strokeWidth={3} opacity={1 - pulse} />}
      <ellipse cx={0} cy={2} rx={r * 0.6} ry={r * 0.18} fill="#000" opacity={0.4} />
      <path d={d} fill={`url(#${id}-pin)`} stroke="#ffe2a0" strokeWidth={1.5} />
      {q ? (
        <Txt x={0} y={-hh + 1} size={r * 1.3} weight={800} color="#2a1a00" halo={false}>
          ?
        </Txt>
      ) : (
        <circle cx={0} cy={-hh} r={r * 0.38} fill="#3a2500" />
      )}
      {label && (
        <g>
          <line x1={side === 'right' ? r * 0.7 : -r * 0.7} y1={-hh} x2={fx + (side === 'right' ? 0 : fw)} y2={-hh} stroke={AMBER} strokeWidth={2} />
          <rect x={fx} y={-hh - fh / 2} width={fw} height={fh} rx={fh / 2} fill="#2a1d04" stroke={AMBER} strokeWidth={2} />
          <text
            x={fx + fw / 2}
            y={-hh + 1}
            fontFamily={mono}
            fontSize={labelSize}
            fontWeight={700}
            fill={AMBERL}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

// ── the hit chip ───────────────────────────────────────────────────────────
export const HIT_MAX = 128;
export const heatOf = (hits: number) => (hits <= 0 ? 0 : Math.log(hits + 1) / Math.log(HIT_MAX + 1));
export function HitChip({
  x,
  y,
  hits,
  w = 62,
  h = 32,
  size = 22,
  opacity = 1,
  bright = 1,
  label,
}: {
  /** centre */
  x: number;
  y: number;
  hits: number;
  w?: number;
  h?: number;
  size?: number;
  opacity?: number;
  /** 0: all the same blue; 1: brightness on the log scale */
  bright?: number;
  label?: string;
}) {
  if (opacity <= 0.003) return null;
  const t = lerp(0.75, heatOf(hits), bright);
  const fill = t < 0.5 ? mix('#16305e', '#2f6fd8', t / 0.5) : mix('#2f6fd8', '#8cc0ff', (t - 0.5) / 0.5);
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2.6} fill={fill} stroke="#a9ccff" strokeOpacity={0.25 + t * 0.6} strokeWidth={1.5} />
      {t > 0.85 && <rect x={x - w / 2 - 3} y={y - h / 2 - 3} width={w + 6} height={h + 6} rx={h / 2} fill="none" stroke="#8cc0ff" strokeOpacity={(t - 0.85) * 3} strokeWidth={2} />}
      <text x={x} y={y + 1} fontFamily={mono} fontSize={size} fontWeight={800} fill={t > 0.8 ? '#06142c' : '#ffffff'} textAnchor="middle" dominantBaseline="middle">
        {label ?? String(hits)}
      </text>
    </g>
  );
}

// ── film strip: an execution laid out in time ──────────────────────────────
export function FilmStrip({
  x0,
  x1,
  y,
  h = 34,
  reveal = 1,
  scroll = 0,
  opacity = 1,
  color = TEALL,
}: {
  x0: number;
  x1: number;
  y: number;
  h?: number;
  reveal?: number;
  scroll?: number;
  opacity?: number;
  color?: string;
}) {
  if (opacity <= 0.003 || reveal <= 0) return null;
  const xr = lerp(x0, x1, reveal);
  const step = 14;
  const n = Math.ceil((x1 - x0) / step) + 1;
  const off = (scroll * step) % step;
  const marks: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const tx = x0 + i * step + off;
    if (tx > xr - 3 || tx < x0 + 2) continue;
    const tall = (i * 7) % 5 === 0;
    marks.push(<rect key={i} x={tx} y={y - (tall ? h * 0.3 : h * 0.18)} width={2.5} height={tall ? h * 0.6 : h * 0.36} fill={color} opacity={tall ? 0.9 : 0.55} />);
  }
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={xr - x0} height={h} rx={6} fill="#071c1c" stroke={color} strokeOpacity={0.4} strokeWidth={1.5} />
      {marks}
    </g>
  );
}

// ── small marks ────────────────────────────────────────────────────────────
export function Check({ x, y, s = 1, opacity = 1, color = GREEN }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.003) return null;
  return (
    <path
      d={`M${x - 14 * s},${y} L${x - 4 * s},${y + 10 * s} L${x + 16 * s},${y - 12 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={6 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

export function Cross({ x, y, s = 1, opacity = 1, draw = 1, color = RED }: { x: number; y: number; s?: number; opacity?: number; draw?: number; color?: string }) {
  if (opacity <= 0.003 || draw <= 0) return null;
  const a = clamp01(draw * 2);
  const b = clamp01(draw * 2 - 1);
  const r = 18 * s;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={6 * s} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** a rounded pill with a word in it */
export function Pill({
  x,
  y,
  text,
  size = 26,
  color = MUTED,
  fill = '#121a28',
  opacity = 1,
  font = mono,
  textColor,
  padX,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  fill?: string;
  opacity?: number;
  font?: string;
  textColor?: string;
  padX?: number;
}) {
  if (opacity <= 0.003) return null;
  const w = text.length * size * (font === mono ? 0.62 : 0.56) + 2 * (padX ?? size * 0.7);
  const h = size * 1.6;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={color} strokeWidth={2} />
      <Txt x={x} y={y + 1} size={size} font={font} color={textColor ?? color} halo={false} weight={700}>
        {text}
      </Txt>
    </g>
  );
}

/** code drawn as marks, for source we don't have the text of */
export function CodeMarks({ x, y, widths, h = 12, opacity = 1, color = '#4b5a73' }: { x: number; y: number; widths: number[]; h?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.003) return null;
  let cx = x;
  return (
    <g opacity={opacity}>
      {widths.map((w, i) => {
        const el = w > 0 ? <rect key={i} x={cx} y={y - h / 2} width={w} height={h} rx={h / 2} fill={color} /> : null;
        cx += Math.abs(w) + 10;
        return el;
      })}
    </g>
  );
}

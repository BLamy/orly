// Jeva: Fresh Decisions — the recurring cast.
// White is always the request state, the thing that moves. A blue, B green, C orange, D violet are the options:
// round discs with their letter that never move once placed and wear a padlock when stored. Their memory is always
// a row: the disc, then three cells (vector · key · value). Red is always the threshold, grey stripes always null.
import { colors, mulberry32 } from '../../core';

export const REQ = '#f4f7fb';
export const OPT: Record<string, string> = { A: '#4aa3ff', B: '#3ccf91', C: '#e07b1a', D: '#b184ff' };
export const THRESH = '#ff5d6c';
export const NULLC = '#8a93a3';
export const GOLD = '#ffd27a'; // the message, the weighted sum
export const INK = colors.TEXT;
export const SOFT = '#d5dde9';
export const DIM = '#9aa8bd';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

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

/** Rough width of a run of text. */
export function textWidth(text: string, size: number, weight = 600): number {
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,:;!|()'.includes(ch)) w += 0.32;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.66;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.54;
  }
  return w * size * (weight >= 700 ? 1.04 : 1);
}

export function Label({
  x,
  y,
  text,
  size = 28,
  color = SOFT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fillOpacity={opacity}
      fontSize={size}
      fontWeight={weight}
      fontFamily={family}
      textAnchor={anchor}
    >
      {text}
    </text>
  );
}

/** Gradients shared by every disc and tile; one set per chapter, ids carry the chapter's uid. */
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      {Object.entries({ ...OPT, R: REQ, N: NULLC }).map(([k, c]) => (
        <radialGradient key={k} id={`${uid}-disc-${k}`} cx="36%" cy="30%" r="75%">
          <stop offset="0%" stopColor={mix(c, '#ffffff', 0.55)} />
          <stop offset="45%" stopColor={c} />
          <stop offset="100%" stopColor={mix(c, '#000000', 0.55)} />
        </radialGradient>
      ))}
      {Object.entries(OPT).map(([k, c]) => (
        <linearGradient key={k} id={`${uid}-cell-${k}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mix(c, '#000000', 0.35)} />
          <stop offset="100%" stopColor={mix(c, '#000000', 0.72)} />
        </linearGradient>
      ))}
      <pattern id={`${uid}-null`} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="16" height="16" fill="#3a4150" />
        <rect width="7" height="16" fill={NULLC} fillOpacity={0.55} />
      </pattern>
      <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.55} />
        <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/** A soft glow made from a radial gradient, tinted by a translucent disc of colour. */
export function Glow({ uid, x, y, r, color, opacity = 1 }: { uid: string; x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} fillOpacity={0.1} />
      <circle cx={x} cy={y} r={r * 0.62} fill={color} fillOpacity={0.14} />
      <circle cx={x} cy={y} r={r * 0.8} fill={`url(#${uid}-glow)`} opacity={0.5} />
    </g>
  );
}

export function Padlock({ x, y, s = 1, color = SOFT, opacity = 1, shut = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number; shut?: number }) {
  if (opacity <= 0.01) return null;
  const lift = (1 - clamp01(shut)) * 5;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d={`M-4.5,${-1 - lift} v-4 a4.5,4.5 0 0 1 9,0 v${4 + lift * 0.0}`} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <rect x={-7} y={-1.5} width={14} height={11} rx={2.2} fill={color} stroke="#0b1020" strokeWidth={1} />
      <circle cx={0} cy={3.5} r={1.6} fill="#0b1020" />
    </g>
  );
}

export function Crown({ x, y, s = 1, color = '#ffd27a', opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d="M-15,8 L-17,-8 L-8,0 L0,-12 L8,0 L17,-8 L15,8 Z" fill={color} stroke="#3b2a05" strokeWidth={1.2} strokeLinejoin="round" />
      <rect x={-15} y={8} width={30} height={5} rx={1.5} fill={mix(color, '#000000', 0.25)} />
    </g>
  );
}

/** An option: a shaded disc with its letter. */
export function OptionDisc({
  uid,
  x,
  y,
  r = 22,
  letter,
  opacity = 1,
  lock = 0,
  glow = 0,
  ghost = false,
}: {
  uid: string;
  x: number;
  y: number;
  r?: number;
  letter: string;
  opacity?: number;
  lock?: number;
  glow?: number;
  ghost?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const c = OPT[letter] ?? REQ;
  if (ghost) {
    return (
      <g opacity={opacity}>
        <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={2} strokeDasharray="5 4" />
      </g>
    );
  }
  return (
    <g opacity={opacity}>
      <Glow uid={uid} x={x} y={y} r={r * 2.6} color={c} opacity={0.35 + glow * 0.65} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-disc-${letter})`} />
      <circle cx={x} cy={y} r={r - 0.8} fill="none" stroke={mix(c, '#ffffff', 0.6)} strokeOpacity={0.7} strokeWidth={1.4} />
      <text x={x} y={y + r * 0.36} textAnchor="middle" fontSize={r * 1.05} fontWeight={800} fontFamily={ui} fill="#06101f">
        {letter}
      </text>
      <Padlock x={x + r * 0.78} y={y + r * 0.62} s={r / 22} opacity={lock} />
    </g>
  );
}

/** The request state: a glowing white arrow. */
export function ReqArrow({
  x1,
  y1,
  x2,
  y2,
  width = 5,
  color = REQ,
  opacity = 1,
  glow = 0,
  head = 18,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width?: number;
  color?: string;
  opacity?: number;
  glow?: number;
  head?: number;
}) {
  if (opacity <= 0.01) return null;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const bx = x2 - ux * head;
  const by = y2 - uy * head;
  const hw = head * 0.55;
  const headPath = `M${x2},${y2} L${bx - uy * hw},${by + ux * hw} L${bx + uy * hw},${by - ux * hw} Z`;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeOpacity={0.12 + glow * 0.18} strokeWidth={width * 4} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeOpacity={0.22 + glow * 0.25} strokeWidth={width * 2.2} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={bx + ux * 2} y2={by + uy * 2} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path d={headPath} fill={color} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
    </g>
  );
}

// little bar-code marks inside a memory cell: the numbers of a vector, made visible
const markRand = mulberry32(7171);
const MARKS: Record<string, number[][]> = {};
for (const k of ['A', 'B', 'C', 'D', 'C2', 'X']) {
  MARKS[k] = [0, 1, 2].map(() => Array.from({ length: 9 }, () => 0.2 + markRand() * 0.8));
}
export const CELL_NAMES = ['vector', 'key', 'value'];

/**
 * An option's memory: the disc, then three cells — vector, key, value. `cells` reveals each cell 0..1.
 * The vector cell keeps the option's colour; key and value are views made from it.
 */
export function MemoryRow({
  uid,
  x,
  y,
  letter,
  cellW = 76,
  cellH = 52,
  gap = 6,
  cells = [1, 1, 1],
  opacity = 1,
  lock = 1,
  glow = 0,
  flash = [0, 0, 0],
  flashColor = '#ffffff',
  marks,
  discR,
}: {
  uid: string;
  x: number;
  y: number;
  letter: string;
  cellW?: number;
  cellH?: number;
  gap?: number;
  cells?: number[];
  opacity?: number;
  lock?: number;
  glow?: number;
  flash?: number[];
  flashColor?: string;
  marks?: string;
  discR?: number;
}) {
  if (opacity <= 0.01) return null;
  const c = OPT[letter];
  const r = discR ?? cellH * 0.42;
  const cy = y + cellH / 2;
  const m = MARKS[marks ?? letter] ?? MARKS.X;
  const x0 = x + r * 2 + 10;
  return (
    <g opacity={opacity}>
      {cells.map((u, i) => {
        if (u <= 0.01) return null;
        const cx = x0 + i * (cellW + gap);
        const w = cellW * smooth(u);
        const tone = i === 0 ? c : mix(c, i === 1 ? '#ffffff' : '#000000', i === 1 ? 0.35 : 0.25);
        const f = flash[i] ?? 0;
        return (
          <g key={i} opacity={clamp01(u * 1.6)}>
            <rect x={cx} y={y} width={w} height={cellH} rx={7} fill={`url(#${uid}-cell-${letter})`} stroke={tone} strokeWidth={i === 0 ? 2.4 : 1.6} />
            {m[i].map((h, j) => {
              const bw = (cellW - 16) / 9;
              const bx = cx + 8 + j * bw;
              if (bx + bw * 0.6 > cx + w) return null;
              const bh = (cellH - 16) * h;
              return <rect key={j} x={bx} y={y + cellH - 8 - bh} width={bw * 0.6} height={bh} rx={1} fill={tone} fillOpacity={0.85} />;
            })}
            {f > 0.01 ? <rect x={cx} y={y} width={w} height={cellH} rx={7} fill={flashColor} fillOpacity={0.45 * f} stroke={flashColor} strokeWidth={3} strokeOpacity={f} /> : null}
          </g>
        );
      })}
      <OptionDisc uid={uid} x={x + r} y={cy} r={r} letter={letter} lock={lock} glow={glow} />
    </g>
  );
}

/** Width of a memory row with the given cell size. */
export const rowWidth = (cellW = 76, cellH = 52, gap = 6, discR?: number) => (discR ?? cellH * 0.42) * 2 + 10 + 3 * cellW + 2 * gap;
/** x of the centre of cell i in a memory row */
export const cellX = (x: number, i: number, cellW = 76, cellH = 52, gap = 6, discR?: number) =>
  x + (discR ?? cellH * 0.42) * 2 + 10 + i * (cellW + gap) + cellW / 2;

/** The shared language encoder: a tall glass slab. `glow` lights it while something passes. */
export function EncoderGate({ uid, x, y, h, w = 44, glow = 0, opacity = 1 }: { uid: string; x: number; y: number; h: number; w?: number; glow?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const id = `${uid}-gate`;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9fd0ff" stopOpacity={0.1 + glow * 0.25} />
          <stop offset="50%" stopColor="#dff0ff" stopOpacity={0.28 + glow * 0.45} />
          <stop offset="100%" stopColor="#9fd0ff" stopOpacity={0.1 + glow * 0.25} />
        </linearGradient>
      </defs>
      <rect x={x - w / 2 - 16} y={y - 10} width={w + 32} height={h + 20} rx={20} fill="#9fd0ff" fillOpacity={0.05 + glow * 0.1} />
      <rect x={x - w / 2} y={y} width={w} height={h} rx={12} fill={`url(#${id})`} stroke="#cfe6ff" strokeOpacity={0.55 + glow * 0.4} strokeWidth={2} />
      {[0.2, 0.4, 0.6, 0.8].map((f) => (
        <line key={f} x1={x - w / 2 + 6} x2={x + w / 2 - 6} y1={y + h * f} y2={y + h * f} stroke="#e8f4ff" strokeOpacity={0.25 + glow * 0.3} strokeWidth={1.5} />
      ))}
    </g>
  );
}

/** A text slip: what goes into the encoder. */
export function TextSlip({
  x,
  y,
  text,
  color = SOFT,
  opacity = 1,
  size = 24,
  w,
  h = 48,
  anchor = 'start',
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  opacity?: number;
  size?: number;
  w?: number;
  h?: number;
  anchor?: 'start' | 'middle';
}) {
  if (opacity <= 0.01) return null;
  const width = w ?? textWidth(text, size, 600) + 28;
  const left = anchor === 'middle' ? x - width / 2 : x;
  return (
    <g opacity={opacity}>
      <rect x={left} y={y - h / 2} width={width} height={h} rx={10} fill="#101828" fillOpacity={0.92} stroke={color} strokeWidth={2} />
      <text x={left + 14} y={y + size * 0.36} fontSize={size} fontWeight={600} fontFamily={ui} fill={color}>
        {text}
      </text>
    </g>
  );
}

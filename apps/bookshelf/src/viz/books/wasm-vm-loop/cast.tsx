// The wasm-vm Proof Loop: the parts every chapter shares. The task card with its status chip, the blue Worker token,
// the amber Critic token with its magnifier, the teal tape of recorded instructions, the pale claim bubble, the green
// and red stamps, the grey "an example" tag, and the 760-cell queue.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ---------------------------------------------------------------------------------------------------------------
// Colours. Teal is the recording and the task, blue the worker, amber the critic, grey a claim, green right, red
// trouble. The same thing keeps its colour in every chapter.
// ---------------------------------------------------------------------------------------------------------------
export const INK = '#eef2f7';
export const DIM = '#a9b6c8';
export const TEAL = '#2cc3bb';
export const TEAL_HI = '#8ff0e8';
export const TEAL_DEEP = '#198a8a';
export const WORKER = '#4f8fe8';
export const CRITIC = '#e8a838';
export const CLAIM = '#b4bec9';
export const GOOD = '#3ccf7e';
export const BAD = '#f0565b';
export const SLATE = '#56657e';
export const HALO = '#060912';

export const STATUS_COLOR: Record<string, string> = {
  pending: '#8d9ab0',
  'in progress': WORKER,
  implemented: TEAL,
  verified: GOOD,
  refuted: BAD,
};

// ---------------------------------------------------------------------------------------------------------------
// Small helpers.
// ---------------------------------------------------------------------------------------------------------------
export type Pt = { x: number; y: number };
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, from one 0..1 channel */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread - 1) - i, 0, 1);
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const hash01 = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const typed = (s: string, u: number): string => {
  const a = Array.from(s);
  return a.slice(0, Math.round(clamp(u) * a.length)).join('');
};
export const monoW = (size: number, chars: number): number => size * 0.602 * chars;
export const uiW = (size: number, chars: number): number => size * 0.55 * chars;
const hex = (c: string): [number, number, number] => {
  const v = parseInt(c.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};
/** mix two #rrggbb colours */
export const mix = (a: string, b: string, u: number): string => {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  const k = clamp(u);
  const c = (x: number, y: number) => Math.round(x + (y - x) * k);
  return `rgb(${c(r1, r2)},${c(g1, g2)},${c(b1, b2)})`;
};
/** a point a fraction u of the way along a polyline */
export function along(path: Pt[], u: number): Pt {
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const l = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    lens.push(l);
    total += l;
  }
  let d = clamp(u) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] === 0 ? 0 : clamp(d / lens[i]);
      return { x: lerp(path[i].x, path[i + 1].x, k), y: lerp(path[i].y, path[i + 1].y, k) };
    }
    d -= lens[i];
  }
  return path[path.length - 1];
}
export const polyD = (path: Pt[]): string => path.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');

// ---------------------------------------------------------------------------------------------------------------
// Gradients. Each chapter renders <Defs id="wasm-vm-loop-N" /> once and passes the same id to the parts.
// ---------------------------------------------------------------------------------------------------------------
export function Defs({ id, children }: { id: string; children?: ReactNode }) {
  const glow = (name: string, c: string, o = 0.5) => (
    <radialGradient key={name} id={`${id}-glow-${name}`}>
      <stop offset="0" stopColor={c} stopOpacity={o} />
      <stop offset="0.45" stopColor={c} stopOpacity={o * 0.35} />
      <stop offset="1" stopColor={c} stopOpacity="0" />
    </radialGradient>
  );
  return (
    <defs>
      {glow('teal', TEAL, 0.45)}
      {glow('worker', WORKER, 0.5)}
      {glow('critic', CRITIC, 0.5)}
      {glow('good', GOOD, 0.55)}
      {glow('bad', BAD, 0.6)}
      {glow('claim', CLAIM, 0.3)}
      {glow('stage', '#1c3346', 0.55)}
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#1d4a55" />
        <stop offset="0.55" stopColor="#123540" />
        <stop offset="1" stopColor="#0c2530" />
      </linearGradient>
      <linearGradient id={`${id}-tape`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0f3a3d" />
        <stop offset="0.5" stopColor="#15524f" />
        <stop offset="1" stopColor="#0d3336" />
      </linearGradient>
      <radialGradient id={`${id}-worker`} cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#a9cbff" />
        <stop offset="0.45" stopColor={WORKER} />
        <stop offset="1" stopColor="#1f4e9c" />
      </radialGradient>
      <radialGradient id={`${id}-critic`} cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffe0a3" />
        <stop offset="0.45" stopColor={CRITIC} />
        <stop offset="1" stopColor="#8f5c12" />
      </radialGradient>
      <radialGradient id={`${id}-grey`} cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#dfe4ea" />
        <stop offset="0.45" stopColor="#8e98a6" />
        <stop offset="1" stopColor="#4a525e" />
      </radialGradient>
      <linearGradient id={`${id}-page`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#24303f" />
        <stop offset="1" stopColor="#161e2a" />
      </linearGradient>
      {children}
    </defs>
  );
}

/** A soft glow disc. */
export function Glow({ id, x, y, r, tone, opacity = 1 }: { id: string; x: number; y: number; r: number; tone: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-glow-${tone})`} opacity={opacity} />;
}

// ---------------------------------------------------------------------------------------------------------------
// Text with a dark halo, so it reads over anything.
// ---------------------------------------------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 30,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  italic = false,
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
  italic?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={mono ? MONO : FONT}
      fontSize={size}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      stroke={HALO}
      strokeWidth={Math.max(4, size * 0.18)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** A rounded pill with a word in it. */
export function Pill({
  x,
  y,
  text,
  color,
  size = 24,
  opacity = 1,
  filled = false,
  mono = false,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  size?: number;
  opacity?: number;
  filled?: boolean;
  mono?: boolean;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (opacity <= 0.01) return null;
  const w = (mono ? monoW(size, text.length) : uiW(size, text.length)) + size * 1.2;
  const h = size * 1.55;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'start' ? x : x - w;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={filled ? color : HALO} fillOpacity={filled ? 0.95 : 0.85} stroke={color} strokeWidth={2.5} />
      <text
        x={x0 + w / 2}
        y={y + size * 0.36}
        fontFamily={mono ? MONO : FONT}
        fontSize={size}
        fontWeight={700}
        fill={filled ? HALO : color}
        textAnchor="middle"
        letterSpacing={mono ? 0 : 0.5}
      >
        {text}
      </text>
    </g>
  );
}

/** The grey tag on anything that is an example rather than a measurement. */
export function ExampleTag({ x, y, text = 'AN EXAMPLE', opacity = 1, anchor = 'middle' }: { x: number; y: number; text?: string; opacity?: number; anchor?: 'start' | 'middle' | 'end' }) {
  if (opacity <= 0.01) return null;
  const size = 20;
  const w = uiW(size, text.length) + 26;
  const h = 32;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'start' ? x : x - w;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={7} fill="#1b2230" stroke="#7d8898" strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={x0 + w / 2} y={y + 7} fontFamily={FONT} fontSize={size} fontWeight={700} fill="#b9c2cf" textAnchor="middle" letterSpacing={1}>
        {text}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Marks.
// ---------------------------------------------------------------------------------------------------------------
export function Cross({ x, y, s = 30, color = BAD, opacity = 1, width = 7 }: { x: number; y: number; s?: number; color?: string; opacity?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  const d = `M${x - s},${y - s}L${x + s},${y + s}M${x + s},${y - s}L${x - s},${y + s}`;
  return (
    <g opacity={opacity}>
      <path d={d} stroke={HALO} strokeWidth={width + 6} strokeLinecap="round" />
      <path d={d} stroke={color} strokeWidth={width} strokeLinecap="round" />
    </g>
  );
}

export function Check({ x, y, s = 20, color = GOOD, opacity = 1, width = 6, u = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number; width?: number; u?: number }) {
  if (opacity <= 0.01) return null;
  const d = `M${x - s},${y}L${x - s * 0.3},${y + s * 0.7}L${x + s},${y - s * 0.75}`;
  return (
    <path d={d} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={opacity} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp(u)} />
  );
}

export function Lock({ x, y, s = 1, closed = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; closed?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const lift = (1 - clamp(closed)) * 10;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d={`M-11,${-4 - lift}V${-14 - lift}A11,11 0 0 1 11,${-14 - lift}V${-4 - lift}`} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
      <rect x={-17} y={-5} width={34} height={27} rx={5} fill={color} />
      <circle cx={0} cy={7} r={4} fill={HALO} />
    </g>
  );
}

/** The magnifier the critic carries. */
export function Magnifier({ x, y, r = 24, color = CRITIC, opacity = 1, rot = 0 }: { x: number; y: number; r?: number; color?: string; opacity?: number; rot?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
      <line x1={r * 0.7} y1={r * 0.7} x2={r * 1.75} y2={r * 1.75} stroke={HALO} strokeWidth={r * 0.5} strokeLinecap="round" />
      <line x1={r * 0.7} y1={r * 0.7} x2={r * 1.7} y2={r * 1.7} stroke={color} strokeWidth={r * 0.32} strokeLinecap="round" />
      <circle r={r} fill={color} fillOpacity={0.12} stroke={HALO} strokeWidth={r * 0.36} />
      <circle r={r} fill="none" stroke={color} strokeWidth={r * 0.2} />
      <path d={`M${-r * 0.55},${-r * 0.2}A${r * 0.6},${r * 0.6} 0 0 1 ${-r * 0.15},${-r * 0.58}`} stroke="#fff" strokeOpacity={0.6} strokeWidth={r * 0.1} fill="none" strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The Worker and the Critic: round tokens with a letter.
// ---------------------------------------------------------------------------------------------------------------
export function Token({
  id,
  x,
  y,
  kind,
  r = 34,
  opacity = 1,
  label,
  labelSize = 28,
  labelBelow = true,
  lens = true,
}: {
  id: string;
  x: number;
  y: number;
  kind: 'W' | 'C' | 'R';
  r?: number;
  opacity?: number;
  label?: string;
  labelSize?: number;
  labelBelow?: boolean;
  lens?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const tone = kind === 'W' ? 'worker' : kind === 'C' ? 'critic' : 'grey';
  const c = kind === 'W' ? WORKER : kind === 'C' ? CRITIC : '#a4adb9';
  return (
    <g opacity={opacity}>
      {kind !== 'R' && <circle cx={x} cy={y} r={r * 2.1} fill={`url(#${id}-glow-${tone})`} opacity={0.7} />}
      <ellipse cx={x} cy={y + r * 0.95} rx={r * 0.9} ry={r * 0.22} fill="#000" opacity={0.35} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-${tone})`} stroke={HALO} strokeWidth={3} />
      <circle cx={x} cy={y} r={r - 4} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={2} />
      <text x={x} y={y + r * 0.36} fontFamily={FONT} fontSize={r * 1.05} fontWeight={800} fill={HALO} textAnchor="middle">
        {kind}
      </text>
      {kind === 'C' && lens && <Magnifier x={x + r * 0.95} y={y - r * 0.75} r={r * 0.36} color="#ffe3ad" />}
      {label && (
        <Txt x={x} y={labelBelow ? y + r + labelSize + 6 : y - r - 14} size={labelSize} color={c} weight={700}>
          {label}
        </Txt>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The task card. (x, y) is its centre. Children are drawn in the card's own coordinates, centred on 0,0.
// ---------------------------------------------------------------------------------------------------------------
export function TaskCard({
  id,
  x,
  y,
  w = 300,
  h = 190,
  title = 'TASK',
  status,
  statusU = 1,
  opacity = 1,
  scale = 1,
  rot = 0,
  glow = 0,
  dim = 0,
  rim = TEAL,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  rim?: string;
  title?: string;
  status?: string;
  /** 0..1, how far the chip has popped in */
  statusU?: number;
  opacity?: number;
  scale?: number;
  rot?: number;
  glow?: number;
  dim?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const sc = status ? (STATUS_COLOR[status] ?? INK) : INK;
  const chipSize = 24;
  const chipW = status ? uiW(chipSize, status.length) + 30 : 0;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      {glow > 0.01 && <circle r={Math.max(w, h) * 0.85} fill={`url(#${id}-glow-teal)`} opacity={glow} />}
      <rect x={-w / 2 + 6} y={-h / 2 + 12} width={w} height={h} rx={18} fill="#000" opacity={0.4} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={18} fill={`url(#${id}-card)`} stroke={rim} strokeWidth={3.5} />
      <path d={`M${-w / 2 + 18},${-h / 2 + 2.5}H${w / 2 - 18}`} stroke={TEAL_HI} strokeOpacity={0.55} strokeWidth={2} />
      <text x={-w / 2 + 22} y={-h / 2 + 44} fontFamily={MONO} fontSize={26} fontWeight={700} fill={TEAL_HI} letterSpacing={1}>
        {title}
      </text>
      <g opacity={1 - dim * 0.75}>{children}</g>
      {status && statusU > 0.01 && (
        <g transform={`translate(${w / 2 - chipW / 2 - 18},${-h / 2}) scale(${0.6 + 0.4 * statusU})`} opacity={clamp(statusU * 2)}>
          <rect x={-chipW / 2} y={-19} width={chipW} height={38} rx={19} fill={sc} stroke={HALO} strokeWidth={3} />
          <text y={8} fontFamily={FONT} fontSize={chipSize} fontWeight={800} fill={HALO} textAnchor="middle">
            {status}
          </text>
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The tape: a film strip of numbered cells, one cell per instruction the emulated machine ran. (x, y) is its left
// end, centred vertically. `scroll` moves the cells left in cell widths; `reveal` 0..1 unrolls it from the left.
// ---------------------------------------------------------------------------------------------------------------
export function Tape({
  id,
  x,
  y,
  w,
  h = 90,
  cell = 46,
  scroll = 0,
  reveal = 1,
  ticks = 1,
  numbers = false,
  numberIf,
  firstNumber = 1,
  numberSize = 20,
  chipsEvery = 7,
  chips = 1,
  opacity = 1,
  glow = 0,
  dim = 0,
  mark,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h?: number;
  cell?: number;
  scroll?: number;
  reveal?: number;
  /** 0..1: how many cells have their tick filled in, from the left */
  ticks?: number;
  numbers?: boolean;
  /** which trace lines get their number written */
  numberIf?: (n: number) => boolean;
  firstNumber?: number;
  numberSize?: number;
  chipsEvery?: number;
  chips?: number;
  opacity?: number;
  glow?: number;
  dim?: number;
  /** draw extra marks over cell i (absolute index), given its centre */
  mark?: (i: number, cx: number, cy: number) => ReactNode;
}) {
  if (opacity <= 0.01 || reveal <= 0.001) return null;
  const clip = `${id}-tape-${Math.round(x)}-${Math.round(y)}`;
  const vis = w * clamp(reveal);
  const top = y - h / 2;
  const holeBand = h * 0.17;
  const first = Math.floor(scroll);
  const frac = scroll - first;
  const n = Math.ceil(w / cell) + 2;
  let seps = '';
  let tickD = '';
  const nums: ReactNode[] = [];
  const chipEls: ReactNode[] = [];
  const marks: ReactNode[] = [];
  for (let k = 0; k < n; k++) {
    const i = first + k;
    const cx0 = x + (k - frac) * cell;
    if (cx0 > x + vis + cell) break;
    seps += `M${cx0.toFixed(1)},${(top + holeBand).toFixed(1)}V${(top + h - holeBand).toFixed(1)}`;
    const cx = cx0 + cell / 2;
    const filled = (cx - x) / w <= ticks;
    if (filled && i >= 0) {
      const th = (h - holeBand * 2) * (0.22 + 0.5 * hash01(i * 3.1));
      tickD += `M${cx.toFixed(1)},${(y + th / 2).toFixed(1)}V${(y - th / 2).toFixed(1)}`;
    }
    if (numbers && i >= 0 && (!numberIf || numberIf(firstNumber + i)) && cx > x + cell * 0.55 && cx < x + vis - cell * 0.55) {
      nums.push(
        <text key={`n${i}`} x={cx} y={top + h - holeBand - 8} fontFamily={MONO} fontSize={numberSize} fontWeight={600} fill={TEAL_HI} fillOpacity={0.85} textAnchor="middle">
          {firstNumber + i}
        </text>,
      );
    }
    if (chipsEvery > 0 && i > 0 && i % chipsEvery === 0 && chips > 0.01) {
      chipEls.push(<rect key={`c${i}`} x={cx0 - 7} y={top - 9} width={14} height={18} rx={3} fill={TEAL_HI} stroke={HALO} strokeWidth={2} opacity={chips} />);
    }
    if (mark) marks.push(<g key={`m${i}`}>{mark(i, cx, y)}</g>);
  }
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={clip}>
          <rect x={x - 2} y={top - 30} width={vis + 4} height={h + 60} />
        </clipPath>
      </defs>
      {glow > 0.01 && <rect x={x - 20} y={top - 22} width={vis + 40} height={h + 44} rx={30} fill={TEAL} opacity={0.16 * glow} />}
      <g clipPath={`url(#${clip})`}>
        <rect x={x} y={top} width={w} height={h} rx={6} fill={`url(#${id}-tape)`} stroke={TEAL} strokeWidth={2.5} />
        <line x1={x} y1={top + holeBand / 2} x2={x + w} y2={top + holeBand / 2} stroke={HALO} strokeWidth={holeBand * 0.5} strokeDasharray={`${holeBand * 0.7} ${holeBand * 0.9}`} strokeDashoffset={frac * cell} />
        <line x1={x} y1={top + h - holeBand / 2} x2={x + w} y2={top + h - holeBand / 2} stroke={HALO} strokeWidth={holeBand * 0.5} strokeDasharray={`${holeBand * 0.7} ${holeBand * 0.9}`} strokeDashoffset={frac * cell} />
        <path d={seps} stroke={TEAL} strokeOpacity={0.45} strokeWidth={1.5} />
        <path d={tickD} stroke={TEAL_HI} strokeWidth={Math.max(3, cell * 0.14)} strokeLinecap="round" opacity={numbers ? 0.55 : 0.95} transform={numbers ? `translate(0,${-numberSize * 0.6})` : undefined} />
        {nums}
        {marks}
        {dim > 0.01 && <rect x={x} y={top} width={w} height={h} fill={HALO} opacity={dim * 0.7} />}
      </g>
      {chipEls}
    </g>
  );
}

/** A reel of tape seen from the side: a flange with three holes and the wound tape showing at its rim. */
export function Reel({ id, x, y, r = 46, spin = 0, opacity = 1 }: { id: string; x: number; y: number; r?: number; spin?: number; opacity?: number }) {
  if (opacity <= 0.01 || r < 1) return null;
  const holes = [0, 120, 240].map((a) => {
    const t = ((a + spin) * Math.PI) / 180;
    return { x: x + Math.cos(t) * r * 0.42, y: y + Math.sin(t) * r * 0.42 };
  });
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.5} fill={`url(#${id}-glow-teal)`} opacity={0.45} />
      <circle cx={x} cy={y} r={r} fill="#15524f" stroke={TEAL} strokeWidth={3} />
      <circle cx={x} cy={y} r={r * 0.86} fill="none" stroke={TEAL_HI} strokeOpacity={0.35} strokeWidth={1.5} />
      <circle cx={x} cy={y} r={r * 0.74} fill="#1d3b47" stroke={HALO} strokeWidth={2} />
      {holes.map((h, i) => (
        <circle key={i} cx={h.x} cy={h.y} r={r * 0.17} fill={HALO} />
      ))}
      <circle cx={x} cy={y} r={r * 0.12} fill={TEAL_HI} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The claim bubble: pale, hollow, floating. (x, y) is its centre; the tail points down-left unless told otherwise.
// ---------------------------------------------------------------------------------------------------------------
export function ClaimBubble({
  x,
  y,
  text,
  size = 34,
  opacity = 1,
  scale = 1,
  w,
  tail = 'left',
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  opacity?: number;
  scale?: number;
  w?: number;
  tail?: 'left' | 'right' | 'none';
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const bw = w ?? uiW(size, text.length) + size * 1.6;
  const bh = size * 2.1;
  const tx = tail === 'left' ? -bw * 0.28 : bw * 0.28;
  const tailD = tail === 'none' ? '' : `M${tx - 16},${bh / 2 - 2}L${tx - (tail === 'left' ? 26 : -26)},${bh / 2 + 30}L${tx + 16},${bh / 2 - 2}`;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={bh / 2} fill={CLAIM} fillOpacity={0.1} stroke={CLAIM} strokeWidth={3} strokeDasharray="10 6" />
      {tailD && <path d={tailD} fill={CLAIM} fillOpacity={0.1} stroke={CLAIM} strokeWidth={3} strokeLinejoin="round" />}
      <text y={size * 0.35} fontFamily={FONT} fontSize={size} fontWeight={600} fontStyle="italic" fill="#dfe5ec" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Stamps. `land` 0..1 drives the slam: it drops from big to its size and settles.
// ---------------------------------------------------------------------------------------------------------------
export function Stamp({
  x,
  y,
  kind,
  land = 1,
  size = 1,
  opacity = 1,
  text,
}: {
  x: number;
  y: number;
  kind: 'verified' | 'refuted' | 'plain';
  land?: number;
  size?: number;
  opacity?: number;
  text?: string;
}) {
  if (land <= 0.01 || opacity <= 0.01) return null;
  const u = clamp(land);
  const k = size * (1 + 1.4 * Math.pow(1 - u, 2));
  const o = opacity * clamp(u * 3);
  if (kind === 'verified') {
    return (
      <g transform={`translate(${x},${y}) rotate(-6) scale(${k})`} opacity={o}>
        <circle r={62} fill={HALO} fillOpacity={0.75} stroke={GOOD} strokeWidth={7} />
        <circle r={50} fill="none" stroke={GOOD} strokeWidth={2.5} />
        <path d="M-26,0L-8,19L28,-20" stroke={GOOD} strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {text && (
          <text y={96} fontFamily={FONT} fontSize={28} fontWeight={800} fill={GOOD} textAnchor="middle" letterSpacing={3} stroke={HALO} strokeWidth={5} paintOrder="stroke">
            {text}
          </text>
        )}
      </g>
    );
  }
  const label = text ?? 'REFUTED';
  const c = kind === 'refuted' ? BAD : INK;
  const fs = 40;
  const w = uiW(fs, label.length) * 1.12 + 50;
  return (
    <g transform={`translate(${x},${y}) rotate(-8) scale(${k})`} opacity={o}>
      <rect x={-w / 2} y={-38} width={w} height={76} rx={10} fill={HALO} fillOpacity={0.8} stroke={c} strokeWidth={6} />
      <rect x={-w / 2 + 8} y={-30} width={w - 16} height={60} rx={6} fill="none" stroke={c} strokeWidth={2} />
      <text y={14} fontFamily={FONT} fontSize={fs} fontWeight={900} fill={c} textAnchor="middle" letterSpacing={3}>
        {label}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The queue: 760 tasks, drawn 38 across by 20 down. `rank[i]` orders the cells for the 559 that are verified.
// ---------------------------------------------------------------------------------------------------------------
export const QUEUE_TOTAL = 760;
export const QUEUE_VERIFIED = 559;
export const QCOLS = 38;
export const QROWS = 20;
/** For each cell, its place in the order the verified ones light up (mostly early in the queue, not strictly). */
export const QUEUE_RANK: number[] = (() => {
  const idx = Array.from({ length: QUEUE_TOTAL }, (_, i) => i);
  const key = (i: number) => i + (hash01(i * 7.7) - 0.5) * 420;
  idx.sort((a, b) => key(a) - key(b));
  const rank = new Array<number>(QUEUE_TOTAL);
  idx.forEach((cell, r) => (rank[cell] = r));
  return rank;
})();

export interface GridGeom {
  x0: number;
  y0: number;
  pitch: number;
  size: number;
}
export const cellXY = (g: GridGeom, i: number): Pt => ({
  x: g.x0 + (i % QCOLS) * g.pitch + g.size / 2,
  y: g.y0 + Math.floor(i / QCOLS) * g.pitch + g.size / 2,
});

/** Path strings for the grid: each cell goes in the bucket `which(i)` names. */
export function gridPaths(g: GridGeom, which: (i: number) => number, buckets: number): string[] {
  const out = new Array<string>(buckets).fill('');
  const s = g.size;
  for (let i = 0; i < QUEUE_TOTAL; i++) {
    const b = which(i);
    if (b < 0) continue;
    const x = g.x0 + (i % QCOLS) * g.pitch;
    const y = g.y0 + Math.floor(i / QCOLS) * g.pitch;
    out[b] += `M${x.toFixed(1)},${y.toFixed(1)}h${s}v${s}h${-s}z`;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// A page of code: coloured bars for lines, used for diffs and task files.
// ---------------------------------------------------------------------------------------------------------------
export function CodeLines({
  x,
  y,
  w,
  lines,
  gap = 22,
  seed = 1,
  color = '#7f8ea6',
  opacity = 1,
  u = 1,
  thick = 8,
}: {
  x: number;
  y: number;
  w: number;
  lines: number;
  gap?: number;
  seed?: number;
  color?: string;
  opacity?: number;
  u?: number;
  thick?: number;
}) {
  if (opacity <= 0.01) return null;
  let d = '';
  for (let i = 0; i < lines; i++) {
    const p = stag(u, i, lines, 1);
    if (p <= 0) continue;
    const indent = Math.floor(hash01(seed * 31 + i) * 3) * 22;
    const len = (0.35 + 0.6 * hash01(seed * 17 + i * 3)) * (w - indent) * p;
    d += `M${x + indent},${y + i * gap}h${len.toFixed(1)}`;
  }
  return <path d={d} stroke={color} strokeWidth={thick} strokeLinecap="round" opacity={opacity} />;
}

/** A peg: one permanent artifact a verified task left in the gates. */
export function Peg({ x, y, h = 26, angle = 0, color = GOOD, opacity = 1 }: { x: number; y: number; h?: number; angle?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01 || h < 1) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${angle})`} opacity={opacity}>
      <rect x={-5} y={-h} width={10} height={h} rx={4} fill={color} stroke={HALO} strokeWidth={2} />
      <circle cy={-h} r={6} fill={mix(color, '#ffffff', 0.4)} stroke={HALO} strokeWidth={2} />
    </g>
  );
}

/** A ratchet gear. */
export function Gear({ x, y, r = 40, turn = 0, color = TEAL, opacity = 1 }: { x: number; y: number; r?: number; turn?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const teeth = 12;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / teeth * 0.7;
    const a2 = a0 + (Math.PI * 2) / teeth;
    const p = (a: number, rr: number) => `${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`;
    d += `${i ? 'L' : 'M'}${p(a0, r * 0.8)}L${p(a0, r)}L${p(a1, r * 0.8)}L${p(a2, r * 0.8)}`;
  }
  d += 'Z';
  return (
    <g transform={`translate(${x},${y}) rotate(${turn})`} opacity={opacity}>
      <path d={d} fill="#123b3e" stroke={color} strokeWidth={3} strokeLinejoin="round" />
      <circle r={r * 0.28} fill={color} />
    </g>
  );
}

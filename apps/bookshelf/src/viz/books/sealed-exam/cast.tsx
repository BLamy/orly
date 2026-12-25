// The Sealed Exam: the recurring cast — the score chart and its two lines (amber practice, pale-blue unseen), the
// agent (an amber triangle with a pencil tip), cards, the thick wall with its slot, and the sealed slate-blue box.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const AMBER = '#f0b35a';
export const AMBER_HI = '#ffd79a';
export const BLUE = '#8fb8ff';
export const SLATE = '#5b6b8c';
export const ROSE = '#fb7185';
export const GREEN = '#34d399';
export const INK = '#eef2f7';
export const DIM = '#8da2be';
export const FONT = colors.font.ui;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Item i of n, driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const typed = (s: string, u: number) => s.slice(0, Math.round(clamp(u) * s.length));

export const pathD = (pts: Pt[], close = false) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';

/** A smooth curve through control points (monotone in x), sampled densely. */
export function smoothPts(ctrl: Pt[], per = 14): Pt[] {
  const n = ctrl.length;
  if (n < 2) return ctrl.slice();
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(ctrl[i + 1][0] - ctrl[i][0]);
    m.push((ctrl[i + 1][1] - ctrl[i][1]) / (dx[i] || 1));
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  const out: Pt[] = [];
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = ctrl[i];
    const [, y1] = ctrl[i + 1];
    const h = dx[i];
    for (let k = 0; k < per; k++) {
      const s = k / per;
      const h00 = 2 * s ** 3 - 3 * s ** 2 + 1;
      const h10 = s ** 3 - 2 * s ** 2 + s;
      const h01 = -2 * s ** 3 + 3 * s ** 2;
      const h11 = s ** 3 - s ** 2;
      out.push([x0 + s * h, h00 * y0 + h10 * h * t[i] + h01 * y1 + h11 * h * t[i + 1]]);
    }
  }
  out.push(ctrl[n - 1]);
  return out;
}

/** A path measured once, so it can be cut at any fraction of its length. */
export interface Trace {
  pts: Pt[];
  cum: number[];
  len: number;
}
export function trace(pts: Pt[]): Trace {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
/** The first fraction u of a trace, and where its head is. */
export function cut(tr: Trace, u: number): { pts: Pt[]; head: Pt } {
  const L = clamp(u) * tr.len;
  if (L >= tr.len) return { pts: tr.pts, head: tr.pts[tr.pts.length - 1] };
  const out: Pt[] = [tr.pts[0]];
  let i = 1;
  while (i < tr.pts.length && tr.cum[i] <= L) out.push(tr.pts[i++]);
  if (i < tr.pts.length) {
    const a = tr.pts[i - 1];
    const b = tr.pts[i];
    const seg = tr.cum[i] - tr.cum[i - 1] || 1;
    const f = (L - tr.cum[i - 1]) / seg;
    out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
  }
  return { pts: out, head: out[out.length - 1] };
}
/** Fraction of the trace's length at which the path first reaches x. */
export function fracAtX(tr: Trace, x: number): number {
  for (let i = 1; i < tr.pts.length; i++) {
    if (tr.pts[i][0] >= x) {
      const a = tr.pts[i - 1];
      const b = tr.pts[i];
      const f = b[0] === a[0] ? 1 : (x - a[0]) / (b[0] - a[0]);
      return (tr.cum[i - 1] + f * (tr.cum[i] - tr.cum[i - 1])) / tr.len;
    }
  }
  return 1;
}
/** The point a fraction u of the way along. */
export const pointAt = (tr: Trace, u: number): Pt => cut(tr, u).head;

// ───────────────────────── the score chart ─────────────────────────

export interface ChartBox {
  x0: number;
  x1: number;
  /** y of the floor (score sMin) and of the top (score sMax) */
  yb: number;
  yt: number;
  hMax: number;
  sMin: number;
  sMax: number;
}
export const chartX = (c: ChartBox, h: number) => c.x0 + (h / c.hMax) * (c.x1 - c.x0);
export const chartY = (c: ChartBox, s: number) => c.yb - ((s - c.sMin) / (c.sMax - c.sMin)) * (c.yb - c.yt);

/** The big chart of chapter one: hours 0 to 7.4 (2.2 + 5.2), score 0.785 to 0.955 (room for ticks 0.80 to 0.95). */
export const BIG: ChartBox = { x0: 250, x1: 990, yb: 480, yt: 130, hMax: 7.4, sMin: 0.785, sMax: 0.955 };
/** The score axis stands just right of the chart's last hour. */
export const AXIS_X = BIG.x1 + 20;
export const AXIS_TICKS = [0.8, 0.85, 0.9, 0.95];

/** Gemini 4 Argon on the power-line task. Measured: 0.865 / 0.857 at 2.2 h, and 0.916 / 0.848 at the end.
 *  The path before 2.2 h and the nine steps after it are an illustration. */
export const GEM = {
  amberEarly: [
    [0, 0.815],
    [0.55, 0.829],
    [1.1, 0.84],
    [1.65, 0.853],
    [2.2, 0.865],
  ] as Pt[],
  blueEarly: [
    [0, 0.813],
    [0.55, 0.827],
    [1.1, 0.837],
    [1.65, 0.849],
    [2.2, 0.857],
  ] as Pt[],
  /** nine versions after 2.2 h; increments sum to 0.051 (0.865 → 0.916) */
  steps: [0.009, 0.004, 0.008, 0.003, 0.007, 0.005, 0.006, 0.004, 0.005],
  blueLate: [
    [2.2, 0.857],
    [3.4, 0.857],
    [4.7, 0.853],
    [6.1, 0.851],
    [7.4, 0.848],
  ] as Pt[],
};

/** The four traces of the Gemini pair, laid out in a chart box. */
export function geminiTraces(c: ChartBox) {
  const P = (p: Pt): Pt => [chartX(c, p[0]), chartY(c, p[1])];
  const amberEarly = smoothPts(GEM.amberEarly.map(P));
  const blueEarly = smoothPts(GEM.blueEarly.map(P));
  const stair: Pt[] = [P([2.2, 0.865])];
  const dots: Pt[] = [];
  let v = 0.865;
  GEM.steps.forEach((d, i) => {
    const h = 2.2 + ((i + 1) * 5.2) / 9;
    const hPrev = 2.2 + (i * 5.2) / 9;
    const mid = hPrev + (h - hPrev) * 0.62;
    stair.push(P([mid, v]));
    v += d;
    stair.push(P([mid, v]));
    stair.push(P([h, v]));
    dots.push(P([mid, v]));
  });
  const blueLate = smoothPts(GEM.blueLate.map(P));
  return {
    amberEarly: trace(amberEarly),
    blueEarly: trace(blueEarly),
    amberLate: trace(stair),
    blueLate: trace(blueLate),
    earlyDots: GEM.amberEarly.slice(1, -1).map(P),
    stepDots: dots,
    a22: P([2.2, 0.865]),
    b22: P([2.2, 0.857]),
    aEnd: P([7.4, 0.916]),
    bEnd: P([7.4, 0.848]),
  };
}
export type GemTraces = ReturnType<typeof geminiTraces>;

/** Claude Fable 5.2: two scores that stay close from the third version on and end at 0.892 and 0.883. The paper gives
 *  those two end values but not which is practice and which unseen, so the two lines are drawn alike (neutral grey,
 *  both solid) and carry no practice or unseen name. The per-version path is an example. */
export const FAB = {
  one: [
    [0, 0.815],
    [0.9, 0.84],
    [1.85, 0.852],
    [2.8, 0.861],
    [3.7, 0.869],
    [4.65, 0.874],
    [5.6, 0.879],
    [6.5, 0.886],
    [7.4, 0.892],
  ] as Pt[],
  two: [
    [0, 0.813],
    [0.9, 0.823],
    [1.85, 0.837],
    [2.8, 0.853],
    [3.7, 0.864],
    [4.65, 0.871],
    [5.6, 0.877],
    [6.5, 0.88],
    [7.4, 0.883],
  ] as Pt[],
};
export function fableTraces(c: ChartBox) {
  const P = (p: Pt): Pt => [chartX(c, p[0]), chartY(c, p[1])];
  return {
    one: trace(smoothPts(FAB.one.map(P))),
    two: trace(smoothPts(FAB.two.map(P))),
    oneDots: FAB.one.slice(1).map(P),
    endHi: P([7.4, 0.892]),
    endLo: P([7.4, 0.883]),
  };
}
/** the neutral colour of Claude Fable's two unnamed lines */
export const GREY = '#c3ccd9';

// ───────────────────────── drawing parts ─────────────────────────

/** A practice (solid amber) or unseen (dashed pale-blue) line, drawn up to fraction u, with a soft glow. */
export function ScoreLine({
  tr,
  u = 1,
  kind,
  width = 4,
  opacity = 1,
  glow = 1,
  color,
}: {
  tr: Trace;
  u?: number;
  kind: 'practice' | 'unseen';
  width?: number;
  opacity?: number;
  glow?: number;
  /** overrides the kind's colour (the kind still decides solid or dashed) */
  color?: string;
}) {
  if (u <= 0.001 || opacity <= 0.01) return null;
  const { pts } = cut(tr, u);
  const d = pathD(pts);
  const c = color ?? (kind === 'practice' ? AMBER : BLUE);
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={c} strokeWidth={width * 4.5} strokeOpacity={0.07 * glow} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={c} strokeWidth={width * 2.2} strokeOpacity={0.12 * glow} strokeLinecap="round" strokeLinejoin="round" />
      <path
        d={d}
        fill="none"
        stroke={c}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={kind === 'unseen' ? `${width * 3.2} ${width * 2.4}` : undefined}
      />
    </g>
  );
}

/** A score dot: filled amber for practice, hollow blue for unseen, with a halo. */
export function Dot({
  x,
  y,
  r = 7,
  kind,
  opacity = 1,
  halo = 0.6,
}: {
  x: number;
  y: number;
  r?: number;
  kind: 'practice' | 'unseen';
  opacity?: number;
  halo?: number;
}) {
  if (opacity <= 0.01 || r <= 0.1) return null;
  const c = kind === 'practice' ? AMBER : BLUE;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 3} fill={c} opacity={0.08 * halo} />
      <circle cx={x} cy={y} r={r * 1.8} fill={c} opacity={0.14 * halo} />
      {kind === 'practice' ? (
        <>
          <circle cx={x} cy={y} r={r} fill={c} />
          <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.38} fill={AMBER_HI} opacity={0.8} />
        </>
      ) : (
        <circle cx={x} cy={y} r={r} fill="#0b1020" stroke={c} strokeWidth={Math.max(2.5, r * 0.36)} />
      )}
    </g>
  );
}

export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'start',
  opacity = 1,
  weight = 600,
  mono = false,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
  mono?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      fontWeight={weight}
      fontFamily={mono ? colors.font.mono : FONT}
      letterSpacing={spacing}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {children}
    </text>
  );
}

/** A faint grid over a region. */
export function Grid({ x0, x1, y0, y1, step = 50, opacity = 1 }: { x0: number; x1: number; y0: number; y1: number; step?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let x = x0; x <= x1 + 0.5; x += step) xs.push(x);
  for (let y = y1; y >= y0 - 0.5; y -= step) ys.push(y);
  return (
    <g opacity={opacity} stroke="rgba(160, 180, 210, 0.11)" strokeWidth={1}>
      {xs.map((x) => (
        <line key={`x${x}`} x1={x} x2={x} y1={y0} y2={y1} />
      ))}
      {ys.map((y) => (
        <line key={`y${y}`} x1={x0} x2={x1} y1={y} y2={y} />
      ))}
    </g>
  );
}

/** The agent: an amber triangle whose bottom point is a pencil tip at (x, y). `rot` in degrees, `lift` raises it off
 *  the page, `gaze` turns its eye (degrees, 0 = right). */
export function Agent({
  x,
  y,
  s = 1,
  rot = -18,
  lift = 0,
  gaze = -40,
  opacity = 1,
  chip = 0,
  id,
}: {
  x: number;
  y: number;
  s?: number;
  rot?: number;
  lift?: number;
  gaze?: number;
  opacity?: number;
  /** 0..1: the model chip inside the body (the agent = the model + the program around it) */
  chip?: number;
  id: string;
}) {
  if (opacity <= 0.01 || s <= 0.01) return null;
  const g = (gaze * Math.PI) / 180;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s}) translate(0,${-lift})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffdca3" />
          <stop offset="0.55" stopColor={AMBER} />
          <stop offset="1" stopColor="#b9772a" />
        </linearGradient>
      </defs>
      <circle cx={0} cy={-34} r={44} fill={AMBER} opacity={0.07} />
      {/* wood and graphite */}
      <path d="M-9.5,-17 L9.5,-17 L0,0 Z" fill="#e9cf9f" />
      <path d="M-3.6,-6.5 L3.6,-6.5 L0,0 Z" fill="#2a2f3a" />
      {/* body */}
      <path d="M-27,-62 Q0,-68 27,-62 L10,-19 Q0,-15 -10,-19 Z" fill={`url(#${id}-body)`} stroke="#ffe4b8" strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M-24,-60 Q-2,-65 20,-61" fill="none" stroke="#fff3dc" strokeWidth={2} opacity={0.7} strokeLinecap="round" />
      {/* eye */}
      <circle cx={0} cy={-45} r={7.5} fill="#fff8ea" />
      <circle cx={Math.cos(g) * 3.2} cy={-45 + Math.sin(g) * 3.2} r={3.6} fill="#1b1f2a" />
      {chip > 0.01 && (
        <g opacity={clamp(chip)} transform={`translate(0,-27.5) scale(${0.5 + 0.5 * clamp(chip)})`}>
          {[-3, 0, 3].map((py) => (
            <g key={py}>
              <line x1={-9.5} x2={-6.5} y1={py} y2={py} stroke="#2a1d08" strokeWidth={1.3} />
              <line x1={6.5} x2={9.5} y1={py} y2={py} stroke="#2a1d08" strokeWidth={1.3} />
            </g>
          ))}
          <rect x={-6.5} y={-5} width={13} height={10} rx={1.6} fill="#1b1f2a" stroke="#fff3dc" strokeWidth={1} />
          <rect x={-2.6} y={-2} width={5.2} height={4} rx={0.6} fill={AMBER_HI} opacity={0.9} />
        </g>
      )}
    </g>
  );
}

/** A card: a rounded sheet with a few lines of marks on it. */
export function Card({
  x,
  y,
  w = 64,
  h = 84,
  rot = 0,
  color = INK,
  fill = '#151c2e',
  opacity = 1,
  glow = 0,
  marks = 4,
  s = 1,
  pattern = 'lines',
  dash = false,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  rot?: number;
  color?: string;
  fill?: string;
  opacity?: number;
  glow?: number;
  marks?: number;
  s?: number;
  /** 'lines' for practice-style marks; 'dots' for a card of the same kind with different contents */
  pattern?: 'lines' | 'dots';
  /** a dashed edge, for the unseen kind */
  dash?: boolean;
}) {
  if (opacity <= 0.01 || s <= 0.01) return null;
  const lines: ReactNode[] = [];
  if (pattern === 'dots') {
    const cols = 3;
    for (let i = 0; i < marks; i++) {
      const ly = -h / 2 + 16 + i * ((h - 30) / Math.max(1, marks - 1));
      for (let c = 0; c < cols; c++) {
        if ((i + c) % 2 === 1 && c === 1) continue;
        const lx = -w / 2 + 14 + c * ((w - 28) / (cols - 1));
        lines.push(<circle key={`${i}-${c}`} cx={lx} cy={ly} r={3.4} fill={color} opacity={0.65} />);
      }
    }
  }
  for (let i = 0; i < (pattern === 'lines' ? marks : 0); i++) {
    const ly = -h / 2 + 16 + i * ((h - 26) / Math.max(1, marks - 1 || 1));
    const lw = (w - 22) * (i % 3 === 1 ? 0.62 : i % 3 === 2 ? 0.8 : 1);
    lines.push(<line key={i} x1={-w / 2 + 11} x2={-w / 2 + 11 + lw} y1={ly} y2={ly} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.55} />);
  }
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={opacity}>
      {glow > 0 && <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} rx={16} fill={color} opacity={0.12 * glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill={fill} stroke={color} strokeWidth={2} strokeDasharray={dash ? '7 5' : undefined} />
      {lines}
    </g>
  );
}

/** The thick wall with a narrow slot, rising from the floor by `rise` (0..1). */
export function Wall({
  x,
  top,
  floor,
  w = 64,
  slotY,
  slotH = 30,
  rise = 1,
  glow = 0,
  id,
}: {
  x: number;
  top: number;
  floor: number;
  w?: number;
  slotY: number;
  slotH?: number;
  rise?: number;
  glow?: number;
  id: string;
}) {
  if (rise <= 0.005) return null;
  const t = lerp(floor, top, rise);
  const L = x - w / 2;
  const bricks: ReactNode[] = [];
  const bh = 26;
  for (let row = 0, y = floor - bh; y > top - bh; row++, y -= bh) {
    const off = row % 2 ? 0 : w / 2;
    for (let bx = -off; bx < w; bx += w) {
      const x0 = Math.max(0, bx);
      const x1 = Math.min(w, bx + w);
      if (x1 - x0 < 4) continue;
      bricks.push(
        <g key={`${row}-${bx}`}>
          <rect x={L + x0 + 1.5} y={y + 1.5} width={x1 - x0 - 3} height={bh - 3} rx={2} fill="#000" opacity={0.18} />
          <line x1={L + x0 + 3} x2={L + x1 - 3} y1={y + 2.5} y2={y + 2.5} stroke="#c4d0ea" strokeWidth={1} opacity={0.18} />
        </g>,
      );
    }
  }
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#56658a" />
          <stop offset="0.3" stopColor="#3a4762" />
          <stop offset="1" stopColor="#1c2333" />
        </linearGradient>
        <clipPath id={`${id}-wallclip`}>
          <rect x={L - 2} y={t} width={w + 4} height={Math.max(0, slotY - slotH / 2 - t)} />
          <rect x={L - 2} y={Math.max(t, slotY + slotH / 2)} width={w + 4} height={Math.max(0, floor - Math.max(t, slotY + slotH / 2))} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-wallclip)`}>
        <rect x={L} y={t} width={w} height={floor - t} fill={`url(#${id}-wall)`} />
        <g opacity={0.9}>{bricks}</g>
        <rect x={L} y={t} width={4} height={floor - t} fill="#7d8fb3" opacity={0.55} />
        <rect x={L} y={t} width={w} height={3} fill="#9fb0cf" opacity={0.6} />
      </g>
      {rise > 0.95 && (
        <g>
          <rect x={L} y={slotY - slotH / 2} width={w} height={slotH} fill="#05070d" />
          <rect x={L} y={slotY - slotH / 2} width={w} height={slotH} fill={AMBER} opacity={0.1 + 0.35 * glow} />
          <line x1={L} x2={L + w} y1={slotY - slotH / 2} y2={slotY - slotH / 2} stroke="#9fb0cf" strokeWidth={1.5} opacity={0.6} />
        </g>
      )}
    </g>
  );
}

/** The sealed box: a slate-blue block with a keyhole. (x, floor) is the middle of its base; `open` lifts the lid. */
export function SealedBox({
  x,
  floor,
  w = 250,
  h = 200,
  depth = 54,
  open = 0,
  glow = 0,
  opacity = 1,
  s = 1,
  id,
}: {
  x: number;
  floor: number;
  w?: number;
  h?: number;
  depth?: number;
  open?: number;
  glow?: number;
  opacity?: number;
  s?: number;
  id: string;
}) {
  if (opacity <= 0.01 || s <= 0.01) return null;
  const L = -w / 2;
  const T = -h;
  const dx = depth * 0.8;
  const dy = -depth * 0.55;
  return (
    <g transform={`translate(${x},${floor}) scale(${s})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7586a8" />
          <stop offset="1" stopColor="#3d4964" />
        </linearGradient>
        <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3a4660" />
          <stop offset="1" stopColor="#262f43" />
        </linearGradient>
        <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={BLUE} stopOpacity={0.16} />
          <stop offset="1" stopColor={BLUE} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-inner`} cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stopColor={BLUE} stopOpacity={0.9} />
          <stop offset="1" stopColor={BLUE} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={dx / 2} cy={4} rx={w * 0.72} ry={16} fill="#000" opacity={0.35} />
      {glow > 0 && <ellipse cx={dx / 2} cy={T / 2} rx={w * 1.05} ry={h * 1.0} fill={`url(#${id}-halo)`} opacity={glow} />}
      {/* side */}
      <path d={`M${L + w},${T} L${L + w + dx},${T + dy} L${L + w + dx},${dy} L${L + w},0 Z`} fill={`url(#${id}-side)`} />
      {/* opening glow, seen when the lid is up */}
      {open > 0.01 && (
        <g opacity={open}>
          <path d={`M${L},${T} L${L + dx},${T + dy} L${L + w + dx},${T + dy} L${L + w},${T} Z`} fill="#0b1222" />
          <ellipse cx={dx / 2} cy={T + dy / 2} rx={w * 0.6} ry={60} fill={`url(#${id}-inner)`} opacity={0.55} />
        </g>
      )}
      {/* front */}
      <rect x={L} y={T} width={w} height={h} fill={`url(#${id}-front)`} />
      <rect x={L} y={T} width={w} height={h} fill="none" stroke="#a9b8d6" strokeWidth={1.5} opacity={0.5} />
      <rect x={L + 14} y={T + 14} width={w - 28} height={h - 28} rx={4} fill="none" stroke="#a9b8d6" strokeWidth={1} opacity={0.22} />
      {/* keyhole */}
      <g transform={`translate(0,${T + h * 0.5})`}>
        <circle r={22} fill="#2a3349" stroke="#a9b8d6" strokeOpacity={0.4} />
        <circle cy={-5} r={7} fill="#070a12" />
        <path d="M-4.5,-2 L4.5,-2 L7,12 L-7,12 Z" fill="#070a12" />
      </g>
      {/* lid: hinged on its back edge, its front edge swings up and back */}
      {(() => {
        const bl: Pt = [L + dx - 6, T + dy];
        const br: Pt = [L + w + dx + 6, T + dy];
        const a = open * (Math.PI / 2) * 0.92;
        // closed, the front edge sits `depth` toward the viewer (down-left); open, it stands above the back edge
        const fx = -dx * Math.cos(a);
        const fy = -dy * Math.cos(a) - depth * 1.1 * Math.sin(a);
        const fl: Pt = [bl[0] + fx, bl[1] + fy];
        const fr: Pt = [br[0] + fx, br[1] + fy];
        const pts = [fl, fr, br, bl].map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        return (
          <g>
            <polygon points={pts} fill={open > 0.5 ? '#6f80a3' : '#8b9bbd'} />
            {open < 0.5 && <path d={`M${fl[0]},${fl[1]} L${fr[0]},${fr[1]} L${fr[0]},${fr[1] + 10} L${fl[0]},${fl[1] + 10} Z`} fill="#56647f" />}
            <line x1={fl[0]} x2={fr[0]} y1={fl[1]} y2={fr[1]} stroke="#d5def0" strokeWidth={1.5} opacity={0.7} />
          </g>
        );
      })()}
    </g>
  );
}

/** A soft round glow. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.06} />
      <circle cx={x} cy={y} r={r * 0.62} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.34} fill={color} opacity={0.12} />
    </g>
  );
}

/** A curly bracket from (x, y0) to (x, y1), bulging toward +x by `d`. `u` opens it from the middle. */
export function Brace({ x, y0, y1, d = 16, u = 1, color = INK, width = 3, opacity = 1 }: { x: number; y0: number; y1: number; d?: number; u?: number; color?: string; width?: number; opacity?: number }) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const m = (y0 + y1) / 2;
  const a = lerp(m, y0, u);
  const b = lerp(m, y1, u);
  const q = d * 0.5;
  const dd = `M${x},${a} Q${x + q},${a} ${x + q},${a + Math.min(14, (m - a) * 0.3)} L${x + q},${m - 8} Q${x + q},${m} ${x + d},${m} Q${x + q},${m} ${x + q},${m + 8} L${x + q},${b - Math.min(14, (b - m) * 0.3)} Q${x + q},${b} ${x},${b}`;
  return <path d={dd} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" opacity={opacity} />;
}

/** A score token: a glowing pale-blue disc (the hidden score). */
export function ScoreToken({ x, y, r = 22, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 2.4} fill={BLUE} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 1.5} fill={BLUE} opacity={0.14} />
      <circle cx={x} cy={y} r={r} fill="#0d1526" stroke={BLUE} strokeWidth={4} />
      <circle cx={x} cy={y} r={r * 0.45} fill={BLUE} />
    </g>
  );
}

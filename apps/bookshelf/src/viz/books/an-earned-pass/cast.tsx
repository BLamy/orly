// An Earned Pass: the recurring cast — the patient chart (cream paper, grey text rows, amber found lines, a dark
// flap, a dark cut-off half), the white answer slip, the teal PASS stamp, attempt dots, patient cards and labels.
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

export const CREAM = '#e8e2d0';
export const CREAM_HI = '#f6f1e3';
export const CREAM_LO = '#b7ae97';
export const INKBAR = '#7d7566';
export const TEAL = '#4fd1c5';
export const TEAL_HI = '#9ef0e8';
export const AMBER = '#ffb454';
export const AMBER_HI = '#ffd59a';
export const ROSE = '#fb7185';
export const INK = '#f1ede4';
export const DIM = '#a39d90';
export const NIGHT = '#141210';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Item i of n, all driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const pathD = (pts: Pt[], close = false) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';
/** A quadratic thread from a to b that sags by `bow`, cut to fraction u of its length. */
export function threadD(a: Pt, b: Pt, bow: number, u = 1): string {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const c: Pt = [mx - (dy / L) * bow, my + (dx / L) * bow];
  const n = 24;
  const k = Math.max(1, Math.round(n * clamp(u)));
  const pts: Pt[] = [];
  for (let i = 0; i <= k; i++) {
    const t = (i / n) * 1;
    const s = 1 - t;
    pts.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return pathD(pts);
}
/** The point a fraction t along the same thread. */
export function threadAt(a: Pt, b: Pt, bow: number, t: number): Pt {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const c: Pt = [mx - (dy / L) * bow, my + (dx / L) * bow];
  const s = 1 - t;
  return [s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]];
}

// ───────────────────────── the chart ─────────────────────────

export interface ChartBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const CHART: ChartBox = { x: 480, y: 52, w: 320, h: 458 };
export const ROWS = 15;
export const DECISIVE = 7;
/** rows the program read and found, in chapter one */
export const FOUND = [2, 4, 10];
export const rowY = (c: ChartBox, i: number) => c.y + 96 + i * 21;
export const rowX0 = (c: ChartBox) => c.x + 30;
export const rowX1 = (c: ChartBox) => c.x + c.w - 30;
/** the printed advice box at the foot */
export const adviceBox = (c: ChartBox) => ({ x: c.x + 30, y: c.y + c.h - 66, w: c.w - 60, h: 44 });

/** word widths for each row, as fractions of the row, repeatable */
const ROW_WORDS: number[][] = (() => {
  const r = mulberry32(2612);
  return Array.from({ length: ROWS }, (_, i) => {
    const words: number[] = [];
    const fill = i % 5 === 4 ? 0.55 + r() * 0.2 : 0.82 + r() * 0.18;
    let at = 0;
    while (at < fill) {
      const w = 0.07 + r() * 0.17;
      words.push(at, Math.min(w, fill - at));
      at += w + 0.03;
    }
    return words;
  });
})();
/** the advice phrase and the slip phrase: the same short shape */
export const ADVICE_WORDS: number[][] = [
  [0, 0.22, 0.26, 0.34, 0.64, 0.2],
  [0, 0.3, 0.34, 0.16],
];

export function RowBars({
  x0,
  x1,
  y,
  words,
  fill,
  opacity = 1,
  h = 7,
}: {
  x0: number;
  x1: number;
  y: number;
  words: number[];
  fill: string;
  opacity?: number;
  h?: number;
}) {
  const W = x1 - x0;
  const out: ReactNode[] = [];
  for (let k = 0; k < words.length; k += 2) {
    out.push(
      <rect key={k} x={x0 + words[k] * W} y={y - h / 2} width={Math.max(2, words[k + 1] * W)} height={h} rx={h / 2} fill={fill} />,
    );
  }
  return <g opacity={opacity}>{out}</g>;
}

export interface ChartProps {
  id: string;
  c?: ChartBox;
  /** 0..1 overall */
  show?: number;
  /** amber glow per row, 0..1 */
  lit?: number[];
  /** dark flap over the decisive row, 0 open .. 1 shut */
  flap?: number;
  /** rows from this index down are cut off; `dark` 0..1 how far dimmed */
  cutRow?: number;
  dark?: number;
  /** a bright line drawn across at y, 0..1 drawn */
  lineY?: number;
  line?: number;
  /** slow sheen phase */
  sheen?: number;
  /** printed advice brightness pulse 0..1 */
  adviceFlash?: number;
  /** show the advice box */
  advice?: number;
  /** a stack of record edges behind, 0..1 */
  stack?: number;
  children?: ReactNode;
}

/** The patient chart: a standing sheet of cream paper with rows of grey text. */
export function Chart({
  id,
  c = CHART,
  show = 1,
  lit = [],
  flap = 0,
  cutRow = ROWS,
  dark = 0,
  lineY,
  line = 0,
  sheen = 0,
  adviceFlash = 0,
  advice = 1,
  stack = 0,
  children,
}: ChartProps) {
  if (show <= 0) return null;
  const { x, y, w, h } = c;
  const x0 = rowX0(c);
  const x1 = rowX1(c);
  const sx = lerp(-w, w * 2, sheen % 1);
  const ab = adviceBox(c);
  const cutY = cutRow < ROWS ? rowY(c, cutRow) - 11 : y + h;
  const fy = rowY(c, DECISIVE);
  return (
    <g opacity={clamp(show)}>
      <defs>
        <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor={CREAM_HI} />
          <stop offset="0.6" stopColor={CREAM} />
          <stop offset="1" stopColor="#d4ccb6" />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2720" />
          <stop offset="1" stopColor="#1a1814" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x={x} y={y} width={w} height={h} rx={6} />
        </clipPath>
      </defs>
      {/* the records stacked behind */}
      {stack > 0 &&
        [5, 4, 3, 2, 1].map((k) => (
          <rect
            key={k}
            x={x + k * 9 * stack}
            y={y - k * 7 * stack}
            width={w}
            height={h}
            rx={6}
            fill={k % 2 ? '#cfc7b1' : '#bfb7a1'}
            stroke="#8c846f"
            strokeWidth={1}
            opacity={stack * (1 - k * 0.12)}
          />
        ))}
      {/* shadow and thickness */}
      <rect x={x + 14} y={y + 18} width={w} height={h} rx={8} fill="#000" opacity={0.28} />
      <rect x={x + 7} y={y + 9} width={w} height={h} rx={8} fill="#000" opacity={0.22} />
      <rect x={x + 5} y={y + 5} width={w} height={h} rx={6} fill={CREAM_LO} />
      <rect x={x} y={y} width={w} height={h} rx={6} fill={`url(#${id}-paper)`} />
      <g clipPath={`url(#${id}-clip)`}>
        {/* header: a name bar and a small round mark */}
        <circle cx={x + 46} cy={y + 46} r={16} fill="none" stroke={INKBAR} strokeWidth={3} opacity={0.6} />
        <rect x={x + 74} y={y + 34} width={w * 0.42} height={10} rx={5} fill={INKBAR} opacity={0.7} />
        <rect x={x + 74} y={y + 52} width={w * 0.26} height={7} rx={3.5} fill={INKBAR} opacity={0.45} />
        <line x1={x + 24} x2={x + w - 24} y1={y + 76} y2={y + 76} stroke={INKBAR} strokeWidth={1.5} opacity={0.35} />
        {/* rows */}
        {ROW_WORDS.map((words, i) => {
          const ry = rowY(c, i);
          const g = clamp(lit[i] ?? 0);
          return (
            <g key={i}>
              {g > 0 && (
                <>
                  <rect x={x0 - 12} y={ry - 10} width={x1 - x0 + 24} height={20} rx={10} fill={AMBER} opacity={0.22 * g} />
                  <rect x={x0 - 6} y={ry - 7} width={x1 - x0 + 12} height={14} rx={7} fill={AMBER} opacity={0.55 * g} />
                </>
              )}
              <RowBars x0={x0} x1={x1} y={ry} words={words} fill={g > 0.5 ? '#5a3a10' : INKBAR} opacity={0.55 + 0.35 * g} />
            </g>
          );
        })}
        {/* the printed advice */}
        {advice > 0 && (
          <g opacity={advice}>
            <rect x={ab.x - 8} y={ab.y - 6} width={ab.w + 16} height={ab.h + 12} rx={8} fill="#fffaf0" opacity={0.55 + 0.45 * adviceFlash} />
            <rect x={ab.x - 8} y={ab.y - 6} width={ab.w + 16} height={ab.h + 12} rx={8} fill="none" stroke={INKBAR} strokeWidth={1.5} opacity={0.5} />
            {ADVICE_WORDS.map((wd, k) => (
              <RowBars key={k} x0={ab.x + 10} x1={ab.x + 10 + PHRASE_W} y={ab.y + 12 + k * 20} words={wd} fill="#3a352c" h={9} opacity={0.85} />
            ))}
          </g>
        )}
        {/* the cut-off half: dimmed to near-black, its rows still faintly there */}
        {dark > 0 && (
          <g opacity={clamp(dark)}>
            <rect x={x} y={cutY} width={w} height={y + h - cutY} fill={`url(#${id}-dark)`} opacity={0.96} />
            {ROW_WORDS.map((words, i) =>
              i >= cutRow ? <RowBars key={i} x0={x0} x1={x1} y={rowY(c, i)} words={words} fill="#5a5345" opacity={0.55} /> : null,
            )}
            {ADVICE_WORDS.map((wd, k) => (
              <RowBars key={`a${k}`} x0={ab.x + 10} x1={ab.x + 10 + PHRASE_W} y={ab.y + 12 + k * 20} words={wd} fill="#4e483c" h={9} opacity={0.6} />
            ))}
          </g>
        )}
        {/* the sheen */}
        <rect x={x + sx - w * 0.5} y={y} width={w * 0.6} height={h} fill={`url(#${id}-sheen)`} opacity={0.7} />
      </g>
      {/* the flap: a dark tab hinged at its top edge */}
      {flap > 0 && (
        <g>
          <rect
            x={x0 - 16}
            y={fy - 14}
            width={x1 - x0 + 32}
            height={28 * clamp(flap)}
            rx={5}
            fill="#1d1a16"
            stroke="#3a352d"
            strokeWidth={1.5}
          />
          <rect x={x0 - 16} y={fy - 14} width={x1 - x0 + 32} height={4} rx={2} fill="#4a443a" opacity={clamp(flap)} />
        </g>
      )}
      {/* rim light */}
      <path d={`M${x + 6},${y + h - 2} L${x + 1},${y + 6} Q${x + 1},${y + 1} ${x + 6},${y + 1} L${x + w - 6},${y + 1}`} fill="none" stroke="#fff" strokeWidth={1.5} opacity={0.55} />
      {/* the cut line */}
      {lineY !== undefined && line > 0 && (
        <g>
          <line x1={x - 30} x2={lerp(x - 30, x + w + 30, clamp(line))} y1={lineY} y2={lineY} stroke="#fff6d8" strokeWidth={9} opacity={0.18} strokeLinecap="round" />
          <line x1={x - 30} x2={lerp(x - 30, x + w + 30, clamp(line))} y1={lineY} y2={lineY} stroke="#fff6d8" strokeWidth={3} strokeLinecap="round" />
        </g>
      )}
      {children}
    </g>
  );
}

// ───────────────────────── the answer slip ─────────────────────────

export const SLIP_W = 270;
export const SLIP_H = 84;
/** the phrase is drawn this wide on both the slip and the printed advice, so the two match */
export const PHRASE_W = 170;

/** The white answer slip, centred at (cx, cy). */
export function Slip({
  cx,
  cy,
  opacity = 1,
  glow = 0,
  rot = 0,
  scale = 1,
}: {
  cx: number;
  cy: number;
  opacity?: number;
  glow?: number;
  rot?: number;
  scale?: number;
}) {
  if (opacity <= 0) return null;
  const x = -SLIP_W / 2;
  const y = -SLIP_H / 2;
  return (
    <g transform={`translate(${cx},${cy}) rotate(${rot}) scale(${scale})`} opacity={clamp(opacity)}>
      {glow > 0 && <rect x={x - 12} y={y - 12} width={SLIP_W + 24} height={SLIP_H + 24} rx={14} fill="#fff" opacity={0.18 * glow} />}
      <rect x={x + 4} y={y + 6} width={SLIP_W} height={SLIP_H} rx={5} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={SLIP_W} height={SLIP_H} rx={5} fill="#ffffff" />
      <rect x={x} y={y} width={6} height={SLIP_H} rx={3} fill="#d9d4c8" />
      {ADVICE_WORDS.map((wd, k) => (
        <RowBars key={k} x0={x + 24} x1={x + 24 + PHRASE_W} y={y + 32 + k * 20} words={wd} fill="#3a352c" h={9} opacity={0.85} />
      ))}
    </g>
  );
}

// ───────────────────────── the stamp ─────────────────────────

/** The round teal PASS stamp. `ring` adds the thin outer ring of an earned pass; `strike` crosses it out. */
export function Stamp({
  cx,
  cy,
  r = 44,
  opacity = 1,
  scale = 1,
  ring = 0,
  strike = 0,
  machine = 0,
  crack = 0,
  rot = -12,
  ink = 1,
  turn = 0,
}: {
  cx: number;
  cy: number;
  r?: number;
  opacity?: number;
  scale?: number;
  ring?: number;
  strike?: number;
  /** 0..1 the outer ring shown as a machine's toothed outline */
  machine?: number;
  /** 0..1 a hairline crack drawn through the outer ring */
  crack?: number;
  rot?: number;
  /** 0..1 how solid the ink is */
  ink?: number;
  /** slow turn of the machine ring, degrees */
  turn?: number;
}) {
  if (opacity <= 0) return null;
  const R = r + 14;
  const teeth = 24;
  const gear: Pt[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2 + (turn * Math.PI) / 180;
    const rr = R + (i % 2 ? 0 : 5) * machine;
    gear.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  // crack: a jagged line through the ring at the lower right
  const ca = 0.6;
  const crackPts: Pt[] = [
    [Math.cos(ca) * (R - 12), Math.sin(ca) * (R - 12)],
    [Math.cos(ca + 0.05) * (R - 4), Math.sin(ca + 0.05) * (R - 4)],
    [Math.cos(ca - 0.03) * (R + 3), Math.sin(ca - 0.03) * (R + 3)],
    [Math.cos(ca + 0.06) * (R + 12), Math.sin(ca + 0.06) * (R + 12)],
  ];
  const ck = Math.max(1, Math.round(clamp(crack) * (crackPts.length - 1)));
  return (
    <g transform={`translate(${cx},${cy}) scale(${scale})`} opacity={clamp(opacity)}>
      <circle r={r + 8} fill={TEAL} opacity={0.12 * ink} />
      <g transform={`rotate(${rot})`}>
        <circle r={r} fill="none" stroke={TEAL} strokeWidth={5} opacity={ink} />
        <circle r={r - 8} fill="none" stroke={TEAL} strokeWidth={1.5} opacity={0.8 * ink} />
        <text
          y={r * 0.18}
          textAnchor="middle"
          fontFamily={FONT}
          fontWeight={800}
          fontSize={r * 0.56}
          letterSpacing={1}
          fill={TEAL}
          opacity={ink}
        >
          PASS
        </text>
      </g>
      {ring > 0 &&
        (machine > 0 ? (
          <path d={pathD(gear, true)} fill="none" stroke={TEAL} strokeWidth={2} opacity={clamp(ring)} strokeDasharray={machine > 0.5 ? '6 3' : undefined} />
        ) : (
          <circle r={R} fill="none" stroke={TEAL} strokeWidth={2} opacity={clamp(ring)} strokeDasharray={`${clamp(ring) * 2 * Math.PI * R} ${2 * Math.PI * R}`} transform="rotate(-90)" />
        ))}
      {crack > 0 && <path d={pathD(crackPts.slice(0, ck + 1))} fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />}
      {strike > 0 && (
        <line
          x1={-r - 16}
          y1={r * 0.55}
          x2={lerp(-r - 16, r + 16, clamp(strike))}
          y2={lerp(r * 0.55, -r * 0.55, clamp(strike))}
          stroke={ROSE}
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

// ───────────────────────── labels ─────────────────────────

export function Label({
  x,
  y,
  text,
  size = 30,
  color = INK,
  opacity = 1,
  anchor = 'start',
  weight = 600,
  mono = false,
  spacing = 0,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={mono ? MONO : FONT}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      opacity={clamp(opacity)}
      letterSpacing={spacing}
    >
      {text}
    </text>
  );
}

/** "an example": said once, small, the first time a made-up picture appears. */
export function Example({ x, y, opacity = 1, anchor = 'start' }: { x: number; y: number; opacity?: number; anchor?: 'start' | 'middle' | 'end' }) {
  return <Label x={x} y={y} text="an example" size={22} weight={500} color={DIM} opacity={opacity} anchor={anchor} />;
}

// ───────────────────────── the end of chapter one ─────────────────────────
// Chapter 1 ends on this frame and chapter 4 comes back to it: the chart, its sealed flap, the slip with the stamp
// inked on it, one question mark and "Right answer, right reason?".

export const END_C: ChartBox = { ...CHART, x: 400 };
/** where the chart group stands on the stage: translate, then scale */
export const END_POSE = { x: -100, y: 16, k: 1 };
const END_AB = adviceBox(END_C);
export const END_SLIP: Pt = [END_C.x + END_C.w + 60 + SLIP_W / 2, END_AB.y + END_AB.h / 2];
export const END_STAMP: Pt = [END_SLIP[0] + SLIP_W / 2 - 52, END_SLIP[1]];
export const END_Q = { x: 1100, y: 300, size: 210 };

/** The question mark and its words, on the stage (outside the chart's pose). */
export function EndQuestion({ q = 1, words1 = 1, words2 = 1, rise = 1 }: { q?: number; words1?: number; words2?: number; rise?: number }) {
  return (
    <g>
      <Question x={END_Q.x} y={END_Q.y + (1 - rise) * 50} size={lerp(150, END_Q.size, rise)} opacity={q} />
      <Label x={END_Q.x} y={430} text="Right answer," anchor="middle" size={32} opacity={words1} />
      <Label x={END_Q.x} y={472} text="right reason?" anchor="middle" size={32} opacity={words2} />
    </g>
  );
}

// ───────────────────────── the ledger strip ─────────────────────────
// Every question, reply and lookup the agent made, one row each (chapter 2, and again at the end of chapter 4).

export const LEDGER_KINDS = ['q', 'r', 'l', 'q', 'r', 'l'] as const;
export type LedgerKind = (typeof LEDGER_KINDS)[number];
const LEDGER_WORDS = [
  [0, 0.3, 0.34, 0.22],
  [0, 0.2, 0.24, 0.36, 0.64, 0.14],
  [0, 0.44, 0.48, 0.2],
  [0, 0.26, 0.3, 0.3],
  [0, 0.38, 0.42, 0.18],
  [0, 0.22, 0.26, 0.4],
];

export function LedgerIcon({ kind, x, y }: { kind: LedgerKind; x: number; y: number }) {
  if (kind === 'q')
    return (
      <text x={x} y={y + 9} textAnchor="middle" fontSize={26} fontWeight={800} fill={INK} fontFamily={FONT}>
        ?
      </text>
    );
  if (kind === 'r')
    return (
      <g>
        <rect x={x - 13} y={y - 10} width={26} height={17} rx={5} fill="none" stroke={INK} strokeWidth={2.5} />
        <path d={`M${x - 6},${y + 7} L${x - 9},${y + 13} L${x},${y + 7}`} fill={INK} />
      </g>
    );
  return (
    <g>
      <circle cx={x - 2} cy={y - 2} r={8} fill="none" stroke={INK} strokeWidth={2.5} />
      <line x1={x + 4} y1={y + 4} x2={x + 11} y2={y + 11} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
}

/** One ledger row, centred vertically on y. `lit` gives it an amber edge (the row tied to a found line). */
export function LedgerRow({ i, x, y, w, h = 40, opacity = 1, slide = 0, lit = 0, name }: { i: number; x: number; y: number; w: number; h?: number; opacity?: number; slide?: number; lit?: number; name?: string }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={clamp(opacity)} transform={`translate(${slide},0)`}>
      {lit > 0 && <rect x={x - 6} y={y - h / 2 - 6} width={w + 12} height={h + 12} rx={12} fill={AMBER} opacity={0.22 * lit} />}
      <rect x={x} y={y - h / 2} width={w} height={h} rx={8} fill="#2a2620" stroke={lit > 0.5 ? AMBER : CREAM} strokeOpacity={lit > 0.5 ? 0.9 : 0.4} strokeWidth={lit > 0.5 ? 2 : 1.2} />
      <LedgerIcon kind={LEDGER_KINDS[i % LEDGER_KINDS.length]} x={x + 24} y={y} />
      {name ? (
        <Label x={x + 50} y={y + 8} text={name} size={22} weight={500} color={CREAM} />
      ) : (
        <RowBars x0={x + 52} x1={x + w - 16} y={y} words={LEDGER_WORDS[i % LEDGER_WORDS.length]} fill={CREAM} opacity={0.6} h={8} />
      )}
    </g>
  );
}

// ───────────────────────── dust in the filing room ─────────────────────────

const MOTES = (() => {
  const r = mulberry32(318);
  return Array.from({ length: 34 }, () => ({ x: r() * 1280, y: r() * 600, s: 0.6 + r() * 1.6, v: 6 + r() * 14, ph: r() * 6.28 }));
})();
/** Slow drifting motes; `t` is seconds. */
export function Motes({ t, opacity = 1 }: { t: number; opacity?: number }) {
  return (
    <g opacity={opacity}>
      {MOTES.map((m, i) => {
        const y = ((m.y - t * m.v) % 620 + 620) % 620 + 20;
        const x = m.x + Math.sin(t * 0.25 + m.ph) * 18;
        return <circle key={i} cx={x} cy={y} r={m.s} fill={CREAM} opacity={0.12 + 0.1 * Math.sin(t * 0.4 + m.ph)} />;
      })}
    </g>
  );
}

/** A soft pool of light on the floor of the stage, behind the hero. */
export function Pool({ id, cx, cy, rx, ry, color = CREAM, opacity = 0.1 }: { id: string; cx: number; cy: number; rx: number; ry: number; color?: string; opacity?: number }) {
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-pool`}>
          <stop offset="0" stopColor={color} stopOpacity={opacity} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-pool)`} />
    </g>
  );
}

// ───────────────────────── attempt dots ─────────────────────────

export function Dot({ x, y, r = 9, amber = false, opacity = 1 }: { x: number; y: number; r?: number; amber?: boolean; opacity?: number }) {
  if (opacity <= 0) return null;
  const c = amber ? AMBER : '#ffffff';
  return (
    <g opacity={clamp(opacity)}>
      <circle cx={x} cy={y} r={r * 2.1} fill={c} opacity={0.12} />
      <circle cx={x} cy={y} r={r} fill={c} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#fff" opacity={0.7} />
    </g>
  );
}

// ───────────────────────── patient cards ─────────────────────────

export const CARD_W = 58;
export const CARD_H = 76;

/** A small patient card: a cream tile with a head-and-shoulders mark. `lit` turns it amber-edged and bright. */
export function PatientCard({
  x,
  y,
  lit = 0,
  opacity = 1,
  check = 0,
  dimmed = 0,
}: {
  x: number;
  y: number;
  lit?: number;
  opacity?: number;
  check?: number;
  dimmed?: number;
}) {
  if (opacity <= 0) return null;
  const fill = lit > 0.5 ? '#fff6e3' : '#cfc7b2';
  return (
    <g transform={`translate(${x},${y})`} opacity={clamp(opacity) * (1 - 0.6 * dimmed)}>
      {lit > 0 && <rect x={-CARD_W / 2 - 7} y={-CARD_H / 2 - 7} width={CARD_W + 14} height={CARD_H + 14} rx={11} fill={AMBER} opacity={0.3 * lit} />}
      <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={6} fill={fill} stroke={lit > 0.5 ? AMBER : '#8c846f'} strokeWidth={lit > 0.5 ? 3 : 1.2} />
      <circle cx={0} cy={-10} r={10} fill={lit > 0.5 ? '#5a3a10' : '#8c846f'} />
      <path d={`M-18,22 Q-18,4 0,4 Q18,4 18,22 Z`} fill={lit > 0.5 ? '#5a3a10' : '#8c846f'} />
      {check > 0 && (
        <g transform={`translate(${CARD_W / 2 - 2},${-CARD_H / 2 + 2})`} opacity={clamp(check)}>
          <circle r={14} fill={NIGHT} stroke={TEAL} strokeWidth={2.5} />
          <path d="M-6,0 L-1.5,5 L7,-5" fill="none" stroke={TEAL} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

/** A big question mark with a soft glow. */
export function Question({ x, y, size = 150, opacity = 1, color = INK }: { x: number; y: number; size?: number; opacity?: number; color?: string }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={clamp(opacity)}>
      <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={size} fill={color}>
        ?
      </text>
    </g>
  );
}

/** A teal check mark in a ring. */
export function Tick({ x, y, r = 16, opacity = 1, color = TEAL }: { x: number; y: number; r?: number; opacity?: number; color?: string }) {
  if (opacity <= 0) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={clamp(opacity)}>
      <circle r={r} fill={NIGHT} stroke={color} strokeWidth={2.5} />
      <path d={`M${-r * 0.42},0 L${-r * 0.1},${r * 0.34} L${r * 0.46},${-r * 0.34}`} fill="none" stroke={color} strokeWidth={r * 0.2} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

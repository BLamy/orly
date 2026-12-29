// Mechanistic Interpretability: the recurring cast.
// The plane is always the same dark round disc with a lit rim. Activation dots are always one size:
// grey until coloured, orange when the input has the hidden attribute, teal when it does not.
// Feature arrows f1–f5 keep their colours in every chapter. Green is always "right" (and the probe),
// rose is always "wrong". Head 1 is always amber, head 2 always violet.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ───────────────────────────────────────────────────────────────
export const INK = colors.TEXT;
export const SOFT = '#cdd6e2';
export const DIM = '#93a3b8';
export const GRIDLINE = '#3a4654';
export const DOT_GREY = '#9aa3ab';
export const ORANGE = '#f08a3c';
export const TEAL = '#1f9e9e';
export const TEAL_LIT = '#45c7c4';
export const PROBE = '#4ade80';
export const RIGHT = '#34d399';
export const WRONG = '#fb7185';
export const PLANTED = '#f1f5f9';
export const H1 = '#e8a33d';
export const H2 = '#9b7be8';
export const H2_LIT = '#b9a2f5';
export const TILE = '#2a3440';
/** f1 … f5 */
export const FCOL = ['#f08a3c', '#2bb3b3', '#5cc27a', '#e3c14f', '#e5626b'];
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
export const DEG = Math.PI / 180;

// ── text ──────────────────────────────────────────────────────────────────
/** Stage text with a dark halo, so it stays readable over dots and lines. */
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
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={family}
      opacity={opacity}
      stroke={halo ? '#070b14' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── the plane ─────────────────────────────────────────────────────────────
/** The round dark disc every chapter 1–3 picture lives in: shaded body, lit rim,
 *  a ring of tick marks that turns slowly (`spin`, degrees), and two axes at `axisAngle`. */
export function Plane({
  id,
  cx,
  cy,
  r,
  opacity = 1,
  spin = 0,
  axisAngle = 0,
  axisOpacity = 1,
  axisColor = '#56667c',
  grow = 1,
}: {
  id: string;
  cx: number;
  cy: number;
  r: number;
  opacity?: number;
  spin?: number;
  axisAngle?: number;
  axisOpacity?: number;
  axisColor?: string;
  /** 0..1 — the rim drawing itself in */
  grow?: number;
}) {
  if (opacity <= 0.001) return null;
  const circ = 2 * Math.PI * r;
  const ticks: ReactNode[] = [];
  for (let k = 0; k < 72; k++) {
    const a = (k * 5 + spin) * DEG;
    const long = k % 6 === 0;
    const r0 = r - (long ? 12 : 6);
    ticks.push(
      <line
        key={k}
        x1={cx + Math.cos(a) * r0}
        y1={cy + Math.sin(a) * r0}
        x2={cx + Math.cos(a) * (r - 2)}
        y2={cy + Math.sin(a) * (r - 2)}
        stroke={long ? '#7f93ad' : GRIDLINE}
        strokeWidth={long ? 2 : 1.2}
        opacity={long ? 0.7 : 0.8}
      />,
    );
  }
  const ca = Math.cos(axisAngle * DEG);
  const sa = Math.sin(axisAngle * DEG);
  const ax = r - 16;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-body`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#1b2c47" />
          <stop offset="60%" stopColor="#101a2e" />
          <stop offset="100%" stopColor="#0a1222" />
        </radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#bfe3ff" stopOpacity={0.75} />
          <stop offset="55%" stopColor="#5b7ea6" stopOpacity={0.35} />
          <stop offset="100%" stopColor="#2a3d58" stopOpacity={0.5} />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r + 22} fill="#2bb3b3" opacity={0.025 * grow} />
      <circle cx={cx} cy={cy} r={r + 11} fill="#2bb3b3" opacity={0.035 * grow} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-body)`} opacity={grow} />
      <circle cx={cx} cy={cy} r={r * 0.36} fill="none" stroke={GRIDLINE} strokeWidth={1} opacity={0.45 * grow} />
      <circle cx={cx} cy={cy} r={r * 0.68} fill="none" stroke={GRIDLINE} strokeWidth={1} opacity={0.45 * grow} />
      <g opacity={grow}>{ticks}</g>
      <g opacity={axisOpacity}>
        <line x1={cx - ca * ax} y1={cy - sa * ax} x2={cx + ca * ax} y2={cy + sa * ax} stroke={axisColor} strokeWidth={1.6} />
        <line x1={cx + sa * ax} y1={cy - ca * ax} x2={cx - sa * ax} y2={cy + ca * ax} stroke={axisColor} strokeWidth={1.6} />
      </g>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={`url(#${id}-rim)`}
        strokeWidth={2.5}
        strokeDasharray={`${circ * grow} ${circ}`}
        transform={`rotate(-90 ${cx} ${cy})`}
      />
    </g>
  );
}

// ── the feature arrow ─────────────────────────────────────────────────────
/** A thick arrow with a soft glow and a round tip. */
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  color,
  w = 7,
  opacity = 1,
  dash,
  tip = true,
  glow = true,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  w?: number;
  opacity?: number;
  dash?: string;
  tip?: boolean;
  glow?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      {glow && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w + 10} strokeLinecap="round" opacity={0.14} />}
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} />
      {tip && <circle cx={x2} cy={y2} r={w * 1.05 + 1.5} fill={color} />}
      {tip && <circle cx={x2 - w * 0.3} cy={y2 - w * 0.3} r={w * 0.38} fill="#ffffff" opacity={0.45} />}
    </g>
  );
}

// ── glyphs ────────────────────────────────────────────────────────────────
export function Check({ x, y, s = 1, color = RIGHT, opacity = 1, draw = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number; draw?: number }) {
  if (opacity <= 0.001) return null;
  const len = 44;
  return (
    <path
      d={`M ${x - 14 * s} ${y} L ${x - 4 * s} ${y + 11 * s} L ${x + 17 * s} ${y - 14 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={6 * Math.sqrt(s)}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={`${len * s * draw} ${len * s}`}
      opacity={opacity}
    />
  );
}

export function Cross({ x, y, s = 1, color = WRONG, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const d = 11 * s;
  return (
    <g stroke={color} strokeWidth={5 * Math.sqrt(s)} strokeLinecap="round" opacity={opacity}>
      <line x1={x - d} y1={y - d} x2={x + d} y2={y + d} />
      <line x1={x - d} y1={y + d} x2={x + d} y2={y - d} />
    </g>
  );
}

/** A round seal: a tick when proven, a question mark while open. */
export function Seal({
  x,
  y,
  r = 54,
  state,
  color,
  opacity = 1,
  pulse = 0,
}: {
  x: number;
  y: number;
  r?: number;
  state: 'yes' | 'open';
  color: string;
  opacity?: number;
  pulse?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r + 10 + pulse * 10} fill={color} opacity={0.08 + pulse * 0.08} />
      <circle cx={x} cy={y} r={r} fill="#0d1526" stroke={color} strokeWidth={4} strokeDasharray={state === 'open' ? '10 8' : undefined} />
      {state === 'yes' ? (
        <Check x={x} y={y + 2} s={r / 30} color={color} />
      ) : (
        <text x={x} y={y + r * 0.36} textAnchor="middle" fontSize={r * 1.05} fontWeight={800} fill={color} fontFamily={ui}>
          ?
        </text>
      )}
    </g>
  );
}

// ── the induction circuit (chapters 4 and 5) ──────────────────────────────
// A two-layer circuit, hand-wired: head 1 writes "the token before me" into a side
// channel, head 2 matches that note against the current token and copies what it finds.
// Every attention weight is a real softmax over scores of 8 (match) or 0.
export const LETTERS = ['C', 'H', 'A', 'K', 'F', 'B', 'J', 'D', 'G', 'E'];
export const V = 10;
export const TOKS: number[] = [...LETTERS.keys(), ...LETTERS.keys()];
export const L = TOKS.length;
const SHARP = 8;

const softmaxRow = (scores: number[]): number[] => {
  const mx = Math.max(...scores);
  const ex = scores.map((v) => Math.exp(v - mx));
  const sum = ex.reduce((a, b) => a + b, 0);
  return ex.map((v) => v / sum);
};

export interface CircuitRun {
  /** head 1 attention, L × L */
  A1: number[][];
  /** head 2 attention, L × L */
  A2: number[][];
  /** the token head 2 copies at each position (−1 when head 2 is knocked out) */
  pred: number[];
  /** right next-token predictions at positions 10..18 */
  ok: number;
  tot: number;
  /** per position 10..18: right? */
  right: boolean[];
}

export function runCircuit(ablatePrev: boolean, ablateInd: boolean): CircuitRun {
  const prev: number[][] = [];
  const A1: number[][] = [];
  for (let i = 0; i < L; i++) {
    if (i === 0) {
      prev.push(new Array(V).fill(0));
      A1.push(new Array(L).fill(0));
      continue;
    }
    const scores = Array.from({ length: L }, (_, j) => (j <= i ? (j === i - 1 ? SHARP : 0) : -1e9));
    const w = softmaxRow(scores);
    A1.push(w);
    const pv = new Array(V).fill(0);
    if (!ablatePrev) for (let j = 0; j <= i; j++) pv[TOKS[j]] += w[j];
    prev.push(pv);
  }
  const A2: number[][] = [];
  const pred: number[] = [];
  for (let i = 0; i < L; i++) {
    const scores = Array.from({ length: L }, (_, j) => (j <= i ? SHARP * prev[j][TOKS[i]] : -1e9));
    const w = softmaxRow(scores);
    A2.push(w);
    if (ablateInd) {
      pred.push(-1);
      continue;
    }
    const logits = new Array(V).fill(0);
    for (let j = 0; j <= i; j++) logits[TOKS[j]] += w[j];
    let am = 0;
    for (let k = 1; k < V; k++) if (logits[k] > logits[am]) am = k;
    // when every logit is equal there is no prediction at all
    const flat = logits.every((v) => Math.abs(v - logits[0]) < 1e-9);
    pred.push(flat ? -1 : am);
  }
  let ok = 0;
  let tot = 0;
  const right: boolean[] = [];
  for (let i = V; i < L - 1; i++) {
    tot++;
    const r = !ablateInd && pred[i] === TOKS[i + 1];
    right.push(r);
    if (r) ok++;
  }
  return { A1, A2, pred, ok, tot, right };
}

/** where head 2 puts most of its weight from position i */
export const argmaxRow = (row: number[]) => row.reduce((b, v, j) => (v > row[b] ? j : b), 0);

/** A token tile: a rounded square with one big letter. */
export function Tile({
  x,
  y,
  s,
  letter,
  opacity = 1,
  fill = TILE,
  stroke = '#4a5869',
  color = '#ffffff',
  glow,
}: {
  x: number;
  y: number;
  s: number;
  letter: string;
  opacity?: number;
  fill?: string;
  stroke?: string;
  color?: string;
  glow?: string;
}) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      {glow && <rect x={x - s / 2 - 6} y={y - s / 2 - 6} width={s + 12} height={s + 12} rx={s * 0.26} fill={glow} opacity={0.22} />}
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.2} fill={fill} stroke={stroke} strokeWidth={1.5} />
      <rect x={x - s / 2 + 3} y={y - s / 2 + 3} width={s - 6} height={s * 0.36} rx={s * 0.16} fill="#ffffff" opacity={0.05} />
      {letter && (
        <text x={x} y={y + s * 0.22} textAnchor="middle" fontSize={s * 0.6} fontWeight={700} fill={color} fontFamily={ui}>
          {letter}
        </text>
      )}
    </g>
  );
}

/** One sequence of letters, each at its own place: a row of tokens is one text, not twenty labels. */
export type RowLetter = { x: number; y: number; letter: string; color: string; alpha: number };
export function LetterRow({ items, size, weight = 700, opacity = 1 }: { items: RowLetter[]; size: number; weight?: number; opacity?: number }) {
  const shown = items.filter((it) => it.alpha > 0.001 && it.letter);
  if (opacity <= 0.001 || shown.length === 0) return null;
  return (
    <text textAnchor="middle" fontSize={size} fontWeight={weight} fontFamily={ui} opacity={opacity}>
      {shown.map((it, i) => (
        <tspan key={i} x={it.x} y={it.y} fill={it.color} fillOpacity={it.alpha}>
          {it.letter}
        </tspan>
      ))}
    </text>
  );
}

/** An arc from x1 back to x2 standing on baseline y, rising h. */
export const arcPath = (x1: number, x2: number, y: number, h: number) =>
  `M ${x1} ${y} C ${x1} ${y - h * 1.33}, ${x2} ${y - h * 1.33}, ${x2} ${y}`;

// ── the circuit's stage (chapters 4 and 5) ────────────────────────────────
// A label column on the left (x 40–175), then 20 tiles. Above the tiles: the prediction row,
// then head 2's arcs. Below the tiles: head 1's arcs, then the notes head 1 writes.
export const ROW = {
  x0: 200,
  pitch: 52,
  tile: 44,
  ty: 360, // tile centre
  predY: 292, // prediction slot centre (above tile i+1)
  arc2Y: 266, // where head 2's arcs stand
  noteY: 458, // note chip centre
};
export const TX = (i: number) => ROW.x0 + i * ROW.pitch;

/** head 1: from the bottom of tile i−1 down into the note under tile i */
export const h1Path = (i: number) => {
  const a = TX(i - 1);
  const b = TX(i);
  const y0 = ROW.ty + ROW.tile / 2 + 3;
  const y1 = ROW.noteY - 17;
  return `M ${a} ${y0} C ${a} ${y0 + 34}, ${b} ${y1 - 30}, ${b} ${y1}`;
};
/** head 2: from the query's column back to position j, standing above the prediction row */
export const h2Path = (q: number, j: number) => {
  const h = 40 + Math.abs(q - j) * 11;
  return arcPath(TX(q), TX(j), ROW.arc2Y, h);
};

/** one band label in the left column */
export function HeadLabel({ y, name, sub, color, opacity = 1, crossed = 0 }: { y: number; name: string; sub: string; color: string; opacity?: number; crossed?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={40} y={y - 30} width={6} height={60} rx={3} fill={color} />
      <Txt x={56} y={y - 4} size={28} color={color} weight={700}>{name}</Txt>
      <Txt x={56} y={y + 24} size={20} color={SOFT} weight={500}>{sub}</Txt>
      {crossed > 0 && <line x1={50} y1={y - 12} x2={50 + 104 * crossed} y2={y - 12} stroke={WRONG} strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
}

/** a prediction slot above tile `pos`: dashed until filled, green when the tile under it matches */
export function PredSlot({ pos, letter, state, opacity = 1, fill = 1 }: { pos: number; letter: string; state: 'open' | 'right' | 'wrong'; opacity?: number; fill?: number }) {
  if (opacity <= 0.001) return null;
  const s = ROW.tile;
  const x = TX(pos);
  const y = ROW.predY;
  const col = state === 'right' ? RIGHT : state === 'wrong' ? WRONG : H2_LIT;
  return (
    <g opacity={opacity}>
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.2} fill={state === 'open' ? 'none' : col} fillOpacity={0.16} stroke={col} strokeWidth={2.2} strokeDasharray={state === 'open' ? '5 4' : undefined} />
      {letter && (
        <text x={x} y={y + s * 0.22} textAnchor="middle" fontSize={s * 0.6} fontWeight={700} fill={col} fontFamily={ui} opacity={fill}>
          {letter}
        </text>
      )}
    </g>
  );
}

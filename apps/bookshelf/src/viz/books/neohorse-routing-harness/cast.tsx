// The Routing Harness: the recurring cast. The turn (an amber capsule), the tier rungs C0..C3 (green, blue, amber,
// violet), the tape (square cells: reasoning violet, tool call amber, result green, retry red, answer blue), verdict
// chips (PASS green, WARN yellow, FAIL red, NOT EVALUATED grey dashed), training cards (coloured by routing score) and
// the student (blue) / teacher (violet) bars.
import type { ReactNode } from 'react';
import { interpolateHcl, rgb } from 'd3';
import { colors, ease, mulberry32 } from '../../core';
import type { ChannelRef, Timeline } from '../../core';

// ── palette ──
export const AMBER = '#e07b1a';
export const AMBER_LIT = '#ffb05a';
export const C0 = '#3fb97a';
export const C1 = '#4aa3ff';
export const C2 = '#e07b1a';
export const C3 = '#9a7bff';
export const TIERS = [C0, C1, C2, C3] as const;
export const TIER_LIT = ['#8ee6b4', '#a9d3ff', '#ffc27a', '#c9b8ff'] as const;
export const RIGHT = '#3fb97a';
export const WRONG = '#f0605a';
export const YELLOW = '#f2c94c';
export const GREY = '#6b7688';
export const STUDENT = '#4aa3ff';
export const TEACHER = '#9a7bff';
export const INK = colors.TEXT;
export const SOFT = '#c3cbd8';
export const DIM = '#8592a6';
export const DARK_INK = '#12151c';
export const HALO = 'var(--bp-bg, #0a0e1a)';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── helpers ──
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 over u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** 0, up to 1 at `on`, (optionally) back to 0 at `off`. */
export function vis(tl: Timeline, name: string, on: number, off?: number, din = 0.5, dout = 0.5): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at: on, dur: din, ease: ease.enter });
  if (off !== undefined) tl.tween(ch, 0, { at: off, dur: dout, ease: ease.move });
  return ch;
}
/** A 0..1 progress that runs once, from `at` over `dur`. */
export function run(tl: Timeline, name: string, at: number, dur: number, e = ease.move): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at, dur, ease: e });
  return ch;
}

// ── text ──
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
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
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  font?: string;
  halo?: boolean;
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
      fontWeight={weight}
      fontFamily={font}
      opacity={opacity}
      dominantBaseline="central"
      letterSpacing={spacing}
      stroke={halo ? HALO : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── gradients ──
export type Kind = 'reasoning' | 'tool' | 'result' | 'retry' | 'answer' | 'request' | 'end' | 'prompt' | 'blank';
export const KIND_COLOR: Record<Kind, string> = {
  reasoning: '#9a7bff',
  tool: '#e07b1a',
  result: '#3fb97a',
  retry: '#f0605a',
  answer: '#4aa3ff',
  request: '#c9d3e0',
  end: '#7a8596',
  prompt: '#5b6678',
  blank: '#2a3140',
};
export const KIND_WORD: Record<Kind, string> = {
  reasoning: 'reasoning',
  tool: 'tool call',
  result: 'result',
  retry: 'retry',
  answer: 'answer',
  request: 'request',
  end: 'end',
  prompt: 'prompt',
  blank: '',
};

const lighten = (c: string, u: number) => mix(c, '#ffffff', u);
const darken = (c: string, u: number) => mix(c, '#000000', u);

/** All the cast's gradients, once per chapter, ids prefixed with the chapter's uid. */
export function CastDefs({ uid }: { uid: string }) {
  const glow = (id: string, c: string, a = 0.55) => (
    <radialGradient id={`${uid}-${id}`} key={id}>
      <stop offset="0" stopColor={c} stopOpacity={a} />
      <stop offset="0.45" stopColor={c} stopOpacity={a * 0.3} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  );
  const shade = (id: string, c: string) => (
    <linearGradient id={`${uid}-${id}`} key={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={lighten(c, 0.28)} />
      <stop offset="0.5" stopColor={c} />
      <stop offset="1" stopColor={darken(c, 0.32)} />
    </linearGradient>
  );
  const kinds = Object.keys(KIND_COLOR) as Kind[];
  return (
    <defs>
      {glow('glow-amber', AMBER, 0.6)}
      {glow('glow-white', '#ffffff', 0.35)}
      {glow('glow-blue', STUDENT, 0.5)}
      {glow('glow-violet', TEACHER, 0.5)}
      {glow('glow-green', RIGHT, 0.5)}
      {glow('glow-red', WRONG, 0.5)}
      {kinds.map((k) => shade(`k-${k}`, KIND_COLOR[k]))}
      {TIERS.map((c, i) => shade(`t-${i}`, c))}
      {shade('amber', AMBER)}
      {shade('grey', '#56606f')}
      {shade('yellow', YELLOW)}
      <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1b2230" stopOpacity={0.9} />
        <stop offset="1" stopColor="#0e131c" stopOpacity={0.9} />
      </linearGradient>
      <linearGradient id={`${uid}-ramp`} x1="0" y1="0" x2="1" y2="0">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <stop key={i} offset={i / 6} stopColor={scoreColor(i / 2)} />
        ))}
      </linearGradient>
    </defs>
  );
}

/** Soft round glow. */
export function Glow({ uid, x, y, r, tone = 'amber', opacity = 1 }: { uid: string; x: number; y: number; r: number; tone?: 'amber' | 'white' | 'blue' | 'violet' | 'green' | 'red'; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <ellipse cx={x} cy={y} rx={r} ry={r * 0.75} fill={`url(#${uid}-glow-${tone})`} opacity={opacity} />;
}

// ── the turn ──
export function Capsule({
  uid,
  x,
  y,
  w = 170,
  h = 84,
  label,
  label2,
  mix2 = 0,
  opacity = 1,
  glow = 1,
  size = 24,
}: {
  uid: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  label?: string;
  label2?: string;
  mix2?: number;
  opacity?: number;
  glow?: number;
  size?: number;
}) {
  if (opacity <= 0.01) return null;
  const r = h / 2;
  return (
    <g opacity={opacity}>
      <Glow uid={uid} x={x} y={y} r={w * 0.85} opacity={0.75 * glow} />
      <rect x={x - w / 2} y={y - h / 2 + 5} width={w} height={h} rx={r} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill={`url(#${uid}-amber)`} stroke={AMBER_LIT} strokeWidth={3} />
      <rect x={x - w / 2 + r * 0.5} y={y - h / 2 + 5} width={w - r} height={h * 0.22} rx={h * 0.11} fill="#fff" opacity={0.22} />
      {label && (
        <Txt x={x} y={y + 1} size={size} color={DARK_INK} weight={750} halo={false} opacity={1 - mix2}>
          {label}
        </Txt>
      )}
      {label2 && (
        <Txt x={x} y={y + 1} size={size} color={DARK_INK} weight={750} halo={false} opacity={mix2}>
          {label2}
        </Txt>
      )}
    </g>
  );
}

// ── a tape cell ──
export function Cell({
  uid,
  x,
  y,
  w,
  h,
  kind,
  word,
  wordSize = 20,
  opacity = 1,
  grey = 0,
  lit = 0,
  marks = true,
  outline,
  dashed = false,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: Kind;
  word?: string;
  wordSize?: number;
  opacity?: number;
  grey?: number;
  lit?: number;
  marks?: boolean;
  outline?: string;
  dashed?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const base = KIND_COLOR[kind];
  const rx = Math.min(10, h * 0.18);
  const fill = grey > 0.5 ? `url(#${uid}-grey)` : `url(#${uid}-k-${kind})`;
  const rim = outline ?? lighten(base, 0.45);
  const n = Math.max(1, Math.floor((h - 18) / 9));
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={rx + 4} fill="none" stroke="#fff" strokeWidth={2.5} opacity={lit} />}
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={grey > 0.5 ? '#8a93a3' : rim} strokeWidth={2} strokeDasharray={dashed ? '6 5' : undefined} />
      {grey > 0.01 && grey <= 0.5 && <rect x={x} y={y} width={w} height={h} rx={rx} fill="#56606f" opacity={grey * 2} />}
      <rect x={x + 4} y={y + 3} width={w - 8} height={Math.max(2, h * 0.16)} rx={3} fill="#fff" opacity={0.2} />
      {marks &&
        !word &&
        Array.from({ length: n }, (_, i) => (
          <rect key={i} x={x + w * 0.16} y={y + 12 + i * 9} width={w * (0.68 - ((i * 37) % 5) * 0.08)} height={3} rx={1.5} fill={DARK_INK} opacity={0.28} />
        ))}
      {word && (
        <Txt x={x + w / 2} y={y + h / 2 + 1} size={wordSize} color={DARK_INK} weight={750} halo={false}>
          {word}
        </Txt>
      )}
    </g>
  );
}

// ── verdict chip ──
export type Verdict = 'PASS' | 'WARN' | 'FAIL' | 'NOT EVALUATED';
export const VERDICT_COLOR: Record<Verdict, string> = { PASS: RIGHT, WARN: YELLOW, FAIL: WRONG, 'NOT EVALUATED': GREY };
export const chipWidth = (v: Verdict, size = 22) => (v === 'NOT EVALUATED' ? size * 9.6 : size * 4.3);
export function Chip({ x, y, v, size = 22, opacity = 1, anchor = 'middle', tint = 0 }: { x: number; y: number; v: Verdict; size?: number; opacity?: number; anchor?: 'start' | 'middle' | 'end'; tint?: number }) {
  if (opacity <= 0.01) return null;
  const w = chipWidth(v, size);
  const h = size * 1.7;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  const c = VERDICT_COLOR[v];
  const grey = v === 'NOT EVALUATED';
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={grey ? '#1d2330' : c} stroke={grey ? '#a3adbd' : lighten(c, 0.4)} strokeWidth={2.5} strokeDasharray={grey ? '7 5' : undefined} />
      {grey && tint > 0.01 && <rect x={x0} y={y - h / 2} width={w * tint} height={h} rx={h / 2} fill={RIGHT} opacity={0.75} />}
      <Txt x={x0 + w / 2} y={y + 1} size={size} color={grey ? '#d5dbe5' : DARK_INK} weight={800} halo={false} spacing={1}>
        {v}
      </Txt>
    </g>
  );
}

// ── tier rung geometry ──
export const RUNG_H = [0.34, 0.56, 0.78, 1] as const;

// ── training cards (chapters 3 and 4) ──
/** Routing score 0..3 → colour on the C0..C3 ramp. */
const demandRamp = interpolateHcl('#a3e6c2', '#7650f2');
export function scoreColor(s: number) {
  return rgb(demandRamp(Math.max(0, Math.min(3, s)) / 3)).formatHex();
}
export interface DeckCard {
  id: number;
  score: number; // soft routing score, 0..3 (made-up)
}
const rnd = mulberry32(4207);
/** Twenty-four made-up training cards with soft routing scores spread from 0.2 to 2.9, shuffled. */
const SCORES = Array.from({ length: 24 }, (_, i) => Math.round((0.2 + (2.7 * i) / 23) * 10) / 10);
for (let i = SCORES.length - 1; i > 0; i--) {
  const j = Math.floor(rnd() * (i + 1));
  [SCORES[i], SCORES[j]] = [SCORES[j], SCORES[i]];
}
export const DECK: DeckCard[] = SCORES.map((score, id) => ({ id, score }));
// The two cards the voice works through: card A (scores 0.1, 0.2, 0.5, 0.2 → soft 1.8) and card B (→ 2.3).
DECK[0].score = 1.8;
DECK[1].score = 2.3;
/** Card ids by score, lowest first. */
export const BY_SCORE = [...DECK].sort((a, b) => a.score - b.score || a.id - b.id).map((c) => c.id);

/** A training card: a rounded slab coloured by its score, with a few answer lines. */
export function TrainCard({
  x,
  y,
  w,
  h,
  score,
  opacity = 1,
  rot = 0,
  lit = 0,
  tag,
  tagSize = 20,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  score: number;
  opacity?: number;
  rot?: number;
  lit?: number;
  tag?: string;
  tagSize?: number;
}) {
  if (opacity <= 0.01) return null;
  const c = scoreColor(score);
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 3} y={-h + 4} width={w} height={h} rx={Math.min(8, w * 0.18)} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h} width={w} height={h} rx={Math.min(8, w * 0.18)} fill={darken(c, 0.15)} stroke={lit > 0.01 ? mix(lighten(c, 0.45), '#ffffff', lit) : lighten(c, 0.45)} strokeWidth={lit > 0.01 ? 2 + 2 * lit : 1.6} />
      <rect x={-w / 2 + 3} y={-h + 3} width={w - 6} height={Math.max(3, h * 0.12)} rx={3} fill="#fff" opacity={0.22} />
      {tag && (
        <Txt x={0} y={-h - tagSize * 0.8} size={tagSize} color={INK} weight={700}>
          {tag}
        </Txt>
      )}
    </g>
  );
}

/** A flat arrow head at (x, y) pointing along angle a (radians). */
export function Head({ x, y, a, s = 12, color = INK, opacity = 1 }: { x: number; y: number; a: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const p = (r: number, d: number) => `${x + Math.cos(a + r) * d},${y + Math.sin(a + r) * d}`;
  return <polygon points={`${x},${y} ${p(Math.PI - 0.45, s)} ${p(Math.PI + 0.45, s)}`} fill={color} opacity={opacity} />;
}

/** A red line struck through a box. */
export function Strike({ x0, y0, x1, y1, u, color = WRONG, width = 6 }: { x0: number; y0: number; x1: number; y1: number; u: number; color?: string; width?: number }) {
  if (u <= 0.01) return null;
  return <line x1={x0} y1={y0} x2={lerp(x0, x1, u)} y2={lerp(y0, y1, u)} stroke={color} strokeWidth={width} strokeLinecap="round" />;
}

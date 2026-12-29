// The Electric Forest Loop: the recurring cast. The claim card ("it works", magenta-edged, light), the recording
// tape (a teal film strip with two rows, browser frames above and the event log below, that pins stick into), the
// builder (blue, round, hammer), the critic (red, angular, magnifier), the skeptic (small amber) and the progress
// judge (small violet), the diff page, the attempt pips, and the small helpers every chapter uses.
import type { ReactNode } from 'react';
import { colors, ease, mulberry32 } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const INK = '#eef2f8';
export const SOFT = '#c3cedd';
export const DIM = '#8da2be';
export const FAINT = '#4b5670';
export const MAG = '#b0277a'; // the claim
export const MAG_HI = '#e2509c';
export const MAG_T = '#f38bc2'; // magenta, for words
export const TEAL = '#2dd4bf'; // evidence, the tape
export const TEAL_D = '#0f766e';
export const TEAL_T = '#5eead4';
export const BLUE = '#3b82f6'; // builder
export const BLUE_T = '#93c5fd';
export const RED = '#ef4444'; // critic, and trouble
export const RED_T = '#fca5a5';
export const GREEN = '#34d399'; // right: passed, verified
export const GREEN_T = '#6ee7b7';
export const AMBER = '#fbbf24'; // skeptic
export const AMBER_T = '#fcd34d';
export const VIOLET = '#a78bfa'; // progress judge
export const VIOLET_T = '#c4b5fd';
export const GREY = '#8da2be'; // scratch work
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
/** a short bump 0→1→0 that peaks at `at` */
export const bump = (T: number, at: number, w = 0.5) => {
  const d = Math.abs(T - at) / w;
  return d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d);
};

/** A pose that moves through steps: each step [at, dur, values] eases from wherever it is to `values`. */
export function seq(T: number, initial: number[], steps: [number, number, number[], ((u: number) => number)?][]): number[] {
  let cur = initial;
  for (const [at, dur, to, e] of steps) {
    if (T <= at) break;
    const u = (e ?? ease.move)(clamp01((T - at) / Math.max(dur, 1e-6)));
    cur = cur.map((v, i) => v + (to[i] - v) * u);
  }
  return cur;
}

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
  size = 30,
  color = INK,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  italic = false,
  spacing,
  rotate,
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
  spacing?: number;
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
      opacity={opacity}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

/** soft round glow made of layered circles (cheaper than a filter) */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={rgba(color, 0.05)} />
      <circle cx={x} cy={y} r={r * 0.72} fill={rgba(color, 0.07)} />
      <circle cx={x} cy={y} r={r * 0.46} fill={rgba(color, 0.1)} />
    </g>
  );
}

/** "an example": the small tag every made-up value wears. */
export function ExampleTag({ x, y, opacity = 1, anchor = 'middle', text = 'an example' }: { x: number; y: number; opacity?: number; anchor?: 'start' | 'middle' | 'end'; text?: string }) {
  if (opacity <= 0.01) return null;
  const w = text.length * 11.5 + 24;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - 16} width={w} height={32} rx={16} fill="rgba(141,162,190,0.12)" stroke="rgba(141,162,190,0.55)" strokeWidth={1.5} strokeDasharray="5 4" />
      <Txt x={x0 + w / 2} y={y + 1} size={21} color={SOFT} weight={500} italic>
        {text}
      </Txt>
    </g>
  );
}

// ── the claim card ─────────────────────────────────────────────────────────
export const CARD_W = 360;
export const CARD_H = 170;

/** The claim card, centred on (x, y). `sag` bends it down in the middle (weight), `split` pushes "it" and "works"
 *  apart, `steady` 1 gives it a calm solid rim (tied to evidence), `text` replaces the words. */
export function ClaimCard({
  uid,
  x,
  y,
  scale = 1,
  rot = 0,
  opacity = 1,
  sag = 0,
  split = 0,
  steady = 0,
  text = 'it works',
  textOpacity = 1,
  glow = 0.5,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  scale?: number;
  rot?: number;
  opacity?: number;
  sag?: number;
  split?: number;
  steady?: number;
  text?: string;
  textOpacity?: number;
  glow?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const w = CARD_W;
  const h = CARD_H;
  const r = 26;
  const s = sag;
  // a rounded rectangle whose top and bottom edges bow down by `s`
  const d = [
    `M ${-w / 2 + r} ${-h / 2}`,
    `Q 0 ${-h / 2 + s * 2} ${w / 2 - r} ${-h / 2}`,
    `Q ${w / 2} ${-h / 2} ${w / 2} ${-h / 2 + r}`,
    `L ${w / 2} ${h / 2 - r}`,
    `Q ${w / 2} ${h / 2} ${w / 2 - r} ${h / 2}`,
    `Q 0 ${h / 2 + s * 2} ${-w / 2 + r} ${h / 2}`,
    `Q ${-w / 2} ${h / 2} ${-w / 2} ${h / 2 - r}`,
    `L ${-w / 2} ${-h / 2 + r}`,
    `Q ${-w / 2} ${-h / 2} ${-w / 2 + r} ${-h / 2}`,
    'Z',
  ].join(' ');
  const words = text.split(' ');
  const twoWords = words.length === 2 && split > 0;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a1a3c" />
          <stop offset="1" stopColor="#22091c" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb3da" />
          <stop offset="0.45" stopColor={MAG_HI} />
          <stop offset="1" stopColor={MAG} />
        </linearGradient>
      </defs>
      {glow > 0 && <ellipse cx={0} cy={s} rx={w * 0.72} ry={h * 0.85} fill={rgba(MAG_HI, 0.07 * glow)} />}
      {glow > 0 && <ellipse cx={0} cy={s} rx={w * 0.6} ry={h * 0.7} fill={rgba(MAG_HI, 0.08 * glow)} />}
      <ellipse cx={0} cy={h / 2 + 30 + s * 1.5} rx={w * 0.42} ry={10} fill="rgba(0,0,0,0.35)" />
      <path d={d} fill={`url(#${uid}-card)`} stroke={`url(#${uid}-rim)`} strokeWidth={4 + steady * 2} />
      <path d={`M ${-w / 2 + r + 6} ${-h / 2 + 7} Q 0 ${-h / 2 + 7 + s * 2} ${w / 2 - r - 6} ${-h / 2 + 7}`} fill="none" stroke="rgba(255,220,240,0.35)" strokeWidth={2} />
      {textOpacity > 0.01 && (
        <text x={0} y={4 + s} fontSize={words.join(' ').length > 9 ? 48 : 64} fontWeight={800} fill={INK} textAnchor="middle" dominantBaseline="middle" fontFamily={ui} opacity={textOpacity}>
          {twoWords ? (
            <>
              <tspan>{words[0]}</tspan>
              <tspan dx={split * 80}> {words[1]}</tspan>
            </>
          ) : (
            text
          )}
        </text>
      )}
      {children}
    </g>
  );
}

// ── the recording tape ─────────────────────────────────────────────────────
export const TICK = 52;
export const TAPE_H = 150;

const tapeRand = mulberry32(2809);
/** per-tick looks for 400 ticks: frame layout and log-line lengths */
const TICKS = Array.from({ length: 400 }, () => ({
  block: 0.3 + tapeRand() * 0.6,
  bar: tapeRand() > 0.5,
  log: [0.45 + tapeRand() * 0.5, 0.3 + tapeRand() * 0.6, 0.2 + tapeRand() * 0.5],
}));

/** x of tick i's centre, for a tape whose ticks start at `origin`, scrolled by `scroll` px */
export const tickX = (i: number, origin: number, scroll: number) => origin + i * TICK + TICK / 2 - scroll;

/** The recording: a teal film strip from x0 to x1, centred on y. `fill` paints ticks in from the left (0..1 of the
 *  visible width), `rowA`/`rowB` show the browser row and the event-log row, `cover` lays a lid over both. */
export function Tape({
  uid,
  x0,
  x1,
  y,
  scroll = 0,
  opacity = 1,
  fill = 1,
  rowA = 1,
  rowB = 1,
  cover = 0,
  grey = 0,
  lit = -1,
  litAmt = 0,
  origin = x0,
}: {
  uid: string;
  x0: number;
  x1: number;
  y: number;
  origin?: number;
  scroll?: number;
  opacity?: number;
  fill?: number;
  rowA?: number;
  rowB?: number;
  cover?: number;
  grey?: number;
  lit?: number;
  litAmt?: number;
}) {
  if (opacity <= 0.01 || x1 - x0 < 4) return null;
  const h = TAPE_H;
  const top = y - h / 2;
  const edge = mix(TEAL, '#7b8699', grey);
  const edgeD = mix(TEAL_D, '#3c4456', grey);
  const first = Math.max(0, Math.floor((scroll + x0 - origin - TICK) / TICK));
  const last = Math.min(TICKS.length - 1, Math.ceil((scroll + x1 - origin) / TICK));
  const fillX = x0 + (x1 - x0) * fill;
  const holes: number[] = [];
  for (let hx = x0 + 14 - (scroll % 26); hx < x1 - 6; hx += 26) if (hx > x0 + 4) holes.push(hx);
  const items: ReactNode[] = [];
  for (let i = first; i <= last; i++) {
    const cx = tickX(i, origin, scroll);
    if (cx < x0 - TICK || cx > x1 + TICK) continue;
    const on = cx < fillX ? 1 : 0;
    if (!on) continue;
    const t = TICKS[i];
    const isLit = i === lit ? litAmt : 0;
    const frameC = mix(mix('#1b3a3a', '#26303f', grey), '#2e7f76', isLit);
    items.push(
      <g key={i}>
        {rowA > 0.01 && (
          <g opacity={rowA}>
            <rect x={cx - 20} y={top + 20} width={40} height={50} rx={5} fill={frameC} stroke={rgba(edge, 0.55 + 0.45 * isLit)} strokeWidth={1.5} />
            <rect x={cx - 15} y={top + 25} width={30} height={6} rx={2} fill={rgba(edge, 0.55)} />
            <rect x={cx - 15} y={top + 35} width={30 * t.block} height={t.bar ? 22 : 12} rx={2} fill={rgba('#cfe9e4', 0.32)} />
          </g>
        )}
        {rowB > 0.01 && (
          <g opacity={rowB}>
            {t.log.map((l, k) => (
              <rect key={k} x={cx - 21} y={top + 84 + k * 13} width={42 * l} height={6} rx={3} fill={rgba(edge, 0.42 + 0.4 * isLit)} />
            ))}
          </g>
        )}
      </g>,
    );
  }
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={`${uid}-tape`}>
          <rect x={x0} y={top} width={x1 - x0} height={h} rx={10} />
        </clipPath>
        <linearGradient id={`${uid}-tapebg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix('#0d2a2a', '#1a1f2a', grey)} />
          <stop offset="0.5" stopColor={mix('#0a1f21', '#141821', grey)} />
          <stop offset="1" stopColor={mix('#0d2a2a', '#1a1f2a', grey)} />
        </linearGradient>
      </defs>
      <rect x={x0 - 6} y={top - 6} width={x1 - x0 + 12} height={h + 12} rx={14} fill={rgba(edge, 0.06)} />
      <rect x={x0} y={top} width={x1 - x0} height={h} rx={10} fill={`url(#${uid}-tapebg)`} stroke={edge} strokeWidth={2.5} />
      <g clipPath={`url(#${uid}-tape)`}>
        {holes.map((hx) => (
          <g key={hx}>
            <rect x={hx - 6} y={top + 4} width={12} height={8} rx={2} fill={edgeD} />
            <rect x={hx - 6} y={top + h - 12} width={12} height={8} rx={2} fill={edgeD} />
          </g>
        ))}
        <line x1={x0} x2={x1} y1={y} y2={y} stroke={rgba(edge, 0.35)} strokeWidth={1.5} />
        {items}
        {cover > 0.01 && <rect x={x0} y={top} width={(x1 - x0) * cover} height={h} fill="#1c2330" stroke="#3a4558" strokeWidth={2} />}
      </g>
    </g>
  );
}

/** A pin stuck into the tape: a needle from (x, yTop) down to (x, yTip) with a magenta head on top. */
export function Pin({ x, yTop, yTip, opacity = 1, lit = 0, color = MAG_HI }: { x: number; yTop: number; yTip: number; opacity?: number; lit?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <Glow x={x} y={yTip} r={70} color={TEAL} opacity={lit} />}
      {lit > 0.01 && <line x1={x} x2={x} y1={yTip - 80} y2={yTip + 80} stroke={TEAL_T} strokeWidth={3} opacity={lit} />}
      <line x1={x} x2={x} y1={yTop} y2={yTip} stroke="#e7ecf3" strokeWidth={3} strokeLinecap="round" />
      <circle cx={x} cy={yTop} r={13} fill={color} stroke="#ffd1ea" strokeWidth={2.5} />
      <circle cx={x - 4} cy={yTop - 4} r={4} fill="rgba(255,255,255,0.6)" />
    </g>
  );
}

// ── tokens ─────────────────────────────────────────────────────────────────
function Hammer({ s, swing = 0 }: { s: number; swing?: number }) {
  return (
    <g transform={`scale(${s / 100}) rotate(${swing} -4 30)`}>
      <rect x={-6} y={-12} width={12} height={46} rx={4} fill="#f4f7ff" />
      <rect x={-26} y={-30} width={46} height={20} rx={5} fill="#f4f7ff" />
      <rect x={17} y={-27} width={11} height={14} rx={3} fill="#f4f7ff" />
    </g>
  );
}
function Magnifier({ s }: { s: number }) {
  return (
    <g transform={`scale(${s / 100})`}>
      <circle cx={-6} cy={-6} r={20} fill="rgba(255,255,255,0.12)" stroke="#fff4f4" strokeWidth={9} />
      <line x1={8} y1={8} x2={28} y2={28} stroke="#fff4f4" strokeWidth={11} strokeLinecap="round" />
    </g>
  );
}

/** grey version of a colour, for a dimmed token */
const greyed = (c: string, g: number) => mix(c, '#4b5466', g);

export function BuilderToken({ uid, x, y, r = 44, swing = 0, opacity = 1, dim = 0 }: { uid: string; x: number; y: number; r?: number; swing?: number; opacity?: number; dim?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${uid}-bt`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={greyed('#7fb2ff', dim)} />
          <stop offset="1" stopColor={greyed('#1d4fb8', dim)} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r * 1.45} fill={rgba(greyed(BLUE, dim), 0.1)} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-bt)`} stroke={greyed(BLUE_T, dim)} strokeWidth={3} />
      <g transform={`translate(${x} ${y})`} opacity={1 - dim * 0.4}>
        <Hammer s={r * 1.1} swing={swing} />
      </g>
    </g>
  );
}

export function CriticToken({ uid, x, y, r = 48, opacity = 1, dim = 0, tilt = 0 }: { uid: string; x: number; y: number; r?: number; opacity?: number; dim?: number; tilt?: number }) {
  if (opacity <= 0.01) return null;
  const pts = Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k + Math.PI / 6;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <defs>
        <linearGradient id={`${uid}-ct`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={greyed('#ff8a8a', dim)} />
          <stop offset="1" stopColor={greyed('#a51d1d', dim)} />
        </linearGradient>
      </defs>
      <circle cx={0} cy={0} r={r * 1.45} fill={rgba(greyed(RED, dim), 0.1)} />
      <polygon points={pts} fill={`url(#${uid}-ct)`} stroke={greyed(RED_T, dim)} strokeWidth={3} strokeLinejoin="round" />
      <Magnifier s={r * 1.05} />
    </g>
  );
}

/** the small amber skeptic: a round token with a question mark */
export function SkepticToken({ x, y, r = 30, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.45} fill={rgba(AMBER, 0.1)} />
      <circle cx={x} cy={y} r={r} fill="#b7791f" stroke={AMBER_T} strokeWidth={3} />
      <Txt x={x} y={y + 2} size={r * 1.25} weight={800} color="#fff8e6">
        ?
      </Txt>
    </g>
  );
}

/** the small violet progress judge: a round token with a balance */
export function JudgeToken({ x, y, r = 30, opacity = 1, dim = 0 }: { x: number; y: number; r?: number; opacity?: number; dim?: number }) {
  if (opacity <= 0.01) return null;
  const s = r / 30;
  const c = '#fbf7ff';
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.45} fill={rgba(greyed(VIOLET, dim), 0.12)} />
      <circle cx={x} cy={y} r={r} fill={greyed('#6d4fc9', dim)} stroke={greyed(VIOLET_T, dim)} strokeWidth={3} />
      <g transform={`translate(${x} ${y}) scale(${s})`} stroke={c} strokeWidth={3} fill="none" strokeLinecap="round">
        <line x1={0} y1={-14} x2={0} y2={14} />
        <line x1={-15} y1={-9} x2={15} y2={-9} />
        <path d="M -15 -9 L -21 4 L -9 4 Z" fill={c} />
        <path d="M 15 -9 L 9 4 L 21 4 Z" fill={c} />
        <line x1={-8} y1={14} x2={8} y2={14} />
      </g>
    </g>
  );
}

/** a plain grey token with a letter, for people who are not in the loop (manager, a second reader) */
export function PlainToken({ x, y, r = 36, glyph, opacity = 1, color = '#64748b' }: { x: number; y: number; r?: number; glyph: string; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx={r * 0.35} fill={mix(color, '#111827', 0.35)} stroke={mix(color, '#e2e8f0', 0.35)} strokeWidth={3} />
      <Txt x={x} y={y + 2} size={r * 0.95} weight={800} color="#e2e8f0">
        {glyph}
      </Txt>
    </g>
  );
}

/** a person, for the human who is called */
export function Person({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-34} r={18} fill={color} />
      <path d="M -32 22 Q -32 -10 0 -10 Q 32 -10 32 22 Z" fill={color} />
    </g>
  );
}

/** a heavy red cross */
export function Cross({ x, y, size = 40, opacity = 1, color = RED, width = 9 }: { x: number; y: number; size?: number; opacity?: number; color?: string; width?: number }) {
  if (opacity <= 0.01) return null;
  const s = size / 2;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - s} y1={y - s} x2={x + s} y2={y + s} />
      <line x1={x + s} y1={y - s} x2={x - s} y2={y + s} />
    </g>
  );
}

/** a tick mark, drawn on by `draw` 0..1 */
export function Tick({ x, y, size = 60, draw = 1, color = GREEN, width = 10, opacity = 1 }: { x: number; y: number; size?: number; draw?: number; color?: string; width?: number; opacity?: number }) {
  if (opacity <= 0.01 || draw <= 0.01) return null;
  const s = size / 60;
  const len = 100 * s;
  return (
    <path
      d={`M ${x - 26 * s} ${y + 2 * s} L ${x - 6 * s} ${y + 22 * s} L ${x + 30 * s} ${y - 22 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - draw)}
      opacity={opacity}
    />
  );
}

/** a rubber stamp: outlined rounded box with big capitals, slightly turned */
export function Stamp({ x, y, text, color = GREEN, rot = -8, scale = 1, opacity = 1, size = 40, dashed = false }: { x: number; y: number; text: string; color?: string; rot?: number; scale?: number; opacity?: number; size?: number; dashed?: boolean }) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.68 + 44;
  const h = size * 1.75;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill={rgba(color, 0.12)} stroke={color} strokeWidth={5} strokeDasharray={dashed ? '12 8' : undefined} />
      <rect x={-w / 2 + 7} y={-h / 2 + 7} width={w - 14} height={h - 14} rx={8} fill="none" stroke={rgba(color, 0.5)} strokeWidth={2} />
      <Txt x={0} y={3} size={size} weight={900} color={color} spacing={2}>
        {text.toUpperCase()}
      </Txt>
    </g>
  );
}

// ── the diff page ──────────────────────────────────────────────────────────
const diffRand = mulberry32(55);
/** 14 lines of a made-up diff: +1 added (green), -1 removed (red), 0 unchanged */
export const DIFF_LINES = Array.from({ length: 14 }, (_, i) => ({
  kind: [0, 0, -1, 1, 1, 0, 0, 1, 1, 1, 0, -1, 1, 0][i],
  indent: [0, 1, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1, 1, 0][i],
  len: 0.35 + diffRand() * 0.5,
}));

/** A page of diff lines, centred on (x, y). `reveal` writes the lines in, `scan` is a reading line 0..1 down the
 *  page, `hunkLit[k]` brightens line k. */
export function DiffPage({
  uid,
  x,
  y,
  w = 330,
  h = 400,
  opacity = 1,
  reveal = 1,
  scan = -1,
  dim = 0,
}: {
  uid: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  opacity?: number;
  reveal?: number;
  scan?: number;
  dim?: number;
}) {
  if (opacity <= 0.01) return null;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const n = DIFF_LINES.length;
  const lh = (h - 50) / n;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${uid}-page`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e2636" />
          <stop offset="1" stopColor="#151b28" />
        </linearGradient>
      </defs>
      <rect x={x0 + 8} y={y0 + 10} width={w} height={h} rx={14} fill="rgba(0,0,0,0.35)" />
      <rect x={x0} y={y0} width={w} height={h} rx={14} fill={`url(#${uid}-page)`} stroke="#5b6b85" strokeWidth={2.5} />
      {DIFF_LINES.map((l, i) => {
        const u = stag(reveal, i, n, 3);
        if (u <= 0.01) return null;
        const ly = y0 + 28 + i * lh;
        const c = l.kind > 0 ? GREEN : l.kind < 0 ? RED : '#64748b';
        const ind = Math.min(22, (w - 60) / 8);
        const lw = Math.max(4, (w - 50 - l.indent * ind) * l.len * u);
        return (
          <g key={i} opacity={1 - dim * 0.6}>
            {l.kind !== 0 && <rect x={x0 + 6} y={ly - lh / 2 + 2} width={w - 12} height={lh - 4} rx={4} fill={rgba(c, 0.1)} />}
            <rect x={x0 + 16} y={ly - 3} width={8} height={6} rx={1} fill={l.kind === 0 ? 'transparent' : c} />
            <rect x={x0 + 36 + l.indent * ind} y={ly - 5} width={lw} height={10} rx={5} fill={rgba(c, l.kind === 0 ? 0.55 : 0.85)} />
          </g>
        );
      })}
      {scan >= 0 && scan <= 1 && (
        <g>
          <rect x={x0 + 2} y={y0 + 18 + scan * (h - 40) - 3} width={w - 4} height={6} rx={3} fill={rgba('#e0f2fe', 0.55)} />
          <rect x={x0 + 2} y={y0 + 18 + scan * (h - 40) - 14} width={w - 4} height={28} rx={6} fill={rgba('#e0f2fe', 0.08)} />
        </g>
      )}
    </g>
  );
}

/** a reading eye (the reviewer) */
export function Eye({ x, y, s = 1, opacity = 1, look = 0, shut = 0, color = '#cbd5e1' }: { x: number; y: number; s?: number; opacity?: number; look?: number; shut?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const open = 1 - shut;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={62} fill="rgba(203,213,225,0.06)" />
      <path d={`M -48 0 Q 0 ${-40 * open - 2} 48 0 Q 0 ${40 * open + 2} -48 0 Z`} fill="#0f1522" stroke={color} strokeWidth={4} />
      {open > 0.15 && <circle cx={look * 14} cy={0} r={15 * open} fill={color} />}
      {open > 0.15 && <circle cx={look * 14} cy={0} r={6 * open} fill="#0f1522" />}
    </g>
  );
}

// ── the attempt pips (chapters 4 and 5) ────────────────────────────────────
/** One attempt. `burn` 0 = unused (hollow), 1 = burnt (solid red); `green` paints it verified. */
export function AttemptPip({ x, y, r = 30, burn = 0, opacity = 1, label, grey = 0 }: { x: number; y: number; r?: number; burn?: number; opacity?: number; label?: string; grey?: number }) {
  if (opacity <= 0.01) return null;
  const c = mix(RED, '#6b7280', grey);
  return (
    <g opacity={opacity}>
      {burn > 0.01 && <circle cx={x} cy={y} r={r * 1.6} fill={rgba(c, 0.12 * burn)} />}
      <circle cx={x} cy={y} r={r} fill={rgba(c, 0.08 + 0.8 * burn)} stroke={burn > 0.5 ? c : '#7b8aa3'} strokeWidth={3.5} />
      {label && (
        <Txt x={x} y={y + 2} size={r * 0.95} weight={800} color={burn > 0.5 ? '#fff1f1' : SOFT}>
          {label}
        </Txt>
      )}
    </g>
  );
}

// ── a folder (chapters 2 and 5) ────────────────────────────────────────────
export function FolderShape({ x, y, w, h, stroke = SOFT, fill = '#141b2a', tab = 'a task', opacity = 1, tabSize = 28 }: { x: number; y: number; w: number; h: number; stroke?: string; fill?: string; tab?: string; opacity?: number; tabSize?: number }) {
  if (opacity <= 0.01) return null;
  const tw = Math.max(150, tab.length * tabSize * 0.6 + 40);
  const th = tabSize * 1.5;
  return (
    <g opacity={opacity}>
      <path
        d={`M ${x} ${y + 14} Q ${x} ${y} ${x + 14} ${y} L ${x + tw - 20} ${y} L ${x + tw + 10} ${y + th} L ${x + w - 14} ${y + th} Q ${x + w} ${y + th} ${x + w} ${y + th + 14} L ${x + w} ${y + h - 14} Q ${x + w} ${y + h} ${x + w - 14} ${y + h} L ${x + 14} ${y + h} Q ${x} ${y + h} ${x} ${y + h - 14} Z`}
        fill={fill}
        stroke={stroke}
        strokeWidth={3}
      />
      {tab && (
        <Txt x={x + 22} y={y + th / 2 + 2} size={tabSize} anchor="start" weight={700} color={INK}>
          {tab}
        </Txt>
      )}
    </g>
  );
}

// The Turn That Mattered: the recurring cast — the ribbon of turn-beads, the belief gauge, the lamp, the tomato on its
// counter, the hint note, labels, and the little math every chapter shares.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
/** credit: a bead that holds credit glows in this */
export const ACCENT = '#ff7a59';
export const ACCENT_HI = '#ffc2ad';
/** the ribbon's resting beads */
export const SLATE = '#8b93a7';
/** the belief gauge */
export const GAUGE = '#5ec8e5';
export const GAUGE_HI = '#bdeefb';
/** the lamp's flat light: the one push every turn gets */
export const LAMP = '#ffd27a';
export const TOMATO = '#e5484d';
export const STALK = '#4fbf6a';
/** a turn that moved the belief down (chapter two's "cool" beads) */
export const COLD = '#7f8cf5';
export const COLD_HI = '#b9c1ff';
/** always means right / success */
export const GOOD = '#34d399';
/** always means trouble / failure */
export const BAD = '#fb7185';
export const INK = '#eef1f6';
export const DIM = '#a7afc0';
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
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const logit = (p: number) => Math.log(p / (1 - p));
export const pathD = (pts: Pt[], close = false) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';

// ───────────────────────── the ribbon ─────────────────────────
/** x of bead i when bead `focus` sits at `cx` and beads are `spacing` apart */
export const beadX = (i: number, focus: number, spacing: number, cx = 640) => cx + (i - focus) * spacing;
/** a bead's natural radius for a spacing */
export const beadR = (spacing: number) => Math.min(34, spacing * 0.36);
/** beads fade out as they near the stage's side edges */
export const edgeFade = (x: number) => clamp(Math.min(x - 40, 1240 - x) / 50);

/** Gradients every chapter needs. `id` is the chapter's prefix. */
export function Defs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-bead`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#d5dae5" />
        <stop offset="0.45" stopColor="#7d8598" />
        <stop offset="1" stopColor="#2b303c" />
      </radialGradient>
      <radialGradient id={`${id}-hot`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#fff0e8" />
        <stop offset="0.35" stopColor="#ff9c80" />
        <stop offset="0.7" stopColor={ACCENT} />
        <stop offset="1" stopColor="#8f2f18" />
      </radialGradient>
      <radialGradient id={`${id}-warm`} cx="0.36" cy="0.3" r="0.75">
        <stop offset="0" stopColor="#fffaf0" />
        <stop offset="0.4" stopColor="#ffe2a3" />
        <stop offset="0.75" stopColor={LAMP} />
        <stop offset="1" stopColor="#7a5a1e" />
      </radialGradient>
      <radialGradient id={`${id}-cold`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#eef0ff" />
        <stop offset="0.4" stopColor={COLD_HI} />
        <stop offset="0.75" stopColor={COLD} />
        <stop offset="1" stopColor="#262a66" />
      </radialGradient>
      <radialGradient id={`${id}-murk`} cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#6b5560" />
        <stop offset="0.6" stopColor="#3a2b33" />
        <stop offset="1" stopColor="#1a1317" />
      </radialGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor={ACCENT} stopOpacity="0.55" />
        <stop offset="0.45" stopColor={ACCENT} stopOpacity="0.18" />
        <stop offset="1" stopColor={ACCENT} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-wglow`}>
        <stop offset="0" stopColor={LAMP} stopOpacity="0.5" />
        <stop offset="0.5" stopColor={LAMP} stopOpacity="0.14" />
        <stop offset="1" stopColor={LAMP} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-gglow`}>
        <stop offset="0" stopColor={GAUGE} stopOpacity="0.6" />
        <stop offset="0.5" stopColor={GAUGE} stopOpacity="0.15" />
        <stop offset="1" stopColor={GAUGE} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-cone`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={LAMP} stopOpacity="0.34" />
        <stop offset="0.7" stopColor={LAMP} stopOpacity="0.08" />
        <stop offset="1" stopColor={LAMP} stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${id}-tube`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#0f2a33" />
        <stop offset="0.5" stopColor="#1d4654" />
        <stop offset="1" stopColor="#0f2a33" />
      </linearGradient>
      <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#2b8fae" />
        <stop offset="0.45" stopColor={GAUGE_HI} />
        <stop offset="1" stopColor="#2b8fae" />
      </linearGradient>
      <radialGradient id={`${id}-tomato`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffb3a8" />
        <stop offset="0.35" stopColor="#f2635f" />
        <stop offset="1" stopColor="#7d1a1f" />
      </radialGradient>
    </defs>
  );
}

export interface BeadProps {
  id: string;
  x: number;
  y: number;
  r: number;
  /** 0 = only a ghost outline, 1 = a solid slate bead */
  o?: number;
  /** overall opacity */
  alpha?: number;
  /** the lamp's flat light on it */
  warm?: number;
  /** credit: glows in the accent */
  hot?: number;
  /** trouble: turns murky */
  murk?: number;
  /** moved the belief down: a cool blue */
  cold?: number;
  num?: number | string;
  numO?: number;
  /** a bright ring around it */
  ring?: number;
  ringColor?: string;
  /** strength of the lamp halo (can thin out as light is shared) */
  halo?: number;
}

/** One turn: a shaded sphere that can be lit by the lamp, glow with credit, or turn murky. */
export function Bead({
  id,
  x,
  y,
  r,
  o = 1,
  alpha = 1,
  warm = 0,
  hot = 0,
  murk = 0,
  cold = 0,
  num,
  numO = 0,
  ring = 0,
  ringColor = INK,
  halo = 1,
}: BeadProps) {
  if (alpha <= 0.002 || r <= 0.2) return null;
  const big = r >= 9;
  return (
    <g opacity={alpha}>
      {hot > 0.01 && <circle cx={x} cy={y} r={r * 2.6} fill={`url(#${id}-glow)`} opacity={hot} />}
      {warm > 0.01 && halo > 0.01 && (
        <circle cx={x} cy={y} r={r * 2.2} fill={`url(#${id}-wglow)`} opacity={warm * halo} />
      )}
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={`url(#${id}-bead)`}
        fillOpacity={0.12 + 0.88 * o}
        stroke={SLATE}
        strokeOpacity={0.55 * (1 - o) + 0.25}
        strokeWidth={big ? 1.5 : 1}
      />
      {warm > 0.01 && <circle cx={x} cy={y} r={r} fill={`url(#${id}-warm)`} opacity={warm} />}
      {hot > 0.01 && <circle cx={x} cy={y} r={r} fill={`url(#${id}-hot)`} opacity={hot} />}
      {cold > 0.01 && <circle cx={x} cy={y} r={r} fill={`url(#${id}-cold)`} opacity={cold} />}
      {murk > 0.01 && <circle cx={x} cy={y} r={r} fill={`url(#${id}-murk)`} opacity={murk} />}
      {big && o > 0.3 && (
        <ellipse
          cx={x - r * 0.32}
          cy={y - r * 0.38}
          rx={r * 0.3}
          ry={r * 0.18}
          fill="#ffffff"
          opacity={0.28 * o * (1 - murk * 0.7)}
          transform={`rotate(-30 ${x - r * 0.32} ${y - r * 0.38})`}
        />
      )}
      {ring > 0.01 && (
        <circle cx={x} cy={y} r={r + 7} fill="none" stroke={ringColor} strokeWidth={2.5} opacity={ring} />
      )}
      {num !== undefined && numO > 0.01 && r >= 14 && (
        <text
          x={x}
          y={y + Math.max(20, r * 0.62) * 0.36}
          textAnchor="middle"
          fontFamily={FONT}
          fontWeight={700}
          fontSize={Math.max(20, r * 0.62)}
          fill={warm + hot + cold > 0.5 ? '#1c1408' : INK}
          opacity={numO}
        >
          {num}
        </text>
      )}
    </g>
  );
}

/** The thread the beads hang on. */
export function Thread({ x0, x1, y, o = 1, color = SLATE }: { x0: number; x1: number; y: number; o?: number; color?: string }) {
  if (o <= 0.01 || x1 <= x0) return null;
  return <line x1={x0} y1={y} x2={x1} y2={y} stroke={color} strokeWidth={2} strokeOpacity={0.35 * o} strokeLinecap="round" />;
}

// ───────────────────────── labels ─────────────────────────
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  o = 1,
  anchor = 'middle',
  weight = 600,
  mono = false,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  italic?: boolean;
}) {
  if (o <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={mono ? MONO : FONT}
      fontSize={size}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      fill={color}
      opacity={o}
    >
      {children}
    </text>
  );
}

/** "an example" — the small, plain tag on anything made up for the picture. */
export function Example({ x, y, o = 1, anchor = 'middle', text = 'an example' }: { x: number; y: number; o?: number; anchor?: 'start' | 'middle' | 'end'; text?: string }) {
  return (
    <Label x={x} y={y} size={20} color={DIM} o={o * 0.95} anchor={anchor} weight={500} italic>
      {text}
    </Label>
  );
}

// ───────────────────────── the gauge ─────────────────────────
export interface GaugeProps {
  id: string;
  x: number;
  /** y of 100% */
  top: number;
  /** y of 0% */
  bot: number;
  /** 0..1, where the needle and fill stand */
  value: number;
  o?: number;
  /** how much of the gauge has grown up from its foot, 0..1 */
  grow?: number;
  /** opacity of the fill below the needle */
  fill?: number;
  needle?: number;
  width?: number;
}

/** A tall glass tube from 0 to 100%, filled to the belief, with a bright needle. */
export function Gauge({ id, x, top, bot, value, o = 1, grow = 1, fill = 1, needle = 1, width = 26 }: GaugeProps) {
  if (o <= 0.01 || grow <= 0.001) return null;
  const h = bot - top;
  const t = bot - h * grow;
  const vy = bot - h * clamp(value) * grow;
  const w = width;
  return (
    <g opacity={o}>
      <rect x={x - w / 2} y={t} width={w} height={bot - t} rx={w / 2} fill={`url(#${id}-tube)`} stroke={GAUGE} strokeOpacity={0.55} strokeWidth={1.5} />
      {fill > 0.01 && (
        <rect x={x - w / 2 + 4} y={vy} width={w - 8} height={Math.max(0, bot - vy - 4)} rx={(w - 8) / 2} fill={`url(#${id}-fill)`} opacity={0.85 * fill} />
      )}
      {needle > 0.01 && (
        <g opacity={needle}>
          <circle cx={x} cy={vy} r={34} fill={`url(#${id}-gglow)`} />
          <line x1={x - w / 2 - 16} y1={vy} x2={x + w / 2 + 16} y2={vy} stroke={GAUGE_HI} strokeWidth={4} strokeLinecap="round" />
          <path d={`M${x + w / 2 + 16},${vy} l14,-9 l0,18 Z`} fill={GAUGE_HI} />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the lamp ─────────────────────────
/** A warm lamp hanging from the top, pouring a flat cone of light down to `floor`. */
export function Lamp({
  id,
  x,
  y,
  o = 1,
  light = 1,
  spread = 560,
  floor = 470,
}: {
  id: string;
  x: number;
  y: number;
  o?: number;
  light?: number;
  spread?: number;
  floor?: number;
}) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      {light > 0.01 && (
        <path
          d={`M${x - 34},${y + 26} L${x - spread},${floor} L${x + spread},${floor} L${x + 34},${y + 26} Z`}
          fill={`url(#${id}-cone)`}
          opacity={light}
        />
      )}
      <line x1={x} y1={0} x2={x} y2={y - 22} stroke="#6f6656" strokeWidth={2} />
      <path d={`M${x - 14},${y - 22} L${x + 14},${y - 22} L${x + 44},${y + 26} L${x - 44},${y + 26} Z`} fill="#3a3326" stroke={LAMP} strokeOpacity={0.6} strokeWidth={1.5} />
      <ellipse cx={x} cy={y + 26} rx={44} ry={7} fill={LAMP} opacity={0.35 + 0.65 * light} />
      {light > 0.01 && <circle cx={x} cy={y + 30} r={46} fill={`url(#${id}-wglow)`} opacity={light} />}
    </g>
  );
}

// ───────────────────────── the tomato ─────────────────────────
export function Tomato({ id, x, y, r = 20, o = 1, rot = 0 }: { id: string; x: number; y: number; r?: number; o?: number; rot?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`rotate(${rot} ${x} ${y})`}>
      <ellipse cx={x} cy={y} rx={r * 1.08} ry={r} fill={`url(#${id}-tomato)`} />
      <path
        d={`M${x},${y - r * 0.9} l${-r * 0.5},${-r * 0.12} M${x},${y - r * 0.9} l${r * 0.5},${-r * 0.12} M${x},${y - r * 0.9} l${-r * 0.2},${r * 0.28} M${x},${y - r * 0.9} l${r * 0.22},${r * 0.26}`}
        stroke={STALK}
        strokeWidth={Math.max(2, r * 0.14)}
        strokeLinecap="round"
      />
      <path d={`M${x},${y - r * 0.9} q${r * 0.05},${-r * 0.35} ${r * 0.25},${-r * 0.5}`} stroke={STALK} strokeWidth={Math.max(2, r * 0.13)} fill="none" strokeLinecap="round" />
    </g>
  );
}

/** The flat counter line the tomato rests on. */
export function Counter({ x, y, w = 110, o = 1 }: { x: number; y: number; w?: number; o?: number }) {
  if (o <= 0.01) return null;
  return <line x1={x - w / 2} y1={y} x2={x + w / 2} y2={y} stroke="#c9b79a" strokeWidth={3} strokeLinecap="round" opacity={o * 0.8} />;
}

// ───────────────────────── the hint note ─────────────────────────
/** A small paper note with a folded corner; `open` 0..1 unfolds it from a slip to a card with text. */
export function Note({
  x,
  y,
  w,
  h,
  o = 1,
  rot = 0,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  o?: number;
  rot?: number;
  children?: ReactNode;
}) {
  if (o <= 0.01) return null;
  const f = Math.min(16, h * 0.3);
  return (
    <g opacity={o} transform={`rotate(${rot} ${x} ${y})`}>
      <path
        d={`M${x - w / 2},${y - h / 2} L${x + w / 2 - f},${y - h / 2} L${x + w / 2},${y - h / 2 + f} L${x + w / 2},${y + h / 2} L${x - w / 2},${y + h / 2} Z`}
        fill="#f3ead2"
        stroke="#c8b98f"
        strokeWidth={1}
      />
      <path d={`M${x + w / 2 - f},${y - h / 2} L${x + w / 2 - f},${y - h / 2 + f} L${x + w / 2},${y - h / 2 + f}`} fill="#d8cba6" />
      {children}
    </g>
  );
}

/** A strike-through line drawn across, `u` 0..1. */
export function Strike({ x0, y0, x1, y1, u, o = 1 }: { x0: number; y0: number; x1: number; y1: number; u: number; o?: number }) {
  if (u <= 0.01 || o <= 0.01) return null;
  return <line x1={x0} y1={y0} x2={lerp(x0, x1, u)} y2={lerp(y0, y1, u)} stroke={BAD} strokeWidth={4} strokeLinecap="round" opacity={o} />;
}

/** A vertical measuring bracket from y0 to y1 at x, opening to the left or right. */
export function Bracket({ x, y0, y1, o = 1, side = 1, color = ACCENT }: { x: number; y0: number; y1: number; o?: number; side?: 1 | -1; color?: string }) {
  if (o <= 0.01) return null;
  const t = 10 * side;
  return (
    <path
      d={`M${x - t},${y0} L${x},${y0} L${x},${y1} L${x - t},${y1}`}
      fill="none"
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={o}
    />
  );
}

// ───────────────────────── the example attempt ─────────────────────────
// Twelve turns, made up for the picture, with the same names in every chapter: bead 3 "take tomato", bead 4
// "bathroom", bead 8 "cool tomato", bead 11 "on counter". Evidence per turn is invented (the showrunner's table); the
// belief follows the paper's rule with its gamma of 0.95: running evidence c_k = 0.95 c_(k-1) + e_k,
// belief = sigmoid(logit(start) + c_k). Turn 4 adds nothing new, so only the fading of older evidence moves it: a dip.
export const TAKE = 2;
export const BATH = 3;
export const COOL = 7;
export const COUNTER = 10;
/** the fixed names of the beads that have one (index → name) */
export const BEAD_NAMES: Record<number, string> = { [TAKE]: 'take tomato', [BATH]: 'bathroom', [COOL]: 'cool tomato', [COUNTER]: 'on counter' };
export const TURNS = 12;
export const GAMMA = 0.95;
/** the starting belief: how often chapter one's example group won, 4 of 8 */
export const B_START = 0.5;
export const EVIDENCE = [0.1, 0.1, 0.6, 0.0, -0.5, -0.6, -0.5, 2.4, 0.3, 0.1, 0.5, 0.1];
/** the table, as printed: evidence, running total, belief (%), credit (points), push in a winning attempt (%) */
export const EVID_TXT = ['+0.1', '+0.1', '+0.6', '0.0', '−0.5', '−0.6', '−0.5', '+2.4', '+0.3', '+0.1', '+0.5', '+0.1'];
export const BELIEF_PCT = [50, 52.5, 54.9, 68.7, 67.8, 55.2, 40.1, 29.3, 82.7, 85.6, 85.8, 90.1, 90.0];
export const CREDIT_PTS = EVIDENCE.map((_, k) => Math.round((BELIEF_PCT[k + 1] - BELIEF_PCT[k]) * 10) / 10);
export const PUSH_WIN = [100, 99, 106, 98, 91, 90, 92, 110, 100, 98, 101, 98];
/** a losing attempt, another example: each turn's push down as a percent of its attempt's own push down */
export const PUSH_LOSE = [97, 99, 90, 97, 101, 104, 100, 110, 99, 97, 96, 95];
/** a bead's diameter in px when sized by its credit: 6.6 × √points, at least 4 */
export const beadDiam = (k: number) => Math.max(4, 6.6 * Math.sqrt(Math.abs(CREDIT_PTS[k])));
/** "+53.4" / "−0.9" */
export const fmtPts = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1);
/** running evidence after each turn */
export const CARRY: number[] = (() => {
  const out: number[] = [];
  let c = 0;
  for (const e of EVIDENCE) {
    c = GAMMA * c + e;
    out.push(c);
  }
  return out;
})();
/** belief before any turn, then after each: BELIEF[k + 1] is after turn k */
export const BELIEF: number[] = [B_START, ...CARRY.map((c) => sigmoid(logit(B_START) + c))];
/** each turn's credit: how far it moved the belief */
export const CREDIT: number[] = EVIDENCE.map((_, k) => BELIEF[k + 1] - BELIEF[k]);
const MAX_CREDIT = Math.max(...CREDIT.map(Math.abs));
/** each turn's push as a share of its attempt's push, by the paper's rule at lambda 0.5 and band 0.2: the credit is
 *  standardized within the attempt, clipped to 1 ± 0.2, and mixed half and half with 1, so it lies in 0.9..1.1 */
export const PUSH_FACTOR: number[] = (() => {
  const m = CREDIT.reduce((a, b) => a + b, 0) / CREDIT.length;
  const sd = Math.sqrt(CREDIT.reduce((a, b) => a + (b - m) ** 2, 0) / CREDIT.length);
  return CREDIT.map((c) => 0.5 + 0.5 * clamp(1 + 0.2 * ((c - m) / sd), 0.8, 1.2));
})();
/** a bead's size multiplier when sized by its credit */
export const creditSize = (k: number) => 0.42 + 1.05 * Math.sqrt(Math.abs(CREDIT[k]) / MAX_CREDIT);

/** Gauge height (0..1) of a belief, blended from a plain percent scale (m = 0) to a log-odds scale (m = 1). */
export const LOGIT_SPAN = 3;
export const gaugeU = (p: number, m: number) => lerp(p, clamp((logit(clamp(p, 0.001, 0.999)) + LOGIT_SPAN) / (2 * LOGIT_SPAN)), m);

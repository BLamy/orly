// Same Model, New Shell: the recurring cast — the pale hermit crab (the model), its shell of rounded cards (the
// harness), the patient card with its Flu-Season chip, task tiles, checker stamps, turn beads, labels and small math.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
/** the model: a sand-coloured crab */
export const SAND = '#d9c9b0';
export const SAND_HI = '#f3e8d6';
export const SAND_LO = '#8f7c62';
/** the harness: the shell of cards */
export const SHELL = '#ff6f8e';
export const SHELL_HI = '#ffc0cd';
export const SHELL_LO = '#9e2f55';
/** the patient card */
export const PAPER = '#f2ede4';
export const PAPER_LO = '#bdb4a6';
/** the Flu-Season chip */
export const CHIP = '#7cc7ff';
export const CHIP_INK = '#0c2840';
/** a solved task */
export const GOLD = '#ffd27a';
export const GOLD_LO = '#8a6a2a';
/** always means right */
export const GOOD = '#58d68d';
/** always means trouble */
export const BAD = '#ff5d4f';
/** a turn bead */
export const BEAD = '#8fd3ff';
/** frost */
export const ICE = '#d6efff';
export const INK = '#f1ede6';
export const DIM = '#a9a29a';
export const FAINT = '#5e5850';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** a bump that rises and falls back to 0 over u in 0..1 */
export const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));
/** item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number): string => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(lerp((pa >> sh) & 255, (pb >> sh) & 255, clamp(u)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

// ───────────────────────── defs ─────────────────────────
/** Gradients every chapter needs. `id` is the chapter's prefix. */
export function Defs({ id }: { id: string }) {
  const glow = (name: string, c: string, o = 0.5) => (
    <radialGradient id={`${id}-${name}`}>
      <stop offset="0" stopColor={c} stopOpacity={o} />
      <stop offset="0.45" stopColor={c} stopOpacity={o * 0.3} />
      <stop offset="1" stopColor={c} stopOpacity="0" />
    </radialGradient>
  );
  return (
    <defs>
      <radialGradient id={`${id}-crab`} cx="0.35" cy="0.25" r="0.85">
        <stop offset="0" stopColor={SAND_HI} />
        <stop offset="0.5" stopColor={SAND} />
        <stop offset="1" stopColor={SAND_LO} />
      </radialGradient>
      <linearGradient id={`${id}-leg`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SAND} />
        <stop offset="1" stopColor={SAND_LO} />
      </linearGradient>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor={SHELL_HI} />
        <stop offset="0.35" stopColor={SHELL} />
        <stop offset="1" stopColor={SHELL_LO} />
      </linearGradient>
      <linearGradient id={`${id}-cardnew`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#fff0f3" />
        <stop offset="0.4" stopColor="#ff9bb1" />
        <stop offset="1" stopColor={SHELL} />
      </linearGradient>
      <linearGradient id={`${id}-cardgrey`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#bdb6b0" />
        <stop offset="0.4" stopColor="#857d78" />
        <stop offset="1" stopColor="#4a4441" />
      </linearGradient>
      <radialGradient id={`${id}-whorl`} cx="0.55" cy="0.4" r="0.7">
        <stop offset="0" stopColor="#7a2443" />
        <stop offset="1" stopColor="#3d1222" />
      </radialGradient>
      <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#fbf8f2" />
        <stop offset="1" stopColor="#e2dbcf" />
      </linearGradient>
      <radialGradient id={`${id}-tile`} cx="0.35" cy="0.3" r="0.9">
        <stop offset="0" stopColor="#fff3d6" />
        <stop offset="0.45" stopColor={GOLD} />
        <stop offset="1" stopColor="#c08a2c" />
      </radialGradient>
      <radialGradient id={`${id}-bead`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#f0faff" />
        <stop offset="0.45" stopColor={BEAD} />
        <stop offset="1" stopColor="#2b6d93" />
      </radialGradient>
      <radialGradient id={`${id}-frost`} cx="0.4" cy="0.3" r="0.9">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
        <stop offset="1" stopColor={ICE} stopOpacity="0.35" />
      </radialGradient>
      {glow('glow', SHELL, 0.55)}
      {glow('gglow', GOLD, 0.6)}
      {glow('okglow', GOOD, 0.5)}
      {glow('badglow', BAD, 0.5)}
      {glow('iceglow', ICE, 0.45)}
      {glow('wglow', '#ffffff', 0.5)}
      {glow('bglow', BEAD, 0.5)}
    </defs>
  );
}

/** a soft round glow */
export function Glow({ id, x, y, r, o, kind = 'glow' }: { id: string; x: number; y: number; r: number; o: number; kind?: string }) {
  if (o <= 0.005) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-${kind})`} opacity={o} />;
}

// ───────────────────────── labels ─────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  o = 1,
  anchor = 'middle',
  weight = 600,
  font = FONT,
  italic = false,
  halo = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  font?: string;
  italic?: boolean;
  /** a dark outline so it reads over busy drawing */
  halo?: boolean;
}) {
  if (o <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fill={color}
      opacity={o}
      textAnchor={anchor}
      fontStyle={italic ? 'italic' : undefined}
      dominantBaseline="middle"
      stroke={halo ? '#0b0a09' : undefined}
      strokeWidth={halo ? size * 0.22 : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

/** "an example": a small, readable note beside an invented picture */
export function Example({ x, y, o, text = 'an example', anchor = 'middle' }: { x: number; y: number; o: number; text?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return <Label x={x} y={y} text={text} size={20} color={DIM} weight={500} o={o * 0.95} anchor={anchor} italic />;
}

// ───────────────────────── the crab (the model) ─────────────────────────
// Local coordinates: the crab faces left, its body centre at (0,0), its feet on y = 46. Its back sits in the shell.
const CARAPACE = 'M -34 -4 C -36 -26, -10 -38, 18 -34 C 34 -30, 42 -14, 38 0 C 32 14, 4 18, -16 14 C -30 10, -34 4, -34 -4 Z';
const ARM_BIG = 'M -18 6 C -28 12, -38 14, -48 12';
const PALM_BIG = 'M -44 0 C -48 -14, -76 -18, -88 -8 C -96 0, -94 18, -82 26 C -68 32, -48 28, -42 14 Z';
const FINGER_LOW = 'M -86 12 C -100 12, -114 14, -126 10 C -116 20, -98 26, -82 24 Z';
const FINGER_UP = 'M -88 -4 C -104 -10, -118 -6, -128 4 C -116 2, -102 4, -88 8 Z';
const ARM_SMALL = 'M -22 -10 C -30 -14, -38 -16, -44 -16';
const PALM_SMALL = 'M -42 -24 C -50 -32, -64 -30, -68 -22 C -70 -14, -60 -8, -46 -10 Z';
const FINGERS_SMALL = 'M -66 -26 L -86 -26 L -66 -19 Z M -66 -16 L -84 -13 L -64 -11 Z';
const LEGS_NEAR = ['M -14 12 L -30 24 L -50 46', 'M 2 14 L -6 30 L -22 47', 'M 18 12 L 24 30 L 18 46'];
const LEGS_FAR = ['M -6 10 L -20 22 L -36 44', 'M 10 12 L 8 28 L -2 45'];
const STALKS = ['M -22 -28 C -26 -42, -30 -54, -36 -66', 'M -12 -32 C -14 -46, -16 -58, -20 -70'];
const EYES: Pt[] = [
  [-36, -68],
  [-20, -72],
];
const ANTENNAE = ['M -30 -22 C -60 -34, -92 -50, -124 -54', 'M -26 -28 C -50 -56, -74 -84, -100 -96'];
// specks of frost, fixed
const FROST_SPECKS: Pt[] = [
  [-20, -16],
  [4, -26],
  [26, -16],
  [12, 2],
  [-10, 6],
  [-70, 0],
  [-108, 2],
  [-60, 18],
  [-56, -20],
  [-36, -68],
  [-20, -72],
  [-34, 30],
  [-12, 36],
  [-100, 18],
  [-78, -6],
];

export interface CrabProps {
  id: string;
  x: number;
  y: number;
  s?: number;
  /** 0..1 a layer of frost */
  frost?: number;
  /** a slow phase (radians) for breathing and eye sway: life, not a change of pose */
  life?: number;
  o?: number;
}

/** The model. A small pale hermit crab, always in the same pose. */
export function Crab({ id, x, y, s = 1, frost = 0, life = 0, o = 1 }: CrabProps) {
  if (o <= 0.01) return null;
  const sway = Math.sin(life) * 2;
  const sway2 = Math.sin(life * 1.3 + 1) * 2.5;
  const real = `url(#${id}-crab)`;
  const body = (fill: string, stroke: string, op: number, isReal: boolean) => (
    <g opacity={op}>
      {LEGS_FAR.map((d, i) => (
        <path key={`f${i}`} d={d} stroke={isReal ? SAND_LO : fill} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      <path d={ARM_SMALL} stroke={isReal ? '#b8a688' : fill} strokeWidth={9} fill="none" strokeLinecap="round" />
      <path d={FINGERS_SMALL} fill={isReal ? '#b8a688' : fill} />
      <path d={PALM_SMALL} fill={isReal ? '#c6b496' : fill} stroke={stroke} strokeWidth={1.4} />
      <path d={CARAPACE} fill={fill} stroke={stroke} strokeWidth={2} />
      {LEGS_NEAR.map((d, i) => (
        <path key={`n${i}`} d={d} stroke={isReal ? `url(#${id}-leg)` : fill} strokeWidth={8.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      <path d={ARM_BIG} stroke={isReal ? SAND : fill} strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d={FINGER_LOW} fill={fill} stroke={stroke} strokeWidth={1.6} />
      <path d={FINGER_UP} fill={fill} stroke={stroke} strokeWidth={1.6} />
      <path d={PALM_BIG} fill={fill} stroke={stroke} strokeWidth={2} />
      <g transform={`translate(${sway * 0.5} 0)`}>
        {STALKS.map((d, i) => (
          <path key={`s${i}`} d={d} stroke={isReal ? SAND : fill} strokeWidth={5} fill="none" strokeLinecap="round" />
        ))}
      </g>
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <ellipse cx={-30} cy={48} rx={92} ry={7} fill="#000" opacity={0.35} />
      {ANTENNAE.map((d, i) => (
        <path key={i} d={d} stroke={SAND} strokeWidth={1.8} fill="none" opacity={0.8} transform={`rotate(${i ? sway2 : sway} ${-28} ${-24})`} />
      ))}
      {body(real, SAND_LO, 1, true)}
      {/* rim light along the carapace and the big claw */}
      <path d="M -30 -16 C -22 -32, 2 -38, 22 -32" stroke="#fffaf0" strokeWidth={2.5} fill="none" opacity={0.55} strokeLinecap="round" />
      <path d="M -50 -8 C -60 -16, -78 -16, -88 -8" stroke="#fffaf0" strokeWidth={2.5} fill="none" opacity={0.5} strokeLinecap="round" />
      {/* tubercles on the palm and bands on the legs: texture */}
      {(
        [
          [-60, 2],
          [-70, -4],
          [-76, 8],
          [-64, 14],
          [-54, 8],
          [-82, 0],
        ] as Pt[]
      ).map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={2.3} fill={SAND_LO} opacity={0.5} />
      ))}
      {(
        [
          [-30, 24],
          [-6, 30],
          [24, 30],
        ] as Pt[]
      ).map(([cx, cy], i) => (
        <circle key={`j${i}`} cx={cx} cy={cy} r={3.2} fill={SAND_LO} opacity={0.6} />
      ))}
      {EYES.map(([ex, ey], i) => (
        <g key={i} transform={`translate(${sway * 0.5} 0)`}>
          <ellipse cx={ex} cy={ey} rx={6} ry={7.5} fill="#1d1a17" />
          <circle cx={ex - 2} cy={ey - 3} r={2} fill="#ffffff" opacity={0.85} />
        </g>
      ))}
      {frost > 0.01 && (
        <g>
          {body(`url(#${id}-frost)`, ICE, frost * 0.6, false)}
          {FROST_SPECKS.map(([fx, fy], i) => {
            const u = clamp(frost * 1.6 - i / FROST_SPECKS.length);
            if (u <= 0) return null;
            const r = 3.4 * u;
            return (
              <g key={i} opacity={0.9 * u} stroke="#ffffff" strokeWidth={1.2} strokeLinecap="round">
                <line x1={fx - r} y1={fy} x2={fx + r} y2={fy} />
                <line x1={fx - r * 0.5} y1={fy - r * 0.87} x2={fx + r * 0.5} y2={fy + r * 0.87} />
                <line x1={fx - r * 0.5} y1={fy + r * 0.87} x2={fx + r * 0.5} y2={fy - r * 0.87} />
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}

/** A faint dashed outline of the crab where it stands: drawn over it to show it has not moved. */
export function CrabOutline({ x, y, s = 1, o = 1, color = ICE }: { x: number; y: number; s?: number; o?: number; color?: string }) {
  if (o <= 0.01) return null;
  const sw = 1.8 / s;
  const dash = `${6 / s} ${5 / s}`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o} fill="none" stroke={color} strokeWidth={sw} strokeDasharray={dash} strokeLinejoin="round">
      {[CARAPACE, PALM_BIG, FINGER_LOW, FINGER_UP, PALM_SMALL].map((d, i) => (
        <path key={i} d={d} transform="scale(1.08)" />
      ))}
      <ellipse cx={-30} cy={52} rx={104} ry={9} />
    </g>
  );
}

// ───────────────────────── the shell (the harness) ─────────────────────────
// A cone of whorls, each a band of rounded cards, winding up and back from the crab to a tip. The body whorl sits on
// the crab's back; every whorl past it is smaller. A shell with more cards has a longer spire. Crab-local frame.
const AXIS: Pt = [0.8, -0.6];
const ACROSS: Pt = [0.6, 0.8];
const ACROSS_DEG = (Math.atan2(ACROSS[1], ACROSS[0]) * 180) / Math.PI;
const BODY: Pt = [60, -32];
const R_BODY = 76;
const WHORL_SHRINK = 0.75;
const WHORL_CARDS = [3, 3, 2, 2, 1, 1, 1];
export const MAX_CARDS = WHORL_CARDS.reduce((a, b) => a + b, 0);
const whorlR = (k: number) => R_BODY * Math.pow(WHORL_SHRINK, k);
const WHORL_AT: Pt[] = (() => {
  const out: Pt[] = [];
  let d = 0;
  for (let k = 0; k < WHORL_CARDS.length; k++) {
    if (k > 0) d += 0.5 * (whorlR(k - 1) + whorlR(k));
    out.push([BODY[0] + AXIS[0] * d, BODY[1] + AXIS[1] * d]);
  }
  return out;
})();
export const SHELL_APEX: Pt = WHORL_AT[WHORL_AT.length - 1];
export type CardKind = 'prompt' | 'tool' | 'note' | 'skill' | 'check' | 'flow';

export interface SlotGeom {
  cx: number;
  cy: number;
  w: number;
  h: number;
  rot: number;
  /** the direction a card slides when it leaves */
  nx: number;
  ny: number;
  whorl: number;
}

// slot order within a whorl: the middle card first, then the sides. `wide` spreads the two-card whorls further apart,
// so a word written on each card stays clear of its neighbour's.
const makeSlots = (wide: boolean): SlotGeom[] => {
  const out: SlotGeom[] = [];
  WHORL_CARDS.forEach((m, k) => {
    const r = whorlR(k);
    const [cx, cy] = WHORL_AT[k];
    const order = m === 3 ? [1, 0, 2] : m === 2 ? [0, 1] : [0];
    const spread = m === 3 ? 0.95 : m === 2 ? (wide ? 1.0 : 0.52) : 0;
    for (const j of order) {
      const th = (j - (m - 1) / 2) * spread;
      const along = r * 0.9 * Math.sin(th);
      const lift = r * 0.16 * (1 - Math.cos(th));
      out.push({
        cx: cx + ACROSS[0] * along + AXIS[0] * lift,
        cy: cy + ACROSS[1] * along + AXIS[1] * lift,
        w: ((r * 2) / m) * (0.55 + 0.45 * Math.cos(th)) * (m === 1 ? 0.8 : 1.02),
        h: r * 0.92,
        rot: ACROSS_DEG + (th * 180) / Math.PI * 0.35,
        nx: -0.25,
        ny: -1,
        whorl: k,
      });
    }
  });
  return out;
};
const SLOTS: SlotGeom[] = makeSlots(false);
const SLOTS_WIDE: SlotGeom[] = makeSlots(true);

export const slotGeom = (i: number): SlotGeom => SLOTS[Math.min(i, SLOTS.length - 1)];

export interface CardState {
  kind: CardKind;
  /** 0..1 clicked in */
  p: number;
  /** 0..1 a glow on this card */
  glow?: number;
  /** 0..1 slid out, away from the shell */
  out?: number;
  /** 0..1 freshly added: paler, brighter */
  fresh?: number;
  /** 0..1 rejected: grey */
  grey?: number;
  /** 0..1 how much of the shell's `words` this card shows (default 1), so each kind can be named in turn */
  word?: number;
}

/** Three small steps joined by arrows: control flow. Centred on 0,0, `w` wide. */
export function FlowSteps({ w, color, o = 1 }: { w: number; color: string; o?: number }) {
  if (o <= 0.01) return null;
  const r = w * 0.1;
  const gap = (w - 6 * r) / 2;
  const xs = [-w / 2 + r, 0, w / 2 - r];
  const sw = Math.max(1.4, w * 0.035);
  return (
    <g opacity={o} stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      {xs.map((x, i) => (
        <rect key={i} x={x - r} y={-r} width={2 * r} height={2 * r} rx={r * 0.4} fill="none" />
      ))}
      {[0, 1].map((i) => {
        const a = xs[i] + r + gap * 0.18;
        const b = xs[i + 1] - r - gap * 0.18;
        const hd = Math.min(r * 0.55, gap * 0.35);
        return (
          <g key={`a${i}`} fill="none">
            <line x1={a} y1={0} x2={b} y2={0} />
            <path d={`M ${b - hd} ${-hd} L ${b} 0 L ${b - hd} ${hd}`} />
          </g>
        );
      })}
    </g>
  );
}

function CardIcon({ kind, w, h, o }: { kind: CardKind; w: number; h: number; o: number }) {
  const ink = SHELL_LO;
  const u = Math.min(w, h);
  if (u < 12) return null;
  if (kind === 'prompt') {
    return (
      <g opacity={o} stroke={ink} strokeWidth={Math.max(1.2, u * 0.07)} strokeLinecap="round">
        <line x1={-w * 0.26} y1={-h * 0.14} x2={w * 0.26} y2={-h * 0.14} />
        <line x1={-w * 0.26} y1={h * 0.08} x2={w * 0.12} y2={h * 0.08} />
      </g>
    );
  }
  if (kind === 'tool') {
    const r = u * 0.2;
    return (
      <g opacity={o} stroke={ink} strokeWidth={Math.max(1.4, u * 0.09)} strokeLinecap="round" fill="none">
        <line x1={-r} y1={r} x2={r * 0.6} y2={-r * 0.6} />
        <circle cx={r * 0.9} cy={-r * 0.9} r={r * 0.55} />
      </g>
    );
  }
  if (kind === 'note') {
    const r = u * 0.24;
    return (
      <g opacity={o} stroke={ink} strokeWidth={Math.max(1.2, u * 0.07)} fill="none" strokeLinejoin="round">
        <path d={`M ${-r} ${-r} L ${r * 0.4} ${-r} L ${r} ${-r * 0.4} L ${r} ${r} L ${-r} ${r} Z`} />
      </g>
    );
  }
  if (kind === 'flow') return <FlowSteps w={w * 0.78} color={ink} o={o} />;
  // skill and check both carry a tick: every added skill is a check
  const r = u * 0.22;
  return (
    <path
      d={`M ${-r} 0 L ${-r * 0.25} ${r * 0.7} L ${r} ${-r * 0.7}`}
      opacity={o}
      stroke={kind === 'check' ? '#1f5a37' : ink}
      strokeWidth={Math.max(1.6, u * 0.1)}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export interface ShellProps {
  id: string;
  cards: CardState[];
  /** 0..1 the whole shell glows */
  glow?: number;
  /** a slow phase for a gentle ripple through the cards */
  ripple?: number;
  /** 0..1 how much the ripple shows */
  rippleAmp?: number;
  /** 0..1 grey: a rejected harness */
  grey?: number;
  /** 0..1 a pale dashed outline only: not yet trusted */
  ghost?: number;
  /** 0..1 each card shows its kind as a word, upright, instead of its icon */
  words?: number;
  /** the words' size in the shell's local units */
  wordSize?: number;
  /** two-card whorls spread further apart, for when the cards carry words */
  wide?: boolean;
}

const KIND_WORD: Record<CardKind, string> = { prompt: 'prompt', tool: 'tool', note: 'note', skill: 'skill', check: 'check', flow: 'control flow' };

/** The harness, in the crab's local frame. Put it inside the same transform as the crab. */
export function ShellCards({ id, cards, glow = 0, ripple = 0, rippleAmp = 0, grey = 0, ghost = 0, words = 0, wordSize = 12, wide = false }: ShellProps) {
  const SL = wide ? SLOTS_WIDE : SLOTS;
  // a whorl shows once any of its cards is in
  const whorlP: number[] = WHORL_CARDS.map(() => 0);
  cards.forEach((c, i) => {
    if (i >= SL.length) return;
    const k = SL[i].whorl;
    whorlP[k] = Math.max(whorlP[k], clamp(c.p * 1.5) * (1 - clamp((c.out ?? 0) * 1.5 - 0.5)));
  });
  const solid = 1 - ghost * 0.85;
  const isGrey = grey > 0.5;
  const items: ReactNode[] = [];
  // the kind words go on top of every card, so a neighbour never hides one
  const wordItems: ReactNode[] = [];
  for (let k = WHORL_CARDS.length - 1; k >= 0; k--) {
    const wp = whorlP[k];
    if (wp <= 0.01) continue;
    const r = whorlR(k);
    const [cx, cy] = WHORL_AT[k];
    items.push(
      <g key={`w${k}`} transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${ACROSS_DEG.toFixed(1)})`} opacity={wp}>
        <ellipse cx={0} cy={3} rx={r * 1.1} ry={r * 0.58} fill="#000" opacity={0.3 * solid} />
        <ellipse
          cx={0}
          cy={0}
          rx={r * 1.08}
          ry={r * 0.56}
          fill={isGrey ? '#2c2826' : `url(#${id}-whorl)`}
          fillOpacity={solid}
          stroke={ghost > 0.01 ? SHELL_HI : isGrey ? '#5a524d' : '#c2476b'}
          strokeWidth={ghost > 0.01 ? 1.8 : 1.4}
          strokeDasharray={ghost > 0.01 ? '6 6' : undefined}
          strokeOpacity={ghost > 0.01 ? ghost : 0.7}
        />
      </g>,
    );
    const slotIdx: number[] = [];
    SL.forEach((g, i) => {
      if (g.whorl === k) slotIdx.push(i);
    });
    // sides first, middle on top
    const drawOrder = slotIdx.length === 3 ? [slotIdx[1], slotIdx[2], slotIdx[0]] : slotIdx;
    for (const i of drawOrder) {
      const c = cards[i];
      if (!c || c.p <= 0.01) continue;
      const g = SL[i];
      const pop = c.p < 1 ? 1 + 0.16 * Math.sin(Math.PI * c.p) : 1;
      const fall = (1 - clamp(c.p * 1.4)) * 70;
      const out = (c.out ?? 0) * 120;
      const rip = rippleAmp * Math.sin(ripple - i * 0.8) * 7;
      const x = g.cx + g.nx * (fall + out) + ACROSS[0] * rip * 0.3;
      const y = g.cy + g.ny * (fall + out + rip);
      const cg = clamp((c.grey ?? 0) + grey);
      const fill = cg > 0.5 ? `url(#${id}-cardgrey)` : (c.fresh ?? 0) > 0.5 ? `url(#${id}-cardnew)` : `url(#${id}-card)`;
      const op = clamp(c.p * 1.5) * (1 - clamp((c.out ?? 0) * 1.4 - 0.3)) * solid;
      const rr = Math.min(g.w, g.h) * 0.3;
      const cw = words * (c.word ?? 1);
      items.push(
        <g key={`c${i}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g.rot.toFixed(1)}) scale(${pop.toFixed(3)})`} opacity={op}>
          {(c.glow ?? 0) > 0.01 && (
            <rect x={-g.w / 2 - 7} y={-g.h / 2 - 7} width={g.w + 14} height={g.h + 14} rx={rr + 7} fill={cg > 0.5 ? '#ffffff' : SHELL_HI} opacity={0.5 * (c.glow ?? 0)} />
          )}
          <rect x={-g.w / 2} y={-g.h / 2 + 3} width={g.w} height={g.h} rx={rr} fill="#000" opacity={0.3} />
          <rect x={-g.w / 2} y={-g.h / 2} width={g.w} height={g.h} rx={rr} fill={fill} stroke={cg > 0.5 ? '#b5aea8' : SHELL_HI} strokeWidth={1.4} strokeOpacity={0.85} />
          <rect x={-g.w / 2 + 4} y={-g.h / 2 + 3} width={g.w - 8} height={g.h * 0.16} rx={rr * 0.6} fill="#ffffff" opacity={0.24} />
          {c.kind !== 'flow' && <CardIcon kind={c.kind} w={g.w} h={g.h} o={0.75 * (1 - cw)} />}
        </g>,
      );
      const lines = KIND_WORD[c.kind].split(' ');
      // the control flow card keeps its three steps under its words: upright, like the words
      if (c.kind === 'flow')
        wordItems.push(
          <g key={`f${i}`} transform={`translate(${x.toFixed(1)} ${(y + (cw > 0.01 ? wordSize * 1.25 * cw : 0)).toFixed(1)}) scale(${pop.toFixed(3)})`} opacity={op}>
            <FlowSteps w={Math.min(g.w, g.h) * 0.92} color={cg > 0.5 ? '#1e1a18' : '#3a0a1c'} o={0.85} />
          </g>,
        );
      if (cw > 0.01)
        wordItems.push(
          <g key={`t${i}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${pop.toFixed(3)})`} opacity={op * clamp((c.p - 0.75) * 4)}>
            {lines.map((t, j) => (
              <text
                key={j}
                x={0}
                y={(j - (lines.length - 1) / 2 - (c.kind === 'flow' ? 0.55 : 0)) * wordSize * 1.05}
                fontSize={wordSize}
                fontWeight={800}
                fontFamily={FONT}
                fill={cg > 0.5 ? '#1e1a18' : '#3a0a1c'}
                textAnchor="middle"
                dominantBaseline="middle"
                opacity={cw}
              >
                {t}
              </text>
            ))}
          </g>,
        );
    }
    if (ghost > 0.01) {
      for (const i of drawOrder) {
        const c = cards[i];
        if (!c || c.p <= 0.01) continue;
        const g = SL[i];
        items.push(
          <rect
            key={`g${i}`}
            x={-g.w / 2}
            y={-g.h / 2}
            width={g.w}
            height={g.h}
            rx={Math.min(g.w, g.h) * 0.3}
            fill="none"
            stroke={SHELL_HI}
            strokeWidth={1.6}
            strokeDasharray="5 4"
            opacity={ghost * 0.9}
            transform={`translate(${g.cx.toFixed(1)} ${g.cy.toFixed(1)}) rotate(${g.rot.toFixed(1)})`}
          />,
        );
      }
    }
  }
  const [gx, gy] = WHORL_AT[1];
  return (
    <g>
      {glow > 0.01 && <circle cx={gx} cy={gy} r={200} fill={`url(#${id}-glow)`} opacity={glow} />}
      {items}
      {wordItems}
    </g>
  );
}

/** Where slot i's card sits on the stage, for a crab at (x, y) scale s. */
export function slotOnStage(i: number, x: number, y: number, s: number): Pt {
  const g = slotGeom(i);
  return [x + g.cx * s, y + g.cy * s];
}

/** the centre of the shell on the stage */
export function shellCentre(x: number, y: number, s: number): Pt {
  const [cx, cy] = WHORL_AT[1];
  return [x + cx * s, y + cy * s];
}

export interface AgentProps extends CrabProps {
  cards: CardState[];
  shellGlow?: number;
  ripple?: number;
  rippleAmp?: number;
  grey?: number;
  ghost?: number;
  /** draw the crab at all (shell-only nodes in the tree leave it out) */
  crab?: boolean;
}

/** The whole agent: the crab and its shell of cards. */
export function Agent({ id, x, y, s = 1, frost = 0, life = 0, o = 1, cards, shellGlow = 0, ripple = 0, rippleAmp = 0, grey = 0, ghost = 0, crab = true }: AgentProps) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ShellCards id={id} cards={cards} glow={shellGlow} ripple={ripple} rippleAmp={rippleAmp} grey={grey} ghost={ghost} />
      </g>
      {crab && <Crab id={id} x={x} y={y} s={s} frost={frost} life={life} />}
    </g>
  );
}

/** a default harness: the first card is the prompt the book keeps coming back to */
export const BASE_KINDS: CardKind[] = ['prompt', 'tool', 'note', 'prompt', 'tool', 'note', 'prompt', 'note', 'tool', 'note', 'prompt', 'tool'];
export const cardsOf = (n: number, kinds: CardKind[] = BASE_KINDS): CardState[] =>
  Array.from({ length: n }, (_, i) => ({ kind: kinds[i % kinds.length], p: 1 }));

// ───────────────────────── the patient card ─────────────────────────
export interface PatientProps {
  id: string;
  /** centre */
  x: number;
  y: number;
  /** scale: 1 = 300 × 380 */
  s?: number;
  o?: number;
  /** 0..1 the Flu-Season chip is on */
  chip?: number;
  /** 0..1 the chip is only a dashed goal */
  goal?: number;
  /** 0..1 glow around the chip */
  chipGlow?: number;
  chipColor?: string;
  /** the chip's opacity alone, for fading it without shrinking it */
  chipO?: number;
}

export const PATIENT_W = 300;
export const PATIENT_H = 380;
/** the chip's centre, in the card's local frame */
export const CHIP_AT: Pt = [-34, 74];

/** One tall patient record from a clinical app, with an avatar, name lines and a tag row. */
export function Patient({ id, x, y, s = 1, o = 1, chip = 0, goal = 0, chipGlow = 0, chipColor = CHIP, chipO = 1 }: PatientProps) {
  if (o <= 0.01 || s <= 0.01) return null;
  const w = PATIENT_W;
  const h = PATIENT_H;
  const cp = clamp(chip);
  const pop = cp < 1 ? 0.6 + 0.4 * cp + 0.15 * Math.sin(Math.PI * cp) : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <rect x={-w / 2} y={-h / 2 + 8} width={w} height={h} rx={22} fill="#000" opacity={0.4} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={22} fill={`url(#${id}-paper)`} />
      {/* header band */}
      <path d={`M ${-w / 2} ${-h / 2 + 22} a 22 22 0 0 1 22 -22 h ${w - 44} a 22 22 0 0 1 22 22 v 40 h ${-w} Z`} fill="#d6cfc2" />
      <circle cx={-w / 2 + 26} cy={-h / 2 + 31} r={6} fill="#ff8a7a" />
      <circle cx={-w / 2 + 46} cy={-h / 2 + 31} r={6} fill="#ffd27a" />
      <circle cx={-w / 2 + 66} cy={-h / 2 + 31} r={6} fill="#8fd39a" />
      {/* avatar and name lines */}
      <circle cx={-w / 2 + 64} cy={-62} r={34} fill="#c9bfb0" />
      <circle cx={-w / 2 + 64} cy={-72} r={13} fill="#a99d8c" />
      <path d={`M ${-w / 2 + 40} ${-38} a 24 18 0 0 1 48 0 Z`} fill="#a99d8c" />
      <rect x={-w / 2 + 114} y={-82} width={140} height={14} rx={7} fill="#5d554b" />
      <rect x={-w / 2 + 114} y={-56} width={96} height={11} rx={5.5} fill="#a99d8c" />
      <rect x={-w / 2 + 28} y={0} width={w - 56} height={9} rx={4.5} fill="#cfc6b8" />
      <rect x={-w / 2 + 28} y={20} width={w - 96} height={9} rx={4.5} fill="#cfc6b8" />
      {/* the tag row */}
      <line x1={-w / 2 + 24} y1={46} x2={w / 2 - 24} y2={46} stroke="#d6cfc2" strokeWidth={2} />
      {goal > 0.01 && (
        <rect
          x={CHIP_AT[0] - 84}
          y={CHIP_AT[1] - 19}
          width={168}
          height={38}
          rx={19}
          fill="none"
          stroke="#4f86b3"
          strokeWidth={2.4}
          strokeDasharray="7 6"
          opacity={goal}
        />
      )}
      {chipGlow > 0.01 && <rect x={CHIP_AT[0] - 98} y={CHIP_AT[1] - 32} width={196} height={64} rx={32} fill={chipColor} opacity={0.35 * chipGlow} />}
      {cp > 0.01 && chipO > 0.01 && (
        <g transform={`translate(${CHIP_AT[0]} ${CHIP_AT[1]}) scale(${pop})`} opacity={clamp(cp * 1.6) * chipO}>
          <rect x={-84} y={-19} width={168} height={38} rx={19} fill={chipColor} />
          <circle cx={-62} cy={0} r={6} fill={CHIP_INK} opacity={0.7} />
          {s >= 0.82 ? (
            <text x={8} y={1} fontSize={22} fontWeight={700} fontFamily={FONT} fill={CHIP_INK} textAnchor="middle" dominantBaseline="middle">
              Flu-Season
            </text>
          ) : (
            <rect x={-44} y={-5} width={104} height={10} rx={5} fill={CHIP_INK} opacity={0.45} />
          )}
        </g>
      )}
      <rect x={-w / 2 + 28} y={118} width={w - 56} height={9} rx={4.5} fill="#e0d9cd" />
      <rect x={-w / 2 + 28} y={138} width={w - 120} height={9} rx={4.5} fill="#e0d9cd" />
    </g>
  );
}

// ───────────────────────── tiles, stamps, beads ─────────────────────────
export interface TileProps {
  id: string;
  x: number;
  y: number;
  size: number;
  /** 0 = dark outline, 1 = lit gold */
  lit: number;
  o?: number;
  /** a glow around it */
  glow?: number;
  /** a coloured ring */
  ring?: number;
  ringColor?: string;
  /** dimmed: pushed back while something else is looked at */
  dim?: number;
}

/** A task: lit warm gold when the agent solves it, a dark outline when it does not. x, y is the centre. */
export function Tile({ id, x, y, size, lit, o = 1, glow = 0, ring = 0, ringColor = INK, dim = 0 }: TileProps) {
  if (o <= 0.01) return null;
  const h = size / 2;
  const r = size * 0.2;
  return (
    <g opacity={o * (1 - dim * 0.75)}>
      {glow > 0.01 && <circle cx={x} cy={y} r={size * 1.4} fill={`url(#${id}-gglow)`} opacity={glow} />}
      <rect x={x - h} y={y - h} width={size} height={size} rx={r} fill="#1c1913" stroke={GOLD_LO} strokeWidth={Math.max(1.2, size * 0.045)} />
      {lit > 0.01 && <rect x={x - h} y={y - h} width={size} height={size} rx={r} fill={`url(#${id}-tile)`} opacity={lit} />}
      {ring > 0.01 && (
        <rect
          x={x - h - 5}
          y={y - h - 5}
          width={size + 10}
          height={size + 10}
          rx={r + 4}
          fill="none"
          stroke={ringColor}
          strokeWidth={Math.max(2, size * 0.07)}
          opacity={ring}
        />
      )}
    </g>
  );
}

export type StampKind = 'PASS' | 'FAIL' | 'DONE' | 'KEEP';
export const stampColor = (k: StampKind) => (k === 'FAIL' ? BAD : GOOD);

/** A checker's stamp: a rounded, slightly rotated badge that lands with a thump. */
export function Stamp({ x, y, kind, p, size = 34, rot = -8, color, dashed = false }: { x: number; y: number; kind: StampKind; p: number; size?: number; rot?: number; color?: string; /** a possibility, not a fact */ dashed?: boolean }) {
  if (p <= 0.01) return null;
  const c = color ?? stampColor(kind);
  const k = p < 1 ? 1.7 - 0.7 * clamp(p * 1.25) : 1;
  const w = size * (kind.length * 0.78 + 0.9);
  const h = size * 1.5;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} opacity={clamp(p * 2)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={size * 0.3} fill="#0f0d0b" fillOpacity={0.55} stroke={c} strokeWidth={size * 0.12} strokeDasharray={dashed ? `${size * 0.36} ${size * 0.24}` : undefined} />
      <text x={0} y={size * 0.05} fontSize={size} fontWeight={800} fontFamily={FONT} fill={c} textAnchor="middle" dominantBaseline="middle" letterSpacing={size * 0.06}>
        {kind}
      </text>
    </g>
  );
}

/** a small tick or cross mark on a tile */
export function Mark({ x, y, ok, p, size = 14 }: { x: number; y: number; ok: boolean; p: number; size?: number }) {
  if (p <= 0.01) return null;
  const r = size;
  return (
    <g opacity={clamp(p * 2)} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * clamp(p)})`}>
      <circle r={r} fill={ok ? GOOD : BAD} />
      {ok ? (
        <path d={`M ${-r * 0.45} 0 L ${-r * 0.1} ${r * 0.38} L ${r * 0.5} ${-r * 0.38}`} stroke="#0e2417" strokeWidth={r * 0.26} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d={`M ${-r * 0.38} ${-r * 0.38} L ${r * 0.38} ${r * 0.38} M ${r * 0.38} ${-r * 0.38} L ${-r * 0.38} ${r * 0.38}`} stroke="#2a0c08" strokeWidth={r * 0.26} strokeLinecap="round" />
      )}
    </g>
  );
}

export type BeadIcon = 'act' | 'shot' | 'reload' | 'check' | 'list' | 'install' | 'think' | 'none';

/** a small reload arrow: a circle three quarters round with a head */
export function ReloadArrow({ x, y, r, color = INK, w = 3, rot = 0, o = 1 }: { x: number; y: number; r: number; color?: string; w?: number; rot?: number; o?: number }) {
  if (o <= 0.01) return null;
  const a0 = -Math.PI * 0.35;
  const a1 = Math.PI * 1.25;
  const p0: Pt = [r * Math.cos(a0), r * Math.sin(a0)];
  const p1: Pt = [r * Math.cos(a1), r * Math.sin(a1)];
  const head = r * 0.55;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M ${p0[0]} ${p0[1]} A ${r} ${r} 0 1 1 ${p1[0]} ${p1[1]}`} />
      <path d={`M ${p0[0] - head * 0.1} ${p0[1] - head} L ${p0[0]} ${p0[1]} L ${p0[0] - head} ${p0[1] + head * 0.1}`} />
    </g>
  );
}

function BeadGlyph({ icon, r }: { icon: BeadIcon; r: number }) {
  const ink = '#0b2436';
  const sw = Math.max(1.4, r * 0.14);
  if (icon === 'none' || r < 7) return null;
  if (icon === 'check')
    return <path d={`M ${-r * 0.45} 0 L ${-r * 0.1} ${r * 0.38} L ${r * 0.5} ${-r * 0.38}`} stroke="#0d3a20" strokeWidth={sw * 1.3} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  if (icon === 'reload') return <ReloadArrow x={0} y={0} r={r * 0.45} color={ink} w={sw} />;
  if (icon === 'shot')
    return (
      <g stroke={ink} strokeWidth={sw} fill="none" strokeLinejoin="round">
        <rect x={-r * 0.5} y={-r * 0.3} width={r} height={r * 0.66} rx={r * 0.12} />
        <circle cx={0} cy={r * 0.03} r={r * 0.2} />
      </g>
    );
  if (icon === 'list')
    return (
      <g stroke={ink} strokeWidth={sw} strokeLinecap="round">
        <line x1={-r * 0.4} y1={-r * 0.25} x2={r * 0.4} y2={-r * 0.25} />
        <line x1={-r * 0.4} y1={0.05 * r} x2={r * 0.4} y2={0.05 * r} />
        <line x1={-r * 0.4} y1={r * 0.35} x2={r * 0.15} y2={r * 0.35} />
      </g>
    );
  if (icon === 'install')
    return (
      <g stroke={ink} strokeWidth={sw} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={`M 0 ${-r * 0.45} L 0 ${r * 0.2} M ${-r * 0.3} ${-r * 0.05} L 0 ${r * 0.22} L ${r * 0.3} ${-r * 0.05}`} />
        <line x1={-r * 0.42} y1={r * 0.45} x2={r * 0.42} y2={r * 0.45} />
      </g>
    );
  if (icon === 'think')
    return (
      <g fill={ink}>
        <circle cx={-r * 0.3} cy={0} r={r * 0.11} />
        <circle cx={0} cy={0} r={r * 0.11} />
        <circle cx={r * 0.3} cy={0} r={r * 0.11} />
      </g>
    );
  // act: a pointer
  return <path d={`M ${-r * 0.25} ${-r * 0.45} L ${r * 0.35} ${r * 0.05} L ${0.02 * r} ${r * 0.1} L ${r * 0.18} ${r * 0.45} L ${-r * 0.25} ${r * 0.2} Z`} fill={ink} />;
}

/** One agent step: a shaded bead on a strip, with a small glyph. */
export function Bead({ id, x, y, r, icon = 'none', p = 1, glow = 0, tint }: { id: string; x: number; y: number; r: number; icon?: BeadIcon; p?: number; glow?: number; tint?: string }) {
  if (p <= 0.01) return null;
  const k = p < 1 ? 0.4 + 0.6 * p + 0.2 * Math.sin(Math.PI * p) : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={clamp(p * 2)}>
      {glow > 0.01 && <circle r={r * 2.4} fill={`url(#${id}-${tint === GOOD ? 'okglow' : 'bglow'})`} opacity={glow} />}
      <circle r={r} fill={tint ?? `url(#${id}-bead)`} stroke="#d8f1ff" strokeOpacity={0.5} strokeWidth={1.2} />
      <ellipse cx={-r * 0.3} cy={-r * 0.38} rx={r * 0.32} ry={r * 0.18} fill="#ffffff" opacity={0.35} transform={`rotate(-30 ${-r * 0.3} ${-r * 0.38})`} />
      <BeadGlyph icon={icon} r={r} />
    </g>
  );
}

/** an SVG path through points */
export function pathD(pts: Pt[], close = false) {
  return pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';
}

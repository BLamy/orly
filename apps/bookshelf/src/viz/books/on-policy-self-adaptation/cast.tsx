// The Lowest Fifth: the recurring cast.
// The student's response is always a row of tall blue glass cards, one per token, each with a pale bar inside it
// for how likely the student thought that token was. The teacher is amber. A push down is a coral arrow out of a
// card, as long as its push. Entropy is a violet strip at the foot of a card. Ignored tokens dim to a quarter.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const BLUE = '#1f6fb2';
export const BLUE_LIT = '#62b4f0';
export const BLUE_TOP = '#2c86cf';
export const BLUE_DEEP = '#0c2747';
export const BAR = '#cfeaff';
export const BAR_LO = '#6ab8f2';
export const GREY_TOP = '#5a6577';
export const GREY_DEEP = '#232a36';
export const AMBER = '#fbbf24';
export const AMBER_DEEP = '#7a5610';
export const CORAL = '#fb7185';
export const CORAL_LIT = '#ffb3be';
export const VIOLET = '#a78bfa';
export const VIOLET_LIT = '#d4c5ff';
export const GREEN = '#34d399';
export const SOFT = '#eef3fa';
export const DIM = '#9fb1c8';
export const HALO = 'var(--bp-bg, #0a0e1a)';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small arithmetic ───────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
/** a minus sign that reads as one */
export const neg = (v: number, digits = 1) => `−${Math.abs(v).toFixed(digits)}`;

// ── text ───────────────────────────────────────────────────────────────────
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
      fontSize={size}
      fontFamily={family}
      fontWeight={weight}
      fill={color}
      opacity={Math.min(1, opacity)}
      textAnchor={anchor}
      stroke={HALO}
      strokeWidth={size * 0.18}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

/** The corner badge that says the tokens and values are made up. */
export function ExampleBadge({ text = 'an example', opacity = 1, x = 1236, y = 62 }: { text?: string; opacity?: number; x?: number; y?: number }) {
  if (opacity <= 0.01) return null;
  const w = text.length * 12.5 + 34;
  return (
    <g opacity={opacity}>
      <rect x={x - w} y={y - 27} width={w} height={38} rx={19} fill="rgba(148,163,184,0.12)" stroke="rgba(203,213,225,0.45)" strokeWidth={1.5} strokeDasharray="5 4" />
      <Label x={x - w / 2} y={y} text={text} size={22} color={DIM} weight={600} />
    </g>
  );
}

// ── paints ─────────────────────────────────────────────────────────────────
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-card`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={BLUE_TOP} />
        <stop offset="0.55" stopColor="#174f86" />
        <stop offset="1" stopColor={BLUE_DEEP} />
      </linearGradient>
      <linearGradient id={`${id}-grey`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={GREY_TOP} />
        <stop offset="1" stopColor={GREY_DEEP} />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.22" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${id}-bar`} x1="0" x2="0" y1="1" y2="0">
        <stop offset="0" stopColor={BAR_LO} />
        <stop offset="1" stopColor={BAR} />
      </linearGradient>
      <linearGradient id={`${id}-ent`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#7c5ce0" />
        <stop offset="1" stopColor={VIOLET_LIT} />
      </linearGradient>
      <linearGradient id={`${id}-push`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={CORAL_LIT} />
        <stop offset="1" stopColor={CORAL} />
      </linearGradient>
      <linearGradient id={`${id}-amber`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#ffd56a" />
        <stop offset="1" stopColor="#d99a12" />
      </linearGradient>
      <radialGradient id={`${id}-pool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={BLUE} stopOpacity="0.30" />
        <stop offset="0.6" stopColor={BLUE} stopOpacity="0.08" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-coralpool`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={CORAL} stopOpacity="0.45" />
        <stop offset="1" stopColor={CORAL} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A soft pool of light under the hero. */
export function Pool({ id, cx, cy, rx, ry, opacity = 1 }: { id: string; cx: number; cy: number; rx: number; ry: number; opacity?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-pool)`} opacity={opacity} />;
}

// ── the token card ─────────────────────────────────────────────────────────
export interface CardProps {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** the token's text */
  text: string;
  textSize?: number;
  /** likelihood, 0..1 of the bar area; the bar is drawn only when barGrow > 0 */
  bar?: number;
  barGrow?: number;
  /** 0 blue response card, 1 grey prompt card */
  grey?: number;
  /** 0..1 how much the card is shown at all (draw-in) */
  show?: number;
  /** brightness multiplier: 1 normal, 0.25 ignored */
  bright?: number;
  /** coral outline 0..1 */
  coral?: number;
  /** entropy strip, 0..1 of the card width, and how far it has grown */
  ent?: number;
  entGrow?: number;
  /** where the sheen is, 0..1 across the card (outside = none) */
  sheen?: number;
  /** extra glow 0..1 */
  glow?: number;
  /** how far the token text sits from the top when there is no bar: 0 centred, 1 at the top */
  textTop?: number;
  children?: ReactNode;
}

export function TokenCard({
  id,
  x,
  y,
  w,
  h,
  text,
  textSize = 30,
  bar = 0,
  barGrow = 0,
  grey = 0,
  show = 1,
  bright = 1,
  coral = 0,
  ent = 0,
  entGrow = 0,
  sheen = -1,
  glow = 0,
  textTop = 1,
  children,
}: CardProps) {
  if (show <= 0.01) return null;
  const r = Math.min(16, w * 0.2);
  const s = 0.6 + 0.4 * smooth(show);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const padX = Math.max(8, w * 0.22);
  const barTop = y + textSize * 1.65;
  const barBot = y + h - (entGrow > 0 ? 34 : 14);
  const barH = Math.max(0, barBot - barTop);
  const textY = lerp(cy + textSize * 0.35, y + textSize * 1.12, textTop);
  return (
    <g opacity={smooth(show)} transform={`translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})`}>
      {glow > 0.01 && (
        <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={r + 8} fill={`url(#${id}-coralpool)`} opacity={glow} />
      )}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id}-card)`} opacity={1 - grey} />
      {grey > 0.01 && <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id}-grey)`} opacity={grey} />}
      {sheen > -0.3 && sheen < 1.3 && (
        <rect x={x + (sheen - 0.5) * w * 1.6} y={y + 2} width={w * 0.9} height={h - 4} rx={r} fill={`url(#${id}-sheen)`} clipPath={undefined} opacity={clamp01(1 - Math.abs(sheen - 0.5) * 1.4)} />
      )}
      <rect
        x={x + 0.75}
        y={y + 0.75}
        width={w - 1.5}
        height={h - 1.5}
        rx={r}
        fill="none"
        stroke={mix(mix(BLUE_LIT, '#8592a6', grey), CORAL, coral)}
        strokeWidth={1.5 + coral * 2.5}
        opacity={0.85}
      />
      <rect x={x + r * 0.6} y={y + 1.5} width={w - r * 1.2} height={2} rx={1} fill="#ffffff" opacity={0.35} />
      {barGrow > 0.01 && barH > 4 && (
        <g>
          <rect x={x + padX} y={barTop} width={w - padX * 2} height={barH} rx={4} fill="#06182c" opacity={0.55} />
          <rect
            x={x + padX}
            y={barBot - barH * bar * smooth(barGrow)}
            width={w - padX * 2}
            height={Math.max(2, barH * bar * smooth(barGrow))}
            rx={4}
            fill={`url(#${id}-bar)`}
          />
        </g>
      )}
      {entGrow > 0.01 && (
        <g>
          <rect x={x + 8} y={y + h - 24} width={w - 16} height={13} rx={6.5} fill="#1a1236" opacity={0.85} />
          <rect x={x + 8} y={y + h - 24} width={Math.max(8, (w - 16) * ent * smooth(entGrow))} height={13} rx={6.5} fill={`url(#${id}-ent)`} />
        </g>
      )}
      {bright < 0.99 && <rect x={x} y={y} width={w} height={h} rx={r} fill="#050912" opacity={(1 - bright) * 0.82} />}
      <text
        x={cx}
        y={textY}
        fontSize={textSize}
        fontFamily={mono}
        fontWeight={700}
        fill={mix(SOFT, '#56657c', (1 - bright) / 0.75)}
        textAnchor="middle"
      >
        {text}
      </text>
      {children}
    </g>
  );
}

// ── the push down ──────────────────────────────────────────────────────────
/** A coral arrow pointing down from (x, y), `len` long. */
export function PushArrow({ id, x, y, len, width = 22, opacity = 1 }: { id: string; x: number; y: number; len: number; width?: number; opacity?: number }) {
  if (opacity <= 0.01 || len < 2) return null;
  const head = Math.min(len, width * 1.3);
  const shaft = width * 0.42;
  const yb = y + len;
  const d = `M${x - shaft / 2},${y} L${x + shaft / 2},${y} L${x + shaft / 2},${yb - head} L${x + width / 2},${yb - head} L${x},${yb} L${x - width / 2},${yb - head} L${x - shaft / 2},${yb - head} Z`;
  return (
    <g opacity={opacity}>
      <path d={d} fill={CORAL} opacity={0.25} transform={`translate(0 2) scale(1)`} stroke={CORAL} strokeWidth={8} strokeLinejoin="round" />
      <path d={d} fill={`url(#${id}-push)`} />
    </g>
  );
}

/** A coral arrow pointing right from (x, y), `len` long (used for a push drawn sideways). */
export function ArrowHead({ x, y, angle, size = 14, color = SOFT, opacity = 1 }: { x: number; y: number; angle: number; size?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const a = angle;
  const p1 = [x - size * Math.cos(a - 0.45), y - size * Math.sin(a - 0.45)];
  const p2 = [x - size * Math.cos(a + 0.45), y - size * Math.sin(a + 0.45)];
  return <path d={`M${x},${y} L${p1[0]},${p1[1]} L${p2[0]},${p2[1]} Z`} fill={color} opacity={opacity} />;
}

// ── the teacher ────────────────────────────────────────────────────────────
export function TeacherBadge({ id, x, y, show = 1, ghost = 0, label = 'TEACHER', sub }: { id: string; x: number; y: number; show?: number; ghost?: number; label?: string; sub?: string }) {
  if (show <= 0.01) return null;
  const w = 250;
  const h = 64;
  const s = 0.7 + 0.3 * smooth(show);
  return (
    <g opacity={smooth(show)} transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={`url(#${id}-amber)`} opacity={1 - ghost} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill="none" stroke={AMBER} strokeWidth={2.5} strokeDasharray={ghost > 0.5 ? '9 7' : undefined} opacity={1 - ghost * 0.45} />
      <text x={0} y={12} fontSize={32} fontFamily={ui} fontWeight={800} letterSpacing={3} textAnchor="middle" fill={ghost > 0.5 ? AMBER : '#2a1c02'} opacity={1 - ghost * 0.5}>
        {label}
      </text>
      {sub && <Label x={0} y={h / 2 + 34} text={sub} size={24} color={AMBER} opacity={1} />}
    </g>
  );
}

/** A small amber-rimmed score pill: ▲ in green or ▼ in coral, or a ghost outline. */
export function ScorePill({ x, y, up, show = 1, ghost = 0, flip = 0, grey = 0 }: { x: number; y: number; up: boolean; show?: number; ghost?: number; flip?: number; grey?: number }) {
  if (show <= 0.01) return null;
  // flip runs 0 → 1: the pill squashes flat and opens the other way up
  const sy = Math.abs(Math.cos(Math.PI * clamp01(flip)));
  const isUp = flip > 0.5 ? !up : up;
  const col = mix(isUp ? GREEN : CORAL, '#8592a6', grey);
  const w = 50;
  const h = 34;
  const tri = isUp ? 'M0,-8 L9,7 L-9,7 Z' : 'M0,8 L9,-7 L-9,-7 Z';
  return (
    <g opacity={smooth(show)} transform={`translate(${x} ${y}) scale(1 ${Math.max(0.04, sy)})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill="#1d1606" opacity={0.9 * (1 - ghost)} stroke={mix(AMBER, '#8592a6', grey)} strokeWidth={2} strokeDasharray={ghost > 0.5 ? '4 4' : undefined} />
      <path d={tri} fill={col} opacity={1 - ghost} transform="scale(1.15)" />
    </g>
  );
}

/** A strike-through line drawn across a chip, 0..1. */
export function Strike({ x1, x2, y, p, color = CORAL }: { x1: number; x2: number; y: number; p: number; color?: string }) {
  if (p <= 0.01) return null;
  return <line x1={x1} y1={y + 6} x2={lerp(x1, x2, smooth(p))} y2={y - 6 + 12 * (1 - smooth(p))} stroke={color} strokeWidth={5} strokeLinecap="round" />;
}

/** A flat chip with a word in it. */
export function Chip({ x, y, text, color = SOFT, show = 1, size = 28, fill = 'rgba(148,163,184,0.12)', stroke = 'rgba(203,213,225,0.5)' }: { x: number; y: number; text: string; color?: string; show?: number; size?: number; fill?: string; stroke?: string }) {
  if (show <= 0.01) return null;
  const w = text.length * size * 0.56 + 40;
  const h = size * 1.75;
  return (
    <g opacity={smooth(show)} transform={`translate(${x} ${y + (1 - smooth(show)) * -16})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={stroke} strokeWidth={2} />
      <text x={0} y={size * 0.35} fontSize={size} fontFamily={ui} fontWeight={650} fill={color} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

/** Width of a chip, so strikes can match. */
export const chipW = (text: string, size = 28) => text.length * size * 0.56 + 40;

/** Faint drifting motes behind the stage: the slow life underneath. */
export function Motes({ pts, t, opacity = 1 }: { pts: { x: number; y: number; r: number; v: number; ph: number }[]; t: number; opacity?: number }) {
  return (
    <g opacity={opacity}>
      {pts.map((p, i) => {
        const yy = ((p.y - t * p.v) % 720 + 720) % 720;
        const xx = p.x + Math.sin(t * 0.3 + p.ph) * 14;
        return <circle key={i} cx={xx} cy={yy} r={p.r} fill={BLUE_LIT} opacity={0.12 + 0.1 * Math.sin(t * 0.7 + p.ph)} />;
      })}
    </g>
  );
}

export function makeMotes(rand: () => number, n = 36) {
  return Array.from({ length: n }, () => ({
    x: 40 + rand() * 1200,
    y: rand() * 720,
    r: 1 + rand() * 2.2,
    v: 4 + rand() * 10,
    ph: rand() * 6.28,
  }));
}

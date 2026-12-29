// Agent Patterns: the recurring cast. The amber PARENT ring that lights and drains, the teal workers that pulse and
// get checked, the cream tractor-feed tape the parent prints its state onto (newest row on top, outlined amber), the
// gold wake pulse, white cards, red stop marks, and the small timing helpers every chapter uses.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const INK = '#eef2f7';
export const SOFT = '#c6d0de';
export const DIM = '#97a6bd';
export const AMBER = '#c79100';
export const AMBER_LIT = '#f3c445';
export const AMBER_TEXT = '#f5c84c';
export const TEAL = '#2a9d8f';
export const TEAL_LIT = '#5fd6c6';
export const CREAM = '#f4ecd8';
export const PAPER_INK = '#1d2230';
export const GOLD = '#ffd23f';
export const RED = '#d1495b';
export const RED_TEXT = '#f2737f';
export const GREEN = '#34d399';
export const DARK_RING = '#7d879a';
export const NAVY = '#0c1424';
// role colours (chapter 1 and 5): optimist green, pessimist red, pragmatist blue
export const OPT = '#5ccf8a';
export const PESS = '#f07a86';
export const PRAG = '#6aa8f0';
// the same three, dark enough to read on the cream tape
export const OPT_INK = '#1c7a46';
export const PESS_INK = '#b3263a';
export const PRAG_INK = '#2459a6';
export const AMBER_INK = '#8a5a00';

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
/** a single soft pulse 0→1→0 starting at `at` */
export const blip = (T: number, at: number, dur = 0.9) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};
/** piecewise: the value of the last step whose time has come */
export function stepAt<V>(T: number, steps: [number, V][], before: V): V {
  let v = before;
  for (const [t, s] of steps) if (T >= t) v = s;
  return v;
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

/** a point on a quadratic bezier */
export type P = [number, number];
export function qbez(a: P, c: P, b: P, u: number): P {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
}
export const qpath = (a: P, c: P, b: P) => `M ${a[0]} ${a[1]} Q ${c[0]} ${c[1]} ${b[0]} ${b[1]}`;

// ── text ───────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  italic = false,
  spacing,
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
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      letterSpacing={spacing}
      opacity={opacity}
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

/** "an example" and its kin: one small, readable note beside made-up values. */
export function Example({ x, y, opacity = 1, children = 'an example', anchor = 'middle' }: {
  x: number;
  y: number;
  opacity?: number;
  children?: ReactNode;
  anchor?: 'start' | 'middle' | 'end';
}) {
  return (
    <Txt x={x} y={y} size={22} color={DIM} weight={500} italic opacity={opacity} anchor={anchor}>
      {children}
    </Txt>
  );
}

/** a word with a red line struck through it, drawn left to right by `strike` */
export function Struck({ x, y, children, size = 30, strike, opacity = 1, width }: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  strike: number;
  opacity?: number;
  /** text width, for the line */
  width: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <Txt x={x} y={y} size={size} color={mix('#c6d0de', '#7d879a', strike)} weight={600}>
        {children}
      </Txt>
      {strike > 0 && (
        <line
          x1={x - width / 2 - 6}
          y1={y + 1}
          x2={x - width / 2 - 6 + (width + 12) * strike}
          y2={y + 1}
          stroke={RED}
          strokeWidth={5}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

// ── shared gradients (ids are per chapter) ─────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-ring`} cx="0.42" cy="0.36" r="0.7">
        <stop offset="0" stopColor="#ffe08a" />
        <stop offset="0.45" stopColor={AMBER_LIT} />
        <stop offset="0.85" stopColor={AMBER} />
        <stop offset="1" stopColor="#8f6500" />
      </radialGradient>
      <radialGradient id={`${uid}-halo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(AMBER_LIT, 0.55)} />
        <stop offset="0.5" stopColor={rgba(AMBER_LIT, 0.16)} />
        <stop offset="1" stopColor={rgba(AMBER_LIT, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-gold`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(GOLD, 0.95)} />
        <stop offset="0.35" stopColor={rgba(GOLD, 0.4)} />
        <stop offset="1" stopColor={rgba(GOLD, 0)} />
      </radialGradient>
      <linearGradient id={`${uid}-worker`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#47c2b1" />
        <stop offset="0.5" stopColor={TEAL} />
        <stop offset="1" stopColor="#1b6a61" />
      </linearGradient>
      <linearGradient id={`${uid}-workerRed`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e2707e" />
        <stop offset="0.5" stopColor={RED} />
        <stop offset="1" stopColor="#8e2534" />
      </linearGradient>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#e6dcc2" />
        <stop offset="0.06" stopColor={CREAM} />
        <stop offset="0.94" stopColor={CREAM} />
        <stop offset="1" stopColor="#e6dcc2" />
      </linearGradient>
      <radialGradient id={`${uid}-spot`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="rgba(120,150,200,0.10)" />
        <stop offset="1" stopColor="rgba(120,150,200,0)" />
      </radialGradient>
      <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#e9edf3" />
      </linearGradient>
    </defs>
  );
}

/** a soft light pool behind the hero, so it sits in the dark rather than on it */
export function Spot({ uid, x, y, rx, ry, opacity = 1 }: { uid: string; x: number; y: number; rx: number; ry: number; opacity?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${uid}-spot)`} opacity={opacity} />;
}

// ── the parent ─────────────────────────────────────────────────────────────
/**
 * The PARENT ring. `lit` 1 is solid glowing amber; 0 is a hollow grey outline. In between, the amber drains from the
 * top down like a level falling, so going dark is something you see happen. `breathe` is a slow 0..1 phase.
 */
export function ParentRing({ uid, x, y, r, lit, opacity = 1, label = 'PARENT', breathe = 0, flash = 0 }: {
  uid: string;
  x: number;
  y: number;
  r: number;
  lit: number;
  opacity?: number;
  label?: string;
  breathe?: number;
  flash?: number;
}) {
  if (opacity <= 0.01) return null;
  const L = clamp01(lit);
  const level = y + r - 2 * r * L; // amber fills from y+r up to this
  const clip = `${uid}-ringclip`;
  const b = 0.5 + 0.5 * Math.sin(breathe * Math.PI * 2);
  const size = Math.round(r * 0.36);
  return (
    <g opacity={opacity}>
      {L > 0.01 && (
        <circle cx={x} cy={y} r={r * (1.9 + 0.12 * b + 0.25 * flash)} fill={`url(#${uid}-halo)`} opacity={L * (0.8 + 0.2 * b)} />
      )}
      <defs>
        <clipPath id={clip}>
          <rect x={x - r - 4} y={level} width={2 * r + 8} height={y + r + 4 - level} />
        </clipPath>
      </defs>
      {/* the dark body: a hollow outline */}
      <circle cx={x} cy={y} r={r} fill={NAVY} stroke={DARK_RING} strokeWidth={5} />
      <circle cx={x} cy={y} r={r - 12} fill="none" stroke={rgba(DARK_RING, 0.35)} strokeWidth={2} />
      {/* the amber that fills it */}
      {L > 0.001 && (
        <g clipPath={`url(#${clip})`}>
          <circle cx={x} cy={y} r={r} fill={`url(#${uid}-ring)`} />
          <circle cx={x} cy={y} r={r - 3} fill="none" stroke="#ffe7a3" strokeWidth={5} />
          <circle cx={x} cy={y} r={r - 12} fill="none" stroke="rgba(255,240,200,0.45)" strokeWidth={2} />
          <ellipse cx={x - r * 0.32} cy={y - r * 0.42} rx={r * 0.38} ry={r * 0.18} fill="rgba(255,255,255,0.32)" transform={`rotate(-28 ${x - r * 0.32} ${y - r * 0.42})`} />
        </g>
      )}
      {L > 0.01 && L < 0.99 && (
        <line x1={x - Math.sqrt(Math.max(0, r * r - (level - y) ** 2))} y1={level} x2={x + Math.sqrt(Math.max(0, r * r - (level - y) ** 2))} y2={level} stroke="#ffe7a3" strokeWidth={3} />
      )}
      <Txt x={x} y={y + 2} size={size} weight={800} color={mix('#aeb7c8', '#2a1c00', L)} spacing={1.5}>
        {label}
      </Txt>
    </g>
  );
}

// ── a worker ───────────────────────────────────────────────────────────────
export function Worker({ uid, x, y, w, h, label, size = 26, opacity = 1, work = 0, phase = 0, done = 0, fail = 0, tag, ghost = 0, scale = 1, sub, subSize = 20 }: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  size?: number;
  opacity?: number;
  /** 0..1 how much it is visibly working (pulse rings) */
  work?: number;
  /** running phase for the pulse */
  phase?: number;
  /** 0..1 check mark */
  done?: number;
  /** 0..1 turns red with a cross */
  fail?: number;
  /** colour strip on top: its role */
  tag?: { color: string; u: number };
  /** 0..1 drawn as a dashed empty seat instead of a solid body */
  ghost?: number;
  scale?: number;
  sub?: string;
  subSize?: number;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const rx = Math.min(18, h * 0.22);
  const p = ((phase % 1) + 1) % 1;
  const body = 1 - ghost;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${scale})`}>
      {work > 0.01 && body > 0.5 && (
        <rect
          x={-w / 2 - 4 - 16 * p}
          y={-h / 2 - 4 - 16 * p}
          width={w + 8 + 32 * p}
          height={h + 8 + 32 * p}
          rx={rx + 8 * p}
          fill="none"
          stroke={TEAL_LIT}
          strokeWidth={3}
          opacity={work * (1 - p) * 0.7}
        />
      )}
      {ghost > 0.01 && (
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={rx} fill={rgba(TEAL, 0.08)} stroke={TEAL_LIT} strokeWidth={3} strokeDasharray="10 8" strokeDashoffset={-phase * 36} opacity={ghost} />
      )}
      {body > 0.01 && (
        <g opacity={body}>
          <rect x={-w / 2} y={-h / 2 + 6} width={w} height={h} rx={rx} fill="rgba(0,0,0,0.35)" />
          <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={rx} fill={`url(#${uid}-worker)`} stroke={TEAL_LIT} strokeWidth={2} />
          {fail > 0.01 && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={rx} fill={`url(#${uid}-workerRed)`} stroke="#f29aa5" strokeWidth={2} opacity={fail} />}
          <rect x={-w / 2 + 6} y={-h / 2 + 4} width={w - 12} height={h * 0.32} rx={rx - 4} fill="rgba(255,255,255,0.13)" />
          {tag && tag.u > 0.01 && (
            <rect x={-w / 2 + 10} y={-h / 2 + 8} width={(w - 20) * tag.u} height={8} rx={4} fill={tag.color} />
          )}
        </g>
      )}
      {label && (
        <Txt x={0} y={sub ? -subSize * 0.55 : 2} size={size} weight={700} color={ghost > 0.5 ? TEAL_LIT : '#ffffff'}>
          {label}
        </Txt>
      )}
      {sub && body > 0.5 && (
        <Txt x={0} y={size * 0.62} size={subSize} weight={600} color="#e3fbf6" font={mono}>
          {sub}
        </Txt>
      )}
      {done > 0.01 && <Check x={w / 2 - 4} y={-h / 2 + 4} r={17} u={done} />}
      {fail > 0.01 && <Cross x={w / 2 - 4} y={-h / 2 + 4} r={17} u={fail} badge />}
    </g>
  );
}

/** a green check badge; `u` 0..1 pops it in */
export function Check({ x, y, r = 16, u, color = GREEN }: { x: number; y: number; r?: number; u: number; color?: string }) {
  if (u <= 0.01) return null;
  const k = ease.pop(clamp01(u));
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <circle r={r + 3} fill={NAVY} />
      <circle r={r} fill={color} />
      <path d={`M ${-r * 0.45} ${0} L ${-r * 0.1} ${r * 0.35} L ${r * 0.5} ${-r * 0.35}`} fill="none" stroke="#0b2a1e" strokeWidth={r * 0.26} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** the red stop mark. As a badge it sits in a red disc; otherwise it is a big drawn X. */
export function Cross({ x, y, r = 30, u, badge = false, width }: { x: number; y: number; r?: number; u: number; badge?: boolean; width?: number }) {
  if (u <= 0.01) return null;
  const a = clamp01(u * 2);
  const b = clamp01(u * 2 - 1);
  const s = badge ? r * 0.42 : r;
  const sw = width ?? (badge ? r * 0.24 : Math.max(6, r * 0.18));
  return (
    <g transform={`translate(${x} ${y})`}>
      {badge && <circle r={r + 3} fill={NAVY} />}
      {badge && <circle r={r} fill={RED} />}
      <line x1={-s} y1={-s} x2={-s + 2 * s * a} y2={-s + 2 * s * a} stroke={badge ? '#ffffff' : RED} strokeWidth={sw} strokeLinecap="round" />
      {b > 0 && <line x1={s} y1={-s} x2={s - 2 * s * b} y2={-s + 2 * s * b} stroke={badge ? '#ffffff' : RED} strokeWidth={sw} strokeLinecap="round" />}
    </g>
  );
}

// ── a card ─────────────────────────────────────────────────────────────────
export function Card({ uid, x, y, w, h, children, size = 26, opacity = 1, rot = 0, scale = 1, color = PAPER_INK, weight = 650, font = ui, stroke }: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  children?: ReactNode;
  size?: number;
  opacity?: number;
  rot?: number;
  scale?: number;
  color?: string;
  weight?: number;
  font?: string;
  stroke?: string;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
      <rect x={-w / 2 + 3} y={-h / 2 + 6} width={w} height={h} rx={10} fill="rgba(0,0,0,0.4)" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={`url(#${uid}-card)`} stroke={stroke} strokeWidth={stroke ? 4 : 0} />
      {children !== undefined && (
        <Txt x={0} y={2} size={size} color={color} weight={weight} font={font}>
          {children}
        </Txt>
      )}
    </g>
  );
}

// ── the wake ───────────────────────────────────────────────────────────────
/** A gold pulse travelling along `at(u)`; `u` 0..1. It leaves a short comet tail behind it. */
export function WakePulse({ uid, at, u, r = 13 }: { uid: string; at: (u: number) => P; u: number; r?: number }) {
  if (u <= 0 || u >= 1) return null;
  const tail = [0.1, 0.075, 0.05, 0.03, 0.015];
  const head = at(u);
  const fade = Math.min(1, u / 0.08, (1 - u) / 0.06);
  return (
    <g opacity={fade}>
      {tail.map((d, i) => {
        const p = at(Math.max(0, u - d));
        return <circle key={i} cx={p[0]} cy={p[1]} r={r * (0.4 + 0.12 * i)} fill={GOLD} opacity={0.18 + 0.12 * i} />;
      })}
      <circle cx={head[0]} cy={head[1]} r={r * 3.4} fill={`url(#${uid}-gold)`} />
      <circle cx={head[0]} cy={head[1]} r={r} fill="#fff6c8" stroke={GOLD} strokeWidth={4} />
    </g>
  );
}

/** a little gold bell: "wake me" */
export function Bell({ x, y, s = 1, opacity = 1, ring = 0 }: { x: number; y: number; s?: number; opacity?: number; ring?: number }) {
  if (opacity <= 0.01) return null;
  const rot = Math.sin(ring * Math.PI * 6) * 18 * (1 - ring);
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s}) rotate(${rot})`}>
      <circle r={20} fill={NAVY} stroke={GOLD} strokeWidth={2} />
      <path d="M -9 6 Q -9 -10 0 -11 Q 9 -10 9 6 L 11 8 L -11 8 Z" fill={GOLD} />
      <circle cx={0} cy={11} r={3} fill={GOLD} />
    </g>
  );
}

// ── the tape ───────────────────────────────────────────────────────────────
export interface TapeRow {
  /** when the parent prints it */
  at: number;
  cells: string[];
  inks?: (string | undefined)[];
  /** a later rewrite of the same row (e.g. running → completed) */
  later?: { at: number; cells: string[]; inks?: (string | undefined)[] };
  /** 0..1 extra highlight (glow) on the row, sampled by the caller */
  glow?: number;
  /** 0..1 red outline */
  bad?: number;
  /** this row's own cell positions */
  cols?: number[];
}

/**
 * The tape: a wide strip of cream tractor-feed paper. The parent prints each event as one row of large monospace
 * text at the top edge (just under the print head), and the paper feeds down, so the newest row is always on top and
 * outlined amber. Older rows feed down and out of the window; nothing ever fades.
 */
export function Tape({ uid, T, x, y, w, h, rows, cols, rowH = 46, size = 24, scroll = 0, opacity = 1, label, labelOp = 1, glow = 0, reveal = 1, part = '' }: {
  uid: string;
  T: number;
  x: number;
  y: number;
  w: number;
  /** visible height of the window */
  h: number;
  rows: TapeRow[];
  /** x offset of each cell from the tape's left edge */
  cols: number[];
  rowH?: number;
  size?: number;
  /** rows to pull the paper back up by (to read older rows) */
  scroll?: number;
  opacity?: number;
  label?: string;
  labelOp?: number;
  glow?: number;
  /** 0..1 the paper unrolling out of the head when the first row is printed */
  reveal?: number;
  /** tells several tapes in one chapter apart */
  part?: string;
}) {
  if (opacity <= 0.01 || reveal <= 0.001) return null;
  const hFull = h;
  h = hFull * reveal;
  const clip = `${uid}-tapeclip${part}`;
  const PRINT = 0.55;
  const prog = rows.map((r) => win(T, r.at, PRINT, ease.move));
  const fed = prog.reduce((a, b) => a + b, 0);
  const shift = (fed - scroll) * rowH;
  // newest row with at <= T
  let newest = -1;
  rows.forEach((r, i) => {
    if (T >= r.at && (newest < 0 || r.at >= rows[newest].at)) newest = i;
  });
  const flash = rows.reduce((m, r) => Math.max(m, blip(T, r.at - 0.05, 0.7)), 0);
  const holeGap = 28;
  const holeOff = ((shift % holeGap) + holeGap) % holeGap;
  const nHoles = Math.ceil(h / holeGap) + 2;
  const top = y + 14;
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={clip}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <rect x={x + 4} y={y + 8} width={w} height={h} rx={4} fill="rgba(0,0,0,0.45)" />
      <g clipPath={`url(#${clip})`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${uid}-paper)`} />
        {glow > 0.01 && <rect x={x} y={y} width={w} height={h} fill={rgba(GOLD, 0.22 * glow)} />}
        {/* tractor-feed holes and the faint fold rules move with the paper */}
        {Array.from({ length: nHoles }, (_, k) => {
          const hy = y - holeGap + holeOff + k * holeGap;
          return (
            <g key={k}>
              <circle cx={x + 16} cy={hy} r={6} fill="#cbbf9f" />
              <circle cx={x + w - 16} cy={hy} r={6} fill="#cbbf9f" />
            </g>
          );
        })}
        <line x1={x + 32} y1={y} x2={x + 32} y2={y + h} stroke="#d9cdb0" strokeWidth={1.5} strokeDasharray="3 5" />
        <line x1={x + w - 32} y1={y} x2={x + w - 32} y2={y + h} stroke="#d9cdb0" strokeWidth={1.5} strokeDasharray="3 5" />
        {rows.map((r, i) => {
          if (prog[i] <= 0) return null;
          // rows printed after this one push it down
          let below = 0;
          rows.forEach((o, j) => {
            if (j !== i && (o.at > r.at || (o.at === r.at && j > i))) below += prog[j];
          });
          const ry = top + (below - scroll) * rowH - (1 - prog[i]) * rowH * 0.6;
          if (ry + rowH / 2 > y + h || ry + rowH / 2 < y) return null;
          const swap = r.later ? win(T, r.later.at, 0.45) : 0;
          const isNew = i === newest;
          const op = clamp01(prog[i] * 1.6);
          return (
            <g key={i} opacity={op}>
              {r.glow !== undefined && r.glow > 0.01 && (
                <rect x={x + 40} y={ry} width={w - 80} height={rowH - 6} rx={6} fill={rgba(GOLD, 0.45 * r.glow)} />
              )}
              {isNew && <rect x={x + 40} y={ry} width={w - 80} height={rowH - 6} rx={6} fill="none" stroke={AMBER} strokeWidth={3.5} />}
              {r.bad !== undefined && r.bad > 0.01 && (
                <rect x={x + 40} y={ry} width={w - 80} height={rowH - 6} rx={6} fill="none" stroke={RED} strokeWidth={3.5} opacity={r.bad} />
              )}
              {[0, 1].map((v) => {
                const cells = v === 0 ? r.cells : r.later?.cells;
                const inks = v === 0 ? r.inks : r.later?.inks;
                const o = v === 0 ? 1 - swap : swap;
                if (!cells || o <= 0.01) return null;
                return (
                  <text key={v} opacity={o} y={ry + (rowH - 6) / 2 + 1} fontSize={size} fontFamily={mono} fontWeight={600} dominantBaseline="middle">
                    {cells.map((c, k) => (
                      <tspan key={k} x={x + ((r.cols ?? cols)[k] ?? 0)} fill={inks?.[k] ?? PAPER_INK} fontWeight={k === 0 ? 700 : 600}>
                        {c}
                      </tspan>
                    ))}
                  </text>
                );
              })}
            </g>
          );
        })}
      </g>
      {/* the print head the paper feeds out of */}
      <rect x={x - 8} y={y - 10} width={w + 16} height={14} rx={7} fill={mix('#2b3346', AMBER_LIT, flash)} stroke={mix('#55607a', '#ffe7a3', flash)} strokeWidth={1.5} />
      {label && (
        <Txt x={x + 6} y={y - 30} size={24} color={SOFT} weight={600} anchor="start" opacity={labelOp}>
          {label}
        </Txt>
      )}
    </g>
  );
}

/** a pill-shaped chip with text, e.g. "status: mapping" */
export function Chip({ x, y, text, size = 26, color = AMBER_TEXT, fill = 'rgba(199,145,0,0.16)', stroke = AMBER, opacity = 1, anchor = 'middle', font = mono, w }: {
  x: number;
  y: number;
  text: ReactNode;
  size?: number;
  color?: string;
  fill?: string;
  stroke?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  font?: string;
  /** width; else estimated from the text */
  w?: number;
}) {
  if (opacity <= 0.01) return null;
  const width = w ?? (typeof text === 'string' ? text.length * size * 0.62 + size * 1.2 : 200);
  const x0 = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  const h = size * 1.7;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={width} height={h} rx={h / 2} fill={fill} stroke={stroke} strokeWidth={2.5} />
      <Txt x={x0 + width / 2} y={y + 1} size={size} color={color} weight={700} font={font}>
        {text}
      </Txt>
    </g>
  );
}

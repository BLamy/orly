// The Oracle Rollout: the recurring cast.
// Sampled answer = a wide blue slab with a numbered title cap and two grey text lines (1 to 8).
// Oracle row = the same slab in amber with a star in its cap, always number 9.
// Annotation card = a tall cream paper card with a folded corner.
// The model = a glowing violet orb (it samples the blue slabs; in chapters 3 and 4 it is the actor).
// Mean line = a tall dashed near-white line with a flag. Green = pushed up, red = pushed down, grey = about zero.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const INK = colors.TEXT;
export const SOFT = '#c3cede';
export const DIM = '#8d9ab0';
export const BLUE = '#5AA9E6';
export const BLUE_LIT = '#8cc8f5';
export const BLUE_DEEP = '#2a6aa6';
export const AMBER = '#D68B28';
export const AMBER_LIT = '#f3b257';
export const AMBER_DEEP = '#8f5410';
export const CREAM = '#EBD9B0';
export const CREAM_LIT = '#fbf2dc';
export const CREAM_DEEP = '#c9b78c';
export const MEAN = '#E6EDF7';
export const UP = '#3DBE8B';
export const UP_LIT = '#5fe0a8';
export const DOWN = '#ef5d6c';
export const DOWN_LIT = '#ff8593';
export const GREY = '#7d889b';
export const MODEL = '#a78bfa';
export const MODEL_LIT = '#d4c4ff';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const signed = (v: number, d = 2) => (v > 0.0001 ? '+' : v < -0.0001 ? '−' : '') + Math.abs(v).toFixed(d);

// ── the example group (chapters 3 and 4): made-up advantages ───────────────
/** rows 1..8, sampled answers; sum 0 */
export const ADV = [0.8, 0.4, 0.2, 0.0, 0.0, -0.2, -0.3, -0.9];
export const ORACLE_ADV = 0.5;
/** kept by the 1 positive + 2 negative budget, plus the oracle (index 8) */
export const KEPT = [0, 6, 7, 8];
const keptVals = KEPT.map((i) => (i === 8 ? ORACLE_ADV : ADV[i]));
export const KEPT_MEAN = keptVals.reduce((a, b) => a + b, 0) / keptVals.length; // 0.025
export const RMS_ALL = Math.sqrt(ADV.reduce((a, b) => a + b * b, 0) / ADV.length); // 0.4717
const centred = keptVals.map((v) => v - KEPT_MEAN);
export const RMS_KEPT = Math.sqrt(centred.reduce((a, b) => a + b * b, 0) / centred.length); // 0.6685
export const LAMBDA = Math.min(1, RMS_ALL / RMS_KEPT); // 0.706
/** value of row i (0..8) at a stage: 0 raw, 1 recentred, 2 shrunk */
export const rowValue = (i: number, stage: 0 | 1 | 2) => {
  const raw = i === 8 ? ORACLE_ADV : ADV[i];
  if (stage === 0) return raw;
  const c = raw - KEPT_MEAN;
  return stage === 1 ? c : c * LAMBDA;
};

// ── defs ───────────────────────────────────────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  const slab = (name: string, top: string, mid: string, bot: string) => (
    <linearGradient id={`${uid}-${name}`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={top} />
      <stop offset="0.5" stopColor={mid} />
      <stop offset="1" stopColor={bot} />
    </linearGradient>
  );
  return (
    <defs>
      {slab('slab-blue', '#7dbcf0', BLUE, '#3f86c4')}
      {slab('slab-amber', '#f0ad55', AMBER, '#b06c16')}
      {slab('slab-grey', '#8d97a8', '#6b7586', '#545d6c')}
      <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor={CREAM_LIT} />
        <stop offset="0.6" stopColor={CREAM} />
        <stop offset="1" stopColor={CREAM_DEEP} />
      </linearGradient>
      <radialGradient id={`${uid}-orb`} cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#f1eaff" />
        <stop offset="0.3" stopColor={MODEL_LIT} />
        <stop offset="0.7" stopColor={MODEL} />
        <stop offset="1" stopColor="#4c3796" />
      </radialGradient>
      <radialGradient id={`${uid}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-amber`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={AMBER_LIT} stopOpacity="0.6" />
        <stop offset="1" stopColor={AMBER} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-blue`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={BLUE_LIT} stopOpacity="0.5" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-model`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={MODEL} stopOpacity="0.55" />
        <stop offset="1" stopColor={MODEL} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

// ── text ───────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  children,
  size = 26,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  family = ui,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  family?: string;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} fontWeight={weight} fontFamily={family} opacity={opacity}>
      {children}
    </text>
  );
}

// ── star ───────────────────────────────────────────────────────────────────
export function starPath(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

// ── the slab: one answer in the group ──────────────────────────────────────
const LINES: [number, number][] = [
  [0.78, 0.52],
  [0.66, 0.8],
  [0.84, 0.44],
  [0.58, 0.7],
  [0.74, 0.6],
  [0.9, 0.5],
  [0.62, 0.76],
  [0.7, 0.42],
  [0.8, 0.56],
];

export function Slab({
  uid,
  x,
  y,
  w,
  h,
  n,
  kind = 'blue',
  opacity = 1,
  glow = 0,
  lines = 1,
  num = 1,
}: {
  uid: string;
  /** top-left */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 1..9 */
  n: number;
  kind?: 'blue' | 'amber' | 'grey';
  opacity?: number;
  /** 0..1 halo */
  glow?: number;
  /** 0..1 how far the text lines are written */
  lines?: number;
  /** 0..1 how visible its number is */
  num?: number;
}) {
  if (opacity <= 0.001) return null;
  const amber = kind === 'amber';
  const grey = kind === 'grey';
  const deep = amber ? AMBER_DEEP : grey ? '#3c4350' : BLUE_DEEP;
  const capW = amber ? Math.min(w * 0.36, h * 1.9) : Math.min(w * 0.22, h * 1.35);
  const rx = Math.min(10, h * 0.24);
  const [l1, l2] = LINES[(n - 1) % LINES.length];
  const tx = x + capW + h * 0.32;
  const tw = w - capW - h * 0.6;
  const lh = Math.max(3, h * 0.13);
  const glowId = amber ? `${uid}-glow-amber` : `${uid}-glow-blue`;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && (
        <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.62} ry={h * 1.3} fill={`url(#${glowId})`} opacity={glow} />
      )}
      <rect x={x} y={y + h * 0.12} width={w} height={h} rx={rx} fill={deep} />
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={`url(#${uid}-slab-${kind})`} />
      <path
        d={`M${x + capW},${y} H${x + rx} Q${x},${y} ${x},${y + rx} V${y + h - rx} Q${x},${y + h} ${x + rx},${y + h} H${x + capW} Z`}
        fill={deep}
        opacity={0.55}
      />
      {amber ? (
        <>
          <path d={starPath(x + capW * 0.3, y + h / 2, h * 0.26)} fill="#fff3d6" />
          {num > 0.01 && (
            <text x={x + capW * 0.68} y={y + h * 0.7} fontSize={h * 0.6} fontWeight={800} fill="#fff7e6" textAnchor="middle" fontFamily={ui} opacity={num}>
              {n}
            </text>
          )}
        </>
      ) : (
        num > 0.01 && (
          <text x={x + capW / 2} y={y + h * 0.7} fontSize={h * 0.6} fontWeight={800} fill="#f4f9ff" textAnchor="middle" fontFamily={ui} opacity={num}>
            {n}
          </text>
        )
      )}
      {lines > 0.01 && (
        <>
          <rect x={tx} y={y + h * 0.3 - lh / 2} width={tw * l1 * clamp01(lines * 2)} height={lh} rx={lh / 2} fill="#ffffff" opacity={0.6} />
          <rect x={tx} y={y + h * 0.66 - lh / 2} width={tw * l2 * clamp01(lines * 2 - 1)} height={lh} rx={lh / 2} fill="#ffffff" opacity={0.42} />
        </>
      )}
      <path d={`M${x + rx},${y + 1.2} H${x + w - rx}`} stroke="#ffffff" strokeOpacity={0.45} strokeWidth={1.4} />
    </g>
  );
}

// ── the annotation card ────────────────────────────────────────────────────
export function AnnotationCard({
  uid,
  cx,
  cy,
  w = 170,
  h = 210,
  opacity = 1,
  torn = false,
  tilt = 0,
  title = true,
  lines = 1,
}: {
  uid: string;
  cx: number;
  cy: number;
  w?: number;
  h?: number;
  opacity?: number;
  torn?: boolean;
  tilt?: number;
  title?: boolean;
  /** 0..1 how much of the writing is left on it */
  lines?: number;
}) {
  if (opacity <= 0.001) return null;
  const x = -w / 2;
  const y = -h / 2;
  const f = w * 0.2;
  let outline: string;
  if (torn) {
    // a ragged bottom edge
    const pts: string[] = [];
    const steps = 9;
    for (let i = 0; i <= steps; i++) {
      const px = x + w - (w * i) / steps;
      const py = y + h * 0.78 + (i % 2 === 0 ? 0 : h * 0.07) + ((i * 37) % 5) * 1.6;
      pts.push(`L${px.toFixed(1)},${py.toFixed(1)}`);
    }
    outline = `M${x},${y} H${x + w - f} L${x + w},${y + f} ${pts.join(' ')} Z`;
  } else {
    outline = `M${x},${y} H${x + w - f} L${x + w},${y + f} V${y + h} H${x} Z`;
  }
  const rows = [0.62, 0.8, 0.5, 0.72, 0.56];
  return (
    <g transform={`translate(${cx},${cy}) rotate(${tilt})`} opacity={opacity}>
      <path d={outline} transform="translate(4,6)" fill="#000" opacity={0.28} />
      <path d={outline} fill={torn ? '#9a9486' : `url(#${uid}-card)`} />
      <path d={`M${x + w - f},${y} V${y + f} H${x + w} Z`} fill={torn ? '#6f6a60' : CREAM_DEEP} />
      {title && (
        <text x={x + 14} y={y + 34} fontSize={22} fontWeight={700} fill="#5a4a2c" fontFamily={ui}>
          annotation
        </text>
      )}
      {rows.map((r, i) => {
        const yy = y + 62 + i * ((h - 84) / rows.length);
        if (torn && yy > y + h * 0.74) return null;
        const u = clamp01(lines * rows.length - i);
        if (u <= 0) return null;
        return <rect key={i} x={x + 14} y={yy} width={(w - 28) * r * u} height={6} rx={3} fill="#7a6a48" opacity={0.5} />;
      })}
    </g>
  );
}

// ── the model: a glowing orb ───────────────────────────────────────────────
export function ModelOrb({
  uid,
  cx,
  cy,
  r,
  turn = 0,
  opacity = 1,
  pulse = 0,
}: {
  uid: string;
  cx: number;
  cy: number;
  r: number;
  /** slow rotation of its inner rings, in turns */
  turn?: number;
  opacity?: number;
  pulse?: number;
}) {
  if (opacity <= 0.001) return null;
  const a = turn * 360;
  return (
    <g opacity={opacity}>
      <circle cx={cx} cy={cy} r={r * (1.9 + 0.25 * pulse)} fill={`url(#${uid}-glow-model)`} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${uid}-orb)`} />
      <g transform={`translate(${cx},${cy})`}>
        <ellipse rx={r * 0.92} ry={r * 0.3} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.4} transform={`rotate(${a})`} />
        <ellipse rx={r * 0.92} ry={r * 0.3} fill="none" stroke="#ffffff" strokeOpacity={0.25} strokeWidth={1.2} transform={`rotate(${a + 60})`} />
        <ellipse rx={r * 0.92} ry={r * 0.3} fill="none" stroke="#ffffff" strokeOpacity={0.2} strokeWidth={1.2} transform={`rotate(${a + 120})`} />
      </g>
      <ellipse cx={cx - r * 0.3} cy={cy - r * 0.38} rx={r * 0.32} ry={r * 0.18} fill="#ffffff" opacity={0.35} />
    </g>
  );
}

// ── the mean line ──────────────────────────────────────────────────────────
export function MeanLine({
  x,
  y0,
  y1,
  label,
  opacity = 1,
  color = MEAN,
  grow = 1,
  size = 26,
  flagSide = 'right',
}: {
  x: number;
  y0: number;
  y1: number;
  label: string;
  opacity?: number;
  color?: string;
  /** 0..1 drawn from the top down */
  grow?: number;
  size?: number;
  flagSide?: 'left' | 'right';
}) {
  if (opacity <= 0.001 || grow <= 0.001) return null;
  const yb = lerp(y0, y1, grow);
  const tw = label.length * size * 0.56 + 22;
  const fx = flagSide === 'right' ? x : x - tw;
  return (
    <g opacity={opacity}>
      <line x1={x} y1={y0} x2={x} y2={yb} stroke={color} strokeWidth={3} strokeDasharray="10 8" strokeLinecap="round" />
      <rect x={fx} y={y0 - size - 14} width={tw} height={size + 14} rx={6} fill={color} opacity={0.14 * clamp01(grow * 3)} />
      <rect x={flagSide === 'right' ? x : x - 3} y={y0 - size - 14} width={3} height={size + 14} fill={color} />
      <text
        x={flagSide === 'right' ? x + 11 : x - 11}
        y={y0 - 12}
        fontSize={size}
        fontWeight={700}
        fill={color}
        textAnchor={flagSide === 'right' ? 'start' : 'end'}
        fontFamily={ui}
        opacity={clamp01(grow * 3)}
      >
        {label}
      </text>
    </g>
  );
}

// ── small marks ────────────────────────────────────────────────────────────
export function Lock({ cx, cy, s = 1, color = AMBER_LIT, opacity = 1 }: { cx: number; cy: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001 || s <= 0.001) return null;
  return (
    <g transform={`translate(${cx},${cy}) scale(${s})`} opacity={opacity}>
      <path d="M-9,-2 V-10 A9,9 0 0 1 9,-10 V-2" fill="none" stroke={color} strokeWidth={4} />
      <rect x={-14} y={-3} width={28} height={22} rx={4} fill={color} />
      <circle cx={0} cy={7} r={3.4} fill="#2a1a06" />
    </g>
  );
}

export function Tick({ cx, cy, s = 1, color = UP_LIT, opacity = 1 }: { cx: number; cy: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001 || s <= 0.001) return null;
  return (
    <path
      d={`M${cx - 14 * s},${cy} L${cx - 4 * s},${cy + 10 * s} L${cx + 16 * s},${cy - 12 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={6 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

export function Cross({ cx, cy, s = 1, color = DOWN_LIT, opacity = 1 }: { cx: number; cy: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001 || s <= 0.001) return null;
  const d = 13 * s;
  return (
    <g stroke={color} strokeWidth={6 * Math.max(0.6, s)} strokeLinecap="round" opacity={opacity}>
      <line x1={cx - d} y1={cy - d} x2={cx + d} y2={cy + d} />
      <line x1={cx - d} y1={cy + d} x2={cx + d} y2={cy - d} />
    </g>
  );
}

/** an arrow from (x1,y1) to (x2,y2), drawn to progress u */
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  u = 1,
  color = SOFT,
  width = 4,
  head = 14,
  opacity = 1,
  dash,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  u?: number;
  color?: string;
  width?: number;
  head?: number;
  opacity?: number;
  dash?: string;
}) {
  if (u <= 0.001 || opacity <= 0.001) return null;
  const ex = lerp(x1, x2, u);
  const ey = lerp(y1, y2, u);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = ex - Math.cos(a) * head;
  const hy = ey - Math.sin(a) * head;
  const px = Math.cos(a + Math.PI / 2) * head * 0.55;
  const py = Math.sin(a + Math.PI / 2) * head * 0.55;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <path d={`M${ex},${ey} L${hx + px},${hy + py} L${hx - px},${hy - py} Z`} fill={color} />
    </g>
  );
}

/** a filmstrip of a video: frames with sprocket holes; `scroll` slides the frames along */
export function Filmstrip({
  uid,
  x,
  y,
  w,
  h,
  scroll = 0,
  opacity = 1,
  glow = 0,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  scroll?: number;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.001) return null;
  const hole = h * 0.11;
  const fh = h - hole * 4;
  const fw = fh * 1.45;
  const gap = fh * 0.12;
  const pitch = fw + gap;
  const off = ((scroll % 1) + 1) % 1;
  const frames: ReactNode[] = [];
  const n = Math.ceil(w / pitch) + 2;
  const base = Math.floor(scroll);
  for (let i = -1; i < n; i++) {
    const fx = x + (i - off) * pitch + gap / 2;
    if (fx + fw < x || fx > x + w) continue;
    const k = (((i + base) % 6) + 6) % 6;
    const hue = ['#2d4f7a', '#3d5e86', '#4a4f7d', '#2f6170', '#5b4b6e', '#355a7d'][k];
    const sunX = fx + fw * (0.25 + 0.1 * ((k * 3) % 5));
    frames.push(
      <g key={i}>
        <rect x={fx} y={y + hole * 2} width={fw} height={fh} rx={3} fill={hue} />
        <circle cx={sunX} cy={y + hole * 2 + fh * 0.36} r={fh * 0.13} fill="#f6d38a" opacity={0.85} />
        <path
          d={`M${fx},${y + hole * 2 + fh} L${fx + fw * 0.35},${y + hole * 2 + fh * 0.55} L${fx + fw * 0.6},${y + hole * 2 + fh * 0.78} L${fx + fw * 0.8},${y + hole * 2 + fh * 0.6} L${fx + fw},${y + hole * 2 + fh} Z`}
          fill="#1c2d44"
          opacity={0.9}
        />
      </g>,
    );
  }
  const holes: ReactNode[] = [];
  const hp = hole * 2.4;
  const hn = Math.ceil(w / hp) + 2;
  for (let i = -1; i < hn; i++) {
    const hx = x + (i - ((scroll * pitch) / hp) % 1) * hp;
    if (hx < x + 2 || hx > x + w - hole - 2) continue;
    holes.push(<rect key={`a${i}`} x={hx} y={y + hole * 0.5} width={hole} height={hole} rx={1.5} fill="#0b1220" />);
    holes.push(<rect key={`b${i}`} x={hx} y={y + h - hole * 1.5} width={hole} height={hole} rx={1.5} fill="#0b1220" />);
  }
  const clip = `${uid}-film-${Math.round(x)}-${Math.round(y)}`;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.62} ry={h * 1.1} fill={`url(#${uid}-glow-blue)`} opacity={glow} />}
      <clipPath id={clip}>
        <rect x={x} y={y} width={w} height={h} rx={6} />
      </clipPath>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="#1a1d24" stroke="#3a4152" strokeWidth={1.5} />
      <g clipPath={`url(#${clip})`}>
        {frames}
        {holes}
      </g>
    </g>
  );
}

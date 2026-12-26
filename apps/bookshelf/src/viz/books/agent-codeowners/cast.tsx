// Agent CODEOWNERS: the recurring cast. The amber pull request, the teal CODEOWNERS page, the round blue human owner,
// the square teal agent, the "agent code review" check pill, ticks, crosses and small icons (gear, padlock, spinner).
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
// Brightened from the plan's hues so they hold on a near-black stage.
export const AMBER = '#f2a33a';
export const AMBER_HI = '#ffd590';
export const AMBER_DEEP = '#3a250c';
export const TEAL = '#2fbfb8';
export const TEAL_HI = '#9af2ea';
export const TEAL_DEEP = '#0b3534';
export const BLUE = '#5b8cf0';
export const BLUE_HI = '#b4cbff';
export const BLUE_DEEP = '#13244a';
export const RED = '#f26b6b';
export const GREEN = '#3fd283';
export const GREY = '#8b95a8';
export const INK = '#eef2f7';
export const DIM = '#a3aec0';
export const NIGHT = '#0c1018';
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
/** Width of one monospace character, as a share of the font size. */
export const CH = 0.6;
export const mw = (text: string | number, size: number) => (typeof text === 'number' ? text : text.length) * size * CH;

export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));

// ───────────────────────── small math ─────────────────────────
export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Item i of n driven by one channel p in 0..1. */
export const stag = (p: number, i: number, n: number, w = 0.35) => clamp((p * (n - 1 + 1 / w) - i) * w);

// ───────────────────────── defs ─────────────────────────
/** Shared gradients; every id is prefixed with the chapter's own id. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-amber`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a3112" />
        <stop offset="1" stopColor="#22160a" />
      </linearGradient>
      <linearGradient id={`${id}-teal`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#123f3e" />
        <stop offset="1" stopColor="#0a2020" />
      </linearGradient>
      <linearGradient id={`${id}-page`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#152626" />
        <stop offset="1" stopColor="#0d1616" />
      </linearGradient>
      <linearGradient id={`${id}-blue`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a4c94" />
        <stop offset="1" stopColor="#14254d" />
      </linearGradient>
      <linearGradient id={`${id}-slate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#222a38" />
        <stop offset="1" stopColor="#131822" />
      </linearGradient>
      <radialGradient id={`${id}-halo-amber`}>
        <stop offset="0" stopColor={AMBER} stopOpacity="0.35" />
        <stop offset="1" stopColor={AMBER} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-halo-teal`}>
        <stop offset="0" stopColor={TEAL} stopOpacity="0.28" />
        <stop offset="1" stopColor={TEAL} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-halo-blue`}>
        <stop offset="0" stopColor={BLUE} stopOpacity="0.35" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-halo-green`}>
        <stop offset="0" stopColor={GREEN} stopOpacity="0.32" />
        <stop offset="1" stopColor={GREEN} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-halo-red`}>
        <stop offset="0" stopColor={RED} stopOpacity="0.32" />
        <stop offset="1" stopColor={RED} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A soft elliptical halo of light. */
export function Halo({ id, tone, x, y, rx, ry, o = 1 }: { id: string; tone: 'amber' | 'teal' | 'blue' | 'green' | 'red'; x: number; y: number; rx: number; ry: number; o?: number }) {
  if (o <= 0.01) return null;
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id}-halo-${tone})`} opacity={o} />;
}

// ───────────────────────── text ─────────────────────────
export function T({
  x,
  y,
  size,
  children,
  color = INK,
  anchor = 'start',
  weight = 500,
  mono = false,
  o = 1,
  italic = false,
}: {
  x: number;
  y: number;
  size: number;
  children: ReactNode;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  o?: number;
  italic?: boolean;
}) {
  if (o <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="central"
      fontFamily={mono ? MONO : UI}
      // The player's stylesheet sets a brand face on all stage text; code must stay monospace so columns line up.
      style={mono ? { fontFamily: MONO } : undefined}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      opacity={o}
    >
      {children}
    </text>
  );
}

/** One line of code: coloured monospace runs. A run with `col` starts at that character column. */
export function Code({ x, y, size, runs, o = 1, weight = 600 }: { x: number; y: number; size: number; runs: { text: string; color: string; col?: number }[]; o?: number; weight?: number }) {
  if (o <= 0.01) return null;
  return (
    <text x={x} y={y} fontSize={size} dominantBaseline="central" fontFamily={MONO} style={{ fontFamily: MONO, whiteSpace: 'pre' }} fontWeight={weight} opacity={o}>
      {runs.map((r, i) => (
        <tspan key={i} fill={r.color} x={r.col === undefined ? undefined : x + r.col * size * CH}>
          {r.text}
        </tspan>
      ))}
    </text>
  );
}

/** Several lines of code in one text element; (x, y) is the centre of the first line. */
export function CodeBlock({ x, y, size, lines, lh, o = 1, weight = 600 }: { x: number; y: number; size: number; lines: { text: string; color: string }[][]; lh: number; o?: number; weight?: number }) {
  if (o <= 0.01) return null;
  return (
    <text x={x} y={y} fontSize={size} fontFamily={MONO} style={{ fontFamily: MONO, whiteSpace: 'pre' }} fontWeight={weight} opacity={o}>
      {lines.map((runs, k) => (
        <tspan key={k} x={x} y={y + k * lh + size * 0.36}>
          {runs.map((r, j) => (
            <tspan key={j} fill={r.color}>
              {r.text}
            </tspan>
          ))}
        </tspan>
      ))}
    </text>
  );
}

/** "an example" — the small honest note beside example values. */
export function Example({ x, y, o = 1, text = 'an example', anchor = 'start' }: { x: number; y: number; o?: number; text?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <T x={x} y={y} size={21} color={DIM} anchor={anchor} italic o={o}>
      {text}
    </T>
  );
}

// ───────────────────────── marks ─────────────────────────
/** A tick, drawn on as u goes 0→1. */
export function Tick({ x, y, s = 30, color = GREEN, u = 1, w = 6, o = 1 }: { x: number; y: number; s?: number; color?: string; u?: number; w?: number; o?: number }) {
  if (u <= 0 || o <= 0.01) return null;
  const d = `M${x - s * 0.5},${y + s * 0.02} L${x - s * 0.14},${y + s * 0.38} L${x + s * 0.55},${y - s * 0.4}`;
  const L = s * 1.6;
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={L} strokeDashoffset={L * (1 - clamp(u))} opacity={o} />;
}

/** A cross, the two strokes drawn on as u goes 0→1. */
export function Cross({ x, y, s = 28, color = GREY, u = 1, w = 6, o = 1 }: { x: number; y: number; s?: number; color?: string; u?: number; w?: number; o?: number }) {
  if (u <= 0 || o <= 0.01) return null;
  const a = clamp(u * 2);
  const b = clamp(u * 2 - 1);
  const h = s / 2;
  const L = s * 1.42;
  return (
    <g opacity={o} stroke={color} strokeWidth={w} strokeLinecap="round">
      <line x1={x - h} y1={y - h} x2={x + h} y2={y + h} strokeDasharray={L} strokeDashoffset={L * (1 - a)} />
      {b > 0 && <line x1={x + h} y1={y - h} x2={x - h} y2={y + h} strokeDasharray={L} strokeDashoffset={L * (1 - b)} />}
    </g>
  );
}

/** Person icon centred on (x,y), size s. */
export function PersonIcon({ x, y, s, color = INK }: { x: number; y: number; s: number; color?: string }) {
  return (
    <g fill={color}>
      <circle cx={x} cy={y - s * 0.18} r={s * 0.2} />
      <path d={`M${x - s * 0.36},${y + s * 0.4} Q${x - s * 0.36},${y + s * 0.06} ${x},${y + s * 0.06} Q${x + s * 0.36},${y + s * 0.06} ${x + s * 0.36},${y + s * 0.4} Z`} />
    </g>
  );
}

/** Robot head icon centred on (x,y), size s. */
export function RobotIcon({ x, y, s, color = INK, eye = NIGHT }: { x: number; y: number; s: number; color?: string; eye?: string }) {
  return (
    <g>
      <line x1={x} y1={y - s * 0.28} x2={x} y2={y - s * 0.44} stroke={color} strokeWidth={s * 0.07} strokeLinecap="round" />
      <circle cx={x} cy={y - s * 0.46} r={s * 0.06} fill={color} />
      <rect x={x - s * 0.34} y={y - s * 0.28} width={s * 0.68} height={s * 0.56} rx={s * 0.14} fill={color} />
      <circle cx={x - s * 0.13} cy={y - s * 0.02} r={s * 0.07} fill={eye} />
      <circle cx={x + s * 0.13} cy={y - s * 0.02} r={s * 0.07} fill={eye} />
      <rect x={x - s * 0.12} y={y + s * 0.13} width={s * 0.24} height={s * 0.05} rx={s * 0.02} fill={eye} />
    </g>
  );
}

/** A gear, turned by `turn` degrees. */
export function Gear({ x, y, r, turn = 0, color = TEAL, hole = NIGHT }: { x: number; y: number; r: number; turn?: number; color?: string; hole?: string }) {
  const teeth = 8;
  const pts: string[] = [];
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const rr = i % 4 === 0 || i % 4 === 1 ? r : r * 0.78;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return (
    <g transform={`translate(${x},${y}) rotate(${turn})`}>
      <polygon points={pts.join(' ')} fill={color} />
      <circle r={r * 0.32} fill={hole} />
    </g>
  );
}

/** A padlock; `shut` 0 = open shackle, 1 = closed. */
export function Padlock({ x, y, s, shut = 1, color = INK }: { x: number; y: number; s: number; shut?: number; color?: string }) {
  const lift = (1 - clamp(shut)) * s * 0.28;
  return (
    <g>
      <path
        d={`M${x - s * 0.24},${y - s * 0.05 - lift} V${y - s * 0.24 - lift} A${s * 0.24},${s * 0.24} 0 0 1 ${x + s * 0.24},${y - s * 0.24 - lift} V${y - s * 0.05}`}
        fill="none"
        stroke={color}
        strokeWidth={s * 0.1}
        strokeLinecap="round"
      />
      <rect x={x - s * 0.36} y={y - s * 0.06} width={s * 0.72} height={s * 0.56} rx={s * 0.1} fill={color} />
      <circle cx={x} cy={y + s * 0.18} r={s * 0.07} fill={NIGHT} />
    </g>
  );
}

/** A spinning arc, angle in degrees. */
export function Spinner({ x, y, r, angle, color = INK, o = 1 }: { x: number; y: number; r: number; angle: number; color?: string; o?: number }) {
  if (o <= 0.01) return null;
  const a0 = (angle * Math.PI) / 180;
  const a1 = a0 + Math.PI * 1.35;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeOpacity={0.22} strokeWidth={r * 0.28} />
      <path
        d={`M${x + Math.cos(a0) * r},${y + Math.sin(a0) * r} A${r},${r} 0 1 1 ${x + Math.cos(a1) * r},${y + Math.sin(a1) * r}`}
        fill="none"
        stroke={color}
        strokeWidth={r * 0.28}
        strokeLinecap="round"
      />
    </g>
  );
}

// ───────────────────────── badges ─────────────────────────
/** The human owner: a round blue badge with a person, its team name to the right. Returns nothing at o 0. */
export function PersonBadge({ id, x, y, name, size = 30, o = 1, glow = 0, color = BLUE }: { id: string; x: number; y: number; name: string; size?: number; o?: number; glow?: number; color?: string }) {
  if (o <= 0.01) return null;
  const r = size * 1.15;
  const w = mw(name, size);
  return (
    <g opacity={o}>
      <Halo id={id} tone="blue" x={x + (w + r) / 2} y={y} rx={w * 0.7 + r} ry={r * 2.4} o={0.4 + glow * 0.6} />
      <rect x={x - r} y={y - r} width={w + r * 2 + size * 0.9} height={r * 2} rx={r} fill={`url(#${id}-blue)`} stroke={color} strokeWidth={3} />
      <circle cx={x} cy={y} r={r - 6} fill={color} />
      <PersonIcon x={x} y={y + 1} s={r * 1.3} color={INK} />
      <T x={x + r + size * 0.35} y={y + 1} size={size} mono weight={600} color={BLUE_HI}>
        {name}
      </T>
    </g>
  );
}
export const personBadgeWidth = (name: string, size = 30) => mw(name, size) + size * 1.15 * 2 + size * 0.9;

/** An agent: a square teal badge with a robot head, its name to the right. */
export function AgentBadge({ id, x, y, name, size = 30, o = 1, glow = 0, color = TEAL, text = TEAL_HI }: { id: string; x: number; y: number; name: string; size?: number; o?: number; glow?: number; color?: string; text?: string }) {
  if (o <= 0.01) return null;
  const h = size * 2.1;
  const w = mw(name, size);
  return (
    <g opacity={o}>
      <Halo id={id} tone="teal" x={x + w / 2 + h / 2} y={y} rx={w * 0.7 + h} ry={h * 1.2} o={0.35 + glow * 0.65} />
      <rect x={x - h / 2} y={y - h / 2} width={w + h + size * 0.8} height={h} rx={10} fill={`url(#${id}-teal)`} stroke={color} strokeWidth={3} />
      <rect x={x - h / 2 + 6} y={y - h / 2 + 6} width={h - 12} height={h - 12} rx={7} fill={color} />
      <RobotIcon x={x} y={y + 3} s={h * 0.62} color={NIGHT} eye={color} />
      <T x={x + h / 2 + size * 0.35} y={y + 1} size={size} mono weight={600} color={text}>
        {name}
      </T>
    </g>
  );
}
export const agentBadgeWidth = (name: string, size = 30) => mw(name, size) + size * 2.1 + size * 0.8;

/**
 * The one required check: a pill with an icon disc and its name. `run` shows the spinner, `fail` and `pass` blend the
 * colour and draw the cross or tick. (x,y) is the left end's centre.
 */
export function CheckPill({
  x,
  y,
  size = 28,
  run = 0,
  fail = 0,
  pass = 0,
  spin = 0,
  o = 1,
  label = 'agent code review',
  id,
}: {
  x: number;
  y: number;
  size?: number;
  run?: number;
  fail?: number;
  pass?: number;
  spin?: number;
  o?: number;
  label?: string;
  id: string;
}) {
  if (o <= 0.01) return null;
  const h = size * 2.3;
  const w = label.length * size * 0.53 + h + size * 1.2;
  const tone = mix(mix(GREY, RED, fail), GREEN, pass);
  return (
    <g opacity={o}>
      {fail > 0.05 && <Halo id={id} tone="red" x={x + w / 2} y={y} rx={w * 0.75} ry={h * 1.3} o={fail * (1 - pass)} />}
      {pass > 0.05 && <Halo id={id} tone="green" x={x + w / 2} y={y} rx={w * 0.75} ry={h * 1.3} o={pass} />}
      <rect x={x} y={y - h / 2} width={w} height={h} rx={h / 2} fill={`url(#${id}-slate)`} stroke={tone} strokeWidth={4} />
      <circle cx={x + h / 2} cy={y} r={h / 2 - 8} fill={tone} fillOpacity={0.22 + 0.5 * Math.max(fail, pass)} stroke={tone} strokeWidth={2} />
      <Spinner x={x + h / 2} y={y} r={h * 0.2} angle={spin} color={INK} o={run * (1 - Math.max(fail, pass))} />
      {run < 0.5 && fail < 0.05 && pass < 0.05 && <circle cx={x + h / 2} cy={y} r={h * 0.09} fill={GREY} />}
      <Cross x={x + h / 2} y={y} s={h * 0.32} color={INK} u={fail * (1 - pass) > 0.02 ? fail : 0} w={5} />
      <Tick x={x + h / 2} y={y} s={h * 0.42} color={INK} u={pass} w={5} />
      <T x={x + h + size * 0.3} y={y + 1} size={size} weight={600} color={INK}>
        {label}
      </T>
    </g>
  );
}
export const checkPillWidth = (size = 28, label = 'agent code review') => label.length * size * 0.53 + size * 2.3 + size * 1.2;

/** A flat rounded chip with a word in it. */
export function Chip({ x, y, text, color, size = 24, o = 1, fill, anchor = 'start', textColor }: { x: number; y: number; text: string; color: string; size?: number; o?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; textColor?: string }) {
  if (o <= 0.01) return null;
  const w = text.length * size * 0.56 + size * 1.1;
  const h = size * 1.6;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={o}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill ?? color} fillOpacity={fill ? 1 : 0.2} stroke={color} strokeWidth={2.5} />
      <T x={x0 + w / 2} y={y + 1} size={size} anchor="middle" weight={650} color={textColor ?? color}>
        {text}
      </T>
    </g>
  );
}
export const chipWidth = (text: string, size = 24) => text.length * size * 0.56 + size * 1.1;

/** A line drawn on from a to b as u goes 0→1. */
export function Wire({ a, b, u = 1, color, w = 3, dash, o = 1, bow = 0 }: { a: Pt; b: Pt; u?: number; color: string; w?: number; dash?: string; o?: number; bow?: number }) {
  if (u <= 0 || o <= 0.01) return null;
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const c: Pt = [mx - (dy / L) * bow, my + (dx / L) * bow];
  const d = `M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`;
  const len = L * 1.1;
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      opacity={o}
      strokeDasharray={dash ?? `${len} ${len}`}
      strokeDashoffset={dash ? undefined : len * (1 - clamp(u))}
    />
  );
}

// Memory Before Silence — the recurring cast: the question's wave, the silence ruler's colors, the search bar,
// memory cells, the turn token, and the two brains' colors. Every chapter draws these the same way.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const MUTED = '#9fb0c8';
export const QUESTION = '#dce9ff'; // the question's wave: pale blue-white
export const AMBER = '#f5b83d'; // the silence ruler
export const AMBER_DEEP = '#b9801c';
export const GREEN = '#2fbf71'; // the search
export const GREEN_LIT = '#62f0a5'; // a memory picked for the reply
export const TEAL = '#198a8a'; // a memory that is a candidate
export const TEAL_LIT = '#3fc9c4';
export const BLUE = '#4a90e2'; // left brain: facts
export const BLUE_LIT = '#86b8f2';
export const ORANGE = '#f2994a'; // right brain: feelings
export const ORANGE_LIT = '#ffc08a';
export const RED = '#ff5f6d'; // trouble: cancelled, dropped, crossed out
export const GREY = '#4b5567'; // a stored memory
export const GREY_RIM = '#6b778c';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
};
/** progress of item i of n when one channel p runs 0→1 (spread = how many items overlap) */
export const stag = (p: number, i: number, n: number, spread = 3) => clamp01(p * (n + spread) - i) / 1;
export const stagS = (p: number, i: number, n: number, spread = 3) => clamp01((p * (n + spread) - i) / spread);
/** 0→1→0 bump of width w around c */
export const bump = (t: number, c: number, w: number) => Math.max(0, 1 - Math.abs(t - c) / w);

function hex(c: string): [number, number, number] {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
/** mix two #rrggbb colors */
export function mix(a: string, b: string, u: number): string {
  const A = hex(a);
  const B = hex(b);
  const k = clamp01(u);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * k));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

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
  halo = true,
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
  halo?: boolean;
}) {
  if (opacity <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      opacity={opacity}
      stroke={halo ? 'rgba(6,9,16,0.85)' : undefined}
      strokeWidth={halo ? size * 0.16 : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** the small, readable note that says a value is made up */
export function ExampleTag({ x, y, text, opacity = 1, anchor = 'start' }: { x: number; y: number; text: string; opacity?: number; anchor?: 'start' | 'middle' | 'end' }) {
  return <Txt x={x} y={y} size={22} weight={500} italic color={MUTED} opacity={opacity} anchor={anchor}>{text}</Txt>;
}

// ── gradients, once per chapter ───────────────────────────────────────────
const CELL_TONES: Record<string, string> = { grey: GREY, teal: TEAL, blue: BLUE, green: GREEN_LIT, orange: ORANGE, red: RED };

export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      {Object.entries(CELL_TONES).map(([k, c]) => (
        <linearGradient key={k} id={`${uid}-cell-${k}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={mix(c, '#ffffff', 0.28)} />
          <stop offset="0.55" stopColor={c} />
          <stop offset="1" stopColor={mix(c, '#000000', 0.45)} />
        </linearGradient>
      ))}
      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.18" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-search`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.38" />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.32" />
      </linearGradient>
      <linearGradient id={`${uid}-amber`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe3a0" />
        <stop offset="0.5" stopColor={AMBER} />
        <stop offset="1" stopColor={AMBER_DEEP} />
      </linearGradient>
      <radialGradient id={`${uid}-orange-node`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#ffd9b0" />
        <stop offset="0.45" stopColor={ORANGE} />
        <stop offset="1" stopColor="#8a4510" />
      </radialGradient>
      <radialGradient id={`${uid}-blue-node`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#cfe3ff" />
        <stop offset="0.45" stopColor={BLUE} />
        <stop offset="1" stopColor="#1b4278" />
      </radialGradient>
    </defs>
  );
}

/** soft glow made of a radial gradient, no filter */
export function Glow({ uid, x, y, r, color, opacity = 1 }: { uid: string; x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.16} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-glow)`} />
    </g>
  );
}

export type CellTone = 'grey' | 'teal' | 'blue' | 'green' | 'orange' | 'red';
const toneColor = (t: CellTone) => CELL_TONES[t];

/** A memory: a rounded square cell with thickness and a rim of light. `from`/`to`/`u` blend two tones. */
export function MemCell({
  uid,
  x,
  y,
  size,
  tone,
  toTone,
  u = 0,
  opacity = 1,
  glow = 0,
  lines = true,
}: {
  uid: string;
  x: number;
  y: number;
  size: number;
  tone: CellTone;
  toTone?: CellTone;
  u?: number;
  opacity?: number;
  glow?: number;
  lines?: boolean;
}) {
  if (opacity <= 0.002) return null;
  const r = size * 0.2;
  const h = size / 2;
  const a = toneColor(tone);
  const b = toTone ? toneColor(toTone) : a;
  const rim = mix(a, b, u);
  const depth = size * 0.07;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <Glow uid={uid} x={x} y={y} r={size * 1.15} color={rim} opacity={glow} />}
      <rect x={x - h} y={y - h + depth} width={size} height={size} rx={r} fill={mix(rim, '#000000', 0.6)} />
      <rect x={x - h} y={y - h} width={size} height={size} rx={r} fill={`url(#${uid}-cell-${tone})`} />
      {toTone && u > 0.002 && (
        <rect x={x - h} y={y - h} width={size} height={size} rx={r} fill={`url(#${uid}-cell-${toTone})`} opacity={u} />
      )}
      <rect
        x={x - h + 1}
        y={y - h + 1}
        width={size - 2}
        height={size - 2}
        rx={r - 1}
        fill="none"
        stroke={mix(rim, '#ffffff', 0.45)}
        strokeOpacity={0.55}
        strokeWidth={1.5}
      />
      {lines && size >= 30 && (
        <g stroke="#ffffff" strokeOpacity={0.3} strokeWidth={Math.max(2, size * 0.06)} strokeLinecap="round">
          <line x1={x - h * 0.55} y1={y - h * 0.3} x2={x + h * 0.5} y2={y - h * 0.3} />
          <line x1={x - h * 0.55} y1={y + h * 0.05} x2={x + h * 0.25} y2={y + h * 0.05} />
          <line x1={x - h * 0.55} y1={y + h * 0.4} x2={x + h * 0.4} y2={y + h * 0.4} />
        </g>
      )}
    </g>
  );
}

/** The search: a fat bar with a round head. `red` 0→1 turns it to the cancelled color. */
export function SearchBar({
  uid,
  x0,
  x1,
  y,
  h = 30,
  red = 0,
  opacity = 1,
  head = true,
}: {
  uid: string;
  x0: number;
  x1: number;
  y: number;
  h?: number;
  red?: number;
  opacity?: number;
  head?: boolean;
}) {
  if (opacity <= 0.002) return null;
  const c = mix(GREEN, RED, red);
  const w = Math.max(0, x1 - x0);
  const hr = h * 0.62;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w + 0.01} height={h} rx={h / 2} fill={c} />
      <rect x={x0} y={y - h / 2} width={w + 0.01} height={h} rx={h / 2} fill={`url(#${uid}-search)`} />
      {head && (
        <>
          <Glow uid={uid} x={x1} y={y} r={hr * 2.6} color={c} opacity={0.8} />
          <circle cx={x1} cy={y} r={hr} fill={mix(c, '#ffffff', 0.25)} />
          <circle cx={x1 - hr * 0.3} cy={y - hr * 0.3} r={hr * 0.35} fill="#ffffff" opacity={0.45} />
        </>
      )}
    </g>
  );
}

/** The question's wave: bar heights (0..1) for a spoken sentence, from word envelopes. */
export interface WaveWord {
  word: string;
  x0: number;
  x1: number;
}
export function waveHeights(words: WaveWord[], xs: number[], seed = 7): number[] {
  return xs.map((x, i) => {
    const w = words.find((q) => x >= q.x0 && x <= q.x1);
    if (!w) return 0.03;
    const u = (x - w.x0) / (w.x1 - w.x0);
    const env = Math.sin(Math.PI * u) ** 0.7;
    const s = Math.sin(i * 1.71 + seed) * 0.5 + Math.sin(i * 0.53 + seed * 2.3) * 0.35 + Math.sin(i * 3.1) * 0.15;
    return 0.08 + env * (0.55 + 0.45 * Math.abs(s));
  });
}

/** A coin for the wager, spinning about its vertical axis (spin in turns). The front is amber (a “?”, or a tick once
 *  the bet is won); the back is red with a cross. A whole number of turns shows the front, a half the back. */
export function Coin({ x, y, r, spin, won = false, opacity = 1 }: { x: number; y: number; r: number; spin: number; won?: boolean; opacity?: number }) {
  if (opacity <= 0.002) return null;
  const sx = Math.cos(spin * Math.PI * 2);
  const showDown = sx < 0;
  const face = showDown ? RED : AMBER;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${Math.max(0.06, Math.abs(sx))} 1)`}>
      <circle r={r} cy={4} fill={mix(face, '#000000', 0.55)} />
      <circle r={r} fill={face} />
      <circle r={r * 0.78} fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={2} />
      {showDown ? (
        <g stroke="#ffffff" strokeWidth={r * 0.16} strokeLinecap="round">
          <line x1={-r * 0.35} y1={-r * 0.35} x2={r * 0.35} y2={r * 0.35} />
          <line x1={r * 0.35} y1={-r * 0.35} x2={-r * 0.35} y2={r * 0.35} />
        </g>
      ) : won ? (
        <path d={`M ${-r * 0.4} 0 L ${-r * 0.1} ${r * 0.32} L ${r * 0.42} ${-r * 0.3}`} fill="none" stroke="#3b2500" strokeWidth={r * 0.18} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <text y={r * 0.36} fontSize={r * 1.05} fontWeight={800} fontFamily={ui} textAnchor="middle" fill="#3b2500">?</text>
      )}
    </g>
  );
}

/** an ear with a tick: voice activity detection has confirmed the end of the turn */
export function Ear({ x, y, s = 1, check = 1, opacity = 1 }: { x: number; y: number; s?: number; check?: number; opacity?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={30} fill="#141b2a" stroke={TEXT} strokeOpacity={0.8} strokeWidth={2.5} />
      <path d="M -6 14 C -6 4, -14 2, -14 -6 C -14 -16, -4 -22, 4 -22 C 14 -22, 18 -14, 18 -8 C 18 0, 10 2, 8 8 C 6 14, 2 18, -2 18" fill="none" stroke={TEXT} strokeWidth={3.5} strokeLinecap="round" />
      <path d="M -4 -6 C -4 -12, 6 -14, 8 -8" fill="none" stroke={TEXT} strokeWidth={3} strokeLinecap="round" />
      {check > 0.01 && (
        <g transform="translate(22 18)" opacity={check}>
          <circle r={13} fill={GREEN} />
          <path d="M -6 0 L -1 5 L 7 -5" fill="none" stroke="#06210f" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

/** a stopwatch; `hand` in turns */
export function Stopwatch({ x, y, r = 22, hand = 0, color = AMBER, opacity = 1 }: { x: number; y: number; r?: number; hand?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.002) return null;
  const a = hand * Math.PI * 2;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y})`}>
      <rect x={-r * 0.22} y={-r * 1.42} width={r * 0.44} height={r * 0.3} rx={2} fill={color} />
      <circle r={r} fill="#141b2a" stroke={color} strokeWidth={r * 0.14} />
      <line x1={0} y1={0} x2={Math.sin(a) * r * 0.72} y2={-Math.cos(a) * r * 0.72} stroke={color} strokeWidth={r * 0.12} strokeLinecap="round" />
      <circle r={r * 0.12} fill={color} />
    </g>
  );
}

/** the confirmed turn: a white pill */
export function TurnToken({ x, y, opacity = 1, label = 'turn', w = 96 }: { x: number; y: number; opacity?: number; label?: string; w?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - 20 + 4} width={w} height={40} rx={20} fill="#000000" opacity={0.45} />
      <rect x={x - w / 2} y={y - 20} width={w} height={40} rx={20} fill="#eef3fb" />
      <text x={x} y={y + 9} fontSize={26} fontWeight={700} fontFamily={ui} textAnchor="middle" fill="#0d1321">{label}</text>
    </g>
  );
}

/** a persistent feeling or trait: an orange round node */
export function Node({
  uid,
  x,
  y,
  r,
  opacity = 1,
  solid = 1,
  glow = 0,
  tone = 'orange',
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  opacity?: number;
  /** 0 = dashed, tentative edge; 1 = firm */
  solid?: number;
  glow?: number;
  tone?: 'orange' | 'blue';
}) {
  if (opacity <= 0.002 || r <= 0.5) return null;
  const c = tone === 'orange' ? ORANGE : BLUE;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <Glow uid={uid} x={x} y={y} r={r * 2} color={c} opacity={glow} />}
      <circle cx={x} cy={y + r * 0.08} r={r} fill="#000000" opacity={0.4} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${tone}-node)`} />
      <circle
        cx={x}
        cy={y}
        r={r + 4 + 3 * solid}
        fill="none"
        stroke={tone === 'orange' ? ORANGE_LIT : BLUE_LIT}
        strokeWidth={2 + 3 * solid}
        strokeDasharray={solid > 0.98 ? undefined : `${6 + 30 * solid} ${8 * (1 - solid) + 0.01}`}
        strokeOpacity={0.9}
      />
    </g>
  );
}

/** a small round tick-cross used for "crossed out" */
export function Cross({ x, y, s = 20, color = RED, opacity = 1, w = 5 }: { x: number; y: number; s?: number; color?: string; opacity?: number; w?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={w} strokeLinecap="round">
      <line x1={x - s} y1={y - s} x2={x + s} y2={y + s} />
      <line x1={x + s} y1={y - s} x2={x - s} y2={y + s} />
    </g>
  );
}

/** a speech-model block: where the reply is spoken from */
export function Speaker({ x, y, s = 1, opacity = 1, talk = 0 }: { x: number; y: number; s?: number; opacity?: number; talk?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={46} fill="#141b2a" stroke={TEXT} strokeOpacity={0.75} strokeWidth={3} />
      <path d="M -18 -10 L -6 -10 L 8 -22 L 8 22 L -6 10 L -18 10 Z" fill={TEXT} />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M ${16 + i * 9} -${10 + i * 6} Q ${22 + i * 11} 0 ${16 + i * 9} ${10 + i * 6}`}
          fill="none"
          stroke={GREEN_LIT}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={clamp01(talk * 3 - i)}
        />
      ))}
    </g>
  );
}

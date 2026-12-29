// Bootstrapping the Evidence Loop: the recurring cast. The project ring (violet, the witness), the recording tape
// (teal film strip), the journey card (amber, with version chips), the event log (sky-blue cells and a digest),
// the verdict stamps (red refuted, green verified), and the little actors: builder, critic, scout.
// Every chapter draws them from here so each keeps one look, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette (plan look.cast)
// ---------------------------------------------------------------------------
export const VIOLET = '#7c3aed'; // the project ring
export const VIOLET_LIT = '#a78bfa'; // violet text and rims
export const VIOLET_PALE = '#ddd6fe';
export const TEAL = '#14b8a6'; // recordings
export const TEAL_LIT = '#2dd4bf';
export const AMBER = '#f59e0b'; // journeys
export const AMBER_LIT = '#fbbf24';
export const SKY = '#38bdf8'; // the backend event log
export const SKY_LIT = '#7dd3fc';
export const RED = '#ef4444'; // refuted, trouble
export const RED_LIT = '#f87171';
export const GREEN = '#22c55e'; // verified, right
export const GREEN_LIT = '#4ade80';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const WHITE = '#f1f5f9';
export const SLATE = '#64748b';
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';
export const P = 'bootstrapping-the-evidence-loop';

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
export const easeOut = (u: number): number => 1 - Math.pow(1 - clamp(u), 3);
export const easeIn = (u: number): number => Math.pow(clamp(u), 2);
export const back = (u: number): number => {
  const c = clamp(u);
  const k = 1.70158;
  return 1 + (k + 1) * Math.pow(c - 1, 3) + k * Math.pow(c - 1, 2);
};
/** progress 0..1 of a change that starts at `at` and lasts `dur`, read from a linear clock */
export const ramp = (t: number, at: number, dur: number, e: (u: number) => number = smooth): number =>
  e(clamp((t - at) / Math.max(1e-6, dur)));
/** in at `a`, out at `b`, each over `f` seconds */
export const span = (t: number, a: number, b: number, f = 0.4): number =>
  Math.min(ramp(t, a, f), 1 - ramp(t, b, f));
/** progress of item i of n, from one 0..1 value */
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const typed = (s: string, u: number): string => {
  const a = Array.from(s);
  return a.slice(0, Math.round(clamp(u) * a.length)).join('');
};
export const monoW = (size: number, chars: number): number => size * 0.602 * chars;
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = clamp(u);
  return `#${pa.map((v, k) => Math.round(v + (pb[k] - v) * c).toString(16).padStart(2, '0')).join('')}`;
};
/** a point along a quadratic curve */
export const quad = (
  a: { x: number; y: number },
  c: { x: number; y: number },
  b: { x: number; y: number },
  u: number,
): { x: number; y: number } => ({
  x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x,
  y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.y + u * u * b.y,
});

// ---------------------------------------------------------------------------
// Text with a dark halo so it reads on any of the reader's backgrounds.
// ---------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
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
  mono?: boolean;
  halo?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      letterSpacing={spacing}
      style={halo ? { paintOrder: 'stroke', stroke: HALO, strokeWidth: size * 0.2, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** Shared gradients. Same ids and content in every chapter, so drawing them twice is harmless. */
export function CastDefs() {
  return (
    <defs>
      <linearGradient id={`${P}-band`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#a78bfa" />
        <stop offset="0.45" stopColor="#7c3aed" />
        <stop offset="1" stopColor="#3b1782" />
      </linearGradient>
      <radialGradient id={`${P}-core`} cx="0.5" cy="0.45" r="0.55">
        <stop offset="0" stopColor="#2a1660" stopOpacity="0.85" />
        <stop offset="0.75" stopColor="#140b33" stopOpacity="0.6" />
        <stop offset="1" stopColor="#140b33" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${P}-tape`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#115e59" />
        <stop offset="0.5" stopColor="#0b3b39" />
        <stop offset="1" stopColor="#0f524e" />
      </linearGradient>
      <linearGradient id={`${P}-card`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#5a3a08" />
        <stop offset="1" stopColor="#2e1d04" />
      </linearGradient>
      <linearGradient id={`${P}-cell`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0c4a6e" />
        <stop offset="1" stopColor="#082f49" />
      </linearGradient>
      <linearGradient id={`${P}-panel`} x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0" stopColor="#1a2234" />
        <stop offset="1" stopColor="#0e1422" />
      </linearGradient>
      <radialGradient id={`${P}-dot`} cx="0.38" cy="0.34" r="0.7">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.5" stopColor="#e2e8f0" />
        <stop offset="1" stopColor="#7c8ba1" />
      </radialGradient>
      <linearGradient id={`${P}-pipe`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#334155" />
        <stop offset="0.3" stopColor="#1e293b" />
        <stop offset="0.75" stopColor="#0f172a" />
        <stop offset="1" stopColor="#1e293b" />
      </linearGradient>
    </defs>
  );
}

/** A soft round glow made of a few translucent circles. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} pointerEvents="none">
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.05} />
      <circle cx={x} cy={y} r={r * 0.7} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.42} fill={color} opacity={0.12} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The project ring: a thick violet band with a rim of light and a ring of marks that turns slowly.
// `lit` 0 = hollow (only its rims), 1 = solid and active.
// ---------------------------------------------------------------------------
export function ProjectRing({
  cx,
  cy,
  r,
  w = 36,
  turn = 0,
  lit = 1,
  draw = 1,
  opacity = 1,
  glow = 0.6,
  ghost = false,
}: {
  cx: number;
  cy: number;
  r: number;
  w?: number;
  turn?: number;
  lit?: number;
  draw?: number;
  opacity?: number;
  glow?: number;
  ghost?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const C = 2 * Math.PI * r;
  const n = Math.max(24, Math.round(C / 22));
  const marks: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i / n) * 360 + turn) * (Math.PI / 180);
    const big = i % 6 === 0;
    const rr = big ? w * 0.13 : w * 0.07;
    if (i / n > draw) continue;
    marks.push(
      <circle key={i} cx={cx + Math.cos(a) * r} cy={cy + Math.sin(a) * r} r={rr} fill={ghost ? '#cbd5e1' : '#ede9fe'} opacity={(big ? 0.85 : 0.5) * (0.25 + 0.75 * lit)} />,
    );
  }
  const dash = draw < 1 ? { strokeDasharray: `${C * draw} ${C}` } : {};
  const rot = `rotate(-90 ${cx} ${cy})`;
  const stroke = ghost ? '#94a3b8' : VIOLET_LIT;
  return (
    <g opacity={Math.min(1, opacity)}>
      {!ghost && <Glow x={cx} y={cy} r={r + w * 2.4} color={VIOLET} opacity={glow * (0.3 + 0.7 * lit)} />}
      {!ghost && <circle cx={cx} cy={cy} r={r - w / 2} fill={`url(#${P}-core)`} opacity={0.4 + 0.6 * lit} />}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={ghost ? '#475569' : `url(#${P}-band)`}
        strokeWidth={w}
        opacity={ghost ? 0.35 : 0.14 + 0.86 * lit}
        transform={rot}
        {...dash}
      />
      <circle cx={cx} cy={cy} r={r + w / 2} fill="none" stroke={stroke} strokeWidth={2.2} opacity={ghost ? 0.7 : 0.55 + 0.25 * (1 - lit)} transform={rot} strokeDasharray={ghost ? '10 8' : dash.strokeDasharray} />
      <circle cx={cx} cy={cy} r={r - w / 2} fill="none" stroke={ghost ? stroke : '#c4b5fd'} strokeWidth={1.6} opacity={ghost ? 0.6 : 0.5} transform={rot} strokeDasharray={ghost ? '10 8' : dash.strokeDasharray} />
      {/* a highlight on the upper left, like light on a thick band */}
      {!ghost && lit > 0.05 && (
        <path
          d={`M ${cx + Math.cos(Math.PI * 1.05) * (r + w * 0.28)} ${cy + Math.sin(Math.PI * 1.05) * (r + w * 0.28)} A ${r + w * 0.28} ${r + w * 0.28} 0 0 1 ${cx + Math.cos(Math.PI * 1.55) * (r + w * 0.28)} ${cy + Math.sin(Math.PI * 1.55) * (r + w * 0.28)}`}
          fill="none"
          stroke="#f5f3ff"
          strokeWidth={w * 0.12}
          strokeLinecap="round"
          opacity={0.45 * lit * draw}
        />
      )}
      {marks}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The recording tape: a teal film strip with sprocket holes, frame ticks and a round playhead.
// Drawn from (x, y) top-left; `len` 0..1 is how much of it has been laid; `head` 0..1 places the playhead.
// ---------------------------------------------------------------------------
export function Tape({
  x,
  y,
  w,
  h = 56,
  len = 1,
  head = -1,
  opacity = 1,
  glow = 0,
  offset = 0,
  dashed = false,
  frozen = 0,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  len?: number;
  head?: number;
  opacity?: number;
  glow?: number;
  offset?: number;
  dashed?: boolean;
  frozen?: number;
}) {
  if (opacity <= 0.01 || len <= 0.002) return null;
  const L = w * clamp(len);
  const hole = Math.max(4, h * 0.11);
  const pitch = hole * 2.8;
  const holes: ReactNode[] = [];
  const shift = ((offset % pitch) + pitch) % pitch;
  for (let hx = x + hole - shift + pitch; hx < x + L - hole; hx += pitch) {
    holes.push(<rect key={`t${hx}`} x={hx} y={y + hole * 0.6} width={hole} height={hole} rx={1} fill="#031716" opacity={0.85} />);
    holes.push(<rect key={`b${hx}`} x={hx} y={y + h - hole * 1.6} width={hole} height={hole} rx={1} fill="#031716" opacity={0.85} />);
  }
  const frames: ReactNode[] = [];
  const fw = h * 1.15;
  for (let fx = x + fw - (shift * fw) / pitch; fx < x + L - 4; fx += fw) {
    frames.push(<line key={fx} x1={fx} y1={y + hole * 2.2} x2={fx} y2={y + h - hole * 2.2} stroke={TEAL_LIT} strokeWidth={1.4} opacity={0.35} />);
  }
  const hx = x + L * clamp(head);
  return (
    <g opacity={Math.min(1, opacity)}>
      {glow > 0.01 && <rect x={x - 10} y={y - 10} width={L + 20} height={h + 20} rx={h * 0.3} fill={TEAL} opacity={0.18 * glow} />}
      <rect x={x} y={y} width={L} height={h} rx={h * 0.16} fill={dashed ? 'none' : `url(#${P}-tape)`} stroke={TEAL_LIT} strokeWidth={2.4} strokeDasharray={dashed ? '9 7' : undefined} />
      {!dashed && holes}
      {!dashed && frames}
      {frozen > 0.01 && (
        <g opacity={frozen}>
          <rect x={x} y={y} width={L} height={h} rx={h * 0.16} fill="#0a0e1a" opacity={0.45} />
          <rect x={x + L / 2 - h * 0.28} y={y + h * 0.22} width={h * 0.18} height={h * 0.56} rx={2} fill={WHITE} />
          <rect x={x + L / 2 + h * 0.1} y={y + h * 0.22} width={h * 0.18} height={h * 0.56} rx={2} fill={WHITE} />
        </g>
      )}
      {head >= 0 && !dashed && (
        <g>
          <line x1={hx} y1={y - h * 0.3} x2={hx} y2={y + h * 1.3} stroke={WHITE} strokeWidth={2.4} />
          <circle cx={hx} cy={y - h * 0.3} r={h * 0.17} fill={WHITE} />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The journey card: rounded amber card, journey name in monospace on top, version chips along the bottom.
// (x, y) is the centre.
// ---------------------------------------------------------------------------
export interface Chip {
  label: string;
  u?: number; // 0..1 arrival
  lit?: number;
}
export function JourneyCard({
  x,
  y,
  w = 230,
  h = 92,
  name,
  chips = [],
  solid = 1,
  opacity = 1,
  glow = 0,
  nameSize = 24,
  scale = 1,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  name?: string;
  chips?: Chip[];
  solid?: number;
  opacity?: number;
  glow?: number;
  nameSize?: number;
  scale?: number;
}) {
  if (opacity <= 0.01) return null;
  const x0 = -w / 2;
  const y0 = -h / 2;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x} ${y}) scale(${scale})`}>
      {glow > 0.01 && <rect x={x0 - 12} y={y0 - 12} width={w + 24} height={h + 24} rx={20} fill={AMBER} opacity={0.2 * glow} />}
      <rect x={x0} y={y0} width={w} height={h} rx={12} fill={`url(#${P}-card)`} opacity={solid} />
      <rect x={x0} y={y0} width={w} height={h} rx={12} fill="none" stroke={AMBER_LIT} strokeWidth={2.6} strokeDasharray={solid < 0.5 ? '9 7' : undefined} />
      {name ? (
        <Txt x={x0 + 16} y={y0 + nameSize + 4} size={nameSize} mono anchor="start" color="#fde68a" weight={600} halo={false}>
          {name}
        </Txt>
      ) : (
        <rect x={x0 + 16} y={y0 + 14} width={w * 0.55} height={nameSize * 0.55} rx={4} fill={AMBER_LIT} opacity={0.45 * solid} />
      )}
      {chips.map((c, i) => {
        const u = c.u ?? 1;
        if (u <= 0.01) return null;
        const cw = 50;
        const cx = x0 + 16 + i * (cw + 10);
        const cy = y0 + h - 31;
        return (
          <g key={i} opacity={u} transform={`translate(${cx} ${cy + (1 - u) * 12})`}>
            <rect x={0} y={0} width={cw} height={26} rx={13} fill={mixHex('#3b2606', '#f59e0b', c.lit ?? 0.7)} stroke={AMBER_LIT} strokeWidth={1.6} />
            <Txt x={cw / 2} y={20} size={20} mono color={(c.lit ?? 0.7) > 0.5 ? '#1c1203' : '#fde68a'} weight={700} halo={false}>
              {c.label}
            </Txt>
          </g>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The event log: sky-blue cells appended left to right, each with its offset on top; a digest tile at the end.
// ---------------------------------------------------------------------------
export interface LogCell {
  top?: string;
  label?: string;
  u: number;
  lit?: number;
}
export function EventLog({
  x,
  y,
  cw,
  h = 64,
  cells,
  topSize = 22,
  labelSize = 22,
  opacity = 1,
}: {
  x: number;
  y: number;
  cw: number;
  h?: number;
  cells: LogCell[];
  topSize?: number;
  labelSize?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      {cells.map((c, i) => {
        if (c.u <= 0.01) return null;
        const cx = x + i * (cw + 8);
        const lit = c.lit ?? 0;
        return (
          <g key={i} opacity={clamp(c.u * 1.5)} transform={`translate(${(1 - easeOut(c.u)) * 60} 0)`}>
            {lit > 0.01 && <rect x={cx - 8} y={y - 8} width={cw + 16} height={h + 16} rx={12} fill={SKY} opacity={0.22 * lit} />}
            <rect x={cx} y={y} width={cw} height={h} rx={8} fill={`url(#${P}-cell)`} stroke={SKY} strokeWidth={2.4} />
            <rect x={cx + 4} y={y + 4} width={cw - 8} height={3} rx={1.5} fill={SKY_LIT} opacity={0.5} />
            {c.top && (
              <Txt x={cx + cw / 2} y={y - 12} size={topSize} mono color={SKY_LIT} weight={700}>
                {c.top}
              </Txt>
            )}
            {c.label && (
              <Txt x={cx + cw / 2} y={y + h / 2 + labelSize * 0.36} size={labelSize} mono color="#e0f2fe" weight={500} halo={false}>
                {c.label}
              </Txt>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** The digest: a small tile holding a fingerprint made of dots (the same seed always draws the same print). */
export function Digest({
  x,
  y,
  s = 64,
  seed = 7,
  color = SKY,
  opacity = 1,
  lit = 0,
  broken = 0,
}: {
  x: number;
  y: number;
  s?: number;
  seed?: number;
  color?: string;
  opacity?: number;
  lit?: number;
  broken?: number;
}) {
  if (opacity <= 0.01) return null;
  const dots: ReactNode[] = [];
  let a = seed * 9301 + 49297;
  const n = 4;
  const pad = Math.min(8, s * 0.14);
  const g = (s - 2 * pad) / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      a = (a * 9301 + 49297) % 233280;
      const on = a / 233280 > 0.45;
      if (!on) continue;
      dots.push(<rect key={`${i}-${j}`} x={x - s / 2 + pad + i * g + 0.75} y={y - s / 2 + pad + j * g + 0.75} width={Math.max(0.5, g - 1.5)} height={Math.max(0.5, g - 1.5)} rx={Math.min(2, g / 4)} fill={broken > 0.5 && (i + j) % 3 === 0 ? RED_LIT : color} opacity={0.9} />);
    }
  return (
    <g opacity={Math.min(1, opacity)}>
      {lit > 0.01 && <rect x={x - s / 2 - 8} y={y - s / 2 - 8} width={s + 16} height={s + 16} rx={14} fill={color} opacity={0.25 * lit} />}
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={10} fill="#06263a" stroke={color} strokeWidth={2.4} />
      {dots}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Verdict stamp: a rotated rectangle, red "refuted" or green "verified". `u` is how far it has landed.
// ---------------------------------------------------------------------------
export function Stamp({
  x,
  y,
  kind,
  u = 1,
  rot = -8,
  size = 1,
  text,
  opacity = 1,
}: {
  x: number;
  y: number;
  kind: 'refuted' | 'verified';
  u?: number;
  rot?: number;
  size?: number;
  text?: string;
  opacity?: number;
}) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const c = kind === 'refuted' ? RED : GREEN;
  const cl = kind === 'refuted' ? RED_LIT : GREEN_LIT;
  const word = text ?? kind;
  const fs = 30 * size;
  const w = monoW(fs, word.length) * 1.05 + 36 * size;
  const h = fs + 26 * size;
  const sc = 1 + (1 - easeOut(u)) * 1.4;
  return (
    <g opacity={clamp(u * 2) * opacity} transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6 * size} fill="#0a0e1a" fillOpacity={0.7} stroke={c} strokeWidth={4 * size} />
      <rect x={-w / 2 + 6 * size} y={-h / 2 + 6 * size} width={w - 12 * size} height={h - 12 * size} rx={3 * size} fill="none" stroke={c} strokeWidth={1.5 * size} opacity={0.7} />
      <Txt x={0} y={fs * 0.36} size={fs} mono weight={800} color={cl} halo={false} spacing={2 * size}>
        {word.toUpperCase()}
      </Txt>
    </g>
  );
}

/** A red cross, drawn stroke by stroke as `u` goes 0..1. */
export function Cross({ x, y, s = 30, u = 1, color = RED_LIT, width = 7, opacity = 1 }: { x: number; y: number; s?: number; u?: number; color?: string; width?: number; opacity?: number }) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const a = clamp(u * 2);
  const b = clamp(u * 2 - 1);
  return (
    <g opacity={opacity} strokeLinecap="round">
      <line x1={x - s} y1={y - s} x2={x - s + 2 * s * a} y2={y - s + 2 * s * a} stroke={HALO} strokeWidth={width + 5} />
      {b > 0 && <line x1={x + s} y1={y - s} x2={x + s - 2 * s * b} y2={y - s + 2 * s * b} stroke={HALO} strokeWidth={width + 5} />}
      <line x1={x - s} y1={y - s} x2={x - s + 2 * s * a} y2={y - s + 2 * s * a} stroke={color} strokeWidth={width} />
      {b > 0 && <line x1={x + s} y1={y - s} x2={x + s - 2 * s * b} y2={y - s + 2 * s * b} stroke={color} strokeWidth={width} />}
    </g>
  );
}

/** A tick, drawn as `u` goes 0..1. */
export function Check({ x, y, s = 20, u = 1, color = GREEN_LIT, width = 6, opacity = 1 }: { x: number; y: number; s?: number; u?: number; color?: string; width?: number; opacity?: number }) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const d = `M ${x - s} ${y} L ${x - s * 0.3} ${y + s * 0.7} L ${x + s} ${y - s * 0.8}`;
  const L = s * 3.2;
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={HALO} strokeWidth={width + 5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${L * u} ${L}`} />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${L * u} ${L}`} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Actors. The builder is a solid white dot, the critic a white ring with a magnifier, the scout a small
// bright dot that leaves a teal trail. Same in every chapter.
// ---------------------------------------------------------------------------
export function Builder({ x, y, r = 18, opacity = 1, glow = 0 }: { x: number; y: number; r?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <Glow x={x} y={y} r={r * 3} color={WHITE} opacity={0.4 + glow} />
      <circle cx={x} cy={y} r={r} fill={`url(#${P}-dot)`} />
      {/* a little square for "makes things" */}
      <rect x={x - r * 0.34} y={y - r * 0.34} width={r * 0.68} height={r * 0.68} rx={r * 0.1} fill="#334155" />
    </g>
  );
}

export function Magnifier({ x, y, r = 22, color = WHITE, opacity = 1, angle = 45 }: { x: number; y: number; r?: number; color?: string; opacity?: number; angle?: number }) {
  if (opacity <= 0.01) return null;
  const a = (angle * Math.PI) / 180;
  return (
    <g opacity={Math.min(1, opacity)} strokeLinecap="round">
      <circle cx={x} cy={y} r={r} fill={color} fillOpacity={0.08} stroke={HALO} strokeWidth={r * 0.42} />
      <line x1={x + Math.cos(a) * r} y1={y + Math.sin(a) * r} x2={x + Math.cos(a) * r * 2} y2={y + Math.sin(a) * r * 2} stroke={HALO} strokeWidth={r * 0.5} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={r * 0.2} />
      <line x1={x + Math.cos(a) * r} y1={y + Math.sin(a) * r} x2={x + Math.cos(a) * r * 2} y2={y + Math.sin(a) * r * 2} stroke={color} strokeWidth={r * 0.3} />
    </g>
  );
}

export function Critic({ x, y, r = 18, opacity = 1, glow = 0 }: { x: number; y: number; r?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <Glow x={x} y={y} r={r * 3} color={WHITE} opacity={0.4 + glow} />
      <Magnifier x={x} y={y} r={r} />
    </g>
  );
}

export function Scout({ x, y, r = 12, opacity = 1, grey = 0 }: { x: number; y: number; r?: number; opacity?: number; grey?: number }) {
  if (opacity <= 0.01) return null;
  const c = mixHex('#ccfbf1', '#64748b', grey);
  return (
    <g opacity={Math.min(1, opacity)}>
      <Glow x={x} y={y} r={r * 3.4} color={grey > 0.5 ? '#64748b' : TEAL_LIT} opacity={1 - grey * 0.6} />
      <circle cx={x} cy={y} r={r} fill={c} stroke={grey > 0.5 ? '#94a3b8' : TEAL_LIT} strokeWidth={2.5} />
    </g>
  );
}

/** A map pin. */
export function Pin({ x, y, s = 1, color = VIOLET_LIT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M 0 0 C -6 -12 -16 -20 -16 -32 A 16 16 0 0 1 16 -32 C 16 -20 6 -12 0 0 Z" fill={color} stroke={HALO} strokeWidth={2} />
      <circle cx={0} cy={-32} r={6} fill="#0a0e1a" />
    </g>
  );
}

/** A round lamp with a soft glow. */
export function Lamp({ x, y, r = 16, color, on = 1, opacity = 1 }: { x: number; y: number; r?: number; color: string; on?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <Glow x={x} y={y} r={r * 3.2} color={color} opacity={on} />
      <circle cx={x} cy={y} r={r + 4} fill="#0f172a" stroke="#475569" strokeWidth={2} />
      <circle cx={x} cy={y} r={r} fill={mixHex('#1e293b', color, on)} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.3} fill="#ffffff" opacity={0.35 * on} />
    </g>
  );
}

/** A small "made-up example" tag, so invented values are never mistaken for data. */
export function ExampleTag({ x, y, text = 'an example', opacity = 1, anchor = 'start', size = 22 }: { x: number; y: number; text?: string; opacity?: number; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  return (
    <Txt x={x} y={y} size={size} color={DIM} weight={500} opacity={opacity} anchor={anchor}>
      {text}
    </Txt>
  );
}

/** A thin curved thread with a dot travelling along it. */
export function Thread({
  a,
  b,
  bend = 0,
  u = 1,
  color = VIOLET_LIT,
  width = 3,
  dashed = false,
  opacity = 1,
  pulse = -1,
}: {
  a: { x: number; y: number };
  b: { x: number; y: number };
  bend?: number;
  u?: number;
  color?: string;
  width?: number;
  dashed?: boolean;
  opacity?: number;
  pulse?: number;
}) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  const c = { x: mx - (dy / L) * bend, y: my + (dx / L) * bend };
  const N = 24;
  const pts: string[] = [];
  const end = clamp(u);
  for (let i = 0; i <= N; i++) {
    const p = quad(a, c, b, (i / N) * end);
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  const pp = pulse >= 0 && pulse <= end ? quad(a, c, b, pulse) : null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dashed ? '8 8' : undefined} />
      {pp && <circle cx={pp.x} cy={pp.y} r={width * 2} fill={color} />}
    </g>
  );
}

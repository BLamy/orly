// Effect: the recurring cast. The cream recipe card with its blue title bar and frost, the green A chute, the red E
// chute, the purple R socket, the gold fiber bead, the console, and the small helpers every chapter times things with.
import type { ReactNode } from 'react';
import { colors, ease, mulberry32 } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const INK = '#eef2f7';
export const SOFT = '#c9d3e0';
export const DIM = '#9aa9bd';
export const BLUE = '#41607f'; // the card's title bar
export const BLUE_LIT = '#6f93b8';
export const CREAM = '#f6eedb';
export const CREAM_DEEP = '#e4d5b5';
export const CARD_INK = '#1f2a37';
export const FROST = '#bfe2ff';
export const GOLD = '#d9a441'; // fiber
export const GOLD_LIT = '#ffd77a';
export const GREEN = '#3f9d6b'; // A, success
export const GREEN_LIT = '#5cd49a';
export const RED = '#c4493f'; // E, failure
export const RED_LIT = '#f0766b';
export const PURPLE = '#7a5cc2'; // R, requirements
export const PURPLE_LIT = '#a98af0';
export const CONSOLE = '#2b2f36';
export const STEEL = '#8a94a3';
export const ui = colors.font.ui;
export const mono = colors.font.mono;
/** The stage's stylesheet sets one font for all text; code needs its own, inline. */
export const MONO_STYLE = { fontFamily: colors.font.mono, fontVariantLigatures: 'none' as const };

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** a single soft pulse 0→1→0 starting at `at` */
export const blip = (T: number, at: number, dur = 0.9) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) =>
  clamp01((p * (n + spread - 1) - i) / spread);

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
/** A value that moves through a list of moves in turn: each starts from where the last one left it. */
export function path<V extends Record<string, number>>(
  T: number,
  init: V,
  moves: { at: number; dur: number; to: Partial<V>; e?: (u: number) => number }[],
): V {
  const v: Record<string, number> = { ...init };
  for (const m of moves) {
    if (T <= m.at) break;
    const u = (m.e ?? ease.move)(clamp01((T - m.at) / Math.max(0.001, m.dur)));
    for (const k of Object.keys(m.to)) {
      const to = m.to[k] as number;
      v[k] = v[k] + (to - v[k]) * u;
    }
  }
  return v as V;
}
/** A number that steps through moves in turn (see `path`). */
export function num(T: number, init: number, moves: { at: number; dur: number; to: number; e?: (u: number) => number }[]): number {
  return path(T, { v: init }, moves.map((m) => ({ at: m.at, dur: m.dur, to: { v: m.to }, e: m.e }))).v;
}
/** width of monospace text, for layout */
export const monoW = (s: string, size: number) => s.length * size * 0.6;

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
      opacity={opacity}
      dominantBaseline="middle"
      style={font === mono ? MONO_STYLE : undefined}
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

// ── shared gradients (ids are per chapter) ─────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-cream`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#fbf5e6" />
        <stop offset="0.6" stopColor={CREAM} />
        <stop offset="1" stopColor={CREAM_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-bar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={mix(BLUE, '#ffffff', 0.18)} />
        <stop offset="1" stopColor={mix(BLUE, '#000000', 0.18)} />
      </linearGradient>
      <linearGradient id={`${uid}-frost`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={rgba(FROST, 0.5)} />
        <stop offset="0.5" stopColor={rgba(FROST, 0.22)} />
        <stop offset="1" stopColor={rgba(FROST, 0.42)} />
      </linearGradient>
      <radialGradient id={`${uid}-shadow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="rgba(0,0,0,0.55)" />
        <stop offset="1" stopColor="rgba(0,0,0,0)" />
      </radialGradient>
      <radialGradient id={`${uid}-gold`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#fff3c9" />
        <stop offset="0.35" stopColor={GOLD_LIT} />
        <stop offset="0.75" stopColor={GOLD} />
        <stop offset="1" stopColor="#7d5410" />
      </radialGradient>
      <radialGradient id={`${uid}-halo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(GOLD_LIT, 0.55)} />
        <stop offset="1" stopColor={rgba(GOLD_LIT, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-glowG`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(GREEN_LIT, 0.5)} />
        <stop offset="1" stopColor={rgba(GREEN_LIT, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-glowR`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(RED_LIT, 0.5)} />
        <stop offset="1" stopColor={rgba(RED_LIT, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-glowP`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(PURPLE_LIT, 0.55)} />
        <stop offset="1" stopColor={rgba(PURPLE_LIT, 0)} />
      </radialGradient>
      <radialGradient id={`${uid}-glowB`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={rgba(BLUE_LIT, 0.35)} />
        <stop offset="1" stopColor={rgba(BLUE_LIT, 0)} />
      </radialGradient>
      <linearGradient id={`${uid}-steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c9d0da" />
        <stop offset="0.5" stopColor={STEEL} />
        <stop offset="1" stopColor="#5b6472" />
      </linearGradient>
    </defs>
  );
}

// ── background dust: slow drifting motes so the stage is never frozen ───────
const dustRand = mulberry32(8817);
const DUST = Array.from({ length: 34 }, () => ({
  x: dustRand() * 1280,
  y: dustRand() * 600,
  r: 0.8 + dustRand() * 1.6,
  v: 4 + dustRand() * 8,
  ph: dustRand() * Math.PI * 2,
  a: 0.08 + dustRand() * 0.14,
}));
export function Dust({ T }: { T: number }) {
  return (
    <g>
      {DUST.map((d, i) => {
        const y = (((d.y - T * d.v) % 620) + 620) % 620;
        const x = d.x + Math.sin(T * 0.3 + d.ph) * 14;
        return <circle key={i} cx={x} cy={y} r={d.r} fill="#cfe0f5" opacity={d.a} />;
      })}
    </g>
  );
}

// ── frost crystals, fixed in card units (0..1) ─────────────────────────────
const frostRand = mulberry32(4242);
const CRYSTALS = Array.from({ length: 16 }, () => ({
  u: 0.05 + frostRand() * 0.9,
  v: 0.12 + frostRand() * 0.82,
  s: 0.6 + frostRand() * 0.9,
  rot: frostRand() * 60,
  ph: frostRand() * 6.28,
}));
function Crystal({ x, y, s, rot, opacity }: { x: number; y: number; s: number; rot: number; opacity: number }) {
  const r = 9 * s;
  const arms = [0, 60, 120];
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
      {arms.map((a) => (
        <line
          key={a}
          x1={-r * Math.cos((a * Math.PI) / 180)}
          y1={-r * Math.sin((a * Math.PI) / 180)}
          x2={r * Math.cos((a * Math.PI) / 180)}
          y2={r * Math.sin((a * Math.PI) / 180)}
          stroke="#ffffff"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

// ── the card ───────────────────────────────────────────────────────────────
export interface CardProps {
  uid: string;
  /** centre */
  x: number;
  y: number;
  w: number;
  h: number;
  /** title bar content (string is drawn centred in mono) */
  title?: ReactNode;
  titleSize?: number;
  /** 0..1 pale-blue frozen wash */
  frost?: number;
  /** clock, for the frost shimmer */
  T?: number;
  opacity?: number;
  /** 0..1 rim glow (a fiber touching it) */
  glow?: number;
  glowColor?: string;
  /** recipe ruling on the body */
  ruled?: boolean;
  rotate?: number;
  children?: ReactNode;
}
export function cardBar(h: number) {
  return Math.max(44, Math.min(78, h * 0.2));
}
export function Card({
  uid,
  x,
  y,
  w,
  h,
  title = 'Effect',
  titleSize,
  frost = 0,
  T = 0,
  opacity = 1,
  glow = 0,
  glowColor = GOLD_LIT,
  ruled = true,
  rotate = 0,
  children,
}: CardProps) {
  if (opacity <= 0.01 || w < 2 || h < 2) return null;
  const L = x - w / 2;
  const Tp = y - h / 2;
  const bar = cardBar(h);
  const r = Math.min(18, h * 0.08);
  const ts = titleSize ?? Math.min(40, bar * 0.56);
  const rows: number[] = [];
  if (ruled) for (let yy = Tp + bar + 34; yy < Tp + h - 12; yy += 34) rows.push(yy);
  const depth = Math.max(4, Math.min(10, h * 0.03));
  return (
    <g opacity={opacity} transform={rotate ? `rotate(${rotate},${x},${y})` : undefined}>
      <ellipse cx={x} cy={Tp + h + depth + 8} rx={w * 0.55} ry={Math.max(10, h * 0.08)} fill={`url(#${uid}-shadow)`} />
      {glow > 0.01 && (
        <rect
          x={L - 10}
          y={Tp - 10}
          width={w + 20}
          height={h + 20}
          rx={r + 8}
          fill="none"
          stroke={glowColor}
          strokeWidth={7}
          opacity={glow * 0.85}
        />
      )}
      {/* thickness */}
      <rect x={L + depth * 0.5} y={Tp + depth} width={w} height={h} rx={r} fill="#b9a57f" />
      <rect x={L} y={Tp} width={w} height={h} rx={r} fill={`url(#${uid}-cream)`} />
      {rows.map((yy) => (
        <line key={yy} x1={L + 14} x2={L + w - 14} y1={yy} y2={yy} stroke="#9dbbd8" strokeWidth={1.2} opacity={0.55} />
      ))}
      {ruled && h > 120 && (
        <line x1={L + 46} x2={L + 46} y1={Tp + bar} y2={Tp + h} stroke="#e39a9a" strokeWidth={1.2} opacity={0.55} />
      )}
      {/* title bar */}
      <path
        d={`M ${L} ${Tp + bar} L ${L} ${Tp + r} Q ${L} ${Tp} ${L + r} ${Tp} L ${L + w - r} ${Tp} Q ${L + w} ${Tp} ${L + w} ${Tp + r} L ${L + w} ${Tp + bar} Z`}
        fill={`url(#${uid}-bar)`}
      />
      <line x1={L + r} x2={L + w - r} y1={Tp + 1.5} y2={Tp + 1.5} stroke="#ffffff" strokeOpacity={0.45} strokeWidth={1.5} />
      {typeof title === 'string' ? (
        <text
          x={x}
          y={Tp + bar / 2 + 1}
          fontSize={ts}
          fill="#f4f8fc"
          fontFamily={mono}
          style={MONO_STYLE}
          fontWeight={700}
          textAnchor="middle"
          dominantBaseline="middle"
        >
          {title}
        </text>
      ) : (
        title
      )}
      {children}
      {/* frost */}
      {frost > 0.01 && (
        <g opacity={frost}>
          <rect x={L} y={Tp} width={w} height={h} rx={r} fill={`url(#${uid}-frost)`} />
          <rect x={L + 1.5} y={Tp + 1.5} width={w - 3} height={h - 3} rx={r} fill="none" stroke="#e6f4ff" strokeWidth={3} opacity={0.8} />
          {CRYSTALS.map((c, i) => (
            <Crystal
              key={i}
              x={L + c.u * w}
              y={Tp + c.v * h}
              s={c.s * Math.min(1.2, Math.max(0.5, w / 520))}
              rot={c.rot + T * 4}
              opacity={0.45 + 0.35 * Math.sin(T * 1.3 + c.ph)}
            />
          ))}
        </g>
      )}
    </g>
  );
}

/** Text on the card's cream body, in dark ink. */
export function CardText({ x, y, children, size = 32, anchor = 'middle', opacity = 1, color = CARD_INK, weight = 600 }: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  color?: string;
  weight?: number;
}) {
  return (
    <Txt x={x} y={y} size={size} anchor={anchor} opacity={opacity} color={color} font={mono} weight={weight}>
      {children}
    </Txt>
  );
}

// ── chutes (right edge) and socket (left edge) ─────────────────────────────
/** A chute jutting out of the card's right edge at (x, y). `plate` welds it shut with "never". */
export function Chute({
  uid,
  x,
  y,
  color,
  lit = 0,
  plate = 0,
  letter,
  scale = 1,
  opacity = 1,
  plateText = 'never',
}: {
  uid: string;
  x: number;
  y: number;
  color: string;
  lit?: number;
  plate?: number;
  letter?: string;
  scale?: number;
  opacity?: number;
  plateText?: string;
}) {
  if (opacity <= 0.01) return null;
  const s = scale;
  const len = 58 * s;
  const hi = 34 * s;
  const lo = 44 * s;
  const glowId = color === GREEN ? 'glowG' : color === RED ? 'glowR' : 'glowP';
  const body = `M ${x - 4} ${y - hi / 2} L ${x + len} ${y - lo / 2} L ${x + len} ${y + lo / 2} L ${x - 4} ${y + hi / 2} Z`;
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <circle cx={x + len} cy={y} r={70 * s} fill={`url(#${uid}-${glowId})`} opacity={lit} />}
      <path d={body} fill={mix(color, '#000000', 0.15)} stroke={mix(color, '#ffffff', 0.35 + lit * 0.4)} strokeWidth={2.5} />
      <path d={`M ${x - 4} ${y - hi / 2} L ${x + len} ${y - lo / 2}`} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
      <ellipse cx={x + len} cy={y} rx={7 * s} ry={lo / 2 - 3} fill="#0b0f15" stroke={mix(color, '#ffffff', 0.25)} strokeWidth={2} />
      {letter && (
        <text
          x={x + len * 0.42}
          y={y + 1}
          fontSize={24 * s}
          fill="#ffffff"
          fontFamily={mono}
          style={MONO_STYLE}
          fontWeight={800}
          textAnchor="middle"
          dominantBaseline="middle"
        >
          {letter}
        </text>
      )}
      {plate > 0.01 && (
        <g opacity={clamp01(plate * 1.4)} transform={`translate(${x + len + 4 - (1 - plate) * 30},${y})`}>
          <rect x={-10 * s} y={(-lo / 2 - 12) * 1} width={26 * s} height={lo + 24} rx={4} fill={`url(#${uid}-steel)`} stroke="#e2e8f0" strokeWidth={1.5} />
          {[-1, 1].map((k) => (
            <circle key={k} cx={3 * s} cy={k * (lo / 2 + 4)} r={3} fill="#3b4250" />
          ))}
          <text
            x={3 * s}
            y={0}
            fontSize={20}
            fill="#1d232c"
            fontFamily={mono}
          style={MONO_STYLE}
            fontWeight={800}
            textAnchor="middle"
            dominantBaseline="middle"
            transform={`rotate(90,${3 * s},0)`}
          >
            {plateText}
          </text>
        </g>
      )}
    </g>
  );
}

/** The purple socket on the card's left edge at (x, y). `open` 0..1 sizes the plug-shaped hole. */
export function Socket({ uid, x, y, open = 1, lit = 0, letter = 'R', opacity = 1, scale = 1 }: {
  uid: string;
  x: number;
  y: number;
  open?: number;
  lit?: number;
  letter?: string;
  opacity?: number;
  scale?: number;
}) {
  if (opacity <= 0.01) return null;
  const R = (24 + 14 * open) * scale;
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <circle cx={x} cy={y} r={R * 2.4} fill={`url(#${uid}-glowP)`} opacity={lit} />}
      <circle cx={x} cy={y} r={R + 6} fill={mix(PURPLE, '#000000', 0.2)} stroke={mix(PURPLE, '#ffffff', 0.35 + lit * 0.4)} strokeWidth={3} />
      <circle cx={x} cy={y} r={R - 2} fill={mix(PURPLE, '#0b0f15', 0.15 + 0.7 * open)} />
      {open > 0.05 && (
        <g opacity={open}>
          <circle cx={x} cy={y} r={R * 0.72} fill="none" stroke={mix(PURPLE, '#ffffff', 0.1)} strokeWidth={2} opacity={0.7} />
          <rect x={x - R * 0.42} y={y - R * 0.36} width={R * 0.2} height={R * 0.72} rx={R * 0.06} fill="#05070a" stroke={mix(PURPLE, '#ffffff', 0.3)} strokeWidth={1.5} />
          <rect x={x + R * 0.22} y={y - R * 0.36} width={R * 0.2} height={R * 0.72} rx={R * 0.06} fill="#05070a" stroke={mix(PURPLE, '#ffffff', 0.3)} strokeWidth={1.5} />
        </g>
      )}
      {open <= 0.05 && letter && (
        <text x={x} y={y + 1} fontSize={22 * scale} fill="#ffffff" fontFamily={mono}
          style={MONO_STYLE} fontWeight={800} textAnchor="middle" dominantBaseline="middle">
          {letter}
        </text>
      )}
    </g>
  );
}

/** A service plug: a purple block with two prongs pointing right, labelled. */
export function Plug({ x, y, label, opacity = 1 }: { x: number; y: number; label: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 150} y={y - 30} width={130} height={60} rx={12} fill={mix(PURPLE, '#ffffff', 0.12)} stroke={PURPLE_LIT} strokeWidth={2.5} />
      <rect x={x - 22} y={y - 16} width={22} height={9} rx={2} fill="#dcd2f5" />
      <rect x={x - 22} y={y + 7} width={22} height={9} rx={2} fill="#dcd2f5" />
      <Txt x={x - 85} y={y + 1} size={22} color="#ffffff" weight={700} font={mono}>
        {label}
      </Txt>
    </g>
  );
}

// ── the fiber ──────────────────────────────────────────────────────────────
export function Fiber({ uid, x, y, r = 24, opacity = 1, T = 0, glow = 0.5 }: {
  uid: string;
  x: number;
  y: number;
  r?: number;
  opacity?: number;
  T?: number;
  glow?: number;
}) {
  if (opacity <= 0.01) return null;
  const pulse = 1 + 0.08 * Math.sin(T * 3);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 2.6 * pulse} fill={`url(#${uid}-halo)`} opacity={0.4 + glow * 0.6} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-gold)`} stroke="#fff1c2" strokeWidth={1.5} strokeOpacity={0.6} />
      <ellipse cx={x - r * 0.3} cy={y - r * 0.38} rx={r * 0.32} ry={r * 0.2} fill="#ffffff" opacity={0.7} />
    </g>
  );
}

// ── the console ────────────────────────────────────────────────────────────
export interface ConsoleLine {
  text: string;
  /** 0..1 how printed it is */
  p: number;
  color?: string;
  tag?: string;
}
export function Console({ x, y, w, h, lines, opacity = 1, ghost = 0, ghostText = 'empty', lit = 0, cursorT = 0, note, noteOpacity = 1 }: {
  x: number;
  y: number;
  w: number;
  h: number;
  lines: ConsoleLine[];
  opacity?: number;
  /** 0..1 how visible the ghosted "empty" is */
  ghost?: number;
  ghostText?: string;
  lit?: number;
  cursorT?: number;
  /** a small note at the right of the header, e.g. "an example" */
  note?: string;
  noteOpacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const head = 44;
  const shown = lines.filter((l) => l.p > 0.01);
  const cursorOn = Math.sin(cursorT * 5) > 0;
  const lastY = y + head + 42 + shown.length * 48;
  return (
    <g opacity={opacity}>
      <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={18} fill="none" stroke={GOLD_LIT} strokeWidth={4} opacity={lit * 0.6} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#12161c" stroke="#4a5361" strokeWidth={2} />
      <path d={`M ${x} ${y + head} L ${x} ${y + 14} Q ${x} ${y} ${x + 14} ${y} L ${x + w - 14} ${y} Q ${x + w} ${y} ${x + w} ${y + 14} L ${x + w} ${y + head} Z`} fill={CONSOLE} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 22 + i * 20} cy={y + head / 2} r={6} fill={['#e0675d', '#e3b341', '#58b368'][i]} opacity={0.85} />
      ))}
      <Txt x={x + 90} y={y + head / 2 + 1} size={22} color={SOFT} weight={600} anchor="start">
        console
      </Txt>
      {note && (
        <Txt x={x + w - 16} y={y + head / 2 + 1} size={21} color={DIM} weight={500} italic anchor="end" opacity={noteOpacity}>
          {note}
        </Txt>
      )}
      {shown.map((l, i) => {
        const ly = y + head + 42 + i * 48;
        const n = Math.round(l.text.length * clamp01(l.p));
        return (
          <g key={i}>
            <path d={`M ${x + 24} ${ly - 8} L ${x + 34} ${ly} L ${x + 24} ${ly + 8}`} fill="none" stroke={DIM} strokeWidth={3} strokeLinecap="round" />
            <Txt x={x + 52} y={ly} size={30} color={l.color ?? '#f2f5f9'} font={mono} anchor="start" weight={600}>
              {l.text.slice(0, n)}
            </Txt>
            {l.tag && (
              <Txt x={x + w - 18} y={ly} size={22} color={DIM} anchor="end" weight={500} opacity={clamp01(l.p * 2)}>
                {l.tag}
              </Txt>
            )}
          </g>
        );
      })}
      {lastY < y + h - 10 && (
        <rect x={x + 22 + (shown.length ? 0 : 0)} y={lastY - 14 + (shown.length ? 0 : 0)} width={14} height={28} fill={SOFT} opacity={cursorOn ? 0.7 : 0.15} />
      )}
      {ghost > 0.01 && shown.length === 0 && (
        <Txt x={x + w / 2} y={y + head + (h - head) / 2} size={34} color="#6f7d90" italic weight={500} opacity={ghost}>
          {ghostText}
        </Txt>
      )}
    </g>
  );
}

// ── marks ──────────────────────────────────────────────────────────────────
export function Cross({ x, y, r = 22, color = RED_LIT, opacity = 1, w = 6 }: { x: number; y: number; r?: number; color?: string; opacity?: number; w?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={w} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x + r} y2={y + r} />
      <line x1={x + r} y1={y - r} x2={x - r} y2={y + r} />
    </g>
  );
}
export function Tick({ x, y, r = 22, color = GREEN_LIT, opacity = 1, w = 6 }: { x: number; y: number; r?: number; color?: string; opacity?: number; w?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <path
      d={`M ${x - r} ${y} L ${x - r * 0.3} ${y + r * 0.7} L ${x + r} ${y - r * 0.7}`}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}
/** A rounded tag (error name, value) with text. */
export function Tag({ x, y, text, color, opacity = 1, size = 26, fill, textColor = '#ffffff', anchor = 'start', fontFamily = mono }: {
  x: number;
  y: number;
  text: string;
  color: string;
  opacity?: number;
  size?: number;
  fill?: string;
  textColor?: string;
  anchor?: 'start' | 'middle';
  fontFamily?: string;
}) {
  if (opacity <= 0.01) return null;
  const w = monoW(text, size) + size * 1.1;
  const h = size * 1.7;
  const x0 = anchor === 'middle' ? x - w / 2 : x;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2.6} fill={fill ?? mix(color, '#000000', 0.25)} stroke={mix(color, '#ffffff', 0.3)} strokeWidth={2} />
      <Txt x={x0 + w / 2} y={y + 1} size={size} color={textColor} font={fontFamily} weight={700}>
        {text}
      </Txt>
    </g>
  );
}
/** Strike a line through a span of text. */
export function Strike({ x1, x2, y, p, color = RED_LIT, opacity = 1 }: { x1: number; x2: number; y: number; p: number; color?: string; opacity?: number }) {
  if (p <= 0.01 || opacity <= 0.01) return null;
  return <line x1={x1} y1={y} x2={lerp(x1, x2, clamp01(p))} y2={y} stroke={color} strokeWidth={5} strokeLinecap="round" opacity={opacity} />;
}

// ── code skeleton: coloured bars that read as "some code" without saying any ─
const BARS: [number, number, string][] = [
  [0, 0.62, '#7fb4e6'],
  [0.12, 0.74, '#c9b3f2'],
  [0.12, 0.46, '#f2c77a'],
  [0.24, 0.58, '#8fd6b0'],
  [0.12, 0.36, '#f29a8f'],
  [0, 0.28, '#7fb4e6'],
];
export function CodeBars({ x, y, w, rowH, barH, opacity = 1, rows = 6 }: { x: number; y: number; w: number; rowH: number; barH: number; opacity?: number; rows?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {BARS.slice(0, rows).map(([ind, len, c], i) => (
        <rect key={i} x={x + ind * w} y={y + i * rowH - barH / 2} width={len * w} height={barH} rx={barH / 2} fill={c} />
      ))}
    </g>
  );
}

/** A type written in parts, each with its own colour: [text, colour][] */
export type TypeParts = [string, string][];
/** Effect<A, E, R> with A, E and R in their colours; pass the three slot names. */
export function effectType(a: string, e: string, r: string, base = '#f4f8fc'): TypeParts {
  const col = (s: string, c: string) => (s === 'never' ? '#c3ccd8' : c);
  return [
    ['Effect<', base],
    [a, col(a, GREEN_LIT)],
    [', ', base],
    [e, col(e, RED_LIT)],
    [', ', base],
    [r, col(r, PURPLE_LIT)],
    ['>', base],
  ];
}
/** One line of coloured type text. */
export function TypeLine({ x, y, parts, size = 40, opacity = 1, anchor = 'middle', dy = 0 }: {
  x: number;
  y: number;
  parts: TypeParts;
  size?: number;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  dy?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y + dy}
      fontSize={size}
      fontFamily={mono}
      fontWeight={700}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={opacity}
      style={MONO_STYLE}
      xmlSpace="preserve"
    >
      {parts.map(([t, c], i) => (
        <tspan key={i} fill={c}>
          {t}
        </tspan>
      ))}
    </text>
  );
}
/** Which of a list of timed states is showing at T, and how far the change into it has gone. */
export function phase<V>(T: number, states: [number, V][], dur = 0.5): { cur: V; prev: V | null; u: number } {
  let i = 0;
  while (i + 1 < states.length && T >= states[i + 1][0]) i++;
  const u = clamp01((T - states[i][0]) / dur);
  return { cur: states[i][1], prev: i > 0 && u < 1 ? states[i - 1][1] : null, u: ease.enter(u) };
}
/** A stop sign; `go` 0..1 turns it into a green go disc with a tick. */
export function StopSign({ x, y, r = 24, go = 0, opacity = 1 }: { x: number; y: number; r?: number; go?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) * Math.PI) / 4;
    return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`;
  }).join(' ');
  return (
    <g opacity={opacity}>
      <polygon points={pts} fill={mix('#d94a3f', '#2f9e66', go)} stroke="#ffffff" strokeWidth={2.5} />
      {go < 0.5 ? (
        <rect x={x - r * 0.55} y={y - r * 0.14} width={r * 1.1} height={r * 0.28} rx={2} fill="#ffffff" opacity={1 - go * 2} />
      ) : (
        <path d={`M ${x - r * 0.45} ${y} L ${x - r * 0.1} ${y + r * 0.35} L ${x + r * 0.5} ${y - r * 0.35}`} fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" opacity={go * 2 - 1} />
      )}
    </g>
  );
}
/** Welding sparks around (x, y) while `p` runs 0→1. */
export function Sparks({ x, y, p, color = GOLD_LIT }: { x: number; y: number; p: number; color?: string }) {
  if (p <= 0.01 || p >= 0.99) return null;
  return (
    <g opacity={Math.sin(Math.PI * p)}>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2 + 0.3;
        const r0 = 10 + 30 * p;
        const r1 = r0 + 16;
        return <line key={i} x1={x + r0 * Math.cos(a)} y1={y + r0 * Math.sin(a)} x2={x + r1 * Math.cos(a)} y2={y + r1 * Math.sin(a)} stroke={color} strokeWidth={3} strokeLinecap="round" />;
      })}
    </g>
  );
}

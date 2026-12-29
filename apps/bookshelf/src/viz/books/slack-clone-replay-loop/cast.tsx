// Looping the Slack Clone with Replay: the recurring cast. The room, the two emulators, the chat app, Ada and
// Linus, the recording tapes, the browsers and the film. Every chapter draws these the same way, in the same colours.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const MUTED = '#a3b1c6';
export const DIM = '#64708a';
export const SLATE = '#2b3142'; // the room
export const ROOM_EDGE = '#c9d3e6';
export const BLUE = '#3b82c4'; // durable streams
export const BLUE_L = '#82bcf2';
export const TEALC = '#2aa198'; // auth
export const TEAL_L = '#5fd6c9';
export const RED = '#a01f3c'; // the chat app (book red)
export const RED_L = '#e2577a';
export const ADA = '#e0a030';
export const ADA_L = '#f7c65e';
export const LINUS = '#8b6fd0';
export const LINUS_L = '#b9a2f5';
export const REC = '#ef4444'; // record dots, the playhead
export const TROUBLE = '#ff6b4a'; // always trouble
export const GOOD = '#34d399'; // always right
export const FILM = '#d5dbe6'; // pale grey frames
export const mono = colors.font.mono;
export const ui = colors.font.ui;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** a short 0→1→0 bump starting at `at` */
export const bump = (T: number, at: number, dur = 0.8) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) => clamp01((p * (n + spread - 1) - i) / spread);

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

export type Box = { x: number; y: number; w: number; h: number }; // centre and size
export const lerpBox = (a: Box, b: Box, u: number): Box => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
});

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
  halo = true,
  spacing,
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
  halo?: boolean;
  spacing?: number;
  italic?: boolean;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={opacity}
      letterSpacing={spacing}
      stroke={halo ? 'rgba(8,10,16,0.85)' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

/** soft round glow made of layered translucent circles */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      {[1, 0.72, 0.48, 0.28].map((k, i) => (
        <circle key={i} cx={x} cy={y} r={r * k} fill={color} opacity={0.06 + i * 0.03} />
      ))}
    </g>
  );
}

/** A tick in a circle. `p` draws it on. */
export function Check({ x, y, r, p = 1, color = GOOD, opacity = 1 }: { x: number; y: number; r: number; p?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003 || p <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.18 * p} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={Math.max(2.5, r * 0.1)} opacity={p} />
      <path
        d={`M${x - r * 0.45},${y + r * 0.02} L${x - r * 0.1},${y + r * 0.36} L${x + r * 0.48},${y - r * 0.34}`}
        fill="none"
        stroke={color}
        strokeWidth={Math.max(3, r * 0.17)}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
      />
    </g>
  );
}

/** An X drawn on, for crossed-out things. */
export function Cross({ x, y, r, p = 1, color = TROUBLE, width = 5 }: { x: number; y: number; r: number; p?: number; color?: string; width?: number }) {
  if (p <= 0.001) return null;
  const a = clamp01(p * 2);
  const b = clamp01(p * 2 - 1);
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

// ── gradients shared by every chapter ───────────────────────────────────────
/** Render once per chapter inside the scene, with that chapter's id prefix. */
export function CastDefs({ id }: { id: string }) {
  const lin = (name: string, top: string, bottom: string) => (
    <linearGradient id={`${id}-${name}`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={top} />
      <stop offset="1" stopColor={bottom} />
    </linearGradient>
  );
  return (
    <defs>
      {lin('room', '#353d52', '#20263a')}
      {lin('blue', '#4b93d6', '#245a8f')}
      {lin('teal', '#35b3a8', '#1a6f68')}
      {lin('red', '#b8284a', '#6e1229')}
      {lin('panel', '#1d2333', '#121620')}
      {lin('screen', '#262d40', '#181d2b')}
      {lin('film', '#e3e8f0', '#b9c1cf')}
      {lin('sheen', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)')}
      <radialGradient id={`${id}-ada`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffd98a" />
        <stop offset="0.6" stopColor={ADA} />
        <stop offset="1" stopColor="#9a6610" />
      </radialGradient>
      <radialGradient id={`${id}-linus`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#d4c4ff" />
        <stop offset="0.6" stopColor={LINUS} />
        <stop offset="1" stopColor="#4f3a8c" />
      </radialGradient>
      <radialGradient id={`${id}-vignette`} cx="0.5" cy="0.42" r="0.75">
        <stop offset="0" stopColor="#3a4566" stopOpacity="0.22" />
        <stop offset="1" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <pattern id={`${id}-dots`} width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="12" cy="12" r="1.3" fill="#c9d3e6" opacity="0.13" />
      </pattern>
    </defs>
  );
}

/** a faint pool of light behind the hero */
export function Backdrop({ id, opacity = 1 }: { id: string; opacity?: number }) {
  return <rect x={0} y={0} width={1280} height={720} fill={`url(#${id}-vignette)`} opacity={opacity} />;
}

// ── the room: one machine ───────────────────────────────────────────────────
/** rounded rectangle outline as a path, starting at the top-left corner, clockwise */
export function roundRectPath(L: number, T: number, W: number, H: number, r: number): string {
  const R = L + W;
  const B = T + H;
  return `M${L + r},${T} H${R - r} Q${R},${T} ${R},${T + r} V${B - r} Q${R},${B} ${R - r},${B} H${L + r} Q${L},${B} ${L},${B - r} V${T + r} Q${L},${T} ${L + r},${T} Z`;
}

export function Room({
  id,
  b,
  opacity = 1,
  phase = 0,
  dashed = 0,
  doors = 0,
  doorGlow,
  dim = 0,
  children,
}: {
  id: string;
  b: Box;
  opacity?: number;
  /** 0..1 position of the light running round the rim */
  phase?: number;
  /** 0 solid wall, 1 a dashed fence */
  dashed?: number;
  /** 0 closed, 1 doors open on every side */
  doors?: number;
  /** how brightly the open doors are lit (defaults to `doors`) */
  doorGlow?: number;
  dim?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.003) return null;
  const L = b.x - b.w / 2;
  const T = b.y - b.h / 2;
  const r = 34;
  const d = roundRectPath(L, T, b.w, b.h, r);
  const dash = dashed > 0.01 ? `${lerp(1000, 26, dashed)} ${lerp(0, 16, dashed)}` : undefined;
  // doors: four on the long sides, two on the short ones
  const doorList: { x: number; y: number; horiz: boolean }[] = [];
  for (const f of [0.2, 0.4, 0.6, 0.8]) {
    doorList.push({ x: L + b.w * f, y: T, horiz: true });
    doorList.push({ x: L + b.w * f, y: T + b.h, horiz: true });
  }
  for (const f of [0.33, 0.67]) {
    doorList.push({ x: L, y: T + b.h * f, horiz: false });
    doorList.push({ x: L + b.w, y: T + b.h * f, horiz: false });
  }
  const dw = 46 * doors;
  const lit = doorGlow ?? doors;
  return (
    <g opacity={opacity}>
      {/* thickness: a darker slab under the floor */}
      <path d={roundRectPath(L + 4, T + 14, b.w, b.h, r)} fill="#0b0e16" opacity={0.7} />
      <path d={d} fill={`url(#${id}-room)`} />
      <path d={d} fill={`url(#${id}-dots)`} />
      <path d={roundRectPath(L + 3, T + 3, b.w - 6, b.h * 0.4, r - 3)} fill={`url(#${id}-sheen)`} opacity={0.18} />
      <path d={d} fill="none" stroke={ROOM_EDGE} strokeWidth={3} opacity={0.75 * (1 - dim * 0.5)} strokeDasharray={dash} />
      {/* the light running round the rim */}
      <path
        d={d}
        fill="none"
        stroke="#ffffff"
        strokeWidth={4}
        strokeLinecap="round"
        pathLength={1000}
        strokeDasharray="70 930"
        strokeDashoffset={-phase * 1000}
        opacity={0.55 * (1 - dashed) * (1 - dim)}
      />
      {doors > 0.01 &&
        doorList.map((o, i) => (
          <g key={i}>
            {o.horiz ? (
              <>
                <rect x={o.x - dw / 2} y={o.y - 6} width={dw} height={12} fill="#0b0e16" />
                <rect x={o.x - dw / 2 - 3} y={o.y - 12} width={6} height={24} rx={2} fill={TROUBLE} opacity={lit} />
                <rect x={o.x + dw / 2 - 3} y={o.y - 12} width={6} height={24} rx={2} fill={TROUBLE} opacity={lit} />
                <Glow x={o.x} y={o.y} r={34} color={TROUBLE} opacity={lit * 0.8} />
              </>
            ) : (
              <>
                <rect x={o.x - 6} y={o.y - dw / 2} width={12} height={dw} fill="#0b0e16" />
                <rect x={o.x - 12} y={o.y - dw / 2 - 3} width={24} height={6} rx={2} fill={TROUBLE} opacity={lit} />
                <rect x={o.x - 12} y={o.y + dw / 2 - 3} width={24} height={6} rx={2} fill={TROUBLE} opacity={lit} />
                <Glow x={o.x} y={o.y} r={34} color={TROUBLE} opacity={lit * 0.8} />
              </>
            )}
          </g>
        ))}
      {children}
      {dim > 0.01 && <path d={d} fill="#0b0e16" opacity={dim * 0.45} />}
    </g>
  );
}

// ── the services ────────────────────────────────────────────────────────────
/** A raised rounded box: shadow, gradient body, sheen and a rim. */
export function Slab({
  id,
  b,
  grad,
  rim,
  opacity = 1,
  r = 18,
  glow = 0,
  children,
}: {
  id: string;
  b: Box;
  grad: 'blue' | 'teal' | 'red' | 'panel' | 'screen' | 'film';
  rim: string;
  opacity?: number;
  r?: number;
  glow?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.003 || b.w < 2 || b.h < 2) return null;
  const L = b.x - b.w / 2;
  const T = b.y - b.h / 2;
  const rr = Math.min(r, b.w / 2, b.h / 2);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={L - 10} y={T - 10} width={b.w + 20} height={b.h + 20} rx={rr + 10} fill={rim} opacity={0.16 * glow} />}
      <rect x={L + 3} y={T + 9} width={b.w} height={b.h} rx={rr} fill="#05070c" opacity={0.55} />
      <rect x={L} y={T} width={b.w} height={b.h} rx={rr} fill={`url(#${id}-${grad})`} />
      <rect x={L + 2} y={T + 2} width={b.w - 4} height={Math.min(b.h * 0.45, 60)} rx={rr - 2} fill={`url(#${id}-sheen)`} opacity={0.35} />
      <rect x={L} y={T} width={b.w} height={b.h} rx={rr} fill="none" stroke={rim} strokeWidth={2.5} opacity={0.9} />
      {children}
    </g>
  );
}

/** The streams emulator: a blue box with a log strip whose cells slide by. */
export function StreamsBox({ id, b, opacity = 1, flow = 0, glow = 0 }: { id: string; b: Box; opacity?: number; flow?: number; glow?: number }) {
  if (opacity <= 0.003) return null;
  const L = b.x - b.w / 2;
  const stripY = b.y - b.h * 0.2;
  const stripH = Math.min(34, b.h * 0.3);
  const cell = 30;
  const n = Math.ceil((b.w - 40) / cell) + 2;
  const off = (flow * cell) % cell;
  const clipId = `${id}-streams-clip-${Math.round(b.x)}-${Math.round(b.y)}`;
  return (
    <Slab id={id} b={b} grad="blue" rim={BLUE_L} opacity={opacity} glow={glow}>
      <clipPath id={clipId}>
        <rect x={L + 20} y={stripY - stripH / 2} width={b.w - 40} height={stripH} rx={6} />
      </clipPath>
      <rect x={L + 20} y={stripY - stripH / 2} width={b.w - 40} height={stripH} rx={6} fill="#0d2440" />
      <g clipPath={`url(#${clipId})`}>
        {Array.from({ length: n }, (_, i) => {
          const x = L + 20 + i * cell - off;
          const k = (i + Math.floor(flow)) % 5;
          return <rect key={i} x={x + 3} y={stripY - stripH / 2 + 6} width={cell - 6} height={stripH - 12} rx={3} fill={BLUE_L} opacity={0.35 + 0.12 * k} />;
        })}
      </g>
    </Slab>
  );
}

/** A key: ring head, shaft and teeth whose heights give it its shape. */
export function KeyIcon({
  x,
  y,
  s = 1,
  color = TEAL_L,
  teeth = [1, 0.5, 0.8],
  opacity = 1,
  angle = 0,
}: {
  x: number;
  y: number;
  s?: number;
  color?: string;
  teeth?: number[];
  opacity?: number;
  angle?: number;
}) {
  if (opacity <= 0.003) return null;
  const tw = 9;
  return (
    <g transform={`translate(${x},${y}) rotate(${angle}) scale(${s})`} opacity={opacity}>
      <circle cx={-26} cy={0} r={14} fill="none" stroke={color} strokeWidth={6} />
      <rect x={-12} y={-3.5} width={46} height={7} rx={2} fill={color} />
      {teeth.map((t, i) => (
        <rect key={i} x={6 + i * (tw + 3)} y={3} width={tw} height={4 + t * 11} rx={1.5} fill={color} />
      ))}
    </g>
  );
}

export function AuthBox({ id, b, opacity = 1, glow = 0, keyDx = 0, keyAngle = 0 }: { id: string; b: Box; opacity?: number; glow?: number; keyDx?: number; keyAngle?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <Slab id={id} b={b} grad="teal" rim={TEAL_L} opacity={opacity} glow={glow}>
      <KeyIcon x={b.x + keyDx} y={b.y + b.h * 0.05} s={Math.min(1.2, b.h / 80)} color="#d9fff9" angle={keyAngle} />
    </Slab>
  );
}

// ── Ada and Linus ───────────────────────────────────────────────────────────
export type Who = 'ada' | 'linus';
export const whoColor = (w: Who) => (w === 'ada' ? ADA : LINUS);
export const whoLight = (w: Who) => (w === 'ada' ? ADA_L : LINUS_L);
export const whoName = (w: Who) => (w === 'ada' ? 'Ada' : 'Linus');

export function Avatar({ id, who, x, y, r, opacity = 1 }: { id: string; who: Who; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.003 || r < 1) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x + 2} cy={y + 5} r={r} fill="#05070c" opacity={0.5} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-${who})`} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={whoLight(who)} strokeWidth={Math.max(1.5, r * 0.07)} />
      <text x={x} y={y + r * 0.04} fontSize={r * 1.1} fontFamily={ui} fontWeight={800} fill="#1a1208" textAnchor="middle" dominantBaseline="middle">
        {who === 'ada' ? 'A' : 'L'}
      </text>
    </g>
  );
}

/** A chat bubble. Ada's sit on the left, Linus's on the right. */
export function Bubble({
  x,
  y,
  w,
  h = 44,
  who,
  text,
  size = 22,
  opacity = 1,
  scale = 1,
  textOpacity = 1,
}: {
  /** left edge for Ada's, right edge for Linus's */
  x: number;
  y: number;
  w: number;
  h?: number;
  who: Who;
  text?: string;
  size?: number;
  opacity?: number;
  scale?: number;
  /** 1 shows the words, 0 folds them into a plain bar */
  textOpacity?: number;
}) {
  if (opacity <= 0.003 || scale <= 0.01) return null;
  const left = who === 'ada' ? x : x - w;
  const ox = who === 'ada' ? left : left + w;
  const c = whoColor(who);
  return (
    <g opacity={opacity} transform={`translate(${ox},${y}) scale(${scale}) translate(${-ox},${-y})`}>
      <rect x={left} y={y - h / 2} width={w} height={h} rx={h / 2} fill={mix(c, '#14182a', 0.55)} stroke={c} strokeWidth={2} />
      {text && textOpacity > 0.01 && (
        <text x={left + w / 2} y={y + 1} fontSize={size} fontFamily={ui} fontWeight={600} fill="#f4f1ea" textAnchor="middle" dominantBaseline="middle" opacity={textOpacity}>
          {text}
        </text>
      )}
      {(!text || textOpacity < 0.99) && (
        <rect x={left + 18} y={y - 4} width={w - 36} height={8} rx={4} fill={c} opacity={0.85 * (text ? 1 - textOpacity : 1)} />
      )}
    </g>
  );
}

/** The chat app: a crimson window with two bubbles. */
export function ChatApp({ id, b, opacity = 1, glow = 0, live = 0 }: { id: string; b: Box; opacity?: number; glow?: number; live?: number }) {
  if (opacity <= 0.003) return null;
  const L = b.x - b.w / 2;
  const T = b.y - b.h / 2;
  const bar = Math.min(34, b.h * 0.18);
  const bw = b.w * 0.5;
  const bh = Math.min(30, b.h * 0.17);
  return (
    <Slab id={id} b={b} grad="red" rim={RED_L} opacity={opacity} glow={glow}>
      <line x1={L} y1={T + bar} x2={L + b.w} y2={T + bar} stroke={RED_L} strokeWidth={1.5} opacity={0.6} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={L + 18 + i * 16} cy={T + bar / 2} r={4.5} fill="#ffd0da" opacity={0.65} />
      ))}
      <rect x={L + 14} y={T + bar + 14} width={bw} height={bh} rx={bh / 2} fill={ADA} opacity={0.85} />
      <rect x={L + b.w - 14 - bw * 0.8} y={T + bar + 24 + bh} width={bw * 0.8} height={bh} rx={bh / 2} fill={LINUS} opacity={0.9} />
      {live > 0.01 && <circle cx={L + b.w - 18} cy={T + bar / 2} r={6} fill={GOOD} opacity={live} />}
    </Slab>
  );
}

// ── command chip ───────────────────────────────────────────────────────────
export const COMMAND = 'pnpm record:replay';
export function CommandChip({ x, y, opacity = 1, glow = 0, size = 28, scale = 1 }: { x: number; y: number; opacity?: number; glow?: number; size?: number; scale?: number }) {
  if (opacity <= 0.003) return null;
  const w = (COMMAND.length + 2) * size * 0.6 + 36;
  const h = size * 1.8;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${scale})`}>
      {glow > 0.01 && <rect x={-w / 2 - 12} y={-h / 2 - 12} width={w + 24} height={h + 24} rx={h / 2 + 12} fill={GOOD} opacity={0.12 * glow} />}
      <rect x={-w / 2 + 2} y={-h / 2 + 6} width={w} height={h} rx={12} fill="#05070c" opacity={0.6} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill="#0f1420" stroke={mix('#5b6b88', GOOD, glow)} strokeWidth={2.5} />
      <text x={-w / 2 + 18} y={1} fontSize={size} fontFamily={mono} fontWeight={600} dominantBaseline="middle">
        <tspan fill={GOOD}>$ </tspan>
        <tspan fill="#eef2f8">{COMMAND}</tspan>
      </text>
    </g>
  );
}
export const commandWidth = (size = 28) => (COMMAND.length + 2) * size * 0.6 + 36;

// ── browsers and tapes ─────────────────────────────────────────────────────
/** A browser window: title bar with a record dot, a dark screen. Children draw on the screen. */
export function Browser({
  id,
  b,
  who,
  opacity = 1,
  rec = 0,
  title,
  titleSize = 22,
  children,
}: {
  id: string;
  b: Box;
  who: Who;
  opacity?: number;
  /** 0..1 strength of the record dot */
  rec?: number;
  title?: string;
  titleSize?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.003 || b.w < 4) return null;
  const L = b.x - b.w / 2;
  const T = b.y - b.h / 2;
  const bar = Math.max(26, Math.min(46, b.h * 0.13));
  const c = whoColor(who);
  return (
    <g opacity={opacity}>
      <rect x={L + 4} y={T + 12} width={b.w} height={b.h} rx={16} fill="#04060a" opacity={0.6} />
      <rect x={L} y={T} width={b.w} height={b.h} rx={16} fill={`url(#${id}-screen)`} />
      <path d={`M${L + 16},${T} H${L + b.w - 16} Q${L + b.w},${T} ${L + b.w},${T + 16} V${T + bar} H${L} V${T + 16} Q${L},${T} ${L + 16},${T} Z`} fill={mix(c, '#141826', 0.62)} />
      <rect x={L} y={T} width={b.w} height={b.h} rx={16} fill="none" stroke={c} strokeWidth={2.5} />
      {rec > 0.01 && (
        <>
          <Glow x={L + 22} y={T + bar / 2} r={18} color={REC} opacity={rec} />
          <circle cx={L + 22} cy={T + bar / 2} r={7.5} fill={REC} opacity={rec} />
        </>
      )}
      {title && (
        <text x={L + (rec > 0.01 ? 40 : 18)} y={T + bar / 2 + 1} fontSize={titleSize} fontFamily={ui} fontWeight={600} fill="#eef0f6" dominantBaseline="middle">
          {title}
        </text>
      )}
      {children}
    </g>
  );
}
export const browserBar = (b: Box) => Math.max(26, Math.min(46, b.h * 0.13));

/** A recording tape: a strip that grows left to right with tick marks; a red dot rides its head. */
export function Tape({
  x,
  y,
  w,
  p,
  who,
  ticks = [],
  opacity = 1,
  h = 22,
  rec = 1,
}: {
  x: number;
  y: number;
  /** full length */
  w: number;
  /** 0..1 grown */
  p: number;
  who: Who;
  /** tick positions 0..1 along the full length; only the ones already reached show */
  ticks?: { at: number; k: number }[];
  opacity?: number;
  h?: number;
  rec?: number;
}) {
  if (opacity <= 0.003) return null;
  const c = whoColor(who);
  const len = Math.max(0, w * clamp01(p));
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#0c1018" stroke={mix(c, '#0c1018', 0.6)} strokeWidth={1.5} />
      {len > 1 && <rect x={x} y={y - h / 2} width={len} height={h} rx={h / 2} fill={mix(c, '#0c1018', 0.45)} />}
      {ticks.map((t, i) =>
        t.at * w <= len ? (
          <rect key={i} x={x + t.at * w - 1.5} y={y - (h / 2 - 3) * t.k} width={3} height={(h - 6) * t.k} rx={1.5} fill={whoLight(who)} />
        ) : null,
      )}
      {rec > 0.01 && (
        <>
          <Glow x={x + len} y={y} r={h} color={REC} opacity={rec} />
          <circle cx={x + len} cy={y} r={h * 0.38} fill={REC} opacity={rec} />
        </>
      )}
    </g>
  );
}

// ── the film ───────────────────────────────────────────────────────────────
/** A pale film frame with sprocket holes top and bottom; children draw inside the picture area. */
export function FilmFrame({ id, b, opacity = 1, roll = 0, children }: { id: string; b: Box; opacity?: number; roll?: number; children?: ReactNode }) {
  if (opacity <= 0.003 || b.w < 4) return null;
  const L = b.x - b.w / 2;
  const T = b.y - b.h / 2;
  const band = Math.max(12, b.h * 0.085);
  const holes = Math.max(4, Math.floor(b.w / 34));
  return (
    <g opacity={opacity}>
      <rect x={L + 4} y={T + 12} width={b.w} height={b.h} rx={8} fill="#04060a" opacity={0.6} />
      <rect x={L} y={T} width={b.w} height={b.h} rx={8} fill={`url(#${id}-film)`} />
      {Array.from({ length: holes }, (_, i) => {
        const pitch = b.w / holes;
        const hx = L + (((i + 0.5) * pitch + roll * pitch) % b.w) - 7;
        if (hx < L + 2 || hx > L + b.w - 16) return null;
        return (
          <g key={i}>
            <rect x={hx} y={T + band * 0.28} width={14} height={band * 0.44} rx={2.5} fill="#2a2f3c" />
            <rect x={hx} y={T + b.h - band * 0.72} width={14} height={band * 0.44} rx={2.5} fill="#2a2f3c" />
          </g>
        );
      })}
      <rect x={L + 8} y={T + band} width={b.w - 16} height={b.h - band * 2} rx={4} fill="#151a27" />
      {children}
    </g>
  );
}
export const filmInner = (b: Box): Box => {
  const band = Math.max(12, b.h * 0.085);
  return { x: b.x, y: b.y, w: b.w - 16, h: b.h - band * 2 };
};

/** The recording as an object: a teal-grey reel card with a record dot. */
export function RecordingCard({
  x,
  y,
  w = 220,
  h = 140,
  who,
  opacity = 1,
  spin = 0,
  label,
  labelSize = 24,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  who?: Who;
  opacity?: number;
  spin?: number;
  label?: string;
  labelSize?: number;
}) {
  if (opacity <= 0.003) return null;
  const c = who ? whoColor(who) : '#7c8aa6';
  const L = x - w / 2;
  const T = y - h / 2;
  const rr = Math.min(w, h) * 0.28;
  const cx = L + w * 0.3;
  return (
    <g opacity={opacity}>
      <rect x={L + 4} y={T + 10} width={w} height={h} rx={16} fill="#04060a" opacity={0.6} />
      <rect x={L} y={T} width={w} height={h} rx={16} fill="#1a2030" stroke={c} strokeWidth={2.5} />
      <circle cx={cx} cy={y} r={rr} fill="#0d1119" stroke={mix(c, '#ffffff', 0.25)} strokeWidth={2} />
      {[0, 1, 2].map((i) => {
        const a = spin * Math.PI * 2 + (i * Math.PI * 2) / 3;
        return <circle key={i} cx={cx + Math.cos(a) * rr * 0.55} cy={y + Math.sin(a) * rr * 0.55} r={rr * 0.18} fill={c} opacity={0.85} />;
      })}
      <circle cx={cx} cy={y} r={rr * 0.16} fill="#e9edf5" />
      {Array.from({ length: 5 }, (_, i) => (
        <rect key={i} x={L + w * 0.56} y={T + h * 0.24 + i * h * 0.12} width={w * (0.32 - (i % 2) * 0.1)} height={h * 0.05} rx={2} fill={c} opacity={0.55} />
      ))}
      <circle cx={L + w - 16} cy={T + 16} r={6.5} fill={REC} />
      {label && (
        <Txt x={x} y={T + h + labelSize * 0.95} size={labelSize} color={TEXT}>
          {label}
        </Txt>
      )}
    </g>
  );
}

/** a small cloud */
export function Cloud({ x, y, s = 1, color = '#8da2be', opacity = 1, dashed = false }: { x: number; y: number; s?: number; color?: string; opacity?: number; dashed?: boolean }) {
  if (opacity <= 0.003) return null;
  const d =
    'M-70,25 Q-95,25 -95,2 Q-95,-22 -68,-22 Q-62,-52 -30,-52 Q-8,-70 18,-52 Q48,-60 60,-30 Q95,-30 95,0 Q95,25 68,25 Z';
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d={d} fill={mix(color, '#0b0e16', 0.78)} stroke={color} strokeWidth={2.5 / s} strokeDasharray={dashed ? `${10 / s} ${7 / s}` : undefined} />
    </g>
  );
}

/** a small laptop */
export function Laptop({ x, y, s = 1, color = MUTED, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <rect x={-60} y={-46} width={120} height={78} rx={8} fill="#141a28" stroke={color} strokeWidth={3} />
      <rect x={-50} y={-37} width={100} height={60} rx={3} fill={mix(color, '#0b0e16', 0.75)} />
      <path d="M-78,34 H78 L70,46 H-70 Z" fill={color} opacity={0.85} />
    </g>
  );
}

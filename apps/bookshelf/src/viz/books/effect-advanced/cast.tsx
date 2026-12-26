// Effect, the good parts (advanced): the recurring cast. A crate (teal box of number tiles, one crate = one chunk), the
// pull packet (a purple pulse pointing upstream), the done token (the only amber hexagon), a fiber (a named capsule,
// grey when parked, blue when running), value tiles (one pastel per number, everywhere), the journal (cream paper,
// pencil lines) and the socket (a service box with a plug on top and a notch underneath). Every chapter draws these,
// so the same thing keeps the same shape, colour and name.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';
import type { ChannelRef, Timeline } from '../../core';

// ── palette ──
export const PURPLE = '#6a3f9e'; // the machine itself
export const PURPLE_LIT = '#b892f2'; // its rim / light
export const PURPLE_DEEP = '#2c1846';
export const TEAL = '#2dd4bf'; // crates (chunks)
export const TEAL_DEEP = '#0d5a52';
export const AMBER = '#fbbf24'; // done, and waiting — nothing else
export const RED = '#fb7185'; // trouble
export const GREEN = '#34d399'; // right
export const BLUE = '#60a5fa'; // a running fiber
export const PARKED = '#6b7689'; // a parked fiber
export const CREAM = '#f3ead2'; // the journal
export const PENCIL = '#8c8577';
export const INK = colors.TEXT;
export const SOFT = '#b9c4d6';
export const DIM = '#5f6b80';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

/** One pastel per value, the same everywhere (10, 20… keep the colour of 1, 2… they were mapped from). */
const PASTEL = ['#a5b4fc', '#f9a8d4', '#67e8f9', '#d9f99d', '#c4b5fd', '#fed7aa', '#f0abfc', '#a7f3d0', '#cbd5e1'];
export const tileColor = (v: number) => {
  const n = v >= 10 && v % 10 === 0 ? v / 10 : v;
  return PASTEL[(((n - 1) % 9) + 9) % 9];
};

// ── small maths ──
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** progress of item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 over u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
export const frac = (v: number) => v - Math.floor(v);
/** where u sits between a and b, clamped */
export const span = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));

/** Mix two '#rrggbb' colours. */
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** A channel that is 0, rises to 1 at `on` and (optionally) falls back to 0 at `off`. */
export function vis(tl: Timeline, name: string, on: number, off?: number, din = 0.5, dout = 0.5): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at: on, dur: din, ease: ease.enter });
  if (off !== undefined) tl.tween(ch, 0, { at: off, dur: dout, ease: ease.move });
  return ch;
}

/** A channel that goes 0 → 1 over a span. */
export function run(tl: Timeline, name: string, at: number, dur: number, e = ease.move): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at, dur, ease: e });
  return ch;
}

// ── defs ──
export function CastDefs({ uid, children }: { uid: string; children?: ReactNode }) {
  const glow = (id: string, c: string, a = 0.55) => (
    <radialGradient id={`${uid}-${id}`}>
      <stop offset="0" stopColor={c} stopOpacity={a} />
      <stop offset="0.45" stopColor={c} stopOpacity={a * 0.3} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  );
  return (
    <defs>
      <linearGradient id={`${uid}-crate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1c8a7d" />
        <stop offset="1" stopColor="#0a3f3a" />
      </linearGradient>
      <linearGradient id={`${uid}-socket`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a2b72" />
        <stop offset="1" stopColor="#1f1033" />
      </linearGradient>
      <linearGradient id={`${uid}-steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a3346" />
        <stop offset="0.5" stopColor="#171d2b" />
        <stop offset="1" stopColor="#0e121b" />
      </linearGradient>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#fbf5e4" />
        <stop offset="1" stopColor="#e4d8b8" />
      </linearGradient>
      <linearGradient id={`${uid}-hex`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fde68a" />
        <stop offset="1" stopColor="#d99a0b" />
      </linearGradient>
      {glow('gPurple', PURPLE_LIT, 0.6)}
      {glow('gTeal', TEAL, 0.5)}
      {glow('gAmber', AMBER, 0.65)}
      {glow('gRed', RED, 0.6)}
      {glow('gGreen', GREEN, 0.5)}
      {glow('gBlue', BLUE, 0.5)}
      {glow('gWhite', '#dfe8ff', 0.08)}
      {children}
    </defs>
  );
}

export type GlowKind = 'gPurple' | 'gTeal' | 'gAmber' | 'gRed' | 'gGreen' | 'gBlue' | 'gWhite';

export function Glow({ uid, kind, x, y, r, opacity = 1 }: { uid: string; kind: GlowKind; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${kind})`} opacity={opacity} />;
}

/** A text label. Default 28px, near-white. */
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  font = ui,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  font?: string;
  spacing?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={clamp01(opacity)}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={font}
      letterSpacing={spacing}
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

/** A value tile: a numbered rounded square in its own pastel. */
export function Tile({
  x,
  y,
  v,
  s = 64,
  opacity = 1,
  text,
  glow = 0,
}: {
  x: number;
  y: number;
  v: number;
  s?: number;
  opacity?: number;
  text?: string;
  glow?: number;
}) {
  if (opacity <= 0.003) return null;
  const c = tileColor(v);
  const r = s * 0.2;
  const label = text ?? String(v);
  const fs = label.length > 2 ? s * 0.36 : label.length > 1 ? s * 0.44 : s * 0.52;
  return (
    <g opacity={clamp01(opacity)}>
      {glow > 0 && <rect x={x - s / 2 - 6} y={y - s / 2 - 6} width={s + 12} height={s + 12} rx={r + 6} fill={c} opacity={0.25 * glow} />}
      <rect x={x - s / 2} y={y - s / 2 + s * 0.06} width={s} height={s} rx={r} fill="#000" opacity={0.35} />
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={r} fill={c} />
      <rect x={x - s / 2 + 3} y={y - s / 2 + 3} width={s - 6} height={s * 0.42} rx={r * 0.8} fill="#fff" opacity={0.28} />
      {label !== '' && (
        <text x={x} y={y + 1} fontSize={fs} fontWeight={800} fontFamily={ui} fill="#1a1530" textAnchor="middle" dominantBaseline="middle">
          {label}
        </text>
      )}
    </g>
  );
}

/** A crate: one chunk, a teal box holding a row of tiles. `vals` are drawn left to right. */
export function Crate({
  uid,
  x,
  y,
  vals,
  s = 54,
  opacity = 1,
  flip,
  glow = 0,
}: {
  uid: string;
  x: number;
  y: number;
  vals: number[];
  s?: number;
  opacity?: number;
  /** per tile, 0..1: flips from vals to flip.to */
  flip?: { to: number[]; u: number[] };
  glow?: number;
}) {
  if (opacity <= 0.003) return null;
  const gap = s * 0.18;
  const pad = s * 0.22;
  const w = vals.length * s + (vals.length - 1) * gap + pad * 2;
  const h = s + pad * 2;
  return (
    <g opacity={clamp01(opacity)}>
      {glow > 0 && <Glow uid={uid} kind="gTeal" x={x} y={y} r={w * 0.9} opacity={glow} />}
      <rect x={x - w / 2} y={y - h / 2 + 5} width={w} height={h} rx={h * 0.22} fill="#000" opacity={0.4} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h * 0.22} fill={`url(#${uid}-crate)`} stroke={TEAL} strokeWidth={3} />
      <rect x={x - w / 2 + 6} y={y - h / 2 + 4} width={w - 12} height={h * 0.18} rx={h * 0.09} fill="#fff" opacity={0.12} />
      {vals.map((v, i) => {
        const tx = x - w / 2 + pad + s / 2 + i * (s + gap);
        const u = flip ? clamp01(flip.u[i] ?? 0) : 0;
        // a flip: squash to a line, swap the face, open again
        const sq = Math.abs(Math.cos(Math.PI * u));
        const face = u < 0.5 ? v : (flip?.to[i] ?? v);
        return (
          <g key={i} transform={`translate(${tx} ${y}) scale(1 ${Math.max(0.04, sq)}) translate(${-tx} ${-y})`}>
            <Tile x={tx} y={y} v={face} s={s} />
          </g>
        );
      })}
    </g>
  );
}
export const crateWidth = (n: number, s = 54) => n * s + (n - 1) * s * 0.18 + s * 0.44;

/** Just the crate's box, as a rectangle (x, y = top left), so a scene can morph it. */
export function CrateBox({ uid, x, y, w, h, opacity = 1 }: { uid: string; x: number; y: number; w: number; h: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  const r = Math.min(w, h) * 0.22;
  return (
    <g opacity={clamp01(opacity)}>
      <rect x={x} y={y + 5} width={w} height={h} rx={r} fill="#000" opacity={0.4} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-crate)`} stroke={TEAL} strokeWidth={3} />
      <rect x={x + 6} y={y + 4} width={w - 12} height={Math.min(14, h * 0.18)} rx={6} fill="#fff" opacity={0.12} />
    </g>
  );
}

/** A tile that flips (squash, swap face, open) as u goes 0 → 1. */
export function FlipTile({ x, y, v, to, u, s = 54, opacity = 1 }: { x: number; y: number; v: number; to: number; u: number; s?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  const k = clamp01(u);
  const sq = Math.max(0.04, Math.abs(Math.cos(Math.PI * k)));
  return (
    <g transform={`translate(${x} ${y}) scale(1 ${sq}) translate(${-x} ${-y})`}>
      <Tile x={x} y={y} v={k < 0.5 ? v : to} s={s} opacity={opacity} />
    </g>
  );
}

/** A pull packet: a purple pulse pointing left (upstream), with a fading trail behind it. */
export function PullPacket({
  uid,
  x,
  y,
  r = 22,
  opacity = 1,
  trail = 0,
  dir = -1,
}: {
  uid: string;
  x: number;
  y: number;
  r?: number;
  opacity?: number;
  /** trail length in px, drawn on the side it came from */
  trail?: number;
  dir?: -1 | 1;
}) {
  if (opacity <= 0.003) return null;
  const n = 6;
  return (
    <g opacity={clamp01(opacity)}>
      {trail > 0 &&
        Array.from({ length: n }, (_, i) => {
          const u = (i + 1) / (n + 1);
          return <circle key={i} cx={x - dir * trail * u} cy={y} r={r * (1 - u * 0.75)} fill={PURPLE_LIT} opacity={0.35 * (1 - u)} />;
        })}
      <Glow uid={uid} kind="gPurple" x={x} y={y} r={r * 3.2} />
      <circle cx={x} cy={y} r={r} fill={PURPLE} stroke={PURPLE_LIT} strokeWidth={3} />
      <path
        d={`M ${x + dir * r * 0.42} ${y - r * 0.46} L ${x - dir * r * 0.3} ${y} L ${x + dir * r * 0.42} ${y + r * 0.46}`}
        fill="none"
        stroke="#f3e8ff"
        strokeWidth={r * 0.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/** The done token: the only amber hexagon in the book. */
export function DoneToken({ uid, x, y, r = 34, opacity = 1, glow = 1 }: { uid: string; x: number; y: number; r?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.003) return null;
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`;
  }).join(' ');
  return (
    <g opacity={clamp01(opacity)}>
      <Glow uid={uid} kind="gAmber" x={x} y={y} r={r * 2.6} opacity={glow} />
      <polygon points={pts} fill={`url(#${uid}-hex)`} stroke="#fff3c4" strokeWidth={2.5} strokeLinejoin="round" />
      {r >= 38 && <text x={x} y={y + 1} fontSize={r * 0.5} fontWeight={800} fontFamily={ui} fill="#3a2600" textAnchor="middle" dominantBaseline="middle">
        DONE
      </text>}
    </g>
  );
}

/** A fiber: a named capsule with a thread icon. `run` 0 = parked (grey), 1 = running (blue). */
export function Fiber({
  uid,
  x,
  y,
  name,
  run: on = 1,
  w,
  h = 60,
  opacity = 1,
  size = 26,
  color = BLUE,
  phase = 0,
}: {
  uid: string;
  x: number;
  y: number;
  name: string;
  run?: number;
  w?: number;
  h?: number;
  opacity?: number;
  size?: number;
  color?: string;
  /** a slowly advancing number: the thread ripples while it runs */
  phase?: number;
}) {
  if (opacity <= 0.003) return null;
  const width = w ?? Math.max(150, name.length * size * 0.56 + h + 30);
  const c = mix(PARKED, color, on);
  const ix = x - width / 2 + h / 2;
  const amp = 7 * on + 2;
  const pts = Array.from({ length: 9 }, (_, i) => {
    const u = i / 8;
    return `${ix - 13 + u * 26},${y + Math.sin(u * Math.PI * 2 + phase * 6) * amp * 0.5}`;
  }).join(' ');
  return (
    <g opacity={clamp01(opacity)}>
      {on > 0.05 && <Glow uid={uid} kind="gBlue" x={x} y={y} r={width * 0.75} opacity={0.5 * on} />}
      <rect x={x - width / 2} y={y - h / 2 + 4} width={width} height={h} rx={h / 2} fill="#000" opacity={0.35} />
      <rect x={x - width / 2} y={y - h / 2} width={width} height={h} rx={h / 2} fill={mix('#151b28', '#13284a', on)} stroke={c} strokeWidth={3} />
      <circle cx={ix} cy={y} r={h / 2 - 9} fill={c} opacity={0.25} />
      <polyline points={pts} fill="none" stroke={c} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      <text x={ix + h / 2 - 2} y={y + 1} fontSize={size} fontWeight={650} fontFamily={ui} fill={on > 0.5 ? INK : SOFT} dominantBaseline="middle">
        {name}
      </text>
    </g>
  );
}
export const fiberWidth = (name: string, h = 60, size = 26) => Math.max(150, name.length * size * 0.56 + h + 30);

/** A pause badge (two bars in a disc), used on a parked fiber. */
export function PauseBadge({ x, y, r = 16, opacity = 1, color = AMBER }: { x: number; y: number; r?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={clamp01(opacity)}>
      <circle cx={x} cy={y} r={r} fill="#1a1408" stroke={color} strokeWidth={2.5} />
      <rect x={x - r * 0.42} y={y - r * 0.45} width={r * 0.28} height={r * 0.9} rx={1.5} fill={color} />
      <rect x={x + r * 0.14} y={y - r * 0.45} width={r * 0.28} height={r * 0.9} rx={1.5} fill={color} />
    </g>
  );
}

/** A word struck through in red: "no locks", "busy wait"… */
export function Struck({ x, y, text, size = 26, opacity = 1, strike = 1, color = SOFT }: { x: number; y: number; text: string; size?: number; opacity?: number; strike?: number; color?: string }) {
  if (opacity <= 0.003) return null;
  const w = text.length * size * 0.55;
  return (
    <g opacity={clamp01(opacity)}>
      <text x={x} y={y} fontSize={size} fontWeight={600} fontFamily={ui} fill={color} textAnchor="middle" dominantBaseline="middle">
        {text}
      </text>
      <line x1={x - w / 2 - 6} y1={y + 1} x2={x - w / 2 - 6 + (w + 12) * clamp01(strike)} y2={y + 1} stroke={RED} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

/** A padlock; `cross` draws a red slash over it. */
export function Padlock({ x, y, s = 1, opacity = 1, cross = 0 }: { x: number; y: number; s?: number; opacity?: number; cross?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={clamp01(opacity)} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -14 -6 L -14 -18 A 14 14 0 0 1 14 -18 L 14 -6" fill="none" stroke={SOFT} strokeWidth={5} />
      <rect x={-22} y={-8} width={44} height={36} rx={6} fill="#2a3142" stroke={SOFT} strokeWidth={3} />
      <circle cx={0} cy={8} r={4.5} fill={SOFT} />
      {cross > 0 && (
        <line x1={-30} y1={-32} x2={-30 + 60 * clamp01(cross)} y2={-32 + 68 * clamp01(cross)} stroke={RED} strokeWidth={6} strokeLinecap="round" />
      )}
    </g>
  );
}

/** The outline of a socket: a box with a round plug on top and a notch underneath. */
export function socketPath(x: number, y: number, w: number, h: number, plug = true, notch = true) {
  const r = 18;
  const pr = 16;
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const y0 = y - h / 2;
  const y1 = y + h / 2;
  const top = plug ? `L ${x - pr} ${y0} A ${pr} ${pr} 0 0 1 ${x + pr} ${y0} ` : '';
  const bottom = notch ? `L ${x + pr} ${y1} A ${pr} ${pr} 0 0 0 ${x - pr} ${y1} ` : '';
  return (
    `M ${x0 + r} ${y0} ${top}L ${x1 - r} ${y0} Q ${x1} ${y0} ${x1} ${y0 + r} L ${x1} ${y1 - r} Q ${x1} ${y1} ${x1 - r} ${y1} ` +
    `${bottom}L ${x0 + r} ${y1} Q ${x0} ${y1} ${x0} ${y1 - r} L ${x0} ${y0 + r} Q ${x0} ${y0} ${x0 + r} ${y0} Z`
  );
}

/** A service box drawn as a socket. `lit` 0..1 brightens the rim; `dark` 0..1 dims it (torn down). */
export function Socket({
  uid,
  x,
  y,
  w,
  h,
  name,
  size = 30,
  opacity = 1,
  lit = 0,
  dark = 0,
  plug = true,
  notch = true,
  notchColor,
  rim = PURPLE_LIT,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  name: string;
  size?: number;
  opacity?: number;
  lit?: number;
  dark?: number;
  plug?: boolean;
  notch?: boolean;
  notchColor?: string;
  rim?: string;
}) {
  if (opacity <= 0.003) return null;
  const d = socketPath(x, y, w, h, plug, notch);
  const stroke = mix(mix(rim, '#ffffff', lit * 0.35), '#3b3550', dark);
  return (
    <g opacity={clamp01(opacity)}>
      {lit > 0.02 && <Glow uid={uid} kind="gPurple" x={x} y={y} r={Math.max(w, h) * 0.8} opacity={lit * (1 - dark)} />}
      <path d={d} transform="translate(0 6)" fill="#000" opacity={0.4} />
      <path d={d} fill={`url(#${uid}-socket)`} opacity={1 - dark * 0.55} stroke={stroke} strokeWidth={3} />
      {notch && notchColor && (
        <path d={`M ${x - 16} ${y + h / 2} A 16 16 0 0 0 ${x + 16} ${y + h / 2}`} fill="none" stroke={notchColor} strokeWidth={4} />
      )}
      <text
        x={x}
        y={y + 1}
        fontSize={size}
        fontWeight={650}
        fontFamily={ui}
        fill={dark > 0.5 ? DIM : INK}
        textAnchor="middle"
        dominantBaseline="middle"
      >
        {name}
      </text>
    </g>
  );
}

/** A small journal sheet icon (cream paper, pencil lines). */
export function JournalIcon({ uid, x, y, s = 1, opacity = 1 }: { uid: string; x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={clamp01(opacity)} transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-22} y={-28} width={44} height={56} rx={4} fill={`url(#${uid}-paper)`} />
      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1={-14} y1={-15 + i * 11} x2={i === 3 ? 4 : 14} y2={-15 + i * 11} stroke={PENCIL} strokeWidth={3} strokeLinecap="round" />
      ))}
    </g>
  );
}

/** A small ring icon (the hub). */
export function RingIcon({ x, y, r = 26, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={clamp01(opacity)}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={PURPLE} strokeWidth={9} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={PURPLE_LIT} strokeWidth={9} strokeDasharray={`${r * 1.6} ${r * 4.68}`} />
    </g>
  );
}

/** The order events of chapters 2 and 3, each with its own colour. */
export const EVENTS = ['OrderPlaced', 'PaymentCaptured', 'OrderShipped'] as const;
export const EVENT_COLOR: Record<string, string> = {
  OrderPlaced: '#f0abfc',
  PaymentCaptured: '#a7f3d0',
  OrderShipped: '#fed7aa',
};
export const eventWidth = (name: string, size = 24) => name.length * size * 0.58 + 34;

/** An event tile: a pastel pill with the event's name. */
export function EventTile({ x, y, name, size = 24, opacity = 1, glow = 0 }: { x: number; y: number; name: string; size?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.003) return null;
  const w = eventWidth(name, size);
  const h = size * 1.9;
  const c = EVENT_COLOR[name] ?? '#cbd5e1';
  return (
    <g opacity={clamp01(opacity)}>
      {glow > 0 && <rect x={x - w / 2 - 8} y={y - h / 2 - 8} width={w + 16} height={h + 16} rx={h / 2 + 8} fill={c} opacity={0.22 * glow} />}
      <rect x={x - w / 2} y={y - h / 2 + 4} width={w} height={h} rx={h * 0.3} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h * 0.3} fill={c} />
      <rect x={x - w / 2 + 3} y={y - h / 2 + 3} width={w - 6} height={h * 0.4} rx={h * 0.25} fill="#fff" opacity={0.25} />
      <text x={x} y={y + 1} fontSize={size} fontWeight={750} fontFamily={ui} fill="#1a1530" textAnchor="middle" dominantBaseline="middle">
        {name}
      </text>
    </g>
  );
}

/** A small coloured chip standing for an event (no text), for trays and rings. */
export function EventChip({ x, y, name, s = 22, opacity = 1 }: { x: number; y: number; name: string; s?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  const c = EVENT_COLOR[name] ?? '#cbd5e1';
  return (
    <g opacity={clamp01(opacity)}>
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.25} fill={c} />
      <rect x={x - s / 2 + 2} y={y - s / 2 + 2} width={s - 4} height={s * 0.38} rx={s * 0.2} fill="#fff" opacity={0.3} />
    </g>
  );
}

// A Token to Remember: the recurring cast. Our token (a teal bead marked 143), the window (an amber ring of 128
// slots), global memory (an indigo strip of square entries) and the query (a pink bead with an arrowhead). Every
// chapter draws these, so the same thing always has the same shape, colour and name.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';
import type { ChannelRef, Timeline } from '../../core';

export const TOKEN = '#198a8a';
export const TOKEN_LIT = '#5fd8d2';
export const AMBER = '#e0a030';
export const AMBER_LIT = '#ffcf6e';
export const INDIGO = '#5b6ee1';
export const INDIGO_LIT = '#a3afff';
export const PINK = '#e879b9';
export const PINK_LIT = '#ffb3de';
export const TROUBLE = '#ff6a4d';
export const RIGHT = '#34d399';
export const INK = colors.TEXT;
export const SOFT = '#b4bfd0';
export const DIM = '#5a6478';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** progress of item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 over u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
/** item i of n moves during its own `span` share of p in 0..1; starts spread evenly */
export const wave = (p: number, i: number, n: number, span = 0.3) => clamp01((p - (n > 1 ? i / (n - 1) : 0) * (1 - span)) / span);
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};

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

/** Gradients for the cast. Render once per chapter with that chapter's id prefix. */
export function CastDefs({ uid }: { uid: string }) {
  const glow = (id: string, c: string, a = 0.55) => (
    <radialGradient id={`${uid}-${id}`}>
      <stop offset="0" stopColor={c} stopOpacity={a} />
      <stop offset="0.45" stopColor={c} stopOpacity={a * 0.3} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  );
  return (
    <defs>
      <radialGradient id={`${uid}-bead`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#c9fffb" />
        <stop offset="0.28" stopColor={TOKEN_LIT} />
        <stop offset="0.75" stopColor={TOKEN} />
        <stop offset="1" stopColor="#0c4d4d" />
      </radialGradient>
      <radialGradient id={`${uid}-beadOther`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#f2f5fa" />
        <stop offset="0.35" stopColor="#b9c3d3" />
        <stop offset="0.8" stopColor="#7d899c" />
        <stop offset="1" stopColor="#3f4756" />
      </radialGradient>
      <radialGradient id={`${uid}-query`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#ffe6f4" />
        <stop offset="0.3" stopColor={PINK_LIT} />
        <stop offset="0.8" stopColor={PINK} />
        <stop offset="1" stopColor="#8f3a6c" />
      </radialGradient>
      <linearGradient id={`${uid}-entry`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#8f9cff" />
        <stop offset="0.55" stopColor={INDIGO} />
        <stop offset="1" stopColor="#3442a0" />
      </linearGradient>
      <linearGradient id={`${uid}-slot`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={AMBER_LIT} />
        <stop offset="1" stopColor="#b97a18" />
      </linearGradient>
      {glow('gAmber', AMBER)}
      {glow('gIndigo', INDIGO, 0.6)}
      {glow('gToken', TOKEN_LIT, 0.6)}
      {glow('gPink', PINK, 0.6)}
      {glow('gTrouble', TROUBLE, 0.6)}
      {glow('gStage', '#c8d4ff', 0.07)}
    </defs>
  );
}

/** A big soft pool of light that the hero sits in. */
export function StageLight({ uid, x, y, rx, ry, opacity = 1 }: { uid: string; x: number; y: number; rx: number; ry: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${uid}-gStage)`} opacity={opacity} />;
}

export function Glow({ uid, kind, x, y, r, opacity = 1 }: { uid: string; kind: 'gAmber' | 'gIndigo' | 'gToken' | 'gPink' | 'gTrouble'; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.01 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${kind})`} opacity={opacity} />;
}

export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  anchor = 'middle',
  opacity = 1,
  weight = 600,
  family = ui,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
  family?: string;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} opacity={clamp01(opacity)} fontWeight={weight} fontFamily={family} dominantBaseline="middle">
      {text}
    </text>
  );
}

/** Our token: a bright bead with its position written inside. */
export function Bead({ uid, x, y, r = 34, label = '143', opacity = 1, glow = 1, other = false }: { uid: string; x: number; y: number; r?: number; label?: string; opacity?: number; glow?: number; other?: boolean }) {
  if (opacity <= 0.01 || r <= 0.5) return null;
  const fs = r * 0.64;
  return (
    <g opacity={clamp01(opacity)}>
      {other ? null : <Glow uid={uid} kind="gToken" x={x} y={y} r={r * 2.6} opacity={0.8 * glow} />}
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${other ? 'beadOther' : 'bead'})`} />
      <circle cx={x} cy={y} r={r - 1} fill="none" stroke="#d8fffb" strokeOpacity={0.55} strokeWidth={1.5} />
      <ellipse cx={x - r * 0.3} cy={y - r * 0.45} rx={r * 0.38} ry={r * 0.18} fill="#ffffff" opacity={0.35} />
      {fs >= 18 && label ? (
        <text x={x} y={y + 1} fontSize={fs} fontWeight={800} fill={other ? '#1c222c' : '#052b2b'} textAnchor="middle" dominantBaseline="middle" fontFamily={ui}>
          {label}
        </text>
      ) : null}
    </g>
  );
}

/** The query: a pink bead with an arrowhead, pointing `dir` degrees (0 = right, 180 = left). */
export function Query({ uid, x, y, r = 26, opacity = 1, ask = 0, dir = 180, glow = 1 }: { uid: string; x: number; y: number; r?: number; opacity?: number; ask?: number; dir?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const a = (dir * Math.PI) / 180;
  const tip = [x + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * 1.75];
  const s1 = [x + Math.cos(a + 0.85) * r * 0.9, y + Math.sin(a + 0.85) * r * 0.9];
  const s2 = [x + Math.cos(a - 0.85) * r * 0.9, y + Math.sin(a - 0.85) * r * 0.9];
  return (
    <g opacity={clamp01(opacity)}>
      <Glow uid={uid} kind="gPink" x={x} y={y} r={r * 2.6} opacity={0.75 * glow} />
      <path d={`M${tip[0]},${tip[1]} L${s1[0]},${s1[1]} L${s2[0]},${s2[1]} Z`} fill={PINK} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-query)`} />
      <ellipse cx={x - r * 0.3} cy={y - r * 0.45} rx={r * 0.36} ry={r * 0.17} fill="#ffffff" opacity={0.35} />
      {ask > 0.01 ? (
        <text x={x} y={y + 2} fontSize={r * 1.15} fontWeight={800} fill="#4a0f33" textAnchor="middle" dominantBaseline="middle" opacity={clamp01(ask)} fontFamily={ui}>
          ?
        </text>
      ) : null}
    </g>
  );
}

/** Path of one annular slot. Angles in radians, clockwise from the top. */
export function slotPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => `${(cx + r * Math.sin(a)).toFixed(2)},${(cy - r * Math.cos(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r1, a0)} A${r1},${r1} 0 ${large} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0},${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}

/** Where slot i of n sits (its middle), clockwise from the top. */
export function slotPoint(cx: number, cy: number, r: number, i: number, n = 128) {
  const a = ((i + 0.5) / n) * Math.PI * 2;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a), a };
}

export interface RingProps {
  uid: string;
  cx: number;
  cy: number;
  r: number;
  w?: number;
  n?: number;
  /** 0..1 how full each slot is */
  lit: (i: number) => number;
  /** colour of a lit slot (default amber) */
  color?: (i: number) => string;
  /** 0..1 how much of the empty track is drawn */
  track?: number;
  opacity?: number;
  /** 0..1, the angle (in turns) of a soft highlight that travels round */
  sheen?: number;
  /** strength of the soft amber glow behind the ring */
  glow?: number;
}

/** The window: a ring of slots. */
export function Ring({ uid, cx, cy, r, w = 22, n = 128, lit, color, track = 1, opacity = 1, sheen, glow = 1 }: RingProps) {
  if (opacity <= 0.01) return null;
  const r0 = r - w / 2;
  const r1 = r + w / 2;
  const gap = Math.min(0.35 / n, (1.2 / r) * 0.5) * Math.PI * 2 * (n > 64 ? 1 : 2);
  const slots: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const l = clamp01(lit(i));
    const a0 = (i / n) * Math.PI * 2 + gap;
    const a1 = ((i + 1) / n) * Math.PI * 2 - gap;
    if (l > 0.01) {
      let shine = 0;
      if (sheen !== undefined) {
        let d = Math.abs((i + 0.5) / n - sheen);
        d = Math.min(d, 1 - d);
        shine = Math.max(0, 1 - d * 9);
      }
      const c = color ? color(i) : AMBER;
      slots.push(<path key={i} d={slotPath(cx, cy, r0, r1, a0, a1)} fill={mix(c, '#fff4d6', shine * 0.45)} opacity={0.25 + 0.75 * l} />);
    }
  }
  const circ = 2 * Math.PI * r;
  return (
    <g opacity={clamp01(opacity)}>
      <Glow uid={uid} kind="gAmber" x={cx} y={cy} r={r * 1.45} opacity={0.35 * glow} />
      {track > 0.01 ? (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={AMBER}
          strokeOpacity={0.22}
          strokeWidth={w}
          strokeDasharray={`${circ * clamp01(track)} ${circ}`}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
      ) : null}
      <circle cx={cx} cy={cy} r={r1 + 1.5} fill="none" stroke={AMBER_LIT} strokeOpacity={0.25 * clamp01(track)} strokeWidth={1} />
      <circle cx={cx} cy={cy} r={r0 - 1.5} fill="none" stroke="#000" strokeOpacity={0.25 * clamp01(track)} strokeWidth={1} />
      {slots}
    </g>
  );
}

/** One global-memory entry: a square, hollow (not yet written) to filled (kept). */
export function Entry({ uid, x, y, s, fill = 1, hl = 0, opacity = 1, color = INDIGO }: { uid: string; x: number; y: number; s: number; fill?: number; hl?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const f = clamp01(fill);
  const rx = Math.max(1, s * 0.16);
  return (
    <g opacity={clamp01(opacity)}>
      {hl > 0.01 ? <rect x={x - s * 0.5} y={y - s * 0.5} width={s * 2} height={s * 2} rx={s * 0.5} fill={`url(#${uid}-gIndigo)`} opacity={hl} /> : null}
      <rect x={x + 0.75} y={y + 0.75} width={s - 1.5} height={s - 1.5} rx={rx} fill="none" stroke={mix(color, '#ffffff', 0.25)} strokeOpacity={0.75} strokeWidth={1.5} />
      {f > 0.01 ? (
        <rect x={x} y={y} width={s} height={s} rx={rx} fill={color === INDIGO ? `url(#${uid}-entry)` : color} opacity={f} />
      ) : null}
      {hl > 0.01 ? <rect x={x} y={y} width={s} height={s} rx={rx} fill="#e6e9ff" opacity={0.65 * hl} /> : null}
    </g>
  );
}

/** A plain bracket: a line with two ticks, opening up (dir=-1) or down (dir=1). */
export function Bracket({ x0, x1, y, dir = 1, color = SOFT, opacity = 1, tick = 10, width = 2.5 }: { x0: number; x1: number; y: number; dir?: number; color?: string; opacity?: number; tick?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <path
      d={`M${x0},${y - dir * tick} L${x0},${y} L${x1},${y} L${x1},${y - dir * tick}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={clamp01(opacity)}
    />
  );
}

/** A small padlock, for entries that are reused untouched. */
export function Lock({ x, y, s = 14, color = INDIGO_LIT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={clamp01(opacity)}>
      <path d={`M${x - s * 0.3},${y} V${y - s * 0.35} A${s * 0.3},${s * 0.3} 0 0 1 ${x + s * 0.3},${y - s * 0.35} V${y}`} fill="none" stroke={color} strokeWidth={s * 0.14} />
      <rect x={x - s * 0.45} y={y - s * 0.05} width={s * 0.9} height={s * 0.7} rx={s * 0.12} fill={color} />
    </g>
  );
}

/** The tray a global-memory strip lies in: a soft indigo band with a rim, so the strip reads as one object. */
export function Tray({ x0, x1, y, h, opacity = 1 }: { x0: number; x1: number; y: number; h: number; opacity?: number }) {
  if (opacity <= 0.01 || x1 <= x0) return null;
  const pad = Math.max(6, h * 0.5);
  return (
    <g opacity={clamp01(opacity)}>
      <rect x={x0 - pad * 1.6} y={y - pad * 1.6} width={x1 - x0 + pad * 3.2} height={h + pad * 3.2} rx={(h + pad * 3.2) / 2} fill={INDIGO} opacity={0.07} />
      <rect x={x0 - pad} y={y - pad} width={x1 - x0 + pad * 2} height={h + pad * 2} rx={Math.min(12, (h + pad * 2) / 2)} fill="#141a3a" fillOpacity={0.75} stroke={INDIGO_LIT} strokeOpacity={0.35} strokeWidth={1.5} />
    </g>
  );
}

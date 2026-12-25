// Differential Dataflow: the recurring cast. The difference chip (a white token: data · time · diff, the diff teal for
// +1 and coral for −1), the ledger page (cream, ruled), the frontier (a glowing magenta wave), settled slate and molten
// amber, and graph nodes (white discs with one big letter). Every chapter draws these, so the same thing always has the
// same shape, colour and name.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';
import type { ChannelRef, Timeline } from '../../core';

// ── palette ──
export const PLUS = '#1f9d8a'; // diff +1 on white
export const PLUS_LIT = '#3fd1b8'; // +1 on the dark stage
export const MINUS = '#d9534f'; // diff −1 on white
export const MINUS_LIT = '#f47a72'; // −1 on the dark stage
export const MAGENTA = '#b0277a'; // the frontier, touched things (on paper)
export const MAGENTA_LIT = '#ef5cb4'; // the frontier on the dark stage
export const SLATE = '#3d4a5c'; // settled
export const SLATE_LIT = '#7d8da3';
export const AMBER = '#f0a030'; // molten
export const AMBER_LIT = '#ffc766';
export const PAPER = '#fbf6ee';
export const PAPER_EDGE = '#e9dfcd';
export const RULE = '#d8cfbf';
export const CHIP_INK = '#22252b';
export const CHIP_SOFT = '#6b7280';
export const INK = colors.TEXT;
export const SOFT = '#b7c2d3';
export const DIM = '#5d6679';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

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
/** Mix two '#rrggbb' colours. */
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const diffText = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `\u2212${-d}` : '0');

/** A channel that is 0, rises to 1 at `on` and (optionally) falls back to 0 at `off`. */
export function vis(tl: Timeline, name: string, on: number, off?: number, din = 0.5, dout = 0.5): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at: on, dur: din, ease: ease.enter });
  if (off !== undefined) tl.tween(ch, 0, { at: off, dur: dout, ease: ease.move });
  return ch;
}

/** A channel stepped through values: [[at, value, dur?], …]. */
export function steps(tl: Timeline, name: string, initial: number, keys: [number, number, number?][], e = ease.move) {
  const ch = tl.channel(name, initial);
  for (const [at, v, d] of keys) tl.tween(ch, v, { at, dur: d ?? 0.9, ease: e });
  return ch;
}

// ── defs ──
/** Gradients for the cast. Render once per chapter with that chapter's id prefix. */
export function CastDefs({ uid }: { uid: string }) {
  const glow = (id: string, c: string, a = 0.55) => (
    <radialGradient id={`${uid}-${id}`}>
      <stop offset="0" stopColor={c} stopOpacity={a} />
      <stop offset="0.45" stopColor={c} stopOpacity={a * 0.32} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  );
  return (
    <defs>
      {glow('gPlus', PLUS_LIT)}
      {glow('gMinus', MINUS_LIT)}
      {glow('gMag', MAGENTA_LIT, 0.6)}
      {glow('gAmber', AMBER_LIT, 0.6)}
      {glow('gWhite', '#ffffff', 0.35)}
      {glow('gPaper', '#ffe9c4', 0.16)}
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#fffdf8" />
        <stop offset="0.6" stopColor={PAPER} />
        <stop offset="1" stopColor="#efe5d3" />
      </linearGradient>
      <linearGradient id={`${uid}-chip`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#eef0f3" />
      </linearGradient>
      <linearGradient id={`${uid}-barPlus`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1a7f70" />
        <stop offset="0.45" stopColor={PLUS_LIT} />
        <stop offset="1" stopColor="#167062" />
      </linearGradient>
      <linearGradient id={`${uid}-barMag`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#7d1a56" />
        <stop offset="0.45" stopColor={MAGENTA_LIT} />
        <stop offset="1" stopColor="#701850" />
      </linearGradient>
      <linearGradient id={`${uid}-slate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5a6a80" />
        <stop offset="1" stopColor="#2c3644" />
      </linearGradient>
      <linearGradient id={`${uid}-amber`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd27a" />
        <stop offset="1" stopColor="#d9861c" />
      </linearGradient>
      <radialGradient id={`${uid}-node`} cx="0.38" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.7" stopColor="#eef1f5" />
        <stop offset="1" stopColor="#c9d0da" />
      </radialGradient>
    </defs>
  );
}

/** A soft glow disc. */
export function Glow({ uid, id, x, y, r, opacity = 1 }: { uid: string; id: string; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${id})`} opacity={clamp01(opacity)} />;
}

export function Label({
  x,
  y,
  text,
  size = 30,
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
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      opacity={clamp01(opacity)}
      fontWeight={weight}
      fontFamily={family}
      dominantBaseline="middle"
    >
      {text}
    </text>
  );
}

/** The small honest tag: "an example", "made-up graph". */
export function Tag({ x, y, text, opacity = 1, anchor = 'middle' }: { x: number; y: number; text: string; opacity?: number; anchor?: 'start' | 'middle' | 'end' }) {
  return <Label x={x} y={y} text={text} size={22} color={SOFT} weight={500} anchor={anchor} opacity={opacity * 0.95} />;
}

// ── the difference chip ──
export const CHIP_W = 360;
export const CHIP_H = 50;

/**
 * The difference chip, centred on (x, y): data · time · diff. `s` scales it. The time can morph from `time` to
 * `time2` with `timeU`. `lit` adds a halo. `fieldLit` (0..3 floats) lights the data, time and diff fields in turn.
 */
export function Chip({
  uid,
  x,
  y,
  s = 1,
  data,
  time,
  time2,
  timeU = 0,
  diff,
  diffLabel,
  opacity = 1,
  lit = 0,
  fieldLit,
  squash = 1,
  outline,
}: {
  uid: string;
  x: number;
  y: number;
  s?: number;
  data: string;
  time: string;
  time2?: string;
  timeU?: number;
  diff: number;
  diffLabel?: string;
  opacity?: number;
  lit?: number;
  fieldLit?: [number, number, number];
  squash?: number;
  outline?: string;
}): ReactNode {
  if (opacity <= 0.01) return null;
  const w = CHIP_W;
  const h = CHIP_H;
  const pill = diff > 0 ? PLUS : diff < 0 ? MINUS : '#8a93a3';
  const fl = fieldLit ?? [0, 0, 0];
  return (
    <g transform={`translate(${x} ${y}) scale(${s} ${s * squash})`} opacity={clamp01(opacity)}>
      {lit > 0.01 && (
        <ellipse cx={0} cy={0} rx={w * 0.72} ry={h * 1.9} fill={`url(#${uid}-${diff >= 0 ? 'gPlus' : 'gMinus'})`} opacity={clamp01(lit)} />
      )}
      <rect x={-w / 2 + 2} y={-h / 2 + 5} width={w} height={h} rx={12} fill="#000" opacity={0.22} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill={`url(#${uid}-chip)`} stroke={outline ?? CHIP_INK} strokeWidth={outline ? 4 : 2.5} />
      {fl[0] > 0.01 && <rect x={-w / 2 + 5} y={-h / 2 + 5} width={150} height={h - 10} rx={8} fill={MAGENTA} opacity={0.16 * clamp01(fl[0])} />}
      {fl[1] > 0.01 && <rect x={-w / 2 + 163} y={-h / 2 + 5} width={94} height={h - 10} rx={8} fill={MAGENTA} opacity={0.16 * clamp01(fl[1])} />}
      <line x1={-w / 2 + 160} y1={-h / 2 + 9} x2={-w / 2 + 160} y2={h / 2 - 9} stroke="#c3c8d0" strokeWidth={2} />
      <rect x={-w / 2 + 262} y={-h / 2 + 5} width={w - 267} height={h - 10} rx={9} fill={pill} />
      {fl[2] > 0.01 && <rect x={-w / 2 + 262} y={-h / 2 + 5} width={w - 267} height={h - 10} rx={9} fill="#fff" opacity={0.25 * bump(fl[2])} />}
      <text y={2} fontSize={25} fontFamily={mono} textAnchor="middle" dominantBaseline="middle">
        <tspan x={-w / 2 + 80} fontSize={28} fontWeight={700} fill={CHIP_INK}>
          {data}
        </tspan>
        <tspan
          x={-w / 2 + 210}
          fontSize={25}
          fontWeight={time2 && timeU >= 0.5 ? 800 : 600}
          fill={time2 && timeU >= 0.5 ? MAGENTA : CHIP_SOFT}
          fillOpacity={time2 ? Math.abs(1 - 2 * clamp01(timeU)) : 1}
        >
          {time2 && timeU >= 0.5 ? time2 : time}
        </tspan>
        <tspan x={-w / 2 + 262 + (w - 267) / 2} fontSize={29} fontWeight={800} fontFamily={ui} fill="#fff">
          {diffLabel ?? diffText(diff)}
        </tspan>
      </text>
    </g>
  );
}

/** x offsets of the chip's three field centres, at scale 1 */
export const CHIP_FIELDS = [-CHIP_W / 2 + 80, -CHIP_W / 2 + 210, -CHIP_W / 2 + 262 + (CHIP_W - 267) / 2];

// ── graph nodes and edges ──
export function Node({
  uid,
  x,
  y,
  r = 40,
  text,
  opacity = 1,
  ring,
  ringW = 5,
  asleep = 0,
  size,
}: {
  uid: string;
  x: number;
  y: number;
  r?: number;
  text: string;
  opacity?: number;
  ring?: string;
  ringW?: number;
  asleep?: number;
  size?: number;
}) {
  if (opacity <= 0.01) return null;
  const a = clamp01(asleep);
  return (
    <g opacity={clamp01(opacity)}>
      <circle cx={x + 2} cy={y + 5} r={r} fill="#000" opacity={0.25} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-node)`} stroke={ring ?? CHIP_INK} strokeWidth={ring ? ringW : 3} />
      {a > 0.01 && <circle cx={x} cy={y} r={r} fill="#2a3140" opacity={0.72 * a} />}
      <text
        x={x}
        y={y + 2}
        fontSize={size ?? r * 0.95}
        fontWeight={800}
        fontFamily={ui}
        fill={mix(CHIP_INK, '#9aa3b2', a)}
        textAnchor="middle"
        dominantBaseline="middle"
      >
        {text}
      </text>
    </g>
  );
}

/** A thick arrow from (x1,y1) to (x2,y2), drawn to `p` of its length, bent by `bend` (perpendicular offset). */
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  r1 = 0,
  r2 = 0,
  bend = 0,
  p = 1,
  color,
  width = 7,
  opacity = 1,
  strike = 0,
  strikeColor = MINUS,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  r1?: number;
  r2?: number;
  bend?: number;
  p?: number;
  color: string;
  width?: number;
  opacity?: number;
  strike?: number;
  strikeColor?: string;
}) {
  if (opacity <= 0.01 || p <= 0.001) return null;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const cx = (x1 + x2) / 2 + nx * bend;
  const cy = (y1 + y2) / 2 + ny * bend;
  // start / end trimmed by the node radii, along the curve's tangents
  const t0 = (ax: number, ay: number, bx: number, by: number, r: number) => {
    const l = Math.hypot(bx - ax, by - ay) || 1;
    return [ax + ((bx - ax) / l) * r, ay + ((by - ay) / l) * r];
  };
  const [sx, sy] = t0(x1, y1, cx, cy, r1);
  const [ex, ey] = t0(x2, y2, cx, cy, r2 + width * 1.6);
  const q = (t: number) => {
    const u = 1 - t;
    return [u * u * sx + 2 * u * t * cx + t * t * ex, u * u * sy + 2 * u * t * cy + t * t * ey];
  };
  const n = 24;
  const pts: string[] = [];
  const pe = clamp01(p);
  for (let i = 0; i <= n; i++) {
    const [px, py] = q((i / n) * pe);
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  const [hx, hy] = q(pe);
  const [bx, by] = q(Math.max(0, pe - 0.04));
  const ang = Math.atan2(hy - by, hx - bx);
  const hl = width * 2.6;
  const head = `M${hx + Math.cos(ang) * hl * 0.55},${hy + Math.sin(ang) * hl * 0.55} L${hx + Math.cos(ang + 2.5) * hl},${hy + Math.sin(ang + 2.5) * hl} L${
    hx + Math.cos(ang - 2.5) * hl
  },${hy + Math.sin(ang - 2.5) * hl} Z`;
  const [mx, my] = q(0.5);
  const sk = clamp01(strike);
  return (
    <g opacity={clamp01(opacity)}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path d={head} fill={color} />
      {sk > 0.01 && (
        <line
          x1={mx - 26}
          y1={my - 26}
          x2={mx - 26 + 52 * sk}
          y2={my - 26 + 52 * sk}
          stroke={strikeColor}
          strokeWidth={8}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/** The frontier: a bright vertical wave line with a soft glow, at x, from y0 to y1. */
export function FrontierLine({ uid, x, y0, y1, phase = 0, amp = 7, opacity = 1 }: { uid: string; x: number; y0: number; y1: number; phase?: number; amp?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const n = 28;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    const xx = x + Math.sin(i * 0.7 + phase) * amp;
    pts.push(`${xx.toFixed(1)},${y.toFixed(1)}`);
  }
  const d = pts.join(' ');
  return (
    <g opacity={clamp01(opacity)}>
      <rect x={x - 60} y={y0} width={120} height={y1 - y0} fill={`url(#${uid}-gMagH)`} />
      <polyline points={d} fill="none" stroke={MAGENTA_LIT} strokeWidth={14} opacity={0.22} strokeLinecap="round" />
      <polyline points={d} fill="none" stroke={MAGENTA_LIT} strokeWidth={6} strokeLinecap="round" />
      <polyline points={d} fill="none" stroke="#ffd6ee" strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

/** Horizontal glow band for the frontier (used by FrontierLine). */
export function FrontierDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-gMagH`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={MAGENTA_LIT} stopOpacity={0} />
        <stop offset="0.5" stopColor={MAGENTA_LIT} stopOpacity={0.22} />
        <stop offset="1" stopColor={MAGENTA_LIT} stopOpacity={0} />
      </linearGradient>
    </defs>
  );
}

/** A soft vignette light behind the hero, so the stage is never a flat void. */
export function StageLight({ uid, x = 640, y = 330, r = 620, opacity = 1 }: { uid: string; x?: number; y?: number; r?: number; opacity?: number }) {
  return <Glow uid={uid} id="gPaper" x={x} y={y} r={r} opacity={opacity} />;
}

// ── the compact update tile: key · time · diff (a small difference chip, same colours) ──
export const MINI_W = 140;
export const MINI_H = 40;

export function MiniChip({
  x,
  y,
  s = 1,
  k,
  time,
  diff,
  opacity = 1,
  lit = 0,
  rot = 0,
  keyColor,
}: {
  x: number;
  y: number;
  s?: number;
  k: string;
  time?: string;
  diff: number;
  opacity?: number;
  lit?: number;
  rot?: number;
  keyColor?: string;
}) {
  if (opacity <= 0.01) return null;
  const w = time ? MINI_W : 96;
  const h = MINI_H;
  const pill = diff > 0 ? PLUS : diff < 0 ? MINUS : '#8a93a3';
  const pillX = time ? 88 : 44;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={clamp01(opacity)}>
      {lit > 0.01 && <rect x={-w / 2 - 8} y={-h / 2 - 8} width={w + 16} height={h + 16} rx={14} fill={MAGENTA_LIT} opacity={0.35 * clamp01(lit)} />}
      <rect x={-w / 2 + 2} y={-h / 2 + 4} width={w} height={h} rx={9} fill="#000" opacity={0.25} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={9} fill="#fbfbfc" stroke={CHIP_INK} strokeWidth={2} />
      <rect x={-w / 2 + pillX} y={-h / 2 + 4} width={w - pillX - 4} height={h - 8} rx={7} fill={pill} />
      <text y={2} fontSize={21} fontFamily={mono} textAnchor="middle" dominantBaseline="middle">
        <tspan x={-w / 2 + 21} fontSize={26} fontWeight={800} fill={keyColor ?? CHIP_INK} fontFamily={ui}>
          {k}
        </tspan>
        {time && (
          <tspan x={-w / 2 + 64} fontSize={21} fontWeight={600} fill={CHIP_SOFT}>
            {time}
          </tspan>
        )}
        <tspan x={-w / 2 + pillX + (w - pillX - 4) / 2} fontSize={23} fontWeight={800} fill="#fff" fontFamily={ui}>
          {diffText(diff)}
        </tspan>
      </text>
    </g>
  );
}

/** A small padlock: sealed, immutable. */
export function Padlock({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(opacity)}>
      <path d="M-9,-4 L-9,-12 A9,9 0 0 1 9,-12 L9,-4" fill="none" stroke={color} strokeWidth={4} />
      <rect x={-14} y={-5} width={28} height={22} rx={4} fill={color} />
      <circle cx={0} cy={5} r={3.5} fill="#1b2232" />
    </g>
  );
}

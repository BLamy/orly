// Agentic World Models: the recurring cast. Amber is always the agent (action cards and tokens), teal is always the
// environment (observation cards and tokens), the white-gold ring is the reward and nothing else, cyan is the supervised
// glow, the pale slotted strip is the mask, violet is the twin. Rose means trouble, green means right.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';
import type { ChannelRef, Timeline } from '../../core';

export const AMBER = '#c79100';
export const AMBER_LIT = '#f4b83a';
export const AMBER_DEEP = '#7d5a00';
export const TEAL = '#2fa89a';
export const TEAL_LIT = '#6fe3d3';
export const TEAL_DEEP = '#0f3d38';
export const REWARD = '#fff3c4';
export const GLOW = '#5fd4ff';
export const MASK = '#e8e8f0';
export const TWIN = '#9b7cf0';
export const TWIN_LIT = '#c9b6ff';
export const BAD = '#fb7185';
export const GOOD = '#34d399';
export const INK = colors.TEXT;
export const SOFT = '#c9d3e0';
export const DIM = '#8592a6';
export const ui = colors.font.ui;
export const mono = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 over u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));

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

/** A channel that steps through values: [[at, value, dur?], ...] with ease.move. */
export function steps(tl: Timeline, name: string, initial: number, keys: [number, number, number?][]): ChannelRef<number> {
  const ch = tl.channel(name, initial);
  for (const [at, v, d] of keys) tl.tween(ch, v, { at, dur: d ?? 0.9, ease: ease.move });
  return ch;
}

/** Gradients for the cast. Render once per chapter with that chapter's id prefix. */
export function CastDefs({ uid }: { uid: string }) {
  const glow = (id: string, c: string, a = 0.6) => (
    <radialGradient id={`${uid}-${id}`} key={id}>
      <stop offset="0" stopColor={c} stopOpacity={a} />
      <stop offset="0.45" stopColor={c} stopOpacity={a * 0.35} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  );
  return (
    <defs>
      <linearGradient id={`${uid}-amber`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#f6c552" />
        <stop offset="0.45" stopColor="#d9a118" />
        <stop offset="1" stopColor="#9c7000" />
      </linearGradient>
      <linearGradient id={`${uid}-teal`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#14504a" />
        <stop offset="1" stopColor="#0a2c29" />
      </linearGradient>
      <linearGradient id={`${uid}-tealtok`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#5fd8c8" />
        <stop offset="0.5" stopColor="#2fa89a" />
        <stop offset="1" stopColor="#1a6f66" />
      </linearGradient>
      <linearGradient id={`${uid}-violet`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#c4b0ff" />
        <stop offset="0.5" stopColor="#9b7cf0" />
        <stop offset="1" stopColor="#6347c0" />
      </linearGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.28} />
        <stop offset="0.3" stopColor="#ffffff" stopOpacity={0} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.22} />
      </linearGradient>
      <linearGradient id={`${uid}-panel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1b2230" stopOpacity={0.96} />
        <stop offset="1" stopColor="#10151f" stopOpacity={0.96} />
      </linearGradient>
      {glow('g-cyan', GLOW, 0.75)}
      {glow('g-gold', '#ffd76a', 0.7)}
      {glow('g-reward', REWARD, 0.9)}
      {glow('g-teal', TEAL_LIT, 0.55)}
      {glow('g-violet', TWIN, 0.6)}
      {glow('g-rose', BAD, 0.55)}
      {glow('g-white', '#ffffff', 0.5)}
    </defs>
  );
}

/** Readable text with a thin halo of the background behind it. */
export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  family = ui,
  italic = false,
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
  italic?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={family}
      fontStyle={italic ? 'italic' : undefined}
      opacity={opacity}
      stroke={HALO}
      strokeWidth={size * 0.2}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** The action card: a raised amber card with thickness and a rim of light. `light` 0 is dark, 1 is lit. */
export function ActionCard({
  uid,
  x,
  y,
  w,
  h,
  lines,
  light = 1,
  opacity = 1,
  size = 22,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
  light?: number;
  opacity?: number;
  size?: number;
}) {
  if (opacity <= 0.01) return null;
  const r = Math.min(16, w * 0.14);
  const showText = w > 70 && size >= 20;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y + 7} width={w} height={h} rx={r} fill={AMBER_DEEP} opacity={0.9} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill="#2a2210" />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-amber)`} opacity={0.22 + 0.78 * light} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-sheen)`} opacity={light} />
      <rect
        x={x + 1}
        y={y + 1}
        width={w - 2}
        height={h - 2}
        rx={r}
        fill="none"
        stroke={mix('#6b5420', '#ffe3a0', light)}
        strokeWidth={1.6}
      />
      {/* the agent's mark: a small prompt chevron */}
      {w > 60 && (
        <path
          d={`M${x + 14} ${y + 16} l9 7 l-9 7`}
          fill="none"
          stroke={light > 0.5 ? '#3a2800' : '#a88a40'}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.8}
        />
      )}
      {showText &&
        lines.map((ln, i) => (
          <text
            key={i}
            x={x + w / 2}
            y={y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.36}
            fontSize={size}
            fontWeight={700}
            fontFamily={ui}
            textAnchor="middle"
            fill={light > 0.5 ? '#2b1d00' : '#c9a85a'}
          >
            {ln}
          </text>
        ))}
    </g>
  );
}

/** The observation card: a little teal terminal window. `light` 0 is dark, 1 is lit. Without `text`, its content is
 *  drawn as lines of marks; with it, as real monospace lines. */
export function ObsCard({
  uid,
  x,
  y,
  w,
  h,
  light = 1,
  opacity = 1,
  text,
  textSize = 22,
  textColor = TEAL_LIT,
  marks = 4,
  seed = 1,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  light?: number;
  opacity?: number;
  text?: { s: string; color?: string }[];
  textSize?: number;
  textColor?: string;
  marks?: number;
  seed?: number;
}) {
  if (opacity <= 0.01) return null;
  const r = Math.min(14, w * 0.12);
  const bar = Math.max(10, Math.min(24, h * 0.13));
  const stroke = mix('#1d4a45', TEAL_LIT, light);
  return (
    <g opacity={opacity}>
      <rect x={x} y={y + 6} width={w} height={h} rx={r} fill="#06201d" opacity={0.9} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-teal)`} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={TEAL} opacity={0.06 + 0.12 * light} />
      <path
        d={`M${x} ${y + bar} V${y + r} Q${x} ${y} ${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + bar} Z`}
        fill={mix('#174640', TEAL, light)}
      />
      {w > 50 &&
        [0, 1, 2].map((i) => (
          <circle key={i} cx={x + 12 + i * 11} cy={y + bar / 2} r={3.2} fill={light > 0.5 ? '#0b2e2a' : '#2d5d57'} />
        ))}
      <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={r} fill="none" stroke={stroke} strokeWidth={1.8} />
      {text
        ? text.map((ln, i) => (
            <text
              key={i}
              x={x + 12}
              y={y + bar + 14 + textSize * 0.9 + i * textSize * 1.3}
              fontSize={textSize}
              fontFamily={mono}
              fontWeight={600}
              fill={ln.color ?? textColor}
            >
              {ln.s}
            </text>
          ))
        : Array.from({ length: marks }, (_, i) => {
            const len = 0.35 + 0.55 * (((seed * 7 + i * 13) % 10) / 10);
            const gap = (h - bar - 22) / marks;
            return (
              <rect
                key={i}
                x={x + 12}
                y={y + bar + 14 + i * gap}
                width={(w - 24) * len}
                height={Math.min(7, gap * 0.45)}
                rx={3}
                fill={mix('#2a5f59', TEAL_LIT, light)}
                opacity={0.35 + 0.5 * light}
              />
            );
          })}
    </g>
  );
}

/** A token: a small square, amber when the agent wrote it, teal when the environment did. */
export function Token({
  uid,
  x,
  y,
  s,
  kind,
  light = 1,
  opacity = 1,
  grey = 0,
}: {
  uid: string;
  x: number;
  y: number;
  s: number;
  kind: 'A' | 'O';
  light?: number;
  opacity?: number;
  /** 1 = not yet told apart: a neutral grey */
  grey?: number;
}) {
  if (opacity <= 0.01) return null;
  const r = s * 0.2;
  const fill = kind === 'A' ? `url(#${uid}-amber)` : `url(#${uid}-tealtok)`;
  return (
    <g opacity={opacity}>
      <rect x={x - s / 2} y={y - s / 2 + s * 0.09} width={s} height={s} rx={r} fill="#000" opacity={0.35} />
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={r} fill="#232a36" />
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={r} fill={fill} opacity={(0.25 + 0.75 * light) * (1 - grey)} />
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={r} fill={`url(#${uid}-sheen)`} />
      <rect
        x={x - s / 2 + 1}
        y={y - s / 2 + 1}
        width={s - 2}
        height={s - 2}
        rx={r}
        fill="none"
        stroke={mix('#5a6474', kind === 'A' ? '#ffe3a0' : '#bff7ee', light * (1 - grey))}
        strokeWidth={1.4}
        opacity={0.8}
      />
    </g>
  );
}

/** The reward pulse: a white-gold ring bursting outward from one point, u 0..1. */
export function Pulse({ x, y, u, r0 = 10, r1 = 90 }: { x: number; y: number; u: number; r0?: number; r1?: number }) {
  if (u <= 0 || u >= 1) return null;
  const r = lerp(r0, r1, ease.enter(u));
  const o = 1 - u;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={REWARD} strokeWidth={6 * o + 1} opacity={o} />
      <circle cx={x} cy={y} r={r * 0.72} fill="none" stroke="#ffd76a" strokeWidth={3 * o} opacity={o * 0.7} />
    </g>
  );
}

/** A soft round glow. */
export function Glow({ uid, x, y, r, tone = 'cyan', o = 1 }: { uid: string; x: number; y: number; r: number; tone?: string; o?: number }) {
  if (o <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-g-${tone})`} opacity={o} />;
}

/** The supervised glow: a cyan halo around a rectangle. */
export function SupGlow({ x, y, w, h, o, r = 16 }: { x: number; y: number; w: number; h: number; o: number; r?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      {[18, 11, 5].map((d, i) => (
        <rect
          key={d}
          x={x - d}
          y={y - d}
          width={w + 2 * d}
          height={h + 2 * d}
          rx={r + d}
          fill="none"
          stroke={GLOW}
          strokeWidth={d * 0.9}
          opacity={0.1 + i * 0.12}
        />
      ))}
      <rect x={x - 2} y={y - 2} width={w + 4} height={h + 4} rx={r + 2} fill="none" stroke={GLOW} strokeWidth={2.4} />
    </g>
  );
}

/** The mask: a pale strip with one slot per position. `open[i]` 0..1 opens slot i; `flash[i]` tints it. */
export function MaskStrip({
  xs,
  y,
  slot,
  h,
  open,
  tint,
  opacity = 1,
}: {
  xs: number[];
  y: number;
  slot: number;
  h: number;
  open: number[];
  tint?: (string | null)[];
  opacity?: number;
}) {
  if (opacity <= 0.01 || xs.length === 0) return null;
  const x0 = xs[0] - slot / 2 - 14;
  const x1 = xs[xs.length - 1] + slot / 2 + 14;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={x1 - x0} height={h} rx={h / 2} fill={MASK} opacity={0.88} />
      <rect x={x0} y={y - h / 2} width={x1 - x0} height={h * 0.4} rx={h / 4} fill="#ffffff" opacity={0.35} />
      {xs.map((x, i) => {
        const u = clamp01(open[i] ?? 0);
        const sw = slot * (0.2 + 0.8 * u);
        const t = tint?.[i];
        return (
          <g key={i}>
            <rect x={x - sw / 2} y={y - h / 2 + 4} width={sw} height={h - 8} rx={4} fill="#151a24" />
            {t && u > 0.05 && <rect x={x - sw / 2} y={y - h / 2 + 4} width={sw} height={h - 8} rx={4} fill={t} opacity={0.85 * u} />}
          </g>
        );
      })}
    </g>
  );
}

/** A check mark or a cross inside a coin. */
export function Mark({ x, y, r, ok, opacity = 1 }: { x: number; y: number; r: number; ok: boolean; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const c = ok ? GOOD : BAD;
  return (
    <g opacity={opacity}>
      {ok ? (
        <path
          d={`M${x - r * 0.45} ${y + r * 0.02} L${x - r * 0.12} ${y + r * 0.35} L${x + r * 0.5} ${y - r * 0.35}`}
          fill="none"
          stroke={c}
          strokeWidth={r * 0.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d={`M${x - r * 0.35} ${y - r * 0.35} L${x + r * 0.35} ${y + r * 0.35} M${x + r * 0.35} ${y - r * 0.35} L${x - r * 0.35} ${y + r * 0.35}`}
          fill="none"
          stroke={c}
          strokeWidth={r * 0.2}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/** The loss meter: a ring gauge fed by gold (actions) and teal (observations). */
export function LossMeter({
  uid,
  x,
  y,
  r,
  gold,
  teal,
  opacity = 1,
  spin = 0,
  label = 'one loss',
  labelSize = 24,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  gold: number;
  teal: number;
  opacity?: number;
  spin?: number;
  label?: string;
  labelSize?: number;
}) {
  if (opacity <= 0.01) return null;
  const arc = (a0: number, a1: number, rr: number) => {
    const p = (a: number) => [x + rr * Math.cos(a), y + rr * Math.sin(a)];
    const [sx, sy] = p(a0);
    const [ex, ey] = p(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${sx} ${sy} A${rr} ${rr} 0 ${large} 1 ${ex} ${ey}`;
  };
  const top = -Math.PI / 2;
  const half = Math.PI;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.7} fill={`url(#${uid}-g-gold)`} opacity={0.25 * Math.max(gold, teal)} />
      <circle cx={x} cy={y} r={r} fill="#121722" stroke="#3a4456" strokeWidth={2} />
      <circle cx={x} cy={y} r={r - 10} fill="none" stroke="#252d3b" strokeWidth={12} />
      {gold > 0.01 && (
        <path d={arc(top + half * (1 - gold), top + half, r - 10)} fill="none" stroke={AMBER_LIT} strokeWidth={12} transform={`rotate(${-180} ${x} ${y})`} />
      )}
      {teal > 0.01 && <path d={arc(top, top + half * teal, r - 10)} fill="none" stroke={TEAL_LIT} strokeWidth={12} />}
      {/* the turning tick: the loss is being computed */}
      <g transform={`rotate(${spin} ${x} ${y})`}>
        <circle cx={x} cy={y - r + 3} r={3} fill={REWARD} opacity={0.7 * Math.max(gold, teal)} />
      </g>
      {label && (
        <text x={x} y={y + labelSize * 0.35} textAnchor="middle" fontSize={labelSize} fontWeight={700} fontFamily={ui} fill={INK}>
          {label}
        </text>
      )}
    </g>
  );
}

/** A curly brace over a span, opening downward, from x0 to x1 at y. */
export function Brace({ x0, x1, y, depth = 16, color = SOFT, opacity = 1, width = 2.5 }: { x0: number; x1: number; y: number; depth?: number; color?: string; opacity?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  const m = (x0 + x1) / 2;
  const d = depth;
  return (
    <path
      d={`M${x0} ${y + d} Q${x0} ${y} ${x0 + d} ${y} H${m - d} Q${m} ${y} ${m} ${y - d * 0.7} Q${m} ${y} ${m + d} ${y} H${x1 - d} Q${x1} ${y} ${x1} ${y + d}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      opacity={opacity}
    />
  );
}

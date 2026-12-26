// The URL Shortener: the recurring cast. The paste (a white card tagged 1 KB), the short link (a green seven-slot
// plate, always dSUUsvo), a request (an amber dot), the row (a teal strip of four cells), the object store (a heavy
// deep-blue block holding paste cards) and the database (a drum). Every chapter draws these, so the same thing keeps
// the same shape, colour and name.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';
import type { ChannelRef, Timeline } from '../../core';

export const GREEN = '#3a8b3a';
export const GREEN_LIT = '#7ee08a';
export const AMBER = '#fbbf24';
export const AMBER_LIT = '#ffe08a';
export const TEAL = '#2dd4bf';
export const TEAL_DEEP = '#0f6b63';
export const BLUE = '#2b4aa8';
export const BLUE_LIT = '#93aaff';
export const RED = '#fb7185';
export const INK = colors.TEXT;
export const SOFT = '#b9c4d6';
export const DIM = '#5f6b80';
export const PAPER = '#eef2f7';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

export const LINK = 'dSUUsvo';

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
/** fractional part, always positive */
export const frac = (v: number) => v - Math.floor(v);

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

/** A channel that goes 0 → 1 over a span (for steady progress). */
export function run(tl: Timeline, name: string, at: number, dur: number, e = ease.move): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at, dur, ease: e });
  return ch;
}

export type GlowKind = 'gAmber' | 'gGreen' | 'gRed' | 'gTeal' | 'gBlue' | 'gWhite';

/** Gradients for the cast. Render once per chapter with that chapter's id prefix. */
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
      <linearGradient id={`${uid}-plate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4fae4f" />
        <stop offset="0.5" stopColor={GREEN} />
        <stop offset="1" stopColor="#1f5420" />
      </linearGradient>
      <linearGradient id={`${uid}-slot`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0b1a0d" />
        <stop offset="1" stopColor="#163a19" />
      </linearGradient>
      <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#c9d3e0" />
      </linearGradient>
      <linearGradient id={`${uid}-block`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3858c0" />
        <stop offset="1" stopColor="#14245e" />
      </linearGradient>
      <linearGradient id={`${uid}-blockTop`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5d7be0" />
        <stop offset="1" stopColor="#4361c8" />
      </linearGradient>
      <linearGradient id={`${uid}-row`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1f8f83" />
        <stop offset="1" stopColor="#0c4f49" />
      </linearGradient>
      <linearGradient id={`${uid}-drum`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1b3a44" />
        <stop offset="0.35" stopColor="#2f6672" />
        <stop offset="1" stopColor="#12262d" />
      </linearGradient>
      <linearGradient id={`${uid}-drumRed`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4a1a24" />
        <stop offset="0.35" stopColor="#8a3344" />
        <stop offset="1" stopColor="#2b0f16" />
      </linearGradient>
      <linearGradient id={`${uid}-box`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#25324a" />
        <stop offset="1" stopColor="#141c2c" />
      </linearGradient>
      {glow('gAmber', AMBER, 0.7)}
      {glow('gGreen', GREEN_LIT, 0.55)}
      {glow('gRed', RED, 0.6)}
      {glow('gTeal', TEAL, 0.5)}
      {glow('gBlue', BLUE_LIT, 0.45)}
      {glow('gWhite', '#dfe8ff', 0.09)}
      {children}
    </defs>
  );
}

export function Glow({ uid, kind, x, y, r, opacity = 1 }: { uid: string; kind: GlowKind; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.01 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${kind})`} opacity={clamp01(opacity)} />;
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
    <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} opacity={clamp01(opacity)} fontWeight={weight} fontFamily={family} dominantBaseline="middle">
      {text}
    </text>
  );
}

/** The paste: a white card with grey lines of text and a '1 KB' tag. (x, y) is its centre. */
export function PasteCard({
  uid,
  x,
  y,
  w = 120,
  h = 150,
  opacity = 1,
  tag = true,
  rot = 0,
  lines = 6,
}: {
  uid: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  opacity?: number;
  tag?: boolean;
  rot?: number;
  lines?: number;
}) {
  if (opacity <= 0.01 || w < 1 || h < 1) return null;
  const pad = w * 0.13;
  const lh = (h - pad * 2) / (lines + 1);
  const tagFs = Math.max(0, w * 0.17);
  return (
    <g opacity={clamp01(opacity)} transform={`translate(${x}, ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 4} y={-h / 2 + 6} width={w} height={h} rx={w * 0.06} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.06} fill={`url(#${uid}-card)`} />
      {Array.from({ length: lines }, (_, i) => {
        const lw = (w - pad * 2) * (i === lines - 1 ? 0.55 : [0.95, 0.8, 0.9, 0.7, 0.85][i % 5]);
        return <rect key={i} x={-w / 2 + pad} y={-h / 2 + pad + lh * (i + 0.6)} width={lw} height={Math.max(1.5, lh * 0.32)} rx={1} fill="#8a97ab" />;
      })}
      {tag && tagFs >= 18 ? (
        <g>
          <rect x={w / 2 - tagFs * 2.4} y={-h / 2 - tagFs * 0.6} width={tagFs * 2.8} height={tagFs * 1.3} rx={tagFs * 0.3} fill="#1e293b" stroke={PAPER} strokeWidth={1.5} />
          <text x={w / 2 - tagFs * 1.0} y={-h / 2 + tagFs * 0.07} fontSize={tagFs} fontWeight={700} fill={PAPER} textAnchor="middle" dominantBaseline="middle" fontFamily={ui}>
            1 KB
          </text>
        </g>
      ) : null}
    </g>
  );
}

/**
 * The short link: a seven-slot green plate. `chars` is up to seven characters (space = empty slot). `drops[i]` in 0..1
 * brings slot i's character down into place. (x, y) is the plate's centre.
 */
export function LinkPlate({
  uid,
  x,
  y,
  slot = 90,
  chars = LINK,
  drops,
  opacity = 1,
  numbers = 0,
  glow = 1,
  charColor = '#eaffea',
  slotTint,
}: {
  uid: string;
  x: number;
  y: number;
  slot?: number;
  chars?: string;
  drops?: number[];
  opacity?: number;
  numbers?: number;
  glow?: number;
  charColor?: string;
  slotTint?: (i: number) => string | undefined;
}) {
  if (opacity <= 0.01 || slot < 2) return null;
  const gap = slot * 0.14;
  const w = slot * 7 + gap * 8;
  const h = slot * 1.3;
  const x0 = x - w / 2;
  const fs = slot * 0.82;
  return (
    <g opacity={clamp01(opacity)}>
      <Glow uid={uid} kind="gGreen" x={x} y={y} r={w * 0.62} opacity={0.45 * glow} />
      <rect x={x0 + 4} y={y - h / 2 + 7} width={w} height={h} rx={slot * 0.22} fill="#000" opacity={0.4} />
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={slot * 0.22} fill={`url(#${uid}-plate)`} />
      <rect x={x0 + 1.5} y={y - h / 2 + 1.5} width={w - 3} height={h - 3} rx={slot * 0.2} fill="none" stroke="#a6f0a6" strokeOpacity={0.5} strokeWidth={1.5} />
      {Array.from({ length: 7 }, (_, i) => {
        const sx = x0 + gap + i * (slot + gap);
        const c = chars[i] ?? ' ';
        const d = drops ? clamp01(drops[i] ?? 0) : 1;
        const tint = slotTint?.(i);
        return (
          <g key={i}>
            <rect x={sx} y={y - slot * 0.5} width={slot} height={slot} rx={slot * 0.1} fill={tint ?? `url(#${uid}-slot)`} />
            {c !== ' ' && d > 0.01 && d < 0.999 ? (
              <text
                x={sx + slot / 2}
                y={y + slot * 0.04 - (1 - d) * slot * 0.9}
                fontSize={fs}
                fontWeight={700}
                fill={charColor}
                opacity={d}
                textAnchor="middle"
                dominantBaseline="middle"
                fontFamily={mono}
              >
                {c}
              </text>
            ) : null}
            {numbers > 0.01 && slot * 0.24 >= 20 ? (
              <text x={sx + slot / 2} y={y - slot * 0.5 - slot * 0.32} fontSize={slot * 0.24} fill={GREEN_LIT} opacity={numbers} textAnchor="middle" dominantBaseline="middle" fontFamily={ui} fontWeight={600}>
                {i + 1}
              </text>
            ) : null}
          </g>
        );
      })}
      {(() => {
        // settled characters as one run of text
        const xs: number[] = [];
        let str = '';
        for (let i = 0; i < 7; i++) {
          const c = chars[i] ?? ' ';
          const d = drops ? clamp01(drops[i] ?? 0) : 1;
          if (c === ' ' || d < 0.999) continue;
          xs.push(x0 + gap + i * (slot + gap) + slot / 2);
          str += c;
        }
        if (!str) return null;
        return (
          <text x={xs.join(' ')} y={y + slot * 0.04} fontSize={fs} fontWeight={700} fill={charColor} textAnchor="middle" dominantBaseline="middle" fontFamily={mono}>
            {str}
          </text>
        );
      })()}
    </g>
  );
}
/** total width of a LinkPlate with this slot size */
export const plateWidth = (slot: number) => slot * 7 + slot * 0.14 * 8;
/** centre x of slot i on a plate centred at x */
export const slotX = (x: number, slot: number, i: number) => x - plateWidth(slot) / 2 + slot * 0.14 + i * slot * 1.14 + slot / 2;

/** A request: a bright amber dot. */
export function Dot({ uid, x, y, r = 9, opacity = 1, color = AMBER, glow = 1 }: { uid: string; x: number; y: number; r?: number; opacity?: number; color?: string; glow?: number }) {
  if (opacity <= 0.01) return null;
  const kind: GlowKind = color === AMBER ? 'gAmber' : color === RED ? 'gRed' : color === GREEN_LIT ? 'gGreen' : 'gWhite';
  return (
    <g opacity={clamp01(opacity)}>
      {glow > 0.01 ? <Glow uid={uid} kind={kind} x={x} y={y} r={r * 3.2} opacity={glow} /> : null}
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.38} fill="#fff" opacity={0.55} />
    </g>
  );
}

export interface RowCell {
  w: number;
  text?: string;
  /** 0..1, how far the cell has filled in */
  fill?: number;
  key?: boolean;
  lit?: number;
}

/** The row: a teal strip of cells. (x, y) is its left edge, vertical centre. */
export function Row({ uid, x, y, h = 64, cells, opacity = 1, glow = 0 }: { uid: string; x: number; y: number; h?: number; cells: RowCell[]; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  let cx = x;
  const total = cells.reduce((a, c) => a + c.w, 0);
  return (
    <g opacity={clamp01(opacity)}>
      {glow > 0.01 ? <Glow uid={uid} kind="gTeal" x={x + total / 2} y={y} r={total * 0.6} opacity={glow} /> : null}

      {cells.map((c, i) => {
        const f = clamp01(c.fill ?? 1);
        const left = cx;
        cx += c.w;
        return (
          <g key={i} opacity={f}>
            <rect x={left + 2} y={y - h / 2} width={c.w - 4} height={h} rx={7} fill={`url(#${uid}-row)`} />
            <rect x={left + 2} y={y - h / 2} width={c.w - 4} height={h} rx={7} fill="none" stroke={TEAL} strokeOpacity={0.4 + 0.5 * f + 0.3 * (c.lit ?? 0)} strokeWidth={1.5 + 2 * (c.lit ?? 0)} />
            {c.text && f > 0.01 ? (
              <text x={left + c.w / 2 + (c.key ? 12 : 0)} y={y + 1} fontSize={Math.min(h * 0.5, 32)} fill="#e9fffb" opacity={f} textAnchor="middle" dominantBaseline="middle" fontFamily={mono} fontWeight={700}>
                {c.text}
              </text>
            ) : null}
            {c.key && f > 0.01 ? <KeyIcon x={left + 26} y={y} s={h * 0.32} opacity={f} /> : null}
          </g>
        );
      })}
    </g>
  );
}

export function KeyIcon({ x, y, s, opacity = 1, color = AMBER }: { x: number; y: number; s: number; opacity?: number; color?: string }) {
  return (
    <g opacity={opacity} stroke={color} strokeWidth={s * 0.28} fill="none" strokeLinecap="round">
      <circle cx={x - s * 0.35} cy={y} r={s * 0.45} />
      <path d={`M${x + s * 0.1},${y} L${x + s * 1.1},${y} M${x + s * 0.8},${y} L${x + s * 0.8},${y + s * 0.4}`} />
    </g>
  );
}

/** The object store: a heavy deep-blue block with a stack of paste cards inside. (x, y) is its centre. */
export function ObjectStore({ uid, x, y, w = 300, h = 170, cards = 5, opacity = 1, glow = 0.5, tint }: { uid: string; x: number; y: number; w?: number; h?: number; cards?: number; opacity?: number; glow?: number; tint?: string }) {
  if (opacity <= 0.01) return null;
  const depth = h * 0.16;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const n = Math.floor(cards);
  const cw = w * 0.12;
  const ch = h * 0.5;
  return (
    <g opacity={clamp01(opacity)}>
      <Glow uid={uid} kind="gBlue" x={x} y={y} r={w * 0.75} opacity={glow} />
      <rect x={x0 + 6} y={y0 + 10} width={w} height={h} rx={10} fill="#000" opacity={0.45} />
      <path d={`M${x0},${y0} L${x0 + depth},${y0 - depth} L${x0 + w + depth},${y0 - depth} L${x0 + w},${y0} Z`} fill={`url(#${uid}-blockTop)`} />
      <path d={`M${x0 + w},${y0} L${x0 + w + depth},${y0 - depth} L${x0 + w + depth},${y0 + h - depth} L${x0 + w},${y0 + h} Z`} fill="#13215a" />
      <rect x={x0} y={y0} width={w} height={h} fill={tint ?? `url(#${uid}-block)`} />
      <rect x={x0} y={y0} width={w} height={h} fill="none" stroke={BLUE_LIT} strokeOpacity={0.45} strokeWidth={1.5} />
      {/* the window into the block, with paste cards standing in it */}
      <rect x={x0 + w * 0.07} y={y0 + h * 0.18} width={w * 0.86} height={h * 0.66} rx={6} fill="#0a1236" opacity={0.85} />
      {Array.from({ length: n }, (_, i) => {
        const span = w * 0.78;
        const step = n > 1 ? Math.min(cw * 1.25, (span - cw) / (n - 1)) : 0;
        const cx = x - ((n - 1) * step) / 2 + i * step;
        return <PasteCard key={i} uid={uid} x={cx} y={y0 + h * 0.52} w={cw} h={ch} tag={false} lines={4} />;
      })}
    </g>
  );
}

/** The database: a drum. (x, y) is its centre. */
export function Drum({ uid, x, y, rx = 90, h = 120, opacity = 1, red = 0, glow = 0, children }: { uid: string; x: number; y: number; rx?: number; h?: number; opacity?: number; red?: number; glow?: number; children?: ReactNode }) {
  if (opacity <= 0.01) return null;
  const ry = rx * 0.28;
  const top = y - h / 2;
  const bot = y + h / 2;
  const body = `M${x - rx},${top} L${x - rx},${bot} A${rx},${ry} 0 0 0 ${x + rx},${bot} L${x + rx},${top} Z`;
  return (
    <g opacity={clamp01(opacity)}>
      {glow > 0.01 ? <Glow uid={uid} kind={red > 0.5 ? 'gRed' : 'gTeal'} x={x} y={y} r={rx * 1.8} opacity={glow} /> : null}
      <path d={body} fill={`url(#${uid}-drum)`} />
      {red > 0.01 ? <path d={body} fill={`url(#${uid}-drumRed)`} opacity={red} /> : null}
      {[0.33, 0.66].map((f) => (
        <path key={f} d={`M${x - rx},${top + h * f} A${rx},${ry} 0 0 0 ${x + rx},${top + h * f}`} fill="none" stroke={mix('#5eead4', RED, red)} strokeOpacity={0.35} strokeWidth={1.5} />
      ))}
      <ellipse cx={x} cy={top} rx={rx} ry={ry} fill={mix('#3c8592', '#a8475a', red)} />
      <ellipse cx={x} cy={top} rx={rx} ry={ry} fill="none" stroke={mix('#8ff5e6', '#ffb3c0', red)} strokeOpacity={0.6} strokeWidth={1.5} />
      {children}
    </g>
  );
}

/** A green check mark. */
export function Tick({ x, y, s = 30, opacity = 1, color = GREEN_LIT, draw = 1 }: { x: number; y: number; s?: number; opacity?: number; color?: string; draw?: number }) {
  if (opacity <= 0.01 || draw <= 0.01) return null;
  const len = s * 2.4;
  return (
    <path
      d={`M${x - s},${y} L${x - s * 0.3},${y + s * 0.7} L${x + s},${y - s * 0.8}`}
      fill="none"
      stroke={color}
      strokeWidth={s * 0.26}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={clamp01(opacity)}
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp01(draw))}
    />
  );
}

/** A red cross. */
export function Cross({ x, y, s = 30, opacity = 1, color = RED, draw = 1 }: { x: number; y: number; s?: number; opacity?: number; color?: string; draw?: number }) {
  if (opacity <= 0.01 || draw <= 0.01) return null;
  const d1 = clamp01(draw * 2);
  const d2 = clamp01(draw * 2 - 1);
  return (
    <g stroke={color} strokeWidth={s * 0.24} strokeLinecap="round" opacity={clamp01(opacity)}>
      <line x1={x - s} y1={y - s} x2={x - s + 2 * s * d1} y2={y - s + 2 * s * d1} />
      {d2 > 0 ? <line x1={x + s} y1={y - s} x2={x + s - 2 * s * d2} y2={y - s + 2 * s * d2} /> : null}
    </g>
  );
}

/** The promise: a green stopwatch. `sweep` turns its hand (0..1 = one turn). */
export function Stopwatch({ uid, x, y, r = 80, opacity = 1, sweep = 0, tick = 0 }: { uid: string; x: number; y: number; r?: number; opacity?: number; sweep?: number; tick?: number }) {
  if (opacity <= 0.01) return null;
  const a = sweep * Math.PI * 2;
  return (
    <g opacity={clamp01(opacity)}>
      <Glow uid={uid} kind="gGreen" x={x} y={y} r={r * 2} opacity={0.7} />
      <rect x={x - r * 0.16} y={y - r * 1.32} width={r * 0.32} height={r * 0.24} rx={r * 0.05} fill={GREEN_LIT} />
      <rect x={x - r * 0.08} y={y - r * 1.12} width={r * 0.16} height={r * 0.16} fill={GREEN_LIT} />
      <circle cx={x} cy={y} r={r} fill="#0d2414" stroke={GREEN_LIT} strokeWidth={r * 0.09} />
      {Array.from({ length: 12 }, (_, i) => {
        const t = (i / 12) * Math.PI * 2;
        return <line key={i} x1={x + Math.sin(t) * r * 0.78} y1={y - Math.cos(t) * r * 0.78} x2={x + Math.sin(t) * r * 0.88} y2={y - Math.cos(t) * r * 0.88} stroke={GREEN_LIT} strokeOpacity={0.7} strokeWidth={r * 0.035} />;
      })}
      <line x1={x} y1={y} x2={x + Math.sin(a) * r * 0.72} y2={y - Math.cos(a) * r * 0.72} stroke="#eaffea" strokeWidth={r * 0.06} strokeLinecap="round" />
      <circle cx={x} cy={y} r={r * 0.07} fill="#eaffea" />
      <Tick x={x + r * 0.78} y={y + r * 0.62} s={r * 0.42} draw={tick} />
    </g>
  );
}

/** A server box with a few drive slots: a generic machine. (x, y) is its centre. */
export function Machine({ uid, x, y, w = 220, h = 120, opacity = 1, stroke = '#6b7fa3', heat = 0, label, labelSize = 30, children }: { uid: string; x: number; y: number; w?: number; h?: number; opacity?: number; stroke?: string; heat?: number; label?: string; labelSize?: number; children?: ReactNode }) {
  if (opacity <= 0.01) return null;
  const col = mix(stroke, RED, heat);
  return (
    <g opacity={clamp01(opacity)}>
      {heat > 0.05 ? <Glow uid={uid} kind="gRed" x={x} y={y} r={Math.max(w, h) * 0.9} opacity={heat} /> : null}
      <rect x={x - w / 2 + 5} y={y - h / 2 + 8} width={w} height={h} rx={14} fill="#000" opacity={0.4} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={14} fill={`url(#${uid}-box)`} stroke={col} strokeWidth={2.5} />
      <rect x={x - w / 2 + 3} y={y - h / 2 + 3} width={w - 6} height={h * 0.3} rx={11} fill="#fff" opacity={0.04} />
      {label ? <Label x={x} y={y} text={label} size={labelSize} color={INK} /> : null}
      {children}
    </g>
  );
}

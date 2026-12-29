// Buzz: the recurring cast.
// Maya is warm orange, always on the left. Goose is teal, always on the right; same avatar, same key.
// The relay is crimson (#a01f3c, lit #f0577d). Green means "passes / works", red (#ef4444) means "lost / refused",
// amber means "not yet". Every message, patch, check and review is the same signed card: a colored left edge in
// its author's color and a wax seal in the corner.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const MAYA = '#fb923c';
export const MAYA_LIT = '#fed7aa';
export const MAYA_DEEP = '#7c2d12';
export const GOOSE = '#2dd4bf';
export const GOOSE_LIT = '#a7f3e4';
export const GOOSE_DEEP = '#0f4a45';
export const SAM = '#a78bfa';
export const SAM_LIT = '#ddd6fe';
export const SAM_DEEP = '#3b2a78';
export const CI = '#60a5fa';
export const CI_LIT = '#bfdbfe';
export const CI_DEEP = '#1e3a6e';
export const CRIMSON = '#a01f3c';
export const CRIMSON_LIT = '#f0577d';
export const CRIMSON_HI = '#ff9db4';
export const CRIMSON_DEEP = '#3d0a18';
export const GOOD = '#34d399';
export const BAD = '#ef4444';
export const LATER = '#fbbf24';
export const SOFT = '#e8edf5';
export const DIM = '#9aa8bd';
export const CARD = '#161c2a';
export const CARD_HI = '#222a3c';
export const INK = colors.TEXT;
export const ui = colors.font.ui;
export const mono = colors.font.mono;

export type Who = 'maya' | 'goose' | 'sam' | 'ci';
export const TONES: Record<Who, { c: string; lit: string; deep: string; name: string }> = {
  maya: { c: MAYA, lit: MAYA_LIT, deep: MAYA_DEEP, name: 'Maya' },
  goose: { c: GOOSE, lit: GOOSE_LIT, deep: GOOSE_DEEP, name: 'Goose' },
  sam: { c: SAM, lit: SAM_LIT, deep: SAM_DEEP, name: 'Sam' },
  ci: { c: CI, lit: CI_LIT, deep: CI_DEEP, name: 'CI' },
};

// ── arithmetic ─────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** Rough width of a run of text. */
export function textWidth(text: string, size: number, weight = 600, family: 'ui' | 'mono' = 'ui'): number {
  if (family === 'mono') return text.length * size * 0.6;
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,!|·:;\'"’“”'.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.68;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.54;
  }
  return w * size * (weight >= 700 ? 1.04 : 1);
}

// ── words ──────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = SOFT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
  italic = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  italic?: boolean;
}) {
  if (opacity <= 0.004) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      opacity={Math.min(1, opacity)}
      fontSize={size}
      fontWeight={weight}
      fontFamily={family}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      stroke="#05070c"
      strokeWidth={Math.max(3, size * 0.15)}
      strokeOpacity={0.8}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {text}
    </text>
  );
}

/** "an example": the small honest tag beside made-up values */
export function ExampleTag({
  x,
  y,
  text = 'an example',
  opacity = 1,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  text?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (opacity <= 0.004) return null;
  return <Label x={x} y={y} text={text} size={21} color={DIM} weight={500} italic opacity={opacity} anchor={anchor} />;
}

// ── glyphs ─────────────────────────────────────────────────────────────────
/** A key, bow on the left, pointing right. (x, y) is the centre of the bow. */
export function KeyGlyph({
  x,
  y,
  s,
  color,
  rot = 0,
  opacity = 1,
  hole = '#0b0f18',
}: {
  x: number;
  y: number;
  s: number;
  color: string;
  rot?: number;
  opacity?: number;
  hole?: string;
}) {
  if (opacity <= 0.004) return null;
  const r = s * 0.34;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
      <circle r={r} fill={color} />
      <circle r={r * 0.45} fill={hole} />
      <rect x={r * 0.8} y={-s * 0.07} width={s * 1.05} height={s * 0.14} rx={s * 0.05} fill={color} />
      <rect x={r * 0.8 + s * 0.72} y={-s * 0.07} width={s * 0.12} height={s * 0.3} rx={s * 0.03} fill={color} />
      <rect x={r * 0.8 + s * 0.9} y={-s * 0.07} width={s * 0.12} height={s * 0.24} rx={s * 0.03} fill={color} />
    </g>
  );
}

const SEAL_BUMPS = 14;
function sealPath(r: number) {
  const pts: string[] = [];
  const n = SEAL_BUMPS * 8;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + 0.075 * Math.cos(a * SEAL_BUMPS) + 0.03 * Math.sin(a * 3 + 1));
    pts.push(`${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}
const SEAL_UNIT = sealPath(1);

/** A wax seal with a key pressed into it. `press` 0..1 is the stamp landing (big and faint → small and solid). */
export function Seal({
  x,
  y,
  r,
  color,
  deep,
  press = 1,
  opacity = 1,
}: {
  x: number;
  y: number;
  r: number;
  color: string;
  deep: string;
  press?: number;
  opacity?: number;
}) {
  if (press <= 0.004 || opacity <= 0.004) return null;
  const k = lerp(2.2, 1, smooth(press));
  const op = clamp01(press * 2.2) * opacity;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={op}>
      <path d={SEAL_UNIT} transform={`scale(${r * 1.06})`} fill={deep} opacity={0.7} />
      <path d={SEAL_UNIT} transform={`scale(${r})`} fill={color} />
      <circle r={r * 0.66} fill="none" stroke={deep} strokeWidth={r * 0.09} opacity={0.75} />
      <circle cx={-r * 0.28} cy={-r * 0.32} r={r * 0.26} fill="#fff" opacity={0.22} />
      <KeyGlyph x={-r * 0.32} y={0} s={r * 0.78} color={deep} hole={color} />
    </g>
  );
}

export function Check({ x, y, s, color = GOOD, u = 1, w = 0 }: { x: number; y: number; s: number; color?: string; u?: number; w?: number }) {
  if (u <= 0.004) return null;
  const len = s * 2.2;
  return (
    <path
      d={`M${x - s * 0.5} ${y} l${s * 0.35} ${s * 0.38} l${s * 0.75} -${s * 0.85}`}
      fill="none"
      stroke={color}
      strokeWidth={w || Math.max(3, s * 0.2)}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp01(u))}
    />
  );
}

export function Cross({ x, y, s, color = BAD, u = 1, w = 0 }: { x: number; y: number; s: number; color?: string; u?: number; w?: number }) {
  if (u <= 0.004) return null;
  const a = clamp01(u * 2);
  const b = clamp01(u * 2 - 1);
  return (
    <g stroke={color} strokeWidth={w || Math.max(3, s * 0.2)} strokeLinecap="round">
      <line x1={x - s / 2} y1={y - s / 2} x2={x - s / 2 + s * a} y2={y - s / 2 + s * a} />
      {b > 0 && <line x1={x + s / 2} y1={y - s / 2} x2={x + s / 2 - s * b} y2={y - s / 2 + s * b} />}
    </g>
  );
}

// ── the avatar ─────────────────────────────────────────────────────────────
/** Gradients for avatars. Put once in a chapter, inside <defs>. `p` is the chapter's id prefix. */
export function AvatarDefs({ p }: { p: string }) {
  return (
    <>
      {(Object.keys(TONES) as Who[]).map((w) => (
        <radialGradient key={w} id={`${p}-av-${w}`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor={TONES[w].lit} />
          <stop offset="0.45" stopColor={TONES[w].c} />
          <stop offset="1" stopColor={TONES[w].deep} />
        </radialGradient>
      ))}
      <radialGradient id={`${p}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
    </>
  );
}

/** Round avatar: a disc with a head and shoulders cut into it, a small key on the chest. Same for people and agents. */
export function Avatar({
  p,
  who,
  x,
  y,
  r,
  opacity = 1,
  keyGlow = 0,
  outline = false,
}: {
  p: string;
  who: Who;
  x: number;
  y: number;
  r: number;
  opacity?: number;
  keyGlow?: number;
  outline?: boolean;
}) {
  if (opacity <= 0.004) return null;
  const t = TONES[who];
  if (outline) {
    return (
      <g transform={`translate(${x},${y})`} opacity={opacity}>
        <circle r={r} fill="none" stroke={t.c} strokeWidth={3} />
        <circle cy={-r * 0.22} r={r * 0.3} fill="none" stroke={t.c} strokeWidth={2.5} />
        <path d={shoulders(r)} fill="none" stroke={t.c} strokeWidth={2.5} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <circle r={r * 1.35} fill={t.c} opacity={0.08} />
      <circle r={r * 1.15} fill={t.c} opacity={0.1} />
      <circle r={r} fill={`url(#${p}-av-${who})`} />
      <circle cy={-r * 0.22} r={r * 0.3} fill={t.deep} opacity={0.55} />
      <path d={shoulders(r)} fill={t.deep} opacity={0.55} />
      <circle r={r} fill="none" stroke={t.lit} strokeWidth={Math.max(1.5, r * 0.03)} opacity={0.7} />
      {keyGlow > 0 && <circle cx={-r * 0.05} cy={r * 0.5} r={r * 0.42} fill={`url(#${p}-glow)`} opacity={clamp01(keyGlow)} />}
      <KeyGlyph x={-r * 0.2} y={r * 0.5} s={r * 0.36} color={keyGlow > 0 ? mix(t.lit, '#ffffff', keyGlow) : t.lit} hole={t.deep} />
    </g>
  );
}
function shoulders(r: number) {
  return `M${-r * 0.62} ${r * 0.78} C${-r * 0.6} ${r * 0.2} ${-r * 0.32} ${r * 0.1} 0 ${r * 0.1} C${r * 0.32} ${r * 0.1} ${r * 0.6} ${r * 0.2} ${r * 0.62} ${r * 0.78} A${r} ${r} 0 0 1 ${-r * 0.62} ${r * 0.78}Z`;
}

/** "Maya · person" under an avatar */
export function NameTag({
  who,
  x,
  y,
  role,
  size = 30,
  opacity = 1,
  anchor = 'middle',
}: {
  who: Who;
  x: number;
  y: number;
  role?: string;
  size?: number;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (opacity <= 0.004) return null;
  const t = TONES[who];
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={ui}
      fontSize={size}
      fontWeight={700}
      opacity={opacity}
      stroke="#05070c"
      strokeWidth={size * 0.15}
      strokeOpacity={0.8}
      paintOrder="stroke"
    >
      <tspan fill={t.c}>{t.name}</tspan>
      {role && (
        <tspan fill={SOFT} fontWeight={500}>
          {' · '}
          {role}
        </tspan>
      )}
    </text>
  );
}

// ── the signed card ────────────────────────────────────────────────────────
export function EventCard({
  p,
  who,
  x,
  y,
  w,
  h,
  text,
  size = 22,
  seal = 1,
  opacity = 1,
  glow = 0,
  children,
  textColor = SOFT,
  family = ui,
}: {
  p: string;
  who: Who;
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  size?: number;
  seal?: number;
  opacity?: number;
  glow?: number;
  children?: ReactNode;
  textColor?: string;
  family?: string;
}) {
  if (opacity <= 0.004) return null;
  const t = TONES[who];
  const sr = Math.min(18, h * 0.3);
  return (
    <g opacity={opacity}>
      {glow > 0 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={14} fill={t.c} opacity={0.18 * glow} />}
      <rect x={x} y={y + 4} width={w} height={h} rx={10} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={10} fill={`url(#${p}-card)`} stroke={mix(t.c, '#1b2130', 0.55)} strokeWidth={1.5} />
      <rect x={x} y={y} width={9} height={h} rx={4} fill={t.c} />
      <rect x={x + 9} y={y + 1} width={w - 20} height={1.5} fill="#ffffff" opacity={0.08} />
      {text && (
        <text x={x + 26} y={y + h / 2 + size * 0.36} fill={textColor} fontSize={size} fontFamily={family} fontWeight={500}>
          {text}
        </text>
      )}
      {children}
      <Seal x={x + w - sr - 12} y={y + h / 2} r={sr} color={t.c} deep={t.deep} press={seal} />
    </g>
  );
}

/** Card gradient. Put once inside <defs>. */
export function CardDefs({ p }: { p: string }) {
  return (
    <linearGradient id={`${p}-card`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={CARD_HI} />
      <stop offset="1" stopColor={CARD} />
    </linearGradient>
  );
}

// ── the relay ──────────────────────────────────────────────────────────────
export function RelayDefs({ p }: { p: string }) {
  return (
    <>
      <linearGradient id={`${p}-relay`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#c7304f" />
        <stop offset="0.5" stopColor={CRIMSON} />
        <stop offset="1" stopColor="#5a0f22" />
      </linearGradient>
      <radialGradient id={`${p}-relay-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={CRIMSON_LIT} stopOpacity="0.35" />
        <stop offset="1" stopColor={CRIMSON_LIT} stopOpacity="0" />
      </radialGradient>
    </>
  );
}

/** A big rounded crimson hub. (x, y) is its centre. `word` is drawn near the top unless `wordY` says otherwise. */
export function RelayHub({
  p,
  x,
  y,
  w,
  h,
  opacity = 1,
  word = 'relay',
  wordSize = 40,
  wordY,
  pulse = 0,
  children,
}: {
  p: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  word?: string;
  wordSize?: number;
  wordY?: number;
  pulse?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.004) return null;
  const rx = Math.min(w, h) * 0.22;
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y} rx={w * 0.9 + pulse * 30} ry={h * 0.9 + pulse * 30} fill={`url(#${p}-relay-glow)`} />
      <rect x={x - w / 2} y={y - h / 2 + 10} width={w} height={h} rx={rx} fill="#1a0309" opacity={0.6} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={rx} fill={`url(#${p}-relay)`} />
      <rect
        x={x - w / 2 + 6}
        y={y - h / 2 + 6}
        width={w - 12}
        height={h - 12}
        rx={rx * 0.85}
        fill="none"
        stroke={CRIMSON_HI}
        strokeOpacity={0.35 + pulse * 0.5}
        strokeWidth={2}
      />
      <rect x={x - w / 2 + rx * 0.6} y={y - h / 2 + 3} width={w - rx * 1.2} height={2} fill="#fff" opacity={0.25} />
      {word && (
        <text
          x={x}
          y={wordY ?? y - h / 2 + wordSize + 18}
          textAnchor="middle"
          fill="#fff5f7"
          fontFamily={ui}
          fontWeight={800}
          fontSize={wordSize}
          letterSpacing={wordSize * 0.04}
        >
          {word}
        </text>
      )}
      {children}
    </g>
  );
}

// ── the channel ────────────────────────────────────────────────────────────
/** A tall thread: dark panel, crimson outline, a '#' header. (x, y) is the top-left. */
export function ChannelColumn({
  x,
  y,
  w,
  h,
  name,
  opacity = 1,
  lit = 1,
  nameSize = 28,
  headerH = 58,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  name: string;
  opacity?: number;
  lit?: number;
  nameSize?: number;
  headerH?: number;
}) {
  if (opacity <= 0.004 || h <= 1) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={24} fill={CRIMSON} opacity={0.1 * lit} />
      <rect x={x} y={y} width={w} height={h} rx={18} fill="#0e1220" stroke={mix('#3a2430', CRIMSON_LIT, lit)} strokeWidth={2.5} />
      <path
        d={`M${x} ${y + headerH} V${y + 18} Q${x} ${y} ${x + 18} ${y} H${x + w - 18} Q${x + w} ${y} ${x + w} ${y + 18} V${y + headerH} Z`}
        fill={mix('#241820', CRIMSON, lit)}
      />
      <text x={x + 22} y={y + headerH / 2 + nameSize * 0.36} fontFamily={ui} fontSize={nameSize} fontWeight={700} fill="#fff1f4">
        <tspan fill={CRIMSON_HI} fontWeight={800}>
          #{' '}
        </tspan>
        {name}
      </text>
    </g>
  );
}

/** Drifting dust: n motes on a slow loop, positions from a fixed table. `t` is seconds of life. */
export function Motes({ table, t, color = '#cbd5e1', opacity = 1 }: { table: { x: number; y: number; r: number; v: number; ph: number }[]; t: number; color?: string; opacity?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      {table.map((m, i) => {
        const yy = ((m.y - t * m.v) % 720 + 720) % 720;
        const xx = m.x + Math.sin(t * 0.3 + m.ph) * 14;
        const a = 0.12 + 0.1 * Math.sin(t * 0.7 + m.ph);
        return <circle key={i} cx={xx} cy={yy} r={m.r} fill={color} opacity={a} />;
      })}
    </g>
  );
}

export function moteTable(rand: () => number, n: number) {
  return Array.from({ length: n }, () => ({
    x: 50 + rand() * 1180,
    y: rand() * 720,
    r: 0.8 + rand() * 1.8,
    v: 3 + rand() * 8,
    ph: rand() * 6.28,
  }));
}

/** A small server: three stacked slabs with lights. (x, y) is the top centre. */
export function Server({ x, y, w = 90, color = CRIMSON_LIT, opacity = 1, blink = 0 }: { x: number; y: number; w?: number; color?: string; opacity?: number; blink?: number }) {
  if (opacity <= 0.004) return null;
  const h = w * 0.24;
  return (
    <g opacity={opacity}>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={x - w / 2} y={y + i * (h + 5)} width={w} height={h} rx={5} fill="#1c2232" stroke={color} strokeOpacity={0.7} strokeWidth={1.8} />
          <circle cx={x + w / 2 - 12} cy={y + i * (h + 5) + h / 2} r={3.4} fill={GOOD} opacity={0.45 + 0.55 * Math.abs(Math.sin(blink * 3 + i * 1.7))} />
          <rect x={x - w / 2 + 10} y={y + i * (h + 5) + h / 2 - 1.5} width={w * 0.4} height={3} rx={1.5} fill={color} opacity={0.5} />
        </g>
      ))}
    </g>
  );
}

/** Padlock; `open` 0..1 lifts the shackle. (x, y) is the centre of the body. */
export function Padlock({ x, y, s, color, open = 0, opacity = 1 }: { x: number; y: number; s: number; color: string; open?: number; opacity?: number }) {
  if (opacity <= 0.004) return null;
  const lift = s * 0.35 * clamp01(open);
  return (
    <g opacity={opacity}>
      <path
        d={`M${x - s * 0.3} ${y - s * 0.25} V${y - s * 0.55} A${s * 0.3} ${s * 0.3} 0 0 1 ${x + s * 0.3} ${y - s * 0.55} V${y - s * 0.25}`}
        fill="none"
        stroke={color}
        strokeWidth={s * 0.11}
        strokeLinecap="round"
        transform={`translate(${open * s * 0.32},${-lift}) rotate(${-open * 22},${x + s * 0.3},${y - s * 0.25})`}
      />
      <rect x={x - s * 0.45} y={y - s * 0.28} width={s * 0.9} height={s * 0.7} rx={s * 0.12} fill={color} />
      <circle cx={x} cy={y + s * 0.02} r={s * 0.09} fill="#0b0f18" />
      <rect x={x - s * 0.035} y={y + s * 0.02} width={s * 0.07} height={s * 0.18} fill="#0b0f18" />
    </g>
  );
}

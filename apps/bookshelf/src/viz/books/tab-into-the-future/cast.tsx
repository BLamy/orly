// Tab Into the Future: the recurring cast. The page (a sign-up form), the violet dashed suggestion halo, the white
// focus ring, the teal keycaps, the person, the local model and the event beads. Same names, shapes and colours in
// every chapter: violet = made by the extension / only suggested, green = the person / right, rose = trouble.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const INK = '#eef2f7';
export const DIM = '#9fb0c6';
export const VIOLET = '#a78bfa';
export const VIOLET_LIT = '#c4b5fd';
export const GREEN = '#34d399';
export const ROSE = '#fb7185';
export const TEALK = '#2dd4bf';
export const AMBER = '#fbbf24';
export const RING = '#f1f5f9';
export const SLATE = '#475569';
export const SLATE_HI = '#64748b';

// ---------------------------------------------------------------------------------------------------------------
// small maths
// ---------------------------------------------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
/** progress of item i of n when one channel runs 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp(p * (n + spread) - i * 1, 0, spread) / spread;
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  w: lerp(a.w, b.w, t),
  h: lerp(a.h, b.h, t),
});
export const grow = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });
export const textW = (s: string, size: number) => s.length * size * 0.56;

// ---------------------------------------------------------------------------------------------------------------
// text
// ---------------------------------------------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 26,
  color = INK,
  anchor = 'start',
  weight = 500,
  opacity = 1,
  font = UI,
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
  font?: string;
  spacing?: number;
}) {
  if (opacity <= 0.002) return null;
  return (
    <text
      x={x}
      y={y}
      fontFamily={font}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      letterSpacing={spacing}
    >
      {children}
    </text>
  );
}

/** a short line sample beside a tag: dashed = only suggested, solid = really happened */
export function Swatch({ x, y, kind, color, p = 1 }: { x: number; y: number; kind: 'dashed' | 'solid'; color: string; p?: number }) {
  if (p <= 0) return null;
  const L = 40 * p;
  return (
    <line
      x1={x}
      y1={y}
      x2={x + L}
      y2={y}
      stroke={color}
      strokeWidth={kind === 'solid' ? 5 : 3.5}
      strokeDasharray={kind === 'dashed' ? '9 6' : undefined}
      strokeLinecap="round"
    />
  );
}

// ---------------------------------------------------------------------------------------------------------------
// the page: a sign-up form, in its own 640 × 440 frame
// ---------------------------------------------------------------------------------------------------------------
export const FORM_W = 640;
export const FORM_H = 450;
export const FORM = {
  menu: { x: 26, y: 14, w: 160, h: 40 },
  name: { x: 30, y: 130, w: 580, h: 64 },
  email: { x: 30, y: 266, w: 580, h: 64 },
  save: { x: 30, y: 368, w: 170, h: 56 },
  nameLabelY: 106,
  emailLabelY: 242,
};
/** a form rect, placed on the stage */
export const at = (r: Rect, ox: number, oy: number, k = 1): Rect => ({ x: ox + r.x * k, y: oy + r.y * k, w: r.w * k, h: r.h * k });

export function FormDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#334155" />
        <stop offset="1" stopColor="#1e293b" />
      </linearGradient>
      <linearGradient id={`${id}-field`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0f172a" />
        <stop offset="1" stopColor="#162033" />
      </linearGradient>
      <linearGradient id={`${id}-save`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#64748b" />
        <stop offset="1" stopColor="#475569" />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.07" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#94a3b8" stopOpacity="0.22" />
        <stop offset="1" stopColor="#94a3b8" stopOpacity="0" />
      </radialGradient>
      <clipPath id={`${id}-clip`}>
        <rect x={0} y={0} width={FORM_W} height={FORM_H} rx={24} />
      </clipPath>
    </defs>
  );
}

/**
 * The page. Drawn at (x, y) with scale k. `fields` fades the inside of the form (for turning it into something else),
 * `saveDx` slides the Save button (the page changing under a suggestion), `sheen` 0..1 sweeps a soft light across it.
 */
export function FormCard({
  id,
  x,
  y,
  k = 1,
  opacity = 1,
  fields = 1,
  saveDx = 0,
  sheen = 0,
  menuOpacity = 1,
  bare = false,
  children,
}: {
  id: string;
  x: number;
  y: number;
  k?: number;
  opacity?: number;
  fields?: number;
  saveDx?: number;
  sheen?: number;
  menuOpacity?: number;
  /** shapes only, no words (for a small copy of the page) */
  bare?: boolean;
  children?: ReactNode;
}) {
  if (opacity <= 0.002) return null;
  const { menu, name, email, save } = FORM;
  const sx = lerp(-260, FORM_W + 60, sheen % 1);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={opacity}>
      <ellipse cx={FORM_W / 2} cy={FORM_H / 2 + 30} rx={FORM_W * 0.66} ry={FORM_H * 0.7} fill={`url(#${id}-glow)`} />
      <rect x={0} y={10} width={FORM_W} height={FORM_H} rx={24} fill="#020617" opacity={0.45} />
      <rect x={0} y={0} width={FORM_W} height={FORM_H} rx={24} fill={`url(#${id}-card)`} stroke="#64748b" strokeWidth={1.5} />
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={0} y={0} width={FORM_W} height={68} fill="#0f172a" opacity={0.35} />
        <line x1={0} y1={68} x2={FORM_W} y2={68} stroke="#64748b" strokeOpacity={0.5} />
        <rect x={sx} y={-20} width={220} height={FORM_H + 40} fill={`url(#${id}-sheen)`} transform={`skewX(-18)`} />
      </g>
      <g opacity={menuOpacity}>
        <rect x={menu.x} y={menu.y} width={menu.w} height={menu.h} rx={20} fill="#1e293b" stroke="#64748b" strokeWidth={1.5} />
        <circle cx={menu.x + 22} cy={menu.y + 20} r={11} fill="#94a3b8" />
        <circle cx={menu.x + 22} cy={menu.y + 16} r={4.2} fill="#1e293b" />
        <path d={`M${menu.x + 14} ${menu.y + 28} q8 -8 16 0`} fill="#1e293b" />
        {!bare && (
          <Txt x={menu.x + 42} y={menu.y + 28} size={22} color={INK}>
            Profile
          </Txt>
        )}
        <path d={`M${menu.x + 134} ${menu.y + 17} l7 7 l7 -7`} fill="none" stroke={DIM} strokeWidth={2.5} strokeLinecap="round" />
      </g>
      <g opacity={fields}>
        {bare ? (
          <rect x={name.x} y={FORM.nameLabelY - 16} width={150} height={14} rx={7} fill={DIM} opacity={0.5} />
        ) : (
          <Txt x={name.x} y={FORM.nameLabelY} size={24} color={DIM}>
            Display name
          </Txt>
        )}
        <rect x={name.x} y={name.y} width={name.w} height={name.h} rx={12} fill={`url(#${id}-field)`} stroke="#64748b" strokeWidth={2} />
        {bare ? (
          <rect x={email.x} y={FORM.emailLabelY - 16} width={80} height={14} rx={7} fill={DIM} opacity={0.5} />
        ) : (
          <Txt x={email.x} y={FORM.emailLabelY} size={24} color={DIM}>
            Email
          </Txt>
        )}
        <rect x={email.x} y={email.y} width={email.w} height={email.h} rx={12} fill={`url(#${id}-field)`} stroke="#64748b" strokeWidth={2} />
        <g transform={`translate(${saveDx} 0)`}>
          <rect x={save.x} y={save.y} width={save.w} height={save.h} rx={14} fill={`url(#${id}-save)`} />
          <rect x={save.x} y={save.y} width={save.w} height={save.h / 2} rx={14} fill="#ffffff" opacity={0.06} />
          {!bare && (
            <Txt x={save.x + save.w / 2} y={save.y + 37} size={26} anchor="middle" weight={600} color={INK}>
              Save
            </Txt>
          )}
        </g>
      </g>
      {children}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// focus ring and suggestion halo (stage rects)
// ---------------------------------------------------------------------------------------------------------------
export function FocusRing({ r, opacity = 1, k = 1, color = RING }: { r: Rect; opacity?: number; k?: number; color?: string }) {
  if (opacity <= 0.002) return null;
  const g = grow(r, 8 * k);
  return (
    <g opacity={opacity}>
      <rect x={g.x - 3} y={g.y - 3} width={g.w + 6} height={g.h + 6} rx={18 * k} fill="none" stroke={color} strokeOpacity={0.16} strokeWidth={12 * k} />
      <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={16 * k} fill="none" stroke={color} strokeWidth={5 * k} />
    </g>
  );
}

/** dashed violet: only suggested. `flow` (seconds) walks the dashes and breathes the glow. */
export function Halo({ r, opacity = 1, flow = 0, k = 1, color = VIOLET }: { r: Rect; opacity?: number; flow?: number; k?: number; color?: string }) {
  if (opacity <= 0.002) return null;
  const g = grow(r, 13 * k);
  const breathe = 0.5 + 0.5 * Math.sin(flow * 2.1);
  return (
    <g opacity={opacity}>
      <rect
        x={g.x - 4}
        y={g.y - 4}
        width={g.w + 8}
        height={g.h + 8}
        rx={22 * k}
        fill="none"
        stroke={color}
        strokeOpacity={0.1 + 0.12 * breathe}
        strokeWidth={14 * k}
      />
      <rect
        x={g.x}
        y={g.y}
        width={g.w}
        height={g.h}
        rx={20 * k}
        fill={color}
        fillOpacity={0.04 + 0.03 * breathe}
        stroke={color}
        strokeWidth={3.5 * k}
        strokeDasharray={`${14 * k} ${10 * k}`}
        strokeDashoffset={-flow * 18 * k}
      />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// keycap: teal, presses down. `label` may be "Tab", "Esc", "⇧ Tab", "Enter".
// ---------------------------------------------------------------------------------------------------------------
export function Keycap({
  x,
  y,
  w = 160,
  h = 120,
  label,
  press = 0,
  opacity = 1,
  squish = 1,
  glow = 0,
  glowColor = TEALK,
  size,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  label: string;
  press?: number;
  opacity?: number;
  squish?: number;
  glow?: number;
  glowColor?: string;
  size?: number;
}) {
  if (opacity <= 0.002) return null;
  const depth = h * 0.13;
  const dy = depth * 0.75 * press;
  const fs = size ?? Math.min(h * 0.34, (w * 0.9) / Math.max(2.4, label.length * 0.62));
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(1 ${squish}) translate(${-x} ${-y})`}>
      {glow > 0 && (
        <>
          <ellipse cx={x} cy={y + depth} rx={w * 0.85} ry={h * 0.8} fill={glowColor} opacity={0.08 * glow} />
          <ellipse cx={x} cy={y + depth} rx={w * 0.65} ry={h * 0.6} fill={glowColor} opacity={0.1 * glow} />
        </>
      )}
      <rect x={x - w / 2} y={y - h / 2 + depth} width={w} height={h} rx={h * 0.18} fill="#0b3b37" />
      <rect x={x - w / 2} y={y - h / 2 + dy} width={w} height={h} rx={h * 0.18} fill="#115e59" />
      <rect
        x={x - w / 2 + w * 0.07}
        y={y - h / 2 + dy + h * 0.05}
        width={w * 0.86}
        height={h * 0.78}
        rx={h * 0.14}
        fill="#14b8a6"
        stroke="#5eead4"
        strokeWidth={1.5}
      />
      <rect x={x - w / 2 + w * 0.1} y={y - h / 2 + dy + h * 0.08} width={w * 0.8} height={h * 0.26} rx={h * 0.1} fill="#ffffff" opacity={0.14} />
      <Txt x={x} y={y + dy + fs * 0.3 - h * 0.06} size={fs} anchor="middle" weight={700} color="#042f2e">
        {label}
      </Txt>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// the person, the local model, beads
// ---------------------------------------------------------------------------------------------------------------
export function PersonIcon({ x, y, r = 34, color = GREEN, opacity = 1, lit = 0 }: { x: number; y: number; r?: number; color?: string; opacity?: number; lit?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      {lit > 0 && <circle cx={x} cy={y} r={r * 1.7} fill={color} opacity={0.12 * lit} />}
      <circle cx={x} cy={y} r={r} fill="#052e1f" stroke={color} strokeWidth={3} />
      <circle cx={x} cy={y - r * 0.22} r={r * 0.27} fill={color} />
      <path d={`M${x - r * 0.52} ${y + r * 0.6} q${r * 0.52} ${-r * 0.78} ${r * 1.04} 0`} fill={color} />
    </g>
  );
}

const DOTS: { x: number; y: number }[] = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) DOTS.push({ x: (c - 1.5) / 1.5, y: (r - 1.5) / 1.5 });
/** the order the "pattern" lights its dots: a little focus path through the grid */
export const PATTERN = [0, 1, 5, 6, 10, 14, 15];

/** The local model: a dark orb with a 4 × 4 grid of dots. `pattern` 0..1 lights the PATTERN path, `twinkle` is time. */
export function ModelOrb({
  x,
  y,
  r = 56,
  opacity = 1,
  pattern = 0,
  twinkle = 0,
  color = VIOLET,
  lit = 0,
  id,
}: {
  x: number;
  y: number;
  r?: number;
  opacity?: number;
  pattern?: number;
  twinkle?: number;
  color?: string;
  lit?: number;
  id: string;
}) {
  if (opacity <= 0.002) return null;
  const n = PATTERN.length;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-orb`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#3b3366" />
          <stop offset="0.6" stopColor="#1c1838" />
          <stop offset="1" stopColor="#0d0b1e" />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r * 1.45} fill={color} opacity={0.06 + 0.1 * lit} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-orb)`} stroke={color} strokeOpacity={0.7} strokeWidth={2} />
      {pattern > 0 && (
        <polyline
          points={PATTERN.slice(0, Math.max(1, Math.ceil(pattern * n)))
            .map((i) => `${x + DOTS[i].x * r * 0.5},${y + DOTS[i].y * r * 0.5}`)
            .join(' ')}
          fill="none"
          stroke={VIOLET_LIT}
          strokeWidth={r * 0.06}
          strokeLinejoin="round"
          opacity={0.8}
        />
      )}
      {DOTS.map((d, i) => {
        const pi = PATTERN.indexOf(i);
        const on = pi >= 0 ? clamp(pattern * n - pi) : 0;
        const tw = 0.35 + 0.25 * Math.sin(twinkle * 1.7 + i * 2.3);
        return (
          <circle
            key={i}
            cx={x + d.x * r * 0.5}
            cy={y + d.y * r * 0.5}
            r={r * (0.07 + 0.04 * on)}
            fill={on > 0 ? VIOLET_LIT : '#8b8fb8'}
            opacity={lerp(tw, 1, on)}
          />
        );
      })}
    </g>
  );
}

export function BeadDefs({ id }: { id: string }) {
  return (
    <defs>
      {(
        [
          ['ext', '#ddd6fe', '#8b5cf6', '#3b1d7a'],
          ['person', '#bbf7d0', '#10b981', '#064e3b'],
          ['plain', '#f1f5f9', '#94a3b8', '#334155'],
        ] as const
      ).map(([k, a, b, c]) => (
        <radialGradient key={k} id={`${id}-bead-${k}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={a} />
          <stop offset="0.45" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </radialGradient>
      ))}
    </defs>
  );
}
export type BeadKind = 'ext' | 'person' | 'plain';
export function Bead({ id, x, y, r = 18, kind, opacity = 1, glow = 0 }: { id: string; x: number; y: number; r?: number; kind: BeadKind; opacity?: number; glow?: number }) {
  if (opacity <= 0.002) return null;
  const c = kind === 'ext' ? VIOLET : kind === 'person' ? GREEN : '#cbd5e1';
  return (
    <g opacity={opacity}>
      {glow > 0 && <circle cx={x} cy={y} r={r * 1.9} fill={c} opacity={0.16 * glow} />}
      <circle cx={x} cy={y + r * 0.18} r={r} fill="#000" opacity={0.25} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-bead-${kind})`} />
      <ellipse cx={x - r * 0.3} cy={y - r * 0.38} rx={r * 0.32} ry={r * 0.18} fill="#fff" opacity={0.55} />
    </g>
  );
}

/** a toggle switch; `on` 0..1 */
export function Toggle({ x, y, on, opacity = 1, w = 76, color = TEALK }: { x: number; y: number; on: number; opacity?: number; w?: number; color?: string }) {
  if (opacity <= 0.002) return null;
  const h = w * 0.5;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#1e293b" stroke="#64748b" strokeWidth={1.5} />
      <rect x={x} y={y - h / 2} width={w} height={h} rx={h / 2} fill={color} opacity={on} />
      <circle cx={x + h / 2 + (w - h) * on} cy={y} r={h * 0.38} fill="#f8fafc" />
    </g>
  );
}

/** a thick diagonal "no" stroke through a square of size s centred at x, y */
export function Strike({ x, y, s, p = 1, color = ROSE }: { x: number; y: number; s: number; p?: number; color?: string }) {
  if (p <= 0) return null;
  const a = s * 0.5;
  return (
    <line
      x1={x - a}
      y1={y - a}
      x2={x - a + 2 * a * p}
      y2={y - a + 2 * a * p}
      stroke={color}
      strokeWidth={Math.max(4, s * 0.08)}
      strokeLinecap="round"
    />
  );
}

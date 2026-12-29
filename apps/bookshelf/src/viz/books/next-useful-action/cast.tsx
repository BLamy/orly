// The Next Useful Action: the recurring cast. The made-up Profile page (a slate card), the work ribbon (hatched grey
// pauses, solid sky actions), the menu tiles A to D, the 66 violet score dots, the dashed violet suggestion halo and the
// solid white focus ring, the green tick, the red cross and the amber "not yet" box, and the small helpers every chapter
// uses to place words and time things.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const INK = '#e6edf6';
export const SOFT = '#c3cedd';
export const DIM = '#8da2be';
export const SKY = '#38bdf8'; // actions, the hero
export const SKY_DEEP = '#0c4a6e';
export const PAUSE = '#64748b'; // pauses
export const VIOLET = '#a78bfa'; // the model's choice, score dots, the suggestion
export const GOOD = '#34d399';
export const BAD = '#f87171';
export const AMBER = '#fbbf24';
export const CARD = '#1e293b';
export const CARD_EDGE = '#475569';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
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

// ── text ───────────────────────────────────────────────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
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
      opacity={opacity}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      paintOrder="stroke"
      stroke="rgba(5,8,14,0.75)"
      strokeWidth={size * 0.16}
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

/** A soft glow made of layered translucent circles. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {[1, 0.72, 0.48, 0.28].map((k) => (
        <circle key={k} cx={x} cy={y} r={r * k} fill={color} opacity={0.09} />
      ))}
    </g>
  );
}

// ── the Profile page (made-up) ─────────────────────────────────────────────
export const PAGE_W = 400;
/** where a field's value starts, after its label */
const VALUE_X = 176;
export const PAGE_H = 250;
export type Ctrl = 'menu' | 'name' | 'email' | 'save' | 'signout';
/** control rectangles in page units: x, y, w, h */
export const CTRL: Record<Ctrl, [number, number, number, number]> = {
  menu: [256, 18, 124, 38],
  name: [22, 74, 356, 46],
  email: [22, 132, 356, 46],
  save: [22, 192, 106, 42],
  signout: [270, 196, 110, 34],
};
export interface Place {
  x: number;
  y: number;
  s: number;
}
/** the centre of a control (or a point on it, ax/ay in 0..1) in stage units */
export function ctrlAt(id: Ctrl, p: Place, ax = 0.5, ay = 0.5): [number, number] {
  const [x, y, w, h] = CTRL[id];
  return [p.x + (x + w * ax) * p.s, p.y + (y + h * ay) * p.s];
}
export function ctrlRect(id: Ctrl, p: Place): [number, number, number, number] {
  const [x, y, w, h] = CTRL[id];
  return [p.x + x * p.s, p.y + y * p.s, w * p.s, h * p.s];
}

export function ProfilePage({
  uid,
  p,
  opacity = 1,
  typed = '',
  caret = 0,
  saveOn = 0,
  glow = {},
  gone = {},
  cover = 0,
  scan = -1,
  stamp,
}: {
  uid: string;
  p: Place;
  opacity?: number;
  /** what is in the Display name field */
  typed?: string;
  /** caret visibility 0..1 */
  caret?: number;
  /** Save enabled 0..1 */
  saveOn?: number;
  /** a sky glow around a control, 0..1 */
  glow?: Partial<Record<Ctrl, number>>;
  /** a control taken away (0 = there, 1 = gone) */
  gone?: Partial<Record<Ctrl, number>>;
  /** a pop-up covering the Display name field, 0..1 */
  cover?: number;
  /** a scan line, 0..1 from top to bottom, <0 = none */
  scan?: number;
  /** a small word in the title bar */
  stamp?: string;
}) {
  if (opacity <= 0.01) return null;
  const g = (id: Ctrl) => glow[id] ?? 0;
  const there = (id: Ctrl) => 1 - (gone[id] ?? 0);
  const field = (id: 'name' | 'email', word: string, value: string) => {
    const [x, y, w, h] = CTRL[id];
    const a = there(id);
    if (a <= 0.01) return null;
    return (
      <g opacity={a}>
        <rect x={x} y={y} width={w} height={h} rx={9} fill="#0f172a" stroke={mix(CARD_EDGE, SKY, g(id))} strokeWidth={2 + g(id) * 1.5} />
        <text x={x + 16} y={y + h / 2 + 7} fontSize={20} fill="#94a3b8" fontFamily={ui}>
          {word}
        </text>
        {value ? (
          <text x={x + VALUE_X} y={y + h / 2 + 8} fontSize={22} fill={INK} fontWeight={700} fontFamily={ui}>
            {value}
          </text>
        ) : null}
      </g>
    );
  };
  const caretX = CTRL.name[0] + VALUE_X + typed.length * 13 + 2;
  return (
    <g transform={`translate(${p.x},${p.y}) scale(${p.s})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#273449" />
          <stop offset="1" stopColor="#182131" />
        </linearGradient>
        <clipPath id={`${uid}-cardclip`}>
          <rect x={0} y={0} width={PAGE_W} height={PAGE_H} rx={18} />
        </clipPath>
      </defs>
      <rect x={6} y={10} width={PAGE_W} height={PAGE_H} rx={18} fill="#000" opacity={0.35} />
      <rect x={0} y={0} width={PAGE_W} height={PAGE_H} rx={18} fill={`url(#${uid}-card)`} stroke="#5b6b84" strokeWidth={1.5} />
      <rect x={1} y={1} width={PAGE_W - 2} height={2} rx={1} fill="#ffffff" opacity={0.18} />
      {/* the avatar */}
      <circle cx={40} cy={37} r={19} fill="#334155" stroke="#64748b" strokeWidth={1.5} />
      <circle cx={40} cy={31} r={7} fill="#94a3b8" />
      <path d="M 27 50 Q 40 36 53 50" fill="#94a3b8" />
      {stamp ? (
        <text x={72} y={44} fontSize={18} fill={DIM} fontFamily={mono}>
          {stamp}
        </text>
      ) : null}
      {/* Profile menu */}
      {(() => {
        const [x, y, w, h] = CTRL.menu;
        return (
          <g opacity={there('menu')}>
            <rect x={x} y={y} width={w} height={h} rx={10} fill={mix('#334155', SKY_DEEP, g('menu'))} stroke={mix('#55657e', SKY, g('menu'))} strokeWidth={1.5 + g('menu') * 1.5} />
            <text x={x + w / 2} y={y + h / 2 + 7} fontSize={20} fill={INK} textAnchor="middle" fontFamily={ui} fontWeight={600}>
              Profile ▾
            </text>
          </g>
        );
      })()}
      {field('name', 'Display name', typed)}
      {caret > 0.01 && there('name') > 0.5 ? (
        <rect x={caretX} y={CTRL.name[1] + 11} width={2.5} height={24} fill={INK} opacity={caret} />
      ) : null}
      {field('email', 'Email', '')}
      {/* Save */}
      {(() => {
        const [x, y, w, h] = CTRL.save;
        const on = clamp01(saveOn);
        return (
          <g opacity={there('save')}>
            <rect x={x} y={y} width={w} height={h} rx={10} fill={mix('#2b3546', SKY, on)} stroke={mix('#3d4a5e', '#bae6fd', on)} strokeWidth={1.5} opacity={1} />
            <text x={x + w / 2} y={y + h / 2 + 7} fontSize={20} fill={mix('#6b7a90', '#04263a', on)} textAnchor="middle" fontFamily={ui} fontWeight={700}>
              Save
            </text>
          </g>
        );
      })()}
      {/* Sign out */}
      {(() => {
        const [x, y, w, h] = CTRL.signout;
        return (
          <g opacity={there('signout')}>
            {g('signout') > 0.01 ? (
              <rect x={x} y={y} width={w} height={h} rx={8} fill="none" stroke={SKY} strokeWidth={2.5} opacity={g('signout')} />
            ) : null}
            <text x={x + w - 12} y={y + h / 2 + 7} fontSize={20} fill="#93c5fd" textAnchor="end" fontFamily={ui} fontWeight={600} textDecoration="underline">
              Sign out
            </text>
          </g>
        );
      })()}
      {/* a pop-up over the field */}
      {cover > 0.01 ? (
        <g opacity={cover} transform={`translate(0 ${(1 - cover) * 12})`}>
          <rect x={60} y={58} width={300} height={96} rx={12} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
          <text x={210} y={100} fontSize={22} fill={INK} textAnchor="middle" fontFamily={ui} fontWeight={700}>
            Cookies?
          </text>
          <rect x={160} y={114} width={100} height={28} rx={8} fill="#64748b" />
          <text x={210} y={134} fontSize={18} fill={INK} textAnchor="middle" fontFamily={ui}>
            OK
          </text>
        </g>
      ) : null}
      {scan >= 0 && scan <= 1 ? (
        <g clipPath={`url(#${uid}-cardclip)`}>
          <rect x={0} y={scan * PAGE_H - 40} width={PAGE_W} height={40} fill={SKY} opacity={0.12} />
          <rect x={0} y={scan * PAGE_H - 2} width={PAGE_W} height={3} fill={SKY} opacity={0.9} />
        </g>
      ) : null}
    </g>
  );
}

// ── the work ribbon ────────────────────────────────────────────────────────
export const SEGS = [
  { kind: 'pause', w: 1.4, label: 'pause' },
  { kind: 'act', w: 1, label: 'open' },
  { kind: 'pause', w: 1.4, label: 'pause' },
  { kind: 'act', w: 1, label: 'focus' },
  { kind: 'act', w: 1, label: 'type' },
  { kind: 'pause', w: 1.4, label: 'pause' },
  { kind: 'act', w: 1, label: 'save' },
] as const;
export const RIBBON_UNITS = SEGS.reduce((a, s) => a + s.w, 0); // 8.2
/** left edge of each segment, in units */
export const SEG_AT = SEGS.map((_, i) => SEGS.slice(0, i).reduce((a, s) => a + s.w, 0));

export function HatchDefs({ uid, phase = 0, color = PAUSE }: { uid: string; phase?: number; color?: string }) {
  return (
    <defs>
      <pattern id={`${uid}-hatch`} width={14} height={14} patternUnits="userSpaceOnUse" patternTransform={`translate(${phase % 14} 0) rotate(45)`}>
        <rect width={14} height={14} fill={mix('#1b2433', color, 0.35)} />
        <rect width={5} height={14} fill={color} opacity={0.75} />
      </pattern>
      <linearGradient id={`${uid}-act`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7dd3fc" />
        <stop offset="0.5" stopColor={SKY} />
        <stop offset="1" stopColor="#0284c7" />
      </linearGradient>
    </defs>
  );
}

export interface Seg {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** where each segment sits in an ordinary ribbon, `grow[i]` 0..1 drawn from its left edge */
export function ribbonRects(x: number, y: number, w: number, h: number, grow: number[]): Seg[] {
  const u = w / RIBBON_UNITS;
  return SEGS.map((sg, i) => ({ x: x + SEG_AT[i] * u, y, w: sg.w * u * clamp01(grow[i] ?? 0), h }));
}

/**
 * The ribbon, from one rectangle per segment. Pauses are hatched grey, actions solid sky. `lit[i]` brightens a
 * segment. Labels fade with `labels`. The track is drawn only as far as the segments reach.
 */
export function Ribbon({
  uid,
  rects,
  lit = [],
  labels = 1,
  shimmer = -1,
  opacity = 1,
  labelSize = 24,
}: {
  uid: string;
  rects: Seg[];
  lit?: number[];
  labels?: number;
  shimmer?: number;
  opacity?: number;
  labelSize?: number;
}) {
  if (opacity <= 0.01) return null;
  const shown = rects.map((r, i) => ({ ...r, i })).filter((r) => r.w > 0.5);
  if (!shown.length) return null;
  const x0 = shown[0].x;
  const x1 = Math.max(...shown.map((r) => r.x + r.w));
  const yTop = Math.min(...shown.map((r) => r.y));
  const yBot = Math.max(...shown.map((r) => r.y + r.h));
  const base = shown[0];
  const r = Math.min(base.h / 2, 22);
  // the outline: a rounded shape that follows each segment's own height
  const outline = (() => {
    let d = '';
    shown.forEach((sg, k) => {
      const rr = k === 0 ? r : 0;
      if (k === 0) d += `M ${sg.x + rr} ${sg.y} `;
      else d += `L ${sg.x} ${sg.y} `;
      d += `L ${sg.x + sg.w - (k === shown.length - 1 ? r : 0)} ${sg.y} `;
    });
    const last = shown[shown.length - 1];
    d += `Q ${last.x + last.w} ${last.y} ${last.x + last.w} ${last.y + r} L ${last.x + last.w} ${last.y + last.h - r} Q ${last.x + last.w} ${last.y + last.h} ${last.x + last.w - r} ${last.y + last.h} `;
    for (let k = shown.length - 1; k >= 0; k--) {
      const sg = shown[k];
      d += `L ${sg.x + sg.w} ${sg.y + sg.h} L ${sg.x + (k === 0 ? r : 0)} ${sg.y + sg.h} `;
    }
    d += `Q ${base.x} ${base.y + base.h} ${base.x} ${base.y + base.h - r} L ${base.x} ${base.y + r} Q ${base.x} ${base.y} ${base.x + r} ${base.y} Z`;
    return d;
  })();
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={`${uid}-ribclip`}>
          <path d={outline} />
        </clipPath>
      </defs>
      <path d={outline} fill="#0f1623" />
      <g clipPath={`url(#${uid}-ribclip)`}>
        {shown.map((sg) => {
          const kind = SEGS[sg.i].kind;
          const l = lit[sg.i] ?? 0;
          return kind === 'pause' ? (
            <g key={sg.i}>
              <rect x={sg.x} y={sg.y} width={sg.w} height={sg.h} fill={`url(#${uid}-hatch)`} />
              {l > 0.01 ? <rect x={sg.x} y={sg.y} width={sg.w} height={sg.h} fill="#cbd5e1" opacity={0.2 * l} /> : null}
            </g>
          ) : (
            <g key={sg.i}>
              <rect x={sg.x} y={sg.y} width={sg.w} height={sg.h} fill={`url(#${uid}-act)`} />
              <rect x={sg.x} y={sg.y + 3} width={sg.w} height={Math.min(sg.h * 0.18, 18)} fill="#ffffff" opacity={0.18 + 0.2 * l} />
            </g>
          );
        })}
        {shown.map((sg, k) => (k > 0 ? <rect key={`s${sg.i}`} x={sg.x - 1.5} y={yTop} width={3} height={yBot - yTop} fill="#0a0e1a" opacity={0.85} /> : null))}
        {shimmer >= 0 ? (
          <rect x={x0 + shimmer * (x1 - x0 + 260) - 200} y={yTop} width={120} height={yBot - yTop} fill="#ffffff" opacity={0.07} transform={`skewX(-20)`} />
        ) : null}
      </g>
      <path d={outline} fill="none" stroke="#94a3b8" strokeOpacity={0.4} strokeWidth={1.5} />
      {labels > 0.01
        ? shown.map((sg) => {
            if (sg.w < 80) return null; // labels only once a segment has its room
            const kind = SEGS[sg.i].kind;
            const cx = sg.x + sg.w / 2;
            const cy = sg.y + sg.h / 2 + labelSize * 0.36;
            const a = labels * clamp01((sg.w - 80) / 30);
            return kind === 'pause' ? (
              <Txt key={`l${sg.i}`} x={cx} y={cy} size={labelSize} color="#e2e8f0" italic weight={600} opacity={a}>
                {SEGS[sg.i].label}
              </Txt>
            ) : (
              <Txt key={`l${sg.i}`} x={cx} y={cy} size={labelSize} color="#04263a" font={mono} weight={700} opacity={a}>
                {SEGS[sg.i].label}
              </Txt>
            );
          })
        : null}
    </g>
  );
}

// ── menu tiles ─────────────────────────────────────────────────────────────
export const TILES = [
  { code: 'A', name: 'menu', ctrl: 'menu' as Ctrl },
  { code: 'B', name: 'name', ctrl: 'name' as Ctrl },
  { code: 'C', name: 'email', ctrl: 'email' as Ctrl },
  { code: 'D', name: 'sign out', ctrl: 'signout' as Ctrl },
];

/** A rounded tile with a one-letter code. `chosen` turns it violet; `color` overrides the outline. */
export function Tile({
  x,
  y,
  w,
  h,
  code,
  name,
  chosen = 0,
  glow = 0,
  dark = 0,
  color = SKY,
  dashed = false,
  opacity = 1,
  codeSize,
  nameSize = 20,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  code: string;
  name?: string;
  chosen?: number;
  glow?: number;
  dark?: number;
  color?: string;
  dashed?: boolean;
  opacity?: number;
  codeSize?: number;
  nameSize?: number;
}) {
  if (opacity <= 0.01) return null;
  const edge = mix(color, VIOLET, chosen);
  const cs = codeSize ?? Math.min(h * 0.5, 40);
  const ink = mix(mix(INK, '#ede9fe', chosen), '#475569', dark);
  return (
    <g opacity={opacity}>
      {glow > 0.01 ? <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={18} fill={edge} opacity={0.22 * glow} /> : null}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={12}
        fill={mix(mix('#0f1d2e', '#2e1f5e', chosen), '#0b0f17', dark)}
        stroke={mix(edge, '#334155', dark)}
        strokeWidth={2.5 + glow * 1.5}
        strokeDasharray={dashed ? '9 7' : undefined}
      />
      <text x={x + w / 2} y={name ? y + h * 0.48 : y + h / 2 + cs * 0.36} fontSize={cs} fill={ink} textAnchor="middle" fontFamily={ui} fontWeight={800}>
        {code}
        {name ? (
          <tspan x={x + w / 2} y={y + h * 0.84} fontSize={nameSize} fill={mix(SOFT, '#475569', dark)} fontWeight={600}>
            {name}
          </tspan>
        ) : null}
      </text>
    </g>
  );
}

// ── score dots ─────────────────────────────────────────────────────────────
export const DOTS = 66;
/**
 * Where each of the 66 dots sits when the heaps hold `counts` (one per slot, summing to 66).
 * Dots are dealt in order: the first counts[0] to slot 0, and so on. Heaps grow upward from baseY.
 */
export function heap(counts: number[], slotX: number[], baseY: number, cols = 5, pitch = 19): [number, number][] {
  const out: [number, number][] = [];
  counts.forEach((n, s) => {
    for (let k = 0; k < n; k++) {
      const row = Math.floor(k / cols);
      const col = k % cols;
      const stagger = row % 2 ? pitch / 2 : 0;
      const across = (col - (cols - 1) / 2) * pitch + (cols > 1 ? stagger - pitch / 4 : 0);
      out.push([slotX[s] + across, baseY - row * pitch * 0.9]);
    }
  });
  while (out.length < DOTS) out.push([slotX[0], baseY]);
  return out;
}
/** the top of a heap of n dots */
export const heapTop = (n: number, baseY: number, cols = 5, pitch = 19) => baseY - Math.max(0, Math.ceil(n / cols) - 1) * pitch * 0.9;

/** Move dots from one arrangement to another: each dot leaves in turn and flies on a small arc. */
export function pour(from: [number, number][], to: [number, number][], u: number, lift = 60): [number, number][] {
  return from.map(([x0, y0], i) => {
    const [x1, y1] = to[i];
    if (x0 === x1 && y0 === y1) return [x0, y0];
    const k = ease.move(stag(u, i, DOTS, 14));
    const arc = Math.sin(Math.PI * k) * (lift + Math.abs(x1 - x0) * 0.15);
    return [lerp(x0, x1, k), lerp(y0, y1, k) - arc];
  });
}

export function Dot({ x, y, r = 6, opacity = 1, color = VIOLET }: { x: number; y: number; r?: number; opacity?: number; color?: string }) {
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.9} fill={color} opacity={0.14} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.38} fill="#f5f3ff" opacity={0.7} />
    </g>
  );
}

// ── halo, focus ring, marks ────────────────────────────────────────────────
/** the suggestion: a dashed violet ring, a little bigger than the control */
export function Halo({ x, y, w, h, phase = 0, opacity = 1 }: { x: number; y: number; w: number; h: number; phase?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={16} fill={VIOLET} opacity={0.08} />
      <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={16} fill="none" stroke={VIOLET} strokeWidth={3.5} strokeDasharray="12 9" strokeDashoffset={-phase} />
    </g>
  );
}
/** where keyboard focus really is: a solid white ring hugging the control */
export function FocusRing({ x, y, w, h, opacity = 1 }: { x: number; y: number; w: number; h: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={12} fill="none" stroke="#ffffff" strokeWidth={4} />
      <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={15} fill="none" stroke="#ffffff" strokeWidth={6} opacity={0.12} />
    </g>
  );
}

export function Tick({ x, y, r = 22, u = 1, opacity = 1 }: { x: number; y: number; r?: number; u?: number; opacity?: number }) {
  if (opacity <= 0.01 || u <= 0) return null;
  const len = r * 2.2;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * (0.7 + 0.3 * clamp01(u * 2))} fill="#052e22" stroke={GOOD} strokeWidth={3} />
      <path
        d={`M ${x - r * 0.45} ${y + r * 0.02} L ${x - r * 0.1} ${y + r * 0.36} L ${x + r * 0.5} ${y - r * 0.34}`}
        fill="none"
        stroke={GOOD}
        strokeWidth={r * 0.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - clamp01(u))}
      />
    </g>
  );
}
export function Cross({ x, y, r = 22, u = 1, opacity = 1 }: { x: number; y: number; r?: number; u?: number; opacity?: number }) {
  if (opacity <= 0.01 || u <= 0) return null;
  const a = clamp01(u * 2);
  const b = clamp01(u * 2 - 1);
  const d = r * 0.42;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="#3a0d12" stroke={BAD} strokeWidth={3} strokeDasharray="6 4" />
      <line x1={x - d} y1={y - d} x2={x - d + 2 * d * a} y2={y - d + 2 * d * a} stroke={BAD} strokeWidth={r * 0.2} strokeLinecap="round" />
      {b > 0 ? <line x1={x + d} y1={y - d} x2={x + d - 2 * d * b} y2={y - d + 2 * d * b} stroke={BAD} strokeWidth={r * 0.2} strokeLinecap="round" /> : null}
    </g>
  );
}

/** an amber dashed box: unsure, or not measured yet */
export function NotYet({ x, y, w, h, phase = 0, opacity = 1, children }: { x: number; y: number; w: number; h: number; phase?: number; opacity?: number; children?: ReactNode }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={16} fill={AMBER} opacity={0.06} />
      <rect x={x} y={y} width={w} height={h} rx={16} fill="none" stroke={AMBER} strokeWidth={3} strokeDasharray="14 10" strokeDashoffset={-phase} />
      {children}
    </g>
  );
}

export function Keycap({ x, y, w = 120, h = 70, label, down = 0, opacity = 1 }: { x: number; y: number; w?: number; h?: number; label: string; down?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const d = clamp01(down) * 6;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y + 8} width={w} height={h} rx={12} fill="#0b1220" />
      <rect x={x} y={y + d} width={w} height={h} rx={12} fill={mix('#334155', '#1e293b', down)} stroke="#94a3b8" strokeWidth={2} />
      <rect x={x + 6} y={y + d + 4} width={w - 12} height={h * 0.35} rx={8} fill="#ffffff" opacity={0.06} />
      <text x={x + w / 2} y={y + d + h / 2 + 10} fontSize={28} fill={INK} textAnchor="middle" fontFamily={ui} fontWeight={700}>
        {label}
      </text>
    </g>
  );
}

/** a horizontal curly brace opening downward (over something), from x0 to x1 with its tip at y - depth */
export function BraceOver({ x0, x1, y, depth = 20, u = 1, opacity = 1, color = INK }: { x0: number; x1: number; y: number; depth?: number; u?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01 || u <= 0) return null;
  const m = (x0 + x1) / 2;
  const q = depth / 2;
  const d = `M ${x0} ${y} Q ${x0} ${y - q} ${x0 + q * 2} ${y - q} L ${m - q * 2} ${y - q} Q ${m} ${y - q} ${m} ${y - depth} Q ${m} ${y - q} ${m + q * 2} ${y - q} L ${x1 - q * 2} ${y - q} Q ${x1} ${y - q} ${x1} ${y}`;
  const len = (x1 - x0) * 1.1 + depth * 4;
  return (
    <path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" opacity={opacity} strokeDasharray={len} strokeDashoffset={len * (1 - clamp01(u))} />
  );
}

/** the tag that says a thing is invented */
export function ExampleTag({ x, y, children = 'an example', opacity = 1, anchor = 'start', size = 21 }: { x: number; y: number; children?: ReactNode; opacity?: number; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  return (
    <Txt x={x} y={y} size={size} color={DIM} weight={500} italic anchor={anchor} opacity={opacity}>
      {children}
    </Txt>
  );
}

// ── the tray: tiles on a glass shelf, with their heaps of dots ─────────────
export const TRAY = {
  tileW: 120,
  tileH: 104,
  tileY: 372,
  baseY: 350,
  slots4: [660, 800, 940, 1080],
  slots5: [590, 730, 870, 1010, 1150],
  centred5: [360, 500, 640, 780, 920],
};
export const PROMISE = [6, 42, 5, 6, 7];

export function Shelf({ x0, x1, y, uid, opacity = 1 }: { x0: number; x1: number; y: number; uid: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${uid}-shelf`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7dd3fc" stopOpacity={0.35} />
          <stop offset="1" stopColor="#0c4a6e" stopOpacity={0.05} />
        </linearGradient>
      </defs>
      <ellipse cx={(x0 + x1) / 2} cy={y + 8} rx={(x1 - x0) / 2 + 20} ry={16} fill={SKY} opacity={0.06} />
      <rect x={x0} y={y} width={x1 - x0} height={12} rx={6} fill={`url(#${uid}-shelf)`} />
      <rect x={x0 + 10} y={y} width={x1 - x0 - 20} height={1.5} fill="#e0f2fe" opacity={0.5} />
    </g>
  );
}

/** A resting tray: four tiles (and the unsure tile), each with its heap of the 66 dots and its count. */
export function Tray({
  uid,
  slots,
  counts,
  opacity = 1,
  chosenB = 1,
  showCounts = 1,
  dotPhase = 0,
}: {
  uid: string;
  slots: number[];
  counts: number[];
  opacity?: number;
  chosenB?: number;
  showCounts?: number;
  dotPhase?: number;
}) {
  if (opacity <= 0.01) return null;
  const pos = heap(counts, slots, TRAY.baseY);
  return (
    <g opacity={opacity}>
      <Shelf uid={uid} x0={slots[0] - 80} x1={slots[slots.length - 1] + 80} y={TRAY.tileY + TRAY.tileH + 8} />
      {TILES.map((t, i) => (
        <Tile key={t.code} x={slots[i] - TRAY.tileW / 2} y={TRAY.tileY} w={TRAY.tileW} h={TRAY.tileH} code={t.code} name={t.name} codeSize={38} chosen={t.code === 'B' ? chosenB : 0} />
      ))}
      {counts.length > 4 ? (
        <NotYet x={slots[4] - TRAY.tileW / 2} y={TRAY.tileY} w={TRAY.tileW} h={TRAY.tileH} phase={dotPhase * 12}>
          <UnsureText x={slots[4]} y={TRAY.tileY} />
        </NotYet>
      ) : null}
      {pos.map(([x, y], i) => (
        <Dot key={i} x={x + Math.sin(dotPhase * 1.3 + i * 1.7) * 1.2} y={y + Math.cos(dotPhase * 1.1 + i * 2.3) * 1.2} r={7.5} />
      ))}
      {showCounts > 0.01
        ? counts.map((n, k) => (
            <Txt key={k} x={slots[k]} y={heapTop(n, TRAY.baseY) - 24} size={30} weight={800} color={k === 4 ? AMBER : '#ede9fe'} opacity={showCounts}>
              {String(n)}
            </Txt>
          ))
        : null}
    </g>
  );
}

/** the words inside the unsure tile, as one label */
export function UnsureText({ x, y }: { x: number; y: number }) {
  return (
    <text x={x} y={y + 50} fontSize={38} fontWeight={800} textAnchor="middle" fill={AMBER} fontFamily={ui}>
      ?
      <tspan x={x} y={y + 86} fontSize={20} fontWeight={600} fill={SOFT}>
        unsure
      </tspan>
    </text>
  );
}

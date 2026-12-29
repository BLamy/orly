// Vercel Emulate — the recurring cast: the robot browser, your app, the real provider's grey tower, the emulator's
// amber tower, octocat, the code ticket, the token key and the session cookie. Same shape and colour in every chapter.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, ease } from '../../core';
import type { ChannelRef, SceneState, Timeline } from '../../core';

type Ease = (u: number) => number;

// ───────────────────────── palette ─────────────────────────
export const INK = colors.TEXT;
export const INK_HEX = '#e6edf6';
export const DIM = '#9fb0c8';
export const FAINT = '#56627a';
export const BROWSER = '#3b82f6';
export const BROWSER_LT = '#8cb8ff';
export const APP = '#2f9e6f';
export const APP_LT = '#5fd3a0';
export const REAL = '#64748b';
export const REAL_LT = '#a7b4c8';
export const EMU = '#c79100';
export const EMU_LT = '#f3c24a';
export const OCTO = '#e05d44';
export const OCTO_LT = '#ff8f78';
export const CODE = '#8b5cf6';
export const CODE_LT = '#c4b0ff';
export const TOKEN = '#d946ef';
export const TOKEN_LT = '#f0a6fb';
export const COOKIE = '#a16207';
export const COOKIE_LT = '#e2a65a';
export const BAD = '#fb4f6b';
export const GOOD = '#34d399';
export const OTHER = '#94a3b8';
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── math ─────────────────────────
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
/** slow sine in 0..1, period p seconds */
export const wave = (t: number, p: number, ph = 0) => 0.5 + 0.5 * Math.sin(((t + ph) / p) * Math.PI * 2);
/** progress of item i of n riding on one channel p (0..1) */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp(p * (n + spread) - i, 0, 1);
/** quadratic bezier point */
export const qbez = (a: [number, number], c: [number, number], b: [number, number], u: number): [number, number] => {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
};
/** rough text width */
export const textW = (s: string, size: number, mono = false) => s.length * size * (mono ? 0.6 : 0.56);

// ───────────────────────── cues ─────────────────────────
/** Named number channels, so a chapter reads as a list of cues. */
export class Cues {
  private map = new Map<string, ChannelRef<number>>();
  constructor(readonly tl: Timeline) {}
  ch(name: string, init = 0): ChannelRef<number> {
    let c = this.map.get(name);
    if (!c) {
      c = this.tl.channel<number>(name, init);
      this.map.set(name, c);
    }
    return c;
  }
  to(name: string, v: number, at: number, dur = 0.6, e: Ease = ease.enter): number {
    return this.tl.tween(this.ch(name), v, { at, dur, ease: e });
  }
  in(name: string, at: number, dur = 0.6, e: Ease = ease.enter): number {
    return this.to(name, 1, at, dur, e);
  }
  out(name: string, at: number, dur = 0.5, e: Ease = ease.move): number {
    return this.to(name, 0, at, dur, e);
  }
  move(name: string, v: number, at: number, dur = 1): number {
    return this.to(name, v, at, dur, ease.move);
  }
  set(name: string, v: number, at: number): number {
    return this.tl.set(this.ch(name), v, at);
  }
  reader(s: SceneState): (name: string) => number {
    return (name: string) => {
      const c = this.map.get(name);
      if (!c) throw new Error(`no cue "${name}"`);
      return s.get(c);
    };
  }
}

// ───────────────────────── text ─────────────────────────
export function T({
  x,
  y,
  size = 28,
  color = INK,
  weight = 600,
  anchor = 'middle',
  o = 1,
  mono = false,
  children,
  strike = 0,
  halo = false,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  o?: number;
  mono?: boolean;
  children: ReactNode;
  /** 0..1, a line drawn through the text */
  strike?: number;
  halo?: boolean;
}) {
  if (o <= 0.001) return null;
  const s = typeof children === 'string' ? children : '';
  const w = textW(s, size, mono);
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return (
    <g opacity={o}>
      <text
        x={x}
        y={y}
        fontSize={size}
        fontFamily={mono ? MONO : UI}
        fontWeight={weight}
        fill={color}
        textAnchor={anchor}
        stroke={halo ? '#0a0e1a' : undefined}
        strokeWidth={halo ? 6 : undefined}
        strokeOpacity={halo ? 0.85 : undefined}
        paintOrder={halo ? 'stroke' : undefined}
        strokeLinejoin="round"
      >
        {children}
      </text>
      {strike > 0 && s && (
        <line x1={x0 - 6} y1={y - size * 0.32} x2={x0 - 6 + (w + 12) * strike} y2={y - size * 0.32} stroke={BAD} strokeWidth={Math.max(3, size * 0.12)} strokeLinecap="round" />
      )}
    </g>
  );
}

/** A rounded label: tinted fill, coloured rim. */
export function Tag({
  x,
  y,
  text,
  color = DIM,
  size = 24,
  o = 1,
  mono = false,
  textColor,
  anchor = 'middle',
  strike = 0,
  solid = false,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  o?: number;
  mono?: boolean;
  textColor?: string;
  anchor?: 'start' | 'middle' | 'end';
  strike?: number;
  solid?: boolean;
}) {
  if (o <= 0.001) return null;
  const w = textW(text, size, mono) + size * 1.1;
  const h = size * 1.6;
  const cx = anchor === 'start' ? x + w / 2 : anchor === 'end' ? x - w / 2 : x;
  return (
    <g opacity={o}>
      <rect x={cx - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={color} fillOpacity={solid ? 0.9 : 0.16} stroke={color} strokeWidth={2.5} />
      <T x={cx} y={y + size * 0.35} size={size} mono={mono} color={textColor ?? (solid ? '#0b1020' : INK)} weight={650} strike={strike}>
        {text}
      </T>
    </g>
  );
}

// ───────────────────────── defs ─────────────────────────
/** Put once in each chapter's <defs>; `id` like vercel-emulate-1. */
export function CastDefs({ id }: { id: string }) {
  const tower = (k: string, hi: string, mid: string, lo: string) => (
    <linearGradient id={`${id}-tw-${k}`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor={hi} />
      <stop offset="0.55" stopColor={mid} />
      <stop offset="1" stopColor={lo} />
    </linearGradient>
  );
  const glow = (k: string, c: string, a = 0.5) => (
    <radialGradient id={`${id}-glow-${k}`} cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor={c} stopOpacity={a} />
      <stop offset="0.5" stopColor={c} stopOpacity={a * 0.3} />
      <stop offset="1" stopColor={c} stopOpacity="0" />
    </radialGradient>
  );
  return (
    <>
      {tower('real', '#7d8ba1', '#4d5a6e', '#2c3545')}
      {tower('emu', '#e9b02a', '#a87a06', '#5e4304')}
      {tower('app', '#3fbf86', '#237a55', '#134a33')}
      <linearGradient id={`${id}-side-real`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#262e3c" />
        <stop offset="1" stopColor="#1a202b" />
      </linearGradient>
      <linearGradient id={`${id}-side-emu`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4d3703" />
        <stop offset="1" stopColor="#332402" />
      </linearGradient>
      <linearGradient id={`${id}-browser`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5b9bff" />
        <stop offset="1" stopColor="#1f4fae" />
      </linearGradient>
      <linearGradient id={`${id}-screen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#152036" />
        <stop offset="1" stopColor="#0c1322" />
      </linearGradient>
      <linearGradient id={`${id}-road`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a3346" />
        <stop offset="1" stopColor="#141a26" />
      </linearGradient>
      <radialGradient id={`${id}-octo`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ff9a82" />
        <stop offset="0.6" stopColor={OCTO} />
        <stop offset="1" stopColor="#9c3221" />
      </radialGradient>
      <radialGradient id={`${id}-other`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#cbd5e1" />
        <stop offset="0.6" stopColor="#7c8aa0" />
        <stop offset="1" stopColor="#3f4a5c" />
      </radialGradient>
      <radialGradient id={`${id}-cookie`} cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#f0bf72" />
        <stop offset="0.7" stopColor="#c98a35" />
        <stop offset="1" stopColor={COOKIE} />
      </radialGradient>
      <linearGradient id={`${id}-token`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ee7cfb" />
        <stop offset="1" stopColor="#a21caf" />
      </linearGradient>
      {glow('emu', EMU_LT, 0.55)}
      {glow('real', REAL_LT, 0.35)}
      {glow('app', APP_LT, 0.5)}
      {glow('browser', BROWSER_LT, 0.5)}
      {glow('octo', OCTO_LT, 0.6)}
      {glow('good', GOOD, 0.55)}
      {glow('bad', BAD, 0.55)}
      {glow('token', TOKEN_LT, 0.6)}
      {glow('code', CODE_LT, 0.6)}
      {glow('cookie', COOKIE_LT, 0.6)}
      <radialGradient id={`${id}-vignette`} cx="0.5" cy="0.45" r="0.75">
        <stop offset="0.55" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.35" />
      </radialGradient>
    </>
  );
}

/** A soft glow disc. */
export function Glow({ id, k, x, y, r, o = 1, ry }: { id: string; k: string; x: number; y: number; r: number; o?: number; ry?: number }) {
  if (o <= 0.001) return null;
  return <ellipse cx={x} cy={y} rx={r} ry={ry ?? r} fill={`url(#${id}-glow-${k})`} opacity={o} />;
}

// ───────────────────────── backdrop ─────────────────────────
export type Mote = [number, number, number, number];
export function makeMotes(rand: () => number, n = 44): Mote[] {
  return Array.from({ length: n }, () => [40 + rand() * 1200, 40 + rand() * 640, 0.8 + rand() * 1.8, 0.3 + rand() * 0.9]);
}
/** Slow drifting specks: the life under every frame. */
export function Motes({ pts, t, o = 1, tint = '#9fb0c8' }: { pts: Mote[]; t: number; o?: number; tint?: string }) {
  return (
    <g opacity={o}>
      {pts.map(([x, y, r, sp], i) => {
        const yy = ((((y - t * sp * 6) % 680) + 680) % 680) + 20;
        const xx = x + Math.sin(t * 0.21 + i) * 14;
        return <circle key={i} cx={xx} cy={yy} r={r} fill={tint} opacity={0.12 + 0.22 * wave(t, 5 + (i % 7), i)} />;
      })}
    </g>
  );
}

// ───────────────────────── tower ─────────────────────────
export interface TowerGeo {
  x: number;
  y: number;
  w: number;
  h: number;
  /** the front face, where doors or a page go */
  face: { x: number; y: number; w: number; h: number };
  crownY: number;
}
export function towerGeo(cx: number, base: number, w: number, h: number): TowerGeo {
  const x = cx - w / 2;
  const y = base - h;
  return { x, y, w, h, crownY: y + 34, face: { x: x + 22, y: y + 78, w: w - 44, h: h - 100 } };
}

/** The provider tower. kind 'real' is slate with a padlock; 'emu' is amber with its host on the crown. */
export function Tower({
  id,
  g,
  kind,
  o = 1,
  sign,
  lit = 0,
  t = 0,
  children,
}: {
  id: string;
  g: TowerGeo;
  kind: 'real' | 'emu';
  o?: number;
  sign: string;
  /** 0..1 extra glow */
  lit?: number;
  t?: number;
  children?: ReactNode;
}) {
  if (o <= 0.001) return null;
  const { x, y, w, h } = g;
  const d = 16; // depth of the side face
  const rim = kind === 'real' ? REAL_LT : EMU_LT;
  const signW = Math.min(w - 24, textW(sign, 24, true) + 30);
  return (
    <g opacity={o}>
      <Glow id={id} k={kind} x={x + w / 2} y={y + h * 0.55} r={w * 1.1} ry={h * 0.7} o={0.35 + 0.5 * lit} />
      <ellipse cx={x + w / 2 + d / 2} cy={y + h + 4} rx={w * 0.62} ry={12} fill="#000" opacity={0.35} />
      {/* side face for thickness */}
      <path d={`M${x + w},${y + 26} l${d},${-10} V${y + h - 8} l${-d},${8} Z`} fill={`url(#${id}-side-${kind})`} />
      {/* body */}
      <path
        d={`M${x},${y + h} V${y + 30} Q${x},${y + 10} ${x + 20},${y + 10} H${x + w - 20} Q${x + w},${y + 10} ${x + w},${y + 30} V${y + h} Z`}
        fill={`url(#${id}-tw-${kind})`}
        stroke={rim}
        strokeOpacity={0.55 + 0.4 * lit}
        strokeWidth={3}
      />
      {/* window texture */}
      {Array.from({ length: Math.floor((h - 110) / 26) }, (_, r) =>
        [0, 1].map((cI) => (
          <rect
            key={`${r}-${cI}`}
            x={cI === 0 ? x + 8 : x + w - 14}
            y={y + 88 + r * 26}
            width={6}
            height={12}
            rx={2}
            fill={rim}
            opacity={0.16 + 0.22 * wave(t, 3.7, r * 0.7 + cI * 1.9)}
          />
        )),
      )}
      {/* crown sign */}
      <rect x={x + w / 2 - signW / 2} y={y + 22} width={signW} height={38} rx={10} fill="#0b1020" fillOpacity={0.55} stroke={rim} strokeOpacity={0.7} strokeWidth={2} />
      <T x={x + w / 2 + (kind === 'real' ? 12 : 0)} y={y + 49} size={24} mono weight={700} color={kind === 'real' ? '#e2e8f0' : '#ffe3a3'}>
        {sign}
      </T>
      {kind === 'real' && <Padlock x={x + w / 2 - signW / 2 + 22} y={y + 41} s={0.8} color="#e2e8f0" />}
      {children}
    </g>
  );
}

export function Padlock({ x, y, s = 1, color = REAL_LT, o = 1 }: { x: number; y: number; s?: number; color?: string; o?: number }) {
  if (o <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <path d="M-8,-2 V-9 A8,8 0 0 1 8,-9 V-2" fill="none" stroke={color} strokeWidth={3.5} />
      <rect x={-12} y={-3} width={24} height={18} rx={4} fill={color} />
      <circle cx={0} cy={5} r={2.6} fill="#1e2533" />
    </g>
  );
}

// ───────────────────────── your app ─────────────────────────
/** The green box, 'your app', with its host underneath. `screen` 0..1 lights the dashboard. */
export function AppBox({
  id,
  x,
  y,
  w = 230,
  h = 190,
  o = 1,
  dim = 0,
  dotted = 0,
  screen = 0,
  host = 'localhost:3000',
  hostLit = 0,
  title = 'your app',
  screenLabel = 1,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  o?: number;
  dim?: number;
  dotted?: number;
  screen?: number;
  host?: string;
  hostLit?: number;
  title?: string;
  screenLabel?: number;
  children?: ReactNode;
}) {
  if (o <= 0.001) return null;
  const d = 14;
  return (
    <g opacity={o * (1 - 0.45 * dim)}>
      <Glow id={id} k="app" x={x + w / 2} y={y + h / 2} r={w * 0.95} ry={h * 0.9} o={0.25 + 0.6 * screen} />
      <path d={`M${x + w},${y + 12} l${d},${-9} V${y + h - 6} l${-d},${6} Z`} fill="#0f3a28" />
      <rect x={x} y={y} width={w} height={h} rx={18} fill={`url(#${id}-tw-app)`} stroke={APP_LT} strokeWidth={3} strokeDasharray={dotted > 0.5 ? '4 9' : undefined} strokeOpacity={0.9} />
      <T x={x + w / 2} y={y + 42} size={30} weight={750} color="#eafff5">
        {title}
      </T>
      {/* the dashboard screen inside */}
      <rect x={x + 18} y={y + 60} width={w - 36} height={h - 80} rx={10} fill="#0a2618" stroke={APP_LT} strokeOpacity={0.35 + 0.65 * screen} strokeWidth={2} />
      {screen > 0.01 && (
        <g opacity={screen}>
          <rect x={x + 18} y={y + 60} width={w - 36} height={h - 80} rx={10} fill={APP_LT} opacity={0.18} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={x + 34} y={y + 104 + i * 18} width={(w - 68) * [0.9, 0.6, 0.75][i]} height={9} rx={4.5} fill="#bff5dc" opacity={0.75} />
          ))}
        </g>
      )}
      <T x={x + w / 2} y={y + 88} size={24} weight={700} color={mix('#7fbf9f', '#eafff5', screen)} o={screenLabel}>
        dashboard
      </T>
      {children}
      {host && (
        <T x={x + w / 2} y={y + h + 34} size={24} mono weight={600} color={mix(DIM, APP_LT, hostLit)}>
          {host}
        </T>
      )}
    </g>
  );
}

// ───────────────────────── the browser ─────────────────────────
export const CAR_W = 156;
export const CAR_H = 104;
/** The test's browser: a window with a robot head in its title bar, on two wheels. (x, y) is the middle of the road
 *  contact; it stands above it. `spin` turns the wheels. */
export function Browser({
  id,
  x,
  y,
  s = 1,
  o = 1,
  spin = 0,
  flag = 0,
  tint = BROWSER,
  screen,
  roof,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  o?: number;
  spin?: number;
  flag?: number;
  tint?: string;
  screen?: ReactNode;
  roof?: ReactNode;
}) {
  if (o <= 0.001) return null;
  const w = CAR_W;
  const h = CAR_H;
  const top = -h - 16;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <ellipse cx={0} cy={2} rx={w * 0.55} ry={7} fill="#000" opacity={0.4} />
      <rect x={-w / 2} y={top} width={w} height={h} rx={14} fill={tint === BROWSER ? `url(#${id}-browser)` : tint} stroke={BROWSER_LT} strokeWidth={2.5} />
      <rect x={-w / 2 + 8} y={top + 30} width={w - 16} height={h - 38} rx={7} fill={`url(#${id}-screen)`} />
      {/* robot head in the title bar */}
      <g transform={`translate(${-w / 2 + 22},${top + 15})`}>
        <line x1={0} y1={-9} x2={0} y2={-14} stroke="#e6f0ff" strokeWidth={2} />
        <circle cx={0} cy={-15} r={2.5} fill="#e6f0ff" />
        <rect x={-10} y={-9} width={20} height={17} rx={5} fill="#e6f0ff" />
        <circle cx={-4} cy={-1} r={2.4} fill={BROWSER} />
        <circle cx={4} cy={-1} r={2.4} fill={BROWSER} />
      </g>
      <rect x={-w / 2 + 40} y={top + 8} width={w - 50} height={15} rx={7.5} fill="#0b1630" opacity={0.55} />
      {screen ?? (
        <g opacity={0.6}>
          <rect x={-w / 2 + 20} y={top + 44} width={w * 0.5} height={8} rx={4} fill={BROWSER_LT} />
          <rect x={-w / 2 + 20} y={top + 60} width={w * 0.66} height={8} rx={4} fill={BROWSER_LT} opacity={0.6} />
          <rect x={-w / 2 + 20} y={top + 76} width={w * 0.4} height={8} rx={4} fill={BROWSER_LT} opacity={0.6} />
        </g>
      )}
      {/* wheels */}
      {[-w * 0.3, w * 0.3].map((wx) => (
        <g key={wx} transform={`translate(${wx},${-8}) rotate(${spin * 360})`}>
          <circle r={11} fill="#0d1424" stroke={BROWSER_LT} strokeWidth={3} />
          <line x1={-7} y1={0} x2={7} y2={0} stroke={BROWSER_LT} strokeWidth={2} />
          <line x1={0} y1={-7} x2={0} y2={7} stroke={BROWSER_LT} strokeWidth={2} />
        </g>
      ))}
      {/* the 'test' flag on the robot */}
      {flag > 0.01 && (
        <g transform={`translate(${-w / 2 + 22},${top - 2})`} opacity={flag}>
          <line x1={0} y1={0} x2={0} y2={-54 * flag} stroke="#e6f0ff" strokeWidth={3} strokeLinecap="round" />
          <path d={`M0,${-54 * flag} h62 l-10,13 l10,13 h-62 Z`} fill={BROWSER_LT} />
          <T x={26} y={-54 * flag + 20} size={20} weight={800} color="#0b1630">
            test
          </T>
        </g>
      )}
      {roof && <g transform={`translate(0,${top - 4})`}>{roof}</g>}
    </g>
  );
}

// ───────────────────────── people ─────────────────────────
/** A round avatar. octocat is coral; everyone else is grey-blue. */
export function Avatar({
  id,
  x,
  y,
  r = 40,
  who = 'octo',
  o = 1,
  label,
  labelSize = 26,
  glow = 0,
  q = 0,
}: {
  id: string;
  x: number;
  y: number;
  r?: number;
  who?: 'octo' | 'other';
  o?: number;
  label?: string;
  labelSize?: number;
  glow?: number;
  /** 0..1 shows a question mark instead of a face */
  q?: number;
}) {
  if (o <= 0.001) return null;
  const octo = who === 'octo';
  return (
    <g opacity={o}>
      {glow > 0 && <Glow id={id} k="octo" x={x} y={y} r={r * 2.2} o={glow} />}
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-${octo ? 'octo' : 'other'})`} stroke={octo ? OCTO_LT : '#cbd5e1'} strokeWidth={Math.max(2, r * 0.07)} />
      <g opacity={1 - q}>
        {/* head and shoulders */}
        <circle cx={x} cy={y - r * 0.18} r={r * 0.32} fill="#fff" opacity={0.9} />
        <path d={`M${x - r * 0.58},${y + r * 0.62} Q${x},${y + r * 0.02} ${x + r * 0.58},${y + r * 0.62} Z`} fill="#fff" opacity={0.9} />
        {octo && (
          <>
            <path d={`M${x - r * 0.3},${y - r * 0.36} l${r * 0.06},${-r * 0.24} l${r * 0.14},${r * 0.14} Z`} fill="#fff" opacity={0.9} />
            <path d={`M${x + r * 0.3},${y - r * 0.36} l${-r * 0.06},${-r * 0.24} l${-r * 0.14},${r * 0.14} Z`} fill="#fff" opacity={0.9} />
          </>
        )}
      </g>
      {q > 0 && (
        <T x={x} y={y + r * 0.36} size={r * 1.05} weight={800} color="#fff" o={q}>
          ?
        </T>
      )}
      {label && (
        <T x={x} y={y + r + labelSize + 6} size={labelSize} weight={700} color={octo ? OCTO_LT : '#d5dde8'}>
          {label}
        </T>
      )}
    </g>
  );
}

// ───────────────────────── the passes ─────────────────────────
/** The pale code ticket, centred on (x, y). */
export function Ticket({ x, y, s = 1, o = 1, text = '3f9a1c…', rot = 0 }: { x: number; y: number; s?: number; o?: number; text?: string; rot?: number }) {
  if (o <= 0.001) return null;
  const w = 150;
  const h = 64;
  const n = 9; // notch radius
  const d = `M${-w / 2},${-h / 2} H${w / 2} V${-n} A${n},${n} 0 0 0 ${w / 2},${n} V${h / 2} H${-w / 2} V${n} A${n},${n} 0 0 0 ${-w / 2},${-n} Z`;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      <path d={d} fill="#efeaff" stroke={CODE} strokeWidth={3} />
      <line x1={-w / 2 + 30} y1={-h / 2 + 8} x2={-w / 2 + 30} y2={h / 2 - 8} stroke={CODE} strokeWidth={2} strokeDasharray="4 5" />
      <T x={14} y={9} size={26} mono weight={800} color="#4c1d95">
        {text}
      </T>
    </g>
  );
}

/** The token: a key-shaped chip. (x, y) is its middle. */
export function TokenKey({ id, x, y, s = 1, o = 1, text = 'gho_Zk4…', rot = 0, grey = 0 }: { id: string; x: number; y: number; s?: number; o?: number; text?: string; rot?: number; grey?: number }) {
  if (o <= 0.001) return null;
  const w = textW(text, 24, true) + 40;
  const fill = grey > 0.5 ? '#4b5563' : `url(#${id}-token)`;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      <circle cx={-w / 2 - 20} cy={0} r={26} fill={grey > 0.5 ? '#4b5563' : TOKEN} stroke={grey > 0.5 ? '#9ca3af' : TOKEN_LT} strokeWidth={3} />
      <circle cx={-w / 2 - 24} cy={0} r={9} fill="#0b1020" />
      <rect x={-w / 2} y={-22} width={w} height={44} rx={10} fill={fill} stroke={grey > 0.5 ? '#9ca3af' : TOKEN_LT} strokeWidth={3} />
      <path d={`M${w / 2 - 34},22 v12 h10 v-6 h8 v6 h8 v-12`} fill={grey > 0.5 ? '#4b5563' : '#a21caf'} stroke={grey > 0.5 ? '#9ca3af' : TOKEN_LT} strokeWidth={2.5} />
      <T x={0} y={9} size={24} mono weight={800} color="#fff">
        {text}
      </T>
    </g>
  );
}
/** The session cookie: a round biscuit with a bite out of it. */
export function Cookie({ id, x, y, r = 44, o = 1, label = 'session', labelSize = 24, rot = 0 }: { id: string; x: number; y: number; r?: number; o?: number; label?: string; labelSize?: number; rot?: number }) {
  if (o <= 0.001) return null;
  // the bite: a notch in the upper right
  const bx = r * 0.78;
  const by = -r * 0.62;
  const br = r * 0.42;
  const a1 = Math.atan2(by, bx) - 0.62;
  const a2 = Math.atan2(by, bx) + 0.62;
  const p1 = [r * Math.cos(a1), r * Math.sin(a1)];
  const p2 = [r * Math.cos(a2), r * Math.sin(a2)];
  const d = `M${p2[0]},${p2[1]} A${r},${r} 0 1 1 ${p1[0]},${p1[1]} A${br},${br} 0 0 0 ${p2[0]},${p2[1]} Z`;
  const chips: [number, number][] = [
    [-0.4, -0.2],
    [0.1, 0.35],
    [-0.15, 0.6],
    [0.45, 0.15],
    [-0.55, 0.3],
    [0.05, -0.45],
  ];
  return (
    <g opacity={o}>
      <g transform={`translate(${x},${y}) rotate(${rot})`}>
        <path d={d} fill={`url(#${id}-cookie)`} stroke={COOKIE_LT} strokeWidth={Math.max(2, r * 0.06)} />
        {chips.map(([cx, cy], i) => (
          <ellipse key={i} cx={cx * r} cy={cy * r} rx={r * 0.1} ry={r * 0.075} fill="#4a2a0a" opacity={0.85} />
        ))}
      </g>
      {label && (
        <T x={x} y={y + r + labelSize + 4} size={labelSize} weight={700} color={COOKIE_LT}>
          {label}
        </T>
      )}
    </g>
  );
}

// ───────────────────────── marks ─────────────────────────
export function Cross({ x, y, r = 30, p = 1, color = BAD, w = 9 }: { x: number; y: number; r?: number; p?: number; color?: string; w?: number }) {
  if (p <= 0.001) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  return (
    <g stroke={color} strokeWidth={w} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}
export function Check({ x, y, r = 26, p = 1, color = GOOD, w = 8 }: { x: number; y: number; r?: number; p?: number; color?: string; w?: number }) {
  if (p <= 0.001) return null;
  const len = r * 2.4;
  return (
    <path
      d={`M${x - r},${y} L${x - r * 0.3},${y + r * 0.7} L${x + r},${y - r * 0.7}`}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - p)}
    />
  );
}

/** A road: a dark band with a dashed centre line that flows when `flow` advances. */
export function Road({ id, x1, x2, y, p = 1, flow = 0, o = 1, h = 26 }: { id: string; x1: number; x2: number; y: number; p?: number; flow?: number; o?: number; h?: number }) {
  if (o <= 0.001 || p <= 0.001) return null;
  const xe = lerp(x1, x2, p);
  return (
    <g opacity={o}>
      <rect x={x1} y={y - h / 2} width={xe - x1} height={h} rx={h / 2} fill={`url(#${id}-road)`} stroke="#3b465c" strokeWidth={2} />
      <line x1={x1 + 14} y1={y} x2={xe - 14} y2={y} stroke="#8da2be" strokeOpacity={0.45} strokeWidth={3} strokeDasharray="18 16" strokeDashoffset={-flow} />
    </g>
  );
}

/** A clock face; `turn` in turns of the hand. */
export function Clock({ x, y, r = 30, turn = 0, color = DIM, o = 1, fill = 0 }: { x: number; y: number; r?: number; turn?: number; color?: string; o?: number; fill?: number }) {
  if (o <= 0.001) return null;
  const a = turn * Math.PI * 2 - Math.PI / 2;
  const f = clamp(fill);
  const large = f > 0.5 ? 1 : 0;
  const ea = -Math.PI / 2 + f * Math.PI * 2;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill="#0b1020" stroke={color} strokeWidth={3} />
      {f > 0.001 && f < 0.999 && (
        <path d={`M${x},${y} L${x},${y - r + 4} A${r - 4},${r - 4} 0 ${large} 1 ${x + (r - 4) * Math.cos(ea)},${y + (r - 4) * Math.sin(ea)} Z`} fill={color} opacity={0.3} />
      )}
      {f >= 0.999 && <circle cx={x} cy={y} r={r - 4} fill={color} opacity={0.3} />}
      <line x1={x} y1={y} x2={x + Math.cos(a) * r * 0.72} y2={y + Math.sin(a) * r * 0.72} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={3.5} fill={color} />
    </g>
  );
}

/** A curved arrow from a to b through c. `p` draws it. */
export function Arc({
  a,
  b,
  c,
  p = 1,
  color = DIM,
  w = 4,
  dash,
  o = 1,
  head = true,
}: {
  a: [number, number];
  b: [number, number];
  c: [number, number];
  p?: number;
  color?: string;
  w?: number;
  dash?: string;
  o?: number;
  head?: boolean;
}) {
  if (p <= 0.001 || o <= 0.001) return null;
  const N = 28;
  const pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) pts.push(qbez(a, c, b, (i / N) * p));
  const d = 'M' + pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' L');
  const e = pts[pts.length - 1];
  const f = pts[pts.length - 3] ?? pts[0];
  const ang = Math.atan2(e[1] - f[1], e[0] - f[0]);
  const hl = 8 + w * 2;
  return (
    <g opacity={o}>
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} />
      {head && p > 0.15 && (
        <path
          d={`M${e[0]},${e[1]} L${e[0] - hl * Math.cos(ang - 0.45)},${e[1] - hl * Math.sin(ang - 0.45)} L${e[0] - hl * Math.cos(ang + 0.45)},${e[1] - hl * Math.sin(ang + 0.45)} Z`}
          fill={color}
        />
      )}
    </g>
  );
}

/** A file page with a folded corner. */
export function Page({ x, y, w, h, o = 1, stroke = EMU_LT, fill = '#141b2b' }: { x: number; y: number; w: number; h: number; o?: number; stroke?: string; fill?: string }) {
  if (o <= 0.001) return null;
  const f = 34;
  return (
    <g opacity={o}>
      <path d={`M${x},${y} H${x + w - f} L${x + w},${y + f} V${y + h} H${x} Z`} fill={fill} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${x + w - f},${y} V${y + f} H${x + w}`} fill="none" stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}

/** A broom, its head at (x, y). */
export function Broom({ x, y, s = 1, o = 1, rot = -20 }: { x: number; y: number; s?: number; o?: number; rot?: number }) {
  if (o <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      <rect x={-5} y={-190} width={10} height={160} rx={5} fill="#c9a36a" stroke="#7a5a2c" strokeWidth={2} />
      <path d="M-36,0 L-22,-36 H22 L36,0 Z" fill={EMU_LT} stroke="#8a6304" strokeWidth={3} />
      {[-26, -13, 0, 13, 26].map((bx) => (
        <line key={bx} x1={bx} y1={-30} x2={bx * 1.15} y2={-2} stroke="#8a6304" strokeWidth={2} />
      ))}
      <rect x={-24} y={-44} width={48} height={12} rx={4} fill="#8a6304" />
    </g>
  );
}

/** A mouse cursor, tip at (x, y). */
export function Cursor({ x, y, o = 1, press = 0 }: { x: number; y: number; o?: number; press?: number }) {
  if (o <= 0.001) return null;
  const s = 1.5 - 0.15 * press;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <path d="M0,0 L0,26 L7,20 L12,31 L17,29 L12,18 L21,18 Z" fill="#fff" stroke="#0b1020" strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
}

// Sovereign Agent Mesh: the recurring cast.
// Node = forest-green rounded square with a cream key, always on the left.
// Biscuit = a tall gold-rimmed ticket with notched sides and a wax seal at the bottom.
// Control plane = dark-blue tower with lit windows. Router = round grey-blue hub with a door.
// Provider = orange rounded square with a tool drawer. Emerald = passed, rose = refused, silver = the other side's own Biscuit.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const NODE = '#3a8b3a';
export const NODE_LIT = '#7ad874';
export const NODE_DEEP = '#16401a';
export const GOLD = '#e0a830';
export const GOLD_LIT = '#f8d77e';
export const GOLD_DEEP = '#7a520c';
export const CP = '#3b6fb6';
export const CP_LIT = '#8db8f2';
export const CP_DEEP = '#132a52';
export const ROUTER = '#5b7a99';
export const ROUTER_LIT = '#a9c2db';
export const ROUTER_DEEP = '#1f2d3d';
export const PROV = '#d9772b';
export const PROV_LIT = '#f7b273';
export const PROV_DEEP = '#6a3009';
export const OK = '#34d399';
export const BAD = '#fb7185';
export const SILVER = '#cfd8e3';
export const SILVER_DEEP = '#4a5868';
export const KEY = '#f6ead0';
export const GREY = '#8d9bb0';
export const GREY_DEEP = '#2c3442';
export const SOFT = '#b6c3d6';
export const INK = colors.TEXT;
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small arithmetic ───────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all derived from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export type Pt = [number, number];
export const lerpPt = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
/** a point on a quadratic curve a → b bending through control c */
export const quad = (a: Pt, c: Pt, b: Pt, u: number): Pt => {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
};

/** Rough width of a run of text. */
export function textWidth(text: string, size: number, family: string = ui): number {
  if (family === mono) return text.length * size * 0.6;
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,!|·:\'/'.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.68;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.55;
  }
  return w * size;
}

// ── defs: glows and shading, one set per chapter ──────────────────────────
const GLOWS: [string, string][] = [
  ['node', NODE_LIT],
  ['gold', GOLD_LIT],
  ['cp', CP_LIT],
  ['router', ROUTER_LIT],
  ['prov', PROV_LIT],
  ['ok', OK],
  ['bad', BAD],
  ['key', KEY],
  ['silver', SILVER],
];

export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      {GLOWS.map(([name, c]) => (
        <radialGradient key={name} id={`${uid}-glow-${name}`}>
          <stop offset="0" stopColor={c} stopOpacity={0.55} />
          <stop offset="0.45" stopColor={c} stopOpacity={0.16} />
          <stop offset="1" stopColor={c} stopOpacity={0} />
        </radialGradient>
      ))}
      <linearGradient id={`${uid}-node`} x1="0" y1="0" x2="0.7" y2="1">
        <stop offset="0" stopColor="#58b452" />
        <stop offset="0.55" stopColor={NODE} />
        <stop offset="1" stopColor={NODE_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-prov`} x1="0" y1="0" x2="0.7" y2="1">
        <stop offset="0" stopColor="#f0954a" />
        <stop offset="0.55" stopColor={PROV} />
        <stop offset="1" stopColor={PROV_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-cp`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#5288d4" />
        <stop offset="0.5" stopColor={CP} />
        <stop offset="1" stopColor={CP_DEEP} />
      </linearGradient>
      <radialGradient id={`${uid}-router`} cx="0.38" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#89a6c4" />
        <stop offset="0.55" stopColor={ROUTER} />
        <stop offset="1" stopColor={ROUTER_DEEP} />
      </radialGradient>
      <linearGradient id={`${uid}-ticket`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#2a2418" />
        <stop offset="1" stopColor="#15120c" />
      </linearGradient>
      <linearGradient id={`${uid}-draft`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#1e2735" />
        <stop offset="1" stopColor="#111722" />
      </linearGradient>
      <linearGradient id={`${uid}-band`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={GOLD_LIT} />
        <stop offset="0.5" stopColor={GOLD} />
        <stop offset="1" stopColor="#b47e18" />
      </linearGradient>
      <linearGradient id={`${uid}-band-silver`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f1f5f9" />
        <stop offset="0.5" stopColor={SILVER} />
        <stop offset="1" stopColor="#8796a8" />
      </linearGradient>
      <radialGradient id={`${uid}-wax`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#ffe7a3" />
        <stop offset="0.45" stopColor={GOLD} />
        <stop offset="1" stopColor="#8a5a0c" />
      </radialGradient>
      <radialGradient id={`${uid}-wax-silver`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.45" stopColor={SILVER} />
        <stop offset="1" stopColor="#5d6b7c" />
      </radialGradient>
      <radialGradient id={`${uid}-vignette`} cx="0.5" cy="0.45" r="0.75">
        <stop offset="0" stopColor="#1b2a3a" stopOpacity={0.35} />
        <stop offset="1" stopColor="#000000" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

export function Glow({ uid, x, y, r, tone, o = 1 }: { uid: string; x: number; y: number; r: number; tone: string; o?: number }) {
  if (o <= 0.001) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-glow-${tone})`} opacity={o} />;
}

/** a soft pool of light behind the hero */
export function Backdrop({ uid, x = 640, y = 300 }: { uid: string; x?: number; y?: number }) {
  return <ellipse cx={x} cy={y} rx={720} ry={460} fill={`url(#${uid}-vignette)`} />;
}

// ── text ──────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  text,
  size = 30,
  color = INK,
  o = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
  halo = true,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  halo?: boolean;
}) {
  if (o <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={family}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={o}
      stroke={halo ? 'rgba(6,9,14,0.7)' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.14) : undefined}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {text}
    </text>
  );
}

// ── marks ─────────────────────────────────────────────────────────────────
/** a green disc with a dark tick drawn on as u goes 0 → 1 */
export function Tick({ x, y, r = 22, u, o = 1, color = OK }: { x: number; y: number; r?: number; u: number; o?: number; color?: string }) {
  if (u <= 0.001 || o <= 0.001) return null;
  const pop = 1 + 0.25 * Math.sin(Math.PI * clamp01(u * 1.6));
  const d = `M ${-0.45 * r} ${0.02 * r} L ${-0.12 * r} ${0.34 * r} L ${0.48 * r} ${-0.34 * r}`;
  return (
    <g transform={`translate(${x} ${y}) scale(${clamp01(u * 2.2) * pop})`} opacity={o}>
      <circle r={r} fill={color} />
      <path d={d} fill="none" stroke="#06130d" strokeWidth={r * 0.2} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp01(u * 1.4 - 0.3)} />
    </g>
  );
}

export function Cross({ x, y, r = 22, u, o = 1, color = BAD }: { x: number; y: number; r?: number; u: number; o?: number; color?: string }) {
  if (u <= 0.001 || o <= 0.001) return null;
  const pop = 1 + 0.25 * Math.sin(Math.PI * clamp01(u * 1.6));
  const a = 0.36 * r;
  return (
    <g transform={`translate(${x} ${y}) scale(${clamp01(u * 2.2) * pop})`} opacity={o}>
      <circle r={r} fill={color} />
      <path d={`M ${-a} ${-a} L ${a} ${a} M ${a} ${-a} L ${-a} ${a}`} stroke="#1a0509" strokeWidth={r * 0.2} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp01(u * 1.4 - 0.3)} />
    </g>
  );
}

/** a strike line drawn across a span */
export function Strike({ x1, y1, x2, y2, u, color = BAD, w = 5 }: { x1: number; y1: number; x2: number; y2: number; u: number; color?: string; w?: number }) {
  if (u <= 0.001) return null;
  return <line x1={x1} y1={y1} x2={lerp(x1, x2, clamp01(u))} y2={lerp(y1, y2, clamp01(u))} stroke={color} strokeWidth={w} strokeLinecap="round" />;
}

export function Lens({ x, y, r = 34, o = 1, color = KEY }: { x: number; y: number; r?: number; o?: number; color?: string }) {
  if (o <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <circle r={r} fill="rgba(200,225,255,0.10)" stroke={color} strokeWidth={5} />
      <path d={`M ${-r * 0.5} ${-r * 0.35} A ${r * 0.62} ${r * 0.62} 0 0 1 ${-r * 0.05} ${-r * 0.62}`} fill="none" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={3} strokeLinecap="round" />
      <line x1={r * 0.72} y1={r * 0.72} x2={r * 1.45} y2={r * 1.45} stroke={color} strokeWidth={9} strokeLinecap="round" />
    </g>
  );
}

export function Padlock({ x, y, s = 1, o = 1, open = 0, color = GREY }: { x: number; y: number; s?: number; o?: number; open?: number; color?: string }) {
  if (o <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <g transform={`translate(${14 * open} ${-12 * open})`}>
        <path d="M -16 -8 L -16 -24 A 16 16 0 0 1 16 -24 L 16 -8" fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" />
      </g>
      <rect x={-26} y={-10} width={52} height={42} rx={8} fill={color} />
      <circle cx={0} cy={6} r={5.5} fill="#0b0f16" />
      <rect x={-2.2} y={8} width={4.4} height={12} rx={2} fill="#0b0f16" />
    </g>
  );
}

export function Hourglass({ x, y, s = 1, o = 1, sand = 0.5, color = SOFT }: { x: number; y: number; s?: number; o?: number; sand?: number; color?: string }) {
  if (o <= 0.001) return null;
  const t = clamp01(sand);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <path d={`M -18 -26 L 18 -26 L 3 0 L 18 26 L -18 26 L -3 0 Z`} fill="rgba(255,255,255,0.06)" stroke={color} strokeWidth={3.5} strokeLinejoin="round" />
      <path d={`M ${-13 * (1 - t)} ${-22 + 20 * t} L ${13 * (1 - t)} ${-22 + 20 * t} L 0 -2 Z`} fill={GOLD} />
      <path d={`M ${-14 * t} 22 L ${14 * t} 22 L 0 ${22 - 18 * t} Z`} fill={GOLD} />
      <line x1={-22} y1={-28} x2={22} y2={-28} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <line x1={-22} y1={28} x2={22} y2={28} stroke={color} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

// ── the key ───────────────────────────────────────────────────────────────
/** A key: ring bow on the left, shaft to the right, two teeth. About 110 × 50 units at s = 1. */
export function KeyIcon({ x, y, s = 1, o = 1, color = KEY, outline = false, rot = 0 }: { x: number; y: number; s?: number; o?: number; color?: string; outline?: boolean; rot?: number }) {
  if (o <= 0.001) return null;
  const body = 'M -8 -6 L 50 -6 L 50 6 L 44 6 L 44 20 L 34 20 L 34 6 L 28 6 L 28 16 L 20 16 L 20 6 L -8 6 Z';
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      {outline ? (
        <>
          <circle cx={-26} cy={0} r={20} fill="none" stroke={color} strokeWidth={6} />
          <path d={body} fill="none" stroke={color} strokeWidth={4} strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx={-26} cy={0} r={22} fill={color} />
          <circle cx={-26} cy={0} r={9} fill="#0e1a10" />
          <path d={body} fill={color} />
          <circle cx={-32} cy={-8} r={5} fill="#ffffff" opacity={0.5} />
        </>
      )}
    </g>
  );
}

// ── the node ──────────────────────────────────────────────────────────────
/** forest-green rounded square, centred on (x, y); power 0 = switched off */
export function NodeBox({ uid, x, y, size, o = 1, power = 1, glow = 0.6, children }: { uid: string; x: number; y: number; size: number; o?: number; power?: number; glow?: number; children?: ReactNode }) {
  if (o <= 0.001) return null;
  const h = size / 2;
  const r = size * 0.2;
  const p = 0.35 + 0.65 * clamp01(power);
  return (
    <g opacity={o}>
      <Glow uid={uid} x={x} y={y} r={size * 1.05} tone="node" o={glow * clamp01(power)} />
      <rect x={x - h} y={y - h + size * 0.05} width={size} height={size} rx={r} fill="#06120a" opacity={0.6} />
      <g opacity={p}>
        <rect x={x - h} y={y - h} width={size} height={size} rx={r} fill={`url(#${uid}-node)`} />
        <rect x={x - h + 3} y={y - h + 3} width={size - 6} height={size - 6} rx={r - 3} fill="none" stroke={NODE_LIT} strokeOpacity={0.55} strokeWidth={3} />
        <path d={`M ${x - h + r} ${y - h + 6} L ${x + h - r} ${y - h + 6}`} stroke="#d6ffd0" strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
        <rect x={x - h * 0.78} y={y - h * 0.78} width={size * 0.78} height={size * 0.78} rx={r * 0.7} fill="#0b2410" opacity={0.55} />
      </g>
      {children}
    </g>
  );
}

// ── the provider ──────────────────────────────────────────────────────────
export function ProviderBox({ uid, x, y, size, o = 1, drawer = 0, drawerText = '', glow = 0.5 }: { uid: string; x: number; y: number; size: number; o?: number; drawer?: number; drawerText?: string; glow?: number }) {
  if (o <= 0.001) return null;
  const h = size / 2;
  const r = size * 0.2;
  const dw = size * 0.7;
  const dh = size * 0.2;
  const dy = y + h * 0.3 + drawer * size * 0.32;
  return (
    <g opacity={o}>
      <Glow uid={uid} x={x} y={y} r={size * 1.05} tone="prov" o={glow} />
      <rect x={x - h} y={y - h + size * 0.05} width={size} height={size} rx={r} fill="#140802" opacity={0.6} />
      <rect x={x - h} y={y - h} width={size} height={size} rx={r} fill={`url(#${uid}-prov)`} />
      <rect x={x - h + 3} y={y - h + 3} width={size - 6} height={size - 6} rx={r - 3} fill="none" stroke={PROV_LIT} strokeOpacity={0.6} strokeWidth={3} />
      {/* gear-ish tool mark */}
      <g transform={`translate(${x} ${y - h * 0.3}) scale(${size / 160})`}>
        <circle r={22} fill="none" stroke="#fff1e3" strokeWidth={8} strokeOpacity={0.85} />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <rect key={a} x={-5} y={-34} width={10} height={12} rx={2} fill="#fff1e3" fillOpacity={0.85} transform={`rotate(${a})`} />
        ))}
      </g>
      {/* the drawer slot and drawer */}
      <rect x={x - dw / 2 - 4} y={y + h * 0.3 - 4} width={dw + 8} height={dh + 8} rx={6} fill="#3a1804" />
      <g>
        <rect x={x - dw / 2} y={dy} width={dw} height={dh} rx={5} fill="#f3d2b0" stroke="#fff3e6" strokeWidth={2} />
        <rect x={x - 14} y={dy + dh * 0.38} width={28} height={dh * 0.24} rx={3} fill="#8a4512" />
        {drawerText && drawer > 0.2 ? (
          <text x={x} y={dy + dh + 28} textAnchor="middle" fontFamily={mono} fontSize={Math.max(22, size * 0.14)} fontWeight={600} fill={PROV_LIT} opacity={clamp01((drawer - 0.2) * 2)}>
            {drawerText}
          </text>
        ) : null}
      </g>
    </g>
  );
}

// ── the control plane tower ───────────────────────────────────────────────
/** a wide dark-blue tower; (x, y) is the middle of its base */
export function Tower({ uid, x, y, w, h, o = 1, lit = 0.5, glow = 0.4 }: { uid: string; x: number; y: number; w: number; h: number; o?: number; lit?: number; glow?: number }) {
  if (o <= 0.001) return null;
  const cols = Math.max(3, Math.round(w / 34));
  const rows = Math.max(4, Math.round((h - 60) / 38));
  const cw = (w - 36) / cols;
  const rh = (h - 76) / rows;
  const win: ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const on = ((r * 7 + c * 13) % 5) / 5;
      win.push(
        <rect
          key={`${r}-${c}`}
          x={x - w / 2 + 18 + c * cw + cw * 0.22}
          y={y - h + 58 + r * rh + rh * 0.2}
          width={cw * 0.56}
          height={rh * 0.55}
          rx={2}
          fill="#d8e8ff"
          opacity={0.12 + 0.55 * clamp01(lit + on - 0.4)}
        />,
      );
    }
  }
  return (
    <g opacity={o}>
      <Glow uid={uid} x={x} y={y - h * 0.5} r={Math.max(w, h) * 0.8} tone="cp" o={glow} />
      <path d={`M ${x - w / 2} ${y} L ${x - w / 2} ${y - h + 30} Q ${x - w / 2} ${y - h + 8} ${x - w / 2 + 22} ${y - h + 8} L ${x + w / 2 - 22} ${y - h + 8} Q ${x + w / 2} ${y - h + 8} ${x + w / 2} ${y - h + 30} L ${x + w / 2} ${y} Z`} fill={`url(#${uid}-cp)`} />
      <rect x={x - w / 2 - 10} y={y - h} width={w + 20} height={34} rx={10} fill={CP_LIT} opacity={0.9} />
      <rect x={x - w / 2 - 10} y={y - h} width={w + 20} height={12} rx={6} fill="#ffffff" opacity={0.25} />
      <path d={`M ${x - w / 2 + 2} ${y} L ${x - w / 2 + 2} ${y - h + 34}`} stroke={CP_LIT} strokeOpacity={0.5} strokeWidth={3} />
      {win}
      <rect x={x - w / 2 - 14} y={y - 6} width={w + 28} height={12} rx={4} fill={CP_DEEP} stroke={CP_LIT} strokeOpacity={0.4} />
    </g>
  );
}

// ── the router hub ────────────────────────────────────────────────────────
/** round grey-blue hub with an arched door; open 0..1 slides the two door leaves apart */
export function RouterHub({
  uid,
  x,
  y,
  r,
  o = 1,
  open = 0,
  glow = 0.4,
  keyhole = 0,
  doorTint = 0,
  doorTintColor = OK,
  spin = 0,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  o?: number;
  open?: number;
  glow?: number;
  keyhole?: number;
  doorTint?: number;
  doorTintColor?: string;
  spin?: number;
}) {
  if (o <= 0.001) return null;
  const dw = r * 0.62;
  const dh = r * 0.98;
  const top = y - dh * 0.48;
  const bottom = y + dh * 0.52;
  const arch = `M ${x - dw / 2} ${bottom} L ${x - dw / 2} ${top + dw / 2} A ${dw / 2} ${dw / 2} 0 0 1 ${x + dw / 2} ${top + dw / 2} L ${x + dw / 2} ${bottom} Z`;
  const cid = `${uid}-door-${Math.round(x)}-${Math.round(y)}`;
  const slide = clamp01(open) * dw * 0.5;
  const rivets = 28;
  return (
    <g opacity={o}>
      <Glow uid={uid} x={x} y={y} r={r * 1.6} tone="router" o={glow} />
      <circle cx={x} cy={y + r * 0.06} r={r} fill="#05080c" opacity={0.55} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-router)`} />
      <circle cx={x} cy={y} r={r - 4} fill="none" stroke={ROUTER_LIT} strokeOpacity={0.6} strokeWidth={4} />
      <circle cx={x} cy={y} r={r * 0.8} fill="none" stroke="#0e1620" strokeOpacity={0.5} strokeWidth={r * 0.04} />
      {Array.from({ length: rivets }, (_, i) => {
        const a = (i / rivets) * Math.PI * 2 + spin;
        return <circle key={i} cx={x + Math.cos(a) * r * 0.9} cy={y + Math.sin(a) * r * 0.9} r={Math.max(1.5, r * 0.022)} fill="#dbe7f3" opacity={0.55} />;
      })}
      <defs>
        <clipPath id={cid}>
          <path d={arch} />
        </clipPath>
      </defs>
      {/* the light behind the door */}
      <path d={arch} fill="#fff2c8" opacity={0.15 + 0.85 * clamp01(open)} />
      <path d={arch} fill={GOLD} opacity={0.35 * clamp01(open)} />
      <g clipPath={`url(#${cid})`}>
        <g transform={`translate(${-slide} 0)`}>
          <rect x={x - dw / 2} y={top} width={dw / 2} height={dh} fill="#26384b" />
          <rect x={x - dw / 2} y={top} width={dw / 2} height={dh} fill={doorTintColor} opacity={0.4 * doorTint} />
          <line x1={x - dw * 0.25} y1={top + dw * 0.4} x2={x - dw * 0.25} y2={bottom - 10} stroke="#3c5571" strokeWidth={2} />
        </g>
        <g transform={`translate(${slide} 0)`}>
          <rect x={x} y={top} width={dw / 2} height={dh} fill="#223345" />
          <rect x={x} y={top} width={dw / 2} height={dh} fill={doorTintColor} opacity={0.4 * doorTint} />
          <line x1={x + dw * 0.25} y1={top + dw * 0.4} x2={x + dw * 0.25} y2={bottom - 10} stroke="#3c5571" strokeWidth={2} />
          {keyhole > 0.001 ? (
            <g transform={`translate(${x + 0.001} ${y + dh * 0.1})`} opacity={clamp01(keyhole)}>
              <circle r={r * 0.11} fill={GOLD} stroke={GOLD_LIT} strokeWidth={2} />
              <circle cy={-r * 0.02} r={r * 0.035} fill="#1a1205" />
              <path d={`M ${-r * 0.02} ${-r * 0.01} L ${r * 0.02} ${-r * 0.01} L ${r * 0.03} ${r * 0.06} L ${-r * 0.03} ${r * 0.06} Z`} fill="#1a1205" />
            </g>
          ) : null}
        </g>
      </g>
      <path d={arch} fill="none" stroke={ROUTER_LIT} strokeWidth={Math.max(2, r * 0.025)} />
      <line x1={x} y1={top + 2} x2={x} y2={bottom} stroke="#0e1620" strokeWidth={2} opacity={1 - clamp01(open * 3)} />
    </g>
  );
}

// ── the Biscuit ticket ────────────────────────────────────────────────────
export interface TicketRow {
  key: string;
  value: string;
  /** where the row sits, in ticket units from the ticket's centre */
  y: number;
  o: number;
  /** 0..1 gold highlight behind the row */
  hi?: number;
  hiColor?: string;
  valueColor?: string;
  mono?: boolean;
  /** a chip around the value */
  chip?: boolean;
  /** shift the row sideways (lifted out) */
  dx?: number;
}

/** the outline of a ticket centred on 0,0: rounded corners, two half-round notches at the band line */
export function ticketPath(w: number, h: number, notchY: number, r = 20, nr = 16) {
  const x0 = -w / 2;
  const x1 = w / 2;
  const y0 = -h / 2;
  const y1 = h / 2;
  return [
    `M ${x0 + r} ${y0}`,
    `L ${x1 - r} ${y0}`,
    `Q ${x1} ${y0} ${x1} ${y0 + r}`,
    `L ${x1} ${notchY - nr}`,
    `A ${nr} ${nr} 0 0 0 ${x1} ${notchY + nr}`,
    `L ${x1} ${y1 - r}`,
    `Q ${x1} ${y1} ${x1 - r} ${y1}`,
    `L ${x0 + r} ${y1}`,
    `Q ${x0} ${y1} ${x0} ${y1 - r}`,
    `L ${x0} ${notchY + nr}`,
    `A ${nr} ${nr} 0 0 0 ${x0} ${notchY - nr}`,
    `L ${x0} ${y0 + r}`,
    `Q ${x0} ${y0} ${x0 + r} ${y0}`,
    'Z',
  ].join(' ');
}

const SEAL_PATH = (() => {
  const n = 18;
  const pts: string[] = [];
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? 1 : 0.9;
    pts.push(`${(Math.cos(a) * rr).toFixed(3)} ${(Math.sin(a) * rr).toFixed(3)}`);
  }
  return `M ${pts.join(' L ')} Z`;
})();

/** The wax seal: a scalloped disc with a key embossed. */
export function Seal({ uid, x, y, r, o = 1, silver = false }: { uid: string; x: number; y: number; r: number; o?: number; silver?: boolean }) {
  if (o <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <path d={SEAL_PATH} transform={`scale(${r})`} fill={`url(#${uid}-wax${silver ? '-silver' : ''})`} />
      <circle r={r * 0.68} fill="none" stroke={silver ? '#5d6b7c' : '#8a5a0c'} strokeWidth={r * 0.06} opacity={0.7} />
      <KeyIcon x={r * 0.06} y={0} s={r * 0.0078} color={silver ? '#4a5868' : '#7a4f0a'} rot={-30} />
    </g>
  );
}

export function Ticket({
  uid,
  x,
  y,
  w,
  h,
  k = 1,
  o = 1,
  gold = 1,
  silver = false,
  band = 70,
  title = '',
  titleO = 1,
  sub = '',
  subO = 1,
  rows = [],
  seal = 0,
  sealSlot = 1,
  stamp = 0,
  stampText = '24 hours',
  glow = 0,
  rot = 0,
  note = '',
  noteO = 1,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  k?: number;
  o?: number;
  gold?: number;
  silver?: boolean;
  band?: number;
  title?: string;
  titleO?: number;
  sub?: string;
  subO?: number;
  rows?: TicketRow[];
  seal?: number;
  sealSlot?: number;
  stamp?: number;
  stampText?: string;
  glow?: number;
  rot?: number;
  note?: string;
  noteO?: number;
}) {
  if (o <= 0.001 || k <= 0.001) return null;
  const notchY = -h / 2 + band;
  const path = ticketPath(w, h, notchY);
  const rim = silver ? SILVER : mix('#7f93ad', GOLD, gold);
  const sealR = Math.min(46, w * 0.1);
  const sealY = h / 2 - sealR - 22;
  const bandId = silver ? `${uid}-band-silver` : `${uid}-band`;
  const g = clamp01(gold);
  const titleColor = g > 0.5 ? '#2a1a02' : INK;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} opacity={o}>
      <Glow uid={uid} x={0} y={0} r={Math.max(w, h) * 0.85} tone={silver ? 'silver' : 'gold'} o={glow * g} />
      <path d={path} transform="translate(0 8)" fill="#000000" opacity={0.45} />
      <path d={path} fill={`url(#${uid}-draft)`} />
      <path d={path} fill={`url(#${uid}-ticket)`} opacity={g} />
      {/* the band at the top */}
      <clipPath id={`${uid}-tclip-${silver ? 's' : 'g'}-${w}-${h}-${band}`}>
        <path d={path} />
      </clipPath>
      <g clipPath={`url(#${uid}-tclip-${silver ? 's' : 'g'}-${w}-${h}-${band})`}>
        <rect x={-w / 2} y={-h / 2} width={w} height={band} fill="#2b3a50" />
        <rect x={-w / 2} y={-h / 2} width={w} height={band} fill={`url(#${bandId})`} opacity={g} />
        {/* fine texture of printed threads */}
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={-w / 2} y1={-h / 2 + band + 16 + i * ((h - band - 30) / 9)} x2={w / 2} y2={-h / 2 + band + 16 + i * ((h - band - 30) / 9)} stroke={rim} strokeOpacity={0.05} strokeWidth={1} />
        ))}
      </g>
      <line x1={-w / 2 + 22} y1={notchY} x2={w / 2 - 22} y2={notchY} stroke={rim} strokeWidth={2.5} strokeDasharray="6 7" opacity={0.8} />
      <path d={path} fill="none" stroke={rim} strokeWidth={4} />
      <path d={path} fill="none" stroke="#ffffff" strokeOpacity={0.12 * g} strokeWidth={1.5} transform={`scale(${(w - 10) / w} ${(h - 10) / h})`} />
      {title ? (
        <text x={0} y={-h / 2 + (sub ? band * 0.4 : band / 2)} textAnchor="middle" dominantBaseline="middle" fontFamily={ui} fontWeight={800} fontSize={band * 0.5} fill={titleColor} opacity={titleO} letterSpacing={1}>
          {title}
        </text>
      ) : null}
      {sub ? (
        <text x={0} y={-h / 2 + band * 0.78} textAnchor="middle" dominantBaseline="middle" fontFamily={ui} fontWeight={600} fontSize={band * 0.27} fill={titleColor} opacity={subO}>
          {sub}
        </text>
      ) : null}
      {rows.map((r, i) => {
        if (r.o <= 0.001) return null;
        const kx = -w / 2 + 30 + (r.dx ?? 0);
        const vx = -w / 2 + 150 + (r.dx ?? 0);
        const vs = 30;
        const vw = textWidth(r.value, vs, r.mono ? mono : ui);
        return (
          <g key={i} opacity={r.o}>
            {r.hi && r.hi > 0.001 ? (
              <rect x={-w / 2 + 14 + (r.dx ?? 0)} y={r.y - 26} width={w - 28} height={52} rx={12} fill={r.hiColor ?? GOLD} opacity={0.2 * r.hi} stroke={r.hiColor ?? GOLD} strokeOpacity={0.8 * r.hi} strokeWidth={2.5} />
            ) : null}
            <text x={kx} y={r.y} dominantBaseline="middle" fontFamily={ui} fontWeight={600} fontSize={23} fill={g > 0.5 ? GOLD_LIT : SOFT} letterSpacing={0.5}>
              {r.key}
            </text>
            {r.chip ? <rect x={vx - 12} y={r.y - 22} width={vw + 24} height={44} rx={22} fill="none" stroke={r.valueColor ?? INK} strokeOpacity={0.6} strokeWidth={2} /> : null}
            <text x={vx} y={r.y + 1} dominantBaseline="middle" fontFamily={r.mono ? mono : ui} fontWeight={600} fontSize={vs} fill={r.valueColor ?? INK}>
              {r.value}
            </text>
          </g>
        );
      })}
      {note && noteO > 0.001 ? (
        <text x={-w / 2 + 26} y={sealY + 4} dominantBaseline="middle" fontFamily={ui} fontWeight={600} fontSize={24} fill={SOFT} opacity={noteO}>
          {note}
        </text>
      ) : null}
      {/* the seal: empty dashed circle until pressed */}
      <circle cx={0} cy={sealY} r={sealR} fill="none" stroke={rim} strokeWidth={2.5} strokeDasharray="5 6" opacity={0.7 * sealSlot * (1 - clamp01(seal * 2))} />
      {seal > 0.001 ? (
        <g transform={`translate(0 ${sealY}) scale(${lerp(1.7, 1, smooth(seal))}) translate(0 ${-sealY})`}>
          <Glow uid={uid} x={0} y={sealY} r={sealR * 2.4} tone={silver ? 'silver' : 'gold'} o={0.9 * bump(seal)} />
          <Seal uid={uid} x={0} y={sealY} r={sealR} o={clamp01(seal * 2.5)} silver={silver} />
        </g>
      ) : null}
      {stamp > 0.001 ? (
        <g transform={`translate(${w / 2 - 92} ${sealY + 2}) rotate(-10) scale(${lerp(1.5, 1, smooth(stamp))})`} opacity={clamp01(stamp * 2)}>
          <rect x={-64} y={-24} width={128} height={48} rx={8} fill="rgba(141,184,242,0.12)" stroke={CP_LIT} strokeWidth={3} />
          <text x={0} y={1} textAnchor="middle" dominantBaseline="middle" fontFamily={ui} fontWeight={800} fontSize={24} fill={CP_LIT}>
            {stampText}
          </text>
        </g>
      ) : null}
    </g>
  );
}

/** a small closed Biscuit, for when the ticket travels or is stored */
export function MiniTicket({ uid, x, y, s = 1, o = 1, silver = false, rot = 0 }: { uid: string; x: number; y: number; s?: number; o?: number; silver?: boolean; rot?: number }) {
  if (o <= 0.001) return null;
  const w = 56;
  const h = 76;
  const path = ticketPath(w, h, -h / 2 + 18, 8, 6);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      <path d={path} transform="translate(0 4)" fill="#000" opacity={0.4} />
      <path d={path} fill="#221c12" stroke={silver ? SILVER : GOLD} strokeWidth={3} />
      <rect x={-w / 2 + 2} y={-h / 2 + 2} width={w - 4} height={14} rx={6} fill={silver ? SILVER : GOLD} />
      {[0, 1, 2].map((i) => (
        <line key={i} x1={-16} x2={16} y1={-8 + i * 11} y2={-8 + i * 11} stroke={silver ? SILVER : GOLD_LIT} strokeWidth={3} strokeLinecap="round" opacity={0.6} />
      ))}
      <Seal uid={uid} x={0} y={h / 2 - 14} r={9} silver={silver} />
    </g>
  );
}

/** a line that draws on, with dashes that flow along it */
export function FlowPath({ d, u = 1, flow = 0, color = GOLD, w = 4, o = 1, dash = '2 14', len = 1000 }: { d: string; u?: number; flow?: number; color?: string; w?: number; o?: number; dash?: string; len?: number }) {
  if (o <= 0.001 || u <= 0.001) return null;
  const mask = `${clamp01(u) * len} ${len}`;
  return (
    <g opacity={o}>
      <path d={d} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={w + 6} strokeDasharray={mask} strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeDasharray={mask} strokeLinecap="round" />
      {flow !== 0 ? <path d={d} fill="none" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={w * 0.7} strokeDasharray={dash} strokeDashoffset={-flow} strokeLinecap="round" style={{ clipPath: 'none' }} opacity={clamp01(u * 4 - 3)} /> : null}
    </g>
  );
}

// ── a gate: an arched doorway in a grey-blue frame ────────────────────────
/** (x, y) is the middle of the doorway's sill; w × h is the opening */
export function Gate({
  uid,
  id,
  x,
  y,
  w,
  h,
  o = 1,
  open = 0,
  keyhole = 0,
  keyGlow = 0,
  tint = 0,
  tintColor = OK,
}: {
  uid: string;
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  o?: number;
  open?: number;
  keyhole?: number;
  keyGlow?: number;
  tint?: number;
  tintColor?: string;
}) {
  if (o <= 0.001) return null;
  const top = y - h;
  const arch = `M ${x - w / 2} ${y} L ${x - w / 2} ${top + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${top + w / 2} L ${x + w / 2} ${y} Z`;
  const f = w * 0.16;
  const outer = `M ${x - w / 2 - f} ${y + 4} L ${x - w / 2 - f} ${top + w / 2} A ${w / 2 + f} ${w / 2 + f} 0 0 1 ${x + w / 2 + f} ${top + w / 2} L ${x + w / 2 + f} ${y + 4} Z`;
  const cid = `${uid}-gate-${id}`;
  const slide = clamp01(open) * w * 0.5;
  return (
    <g opacity={o}>
      <Glow uid={uid} x={x} y={y - h * 0.5} r={h * 0.95} tone="router" o={0.35} />
      <path d={outer} fill={`url(#${uid}-router)`} stroke={ROUTER_LIT} strokeOpacity={0.6} strokeWidth={3} />
      <defs>
        <clipPath id={cid}>
          <path d={arch} />
        </clipPath>
      </defs>
      <path d={arch} fill="#fff2c8" opacity={0.1 + 0.8 * clamp01(open)} />
      <path d={arch} fill={GOLD} opacity={0.3 * clamp01(open)} />
      <g clipPath={`url(#${cid})`}>
        <g transform={`translate(${-slide} 0)`}>
          <rect x={x - w / 2} y={top} width={w / 2} height={h} fill="#26384b" />
          <rect x={x - w / 2} y={top} width={w / 2} height={h} fill={tintColor} opacity={0.4 * tint} />
          <rect x={x - w / 2 + w * 0.08} y={top + w * 0.45} width={w * 0.3} height={h - w * 0.6} rx={4} fill="none" stroke="#3c5571" strokeWidth={2} />
        </g>
        <g transform={`translate(${slide} 0)`}>
          <rect x={x} y={top} width={w / 2} height={h} fill="#223345" />
          <rect x={x} y={top} width={w / 2} height={h} fill={tintColor} opacity={0.4 * tint} />
          <rect x={x + w * 0.12} y={top + w * 0.45} width={w * 0.3} height={h - w * 0.6} rx={4} fill="none" stroke="#3c5571" strokeWidth={2} />
        </g>
      </g>
      {keyhole > 0.001 ? (
        <g transform={`translate(${x} ${y - h * 0.42})`} opacity={clamp01(keyhole) * (1 - clamp01(open * 3))}>
          <Glow uid={uid} x={0} y={0} r={w * 0.4} tone="gold" o={keyGlow} />
          <circle r={w * 0.12} fill={GOLD} stroke={GOLD_LIT} strokeWidth={3} />
          <circle cy={-w * 0.025} r={w * 0.04} fill="#1a1205" />
          <path d={`M ${-w * 0.022} ${-w * 0.01} L ${w * 0.022} ${-w * 0.01} L ${w * 0.035} ${w * 0.07} L ${-w * 0.035} ${w * 0.07} Z`} fill="#1a1205" />
        </g>
      ) : null}
      <path d={arch} fill="none" stroke={ROUTER_LIT} strokeWidth={3} />
      <line x1={x} y1={top + 2} x2={x} y2={y} stroke="#0e1620" strokeWidth={2} opacity={1 - clamp01(open * 3)} />
    </g>
  );
}

/** a grey peer with no Biscuit: a rounded square with a question mark */
export function Stranger({ x, y, size = 90, o = 1, banned = 0 }: { x: number; y: number; size?: number; o?: number; banned?: number }) {
  if (o <= 0.001) return null;
  const h = size / 2;
  return (
    <g opacity={o}>
      <rect x={x - h} y={y - h + 5} width={size} height={size} rx={size * 0.2} fill="#000" opacity={0.45} />
      <rect x={x - h} y={y - h} width={size} height={size} rx={size * 0.2} fill={GREY_DEEP} stroke={GREY} strokeWidth={3} />
      <text x={x} y={y + 2} textAnchor="middle" dominantBaseline="middle" fontFamily={ui} fontWeight={800} fontSize={size * 0.55} fill={GREY}>
        ?
      </text>
      {banned > 0.001 ? (
        <g opacity={clamp01(banned)}>
          <circle cx={x} cy={y} r={h * 1.15} fill="none" stroke={BAD} strokeWidth={6} />
          <line x1={x - h * 0.8} y1={y + h * 0.8} x2={x + h * 0.8} y2={y - h * 0.8} stroke={BAD} strokeWidth={6} strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
}

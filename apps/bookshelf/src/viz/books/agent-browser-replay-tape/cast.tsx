// Agent Browser & the Replay Tape: the recurring cast. The run (a rounded browser window with a teal dot), the tape
// (a dark film strip with a teal rim, sprocket holes and a REC dot), the tape's marks, the reel the tape winds into,
// the video (an amber filmstrip with a play triangle), the failure (a red box with a cross), the glowing token and a
// few small icons. Every chapter draws them from here so they keep one look, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette (look.cast in the plan): teal is Replay, amber is the local video, red is a failure, green a passed check.
// ---------------------------------------------------------------------------
export const RUN = '#e8eef2'; // the browser window's frame
export const TAPE = '#198a8a'; // the tape
export const TAPE_LIT = '#3cc9bd'; // the tape's rim, and teal text that must read on the dark
export const REC = '#7ff7ea'; // the REC dot when it is lit
export const VIDEO = '#e0a030'; // the local video
export const VIDEO_LIT = '#f3b84e';
export const FAIL = '#d6453d'; // every error and failed request
export const FAIL_LIT = '#ff6f63'; // red text
export const OK = '#34d399'; // a check that passed
export const WAIT = '#7fa3c8'; // still being written: busy, neither right nor wrong
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';

/** The four kinds of mark on the tape (chapter 2). Interaction is violet so that amber keeps meaning the video. */
export const MARK = {
  nav: '#5eead4',
  render: '#60a5fa',
  act: '#c4b5fd',
  fail: FAIL,
} as const;
export type MarkKind = keyof typeof MARK;

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** progress of item i of n, from one channel running 0..1 */
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
/** the first part of a string, from a 0..1 progress */
export const typed = (s: string, u: number): string => {
  const a = Array.from(s);
  return a.slice(0, Math.round(clamp(u) * a.length)).join('');
};
/** monospace advance, in stage units */
export const monoW = (size: number, chars: number): number => size * 0.602 * chars;
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = clamp(u);
  return `#${pa.map((v, k) => Math.round(v + (pb[k] - v) * c).toString(16).padStart(2, '0')).join('')}`;
};

// ---------------------------------------------------------------------------
// Text with a dark halo so it reads on any of the reader's backgrounds.
// ---------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  halo = true,
  spacing,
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
  mono?: boolean;
  halo?: boolean;
  spacing?: number;
  italic?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      letterSpacing={spacing}
      style={halo ? { paintOrder: 'stroke', stroke: HALO, strokeWidth: size * 0.18, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** Shared gradients. Same ids and content in every chapter, so drawing them twice is harmless. */
export function CastDefs() {
  return (
    <defs>
      <linearGradient id="agent-browser-replay-tape-window" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#1d2f3c" />
        <stop offset="1" stopColor="#0d1820" />
      </linearGradient>
      <linearGradient id="agent-browser-replay-tape-page" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#24394a" />
        <stop offset="1" stopColor="#172733" />
      </linearGradient>
      <linearGradient id="agent-browser-replay-tape-tape" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0f3a3b" />
        <stop offset="0.5" stopColor="#0a2629" />
        <stop offset="1" stopColor="#0d3234" />
      </linearGradient>
      <linearGradient id="agent-browser-replay-tape-tape-head" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#22706d" />
        <stop offset="1" stopColor="#0d3a3a" />
      </linearGradient>
      <linearGradient id="agent-browser-replay-tape-film" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a2a0c" />
        <stop offset="0.5" stopColor="#24190a" />
        <stop offset="1" stopColor="#36270c" />
      </linearGradient>
      <linearGradient id="agent-browser-replay-tape-frame" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#3d3220" />
        <stop offset="1" stopColor="#1e170c" />
      </linearGradient>
      <linearGradient id="agent-browser-replay-tape-fail" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#4a1715" />
        <stop offset="1" stopColor="#24090a" />
      </linearGradient>
      <radialGradient id="agent-browser-replay-tape-token" cx="0.38" cy="0.34" r="0.7">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.35" stopColor="#bdfaf2" />
        <stop offset="1" stopColor="#1f9a92" />
      </radialGradient>
      <radialGradient id="agent-browser-replay-tape-token-grey" cx="0.38" cy="0.34" r="0.7">
        <stop offset="0" stopColor="#f4f6f8" />
        <stop offset="0.4" stopColor="#b4bfca" />
        <stop offset="1" stopColor="#56626e" />
      </radialGradient>
      <radialGradient id="agent-browser-replay-tape-reel" cx="0.4" cy="0.36" r="0.75">
        <stop offset="0" stopColor="#1f5654" />
        <stop offset="1" stopColor="#0a2224" />
      </radialGradient>
      <radialGradient id="agent-browser-replay-tape-cloud" cx="0.45" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#1f4a4c" />
        <stop offset="1" stopColor="#0b2023" />
      </radialGradient>
    </defs>
  );
}

/** A soft round glow made of a few translucent circles. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} pointerEvents="none">
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.06} />
      <circle cx={x} cy={y} r={r * 0.68} fill={color} opacity={0.09} />
      <circle cx={x} cy={y} r={r * 0.4} fill={color} opacity={0.13} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The run: a big rounded browser window. Same shape everywhere; only its contents change.
// Drawn in its own w×h box from (x, y) = top-left. The content area starts at y + bar.
// ---------------------------------------------------------------------------
export function windowBar(h: number): number {
  return Math.max(18, Math.min(44, h * 0.11));
}

export function BrowserWindow({
  x,
  y,
  w,
  h,
  border = RUN,
  glow = 0,
  glowColor = TAPE_LIT,
  url,
  opacity = 1,
  dashed = false,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  border?: string;
  glow?: number;
  glowColor?: string;
  url?: string;
  opacity?: number;
  dashed?: boolean;
  children?: ReactNode;
}) {
  if (opacity <= 0.01 || w < 2 || h < 1) return null;
  const bar = windowBar(h);
  const r = Math.min(18, h * 0.08, w * 0.06);
  const sw = Math.max(1.5, Math.min(3.5, w / 220));
  const dot = bar * 0.2;
  return (
    <g opacity={Math.min(1, opacity)}>
      {glow > 0.01 && (
        <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={r + 8} fill="none" stroke={glowColor} strokeWidth={10} opacity={0.22 * glow} />
      )}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={dashed ? 'none' : 'url(#agent-browser-replay-tape-window)'} stroke={border} strokeWidth={sw} strokeDasharray={dashed ? `${sw * 5} ${sw * 4}` : undefined} />
      {!dashed && h > bar * 1.5 && (
        <>
          <line x1={x + sw} x2={x + w - sw} y1={y + bar} y2={y + bar} stroke={border} strokeWidth={sw * 0.6} opacity={0.45} />
          <circle cx={x + bar * 0.62} cy={y + bar / 2} r={dot} fill={TAPE_LIT} />
          <rect x={x + bar * 1.3} y={y + bar * 0.24} width={Math.max(0, w - bar * 1.3 - bar * 0.6)} height={bar * 0.52} rx={bar * 0.26} fill="#0a141b" stroke={border} strokeOpacity={0.25} strokeWidth={1} />
          {url && bar >= 41 && (
            <text x={x + bar * 1.3 + bar * 0.45} y={y + bar * 0.5 + bar * 0.17} fontSize={bar * 0.44} fontFamily={MONO} fill={DIM}>
              {url}
            </text>
          )}
        </>
      )}
      {children}
    </g>
  );
}

/** A simple page drawn in a window's content area: a header, a few text lines, an image and a button. */
export function PageSketch({
  x,
  y,
  w,
  h,
  fill = 1,
  variant = 0,
  opacity = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0..1, how much of the page has drawn in, top to bottom */
  fill?: number;
  variant?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01 || fill <= 0.01) return null;
  const pad = w * 0.06;
  const parts = pageParts(x, y, w, h, variant);
  return (
    <g opacity={Math.min(1, opacity)}>
      {parts.map((p, i) => {
        const u = clamp((fill * (parts.length + 2) - i) / 2);
        if (u <= 0) return null;
        return <rect key={i} x={p.x} y={p.y} width={p.w * u} height={p.h} rx={Math.min(p.h / 2, pad * 0.4)} fill={p.color} opacity={p.o} />;
      })}
    </g>
  );
}

export interface PagePart {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  o: number;
}

/** The blocks a page is made of (used for drawing it and for breaking it into pieces). */
export function pageParts(x: number, y: number, w: number, h: number, variant = 0): PagePart[] {
  const pad = w * 0.06;
  const out: PagePart[] = [];
  out.push({ x: x + pad, y: y + h * 0.08, w: w * 0.42, h: h * 0.09, color: '#cfe3ea', o: 0.9 });
  if (variant === 0) {
    out.push({ x: x + pad, y: y + h * 0.25, w: w * 0.4, h: h * 0.4, color: '#2f6f7a', o: 0.9 });
    for (let i = 0; i < 4; i++) out.push({ x: x + w * 0.52, y: y + h * (0.27 + i * 0.1), w: w * (0.4 - (i % 2) * 0.1), h: h * 0.045, color: '#9fb3c2', o: 0.75 });
    out.push({ x: x + pad, y: y + h * 0.74, w: w * 0.62, h: h * 0.1, color: '#1b2c38', o: 1 });
    out.push({ x: x + w * 0.72, y: y + h * 0.74, w: w * 0.22, h: h * 0.1, color: TAPE_LIT, o: 0.9 });
  } else {
    for (let i = 0; i < 4; i++) {
      const yy = y + h * (0.25 + i * 0.17);
      out.push({ x: x + pad, y: yy, w: w * 0.14, h: h * 0.12, color: '#2f6f7a', o: 0.9 });
      out.push({ x: x + pad + w * 0.19, y: yy + h * 0.01, w: w * (0.55 - (i % 3) * 0.1), h: h * 0.045, color: '#cfe3ea', o: 0.8 });
      out.push({ x: x + pad + w * 0.19, y: yy + h * 0.07, w: w * 0.4, h: h * 0.035, color: '#9fb3c2', o: 0.6 });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// The tape: a dark film strip with a teal rim, sprocket holes top and bottom, and a head on the left with the REC dot.
// (x, y) is the top-left of the strip; the head sits to the left of x.
// ---------------------------------------------------------------------------
export const TAPE_HEAD = 76;

export function Tape({
  x,
  y,
  w,
  h,
  scroll = 0,
  rec = 0,
  pulse = 0,
  opacity = 1,
  head = true,
  clipId,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  /** sprocket offset in px; grows while the tape runs */
  scroll?: number;
  /** 0..1, how lit the REC dot is */
  rec?: number;
  /** 0..1, the dot's breathing */
  pulse?: number;
  opacity?: number;
  head?: boolean;
  /** a unique id for the strip's clip path */
  clipId: string;
}) {
  if (opacity <= 0.01 || w <= 1) return null;
  const hole = Math.max(6, h * 0.085);
  const pitch = hole * 2.6;
  const rowTop = y + h * 0.07;
  const rowBot = y + h - h * 0.07 - hole * 0.7;
  const off = ((scroll % pitch) + pitch) % pitch;
  const holes: ReactNode[] = [];
  const n = Math.ceil(w / pitch) + 2;
  for (let i = -1; i < n; i++) {
    const hx = x + i * pitch - off + pitch * 0.3;
    if (hx < x - hole * 1.2 || hx > x + w) continue;
    holes.push(<rect key={`t${i}`} x={hx} y={rowTop} width={hole} height={hole * 0.7} rx={hole * 0.18} fill="#06191b" stroke={TAPE_LIT} strokeOpacity={0.35} strokeWidth={1} />);
    holes.push(<rect key={`b${i}`} x={hx} y={rowBot} width={hole} height={hole * 0.7} rx={hole * 0.18} fill="#06191b" stroke={TAPE_LIT} strokeOpacity={0.35} strokeWidth={1} />);
  }
  const hr = Math.min(TAPE_HEAD, h) * 0.5;
  const dotR = Math.max(7, h * 0.11);
  const dcx = x - hr * 0.9;
  const dcy = y + h / 2;
  return (
    <g opacity={Math.min(1, opacity)}>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill="url(#agent-browser-replay-tape-tape)" />
      <g clipPath={`url(#${clipId})`}>{holes}</g>
      <line x1={x} x2={x + w} y1={y + h * 0.2} y2={y + h * 0.2} stroke={TAPE_LIT} strokeOpacity={0.25} strokeWidth={1} />
      <line x1={x} x2={x + w} y1={y + h * 0.8} y2={y + h * 0.8} stroke={TAPE_LIT} strokeOpacity={0.25} strokeWidth={1} />
      <line x1={x} x2={x + w} y1={y} y2={y} stroke={TAPE_LIT} strokeWidth={2.5} />
      <line x1={x} x2={x + w} y1={y + h} y2={y + h} stroke={TAPE_LIT} strokeWidth={2.5} />
      {head && (
        <g>
          <rect x={x - hr * 1.8} y={y - 6} width={hr * 1.8 + 4} height={h + 12} rx={12} fill="url(#agent-browser-replay-tape-tape-head)" stroke={TAPE_LIT} strokeWidth={2.5} />
          <Glow x={dcx} y={dcy} r={dotR * 4} color={REC} opacity={rec * (0.6 + 0.4 * pulse)} />
          <circle cx={dcx} cy={dcy} r={dotR} fill={mixHex('#0d2a2b', REC, rec)} stroke={REC} strokeOpacity={0.5 + 0.5 * rec} strokeWidth={2} />
          {h >= 90 && (
            <text x={dcx} y={dcy + dotR + 26} fontSize={20} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={rec > 0.5 ? REC : DIM} letterSpacing={1.5}>
              REC
            </text>
          )}
        </g>
      )}
    </g>
  );
}

/** One mark on the tape: a tall rounded tick with a soft glow. */
export function Tick({ x, cy, h, color, glow = 0, opacity = 1, w = 14 }: { x: number; cy: number; h: number; color: string; glow?: number; opacity?: number; w?: number }) {
  if (opacity <= 0.01 || h <= 0.5) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x - w * 1.3} y={cy - h / 2 - 6} width={w * 2.6} height={h + 12} rx={w * 1.3} fill={color} opacity={0.12 + 0.28 * glow} />
      <rect x={x - w / 2} y={cy - h / 2} width={w} height={h} rx={w / 2} fill={color} />
      <rect x={x - w / 2 + 2.5} y={cy - h / 2 + 4} width={w * 0.28} height={Math.max(0, h - 8)} rx={w * 0.14} fill="#ffffff" opacity={0.35} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The failure: a red box with a thick red edge and a cross.
// ---------------------------------------------------------------------------
export function Cross({ x, y, r, color = FAIL_LIT, width, opacity = 1 }: { x: number; y: number; r: number; color?: string; width?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const sw = width ?? Math.max(3, r * 0.32);
  return (
    <g opacity={Math.min(1, opacity)} stroke={color} strokeWidth={sw} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x + r} y2={y + r} />
      <line x1={x - r} y1={y + r} x2={x + r} y2={y - r} />
    </g>
  );
}

export function Check({ x, y, r, color = OK, opacity = 1, progress = 1 }: { x: number; y: number; r: number; color?: string; opacity?: number; progress?: number }) {
  if (opacity <= 0.01 || progress <= 0.01) return null;
  const len = r * 3.2;
  return (
    <path
      d={`M ${x - r} ${y + r * 0.05} L ${x - r * 0.3} ${y + r * 0.7} L ${x + r} ${y - r * 0.7}`}
      fill="none"
      stroke={color}
      strokeWidth={Math.max(3, r * 0.34)}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp(progress))}
      opacity={Math.min(1, opacity)}
    />
  );
}

export function FailBox({ x, y, w, h, opacity = 1, children }: { x: number; y: number; w: number; h: number; opacity?: number; children?: ReactNode }) {
  if (opacity <= 0.01 || w < 2 || h < 2) return null;
  const sw = Math.max(3, Math.min(8, Math.min(w, h) * 0.05));
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={18} fill={FAIL} opacity={0.12} />
      <rect x={x} y={y} width={w} height={h} rx={12} fill="url(#agent-browser-replay-tape-fail)" stroke={FAIL} strokeWidth={sw} />
      {children}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The glowing token: the run, travelling.
// ---------------------------------------------------------------------------
export function Token({
  x,
  y,
  r,
  grey = false,
  hollow = 0,
  flash = 0,
  bright = 0,
  opacity = 1,
}: {
  x: number;
  y: number;
  r: number;
  grey?: boolean;
  /** 0..1, a dark gap opening in its chest (something missing) */
  hollow?: number;
  /** 0..1, a red flash */
  flash?: number;
  /** 0..1, extra glow */
  bright?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01 || r <= 0.5) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <Glow x={x} y={y} r={r * (3 + bright * 1.5)} color={grey ? '#c8d2dc' : REC} opacity={0.7 + bright * 0.6} />
      <circle cx={x} cy={y} r={r} fill={grey ? 'url(#agent-browser-replay-tape-token-grey)' : 'url(#agent-browser-replay-tape-token)'} />
      {hollow > 0.01 && <circle cx={x} cy={y + r * 0.05} r={r * 0.48 * hollow} fill="#071014" stroke={FAIL_LIT} strokeWidth={Math.max(1.5, r * 0.07)} strokeDasharray={`${r * 0.2} ${r * 0.14}`} />}
      {flash > 0.01 && (
        <>
          <circle cx={x} cy={y} r={r * (1 + flash * 1.2)} fill="none" stroke={FAIL_LIT} strokeWidth={Math.max(2, r * 0.18)} opacity={flash} />
          <circle cx={x} cy={y} r={r} fill={FAIL} opacity={flash * 0.6} />
        </>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The reel: the tape of one whole run, wound up.
// ---------------------------------------------------------------------------
export function Reel({
  x,
  y,
  r,
  spin = 0,
  wound = 1,
  rim = TAPE_LIT,
  opacity = 1,
}: {
  x: number;
  y: number;
  r: number;
  /** turns */
  spin?: number;
  /** 0..1, how much tape is wound on */
  wound?: number;
  rim?: string;
  opacity?: number;
}) {
  if (opacity <= 0.01 || r <= 1) return null;
  const inner = r * 0.3;
  const outer = inner + (r * 0.84 - inner) * clamp(wound);
  const rings: ReactNode[] = [];
  const nr = Math.max(0, Math.floor((outer - inner) / Math.max(3, r * 0.05)));
  for (let i = 1; i <= nr; i++) {
    const rr = inner + ((outer - inner) * i) / (nr + 1);
    rings.push(<circle key={i} cx={x} cy={y} r={rr} fill="none" stroke={TAPE_LIT} strokeOpacity={0.16} strokeWidth={1} />);
  }
  const a0 = spin * Math.PI * 2;
  const holes: ReactNode[] = [];
  for (let k = 0; k < 3; k++) {
    const a = a0 + (k * Math.PI * 2) / 3;
    holes.push(<circle key={k} cx={x + Math.cos(a) * inner * 0.55} cy={y + Math.sin(a) * inner * 0.55} r={inner * 0.22} fill="#061416" />);
  }
  const ticks: ReactNode[] = [];
  for (let k = 0; k < 12; k++) {
    const a = a0 + (k * Math.PI * 2) / 12;
    ticks.push(
      <line key={k} x1={x + Math.cos(a) * r * 0.9} y1={y + Math.sin(a) * r * 0.9} x2={x + Math.cos(a) * r * 0.96} y2={y + Math.sin(a) * r * 0.96} stroke={rim} strokeOpacity={0.5} strokeWidth={2} />,
    );
  }
  return (
    <g opacity={Math.min(1, opacity)}>
      <Glow x={x} y={y} r={r * 1.6} color={rim} opacity={0.5} />
      <circle cx={x} cy={y} r={r} fill="url(#agent-browser-replay-tape-reel)" stroke={rim} strokeWidth={Math.max(2, r * 0.035)} />
      {ticks}
      {outer > inner + 1 && <circle cx={x} cy={y} r={outer} fill="#0b2f30" stroke={TAPE_LIT} strokeOpacity={0.6} strokeWidth={1.5} />}
      {rings}
      <circle cx={x} cy={y} r={inner} fill="#16413f" stroke={rim} strokeWidth={Math.max(1.5, r * 0.025)} />
      {holes}
      <circle cx={x} cy={y} r={inner * 0.16} fill={rim} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The video: identical small screen-shaped frames in a row, a filmstrip, with a play triangle at its right end.
// ---------------------------------------------------------------------------
export function filmFrameX(x: number, i: number, fw: number, gap: number): number {
  return x + gap + i * (fw + gap);
}

export function FilmStrip({
  x,
  y,
  fw,
  fh,
  n,
  gap = 14,
  filled = 0,
  scroll = 0,
  play = 1,
  opacity = 1,
  frame,
  clipId,
  width,
}: {
  x: number;
  y: number;
  fw: number;
  fh: number;
  /** frame slots drawn */
  n: number;
  gap?: number;
  /** how many of them have a picture (fractional: the last one is drawing in) */
  filled?: number;
  /** sprocket offset, px */
  scroll?: number;
  /** 0..1, the play triangle */
  play?: number;
  opacity?: number;
  /** draws frame i's picture inside (fx, fy, fw, fh) */
  frame?: (i: number, fx: number, fy: number, w: number, h: number) => ReactNode;
  clipId: string;
  /** strip width, if it should not be n frames long */
  width?: number;
}) {
  if (opacity <= 0.01) return null;
  const band = fh * 0.24;
  const h = fh + band * 2;
  const w = width ?? gap + n * (fw + gap);
  const hole = band * 0.42;
  const pitch = hole * 2.3;
  const off = ((scroll % pitch) + pitch) % pitch;
  const holes: ReactNode[] = [];
  for (let i = -1; i * pitch < w + pitch; i++) {
    const hx = x + i * pitch + off;
    if (hx < x || hx > x + w - hole) continue;
    holes.push(<rect key={`t${i}`} x={hx} y={y + band * 0.3} width={hole} height={band * 0.4} rx={2} fill="#120c03" />);
    holes.push(<rect key={`b${i}`} x={hx} y={y + h - band * 0.7} width={hole} height={band * 0.4} rx={2} fill="#120c03" />);
  }
  const cells: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const fx = filmFrameX(x, i, fw, gap);
    if (fx + fw > x + w + 0.5) break;
    const fy = y + band;
    const u = clamp(filled - i);
    cells.push(
      <g key={i}>
        <rect x={fx} y={fy} width={fw} height={fh} rx={Math.min(8, fw * 0.06)} fill="url(#agent-browser-replay-tape-frame)" stroke={VIDEO} strokeOpacity={0.35 + 0.5 * u} strokeWidth={1.5} />
        {u > 0.01 && frame && <g opacity={u}>{frame(i, fx, fy, fw, fh)}</g>}
      </g>,
    );
  }
  const tri = h * 0.36;
  return (
    <g opacity={Math.min(1, opacity)}>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="url(#agent-browser-replay-tape-film)" stroke={VIDEO} strokeWidth={2.5} />
      <g clipPath={`url(#${clipId})`}>
        {holes}
        {cells}
      </g>
      {play > 0.01 && (
        <g opacity={clamp(play)} transform={`translate(${x + w + tri * 0.55 + 10}, ${y + h / 2}) scale(${0.6 + 0.4 * clamp(play)})`}>
          <circle r={tri * 0.95} fill="#2a1e08" stroke={VIDEO} strokeWidth={2.5} />
          <path d={`M ${-tri * 0.32} ${-tri * 0.45} L ${tri * 0.5} 0 L ${-tri * 0.32} ${tri * 0.45} Z`} fill={VIDEO_LIT} />
        </g>
      )}
    </g>
  );
}

/** A file icon: a page with a folded corner. (x, y) top-left. */
export function FileIcon({
  x,
  y,
  w,
  h,
  color = VIDEO,
  opacity = 1,
  dashed = false,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  opacity?: number;
  dashed?: boolean;
  children?: ReactNode;
}) {
  if (opacity <= 0.01 || w < 2) return null;
  const f = Math.min(w, h) * 0.24;
  const d = `M ${x} ${y + 8} Q ${x} ${y} ${x + 8} ${y} L ${x + w - f} ${y} L ${x + w} ${y + f} L ${x + w} ${y + h - 8} Q ${x + w} ${y + h} ${x + w - 8} ${y + h} L ${x + 8} ${y + h} Q ${x} ${y + h} ${x} ${y + h - 8} Z`;
  return (
    <g opacity={Math.min(1, opacity)}>
      <path d={d} fill={dashed ? 'none' : 'url(#agent-browser-replay-tape-frame)'} stroke={color} strokeWidth={3} strokeDasharray={dashed ? '10 8' : undefined} />
      {!dashed && <path d={`M ${x + w - f} ${y} L ${x + w - f} ${y + f} L ${x + w} ${y + f}`} fill="none" stroke={color} strokeWidth={2.5} />}
      {children}
    </g>
  );
}

/** A play triangle in a circle. */
export function PlayBadge({ x, y, r, color = VIDEO_LIT, opacity = 1 }: { x: number; y: number; r: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r} fill="#2a1e08" stroke={color} strokeWidth={2.5} />
      <path d={`M ${x - r * 0.32} ${y - r * 0.46} L ${x + r * 0.52} ${y} L ${x - r * 0.32} ${y + r * 0.46} Z`} fill={color} />
    </g>
  );
}

/** A key icon (bow on the left, bit pointing right). (x, y) is the bow's centre. */
export function KeyIcon({ x, y, s, color = INK, opacity = 1 }: { x: number; y: number; s: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} fill="none" stroke={color} strokeWidth={Math.max(2.5, s * 0.14)} strokeLinecap="round" strokeLinejoin="round">
      <circle cx={x} cy={y} r={s * 0.5} />
      <circle cx={x} cy={y} r={s * 0.16} fill={color} />
      <path d={`M ${x + s * 0.5} ${y} L ${x + s * 1.9} ${y} M ${x + s * 1.5} ${y} L ${x + s * 1.5} ${y + s * 0.42} M ${x + s * 1.85} ${y} L ${x + s * 1.85} ${y + s * 0.32}`} />
    </g>
  );
}

/** A rounded chip with mono text in it. Returns its width so callers can line things up. */
export function chipWidth(text: string, size: number): number {
  return monoW(size, Array.from(text).length) + size * 1.1;
}

export function Chip({
  x,
  y,
  text,
  size = 28,
  color = TAPE_LIT,
  fill = '#0b2526',
  textColor,
  anchor = 'middle',
  opacity = 1,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  fill?: string;
  textColor?: string;
  anchor?: 'start' | 'middle';
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = chipWidth(text, size);
  const h = size * 1.6;
  const left = anchor === 'middle' ? x - w / 2 : x;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={left} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={color} strokeWidth={2.5} />
      <text x={left + w / 2} y={y + size * 0.35} fontSize={size} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={textColor ?? color}>
        {text}
      </text>
    </g>
  );
}

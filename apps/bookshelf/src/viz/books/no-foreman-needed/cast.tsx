// No Foreman Needed: the recurring cast. The worker dot, the lead with its double ring, the gap, the pinned note,
// the film strip of the half-built video program, and a seeded tree of teammates that grows out of one dot.
import type { ReactNode } from 'react';
import { hierarchy, tree as d3tree } from 'd3';
import { colors, mulberry32 } from '../../core';

// ───────────────────────── palette ─────────────────────────

export const FONT = colors.font.ui;
export const INK = '#f3ede2'; // near-white text
export const QUIET = '#b9b0a0'; // secondary words
export const AMBER = '#f2b84b'; // workers, built things, light: what is right
export const LEAD = '#8ecbff'; // the lead agent
export const CREAM = '#efe3c8'; // notes
export const RUST = '#ef6a48'; // trouble: missing, stale, ignored
export const DIMDOT = '#5b4c33'; // a retired worker
export const WAITC = '#a8a194'; // a waiting worker's grey ring
export const FILM = '#1b140c';

// ───────────────────────── small math ─────────────────────────

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Progress of item i of n, all driven by one channel p in [0, 1]. */
export const stag = (p: number, i: number, n: number, spread = 2) => clamp(p * (n + spread) - i);

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a: string, b: string, u: number): string {
  const A = hexRgb(a);
  const B = hexRgb(b);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], clamp(u))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ───────────────────────── words ─────────────────────────

export function Label({
  x,
  y,
  text,
  size = 30,
  color = INK,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  spacing = 0,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  spacing?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      opacity={clamp(opacity)}
      fontFamily={FONT}
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      letterSpacing={spacing}
      dominantBaseline="middle"
    >
      {text}
    </text>
  );
}

// ───────────────────────── the worker ─────────────────────────

/**
 * A worker: a round dot with a thin ring. `lit` 1 is working, 0 retired. `wait` greys the ring and slows it to a
 * breath (`phase` is the chapter's running clock). `inner` lights a second, smaller ring: the organizer in it.
 */
export function Worker({
  x,
  y,
  r = 9,
  lit = 1,
  wait = 0,
  phase = 0,
  inner = 0,
  opacity = 1,
  glow = 0,
  color = AMBER,
  shade,
}: {
  /** id of a <Shade> gradient, for a lit sphere */
  shade?: string;
  x: number;
  y: number;
  r?: number;
  lit?: number;
  wait?: number;
  phase?: number;
  inner?: number;
  opacity?: number;
  glow?: number;
  color?: string;
}) {
  if (opacity <= 0.01 || r <= 0.2) return null;
  const breath = wait > 0 ? 0.5 + 0.5 * Math.sin(phase * 2.2) : 0;
  const body = mix(DIMDOT, color, lit * (1 - 0.55 * wait) + wait * 0.25 * breath);
  const ringC = mix(mix(DIMDOT, color, lit), WAITC, wait);
  const ringR = r + 5 + wait * breath * 3;
  const halo = clamp(lit * (1 - wait) * 0.55 + glow);
  return (
    <g opacity={clamp(opacity)}>
      {halo > 0.02 && <circle cx={x} cy={y} r={r * 2.6} fill={color} opacity={0.12 * halo} />}
      {halo > 0.02 && <circle cx={x} cy={y} r={r * 1.7} fill={color} opacity={0.16 * halo} />}
      <circle cx={x} cy={y} r={ringR} fill="none" stroke={ringC} strokeWidth={1.6} opacity={0.85} />
      <circle cx={x} cy={y} r={r} fill={body} />
      {shade && <circle cx={x} cy={y} r={r} fill={`url(#${shade})`} />}
      {inner > 0.01 && (
        <circle cx={x} cy={y} r={r * 0.5} fill="none" stroke="#fff6dd" strokeWidth={1.8} opacity={0.85 * inner} />
      )}
      {!shade && lit > 0.4 && <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.32} fill="#fff6dd" opacity={0.55 * lit * (1 - wait)} />}
    </g>
  );
}

/** The gradient that turns a worker's flat disc into a lit sphere. Put one in each chapter, with its own id. */
export function Shade({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={id} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#fffbe8" stopOpacity="0.75" />
        <stop offset="0.28" stopColor="#fff3d0" stopOpacity="0.12" />
        <stop offset="0.7" stopColor="#000" stopOpacity="0.05" />
        <stop offset="1" stopColor="#000" stopOpacity="0.45" />
      </radialGradient>
    </defs>
  );
}

/** A warm light behind the team; it widens as the team grows. */
export function NestGlow({ id, x, y, r, opacity = 1 }: { id: string; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.01 || r <= 1) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={id} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={AMBER} stopOpacity="0.2" />
          <stop offset="0.45" stopColor={AMBER} stopOpacity="0.07" />
          <stop offset="1" stopColor={AMBER} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={x} cy={y} rx={r * 1.45} ry={r} fill={`url(#${id})`} />
    </g>
  );
}

/** The pause mark that sits beside a waiting worker. */
export function PauseMark({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-7} y={-9} width={5} height={18} rx={1.5} fill={WAITC} />
      <rect x={2} y={-9} width={5} height={18} rx={1.5} fill={WAITC} />
    </g>
  );
}

/** The lead: a larger blue dot wearing a double ring. */
export function Lead({ x, y, r = 16, opacity = 1, glow = 0.5 }: { x: number; y: number; r?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={clamp(opacity)}>
      <circle cx={x} cy={y} r={r * 3} fill={LEAD} opacity={0.08 * glow} />
      <circle cx={x} cy={y} r={r * 2} fill={LEAD} opacity={0.12 * glow} />
      <circle cx={x} cy={y} r={r + 6} fill="none" stroke={LEAD} strokeWidth={1.8} />
      <circle cx={x} cy={y} r={r + 12} fill="none" stroke={LEAD} strokeWidth={1.4} opacity={0.7} />
      <circle cx={x} cy={y} r={r} fill={LEAD} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.3} fill="#f2f9ff" opacity={0.6} />
    </g>
  );
}

/** A small flag on a pole, raised by whoever reports a problem. `up` 0..1 raises it. */
export function Flag({ x, y, up = 1, s = 1, color = RUST }: { x: number; y: number; up?: number; s?: number; color?: string }) {
  if (up <= 0.01) return null;
  const h = 30 * up;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={clamp(up * 2)}>
      <line x1={0} y1={0} x2={0} y2={-h - 6} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <path d={`M0,${-h - 6} L${20 * up},${-h + 1} L0,${-h + 8} Z`} fill={color} />
    </g>
  );
}

/**
 * A pinned note: a cream card with two ruled lines. `stale` turns it rust. `text` replaces the ruled lines with
 * handwriting; `write` 0..1 reveals it letter by letter.
 */
export function Note({
  x,
  y,
  w = 120,
  h = 80,
  stale = 0,
  rot = 0,
  opacity = 1,
  glow = 0,
  text,
  write = 1,
  textSize = 24,
  lines = 2,
  icon,
}: {
  /** a small drawing instead of ruled lines: two teammates joined (a deal), or a star (a finding) */
  icon?: 'deal' | 'find';
  x: number;
  y: number;
  w?: number;
  h?: number;
  stale?: number;
  rot?: number;
  opacity?: number;
  glow?: number;
  text?: string;
  write?: number;
  textSize?: number;
  lines?: number;
}) {
  if (opacity <= 0.01) return null;
  const card = mix(CREAM, '#c4553a', stale);
  const ink = mix('#6b5a3e', '#3a1308', stale);
  const shown = text ? text.slice(0, Math.round(text.length * clamp(write))) : '';
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={clamp(opacity)}>
      {glow > 0.01 && <rect x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} rx={18} fill={stale > 0.5 ? RUST : CREAM} opacity={0.18 * glow} />}
      <rect x={-w / 2 + 3} y={-h / 2 + 5} width={w} height={h} rx={4} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill={card} />
      {icon === 'deal' && (
        <g stroke={ink} strokeWidth={3} fill="none">
          <circle cx={-w * 0.18} cy={4} r={h * 0.12} fill={ink} />
          <circle cx={w * 0.18} cy={4} r={h * 0.12} fill={ink} />
          <line x1={-w * 0.18} x2={w * 0.18} y1={4} y2={4} />
        </g>
      )}
      {icon === 'find' && (
        <path
          d={Array.from({ length: 10 }, (_, k) => {
            const a = -Math.PI / 2 + (k * Math.PI) / 5;
            const rr = (k % 2 ? 0.42 : 1) * h * 0.26;
            return `${k ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(1)},${(6 + Math.sin(a) * rr).toFixed(1)}`;
          }).join('') + 'Z'}
          fill={ink}
        />
      )}
      {!text &&
        !icon &&
        Array.from({ length: lines }, (_, i) => {
          const ly = -h / 2 + (h * (i + 1.2)) / (lines + 1.2);
          return <line key={i} x1={-w / 2 + 14} x2={w / 2 - 14 - (i === lines - 1 ? w * 0.22 : 0)} y1={ly} y2={ly} stroke={ink} strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />;
        })}
      {text && (
        <text x={0} y={4} fill={ink} fontFamily={FONT} fontSize={textSize} fontWeight={700} textAnchor="middle" dominantBaseline="middle">
          {shown}
        </text>
      )}
      <circle cx={0} cy={-h / 2 + 8} r={5} fill={stale > 0.5 ? '#5a1b0c' : '#b0472c'} />
      <circle cx={-1.5} cy={-h / 2 + 6.5} r={1.6} fill="#fff" opacity={0.5} />
    </g>
  );
}

// ───────────────────────── the film strip ─────────────────────────

/** The strip is drawn in its own units: 900 wide, 240 tall, centred on 0,0. */
export const SW = 900;
export const SH = 240;
const FRAMES = 8;
const FW = SW / FRAMES;
export const PIC = { y0: -86, y1: 18 };
export const SND = { y0: 30, y1: 86 };
/** The picture gap is frame 5; the sound gap sits under frame 2. */
export const PIC_GAP = { x0: -SW / 2 + 5 * FW, x1: -SW / 2 + 6 * FW, cx: -SW / 2 + 5.5 * FW, cy: (PIC.y0 + PIC.y1) / 2 };
export const SND_GAP = { x0: -SW / 2 + 2 * FW, x1: -SW / 2 + 3 * FW, cx: -SW / 2 + 2.5 * FW, cy: (SND.y0 + SND.y1) / 2 };
/** The thin band between the two tracks, where workers stand. */
export const BAND_Y = 24;

const sprocketPath = (() => {
  let d = '';
  for (let x = -SW / 2 + 12; x < SW / 2 - 8; x += 30) {
    for (const y of [-111, 99]) d += `M${x},${y + 2}q0,-2 2,-2h10q2,0 2,2v8q0,2 -2,2h-10q-2,0 -2,-2z`;
  }
  return d;
})();

/** The sound wave, one bar every 6 units: a sum of slow sines so it reads like speech or music. */
const WAVE = Array.from({ length: SW / 6 }, (_, i) => {
  const x = -SW / 2 + 3 + i * 6;
  const u = i / (SW / 6);
  const env = 0.35 + 0.65 * Math.abs(Math.sin(u * Math.PI * 7.3 + 0.6)) * (0.6 + 0.4 * Math.sin(u * 23.1));
  const a = Math.abs(Math.sin(i * 0.9) * 0.6 + Math.sin(i * 0.37 + 1.3) * 0.4);
  return { x, h: 4 + 22 * clamp(env * (0.35 + 0.65 * a)) };
});
function wavePath(from: number, to: number) {
  let d = '';
  const mid = (SND.y0 + SND.y1) / 2;
  for (const b of WAVE) if (b.x >= from && b.x < to) d += `M${b.x},${mid - b.h}V${mid + b.h}`;
  return d;
}
const WAVE_SEGS = Array.from({ length: FRAMES }, (_, f) => wavePath(-SW / 2 + f * FW, -SW / 2 + (f + 1) * FW));

/** The frames show a little sunrise, a sun climbing frame by frame over a hill. */
const FRAME_ART = Array.from({ length: FRAMES }, (_, f) => {
  const x0 = -SW / 2 + f * FW + 5;
  const w = FW - 10;
  const sunX = x0 + w * (0.3 + 0.05 * f);
  const sunY = PIC.y1 - 26 - f * 6.5;
  const hill = `M${x0},${PIC.y1 - 4} Q${x0 + w * 0.3},${PIC.y1 - 34} ${x0 + w * 0.55},${PIC.y1 - 22} T${x0 + w},${PIC.y1 - 30} V${PIC.y1 - 4} Z`;
  return { x0, w, sunX, sunY, hill };
});

export function FilmStrip({
  id,
  x,
  y,
  s = 1,
  opacity = 1,
  built = 1,
  gapOpen = [0, 0],
  gapFill = [0, 0],
  glow = 0,
  dim = 0,
  phase = 0,
  bodyDx = 0,
  outline = 0,
  focusGap = 0,
  children,
}: {
  /** keeps the picture gap bright while the rest dims */
  focusGap?: number;
  /** unique prefix for gradient ids */
  id: string;
  x: number;
  y: number;
  s?: number;
  opacity?: number;
  /** how much of the program is built, 0..1, left to right (the gaps excepted) */
  built?: number;
  /** the two gaps shown as holes: [picture, sound] */
  gapOpen?: [number, number];
  /** the two gaps filled with light */
  gapFill?: [number, number];
  /** the whole strip glowing, end to end */
  glow?: number;
  /** dims the built frames */
  dim?: number;
  phase?: number;
  /** slides the body only (not the children) */
  bodyDx?: number;
  /** how much the outline is a dotted drawing rather than a solid object (1 = dotted only) */
  outline?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const lightK = 1 - 0.7 * dim;
  const frameLit = (f: number) => {
    const gapPic = f === 5;
    if (gapPic) return 0;
    return clamp(built * FRAMES - f) * lightK;
  };
  const sndLit = (f: number) => (f === 2 ? 0 : clamp(built * FRAMES - f) * lightK);
  const solid = 1 - outline;
  const sky = `${id}-sky`;
  const body = `${id}-body`;
  const halo = `${id}-halo`;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={clamp(opacity)}>
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffcf73" />
          <stop offset="0.55" stopColor="#e8893d" />
          <stop offset="1" stopColor="#7a3420" />
        </linearGradient>
        <linearGradient id={body} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c2114" />
          <stop offset="0.5" stopColor={FILM} />
          <stop offset="1" stopColor="#0d0905" />
        </linearGradient>
        <radialGradient id={halo} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={AMBER} stopOpacity="0.5" />
          <stop offset="0.6" stopColor={AMBER} stopOpacity="0.12" />
          <stop offset="1" stopColor={AMBER} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={`translate(${bodyDx},0)`}>
        {glow > 0.01 && <ellipse cx={0} cy={0} rx={SW * 0.72} ry={SH * 1.1} fill={`url(#${halo})`} opacity={glow} />}
        {/* the dotted drawing of the strip, before it is built */}
        {outline > 0.01 && (
          <rect x={-SW / 2} y={-SH / 2} width={SW} height={SH} rx={14} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" opacity={0.75 * outline} />
        )}
        <g opacity={solid}>
          <rect x={-SW / 2} y={-SH / 2} width={SW} height={SH} rx={14} fill={`url(#${body})`} />
          <rect x={-SW / 2} y={-SH / 2} width={SW} height={SH} rx={14} fill="none" stroke={AMBER} strokeWidth={1.5} opacity={0.3 + 0.5 * glow} />
          <path d={sprocketPath} fill="#050302" opacity={0.85} />
        </g>
        {/* picture frames */}
        {FRAME_ART.map((a, f) => {
          const lit = frameLit(f);
          const isGap = f === 5;
          return (
            <g key={f}>
              {!isGap && lit < 0.99 && (
                <rect x={a.x0} y={PIC.y0} width={a.w} height={PIC.y1 - PIC.y0} rx={3} fill="none" stroke={AMBER} strokeWidth={1.5} strokeDasharray="2 6" strokeLinecap="round" opacity={0.6 * (1 - lit / lightK)} />
              )}
              {lit > 0.01 && (
                <g opacity={lit}>
                  <rect x={a.x0} y={PIC.y0} width={a.w} height={PIC.y1 - PIC.y0} rx={3} fill={`url(#${sky})`} />
                  <circle cx={a.sunX} cy={a.sunY} r={11} fill="#fff1c4" />
                  <path d={a.hill} fill="#3a1b10" />
                </g>
              )}
            </g>
          );
        })}
        {/* sound track */}
        {Array.from({ length: FRAMES }, (_, f) => {
          const lit = sndLit(f);
          const x0 = -SW / 2 + f * FW + 5;
          return (
            <g key={f}>
              {f !== 2 && lit < 0.99 && (
                <rect x={x0} y={SND.y0} width={FW - 10} height={SND.y1 - SND.y0} rx={3} fill="none" stroke={AMBER} strokeWidth={1.5} strokeDasharray="2 6" strokeLinecap="round" opacity={0.45 * (1 - lit / lightK)} />
              )}
              {lit > 0.01 && <path d={WAVE_SEGS[f]} stroke={AMBER} strokeWidth={3} strokeLinecap="round" opacity={lit} />}
            </g>
          );
        })}
        {focusGap > 0.01 && gapFill[0] > 0.01 && (
          <g opacity={focusGap * gapFill[0]}>
            <circle cx={PIC_GAP.cx} cy={PIC_GAP.cy} r={150} fill={AMBER} opacity={0.07} />
            <circle cx={PIC_GAP.cx} cy={PIC_GAP.cy} r={95} fill={AMBER} opacity={0.1} />
          </g>
        )}
        <Gap x0={PIC_GAP.x0 + 5} y0={PIC.y0} x1={PIC_GAP.x1 - 5} y1={PIC.y1} open={gapOpen[0]} fill={gapFill[0]} phase={phase} dim={dim * (1 - focusGap)}>
          {gapFill[0] > 0.01 && (
            <g opacity={gapFill[0] * lerp(lightK, 1, focusGap)}>
              <rect x={FRAME_ART[5].x0} y={PIC.y0} width={FRAME_ART[5].w} height={PIC.y1 - PIC.y0} rx={3} fill={`url(#${sky})`} />
              <circle cx={FRAME_ART[5].sunX} cy={FRAME_ART[5].sunY} r={11} fill="#fff1c4" />
              <path d={FRAME_ART[5].hill} fill="#3a1b10" />
            </g>
          )}
        </Gap>
        <Gap x0={SND_GAP.x0 + 5} y0={SND.y0} x1={SND_GAP.x1 - 5} y1={SND.y1} open={gapOpen[1]} fill={gapFill[1]} phase={phase} dim={dim}>
          {gapFill[1] > 0.01 && <path d={WAVE_SEGS[2]} stroke="#ffe2a0" strokeWidth={3} strokeLinecap="round" opacity={gapFill[1] * lightK} />}
        </Gap>
      </g>
      {children}
    </g>
  );
}

/** A dark hole with a dashed amber outline; it fills with light when the missing piece is built. */
export function Gap({
  x0,
  y0,
  x1,
  y1,
  open,
  fill,
  phase = 0,
  dim = 0,
  children,
}: {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  open: number;
  fill: number;
  phase?: number;
  dim?: number;
  children?: ReactNode;
}) {
  if (open <= 0.01 && fill <= 0.01) return null;
  const w = x1 - x0;
  const h = y1 - y0;
  return (
    <g>
      <rect x={x0} y={y0} width={w} height={h} rx={3} fill="#020101" opacity={open * (1 - fill * 0.6)} />
      {children}
      {fill > 0.01 && <rect x={x0} y={y0} width={w} height={h} rx={3} fill="none" stroke="#ffe7b0" strokeWidth={3} opacity={0.9 * fill * (1 - dim * 0.6)} />}
      <rect
        x={x0}
        y={y0}
        width={w}
        height={h}
        rx={3}
        fill="none"
        stroke={AMBER}
        strokeWidth={2.2}
        strokeDasharray="7 5"
        strokeDashoffset={-phase * 6}
        opacity={open * (1 - fill)}
      />
    </g>
  );
}

// ───────────────────────── a tree of teammates ─────────────────────────

export interface TreeNode {
  x: number;
  y: number;
  parent: number;
  depth: number;
}

/**
 * Grows a tree out of one dot at 0,0: each new member hangs off an existing one, pointing outward, never too close
 * to anyone else, and inside an ellipse of radii rx, ry.
 */
export function growTree(n: number, seed: number, o: { rx: number; ry: number; step: number; gap: number }): TreeNode[] {
  const rand = mulberry32(seed);
  const nodes: TreeNode[] = [{ x: 0, y: 0, parent: -1, depth: 0 }];
  const kids: number[] = [0];
  let minGap = o.gap;
  while (nodes.length < n) {
    let placed = false;
    for (let tries = 0; tries < 200 && !placed; tries++) {
      // prefer members with few recruits of their own, and recent ones
      const k = Math.floor(Math.pow(rand(), 0.7) * nodes.length);
      const pi = nodes.length - 1 - k;
      const p = nodes[pi];
      if (kids[pi] >= 3) continue;
      const out = pi === 0 ? rand() * Math.PI * 2 : Math.atan2(p.y, p.x * (o.ry / o.rx));
      const a = out + (rand() - 0.5) * 1.9;
      const len = o.step * (0.85 + rand() * 0.4);
      const x = p.x + Math.cos(a) * len;
      const y = p.y + Math.sin(a) * len;
      if ((x / o.rx) ** 2 + (y / o.ry) ** 2 > 1) continue;
      if (nodes.some((q) => Math.hypot(q.x - x, q.y - y) < minGap)) continue;
      nodes.push({ x, y, parent: pi, depth: p.depth + 1 });
      kids.push(0);
      kids[pi]++;
      placed = true;
    }
    if (!placed) minGap *= 0.93;
  }
  return nodes;
}

/**
 * A balanced radial tree of n members: who recruited whom is seeded, and d3 lays it out round the first member,
 * stretched sideways by `sx` to suit the wide stage. Members are numbered in the order they joined.
 */
export function radialTree(n: number, seed: number, o: { r: number; sx: number; maxKids?: number; turn?: number; depth?: number }): TreeNode[] {
  const rand = mulberry32(seed);
  const parent: number[] = [-1];
  const depth: number[] = [0];
  const kids: number[] = [0];
  for (let i = 1; i < n; i++) {
    // recruits come from anyone with room, a little more often from the newer members
    const open = parent.map((_, j) => j).filter((j) => kids[j] < (j === 0 ? 4 : o.maxKids ?? 3) && depth[j] < (o.depth ?? 3));
    const w = open.map((j) => (1 + rand()) / (1 + depth[j]) ** 2.2);
    let roll = rand() * w.reduce((a, b) => a + b, 0);
    let pick = open[open.length - 1];
    for (let k = 0; k < open.length; k++) {
      roll -= w[k];
      if (roll <= 0) {
        pick = open[k];
        break;
      }
    }
    parent.push(pick);
    depth.push(depth[pick] + 1);
    kids.push(0);
    kids[pick]++;
  }
  type Datum = { id: number; children: Datum[] };
  const data: Datum[] = parent.map((_, id) => ({ id, children: [] }));
  parent.forEach((p, i) => p >= 0 && data[p].children.push(data[i]));
  const root = hierarchy<Datum>(data[0]);
  const maxDepth = Math.max(...depth);
  d3tree<Datum>()
    .size([Math.PI * 2, o.r])
    .separation((a, b) => (a.parent === b.parent ? 1 : 1.6) / Math.max(1, a.depth))(root);
  const out: TreeNode[] = new Array(n);
  const turn = o.turn ?? 0;
  root.each((d) => {
    const a = (d.x ?? 0) + turn;
    const rr = maxDepth ? d.y ?? 0 : 0;
    out[d.data.id] = { x: Math.sin(a) * rr * o.sx, y: -Math.cos(a) * rr, parent: parent[d.data.id], depth: d.depth };
  });
  return out;
}

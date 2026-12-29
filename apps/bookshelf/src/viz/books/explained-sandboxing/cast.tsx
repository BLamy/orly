// The Sandbox: the recurring cast. The tab (a big glass browser window with a magenta rim that turns red when something
// untrusted is inside), the snippet (a dark card with a red rim and monospace code), the wall (a tall dashed line with a
// round hatch), a message (a green envelope with its name on its face) and the sandbox iframe (a hatched, faded blue
// window). Every chapter draws them from here so each keeps one look, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette (look.cast in the plan). Magenta is the tab, red is always the untrusted thing and trouble, green is a
// message and what is right, blue is the sandbox, gold is cookies.
// ---------------------------------------------------------------------------
export const TAB = '#b0277a';
export const TAB_LIT = '#e0529f'; // the tab's rim on the dark
export const TAB_TEXT = '#f58cc4'; // magenta words that must read on the dark
export const SNIP = '#d94b4b';
export const SNIP_LIT = '#ff6b6b';
export const WALL = '#e8e8f0';
export const MSG = '#3fb27f';
export const MSG_LIT = '#5fd49d';
export const SAND = '#4aa3c7';
export const SAND_LIT = '#7cc7e6';
export const GOLD = '#e8b84a';
export const OK = '#34d399';
export const GREY = '#7b8496';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';
const P = 'explained-sandboxing';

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
/** a point on a quadratic arc from a to b, lifted by `lift` at the middle */
export const arc = (ax: number, ay: number, bx: number, by: number, lift: number, u: number): [number, number] => {
  const c = clamp(u);
  return [lerp(ax, bx, c), lerp(ay, by, c) - lift * 4 * c * (1 - c)];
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
  rotate,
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
  rotate?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      letterSpacing={spacing}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      style={halo ? { paintOrder: 'stroke', stroke: HALO, strokeWidth: size * 0.2, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** A small pill tag, for 'an example' and the like. */
export function Tag({
  x,
  y,
  text,
  color = DIM,
  size = 20,
  opacity = 1,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.54 + size * 1.1;
  const h = size * 1.55;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={HALO} fillOpacity={0.85} stroke={color} strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={x0 + w / 2} y={y + size * 0.35} fontSize={size} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={color}>
        {text}
      </text>
    </g>
  );
}

/** A soft round glow made of a few translucent circles. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} pointerEvents="none">
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.05} />
      <circle cx={x} cy={y} r={r * 0.7} fill={color} opacity={0.07} />
      <circle cx={x} cy={y} r={r * 0.42} fill={color} opacity={0.1} />
    </g>
  );
}

/** Shared gradients and patterns. Same ids and content in every chapter, so drawing them twice is harmless. */
export function CastDefs() {
  return (
    <defs>
      <linearGradient id={`${P}-glass`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#2a1426" stopOpacity="0.95" />
        <stop offset="0.55" stopColor="#170c18" stopOpacity="0.92" />
        <stop offset="1" stopColor="#0e0912" stopOpacity="0.95" />
      </linearGradient>
      <linearGradient id={`${P}-glass-grey`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#1f2229" stopOpacity="0.95" />
        <stop offset="1" stopColor="#101217" stopOpacity="0.95" />
      </linearGradient>
      <linearGradient id={`${P}-bar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a1b33" />
        <stop offset="1" stopColor="#24111f" />
      </linearGradient>
      <linearGradient id={`${P}-sheen`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.07" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${P}-snip`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#2a1416" />
        <stop offset="1" stopColor="#140a0c" />
      </linearGradient>
      <linearGradient id={`${P}-sand`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#12303d" stopOpacity="0.9" />
        <stop offset="1" stopColor="#0a1a22" stopOpacity="0.9" />
      </linearGradient>
      <linearGradient id={`${P}-env`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6fe0aa" />
        <stop offset="1" stopColor="#2f9a69" />
      </linearGradient>
      <linearGradient id={`${P}-wall`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e8e8f0" stopOpacity="0" />
        <stop offset="0.12" stopColor="#e8e8f0" stopOpacity="1" />
        <stop offset="0.88" stopColor="#e8e8f0" stopOpacity="1" />
        <stop offset="1" stopColor="#e8e8f0" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${P}-hatch`} cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#3a4150" />
        <stop offset="1" stopColor="#14171e" />
      </radialGradient>
      <radialGradient id={`${P}-cookie`} cx="0.38" cy="0.34" r="0.75">
        <stop offset="0" stopColor="#f6d58a" />
        <stop offset="1" stopColor="#b07d2a" />
      </radialGradient>
      <linearGradient id={`${P}-db`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5a6478" />
        <stop offset="0.45" stopColor="#aab4c6" />
        <stop offset="1" stopColor="#4a5366" />
      </linearGradient>
      <pattern id={`${P}-hatchfill`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="14" stroke={SAND} strokeWidth="3" strokeOpacity="0.22" />
      </pattern>
    </defs>
  );
}

// ---------------------------------------------------------------------------
// The tab: a big glass browser window. (x, y) is the top-left; the content area starts at y + TAB_BAR.
// ---------------------------------------------------------------------------
export const TAB_BAR = 46;

export function Tab({
  id,
  x,
  y,
  w,
  h,
  border = TAB_LIT,
  glow = 0,
  glowColor = TAB_LIT,
  title,
  titleColor = INK,
  sheen = -1,
  grey = 0,
  opacity = 1,
  children,
}: {
  /** unique per chapter, for the clip path */
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  border?: string;
  glow?: number;
  glowColor?: string;
  title?: string;
  titleColor?: string;
  /** -1 for none; 0..1 sweeps a soft band of light across the glass */
  sheen?: number;
  /** 0..1 fades the glass to grey */
  grey?: number;
  opacity?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01 || w < 4 || h < 4) return null;
  const r = 22;
  const clip = `${P}-${id}-clip`;
  const sx = lerp(x - w * 0.3, x + w * 1.3, sheen);
  return (
    <g opacity={Math.min(1, opacity)}>
      <clipPath id={clip}>
        <rect x={x} y={y} width={w} height={h} rx={r} />
      </clipPath>
      {glow > 0.01 && (
        <>
          <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={r + 10} fill="none" stroke={glowColor} strokeWidth={14} opacity={0.1 * glow} />
          <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={r + 4} fill="none" stroke={glowColor} strokeWidth={6} opacity={0.22 * glow} />
        </>
      )}
      <rect x={x + 6} y={y + 14} width={w} height={h} rx={r} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${P}-glass)`} />
      {grey > 0.01 && <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${P}-glass-grey)`} opacity={grey} />}
      <g clipPath={`url(#${clip})`}>
        <rect x={x} y={y} width={w} height={TAB_BAR} fill={`url(#${P}-bar)`} opacity={1 - grey * 0.6} />
        {sheen >= 0 && (
          <polygon
            points={`${sx},${y} ${sx + w * 0.28},${y} ${sx + w * 0.28 - h * 0.35},${y + h} ${sx - h * 0.35},${y + h}`}
            fill={`url(#${P}-sheen)`}
          />
        )}
      </g>
      <line x1={x + 2} x2={x + w - 2} y1={y + TAB_BAR} y2={y + TAB_BAR} stroke={border} strokeWidth={1.5} opacity={0.5} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 26 + i * 22} cy={y + TAB_BAR / 2} r={6.5} fill={border} opacity={0.75 - i * 0.18} />
      ))}
      {title && (
        <Txt x={x + 104} y={y + TAB_BAR / 2 + 9} size={24} anchor="start" color={titleColor} weight={600}>
          {title}
        </Txt>
      )}
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={border} strokeWidth={3.5} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx={r - 3} fill="none" stroke="#ffffff" strokeOpacity={0.06} strokeWidth={1.5} />
      {children}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The sandbox iframe: a window on the far side, hatched and a little faded. dashed = still empty, waiting.
// ---------------------------------------------------------------------------
export function SandboxFrame({
  x,
  y,
  w,
  h,
  color = SAND,
  lit = 0,
  fill = 1,
  dashed = false,
  title,
  opacity = 1,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  /** 0..1 rim glow */
  lit?: number;
  /** 0..1 how much of the hatched body is there */
  fill?: number;
  dashed?: boolean;
  title?: string;
  opacity?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01 || w < 4 || h < 4) return null;
  const r = 20;
  return (
    <g opacity={Math.min(1, opacity)}>
      {lit > 0.01 && (
        <>
          <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={r + 10} fill="none" stroke={color} strokeWidth={14} opacity={0.1 * lit} />
          <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={r + 4} fill="none" stroke={color} strokeWidth={6} opacity={0.24 * lit} />
        </>
      )}
      {fill > 0.01 && (
        <g opacity={fill}>
          <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${P}-sand)`} />
          <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${P}-hatchfill)`} />
          <line x1={x + 2} x2={x + w - 2} y1={y + TAB_BAR} y2={y + TAB_BAR} stroke={color} strokeWidth={1.5} opacity={0.45} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={x + 26 + i * 22} cy={y + TAB_BAR / 2} r={6.5} fill={color} opacity={0.6 - i * 0.15} />
          ))}
        </g>
      )}
      {title && (
        <Txt x={x + 104} y={y + TAB_BAR / 2 + 9} size={24} anchor="start" color={SAND_LIT} opacity={fill}>
          {title}
        </Txt>
      )}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeDasharray={dashed ? '16 11' : undefined}
        opacity={dashed ? 0.85 : 0.9}
      />
      {children}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The snippet: a dark card with a red rim and monospace code. (x, y) top-left. With `bars`, the code is drawn as
// coloured strokes instead of letters (for when the card is small).
// ---------------------------------------------------------------------------
export function Snippet({
  x,
  y,
  w,
  lines,
  size = 20,
  shown = 1,
  lit = [],
  litColor = SNIP_LIT,
  border = SNIP,
  bars = false,
  glow = 0,
  opacity = 1,
}: {
  x: number;
  y: number;
  w: number;
  lines: string[];
  size?: number;
  /** 0..1 how much has been typed */
  shown?: number;
  /** per line, 0..1 highlight */
  lit?: number[];
  litColor?: string;
  border?: string;
  bars?: boolean;
  glow?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const lh = size * 1.55;
  const pad = size * 0.8;
  const h = lines.length * lh + pad * 2 - (lh - size) + 4;
  const total = lines.reduce((a, l) => a + l.length, 0);
  let before = 0;
  return (
    <g opacity={Math.min(1, opacity)}>
      {glow > 0.01 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={14} fill="none" stroke={SNIP_LIT} strokeWidth={8} opacity={0.25 * glow} />}
      <rect x={x + 4} y={y + 8} width={w} height={h} rx={10} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={10} fill={`url(#${P}-snip)`} stroke={border} strokeWidth={2.5} />
      {lines.map((line, i) => {
        const from = before / total;
        before += line.length;
        const to = before / total;
        const u = clamp((shown - from) / Math.max(1e-6, to - from));
        const ly = y + pad + i * lh + size * 0.8;
        const hl = clamp(lit[i] ?? 0);
        const comment = line.trim().startsWith('//');
        const col = hl > 0.02 ? mixHex(comment ? '#8a8f9c' : '#e7d9dc', litColor, hl) : comment ? '#8a8f9c' : '#e7d9dc';
        return (
          <g key={i}>
            {hl > 0.02 && <rect x={x + 6} y={ly - size * 0.95} width={w - 12} height={lh - 2} rx={5} fill={litColor} opacity={0.18 * hl} />}
            {bars ? (
              u > 0 && (
                <rect
                  x={x + pad + (line.length - line.trimStart().length) * size * 0.6}
                  y={ly - size * 0.55}
                  width={Math.max(4, (w - pad * 2) * Math.min(1, line.trim().length / 40)) * u}
                  height={size * 0.5}
                  rx={size * 0.25}
                  fill={col}
                  opacity={0.85}
                />
              )
            ) : (
              <text x={x + pad} y={ly} fontSize={size} fontFamily={MONO} fill={col} xmlSpace="preserve">
                {typed(line, u)}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
export const snippetH = (n: number, size = 20): number => {
  const lh = size * 1.55;
  return n * lh + size * 1.6 - (lh - size) + 4;
};

// ---------------------------------------------------------------------------
// The wall: a tall dashed line with a round hatch. `grow` raises it from the bottom.
// ---------------------------------------------------------------------------
export function Wall({
  x,
  y0,
  y1,
  grow = 1,
  hatchY,
  hatchR = 26,
  hatch = 1,
  hatchLit = 0,
  hatchColor = MSG,
  lit = 0,
  color = WALL,
  width = 5,
  opacity = 1,
}: {
  x: number;
  y0: number;
  y1: number;
  grow?: number;
  hatchY?: number;
  hatchR?: number;
  /** 0..1 how much of the hatch is drawn */
  hatch?: number;
  hatchLit?: number;
  hatchColor?: string;
  lit?: number;
  color?: string;
  width?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01 || grow <= 0.001) return null;
  const top = lerp(y1, y0, clamp(grow));
  const hy = hatchY ?? (y0 + y1) / 2;
  const showHatch = hatch > 0.01 && top < hy - hatchR;
  return (
    <g opacity={Math.min(1, opacity)}>
      {lit > 0.01 && <rect x={x - 18} y={top} width={36} height={y1 - top} rx={18} fill={color} opacity={0.1 * lit} />}
      <line x1={x} x2={x} y1={y1} y2={top} stroke={color} strokeWidth={width + 8} opacity={0.08} />
      {showHatch ? (
        <>
          <line x1={x} x2={x} y1={y1} y2={hy + hatchR} stroke={color} strokeWidth={width} strokeDasharray="18 10" strokeLinecap="round" />
          <line x1={x} x2={x} y1={hy - hatchR} y2={top} stroke={color} strokeWidth={width} strokeDasharray="18 10" strokeLinecap="round" />
        </>
      ) : (
        <line x1={x} x2={x} y1={y1} y2={top} stroke={color} strokeWidth={width} strokeDasharray="18 10" strokeLinecap="round" />
      )}
      {showHatch && (
        <g opacity={hatch} transform={`translate(${x} ${hy}) scale(${0.4 + 0.6 * hatch})`}>
          {hatchLit > 0.01 && <circle r={hatchR * 2} fill={hatchColor} opacity={0.14 * hatchLit} />}
          {hatchLit > 0.01 && <circle r={hatchR * 1.4} fill={hatchColor} opacity={0.18 * hatchLit} />}
          <circle r={hatchR} fill={`url(#${P}-hatch)`} stroke={hatchLit > 0.01 ? mixHex(WALL, MSG_LIT, hatchLit) : color} strokeWidth={4} />
          <circle r={hatchR * 0.62} fill="#07090d" stroke={color} strokeOpacity={0.35} strokeWidth={1.5} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return <circle key={i} cx={Math.cos(a) * hatchR * 0.82} cy={Math.sin(a) * hatchR * 0.82} r={2.2} fill={color} opacity={0.7} />;
          })}
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// A message: a green envelope with its name on its face. (cx, cy) is the centre.
// ---------------------------------------------------------------------------
export function Envelope({
  cx,
  cy,
  w = 124,
  label,
  color = MSG,
  opacity = 1,
  rot = 0,
  glow = 0,
  size,
}: {
  cx: number;
  cy: number;
  w?: number;
  label?: string;
  color?: string;
  opacity?: number;
  rot?: number;
  glow?: number;
  size?: number;
}) {
  if (opacity <= 0.01) return null;
  const h = w * 0.62;
  const fs = size ?? Math.max(20, w * 0.19);
  const red = color !== MSG;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${cx} ${cy}) rotate(${rot})`}>
      {glow > 0.01 && <circle r={w * 0.85} fill={color} opacity={0.14 * glow} />}
      <rect x={-w / 2 + 3} y={-h / 2 + 6} width={w} height={h} rx={7} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={7} fill={red ? color : `url(#${P}-env)`} stroke="#0c2a1c" strokeOpacity={0.5} strokeWidth={1.5} />
      <path d={`M ${-w / 2 + 3} ${-h / 2 + 3} L 0 ${h * 0.08} L ${w / 2 - 3} ${-h / 2 + 3}`} fill="none" stroke="#0b2318" strokeOpacity={0.45} strokeWidth={2.5} strokeLinejoin="round" />
      {label && (
        <text y={h * 0.36} fontSize={fs} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill="#06140d">
          {label}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// A small file tree: a folder line and the files under it. (x, y) is the first row's baseline.
// ---------------------------------------------------------------------------
export function FileTree({
  x,
  y,
  files,
  size = 22,
  color = INK,
  accent = TAB_LIT,
  shown = 1,
  opacity = 1,
}: {
  x: number;
  y: number;
  files: string[];
  size?: number;
  color?: string;
  accent?: string;
  shown?: number;
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const lh = size * 1.6;
  return (
    <g opacity={Math.min(1, opacity)}>
      <line x1={x + 8} x2={x + 8} y1={y - size * 0.6} y2={y + (files.length - 1) * lh - size * 0.35} stroke={accent} strokeWidth={2} opacity={0.6} />
      {files.map((f, i) => {
        const u = stag(shown, i, files.length, 1);
        if (u <= 0) return null;
        const yy = y + i * lh;
        return (
          <g key={f} opacity={u}>
            <line x1={x + 8} x2={x + 22} y1={yy - size * 0.35} y2={yy - size * 0.35} stroke={accent} strokeWidth={2} opacity={0.6} />
            <rect x={x + 26} y={yy - size * 0.78} width={size * 0.62} height={size * 0.8} rx={2} fill="none" stroke={accent} strokeWidth={1.8} />
            <text x={x + 26 + size * 0.9} y={yy} fontSize={size} fontFamily={MONO} fill={color}>
              {f}
            </text>
          </g>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Little icons, drawn at (cx, cy) with an overall size s (≈ the icon's width).
// ---------------------------------------------------------------------------
export function CookieIcon({ cx, cy, s, color, opacity = 1 }: { cx: number; cy: number; s: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const r = s / 2;
  const chips = [
    [-0.35, -0.25],
    [0.25, -0.38],
    [0.05, 0.1],
    [-0.3, 0.38],
    [0.42, 0.22],
  ];
  return (
    <g opacity={opacity}>
      <circle cx={cx} cy={cy} r={r} fill={color ?? `url(#${P}-cookie)`} />
      <circle cx={cx + r * 0.72} cy={cy - r * 0.62} r={r * 0.34} fill={HALO} />
      {chips.map(([a, b], i) => (
        <circle key={i} cx={cx + a * r} cy={cy + b * r} r={r * 0.12} fill="#4a2c12" />
      ))}
    </g>
  );
}

export function DbIcon({ cx, cy, s, color, opacity = 1 }: { cx: number; cy: number; s: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const w = s;
  const h = s * 1.05;
  const e = s * 0.16;
  const top = cy - h / 2;
  const fill = color ?? `url(#${P}-db)`;
  return (
    <g opacity={opacity}>
      <path d={`M ${cx - w / 2} ${top} v ${h} a ${w / 2} ${e} 0 0 0 ${w} 0 v ${-h}`} fill={fill} />
      {[0.33, 0.66].map((f) => (
        <path key={f} d={`M ${cx - w / 2} ${top + h * f} a ${w / 2} ${e} 0 0 0 ${w} 0`} fill="none" stroke="#1b2130" strokeWidth={2} opacity={0.6} />
      ))}
      <ellipse cx={cx} cy={top} rx={w / 2} ry={e} fill="#d7deea" opacity={color ? 0.85 : 1} />
    </g>
  );
}

export function StorageIcon({ cx, cy, s, color = '#c9a6ff', opacity = 1 }: { cx: number; cy: number; s: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const w = s;
  const rh = s * 0.3;
  return (
    <g opacity={opacity}>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={cx - w / 2} y={cy - rh * 1.5 + i * rh + 2} width={w} height={rh - 5} rx={4} fill={color} opacity={0.85 - i * 0.12} />
          <rect x={cx - w * 0.08} y={cy - rh * 1.5 + i * rh + rh * 0.35} width={w * 0.16} height={rh * 0.18} rx={2} fill="#1a1524" />
        </g>
      ))}
    </g>
  );
}

/** a paper plane with a little 'you' badge: making requests as you */
export function RequestIcon({ cx, cy, s, color = '#8fd3ff', opacity = 1 }: { cx: number; cy: number; s: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const k = s / 100;
  return (
    <g opacity={opacity} transform={`translate(${cx} ${cy}) scale(${k})`}>
      <path d="M -48 4 L 48 -38 L 14 44 L 2 14 Z" fill={color} />
      <path d="M 2 14 L 48 -38 L -10 22 Z" fill="#000" opacity={0.25} />
      <circle cx={-30} cy={34} r={16} fill="#1c2534" stroke={color} strokeWidth={4} />
      <circle cx={-30} cy={29} r={5} fill={color} />
      <path d="M -40 44 a 10 8 0 0 1 20 0" fill={color} />
    </g>
  );
}

/** a simple agent: a rounded head with two eyes and an antenna */
export function Agent({ cx, cy, s, color = '#c7d2e3', arm = 0, opacity = 1 }: { cx: number; cy: number; s: number; color?: string; arm?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const k = s / 100;
  return (
    <g opacity={opacity} transform={`translate(${cx} ${cy}) scale(${k})`}>
      <line x1={0} y1={-62} x2={0} y2={-80} stroke={color} strokeWidth={4} />
      <circle cx={0} cy={-84} r={6} fill={MSG_LIT} />
      <rect x={-38} y={-62} width={76} height={58} rx={18} fill="#232c3b" stroke={color} strokeWidth={4} />
      <circle cx={-14} cy={-34} r={7} fill={MSG_LIT} />
      <circle cx={14} cy={-34} r={7} fill={MSG_LIT} />
      <rect x={-30} y={2} width={60} height={56} rx={14} fill="#232c3b" stroke={color} strokeWidth={4} />
      <line x1={-30} y1={14} x2={-58} y2={36} stroke={color} strokeWidth={6} strokeLinecap="round" />
      <line x1={30} y1={14} x2={30 + 34 * Math.cos(-0.5 - arm)} y2={14 - 34 * Math.sin(-0.5 - arm)} stroke={color} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}

/** a big check mark in a ring */
export function Check({ cx, cy, r, u = 1, color = OK, opacity = 1 }: { cx: number; cy: number; r: number; u?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01 || u <= 0.01) return null;
  const len = r * 2.2;
  return (
    <g opacity={opacity}>
      <circle cx={cx} cy={cy} r={r * 1.5} fill={color} opacity={0.08 * u} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={r * 0.12} opacity={u} />
      <path
        d={`M ${cx - r * 0.45} ${cy + r * 0.02} L ${cx - r * 0.1} ${cy + r * 0.38} L ${cx + r * 0.5} ${cy - r * 0.35}`}
        fill="none"
        stroke={color}
        strokeWidth={r * 0.16}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - clamp(u))}
      />
    </g>
  );
}

/** a red cross */
export function Cross({ cx, cy, r, u = 1, color = SNIP_LIT, opacity = 1 }: { cx: number; cy: number; r: number; u?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01 || u <= 0.01) return null;
  const s = r * clamp(u);
  return (
    <g opacity={opacity} stroke={color} strokeWidth={Math.max(3, r * 0.28)} strokeLinecap="round">
      <line x1={cx - s} y1={cy - s} x2={cx + s} y2={cy + s} />
      <line x1={cx - s} y1={cy + s} x2={cx + s} y2={cy - s} />
    </g>
  );
}

/** a slow field of faint motes; `t` is the chapter's linear drift channel */
export function Motes({ t, n = 40, seed = 1, color = '#ffffff', opacity = 0.5 }: { t: number; n?: number; seed?: number; color?: string; opacity?: number }) {
  const pts: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    const b = Math.sin(i * 39.3468 + seed * 11.135) * 24634.6345;
    const fa = a - Math.floor(a);
    const fb = b - Math.floor(b);
    const x = 40 + ((fa * 1200 + t * (6 + fb * 10)) % 1200);
    const y = 40 + ((fb * 640 - t * (3 + fa * 5) + 6400) % 640);
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.6 + i));
    pts.push(<circle key={i} cx={x} cy={y} r={1 + fb * 1.6} fill={color} opacity={opacity * tw * 0.35} />);
  }
  return <g pointerEvents="none">{pts}</g>;
}

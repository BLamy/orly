// Rendering the Rules: the recurring cast.
// The frame   = one 624 × 360 rounded picture of an example scene: a raised blob in front of a far wall.
//               Drawn as 8 × 12 cells when it is being measured, as a smooth painted picture when it is finished.
// Geometry    = teal, big coarse squares tagged G (never more than 4 × 7 for a frame).
// Image       = amber, small dense squares tagged R (15 × 26 for a frame). Noisy ones are speckled.
// Reference   = gold: a thick gold border with a gold dot in the corner. Never speckled.
// Recent      = blue, a bead a little taller than it is wide.
// Learning    = rose: a glow that travels backward; where it cannot go it ends at a short bar.
// Lock        = a small grey padlock on something fixed and recorded.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const INK = colors.TEXT;
export const SOFT = '#c6d0de';
export const DIM = '#8d9ab0';
export const FAINT = '#4a5468';
export const GEO = '#26b0aa';
export const GEO_LIT = '#6ee6dc';
export const GEO_DEEP = '#0e5c59';
export const IMG = '#ec9a33';
export const IMG_LIT = '#ffc46e';
export const IMG_DEEP = '#8a5512';
export const GOLD = '#f5cb3c';
export const GOLD_LIT = '#ffe58a';
export const GOLD_DEEP = '#9a7410';
export const BLUE = '#4f86ec';
export const BLUE_LIT = '#8fb5ff';
export const BLUE_DEEP = '#22448f';
export const ROSE = '#f2557f';
export const ROSE_LIT = '#ff9ab6';
export const VIOLET = '#9b7ff2';
export const VIOLET_LIT = '#c9b6ff';
export const LOCK = '#9aa3b2';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
/** deterministic hash in 0..1 */
export const hash = (a: number, b = 0, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export type RGB = [number, number, number];
export const hexRGB = (h: string): RGB => {
  const p = parseInt(h.slice(1), 16);
  return [((p >> 16) & 255) / 255, ((p >> 8) & 255) / 255, (p & 255) / 255];
};
export const mixRGB = (a: RGB, b: RGB, u: number): RGB => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const css = (c: RGB) =>
  `rgb(${Math.round(clamp01(c[0]) * 255)},${Math.round(clamp01(c[1]) * 255)},${Math.round(clamp01(c[2]) * 255)})`;
export const mix = (a: string, b: string, u: number) => css(mixRGB(hexRGB(a), hexRGB(b), u));

// ── the example scene (made-up depths) ─────────────────────────────────────
export const FRAME_W = 624;
export const FRAME_H = 360;
export const ROWS = 8;
export const COLS = 12;
export const FAR = 9;
export const CELL_W = FRAME_W / COLS;
export const CELL_H = FRAME_H / ROWS;
const BLOB_CI = 3.5;
const BLOB_CJ = 5.0;
const BLOB_RI = 2.7;
const BLOB_RJ = 2.5;
/** depth at cell (i, j) with the blob moved `shift` columns right: 2.2 at its centre, 4.0 at its edge, 9 behind */
export function depthAt(i: number, j: number, shift: number): number {
  const d2 = ((i - BLOB_CI) / BLOB_RI) ** 2 + ((j - BLOB_CJ - shift) / BLOB_RJ) ** 2;
  return d2 < 1 ? 2.2 + 1.8 * d2 : FAR;
}
/** colorize_depth with scale 1 */
export const depthT = (d: number) => 1 - Math.pow(1 + d / 10, -2);
/** the seven straight segments of the RGB cube: black, red, yellow, green, cyan, blue, magenta, white */
export function colorPath(t: number): RGB {
  const s = t * 7;
  const c = clamp01;
  return [c(s) - c(s - 2) + c(s - 5), c(s - 1) - c(s - 4) + c(s - 6), c(s - 3)];
}
/** grey for the plain geometry view: near is lighter */
export const greyOf = (d: number): RGB => {
  const g = 0.22 + 0.5 * clamp01(1 - (d - 2) / 7.5);
  return [g * 0.96, g, g * 1.06];
};
/** normals from the depth gradient, shown as (n + 1) / 2 */
export function normalAt(i: number, j: number, shift: number): RGB {
  const l = depthAt(i, Math.max(0, j - 1), shift);
  const r = depthAt(i, Math.min(COLS - 1, j + 1), shift);
  const u = depthAt(Math.max(0, i - 1), j, shift);
  const dn = depthAt(Math.min(ROWS - 1, i + 1), j, shift);
  const gx = (r - l) / 2;
  const gy = (dn - u) / 2;
  const len = Math.hypot(gx, gy, 1);
  return [(-gx / len + 1) / 2, (-gy / len + 1) / 2, (1 / len + 1) / 2];
}
/** blob centre and radii in frame units (for the painted picture) */
export const blobGeom = (shift: number) => ({
  cx: ((BLOB_CJ + shift + 0.5) / COLS) * FRAME_W,
  cy: ((BLOB_CI + 0.5) / ROWS) * FRAME_H,
  rx: (BLOB_RJ / COLS) * FRAME_W + CELL_W * 0.15,
  ry: (BLOB_RI / ROWS) * FRAME_H + CELL_H * 0.15,
});

// ── defs ───────────────────────────────────────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a5568" />
        <stop offset="0.72" stopColor="#323a4a" />
        <stop offset="0.73" stopColor="#262c38" />
        <stop offset="1" stopColor="#1b2029" />
      </linearGradient>
      <linearGradient id={`${uid}-wall-warm`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3f6f9c" />
        <stop offset="0.72" stopColor="#2b4d70" />
        <stop offset="0.73" stopColor="#5a4128" />
        <stop offset="1" stopColor="#3a2918" />
      </linearGradient>
      <radialGradient id={`${uid}-blob`} cx="0.36" cy="0.3" r="0.78">
        <stop offset="0" stopColor="#f1f4f8" />
        <stop offset="0.45" stopColor="#b9c1cd" />
        <stop offset="1" stopColor="#5d6676" />
      </radialGradient>
      <radialGradient id={`${uid}-blob-warm`} cx="0.36" cy="0.3" r="0.78">
        <stop offset="0" stopColor="#fff2cf" />
        <stop offset="0.42" stopColor={IMG} />
        <stop offset="1" stopColor="#7a3f10" />
      </radialGradient>
      <radialGradient id={`${uid}-shadow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000" stopOpacity="0.55" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-geo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GEO} stopOpacity="0.5" />
        <stop offset="1" stopColor={GEO} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-img`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={IMG} stopOpacity="0.45" />
        <stop offset="1" stopColor={IMG} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-rose`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={ROSE} stopOpacity="0.7" />
        <stop offset="1" stopColor={ROSE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-gold`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GOLD} stopOpacity="0.55" />
        <stop offset="1" stopColor={GOLD} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-blue`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={BLUE} stopOpacity="0.5" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-glow-white`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-bead-blue`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={BLUE_DEEP} />
        <stop offset="0.35" stopColor={BLUE_LIT} />
        <stop offset="1" stopColor={BLUE_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-bead-gold`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={GOLD_DEEP} />
        <stop offset="0.35" stopColor={GOLD_LIT} />
        <stop offset="1" stopColor={GOLD_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-bead-grey`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3b4352" />
        <stop offset="0.35" stopColor="#9aa4b4" />
        <stop offset="1" stopColor="#3b4352" />
      </linearGradient>
      <clipPath id={`${uid}-frame-clip`}>
        <rect x={0} y={0} width={FRAME_W} height={FRAME_H} rx={22} />
      </clipPath>
    </defs>
  );
}

// ── text ───────────────────────────────────────────────────────────────────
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
  halo = true,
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
  halo?: boolean;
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
      opacity={opacity}
      stroke={halo ? colors.BG : undefined}
      strokeWidth={halo ? size * 0.22 : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── the painted picture of the example scene, in frame units ───────────────
/** warm 0..1: grey picture → coloured by the reference and text */
export function PaintedScene({ uid, shift, warm = 0, opacity = 1 }: { uid: string; shift: number; warm?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const b = blobGeom(shift);
  return (
    <g opacity={opacity} clipPath={`url(#${uid}-frame-clip)`}>
      <rect x={0} y={0} width={FRAME_W} height={FRAME_H} fill={`url(#${uid}-wall)`} />
      {warm > 0.01 && <rect x={0} y={0} width={FRAME_W} height={FRAME_H} fill={`url(#${uid}-wall-warm)`} opacity={warm} />}
      {/* faint wall texture: real marks, so the wall reads as a far surface */}
      {Array.from({ length: 11 }, (_, k) => (
        <line key={k} x1={(k + 1) * CELL_W} y1={0} x2={(k + 1) * CELL_W} y2={FRAME_H * 0.725} stroke="#ffffff" strokeOpacity={0.035} strokeWidth={2} />
      ))}
      <ellipse cx={b.cx + 18} cy={FRAME_H * 0.86} rx={b.rx * 1.05} ry={26} fill={`url(#${uid}-shadow)`} />
      <ellipse cx={b.cx} cy={b.cy} rx={b.rx} ry={b.ry} fill={`url(#${uid}-blob)`} />
      {warm > 0.01 && <ellipse cx={b.cx} cy={b.cy} rx={b.rx} ry={b.ry} fill={`url(#${uid}-blob-warm)`} opacity={warm} />}
      <ellipse cx={b.cx - b.rx * 0.32} cy={b.cy - b.ry * 0.4} rx={b.rx * 0.22} ry={b.ry * 0.13} fill="#ffffff" opacity={0.35} />
      <ellipse cx={b.cx} cy={b.cy} rx={b.rx} ry={b.ry} fill="none" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={2} />
    </g>
  );
}

// ── speckle: noise drawn as real dots over a rect ─────────────────────────
export function Speckle({
  x,
  y,
  w,
  h,
  amount,
  seed,
  step = 0,
  n = 14,
  r = 2.2,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  amount: number;
  seed: number;
  step?: number;
  n?: number;
  r?: number;
}) {
  if (amount <= 0.02) return null;
  const k = Math.round(n * clamp01(amount));
  return (
    <g>
      {Array.from({ length: k }, (_, i) => {
        const hx = hash(seed, i, step);
        const hy = hash(seed + 17, i, step);
        const hv = hash(seed + 31, i, step);
        return <circle key={i} cx={x + hx * w} cy={y + hy * h} r={r * (0.6 + hv * 0.8)} fill={hv > 0.5 ? '#f4f1ea' : '#11141b'} opacity={0.75} />;
      })}
    </g>
  );
}

// ── a small tile: the example scene at any size ────────────────────────────
/** A miniature of the frame. kind: 'clean' amber picture, 'noisy' speckled, 'ref' gold-bordered. */
export function MiniFrame({
  uid,
  cx,
  cy,
  w,
  kind,
  noise = 0,
  opacity = 1,
  step = 0,
  seed = 1,
  glow = 0,
}: {
  uid: string;
  cx: number;
  cy: number;
  w: number;
  kind: 'clean' | 'noisy' | 'ref';
  noise?: number;
  opacity?: number;
  step?: number;
  seed?: number;
  glow?: number;
}) {
  if (opacity <= 0.01) return null;
  const s = w / FRAME_W;
  const h = FRAME_H * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const border = kind === 'ref' ? GOLD : kind === 'noisy' ? IMG : IMG_LIT;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <ellipse cx={cx} cy={cy} rx={w * 0.85} ry={h * 0.95} fill={`url(#${uid}-glow-${kind === 'ref' ? 'gold' : 'img'})`} opacity={glow} />}
      <g transform={`translate(${x},${y}) scale(${s})`}>
        <PaintedScene uid={uid} shift={0.5} warm={1} />
      </g>
      {kind === 'noisy' && (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={22 * s} fill="#2a2016" opacity={0.45 * clamp01(noise)} />
          <Speckle x={x + 4} y={y + 4} w={w - 8} h={h - 8} amount={noise} seed={seed} step={step} n={Math.round(w / 3)} r={Math.max(1.6, w / 70)} />
        </g>
      )}
      <rect x={x} y={y} width={w} height={h} rx={22 * s} fill="none" stroke={border} strokeWidth={kind === 'ref' ? 5 : 2.5} />
      {kind === 'ref' && <circle cx={x + w - 11} cy={y + 11} r={6} fill={GOLD} stroke="#1b1505" strokeWidth={1.5} />}
    </g>
  );
}

// ── padlock ────────────────────────────────────────────────────────────────
export function Lock({ x, y, size = 22, opacity = 1, color = LOCK }: { x: number; y: number; size?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const w = size;
  const h = size * 0.78;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <path
        d={`M ${-w * 0.28} ${-h * 0.15} V ${-h * 0.55} A ${w * 0.28} ${w * 0.28} 0 0 1 ${w * 0.28} ${-h * 0.55} V ${-h * 0.15}`}
        fill="none"
        stroke={color}
        strokeWidth={size * 0.13}
      />
      <rect x={-w / 2} y={-h * 0.2} width={w} height={h} rx={size * 0.14} fill={color} stroke="#1a1e27" strokeWidth={1.2} />
      <circle cx={0} cy={h * 0.22} r={size * 0.09} fill="#1a1e27" />
    </g>
  );
}

// ── letter tag: G for geometry, R for image ────────────────────────────────
export function Tag({ x, y, letter, size = 22, opacity = 1 }: { x: number; y: number; letter: 'G' | 'R'; size?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const c = letter === 'G' ? GEO : IMG;
  return (
    <g opacity={opacity}>
      <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx={size * 0.22} fill={c} stroke="#0b0f16" strokeWidth={1.5} />
      <text x={x} y={y + size * 0.34} fontSize={size * 0.86} fontWeight={800} fontFamily={ui} fill="#0b0f16" textAnchor="middle">
        {letter}
      </text>
    </g>
  );
}

// ── tick mark ──────────────────────────────────────────────────────────────
export function Tick({ x, y, size = 22, color = GEO_LIT, opacity = 1, draw = 1 }: { x: number; y: number; size?: number; color?: string; opacity?: number; draw?: number }) {
  if (opacity <= 0.01 || draw <= 0.01) return null;
  const len = size * 1.25;
  return (
    <path
      d={`M ${x - size * 0.45} ${y} L ${x - size * 0.1} ${y + size * 0.35} L ${x + size * 0.5} ${y - size * 0.4}`}
      fill="none"
      stroke={color}
      strokeWidth={size * 0.18}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      strokeDashoffset={len * (1 - clamp01(draw))}
      opacity={opacity}
    />
  );
}

// ── brace (horizontal, opening down) ───────────────────────────────────────
export function BraceH({ x0, x1, y, color = SOFT, opacity = 1, depth = 12 }: { x0: number; x1: number; y: number; color?: string; opacity?: number; depth?: number }) {
  if (opacity <= 0.01) return null;
  const m = (x0 + x1) / 2;
  const d = depth;
  return (
    <path
      d={`M ${x0} ${y + d} Q ${x0} ${y} ${x0 + d} ${y} L ${m - d} ${y} Q ${m} ${y} ${m} ${y - d} Q ${m} ${y} ${m + d} ${y} L ${x1 - d} ${y} Q ${x1} ${y} ${x1} ${y + d}`}
      fill="none"
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
      opacity={opacity}
    />
  );
}

// ── a bead: one latent frame in the stream ─────────────────────────────────
export const BEAD_W = 18;
export const BEAD_H = 34;
/** kind: 'gold' sink or reference, 'blue' recent, 'grey' unnamed, 'block' the noisy current block */
export function Bead({
  uid,
  x,
  y,
  kind,
  opacity = 1,
  noise = 0,
  geo = 1,
  step = 0,
  seed = 0,
  scale = 1,
  rTile = 0,
}: {
  uid: string;
  x: number;
  y: number;
  kind: 'gold' | 'blue' | 'grey' | 'block';
  opacity?: number;
  noise?: number;
  geo?: number;
  step?: number;
  seed?: number;
  scale?: number;
  rTile?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = BEAD_W * scale;
  const h = BEAD_H * scale;
  const fill = kind === 'block' ? `url(#${uid}-bead-grey)` : `url(#${uid}-bead-${kind})`;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={w * 0.45} fill={fill} stroke={kind === 'block' ? IMG : '#0b0f16'} strokeWidth={kind === 'block' ? 2 : 1} />
      {kind === 'block' && noise > 0.02 && (
        <Speckle x={x - w / 2 + 2} y={y - h / 2 + 3} w={w - 4} h={h - 6} amount={noise} seed={seed} step={step} n={7} r={1.7 * scale} />
      )}
      {rTile > 0.01 && (
        <rect x={x - w * 0.3} y={y - w * 0.3} width={w * 0.6} height={w * 0.6} rx={2} fill={IMG} stroke="#0b0f16" strokeWidth={0.8} opacity={rTile} />
      )}
      {geo > 0.01 && <rect x={x - w * 0.34} y={y - h / 2 - w * 0.86} width={w * 0.68} height={w * 0.68} rx={2} fill={GEO} opacity={geo} />}
    </g>
  );
}

// ── arrowhead path helper ──────────────────────────────────────────────────
export function arrowHead(x: number, y: number, angle: number, size = 14) {
  const a1 = angle + Math.PI * 0.82;
  const a2 = angle - Math.PI * 0.82;
  return `M ${x + Math.cos(a1) * size} ${y + Math.sin(a1) * size} L ${x} ${y} L ${x + Math.cos(a2) * size} ${y + Math.sin(a2) * size}`;
}

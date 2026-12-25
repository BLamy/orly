// Script First: the recurring cast. One machine of four meshing gears is a practice job: the instruction (pale blue),
// the folder (green), the script (amber, with its tape of code lines) and the verifier (violet, one test per tooth).
// Also the glass sandbox with its lamp, the solver figure, and a few small props.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const BLUE = '#9fb8ff';
export const GREEN = '#7bd3a0';
export const AMBER = '#e8a15a';
export const VIOLET = '#c79bff';
export const GLASS = '#cfe8ff';
export const WHITE = '#f2f2f2';
export const RED = '#ff6b7f';
export const PASS = '#34d399';
export const TXT = '#eef2f8';
export const DIM = '#9aa6b8';
export const DARK = '#0b0f19';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
/** item i of n driven by one 0..1 channel */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const smooth = (u: number) => u * u * (3 - 2 * u);
const mixers = new Map<string, (u: number) => string>();
export const mix = (a: string, b: string, u: number) => {
  const k = a + b;
  let f = mixers.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixers.set(k, f);
  }
  return f(clamp(u));
};
/** a soft pulse 0→1→0 over u in [0,1] */
export const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));

// ───────────────────────── the gears ─────────────────────────
export type Kind = 'instruction' | 'script' | 'verifier' | 'folder';
/** ring order: top-left, top-right, bottom-right, bottom-left */
export const KINDS: Kind[] = ['instruction', 'script', 'verifier', 'folder'];
export const GEAR_COLOR: Record<Kind, string> = { instruction: BLUE, script: AMBER, verifier: VIOLET, folder: GREEN };
export const TEETH = 14;
const PITCH = (2 * Math.PI) / TEETH;
const HALF = PITCH / 2;
/** spin direction of each gear: the script turns so its right side rises, feeding its tape up */
export const DIR = [1, -1, 1, -1];
/** contact direction from gear i to gear i+1 (screen angles, y down) */
const CONTACT = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
/** starting phase of each gear so the teeth interlock */
export const PHASE: number[] = (() => {
  const p = [0];
  for (let i = 0; i < 3; i++) p.push(2 * CONTACT[i] + Math.PI - p[i] - HALF);
  return p;
})();

const f1 = (n: number) => n.toFixed(1);

/** A gear outline with lightening holes, centred on 0, pitch radius 100. `seed` makes the teeth hand-cut. */
export function gearPath(seed = 0): string {
  const r = seed ? mulberry32(seed) : () => 0.5;
  const rp = 100;
  let d = '';
  for (let k = 0; k < TEETH; k++) {
    const a = k * PITCH;
    const jt = seed ? (r() - 0.5) * 0.16 : 0;
    const jh = seed ? (r() - 0.5) * 9 : 0;
    const ro = rp + 11 + jh;
    const ri = rp - 10;
    const pts: [number, number][] = [
      [ri, a - HALF * 0.98],
      [ri, a - HALF * 0.62],
      [ro, a - HALF * 0.36 + jt],
      [ro, a + HALF * 0.36 + jt],
      [ri, a + HALF * 0.62],
    ];
    pts.forEach(([rr, ang], i) => {
      const x = rr * Math.cos(ang);
      const y = rr * Math.sin(ang);
      d += `${k === 0 && i === 0 ? 'M' : 'L'}${f1(x)},${f1(y)}`;
    });
  }
  d += 'Z';
  // five round holes
  for (let h = 0; h < 5; h++) {
    const a = (h * 2 * Math.PI) / 5 + 0.3;
    const cx = 56 * Math.cos(a);
    const cy = 56 * Math.sin(a);
    const hr = 15;
    d += `M${f1(cx + hr)},${f1(cy)}a${hr},${hr} 0 1 0 ${-2 * hr},0a${hr},${hr} 0 1 0 ${2 * hr},0Z`;
  }
  return d;
}
export const GEAR_PATH = gearPath();
export const GEAR_PATH_ROUGH = [gearPath(11), gearPath(23), gearPath(37), gearPath(41)];

/** marks on each gear's band, in pitch-radius-100 units */
const DECOR: Record<Kind, string> = (() => {
  const r = mulberry32(5);
  const ring = (rr: number, dashMin: number, dashMax: number, gap: number) => {
    let d = '';
    let a = 0;
    while (a < 2 * Math.PI - 0.12) {
      const len = (dashMin + r() * (dashMax - dashMin)) / rr;
      const a2 = Math.min(a + len, 2 * Math.PI - 0.05);
      d += `M${f1(rr * Math.cos(a))},${f1(rr * Math.sin(a))}A${rr},${rr} 0 0 1 ${f1(rr * Math.cos(a2))},${f1(rr * Math.sin(a2))}`;
      a = a2 + gap / rr + (r() < 0.2 ? 10 / rr : 0);
    }
    return d;
  };
  // folder: small file tiles around the band
  let tiles = '';
  for (let k = 0; k < 10; k++) {
    const a = (k * 2 * Math.PI) / 10 + 0.31;
    const cx = 80 * Math.cos(a);
    const cy = 80 * Math.sin(a);
    tiles += `M${f1(cx - 5)},${f1(cy - 6)}h7l3,3v9h-10Z`;
  }
  // verifier: none here; its per-tooth tests are drawn as lamps
  return {
    instruction: ring(86, 6, 20, 4) + ring(79, 6, 22, 4) + ring(72, 5, 18, 4),
    script: ring(86, 4, 12, 7) + ring(78, 8, 16, 9),
    folder: tiles,
    verifier: '',
  };
})();

/** the fixed cap at each gear's hub (pitch-radius-100 units), drawn upright */
function HubIcon({ kind, color }: { kind: Kind; color: string }) {
  const s = { stroke: color, strokeWidth: 4, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (kind === 'instruction')
    return (
      <g {...s}>
        <path d="M-12,-15h18l7,7v23h-25Z" strokeWidth={3.2} />
        <path d="M-6,-4h12M-6,3h12M-6,10h8" strokeWidth={2.8} />
      </g>
    );
  if (kind === 'folder')
    return (
      <g {...s} strokeWidth={3.4}>
        <path d="M-17,-11h11l4,5h19v19h-34Z" />
        <path d="M-17,-2h34" />
      </g>
    );
  if (kind === 'script')
    return (
      <g {...s} strokeWidth={3.4}>
        <path d="M-15,-10h18M-9,-2h20M-9,6h14M-15,14h10" />
      </g>
    );
  return <path d="M-14,1 L-4,11 L15,-11" {...s} strokeWidth={6} />;
}

export interface GearProps {
  id: string;
  kind: Kind;
  x: number;
  y: number;
  /** pitch radius in stage px */
  r: number;
  /** rotation, radians */
  angle: number;
  /** 0 dim, 1 lit */
  lit?: number;
  /** 0..1 how far the outline has been drawn (pencil) */
  drawn?: number;
  rough?: number;
  opacity?: number;
  /** colour override (e.g. red flash) */
  tint?: string;
  tintAmt?: number;
  /** verifier: state of each tooth's test lamp, -1 red, 0 off, 1 lit */
  tests?: number[];
  glow?: number;
}

export function Gear({ id, kind, x, y, r, angle, lit = 1, drawn = 1, rough = 0, opacity = 1, tint, tintAmt = 0, tests, glow = 1 }: GearProps) {
  if (opacity <= 0.001) return null;
  const base = GEAR_COLOR[kind];
  const col = tint ? mix(base, tint, tintAmt) : base;
  const k = r / 100;
  const deg = (angle * 180) / Math.PI;
  const body = mix('#151a26', mix(col, '#0b0f19', 0.62), lit);
  const rim = mix('#3a4152', col, lit);
  const path = rough > 0.5 ? GEAR_PATH_ROUGH[KINDS.indexOf(kind)] : GEAR_PATH;
  const dash = drawn < 1 ? { strokeDasharray: 2400, strokeDashoffset: 2400 * (1 - drawn) } : {};
  return (
    <g transform={`translate(${f1(x)},${f1(y)}) scale(${k.toFixed(4)})`} opacity={opacity}>
      {glow > 0 && lit * drawn > 0.02 && <circle r={150} fill={`url(#${id}-glow-${kind})`} opacity={lit * glow * drawn} />}
      {drawn < 1 && <circle r={100} fill="none" stroke={rim} strokeOpacity={0.35} strokeWidth={2.5 / Math.max(k, 0.4)} strokeDasharray="6 10" />}
      <g transform={`rotate(${deg.toFixed(2)})`}>
        <path d={path} fill={body} fillOpacity={drawn} fillRule="evenodd" stroke={rim} strokeWidth={2.6 / Math.max(k, 0.4)} strokeLinejoin="round" {...dash} />
        <circle r={66} fill="none" stroke={rim} strokeOpacity={0.35 * drawn} strokeWidth={1.5} />
        {DECOR[kind] && <path d={DECOR[kind]} fill="none" stroke={col} strokeOpacity={0.55 * lit * drawn} strokeWidth={kind === 'script' ? 3.2 : 2.2} strokeLinecap="round" />}
        {kind === 'verifier' &&
          Array.from({ length: TEETH }, (_, t) => {
            const v = tests ? tests[t] ?? 0 : 0;
            const a = t * PITCH;
            const c = v < 0 ? RED : v > 0 ? PASS : col;
            return <circle key={t} cx={f1(92 * Math.cos(a))} cy={f1(92 * Math.sin(a))} r={v !== 0 ? 6 : 4} fill={c} opacity={(v !== 0 ? 0.95 : 0.45 * lit) * drawn} />;
          })}
      </g>
      {/* light from the upper left, fixed while the gear turns */}
      <circle r={88} fill={`url(#${id}-shade)`} opacity={0.9 * lit * drawn} />
      <circle r={31} fill={mix('#10141e', '#0b0f19', 0.5)} stroke={rim} strokeWidth={3} opacity={drawn} />
      <g opacity={(0.35 + 0.65 * lit) * drawn}>
        <HubIcon kind={kind} color={col} />
      </g>
    </g>
  );
}

/** gradients shared by every gear in a chapter; render once inside the stage */
export function GearDefs({ id }: { id: string }) {
  return (
    <defs>
      {KINDS.map((k) => (
        <radialGradient key={k} id={`${id}-glow-${k}`}>
          <stop offset="0.45" stopColor={GEAR_COLOR[k]} stopOpacity={0.3} />
          <stop offset="0.7" stopColor={GEAR_COLOR[k]} stopOpacity={0.1} />
          <stop offset="1" stopColor={GEAR_COLOR[k]} stopOpacity={0} />
        </radialGradient>
      ))}
      <radialGradient id={`${id}-shade`} cx="0.32" cy="0.28" r="0.85">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.2} />
        <stop offset="0.55" stopColor="#ffffff" stopOpacity={0.04} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.25} />
      </radialGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={GLASS} stopOpacity={0.16} />
        <stop offset="0.5" stopColor={GLASS} stopOpacity={0.05} />
        <stop offset="1" stopColor={GLASS} stopOpacity={0.12} />
      </linearGradient>
      <linearGradient id={`${id}-tape`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3a2a19" />
        <stop offset="0.5" stopColor="#4a3520" />
        <stop offset="1" stopColor="#33251a" />
      </linearGradient>
      {/* the top of a strip too tall for the stage: transparent at the top, the strip's colour at the bottom */}
      <linearGradient id={`${id}-tapefade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#43301d" stopOpacity={0} />
        <stop offset="1" stopColor="#43301d" stopOpacity={1} />
      </linearGradient>
      <linearGradient id={`${id}-tapeedge`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={AMBER} stopOpacity={0} />
        <stop offset="1" stopColor={AMBER} stopOpacity={0.7} />
      </linearGradient>
    </defs>
  );
}

// ───────────────────────── the ring of four ─────────────────────────
export interface Ring {
  cx: number;
  cy: number;
  /** pitch radius */
  r: number;
}
/** gear centres: TL instruction, TR script, BR verifier, BL folder; `spread` pushes them apart */
export function ringCentres({ cx, cy, r }: Ring, spread = 0): [number, number][] {
  const h = r + spread * 0.7071;
  return [
    [cx - h, cy - h],
    [cx + h, cy - h],
    [cx + h, cy + h],
    [cx - h, cy + h],
  ];
}
/** each gear's angle for the machine's turn θ (radians of the instruction gear) */
export const ringAngle = (i: number, theta: number, extra = 0) => DIR[i] * theta + PHASE[i] + extra;
/** where gear i meets gear i+1 */
export function meshPoint(ring: Ring, i: number, spread = 0): [number, number] {
  const c = ringCentres(ring, spread);
  const a = c[i];
  const b = c[(i + 1) % 4];
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

// ───────────────────────── the script's tape ─────────────────────────
const TAPE_ROWS = (() => {
  const r = mulberry32(91);
  return Array.from({ length: 400 }, () => {
    const indent = r() < 0.35 ? 1 : r() < 0.15 ? 2 : 0;
    const a = 0.25 + r() * 0.45;
    const gap = r() < 0.5 ? 0.06 + r() * 0.08 : 0;
    const b = gap ? 0.1 + r() * 0.25 : 0;
    return { indent, a, gap, b };
  });
})();

/** the highest a strip may reach on the stage */
export const TAPE_CEIL = 24;
/** the local y that sits at stage y = TAPE_CEIL under a camera {x, y, k} */
export const tapeCeil = (cam: { y: number; k: number }) => cam.y + (TAPE_CEIL - 360) / cam.k;

/**
 * A strip of code lines that rises from (x, base): `rows` lines, `pitch` px apart, newest at the bottom.
 * It never reaches above `clipTop` (a local y; pass `tapeCeil(cam)` under a camera): a strip taller than that fades
 * out under a small "…" instead of leaving the stage.
 */
export function Tape({
  id,
  x,
  base,
  rows,
  pitch = 14,
  width = 112,
  opacity = 1,
  lit = 1,
  clipTop = TAPE_CEIL,
  mark,
  scale = 1,
}: {
  id: string;
  x: number;
  base: number;
  rows: number;
  pitch?: number;
  width?: number;
  opacity?: number;
  lit?: number;
  clipTop?: number;
  /** red ticks on rows from this index on, with 0..1 progress */
  mark?: { from: number; p: number };
  /** local units per stage px (1 / camera zoom), so the "…" and the fade keep their size on the stage */
  scale?: number;
}) {
  if (opacity <= 0.001 || rows <= 0.01) return null;
  const len = rows * pitch + 10;
  const top = base - len;
  const full = Math.floor(rows);
  // a strip taller than the room above it: the "…" sits at the ceiling, the strip fades in below it
  const dotsH = Math.min(26, Math.max(20, (width * 0.32) / scale)) * scale;
  const fade = Math.min(64 * scale, (base - clipTop) * 0.35);
  const clipped = top < clipTop + dotsH * 0.2;
  const bodyTop = clipped ? clipTop + dotsH : top;
  const fadeEnd = bodyTop + fade;
  const rowA = (y: number) => (clipped ? clamp((y - bodyTop) / fade) : 1);
  const items: ReactNode[] = [];
  const first = Math.max(0, Math.floor((bodyTop - top - 5) / pitch));
  let d = '';
  let red = '';
  const faded: { y: number; d: string }[] = [];
  const thick = pitch > 7;
  for (let k = first; k < Math.min(full, TAPE_ROWS.length * 4); k++) {
    const y = top + 5 + (k + 0.5) * pitch;
    if (y > base) break;
    if (y < bodyTop) continue;
    const row = TAPE_ROWS[k % TAPE_ROWS.length];
    const x0 = x + 12 + row.indent * 12;
    const w = width - 24 - row.indent * 12;
    const x1 = x0 + w * row.a;
    let seg = `M${f1(x0)},${f1(y)}H${f1(x1)}`;
    if (row.gap) seg += `M${f1(x1 + w * row.gap)},${f1(y)}h${f1(w * row.b)}`;
    if (clipped && y < fadeEnd) faded.push({ y, d: seg });
    else d += seg;
    if (mark && k >= mark.from && y >= fadeEnd - fade * 0.5) {
      const u = clamp(mark.p * 1.6 - ((k - mark.from) / Math.max(1, full - mark.from)) * 0.6);
      if (u > 0) red += `M${f1(x - 4 - 16 * u)},${f1(y)}h${f1(16 * u)}`;
    }
  }
  const sw = thick ? 3.4 : Math.max(1, pitch * 0.45);
  const so = 0.35 + 0.55 * lit;
  items.push(<path key="rows" d={d} stroke={AMBER} strokeOpacity={so} strokeWidth={sw} strokeLinecap="round" fill="none" />);
  // faded rows, grouped into a few bands so a long strip stays light
  if (faded.length) {
    const bands = new Map<number, string>();
    for (const r of faded) {
      const b = Math.round(rowA(r.y) * 5);
      if (b > 0) bands.set(b, (bands.get(b) ?? '') + r.d);
    }
    bands.forEach((bd, b) => items.push(<path key={`f${b}`} d={bd} stroke={AMBER} strokeOpacity={so * (b / 5)} strokeWidth={sw} strokeLinecap="round" fill="none" />));
  }
  if (red) items.push(<path key="red" d={red} stroke={RED} strokeWidth={Math.min(4, pitch * 0.4)} strokeLinecap="round" fill="none" />);
  const edge = 0.3 + 0.5 * lit;
  return (
    <g opacity={opacity}>
      {clipped ? (
        <>
          {/* the body below the fade, then the fade itself in slices; no top edge, so it reads as running on */}
          <rect x={x} y={fadeEnd} width={width} height={Math.max(0, base - fadeEnd)} rx={4} fill={`url(#${id}-tape)`} stroke={AMBER} strokeOpacity={edge} strokeWidth={1.5} />
          <rect x={x} y={bodyTop} width={width} height={fade + 1} fill={`url(#${id}-tapefade)`} />
          <rect x={x - 0.75} y={bodyTop} width={1.5} height={fade + 1} fill={`url(#${id}-tapeedge)`} opacity={edge / 0.8} />
          <rect x={x + width - 0.75} y={bodyTop} width={1.5} height={fade + 1} fill={`url(#${id}-tapeedge)`} opacity={edge / 0.8} />
          {items}
          {/* "…": the strip runs on */}
          {[-1, 0, 1].map((j) => (
            <circle key={j} cx={f1(x + width / 2 + j * dotsH * 0.34)} cy={f1(clipTop + dotsH * 0.45)} r={f1(dotsH * 0.1)} fill={AMBER} fillOpacity={0.6 + 0.4 * lit} />
          ))}
        </>
      ) : (
        <>
          <rect x={x} y={top} width={width} height={base - top} rx={4} fill={`url(#${id}-tape)`} stroke={AMBER} strokeOpacity={edge} strokeWidth={1.5} />
          {items}
        </>
      )}
    </g>
  );
}

// ───────────────────────── labels ─────────────────────────
export function Label({
  x,
  y,
  text,
  size = 30,
  color = TXT,
  anchor = 'middle',
  opacity = 1,
  weight = 600,
  mono = false,
  spacing,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
  mono?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={f1(x)}
      y={f1(y)}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      opacity={opacity}
      fontFamily={mono ? MONO : FONT}
      fontWeight={weight}
      letterSpacing={spacing}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {text}
    </text>
  );
}

/** a gear's name, with an optional step number in a disc on the side nearest the gear */
export function NameTag({
  x,
  y,
  side,
  text,
  color,
  opacity = 1,
  num,
  numA = 0,
  size = 30,
  badgeR = 24,
}: {
  x: number;
  y: number;
  /** 'left' labels sit left of their gear (text ends at x), 'right' start at x */
  side: 'left' | 'right';
  text: string;
  color: string;
  opacity?: number;
  num?: string;
  numA?: number;
  size?: number;
  /** the step badge's radius; its digit is a third larger */
  badgeR?: number;
}) {
  if (opacity <= 0.01) return null;
  // the step badge is 48px across and its digit 32px by default, never smaller than 85% of that while it pops in
  const shift = badgeR * 2.5 * clamp(numA * 1.5);
  const dir = side === 'left' ? -1 : 1;
  return (
    <g opacity={opacity}>
      {num && numA > 0.01 && (
        <g transform={`translate(${f1(x + dir * badgeR)},${f1(y)}) scale(${(0.85 + 0.15 * clamp(numA)).toFixed(3)})`} opacity={clamp(numA)}>
          <circle r={badgeR} fill={color} />
          <text y={1.5} fontSize={(badgeR * 4) / 3} fontWeight={800} textAnchor="middle" dominantBaseline="middle" fill={DARK} fontFamily={FONT}>
            {num}
          </text>
        </g>
      )}
      <Label x={x + dir * shift} y={y} text={text} size={size} color={color} anchor={side === 'left' ? 'end' : 'start'} />
    </g>
  );
}

// ───────────────────────── sandbox ─────────────────────────
/** a clear glass box around (cx, cy), w×h front face, with a lamp on top */
export function Sandbox({
  id,
  cx,
  cy,
  w,
  h,
  opacity = 1,
  lamp = 0,
  lampColor = PASS,
}: {
  id: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  opacity?: number;
  /** 0 off, 1 lit */
  lamp?: number;
  lampColor?: string;
}) {
  if (opacity <= 0.01) return null;
  const dx = 34;
  const dy = -26;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const back = `M${x0 + dx},${y0 + dy}h${w}v${h}h${-w}Z`;
  const top = `M${x0},${y0}l${dx},${dy}h${w}l${-dx},${-dy}Z`;
  const side = `M${x0 + w},${y0}l${dx},${dy}v${h}l${-dx},${-dy}Z`;
  const lx = cx + dx / 2;
  const ly = y0 + dy / 2 - 20;
  return (
    <g opacity={opacity}>
      <path d={back} fill="none" stroke={GLASS} strokeOpacity={0.22} strokeWidth={1.5} />
      <path d={side} fill={GLASS} fillOpacity={0.05} stroke={GLASS} strokeOpacity={0.4} strokeWidth={1.5} />
      <path d={top} fill={GLASS} fillOpacity={0.07} stroke={GLASS} strokeOpacity={0.5} strokeWidth={1.5} />
      <rect x={x0} y={y0} width={w} height={h} rx={6} fill={`url(#${id}-glass)`} stroke={GLASS} strokeOpacity={0.7} strokeWidth={2} />
      {/* a sheen across the front */}
      <path d={`M${x0 + w * 0.08},${y0 + h}L${x0 + w * 0.3},${y0}h${w * 0.08}L${x0 + w * 0.16},${y0 + h}Z`} fill={GLASS} fillOpacity={0.05} />
      {/* lamp */}
      <path d={`M${lx},${y0 + dy / 2}v-6`} stroke={GLASS} strokeOpacity={0.6} strokeWidth={3} />
      {lamp > 0.01 && <circle cx={lx} cy={ly} r={46} fill={`url(#${id}-lampglow)`} opacity={lamp} />}
      <circle cx={lx} cy={ly} r={16} fill={mix('#232a38', lampColor, lamp)} stroke={GLASS} strokeOpacity={0.7} strokeWidth={2} />
      <defs>
        <radialGradient id={`${id}-lampglow`}>
          <stop offset="0.3" stopColor={lampColor} stopOpacity={0.6} />
          <stop offset="1" stopColor={lampColor} stopOpacity={0} />
        </radialGradient>
      </defs>
    </g>
  );
}

// ───────────────────────── solver ─────────────────────────
/** the figure made of a prompt, a bracket body and an underscore, with a lamp on its chest; feet at (x, y) */
export function Solver({
  id,
  x,
  y,
  s = 1,
  lamp = 1,
  color = WHITE,
  opacity = 1,
  cursor = 1,
  lampColor = '#ffe9a8',
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  lamp?: number;
  color?: string;
  opacity?: number;
  cursor?: number;
  lampColor?: string;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${f1(x)},${f1(y)}) scale(${s.toFixed(3)})`} opacity={opacity}>
      {lamp > 0.01 && <circle cx={0} cy={-62} r={44} fill={`url(#${id}-chest)`} opacity={lamp} />}
      {/* legs */}
      <path d="M-12,-30 L-15,0 M12,-30 L15,0" stroke={color} strokeWidth={5} strokeLinecap="round" />
      {/* bracket body */}
      <path d="M-18,-96 h-10 v66 h10 M18,-96 h10 v66 h-10" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={0} cy={-62} r={11} fill={mix('#2a2f3a', lampColor, lamp)} stroke={color} strokeWidth={2.5} />
      {/* head: a terminal window with a prompt */}
      <rect x={-30} y={-150} width={60} height={46} rx={8} fill="#141a26" stroke={color} strokeWidth={4} />
      <path d="M-18,-138 L-8,-127 L-18,-116" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M0,-115 h14" stroke={color} strokeWidth={4.5} strokeLinecap="round" opacity={cursor} />
      <defs>
        <radialGradient id={`${id}-chest`}>
          <stop offset="0.2" stopColor={lampColor} stopOpacity={0.75} />
          <stop offset="1" stopColor={lampColor} stopOpacity={0} />
        </radialGradient>
      </defs>
    </g>
  );
}

// ───────────────────────── props ─────────────────────────
/** a small file card centred on (x, y) */
export function FileCard({ x, y, s = 1, color = TXT, opacity = 1, dashed = false, rot = 0, lines = 3 }: { x: number; y: number; s?: number; color?: string; opacity?: number; dashed?: boolean; rot?: number; lines?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${f1(x)},${f1(y)}) rotate(${rot.toFixed(1)}) scale(${s.toFixed(3)})`} opacity={opacity}>
      <path d="M-22,-28h30l14,14v42h-44Z" fill={dashed ? 'none' : '#141a26'} stroke={color} strokeWidth={3} strokeDasharray={dashed ? '6 5' : undefined} strokeLinejoin="round" />
      {!dashed && <path d="M8,-28v14h14" fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" />}
      {!dashed && <path d={Array.from({ length: lines }, (_, i) => `M-13,${-6 + i * 10}h${i % 2 ? 18 : 26}`).join('')} stroke={color} strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" />}
    </g>
  );
}

export const WRENCH = 'M-4,-30 a14,14 0 1 0 8,0 v10 h-8 Z M-4,-18 v44 a4,4 0 0 0 8,0 v-44';
export function Wrench({ x, y, s = 1, color = TXT, opacity = 1, rot = 0, dashed = false }: { x: number; y: number; s?: number; color?: string; opacity?: number; rot?: number; dashed?: boolean }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${f1(x)},${f1(y)}) rotate(${rot.toFixed(1)}) scale(${s.toFixed(3)})`} opacity={opacity}>
      <path
        d="M-6,-10 L-6,30 a6,6 0 0 0 12,0 L6,-10 a16,16 0 0 0 8,-26 l-8,8 l-6,-2 l-2,-6 l8,-8 a16,16 0 0 0 -20,26 Z"
        fill={dashed ? 'none' : '#141a26'}
        stroke={color}
        strokeWidth={3}
        strokeLinejoin="round"
        strokeDasharray={dashed ? '6 5' : undefined}
      />
    </g>
  );
}

export function Dial({ x, y, s = 1, color = TXT, opacity = 1, needle = 0.3 }: { x: number; y: number; s?: number; color?: string; opacity?: number; needle?: number }) {
  if (opacity <= 0.01) return null;
  const a = Math.PI * (1 - needle);
  return (
    <g transform={`translate(${f1(x)},${f1(y)}) scale(${s.toFixed(3)})`} opacity={opacity}>
      <circle r={20} fill="#141a26" stroke={color} strokeWidth={3} />
      <path d="M-13,4 A14,14 0 0 1 13,4" fill="none" stroke={color} strokeOpacity={0.6} strokeWidth={2.5} />
      <path d={`M0,4 L${f1(13 * Math.cos(a))},${f1(4 - 13 * Math.sin(a))}`} stroke={color} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** a jagged crack from (x1,y1) to (x2,y2), drawn to `p` */
export function Crack({ x1, y1, x2, y2, p = 1, seed = 3, width = 4, color = RED }: { x1: number; y1: number; x2: number; y2: number; p?: number; seed?: number; width?: number; color?: string }) {
  if (p <= 0.01) return null;
  const r = mulberry32(seed);
  const n = 9;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  let d = `M${f1(x1)},${f1(y1)}`;
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const o = i === n ? 0 : (r() - 0.5) * len * 0.16;
    d += `L${f1(x1 + dx * u + nx * o)},${f1(y1 + dy * u + ny * o)}`;
  }
  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeOpacity={0.3} strokeWidth={width * 3} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
    </g>
  );
}

export const CHECK = 'M-14,1 L-4,11 L15,-11';

/** soft stage light, so the dark is not flat */
export function StageLight({ id, x = 640, y = 300, r = 620, color = '#ffd9a8', a = 1 }: { id: string; x?: number; y?: number; r?: number; color?: string; a?: number }) {
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={`${id}-stagelight`}>
          <stop offset="0" stopColor={color} stopOpacity={0.07 * a} />
          <stop offset="0.6" stopColor={color} stopOpacity={0.025 * a} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.66} fill={`url(#${id}-stagelight)`} />
    </g>
  );
}

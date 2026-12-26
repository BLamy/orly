// Linux in a Tab: the recurring cast. The disk (a 96 × 64 grid of 128 KB chunks, slate), a hot chunk (amber),
// the tab (a teal browser window, or a teal dot when it is a node), a peer (a green dot on the tailnet ring),
// the bucket (a grey drum, always far away), and private data (TV static with a key; plain data is tidy stripes).
// Every chapter draws these, so the same thing keeps the same shape, colour and name.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';
import type { CameraState, ChannelRef, Timeline } from '../../core';

// ---------------------------------------------------------------------------- colours
export const DISK = '#5b6770';
export const DISK_DIM = '#2c353d';
export const HOT = '#f2a900';
export const HOT_LIT = '#ffd35c';
export const TAB = '#1f7a8c';
export const TAB_LIT = '#4cc3d9';
export const PEER = '#3fae6a';
export const PEER_LIT = '#7fe0a2';
export const BUCKET = '#8a8f98';
export const SEAL = '#c0455a';
export const TROUBLE = '#ff5d73';
export const RIGHT = '#34d399';
export const INK = colors.TEXT;
export const SOFT = '#b8c4d4';
export const DIM = '#64707e';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ---------------------------------------------------------------------------- the disk, to scale
export const IMAGE_LEN = 805306368;
export const CHUNK = 131072;
export const COUNT = IMAGE_LEN / CHUNK; // 6,144
export const COLS = 96;
export const ROWS = COUNT / COLS; // 64

/** The real recorded boot profile: the first 100 chunks a boot to `login:` touches, in order. */
export const BOOT_PROFILE = [
  0, 2, 3, 2048, 66, 67, 4, 152, 88, 89, 90, 73, 94, 92, 93, 91, 68, 69, 72, 71, 78, 82, 169, 123, 131, 83, 79, 141,
  147, 70, 84, 142, 180, 143, 80, 77, 128, 130, 129, 95, 96, 97, 5, 253, 197, 211, 145, 81, 74, 213, 215, 216, 214,
  255, 87, 153, 4095, 4094, 4093, 4092, 4083, 16, 4088, 1, 8, 32, 246, 161, 159, 175, 133, 168, 261, 276, 277, 146,
  174, 204, 205, 144, 162, 247, 248, 166, 163, 212, 140, 240, 245, 241, 164, 242, 243, 244, 165, 260, 252, 249, 250,
  251,
];
export const HOT_SET = new Set(BOOT_PROFILE);
/** Order in which each hot chunk was first touched (or -1). */
export const HOT_ORDER: Int16Array = (() => {
  const a = new Int16Array(COUNT).fill(-1);
  BOOT_PROFILE.forEach((c, k) => {
    a[c] = k;
  });
  return a;
})();

// ---------------------------------------------------------------------------- helpers
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** progress of item i of n, all driven by one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 over u in 0..1 */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

const hex = (c: string) => parseInt(c.slice(1), 16);
/** Mix two '#rrggbb' colours. */
export const mix = (a: string, b: string, u: number) => {
  const pa = hex(a);
  const pb = hex(b);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const rgba = (c: string, a: number) => {
  const p = hex(c);
  return `rgba(${(p >> 16) & 255},${(p >> 8) & 255},${p & 255},${clamp01(a)})`;
};

/** A channel that is 0, rises to 1 at `on` and (optionally) falls back to 0 at `off`. */
export function vis(tl: Timeline, name: string, on: number, off?: number, din = 0.5, dout = 0.5): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at: on, dur: din, ease: ease.enter });
  if (off !== undefined) tl.tween(ch, 0, { at: off, dur: dout, ease: ease.move });
  return ch;
}

/** A 0 → 1 progress channel over [at, at + dur]. */
export function prog(tl: Timeline, name: string, at: number, dur: number, e = ease.move): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at, dur, ease: e });
  return ch;
}

/** Where a world point lands on the stage under a camera. */
export function toScreen(c: CameraState, x: number, y: number) {
  return { x: 640 + (x - c.x) * c.k, y: 360 + (y - c.y) * c.k };
}

// ---------------------------------------------------------------------------- defs
/** Gradients for the cast. Render once per chapter with that chapter's id prefix. */
export function CastDefs({ uid }: { uid: string }) {
  const glow = (id: string, c: string, a = 0.55) => (
    <radialGradient id={`${uid}-${id}`}>
      <stop offset="0" stopColor={c} stopOpacity={a} />
      <stop offset="0.45" stopColor={c} stopOpacity={a * 0.3} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  );
  return (
    <defs>
      {glow('gHot', HOT, 0.6)}
      {glow('gTab', TAB_LIT, 0.55)}
      {glow('gPeer', PEER_LIT, 0.55)}
      {glow('gTrouble', TROUBLE, 0.6)}
      {glow('gSeal', SEAL, 0.6)}
      {glow('gStage', '#9fc6ff', 0.07)}
      <linearGradient id={`${uid}-drum`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4a4f57" />
        <stop offset="0.35" stopColor="#b3b8c0" />
        <stop offset="0.6" stopColor="#8a8f98" />
        <stop offset="1" stopColor="#3b3f46" />
      </linearGradient>
      <linearGradient id={`${uid}-drumTop`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#d6dae0" />
        <stop offset="1" stopColor="#7d828b" />
      </linearGradient>
      <linearGradient id={`${uid}-tab`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#123540" />
        <stop offset="1" stopColor="#0b1a22" />
      </linearGradient>
      <radialGradient id={`${uid}-peer`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#d9ffe6" />
        <stop offset="0.3" stopColor={PEER_LIT} />
        <stop offset="0.8" stopColor={PEER} />
        <stop offset="1" stopColor="#1d5a36" />
      </radialGradient>
      <radialGradient id={`${uid}-node`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#d6f8ff" />
        <stop offset="0.3" stopColor={TAB_LIT} />
        <stop offset="0.8" stopColor={TAB} />
        <stop offset="1" stopColor="#0d3a44" />
      </radialGradient>
      <radialGradient id={`${uid}-off`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#8a949f" />
        <stop offset="0.8" stopColor="#3a424b" />
        <stop offset="1" stopColor="#22282e" />
      </radialGradient>
    </defs>
  );
}

export function StageLight({ uid, x, y, rx, ry, opacity = 1 }: { uid: string; x: number; y: number; rx: number; ry: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${uid}-gStage)`} opacity={opacity} />;
}

export function Glow({ uid, kind, x, y, r, opacity = 1 }: { uid: string; kind: 'gHot' | 'gTab' | 'gPeer' | 'gTrouble' | 'gSeal'; x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.01 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${kind})`} opacity={opacity} />;
}

// ---------------------------------------------------------------------------- text
export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  anchor = 'middle',
  opacity = 1,
  weight = 600,
  font = ui,
  halo = true,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
  font?: string;
  halo?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fill={color}
      textAnchor={anchor}
      opacity={opacity}
      stroke={halo ? 'rgba(6,10,18,0.85)' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.14) : undefined}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {text}
    </text>
  );
}

/** A small rounded pill, for 'Design, not built yet' and 'an example'. */
export function Tag({ x, y, text, color = HOT, opacity = 1, size = 20, anchor = 'middle' }: { x: number; y: number; text: string; color?: string; opacity?: number; size?: number; anchor?: 'start' | 'middle' | 'end' }) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.56 + size * 1.1;
  const h = size * 1.6;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={rgba(color, 0.14)} stroke={color} strokeWidth={1.5} />
      <text x={x0 + w / 2} y={y + size * 0.36} fontSize={size} fontFamily={ui} fontWeight={600} fill={color} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------- the disk
export interface DiskLook {
  x0: number;
  y0: number;
  cell: number;
  /** 0 = one solid slab, 1 = cut into cells */
  cut: number;
  /** per-cell colour, or null to skip; `a` is alpha, `g` draws a halo, `k` overrides the cut, `s` scales */
  paint: (i: number) => { c: string; a: number; dx?: number; dy?: number; s?: number; g?: boolean; k?: number } | null;
}

/** Draw the 6,144-cell disk on a canvas. Cells are drawn in two passes: plain, then bright ones with a halo. */
export function drawDisk(ctx: CanvasRenderingContext2D, d: DiskLook) {
  const maxGap = Math.max(0.8, d.cell * 0.26);
  const bright: { x: number; y: number; w: number; c: string; a: number }[] = [];
  for (let i = 0; i < COUNT; i++) {
    const p = d.paint(i);
    if (!p || p.a <= 0.01) continue;
    const gap = (p.k ?? d.cut) * maxGap;
    const s = d.cell - gap;
    const w = s * (p.s ?? 1);
    const x = d.x0 + (i % COLS) * d.cell + (s - w) / 2 + (p.dx ?? 0);
    const y = d.y0 + Math.floor(i / COLS) * d.cell + (s - w) / 2 + (p.dy ?? 0);
    if (p.g) {
      bright.push({ x, y, w, c: p.c, a: p.a });
      continue;
    }
    ctx.globalAlpha = p.a;
    ctx.fillStyle = p.c;
    const over = gap < 0.3 ? 0.6 : 0;
    ctx.fillRect(x, y, w + over, w + over);
  }
  for (const b of bright) {
    ctx.globalAlpha = b.a * 0.28;
    ctx.fillStyle = b.c;
    ctx.fillRect(b.x - b.w * 0.6, b.y - b.w * 0.6, b.w * 2.2, b.w * 2.2);
    ctx.globalAlpha = b.a;
    ctx.fillRect(b.x, b.y, b.w, b.w);
  }
  ctx.globalAlpha = 1;
}

/** A fixed per-chunk texture in 0.75..1, so the grid looks like data rather than a flat slab. */
export const TEXTURE: Float32Array = (() => {
  const a = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) a[i] = 0.75 + 0.25 * (((Math.imul(i + 7, 2654435761) >>> 0) % 101) / 101);
  return a;
})();

export const cellX = (x0: number, cell: number, i: number) => x0 + (i % COLS) * cell + cell / 2;
export const cellY = (y0: number, cell: number, i: number) => y0 + Math.floor(i / COLS) * cell + cell / 2;

// ---------------------------------------------------------------------------- objects
/** A browser window: rounded frame, title bar, three dots. */
export function TabFrame({
  x,
  y,
  w,
  h,
  uid,
  opacity = 1,
  stroke = TAB_LIT,
  bar = 34,
  fill = true,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  uid: string;
  opacity?: number;
  stroke?: string;
  bar?: number;
  fill?: boolean;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const r = Math.min(16, w * 0.06);
  const d = Math.max(3, bar * 0.17);
  return (
    <g opacity={opacity}>
      {fill && <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${uid}-tab)`} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={stroke} strokeWidth={2} />
      <line x1={x} x2={x + w} y1={y + bar} y2={y + bar} stroke={stroke} strokeOpacity={0.5} strokeWidth={1.5} />
      {[0, 1, 2].map((k) => (
        <circle key={k} cx={x + bar * 0.55 + k * d * 3} cy={y + bar / 2} r={d} fill={['#ff6b6b', '#ffc94d', '#5ad17a'][k]} opacity={0.85} />
      ))}
      {children}
    </g>
  );
}

/** The bucket: a grey drum with its job written under it. */
export function Drum({ x, y, r = 46, h = 70, label, uid, opacity = 1, size = 26, glow = 0, labelDy = 0 }: { x: number; y: number; r?: number; h?: number; label?: string; uid: string; opacity?: number; size?: number; glow?: number; labelDy?: number }) {
  if (opacity <= 0.01) return null;
  const ry = r * 0.3;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <ellipse cx={x} cy={y} rx={r * 1.9} ry={h} fill={`url(#${uid}-gTab)`} opacity={glow} />}
      <path d={`M${x - r},${y - h / 2} L${x - r},${y + h / 2} A${r},${ry} 0 0 0 ${x + r},${y + h / 2} L${x + r},${y - h / 2} Z`} fill={`url(#${uid}-drum)`} />
      {[0.18, 0.5].map((f) => (
        <path key={f} d={`M${x - r},${y - h / 2 + h * f} A${r},${ry} 0 0 0 ${x + r},${y - h / 2 + h * f}`} fill="none" stroke="#2c3036" strokeOpacity={0.5} strokeWidth={1.2} />
      ))}
      <ellipse cx={x} cy={y - h / 2} rx={r} ry={ry} fill={`url(#${uid}-drumTop)`} />
      {label && <Label x={x} y={y + h / 2 + ry + size + 6 + labelDy} text={label} size={size} color={SOFT} />}
    </g>
  );
}

/** A node on the tailnet: a lit sphere. kind 'peer' is green, 'tab' is teal, 'off' is dark. */
export function Node({ x, y, r = 16, kind = 'peer', uid, opacity = 1, name, nameSize = 22, nameDy, ring = 0 }: { x: number; y: number; r?: number; kind?: 'peer' | 'tab' | 'off'; uid: string; opacity?: number; name?: string; nameSize?: number; nameDy?: number; ring?: number }) {
  if (opacity <= 0.01) return null;
  const fill = kind === 'peer' ? 'peer' : kind === 'tab' ? 'node' : 'off';
  return (
    <g opacity={opacity}>
      {kind !== 'off' && <Glow uid={uid} kind={kind === 'peer' ? 'gPeer' : 'gTab'} x={x} y={y} r={r * 2.6} opacity={0.8} />}
      {ring > 0.01 && <circle cx={x} cy={y} r={r + 7} fill="none" stroke={kind === 'tab' ? TAB_LIT : PEER_LIT} strokeWidth={2.5} opacity={ring} />}
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-${fill})`} />
      {name && <Label x={x} y={y + (nameDy ?? r + nameSize + 4)} text={name} size={nameSize} color={kind === 'off' ? DIM : SOFT} />}
    </g>
  );
}

/** Private data: a block of TV static. `phase` makes it crawl. */
export function Noise({ x, y, w, h, n = 10, seed = 1, phase = 0, opacity = 1, tint = SEAL }: { x: number; y: number; w: number; h: number; n?: number; seed?: number; phase?: number; opacity?: number; tint?: string }) {
  if (opacity <= 0.01) return null;
  const m = Math.max(1, Math.round((n * h) / w));
  const cw = w / n;
  const ch = h / m;
  const f = Math.floor(phase * 12);
  const cells: ReactNode[] = [];
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const v = Math.abs(Math.sin((i + 1) * 12.9898 + (j + 1) * 78.233 + seed * 3.17 + f * 0.731) * 43758.5453) % 1;
      cells.push(<rect key={`${i}-${j}`} x={x + i * cw} y={y + j * ch} width={cw + 0.3} height={ch + 0.3} fill={v > 0.82 ? '#f4d6dc' : v > 0.5 ? tint : v > 0.25 ? '#5a2430' : '#1d0e13'} />);
    }
  return (
    <g opacity={opacity}>
      {cells}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={tint} strokeWidth={2} />
    </g>
  );
}

/** Plain data: tidy stripes you can see structure in. */
export function Stripes({ x, y, w, h, n = 7, color = SOFT, opacity = 1 }: { x: number; y: number; w: number; h: number; n?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const rows: ReactNode[] = [];
  for (let k = 0; k < n; k++) {
    const len = [0.9, 0.6, 0.75, 0.4, 0.85, 0.55, 0.7, 0.5, 0.8][k % 9];
    rows.push(<rect key={k} x={x + w * 0.1} y={y + h * 0.1 + (k * h * 0.8) / n + 2} width={w * 0.8 * len} height={Math.max(3, (h * 0.8) / n - 6)} rx={2} fill={color} opacity={0.75} />);
  }
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="#1a2430" stroke={color} strokeWidth={2} />
      {rows}
    </g>
  );
}

export function KeyIcon({ x, y, s = 1, color = HOT, opacity = 1, angle = 0 }: { x: number; y: number; s?: number; color?: string; opacity?: number; angle?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${angle}) scale(${s})`} opacity={opacity}>
      <circle cx={-14} cy={0} r={10} fill="none" stroke={color} strokeWidth={5} />
      <path d="M-4,0 H22 M14,0 V9 M20,0 V7" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

export function LockIcon({ x, y, s = 1, color = SOFT, open = 0, opacity = 1 }: { x: number; y: number; s?: number; color?: string; open?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d={`M-9,-4 V-12 A9,9 0 0 1 9,-12 V${-4 - open * 10}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
      <rect x={-14} y={-5} width={28} height={22} rx={4} fill={color} />
      <circle cx={0} cy={5} r={3} fill="#0b1220" />
    </g>
  );
}

export function Tick({ x, y, s = 1, color = RIGHT, opacity = 1, p = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number; p?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <path
      d={`M${x - 12 * s},${y} L${x - 3 * s},${y + 9 * s} L${x + 14 * s},${y - 10 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={5 * Math.sqrt(s)}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      strokeDasharray={1}
      strokeDashoffset={1 - clamp01(p)}
      opacity={opacity}
    />
  );
}

export function Cross({ x, y, s = 1, color = TROUBLE, opacity = 1, p = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number; p?: number }) {
  if (opacity <= 0.01) return null;
  const a = clamp01(p * 2);
  const b = clamp01(p * 2 - 1);
  return (
    <g opacity={opacity} stroke={color} strokeWidth={5 * Math.sqrt(s)} strokeLinecap="round">
      <line x1={x - 12 * s} y1={y - 12 * s} x2={x - 12 * s + 24 * s * a} y2={y - 12 * s + 24 * s * a} />
      {b > 0 && <line x1={x + 12 * s} y1={y - 12 * s} x2={x + 12 * s - 24 * s * b} y2={y - 12 * s + 24 * s * b} />}
    </g>
  );
}

/** A small dark terminal with a few lines of text. */
export function Terminal({ x, y, w, h, lines, opacity = 1, size = 22, cursor = 1, stroke = TAB_LIT, title }: { x: number; y: number; w: number; h: number; lines: string[]; opacity?: number; size?: number; cursor?: number; stroke?: string; title?: string }) {
  if (opacity <= 0.01) return null;
  const last = lines[lines.length - 1] ?? '';
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#071015" stroke={stroke} strokeWidth={2} />
      {title && <Label x={x + w / 2} y={y - 12} text={title} size={26} color={stroke} />}
      {lines.map((l, k) => (
        <text key={k} x={x + 14} y={y + 14 + size * (k + 1) * 1.15} fontSize={size} fontFamily={mono} fill="#cfe9ee">
          {l}
        </text>
      ))}
      {cursor > 0.5 && <rect x={x + 16 + last.length * size * 0.6} y={y + 14 + size * lines.length * 1.15 - size * 0.8} width={size * 0.55} height={size * 0.95} fill={TAB_LIT} />}
    </g>
  );
}

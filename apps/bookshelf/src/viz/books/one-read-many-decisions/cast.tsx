// One Read, Many Decisions: the recurring cast.
// piece = a rounded monospace chip · decision piece = violet rim + glow · structure piece = flat grey
// kept state = thin teal slabs stacked under a piece · code = amber mono · warning = red outlined tag
// the note = a cream card, always a made-up example.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const INK = '#eef2f8';
export const SOFT = '#cbd5e1';
export const DIM = '#8da2be';
export const FAINT = '#334155';
export const NIGHT = '#0a0e1a';
export const VIOLET = '#a78bfa';
export const VIOLET_LIT = '#ddd6fe';
export const VIOLET_DEEP = '#2e2358';
export const GREY = '#64748b';
export const GREY_TEXT = '#a3b1c4';
export const TEAL = '#2dd4bf';
export const TEAL_LIT = '#99f6e4';
export const TEAL_DIM = '#1b6f68';
export const AMBER = '#f59e0b';
export const AMBER_LIT = '#fcd34d';
export const RED = '#f87171';
export const GREEN = '#34d399';
export const CREAM = '#f5efe0';
export const CREAM_INK = '#2b2418';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── the made-up example ───────────────────────────────────────────────────
export const NOTE_TEXT = 'The export failed twice; I need the report for tomorrow.';
export const NOTE_PIECES = ['The', 'export', 'failed', 'twice', ';', 'I', 'need', 'the', 'report', 'for', 'tom', 'orrow', '.'];
/** where each piece starts in NOTE_TEXT */
export const NOTE_OFFSETS: number[] = (() => {
  const out: number[] = [];
  let from = 0;
  for (const p of NOTE_PIECES) {
    const at = NOTE_TEXT.indexOf(p, from);
    out.push(at);
    from = at + p.length;
  }
  return out;
})();
export const INSTR_PIECES = ['Class', 'ify', 'this', 'note', ':'];
export const TAPE_PIECES = ['{"', 'topic', '":"', 'export', '","', 'urg', 'ency', '":"', 'high', '"}'];
export const DECISION_IDX = [3, 8];
export const TOPIC = { name: 'topic', choices: ['billing', 'export', 'account'], pick: 1 };
export const URGENCY = { name: 'urgency', choices: ['low', 'medium', 'high'], pick: 2 };

// ── small maths ───────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
type Ease = (u: number) => number;
/** eased progress of a change that starts at `at` and lasts `dur` */
export const prog = (t: number, at: number, dur: number, e: Ease = ease.move) => e(clamp01((t - at) / dur));
/** comes in at `a`, leaves at `b` */
export const life = (t: number, a: number, b: number, fin = 0.45, fout = 0.45) =>
  Math.min(prog(t, a, fin, ease.enter), 1 - prog(t, b, fout, ease.move));
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const hash = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
type RGB = [number, number, number];
const rgbCache = new Map<string, RGB>();
const hexRGB = (h: string): RGB => {
  let c = rgbCache.get(h);
  if (!c) {
    const p = parseInt(h.slice(1), 16);
    c = [(p >> 16) & 255, (p >> 8) & 255, p & 255];
    rgbCache.set(h, c);
  }
  return c;
};
const hex2 = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
/** mix two hex colours (u = 0 gives a) */
export const mix = (a: string, b: string, u: number) => {
  const x = hexRGB(a);
  const y = hexRGB(b);
  const v = clamp01(u);
  return `#${hex2(lerp(x[0], y[0], v))}${hex2(lerp(x[1], y[1], v))}${hex2(lerp(x[2], y[2], v))}`;
};
/** width of a monospace string */
export const monoW = (s: string, fs: number) => s.length * fs * 0.6;
/** width of a piece chip */
export const chipW = (s: string, fs: number, pad = 20) => Math.max(fs * 1.9, monoW(s, fs) + pad);
/** lay out chips in a row: left edges and widths */
export function rowLayout(pieces: string[], fs: number, gap: number, x0: number, pad = 20) {
  const ws = pieces.map((p) => chipW(p, fs, pad));
  const xs: number[] = [];
  let x = x0;
  for (const w of ws) {
    xs.push(x);
    x += w + gap;
  }
  return { xs, ws, right: x - gap, width: x - gap - x0 };
}

// ── text ──────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  size = 28,
  fill = INK,
  anchor = 'middle',
  weight = 600,
  op = 1,
  font = ui,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  op?: number;
  font?: string;
  children: ReactNode;
}) {
  if (op <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      style={font === ui ? undefined : { fontFamily: font }}
      fontWeight={weight}
      fill={fill}
      textAnchor={anchor}
      opacity={Math.min(1, op)}
      stroke={NIGHT}
      strokeWidth={size > 50 ? 7 : 4}
      strokeOpacity={0.75}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

// ── gradients, once per frame ─────────────────────────────────────────────
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.2} />
        <stop offset="40%" stopColor="#ffffff" stopOpacity={0.03} />
        <stop offset="100%" stopColor="#000000" stopOpacity={0.3} />
      </linearGradient>
      <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fffaf0" />
        <stop offset="100%" stopColor="#e9dfc8" />
      </linearGradient>
      <radialGradient id={`${id}-vglow`}>
        <stop offset="0%" stopColor={VIOLET} stopOpacity={0.55} />
        <stop offset="100%" stopColor={VIOLET} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-tglow`}>
        <stop offset="0%" stopColor={TEAL} stopOpacity={0.5} />
        <stop offset="100%" stopColor={TEAL} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-aglow`}>
        <stop offset="0%" stopColor={AMBER} stopOpacity={0.4} />
        <stop offset="100%" stopColor={AMBER} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-vignette`} cx="50%" cy="45%" r="70%">
        <stop offset="0%" stopColor="#1b2440" stopOpacity={0.55} />
        <stop offset="100%" stopColor="#000000" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/** a soft pool of light behind the hero */
export function Backdrop({ id, cx = 640, cy = 300, rx = 620, ry = 360 }: { id: string; cx?: number; cy?: number; rx?: number; ry?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-vignette)`} />;
}

// ── a piece chip ──────────────────────────────────────────────────────────
/** role colours: v = how violet (decision), g = how grey (structure), c = how cream (note text) */
export function chipColors(v: number, g: number, c = 0, a = 0) {
  let rim = SOFT;
  let fill = '#243049';
  let ink = '#eef2f8';
  rim = mix(rim, GREY, g);
  fill = mix(fill, '#1a202c', g);
  ink = mix(ink, GREY_TEXT, g);
  rim = mix(rim, VIOLET, v);
  fill = mix(fill, VIOLET_DEEP, v);
  ink = mix(ink, '#f5f3ff', v);
  rim = mix(rim, '#d9cba8', c);
  fill = mix(fill, CREAM, c);
  ink = mix(ink, CREAM_INK, c);
  rim = mix(rim, AMBER, a);
  fill = mix(fill, '#2b1d06', a);
  ink = mix(ink, AMBER_LIT, a);
  return { rim, fill, ink };
}

export function Chip({
  id,
  x,
  y,
  w,
  h = 72,
  text,
  fs = 28,
  v = 0,
  g = 0,
  c = 0,
  a = 0,
  op = 1,
  glow = 0,
  scale = 1,
  textOp = 1,
  dashed = false,
}: {
  id: string;
  /** centre */
  x: number;
  y: number;
  w: number;
  h?: number;
  text: string;
  fs?: number;
  v?: number;
  g?: number;
  c?: number;
  /** how amber: written by code */
  a?: number;
  op?: number;
  glow?: number;
  scale?: number;
  textOp?: number;
  dashed?: boolean;
}) {
  if (op <= 0.01) return null;
  const { rim, fill, ink } = chipColors(v, g, c, a);
  const W = w * scale;
  const H = h * scale;
  const r = Math.min(16, H * 0.24);
  const halo = Math.max(glow, v * 0.9);
  return (
    <g opacity={op}>
      {halo > 0.02 && (
        <>
          <ellipse cx={x} cy={y} rx={W * 0.75 + 30} ry={H * 0.9 + 20} fill={`url(#${id}-vglow)`} opacity={halo} />
          <rect x={x - W / 2 - 6} y={y - H / 2 - 6} width={W + 12} height={H + 12} rx={r + 6} fill="none" stroke={VIOLET} strokeOpacity={0.35 * halo} strokeWidth={6} />
        </>
      )}
      <rect x={x - W / 2} y={y - H / 2 + 5} width={W} height={H} rx={r} fill="#000000" opacity={0.35} />
      <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx={r} fill={fill} />
      <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx={r} fill={`url(#${id}-sheen)`} />
      <rect
        x={x - W / 2}
        y={y - H / 2}
        width={W}
        height={H}
        rx={r}
        fill="none"
        stroke={rim}
        strokeWidth={2 + 2.5 * v}
        strokeDasharray={dashed ? '8 7' : undefined}
      />
      {textOp > 0.01 && (
        <text
          x={x}
          y={y + fs * scale * 0.35}
          fontSize={fs * scale}
          fontFamily={mono}
          style={{ fontFamily: mono }}
          fontWeight={600}
          fill={ink}
          textAnchor="middle"
          opacity={textOp}
        >
          {text}
        </text>
      )}
    </g>
  );
}

// ── kept state: a stack of thin teal slabs ────────────────────────────────
export function Stack({
  x,
  top,
  w,
  n = 5,
  slab = 7,
  pitch = 12,
  lit = 0,
  op = 1,
  grow = 1,
}: {
  /** centre */
  x: number;
  top: number;
  w: number;
  n?: number;
  slab?: number;
  pitch?: number;
  /** 1 = just made, bright; 0 = kept, dim teal */
  lit?: number;
  op?: number;
  /** 0..1, slabs appear top-down */
  grow?: number;
}) {
  if (op <= 0.01 || grow <= 0.01) return null;
  const body = mix(TEAL_DIM, TEAL, 0.25 + 0.75 * lit);
  const face = mix(body, '#ffffff', 0.35 + 0.25 * lit);
  const d = Math.min(5, w * 0.25);
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const u = clamp01(grow * n - i);
    if (u <= 0) break;
    const y = top + i * pitch - (1 - u) * 6;
    out.push(
      <g key={i} opacity={u}>
        <polygon points={`${x - w / 2},${y} ${x + w / 2},${y} ${x + w / 2 + d},${y - d * 0.6} ${x - w / 2 + d},${y - d * 0.6}`} fill={face} />
        <rect x={x - w / 2} y={y} width={w} height={slab} fill={body} />
      </g>,
    );
  }
  return (
    <g opacity={op}>
      {lit > 0.05 && (
        <rect x={x - w / 2 - 4} y={top - 6} width={w + 8} height={n * pitch + 6} rx={4} fill={TEAL} opacity={0.18 * lit} />
      )}
      {out}
    </g>
  );
}

// ── the note card ─────────────────────────────────────────────────────────
export function NoteCard({ id, x, y, w, h, op = 1, children }: { id: string; x: number; y: number; w: number; h: number; op?: number; children?: ReactNode }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      <rect x={x - w / 2 + 4} y={y - h / 2 + 10} width={w} height={h} rx={18} fill="#000" opacity={0.4} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill={`url(#${id}-paper)`} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill="none" stroke="#fffdf6" strokeOpacity={0.8} strokeWidth={2} />
      {children}
    </g>
  );
}

// ── warning tag (only for what the public code really does wrong) ─────────
export function Warning({ x, y, text, op = 1, size = 26, anchor = 'middle' }: { x: number; y: number; text: string; op?: number; size?: number; anchor?: 'start' | 'middle' | 'end' }) {
  if (op <= 0.01) return null;
  const w = text.length * size * 0.56 + 32;
  const h = size * 1.7;
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={op}>
      <rect x={left} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#2a0f14" stroke={RED} strokeWidth={3} />
      <text x={left + w / 2} y={y + size * 0.35} fontSize={size} fontFamily={ui} fontWeight={700} fill="#fecaca" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

/** a hand-drawn cross */
export function Cross({ x, y, r, op = 1, color = RED, width = 7, draw = 1 }: { x: number; y: number; r: number; op?: number; color?: string; width?: number; draw?: number }) {
  if (op <= 0.01 || draw <= 0.01) return null;
  const a = clamp01(draw * 2);
  const b = clamp01(draw * 2 - 1);
  return (
    <g opacity={op} stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** a small padlock */
export function Lock({ x, y, s = 1, open = 0, color = SOFT, op = 1 }: { x: number; y: number; s?: number; open?: number; color?: string; op?: number }) {
  if (op <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={op}>
      <path d={`M -7 -2 L -7 -9 A 7 7 0 0 1 7 -9 L 7 ${-2 - open * 7}`} fill="none" stroke={color} strokeWidth={3} transform={`translate(0 ${-open * 5})`} />
      <rect x={-11} y={-3} width={22} height={17} rx={3} fill={color} />
    </g>
  );
}

/** a horizontal square bracket with a tick in the middle */
export function Bracket({ x1, x2, y, up = true, color = DIM, op = 1, width = 2.5 }: { x1: number; x2: number; y: number; up?: boolean; color?: string; op?: number; width?: number }) {
  if (op <= 0.01 || x2 - x1 < 2) return null;
  const s = up ? -1 : 1;
  const h = 12;
  const m = (x1 + x2) / 2;
  return (
    <path
      d={`M ${x1} ${y + s * -h} L ${x1} ${y} L ${x2} ${y} L ${x2} ${y + s * -h} M ${m} ${y} L ${m} ${y + s * 8}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      opacity={op}
      strokeLinejoin="round"
    />
  );
}

/** the shared state from chapter 2 as one compact block: 18 columns × 6 layers of teal cells */
export function SharedBlock({ x, y, pitch = 10, cw = 7.5, lp = 22, ch = 17, t = 0, op = 1, glow = 0 }: { x: number; y: number; pitch?: number; cw?: number; lp?: number; ch?: number; t?: number; op?: number; glow?: number }) {
  if (op <= 0.01) return null;
  const cells: ReactNode[] = [];
  for (let i = 0; i < 18; i++) {
    for (let j = 0; j < 6; j++) {
      const shimmer = 0.12 + 0.1 * Math.sin(t * 1.5 - i * 0.35 + j * 0.6) + glow * 0.4;
      const base = mix(TEAL_DIM, TEAL, 0.25 + 0.45 * hash(i, j) + 0.3 * shimmer);
      cells.push(<rect key={`${i}-${j}`} x={x + i * pitch} y={y + j * lp} width={cw} height={ch} fill={base} />);
    }
  }
  return <g opacity={op}>{cells}</g>;
}
export const blockW = (pitch = 10, cw = 7.5) => 17 * pitch + cw;
export const blockH = (lp = 22, ch = 17) => 5 * lp + ch;

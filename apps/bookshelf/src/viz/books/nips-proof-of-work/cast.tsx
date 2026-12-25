// Proof of Work: the recurring cast. The id as a 16 by 16 grid of bits (teal when lit, a dark well
// when zero, the leading run of zeros outlined in white), the note as a tall amber-edged card with a
// dashed signature slot, the miner (a phone or a hot rack, rust red), and the gate (a green door
// with its price on it). Every chapter draws them from here so they keep one look and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette (look.cast in the plan)
// ---------------------------------------------------------------------------
export const ID = '#198a8a'; // the id, base teal
export const ID_LIT = '#3fd6cc'; // a one bit, lit
export const ID_DEEP = '#0f5c5c';
export const NOTE = '#e0a040'; // the note, and its nonce row
export const NOTE_LIT = '#f5c46a';
export const MINER = '#c0583c'; // the miner
export const MINER_LIT = '#ec7a55';
export const GATE = '#3c9a5a'; // the gate
export const GOOD = '#34d399'; // right
export const BAD = '#fb7185'; // trouble
export const RUN = '#f3f6fb'; // the outline of a zero run
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const SHEET = '#141b26';
export const SHEET_TOP = '#1c2533';
export const EDGE = '#3a4658';
export const WELL = '#0a1213'; // a zero bit

// ---------------------------------------------------------------------------
// Real data used in more than one chapter
// ---------------------------------------------------------------------------
export const PUBKEY = '8e0d3d3eb2881ec137a11debbcf7f9df8ea3401e976a8fb2ef9ee0e79a5e0ed7';
export const CREATED_AT = 1700000000;
export const CONTENT = 'pow on nostr';
export const WIN_NONCE = 52665;
export const WIN_ID = '0002e0aa992aff34853e5b11aa5247437750d5d889a55304c870f689f1b1b303';
export const SPEC_ID = '000000000e9d97a1ab09fc381030b346cdd7a142ad57e6df0b46dc9bef6c7e2d';
export const minedSerial = (nonce: number, target = 14): string =>
  JSON.stringify([0, PUBKEY, CREATED_AT, 1, [['nonce', String(nonce), String(target)]], CONTENT]);

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const smooth = (u: number): number => u * u * (3 - 2 * u);
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const hash01 = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const fmt = (n: number): string => Math.round(n).toLocaleString('en-US');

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
  rotate = 0,
  spacing,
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
  rotate?: number;
  spacing?: number;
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
      fontFamily={mono ? MONO : UI}
      opacity={opacity}
      letterSpacing={spacing}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      style={
        halo
          ? { paintOrder: 'stroke', stroke: colors.BG, strokeWidth: Math.max(4, size * 0.16), strokeLinejoin: 'round' }
          : undefined
      }
    >
      {children}
    </text>
  );
}

/** A soft round glow made of layered translucent circles (cheaper than a filter). */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.06} />
      <circle cx={x} cy={y} r={r * 0.7} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.42} fill={color} opacity={0.1} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Gradients. Each chapter mounts <CastDefs p="nips-proof-of-work-<n>" /> once and passes p along.
// ---------------------------------------------------------------------------
export function CastDefs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient id={`${p}-lit`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#7af0e4" />
        <stop offset="0.45" stopColor={ID_LIT} />
        <stop offset="1" stopColor={ID} />
      </linearGradient>
      <linearGradient id={`${p}-good`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#a7f3d0" />
        <stop offset="0.5" stopColor={GOOD} />
        <stop offset="1" stopColor="#15803d" />
      </linearGradient>
      <linearGradient id={`${p}-bad`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#fecdd3" />
        <stop offset="0.5" stopColor={BAD} />
        <stop offset="1" stopColor="#9f1239" />
      </linearGradient>
      <linearGradient id={`${p}-well`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#050909" />
        <stop offset="1" stopColor="#101b1c" />
      </linearGradient>
      <linearGradient id={`${p}-sheet`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor={SHEET_TOP} />
        <stop offset="1" stopColor={SHEET} />
      </linearGradient>
      <linearGradient id={`${p}-door`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#173a24" />
        <stop offset="0.5" stopColor="#225a36" />
        <stop offset="1" stopColor="#14301f" />
      </linearGradient>
      <linearGradient id={`${p}-rack`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a2320" />
        <stop offset="1" stopColor="#171312" />
      </linearGradient>
      <radialGradient id={`${p}-heat`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={MINER_LIT} stopOpacity="0.55" />
        <stop offset="1" stopColor={MINER} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${p}-coin`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#fde7a8" />
        <stop offset="0.6" stopColor="#d9a23c" />
        <stop offset="1" stopColor="#8a5a14" />
      </radialGradient>
    </defs>
  );
}

// ---------------------------------------------------------------------------
// The id: 256 bits as a 16 × 16 grid, read left to right, top row first.
// ---------------------------------------------------------------------------
export const GRID_N = 16;

/** The outline of the first n cells of a grid (n may be fractional while it is being swept). */
export function runPath(n: number, x: number, y: number, pitch: number, cols = GRID_N): string {
  if (n <= 0) return '';
  const pad = 3;
  const gap = pitch * 0.14;
  const full = Math.floor(n / cols + 1e-6);
  const rem = n - full * cols;
  const x0 = x - pad;
  const y0 = y - pad;
  const right = (k: number) => x + k * pitch - gap * Math.min(1, k) + pad;
  const bottom = (r: number) => y + r * pitch - gap + pad;
  if (full === 0) return `M${x0},${y0} H${right(rem)} V${bottom(1)} H${x0} Z`;
  if (rem <= 0.001) return `M${x0},${y0} H${right(cols)} V${bottom(full)} H${x0} Z`;
  return `M${x0},${y0} H${right(cols)} V${bottom(full)} H${right(rem)} V${bottom(full + 1)} H${x0} Z`;
}

export interface GridProps {
  p: string;
  x: number;
  y: number;
  pitch: number;
  bits: readonly number[];
  t: number;
  /** 0..1 per cell: 0 still flipping like a coin, 1 settled on its bit */
  settle?: (i: number) => number;
  /** cells outlined from the top left (fractional while sweeping) */
  run?: number;
  runColor?: string;
  /** lit colour: 'lit' teal, 'good' green, 'bad' red */
  tone?: 'lit' | 'good' | 'bad';
  opacity?: number;
  /** 0..1, each cell's arrival (flying in from `from`) */
  arrive?: (i: number) => number;
  from?: { x: number; y: number };
  /** number of rows shown (others folded away) */
  rows?: number;
  /** 0..1 a highlight on each cell (a white dot inside it) */
  mark?: (i: number) => number;
  /** seconds: a slow band of light sweeps diagonally across the lit cells */
  shine?: number;
}

export function IdGrid({
  p,
  x,
  y,
  pitch,
  bits,
  t,
  settle,
  run = 0,
  runColor = RUN,
  tone = 'lit',
  opacity = 1,
  arrive,
  from,
  rows = GRID_N,
  mark,
  shine,
}: GridProps) {
  const band = shine === undefined ? -9 : ((shine * 0.16) % 1.7) - 0.35;
  if (opacity <= 0.01) return null;
  const c = pitch * 0.86;
  const r = Math.max(2, pitch * 0.14);
  const fill = `url(#${p}-${tone})`;
  const cells: ReactNode[] = [];
  const n = Math.min(bits.length, rows * GRID_N);
  for (let i = 0; i < n; i++) {
    const col = i % GRID_N;
    const row = Math.floor(i / GRID_N);
    let cx = x + col * pitch;
    let cy = y + row * pitch;
    let sc = 1;
    let op = 1;
    if (arrive) {
      const a = arrive(i);
      if (a <= 0) continue;
      if (from && a < 1) {
        const e = smooth(a);
        cx = lerp(from.x, cx, e);
        cy = lerp(from.y, cy, e);
        sc = lerp(0.2, 1, e);
        op = clamp(a * 3);
      }
    }
    const st = settle ? settle(i) : 1;
    let lit = bits[i] === 1;
    let h = 1;
    if (st < 1) {
      const ph = t * 5.5 + hash01(i, 3) * 7;
      const k = Math.floor(ph);
      lit = st > 0.5 ? lit : hash01(i, k) > 0.5;
      h = Math.abs(Math.cos((ph - k) * Math.PI));
      h = lerp(h, 1, st);
    }
    const w = c * sc;
    const hh = Math.max(1, c * sc * h);
    const ox = cx + (c - w) / 2;
    const oy = cy + (c - hh) / 2;
    if (lit) {
      cells.push(
        <rect key={i} x={ox} y={oy} width={w} height={hh} rx={r} fill={fill} opacity={op} />,
      );
      const d = Math.abs((col + row) / 30 - band);
      if (d < 0.09) {
        cells.push(
          <rect key={`s${i}`} x={ox} y={oy} width={w} height={hh} rx={r} fill="#ffffff" opacity={op * 0.45 * (1 - d / 0.09)} />,
        );
      }
    } else {
      cells.push(
        <rect
          key={i}
          x={ox}
          y={oy}
          width={w}
          height={hh}
          rx={r}
          fill={`url(#${p}-well)`}
          stroke={ID}
          strokeOpacity={0.45}
          strokeWidth={1}
          opacity={op}
        />,
      );
    }
    const m = mark ? mark(i) : 0;
    if (m > 0.01) {
      cells.push(<circle key={`m${i}`} cx={cx + c / 2} cy={cy + c / 2} r={c * 0.2} fill={RUN} opacity={m} />);
    }
  }
  return (
    <g opacity={opacity}>
      {cells}
      {run > 0 && (
        <path
          d={runPath(run, x, y, pitch)}
          fill="none"
          stroke={runColor}
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ filter: 'none' }}
        />
      )}
    </g>
  );
}

/** Bits of a hex string, most significant first. */
export function hexBits(hex: string): number[] {
  const out: number[] = [];
  for (const ch of hex) {
    const v = parseInt(ch, 16);
    out.push((v >> 3) & 1, (v >> 2) & 1, (v >> 1) & 1, v & 1);
  }
  return out;
}
export function zeroRun(bits: readonly number[]): number {
  let n = 0;
  for (const b of bits) {
    if (b) break;
    n++;
  }
  return n;
}

// ---------------------------------------------------------------------------
// The note: a tall card with its fields, and a dashed slot for the signature.
// ---------------------------------------------------------------------------
export interface NoteRow {
  label: string;
  value: string;
  /** colour of the value */
  color?: string;
  /** 0..1 lit band behind the row */
  glow?: number;
  glowColor?: string;
  opacity?: number;
  /** opacity of the row's label alone */
  labelOpacity?: number;
}

export const ROW_H = 50;

export function NoteCard({
  p,
  x,
  y,
  w,
  rows,
  sig = 'empty',
  sigGlow = 0,
  opacity = 1,
  labelW = 104,
  size = 24,
  edge = NOTE,
  header,
  headerH = 0,
}: {
  p: string;
  x: number;
  y: number;
  w: number;
  rows: NoteRow[];
  sig?: 'empty' | 'filled' | 'none';
  sigGlow?: number;
  opacity?: number;
  labelW?: number;
  size?: number;
  edge?: string;
  header?: ReactNode;
  headerH?: number;
}) {
  if (opacity <= 0.01) return null;
  const pad = 22;
  const h = pad + headerH + rows.length * ROW_H + (sig === 'none' ? 0 : ROW_H + 10) + pad - 6;
  const sy = y + pad + headerH + rows.length * ROW_H + 6;
  return (
    <g opacity={opacity}>
      <rect x={x + 6} y={y + 10} width={w} height={h} rx={18} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={18} fill={`url(#${p}-sheet)`} stroke={edge} strokeWidth={2.5} />
      <rect x={x + 18} y={y + 1.5} width={w - 36} height={2} rx={1} fill="#fff" opacity={0.12} />
      {header}
      {rows.map((row, i) => {
        const ry = y + pad + headerH + i * ROW_H;
        const op = row.opacity ?? 1;
        if (op <= 0.01) return null;
        return (
          <g key={row.label + i} opacity={op}>
            {(row.glow ?? 0) > 0.01 && (
              <rect
                x={x + 8}
                y={ry + 2}
                width={w - 16}
                height={ROW_H - 6}
                rx={10}
                fill={row.glowColor ?? NOTE}
                opacity={0.2 * (row.glow ?? 0)}
                stroke={row.glowColor ?? NOTE}
                strokeOpacity={0.8 * (row.glow ?? 0)}
                strokeWidth={2}
              />
            )}
            {row.label && (row.labelOpacity ?? 1) > 0.01 && (
              <text x={x + pad} y={ry + ROW_H / 2 + 7} fontSize={20} fill={DIM} fontFamily={UI} fontWeight={500} opacity={row.labelOpacity ?? 1}>
                {row.label}
              </text>
            )}
            {row.value && (<text
              x={x + pad + labelW}
              y={ry + ROW_H / 2 + 8}
              fontSize={size}
              fill={row.color ?? INK}
              fontFamily={MONO}
              fontWeight={600}
            >
              {row.value}
            </text>)}
          </g>
        );
      })}
      {sig !== 'none' && (
        <g>
          {sigGlow > 0.01 && (
            <rect x={x + 8} y={sy - 2} width={w - 16} height={ROW_H + 4} rx={12} fill={BAD} opacity={0.14 * sigGlow} />
          )}
          <rect
            x={x + 14}
            y={sy + 2}
            width={w - 28}
            height={ROW_H - 4}
            rx={10}
            fill={sig === 'filled' ? 'rgba(52,211,153,0.12)' : 'none'}
            stroke={sig === 'filled' ? GOOD : DIM}
            strokeWidth={2}
            strokeDasharray={sig === 'filled' ? undefined : '8 7'}
          />
          <text x={x + pad + 6} y={sy + ROW_H / 2 + 7} fontSize={20} fill={sig === 'filled' ? GOOD : DIM} fontFamily={UI} fontWeight={500}>
            signature
          </text>
          {sig === 'filled' && (
            <path
              d={`M${x + pad + labelW + 10},${sy + 30} c20,-22 32,10 50,-6 s26,-14 40,2 s22,10 44,-8`}
              fill="none"
              stroke={GOOD}
              strokeWidth={3}
              strokeLinecap="round"
            />
          )}
        </g>
      )}
    </g>
  );
}
export const noteHeight = (rows: number, sig: boolean, headerH = 0): number =>
  22 + headerH + rows * ROW_H + (sig ? ROW_H + 10 : 0) + 16;

// ---------------------------------------------------------------------------
// The gate: a door with its price on it.
// ---------------------------------------------------------------------------
export function Gate({
  p,
  x,
  y,
  w = 150,
  h = 300,
  price,
  priceSize = 64,
  label,
  open = 0,
  verdict = 0,
  verdictKind = 'ok',
  opacity = 1,
}: {
  p: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  price: string;
  priceSize?: number;
  label?: string;
  /** 0..1 the door swings open */
  open?: number;
  /** 0..1 the verdict mark */
  verdict?: number;
  verdictKind?: 'ok' | 'no';
  opacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const doorW = w * (1 - 0.78 * open);
  return (
    <g opacity={opacity}>
      {/* frame */}
      <rect x={x - 12} y={y - 12} width={w + 24} height={h + 12} rx={14} fill="none" stroke={GATE} strokeWidth={4} />
      <rect x={x} y={y} width={w} height={h} fill="#06140b" />
      {open > 0.01 && <rect x={x} y={y} width={w} height={h} fill={GOOD} opacity={0.12 * open} />}
      {/* the door leaf */}
      <rect x={x} y={y} width={doorW} height={h} rx={4} fill={`url(#${p}-door)`} stroke={GATE} strokeWidth={2} />
      {open < 0.6 && (
        <g opacity={1 - open / 0.6}>
          <Txt x={x + w / 2} y={y + h * 0.42 + priceSize * 0.35} size={priceSize} color="#d6f5df" weight={700} mono>
            {price}
          </Txt>
          <circle cx={x + w - 20} cy={y + h * 0.62} r={6} fill="#9ad8ad" />
        </g>
      )}
      {label && (
        <Txt x={x + w / 2} y={y - 30} size={26} color="#8fe0a8" weight={600}>
          {label}
        </Txt>
      )}
      {verdict > 0.01 && verdictKind === 'ok' && (
        <g opacity={verdict} transform={`translate(${x + w / 2},${y + h + 46}) scale(${0.6 + 0.4 * verdict})`}>
          <circle r={28} fill={GOOD} opacity={0.18} stroke={GOOD} strokeWidth={3} />
          <path d="M-13,1 l9,10 l18,-21" fill="none" stroke={GOOD} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {verdict > 0.01 && verdictKind === 'no' && (
        <rect x={x - 22} y={y + h * 0.76 - 10} width={(w + 44) * verdict} height={20} rx={6} fill={BAD} />
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Small things
// ---------------------------------------------------------------------------
export function Tick({ x, y, s = 1, color = GOOD, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <circle r={20} fill={color} opacity={0.18} stroke={color} strokeWidth={2.5} />
      <path d="M-9,1 l6,7 l13,-15" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
export function Cross({ x, y, s = 1, color = BAD, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <circle r={20} fill={color} opacity={0.18} stroke={color} strokeWidth={2.5} />
      <path d="M-8,-8 l16,16 M8,-8 l-16,16" stroke={color} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

/** A coin seen edge-on as it spins: `spin` in turns. Shows H or T. */
export function Coin({ p, x, y, r, spin, face, opacity = 1 }: { p: string; x: number; y: number; r: number; spin: number; face: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const sx = Math.max(0.06, Math.abs(Math.cos(spin * Math.PI * 2)));
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${sx},1)`}>
      <ellipse cx={0} cy={6} rx={r} ry={r} fill="#4a3208" />
      <circle r={r} fill={`url(#${p}-coin)`} stroke="#fde68a" strokeWidth={2} />
      <circle r={r * 0.78} fill="none" stroke="#8a5a14" strokeWidth={2} opacity={0.6} />
      {sx > 0.35 && (
        <text y={r * 0.34} textAnchor="middle" fontSize={r * 0.95} fontWeight={800} fontFamily={UI} fill="#5a3a0a">
          {face}
        </text>
      )}
    </g>
  );
}

export function Bolt({ x, y, s = 1, color = NOTE_LIT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <path
      transform={`translate(${x},${y}) scale(${s})`}
      d="M4,-22 L-10,3 L-1,3 L-5,22 L11,-5 L2,-5 Z"
      fill={color}
      opacity={opacity}
      stroke="#000"
      strokeOpacity={0.3}
    />
  );
}

/** A key; `turn` 0..1 rotates it a quarter turn. */
export function Key({ x, y, s = 1, color = NOTE_LIT, turn = 0, opacity = 1, crossed = 0 }: { x: number; y: number; s?: number; color?: string; turn?: number; opacity?: number; crossed?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <g transform={`rotate(${-90 * turn})`}>
        <circle cx={-16} cy={0} r={13} fill="none" stroke={color} strokeWidth={5} />
        <path d="M-3,0 H26 M18,0 v9 M25,0 v7" stroke={color} strokeWidth={5} strokeLinecap="round" fill="none" />
      </g>
      {crossed > 0.01 && (
        <path d={`M-32,-22 L${-32 + 66 * crossed},${-22 + 44 * crossed}`} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
      )}
    </g>
  );
}

/** The phone: a rounded slab with a battery bar (`battery` 0..1). */
export function Phone({ x, y, s = 1, battery = 1, opacity = 1, glow = 0 }: { x: number; y: number; s?: number; battery?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const w = 96;
  const h = 176;
  const bc = battery > 0.5 ? GOOD : battery > 0.2 ? NOTE : BAD;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {glow > 0.01 && <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} rx={26} fill={MINER} opacity={0.18 * glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={18} fill="#1a1d24" stroke={MINER_LIT} strokeWidth={3} />
      <rect x={-w / 2 + 8} y={-h / 2 + 22} width={w - 16} height={h - 44} rx={6} fill="#0d1118" />
      <rect x={-12} y={-h / 2 + 9} width={24} height={4} rx={2} fill="#3a4050" />
      {/* battery */}
      <rect x={-26} y={h / 2 - 54} width={46} height={22} rx={4} fill="none" stroke={INK} strokeWidth={2.5} />
      <rect x={21} y={h / 2 - 48} width={5} height={10} rx={1} fill={INK} />
      <rect x={-23} y={h / 2 - 51} width={Math.max(0, 40 * battery)} height={16} rx={2} fill={bc} />
    </g>
  );
}

/** The provider: a wide rack with blinking lights and a heat glow (`heat` 0..1). */
export function Rack({ p, x, y, w = 220, h = 250, heat = 0, t = 0, opacity = 1 }: { p: string; x: number; y: number; w?: number; h?: number; heat?: number; t?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const units = 5;
  const uh = (h - 24) / units;
  return (
    <g opacity={opacity}>
      {heat > 0.01 && (
        <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.9} ry={h * 0.75} fill={`url(#${p}-heat)`} opacity={heat * (0.75 + 0.25 * Math.sin(t * 6))} />
      )}
      <rect x={x} y={y} width={w} height={h} rx={12} fill={`url(#${p}-rack)`} stroke={MINER_LIT} strokeWidth={3} />
      {Array.from({ length: units }, (_, u) => {
        const uy = y + 12 + u * uh;
        return (
          <g key={u}>
            <rect x={x + 12} y={uy + 4} width={w - 24} height={uh - 8} rx={5} fill="#0f0c0b" stroke="#3b302b" />
            {Array.from({ length: 6 }, (_, k) => {
              const on = heat > 0.05 ? hash01(u * 7 + k, Math.floor(t * 9)) > 0.45 : k % 2 === 0;
              return <circle key={k} cx={x + 28 + k * 14} cy={uy + uh / 2} r={3.5} fill={on ? MINER_LIT : '#3b302b'} />;
            })}
            <rect x={x + w - 80} y={uy + uh / 2 - 3} width={52} height={6} rx={3} fill="#3b302b" />
          </g>
        );
      })}
    </g>
  );
}

/** A pickaxe, the sign for mining. */
export function Pickaxe({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(-30)`} opacity={opacity}>
      <path d="M-4,-6 L4,-6 L4,46 L-4,46 Z" fill="#a07850" />
      <path d="M-44,-4 Q0,-34 44,-4 Q0,-22 -44,-4 Z" fill="#c9d2dc" stroke="#6b7480" strokeWidth={2} />
    </g>
  );
}

/** A curved bracket under (or over) a span, with its label. */
export function SpanBracket({ x1, x2, y, up = false, color = INK, opacity = 1 }: { x1: number; x2: number; y: number; up?: boolean; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const d = up ? -1 : 1;
  const m = (x1 + x2) / 2;
  return (
    <path
      d={`M${x1},${y} q0,${10 * d} 10,${10 * d} H${m - 10} q10,0 10,${10 * d} q0,${-10 * d} 10,${-10 * d} H${x2 - 10} q10,0 10,${-10 * d}`}
      fill="none"
      stroke={color}
      strokeWidth={3}
      opacity={opacity}
      strokeLinecap="round"
    />
  );
}

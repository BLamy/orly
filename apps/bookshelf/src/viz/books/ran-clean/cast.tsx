// Ran Clean: the recurring cast — the SegmentRevenue sheet (a lit slate ledger of 22 × 12 cells), the program ribbon
// that threads across it, the three lamps (RAN, ASKED FOR, LEFT ALONE), the N/A cells and the independent stencil.
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

// ───────────────────────── palette ─────────────────────────

export const INK = '#e8edf2';
export const DIM = '#9aabbf';
export const SLATE = '#2a3340';
export const LINE = '#8fb3d9';
export const PROGRAM = '#5fd0a5';
export const PASS = '#3fe08c';
export const FAIL = '#ff6b5f';
export const FAIL_TEXT = '#ffc2bb';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** Item i of n driven by one channel p in 0..1; each item takes `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.25) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const typed = (s: string, u: number) => s.slice(0, Math.round(clamp(u) * s.length));
/** a 0 → 1 → 0 bump as u goes 0 → 1 */
export const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));

export const pathD = (pts: Pt[], close = false) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';

/** A path measured once, so it can be cut at any fraction of its length. */
export interface Trace {
  pts: Pt[];
  cum: number[];
  len: number;
}
export function trace(pts: Pt[]): Trace {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
/** The piece of a trace between fractions a and b. */
export function slice(tr: Trace, a: number, b: number): Pt[] {
  const A = clamp(a) * tr.len;
  const B = clamp(b) * tr.len;
  if (B <= A) return [];
  const at = (L: number): Pt => {
    let i = 1;
    while (i < tr.pts.length - 1 && tr.cum[i] < L) i++;
    const p = tr.pts[i - 1];
    const q = tr.pts[i];
    const seg = tr.cum[i] - tr.cum[i - 1] || 1;
    const f = clamp((L - tr.cum[i - 1]) / seg);
    return [lerp(p[0], q[0], f), lerp(p[1], q[1], f)];
  };
  const out: Pt[] = [at(A)];
  for (let i = 1; i < tr.pts.length - 1; i++) if (tr.cum[i] > A && tr.cum[i] < B) out.push(tr.pts[i]);
  out.push(at(B));
  return out;
}
export const pointAt = (tr: Trace, u: number): Pt => {
  const s = slice(tr, 0, Math.max(1e-4, u));
  return s.length ? s[s.length - 1] : tr.pts[0];
};
/** Fraction along the trace of the vertex closest to p. */
export function fracNear(tr: Trace, p: Pt): number {
  let best = 0;
  let bd = Infinity;
  tr.pts.forEach((q, i) => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return tr.cum[best] / tr.len;
}
/** The same polyline shifted sideways by d (normals averaged at the corners). */
export function offset(pts: Pt[], d: number): Pt[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    return [p[0] - (ty / l) * d, p[1] + (tx / l) * d];
  });
}
/** A polyline with its corners rounded (quadratic, sampled), so ribbons bend instead of kink. */
export function rounded(ctrl: Pt[], r = 14, per = 6): Pt[] {
  if (ctrl.length < 3) return ctrl.slice();
  const out: Pt[] = [ctrl[0]];
  for (let i = 1; i < ctrl.length - 1; i++) {
    const [p, c, n] = [ctrl[i - 1], ctrl[i], ctrl[i + 1]];
    const l1 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    const l2 = Math.hypot(n[0] - c[0], n[1] - c[1]) || 1;
    const k1 = Math.min(r, l1 / 2) / l1;
    const k2 = Math.min(r, l2 / 2) / l2;
    const a: Pt = [c[0] + (p[0] - c[0]) * k1, c[1] + (p[1] - c[1]) * k1];
    const b: Pt = [c[0] + (n[0] - c[0]) * k2, c[1] + (n[1] - c[1]) * k2];
    for (let k = 0; k <= per; k++) {
      const t = k / per;
      out.push([
        (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
        (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
      ]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

// ───────────────────────── the sheet ─────────────────────────

/** 22 columns × 12 data rows, with a header row above them. */
export const SH = { x0: 60, y0: 96, cw: 38, rh: 32, cols: 22, rows: 12 } as const;
export const SHEET_W = SH.cw * SH.cols;
export const SHEET_H = SH.rh * (SH.rows + 1);
export const SHEET_CX = SH.x0 + SHEET_W / 2;
export const SHEET_CY = SH.y0 + SHEET_H / 2;
export const colX = (c: number) => SH.x0 + c * SH.cw;
export const rowY = (r: number) => SH.y0 + (r + 1) * SH.rh;

/** value: a number that stays · blank: stays empty · req: a change that was asked for · na: a blank the program
 *  filled with N/A · kept: a number inside the agent's plan that it left as it was */
export type Kind = 'value' | 'blank' | 'req' | 'na' | 'kept';
export interface Cell {
  i: number;
  col: number;
  row: number;
  x: number;
  y: number;
  cx: number;
  cy: number;
  kind: Kind;
  /** width of the pale bar that stands for the cell's number */
  bar: number;
  /** inside the agent's own fill plan */
  inPlan: boolean;
  /** order in which the program writes it (req and na only), else -1 */
  order: number;
  /** order among the 200 cells that should stay as they were, else -1 */
  reg: number;
  /** order among the 64 requested cells, else -1 */
  ask: number;
}

/** The agent's fill plan: two blocks of columns. Block A holds 27 requested cells and 9 N/A; block B holds 37
 *  requested cells, 15 N/A and 8 numbers it left alone. 64 requested; 200 everything else; 24 N/A. */
export const PLAN_A = [6, 8] as const;
export const PLAN_B = [15, 19] as const;
export const inPlanCol = (c: number) => (c >= PLAN_A[0] && c <= PLAN_A[1]) || (c >= PLAN_B[0] && c <= PLAN_B[1]);

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildCells(): Cell[] {
  const rand = mulberry32(2612);
  const cells: Cell[] = [];
  for (let row = 0; row < SH.rows; row++)
    for (let col = 0; col < SH.cols; col++) {
      const x = colX(col);
      const y = rowY(row);
      cells.push({
        i: cells.length,
        col,
        row,
        x,
        y,
        cx: x + SH.cw / 2,
        cy: y + SH.rh / 2,
        kind: col === 0 || rand() > 0.16 ? 'value' : 'blank',
        bar: col === 0 ? 22 + Math.floor(rand() * 10) : 10 + Math.floor(rand() * 16),
        inPlan: inPlanCol(col),
        order: -1,
        reg: -1,
        ask: -1,
      });
    }
  const blockA = shuffle(cells.filter((c) => c.col >= PLAN_A[0] && c.col <= PLAN_A[1]), rand);
  blockA.forEach((c, k) => (c.kind = k < 9 ? 'na' : 'req'));
  const blockB = shuffle(cells.filter((c) => c.col >= PLAN_B[0] && c.col <= PLAN_B[1]), rand);
  blockB.forEach((c, k) => (c.kind = k < 15 ? 'na' : k < 23 ? 'kept' : 'req'));
  // the program walks the blocks column by column, down one and up the next
  const touched = cells
    .filter((c) => c.kind === 'req' || c.kind === 'na')
    .sort((a, b) => a.col - b.col || (a.col % 2 === 0 ? a.row - b.row : b.row - a.row));
  touched.forEach((c, k) => (c.order = k));
  let reg = 0;
  let ask = 0;
  // regression cells counted in reading order, so a sweep from the top meets them in order
  for (const c of cells) {
    if (c.kind === 'req') c.ask = ask++;
    else c.reg = reg++;
  }
  return cells;
}
export const CELLS = buildCells();
export const TOUCHED = CELLS.filter((c) => c.order >= 0).sort((a, b) => a.order - b.order);
export const NA_CELLS = CELLS.filter((c) => c.kind === 'na');
export const REQ_CELLS = CELLS.filter((c) => c.kind === 'req');
export const REG_CELLS = CELLS.filter((c) => c.reg >= 0);
export const cellAt = (col: number, row: number) => CELLS[row * SH.cols + col];

/** How one cell looks in a frame. Every field 0..1. */
export interface CellLook {
  /** req/na: how far the program has written it */
  fill?: number;
  /** a pale ring: being looked at */
  ring?: number;
  /** green: a check passed */
  glow?: number;
  /** red N/A: a check failed */
  flag?: number;
  /** brighten for a moment (recalculation, a beam passing) */
  lit?: number;
  /** a faint pale-blue outline: one regression check on this cell */
  check?: number;
}

const GRID_D = (() => {
  let d = '';
  for (let c = 1; c < SH.cols; c++) d += `M${colX(c)},${SH.y0}V${SH.y0 + SHEET_H}`;
  for (let r = 1; r <= SH.rows; r++) d += `M${SH.x0},${SH.y0 + r * SH.rh}H${SH.x0 + SHEET_W}`;
  return d;
})();
const HEADER_BARS = Array.from({ length: SH.cols }, (_, c) => (c === 0 ? 30 : 12 + ((c * 7) % 11)));

/** "N/A", drawn as strokes (it repeats 24 times, so it is a mark, not a label) */
export const NA_GLYPH = 'M-13,7V-7L-5.5,7V-7M-1.5,8L2.5,-8M4.5,7L9,-7L13.5,7M6.2,2.4H11.8';

/** `tone` 1 is the flagged red cell, 0 the same cell dark and unchecked; `solid` fills it red: a check that failed. */
export function NACell({ c, u, scale = 1, tone = 1, solid = 0 }: { c: Cell; u: number; scale?: number; tone?: number; solid?: number }) {
  if (u <= 0.001) return null;
  const s = scale * (1 + 0.28 * bump(clamp(u * 1.4)));
  const t = clamp(tone);
  const f = clamp(solid);
  const box = { x: -SH.cw / 2 + 1.5, y: -SH.rh / 2 + 1.5, width: SH.cw - 3, height: SH.rh - 3, rx: 3 };
  return (
    <g transform={`translate(${c.cx},${c.cy}) scale(${s.toFixed(3)})`} opacity={clamp(u * 1.6)}>
      {t < 0.999 && (
        <g opacity={1 - t}>
          <rect {...box} fill="#1b2129" stroke="#56616e" strokeWidth={1.6} />
          <path d={NA_GLYPH} fill="none" stroke="#6b7684" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {t > 0.001 && (
        <g opacity={t}>
          <rect {...box} fill="#3a1714" stroke={FAIL} strokeWidth={2.4} />
          {f > 0.001 && <rect {...box} fill={FAIL} opacity={0.88 * f} />}
          <path d={NA_GLYPH} fill="none" stroke={f > 0.5 ? '#1a0806' : FAIL_TEXT} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

export function Sheet({
  id,
  look,
  light = 1,
  sheen = -1,
  tab = 1,
  children,
}: {
  id: string;
  look: (c: Cell) => CellLook;
  /** the lamp above the ledger, 0..1 */
  light?: number;
  /** position of a slow diagonal sheen, 0..1 across the sheet (outside: none) */
  sheen?: number;
  /** the SegmentRevenue tab */
  tab?: number;
  children?: ReactNode;
}) {
  const { x0, y0, cw, rh } = SH;
  const marks: ReactNode[] = [];
  const over: ReactNode[] = [];
  const flags: ReactNode[] = [];
  for (const c of CELLS) {
    const L = look(c);
    const fill = c.kind === 'req' || c.kind === 'na' ? (L.fill ?? 0) : c.kind === 'blank' ? 0 : 1;
    const flag = c.kind === 'na' ? (L.flag ?? 0) : 0;
    const glow = L.glow ?? 0;
    const lit = L.lit ?? 0;
    const ring = L.ring ?? 0;
    const check = L.check ?? 0;
    if (check > 0.01)
      over.push(
        <rect key={`c${c.i}`} x={c.x + 3} y={c.y + 3} width={cw - 6} height={rh - 6} rx={3} fill={LINE} fillOpacity={0.07 * check} stroke="#a9cdf2" strokeOpacity={0.85 * check} strokeWidth={1.5} />,
      );
    if (glow > 0.01)
      over.push(
        <rect key={`g${c.i}`} x={c.x + 2} y={c.y + 2} width={cw - 4} height={rh - 4} rx={3} fill={PASS} fillOpacity={0.24 * glow} stroke={PASS} strokeOpacity={glow} strokeWidth={1.8} />,
      );
    if (lit > 0.01) over.push(<rect key={`l${c.i}`} x={c.x + 1} y={c.y + 1} width={cw - 2} height={rh - 2} fill="#cfe3ff" fillOpacity={0.2 * lit} />);
    if (ring > 0.01)
      over.push(<rect key={`r${c.i}`} x={c.x + 2.5} y={c.y + 2.5} width={cw - 5} height={rh - 5} rx={3} fill="none" stroke={INK} strokeOpacity={0.75 * ring} strokeWidth={1.5} />);
    const show = fill * (1 - clamp(flag * 2));
    if (show > 0.01) {
      const w = c.kind === 'na' ? 12 : c.bar;
      const left = c.col === 0;
      const bx = left ? c.x + 6 : c.x + cw - 6 - w * fill;
      const col = glow > 0.01 ? '#d8ffe9' : c.kind === 'req' || c.kind === 'na' ? '#dbe7f4' : '#a9bdd4';
      marks.push(<rect key={`b${c.i}`} x={bx} y={c.cy - 2.5} width={Math.max(0.1, w * fill)} height={5} rx={2.5} fill={col} opacity={(0.42 + 0.4 * glow + 0.3 * lit) * show} />);
    }
    if (flag > 0.001) flags.push(<NACell key={`n${c.i}`} c={c} u={flag} />);
  }
  const sx = x0 + SHEET_W * sheen;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#36424f" />
          <stop offset="1" stopColor="#1f2630" />
        </linearGradient>
        <radialGradient id={`${id}-lamp`} cx="0.5" cy="0" r="0.9">
          <stop offset="0" stopColor="#dfeaff" stopOpacity={0.16} />
          <stop offset="0.6" stopColor="#dfeaff" stopOpacity={0.03} />
          <stop offset="1" stopColor="#dfeaff" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-pool`} cx="0.5" cy="0.45" r="0.5">
          <stop offset="0" stopColor="#c7d7ee" stopOpacity={0.09} />
          <stop offset="1" stopColor="#c7d7ee" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.07} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x={x0} y={y0} width={SHEET_W} height={SHEET_H} rx={6} />
        </clipPath>
      </defs>
      {/* the pool of light the ledger sits in, and its shadow */}
      <ellipse cx={SHEET_CX} cy={SHEET_CY + 10} rx={SHEET_W * 0.78} ry={SHEET_H * 0.85} fill={`url(#${id}-pool)`} opacity={light} />
      <rect x={x0 + 8} y={y0 + 18} width={SHEET_W - 16} height={SHEET_H} rx={10} fill="#000" opacity={0.28} />
      <rect x={x0 + 2} y={y0 + 8} width={SHEET_W - 4} height={SHEET_H} rx={8} fill="#000" opacity={0.3} />
      {/* thickness: the board's lower edge */}
      <rect x={x0} y={y0 + 5} width={SHEET_W} height={SHEET_H} rx={6} fill="#141920" />
      {/* tab */}
      {tab > 0.01 && (
        <g opacity={tab}>
          <path d={`M${x0 + 8},${y0} L${x0 + 18},${y0 - 38} H${x0 + 252} L${x0 + 262},${y0} Z`} fill="#2f3a48" stroke={LINE} strokeOpacity={0.35} />
          <text x={x0 + 135} y={y0 - 11} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={24} fill={INK}>
            SegmentRevenue
          </text>
        </g>
      )}
      <rect x={x0} y={y0} width={SHEET_W} height={SHEET_H} rx={6} fill={`url(#${id}-body)`} />
      <rect x={x0} y={y0} width={SHEET_W} height={SHEET_H} rx={6} fill={`url(#${id}-lamp)`} opacity={light} />
      {/* header row and label column */}
      <rect x={x0} y={y0} width={SHEET_W} height={rh} fill="#161c24" opacity={0.75} clipPath={`url(#${id}-clip)`} />
      <rect x={x0} y={y0 + rh} width={cw} height={SHEET_H - rh} fill="#161c24" opacity={0.35} />
      {HEADER_BARS.map((w, c) => (
        <rect key={c} x={c === 0 ? colX(c) + 6 : colX(c) + (cw - w) / 2} y={y0 + rh / 2 - 2.5} width={w} height={5} rx={2.5} fill="#c8d8ea" opacity={0.55} />
      ))}
      {marks}
      <path d={GRID_D} stroke={LINE} strokeOpacity={0.2} strokeWidth={1} fill="none" />
      <line x1={x0} x2={x0 + SHEET_W} y1={y0 + rh} y2={y0 + rh} stroke={LINE} strokeOpacity={0.45} />
      {sheen > -0.3 && sheen < 1.3 && (
        <g clipPath={`url(#${id}-clip)`}>
          <rect x={sx - 160} y={y0} width={320} height={SHEET_H} fill={`url(#${id}-sheen)`} transform={`skewX(-18) translate(${(SHEET_CY * 0.325).toFixed(1)},0)`} />
        </g>
      )}
      {over}
      {/* rim of light along the top edge */}
      <path d={`M${x0 + 6},${y0 + 0.75} H${x0 + SHEET_W - 6}`} stroke="#cfe3ff" strokeOpacity={0.55} strokeWidth={1.5} />
      <rect x={x0} y={y0} width={SHEET_W} height={SHEET_H} rx={6} fill="none" stroke={LINE} strokeOpacity={0.3} />
      {children}
      {flags}
    </g>
  );
}

// ───────────────────────── the agent ─────────────────────────

/** Where the agent sits in chapter one: the empty strip right of the sheet, below the lamp column. */
export const AGENT = { x: 1080, y: 404, w: 172, h: 76 } as const;

/** The agent: a small rounded block with one pulsing dot, labeled AGENT. The program always leaves from its left side. */
export function Agent({
  id,
  x = AGENT.x,
  y = AGENT.y,
  opacity = 1,
  pulse = 0,
  life = 0,
}: {
  id: string;
  x?: number;
  y?: number;
  opacity?: number;
  /** a 0..1 bump: the agent deciding */
  pulse?: number;
  /** seconds, for the dot's slow breath */
  life?: number;
}) {
  if (opacity <= 0.001) return null;
  const { w, h } = AGENT;
  const dx = x - w / 2 + 32;
  const breath = 0.5 + 0.5 * Math.sin(life * 2.6);
  const p = bump(clamp(pulse));
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-agent`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34404e" />
          <stop offset="1" stopColor="#181e27" />
        </linearGradient>
      </defs>
      <rect x={x - w / 2 + 4} y={y - h / 2 + 10} width={w} height={h} rx={20} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={20} fill={`url(#${id}-agent)`} stroke={INK} strokeOpacity={0.45 + 0.4 * p} strokeWidth={1.6} />
      <path d={`M${x - w / 2 + 16},${y - h / 2 + 1} H${x + w / 2 - 16}`} stroke="#dfeaff" strokeOpacity={0.5} strokeWidth={1.4} />
      <circle cx={dx} cy={y} r={15 + 4 * breath + 16 * p} fill={INK} opacity={0.08 + 0.05 * breath + 0.16 * p} />
      <circle cx={dx} cy={y} r={7.5 + 3 * p} fill={INK} />
      <text x={dx + 22} y={y + 9.5} fontFamily={FONT} fontWeight={700} fontSize={26} letterSpacing={2} fill={INK}>
        AGENT
      </text>
    </g>
  );
}

// ───────────────────────── the program ribbon ─────────────────────────

/** The program's walk in chapter one: out of the agent's left side, under the sheet to its left edge, in along the
 *  header, down and up each planned column through every cell it writes, under the sheet from block A to block B,
 *  and out at the top. */
export const WALK = (() => {
  const cx = (c: number) => colX(c) + SH.cw / 2;
  const under = SH.y0 + SHEET_H + 36;
  const ctrl: Pt[] = [
    [AGENT.x - AGENT.w / 2 + 6, AGENT.y],
    [920, AGENT.y],
    [920, under],
    [42, under],
    [42, SH.y0 + SH.rh / 2],
    [cx(PLAN_A[0]) - 30, SH.y0 + SH.rh / 2],
  ];
  const cols = [6, 7, 8, 15, 16, 17, 18, 19];
  cols.forEach((c, k) => {
    const down = c % 2 === 0;
    if (k === 3) {
      ctrl.push([cx(8), SH.y0 + SHEET_H + 22], [cx(15), SH.y0 + SHEET_H + 22]);
    }
    for (let r = 0; r < SH.rows; r++) ctrl.push([cx(c), rowY(down ? r : SH.rows - 1 - r) + SH.rh / 2]);
  });
  ctrl.push([cx(19), SH.y0 - 30], [cx(19) + 200, SH.y0 - 50]);
  return trace(rounded(ctrl, 22));
})();
/** Where along the walk the head reaches each written cell. */
export const TOUCH_U: number[] = (() => {
  const u = new Array<number>(CELLS.length).fill(-1);
  for (const c of TOUCHED) u[c.i] = fracNear(WALK, [c.cx, c.cy]);
  return u;
})();

const DASH_A = '15 4 6 4 22 4 9 4 4 4 12 4';
const DASH_B = '8 4 18 4 5 4 13 4 25 4 7 4';

/** The program: a thin ribbon of code marks running along a path from fraction `tail` to `head`. */
export function Ribbon({
  tr,
  head,
  tail,
  color = PROGRAM,
  opacity = 1,
  width = 15,
  bead = 1,
  flow = 0,
}: {
  tr: Trace;
  head: number;
  tail: number;
  color?: string;
  opacity?: number;
  width?: number;
  bead?: number;
  /** extra slide of the code marks, in px (slow life) */
  flow?: number;
}) {
  const pts = slice(tr, tail, head);
  if (pts.length < 2 || opacity <= 0.001) return null;
  const off = ((clamp(tail) - clamp(head)) * tr.len - flow).toFixed(1);
  const a = offset(pts, -width * 0.22);
  const b = offset(pts, width * 0.22);
  const h = pts[pts.length - 1];
  return (
    <g opacity={opacity}>
      <path d={pathD(pts)} stroke={color} strokeOpacity={0.14} strokeWidth={width + 10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={pathD(pts)} stroke="#0f1a17" strokeOpacity={0.8} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={pathD(a)} stroke={color} strokeWidth={2.8} fill="none" strokeDasharray={DASH_A} strokeDashoffset={off} />
      <path d={pathD(b)} stroke={color} strokeOpacity={0.8} strokeWidth={2.8} fill="none" strokeDasharray={DASH_B} strokeDashoffset={off} />
      {bead > 0.01 && (
        <g opacity={bead}>
          <circle cx={h[0]} cy={h[1]} r={16} fill={color} opacity={0.12} />
          <circle cx={h[0]} cy={h[1]} r={9} fill={color} opacity={0.3} />
          <circle cx={h[0]} cy={h[1]} r={4.5} fill="#effff8" />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the lamps ─────────────────────────

export const LAMP_NAMES = ['RAN', 'ASKED FOR', 'LEFT ALONE'] as const;
export const LAMP_X = 954;
export const LAMP_Y = [134, 206, 278];
export const LAMP_R = 22;

export interface LampState {
  /** 0 dark … 1 lit */
  on: number;
  color: string;
  x?: number;
  y?: number;
  /** label opacity */
  label?: number;
  text?: string;
  /** a pulse 0..1 (bump) */
  pulse?: number;
  r?: number;
  size?: number;
}

/** One glass lamp; dark until lit, then a colored core, a halo and a highlight. */
export function Lamp({ id, s, opacity = 1 }: { id: string; s: LampState; opacity?: number }) {
  const x = s.x ?? LAMP_X;
  const y = s.y ?? 0;
  const r = (s.r ?? LAMP_R) * (1 + 0.18 * bump(s.pulse ?? 0));
  const on = clamp(s.on);
  const fs = s.size ?? 26;
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-core`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.9} />
          <stop offset="0.35" stopColor={s.color} />
          <stop offset="1" stopColor={s.color} stopOpacity={0.55} />
        </radialGradient>
        <radialGradient id={`${id}-dark`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#3a4554" />
          <stop offset="1" stopColor="#12171e" />
        </radialGradient>
      </defs>
      {on > 0.01 && (
        <>
          <circle cx={x} cy={y} r={r * 2.6} fill={s.color} opacity={0.05 * on} />
          <circle cx={x} cy={y} r={r * 1.75} fill={s.color} opacity={0.12 * on} />
        </>
      )}
      <circle cx={x} cy={y} r={r + 3} fill="#0b0f14" stroke={INK} strokeOpacity={0.35} strokeWidth={1.5} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-dark)`} />
      {on > 0.01 && <circle cx={x} cy={y} r={r} fill={`url(#${id}-core)`} opacity={on} />}
      <ellipse cx={x - r * 0.32} cy={y - r * 0.4} rx={r * 0.38} ry={r * 0.22} fill="#fff" opacity={0.28} />
      {(s.label ?? 1) > 0.01 && (
        <text x={x + r + 18} y={y + fs * 0.36} fontFamily={FONT} fontWeight={700} fontSize={fs} letterSpacing={1.2} fill={INK} opacity={(s.label ?? 1) * (0.55 + 0.45 * on)}>
          {s.text ?? ''}
        </text>
      )}
    </g>
  );
}

// ───────────────────────── the independent stencil ─────────────────────────

const STENCIL_D = (() => {
  let d = `M${SH.x0 - 10},${SH.y0 - 10}h${SHEET_W + 20}v${SHEET_H + 20}h${-SHEET_W - 20}Z`;
  for (const c of REQ_CELLS) d += `M${c.x + 3},${c.y + 3}h${SH.cw - 6}v${SH.rh - 6}h${-SH.cw + 6}Z`;
  return d;
})();

/** A frosted plate the size of the sheet with a hole at each change that is allowed; `lift` raises it off the
 *  sheet (0 = lying on it). Written outside the agent, so it is pale and neutral, not the program's green. */
export function Stencil({ id, lift = 0, opacity = 1 }: { id: string; lift?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const dy = -lift * 520;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-st`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dfe8f2" stopOpacity={0.2} />
          <stop offset="1" stopColor="#b9c6d4" stopOpacity={0.1} />
        </linearGradient>
      </defs>
      <path d={STENCIL_D} transform={`translate(${8 + lift * 30},${dy + 14 + lift * 40})`} fill="#000" fillRule="evenodd" opacity={0.25 + 0.15 * lift} />
      <g transform={`translate(0,${dy})`}>
        <path d={STENCIL_D} fill={`url(#${id}-st)`} fillRule="evenodd" stroke="#f2f7fc" strokeOpacity={0.7} strokeWidth={1.2} />
        <path d={`M${SH.x0 - 4},${SH.y0 - 9.25}H${SH.x0 + SHEET_W + 4}`} stroke="#fff" strokeOpacity={0.6} strokeWidth={1.5} />
      </g>
    </g>
  );
}

// ───────────────────────── text ─────────────────────────

export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  opacity = 1,
  anchor = 'start',
  weight = 600,
  family = FONT,
  spacing = 0,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  spacing?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text x={x} y={y} fontFamily={family} fontSize={size} fontWeight={weight} fill={color} opacity={opacity} textAnchor={anchor} letterSpacing={spacing}>
      {children}
    </text>
  );
}

/** A red tag (a pill with a line of text) and a short pointer line from it to one cell: the same shape wherever a
 *  failed cell is named. (x, y) is the pill's centre; `to` the point it points at. */
export function PointerTag({ x, y, w, text, to, opacity = 1 }: { x: number; y: number; w: number; text: string; to: Pt; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const h = 36;
  // leave the pill from the edge facing the cell
  const fromX = clamp(to[0], x - w / 2 + 18, x + w / 2 - 18);
  const fromY = to[1] < y ? y - h / 2 : y + h / 2;
  return (
    <g opacity={opacity}>
      <path d={`M${fromX.toFixed(1)},${fromY.toFixed(1)} L${to[0].toFixed(1)},${to[1].toFixed(1)}`} stroke={FAIL} strokeWidth={2} strokeLinecap="round" />
      <circle cx={to[0]} cy={to[1]} r={3.5} fill={FAIL} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#1a0d0c" stroke={FAIL} strokeWidth={1.6} />
      <text x={x} y={y + 7.5} textAnchor="middle" fontFamily={FONT} fontSize={21} fontWeight={600} fill="#ffb0a8">
        {text}
      </text>
    </g>
  );
}

/** The pointer the plan calls "a small cursor". */
export function Cursor({ x, y, opacity = 1, scale = 1 }: { x: number; y: number; opacity?: number; scale?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <path d="M0,0 L0,26 L7,19 L12,30 L17,28 L12,17 L21,17 Z" fill={INK} stroke="#0b0f14" strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
}

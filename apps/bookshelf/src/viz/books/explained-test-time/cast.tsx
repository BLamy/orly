// Test-Time Compute: the recurring cast.
// Ticket = one sampled answer (cream card, notched; green ✓ stamp when right, red ✗ when wrong, crimson back when unread).
// Checker = a gold magnifying lens. Chain = five beads on a thread (green holds, red cracked, grey after the break).
// Coins = copper stack, the compute bill. Odds run blue (hopeless) to warm (certain).
// Voting is always orange, the checker's pass at N always green, the outcome judge blue, the process judge teal,
// the big model violet.
import { interpolateRgbBasis, rgb } from 'd3';
import type { ReactNode } from 'react';
import { colors, mulberry32 } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const INK = colors.TEXT;
export const SOFT = '#c9d2e0';
export const DIM = '#97a3b8';
export const CREAM = '#f3ead8';
export const CREAM_DEEP = '#d9cbb0';
export const CRIMSON = '#a01f3c';
export const CRIMSON_LIT = '#d23a5c';
export const RIGHT = '#2e9e6b';
export const RIGHT_LIT = '#5fe0a0';
export const WRONG = '#d64550';
export const WRONG_LIT = '#ff7884';
export const GOLD = '#e0a526';
export const GOLD_LIT = '#ffd36b';
export const COPPER = '#c8793a';
export const GREYB = '#6b6f7a';
export const VOTE = '#ff9447';
export const OUTCOME = '#5ea2ff';
export const PROCESS = '#2dd4bf';
export const BIG = '#b79bff';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

/** odds: blue = hopeless (0.05) → warm = certain (0.95) */
const ramp = interpolateRgbBasis(['#2f5fd8', '#3f9ae6', '#9a8ad8', '#ec7a5a', '#f7b53a']);
export const heat = (p: number) => rgb(ramp(clamp01((p - 0.05) / 0.9))).formatHex();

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
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;

// ── the toy suite (identical seed to every earlier drawing of this book) ───
export const M = 300;
export const SUITE_P: number[] = [];
export const SUITE_Q: number[] = [];
(() => {
  const rand = mulberry32(5);
  for (let i = 0; i < M; i++) {
    const u = rand();
    const p = u < 0.25 ? 0.75 + 0.2 * rand() : u < 0.6 ? 0.3 + 0.4 * rand() : 0.05 + 0.25 * rand();
    SUITE_P.push(p);
    SUITE_Q.push(0.2 + 0.5 * rand());
  }
})();

/** The chapter-2 sweep, actually run: for N = 1…128 samples, 40 runs over all 300 problems. Each wrong sample
 *  answers the problem's trap with chance Q, else one of eight strays. Pass at N = any sample right; vote = the
 *  most common answer is the right one. Computed once, on first use. */
export interface SweepPoint {
  n: number;
  pass: number;
  vote: number;
}
let sweepMemo: { NS: number[]; CURVE: SweepPoint[]; RUN1: number[] } | null = null;
export function voteSweep() {
  if (sweepMemo) return sweepMemo;
  const NS = [1, 2, 4, 8, 16, 32, 64, 128];
  const RUNS = 40;
  const r2 = mulberry32(9);
  const RUN1: number[] = [];
  const CURVE = NS.map((N) => {
    let anyC = 0;
    let maj = 0;
    for (let k = 0; k < RUNS; k++) {
      let majRun = 0;
      for (let i = 0; i < M; i++) {
        let c = 0;
        const cnt: Record<string, number> = {};
        for (let j = 0; j < N; j++) {
          if (r2() < SUITE_P[i]) c++;
          else {
            const d = r2() < SUITE_Q[i] ? 'trap' : `d${Math.floor(r2() * 8)}`;
            cnt[d] = (cnt[d] || 0) + 1;
          }
        }
        if (c > 0) anyC++;
        let bn = c;
        let best = 'c';
        for (const kk in cnt)
          if (cnt[kk] > bn) {
            bn = cnt[kk];
            best = kk;
          }
        if (best === 'c') {
          maj++;
          majRun++;
        }
      }
      if (N === 1) RUN1.push(majRun / M);
    }
    return { n: N, pass: anyC / (RUNS * M), vote: maj / (RUNS * M) };
  });
  sweepMemo = { NS, CURVE, RUN1 };
  return sweepMemo;
}

/** The face-down pile every chapter-1 ticket ends in (and chapter 2 starts from). */
export const PILE = (() => {
  const r = mulberry32(77);
  return SUITE_P.map(() => {
    const xx = r() + r() - 1;
    const lim = Math.pow(1 - Math.abs(xx), 0.9);
    const yy = lim * r();
    return { x: 640 + xx * 330, y: 470 - yy * 150, rot: (r() - 0.5) * 80, z: yy };
  });
})();
/** draw order of the pile, back to front */
export const PILE_ORDER = SUITE_P.map((_, k) => k).sort((a, b) => PILE[a].z - PILE[b].z);
export const PILE_RANK: number[] = (() => {
  const out = new Array(M).fill(0) as number[];
  PILE_ORDER.forEach((k, i) => (out[k] = i));
  return out;
})();
export const MINI_TICKET = ticketPath(30, 20);

// ── shared gradients ───────────────────────────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-ticket`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#fffaf0" />
        <stop offset="0.55" stopColor={CREAM} />
        <stop offset="1" stopColor={CREAM_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#c8345a" />
        <stop offset="0.6" stopColor={CRIMSON} />
        <stop offset="1" stopColor="#6e1129" />
      </linearGradient>
      <radialGradient id={`${uid}-glass`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#fff6d8" stopOpacity="0.38" />
        <stop offset="0.55" stopColor={GOLD} stopOpacity="0.10" />
        <stop offset="1" stopColor={GOLD} stopOpacity="0.22" />
      </radialGradient>
      <radialGradient id={`${uid}-bead-ok`} cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#b8f5d6" />
        <stop offset="0.35" stopColor="#4cc98c" />
        <stop offset="1" stopColor="#1b6a46" />
      </radialGradient>
      <radialGradient id={`${uid}-bead-bad`} cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffc2c6" />
        <stop offset="0.35" stopColor="#e85763" />
        <stop offset="1" stopColor="#8a1f2a" />
      </radialGradient>
      <radialGradient id={`${uid}-bead-grey`} cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#c6cad3" />
        <stop offset="0.4" stopColor="#7a7f8b" />
        <stop offset="1" stopColor="#3d4049" />
      </radialGradient>
      <linearGradient id={`${uid}-coin`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#7a4119" />
        <stop offset="0.3" stopColor="#e0985a" />
        <stop offset="0.55" stopColor={COPPER} />
        <stop offset="1" stopColor="#6a3713" />
      </linearGradient>
      <radialGradient id={`${uid}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

// ── text ───────────────────────────────────────────────────────────────────
export function T({
  x,
  y,
  s = 28,
  c = INK,
  a = 'middle',
  w = 600,
  o = 1,
  f = ui,
  children,
}: {
  x: number;
  y: number;
  s?: number;
  c?: string;
  a?: 'start' | 'middle' | 'end';
  w?: number;
  o?: number;
  f?: string;
  children: ReactNode;
}) {
  if (o <= 0.005) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={s}
      fill={c}
      textAnchor={a}
      fontWeight={w}
      fontFamily={f}
      opacity={o}
      stroke="rgba(10,12,18,0.82)"
      strokeWidth={Math.max(3, s * 0.14)}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ── ticket ─────────────────────────────────────────────────────────────────
export function ticketPath(w: number, h: number) {
  const r = Math.min(8, h * 0.14);
  const n = h * 0.15;
  const W = w / 2;
  const H = h / 2;
  return `M${-W + r},${-H}H${W - r}Q${W},${-H} ${W},${-H + r}V${-n}A${n},${n} 0 0 0 ${W},${n}V${H - r}Q${W},${H} ${W - r},${H}H${-W + r}Q${-W},${H} ${-W},${H - r}V${n}A${n},${n} 0 0 0 ${-W},${-n}V${-H + r}Q${-W},${-H} ${-W + r},${-H}Z`;
}

export type Face = 'back' | 'right' | 'wrong' | 'blank';

/** One sampled answer. `flip` 0..1 turns it over from `from` to `face`. */
export function Ticket({
  uid,
  x,
  y,
  w,
  h,
  face,
  from,
  flip = 1,
  rot = 0,
  o = 1,
  glow = 0,
  label,
  labelColor = '#3a3226',
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  face: Face;
  from?: Face;
  flip?: number;
  rot?: number;
  o?: number;
  glow?: number;
  label?: string;
  labelColor?: string;
}) {
  if (o <= 0.005) return null;
  const f = clamp01(flip);
  const sx = Math.abs(Math.cos(Math.PI * f));
  const shown: Face = from !== undefined && f < 0.5 ? from : face;
  const back = shown === 'back';
  const stampR = Math.min(h * 0.32, w * 0.2);
  const stampX = label ? w * 0.28 : 0;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${Math.max(0.02, sx)},1)`} opacity={o}>
      {glow > 0 && <ellipse rx={w * 0.85} ry={h * 0.95} fill={`url(#${uid}-glow)`} opacity={glow} />}
      <path
        d={ticketPath(w, h)}
        fill={back ? `url(#${uid}-back)` : `url(#${uid}-ticket)`}
        stroke={back ? '#e7798f' : '#fff7e6'}
        strokeOpacity={back ? 0.55 : 0.8}
        strokeWidth={1.4}
      />
      {back ? (
        <g opacity={0.5}>
          <rect x={-w / 2 + w * 0.12} y={-h / 2 + h * 0.18} width={w * 0.76} height={h * 0.64} rx={3} fill="none" stroke="#f6c4cf" strokeWidth={1.2} />
          <path d={`M0,${-h * 0.2}L${h * 0.2},0L0,${h * 0.2}L${-h * 0.2},0Z`} fill="#f6c4cf" />
        </g>
      ) : (
        <g>
          <line x1={-w * 0.3} y1={-h / 2 + 4} x2={-w * 0.3} y2={h / 2 - 4} stroke="#b9a988" strokeWidth={1.2} strokeDasharray="3 3" />
          {label && (
            <text x={-w * 0.06} y={h * 0.13} fontSize={h * 0.36} fontWeight={700} fontFamily={ui} fill={labelColor} textAnchor="middle">
              {label}
            </text>
          )}
          {shown !== 'blank' && <Stamp x={stampX} y={0} r={stampR} ok={shown === 'right'} />}
        </g>
      )}
    </g>
  );
}

export function Stamp({ x, y, r, ok, o = 1 }: { x: number; y: number; r: number; ok: boolean; o?: number }) {
  if (o <= 0.005) return null;
  const c = ok ? RIGHT : WRONG;
  return (
    <g transform={`translate(${x},${y}) rotate(-12)`} opacity={o}>
      <circle r={r} fill={c} fillOpacity={0.14} stroke={c} strokeWidth={Math.max(1.5, r * 0.14)} />
      {ok ? (
        <path d={`M${-r * 0.48},${r * 0.02}L${-r * 0.12},${r * 0.38}L${r * 0.52},${-r * 0.4}`} fill="none" stroke={c} strokeWidth={Math.max(2, r * 0.22)} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d={`M${-r * 0.4},${-r * 0.4}L${r * 0.4},${r * 0.4}M${r * 0.4},${-r * 0.4}L${-r * 0.4},${r * 0.4}`} fill="none" stroke={c} strokeWidth={Math.max(2, r * 0.22)} strokeLinecap="round" />
      )}
    </g>
  );
}

// ── checker: the gold lens ─────────────────────────────────────────────────
export function Lens({
  uid,
  x,
  y,
  r,
  o = 1,
  rot = 0,
  empty = false,
  color,
  children,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  o?: number;
  rot?: number;
  empty?: boolean;
  /** a judge's lens in its own colour; the checker is gold */
  color?: string;
  children?: ReactNode;
}) {
  const ring = color ?? GOLD;
  if (o <= 0.005) return null;
  const sw = Math.max(3, r * 0.16);
  return (
    <g transform={`translate(${x},${y})`} opacity={o}>
      {!empty && (
        <g transform={`rotate(${45 + rot})`}>
          <rect x={r + sw * 0.2} y={-r * 0.17} width={r * 0.95} height={r * 0.34} rx={r * 0.17} fill={color ? mix(color, '#000000', 0.45) : '#8a5a10'} />
          <rect x={r + sw * 0.2} y={-r * 0.17} width={r * 0.95} height={r * 0.16} rx={r * 0.08} fill={color ? mix(color, '#ffffff', 0.4) : GOLD_LIT} opacity={0.55} />
        </g>
      )}
      {!empty && (color ? <circle r={r} fill={color} fillOpacity={0.12} /> : <circle r={r} fill={`url(#${uid}-glass)`} />)}
      <circle r={r} fill="none" stroke={ring} strokeWidth={sw} strokeDasharray={empty ? `${r * 0.25} ${r * 0.18}` : undefined} transform={empty ? `rotate(${rot})` : undefined} />
      {!empty && <circle r={r - sw * 0.25} fill="none" stroke={color ? mix(color, '#ffffff', 0.5) : GOLD_LIT} strokeWidth={sw * 0.28} opacity={0.7} strokeDasharray={`${r * 1.2} ${r * 9}`} transform="rotate(200)" />}
      {children}
    </g>
  );
}

// ── chain bead ─────────────────────────────────────────────────────────────
export type BeadState = 'ok' | 'bad' | 'grey' | 'none';
export function Bead({
  uid,
  x,
  y,
  r,
  state,
  o = 1,
  glow = 0,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  state: BeadState;
  o?: number;
  glow?: number;
}) {
  if (o <= 0.005) return null;
  const fill =
    state === 'ok' ? `url(#${uid}-bead-ok)` : state === 'bad' ? `url(#${uid}-bead-bad)` : state === 'grey' ? `url(#${uid}-bead-grey)` : 'none';
  return (
    <g transform={`translate(${x},${y})`} opacity={o}>
      {glow > 0 && <circle r={r * 1.9} fill={state === 'bad' ? WRONG : state === 'ok' ? RIGHT : '#ffffff'} opacity={0.22 * glow} />}
      {state === 'none' ? (
        <circle r={r} fill="none" stroke={GREYB} strokeWidth={2} strokeDasharray="4 4" />
      ) : (
        <circle r={r} fill={fill} stroke="rgba(255,255,255,0.25)" strokeWidth={1.2} />
      )}
      {state === 'bad' && (
        <path
          d={`M${-r * 0.15},${-r * 0.98}L${r * 0.12},${-r * 0.35}L${-r * 0.22},${r * 0.05}L${r * 0.2},${r * 0.5}L${-r * 0.02},${r * 0.98}`}
          fill="none"
          stroke="#2a0b10"
          strokeWidth={Math.max(1.6, r * 0.11)}
          strokeLinejoin="round"
        />
      )}
      {state !== 'none' && <ellipse cx={-r * 0.32} cy={-r * 0.38} rx={r * 0.3} ry={r * 0.18} fill="#ffffff" opacity={0.35} />}
    </g>
  );
}

// ── compute coins ──────────────────────────────────────────────────────────
/** A stack of `n` coins standing on `base`; each coin `t` thick. Height is n·t, to scale. */
export function Coins({
  uid,
  x,
  base,
  n,
  t = 6,
  rx = 26,
  o = 1,
}: {
  uid: string;
  x: number;
  base: number;
  n: number;
  t?: number;
  rx?: number;
  o?: number;
}) {
  if (o <= 0.005 || n <= 0) return null;
  const ry = rx * 0.32;
  const h = n * t;
  const top = base - h;
  const lines: number[] = [];
  const every = Math.max(1, Math.ceil(n / 40));
  for (let i = every; i < n; i += every) lines.push(base - i * t);
  return (
    <g opacity={o}>
      <path
        d={`M${x - rx},${top}V${base}A${rx},${ry} 0 0 0 ${x + rx},${base}V${top}Z`}
        fill={`url(#${uid}-coin)`}
      />
      {lines.map((ly, i) => (
        <path key={i} d={`M${x - rx},${ly}A${rx},${ry} 0 0 0 ${x + rx},${ly}`} fill="none" stroke="#5a2e10" strokeWidth={0.9} opacity={0.75} />
      ))}
      <ellipse cx={x} cy={top} rx={rx} ry={ry} fill="#e9a468" stroke="#f6c690" strokeWidth={1} />
      <ellipse cx={x} cy={top} rx={rx * 0.62} ry={ry * 0.62} fill="none" stroke="#9a5422" strokeWidth={1.2} />
    </g>
  );
}

/** A small padlock, closed or open. */
export function Padlock({ x, y, s, open = 0, o = 1, c = SOFT }: { x: number; y: number; s: number; open?: number; o?: number; c?: string }) {
  if (o <= 0.005) return null;
  const lift = open * s * 0.35;
  return (
    <g transform={`translate(${x},${y})`} opacity={o}>
      <path
        d={`M${-s * 0.28},${-s * 0.1 - lift}V${-s * 0.38 - lift}A${s * 0.28},${s * 0.28} 0 0 1 ${s * 0.28},${-s * 0.38 - lift}V${-s * 0.1 - lift * (1 - open)}`}
        fill="none"
        stroke={c}
        strokeWidth={s * 0.12}
        strokeLinecap="round"
      />
      <rect x={-s * 0.42} y={-s * 0.12} width={s * 0.84} height={s * 0.62} rx={s * 0.1} fill={c} />
      <circle cy={s * 0.16} r={s * 0.08} fill="#1a1c22" />
    </g>
  );
}

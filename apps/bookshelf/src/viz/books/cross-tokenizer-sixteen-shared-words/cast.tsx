// Sixteen Shared Words: the recurring cast.
// student = blue rounded blocks, always on top · teacher = purple blocks, always below
// strict match = green link + glow · skipped group = amber, hatched, dashed outline · byte ruler = grey ticks
// paper numbers = big white numerals · made-up values = smaller, grey, and say so.
import type { ReactNode } from 'react';
import { colors, ease, mulberry32 } from '../../core';

// ── palette ────────────────────────────────────────────────────────────────
export const C = {
  student: '#38bdf8',
  studentDeep: '#0c4a6e',
  teacher: '#a78bfa',
  teacherDeep: '#3b2a72',
  strict: '#34d399',
  skip: '#fbbf24',
  bad: '#fb7185',
  ruler: '#8da2be',
  white: '#f1f5f9',
  soft: '#cbd5e1',
  grey: '#94a3b8',
  faint: '#475569',
  vocab: '#9d8fd0',
  glow: '#198a8a',
} as const;
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ───────────────────────────────────────────────────────────
export type Ease = (u: number) => number;
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** progress of a change that starts at `at` and lasts `dur` */
export const pr = (t: number, at: number, dur: number, e: Ease = ease.move) => e(clamp01((t - at) / dur));
/** in at `a`, out at `b` */
export const life = (t: number, a: number, b: number, fin = 0.45, fout = 0.45) =>
  Math.min(pr(t, a, fin, ease.enter), 1 - pr(t, b, fout, ease.move));
/** item i of n, driven by one progress p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** monospace advance */
export const monoW = (s: string, fs: number) => s.length * fs * 0.6;

// ── text ──────────────────────────────────────────────────────────────────
export function Txt({
  x, y, children, size = 28, fill = C.white, op = 1, anchor = 'start', font = ui, weight = 500, spacing,
}: {
  x: number; y: number; children: ReactNode; size?: number; fill?: string; op?: number;
  anchor?: 'start' | 'middle' | 'end'; font?: string; weight?: number; spacing?: number;
}) {
  if (op <= 0.01) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={fill} opacity={op} textAnchor={anchor} fontWeight={weight}
      fontFamily={font} style={{ fontFamily: font }} letterSpacing={spacing}>
      {children}
    </text>
  );
}

/** A measured paper number: big white numeral. */
export const NUM_SIZE = 88;
export function Numeral({ x, y, children, op = 1, anchor = 'start', size = NUM_SIZE, fill = C.white }: {
  x: number; y: number; children: ReactNode; op?: number; anchor?: 'start' | 'middle' | 'end'; size?: number; fill?: string;
}) {
  if (op <= 0.01) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={fill} opacity={op} textAnchor={anchor} fontWeight={700}
      fontFamily={ui} style={{ fontFamily: ui, fontVariantNumeric: 'tabular-nums' }} letterSpacing={-1}>
      {children}
    </text>
  );
}

// ── the made-up sentence ──────────────────────────────────────────────────
export const SENT = 'We build models.';
export const glyph = (ch: string) => (ch === ' ' ? '␣' : ch);
export type Cut = [number, number][];
export const S_CUT: Cut = [[0, 2], [2, 8], [8, 15], [15, 16]];
export const T_CUT: Cut = [[0, 2], [2, 5], [5, 8], [8, 15], [15, 16]];
export type Group = { a: number; b: number; kind: 'strict' | 'skip' };
export const GROUPS: Group[] = [
  { a: 0, b: 2, kind: 'strict' },
  { a: 2, b: 8, kind: 'skip' },
  { a: 8, b: 15, kind: 'strict' },
  { a: 15, b: 16, kind: 'strict' },
];

// ── shared SVG defs: block shading, glow, hatch ───────────────────────────
export function CastDefs({ id }: { id: string }) {
  const grad = (name: string, top: string, bot: string) => (
    <linearGradient id={`${id}-${name}`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={top} />
      <stop offset="1" stopColor={bot} />
    </linearGradient>
  );
  return (
    <defs>
      {grad('student', '#1e6f9c', '#0b2e48')}
      {grad('teacher', '#5b45a8', '#251a4d')}
      {grad('strict', '#1f8f68', '#0a3a2c')}
      {grad('skip', '#9a6c12', '#3d2a06')}
      {grad('grey', '#3a4659', '#1a2230')}
      {grad('vocab', '#6a5ca8', '#2c2552')}
      <pattern id={`${id}-hatch`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="14" height="14" fill={C.skip} fillOpacity={0.1} />
        <line x1="0" y1="0" x2="0" y2="14" stroke={C.skip} strokeWidth={4} strokeOpacity={0.45} />
      </pattern>
      <pattern id={`${id}-hatchV`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="12" height="12" fill={C.vocab} fillOpacity={0.08} />
        <line x1="0" y1="0" x2="0" y2="12" stroke={C.teacher} strokeWidth={3} strokeOpacity={0.5} />
      </pattern>
      <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={C.glow} stopOpacity={0.22} />
        <stop offset="0.6" stopColor={C.glow} stopOpacity={0.06} />
        <stop offset="1" stopColor={C.glow} stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

export type Tone = 'student' | 'teacher' | 'strict' | 'skip' | 'grey' | 'vocab';
const RIM: Record<Tone, string> = {
  student: C.student, teacher: C.teacher, strict: C.strict, skip: C.skip, grey: C.grey, vocab: C.vocab,
};

/** One rounded block with shading, a rim of light and a soft glow. */
export function Block({
  id, x, y, w, h, tone, op = 1, glow = 0, lit = 0, r = 14, rim,
}: {
  id: string; x: number; y: number; w: number; h: number; tone: Tone; op?: number; glow?: number; lit?: number; r?: number; rim?: string;
}) {
  if (op <= 0.01 || w <= 0.5) return null;
  const c = rim ?? RIM[tone];
  const rr = Math.min(r, w / 2, h / 2);
  return (
    <g opacity={op}>
      {glow > 0.01 && (
        <>
          <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={rr + 10} fill={c} opacity={0.1 * glow} />
          <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={rr + 5} fill={c} opacity={0.16 * glow} />
        </>
      )}
      <rect x={x} y={y} width={w} height={h} rx={rr} fill={`url(#${id}-${tone})`} />
      {lit > 0.01 && <rect x={x} y={y} width={w} height={h} rx={rr} fill={c} opacity={0.22 * lit} />}
      <rect x={x + 0.75} y={y + 0.75} width={w - 1.5} height={h - 1.5} rx={rr} fill="none" stroke={c} strokeWidth={2.2} strokeOpacity={0.9} />
      <line x1={x + rr} y1={y + 3} x2={x + w - rr} y2={y + 3} stroke="#ffffff" strokeOpacity={0.28} strokeWidth={1.5} />
    </g>
  );
}

/** Slow drifting motes behind everything: the life underneath. */
const DUST = (() => {
  const rand = mulberry32(4242);
  return Array.from({ length: 34 }, () => ({
    x: rand() * 1280, y: 40 + rand() * 600, r: 1 + rand() * 1.8, v: 4 + rand() * 9, ph: rand() * 6.28, a: 0.1 + rand() * 0.18,
  }));
})();
export function Dust({ t }: { t: number }) {
  return (
    <g>
      {DUST.map((d, i) => {
        const x = (((d.x + d.v * t) % 1320) + 1320) % 1320 - 20;
        const y = d.y + Math.sin(t * 0.3 + d.ph) * 10;
        return <circle key={i} cx={x} cy={y} r={d.r} fill={C.soft} opacity={d.a} />;
      })}
    </g>
  );
}

/** A soft halo behind the hero. */
export function Halo({ id, x, y, rx, ry, op = 1 }: { id: string; x: number; y: number; rx: number; ry: number; op?: number }) {
  if (op <= 0.01) return null;
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id}-halo)`} opacity={op} />;
}

/** A small "made-up" tag. */
export function MadeUp({ x, y, op = 1, text = 'made-up example', anchor = 'end' }: {
  x: number; y: number; op?: number; text?: string; anchor?: 'start' | 'middle' | 'end';
}) {
  return <Txt x={x} y={y} size={22} fill={C.grey} op={op} anchor={anchor} weight={500}>{text}</Txt>;
}

// ── the made-up next-token comb (chapter 2, and its miniature in chapter 3) ─
export const N_SHARED = 28;
export const K = 16;
/** student rank (0 = highest) of each shared entry, in matched-column order */
export const RANK_S = [5, 0, 19, 12, 2, 24, 8, 15, 1, 27, 21, 3, 10, 17, 6, 25, 13, 4, 20, 9, 26, 14, 7, 22, 11, 16, 23, 18];
const SWAPS: [number, number][] = [[0, 1], [4, 5], [11, 12], [20, 21], [9, 16]];
export const RANK_T = RANK_S.map((r) => {
  for (const [a, b] of SWAPS) {
    if (r === a) return b;
    if (r === b) return a;
  }
  return r;
});
// Gentler than a steep fall-off so every bar can be seen: made-up heights, not data.
export const S_DECAY = 0.13;
export const T_DECAY = 0.11;
const norm = (w: number[]) => {
  const s = w.reduce((a, b) => a + b, 0);
  return w.map((v) => v / s);
};
// 30 entries a side: the 28 shared plus 2 of its own, ranked 28 and 29 on that side
const S_ALL = norm([...RANK_S.map((r) => Math.exp(-S_DECAY * r)), Math.exp(-S_DECAY * 28), Math.exp(-S_DECAY * 29)]);
const T_ALL = norm([...RANK_T.map((r) => Math.exp(-T_DECAY * r)), Math.exp(-T_DECAY * 28), Math.exp(-T_DECAY * 29)]);
/** original probabilities of the shared entries, matched order */
export const PS = S_ALL.slice(0, N_SHARED);
export const PT = T_ALL.slice(0, N_SHARED);
/** the two entries only each side has */
export const PS_OWN = S_ALL.slice(N_SHARED);
export const PT_OWN = T_ALL.slice(N_SHARED);
/** the student's top 16: matched-column indexes, and the order they light (by rank) */
export const TOP = RANK_S.map((r, i) => [r, i]).filter(([r]) => r < K).map(([, i]) => i);
export const IS_TOP = RANK_S.map((r) => r < K);
const sumOn = (p: number[], on: boolean[]) => p.reduce((a, v, i) => a + (on[i] ? v : 0), 0);
export const MASS_S = sumOn(PS, IS_TOP);
export const MASS_T = sumOn(PT, IS_TOP);
/** renormalised over the sixteen */
export const QS = PS.map((p, i) => (IS_TOP[i] ? p / MASS_S : 0));
export const QT = PT.map((p, i) => (IS_TOP[i] ? p / MASS_T : 0));
/** reverse KL, term by term, as in compute_reverse_kl_div */
export const RKL_TERMS = QS.map((q, i) => (IS_TOP[i] ? q * (Math.log(q) - Math.log(QT[i])) : 0));
export const RKL = RKL_TERMS.reduce((a, b) => a + b, 0);
/** the teacher's own tenth favourite (rank 9), which the student ranks 17th */
export const T_FAV = RANK_T.indexOf(9);

// ── miniatures for the last frame of chapter 3 ────────────────────────────
export function MiniRibbon({ id, x, y, op = 1 }: { id: string; x: number; y: number; op?: number }) {
  if (op <= 0.01) return null;
  const bw = 16;
  const x0 = x - 8 * bw;
  const bh = 34;
  return (
    <g opacity={op}>
      {GROUPS.map((g, i) => {
        const gx = x0 + g.a * bw;
        const w = (g.b - g.a) * bw;
        const col = g.kind === 'strict' ? C.strict : C.skip;
        return (
          <g key={i}>
            <rect x={gx + 1} y={y - 46} width={w - 2} height={92} rx={8} fill={g.kind === 'skip' ? `url(#${id}-hatch)` : col}
              fillOpacity={g.kind === 'skip' ? 1 : 0.14} stroke={col} strokeWidth={2} strokeDasharray={g.kind === 'skip' ? '6 4' : undefined} />
            {g.kind === 'strict' && <rect x={gx + w / 2 - 2.5} y={y - 6} width={5} height={12} fill={C.strict} />}
          </g>
        );
      })}
      {S_CUT.map(([a, b], i) => (
        <Block key={`s${i}`} id={id} x={x0 + a * bw + 4} y={y - 42} w={(b - a) * bw - 8} h={bh} tone="student" r={7} />
      ))}
      {T_CUT.map(([a, b], i) => (
        <Block key={`t${i}`} id={id} x={x0 + a * bw + 4} y={y + 8} w={(b - a) * bw - 8} h={bh} tone="teacher" r={7} />
      ))}
    </g>
  );
}

export function MiniComb({ x, y, op = 1 }: { x: number; y: number; op?: number }) {
  if (op <= 0.01) return null;
  const pitch = 16;
  const x0 = x - (K * pitch) / 2;
  const sc = 520;
  return (
    <g opacity={op}>
      <line x1={x0 - 6} y1={y} x2={x0 + K * pitch + 6} y2={y} stroke={C.grey} strokeWidth={1.5} />
      {TOP.map((ci, k) => {
        const hx = x0 + k * pitch + 3;
        return (
          <g key={ci}>
            <rect x={hx} y={y - QS[ci] * sc - 2} width={pitch - 6} height={QS[ci] * sc} rx={2} fill={C.student} />
            <rect x={hx} y={y + 2} width={pitch - 6} height={QT[ci] * sc} rx={2} fill={C.teacher} />
          </g>
        );
      })}
    </g>
  );
}

/** Qwen → Llama full average against the span-loss weight (Table 11). */
export const SWEEP_L = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5];
export const SWEEP_QL = [32.86, 32.47, 32.36, 32.47, 31.69, 31.66, 31.84];
export function MiniPlot({ x, y, op = 1 }: { x: number; y: number; op?: number }) {
  if (op <= 0.01) return null;
  const w = 250;
  const px = (l: number) => x - w / 2 + (l / 1.5) * w;
  const py = (v: number) => y - 30 + (32.86 - v) * 62;
  const pts = SWEEP_L.map((l, i) => [px(l), py(SWEEP_QL[i])] as const);
  return (
    <g opacity={op}>
      <line x1={x - w / 2 - 8} y1={y + 50} x2={x + w / 2 + 8} y2={y + 50} stroke={C.grey} strokeWidth={1.5} />
      <line x1={x - w / 2 - 8} y1={py(32.86)} x2={x + w / 2 + 8} y2={py(32.86)} stroke={C.white} strokeWidth={2} strokeDasharray="8 6" />
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={C.skip} strokeWidth={2} strokeOpacity={0.7} />
      {pts.map(([px0, py0], i) => (
        <circle key={i} cx={px0} cy={py0} r={i === 0 ? 7 : 6} fill={i === 0 ? C.white : C.skip} />
      ))}
    </g>
  );
}

/** A right-pointing arrow between the miniatures. */
export function ArrowRight({ x, y, len, op = 1, color = C.grey }: { x: number; y: number; len: number; op?: number; color?: string }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      <line x1={x} y1={y} x2={x + len - 12} y2={y} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <path d={`M${x + len},${y} l-16,-9 l0,18 z`} fill={color} />
    </g>
  );
}

// Checked Before Written: the recurring cast. The ledger on its lectern (the record), the manager's yellow pen, the
// worker's orange hands and chalkboard, the checker's cyan lens, the frozen dialog stamp, and the two evidence cards.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors, mulberry32 } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const PAPER = '#f1e4c4';
export const PAPER_DK = '#d8c69c';
export const INK = '#3b2f22';
export const RULE = '#c4b38c';
export const YELLOW = '#f2c230';
export const ORANGE = '#f28a3c';
export const CYAN = '#5ad1e6';
export const ROSE = '#fb7185';
export const GREY = '#a8a39a';
export const PEND = '#cfc5b0';
export const TXT = '#f4eee2';
export const DIM = '#b9ae9a';
export const FONT = colors.font.ui;
export const SERIF = colors.font.math;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
/** item i of n driven by one 0..1 channel, each taking `w` of the run */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const smooth = (u: number) => u * u * (3 - 2 * u);
export const easeIn = (u: number) => u * u * u;
const mixers = new Map<string, (u: number) => string>();
/** colour between two hex colours */
export const mix = (a: string, b: string, u: number) => {
  const k = a + b;
  let f = mixers.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixers.set(k, f);
  }
  return f(clamp(u));
};
/** fade a label out before it gets too small to read on screen */
export const readable = (fontPx: number, k: number) => span(fontPx * k, 17.5, 20);

/** a handwriting-like ink line, as a path */
export function scribble(x0: number, y: number, len: number, seed: number, amp = 3.2): string {
  const r = mulberry32(seed);
  let d = `M${x0.toFixed(1)},${y.toFixed(1)}`;
  let x = x0;
  while (x < x0 + len) {
    const w = 5 + r() * 6;
    const h = amp * (0.5 + r());
    d += `q${(w / 2).toFixed(1)},${(-h).toFixed(1)} ${w.toFixed(1)},0`;
    x += w;
    if (r() < 0.12 && x < x0 + len - 20) {
      x += 7;
      d += `m7,0`;
    }
  }
  return d;
}

export const CHECK = 'M-6,0.5 L-1.8,5 L6.5,-5.5';

// ───────────────────────── lamp ─────────────────────────
/** one warm lamp over the desk */
export function Lamp({ id, x = 640, y = 260, r = 560, a = 1 }: { id: string; x?: number; y?: number; r?: number; a?: number }) {
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={`${id}-lamp`}>
          <stop offset="0" stopColor="#ffcf7a" stopOpacity={0.13 * a} />
          <stop offset="0.55" stopColor="#ffb85a" stopOpacity={0.05 * a} />
          <stop offset="1" stopColor="#ffb85a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.72} fill={`url(#${id}-lamp)`} />
    </g>
  );
}

/** soft round glow from layered circles */
export function Glow({ x, y, r, color, a }: { x: number; y: number; r: number; color: string; a: number }) {
  if (a <= 0.001) return null;
  return (
    <g pointerEvents="none">
      {[1, 0.84, 0.68, 0.53, 0.4, 0.28].map((f) => (
        <circle key={f} cx={x} cy={y} r={r * f} fill={color} opacity={0.036 * a} />
      ))}
    </g>
  );
}

// ───────────────────────── the record: a ledger on a lectern ─────────────────────────
export interface RowLook {
  done?: number;
  rose?: number;
  lock?: number;
  eye?: number;
  lit?: number;
  /** the row's job written out (0 hides its ink) */
  ink?: number;
}

/** the ledger, in its own units: the open spread spans x -270..270, y 0..370 */
export const LEDGER = {
  w: 540,
  h: 370,
  rows: 8,
  rowY: (i: number) => 74 + i * 36,
  boxX: -232,
  eyeX: -200,
};
const ROW_LEN = Array.from({ length: 8 }, (_, i) => 150 + ((i * 53) % 70));
const ROW_LEN2 = Array.from({ length: 8 }, (_, i) => 90 + ((i * 71) % 110));
const LEDGER_INK = ROW_LEN.map((len, i) => scribble(-182, LEDGER.rowY(i) + 3, len, 300 + i, 2.6));
const LEDGER_INK2 = ROW_LEN2.map((len, i) => scribble(30, LEDGER.rowY(i) + 3, len, 400 + i, 2.2));

/** the box at the left of a ledger row: grey pending, yellow done, rose untrusted, a padlock when blocked */
export function StatusBox({ x, y, look, size = 22 }: { x: number; y: number; look: RowLook; size?: number }) {
  const done = look.done ?? 0;
  const rose = look.rose ?? 0;
  const lock = look.lock ?? 0;
  const fill = mix(mix(PEND, YELLOW, done), ROSE, rose);
  const s = size / 22;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <g opacity={1 - lock}>
        <rect x={-11} y={-11} width={22} height={22} rx={4} fill={fill} stroke={mix('#8f8676', '#9a6a08', done)} strokeWidth={1.6} />
        {done > 0.02 && (
          <path d={CHECK} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={20} strokeDashoffset={20 * (1 - done)} />
        )}
        {rose > 0.02 && (
          <g opacity={rose} stroke="#5a1020" strokeWidth={2.6} strokeLinecap="round" fill="none">
            <path d="M-4,-3.5 a4,4 0 1 1 4,4 v2.5" />
            <circle cx={0} cy={7} r={0.6} />
          </g>
        )}
      </g>
      {lock > 0.01 && (
        <g opacity={lock}>
          <path d="M-6,-2 v-5 a6,6 0 0 1 12,0 v5" fill="none" stroke="#6b6253" strokeWidth={2.6} />
          <rect x={-10} y={-3} width={20} height={15} rx={3} fill="#8f8676" stroke="#5c5346" strokeWidth={1.2} />
          <circle cx={0} cy={4} r={2.2} fill="#3b342b" />
        </g>
      )}
    </g>
  );
}

/** a tiny cyan eye: what the checker has seen */
export function Eye({ x, y, s = 1, a = 1, color = CYAN }: { x: number; y: number; s?: number; a?: number; color?: string }) {
  if (a <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={a}>
      <path d="M-11,0 Q0,-9 11,0 Q0,9 -11,0 Z" fill="#0c3640" stroke={color} strokeWidth={1.8} />
      <circle r={3.6} fill={color} />
      <circle cx={-1.2} cy={-1.3} r={1.1} fill="#e9fbff" />
    </g>
  );
}

export function Ledger({
  id,
  x,
  y,
  s = 1,
  rows,
  glow = 0,
  dim = 0,
  lectern = 1,
  opacity = 1,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  rows: RowLook[];
  glow?: number;
  dim?: number;
  lectern?: number;
  opacity?: number;
}) {
  if (opacity <= 0.001) return null;
  const W = LEDGER.w / 2;
  const H = LEDGER.h;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-pgL`} x1="0" x2="1">
          <stop offset="0" stopColor="#f6ebd0" />
          <stop offset="0.8" stopColor={PAPER} />
          <stop offset="1" stopColor="#c9b588" />
        </linearGradient>
        <linearGradient id={`${id}-pgR`} x1="1" x2="0">
          <stop offset="0" stopColor="#f6ebd0" />
          <stop offset="0.8" stopColor={PAPER} />
          <stop offset="1" stopColor="#c9b588" />
        </linearGradient>
        <linearGradient id={`${id}-wood`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#6b4428" />
          <stop offset="1" stopColor="#2e1c10" />
        </linearGradient>
        <linearGradient id={`${id}-cover`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5a3220" />
          <stop offset="1" stopColor="#38200f" />
        </linearGradient>
      </defs>
      <Glow x={0} y={H / 2} r={330} color="#ffd970" a={glow * 0.8} />
      {lectern > 0.001 && (
        <g opacity={lectern}>
          <path d={`M-40,${H + 14} L40,${H + 14} L30,${H + 150} L-30,${H + 150} Z`} fill={`url(#${id}-wood)`} />
          <path d={`M-${W + 34},${H - 6} L${W + 34},${H - 6} L${W + 22},${H + 24} L-${W + 22},${H + 24} Z`} fill="#5b3a22" stroke="#7d5634" strokeWidth={1.5} />
          <rect x={-W - 22} y={H + 20} width={2 * W + 44} height={6} fill="#24160b" opacity={0.6} />
        </g>
      )}
      <rect x={-W - 14} y={-10} width={2 * W + 28} height={H + 18} rx={10} fill={`url(#${id}-cover)`} stroke="#7a4b2c" strokeWidth={1.5} />
      {[-1, 1].map((sx) => (
        <g key={sx}>
          <path d={`M${sx * (W + 14)},${-10 + 18} v-18 h${-sx * 18}`} fill="none" stroke="#c89b4a" strokeWidth={4} />
          <path d={`M${sx * (W + 14)},${H + 8 - 18} v18 h${-sx * 18}`} fill="none" stroke="#c89b4a" strokeWidth={4} />
        </g>
      ))}
      {/* page edges, then the two pages */}
      <path d={`M-${W},${H - 2} Q-${W / 2},${H - 10} -4,${H + 2} L4,${H + 2} Q${W / 2},${H - 10} ${W},${H - 2} L${W},${H + 4} Q${W / 2},${H - 4} 0,${H + 8} Q-${W / 2},${H - 4} -${W},${H + 4} Z`} fill="#bfae86" />
      <path d={`M-${W},4 Q-${W / 2},-8 -3,8 L-3,${H} Q-${W / 2},${H - 12} -${W},${H - 2} Z`} fill={`url(#${id}-pgL)`} />
      <path d={`M${W},4 Q${W / 2},-8 3,8 L3,${H} Q${W / 2},${H - 12} ${W},${H - 2} Z`} fill={`url(#${id}-pgR)`} />
      <line x1={0} y1={8} x2={0} y2={H} stroke="#a8946a" strokeWidth={1.2} />
      {/* header rule */}
      <line x1={-W + 22} y1={46} x2={-14} y2={46} stroke="#b0573f" strokeWidth={1.6} opacity={0.7} />
      <line x1={14} y1={46} x2={W - 22} y2={46} stroke="#b0573f" strokeWidth={1.6} opacity={0.7} />
      <line x1={-W + 58} y1={52} x2={-W + 58} y2={H - 12} stroke="#b0573f" strokeWidth={1} opacity={0.35} />
      {rows.map((look, i) => {
        const ry = LEDGER.rowY(i);
        return (
          <g key={i}>
            <line x1={-W + 18} y1={ry + 16} x2={-12} y2={ry + 16} stroke={RULE} strokeWidth={1} />
            <line x1={12} y1={ry + 16} x2={W - 18} y2={ry + 16} stroke={RULE} strokeWidth={1} />
            {(look.lit ?? 0) > 0.01 && (
              <rect x={-W + 14} y={ry - 15} width={2 * W - 28} height={29} rx={5} fill={YELLOW} opacity={0.3 * (look.lit ?? 0)} />
            )}
            <path d={LEDGER_INK[i]} fill="none" stroke={INK} strokeWidth={1.9} strokeLinecap="round" opacity={0.78 * (look.ink ?? 1)} />
            <path d={LEDGER_INK2[i]} fill="none" stroke={INK} strokeWidth={1.5} strokeLinecap="round" opacity={0.5 * (look.ink ?? 1)} />
            <StatusBox x={LEDGER.boxX} y={ry} look={look} size={26} />
            <Eye x={LEDGER.eyeX} y={ry} s={1.05} a={look.eye ?? 0} color="#1a9fb8" />
          </g>
        );
      })}
      {dim > 0.001 && <rect x={-W - 16} y={-12} width={2 * W + 32} height={H + 24} rx={10} fill="#0b0805" opacity={0.55 * dim} />}
    </g>
  );
}

// ───────────────────────── the manager: a steady pen ─────────────────────────
/** a fountain pen with its nib at (x, y); `angle` tilts it (degrees) */
export function Pen({
  id,
  x,
  y,
  angle = 32,
  s = 1,
  glow = 0,
  color = YELLOW,
  opacity = 1,
}: {
  id: string;
  x: number;
  y: number;
  angle?: number;
  s?: number;
  glow?: number;
  color?: string;
  opacity?: number;
}) {
  if (opacity <= 0.001) return null;
  const dark = mix(color, '#2a1a05', 0.55);
  const light = mix(color, '#ffffff', 0.45);
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-barrel`} x1="0" x2="1">
          <stop offset="0" stopColor={dark} />
          <stop offset="0.35" stopColor={light} />
          <stop offset="0.6" stopColor={color} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <Glow x={x} y={y - 60 * s} r={150 * s} color={color} a={glow} />
      <g transform={`translate(${x},${y}) rotate(${angle}) scale(${s})`}>
        <path d="M0,0 L-9,-30 L9,-30 Z" fill="#d9b25c" stroke="#8a6a26" strokeWidth={1} />
        <line x1={0} y1={-4} x2={0} y2={-24} stroke="#6b4f18" strokeWidth={1.2} />
        <rect x={-10} y={-56} width={20} height={27} rx={3} fill="#2c2418" />
        <rect x={-12} y={-200} width={24} height={146} rx={8} fill={`url(#${id}-barrel)`} />
        <rect x={-12.5} y={-120} width={25} height={6} fill="#c89b4a" />
        <path d="M7,-190 v58 a3,3 0 0 1 -6,0 v-50" fill="none" stroke="#c89b4a" strokeWidth={3} />
      </g>
    </g>
  );
}

// ───────────────────────── the worker: hands and a chalkboard ─────────────────────────
const rnd = mulberry32(911);
const CHALK: string[] = Array.from({ length: 9 }, (_, i) => {
  const y = -62 + i * 15;
  const x0 = -104 + rnd() * 20;
  const len = 70 + rnd() * 120;
  return scribble(x0, y, len, 700 + i, 3.6);
});

export function Chalkboard({
  id,
  x,
  y,
  s = 1,
  scribbles = 0,
  wipe = 0,
  glow = 0,
  opacity = 1,
  ghost = 0,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  /** 0..1 how much chalk is on it */
  scribbles?: number;
  /** 0..1 a cloth sweeping it clean */
  wipe?: number;
  glow?: number;
  opacity?: number;
  /** 0..1 drawn as an outline only */
  ghost?: number;
}) {
  if (opacity <= 0.001) return null;
  const front = lerp(-140, 140, wipe);
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y} r={190 * s} color={ORANGE} a={glow} />
      <g transform={`translate(${x},${y}) scale(${s})`}>
        <defs>
          <clipPath id={`${id}-left`}>
            <rect x={front} y={-80} width={300} height={160} />
          </clipPath>
          <linearGradient id={`${id}-slate`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#1f2b25" />
            <stop offset="1" stopColor="#141c18" />
          </linearGradient>
        </defs>
        <g opacity={1 - ghost}>
          <rect x={-128} y={-90} width={256} height={180} rx={6} fill="#6b4428" stroke="#8d6038" strokeWidth={2} />
          <rect x={-116} y={-78} width={232} height={156} rx={3} fill={`url(#${id}-slate)`} />
          <g clipPath={`url(#${id}-left)`}>
            {CHALK.map((d, i) => {
              const u = clamp(scribbles * CHALK.length - i);
              return u > 0 ? (
                <path key={i} d={d} fill="none" stroke="#ece6d6" strokeWidth={2.4} strokeLinecap="round" opacity={0.85} strokeDasharray={260} strokeDashoffset={260 * (1 - u)} />
              ) : null;
            })}
          </g>
          {wipe > 0.001 && wipe < 0.999 && (
            <g>
              <rect x={front - 60} y={-78} width={60} height={156} fill="#3a4a42" opacity={0.35} />
              <rect x={front - 6} y={-84} width={30} height={168} rx={8} fill="#d8d2c4" />
              <rect x={front - 6} y={-84} width={30} height={168} rx={8} fill="none" stroke="#9e978a" strokeWidth={2} />
            </g>
          )}
          <rect x={-60} y={82} width={120} height={8} rx={3} fill="#4e321d" />
        </g>
        {ghost > 0.001 && (
          <rect x={-128} y={-90} width={256} height={180} rx={6} fill="none" stroke={ORANGE} strokeWidth={2} strokeDasharray="7 7" opacity={ghost * 0.8} />
        )}
      </g>
    </g>
  );
}

function Hand({ flip }: { flip: boolean }) {
  return (
    <g transform={flip ? 'scale(-1,1)' : undefined}>
      <rect x={-17} y={26} width={34} height={26} rx={6} fill="#9a4f1c" />
      <rect x={-21} y={-14} width={42} height={44} rx={16} fill={ORANGE} />
      {[-14.5, -5, 4.5, 14].map((fx, i) => (
        <rect key={i} x={fx - 4.5} y={-38 + Math.abs(i - 1.5) * 3.5} width={9} height={30} rx={4.5} fill={ORANGE} />
      ))}
      <rect x={-34} y={-4} width={10} height={28} rx={5} fill={ORANGE} transform="rotate(-38 -29 10)" />
      <path d="M-15,-6 q15,-6 30,0" fill="none" stroke="#c96a26" strokeWidth={1.6} />
      <rect x={-21} y={-14} width={42} height={44} rx={16} fill="none" stroke="#c96a26" strokeWidth={1.2} />
    </g>
  );
}

/** the worker's busy orange hands; `busy` drives a small working bob */
export function Hands({ x, y, s = 1, busy = 0, spread = 1, opacity = 1, chalk = 0 }: { x: number; y: number; s?: number; busy?: number; spread?: number; opacity?: number; chalk?: number }) {
  if (opacity <= 0.001) return null;
  const bobL = Math.sin(busy * Math.PI * 2) * 6;
  const bobR = Math.sin(busy * Math.PI * 2 + 2.1) * 6;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <g transform={`translate(${-34 * spread},${bobL}) rotate(-12)`}>
        <Hand flip={false} />
      </g>
      <g transform={`translate(${34 * spread},${bobR}) rotate(12)`}>
        <Hand flip />
        {chalk > 0.01 && <rect x={-4} y={-58} width={8} height={24} rx={2} fill="#f3efe4" opacity={chalk} transform="rotate(-10)" />}
      </g>
    </g>
  );
}

// ───────────────────────── the checker: a glass lens ─────────────────────────
/** A round glass lens with a cyan rim. `children` are drawn inside the glass (in stage units), for a magnified view. */
export function Lens({
  id,
  x,
  y,
  r = 70,
  grey = 0,
  ghost = 0,
  glow = 0,
  handle = 40,
  opacity = 1,
  children,
}: {
  id: string;
  x: number;
  y: number;
  r?: number;
  grey?: number;
  ghost?: number;
  glow?: number;
  handle?: number;
  opacity?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.001) return null;
  const rim = mix(CYAN, '#7d8288', grey);
  const solid = 1 - ghost;
  const a = (handle * Math.PI) / 180;
  const hx = Math.cos(a);
  const hy = Math.sin(a);
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-glass`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#bff4ff" stopOpacity={0.05} />
          <stop offset="0.75" stopColor={rim} stopOpacity={0.1} />
          <stop offset="1" stopColor={rim} stopOpacity={0.28} />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx={x} cy={y} r={r - 3} />
        </clipPath>
      </defs>
      <Glow x={x} y={y} r={r * 2.1} color={rim} a={glow} />
      <g opacity={solid}>
        <line x1={x + hx * (r + 4)} y1={y + hy * (r + 4)} x2={x + hx * (r * 1.9)} y2={y + hy * (r * 1.9)} stroke="#2b3236" strokeWidth={r * 0.24} strokeLinecap="round" />
        <line x1={x + hx * (r * 1.55)} y1={y + hy * (r * 1.55)} x2={x + hx * (r * 1.9)} y2={y + hy * (r * 1.9)} stroke={rim} strokeWidth={r * 0.24} strokeLinecap="round" opacity={0.7} />
        <circle cx={x} cy={y} r={r} fill="#06141a" opacity={children ? 0.82 : 0} />
        {children && <g clipPath={`url(#${id}-clip)`}>{children}</g>}
        <circle cx={x} cy={y} r={r} fill={`url(#${id}-glass)`} />
        <path d={`M${x - r * 0.62},${y - r * 0.38} A${r * 0.72},${r * 0.72} 0 0 1 ${x - r * 0.1},${y - r * 0.72}`} fill="none" stroke="#ffffff" strokeWidth={r * 0.07} strokeLinecap="round" opacity={0.5} />
        <circle cx={x} cy={y} r={r + 5} fill="none" stroke="#0a1c22" strokeWidth={2} opacity={0.8} />
        <circle cx={x} cy={y} r={r} fill="none" stroke={rim} strokeWidth={r * 0.12} />
        <circle cx={x} cy={y} r={r - r * 0.06} fill="none" stroke="#dffaff" strokeWidth={1.2} opacity={0.55} />
      </g>
      {ghost > 0.001 && <circle cx={x} cy={y} r={r} fill="none" stroke={rim} strokeWidth={2.5} strokeDasharray="8 8" opacity={ghost * 0.85} />}
    </g>
  );
}

// ───────────────────────── the frozen dialog ─────────────────────────
/** a small window that has stopped responding, centred at (x, y) */
export function Stamp({ x, y, s = 1, a = 1, tint = 0, glow = 0 }: { x: number; y: number; s?: number; a?: number; tint?: number; glow?: number }) {
  if (a <= 0.001) return null;
  const bar = mix(ROSE, ORANGE, tint);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={a}>
      {glow > 0.01 && <rect x={-36} y={-28} width={72} height={56} rx={10} fill={ORANGE} opacity={0.28 * glow} />}
      <rect x={-27} y={-19} width={54} height={38} rx={3.5} fill="#ece3cf" stroke={mix('#a3495a', '#a5561f', tint)} strokeWidth={1.6} />
      <rect x={-27} y={-19} width={54} height={9} rx={3} fill={bar} />
      <circle cx={21} cy={-14.5} r={2} fill="#fff4f4" />
      <circle cx={0} cy={4.5} r={7.5} fill="none" stroke={mix('#a3495a', '#a5561f', tint)} strokeWidth={2.2} strokeDasharray="4 3" />
    </g>
  );
}

// ───────────────────────── the evidence cards ─────────────────────────
const PACKET_W = Array.from({ length: 6 }, (_, i) => 40 + ((i * 37) % 70));
/** an evidence card, `ink` 0 (blank, dashed) to 1 (filled in), centred at (x, y), 180×120 */
export function EvidenceCard({ x, y, kind, ink, a = 1, label, s = 1 }: { x: number; y: number; kind: 'chart' | 'packets'; ink: number; a?: number; label?: string; s?: number }) {
  if (a <= 0.001) return null;
  const dashed = 1 - span(ink, 0, 0.2);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={a}>
      <rect x={-90} y={-60} width={180} height={120} rx={8} fill={mix('#2a2219', PAPER, span(ink, 0, 0.25))} stroke={mix(DIM, '#9a8a66', 1 - dashed)} strokeWidth={2} strokeDasharray={dashed > 0.5 ? '8 7' : undefined} />
      {kind === 'chart' ? (
        <path
          d="M-70,30 L-48,14 L-30,22 L-10,-6 L8,4 L28,-26 L46,-14 L70,-36"
          fill="none"
          stroke={INK}
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeDasharray={190}
          strokeDashoffset={190 * (1 - span(ink, 0.15, 1))}
        />
      ) : (
        PACKET_W.map((w, i) => (
          <rect key={i} x={-70} y={-42 + i * 14} width={w * span(ink, 0.1 + i * 0.12, 0.35 + i * 0.12)} height={7} rx={3} fill={i % 3 === 1 ? '#2a7d8c' : INK} opacity={0.8} />
        ))
      )}
      {label && (
        <text y={92} textAnchor="middle" fontFamily={FONT} fontSize={26} fontWeight={600} fill={TXT}>
          {label}
        </text>
      )}
    </g>
  );
}

// ───────────────────────── the job slip ─────────────────────────
/** the manager's job slip: four ruled fields, the test drawn heavier. Local units: 600 × 308, centred. */
export const JOB_SLIP = {
  w: 600,
  h: 308,
  /** baseline of field i's heading */
  headY: (i: number) => -112 + i * 70,
  /** the rule under field i */
  ruleY: (i: number) => -72 + i * 70,
};
const SLIP_FIELDS: { h: string; g: string }[] = [
  { h: 'goal', g: '' },
  { h: 'test', g: ' (acceptance criteria)' },
  { h: 'limits', g: ' (boundary constraints)' },
  { h: 'read first', g: ' (the records and reports it needs)' },
];
const SLIP_FIELD_INK = [
  scribble(-272, -82, 300, 1201, 2.4),
  scribble(-272, -12, 340, 1202, 2.6),
  scribble(-272, 58, 250, 1203, 2.4),
  scribble(-272, 128, 280, 1204, 2.4),
];
/**
 * The job slip. `labels` fades the headings (hide them when the slip is too small to read), `gloss` the small words
 * after them, `testText` writes the test line out instead of made-up ink.
 */
export function JobSlip({
  x,
  y,
  s = 1,
  a = 1,
  labels = 1,
  gloss = 1,
  testText,
  testTextA = 1,
  glow = 0,
}: {
  x: number;
  y: number;
  s?: number;
  a?: number;
  labels?: number;
  gloss?: number;
  testText?: string;
  testTextA?: number;
  glow?: number;
}) {
  if (a <= 0.001) return null;
  const W = JOB_SLIP.w / 2;
  const H = JOB_SLIP.h / 2;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={a}>
      {glow > 0.01 && <rect x={-W - 14} y={-H - 14} width={2 * W + 28} height={2 * H + 28} rx={18} fill={YELLOW} opacity={0.3 * glow} />}
      <rect x={-W + 8} y={-H + 10} width={2 * W} height={2 * H} rx={10} fill="#000" opacity={0.35} />
      <rect x={-W} y={-H} width={2 * W} height={2 * H} rx={10} fill="#fbf3de" stroke={YELLOW} strokeWidth={5} />
      {/* the test field, heavier */}
      <rect x={-W + 12} y={JOB_SLIP.headY(1) - 28} width={2 * W - 24} height={70} rx={6} fill={YELLOW} opacity={0.2} />
      {SLIP_FIELDS.map((f, i) => {
        const test = i === 1;
        return (
          <g key={f.h}>
            <line x1={-W + 20} x2={W - 20} y1={JOB_SLIP.ruleY(i)} y2={JOB_SLIP.ruleY(i)} stroke={test ? '#9a6a08' : RULE} strokeWidth={test ? 4 : 1.4} />
            <g opacity={labels}>
              <text x={-W + 22} y={JOB_SLIP.headY(i)} fontFamily={FONT} fontSize={test ? 25 : 23} fill={test ? '#7a5206' : INK}>
                <tspan fontWeight={800}>{f.h}</tspan>
                {gloss > 0.01 && (
                  <tspan fontWeight={500} fontSize={22} fill={test ? '#7a5206' : '#6b5a40'} opacity={gloss}>
                    {f.g}
                  </tspan>
                )}
              </text>
            </g>
            {test && testText ? (
              <g>
                <path d={SLIP_FIELD_INK[i]} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" opacity={0.7 * (1 - testTextA)} />
                <text x={-W + 22} y={JOB_SLIP.ruleY(i) - 6} fontFamily={FONT} fontSize={26} fontWeight={700} fill={INK} opacity={testTextA * labels}>
                  {testText}
                </text>
              </g>
            ) : (
              <path d={SLIP_FIELD_INK[i]} fill="none" stroke={INK} strokeWidth={test ? 2.6 : 1.8} strokeLinecap="round" opacity={test ? 0.75 : 0.5} />
            )}
          </g>
        );
      })}
    </g>
  );
}

// ───────────────────────── labels ─────────────────────────
export function Label({
  x,
  y,
  children,
  size = 30,
  color = TXT,
  a = 1,
  anchor = 'middle',
  weight = 600,
  family = FONT,
  italic = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  a?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  italic?: boolean;
}) {
  if (a <= 0.001) return null;
  return (
    <text x={x} y={y} textAnchor={anchor} fontFamily={family} fontSize={size} fontWeight={weight} fill={color} opacity={a} fontStyle={italic ? 'italic' : undefined}>
      {children}
    </text>
  );
}

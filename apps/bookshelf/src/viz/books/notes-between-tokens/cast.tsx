// Notes Between Tokens: the recurring cast. The token card, the loop ring, the amber note, the thread a note
// travels along, the clean copy, the glass case and the probe dial. Every chapter draws these and nothing else
// large, so the same thing always looks and is coloured the same way.
import { colors, mulberry32 } from '../../core';

export const IVORY = '#ece6d8';
export const INK = '#2b2519';
export const TEAL = '#3fc7bd';
export const AMBER = '#f2a93b';
export const CLEAN = '#8fb4d9';
/** the note copy: ivory warmed with amber */
export const NOTE_COPY = '#f0d9a8';
/** both copies given the same blend of token and note */
export const MUDDY = '#c9ad84';
export const DIAL = '#e8e8e8';
export const TROUBLE = colors.NEGATIVE;
export const RIGHT = colors.POSITIVE;
export const GREY = '#8d8a84';
export const LABEL = '#efe9dc';
export const DIM = '#a59f93';

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** progress of one item among n, all driven by one channel */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
/** 0 → 1 → 0 bump over u in [0, 1] */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));

/** Mix two '#rrggbb' colours. */
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

const ui = colors.font.ui;
export const serif = colors.font.math;

/** Gradients shared by the cast. Render once per chapter, inside the stage, with that chapter's prefix. */
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.5} />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity={0.06} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.16} />
      </linearGradient>
      <radialGradient id={`${uid}-core`}>
        <stop offset="0" stopColor="#ffe2a6" stopOpacity={1} />
        <stop offset="0.4" stopColor={AMBER} stopOpacity={0.85} />
        <stop offset="1" stopColor={AMBER} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor="#fff6e2" stopOpacity={0.5} />
        <stop offset="0.55" stopColor="#f5e9cf" stopOpacity={0.12} />
        <stop offset="1" stopColor="#f5e9cf" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-amberglow`}>
        <stop offset="0" stopColor={AMBER} stopOpacity={0.6} />
        <stop offset="0.5" stopColor={AMBER} stopOpacity={0.16} />
        <stop offset="1" stopColor={AMBER} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-tealglow`}>
        <stop offset="0" stopColor={TEAL} stopOpacity={0.55} />
        <stop offset="1" stopColor={TEAL} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${uid}-note`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffd78c" />
        <stop offset="0.6" stopColor={AMBER} />
        <stop offset="1" stopColor="#c97f1c" />
      </linearGradient>
      <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#dff1ff" stopOpacity={0.16} />
        <stop offset="0.5" stopColor="#dff1ff" stopOpacity={0.03} />
        <stop offset="1" stopColor="#dff1ff" stopOpacity={0.1} />
      </linearGradient>
      {[1, 2, 3, 4, 5].map((k) => (
        <filter key={k} id={`${uid}-blur${k}`} x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation={k * 1.5} />
        </filter>
      ))}
      <radialGradient id={`${uid}-floor`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#f5e9cf" stopOpacity={0.09} />
        <stop offset="1" stopColor="#f5e9cf" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/** A soft pool of light the card stands in; it is what lights the stage. */
export function StageLight({ uid, x, y, rx, ry, opacity = 1 }: { uid: string; x: number; y: number; rx: number; ry: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${uid}-floor)`} opacity={opacity} />;
}

export interface CardProps {
  uid: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  word?: string;
  fontSize?: number;
  opacity?: number;
  /** 0..1 how brightly the card glows */
  lit?: number;
  /** 0..1 the amber core of finished thinking, inside the card */
  core?: number;
  /** 0..1 a note added onto the card: letters blur and an amber wash spreads */
  smudge?: number;
  /** 0..1 pressed flat into a featureless grey tile */
  flat?: number;
  /** paper colour: ivory for the token, blue-grey for the clean copy */
  paper?: string;
  /** 0..1 a bright outline traced around the edge */
  trace?: number;
  /** 0..1 the word being written in */
  write?: number;
  /** 0..1 how much of the word shows (hide it when the card is too small to read) */
  ink?: number;
  /** 0..1 an amber blend over the paper, without blurring the word */
  wash?: number;
  /** 0..1 the paper itself lifted away, leaving only the card's outline */
  hollow?: number;
  rot?: number;
  scale?: number;
}

const CARD_W = 250;
const CARD_H = 340;

/** The token card: a tall, softly lit ivory card with one word in large type. */
export function TokenCard({
  uid,
  x,
  y,
  w = CARD_W,
  h = CARD_H,
  word = '',
  fontSize,
  opacity = 1,
  lit = 0,
  core = 0,
  smudge = 0,
  flat = 0,
  paper = IVORY,
  trace = 0,
  write = 1,
  ink = 1,
  wash = 0,
  hollow = 0,
  rot = 0,
  scale = 1,
}: CardProps) {
  if (opacity <= 0.002 || scale <= 0.002) return null;
  const hh = h * (1 - 0.3 * flat);
  const ww = w * (1 + 0.06 * flat);
  const r = Math.min(ww, hh) * 0.07;
  const fs = fontSize ?? Math.min(h * 0.19, (w * 1.5) / Math.max(3, word.length));
  const body = mix(paper, GREY, flat);
  const inkO = (1 - flat) * clamp01(write) * clamp01(ink) * (1 - clamp01(hollow));
  const paperO = 1 - 0.92 * clamp01(hollow);
  const blurK = Math.round(clamp01(smudge) * 5);
  const inkCol = smudge > 0.01 ? mix(INK, '#7a4a0c', smudge) : INK;
  const thick = 7 * (1 - 0.6 * flat);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      {lit > 0.01 && (
        <ellipse rx={ww * 1.15} ry={hh * 0.95} fill={`url(#${uid}-glow)`} opacity={clamp01(lit)} />
      )}
      {/* thickness */}
      <g opacity={paperO}>
        <rect x={-ww / 2 + thick * 0.6} y={-hh / 2 + thick} width={ww} height={hh} rx={r} fill={mix(paper, '#000000', 0.62)} />
        <rect x={-ww / 2} y={-hh / 2} width={ww} height={hh} rx={r} fill={body} />
        <rect x={-ww / 2} y={-hh / 2} width={ww} height={hh} rx={r} fill={`url(#${uid}-sheen)`} />
      </g>
      {hollow > 0.01 && (
        <rect x={-ww / 2} y={-hh / 2} width={ww} height={hh} rx={r} fill="none" stroke={paper} strokeOpacity={0.6 * hollow} strokeWidth={2} />
      )}
      {/* inner border, like a printed card */}
      <rect
        x={-ww / 2 + ww * 0.06}
        y={-hh / 2 + ww * 0.06}
        width={ww * 0.88}
        height={hh - ww * 0.12}
        rx={r * 0.6}
        fill="none"
        stroke={INK}
        strokeOpacity={0.14 * (1 - flat)}
        strokeWidth={Math.max(1, ww * 0.006)}
      />
      {/* the flat, nearly constant pattern of a collapsed token */}
      {flat > 0.01 &&
        Array.from({ length: 7 }, (_, i) => (
          <rect
            key={i}
            x={-ww / 2 + ww * 0.1}
            y={-hh / 2 + hh * (0.14 + i * 0.11)}
            width={ww * 0.8}
            height={hh * 0.05}
            rx={2}
            fill="#6e6b66"
            opacity={flat * 0.8}
          />
        ))}
      {core > 0.01 && (
        <ellipse cy={hh * 0.08} rx={ww * 0.46} ry={hh * 0.36} fill={`url(#${uid}-core)`} opacity={clamp01(core)} />
      )}
      {smudge + wash > 0.01 && (
        <rect x={-ww / 2} y={-hh / 2} width={ww} height={hh} rx={r} fill={AMBER} opacity={(0.3 * smudge + 0.45 * wash) * paperO} />
      )}
      {word && inkO > 0.01 && (
        <text
          y={fs * 0.34}
          fontFamily={serif}
          fontSize={fs}
          textAnchor="middle"
          fill={inkCol}
          opacity={inkO}
          filter={blurK > 0 ? `url(#${uid}-blur${blurK})` : undefined}
        >
          {word}
        </text>
      )}
      {trace > 0.001 && (
        <rect
          x={-ww / 2 - 9}
          y={-hh / 2 - 9}
          width={ww + 18}
          height={hh + 18}
          rx={r + 6}
          fill="none"
          stroke="#fff7e6"
          strokeWidth={2.5}
          pathLength={1}
          strokeDasharray={`${clamp01(trace)} 1`}
          opacity={0.9}
        />
      )}
    </g>
  );
}

/** The loop ring: a thin teal ring with eight ticks; a bright arc runs round it on every turn. */
export function LoopRing({
  uid,
  x,
  y,
  r,
  opacity = 1,
  lit = 0,
  spin = 0,
  comet = 1,
  width = 3,
  tickLen = 18,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  opacity?: number;
  /** ticks lit, 0..8, fractional for the one lighting now */
  lit?: number;
  /** turns travelled by the bright arc */
  spin?: number;
  comet?: number;
  width?: number;
  tickLen?: number;
}) {
  if (opacity <= 0.002) return null;
  const a0 = spin * Math.PI * 2 - Math.PI / 2;
  const seg = 10;
  const len = 1.0; // radians of the comet's tail
  const pt = (a: number, rr = r) => [x + rr * Math.cos(a), y + rr * Math.sin(a)] as const;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={TEAL} strokeOpacity={0.35} strokeWidth={width} />
      {comet > 0.01 &&
        Array.from({ length: seg }, (_, i) => {
          const b = a0 - (len * i) / seg;
          const c = a0 - (len * (i + 1)) / seg;
          const [x1, y1] = pt(b);
          const [x2, y2] = pt(c);
          return (
            <path
              key={i}
              d={`M${x1} ${y1} A${r} ${r} 0 0 0 ${x2} ${y2}`}
              fill="none"
              stroke="#9ff3ea"
              strokeWidth={width * 2.2}
              strokeLinecap="round"
              opacity={comet * (1 - i / seg) * 0.9}
            />
          );
        })}
      {comet > 0.01 && (
        <circle cx={pt(a0)[0]} cy={pt(a0)[1]} r={width * 5} fill={`url(#${uid}-tealglow)`} opacity={comet} />
      )}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const on = clamp01(lit - i);
        const [x1, y1] = pt(a, r - tickLen / 2);
        const [x2, y2] = pt(a, r + tickLen / 2);
        return (
          <g key={i}>
            {on > 0.01 && <circle cx={pt(a)[0]} cy={pt(a)[1]} r={tickLen * 1.1} fill={`url(#${uid}-tealglow)`} opacity={on} />}
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={on > 0.01 ? mix('#2b5f5b', '#b6fff7', on) : '#2f6a66'}
              strokeWidth={width * (1.3 + on)}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </g>
  );
}

const crumpleJitter = (() => {
  const rand = mulberry32(77);
  return Array.from({ length: 12 }, () => [rand() - 0.5, rand() - 0.5] as const);
})();

/** The note: a warm amber slip of paper, the finished thinking of one token. */
export function Note({
  uid,
  x,
  y,
  w = 120,
  h = 84,
  rot = 0,
  opacity = 1,
  glow = 1,
  crumple = 0,
  slats,
  lines = 3,
}: {
  uid: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  rot?: number;
  opacity?: number;
  glow?: number;
  crumple?: number;
  /** openness of each shutter slat across the note, 0 closed .. 1 open; replaces the writing */
  slats?: number[];
  lines?: number;
}) {
  if (opacity <= 0.002) return null;
  const s = 1 - 0.72 * crumple;
  const hw = (w / 2) * s;
  const hh = (h / 2) * s;
  // twelve points round the edge, pushed in and out as it crumples
  const pts = Array.from({ length: 12 }, (_, i) => {
    const side = Math.floor(i / 3);
    const f = (i % 3) / 3;
    const base: [number, number] =
      side === 0 ? [-hw + 2 * hw * f, -hh] : side === 1 ? [hw, -hh + 2 * hh * f] : side === 2 ? [hw - 2 * hw * f, hh] : [-hw, hh - 2 * hh * f];
    const [jx, jy] = crumpleJitter[i];
    return `${base[0] + jx * crumple * w * 0.5},${base[1] + jy * crumple * h * 0.5}`;
  }).join(' ');
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot + crumple * 40})`} opacity={opacity}>
      {glow > 0.01 && <ellipse rx={w * 1.05 * s} ry={h * 1.1 * s} fill={`url(#${uid}-amberglow)`} opacity={glow} />}
      <polygon points={pts} fill={`url(#${uid}-note)`} />
      <polygon points={pts} fill="none" stroke="#ffe7b8" strokeOpacity={0.6} strokeWidth={1.2} />
      {!slats &&
        crumple < 0.6 &&
        Array.from({ length: lines }, (_, i) => {
          const yy = -hh + (2 * hh * (i + 1)) / (lines + 1);
          const len = [0.78, 0.62, 0.7, 0.5, 0.66][i % 5];
          return (
            <line
              key={i}
              x1={-hw * 0.72}
              x2={-hw * 0.72 + 2 * hw * 0.72 * len}
              y1={yy}
              y2={yy}
              stroke="#7a4a0c"
              strokeOpacity={0.55 * (1 - crumple * 1.6)}
              strokeWidth={Math.max(1.5, h * 0.04)}
              strokeLinecap="round"
            />
          );
        })}
      {slats &&
        slats.map((open, i) => {
          const n = slats.length;
          const band = (2 * hh) / n;
          const yy = -hh + band * (i + 0.5);
          const th = band * lerp(0.12, 0.8, open);
          return (
            <g key={i}>
              <rect x={-hw * 0.86} y={yy - band * 0.4} width={hw * 1.72} height={band * 0.8} rx={2} fill="#5a3606" opacity={0.75} />
              <rect x={-hw * 0.86} y={yy - th / 2} width={hw * 1.72} height={th} rx={2} fill="#ffe0a0" opacity={0.35 + 0.65 * open} />
            </g>
          );
        })}
    </g>
  );
}

/** An amber thread a note travels along, drawn from `from` toward `to`. */
export function Thread({
  uid,
  from,
  to,
  bend = -60,
  draw = 1,
  opacity = 1,
  bead = -1,
  width = 3,
}: {
  uid: string;
  from: readonly [number, number];
  to: readonly [number, number];
  bend?: number;
  draw?: number;
  opacity?: number;
  /** 0..1 where a bright bead sits on the thread, or -1 for none */
  bead?: number;
  width?: number;
}) {
  if (opacity <= 0.002 || draw <= 0.001) return null;
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / L) * bend;
  const cy = my + (dx / L) * bend;
  const d = `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`;
  const at = (u: number) => [
    (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * cx + u * u * x2,
    (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * cy + u * u * y2,
  ];
  const b = bead >= 0 ? at(clamp01(bead)) : null;
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={AMBER} strokeOpacity={0.25} strokeWidth={width * 3.2} pathLength={1} strokeDasharray={`${clamp01(draw)} 1`} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#ffd48a" strokeWidth={width} pathLength={1} strokeDasharray={`${clamp01(draw)} 1`} strokeLinecap="round" />
      {b && (
        <>
          <circle cx={b[0]} cy={b[1]} r={width * 7} fill={`url(#${uid}-amberglow)`} />
          <circle cx={b[0]} cy={b[1]} r={width * 1.6} fill="#fff1d2" />
        </>
      )}
    </g>
  );
}

/** A glass case closing round a sheet: nothing gets written on what is inside. */
export function GlassCase({
  uid,
  x,
  y,
  w,
  h,
  close = 1,
  opacity = 1,
  lit = 0,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0 = lid lifted away, 1 = closed */
  close?: number;
  opacity?: number;
  lit?: number;
}) {
  if (opacity <= 0.002) return null;
  const lift = (1 - clamp01(close)) * 70;
  const o = opacity * clamp01(close * 1.6);
  const stroke = mix('#cfe6ff', '#ffffff', lit);
  return (
    <g opacity={o} transform={`translate(${x} ${y - lift})`}>
      {lit > 0.01 && <rect x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} rx={18} fill="none" stroke="#cfe6ff" strokeOpacity={0.25 * lit} strokeWidth={14} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill={`url(#${uid}-glass)`} stroke={stroke} strokeOpacity={0.55 + 0.4 * lit} strokeWidth={2} />
      <rect x={-w / 2 - 6} y={-h / 2 - 10} width={w + 12} height={12} rx={5} fill="#cfe6ff" opacity={0.22 + 0.4 * lit} />
      <polygon points={`${-w / 2 + 14},${-h / 2 + 18} ${-w / 2 + 40},${-h / 2 + 18} ${-w / 2 + 14},${-h / 2 + 90}`} fill="#ffffff" opacity={0.12 + 0.12 * lit} />
      <polygon points={`${w / 2 - 22},${h / 2 - 90} ${w / 2 - 12},${h / 2 - 104} ${w / 2 - 12},${h / 2 - 30}`} fill="#ffffff" opacity={0.08 + 0.1 * lit} />
    </g>
  );
}

/** The probe dial: a half-circle gauge reading 0 to 100. */
export function Dial({
  x,
  y,
  r = 110,
  value,
  label,
  opacity = 1,
  shown,
  mark,
  color = DIAL,
  good = 0,
  caption,
  markLabel,
  markColor = RIGHT,
  markAt,
  numY = 78,
}: {
  x: number;
  y: number;
  r?: number;
  value: number;
  label: string;
  opacity?: number;
  /** the number printed under the dial, or null */
  shown?: string | null;
  /** a thin tick marking a level, or null */
  mark?: number | null;
  color?: string;
  /** 0..1 the high end lit green: higher is better */
  good?: number;
  /** a small line under the dial saying what it reads */
  caption?: string;
  /** a word beside the thin mark */
  markLabel?: string;
  markColor?: string;
  /** where the mark's words stand, as two lines (name, then value), with a thin leader to the mark */
  markAt?: { x: number; y: number; anchor: 'start' | 'end'; name: string; value: string };
  /** where the big number sits below the dial's centre */
  numY?: number;
}) {
  if (opacity <= 0.002) return null;
  const ang = (v: number) => Math.PI * (1 - clamp01(v / 100));
  const pt = (v: number, rr: number) => [x + rr * Math.cos(ang(v)), y - rr * Math.sin(ang(v))] as const;
  const arc = (a: number, b: number, rr: number) => {
    const [x1, y1] = pt(a, rr);
    const [x2, y2] = pt(b, rr);
    return `M${x1} ${y1} A${rr} ${rr} 0 0 1 ${x2} ${y2}`;
  };
  const [nx, ny] = pt(value, r * 0.86);
  return (
    <g opacity={opacity} fontFamily={ui}>
      <path d={arc(0, 100, r)} fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={16} />
      {good > 0.01 && <path d={arc(75, 100, r + 15)} fill="none" stroke={RIGHT} strokeOpacity={0.9 * good} strokeWidth={4} strokeLinecap="round" />}
      {value > 0.3 && <path d={arc(0, value, r)} fill="none" stroke={color} strokeOpacity={0.85} strokeWidth={16} />}
      {[0, 25, 50, 75, 100].map((v) => {
        const [a1, b1] = pt(v, r - 14);
        const [a2, b2] = pt(v, r - 24);
        return <line key={v} x1={a1} y1={b1} x2={a2} y2={b2} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />;
      })}
      {mark != null && (
        <line x1={pt(mark, r - 14)[0]} y1={pt(mark, r - 14)[1]} x2={pt(mark, r + 16)[0]} y2={pt(mark, r + 16)[1]} stroke={markColor} strokeWidth={4} strokeLinecap="round" />
      )}
      {mark != null && markAt && (
        <g fill={markColor} fontWeight={600}>
          <line
            x1={pt(mark, r + 18)[0]}
            y1={pt(mark, r + 18)[1]}
            x2={markAt.x + (markAt.anchor === 'start' ? -8 : 8)}
            y2={markAt.y - 8}
            stroke={markColor}
            strokeOpacity={0.6}
            strokeWidth={1.5}
          />
          <text x={markAt.x} y={markAt.y} textAnchor={markAt.anchor} fontSize={22}>
            {markAt.name}
          </text>
          <text x={markAt.x} y={markAt.y + 26} textAnchor={markAt.anchor} fontSize={22} fontWeight={700}>
            {markAt.value}
          </text>
        </g>
      )}
      {mark != null && markLabel && !markAt && (
        <text
          x={pt(mark, r + 26)[0]}
          y={pt(mark, r + 26)[1]}
          textAnchor={mark > 50 ? 'start' : 'end'}
          fontSize={22}
          fontWeight={600}
          fill={markColor}
        >
          {markLabel}
        </text>
      )}
      <line x1={x} y1={y} x2={nx} y2={ny} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={9} fill={color} />
      <text x={x} y={y - r - 30} textAnchor="middle" fontSize={32} fill={LABEL} fontWeight={600}>
        {label}
      </text>
      {shown && (
        <text x={x} y={y + numY} textAnchor="middle" fontSize={68} fill={color} fontWeight={700}>
          {shown}
        </text>
      )}
      {caption && (
        <text x={x} y={y + numY + 38} textAnchor="middle" fontSize={21} fill={DIM} fontWeight={500}>
          {caption}
        </text>
      )}
    </g>
  );
}

/** A label in the book's voice: near-white, sans, beside the thing it names. */
export function Label({
  x,
  y,
  text,
  size = 32,
  color = LABEL,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}) {
  if (opacity <= 0.002) return null;
  return (
    <text x={x} y={y} fontFamily={ui} fontSize={size} fill={color} opacity={opacity} textAnchor={anchor} fontWeight={weight}>
      {text}
    </text>
  );
}

// ---- the loss ruler of the small test (Section 3.2 and Section 4: 113M looped model, matched FLOPs) -----------
// Chapter 1 builds it and chapter 4 brings the same one back, at the same scale and in the same place.
export const RULER = { y: 420, x0: 170, x1: 1110, v0: 2.07, v1: 2.13 };
export const rulerX = (v: number) => RULER.x0 + ((v - RULER.v0) / (RULER.v1 - RULER.v0)) * (RULER.x1 - RULER.x0);
/** scale of a card standing on the ruler, and where its centre sits */
export const GLYPH_S = 0.2;
export const GLYPH_Y = RULER.y - 18 - (340 * GLYPH_S) / 2;
const RULER_TICKS = [2.07, 2.08, 2.09, 2.1, 2.11, 2.12, 2.13];

export type GlyphKind = 'looped' | 'adds' | 'mult' | 'recurloop' | 'blend';

/** The small card a design is drawn as: plain, smudged by an added note, flattened by a multiplied one, or the pair. */
export function DesignGlyph({
  uid,
  kind,
  x,
  y,
  s,
  opacity = 1,
  word = '',
  ink = 0,
}: {
  uid: string;
  kind: GlyphKind;
  x: number;
  y: number;
  s: number;
  opacity?: number;
  word?: string;
  ink?: number;
}) {
  if (opacity <= 0.002) return null;
  if (kind === 'blend') {
    const dx = 250 * s * 0.62;
    return (
      <g opacity={opacity}>
        {[-dx, dx].map((o) => (
          <g key={o}>
            <TokenCard uid={uid} x={x + o} y={y} scale={s} word={word} ink={ink} paper={MUDDY} lit={0.2} />
            <Note uid={uid} x={x + o} y={y + 95 * s} w={130 * s} h={92 * s} glow={0.4} lines={0} opacity={0.85} />
          </g>
        ))}
      </g>
    );
  }
  if (kind === 'recurloop') {
    const dx = 250 * s * 0.62;
    return (
      <g opacity={opacity}>
        <TokenCard uid={uid} x={x - dx} y={y} scale={s} word={word} ink={ink} paper={CLEAN} lit={0.3} />
        <GlassCase uid={uid} x={x - dx} y={y} w={280 * s} h={380 * s} />
        <TokenCard uid={uid} x={x + dx} y={y} scale={s} word={word} ink={ink} paper={NOTE_COPY} lit={0.3} />
        <Note uid={uid} x={x + dx} y={y + 95 * s} w={130 * s} h={92 * s} glow={0.6} lines={s > 0.4 ? 3 : 0} />
      </g>
    );
  }
  // the note was added or multiplied in: the card is smudged amber, or pressed into a grey tile
  return (
    <g opacity={opacity}>
      <TokenCard uid={uid} x={x} y={y} scale={s} word={word} ink={ink} smudge={kind === 'adds' ? 0.85 : 0} flat={kind === 'mult' ? 1 : 0} lit={0.3} />
    </g>
  );
}

export interface RulerMarker {
  kind: GlyphKind;
  v: number;
  name: string;
  value: string;
  delta?: string;
  color: string;
  /** 0 waiting at `from`, 1 standing on the ruler */
  land: number;
  /** where it waits before it lands, with its name under it; null to drop straight in from above */
  from: readonly [number, number] | null;
  /** opacity of the whole marker */
  show: number;
  /** opacity of its value (and gap) */
  num: number;
  /** where its name and value stand once it has landed: the name's baseline, the value 36px under it */
  label: { x: number; y: number; anchor: 'start' | 'middle' | 'end' };
  /** 0..1, a single pulse */
  pulse?: number;
  nameSize?: number;
}

/** The loss ruler: numbered ticks every 0.01 from 2.07 to 2.13, better to the left, with designs standing on it. */
export function LossRuler({
  uid,
  opacity = 1,
  draw = 1,
  better = 0,
  worse = 0,
  loss = 1,
  gap = 0,
  gapTo = 2.118,
  markers,
  zoomNote = 'zoomed in',
}: {
  uid: string;
  opacity?: number;
  /** 0..1, the line and its ticks drawn in from the left */
  draw?: number;
  better?: number;
  /** 0..1, the better end lit, to show which way is worse */
  worse?: number;
  loss?: number;
  /** 0..1, a red bar from the looped model's 2.098 out to `gapTo` */
  gap?: number;
  gapTo?: number;
  markers: RulerMarker[];
  /** the small line under "loss": what the ruler shows */
  zoomNote?: string;
}) {
  if (opacity <= 0.002) return null;
  const { y, x0, x1 } = RULER;
  const xe = lerp(x0, x1, clamp01(draw));
  const glyphTop = GLYPH_Y - (340 * GLYPH_S) / 2;
  return (
    <g opacity={opacity} fontFamily={ui}>
      <line x1={x0} y1={y} x2={xe} y2={y} stroke={LABEL} strokeOpacity={0.6} strokeWidth={3} strokeLinecap="round" />
      {Array.from({ length: 13 }, (_, i) => RULER.v0 + i * 0.005).map((v, i) => {
        const x = rulerX(v);
        if (x > xe + 0.5) return null;
        const major = i % 2 === 0;
        return <line key={i} x1={x} x2={x} y1={y - (major ? 10 : 5)} y2={y + (major ? 10 : 5)} stroke={LABEL} strokeOpacity={major ? 0.55 : 0.3} strokeWidth={2} />;
      })}
      {RULER_TICKS.map((v) => {
        const x = rulerX(v);
        const u = clamp01((xe - x) / 40 + 1);
        return (
          <text key={v} x={x} y={y + 38} textAnchor="middle" fontSize={22} fill={LABEL} opacity={0.72 * u} fontWeight={500}>
            {v.toFixed(2)}
          </text>
        );
      })}
      <text x={x1} y={y - 26} textAnchor="end" fontSize={30} fontWeight={600} fill={LABEL} opacity={loss}>
        loss
      </text>
      <text x={x1} y={y + 74} textAnchor="end" fontSize={22} fontWeight={500} fill={DIM} opacity={loss}>
        {zoomNote}
      </text>
      {worse > 0.01 && <circle cx={x0} cy={y} r={30} fill={RIGHT} opacity={0.22 * worse} />}
      <circle cx={x0} cy={y} r={7} fill={RIGHT} opacity={better} />
      <text x={x0 - 4} y={y + 74} textAnchor="start" fontSize={26} fontWeight={600} fill={RIGHT} opacity={better}>
        ← better
      </text>
      {gap > 0.001 && (
        <line x1={rulerX(2.098)} x2={lerp(rulerX(2.098), rulerX(gapTo), clamp01(gap))} y1={y} y2={y} stroke={TROUBLE} strokeWidth={6} strokeLinecap="round" />
      )}
      {markers.map((m) => {
        if (m.show <= 0.002) return null;
        const gx = rulerX(m.v);
        const land = clamp01(m.land);
        const px = m.from ? lerp(m.from[0], gx, land) : gx;
        const py = m.from ? lerp(m.from[1], GLYPH_Y, land) : GLYPH_Y - (1 - land) * 90;
        const pul = bump(m.pulse ?? 0);
        const s = GLYPH_S * (1 + 0.3 * pul);
        const ns = m.nameSize ?? 26;
        const waitO = m.from ? clamp01(1 - land * 2.2) : 0;
        const landO = m.from ? clamp01(land * 2.2 - 1.2) : clamp01(land * 1.5 - 0.3);
        const lb = m.label;
        const leader = lb.y + 48 < glyphTop - 8;
        return (
          <g key={m.kind} opacity={m.show}>
            {pul > 0.01 && <circle cx={px} cy={py} r={70 * pul + 20} fill={m.color} opacity={0.16 * pul} />}
            <DesignGlyph uid={uid} kind={m.kind} x={px} y={py + (m.kind === 'mult' ? 8 : 0)} s={s} />
            <path d={`M${gx - 9} ${y - 16} L${gx + 9} ${y - 16} L${gx} ${y - 3} Z`} fill={m.color} opacity={clamp01(land * 3 - 2)} />
            {m.from && waitO > 0.01 && (
              <text x={m.from[0]} y={m.from[1] + (340 * GLYPH_S) / 2 + 30} textAnchor="middle" fontSize={ns} fontWeight={600} fill={m.color} opacity={waitO}>
                {m.name}
              </text>
            )}
            {landO > 0.01 && (
              <g opacity={landO}>
                {leader && <line x1={gx} x2={gx} y1={glyphTop - 8} y2={lb.y + 50} stroke={m.color} strokeOpacity={0.6} strokeWidth={2} />}
                <text x={lb.x} y={lb.y} textAnchor={lb.anchor} fontSize={ns} fontWeight={600} fill={m.color}>
                  {m.name}
                </text>
                <text x={lb.x} y={lb.y + 36} textAnchor={lb.anchor} fontSize={30} fontWeight={700} fill={m.color} opacity={m.num}>
                  <tspan fontSize={30}>{m.value}</tspan>
                  {m.delta && (
                    <tspan fontSize={24} fill={TROUBLE} dx={12}>
                      {m.delta}
                    </tspan>
                  )}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Slow drifting motes of light, so the dark is never quite still. `t` is seconds. */
const MOTES = (() => {
  const rand = mulberry32(2612);
  return Array.from({ length: 26 }, () => ({ x: rand() * 1280, y: 60 + rand() * 520, r: 0.8 + rand() * 1.6, sp: 4 + rand() * 9, ph: rand() * 6.28 }));
})();
export function Motes({ t, opacity = 1 }: { t: number; opacity?: number }) {
  return (
    <g opacity={opacity}>
      {MOTES.map((m, i) => {
        const x = (((m.x + t * m.sp) % 1320) + 1320) % 1320 - 20;
        const y = m.y + Math.sin(t * 0.3 + m.ph) * 14;
        return <circle key={i} cx={x} cy={y} r={m.r} fill="#f5e9cf" opacity={0.12 + 0.1 * Math.sin(t * 0.7 + m.ph)} />;
      })}
    </g>
  );
}

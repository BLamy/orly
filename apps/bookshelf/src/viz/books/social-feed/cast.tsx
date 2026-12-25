// The Social Feed: the recurring cast. The purple tweet card and its id strips, the amber home-timeline columns and
// the memory-cache slab they sit in, the slate-blue SQL cylinder, follower dots, the coral-ringed celebrity, a phone,
// a service block, and small shared parts (labels, an eye, the read/write tiles).
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────

/** the tweet: purple, always */
export const TWEET = '#6a3f9e';
export const TWEET_HI = '#b98cf2';
export const TWEET_DEEP = '#24163a';
/** the home timeline and the memory cache: amber, always */
export const AMBER = '#d89a2b';
export const AMBER_HI = '#f5c56a';
/** the SQL database */
export const SQL = '#3f5f8f';
export const SQL_HI = '#8fb1e3';
/** a follower */
export const FOLLOWER = '#b9b9c4';
/** the celebrity: coral, always */
export const CORAL = '#e0603f';
export const CORAL_HI = '#ff9068';
/** right */
export const GOOD = '#34d399';
/** trouble */
export const BAD = '#ff5d7a';
export const INK = '#eef0f6';
export const DIM = '#9aa3b8';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
/** Item i of n driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

// ───────────────────────── text ─────────────────────────

export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  children,
}: {
  x: number;
  y: number;
  text?: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
  children?: ReactNode;
}) {
  if (opacity < 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={mono ? MONO : FONT}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      opacity={opacity}
    >
      {text ?? children}
    </text>
  );
}

/** A small rounded tag: "an example", "made-up names". */
export function Tag({ x, y, text, opacity = 1, anchor = 'middle', color = DIM }: { x: number; y: number; text: string; opacity?: number; anchor?: 'start' | 'middle' | 'end'; color?: string }) {
  if (opacity < 0.01) return null;
  const w = text.length * 11.5 + 26;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - 22} width={w} height={32} rx={16} fill="none" stroke={color} strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="4 4" />
      <text x={x0 + w / 2} y={y} textAnchor="middle" fontFamily={FONT} fontSize={21} fontWeight={500} fill={color}>
        {text}
      </text>
    </g>
  );
}

/** A pill with a coloured edge: "fast", "remember this". */
export function Chip({
  x,
  y,
  text,
  color = GOOD,
  size = 26,
  anchor = 'middle',
  opacity = 1,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
}) {
  if (opacity < 0.01) return null;
  const w = text.length * size * 0.55 + size * 1.3;
  const h = size * 1.6;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={color} fillOpacity={0.14} stroke={color} strokeWidth={2} />
      <text x={x0 + w / 2} y={y + size * 0.35} textAnchor="middle" fontFamily={FONT} fontSize={size} fontWeight={700} fill={color}>
        {text}
      </text>
    </g>
  );
}

// ───────────────────────── shared gradients ─────────────────────────

/** Gradients every chapter uses; ids carry the chapter's own prefix. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-card`} x1="0" x2="0.35" y1="0" y2="1">
        <stop offset="0" stopColor="#3a2560" />
        <stop offset="0.55" stopColor="#24163a" />
        <stop offset="1" stopColor="#1a1029" />
      </linearGradient>
      <radialGradient id={`${id}-glowP`}>
        <stop offset="0" stopColor={TWEET_HI} stopOpacity="0.45" />
        <stop offset="0.5" stopColor={TWEET} stopOpacity="0.16" />
        <stop offset="1" stopColor={TWEET} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowA`}>
        <stop offset="0" stopColor={AMBER_HI} stopOpacity="0.4" />
        <stop offset="0.5" stopColor={AMBER} stopOpacity="0.12" />
        <stop offset="1" stopColor={AMBER} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowC`}>
        <stop offset="0" stopColor={CORAL_HI} stopOpacity="0.5" />
        <stop offset="0.5" stopColor={CORAL} stopOpacity="0.15" />
        <stop offset="1" stopColor={CORAL} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowW`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-slab`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={AMBER} stopOpacity="0.16" />
        <stop offset="1" stopColor={AMBER} stopOpacity="0.04" />
      </linearGradient>
      <linearGradient id={`${id}-col`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#3a2a10" stopOpacity="0.9" />
        <stop offset="0.5" stopColor="#2a1f0e" stopOpacity="0.9" />
        <stop offset="1" stopColor="#1c150a" stopOpacity="0.9" />
      </linearGradient>
      <linearGradient id={`${id}-cyl`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#1d2c45" />
        <stop offset="0.35" stopColor={SQL} />
        <stop offset="0.6" stopColor="#4f72a8" />
        <stop offset="1" stopColor="#18243a" />
      </linearGradient>
      <linearGradient id={`${id}-tileP`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#9a6ad8" />
        <stop offset="1" stopColor={TWEET} />
      </linearGradient>
      <linearGradient id={`${id}-tileR`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#e2e2ea" />
        <stop offset="1" stopColor="#9d9daa" />
      </linearGradient>
      <linearGradient id={`${id}-phone`} x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#2b3142" />
        <stop offset="1" stopColor="#141824" />
      </linearGradient>
      <radialGradient id={`${id}-hub`} cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#3b3450" />
        <stop offset="0.7" stopColor="#1b1826" />
        <stop offset="1" stopColor="#120f1a" />
      </radialGradient>
      <linearGradient id={`${id}-block`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#262c3d" />
        <stop offset="1" stopColor="#161a26" />
      </linearGradient>
    </defs>
  );
}

/** a soft round glow made of a radial gradient */
export function Glow({ x, y, r, id, kind = 'P', opacity = 1 }: { x: number; y: number; r: number; id: string; kind?: 'P' | 'A' | 'C' | 'W'; opacity?: number }) {
  if (opacity < 0.01 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-glow${kind})`} opacity={opacity} />;
}

// ───────────────────────── the tweet card ─────────────────────────

export const CARD_W = 460;
export const CARD_H = 220;

/**
 * The tweet: a rounded card with a purple edge and an id tag in the corner. Drawn in its own 460×220 frame,
 * centred on (x, y) and scaled by `k`. `typed` reveals the text letter by letter. `ring` puts the coral
 * celebrity ring on the avatar. Details too small to read at this scale are left out.
 */
export function TweetCard({
  id,
  x,
  y,
  k = 1,
  text = 'hello world!',
  typed = 1,
  tag = '#987',
  handle = '@123',
  ring = 0,
  glow = 0,
  opacity = 1,
  lines = false,
  rotate = 0,
}: {
  id: string;
  x: number;
  y: number;
  k?: number;
  text?: string;
  typed?: number;
  tag?: string;
  handle?: string;
  ring?: number;
  glow?: number;
  opacity?: number;
  /** draw grey text lines instead of words (a tweet whose words don't matter) */
  lines?: boolean;
  rotate?: number;
}) {
  if (opacity < 0.01 || k <= 0.01) return null;
  const shown = text.slice(0, Math.round(text.length * clamp(typed)));
  const small = k < 0.62;
  const caret = typed > 0 && typed < 1;
  return (
    <g transform={`translate(${x},${y}) rotate(${rotate}) scale(${k})`} opacity={opacity}>
      {glow > 0.01 && <ellipse cx={0} cy={0} rx={CARD_W * 0.85} ry={CARD_H * 1.1} fill={`url(#${id}-glowP)`} opacity={glow} />}
      <rect x={-CARD_W / 2 + 6} y={-CARD_H / 2 + 10} width={CARD_W} height={CARD_H} rx={26} fill="#000" opacity={0.35} />
      <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={26} fill={`url(#${id}-card)`} stroke={TWEET_HI} strokeWidth={3 / Math.max(k, 0.5)} />
      {/* the purple edge */}
      <path d={`M${-CARD_W / 2 + 26},${-CARD_H / 2} h${CARD_W - 52}`} stroke="#d9bcff" strokeOpacity={0.5} strokeWidth={2} />
      <rect x={-CARD_W / 2} y={-CARD_H / 2 + 26} width={9} height={CARD_H - 52} rx={4} fill={TWEET_HI} />
      {/* avatar */}
      <circle cx={-CARD_W / 2 + 62} cy={-CARD_H / 2 + 60} r={26} fill="#5a4380" stroke="#cdb3f5" strokeWidth={2} />
      <circle cx={-CARD_W / 2 + 62} cy={-CARD_H / 2 + 53} r={9} fill="#cdb3f5" opacity={0.85} />
      <path d={`M${-CARD_W / 2 + 45},${-CARD_H / 2 + 77} a17 13 0 0 1 34 0`} fill="#cdb3f5" opacity={0.85} />
      {ring > 0.01 && (
        <circle cx={-CARD_W / 2 + 62} cy={-CARD_H / 2 + 60} r={26 + 10 * ring} fill="none" stroke={CORAL} strokeWidth={7} opacity={ring} />
      )}
      {!small && handle && (
        <text x={-CARD_W / 2 + 108} y={-CARD_H / 2 + 70} fontFamily={MONO} fontSize={28} fill="#cdb3f5" fontWeight={600}>
          {handle}
        </text>
      )}
      {/* id tag */}
      {tag && !small && (
        <g transform={`translate(${CARD_W / 2 - 22},${-CARD_H / 2 + 22})`}>
          <rect x={-124} y={0} width={124} height={50} rx={12} fill={TWEET} stroke={TWEET_HI} strokeWidth={2} />
          <text x={-62} y={36} textAnchor="middle" fontFamily={MONO} fontSize={33} fontWeight={700} fill={INK}>
            {tag}
          </text>
        </g>
      )}
      {lines ? (
        <g>
          <rect x={-CARD_W / 2 + 40} y={8} width={CARD_W - 90} height={20} rx={10} fill="#cdb3f5" opacity={0.42} />
          <rect x={-CARD_W / 2 + 40} y={48} width={CARD_W - 190} height={20} rx={10} fill="#cdb3f5" opacity={0.42} />
        </g>
      ) : (
        <text x={-CARD_W / 2 + 40} y={50} fontFamily={FONT} fontSize={56} fontWeight={700} fill={INK}>
          {shown}
          {caret && <tspan fill={TWEET_HI}>|</tspan>}
        </text>
      )}
    </g>
  );
}

// ───────────────────────── id strips and home timelines ─────────────────────────

/** One entry of a home timeline: a narrow strip with a short tweet id. `fresh` colours it as the new tweet. */
export function IdStrip({
  x,
  y,
  w,
  h,
  text,
  fresh = 0,
  opacity = 1,
  size,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  fresh?: number;
  opacity?: number;
  size?: number;
}) {
  if (opacity < 0.01) return null;
  const fill = mix('#4a3a1c', TWEET, fresh);
  const edge = mix(AMBER, TWEET_HI, fresh);
  const fs = size ?? Math.min(h * 0.62, 26);
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(6, h / 3)} fill={fill} stroke={edge} strokeOpacity={0.85} strokeWidth={1.5} />
      {!text && (
        <rect x={x + w * 0.22} y={y + h / 2 - 2.5} width={w * 0.56} height={5} rx={2.5} fill={mix('#f3dcae', INK, fresh)} opacity={0.35} />
      )}
      {text && fs >= 12 && (
        <text x={x + w / 2} y={y + h / 2 + fs * 0.36} textAnchor="middle" fontFamily={MONO} fontSize={fs} fontWeight={600} fill={mix('#f3dcae', INK, fresh)}>
          {text}
        </text>
      )}
    </g>
  );
}

/** The memory cache: a wide amber-edged slab, always labelled. */
export function CacheSlab({ id, x, y, w, h, opacity = 1, label = 'memory cache', labelSize = 28 }: { id: string; x: number; y: number; w: number; h: number; opacity?: number; label?: string; labelSize?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x + 8} y={y + 12} width={w} height={h} rx={22} fill="#000" opacity={0.3} />
      <rect x={x} y={y} width={w} height={h} rx={22} fill={`url(#${id}-slab)`} stroke={AMBER} strokeWidth={3} />
      <path d={`M${x + 22},${y + 1.5} h${w - 44}`} stroke={AMBER_HI} strokeOpacity={0.6} strokeWidth={2} />
      {label && (
        <g>
          <rect x={x + 22} y={y - 20} width={label.length * labelSize * 0.56 + 28} height={40} rx={12} fill="#1f170a" stroke={AMBER} strokeWidth={2} />
          <text x={x + 36} y={y + labelSize * 0.34} fontFamily={FONT} fontSize={labelSize} fontWeight={700} fill={AMBER_HI}>
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the SQL database ─────────────────────────

/** The SQL database: a slate-blue cylinder centred at (x, y), w wide and h tall, with table rows on its face. */
export function Cylinder({
  id,
  x,
  y,
  w,
  h,
  opacity = 1,
  rows = 0,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  rows?: number;
  children?: ReactNode;
}) {
  if (opacity < 0.01 || w < 2) return null;
  const ry = w * 0.16;
  const top = y - h / 2 + ry;
  const bot = y + h / 2 - ry;
  const rowYs = Array.from({ length: rows }, (_, i) => lerp(top + ry + 18, bot - 8, (i + 0.5) / rows));
  return (
    <g opacity={opacity}>
      <ellipse cx={x + 6} cy={bot + 12} rx={w / 2} ry={ry} fill="#000" opacity={0.35} />
      <path
        d={`M${x - w / 2},${top} V${bot} A${w / 2},${ry} 0 0 0 ${x + w / 2},${bot} V${top}`}
        fill={`url(#${id}-cyl)`}
        stroke={SQL_HI}
        strokeOpacity={0.7}
        strokeWidth={2}
      />
      {rowYs.map((ry2, i) => (
        <path key={i} d={`M${x - w / 2 + 14},${ry2} Q${x},${ry2 + ry * 0.45} ${x + w / 2 - 14},${ry2}`} fill="none" stroke={SQL_HI} strokeOpacity={0.22} strokeWidth={2} />
      ))}
      <ellipse cx={x} cy={top} rx={w / 2} ry={ry} fill="#5a7fb8" stroke={SQL_HI} strokeWidth={2} />
      <ellipse cx={x} cy={top} rx={w / 2 - 12} ry={ry - 5} fill="none" stroke="#c4d6f2" strokeOpacity={0.35} strokeWidth={1.5} />
      {children}
    </g>
  );
}

// ───────────────────────── people ─────────────────────────

/** a follower: a small pale dot; `lit` brightens it (active, or reading right now) */
export function Follower({ x, y, r = 9, lit = 1, opacity = 1 }: { x: number; y: number; r?: number; lit?: number; opacity?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.9} fill={FOLLOWER} opacity={0.12 * lit} />
      <circle cx={x} cy={y} r={r} fill={mix('#4d4f5c', FOLLOWER, 0.35 + 0.65 * lit)} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.35} fill="#fff" opacity={0.35 * lit} />
    </g>
  );
}

/** the celebrity: the same kind of account, three times larger, with a coral ring */
export function Celebrity({ id, x, y, r = 27, opacity = 1, pulse = 0 }: { id: string; x: number; y: number; r?: number; opacity?: number; pulse?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 3.2} fill={`url(#${id}-glowC)`} opacity={0.7 + 0.3 * pulse} />
      <circle cx={x} cy={y} r={r} fill={mix('#4d4f5c', FOLLOWER, 0.9)} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.35} fill="#fff" opacity={0.35} />
      <circle cx={x} cy={y} r={r + 9} fill="none" stroke={CORAL} strokeWidth={7} />
    </g>
  );
}

/** an eye, open (1) or shut (0) */
export function Eye({ x, y, s = 1, open = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; open?: number; color?: string; opacity?: number }) {
  if (opacity < 0.01) return null;
  const o = clamp(open);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {o >= 0.25 ? (
        <path d={`M-16,0 Q0,${-14 * o - 0.5} 16,0 Q0,${14 * o + 0.5} -16,0Z`} fill="none" stroke={color} strokeWidth={2.6} strokeLinejoin="round" />
      ) : (
        <path d="M-16,-2 Q0,12 16,-2 M-9,5 l-4,6 M0,7 v7 M9,5 l4,6" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
      )}
      {o > 0.25 && <circle cx={0} cy={0} r={5.5 * o} fill={color} />}
    </g>
  );
}

// ───────────────────────── devices and services ─────────────────────────

/** A phone centred at (x, y); `pull` drags the screen content down (pull to refresh). */
export function Phone({ id, x, y, w = 170, h = 330, opacity = 1, children }: { id: string; x: number; y: number; w?: number; h?: number; opacity?: number; children?: ReactNode }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2 + 6} y={y - h / 2 + 10} width={w} height={h} rx={w * 0.17} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={w * 0.17} fill={`url(#${id}-phone)`} stroke="#7a8296" strokeWidth={3} />
      <rect x={x - w / 2 + 9} y={y - h / 2 + 9} width={w - 18} height={h - 18} rx={w * 0.13} fill="#0b0e16" />
      <rect x={x - w * 0.14} y={y - h / 2 + 16} width={w * 0.28} height={9} rx={4.5} fill="#2b3142" />
      {children}
    </g>
  );
}

/** A service: a dark rounded block with a lit edge, its name under it. */
export function Service({
  id,
  x,
  y,
  w,
  h,
  name,
  sub,
  color = '#9fb0cc',
  opacity = 1,
  glow = 0,
  nameSize = 28,
  namePos = 'below',
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  name?: string;
  sub?: string;
  color?: string;
  opacity?: number;
  glow?: number;
  nameSize?: number;
  namePos?: 'below' | 'above' | 'inside';
}) {
  if (opacity < 0.01) return null;
  const ny = namePos === 'below' ? y + h / 2 + nameSize + 8 : namePos === 'above' ? y - h / 2 - 14 : y + nameSize * 0.35;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <ellipse cx={x} cy={y} rx={w} ry={h} fill={`url(#${id}-glowW)`} opacity={glow} />}
      <rect x={x - w / 2 + 5} y={y - h / 2 + 8} width={w} height={h} rx={16} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={16} fill={`url(#${id}-block)`} stroke={color} strokeWidth={2.5} />
      {namePos !== 'inside' &&
        [0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={x - w / 2 + 16} y={y - h / 2 + 16 + i * ((h - 26) / 3)} width={w - 32} height={(h - 26) / 3 - 8} rx={5} fill="#0e1119" stroke={color} strokeOpacity={0.25} />
            <circle cx={x + w / 2 - 28} cy={y - h / 2 + 16 + i * ((h - 26) / 3) + ((h - 26) / 3 - 8) / 2} r={4} fill={color} opacity={0.9} />
          </g>
        ))}
      {name && (
        <text x={x} y={ny} textAnchor="middle" fontFamily={FONT} fontSize={nameSize} fontWeight={700} fill={INK}>
          {name}
        </text>
      )}
      {sub && (
        <text x={x} y={ny + nameSize * 0.95} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={500} fill={DIM}>
          {sub}
        </text>
      )}
    </g>
  );
}

// ───────────────────────── the read / write tiles ─────────────────────────

/** one write (purple) or one read (pale) tile, centred on (x, y) */
export function Tile({ id, x, y, w, h, kind, lit = 1, opacity = 1 }: { id: string; x: number; y: number; w: number; h: number; kind: 'write' | 'read'; lit?: number; opacity?: number }) {
  if (opacity < 0.01 || h <= 0) return null;
  const fill = kind === 'write' ? `url(#${id}-tileP)` : `url(#${id}-tileR)`;
  const edge = kind === 'write' ? '#d9bcff' : '#ffffff';
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(6, h / 2)} fill={fill} opacity={0.35 + 0.65 * lit} />
      {h > 6 && <path d={`M${x - w / 2 + 5},${y - h / 2 + 1.2} h${w - 10}`} stroke={edge} strokeOpacity={0.5 * lit} strokeWidth={1.5} />}
    </g>
  );
}

// ───────────────────────── the fan-out hub ─────────────────────────

/**
 * The fan-out service: a dark disc with a lit rim and spokes that turn (`spin`, in turns). `core` lights the purple
 * tweet inside it, with its id.
 */
export function Hub({
  id,
  x,
  y,
  r,
  spin = 0,
  core = 0,
  coreText = '#987',
  opacity = 1,
  ring = '#c9b6f0',
  name,
  nameSize = 30,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  spin?: number;
  core?: number;
  coreText?: string;
  opacity?: number;
  ring?: string;
  name?: string;
  nameSize?: number;
}) {
  if (opacity < 0.01 || r < 1) return null;
  const spokes = 14;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.7} fill={`url(#${id}-glowP)`} opacity={0.35 + 0.65 * core} />
      <circle cx={x + 6} cy={y + 10} r={r} fill="#000" opacity={0.35} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-hub)`} stroke={ring} strokeOpacity={0.85} strokeWidth={3} />
      <circle cx={x} cy={y} r={r * 0.88} fill="none" stroke={ring} strokeOpacity={0.18} strokeWidth={1.5} />
      {Array.from({ length: spokes }, (_, i) => {
        const a = (i / spokes) * Math.PI * 2 + spin * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        return (
          <line
            key={i}
            x1={x + c * r * 0.42}
            y1={y + s * r * 0.42}
            x2={x + c * r * 0.8}
            y2={y + s * r * 0.8}
            stroke={ring}
            strokeOpacity={0.22 + 0.25 * ((i % 2) as number)}
            strokeWidth={r * 0.045}
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={x} cy={y} r={r * 0.34} fill={TWEET} opacity={0.2 + 0.8 * core} stroke={TWEET_HI} strokeWidth={2} />
      {core > 0.05 && r * 0.2 >= 20 && (
        <text x={x} y={y + r * 0.075} textAnchor="middle" fontFamily={MONO} fontSize={r * 0.21} fontWeight={700} fill={INK} opacity={core}>
          {coreText}
        </text>
      )}
      {name && (
        <text x={x} y={y + r + nameSize + 10} textAnchor="middle" fontFamily={FONT} fontSize={nameSize} fontWeight={700} fill={INK}>
          {name}
        </text>
      )}
    </g>
  );
}

// ───────────────────────── a feed entry: ids first, text and name filled in later ─────────────────────────

/**
 * One home-timeline entry drawn wide: the tweet id and author id on the left, then the author's name and the
 * tweet's text. `name` and `text` (0..1) fill the empty outlined areas; `bars` draws the words as marks (when the
 * entry is drawn too small to read).
 */
export function FeedStrip({
  x,
  y,
  w,
  h,
  id,
  uid,
  name,
  text,
  nameFill = 0,
  textFill = 0,
  fresh = 0,
  opacity = 1,
  bars = false,
  fs = 22,
}: {
  fs?: number;
  x: number;
  y: number;
  w: number;
  h: number;
  id: string;
  uid: string;
  name: string;
  text: string;
  nameFill?: number;
  textFill?: number;
  fresh?: number;
  opacity?: number;
  bars?: boolean;
}) {
  if (opacity < 0.01) return null;
  const idW = fs * 3;
  const nameX = x + idW * 2 + 14;
  const nameW = fs * 4.4;
  const textX = nameX + nameW + 10;
  const textW = x + w - 8 - textX;
  const filled = Math.max(nameFill, textFill);
  const idDim = 1 - 0.45 * filled;
  const idText = 1 - filled;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={mix('#2a2112', '#1d1630', textFill)} stroke={mix(AMBER, TWEET_HI, fresh)} strokeOpacity={0.75} strokeWidth={1.6} />
      <rect x={x + 6} y={y + 6} width={idW - 6} height={h - 12} rx={6} fill={mix('#4a3a1c', TWEET, fresh)} opacity={idDim} />
      <rect x={x + idW + 4} y={y + 6} width={idW - 6} height={h - 12} rx={6} fill="#3a3a44" opacity={idDim} />
      {bars ? (
        <g>
          <rect x={x + 14} y={y + h / 2 - 3} width={idW - 22} height={6} rx={3} fill="#f3dcae" opacity={0.6 * idDim} />
          <rect x={x + idW + 12} y={y + h / 2 - 3} width={idW - 22} height={6} rx={3} fill="#d6d6de" opacity={0.6 * idDim} />
          <rect x={nameX + 6} y={y + h / 2 - 3} width={nameW - 20} height={6} rx={3} fill={FOLLOWER} opacity={nameFill} />
          <rect x={textX + 6} y={y + h / 2 - 3} width={textW * 0.7} height={6} rx={3} fill={INK} opacity={0.8 * textFill} />
        </g>
      ) : (
        <g>
          <text x={x + 3 + idW / 2} y={y + h / 2 + fs * 0.34} textAnchor="middle" fontFamily={MONO} fontSize={fs} fontWeight={700} fill="#f6e2b8" opacity={idText}>
            {id}
          </text>
          <text x={x + idW + 1 + idW / 2} y={y + h / 2 + fs * 0.34} textAnchor="middle" fontFamily={MONO} fontSize={fs} fontWeight={700} fill="#dcdce4" opacity={idText}>
            {uid}
          </text>
          {nameFill > 0.01 && (
            <text x={nameX + 6} y={y + h / 2 + fs * 0.34} fontFamily={FONT} fontSize={fs} fontWeight={700} fill={FOLLOWER} opacity={nameFill}>
              {name}
            </text>
          )}
          {textFill > 0.01 && (
            <text x={textX + 6} y={y + h / 2 + fs * 0.34} fontFamily={FONT} fontSize={fs} fontWeight={600} fill={INK} opacity={textFill}>
              {text}
            </text>
          )}
        </g>
      )}
      <rect x={nameX} y={y + 7} width={nameW} height={h - 14} rx={6} fill="none" stroke={DIM} strokeDasharray="4 4" strokeOpacity={0.6 * (1 - nameFill)} strokeWidth={1.5} />
      <rect x={textX} y={y + 7} width={textW} height={h - 14} rx={6} fill="none" stroke={DIM} strokeDasharray="4 4" strokeOpacity={0.6 * (1 - textFill)} strokeWidth={1.5} />
    </g>
  );
}

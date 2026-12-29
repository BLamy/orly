// Decisions Become Actions: the recurring cast. The flight page, a menu row, the request packet, the TypeSafe box,
// the violet handle thread, the red stop bar, and the small text helpers every chapter uses.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const C = {
  page: '#60a5fa',
  pageHi: '#bfdbfe',
  menu: '#34d399',
  gold: '#fcd34d',
  req: '#fbbf24',
  svc: '#94a3b8',
  handle: '#a78bfa',
  stop: '#fb7185',
  jev: '#2dd4bf',
  text: colors.TEXT,
  muted: colors.MUTED,
} as const;

export const UI = colors.font.ui;
export const MONO = colors.font.mono;

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** progress of v through [a, b] */
export const seg = (v: number, a: number, b: number): number => clamp01((v - a) / (b - a));
/** Stagger: item i of n, from one 0..1 channel. */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp01(p * (n + spread) - i);
export const smooth = (u: number): number => u * u * (3 - 2 * u);
/** small overshoot for stamps */
export const popS = (u: number): number => {
  const c = 1.9;
  const v = clamp01(u) - 1;
  return 1 + (c + 1) * v * v * v + c * v * v;
};
/** point on a cubic bezier */
export const bez = (p0: number, p1: number, p2: number, p3: number, t: number): number => {
  const m = 1 - t;
  return m * m * m * p0 + 3 * m * m * t * p1 + 3 * m * t * t * p2 + t * t * t * p3;
};
/** Estimated text width (no measuring in a pure render). */
export const tw = (text: string, size: number, mono = false): number => text.length * size * (mono ? 0.6 : 0.53);

// ------------------------------------------------------------------ text

export function T({
  x,
  y,
  children,
  size = 24,
  color = C.text,
  o = 1,
  anchor = 'start',
  weight = 500,
  mono = false,
  ls,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  ls?: number;
}) {
  if (o <= 0.004) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={Math.min(1, o)}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : UI}
      letterSpacing={ls}
    >
      {children}
    </text>
  );
}

/** A rounded tag with text in it. Returns its width through `w`. */
export function Pill({
  x,
  y,
  text,
  size = 22,
  color = C.text,
  stroke,
  fill = '#0b1220',
  o = 1,
  mono = true,
  dashed = false,
  anchor = 'start',
  h,
  weight = 600,
  glow = 0,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  stroke?: string;
  fill?: string;
  o?: number;
  mono?: boolean;
  dashed?: boolean;
  anchor?: 'start' | 'middle' | 'end';
  h?: number;
  weight?: number;
  glow?: number;
}) {
  if (o <= 0.004) return null;
  const w = tw(text, size, mono) + size * 1.1;
  const hh = h ?? size + 16;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  const st = stroke ?? color;
  return (
    <g opacity={Math.min(1, o)}>
      {glow > 0 && <rect x={x0 - 5} y={y - hh / 2 - 5} width={w + 10} height={hh + 10} rx={hh / 2 + 5} fill={st} opacity={0.16 * glow} />}
      <rect x={x0} y={y - hh / 2} width={w} height={hh} rx={Math.min(12, hh / 2)} fill={fill} stroke={st} strokeWidth={1.6} strokeDasharray={dashed ? '6 5' : undefined} />
      <text x={x0 + w / 2} y={y + size * 0.36} textAnchor="middle" fontSize={size} fontWeight={weight} fill={color} fontFamily={mono ? MONO : UI}>
        {text}
      </text>
    </g>
  );
}
export const pillW = (text: string, size = 22, mono = true): number => tw(text, size, mono) + size * 1.1;

// ------------------------------------------------------------------ the page

export const PW = 540;
export type Ctl = 'from' | 'to' | 'sug' | 'ticket' | 'search';
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Control rectangles in page units. `sug` opens the London suggestion under To; `ban` is the banner of chapter 3. */
export function pageGeom(sug = 0, ban = 0) {
  const b = 62 * ban;
  const d = 48 * sug;
  return {
    banner: { x: 16, y: 44, w: PW - 32, h: 50 } as Box,
    from: { x: 30, y: 76 + b, w: 480, h: 56 } as Box,
    to: { x: 30, y: 164 + b, w: 480, h: 56 } as Box,
    sug: { x: 30, y: 226 + b, w: 480, h: 40 } as Box,
    ticket: { x: 30, y: 252 + b + d, w: 480, h: 56 } as Box,
    search: { x: 30, y: 340 + b + d, w: 200, h: 56 } as Box,
    h: 428 + b + d,
  };
}
/** x of the values inside a field, after its label */
export const VALUE_X = 150;

export interface PageProps {
  id: string;
  x: number;
  y: number;
  k?: number;
  o?: number;
  to?: string;
  caret?: number;
  sug?: number;
  ban?: number;
  lit?: Partial<Record<Ctl, number>>;
  show?: Partial<Record<Ctl, number>>;
  chrome?: number;
  rim?: number;
  sweep?: number;
  sweepO?: number;
  labelGlow?: number;
  valueGlow?: number;
  valueColor?: string;
  toGlow?: number;
  ghost?: boolean;
  jev?: number;
  jevLook?: number;
  life?: number;
  nums?: Partial<Record<Ctl, { n: string; o: number }>>;
  /** draw only the top of the page, this tall (page units) */
  crop?: number;
}

/** The example flight-search page: From, To, Ticket type, Search. Same card in every chapter. */
export function FlightPage(p: PageProps) {
  const k = p.k ?? 1;
  const o = p.o ?? 1;
  if (o <= 0.004) return null;
  const g = pageGeom(p.sug ?? 0, p.ban ?? 0);
  const H = p.crop ?? g.h;
  const chrome = p.chrome ?? 1;
  const show = (c: Ctl) => (p.show?.[c] ?? 1) * 1;
  const lit = (c: Ctl) => p.lit?.[c] ?? 0;
  const lg = p.labelGlow ?? 0;
  const vg = p.valueGlow ?? 0;
  const ghost = !!p.ghost;
  const life = p.life ?? 0;
  const id = p.id;
  const field = (c: Ctl, name: string, value: string, opts: { chevron?: boolean } = {}) => {
    const b = g[c];
    const s = show(c);
    if (s <= 0.004) return null;
    const L = lit(c);
    const vcol = vg > 0.01 && value ? (p.valueColor ?? C.req) : C.text;
    return (
      <g opacity={s}>
        {L > 0.01 && <rect x={b.x - 6} y={b.y - 6} width={b.w + 12} height={b.h + 12} rx={14} fill="none" stroke={C.pageHi} strokeWidth={2.2} opacity={0.9 * L} />}
        {L > 0.01 && <rect x={b.x - 10} y={b.y - 10} width={b.w + 20} height={b.h + 20} rx={17} fill="none" stroke={C.page} strokeWidth={6} opacity={0.18 * L} />}
        <rect
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={11}
          fill={ghost ? 'none' : '#0a1222'}
          stroke={ghost ? C.pageHi : 'rgba(96,165,250,0.42)'}
          strokeWidth={ghost ? 1.6 : 1.4}
          strokeDasharray={ghost ? '7 6' : undefined}
        />
        {!ghost && <rect x={b.x + 1} y={b.y + 1} width={b.w - 2} height={9} rx={5} fill="rgba(255,255,255,0.03)" />}
        {!ghost && <text x={b.x + 18} y={b.y + b.h / 2 + 9} fontFamily={UI} fontSize={22}>
          <tspan fontSize={22} fontWeight={lg > 0.3 ? 650 : 500} fill={lg > 0.3 ? C.pageHi : C.muted}>
            {name}
          </tspan>
          {value && (
            <tspan x={b.x + VALUE_X} fontSize={27} fontWeight={550} fill={vcol}>
              {value}
            </tspan>
          )}
        </text>}
        {lg > 0.01 && <rect x={b.x + 16} y={b.y + b.h - 11} width={tw(name, 22) + 4} height={3} rx={1.5} fill={C.pageHi} opacity={lg} />}
        {vg > 0.01 && value && <rect x={b.x + VALUE_X - 2} y={b.y + b.h - 11} width={tw(value, 27) + 4} height={3} rx={1.5} fill={p.valueColor ?? C.req} opacity={vg} />}
        {opts.chevron && <path d={`M${b.x + b.w - 34} ${b.y + 24}l9 9l9 -9`} fill="none" stroke={C.muted} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />}
      </g>
    );
  };
  const to = g.to;
  const toText = p.to ?? '';
  const caretX = to.x + VALUE_X + tw(toText, 27) + (toText ? 3 : 0);
  const sw = p.sweep ?? -1;
  const swY = 36 + sw * (H - 36);
  const sug = p.sug ?? 0;
  const glintX = ((life * 70) % (PW + 400)) - 200;

  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${k})`} opacity={o}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#18253f" />
          <stop offset="1" stopColor="#0b1324" />
        </linearGradient>
        <linearGradient id={`${id}-btn`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b9df8" />
          <stop offset="1" stopColor="#2f6fd6" />
        </linearGradient>
        <linearGradient id={`${id}-sweep`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.page} stopOpacity="0" />
          <stop offset="1" stopColor={C.page} stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`${id}-glint`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x={0} y={0} width={PW} height={H} rx={18} />
        </clipPath>
      </defs>
      {chrome > 0.004 && (
        <g opacity={chrome}>
          {!ghost && (
            <>
              <rect x={-10} y={4} width={PW + 20} height={H + 26} rx={28} fill="#000" opacity={0.18} />
              <rect x={-4} y={8} width={PW + 8} height={H + 14} rx={22} fill="#000" opacity={0.22} />
              <rect x={-18} y={-18} width={PW + 36} height={H + 36} rx={34} fill={C.page} opacity={0.035} />
            </>
          )}
          <rect
            x={0}
            y={0}
            width={PW}
            height={H}
            rx={18}
            fill={ghost ? 'rgba(191,219,254,0.04)' : `url(#${id}-body)`}
            stroke={ghost ? C.pageHi : C.page}
            strokeOpacity={ghost ? 0.8 : 0.6}
            strokeWidth={1.6}
            strokeDasharray={ghost ? '9 7' : undefined}
          />
          {!ghost && <path d={`M18 1.2H${PW - 18}`} stroke="#ffffff" strokeOpacity={0.16} strokeWidth={1.5} />}
          {!ghost && glintX > -150 && glintX < PW + 150 && (
            <rect x={glintX - 90} y={-0.5} width={180} height={2.5} fill={`url(#${id}-glint)`} clipPath={`url(#${id}-clip)`} />
          )}
          <path d={`M0 36H${PW}`} stroke="rgba(96,165,250,0.2)" strokeWidth={1.2} />
          {[22, 40, 58].map((cx) => (
            <circle key={cx} cx={cx} cy={18} r={5} fill="#64748b" opacity={ghost ? 0.4 : 0.7} />
          ))}
          <rect x={92} y={9} width={300} height={18} rx={9} fill="rgba(148,163,184,0.1)" />
          {p.ban && p.ban > 0.004 ? (
            <g opacity={p.ban} clipPath={`url(#${id}-clip)`}>
              <rect x={g.banner.x} y={g.banner.y - (1 - p.ban) * 50} width={g.banner.w} height={g.banner.h} rx={10} fill={ghost ? 'none' : '#3b2a12'} stroke={C.req} strokeOpacity={0.7} strokeWidth={1.4} />
              <rect x={g.banner.x + 18} y={g.banner.y - (1 - p.ban) * 50 + 18} width={260} height={14} rx={7} fill={C.req} opacity={0.45} />
            </g>
          ) : null}
        </g>
      )}
      {field('from', 'From', 'Zurich')}
      {field('to', 'To', toText)}
      {(p.caret ?? 0) > 0.01 && show('to') > 0.01 && (
        <rect x={caretX} y={to.y + 14} width={2.5} height={28} fill={C.pageHi} opacity={(p.caret ?? 0) * show('to')} />
      )}
      {(p.toGlow ?? 0) > 0.01 && show('to') > 0.01 && (
        <rect x={to.x - 8} y={to.y - 8} width={to.w + 16} height={to.h + 16} rx={15} fill="none" stroke={C.handle} strokeWidth={3} opacity={(p.toGlow ?? 0) * show('to')} />
      )}
      {sug > 0.004 && show('sug') > 0.004 && (
        <g opacity={clamp01(sug * 1.4) * show('sug')}>
          <rect x={g.sug.x} y={g.sug.y} width={g.sug.w} height={g.sug.h * sug} rx={8} fill={ghost ? 'none' : '#13233d'} stroke={C.pageHi} strokeOpacity={0.45} strokeWidth={1.2} />
          {lit('sug') > 0.01 && <rect x={g.sug.x - 6} y={g.sug.y - 6} width={g.sug.w + 12} height={g.sug.h * sug + 12} rx={12} fill="none" stroke={C.pageHi} strokeWidth={2.2} opacity={0.9 * lit('sug')} />}
          {sug > 0.6 && (
            <>
              <circle cx={g.sug.x + 22} cy={g.sug.y + 20} r={6} fill="none" stroke={C.pageHi} strokeWidth={2} opacity={(sug - 0.6) / 0.4} />
              <text x={g.sug.x + 40} y={g.sug.y + 28} fontSize={23} fontFamily={UI} fill={C.text} opacity={(sug - 0.6) / 0.4}>
                London, United Kingdom
              </text>
            </>
          )}
        </g>
      )}
      {field('ticket', 'Ticket type', 'Round trip', { chevron: true })}
      {show('search') > 0.004 && (
        <g opacity={show('search')}>
          {lit('search') > 0.01 && (
            <rect x={g.search.x - 6} y={g.search.y - 6} width={g.search.w + 12} height={g.search.h + 12} rx={14} fill="none" stroke={C.pageHi} strokeWidth={2.2} opacity={0.9 * lit('search')} />
          )}
          <rect
            x={g.search.x}
            y={g.search.y}
            width={g.search.w}
            height={g.search.h}
            rx={10}
            fill={ghost ? 'none' : `url(#${id}-btn)`}
            stroke={ghost ? C.pageHi : '#93c5fd'}
            strokeOpacity={ghost ? 0.8 : 0.5}
            strokeDasharray={ghost ? '7 6' : undefined}
          />
          {!ghost && (
            <text x={g.search.x + g.search.w / 2} y={g.search.y + 36} textAnchor="middle" fontSize={25} fontWeight={650} fontFamily={UI} fill="#f8fafc">
              Search
            </text>
          )}
        </g>
      )}
      {p.nums &&
        (Object.keys(p.nums) as Ctl[]).map((c) => {
          const v = p.nums?.[c];
          if (!v || v.o <= 0.01) return null;
          const b = g[c];
          const s = popS(v.o);
          const cx = c === 'search' ? b.x + b.w + 30 : c === 'sug' ? b.x + b.w - 30 : b.x + b.w - 20;
          const cy = c === 'search' || c === 'sug' ? b.y + b.h / 2 : b.y - 18;
          return (
            <g key={c} transform={`translate(${cx} ${cy}) scale(${s})`} opacity={clamp01(v.o * 2) * show(c)}>
              <text x={0} y={8} textAnchor="middle" fontSize={24} fontWeight={800} fontFamily={MONO} fill={C.gold}>
                {`[${v.n}]`}
              </text>
            </g>
          );
        })}
      {sw >= 0 && sw <= 1.0001 && (p.sweepO ?? 1) > 0.01 && (
        <g opacity={p.sweepO ?? 1} clipPath={`url(#${id}-clip)`}>
          <rect x={0} y={swY - 70} width={PW} height={70} fill={`url(#${id}-sweep)`} />
          <rect x={0} y={swY - 1.5} width={PW} height={3} fill={C.pageHi} />
        </g>
      )}
      {(p.rim ?? 0) > 0.002 && (
        <>
          <rect x={-6} y={-6} width={PW + 12} height={H + 12} rx={22} fill="none" stroke={C.page} strokeWidth={8} opacity={0.18} pathLength={1} strokeDasharray={`${p.rim} 2`} />
          <rect x={-6} y={-6} width={PW + 12} height={H + 12} rx={22} fill="none" stroke={C.pageHi} strokeWidth={2.6} pathLength={1} strokeDasharray={`${p.rim} 2`} />
        </>
      )}
      {(p.jev ?? 0) > 0.01 && (
        <g transform={`translate(${PW - 76} 18)`} opacity={p.jev}>
          <Eye x={0} y={0} r={9} look={p.jevLook ?? 0} />
          <text x={16} y={7} fontSize={20} fontWeight={700} fontFamily={UI} fill={C.jev}>
            Jev
          </text>
        </g>
      )}
    </g>
  );
}

/** Where a control's handle knot sits on the stage: right edge, middle. */
export function knot(c: Ctl, px: number, py: number, k = 1, sug = 0, ban = 0): [number, number] {
  const b = pageGeom(sug, ban)[c];
  return [px + (b.x + b.w) * k, py + (b.y + b.h / 2) * k];
}
export function ctlBox(c: Ctl, px: number, py: number, k = 1, sug = 0, ban = 0): Box {
  const b = pageGeom(sug, ban)[c];
  return { x: px + b.x * k, y: py + b.y * k, w: b.w * k, h: b.h * k };
}

/** Jev: an eye. `look` 0..1 turns the iris toward the right. */
export function Eye({ x, y, r, look = 0, o = 1 }: { x: number; y: number; r: number; look?: number; o?: number }) {
  if (o <= 0.004) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <path d={`M${-r * 1.7} 0Q0 ${-r * 1.45} ${r * 1.7} 0Q0 ${r * 1.45} ${-r * 1.7} 0Z`} fill="#0b1a1c" stroke={C.jev} strokeWidth={Math.max(1.5, r * 0.16)} />
      <circle cx={look * r * 0.55} cy={0} r={r * 0.62} fill={C.jev} />
      <circle cx={look * r * 0.55} cy={0} r={r * 0.27} fill="#06201d" />
      <circle cx={look * r * 0.55 - r * 0.2} cy={-r * 0.22} r={r * 0.13} fill="#fff" opacity={0.85} />
    </g>
  );
}

// ------------------------------------------------------------------ the menu

export interface Badge {
  text: string;
  o: number;
  glow?: number;
  color?: string;
  prefix?: string;
  prefixO?: number;
}

/** One row of the numbered menu: [n] Name ……… "value". Emerald outline, gold number. */
export function MenuRow({
  id,
  x,
  y,
  w,
  h = 60,
  num,
  numO = 1,
  roll,
  name,
  value,
  o = 1,
  glow = 0,
  valueGlow = 0,
  badges,
  sub,
  subO = 0,
  nameSize = 28,
  shine = 0,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h?: number;
  num?: string;
  numO?: number;
  roll?: { to: string; u: number };
  name: string;
  value?: string;
  o?: number;
  glow?: number;
  valueGlow?: number;
  badges?: Badge[];
  sub?: string;
  subO?: number;
  nameSize?: number;
  shine?: number;
}) {
  if (o <= 0.004) return null;
  const top = y - h / 2;
  const two = clamp01((h - 60) / 24);
  const nameY = top + lerp(40, 36, two);
  const numY = lerp(y + 11, nameY + 1, two);
  const s = popS(numO);
  const numText = (n: string, dy: number, op: number) =>
    op > 0.01 ? (
      <text x={x + 52} y={numY + dy} textAnchor="middle" fontSize={32} fontWeight={800} fontFamily={MONO} fill={C.gold} opacity={op}>
        {`[${n}]`}
      </text>
    ) : null;
  const nx = x + 24 + 76 * (num !== undefined ? clamp01(numO * 2) : 0);
  const rolling = !!roll && roll.u > 0.001 && roll.u < 0.999;
  const shownNum = roll && roll.u >= 0.999 ? roll.to : num;
  // A settled number is part of the row's one line of text; a number being stamped or rolled is drawn by itself.
  const settled = num !== undefined && numO >= 0.999 && !rolling;
  const valueText = value !== undefined ? `"${value}"` : '';
  const vw = tw(valueText, 24, true);
  // badges: one line of text over their own frames
  const bs: { b: Badge; x0: number; bw: number; pre: string }[] = [];
  let bx = nx;
  (badges ?? []).forEach((b) => {
    const pre = b.prefix && (b.prefixO ?? 0) > 0.01 ? b.prefix : '';
    const bw = tw(pre + b.text, 20, true) + 20;
    bs.push({ b, x0: bx, bw, pre });
    bx += bw + 10;
  });
  const shownBadges = bs.filter((q) => q.b.o > 0.01);
  return (
    <g opacity={o}>
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0f2c25" />
          <stop offset="1" stopColor="#0a1916" />
        </linearGradient>
        <clipPath id={`${id}-c`}>
          <rect x={x} y={top} width={w} height={h} rx={14} />
        </clipPath>
        <linearGradient id={`${id}-sh`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}-n`}>
          <rect x={x + 8} y={y - 26} width={88} height={52} />
        </clipPath>
      </defs>
      {glow > 0.01 && <rect x={x - 7} y={top - 7} width={w + 14} height={h + 14} rx={20} fill={C.menu} opacity={0.12 * glow} />}
      <rect x={x} y={top} width={w} height={h} rx={14} fill={`url(#${id}-g)`} stroke={C.menu} strokeOpacity={0.55 + 0.45 * glow} strokeWidth={1.6 + glow} />
      <path d={`M${x + 14} ${top + 1.2}H${x + w - 14}`} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1.4} />
      {shine > 0.001 && shine < 0.999 && (
        <rect x={x - 160 + (w + 320) * shine} y={top} width={140} height={h} fill={`url(#${id}-sh)`} clipPath={`url(#${id}-c)`} />
      )}
      {num !== undefined && numO > 0.01 && !settled && (
        <g transform={`translate(${x + 52} ${numY - 11}) scale(${s}) translate(${-(x + 52)} ${-(numY - 11)})`} opacity={clamp01(numO * 2)}>
          <g clipPath={roll ? `url(#${id}-n)` : undefined}>
            {roll ? (
              <>
                {numText(num, -36 * roll.u, 1 - roll.u)}
                {numText(roll.to, 36 * (1 - roll.u), roll.u)}
              </>
            ) : (
              numText(num, 0, 1)
            )}
          </g>
        </g>
      )}
      {valueGlow > 0.01 && valueText && <rect x={x + w - 26 - vw} y={nameY - 25} width={vw + 12} height={34} rx={8} fill={C.req} opacity={0.16 * valueGlow} />}
      <text x={nx} y={nameY} fontFamily={UI} fontSize={24}>
        {settled && (
          <tspan x={x + 52} y={numY} textAnchor="middle" fontSize={32} fontWeight={800} fontFamily={MONO} fill={C.gold}>
            {`[${shownNum}]`}
          </tspan>
        )}
        <tspan x={nx} y={nameY} fontSize={nameSize} fontWeight={600} fill={C.text}>
          {name}
        </tspan>
        {valueText && (
          <tspan x={x + w - 20} y={nameY} textAnchor="end" fontSize={24} fontFamily={MONO} fill={valueGlow > 0.01 ? C.req : '#cbd5e1'}>
            {valueText}
          </tspan>
        )}
      </text>
      {sub && subO > 0.01 && (
        <text x={nx} y={nameY + 30} fontSize={21} fontWeight={650} fontFamily={UI} fill={C.menu} opacity={subO}>
          {sub}
        </text>
      )}
      {shownBadges.map(({ b, x0, bw }) => {
        const col = b.color ?? C.text;
        return (
          <g key={`f${b.text}`} opacity={b.o}>
            {(b.glow ?? 0) > 0.01 && <rect x={x0 - 4} y={top + 46} width={bw + 8} height={36} rx={11} fill={col} opacity={0.22 * Math.min(1, b.glow ?? 0)} />}
            <rect x={x0} y={top + 50} width={bw} height={28} rx={8} fill="#0b1220" stroke={col} strokeOpacity={0.5 + 0.5 * Math.min(1, b.glow ?? 0)} strokeWidth={1.4} />
          </g>
        );
      })}
      {shownBadges.length > 0 && (
        <text y={top + 71} fontSize={20} fontWeight={600} fontFamily={MONO} opacity={Math.max(...shownBadges.map((q) => q.b.o))}>
          {shownBadges.map(({ b, x0, pre }) => (
            <tspan key={`t${b.text}`} x={x0 + 10} fill={b.color ?? C.text}>
              {pre && <tspan fill={C.req}>{pre}</tspan>}
              {b.text}
            </tspan>
          ))}
        </text>
      )}
    </g>
  );
}

// ------------------------------------------------------------------ the handle

/** The violet thread from a real control to its row. Only the executor holds it. */
export function Thread({ x1, y1, x2, y2, p = 1, o = 1, flow = 0, w = 2.2, bright = 0 }: { x1: number; y1: number; x2: number; y2: number; p?: number; o?: number; flow?: number; w?: number; bright?: number }) {
  if (o <= 0.004 || p <= 0.002) return null;
  const dir = x2 >= x1 ? 1 : -1;
  const dx = Math.max(30, Math.abs(x2 - x1) * 0.5) * dir;
  const d = `M${x1} ${y1}C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`;
  return (
    <g opacity={o}>
      {bright > 0.01 && <path d={d} fill="none" stroke={C.handle} strokeWidth={w + 6} opacity={0.22 * bright} pathLength={1} strokeDasharray={`${p} 2`} />}
      <path d={d} fill="none" stroke={C.handle} strokeWidth={w} pathLength={1} strokeDasharray={`${p} 2`} strokeLinecap="round" />
      {p >= 0.999 && <path d={d} fill="none" stroke="#ddd6fe" strokeWidth={w + 0.6} pathLength={1} strokeDasharray="0.025 0.1" strokeDashoffset={-flow} strokeLinecap="round" opacity={0.75} />}
      <circle cx={x1} cy={y1} r={5} fill={C.handle} />
      {p >= 0.999 && <circle cx={x2} cy={y2} r={4} fill={C.handle} />}
    </g>
  );
}

// ------------------------------------------------------------------ request, service, stop

/** The amber packet: the menu folded small. */
export function Packet({ x, y, s = 1, o = 1, glow = 0 }: { x: number; y: number; s?: number; o?: number; glow?: number }) {
  if (o <= 0.004) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <circle r={52} fill={C.req} opacity={0.08 + 0.1 * glow} />
      <circle r={36} fill={C.req} opacity={0.08 + 0.08 * glow} />
      <rect x={-34} y={-26} width={68} height={52} rx={10} fill="#3a2a0c" stroke={C.req} strokeWidth={2.2} />
      {[-12, 0, 12].map((dy) => (
        <g key={dy}>
          <rect x={-24} y={dy - 3.5} width={9} height={7} rx={2} fill={C.gold} />
          <rect x={-11} y={dy - 2.5} width={34} height={5} rx={2.5} fill={C.req} opacity={0.75} />
        </g>
      ))}
    </g>
  );
}

/** TypeSafe: a sealed grey box with a dashed edge. Its inside is never drawn. */
export function ServiceBox({ id, x, y, w, h, o = 1, hum = 0, life = 0, label = 'TypeSafe', size = 40, sub, subO = 0, subColor = '#cbd5e1' }: { id: string; x: number; y: number; w: number; h: number; o?: number; hum?: number; life?: number; label?: string; size?: number; sub?: string[]; subO?: number; subColor?: string }) {
  if (o <= 0.004) return null;
  const pulse = 0.5 + 0.5 * Math.sin(life * 2.4);
  return (
    <g opacity={o}>
      <defs>
        <linearGradient id={`${id}-svc`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#273041" />
          <stop offset="1" stopColor="#141a25" />
        </linearGradient>
        <radialGradient id={`${id}-hum`} cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stopColor={C.svc} stopOpacity="0.35" />
          <stop offset="1" stopColor={C.svc} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} rx={30} fill={C.svc} opacity={0.05 + 0.05 * hum * pulse} />
      <rect x={x + 6} y={y + 12} width={w} height={h} rx={20} fill="#000" opacity={0.3} />
      <rect x={x} y={y} width={w} height={h} rx={20} fill={`url(#${id}-svc)`} />
      {hum > 0.01 && <rect x={x} y={y} width={w} height={h} rx={20} fill={`url(#${id}-hum)`} opacity={hum * (0.5 + 0.5 * pulse)} />}
      <rect x={x} y={y} width={w} height={h} rx={20} fill="none" stroke={C.svc} strokeWidth={2.2} strokeDasharray="12 8" strokeDashoffset={-life * 6} />
      <path d={`M${x + 20} ${y + 1.5}H${x + w - 20}`} stroke="#fff" strokeOpacity={0.14} strokeWidth={1.5} />
      <g transform={`translate(${x + w / 2} ${y + h / 2 - 34})`}>
        <rect x={-15} y={-4} width={30} height={24} rx={5} fill="none" stroke={C.svc} strokeWidth={2.4} />
        <path d="M-9 -4v-7a9 9 0 0 1 18 0v7" fill="none" stroke={C.svc} strokeWidth={2.4} />
      </g>
      <text x={x + w / 2} y={y + h / 2 + 26} textAnchor="middle" fontSize={size} fontWeight={700} fontFamily={UI} fill="#e2e8f0">
        {label}
      </text>
      {sub && subO > 0.01 && (
        <text x={x + w / 2} y={y + h / 2 + 26 + size * 0.9} textAnchor="middle" fontSize={21} fontWeight={550} fontFamily={UI} fill={subColor} opacity={subO}>
          {sub.map((line, i) => (
            <tspan key={line} x={x + w / 2} dy={i === 0 ? 0 : 26}>
              {line}
            </tspan>
          ))}
        </text>
      )}
    </g>
  );
}

/** The red bar that falls across a path when a check fails. */
export function StopBar({ x, y, w, drop, o = 1, text = 'no action executed', size = 26 }: { x: number; y: number; w: number; drop: number; o?: number; text?: string; size?: number }) {
  if (o <= 0.004 || drop <= 0.004) return null;
  const yy = y - (1 - drop) * 60;
  return (
    <g opacity={o * clamp01(drop * 2)}>
      <rect x={x - 8} y={yy - 8} width={w + 16} height={30} rx={12} fill={C.stop} opacity={0.18} />
      <rect x={x} y={yy} width={w} height={14} rx={7} fill={C.stop} />
      {text && (
        <text x={x + w / 2} y={yy + 50} textAnchor="middle" fontSize={size} fontWeight={700} fontFamily={UI} fill={C.stop}>
          {text}
        </text>
      )}
    </g>
  );
}

export function Check({ x, y, s = 1, o = 1, color = C.menu }: { x: number; y: number; s?: number; o?: number; color?: string }) {
  if (o <= 0.004) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <circle r={14} fill={color} opacity={0.18} />
      <path d="M-7 0l5 5l9 -10" fill="none" stroke={color} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
export function Cross({ x, y, s = 1, o = 1, color = C.stop }: { x: number; y: number; s?: number; o?: number; color?: string }) {
  if (o <= 0.004) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <circle r={14} fill={color} opacity={0.18} />
      <path d="M-6 -6l12 12M6 -6l-12 12" fill="none" stroke={color} strokeWidth={3.4} strokeLinecap="round" />
    </g>
  );
}

/** A soft round light behind the hero, so the dark has a centre. */
export function Backlight({ id, x, y, r, color = '#60a5fa', o = 1 }: { id: string; x: number; y: number; r: number; color?: string; o?: number }) {
  return (
    <g opacity={o}>
      <defs>
        <radialGradient id={`${id}-bl`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={color} stopOpacity="0.1" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.75} fill={`url(#${id}-bl)`} />
    </g>
  );
}

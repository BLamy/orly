// Skills From Their Own Runs: the recurring cast. The skill card (off-white paper, purple header), the workspace
// (a dark-slate panel with a title tab), the amber lock, the three mode colours (Baseline grey, Pre skill teal,
// Post skill purple), and the pass / fail dots. Every chapter draws them from here, so each keeps one shape,
// one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------
export const PURPLE = '#6a3f9e'; // the skill card's header, the book's accent
export const PURPLE_LIT = '#b08ae8'; // Post skill on the dark stage
export const PURPLE_DEEP = '#3b2160';
export const TEAL_M = '#2bb3b3'; // Pre skill
export const TEAL_DEEP = '#0f5656';
export const GREY_M = '#9aa0aa'; // Baseline
export const GREY_DEEP = '#454a53';
export const GREEN = '#3cc486'; // a check that passed, "right"
export const GREEN_DEEP = '#13603d';
export const RED = '#f0605a'; // a check that failed, trouble
export const RED_DEEP = '#7a1d1a';
export const AMBER = '#e8a838'; // the lock
export const AMBER_DEEP = '#7a5410';
export const SLATE = '#2f3a4a'; // the workspace
export const SLATE_LIT = '#4a5a70';
export const PAPER = '#f4efe4';
export const PAPER_SHADE = '#d9d0bf';
export const PAPER_INK = '#2b2433';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const HALO = 'var(--bp-bg, #0a0e1a)';

export const MODE = {
  base: { name: 'Baseline', color: GREY_M, deep: GREY_DEEP },
  pre: { name: 'Pre skill', color: TEAL_M, deep: TEAL_DEEP },
  post: { name: 'Post skill', color: PURPLE_LIT, deep: PURPLE_DEEP },
} as const;
export type ModeKey = keyof typeof MODE;

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** progress of item i of n, from one channel running 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp(p * (n + spread) - i, 0, 1);
/** 0 → 1 between a and b */
export const span = (v: number, a: number, b: number): number => clamp((v - a) / (b - a));
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = clamp(u);
  return `#${pa.map((v, k) => Math.round(v + (pb[k] - v) * c).toString(16).padStart(2, '0')).join('')}`;
};
/** a whole-number counter that reaches `to` exactly when u reaches 1 */
export const count = (u: number, to: number): number => Math.round(clamp(u) * to);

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
  italic = false,
  halo = true,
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
  italic?: boolean;
  halo?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      opacity={Math.min(1, opacity)}
      style={halo ? { paintOrder: 'stroke', stroke: HALO, strokeWidth: size * 0.16, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** A rounded pill: "toy, made up", "reported, replotted". Width is estimated from the text. */
export function Tag({
  x,
  y,
  children,
  color = DIM,
  opacity = 1,
  anchor = 'middle',
  size = 22,
  dashed = false,
}: {
  x: number;
  y: number;
  children: string;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  size?: number;
  dashed?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const w = children.length * size * 0.56 + size * 1.2;
  const h = size * 1.55;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect
        x={x0}
        y={y - h / 2}
        width={w}
        height={h}
        rx={h / 2}
        fill={HALO}
        fillOpacity={0.85}
        stroke={color}
        strokeWidth={1.8}
        strokeDasharray={dashed ? '6 5' : undefined}
      />
      <text x={x0 + w / 2} y={y + size * 0.35} fontSize={size} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={color}>
        {children}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Gradients. Each chapter puts <CastDefs id="arxiv-evoclaw-<n>" /> once and passes the same id on.
// ---------------------------------------------------------------------------
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#fbf8f1" />
        <stop offset="1" stopColor={PAPER_SHADE} />
      </linearGradient>
      <linearGradient id={`${id}-head`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8d5fc9" />
        <stop offset="1" stopColor={PURPLE_DEEP} />
      </linearGradient>
      <linearGradient id={`${id}-headbad`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f07a6f" />
        <stop offset="1" stopColor={RED_DEEP} />
      </linearGradient>
      <linearGradient id={`${id}-slate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a4759" />
        <stop offset="1" stopColor="#1c242f" />
      </linearGradient>
      <linearGradient id={`${id}-amber`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#ffd27a" />
        <stop offset="0.5" stopColor={AMBER} />
        <stop offset="1" stopColor={AMBER_DEEP} />
      </linearGradient>
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={PURPLE_LIT} stopOpacity="0.55" />
        <stop offset="0.5" stopColor={PURPLE} stopOpacity="0.18" />
        <stop offset="1" stopColor={PURPLE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowg`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GREEN} stopOpacity="0.45" />
        <stop offset="1" stopColor={GREEN} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glowr`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={RED} stopOpacity="0.5" />
        <stop offset="1" stopColor={RED} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-dotg`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#a6f0c9" />
        <stop offset="0.5" stopColor={GREEN} />
        <stop offset="1" stopColor={GREEN_DEEP} />
      </radialGradient>
      <radialGradient id={`${id}-dotr`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffc0bb" />
        <stop offset="0.5" stopColor={RED} />
        <stop offset="1" stopColor={RED_DEEP} />
      </radialGradient>
      {(['base', 'pre', 'post'] as ModeKey[]).map((k) => (
        <linearGradient key={k} id={`${id}-bar-${k}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mixHex(MODE[k].color, '#ffffff', 0.25)} />
          <stop offset="0.55" stopColor={MODE[k].color} />
          <stop offset="1" stopColor={MODE[k].deep} />
        </linearGradient>
      ))}
    </defs>
  );
}

// ---------------------------------------------------------------------------
// The skill card. Local frame: 300 × 380, centred on (x, y), then scaled by `k`.
// Text that would come out under 20px on the stage is drawn as ink strokes instead.
// ---------------------------------------------------------------------------
export const CARD_W = 300;
export const CARD_H = 380;

export interface CardProps {
  id: string;
  x: number;
  y: number;
  k?: number;
  rot?: number;
  opacity?: number;
  title?: string;
  trigger?: string;
  steps?: string[];
  script?: string;
  /** how much of each part is written, 0..1 (the pen) */
  show?: { title?: number; trigger?: number; steps?: number; script?: number };
  /** highlight a part: 0..1 glow behind it */
  lit?: { title?: number; trigger?: number; steps?: number; script?: number };
  /** 0..1, header goes red */
  bad?: number;
  /** 0..1, a crack runs down the card */
  crack?: number;
  /** blank lines drawn as ruled paper when nothing is written yet */
  ruled?: boolean;
  /** which step line (index) is struck and rewritten in red, and how far */
  edit?: { line: number; u: number; text: string };
  /** font scale for the trigger and steps, so a smaller card stays readable */
  fs?: number;
  children?: ReactNode;
}

export function SkillCard(p: CardProps) {
  const k = p.k ?? 1;
  const op = p.opacity ?? 1;
  if (op <= 0.01 || k <= 0.01) return null;
  const sh = p.show ?? {};
  const lit = p.lit ?? {};
  const W = CARD_W;
  const H = CARD_H;
  const x0 = -W / 2;
  const y0 = -H / 2;
  const head = 64;
  const fs = p.fs ?? 1;
  const titleSize = Math.min(26 * fs, (W - 44) / (0.62 * Math.max(1, (p.title ?? '').length)));
  const trigSize = 20 * fs;
  const stepSize = 21 * fs;
  const stepGap = 46 * Math.max(1, fs * 0.95);
  const readable = (px: number) => px * k >= 20;
  const steps = p.steps ?? [];
  const stepsShown = (sh.steps ?? 0) * steps.length;
  const typed = (s: string, u: number) => s.slice(0, Math.round(clamp(u) * s.length));
  const bad = p.bad ?? 0;
  const crack = p.crack ?? 0;
  const glowRect = (yc: number, h: number, u: number, key: string) =>
    u > 0.01 ? (
      <rect key={key} x={x0 + 10} y={yc - h / 2} width={W - 20} height={h} rx={8} fill={PURPLE_LIT} opacity={0.28 * u} />
    ) : null;

  const lineY = (i: number) => y0 + 196 + i * stepGap;
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${p.rot ?? 0}) scale(${k})`} opacity={Math.min(1, op)}>
      {/* soft shadow and thickness */}
      <rect x={x0 + 10} y={y0 + 14} width={W} height={H} rx={18} fill="#000" opacity={0.35} />
      <rect x={x0 + 3} y={y0 + 5} width={W} height={H} rx={18} fill={PAPER_SHADE} />
      {/* helper script tab, peeking from the right edge */}
      {p.script && (sh.script ?? 0) > 0.01 && (
        <g transform={`translate(${x0 + W - 6 + 70 * smooth(sh.script ?? 0)} ${y0 + H - 92})`}>
          <rect x={-40} y={0} width={150} height={54} rx={10} fill={mixHex('#3a4759', PURPLE, 0.25)} stroke={PURPLE_LIT} strokeWidth={2} />
          {glowRect(27, 50, lit.script ?? 0, 'gs')}
          {readable(22) ? (
            <text x={42} y={35} fontSize={22} fontFamily={MONO} fontWeight={600} fill="#efe6ff" textAnchor="middle">
              {p.script}
            </text>
          ) : (
            <rect x={6} y={24} width={72} height={6} rx={3} fill="#efe6ff" opacity={0.7} />
          )}
        </g>
      )}
      <rect x={x0} y={y0} width={W} height={H} rx={18} fill={`url(#${p.id}-paper)`} />
      {/* header strip */}
      <path
        d={`M${x0} ${y0 + head} V${y0 + 18} Q${x0} ${y0} ${x0 + 18} ${y0} H${x0 + W - 18} Q${x0 + W} ${y0} ${x0 + W} ${y0 + 18} V${y0 + head} Z`}
        fill={`url(#${p.id}-head)`}
      />
      {bad > 0.01 && (
        <path
          d={`M${x0} ${y0 + head} V${y0 + 18} Q${x0} ${y0} ${x0 + 18} ${y0} H${x0 + W - 18} Q${x0 + W} ${y0} ${x0 + W} ${y0 + 18} V${y0 + head} Z`}
          fill={`url(#${p.id}-headbad)`}
          opacity={bad}
        />
      )}
      <rect x={x0} y={y0 + head - 3} width={W} height={3} fill="#ffffff" opacity={0.25} />
      {glowRect(y0 + head / 2, head - 10, lit.title ?? 0, 'gt')}
      {p.title &&
        (readable(titleSize) ? (
          <text x={x0 + 22} y={y0 + 32 + titleSize * 0.38} fontSize={titleSize} fontFamily={MONO} fontWeight={700} fill="#ffffff">
            {typed(p.title, sh.title ?? 0)}
          </text>
        ) : (
          <rect x={x0 + 22} y={y0 + 26} width={(W - 90) * clamp(sh.title ?? 0)} height={12} rx={6} fill="#ffffff" opacity={0.85} />
        ))}
      {/* ruled lines: real marks so a blank card still reads as paper */}
      {p.ruled &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={x0 + 22} x2={x0 + W - 22} y1={y0 + 118 + i * 44} y2={y0 + 118 + i * 44} stroke="#b9ae9a" strokeWidth={1.2} opacity={0.6} />
        ))}
      {glowRect(y0 + 104, 40, lit.trigger ?? 0, 'gtr')}
      {p.trigger &&
        (sh.trigger ?? 0) > 0 &&
        (readable(trigSize) ? (
          <text x={x0 + 22} y={y0 + 111} fontSize={trigSize} fontFamily={MONO} fontStyle="italic" fill="#6b5a86">
            {typed(p.trigger, sh.trigger ?? 0)}
          </text>
        ) : (
          <rect x={x0 + 22} y={y0 + 100} width={(W - 60) * clamp(sh.trigger ?? 0)} height={8} rx={4} fill="#8b7aa6" opacity={0.8} />
        ))}
      {steps.length > 0 && glowRect(lineY(0) + ((steps.length - 1) * stepGap) / 2 - 6, steps.length * stepGap, lit.steps ?? 0, 'gst')}
      {steps.map((s, i) => {
        const u = clamp(stepsShown - i);
        if (u <= 0) return null;
        const y = lineY(i);
        const editing = p.edit && p.edit.line === i ? p.edit.u : 0;
        return (
          <g key={i}>
            {readable(stepSize) ? (
              <text x={x0 + 22} y={y} fontSize={stepSize} fontFamily={MONO} fill={PAPER_INK} opacity={1 - 0.55 * editing}>
                <tspan fontWeight={700} fill={PURPLE}>
                  {i + 1}{' '}
                </tspan>
                {typed(s, u)}
              </text>
            ) : (
              <g>
                <circle cx={x0 + 30} cy={y - 7} r={6} fill={PURPLE} />
                <rect x={x0 + 46} y={y - 12} width={(W - 90) * u * (0.7 + 0.3 * ((i * 37) % 10) / 10)} height={10} rx={5} fill={PAPER_INK} opacity={0.65} />
              </g>
            )}
            {editing > 0.01 && (
              <g>
                <line x1={x0 + 44} x2={x0 + 44 + (W - 70) * clamp(editing * 2)} y1={y - 7} y2={y - 7} stroke={RED} strokeWidth={3} />
                {p.edit && (
                  <text x={x0 + 44} y={y + 26} fontSize={stepSize} fontFamily={MONO} fontWeight={700} fill={RED} opacity={clamp(editing * 2 - 1)}>
                    {p.edit.text}
                  </text>
                )}
              </g>
            )}
          </g>
        );
      })}
      {/* a crack, drawn from the top edge down */}
      {crack > 0.01 && (
        <path
          d={`M${x0 + W * 0.62} ${y0} L${x0 + W * 0.5} ${y0 + H * 0.22} L${x0 + W * 0.66} ${y0 + H * 0.4} L${x0 + W * 0.46} ${y0 + H * 0.62} L${x0 + W * 0.6} ${y0 + H * 0.8} L${x0 + W * 0.5} ${y0 + H}`}
          fill="none"
          stroke={RED_DEEP}
          strokeWidth={5}
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={`${clamp(crack)} 1`}
        />
      )}
      {p.children}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The lock. Centred on (x, y); `clamp` 0 = shackle open above, 1 = shut.
// ---------------------------------------------------------------------------
export function Lock({ id, x, y, s = 1, shut = 1, opacity = 1 }: { id: string; x: number; y: number; s?: number; shut?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const lift = (1 - clamp(shut)) * 18;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={Math.min(1, opacity)}>
      <path d={`M-17 ${-4 - lift} V${-22 - lift} A17 17 0 0 1 17 ${-22 - lift} V${-4 - lift * 0.3}`} fill="none" stroke="#c9ccd3" strokeWidth={8} strokeLinecap="round" />
      <path d={`M-17 ${-4 - lift} V${-22 - lift} A17 17 0 0 1 17 ${-22 - lift}`} fill="none" stroke="#ffffff" strokeWidth={2} opacity={0.5} />
      <rect x={-30} y={-6} width={60} height={50} rx={10} fill={`url(#${id}-amber)`} stroke={AMBER_DEEP} strokeWidth={2} />
      <rect x={-26} y={-3} width={52} height={6} rx={3} fill="#fff3c9" opacity={0.6} />
      <circle cx={0} cy={15} r={6} fill="#3a2706" />
      <rect x={-2.5} y={16} width={5} height={14} rx={2} fill="#3a2706" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The workspace: a rounded slate panel with a title tab. (x, y) is its top-left.
// ---------------------------------------------------------------------------
export function Workspace({
  id,
  x,
  y,
  w,
  h,
  title,
  opacity = 1,
  glow = 0,
  glowColor = PURPLE_LIT,
  dashed = false,
  titleSize = 24,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
  opacity?: number;
  glow?: number;
  glowColor?: string;
  dashed?: boolean;
  titleSize?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const tabW = title ? title.length * titleSize * 0.58 + 30 : 0;
  const tabH = titleSize + 16;
  return (
    <g opacity={Math.min(1, opacity)}>
      {glow > 0.01 && (
        <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={26} fill="none" stroke={glowColor} strokeWidth={6} opacity={0.5 * glow} />
      )}
      {title && (
        <g>
          <path
            d={`M${x + 16} ${y + 2} V${y - tabH + 12} Q${x + 16} ${y - tabH} ${x + 28} ${y - tabH} H${x + 16 + tabW - 12} Q${x + 16 + tabW} ${y - tabH} ${x + 16 + tabW} ${y - tabH + 12} V${y + 2} Z`}
            fill={SLATE_LIT}
          />
          <text x={x + 16 + tabW / 2} y={y - tabH / 2 + titleSize * 0.36 + 1} fontSize={titleSize} fontFamily={UI} fontWeight={650} fill="#e8eef7" textAnchor="middle">
            {title}
          </text>
        </g>
      )}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={20}
        fill={`url(#${id}-slate)`}
        stroke={glow > 0.01 ? mixHex(SLATE_LIT, glowColor.startsWith('#') ? glowColor : PURPLE_LIT, glow) : SLATE_LIT}
        strokeWidth={2}
        strokeDasharray={dashed ? '10 8' : undefined}
      />
      <rect x={x + 10} y={y + 6} width={w - 20} height={3} rx={1.5} fill="#ffffff" opacity={0.08} />
      {children}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Pass / fail dot. `u` 0 = unlit grey seed, 1 = lit.
// ---------------------------------------------------------------------------
export function Dot({ id, x, y, r, pass, u = 1, opacity = 1 }: { id: string; x: number; y: number; r: number; pass: boolean; u?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const lit = clamp(u);
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r} fill="#2a3140" />
      {lit > 0.01 && <circle cx={x} cy={y} r={r * (0.4 + 0.6 * lit)} fill={`url(#${id}-dot${pass ? 'g' : 'r'})`} opacity={lit} />}
    </g>
  );
}

/** A horizontal score bar from (x, y) (left, centre line), `len` px long, `h` thick. */
export function ModeBar({ id, mode, x, y, len, h, opacity = 1, color, glint }: { id: string; mode: ModeKey; x: number; y: number; len: number; h: number; opacity?: number; color?: string; glint?: number }) {
  if (opacity <= 0.01 || len <= 0.2) return null;
  const r = Math.min(h / 2, len / 2, 6);
  // a soft travelling glint, so a bar that has settled still looks lit
  let gl: { x0: number; x1: number } | null = null;
  if (glint !== undefined && len > 30) {
    const c = x + (((glint % 1) + 1) % 1) * (len + 120) - 60;
    const x0 = Math.max(x + 2, c - 24);
    const x1 = Math.min(x + len - 2, c + 24);
    if (x1 > x0) gl = { x0, x1 };
  }
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x} y={y - h / 2} width={len} height={h} rx={r} fill={color ?? `url(#${id}-bar-${mode})`} />
      <rect x={x + 2} y={y - h / 2 + 2} width={Math.max(0, len - 4)} height={Math.max(1, h * 0.18)} rx={r / 2} fill="#ffffff" opacity={0.22} />
      {gl && <rect x={gl.x0} y={y - h / 2 + 1} width={gl.x1 - gl.x0} height={h - 2} rx={r} fill="#ffffff" opacity={0.16} />}
    </g>
  );
}

/** A green tick or a red cross in a disc. */
export function Mark({ x, y, r = 22, ok, u = 1, opacity = 1 }: { x: number; y: number; r?: number; ok: boolean; u?: number; opacity?: number }) {
  if (opacity <= 0.01 || u <= 0.01) return null;
  const c = ok ? GREEN : RED;
  const k = 0.6 + 0.4 * clamp(u);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={Math.min(1, opacity) * clamp(u * 1.5)}>
      <circle r={r} fill={ok ? GREEN_DEEP : RED_DEEP} stroke={c} strokeWidth={3} />
      {ok ? (
        <path d={`M${-r * 0.45} 0 L${-r * 0.1} ${r * 0.35} L${r * 0.5} ${-r * 0.35}`} fill="none" stroke="#ffffff" strokeWidth={r * 0.2} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d={`M${-r * 0.38} ${-r * 0.38} L${r * 0.38} ${r * 0.38} M${r * 0.38} ${-r * 0.38} L${-r * 0.38} ${r * 0.38}`} stroke="#ffffff" strokeWidth={r * 0.2} strokeLinecap="round" />
      )}
    </g>
  );
}

/** A soft round glow, cheap: a radial gradient in a circle. */
export function Glow({ id, x, y, r, opacity = 1, tone = '' }: { id: string; x: number; y: number; r: number; opacity?: number; tone?: '' | 'g' | 'r' }) {
  if (opacity <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-glow${tone})`} opacity={Math.min(1, opacity)} />;
}

/** A horizontal bracket over [x0, x1] at y, ticks pointing down. */
export function Bracket({ x0, x1, y, color = INK, opacity = 1, u = 1, down = true }: { x0: number; x1: number; y: number; color?: string; opacity?: number; u?: number; down?: boolean }) {
  if (opacity <= 0.01 || u <= 0.01) return null;
  const d = down ? 12 : -12;
  const m = (x0 + x1) / 2;
  const hw = ((x1 - x0) / 2) * clamp(u);
  return (
    <path
      d={`M${m - hw} ${y + d} V${y} H${m + hw} V${y + d}`}
      fill="none"
      stroke={color}
      strokeWidth={2.5}
      strokeLinejoin="round"
      opacity={Math.min(1, opacity)}
    />
  );
}

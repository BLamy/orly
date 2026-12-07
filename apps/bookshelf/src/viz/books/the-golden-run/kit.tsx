// Shared visual kit for "The Golden Run". Not a chapter: it exports no scene. Every chapter imports its helpers
// from here so the six scenes read as one film: one palette with fixed meanings, one loop card, one golden tape.
//
// Colour meanings (fixed across the book):
//   GOLD   the golden run, the recording that worked
//   FORK   a fork, a branch, anything that left the recording
//   PASS / FAIL   a check that held / a check that broke
//   IDEA   a proposal that is not built yet (always drawn dashed, always tagged "proposal")
import type { ReactNode } from 'react';
import { colors } from '../../core';
import type { Timeline } from '../../core';

export const GOLD = colors.WARM;
export const FORK = '#38bdf8'; // fixed blue: colors.ACCENT follows the book's accent and falls back to slate
export const PASS = colors.POSITIVE;
export const FAIL = colors.NEGATIVE;
export const IDEA = colors.SECONDARY;
export const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export const clamp01 = (u: number) => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** Sub-progress: 0 before `a`, 1 after `b`, linear between. Lets one channel stagger many elements. */
export const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
/** Smooth 0..1..0 bump, for a pulse that rides one channel. */
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));

/** Seconds a caption takes to say, with a breath: pacing follows the words. */
export const speakSeconds = (text: string) => Math.round((text.split(/\s+/).length / 2.6 + 0.5) * 10) / 10;

/**
 * Captions run one after another; `line()` returns the caption's start time so visual beats can be placed inside
 * the caption they accompany (`c + 0.6`). The player retimes everything through caption starts, so anchoring
 * motion to a caption keeps it in sync with the voice.
 */
export function narrator(tl: Timeline, start = 0.3) {
  let t = start;
  return {
    line(text: string, gap = 0.4) {
      const at = t;
      const dur = speakSeconds(text);
      tl.caption({ at, dur, text });
      t = at + dur + gap;
      return at;
    },
    /** Time the next caption would start (the end of the last one, plus its gap). */
    get now() {
      return t;
    },
  };
}

/** Chapter heading: one bold line and one muted line, top centre. */
export function Heading({ title, sub, opacity = 1 }: { title: string; sub?: string; opacity?: number }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <text x={640} y={54} textAnchor="middle" fill={colors.TEXT} fontSize={24} fontWeight={700}>
        {title}
      </text>
      {sub && (
        <text x={640} y={86} textAnchor="middle" fill={colors.MUTED} fontSize={16}>
          {sub}
        </text>
      )}
    </g>
  );
}

/** A rounded label. `dashed` marks a proposal. Text is centred; width is explicit so layouts stay deterministic. */
export function Chip({
  x,
  y,
  w,
  h = 34,
  text,
  color = colors.MUTED,
  fill = colors.PANEL,
  textColor = colors.TEXT,
  size = 15,
  mono = false,
  dashed = false,
  opacity = 1,
  weight = 500,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  text: string;
  color?: string;
  fill?: string;
  textColor?: string;
  size?: number;
  mono?: boolean;
  dashed?: boolean;
  opacity?: number;
  weight?: number;
}) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx={8}
        fill={fill}
        stroke={color}
        strokeWidth={1.5}
        strokeDasharray={dashed ? '6 5' : undefined}
      />
      <text
        x={x}
        y={y + size * 0.36}
        textAnchor="middle"
        fill={textColor}
        fontSize={size}
        fontWeight={weight}
        fontFamily={mono ? MONO : undefined}
      >
        {text}
      </text>
    </g>
  );
}

/** "in the repo" / "proposal" tag, so every mechanism on screen says whether it exists. */
export function Tag({ x, y, built, opacity = 1 }: { x: number; y: number; built: boolean; opacity?: number }) {
  return (
    <Chip
      x={x}
      y={y}
      w={built ? 112 : 96}
      h={24}
      size={13}
      text={built ? 'in the repo' : 'proposal'}
      color={built ? PASS : IDEA}
      textColor={built ? PASS : IDEA}
      dashed={!built}
      opacity={opacity}
    />
  );
}

// ---- the loop the book builds -------------------------------------------------------------------------------
// The proposal from the plan, as ten lines. Chapters 3 to 6 each light the lines they have just explained.
export const LOOP_LINES = [
  'for each golden run G:',
  '  frontier = last step of G',
  '  loop:',
  '    restore G[frontier]',
  '    expand a search tree from there',
  "    score leaves: same world as G's end?",
  '    score steps: first difference from G',
  '    train on wins + (golden, failing) pairs',
  '    if success rate > τ: frontier -= 1',
  '  keep G in the golden set',
];
export const LOOP_W = 470;
export const LOOP_LINE_H = 27;
export const LOOP_H = LOOP_LINES.length * LOOP_LINE_H + 58;

/**
 * The loop card. `active` lines are lit in gold; `done` lines stay readable; the rest are a whisper.
 * `reveal` (0..1) types the card in line by line; `opacity` fades the whole card.
 */
export function LoopCard({
  x,
  y,
  active = [],
  done = [],
  reveal = 1,
  opacity = 1,
  glow = 1,
}: {
  x: number;
  y: number;
  active?: number[];
  done?: number[];
  reveal?: number;
  opacity?: number;
  /** 0..1 strength of the active highlight, so it can fade in on its beat */
  glow?: number;
}) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={LOOP_W} height={LOOP_H} rx={12} fill={colors.PANEL} stroke={colors.MUTED} strokeWidth={1.2} />
      <text x={x + 18} y={y + 26} fill={colors.MUTED} fontSize={13}>
        the loop this book builds (a proposal)
      </text>
      {LOOP_LINES.map((text, i) => {
        const u = seg(reveal, i / LOOP_LINES.length, (i + 1) / LOOP_LINES.length);
        const isActive = active.includes(i);
        const isDone = done.includes(i);
        const ly = y + 54 + i * LOOP_LINE_H;
        const base = isDone ? 0.85 : 0.45;
        return (
          <g key={i} opacity={u}>
            {isActive && glow > 0 && (
              <rect x={x + 8} y={ly - 18} width={LOOP_W - 16} height={LOOP_LINE_H - 2} rx={5} fill={GOLD} opacity={0.16 * glow} />
            )}
            <text
              x={x + 18}
              y={ly}
              fill={isActive ? GOLD : colors.TEXT}
              opacity={isActive ? lerp(base, 1, glow) : base}
              fontSize={15}
              fontFamily={MONO}
              style={{ whiteSpace: 'pre' }}
            >
              {text}
            </text>
          </g>
        );
      })}
    </g>
  );
}

// ---- the golden tape ----------------------------------------------------------------------------------------
/**
 * The golden run drawn as a tape: a gold bar with step ticks, drawn on left to right by `reveal`.
 * `lane` labels it (page, server). Scenes place forks and playheads on top using `tapeX`.
 */
export const tapeX = (x: number, w: number, u: number) => x + w * u;

export function GoldenTape({
  x,
  y,
  w,
  h = 22,
  ticks = 24,
  reveal = 1,
  opacity = 1,
  lane,
  color = GOLD,
  dimAfter,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  ticks?: number;
  reveal?: number;
  opacity?: number;
  lane?: string;
  color?: string;
  /** 0..1 position after which the tape is dimmed (the part of the recording a fork has left behind) */
  dimAfter?: number;
}) {
  if (opacity <= 0 || reveal <= 0) return null;
  const shown = w * clamp01(reveal);
  const cut = dimAfter == null ? shown : Math.min(shown, w * dimAfter);
  return (
    <g opacity={opacity}>
      {lane && (
        <text x={x - 14} y={y + h / 2 + 5} textAnchor="end" fill={colors.MUTED} fontSize={15}>
          {lane}
        </text>
      )}
      <rect x={x} y={y} width={w} height={h} rx={5} fill={colors.PANEL} stroke={colors.MUTED} strokeWidth={1} opacity={0.6} />
      <rect x={x} y={y} width={cut} height={h} rx={5} fill={color} opacity={0.85} />
      {cut < shown && <rect x={x + cut} y={y} width={shown - cut} height={h} rx={5} fill={color} opacity={0.22} />}
      {Array.from({ length: ticks - 1 }, (_, i) => {
        const tx = x + (w * (i + 1)) / ticks;
        if (tx > x + shown) return null;
        return <line key={i} x1={tx} x2={tx} y1={y + 3} y2={y + h - 3} stroke={colors.BG} strokeWidth={1.5} opacity={0.55} />;
      })}
    </g>
  );
}

/** Group with opacity that skips rendering when invisible (keeps frames light and scrub-safe). */
export function Fade({ u, children }: { u: number; children: ReactNode }) {
  if (u <= 0.001) return null;
  return <g opacity={u}>{children}</g>;
}

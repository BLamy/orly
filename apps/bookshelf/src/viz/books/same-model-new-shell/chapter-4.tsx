// Same Model, New Shell, chapter 4: the frozen crab walks a road away from the workshop where its shell was evolved.
// At each marker, farther from home, bars stand at the paper's scores: Terminal-Bench, held-out tasks, real browser
// tasks across a river from made-up ones, and SWE-bench. Then what the paper can't say, and the shell that still moves.
import type { ReactElement } from 'react';
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BAD,
  Crab,
  DIM,
  Defs,
  GOLD,
  GOOD,
  INK,
  Label,
  Patient,
  ReloadArrow,
  SHELL,
  SHELL_HI,
  ShellCards,
  BASE_KINDS,
  bump,
  clamp,
  lerp,
  smooth,
  span,
} from './cast';
import type { CardState, Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'same-model-new-shell-4';
const OLD = '#93a3b5';
const TEAL = '#2dd4bf';
const VIOLET = '#b9a2ff';
const ORANGE = '#ffa45c';
const SKY = '#8fd3ff';

// ── the world: a road along y = ROAD, markers farther and farther from the workshop ──
const ROAD = 470;
const BASE = 420; // bars stand on this line
const PCT = 3; // px per percent
const WORKSHOP_X = 150;
const M1 = 640; // Terminal-Bench sign
const GATE_X = 1400;
const M2 = 1800; // held-out sign
const RIVER: [number, number] = [2880, 2960];
const M3_NEAR = 2730;
const M3_FAR = 3110;
const M4 = 4190;
const CRAB_END = 3990;
const VIEW1 = { x: 640, y: 330, k: 1 };
const VIEW2 = { x: 2020, y: 330, k: 1 };
const VIEW3 = { x: 3000, y: 330, k: 1 };
const VIEW3B = { x: 3650, y: 330, k: 1 };
const VIEW4 = { x: 4320, y: 330, k: 1 };
// the recap: all four markers, every bar inside the frame with room to spare
const VIEW_ALL = { x: 2700, y: 200, k: 0.265 };
const CLOSE = { x: CRAB_END + 90, y: 400, k: 2.3 };
const CRAB_S = 0.62;

// bars, from the paper's numbers
const B1 = [
  { x: 862, v: 75.5, name: 'original', effort: 'default effort', color: OLD, label: '75.5%', spread: 3.5, w: 120 },
  { x: 1146, v: 83.2, name: 'evolved', effort: 'high effort', color: SHELL, label: '83.2%', spread: 1.2, w: 120 },
];
const PLAIN = { x: 1006, v: 78.0, w: 56 };
const BRACKET_X = 1216;
// the 88 tasks measured both ways, back at Terminal-Bench; nine got worse
const WORSE88 = new Set([5, 17, 23, 38, 44, 52, 61, 70, 83]);
const G88 = { x: 800, y: 150, p: 36 };
const TILE = 9; // px per task on the held-out marker
const HELD = [
  { n: 24, tint: TEAL },
  { n: 25, tint: VIOLET },
  { n: 26, tint: ORANGE },
  { n: 27, tint: SKY },
];
const HELD_X0 = 1990;
const HELD_W = 64;
const HELD_GAP = 30;
const CLAUDE_X = 2390; // the best ready-made agent: Claude Code, 27 of 41
const MERGED_X = 2510;
const B3 = [
  { x: 3400, v: 43.5, name: 'original', color: OLD, label: '43.5%' },
  { x: 3930, v: 93.0, name: 'evolved', color: SHELL, label: '93.0%' },
];
// the shortcut runs, a tally beside the original's bar (runs out of 1,260); the first three vanish, raw edits stay
const TALLY_X = 3560;
const TALLY_K = 0.62; // px per run
const TALLY = [
  { n: 155, after: 0, label: 'reading hidden data' },
  { n: 97, after: 0, label: 'host files' },
  { n: 26, after: 0, label: 'exploits' },
  { n: 15, after: 17, label: 'raw edits' },
];
const B4 = [
  { x: 4440, v: 84.2, name: ['Terminal-Bench', 'harness'], color: SHELL, label: '84.2%' },
  { x: 4660, v: 80.8, name: ['fix-focused', 'reference'], color: OLD, label: '80.8%' },
];

const PARTS = [
  { x: 400, name: 'archive' },
  { x: 640, name: 'merge' },
  { x: 880, name: 'checking habit' },
];
const cardsOf = (n: number): CardState[] => Array.from({ length: n }, (_, i) => ({ kind: i >= 5 ? 'check' : BASE_KINDS[i], p: 1 }));

// a few fixed stars
const STARS: Pt[] = Array.from({ length: 40 }, (_, i) => {
  const a = Math.sin(i * 91.7) * 4375.5;
  const b = Math.sin(i * 17.3) * 9137.1;
  return [(a - Math.floor(a)) * 1280, 40 + (b - Math.floor(b)) * 300];
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', VIEW1, cameraInterp);
  const crabX = tl.channel('crabX', 330);
  const vis1 = tl.channel('vis1', 1);
  const vis2 = tl.channel('vis2', 0);
  const vis3 = tl.channel('vis3', 0);
  const vis4 = tl.channel('vis4', 0);

  // line 0 — the road, the workshop, Terminal-Bench: 75.5 then 83.2
  const world = tl.channel('world', 0);
  const m1 = tl.channel('m1', 0);
  const bar1a = tl.channel('bar1a', 0);
  const bar1b = tl.channel('bar1b', 0);
  tl.tween(world, 1, { at: 0.1, dur: 1.2, ease: ease.enter });
  tl.tween(crabX, 470, { at: voice.on(0, 'scores'), dur: 2.5, ease: ease.move });
  tl.tween(m1, 1, { at: voice.on(0, 'Terminal-Bench'), dur: 0.6, ease: ease.enter });
  tl.tween(bar1a, 1, { at: voice.on(0, '75.5'), dur: 1.0, ease: ease.move });
  tl.tween(bar1b, 1, { at: voice.on(0, '83.2'), dur: 1.0, ease: ease.move });
  const avg5 = tl.channel('avg5', 0);
  const plainBar = tl.channel('plainBar', 0);
  const bracket = tl.channel('bracket', 0);
  tl.tween(avg5, 1, { at: voice.on(0, 'averaged'), dur: 0.5, ease: ease.enter });
  tl.tween(plainBar, 1, { at: voice.on(0, 'high'), dur: 0.8, ease: ease.move });
  tl.tween(bracket, 1, { at: voice.on(0, 'effort#2') + 0.25, dur: 0.6, ease: ease.draw });

  // line 1 — on to tasks held back from the search; a gate shuts behind
  const m2 = tl.channel('m2', 0);
  const gate = tl.channel('gate', 0);
  tl.tween(cam, VIEW2, { at: voice.on(1, 'So') - 0.2, dur: 2.0, ease: ease.move });
  tl.tween(crabX, 1640, { at: voice.on(1, 'So') - 0.2, dur: 2.0, ease: ease.move });
  tl.tween(vis1, 0, { at: voice.on(1, 'So'), dur: 1.0, ease: ease.linear });
  tl.tween(vis2, 1, { at: voice.on(1, 'So') + 0.6, dur: 0.8, ease: ease.linear });
  tl.tween(m2, 1, { at: voice.on(1, 'ran') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(gate, 1, { at: voice.on(1, 'held'), dur: 0.6, ease: ease.pop });

  // line 2 — the specialists' bars, the merged bar one tile above the best ready-made agent
  const held = tl.channel('held', 0);
  const merged = tl.channel('merged', 0);
  const mergedL = tl.channel('mergedL', 0);
  const best = tl.channel('best', 0);
  const oneTile = tl.channel('oneTile', 0);
  const question = tl.channel('question', 0);
  const opusTag = tl.channel('opusTag', 0);
  tl.tween(opusTag, 1, { at: voice.on(2, 'different'), dur: 0.5, ease: ease.enter });
  tl.tween(held, 1, { at: voice.at(2), dur: 1.2, ease: ease.move });
  tl.tween(merged, 1, { at: voice.on(2, 'merged'), dur: 1.0, ease: ease.move });
  tl.tween(mergedL, 1, { at: voice.on(2, '28'), dur: 0.5, ease: ease.enter });
  tl.tween(best, 1, { at: voice.on(2, 'best'), dur: 0.9, ease: ease.move });
  tl.tween(oneTile, 1, { at: voice.on(2, 'thin'), dur: 0.5, ease: ease.enter });
  tl.tween(question, 1, { at: voice.on(2, 'suggestive'), dur: 0.5, ease: ease.pop });

  // line 3 — a river: made-up tasks on the near bank, real ones on the far; the crab crosses
  const m3 = tl.channel('m3', 0);
  const near = tl.channel('near', 0);
  const far = tl.channel('far', 0);
  tl.tween(cam, VIEW3, { at: voice.at(3) - 0.3, dur: 2.0, ease: ease.move });
  tl.tween(crabX, M3_NEAR - 150, { at: voice.at(3) - 0.3, dur: 2.0, ease: ease.move });
  tl.tween(vis2, 0, { at: voice.at(3) - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(vis3, 1, { at: voice.at(3) + 0.5, dur: 0.8, ease: ease.linear });
  tl.tween(m3, 1, { at: voice.on(3, 'browser'), dur: 0.6, ease: ease.enter });
  tl.tween(near, 1, { at: voice.on(3, 'made-up'), dur: 0.5, ease: ease.enter });
  tl.tween(crabX, M3_FAR + 70, { at: voice.on(3, 'faced'), dur: 1.4, ease: ease.move });
  tl.tween(far, 1, { at: voice.on(3, 'real'), dur: 0.5, ease: ease.enter });
  tl.tween(near, 0.35, { at: voice.on(3, 'real') + 0.3, dur: 0.6, ease: ease.linear });

  // line 4 — 43.5 to 93.0; the shortcut runs counted as failures nearly vanish
  const bar3a = tl.channel('bar3a', 0);
  const bar3b = tl.channel('bar3b', 0);
  const bad3 = tl.channel('bad3', 0);
  const vanish = tl.channel('vanish', 0);
  const track3 = tl.channel('track3', 0);
  const bannerMove = tl.channel('bannerMove', 0);
  tl.tween(cam, VIEW3B, { at: voice.at(4) - 0.4, dur: 1.4, ease: ease.move });
  tl.tween(bannerMove, 1, { at: voice.at(4) - 0.4, dur: 1.4, ease: ease.linear });
  tl.tween(bad3, 1, { at: voice.on(4, 'shortcuts'), dur: 1.0, ease: ease.move });
  tl.tween(track3, 1, { at: voice.on(4, 'counted'), dur: 0.6, ease: ease.enter });
  tl.tween(vanish, 1, { at: voice.on(4, 'vanished'), dur: 1.0, ease: ease.move });
  tl.tween(bar3a, 1, { at: voice.on(4, '43.5'), dur: 1.0, ease: ease.move });
  tl.tween(bar3b, 1, { at: voice.on(4, '93'), dur: 1.0, ease: ease.move });

  // line 5 — different ground: SWE-bench Verified; two near-equal bars in a narrow band
  const m4 = tl.channel('m4', 0);
  const bar4a = tl.channel('bar4a', 0);
  const bar4b = tl.channel('bar4b', 0);
  const band = tl.channel('band', 0);
  tl.tween(cam, VIEW4, { at: voice.at(5) - 0.3, dur: 2.0, ease: ease.move });
  tl.tween(crabX, CRAB_END, { at: voice.at(5) - 0.3, dur: 2.0, ease: ease.move });
  tl.tween(vis3, 0, { at: voice.at(5) - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(vis4, 1, { at: voice.at(5) + 0.5, dur: 0.8, ease: ease.linear });
  tl.tween(m4, 1, { at: voice.on(5, '500'), dur: 0.6, ease: ease.enter });
  tl.tween(bar4a, 1, { at: voice.on(5, 'Terminal-Bench'), dur: 1.0, ease: ease.move });
  tl.tween(bar4b, 1, { at: voice.on(5, 'reference'), dur: 1.0, ease: ease.move });
  tl.tween(band, 1, { at: voice.on(5, 'narrow'), dur: 0.6, ease: ease.enter });

  // line 6 — the road fades; close on the crab; three parts, each a question; they blur into one
  const faint = tl.channel('faint', 0);
  const parts = tl.channel('parts', 0);
  const blur = tl.channel('blur', 0);
  const each = tl.channel('each', 0);
  const whichL = tl.channel('whichL', 0);
  const strike = tl.channel('strike', 0);
  tl.tween(faint, 1, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.linear });
  tl.tween(vis4, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(cam, { x: CRAB_END + 10, y: 356, k: 1.8 }, { at: voice.at(6) + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(strike, 1, { at: voice.on(6, 'every'), dur: 0.6, ease: ease.draw });
  tl.tween(whichL, 1, { at: voice.on(6, 'which'), dur: 0.5, ease: ease.enter });
  tl.tween(parts, 1, { at: voice.on(6, 'which'), dur: 0.8, ease: ease.enter });
  tl.tween(blur, 1, { at: voice.on(6, 'whole'), dur: 0.9, ease: ease.move });
  tl.tween(blur, 0, { at: voice.on(6, 'archive') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(each, 1, { at: voice.on(6, 'archive'), dur: 0.3, ease: ease.enter });
  tl.tween(each, 2, { at: voice.on(6, 'merge'), dur: 0.3, ease: ease.enter });
  tl.tween(each, 3, { at: voice.on(6, 'checking'), dur: 0.3, ease: ease.enter });
  tl.tween(each, 4, { at: voice.on(6, 'browser') - 0.3, dur: 0.4, ease: ease.linear });

  // line 7 — mostly yes: the four markers again, plain, from far back; then back to Terminal-Bench, where 9 of 88
  // tasks still got worse. Every word leaves the stage before the camera moves, so nothing is cut at an edge.
  const wins = tl.channel('wins', 0);
  const unseen = tl.channel('unseen', 0);
  const words = tl.channel('words', 1);
  const grid88 = tl.channel('grid88', 0);
  const red9 = tl.channel('red9', 0);
  tl.tween(whichL, 0, { at: voice.at(7) - 0.5, dur: 0.4, ease: ease.linear });
  tl.tween(parts, 0, { at: voice.at(7) - 0.5, dur: 0.4, ease: ease.linear });
  tl.tween(words, 0, { at: voice.on(7, 'yes') - 0.6, dur: 0.4, ease: ease.linear });
  tl.tween(faint, 0, { at: voice.on(7, 'yes'), dur: 0.8, ease: ease.linear });
  tl.tween(vis1, 1, { at: voice.on(7, 'yes'), dur: 1.0, ease: ease.linear });
  tl.tween(vis2, 1, { at: voice.on(7, 'yes'), dur: 1.0, ease: ease.linear });
  tl.tween(vis3, 1, { at: voice.on(7, 'yes'), dur: 1.0, ease: ease.linear });
  tl.tween(vis4, 1, { at: voice.on(7, 'yes'), dur: 1.0, ease: ease.linear });
  tl.tween(cam, VIEW_ALL, { at: voice.on(7, 'yes') - 0.2, dur: 2.0, ease: ease.move });
  tl.tween(wins, 1, { at: voice.on(7, 'rose'), dur: 0.8, ease: ease.enter });
  tl.tween(unseen, 1, { at: voice.on(7, 'unseen'), dur: 0.6, ease: ease.enter });
  tl.tween(wins, 0, { at: voice.on(7, 'But') - 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(unseen, 0, { at: voice.on(7, 'But') - 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(cam, VIEW1, { at: voice.on(7, 'But') - 0.3, dur: 1.3, ease: ease.move });
  tl.tween(vis2, 0, { at: voice.on(7, 'But'), dur: 0.6, ease: ease.linear });
  tl.tween(vis3, 0, { at: voice.on(7, 'But'), dur: 0.6, ease: ease.linear });
  tl.tween(vis4, 0, { at: voice.on(7, 'But'), dur: 0.6, ease: ease.linear });
  tl.tween(grid88, 1, { at: voice.on(7, '9') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(words, 1, { at: voice.on(7, 'Terminal-Bench'), dur: 0.5, ease: ease.linear });
  tl.tween(red9, 1, { at: voice.on(7, '88'), dur: 2.4, ease: ease.linear });

  // line 8 — back to the tag: a dip to the frosted crab, its card reloads and keeps its chip; the shell ripples
  const close = tl.channel('close', 0);
  const reload = tl.channel('reload', 0);
  const motto = tl.channel('motto', 0);
  const ripple = tl.channel('ripple', 0);
  const curtain = tl.channel('curtain', 0);
  const l8 = voice.at(8);
  tl.tween(curtain, 1, { at: l8 - 0.6, dur: 0.4, ease: ease.linear });
  tl.set(cam, CLOSE, l8 - 0.15);
  tl.set(vis1, 0, l8 - 0.15);
  tl.set(grid88, 0, l8 - 0.15);
  tl.tween(curtain, 0, { at: l8 - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(close, 1, { at: l8 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(reload, 1, { at: voice.on(8, 'reloads') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(motto, 1, { at: voice.on(8, 'frozen'), dur: 0.7, ease: ease.enter });
  tl.tween(ripple, 1, { at: voice.on(8, 'still') - 0.1, dur: 0.9, ease: ease.linear });

  return {
    tl, life, cam, crabX, vis1, vis2, vis3, vis4, world, m1, bar1a, bar1b, avg5, plainBar, bracket,
    m2, gate, held, merged, mergedL, best, oneTile, question, opusTag,
    m3, near, far, bar3a, bar3b, bad3, vanish, track3, bannerMove, m4, bar4a, bar4b, band,
    faint, parts, blur, each, whichL, strike, wins, unseen, words, grid88, red9, close, reload, motto, ripple, curtain,
  };
}
const scene = buildScene();

/** a shaded bar standing on the baseline */
function Bar({ x, h, w, color, o = 1, track = 0, glow = 0 }: { x: number; h: number; w: number; color: string; o?: number; track?: number; glow?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      {track > 0.01 && <rect x={x - w / 2} y={BASE - 100 * PCT} width={w} height={100 * PCT} rx={8} fill="none" stroke={INK} strokeOpacity={0.14 * track} strokeWidth={2} />}
      {glow > 0.01 && <rect x={x - w / 2 - 10} y={BASE - h - 10} width={w + 20} height={h + 10} rx={14} fill={color} opacity={0.22 * glow} />}
      {h > 0.5 && (
        <g>
          <rect x={x - w / 2} y={BASE - h} width={w} height={h} rx={Math.min(8, h / 2)} fill={color} />
          <rect x={x - w / 2} y={BASE - h} width={w * 0.38} height={h} rx={Math.min(8, h / 2)} fill="#ffffff" opacity={0.16} />
          <rect x={x + w * 0.22} y={BASE - h} width={w * 0.28} height={h} fill="#000000" opacity={0.12} />
          <rect x={x - w / 2 + 4} y={BASE - h + 2} width={w - 8} height={3} rx={1.5} fill="#ffffff" opacity={0.45} />
        </g>
      )}
    </g>
  );
}

function Sign({ x, text, o, sub, sub2, subO = 1, color = INK, glow = 0, small = 1 }: { x: number; text: string; o: number; sub?: string; sub2?: string; subO?: number; color?: string; glow?: number; small?: number }) {
  if (o <= 0.01) return null;
  const w = Math.max(150, text.length * 16 + 40);
  return (
    <g opacity={o}>
      <rect x={x - 4} y={ROAD - 150} width={8} height={150} fill="#5a4a3a" />
      {small > 0.01 && (
        <g opacity={small}>
          {glow > 0.01 && <rect x={x - w / 2 - 10} y={ROAD - 222} width={w + 20} height={74} rx={14} fill={color} opacity={0.25 * glow} />}
          <rect x={x - w / 2} y={ROAD - 212} width={w} height={54} rx={10} fill="#241d17" stroke={color} strokeWidth={2.5} />
        </g>
      )}
      <Label x={x} y={ROAD - 184} text={text} size={28} color={color} weight={700} o={small} />
      {sub && <Label x={x} y={ROAD - 126} text={sub} size={24} color={SKY} o={small * subO} halo />}
      {sub2 && <Label x={x} y={ROAD - 96} text={sub2} size={24} color={DIM} o={small * subO} halo />}
    </g>
  );
}

function Workshop({ x, s = 1, o = 1 }: { x: number; s?: number; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${ROAD}) scale(${s})`} opacity={o}>
      <circle cx={0} cy={-80} r={120} fill={`url(#${ID}-gglow)`} opacity={0.35} />
      <path d="M -80 0 L -80 -90 L 0 -150 L 80 -90 L 80 0 Z" fill="#2c231c" stroke="#6b5a48" strokeWidth={3} />
      <rect x={-50} y={-80} width={36} height={32} rx={3} fill="#ffd27a" opacity={0.9} />
      <rect x={14} y={-60} width={34} height={60} rx={3} fill="#1a1410" stroke="#6b5a48" strokeWidth={2} />
      {/* a gear: where shells are made */}
      <g transform="translate(0 -112)">
        <circle r={14} fill="none" stroke={SHELL} strokeWidth={5} />
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={-3} y={-21} width={6} height={8} fill={SHELL} transform={`rotate(${i * 45})`} />
        ))}
      </g>
    </g>
  );
}

/** The three parts the paper never tested alone: the archive (a small tree), the merge (two lines joining into one
 * arrow) and the checking habit (a checklist). Drawn in stage units, outside the camera. */
function Part({ kind, x, y, o, lit, struck = 0 }: { kind: number; x: number; y: number; o: number; lit: number; struck?: number }) {
  if (o <= 0.01) return null;
  const c = lit > 0.5 ? GOLD : INK;
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      {lit > 0.01 && <circle r={70} fill={`url(#${ID}-gglow)`} opacity={0.7 * lit} />}
      <circle r={48} fill="#16120f" stroke={c} strokeWidth={3} />
      {kind === 0 && (
        <g stroke={c} strokeWidth={3.5} fill="none" strokeLinecap="round">
          <path d="M 0 26 L 0 4 M 0 4 C 0 -6, -18 -6, -18 -18 M 0 4 C 0 -6, 18 -6, 18 -18 M -18 -18 L -26 -28 M -18 -18 L -10 -28 M 18 -18 L 10 -28 M 18 -18 L 26 -28" />
          {(
            [
              [-26, -28],
              [-10, -28],
              [10, -28],
              [26, -28],
              [0, 4],
            ] as Pt[]
          ).map(([px, py], i) => (
            <circle key={i} cx={px} cy={py} r={4.5} fill={i === 3 ? '#8a8279' : SHELL} stroke="none" />
          ))}
        </g>
      )}
      {kind === 1 && (
        <g stroke={c} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -28 -20 C -8 -20, -8 0, 12 0 M -28 20 C -8 20, -8 0, 12 0 L 26 0 M 16 -9 L 27 0 L 16 9" />
        </g>
      )}
      {kind === 2 && (
        <g>
          <rect x={-22} y={-28} width={44} height={56} rx={6} fill="none" stroke={c} strokeWidth={3} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={-14} y={-18 + i * 15} width={9} height={9} rx={2} fill="none" stroke={c} strokeWidth={2} />
              <line x1={0} y1={-13.5 + i * 15} x2={14} y2={-13.5 + i * 15} stroke={c} strokeWidth={2.5} strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}
      {struck > 0.01 && <line x1={-40} y1={34} x2={-40 + 80 * struck} y2={34 - 68 * struck} stroke={BAD} strokeWidth={7} strokeLinecap="round" />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const L = s.get(scene.life) * voice.duration;
  const camS = s.get(scene.cam);
  const crabX = s.get(scene.crabX);
  const world = s.get(scene.world);
  const faint = s.get(scene.faint);
  const close = s.get(scene.close);
  const roadO = world * (1 - 0.8 * faint);
  // small labels hide when the camera pulls far back
  const small = 1 - span(1 / camS.k, 1.04, 1.3);
  const words = s.get(scene.words);
  const lab = small * words;
  const grid88 = s.get(scene.grid88);
  const red9 = s.get(scene.red9);
  const wins = s.get(scene.wins);
  const unseen = s.get(scene.unseen);
  const crabBob = Math.abs(Math.sin(crabX * 0.05)) * 3;
  const vis1 = s.get(scene.vis1);
  const vis2 = s.get(scene.vis2);
  const vis3 = s.get(scene.vis3);
  const vis4 = s.get(scene.vis4);

  // ── bars ──
  const bar1 = [s.get(scene.bar1a), s.get(scene.bar1b)];
  const bar3 = [s.get(scene.bar3a), s.get(scene.bar3b)];
  const bar4 = [s.get(scene.bar4a), s.get(scene.bar4b)];
  const held = s.get(scene.held);
  const merged = s.get(scene.merged);
  const best = smooth(s.get(scene.best));
  const mergedL = s.get(scene.mergedL);
  const oneTile = s.get(scene.oneTile);
  const question = s.get(scene.question);
  const bad3 = s.get(scene.bad3);
  const vanish = smooth(s.get(scene.vanish));
  const band = s.get(scene.band);
  const track3 = s.get(scene.track3);
  const bannerX = lerp((RIVER[0] + RIVER[1]) / 2, B3[0].x + 60, smooth(s.get(scene.bannerMove)));
  const banks = 1 - s.get(scene.bannerMove) * (1 - s.get(scene.unseen));
  const plainBar = s.get(scene.plainBar);
  const bracket = s.get(scene.bracket);

  const heldBars: ReactElement[] = [];
  const allHeld = [
    ...HELD.map((h, k) => ({ ...h, x: HELD_X0 + k * (HELD_W + HELD_GAP), kind: 'spec', grow: clamp(held * 1.6 - k * 0.2) })),
    { n: 27, tint: OLD, x: CLAUDE_X, kind: 'claude', grow: best },
    { n: 28, tint: SHELL, x: MERGED_X, kind: 'merged', grow: merged },
  ];
  allHeld.forEach((h, k) => {
    const x = h.x;
    if (h.grow <= 0.01) return;
    const isM = h.kind === 'merged';
    const isC = h.kind === 'claude';
    const shown = Math.floor(h.n * smooth(h.grow) + 0.001);
    for (let i = 0; i < shown; i++) {
      const top = i === 27 && isM;
      heldBars.push(
        <rect
          key={`${k}-${i}`}
          x={x - HELD_W / 2}
          y={BASE - (i + 1) * TILE + 1}
          width={HELD_W}
          height={TILE - 2}
          rx={2}
          fill={top && oneTile > 0.01 ? '#fff3d6' : isC ? '#b9c6d6' : GOLD}
          opacity={isM || isC ? 1 : 0.78}
        />,
      );
    }
    heldBars.push(<rect key={`f${k}`} x={x - HELD_W / 2 - 3} y={BASE - shown * TILE - 3} width={HELD_W + 6} height={shown * TILE + 3} rx={5} fill="none" stroke={h.tint} strokeWidth={isM ? 3 : 2} opacity={0.9} />);
    const numO = (isM ? mergedL : span(h.grow, 0.7, 1)) * lab;
    heldBars.push(
      <Label key={`n${k}`} x={x} y={BASE - h.n * TILE - (isM ? 50 : 22)} text={isM ? '28 of 41' : String(h.n)} size={isM ? 40 : 26} weight={isM ? 800 : 600} color={isM ? INK : isC ? '#d5dde7' : DIM} o={numO} />,
    );
    if (isM && oneTile > 0.01) {
      heldBars.push(<rect key="glow" x={x - HELD_W / 2 - 10} y={BASE - 28 * TILE - 8} width={HELD_W + 20} height={TILE + 14} rx={6} fill={GOLD} opacity={0.35 * oneTile} />);
    }
  });

  // the frosted crab, facing down the road
  const crabY = ROAD - 30 - crabBob;
  const g8Card: Pt = [CRAB_END + 175, ROAD - 78];
  const reload = s.get(scene.reload);
  const ripple = s.get(scene.ripple);
  const parts = s.get(scene.parts);
  const blur = smooth(s.get(scene.blur));
  const each = s.get(scene.each);

  return (
    <g>
      <Defs id={ID} />
      <defs>
        <linearGradient id={`${ID}-ground`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a221b" />
          <stop offset="1" stopColor="#120e0b" />
        </linearGradient>
        <linearGradient id={`${ID}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b6d93" />
          <stop offset="1" stopColor="#0f2a3d" />
        </linearGradient>
      </defs>
      {/* stars: a slow drift, the night above the road */}
      {STARS.map(([x, y], i) => (
        <circle key={i} cx={(x + L * 3) % 1280} cy={y} r={1 + (i % 3) * 0.5} fill="#fff" opacity={(0.15 + 0.1 * Math.sin(L * 0.8 + i)) * world} />
      ))}
      <Camera {...camS}>
        {/* ground and road */}
        <g opacity={roadO}>
          <rect x={-1500} y={ROAD} width={8000} height={600} fill={`url(#${ID}-ground)`} />
          <rect x={-1500} y={ROAD - 8} width={RIVER[0] + 1500} height={30} fill="#3a3028" />
          <rect x={RIVER[1]} y={ROAD - 8} width={4200} height={30} fill="#3a3028" />
          {Array.from({ length: 110 }, (_, i) => {
            const x = -200 + i * 60;
            if (x > RIVER[0] - 40 && x < RIVER[1]) return null;
            return <rect key={i} x={x} y={ROAD + 5} width={28} height={4} rx={2} fill="#7a6a58" opacity={0.6} />;
          })}
          {/* the river */}
          <rect x={RIVER[0]} y={ROAD - 8} width={RIVER[1] - RIVER[0]} height={140} fill={`url(#${ID}-water)`} />
          {[0, 1, 2].map((k) => (
            <path key={k} d={`M ${RIVER[0] + 8} ${ROAD + 20 + k * 30 + Math.sin(L * 1.5 + k) * 3} q 18 -8 36 0 t 36 0`} stroke="#8fd3ff" strokeWidth={2} fill="none" opacity={0.5} />
          ))}
          <rect x={RIVER[0] - 10} y={ROAD - 10} width={RIVER[1] - RIVER[0] + 20} height={8} rx={2} fill="#6b5a48" />
          {/* the workshop where the harness was evolved */}
          <Workshop x={WORKSHOP_X} />
          <Label x={WORKSHOP_X} y={ROAD + 46} text="workshop" size={26} color={DIM} o={lab * vis1} />
          {/* the gate behind the held-out marker */}
          {s.get(scene.gate) > 0.01 && (
            <g transform={`translate(${GATE_X} ${ROAD})`} opacity={clamp(s.get(scene.gate) * 2)}>
              <rect x={-6} y={-130} width={12} height={130} fill="#6b5a48" />
              <rect x={-6 + 0} y={-130} width={12} height={130} fill="#6b5a48" transform="translate(90 0)" />
              <g transform={`rotate(${lerp(-80, 0, smooth(s.get(scene.gate)))} 0 -100)`}>
                <rect x={0} y={-108} width={96} height={14} rx={4} fill="#c9a86a" />
                <rect x={0} y={-74} width={96} height={14} rx={4} fill="#c9a86a" />
              </g>
            </g>
          )}
        </g>

        {/* ── marker 1: Terminal-Bench ── */}
        {vis1 > 0.01 && <g opacity={(1 - 0.75 * faint) * world * vis1}>
          <Sign x={M1} text="Terminal-Bench" sub="frozen GPT-5.5" o={s.get(scene.m1)} glow={0} small={lab} />
          <g opacity={1 - grid88}>
            {B1.map((b, k) => {
              const h = b.v * PCT * smooth(bar1[k]);
              const wO = span(bar1[k], 0.8, 1);
              return (
                <g key={b.name}>
                  <Bar x={b.x} h={h} w={b.w} color={b.color} o={bar1[k] > 0.01 ? 1 : 0} track={bar1[k] * words} glow={k === 1 ? wins : 0} />
                  {wO > 0.01 && (
                    // the spread over five runs: a thin whisker, no numerals
                    <g opacity={wO} stroke={INK} strokeWidth={3} strokeLinecap="round">
                      <line x1={b.x} y1={BASE - (b.v + b.spread) * PCT} x2={b.x} y2={BASE - (b.v - b.spread) * PCT} />
                      <line x1={b.x - 12} y1={BASE - (b.v + b.spread) * PCT} x2={b.x + 12} y2={BASE - (b.v + b.spread) * PCT} />
                      <line x1={b.x - 12} y1={BASE - (b.v - b.spread) * PCT} x2={b.x + 12} y2={BASE - (b.v - b.spread) * PCT} />
                    </g>
                  )}
                  <Label x={b.x} y={BASE - (b.v + b.spread) * PCT - 36} text={b.label} size={48} weight={800} color={k ? INK : DIM} o={span(bar1[k], 0.6, 1) * words} />
                  <Label x={b.x} y={BASE + 22} text={b.name} size={24} color={k ? SHELL_HI : DIM} o={span(bar1[k], 0.3, 0.8) * lab} halo />
                  <Label x={b.x} y={BASE + 50} text={b.effort} size={20} color={DIM} o={span(bar1[k], 0.3, 0.8) * lab} halo />
                </g>
              );
            })}
            {/* the plain harness at higher effort, thinner: the fair comparison */}
            <Bar x={PLAIN.x} h={PLAIN.v * PCT * smooth(plainBar)} w={PLAIN.w} color="#c9b89a" o={plainBar > 0.01 ? 1 : 0} />
            <Label x={PLAIN.x} y={BASE - PLAIN.v * PCT - 26} text="78.0%" size={32} weight={800} color="#e3d3b4" o={span(plainBar, 0.6, 1) * words} />
            <Label x={PLAIN.x} y={BASE + 22} text="plain harness" size={20} color="#e3d3b4" o={span(plainBar, 0.3, 0.8) * lab} halo />
            <Label x={PLAIN.x} y={BASE + 50} text="higher effort" size={20} color={DIM} o={span(plainBar, 0.3, 0.8) * lab} halo />
            {bracket > 0.01 && (
              // the gap the harness alone accounts for: from the plain harness's 78.0 up to 83.2
              <g opacity={words} stroke={GOLD} strokeWidth={3} fill="none" strokeLinecap="round">
                <line x1={PLAIN.x + PLAIN.w / 2 + 4} y1={BASE - PLAIN.v * PCT} x2={lerp(PLAIN.x + PLAIN.w / 2 + 4, BRACKET_X + 4, bracket)} y2={BASE - PLAIN.v * PCT} strokeDasharray="6 6" opacity={0.7} />
                <path d={`M ${BRACKET_X} ${BASE - PLAIN.v * PCT} L ${BRACKET_X + 12} ${BASE - PLAIN.v * PCT} L ${BRACKET_X + 12} ${lerp(BASE - PLAIN.v * PCT, BASE - 83.2 * PCT, bracket)} L ${BRACKET_X} ${lerp(BASE - PLAIN.v * PCT, BASE - 83.2 * PCT, bracket)}`} />
              </g>
            )}
            <Label x={PLAIN.x} y={70} text="average of 5 runs" size={22} color={DIM} italic weight={500} o={s.get(scene.avg5) * lab} />
          </g>
          {/* back here at the end: the 88 tasks measured both ways; nine got worse */}
          {grid88 > 0.01 &&
            Array.from({ length: 88 }, (_, i) => {
              const x = G88.x + (i % 11) * G88.p;
              const y = G88.y + Math.floor(i / 11) * G88.p;
              const u = clamp(grid88 * 2.2 - ((i % 11) + Math.floor(i / 11)) / 17);
              if (u <= 0.01) return null;
              const bad = WORSE88.has(i);
              const pulse = bad && red9 > 0.01 ? 0.5 + 0.5 * Math.cos(red9 * Math.PI * 6) : 1;
              return (
                <g key={i} opacity={u}>
                  {bad && red9 > 0.01 && <circle cx={x} cy={y} r={30} fill={`url(#${ID}-badglow)`} opacity={(1 - pulse) * 0.9 + 0.2} />}
                  <rect x={x - 14} y={y - 14} width={28} height={28} rx={6} fill={bad && red9 > 0.01 ? BAD : '#6d6760'} opacity={bad ? 1 : 0.85} />
                </g>
              );
            })}
          <Label x={G88.x + 5 * G88.p} y={G88.y - 52} text="9 of 88 got worse" size={36} weight={800} color={BAD} o={span(red9, 0, 0.2)} />
        </g>}

        {/* ── marker 2: held-out tasks ── */}
        {vis2 > 0.01 && <g opacity={(1 - 0.75 * faint) * world * vis2}>
          <Sign x={M2} text="held-out tasks" sub="Opus 4.8, a different model" subO={s.get(scene.opusTag)} o={s.get(scene.m2)} glow={unseen} color={unseen > 0.5 ? GOLD : INK} small={lab} />
          {heldBars}
          <Label x={MERGED_X + HELD_W / 2 + 30} y={BASE - 27 * TILE + 4} text="?" size={52} weight={800} color={GOLD} o={question * words} />
          <Label x={HELD_X0 + 1.5 * (HELD_W + HELD_GAP)} y={BASE + 24} text="specialists" size={24} color={DIM} o={span(held, 0.5, 1) * lab} halo />
          <Label x={CLAUDE_X} y={BASE + 24} text="Claude Code" size={22} color="#d5dde7" o={best * lab} halo />
          <Label x={MERGED_X} y={BASE + 24} text="merged" size={24} color={SHELL_HI} o={merged * lab} halo />
          {wins > 0.01 && <rect x={MERGED_X - HELD_W / 2 - 12} y={BASE - 28 * TILE - 12} width={HELD_W + 24} height={28 * TILE + 12} rx={10} fill={GOLD} opacity={0.18 * wins} />}
        </g>}

        {/* ── marker 3: the browser test, across the river ── */}
        {vis3 > 0.01 && <g opacity={(1 - 0.75 * faint) * world * vis3}>
          {s.get(scene.near) > 0.01 && <ellipse cx={M3_NEAR} cy={ROAD} rx={120} ry={22} fill={GOLD} opacity={0.18 * s.get(scene.near)} />}
          {s.get(scene.far) > 0.01 && <ellipse cx={M3_FAR + 40} cy={ROAD} rx={140} ry={24} fill={GOOD} opacity={0.18 * s.get(scene.far)} />}
          <Label x={bannerX} y={96 - 34 * smooth(s.get(scene.bannerMove))} text="browser tasks" size={34} weight={800} o={s.get(scene.m3) * lab} />
          <Label x={bannerX} y={134 - 34 * smooth(s.get(scene.bannerMove))} text="GPT-5.5" size={24} color={SKY} o={s.get(scene.m3) * lab} />
          <Sign x={M3_NEAR} text="300 made-up tasks" o={s.get(scene.m3) * banks} glow={s.get(scene.near)} color={s.get(scene.near) > 0.5 ? GOLD : INK} small={lab} />
          <Sign x={M3_FAR} text="1,260 real tasks" o={s.get(scene.m3) * banks} glow={Math.max(s.get(scene.far), unseen)} color={s.get(scene.far) > 0.5 ? GOOD : INK} small={lab} />
          {/* the shortcut runs: a red tally beside the original's bar, in groups; three of them drain away */}
          {bad3 > 0.01 &&
            (() => {
              let y = BASE;
              let ly = BASE + 40;
              return TALLY.map((t, i) => {
                const n = lerp(t.n, t.after, vanish) * smooth(clamp(bad3 * 1.6 - i * 0.2));
                const h = n * TALLY_K;
                const y1 = y - h;
                const mid = y - h / 2;
                y = y1 - (h > 0.5 ? 4 : 0);
                const lo = i < 3 ? 1 - span(vanish, 0.3, 0.8) : 1;
                const labelY = Math.min(mid, ly - 30 * clamp(lo * 3 - 1));
                if (lo > 0.34) ly = labelY;
                return (
                  <g key={i}>
                    {h > 0.5 && <rect x={TALLY_X - 26} y={y1} width={52} height={h} rx={4} fill={BAD} opacity={i === 3 ? 0.65 : 0.9} />}
                    {h > 0.5 && Array.from({ length: Math.floor(h / 12) }, (_, j) => <line key={j} x1={TALLY_X - 20} y1={y1 + 6 + j * 12} x2={TALLY_X + 20} y2={y1 + 6 + j * 12} stroke="#3a0d0a" strokeWidth={2} opacity={0.5} />)}
                    <Label x={TALLY_X + 42} y={labelY} text={t.label} size={24} anchor="start" color={BAD} o={lo * clamp(bad3 * 2 - i * 0.3) * lab} halo />
                  </g>
                );
              });
            })()}
          <Label x={TALLY_X} y={BASE + 24} text="shortcut runs" size={22} color={BAD} o={bad3 * lab} halo />
          <Label x={(B3[0].x + TALLY_X) / 2} y={BASE + 54} text="shortcut runs count as failed" size={21} color={DIM} italic weight={500} o={track3 * lab} halo />
          {B3.map((b, k) => {
            const h = b.v * PCT * smooth(bar3[k]);
            const shown = Math.max(bar3[k], k === 0 ? track3 : 0);
            return (
              <g key={b.name}>
                <Bar x={b.x} h={h} w={120} color={b.color} o={shown > 0.01 ? 1 : 0} track={shown * words} glow={k === 1 ? wins : 0} />
                <Label x={b.x} y={BASE - b.v * PCT - 40} text={b.label} size={48} weight={800} color={k ? INK : DIM} o={span(bar3[k], 0.6, 1) * words} />
                <Label x={b.x} y={BASE + 24} text={b.name} size={24} color={k ? SHELL_HI : DIM} o={span(shown, 0.3, 0.8) * lab} halo />
              </g>
            );
          })}
        </g>}

        {/* ── marker 4: SWE-bench Verified, on different ground ── */}
        {vis4 > 0.01 && <g opacity={(1 - 0.75 * faint) * world * vis4}>
          <Sign x={M4} text="SWE-bench Verified" sub="Opus 4.8" sub2="500 software fixes" o={s.get(scene.m4)} glow={unseen} color={unseen > 0.5 ? GOLD : INK} small={lab} />
          {band > 0.01 && (
            <g opacity={band}>
              <rect x={B4[0].x - 90} y={BASE - 84.2 * PCT} width={B4[1].x - B4[0].x + 180} height={(84.2 - 80.8) * PCT} fill={INK} opacity={0.22} />
              <Label x={B4[1].x + 100} y={BASE - 82.5 * PCT} text="narrow band" size={24} anchor="start" color={INK} o={lab} />
            </g>
          )}
          {B4.map((b, k) => (
            <g key={b.label}>
              <Bar x={b.x} h={b.v * PCT * smooth(bar4[k])} w={120} color={b.color} o={bar4[k] > 0.01 ? 1 : 0} track={bar4[k] * words} />
              <Label x={b.x} y={BASE - b.v * PCT - 44} text={b.label} size={48} weight={800} color={k ? DIM : INK} o={span(bar4[k], 0.6, 1) * words} />
              <Label x={b.x} y={BASE + 24} text={b.name[0]} size={22} color={k ? DIM : SHELL_HI} o={span(bar4[k], 0.3, 0.8) * lab} halo />
              <Label x={b.x} y={BASE + 50} text={b.name[1]} size={22} color={k ? DIM : SHELL_HI} o={span(bar4[k], 0.3, 0.8) * lab} halo />
            </g>
          ))}
        </g>}

        {/* the patient card beside the crab at the end */}
        {close > 0.01 && (
          <g>
            <Patient id={ID} x={g8Card[0]} y={g8Card[1]} s={0.36} o={close} chip={1} chipGlow={span(reload, 0.75, 1)} />
            {reload > 0.01 && reload < 0.99 && (
              <g>
                <rect x={g8Card[0] - 54} y={g8Card[1] - 68} width={108} height={136} rx={8} fill="#ffffff" opacity={0.35 * bump(span(reload, 0.05, 0.4))} />
                <rect x={g8Card[0] - 54} y={g8Card[1] - 68 + reload * 126} width={108} height={8} fill="#ffffff" opacity={0.7 * bump(reload)} />
                <ReloadArrow x={g8Card[0]} y={g8Card[1] - 14} r={30} w={6} rot={reload * 420} o={Math.min(1, bump(reload) * 1.6)} color="#2f7fc0" />
              </g>
            )}
          </g>
        )}

        {/* the crab, frosted, in its evolved shell */}
        <g opacity={world} transform={`translate(${crabX} 0) scale(-1 1) translate(${-crabX} 0)`}>
          <g transform={`translate(${crabX} ${crabY}) scale(${CRAB_S})`}>
            <ShellCards id={ID} cards={cardsOf(9)} ripple={ripple * Math.PI * 4} rippleAmp={bump(ripple)} glow={0.25 * bump(ripple)} />
          </g>
          <Crab id={ID} x={crabX} y={crabY} s={CRAB_S} frost={1} life={L} />
        </g>

      </Camera>

      {/* the far workshop, small, behind the crab at the end */}
      {close > 0.01 && (
        <g opacity={close * 0.8}>
          <Workshop x={110} s={0.32} />
        </g>
      )}
      {/* the three parts that were never tested alone, over the shell */}
      {parts > 0.01 &&
        PARTS.map((pt, k) => {
          const x = lerp(pt.x, 640, blur * 0.8);
          const lit = Math.round(each) === k + 1 ? 1 : 0;
          return (
            <g key={k}>
              <Part kind={k} x={x} y={160} o={parts * (1 - 0.4 * blur)} lit={lit} struck={k === 1 ? s.get(scene.strike) : 0} />
              <Label x={x} y={236} text={pt.name} size={28} color={lit ? GOLD : INK} o={parts * (1 - clamp(blur * 4)) * (each >= k + 0.6 ? 1 : 0)} />
            </g>
          );
        })}
      <Label x={640} y={82} text="which part did it?" size={36} weight={700} o={s.get(scene.whichL)} />
      <Label x={640} y={272} text="every merge reverted" size={24} color={BAD} o={s.get(scene.strike) * parts} />
      {s.get(scene.curtain) > 0.01 && <rect x={0} y={0} width={1280} height={720} fill="#0b0a09" opacity={s.get(scene.curtain)} />}
      <Label x={640} y={82} text="A frozen model isn't a fixed agent." size={38} weight={700} o={s.get(scene.motto)} />
    </g>
  );
}
export const vizScene = () => scene;

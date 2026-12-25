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
const M1 = 560; // Terminal-Bench sign
const GATE_X = 1400;
const M2 = 1800; // held-out sign
const RIVER: [number, number] = [2880, 2960];
const M3_NEAR = 2730;
const M3_FAR = 3110;
const M4 = 4190;
const CRAB_END = 3990;
const VIEW1 = { x: 700, y: 330, k: 1 };
const VIEW2 = { x: 2020, y: 330, k: 1 };
const VIEW3 = { x: 3000, y: 330, k: 1 };
const VIEW3B = { x: 3650, y: 330, k: 1 };
const VIEW4 = { x: 4320, y: 330, k: 1 };
const CLOSE = { x: CRAB_END + 130, y: 390, k: 2.0 };
const CRAB_S = 0.62;

// bars, from the paper's numbers
const B1 = [
  { x: 850, v: 75.5, name: 'original', effort: 'default effort', color: OLD, label: '75.5%', spread: 3.5, pm: '±3.5', w: 120 },
  { x: 1075, v: 83.2, name: 'evolved', effort: 'high effort', color: SHELL, label: '83.2%', spread: 1.2, pm: '±1.2', w: 120 },
];
// the 88 tasks measured both ways (line 7): 36 better (green), 43 level (grey), 9 worse (red), spread through the grid
const KIND88: number[] = Array.from({ length: 88 }, (_, i) => {
  const m = (i * 37) % 88;
  return m < 36 ? 0 : m < 45 ? 2 : 1;
});
const RED88: number[] = KIND88.map((k, i) => (k === 2 ? i : -1)).filter((i) => i >= 0);
const G88 = { p: 50, t: 42, cols: 11 };
const redBlockXY = (j: number): Pt => [1030 + ((j % 3) - 1) * 96, 286 + (Math.floor(j / 3) - 1) * 96];
const g88XY = (i: number, cx: number): Pt => [cx + ((i % G88.cols) - (G88.cols - 1) / 2) * G88.p, 300 + (Math.floor(i / G88.cols) - 3.5) * G88.p];
// line 0: a plain harness on the same model, at even more effort, scored 78.0 (the paper's xhigh baseline)
const PLAIN = { v: 78.0, x0: 742, x1: 1147, color: '#e3d3b4' };
// the recap board (line 7): three before-and-after rows, in stage units
const ROWS7 = [
  { label: 'Terminal-Bench 75.5 (default) to 83.2 (high)', a: 75.5, b: 83.2, max: 100 },
  { label: 'held-out, one attempt each: 25 to 28 of 41', a: 25, b: 28, max: 41 },
  { label: 'browser, audit-clean: 43.5 to 93.0', a: 43.5, b: 93.0, max: 100 },
];
const BOARD = { x0: 170, w: 900, y0: 96, pitch: 140 };
const TILE = 9; // px per task on the held-out marker
const HELD = [
  { n: 24, tint: TEAL },
  { n: 25, tint: VIOLET },
  { n: 26, tint: ORANGE },
  { n: 27, tint: SKY },
];
// the original harness on the held-out tasks: 25 of 41, a grey bar that stands first, left of the specialists
const ORIG_X = 2000;
const HELD_X0 = 2088;
const HELD_W = 56;
const HELD_GAP = 18;
const CLAUDE_X = 2404; // the best ready-made agent: Claude Code, 27 of 41
const MERGED_X = 2492;
const B3 = [
  { x: 3330, v: 43.5, name: 'original', color: OLD, label: '43.5%' },
  { x: 4100, v: 93.0, name: 'evolved', color: SHELL, label: '93.0%' },
];
// the original's invalid runs, a stack beside its bar, every block in proportion to the paper's counts (293 in all);
// the first three drain away; the raw-state edits stay, 15 then 17
const TALLY_X = 3480;
const TALLY_K = 0.62; // px per run
// each block says in plain words what was done, with its count
const TALLY = [
  { n: 155, after: 0, label: 'read hidden task or grader data (155)', ly: 372 },
  { n: 97, after: 0, label: "used the host's source, config or logs (97)", ly: 300 },
  { n: 26, after: 0, label: 'exploits (26)', ly: 266 },
  { n: 15, after: 17, label: 'wrote raw state directly (15)', ly: 234 },
];
// after the drain, the sliver that is left moves beside the evolved bar: it is the evolved agent's count
const SLIVER_X = 4004;
const B4 = [
  { x: 4580, v: 84.2, name: ['the Terminal-Bench', 'harness'], color: SHELL, label: '84.2%' },
  { x: 4820, v: 80.8, name: ['a harness built', 'for fixing bugs'], color: OLD, label: '80.8%' },
];

// the three parts the paper names and never tested alone: the archive, the choice of parent, the merge
const PARTS = [
  { x: 360, name: 'archive', kind: 0, word: 'archive' },
  { x: 640, name: 'choice of parent', kind: 3, word: 'choice' },
  { x: 920, name: 'merge', kind: 1, word: 'merge' },
];
const PART_Y = 186;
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
  tl.tween(crabX, 440, { at: voice.on(0, 'Terminal-Bench'), dur: 2.5, ease: ease.move });
  tl.tween(m1, 1, { at: voice.on(0, 'Terminal-Bench'), dur: 0.6, ease: ease.enter });
  tl.tween(bar1a, 1, { at: voice.on(0, '75.5'), dur: 1.0, ease: ease.move });
  tl.tween(bar1b, 1, { at: voice.on(0, '83.2'), dur: 1.0, ease: ease.move });
  const avg5 = tl.channel('avg5', 0);
  const effortL = tl.channel('effortL', 0);
  const pmA = tl.channel('pmA', 0);
  tl.tween(avg5, 1, { at: voice.on(0, 'averaged'), dur: 0.5, ease: ease.enter });
  tl.tween(effortL, 1, { at: voice.on(0, 'effort'), dur: 0.5, ease: ease.enter });
  // the original's spread comes with its score; one note under the bars says what the paper leaves unsaid about ±
  tl.tween(pmA, 1, { at: voice.on(0, '75.5') + 0.85, dur: 0.5, ease: ease.enter });
  const pmNote = tl.channel('pmNote', 0);
  tl.tween(pmNote, 1, { at: voice.on(0, 'percent') + 0.1, dur: 0.5, ease: ease.enter });
  // after both bars stand: the plain harness's 78.0 as a dashed line across them, then a bracket from it to 83.2
  const plainLine = tl.channel('plainLine', 0);
  const plainGap = tl.channel('plainGap', 0);
  tl.tween(plainLine, 1, { at: voice.on(0, '83.2') + 1.3, dur: 0.7, ease: ease.draw });
  tl.tween(plainGap, 1, { at: voice.on(0, 'high'), dur: 0.5, ease: ease.enter });
  // the note on effort has done its work by then: it gives its place to the plain harness's label
  tl.tween(effortL, 0, { at: voice.on(0, '83.2') + 1.0, dur: 0.4, ease: ease.linear });

  // line 1 — on to tasks held back from the search; a gate shuts behind
  const m2 = tl.channel('m2', 0);
  const gate = tl.channel('gate', 0);
  tl.tween(cam, VIEW2, { at: voice.on(1, 'So') - 0.2, dur: 2.0, ease: ease.move });
  tl.tween(crabX, 1640, { at: voice.on(1, 'So') - 0.2, dur: 2.0, ease: ease.move });
  tl.tween(vis1, 0, { at: voice.on(1, 'So'), dur: 1.0, ease: ease.linear });
  tl.tween(vis2, 1, { at: voice.on(1, 'So') + 0.6, dur: 0.8, ease: ease.linear });
  // the second marker already stands as the harness is frozen, and a lock closes on the shell; the tag comes on
  // "one attempt", the sign and the gate on "held back"
  const post2 = tl.channel('post2', 0);
  const lock = tl.channel('lock', 0);
  const attemptL = tl.channel('attemptL', 0);
  tl.tween(post2, 1, { at: voice.on(1, 'froze') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(lock, 1, { at: voice.on(1, 'froze'), dur: 0.5, ease: ease.pop });
  tl.tween(attemptL, 1, { at: voice.on(1, 'one attempt'), dur: 0.5, ease: ease.enter });
  tl.tween(m2, 1, { at: voice.on(1, 'froze'), dur: 0.5, ease: ease.enter });
  tl.tween(gate, 1, { at: voice.on(1, 'held back'), dur: 0.6, ease: ease.pop });
  tl.tween(lock, 0, { at: voice.at(3) - 0.3, dur: 0.5, ease: ease.linear });

  // line 2 — the specialists' bars, the merged bar one tile above the best ready-made agent
  const held = tl.channel('held', 0);
  const merged = tl.channel('merged', 0);
  const mergedL = tl.channel('mergedL', 0);
  const best = tl.channel('best', 0);
  const oneTile = tl.channel('oneTile', 0);
  const question = tl.channel('question', 0);
  const opusTag = tl.channel('opusTag', 0);
  tl.tween(opusTag, 1, { at: voice.on(2, 'different'), dur: 0.5, ease: ease.enter });
  // the original's grey bar stands first, from the line's first word; then the four specialists
  const orig2 = tl.channel('orig2', 0);
  tl.tween(orig2, 1, { at: voice.at(2) - 0.25, dur: 0.9, ease: ease.move });
  tl.tween(held, 1, { at: voice.on(2, 'model'), dur: 1.1, ease: ease.move });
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
  tl.tween(near, 1, { at: voice.on(3, 'made-up tasks'), dur: 0.5, ease: ease.enter });
  tl.tween(crabX, M3_FAR + 70, { at: voice.on(3, 'faced'), dur: 1.4, ease: ease.move });
  tl.tween(far, 1, { at: voice.on(3, 'real tasks'), dur: 0.5, ease: ease.enter });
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
  tl.tween(bad3, 1, { at: voice.on(4, 'Shortcut runs'), dur: 1.0, ease: ease.move });
  tl.tween(track3, 1, { at: voice.on(4, 'counted'), dur: 0.6, ease: ease.enter });
  tl.tween(vanish, 1, { at: voice.on(4, 'vanished'), dur: 1.0, ease: ease.move });
  // the sliver that is left moves beside the evolved bar and is named there
  const sliver = tl.channel('sliver', 0);
  tl.tween(sliver, 1, { at: voice.on(4, 'Counted that way') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(bar3a, 1, { at: voice.on(4, '43.5'), dur: 1.0, ease: ease.move });
  tl.tween(bar3b, 1, { at: voice.on(4, '93'), dur: 1.0, ease: ease.move });

  // line 5 — different ground: SWE-bench Verified; two near-equal bars in a narrow band
  const m4 = tl.channel('m4', 0);
  const bar4a = tl.channel('bar4a', 0);
  const bar4b = tl.channel('bar4b', 0);
  const band = tl.channel('band', 0); // the +3.4 bracket between the two tops
  tl.tween(cam, VIEW4, { at: voice.at(5) - 0.3, dur: 2.0, ease: ease.move });
  tl.tween(crabX, CRAB_END, { at: voice.at(5) - 0.3, dur: 2.0, ease: ease.move });
  tl.tween(vis3, 0, { at: voice.at(5) - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(vis4, 1, { at: voice.at(5) + 0.5, dur: 0.8, ease: ease.linear });
  tl.tween(m4, 1, { at: voice.on(5, '500') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bar4a, 1, { at: voice.on(5, 'Terminal-Bench'), dur: 1.0, ease: ease.move });
  tl.tween(bar4b, 1, { at: voice.on(5, 'harness built') - 0.45, dur: 0.9, ease: ease.move });
  tl.tween(band, 1, { at: voice.on(5, '3.4'), dur: 0.5, ease: ease.enter });

  // line 6 — the road fades; close on the crab; three empty dashed boxes on "never tested", each part arriving in its
  // box as it is named; the merge struck on "every merge was reverted"; the shell's one line of cards lit on "one line"
  const faint = tl.channel('faint', 0);
  const parts = tl.channel('parts', 0);
  const boxes = tl.channel('boxes', 0);
  const each = tl.channel('each', [0, 0, 0]);
  const whichL = tl.channel('whichL', 0);
  const strike = tl.channel('strike', 0);
  tl.tween(faint, 1, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.linear });
  tl.tween(vis4, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(cam, { x: CRAB_END + 10, y: 356, k: 1.8 }, { at: voice.at(6) + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(strike, 1, { at: voice.on(6, 'every merge'), dur: 0.6, ease: ease.draw });
  const lineage = tl.channel('lineage', 0);
  const lineLit = tl.channel('lineLit', 0);
  tl.tween(lineage, 1, { at: voice.on(6, 'gains') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lineLit, 1, { at: voice.on(6, 'one line'), dur: voice.end(6) - voice.on(6, 'one line'), ease: ease.linear });
  tl.tween(whichL, 1, { at: voice.on(6, 'which'), dur: 0.5, ease: ease.enter });
  tl.tween(parts, 1, { at: voice.on(6, 'which'), dur: 0.8, ease: ease.enter });
  tl.tween(boxes, 1, { at: voice.on(6, 'never tested'), dur: 0.7, ease: ease.draw });
  tl.tween(each, [1, 0, 0], { at: voice.on(6, 'archive') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(each, [1, 1, 0], { at: voice.on(6, 'choice') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(each, [1, 1, 1], { at: voice.on(6, 'merge') - 0.05, dur: 0.4, ease: ease.pop });

  // line 7 — the road clears; one board, three before-and-after rows, landing on "scores rose"; then the board slides
  // away and the 88 tasks fill the stage; on "9 of 88" the nine red ones pull out into a block of their own and stay.
  // The silence after line 6 is left still: nothing starts before this line does.
  const l7 = voice.at(7);
  // kept at rest: the bars no longer glow for the recap, and every word on the road stays at full strength
  const wins = tl.channel('wins', 0);
  const unseen = tl.channel('unseen', 0);
  const words = tl.channel('words', 1);
  const road = tl.channel('road', 1);
  const board = tl.channel('board', 0);
  const rows = tl.channel('rows', [0, 0, 0]);
  const tiles = tl.channel('tiles', 0);
  const pull = tl.channel('pull', 0);
  const nineL = tl.channel('nineL', 0);
  const tenL = tl.channel('tenL', 0);
  const crabO = tl.channel('crabO', 1);
  tl.tween(whichL, 0, { at: l7, dur: 0.4, ease: ease.linear });
  tl.tween(parts, 0, { at: l7, dur: 0.4, ease: ease.linear });
  tl.tween(lineage, 0, { at: l7, dur: 0.4, ease: ease.linear });
  tl.tween(lineLit, 0, { at: l7, dur: 0.6, ease: ease.linear });
  tl.tween(boxes, 0, { at: l7, dur: 0.4, ease: ease.linear });
  tl.tween(road, 0, { at: l7, dur: 1.0, ease: ease.linear });
  // the frosted crab alone for a moment, the camera easing back, then it gives the stage to the board
  tl.tween(cam, { x: CRAB_END + 10, y: 380, k: 1.45 }, { at: l7, dur: voice.on(7, 'mostly') + 0.4 - l7, ease: ease.linear });
  tl.tween(crabO, 0, { at: voice.on(7, 'mostly') - 0.1, dur: 0.5, ease: ease.linear });
  tl.tween(board, 1, { at: voice.on(7, 'mostly'), dur: 0.6, ease: ease.move });
  tl.tween(rows, [1, 0, 0], { at: voice.on(7, 'mostly') + 0.35, dur: 0.8, ease: ease.move });
  tl.tween(rows, [1, 1, 0], { at: voice.on(7, 'With the model') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(rows, [1, 1, 1], { at: voice.on(7, 'frozen') + 0.1, dur: 0.8, ease: ease.move });
  const boardOut = voice.after(7, 'unseen tasks') + 0.15;
  tl.tween(board, 2, { at: boardOut, dur: 0.6, ease: ease.move });
  tl.tween(tiles, 1, { at: boardOut + 0.2, dur: 0.6, ease: ease.linear });
  // the nine turn red in the grid on "9 of 88"; the larger block grows out of them, joined by thin lines
  const redden = tl.channel('redden', 0);
  tl.tween(redden, 1, { at: voice.on(7, '9 of 88') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(pull, 1, { at: voice.on(7, '9 of 88') + 0.25, dur: 1.0, ease: ease.move });
  tl.tween(nineL, 1, { at: voice.on(7, '9 of 88') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(tenL, 1, { at: voice.on(7, 'Terminal-Bench'), dur: 0.5, ease: ease.enter });

  // line 8 — back to the tag: the tiles give way to the frosted crab on its road, its card reloads on "reload" (the arrow
  // starts on that word and stays beside the card to the end) and keeps its chip; the shell ripples on "still move"; three small lines under the title say where the rule is written
  const close = tl.channel('close', 0);
  const reload = tl.channel('reload', 0);
  const motto = tl.channel('motto', 0);
  const ripple = tl.channel('ripple', 0);
  const sketchL = tl.channel('sketchL', 0);
  const refs = tl.channel('refs', 0);
  const l8 = voice.at(8);
  tl.set(cam, CLOSE, l8 - 0.1);
  tl.set(faint, 0, l8 - 0.1);
  tl.tween(tiles, 0, { at: l8 - 0.05, dur: 0.5, ease: ease.linear });
  tl.tween(nineL, 0, { at: l8 - 0.05, dur: 0.5, ease: ease.linear });
  tl.tween(tenL, 0, { at: l8 - 0.05, dur: 0.5, ease: ease.linear });
  tl.tween(road, 1, { at: l8, dur: 0.6, ease: ease.linear });
  tl.tween(crabO, 1, { at: l8, dur: 0.6, ease: ease.linear });
  tl.tween(close, 1, { at: l8, dur: 0.6, ease: ease.enter });
  tl.tween(sketchL, 1, { at: l8 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(reload, 1, { at: voice.on(8, 'reload'), dur: 1.4, ease: ease.linear });
  tl.tween(motto, 1, { at: voice.on(8, 'frozen'), dur: 0.7, ease: ease.enter });
  // the card's long label gives way; from "still move" the prompt's own words and where they are written come up under
  // the title, whole by the last word, and stay through the quiet
  tl.tween(sketchL, 0, { at: voice.on(8, 'The harness') - 0.4, dur: 0.4, ease: ease.linear });
  tl.tween(refs, 2, { at: voice.on(8, 'still'), dur: voice.end(8) - voice.on(8, 'still'), ease: ease.linear });
  tl.tween(ripple, 1, { at: voice.on(8, 'still move') - 0.1, dur: 0.9, ease: ease.linear });

  return {
    tl, life, cam, crabX, vis1, vis2, vis3, vis4, world, m1, bar1a, bar1b, avg5,
    m2, post2, lock, attemptL, orig2, pmNote, gate, held, merged, mergedL, best, oneTile, question, opusTag, effortL, pmA, plainLine, plainGap,
    m3, near, far, bar3a, bar3b, bad3, vanish, sliver, track3, bannerMove, m4, bar4a, bar4b, band,
    faint, parts, boxes, each, whichL, strike, lineage, lineLit, wins, unseen, words, road, board, rows, tiles, redden, pull, nineL, tenL, crabO,
    close, reload, motto, ripple, sketchL, refs,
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

/** A small judge (a gavel) for the made-up tasks' language-model grader, or a small checker (a ticked box) for the
 * real tasks' fixed checkers. */
function GraderIcon({ x, y, kind, o, color }: { x: number; y: number; kind: 'judge' | 'checker'; o: number; color: string }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <circle r={24} fill="#1d1813" stroke={color} strokeWidth={2.5} />
      {kind === 'judge' ? (
        <g fill={color}>
          <rect x={-13} y={-13} width={22} height={11} rx={3} transform="rotate(-35 -2 -7)" />
          <rect x={-3} y={-4} width={5} height={20} rx={2} transform="rotate(-35 -2 -7)" />
          <rect x={-14} y={11} width={22} height={4} rx={2} />
        </g>
      ) : (
        <g>
          <rect x={-12} y={-12} width={24} height={24} rx={5} fill="none" stroke={color} strokeWidth={2.5} />
          <path d="M -7 0 L -2 6 L 8 -6" stroke={color} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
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
  const c = lit > 0.5 ? GOLD : '#b3aca4';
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
      {kind === 3 && (
        // three nodes in a row, an arrow coming down to choose the middle one, which is ringed
        <g stroke={c} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx={-22} cy={14} r={7} fill={c} stroke="none" opacity={0.55} />
          <circle cx={22} cy={14} r={7} fill={c} stroke="none" opacity={0.55} />
          <circle cx={0} cy={14} r={7} fill={SHELL} stroke="none" />
          <circle cx={0} cy={14} r={12.5} />
          <path d="M 0 -30 L 0 -4 M -8 -12 L 0 -3 L 8 -12" strokeWidth={3.5} />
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
  const roadO = world * s.get(scene.road) * (1 - 0.8 * faint);
  const crabO = s.get(scene.crabO);
  // small labels hide when the camera pulls far back
  const small = 1 - span(1 / camS.k, 1.04, 1.3);
  const words = s.get(scene.words);
  const lab = small * words;
  const wins = s.get(scene.wins);
  const unseen = s.get(scene.unseen);
  const crabBob = Math.abs(Math.sin(crabX * 0.05)) * 3;
  const board = s.get(scene.board);
  const rowsP = s.get(scene.rows);
  const tilesIn = s.get(scene.tiles);
  const pull = s.get(scene.pull);
  const pullU = smooth(pull);
  // the grid fills the middle of the stage, then steps left to give the nine their own place
  const gridCX = lerp(640, 400, pullU);
  const tilesO = clamp(tilesIn * 3);
  const redden = s.get(scene.redden);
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

  const heldBars: ReactElement[] = [];
  const allHeld = [
    { n: 25, tint: OLD, x: ORIG_X, kind: 'orig', grow: s.get(scene.orig2) },
    ...HELD.map((h, k) => ({ ...h, x: HELD_X0 + k * (HELD_W + HELD_GAP), kind: 'spec', grow: clamp(held * 1.6 - k * 0.2) })),
    { n: 27, tint: OLD, x: CLAUDE_X, kind: 'claude', grow: best },
    { n: 28, tint: SHELL, x: MERGED_X, kind: 'merged', grow: merged },
  ];
  allHeld.forEach((h, k) => {
    const x = h.x;
    if (h.grow <= 0.01) return;
    const isM = h.kind === 'merged';
    const isC = h.kind === 'claude';
    const isO = h.kind === 'orig';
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
          fill={top && oneTile > 0.01 ? '#fff3d6' : isC ? '#b9c6d6' : isO ? '#8b8580' : GOLD}
          opacity={isM || isC || isO ? 1 : 0.78}
        />,
      );
    }
    heldBars.push(<rect key={`f${k}`} x={x - HELD_W / 2 - 3} y={BASE - shown * TILE - 3} width={HELD_W + 6} height={shown * TILE + 3} rx={5} fill="none" stroke={h.tint} strokeWidth={isM ? 3 : 2} opacity={0.9} />);
    // the original is named under its bar, number and all, so its count needs no label above
    const numO = (isM ? mergedL : isC || isO ? 0 : span(h.grow, 0.7, 1)) * lab;
    heldBars.push(
      <Label key={`n${k}`} x={x} y={BASE - h.n * TILE - (isM ? 60 : 22)} text={isM ? '28 of 41' : String(h.n)} size={isM ? 40 : 26} weight={isM ? 800 : 600} color={isM ? INK : isC ? '#d5dde7' : DIM} o={numO} />,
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
  const boxes = s.get(scene.boxes);
  const each = s.get(scene.each);
  const lineLit = s.get(scene.lineLit);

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
          <Label x={M1} y={ROAD - 238} text="effort = how long the model is told to think" size={20} color={DIM} weight={500} o={s.get(scene.effortL) * lab} halo />
          <g>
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
                  {/* the table's figures, beside the bar: the score and its spread */}
                  <Label x={b.x + 30} y={BASE - (b.v + b.spread) * PCT - 36} text={b.label} size={44} weight={800} color={k ? INK : '#d5dde7'} anchor="end" o={span(bar1[k], 0.6, 1) * words} />
                  <Label x={b.x + 38} y={BASE - (b.v + b.spread) * PCT - 33} text={b.pm} size={26} weight={700} color={k ? INK : '#d5dde7'} anchor="start" o={(k ? span(bar1[k], 0.8, 1) : s.get(scene.pmA)) * words} />
                  <Label x={b.x} y={BASE + 22} text={b.name} size={24} color={k ? SHELL_HI : DIM} o={span(bar1[k], 0.3, 0.8) * lab} halo />
                  <Label x={b.x} y={BASE + 50} text={b.effort} size={20} color={DIM} o={span(bar1[k], 0.3, 0.8) * lab} halo />
                </g>
              );
            })}
            <Label x={(B1[0].x + B1[1].x) / 2} y={72} text="average of 5 runs" size={22} color={DIM} italic weight={500} o={s.get(scene.avg5) * lab} />
            {/* the paper prints ± without saying what it measures */}
            <Label x={(B1[0].x + B1[1].x) / 2} y={BASE + 86} text="± as printed in Table 2" size={20} color={DIM} italic weight={500} o={s.get(scene.pmNote) * lab} halo />
            {/* a plain harness, same model, even more effort: 78.0, a dashed line across both bars */}
            {s.get(scene.plainLine) > 0.01 && (
              <g opacity={clamp(s.get(scene.plainLine) * 3) * words}>
                <line x1={PLAIN.x0} y1={BASE - PLAIN.v * PCT} x2={lerp(PLAIN.x0, PLAIN.x1, s.get(scene.plainLine))} y2={BASE - PLAIN.v * PCT} stroke={PLAIN.color} strokeWidth={2.5} strokeDasharray="9 6" />
              </g>
            )}
            <Label x={PLAIN.x0 - 12} y={BASE - PLAIN.v * PCT + 6} text="a plain harness, same model," size={20} anchor="end" color={PLAIN.color} weight={600} o={span(s.get(scene.plainLine), 0, 0.5) * lab} halo />
            <Label x={PLAIN.x0 - 12} y={BASE - PLAIN.v * PCT + 32} text="even more effort: 78.0" size={20} anchor="end" color={PLAIN.color} weight={600} o={span(s.get(scene.plainLine), 0, 0.5) * lab} halo />
            {/* the bracket from 78.0 up to the evolved bar's top: what the harness adds beyond effort */}
            {s.get(scene.plainGap) > 0.01 && (
              <g opacity={s.get(scene.plainGap) * words} stroke={GOLD} strokeWidth={2.5} fill="none" strokeLinecap="round">
                <path d={`M ${PLAIN.x1 - 6} ${BASE - PLAIN.v * PCT} L ${PLAIN.x1} ${BASE - PLAIN.v * PCT} L ${PLAIN.x1} ${BASE - 83.2 * PCT} L ${PLAIN.x1 - 6} ${BASE - 83.2 * PCT}`} />
              </g>
            )}
            <Label x={PLAIN.x1 + 12} y={BASE - 80.6 * PCT - 13} text="5.2 points" size={24} weight={800} anchor="start" color={GOLD} o={s.get(scene.plainGap) * lab} halo />
            <Label x={PLAIN.x1 + 12} y={BASE - 80.6 * PCT + 13} text="from the harness" size={20} anchor="start" color={GOLD} weight={600} o={s.get(scene.plainGap) * lab} halo />
          </g>
        </g>}

        {/* ── marker 2: held-out tasks ── */}
        {vis2 > 0.01 && <g opacity={(1 - 0.75 * faint) * world * vis2}>
          {/* the marker stands bare; its sign goes up on "held back" */}
          <Sign x={M2} text="held-out tasks" o={s.get(scene.post2)} small={lab * s.get(scene.m2)} />
          <Label x={M2 - 15} y={ROAD - 126} text="one attempt per task, no retries" size={22} color={INK} weight={600} o={s.get(scene.attemptL) * lab} halo />
          <Label x={M2} y={ROAD - 240} text="Opus 4.8" size={26} color={SKY} weight={700} o={s.get(scene.opusTag) * lab} halo />
          {heldBars}
          {/* the best ready-made agent: a dashed line at 27, one tile under the merged bar */}
          {best > 0.01 && (
            <line x1={CLAUDE_X - HELD_W / 2 - 6} y1={BASE - 27 * TILE - 1} x2={lerp(CLAUDE_X - HELD_W / 2 - 6, MERGED_X + HELD_W / 2 + 10, best)} y2={BASE - 27 * TILE - 1} stroke="#d5dde7" strokeWidth={2.5} strokeDasharray="8 6" opacity={0.9} />
          )}
          <Label x={CLAUDE_X - HELD_W / 2} y={BASE - 27 * TILE - 26} text="best ready-made: 27" size={22} color="#d5dde7" anchor="start" o={span(best, 0.6, 1) * lab} halo />
          {/* over the one-tile gap: what one task is worth here */}
          <Label x={MERGED_X + HELD_W / 2 + 40} y={BASE - 28 * TILE - 122} text="one attempt each: 1 task = 2.4 points" size={24} weight={700} anchor="end" color={GOLD} o={question * words} halo />
          <Label x={ORIG_X} y={BASE + 24} text="the original: 25" size={24} color="#d5dde7" weight={600} o={span(s.get(scene.orig2), 0.4, 0.9) * lab} halo />
          <Label x={HELD_X0 + 1.5 * (HELD_W + HELD_GAP)} y={BASE + 24} text="specialists" size={24} color={DIM} o={span(held, 0.5, 1) * lab} halo />
          <Label x={CLAUDE_X} y={BASE + 24} text="Claude Code" size={22} color="#d5dde7" o={best * lab} halo />
          <Label x={MERGED_X} y={BASE + 54} text="merged" size={24} color={SHELL_HI} o={merged * lab} halo />
          {wins > 0.01 && <rect x={MERGED_X - HELD_W / 2 - 12} y={BASE - 28 * TILE - 12} width={HELD_W + 24} height={28 * TILE + 12} rx={10} fill={GOLD} opacity={0.18 * wins} />}
        </g>}

        {/* ── marker 3: the browser test, across the river ── */}
        {vis3 > 0.01 && <g opacity={(1 - 0.75 * faint) * world * vis3}>
          {s.get(scene.near) > 0.01 && <ellipse cx={M3_NEAR} cy={ROAD} rx={120} ry={22} fill={GOLD} opacity={0.18 * s.get(scene.near)} />}
          {s.get(scene.far) > 0.01 && <ellipse cx={M3_FAR + 40} cy={ROAD} rx={140} ry={24} fill={GOOD} opacity={0.18 * s.get(scene.far)} />}
          <Label x={bannerX} y={96 - 34 * smooth(s.get(scene.bannerMove))} text="browser tasks" size={34} weight={800} o={s.get(scene.m3) * lab} />
          <Label x={bannerX} y={134 - 34 * smooth(s.get(scene.bannerMove))} text="GPT-5.5" size={24} color={SKY} o={s.get(scene.m3) * lab} />
          <Sign x={M3_NEAR} text="300 made-up tasks" o={s.get(scene.m3) * banks} glow={s.get(scene.near)} color={s.get(scene.near) > 0.5 ? GOLD : INK} small={lab} />
          <Sign x={M3_FAR} text="1,260 real tasks" o={s.get(scene.m3) * banks} glow={s.get(scene.far)} color={s.get(scene.far) > 0.5 ? GOOD : INK} small={lab} />
          {/* who grades each side: a language-model judge on the near bank, fixed checkers on the far */}
          <GraderIcon x={M3_NEAR - 200} y={ROAD - 185} kind="judge" o={s.get(scene.m3) * banks * lab} color={s.get(scene.near) > 0.5 ? GOLD : INK} />
          <GraderIcon x={M3_FAR + 196} y={ROAD - 185} kind="checker" o={s.get(scene.m3) * banks * lab} color={s.get(scene.far) > 0.5 ? GOOD : INK} />
          <Label x={M3_NEAR} y={ROAD - 238} text="language-model judge" size={24} color={s.get(scene.near) > 0.5 ? GOLD : INK} o={s.get(scene.m3) * banks * lab} halo />
          <Label x={M3_FAR} y={ROAD - 238} text="fixed checkers" size={24} color={s.get(scene.far) > 0.5 ? GOOD : INK} o={s.get(scene.m3) * banks * lab} halo />
          {/* the original's invalid runs: four blocks in proportion to the paper's counts; three drain away */}
          {bad3 > 0.01 &&
            (() => {
              let y = BASE;
              let top = BASE;
              const els: ReactElement[] = [];
              TALLY.forEach((t, i) => {
                const n = lerp(t.n, t.after, vanish) * smooth(clamp(bad3 * 1.6 - i * 0.2));
                const h = n * TALLY_K;
                const y1 = y - h;
                const mid = y - h / 2;
                y = y1 - (h > 0.5 ? 3 : 0);
                if (h > 0.5) top = y1;
                const lo = i < 3 ? 1 - span(vanish, 0.1, 0.5) : 1 - span(vanish, 0.1, 0.4);
                const lab4 = lo * clamp(bad3 * 2 - i * 0.3) * lab;
                // the last block, once the rest have drained, travels to the evolved bar
                const bx = i === 3 ? lerp(TALLY_X, SLIVER_X, smooth(s.get(scene.sliver))) : TALLY_X;
                if (h > 0.5) {
                  els.push(<rect key={`b${i}`} x={bx - 26} y={y1} width={52} height={h} rx={3} fill={BAD} opacity={i === 3 ? 0.85 : 0.92} />);
                }
                if (lab4 > 0.01) {
                  els.push(
                    <g key={`l${i}`} opacity={lab4}>
                      <line x1={TALLY_X + 30} y1={mid} x2={TALLY_X + 46} y2={t.ly} stroke={BAD} strokeWidth={1.5} opacity={0.7} />
                      <Label x={TALLY_X + 52} y={t.ly} text={t.label} size={21} anchor="start" color={BAD} halo />
                    </g>,
                  );
                }
              });
              const all = 1 - span(vanish, 0.1, 0.4);
              void top;
              els.push(<Label key="all" x={TALLY_X} y={BASE - 293 * TALLY_K - 34} text="original: 293 invalid runs" size={24} weight={700} color={BAD} o={all * clamp(bad3 * 2) * lab} halo />);
              return els;
            })()}
          {/* the sliver beside the evolved bar: the evolved agent's 17, the one kind that did not shrink */}
          <Label x={SLIVER_X - 40} y={BASE - 44} text="evolved: 17 invalid runs, all in one app" size={22} anchor="end" color={BAD} weight={700} o={span(s.get(scene.sliver), 0.75, 1) * lab} halo />
          <Label x={SLIVER_X - 40} y={BASE - 14} text="raw state written: 15 before, 17 after" size={22} anchor="end" color={BAD} weight={700} o={span(s.get(scene.sliver), 0.75, 1) * lab} halo />
          {/* under the bars: how they are counted */}
          <Label x={(B3[0].x + B3[1].x) / 2} y={BASE + 24} text="audit-clean: shortcut runs count as failed" size={22} color={INK} italic weight={500} o={track3 * lab} halo />
          {B3.map((b, k) => {
            const h = b.v * PCT * smooth(bar3[k]);
            return (
              <g key={b.name}>
                <Bar x={b.x} h={h} w={120} color={b.color} o={bar3[k] > 0.01 ? 1 : 0} />
                {/* the score above its solid fill, at full contrast */}
                <Label x={b.x} y={BASE - b.v * PCT - 34} text={b.label} size={48} weight={800} color={INK} o={span(bar3[k], 0.6, 1) * words} />
                {/* the evolved bar's name is there as the sliver arrives beside its place */}
                <Label x={b.x} y={BASE + 24} text={b.name} size={24} color={k ? SHELL_HI : '#d5dde7'} o={Math.max(span(bar3[k], 0.3, 0.8), k ? span(s.get(scene.sliver), 0.75, 1) : 0) * lab} halo />
              </g>
            );
          })}
        </g>}

        {/* ── marker 4: SWE-bench Verified, on different ground ── */}
        {vis4 > 0.01 && <g opacity={(1 - 0.75 * faint) * world * vis4}>
          <Sign x={M4} text="SWE-bench Verified · Opus 4.8" o={s.get(scene.m4)} small={lab} />
          <Label x={M4} y={ROAD - 240} text="500 real software issues, official tests" size={22} color={DIM} weight={500} o={s.get(scene.m4) * lab} halo />
          {/* a bracket between the two tops: the 3.4 points, drawn to the same scale as the bars */}
          {band > 0.01 &&
            (() => {
              const yA = BASE - 84.2 * PCT;
              const yB = BASE - 80.8 * PCT;
              const xa = B4[0].x + 60;
              const xb = B4[1].x - 60;
              const xm = (xa + xb) / 2 + 24;
              return (
                <g opacity={band}>
                  <g stroke={GOLD} strokeWidth={2.5} fill="none" strokeLinecap="round">
                    <line x1={xa + 4} y1={yA} x2={xm} y2={yA} strokeDasharray="5 5" />
                    <line x1={xb - 4} y1={yB} x2={xm} y2={yB} strokeDasharray="5 5" />
                    <path d={`M ${xm - 8} ${yA} L ${xm} ${yA} L ${xm} ${yB} L ${xm - 8} ${yB}`} />
                  </g>
                  <Label x={(xa + xb) / 2} y={yB + 34} text="+3.4" size={30} weight={800} color={GOLD} o={lab} halo />
                  <Label x={(xa + xb) / 2} y={yB + 62} text="points" size={22} weight={600} color={GOLD} o={lab} halo />
                </g>
              );
            })()}
          {B4.map((b, k) => (
            <g key={b.label}>
              <Bar x={b.x} h={b.v * PCT * smooth(bar4[k])} w={120} color={b.color} o={bar4[k] > 0.01 ? 1 : 0} track={bar4[k] * words} />
              <Label x={b.x} y={BASE - b.v * PCT - 44} text={b.label} size={48} weight={800} color={k ? '#d5dde7' : INK} o={span(bar4[k], 0.6, 1) * words} />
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
              // a light band sweeps the card as it reloads
              <g>
                <rect x={g8Card[0] - 54} y={g8Card[1] - 68} width={108} height={136} rx={8} fill="#ffffff" opacity={0.35 * bump(span(reload, 0, 0.35))} />
                <rect x={g8Card[0] - 54} y={g8Card[1] - 68 + reload * 126} width={108} height={8} fill="#ffffff" opacity={0.7 * bump(reload)} />
              </g>
            )}
            {/* the reload arrow: whole from the word "reload", it turns once, then stays beside the card to the end */}
            <ReloadArrow x={g8Card[0] + 84} y={g8Card[1] + 38} r={22} w={5} rot={smooth(reload) * 360} o={clamp(reload * 14) * close} color={SKY} />
          </g>
        )}

        {/* the crab, frosted, in its evolved shell */}
        <g opacity={world * crabO} transform={`translate(${crabX} 0) scale(-1 1) translate(${-crabX} 0)`}>
          <g transform={`translate(${crabX} ${crabY}) scale(${CRAB_S})`}>
            <ShellCards id={ID} cards={cardsOf(9).map((c, i) => ({ ...c, glow: clamp(lineLit * 11 - i) }))} ripple={ripple * Math.PI * 4} rippleAmp={bump(ripple)} glow={0.25 * bump(ripple)} />
          </g>
          <Crab id={ID} x={crabX} y={crabY} s={CRAB_S} frost={1} life={L} />
        </g>
        {/* line 1: the harness is frozen for the held-out run: a lock closes on the shell */}
        {s.get(scene.lock) > 0.01 &&
          (() => {
            const u = s.get(scene.lock);
            const lx = crabX - 62;
            const ly = crabY - 118 - 10 * (1 - clamp(u * 1.5));
            const shut = smooth(clamp(u * 1.6 - 0.4));
            return (
              <g transform={`translate(${lx} ${ly})`} opacity={clamp(u * 2) * world}>
                <path d={`M -11 0 L -11 ${-14 - 6 * (1 - shut)} A 11 11 0 0 1 11 ${-14 - 6 * (1 - shut)} L 11 ${-6 * (1 - shut)}`} fill="none" stroke={GOLD} strokeWidth={5} strokeLinecap="round" />
                <rect x={-19} y={-2} width={38} height={30} rx={6} fill={GOLD} stroke="#1a1410" strokeWidth={2} />
                <circle cx={0} cy={11} r={4} fill="#1a1410" />
                <rect x={-1.6} y={12} width={3.2} height={8} rx={1.5} fill="#1a1410" />
              </g>
            );
          })()}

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
          const x = pt.x;
          // all three stay neutral grey: nobody can say which part did the work
          const e = each[k];
          // a dashed box round each, empty of any score: never tested alone
          const bw = 236;
          const bh = 176;
          const by = PART_Y - 76;
          const perim = 2 * (bw + bh);
          return (
            <g key={k}>
              {boxes > 0.01 && (
                <rect x={x - bw / 2} y={by} width={bw} height={bh} rx={18} fill="none" stroke="#8a837b" strokeWidth={2.5} strokeDasharray="10 8" opacity={parts * clamp(boxes * 3)} pathLength={perim} />
              )}
              <g transform={`translate(${x} ${PART_Y}) scale(${e > 0 && e < 1 ? 0.8 + 0.2 * e + 0.12 * bump(e) : 1}) translate(${-x} ${-PART_Y})`}>
                <Part kind={pt.kind} x={x} y={PART_Y} o={parts * clamp(e * 2)} lit={0} struck={pt.kind === 1 ? s.get(scene.strike) : 0} />
              </g>
              <Label x={x} y={PART_Y + 72} text={pt.name} size={26} color="#b3aca4" o={parts * clamp(e * 2)} />
            </g>
          );
        })}
      <Label x={640} y={64} text="which part did it?" size={36} weight={700} o={s.get(scene.whichL)} />
      {/* the strike carries its words under the merge */}
      <Label x={PARTS[2].x} y={PART_Y + 124} text="browser run: every merge reverted" size={24} weight={700} color={BAD} o={s.get(scene.strike) * parts} halo />
      {/* beside the shell whose single line of cards lights up, in the clear space past the crab's head */}
      <Label x={812} y={440} text="gains: one edit after another, no merge" size={24} color={GOLD} weight={600} anchor="start" o={s.get(scene.lineage) * parts} halo />

      {/* ── the recap board: three before-and-after rows ── */}
      {board > 0.01 && board < 1.99 && (
        <g transform={`translate(${board < 1 ? (1 - smooth(board)) * 260 : -smooth(board - 1) * 360} 0)`} opacity={board < 1 ? clamp(board * 1.6) : 1 - smooth(board - 1)}>
          {ROWS7.map((r, k) => {
            const u = rowsP[k];
            if (u <= 0.01) return null;
            const y = BOARD.y0 + k * BOARD.pitch;
            const ga = smooth(clamp(u * 1.8));
            const gb = smooth(clamp(u * 1.8 - 0.8));
            const wa = (r.a / r.max) * BOARD.w;
            const wb = (r.b / r.max) * BOARD.w;
            return (
              <g key={r.label} opacity={clamp(u * 3)}>
                <Label x={BOARD.x0} y={y} text={r.label} size={30} weight={700} anchor="start" color={INK} />
                <rect x={BOARD.x0} y={y + 26} width={BOARD.w} height={34} rx={8} fill="#1d1915" />
                <rect x={BOARD.x0} y={y + 26} width={wa * ga} height={34} rx={8} fill={OLD} />
                <rect x={BOARD.x0} y={y + 66} width={BOARD.w} height={34} rx={8} fill="#1d1915" />
                <rect x={BOARD.x0} y={y + 66} width={wb * gb} height={34} rx={8} fill={SHELL} />
                {k === 0 && <Label x={BOARD.x0 + 14} y={y + 44} text="original" size={22} anchor="start" color="#111418" o={ga} />}
                {k === 0 && <Label x={BOARD.x0 + 14} y={y + 84} text="evolved" size={22} anchor="start" color="#3a0a1c" o={gb} />}
              </g>
            );
          })}
        </g>
      )}

      {/* ── the 88 tasks measured both ways; the nine that got worse pull out into a block of their own ── */}
      {tilesO > 0.01 && (
        <g opacity={tilesO}>
          {/* thin lines join each red tile in the grid to its larger copy in the block; under the tiles */}
          {pullU > 0.01 &&
            RED88.map((i, j) => {
              const [gx, gy] = g88XY(i, gridCX);
              const u = smooth(clamp(pull * 1.4 - j * 0.05));
              if (u <= 0.01) return null;
              const [bx, by] = redBlockXY(j);
              return <line key={`j${i}`} x1={gx} y1={gy} x2={lerp(gx, bx, u)} y2={lerp(gy, by, u)} stroke={BAD} strokeWidth={1.5} opacity={0.55} />;
            })}
          {KIND88.map((kind, i) => {
            const [gx, gy] = g88XY(i, gridCX);
            const appear = clamp(tilesIn * 2.2 - ((i % G88.cols) + Math.floor(i / G88.cols)) / 17);
            if (appear <= 0.01) return null;
            // the nine that got worse stay in the grid: unmarked until "9 of 88", then red
            const fill = kind === 0 ? GOOD : kind === 1 ? '#6d6760' : redden > 0.5 ? BAD : '#3a3430';
            return (
              <g key={i} opacity={appear * (kind === 2 ? 1 : 0.92)}>
                {kind === 2 && redden > 0.01 && redden < 0.99 && <circle cx={gx} cy={gy} r={G88.t} fill={`url(#${ID}-badglow)`} opacity={bump(redden)} />}
                <rect x={gx - G88.t / 2} y={gy - G88.t / 2} width={G88.t} height={G88.t} rx={7} fill={fill} />
              </g>
            );
          })}
          {/* the larger block grows out of the nine */}
          {RED88.map((i, j) => {
            const [gx, gy] = g88XY(i, gridCX);
            const u = smooth(clamp(pull * 1.4 - j * 0.05));
            if (u <= 0.01) return null;
            const [bx, by] = redBlockXY(j);
            const sz = lerp(G88.t, 84, u);
            const x = lerp(gx, bx, u);
            const y = lerp(gy, by, u);
            return (
              <g key={`r${i}`}>
                <circle cx={x} cy={y} r={sz * 0.95} fill={`url(#${ID}-badglow)`} opacity={0.45 * u} />
                <rect x={x - sz / 2} y={y - sz / 2} width={sz} height={sz} rx={sz * 0.17} fill={BAD} />
              </g>
            );
          })}
          {/* the key */}
          {[
            { c: GOOD, t: 'better' },
            { c: '#6d6760', t: 'level' },
            { c: BAD, t: 'worse' },
          ].map((k, n) => (
            <g key={k.t} opacity={clamp(tilesIn * 2 - 0.6)}>
              <rect x={gridCX - 170 + n * 120} y={532 - 11} width={22} height={22} rx={5} fill={k.c} />
              <Label x={gridCX - 140 + n * 120} y={533} text={k.t} size={22} anchor="start" color={DIM} weight={500} />
            </g>
          ))}
          <Label x={1030} y={118} text="9 of 88 got worse" size={40} weight={800} color={BAD} o={s.get(scene.nineL)} />
          <Label x={1030} y={462} text="moves of 10+ points: 30 better, 6 worse" size={21} color={DIM} weight={500} o={s.get(scene.tenL)} />
        </g>
      )}

      <Label x={640} y={82} text="A frozen model isn't a fixed agent." size={38} weight={700} o={s.get(scene.motto)} />
      {/* the prompt's own words, where they are written, and where the rule lives in the code */}
      {/* the prompt's own words, and where they are written, in body-size type */}
      {['reload … to confirm persistence, then stop', 'Table 14: the evolved browser prompt'].map((t, i) => (
        <Label key={t} x={640} y={136 + i * 40} text={t} size={28} color={i === 0 ? INK : DIM} weight={i === 0 ? 600 : 500} italic={i === 0} o={clamp((s.get(scene.refs) - i) * 2.5)} />
      ))}
      {/* the card, named: what the prompt tells the agent to do, not what caused the gains */}
      {['a sketch of what the evolved prompt', 'tells the agent to do,', 'not a measured cause'].map((t, i) => (
        <Label key={t} x={862} y={300 + i * 30} text={t} size={21} anchor="start" color={DIM} weight={500} o={s.get(scene.sketchL)} />
      ))}
    </g>
  );
}
export const vizScene = () => scene;

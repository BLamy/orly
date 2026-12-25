// Same Model, New Shell, chapter 2: one small edit is proposed, clicked into the shell and held against its parent
// (preserve-and-extend); then every harness tried becomes a shell in a growing tree, the archive, where specialists
// grow on different branches and two of them merge at the crown.
import type { ReactElement } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BAD,
  Bead,
  Crab,
  DIM,
  Defs,
  Example,
  FONT,
  GOLD,
  GOOD,
  INK,
  Label,
  Mark,
  SHELL,
  SHELL_HI,
  ShellCards,
  Stamp,
  Tile,
  BASE_KINDS,
  bump,
  clamp,
  lerp,
  slotGeom,
  smooth,
  span,
} from './cast';
import type { CardState, Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'same-model-new-shell-2';

// ── sixteen tasks, an example ──
const N = 16;
const setOf = (xs: number[]) => new Set(xs);
const plus = (a: Set<number>, ...xs: number[]) => new Set([...a, ...xs]);
const ROOT = setOf([0, 1, 3, 4, 6, 7, 9, 10, 12, 14]);
const A = plus(ROOT, 2);
const A1 = plus(A, 13);
const GREY_A2 = setOf([0, 1, 2, 6, 11]); // worse on average, the only one that solves 11
const B = plus(ROOT, 5);
const B1 = setOf([0, 1, 3, 5, 9, 12]);
const C = plus(ROOT, 8);
const C1 = plus(C, 15);
const C2 = setOf([0, 3, 4, 8, 10]);
const MERGED = new Set([...A1, ...C1]);
const A1a = setOf([0, 1, 2, 3, 6, 9, 13]);
const C1a = setOf([0, 4, 8, 10, 14, 15]);

const TEAL = '#2dd4bf';
const VIOLET = '#b9a2ff';
const ORANGE = '#ffa45c';
const BARK = '#6f665d';

// ── the close view: one agent and its grid ──
const POSE_A = { x: 330, y: 430, s: 1.35 };
const GRID_A = { x: 930, y: 300, p: 70 };
// side by side: parent on the left, child on the right
const POSE_P = { x: 300, y: 255, s: 0.85 };
const POSE_C = { x: 900, y: 255, s: 0.85 };
const GRID_P = { x: 330, y: 410, p: 40 };
const GRID_C = { x: 930, y: 410, p: 40 };
// repeated runs: three small grids in a column beside the main one
// the model's hand, and the three kinds of evidence it reads
const HAND: Pt = [662, 176];
const EVIDENCE: { y: number; label: string; end: 'PASS' | 'FAIL'; beads: number; ly: number }[] = [
  { y: 150, label: 'failed run', end: 'FAIL', beads: 5, ly: 112 },
  { y: 262, label: "a stronger solver's winning run", end: 'PASS', beads: 4, ly: 224 },
  { y: 384, label: 'passes and fails', end: 'PASS', beads: 4, ly: 346 },
  { y: 430, label: '', end: 'FAIL', beads: 4, ly: 0 },
];
const EV_X = 782;
// the rows of the task list each screening run takes: a different slice every time
const SLICES = [
  [0, 1],
  [2, 3],
  [1, 2],
];

type G = { x: number; y: number; p: number };
const gridXY = (g: G, i: number): Pt => [g.x + ((i % 4) - 1.5) * g.p, g.y + (Math.floor(i / 4) - 1.5) * g.p];
const lerpG = (a: G, b: G, u: number): G => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), p: lerp(a.p, b.p, u) });
type P = { x: number; y: number; s: number };
const lerpPose = (a: P, b: P, u: number): P => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u) });

// ── the tree: each node a small shell beside its grid. (x, y) is the shell's middle ──
interface TreeNode {
  key: string;
  x: number;
  y: number;
  parent: string | null;
  cards: number;
  solved: Set<number>;
  grey?: boolean;
  tint: string;
  /** when it grows, 0..1 along its growth channel */
  at: number;
}
const NODES: TreeNode[] = [
  { key: 'R', x: 600, y: 500, parent: null, cards: 5, solved: ROOT, tint: SHELL, at: 0 },
  { key: 'A', x: 300, y: 382, parent: 'R', cards: 6, solved: A, tint: TEAL, at: 0.08 },
  { key: 'B', x: 600, y: 382, parent: 'R', cards: 6, solved: B, tint: VIOLET, at: 0.14 },
  { key: 'C', x: 900, y: 382, parent: 'R', cards: 6, solved: C, tint: ORANGE, at: 0.2 },
  { key: 'A1', x: 160, y: 262, parent: 'A', cards: 7, solved: A1, tint: TEAL, at: 0 },
  { key: 'A2', x: 410, y: 262, parent: 'A', cards: 7, solved: GREY_A2, grey: true, tint: TEAL, at: 0.36 },
  { key: 'B1', x: 640, y: 262, parent: 'B', cards: 7, solved: B1, grey: true, tint: VIOLET, at: 0.46 },
  { key: 'C1', x: 860, y: 262, parent: 'C', cards: 7, solved: C1, tint: ORANGE, at: 0.56 },
  { key: 'C2', x: 1090, y: 262, parent: 'C', cards: 7, solved: C2, grey: true, tint: ORANGE, at: 0.66 },
];
const LATE: TreeNode[] = [
  { key: 'A1a', x: 160, y: 136, parent: 'A1', cards: 8, solved: A1a, grey: true, tint: TEAL, at: 0.1 },
  { key: 'C1a', x: 1090, y: 136, parent: 'C1', cards: 8, solved: C1a, grey: true, tint: ORANGE, at: 0.5 },
];
const ALL = [...NODES, ...LATE];
const byKey = new Map(ALL.map((n) => [n.key, n]));
const node = (k: string) => byKey.get(k) as TreeNode;
const MERGE_AT: Pt = [560, 128];
// the magnifier's panel, on the stage (not in the camera), below the lifted tree and left of the root
const INSET = { x: 52, y: 412, w: 492, h: 172 };
// while it is open the camera lifts and shrinks the tree so the space below is free
const CAM_LIFT: CameraState = { x: 640, y: 400, k: 0.85 };
const NODE_S = 0.42;
// where "specialist" stands in line 7: below and right of C1's ringed tile, clear of the branch names and of the nodes
const SPEC_AT: Pt = [1120, 384];
const MINI = 14;
const shellOrigin = (n: { x: number; y: number }, s = NODE_S): Pt => [n.x - 112 * s, n.y + 66 * s];
const miniXY = (n: { x: number; y: number }, i: number, s = NODE_S): Pt => {
  const k = s / NODE_S;
  return [n.x + 54 * k + (i % 4) * MINI * k, n.y - 21 * k + Math.floor(i / 4) * MINI * k];
};
const linkEnds = (p: { x: number; y: number }, c: { x: number; y: number }): [Pt, Pt] => [
  [p.x, p.y - 34],
  [c.x, c.y + 34],
];
const linkPath = (a: Pt, b: Pt) => `M ${a[0]} ${a[1]} C ${a[0]} ${(a[1] + b[1]) / 2}, ${b[0]} ${(a[1] + b[1]) / 2}, ${b[0]} ${b[1]}`;
const cubic = (a: Pt, b: Pt, u: number): Pt => {
  const my = (a[1] + b[1]) / 2;
  const mt = 1 - u;
  const x = mt * mt * mt * a[0] + 3 * mt * mt * u * a[0] + 3 * mt * u * u * b[0] + u * u * u * b[0];
  const y = mt * mt * mt * a[1] + 3 * mt * mt * u * my + 3 * mt * u * u * my + u * u * u * b[1];
  return [x, y];
};

const kindsWithSkill = (n: number): CardState[] => Array.from({ length: n }, (_, i) => ({ kind: i >= 5 ? 'skill' : BASE_KINDS[i], p: 1 }));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  // line 0 — DarwinX; a small tree; one harness lifts out; a proposed card; a failing task
  const title = tl.channel('title', 0);
  const seed = tl.channel('seed', 0);
  const lift = tl.channel('lift', 0);
  const grid = tl.channel('grid', 0);
  const propose = tl.channel('propose', 0);
  const proposeL = tl.channel('proposeL', 0);
  const fails = tl.channel('fails', 0);
  tl.tween(seed, 1, { at: 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(title, 1, { at: voice.on(0, 'DarwinX') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(0, 'picks'), dur: 1.4, ease: ease.move });
  tl.tween(title, 0, { at: voice.on(0, 'picks'), dur: 0.6, ease: ease.linear });
  tl.tween(grid, 1, { at: voice.on(0, 'harness') + 0.2, dur: 1.0, ease: ease.linear });
  tl.tween(propose, 1, { at: voice.on(0, 'propose'), dur: 0.9, ease: ease.move });
  tl.tween(proposeL, 1, { at: voice.on(0, 'propose') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(fails, 1, { at: voice.on(0, 'still'), dur: 0.5, ease: ease.enter });

  // line 1 — the card clicks in; a sweep scores every task
  const clickIn = tl.channel('clickIn', 0);
  const kindL = tl.channel('kindL', 0);
  const sweep = tl.channel('sweep', 0);
  const marksOut = tl.channel('marksOut', 0);
  tl.tween(proposeL, 0, { at: voice.on(1, 'addition') - 0.2, dur: 0.3, ease: ease.linear });
  tl.tween(clickIn, 1, { at: voice.on(1, 'addition'), dur: 0.7, ease: ease.move });
  tl.tween(kindL, 1, { at: voice.on(1, 'skill'), dur: 0.4, ease: ease.enter });
  tl.tween(kindL, 0, { at: voice.on(1, 'edited'), dur: 0.5, ease: ease.linear });
  tl.tween(fails, 0, { at: voice.on(1, 'runs') - 0.3, dur: 0.4, ease: ease.linear });
  tl.tween(sweep, 1, { at: voice.on(1, 'runs'), dur: voice.after(1, 'scored') - voice.on(1, 'runs'), ease: ease.linear });

  // line 2 — parent and child, side by side; one new solve, nothing lost; KEEP
  const split = tl.channel('split', 0);
  const newSolve = tl.channel('newSolve', 0);
  const kept = tl.channel('kept', 0);
  const keep = tl.channel('keep', 0);
  const pxe = tl.channel('pxe', 0);
  tl.tween(marksOut, 1, { at: voice.at(2) - 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(split, 1, { at: voice.at(2) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(newSolve, 1, { at: voice.on(2, 'least'), dur: 0.5, ease: ease.enter });
  tl.tween(kept, 1, { at: voice.on(2, 'gives'), dur: 0.5, ease: ease.enter });
  tl.tween(keep, 1, { at: voice.on(2, 'preserve'), dur: 0.45, ease: ease.enter });
  tl.tween(pxe, 1, { at: voice.on(2, 'preserve'), dur: 0.5, ease: ease.enter });

  // line 3 — back to one; the model (a hand) reads three kinds of evidence; the next card grows out of them
  const unsplit = tl.channel('unsplit', 0);
  const gridOff = tl.channel('gridOff', 0);
  const hand = tl.channel('hand', 0);
  const ev1 = tl.channel('ev1', 0);
  const ev2 = tl.channel('ev2', 0);
  const ev3 = tl.channel('ev3', 0);
  const ev4 = tl.channel('ev4', 0);
  const gather = tl.channel('gather', 0);
  const next = tl.channel('next', 0);
  tl.tween(keep, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.linear });
  tl.tween(pxe, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.linear });
  tl.tween(kept, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.linear });
  tl.tween(unsplit, 1, { at: voice.at(3), dur: 1.2, ease: ease.move });
  tl.tween(gridOff, 1, { at: voice.at(3) + 0.6, dur: 0.6, ease: ease.linear });
  tl.tween(hand, 1, { at: voice.on(3, 'model'), dur: 0.6, ease: ease.enter });
  tl.tween(ev1, 1, { at: voice.on(3, 'failed'), dur: 0.8, ease: ease.move });
  // its label names the whole phrase, so it slides in as the phrase starts and is home by "winning run"
  tl.tween(ev2, 1, { at: voice.on(3, 'stronger') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(ev3, 1, { at: voice.on(3, 'passes') - 0.1, dur: 0.55, ease: ease.move });
  tl.tween(ev4, 1, { at: voice.on(3, 'fails') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(gather, 1, { at: voice.on(3, 'task') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(next, 1, { at: voice.on(3, 'task') + 0.55, dur: 0.9, ease: ease.move });

  // line 4 — the next edit enters as a pale outline; three light runs screen it (half filled); five heavier runs
  // of the full suite confirm it (solid)
  const enter = tl.channel('enter', 0);
  const trial = tl.channel('trial', 0);
  const paleness = tl.channel('paleness', 0);
  const runs3 = tl.channel('runs3', 0);
  const runs5 = tl.channel('runs5', 0);
  const runs3L = tl.channel('runs3L', 0);
  const runs5L = tl.channel('runs5L', 0);
  const trusted = tl.channel('trusted', 0);
  tl.tween(gridOff, 0, { at: voice.at(4) - 0.4, dur: 0.7, ease: ease.linear });
  tl.tween(hand, 0, { at: voice.on(4, 'allowed') + 0.3, dur: 0.6, ease: ease.linear });
  tl.tween(enter, 1, { at: voice.on(4, 'allowed'), dur: 0.7, ease: ease.move });
  tl.tween(trial, 1, { at: voice.on(4, 'trusting'), dur: 0.6, ease: ease.enter });
  tl.tween(paleness, 1, { at: voice.on(4, 'trusting'), dur: 0.6, ease: ease.enter });
  tl.tween(runs3, 1, { at: voice.on(4, 'three'), dur: 2.4, ease: ease.linear });
  tl.tween(runs3L, 1, { at: voice.on(4, 'three'), dur: 0.5, ease: ease.enter });
  tl.tween(paleness, 0.5, { at: voice.on(4, 'three') + 0.6, dur: 1.8, ease: ease.move });
  tl.tween(runs5, 1, { at: voice.on(4, 'stricter'), dur: 3.0, ease: ease.linear });
  tl.tween(runs5L, 1, { at: voice.on(4, 'five'), dur: 0.5, ease: ease.enter });
  tl.tween(paleness, 0, { at: voice.on(4, 'stricter') + 0.8, dur: 2.0, ease: ease.move });
  tl.tween(trusted, 1, { at: voice.on(4, 'full'), dur: 0.8, ease: ease.enter });

  // line 5 — zoom out: the agent becomes one node of a tree that grows; the losers stay; "archive"
  const tree = tl.channel('tree', 0);
  const toNode = tl.channel('toNode', 0);
  const losers = tl.channel('losers', 0);
  const archiveL = tl.channel('archiveL', 0);
  const edit = tl.channel('edit', 0);
  const scores = tl.channel('scores', 0);
  const learned = tl.channel('learned', 0);
  tl.tween(trial, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(runs3L, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(runs5L, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(toNode, 1, { at: voice.at(5) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(tree, 1, { at: voice.at(5) + 0.4, dur: 2.4, ease: ease.linear });
  const keptL = tl.channel('keptL', 0);
  const sketchL = tl.channel('sketchL', 0);
  tl.tween(sketchL, 1, { at: voice.on(5, 'Every'), dur: 0.6, ease: ease.enter });
  // every node's label: "steers search" or "kept, doesn't steer"; each shows as its node grows
  tl.tween(keptL, 1, { at: voice.on(5, 'losers'), dur: 0.5, ease: ease.enter });
  tl.tween(keptL, 0, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(losers, 1, { at: voice.on(5, 'losers'), dur: 0.5, ease: ease.enter });
  tl.tween(losers, 0, { at: voice.on(5, 'losers') + 1.8, dur: 0.8, ease: ease.linear });
  tl.tween(archiveL, 1, { at: voice.on(5, 'archive'), dur: 0.5, ease: ease.enter });
  tl.tween(edit, 1, { at: voice.on(5, 'edit'), dur: 0.4, ease: ease.enter });
  tl.tween(scores, 1, { at: voice.on(5, 'scores'), dur: 0.4, ease: ease.enter });
  tl.tween(learned, 1, { at: voice.on(5, 'learned'), dur: 0.4, ease: ease.pop });
  tl.tween(edit, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.linear });
  tl.tween(scores, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.linear });
  tl.tween(learned, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.linear });

  // line 6 — zoom on a grey node: worse on average, but the only one that solves one task
  const worse = tl.channel('worse', 0);
  const only = tl.channel('only', 0);
  // no camera move: a loupe grows over the grey node in place, so the whole tree stays inside the stage
  const loupe = tl.channel('loupe', 0);
  tl.tween(cam, CAM_LIFT, { at: voice.at(6) - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(loupe, 1, { at: voice.at(6) - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(worse, 1, { at: voice.on(6, 'worse'), dur: 0.5, ease: ease.enter });
  tl.tween(only, 1, { at: voice.on(6, 'only'), dur: 0.5, ease: ease.enter });
  tl.tween(worse, 0, { at: voice.end(6) + 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(only, 0, { at: voice.end(6) + 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(loupe, 0, { at: voice.end(6) + 0.05, dur: 0.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.end(6) + 0.35, dur: 0.9, ease: ease.move });

  // line 7 — three tinted branches; each one's unique solve gets a ring; "specialist"
  const tint = tl.channel('tint', 0);
  const rings = tl.channel('rings', 0);
  const specL = tl.channel('specL', 0);
  const branchL = tl.channel('branchL', 0);
  tl.tween(tint, 1, { at: voice.on(7, 'none'), dur: 0.8, ease: ease.enter });
  tl.tween(branchL, 1, { at: voice.on(7, 'Different'), dur: 0.6, ease: ease.enter });
  tl.tween(branchL, 0, { at: voice.on(8, 'merges') - 0.4, dur: 0.5, ease: ease.linear });
  tl.tween(rings, 1, { at: voice.on(7, 'specialist'), dur: 0.5, ease: ease.enter });
  tl.tween(specL, 1, { at: voice.on(7, 'specialist'), dur: 0.5, ease: ease.enter });
  tl.tween(specL, 0, { at: voice.at(8) + 0.2, dur: 0.5, ease: ease.linear });

  // line 8 — two specialists slide together and fuse at the crown; the child must hold both sets
  const merge = tl.channel('merge', 0);
  const fuse = tl.channel('fuse', 0);
  const check = tl.channel('check', 0);
  const mergedL = tl.channel('mergedL', 0);
  tl.tween(rings, 0, { at: voice.on(8, 'merges') - 0.3, dur: 0.5, ease: ease.linear });
  const keepL = tl.channel('keepL', 0);
  // they slide together on "merges" and are one by "child"
  tl.tween(merge, 1, { at: voice.on(8, 'merges'), dur: 1.0, ease: ease.move });
  tl.tween(fuse, 1, { at: voice.on(8, 'merges') + 0.8, dur: 0.5, ease: ease.pop });
  tl.tween(mergedL, 1, { at: voice.on(8, 'merges') + 1.0, dur: 0.5, ease: ease.enter });
  const bothL = tl.channel('bothL', 0);
  tl.tween(check, 1, { at: voice.on(8, 'only if'), dur: 1.2, ease: ease.enter });
  tl.tween(bothL, 1, { at: voice.on(8, 'keeps the wins'), dur: 0.5, ease: ease.enter });
  tl.tween(keepL, 1, { at: voice.on(8, 'both parents'), dur: 0.45, ease: ease.enter });
  tl.tween(bothL, 0, { at: voice.at(9) + 0.2, dur: 0.5, ease: ease.linear });

  // line 9 — the tree fills; the merged shell is brightest; it unfolds into a readable diff
  const late = tl.channel('late', 0);
  const crown = tl.channel('crown', 0);
  const diff = tl.channel('diff', 0);
  tl.tween(late, 1, { at: voice.on(9, 'tree'), dur: 1.4, ease: ease.linear });
  tl.tween(crown, 1, { at: voice.on(9, 'harnesses'), dur: 0.8, ease: ease.enter });
  tl.tween(diff, 1, { at: voice.on(9, 'leaves') - 0.1, dur: 0.9, ease: ease.move });

  return {
    tl, life, cam, title, seed, lift, grid, propose, proposeL, fails,
    clickIn, kindL, sweep, marksOut, split, newSolve, kept, keep, pxe,
    unsplit, gridOff, hand, ev1, ev2, ev3, ev4, gather, next, enter, trial, paleness, runs3, runs5, runs3L, runs5L, trusted,
    tree, toNode, losers, archiveL, edit, scores, learned, worse, only, keptL, sketchL, loupe, branchL, keepL,
    tint, rings, specL, merge, fuse, check, mergedL, late, crown, diff, bothL,
  };
}
const scene = buildScene();

/** The model that writes edits: a faint open hand, palm up, reaching in from the right. */
function Hand({ x, y, o, s = 1 }: { x: number; y: number; o: number; s?: number }) {
  if (o <= 0.01) return null;
  const fill = '#d9d3ea';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <circle r={70} fill={`url(#${ID}-wglow)`} opacity={0.35} />
      <g fill={fill} stroke="#7d7697" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
        {/* wrist */}
        <path d="M 34 -2 C 50 -4, 70 -2, 86 2 L 86 26 C 70 30, 50 30, 34 28 Z" fill="#a9a2c2" />
        {/* palm */}
        <path d="M 36 -2 C 20 -6, -6 -6, -24 0 C -34 4, -34 22, -22 26 C 0 32, 22 32, 36 28 Z" />
        {/* four fingers, curled up a little at the tips */}
        <path d="M -22 2 C -38 0, -54 -2, -62 -10 C -66 -14, -60 -20, -54 -16 C -46 -10, -34 -8, -20 -8" />
        <path d="M -24 10 C -42 10, -58 8, -68 2 C -72 -2, -66 -8, -60 -4 C -50 2, -38 2, -24 2" />
        <path d="M -24 18 C -40 20, -56 20, -64 14 C -68 10, -62 4, -56 8 C -48 12, -36 12, -24 12" />
        <path d="M -22 24 C -34 28, -46 28, -54 24 C -58 20, -52 16, -48 18 C -40 22, -32 20, -22 20" />
        {/* thumb */}
        <path d="M 6 -4 C 0 -18, -10 -28, -20 -30 C -26 -30, -26 -24, -22 -20 C -14 -14, -8 -8, -6 -2" />
      </g>
    </g>
  );
}

/** A strip of turn beads that ends in a checker's stamp: one run of an agent. */
function EvidenceStrip({ x, y, beads, end, p, s = 1, o = 1 }: { x: number; y: number; beads: number; end: 'PASS' | 'FAIL'; p: number; s?: number; o?: number }) {
  if (p <= 0.01 || o <= 0.01) return null;
  const pitch = 46;
  const w = beads * pitch + 20;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <line x1={-10} y1={0} x2={-10 + w * clamp(p * 1.4)} y2={0} stroke={DIM} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      {Array.from({ length: beads }, (_, i) => (
        <Bead key={i} id={ID} x={14 + i * pitch} y={0} r={14} icon={i === 0 ? 'think' : 'act'} p={clamp(p * (beads + 2) - i)} />
      ))}
      {s > 0.75 && <Stamp x={14 + beads * pitch + 40} y={0} kind={end} p={clamp(p * (beads + 2) - beads - 0.6)} size={24} rot={-6} />}
    </g>
  );
}

/** A node of the archive: a small shell beside its small grid. */
function Node({
  n,
  o,
  cards,
  grey = 0,
  ringTile = -1,
  ring = 0,
  goldTile = -1,
  gold = 0,
  glow = 0,
  cardGlow = 0,
  gridGlow = 0,
  s = NODE_S,
}: {
  n: { x: number; y: number; solved: Set<number> };
  o: number;
  cards: number;
  grey?: number;
  ringTile?: number;
  ring?: number;
  goldTile?: number;
  gold?: number;
  glow?: number;
  cardGlow?: number;
  gridGlow?: number;
  s?: number;
}) {
  if (o <= 0.01) return null;
  const [ox, oy] = shellOrigin(n, s);
  const cs = kindsWithSkill(cards);
  if (cardGlow > 0.01) cs[cards - 1].glow = cardGlow;
  const k = s / NODE_S;
  const [gx, gy] = miniXY(n, 0, s);
  return (
    <g opacity={o}>
      {gridGlow > 0.01 && (
        <rect x={gx - 12 * k} y={gy - 12 * k} width={MINI * 4 * k + 10 * k} height={MINI * 4 * k + 10 * k} rx={6} fill="none" stroke={INK} strokeWidth={2} opacity={gridGlow} />
      )}
      <g transform={`translate(${ox} ${oy}) scale(${s})`}>
        <ShellCards id={ID} cards={cs} grey={grey} glow={glow} />
      </g>
      {Array.from({ length: N }, (_, i) => {
        const [x, y] = miniXY(n, i, s);
        return (
          <Tile
            key={i}
            id={ID}
            x={x}
            y={y}
            size={(MINI - 3) * k}
            lit={n.solved.has(i) ? 1 : 0}
            glow={i === goldTile ? gold : 0}
            ring={i === ringTile ? ring : 0}
            ringColor={GOLD}
            dim={grey > 0.5 && i !== goldTile ? 0.3 : 0}
          />
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const L = s.get(scene.life) * voice.duration;
  const seed = s.get(scene.seed);
  const lift = s.get(scene.lift);
  const gridP = s.get(scene.grid);
  const propose = s.get(scene.propose);
  const clickIn = s.get(scene.clickIn);
  const sweep = s.get(scene.sweep);
  const marksOut = s.get(scene.marksOut);
  const split = s.get(scene.split);
  const unsplit = s.get(scene.unsplit);
  const enter = s.get(scene.enter);
  const trusted = s.get(scene.trusted);
  const toNode = s.get(scene.toNode);
  const tree = s.get(scene.tree);
  const late = s.get(scene.late);
  const merge = s.get(scene.merge);
  const fuse = s.get(scene.fuse);
  const check = s.get(scene.check);
  const crown = s.get(scene.crown);
  const diff = s.get(scene.diff);
  const tint = s.get(scene.tint);
  const loupe = s.get(scene.loupe);
  const loupeU = smooth(loupe);
  // world point → stage point, through the camera
  const camS = s.get(scene.cam);
  const toScreen = (wx: number, wy: number): Pt => [640 + (wx - camS.x) * camS.k, 360 + (wy - camS.y) * camS.k];

  // ── the close agent: where it stands ──
  const sp = smooth(split);
  const us = smooth(unsplit);
  const tn = smooth(toNode);
  const a1 = node('A1');
  const r0 = NODES[0];
  const nodePose: P = { x: shellOrigin(a1)[0], y: shellOrigin(a1)[1], s: NODE_S };
  const seedPose: P = { x: shellOrigin(r0)[0], y: shellOrigin(r0)[1], s: NODE_S };
  let pose = POSE_A;
  if (lift < 1) pose = lerpPose(seedPose, POSE_A, smooth(lift));
  else if (toNode > 0) pose = lerpPose(POSE_A, nodePose, tn);
  else if (unsplit > 0) pose = lerpPose(POSE_C, POSE_A, us);
  else if (split > 0) pose = lerpPose(POSE_A, POSE_C, sp);

  const miniG: G = { x: miniXY(a1, 0)[0] + 1.5 * MINI, y: miniXY(a1, 0)[1] + 1.5 * MINI, p: MINI };
  let gpos = GRID_A;
  if (toNode > 0) gpos = lerpG(GRID_A, miniG, tn);
  else if (unsplit > 0) gpos = lerpG(GRID_C, GRID_A, us);
  else if (split > 0) gpos = lerpG(GRID_A, GRID_C, sp);

  // the close agent's cards: 5, then the proposed 6th, then the trial 7th
  const cards: CardState[] = kindsWithSkill(7).map((c, i) => {
    if (i < 5) return c;
    if (i === 5) return { ...c, p: clickIn >= 0.98 ? 1 : 0, fresh: 1, glow: bump(span(clickIn, 0.9, 1.6)) };
    return { ...c, p: enter >= 0.98 ? 1 : 0, fresh: 1 };
  });
  const ghostU = s.get(scene.paleness);

  // the proposed card, hovering above the shell, then clicking in
  const g5 = slotGeom(5);
  const g6 = slotGeom(6);
  const hover: Pt = [560, 150];
  const bob = Math.sin(L * 2.2) * 4;
  const target5: Pt = [pose.x + g5.cx * pose.s, pose.y + g5.cy * pose.s];
  const ci = smooth(clickIn);
  const cardX = lerp(lerp(hover[0] + 80, hover[0], smooth(propose)), target5[0], ci);
  const cardY = lerp(lerp(hover[1] - 100, hover[1], smooth(propose)) + bob * (1 - ci), target5[1], ci);
  const cardS = lerp(1, pose.s, ci);
  const cardRot = lerp(-8, g5.rot, ci);
  // the next edit (lines 3 and 4): it grows out of the evidence in the model's hand
  const next = s.get(scene.next);
  const target6: Pt = [pose.x + g6.cx * pose.s, pose.y + g6.cy * pose.s];
  const en = smooth(enter);
  const nU = smooth(next);
  const nX = lerp(lerp(HAND[0] - 40, hover[0], nU), target6[0], en);
  const nY = lerp(lerp(HAND[1] - 10, hover[1], nU) + bob * (1 - en) * nU, target6[1], en);
  const nS = lerp(lerp(0.2, 1, nU), pose.s, en);
  const nRot = lerp(-8, g6.rot, en);

  const showClose = toNode < 0.999;
  const crabO = 1 - span(toNode, 0.1, 0.6);

  // the grid of the close agent
  const marks: ReactElement[] = [];
  const tiles: ReactElement[] = [];
  const sweepX = lerp(GRID_A.x - 2.3 * GRID_A.p, GRID_A.x + 2.3 * GRID_A.p, sweep);
  const gridOff = s.get(scene.gridOff);
  const fails = s.get(scene.fails);
  const newSolve = s.get(scene.newSolve);
  const kept = s.get(scene.kept);
  if (showClose) {
    for (let i = 0; i < N; i++) {
      const [x, y] = gridXY(gpos, i);
      const appear = lift >= 1 ? clamp(gridP * 2 - ((i % 4) + Math.floor(i / 4)) / 7) : 0;
      const size = gpos.p * 0.8;
      let ring = 0;
      let ringColor = INK;
      if (i === 2 && fails > 0.01) {
        ring = fails * (0.6 + 0.4 * Math.abs(Math.sin(L * 4)));
        ringColor = BAD;
      }
      if (i === 2 && newSolve > 0.01 && unsplit < 0.01) {
        ring = newSolve;
        ringColor = GOOD;
      }
      if (ROOT.has(i) && kept > 0.01) {
        ring = kept;
        ringColor = INK;
      }
      const lit = ROOT.has(i) ? 1 : i === 2 ? newSolve : i === 13 ? trusted : 0;
      tiles.push(<Tile key={i} id={ID} x={x} y={y} size={size} lit={lit} o={(toNode > 0 ? 1 : appear) * (1 - gridOff)} glow={i === 13 ? bump(trusted) : 0} ring={ring} ringColor={ringColor} />);
      if (sweep > 0.01 && marksOut < 0.99) {
        const reached = clamp((sweepX - x) / 30);
        if (reached > 0) marks.push(<Mark key={`m${i}`} x={x + size * 0.36} y={y - size * 0.36} ok={A.has(i)} p={reached * (1 - marksOut)} size={12} />);
      }
    }
  }
  // runs: ghost copies of the grid peel off it and pass into the pale child, three light ones, then five heavier
  const ghostEls: ReactElement[] = [];
  const runs3 = s.get(scene.runs3);
  const runs5 = s.get(scene.runs5);
  const runSets: [number, number, number, number][] = [
    [runs3, 3, 0.6, 0],
    [runs5, 5, 0.95, 3],
  ];
  if (showClose) {
    const [scx, scy] = [pose.x + 120 * pose.s, pose.y - 80 * pose.s];
    for (const [rp, n, heavy, seedK] of runSets) {
      if (rp <= 0.001 || rp >= 0.999) continue;
      for (let k = 0; k < n; k++) {
        const u = clamp(rp * (n + 1.2) - k * 1.0, 0, 1.2) / 1.2;
        if (u <= 0.01 || u >= 0.99) continue;
        const m = smooth(u);
        const g: G = { x: lerp(GRID_A.x, scx, m), y: lerp(GRID_A.y, scy, m) - Math.sin(Math.PI * u) * 50, p: lerp(GRID_A.p, 22, m) };
        const o = heavy * Math.sin(Math.PI * u);
        if (heavy > 0.6) {
          ghostEls.push(
            <rect key={`f${seedK}-${k}`} x={g.x - 2.1 * g.p} y={g.y - 2.1 * g.p} width={4.2 * g.p} height={4.2 * g.p} rx={g.p * 0.3} fill="none" stroke={INK} strokeWidth={2.5} opacity={o} />,
          );
        }
        // a screening run sees only a slice of the tasks, a different slice each time; a confirming run sees them all
        const slice = heavy > 0.6 ? null : SLICES[k % SLICES.length];
        if (slice) {
          ghostEls.push(
            <rect key={`o${seedK}-${k}`} x={g.x - 2.1 * g.p} y={g.y - 2.1 * g.p} width={4.2 * g.p} height={4.2 * g.p} rx={g.p * 0.3} fill="none" stroke={INK} strokeWidth={1.5} strokeDasharray="5 5" opacity={o * 0.8} />,
          );
        }
        for (let i = 0; i < N; i++) {
          if (slice && !slice.includes(Math.floor(i / 4))) continue;
          const [x, y] = gridXY(g, i);
          const base = A.has(i);
          const noisy = (i * 7 + (k + seedK) * 5) % 9 === 0;
          ghostEls.push(<Tile key={`${seedK}-${k}-${i}`} id={ID} x={x} y={y} size={g.p * 0.8} lit={base !== noisy ? 1 : 0} o={slice ? Math.min(1, o * 1.6) : o} />);
        }
        // on the task list itself, the slice this run takes is outlined as it leaves
        if (slice) {
          const top = GRID_A.y + (slice[0] - 2) * GRID_A.p + 2;
          const h = slice.length * GRID_A.p - 4;
          ghostEls.push(
            <rect key={`s${k}`} x={GRID_A.x - 2 * GRID_A.p} y={top} width={4 * GRID_A.p} height={h} rx={12} fill="none" stroke={SHELL_HI} strokeWidth={3} opacity={bump(clamp(u * 1.25))} />,
          );
        }
      }
    }
  }

  // the parent, during the side-by-side
  const parentO = sp * (1 - us);
  const parentPose = lerpPose(POSE_C, POSE_P, sp);
  const parentGrid = lerpG(GRID_C, GRID_P, sp);

  // ── the tree ──
  const grown = (n: TreeNode) => (LATE.includes(n) ? clamp((late - n.at) * 4) : n.key === 'A1' ? (toNode >= 0.999 ? 1 : 0) : clamp((tree - n.at) * 4));
  const linkGrow = (n: TreeNode) => (LATE.includes(n) ? clamp((late - n.at) * 4) : clamp((tree - n.at) * 4));
  const losers = s.get(scene.losers);
  const edit = s.get(scene.edit);
  const scores = s.get(scene.scores);
  const learned = s.get(scene.learned);
  const worse = s.get(scene.worse);
  const only = s.get(scene.only);
  const rings = s.get(scene.rings);
  const ringTileOf: Record<string, number> = { A1: 13, B: 5, C1: 15 };
  const c1 = node('C1');
  const a2 = node('A2');
  const mg = smooth(merge);
  const treeVisible = tree > 0.01 || toNode > 0.5;
  const mergedNode = { x: MERGE_AT[0], y: MERGE_AT[1], solved: MERGED };
  const MS = NODE_S * 1.2;

  const links: ReactElement[] = [];
  const sparks: ReactElement[] = [];
  if (treeVisible) {
    const addLink = (key: string, a: Pt, b: Pt, grow: number, color: string, w: number) => {
      if (grow <= 0.01) return;
      const end = cubic(a, b, grow);
      links.push(<path key={`d${key}`} d={linkPath(a, end)} fill="none" stroke="#1a1410" strokeWidth={w + 5} strokeLinecap="round" opacity={0.8} />);
      links.push(<path key={`k${key}`} d={linkPath(a, end)} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" opacity={0.85} />);
      if (grow >= 1) {
        // a spark that climbs the branch: the tree is alive
        const ph = (L * 0.22 + (key.charCodeAt(0) * 0.137 + key.length * 0.31)) % 1;
        const [sx, sy] = cubic(a, b, ph);
        sparks.push(<circle key={`s${key}`} cx={sx} cy={sy} r={3.2} fill="#fff6e0" opacity={0.75 * Math.sin(Math.PI * ph)} />);
      }
    };
    for (const n of ALL) {
      if (!n.parent) continue;
      const [a, b] = linkEnds(node(n.parent), n);
      const color = tint > 0.01 ? (tint >= 1 ? n.tint : n.tint) : BARK;
      addLink(n.key, a, b, linkGrow(n), tint > 0.01 ? color : BARK, 4 + 2 * tint);
    }
    if (fuse > 0.01) {
      addLink('mA', [a1.x, a1.y - 34], [MERGE_AT[0], MERGE_AT[1] + 40], fuse, TEAL, 6);
      addLink('mC', [c1.x, c1.y - 34], [MERGE_AT[0], MERGE_AT[1] + 40], fuse, ORANGE, 6);
    }
  }

  const diffU = smooth(diff);
  // the diff card: clear of the merged shell's grid on its left and of the C1 to C1a branch under its right corner
  const DIFF = { x: 704, y: 34, w: 316, h: 150 };
  const closeLabelO = (lift >= 1 ? gridP : 0) * (1 - sp) * (1 - tn) + (unsplit > 0 ? us * (1 - tn) : 0);

  return (
    <g>
      <Defs id={ID} />
      <Camera {...s.get(scene.cam)}>
        {/* the small seed tree at the start */}
        {seed > 0.01 && lift < 1 && (
          <g opacity={seed * (1 - span(lift, 0.2, 0.7))}>
            {[NODES[1], NODES[2], NODES[3]].map((n) => {
              const [a, b] = linkEnds(r0, n);
              return <path key={n.key} d={linkPath(a, b)} stroke={BARK} strokeWidth={4} fill="none" opacity={0.8} strokeLinecap="round" />;
            })}
            {[NODES[1], NODES[2], NODES[3]].map((n) => (
              <Node key={n.key} n={n} o={1} cards={n.cards} />
            ))}
            <Node n={r0} o={1 - span(lift, 0, 0.15)} cards={5} />
          </g>
        )}
        <Label x={600} y={180} text="DarwinX" size={72} weight={800} o={s.get(scene.title)} />

        {/* the archive tree */}
        {treeVisible && (
          <g>
            <g opacity={1 - 0.62 * loupeU}>
              {links}
              {sparks}
            </g>
            {ALL.map((n) => {
              const o = grown(n) * (n.key === 'A2' ? 1 : 1 - 0.62 * loupeU);
              if (o <= 0.01) return null;
              const isA2 = n.key === 'A2';
              return (
                <g key={n.key}>
                  {n.grey && losers > 0.01 && <circle cx={n.x + 20} cy={n.y} r={80} fill={`url(#${ID}-wglow)`} opacity={losers * 0.5} />}
                  {ringTileOf[n.key] !== undefined && rings > 0.01 && <circle cx={n.x + 30} cy={n.y} r={90} fill={`url(#${ID}-gglow)`} opacity={rings * 0.35} />}
                  <Node
                    n={n}
                    o={o * (1 - 0.6 * ((n.key === 'A1' || n.key === 'C1') && merge > 0.01 ? bump(merge) : 0))}
                    cards={n.cards}
                    grey={n.grey ? 1 : 0}
                    ringTile={ringTileOf[n.key] ?? (isA2 ? 11 : -1)}
                    ring={ringTileOf[n.key] !== undefined ? rings : isA2 ? only : 0}
                    goldTile={isA2 ? 11 : -1}
                    gold={isA2 ? only : 0}
                    cardGlow={n.key === 'A' ? edit : 0}
                    gridGlow={n.key === 'A' ? scores : isA2 ? worse : 0}
                  />
                </g>
              );
            })}
            {/* two specialists' copies sliding to the crown */}
            {merge > 0.01 &&
              fuse < 0.99 &&
              [a1, c1].map((n) => (
                <g key={`m${n.key}`} opacity={1 - fuse}>
                  <Node n={{ x: lerp(n.x, MERGE_AT[0], mg), y: lerp(n.y, MERGE_AT[1], mg), solved: n.solved }} o={0.95} cards={n.cards} glow={0.6} />
                </g>
              ))}
            {/* "what was learned": a small note beside node A */}
            {learned > 0.01 && (
              <g transform={`translate(${node('A').x - 86} ${node('A').y - 4}) scale(${0.6 + 0.4 * learned})`} opacity={clamp(learned * 2)}>
                <path d="M -18 -22 L 10 -22 L 18 -14 L 18 22 L -18 22 Z" fill="#fff4c2" stroke="#c9b26a" strokeWidth={1.5} />
                <line x1={-11} y1={-8} x2={11} y2={-8} stroke="#8a7a40" strokeWidth={2} />
                <line x1={-11} y1={2} x2={11} y2={2} stroke="#8a7a40" strokeWidth={2} />
                <line x1={-11} y1={12} x2={4} y2={12} stroke="#8a7a40" strokeWidth={2} />
              </g>
            )}
            {/* the merged child at the crown */}
            {fuse > 0.01 && (
              <g>
                <circle cx={MERGE_AT[0] + 20} cy={MERGE_AT[1]} r={120} fill={`url(#${ID}-gglow)`} opacity={0.3 * fuse + 0.45 * crown} />
                <Node n={mergedNode} o={fuse} cards={9} glow={0.4 + 0.6 * crown} s={MS} />
                {/* the gate: each parent's wins, in its branch colour, are all still lit in the child */}
                {check > 0.01 &&
                  [...MERGED].map((i) => {
                    const fromA = A1.has(i);
                    const fromC = C1.has(i);
                    const [x, y] = miniXY(mergedNode, i, MS);
                    const u = fromA && !fromC ? clamp(check * 2) : !fromA && fromC ? clamp(check * 2 - 0.6) : clamp(check * 2 - 0.3);
                    const c = fromA && !fromC ? TEAL : !fromA && fromC ? ORANGE : INK;
                    return <rect key={i} x={x - 8} y={y - 8} width={16} height={16} rx={3} fill="none" stroke={c} strokeWidth={2.2} opacity={u} />;
                  })}
                <Stamp x={MERGE_AT[0] - 150} y={MERGE_AT[1] + 30} kind="KEEP" p={s.get(scene.keepL)} size={22} rot={-8} />
                <Label x={MERGE_AT[0] - 70} y={MERGE_AT[1] - 16} text="merged" size={30} color={GOLD} anchor="end" o={s.get(scene.mergedL)} />
                <Label x={MERGE_AT[0] + 150} y={MERGE_AT[1] - 14} text="keeps both" size={24} color={GOOD} anchor="start" o={s.get(scene.bothL)} />
                <Label x={MERGE_AT[0] + 150} y={MERGE_AT[1] + 18} text="parents' wins" size={24} color={GOOD} anchor="start" o={s.get(scene.bothL)} />
              </g>
            )}
            {/* every node says what it is: trusted and steering, or kept for what it taught */}
            {s.get(scene.keptL) > 0.01 &&
              NODES.map((n) => (
                <Label
                  key={`l${n.key}`}
                  x={n.x + 25}
                  y={n.y + 60}
                  text={n.grey ? "kept, doesn't steer" : '5-run pass: steers'}
                  size={20}
                  color={n.grey ? DIM : SHELL_HI}
                  weight={600}
                  o={s.get(scene.keptL) * grown(n)}
                  halo
                />
              ))}
            {/* the branches, in the paper's own words */}
            <Label x={285} y={194} text="numerical ML" size={24} color={TEAL} o={s.get(scene.branchL)} halo />
            <Label x={665} y={194} text="database/data" size={24} color={VIOLET} o={s.get(scene.branchL)} halo />
            <Label x={1112} y={194} text="low-level systems" size={24} color={ORANGE} o={s.get(scene.branchL)} halo />
            {/* "specialist" beside one gold ring (C1's corner tile), well below the row of branch names, a short pointer to it */}
            {s.get(scene.specL) > 0.01 &&
              (() => {
                const [rx, ry] = miniXY(c1, ringTileOf.C1);
                const o = s.get(scene.specL);
                const from: Pt = [SPEC_AT[0] - 58, SPEC_AT[1] - 22];
                const to: Pt = [rx + 9, ry + 9];
                return (
                  <g opacity={o}>
                    <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="#0c0a08" strokeWidth={7} strokeLinecap="round" />
                    <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" />
                    <circle cx={to[0]} cy={to[1]} r={3.5} fill={GOLD} />
                  </g>
                );
              })()}
            <Label x={SPEC_AT[0]} y={SPEC_AT[1]} text="specialist" size={28} color={GOLD} o={s.get(scene.specL)} halo />
          </g>
        )}

        {/* the parent, beside the child */}
        {parentO > 0.01 && (
          <g opacity={parentO}>
            <g transform={`translate(${parentPose.x} ${parentPose.y}) scale(${parentPose.s})`}>
              <ShellCards id={ID} cards={kindsWithSkill(5)} />
            </g>
            <Crab id={ID} x={parentPose.x} y={parentPose.y} s={parentPose.s} frost={1} life={L} />
            {Array.from({ length: N }, (_, i) => {
              const [x, y] = gridXY(parentGrid, i);
              return <Tile key={i} id={ID} x={x} y={y} size={parentGrid.p * 0.8} lit={ROOT.has(i) ? 1 : 0} ring={ROOT.has(i) ? kept : 0} />;
            })}
            <Label x={POSE_P.x + 40} y={74} text="parent" size={30} />
            <Label x={POSE_C.x + 40} y={74} text="child" size={30} />
            <path d="M 560 300 L 700 300 M 688 289 L 702 300 L 688 311" stroke={INK} strokeWidth={3} fill="none" opacity={0.7} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        <Label x={GRID_C.x} y={GRID_C.y + 106} text="+1 new" size={28} color={GOOD} o={newSolve * (1 - us) * (split > 0.5 ? 1 : 0)} />
        <Label x={630} y={370} text="almost none lost" size={26} color={INK} o={kept} />
        <Label x={630} y={430} text="preserve-and-extend" size={32} weight={700} color={SHELL} o={s.get(scene.pxe)} />
        <Stamp x={1130} y={250} kind="KEEP" p={s.get(scene.keep)} size={28} rot={-10} />

        {/* the close agent */}
        {showClose && (
          <g>
            {sweep > 0.01 && sweep < 0.99 && (
              <rect x={sweepX - 18} y={GRID_A.y - 2.2 * GRID_A.p} width={36} height={4.4 * GRID_A.p} rx={18} fill={INK} opacity={0.16 * bump(sweep)} />
            )}
            {tiles}
            {marks}
            <g transform={`translate(${pose.x} ${pose.y}) scale(${pose.s})`}>
              <ShellCards id={ID} cards={cards} ghost={ghostU} glow={bump(trusted) * 0.8} />
            </g>
            <Crab id={ID} x={pose.x} y={pose.y} s={pose.s} frost={1} life={L} o={crabO} />
            {ghostEls}
          </g>
        )}
        <Label x={GRID_A.x} y={GRID_A.y - 2.5 * GRID_A.p} text="tasks" size={30} o={closeLabelO * (1 - gridOff)} />
        <Example x={GRID_A.x} y={GRID_A.y + 2.4 * GRID_A.p} o={closeLabelO * (1 - gridOff)} text="an illustration: made-up tasks" />
        <Label x={90} y={92} text="three runs, changing subsets: screen" size={28} anchor="start" color={SHELL_HI} o={s.get(scene.runs3L)} />
        <Label x={90} y={136} text="five runs, full suite: confirm" size={28} anchor="start" color={INK} o={s.get(scene.runs5L)} />

        {/* the model, and the evidence it reads */}
        <Hand x={HAND[0]} y={HAND[1]} o={s.get(scene.hand)} s={1.35} />
        <Label x={HAND[0] + 14} y={HAND[1] + 74} text="model" size={28} o={s.get(scene.hand)} />
        {EVIDENCE.map((e, i) => {
          const p = s.get(i === 0 ? scene.ev1 : i === 1 ? scene.ev2 : i === 2 ? scene.ev3 : scene.ev4);
          if (p <= 0.01) return null;
          const g = smooth(s.get(scene.gather));
          const slide = (1 - smooth(clamp(p * 1.4))) * 90;
          const x = lerp(EV_X + slide, HAND[0] - 30, g);
          const y = lerp(e.y, HAND[1], g);
          return (
            <g key={i}>
              <EvidenceStrip x={x} y={y} beads={e.beads} end={e.end} p={p} s={lerp(1, 0.15, g)} o={1 - span(g, 0.6, 1)} />
              {e.label && <Label x={EV_X} y={e.ly} text={e.label} size={26} anchor="start" color={e.end === 'FAIL' ? BAD : i === 1 ? GOOD : INK} o={clamp(p * 2) * (1 - clamp(g * 6))} />}
            </g>
          );
        })}

        {/* the proposed card */}
        {propose > 0.01 && clickIn < 0.98 && (
          <g transform={`translate(${cardX} ${cardY}) rotate(${cardRot}) scale(${cardS})`} opacity={clamp(propose * 2)}>
            <rect x={-g5.w / 2 - 8} y={-g5.h / 2 - 8} width={g5.w + 16} height={g5.h + 16} rx={18} fill={SHELL_HI} opacity={0.3} />
            <rect x={-g5.w / 2} y={-g5.h / 2} width={g5.w} height={g5.h} rx={14} fill={`url(#${ID}-cardnew)`} stroke={SHELL_HI} strokeWidth={2} />
            <path d="M -9 0 L -3 7 L 10 -7" stroke="#9e2f55" strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        <Label x={600} y={62} text="one small addition" size={28} color={SHELL_HI} anchor="start" o={s.get(scene.proposeL)} />
        <Label x={600} y={96} text="proposed by a model" size={22} color={DIM} anchor="start" o={s.get(scene.proposeL)} />
        <Label x={600} y={62} text="a new skill or tool" size={28} color={SHELL_HI} anchor="start" o={s.get(scene.kindL)} />
        {next > 0.01 && enter < 0.98 && (
          <g transform={`translate(${nX} ${nY}) rotate(${nRot}) scale(${nS})`} opacity={clamp(next * 2)}>
            <rect x={-g6.w / 2 - 8} y={-g6.h / 2 - 8} width={g6.w + 16} height={g6.h + 16} rx={16} fill={SHELL_HI} opacity={0.3} />
            <rect x={-g6.w / 2} y={-g6.h / 2} width={g6.w} height={g6.h} rx={12} fill={`url(#${ID}-cardnew)`} stroke={SHELL_HI} strokeWidth={2} />
          </g>
        )}

        {/* the diff, unfolded from the merged shell, top first, so its caption is there as it opens */}
        {diffU > 0.01 && (
          <g opacity={diffU}>
            <path d={`M ${MERGE_AT[0] + 120} ${MERGE_AT[1] - 10} L ${DIFF.x} ${DIFF.y + DIFF.h / 2}`} stroke={INK} strokeWidth={2} opacity={0.5} />
            <rect x={DIFF.x} y={DIFF.y} width={DIFF.w} height={Math.max(4, DIFF.h * diffU)} rx={16} fill="#17130f" stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
            {/* its caption is the first thing written on it, as the card opens */}
            <Label x={DIFF.x + DIFF.w / 2} y={DIFF.y + 27} text="an illustration, not a real diff" size={20} color={DIM} weight={600} italic o={span(diffU, 0.28, 0.5)} />
            {diffU > 0.6 && <line x1={DIFF.x + 16} y1={DIFF.y + 46} x2={DIFF.x + DIFF.w - 16} y2={DIFF.y + 46} stroke={INK} strokeOpacity={0.25 * span(diffU, 0.6, 0.9)} strokeWidth={1.5} />}
            {diffU > 0.9 && (
              <g opacity={span(diffU, 0.9, 1)}>
                <text x={DIFF.x + 22} y={DIFF.y + 80} fontSize={26} fontFamily={FONT} fontWeight={700} fill={GOOD}>
                  + skill
                </text>
                <text x={DIFF.x + 22} y={DIFF.y + 110} fontSize={26} fontFamily={FONT} fontWeight={700} fill={GOOD}>
                  + skill
                </text>
                <text x={DIFF.x + 22} y={DIFF.y + 137} fontSize={22} fontFamily={FONT} fontWeight={500} fill={DIM}>
                  nothing removed
                </text>
              </g>
            )}
            <Label x={DIFF.x + DIFF.w - 18} y={DIFF.y + 72} text="a diff" size={26} anchor="end" color={INK} o={span(diff, 0.9, 1)} />
          </g>
        )}
      </Camera>
      <Label x={1210} y={500} text="archive" size={40} weight={700} anchor="end" o={s.get(scene.archiveL) * (1 - 0.62 * loupeU)} />
      <Example x={1210} y={546} o={s.get(scene.sketchL) * (1 - 0.62 * loupeU)} text="a sketch of an archive" anchor="end" />
      {/* the magnifier: opened in the empty space below the lifted tree, a thin line back to the grey shell it zooms */}
      {loupe > 0.01 &&
        (() => {
          const lu = smooth(loupe);
          // it opens from a small panel, and on closing it is gone before it has shrunk empty
          const o = span(loupe, 0.55, 0.85);
          const [ax, ay] = toScreen(a2.x + 50, a2.y + 48);
          const box = { x: INSET.x, y: INSET.y, w: INSET.w * lerp(0.4, 1, lu), h: INSET.h * lerp(0.4, 1, lu) };
          const k = 1.5;
          const nn = { x: INSET.x + 120, y: INSET.y + INSET.h / 2 - 2, solved: a2.solved };
          const gcx = nn.x + (54 + 1.5 * MINI) * k;
          return (
            <g opacity={o}>
              <line x1={ax} y1={ay} x2={ax} y2={INSET.y} stroke={INK} strokeWidth={2} opacity={0.75 * lu} />
              <circle cx={ax} cy={ay} r={5} fill={INK} opacity={lu} />
              <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={22} fill="#0e0c0b" opacity={0.96} stroke={INK} strokeOpacity={0.7} strokeWidth={2.5} />
              {lu > 0.9 && (
                <g opacity={span(lu, 0.9, 1)}>
                  <Node n={nn} o={1} cards={a2.cards} grey={1} ringTile={11} ring={only} goldTile={11} gold={only} gridGlow={worse} s={NODE_S * k} />
                  <Label x={INSET.x + 300} y={INSET.y + 62} text="worse on average" size={22} color={DIM} anchor="start" o={worse} />
                  <Label x={INSET.x + 300} y={INSET.y + 112} text="only this one" size={24} color={GOLD} anchor="start" o={only} />
                  {only > 0.01 && <line x1={gcx + 30} y1={INSET.y + 112} x2={INSET.x + 290} y2={INSET.y + 112} stroke={GOLD} strokeWidth={2} opacity={only * 0.8} />}
                </g>
              )}
            </g>
          );
        })()}
    </g>
  );
}
export const vizScene = () => scene;

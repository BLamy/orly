// Two Models, One Log, chapter 4: the cloud-only bill as a tall blue column shrinks, the score gauge slips, two
// conversations with the same share at home end far apart, and in the paper's handoff case two named settings are set
// to the same value as the thread frays. Last frame: the missing order explained at home (an example) beside the
// paper's frayed thread, still unsolved.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  BLUE,
  BLUE_HI,
  COPPER,
  CREAM,
  CastDefs,
  Chips,
  Cube,
  DIM,
  Dial,
  Example,
  FONT,
  Glow,
  Grid,
  INK,
  Label,
  ROSE,
  Thread,
  Tower,
  VBrace,
  along,
  clamp,
  curvePts,
  cut,
  lerp,
  mix,
  pos,
  stag,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'two-models-one-log-4';

// ── the column: the cloud-only bill, 400 px = 100% ──
const COL = { x0: 405, x1: 535, base: 500, full: 400 };
const DEPTH = 14;
const KEPT = [30, 38, 26, 34, 28, 29.56, 44]; // 229.56 = 57.39% (tokens fell 42.61%)
const PEELED = [24, 30, 22, 28.44, 26, 40]; // 170.44
const ALL = [...KEPT, ...PEELED];
const KEPT_H = KEPT.reduce((a, b) => a + b, 0);
const yOfPct = (p: number) => COL.base - (p / 100) * COL.full;
const BILL_AFTER = 100 - 38.05;
const TOK_X = 296; // the right edge of the big -43% and -38%
const TOK_Y = 150;
const BILL_Y = yOfPct(BILL_AFTER) + 46;

// ── the gauge, 0..100 ──
const G = { x: 700, base: 500, top: 100 };
const gy = (score: number) => G.base - (score / 100) * (G.base - G.top);
const NUM_X = G.x + 52;

// ── the two thin columns (scenarios 03 and 04): 9 turns, the lower 6 (two thirds) at home ──
const THIN = [790, 930];
const THIN_W = 60;
const HOME_TURNS = [0, 1, 2, 3, 4, 5];
const THIN_AFTER = [51.0, 2.0]; // Figure 7: cloud tokens as % of each one's own cloud-only baseline
const top0 = COL.base - (THIN_AFTER[0] / 100) * COL.full;
const top1 = COL.base - (THIN_AFTER[1] / 100) * COL.full;
const HOME_TOP = COL.base - (COL.full * HOME_TURNS.length) / 9;

// ── the paper's handoff: a cloud block to a laptop block, two named settings on the thread ──
const HB = { x: 1062, y: 440, w: 72, h: 40 };
const HA = { x: 798, y: 440, w: 72, h: 40 };
const HAND: Pt[] = curvePts([HB.x - 30, HB.y - HB.h / 2], [HA.x + 30, HA.y - HA.h / 2], -320, 60);
const APEX = HAND[30];
// the card of two settings stands off the thread, up and left, so only the laptop's lines reach its dials
const DIALS = { x: 728, y: 160, w: 350, h: 172, dx: 86 };
const ONE = -1.15; // the mark labelled "one"
// the grade's three parts (the composite's weights), beside the gauge
const PARTS = [
  { text: 'task completion 40%', w: 40 },
  { text: 'correctness and grounding 40%', w: 40 },
  { text: 'continuity and revision 20%', w: 20 },
];
const PART_BAR = { x: 762, y: 268, w: 26, h: 200 };
const LBL_Y = 160; // where the thread's labels sit, above it

// ── the last frame: the missing order explained at home (an example) ──
const CARD = { x: 448, y: 160, w: 74, h: 42 };
const HOME_CARD = { x: 284, y: 396 };
const LAP = { x0: 56, y0: 330, x1: 360, y1: 540 };

const TOWER = { x: 1160, top: 84, h: 230, w: 76 };
const CUBE = { x: 136, y: 470, s: 60 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const build = tl.channel('build', 0);
  const colLbl = tl.channel('colLbl', 0);
  const cubeOn = tl.channel('cubeOn', 0);
  const names = tl.channel('names', 0);
  const hybridLbl = tl.channel('hybridLbl', 0);
  const turns = tl.channel('turns', 0);
  const turnsLbl = tl.channel('turnsLbl', 0);
  const convLbl = tl.channel('convLbl', 0);
  const gauge = tl.channel('gauge', 0);
  const ticks = tl.channel('ticks', 0);
  const judge = tl.channel('judge', 0);
  const peel = tl.channel('peel', 0);
  const tokLbl = tl.channel('tokLbl', 0);
  const bill = tl.channel('bill', 100);
  const billOp = tl.channel('billOp', 0);
  const billLbl = tl.channel('billLbl', 0);
  const pinOp = tl.channel('pinOp', 0);
  const p2 = tl.channel('p2', 0);
  const grpA = tl.channel('grpA', 1);
  const namesA = tl.channel('namesA', 0);
  const n96 = tl.channel('n96', 0);
  const n86 = tl.channel('n86', 0);
  const split = tl.channel('split', 0);
  const grpB = tl.channel('grpB', 0);
  const n96b = tl.channel('n96b', 0);
  const n78 = tl.channel('n78', 0);
  const gapGlow = tl.channel('gapGlow', 0);
  const bracket = tl.channel('bracket', 0);
  const card = tl.channel('card', 0);
  const grade = tl.channel('grade', 0);
  const explLbl = tl.channel('explLbl', 0);
  const fan = tl.channel('fan', 0);
  const lapHi = tl.channel('lapHi', 0);
  const thin = tl.channel('thin', 0);
  const baseLbl = tl.channel('baseLbl', 0);
  const tint = tl.channel('tint', 0);
  const shareLbl = tl.channel('shareLbl', 0);
  const shrink0 = tl.channel('shrink0', 0);
  const shrink1 = tl.channel('shrink1', 0);
  const pct = tl.channel('pct', 0);
  const apart = tl.channel('apart', 0);
  const beads = tl.channel('beads', 0);
  const ribbons = tl.channel('ribbons', 0);
  const callsLbl = tl.channel('callsLbl', 0);
  const outLbl = tl.channel('outLbl', 0);
  const whole = tl.channel('whole', 0);
  const thread = tl.channel('thread', 0);
  const dials = tl.channel('dials', 0);
  const nameA = tl.channel('nameA', 0);
  const nameB = tl.channel('nameB', 0);
  const same = tl.channel('same', 0);
  const oneLbl = tl.channel('oneLbl', 0);
  const fray = tl.channel('fray', 0);
  const sameLbl = tl.channel('sameLbl', 0);
  const futureLbl = tl.channel('futureLbl', 0);
  const frayGlow = tl.channel('frayGlow', 0);
  const rulers = tl.channel('rulers', 0);
  const later = tl.channel('later', 0);
  const colGlow = tl.channel('colGlow', 0);
  const estLbl = tl.channel('estLbl', 0);
  const lostLbl = tl.channel('lostLbl', 0);
  const marks = tl.channel('marks', 0);
  const lap = tl.channel('lap', 0);
  const goHome = tl.channel('goHome', 0);
  const intact = tl.channel('intact', 0);
  const exampleLbl = tl.channel('exampleLbl', 0);
  const unsolved = tl.channel('unsolved', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — hybrid against cloud-only, 79 turns from nine of ten conversations, graded blind by an AI judge
  tl.tween(build, 1, { at: 0.2, dur: 2.4, ease: ease.move });
  tl.tween(gauge, 1, { at: 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(cubeOn, 1, { at: voice.on(0, 'hybrid'), dur: 0.8, ease: ease.enter });
  tl.tween(hybridLbl, 1, { at: voice.on(0, 'hybrid'), dur: 0.5, ease: ease.enter });
  tl.tween(names, 1, { at: voice.on(0, 'where'), dur: 0.6, ease: ease.enter });
  tl.tween(colLbl, 1, { at: voice.on(0, 'cloud-only'), dur: 0.5, ease: ease.enter });
  tl.tween(turns, 1, { at: voice.on(0, '79'), dur: 1.2, ease: ease.linear });
  tl.tween(turnsLbl, 1, { at: voice.on(0, '79'), dur: 0.5, ease: ease.enter });
  tl.tween(convLbl, 1, { at: voice.on(0, 'nine of ten'), dur: 0.5, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(0, 'graded'), dur: 1.4, ease: ease.move });
  tl.tween(judge, 1, { at: voice.on(0, 'AI judge'), dur: 0.5, ease: ease.enter });
  tl.tween(pinOp, 1, { at: voice.on(0, 'graded') + 1.1, dur: 0.5, ease: ease.enter });

  // 1 — fewer cloud tokens; a smaller bill
  tl.tween(colLbl, 0, { at: voice.on(1, 'fewer') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(hybridLbl, 0, { at: voice.on(1, 'fewer') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(peel, 1, { at: voice.on(1, 'fewer'), dur: 2.0, ease: ease.move });
  tl.tween(tokLbl, 1, { at: voice.on(1, '43'), dur: 0.5, ease: ease.enter });
  tl.tween(billOp, 1, { at: voice.on(1, 'estimated'), dur: 0.5, ease: ease.enter });
  tl.tween(bill, BILL_AFTER, { at: voice.on(1, 'bill fell'), dur: 1.2, ease: ease.move });
  tl.tween(billLbl, 1, { at: voice.on(1, '38'), dur: 0.5, ease: ease.enter });
  tl.tween(turnsLbl, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(convLbl, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(turns, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(names, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter });

  // 2 — quality fell too: the hybrid pin leaves the cloud-only one behind, 96 to 86
  tl.tween(tokLbl, 0, { at: voice.at(2) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(billLbl, 0, { at: voice.at(2) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(billOp, 0, { at: voice.at(2) - 0.2, dur: 0.5, ease: ease.enter });
  // framed so the foot of the column and of the gauge stay above the captions
  tl.tween(cam, { x: 625, y: 310, k: 1.3 }, { at: voice.at(2) - 0.2, dur: 1.4, ease: ease.move });
  tl.tween(p2, 1, { at: voice.on(2, 'fell too'), dur: 1.4, ease: ease.move });
  tl.tween(namesA, 1, { at: voice.on(2, 'fell too') + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(n96, 1, { at: voice.on(2, 'about 96'), dur: 0.5, ease: ease.enter });
  tl.tween(n86, 1, { at: voice.on(2, '86'), dur: 0.5, ease: ease.enter });
  tl.tween(grade, 1, { at: voice.on(2, 'average grade'), dur: 0.5, ease: ease.enter });
  tl.tween(grade, 0, { at: voice.on(2, 'down to 86'), dur: 0.4, ease: ease.enter });

  // 3 — the biggest drop is where the laptop worked alone: the gauge clears, then 96 against 78
  tl.tween(grpA, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.set(n96, 0, voice.at(3) + 0.6);
  tl.set(n86, 0, voice.at(3) + 0.6);
  tl.tween(bracket, 1, { at: voice.on(3, 'turns'), dur: 0.8, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(3, 'turns'), dur: 0.7, ease: ease.pop });
  tl.tween(grpB, 1, { at: voice.on(3, 'handled alone'), dur: 0.4, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(3, 'handled alone'), dur: 1.0, ease: ease.move });
  tl.tween(n96b, 1, { at: voice.on(3, 'about 96'), dur: 0.5, ease: ease.enter });
  tl.tween(n78, 1, { at: voice.on(3, 'about 78'), dur: 0.5, ease: ease.enter });
  tl.tween(gapGlow, 1, { at: voice.on(3, 'about 78'), dur: 0.7, ease: ease.enter });

  // 4 — 03 and 04: two thirds at home in both, yet 51% and 2% of their own baselines
  tl.tween(cam, CAMERA_HOME, { at: voice.at(4) - 0.3, dur: 1.3, ease: ease.move });
  tl.tween(grpB, 0, { at: voice.at(4) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(bracket, 0, { at: voice.at(4) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(gauge, 0, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(thin, 1, { at: voice.at(4), dur: 1.0, ease: ease.move });
  tl.tween(tint, 1, { at: voice.on(4, 'two thirds'), dur: 0.9, ease: ease.move });
  tl.tween(shareLbl, 1, { at: voice.on(4, 'two thirds'), dur: 0.5, ease: ease.enter });
  tl.tween(baseLbl, 1, { at: voice.on(4, 'own baselines'), dur: 0.5, ease: ease.enter });
  tl.tween(shareLbl, 0, { at: voice.on(4, 'ended'), dur: 0.5, ease: ease.enter });
  tl.tween(shrink0, 1, { at: voice.on(4, 'ended'), dur: 1.0, ease: ease.move });
  tl.tween(shrink1, 1, { at: voice.on(4, 'ended') + 0.15, dur: 1.0, ease: ease.move });
  tl.tween(pct, 1, { at: voice.on(4, 'ended'), dur: 0.5, ease: ease.enter });
  tl.tween(apart, 1, { at: voice.on(4, '49'), dur: 0.7, ease: ease.enter });

  // 5 — calls and outputs vary by turn: judge savings over the whole task
  tl.tween(apart, 0, { at: voice.on(5, 'How many') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(pct, 0, { at: voice.on(5, 'How many') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(baseLbl, 0, { at: voice.on(5, 'How many') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(beads, 1, { at: voice.on(5, 'tool calls'), dur: 1.0, ease: ease.move });
  tl.tween(callsLbl, 1, { at: voice.on(5, 'tool calls'), dur: 0.5, ease: ease.enter });
  tl.tween(ribbons, 1, { at: voice.on(5, 'long'), dur: 1.0, ease: ease.move });
  tl.tween(outLbl, 1, { at: voice.on(5, 'outputs'), dur: 0.5, ease: ease.enter });
  tl.tween(whole, 1, { at: voice.on(5, 'whole'), dur: 0.7, ease: ease.move });

  // 6 — the paper's handoff: two named settings at different angles, then both set to one as the thread frays
  tl.tween(thin, 0, { at: voice.on(6, 'In another'), dur: 0.8, ease: ease.enter });
  tl.tween(thread, 1, { at: voice.on(6, 'another'), dur: 1.3, ease: ease.draw });
  tl.tween(explLbl, 1, { at: voice.on(6, 'explained'), dur: 0.5, ease: ease.enter });
  tl.tween(dials, 1, { at: voice.on(6, 'two settings'), dur: 0.6, ease: ease.pop });
  tl.tween(nameA, 1, { at: voice.on(6, 'two settings') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(nameB, 1, { at: voice.on(6, 'two settings') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(fan, 1, { at: voice.on(6, 'set both'), dur: 0.7, ease: ease.draw });
  tl.tween(same, 1, { at: voice.on(6, 'set both'), dur: 0.7, ease: ease.move });
  tl.tween(fray, 1, { at: voice.on(6, 'set both'), dur: 0.9, ease: ease.move });
  tl.tween(oneLbl, 1, { at: voice.on(6, 'to one'), dur: 0.4, ease: ease.enter });
  tl.tween(sameLbl, 1, { at: voice.on(6, 'set both'), dur: 0.5, ease: ease.enter });

  // 7 — two problems left for later: ignoring earlier decisions, and judging only how hard a turn is now
  tl.tween(sameLbl, 0, { at: voice.at(7) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(oneLbl, 0, { at: voice.at(7) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(dials, 0, { at: voice.at(7) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(explLbl, 0, { at: voice.at(7) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(futureLbl, 1, { at: voice.on(7, 'for later'), dur: 0.5, ease: ease.enter });
  tl.tween(frayGlow, 1, { at: voice.on(7, 'ignore'), dur: 0.6, ease: ease.enter });
  tl.tween(rulers, 1, { at: voice.on(7, 'how hard'), dur: 0.8, ease: ease.enter });
  tl.tween(later, 1, { at: voice.on(7, 'cost later'), dur: 0.6, ease: ease.enter });

  // 8 — the answer: the bill down, the thread lost in a few cases, scores lowest where it worked alone
  tl.tween(rulers, 0, { at: voice.at(8), dur: 0.7, ease: ease.enter });
  tl.set(lapHi, 1, voice.at(8));
  tl.tween(later, 0, { at: voice.at(8), dur: 0.7, ease: ease.enter });
  tl.tween(futureLbl, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(frayGlow, 0.35, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(gauge, 1, { at: voice.at(8), dur: 0.8, ease: ease.enter });
  tl.tween(grpA, 1, { at: voice.at(8), dur: 0.8, ease: ease.enter });
  tl.tween(colGlow, 1, { at: voice.on(8, 'cut the estimated'), dur: 0.6, ease: ease.enter });
  tl.tween(estLbl, 1, { at: voice.on(8, 'cut the estimated'), dur: 0.5, ease: ease.enter });
  tl.tween(colGlow, 0, { at: voice.on(8, 'lose'), dur: 0.6, ease: ease.enter });
  tl.tween(frayGlow, 1, { at: voice.on(8, 'lose'), dur: 0.5, ease: ease.enter });
  tl.tween(lostLbl, 1, { at: voice.on(8, 'lose'), dur: 0.5, ease: ease.enter });
  tl.tween(marks, 1, { at: voice.on(8, 'Few cases'), dur: 0.5, ease: ease.pop });
  tl.tween(bracket, 1, { at: voice.on(8, 'Scores fell'), dur: 0.7, ease: ease.move });

  // 9 — back in the sales report: the missing order explained at home (an example); the thread still unsolved
  tl.tween(estLbl, 0, { at: voice.at(9) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lostLbl, 0, { at: voice.at(9) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(marks, 0, { at: voice.at(9) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(bracket, 0, { at: voice.at(9) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(dials, 0, { at: voice.at(9) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(frayGlow, 0.5, { at: voice.at(9) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lap, 1, { at: voice.at(9), dur: 0.9, ease: ease.enter });
  tl.tween(goHome, 1, { at: voice.on(9, 'explain'), dur: 1.1, ease: ease.move });
  tl.tween(intact, 1, { at: voice.on(9, 'explain') + 0.7, dur: 1.0, ease: ease.draw });
  tl.tween(exampleLbl, 1, { at: voice.on(9, 'at home'), dur: 0.5, ease: ease.enter });
  tl.tween(unsolved, 1, { at: voice.on(9, 'still unsolved'), dur: 0.6, ease: ease.move });

  return {
    tl, cam, life, build, colLbl, cubeOn, names, hybridLbl, turns, turnsLbl, convLbl, gauge, ticks, judge, peel, tokLbl,
    bill, billOp, billLbl, pinOp, p2, grpA, namesA, n96, n86, split, grpB, n96b, n78, gapGlow, bracket, card, thin,
    grade, explLbl, fan, lapHi,
    baseLbl, tint, shareLbl, shrink0, shrink1, pct, apart, beads, ribbons, callsLbl, outLbl, whole, thread, dials, nameA,
    nameB, same, oneLbl, fray, sameLbl, futureLbl, frayGlow, rulers, later, colGlow, estLbl, lostLbl, marks, lap,
    goHome, intact, exampleLbl, unsolved,
  };
}
const scene = buildScene();

/** One glass block of a column with a little thickness. */
function Slab({ x0, x1, y, h, color, op, glow = 0 }: { x0: number; x1: number; y: number; h: number; color: string; op: number; glow?: number }) {
  if (op <= 0.01 || h <= 0.3) return null;
  const g = 2;
  return (
    <g opacity={op}>
      <path d={`M${x1},${y + g} l${DEPTH},${-DEPTH * 0.6} v${pos(h - g * 2)} l${-DEPTH},${DEPTH * 0.6} Z`} fill={color} opacity={0.22} />
      <path d={`M${x0},${y + g} l${DEPTH},${-DEPTH * 0.6} h${x1 - x0} l${-DEPTH},${DEPTH * 0.6} Z`} fill={color} opacity={0.3} />
      <rect x={x0} y={y + g} width={x1 - x0} height={Math.max(0.5, h - g * 2)} rx={4} fill={color} opacity={0.28 + 0.2 * glow} />
      <rect x={x0} y={y + g} width={x1 - x0} height={Math.max(0.5, h - g * 2)} rx={4} fill="none" stroke={mix(color, '#ffffff', 0.5)} strokeOpacity={0.8} strokeWidth={1.2} />
      <rect x={x0 + 5} y={y + g + 3} width={4} height={pos(h - g * 2 - 6)} rx={2} fill="#fff" opacity={0.2} />
    </g>
  );
}

/** A small glass block standing for one turn in the handoff. */
function Block({ x, y, w, h, color, op }: { x: number; y: number; w: number; h: number; color: string; op: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={7} fill="#05070c" />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={7} fill={color} fillOpacity={0.3} stroke={mix(color, '#ffffff', 0.4)} strokeWidth={1.6} />
      <rect x={x - w / 2 + 4} y={y - h / 2 + 4} width={w - 8} height={8} rx={3} fill={color} opacity={0.85} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const tsec = v(scene.life) * voice.duration;
  const camState = s.get(scene.cam);
  const build = v(scene.build);
  const peel = v(scene.peel);
  const colGlow = v(scene.colGlow);
  const cubeOn = v(scene.cubeOn);

  // ── the column ──
  const blocks: ReactNode[] = [];
  let y = COL.base;
  ALL.forEach((h, i) => {
    y -= h;
    const shown = stag(build, i, ALL.length, 0.35);
    if (shown <= 0) return;
    const pi = i - KEPT.length; // index among the peeled blocks, from the bottom
    const fly = pi >= 0 ? stag(peel, PEELED.length - 1 - pi, PEELED.length, 0.5) : 0;
    const dx = -fly * (COL.x0 - CUBE.x + 40);
    const dy = (1 - shown) * -40 + fly * (CUBE.y - 40 - y) * fly;
    const op = shown * (1 - fly);
    const k = 1 - 0.7 * fly;
    const cxm = (COL.x0 + COL.x1) / 2;
    const cym = y + h / 2;
    blocks.push(
      <g key={i} transform={`translate(${dx + cxm},${dy + cym}) scale(${k}) translate(${-cxm},${-cym})`}>
        {fly > 0 && fly < 1 && <Glow x={cxm} y={cym} r={50} color={AMBER} op={Math.sin(Math.PI * fly)} />}
        <Slab x0={COL.x0} x1={COL.x1} y={y} h={h} color={pi >= 0 ? mix(BLUE, AMBER_HI, clamp(fly * 2)) : BLUE} op={op} glow={colGlow} />
      </g>,
    );
  });
  // the sales report rides the top block down
  const topY = lerp(COL.base - COL.full, COL.base - KEPT_H, peel);
  const topH = lerp(PEELED[PEELED.length - 1], KEPT[KEPT.length - 1], peel);
  const salesOp = clamp(build * 3 - 2);
  const sales = salesOp > 0.01 && (
    <g opacity={salesOp}>
      <Grid x={COL.x0 + 12} y={topY + 7} w={58} h={topH - 14} cols={4} rows={3} color={CREAM} />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={COL.x0 + 80} y={topY + 9 + k * ((topH - 18) / 2.4)} width={[36, 28, 32][k]} height={4} rx={2} fill={CREAM} opacity={0.75} />
      ))}
    </g>
  );
  // dashed outline of the cloud-only height
  const ghost = peel > 0.05 && (
    <rect x={COL.x0} y={COL.base - COL.full} width={COL.x1 - COL.x0} height={COL.full - KEPT_H} rx={6} fill="none" stroke={BLUE_HI} strokeOpacity={0.45 * clamp(peel * 2 - 1)} strokeWidth={1.5} strokeDasharray="7 6" />
  );

  // bill tag on the left of the column
  const billY = yOfPct(v(scene.bill));
  const billOp = v(scene.billOp);
  const tag = billOp > 0.01 && (
    <g opacity={billOp}>
      <path d={`M${COL.x0 - 6},${billY} l-16,-14 h-34 v28 h34 Z`} fill={AMBER} opacity={0.9} />
      <circle cx={COL.x0 - 44} cy={billY} r={4} fill="#000" />
    </g>
  );

  // 79 turns, under the column
  const turnsU = v(scene.turns);
  const turnMarks: ReactNode[] = [];
  if (turnsU > 0.01) {
    for (let k = 0; k < 79; k++) {
      const u = stag(turnsU, k, 79, 0.2);
      if (u <= 0) continue;
      turnMarks.push(<rect key={k} x={318 + k * 4.4} y={516} width={2.6} height={14} rx={1} fill={CREAM} opacity={0.8 * u} />);
    }
  }

  // ── the gauge ──
  const gaugeOp = v(scene.gauge);
  const ticksU = v(scene.ticks);
  const tickEls: ReactNode[] = [];
  for (let k = 0; k <= 20; k++) {
    const u = stag(ticksU, k, 21, 0.3);
    if (u <= 0) continue;
    const yy = gy(k * 5);
    tickEls.push(<line key={k} x1={G.x - (k % 2 ? 10 : 18)} x2={G.x - 6} y1={yy} y2={yy} stroke={AMBER_HI} strokeWidth={k % 2 ? 1.2 : 2} opacity={u * 0.85} />);
  }
  const pinOp = v(scene.pinOp) * gaugeOp;
  const p2 = v(scene.p2);
  const grpA = v(scene.grpA);
  const namesA = v(scene.namesA);
  const split = v(scene.split);
  const grpB = v(scene.grpB);
  const hybY = gy(lerp(95.53, 86.44, p2));
  const pinEl = (yy: number, color: string, op: number, key: string, dashed = false) =>
    op > 0.01 && (
      <g key={key} opacity={op}>
        {!dashed && <Glow x={G.x} y={yy} r={30} color={color} op={0.7 + 0.3 * Math.sin(tsec * 3)} />}
        <line x1={G.x - 22} x2={G.x + 22} y1={yy} y2={yy} stroke={color} strokeWidth={4} strokeLinecap="round" strokeDasharray={dashed ? '6 5' : undefined} />
        <path d={`M${G.x + 24},${yy} l12,-9 v18 Z`} fill={color} opacity={dashed ? 0.8 : 1} />
      </g>
    );
  const pinName = (text: string, yy: number, color: string, op: number, key: string) => (
    <Label key={key} x={G.x - 34} y={yy} text={text} size={22} anchor="end" color={color} op={op} />
  );
  /** a number as spoken, big, with its exact value small beneath, joined to its pin */
  const num = (big: string, exact: string, pinY: number, ly: number, color: string, op: number, key: string) =>
    op > 0.01 && (
      <g key={key} opacity={op}>
        <path d={`M${G.x + 40},${pinY} L${NUM_X - 4},${ly}`} stroke={color} strokeWidth={1.4} opacity={0.6} />
        <Label x={NUM_X} y={ly} text={big} size={50} weight={700} color={color} anchor="start" />
        <Label x={NUM_X + 2} y={ly + 37} text={exact} size={20} weight={500} color={color} anchor="start" op={0.8} />
      </g>
    );
  const splitY = (to: number) => gy(lerp(87, to, split));
  const gaugeEl = gaugeOp > 0.01 && (
    <g opacity={gaugeOp}>
      <rect x={G.x - 6} y={G.top - 6} width={12} height={G.base - G.top + 12} rx={6} fill={CREAM} fillOpacity={0.08} stroke={CREAM} strokeOpacity={0.55} />
      {tickEls}
      {/* the overall score: cloud-only stays as a ghost, hybrid slides down */}
      <g opacity={grpA}>
        {pinEl(gy(95.53), BLUE_HI, pinOp * clamp(p2 * 4), 'ghostA', true)}
        {pinEl(hybY, INK, pinOp, 'hyb')}
        {pinName('cloud-only', gy(95.53), BLUE_HI, namesA * pinOp, 'nA1')}
        {pinName('hybrid', gy(86.44), INK, namesA * pinOp * clamp(p2 * 2 - 1), 'nA2')}
      </g>
      {/* turns the laptop handled alone: a new measure, so the gauge clears first */}
      {grpB > 0.01 && (
        <g opacity={grpB}>
          {v(scene.gapGlow) > 0.01 && (
            <rect x={G.x - 16} y={gy(96.12)} width={32} height={gy(77.6) - gy(96.12)} rx={8} fill={ROSE} opacity={0.3 * v(scene.gapGlow) * (0.7 + 0.3 * Math.sin(tsec * 4))} />
          )}
          {pinEl(splitY(96.12), BLUE_HI, split, 'pb')}
          {pinEl(splitY(77.6), AMBER_HI, split, 'pa')}
          {pinName('cloud-only', gy(96.12), BLUE_HI, clamp(split * 2 - 1), 'nB1')}
          {pinName('hybrid', gy(77.6), AMBER_HI, clamp(split * 2 - 1), 'nB2')}
        </g>
      )}
    </g>
  );

  // ── what the grade is made of: one bar in three parts; the thread's part (a fifth) in cream ──
  const gradeU = v(scene.grade) * gaugeOp;
  let partY = PART_BAR.y;
  const gradeEl = gradeU > 0.01 && (
    <g opacity={gradeU}>
      {PARTS.map((p, k) => {
        const h = (p.w / 100) * PART_BAR.h;
        const y0 = partY;
        partY += h;
        const hi = k === PARTS.length - 1;
        return (
          <g key={k}>
            <rect x={PART_BAR.x} y={y0 + 1.5} width={PART_BAR.w} height={h - 3} rx={4} fill={hi ? CREAM : INK} fillOpacity={hi ? 0.9 : 0.1} stroke={hi ? CREAM : INK} strokeOpacity={hi ? 1 : 0.55} strokeWidth={1.3} />
            <Label x={PART_BAR.x + PART_BAR.w + 12} y={y0 + h / 2} text={p.text} size={19} anchor="start" weight={hi ? 700 : 500} color={hi ? CREAM : INK} op={hi ? 1 : 0.85} />
          </g>
        );
      })}
    </g>
  );

  // ── the missing-order card: in the laptop-only part of the column, later at home ──
  const cardU = v(scene.card);
  const goHome = v(scene.goHome);
  const cardX = lerp(CARD.x, HOME_CARD.x, goHome);
  const cardY = lerp(CARD.y, HOME_CARD.y, goHome) - Math.sin(Math.PI * goHome) * 40;
  const cardEl = cardU > 0.01 && (
    <g opacity={clamp(cardU)} transform={`translate(${cardX},${cardY}) scale(${(0.6 + 0.4 * cardU) * (1 + 0.25 * goHome)})`}>
      <rect x={-CARD.w / 2} y={-CARD.h / 2} width={CARD.w} height={CARD.h} rx={7} fill="#05070c" />
      <rect x={-CARD.w / 2} y={-CARD.h / 2} width={CARD.w} height={CARD.h} rx={7} fill={AMBER} fillOpacity={0.25} stroke={AMBER_HI} strokeWidth={1.4} />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={-CARD.w / 2 + 10} y={-CARD.h / 2 + 9 + k * 10} width={[46, 36, 42][k]} height={3.5} rx={1.75} fill={CREAM} opacity={0.8} />
      ))}
      <line x1={-CARD.w / 2 + 6} x2={CARD.w / 2 - 14} y1={-CARD.h / 2 + 20.5} y2={-CARD.h / 2 + 20.5} stroke={ROSE} strokeWidth={2.4} strokeLinecap="round" />
    </g>
  );
  // the dim laptop outline, and the intact amber thread from the report to the card at home
  const lapU = v(scene.lap);
  const lapEl = lapU > 0.01 && (
    <g opacity={lapU}>
      <rect x={LAP.x0} y={LAP.y0} width={LAP.x1 - LAP.x0} height={LAP.y1 - LAP.y0} rx={20} fill="#ffffff" fillOpacity={0.02} stroke={DIM} strokeOpacity={0.55} strokeWidth={2} />
      <path d={`M${LAP.x0 - 14},${LAP.y1 + 6} H${LAP.x1 + 14} L${LAP.x1 - 4},${LAP.y1 + 20} H${LAP.x0 + 4} Z`} fill={DIM} fillOpacity={0.12} stroke={DIM} strokeOpacity={0.45} strokeWidth={1.4} />
    </g>
  );
  const intactU = v(scene.intact);
  const INTACT = curvePts([COL.x0 - 2, COL.base - KEPT_H + 20], [HOME_CARD.x + CARD.w * 0.62, HOME_CARD.y - 6], 40, 40);

  // ── the two thin columns: 03 and 04 ──
  const thin = v(scene.thin);
  const tintU = v(scene.tint);
  const shrinks = [v(scene.shrink0), v(scene.shrink1)];
  const beads = v(scene.beads);
  const ribbons = v(scene.ribbons);
  const whole = v(scene.whole);
  const thinEls: ReactNode[] = [];
  if (thin > 0.01) {
    THIN.forEach((cx, c) => {
      const x0 = cx - THIN_W / 2;
      const x1 = cx + THIN_W / 2;
      const sh = shrinks[c];
      const blueTotal = (THIN_AFTER[c] / 100) * COL.full;
      const nBlue = 9 - HOME_TURNS.length;
      let yy = COL.base;
      const parts: ReactNode[] = [];
      for (let t = 0; t < 9; t++) {
        const home = HOME_TURNS.includes(t);
        const h0 = COL.full / 9;
        const h = home ? lerp(h0, 0, sh) : lerp(h0, blueTotal / nBlue, sh);
        yy -= h;
        const col = home ? mix(BLUE, AMBER, tintU) : BLUE;
        parts.push(<Slab key={t} x0={x0} x1={x1} y={yy} h={h} color={col} op={home ? 1 - 0.6 * sh : 1} />);
      }
      // beads (tool calls) and ribbons (long outputs) inside the blue remainder
      const blueTop = COL.base - lerp(COL.full, blueTotal, sh);
      const nb = c === 0 ? 13 : 1;
      const beadEls: ReactNode[] = [];
      for (let k = 0; k < nb; k++) {
        const u = stag(beads, k, nb, 0.4);
        if (u <= 0) continue;
        const by = COL.base - 8 - k * ((COL.base - blueTop - 12) / Math.max(1, nb - 1));
        const rib = c === 0 && k % 3 === 1 ? stag(ribbons, Math.floor(k / 3), 4, 0.5) * (26 + (k % 5) * 8) : 0;
        beadEls.push(<rect key={k} x={x0 + 10} y={by - 2.5} width={THIN_W - 20 + rib} height={5} rx={2.5} fill={CREAM} opacity={0.85 * u} />);
      }
      thinEls.push(
        <g key={c} opacity={thin}>
          <rect x={x0} y={COL.base - COL.full} width={THIN_W} height={COL.full} rx={5} fill="none" stroke={BLUE_HI} strokeOpacity={0.45} strokeDasharray="6 6" />
          {parts}
          {beadEls}
          <VBrace x={c === 0 ? x0 - 12 : x1 + 26} y0={COL.base - COL.full} y1={COL.base} side={c === 0 ? -1 : 1} color={CREAM} op={whole} grow={whole} />
          <Label x={cx} y={COL.base + 20} text="conversation" size={18} weight={500} />
          <Label x={cx} y={COL.base + 44} text={c === 0 ? '03' : '04'} size={28} weight={700} />
        </g>,
      );
    });
  }
  const shareU = v(scene.shareLbl) * thin;

  // ── the handoff thread ──
  const threadU = v(scene.thread);
  const dialsU = v(scene.dials);
  const same = v(scene.same);
  const fray = v(scene.fray);
  const frayGlow = v(scene.frayGlow);
  const marks = v(scene.marks);
  const angA = lerp(0.95, ONE, same);
  const angB = lerp(-0.25, ONE, same);
  const handPts = cut(HAND, threadU);
  const frayPt = HAND[HAND.length - 10];
  const handEl = threadU > 0.01 && (
    <g>
      <Block x={HB.x} y={HB.y} w={HB.w} h={HB.h} color={BLUE} op={clamp(threadU * 3)} />
      <Block x={HA.x} y={HA.y} w={HA.w} h={HA.h} color={AMBER} op={clamp(threadU * 3 - 2)} />
      <Thread pts={handPts} width={3} fray={fray} glow={frayGlow} color={CREAM} />
      {frayGlow > 0.01 && fray > 0.5 && <Glow x={frayPt[0]} y={frayPt[1]} r={36} color={ROSE} op={frayGlow * (0.7 + 0.3 * Math.sin(tsec * 3))} />}
    </g>
  );
  const dialX = (k: number) => DIALS.x + (k ? DIALS.dx : -DIALS.dx);
  const dialY = DIALS.y + 2;
  const cardBottom = DIALS.y + DIALS.h / 2;
  const oneU = v(scene.oneLbl);
  // the laptop's lines: a fan from the amber block to each dial (nothing runs from the blue block to the card)
  const fanU = v(scene.fan);
  const fanFrom: Pt = [HA.x, HA.y - HA.h / 2];
  const fanEl = fanU > 0.01 && dialsU > 0.01 && (
    <g opacity={dialsU * 0.9}>
      {[0, 1].flatMap((k) =>
        [-22, 0, 22].map((d) => {
          const to: Pt = [dialX(k) + d, cardBottom];
          return (
            <line key={`${k}${d}`} x1={fanFrom[0]} y1={fanFrom[1]} x2={lerp(fanFrom[0], to[0], fanU)} y2={lerp(fanFrom[1], to[1], fanU)} stroke={AMBER_HI} strokeWidth={1.6} strokeLinecap="round" opacity={d === 0 ? 0.95 : 0.6} />
          );
        }),
      )}
    </g>
  );
  const dialsEl = dialsU > 0.01 && (
    <g opacity={dialsU} transform={`translate(${DIALS.x},${DIALS.y}) scale(${0.75 + 0.25 * clamp(dialsU * 3)}) translate(${-DIALS.x},${-DIALS.y})`}>
      <rect x={DIALS.x - DIALS.w / 2} y={DIALS.y - DIALS.h / 2} width={DIALS.w} height={DIALS.h} rx={16} fill="#0b0f18" stroke={CREAM} strokeOpacity={0.7} strokeWidth={1.4} />
      <Label x={DIALS.x} y={DIALS.y - 62} text="two different settings" size={24} weight={700} color={INK} />
      <Dial x={dialX(0)} y={dialY} r={34} angle={angA} mark={ONE} markOp={0.4 + 0.6 * oneU} />
      <Dial x={dialX(1)} y={dialY} r={34} angle={angB} mark={ONE} markOp={0.4 + 0.6 * oneU} />
      {[0, 1].map((k) => (
        <Label key={k} x={dialX(k) + Math.sin(ONE) * 50} y={dialY - Math.cos(ONE) * 50} text="one" size={20} anchor="end" color={INK} op={oneU} />
      ))}
      <Label x={dialX(0)} y={DIALS.y + 58} text="candidate count" size={18} weight={500} color={CREAM} op={v(scene.nameA)} />
      <Label x={dialX(1)} y={DIALS.y + 58} text="loss decay factor" size={18} weight={500} color={CREAM} op={v(scene.nameB)} />
    </g>
  );
  // the two cases the paper describes: the handoff dials, and the image editor's eraser
  const markEls: ReactNode[] = [];
  if (marks > 0.01) {
    const pA = along(HAND, 0.1);
    const pB = along(HAND, 0.86);
    markEls.push(
      <g key="mA" opacity={marks} transform={`translate(${pA[0]},${pA[1]}) scale(${marks})`}>
        <circle r={18} fill="#05070c" stroke={INK} strokeWidth={2.2} />
        <line x1={0} y1={0} x2={Math.sin(ONE) * 13} y2={-Math.cos(ONE) * 13} stroke={AMBER_HI} strokeWidth={3} strokeLinecap="round" />
        <circle r={2.6} fill={AMBER_HI} />
      </g>,
      <g key="mB" opacity={marks} transform={`translate(${pB[0]},${pB[1]}) scale(${marks})`}>
        <circle r={18} fill="#05070c" stroke={INK} strokeWidth={2.2} />
        <g transform="rotate(-30)">
          <rect x={-10} y={-5.5} width={20} height={11} rx={2.5} fill={INK} />
          <rect x={2} y={-5.5} width={8} height={11} rx={2} fill={ROSE} />
        </g>
      </g>,
    );
  }

  // ── rulers: how hard a turn is now, and an empty one for the cost later ──
  const rulersU = v(scene.rulers);
  const laterU = v(scene.later);
  const ruler = (x: number, op: number, key: string, withPin: boolean) =>
    op > 0.01 && (
      <g key={key} opacity={op}>
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={x - 22} y={430 - (k + 1) * 66 + 3} width={44} height={60} rx={7} fill={CREAM} fillOpacity={0.05 + k * 0.02} stroke={CREAM} strokeOpacity={0.4} strokeDasharray={withPin ? undefined : '5 5'} />
        ))}
        {withPin && (
          <g>
            <Glow x={x} y={430 - 2.6 * 66} r={26} color={INK} op={0.7} />
            <line x1={x - 36} x2={x + 36} y1={430 - 2.6 * 66} y2={430 - 2.6 * 66} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          </g>
        )}
      </g>
    );
  const R_NOW = 212;
  const R_LATER = 334;

  const unsolved = v(scene.unsolved);
  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>
      <Camera {...camState}>
        <Tower id={ID} x={TOWER.x} top={TOWER.top} h={TOWER.h} w={TOWER.w} rise={clamp(build * 2)} busy={tsec * 0.3} glow={0.5} />
        {lapEl}
        <Cube x={CUBE.x} y={CUBE.y} s={CUBE.s} wake={cubeOn} op={clamp((1.3 - camState.k) / 0.3) * clamp(build * 2)} pulse={Math.sin(tsec * 2)} />
        {colGlow > 0.01 && <Glow x={(COL.x0 + COL.x1) / 2} y={COL.base - KEPT_H / 2} r={200} color={BLUE} op={colGlow} />}
        {ghost}
        {blocks}
        {sales}
        {tag}
        {turnMarks}
        <VBrace x={COL.x0 - 14} y0={COL.base - COL.full} y1={COL.base - KEPT_H - 4} side={-1} color={COPPER} op={v(scene.bracket)} grow={v(scene.bracket)} />
        {intactU > 0.01 && <Thread pts={cut(INTACT, intactU)} width={2.6} color={AMBER_HI} glow={0.6} />}
        {cardEl}
        {gaugeEl}
        {num('96', '95.53', gy(95.53), 100, BLUE_HI, v(scene.n96) * grpA * gaugeOp, 'n96')}
        {num('86', '86.44', gy(86.44), 184, INK, v(scene.n86) * grpA * gaugeOp, 'n86')}
        {num('96', '96.12', gy(96.12), 100, BLUE_HI, v(scene.n96b) * grpB * gaugeOp, 'n96b')}
        {num('78', '77.60', gy(77.6), 206, AMBER_HI, v(scene.n78) * grpB * gaugeOp, 'n78')}
        {gradeEl}
        {thinEls}
        {shareU > 0.01 && <VBrace x={THIN[1] + THIN_W / 2 + 22} y0={HOME_TOP} y1={COL.base} side={1} color={AMBER_HI} op={shareU} />}
        {v(scene.apart) > 0.01 && (
          <g opacity={v(scene.apart)}>
            <VBrace x={THIN[1] + THIN_W / 2 + 40} y0={top0} y1={top1} side={1} color={INK} />
            <line x1={THIN[0] + THIN_W / 2} x2={THIN[1] + THIN_W / 2 + 40} y1={top0} y2={top0} stroke={INK} strokeOpacity={0.5} strokeDasharray="4 5" />
          </g>
        )}
        {handEl}
        {markEls}
        {fanEl}
        {dialsEl}
        {ruler(R_NOW, rulersU, 'now', true)}
        {ruler(R_LATER, laterU, 'later', false)}

        {/* labels */}
        <Label x={(COL.x0 + COL.x1) / 2} y={COL.base - COL.full - 30} text="cloud-only" size={30} color={BLUE_HI} op={v(scene.colLbl)} />
        <Label x={G.x + 8} y={G.top - 40} text="score out of 100" size={24} anchor="start" op={gaugeOp} />
        <Label x={G.x + 20} y={G.base - 12} text="judge: GPT-6 Astra" size={20} anchor="start" weight={500} color={CREAM} op={v(scene.judge) * v(scene.names) * gaugeOp} />
        <Label x={TOWER.x + 76} y={TOWER.top + TOWER.h + 38} text="cloud: GPT-6 Sol" size={20} anchor="end" weight={500} color={BLUE_HI} op={v(scene.names) * clamp(build * 2)} />
        <Label x={60} y={CUBE.y - 64} text="laptop: MiniCPM-V-4.7-35B-A3B" size={20} anchor="start" weight={500} color={AMBER_HI} op={v(scene.names) * cubeOn} />
        <Label x={CUBE.x + 48} y={CUBE.y + 4} text="hybrid" size={28} anchor="start" color={AMBER_HI} op={v(scene.hybridLbl)} />
        {(v(scene.turnsLbl) > 0.01 || v(scene.convLbl) > 0.01) && (
          <text x={(COL.x0 + COL.x1) / 2} y={552} fontSize={22} fontFamily={FONT} fontWeight={600} fill={INK} textAnchor="middle" dominantBaseline="middle">
            <tspan fillOpacity={v(scene.turnsLbl)}>79 turns</tspan>
            <tspan fillOpacity={v(scene.convLbl) * v(scene.turnsLbl)}> · nine of ten conversations</tspan>
          </text>
        )}
        {/* the numbers as spoken, big, with the exact value small beneath (as with the grades) */}
        <Label x={TOK_X} y={TOK_Y} text="-43%" size={50} weight={700} color={BLUE_HI} anchor="end" op={v(scene.tokLbl)} />
        <Label x={TOK_X + 8} y={TOK_Y + 4} text="tokens" size={28} weight={600} color={BLUE_HI} anchor="start" op={v(scene.tokLbl)} />
        <Label x={TOK_X - 2} y={TOK_Y + 37} text="42.61%" size={20} weight={500} color={BLUE_HI} anchor="end" op={v(scene.tokLbl) * 0.8} />
        <Label x={TOK_X} y={BILL_Y} text="-38%" size={50} weight={700} color={AMBER_HI} anchor="end" op={v(scene.billLbl)} />
        <Label x={TOK_X + 8} y={BILL_Y + 4} text="bill" size={28} weight={600} color={AMBER_HI} anchor="start" op={v(scene.billLbl)} />
        <Label x={TOK_X - 2} y={BILL_Y + 37} text="38.05%" size={20} weight={500} color={AMBER_HI} anchor="end" op={v(scene.billLbl) * 0.8} />
        <Label x={COL.x0 - 34} y={(COL.base - COL.full + COL.base - KEPT_H) / 2} text="laptop only" size={24} anchor="end" color={mix(COPPER, AMBER_HI, v(scene.lapHi))} op={v(scene.bracket)} />
        {/* each dashed outline is that conversation's own cloud-only use */}
        <Label x={THIN[0] + THIN_W / 2} y={COL.base - COL.full - 20} text="its own cloud-only use" size={18} weight={500} anchor="end" color={BLUE_HI} op={v(scene.baseLbl) * thin} />
        <Label x={THIN[1] - THIN_W / 2} y={COL.base - COL.full - 20} text="its own cloud-only use" size={18} weight={500} anchor="start" color={BLUE_HI} op={v(scene.baseLbl) * thin} />
        <Label x={THIN[1] + THIN_W / 2 + 40} y={(HOME_TOP + COL.base) / 2} text="two thirds at home" size={26} anchor="start" color={AMBER_HI} op={shareU} />
        <Label x={THIN[0] - THIN_W / 2 - 10} y={top0} text="51%" size={32} weight={700} anchor="end" color={BLUE_HI} op={v(scene.pct) * thin} />
        <Label x={THIN[0] - THIN_W / 2 - 10} y={top0 + 26} text="of its own" size={18} weight={500} anchor="end" color={BLUE_HI} op={v(scene.pct) * thin} />
        <Label x={THIN[0] - THIN_W / 2 - 10} y={top0 + 47} text="cloud-only use" size={18} weight={500} anchor="end" color={BLUE_HI} op={v(scene.pct) * thin} />
        {v(scene.pct) * thin > 0.01 && (
          <rect x={THIN[1] - 66} y={top1 - 98} width={132} height={86} rx={8} fill="#0b0f18" opacity={0.85 * v(scene.pct) * thin} />
        )}
        <Label x={THIN[1]} y={top1 - 76} text="2%" size={32} weight={700} color={BLUE_HI} op={v(scene.pct) * thin} />
        <Label x={THIN[1]} y={top1 - 50} text="of its own" size={18} weight={500} color={BLUE_HI} op={v(scene.pct) * thin} />
        <Label x={THIN[1]} y={top1 - 29} text="cloud-only use" size={18} weight={500} color={BLUE_HI} op={v(scene.pct) * thin} />
        <Label x={THIN[1] + THIN_W / 2 + 56} y={(top0 + top1) / 2 - 14} text="49" size={34} weight={700} anchor="start" op={v(scene.apart)} />
        <Label x={THIN[1] + THIN_W / 2 + 56} y={(top0 + top1) / 2 + 16} text="percentage points" size={20} weight={600} anchor="start" op={v(scene.apart)} />
        <Label x={HB.x + 22} y={HB.y - 46} text="explained" size={20} weight={600} color={BLUE_HI} op={v(scene.explLbl)} />
        <Label x={THIN[0] - THIN_W / 2 - 30} y={COL.base - 8 - 4 * ((COL.base - top0 - 12) / 12)} text="calls" size={24} anchor="end" op={v(scene.callsLbl) * thin} />
        <Label x={THIN[0] - THIN_W / 2 - 30} y={COL.base - 8 - 7 * ((COL.base - top0 - 12) / 12)} text="outputs" size={24} anchor="end" op={v(scene.outLbl) * thin} />
        <Label x={HA.x} y={HA.y + 54} text="both set to one" size={30} weight={700} color={INK} op={v(scene.sameLbl)} />
        <Label x={APEX[0]} y={LBL_Y} text="future work" size={30} weight={700} color={ROSE} op={v(scene.futureLbl)} />
        <Label x={R_NOW} y={140} text="difficulty" size={24} op={rulersU} />
        <Label x={R_LATER} y={140} text="later cost" size={24} op={laterU} />
        <Label x={COL.x0 - 24} y={COL.base - KEPT_H / 2 - 44} text="estimated bill: down" size={26} anchor="end" color={BLUE_HI} op={v(scene.estLbl)} />
        <Label x={APEX[0]} y={LBL_Y - 26} text="the thread:" size={28} weight={700} color={ROSE} op={v(scene.lostLbl)} />
        <Label x={APEX[0]} y={LBL_Y + 8} text="lost in a few cases" size={28} weight={700} color={ROSE} op={v(scene.lostLbl)} />
        <Example x={HOME_CARD.x} y={HOME_CARD.y + 46} op={v(scene.exampleLbl)} size={22} />
        <Label x={APEX[0]} y={LBL_Y - 26 + 30 * (1 - unsolved)} text="the thread:" size={30} weight={700} color={ROSE} op={unsolved} />
        <Label x={APEX[0]} y={LBL_Y + 10 + 30 * (1 - unsolved)} text="still unsolved" size={30} weight={700} color={ROSE} op={unsolved} />
      </Camera>
      <Chips x={48} y={44} op={clamp(build * 2)} />
    </g>
  );
}
export const vizScene = () => scene;

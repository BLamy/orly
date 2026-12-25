// Two Models, One Log, chapter 4: the cloud-only bill as a tall blue column shrinks, the grade gauge slips, two
// conversations with the same share at home end far apart, and in the paper's handoff case a note says two settings
// differ while the laptop's sheet sets both to one. Last frame: the missing order explained at home (an example), and
// what a dropped thread would cost in the report (an example, not the paper's) beside the paper's own case.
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
// line 2 and 3 framing: wide enough for the grade's parts and the twin strips, the feet still above the captions
const CAM_GRADE: CameraState = { x: 640, y: 320, k: 1.15 };

// ── the two thin columns (scenarios 03 and 04): 9 turns, the lower 6 (two thirds) at home ──
const THIN = [750, 890];
const THIN_W = 60;
const HOME_TURNS = [0, 1, 2, 3, 4, 5];
const THIN_AFTER = [51.0, 2.0]; // Figure 7: cloud tokens as % of each one's own cloud-only baseline
const top0 = COL.base - (THIN_AFTER[0] / 100) * COL.full;
const top1 = COL.base - (THIN_AFTER[1] / 100) * COL.full;
const HOME_TOP = COL.base - (COL.full * HOME_TURNS.length) / 9;

// the grade's three parts (the composite's weights): one bar as long as the gauge (400 px = 100), right of it, under
// the two grades and below the tower; each part's share inside it, its name under it from its left end
const PARTS = [
  { name: ['task done'], pct: '40%', w: 40 },
  { name: ['correct and', 'grounded'], pct: '40%', w: 40 },
  { name: ['continuity and revision'], pct: '20%', w: 20 },
];
const PART_BAR = { x: 724, y: 342, w: G.base - G.top, h: 38 };

// line 3: the same 40 turn positions in both runs, as twin strips on the two pins
const STRIP = { x0: 752, step: 6.5, n: 40, h: 20 };
const stripX = (k: number) => STRIP.x0 + k * STRIP.step;
const STRIP_END = stripX(STRIP.n - 1) + 3;
const ROW_A = gy(96.12);
const ROW_B = gy(77.6);
const STRIP_NUM_X = 1026; // the two grades sit at the strips' right ends
/** the shared 0..100 scale of the two grade bars: as long as the strips */
const BAR = { x0: STRIP.x0, len: 256 };

// when the thin columns turn to cloud tokens, each one's home turns (two thirds, the same in both) step out into a
// narrow amber strip on its left, so the equal shares stay in view beside the unequal blue remainders
const STRIP_W = 10;
const stripX0 = (cx: number) => cx - THIN_W / 2 - 8 - STRIP_W;
// the 49-point bracket, right of conversation 04
const APART_X = THIN[1] + THIN_W / 2 + 40;
// heading over the two thin columns: what they show, before and after they turn to cloud tokens
const HEAD_X = (THIN[0] + THIN[1]) / 2;
// the home turns' own axis, left of both columns and of 03's amber strip
const HAX = THIN[0] - THIN_W / 2 - 8 - STRIP_W - 18;

// line 3: the router's dial from chapter two, small, beside the copper bracket
const MINI = { x: 270, base: 296, tier: 16, w: 46 };

// ── line 6: the paper's handoff, a before-and-after pair over an arrow from the blue block to the amber one ──
const HA = { x: 790, y: 452, w: 80, h: 44 }; // the laptop's block
const HB = { x: 1050, y: 452, w: 80, h: 44 }; // the cloud's block
const ARROW: Pt[] = Array.from({ length: 41 }, (_, i) => [lerp(HB.x - HB.w / 2 - 4, HA.x + HA.w / 2 + 18, i / 40), HA.y] as Pt);
const NOTE = { x: 862, y: 150, w: 230, h: 260 }; // what the cloud explained: the two differ
const SHEET = { x: 588, y: 150, w: 230, h: 260 };
const NOTE_FEET = [900, 980]; // where the note's feet meet the arrow // what the laptop set: both to one
const PAIR_C: Pt = [(SHEET.x + NOTE.x + NOTE.w) / 2, NOTE.y + NOTE.h / 2]; // the pair's centre

// ── the last frame: the missing order explained at home (an example) ──
const CARD = { x: 448, y: 160, w: 74, h: 42 };
const HOME_CARD = { x: 284, y: 396 };
const LAP = { x0: 56, y0: 330, x1: 360, y1: 540 };
// and what a dropped thread would cost in the report: two large sheets (a made-up case, not the paper's), where the
// gauge stood; the largest thing on the last frame
const RS = { y: 178, h: 262, lx: 588, lw: 212, rx: 862, rw: 238 };
const RS_MID = (RS.lx + RS.rx + RS.rw) / 2;
/** the bracket over the last frame's made-up case: from the laptop outline across to the far sheet's edge */
const SPAN = { x0: 110, x1: RS.rx + RS.rw, y: 80 };
const SPAN_MID = (SPAN.x0 + SPAN.x1) / 2;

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
  const tabs = tl.channel('tabs', 0);
  const tabsLit = tl.channel('tabsLit', 0);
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
  const avgLbl = tl.channel('avgLbl', 0);
  const split = tl.channel('split', 0);
  const grpB = tl.channel('grpB', 0);
  const n96b = tl.channel('n96b', 0);
  const n78 = tl.channel('n78', 0);
  const gapGlow = tl.channel('gapGlow', 0);
  const strips = tl.channel('strips', 0);
  const twinLbl = tl.channel('twinLbl', 0);
  const routerGhost = tl.channel('routerGhost', 0);
  const bracket = tl.channel('bracket', 0);
  const card = tl.channel('card', 0);
  const grade = tl.channel('grade', 0);
  const thin = tl.channel('thin', 0);
  const tint = tl.channel('tint', 0);
  const shareLbl = tl.channel('shareLbl', 0);
  const shrink0 = tl.channel('shrink0', 0);
  const shrink1 = tl.channel('shrink1', 0);
  const pct = tl.channel('pct', 0);
  const apart = tl.channel('apart', 0);
  const savingsTag = tl.channel('savingsTag', 0);
  const smallLit = tl.channel('smallLit', 0);
  const homeLit = tl.channel('homeLit', 0);
  const blueLit = tl.channel('blueLit', 0);
  const headTurns = tl.channel('headTurns', 0);
  const headTokens = tl.channel('headTokens', 0);
  const noSay = tl.channel('noSay', 0);
  const pairHot = tl.channel('pairHot', 0);
  const noRate = tl.channel('noRate', 0);
  const onlyLbl = tl.channel('onlyLbl', 0);
  const hand = tl.channel('hand', 0);
  const arrow = tl.channel('arrow', 0);
  const explLbl = tl.channel('explLbl', 0);
  const note = tl.channel('note', 0);
  const sheet = tl.channel('sheet', 0);
  const ones = tl.channel('ones', 0);
  const sheetLbl = tl.channel('sheetLbl', 0);
  const fray = tl.channel('fray', 0);
  const clash = tl.channel('clash', 0);
  const pairGlow = tl.channel('pairGlow', 0);
  const seenLbl = tl.channel('seenLbl', 0);
  const pairOut = tl.channel('pairOut', 0);
  const pairGhost = tl.channel('pairGhost', 0);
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
  const reports = tl.channel('reports', 0);
  const repFray = tl.channel('repFray', 0);
  const unsolved = tl.channel('unsolved', 0);
  const pointer = tl.channel('pointer', 0);
  const gTitle = tl.channel('gTitle', 0);
  const bar78 = tl.channel('bar78', 0);
  const bar96 = tl.channel('bar96', 0);
  const homeAxis = tl.channel('homeAxis', 0);
  const paperLine = tl.channel('paperLine', 0);
  const name1 = tl.channel('name1', 0);
  const name2 = tl.channel('name2', 0);
  const pairBack = tl.channel('pairBack', 0);
  const depTag = tl.channel('depTag', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — hybrid against archived cloud-only runs, 79 turns from the first nine of ten conversations, graded blind
  tl.tween(build, 1, { at: 0.2, dur: 2.4, ease: ease.move });
  tl.tween(gauge, 1, { at: voice.on(0, 'graded') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gTitle, 1, { at: voice.on(0, 'graded'), dur: 0.5, ease: ease.enter });
  tl.tween(cubeOn, 1, { at: voice.on(0, 'hybrid'), dur: 0.8, ease: ease.enter });
  tl.tween(hybridLbl, 1, { at: voice.on(0, 'hybrid'), dur: 0.5, ease: ease.enter });
  tl.tween(names, 1, { at: voice.on(0, 'where'), dur: 0.6, ease: ease.enter });
  tl.tween(colLbl, 1, { at: voice.on(0, 'archived'), dur: 0.5, ease: ease.enter });
  tl.tween(turns, 1, { at: voice.on(0, '79'), dur: 1.2, ease: ease.linear });
  tl.tween(turnsLbl, 1, { at: voice.on(0, '79'), dur: 0.5, ease: ease.enter });
  tl.tween(tabs, 1, { at: voice.on(0, 'the first') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tabsLit, 1, { at: voice.on(0, 'first nine'), dur: voice.after(0, 'ten') - voice.on(0, 'first nine'), ease: ease.linear });
  tl.tween(convLbl, 1, { at: voice.on(0, 'first nine'), dur: 0.5, ease: ease.enter });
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
  for (const c of [turnsLbl, convLbl, turns, tabs, names]) tl.tween(c, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter });

  // 2 — quality fell too: the hybrid pin slides, 96 to 86; then the grade's three parts, the thread the smallest
  tl.tween(tokLbl, 0, { at: voice.at(2) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(billLbl, 0, { at: voice.at(2) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(billOp, 0, { at: voice.at(2) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(cam, CAM_GRADE, { at: voice.at(2) - 0.2, dur: 1.4, ease: ease.move });
  tl.tween(grade, 1, { at: voice.on(2, 'Keeping'), dur: 0.6, ease: ease.enter });
  tl.tween(smallLit, 1, { at: voice.on(2, 'smallest part'), dur: 0.5, ease: ease.enter });
  tl.tween(p2, 1, { at: voice.on(2, 'fell too'), dur: 1.4, ease: ease.move });
  tl.tween(namesA, 1, { at: voice.on(2, 'fell too') + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(avgLbl, 1, { at: voice.on(2, 'average grade'), dur: 0.5, ease: ease.enter });
  tl.tween(n96, 1, { at: voice.on(2, 'about 96'), dur: 0.5, ease: ease.enter });
  tl.tween(n86, 1, { at: voice.on(2, '86'), dur: 0.5, ease: ease.enter });
  tl.tween(grade, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });

  // 3 — the biggest drop is where the laptop worked alone: the gauge clears, then 78 against 96 on twin strips of
  // the same turn numbers; the router's dial ghosts in small beside the bracket
  tl.tween(grpA, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(avgLbl, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.set(n96, 0, voice.at(3) + 0.6);
  tl.set(n86, 0, voice.at(3) + 0.6);
  tl.tween(bracket, 1, { at: voice.on(3, 'turns'), dur: 0.8, ease: ease.move });
  tl.tween(onlyLbl, 1, { at: voice.on(3, 'turns'), dur: 0.5, ease: ease.enter });
  tl.tween(card, 1, { at: voice.on(3, 'turns'), dur: 0.7, ease: ease.pop });
  tl.tween(grpB, 1, { at: voice.on(3, 'handled alone'), dur: 0.4, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(3, 'handled alone'), dur: 1.0, ease: ease.move });
  tl.tween(strips, 1, { at: voice.on(3, 'same turn'), dur: 1.0, ease: ease.move });
  tl.tween(twinLbl, 1, { at: voice.on(3, 'same turn') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(n96b, 1, { at: voice.on(3, 'about 96'), dur: 0.5, ease: ease.enter });
  tl.tween(n78, 1, { at: voice.on(3, 'about 78'), dur: 0.5, ease: ease.enter });
  tl.tween(gapGlow, 1, { at: voice.on(3, 'about 96'), dur: 0.7, ease: ease.enter });
  tl.tween(bar78, 1, { at: voice.on(3, 'about 78'), dur: 0.8, ease: ease.move });
  tl.tween(bar96, 1, { at: voice.on(3, 'about 96'), dur: 0.8, ease: ease.move });
  tl.tween(routerGhost, 1, { at: voice.on(3, 'router chose'), dur: 0.7, ease: ease.enter });

  // 4 — 03 and 04: two thirds at home in both, yet 51% and 2% of their own baselines, 49 percentage points apart
  tl.tween(cam, CAMERA_HOME, { at: voice.at(4) - 0.3, dur: 1.3, ease: ease.move });
  tl.tween(grpB, 0, { at: voice.at(4) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(bracket, 0, { at: voice.at(4) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(onlyLbl, 0, { at: voice.at(4) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(routerGhost, 0, { at: voice.at(4) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(gauge, 0, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(thin, 1, { at: voice.on(4, 'Two conversations') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(headTurns, 1, { at: voice.on(4, 'Two conversations'), dur: 0.5, ease: ease.enter });
  tl.tween(headTurns, 0, { at: voice.on(4, 'against their own'), dur: 0.4, ease: ease.enter });
  tl.tween(headTokens, 1, { at: voice.on(4, 'against their own') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(tint, 1, { at: voice.on(4, 'two thirds'), dur: 0.9, ease: ease.move });
  tl.tween(homeAxis, 1, { at: voice.on(4, 'two thirds'), dur: 0.6, ease: ease.enter });
  tl.tween(shrink0, 1, { at: voice.on(4, 'ended'), dur: 1.0, ease: ease.move });
  tl.tween(shrink1, 1, { at: voice.on(4, 'ended') + 0.15, dur: 1.0, ease: ease.move });
  tl.tween(pct, 1, { at: voice.on(4, 'ended'), dur: 0.5, ease: ease.enter });
  tl.tween(apart, 1, { at: voice.on(4, 'percentage'), dur: 0.6, ease: ease.enter });

  // 5 — the share at home doesn't by itself set the savings: the columns stay as they are; the two equal amber strips
  // light, then the two unequal blue remainders
  tl.tween(homeLit, 1, { at: voice.on(5, 'share kept at home'), dur: 0.5, ease: ease.enter });
  tl.tween(blueLit, 1, { at: voice.on(5, 'the savings'), dur: 0.5, ease: ease.enter });
  tl.tween(savingsTag, 1, { at: voice.on(5, 'the savings'), dur: 0.5, ease: ease.enter });
  tl.tween(paperLine, 1, { at: voice.on(5, 'Tool use'), dur: 0.5, ease: ease.enter });

  // 6 — the paper's handoff: the cloud explained the two differ (a note on the arrow); the laptop set both to one
  for (const c of [thin, savingsTag, apart, pct, headTokens, homeLit, blueLit, homeAxis, paperLine]) tl.tween(c, 0, { at: voice.on(6, 'In another'), dur: 0.7, ease: ease.enter });
  tl.tween(hand, 1, { at: voice.on(6, 'cloud model'), dur: 0.6, ease: ease.enter });
  tl.tween(arrow, 1, { at: voice.on(6, 'explained'), dur: 0.9, ease: ease.draw });
  tl.tween(explLbl, 1, { at: voice.on(6, 'explained'), dur: 0.5, ease: ease.enter });
  tl.tween(note, 1, { at: voice.on(6, 'candidate') - 0.15, dur: 0.5, ease: ease.pop });
  tl.tween(name1, 1, { at: voice.on(6, 'candidate count'), dur: 0.4, ease: ease.enter });
  tl.tween(name2, 1, { at: voice.on(6, 'loss decay factor'), dur: 0.4, ease: ease.enter });
  tl.tween(sheet, 1, { at: voice.on(6, 'set both'), dur: 0.6, ease: ease.move });
  tl.tween(sheetLbl, 1, { at: voice.on(6, 'set both'), dur: 0.5, ease: ease.enter });
  tl.tween(fray, 1, { at: voice.on(6, 'set both'), dur: 0.9, ease: ease.move });
  tl.tween(ones, 1, { at: voice.on(6, 'one') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(clash, 1, { at: voice.on(6, 'one'), dur: 0.5, ease: ease.enter });
  tl.tween(noSay, 1, { at: voice.on(6, "the paper doesn't say"), dur: 0.5, ease: ease.enter });

  // 7 — two limits: a model taking over may ignore earlier decisions (seen in their experiments); the router judges
  // how hard a turn is, not its later cost (future work)
  tl.tween(sheetLbl, 0, { at: voice.at(7) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(explLbl, 0, { at: voice.at(7) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(noSay, 0, { at: voice.at(7) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(pairGlow, 1, { at: voice.on(7, 'In tests'), dur: 0.4, ease: ease.enter });
  tl.tween(seenLbl, 1, { at: voice.on(7, 'In tests'), dur: 0.4, ease: ease.enter });
  tl.tween(pairHot, 1, { at: voice.on(7, 'ignore'), dur: 0.5, ease: ease.enter });
  tl.tween(rulers, 1, { at: voice.on(7, 'how hard'), dur: 0.8, ease: ease.enter });
  tl.tween(later, 1, { at: voice.on(7, "doesn't fully") - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(futureLbl, 1, { at: voice.on(7, 'later cost'), dur: 0.5, ease: ease.enter });

  // 8 — the answer: the bill down, the thread lost in the paper's examples (no rate), scores lowest where it worked alone
  for (const c of [rulers, later, futureLbl, seenLbl, pairGlow, pairHot]) tl.tween(c, 0, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(pairOut, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(frayGlow, 0.35, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  // "laptop only" and its bracket, bright amber from the line's first word to the chapter's last frame
  tl.tween(bracket, 1, { at: voice.at(8) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(onlyLbl, 1, { at: voice.at(8) - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(colGlow, 1, { at: voice.on(8, 'cut the estimated'), dur: 0.6, ease: ease.enter });
  tl.tween(estLbl, 1, { at: voice.on(8, 'cut the estimated'), dur: 0.5, ease: ease.enter });
  tl.tween(colGlow, 0, { at: voice.on(8, 'lose'), dur: 0.6, ease: ease.enter });
  tl.tween(frayGlow, 1, { at: voice.on(8, 'lose'), dur: 0.5, ease: ease.enter });
  tl.tween(lostLbl, 1, { at: voice.on(8, 'lose'), dur: 0.5, ease: ease.enter });
  tl.tween(pairBack, 1, { at: voice.on(8, 'lose'), dur: 0.7, ease: ease.enter });
  tl.tween(noRate, 1, { at: voice.on(8, 'Few cases'), dur: 0.5, ease: ease.enter });
  tl.tween(depTag, 1, { at: voice.on(8, 'Few cases') + 0.9, dur: 0.5, ease: ease.enter });

  // 9 — back in the sales report: the missing order explained at home (an example); what a dropped thread would cost
  // there, large where the gauge stood (a made-up case); the thread still unsolved. The grade scale goes.
  for (const c of [estLbl, lostLbl, noRate, depTag, hand, arrow, pairBack, gauge]) tl.tween(c, 0, { at: voice.at(9) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(frayGlow, 0, { at: voice.at(9) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(pointer, 1, { at: voice.at(9) - 0.45, dur: 0.4, ease: ease.enter });
  tl.tween(lap, 1, { at: voice.at(9), dur: 0.9, ease: ease.enter });
  // the missing-order card lights and goes home, joined to the report's grid, on [missing order at home]
  tl.tween(goHome, 1, { at: voice.on(9, 'missing order') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(intact, 1, { at: voice.on(9, 'missing order') + 0.5, dur: 0.9, ease: ease.draw });
  tl.tween(reports, 1, { at: voice.on(9, 'Keeping'), dur: 0.8, ease: ease.move });
  tl.tween(repFray, 1, { at: voice.on(9, 'thread'), dur: 0.7, ease: ease.move });
  tl.tween(unsolved, 1, { at: voice.on(9, 'still unsolved'), dur: 0.6, ease: ease.move });

  return {
    tl, cam, life, build, colLbl, cubeOn, names, hybridLbl, turns, turnsLbl, tabs, tabsLit, convLbl, gauge, ticks, judge,
    peel, tokLbl, bill, billOp, billLbl, pinOp, p2, grpA, namesA, n96, n86, avgLbl, split, grpB, n96b, n78, gapGlow,
    strips, twinLbl, routerGhost, bracket, card, grade, thin, tint, shareLbl, shrink0, shrink1, pct, apart,
    savingsTag, smallLit, homeLit, blueLit, headTurns, headTokens, noSay, pairHot, noRate, onlyLbl, hand, arrow, explLbl, note, sheet, ones, sheetLbl, fray,
    clash, pairGlow, seenLbl, pairOut, pairGhost, futureLbl, frayGlow, rulers, later, colGlow, estLbl, lostLbl,
    marks, lap, goHome, intact, exampleLbl, reports, repFray, unsolved, pointer,
    gTitle, bar78, bar96, homeAxis, paperLine, name1, name2, pairBack, depTag,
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

/** "=" or "≠" drawn as strokes (so it stays a clean shape at any size). */
function Sign({ x, y, s, not, color, op = 1 }: { x: number; y: number; s: number; not: boolean; color: string; op?: number }) {
  if (op <= 0.01) return null;
  const w = 16 * s;
  return (
    <g opacity={op} stroke={color} strokeWidth={4 * s} strokeLinecap="round">
      <line x1={x - w} x2={x + w} y1={y - 6 * s} y2={y - 6 * s} />
      <line x1={x - w} x2={x + w} y1={y + 6 * s} y2={y + 6 * s} />
      {not && <line x1={x + 7 * s} x2={x - 7 * s} y1={y - 16 * s} y2={y + 16 * s} />}
    </g>
  );
}

/**
 * The paper's case as a pair: the note (what the cloud explained, the two settings differ) and the laptop's sheet
 * (both set to one), drawn in place; `full` shows the words, a ghost shows only the shapes and the signs.
 */
function PairArt({ noteOp, sheetOp, onesOp, full, glow, clash, tsec, hot = 0, nameDim = 0, lit1 = 1, lit2 = 1 }: { noteOp: number; sheetOp: number; onesOp: number; full: boolean; glow: number; clash: number; tsec: number; hot?: number; nameDim?: number; lit1?: number; lit2?: number }) {
  const N = NOTE;
  const S = SHEET;
  const pulse = clash * (0.5 + 0.5 * Math.sin(tsec * 5));
  const bar = (cx: number, y: number, w: number, color: string) => <rect x={cx - w / 2} y={y - 5} width={w} height={10} rx={5} fill={color} opacity={0.7} />;
  const nc = N.x + N.w / 2;
  const sc = S.x + S.w / 2;
  const nameOp = 1 - 0.35 * nameDim;
  return (
    <g>
      {glow > 0.01 && (
        <rect x={S.x - 14} y={N.y - 14} width={N.x + N.w - S.x + 28} height={N.h + 28} rx={22} fill={ROSE} fillOpacity={0.07 * hot} stroke={ROSE} strokeWidth={3 + 1.5 * hot} opacity={glow * (1 - 0.3 * hot * (0.5 + 0.5 * Math.sin(tsec * 4)))} />
      )}
      {noteOp > 0.01 && (
        <g opacity={noteOp}>
          {/* the note rests on the arrow: two small feet */}
          {NOTE_FEET.map((fx) => (
            <line key={fx} x1={fx} x2={fx} y1={N.y + N.h} y2={HA.y - 3} stroke={CREAM} strokeWidth={2} />
          ))}
          <rect x={N.x} y={N.y} width={N.w} height={N.h} rx={12} fill="#14110a" />
          <rect x={N.x} y={N.y} width={N.w} height={N.h} rx={12} fill={CREAM} fillOpacity={0.12} stroke={CREAM} strokeWidth={1.8} />
          {full ? (
            <>
              {/* each name lights as it is said */}
              {lit1 > 0.01 && lit1 < 1 && <rect x={N.x + 12} y={N.y + 20} width={N.w - 24} height={32} rx={8} fill={CREAM} opacity={0.18 * Math.sin(Math.PI * lit1)} />}
              {lit2 > 0.01 && lit2 < 1 && <rect x={N.x + 12} y={N.y + 152} width={N.w - 24} height={32} rx={8} fill={CREAM} opacity={0.18 * Math.sin(Math.PI * lit2)} />}
              <Label x={nc} y={N.y + 36} text="candidate count" size={23} color={INK} op={nameOp * lit1} />
              <Label x={nc} y={N.y + 168} text="loss decay factor" size={23} color={INK} op={nameOp * lit2} />
            </>
          ) : (
            <>
              {bar(nc, N.y + 36, N.w - 70, CREAM)}
              {bar(nc, N.y + 168, N.w - 60, CREAM)}
            </>
          )}
          {pulse > 0.01 && <circle cx={nc} cy={N.y + 102} r={36} fill={ROSE} opacity={0.3 * pulse} />}
          <Sign x={nc} y={N.y + 102} s={1.9} not color={mix(INK, ROSE, pulse)} />
        </g>
      )}
      {sheetOp > 0.01 && (
        <g opacity={clamp(sheetOp * 2)} transform={`translate(0,${(1 - sheetOp) * -60})`}>
          <rect x={S.x} y={S.y} width={S.w} height={S.h} rx={12} fill="#0b0f18" />
          <rect x={S.x} y={S.y} width={S.w} height={S.h} rx={12} fill={AMBER} fillOpacity={0.1} stroke={AMBER_HI} strokeWidth={1.8} />
          <rect x={S.x} y={S.y} width={10} height={S.h} rx={5} fill={AMBER} opacity={0.85} />
          {/* name over its field, "=", field over its name: the same order as the note */}
          {full ? (
            <>
              <Label x={sc + 4} y={S.y + 30} text="candidate count" size={21} color={INK} weight={500} op={nameOp} />
              <Label x={sc + 4} y={S.y + 234} text="loss decay factor" size={21} color={INK} weight={500} op={nameOp} />
            </>
          ) : (
            <>
              {bar(sc + 4, S.y + 30, S.w - 80, CREAM)}
              {bar(sc + 4, S.y + 234, S.w - 70, CREAM)}
            </>
          )}
          {[S.y + 76, S.y + 186].map((fy) => (
            <g key={fy}>
              <rect x={sc + 4 - 48} y={fy - 24} width={96} height={48} rx={8} fill="#05070c" stroke={AMBER_HI} strokeWidth={1.6} />
              {full ? <Label x={sc + 4} y={fy + 1} text="one" size={32} weight={800} color={AMBER_HI} op={onesOp} /> : bar(sc + 4, fy, 50, AMBER_HI)}
            </g>
          ))}
          <Sign x={sc + 4} y={S.y + 131} s={1.9} not={false} color={AMBER_HI} op={onesOp} />
        </g>
      )}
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

  // 79 turns under the column, and under them the ten conversations: the first nine light, the tenth stays dark
  const turnsU = v(scene.turns);
  const turnMarks: ReactNode[] = [];
  if (turnsU > 0.01) {
    for (let k = 0; k < 79; k++) {
      const u = stag(turnsU, k, 79, 0.2);
      if (u <= 0) continue;
      turnMarks.push(<rect key={k} x={318 + k * 4.4} y={510} width={2.6} height={14} rx={1} fill={CREAM} opacity={0.8 * u} />);
    }
  }
  const tabsU = v(scene.tabs);
  const tabsLit = v(scene.tabsLit);
  const tabEls: ReactNode[] = [];
  if (tabsU > 0.01) {
    for (let k = 0; k < 10; k++) {
      const lit = k < 9 ? stag(tabsLit, k, 9, 0.4) : 0;
      const x = 491 - 167 + k * 34;
      tabEls.push(
        <rect key={k} x={x} y={532} width={28} height={11} rx={3} fill={k < 9 ? mix('#2a2f3a', CREAM, lit) : '#11141b'} stroke={CREAM} strokeOpacity={k < 9 ? 0.5 + 0.4 * lit : 0.45} strokeWidth={1.2} strokeDasharray={k < 9 ? undefined : '3 3'} />,
      );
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
  const num = (big: string, exact: string, pinY: number, ly: number, color: string, op: number, key: string, nx = NUM_X, exactAbove = false) =>
    op > 0.01 && (
      <g key={key} opacity={op}>
        {nx === NUM_X && <path d={`M${G.x + 40},${pinY} L${NUM_X - 4},${ly}`} stroke={color} strokeWidth={1.4} opacity={0.6} />}
        <Label x={nx} y={ly} text={big} size={50} weight={700} color={color} anchor="start" />
        <Label x={nx + 2} y={ly + (exactAbove ? -42 : 37)} text={exact} size={20} weight={500} color={color} anchor="start" op={0.8} />
      </g>
    );
  const splitY = (to: number) => gy(lerp(87, to, split));
  const gaugeEl = gaugeOp > 0.01 && (
    <g opacity={gaugeOp}>
      <rect x={G.x - 6} y={G.top - 6} width={12} height={G.base - G.top + 12} rx={6} fill={CREAM} fillOpacity={0.08} stroke={CREAM} strokeOpacity={0.55} />
      {tickEls}
      {/* the overall grade: cloud-only stays as a ghost, hybrid slides down */}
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

  // ── the grade has three parts: one bar as long as the gauge, cut 40 / 40 / 20; the smallest part lights ──
  const gradeU = v(scene.grade) * gaugeOp;
  const smallLit = v(scene.smallLit);
  let partX = PART_BAR.x;
  const gradeEl = gradeU > 0.01 && (
    <g opacity={gradeU}>
      {PARTS.map((p, k) => {
        const w = (p.w / 100) * PART_BAR.w;
        const x0 = partX;
        partX += w;
        const lit = k === PARTS.length - 1 ? smallLit : 0;
        const cx = x0 + w / 2;
        const ink = mix(INK, CREAM, lit);
        return (
          <g key={k}>
            {lit > 0.01 && <Glow x={cx} y={PART_BAR.y + PART_BAR.h / 2} r={56} color={CREAM} op={0.55 * lit} />}
            <rect x={x0 + 2} y={PART_BAR.y} width={w - 4} height={PART_BAR.h} rx={6} fill={mix(INK, CREAM, lit)} fillOpacity={0.12 + 0.78 * lit} stroke={ink} strokeOpacity={0.6 + 0.4 * lit} strokeWidth={1.4 + lit} />
            <Label x={cx} y={PART_BAR.y + PART_BAR.h / 2 + 1} text={p.pct} size={22} weight={700} color={lit > 0.5 ? '#14110a' : INK} />
            {/* the smallest part's name (the paper's) on a row of its own under the others, joined to its block */}
            {k === PARTS.length - 1 ? (
              <g>
                <line x1={x0 + w / 2} x2={x0 + w / 2} y1={PART_BAR.y + PART_BAR.h + 4} y2={PART_BAR.y + PART_BAR.h + 70} stroke={ink} strokeWidth={1.6} opacity={0.7} />
                <Label x={x0 + w - 2} y={PART_BAR.y + PART_BAR.h + 88} text={p.name[0]} size={22} anchor="end" weight={lit > 0.5 ? 700 : 500} color={ink} />
              </g>
            ) : (
              p.name.map((t, j) => (
                  <Label key={t} x={x0 + 6} y={PART_BAR.y + PART_BAR.h + 26 + j * 25} text={t} size={22} anchor="start" weight={lit > 0.5 ? 700 : 500} color={ink} />
                ))
            )}
          </g>
        );
      })}
    </g>
  );

  // ── line 3: twin strips of the same 40 turn positions, each mark tied to its twin; the router's gate between ──
  const stripsU = v(scene.strips) * grpB * gaugeOp;
  const stripEls: ReactNode[] = [];
  if (stripsU > 0.01) {
    for (let k = 0; k < STRIP.n; k++) {
      const u = stag(stripsU, k, STRIP.n, 0.25);
      if (u <= 0) continue;
      const x = stripX(k);
      stripEls.push(
        <g key={k} opacity={u}>
          <rect x={x} y={ROW_A - STRIP.h / 2} width={3} height={STRIP.h} rx={1} fill={BLUE_HI} />
          <rect x={x} y={ROW_B - STRIP.h / 2} width={3} height={STRIP.h} rx={1} fill={AMBER_HI} />
          <line x1={x + 1.5} x2={x + 1.5} y1={ROW_A + STRIP.h / 2 + 3} y2={ROW_B - STRIP.h / 2 - 3} stroke={CREAM} strokeWidth={1} opacity={0.3} />
        </g>,
      );
    }
  }
  // the two grades as bars on one shared 0..100 scale (the strip's length = 100), under their strips, with the scale's
  // ticks at 0, 50 and 100 under both
  const barsOp = grpB * gaugeOp;
  const b78 = v(scene.bar78);
  const b96 = v(scene.bar96);
  const SCALE_Y = ROW_B + 46;
  const gradeBar = (row: number, score: number, u: number, color: string, key: string) =>
    u > 0.01 && (
      <g key={key}>
        <rect x={BAR.x0} y={row + 15} width={pos((BAR.len * score * u) / 100)} height={11} rx={5.5} fill={color} opacity={0.85} />
      </g>
    );
  const barsEl = barsOp > 0.01 && b78 > 0.01 && (
    <g opacity={barsOp}>
      {gradeBar(ROW_A, 96.12, b96, BLUE_HI, 'b96')}
      {gradeBar(ROW_B, 77.6, b78, AMBER_HI, 'b78')}
      <g opacity={clamp(b78 * 2)}>
        <line x1={BAR.x0} x2={BAR.x0 + BAR.len} y1={SCALE_Y} y2={SCALE_Y} stroke={CREAM} strokeWidth={1.4} opacity={0.7} />
        {[0, 50, 100].map((t) => (
          <g key={t}>
            <line x1={BAR.x0 + (BAR.len * t) / 100} x2={BAR.x0 + (BAR.len * t) / 100} y1={SCALE_Y - 5} y2={SCALE_Y + 5} stroke={CREAM} strokeWidth={1.6} />
            <Label x={BAR.x0 + (BAR.len * t) / 100} y={SCALE_Y + 20} text={String(t)} size={20} weight={500} color={CREAM} />
          </g>
        ))}
      </g>
    </g>
  );
  // the router's dial from chapter two, small: four glass tiers, the cutoff line across them, its knob at the end
  const routerU = v(scene.routerGhost);
  const miniEl = routerU > 0.01 && (
    <g opacity={routerU}>
      {[0, 1, 2, 3].map((k) => (
        <rect key={k} x={MINI.x - MINI.w / 2} y={MINI.base - (k + 1) * MINI.tier + 2} width={MINI.w} height={MINI.tier - 3} rx={4} fill={CREAM} fillOpacity={0.06 + k * 0.03} stroke={CREAM} strokeOpacity={0.55} strokeWidth={1.2} />
      ))}
      <rect x={MINI.x - MINI.w / 2 - 4} y={MINI.base + 1} width={MINI.w + 8} height={4} rx={2} fill={CREAM} opacity={0.5} />
      <line x1={MINI.x - MINI.w / 2 - 10} x2={MINI.x + MINI.w / 2 + 22} y1={MINI.base - 2.4 * MINI.tier} y2={MINI.base - 2.4 * MINI.tier} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <circle cx={MINI.x + MINI.w / 2 + 32} cy={MINI.base - 2.4 * MINI.tier} r={10} fill="#000" stroke={INK} strokeWidth={2.2} />
      <line
        x1={MINI.x + MINI.w / 2 + 32}
        y1={MINI.base - 2.4 * MINI.tier}
        x2={MINI.x + MINI.w / 2 + 32 + 7 * Math.cos(tsec * 0.8)}
        y2={MINI.base - 2.4 * MINI.tier + 7 * Math.sin(tsec * 0.8)}
        stroke={INK}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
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
      {goHome > 0.01 && <rect x={-CARD.w / 2 - 6} y={-CARD.h / 2 - 6} width={CARD.w + 12} height={CARD.h + 12} rx={10} fill={AMBER} opacity={0.22 * goHome} />}
      <rect x={-CARD.w / 2} y={-CARD.h / 2} width={CARD.w} height={CARD.h} rx={7} fill={AMBER} fillOpacity={0.25 + 0.3 * goHome} stroke={AMBER_HI} strokeWidth={1.4 + goHome} />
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
      <rect x={LAP.x0} y={LAP.y0} width={LAP.x1 - LAP.x0} height={LAP.y1 - LAP.y0} rx={20} fill="#ffffff" fillOpacity={0.02} stroke={AMBER} strokeOpacity={0.35 + 0.4 * goHome} strokeWidth={2} />
      <path d={`M${LAP.x0 - 14},${LAP.y1 + 6} H${LAP.x1 + 14} L${LAP.x1 - 4},${LAP.y1 + 20} H${LAP.x0 + 4} Z`} fill={DIM} fillOpacity={0.12} stroke={DIM} strokeOpacity={0.45} strokeWidth={1.4} />
    </g>
  );
  const intactU = v(scene.intact);
  const INTACT = curvePts([COL.x0 - 2, COL.base - KEPT_H + 20], [HOME_CARD.x + CARD.w * 0.62, HOME_CARD.y - 6], 40, 40);

  // ── the two thin columns: 03 and 04 ──
  const thin = v(scene.thin);
  const tintU = v(scene.tint);
  const shrinks = [v(scene.shrink0), v(scene.shrink1)];
  const thinEls: ReactNode[] = [];
  const homeLit = v(scene.homeLit);
  const blueLit = v(scene.blueLit);
  if (thin > 0.01) {
    THIN.forEach((cx, c) => {
      const x0 = cx - THIN_W / 2;
      const x1 = cx + THIN_W / 2;
      const sh = shrinks[c];
      const blueTotal = (THIN_AFTER[c] / 100) * COL.full;
      const nBlue = 9 - HOME_TURNS.length;
      const h0 = COL.full / 9;
      const homeH = h0 * HOME_TURNS.length;
      const parts: ReactNode[] = [];
      // the blue (cloud) turns: in turn units they sit on the home turns; as cloud tokens they settle on the base
      let yy = COL.base - lerp(homeH, 0, sh);
      for (let t = 0; t < nBlue; t++) {
        const h = lerp(h0, blueTotal / nBlue, sh);
        yy -= h;
        parts.push(<Slab key={`b${t}`} x0={x0} x1={x1} y={yy} h={h} color={BLUE} op={1} glow={blueLit} />);
      }
      // the home turns: glass blocks in the column, then a narrow amber strip of the same height on its left
      const sx0 = lerp(x0, stripX0(cx), sh);
      const sx1 = lerp(x1, stripX0(cx) + STRIP_W, sh);
      const strip: ReactNode[] = [];
      HOME_TURNS.forEach((_, t) => {
        const y1 = COL.base - t * h0;
        const col = mix(BLUE, AMBER, tintU);
        if (sh < 0.5) parts.push(<Slab key={`h${t}`} x0={x0} x1={x1} y={y1 - h0} h={h0} color={col} op={1 - sh * 2} />);
        if (sh > 0.01)
          strip.push(
            <rect key={`s${t}`} x={sx0} y={y1 - h0 + 1.5} width={sx1 - sx0} height={h0 - 3} rx={3} fill={AMBER} fillOpacity={0.45 + 0.45 * homeLit} stroke={AMBER_HI} strokeOpacity={0.7 + 0.3 * homeLit} strokeWidth={1.2} opacity={clamp(sh * 2 - 0.2)} />,
          );
      });
      thinEls.push(
        <g key={c} opacity={thin}>
          <rect x={x0} y={COL.base - COL.full} width={THIN_W} height={COL.full} rx={5} fill="none" stroke={BLUE_HI} strokeOpacity={0.45} strokeDasharray="6 6" />
          {homeLit > 0.01 && <Glow x={stripX0(cx) + STRIP_W / 2} y={COL.base - homeH / 2} r={40} color={AMBER} op={0.45 * homeLit} />}
          {blueLit > 0.01 && <Glow x={cx} y={COL.base - blueTotal / 2} r={36 + blueTotal * 0.3} color={BLUE} op={0.45 * blueLit} />}
          {parts}
          {strip}
          {c === 0 && <Label x={cx - THIN_W / 2 - 14} y={COL.base + 26} text="conversation" size={20} weight={500} anchor="end" />}
          <Label x={cx} y={COL.base + 26} text={c === 0 ? '03' : '04'} size={28} weight={700} />
        </g>,
      );
    });
  }
  // the top of a thin column's blue part, as it shrinks
  const blueTop = (c: number) => {
    const sh = shrinks[c];
    const h0 = COL.full / 9;
    const nBlue = 9 - HOME_TURNS.length;
    return COL.base - lerp(h0 * HOME_TURNS.length, 0, sh) - nBlue * lerp(h0, (THIN_AFTER[c] / 100) * COL.full / nBlue, sh);
  };
  // the home turns' own short axis, left of both columns: 0 to two thirds of the turns
  const axU = v(scene.homeAxis) * thin;
  const homeAxisEl = axU > 0.01 && (
    <g opacity={axU}>
      <line x1={HAX} x2={HAX} y1={COL.base} y2={lerp(COL.base, HOME_TOP, clamp(axU * 1.3))} stroke={AMBER_HI} strokeWidth={2} />
      <line x1={HAX - 8} x2={HAX} y1={COL.base} y2={COL.base} stroke={AMBER_HI} strokeWidth={2} />
      <line x1={HAX - 8} x2={HAX} y1={HOME_TOP} y2={HOME_TOP} stroke={AMBER_HI} strokeWidth={2} />
      <Label x={HAX - 14} y={HOME_TOP} text="two thirds" size={22} weight={700} anchor="end" color={AMBER_HI} />
      <Label x={HAX - 14} y={(HOME_TOP + COL.base) / 2 - 14} text="turns" size={24} anchor="end" color={AMBER_HI} />
      <Label x={HAX - 14} y={(HOME_TOP + COL.base) / 2 + 14} text="at home" size={24} anchor="end" color={AMBER_HI} />
    </g>
  );

  // ── line 6 on: the handoff — the blue block, the arrow to the amber block, and the pair above it ──
  const handU = v(scene.hand);
  const arrowU = v(scene.arrow);
  const fray = v(scene.fray);
  const frayGlow = v(scene.frayGlow);
  const arrowPts = cut(ARROW, arrowU);
  const head = along(ARROW, 1);
  const handEl = handU > 0.01 && (
    <g opacity={handU}>
      <Block x={HB.x} y={HB.y} w={HB.w} h={HB.h} color={BLUE} op={1} />
      <Block x={HA.x} y={HA.y} w={HA.w} h={HA.h} color={AMBER} op={clamp(arrowU * 3 - 1.5)} />
      <Thread pts={arrowPts} width={3.4} fray={fray} glow={frayGlow} color={CREAM} />
      {arrowU > 0.97 && <path d={`M${head[0] - 2},${head[1]} l16,-10 v20 Z`} fill={CREAM} opacity={1 - 0.5 * fray} />}
      {frayGlow > 0.01 && fray > 0.5 && <Glow x={lerp(ARROW[0][0], head[0], 0.8)} y={HA.y} r={34} color={ROSE} op={frayGlow * (0.7 + 0.3 * Math.sin(tsec * 3))} />}
    </g>
  );
  // the pair: full size over the arrow (lines 6 and 7), ghosted small right of the gauge (line 8)
  const noteU = v(scene.note);
  const sheetU = v(scene.sheet);
  const onesU = v(scene.ones);
  const pairOut = v(scene.pairOut);
  const pairBack = v(scene.pairBack);
  const fullOp = Math.max(1 - pairOut, pairBack);
  const pairFull = fullOp > 0.01 && (noteU > 0.01 || sheetU > 0.01) && (
    <g opacity={fullOp}>
      {/* on line 8 it stands again, at full size, on a solid plate */}
      {pairBack > 0.01 && (
        <rect x={SHEET.x - 16} y={NOTE.y - 16} width={NOTE.x + NOTE.w - SHEET.x + 32} height={NOTE.h + 32} rx={20} fill="#0b0f18" stroke={CREAM} strokeOpacity={0.4} strokeWidth={2} opacity={pairBack} />
      )}
      <PairArt noteOp={noteU} sheetOp={sheetU} onesOp={onesU} full glow={v(scene.pairGlow)} clash={v(scene.clash)} tsec={tsec} hot={v(scene.pairHot)} nameDim={v(scene.noSay)} lit1={v(scene.name1)} lit2={v(scene.name2)} />
    </g>
  );
  // ── rulers: how hard a turn is, with its one pin; and an empty one for the later cost ──
  const rulersU = v(scene.rulers);
  const laterU = v(scene.later);
  const ruler = (x: number, op: number, key: string, withPin: boolean) =>
    op > 0.01 && (
      <g key={key} opacity={op}>
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={x - 22} y={400 - (k + 1) * 56 + 3} width={44} height={50} rx={7} fill={CREAM} fillOpacity={0.05 + k * 0.02} stroke={CREAM} strokeOpacity={0.4} strokeDasharray={withPin ? undefined : '5 5'} />
        ))}
        {withPin && (
          <g>
            <Glow x={x} y={400 - 2.6 * 56} r={26} color={INK} op={0.7} />
            <line x1={x - 36} x2={x + 36} y1={400 - 2.6 * 56} y2={400 - 2.6 * 56} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          </g>
        )}
      </g>
    );
  const R_NOW = 150;
  const R_LATER = 288;
  // the later cost: a short bar, only partly filled (the router counts it only in part)
  const LATER = { top: 316, h: 84 };
  const laterEl = laterU > 0.01 && (
    <g opacity={laterU}>
      <rect x={R_LATER - 22} y={LATER.top} width={44} height={LATER.h} rx={7} fill={CREAM} fillOpacity={0.05} stroke={CREAM} strokeOpacity={0.6} strokeWidth={1.4} />
      <rect x={R_LATER - 19} y={LATER.top + LATER.h - 3 - (LATER.h - 6) * 0.4 * clamp(laterU * 1.4)} width={38} height={(LATER.h - 6) * 0.4 * clamp(laterU * 1.4)} rx={5} fill={CREAM} opacity={0.75} />
    </g>
  );

  // ── line 9: what a dropped thread would cost in the report — two small sheets, an example, not the paper's ──
  const repU = v(scene.reports);
  const repFray = v(scene.repFray);
  const table = (x0: number, w: number, back: boolean) => {
    const rows: ReactNode[] = [];
    for (let r = 0; r < 4; r++) {
      const y = RS.y + 104 + r * 36;
      const isTest = r === 2;
      rows.push(
        <g key={r}>
          {/* the row the story is about is written out: struck on the first sheet, back again on the later one */}
          {isTest ? (
            <Label x={x0 + 24} y={y + 9} text={back ? 'test order: back in' : 'test order'} size={20} weight={700} anchor="start" color={back ? ROSE : CREAM} op={back ? 1 : 0.7} />
          ) : (
            [0, 1, 2].map((c) => <rect key={c} x={x0 + 22 + c * ((w - 44) / 3)} y={y} width={(w - 44) / 3 - 8} height={18} rx={4} fill={CREAM} opacity={0.6} />)
          )}
          {isTest && !back && <line x1={x0 + 14} x2={x0 + w - 14} y1={y + 9} y2={y + 9} stroke={ROSE} strokeWidth={3.4} strokeLinecap="round" />}
          {isTest && back && <rect x={x0 + 12} y={y - 8} width={w - 24} height={34} rx={8} fill="none" stroke={ROSE} strokeWidth={3} />}
        </g>,
      );
    }
    return rows;
  };
  const midY = RS.y + RS.h / 2;
  const gapL = RS.lx + RS.lw;
  const gapR = RS.rx;
  const gapM = (gapL + gapR) / 2;
  const repEl = repU > 0.01 && (
    <g opacity={clamp(repU * 1.5)} transform={`translate(0,${(1 - repU) * 24})`}>
      {/* left: the cloud turn, the test order struck out of the filter list */}
      <rect x={RS.lx} y={RS.y} width={RS.lw} height={RS.h} rx={12} fill="#0b0f18" stroke={CREAM} strokeOpacity={0.6} strokeWidth={1.6} />
      <rect x={RS.lx} y={RS.y} width={10} height={RS.h} rx={5} fill={BLUE} />
      <rect x={RS.lx + 22} y={RS.y + 30} width={RS.lw - 84} height={14} rx={5} fill={BLUE_HI} opacity={0.7} />
      <rect x={RS.lx + 22} y={RS.y + 56} width={RS.lw - 124} height={10} rx={5} fill={BLUE_HI} opacity={0.45} />
      {table(RS.lx, RS.lw, false)}
      {/* right: a later laptop turn, the same report for May — the order is back in, outlined red */}
      <rect x={RS.rx} y={RS.y} width={RS.rw} height={RS.h} rx={12} fill="#0b0f18" stroke={CREAM} strokeOpacity={0.6} strokeWidth={1.6} />
      <rect x={RS.rx} y={RS.y} width={10} height={RS.h} rx={5} fill={AMBER} />
      <rect x={RS.rx + 22} y={RS.y + 26} width={RS.rw - 84} height={14} rx={5} fill={AMBER_HI} opacity={0.7} />
      {/* the decision carried over, written on the later sheet — and the row is back in the grid anyway */}
      <Label x={RS.rx + 22} y={RS.y + 66} text="test order: excluded" size={20} weight={700} anchor="start" color={INK} />
      {table(RS.rx, RS.rw, true)}
      {/* the cream thread between them, fraying in the middle */}
      <path d={`M${gapL},${midY} H${lerp(gapM - 2, gapM - 9, repFray)}`} stroke={CREAM} strokeWidth={3.4} strokeLinecap="round" />
      <path d={`M${gapR},${midY} H${lerp(gapM + 2, gapM + 9, repFray)}`} stroke={CREAM} strokeWidth={3.4} strokeLinecap="round" />
      {repFray > 0.01 &&
        [-1, 0, 1].map((k) => (
          <g key={k} opacity={repFray}>
            <path d={`M${gapM - 9},${midY} q5,${k * 8 - 4} 7,${k * 11}`} fill="none" stroke={CREAM} strokeWidth={1.4} />
            <path d={`M${gapM + 9},${midY} q-5,${k * 8 + 4} -7,${k * 11}`} fill="none" stroke={CREAM} strokeWidth={1.4} />
          </g>
        ))}
      {repFray > 0.01 && <Glow x={gapM} y={midY} r={28} color={ROSE} op={repFray * (0.6 + 0.4 * Math.sin(tsec * 3))} />}
    </g>
  );

  const unsolved = v(scene.unsolved);
  // the made-up case's label spans the card (at home, in the laptop) and the two sheets; it comes with the card
  const spanU = Math.max(clamp(goHome * 1.5), repU) * clamp(lapU * 2);
  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>
      <Camera {...camState}>
        <Tower id={ID} x={TOWER.x} top={TOWER.top} h={TOWER.h} w={TOWER.w} rise={clamp(build * 2)} busy={tsec * 0.3} glow={0.5} />
        {lapEl}
        <Cube x={CUBE.x} y={CUBE.y} s={CUBE.s} wake={cubeOn} op={clamp((1.15 - camState.k) / 0.15) * clamp(build * 2)} pulse={Math.sin(tsec * 2)} />
        {colGlow > 0.01 && <Glow x={(COL.x0 + COL.x1) / 2} y={COL.base - KEPT_H / 2} r={200} color={BLUE} op={colGlow} />}
        {ghost}
        {blocks}
        {sales}
        {tag}
        {turnMarks}
        {tabEls}
        <VBrace x={COL.x0 - 14} y0={COL.base - COL.full} y1={COL.base - KEPT_H - 4} side={-1} color={COPPER} op={v(scene.bracket)} grow={v(scene.bracket)} />
        {intactU > 0.01 && <Thread pts={cut(INTACT, intactU)} width={2.6} color={AMBER_HI} glow={0.6} />}
        {cardEl}
        {gaugeEl}
        {stripEls}
        {barsEl}
        {miniEl}
        {num('96', '95.53', gy(95.53), 128, BLUE_HI, v(scene.n96) * grpA * gaugeOp, 'n96')}
        {num('86', '86.44', gy(86.44), 210, INK, v(scene.n86) * grpA * gaugeOp, 'n86')}
        {num('96', '96.12', gy(96.12), ROW_A, BLUE_HI, v(scene.n96b) * grpB * gaugeOp, 'n96b', STRIP_NUM_X, true)}
        {num('78', '77.60', gy(77.6), ROW_B, AMBER_HI, v(scene.n78) * grpB * gaugeOp, 'n78', STRIP_NUM_X)}
        {gradeEl}
        {thinEls}
        {homeAxisEl}
        {v(scene.apart) * thin > 0.01 && (
          <g opacity={v(scene.apart) * thin}>
            <VBrace x={APART_X} y0={top0} y1={top1} side={1} color={INK} />
            <line x1={THIN[0] + THIN_W / 2 + DEPTH} x2={APART_X} y1={top0} y2={top0} stroke={INK} strokeOpacity={0.5} strokeDasharray="4 5" />
          </g>
        )}
        {handEl}
        {pairFull}
        {repEl}
        {ruler(R_NOW, rulersU, 'now', true)}
        {laterEl}

        {/* labels */}
        <Label x={(COL.x0 + COL.x1) / 2} y={76} text="cloud-only: archived runs" size={26} color={BLUE_HI} op={v(scene.colLbl)} />
        <Label x={G.x + 14} y={G.top - 48} text="grade out of 100" size={24} anchor="start" op={gaugeOp * v(scene.gTitle)} />
        <Label x={G.x + 14} y={G.top - 21} text="judge not told which setup" size={22} weight={500} anchor="start" color={CREAM} op={gaugeOp * v(scene.gTitle)} />
        <Label x={G.x + 20} y={G.base - 12} text="judge: GPT-6 Astra" size={20} anchor="start" weight={500} color={CREAM} op={v(scene.judge) * v(scene.names) * gaugeOp} />
        <Label x={TOWER.x + 76} y={TOWER.top + TOWER.h + 38} text="cloud: GPT-6 Sol" size={20} anchor="end" weight={500} color={BLUE_HI} op={v(scene.names) * clamp(build * 2)} />
        <Label x={60} y={CUBE.y - 64} text="laptop: MiniCPM-V-4.7-35B-A3B" size={20} anchor="start" weight={500} color={AMBER_HI} op={v(scene.names) * cubeOn} />
        <Label x={CUBE.x + 48} y={CUBE.y + 4} text="hybrid" size={28} anchor="start" color={AMBER_HI} op={v(scene.hybridLbl)} />
        {(v(scene.turnsLbl) > 0.01 || v(scene.convLbl) > 0.01) && (
          <text x={(COL.x0 + COL.x1) / 2} y={566} fontSize={22} fontFamily={FONT} fontWeight={600} fill={INK} textAnchor="middle" dominantBaseline="middle">
            <tspan fillOpacity={v(scene.turnsLbl)}>79 turns</tspan>
            <tspan fillOpacity={v(scene.convLbl) * v(scene.turnsLbl)}> · first nine of ten conversations</tspan>
          </text>
        )}
        {/* the numbers as spoken, big, with the exact value small beneath (as with the grades) */}
        <Label x={TOK_X} y={TOK_Y} text="-43%" size={50} weight={700} color={BLUE_HI} anchor="end" op={v(scene.tokLbl)} />
        <Label x={TOK_X + 8} y={TOK_Y + 4} text="tokens" size={28} weight={600} color={BLUE_HI} anchor="start" op={v(scene.tokLbl)} />
        <Label x={TOK_X - 2} y={TOK_Y + 37} text="42.61%" size={20} weight={500} color={BLUE_HI} anchor="end" op={v(scene.tokLbl) * 0.8} />
        <Label x={TOK_X} y={BILL_Y} text="-38%" size={50} weight={700} color={AMBER_HI} anchor="end" op={v(scene.billLbl)} />
        <Label x={TOK_X + 8} y={BILL_Y + 4} text="bill" size={28} weight={600} color={AMBER_HI} anchor="start" op={v(scene.billLbl)} />
        <Label x={TOK_X - 2} y={BILL_Y + 37} text="38.05%" size={20} weight={500} color={AMBER_HI} anchor="end" op={v(scene.billLbl) * 0.8} />
        <Label x={NUM_X + 80} y={150} text="average grade" size={24} anchor="start" color={INK} op={v(scene.avgLbl) * grpA * gaugeOp} />
        {/* the same turn numbers in both runs: below the strips' right end, clear of the gauge's track */}
        <Label x={STRIP_END} y={ROW_B + 100} text="same turn numbers" size={20} weight={600} anchor="end" color={CREAM} op={v(scene.twinLbl) * stripsU} />
        <Label x={STRIP_END} y={ROW_B + 124} text="in both runs" size={20} weight={600} anchor="end" color={CREAM} op={v(scene.twinLbl) * stripsU} />
        <Label x={MINI.x - 18} y={MINI.base + 32} text="depends on the router" size={20} weight={600} color={CREAM} op={routerU} />
        <Label x={MINI.x - 18} y={MINI.base + 56} text="and the dialogue before" size={20} weight={600} color={CREAM} op={routerU} />
        <Label x={COL.x0 - 34} y={(COL.base - COL.full + COL.base - KEPT_H) / 2} text="laptop only" size={26} weight={700} anchor="end" color={AMBER} op={v(scene.onlyLbl)} />
        {/* the heading over the two thin columns says what they show, and changes when they do */}
        <Label x={HEAD_X} y={60} text="turns: at home or cloud" size={24} weight={700} color={INK} op={v(scene.headTurns) * thin} />
        <Label x={HEAD_X} y={60} text="cloud tokens, as a share of its own cloud-only run" size={24} weight={700} color={BLUE_HI} op={v(scene.headTokens) * thin} />
        {/* the heading above says "as a share of its own cloud-only run", so each column carries just its number */}
        <Label x={THIN[0] + DEPTH / 2} y={blueTop(0) - 28} text="51%" size={34} weight={700} color={BLUE_HI} op={v(scene.pct) * thin * clamp((shrinks[0] - 0.55) / 0.3)} />
        {/* 04's number sits over its sliver on a dark plate, clear of the amber strip on the column's left */}
        {v(scene.pct) * thin > 0.01 && (
          <rect x={THIN[1] - THIN_W / 2 + 1} y={top1 - 52} width={THIN_W + DEPTH - 2} height={40} rx={8} fill="#0b0f18" stroke={BLUE_HI} strokeOpacity={0.3} opacity={0.94 * v(scene.pct) * thin} />
        )}
        <Label x={THIN[1] + DEPTH / 2} y={top1 - 31} text="2%" size={30} weight={700} color={BLUE_HI} op={v(scene.pct) * thin} />
        <Label x={APART_X + 16} y={(top0 + top1) / 2 - 14} text="49" size={34} weight={700} anchor="start" op={v(scene.apart) * thin} />
        <Label x={APART_X + 16} y={(top0 + top1) / 2 + 16} text="percentage points" size={20} weight={600} anchor="start" op={v(scene.apart) * thin} />
        <Label x={HEAD_X} y={COL.base + 60} text="same share, different savings" size={26} weight={700} color={INK} op={v(scene.savingsTag) * thin} />
        <Label x={HEAD_X} y={COL.base + 88} text="the paper: calls and outputs vary by turn" size={22} weight={500} color={CREAM} op={v(scene.paperLine) * thin} />
        <Label x={(HA.x + HB.x) / 2} y={HA.y + 40} text="explained: these two differ" size={22} weight={600} color={BLUE_HI} op={v(scene.explLbl) * handU} />
        <Label x={NOTE.x + NOTE.w / 2} y={HA.y + 82} text="the paper doesn't say what they do" size={28} weight={600} color={CREAM} op={v(scene.noSay) * handU} />
        <Label x={SHEET.x + SHEET.w / 2} y={SHEET.y - 24} text="laptop set both to one" size={24} weight={700} color={AMBER_HI} op={v(scene.sheetLbl) * fullOp} />
        <Label x={PAIR_C[0]} y={SHEET.y - 24} text="seen in their experiments" size={24} weight={700} color={ROSE} op={v(scene.seenLbl) * fullOp} />
        <Label x={R_NOW} y={150} text="difficulty" size={24} op={rulersU} />
        <Label x={R_LATER} y={LATER.top - 52} text="later cost:" size={22} op={laterU} />
        <Label x={R_LATER} y={LATER.top - 26} text="only partly counted" size={22} op={laterU} />
        <Label x={(R_NOW + R_LATER) / 2} y={88} text="future work:" size={22} weight={700} color={ROSE} op={v(scene.futureLbl)} />
        <Label x={(R_NOW + R_LATER) / 2} y={112} text="look at the whole trajectory" size={22} weight={700} color={ROSE} op={v(scene.futureLbl)} />
        <Label x={COL.x0 - 24} y={COL.base - KEPT_H / 2 - 44} text="estimated bill: down" size={26} anchor="end" color={BLUE_HI} op={v(scene.estLbl)} />
        <Label x={PAIR_C[0]} y={HA.y + 50} text="the thread: lost in the paper's examples" size={26} weight={700} color={ROSE} op={v(scene.lostLbl)} />
        <Label x={PAIR_C[0]} y={HA.y + 82} text="no rate reported" size={22} weight={600} color={CREAM} op={v(scene.noRate)} />
        <Label x={COL.x0 - 34} y={(COL.base - COL.full + COL.base - KEPT_H) / 2 + 34} text="depends on the router" size={20} weight={600} anchor="end" color={CREAM} op={v(scene.depTag)} />
        <Label x={COL.x0 - 34} y={(COL.base - COL.full + COL.base - KEPT_H) / 2 + 58} text="and the dialogue before" size={20} weight={600} anchor="end" color={CREAM} op={v(scene.depTag)} />
        {/* one label for the whole made-up case: a bracket from the laptop (and its card) across to the two sheets */}
        {spanU > 0.01 && (
          <g opacity={spanU}>
            <path d={`M${SPAN.x0},${LAP.y0 - 8} V${SPAN.y} H${SPAN_MID - 214}`} fill="none" stroke={CREAM} strokeWidth={1.6} strokeDasharray="6 6" opacity={0.7} />
            <path d={`M${SPAN_MID + 214},${SPAN.y} H${SPAN.x1} V${RS.y - 44}`} fill="none" stroke={CREAM} strokeWidth={1.6} strokeDasharray="6 6" opacity={0.7} />
            <Label x={SPAN_MID} y={SPAN.y} text="dropped thread: a made-up case" size={26} weight={700} color={CREAM} />
          </g>
        )}
        <Label x={RS.lx + RS.lw / 2} y={RS.y - 22} text="cloud turn" size={22} weight={600} color={BLUE_HI} op={repU} />
        <Label x={RS.rx + RS.rw / 2} y={RS.y - 22} text="later laptop turn" size={22} weight={600} color={AMBER_HI} op={repU} />
        <Label x={RS_MID} y={RS.y + RS.h + 40 - 16 * (1 - unsolved)} text="the thread: still unsolved" size={30} weight={700} color={ROSE} op={unsolved} />
        <Label x={RS_MID} y={556} text="arXiv 2612.36899 · GitHub AMAP-ML/WorkX" size={22} weight={500} color="#c3cad6" op={v(scene.pointer)} />
      </Camera>
      <Chips x={48} y={44} op={clamp(build * 2)} />
    </g>
  );
}
export const vizScene = () => scene;

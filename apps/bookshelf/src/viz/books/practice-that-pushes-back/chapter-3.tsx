// Practice That Pushes Back, chapter 3: the wall itself answers the climber — holds regrow at the edge of its reach,
// the judge's gauge redraws its marks, the wall turns into a learned copy — then three cracks, and one still gear.
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  CYAN,
  CastDefs,
  Climber,
  GREEN,
  GREY,
  GRID,
  Gauge,
  Gear,
  Glow,
  Hold,
  Label,
  MUTED,
  Motes,
  ROSE,
  WALL,
  WH,
  WHITE,
  WW,
  Wall,
  clamp,
  hangAt,
  holdX,
  holdY,
  lerp,
  mix,
  pulse,
  smooth,
  stag,
  toStage,
} from './cast';
import type { Pt, Shape } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'practice-that-pushes-back-3';
type XY = { x: number; y: number };
const xy = (p: Pt): XY => ({ x: p[0], y: p[1] });

const GAUGE_X = WALL.x + WW + 52;
const G_Y0 = WALL.y + 50;
const G_Y1 = WALL.y + WH - 30;
const GEAR: Pt = [WALL.x + 38, WALL.y + WH - 44];
const STILL_GEAR_R = 58;

// amber's holds and moves
const A0 = hangAt(holdX(2), 3);
const B_ROW = 4;
const BAND: { x: number; dy: number; shape: Shape; rot: number }[] = [
  { x: 436, dy: 6, shape: 'blob', rot: 8 },
  { x: 496, dy: -8, shape: 'hex', rot: 0 },
  { x: 560, dy: 0, shape: 'square', rot: 0 },
  { x: 622, dy: -6, shape: 'diamond', rot: 0 },
  { x: 684, dy: 8, shape: 'blob', rot: -30 },
];
const B_MISS: Pt = [560, holdY(B_ROW)];
const A_REACH = hangAt(560, 3.75);
const VARIANTS: { x: number; y: number; rot: number }[] = [
  { x: 514, y: holdY(4.75), rot: 16 },
  { x: 566, y: holdY(5.05), rot: -12 },
  { x: 614, y: holdY(4.65), rot: 32 },
];
const A_LESSON = hangAt(VARIANTS[0].x, 4.75);
const A_GRID = hangAt(holdX(1), 4);
const A_HAZE = hangAt(holdX(2), 5.2);
const A_LOW = hangAt(holdX(4), 2);
const A_FALL: Pt = [holdX(4) + 6, WALL.y + WH - 40];
const A_MID = hangAt(holdX(1), 3);
const C_BESIDE = hangAt(holdX(3), 2.2);
const C_OUT: Pt = [WALL.x - 90, WALL.y + WH - 40];
const C_TOP: Pt = [holdX(2), WALL.y - 40];
const STRANGER0: Pt = [WALL.x + WW + 130, WALL.y + WH - 40];
const STRANGER1 = hangAt(holdX(3) + 4, 2.2);
const WRITER: Pt = [holdX(4) - 8, holdY(5) + 44];

// the attacker's holds in the last failure, and where they bunch up
const ATTACKS: { from: [number, number]; to: [number, number]; shape: Shape }[] = [
  { from: [0, 5], to: [1.6, 5.2], shape: 'star' },
  { from: [1, 6.1], to: [2.6, 5.6], shape: 'crescent' },
  { from: [4, 4], to: [1.6, 5.2], shape: 'jag' },
  { from: [3, 6.1], to: [2.6, 5.6], shape: 'hex' },
  { from: [0.2, 3.4], to: [2.2, 4.5], shape: 'blob' },
  { from: [4, 5.6], to: [2.2, 4.5], shape: 'diamond' },
];
const FRAGS = [
  [-8, -6, -30],
  [7, -4, 25],
  [0, 8, 10],
];

// three cracks across the frame
const CRACKS: Pt[][] = [
  [
    [WALL.x + WW - 80, WALL.y - 4],
    [WALL.x + WW - 58, WALL.y + 14],
    [WALL.x + WW - 40, WALL.y + 6],
    [WALL.x + WW - 22, WALL.y + 34],
    [WALL.x + WW + 6, WALL.y + 52],
  ],
  [
    [WALL.x - 6, WALL.y + 168],
    [WALL.x + 18, WALL.y + 182],
    [WALL.x + 10, WALL.y + 204],
    [WALL.x + 40, WALL.y + 216],
    [WALL.x + 58, WALL.y + 242],
  ],
  [
    [WALL.x + WW - 96, WALL.y + WH + 4],
    [WALL.x + WW - 70, WALL.y + WH - 16],
    [WALL.x + WW - 52, WALL.y + WH - 8],
    [WALL.x + WW - 28, WALL.y + WH - 40],
    [WALL.x + WW + 6, WALL.y + WH - 62],
  ],
];
const crackD = (pts: Pt[]) => `M${pts.map((p) => `${p[0]},${p[1]}`).join('L')}`;

/** two attempts, side by side beside the gauge; the script marks the second one better */
const PAIR: { y: number; d: string; before: number; after: number }[] = [
  { y: WALL.y + 140, d: 'M-20,30 L-12,14 L-2,20 L6,2 L-4,-8 L10,-22 L18,-30', before: 0.72, after: 0.4 },
  { y: WALL.y + 290, d: 'M-20,30 Q-14,8 -2,6 Q12,4 8,-12 Q4,-26 18,-30', before: 0.34, after: 0.84 },
];
const PAIR_X = GAUGE_X + 150;
const TICKS_A = Array.from({ length: 9 }, (_, i) => i / 8);
const TICKS_B = [0, 0.07, 0.19, 0.3, 0.46, 0.55, 0.71, 0.86, 1];
const TICKS_C = Array.from({ length: 15 }, (_, i) => i / 14);
const SUCCESS = [1, 1, 0, 1, 0, 1, 1, 0];
const TESTS = [1, 1, 0, 1, 1, 0];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const cam = tl.channel<CameraState>('cam', { x: 600, y: 344, k: 1.14 }, cameraInterp);
  const aPos = tl.channel<XY>('aPos', xy(A0));
  const aTilt = tl.channel('aTilt', 0);
  const aPh = tl.channel('aPh', 0);
  const aGlow = tl.channel('aGlow', 0);
  const cPos = tl.channel<XY>('cPos', xy(C_OUT));
  const cIn = tl.channel('cIn', 0);
  const cPose = tl.channel('cPose', 1);
  const loosen = tl.channel('loosen', 0);
  const wobble = tl.channel('wobble', 0);
  const tasks = tl.channel('tasks', 0);
  const tasksLbl = tl.channel('tasksLbl', 0);
  const gauge = tl.channel('gauge', 0);
  const feedbackLbl = tl.channel('feedbackLbl', 0);
  const worlds = tl.channel('worlds', 0);
  const worldsLbl = tl.channel('worldsLbl', 0);
  // tasks at the edge
  const ticks = tl.channel('ticks', 0);
  const ticksOut = tl.channel('ticksOut', 1);
  const gridVis = tl.channel('gridVis', 1);
  const band = tl.channel('band', 0);
  const edgeLbl = tl.channel('edgeLbl', 0);
  const miss = tl.channel('miss', 0);
  const split = tl.channel('split', 0);
  const lessonLit = tl.channel('lessonLit', 0);
  const failLbl = tl.channel('failLbl', 0);
  const newTags = tl.channel('newTags', 0);
  const bandOut = tl.channel('bandOut', 1);
  // the task writer
  const writer = tl.channel('writer', 0);
  const regrow = tl.channel('regrow', 0);
  const envGlow = tl.channel('envGlow', 0);
  const writerLbl = tl.channel('writerLbl', 0);
  const envLbl = tl.channel('envLbl', 0);
  const peerLbl = tl.channel('peerLbl', 0);
  const place = tl.channel('place', 0);
  // the judge
  const judgeK = tl.channel('judgeK', 0);
  const judgeLbl = tl.channel('judgeLbl', 0);
  const rmLbl = tl.channel('rmLbl', 0);
  const tickLit = tl.channel('tickLit', 0);
  const retrain = tl.channel('retrain', 0);
  const pairIn = tl.channel('pairIn', 0);
  const check = tl.channel('check', 0);
  const needleOn = tl.channel('needleOn', 1);
  const wPulse = tl.channel('wPulse', 0);
  const tests = tl.channel('tests', 0);
  const testSplit = tl.channel('testSplit', 0);
  const moreTicks = tl.channel('moreTicks', 0);
  const testsLbl = tl.channel('testsLbl', 0);
  // the world
  const haze = tl.channel('haze', 0);
  const sharp = tl.channel('sharp', 0);
  const wmLbl = tl.channel('wmLbl', 0);
  // failures
  const shake = tl.channel('shake', 0);
  const cracks = tl.channel('cracks', 0);
  const crackGone = tl.channel('crackGone', 0);
  const threeLbl = tl.channel('threeLbl', 0);
  const push = tl.channel('push', 0);
  const needleHigh = tl.channel('needleHigh', 0);
  const f1Lbl = tl.channel('f1Lbl', 0);
  const stranger = tl.channel('stranger', 0);
  const f2Lbl = tl.channel('f2Lbl', 0);
  const attacks = tl.channel('attacks', 0);
  const same = tl.channel('same', 0);
  const f3Lbl = tl.channel('f3Lbl', 0);
  const crumble = tl.channel('crumble', 0);
  const ghosts = tl.channel('ghosts', 0);
  const redraw = tl.channel('redraw', 0);
  const reachC = tl.channel('reachC', 0);
  // the rule
  const gear = tl.channel('gear', 0);
  const ruleLbl = tl.channel('ruleLbl', 0);
  const orbit = tl.channel('orbit', 0);
  const drift = tl.channel('drift', 0);
  const motion = tl.channel('motion', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the environment comes loose: tasks, feedback, worlds
  tl.tween(loosen, 0.55, { at: voice.on(0, 'environment') - 0.1, dur: 1.2, ease: ease.pop });
  tl.tween(wobble, 1, { at: voice.on(0, 'environment') - 0.1, dur: 1.2, ease: ease.enter });
  tl.tween(tasks, 1, { at: voice.on(0, 'tasks'), dur: 1.0, ease: ease.linear });
  tl.tween(tasksLbl, 1, { at: voice.on(0, 'tasks'), dur: 0.5, ease: ease.enter });
  tl.tween(gauge, 1, { at: voice.on(0, 'feedback') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(feedbackLbl, 1, { at: voice.on(0, 'feedback'), dur: 0.5, ease: ease.enter });
  tl.tween(worlds, 1, { at: voice.on(0, 'worlds') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(worldsLbl, 1, { at: voice.on(0, 'worlds'), dur: 0.5, ease: ease.enter });
  for (const ch of [tasksLbl, feedbackLbl, worldsLbl]) tl.tween(ch, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(worlds, 0.25, { at: voice.at(1) - 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(gauge, 0, { at: voice.at(1) - 0.2, dur: 0.6, ease: ease.enter });

  // 1 — a task writer, a small grey figure inside the wall, watches how often it succeeds and writes new holds at
  // the edge of its reach
  tl.tween(cam, { x: 566, y: 340, k: 1.18 }, { at: voice.at(1), dur: 1.4, ease: ease.move });
  const tw1 = voice.on(1, 'task writer');
  tl.tween(writer, 1, { at: tw1 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(writerLbl, 1, { at: tw1, dur: 0.5, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(1, 'watches'), dur: 1.6, ease: ease.linear });
  const edge = voice.on(1, 'edge');
  tl.tween(gridVis, 0, { at: voice.on(1, 'next problems'), dur: 0.9, ease: ease.move });
  tl.tween(band, 1, { at: edge - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(edgeLbl, 1, { at: edge, dur: 0.5, ease: ease.enter });
  tl.tween(ticksOut, 0, { at: voice.at(2) - 0.3, dur: 0.5, ease: ease.enter });

  // 2 — it reaches for a hold, misses and slips: a large red mark, "failed", sits on that tile from "failed attempts"
  // until "new tasks", when the red tile breaks into three slightly different new holds above it, each tagged "new";
  // it grips one on "next lesson". Nothing else moves near the climber, and the line ends in a quiet half second.
  const failed = voice.on(2, 'failed');
  tl.tween(aPos, xy(A_REACH), { at: failed - 0.55, dur: 0.5, ease: ease.move });
  tl.tween(aPh, 1, { at: failed - 0.55, dur: 0.5, ease: ease.move });
  tl.tween(miss, 1, { at: failed - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(failLbl, 1, { at: failed - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(aPos, xy(A0), { at: failed, dur: 0.4, ease: (u) => u * u });
  tl.tween(aTilt, -14, { at: failed, dur: 0.2, ease: ease.enter });
  tl.tween(aTilt, 0, { at: failed + 0.25, dur: 0.8, ease: ease.pop });
  const newTasks = voice.on(2, 'new tasks');
  tl.tween(failLbl, 0, { at: newTasks, dur: 0.3, ease: ease.enter });
  tl.tween(split, 1, { at: newTasks, dur: 0.9, ease: ease.move });
  tl.tween(newTags, 1, { at: newTasks + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(edgeLbl, 0, { at: voice.on(2, 'failed') - 0.4, dur: 0.4, ease: ease.enter });
  const lesson = voice.on(2, 'next lesson');
  tl.tween(newTags, 0, { at: lesson - 0.15, dur: 0.35, ease: ease.enter });
  tl.tween(aPos, xy(A_LESSON), { at: lesson - 0.15, dur: 0.75, ease: ease.move });
  tl.tween(aPh, 3, { at: lesson - 0.15, dur: 0.75, ease: ease.move });
  tl.tween(lessonLit, 1, { at: lesson + 0.45, dur: 0.4, ease: ease.linear });

  // 3 — a task writer inside the wall is part of the environment, not a peer
  const tw = voice.on(3, 'task writer');
  tl.tween(wPulse, 1, { at: tw - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(regrow, 1, { at: tw + 0.3, dur: 2.4, ease: ease.linear });
  tl.tween(aPos, xy(A_GRID), { at: tw + 1.0, dur: 0.9, ease: ease.move });
  tl.tween(aPh, 5, { at: tw + 1.0, dur: 0.9, ease: ease.move });
  tl.tween(bandOut, 0, { at: tw + 1.2, dur: 0.8, ease: ease.enter });
  const env = voice.on(3, 'part of the environment');
  tl.tween(envGlow, 1, { at: env, dur: 0.6, ease: ease.enter });
  tl.tween(envLbl, 1, { at: voice.on(3, 'environment'), dur: 0.5, ease: ease.enter });
  const peer = voice.on(3, 'peer');
  tl.tween(cIn, 1, { at: peer - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(peerLbl, 1, { at: peer, dur: 0.5, ease: ease.enter });
  tl.tween(place, 1, { at: voice.on(3, 'sets'), dur: 0.9, ease: ease.move });
  tl.tween(envGlow, 0, { at: voice.on(3, 'compete'), dur: 0.8, ease: ease.enter });
  for (const ch of [writer, writerLbl, envLbl, peerLbl, cIn]) tl.tween(ch, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.enter });

  // 4 — the judge learns: a reward model scores attempts; it learns from a pair, the better one marked by a script,
  // and its scale redraws so the marked one now scores higher
  tl.tween(cam, { x: 630, y: 344, k: 1.16 }, { at: voice.at(4), dur: 1.4, ease: ease.move });
  tl.tween(gauge, 1, { at: voice.on(4, 'feedback') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(judgeK, 1, { at: voice.on(4, 'judge') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(judgeLbl, 1, { at: voice.on(4, 'judge'), dur: 0.5, ease: ease.enter });
  tl.tween(judgeLbl, 0, { at: voice.on(4, 'reward model') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(rmLbl, 1, { at: voice.on(4, 'reward model'), dur: 0.5, ease: ease.enter });
  tl.tween(tickLit, 1, { at: voice.on(4, 'reward model'), dur: 0.6, ease: ease.enter });
  const pairs = voice.on(4, 'pairs');
  tl.tween(needleOn, 0, { at: pairs - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(pairIn, 1, { at: pairs - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(check, 1, { at: voice.on(4, 'scripted teacher') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(retrain, 1, { at: voice.on(4, 'marking') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(pairIn, 0, { at: voice.on(5, 'unit') - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(check, 0, { at: voice.on(5, 'unit') - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(needleOn, 1, { at: voice.on(5, 'unit') - 0.3, dur: 0.5, ease: ease.enter });

  // 5 — tests that learn from failures
  tl.tween(tests, 1, { at: voice.on(5, 'unit tests') - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(rmLbl, 0, { at: voice.on(5, 'unit tests') - 0.25, dur: 0.3, ease: ease.enter });
  tl.tween(testsLbl, 1, { at: voice.on(5, 'unit tests') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(testSplit, 1, { at: voice.on(5, 'failures') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(moreTicks, 1, { at: voice.on(5, 'failures') + 0.2, dur: 0.9, ease: ease.move });
  for (const ch of [tests, testsLbl]) tl.tween(ch, 0, { at: voice.at(6) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(judgeK, 0, { at: voice.at(6) - 0.2, dur: 0.8, ease: ease.move });

  // 6 — a learned copy of the world: hazy, then sharp; the climber climbs it
  tl.tween(cam, { x: 590, y: 344, k: 1.16 }, { at: voice.at(6), dur: 1.4, ease: ease.move });
  tl.tween(worlds, 0.8, { at: voice.on(6, 'world') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(haze, 1, { at: voice.on(6, 'learned imitation') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(sharp, 1, { at: voice.on(6, 'world model') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(wmLbl, 1, { at: voice.on(6, 'world model'), dur: 0.5, ease: ease.enter });
  tl.tween(aPos, xy(A_HAZE), { at: voice.on(6, 'improves'), dur: 1.0, ease: ease.move });
  tl.tween(aPh, 7, { at: voice.on(6, 'improves'), dur: 1.0, ease: ease.move });
  tl.tween(wmLbl, 0, { at: voice.at(7) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(haze, 0, { at: voice.at(7) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(worlds, 0.25, { at: voice.at(7) - 0.2, dur: 0.8, ease: ease.enter });

  // 7 — a price: everything trembles; three cracks
  tl.tween(cam, { x: 612, y: 344, k: 1.08 }, { at: voice.at(7), dur: 1.4, ease: ease.move });
  tl.tween(shake, 1, { at: voice.on(7, 'price') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(shake, 0.25, { at: voice.on(7, 'price') + 0.6, dur: 1.0, ease: ease.enter });
  tl.tween(cracks, 3, { at: voice.on(7, 'three ways') - 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(threeLbl, 1, { at: voice.on(7, 'three ways'), dur: 0.5, ease: ease.enter });
  tl.tween(threeLbl, 0, { at: voice.at(8) - 0.1, dur: 0.4, ease: ease.enter });

  // 8 — it games its judge; it wins only against the partner it trained with
  tl.tween(aPos, xy(A_LOW), { at: voice.at(8) - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(aPh, 9, { at: voice.at(8) - 0.3, dur: 0.8, ease: ease.move });
  const game = voice.on(8, 'game');
  tl.tween(push, 1, { at: game - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(needleHigh, 1, { at: game + 0.3, dur: 0.6, ease: ease.pop });
  tl.tween(f1Lbl, 1, { at: game, dur: 0.5, ease: ease.enter });
  tl.tween(push, 0, { at: voice.on(8, 'without'), dur: 0.6, ease: ease.move });
  tl.tween(needleHigh, 0, { at: voice.on(8, 'Or it'), dur: 0.6, ease: ease.move });
  tl.tween(cPos, xy(C_BESIDE), { at: voice.on(8, 'win') - 0.3, dur: 0.01, ease: ease.linear });
  tl.tween(cPose, 0, { at: voice.on(8, 'win') - 0.3, dur: 0.01, ease: ease.linear });
  tl.tween(cIn, 1, { at: voice.on(8, 'win') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(aGlow, 1, { at: voice.on(8, 'win'), dur: 0.4, ease: ease.enter });
  tl.tween(cIn, 0, { at: voice.on(8, 'one partner'), dur: 0.3, ease: ease.enter });
  tl.tween(stranger, 1, { at: voice.on(8, 'one partner') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(f2Lbl, 1, { at: voice.on(8, 'only'), dur: 0.5, ease: ease.enter });
  const fall = voice.on(8, 'trained');
  tl.tween(aGlow, 0, { at: fall, dur: 0.3, ease: ease.enter });
  tl.tween(aPos, xy(A_FALL), { at: fall, dur: 0.5, ease: (u) => u * u });
  tl.tween(aTilt, 24, { at: fall, dur: 0.5, ease: ease.enter });

  // 9 — the attacker falls into a few habits; the old attacks crumble; it can only redraw the same one
  const n9 = voice.at(9);
  tl.tween(stranger, 2, { at: n9 - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(aTilt, 0, { at: n9 - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(aPos, xy(A_MID), { at: n9 - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(aPh, 11, { at: n9 - 0.4, dur: 0.9, ease: ease.move });
  tl.set(cPos, xy([C_TOP[0], C_TOP[1] - 100]), n9 - 0.5);
  tl.set(cPose, 1, n9 - 0.5);
  tl.tween(cIn, 1, { at: n9 - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(cPos, xy(C_TOP), { at: n9 - 0.4, dur: 0.6, ease: ease.pop });
  tl.tween(attacks, 1, { at: n9 - 0.5, dur: 0.8, ease: ease.linear });
  const settles = voice.on(9, 'settles');
  tl.tween(same, 1, { at: settles, dur: voice.after(9, 'few habits') - settles + 0.1, ease: ease.move });
  tl.tween(f3Lbl, 1, { at: voice.on(9, 'diversity'), dur: 0.5, ease: ease.enter });
  tl.tween(crumble, 1, { at: voice.on(9, 'blocks') - 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(reachC, 1, { at: voice.on(9, 'find new') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(ghosts, 1, { at: voice.on(9, 'find new'), dur: 0.5, ease: ease.enter });
  tl.tween(ghosts, 0, { at: voice.on(9, 'may not') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(redraw, 1, { at: voice.on(9, 'may not') - 0.1, dur: 0.5, ease: ease.pop });

  // 10 — a person still wrote the rule: a bolted gear that never moves while everything else does
  const n10 = voice.at(10);
  for (const ch of [f1Lbl, f2Lbl, f3Lbl, redraw, reachC]) tl.tween(ch, 0, { at: n10 - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(crackGone, 1, { at: n10, dur: 0.8, ease: ease.enter });
  tl.tween(cam, { x: 590, y: 380, k: 1.08 }, { at: n10, dur: 1.4, ease: ease.move });
  tl.tween(gear, 1, { at: voice.on(10, 'person') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(ruleLbl, 1, { at: voice.on(10, 'rule'), dur: 0.5, ease: ease.enter });
  tl.tween(orbit, 1, { at: n10 + 0.1, dur: 1.6, ease: ease.move });
  tl.tween(drift, 1, { at: voice.on(10, 'change'), dur: 1.0, ease: ease.move });
  tl.tween(motion, 1, { at: voice.on(10, 'not how') - 0.1, dur: 0.8, ease: ease.move });

  return { tl, failLbl, newTags, crackGone, life, cam, aPos, aTilt, aPh, aGlow, cPos, cIn, cPose, loosen, wobble, tasks, tasksLbl, gauge, feedbackLbl, worlds, worldsLbl, ticks, ticksOut, gridVis, band, edgeLbl, miss, split, lessonLit, bandOut, writer, regrow, envGlow, writerLbl, envLbl, peerLbl, place, judgeK, judgeLbl, rmLbl, tickLit, retrain, pairIn, check, needleOn, wPulse, tests, testSplit, moreTicks, testsLbl, haze, sharp, wmLbl, shake, cracks, threeLbl, push, needleHigh, f1Lbl, stranger, f2Lbl, attacks, same, f3Lbl, crumble, ghosts, redraw, reachC, gear, ruleLbl, orbit, drift, motion };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const cam = s.get(scene.cam);
  const motion = s.get(scene.motion);
  const orbit = s.get(scene.orbit);
  const drift = s.get(scene.drift);
  const wob = s.get(scene.wobble);
  const shake = s.get(scene.shake) + motion * 0.35;

  // ---- the climbers
  const ap = s.get(scene.aPos);
  const ang = t * 0.7;
  const orbA: Pt = [560 + Math.cos(ang) * 74, 330 + Math.sin(ang) * 110];
  const orbC: Pt = [560 + Math.cos(ang + Math.PI) * 74, 330 + Math.sin(ang + Math.PI) * 110];
  const ax = lerp(ap.x, orbA[0], orbit);
  const ay = lerp(ap.y, orbA[1], orbit);
  const cp = s.get(scene.cPos);
  const cOrbit = orbit;
  const cx = lerp(cp.x, orbC[0], cOrbit);
  const cy = lerp(cp.y, orbC[1], cOrbit);
  const handL: Pt = [ax - 13, ay - 66];
  const handR: Pt = [ax + 13, ay - 66];

  // ---- the grid
  const gridVis = s.get(scene.gridVis);
  const regrow = s.get(scene.regrow);
  const tasks = s.get(scene.tasks);
  const haze = s.get(scene.haze);
  const sharp = s.get(scene.sharp);
  const attacks = s.get(scene.attacks);
  const same = s.get(scene.same);
  const crumble = s.get(scene.crumble);
  const gear = s.get(scene.gear);
  const attackPos = ATTACKS.map((a) => {
    const u = smooth(same);
    return [lerp(holdX(a.from[0]), holdX(a.to[0]), u), lerp(holdY(a.from[1]), holdY(a.to[1]), u)] as Pt;
  });
  const holds = GRID.map(({ c, r, j }, i) => {
    let x = holdX(c);
    let y = holdY(r);
    if (drift > 0.01) {
      x += Math.sin(t * 0.9 + j * 17) * 5 * drift;
      y += Math.cos(t * 0.7 + j * 11) * 4 * drift;
    }
    // where the writer is, holds regrow first
    const dw = Math.hypot(x - WRITER[0], y - (WRITER[1] - 40)) / 300;
    const back = clamp((regrow * 1.4 - dw) * 3);
    let vis = Math.max(gridVis, back);
    const near = Math.min(Math.hypot(handL[0] - x, handL[1] - y), Math.hypot(handR[0] - x, handR[1] - y));
    if (near < 20) vis = 1;
    for (const p of attackPos) if (attacks > 0.01 && crumble < 1 && Math.hypot(p[0] - x, p[1] - y) < 24) vis = Math.min(vis, 1 - attacks * (1 - crumble));
    if (gear > 0.01 && Math.hypot(GEAR[0] - x, GEAR[1] - y) < STILL_GEAR_R + 18) vis = Math.min(vis, 1 - gear);
    const w = pulse((tasks * 9 - r - j) / 1.5);
    const touch = near < 26 ? clamp(1 - near / 26) * 0.6 : 0;
    return (
      <Hold
        key={i}
        id={ID}
        x={x}
        y={y}
        lit={0}
        flash={w * 0.8 + touch}
        color={WHITE}
        line={w > 0.02 ? mix('#8a93a6', WHITE, w) : undefined}
        opacity={vis * (1 - haze * 0.65)}
      />
    );
  });
  // the learned copy, laid over the wall
  const off: Pt = [(1 - sharp) * 18, -(1 - sharp) * 12];
  const copy =
    haze > 0.01 &&
    GRID.map(({ c, r }, i) => {
      const x = holdX(c) + off[0];
      const y = holdY(r) + off[1];
      return (
        <g key={i} opacity={haze}>
          <circle cx={x} cy={y} r={lerp(26, 14, sharp)} fill="#b8c4d8" opacity={lerp(0.22, 0.06, sharp)} />
          <Hold id={ID} x={x} y={y} line="#d6deea" opacity={lerp(0.25, 0.95, sharp)} size={lerp(36, 30, sharp)} />
        </g>
      );
    });

  // ---- the band of new holds, the miss, and its variants
  const band = s.get(scene.band);
  const bandOut = s.get(scene.bandOut);
  const miss = s.get(scene.miss);
  const split = s.get(scene.split);
  const lessonLit = s.get(scene.lessonLit);
  const bandEls = BAND.map((b, i) => {
    const g = stag(band, i, BAND.length, 1.5);
    const isMiss = i === 2;
    const op = (isMiss ? 1 - split : 1) * bandOut * clamp(g * 2);
    return (
      <Hold key={i} id={ID} x={b.x} y={holdY(B_ROW) + b.dy} shape={b.shape} rot={b.rot} size={30 * g} line={WHITE} flash={pulse(g * 2) * 0.6 + (isMiss ? miss * 0.6 : 0)} color={isMiss && miss > 0 ? ROSE : WHITE} lit={isMiss ? miss * 0.6 : 0} opacity={op} />
    );
  });
  const missMark = miss > 0.01 && split < 0.99 && (
    <g opacity={miss * (1 - split)}>
      <circle cx={B_MISS[0]} cy={B_MISS[1]} r={24} fill="#3a0f1a" fillOpacity={0.55} stroke={ROSE} strokeWidth={3} />
      <path
        d={`M${B_MISS[0] - 15},${B_MISS[1] - 15} L${B_MISS[0] + 15},${B_MISS[1] + 15} M${B_MISS[0] + 15},${B_MISS[1] - 15} L${B_MISS[0] - 15},${B_MISS[1] + 15}`}
        stroke="#07090d"
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d={`M${B_MISS[0] - 15},${B_MISS[1] - 15} L${B_MISS[0] + 15},${B_MISS[1] + 15} M${B_MISS[0] + 15},${B_MISS[1] - 15} L${B_MISS[0] - 15},${B_MISS[1] + 15}`}
        stroke={ROSE}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </g>
  );
  const variants =
    split > 0.01 &&
    VARIANTS.map((v, i) => {
      const u = smooth(split);
      return (
        <Hold
          key={i}
          id={ID}
          x={lerp(B_MISS[0], v.x, u)}
          y={lerp(B_MISS[1], v.y, u)}
          rot={v.rot * u}
          size={lerp(16, 27, u)}
          line={WHITE}
          lit={0}
          color={WHITE}
          flash={pulse(split * 2) * 0.5 + (i === 0 ? pulse(lessonLit * 2) * 0.7 : 0)}
          opacity={bandOut}
        />
      );
    });

  // ---- success ticks
  const ticks = s.get(scene.ticks);
  const ticksOut = s.get(scene.ticksOut);
  const tickEls =
    ticks > 0.01 &&
    ticksOut > 0.01 &&
    SUCCESS.map((ok, i) => {
      const g = stag(ticks, i, SUCCESS.length, 1);
      return <rect key={i} x={WALL.x - 168 + i * 18} y={A0[1] - 80} width={13} height={13} rx={3} fill={ok ? AMBER : 'none'} stroke={ok ? AMBER : '#6b7384'} strokeWidth={1.6} opacity={g * ticksOut} />;
    });

  // ---- the gauge
  const gauge = s.get(scene.gauge);
  const judgeK = s.get(scene.judgeK);
  const retrain = s.get(scene.retrain);
  const pairIn = s.get(scene.pairIn);
  const check = s.get(scene.check);
  const moreTicks = s.get(scene.moreTicks);
  const tickSet = moreTicks > 0.01 ? TICKS_C.map((u, i) => ({ u, o: i % 2 ? moreTicks : 1 })) : TICKS_A.map((u, i) => ({ u: lerp(u, TICKS_B[i], smooth(retrain)) }));
  const push = s.get(scene.push);
  const needleHigh = s.get(scene.needleHigh);
  const ownValue = clamp((G_Y1 - (ay - 66)) / (G_Y1 - G_Y0));
  const value = lerp(ownValue, 0.9, needleHigh) + motion * 0.18 * Math.sin(t * 1.7);
  const gScale = 1 + 0.12 * judgeK;
  const gaugeCx = GAUGE_X;
  const gaugeCy = (G_Y0 + G_Y1) / 2;
  const needleY = lerp(G_Y1, G_Y0, clamp(value));
  const reachTo: Pt = [gaugeCx - 10 - ax, lerp(ay - 66, needleY, 0.9) - ay];

  // ---- tests
  const tests = s.get(scene.tests);
  const testSplit = s.get(scene.testSplit);

  // ---- the stranger
  const stranger = s.get(scene.stranger);
  const stP: Pt = stranger <= 1 ? [lerp(STRANGER0[0], STRANGER1[0], smooth(stranger)), lerp(STRANGER0[1], STRANGER1[1], smooth(stranger))] : STRANGER1;
  const stOp = stranger <= 1 ? clamp(stranger * 3) : clamp(2 - stranger);

  // ---- the writer
  const writer = s.get(scene.writer);
  const place = s.get(scene.place);
  const placed: Pt = [holdX(3), holdY(6)];
  const envGlow = s.get(scene.envGlow);

  // ---- cracks
  const cracks = s.get(scene.cracks);
  const crackGone = s.get(scene.crackGone);

  // ---- tremble
  const jig: Pt = shake > 0.01 ? [Math.sin(t * 29) * shake * 2.4, Math.cos(t * 23) * shake * 1.6] : [0, 0];

  // ---- words
  const worlds = s.get(scene.worlds);
  const gaugeTop = toStage(cam, gaugeCx, gaugeCy - ((gaugeCy - G_Y0) * gScale) - 18);
  const leftOf = (y: number) => toStage(cam, WALL.x - 18, y);
  const rightOf = (y: number) => toStage(cam, WALL.x + WW + 30, y);
  const ticksAt = toStage(cam, WALL.x - 168, A0[1] - 92);
  const writerAt = toStage(cam, WALL.x + WW + 30, WRITER[1] - 30);
  const peerAt = toStage(cam, cp.x - 26, cp.y - 50);
  const testsAt = toStage(cam, gaugeCx + 46, G_Y0 - 20);
  const crackAt = [toStage(cam, gaugeCx + 46, WALL.y + 46), leftOf(WALL.y + 160), toStage(cam, gaugeCx + 46, WALL.y + WH - 60)];
  const gearAt = toStage(cam, GEAR[0] - STILL_GEAR_R - 18, GEAR[1] - 8);
  const worldsAt = toStage(cam, 300, 70);

  // ---- the attacker's holds
  const ghosts = s.get(scene.ghosts);
  const redraw = s.get(scene.redraw);
  const cHand: Pt = [cx + 15, cy + 4];

  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <radialGradient id={`${ID}-world`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#5a6a88" stopOpacity="0.32" />
          <stop offset="0.7" stopColor="#3a4660" stopOpacity="0.12" />
          <stop offset="1" stopColor="#3a4660" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Camera {...cam}>
        {/* the world behind the wall */}
        {worlds > 0.01 && (
          <g opacity={worlds}>
            <rect x={270} y={50} width={620} height={580} rx={40} fill={`url(#${ID}-world)`} />
            <rect x={270} y={50} width={620} height={580} rx={40} fill="none" stroke="#9fb0cc" strokeOpacity={0.35} strokeWidth={1.4} strokeDasharray="2 7" />
          </g>
        )}
        <Motes t={t} x={260} y={40} w={660} h={560} opacity={0.7} />
        <g transform={`translate(${jig[0].toFixed(2)},${jig[1].toFixed(2)})`}>
          <Wall
            id={ID}
            loosen={s.get(scene.loosen) + 0.08 * wob * Math.sin(t * 1.3) + motion * 0.25 * Math.sin(t * 2.1)}
            shake={wob * 0.6 + shake * 1.5}
            t={t}
            frameGlow={envGlow}
            opacity={1}
            slab={1 - haze * 0.5}
          />
          {holds}
          {copy}
          {bandEls}
          {variants}
          {missMark}
          {/* cracks */}
          {[0, 1, 2].map((i) => {
            const u = clamp(cracks - i);
            if (u <= 0.01 || crackGone >= 1) return null;
            return (
              <g key={i} opacity={1 - crackGone}>
                <path d={crackD(CRACKS[i])} fill="none" stroke={ROSE} strokeWidth={8} strokeOpacity={0.18} pathLength={1} strokeDasharray={`${u} 2`} strokeLinecap="round" />
                <path d={crackD(CRACKS[i])} fill="none" stroke={ROSE} strokeWidth={2.6} pathLength={1} strokeDasharray={`${u} 2`} strokeLinejoin="round" strokeLinecap="round" />
              </g>
            );
          })}
          {/* the gauge */}
          <g transform={`translate(${gaugeCx},${gaugeCy}) scale(${gScale}) translate(${-gaugeCx},${-gaugeCy})`}>
            <Gauge id={ID} x={gaugeCx} y0={G_Y0} y1={G_Y1} value={value} ticks={tickSet} tickLit={s.get(scene.tickLit)} glow={judgeK + needleHigh * 0.6} opacity={gauge} needle={s.get(scene.needleOn)} />
          </g>
          {/* two attempts, scored on the gauge; the script marks the second better, and the scale redraws */}
          {pairIn > 0.01 &&
            PAIR.map((a, i) => {
              const g = clamp(pairIn * 2 - i * 0.4);
              const u = lerp(a.before, a.after, smooth(retrain));
              const ly = gaugeCy + (lerp(G_Y1, G_Y0, u) - gaugeCy) * gScale;
              const lx = gaugeCx + 12 * gScale;
              const good = i === 1;
              return (
                <g key={i} opacity={g}>
                  <path d={`M${lx},${ly} C${lx + 40},${ly} ${PAIR_X - 80},${a.y} ${PAIR_X - 40},${a.y}`} fill="none" stroke={AMBER} strokeWidth={1.8} strokeOpacity={0.75} />
                  <circle cx={lx + 2} cy={ly} r={6} fill={AMBER} stroke="#07090d" strokeWidth={2} />
                  <rect x={PAIR_X - 40} y={a.y - 44} width={80} height={88} rx={12} fill="#141821" stroke={good && check > 0.5 ? GREEN : '#5f6778'} strokeWidth={good ? 1.6 + check : 1.6} />
                  <path d={a.d} transform={`translate(${PAIR_X},${a.y})`} fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${g} 2`} />
                  {good && check > 0.01 && (
                    <path
                      d="M-16,0 L-5,11 L17,-13"
                      transform={`translate(${PAIR_X + 44},${a.y - 46 - (1 - check) * 30}) scale(${0.6 + 0.4 * check})`}
                      fill="none"
                      stroke={GREEN}
                      strokeWidth={6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={clamp(check * 2)}
                    />
                  )}
                </g>
              );
            })}
          {/* tests that learn */}
          {tests > 0.01 &&
            TESTS.map((ok, i) => {
              const g = stag(tests, i, TESTS.length, 1);
              const y = G_Y0 + 10 + i * 34;
              const x = gaugeCx + 58;
              if (i === 2 && testSplit > 0.01) {
                const u = smooth(testSplit);
                return (
                  <g key={i} opacity={g}>
                    {[-1, 1].map((sd) => (
                      <rect key={sd} x={x - 10 + sd * 13 * u} y={y - 10 + 0} width={20 - 6 * u} height={20 - 6 * u} rx={3} fill="#2a1219" stroke={ROSE} strokeWidth={1.8 + 1.4 * u} />
                    ))}
                  </g>
                );
              }
              return <rect key={i} x={x - 10} y={y - 10} width={20} height={20} rx={4} fill={ok ? '#0f2a22' : '#2a1219'} stroke={ok ? GREEN : ROSE} strokeWidth={1.8} opacity={g} />;
            })}
          {/* the task writer, part of the wall */}
          {writer > 0.01 && (
            <g opacity={writer}>
              <Glow id={ID} x={WRITER[0]} y={WRITER[1] - 20} r={60} color={WHITE} opacity={envGlow * 0.6 + pulse(s.get(scene.wPulse) * 2) * 0.7} />
              <Climber
                id={ID}
                x={WRITER[0]}
                y={WRITER[1]}
                color={GREY}
                pose={1}
                reach={clamp(Math.sin(place * Math.PI) * 0.9 + clamp(regrow * 3) * (1 - clamp(regrow * 2 - 1)) * 0.7 + pulse(band * 2) * 0.8)}
                reachTo={band > 0.01 && band < 0.99 ? [-70, 10] : [34, -70]}
                tilt={Math.sin(t * 2) * 2}
              />
              <Hold id={ID} x={placed[0]} y={placed[1]} line={WHITE} flash={pulse(place * 2) * 0.8} opacity={clamp(place * 2)} size={30 * clamp(place * 1.5)} />
            </g>
          )}
          {/* the attacker's holds */}
          {attacks > 0.01 &&
            ATTACKS.map((a, i) => {
              const g = stag(attacks, i, ATTACKS.length, 1.2);
              const [x, y] = attackPos[i];
              const shape: Shape = same > 0.5 ? 'tri' : a.shape;
              if (crumble > 0.01) {
                const u = clamp(crumble * 1.4 - i * 0.07);
                return (
                  <g key={i} opacity={1 - u}>
                    {FRAGS.map(([fx, fy, rot], k) => (
                      <path
                        key={k}
                        d="M-6,-5 L6,-3 L0,7 Z"
                        transform={`translate(${x + fx + fx * u * 2},${y + fy + u * u * 140}) rotate(${rot + u * 160})`}
                        fill={mix(CYAN, '#5b6270', clamp(u * 3))}
                        opacity={0.9}
                      />
                    ))}
                  </g>
                );
              }
              return <Hold key={i} id={ID} x={x} y={y} shape={shape} size={30 * g} lit={0.85} color={CYAN} flash={pulse(same * 2) * 0.5} opacity={g} rot={same > 0.5 ? 0 : 10 * i} />;
            })}
          {ghosts > 0.01 &&
            (['star', 'crescent', 'jag'] as Shape[]).map((sh, i) => (
              <Hold key={sh} id={ID} x={cHand[0] + 40 + i * 36} y={cHand[1] - 20 + (i % 2) * 22} shape={sh} dashed line={CYAN} size={26} opacity={ghosts * 0.9} rot={Math.sin(t + i) * 10} />
            ))}
          {redraw > 0.01 && <Hold id={ID} x={cHand[0] + 22} y={cHand[1] + 8} shape="tri" size={26 * redraw} lit={0.85} color={CYAN} opacity={redraw} />}

          {/* the rule */}
          {gear > 0.01 && (
            <g transform={`translate(${GEAR[0]},${GEAR[1]}) scale(${0.7 + 0.3 * gear}) translate(${-GEAR[0]},${-GEAR[1]})`}>
              <Gear id={ID} x={GEAR[0] - jig[0]} y={GEAR[1] - jig[1]} r={STILL_GEAR_R} bolt={1} glow={0.5} opacity={gear} />
            </g>
          )}

          {/* the success ticks */}
          {tickEls}
          <Climber id={ID} x={stP[0]} y={stP[1]} color="#b9bec8" pose={1 - clamp(stranger)} opacity={stOp} phase={stranger * 3} />
          <Climber id={ID} x={cx} y={cy} color={CYAN} pose={orbit > 0.5 ? 0 : s.get(scene.cPose)} opacity={s.get(scene.cIn) + orbit} phase={t * 1.2 * orbit} reach={s.get(scene.reachC)} reachTo={[44, -24]} />
          <Climber id={ID} x={ax} y={ay} color={AMBER} pose={0} phase={s.get(scene.aPh) * Math.PI + orbit * ang * 3} tilt={s.get(scene.aTilt)} glow={s.get(scene.aGlow)} reach={push} reachTo={reachTo} />
        </g>
      </Camera>

      {/* words */}
      <Label x={leftOf(300)[0]} y={leftOf(300)[1]} text="tasks" size={32} anchor="end" opacity={s.get(scene.tasksLbl)} />
      <Label x={gaugeTop[0] - 14} y={gaugeTop[1]} text="feedback" size={32} anchor="start" opacity={s.get(scene.feedbackLbl)} />
      <Label x={worldsAt[0]} y={worldsAt[1]} text="worlds" size={32} anchor="start" opacity={s.get(scene.worldsLbl)} />
      <Label x={ticksAt[0]} y={ticksAt[1]} text="success rate" size={24} anchor="start" color={AMBER} opacity={clamp(ticks * 3) * ticksOut} />
      <Label x={ticksAt[0]} y={ticksAt[1] + 62} text="an example" size={20} anchor="start" color={MUTED} weight={500} opacity={clamp(ticks * 3) * ticksOut} />
      <Label x={rightOf(holdY(B_ROW))[0]} y={rightOf(holdY(B_ROW))[1] + 10} text="at the edge" size={30} anchor="start" opacity={s.get(scene.edgeLbl)} />
      <Label x={rightOf(holdY(B_ROW))[0]} y={rightOf(holdY(B_ROW))[1] + 44} text="of its reach" size={30} anchor="start" opacity={s.get(scene.edgeLbl)} />
      {(() => {
        const at = toStage(cam, B_MISS[0], B_MISS[1] - 34);
        return <Label x={at[0]} y={at[1]} text="failed" size={30} color={ROSE} opacity={s.get(scene.failLbl)} />;
      })()}
      {s.get(scene.newTags) > 0.01 &&
        VARIANTS.map((v, i) => {
          const at = toStage(cam, v.x, v.y - 24);
          return <Label key={i} x={at[0]} y={at[1]} text="new" size={20} weight={500} opacity={s.get(scene.newTags) * bandOut} />;
        })}
      <Label x={writerAt[0]} y={writerAt[1]} text="task writer" size={30} anchor="start" color="#d4d8df" opacity={s.get(scene.writerLbl)} />
      <Label x={writerAt[0]} y={writerAt[1] + 36} text="= environment" size={30} anchor="start" opacity={s.get(scene.envLbl)} />
      <Label x={peerAt[0]} y={peerAt[1]} text="peer" size={30} anchor="end" color={CYAN} opacity={s.get(scene.peerLbl)} />
      <Label x={gaugeTop[0] - 14} y={gaugeTop[1]} text="judge" size={32} anchor="start" opacity={s.get(scene.judgeLbl)} />
      <Label x={gaugeTop[0] - 14} y={gaugeTop[1]} text="reward model" size={32} anchor="start" opacity={s.get(scene.rmLbl)} />
      {check > 0.01 && (() => {
        const at = toStage(cam, PAIR_X + 50, PAIR[1].y + 2);
        const o = clamp(check * 2) * pairIn;
        return (
          <g>
            <Label x={at[0]} y={at[1]} text="scripted teacher," size={22} anchor="start" color={GREEN} weight={600} opacity={o} />
            <Label x={at[0]} y={at[1] + 28} text="not a person" size={22} anchor="start" color={GREEN} weight={500} opacity={o} />
          </g>
        );
      })()}
      <Label x={testsAt[0]} y={testsAt[1]} text="tests that learn" size={28} anchor="start" opacity={s.get(scene.testsLbl)} />
      {tests > 0.01 &&
        ([
          [0, 'pass', GREEN],
          [2, 'fail', ROSE],
        ] as [number, string, string][]).map(([i, w, c]) => {
          const at = toStage(cam, GAUGE_X + 58 + 34, G_Y0 + 10 + i * 34 + 7);
          return <Label key={w} x={at[0]} y={at[1]} text={w} size={24} anchor="start" color={c} weight={600} opacity={stag(tests, i, TESTS.length, 1) * s.get(scene.testsLbl)} />;
        })}
      <Label x={toStage(cam, GAUGE_X, 0)[0] - 40} y={toStage(cam, 0, 140)[1] - 0} text="world model" size={32} anchor="start" opacity={s.get(scene.wmLbl)} />
      <Label x={1080} y={330} text="Three ways" size={40} opacity={s.get(scene.threeLbl)} />
      <Label x={1080} y={378} text="to fail" size={40} opacity={s.get(scene.threeLbl)} />
      <Label x={crackAt[0][0]} y={crackAt[0][1]} text="game its judge" size={28} anchor="start" color={ROSE} opacity={s.get(scene.f1Lbl)} />
      <Label x={crackAt[1][0]} y={crackAt[1][1]} text="one partner only" size={28} anchor="end" color={ROSE} opacity={s.get(scene.f2Lbl)} />
      <Label x={crackAt[2][0]} y={crackAt[2][1]} text="diversity collapse" size={28} anchor="start" color={ROSE} opacity={s.get(scene.f3Lbl)} />
      <Label x={gearAt[0]} y={gearAt[1] - 16} text="rule written" size={30} anchor="end" opacity={s.get(scene.ruleLbl)} />
      <Label x={gearAt[0]} y={gearAt[1] + 20} text="by a person" size={30} anchor="end" opacity={s.get(scene.ruleLbl)} />
    </g>
  );
}

export const vizScene = () => scene;

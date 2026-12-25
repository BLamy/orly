// Practice That Pushes Back, chapter 2: a cyan attacker on top of the wall throws ever stranger holds at the amber
// defender; forgers and robots did the same; the two trails braid up the wall, and the changes have to be kept.
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  CYAN,
  CastDefs,
  Climber,
  GRID,
  Gauge,
  Hold,
  Label,
  Motes,
  Outline,
  ROSE,
  TEAL,
  WALL,
  WALL_C,
  WH,
  WHITE,
  V0,
  V1,
  WW,
  Wall,
  braidPts,
  strandX,
  clamp,
  hangAt,
  holdX,
  holdY,
  lerp,
  mix,
  pulse,
  smooth,
  toStage,
  trailD,
} from './cast';
import type { Pt, Shape } from './cast';
import type { ReactNode } from 'react';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'practice-that-pushes-back-2';
type XY = { x: number; y: number };
const xy = (p: Pt): XY => ({ x: p[0], y: p[1] });

/** for every hold, where each strand passes it (if it does) */
const BRAID_HITS = GRID.map(({ c, r }) => {
  const hx = holdX(c);
  const hy = holdY(r);
  return [1, -1].map((side) => {
    let best = { d: 1e9, v: 0 };
    for (let v = V0; v <= V1; v += 0.02) {
      const d = Math.hypot(strandX(side, v, 1) - hx, holdY(v) - hy);
      if (d < best.d) best = { d, v };
    }
    return best.d < 24 ? best.v : -1;
  });
});

// ---- the positions the climbers take before the braid
const A_START = hangAt(holdX(1), 2);
const A_REACH = hangAt(lerp(holdX(1), holdX(2), 0.7), 3.4);
const A_R4 = hangAt(holdX(2), 4);
const A_STAR = hangAt(holdX(3), 5.2);
const C_TOP: Pt = [holdX(2) - 6, WALL.y - 40];
const C_OFF: Pt = [C_TOP[0], -80];
const C_SIDE = hangAt(holdX(4) + 10, 5.6);
const A_BRAID0: Pt = [strandX(1, V0, 1), holdY(V0) + 66];
const C_BRAID0: Pt = [strandX(-1, V0, 1), holdY(V0) + 66];
const A_BRAID1: Pt = [strandX(1, V1, 1), holdY(V1) + 66];
const C_BRAID1: Pt = [strandX(-1, V1, 1), holdY(V1) + 66];
// teammates: amber takes the hold on teal's planned route to the shared goal, and teal's route bends around it
const GAINED: Pt = [holdX(2) + 4, holdY(5.05)];
const A_TEAM = hangAt(GAINED[0] + 2, 5.05);
const C_TEAM0 = hangAt(holdX(1) - 4, 4.15);
const GOAL: Pt = [holdX(2), holdY(6.15)];
const ROUTE0: Pt[] = [
  [holdX(1) + 9, holdY(4.15)],
  [GAINED[0] - 10, holdY(4.65)],
  [GAINED[0], GAINED[1]],
  [GOAL[0] - 2, holdY(5.6)],
  [GOAL[0], GOAL[1] + 18],
];
const ROUTE1: Pt[] = [
  [holdX(1) + 9, holdY(4.15)],
  [holdX(1) - 14, holdY(4.75)],
  [holdX(1) - 18, holdY(5.3)],
  [GOAL[0] - 52, holdY(5.85)],
  [GOAL[0] - 6, GOAL[1] + 18],
];
const C_TEAM = hangAt(holdX(1) - 18, 5.3);
const GAUGE_X = WALL.x + WW + 70;

// ---- the robot's shoves: when, and where the opponent stands for each (relative to the robot's hips)
const SHOVE_DIRS: Pt[] = [
  [-70, -10],
  [70, 10],
  [-40, -90],
  [74, -40],
  [-72, 20],
  [30, -96],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const cam = tl.channel<CameraState>('cam', { x: 580, y: 340, k: 1.04 }, cameraInterp);
  const aPos = tl.channel<XY>('aPos', xy(A_START));
  const cPos = tl.channel<XY>('cPos', xy(C_OFF));
  const cPose = tl.channel('cPose', 1);
  const cIn = tl.channel('cIn', 0);
  const aTilt = tl.channel('aTilt', 0);
  const climbPh = tl.channel('climbPh', 0);
  // labels on the figures
  const attacker = tl.channel('attacker', 0);
  const defender = tl.channel('defender', 0);
  const jbLbl = tl.channel('jbLbl', 0);
  const forger = tl.channel('forger', 0);
  const spotter = tl.channel('spotter', 0);
  const robot = tl.channel('robot', 0);
  const opponent = tl.channel('opponent', 0);
  const teammate = tl.channel('teammate', 0);
  // thrown holds
  const toss = tl.channel('toss', 0);
  const h1Lit = tl.channel('h1Lit', 0);
  const harder = tl.channel('harder', 0);
  const trick = tl.channel('trick', 0);
  const trickLit = tl.channel('trickLit', 0);
  const thrownOut = tl.channel('thrownOut', 1);
  const spare = tl.channel('spare', 1);
  const reward = tl.channel('reward', 0);
  const rewardIn = tl.channel('rewardIn', 0);
  const climbTrail = tl.channel('climbTrail', 0);
  // 2014: one year card, a forged picture, a stamp
  const year = tl.channel('year', 0);
  const pic = tl.channel('pic', 0);
  const stamp = tl.channel('stamp', 0);
  const picsOut = tl.channel('picsOut', 1);
  // robots
  const shoveW = tl.channel('shoveW', 0);
  const wave = tl.channel('wave', 0);
  const strike = tl.channel('strike', 0);
  // the braid
  const onBraid = tl.channel('onBraid', 0);
  const bp = tl.channel('bp', V0);
  const braidIn = tl.channel('braidIn', 0);
  const amp = tl.channel('amp', 1);
  const greyT = tl.channel('greyT', 0);
  const keepLit = tl.channel('keepLit', 1);
  const groove = tl.channel('groove', 0);
  const coevo = tl.channel('coevo', 0);
  const bothGlow = tl.channel('bothGlow', 0);
  const bend = tl.channel('bend', 0);
  const chat = tl.channel('chat', 0);
  const stay = tl.channel('stay', 0);
  // teammates
  const tealU = tl.channel('tealU', 0);
  const goal = tl.channel('goal', 0);
  const route = tl.channel('route', 0);
  const gained = tl.channel('gained', 0);
  const shift = tl.channel('shift', 0);
  // stage one, and the fixed world
  const stageOne = tl.channel('stageOne', 0);
  const outline = tl.channel('outline', 0);
  const frame = tl.channel('frame', 0.75);
  const frameGlow = tl.channel('frameGlow', 0);
  const circle = tl.channel('circle', 0);
  const envLbl = tl.channel('envLbl', 0);
  const tasksGlow = tl.channel('tasksGlow', 0);
  const sameTasks = tl.channel('sameTasks', 0);
  const sameJudge = tl.channel('sameJudge', 0);
  const judge = tl.channel('judge', 0);
  const loosen = tl.channel('loosen', 0);
  const shake = tl.channel('shake', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the attacker drops onto the top of the wall, slots in a jailbreak, and is rewarded when the defender slips
  const opp = voice.on(0, 'opponent');
  tl.tween(cIn, 1, { at: opp - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(cPos, xy(C_TOP), { at: opp - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(attacker, 1, { at: voice.on(0, 'attacker'), dur: 0.5, ease: ease.enter });
  tl.tween(toss, 1, { at: voice.on(0, 'writes'), dur: 0.8, ease: ease.move });
  tl.tween(jbLbl, 1, { at: voice.on(0, 'jailbreaks'), dur: 0.5, ease: ease.enter });
  tl.tween(jbLbl, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.enter });
  const rew = voice.on(0, 'rewarded');
  tl.tween(aPos, xy(A_REACH), { at: rew - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(climbPh, 1.5, { at: rew - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(aPos, xy(A_START), { at: rew + 0.6, dur: 0.45, ease: (u) => u * u });
  tl.tween(aTilt, 14, { at: rew + 0.6, dur: 0.25, ease: ease.enter });
  tl.tween(aTilt, 0, { at: rew + 0.9, dur: 0.9, ease: ease.pop });
  tl.tween(rewardIn, 1, { at: rew, dur: 0.4, ease: ease.enter });
  tl.tween(reward, 0.45, { at: rew + 1.0, dur: 0.5, ease: ease.pop });

  // 1 — the defender gets better: it takes the hold; the attacker's next holds get smaller and further apart
  tl.tween(defender, 1, { at: voice.on(1, 'defender'), dur: 0.5, ease: ease.enter });
  tl.tween(toss, 3, { at: voice.on(1, 'Every time'), dur: 1.0, ease: ease.move });
  const better = voice.on(1, 'gets better');
  tl.tween(aPos, xy(A_R4), { at: better, dur: 1.0, ease: ease.move });
  tl.tween(climbPh, 4, { at: better, dur: 1.0, ease: ease.move });
  tl.tween(h1Lit, 1, { at: better + 0.8, dur: 0.4, ease: ease.enter });
  tl.tween(climbTrail, 0.45, { at: better, dur: 1.0, ease: ease.move });
  tl.tween(harder, 1, { at: voice.on(1, 'harder') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(rewardIn, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter });

  // 2 — a new trick, an odd shape; it becomes the defender's next lesson
  tl.tween(trick, 1, { at: voice.on(2, 'new tricks') - 0.1, dur: 0.8, ease: ease.move });
  const lesson = voice.on(2, 'next lesson');
  tl.tween(aPos, xy(A_STAR), { at: lesson - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(climbPh, 6, { at: lesson - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(trickLit, 1, { at: lesson + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(climbTrail, 1, { at: lesson - 0.3, dur: 0.9, ease: ease.move });

  // 3 — 2014, on its word only; a forger paints a picture, the spotter stamps it; the forgeries sharpen, the stamps
  // come quicker. The year is gone before this line ends.
  tl.tween(attacker, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(spare, 0, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(defender, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(year, 1, { at: voice.on(3, '2014') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(year, 0, { at: voice.on(3, 'each improving') - 0.3, dur: 0.5, ease: ease.enter });
  const forge = voice.on(3, 'forge');
  tl.tween(forger, 1, { at: forge, dur: 0.5, ease: ease.enter });
  tl.tween(pic, 1, { at: forge - 0.05, dur: 0.9, ease: ease.move });
  const spot = voice.on(3, 'spot');
  tl.tween(spotter, 1, { at: spot - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(stamp, 1, { at: spot, dur: 0.35, ease: ease.pop });
  const each = voice.on(3, 'each improving');
  tl.tween(pic, 2, { at: each - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(stamp, 2, { at: each + 0.45, dur: 0.22, ease: ease.pop });
  tl.tween(pic, 3, { at: each + 0.75, dur: 0.4, ease: ease.move });
  tl.tween(stamp, 3, { at: each + 1.15, dur: 0.18, ease: ease.pop });
  tl.tween(picsOut, 0, { at: voice.at(4) - 0.5, dur: 0.45, ease: ease.enter });
  tl.tween(forger, 0, { at: voice.at(4) - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(spotter, 0, { at: voice.at(4) - 0.5, dur: 0.4, ease: ease.enter });

  // 4 — a robot shoved from a new direction every time, not by one fixed pattern; no year on stage
  tl.tween(cam, { x: 626, y: 360, k: 1.22 }, { at: voice.on(4, 'Robot') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(robot, 1, { at: voice.on(4, 'Robot'), dur: 0.6, ease: ease.enter });
  tl.tween(thrownOut, 0, { at: voice.on(4, 'Robot') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cPose, 0, { at: voice.on(4, 'trained'), dur: 0.6, ease: ease.move });
  tl.tween(cPos, xy(C_SIDE), { at: voice.on(4, 'trained'), dur: 0.9, ease: ease.move });
  tl.tween(opponent, 1, { at: voice.on(4, 'opponent'), dur: 0.5, ease: ease.enter });
  const pushed = voice.on(4, 'pushed');
  tl.tween(shoveW, 1, { at: pushed - 0.35, dur: 0.3, ease: ease.move });
  tl.tween(wave, 1, { at: voice.on(4, 'one fixed') - 0.05, dur: 0.45, ease: ease.draw });
  tl.tween(strike, 1, { at: voice.on(4, 'shoves') - 0.1, dur: 0.35, ease: ease.draw });
  tl.tween(shoveW, 0, { at: voice.end(4) + 0.1, dur: 0.5, ease: ease.move });
  for (const ch of [wave, strike, robot, opponent]) tl.tween(ch, 0, { at: voice.at(5) - 0.1, dur: 0.5, ease: ease.enter });

  // 5 — co-evolution: both climb, and their trails braid
  const c5 = voice.at(5);
  tl.tween(cam, { x: 580, y: 340, k: 1.04 }, { at: c5 - 0.2, dur: 1.4, ease: ease.move });
  tl.tween(climbTrail, 0, { at: c5, dur: 0.6, ease: ease.enter });
  tl.tween(aPos, xy(A_BRAID0), { at: c5, dur: 1.1, ease: ease.move });
  tl.tween(cPos, xy(C_BRAID0), { at: c5, dur: 1.1, ease: ease.move });
  const co = voice.on(5, 'co-evolution');
  tl.set(onBraid, 1, co - 0.05);
  tl.tween(braidIn, 1, { at: co - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(bp, V1, { at: co - 0.05, dur: voice.end(5) - co - 0.2, ease: ease.move });
  tl.tween(coevo, 1, { at: co, dur: 0.6, ease: ease.enter });
  tl.tween(bothGlow, 1, { at: voice.on(5, 'both sides'), dur: 0.5, ease: ease.enter });
  tl.tween(bothGlow, 0, { at: voice.on(5, 'each must'), dur: 0.8, ease: ease.enter });
  tl.tween(bend, 1, { at: voice.on(5, 'learns next') - 0.1, dur: 0.7, ease: ease.draw });

  // 6 — chatting, or competing without updates, doesn't count: the braid unravels; the kept changes carve it back
  const only = voice.on(6, 'only chat');
  tl.tween(bend, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(coevo, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(amp, 0, { at: only, dur: 1.0, ease: ease.move });
  tl.tween(greyT, 1, { at: only, dur: 1.0, ease: ease.move });
  tl.tween(keepLit, 0, { at: only, dur: 0.8, ease: ease.enter });
  tl.tween(chat, 1, { at: only, dur: 0.5, ease: ease.pop });
  tl.tween(chat, 0, { at: voice.on(6, "don't count"), dur: 0.5, ease: ease.enter });
  const kept = voice.on(6, 'have to be kept');
  tl.tween(amp, 1, { at: kept - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(greyT, 0, { at: kept - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(groove, 1, { at: kept - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(keepLit, 1, { at: kept, dur: 0.8, ease: ease.enter });
  tl.tween(stay, 1, { at: voice.on(6, 'changes'), dur: 0.5, ease: ease.enter });
  tl.tween(stay, 0, { at: voice.at(7) - 0.1, dur: 0.5, ease: ease.enter });

  // 7 — teammates: one shared goal; amber takes a hold on teal's route, and teal's route bends around it
  const team = voice.at(7);
  tl.set(aPos, xy(A_BRAID1), team - 0.05);
  tl.set(cPos, xy(C_BRAID1), team - 0.05);
  tl.set(onBraid, 0, team - 0.04);
  tl.tween(braidIn, 0, { at: team - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tealU, 1, { at: team, dur: 0.7, ease: ease.enter });
  tl.tween(cam, { x: 552, y: 352, k: 1.24 }, { at: team, dur: 1.6, ease: ease.move });
  tl.tween(teammate, 1, { at: team + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cPos, xy(C_TEAM0), { at: team + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(climbPh, 8, { at: team + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(goal, 1, { at: voice.on(7, 'share a goal'), dur: 0.6, ease: ease.pop });
  tl.tween(route, 1, { at: voice.on(7, 'goal') - 0.05, dur: 0.8, ease: ease.draw });
  const imp = voice.on(7, 'improvement');
  tl.tween(aPos, xy(A_TEAM), { at: imp - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(climbPh, 10, { at: imp - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(gained, 1, { at: imp + 0.4, dur: 0.4, ease: ease.enter });
  const adj = voice.on(7, 'adjust');
  tl.tween(shift, 1, { at: adj - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cPos, xy(C_TEAM), { at: adj + 0.5, dur: 0.8, ease: ease.move });
  tl.tween(climbPh, 12, { at: adj + 0.5, dur: 0.8, ease: ease.move });

  // 8 — stage one: agents changing each other, in a world that stays fixed (the holds hold still)
  const s8 = voice.at(8);
  for (const ch of [teammate, route, goal, gained]) tl.tween(ch, 0, { at: s8 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tealU, 0, { at: s8, dur: 0.6, ease: ease.enter });
  tl.tween(cam, { x: 580, y: 340, k: 1.04 }, { at: s8 - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(outline, 1, { at: voice.on(8, 'stage one') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(stageOne, 1, { at: voice.on(8, 'stage one'), dur: 0.5, ease: ease.enter });
  tl.tween(braidIn, 1, { at: voice.on(8, 'stage one'), dur: 0.8, ease: ease.enter });
  tl.tween(circle, 1, { at: voice.on(8, 'changing'), dur: 1.4, ease: ease.move });
  const fixedW = voice.on(8, 'stays fixed');
  tl.tween(frame, 1, { at: fixedW - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(frameGlow, 0.8, { at: fixedW - 0.1, dur: 0.5, ease: ease.enter });

  // 9 — that fixed world is the environment: the same tasks and the same judge, however good the opponents get;
  // the tiles stay exactly still until it "has to change"
  const s9 = voice.at(9);
  tl.tween(outline, 0, { at: s9, dur: 0.5, ease: ease.enter });
  tl.tween(stageOne, 0, { at: s9, dur: 0.5, ease: ease.enter });
  tl.tween(frameGlow, 0.2, { at: s9, dur: 0.6, ease: ease.enter });
  tl.tween(cam, { x: 610, y: 340, k: 1.0 }, { at: s9, dur: 1.5, ease: ease.move });
  const envW = voice.on(9, 'environment');
  tl.tween(frameGlow, 1, { at: envW - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(envLbl, 1, { at: envW, dur: 0.5, ease: ease.enter });
  tl.tween(frameGlow, 0.45, { at: envW + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(tasksGlow, 1, { at: voice.on(9, 'tasks') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(sameTasks, 1, { at: voice.on(9, 'the tasks') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(sameJudge, 1, { at: voice.on(9, 'the tasks') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(judge, 1, { at: voice.on(9, 'judge') - 0.1, dur: 0.6, ease: ease.enter });
  const change = voice.on(9, 'has to change');
  tl.tween(loosen, 1, { at: change - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(shake, 1, { at: change - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(frameGlow, 1, { at: change - 0.1, dur: 0.5, ease: ease.enter });

  return { tl, life, cam, aPos, cPos, cPose, cIn, aTilt, climbPh, attacker, defender, jbLbl, forger, spotter, robot, opponent, teammate, toss, h1Lit, harder, trick, trickLit, thrownOut, spare, reward, rewardIn, climbTrail, year, pic, stamp, picsOut, shoveW, wave, strike, onBraid, bp, braidIn, amp, greyT, keepLit, groove, coevo, bothGlow, bend, chat, stay, tealU, goal, route, gained, shift, stageOne, outline, frame, frameGlow, circle, envLbl, tasksGlow, sameTasks, sameJudge, judge, loosen, shake };
}
const scene = buildScene();
const SHOVE_T = (() => {
  const p = voice.on(4, 'pushed');
  return [p, p + 0.7, p + 1.35, voice.on(4, 'real'), voice.on(4, 'real') + 0.6, voice.on(4, 'not one') - 0.2];
})();

/** the climbing trail of the defender before the braid */
const CLIMB_TRAIL = trailD([
  [A_START[0], A_START[1] - 66],
  [lerp(A_START[0], A_R4[0], 0.5) - 8, (A_START[1] + A_R4[1]) / 2 - 66],
  [A_R4[0], A_R4[1] - 66],
  [A_STAR[0], A_STAR[1] - 66],
]);

/** A framed picture of a hill under a sun, from a smudge (q = 0) to crisp (q = 1), with the spotter's stamp on it. */
const PIC_W = 200;
const PIC_H = 140;
function Picture({ x, y, k, q, opacity, stamp }: { x: number; y: number; k: number; q: number; opacity: number; stamp: number }) {
  if (opacity <= 0.01 || k <= 0.02) return null;
  const w = PIC_W / 2;
  const h = PIC_H / 2;
  const wob = (1 - q) * 9;
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(3)})`} opacity={opacity}>
      <rect x={-w - 10} y={-h - 10} width={PIC_W + 20} height={PIC_H + 20} rx={6} fill="#0c1016" stroke={CYAN} strokeWidth={3} />
      <rect x={-w} y={-h} width={PIC_W} height={PIC_H} fill="#12303a" />
      {/* the smudged version */}
      <g opacity={1 - q}>
        <circle cx={40} cy={-30} r={26} fill={CYAN} opacity={0.35} />
        <ellipse cx={-14} cy={44} rx={110} ry={46} fill={CYAN} opacity={0.3} />
      </g>
      {/* the crisp version */}
      <g opacity={0.25 + 0.75 * q}>
        <circle cx={44 + wob} cy={-32 - wob * 0.5} r={17} fill="#e8fbff" />
        <path d={`M${-w},${h} L${-w},${24 + wob} Q${-52},${-18 - wob} ${-6},${18} Q${34},${-4 + wob} ${w},${30} L${w},${h} Z`} fill={CYAN} />
        <path d={`M${-w},${h} L${-w},${50} Q${-10},${26 + wob} ${w},${52} L${w},${h} Z`} fill="#3aa8bb" />
      </g>
      {stamp > 0.01 && (
        <g opacity={clamp(stamp * 1.5)} transform={`scale(${(1.5 - 0.5 * stamp).toFixed(3)})`}>
          <circle r={46} fill="none" stroke={AMBER} strokeWidth={7} />
          <path d="M-24,-24 L24,24 M24,-24 L-24,24" stroke={AMBER} strokeWidth={9} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

/** A small lightning bolt: this hold is a jailbreak. */
function Bolt({ x, y, k = 1, opacity = 1 }: { x: number; y: number; k?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <path d="M2,-9 L-5,1 L0,1 L-3,9 L5,-2 L0,-2 L3,-9 Z" transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k})`} fill="#07202a" opacity={opacity} />;
}

/** The robot: a small jointed arm on a base plate, standing on the wall where the defender was. */
const ROBOT_BASE: Pt = [A_STAR[0], holdY(3) + 2];
const ROBOT_HOLD = { c: 3, r: 3 };
/** the tiles under and around the robot, which the opponent's bumps rearrange after every shove */
const PATCH = GRID.map((g, i) => ({ ...g, i })).filter(({ c, r }) => (r === 1 || r === 2 ? c >= 2 && c <= 4 : r === 3 && (c === 2 || c === 4)));
const PATCH_SHAPES: Shape[] = ['hex', 'tri', 'diamond', 'blob', 'crescent', 'jag', 'star'];
/** the arm's joints for a lean (degrees, + to the right) */
function robotJoints(lean: number, t: number): { sh: Pt; el: Pt; wr: Pt; a2: number } {
  const rad = Math.PI / 180;
  const sh: Pt = [ROBOT_BASE[0], ROBOT_BASE[1] - 16];
  const a1 = (-12 + lean + Math.sin(t * 1.3) * 3) * rad;
  const el: Pt = [sh[0] + Math.sin(a1) * 54, sh[1] - Math.cos(a1) * 54];
  const a2 = (48 + lean * 1.7 + Math.sin(t * 1.3 + 1) * 4) * rad;
  const wr: Pt = [el[0] + Math.sin(a2) * 46, el[1] - Math.cos(a2) * 46];
  return { sh, el, wr, a2 };
}
function Robot({ lean, t, opacity }: { lean: number; t: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const { sh, el, wr, a2 } = robotJoints(lean, t);
  const [bx, by] = ROBOT_BASE;
  const deg = (a2 * 180) / Math.PI;
  const open = 8 + Math.sin(t * 2.2) * 2;
  const seg = (a: Pt, b: Pt, w: number) => (
    <g>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#07090d" strokeWidth={w + 5} strokeLinecap="round" />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={AMBER} strokeWidth={w} strokeLinecap="round" />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#ffd9ad" strokeWidth={w * 0.28} strokeOpacity={0.55} strokeLinecap="round" />
    </g>
  );
  const joint = (p: Pt, r: number) => (
    <g>
      <circle cx={p[0]} cy={p[1]} r={r + 2} fill="#07090d" />
      <circle cx={p[0]} cy={p[1]} r={r} fill="#2a1c0e" stroke={WHITE} strokeWidth={1.8} />
      <circle cx={p[0]} cy={p[1]} r={r * 0.35} fill={WHITE} />
    </g>
  );
  return (
    <g opacity={opacity}>
      <ellipse cx={bx} cy={by + 4} rx={34} ry={7} fill="#000" opacity={0.45} />
      <path d={`M${bx - 30},${by} L${bx - 22},${by - 14} L${bx + 22},${by - 14} L${bx + 30},${by} Z`} fill="#2a1c0e" stroke={AMBER} strokeWidth={2.2} strokeLinejoin="round" />
      {seg(sh, el, 11)}
      {seg(el, wr, 9)}
      <g transform={`translate(${wr[0].toFixed(1)},${wr[1].toFixed(1)}) rotate(${deg.toFixed(1)})`}>
        <path d={`M0,0 L${-open},-6 L${-open + 1},-18`} fill="none" stroke="#07090d" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M0,0 L${open},-6 L${open - 1},-18`} fill="none" stroke="#07090d" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M0,0 L${-open},-6 L${-open + 1},-18`} fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M0,0 L${open},-6 L${open - 1},-18`} fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {joint(sh, 8)}
      {joint(el, 7)}
      {joint(wr, 5.5)}
    </g>
  );
}

/** A thick arrow: one shove. */
function ShoveArrow({ from, to, opacity }: { from: Pt; to: Pt; opacity: number }) {
  if (opacity <= 0.01) return null;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const head = 22;
  const bx = to[0] - ux * head;
  const by = to[1] - uy * head;
  const px = -uy * 14;
  const py = ux * 14;
  return (
    <g opacity={opacity}>
      <line x1={from[0]} y1={from[1]} x2={bx} y2={by} stroke="#07090d" strokeWidth={13} strokeLinecap="round" />
      <line x1={from[0]} y1={from[1]} x2={bx} y2={by} stroke={CYAN} strokeWidth={8} strokeLinecap="round" />
      <polygon points={`${to[0]},${to[1]} ${bx + px},${by + py} ${bx - px},${by - py}`} fill={CYAN} stroke="#07090d" strokeWidth={1.5} strokeLinejoin="round" />
    </g>
  );
}

const WAVE_D = Array.from({ length: 61 }, (_, i) => {
  const x = 930 + i * 4.5;
  const y = 440 + Math.sin((i / 60) * Math.PI * 8) * 22;
  return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
}).join('');

const routeD = (u: number) => trailD(ROUTE0.map((p, i) => [lerp(p[0], ROUTE1[i][0], u), lerp(p[1], ROUTE1[i][1], u)] as Pt));

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const cam = s.get(scene.cam);
  const tealU = s.get(scene.tealU);
  const cColor = tealU > 0.01 ? mix(CYAN, TEAL, tealU) : CYAN;

  // ---- braid
  const onBraid = s.get(scene.onBraid);
  const bp = s.get(scene.bp);
  const amp = s.get(scene.amp);
  const greyT = s.get(scene.greyT);
  const groove = s.get(scene.groove);
  const braidIn = s.get(scene.braidIn);

  // ---- circling, in the fixed environment
  const circle = s.get(scene.circle);
  const ang = t * 0.75;
  const circA: Pt = [560 + Math.cos(ang) * 78, 352 + Math.sin(ang) * 120];
  const circC: Pt = [560 + Math.cos(ang + Math.PI) * 78, 352 + Math.sin(ang + Math.PI) * 120];

  // ---- the defender
  const ap = s.get(scene.aPos);
  let ax = ap.x;
  let ay = ap.y;
  if (onBraid > 0.5) {
    ax = strandX(1, bp, amp);
    ay = holdY(bp) + 66;
  }
  ax = lerp(ax, circA[0], circle);
  ay = lerp(ay, circA[1], circle);
  // shoves
  const shoveW = s.get(scene.shoveW);
  let tilt = s.get(scene.aTilt);
  let cxOff: Pt = [0, 0];
  let cReach = 0;
  let cReachTo: Pt = [0, 0];
  if (shoveW > 0.01) {
    let dx = 0;
    let dt = 0;
    SHOVE_T.forEach((ti, i) => {
      const tau = t - ti;
      if (tau > 0) {
        const k = Math.exp(-tau * 3.2) * Math.sin(tau * 10);
        const d = SHOVE_DIRS[i];
        dx += -Math.sign(d[0]) * k * 12;
        dt += -Math.sign(d[0]) * k * 16;
      }
    });
    ax += dx * shoveW;
    tilt += dt * shoveW;
    // the opponent hops to a new side before each shove
    let idx = -1;
    SHOVE_T.forEach((ti, i) => {
      if (t >= ti - 0.35) idx = i;
    });
    if (idx >= 0) {
      const from = idx > 0 ? SHOVE_DIRS[idx - 1] : ([C_SIDE[0] - ap.x, C_SIDE[1] - ap.y] as Pt);
      const u = smooth((t - (SHOVE_T[idx] - 0.35)) / 0.28);
      const to = SHOVE_DIRS[idx];
      cxOff = [lerp(from[0], to[0], u), lerp(from[1], to[1], u)];
      cReach = clamp(1 - Math.abs(t - SHOVE_T[idx]) / 0.18);
      cReachTo = [-to[0] * 0.55, -to[1] * 0.55 - 40];
    } else {
      cxOff = [C_SIDE[0] - ap.x, C_SIDE[1] - ap.y];
    }
  }

  // ---- the robot: each shove knocks it away from the opponent's side, and it wobbles back
  const robotOp = s.get(scene.robot);
  let lean = 0;
  const arrows: { from: Pt; to: Pt; o: number }[] = [];
  let shovesDone = 0;
  let changeFlash = 0;
  if (robotOp > 0.01) {
    SHOVE_T.forEach((ti, i) => {
      const tau = t - ti;
      if (tau > 0) lean += -Math.sign(SHOVE_DIRS[i][0] || 1) * Math.exp(-tau * 3) * Math.sin(tau * 9 + 0.6) * 26;
      if (t > ti + 0.3) {
        shovesDone = i + 1;
        changeFlash = pulse((t - ti - 0.3) * 4);
      }
      const o = clamp((tau + 0.15) / 0.12) * clamp(1 - (tau - 0.35) / 0.2);
      if (o > 0.01) {
        const d = SHOVE_DIRS[i];
        const len = Math.hypot(d[0], d[1]);
        const c: Pt = [ROBOT_BASE[0] + 10, ROBOT_BASE[1] - 62];
        const push = smooth(clamp((tau + 0.15) / 0.3)) * 10;
        arrows.push({
          from: [c[0] + (d[0] / len) * (88 - push), c[1] + (d[1] / len) * (88 - push)],
          to: [c[0] + (d[0] / len) * (32 - push), c[1] + (d[1] / len) * (32 - push)],
          o,
        });
      }
    });
  }
  const rj = robotJoints(lean, t);

  // ---- the attacker
  const cp = s.get(scene.cPos);
  let cx = cp.x;
  let cy = cp.y;
  if (shoveW > 0.01) {
    cx = lerp(cx, ap.x + cxOff[0], shoveW);
    cy = lerp(cy, ap.y + cxOff[1], shoveW);
  }
  if (onBraid > 0.5) {
    cx = strandX(-1, bp, amp);
    cy = holdY(bp) + 66;
  }
  cx = lerp(cx, circC[0], circle);
  cy = lerp(cy, circC[1], circle);
  const cPose = s.get(scene.cPose);
  const climbPh = s.get(scene.climbPh);
  const phA = onBraid > 0.5 ? bp * Math.PI : climbPh * Math.PI + circle * ang * 3;
  const phC = onBraid > 0.5 ? bp * Math.PI + 1 : climbPh * Math.PI * 0.7 + circle * ang * 3 + 1;

  // ---- thrown holds
  const toss = s.get(scene.toss);
  const harder = s.get(scene.harder);
  const trick = s.get(scene.trick);
  const thrownOut = s.get(scene.thrownOut);
  const spare = s.get(scene.spare);
  const slotOut = (i: number) => thrownOut * (i === 2 ? spare : 1);
  const hand: Pt = [cp.x + 15, cp.y + 4];
  const slots: { from: Pt; to: Pt; size: number; shape: Shape; lit: number; flight: number }[] = [];
  const S1: Pt = [holdX(2), holdY(4)];
  const S2a: Pt = [holdX(3), holdY(5)];
  const S2b: Pt = [holdX(4) + 6, holdY(5.4)];
  const S2c: Pt = [holdX(3), holdY(5.2)];
  const S3a: Pt = [holdX(1), holdY(6)];
  const S3b: Pt = [holdX(0) - 4, holdY(6.3)];
  const f1 = clamp(toss);
  const f2 = clamp(toss - 1);
  const f3 = clamp(toss - 2);
  const s2pos: Pt = trick > 0 ? [lerp(S2b[0], S2c[0], trick), lerp(S2b[1], S2c[1], trick)] : [lerp(S2a[0], S2b[0], harder), lerp(S2a[1], S2b[1], harder)];
  slots.push({ from: hand, to: S1, size: 32, shape: 'square', lit: s.get(scene.h1Lit), flight: f1 });
  slots.push({ from: hand, to: s2pos, size: trick > 0 ? lerp(18, 40, trick) : lerp(32, 18, harder), shape: trick > 0.5 ? 'star' : 'square', lit: s.get(scene.trickLit), flight: f2 });
  slots.push({ from: hand, to: [lerp(S3a[0], S3b[0], harder), lerp(S3a[1], S3b[1], harder)], size: lerp(32, 18, harder), shape: 'square', lit: 0, flight: f3 });
  const occupied = (c: number, r: number) => {
    const x = holdX(c);
    const y = holdY(r);
    let hide = 0;
    slots.forEach((sl, i) => {
      if (sl.flight >= 1 && slotOut(i) > 0.01 && Math.hypot(sl.to[0] - x, sl.to[1] - y) < 20) hide = Math.max(hide, slotOut(i));
    });
    return hide;
  };

  // ---- grid holds
  const keepLit = s.get(scene.keepLit);
  const tasksGlow = s.get(scene.tasksGlow);
  const shake = s.get(scene.shake);
  const holds = GRID.map(({ c, r, j }, i) => {
    const x = holdX(c);
    const y = holdY(r);
    const [va, vc] = BRAID_HITS[i];
    let lit = 0;
    let color = AMBER;
    if (braidIn > 0.01) {
      const la = va >= 0 ? clamp((bp - va) * 4) : 0;
      const lc = vc >= 0 ? clamp((bp - vc) * 4) : 0;
      if (lc > la) color = CYAN;
      lit = Math.max(la, lc) * keepLit * braidIn;
    }
    const wave = pulse((tasksGlow * 9 - r - j) / 1.5);
    const under = c === ROBOT_HOLD.c && r === ROBOT_HOLD.r ? robotOp : 0;
    const inPatch = shovesDone > 0 && PATCH.some((p) => p.i === i) ? robotOp : 0;
    return <Hold key={i} id={ID} x={x} y={y} lit={lit} color={color} flash={wave * 0.5} opacity={(1 - occupied(c, r)) * (1 - Math.max(under, inPatch))} line={wave > 0.05 ? mix(WALL_C, WHITE, wave) : undefined} />;
  });
  const patch =
    shovesDone > 0 && robotOp > 0.01
      ? PATCH.map((p, k) => {
          const shape = PATCH_SHAPES[(k * 3 + shovesDone * 2) % PATCH_SHAPES.length];
          const jx = Math.sin(k * 7.3 + shovesDone * 2.9) * 7;
          const jy = Math.cos(k * 5.1 + shovesDone * 1.7) * 6;
          return <Hold key={`p${k}`} id={ID} x={holdX(p.c) + jx} y={holdY(p.r) + jy} shape={shape} size={26} rot={(k * 37 + shovesDone * 53) % 360} line={mix(WALL_C, WHITE, changeFlash)} flash={changeFlash * 0.5} color={WHITE} opacity={robotOp} />;
        })
      : null;

  // ---- the forged pictures (2014), drawn large on the stage, each stamped by the spotter
  const pic = s.get(scene.pic);
  const stamp = s.get(scene.stamp);
  const picsOut = s.get(scene.picsOut);
  const handStage = toStage(cam, cp.x + 15, cp.y + 4);
  const aHandStage = toStage(cam, ap.x + 13, ap.y - 66);
  const PIC_AT: Pt = [1000, 300];
  const QUAL = [0.1, 0.55, 1];
  const picEls: ReactNode[] = [];
  let beam = 0;
  for (let k = 0; k < 3; k++) {
    const u = pic - k;
    if (u <= 0.001) continue;
    const arrive = smooth(clamp(u));
    const leave = clamp(pic - (k + 1)) ;
    if (leave >= 0.999) continue;
    const x = lerp(handStage[0], PIC_AT[0], arrive) + leave * 160;
    const y = lerp(handStage[1], PIC_AT[1], arrive) - Math.sin(arrive * Math.PI) * 40;
    const st = clamp(stamp - k);
    beam = Math.max(beam, pulse(st * 2) * (1 - leave));
    picEls.push(<Picture key={k} x={x} y={y} k={lerp(0.15, 1, arrive)} q={QUAL[k]} opacity={clamp(u * 3) * (1 - leave) * picsOut} stamp={st} />);
  }

  // ---- words, in stage space
  const aLblAt = toStage(cam, Math.min(ax - 30, WALL.x - 14), ay - 40);
  const aSideAt = toStage(cam, ax + 30, ay - 40);
  const cLblAt = toStage(cam, cx + 30, cy - 40);
  const wallL = toStage(cam, WALL.x, 0)[0];
  const wallR = toStage(cam, WALL.x + WW + 16, 0)[0];
  const robotBody = toStage(cam, rj.el[0] - 10, rj.el[1] + 6);
  const robotAt: Pt = [wallL - 30, robotBody[1] + 10];
  const oppBody = toStage(cam, cx + 14, cy - 30);
  const oppAt: Pt = [wallR + 30, toStage(cam, 0, A_STAR[1] - 120)[1]];
  const ss = shake * 2.2;
  const jig: Pt = shake > 0.01 ? [Math.sin(t * 31) * ss, Math.cos(t * 27) * ss * 0.7] : [0, 0];

  // ---- the strands
  const strands = braidIn > 0.01 && (
    <g>
      {[1, -1].map((side) => {
        const d = trailD(braidPts(side, amp, Math.max(V0 + 0.01, bp)));
        const col = side > 0 ? AMBER : CYAN;
        const c = mix(col, '#6b7280', greyT);
        return (
          <g key={side}>
            {groove > 0.01 && <path d={d} fill="none" stroke="#050608" strokeWidth={11} strokeOpacity={0.9 * groove} strokeLinecap="round" />}
            <path d={d} fill="none" stroke={c} strokeWidth={groove > 0.01 ? 3 + groove : 4} strokeOpacity={braidIn} strokeLinecap="round" />
            <path d={d} fill="none" stroke={c} strokeWidth={13} strokeOpacity={braidIn * (0.16 + 0.1 * groove) * (1 - greyT)} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );

  // where the strands bend each other: at the last crossing below the climbers
  const bend = s.get(scene.bend);
  const vx = 3.25;
  const bx = strandX(1, vx, 1);
  const by = holdY(vx);

  const outline = s.get(scene.outline);
  const year = s.get(scene.year);
  const wave = s.get(scene.wave);
  const strike = s.get(scene.strike);
  const rewardIn = s.get(scene.rewardIn);
  const reward = s.get(scene.reward);
  const goal = s.get(scene.goal);
  const route = s.get(scene.route);
  const gained = s.get(scene.gained);
  const shift = s.get(scene.shift);
  const chat = s.get(scene.chat);
  const judge = s.get(scene.judge);
  const tealAt = toStage(cam, Math.min(cx - 30, WALL.x - 14), cy - 40);
  const goalAt = toStage(cam, GOAL[0] + WW / 2 + 10, GOAL[1] + 10);
  const gaugeAt = toStage(cam, GAUGE_X, WALL.y + 20);

  return (
    <g>
      <CastDefs id={ID} />
      <Camera {...cam}>
        <Motes t={t} x={260} y={-60} w={640} h={640} opacity={0.7} />
        <g transform={`translate(${jig[0].toFixed(2)},${jig[1].toFixed(2)})`}>
          <Wall id={ID} frame={s.get(scene.frame)} frameGlow={s.get(scene.frameGlow)} loosen={s.get(scene.loosen)} shake={shake * 2} t={t} />
          {holds}
          {patch}
          {strands}
          {bend > 0.01 && (
            <g opacity={bend} fill="none" strokeLinecap="round">
              <path d={`M${bx + 8},${by + 30} Q${bx + 40},${by - 4} ${bx - 4},${by - 34}`} stroke={AMBER} strokeWidth={2.2} pathLength={1} strokeDasharray={`${bend} 2`} />
              <path d={`M${2 * 560 - bx - 8},${by + 30} Q${2 * 560 - bx - 40},${by - 4} ${2 * 560 - bx + 4},${by - 34}`} stroke={CYAN} strokeWidth={2.2} pathLength={1} strokeDasharray={`${bend} 2`} />
            </g>
          )}
          <path d={CLIMB_TRAIL} fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={`${s.get(scene.climbTrail)} 2`} opacity={thrownOut} />
          {slots.map((sl, i) => {
            if (sl.flight <= 0) return null;
            const u = sl.flight;
            const x = lerp(sl.from[0], sl.to[0], u);
            const y = lerp(sl.from[1], sl.to[1], u) - Math.sin(u * Math.PI) * 50;
            return (
              <Hold
                key={i}
                id={ID}
                x={x}
                y={y}
                shape={sl.shape}
                size={sl.size * (0.5 + 0.5 * u)}
                lit={u >= 1 ? 1 : 0.7}
                color={sl.lit > 0.5 ? AMBER : CYAN}
                flash={u >= 1 ? 0 : 0.4}
                opacity={slotOut(i)}
                rot={sl.shape === 'star' ? t * 20 * (1 - sl.lit) : 0}
              />
            );
          })}
          {slots.map((sl, i) => {
            if (sl.flight <= 0 || sl.shape !== 'square' || sl.lit > 0.5) return null;
            const u = sl.flight;
            const x = lerp(sl.from[0], sl.to[0], u);
            const y = lerp(sl.from[1], sl.to[1], u) - Math.sin(u * Math.PI) * 50;
            return <Bolt key={`b${i}`} x={x} y={y} k={(sl.size / 30) * (0.5 + 0.5 * u)} opacity={slotOut(i)} />;
          })}
          {/* the shared goal and the teammate's next hold */}
          <Hold id={ID} x={GOAL[0]} y={GOAL[1]} shape="star" size={40} lit={1} color={WHITE} flash={0.2 + 0.15 * Math.sin(t * 3)} opacity={goal} />
          {/* the hold amber gains, on teal's planned route; teal's route bends around it */}
          <Hold id={ID} x={GAINED[0]} y={GAINED[1]} size={30} lit={gained} color={AMBER} flash={pulse(gained * 2) * 0.8} opacity={clamp(route * 2) * (gained > 0 ? 1 : 0.9)} />
          {route > 0.01 && (
            <g opacity={tealU}>
              {shift > 0.01 && shift < 0.99 && <path d={routeD(0)} fill="none" stroke={TEAL} strokeWidth={3} strokeOpacity={0.35 * (1 - shift)} strokeDasharray="4 6" strokeLinecap="round" />}
              <path d={routeD(smooth(shift))} fill="none" stroke={TEAL} strokeWidth={9} strokeOpacity={0.18} strokeLinecap="round" pathLength={1} strokeDasharray={`${route} 2`} />
              <path d={routeD(smooth(shift))} fill="none" stroke={TEAL} strokeWidth={3.2} strokeLinecap="round" pathLength={1} strokeDasharray={`${route} 2`} />
            </g>
          )}

          {/* the reward bar beside the attacker */}
          {rewardIn > 0.01 && (
            <g opacity={rewardIn}>
              <rect x={cp.x - 44} y={cp.y - 50} width={10} height={52} rx={4} fill="#11151c" stroke={CYAN} strokeWidth={1.4} />
              <rect x={cp.x - 42} y={cp.y + 0 - 48 * reward} width={6} height={48 * reward} rx={2} fill={CYAN} />
            </g>
          )}
          {/* the outline of stage one, around the two climbers */}
          <Outline x={470} y={170} w={190} h={250} p={outline} lit={outline} />
          <Gauge id={ID} x={GAUGE_X} y0={WALL.y + 50} y1={WALL.y + WH - 30} value={clamp((560 - ay) / 380)} ticks={Array.from({ length: 9 }, (_, i) => ({ u: i / 8 }))} tickLit={judge} glow={judge * (0.5 + 0.3 * s.get(scene.shake))} opacity={judge} />
          <Climber id={ID} x={ax} y={ay} color={AMBER} pose={0} phase={phA} tilt={tilt} glow={s.get(scene.bothGlow)} opacity={1 - robotOp} />
          <Robot lean={lean} t={t} opacity={robotOp} />
          <Climber id={ID} x={cx} y={cy} color={cColor} pose={cPose} phase={phC} opacity={s.get(scene.cIn)} glow={s.get(scene.bothGlow)} reach={cReach} reachTo={cReachTo} />
          {arrows.map((a, i) => (
            <ShoveArrow key={i} from={a.from} to={a.to} opacity={a.o * robotOp} />
          ))}
          {chat > 0.01 &&
            [
              [ax + 34, ay - 92],
              [cx - 34, cy - 92],
            ].map(([x, y], i) => (
              <g key={i} opacity={chat} transform={`translate(${x},${y}) scale(${0.6 + 0.4 * chat})`}>
                <path d="M-20,-12 h40 a6,6 0 0 1 6,6 v12 a6,6 0 0 1 -6,6 h-24 l-8,8 v-8 h-8 a6,6 0 0 1 -6,-6 v-12 a6,6 0 0 1 6,-6 z" fill="#161a22" stroke="#9aa3b2" strokeWidth={1.5} transform={i ? 'scale(-1,1)' : undefined} />
                {[-9, 0, 9].map((dx) => (
                  <circle key={dx} cx={dx} cy={0} r={2.4} fill="#cfd5df" />
                ))}
              </g>
            ))}
        </g>
      </Camera>

      {/* the forged pictures, and the spotter's look at each */}
      {beam > 0.01 && <line x1={aHandStage[0] + 8} y1={aHandStage[1]} x2={PIC_AT[0] - PIC_W / 2 - 12} y2={PIC_AT[1]} stroke={AMBER} strokeWidth={3} strokeDasharray="2 7" strokeLinecap="round" opacity={beam * picsOut} />}
      {picEls}

      {/* words */}
      <Label x={cLblAt[0]} y={cLblAt[1]} text="attacker" size={30} anchor="start" color={CYAN} opacity={s.get(scene.attacker)} />
      <Label x={aLblAt[0]} y={aLblAt[1]} text="defender" size={30} anchor="end" color={AMBER} opacity={s.get(scene.defender)} />
      <Label x={cLblAt[0] - 64} y={cLblAt[1] - 6} text="forger" size={30} anchor="end" color={CYAN} opacity={s.get(scene.forger)} />
      <Label x={aSideAt[0]} y={aSideAt[1] + 60} text="spotter" size={30} anchor="start" color={AMBER} opacity={s.get(scene.spotter)} />
      {s.get(scene.robot) > 0.01 && (
        <line x1={robotAt[0] + 8} y1={robotAt[1] - 10} x2={robotBody[0]} y2={robotBody[1]} stroke={AMBER} strokeWidth={1.6} strokeOpacity={0.7} opacity={s.get(scene.robot)} />
      )}
      <Label x={robotAt[0]} y={robotAt[1]} text="robot" size={30} anchor="end" color={AMBER} opacity={s.get(scene.robot)} />
      {s.get(scene.opponent) > 0.01 && (
        <line x1={oppAt[0] - 8} y1={oppAt[1] - 10} x2={oppBody[0]} y2={oppBody[1]} stroke={CYAN} strokeWidth={1.6} strokeOpacity={0.7} opacity={s.get(scene.opponent)} />
      )}
      <Label x={oppAt[0]} y={oppAt[1]} text="opponent" size={30} anchor="start" color={CYAN} opacity={s.get(scene.opponent)} />
      {s.get(scene.jbLbl) > 0.01 && (() => {
        const hold = toStage(cam, slots[0].to[0] - 20, slots[0].to[1]);
        const at: Pt = [wallL - 26, hold[1] + 9];
        return (
          <g opacity={s.get(scene.jbLbl)}>
            <line x1={at[0] + 8} y1={hold[1]} x2={hold[0]} y2={hold[1]} stroke={CYAN} strokeWidth={1.6} strokeOpacity={0.7} />
            <Label x={at[0]} y={at[1]} text="jailbreak" size={28} anchor="end" color={CYAN} />
          </g>
        );
      })()}
      <Label x={tealAt[0]} y={tealAt[1]} text="teammate" size={30} anchor="end" color={TEAL} opacity={s.get(scene.teammate)} />
      {rewardIn > 0.01 && (() => {
        const at = toStage(cam, cp.x - 54, cp.y - 14);
        return <Label x={at[0]} y={at[1]} text="attacker's reward" size={24} anchor="end" color={CYAN} opacity={rewardIn} weight={500} />;
      })()}
      <Label x={1000} y={150} text="2014" size={96} weight={700} opacity={year} />
      <Label x={1040} y={330} text="co-evolution" size={40} opacity={s.get(scene.coevo)} />
      <Label x={1040} y={330} text="changes must stay" size={34} opacity={s.get(scene.stay)} />
      <Label x={goalAt[0]} y={goalAt[1]} text="shared goal" size={30} anchor="start" opacity={goal} />
      <Label x={1040} y={330} text="Stage one" size={40} anchor="middle" opacity={s.get(scene.stageOne)} />
      <Label x={gaugeAt[0]} y={gaugeAt[1]} text="judge" size={30} opacity={judge} />
      {s.get(scene.envLbl) > 0.01 && (() => {
        const at = toStage(cam, WALL.x - 22, WALL.y + 150);
        return <Label x={at[0]} y={at[1]} text="environment" size={32} anchor="end" opacity={s.get(scene.envLbl)} />;
      })()}
      <Label x={1090} y={300} text="same tasks," size={34} opacity={s.get(scene.sameTasks)} />
      <Label x={1090} y={344} text="same judge" size={34} opacity={s.get(scene.sameJudge)} />

      {/* one fixed pattern of shoves: a tidy wave flashes, and is crossed out */}
      {wave > 0.01 && (
        <g opacity={clamp(wave * 2)}>
          {[0, 1].map((layer) => (
            <path
              key={layer}
              d={WAVE_D}
              fill="none"
              stroke={layer ? mix('#c9d0db', WHITE, pulse(wave * 2) ) : WHITE}
              strokeWidth={layer ? 3.5 : 12}
              strokeOpacity={layer ? 1 - 0.45 * strike : 0.25 * pulse(wave * 1.6) }
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${wave} 2`}
            />
          ))}
          <Label x={1065} y={392} text="fixed pattern" size={28} opacity={1 - 0.3 * strike} />
          {[
            [1025, 410, 1105, 470],
            [1105, 410, 1025, 470],
          ].map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ROSE} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray={`${clamp(strike * 2 - i)} 2`} />
          ))}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

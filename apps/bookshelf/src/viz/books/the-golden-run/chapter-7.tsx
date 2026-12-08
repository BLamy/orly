// Chapter 7 — A Gym for Browser Agents
//
// Sources.
//   Repo: replayio/full-stack-osx-demo@9152c0247d50b83ded187cebe6b79b98aef6d8f8, apps/inspector/
//     plans/deterministic-simulation-testing.md: "A click in the forked page reaches the forked worker and comes back,
//       through the real code on both sides, with only the network standing in"; "all 52 with a Buy button took a
//       click, at a median of 161 ms"; "the object's SQL and `served` read from inside the fork"; the fork table
//       (with two orders the recorded receipt is 8e875cf9..., $3.15, loyal, 4 left); "The real internet: what a fork
//       sends out goes to the simulator, or fails by name"; the simulator's actions ("deliver a request, complete a
//       parked call, fail it, fail it after it took effect (the lost reply above), advance the clock ... With a page
//       in the loop, also a click and a frame"); "verified by hand, not by a loop".
//     plans/closing-the-fork-gaps.md: at 10 minutes, "A fork, a click and a read | A median of 106 ms, and 530 ms at
//       most" (a real page used for 10 minutes, 9.6 million steps); "A click in a fork today is `dispatchEvent`, so
//       `isTrusted` is false"; "New text in a picture stays garbled. Letters the recording never drew come from a
//       stand-in font"; "A full page load in a fork is refused by name".
//     tasks/epic-3-simulation/E3-T76-seeds-with-a-page.md, status: pending: "Nothing's run a seed with a page in it."
//   Papers.
//     Koh, McAleer, Fried, Salakhutdinov, "Tree Search for Language Model Agents", https://arxiv.org/abs/2407.01476:
//       "During backtracking, we reset the environment and apply the same sequence after resetting the environment";
//       "placing an order on an e-commerce site is typically difficult to undo".
//     Schulman, Levine, Moritz, Jordan, Abbeel, "Trust Region Policy Optimization", https://arxiv.org/abs/1502.05477,
//       the vine method: "limits this algorithm to settings where the system can be reset to an arbitrary state".
//     Qi et al., "WebRL", https://arxiv.org/abs/2411.02337: "the scarcity of training tasks, sparse feedback signals,
//       and policy distribution drift"; "a robust outcome-supervised reward model (ORM)".
//   Everything tagged "proposal" is this book's: a loop that forks a page eight ways, the comparison with the golden
//   run as a reward, the success profile along the recording, seeds with a page in them, and recordings as a task
//   set. None of it is in the repo, and no agent has been trained. Returns, rates and task names drawn here are
//   schematic and say so on screen.
//
// Beat sheet. One machine: an agent and a page joined by two arrows, standing on the golden run.
//  1. The agent, the page, an observation arrow, an action arrow, a reward.
//  2. A live test site as one grey timeline. To back up one step the playhead resets and replays sixteen actions.
//     The Buy button is ringed: an order is hard to undo.
//  3. The grey timeline turns gold. A fork leaves it and becomes the page: fork, click and read in about a tenth of
//     a second. Buy is pressed in the fork; what leaves a fork goes to the simulator.
//  4. Three calls, three rows, each tagged "in the repo": reset, observe, step.
//  5. A fourth row, fork, tagged "proposal". The page fans into eight small copies, one click each.
//  6. Each copy gets a return; the siblings' mean is subtracted; the vine method's condition is quoted.
//  7. Two world cards, the branch's and the golden run's, compared: the reward.
//  8. A success profile along the recording, revealed as the frontier walks back. It falls off two cliffs, and the
//     forks go there.
//  9. One moment, three conditions: the reply arrives, comes late, never comes.
// 10. A stack of recordings, each one a task.
// 11. and 12. Four honest chips.
// 13. The machine again, with the one thing both methods ask of it.
import { CAMERA_HOME, Camera, MathLabel, Timeline, cameraInterp, colors, ease } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { Chip, FAIL, FORK, Fade, GOLD, GoldenTape, Heading, IDEA, MONO, PASS, Tag, bump, clamp01, lerp, narrator, seg } from './kit';

// ---- the golden run: two lanes on one timeline ---------------------------------------------------------------
const STEPS = 24;
const TP = { x: 200, y: 470, w: 880, h: 16 }; // the page's lane
const TS = { x: 200, y: 500, w: 880, h: 16 }; // the server's lane
const stepX = (k: number) => TP.x + (TP.w * k) / STEPS;
const END_X = TP.x + TP.w;
const FORK_K = 17; // the step the fork is taken at (schematic position)
const FXK = stepX(FORK_K);

// ---- the agent and the page ----------------------------------------------------------------------------------
const AG = { x: 96, y: 214, w: 210, h: 124 };
const PG = { x: 850, y: 150, w: 320, h: 232 };
interface Target {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}
// Eight things the agent could click, in page coordinates.
const TARGETS: Target[] = [
  { x: 16, y: 36, w: 58, h: 22, label: 'Menu' },
  { x: 82, y: 36, w: 64, h: 22, label: 'Orders' },
  { x: 154, y: 36, w: 52, h: 22, label: 'Cart' },
  { x: 16, y: 122, w: 28, h: 28, label: '−' },
  { x: 76, y: 122, w: 28, h: 28, label: '+' },
  { x: 120, y: 120, w: 92, h: 32, label: 'Buy' },
  { x: 16, y: 164, w: 104, h: 26, label: 'Apply code' },
  { x: 128, y: 164, w: 112, h: 26, label: 'Cancel order' },
];
const BUY = 5;
const BUY_C = { x: PG.x + TARGETS[BUY].x + TARGETS[BUY].w / 2, y: PG.y + TARGETS[BUY].y + TARGETS[BUY].h / 2 };

// the two arrows of the loop
const OBS_END = { x: AG.x + AG.w + 8, y: 246 };
const ACT_END = { x: PG.x - 6, y: 316 };
const OBS_D = `M ${PG.x - 6} 226 C 700 168, 470 168, ${OBS_END.x} ${OBS_END.y}`;
const ACT_D = `M ${AG.x + AG.w + 8} 306 C 470 376, 700 376, ${ACT_END.x} ${ACT_END.y}`;
// the fork: from both lanes up into the page
const CONN_TOP = { x: PG.x + 30, y: PG.y + PG.h + 4 };
const CONN_D = `M ${FXK} ${TS.y + TS.h} L ${FXK} ${TP.y} C ${FXK} 428, ${CONN_TOP.x} 432, ${CONN_TOP.x} ${CONN_TOP.y}`;
// a click's round trip: the button, down the fork, the server's lane
const TRIP: [number, number][] = [
  [BUY_C.x, BUY_C.y],
  [CONN_TOP.x, CONN_TOP.y],
  [FXK + 16, 440],
  [FXK, TP.y],
  [FXK, TS.y + TS.h / 2],
];
function along(pts: [number, number][], u: number): [number, number] {
  const t = clamp01(u) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(t));
  const f = t - i;
  return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)];
}

// ---- beat 4 and 5: the calls ---------------------------------------------------------------------------------
const CALLS = [
  { name: 'reset(G, step)', what: 'restore a step of the golden run', built: true },
  { name: 'observe()', what: "read the forked page's elements", built: true },
  { name: 'step(click)', what: "the app's real code, to the forked server and back", built: true },
  { name: 'fork()', what: 'eight clicks from one instant, as a loop: not written', built: false },
];
const ROW_X = 340;
const ROW_Y = 188;
const ROW_W = 480;
const ROW_H = 44;
const ROW_PITCH = 50;

// ---- beat 5 and 6: eight copies of one instant ---------------------------------------------------------------
const MINI = 0.33;
const MW = PG.w * MINI;
const MH = PG.h * MINI;
const SLOT = (i: number) => ({ x: 352 + (i % 4) * 120, y: 184 + Math.floor(i / 4) * 108 });
const RETURN = TARGETS.map((_, i) => (i === BUY ? 1 : -1)); // schematic: one click of eight finishes the task
const MEAN = RETURN.reduce((a, b) => a + b, 0) / RETURN.length;

// ---- beat 8: success by starting step (schematic) ------------------------------------------------------------
// Starting later leaves fewer clicks to get right, so the profile only falls as the start moves earlier. It falls
// off a cliff where the step just before it is one the agent has not learned.
const RATE = [0.12, 0.12, 0.13, 0.14, 0.14, 0.15, 0.15, 0.16, 0.17, 0.17, 0.18, 0.18, 0.5, 0.5, 0.52, 0.53, 0.54, 0.55, 0.94, 0.95, 0.96, 0.97, 0.98, 1];
const CLIFFS = [17, 11];
const BAR_BASE = 440;
const BAR_MAX = 170;
const BAR_W = TP.w / STEPS - 6;

// ---- beat 9: one moment, three conditions --------------------------------------------------------------------
const COND_K = 12;
const CONDS = [
  { title: 'the reply arrives', how: 'deliver the request' },
  { title: 'the reply comes late', how: 'advance the clock first' },
  { title: 'the reply never comes', how: 'fail it after it took effect' },
];
const COND_X = [300, 540, 780];
const COND_Y = 204;
const COND_W = 200;
const COND_H = 126;

// ---- beat 10: recordings as tasks (names are examples) -------------------------------------------------------
const TASKS = [
  { name: 'buy an espresso', len: 520 },
  { name: 'apply a code', len: 430 },
  { name: 'cancel an order', len: 560 },
  { name: 'change the quantity', len: 380 },
  { name: 'find an old order', len: 480 },
];

// ---- beats 11 and 12: what a browser agent would hit today ---------------------------------------------------
const GAPS = [
  'a click in a fork is dispatchEvent, so isTrusted is false',
  'a full page load in a fork is refused by name',
  'new text in a picture comes from a stand-in font: garbled',
  'nothing has run a seed with a page in it',
];

export function buildScene() {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const headU = tl.channel('headU', 0);
  // the machine
  const agU = tl.channel('agU', 0); // the agent
  const pgU = tl.channel('pgU', 0); // the page
  const arrU = tl.channel('arrU', 1); // the arrows, as a group
  const obsU = tl.channel('obsU', 0);
  const actU = tl.channel('actU', 0);
  const pressU = tl.channel('pressU', 0); // each whole number is one press of Buy
  const rewU = tl.channel('rewU', 0);
  const envU = tl.channel('envU', 0);
  // beat 2
  const liveU = tl.channel('liveU', 0);
  const headK = tl.channel('headK', FORK_K);
  const resetU = tl.channel('resetU', 0);
  const replayU = tl.channel('replayU', 0);
  const quoteU = tl.channel('quoteU', 0);
  const destU = tl.channel('destU', 0);
  const b2OutU = tl.channel('b2OutU', 0);
  // beat 3
  const goldU = tl.channel('goldU', 0);
  const tapeOp = tl.channel('tapeOp', 1);
  const tapeLblU = tl.channel('tapeLblU', 0);
  const connU = tl.channel('connU', 0);
  const connOp = tl.channel('connOp', 1);
  const blueU = tl.channel('blueU', 0);
  const timeU = tl.channel('timeU', 0);
  const buyU = tl.channel('buyU', 0);
  const safeU = tl.channel('safeU', 0);
  const b3OutU = tl.channel('b3OutU', 0);
  // beats 4 and 5
  const rowU = tl.channel('rowU', 0); // 0..4 rows
  const pulseU = tl.channel('pulseU', 0); // reset: a dot runs up the fork
  const scanU = tl.channel('scanU', 0); // observe: the page's elements are outlined
  const scanOp = tl.channel('scanOp', 1);
  const tripU = tl.channel('tripU', 0); // step: a click's round trip
  const tblOutU = tl.channel('tblOutU', 0);
  const fanU = tl.channel('fanU', 0);
  const fanLblU = tl.channel('fanLblU', 0);
  const sameU = tl.channel('sameU', 0);
  // beat 6
  const retU = tl.channel('retU', 0);
  const mathU = tl.channel('mathU', 0);
  const advU = tl.channel('advU', 0);
  const vineU = tl.channel('vineU', 0);
  const b6OutU = tl.channel('b6OutU', 0);
  // beat 7
  const cardU = tl.channel('cardU', 0); // 0..2: the branch's world, then the golden run's
  const eqU = tl.channel('eqU', 0);
  const rew2U = tl.channel('rew2U', 0);
  const orU = tl.channel('orU', 0);
  const b7OutU = tl.channel('b7OutU', 0);
  // beat 8
  const barsU = tl.channel('barsU', 0);
  const frontIn = tl.channel('frontIn', 0);
  const frontX = tl.channel('frontX', STEPS);
  const dipU = tl.channel('dipU', 0);
  const fansU = tl.channel('fansU', 0);
  const b8OutU = tl.channel('b8OutU', 0);
  // beat 9
  const condU = tl.channel('condU', 0); // 0..3 cards
  const condTagU = tl.channel('condTagU', 0); // 0..2 lines
  const b9OutU = tl.channel('b9OutU', 0);
  // beat 10
  const stackTitleU = tl.channel('stackTitleU', 0);
  const stackU = tl.channel('stackU', 0); // 0..5 recordings
  const scarceU = tl.channel('scarceU', 0);
  const b10OutU = tl.channel('b10OutU', 0);
  // beats 11 and 12
  const honTitleU = tl.channel('honTitleU', 0);
  const honU = tl.channel('honU', 0); // 0..4 chips
  const honSrcU = tl.channel('honSrcU', 0);
  const honOutU = tl.channel('honOutU', 0);
  // beat 13
  const footU = tl.channel('footU', 0);
  const coreU = tl.channel('coreU', 0);
  const glowU = tl.channel('glowU', 0);

  const n = narrator(tl);

  // BEAT 1: the loop every agent trains in
  const c1 = n.line(
    'The loop is finished, so aim it at one job: teaching a model to use a browser. The agent reads a page, clicks, and earns a reward if the task ends well.',
  );
  tl.tween(headU, 1, { at: c1 + 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(agU, 1, { at: c1 + 0.7, dur: 0.7, ease: ease.enter });
  tl.tween(pgU, 1, { at: c1 + 1.3, dur: 0.7, ease: ease.enter });
  tl.tween(envU, 1, { at: c1 + 2.6, dur: 0.6, ease: ease.enter });
  tl.tween(obsU, 1, { at: c1 + 6.8, dur: 1.0, ease: ease.draw });
  tl.tween(actU, 1, { at: c1 + 8.3, dur: 0.9, ease: ease.draw });
  tl.tween(pressU, 1, { at: c1 + 9.0, dur: 0.7, ease: ease.linear });
  tl.tween(rewU, 1, { at: c1 + 9.9, dur: 0.6, ease: ease.pop });

  // BEAT 2: search on a live site backs up by starting over
  const c2 = n.line(
    "One research team ran tree search for web agents on test sites. To back up a step, they reset the environment and replayed every action. And they warned about actions that can't be undone, like placing an order.",
  );
  tl.tween(agU, 0.15, { at: c2 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(arrU, 0.12, { at: c2 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(rewU, 0, { at: c2 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(envU, 0, { at: c2 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(liveU, 1, { at: c2 + 0.5, dur: 0.8, ease: ease.enter });
  tl.tween(cam, { x: 660, y: 372, k: 1.05 }, { at: c2 + 0.5, dur: 1.4, ease: ease.move });
  tl.tween(resetU, 1, { at: c2 + 4.9, dur: 0.6, ease: ease.draw });
  tl.tween(headK, 0, { at: c2 + 5.3, dur: 0.6, ease: ease.move });
  tl.tween(quoteU, 1, { at: c2 + 5.6, dur: 0.7, ease: ease.enter });
  tl.tween(replayU, 1, { at: c2 + 6.6, dur: 2.8, ease: ease.linear });
  tl.tween(headK, 16, { at: c2 + 6.6, dur: 2.8, ease: ease.linear });
  tl.tween(destU, 1, { at: c2 + 10.6, dur: 0.7, ease: ease.enter });

  // BEAT 3: a fork is the reset, and nothing real is reached
  const c3 = n.line(
    'A forked recording removes both limits. In this project, forking a ten minute page session, clicking, and reading the result took about a tenth of a second. And an order placed in a fork reaches nothing real.',
  );
  tl.tween(b2OutU, 1, { at: c3 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(liveU, 0, { at: c3 + 0.5, dur: 0.9, ease: ease.move });
  tl.tween(goldU, 1, { at: c3 + 0.5, dur: 1.4, ease: ease.draw });
  tl.tween(tapeLblU, 1, { at: c3 + 1.0, dur: 0.6, ease: ease.enter });
  tl.tween(connU, 1, { at: c3 + 3.2, dur: 1.0, ease: ease.draw });
  tl.tween(blueU, 1, { at: c3 + 3.9, dur: 0.6, ease: ease.enter });
  tl.tween(timeU, 1, { at: c3 + 6.4, dur: 0.7, ease: ease.enter });
  tl.tween(pressU, 2, { at: c3 + 10.8, dur: 0.7, ease: ease.linear });
  tl.tween(buyU, 1, { at: c3 + 11.3, dur: 0.6, ease: ease.enter });
  tl.tween(safeU, 1, { at: c3 + 12.0, dur: 0.7, ease: ease.enter });

  // BEAT 4: three calls that exist
  const c4 = n.line(
    "An environment's usual calls map onto parts that exist. Reset restores a step of the golden run. Observe reads the forked page's elements. Step sends a click through the app's real code, to the forked server and back.",
  );
  tl.tween(b3OutU, 1, { at: c4 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(arrU, 0, { at: c4 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(agU, 1, { at: c4 + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: c4 + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(tapeLblU, 0, { at: c4 + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(rowU, 1, { at: c4 + 3.6, dur: 0.6, ease: ease.enter });
  tl.tween(pulseU, 1, { at: c4 + 4.0, dur: 1.2, ease: ease.move });
  tl.tween(rowU, 2, { at: c4 + 6.7, dur: 0.6, ease: ease.enter });
  tl.tween(scanU, 1, { at: c4 + 7.0, dur: 1.6, ease: ease.linear });
  tl.tween(rowU, 3, { at: c4 + 9.3, dur: 0.6, ease: ease.enter });
  tl.tween(pressU, 3, { at: c4 + 9.9, dur: 0.7, ease: ease.linear });
  tl.tween(tripU, 1, { at: c4 + 10.4, dur: 3.0, ease: ease.linear });

  // BEAT 5: the fourth call
  const c5 = n.line(
    'The call a browser never had is fork. From one instant, an agent could try eight different clicks, each in its own copy of the page. Every copy starts identical, so the only difference is the click.',
  );
  tl.tween(rowU, 4, { at: c5 + 1.4, dur: 0.6, ease: ease.enter });
  tl.tween(tblOutU, 1, { at: c5 + 4.0, dur: 0.6, ease: ease.move });
  tl.tween(agU, 0.15, { at: c5 + 4.0, dur: 0.6, ease: ease.move });
  tl.tween(tapeOp, 0.3, { at: c5 + 4.0, dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: 622, y: 340, k: 1.05 }, { at: c5 + 4.2, dur: 1.4, ease: ease.move });
  tl.tween(fanLblU, 1, { at: c5 + 4.5, dur: 0.6, ease: ease.enter });
  tl.tween(fanU, 1, { at: c5 + 4.7, dur: 3.4, ease: ease.linear });
  tl.tween(sameU, 1, { at: c5 + 11.0, dur: 0.7, ease: ease.enter });

  // BEAT 6: what a policy gradient does with siblings
  const c6 = n.line(
    "A classic policy gradient method has a variant that asks for exactly this: several actions tried from the same state, to estimate each one's advantage. Its authors noted it needs a system that can be reset to any state.",
  );
  tl.tween(sameU, 0, { at: c6 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(pgU, 0.3, { at: c6 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(connOp, 0.3, { at: c6 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(retU, 1, { at: c6 + 1.6, dur: 2.6, ease: ease.linear });
  tl.tween(mathU, 1, { at: c6 + 5.6, dur: 0.8, ease: ease.enter });
  tl.tween(advU, 1, { at: c6 + 7.8, dur: 0.8, ease: ease.move });
  tl.tween(vineU, 1, { at: c6 + 10.4, dur: 0.8, ease: ease.enter });

  // BEAT 7: the reward is the app's own state
  const c7 = n.line(
    "The reward can come from the app itself. When a branch ends, read the server's real orders and stock inside the fork, and compare them with the golden run's. Other work uses a separate model to judge the outcome.",
  );
  tl.tween(b6OutU, 1, { at: c7 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(scanOp, 0, { at: c7 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: c7 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(tapeOp, 1, { at: c7 + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(pgU, 1, { at: c7 + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(connOp, 1, { at: c7 + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(cardU, 1, { at: c7 + 3.6, dur: 0.7, ease: ease.enter });
  tl.tween(cardU, 2, { at: c7 + 8.6, dur: 0.7, ease: ease.enter });
  tl.tween(eqU, 1, { at: c7 + 9.8, dur: 0.5, ease: ease.pop });
  tl.tween(rew2U, 1, { at: c7 + 10.5, dur: 0.6, ease: ease.pop });
  tl.tween(orU, 1, { at: c7 + 12.4, dur: 0.7, ease: ease.enter });

  // BEAT 8: put the forks where the agent falls off
  const c8 = n.line(
    "Then spend the forks where the agent is weak. Move the starting point back along the recording and measure the success rate from each step. Where it drops is a click this agent hasn't learned.",
  );
  tl.tween(b7OutU, 1, { at: c8 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(pgU, 0, { at: c8 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(agU, 0, { at: c8 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(connOp, 0, { at: c8 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(barsU, 1, { at: c8 + 0.8, dur: 0.7, ease: ease.enter });
  tl.tween(frontIn, 1, { at: c8 + 3.4, dur: 0.5, ease: ease.enter });
  tl.tween(frontX, 0, { at: c8 + 3.9, dur: 5.6, ease: ease.linear });
  tl.tween(dipU, 1, { at: c8 + 10.2, dur: 0.7, ease: ease.enter });
  tl.tween(fansU, 1, { at: c8 + 11.4, dur: 0.9, ease: ease.draw });

  // BEAT 9: the same moment under other conditions
  const c9 = n.line(
    'One moment can also replay under different conditions. On the server side, the simulator already reorders and fails requests from a seed. With a page in the loop, an agent could practice the reply that never comes.',
  );
  tl.tween(b8OutU, 1, { at: c9 + 0.2, dur: 0.6, ease: ease.move });
  [1.0, 1.9, 2.8].forEach((at, k) => tl.tween(condU, k + 1, { at: c9 + at, dur: 0.6, ease: ease.enter }));
  tl.tween(condTagU, 1, { at: c9 + 4.2, dur: 0.7, ease: ease.enter });
  tl.tween(condTagU, 2, { at: c9 + 9.6, dur: 0.7, ease: ease.enter });

  // BEAT 10: every recording is a task
  const c10 = n.line(
    'And every recorded session is a task: a demonstration with its environment attached. One group training web agents lists the scarcity of training tasks as a key challenge.',
  );
  tl.tween(b9OutU, 1, { at: c10 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(stackTitleU, 1, { at: c10 + 0.6, dur: 0.7, ease: ease.enter });
  [1.2, 1.7, 2.2, 2.7, 3.2].forEach((at, k) => tl.tween(stackU, k + 1, { at: c10 + at, dur: 0.5, ease: ease.enter }));
  tl.tween(scarceU, 1, { at: c10 + 5.8, dur: 0.8, ease: ease.enter });

  // BEAT 11: what a browser agent would hit today
  const c11 = n.line('Here is what a browser agent would hit today. A click in a fork is a synthetic event, and a page can tell. A full page load is refused.');
  tl.tween(b10OutU, 1, { at: c11 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(tapeOp, 0.15, { at: c11 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(honTitleU, 1, { at: c11 + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(honU, 1, { at: c11 + 3.6, dur: 0.6, ease: ease.enter });
  tl.tween(honU, 2, { at: c11 + 8.9, dur: 0.6, ease: ease.enter });

  // BEAT 12: and two more
  const c12 = n.line(
    "A picture of a forked page garbles text it hasn't drawn before, which would mislead a model that reads pixels. And no seed has run with a page in the loop.",
  );
  tl.tween(honU, 3, { at: c12 + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(honU, 4, { at: c12 + 8.6, dur: 0.6, ease: ease.enter });
  tl.tween(honSrcU, 1, { at: c12 + 9.6, dur: 0.6, ease: ease.enter });

  // BEAT 13: the one thing both methods ask of an environment
  const last =
    'This is one small shop, not a benchmark, and no agent has trained here. But tree search, and comparing actions from one state, need the same thing: a state you can return to exactly. A forked recording gives you that.';
  const c13 = n.line(last, 0.6);
  tl.tween(honOutU, 1, { at: c13 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(footU, 1, { at: c13 + 0.7, dur: 0.7, ease: ease.enter });
  tl.tween(tapeOp, 1, { at: c13 + 5.6, dur: 0.7, ease: ease.enter });
  tl.tween(agU, 1, { at: c13 + 5.8, dur: 0.7, ease: ease.enter });
  tl.tween(pgU, 1, { at: c13 + 6.0, dur: 0.7, ease: ease.enter });
  tl.tween(connOp, 1, { at: c13 + 6.2, dur: 0.7, ease: ease.enter });
  tl.tween(arrU, 1, { at: c13 + 6.4, dur: 0.7, ease: ease.enter });
  tl.tween(coreU, 1, { at: c13 + 10.4, dur: 0.8, ease: ease.enter });
  tl.tween(glowU, 1, { at: c13 + 13.6, dur: 1.2, ease: ease.linear });
  tl.hold(n.now, 0.8);

  return {
    tl, cam, headU, agU, pgU, arrU, obsU, actU, pressU, rewU, envU, liveU, headK, resetU, replayU, quoteU, destU, b2OutU, goldU, tapeOp, tapeLblU,
    connU, connOp, blueU, timeU, buyU, safeU, b3OutU, rowU, pulseU, scanU, scanOp, tripU, tblOutU, fanU, fanLblU, sameU, retU, mathU, advU, vineU,
    b6OutU, cardU, eqU, rew2U, orU, b7OutU, barsU, frontIn, frontX, dipU, fansU, b8OutU, condU, condTagU, b9OutU, stackTitleU, stackU, scarceU,
    b10OutU, honTitleU, honU, honSrcU, honOutU, footU, coreU, glowU,
  };
}

const scene = buildScene();

/** The page the agent works in: a small shop with eight things to click. `frame` turns its border from plain to fork blue. */
function Page({ opacity, frame, press, scan, bought, ring }: { opacity: number; frame: number; press: number; scan: number; bought: number; ring: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${PG.x} ${PG.y})`}>
      <rect width={PG.w} height={PG.h} rx={10} fill={colors.PANEL} stroke={colors.MUTED} strokeWidth={1.6} opacity={1 - frame * 0.999} />
      <rect width={PG.w} height={PG.h} rx={10} fill="none" stroke={FORK} strokeWidth={2.4} opacity={frame} />
      {/* window chrome */}
      <line x1={0} x2={PG.w} y1={26} y2={26} stroke={colors.MUTED} strokeWidth={1} opacity={0.5} />
      {[14, 28, 42].map((cx) => (
        <circle key={cx} cx={cx} cy={13} r={4} fill={colors.MUTED} opacity={0.6} />
      ))}
      <rect x={66} y={6} width={150} height={14} rx={7} fill={colors.BG} opacity={0.7} />
      {/* the things to click */}
      {TARGETS.map((t, i) => {
        const lit = i === BUY ? press : 0;
        const seen = seg(scan, i / 9, (i + 1) / 9);
        return (
          <g key={t.label}>
            <rect x={t.x} y={t.y} width={t.w} height={t.h} rx={6} fill={i === BUY ? GOLD : colors.BG} opacity={i === BUY ? lerp(0.85, 1, lit) : 0.75} stroke={colors.MUTED} strokeWidth={1} />
            {seen > 0 && <rect x={t.x - 3} y={t.y - 3} width={t.w + 6} height={t.h + 6} rx={8} fill="none" stroke={FORK} strokeWidth={2} opacity={seen} />}
            {lit > 0 && <rect x={t.x - 5} y={t.y - 5} width={t.w + 10} height={t.h + 10} rx={10} fill="none" stroke={colors.TEXT} strokeWidth={2.5} opacity={lit} />}
            <text x={t.x + t.w / 2} y={t.y + t.h / 2 + 5} textAnchor="middle" fill={i === BUY ? colors.BG : colors.TEXT} fontSize={i === BUY ? 15 : 13} fontWeight={i === BUY ? 700 : 500}>
              {t.label}
            </text>
          </g>
        );
      })}
      {ring > 0 && (
        <rect x={TARGETS[BUY].x - 7} y={TARGETS[BUY].y - 7} width={TARGETS[BUY].w + 14} height={TARGETS[BUY].h + 14} rx={11} fill="none" stroke={FAIL} strokeWidth={3} opacity={ring} />
      )}
      <text x={16} y={84} fill={colors.TEXT} fontSize={17} fontWeight={700}>
        Espresso
      </text>
      <text x={PG.w - 16} y={84} textAnchor="end" fill={colors.TEXT} fontSize={16}>
        $3.50
      </text>
      <text x={16} y={104} fill={colors.MUTED} fontSize={13} opacity={1 - bought}>
        5 left in stock
      </text>
      <text x={16} y={104} fill={colors.MUTED} fontSize={13} opacity={bought}>
        4 left in stock
      </text>
      <text x={60} y={142} textAnchor="middle" fill={colors.TEXT} fontSize={15}>
        1
      </text>
      <text x={16} y={216} fill={PASS} fontSize={13} opacity={bought}>
        order placed, in this fork only
      </text>
    </g>
  );
}

/** One of the eight copies: the page's shapes with no text, and one thing clicked. */
function MiniPage({ x, y, target, stroke, opacity }: { x: number; y: number; target: number; stroke: string; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${MINI})`}>
      <rect width={PG.w} height={PG.h} rx={10} fill={colors.PANEL} stroke={stroke} strokeWidth={5} />
      <line x1={0} x2={PG.w} y1={26} y2={26} stroke={colors.MUTED} strokeWidth={2} opacity={0.5} />
      <rect x={16} y={70} width={110} height={16} rx={4} fill={colors.MUTED} opacity={0.45} />
      {TARGETS.map((t, i) => (
        <rect key={t.label} x={t.x} y={t.y} width={t.w} height={t.h} rx={6} fill={i === target ? FORK : colors.MUTED} opacity={i === target ? 1 : 0.3} />
      ))}
    </g>
  );
}

/** A world card: what the server holds at the end of a run. Values are the demo's own, after its third order. */
function World({ x, y, title, color, opacity }: { x: number; y: number; title: string; color: string; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={220} height={140} rx={10} fill={colors.PANEL} stroke={color} strokeWidth={1.8} />
      <text x={x + 16} y={y + 28} fill={color} fontSize={14} fontWeight={600}>
        {title}
      </text>
      {['orders          3', 'espresso left   4', 'receipt 8e875cf9…'].map((line, i) => (
        <text key={line} x={x + 16} y={y + 58 + i * 26} fill={colors.TEXT} fontSize={14} fontFamily={MONO} style={{ whiteSpace: 'pre' }}>
          {line}
        </text>
      ))}
    </g>
  );
}

function Head({ x, y, deg, color, opacity }: { x: number; y: number; deg: number; color: string; opacity: number }) {
  if (opacity <= 0.001) return null;
  return <path d="M 0 0 L -13 -6.5 L -13 6.5 Z" transform={`translate(${x} ${y}) rotate(${deg})`} fill={color} opacity={opacity} />;
}

export function Render({ s }: { s: SceneState }) {
  const g = (k: keyof typeof scene) => s.get(scene[k] as typeof scene.headU);
  const pressU = g('pressU');
  const press = bump(pressU - Math.floor(pressU));
  const arr = g('arrU');
  const b2 = 1 - g('b2OutU');
  const b3 = 1 - g('b3OutU');
  const tbl = 1 - g('tblOutU');
  const b6 = 1 - g('b6OutU');
  const b7 = 1 - g('b7OutU');
  const b8 = 1 - g('b8OutU');
  const b9 = 1 - g('b9OutU');
  const b10 = 1 - g('b10OutU');
  const hon = 1 - g('honOutU');
  const liveU = g('liveU');
  const headK = g('headK');
  const replayU = g('replayU');
  const rowU = g('rowU');
  const fanU = g('fanU');
  const retU = g('retU');
  const advU = g('advU');
  const cardU = g('cardU');
  const frontX = g('frontX');
  const frontIn = g('frontIn');
  const condU = g('condU');
  const condTagU = g('condTagU');
  const stackU = g('stackU');
  const honU = g('honU');
  const tapeOp = g('tapeOp');
  const conn = g('connU') * g('connOp');
  const pulseU = g('pulseU');
  const tripU = g('tripU');
  const glow = bump(g('glowU'));
  const hx = stepX(headK);
  const fx = stepX(frontX);
  const [px, py] = along([...TRIP].reverse(), seg(pulseU, 0, 1));
  const tripPos = along(TRIP, tripU < 0.5 ? tripU * 2 : (1 - tripU) * 2);

  return (
    <>
      <rect width={1280} height={720} fill={colors.BG} />
      <Heading title="A gym for browser agents" sub="reinforcement learning on a forked recording · what is tagged in the repo runs today" opacity={g('headU')} />

      <Camera {...s.get(scene.cam)}>
        {/* ---- the agent ---- */}
        <Fade u={g('agU')}>
          <rect x={AG.x} y={AG.y} width={AG.w} height={AG.h} rx={12} fill={colors.PANEL} stroke={colors.TEXT} strokeWidth={1.6} />
          <text x={AG.x + AG.w / 2} y={AG.y + 56} textAnchor="middle" fill={colors.TEXT} fontSize={18} fontWeight={700}>
            browser agent
          </text>
          <text x={AG.x + AG.w / 2} y={AG.y + 80} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
            the policy being trained
          </text>
        </Fade>
        <Chip x={AG.x + AG.w / 2} y={368} w={210} h={28} size={14} text="reward: the task ended well" color={PASS} textColor={PASS} opacity={g('rewU')} />

        {/* ---- the two arrows of the loop ---- */}
        <Fade u={arr}>
          <path d={OBS_D} fill="none" stroke={colors.TEXT} strokeWidth={2.2} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - g('obsU')} />
          <Head x={OBS_END.x} y={OBS_END.y} deg={153} color={colors.TEXT} opacity={seg(g('obsU'), 0.9, 1)} />
          <text x={578} y={166} textAnchor="middle" fill={colors.TEXT} fontSize={15} opacity={seg(g('obsU'), 0.4, 1)}>
            {"observation: the page's elements"}
          </text>
          <path d={ACT_D} fill="none" stroke={colors.TEXT} strokeWidth={2.2} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - g('actU')} />
          <Head x={ACT_END.x} y={ACT_END.y} deg={-22} color={colors.TEXT} opacity={seg(g('actU'), 0.9, 1)} />
          <text x={578} y={396} textAnchor="middle" fill={colors.TEXT} fontSize={15} opacity={seg(g('actU'), 0.4, 1)}>
            action: a click
          </text>
        </Fade>

        {/* ---- the page ---- */}
        <text x={PG.x + PG.w / 2} y={PG.y - 12} textAnchor="middle" fill={colors.MUTED} fontSize={14} opacity={g('envU') * g('pgU')}>
          the environment
        </text>
        <text x={PG.x + PG.w / 2} y={PG.y - 12} textAnchor="middle" fill={FORK} fontSize={14} fontWeight={600} opacity={g('blueU') * g('pgU')}>
          a fork of the recording, at one step
        </text>
        <Page opacity={g('pgU')} frame={g('blueU')} press={press} scan={g('scanU') * g('scanOp')} bought={g('buyU')} ring={g('destU') * b2} />

        {/* ---- BEAT 2: a live test site, one timeline ---- */}
        <Fade u={liveU}>
          <text x={END_X} y={TP.y - 12} textAnchor="end" fill={colors.MUTED} fontSize={14}>
            a live test site: one timeline
          </text>
          <rect x={TP.x} y={TP.y} width={TP.w} height={TP.h} rx={5} fill={colors.MUTED} opacity={0.3} />
          {replayU > 0 && <rect x={TP.x} y={TP.y} width={hx - TP.x} height={TP.h} rx={5} fill={FAIL} opacity={0.45} />}
          <line x1={hx} x2={hx} y1={TP.y - 8} y2={TP.y + TP.h + 8} stroke={colors.TEXT} strokeWidth={2.5} strokeLinecap="round" />
        </Fade>
        <Fade u={g('resetU') * b2}>
          <path d={`M ${stepX(FORK_K)} ${TP.y - 10} C ${stepX(13)} 420, ${stepX(4)} 420, ${stepX(0)} ${TP.y - 10}`} fill="none" stroke={FAIL} strokeWidth={2} strokeDasharray="6 5" />
          <text x={stepX(8.5)} y={424} textAnchor="middle" fill={FAIL} fontSize={14} fontWeight={600}>
            reset
          </text>
        </Fade>
        <text x={TP.x} y={TP.y + TP.h + 24} fill={FAIL} fontSize={14} fontFamily={MONO} opacity={clamp01(replayU * 8) * b2}>
          {`replayed ${Math.round(replayU * 16)} of 16 actions, to try one other click`}
        </text>
        <Fade u={g('quoteU') * b2}>
          <text x={640} y={548} textAnchor="middle" fill={colors.TEXT} fontSize={14}>
            “During backtracking, we reset the environment and apply the same sequence…”
          </text>
          <text x={640} y={568} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
            Koh, McAleer, Fried, Salakhutdinov: Tree Search for Language Model Agents (2024)
          </text>
        </Fade>
        <Chip x={PG.x + PG.w / 2} y={406} w={316} h={28} size={14} text="an order: “typically difficult to undo”" color={FAIL} textColor={FAIL} opacity={g('destU') * b2} />

        {/* ---- the golden run, and the fork that becomes the page ---- */}
        <text x={TP.x} y={TP.y - 12} fill={GOLD} fontSize={14} fontWeight={600} opacity={g('tapeLblU') * tapeOp}>
          the golden run: one recorded session
        </text>
        <GoldenTape x={TP.x} y={TP.y} w={TP.w} h={TP.h} ticks={STEPS} reveal={g('goldU')} opacity={tapeOp} lane="page" />
        <GoldenTape x={TS.x} y={TS.y} w={TS.w} h={TS.h} ticks={STEPS} reveal={seg(g('goldU'), 0.2, 1)} opacity={tapeOp} lane="server" />
        <Fade u={conn}>
          <path d={CONN_D} fill="none" stroke={FORK} strokeWidth={3 + 3 * glow} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - g('connU')} />
          <circle cx={FXK} cy={TP.y + TP.h / 2} r={6} fill={FORK} stroke={colors.BG} strokeWidth={2} />
          <circle cx={FXK} cy={TS.y + TS.h / 2} r={6} fill={FORK} stroke={colors.BG} strokeWidth={2} />
        </Fade>
        {pulseU > 0 && pulseU < 1 && <circle cx={px} cy={py} r={7} fill={colors.TEXT} opacity={bump(pulseU) * conn} />}
        {tripU > 0 && tripU < 1 && <circle cx={tripPos[0]} cy={tripPos[1]} r={7} fill={GOLD} stroke={colors.BG} strokeWidth={2} opacity={conn} />}

        {/* ---- BEAT 3: how long a fork takes, and where its requests go ---- */}
        <Fade u={g('timeU') * b3}>
          <Tag x={456} y={423} built />
          <text x={806} y={428} textAnchor="end" fill={FORK} fontSize={15} fontFamily={MONO} fontWeight={600}>
            fork + click + read: 106 ms median
          </text>
          <text x={806} y={447} textAnchor="end" fill={colors.MUTED} fontSize={13}>
            on a page used for 10 minutes: 9.6 million steps
          </text>
        </Fade>
        <Fade u={g('safeU') * b3}>
          <rect x={906} y={392} width={268} height={46} rx={9} fill={colors.PANEL} stroke={PASS} strokeWidth={1.4} />
          <text x={1040} y={411} textAnchor="middle" fill={PASS} fontSize={13}>
            what a fork sends out goes to
          </text>
          <text x={1040} y={428} textAnchor="middle" fill={PASS} fontSize={13}>
            the simulator, or fails by name
          </text>
        </Fade>

        {/* ---- BEATS 4 and 5: the calls ---- */}
        {CALLS.map((c, i) => {
          const u = seg(rowU, i, i + 1) * tbl;
          if (u <= 0.001) return null;
          const y = ROW_Y + i * ROW_PITCH;
          return (
            <g key={c.name} opacity={u}>
              <rect x={ROW_X} y={y} width={ROW_W} height={ROW_H} rx={8} fill={colors.PANEL} stroke={c.built ? colors.MUTED : IDEA} strokeWidth={1.2} strokeDasharray={c.built ? undefined : '6 5'} />
              <text x={ROW_X + 16} y={y + 19} fill={colors.TEXT} fontSize={15} fontFamily={MONO} fontWeight={600}>
                {c.name}
              </text>
              <text x={ROW_X + 16} y={y + 37} fill={colors.MUTED} fontSize={13}>
                {c.what}
              </text>
              <Tag x={ROW_X + ROW_W - 66} y={y + 16} built={c.built} />
            </g>
          );
        })}

        {/* ---- BEATS 5 and 6: eight copies of one instant ---- */}
        <Fade u={g('fanLblU') * b6}>
          <text x={583} y={156} textAnchor="middle" fill={colors.TEXT} fontSize={16} fontWeight={700}>
            eight copies of one instant, one click each
          </text>
          <text x={583} y={174} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
            schematic: returns are made up, and no loop does this for a page yet
          </text>
        </Fade>
        {TARGETS.map((t, i) => {
          const u = seg(fanU, i * 0.08, 0.44 + i * 0.08) * b6;
          if (u <= 0.001) return null;
          const slot = SLOT(i);
          const x = lerp(PG.x + 60, slot.x, u);
          const y = lerp(PG.y + 70, slot.y, u);
          const shown = seg(retU, i / 9, (i + 1) / 9);
          const good = RETURN[i] > 0;
          const adv = RETURN[i] - MEAN;
          return (
            <g key={t.label}>
              <line x1={PG.x - 2} y1={PG.y + PG.h / 2} x2={x + MW} y2={y + MH / 2} stroke={FORK} strokeWidth={1} opacity={0.3 * u} />
              <MiniPage x={x} y={y} target={i} stroke={shown > 0.5 ? (good ? PASS : FAIL) : FORK} opacity={u} />
              <text x={slot.x + MW / 2} y={slot.y + MH + 18} textAnchor="middle" fill={good ? PASS : FAIL} fontSize={14} fontFamily={MONO} fontWeight={600} opacity={shown * (1 - advU) * b6}>
                {good ? 'return +1' : 'return −1'}
              </text>
              <text x={slot.x + MW / 2} y={slot.y + MH + 18} textAnchor="middle" fill={good ? PASS : FAIL} fontSize={14} fontFamily={MONO} fontWeight={600} opacity={advU * b6}>
                {`A = ${adv > 0 ? '+' : '−'}${Math.abs(adv).toFixed(2)}`}
              </text>
            </g>
          );
        })}
        <text x={583} y={418} textAnchor="middle" fill={colors.TEXT} fontSize={15} opacity={g('sameU')}>
          every copy starts identical, so the only difference is the click
        </text>
        <MathLabel
          tex={'\\hat{A}(s,a_k)=\\hat{Q}(s,a_k)-\\tfrac{1}{K}\\textstyle\\sum_{j}\\hat{Q}(s,a_j)'}
          x={583}
          y={426}
          fontSize={17}
          anchor="middle"
          opacity={g('mathU') * b6}
        />
        <text x={583} y={458} textAnchor="middle" fill={colors.MUTED} fontSize={13} opacity={g('mathU') * b6}>
          {"this book's sketch: each click's return, minus the average of all eight"}
        </text>
        <Fade u={g('vineU') * b6}>
          <text x={622} y={534} textAnchor="middle" fill={colors.TEXT} fontSize={14}>
            “…limits this algorithm to settings where the system can be reset to an arbitrary state”
          </text>
          <text x={622} y={553} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
            Schulman et al., Trust Region Policy Optimization (2015), on its vine method
          </text>
        </Fade>

        {/* ---- BEAT 7: the reward is the app's own state ---- */}
        <World x={606} y={190} title="this branch, at its end" color={FORK} opacity={seg(cardU, 0, 1) * b7} />
        <World x={346} y={190} title="the golden run, at its end" color={GOLD} opacity={seg(cardU, 1, 2) * b7} />
        <Fade u={seg(cardU, 0, 1) * b7}>
          <Tag x={662} y={350} built />
          <text x={726} y={355} fill={colors.MUTED} fontSize={13}>
            read in the fork
          </text>
        </Fade>
        <text x={586} y={272} textAnchor="middle" fill={colors.TEXT} fontSize={34} fontWeight={300} opacity={g('eqU') * b7}>
          =
        </text>
        <Fade u={g('rew2U') * b7}>
          <Chip x={500} y={394} w={236} h={30} size={14} text="same world: reward +1" color={PASS} textColor={PASS} />
          <Tag x={682} y={394} built={false} />
          <text x={740} y={399} fill={colors.MUTED} fontSize={13}>
            the comparison
          </text>
        </Fade>
        <Fade u={g('orU') * b7}>
          <text x={640} y={548} textAnchor="middle" fill={colors.TEXT} fontSize={14}>
            elsewhere: “a robust outcome-supervised reward model”
          </text>
          <text x={640} y={568} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
            Qi et al., WebRL (2024)
          </text>
        </Fade>

        {/* ---- BEAT 8: success by starting step ---- */}
        <Fade u={g('barsU') * b8}>
          <text x={TP.x} y={214} fill={colors.TEXT} fontSize={17} fontWeight={700}>
            success rate, by the step the search starts from
          </text>
          <text x={TP.x} y={236} fill={colors.MUTED} fontSize={13}>
            schematic: nothing here has been measured
          </text>
          <Tag x={1032} y={210} built={false} />
          <line x1={TP.x} x2={END_X} y1={BAR_BASE} y2={BAR_BASE} stroke={colors.MUTED} strokeWidth={1} opacity={0.6} />
          {RATE.map((r, k) => {
            const u = clamp01(k + 1 - frontX) * frontIn;
            if (u <= 0) return null;
            const h = BAR_MAX * r * u;
            return <rect key={k} x={stepX(k) + 3} y={BAR_BASE - h} width={BAR_W} height={h} rx={3} fill={r >= 0.75 ? PASS : FAIL} opacity={0.85} />;
          })}
          {frontIn > 0 && (
            <g opacity={frontIn}>
              <line x1={fx} x2={fx} y1={262} y2={TS.y + TS.h + 8} stroke={IDEA} strokeWidth={3} strokeLinecap="round" />
              <path d={`M ${fx} 262 l 15 7 l -15 7 Z`} fill={IDEA} />
            </g>
          )}
          <Fade u={g('dipU')}>
            <text x={stepX(CLIFFS[0]) + 30} y={338} textAnchor="end" fill={FAIL} fontSize={14} fontWeight={600}>
              {"a click it hasn't learned"}
            </text>
            <text x={stepX(CLIFFS[1]) + 30} y={396} textAnchor="end" fill={FAIL} fontSize={14} fontWeight={600}>
              and another
            </text>
          </Fade>
          {CLIFFS.map((k) => (
            <g key={k} opacity={g('fansU')}>
              {[-2, -1, 0, 1, 2].map((j) => (
                <line key={j} x1={stepX(k) + 18} y1={TS.y + TS.h + 4} x2={stepX(k) + 18 + j * 15} y2={TS.y + TS.h + 4 + 30 * g('fansU')} stroke={FORK} strokeWidth={2} strokeLinecap="round" />
              ))}
              <text x={stepX(k) + 18} y={574} textAnchor="middle" fill={FORK} fontSize={14} fontWeight={600}>
                forks go here
              </text>
            </g>
          ))}
        </Fade>

        {/* ---- BEAT 9: one moment, three conditions ---- */}
        {CONDS.map((c, i) => {
          const u = seg(condU, i, i + 1) * b9;
          if (u <= 0.001) return null;
          const x = COND_X[i];
          const mid = x + COND_W / 2;
          const gy = COND_Y + 62;
          return (
            <g key={c.title} opacity={u}>
              <path d={`M ${stepX(COND_K)} ${TP.y} C ${stepX(COND_K)} 400, ${mid} 400, ${mid} ${COND_Y + COND_H}`} fill="none" stroke={FORK} strokeWidth={2} />
              <rect x={x} y={COND_Y} width={COND_W} height={COND_H} rx={10} fill={colors.PANEL} stroke={FORK} strokeWidth={1.6} />
              <text x={x + 16} y={COND_Y + 28} fill={colors.TEXT} fontSize={15} fontWeight={700}>
                {c.title}
              </text>
              {/* the page's dot, the server's dot, and what happens to the reply */}
              <circle cx={x + 28} cy={gy} r={7} fill={colors.TEXT} />
              <circle cx={x + COND_W - 28} cy={gy} r={7} fill={GOLD} />
              <line x1={x + 40} x2={x + COND_W - 40} y1={gy - 7} y2={gy - 7} stroke={colors.MUTED} strokeWidth={2} />
              <Head x={x + COND_W - 38} y={gy - 7} deg={0} color={colors.MUTED} opacity={1} />
              {i === 0 && (
                <>
                  <line x1={x + COND_W - 40} x2={x + 44} y1={gy + 8} y2={gy + 8} stroke={PASS} strokeWidth={2.4} />
                  <Head x={x + 40} y={gy + 8} deg={180} color={PASS} opacity={1} />
                </>
              )}
              {i === 1 && (
                <>
                  <line x1={x + COND_W - 40} x2={x + 44} y1={gy + 8} y2={gy + 8} stroke={GOLD} strokeWidth={2.4} strokeDasharray="3 7" />
                  <Head x={x + 40} y={gy + 8} deg={180} color={GOLD} opacity={1} />
                  <circle cx={mid} cy={gy + 8} r={9} fill={colors.PANEL} stroke={GOLD} strokeWidth={2} />
                  <path d={`M ${mid} ${gy + 3} L ${mid} ${gy + 8} L ${mid + 4} ${gy + 10}`} fill="none" stroke={GOLD} strokeWidth={2} strokeLinecap="round" />
                </>
              )}
              {i === 2 && (
                <>
                  <line x1={x + COND_W - 40} x2={mid + 12} y1={gy + 8} y2={gy + 8} stroke={FAIL} strokeWidth={2.4} />
                  <path d={`M ${mid - 6} ${gy + 2} l 12 12 M ${mid + 6} ${gy + 2} l -12 12`} stroke={FAIL} strokeWidth={3} strokeLinecap="round" />
                </>
              )}
              <text x={x + 16} y={COND_Y + 108} fill={colors.MUTED} fontSize={13} fontFamily={MONO}>
                {c.how}
              </text>
            </g>
          );
        })}
        <Fade u={seg(condTagU, 0, 1) * b9}>
          <Tag x={356} y={544} built />
          <text x={424} y={549} fill={colors.TEXT} fontSize={14}>
            on the server: seeds already reorder and fail requests
          </text>
        </Fade>
        <Fade u={seg(condTagU, 1, 2) * b9}>
          <Tag x={348} y={573} built={false} />
          <text x={424} y={578} fill={colors.TEXT} fontSize={14}>
            with a page in the loop: done by hand, not by a loop
          </text>
        </Fade>

        {/* ---- BEAT 10: every recording is a task ---- */}
        <Fade u={g('stackTitleU') * b10}>
          <text x={640} y={166} textAnchor="middle" fill={colors.TEXT} fontSize={17} fontWeight={700}>
            one recorded session: a task, a demonstration, and its environment
          </text>
          <text x={640} y={384} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
            task names are examples: the demo records one shop
          </text>
        </Fade>
        {TASKS.map((t, i) => {
          const u = seg(stackU, i, i + 1) * b10;
          if (u <= 0.001) return null;
          const y = 200 + i * 34;
          return (
            <g key={t.name} opacity={u}>
              <text x={404} y={y + 11} textAnchor="end" fill={colors.TEXT} fontSize={14}>
                {t.name}
              </text>
              <rect x={420} y={y} width={t.len * u} height={12} rx={4} fill={GOLD} opacity={0.85} />
              <circle cx={420 + t.len + 18} cy={y + 6} r={8} fill={colors.PANEL} stroke={PASS} strokeWidth={1.8} />
              <path d={`M ${420 + t.len + 14} ${y + 6} l 3 3.5 l 5 -6`} fill="none" stroke={PASS} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })}
        <Fade u={g('scarceU') * b10}>
          <text x={640} y={416} textAnchor="middle" fill={colors.TEXT} fontSize={14}>
            “the scarcity of training tasks, sparse feedback signals, and policy distribution drift”
          </text>
          <text x={640} y={436} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
            the three challenges named by WebRL (Qi et al., 2024)
          </text>
        </Fade>

        {/* ---- BEATS 11 and 12: what a browser agent would hit today ---- */}
        <Fade u={g('honTitleU') * hon}>
          <text x={640} y={186} textAnchor="middle" fill={colors.TEXT} fontSize={22} fontWeight={700}>
            what a browser agent would hit today
          </text>
        </Fade>
        {GAPS.map((text, i) => (
          <Chip key={text} x={640} y={238 + i * 52} w={560} h={38} size={15} text={text} color={FAIL} opacity={seg(honU, i, i + 1) * hon} />
        ))}
        <text x={640} y={446} textAnchor="middle" fill={colors.MUTED} fontSize={13} opacity={g('honSrcU') * hon}>
          plans/closing-the-fork-gaps.md · ticket E3-T76, pending
        </text>

        {/* ---- BEAT 13: the one thing both methods ask of an environment ---- */}
        <Fade u={g('coreU')}>
          <text x={578} y={268} textAnchor="middle" fill={colors.TEXT} fontSize={21} fontWeight={700}>
            a state you can return to exactly
          </text>
          <text x={578} y={296} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
            tree search needs it · comparing actions from one state needs it
          </text>
        </Fade>
        <text x={640} y={562} textAnchor="middle" fill={colors.MUTED} fontSize={14} opacity={g('footU')}>
          one small shop · not a benchmark · no agent has trained here
        </text>
      </Camera>
    </>
  );
}

export const vizScene = () => scene;

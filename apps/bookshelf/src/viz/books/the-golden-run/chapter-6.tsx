// Chapter 6 — Move the Frontier Back
//
// Sources.
//   Paper: Wu et al., "DeepSearch", https://arxiv.org/abs/2509.25454, Sec. 3.1: D_hard = { x : Pass1@K(x) < delta },
//     K = 4, delta "typically set to 25%"; Sec. 3.2: the replay buffer of solved problems.
//   Repo: replayio/full-stack-osx-demo@9152c0247d50b83ded187cebe6b79b98aef6d8f8, apps/inspector/
//     src/sim/kept.js: a kept case holds `code: { build: codeHash(...), settings: settingsHash(...) }`, and replaying
//       it notes "the code has changed since this was kept".
//     src/sim/hot.js: "Hot load: an edit to an app's server code, into a worker's fork that's running, so what the fork
//       does next uses it, on that moment's state."
//     plans/deterministic-simulation-testing.md, "Hot load": replacing `price` on the real bundle "gave half-price
//       receipts, using that moment's orders and stock"; the fork table: with 2 orders the recorded receipt is
//       8e875cf9..., $3.15, loyal, 4 left. plans/deterministic-simulation-testing/results/forks.txt: the same moment
//       with `price` swapped answers orderId 8e875cf9..., cents 175, "half price, after 2 orders", left 4.
//     Same plan: "On a page ... its unanswered calls get 0"; "A real timer set before the moment doesn't go" (E3-T104).
//     tasks/epic-3-simulation/E3-T76-seeds-with-a-page.md, status: pending.
//   The frontier, the success threshold and the golden set are this book's proposal. Nothing in the repo implements
//   them and no model has been trained this way, so they are drawn dashed in purple and tagged "proposal".
//
// Beat sheet. One machine: the golden tape, with a marker that steps backwards along it.
//  1. The tape draws on and ends at "task done". The loop card has one line left to explain. A question-mark marker
//     slides along the tape: where should the search begin?
//  2. The marker settles one step from the end and becomes the frontier. Blue walks run from it to the end and a
//     success meter fills past the threshold. The marker steps earlier, the meter drops and climbs again, four times.
//  3. The filter turned on its side: a column of hard problems (the paper) lies down into a row of hard steps; the
//     tape tints red before the frontier and green after it.
//  4. The tape shrinks into a tray, the golden set, beside two others. Each kept case carries a code hash; one flips
//     to "code has changed".
//  5. The tape stretches back out as the trunk for two policies. First: a forked page, a cursor, a click. Pending.
//  6. Second: a forked server and an edit. Hot load is in the repo.
//  7. The hot load itself: after two orders a new `price` goes into the fork; the receipt for the same order id comes
//     out at half price with the same stock.
//  8. The honest list: three red chips on a quiet stage.
//  9. Recap: a text prefix on the left, a recording with a fork on the right.
// 10. The loop card alone, its lines lighting in the order the last caption names them.
import { CAMERA_HOME, Camera, MathLabel, Timeline, cameraInterp, colors, ease, mulberry32 } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  Chip,
  FAIL,
  FORK,
  Fade,
  GOLD,
  GoldenTape,
  Heading,
  IDEA,
  LOOP_LINE_H,
  LOOP_W,
  LoopCard,
  MONO,
  PASS,
  Tag,
  clamp01,
  lerp,
  narrator,
  seg,
} from './kit';

// ---- the golden tape: one object, four placements ------------------------------------------------------------
interface TapeBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
const STEPS = 24;
const TA: TapeBox = { x: 120, y: 470, w: 920, h: 24 }; // the stage-wide tape of beats 1 to 3
const TB: TapeBox = { x: 176, y: 300, w: 230, h: 14 }; // a slot in the golden set
const TC: TapeBox = { x: 160, y: 170, w: 960, h: 20 }; // the trunk both policies fork from
const TD: TapeBox = { x: 770, y: 320, w: 370, h: 22 }; // the recap
const stepX = (k: number) => TA.x + (TA.w * k) / STEPS;
const END_X = TA.x + TA.w;
const ARC_BASE = TA.y - 4;

// ---- the frontier (schematic): four starting points, each with a success curve ---------------------------------
const POS = [23, 20, 16, 11]; // the step the search starts from, round by round
const TAU = 0.75; // the threshold on the meter (schematic)
const METER_LOW = [0, 0.42, 0.3, 0.2]; // success rate when the start has just moved earlier
const METER_HIGH = [0.95, 0.86, 0.84, 0.82]; // after searching and training from that start
const N_WALK = 8;
const rand = mulberry32(6);
interface Walk {
  /** 0..1 height of this walk's arch */
  height: number;
  /** how far a failing walk gets before it stops, 0..1 of the way to the end */
  reach: number;
  /** the walk passes once the success rate is above this */
  passAt: number;
}
const WALKS: Walk[][] = POS.map(() => {
  const order = Array.from({ length: N_WALK }, (_, i) => i);
  for (let i = N_WALK - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order.map((rank, i) => ({ height: 0.3 + (0.7 * i) / (N_WALK - 1), reach: 0.35 + 0.45 * rand(), passAt: (rank + 0.5) / N_WALK }));
});

function walkPath(stage: number, walk: Walk, until: number) {
  const x0 = stepX(POS[stage]);
  const span = END_X - x0;
  const top = Math.min(112, span * 0.5) * walk.height;
  const n = 22;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const p = (until * i) / n;
    d += `${i === 0 ? 'M' : 'L'} ${(x0 + span * p).toFixed(1)} ${(ARC_BASE - 4 * top * p * (1 - p)).toFixed(1)} `;
  }
  return { d, endX: x0 + span * until, endY: ARC_BASE - 4 * top * until * (1 - until) };
}

// ---- the meter ---------------------------------------------------------------------------------------------
const MX = 420;
const MY = 226;
const MW = 440;
const MH = 22;

// ---- the filter turned on its side (beat 3) ----------------------------------------------------------------
const COL_X = 330;
const COL_Y = 432; // pivot: the bottom of the column
const COL_PITCH = 21;
const COL_CELL = 18;
const COL_HARD = [false, false, false, true, true, true, true, true]; // bottom to top

// ---- the golden set (beat 4) ---------------------------------------------------------------------------------
const SLOT_Y = [TB.y, TB.y + 50, TB.y + 100];

// ---- the two policies (beats 5 to 7) -------------------------------------------------------------------------
const P1_FORK = 420; // where the forked page leaves the trunk
const P2_FORK = 880; // where the forked server leaves it, after two orders
const ORDER_X = [700, 800];

// ---- the final card -----------------------------------------------------------------------------------------
const ALL_LINES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const LIT: number[][] = [[], [3], [3, 4], [3, 4, 5, 6, 7], [3, 4, 5, 6, 7, 8, 9], ALL_LINES];

export function buildScene() {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const headU = tl.channel('headU', 0);
  const headOutU = tl.channel('headOutU', 0);
  // the tape
  const tapeU = tl.channel('tapeU', 0); // draws on
  const tapeG = tl.channel<TapeBox>('tapeG', TA); // where it sits
  const tapeOp = tl.channel('tapeOp', 1);
  const doneU = tl.channel('doneU', 0); // "task done" at its end
  // beat 1
  const cardU = tl.channel('cardU', 0);
  const glowU = tl.channel('glowU', 0);
  const askU = tl.channel('askU', 0);
  const b1OutU = tl.channel('b1OutU', 0);
  // the marker: a question mark first, then the frontier
  const markInU = tl.channel('markInU', 0);
  const frontX = tl.channel('frontX', 22); // in steps
  const markU = tl.channel('markU', 0); // "?" becomes "frontier"
  // beat 2
  const meterInU = tl.channel('meterInU', 0);
  const meterU = tl.channel('meterU', 0);
  const runU = tl.channel('runU', 0); // 0..4: the walks of each round
  const machOutU = tl.channel('machOutU', 0); // the walks and the meter leave
  // beat 3
  const paperU = tl.channel('paperU', 0); // the paper's filter and a column of problems
  const rotU = tl.channel('rotU', 0); // the column lies down
  const tintU = tl.channel('tintU', 0); // red before the frontier, green after
  const ideaU = tl.channel('ideaU', 0); // the frontier as the same filter
  const b3OutU = tl.channel('b3OutU', 0);
  // beat 4
  const trayU = tl.channel('trayU', 0);
  const hashU = tl.channel('hashU', 0);
  const keptU = tl.channel('keptU', 0);
  const flipU = tl.channel('flipU', 0);
  const b4OutU = tl.channel('b4OutU', 0);
  // beats 5 to 7
  const trunkU = tl.channel('trunkU', 0); // the trunk's label and fork points
  const p1U = tl.channel('p1U', 0);
  const clickU = tl.channel('clickU', 0);
  const pendU = tl.channel('pendU', 0);
  const p1DimU = tl.channel('p1DimU', 0);
  const p1OutU = tl.channel('p1OutU', 0);
  const p2U = tl.channel('p2U', 0);
  const hotU = tl.channel('hotU', 0);
  const ordU = tl.channel('ordU', 0);
  const recAU = tl.channel('recAU', 0);
  const priceU = tl.channel('priceU', 0);
  const recBU = tl.channel('recBU', 0);
  const sameU = tl.channel('sameU', 0);
  const b7OutU = tl.channel('b7OutU', 0);
  // beat 8
  const honTitleU = tl.channel('honTitleU', 0);
  const honU = tl.channel('honU', 0); // 0..3: three chips land
  const honOutU = tl.channel('honOutU', 0);
  // beat 9
  const recapU = tl.channel('recapU', 0);
  const recapRU = tl.channel('recapRU', 0);
  const forkU = tl.channel('forkU', 0);
  const eqU = tl.channel('eqU', 0);
  const recOutU = tl.channel('recOutU', 0);
  // beat 10
  const finU = tl.channel('finU', 0);
  const litU = tl.channel('litU', 0); // 0..5: lines light in the order the caption names them

  const n = narrator(tl);

  // BEAT 1: one line left, and a question
  const c1 = n.line(
    "One line of the loop is left, and it's the one that turns search into a curriculum. Where on the golden run should the search begin?",
  );
  tl.tween(headU, 1, { at: c1 + 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(cardU, 1, { at: c1 + 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(tapeU, 1, { at: c1 + 0.5, dur: 1.6, ease: ease.draw });
  tl.tween(doneU, 1, { at: c1 + 2.0, dur: 0.5, ease: ease.pop });
  tl.tween(glowU, 1, { at: c1 + 2.4, dur: 0.7, ease: ease.enter });
  tl.tween(askU, 1, { at: c1 + 5.4, dur: 0.7, ease: ease.enter });
  tl.tween(markInU, 1, { at: c1 + 5.6, dur: 0.5, ease: ease.enter });
  tl.tween(frontX, 6, { at: c1 + 6.2, dur: 1.8, ease: ease.move });
  tl.tween(frontX, 14, { at: c1 + 8.2, dur: 1.4, ease: ease.move });

  // BEAT 2: begin near the end, then step earlier
  const c2 = n.line(
    'Begin near the end. One action away from success, almost any policy passes. Then move the starting point earlier, but only once the success rate from the current one is high enough.',
  );
  tl.tween(b1OutU, 1, { at: c2 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(frontX, POS[0], { at: c2 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(markU, 1, { at: c2 + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 680, y: 330, k: 1.1 }, { at: c2 + 0.3, dur: 1.4, ease: ease.move });
  tl.tween(meterInU, 1, { at: c2 + 0.9, dur: 0.7, ease: ease.enter });
  tl.tween(runU, 1, { at: c2 + 2.0, dur: 1.6, ease: ease.linear });
  tl.tween(meterU, METER_HIGH[0], { at: c2 + 2.2, dur: 1.6, ease: ease.move });
  [0, 6.0, 8.3, 10.5].forEach((start, k) => {
    if (k === 0) return;
    tl.tween(frontX, POS[k], { at: c2 + start, dur: 0.7, ease: ease.move });
    tl.tween(meterU, METER_LOW[k], { at: c2 + start, dur: 0.7, ease: ease.move });
    tl.tween(runU, k + 1, { at: c2 + start + 0.7, dur: 1.4, ease: ease.linear });
    tl.tween(meterU, METER_HIGH[k], { at: c2 + start + 0.8, dur: 1.3, ease: ease.move });
  });
  tl.tween(cam, CAMERA_HOME, { at: c2 + 11.4, dur: 1.5, ease: ease.move });

  // BEAT 3: the paper's filter, turned on its side
  const c3 = n.line(
    "That's the Deep Search filter turned on its side. The paper keeps the problems that are still hard. This keeps the steps that are still hard, inside a single task.",
  );
  tl.tween(machOutU, 1, { at: c3 + 0.2, dur: 0.7, ease: ease.move });
  tl.tween(paperU, 1, { at: c3 + 0.7, dur: 0.8, ease: ease.enter });
  tl.tween(rotU, 1, { at: c3 + 6.6, dur: 1.4, ease: ease.move });
  tl.tween(tintU, 1, { at: c3 + 7.8, dur: 1.0, ease: ease.move });
  tl.tween(ideaU, 1, { at: c3 + 8.2, dur: 0.8, ease: ease.enter });

  // BEAT 4: the golden set, and the hash a kept case carries
  const c4 = n.line(
    "Finished golden runs go into a buffer, like the paper's solved problems. And in this project a kept case also stores a hash of the code, so it can say when the app has changed underneath it.",
  );
  tl.tween(b3OutU, 1, { at: c4 + 0.2, dur: 0.7, ease: ease.move });
  tl.tween(tapeG, TB, { at: c4 + 0.9, dur: 1.4, ease: ease.move });
  tl.tween(cam, { x: 640, y: 350, k: 1.08 }, { at: c4 + 0.9, dur: 1.4, ease: ease.move });
  tl.tween(trayU, 1, { at: c4 + 1.5, dur: 0.9, ease: ease.enter });
  tl.tween(hashU, 1, { at: c4 + 6.2, dur: 1.4, ease: ease.linear });
  tl.tween(keptU, 1, { at: c4 + 6.6, dur: 0.8, ease: ease.enter });
  tl.tween(flipU, 1, { at: c4 + 11.6, dur: 0.6, ease: ease.move });

  // BEAT 5: the first policy clicks
  const c5 = n.line(
    'Two kinds of policy could train this way. The first acts like a user, and its actions are clicks. That one is waiting on unfinished work: seeds with a page in the loop.',
  );
  tl.tween(b4OutU, 1, { at: c5 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(tapeG, TC, { at: c5 + 0.5, dur: 1.3, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: c5 + 0.5, dur: 1.3, ease: ease.move });
  tl.tween(trunkU, 1, { at: c5 + 1.6, dur: 0.7, ease: ease.enter });
  tl.tween(p1U, 1, { at: c5 + 3.0, dur: 0.9, ease: ease.enter });
  tl.tween(clickU, 1, { at: c5 + 5.0, dur: 1.5, ease: ease.move });
  tl.tween(pendU, 1, { at: c5 + 8.2, dur: 0.7, ease: ease.enter });

  // BEAT 6: the second policy edits
  const c6 = n.line('The second writes code, and its actions are edits. That path is further along, because a fork can take new code and keep its state.');
  tl.tween(p1DimU, 1, { at: c6 + 0.2, dur: 0.7, ease: ease.move });
  tl.tween(p2U, 1, { at: c6 + 0.4, dur: 0.9, ease: ease.enter });
  tl.tween(hotU, 1, { at: c6 + 4.8, dur: 0.7, ease: ease.enter });

  // BEAT 7: a new price, the same moment
  const c7 = n.line(
    "In the demo, a new price function went into a forked server after two real orders. The next receipt came out at half price, computed from that moment's orders and stock.",
  );
  tl.tween(p1OutU, 1, { at: c7 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: 625, y: 330, k: 1.12 }, { at: c7 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(ordU, 1, { at: c7 + 0.9, dur: 0.7, ease: ease.pop });
  tl.tween(recAU, 1, { at: c7 + 1.7, dur: 0.7, ease: ease.enter });
  tl.tween(priceU, 1, { at: c7 + 2.8, dur: 1.5, ease: ease.move });
  tl.tween(recBU, 1, { at: c7 + 6.4, dur: 0.9, ease: ease.enter });
  tl.tween(sameU, 1, { at: c7 + 9.6, dur: 0.7, ease: ease.enter });

  // BEAT 8: the honest list
  const c8 = n.line(
    'Now the honest list. A forked page still answers some unknown calls with zero, and a policy would learn to exploit that. A timer set before the fork never fires. And nothing here has trained a model yet.',
  );
  tl.tween(b7OutU, 1, { at: c8 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(tapeOp, 0, { at: c8 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: c8 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(honTitleU, 1, { at: c8 + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(honU, 1, { at: c8 + 1.7, dur: 0.6, ease: ease.enter });
  tl.tween(honU, 2, { at: c8 + 8.7, dur: 0.6, ease: ease.enter });
  tl.tween(honU, 3, { at: c8 + 11.7, dur: 0.6, ease: ease.enter });

  // BEAT 9: the whole idea in one pass
  const c9 = n.line(
    "So here's the whole idea in one pass. In text, search is cheap because a state is a prefix. In software, a recording you can fork gives you that prefix back.",
  );
  tl.tween(honOutU, 1, { at: c9 + 0.1, dur: 0.6, ease: ease.move });
  tl.set(tapeG, TD, c9 + 0.8); // the tape is hidden here, so it never slides across the list
  tl.tween(recapU, 1, { at: c9 + 3.0, dur: 1.8, ease: ease.linear });
  tl.tween(tapeOp, 1, { at: c9 + 7.4, dur: 0.7, ease: ease.enter });
  tl.tween(recapRU, 1, { at: c9 + 7.4, dur: 0.7, ease: ease.enter });
  tl.tween(forkU, 1, { at: c9 + 8.6, dur: 1.1, ease: ease.draw });
  tl.tween(eqU, 1, { at: c9 + 10.0, dur: 0.5, ease: ease.pop });

  // BEAT 10: the loop, lit line by line
  const last = "Restore a step, grow a tree, score it against the run that worked, and move the start earlier. That's training as search, on a golden run.";
  const c10 = n.line(last, 0.6);
  tl.tween(recOutU, 1, { at: c10 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(tapeOp, 0, { at: c10 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(headOutU, 1, { at: c10 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(finU, 1, { at: c10 + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 640, y: 340, k: 1.06 }, { at: c10 + 0.2, dur: 2.4, ease: ease.move });
  [0.6, 2.0, 3.2, 5.6, 7.6].forEach((at, k) => tl.tween(litU, k + 1, { at: c10 + at, dur: 0.4, ease: ease.enter }));
  tl.hold(n.now, 0.8);

  return {
    tl, cam, headU, headOutU, tapeU, tapeG, tapeOp, doneU, cardU, glowU, askU, b1OutU, markInU, frontX, markU, meterInU, meterU, runU, machOutU,
    paperU, rotU, tintU, ideaU, b3OutU, trayU, hashU, keptU, flipU, b4OutU, trunkU, p1U, clickU, pendU, p1DimU, p1OutU, p2U, hotU, ordU, recAU,
    priceU, recBU, sameU, b7OutU, honTitleU, honU, honOutU, recapU, recapRU, forkU, eqU, recOutU, finU, litU,
  };
}

const scene = buildScene();

/** A receipt card: an order id, a price line and the stock left. */
function Receipt({ x, y, title, price, color, opacity }: { x: number; y: number; title: string; price: string; color: string; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={230} height={124} rx={10} fill={colors.PANEL} stroke={color} strokeWidth={1.8} />
      <text x={x + 16} y={y + 26} fill={color} fontSize={14} fontWeight={600}>
        {title}
      </text>
      <text x={x + 16} y={y + 54} fill={colors.TEXT} fontSize={15} fontFamily={MONO}>
        order 8e875cf9…
      </text>
      <text x={x + 16} y={y + 82} fill={colors.TEXT} fontSize={17} fontWeight={700}>
        {price}
      </text>
      <text x={x + 16} y={y + 106} fill={colors.MUTED} fontSize={14}>
        4 left in stock
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (k: keyof typeof scene) => s.get(scene[k] as typeof scene.headU);
  const tape = s.get(scene.tapeG);
  const frontX = s.get(scene.frontX);
  const meter = g('meterU');
  const runU = g('runU');
  const b1 = 1 - g('b1OutU');
  const mach = 1 - g('machOutU');
  const b3 = 1 - g('b3OutU');
  const b4 = 1 - g('b4OutU');
  const b7 = 1 - g('b7OutU');
  const fx = stepX(frontX);
  const markU = g('markU');
  const rotU = g('rotU');
  const tintU = g('tintU');
  const paperU = g('paperU');
  const hashU = g('hashU');
  const flipU = g('flipU');
  const p1 = g('p1U') * lerp(1, 0.14, g('p1DimU')) * (1 - g('p1OutU'));
  const p2 = g('p2U') * b7;
  const clickU = g('clickU');
  const priceU = g('priceU');
  const honU = g('honU');
  const hon = 1 - g('honOutU');
  const recapU = g('recapU');
  const rec = 1 - g('recOutU');
  const finU = g('finU');
  const litU = g('litU');
  // One card only, so no line of the loop is ever drawn twice: the gold bars of the newly named lines fade in over
  // the first half of the step, then the card itself takes the lines over.
  const litK = Math.min(LIT.length - 2, Math.floor(litU));
  const litF = litU - litK;
  const litNow = LIT[litF >= 0.5 ? litK + 1 : litK];
  const litNext = litF > 0 && litF < 0.5 ? LIT[litK + 1].filter((i) => !LIT[litK].includes(i)) : [];
  const cursorX = lerp(432, 372, seg(clickU, 0, 0.75));
  const cursorY = lerp(378, 340, seg(clickU, 0, 0.75));
  const pressed = seg(clickU, 0.78, 1);

  return (
    <>
      <rect width={1280} height={720} fill={colors.BG} />
      <Heading
        title="Move the frontier back"
        sub="a proposal, built on parts of full-stack-osx-demo that run today"
        opacity={g('headU') * (1 - g('headOutU'))}
      />

      <Camera {...s.get(scene.cam)}>
        {/* ---- the golden tape: stage-wide, then a slot in the set, then a trunk, then the recap ---- */}
        <GoldenTape x={tape.x} y={tape.y} w={tape.w} h={tape.h} ticks={STEPS} reveal={g('tapeU')} opacity={g('tapeOp')} />

        {/* its end is the task, done */}
        <Fade u={g('doneU') * b3}>
          <circle cx={END_X + 26} cy={TA.y + 12} r={13} fill={colors.PANEL} stroke={PASS} strokeWidth={2} />
          <path d={`M ${END_X + 20} ${TA.y + 12} l 4.5 5 l 8 -9`} fill="none" stroke={PASS} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          <text x={END_X + 46} y={TA.y + 17} fill={PASS} fontSize={15}>
            task done
          </text>
          <text x={TA.x} y={TA.y - 12} fill={GOLD} fontSize={15} fontWeight={600}>
            the golden run G: {STEPS} steps
          </text>
        </Fade>

        {/* ---- BEAT 1: the question ---- */}
        <Fade u={g('askU') * b1}>
          <text x={120} y={250} fill={colors.TEXT} fontSize={24} fontWeight={700}>
            Where on the golden run
          </text>
          <text x={120} y={284} fill={colors.TEXT} fontSize={24} fontWeight={700}>
            should the search begin?
          </text>
          <text x={120} y={320} fill={colors.MUTED} fontSize={16}>
            any step of the recording can be restored (chapter 3)
          </text>
        </Fade>
        <LoopCard x={770} y={106} active={[8]} done={[3, 4, 5, 6, 7]} glow={g('glowU')} opacity={g('cardU') * b1} />

        {/* ---- the marker: a question mark, then the frontier ---- */}
        <Fade u={g('markInU') * b3}>
          <line x1={fx} x2={fx} y1={TA.y - 34} y2={TA.y + TA.h + 10} stroke={IDEA} strokeWidth={3} strokeLinecap="round" strokeDasharray={markU < 0.5 ? '6 6' : undefined} />
          <path d={`M ${fx} ${TA.y - 34} l 16 7 l -16 7 Z`} fill={IDEA} opacity={markU} />
          <text x={fx} y={TA.y + TA.h + 56} textAnchor="middle" fill={IDEA} fontSize={30} fontWeight={700} opacity={1 - markU}>
            ?
          </text>
          <text x={fx} y={TA.y + TA.h + 30} textAnchor="middle" fill={IDEA} fontSize={15} fontWeight={600} opacity={markU}>
            frontier
          </text>
        </Fade>

        {/* ---- BEAT 2: walks from the frontier to the end, and the success meter ---- */}
        <Fade u={mach}>
          {POS.map((pos, k) => {
            const drawn = clamp01(runU - k);
            const near = 1 - clamp01(Math.abs(frontX - pos) / 0.8);
            if (drawn <= 0 || near <= 0) return null;
            return (
              <g key={k} opacity={near}>
                {WALKS[k].map((w, i) => {
                  const pass = seg(meter, w.passAt - 0.04, w.passAt + 0.04);
                  const p = walkPath(k, w, seg(drawn, 0, 0.45) * lerp(w.reach, 1, pass));
                  return (
                    <g key={i}>
                      <path d={p.d} fill="none" stroke={pass > 0.5 ? FORK : FAIL} strokeWidth={2} strokeLinecap="round" opacity={pass > 0.5 ? 0.9 : 0.6} />
                      <circle cx={p.endX} cy={p.endY} r={3.5} fill={FAIL} opacity={(1 - pass) * 0.9} />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </Fade>
        <Fade u={g('meterInU') * mach}>
          <text x={MX - 16} y={MY + 16} textAnchor="end" fill={colors.TEXT} fontSize={15}>
            success rate from this start
          </text>
          <rect x={MX} y={MY} width={MW} height={MH} rx={6} fill={colors.PANEL} stroke={colors.MUTED} strokeWidth={1.2} />
          <rect x={MX} y={MY} width={MW * clamp01(meter)} height={MH} rx={6} fill={meter >= TAU ? PASS : FORK} opacity={0.9} />
          <line x1={MX + MW * TAU} x2={MX + MW * TAU} y1={MY - 8} y2={MY + MH + 8} stroke={colors.TEXT} strokeWidth={2} />
          <text x={MX + MW * TAU} y={MY - 14} textAnchor="middle" fill={colors.TEXT} fontSize={17} fontStyle="italic">
            τ
          </text>
          <Tag x={MX + MW + 70} y={MY + 11} built={false} />
          <text x={MX + MW + 130} y={MY + 16} fill={colors.MUTED} fontSize={14}>
            schematic
          </text>
        </Fade>

        {/* ---- BEAT 3: hard problems, hard steps ---- */}
        <Fade u={paperU * b3}>
          <text x={330} y={150} textAnchor="middle" fill={colors.TEXT} fontSize={17} fontWeight={600}>
            the paper keeps hard problems
          </text>
          <MathLabel tex={'\\mathcal{D}_{\\text{hard}}=\\{\\,x:\\ \\text{Pass1@}K(x)<\\delta\\,\\}'} x={330} y={188} fontSize={17} anchor="middle" />
          <text x={330} y={236} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
            Deep Search, section 3.1: K = 4, δ = 25%
          </text>
          <g opacity={1 - seg(tintU, 0.3, 1)}>
            <g transform={`rotate(${-90 * rotU} ${COL_X} ${COL_Y})`}>
              {COL_HARD.map((hard, i) => (
                <rect key={i} x={COL_X - COL_CELL / 2} y={COL_Y - (i + 1) * COL_PITCH + (COL_PITCH - COL_CELL) / 2} width={COL_CELL} height={COL_CELL} rx={4} fill={hard ? FAIL : PASS} opacity={hard ? 0.9 : 0.35} />
              ))}
            </g>
            <text x={COL_X - 26} y={COL_Y - 78} textAnchor="end" fill={colors.MUTED} fontSize={14} opacity={1 - seg(rotU, 0, 0.3)}>
              problems
            </text>
            <text x={COL_X - 84} y={COL_Y - 20} textAnchor="middle" fill={colors.MUTED} fontSize={14} opacity={seg(rotU, 0.7, 1)}>
              steps
            </text>
          </g>
        </Fade>
        <Fade u={tintU * b3}>
          <rect x={TA.x} y={TA.y} width={fx - TA.x} height={TA.h} rx={5} fill={FAIL} opacity={0.9} />
          <rect x={fx} y={TA.y} width={END_X - fx} height={TA.h} rx={5} fill={PASS} opacity={0.9} />
          {Array.from({ length: STEPS - 1 }, (_, i) => (
            <line key={i} x1={stepX(i + 1)} x2={stepX(i + 1)} y1={TA.y + 3} y2={TA.y + TA.h - 3} stroke={colors.BG} strokeWidth={1.5} opacity={0.55} />
          ))}
          <text x={(TA.x + fx) / 2} y={TA.y + TA.h + 30} textAnchor="middle" fill={FAIL} fontSize={15}>
            still hard: search here
          </text>
          <text x={(fx + END_X) / 2} y={TA.y + TA.h + 30} textAnchor="middle" fill={PASS} fontSize={15}>
            the policy passes from here
          </text>
        </Fade>
        <Fade u={g('ideaU') * b3}>
          <text x={900} y={150} textAnchor="middle" fill={colors.TEXT} fontSize={17} fontWeight={600}>
            this loop keeps hard steps, inside one task
          </text>
          <MathLabel tex={'\\text{frontier}=\\min\\{\\,k:\\ \\text{success}(G[k])>\\tau\\,\\}'} x={900} y={188} fontSize={17} anchor="middle" color={IDEA} />
          <Tag x={900} y={232} built={false} />
        </Fade>

        {/* ---- BEAT 4: the golden set ---- */}
        <Fade u={g('trayU') * b4}>
          <rect x={150} y={250} width={480} height={200} rx={12} fill="none" stroke={GOLD} strokeWidth={1.5} strokeDasharray="6 5" />
          <text x={168} y={278} fill={GOLD} fontSize={16} fontWeight={600}>
            golden set
          </text>
          <Tag x={566} y={273} built={false} />
          <GoldenTape x={TB.x} y={SLOT_Y[1]} w={TB.w} h={TB.h} ticks={STEPS} />
          <GoldenTape x={TB.x} y={SLOT_Y[2]} w={TB.w} h={TB.h} ticks={STEPS} />
        </Fade>
        <Fade u={b4}>
          {SLOT_Y.map((y, k) => {
            const u = seg(hashU, k * 0.25, k * 0.25 + 0.5);
            const changed = k === 2 ? flipU : 0;
            return (
              <g key={k}>
                <Chip x={520} y={y + 7} w={180} h={28} size={13} mono text="code hash matches" color={PASS} textColor={PASS} opacity={u * (1 - changed)} />
                <Chip x={520} y={y + 7} w={180} h={28} size={13} mono text="code has changed" color={FAIL} textColor={FAIL} opacity={u * changed} />
              </g>
            );
          })}
        </Fade>
        <Fade u={g('keptU') * b4}>
          <text x={690} y={290} fill={colors.TEXT} fontSize={18} fontWeight={600}>
            a kept case stores a hash of the code
          </text>
          <text x={690} y={326} fill={colors.MUTED} fontSize={13} fontFamily={MONO}>
            {'code: { build: codeHash(…), settings: settingsHash(…) }'}
          </text>
          <Tag x={746} y={362} built />
          <text x={814} y={367} fill={colors.MUTED} fontSize={14} fontFamily={MONO}>
            src/sim/kept.js
          </text>
          <text x={690} y={412} fill={FAIL} fontSize={14} fontFamily={MONO} opacity={flipU}>
            the code has changed since this was kept
          </text>
        </Fade>

        {/* ---- BEATS 5 to 7: two policies fork from the trunk ---- */}
        <Fade u={g('trunkU') * b7}>
          <text x={TC.x} y={TC.y - 12} fill={GOLD} fontSize={15} fontWeight={600}>
            the golden run G
          </text>
        </Fade>

        {/* policy one: a user */}
        <Fade u={p1}>
          <circle cx={P1_FORK} cy={TC.y + TC.h / 2} r={6} fill={FORK} />
          <path d={`M ${P1_FORK} ${TC.y + TC.h} C ${P1_FORK} 225, 350 215, 350 250`} fill="none" stroke={FORK} strokeWidth={2.5} />
          <rect x={240} y={250} width={220} height={145} rx={10} fill={colors.PANEL} stroke={FORK} strokeWidth={1.8} />
          <line x1={240} x2={460} y1={276} y2={276} stroke={FORK} strokeWidth={1} opacity={0.5} />
          {[254, 268, 282].map((cx) => (
            <circle key={cx} cx={cx} cy={263} r={3.5} fill={colors.MUTED} />
          ))}
          <text x={450} y={268} textAnchor="end" fill={FORK} fontSize={13}>
            forked page
          </text>
          <rect x={300} y={316} width={100} height={36} rx={8} fill={FORK} fillOpacity={0.15 + 0.6 * pressed} stroke={colors.TEXT} strokeWidth={1.5} />
          <text x={350} y={340} textAnchor="middle" fill={colors.TEXT} fontSize={16} fontWeight={600}>
            Buy
          </text>
          <path
            d="M 0 0 L 0 17 L 4.5 13 L 7.5 20 L 10 19 L 7 12 L 13 12 Z"
            transform={`translate(${cursorX} ${cursorY})`}
            fill={colors.TEXT}
            stroke={colors.BG}
            strokeWidth={1}
            opacity={seg(clickU, 0, 0.1)}
          />
          <Chip x={350} y={432} w={310} text="acts like a user: actions are clicks" color={FORK} />
          <Chip x={350} y={478} w={330} h={28} size={13} mono text="E3-T76 seeds with a page · pending" color={IDEA} textColor={IDEA} dashed opacity={g('pendU')} />
        </Fade>

        {/* policy two: an editor */}
        <Fade u={p2}>
          <circle cx={P2_FORK} cy={TC.y + TC.h / 2} r={6} fill={FORK} />
          <path d={`M ${P2_FORK} ${TC.y + TC.h} C ${P2_FORK} 225, 930 215, 930 250`} fill="none" stroke={FORK} strokeWidth={2.5} />
          <rect x={820} y={250} width={220} height={145} rx={10} fill={colors.PANEL} stroke={FORK} strokeWidth={1.8} />
          <line x1={820} x2={1040} y1={276} y2={276} stroke={FORK} strokeWidth={1} opacity={0.5} />
          <text x={834} y={268} fill={colors.MUTED} fontSize={13} fontFamily={MONO}>
            {'</>'}
          </text>
          <text x={1030} y={268} textAnchor="end" fill={FORK} fontSize={13}>
            forked server
          </text>
          <rect x={850} y={296} width={130} height={8} rx={4} fill={colors.MUTED} opacity={0.5} />
          <rect x={850} y={318} width={160} height={8} rx={4} fill={colors.MUTED} opacity={0.5 * (1 - seg(priceU, 0.7, 1))} />
          <rect x={850} y={340} width={100} height={8} rx={4} fill={colors.MUTED} opacity={0.5} />
          <rect x={850} y={362} width={140} height={8} rx={4} fill={colors.MUTED} opacity={0.5} />
          <Chip x={930} y={432} w={290} text="writes code: actions are edits" color={FORK} />
          <Fade u={g('hotU')}>
            <Tag x={878} y={478} built />
            <text x={944} y={483} fill={colors.MUTED} fontSize={14} fontFamily={MONO}>
              src/sim/hot.js
            </text>
          </Fade>
        </Fade>

        {/* the hot load */}
        <Fade u={g('ordU') * b7}>
          {ORDER_X.map((x, k) => (
            <g key={k}>
              <circle cx={x} cy={TC.y + TC.h / 2} r={7} fill={colors.PANEL} stroke={colors.TEXT} strokeWidth={2} />
              <text x={x} y={TC.y - 12} textAnchor="middle" fill={colors.TEXT} fontSize={13}>
                order {k + 1}
              </text>
            </g>
          ))}
        </Fade>
        <Fade u={b7}>
          <Receipt x={230} y={266} title="recorded at this moment" price="$3.15, loyal" color={GOLD} opacity={g('recAU')} />
          <Fade u={seg(priceU, 0, 0.15)}>
            <Chip x={lerp(1118, 895, priceU)} y={322} w={90} h={28} size={14} mono text="price" color={FORK} textColor={FORK} weight={700} />
            <text x={1118} y={296} textAnchor="middle" fill={colors.MUTED} fontSize={13} opacity={1 - seg(priceU, 0.5, 0.9)}>
              new code
            </text>
          </Fade>
          <Fade u={g('recBU')}>
            <path d="M 818 322 L 742 322 M 752 315 L 742 322 L 752 329" fill="none" stroke={FORK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            <Receipt x={500} y={266} title="the fork, with new price" price="$1.75, half price" color={FORK} opacity={1} />
          </Fade>
          <Fade u={g('sameU')}>
            <text x={480} y={424} textAnchor="middle" fill={PASS} fontSize={16} fontWeight={600}>
              same order id, same stock
            </text>
            <text x={480} y={450} textAnchor="middle" fill={colors.MUTED} fontSize={13} fontFamily={MONO}>
              plans/…/results/forks.txt
            </text>
          </Fade>
        </Fade>

        {/* ---- BEAT 8: the honest list ---- */}
        <Fade u={g('honTitleU') * hon}>
          <text x={640} y={196} textAnchor="middle" fill={colors.TEXT} fontSize={26} fontWeight={700}>
            The honest list
          </text>
        </Fade>
        <Fade u={hon}>
          {['a forked page answers unknown calls with 0', 'a real timer set before the fork does not fire (E3-T104)', 'nothing here has trained a model'].map((text, k) => {
            const u = clamp01(honU - k);
            return <Chip key={k} x={640} y={266 + k * 74 + 14 * (1 - u)} w={700} h={48} size={18} text={text} color={FAIL} opacity={u} />;
          })}
        </Fade>

        {/* ---- BEAT 9: a prefix, and what gives it back ---- */}
        <Fade u={seg(recapU, 0, 0.2) * rec}>
          <text x={330} y={258} textAnchor="middle" fill={colors.TEXT} fontSize={21} fontWeight={700}>
            text: a state is a prefix
          </text>
          <Chip x={175} y={331} w={160} h={40} size={16} text="the question x" color={GOLD} opacity={seg(recapU, 0.2, 0.45)} />
          <text x={274} y={337} textAnchor="middle" fill={colors.MUTED} fontSize={20} opacity={seg(recapU, 0.45, 0.55)}>
            +
          </text>
          <Chip x={350} y={331} w={116} h={40} size={16} text="step 1" color={GOLD} opacity={seg(recapU, 0.5, 0.75)} />
          <text x={427} y={337} textAnchor="middle" fill={colors.MUTED} fontSize={20} opacity={seg(recapU, 0.75, 0.85)}>
            +
          </text>
          <Chip x={504} y={331} w={116} h={40} size={16} text="step 2" color={GOLD} opacity={seg(recapU, 0.8, 1)} />
          <text x={330} y={420} textAnchor="middle" fill={colors.MUTED} fontSize={16} opacity={seg(recapU, 0.85, 1)}>
            to return: send the same text
          </text>
        </Fade>
        <Fade u={g('recapRU') * rec}>
          <text x={955} y={258} textAnchor="middle" fill={colors.TEXT} fontSize={21} fontWeight={700}>
            software: a recording you can fork
          </text>
          <circle cx={973} cy={TD.y + TD.h / 2} r={6} fill={FORK} opacity={seg(g('forkU'), 0, 0.2)} />
          <path
            d={`M 973 ${TD.y + TD.h} C 973 372, 1030 384, 1104 384`}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - g('forkU')}
            fill="none"
            stroke={FORK}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <path d="M 1094 377 L 1106 384 L 1094 391" fill="none" stroke={FORK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={seg(g('forkU'), 0.9, 1)} />
          <text x={955} y={420} textAnchor="middle" fill={colors.MUTED} fontSize={16} opacity={seg(g('forkU'), 0.6, 1)}>
            to return: fork the same moment
          </text>
        </Fade>
        <Fade u={g('eqU') * rec}>
          <text x={666} y={344} textAnchor="middle" fill={colors.TEXT} fontSize={40} fontWeight={300}>
            =
          </text>
        </Fade>

        {/* ---- BEAT 10: the loop, lit in the order the caption names it ---- */}
        <Fade u={finU}>
          <g transform="translate(346 128) scale(1.25)">
            <LoopCard x={0} y={0} done={ALL_LINES} active={litNow} />
            {litNext.map((i) => (
              <rect
                key={i}
                x={8}
                y={54 + i * LOOP_LINE_H - 18}
                width={LOOP_W - 16}
                height={LOOP_LINE_H - 2}
                rx={5}
                fill={GOLD}
                opacity={0.16 * seg(litF, 0, 0.5)}
              />
            ))}
          </g>
        </Fade>
      </Camera>
    </>
  );
}

export const vizScene = () => scene;

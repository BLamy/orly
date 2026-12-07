// Chapter 5 — Score It Against the Recording
//
// Sources: replayio/full-stack-osx-demo@9152c0247d50b83ded187cebe6b79b98aef6d8f8, apps/inspector/
//   plans/deterministic-simulation-testing.md
//     "What it checks": "Checked after every action ... the receipt missing from `orders` showed at step 22 of 24,
//       and might not have by the end"; always: every request gets an answer, no unhandled rejections, no request
//       cancelled as hung, no 5xx unless a fault caused it; storage: an acknowledged write can be read back;
//       the app's own, in `simulation.config.ts`: stock plus sold equals what we started with.
//     "What the seeds found": the seed 5 trace with two requests (twelve lines, printed whole), ending
//       "after step 10: the customer of r1 has a receipt that isn't in orders"; "With 2 requests, 78 of 200,
//       the shortest in 10 actions".
//   src/sim/invariants.js (header): the always-on kinds (request cancelled as hung, threw, 5xx, unhandled
//     rejection, write lost, a refusal, gave up); "The first to fail stops the seed, with its step."
//   src/sim/kept.js (header): a kept failure is its list of named actions, with its requests, its seed and a hash of
//     the code and the settings; they live in kept/ and go in git.
//   src/sim/shrink.js (header): fewest requests first; a try counts only if it fails with the same kind of
//     violation, and is accepted once it has done that again alone in a new process.
//   demos/tanstack-simulation/kept/lost-receipt.json (6 requests, 19 actions) and lost-receipt.shrunk.json
//     (3 requests, 13 actions): the action lists on screen are these two files, verbatim.
// The comparison against the golden run (beats 5 to 7) is this book's proposal. Nothing in the repo implements it.
// Its golden lane is schematic: the same actions as seed 5 with the first `PUT orders` landing before the second
// `GET orders`. The plan's trace does not say which request owns each orders call, so the pair card does not either.
//
// Beat sheet. One machine: a blue branch laid under the golden tape and compared with it, boundary by boundary.
//  1. The golden tape draws on; a branch forks off it. "The paper: one mark, at the end" appears at the branch's
//     tip, then gives way to a check after every action, running along the branch (`checkInvariants`).
//  2. The always-on checks land as three chips while the run keeps going.
//  3. The app's own invariant, as KaTeX, from `simulation.config.ts`.
//  4. Push in on the end of the run: the check at step 22 of 24 comes up red and the seed stops there.
//  5. PROPOSAL. The lanes part, the branch becomes seed 5's twelve steps, and world cards (stock, orders, receipts)
//     hang at matching boundaries on both lanes.
//  6. Equals signs run along the boundaries until one where the worlds differ: a ringed not-equals.
//  7. The two actions at that boundary lift out of the lanes into a pair card under "same state before".
//  8. The lanes clear. A kept failure: kept/lost-receipt.json with its nineteen named actions.
//  9. Shrinking: six rows drop out and the list closes up (19 actions to 13, 6 requests to 3); then the plan's
//     number for seeds sent only two requests: the shortest failing case is 10 actions.
// 10. The loop card with lines 5, 6 and 7 lit, and two tags: what exists, and what is the proposal.
import { CAMERA_HOME, Camera, MathLabel, Timeline, cameraInterp, colors, ease } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { Chip, FAIL, FORK, Fade, GOLD, GoldenTape, Heading, IDEA, LoopCard, MONO, PASS, Tag, lerp, narrator, seg } from './kit';

// ---- the two lanes ------------------------------------------------------------------------------------------
const STEP = 65; // one step of seed 5 on the stage; the 24-step run of beats 1 to 4 uses half of it
const HALF = STEP / 2;
const TAPE_X = 170;
const TAPE_Y = 150;
const TAPE_W = 14 * STEP; // 910: two steps of shared history, then twelve
const TAPE_H = 22;
const FORK_X = TAPE_X + 2 * STEP; // 300: where the branch leaves the recording
const LANE_W = 12 * STEP; // 780
const LANE_H = 18;
const LANE_Y1 = 230; // the branch in beats 1 to 4
const LANE_Y2 = 398; // ...and once the lanes part to make room for the world cards
const RUN_STEPS = 24;
const FAIL_STEP = 22; // "showed at step 22 of 24"
const MARK_DY = 38; // check marks sit this far under the top of the branch lane
const stepX = (i: number) => FORK_X + HALF * (i - 0.5); // centre of step i (1-based) in the 24-step run
const boundaryX = (k: number) => FORK_X + STEP * (k + 1); // the boundary after step k (0-based) of seed 5

// ---- seed 5, two requests: the trace the plan prints whole ------------------------------------------------
const TRACE = [
  'deliver r0 espresso',
  'GET espresso -> 3',
  'deliver r1 bagel',
  'GET bagel -> 2',
  'PUT bagel = 1',
  'PUT espresso = 2',
  'GET orders',
  'GET orders',
  'PUT orders',
  'response r1 receipt',
  'PUT orders',
  'response r0 receipt',
];
const DIFF_K = 7; // the second `GET orders`: the first step whose boundary differs from the schematic golden lane
const GOLDEN_TOOK = 'PUT orders';

// World at a boundary: stock is espresso · bagel (3 -> 2 and 2 -> 1 in the trace), orders and receipts are counts.
interface World {
  stock: string;
  orders: number;
  receipts: number;
}
const CARDS: { k: number; golden: World; branch: World }[] = [
  { k: 1, golden: { stock: '3 · 2', orders: 0, receipts: 0 }, branch: { stock: '3 · 2', orders: 0, receipts: 0 } },
  { k: 5, golden: { stock: '2 · 1', orders: 0, receipts: 0 }, branch: { stock: '2 · 1', orders: 0, receipts: 0 } },
  { k: DIFF_K, golden: { stock: '2 · 1', orders: 1, receipts: 0 }, branch: { stock: '2 · 1', orders: 0, receipts: 0 } },
];
const CARD_W = 118;
const CARD_H = 66;
const GOLD_CARD_Y = 190;
const BRANCH_CARD_Y = 314;
const EQ_Y = 285;

// ---- a kept failure: demos/tanstack-simulation/kept/lost-receipt.json, and what shrinking left of it ---------
const KEPT = [
  'deliver r3',
  'complete GET espresso r3',
  'deliver r2',
  'deliver r5',
  'deliver r4',
  'complete GET espresso r4',
  'complete PUT espresso r4',
  'deliver r0',
  'complete GET espresso r5',
  'stale GET espresso r2 back 1',
  'complete PUT espresso r2',
  'complete PUT espresso r3',
  'complete GET espresso r0',
  'complete GET orders r4',
  'complete GET orders r3',
  'complete GET orders r2',
  'complete PUT orders r2',
  'complete PUT espresso r0',
  'complete PUT orders r3',
];
// Rows that lost-receipt.shrunk.json no longer has (0-based).
const DROPPED = new Set([3, 7, 8, 12, 13, 17]);
const ROWS = KEPT.map((text, i) => {
  let survivors = 0;
  let dropped = 0;
  for (let j = 0; j < i; j++) (DROPPED.has(j) ? dropped++ : survivors++);
  return { text, gone: DROPPED.has(i), survivors, dropped };
});
const KEPT_X = 140;
const KEPT_Y = 112;
const KEPT_W = 500;
const ROW_Y0 = 174;
const ROW_H = 22;
const NOTE_X = 700;

const check = (x: number, y: number) => `M ${x - 5} ${y} l 4 4 l 7 -9`;
const cross = (x: number, y: number) => `M ${x - 5} ${y - 5} l 10 10 M ${x + 5} ${y - 5} l -10 10`;

export function buildScene() {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const headU = tl.channel('headU', 0);
  const tapeU = tl.channel('tapeU', 0); // the golden tape draws on
  const branchU = tl.channel('branchU', 0); // the branch forks off and draws on
  const paperU = tl.channel('paperU', 0); // the paper's single mark at the end
  const paperOutU = tl.channel('paperOutU', 0);
  const checkU = tl.channel('checkU', 0); // steps of the run checked so far, 0..22
  const lblU = tl.channel('lblU', 0); // `checkInvariants`, after every action
  const chipsU = tl.channel('chipsU', 0); // 0..3: the always-on checks
  const fmU = tl.channel('fmU', 0); // the app's own invariant
  const dimU = tl.channel('dimU', 0); // labels step back for the failing step
  const failU = tl.channel('failU', 0); // step 22 comes up red
  const noteU = tl.channel('noteU', 0); // "checked only at the end..."
  const act1OutU = tl.channel('act1OutU', 0); // everything about the 24-step run leaves
  const laneU = tl.channel('laneU', 0); // the lanes part; the branch becomes seed 5's twelve steps
  const propU = tl.channel('propU', 0); // the proposal tag and the lane credits
  const cardsU = tl.channel('cardsU', 0); // 0..3: world cards
  const eqU = tl.channel('eqU', 0); // 0..7: equals signs, boundary by boundary
  const neqU = tl.channel('neqU', 0); // the first difference
  const pairU = tl.channel('pairU', 0); // the two actions lift out into a pair
  const act2OutU = tl.channel('act2OutU', 0); // the lanes and the comparison leave
  const keptU = tl.channel('keptU', 0); // the kept file's card
  const listU = tl.channel('listU', 0); // its nineteen actions
  const notesU = tl.channel('notesU', 0); // 0..3: what a kept failure holds
  const shrinkLblU = tl.channel('shrinkLblU', 0); // shrink.js and the counters
  const shrinkU = tl.channel('shrinkU', 0); // rows drop out, the list closes up
  const twoU = tl.channel('twoU', 0); // two requests, ten actions
  const act3OutU = tl.channel('act3OutU', 0);
  const loopU = tl.channel('loopU', 0); // the loop card types in
  const glowU = tl.channel('glowU', 0); // lines 5, 6, 7 light
  const tagsU = tl.channel('tagsU', 0); // 0..2: built, proposal

  const n = narrator(tl);

  // BEAT 1: one mark at the end, or a check after every action
  const c1 = n.line(
    "A search tree is only as good as its scores. In the paper, a checker marks the final answer. Here, the simulator checks after every single action.",
  );
  tl.tween(headU, 1, { at: c1 + 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(tapeU, 1, { at: c1 + 0.3, dur: 1.4, ease: ease.draw });
  tl.tween(branchU, 1, { at: c1 + 1.5, dur: 1.5, ease: ease.draw });
  tl.tween(paperU, 1, { at: c1 + 3.6, dur: 0.6, ease: ease.pop });
  tl.tween(paperOutU, 1, { at: c1 + 6.4, dur: 0.6, ease: ease.move });
  tl.tween(lblU, 1, { at: c1 + 6.8, dur: 0.7, ease: ease.enter });
  tl.tween(checkU, 8, { at: c1 + 7.0, dur: 3.8, ease: ease.linear });

  // BEAT 2: the checks that always run
  const c2 = n.line(
    "Some checks always run. Every request gets an answer. No handler throws. No write that was acknowledged goes missing.",
  );
  tl.tween(checkU, 14, { at: c2 + 0.2, dur: 7.2, ease: ease.linear });
  tl.tween(chipsU, 1, { at: c2 + 1.5, dur: 0.6, ease: ease.enter });
  tl.tween(chipsU, 2, { at: c2 + 3.6, dur: 0.6, ease: ease.enter });
  tl.tween(chipsU, 3, { at: c2 + 4.9, dur: 0.6, ease: ease.enter });

  // BEAT 3: the app's own
  const c3 = n.line(
    "Others belong to the app. For the shop, it's one line of arithmetic: stock plus sold equals what we started with.",
  );
  tl.tween(checkU, 18, { at: c3 + 0.2, dur: 7.6, ease: ease.linear });
  tl.tween(fmU, 1, { at: c3 + 2.6, dur: 0.8, ease: ease.enter });

  // BEAT 4: step 22 of 24
  const c4 = n.line(
    "Checking at every step matters. In one run, the missing receipt showed at step twenty-two of twenty-four, and might not have been visible by the end.",
  );
  tl.tween(cam, { x: 700, y: 300, k: 1.25 }, { at: c4 + 0.2, dur: 1.5, ease: ease.move });
  tl.tween(dimU, 1, { at: c4 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(checkU, 21, { at: c4 + 1.2, dur: 2.6, ease: ease.linear });
  tl.tween(checkU, 22, { at: c4 + 4.2, dur: 0.6, ease: ease.linear });
  tl.tween(failU, 1, { at: c4 + 4.8, dur: 0.5, ease: ease.pop });
  tl.tween(noteU, 1, { at: c4 + 7.4, dur: 0.7, ease: ease.enter });

  // BEAT 5: the proposal: compare worlds at matching boundaries
  const c5 = n.line(
    "For training you'd add one more check, and this part is a proposal. Compare the branch's world with the golden run's world at the same boundary: stock, orders, receipts.",
  );
  tl.tween(cam, CAMERA_HOME, { at: c5 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(act1OutU, 1, { at: c5 + 0.2, dur: 0.9, ease: ease.move });
  tl.tween(laneU, 1, { at: c5 + 0.9, dur: 1.4, ease: ease.move });
  tl.tween(propU, 1, { at: c5 + 2.6, dur: 0.8, ease: ease.enter });
  tl.tween(cardsU, 1, { at: c5 + 5.2, dur: 0.7, ease: ease.enter });
  tl.tween(cardsU, 2, { at: c5 + 7.6, dur: 0.7, ease: ease.enter });

  // BEAT 6: equal, equal, equal, different
  const c6 = n.line(
    "While the two match, the branch is still on a road that worked. The first boundary where they differ points at the step that deserves the blame.",
  );
  tl.tween(cam, { x: 690, y: 300, k: 1.12 }, { at: c6 + 0.2, dur: 1.5, ease: ease.move });
  tl.tween(eqU, 7, { at: c6 + 0.6, dur: 4.4, ease: ease.linear });
  tl.tween(cardsU, 3, { at: c6 + 5.2, dur: 0.6, ease: ease.enter });
  tl.tween(neqU, 1, { at: c6 + 6.0, dur: 0.5, ease: ease.pop });

  // BEAT 7: the pair
  const c7 = n.line(
    "That boundary hands you a training pair. From the identical state, here's the action the golden run took, and here's the action that broke it.",
  );
  tl.tween(cam, CAMERA_HOME, { at: c7 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(pairU, 1, { at: c7 + 1.4, dur: 2.2, ease: ease.move });

  // BEAT 8: a kept failure
  const c8 = n.line(
    "The project already knows how to keep a failure. It saves the list of named actions, so the case goes on testing the same thing after the code changes.",
  );
  tl.tween(act2OutU, 1, { at: c8 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(keptU, 1, { at: c8 + 0.7, dur: 0.8, ease: ease.enter });
  tl.tween(listU, 1, { at: c8 + 1.4, dur: 3.8, ease: ease.linear });
  tl.tween(notesU, 1, { at: c8 + 3.4, dur: 0.7, ease: ease.enter });
  tl.tween(notesU, 2, { at: c8 + 6.6, dur: 0.7, ease: ease.enter });
  tl.tween(notesU, 3, { at: c8 + 8.6, dur: 0.7, ease: ease.enter });

  // BEAT 9: shrinking
  const c9 = n.line(
    "And it shrinks them. Drop a request, run again, and keep the smaller case if it fails the same way. One kept case of the shop's race went from six requests to three, and from nineteen actions down to thirteen.",
  );
  tl.tween(shrinkLblU, 1, { at: c9 + 0.5, dur: 0.7, ease: ease.enter });
  tl.tween(shrinkU, 1, { at: c9 + 2.0, dur: 3.8, ease: ease.move });
  tl.tween(twoU, 1, { at: c9 + 12.4, dur: 0.6, ease: ease.pop });

  // BEAT 10: which lines of the loop exist
  const c10 = n.line(
    "So the scoring lines of the loop are half built. The checks, the kept failures and the shrinking exist. The comparison against the golden run is the missing piece.",
    0.6,
  );
  tl.tween(act3OutU, 1, { at: c10 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(loopU, 1, { at: c10 + 0.7, dur: 1.6, ease: ease.linear });
  tl.tween(glowU, 1, { at: c10 + 2.4, dur: 0.8, ease: ease.enter });
  tl.tween(tagsU, 1, { at: c10 + 4.2, dur: 0.7, ease: ease.enter });
  tl.tween(tagsU, 2, { at: c10 + 8.2, dur: 0.7, ease: ease.enter });
  tl.hold(n.now, 0.8);

  return {
    tl, cam, headU, tapeU, branchU, paperU, paperOutU, checkU, lblU, chipsU, fmU, dimU, failU, noteU, act1OutU, laneU,
    propU, cardsU, eqU, neqU, pairU, act2OutU, keptU, listU, notesU, shrinkLblU, shrinkU, twoU, act3OutU, loopU, glowU, tagsU,
  };
}

const scene = buildScene();

/** The world at one boundary: three mono rows on a dashed (proposal) card with a lane-coloured stripe. */
function WorldCard({ x, y, world, color, u, hot }: { x: number; y: number; world: World; color: string; u: number; hot?: string }) {
  if (u <= 0) return null;
  const rows = [`stock ${world.stock}`, `orders ${world.orders}`, `receipts ${world.receipts}`];
  return (
    <g opacity={u}>
      <rect x={x - CARD_W / 2} y={y} width={CARD_W} height={CARD_H} rx={8} fill={colors.PANEL} stroke={IDEA} strokeWidth={1.4} strokeDasharray="5 4" />
      <rect x={x - CARD_W / 2 + 7} y={y + 9} width={4} height={CARD_H - 18} rx={2} fill={color} />
      {rows.map((text, i) => (
        <text key={i} x={x - CARD_W / 2 + 20} y={y + 22 + i * 18} fill={hot && i === 1 ? hot : colors.TEXT} fontSize={13} fontFamily={MONO} fontWeight={hot && i === 1 ? 700 : 400}>
          {text}
        </text>
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const headU = s.get(scene.headU);
  const tapeU = s.get(scene.tapeU);
  const branchU = s.get(scene.branchU);
  const paperU = s.get(scene.paperU);
  const paperOutU = s.get(scene.paperOutU);
  const checkU = s.get(scene.checkU);
  const lblU = s.get(scene.lblU);
  const chipsU = s.get(scene.chipsU);
  const fmU = s.get(scene.fmU);
  const dimU = s.get(scene.dimU);
  const failU = s.get(scene.failU);
  const noteU = s.get(scene.noteU);
  const act1OutU = s.get(scene.act1OutU);
  const laneU = s.get(scene.laneU);
  const propU = s.get(scene.propU);
  const cardsU = s.get(scene.cardsU);
  const eqU = s.get(scene.eqU);
  const neqU = s.get(scene.neqU);
  const pairU = s.get(scene.pairU);
  const act2OutU = s.get(scene.act2OutU);
  const keptU = s.get(scene.keptU);
  const listU = s.get(scene.listU);
  const notesU = s.get(scene.notesU);
  const shrinkLblU = s.get(scene.shrinkLblU);
  const shrinkU = s.get(scene.shrinkU);
  const twoU = s.get(scene.twoU);
  const act3OutU = s.get(scene.act3OutU);
  const loopU = s.get(scene.loopU);
  const glowU = s.get(scene.glowU);
  const tagsU = s.get(scene.tagsU);

  const lanes = 1 - act2OutU;
  const act1 = 1 - act1OutU;
  const quiet = lerp(1, 0.12, dimU); // act-1 labels while step 22 has the stage
  const laneY = lerp(LANE_Y1, LANE_Y2, laneU);
  const laneShown = LANE_W * seg(branchU, 0.2, 1);
  const act3 = keptU * (1 - act3OutU);
  const collapse = seg(shrinkU, 0.45, 1);
  const keptH = 62 + ROW_H * (13 + 6 * (1 - collapse)) + 6;
  const shrunk = seg(shrinkU, 0.5, 0.62);
  const cellX = FORK_X + STEP * DIFF_K; // left edge of the step that differs
  // A lane label fades before the camera's left edge can cut it.
  const camNow = s.get(scene.cam);
  const leftEdge = camNow.x - 640 / camNow.k;
  const inView = (left: number) => seg(left - leftEdge, 4, 30);

  return (
    <>
      <rect width={1280} height={720} fill={colors.BG} />
      <Heading
        title="Score it against the recording"
        sub="checks: src/sim/invariants.js · the comparison with the golden run is a proposal"
        opacity={headU * (1 - act3OutU)}
      />

      <Camera {...s.get(scene.cam)}>
        {/* ---- the two lanes: the run that worked, and a branch that left it ---- */}
        <Fade u={lanes}>
          <GoldenTape x={TAPE_X} y={TAPE_Y} w={TAPE_W} h={TAPE_H} ticks={14} reveal={tapeU} />
          <text x={TAPE_X - 14} y={TAPE_Y + TAPE_H / 2 + 5} textAnchor="end" fill={colors.MUTED} fontSize={15} opacity={seg(tapeU, 0, 0.3) * inView(84)}>
            golden run
          </text>
          <Fade u={seg(branchU, 0, 0.2)}>
            <path d={`M ${FORK_X} ${TAPE_Y + TAPE_H} L ${FORK_X} ${laneY + LANE_H}`} stroke={FORK} strokeWidth={4} strokeLinecap="round" fill="none" />
            <circle cx={FORK_X} cy={TAPE_Y + TAPE_H / 2} r={7} fill={colors.BG} stroke={FORK} strokeWidth={3} />
            <text x={FORK_X} y={TAPE_Y - 12} textAnchor="middle" fill={colors.MUTED} fontSize={13} opacity={inView(274)}>
              the fork
            </text>
            <text x={FORK_X - 14} y={laneY + 14} textAnchor="end" fill={colors.MUTED} fontSize={15} opacity={inView(226)}>
              a branch
            </text>
          </Fade>
          {laneShown > 0 && (
            <g>
              <rect x={FORK_X} y={laneY} width={laneShown} height={LANE_H} rx={5} fill={FORK} opacity={0.85} />
              {Array.from({ length: RUN_STEPS - 1 }, (_, j) => {
                const tx = FORK_X + HALF * (j + 1);
                if (tx > FORK_X + laneShown) return null;
                const odd = j % 2 === 0; // the ticks only the 24-step run has
                return <line key={j} x1={tx} x2={tx} y1={laneY + 3} y2={laneY + LANE_H - 3} stroke={colors.BG} strokeWidth={1.5} opacity={0.6 * (odd ? 1 - laneU : 1)} />;
              })}
              {/* the seed stops at its first violation: the last two steps never run */}
              <rect x={FORK_X + HALF * FAIL_STEP} y={laneY - 1} width={LANE_W - HALF * FAIL_STEP} height={LANE_H + 2} fill={colors.BG} opacity={0.62 * failU * act1} />
            </g>
          )}
        </Fade>

        {/* ---- beats 1 to 4: a check after every action ---- */}
        <Fade u={act1 * lanes}>
          {/* the paper's way: one mark, on the final answer */}
          <Fade u={paperU * (1 - paperOutU)}>
            <circle cx={FORK_X + LANE_W + 26} cy={LANE_Y1 + LANE_H / 2} r={12} fill={colors.PANEL} stroke={colors.MUTED} strokeWidth={2} />
            <path d={check(FORK_X + LANE_W + 25, LANE_Y1 + LANE_H / 2 + 1)} stroke={colors.MUTED} strokeWidth={2.4} fill="none" strokeLinecap="round" />
            <text x={FORK_X + LANE_W + 38} y={LANE_Y1 - 14} textAnchor="end" fill={colors.MUTED} fontSize={14}>
              the paper: one mark, on the final answer
            </text>
          </Fade>
          {/* the runner, and a mark under every step it has passed */}
          {checkU > 0 && checkU < FAIL_STEP && <circle cx={FORK_X + HALF * checkU} cy={LANE_Y1 + LANE_H / 2} r={5} fill={colors.TEXT} />}
          {Array.from({ length: RUN_STEPS }, (_, k) => {
            const i = k + 1;
            const x = stepX(i);
            const y = LANE_Y1 + MARK_DY;
            if (i < FAIL_STEP) {
              const u = seg(checkU, i - 0.6, i);
              if (u <= 0) return null;
              return <path key={i} d={check(x, y)} stroke={PASS} strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={u} />;
            }
            if (i === FAIL_STEP) {
              if (failU <= 0) return null;
              return (
                <g key={i} opacity={failU}>
                  <circle cx={x} cy={y} r={lerp(20, 12, failU)} fill={colors.PANEL} stroke={FAIL} strokeWidth={2.2} />
                  <path d={cross(x, y)} stroke={FAIL} strokeWidth={2.6} strokeLinecap="round" />
                </g>
              );
            }
            return <circle key={i} cx={x} cy={y} r={4} fill="none" stroke={colors.MUTED} strokeWidth={1.4} opacity={0.7 * failU} />;
          })}
          <Fade u={failU}>
            <text x={stepX(FAIL_STEP)} y={LANE_Y1 + 78} textAnchor="middle" fill={FAIL} fontSize={16} fontWeight={600}>
              receipt missing from orders
            </text>
            <text x={stepX(FAIL_STEP)} y={LANE_Y1 + 100} textAnchor="middle" fill={colors.MUTED} fontSize={14} fontFamily={MONO}>
              step 22 of 24
            </text>
          </Fade>
          <text x={stepX(FAIL_STEP)} y={LANE_Y1 + 128} textAnchor="middle" fill={colors.TEXT} fontSize={14} opacity={noteU}>
            checked only at the end, it might not have shown
          </text>

          {/* what runs after every action */}
          <Fade u={lblU * quiet}>
            <Chip x={430} y={316} w={254} text="checkInvariants(simulation)" mono size={14} color={FORK} />
            <text x={570} y={321} fill={colors.TEXT} fontSize={15}>
              after every action
            </text>
            <Tag x={782} y={316} built />
          </Fade>
          <Fade u={seg(chipsU, 0, 0.6) * quiet}>
            <text x={TAPE_X} y={401} fill={colors.MUTED} fontSize={14}>
              always on
            </text>
          </Fade>
          {[
            { x: 388, w: 252, text: 'every request gets an answer', kind: 'gave up · request cancelled as hung' },
            { x: 656, w: 190, text: 'no handler throws', kind: 'threw' },
            { x: 928, w: 296, text: 'no acknowledged write goes missing', kind: 'write lost' },
          ].map((c, k) => {
            const u = seg(chipsU, k, k + 1) * quiet;
            return (
              <Fade key={k} u={u}>
                <Chip x={c.x} y={396} w={c.w} text={c.text} color={PASS} />
                <text x={c.x} y={436} textAnchor="middle" fill={colors.MUTED} fontSize={13} fontFamily={MONO}>
                  {c.kind}
                </text>
              </Fade>
            );
          })}
          <Fade u={fmU * quiet}>
            <text x={TAPE_X} y={507} fill={colors.MUTED} fontSize={14}>
              the app's own
            </text>
            <MathLabel tex={'\\text{stock}+\\text{sold}=\\text{started}'} x={520} y={502} fontSize={23} anchor="middle" />
            <Chip x={850} y={502} w={216} h={30} text="simulation.config.ts" mono size={14} />
          </Fade>
        </Fade>

        {/* ---- beats 5 to 7: the proposal ---- */}
        <Fade u={lanes}>
          <Fade u={propU}>
            <Tag x={FORK_X - 62} y={262} built={false} />
            <text x={FORK_X - 14} y={298} textAnchor="end" fill={IDEA} fontSize={14}>
              compare the two worlds
            </text>
            <text x={FORK_X - 14} y={316} textAnchor="end" fill={IDEA} fontSize={14}>
              at each boundary
            </text>
            <text x={FORK_X - 14} y={346} textAnchor="end" fill={colors.MUTED} fontSize={13}>
              stock = espresso · bagel
            </text>
            <text x={TAPE_X + TAPE_W} y={TAPE_Y - 12} textAnchor="end" fill={IDEA} fontSize={13}>
              schematic: the same actions, in a serial order
            </text>
            <text x={TAPE_X + TAPE_W} y={LANE_Y2 + LANE_H + 22} textAnchor="end" fill={colors.MUTED} fontSize={13} opacity={1 - seg(pairU, 0, 0.2)}>
              seed 5, from the plan: “after step 10: the customer of r1 has a receipt that isn't in orders”
            </text>
          </Fade>
          {CARDS.map((c, j) => {
            const u = seg(cardsU, j, j + 1);
            const differs = c.k === DIFF_K;
            return (
              <g key={c.k}>
                <WorldCard x={boundaryX(c.k)} y={GOLD_CARD_Y} world={c.golden} color={GOLD} u={u} hot={differs ? GOLD : undefined} />
                <WorldCard x={boundaryX(c.k)} y={BRANCH_CARD_Y} world={c.branch} color={FORK} u={u} hot={differs ? FAIL : undefined} />
              </g>
            );
          })}
          {Array.from({ length: DIFF_K }, (_, k) => {
            const u = seg(eqU, k, k + 0.6);
            if (u <= 0) return null;
            const big = CARDS.some((c) => c.k === k);
            return (
              <text key={k} x={boundaryX(k)} y={EQ_Y + (big ? 8 : 6)} textAnchor="middle" fill={PASS} fontSize={big ? 24 : 17} fontWeight={700} opacity={u}>
                =
              </text>
            );
          })}
          <Fade u={neqU}>
            <circle cx={boundaryX(DIFF_K)} cy={EQ_Y} r={lerp(34, 21, neqU)} fill="none" stroke={FAIL} strokeWidth={2.4} />
            <text x={boundaryX(DIFF_K)} y={EQ_Y + 8} textAnchor="middle" fill={FAIL} fontSize={24} fontWeight={700}>
              ≠
            </text>
            <text x={boundaryX(DIFF_K) + 32} y={EQ_Y + 6} fill={FAIL} fontSize={15} fontWeight={600}>
              first difference
            </text>
            {/* the step that differs, on both lanes; what comes after it no longer matters */}
            <rect x={cellX} y={TAPE_Y - 3} width={STEP} height={TAPE_H + 6} rx={5} fill="none" stroke={colors.TEXT} strokeWidth={2.4} />
            <rect x={cellX} y={LANE_Y2 - 3} width={STEP} height={LANE_H + 6} rx={5} fill="none" stroke={FAIL} strokeWidth={2.4} />
            <rect x={cellX + STEP + 4} y={TAPE_Y - 1} width={TAPE_X + TAPE_W - cellX - STEP - 4} height={TAPE_H + 2} fill={colors.BG} opacity={0.6} />
            <rect x={cellX + STEP + 4} y={LANE_Y2 - 1} width={FORK_X + LANE_W - cellX - STEP - 4} height={LANE_H + 2} fill={colors.BG} opacity={0.6} />
          </Fade>

          {/* the pair: both actions leave their lanes and land side by side */}
          <Fade u={seg(pairU, 0.3, 0.8)}>
            <rect x={230} y={460} width={820} height={150} rx={14} fill={colors.PANEL} stroke={colors.MUTED} strokeWidth={1.2} />
            <text x={640} y={489} textAnchor="middle" fill={colors.TEXT} fontSize={17} fontWeight={600}>
              same state before
            </text>
            <text x={435} y={521} textAnchor="middle" fill={GOLD} fontSize={15} fontWeight={600}>
              golden took
            </text>
            <text x={845} y={521} textAnchor="middle" fill={FORK} fontSize={15} fontWeight={600}>
              branch took
            </text>
            <text x={640} y={558} textAnchor="middle" fill={colors.MUTED} fontSize={15}>
              vs
            </text>
            <text x={435} y={594} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
              the write lands before the next read · schematic
            </text>
            <text x={845} y={594} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
              a second read comes first · seed 5, from the plan
            </text>
          </Fade>
          {pairU > 0 && (
            <>
              <Chip
                x={lerp(cellX + STEP / 2, 435, seg(pairU, 0.15, 1))}
                y={lerp(TAPE_Y + TAPE_H / 2, 552, seg(pairU, 0.15, 1))}
                w={150}
                text={GOLDEN_TOOK}
                mono
                color={GOLD}
                opacity={seg(pairU, 0, 0.2)}
              />
              <Chip
                x={lerp(cellX + STEP / 2, 845, seg(pairU, 0.15, 1))}
                y={lerp(LANE_Y2 + LANE_H / 2, 552, seg(pairU, 0.15, 1))}
                w={150}
                text={TRACE[DIFF_K]}
                mono
                color={FORK}
                opacity={seg(pairU, 0, 0.2)}
              />
            </>
          )}
        </Fade>
      </Camera>

      {/* ---- beats 8 and 9: a kept failure, and what shrinking leaves of it ---- */}
      <Fade u={act3}>
        <rect x={KEPT_X} y={KEPT_Y} width={KEPT_W} height={keptH} rx={12} fill={colors.PANEL} stroke={FORK} strokeWidth={1.4} />
        <text x={KEPT_X + 20} y={KEPT_Y + 30} fill={colors.TEXT} fontSize={14} fontFamily={MONO} opacity={1 - shrunk}>
          demos/tanstack-simulation/kept/lost-receipt.json
        </text>
        <text x={KEPT_X + 20} y={KEPT_Y + 30} fill={colors.TEXT} fontSize={14} fontFamily={MONO} opacity={shrunk}>
          demos/tanstack-simulation/kept/lost-receipt.shrunk.json
        </text>
        {ROWS.map((row, i) => {
          const inU = seg(listU, i / (KEPT.length + 2), (i + 2) / (KEPT.length + 2));
          if (inU <= 0) return null;
          const y = ROW_Y0 + ROW_H * (row.survivors + row.dropped * (1 - collapse));
          const struck = row.gone ? seg(shrinkU, 0, 0.18) : 0;
          const gone = row.gone ? seg(shrinkU, 0.22, 0.45) : 0;
          if (gone >= 1) return null;
          return (
            <g key={i} opacity={inU * (1 - gone)}>
              <text x={KEPT_X + 24} y={y} fill={struck > 0 ? FAIL : colors.TEXT} fontSize={14} fontFamily={MONO}>
                {row.text}
              </text>
              {struck > 0 && <line x1={KEPT_X + 20} x2={KEPT_X + 20 + 250 * struck} y1={y - 5} y2={y - 5} stroke={FAIL} strokeWidth={1.6} />}
            </g>
          );
        })}

        <Fade u={seg(notesU, 0, 1)}>
          <Tag x={NOTE_X + 56} y={150} built />
          <Chip x={NOTE_X + 208} y={150} w={170} h={30} text="src/sim/kept.js" mono size={14} />
          <text x={NOTE_X} y={204} fill={colors.TEXT} fontSize={18} fontWeight={600}>
            a list of named actions, in git
          </text>
        </Fade>
        <Fade u={seg(notesU, 1, 2)}>
          <text x={NOTE_X} y={242} fill={colors.TEXT} fontSize={18} fontWeight={600}>
            a hash of the code and settings
          </text>
          <text x={NOTE_X} y={266} fill={colors.MUTED} fontSize={14}>
            so it can say when what it tests has changed
          </text>
        </Fade>
        <Fade u={seg(notesU, 2, 3)}>
          <text x={NOTE_X} y={308} fill={FAIL} fontSize={15} fontWeight={600}>
            and the violation: lost receipt
          </text>
          <text x={NOTE_X} y={330} fill={colors.MUTED} fontSize={13} fontFamily={MONO}>
            the customer of r2 has a receipt that isn't in orders
          </text>
        </Fade>
        <Fade u={shrinkLblU}>
          <Tag x={NOTE_X + 56} y={384} built />
          <Chip x={NOTE_X + 218} y={384} w={190} h={30} text="src/sim/shrink.js" mono size={14} />
          <text x={NOTE_X} y={424} fill={colors.MUTED} fontSize={14}>
            drop a request or an action, then run it again
          </text>
          <text x={NOTE_X} y={446} fill={colors.MUTED} fontSize={14}>
            kept only if: same kind of violation, again in a new process
          </text>
          <text x={NOTE_X} y={500} fill={colors.TEXT} fontSize={24} fontFamily={MONO} fontWeight={600} opacity={1 - shrunk}>
            6 requests
          </text>
          <text x={NOTE_X} y={500} fill={PASS} fontSize={24} fontFamily={MONO} fontWeight={600} opacity={shrunk}>
            3 requests
          </text>
          <text x={NOTE_X + 220} y={500} fill={colors.TEXT} fontSize={24} fontFamily={MONO} fontWeight={600} opacity={1 - shrunk}>
            19 actions
          </text>
          <text x={NOTE_X + 220} y={500} fill={PASS} fontSize={24} fontFamily={MONO} fontWeight={600} opacity={shrunk}>
            13 actions
          </text>
        </Fade>
        <Fade u={twoU}>
          <Chip x={NOTE_X + 212} y={542} w={424} h={40} size={15} text="sent only two requests: shortest failing case, 10 actions" color={GOLD} />
          <text x={NOTE_X + 212} y={584} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
            the plan: with 2 requests, 78 of 200 seeds fail
          </text>
        </Fade>
      </Fade>

      {/* ---- beat 10: which lines of the loop exist ---- */}
      <Fade u={seg(act3OutU, 0.6, 1)}>
        <LoopCard x={120} y={160} active={[5, 6, 7]} done={[3, 4]} reveal={loopU} glow={glowU} />
        <Fade u={seg(tagsU, 0, 1)}>
          <Tag x={726} y={270} built />
          <text x={796} y={276} fill={colors.TEXT} fontSize={18} fontWeight={600}>
            checks, kept failures, shrinking
          </text>
          <text x={796} y={302} fill={colors.MUTED} fontSize={14} fontFamily={MONO}>
            invariants.js · kept.js · shrink.js
          </text>
        </Fade>
        <Fade u={seg(tagsU, 1, 2)}>
          <Tag x={718} y={372} built={false} />
          <text x={796} y={378} fill={colors.TEXT} fontSize={18} fontWeight={600}>
            the comparison with the golden run
          </text>
          <text x={796} y={404} fill={colors.MUTED} fontSize={14}>
            leaf scores, the first difference, the pairs
          </text>
        </Fade>
      </Fade>
    </>
  );
}

export const vizScene = () => scene;

// Chapter 2 — A Browser Is Not a Prefix
//
// Source: replayio/full-stack-osx-demo@9152c0247d50b83ded187cebe6b79b98aef6d8f8,
// apps/inspector/plans/deterministic-simulation-testing.md.
//   Definition of done, "The back end, restored": "Module state, Durable Object fields, SQL and KV storage, alarms,
//     timers and requests in flight, all as they were".
//   Definition of done, "The front end, restored": "DOM, JS heap, React state, router, timers and pending fetches as
//     they were".
//   The browser, "How close two runs get": "Two plain live runs of the demo's journey gave the same DOM on every page
//     that got a paint in both, once IDs, ports and hashes were masked. A brief in-between page got painted in some
//     runs and not others".
//   What the seeds found, "Determinism": "Without seeding crypto.randomUUID, the order of events stays the same and
//     the response bytes differ".
//   The event names over the byte strips are request r0's lines in the plan's seed 5 trace.
// Beats 4, 7, 8, 9 and 10 are the book's own reasoning and its proposal, not findings of the repo, so they carry no
// "in the repo" tag. The forty-step run, the drift curve and the byte cells are schematic and say so on screen.
//
// Beat sheet. One machine: an agent's run through a web app, drawn as a row of forty steps with a playhead, and the
// running program that sits under the playhead.
//  1. Chapter 1's prefix branches three ways at once ("text: branching is free"). Under it a row of forty steps
//     draws on and a playhead walks to step 25.
//  2. Push in. Under the playhead the server's state lands chip by chip.
//  3. Then the browser's state, in a second column.
//  4. The state clears. To branch at step 25 the playhead rewinds to step 1 and replays 24 steps, three times, one
//     bar per trip, while a counter climbs to 72. Each trip buys one branch.
//  5. The branches clear. A second run is laid under the first: it starts on the same point and ends beside it.
//     A card states what the project measured when it compared two live runs.
//  6. Two response byte strips: the events above them are in the same order, twelve cells differ and are ringed.
//  7. Pull back. The run finishes and the reward lands only on step 40; a dashed arc marks the reset; the three
//     problems land one at a time.
//  8. The stage quiets to a whisper. One line: a state you can return to, exactly, cheaply, as often as you like.
//  9. The row becomes a gold tape, the golden run, and start markers pop along it.
// 10. The tape rises, the loop card types in line by line, and its first working line, restore G[frontier], glows.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, colors, ease, mulberry32 } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { Chip, FAIL, FORK, Fade, GOLD, GoldenTape, Heading, LOOP_W, LoopCard, MONO, PASS, Tag, clamp01, lerp, narrator, seg } from './kit';

// ---- the run: forty steps of an agent in a web app (schematic) ---------------------------------------------
const STEPS = 40;
const X0 = 120;
const ROW_W = 1040;
const PITCH = ROW_W / (STEPS - 1);
const ROW_Y = 300;
/** stage x of step i (1-based; fractional steps are fine, the playhead rides between them) */
const stepX = (i: number) => X0 + (i - 1) * PITCH;
const BR = 25; // the step the agent wants to branch at
const BR_X = stepX(BR);
const DIM = 0.13; // "a whisper": under the 0.15 line

// ---- chapter 1's prefix, branching for free (beat 1) ---------------------------------------------------------
const ECHO_Y = 158;
const ECHO_NEXT_Y = [124, 158, 192];

// ---- the running program under the playhead (beats 2, 3): the plan's two "restored" rows --------------------
const SERVER = ['module state', 'Durable Object fields', 'SQL and KV storage', 'alarms and timers', 'requests in flight'];
const BROWSER = ['DOM', 'JS heap', 'React state', 'router', 'timers', 'pending fetches'];
const COL_SERVER = 630;
const COL_BROWSER = 890;
const STATE_W = 236;
const stateY = (i: number) => 396 + i * 36;

// ---- three branches, three replays (beat 4) -----------------------------------------------------------------
const BAR_Y = [324, 340, 356];
const BRANCH_END = [410, 456, 502].map((y) => ({ x: stepX(33), y }));
const BRANCH_NAME = ['action B', 'action C', 'action D'];
// Inside one replay: rewind, replay 24 steps, then the branch leaves.
const REWIND = 0.12;
const REPLAYED = 0.8;

// ---- drift: a second run of the same 24 steps (beat 5, schematic) ---------------------------------------------
const rand = mulberry32(23);
const DRIFT_MAX = 40;
const DRIFT: number[] = Array.from({ length: BR }, (_, k) => {
  const f = k / (BR - 1);
  const wobble = k === BR - 1 ? 0 : (rand() - 0.5) * 6 * f;
  return DRIFT_MAX * Math.pow(f, 1.6) + wobble;
});

// ---- two responses, byte by byte (beat 6, schematic cells) -----------------------------------------------------
const NB = 36;
const BYTE = 14;
const BYTE_PITCH = 17;
const BYTE_X = 334;
const BYTE_W = (NB - 1) * BYTE_PITCH + BYTE;
const BYTE_A_Y = 474;
const BYTE_B_Y = 508;
const DIFF0 = 10; // the cells that hold the order id
const DIFF1 = 21;
const BYTES_A: number[] = Array.from({ length: NB }, () => rand());
const BYTES_B: number[] = BYTES_A.map((v, i) => (i >= DIFF0 && i <= DIFF1 ? (v + 0.3 + 0.4 * rand()) % 1 : v));
const EVENTS = ['deliver r0', 'GET espresso', 'PUT espresso', 'PUT orders', 'response r0'];
const EVENT_W = 116;
const EVENT_PITCH = 124;

// ---- beats 7 to 10 ----------------------------------------------------------------------------------------------
const PROBLEMS = ['1 · reward only at the end', '2 · a reset costs the whole run', '3 · the reset drifts'];
const PROBLEM_X = [290, 640, 990];
const NEEDS = [
  { text: 'exactly', x: 395, w: 150 },
  { text: 'cheaply', x: 565, w: 150 },
  { text: 'as many times as you like', x: 805, w: 290 },
];
const STARTS = [3, 8, 13, 18, 23, 28, 33, 38]; // steps that get a start marker
const TAPE_Y0 = ROW_Y; // the tape draws on where the row was...
const TAPE_Y1 = 160; // ...then rises to make room for the loop card
const LOOP_SCALE = 1.1; // the card is drawn a little larger here, where it is the whole frame
const LOOP_X = 640 - (LOOP_W * LOOP_SCALE) / 2;
const LOOP_Y = 240;

export function buildScene() {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const headU = tl.channel('headU', 0);
  const echoU = tl.channel('echoU', 0); // chapter 1's prefix
  const echoForkU = tl.channel('echoForkU', 0); // ...branches three ways
  const echoOutU = tl.channel('echoOutU', 0);
  const rowU = tl.channel('rowU', 0); // the forty steps draw on
  const numU = tl.channel('numU', 0); // the "1" and "40" under the row's ends
  const walkU = tl.channel('walkU', 0); // the playhead walks to step 25
  const panelU = tl.channel('panelU', 0); // bracket and column headings
  const serverU = tl.channel('serverU', 0); // 0..5: server chips land
  const browserU = tl.channel('browserU', 0); // 0..6: browser chips land
  const panelOutU = tl.channel('panelOutU', 0);
  const markerU = tl.channel('markerU', 0); // "try a different action here" and the counter
  const replayU = tl.channel('replayU', 0); // 0..3: three rewinds, three replays, three branches
  const branchOutU = tl.channel('branchOutU', 0);
  const driftU = tl.channel('driftU', 0); // the second run draws on
  const cardU = tl.channel('cardU', 0); // 0..2: the card, then its second line
  const cardOutU = tl.channel('cardOutU', 0);
  const topDimU = tl.channel('topDimU', 0); // the row steps back for the byte strips
  const stripsU = tl.channel('stripsU', 0); // 0..4: run A, run B and ring, events, verdict
  const stripsOutU = tl.channel('stripsOutU', 0);
  const runEndU = tl.channel('runEndU', 0); // the run finishes: step 25 to step 40
  const rewardU = tl.channel('rewardU', 0);
  const probU = tl.channel('probU', 0); // 0..3: the three problems
  const probOutU = tl.channel('probOutU', 0);
  const quietU = tl.channel('quietU', 0); // everything steps back
  const needsU = tl.channel('needsU', 0); // 0..4: the line, then three words
  const needsOutU = tl.channel('needsOutU', 0);
  const tapeU = tl.channel('tapeU', 0); // the golden tape draws on over the row
  const tapeLabelU = tl.channel('tapeLabelU', 0);
  const startsU = tl.channel('startsU', 0); // start markers pop along the tape
  const tapeUpU = tl.channel('tapeUpU', 0); // the tape rises
  const loopU = tl.channel('loopU', 0); // the loop card types in
  const glowU = tl.channel('glowU', 0); // line 3 lights

  const n = narrator(tl);

  // BEAT 1: text branches for free; an agent's run does not start that way
  const c1 = n.line("Now give the same idea to an agent that clicks through a web app. Its place in the tree is no longer a piece of text. It's a running program.");
  tl.tween(headU, 1, { at: c1 + 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(echoU, 1, { at: c1 + 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(echoForkU, 1, { at: c1 + 1.1, dur: 0.8, ease: ease.enter });
  tl.tween(rowU, 1, { at: c1 + 2.4, dur: 1.6, ease: ease.draw });
  tl.tween(numU, 1, { at: c1 + 3.6, dur: 0.6, ease: ease.enter });
  tl.tween(walkU, 1, { at: c1 + 4.0, dur: 5.6, ease: ease.move });

  // BEAT 2: the server half of that program
  const c2 = n.line('On the server, that means module state, the fields of a Durable Object, its storage, its alarms and timers, and every request still in flight.');
  tl.tween(echoOutU, 1, { at: c2, dur: 0.6, ease: ease.move });
  tl.tween(numU, 0, { at: c2, dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: 680, y: 405, k: 1.1 }, { at: c2 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(panelU, 1, { at: c2 + 0.7, dur: 0.7, ease: ease.enter });
  tl.tween(serverU, 5, { at: c2 + 1.6, dur: 6.6, ease: ease.linear });

  // BEAT 3: the browser half
  const c3 = n.line("In the browser, it's the page's elements, the memory behind them, React state, the router, more timers, and fetches that haven't come back yet.");
  tl.tween(browserU, 6, { at: c3 + 1.2, dur: 7.0, ease: ease.linear });

  // BEAT 4: every branch replays the road behind it
  const c4 = n.line('So to try a different action at step twenty-five, an ordinary harness starts over and plays the first twenty-four steps again. Every branch pays for the whole road behind it.');
  tl.tween(panelOutU, 1, { at: c4 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cam, { x: 640, y: 385, k: 1.12 }, { at: c4 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(markerU, 1, { at: c4 + 1.0, dur: 0.6, ease: ease.pop });
  tl.tween(replayU, 1, { at: c4 + 2.6, dur: 4.0, ease: ease.linear });
  tl.tween(replayU, 2, { at: c4 + 6.8, dur: 2.4, ease: ease.linear });
  tl.tween(replayU, 3, { at: c4 + 9.4, dur: 2.4, ease: ease.linear });

  // BEAT 5: and the replay does not land where the first run did
  const c5 = n.line("And the second trip doesn't land in the same place. In this project's own demo, two live runs of one journey only matched once identifiers, ports and hashes were masked, and one in-between page was painted in some runs and not in others.");
  tl.tween(branchOutU, 1, { at: c5 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cam, { x: 660, y: 385, k: 1.15 }, { at: c5 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(driftU, 1, { at: c5 + 0.9, dur: 3.4, ease: ease.linear });
  tl.tween(cardU, 1, { at: c5 + 5.2, dur: 0.7, ease: ease.enter });
  tl.tween(cardU, 2, { at: c5 + 11.6, dur: 0.7, ease: ease.enter });

  // BEAT 6: one unseeded random id is enough
  const c6 = n.line('Even one random order number changes the bytes that come back. Without a seed for it, the events kept their order and the responses still differed.');
  tl.tween(cardOutU, 1, { at: c6 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(topDimU, 1, { at: c6 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cam, { x: 640, y: 440, k: 1.15 }, { at: c6 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(stripsU, 1, { at: c6 + 0.9, dur: 0.8, ease: ease.enter });
  tl.tween(stripsU, 2, { at: c6 + 2.4, dur: 1.2, ease: ease.move });
  tl.tween(stripsU, 3, { at: c6 + 6.2, dur: 0.7, ease: ease.enter });
  tl.tween(stripsU, 4, { at: c6 + 8.2, dur: 0.7, ease: ease.enter });

  // BEAT 7: three problems at once
  const c7 = n.line("That's three problems at once. The reward only arrives at the end, getting back to the middle costs the whole run, and the middle you get back to isn't the one you left.");
  tl.tween(stripsOutU, 1, { at: c7 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(topDimU, 0, { at: c7 + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: c7 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(numU, 1, { at: c7 + 1.0, dur: 0.6, ease: ease.enter });
  tl.tween(runEndU, 1, { at: c7 + 2.0, dur: 1.6, ease: ease.move });
  tl.tween(rewardU, 1, { at: c7 + 3.5, dur: 0.5, ease: ease.pop });
  tl.tween(probU, 1, { at: c7 + 2.8, dur: 0.5, ease: ease.pop });
  tl.tween(probU, 2, { at: c7 + 6.4, dur: 0.5, ease: ease.pop });
  tl.tween(probU, 3, { at: c7 + 10.0, dur: 0.5, ease: ease.pop });

  // BEAT 8: what tree search needs instead
  const c8 = n.line('Tree search needs the opposite. It needs a state you can return to exactly, and cheaply, as many times as you like.');
  tl.tween(probOutU, 1, { at: c8 + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(quietU, 1, { at: c8 + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(needsU, 1, { at: c8 + 0.7, dur: 0.7, ease: ease.enter });
  tl.tween(needsU, 2, { at: c8 + 4.4, dur: 0.5, ease: ease.pop });
  tl.tween(needsU, 3, { at: c8 + 5.6, dur: 0.5, ease: ease.pop });
  tl.tween(needsU, 4, { at: c8 + 6.6, dur: 0.5, ease: ease.pop });

  // BEAT 9: the golden run
  const c9 = n.line("This book's answer starts from one good recording of the app doing the task. Call it the golden run. Every moment inside it becomes a place the search can start from.");
  tl.tween(needsOutU, 1, { at: c9 + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(tapeU, 1, { at: c9 + 0.9, dur: 1.6, ease: ease.draw });
  tl.tween(tapeLabelU, 1, { at: c9 + 5.0, dur: 0.7, ease: ease.enter });
  tl.tween(startsU, 1, { at: c9 + 8.0, dur: 2.8, ease: ease.linear });

  // BEAT 10: the loop, and its first line
  const c10 = n.line("Here is the loop the remaining chapters build, one line at a time. It's a proposal, built on parts that already run. First, restoring a moment.", 0.6);
  tl.tween(tapeUpU, 1, { at: c10 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(loopU, 1, { at: c10 + 1.4, dur: 3.8, ease: ease.linear });
  tl.tween(glowU, 1, { at: c10 + 8.2, dur: 0.8, ease: ease.enter });
  tl.hold(n.now, 0.8);

  return {
    tl, cam, headU, echoU, echoForkU, echoOutU, rowU, numU, walkU, panelU, serverU, browserU, panelOutU, markerU, replayU,
    branchOutU, driftU, cardU, cardOutU, topDimU, stripsU, stripsOutU, runEndU, rewardU, probU, probOutU, quietU, needsU,
    needsOutU, tapeU, tapeLabelU, startsU, tapeUpU, loopU, glowU,
  };
}

const scene = buildScene();

/** A path drawn on from its start by `u` (0..1), without measuring it. */
function drawn(u: number) {
  return { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - clamp01(u) };
}

export function Render({ s }: { s: SceneState }) {
  const headU = s.get(scene.headU);
  const echoU = s.get(scene.echoU);
  const echoForkU = s.get(scene.echoForkU);
  const echoOutU = s.get(scene.echoOutU);
  const rowU = s.get(scene.rowU);
  const numU = s.get(scene.numU);
  const walkU = s.get(scene.walkU);
  const panelU = s.get(scene.panelU);
  const serverU = s.get(scene.serverU);
  const browserU = s.get(scene.browserU);
  const panelOutU = s.get(scene.panelOutU);
  const markerU = s.get(scene.markerU);
  const replayU = s.get(scene.replayU);
  const branchOutU = s.get(scene.branchOutU);
  const driftU = s.get(scene.driftU);
  const cardU = s.get(scene.cardU);
  const cardOutU = s.get(scene.cardOutU);
  const topDimU = s.get(scene.topDimU);
  const stripsU = s.get(scene.stripsU);
  const stripsOutU = s.get(scene.stripsOutU);
  const runEndU = s.get(scene.runEndU);
  const rewardU = s.get(scene.rewardU);
  const probU = s.get(scene.probU);
  const probOutU = s.get(scene.probOutU);
  const quietU = s.get(scene.quietU);
  const needsU = s.get(scene.needsU);
  const needsOutU = s.get(scene.needsOutU);
  const tapeU = s.get(scene.tapeU);
  const tapeLabelU = s.get(scene.tapeLabelU);
  const startsU = s.get(scene.startsU);
  const tapeUpU = s.get(scene.tapeUpU);
  const loopU = s.get(scene.loopU);
  const glowU = s.get(scene.glowU);

  // The row is the persistent object: it dims for the byte strips and the quiet beat, and gives way to the tape.
  const rowDim = lerp(1, DIM, Math.max(topDimU, quietU));
  const rowOpacity = rowU > 0 ? rowDim * (1 - seg(tapeU, 0, 0.6)) : 0;

  // The playhead: walks to step 25, then rewinds and replays once per branch.
  const trip = Math.min(2, Math.floor(replayU)); // which branch is being paid for
  const tripU = clamp01(replayU - trip);
  const local = [0, 1, 2].map((k) => clamp01(replayU - k));
  let headStep = lerp(1, BR, walkU);
  if (replayU > 0) {
    const from = trip === 0 ? BR : BR - 1;
    headStep = tripU < REWIND ? lerp(from, 1, seg(tripU, 0, REWIND)) : lerp(1, BR - 1, seg(tripU, REWIND, REPLAYED));
  }
  const headX = stepX(headStep);
  const replayed = local.reduce((sum, u) => sum + Math.round((BR - 1) * seg(u, REWIND, REPLAYED)), 0);
  const runEnd = replayU > 0 || walkU >= 1 ? lerp(BR, STEPS, runEndU) : lerp(1, BR, walkU);

  // The second run, drawn on step by step.
  const driftAt = driftU * (BR - 1);
  const driftFull = Math.floor(driftAt);
  let driftD = `M ${stepX(1)} ${ROW_Y + DRIFT[0]}`;
  for (let k = 1; k <= driftFull && k < BR; k++) driftD += ` L ${stepX(k + 1)} ${ROW_Y + DRIFT[k]}`;
  if (driftFull < BR - 1) {
    const f = driftAt - driftFull;
    driftD += ` L ${stepX(driftFull + 1 + f)} ${ROW_Y + lerp(DRIFT[driftFull], DRIFT[driftFull + 1], f)}`;
  }

  const tapeY = lerp(TAPE_Y0, TAPE_Y1, tapeUpU);
  const stripsOpacity = seg(stripsU, 0, 1) * (1 - stripsOutU);

  return (
    <>
      <rect width={1280} height={720} fill={colors.BG} />
      <Heading title="A browser is not a prefix" sub="state lists: plans/deterministic-simulation-testing.md · the forty-step run is schematic" opacity={headU} />

      <Camera {...s.get(scene.cam)}>
        {/* ---- chapter 1's prefix, branching for free ---- */}
        <Fade u={echoU * (1 - echoOutU)}>
          <Chip x={205} y={ECHO_Y} w={130} text="the question" color={GOLD} />
          <text x={280} y={ECHO_Y + 6} textAnchor="middle" fill={colors.MUTED} fontSize={18}>
            +
          </text>
          <Chip x={336} y={ECHO_Y} w={92} text="step 1" color={GOLD} />
          <text x={392} y={ECHO_Y + 6} textAnchor="middle" fill={colors.MUTED} fontSize={18}>
            +
          </text>
          <Chip x={448} y={ECHO_Y} w={92} text="step 2" color={GOLD} />
          {ECHO_NEXT_Y.map((y, k) => (
            <g key={k} opacity={seg(echoForkU, k * 0.15, 0.6 + k * 0.15)}>
              <path d={`M 494 ${ECHO_Y} C 524 ${ECHO_Y}, 524 ${y}, 554 ${y}`} fill="none" stroke={GOLD} strokeWidth={2} />
              <Chip x={600} y={y} w={92} h={26} size={13} text={`step 3${['a', 'b', 'c'][k]}`} color={GOLD} />
            </g>
          ))}
          <g opacity={seg(echoForkU, 0.5, 1)}>
            <text x={672} y={152} fill={GOLD} fontSize={17} fontWeight={600}>
              text: branching is free
            </text>
            <text x={672} y={176} fill={colors.MUTED} fontSize={14}>
              send the prefix again, pick a different next step
            </text>
          </g>
        </Fade>

        {/* ---- the run: forty steps and a playhead ---- */}
        <Fade u={rowOpacity}>
          <line x1={stepX(1)} y1={ROW_Y} x2={lerp(stepX(1), stepX(STEPS), rowU)} y2={ROW_Y} stroke={colors.MUTED} strokeWidth={1.5} opacity={0.6} />
          {Array.from({ length: STEPS }, (_, k) => {
            const u = seg(rowU, k / (STEPS + 6), (k + 6) / (STEPS + 6));
            if (u <= 0) return null;
            return <circle key={k} cx={stepX(k + 1)} cy={ROW_Y} r={3.5} fill={colors.MUTED} opacity={u} />;
          })}
          {/* the agent's own run */}
          {rowU >= 1 && <line x1={stepX(1)} y1={ROW_Y} x2={stepX(runEnd)} y2={ROW_Y} stroke={FORK} strokeWidth={4} strokeLinecap="round" />}
          <g opacity={numU}>
            <text x={stepX(1)} y={ROW_Y - 14} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
              1
            </text>
            <text x={stepX(STEPS)} y={ROW_Y - 14} textAnchor="middle" fill={colors.MUTED} fontSize={13}>
              40
            </text>
          </g>
          <text x={X0} y={ROW_Y + 44} fill={colors.MUTED} fontSize={14} opacity={seg(rowU, 0.6, 1) * (1 - echoOutU)}>
            an agent's run through a web app: forty steps (schematic)
          </text>
          {/* step 25: where the agent is, and where it wants to branch */}
          <g opacity={seg(walkU, 0.92, 1)}>
            <rect x={BR_X - 6} y={ROW_Y - 6} width={12} height={12} fill={FORK} transform={`rotate(45 ${BR_X} ${ROW_Y})`} />
            <text x={BR_X} y={ROW_Y - 34} textAnchor="middle" fill={colors.TEXT} fontSize={14} fontWeight={600}>
              step 25
            </text>
          </g>
          {/* the playhead */}
          <g opacity={seg(rowU, 0.9, 1) * (1 - branchOutU)}>
            <line x1={headX} y1={ROW_Y - 22} x2={headX} y2={ROW_Y + 22} stroke={colors.TEXT} strokeWidth={2.5} strokeLinecap="round" />
            <path d={`M ${headX - 7} ${ROW_Y - 28} L ${headX + 7} ${ROW_Y - 28} L ${headX} ${ROW_Y - 19} Z`} fill={colors.TEXT} />
          </g>
          {/* the reset, named again in beat 7 */}
          <g opacity={seg(probU, 1, 2) * 0.85}>
            <path
              d={`M ${BR_X - 10} ${ROW_Y - 52} C ${BR_X - 160} ${ROW_Y - 112}, ${stepX(1) + 170} ${ROW_Y - 112}, ${stepX(1) + 6} ${ROW_Y - 34}`}
              fill="none"
              stroke={FAIL}
              strokeWidth={2}
              strokeDasharray="6 6"
            />
            <path d={`M ${stepX(1) + 6} ${ROW_Y - 34} l 16 -4 M ${stepX(1) + 6} ${ROW_Y - 34} l 4 -16`} fill="none" stroke={FAIL} strokeWidth={2} strokeLinecap="round" />
            <text x={(BR_X + stepX(1)) / 2} y={ROW_Y - 104} textAnchor="middle" fill={FAIL} fontSize={14}>
              start over, replay 24 steps
            </text>
          </g>
          {/* the reward, only on the last step */}
          <g opacity={rewardU}>
            <circle cx={stepX(STEPS)} cy={ROW_Y} r={10} fill={PASS} />
            <path d={`M ${stepX(STEPS) - 5} ${ROW_Y} l 4 4 l 7 -8`} fill="none" stroke={colors.BG} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            <text x={stepX(STEPS) + 12} y={ROW_Y + 36} textAnchor="end" fill={PASS} fontSize={14}>
              the reward: one mark, here
            </text>
          </g>
        </Fade>

        {/* ---- the running program under the playhead ---- */}
        <Fade u={panelU * (1 - panelOutU)}>
          <path d={`M ${BR_X} ${ROW_Y + 26} V 344 M 512 344 H 1008`} fill="none" stroke={colors.MUTED} strokeWidth={1.5} />
          <text x={512} y={334} fill={colors.MUTED} fontSize={14}>
            its place in the tree at step 25
          </text>
          <text x={COL_SERVER} y={372} textAnchor="middle" fill={colors.TEXT} fontSize={15} fontWeight={600}>
            server · workerd
          </text>
          <text x={COL_BROWSER} y={372} textAnchor="middle" fill={colors.TEXT} fontSize={15} fontWeight={600} opacity={seg(browserU, 0, 0.4)}>
            browser · the page
          </text>
          {SERVER.map((text, i) => (
            <Chip key={text} x={COL_SERVER} y={stateY(i)} w={STATE_W} h={30} size={14} text={text} color={FORK} opacity={seg(serverU, i, i + 0.5)} />
          ))}
          {BROWSER.map((text, i) => (
            <Chip key={text} x={COL_BROWSER} y={stateY(i)} w={STATE_W} h={30} size={14} text={text} color={FORK} opacity={seg(browserU, i, i + 0.5)} />
          ))}
        </Fade>

        {/* ---- three branches, three replays ---- */}
        <Fade u={markerU * (1 - branchOutU)}>
          <text x={BR_X} y={ROW_Y - 56} textAnchor="middle" fill={FORK} fontSize={14}>
            try a different action here
          </text>
          <text x={X0} y={ROW_Y - 44} fill={FAIL} fontSize={16} fontFamily={MONO} fontWeight={600}>
            replayed before branching: {replayed} steps
          </text>
          {local.map((u, k) => {
            if (u <= REWIND) return null;
            const reach = lerp(1, BR - 1, seg(u, REWIND, REPLAYED));
            const grow = seg(u, REPLAYED, 1);
            const end = BRANCH_END[k];
            const x0 = stepX(BR - 1);
            const y0 = BAR_Y[k];
            return (
              <g key={k}>
                <line x1={stepX(1)} y1={y0} x2={stepX(reach)} y2={y0} stroke={FORK} strokeWidth={4} strokeLinecap="round" opacity={0.55} />
                {grow > 0 && (
                  <path
                    d={`M ${x0} ${y0} C ${x0 + 80} ${y0}, ${end.x - 100} ${end.y}, ${end.x} ${end.y}`}
                    fill="none"
                    stroke={FORK}
                    strokeWidth={3}
                    strokeLinecap="round"
                    {...drawn(grow)}
                  />
                )}
                <Chip x={end.x + 50} y={end.y} w={84} h={26} size={13} text={BRANCH_NAME[k]} color={FORK} opacity={seg(grow, 0.8, 1)} />
              </g>
            );
          })}
        </Fade>

        {/* ---- drift: the same 24 steps, a different place ---- */}
        <Fade u={driftU > 0 ? rowOpacity : 0}>
          <path d={driftD} fill="none" stroke={FORK} strokeWidth={2.5} strokeDasharray="5 4" strokeLinecap="round" opacity={0.85} />
          <g opacity={seg(driftU, 0.95, 1)}>
            <circle cx={BR_X} cy={ROW_Y + DRIFT_MAX} r={7} fill={colors.BG} stroke={FORK} strokeWidth={2.5} />
            <text x={BR_X + 24} y={ROW_Y + DRIFT_MAX / 2 + 5} fill={FAIL} fontSize={17} fontWeight={700}>
              ≠
            </text>
            <text x={BR_X + 46} y={ROW_Y + DRIFT_MAX / 2 + 5} fill={colors.TEXT} fontSize={14} opacity={1 - seg(probU, 0, 0.5)}>
              the same 24 steps, a different place (schematic)
            </text>
          </g>
        </Fade>

        {/* ---- what the project measured when it compared two live runs ---- */}
        <Fade u={seg(cardU, 0, 1) * (1 - cardOutU)}>
          <rect x={280} y={402} width={720} height={112} rx={12} fill={colors.PANEL} stroke={colors.MUTED} strokeWidth={1.2} />
          <text x={302} y={428} fill={colors.MUTED} fontSize={13}>
            comparing two live runs of the demo's journey
          </text>
          <Tag x={924} y={424} built />
          <text x={302} y={460} fill={colors.TEXT} fontSize={16}>
            they matched only once ids, ports and hashes were masked
          </text>
          <text x={302} y={492} fill={colors.TEXT} fontSize={16} opacity={seg(cardU, 1, 2)}>
            a brief in-between page was painted in some runs, not in others
          </text>
        </Fade>

        {/* ---- two responses, byte by byte ---- */}
        <Fade u={stripsOpacity}>
          <text x={BYTE_X} y={404} fill={colors.TEXT} fontSize={15} fontFamily={MONO}>
            crypto.randomUUID() with no seed
          </text>
          <Tag x={BYTE_X + BYTE_W - 56} y={399} built />
          {/* the events: same order in both runs */}
          <g opacity={seg(stripsU, 2, 3)}>
            <text x={BYTE_X - 14} y={443} textAnchor="end" fill={colors.MUTED} fontSize={14}>
              events
            </text>
            {EVENTS.map((text, i) => (
              <Chip key={text} x={BYTE_X + EVENT_W / 2 + i * EVENT_PITCH} y={438} w={EVENT_W} h={28} size={13} mono text={text} color={PASS} />
            ))}
            <text x={BYTE_X + BYTE_W + 14} y={443} fill={PASS} fontSize={14}>
              same order
            </text>
          </g>
          {/* run A */}
          <text x={BYTE_X - 14} y={BYTE_A_Y + 12} textAnchor="end" fill={colors.MUTED} fontSize={14}>
            run A
          </text>
          {BYTES_A.map((v, i) => (
            <rect key={i} x={BYTE_X + i * BYTE_PITCH} y={BYTE_A_Y} width={BYTE} height={BYTE} rx={3} fill={colors.heat(0.25 + 0.6 * v)} />
          ))}
          {/* run B: the cells that hold the order id come out different */}
          <g opacity={seg(stripsU, 1, 1.5)}>
            <text x={BYTE_X - 14} y={BYTE_B_Y + 12} textAnchor="end" fill={colors.MUTED} fontSize={14}>
              run B
            </text>
            {BYTES_B.map((v, i) => {
              const differs = i >= DIFF0 && i <= DIFF1;
              return (
                <rect
                  key={i}
                  x={BYTE_X + i * BYTE_PITCH}
                  y={BYTE_B_Y}
                  width={BYTE}
                  height={BYTE}
                  rx={3}
                  fill={differs ? FAIL : colors.heat(0.25 + 0.6 * v)}
                  opacity={differs ? 0.45 + 0.55 * v : 1}
                />
              );
            })}
          </g>
          <g opacity={seg(stripsU, 1.5, 2)}>
            {[BYTE_A_Y, BYTE_B_Y].map((y) => (
              <rect
                key={y}
                x={BYTE_X + DIFF0 * BYTE_PITCH - 4}
                y={y - 4}
                width={(DIFF1 - DIFF0) * BYTE_PITCH + BYTE + 8}
                height={BYTE + 8}
                rx={5}
                fill="none"
                stroke={FAIL}
                strokeWidth={2}
              />
            ))}
            <text x={BYTE_X + ((DIFF0 + DIFF1) / 2) * BYTE_PITCH + BYTE / 2} y={BYTE_B_Y + 38} textAnchor="middle" fill={FAIL} fontSize={13}>
              the order id (cells are schematic bytes)
            </text>
            <text x={BYTE_X + BYTE_W + 14} y={BYTE_B_Y + 12} fill={FAIL} fontSize={14}>
              bytes differ
            </text>
          </g>
          <text x={BYTE_X + BYTE_W / 2} y={574} textAnchor="middle" fill={colors.TEXT} fontSize={16} opacity={seg(stripsU, 3, 4)}>
            the events kept their order · the responses still differed
          </text>
        </Fade>

        {/* ---- three problems ---- */}
        <Fade u={1 - probOutU}>
          {PROBLEMS.map((text, k) => (
            <Chip key={text} x={PROBLEM_X[k]} y={440} w={320} h={50} size={17} weight={600} text={text} color={FAIL} opacity={seg(probU, k, k + 1)} />
          ))}
        </Fade>

        {/* ---- what tree search needs instead ---- */}
        <Fade u={seg(needsU, 0, 1) * (1 - needsOutU)}>
          <text x={640} y={418} textAnchor="middle" fill={colors.MUTED} fontSize={16}>
            tree search needs the opposite
          </text>
          <text x={640} y={464} textAnchor="middle" fill={colors.TEXT} fontSize={28} fontWeight={700}>
            a state you can return to
          </text>
          {NEEDS.map((need, k) => (
            <Chip key={need.text} x={need.x} y={526} w={need.w} h={42} size={17} weight={600} text={need.text} color={GOLD} textColor={GOLD} opacity={seg(needsU, k + 1, k + 2)} />
          ))}
        </Fade>

        {/* ---- the golden run ---- */}
        <GoldenTape x={X0} y={tapeY - 11} w={ROW_W} h={22} ticks={STEPS - 1} reveal={tapeU} />
        <text x={640} y={tapeY - 28} textAnchor="middle" fill={GOLD} fontSize={18} fontWeight={700} opacity={tapeLabelU}>
          the golden run: one recording of the task done right
        </text>
        {STARTS.map((step, k) => {
          const u = seg(startsU, k / (STARTS.length + 2), (k + 2) / (STARTS.length + 2));
          if (u <= 0) return null;
          const x = stepX(step);
          return (
            <g key={step} opacity={u}>
              <line x1={x} y1={tapeY + 11} x2={x} y2={tapeY + 22} stroke={FORK} strokeWidth={2} />
              <circle cx={x} cy={tapeY + 27} r={5} fill={FORK} />
            </g>
          );
        })}
        <text x={640} y={tapeY + 58} textAnchor="middle" fill={colors.TEXT} fontSize={16} opacity={seg(startsU, 0.75, 1)}>
          every moment inside it is a place the search can start from
        </text>
        {/* the loop's first working line points at the tape's last step */}
        <g opacity={glowU}>
          <rect x={stepX(STEPS) - PITCH + 1} y={tapeY - 15} width={PITCH + 3} height={30} rx={6} fill="none" stroke={colors.TEXT} strokeWidth={2.5} />
          <text x={stepX(STEPS) + 2} y={tapeY + 50} textAnchor="end" fill={GOLD} fontSize={14} fontFamily={MONO}>
            G[frontier]
          </text>
        </g>

        {/* ---- the loop the rest of the book builds ---- */}
        <g transform={`translate(${LOOP_X} ${LOOP_Y}) scale(${LOOP_SCALE})`}>
          <LoopCard x={0} y={0} active={[3]} glow={glowU} reveal={loopU} opacity={seg(loopU, 0, 0.06)} />
        </g>
      </Camera>
    </>
  );
}

export const vizScene = () => scene;

// Chapter 3 — Fork at Any Step
//
// Source: replayio/full-stack-osx-demo@9152c0247d50b83ded187cebe6b79b98aef6d8f8,
// apps/inspector/plans/deterministic-simulation-testing.md. Every number on screen is from that plan:
//   "Definition of done": `demos/full-stack-fork`, a TanStack Start shop whose orders are in a Durable Object,
//       recorded on both sides. Spike: 348 of 348 forks on a worker; 5 of 5 identical on both sides.
//   "Verdict": the table of four moments (orders so far 0 to 3): both forked in 101, 101, 122, 102 ms; receipts
//       b05c9e3f… $3.50, 14158ec9… $3.50, 8e875cf9… $3.15 loyal, 3b38ea82… $3.50 with 3 left. "The first three receipts
//       are the ones the real session got ... down to the crypto.randomUUID. The fourth order never happened in the
//       recording."
//   "Forks": "A fork used to be a paused process. You could read it ... but it never went back to running."
//   "What it took": a `runDiverged` manifest; `recording/DivergedWorld.inc`, "an OS for forks" (files, sockets, clocks,
//       randomness); every clock "moves only when told (advanceNs)"; getentropy, arc4random_buf and
//       CCRandomGenerateBytes "come from a seed".
//   "What a fork of a worker does": a fork at every 5th step of `forks/site/app-serve.js` (1,744 steps), 348 forks,
//       each sent a real HTTP request, 348 answered; a fork and a request took a median of 11 ms; "300 ms later its
//       clock had moved 0 ms"; parent footprint 333 MB, fork 17 MB.
//   "What a fork of a page does": parent 775 MB, fork 28 MB; five times over, in new processes, the same bytes.
//
// Beat sheet. One machine: the golden tape, two lanes on one shared timeline, and the forks that peel off it.
//  1. Two gold lanes draw on (page, server). Context chips name the demo; four markers count the orders so far.
//  2. A playhead slides to a moment. A grey box appears under it: a paused process you can read and never run.
//  3. An "OS for forks" card hands the box four things, one by one: files, sockets, clocks, randomness. It turns blue.
//  4. The playhead picks any step. One cut crosses both lanes; two blue lanes peel off and keep flowing (101 ms).
//  5. Push in on the server lane: a comb of forks sprouts at every fifth tick, each answering. The count runs to 348.
//  6. Pull back. Recorded receipts hang from the tape; forks taken just before each purchase print the same receipt.
//  7. The fork after the third order prints a fourth receipt where the recording has nothing: a branch.
//  8. Memory bars to scale: parents in gold, forks in blue.
//  9. A fork holds still: a clock that only moves on advanceNs, randomness from a seed, five identical repeats.
// 10. The tape slides aside for the loop card: line 3, `restore G[frontier]`, is lit, and tagged as in the repo.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, colors, ease, mulberry32 } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { Chip, FAIL, FORK, Fade, GOLD, GoldenTape, Heading, LoopCard, MONO, PASS, Tag, bump, clamp01, lerp, narrator, seg } from './kit';

// ---- the golden tape: two lanes, one timeline -----------------------------------------------------------------
const TX0 = 200; // full-width tape (beats 1 to 9)
const TW0 = 900;
const TX1 = 720; // the tape after it slides aside for the loop card (beat 10)
const TW1 = 440;
const PAGE_Y = 210;
const SERVER_Y = 262;
const LANE_H = 22;
const PAGE_C = PAGE_Y + LANE_H / 2;
const SERVER_C = SERVER_Y + LANE_H / 2;
const TAPE_BOTTOM = SERVER_Y + LANE_H;
const TICKS = 100;
const at = (u: number) => TX0 + TW0 * u;

// The four moments of the plan's table (orders so far: 0, 1, 2, 3) and the three recorded purchases between them.
const MOMENTS = [0.14, 0.38, 0.62, 0.86].map(at);
const BUYS = [0.26, 0.5, 0.74].map(at);
const CUT_X = at(0.31); // "any JS step, not only a checkpoint": the cut is not on a marker

// Receipts in the forked page, verbatim from the plan's table.
const RECEIPTS = ['b05c9e3f… $3.50', '14158ec9… $3.50', '8e875cf9… $3.15 loyal'];
const FOURTH = '3b38ea82… $3.50 · 3 left';
const RCPT_W = 188;
const REC_Y = 330;
const FORK_Y = 430;
const FOURTH_X = MOMENTS[3] + 14 + 106;

// The comb (beat 5): the test forked at every 5th of 1,744 steps, 348 forks. Drawn: every fifth of 100 ticks.
const COMB = Array.from({ length: 19 }, (_, i) => TX0 + (TW0 * (i + 1) * 5) / TICKS);
const FORKS_TESTED = 348;

// The paused process and the OS that makes it run (beats 2 and 3).
const BOX = { x: 542, y: 392, w: 240, h: 104 };
const OS = { x: 925, y: 392, w: 330, h: 104 };
const HANDED = ['files', 'sockets', 'clocks', 'randomness'];
const SLOT_DX = [-62, 62, -62, 62];
const SLOT_Y = [470, 470, 506, 506];

// Fork lanes for the cut of beat 4.
const PF_Y = 350;
const SF_Y = 402;
const FORK_END = TX0 + TW0;
const peel = (x: number, y0: number, y1: number, end: number, run = 120) =>
  `M ${x} ${y0} C ${x + run * 0.58} ${y0}, ${x + run * 0.42} ${y1}, ${x + run} ${y1} L ${end} ${y1}`;

// Memory footprints (beat 8), to scale: 0.72 px per MB.
const MB = 0.72;
const BAR_X = 388;
const MEM = [
  { label: 'server, parent', mb: 333, y: 364, fork: false },
  { label: 'server, fork', mb: 17, y: 398, fork: true },
  { label: 'page, parent', mb: 775, y: 452, fork: false },
  { label: 'page, fork', mb: 28, y: 486, fork: true },
];

// Five repeats, identical bytes (beat 9): one seeded strip, drawn five times.
const rand = mulberry32(31);
const BYTES = Array.from({ length: 16 }, () => 0.15 + 0.85 * rand());

// The mini tape of beat 10.
const MINI_CUT = TX1 + TW1 * 0.45;
const MINI_END = TX1 + TW1;

export function buildScene() {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const headU = tl.channel('headU', 0);
  const pageU = tl.channel('pageU', 0); // page lane draws on
  const serverU = tl.channel('serverU', 0); // server lane draws on
  const labU = tl.channel('labU', 0); // 0..3: the three context chips
  const labDimU = tl.channel('labDimU', 0); // context chips step back
  const markU = tl.channel('markU', 0); // order markers
  const markDimU = tl.channel('markDimU', 0); // order markers step back during the comb
  const sharedU = tl.channel('sharedU', 0); // "one shared timeline" note
  const phU = tl.channel('phU', 0); // playhead
  const phX = tl.channel('phX', TX0 + 20); // playhead position
  const boxU = tl.channel('boxU', 0); // the paused process
  const readU = tl.channel('readU', 0); // "read" is allowed
  const runU = tl.channel('runU', 0); // "run" is not
  const osU = tl.channel('osU', 0); // the OS for forks
  const handU = tl.channel('handU', 0); // 0..4: files, sockets, clocks, randomness handed over
  const liveU = tl.channel('liveU', 0); // the box runs
  const boxOutU = tl.channel('boxOutU', 0); // beats 2 and 3 clear
  const cutU = tl.channel('cutU', 0); // one cut through both lanes
  const forkU = tl.channel('forkU', 0); // two fork lanes peel off
  const flowU = tl.channel('flowU', 0); // ...and keep running
  const msU = tl.channel('msU', 0); // "both forked in 101 ms"
  const forkOutU = tl.channel('forkOutU', 0); // beat 4 clears
  const combU = tl.channel('combU', 0); // a fork at every fifth tick
  const medU = tl.channel('medU', 0); // median 11 ms
  const combOutU = tl.channel('combOutU', 0); // beat 5 clears
  const recU = tl.channel('recU', 0); // recorded receipts hang from the tape
  const brU = tl.channel('brU', 0); // forks drop from the moments before each purchase
  const frU = tl.channel('frU', 0); // the forks' receipts
  const eqU = tl.channel('eqU', 0); // they are equal
  const sameU = tl.channel('sameU', 0); // "same receipt" note
  const colDimU = tl.channel('colDimU', 0); // the three matches step back
  const fourthU = tl.channel('fourthU', 0); // 0..1 the fork after order 3; 1..2 its receipt
  const neverU = tl.channel('neverU', 0); // "never happened in the recording"
  const pulseU = tl.channel('pulseU', 0); // "that's a branch"
  const rcptOutU = tl.channel('rcptOutU', 0); // beats 6 and 7 clear
  const memU = tl.channel('memU', 0); // memory panel
  const barU = tl.channel('barU', 0); // 0..3: parents, server fork, page fork
  const memOutU = tl.channel('memOutU', 0); // beat 8 clears
  const stillU = tl.channel('stillU', 0); // the clock
  const realU = tl.channel('realU', 0); // real time passes
  const advU = tl.channel('advU', 0); // advanceNs moves the hand
  const seedU = tl.channel('seedU', 0); // randomness from a seed
  const rowsU = tl.channel('rowsU', 0); // five repeats
  const sameBytesU = tl.channel('sameBytesU', 0); // identical
  const stillOutU = tl.channel('stillOutU', 0); // beat 9 clears
  const endU = tl.channel('endU', 0); // the tape slides aside
  const loopU = tl.channel('loopU', 0); // the loop card types in
  const glowU = tl.channel('glowU', 0); // line 3 lights
  const tagU = tl.channel('tagU', 0); // "in the repo", a spike
  const miniU = tl.channel('miniU', 0); // a fork peels off the small tape
  const restoreU = tl.channel('restoreU', 0); // "restore any step"
  const nextU = tl.channel('nextU', 0); // who chooses next?

  const n = narrator(tl);
  const GAP = 0.2; // a short breath between lines

  // BEAT 1: the golden run, recorded on both sides
  const c1 = n.line(
    "The golden run in this project is a recording of a small shop app, built with Tan Stack Start on Cloudflare's worker runtime. Its orders live in a Durable Object, and the page and the server are both recorded.",
    GAP,
  );
  tl.tween(headU, 1, { at: c1 + 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(pageU, 1, { at: c1 + 0.6, dur: 1.6, ease: ease.draw });
  tl.tween(serverU, 1, { at: c1 + 1.3, dur: 1.6, ease: ease.draw });
  tl.tween(labU, 1, { at: c1 + 2.6, dur: 0.6, ease: ease.enter });
  tl.tween(labU, 2, { at: c1 + 5.6, dur: 0.6, ease: ease.enter });
  tl.tween(labU, 3, { at: c1 + 9.4, dur: 0.6, ease: ease.enter });
  tl.tween(markU, 1, { at: c1 + 9.9, dur: 1.4, ease: ease.linear });
  tl.tween(sharedU, 1, { at: c1 + 11.8, dur: 0.7, ease: ease.enter });

  // BEAT 2: replay gets you to a moment, and what is there is paused
  const c2 = n.line('Replay could always take you back to a moment. But what you got there was a paused process. You could read it, and it could never go back to running.', GAP);
  tl.tween(cam, { x: 640, y: 345, k: 1.12 }, { at: c2 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(labDimU, 1, { at: c2 + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(phU, 1, { at: c2 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(phX, MOMENTS[1], { at: c2 + 0.7, dur: 1.9, ease: ease.move });
  tl.tween(boxU, 1, { at: c2 + 4.0, dur: 0.7, ease: ease.enter });
  tl.tween(readU, 1, { at: c2 + 7.2, dur: 0.5, ease: ease.enter });
  tl.tween(runU, 1, { at: c2 + 9.2, dur: 0.5, ease: ease.enter });

  // BEAT 3: an OS for forks hands the copy what it needs, and it runs
  const c3 = n.line(
    "The project's fix is a small operating system for forks. A real copy of the process is handed its files, its sockets, its clocks and its randomness, exactly as they stood at that moment.",
    GAP,
  );
  tl.tween(osU, 1, { at: c3 + 0.5, dur: 0.8, ease: ease.enter });
  tl.tween(handU, 1, { at: c3 + 6.2, dur: 0.8, ease: ease.move });
  tl.tween(handU, 2, { at: c3 + 7.1, dur: 0.8, ease: ease.move });
  tl.tween(handU, 3, { at: c3 + 8.0, dur: 0.8, ease: ease.move });
  tl.tween(handU, 4, { at: c3 + 9.0, dur: 0.8, ease: ease.move });
  tl.tween(liveU, 1, { at: c3 + 10.6, dur: 0.7, ease: ease.move });

  // BEAT 4: pick any moment; one cut, two lanes, both alive
  const c4 = n.line('So pick a moment on the timeline. The page and the server are cut at the same instant, and both come back to life in about a tenth of a second.', GAP);
  tl.tween(boxOutU, 1, { at: c4 + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: c4 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(phX, CUT_X, { at: c4 + 0.6, dur: 1.4, ease: ease.move });
  tl.tween(cutU, 1, { at: c4 + 3.0, dur: 0.6, ease: ease.enter });
  tl.tween(forkU, 1, { at: c4 + 4.2, dur: 1.5, ease: ease.draw });
  tl.tween(msU, 1, { at: c4 + 7.4, dur: 0.6, ease: ease.enter });

  // BEAT 5: a fork at every fifth step, each one answering
  const c5 = n.line(
    "One test forked the server at every fifth step of a recording. That's three hundred forty-eight forks, each sent a real request, and every one answered from the state of its own moment.",
    GAP,
  );
  tl.tween(flowU, 1, { at: c4 + 5.7, dur: c5 + 0.8 - (c4 + 5.7), ease: ease.linear });
  tl.tween(forkOutU, 1, { at: c5 + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(phU, 0, { at: c5 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: 648, y: 300, k: 1.15 }, { at: c5 + 0.4, dur: 1.4, ease: ease.move });
  tl.tween(markDimU, 1, { at: c5 + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(combU, 1, { at: c5 + 1.8, dur: 8.0, ease: ease.linear });
  tl.tween(medU, 1, { at: c5 + 10.6, dur: 0.6, ease: ease.enter });

  // BEAT 6: the fork reproduces the recorded receipt
  const c6 = n.line(
    "Here's the part that matters for training. Fork just before a recorded purchase, click Buy again, and you get the receipt the real session got, down to the random order number.",
    GAP,
  );
  tl.tween(combOutU, 1, { at: c6 + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(markDimU, 0, { at: c6 + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: c6 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(recU, 1, { at: c6 + 1.2, dur: 1.2, ease: ease.linear });
  tl.tween(brU, 1, { at: c6 + 3.0, dur: 1.8, ease: ease.linear });
  tl.tween(frU, 1, { at: c6 + 6.2, dur: 1.4, ease: ease.linear });
  tl.tween(eqU, 1, { at: c6 + 7.8, dur: 0.5, ease: ease.enter });
  tl.tween(sameU, 1, { at: c6 + 9.4, dur: 0.6, ease: ease.enter });

  // BEAT 7: a fourth order that never happened
  const c7 = n.line("Fork after the third order and buy once more, and you get a fourth order that never happened. That's a branch.", GAP);
  tl.tween(colDimU, 1, { at: c7 + 0.2, dur: 0.7, ease: ease.move });
  tl.tween(fourthU, 1, { at: c7 + 0.6, dur: 1.2, ease: ease.draw });
  tl.tween(fourthU, 2, { at: c7 + 3.6, dur: 0.6, ease: ease.enter });
  tl.tween(neverU, 1, { at: c7 + 4.6, dur: 0.6, ease: ease.enter });
  tl.tween(pulseU, 1, { at: c7 + 7.0, dur: 1.4, ease: ease.linear });

  // BEAT 8: forks are cheap
  const c8 = n.line('Forks are cheap, because they share memory with their parent. A server fork measured seventeen megabytes, beside a parent of three hundred thirty-three.', GAP);
  tl.tween(rcptOutU, 1, { at: c8 + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(memU, 1, { at: c8 + 0.6, dur: 0.7, ease: ease.enter });
  tl.tween(barU, 1, { at: c8 + 1.2, dur: 1.3, ease: ease.draw });
  tl.tween(barU, 2, { at: c8 + 4.2, dur: 0.6, ease: ease.draw });
  tl.tween(barU, 3, { at: c8 + 5.4, dur: 0.6, ease: ease.draw });

  // BEAT 9: a fork holds still
  const c9 = n.line(
    "And a fork holds still. Its clock moves only when it's told to, its randomness comes from a seed, and five repeats in fresh processes ended on identical bytes.",
    GAP,
  );
  tl.tween(memOutU, 1, { at: c9 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(stillU, 1, { at: c9 + 0.6, dur: 0.7, ease: ease.enter });
  tl.tween(realU, 1, { at: c9 + 1.6, dur: 2.0, ease: ease.linear });
  tl.tween(advU, 1, { at: c9 + 3.9, dur: 0.7, ease: ease.move });
  tl.tween(seedU, 1, { at: c9 + 5.2, dur: 0.8, ease: ease.enter });
  tl.tween(rowsU, 1, { at: c9 + 7.3, dur: 2.2, ease: ease.linear });
  tl.tween(sameBytesU, 1, { at: c9 + 9.7, dur: 0.5, ease: ease.enter });

  // BEAT 10: the first line of the loop
  const c10 = n.line(
    'So the first line of the loop already works, as a spike on one small app: restore any step of the golden run. Next, something has to choose what happens after the fork.',
    0.4,
  );
  tl.tween(stillOutU, 1, { at: c10 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(endU, 1, { at: c10 + 0.3, dur: 1.4, ease: ease.move });
  tl.tween(loopU, 1, { at: c10 + 0.9, dur: 1.5, ease: ease.linear });
  tl.tween(glowU, 1, { at: c10 + 2.4, dur: 0.6, ease: ease.enter });
  tl.tween(tagU, 1, { at: c10 + 3.4, dur: 0.5, ease: ease.enter });
  tl.tween(miniU, 1, { at: c10 + 5.5, dur: 1.3, ease: ease.draw });
  tl.tween(restoreU, 1, { at: c10 + 5.6, dur: 0.6, ease: ease.enter });
  tl.tween(nextU, 1, { at: c10 + 8.6, dur: 0.8, ease: ease.enter });
  tl.hold(n.now, 0.6);

  return {
    tl, cam, headU, pageU, serverU, labU, labDimU, markU, markDimU, sharedU, phU, phX, boxU, readU, runU, osU, handU, liveU, boxOutU,
    cutU, forkU, flowU, msU, forkOutU, combU, medU, combOutU, recU, brU, frU, eqU, sameU, colDimU, fourthU, neverU, pulseU,
    rcptOutU, memU, barU, memOutU, stillU, realU, advU, seedU, rowsU, sameBytesU, stillOutU, endU, loopU, glowU, tagU, miniU,
    restoreU, nextU,
  };
}

const scene = buildScene();

/** A lane or branch that draws on along its own length (pathLength = 1), with a dark edge so it reads as "over". */
function Branch({ d, u, width = 12, color = FORK, opacity = 0.92 }: { d: string; u: number; width?: number; color?: string; opacity?: number }) {
  if (u <= 0.002) return null;
  const off = 1 - clamp01(u);
  return (
    <g>
      <path d={d} pathLength={1} strokeDasharray="1" strokeDashoffset={off} fill="none" stroke={colors.BG} strokeWidth={width + 6} />
      <path d={d} pathLength={1} strokeDasharray="1" strokeDashoffset={off} fill="none" stroke={color} strokeWidth={width} opacity={opacity} />
    </g>
  );
}

/** A receipt: a mono chip. Gold when recorded, blue when a fork printed it. */
function Receipt({ x, y, text, color, w = RCPT_W, opacity = 1 }: { x: number; y: number; text: string; color: string; w?: number; opacity?: number }) {
  return <Chip x={x} y={y} w={w} h={34} size={13} mono text={text} color={color} opacity={opacity} />;
}

export function Render({ s }: { s: SceneState }) {
  const headU = s.get(scene.headU);
  const pageU = s.get(scene.pageU);
  const serverU = s.get(scene.serverU);
  const labU = s.get(scene.labU);
  const labDimU = s.get(scene.labDimU);
  const markU = s.get(scene.markU);
  const markDimU = s.get(scene.markDimU);
  const sharedU = s.get(scene.sharedU);
  const phU = s.get(scene.phU);
  const phX = s.get(scene.phX);
  const boxU = s.get(scene.boxU);
  const readU = s.get(scene.readU);
  const runU = s.get(scene.runU);
  const osU = s.get(scene.osU);
  const handU = s.get(scene.handU);
  const liveU = clamp01(s.get(scene.liveU));
  const boxOutU = s.get(scene.boxOutU);
  const cutU = s.get(scene.cutU);
  const forkU = s.get(scene.forkU);
  const flowU = s.get(scene.flowU);
  const msU = s.get(scene.msU);
  const forkOutU = s.get(scene.forkOutU);
  const combU = s.get(scene.combU);
  const medU = s.get(scene.medU);
  const combOutU = s.get(scene.combOutU);
  const recU = s.get(scene.recU);
  const brU = s.get(scene.brU);
  const frU = s.get(scene.frU);
  const eqU = s.get(scene.eqU);
  const sameU = s.get(scene.sameU);
  const colDimU = s.get(scene.colDimU);
  const fourthU = s.get(scene.fourthU);
  const neverU = s.get(scene.neverU);
  const pulseU = s.get(scene.pulseU);
  const rcptOutU = s.get(scene.rcptOutU);
  const memU = s.get(scene.memU);
  const barU = s.get(scene.barU);
  const memOutU = s.get(scene.memOutU);
  const stillU = s.get(scene.stillU);
  const realU = s.get(scene.realU);
  const advU = s.get(scene.advU);
  const seedU = s.get(scene.seedU);
  const rowsU = s.get(scene.rowsU);
  const sameBytesU = s.get(scene.sameBytesU);
  const stillOutU = s.get(scene.stillOutU);
  const endU = s.get(scene.endU);
  const loopU = s.get(scene.loopU);
  const glowU = s.get(scene.glowU);
  const tagU = s.get(scene.tagU);
  const miniU = s.get(scene.miniU);
  const restoreU = s.get(scene.restoreU);
  const nextU = s.get(scene.nextU);

  // The tape is the persistent object: full width until the last beat, then it slides aside for the loop card.
  const tx = lerp(TX0, TX1, endU);
  const tw = lerp(TW0, TW1, endU);
  const full = 1 - seg(endU, 0, 0.3); // everything that belongs to the full-width tape
  const boxOn = boxU * (1 - boxOutU);
  const forkOn = 1 - forkOutU;
  const combOn = 1 - combOutU;
  const rcptOn = 1 - rcptOutU;
  const colOn = rcptOn * lerp(1, 0.25, colDimU);
  const count = Math.round(FORKS_TESTED * seg(combU, 2 / 22, 0.92));
  const boxStroke = liveU > 0.5 ? FORK : colors.MUTED;
  const clockAngle = (-90 + 120 * advU) * (Math.PI / 180);

  return (
    <>
      <rect width={1280} height={720} fill={colors.BG} />
      <Heading
        title="The golden run, forked at any step"
        sub="full-stack-osx-demo · plans/deterministic-simulation-testing.md · numbers from a spike"
        opacity={headU}
      />

      <Camera {...s.get(scene.cam)}>
        {/* ---- what was recorded ---- */}
        <Fade u={full * lerp(1, 0.5, labDimU)}>
          <Chip x={384} y={132} w={210} mono size={14} text="demos/full-stack-fork" color={GOLD} opacity={seg(labU, 0, 1)} />
          <Chip x={625} y={132} w={240} size={14} text="TanStack Start on workerd" opacity={seg(labU, 1, 2)} />
          <Chip x={881} y={132} w={240} size={14} text="orders in a Durable Object" opacity={seg(labU, 2, 3)} />
        </Fade>

        {/* ---- the golden tape ---- */}
        <GoldenTape x={tx} y={PAGE_Y} w={tw} h={LANE_H} ticks={TICKS} reveal={pageU} lane="page" />
        <GoldenTape x={tx} y={SERVER_Y} w={tw} h={LANE_H} ticks={TICKS} reveal={serverU} lane="server" />

        {/* order markers: one stem through both lanes, because both lanes share one timeline */}
        <Fade u={full * lerp(1, 0.12, markDimU)}>
          <text x={TX0 - 14} y={185} textAnchor="end" fill={colors.MUTED} fontSize={14} opacity={seg(markU, 0, 0.2)}>
            orders so far
          </text>
          {MOMENTS.map((x, k) => {
            const u = seg(markU, k * 0.22, k * 0.22 + 0.3);
            if (u <= 0) return null;
            return (
              <g key={k} opacity={u}>
                <line x1={x} x2={x} y1={192} y2={TAPE_BOTTOM + 4} stroke={colors.TEXT} strokeWidth={1.5} opacity={0.75} />
                <circle cx={x} cy={180} r={11} fill={colors.PANEL} stroke={colors.TEXT} strokeWidth={1.5} />
                <text x={x} y={185} textAnchor="middle" fill={colors.TEXT} fontSize={14} fontWeight={600}>
                  {k}
                </text>
              </g>
            );
          })}
        </Fade>
        <text x={TX0 + TW0} y={308} textAnchor="end" fill={colors.MUTED} fontSize={14} opacity={sharedU * (1 - labDimU)}>
          both lanes on one shared timeline
        </text>

        {/* ---- the playhead ---- */}
        <Fade u={phU * full}>
          <line
            x1={phX}
            x2={phX}
            y1={200}
            y2={298}
            stroke={colors.TEXT}
            strokeWidth={2.5}
            strokeDasharray={cutU > 0.5 ? '5 4' : undefined}
          />
          <path d={`M ${phX - 7} 298 L ${phX + 7} 298 L ${phX} 308 Z`} fill={colors.TEXT} />
        </Fade>

        {/* ---- beats 2 and 3: a paused process, and the OS that lets it run ---- */}
        <Fade u={boxOn}>
          <line x1={BOX.x} x2={BOX.x} y1={310} y2={BOX.y - BOX.h / 2} stroke={colors.MUTED} strokeWidth={1.5} strokeDasharray="4 4" />
          <rect
            x={BOX.x - BOX.w / 2}
            y={BOX.y - BOX.h / 2}
            width={BOX.w}
            height={BOX.h}
            rx={12}
            fill={colors.PANEL}
            stroke={boxStroke}
            strokeWidth={lerp(1.5, 3, liveU)}
          />
          <rect x={BOX.x - BOX.w / 2} y={BOX.y - BOX.h / 2} width={BOX.w} height={BOX.h} rx={12} fill={FORK} opacity={0.14 * liveU} />
          {/* pause glyph, which becomes a play glyph */}
          <g opacity={1 - liveU}>
            <rect x={BOX.x - 100} y={BOX.y - 34} width={9} height={30} rx={2} fill={colors.MUTED} />
            <rect x={BOX.x - 84} y={BOX.y - 34} width={9} height={30} rx={2} fill={colors.MUTED} />
          </g>
          <path d={`M ${BOX.x - 100} ${BOX.y - 35} L ${BOX.x - 74} ${BOX.y - 19} L ${BOX.x - 100} ${BOX.y - 3} Z`} fill={FORK} opacity={liveU} />
          <text x={BOX.x - 58} y={BOX.y - 13} fill={colors.TEXT} fontSize={17} fontWeight={600} opacity={1 - seg(liveU, 0, 0.5)}>
            a paused process
          </text>
          <text x={BOX.x - 58} y={BOX.y - 13} fill={FORK} fontSize={17} fontWeight={600} opacity={seg(liveU, 0.5, 1)}>
            a running fork
          </text>
          <Chip x={BOX.x - 50} y={BOX.y + 26} w={88} h={28} size={14} text="read ✓" color={PASS} textColor={PASS} opacity={readU} />
          <Chip x={BOX.x + 52} y={BOX.y + 26} w={88} h={28} size={14} text="run ✗" color={FAIL} textColor={FAIL} opacity={runU * (1 - seg(liveU, 0, 0.5))} />
          <Chip x={BOX.x + 52} y={BOX.y + 26} w={88} h={28} size={14} text="run ✓" color={PASS} textColor={PASS} opacity={seg(liveU, 0.5, 1)} />

          <Fade u={osU}>
            <rect x={OS.x - OS.w / 2} y={OS.y - OS.h / 2} width={OS.w} height={OS.h} rx={12} fill={colors.PANEL} stroke={FORK} strokeWidth={1.5} />
            <text x={OS.x} y={OS.y - 22} textAnchor="middle" fill={colors.TEXT} fontSize={15} fontFamily={MONO}>
              recording/DivergedWorld.inc
            </text>
            <text x={OS.x} y={OS.y + 6} textAnchor="middle" fill={FORK} fontSize={17} fontWeight={600}>
              an OS for forks
            </text>
            <text x={OS.x} y={OS.y + 34} textAnchor="middle" fill={colors.MUTED} fontSize={14} fontFamily={MONO}>
              runDiverged: run until idle
            </text>
            {HANDED.map((name, i) => {
              const u = seg(handU, i, i + 1);
              const x = lerp(OS.x + SLOT_DX[i], BOX.x + SLOT_DX[i], u);
              return <Chip key={name} x={x} y={SLOT_Y[i]} w={116} h={30} size={14} text={name} color={FORK} opacity={seg(osU, 0.4, 1)} />;
            })}
          </Fade>
        </Fade>

        {/* ---- beat 4: one cut, two lanes, both alive ---- */}
        <Fade u={forkOn * full}>
          <Fade u={cutU}>
            <rect x={CUT_X - 2.5} y={PAGE_Y - 3} width={5} height={LANE_H + 6} fill={colors.BG} />
            <rect x={CUT_X - 2.5} y={SERVER_Y - 3} width={5} height={LANE_H + 6} fill={colors.BG} />
            <text x={CUT_X - 10} y={196} textAnchor="end" fill={colors.TEXT} fontSize={14}>
              one cut, both lanes
            </text>
          </Fade>
          <Branch d={peel(CUT_X, PAGE_C, PF_Y, FORK_END)} u={forkU} />
          <Branch d={peel(CUT_X, SERVER_C, SF_Y, FORK_END)} u={forkU} />
          {/* the forks keep running: light travels along both lanes */}
          {forkU >= 1 &&
            [PF_Y, SF_Y].map((y) =>
              Array.from({ length: 7 }, (_, i) => {
                const span = FORK_END - (CUT_X + 130) - 20;
                const x = CUT_X + 130 + ((flowU * 900 + (i * span) / 7) % span);
                return <rect key={`${y}-${i}`} x={x} y={y - 2} width={18} height={4} rx={2} fill={colors.TEXT} opacity={0.6 * seg(flowU, 0, 0.05)} />;
              }),
            )}
          <g opacity={seg(forkU, 0.8, 1)}>
            <text x={FORK_END} y={PF_Y - 14} textAnchor="end" fill={FORK} fontSize={14}>
              forked page
            </text>
            <text x={FORK_END} y={SF_Y + 26} textAnchor="end" fill={FORK} fontSize={14}>
              forked server
            </text>
          </g>
          <g opacity={msU}>
            <text x={CUT_X - 16} y={372} textAnchor="end" fill={colors.TEXT} fontSize={18} fontWeight={700}>
              both forked in 101 ms
            </text>
            <text x={CUT_X - 16} y={396} textAnchor="end" fill={colors.MUTED} fontSize={14}>
              101 to 122 ms at four moments
            </text>
          </g>
        </Fade>

        {/* ---- beat 5: a fork at every fifth step ---- */}
        <Fade u={combOn * full}>
          {COMB.map((x, i) => {
            const u = seg(combU, i / 22, (i + 2.2) / 22);
            if (u <= 0) return null;
            const grow = seg(u, 0, 0.6);
            const done = seg(u, 0.7, 1);
            return (
              <g key={i}>
                <path
                  d={`M ${x} ${TAPE_BOTTOM} L ${x} ${lerp(TAPE_BOTTOM, TAPE_BOTTOM + 22, grow)}`}
                  fill="none"
                  stroke={FORK}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
                <g opacity={done}>
                  <circle cx={x} cy={TAPE_BOTTOM + 34} r={8} fill={colors.PANEL} stroke={PASS} strokeWidth={2} />
                  <path d={`M ${x - 4} ${TAPE_BOTTOM + 34} l 3 3 l 5 -6`} fill="none" stroke={PASS} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </g>
            );
          })}
          <text x={650} y={376} textAnchor="middle" fill={colors.TEXT} fontSize={22} fontWeight={700} fontFamily={MONO} opacity={seg(combU, 0.02, 0.1)}>
            {count} of {FORKS_TESTED} answered
          </text>
          <text x={650} y={406} textAnchor="middle" fill={colors.TEXT} fontSize={16} opacity={medU}>
            a fork and a request together: median 11 ms
          </text>
          <text x={650} y={432} textAnchor="middle" fill={colors.MUTED} fontSize={14} opacity={seg(combU, 0.02, 0.1)}>
            a Durable Object recorded for 1,744 steps · 19 of the 348 forks drawn
          </text>
        </Fade>

        {/* ---- beats 6 and 7: receipts ---- */}
        <Fade u={colOn * full}>
          <text x={312} y={REC_Y + 5} textAnchor="end" fill={GOLD} fontSize={14} opacity={seg(recU, 0, 0.2)}>
            recorded
          </text>
          <text x={312} y={FORK_Y + 5} textAnchor="end" fill={FORK} fontSize={14} opacity={seg(frU, 0, 0.2)}>
            from a fork
          </text>
          {RECEIPTS.map((text, k) => {
            const rec = seg(recU, k * 0.25, k * 0.25 + 0.5);
            const br = seg(brU, k * 0.2, k * 0.2 + 0.6);
            const fr = seg(frU, k * 0.25, k * 0.25 + 0.5);
            const mx = MOMENTS[k];
            const bx = BUYS[k];
            return (
              <g key={k}>
                <line x1={bx} x2={bx} y1={TAPE_BOTTOM} y2={REC_Y - 17} stroke={GOLD} strokeWidth={2} opacity={rec} />
                <Receipt x={bx} y={REC_Y} text={text} color={GOLD} opacity={rec} />
                <Branch d={`M ${mx} ${TAPE_BOTTOM + 4} L ${mx} ${FORK_Y - 12} Q ${mx} ${FORK_Y} ${mx + 14} ${FORK_Y}`} u={br} width={4} />
                <Receipt x={bx} y={FORK_Y} text={text} color={FORK} opacity={fr} />
                <text x={bx} y={(REC_Y + FORK_Y) / 2 + 8} textAnchor="middle" fill={PASS} fontSize={24} fontWeight={700} opacity={eqU}>
                  =
                </text>
              </g>
            );
          })}
          <text x={650} y={492} textAnchor="middle" fill={colors.TEXT} fontSize={16} opacity={sameU}>
            same receipt, down to{' '}
            <tspan fontFamily={MONO} fill={PASS}>
              crypto.randomUUID
            </tspan>
          </text>
        </Fade>
        <Fade u={rcptOn * full}>
          <Branch
            d={`M ${MOMENTS[3]} ${TAPE_BOTTOM + 4} L ${MOMENTS[3]} ${FORK_Y - 12} Q ${MOMENTS[3]} ${FORK_Y} ${MOMENTS[3] + 14} ${FORK_Y}`}
            u={seg(fourthU, 0, 1)}
            width={4}
          />
          <g opacity={seg(fourthU, 1, 2)}>
            <Chip x={FOURTH_X} y={REC_Y} w={212} h={34} size={13} text="nothing recorded here" color={colors.MUTED} textColor={colors.MUTED} dashed />
            <rect x={FOURTH_X - 112} y={FORK_Y - 23} width={224} height={46} rx={11} fill={FORK} opacity={0.3 * bump(pulseU)} />
            <Receipt x={FOURTH_X} y={FORK_Y} w={212} text={FOURTH} color={FORK} />
            <path d={`M ${FOURTH_X + 110} ${FORK_Y} L ${FOURTH_X + 144} ${FORK_Y} m -8 -6 l 8 6 l -8 6`} fill="none" stroke={FORK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <text x={FOURTH_X} y={FORK_Y + 40} textAnchor="middle" fill={FORK} fontSize={14} opacity={neverU}>
            never happened in the recording
          </text>
        </Fade>

        {/* ---- beat 8: memory, to scale ---- */}
        <Fade u={memU * (1 - memOutU) * full}>
          <text x={640} y={334} textAnchor="middle" fill={colors.MUTED} fontSize={15}>
            memory footprint: a fork shares its parent's pages (copy on write)
          </text>
          {MEM.map((m, i) => {
            const u = m.fork ? (i === 1 ? seg(barU, 1, 2) : seg(barU, 2, 3)) : seg(barU, 0, 1);
            const w = m.mb * MB;
            const quiet = i >= 2 ? 0.6 : 1; // the narration is about the server; the page rows sit back
            return (
              <g key={m.label} opacity={quiet * (m.fork ? seg(u, 0, 0.2) : seg(barU, 0, 0.15))}>
                <text x={BAR_X - 16} y={m.y + 16} textAnchor="end" fill={colors.TEXT} fontSize={15}>
                  {m.label}
                </text>
                <rect x={BAR_X} y={m.y} width={Math.max(2, w * u)} height={22} rx={4} fill={m.fork ? FORK : GOLD} opacity={0.9} />
                <text x={BAR_X + w + 12} y={m.y + 16} fill={m.fork ? FORK : GOLD} fontSize={15} fontFamily={MONO} fontWeight={600} opacity={seg(u, 0.7, 1)}>
                  {m.mb} MB
                </text>
              </g>
            );
          })}
        </Fade>

        {/* ---- beat 9: a fork holds still ---- */}
        <Fade u={(1 - stillOutU) * full}>
          {/* its clock */}
          <Fade u={stillU}>
            <circle cx={330} cy={396} r={36} fill={colors.PANEL} stroke={FORK} strokeWidth={2} />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * Math.PI) / 6;
              return (
                <line
                  key={i}
                  x1={330 + 29 * Math.cos(a)}
                  y1={396 + 29 * Math.sin(a)}
                  x2={330 + 33 * Math.cos(a)}
                  y2={396 + 33 * Math.sin(a)}
                  stroke={colors.MUTED}
                  strokeWidth={1.5}
                />
              );
            })}
            <line x1={330} y1={396} x2={330 + 26 * Math.cos(clockAngle)} y2={396 + 26 * Math.sin(clockAngle)} stroke={colors.TEXT} strokeWidth={3} strokeLinecap="round" />
            <circle cx={330} cy={396} r={3.5} fill={colors.TEXT} />
            <Chip x={330} y={338} w={124} h={28} size={14} mono text="advanceNs" color={FORK} textColor={FORK} opacity={seg(advU, 0, 0.3)} />
            <rect x={270} y={446} width={120} height={8} rx={4} fill={colors.PANEL} stroke={colors.MUTED} strokeWidth={1} />
            <rect x={270} y={446} width={120 * realU} height={8} rx={4} fill={colors.MUTED} />
            <text x={330} y={478} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
              300 ms of real time pass
            </text>
            <text x={330} y={506} textAnchor="middle" fill={colors.TEXT} fontSize={15} opacity={seg(realU, 0.6, 1)}>
              its clock moved 0 ms
            </text>
          </Fade>
          {/* its randomness */}
          <Fade u={seedU}>
            <Chip x={640} y={352} w={96} h={30} size={15} text="seed" color={FORK} textColor={FORK} />
            <path d="M 640 369 L 640 388 m -6 -7 l 6 7 l 6 -7" fill="none" stroke={FORK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            {['getentropy', 'arc4random_buf', 'CCRandomGenerateBytes'].map((fn, i) => (
              <text key={fn} x={640} y={412 + i * 22} textAnchor="middle" fill={colors.TEXT} fontSize={14} fontFamily={MONO}>
                {fn}
              </text>
            ))}
            <text x={640} y={506} textAnchor="middle" fill={colors.TEXT} fontSize={15}>
              randomness comes from a seed
            </text>
          </Fade>
          {/* five repeats, the same bytes */}
          {[0, 1, 2, 3, 4].map((r) => {
            const u = seg(rowsU, r * 0.18, r * 0.18 + 0.26);
            if (u <= 0) return null;
            const y = 350 + r * 24;
            return (
              <g key={r} opacity={u}>
                <text x={806} y={y + 12} textAnchor="end" fill={colors.MUTED} fontSize={13}>
                  run {r + 1}
                </text>
                {BYTES.map((v, c) => (
                  <rect key={c} x={816 + c * 17} y={y} width={14} height={14} rx={2} fill={colors.heat(v)} />
                ))}
              </g>
            );
          })}
          <text x={950} y={506} textAnchor="middle" fill={PASS} fontSize={15} fontWeight={600} opacity={sameBytesU}>
            5 of 5 repeats: identical bytes
          </text>
        </Fade>

        {/* ---- beat 10: restore any step ---- */}
        <Branch d={peel(MINI_CUT, PAGE_C, 336, MINI_END, 96)} u={miniU * seg(endU, 0.9, 1)} width={10} />
        <Branch d={peel(MINI_CUT, SERVER_C, 384, MINI_END, 96)} u={miniU * seg(endU, 0.9, 1)} width={10} />
        <text x={940} y={452} textAnchor="middle" fill={colors.TEXT} fontSize={21} fontWeight={700} opacity={restoreU}>
          restore any step of the golden run
        </text>
        <Tag x={842} y={490} built opacity={clamp01(tagU)} />
        <text x={910} y={495} fill={colors.MUTED} fontSize={15} opacity={clamp01(tagU)}>
          a spike on one small app
        </text>
        <Fade u={nextU}>
          {[-24, 0, 24].map((dy) => (
            <line key={dy} x1={1168} y1={360} x2={1206} y2={360 + dy} stroke={colors.MUTED} strokeWidth={2} strokeDasharray="4 4" />
          ))}
          <text x={1228} y={368} textAnchor="middle" fill={colors.MUTED} fontSize={22} fontWeight={700}>
            ?
          </text>
          <text x={940} y={540} textAnchor="middle" fill={colors.MUTED} fontSize={15}>
            next: something has to choose what happens after the fork
          </text>
        </Fade>
      </Camera>

      <LoopCard x={110} y={178} active={[3]} reveal={loopU} opacity={seg(loopU, 0, 0.08)} glow={glowU} />
    </>
  );
}

export const vizScene = () => scene;

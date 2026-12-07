// Chapter 4 — From Seeds to a Search Tree
//
// Sources (repo: replayio/full-stack-osx-demo@9152c0247d50b83ded187cebe6b79b98aef6d8f8, under apps/inspector/):
//   src/sim/loop.js (header): candidates = availableActions(simulation); run(simulation, choose(simulation,
//     candidates)); checkInvariants(simulation). "Candidates are sorted by name ... That makes a name the identity
//     of an action." choose() draws one random number per choice from the seed.
//   plans/deterministic-simulation-testing.md: a parked call's name is `GET espresso r3`; kept failures are lists
//     of named actions (`deliver r0`, `complete GET espresso`).
//   tasks/epic-3-simulation/E3-T75-seeds-from-a-fork.md (verification log): `--at answered:3 --seeds 100` prints
//     100 SEED lines at about 50 ms each, then
//     SIM {"seeds":100,"failures":99,"kinds":{"lost receipt":99},"tracesHash":"df1b8070","firstFailingSeed":1};
//     each seed starts from the same state, so nothing leaks; seeds from a new replay are the same to the byte;
//     "1 at once: 69.7 ms a seed overall ... 16: 9.2", on 16 cores.
//   src/sim/from-fork.js: `answered:3` is just after the third response of the session.
// Paper: DeepSearch, https://arxiv.org/abs/2509.25454, Sec. 2: UCT(s) = Q(s) + lambda * sqrt(ln N_parent(s) / N(s)),
//   lambda = 2.0 (App. B.2).
//
// What is real and what is not: the loop, the named actions, seeds from a fork and every number above are in the
// repo. The tree (beats 8 and 9) is this book's proposal: swapping choose() for a tree policy is not written, and
// the visit counts and scores drawn on it are schematic. The walks themselves are schematic polylines.
//
// Beat sheet. One machine: walks leaving one fork point on the golden tape, first a random fan, then a tree.
//  1. A short golden tape with a blue fork point (`--at answered:3`) and the question "what happens next?".
//     The loop's four functions appear as a row.
//  2. Push in: a highlight travels the row once: list, choose, run, check, and round again.
//  3. Three candidate actions drop out of availableActions in the order they are spoken, then sort by name.
//  4. `choose` is a seeded pick. The loop spins six laps and one walk leaves the fork, one step per lap.
//     The fork point carries the session's orders and stock.
//  5. Pull back: a hundred walks fan out. 99 end red, 1 green. The real SIM line prints under the fan.
//  6. Every walk shares one start dot (ringed). One seed runs again and retraces its own line exactly.
//  7. Sixteen walks run at once; two bars compare 69.7 ms a seed (1 at once) with 9.2 ms (16 at once).
//  8. The fan regroups: walks that share a first action merge into one edge, then by second and third. `choose`
//     turns dashed purple: the swap is a proposal, not written yet.
//  9. Visit counts thicken the edges unevenly (schematic); N and Q label two siblings; the selection rule appears.
// 10. On an opaque panel: two copies of one fork run the same actions and stay identical; a third differs only
//     where its choice differed.
// 11. The loop card, line 4 lit and line 3 done, with a "proposal" tag for the swap and an "in the repo" tag for
//     seeds from a fork on a worker.
import { CAMERA_HOME, Camera, MathLabel, Timeline, cameraInterp, colors, ease, mulberry32 } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { Chip, FAIL, FORK, Fade, GoldenTape, Heading, IDEA, LoopCard, MONO, PASS, Tag, clamp01, lerp, narrator, seg, tapeX } from './kit';

// ---- the trunk and the fork point ----------------------------------------------------------------------------
const TAPE = { x: 100, y: 392, w: 230, h: 20 };
const FORK_AT = 0.8; // where on the tape `answered:3` sits (schematic position)
const FX = tapeX(TAPE.x, TAPE.w, FORK_AT);
const FY = TAPE.y + TAPE.h / 2;

// ---- the loop, as a row of its four functions (src/sim/loop.js) --------------------------------------------------
const ROW_Y = 160;
const LOOP_CHIPS = [
  { name: 'availableActions', x: 400, w: 180 },
  { name: 'choose', x: 585, w: 104 },
  { name: 'run', x: 725, w: 84 },
  { name: 'checkInvariants', x: 895, w: 176 },
];
const RET_Y = 198; // the "go around again" path runs under the row
const RET_X0 = 950;
const RET_X1 = 340;
const chipL = (k: number) => LOOP_CHIPS[k].x - LOOP_CHIPS[k].w / 2;
const chipR = (k: number) => LOOP_CHIPS[k].x + LOOP_CHIPS[k].w / 2;

// ---- candidates (beat 3): spoken order, then sorted by name ------------------------------------------------------
const CAND_X = 190;
const CAND_W = 236;
const candY = (slot: number) => 236 + slot * 40;
const CANDIDATES = [
  { name: 'deliver r0', spoken: 0, sorted: 1 },
  { name: 'complete GET espresso r3', spoken: 1, sorted: 0 },
  { name: 'deliver r1', spoken: 2, sorted: 2 },
];

// ---- a hundred walks (schematic polylines; the counts are the real ones) -------------------------------------------
const N_WALKS = 100;
const STEPS = 6;
const X_END = 1120;
const FAN_TOP = 246;
const FAN_BOT = 524; // leaves room under the tree for the rule, clear of a three-line caption
const TREE_X = [FX, 474, 664, 854];
const rand = mulberry32(42);

type Pt = [number, number];
interface Walk {
  /** the first three actions this walk chose: what places it in the tree */
  a: number[];
  fan: Pt[];
  tree: Pt[];
  /** 0..1 position in the order the walks are drawn */
  order: number;
}
const picks = Array.from({ length: N_WALKS }, () => ({
  a: [Math.floor(rand() * 3), Math.floor(rand() * 3), Math.floor(rand() * 2)],
  tie: rand(),
}));
// Rank the walks by their choices, so walks that share a prefix are neighbours in the fan and the regrouping
// into a tree pinches neighbours together without crossing the stage.
picks.sort((p, q) => p.a[0] - q.a[0] || p.a[1] - q.a[1] || p.a[2] - q.a[2] || p.tie - q.tie);
const endY = (rank: number) => FAN_TOP + (rank * (FAN_BOT - FAN_TOP)) / (N_WALKS - 1);
const keyOf = (a: number[], depth: number) => a.slice(0, depth).join('');

interface TreeNode {
  key: string;
  depth: number;
  x: number;
  y: number;
  /** walks through this node under the seeded pick (the real fan) */
  seeded: number;
  /** schematic visits once choices follow the rule */
  visits: number;
  meanRank: number;
}
const TREE = new Map<string, TreeNode>();
for (let depth = 1; depth <= 3; depth++) {
  const groups = new Map<string, number[]>();
  picks.forEach((p, rank) => {
    const k = keyOf(p.a, depth);
    groups.set(k, [...(groups.get(k) ?? []), rank]);
  });
  for (const [key, ranks] of groups) {
    const meanRank = ranks.reduce((s, r) => s + r, 0) / ranks.length;
    TREE.set(key, { key, depth, x: TREE_X[depth], y: endY(meanRank), seeded: ranks.length, visits: 0, meanRank });
  }
}
const GREEN = 9; // the one walk that passes; it sits in the top branch
const FIRST = 62; // the walk drawn alone in beat 4
const RERUN = 24; // the seed that is run twice in beat 6
const LANES = Array.from({ length: 16 }, (_, i) => i * 6 + 4); // sixteen walks running at once in beat 7
const greenA = picks[GREEN].a;
// Schematic visit counts: a rule that prefers what scored well sends most visits down the passing walk's path.
const assignVisits = (prefix: number[], n: number) => {
  const depth = prefix.length;
  if (depth > 0) (TREE.get(prefix.join('')) as TreeNode).visits = n;
  if (depth === 3) return;
  const kids = [0, 1, 2].filter((c) => TREE.has([...prefix, c].join('')));
  const onGreen = prefix.every((c, i) => c === greenA[i]);
  const share = kids.map((c) => {
    if (onGreen) return c === greenA[depth] ? (kids.length === 2 ? 0.7 : 0.58) : kids.length === 2 ? 0.3 : 0.21;
    return 1 / kids.length;
  });
  kids.forEach((c, i) => assignVisits([...prefix, c], Math.max(1, Math.round(n * share[i]))));
};
assignVisits([], N_WALKS);
const TREE_NODES = [...TREE.values()];
const parentOf = (nd: TreeNode): { x: number; y: number } => (nd.depth === 1 ? { x: FX, y: FY } : (TREE.get(nd.key.slice(0, -1)) as TreeNode));
const edgeWidth = (n: number) => 1 + 12 * Math.pow(n / N_WALKS, 0.75);

const WALKS: Walk[] = picks.map((p, rank) => {
  const leaf = TREE.get(keyOf(p.a, 3)) as TreeNode;
  const tailY = leaf.y + (rank - leaf.meanRank) * 2.2;
  const fan: Pt[] = [[FX, FY]];
  const tree: Pt[] = [[FX, FY]];
  for (let k = 1; k <= STEPS; k++) {
    const jitter = (rand() - 0.5) * (k === STEPS ? 8 : 22);
    fan.push([FX + (k * (X_END - FX)) / STEPS, FY + (endY(rank) - FY) * Math.pow(k / STEPS, 0.85) + jitter]);
    if (k <= 3) {
      const nd = TREE.get(keyOf(p.a, k)) as TreeNode;
      tree.push([nd.x, nd.y]);
    } else {
      const u = (k - 3) / 3;
      tree.push([lerp(TREE_X[3], X_END, u), lerp(leaf.y, tailY, u) + (k === STEPS ? 0 : jitter * 0.12)]);
    }
  }
  return { a: p.a, fan, tree, order: 0 };
});
// the order the walks are drawn in: a seeded shuffle, so the fan fills in everywhere at once
const shuffled = WALKS.map((_, i) => i).sort(() => 0); // stable copy
for (let i = shuffled.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
}
shuffled.forEach((rank, i) => {
  WALKS[rank].order = i / N_WALKS;
});

/** The first `p` steps of a polyline (p may be fractional), as an SVG path. */
function pathUpTo(pts: Pt[], p: number): string {
  const full = Math.min(pts.length - 1, Math.floor(p));
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let k = 1; k <= full; k++) d += ` L ${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}`;
  const f = p - full;
  if (f > 0 && full < pts.length - 1) {
    d += ` L ${lerp(pts[full][0], pts[full + 1][0], f).toFixed(1)} ${lerp(pts[full][1], pts[full + 1][1], f).toFixed(1)}`;
  }
  return d;
}
const pointAt = (pts: Pt[], p: number): Pt => {
  const q = Math.max(0, Math.min(pts.length - 1, p));
  const k = Math.min(pts.length - 2, Math.floor(q));
  return [lerp(pts[k][0], pts[k + 1][0], q - k), lerp(pts[k][1], pts[k + 1][1], q - k)];
};

// ---- beat 10: one fork, run twice ----------------------------------------------------------------------------------
const PANEL = { x: 340, y: 262, w: 700, h: 276 };
const TWIN_DY = [-18, 10, -8, 14]; // the same four actions, so the same four moves
const twin = (y0: number): Pt[] => [[420, y0], ...TWIN_DY.map((dy, i): Pt => [510 + i * 90, y0 + dy])];
const TWIN_A = twin(366);
const TWIN_B = twin(446);
const TWIN_C: Pt[] = [TWIN_B[0], TWIN_B[1], [600, 484], [690, 474], [780, 496]]; // a different second choice

// ---- notes that swap in the lower-left corner, one per beat ---------------------------------------------------------
const NOTE_X = 100;
const BAR_SCALE = 2.4; // px per millisecond

export function buildScene() {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const headU = tl.channel('headU', 0);
  const tapeU = tl.channel('tapeU', 0); // the golden tape draws on
  const forkU = tl.channel('forkU', 0); // the fork point lands on it
  const askU = tl.channel('askU', 0); // "what happens next?" at the fork
  const askOutU = tl.channel('askOutU', 0);
  const rowU = tl.channel('rowU', 0); // 0..4: the loop's four chips enter
  const tagU = tl.channel('tagU', 0); // "in the repo"
  const loopOnU = tl.channel('loopOnU', 0); // the highlight that travels the loop
  const loopU = tl.channel('loopU', 0); // its position: whole numbers are chips, 4 is back at the start
  const candU = tl.channel('candU', 0); // 0..3: candidate chips appear in spoken order
  const sortU = tl.channel('sortU', 0); // ...and sort by name
  const candNoteU = tl.channel('candNoteU', 0);
  const candOutU = tl.channel('candOutU', 0);
  const seedLblU = tl.channel('seedLblU', 0); // "seeded pick" over choose
  const seedOutU = tl.channel('seedOutU', 0); // ...which leaves before the swap is proposed
  const firstU = tl.channel('firstU', 0); // one walk leaves the fork
  const noteU = tl.channel('noteU', 0); // which corner note is showing (whole numbers)
  const rowDimU = tl.channel('rowDimU', 0); // the loop row steps back while the fan has the stage
  const fanU = tl.channel('fanU', 0); // the other ninety-nine walks
  const countU = tl.channel('countU', 0); // "99 lost receipt / 1 passed"
  const countOutU = tl.channel('countOutU', 0);
  const simU = tl.channel('simU', 0); // the SIM line
  const simOutU = tl.channel('simOutU', 0);
  const focusU = tl.channel('focusU', 0); // 1: one seed in focus, 2: sixteen lanes in focus
  const ringU = tl.channel('ringU', 0); // ring on the shared start
  const retraceU = tl.channel('retraceU', 0); // the same seed, run again
  const laneU = tl.channel('laneU', 0); // pulses along sixteen walks
  const barU = tl.channel('barU', 0); // the two cost bars
  const treeU = tl.channel('treeU', 0); // fan to tree
  const edgeU = tl.channel('edgeU', 0); // tree edges and nodes
  const swapU = tl.channel('swapU', 0); // choose turns into a proposal
  const uctU = tl.channel('uctU', 0); // visits concentrate
  const ruleU = tl.channel('ruleU', 0); // the selection rule
  const ruleOutU = tl.channel('ruleOutU', 0);
  const stageDimU = tl.channel('stageDimU', 0); // everything steps back for the panel
  const rowOutU = tl.channel('rowOutU', 0);
  const panelU = tl.channel('panelU', 0);
  const twinU = tl.channel('twinU', 0); // two identical runs draw together
  const eqU = tl.channel('eqU', 0);
  const diffU = tl.channel('diffU', 0); // a third run with one different choice
  const endU = tl.channel('endU', 0); // the stage clears
  const cardU = tl.channel('cardU', 0); // the loop card
  const glowU = tl.channel('glowU', 0);
  const proposalU = tl.channel('proposalU', 0);
  const builtU = tl.channel('builtU', 0);

  const n = narrator(tl);

  // BEAT 1: the trunk, the fork point, and the loop's four functions
  const c1 = n.line('After a fork, something has to decide what happens next. The project already has that: a simulator, built around a very small loop.');
  tl.tween(headU, 1, { at: c1 + 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(tapeU, 1, { at: c1 + 0.4, dur: 1.4, ease: ease.draw });
  tl.tween(forkU, 1, { at: c1 + 1.6, dur: 0.6, ease: ease.pop });
  tl.tween(askU, 1, { at: c1 + 2.3, dur: 0.7, ease: ease.draw });
  tl.tween(rowU, 4, { at: c1 + 4.4, dur: 2.6, ease: ease.linear });
  tl.tween(tagU, 1, { at: c1 + 7.4, dur: 0.6, ease: ease.enter });

  // BEAT 2: once round the loop
  const c2 = n.line('List every action that could happen right now. Choose one. Run it. Then check that nothing broke, and go around again.');
  tl.tween(cam, { x: 540, y: 300, k: 1.2 }, { at: c2 + 0.1, dur: 1.4, ease: ease.move });
  tl.tween(askOutU, 1, { at: c2 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(loopOnU, 1, { at: c2 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(loopU, 1, { at: c2 + 3.5, dur: 0.6, ease: ease.move });
  tl.tween(loopU, 2, { at: c2 + 4.6, dur: 0.6, ease: ease.move });
  tl.tween(loopU, 3, { at: c2 + 5.5, dur: 0.6, ease: ease.move });
  tl.tween(loopU, 4, { at: c2 + 7.1, dur: 1.2, ease: ease.move });

  // BEAT 3: the actions have names, and the names sort
  const c3 = n.line(
    'The actions have names, like deliver request zero, or complete the read of espresso for request three. The list is sorted by name, so a name is the identity of an action.',
  );
  tl.tween(candU, 1, { at: c3 + 1.8, dur: 0.6, ease: ease.enter });
  tl.tween(candU, 2, { at: c3 + 3.8, dur: 0.6, ease: ease.enter });
  tl.tween(candU, 3, { at: c3 + 6.2, dur: 0.6, ease: ease.enter });
  tl.tween(sortU, 1, { at: c3 + 7.6, dur: 1.1, ease: ease.move });
  tl.tween(candNoteU, 1, { at: c3 + 9.4, dur: 0.7, ease: ease.enter });

  // BEAT 4: the choice is a seeded pick, so one seed is one walk
  const c4 = n.line(
    "Today the choice comes from a seed, so one seed is one random walk. And a walk can begin at a fork of a real session, with that session's orders and stock still in place.",
  );
  tl.tween(cam, { x: 560, y: 345, k: 1.1 }, { at: c4 + 0.1, dur: 1.4, ease: ease.move });
  tl.tween(candOutU, 1, { at: c4 + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(loopU, 5, { at: c4 + 0.4, dur: 0.6, ease: ease.move }); // the highlight settles on choose
  tl.tween(seedLblU, 1, { at: c4 + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(firstU, 1, { at: c4 + 2.4, dur: 4.8, ease: ease.linear }); // six steps...
  tl.tween(loopU, 29, { at: c4 + 2.4, dur: 4.8, ease: ease.linear }); // ...one lap of the loop each
  tl.tween(noteU, 1, { at: c4 + 8.0, dur: 0.6, ease: ease.enter });

  // BEAT 5: a hundred seeds from one fork
  const c5 = n.line(
    "From just after the third response of a recorded shop session, a hundred seeds ran at about fifty milliseconds each. Ninety-nine of them hit the same bug: a customer holding a receipt that isn't in the orders.",
  );
  tl.tween(cam, CAMERA_HOME, { at: c5 + 0.1, dur: 1.4, ease: ease.move });
  tl.tween(rowDimU, 1, { at: c5 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fanU, 1, { at: c5 + 3.2, dur: 5.0, ease: ease.linear });
  tl.tween(noteU, 2, { at: c5 + 3.0, dur: 0.9, ease: ease.linear });
  tl.tween(countU, 1, { at: c5 + 8.6, dur: 0.7, ease: ease.enter });
  tl.tween(simU, 1, { at: c5 + 10.4, dur: 0.8, ease: ease.enter });

  // BEAT 6: the same fork every time, and the same trace
  const c6 = n.line('Every seed starts from the same fork, so nothing leaks from one walk into the next. Run a seed twice and its trace is the same, byte for byte.');
  tl.tween(cam, { x: 590, y: 376, k: 1.1 }, { at: c6 + 0.1, dur: 1.4, ease: ease.move });
  tl.tween(countOutU, 1, { at: c6 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(focusU, 1, { at: c6 + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(ringU, 1, { at: c6 + 0.7, dur: 0.6, ease: ease.pop });
  tl.tween(noteU, 3, { at: c6 + 0.3, dur: 0.9, ease: ease.linear });
  tl.tween(retraceU, 1, { at: c6 + 6.4, dur: 3.4, ease: ease.linear });

  // BEAT 7: sixteen at once
  const c7 = n.line('With sixteen forks running at once, the cost fell to about nine milliseconds a seed.');
  tl.tween(cam, CAMERA_HOME, { at: c7 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(focusU, 2, { at: c7 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(noteU, 4, { at: c7 + 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(laneU, 1, { at: c7 + 0.4, dur: 5.8, ease: ease.linear });
  tl.tween(barU, 1, { at: c7 + 1.2, dur: 1.2, ease: ease.draw });
  tl.tween(barU, 2, { at: c7 + 3.4, dur: 0.8, ease: ease.draw });

  // BEAT 8: a hundred walks are a search with no memory; give it one
  const c8 = n.line(
    'A hundred random walks from one moment is already a search. It just has no memory. To make it Monte Carlo tree search, you would swap one function: the one that chooses.',
  );
  tl.tween(focusU, 3, { at: c8 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(simOutU, 1, { at: c8 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(noteU, 5, { at: c8 + 5.6, dur: 1.2, ease: ease.linear });
  tl.tween(treeU, 1, { at: c8 + 5.6, dur: 2.4, ease: ease.move });
  tl.tween(edgeU, 1, { at: c8 + 7.8, dur: 0.9, ease: ease.enter });
  tl.tween(rowDimU, 0, { at: c8 + 8.2, dur: 0.8, ease: ease.move });
  tl.tween(seedOutU, 1, { at: c8 + 8.9, dur: 0.5, ease: ease.move });
  tl.tween(swapU, 1, { at: c8 + 9.5, dur: 0.8, ease: ease.enter });

  // BEAT 9: counts, scores, and the rule that reads them
  const c9 = n.line(
    "Keep a visit count and an average score for each action name. Prefer actions that have scored well, and add a bonus for ones rarely tried. It's the rule the Deep Search paper uses to pick between siblings.",
  );
  tl.tween(noteU, 6, { at: c9 + 0.3, dur: 0.9, ease: ease.linear });
  tl.tween(uctU, 1, { at: c9 + 1.0, dur: 3.6, ease: ease.move });
  tl.tween(ruleU, 1, { at: c9 + 5.0, dur: 0.8, ease: ease.enter });
  tl.tween(ruleU, 2, { at: c9 + 10.6, dur: 0.7, ease: ease.enter });

  // BEAT 10: a fork never drifts
  const c10 = n.line("And since a fork never drifts, luck in the environment can't blur an action's score. If two walks differ, it's because the choices differed.");
  tl.tween(stageDimU, 1, { at: c10 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(rowOutU, 1, { at: c10 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(ruleOutU, 1, { at: c10 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(noteU, 7, { at: c10 + 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(cam, { x: 670, y: 400, k: 1.08 }, { at: c10 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(panelU, 1, { at: c10 + 0.5, dur: 0.7, ease: ease.enter });
  tl.tween(twinU, 1, { at: c10 + 1.3, dur: 2.6, ease: ease.linear });
  tl.tween(eqU, 1, { at: c10 + 4.0, dur: 0.5, ease: ease.pop });
  tl.tween(diffU, 1, { at: c10 + 5.8, dur: 2.2, ease: ease.linear });

  // BEAT 11: line four of the loop
  const last = "That's the second line of the loop: expand a tree from the fork. The swap itself isn't written yet. The parts underneath it are running today, on the server side.";
  const c11 = n.line(last, 0.6);
  tl.tween(endU, 1, { at: c11 + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: c11 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(cardU, 1, { at: c11 + 0.7, dur: 0.8, ease: ease.enter });
  tl.tween(glowU, 1, { at: c11 + 1.8, dur: 0.8, ease: ease.enter });
  tl.tween(proposalU, 1, { at: c11 + 5.0, dur: 0.7, ease: ease.enter });
  tl.tween(builtU, 1, { at: c11 + 7.8, dur: 0.7, ease: ease.enter });
  tl.hold(n.now, 0.8);

  return {
    tl, cam, headU, tapeU, forkU, askU, askOutU, rowU, tagU, loopOnU, loopU, candU, sortU, candNoteU, candOutU, seedLblU, seedOutU, firstU, noteU,
    rowDimU, fanU, countU, countOutU, simU, simOutU, focusU, ringU, retraceU, laneU, barU, treeU, edgeU, swapU, uctU,
    ruleU, ruleOutU, stageDimU, rowOutU, panelU, twinU, eqU, diffU, endU, cardU, glowU, proposalU, builtU,
  };
}

const scene = buildScene();

/** Where the travelling marker sits for a loop phase in 0..4 (null while it is on a chip). */
function markerAt(phase: number): Pt | null {
  const k = Math.min(3, Math.floor(phase));
  const f = phase - k;
  if (f < 0.2 || f > 0.8) return null;
  const u = (f - 0.2) / 0.6;
  if (k < 3) return [lerp(chipR(k) + 5, chipL(k + 1) - 5, u), ROW_Y];
  // back to the start, along the path under the row
  const down = RET_Y - (ROW_Y + 17);
  const across = RET_X0 - RET_X1;
  const total = down + across + down;
  const d = u * total;
  if (d < down) return [RET_X0, ROW_Y + 17 + d];
  if (d < down + across) return [RET_X0 - (d - down), RET_Y];
  return [RET_X1, RET_Y - (d - down - across)];
}

export function Render({ s }: { s: SceneState }) {
  const headU = s.get(scene.headU);
  const tapeU = s.get(scene.tapeU);
  const forkU = s.get(scene.forkU);
  const askU = s.get(scene.askU);
  const askOutU = s.get(scene.askOutU);
  const rowU = s.get(scene.rowU);
  const tagU = s.get(scene.tagU);
  const loopOnU = s.get(scene.loopOnU);
  const loopU = s.get(scene.loopU);
  const candU = s.get(scene.candU);
  const sortU = s.get(scene.sortU);
  const candNoteU = s.get(scene.candNoteU);
  const candOutU = s.get(scene.candOutU);
  const seedLblU = s.get(scene.seedLblU);
  const seedOutU = s.get(scene.seedOutU);
  const firstU = s.get(scene.firstU);
  const noteU = s.get(scene.noteU);
  const rowDimU = s.get(scene.rowDimU);
  const fanU = s.get(scene.fanU);
  const countU = s.get(scene.countU);
  const countOutU = s.get(scene.countOutU);
  const simU = s.get(scene.simU);
  const simOutU = s.get(scene.simOutU);
  const focusU = s.get(scene.focusU);
  const ringU = s.get(scene.ringU);
  const retraceU = s.get(scene.retraceU);
  const laneU = s.get(scene.laneU);
  const barU = s.get(scene.barU);
  const treeU = s.get(scene.treeU);
  const edgeU = s.get(scene.edgeU);
  const swapU = s.get(scene.swapU);
  const uctU = s.get(scene.uctU);
  const ruleU = s.get(scene.ruleU);
  const ruleOutU = s.get(scene.ruleOutU);
  const stageDimU = s.get(scene.stageDimU);
  const rowOutU = s.get(scene.rowOutU);
  const panelU = s.get(scene.panelU);
  const twinU = s.get(scene.twinU);
  const eqU = s.get(scene.eqU);
  const diffU = s.get(scene.diffU);
  const endU = s.get(scene.endU);
  const cardU = s.get(scene.cardU);
  const glowU = s.get(scene.glowU);
  const proposalU = s.get(scene.proposalU);
  const builtU = s.get(scene.builtU);

  const stage = (1 - endU) * lerp(1, 0.12, stageDimU);
  const rowOpacity = (1 - endU) * (1 - rowOutU) * lerp(1, 0.12, rowDimU);
  const phase = ((loopU % 4) + 4) % 4;
  const chipGlow = (k: number) => {
    const d = Math.abs(phase - k);
    return clamp01(1 - Math.min(d, 4 - d)) * loopOnU;
  };
  const marker = loopOnU > 0 ? markerAt(phase) : null;
  const noteW = (k: number) => clamp01(1 - Math.abs(noteU - k) * 2.5) * (1 - endU);
  const focusOne = clamp01(1 - Math.abs(focusU - 1)); // one seed in focus
  const focusLanes = clamp01(1 - Math.abs(focusU - 2)); // sixteen lanes in focus
  const focus = Math.max(focusOne, focusLanes);
  const walkPts = (w: Walk): Pt[] => (treeU <= 0 ? w.fan : treeU >= 1 ? w.tree : w.fan.map((p, k): Pt => [lerp(p[0], w.tree[k][0], treeU), lerp(p[1], w.tree[k][1], treeU)]));
  const thin = lerp(1, 0.35, edgeU); // once the tree's own edges are drawn, the walks under them recede
  const green = WALKS[GREEN];
  const greenEnd = green.fan[STEPS];

  return (
    <>
      <rect width={1280} height={720} fill={colors.BG} />
      <Heading title="One fork, a hundred walks, then a tree" sub="src/sim/loop.js · seeds from a fork: ticket E3-T75 · the walks are schematic" opacity={headU} />

      <Camera {...s.get(scene.cam)}>
        {/* ---- the trunk and the fork point ---- */}
        <Fade u={stage}>
          <GoldenTape x={TAPE.x} y={TAPE.y} w={TAPE.w} h={TAPE.h} ticks={10} reveal={tapeU} dimAfter={forkU > 0 ? FORK_AT : undefined} />
          <text x={TAPE.x} y={TAPE.y - 11} fill={colors.MUTED} fontSize={14} opacity={seg(tapeU, 0.5, 1)}>
            the golden run
          </text>
          <g opacity={clamp01(forkU)}>
            <line x1={FX} x2={FX} y1={TAPE.y - 7} y2={TAPE.y + TAPE.h + 7} stroke={FORK} strokeWidth={2.5} />
            <text x={FX + 30} y={TAPE.y + TAPE.h + 24} textAnchor="end" fill={FORK} fontSize={14} fontFamily={MONO}>
              --at answered:3
            </text>
          </g>
          <Fade u={1 - askOutU}>
            <line x1={FX + 14} x2={FX + 14 + 64 * askU} y1={FY} y2={FY} stroke={FORK} strokeWidth={2} strokeDasharray="6 5" />
            <text x={FX + 90} y={FY + 5} fill={FORK} fontSize={15} opacity={seg(askU, 0.6, 1)}>
              what happens next?
            </text>
          </Fade>
        </Fade>

        {/* ---- the loop's four functions ---- */}
        <Fade u={rowOpacity}>
          <Tag x={166} y={ROW_Y} built opacity={tagU} />
          {/* go around again */}
          <g opacity={seg(rowU, 3.2, 4) * 0.8}>
            <path
              d={`M ${RET_X0} ${ROW_Y + 17} L ${RET_X0} ${RET_Y} L ${RET_X1} ${RET_Y} L ${RET_X1} ${ROW_Y + 22}`}
              fill="none"
              stroke={colors.MUTED}
              strokeWidth={1.5}
            />
            <path d={`M ${RET_X1 - 5} ${ROW_Y + 26} L ${RET_X1} ${ROW_Y + 18} L ${RET_X1 + 5} ${ROW_Y + 26} Z`} fill={colors.MUTED} />
          </g>
          {LOOP_CHIPS.map((c, k) => {
            const inU = seg(rowU, k, k + 0.8);
            if (inU <= 0) return null;
            const glow = chipGlow(k);
            const isChoose = k === 1;
            const idea = isChoose ? swapU : 0;
            const stroke = idea > 0.5 ? IDEA : glow > 0.05 ? colors.TEXT : FORK;
            return (
              <g key={c.name} opacity={inU}>
                {k < 3 && (
                  <g opacity={0.8}>
                    <line x1={chipR(k) + 4} x2={chipL(k + 1) - 10} y1={ROW_Y} y2={ROW_Y} stroke={colors.MUTED} strokeWidth={1.5} />
                    <path d={`M ${chipL(k + 1) - 11} ${ROW_Y - 5} L ${chipL(k + 1) - 3} ${ROW_Y} L ${chipL(k + 1) - 11} ${ROW_Y + 5} Z`} fill={colors.MUTED} />
                  </g>
                )}
                {glow > 0 && <rect x={chipL(k) - 4} y={ROW_Y - 21} width={c.w + 8} height={42} rx={11} fill={idea > 0.5 ? IDEA : FORK} opacity={0.3 * glow} />}
                <Chip x={c.x} y={ROW_Y} w={c.w} text={c.name} mono color={stroke} textColor={idea > 0.5 ? IDEA : colors.TEXT} dashed={idea > 0.5} weight={glow > 0.5 ? 700 : 500} />
              </g>
            );
          })}
          {marker && <circle cx={marker[0]} cy={marker[1]} r={4.5} fill={colors.TEXT} opacity={loopOnU} />}
          <text x={LOOP_CHIPS[1].x} y={ROW_Y - 30} textAnchor="middle" fill={colors.TEXT} fontSize={14} opacity={seedLblU * (1 - seedOutU)}>
            a seeded pick
          </text>
          <Fade u={swapU}>
            <Tag x={LOOP_CHIPS[1].x} y={ROW_Y - 40} built={false} />
            <text x={LOOP_CHIPS[1].x + 62} y={ROW_Y - 35} fill={IDEA} fontSize={14}>
              swap choose for a tree policy: not written yet
            </text>
          </Fade>
        </Fade>

        {/* ---- candidates: spoken order, then sorted by name ---- */}
        <Fade u={(1 - candOutU) * stage}>
          <path
            d={`M 318 ${ROW_Y + 17} L 318 ${candY(0) - 8} Q 318 ${candY(0)} 310 ${candY(0)}`}
            fill="none"
            stroke={colors.MUTED}
            strokeWidth={1.5}
            opacity={seg(candU, 0, 0.5) * 0.8}
          />
          {CANDIDATES.map((c) => (
            <Chip
              key={c.name}
              x={CAND_X}
              y={lerp(candY(c.spoken), candY(c.sorted), sortU)}
              w={CAND_W}
              text={c.name}
              mono
              size={14}
              color={FORK}
              opacity={seg(candU, c.spoken, c.spoken + 1)}
            />
          ))}
          <g opacity={candNoteU}>
            <text x={CAND_X + CAND_W / 2 + 26} y={candY(1) - 6} fill={colors.TEXT} fontSize={15}>
              sorted by name:
            </text>
            <text x={CAND_X + CAND_W / 2 + 26} y={candY(1) + 15} fill={colors.MUTED} fontSize={15}>
              a name is an action's identity
            </text>
          </g>
        </Fade>

        {/* ---- the walks ---- */}
        <Fade u={stage}>
          {WALKS.map((w, rank) => {
            const isFirst = rank === FIRST;
            const u = isFirst ? firstU : seg(fanU, w.order * 0.62, w.order * 0.62 + 0.36);
            if (u <= 0) return null;
            const pts = walkPts(w);
            const inLane = LANES.includes(rank);
            const lit = Math.max(rank === RERUN ? focusOne : 0, inLane ? focusLanes : 0);
            const base = isFirst && fanU <= 0 ? 0.95 : 0.5;
            const opacity = lerp(lerp(base, 0.13, focus), 0.9, lit) * thin;
            const end = pts[STEPS];
            const dotU = isFirst ? seg(fanU, 0, 0.06) : seg(u, 0.94, 1);
            const pass = rank === GREEN;
            return (
              <g key={rank}>
                <path d={pathUpTo(pts, u * STEPS)} fill="none" stroke={FORK} strokeWidth={isFirst && fanU <= 0 ? 2.2 : 1.1} strokeLinejoin="round" opacity={opacity} />
                {dotU > 0 && <circle cx={end[0]} cy={end[1]} r={pass ? 5 : 3.2} fill={pass ? PASS : FAIL} opacity={dotU * lerp(lerp(0.9, 0.3, focus), 0.95, lit)} />}
              </g>
            );
          })}

          {/* the same seed, run again: a second pass over its own line */}
          {retraceU > 0 && focusOne > 0 && (
            <g opacity={focusOne}>
              <path d={pathUpTo(WALKS[RERUN].fan, retraceU * STEPS)} fill="none" stroke={colors.TEXT} strokeWidth={2.6} strokeLinejoin="round" />
              {retraceU < 1 && <circle cx={pointAt(WALKS[RERUN].fan, retraceU * STEPS)[0]} cy={pointAt(WALKS[RERUN].fan, retraceU * STEPS)[1]} r={5} fill={colors.TEXT} />}
            </g>
          )}
          {/* sixteen at once */}
          {focusLanes > 0 &&
            laneU > 0 &&
            laneU < 1 &&
            LANES.map((rank, i) => {
              const p = ((laneU * 4 + i * 0.045) % 1) * STEPS;
              const [x, y] = pointAt(WALKS[rank].fan, p);
              return <circle key={rank} cx={x} cy={y} r={4} fill={colors.TEXT} opacity={focusLanes} />;
            })}

          {/* the tree's own edges and nodes (the proposal's picture) */}
          <Fade u={edgeU}>
            {TREE_NODES.map((nd) => {
              const p = parentOf(nd);
              return (
                <line
                  key={nd.key}
                  x1={p.x}
                  y1={p.y}
                  x2={nd.x}
                  y2={nd.y}
                  stroke={FORK}
                  strokeWidth={edgeWidth(lerp(nd.seeded, nd.visits, uctU))}
                  strokeLinecap="round"
                  opacity={0.8}
                />
              );
            })}
            {TREE_NODES.map((nd) => (
              <circle key={nd.key} cx={nd.x} cy={nd.y} r={nd.depth === 1 ? 7 : 5} fill={colors.PANEL} stroke={FORK} strokeWidth={2} />
            ))}
            {(['0', '2'] as const).map((key) => {
              const nd = TREE.get(key) as TreeNode;
              const top = key === '0';
              return (
                <text key={key} x={nd.x - 16} y={top ? nd.y - 16 : nd.y + 30} textAnchor="end" fill={colors.TEXT} fontSize={14} fontFamily={MONO} opacity={seg(uctU, 0.5, 1)}>
                  {top ? `N ${nd.visits} · Q 0.31` : `N ${nd.visits} · Q 0.02`}
                </text>
              );
            })}
          </Fade>

          {/* the shared start, ringed */}
          <circle cx={FX} cy={FY} r={lerp(10, 20, ringU)} fill="none" stroke={colors.TEXT} strokeWidth={2.5} opacity={ringU * focusOne} />
          <circle cx={FX} cy={FY} r={7} fill={FORK} stroke={colors.BG} strokeWidth={2} opacity={clamp01(forkU)} />

          {/* what the hundred seeds found */}
          <Fade u={countU * (1 - countOutU)}>
            <text x={1140} y={436} fill={FAIL} fontSize={22} fontWeight={700}>
              99
            </text>
            <text x={1140} y={456} fill={FAIL} fontSize={14}>
              lost receipt
            </text>
            <text x={1140} y={greenEnd[1] + 5} fill={PASS} fontSize={14} fontWeight={600}>
              1 passed
            </text>
          </Fade>
          <text x={700} y={596} textAnchor="middle" fill={colors.TEXT} fontSize={13} fontFamily={MONO} opacity={simU * (1 - simOutU)}>
            {'SIM {"seeds":100,"failures":99,"kinds":{"lost receipt":99},"tracesHash":"df1b8070","firstFailingSeed":1}'}
          </text>

          {/* the selection rule */}
          <MathLabel
            tex={'\\mathrm{UCT}(s)=Q(s)+\\lambda\\sqrt{\\ln N_{\\text{parent}}(s)\\,/\\,N(s)}'}
            x={600}
            y={562}
            fontSize={19}
            anchor="middle"
            opacity={clamp01(ruleU) * (1 - ruleOutU)}
          />
          <text x={826} y={568} fill={colors.MUTED} fontSize={14} opacity={seg(ruleU, 1, 2) * (1 - ruleOutU)}>
            DeepSearch, Sec. 2 (λ = 2.0)
          </text>
        </Fade>

        {/* ---- corner notes, one per beat ---- */}
        <Fade u={noteW(1)}>
          <text x={NOTE_X} y={478} fill={colors.TEXT} fontSize={15}>
            the fork carries the session's
          </text>
          <text x={NOTE_X} y={499} fill={colors.TEXT} fontSize={15}>
            orders and stock
          </text>
        </Fade>
        <Fade u={noteW(2)}>
          <text x={NOTE_X} y={478} fill={colors.TEXT} fontSize={15} fontFamily={MONO}>
            --seeds 100
          </text>
          <text x={NOTE_X} y={499} fill={colors.MUTED} fontSize={15}>
            about 50 ms a seed
          </text>
        </Fade>
        <Fade u={noteW(3)}>
          <text x={NOTE_X} y={478} fill={colors.TEXT} fontSize={15}>
            every seed starts from this fork:
          </text>
          <text x={NOTE_X} y={499} fill={colors.TEXT} fontSize={15}>
            nothing leaks between walks
          </text>
          <text x={NOTE_X} y={532} fill={colors.MUTED} fontSize={14} opacity={seg(retraceU, 0.75, 1)}>
            run twice: the same trace, byte for byte
          </text>
        </Fade>
        <Fade u={noteW(4)}>
          <text x={NOTE_X} y={478} fill={colors.MUTED} fontSize={14}>
            1 at once
          </text>
          <rect x={NOTE_X} y={486} width={69.7 * BAR_SCALE * clamp01(barU)} height={12} rx={3} fill={colors.MUTED} />
          <text x={NOTE_X + 69.7 * BAR_SCALE + 10} y={497} fill={colors.TEXT} fontSize={14} fontFamily={MONO} opacity={seg(barU, 0.7, 1)}>
            69.7 ms a seed
          </text>
          <text x={NOTE_X} y={530} fill={colors.MUTED} fontSize={14} opacity={seg(barU, 1, 1.2)}>
            16 at once
          </text>
          <rect x={NOTE_X} y={538} width={9.2 * BAR_SCALE * seg(barU, 1, 2)} height={12} rx={3} fill={FORK} />
          <text x={NOTE_X + 9.2 * BAR_SCALE + 10} y={549} fill={colors.TEXT} fontSize={14} fontFamily={MONO} opacity={seg(barU, 1.7, 2)}>
            9.2 ms a seed
          </text>
          <text x={NOTE_X} y={580} fill={colors.MUTED} fontSize={13} opacity={seg(barU, 1.7, 2)}>
            measured on 16 cores
          </text>
        </Fade>
        <Fade u={noteW(5)}>
          <text x={NOTE_X} y={478} fill={colors.TEXT} fontSize={15}>
            walks that share an action
          </text>
          <text x={NOTE_X} y={499} fill={colors.TEXT} fontSize={15}>
            now share an edge
          </text>
        </Fade>
        <Fade u={noteW(6)}>
          <text x={NOTE_X} y={478} fill={colors.MUTED} fontSize={15}>
            visit counts and scores
          </text>
          <text x={NOTE_X} y={499} fill={colors.MUTED} fontSize={15}>
            are schematic
          </text>
        </Fade>

        {/* ---- one fork, run twice: an opaque panel over a quiet stage ---- */}
        <Fade u={panelU * (1 - endU)}>
          <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={16} fill={colors.PANEL} stroke={colors.MUTED} strokeWidth={1.2} />
          <text x={PANEL.x + PANEL.w / 2} y={PANEL.y + 40} textAnchor="middle" fill={colors.TEXT} fontSize={18} fontWeight={700}>
            one fork, run twice with the same actions
          </text>
          {[TWIN_A, TWIN_B].map((pts, i) => (
            <g key={i}>
              <path d={pathUpTo(pts, twinU * 4)} fill="none" stroke={FORK} strokeWidth={2.6} strokeLinejoin="round" />
              <circle cx={pts[0][0]} cy={pts[0][1]} r={7} fill={FORK} />
              {twinU >= 1 && <circle cx={pts[4][0]} cy={pts[4][1]} r={5} fill={FORK} />}
            </g>
          ))}
          <g opacity={eqU}>
            <text x={836} y={418} textAnchor="middle" fill={PASS} fontSize={40} fontWeight={700}>
              =
            </text>
            <text x={868} y={412} fill={PASS} fontSize={16} fontWeight={600}>
              the same bytes
            </text>
          </g>
          {diffU > 0 && (
            <g>
              <path d={pathUpTo(TWIN_C, 1 + diffU * 3)} fill="none" stroke={FORK} strokeWidth={2} strokeDasharray="6 5" strokeLinejoin="round" opacity={0.9} />
              <circle cx={TWIN_C[1][0]} cy={TWIN_C[1][1]} r={9} fill="none" stroke={colors.TEXT} strokeWidth={2} opacity={seg(diffU, 0, 0.2)} />
              <text x={PANEL.x + PANEL.w / 2} y={PANEL.y + PANEL.h - 14} textAnchor="middle" fill={colors.MUTED} fontSize={15} opacity={seg(diffU, 0.5, 1)}>
                a walk only differs where its choice differed
              </text>
            </g>
          )}
        </Fade>
      </Camera>

      {/* ---- line four of the loop ---- */}
      <LoopCard x={150} y={190} active={[4]} done={[3]} opacity={cardU} glow={glowU} />
      <Fade u={proposalU}>
        <Tag x={730} y={292} built={false} />
        <text x={790} y={297} fill={colors.TEXT} fontSize={17}>
          swapping choose for a tree policy
        </text>
        <text x={790} y={322} fill={colors.MUTED} fontSize={15}>
          not written yet
        </text>
      </Fade>
      <Fade u={builtU}>
        <Tag x={738} y={402} built />
        <text x={806} y={407} fill={colors.TEXT} fontSize={17}>
          seeds from a fork, on a worker
        </text>
        <text x={806} y={432} fill={colors.MUTED} fontSize={15} fontFamily={MONO}>
          src/sim/from-fork.js · E3-T75
        </text>
      </Fade>
    </>
  );
}

export const vizScene = () => scene;

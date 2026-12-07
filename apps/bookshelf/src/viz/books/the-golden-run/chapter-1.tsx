// Chapter 1 — Search Is Cheap in Text
//
// Source: Wu, Xuan, Qi, Lu, Tu, Li, Choi, "DeepSearch: Overcome the Bottleneck of Reinforcement Learning with
// Verifiable Rewards via Monte Carlo Tree Search", https://arxiv.org/abs/2509.25454 (v1, 29 Sep 2025).
//   Sec. 2: root = question x, child = one reasoning step, state o_i = x + s_1 .. s_{i-1}; 8 children per expanded
//           node (App. B.2); terminal reward +1 / -1; backup q(s_i) += gamma(i, l) * q(s_end), gamma = max(i/l, gamma_min).
//   Sec. 3.1: D_hard = { x : Pass1@K(x) < delta }, K = 4, delta "typically set to 25%", re-filtered after each phase.
//   Sec. 3.2: replay buffer of (x, t_correct); a cached problem trains on t_cached plus a few direct rollouts.
//   Table 2: 62.95% average for 330 GPU hours; extended training 1,883.2 GPU hours for 62.02%.
//
// Beat sheet. One machine: a grid of training problems (left) and a search tree grown from one hard problem (right).
//  1. The grid fills: one cell per problem, coloured by how many of 4 samples the checker accepted. (Schematic data.)
//  2. Push in on one hard cell: four samples leave it, four fail. No signal.
//  3. Pull back: the same problem becomes the root of a tree. Nodes are reasoning steps; the tree grows lopsided,
//     the way a search spends its budget (3 children drawn per node; the paper expands 8).
//  4. Leaves are checked: one +1, the rest -1. The +1 travels back up its path with shrinking credit.
//  5. The filter: every cell with at least one correct sample dims. The hard set stays lit.
//  6. Two more rounds: part of the hard set is solved and dims. The count falls.
//  7. The winning path drops into the replay buffer; the tree dims and a cached problem keeps only its saved path
//     plus two quick samples.
//  8. Results on an opaque panel: two bars for GPU hours, with the reported accuracies.
//  9. The path to one node lights in gold and is spelled out as a strip of text: the state is a prefix.
// 10. Everything but the strip clears: the next chapter has no prefix.
import { CAMERA_HOME, Camera, MathLabel, Timeline, cameraInterp, colors, ease, mulberry32 } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { Chip, FAIL, FORK, Fade, GOLD, Heading, MONO, PASS, clamp01, lerp, narrator, seg } from './kit';

// ---- the training set (schematic): 140 problems, each sampled K = 4 times ---------------------------------
const ROWS = 10;
const COLS = 14;
const CELL = 24;
const PITCH = 28;
const GX = 70;
const GY = 176;
const SPOT = { r: 4, c: 13 }; // the hard problem the tree grows from
const rand = mulberry32(11);

interface Problem {
  r: number;
  c: number;
  /** correct samples out of 4 under the base policy */
  pass: number;
  /** round after which a hard problem leaves the hard set (0 = never hard, 9 = still hard at the end) */
  leaves: number;
}
const PROBLEMS: Problem[] = [];
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const a = rand();
    const b = rand();
    const spot = r === SPOT.r && c === SPOT.c;
    const pass = spot ? 0 : a < 0.34 ? 0 : a < 0.52 ? 1 : a < 0.7 ? 2 : a < 0.86 ? 3 : 4;
    const leaves = pass > 0 ? 0 : spot ? 9 : b < 0.38 ? 1 : b < 0.66 ? 2 : 9;
    PROBLEMS.push({ r, c, pass, leaves });
  }
}
const TOTAL = PROBLEMS.length;
const HARD = [0, 1, 2].map((round) => PROBLEMS.filter((p) => p.pass === 0 && p.leaves > round).length);
const cellX = (c: number) => GX + c * PITCH;
const cellY = (r: number) => GY + r * PITCH;
const SPOT_X = cellX(SPOT.c) + CELL / 2;
const SPOT_Y = cellY(SPOT.r) + CELL / 2;

// ---- four plain samples from the hard problem (beat 2) -----------------------------------------------------
const SAMPLE_Y = [SPOT_Y - 66, SPOT_Y - 22, SPOT_Y + 22, SPOT_Y + 66];
const SAMPLE_X0 = SPOT_X + 26;
const SAMPLE_X1 = 760;

// ---- the search tree (beats 3, 4, 7, 9) -------------------------------------------------------------------
interface Node {
  id: string;
  x: number;
  y: number;
  parent?: string;
  /** leaf = reached an answer; frontier = not expanded yet */
  kind: 'inner' | 'leaf' | 'frontier';
  ok?: boolean;
}
const NODES: Node[] = [
  { id: 'R', x: 900, y: 172, kind: 'inner' },
  { id: 'A', x: 740, y: 264, parent: 'R', kind: 'inner' },
  { id: 'B', x: 900, y: 264, parent: 'R', kind: 'frontier' },
  { id: 'C', x: 1060, y: 264, parent: 'R', kind: 'inner' },
  { id: 'A1', x: 664, y: 356, parent: 'A', kind: 'frontier' },
  { id: 'A2', x: 740, y: 356, parent: 'A', kind: 'inner' },
  { id: 'A3', x: 816, y: 356, parent: 'A', kind: 'frontier' },
  { id: 'C1', x: 1000, y: 356, parent: 'C', kind: 'inner' },
  { id: 'C2', x: 1064, y: 356, parent: 'C', kind: 'frontier' },
  { id: 'C3', x: 1128, y: 356, parent: 'C', kind: 'frontier' },
  { id: 'A2a', x: 688, y: 448, parent: 'A2', kind: 'leaf', ok: false },
  { id: 'A2b', x: 740, y: 448, parent: 'A2', kind: 'leaf', ok: true },
  { id: 'A2c', x: 792, y: 448, parent: 'A2', kind: 'leaf', ok: false },
  { id: 'C1a', x: 948, y: 448, parent: 'C1', kind: 'leaf', ok: false },
  { id: 'C1b', x: 1000, y: 448, parent: 'C1', kind: 'leaf', ok: false },
  { id: 'C1c', x: 1052, y: 448, parent: 'C1', kind: 'leaf', ok: false },
];
const BY_ID = new Map(NODES.map((n) => [n.id, n]));
const node = (id: string) => BY_ID.get(id) as Node;
const WIN = ['R', 'A', 'A2', 'A2b']; // the path that reaches a correct answer
const onWin = (id: string) => WIN.includes(id);
// gamma(i, l) = i / l on a path of l = 3 steps: the step nearest the answer keeps the whole reward.
const CREDIT: Record<string, string> = { A: '+0.33', A2: '+0.67' };

// ---- results (beat 8): Table 2 of the paper ------------------------------------------------------------------
const GPU_SEARCH = 330;
const GPU_LONGER = 1883.2;
const BAR_X = 330;
const BAR_W = 560; // width of the longer bar
const PREFIX_Y = 330; // the prefix panel sits where the grid was

export function buildScene() {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const headU = tl.channel('headU', 0);
  const gridU = tl.channel('gridU', 0); // cells fill in
  const keyU = tl.channel('keyU', 0); // the colour key under the grid
  const spotU = tl.channel('spotU', 0); // ring on the hard problem
  const rollU = tl.channel('rollU', 0); // four plain samples run out and fail
  const rollOutU = tl.channel('rollOutU', 0); // ...and clear
  const treeU = tl.channel('treeU', 0); // the tree grows
  const markU = tl.channel('markU', 0); // leaves are checked
  const backU = tl.channel('backU', 0); // the reward travels back up
  const creditOutU = tl.channel('creditOutU', 0); // the credit labels and the formula leave
  const gridDimU = tl.channel('gridDimU', 0); // the grid steps back while the tree has the stage
  const treeDimU = tl.channel('treeDimU', 0); // the tree steps back
  const filterU = tl.channel('filterU', 0); // solved-sometimes cells dim
  const roundU = tl.channel('roundU', 0); // 0..2: later rounds solve part of the hard set
  const buffU = tl.channel('buffU', 0); // the winning path drops into the buffer
  const buffOutU = tl.channel('buffOutU', 0); // the buffer leaves
  const cachedU = tl.channel('cachedU', 0); // a cached problem: saved path + quick samples
  const resU = tl.channel('resU', 0); // results panel
  const bar1U = tl.channel('bar1U', 0); // GPU hours with search
  const bar2U = tl.channel('bar2U', 0); // GPU hours training longer
  const prefU = tl.channel('prefU', 0); // the path as a strip of text
  const endU = tl.channel('endU', 0); // everything but the strip clears

  const n = narrator(tl);

  // BEAT 1: the grid and the one mark
  const c1 = n.line(
    'Start with a way of training language models called reinforcement learning with verifiable rewards. The model answers a math problem, a checker marks it right or wrong, and that mark is the whole lesson.',
  );
  tl.tween(headU, 1, { at: c1 + 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(gridU, 1, { at: c1 + 0.6, dur: 4.2, ease: ease.linear });
  tl.tween(keyU, 1, { at: c1 + 5.2, dur: 0.8, ease: ease.enter });

  // BEAT 2: a hard problem gets four samples and four failures
  const c2 = n.line(
    'A paper called Deep Search argues that this stalls, because each problem only gets a few samples. On a hard problem every sample fails, and failure alone teaches very little.',
  );
  tl.tween(spotU, 1, { at: c2 + 0.4, dur: 0.6, ease: ease.pop });
  tl.tween(cam, { x: 430, y: 320, k: 1.3 }, { at: c2 + 0.5, dur: 1.5, ease: ease.move });
  tl.tween(rollU, 1, { at: c2 + 4.6, dur: 3.4, ease: ease.linear });

  // BEAT 3: the same problem becomes the root of a tree
  const c3 = n.line(
    'Its fix is to move tree search into training. The question is the root, each child is one more step of reasoning, and the model proposes eight next steps from every node it expands.',
  );
  tl.tween(rollOutU, 1, { at: c3 + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: c3 + 0.3, dur: 1.5, ease: ease.move });
  tl.tween(treeU, 1, { at: c3 + 1.6, dur: 8.0, ease: ease.linear });

  // BEAT 4: check the leaves, send the reward back up
  const c4 = n.line(
    'When a branch reaches an answer, the checker scores it plus one or minus one. That score flows back up the path, and the steps closest to the answer get the largest share.',
  );
  tl.tween(cam, { x: 900, y: 345, k: 1.22 }, { at: c4 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(gridDimU, 1, { at: c4 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(markU, 1, { at: c4 + 1.6, dur: 2.2, ease: ease.linear });
  tl.tween(backU, 1, { at: c4 + 5.4, dur: 4.2, ease: ease.linear });

  // BEAT 5: spend search only on the hard set
  const c5 = n.line(
    "Searching costs far more than sampling, so the paper spends it only where it's needed. It tests each problem four times, and keeps the ones the model solves less than a quarter of the time.",
  );
  tl.tween(cam, { x: 400, y: 335, k: 1.25 }, { at: c5 + 0.3, dur: 1.6, ease: ease.move });
  tl.tween(gridDimU, 0, { at: c5 + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(creditOutU, 1, { at: c5 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(treeDimU, 1, { at: c5 + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(filterU, 1, { at: c5 + 5.6, dur: 2.2, ease: ease.move });

  // BEAT 6: the set shrinks round by round
  const c6 = n.line('After each round of training it tests the hard set again, and the set shrinks. The search follows whatever is still unsolved.');
  tl.tween(roundU, 1, { at: c6 + 1.0, dur: 2.4, ease: ease.move });
  tl.tween(roundU, 2, { at: c6 + 4.6, dur: 2.4, ease: ease.move });

  // BEAT 7: the replay buffer
  const c7 = n.line(
    'Solutions the search finds go into a replay buffer. Next round, a cached problem gets its saved solution and a few quick samples, in place of a whole new tree.',
  );
  tl.tween(cam, { x: 900, y: 350, k: 1.2 }, { at: c7 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(gridDimU, 1, { at: c7 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(treeDimU, 0, { at: c7 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(buffU, 1, { at: c7 + 1.4, dur: 2.2, ease: ease.move });
  tl.tween(cachedU, 1, { at: c7 + 5.4, dur: 2.0, ease: ease.move });

  // BEAT 8: what it bought
  const c8 = n.line(
    'The paper reports sixty-two point nine five percent average accuracy across six math benchmarks, for three hundred thirty GPU hours. Simply training longer took nearly nineteen hundred, and scored lower.',
  );
  tl.tween(cam, CAMERA_HOME, { at: c8 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(resU, 1, { at: c8 + 0.4, dur: 0.9, ease: ease.enter });
  tl.tween(bar1U, 1, { at: c8 + 5.2, dur: 1.6, ease: ease.draw });
  tl.tween(bar2U, 1, { at: c8 + 9.2, dur: 2.2, ease: ease.draw });

  // BEAT 9: why it was affordable: the state is text
  const c9 = n.line(
    "Now notice what made that affordable. A node in the tree is just the question plus the steps so far. It's text, so returning to any node means sending the same text again.",
  );
  tl.tween(resU, 0, { at: c9 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cachedU, 0, { at: c9 + 0.1, dur: 0.8, ease: ease.move });
  tl.set(buffOutU, 1, c9 - 0.5); // hidden behind the results panel, so it never plays backwards
  tl.tween(prefU, 1, { at: c9 + 3.0, dur: 3.0, ease: ease.linear });
  tl.tween(prefU, 2, { at: c9 + 8.4, dur: 0.8, ease: ease.enter });

  // BEAT 10: hand off
  const last = "Hold on to that. An agent working inside real software doesn't get it for free, and that's the next chapter.";
  const c10 = n.line(last, 0.6);
  tl.tween(endU, 1, { at: c10 + 0.2, dur: 1.6, ease: ease.move });
  tl.hold(n.now, 0.8);

  return { tl, cam, headU, gridU, keyU, spotU, rollU, rollOutU, treeU, markU, backU, treeDimU, filterU, roundU, creditOutU, gridDimU, buffU, buffOutU, cachedU, resU, bar1U, bar2U, prefU, endU };
}

const scene = buildScene();

// A node's place in the growth order: parents before children, the lopsided way a search expands.
const ORDER = ['R', 'A', 'B', 'C', 'A1', 'A2', 'A3', 'C1', 'C2', 'C3', 'A2a', 'A2b', 'A2c', 'C1a', 'C1b', 'C1c'];
const growth = (id: string, treeU: number) => {
  const i = ORDER.indexOf(id);
  return seg(treeU, i / (ORDER.length + 1), (i + 1.6) / (ORDER.length + 1));
};

export function Render({ s }: { s: SceneState }) {
  const headU = s.get(scene.headU);
  const gridU = s.get(scene.gridU);
  const keyU = s.get(scene.keyU);
  const spotU = s.get(scene.spotU);
  const rollU = s.get(scene.rollU);
  const rollOutU = s.get(scene.rollOutU);
  const treeU = s.get(scene.treeU);
  const markU = s.get(scene.markU);
  const backU = s.get(scene.backU);
  const creditOutU = s.get(scene.creditOutU);
  const gridDimU = s.get(scene.gridDimU);
  const treeDimU = s.get(scene.treeDimU);
  const filterU = s.get(scene.filterU);
  const roundU = s.get(scene.roundU);
  const buffU = s.get(scene.buffU);
  const buffOutU = s.get(scene.buffOutU);
  const cachedU = s.get(scene.cachedU);
  const resU = s.get(scene.resU);
  const bar1U = s.get(scene.bar1U);
  const bar2U = s.get(scene.bar2U);
  const prefU = s.get(scene.prefU);
  const endU = s.get(scene.endU);

  const resIn = clamp01(resU); // panel in
  // the +1 travelling back up the winning path, leaf to root
  const BACK = ['A2b', 'A2', 'A', 'R'].map(node);
  const backF = clamp01(backU) * 3;
  const backK = Math.min(2, Math.floor(backF));
  const backX = lerp(BACK[backK].x, BACK[backK + 1].x, backF - backK);
  const backY = lerp(BACK[backK].y, BACK[backK + 1].y, backF - backK);
  const stage = (1 - endU) * lerp(1, 0.1, resIn); // everything behind the results panel is a whisper
  const gridOpacity = stage * lerp(1, 0.14, gridDimU) * (1 - seg(prefU, 0, 0.15));
  const treeOpacity = stage * lerp(1, 0.14, treeDimU);
  const hardNow = roundU < 0.5 ? HARD[0] : roundU < 1.5 ? HARD[1] : HARD[2];
  const prefixPath = prefU > 0; // gold path R -> A -> A2 while the prefix is spelled out

  return (
    <>
      <rect width={1280} height={720} fill={colors.BG} />
      <Heading
        title="Deep Search: tree search inside the training loop"
        sub="Wu et al., arXiv 2509.25454 · the grid and the tree are schematic"
        opacity={headU * (1 - endU) * (1 - resIn)}
      />

      <Camera {...s.get(scene.cam)}>
        {/* ---- the training set ---- */}
        <Fade u={gridOpacity}>
          {PROBLEMS.map((p, i) => {
            const inU = clamp01(gridU * (TOTAL + 12) - i);
            if (inU <= 0) return null;
            const hard = p.pass === 0;
            const solved = hard && p.leaves < 9 ? seg(roundU, p.leaves - 0.9, p.leaves - 0.2) : 0;
            const dim = hard ? lerp(1, 0.16, seg(solved, 0.55, 1)) : lerp(1, 0.14, filterU);
            const x = cellX(p.c);
            const y = cellY(p.r);
            return (
              <g key={i} opacity={inU * dim}>
                {hard ? (
                  <>
                    <rect x={x} y={y} width={CELL} height={CELL} rx={4} fill={FAIL} opacity={0.9 * (1 - solved)} />
                    <rect x={x} y={y} width={CELL} height={CELL} rx={4} fill={PASS} opacity={0.85 * solved} />
                  </>
                ) : (
                  <rect x={x} y={y} width={CELL} height={CELL} rx={4} fill={PASS} opacity={0.25 + 0.17 * p.pass} />
                )}
              </g>
            );
          })}
          <text x={GX} y={GY - 16} fill={colors.TEXT} fontSize={16} fontWeight={600} opacity={keyU}>
            training set: one cell is one problem
          </text>
          <g opacity={keyU * (1 - seg(filterU, 0, 0.3))}>
            <rect x={GX} y={GY + ROWS * PITCH + 14} width={16} height={16} rx={3} fill={FAIL} opacity={0.9} />
            <text x={GX + 24} y={GY + ROWS * PITCH + 27} fill={colors.MUTED} fontSize={14}>
              0 of 4 samples correct
            </text>
            <rect x={GX + 200} y={GY + ROWS * PITCH + 14} width={16} height={16} rx={3} fill={PASS} opacity={0.75} />
            <text x={GX + 224} y={GY + ROWS * PITCH + 27} fill={colors.MUTED} fontSize={14}>
              1 to 4 correct
            </text>
          </g>
          <g opacity={seg(filterU, 0.4, 1)}>
            <text x={GX} y={GY + ROWS * PITCH + 28} fill={FAIL} fontSize={16} fontWeight={600}>
              hard set: {hardNow} of {TOTAL} problems
            </text>
            <text x={GX + 388} y={GY + ROWS * PITCH + 28} textAnchor="end" fill={colors.MUTED} fontSize={14}>
              {roundU < 0.5 ? 'before training' : roundU < 1.5 ? 'after round 1' : 'after round 2'}
            </text>
          </g>
          <MathLabel
            tex={'\\mathcal{D}_{\\text{hard}}=\\{\\,x:\\ \\text{Pass1@}K(x)<\\delta\\,\\}\\qquad K=4,\\ \\ \\delta=25\\%'}
            x={GX + 194}
            y={GY + ROWS * PITCH + 62}
            fontSize={17}
            anchor="middle"
            opacity={filterU}
          />
          {/* ring on the hard problem the tree grows from */}
          <rect
            x={cellX(SPOT.c) - 5}
            y={cellY(SPOT.r) - 5}
            width={CELL + 10}
            height={CELL + 10}
            rx={7}
            fill="none"
            stroke={colors.TEXT}
            strokeWidth={2.5}
            opacity={spotU}
          />
        </Fade>

        {/* ---- four plain samples, four failures ---- */}
        <Fade u={(1 - rollOutU) * stage}>
          {SAMPLE_Y.map((y, k) => {
            const u = seg(rollU, k * 0.2, k * 0.2 + 0.36);
            if (u <= 0) return null;
            const x1 = lerp(SAMPLE_X0, SAMPLE_X1, u);
            return (
              <g key={k}>
                <path
                  d={`M ${SPOT_X + 14} ${SPOT_Y} C ${SPOT_X + 50} ${SPOT_Y}, ${SAMPLE_X0 + 10} ${y}, ${SAMPLE_X0 + 50} ${y} L ${Math.max(SAMPLE_X0 + 50, x1)} ${y}`}
                  fill="none"
                  stroke={colors.MUTED}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                <g opacity={seg(u, 0.92, 1)}>
                  <circle cx={SAMPLE_X1 + 22} cy={y} r={13} fill={colors.PANEL} stroke={FAIL} strokeWidth={2} />
                  <path d={`M ${SAMPLE_X1 + 16} ${y - 6} l 12 12 M ${SAMPLE_X1 + 28} ${y - 6} l -12 12`} stroke={FAIL} strokeWidth={2.5} strokeLinecap="round" />
                </g>
              </g>
            );
          })}
          <text x={(SAMPLE_X0 + SAMPLE_X1) / 2 + 30} y={SAMPLE_Y[3] + 46} textAnchor="middle" fill={colors.MUTED} fontSize={15} opacity={seg(rollU, 0.9, 1)}>
            four samples, four failures: nothing to learn from
          </text>
        </Fade>

        {/* ---- the search tree ---- */}
        <Fade u={treeOpacity}>
          {/* the hard problem is the root */}
          <path
            d={`M ${SPOT_X + 14} ${SPOT_Y} C ${SPOT_X + 150} ${SPOT_Y}, ${node('R').x - 220} ${node('R').y}, ${node('R').x - 16} ${node('R').y}`}
            fill="none"
            stroke={colors.MUTED}
            strokeWidth={1.5}
            strokeDasharray="5 5"
            opacity={growth('R', treeU) * 0.7}
          />
          {NODES.filter((nd) => nd.parent).map((nd) => {
            const p = node(nd.parent as string);
            const u = growth(nd.id, treeU);
            if (u <= 0) return null;
            const win = onWin(nd.id) && markU >= 1;
            const backLit = win ? seg(backU, 0, 0.2) : 0;
            const cachedDim = onWin(nd.id) ? 1 : lerp(1, 0.14, cachedU);
            const gold = prefixPath && (nd.id === 'A' || nd.id === 'A2') ? seg(prefU, 0, 0.5) : 0;
            return (
              <line
                key={nd.id}
                x1={p.x}
                y1={p.y}
                x2={lerp(p.x, nd.x, u)}
                y2={lerp(p.y, nd.y, u)}
                stroke={gold > 0 ? GOLD : backLit > 0 ? PASS : FORK}
                strokeWidth={lerp(1.8, 3.4, Math.max(backLit, gold))}
                opacity={(nd.kind === 'frontier' ? 0.45 : 0.85) * cachedDim}
              />
            );
          })}
          {NODES.map((nd) => {
            const u = growth(nd.id, treeU);
            if (u <= 0) return null;
            const isLeaf = nd.kind === 'leaf';
            const leafIndex = isLeaf ? NODES.filter((m) => m.kind === 'leaf').indexOf(nd) : 0;
            const mark = isLeaf ? seg(markU, leafIndex / 7, (leafIndex + 1.5) / 7) : 0;
            const cachedDim = onWin(nd.id) ? 1 : lerp(1, 0.14, cachedU);
            const gold = prefixPath && ['R', 'A', 'A2'].includes(nd.id) ? seg(prefU, 0, 0.5) : 0;
            const stroke = gold > 0 ? GOLD : isLeaf && mark > 0 ? (nd.ok ? PASS : FAIL) : FORK;
            return (
              <g key={nd.id} opacity={u * cachedDim}>
                <circle
                  cx={nd.x}
                  cy={nd.y}
                  r={nd.id === 'R' ? 15 : nd.kind === 'frontier' ? 9 : 11}
                  fill={colors.PANEL}
                  stroke={stroke}
                  strokeWidth={nd.kind === 'frontier' ? 1.5 : 2.4}
                  strokeDasharray={nd.kind === 'frontier' ? '3 3' : undefined}
                  opacity={nd.kind === 'frontier' ? 0.6 : 1}
                />
                {isLeaf && mark > 0 && (
                  <g opacity={mark}>
                    <text x={nd.x} y={nd.y + 34} textAnchor="middle" fill={nd.ok ? PASS : FAIL} fontSize={15} fontFamily={MONO} fontWeight={600}>
                      {nd.ok ? '+1' : '−1'}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          <text x={node('R').x} y={node('R').y + 5} textAnchor="middle" fill={colors.TEXT} fontSize={15} fontStyle="italic" opacity={growth('R', treeU)}>
            x
          </text>
          <text x={node('R').x + 28} y={node('R').y - 12} fill={colors.MUTED} fontSize={14} opacity={growth('R', treeU) * (1 - cachedU)}>
            the question
          </text>
          <g opacity={seg(treeU, 0.3, 0.45) * (1 - seg(backU, 0, 0.1)) * (1 - cachedU)}>
            <text x={1160} y={290} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
              one node is one
            </text>
            <text x={1160} y={310} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
              more reasoning step
            </text>
          </g>
          <text x={900} y={530} textAnchor="middle" fill={colors.MUTED} fontSize={14} opacity={seg(treeU, 0.8, 1) * (1 - seg(backU, 0, 0.15))}>
            3 children drawn per node; the paper expands 8
          </text>

          {/* the reward travelling back up the winning path */}
          {backU > 0 && backU < 1 && <circle cx={backX} cy={backY} r={7} fill={PASS} />}
          {(['A2', 'A'] as const).map((id, k) => {
            const u = seg(backU, (k + 1) * 0.33, (k + 1) * 0.33 + 0.12) * (1 - creditOutU);
            if (u <= 0) return null;
            const nd = node(id);
            return (
              <text key={id} x={nd.x - 18} y={nd.y + 5} textAnchor="end" fill={PASS} fontSize={15} fontFamily={MONO} fontWeight={600} opacity={u}>
                {CREDIT[id]}
              </text>
            );
          })}
          <MathLabel
            tex={'q(s_i)\\ \\mathrel{+}=\\ \\gamma(i,l)\\,q(s_{\\text{end}}),\\qquad \\gamma(i,l)=\\max(i/l,\\ \\gamma_{\\min})'}
            x={900}
            y={526}
            fontSize={17}
            anchor="middle"
            opacity={seg(backU, 0.3, 0.5) * (1 - creditOutU)}
          />

          {/* the replay buffer */}
          <Fade u={seg(buffU, 0, 0.3) * (1 - buffOutU)}>
            <rect x={650} y={496} width={500} height={78} rx={12} fill={colors.PANEL} stroke={PASS} strokeWidth={1.5} />
            <text x={668} y={520} fill={PASS} fontSize={15} fontWeight={600}>
              replay buffer
            </text>
            <text x={1132} y={520} textAnchor="end" fill={colors.MUTED} fontSize={14} fontFamily={MONO}>
              (x, t_correct)
            </text>
          </Fade>
          {/* the winning path, copied down into the buffer as a chain */}
          {buffU > 0 &&
            buffOutU < 1 &&
            WIN.map((id, k) => {
              const nd = node(id);
              const u = seg(buffU, 0.25 + k * 0.08, 0.75 + k * 0.08);
              const tx = 800 + k * 66;
              const ty = 548;
              const x = lerp(nd.x, tx, u);
              const y = lerp(nd.y, ty, u);
              return (
                <g key={id} opacity={seg(buffU, 0.2, 0.35) * (1 - buffOutU)}>
                  {k > 0 && u >= 1 && <line x1={tx - 66 + 9} y1={ty} x2={tx - 9} y2={ty} stroke={PASS} strokeWidth={2} />}
                  <circle cx={x} cy={y} r={9} fill={PASS} opacity={0.9} />
                </g>
              );
            })}
          {/* a cached problem: the saved path plus two quick samples */}
          <Fade u={cachedU}>
            {[0, 1].map((k) => {
              const u = seg(cachedU, 0.3 + k * 0.2, 0.8 + k * 0.2);
              const y = 250 + k * 56;
              return (
                <g key={k} opacity={u}>
                  <path
                    d={`M ${node('R').x + 16} ${node('R').y} C ${node('R').x + 90} ${node('R').y}, ${node('R').x + 60} ${y}, ${node('R').x + 110} ${y} L ${lerp(node('R').x + 110, 1180, u)} ${y}`}
                    fill="none"
                    stroke={colors.MUTED}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
            <text x={1110} y={346} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
              plus a few direct samples
            </text>
            <text x={706} y={306} textAnchor="end" fill={PASS} fontSize={14}>
              saved solution
            </text>
          </Fade>
        </Fade>

        {/* ---- the state is a prefix: spelled out where the grid was ---- */}
        <Fade u={seg(prefU, 0.1, 0.3)}>
          <path
            d={`M ${node('A2').x - 14} ${node('A2').y} C ${node('A2').x - 120} ${node('A2').y}, 600 ${PREFIX_Y}, 548 ${PREFIX_Y}`}
            fill="none"
            stroke={GOLD}
            strokeWidth={1.5}
            strokeDasharray="5 5"
            opacity={0.8 * (1 - endU)}
          />
          <text x={310} y={PREFIX_Y - 52} textAnchor="middle" fill={colors.TEXT} fontSize={20} fontWeight={600}>
            the state at this node is text
          </text>
          <Chip x={155} y={PREFIX_Y} w={160} h={40} size={16} text="the question x" color={GOLD} opacity={seg(prefU, 0.2, 0.4)} />
          <text x={254} y={PREFIX_Y + 6} textAnchor="middle" fill={colors.MUTED} fontSize={20} opacity={seg(prefU, 0.45, 0.55)}>
            +
          </text>
          <Chip x={330} y={PREFIX_Y} w={116} h={40} size={16} text="step 1" color={GOLD} opacity={seg(prefU, 0.5, 0.7)} />
          <text x={407} y={PREFIX_Y + 6} textAnchor="middle" fill={colors.MUTED} fontSize={20} opacity={seg(prefU, 0.72, 0.8)}>
            +
          </text>
          <Chip x={484} y={PREFIX_Y} w={116} h={40} size={16} text="step 2" color={GOLD} opacity={seg(prefU, 0.78, 0.98)} />
          <text x={310} y={PREFIX_Y + 58} textAnchor="middle" fill={GOLD} fontSize={17} opacity={seg(prefU, 1, 2)}>
            to return here, send the same text again
          </text>
        </Fade>
      </Camera>

      {/* ---- results: an opaque panel over a quiet stage ---- */}
      <Fade u={resIn}>
        <rect x={210} y={150} width={860} height={400} rx={18} fill={colors.PANEL} stroke={colors.MUTED} strokeWidth={1.2} />
        <text x={640} y={204} textAnchor="middle" fill={colors.TEXT} fontSize={22} fontWeight={700}>
          What the search bought (Table 2 of the paper)
        </text>
        <text x={640} y={234} textAnchor="middle" fill={colors.MUTED} fontSize={15}>
          1.5B-parameter model · average over six math benchmarks
        </text>
        <text x={BAR_X} y={292} fill={colors.TEXT} fontSize={16}>
          Deep Search
        </text>
        <rect x={BAR_X} y={304} width={(BAR_W * GPU_SEARCH) / GPU_LONGER * bar1U} height={34} rx={6} fill={FORK} />
        <text x={BAR_X + (BAR_W * GPU_SEARCH) / GPU_LONGER + 14} y={327} fill={colors.TEXT} fontSize={16} fontFamily={MONO} opacity={seg(bar1U, 0.6, 1)}>
          330 GPU hours · 62.95%
        </text>
        <text x={BAR_X} y={396} fill={colors.TEXT} fontSize={16}>
          training longer, without search
        </text>
        <rect x={BAR_X} y={408} width={BAR_W * bar2U} height={34} rx={6} fill={colors.MUTED} />
        <text x={BAR_X + BAR_W - 14} y={431} textAnchor="end" fill={colors.BG} fontSize={16} fontFamily={MONO} fontWeight={600} opacity={seg(bar2U, 0.7, 1)}>
          1,883 GPU hours · 62.02%
        </text>
        <text x={640} y={506} textAnchor="middle" fill={colors.MUTED} fontSize={15} opacity={seg(bar2U, 0.7, 1)}>
          about 5.7 times fewer GPU hours for a higher score
        </text>
      </Fade>

      {/* ---- the hand-off ---- */}
      <Fade u={seg(endU, 0.5, 1)}>
        <text x={900} y={316} textAnchor="middle" fill={colors.TEXT} fontSize={26} fontWeight={700}>
          Next: an agent inside real software
        </text>
        <text x={900} y={354} textAnchor="middle" fill={colors.MUTED} fontSize={18}>
          has no prefix to send again
        </text>
      </Fade>
    </>
  );
}

export const vizScene = () => scene;

// Reinforcement Learning, chapter 4: a 5×5 board of four-petal roses, the policy itself; recorded batches of walks
// fan out, the winners' moves are nudged up, and the roses commit toward the goal (REINFORCE, run for real).
import type { ReactElement } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AGENT,
  Card,
  Coin,
  DIM,
  Defs,
  Formula,
  GOLD,
  GREEDY,
  GoldSquare,
  INK,
  Label,
  RIGHT,
  SOFT,
  TROUBLE,
  Tile,
  Token,
  VALUE_LIT,
  WallBlock,
  bump,
  clamp01,
  heat,
  lerp,
  partial,
  smooth,
  stag,
  ui,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-rl-4';

// ── the recorded run: REINFORCE on a 5×5 world, batches of 16, 80 iterations, seed 34 ──
const N = 5;
const GOAL = { c: 4, r: 0 };
const START = { c: 0, r: 4 };
const ITERS = 80;
const BATCH = 16;
const MV = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
interface Traj {
  cells: { c: number; r: number }[];
  win: boolean;
}
const RUN = (() => {
  const rand = mulberry32(34);
  const softmax = (row: number[]) => {
    const m = Math.max(...row);
    const e = row.map((v) => Math.exp(v - m));
    const Z = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / Z);
  };
  const th = Array.from({ length: N * N }, () => [0, 0, 0, 0]);
  const policies: number[][][] = [];
  const succ: number[] = [];
  const trajs: Record<number, Traj[]> = {};
  for (let it = 0; it < ITERS; it++) {
    policies.push(th.map((row) => softmax(row)));
    const grads = Array.from({ length: N * N }, () => [0, 0, 0, 0]);
    let wins = 0;
    const batch: Traj[] = [];
    for (let b = 0; b < BATCH; b++) {
      let c = START.c;
      let r = START.r;
      const steps: { s: number; a: number; p: number[] }[] = [];
      const cells = [{ c, r }];
      let R = 0;
      let win = false;
      for (let t = 0; t < 16; t++) {
        const s = r * N + c;
        const p = softmax(th[s]);
        let u = rand();
        let a = 0;
        for (a = 0; a < 4; a++) {
          u -= p[a];
          if (u < 0) break;
        }
        if (a > 3) a = 3;
        steps.push({ s, a, p });
        let nc = c + MV[a][0];
        let nr = r + MV[a][1];
        if (nc < 0 || nc >= N || nr < 0 || nr >= N) {
          nc = c;
          nr = r;
        }
        c = nc;
        r = nr;
        cells.push({ c, r });
        if (c === GOAL.c && r === GOAL.r) {
          R = Math.pow(0.95, t);
          wins++;
          win = true;
          break;
        }
      }
      batch.push({ cells, win });
      for (const st of steps) for (let k = 0; k < 4; k++) grads[st.s][k] += ((k === st.a ? 1 : 0) - st.p[k]) * R;
    }
    for (let s = 0; s < N * N; s++) for (let k = 0; k < 4; k++) th[s][k] += (2.0 * grads[s][k]) / BATCH;
    succ.push(wins);
    if (it === 0 || it === 30 || it === ITERS - 1) trajs[it] = batch;
  }
  policies.push(th.map((row) => softmax(row)));
  return { policies, succ, trajs };
})();
const POL = RUN.policies; // 81 snapshots
const SUCC = RUN.succ; // wins per batch: 3 … 16
const B0 = RUN.trajs[0]; // 3 wins of 16
const B30 = RUN.trajs[30];
const B79 = RUN.trajs[ITERS - 1]; // 16 of 16
const SI = START.r * N + START.c;
const FINAL_RIGHT = Math.round(POL[ITERS][SI][1] * 100); // 89

// the moves taken inside the winning walks of the first batch: [square][move]
const TAKEN: boolean[][] = (() => {
  const t = Array.from({ length: N * N }, () => [false, false, false, false]);
  for (const tr of B0) {
    if (!tr.win) continue;
    for (let i = 0; i + 1 < tr.cells.length; i++) {
      const a = tr.cells[i];
      const b = tr.cells[i + 1];
      const dc = b.c - a.c;
      const dr = b.r - a.r;
      const m = MV.findIndex(([x, y]) => x === dc && y === dr);
      if (m >= 0) t[a.r * N + a.c][m] = true;
    }
  }
  return t;
})();

// ── layout ────────────────────────────────────────────────────────────────
const CELL = 88;
const X0 = 150;
const Y0 = 56;
const X = (c: number) => X0 + c * CELL;
const Yc = (r: number) => Y0 + r * CELL;
const CX = (c: number) => X(c) + CELL / 2;
const CY = (r: number) => Yc(r) + CELL / 2;
const PX = 940;

// each walk gets its own small offset so sixteen of them can be told apart
const JIT = (() => {
  const rand = mulberry32(9);
  return Array.from({ length: BATCH }, () => [(rand() - 0.5) * 34, (rand() - 0.5) * 34] as [number, number]);
})();
function trailPts(t: Traj, j: number): [number, number][] {
  const pts: [number, number][] = [];
  t.cells.forEach((p, i) => {
    const last = pts[pts.length - 1];
    const x = CX(p.c) + JIT[j][0] * (i === 0 ? 0.2 : 1);
    const y = CY(p.r) + JIT[j][1] * (i === 0 ? 0.2 : 1);
    if (!last || Math.abs(last[0] - x) > 1 || Math.abs(last[1] - y) > 1) pts.push([x, y]);
  });
  return pts;
}
const T0 = B0.map(trailPts);
const T30 = B30.map(trailPts);
const T79 = B79.map(trailPts);
const SPOT = B0.findIndex((t) => t.win);

// the old 6×6 board leaving at the start
const OLD = { x0: 150, y0: 52, cell: 74 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0 · a new world of probabilities
  const swap = ch('swap');
  tl.tween(swap, 1, { at: 0.05, dur: 1.5, ease: ease.move });
  const newTag = ch('newTag');
  tl.tween(newTag, 1, { at: 0.5, dur: 0.6, ease: ease.enter });
  const noValues = ch('noValues');
  tl.tween(noValues, 1, { at: voice.on(0, 'Forget'), dur: 0.6, ease: ease.enter });
  const roses = ch('roses');
  tl.tween(roses, 1, { at: voice.on(0, 'carry') - 0.1, dur: 1.4, ease: ease.linear });
  const dirLit = ch('dirLit');
  tl.tween(dirLit, 1, { at: voice.on(0, 'up'), dur: 0.3, ease: ease.enter });
  tl.tween(dirLit, 2, { at: voice.on(0, 'right'), dur: 0.3, ease: ease.enter });
  tl.tween(dirLit, 3, { at: voice.on(0, 'down'), dur: 0.3, ease: ease.enter });
  tl.tween(dirLit, 4, { at: voice.on(0, 'left'), dur: 0.3, ease: ease.enter });
  tl.tween(dirLit, 5, { at: voice.on(0, 'left') + 0.9, dur: 0.4, ease: ease.move });

  // line 1 · 25% each way: the policy
  const l1 = voice.at(1);
  tl.tween(newTag, 0, { at: l1, dur: 0.4, ease: ease.move });
  tl.tween(noValues, 0, { at: l1, dur: 0.4, ease: ease.move });
  const example = ch('example');
  tl.tween(example, 1, { at: l1 + 0.2, dur: 0.5, ease: ease.enter });
  const loupe = ch('loupe');
  tl.tween(loupe, 1, { at: voice.on(1, 'arrows') - 0.1, dur: 0.9, ease: ease.move });
  const pct = ch('pct');
  tl.tween(pct, 1, { at: voice.on(1, 'twenty') - 0.1, dur: 0.6, ease: ease.enter });
  const flip = ch('flip');
  tl.tween(flip, 1, { at: voice.on(1, 'undecided') - 0.1, dur: 0.5, ease: ease.enter });
  const policyTag = ch('policyTag');
  tl.tween(loupe, 0, { at: voice.on(1, 'This') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(pct, 0, { at: voice.on(1, 'This') - 0.1, dur: 0.4, ease: ease.move });
  const allLit = ch('allLit');
  tl.tween(allLit, 1, { at: voice.on(1, 'policy') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(policyTag, 1, { at: voice.on(1, 'policy') - 0.1, dur: 0.6, ease: ease.enter });

  // line 2 · roll the dice: sixteen recorded walks
  const l2 = voice.at(2);
  tl.tween(policyTag, 0, { at: l2 + 0.4, dur: 0.4, ease: ease.move });
  const die = ch('die');
  tl.tween(die, 1, { at: voice.on(2, 'Roll') - 0.1, dur: 0.4, ease: ease.pop });
  const dieRoll = ch('dieRoll');
  tl.tween(dieRoll, 1, { at: voice.on(2, 'Roll'), dur: 1.8, ease: ease.move });
  const batch = ch('batch'); // 0 none, 1 = first batch, 2 = iteration 30, 3 = last
  const trails = ch('trails');
  tl.set(batch, 1, voice.on(2, 'sixteen') - 0.2);
  tl.tween(trails, 1, { at: voice.on(2, 'sixteen') - 0.1, dur: 2.8, ease: ease.linear });
  const recTag = ch('recTag');
  tl.tween(recTag, 1, { at: voice.on(2, 'sixteen'), dur: 0.5, ease: ease.enter });
  const greyed = ch('greyed');
  tl.tween(greyed, 1, { at: voice.on(2, 'drunken'), dur: 0.6, ease: ease.move });
  const zeroTag = ch('zeroTag');
  tl.tween(zeroTag, 1, { at: voice.on(2, 'drunken'), dur: 0.5, ease: ease.enter });
  tl.tween(die, 0, { at: voice.on(2, 'drunken'), dur: 0.5, ease: ease.move });

  // line 3 · three stumble into the goal
  const green = ch('green');
  tl.tween(green, 1, { at: voice.on(3, 'stumble') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(recTag, 0, { at: voice.on(3, 'stumble') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(zeroTag, 0, { at: voice.on(3, 'stumble') - 0.1, dur: 0.4, ease: ease.move });
  const three = ch('three');
  tl.tween(three, 1, { at: voice.on(3, 'stumble'), dur: 0.5, ease: ease.pop });
  const greenTag = ch('greenTag');
  tl.tween(greenTag, 1, { at: voice.on(3, 'green') - 0.1, dur: 0.5, ease: ease.enter });
  const spot = ch('spot');
  tl.tween(spot, 1, { at: voice.on(3, 'one move') - 0.1, dur: 2.2, ease: ease.linear });

  // line 4 · nudge what won
  const l4 = voice.at(4);
  tl.tween(three, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.tween(greenTag, 0, { at: l4, dur: 0.4, ease: ease.move });
  const card = ch('card');
  tl.tween(card, 1, { at: l4, dur: 0.6, ease: ease.enter });
  const dials = ch('dials');
  tl.tween(dials, 1, { at: l4 + 0.4, dur: 0.5, ease: ease.enter });
  const nudge = ch('nudge'); // the taken petals of the winners glow
  tl.tween(nudge, 1, { at: voice.on(4, 'every'), dur: 3.4, ease: ease.linear });
  const dimT = ch('dimT');
  tl.tween(dimT, 1, { at: voice.on(4, 'every') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(dimT, 0, { at: voice.on(7, 'leans') - 0.3, dur: 0.01, ease: ease.linear });
  const iter = ch('iter'); // which policy snapshot is shown
  tl.tween(iter, 1, { at: voice.on(4, 'nudge') - 0.1, dur: 1.2, ease: ease.move });
  const winTag = ch('winTag');
  tl.tween(winTag, 1, { at: voice.on(4, 'nudge'), dur: 0.5, ease: ease.enter });
  const loseTag = ch('loseTag');
  tl.tween(loseTag, 1, { at: voice.on(4, 'Episodes') - 0.1, dur: 0.5, ease: ease.enter });
  const likely = ch('likely');
  tl.tween(likely, 1, { at: voice.on(4, 'just') - 0.1, dur: 1.2, ease: ease.linear });

  // line 5 · the gradient of the log probability, weighted by reward
  const l5 = voice.at(5);
  tl.tween(winTag, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(loseTag, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(dials, 0, { at: l5, dur: 0.4, ease: ease.move });
  const litGrad = ch('litGrad');
  tl.tween(litGrad, 1, { at: voice.on(5, 'gradient') - 0.1, dur: 0.5, ease: ease.enter });
  const litR = ch('litR');
  tl.tween(litR, 1, { at: voice.on(5, 'weighted') - 0.1, dur: 0.5, ease: ease.enter });
  const points = ch('points');
  tl.tween(points, 1, { at: voice.on(5, 'points') - 0.1, dur: 1.6, ease: ease.linear });

  // line 6 · iterate
  const l6 = voice.at(6);
  for (const c of [litGrad, litR, likely, points]) tl.tween(c, 0, { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(trails, 0, { at: l6, dur: 0.6, ease: ease.move });
  tl.tween(nudge, 2, { at: l6, dur: 0.6, ease: ease.move });
  const loop = ch('loop');
  tl.tween(loop, 1, { at: voice.on(6, 'sample') - 0.1, dur: 0.5, ease: ease.enter });
  const spinLoop = ch('spinLoop');
  tl.tween(spinLoop, 1, { at: voice.on(6, 'sample'), dur: D - voice.on(6, 'sample'), ease: ease.linear });
  const iterTag = ch('iterTag');
  tl.tween(iterTag, 1, { at: voice.on(6, 'sample'), dur: 0.5, ease: ease.enter });
  tl.tween(iter, 30, { at: voice.on(6, 'sample'), dur: voice.at(7) - voice.on(6, 'sample'), ease: ease.linear });
  const bars = ch('bars');
  tl.tween(bars, 1, { at: voice.on(6, 'bars') - 0.1, dur: 0.6, ease: ease.enter });

  // line 7 · iteration 30: leaning, noisy; a baseline
  tl.set(batch, 2, voice.on(7, 'leans') - 0.3);
  tl.tween(trails, 1, { at: voice.on(7, 'leans') - 0.2, dur: 1.6, ease: ease.linear });
  tl.tween(green, 0, { at: voice.on(7, 'leans') - 0.3, dur: 0.01, ease: ease.linear });
  tl.tween(greyed, 0, { at: voice.on(7, 'leans') - 0.3, dur: 0.01, ease: ease.linear });
  tl.tween(bars, 0, { at: voice.on(7, 'noisy') - 0.3, dur: 0.4, ease: ease.move });
  const chart = ch('chart');
  tl.tween(chart, 1, { at: voice.on(7, 'noisy') - 0.1, dur: 0.6, ease: ease.enter });
  const noisyTag = ch('noisyTag');
  tl.tween(noisyTag, 1, { at: voice.on(7, 'high') - 0.1, dur: 0.5, ease: ease.enter });
  const baseline = ch('baseline');
  tl.tween(baseline, 1, { at: voice.on(7, 'baseline') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(loop, 0, { at: voice.on(7, 'baseline') - 0.2, dur: 0.4, ease: ease.move });
  const baseTag = ch('baseTag');
  tl.tween(baseTag, 1, { at: voice.on(7, 'baseline'), dur: 0.5, ease: ease.enter });
  tl.tween(baseTag, 0, { at: voice.at(8), dur: 0.4, ease: ease.move });

  // line 8 · from 3 of 16 to 16 of 16
  const l8 = voice.at(8);
  tl.tween(noisyTag, 0, { at: l8, dur: 0.4, ease: ease.move });
  tl.tween(trails, 0, { at: l8, dur: 0.5, ease: ease.move });
  const first = ch('first');
  tl.tween(first, 1, { at: voice.on(8, 'three') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(iter, ITERS, { at: voice.on(8, 'wins') , dur: voice.on(8, 'all') - voice.on(8, 'wins') + 0.2, ease: ease.linear });
  const last = ch('last');
  tl.tween(last, 1, { at: voice.on(8, 'all'), dur: 0.5, ease: ease.pop });
  tl.set(batch, 3, voice.on(8, 'all') - 0.1);
  tl.tween(trails, 1, { at: voice.on(8, 'all'), dur: 1.4, ease: ease.linear });
  const noTable = ch('noTable');
  tl.tween(noTable, 1, { at: voice.on(8, 'no') - 0.1, dur: 0.6, ease: ease.enter });

  // line 9 · the start square has made up its mind
  const l9 = voice.at(9);
  for (const c of [chart, first, last, noTable, baseline, card, loop, iterTag]) tl.tween(c, 0, { at: l9, dur: 0.5, ease: ease.move });
  tl.tween(trails, 0, { at: l9, dur: 0.5, ease: ease.move });
  tl.tween(bars, 1, { at: voice.on(9, 'Zoom'), dur: 0.7, ease: ease.move });
  const mag = ch('mag');
  tl.tween(mag, 1, { at: voice.on(9, 'Zoom'), dur: 0.7, ease: ease.move });
  const bracket = ch('bracket');
  tl.tween(bracket, 1, { at: voice.on(9, 'nearly') - 0.1, dur: 0.6, ease: ease.enter });
  const why = ch('why');
  tl.tween(why, 1, { at: voice.on(9, 'Notice') - 0.1, dur: 0.6, ease: ease.enter });
  const fog = ch('fog');
  tl.tween(fog, 1, { at: voice.on(9, 'no') - 0.1, dur: 0.8, ease: ease.move });
  const coin = ch('coin');
  tl.tween(coin, 1, { at: voice.on(9, 'only') - 0.1, dur: 0.5, ease: ease.pop });

  // line 10 · policy gradient; the ancestor of RLHF
  const l10 = voice.at(10);
  for (const c of [bars, mag, bracket, why, coin]) tl.tween(c, 0, { at: l10, dur: 0.5, ease: ease.move });
  tl.tween(fog, 0, { at: l10 + 0.3, dur: 0.6, ease: ease.move });
  const pgName = ch('pgName');
  tl.tween(pgName, 1, { at: voice.on(10, 'policy') - 0.1, dur: 0.6, ease: ease.enter });
  const words = ch('words');
  tl.tween(words, 1, { at: voice.on(10, 'sample'), dur: 0.4, ease: ease.enter });
  tl.tween(words, 2, { at: voice.on(10, 'keep'), dur: 0.4, ease: ease.enter });
  tl.tween(words, 3, { at: voice.on(10, 'shift'), dur: 0.4, ease: ease.enter });
  const chat = ch('chat');
  tl.tween(pgName, 0, { at: voice.on(10, 'ancestor') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(words, 0, { at: voice.on(10, 'ancestor') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(chat, 1, { at: voice.on(10, 'ancestor') - 0.2, dur: 0.7, ease: ease.enter });
  const human = ch('human');
  tl.tween(human, 1, { at: voice.on(10, 'human') - 0.1, dur: 0.5, ease: ease.pop });
  const like = ch('like');
  tl.tween(like, 1, { at: voice.on(10, 'human') + 0.2, dur: 1.2, ease: ease.move });

  // line 11 · the contract
  const l11 = voice.at(11);
  for (const c of [chat, human, like]) tl.tween(c, 0, { at: l11, dur: 0.5, ease: ease.move });
  const contract = ch('contract');
  tl.tween(contract, 1, { at: voice.on(11, 'contract') - 0.1, dur: 0.8, ease: ease.move });
  const circle = ch('circle');
  tl.tween(circle, 1, { at: voice.on(11, 'exactly') - 0.1, dur: 0.8, ease: ease.draw });
  const cl2 = ch('cl2');
  tl.tween(cl2, 1, { at: voice.on(11, 'optimize') - 0.1, dur: 0.5, ease: ease.enter });
  const crack = ch('crack');
  tl.tween(crack, 1, { at: voice.on(11, 'not quite') - 0.3, dur: 1.0, ease: ease.move });

  return {
    tl, life, swap, newTag, noValues, roses, dirLit, example, loupe, pct, flip, policyTag, allLit, die, dieRoll, batch,
    trails, recTag, greyed, zeroTag, green, three, greenTag, spot, card, dials, nudge, iter, winTag, loseTag, likely,
    litGrad, litR, points, loop, spinLoop, iterTag, bars, chart, noisyTag, baseline, first, last, noTable, mag, bracket,
    why, fog, coin, baseTag, cl2, dimT, pgName, words, chat, human, like, contract, circle, crack,
  };
}
const scene = buildScene();

function policyAt(f: number): number[][] {
  const g = Math.max(0, Math.min(ITERS, f));
  const i = Math.min(ITERS - 1, Math.floor(g));
  const t = g - i;
  return POL[i].map((row, s) => row.map((v, a) => lerp(v, POL[i + 1][s][a], t)));
}

const ANG = [-90, 0, 90, 180];
function Rose({ x, y, p, grow, lit, hl, scale = 1 }: { x: number; y: number; p: number[]; grow: number; lit: number; hl?: (boolean | number)[]; scale?: number }) {
  if (grow <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      {p.map((pa, a) => {
        const L = 50 * Math.sqrt(pa) * grow;
        const w = L * 0.7;
        const h = hl ? Number(hl[a]) : 0;
        const fill = h > 0 ? `rgba(${Math.round(lerp(239, 52, h))},${Math.round(lerp(233, 211, h))},${Math.round(lerp(220, 153, h))},1)` : '#efe9dc';
        const glowA = lit > 0 && a === Math.floor(lit - 1) ? bump(lit - Math.floor(lit)) : 0;
        return (
          <g key={a} transform={`rotate(${ANG[a]})`}>
            <path d={`M4 0 Q${L * 0.42} ${w / 2} ${L} 0 Q${L * 0.42} ${-w / 2} 4 0 Z`} fill={fill} stroke="#07090d" strokeOpacity={0.5} strokeWidth={1} opacity={0.96} />
            {glowA > 0.01 && <path d={`M4 0 Q${L * 0.42} ${w / 2} ${L} 0 Q${L * 0.42} ${-w / 2} 4 0 Z`} fill="none" stroke={GOLD} strokeWidth={3} opacity={glowA} />}
          </g>
        );
      })}
      <circle r={5} fill="#efe9dc" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const swap = s.get(S.swap);
  const shift = (1 - swap) * 760; // the new board slides in from the right
  const rosesU = s.get(S.roses);
  const iterF = s.get(S.iter);
  const P = policyAt(iterF);
  const loupe = s.get(S.loupe);
  const nudge = s.get(S.nudge);
  const batchI = Math.round(s.get(S.batch));
  const trailsU = s.get(S.trails);
  const greenU = s.get(S.green);
  const greyed = s.get(S.greyed);
  const dirLit = s.get(S.dirLit);
  const allLit = s.get(S.allLit);

  // the old board leaving
  const oldX = -swap * 700;

  const tiles: ReactElement[] = [];
  const roseEls: ReactElement[] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const goal = c === GOAL.c && r === GOAL.r;
      if (!goal) tiles.push(<Tile key={`t${c}${r}`} id={ID} x={X(c) + shift} y={Yc(r)} s={CELL} />);
      if (goal) continue;
      const si = r * N + c;
      const g = stag(rosesU, c + (N - 1 - r), 2 * N - 1, 2);
      const hl = TAKEN[si].map((t) => (t ? clamp01(nudge * 2.2 - (c + (N - 1 - r)) * 0.18) * (nudge < 1.5 ? 1 : 2 - nudge) : 0));
      const pulseAll = bump(clamp01(allLit * 2 - (c + (N - 1 - r)) * 0.1));
      roseEls.push(<Rose key={`r${c}${r}`} x={CX(c) + shift} y={CY(r)} p={P[si]} grow={g} lit={dirLit < 5 ? dirLit : 0} hl={hl.map((h) => Math.max(h, bump(clamp01(s.get(S.points) * 2 - (c + (N - 1 - r)) * 0.12)) * (TAKEN[si] ? 1 : 0)))} scale={1 + 0.08 * pulseAll} />);
    }
  }

  // trails
  const sets = batchI === 1 ? T0 : batchI === 2 ? T30 : batchI === 3 ? T79 : [];
  const wins = batchI === 1 ? B0 : batchI === 2 ? B30 : batchI === 3 ? B79 : [];
  const trailEls: ReactElement[] = [];
  if (trailsU > 0.001 && sets.length) {
    sets.forEach((pts, j) => {
      const win = wins[j].win;
      const u = clamp01(trailsU * 1.25 - j * 0.015);
      const isGreen = win && (batchI !== 1 || greenU > 0.01);
      const col = batchI === 1 ? (win ? (greenU > 0.5 ? RIGHT : AGENT) : greyed > 0.5 ? GREEDY : AGENT) : win ? RIGHT : GREEDY;
      const op = batchI === 1 ? (win ? 0.9 : lerp(0.75, 0.42, Math.max(greyed, greenU))) : win ? 0.8 : 0.45;
      const spotGlow = batchI === 1 && j === SPOT ? bump(s.get(S.spot)) : 0;
      trailEls.push(
        <g key={`tr${j}`} opacity={Math.min(1, trailsU * 3) * (1 - 0.6 * s.get(S.dimT))}>
          {spotGlow > 0.01 && <path d={partial(pts, u)} fill="none" stroke={RIGHT} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" opacity={0.3 * spotGlow} />}
          <path d={partial(pts, u)} fill="none" stroke={col} strokeWidth={isGreen ? 4.5 : 2.5} strokeLinecap="round" strokeLinejoin="round" opacity={op} />
          {u >= 0.999 && !win && <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={4} fill={col} opacity={op} />}
        </g>,
      );
    });
  }

  // start square bars
  const barsU = s.get(S.bars);
  const pS = P[SI];
  const magU = s.get(S.mag);

  // wins chart
  const chartU = s.get(S.chart);
  const CHX0 = 720;
  const CHX1 = 1180;
  const CHY0 = 500;
  const CHY1 = 346;
  const cX = (i: number) => CHX0 + (i / ITERS) * (CHX1 - CHX0);
  const cY = (w: number) => CHY0 - (w / 16) * (CHY0 - CHY1);
  const shownIter = Math.min(ITERS, Math.max(0, iterF));
  const chartPts: [number, number][] = [];
  for (let i = 0; i < Math.min(ITERS, Math.floor(shownIter) + 1); i++) chartPts.push([cX(i), cY(SUCC[i])]);

  // die
  const dieU = s.get(S.die);
  const face = Math.floor(s.get(S.dieRoll) * 9) % 6;
  const pips = [[0], [1, 5], [1, 0, 5], [1, 2, 4, 5], [1, 2, 0, 4, 5], [1, 2, 3, 6, 4, 5]][face];
  const PIP = [
    [0, 0],
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [1, 0],
  ];
  const fogU = s.get(S.fog);

  return (
    <g>
      <Defs id={ID} />
      {/* the old board slides away */}
      {swap < 0.999 && (
        <g transform={`translate(${oldX},0)`} opacity={1 - swap}>
          {Array.from({ length: 36 }, (_, j) => {
            const c = j % 6;
            const r = Math.floor(j / 6);
            const wall = (c === 2 && r >= 1 && r <= 3) || (c === 4 && r === 4);
            if (c === 5 && r === 0) return <GoldSquare key={j} id={ID} x={OLD.x0 + c * OLD.cell} y={OLD.y0} s={OLD.cell} />;
            if (wall) return <WallBlock key={j} id={ID} x={OLD.x0 + c * OLD.cell} y={OLD.y0 + r * OLD.cell} s={OLD.cell} />;
            const onRoute = c === 0 || r === 0;
            const v = onRoute ? Math.pow(0.9, c === 0 ? 5 - r + 4 : 4 - c) : 0;
            return <rect key={j} x={OLD.x0 + c * OLD.cell + 3} y={OLD.y0 + r * OLD.cell + 3} width={OLD.cell - 6} height={OLD.cell - 6} rx={8} fill={heat(v)} />;
          })}
        </g>
      )}
      {/* the board */}
      <rect x={X0 - 14 + shift} y={Y0 - 14} width={CELL * N + 28} height={CELL * N + 28} rx={22} fill="#0e1117" stroke="#ffffff" strokeOpacity={0.08} strokeWidth={2} />
      {tiles}
      <GoldSquare id={ID} x={X(GOAL.c) + shift} y={Yc(GOAL.r)} s={CELL} text="" />
      {fogU > 0.01 && (
        <g opacity={fogU}>
          {[
            [-18, -6, 34],
            [16, -10, 30],
            [0, 12, 36],
            [24, 14, 26],
            [-22, 16, 26],
          ].map(([dx, dy, rr], i) => (
            <circle key={i} cx={CX(GOAL.c) + dx + Math.sin(life * 300 + i) * 3} cy={CY(GOAL.r) + dy} r={rr} fill="#59606e" opacity={0.85} />
          ))}
          <Label x={CX(GOAL.c)} y={CY(GOAL.r) + 16} size={44} weight={800} color={INK}>
            ?
          </Label>
        </g>
      )}
      {trailEls}
      {roseEls}
      {/* the token at the start */}
      <Token id={ID} x={CX(START.c) + shift - 24} y={CY(START.r) + 24 + Math.sin(life * 520) * 1.5} r={15} look={[0.6, -0.6]} opacity={clamp01(rosesU * 3)} />
      {/* the die beside the token */}
      {dieU > 0.01 && (
        <g opacity={dieU} transform={`translate(${X0 - 60},${CY(START.r) - 10 - 40 * bump(s.get(S.dieRoll))}) rotate(${s.get(S.dieRoll) * 540})`}>
          <rect x={-24} y={-24} width={48} height={48} rx={10} fill={INK} />
          {pips.map((pi) => (
            <circle key={pi} cx={PIP[pi][0] * 12} cy={PIP[pi][1] * 12} r={4.5} fill="#1a1c22" />
          ))}
        </g>
      )}
      {/* the loupe: one rose, large */}
      {loupe > 0.01 && (() => {
        const cx0 = CX(2);
        const cy0 = CY(2);
        const k = lerp(1, 3.4, smooth(loupe));
        const x = lerp(cx0, 640, smooth(loupe));
        const y = lerp(cy0, 300, smooth(loupe));
        const pctU = s.get(S.pct);
        return (
          <g>
            <rect x={0} y={0} width={1280} height={720} fill="#07090d" opacity={0.75 * loupe} />
            <circle cx={x} cy={y} r={CELL * 0.62 * k} fill="#161a22" stroke={GOLD} strokeOpacity={0.6} strokeWidth={3} opacity={loupe} />
            <Rose x={x} y={y} p={P[2 * N + 2]} grow={1} lit={0} scale={k} />
            {pctU > 0.01 &&
              [0, 1, 2, 3].map((a) => {
                const d = CELL * 0.5 * k + 40;
                const lx = x + Math.cos((ANG[a] * Math.PI) / 180) * d;
                const ly = y + Math.sin((ANG[a] * Math.PI) / 180) * d + 12;
                return (
                  <Label key={a} x={lx} y={ly} size={34} weight={800} opacity={pctU}>
                    25%
                  </Label>
                );
              })}
            <Label x={x} y={y + CELL * 0.62 * k + 50} size={28} weight={700} color={SOFT} opacity={Math.min(s.get(S.flip), loupe)}>
              perfectly undecided
            </Label>
          </g>
        );
      })()}

      {/* ── the right column ── */}
      <Label x={X0 + (CELL * N) / 2} y={546} size={22} color={DIM} weight={500} opacity={s.get(S.example) * (1 - loupe)}>
        an example world
      </Label>
      <Label x={PX} y={262} size={40} weight={800} opacity={s.get(S.newTag)}>
        a new example world
      </Label>
      <Label x={PX} y={312} size={30} weight={600} color={VALUE_LIT} opacity={s.get(S.noValues)}>
        no values this time
      </Label>
      {s.get(S.policyTag) > 0.01 && (
        <g opacity={s.get(S.policyTag)}>
          <Label x={PX} y={262} size={44} weight={800}>
            policy =
          </Label>
          <Label x={PX} y={306} size={28} weight={600} color={SOFT}>
            a probability for each move
          </Label>
          <Label x={PX} y={340} size={28} weight={600} color={SOFT}>
            in every square
          </Label>
        </g>
      )}
      <Label x={PX} y={262} size={36} weight={800} opacity={s.get(S.recTag)}>
        16 recorded episodes
      </Label>
      <Label x={PX} y={310} size={30} weight={600} color={GREEDY} opacity={s.get(S.zeroTag)}>
        most: 0 reward
      </Label>
      {s.get(S.three) > 0.01 && (
        <g opacity={s.get(S.three)}>
          <text x={PX} y={290} textAnchor="middle" fontFamily={ui} fill={RIGHT} stroke="#07090d" strokeWidth={5} strokeOpacity={0.6} paintOrder="stroke" fontSize={40}>
            <tspan fontSize={96} fontWeight={800}>
              3
            </tspan>
            <tspan fontSize={40} fontWeight={700} fill={SOFT}>
              {' of 16'}
            </tspan>
          </text>
        </g>
      )}
      <Label x={PX} y={346} size={30} weight={700} color={RIGHT} opacity={s.get(S.greenTag)}>
        green = reached the goal
      </Label>
      {/* the formula card */}
      <Card x={PX} y={96} w={560} h={88} id={ID} opacity={s.get(S.card)} glow={Math.max(s.get(S.litGrad), s.get(S.litR))}>
        <Formula
          x={PX}
          y={108}
          size={32}
          parts={[
            { t: 'θ ← θ + α · ' },
            ...(s.get(S.baseline) > 0.5 ? [{ t: '(R − b)', color: GOLD }] : [{ t: 'R', lit: s.get(S.litR), color: s.get(S.litR) > 0.5 ? GOLD : undefined }]),
            { t: ' · ' },
            { t: '∇ log π(a | s)', lit: s.get(S.litGrad) },
          ]}
        />
      </Card>
      <Label x={PX} y={186} size={24} weight={600} color={SOFT} opacity={s.get(S.dials)}>
        θ = the policy's dials
      </Label>
      <Label x={PX} y={276} size={34} weight={800} color={RIGHT} opacity={s.get(S.winTag)}>
        win: nudge its moves up
      </Label>
      <Label x={PX} y={330} size={30} weight={700} color={GREEDY} opacity={s.get(S.loseTag)}>
        0 reward: no change
      </Label>
      <Label x={PX} y={388} size={28} weight={600} color={SOFT} opacity={s.get(S.likely)}>
        what worked becomes more likely
      </Label>
      <Label x={PX} y={250} size={30} weight={700} opacity={s.get(S.litGrad)}>
        ∇ log π: makes what I did likelier
      </Label>
      {s.get(S.litR) > 0.01 && (
        <g opacity={s.get(S.litR)}>
          <Coin id={ID} x={PX - 150} y={300} r={20} text="" />
          <Label x={PX - 116} y={310} size={30} weight={700} color={GOLD} anchor="start">
            R = the reward I got
          </Label>
        </g>
      )}
      {/* the loop and the iteration counter */}
      {s.get(S.loop) > 0.01 && (
        <g opacity={s.get(S.loop)}>
          <g transform={`translate(${PX - 200},176) rotate(${s.get(S.spinLoop) * 4000})`}>
            <path d="M 0 -16 A 16 16 0 1 1 -15 -5" fill="none" stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          </g>
          <Label x={PX - 176} y={186} size={28} weight={700} anchor="start">
            sample → reward → nudge
          </Label>
        </g>
      )}
      {s.get(S.iterTag) > 0.01 && (
        <text x={PX} y={262} textAnchor="middle" fontFamily={ui} fill={INK} stroke="#07090d" strokeWidth={5} strokeOpacity={0.6} paintOrder="stroke" fontSize={36} opacity={s.get(S.iterTag)}>
          <tspan fontSize={34} fontWeight={600} fill={SOFT}>
            {'iteration '}
          </tspan>
          <tspan fontSize={72} fontWeight={800}>
            {Math.round(iterF)}
          </tspan>
        </text>
      )}
      {/* the start square's four bars */}
      {barsU > 0.01 && (() => {
        const big = smooth(magU);
        const base = lerp(486, 420, big);
        const H = lerp(150, 250, big);
        const bx = (a: number) => PX - 150 + a * 100;
        const glyph = ['↑', '→', '↓', '←'];
        const br = s.get(S.bracket);
        return (
          <g opacity={barsU}>
            <Label x={PX} y={lerp(318, 128, big)} size={26} weight={700} color={SOFT}>
              the start square making up its mind
            </Label>
            {pS.map((p, a) => {
              const h = H * p;
              const main = a === 1 && br > 0.5;
              return (
                <g key={a}>
                  <rect x={bx(a) - 30} y={base - h} width={60} height={h} rx={8} fill={a === 1 ? AGENT : '#c9c3b6'} opacity={a === 1 ? 0.95 : 0.7} />
                  {main && <rect x={bx(a) - 30} y={base - h} width={60} height={h} rx={8} fill="none" stroke={GOLD} strokeWidth={3} opacity={br} />}
                  <Label x={bx(a)} y={base + 34} size={30} weight={800} color={SOFT}>
                    {glyph[a]}
                  </Label>
                  <Label x={bx(a)} y={base - h - 12} size={main ? 40 : 24} weight={800} color={main ? GOLD : INK}>
                    {main ? `right: ${FINAL_RIGHT}%` : `${Math.round(p * 100)}%`}
                  </Label>
                </g>
              );
            })}
            {s.get(S.why) > 0.01 && (
              <g opacity={s.get(S.why)}>
                <Label x={PX - 132} y={base + 96 + Math.sin(life * 300) * 3} size={44} weight={800} color={GOLD}>
                  ?
                </Label>
                <Label x={PX - 104} y={base + 92} size={30} weight={700} anchor="start" color={INK}>
                  never learned why
                </Label>
              </g>
            )}
            {s.get(S.coin) > 0.01 && (
              <g opacity={s.get(S.coin)}>
                <Coin id={ID} x={PX - 132} y={base + 132} r={16} text="" />
                <Label x={PX - 104} y={base + 142} size={28} weight={700} color={GOLD} anchor="start">
                  only what got rewarded
                </Label>
              </g>
            )}
          </g>
        );
      })()}
      {/* a ring on the start square tying it to its bars */}
      {magU > 0.01 && (
        <rect x={X(START.c) + 2} y={Yc(START.r) + 2} width={CELL - 4} height={CELL - 4} rx={12} fill="none" stroke={GOLD} strokeWidth={4} opacity={magU} />
      )}
      {/* wins per batch */}
      {chartU > 0.01 && (
        <g opacity={chartU}>
          <Label x={CHX0 - 30} y={CHY1 - 22} size={26} weight={700} anchor="start">
            wins per batch of 16
          </Label>
          <line x1={CHX0} y1={CHY0} x2={CHX1} y2={CHY0} stroke={SOFT} strokeWidth={2} />
          <line x1={CHX0} y1={CHY0} x2={CHX0} y2={CHY1} stroke={SOFT} strokeWidth={2} />
          <line x1={CHX0} x2={CHX1} y1={cY(16)} y2={cY(16)} stroke="#ffffff" strokeOpacity={0.12} strokeDasharray="4 6" />
          <Label x={CHX0 - 10} y={cY(16) + 7} size={20} weight={500} color={DIM} anchor="end">
            16
          </Label>
          <Label x={CHX1} y={CHY0 + 26} size={20} weight={500} color={DIM} anchor="end">
            80
          </Label>
          {chartPts.length > 1 && <path d={`M${chartPts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L')}`} fill="none" stroke={RIGHT} strokeWidth={3} strokeLinejoin="round" />}
          {chartPts.length > 0 && <circle cx={chartPts[chartPts.length - 1][0]} cy={chartPts[chartPts.length - 1][1]} r={5} fill={RIGHT} />}
          {s.get(S.noisyTag) > 0.01 && (
            <Label x={(CHX0 + CHX1) / 2 + 40} y={cY(11)} size={28} weight={700} color={TROUBLE} opacity={s.get(S.noisyTag)}>
              noisy: high variance
            </Label>
          )}
          {s.get(S.first) > 0.01 && (
            <Label x={CHX0 - 12} y={cY(3) + 10} size={28} weight={800} color={RIGHT} anchor="end" opacity={s.get(S.first)}>
              3 / 16
            </Label>
          )}
          {s.get(S.last) > 0.01 && (
            <Label x={cX(ITERS - 1)} y={cY(16) - 16} size={30} weight={800} color={RIGHT} anchor="end" opacity={s.get(S.last)}>
              16 / 16
            </Label>
          )}
        </g>
      )}
      <Label x={PX} y={186} size={26} weight={600} color={GOLD} opacity={s.get(S.baseTag)}>
        baseline b: same average push
      </Label>
      {s.get(S.noTable) > 0.01 && (
        <g opacity={s.get(S.noTable)}>
          <Label x={PX} y={190} size={28} weight={700} color={SOFT}>
            no value table
          </Label>
          <line x1={PX - 104} x2={PX + 104} y1={180} y2={180} stroke={TROUBLE} strokeWidth={4} />
        </g>
      )}
      {/* line 10 */}
      <Label x={PX} y={250} size={48} weight={800} color={GOLD} opacity={s.get(S.pgName)}>
        policy gradient
      </Label>
      {s.get(S.words) > 0.01 &&
        ['sample behavior', 'keep what pays', 'shift probability toward it'].map((w, i) => (
          <Label key={w} x={PX} y={312 + i * 44} size={30} weight={700} color={i === 1 ? RIGHT : INK} opacity={clamp01(s.get(S.words) - i)}>
            {w}
          </Label>
        ))}
      {s.get(S.chat) > 0.01 && (() => {
        const o = s.get(S.chat);
        const lk = s.get(S.like);
        const bubble = (y: number, liked: boolean) => (
          <g>
            <rect x={PX - 200} y={y} width={300} height={70} rx={16} fill="#232835" stroke={liked && lk > 0.5 ? RIGHT : '#3a4150'} strokeWidth={2} />
            {[0, 1, 2].map((l) => (
              <rect key={l} x={PX - 184} y={y + 14 + l * 16} width={l === 2 ? 150 : 260} height={8} rx={4} fill="#8a93a6" opacity={0.6} />
            ))}
          </g>
        );
        const pA = lerp(0.5, 0.8, smooth(lk));
        const pB = 1 - pA;
        return (
          <g opacity={o}>
            <rect x={PX - 230} y={150} width={460} height={290} rx={22} fill="#141821" stroke="#3a4150" strokeWidth={2} />
            <Label x={PX - 206} y={186} size={22} weight={600} color={DIM} anchor="start">
              two answers from a model
            </Label>
            {bubble(206, true)}
            {bubble(300, false)}
            <rect x={PX + 118} y={276 - 80 * pA} width={26} height={80 * pA} rx={5} fill={RIGHT} />
            <rect x={PX + 118} y={370 - 80 * pB} width={26} height={80 * pB} rx={5} fill={GREEDY} />
            <g opacity={s.get(S.human)}>
              <g transform={`translate(${PX + 186},${236})`}>
                <circle cy={-14} r={11} fill={INK} />
                <path d="M-16 16 Q0 -6 16 16 Z" fill={INK} />
              </g>
              <g transform={`translate(${PX + 186},${282}) scale(${0.8 + 0.2 * smooth(lk)})`}>
                <path d="M-12 10 V-4 H-6 L0 -18 Q6 -18 5 -8 H14 Q18 -6 16 0 L12 12 H-6 Z" fill={RIGHT} />
              </g>
              <Label x={PX} y={482} size={30} weight={800}>
                from human feedback
              </Label>
            </g>
            <Label x={PX} y={420} size={24} weight={600} color={RIGHT} opacity={lk}>
              liked answers become likelier
            </Label>
            <g opacity={s.get(S.human)}>
              <Label x={PX} y={118} size={28} weight={800} color={GOLD}>
                RLHF: reinforcement learning
              </Label>
              <Label x={PX} y={526} size={24} weight={600} color={SOFT}>
                PPO: a policy-gradient method
              </Label>
              <Label x={PX} y={556} size={24} weight={600} color={SOFT}>
                used for the tuning step
              </Label>
            </g>
          </g>
        );
      })()}
      {/* line 11: the contract */}
      {s.get(S.contract) > 0.01 && (() => {
        const o = s.get(S.contract);
        const cr = s.get(S.crack);
        const y0 = lerp(40, 0, smooth(o));
        return (
          <g opacity={o} transform={`translate(0,${y0})`}>
            <rect x={PX - 240} y={150} width={480} height={190} rx={14} fill="#efe6cf" />
            <rect x={PX - 228} y={162} width={456} height={166} rx={10} fill="none" stroke="#b9a986" strokeWidth={1.5} />
            <text x={PX} y={206} fontSize={26} fill="#3b2f1a" textAnchor="middle" fontWeight={800} fontFamily={ui}>
              the agent optimizes
            </text>
            <text x={PX} y={244} fontSize={26} fill="#3b2f1a" textAnchor="middle" fontWeight={800} fontFamily={ui} opacity={s.get(S.cl2)}>
              exactly what we reward
            </text>
            {s.get(S.circle) > 0.01 && (
              <ellipse cx={PX + 102} cy={236} rx={54} ry={22} fill="none" stroke={TROUBLE} strokeWidth={3.5} strokeDasharray={`${400 * s.get(S.circle)} 400`} />
            )}
            <path d={`M${PX - 40} 300 c 14 -22 24 10 36 -6 s 22 -14 30 2 s 18 8 30 -4`} fill="none" stroke="#3b2f1a" strokeWidth={2.5} />
            <line x1={PX - 70} x2={PX + 110} y1={310} y2={310} stroke="#8a7a5a" strokeWidth={1.5} />
            <Token id={ID} x={PX - 110} y={298} r={16} look={[0.6, 0]} />
            {cr > 0.01 && (
              <g opacity={cr}>
                <Label x={PX - 140} y={414} size={28} weight={800} color={INK}>
                  what we asked for
                </Label>
                <Label x={PX + 156} y={414} size={28} weight={800} color={GOLD}>
                  what we meant
                </Label>
                <path d={`M${PX + 18} ${376} l-8 14 l10 10 l-8 14 l8 12`} fill="none" stroke={TROUBLE} strokeWidth={3.5} strokeLinejoin="round" />
                <g transform={`translate(${-14 * smooth(cr)},0)`}>
                  <line x1={PX - 250} x2={PX - 12} y1={434} y2={434} stroke={INK} strokeWidth={3} />
                </g>
                <g transform={`translate(${14 * smooth(cr)},0)`}>
                  <line x1={PX + 40} x2={PX + 260} y1={434} y2={434} stroke={GOLD} strokeWidth={3} />
                </g>
              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}

export const vizScene = () => scene;

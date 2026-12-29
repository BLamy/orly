// Reinforcement Learning, chapter 1: three slot machines with crimson belief gauges, played for real by greedy,
// epsilon-greedy and UCB, then scored by regret.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AGENT,
  Arrow,
  Coin,
  DIM,
  Defs,
  EPS,
  GOLD,
  GREEDY,
  GoldSquare,
  INK,
  Label,
  Pill,
  RIGHT,
  Rulebook,
  SOFT,
  TROUBLE,
  Tile,
  Token,
  UCB,
  VALUE,
  VALUE_HOT,
  VALUE_LIT,
  bump,
  clamp01,
  lerp,
  partial,
  smooth,
  stag,
  ui,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-rl-1';

// ── the three machines and the recorded runs ──────────────────────────────
const P = [0.35, 0.55, 0.7];
const T = 2000;
const UCB_C = 0.5;
interface Snap {
  arm: number;
  reward: number;
  random: boolean;
  est: number[];
  counts: number[];
  regret: number;
  bonus: number[];
}
function play(seed: number, rule: 'greedy' | 'eps' | 'ucb'): Snap[] {
  const rand = mulberry32(seed);
  const counts = [0, 0, 0];
  const sums = [0, 0, 0];
  let regret = 0;
  const out: Snap[] = [];
  for (let t = 0; t < T; t++) {
    let arm = 0;
    let random = false;
    if (t < 3) arm = t; // one pull each to start
    else if (rule === 'eps' && rand() < 0.1) {
      arm = Math.floor(rand() * 3);
      random = true;
    } else if (rule === 'ucb') {
      let best = -Infinity;
      for (let a = 0; a < 3; a++) {
        const s = sums[a] / counts[a] + UCB_C * Math.sqrt(Math.log(t + 1) / counts[a]);
        if (s > best) {
          best = s;
          arm = a;
        }
      }
    } else {
      for (let a = 1; a < 3; a++) if (sums[a] / counts[a] > sums[arm] / counts[arm]) arm = a;
    }
    const reward = rand() < P[arm] ? 1 : 0;
    counts[arm]++;
    sums[arm] += reward;
    regret += 0.7 - P[arm];
    out.push({
      arm,
      reward,
      random,
      est: counts.map((c, i) => (c ? sums[i] / c : 0)),
      counts: [...counts],
      regret,
      bonus: counts.map((c) => (c ? UCB_C * Math.sqrt(Math.log(t + 2) / c) : 0)),
    });
  }
  return out;
}
// greedy: first pulls A miss, B win, C miss, then locked on B (1 / 1998 / 1 pulls, regret 300.05)
const GREEDY_RUN = play(16, 'greedy');
// epsilon-greedy, epsilon 0.1: regret 35.2, 189 random pulls
const EPS_RUN = play(21, 'eps');
// UCB, c 0.5: regret 12.5
const UCB_RUN = play(21, 'ucb');
const RUNS = [GREEDY_RUN, GREEDY_RUN, EPS_RUN, UCB_RUN];
const BLANK: Snap = { arm: -1, reward: 0, random: false, est: [0, 0, 0], counts: [0, 0, 0], regret: 0, bonus: [0, 0, 0] };
const snapAfter = (run: Snap[], k: number): Snap => (k <= 0 ? BLANK : run[Math.min(run.length, k) - 1]);

// regret series every 10 turns
const series = (run: Snap[]) => {
  const pts: [number, number][] = [[0, 0]];
  for (let t = 10; t <= T; t += 10) pts.push([t, run[t - 1].regret]);
  return pts;
};
const G_SER = series(GREEDY_RUN);
const E_SER = series(EPS_RUN);
const U_SER = series(UCB_RUN);

// ── layout ────────────────────────────────────────────────────────────────
interface Lay {
  x0: number;
  x1: number;
  x2: number;
  y: number;
  k: number;
}
const ROW: Lay = { x0: 455, x1: 690, x2: 925, y: 128, k: 1 };
const STRIP: Lay = { x0: 586, x1: 640, x2: 694, y: 34, k: 0.27 };
const UCBROW: Lay = { x0: 455, x1: 690, x2: 925, y: 150, k: 1 };
const W_C = { x: 190, y: 300, r: 86 }; // the wheel

// chart
const CX0 = 210;
const CY0 = 478;
const CY1 = 196;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);

  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0 · three machines, hidden rates, 2000 turns
  const rowIn = ch('rowIn');
  tl.tween(rowIn, 1, { at: 0.02, dur: 1.3, ease: ease.enter });
  const qMark = ch('qMark');
  tl.tween(qMark, 1, { at: voice.on(0, 'nobody') - 0.1, dur: 0.7, ease: ease.enter });
  const counterIn = ch('counterIn');
  tl.tween(counterIn, 1, { at: voice.on(0, 'Every'), dur: 0.5, ease: ease.enter });
  const demoLever = ch('demoLever');
  tl.tween(demoLever, 1, { at: voice.on(0, 'pull'), dur: 1.1, ease: ease.linear });
  const demoTurn = ch('demoTurn');
  tl.set(demoTurn, 1, voice.on(0, 'costs') + 0.1);
  const total = ch('total');
  tl.tween(total, 1, { at: voice.on(0, 'two thousand'), dur: 0.6, ease: ease.pop });
  const exampleTag = ch('exampleTag');
  tl.tween(exampleTag, 1, { at: voice.on(0, 'rates') , dur: 0.6, ease: ease.enter });

  // line 1 · explore or exploit
  const question = ch('question');
  tl.tween(question, 1, { at: voice.on(1, 'hardest') - 0.1, dur: 0.6, ease: ease.enter });
  const exploreTag = ch('exploreTag');
  tl.tween(exploreTag, 1, { at: voice.on(1, 'spend'), dur: 0.5, ease: ease.enter });
  const glass = ch('glass');
  tl.tween(glass, 1, { at: voice.on(1, 'spend'), dur: 0.4, ease: ease.enter });
  tl.tween(glass, 3, { at: voice.on(1, 'turns'), dur: 2.6, ease: ease.linear });
  const exploitTag = ch('exploitTag');
  tl.tween(exploitTag, 1, { at: voice.on(1, 'spend#2'), dur: 0.5, ease: ease.enter });
  const pour = ch('pour');
  tl.tween(pour, 1, { at: voice.on(1, 'cashing') - 0.1, dur: 2.0, ease: ease.linear });
  const l1Out = voice.end(1) + 0.3;
  for (const c of [question, exploreTag, exploitTag]) tl.tween(c, 0, { at: l1Out, dur: 0.5, ease: ease.move });
  tl.tween(glass, 4, { at: voice.on(1, 'or') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(qMark, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });

  // the run that drives the gauges
  const run = ch('run');
  const turn = ch('turn');
  const detail = ch('detail', 1);
  const fill = ch('fill', 1);

  // line 2 · greedy
  const badgeG = ch('badgeG');
  tl.tween(badgeG, 1, { at: voice.on(2, 'pure') , dur: 0.5, ease: ease.pop });
  tl.set(run, 1, voice.on(2, 'pure'));
  tl.set(demoTurn, 0, voice.on(2, 'pure'));
  tl.tween(turn, 3, { at: voice.on(2, 'Pull') + 0.05, dur: 1.4, ease: ease.linear });
  const bestGlow = ch('bestGlow');
  tl.tween(bestGlow, 1, { at: voice.on(2, 'forever'), dur: 0.5, ease: ease.enter });
  tl.tween(turn, 11, { at: voice.on(2, 'pull#2'), dur: 6.5, ease: ease.linear });
  const beliefTag = ch('beliefTag');
  tl.tween(beliefTag, 1, { at: voice.on(2, 'Watch'), dur: 0.5, ease: ease.enter });
  tl.tween(beliefTag, 0, { at: voice.on(3, 'locks') , dur: 0.5, ease: ease.move });

  // line 3 · the trap
  const lucky = ch('lucky');
  tl.tween(lucky, 1, { at: voice.on(3, 'lucky'), dur: 1.2, ease: ease.linear });
  const lock = ch('lock');
  tl.tween(lock, 1, { at: voice.on(3, 'locks') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(turn, 40, { at: voice.on(3, 'locks') + 0.3, dur: 1.4, ease: ease.linear });
  tl.set(detail, 0, voice.on(3, 'locks') + 1.7);
  tl.tween(turn, T, { at: voice.on(3, 'locks') + 1.7, dur: 5.6, ease: (u) => u * u });
  const dimAC = ch('dimAC');
  tl.tween(dimAC, 1, { at: voice.on(3, 'never'), dur: 0.6, ease: ease.move });
  const ghostC = ch('ghostC');
  tl.tween(ghostC, 1, { at: voice.on(3, 'never#2'), dur: 0.7, ease: ease.enter });
  const stamp = ch('stamp');
  tl.tween(stamp, 1, { at: voice.on(3, 'no exploration') - 0.05, dur: 0.45, ease: ease.pop });

  // line 4 · epsilon-greedy
  const fix = voice.on(4, 'classic');
  for (const c of [lock, stamp, ghostC, dimAC, badgeG, bestGlow]) tl.tween(c, 0, { at: fix, dur: 0.6, ease: ease.move });
  tl.tween(fill, 0, { at: fix, dur: 0.7, ease: ease.move });
  const badgeE = ch('badgeE');
  tl.tween(badgeE, 1, { at: fix + 0.3, dur: 0.5, ease: ease.pop });
  tl.set(run, 2, fix + 0.75);
  tl.set(turn, 0, fix + 0.75);
  tl.set(detail, 1, fix + 0.75);
  tl.set(fill, 1, fix + 0.76);
  const coin = ch('coin');
  tl.tween(coin, 1, { at: voice.on(4, 'one') - 0.1, dur: 0.4, ease: ease.enter });
  const spin = ch('spin');
  tl.tween(spin, 4, { at: voice.on(4, 'coin'), dur: 1.6, ease: ease.move });
  tl.tween(turn, 3, { at: voice.on(4, 'coin') + 0.1, dur: 1.4, ease: ease.linear });
  const wheel = ch('wheel');
  tl.tween(coin, 0, { at: voice.on(4, 'Ninety') - 0.15, dur: 0.4, ease: ease.move });
  tl.tween(wheel, 1, { at: voice.on(4, 'Ninety') - 0.1, dur: 0.6, ease: ease.pop });
  const slice90 = ch('slice90');
  tl.tween(slice90, 1, { at: voice.on(4, 'Ninety'), dur: 0.5, ease: ease.enter });
  tl.tween(turn, 11, { at: voice.on(4, 'exploit') - 0.4, dur: voice.on(4, 'Ten') - voice.on(4, 'exploit') + 0.4, ease: ease.linear });
  const slice10 = ch('slice10');
  tl.tween(slice10, 1, { at: voice.on(4, 'Ten'), dur: 0.5, ease: ease.enter });
  tl.tween(turn, 13, { at: voice.on(4, 'Ten'), dur: voice.on(4, 'pull') - voice.on(4, 'Ten'), ease: ease.linear });
  tl.tween(turn, 14, { at: voice.on(4, 'pull'), dur: 0.9, ease: ease.linear });
  tl.tween(turn, 17, { at: voice.on(4, 'just'), dur: 1.8, ease: ease.linear });

  // line 5 · a recorded run
  const recTag = ch('recTag');
  tl.tween(recTag, 1, { at: voice.on(5, 'real'), dur: 0.5, ease: ease.enter });
  tl.set(detail, 0, voice.on(5, 'real') + 0.3);
  tl.tween(turn, T, { at: voice.on(5, 'real') + 0.3, dur: voice.end(5) - voice.on(5, 'real') - 0.2, ease: (u) => Math.pow(u, 2.2) });

  // line 6 · the hidden truth, and the price
  const truth = ch('truth');
  tl.tween(truth, 1, { at: voice.on(6, 'dashed') - 0.1, dur: 0.9, ease: ease.draw });
  const truthNum = ch('truthNum');
  tl.tween(truthNum, 1, { at: voice.on(6, 'thirty'), dur: 0.5, ease: ease.enter });
  tl.tween(truthNum, 2, { at: voice.on(6, 'fifty'), dur: 0.5, ease: ease.enter });
  tl.tween(truthNum, 3, { at: voice.on(6, 'seventy'), dur: 0.5, ease: ease.enter });
  const worked = ch('worked');
  tl.tween(slice90, 0.0001, { at: voice.on(6, 'price') - 0.45, dur: 0.3, ease: ease.move });
  tl.tween(worked, 1, { at: voice.on(6, 'price') - 0.12, dur: 0.5, ease: ease.enter });

  // line 7 · regret
  const l7 = voice.on(7, 'compare');
  const lay = tl.channel<Lay>('lay', ROW);
  tl.tween(lay, STRIP, { at: l7, dur: 1.2, ease: ease.move });
  for (const c of [badgeE, wheel, worked, recTag, truthNum, slice10]) tl.tween(c, 0, { at: l7, dur: 0.6, ease: ease.move });
  const chart = ch('chart');
  tl.tween(chart, 1, { at: voice.on(7, 'count') - 0.1, dur: 1.0, ease: ease.draw });
  const eq = ch('eq');
  tl.tween(eq, 1, { at: voice.on(7, 'how') , dur: 0.6, ease: ease.enter });
  const lower = ch('lower');
  tl.tween(lower, 1, { at: voice.on(7, 'Lower') - 0.05, dur: 0.6, ease: ease.enter });
  const flat = ch('flat');
  tl.tween(flat, 1, { at: voice.on(7, 'flat') - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(flat, 0, { at: voice.end(7) + 1.9, dur: 0.5, ease: ease.move });

  // line 8 · greedy pays forever
  const gLine = ch('gLine');
  tl.tween(gLine, 1, { at: voice.on(8, 'Pure') , dur: 3.6, ease: ease.linear });
  const slope = ch('slope');
  const eqMove = ch('eqMove');
  tl.tween(eqMove, 1, { at: voice.end(7) + 1.9, dur: 1.0, ease: ease.move });
  tl.tween(eq, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(slope, 1, { at: voice.on(8, 'straight'), dur: 0.6, ease: ease.enter });
  const pulse = ch('pulse');
  tl.tween(pulse, 1, { at: voice.on(8, 'every'), dur: voice.duration - voice.on(8, 'every'), ease: ease.linear });
  const g300 = ch('g300');
  tl.tween(g300, 1, { at: voice.on(8, 'every') - 0.1, dur: 0.6, ease: ease.pop });

  // line 9 · epsilon-greedy bends
  const eLine = ch('eLine');
  tl.tween(eLine, 1, { at: voice.at(9), dur: 2.4, ease: ease.linear });
  const ymax = ch('ymax', 320);
  tl.tween(ymax, 40, { at: voice.on(9, 'never') - 0.1, dur: 1.5, ease: ease.move });
  tl.tween(slope, 0, { at: voice.on(9, 'never') - 0.1, dur: 0.5, ease: ease.move });
  const e35 = ch('e35');
  tl.tween(e35, 1, { at: voice.on(9, 'flattens'), dur: 0.6, ease: ease.pop });
  const tax = ch('tax');
  tl.tween(tax, 1, { at: voice.on(9, 'steady') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tax, 0, { at: voice.at(10) + 0.6, dur: 0.5, ease: ease.move });

  // line 10 · UCB: estimate + bonus
  const l10 = voice.at(10);
  const chartShift = ch('chartShift');
  tl.tween(chartShift, 1, { at: l10 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(lay, UCBROW, { at: l10 + 0.2, dur: 1.4, ease: ease.move });
  const gmax = ch('gmax', 1);
  tl.tween(gmax, 1.7, { at: l10 + 0.2, dur: 1.4, ease: ease.move });
  const badgeU = ch('badgeU');
  tl.tween(badgeU, 1, { at: voice.on(10, 'smarter'), dur: 0.5, ease: ease.pop });
  tl.tween(fill, 0, { at: l10 + 0.2, dur: 0.6, ease: ease.move });
  tl.set(run, 3, l10 + 0.9);
  tl.set(turn, 3, l10 + 0.9);
  tl.set(detail, 1, l10 + 0.9);
  tl.tween(fill, 1, { at: l10 + 0.95, dur: 0.6, ease: ease.enter });
  const caps = ch('caps');
  tl.tween(caps, 1, { at: voice.on(10, 'optimistic') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(turn, 21, { at: voice.on(10, 'grows') - 0.4, dur: voice.on(10, 'always') - voice.on(10, 'grows') + 0.3, ease: ease.linear });
  const crown = ch('crown');
  tl.tween(crown, 1, { at: voice.on(10, 'pick') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(turn, 41, { at: voice.on(10, 'highest') , dur: voice.end(10) - voice.on(10, 'highest') + 0.4, ease: ease.linear });

  // line 11 · upper confidence bound
  const ucbName = ch('ucbName');
  tl.tween(ucbName, 1, { at: voice.on(11, 'upper') - 0.1, dur: 0.6, ease: ease.enter });
  tl.set(detail, 0, voice.on(11, 'Exploration'));
  tl.tween(turn, T, { at: voice.on(11, 'Exploration'), dur: voice.on(11, 'in') - voice.on(11, 'Exploration'), ease: (u) => Math.pow(u, 1.8) });
  const level = ch('level');
  tl.tween(level, 1, { at: voice.on(11, 'weighs') - 0.1, dur: 0.7, ease: ease.enter });
  const topTag = ch('topTag');
  tl.tween(topTag, 1, { at: voice.on(11, 'bound') - 0.1, dur: 0.6, ease: ease.enter });

  // line 12 · UCB's regret
  const l12 = voice.at(12);
  for (const c of [ucbName, level, topTag, crown, badgeU]) tl.tween(c, 0, { at: l12, dur: 0.5, ease: ease.move });
  tl.tween(lay, STRIP, { at: l12 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(gmax, 1, { at: l12 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(caps, 0, { at: l12, dur: 0.6, ease: ease.move });
  tl.tween(chartShift, 0, { at: l12 + 0.2, dur: 1.2, ease: ease.move });
  const uLine = ch('uLine');
  tl.tween(uLine, 1, { at: voice.on(12, 'Its'), dur: 2.2, ease: ease.linear });
  const u12 = ch('u12');
  tl.tween(u12, 1, { at: voice.on(12, 'flat') , dur: 0.6, ease: ease.pop });
  const doubt = ch('doubt');
  tl.tween(doubt, 1, { at: voice.on(12, 'doubt'), dur: 0.6, ease: ease.enter });

  // line 13 · the scoreboard
  const l13 = voice.at(13);
  const endCard = ch('endCard');
  tl.tween(endCard, 1, { at: l13 - 0.2, dur: 1.3, ease: ease.move });
  for (const c of [counterIn, exampleTag, doubt, chart]) tl.tween(c, 0, { at: l13 - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(lay, { ...STRIP, y: -160 }, { at: l13 - 0.2, dur: 0.8, ease: ease.move });
  const budget = ch('budget');
  tl.tween(budget, 1, { at: voice.on(13, 'budget') - 0.1, dur: 0.6, ease: ease.enter });
  const book = ch('book');
  tl.tween(book, 1, { at: voice.on(13, 'plans') - 0.1, dur: 0.6, ease: ease.enter });
  const learners = ch('learners');
  tl.tween(learners, 1, { at: voice.on(13, 'Learners'), dur: 1.2, ease: ease.linear });

  // line 14 · leave the casino
  const leave = ch('leave');
  tl.tween(leave, 1, { at: voice.on(14, 'leave') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(book, 0, { at: voice.on(14, 'leave') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(budget, 0, { at: voice.on(14, 'leave') - 0.1, dur: 0.5, ease: ease.move });
  const steps = ch('steps');
  tl.tween(steps, 1, { at: voice.on(14, 'choices'), dur: 0.5, ease: ease.move });
  tl.tween(steps, 2, { at: voice.on(14, 'stand') - 0.1, dur: 0.5, ease: ease.move });
  const route = ch('route');
  tl.tween(route, 1, { at: voice.on(14, 'reward') - 0.1, dur: 1.1, ease: ease.draw });

  return {
    tl, eqMove, life, rowIn, qMark, counterIn, demoLever, demoTurn, total, exampleTag, question, exploreTag, glass, exploitTag, pour,
    run, turn, detail, fill, badgeG, bestGlow, beliefTag, lucky, lock, dimAC, ghostC, stamp, badgeE, coin, spin, wheel,
    slice90, slice10, recTag, truth, truthNum, worked, lay, chart, eq, lower, flat, gLine, slope, pulse, g300, eLine, ymax,
    e35, tax, chartShift, gmax, caps, crown, ucbName, level, topTag, badgeU, uLine, u12, doubt, endCard, budget, book, learners, leave,
    steps, route,
  };
}
const scene = buildScene();

// ── a slot machine ────────────────────────────────────────────────────────
interface MachineProps {
  i: number;
  x: number;
  y: number;
  k: number;
  rise: number;
  life: number;
  est: number;
  cap: number;
  gmax: number;
  q: number;
  lever: number;
  pulls: number | null;
  dim: number;
  glow: number;
  truth: number;
  trueNum: number;
  ghost: number;
  result: number; // >0 win pop, <0 miss pop, magnitude = progress
  spark: number;
  crown: number;
  labels: number;
}
const GW = 84; // gauge window width
const G_TOP = 84;
const G_BOT = 318;
function Machine(p: MachineProps) {
  if (p.rise <= 0.001) return null;
  const lift = (1 - p.rise) * 80;
  const op = p.rise * (1 - 0.55 * p.dim);
  const gx = -22; // gauge centre, local
  const gh = G_BOT - G_TOP;
  const unit = gh / p.gmax;
  const level = Math.min(p.est, p.gmax);
  const yE = G_BOT - unit * level;
  const yC = G_BOT - unit * Math.min(p.gmax, p.est + p.cap);
  const leverA = (-58 + p.lever * 112) * (Math.PI / 180);
  const px = 96;
  const py = 214;
  const knob = { x: px + Math.cos(leverA) * 74, y: py + Math.sin(leverA) * 74 };
  const letter = 'ABC'[p.i];
  const bulbs = 9;
  return (
    <g transform={`translate(${p.x},${p.y + lift}) scale(${p.k})`}>
      <g opacity={op}>
        {/* glow behind when it is the chosen one */}
        {p.glow > 0.01 && <ellipse cx={0} cy={190} rx={170} ry={250} fill={`url(#${ID}-pick)`} opacity={p.glow} />}
        {/* lever */}
        <rect x={92} y={196} width={16} height={40} rx={5} fill="#3b4150" />
        <line x1={px + 4} y1={py + 4} x2={knob.x} y2={knob.y} stroke="#9aa3b5" strokeWidth={7} strokeLinecap="round" />
        <circle cx={knob.x} cy={knob.y} r={14} fill={VALUE_HOT} />
        <circle cx={knob.x - 4} cy={knob.y - 4} r={5} fill="#ffb3c6" opacity={0.7} />
        {/* body */}
        <rect x={-96} y={40} width={192} height={326} rx={24} fill={`url(#${ID}-body)`} stroke="#ffffff" strokeOpacity={0.1} strokeWidth={1.5} />
        <rect x={-90} y={46} width={6} height={300} rx={3} fill="#ffffff" opacity={0.06} />
        {/* marquee */}
        <rect x={-96} y={0} width={192} height={58} rx={18} fill={`url(#${ID}-marquee)`} stroke="#ffffff" strokeOpacity={0.12} />
        {Array.from({ length: bulbs }, (_, b) => {
          const on = 0.5 + 0.5 * Math.sin(p.life * 900 - b * 1.3 + p.i * 2);
          const bx = -80 + (b * 160) / (bulbs - 1);
          return <circle key={b} cx={bx} cy={8} r={3.2} fill={GOLD} opacity={0.25 + 0.6 * on} />;
        })}
        <text x={0} y={46} fontSize={34} fill={INK} textAnchor="middle" fontWeight={800} fontFamily={ui} opacity={clamp01((p.k - 0.5) / 0.2)}>
          {letter}
        </text>
        {/* gauge window */}
        <rect x={gx - GW / 2 - 6} y={G_TOP - 8} width={GW + 12} height={gh + 16} rx={14} fill="#0b0d12" stroke="#ffffff" strokeOpacity={0.14} />
        {/* the belief liquid */}
        {p.est > 0.001 && (
          <>
            <rect x={gx - GW / 2} y={yE} width={GW} height={G_BOT - yE} rx={6} fill={`url(#${ID}-liquid)`} />
            <rect x={gx - GW / 2} y={yE - 1.5} width={GW} height={4} rx={2} fill="#ff9fb8" opacity={0.9} />
          </>
        )}
        {/* the optimism cap */}
        {p.cap > 0.001 && (
          <g>
            <rect x={gx - GW / 2} y={yC} width={GW} height={Math.max(0, yE - yC)} rx={4} fill={`url(#${ID}-capfill)`} />
            <rect x={gx - GW / 2} y={yC} width={GW} height={Math.max(0, yE - yC)} rx={4} fill={`url(#${ID}-caphatch)`} />
            <rect x={gx - GW / 2} y={yC - 1} width={GW} height={3} rx={1.5} fill="#ffffff" opacity={0.9} />
          </g>
        )}
        {/* 100% tick when the gauge holds more than 1 */}
        {p.gmax > 1.05 && (
          <g opacity={clamp01((p.gmax - 1) * 3)}>
            <line x1={gx - GW / 2 - 6} x2={gx + GW / 2 + 6} y1={G_BOT - unit} y2={G_BOT - unit} stroke={SOFT} strokeOpacity={0.5} strokeWidth={1.5} />
          </g>
        )}
        {/* the hidden question */}
        {p.q > 0.01 && (
          <g opacity={p.q}>
            <circle cx={gx} cy={(G_TOP + G_BOT) / 2} r={44} fill={GOLD} opacity={0.08 + 0.06 * Math.sin(p.life * 400 + p.i)} />
            <text x={gx} y={(G_TOP + G_BOT) / 2 + 26} fontSize={76} fill={GOLD} textAnchor="middle" fontWeight={800} fontFamily={ui}>
              ?
            </text>
          </g>
        )}
        {/* the hidden truth */}
        {p.truth > 0.01 && (
          <line
            x1={gx - GW / 2 - 10}
            x2={gx - GW / 2 - 10 + (GW + 20) * p.truth}
            y1={G_BOT - unit * P[p.i]}
            y2={G_BOT - unit * P[p.i]}
            stroke="#ffffff"
            strokeWidth={4}
            strokeDasharray="10 7"
          />
        )}
        {p.ghost > 0.01 && (
          <g opacity={p.ghost}>
            <rect x={gx - GW / 2} y={G_BOT - unit * P[p.i]} width={GW} height={unit * P[p.i]} rx={6} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={2} strokeDasharray="6 6" />
            <line x1={gx - GW / 2 - 10} x2={gx + GW / 2 + 10} y1={G_BOT - unit * P[p.i]} y2={G_BOT - unit * P[p.i]} stroke="#ffffff" strokeWidth={4} strokeDasharray="10 7" />
          </g>
        )}
        {/* the estimate written beside the gauge */}
        {p.labels * (1 - p.trueNum) > 0.01 && p.pulls !== null && p.pulls > 0 && (
          <text x={gx + GW / 2 + 12} y={Math.max(G_TOP + 18, Math.min(G_BOT, yE + 9))} fontSize={26} fill={INK} fontWeight={700} fontFamily={ui} opacity={p.labels * (1 - p.trueNum)}>
            {`${Math.round(p.est * 100)}%`}
          </text>
        )}
        {p.trueNum > 0.01 && (
          <text x={gx + GW / 2 + 10} y={G_BOT - unit * P[p.i] + 11} fontSize={31} fill="#ffffff" fontWeight={800} fontFamily={ui} opacity={p.trueNum} stroke="#07090d" strokeWidth={5} strokeOpacity={0.7} paintOrder="stroke">
            {`${Math.round(P[p.i] * 100)}%`}
          </text>
        )}
      </g>
      {/* pulls */}
      {p.pulls !== null && p.rise > 0.5 && (
        <text x={0} y={352} fontSize={24} fill={p.dim > 0.5 ? SOFT : DIM} textAnchor="middle" fontWeight={600} fontFamily={ui} opacity={p.labels}>
          {p.pulls === 1 ? '1 pull' : `${p.pulls.toLocaleString('en-US')} pulls`}
        </text>
      )}
      {/* a result pops out of the top */}
      {p.result > 0.01 && p.result < 1 && <Coin id={ID} x={0} y={-10 - 70 * smooth(p.result * 1.6)} r={22} opacity={1 - smooth((p.result - 0.6) / 0.4)} />}
      {p.result < -0.01 && p.result > -1 && (
        <g opacity={1 - smooth((-p.result - 0.6) / 0.4)} transform={`translate(0,${-24 - 50 * smooth(-p.result * 1.6)})`}>
          <circle r={22} fill="#2a1414" stroke={TROUBLE} strokeWidth={3} />
          <path d="M-9 -9 L9 9 M9 -9 L-9 9" stroke={TROUBLE} strokeWidth={4.5} strokeLinecap="round" />
        </g>
      )}
      {p.spark > 0.01 && (
        <g opacity={p.spark}>
          <circle cx={0} cy={-12} r={10 + 16 * (1 - p.spark)} fill="none" stroke={EPS} strokeWidth={3} />
          <circle cx={0} cy={-12} r={5} fill={EPS} />
        </g>
      )}
      {p.crown > 0.01 && (
        <g opacity={p.crown} transform={`translate(-62,${36 - 8 * (1 - p.crown)}) scale(0.62)`}>
          <path d="M-26 10 L-30 -18 L-14 -4 L0 -24 L14 -4 L30 -18 L26 10 Z" fill={GOLD} stroke="#fff1bd" strokeWidth={1.5} />
        </g>
      )}
    </g>
  );
}

// ── the stage ─────────────────────────────────────────────────────────────
function fmtTurns(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const runIdx = s.get(S.run);
  const runArr = RUNS[runIdx];
  const turn = s.get(S.turn);
  const detail = s.get(S.detail);
  const fill = s.get(S.fill);
  const lay = s.get(S.lay);
  const gmax = s.get(S.gmax);
  const k = Math.floor(turn);
  const f = turn - k;
  const prev = runIdx ? snapAfter(runArr, k) : BLANK;
  const next = runIdx ? snapAfter(runArr, k + 1) : BLANK;
  const atEnd = k >= T;
  const cur = runIdx && !atEnd ? runArr[k] : null; // the pull in progress
  const settle = smooth((f - 0.45) / 0.4);
  const est = [0, 1, 2].map((i) => lerp(prev.est[i], atEnd ? prev.est[i] : next.est[i], detail > 0.5 ? settle : f) * fill);
  const bonus = [0, 1, 2].map((i) => lerp(prev.bonus[i], atEnd ? prev.bonus[i] : next.bonus[i], detail > 0.5 ? settle : f));
  const counts = f > 0.5 && !atEnd ? next.counts : prev.counts;
  const shown = runIdx ? (f > 0.5 && !atEnd ? k + 1 : k) : s.get(S.demoTurn);

  // which estimate looks best (for the glow)
  let bestArm = 0;
  for (let a = 1; a < 3; a++) if (est[a] > est[bestArm] + 1e-9) bestArm = a;
  // the tallest stack (for the crown)
  let crownArm = 0;
  for (let a = 1; a < 3; a++) if (est[a] + bonus[a] > est[crownArm] + bonus[crownArm] + 1e-9) crownArm = a;

  // recent random pull, for sparks in the fast replay
  let sparkArm = -1;
  let sparkU = 0;
  if (runIdx === 2 && detail < 0.5 && k > 3 && !atEnd) {
    for (let j = k; j > Math.max(3, k - 6); j--) {
      if (EPS_RUN[j - 1].random) {
        sparkArm = EPS_RUN[j - 1].arm;
        sparkU = 1 - (k - j + f) / 6;
        break;
      }
    }
  }

  const rowIn = s.get(S.rowIn);
  const xs = [lay.x0, lay.x1, lay.x2];
  const glass = s.get(S.glass);
  const pour = s.get(S.pour);
  const demo = s.get(S.demoLever);
  const labelsOn = clamp01((lay.k - 0.5) / 0.3);

  const machines = [0, 1, 2].map((i) => {
    let lever = 0;
    let result = 0;
    if (cur && cur.arm === i && detail > 0.5) {
      lever = bump(Math.min(1, f / 0.7));
      if (f > 0.35) result = (cur.reward ? 1 : -1) * ((f - 0.35) / 0.65);
    }
    if (i === 1) {
      lever = Math.max(lever, bump(demo), bump((pour * 3) % 1) * (pour > 0 && pour < 1 ? 1 : 0));
    }
    return (
      <Machine
        key={i}
        i={i}
        x={xs[i]}
        y={lay.y}
        k={lay.k}
        rise={stag(rowIn, i, 3, 1.5)}
        life={life}
        est={est[i]}
        cap={bonus[i] * s.get(S.caps) * fill}
        gmax={gmax}
        q={s.get(S.qMark)}
        lever={lever}
        pulls={runIdx ? counts[i] : null}
        dim={i === 1 ? 0 : s.get(S.dimAC)}
        glow={Math.max(i === bestArm ? s.get(S.bestGlow) : 0, i === 1 ? bump(s.get(S.lucky)) : 0)}
        truth={s.get(S.truth)}
        trueNum={clamp01(s.get(S.truthNum) - i)}
        ghost={i === 2 ? s.get(S.ghostC) : 0}
        result={result}
        spark={i === sparkArm ? sparkU : 0}
        crown={i === crownArm ? s.get(S.crown) : 0}
        labels={labelsOn}
      />
    );
  });

  // chart scales
  const chartU = s.get(S.chart);
  const x1 = 1000;
  const shift = s.get(S.chartShift);
  const ym = s.get(S.ymax);
  const X = (t: number) => CX0 + (t / T) * (x1 - CX0);
  const Y = (v: number) => CY0 - (v / ym) * (CY0 - CY1);
  const toPx = (ser: [number, number][]) => ser.map(([t, v]) => [X(t), Y(v)] as [number, number]);
  const gU = s.get(S.gLine);
  const eU = s.get(S.eLine);
  const uU = s.get(S.uLine);
  const endCard = s.get(S.endCard);
  const leave = s.get(S.leave);
  const chartOp = chartU;

  // where the greedy line leaves the chart
  const gTop = Math.min(T, (ym / 0.15) * 1.0);
  const gExitX = X(Math.min(T, gTop));

  // wheel pointer
  const wheelU = s.get(S.wheel);
  const landOf = (j: number) => {
    if (j < 0) return -90 + 180;
    const sn = EPS_RUN[j];
    const r = mulberryAngle(j);
    return sn.random ? -90 + (r - 0.5) * 26 : -90 + 30 + r * 300;
  };
  const pointer = runIdx === 2 ? (detail > 0.5 ? lerp(landOf(k - 1), landOf(k) + 720, smooth(Math.min(1, f / 0.5))) : life * 40000) : 90;

  // UCB stacks level line
  const stackTop = Math.max(...[0, 1, 2].map((i) => est[i] + bonus[i]));

  // end card positions
  const finals = [
    { name: 'greedy', v: '300', color: GREEDY },
    { name: 'ε-greedy', v: '35', color: EPS },
    { name: 'UCB', v: '12', color: UCB },
  ];

  // grid of the next chapter
  const gridX = lerp(1400, 730, leave);
  const GC = 70;
  const gy0 = 88;
  const stepsU = s.get(S.steps);
  const tokR = stepsU <= 1 ? 5 - smooth(stepsU) : 4 + smooth(stepsU - 1);
  const routePts: [number, number][] = [
    [0, 5],
    [0, 0],
    [5, 0],
  ].map(([c, r]) => [gridX + (c + 0.5) * GC, gy0 + (r + 0.5) * GC]);

  return (
    <g>
      <Defs id={ID} />
      <defs>
        <linearGradient id={`${ID}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#323848" />
          <stop offset="0.6" stopColor="#1d212b" />
          <stop offset="1" stopColor="#151820" />
        </linearGradient>
        <linearGradient id={`${ID}-marquee`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a1a2a" />
          <stop offset="1" stopColor="#2a1019" />
        </linearGradient>
        <linearGradient id={`${ID}-liquid`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={VALUE} />
          <stop offset="0.45" stopColor={VALUE_HOT} />
          <stop offset="1" stopColor={VALUE} />
        </linearGradient>
        <linearGradient id={`${ID}-capfill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.12" />
        </linearGradient>
        <pattern id={`${ID}-caphatch`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="10" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2.5" />
        </pattern>
        <clipPath id={`${ID}-chartclip`}>
          <rect x={CX0 - 4} y={CY1 - 6} width={1100} height={CY0 - CY1 + 10} />
        </clipPath>
        <radialGradient id={`${ID}-pick`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={VALUE_HOT} stopOpacity="0.34" />
          <stop offset="1" stopColor={VALUE_HOT} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${ID}-lens`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#9fd8ff" stopOpacity="0.06" />
        </radialGradient>
      </defs>

      {/* ── the machines ── */}
      {lay.y > -150 && machines}

      {/* line 0: the turn counter and the example tag */}
      <g opacity={s.get(S.counterIn)}>
        <text x={1236} y={82} textAnchor="end" fontFamily={ui} fontSize={28} fill={INK} stroke="#07090d" strokeWidth={5} strokeOpacity={0.7} paintOrder="stroke">
          <tspan fontSize={44} fontWeight={800}>{fmtTurns(shown)}</tspan>
          <tspan fontSize={28} fontWeight={600} fill={SOFT} opacity={s.get(S.total)}>{' / 2,000'}</tspan>
          <tspan fontSize={24} fontWeight={600} fill={DIM}>{' turns'}</tspan>
        </text>
      </g>
      <Label x={1236} y={116} size={21} color={DIM} anchor="end" weight={500} opacity={s.get(S.exampleTag) * (1 - endCard)}>
        an example: made-up rates
      </Label>
      <Label x={1236} y={146} size={22} color={SOFT} anchor="end" weight={600} opacity={s.get(S.recTag)}>
        a recorded run
      </Label>

      {/* line 1: explore or exploit */}
      <Label x={640} y={82} size={34} weight={700} opacity={s.get(S.question)}>
        learn or cash in?
      </Label>
      {(() => {
        const o = s.get(S.exploreTag);
        if (o <= 0.001) return null;
        return (
          <g opacity={o}>
            <Label x={190} y={260} size={36} weight={800} color={INK}>
              explore
            </Label>
            <Label x={190} y={298} size={26} weight={500} color={SOFT}>
              try machines
            </Label>
            <Label x={190} y={330} size={26} weight={500} color={SOFT}>
              to learn
            </Label>
          </g>
        );
      })()}
      {glass > 0.01 && glass < 4 && (() => {
        const hop = Math.min(2, Math.max(0, glass - 1));
        const i0 = Math.floor(hop);
        const t = hop - i0;
        const xA = ROW.x0 + (ROW.x1 - ROW.x0) * i0;
        const x = lerp(xA, xA + (ROW.x1 - ROW.x0), smooth(t));
        const y = 250 - 70 * bump(t) * (i0 < 2 || t < 1 ? 1 : 0);
        const op = Math.min(clamp01(glass), clamp01(4 - glass) * 2);
        return (
          <g opacity={op} transform={`translate(${x - 22},${y})`}>
            <circle r={40} fill={`url(#${ID}-lens)`} stroke={INK} strokeWidth={6} />
            <line x1={28} y1={28} x2={64} y2={64} stroke={INK} strokeWidth={11} strokeLinecap="round" />
          </g>
        );
      })()}
      {(() => {
        const o = s.get(S.exploitTag);
        if (o <= 0.001) return null;
        return (
          <g opacity={o}>
            <Label x={1150} y={260} size={36} weight={800} color={GOLD}>
              exploit
            </Label>
            <Label x={1150} y={298} size={26} weight={500} color={SOFT}>
              cash in on
            </Label>
            <Label x={1150} y={330} size={26} weight={500} color={SOFT}>
              the best-looking
            </Label>
          </g>
        );
      })()}
      {pour > 0.001 && pour < 1 &&
        [0, 1, 2, 3, 4, 5].map((j) => {
          const u = clamp01(pour * 2.2 - j * 0.22);
          if (u <= 0 || u >= 1) return null;
          const x = lerp(ROW.x1, 1150, u);
          const y = lerp(ROW.y + 60, 236, u) - 40 * bump(u);
          return <Coin key={j} id={ID} x={x} y={y} r={18} spin={u * 2} text="" opacity={1 - smooth((u - 0.8) / 0.2)} />;
        })}

      {/* the strategy column */}
      <Pill x={190} y={96} text="greedy" color={GREEDY} size={30} opacity={s.get(S.badgeG)} />
      {(() => {
        const o = s.get(S.badgeE);
        if (o <= 0.001) return null;
        return (
          <g opacity={o}>
            <Pill x={190} y={96} text="ε-greedy · ε = 0.1" color={EPS} size={26} w={268} />
            <Label x={190} y={152} size={22} color={DIM} weight={500}>
              ε: a small chance
            </Label>
          </g>
        );
      })()}
      {(() => {
        const o = s.get(S.beliefTag);
        if (o <= 0.001) return null;
        const xA = ROW.x0 - 22 - GW / 2 - 10;
        return (
          <g opacity={o}>
            <Label x={190} y={232} size={30} weight={800} color={VALUE_LIT}>
              bar = belief
            </Label>
            <Label x={190} y={268} size={24} weight={500} color={SOFT}>
              what the player
            </Label>
            <Label x={190} y={298} size={24} weight={500} color={SOFT}>
              believes: average
            </Label>
            <Label x={190} y={328} size={24} weight={500} color={SOFT}>
              payout so far
            </Label>
            <Arrow x1={300} y1={280} x2={xA - 6} y2={330} color={VALUE_LIT} width={3} head={12} />
          </g>
        );
      })()}
      {(() => {
        const o = s.get(S.lock);
        if (o <= 0.001) return null;
        const shackle = (1 - smooth(o)) * 14;
        return (
          <g opacity={clamp01(o * 2)}>
            <g transform={`translate(96,180)`}>
              <path d={`M-12 ${-4 - shackle} V${-16 - shackle} A12 12 0 0 1 12 ${-16 - shackle} V${-4 - shackle}`} fill="none" stroke={INK} strokeWidth={5} />
              <rect x={-18} y={-6} width={36} height={28} rx={5} fill={INK} />
              <circle cx={0} cy={6} r={4} fill="#1a1c22" />
            </g>
            <Label x={126} y={192} size={30} anchor="start" weight={800}>
              locked on B
            </Label>
          </g>
        );
      })()}
      {(() => {
        const o = s.get(S.ghostC);
        if (o <= 0.001) return null;
        const yy = ROW.y + G_BOT - (G_BOT - G_TOP) * 0.7;
        return (
          <g opacity={o}>
            <Label x={1090} y={yy + 36} size={28} anchor="start" weight={800}>
              C pays 70%
            </Label>
            <Label x={1090} y={yy + 66} size={22} anchor="start" weight={500} color={SOFT}>
              never found out
            </Label>
          </g>
        );
      })()}
      {(() => {
        const o = s.get(S.stamp);
        if (o <= 0.001) return null;
        const sc = 1.4 - 0.4 * o;
        return (
          <g opacity={clamp01(o * 1.5)} transform={`translate(190,320) rotate(-7) scale(${sc})`}>
            <rect x={-128} y={-62} width={256} height={124} rx={10} fill="#1a0e0c" fillOpacity={0.6} stroke={TROUBLE} strokeWidth={4} />
            <text x={0} y={-14} fontSize={28} fill={TROUBLE} textAnchor="middle" fontWeight={800} fontFamily={ui}>
              no exploration,
            </text>
            <text x={0} y={36} fontSize={28} fill={TROUBLE} textAnchor="middle" fontWeight={800} fontFamily={ui}>
              no correction
            </text>
          </g>
        );
      })()}
      {/* the coin flip, then the wheel */}
      {s.get(S.coin) > 0.01 && <Coin id={ID} x={W_C.x} y={W_C.y} r={64} spin={s.get(S.spin)} text="" opacity={s.get(S.coin)} />}
      {wheelU > 0.01 && (
        <g opacity={clamp01(wheelU * 1.5)}>
          <g transform={`translate(${W_C.x},${W_C.y}) scale(${0.6 + 0.4 * wheelU})`}>
            <circle r={W_C.r + 8} fill="#12151c" stroke="#ffffff" strokeOpacity={0.12} />
            <path d={wedge(W_C.r, -90 + 18, 270 - 18)} fill="#2c3340" stroke="#4a5265" strokeWidth={1.5} />
            <path d={wedge(W_C.r, -90 - 18, -90 + 18)} fill={EPS} />
            <line x1={0} y1={0} x2={Math.cos((pointer * Math.PI) / 180) * (W_C.r - 10)} y2={Math.sin((pointer * Math.PI) / 180) * (W_C.r - 10)} stroke={INK} strokeWidth={5} strokeLinecap="round" />
            <circle r={9} fill={INK} />
          </g>
          <g opacity={s.get(S.slice10)}>
            <Label x={W_C.x} y={W_C.y - W_C.r - 22} size={26} weight={700} color={EPS}>
              10%: at random
            </Label>
          </g>
          <g opacity={s.get(S.slice90)}>
            <Label x={W_C.x} y={W_C.y + W_C.r + 44} size={26} weight={700}>
              90%: best-looking
            </Label>
          </g>
        </g>
      )}
      {(() => {
        const o = s.get(S.worked);
        if (o <= 0.001) return null;
        return (
          <g opacity={o}>
            <Label x={W_C.x} y={W_C.y + W_C.r + 44} size={26} weight={600}>
              10% of 2,000
            </Label>
            <Label x={W_C.x} y={W_C.y + W_C.r + 86} size={34} weight={800} color={EPS}>
              = about 200
            </Label>
            <Label x={W_C.x} y={W_C.y + W_C.r + 118} size={21} weight={500} color={DIM}>
              worked out: wasted pulls
            </Label>
          </g>
        );
      })()}
      {/* ── the regret chart ── */}
      {chartOp > 0.001 && shift < 0.999 && (
        <g opacity={Math.min(1, chartOp * 1.5)} transform={`translate(${-1300 * shift},0)`}>
          {/* axes */}
          <line x1={CX0} y1={CY0} x2={lerp(CX0, x1 + 10, chartU)} y2={CY0} stroke={SOFT} strokeWidth={2.5} />
          <line x1={CX0} y1={CY0} x2={CX0} y2={lerp(CY0, CY1 - 8, chartU)} stroke={SOFT} strokeWidth={2.5} />
          {[0, 2000].map((t) => (
            <Label key={t} x={X(t)} y={CY0 + 32} size={22} color={DIM} weight={500} opacity={chartU}>
              {t.toLocaleString('en-US')}
            </Label>
          ))}
          <Label x={x1 + 4} y={CY0 + 62} size={24} color={SOFT} weight={600} anchor="end" opacity={chartU}>
            turns
          </Label>
          {[100, 300, 20, 40].map((v) => {
            const big = v >= 100;
            const o = (big ? clamp01((ym - 80) / 120) : clamp01((120 - ym) / 60)) * (v <= ym + 0.5 ? 1 : 0);
            if (o <= 0.01) return null;
            return (
              <g key={v} opacity={o * chartU}>
                <line x1={CX0 - 8} x2={CX0} y1={Y(v)} y2={Y(v)} stroke={SOFT} strokeWidth={2} />
                <line x1={CX0} x2={x1} y1={Y(v)} y2={Y(v)} stroke="#ffffff" strokeOpacity={0.06} />
                <Label x={CX0 - 14} y={Y(v) + 8} size={22} color={DIM} weight={500} anchor="end">
                  {String(v)}
                </Label>
              </g>
            );
          })}
          <Label x={CX0 - 14} y={CY0 + 8} size={22} color={DIM} weight={500} anchor="end" opacity={chartU}>
            0
          </Label>
          <Label x={CX0} y={CY1 - 26} size={28} weight={700} anchor="start" opacity={chartU}>
            regret
            <tspan fill={SOFT} fontWeight={500} fontSize={24}>{' = expected reward given up'}</tspan>
          </Label>
          {/* lower is better */}
          {s.get(S.lower) > 0.01 && (
            <g opacity={s.get(S.lower)}>
              <Arrow x1={118} y1={250} x2={118} y2={250 + 170 * smooth(s.get(S.lower))} color={RIGHT} width={5} head={18} />
              <text transform="translate(88,335) rotate(-90)" fontSize={24} fill={RIGHT} textAnchor="middle" fontWeight={700} fontFamily={ui}>
                lower is better
              </text>
            </g>
          )}
          {/* the price of one pull of B */}
          {s.get(S.eq) > 0.01 && (
            <g opacity={s.get(S.eq)} transform={`translate(${330 * s.get(S.eqMove) + CX0 + 40},${150 * s.get(S.eqMove) + 290}) scale(${1 - 0.15 * s.get(S.eqMove)}) translate(${-(CX0 + 40)},-290)`}>
              <Label x={CX0 + 40} y={262} size={26} weight={500} color={SOFT} anchor="start">
                each pull of B instead of C:
              </Label>
              <Label x={CX0 + 40} y={316} size={46} weight={800} anchor="start">
                70% − 55% = 0.15
              </Label>
            </g>
          )}
          {/* flat means stopped paying: a sketch */}
          {s.get(S.flat) > 0.01 && (
            <g opacity={Math.min(1, s.get(S.flat) * 2)}>
              <path d={partial([[700, 440], [790, 384], [860, 372], [980, 372]], s.get(S.flat))} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
              <Label x={920} y={350} size={26} weight={700}>
                flat = stopped paying
              </Label>
              <Label x={700} y={350} size={20} weight={500} color={DIM}>
                a sketch
              </Label>
            </g>
          )}
          {/* the three lines */}
          <g clipPath={`url(#${ID}-chartclip)`}>
            {gU > 0.001 && <path d={partial(toPx(G_SER), gU)} fill="none" stroke={GREEDY} strokeWidth={5} strokeLinecap="round" />}
            {eU > 0.001 && <path d={partial(toPx(E_SER), eU)} fill="none" stroke={EPS} strokeWidth={5} strokeLinecap="round" />}
            {uU > 0.001 && <path d={partial(toPx(U_SER), uU)} fill="none" stroke={UCB} strokeWidth={5} strokeLinecap="round" />}
            {/* a pulse on the greedy line every turn */}
            {gU > 0.99 && ym > 200 &&
              [0, 1, 2, 3].map((j) => {
                const u = (s.get(S.pulse) * 30 + j / 4) % 1;
                const t = u * T;
                return <circle key={j} cx={X(t)} cy={Y(t * 0.15)} r={6} fill={GREEDY} opacity={0.8} />;
              })}
          </g>
          {/* greedy's labels */}
          {gU > 0.05 && ym > 200 && (
            <Label x={X(T * Math.min(gU, 0.62)) - 30} y={Y(T * Math.min(gU, 0.62) * 0.15) - 22} size={30} weight={800} color={GREEDY} anchor="end">
              greedy
            </Label>
          )}
          {s.get(S.slope) > 0.01 && (
            <g opacity={s.get(S.slope)} transform={`translate(${X(1150)},${Y(1150 * 0.15) + 40}) rotate(${(Math.atan2(Y(1) * 0 + (Y(300) - Y(0)), X(2000) - X(0)) * 180) / Math.PI})`}>
              <text x={0} y={0} fontSize={28} fill={INK} textAnchor="middle" fontWeight={700} fontFamily={ui} stroke="#07090d" strokeWidth={5} strokeOpacity={0.7} paintOrder="stroke">
                0.15 per turn
              </text>
            </g>
          )}
          {s.get(S.g300) > 0.01 && ym > 200 && (
            <g opacity={clamp01(s.get(S.g300)) * clamp01((ym - 200) / 60)}>
              <Label x={X(T) + 22} y={Y(300) + 30} size={84} weight={800} color={GREEDY} anchor="start">
                300
              </Label>
              <Label x={X(T) + 26} y={Y(300) + 70} size={24} weight={600} color={SOFT} anchor="start">
                0.15 × 2,000 = 300
              </Label>
            </g>
          )}
          {ym <= 200 && gU > 0.99 && (
            <g opacity={clamp01((200 - ym) / 60)}>
              <Label x={gExitX + 16} y={CY1 + 22} size={28} weight={800} color={GREEDY} anchor="start">
                greedy: 300 ↑
              </Label>
            </g>
          )}
          {/* epsilon-greedy */}
          {eU > 0.3 && (
            <Label x={X(1250)} y={Y(E_SER[125][1]) - 22} size={30} weight={800} color={EPS}>
              ε-greedy
            </Label>
          )}
          {s.get(S.e35) > 0.01 && (
            <g opacity={s.get(S.e35)}>
              <Label x={X(T) + 22} y={Y(35.2) + 30} size={84} weight={800} color={EPS} anchor="start">
                35
              </Label>
            </g>
          )}
          {s.get(S.tax) > 0.01 && (
            <g opacity={s.get(S.tax)}>
              <Label x={X(1500)} y={Y(E_SER[150][1]) + 92} size={26} weight={700} color={EPS}>
                still paying: 10% random
              </Label>
              {[0, 1, 2].map((j) => {
                const u = (life * 60 + j / 3) % 1;
                const t = 1600 + j * 150;
                return <circle key={j} cx={X(t)} cy={Y(EPS_RUN[t - 1].regret) + 8 + u * 22} r={5} fill={EPS} opacity={1 - u} />;
              })}
            </g>
          )}
          {/* UCB */}
          {uU > 0.3 && (
            <Label x={X(1250)} y={Y(U_SER[125][1]) + 44} size={30} weight={800} color={UCB}>
              UCB
            </Label>
          )}
          {s.get(S.u12) > 0.01 && (
            <Label x={X(T) + 22} y={Y(12.5) + 30} size={84} weight={800} color={UCB} anchor="start" opacity={s.get(S.u12)}>
              12
            </Label>
          )}
          {s.get(S.doubt) > 0.01 && (
            <Label x={X(1550)} y={Y(19)} size={26} weight={600} color={UCB} opacity={s.get(S.doubt)}>
              doubt drains
            </Label>
          )}
        </g>
      )}

      {/* UCB: the badge, the names of the two parts of a stack, the rule */}
      <Pill x={190} y={96} text="UCB" color={UCB} size={30} opacity={s.get(S.badgeU)} />
      {s.get(S.caps) > 0.01 && lay.k > 0.9 && (() => {
        const unit = (G_BOT - G_TOP) / gmax;
        const baseY = lay.y + G_BOT;
        const gl = lay.x0 - 22 - GW / 2 - 8;
        const yEst = baseY - (unit * est[0]) / 2;
        const yBon = baseY - unit * (est[0] + bonus[0] / 2);
        const yE = Math.min(yEst, baseY - 18);
        const yB = Math.min(yBon, yE - 40);
        return (
          <g opacity={s.get(S.caps)}>
            <Label x={330} y={yE + 9} size={26} weight={700} color={VALUE_LIT} anchor="end">
              estimate
            </Label>
            <Label x={330} y={yB + 9} size={26} weight={700} color={INK} anchor="end">
              + bonus
            </Label>
            <line x1={340} x2={gl} y1={yE} y2={yEst} stroke={VALUE_LIT} strokeWidth={2.5} />
            <line x1={340} x2={gl} y1={yB} y2={yBon} stroke={INK} strokeWidth={2.5} />
          </g>
        );
      })()}
      <Label x={640} y={78} size={32} weight={800} color={GOLD} opacity={s.get(S.crown) * (1 - s.get(S.ucbName))}>
        pick the tallest stack
      </Label>
      <Label x={640} y={78} size={34} weight={800} color={UCB} opacity={s.get(S.ucbName)}>
        UCB = upper confidence bound
      </Label>
      {s.get(S.topTag) > 0.01 && (
        <g opacity={s.get(S.topTag)}>
          <Label x={190} y={190} size={26} weight={700}>
            top of stack =
          </Label>
          <Label x={190} y={224} size={24} weight={500} color={SOFT}>
            how high the rate
          </Label>
          <Label x={190} y={254} size={24} weight={500} color={SOFT}>
            could be
          </Label>
        </g>
      )}
      {s.get(S.level) > 0.01 && lay.k > 0.9 && (() => {
        const unit = (G_BOT - G_TOP) / gmax;
        const yy = lay.y + G_BOT - unit * stackTop;
        return (
          <line x1={lay.x0 - 80} x2={lerp(lay.x0 - 80, lay.x2 + 40, s.get(S.level))} y1={yy} y2={yy} stroke={GOLD} strokeWidth={3} strokeDasharray="10 7" opacity={0.95} />
        );
      })()}

      {/* ── the scoreboard: regret after 2000 turns, as bars to scale ── */}
      {endCard > 0.001 && (() => {
        const L = smooth(leave);
        const BX = 400;
        const PX_PER = 1.9; // px per unit of regret
        return (
          <g>
            <Label x={lerp(640, 230, L)} y={lerp(160, 170, L)} size={30} weight={600} color={SOFT} opacity={endCard}>
              regret after 2,000 turns
            </Label>
            {finals.map((fz, i) => {
              const v = Number(fz.v);
              const yA = 236 + i * 86;
              const yB = 250 + i * 84;
              const y = lerp(yA, yB, L);
              const nameX = lerp(BX - 20, 280, L);
              const barW = v * PX_PER * smooth(clamp01(endCard * 2.2 - 0.4 - i * 0.25)) * (1 - L);
              const numX = lerp(BX + barW + 18, 300, L);
              const pulseK = 1 + 0.08 * bump(clamp01(s.get(S.learners) * 3 - i));
              const o = stag(endCard, i, 3, 1);
              return (
                <g key={fz.name} opacity={o}>
                  <Label x={nameX} y={y + 12} size={lerp(34, 28, L)} weight={700} color={fz.color} anchor="end">
                    {fz.name}
                  </Label>
                  {barW > 0.5 && (
                    <g>
                      <rect x={BX} y={y - 26} width={barW} height={52} rx={10} fill={fz.color} opacity={0.9} />
                      <rect x={BX} y={y - 26} width={barW} height={10} rx={5} fill="#ffffff" opacity={0.18} />
                    </g>
                  )}
                  <g transform={`translate(${numX},${y + 22}) scale(${pulseK})`}>
                    <text x={0} y={0} fontSize={lerp(66, 56, L)} fill={fz.color} fontWeight={800} fontFamily={ui} stroke="#07090d" strokeWidth={5} strokeOpacity={0.6} paintOrder="stroke">
                      {fz.v}
                    </text>
                  </g>
                </g>
              );
            })}
            <g opacity={s.get(S.budget)}>
              <Label x={640} y={492} size={34} weight={700}>
                exploration = a budget
              </Label>
            </g>
            <g opacity={s.get(S.book)}>
              <Rulebook x={1110} y={388} s={80} />
              <Label x={1110} y={466} size={26} weight={700} color={INK}>
                known rules:
              </Label>
              <Label x={1110} y={494} size={22} weight={500} color={SOFT}>
                never tries a move
              </Label>
            </g>
          </g>
        );
      })()}

      {/* ── the next world ── */}
      {leave > 0.001 && (
        <g opacity={clamp01(leave * 1.4)}>
          {Array.from({ length: 36 }, (_, j) => {
            const c = j % 6;
            const r = Math.floor(j / 6);
            if (c === 5 && r === 0) return null;
            return <Tile key={j} id={ID} x={gridX + c * GC} y={gy0 + r * GC} s={GC} />;
          })}
          <GoldSquare id={ID} x={gridX + 5 * GC} y={gy0} s={GC} />
          {stepsU > 0.05 && <circle cx={gridX + 0.5 * GC} cy={gy0 + 4.5 * GC} r={GC * 0.18} fill="none" stroke={AGENT} strokeOpacity={0.5} strokeWidth={3} />}
          {stepsU > 1.05 && <circle cx={gridX + 0.5 * GC} cy={gy0 + 5.5 * GC} r={GC * 0.26} fill="none" stroke={AGENT} strokeOpacity={0.35} strokeWidth={3} />}
          {s.get(S.route) > 0.01 && (
            <g>
              <path d={partial(routePts, s.get(S.route))} fill="none" stroke={GOLD} strokeWidth={4} strokeDasharray="2 12" strokeLinecap="round" />
              <Label x={gridX + 3 * GC} y={gy0 + 1.6 * GC} size={30} weight={800} color={GOLD} opacity={smooth((s.get(S.route) - 0.5) / 0.5)}>
                10 moves away
              </Label>
            </g>
          )}
          <Token id={ID} x={gridX + 0.5 * GC} y={gy0 + (tokR + 0.5) * GC} r={GC * 0.32} look={[0.2, stepsU > 0 && stepsU < 1 ? -1 : stepsU > 1 && stepsU < 2 ? 1 : -0.3]} />
        </g>
      )}
    </g>
  );
}

// ── helpers ───────────────────────────────────────────────────────────────
const ANG = (() => {
  const rand = mulberry32(77);
  return Array.from({ length: T }, () => rand());
})();
function mulberryAngle(j: number): number {
  return ANG[Math.max(0, Math.min(T - 1, j))];
}
function wedge(r: number, a0: number, a1: number): string {
  const p = (a: number) => `${(Math.cos((a * Math.PI) / 180) * r).toFixed(2)},${(Math.sin((a * Math.PI) / 180) * r).toFixed(2)}`;
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M0,0 L${p(a0)} A${r},${r} 0 ${large} 1 ${p(a1)} Z`;
}

export const vizScene = () => scene;

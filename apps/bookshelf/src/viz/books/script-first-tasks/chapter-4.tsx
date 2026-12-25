// Script First, chapter 4: fifteen rounds as a staircase of ever-taller steps. One solver stands still at the foot and two
// equal gauges score it on round 1 and round 15; the verified jobs heap up; a second model trains on them and rises on a
// 0–100 meter, close to the solver but not past it. Then the limits, and the machine set down as the next first step.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  CHECK,
  DIM,
  FONT,
  GLASS,
  Gear,
  GearDefs,
  KINDS,
  Label,
  PASS,
  Sandbox,
  Solver,
  StageLight,
  TXT,
  Tape,
  clamp,
  lerp,
  mix,
  ringAngle,
  ringCentres,
  smooth,
} from './cast';
import type { Ring } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'script-first-tasks-4';
const QWEN = '#7fe3d4';
const GREY = '#8d97a8';

// ── the staircase: 15 rounds, each step taller than the last ──
const N = 15;
const SX = 230;
const SW = 36;
const BASE = 500;
const RISE = Array.from({ length: N + 1 }, (_, i) => 6 + 1.5 * i);
const TOPS: number[] = (() => {
  const t: number[] = [];
  let y = BASE;
  for (let i = 0; i < N; i++) {
    y -= RISE[i];
    t.push(y);
  }
  return t;
})();
const stepL = (i: number) => SX + i * SW;
const stepX = (i: number) => SX + i * SW + SW / 2;
/** feet on step c (fractional c hops between steps) */
function onStairs(c: number): [number, number] {
  const i = Math.floor(clamp(c, 0, N - 1));
  const f = clamp(c, 0, N - 1) - i;
  if (i >= N - 1) return [stepX(N - 1), TOPS[N - 1]];
  const hop = Math.sin(f * Math.PI) * 12;
  return [lerp(stepX(i), stepX(i + 1), f), lerp(TOPS[i], TOPS[i + 1], f) - hop];
}
// the arrow "jobs get harder" runs just above the step corners
const ARROW: [number, number][] = Array.from({ length: 11 }, (_, k) => [stepL(k + 2) - 12, TOPS[k + 2] - 26]);
const ARROW_D = ARROW.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
const ARROW_LEN = ARROW.reduce((s, p, k) => (k ? s + Math.hypot(p[0] - ARROW[k - 1][0], p[1] - ARROW[k - 1][1]) : 0), 0);
const ARROW_TIP = (() => {
  const [x1, y1] = ARROW[ARROW.length - 2];
  const [x2, y2] = ARROW[ARROW.length - 1];
  return { x: x2, y: y2, a: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI };
})();
const ARROW_LBL = (() => {
  const [x1, y1] = ARROW[7];
  const [x2, y2] = ARROW[8];
  const a = Math.atan2(y2 - y1, x2 - x1);
  return { x: (x1 + x2) / 2 + Math.sin(a) * 20, y: (y1 + y2) / 2 - Math.cos(a) * 20, deg: (a * 180) / Math.PI };
})();

// ── the fixed solver, and its two gauges ──
const DS = { x: 150, y: 500, s: 0.62 };
const GAUGE = { w: 46, top: 84, bot: 234 };
const G1 = stepX(0);
const G15 = stepX(N - 1);
const gy = (frac: number) => GAUGE.bot - frac * (GAUGE.bot - GAUGE.top);

// ── the Terminal-Bench 2 meter: 0 to 100 ──
const LX = 930;
const L0 = 500;
const LTOP = 160;
const ly = (v: number) => L0 - (v / 100) * (L0 - LTOP);
const QWX = 780;

// ── six datasets, same budget (Table 5, Terminal-Bench 2) ──
const BARS = [
  { name: 'OpenThoughts', v: 41.95 },
  { name: 'TMax', v: 41.57 },
  { name: 'LiteCoder', v: 42.7 },
  { name: 'Nemotron', v: 39.7 },
  { name: 'SETA', v: 40.45 },
  { name: "the paper's data", v: 46.82 },
];
const BW = 52;
const barX = (j: number) => 380 + j * 84 + (j === 5 ? 10 : 0);

// ── the RL run on three tests, Qwen after RL vs DeepSeek: three ladders of the same size, 0 to 100 ──
const TRIO = [
  { x: 520, name: 'Terminal-Bench 2', q: 49.44, d: 51.68, qs: '49.4', ds: '51.7' },
  { x: 780, name: 'Terminal-Bench Hard', q: 32.0, d: 36.0, qs: '32.0', ds: '36.0' },
  { x: 1040, name: 'Long-Horizon Terminal Bench', q: 22.07, d: 30.0, qs: '22.1', ds: '30.0' },
];

// ── accepted jobs per 1,000 seeds tried, one bar per round, on its own axis above the staircase ──
const YB = 228;
const YK = 0.11;
const YAX = SX - 12;
const Y_R1 = 551.6;
const Y_R15 = 530.0;
const Y_LO = 498.2;
const Y_HI = 572.2;

// ── the pile of verified jobs ──
const PILE = (() => {
  const r = mulberry32(44);
  const out: { x: number; y: number; rot: number; i: number }[] = [];
  const n = 150;
  for (let i = 0; i < n; i++) {
    const layer = Math.floor(Math.sqrt(i * 1.4));
    const w = Math.max(40, 270 - layer * 17);
    out.push({ x: 1075 + (r() - 0.5) * w, y: 488 - layer * 7 - r() * 5, rot: (r() - 0.5) * 50, i });
  }
  return out;
})();

// a made-up pair of jobs, eight lines each: six lines are the same on both (lit amber), two differ (grey)
const ROWS = [
  { w: 56, shared: true, ind: 0 },
  { w: 44, shared: true, ind: 1 },
  { w: 50, shared: true, ind: 1 },
  { w: 36, shared: false, ind: 0 },
  { w: 54, shared: true, ind: 1 },
  { w: 40, shared: true, ind: 2 },
  { w: 46, shared: false, ind: 0 },
  { w: 30, shared: true, ind: 0 },
];
const CARD = { w: 92, h: 132 };
const CARD_A = { x: 982, y: 330 };
const CARD_B = { x: 1100, y: 330 };
const BIN = { x: 1198, top: 352, w: 66, h: 46 };
/** line 1's chips, beside the round-15 gauge */
const CHIP_X = 802;
/** line 6's reward meter, and the verifier gear that feeds it */
const RW = { x: 410, y: 250, w: 200, gx: 350 };

const BOXRING: Ring = { cx: 1040, cy: 330, r: 54 };
const FOOT: Ring = { cx: 150, cy: 458, r: 22 };

/** ladders 2 and 3 join once the first has slid past */
const trioIn = (trio: number, j: number) => clamp((trio - 0.55 - (j - 1) * 0.15) / 0.3);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const on = (l: number, w: string) => voice.on(l, w);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  const stairs = c('stairs');
  const stairA = c('stairA', 1);
  const arrow = c('arrow');
  const arrowA = c('arrowA', 1);
  const s479lbl = c('s479lbl');
  const arrowLit = c('arrowLit');
  const rounds = c('rounds');
  const ds = c('ds');
  const who = c('who');
  const wrote = c('wrote');
  const tries = c('tries');
  const gauges = c('gauges', 1);
  const g1 = c('g1');
  const g1fill = c('g1fill');
  const g1num = c('g1num');
  const g1smp = c('g1smp');
  const g15 = c('g15');
  const g15fill = c('g15fill');
  const g15num = c('g15num');
  const g15smp = c('g15smp');
  const same = c('same');
  const harder = c('harder');
  const corner = c('corner');
  const pile = c('pile');
  const pileNum = c('pileNum');
  const pileWord = c('pileWord');
  const stamps = c('stamps');
  const price = c('price');
  const ft = c('ft');
  const notebook = c('notebook');
  const qw = c('qw');
  const qName = c('qName');
  const qClimb = c('qClimb', 3);
  const cards = c('cards');
  const books = c('books');
  const qGrow = c('qGrow');
  const lit3 = c('lit3');
  const meter = c('meter');
  const tbGlow = c('tbGlow');
  const toLadder = c('toLadder');
  const grey = c('grey');
  const fills = c('fills', 1);
  const qScore = c('qScore', 41.2);
  const s479 = c('s479');
  const s412b = c('s412b');
  const s412 = c('s412');
  const others = c('others');
  const budget = c('budget');
  const ours = c('ours');
  const pub = c('pub');
  const bracket = c('bracket');
  const four = c('four');
  const reward = c('reward');
  const verif = c('verif');
  const ticks = c('ticks');
  const s494 = c('s494');
  const dsMark = c('dsMark');
  const gap = c('gap');
  const mist = c('mist');
  const ceiling = c('ceiling');
  const yieldBars = c('yieldBars');
  const half = c('half');
  const ghost = c('ghost');
  const cardsIn = c('cardsIn');
  const very = c('very');
  const bin = c('bin');
  const weed = c('weed');
  const machine = c('machine');
  const agree = c('agree');
  const box = c('box');
  const lamp = c('lamp');
  const kept = c('kept');
  const toFoot = c('toFoot');
  const longTape = c('longTape');
  const pile2 = c('pile2');
  const proof1 = c('proof1');
  const proof2 = c('proof2');
  const keyA = c('keyA', 1);
  const solvedDef = c('solvedDef');
  const chips = c('chips');
  const gpt = c('gpt');
  const rlLbl = c('rlLbl');
  const trio = c('trio');
  const source = c('source');
  const source2 = c('source2');
  const failChip = c('failChip');
  const sameOut = c('sameOut');
  const qTag = c('qTag');
  const tuned = c('tuned');
  const mLamp = c('mLamp');
  const rewardNote = c('rewardNote');
  const lift = c('lift');
  const whoOut = c('whoOut');

  const fade = (chs: ReturnType<typeof c>[], at: number, dur = 0.5, to = 0) => {
    for (const ch of chs) tl.tween(ch, to, { at, dur, ease: ease.enter });
  };

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the staircase of rounds; the solver at its foot; round 1's gauge fills to nine-tenths
  tl.tween(stairs, 1, { at: 0, dur: 2.2, ease: ease.move });
  tl.tween(ds, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(who, 1, { at: on(0, 'solver') - 0.1, dur: 0.4, ease: ease.enter });
  // the arrow and the round names arrive with the staircase; its key is up from the first frame
  tl.tween(rounds, 1, { at: 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(arrow, 1, { at: on(0, 'model') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(g1, 1, { at: on(0, 'Given') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tries, 4, { at: on(0, 'four') - 0.05, dur: 0.8, ease: ease.linear });
  tl.tween(solvedDef, 1, { at: on(0, 'four') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(who, 2, { at: on(0, 'DeepSeek') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(wrote, 1, { at: on(0, 'wrote') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(g1fill, 0.9, { at: on(0, '90') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(g1num, 1, { at: on(0, '90') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(g1smp, 1, { at: on(0, 'sample') - 0.1, dur: 0.4, ease: ease.enter });

  // 1 — round 15's gauge, same scale, holds a sliver; the jobs did get harder
  tl.tween(g15, 1, { at: on(1, 'last') - 0.1, dur: 0.6, ease: ease.enter });
  // the staircase key steps aside while both gauges stand, and returns when they go
  tl.tween(keyA, 0, { at: on(1, 'last') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(wrote, 0, { at: on(1, 'last') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(same, 1, { at: on(1, 'same') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(g15fill, 0.025, { at: on(1, '2.5') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(g15num, 1, { at: on(1, '2.5') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(g15smp, 1, { at: on(1, '2.5') + 0.3, dur: 0.4, ease: ease.enter });
  // the notes of the line before give way as the new ones come, so the stage stays readable
  fade([solvedDef], on(1, 'last') - 0.1, 0.4);
  fade([g1smp], on(1, 'Few') - 0.15, 0.4);
  tl.tween(sameOut, 1, { at: on(1, 'Few') - 0.15, dur: 0.4, ease: ease.enter });
  // the paper's own measure of how near the failures came, on "Few failures came close"
  tl.tween(failChip, 1, { at: on(1, 'Few') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(corner, 1, { at: on(1, 'did') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(harder, 1, { at: on(1, 'did') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(arrowLit, 1, { at: on(1, 'did') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(chips, 1, { at: on(1, 'did') - 0.1, dur: 0.7, ease: ease.move });
  // the second solver's check takes the sample note's place under the 2.5% gauge
  tl.tween(g15smp, 0, { at: on(1, 'harder') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(gpt, 1, { at: on(1, 'harder') - 0.05, dur: 0.4, ease: ease.enter });

  // 2 — tens of thousands of verified jobs, at pennies each
  fade([corner, chips, failChip, gpt], on(2, 'tens') - 0.3);
  tl.tween(pile, 1, { at: on(2, 'tens') - 0.1, dur: 2.2, ease: ease.move });
  tl.tween(pileNum, 1, { at: on(2, 'tens') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pileWord, 1, { at: on(2, 'verified') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(stamps, 1, { at: on(2, 'verified') - 0.1, dur: 3.2, ease: ease.linear });
  tl.tween(price, 1, { at: on(2, 'five cents') - 0.05, dur: 0.5, ease: ease.pop });

  // 3 — fine-tuning: a second model, Qwen, keeps its successful runs as worked examples
  const t3 = voice.at(3);
  fade([gauges, tries, harder, arrowLit], t3 - 0.3, 0.6);
  tl.tween(keyA, 1, { at: t3 + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(arrowA, 0.35, { at: t3 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(ft, 1, { at: on(3, 'Fine') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(notebook, 1, { at: on(3, 'worked') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(qw, 1, { at: on(3, 'another') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(qName, 1, { at: on(3, 'Qwen') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(qClimb, 6, { at: on(3, 'attempt') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(cards, 1, { at: on(3, 'successful') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(books, 1, { at: on(3, 'examples#2') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(qGrow, 1, { at: on(3, 'examples#2') + 0.4, dur: 0.4, ease: ease.pop });

  // 4 — Terminal-Bench 2: grey to 41.2 before tuning, teal to 47.9 after
  const t4 = voice.at(4);
  fade([pile, pileNum, pileWord, stamps, price, ft, notebook, cards, wrote], t4 - 0.3, 0.6);
  // Qwen steps back down to the foot of the staircase before the line starts, and stays there for all of it: the paper
  // says three rounds of examples, not which three
  tl.tween(qClimb, 3, { at: voice.end(3) - 0.15, dur: 1.0, ease: ease.move });
  tl.tween(s479lbl, 1, { at: on(4, 'After') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(qTag, 1, { at: on(4, 'After') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(stairA, 0.3, { at: t4 - 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(meter, 1, { at: t4 - 0.15, dur: 0.6, ease: ease.enter });
  // on "averaged 47.9 percent" a teal fill rises to 47.9 and a small lamp lights on the meter's mark
  tl.tween(tuned, 1, { at: on(4, 'averaged') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(mLamp, 1, { at: on(4, 'averaged') + 0.85, dur: 0.4, ease: ease.pop });
  tl.tween(s479, 1, { at: on(4, '47.9') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tbGlow, 1, { at: on(4, 'Terminal') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tbGlow, 0, { at: on(4, 'Terminal') + 0.9, dur: 0.8, ease: ease.enter });
  tl.tween(s412b, 1, { at: on(4, 'Before') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(s412, 1, { at: on(4, '41.2') - 0.1, dur: 0.4, ease: ease.pop });

  // 5 — a separate run: six datasets, equal budgets; the paper's beats the best public set by about four points
  const t5 = voice.at(5);
  tl.tween(stairA, 0, { at: t5 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(others, 1, { at: on(5, 'terminal') - 0.1, dur: 0.7, ease: ease.move });
  fade([fills, s479, s479lbl, qTag, mLamp, s412, s412b, qw], on(5, 'separate') - 0.1);
  // while Qwen is away, it is set on the meter at its untuned 41.2, ready for the next line
  tl.set(tuned, 0, on(5, 'separate') + 0.6);
  tl.set(grey, 1, on(5, 'separate') + 0.6);
  tl.set(toLadder, 1, on(5, 'separate') + 0.6);
  tl.tween(qGrow, 0, { at: on(5, 'separate') + 0.6, dur: 0.1, ease: ease.linear });
  tl.tween(budget, 1, { at: on(5, 'equal') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(ours, 1, { at: on(5, 'paper') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(pub, 1, { at: on(5, 'best') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(bracket, 1, { at: on(5, 'about') - 0.1, dur: 0.4, ease: ease.draw });
  tl.tween(four, 1, { at: on(5, 'four') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tbGlow, 1, { at: on(5, 'Terminal') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tbGlow, 0, { at: on(5, 'Terminal') + 0.9, dur: 0.6, ease: ease.enter });

  // 6 — reinforcement learning: rewards for verifier checks; Qwen climbs from 41.2 to just short of DeepSeek
  const t6 = voice.at(6);
  fade([others, budget, ours, pub, bracket, four], t6 - 0.3, 0.6);
  tl.tween(fills, 1, { at: t6 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(qw, 1, { at: t6 - 0.1, dur: 0.6, ease: ease.enter });
  // the lift is named from the first word
  tl.tween(rlLbl, 1, { at: t6 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rewardNote, 1, { at: on(6, 'rewards') - 0.05, dur: 0.5, ease: ease.enter });
  // "passing the verifier's checks": a verifier gear sends checks, one by one, into a reward meter that arrives with
  // the first of them
  tl.tween(verif, 1, { at: on(6, 'passing') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(reward, 1, { at: on(6, 'passing') + 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(ticks, 6, { at: on(6, 'passing'), dur: voice.after(6, 'checks') - on(6, 'passing'), ease: ease.linear });
  // "Trained that way": the meter's fill flows into Qwen and lifts it
  tl.tween(lift, 1, { at: on(6, 'Trained') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(qScore, 49.44, { at: on(6, 'Trained'), dur: 1.3, ease: ease.move });
  fade([reward, verif, rewardNote], on(6, 'close') - 0.2, 0.4);
  tl.tween(s494, 1, { at: on(6, 'close') - 0.1, dur: 0.4, ease: ease.enter });
  // "close to DeepSeek": the ladder slides left and two more of the same size join it
  tl.tween(trio, 1, { at: on(6, 'close') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(dsMark, 1, { at: on(6, 'DeepSeek') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gap, 1, { at: on(6, 'not') - 0.1, dur: 0.5, ease: ease.enter });

  // 7 — the paper stopped at round 15: about half the seeds accepted in every round; a few jobs very alike
  const t7 = voice.at(7);
  fade([meter, fills, qw, s494, dsMark, gap, rlLbl, trio], t7 - 0.3, 0.6);
  tl.tween(stairA, 1, { at: t7 - 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(arrowA, 1, { at: t7 - 0.2, dur: 0.8, ease: ease.enter });
  // the key stays hidden through this line; on "its last round" the top fades into mist and the staircase dims
  tl.tween(keyA, 0, { at: t7 - 0.3, dur: 0.3, ease: ease.enter });
  // the solver is not talked about from here on; its name gives way so the limits can be read
  tl.tween(whoOut, 1, { at: t7 - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(mist, 1, { at: on(7, 'last') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(stairA, 0.3, { at: on(7, 'last') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(ceiling, 1, { at: on(7, 'may not') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(yieldBars, 1, { at: on(7, 'about') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(half, 1, { at: on(7, 'half') - 0.1, dur: 0.5, ease: ease.draw });
  tl.tween(ghost, 1, { at: on(7, 'may') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cardsIn, 1, { at: on(7, 'few') - 0.1, dur: 0.5, ease: ease.enter });
  // both cards stand side by side under the bracket from "very alike" until "weeding out", two seconds in all; only
  // then does the bin take the right-hand one, and the bracket and its gloss go with it
  tl.tween(very, 1, { at: on(7, 'very') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(bin, 1, { at: on(7, 'need') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(weed, 1, { at: on(7, 'out'), dur: 0.7, ease: ease.move });

  // 8 — script first, the rest agrees, a fresh sandbox decides; what passes seeds the next round
  const t8 = voice.at(8);
  fade([yieldBars, half, ghost, ceiling], t8 - 0.25);
  // the kept card stays a moment longer, so "kept" can be read
  fade([cardsIn, very, bin], t8 + 0.15);
  tl.tween(mist, 0.35, { at: t8 - 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(stairA, 1, { at: t8 - 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(keyA, 1, { at: t8 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(machine, 1, { at: on(8, 'longer') - 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(agree, 1, { at: on(8, 'agree') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(box, 1, { at: on(8, 'fresh') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(lamp, 1, { at: on(8, 'decide') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(kept, 1, { at: on(8, 'Only') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(ds, 0, { at: on(8, 'seeds') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(box, 2, { at: on(8, 'seeds') - 0.4, dur: 0.7, ease: ease.move });
  tl.tween(toFoot, 1, { at: on(8, 'seeds') - 0.15, dur: 1.2, ease: ease.move });

  // 9 — the ten-line script grown long; every job in the pile carries proof
  const t9 = voice.at(9);
  fade([kept], t9 - 0.3);
  tl.tween(mist, 0, { at: t9 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(longTape, 1, { at: on(9, 'grown') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(pile2, 1, { at: on(9, 'Like') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(pileNum, 1, { at: on(9, 'pile') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pileWord, 1, { at: on(9, 'pile') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(proof1, 1, { at: on(9, 'carries') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(proof2, 1, { at: on(9, 'proof') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(source, 1, { at: on(9, 'carries') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(source2, 1, { at: on(9, 'grown') + 0.6, dur: 0.5, ease: ease.enter });

  return {
    tl, life, stairs, stairA, arrow, arrowA, s479lbl, arrowLit, rounds, ds, who, wrote, tries, gauges, g1, g1fill, g1num, g1smp, g15, g15fill, g15num,
    g15smp, same, harder, corner, pile, pileNum, pileWord, stamps, price, ft, notebook, qw, qName, qClimb, cards, books,
    qGrow, lit3, meter, tbGlow, toLadder, grey, fills, qScore, s479, s412b, s412, others, budget, ours, pub, bracket, four, reward,
    verif, ticks, s494, dsMark, gap, mist, ceiling, yieldBars, half, ghost, cardsIn, very, bin, weed, machine, agree, box,
    lamp, kept, toFoot, longTape, pile2, proof1, proof2, keyA, solvedDef, chips, gpt, rlLbl, trio, source, source2,
    failChip, sameOut, qTag, tuned, mLamp, rewardNote, lift, whoOut,
  };
}
const scene = buildScene();

function Card({ x, y, rot, s = 1, check = true }: { x: number; y: number; rot: number; s?: number; check?: boolean }) {
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s})`}>
      <rect x={-14} y={-10} width={28} height={20} rx={3} fill="#e9edf5" stroke="#9aa6b8" strokeWidth={1} />
      {check && <path d="M-6,0 L-2,4 L6,-5" stroke={PASS} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

/** an upright gauge, `fill` 0..1 */
function Gauge({ x, fill, color }: { x: number; fill: number; color: string }) {
  const h = GAUGE.bot - GAUGE.top;
  return (
    <g>
      <rect x={x - GAUGE.w / 2} y={GAUGE.top} width={GAUGE.w} height={h} rx={8} fill="#121826" stroke={TXT} strokeOpacity={0.7} strokeWidth={2.5} />
      {fill > 0.001 && <rect x={x - GAUGE.w / 2 + 4} y={gy(fill) - 2} width={GAUGE.w - 8} height={GAUGE.bot - gy(fill)} rx={4} fill={color} />}
      {[0.25, 0.5, 0.75].map((f) => (
        <path key={f} d={`M${x - GAUGE.w / 2},${gy(f).toFixed(1)} h8`} stroke={TXT} strokeOpacity={0.6} strokeWidth={2} />
      ))}
    </g>
  );
}

/** a job card with code lines; `lit` lights the rows both example cards share */
function JobCard({ x, y, s = 1, lit, variant, opacity = 1 }: { x: number; y: number; s?: number; lit: number; variant: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s.toFixed(3)})`} opacity={opacity}>
      <rect x={-CARD.w / 2} y={-CARD.h / 2} width={CARD.w} height={CARD.h} rx={8} fill="#141a26" stroke={TXT} strokeOpacity={0.7} strokeWidth={2} />
      {ROWS.map((r, k) => {
        const w = r.shared ? r.w : variant ? 62 - r.w * 0.6 : r.w;
        return (
          <path
            key={k}
            d={`M${-32 + r.ind * 8},${-CARD.h / 2 + 15 + k * 14.5} h${w}`}
            stroke={r.shared ? mix(DIM, AMBER, lit) : DIM}
            strokeOpacity={r.shared ? 0.6 + 0.4 * lit : 0.6}
            strokeWidth={5}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (ch: ChannelRef<number>) => s.get(ch);
  const life = g(scene.life);
  const stairs = g(scene.stairs);
  const stairA = g(scene.stairA);
  const harder = g(scene.harder);
  const lit3 = g(scene.lit3);
  const gauges = g(scene.gauges);
  const tries = g(scene.tries);
  const who = g(scene.who);
  const pile = Math.max(g(scene.pile), g(scene.pile2));
  const stamps = Math.max(g(scene.stamps), g(scene.pile2));
  const qw = g(scene.qw);
  const qClimb = g(scene.qClimb);
  const cards = g(scene.cards);
  const books = g(scene.books);
  const qGrow = g(scene.qGrow);
  const meter = g(scene.meter);
  const toLadder = g(scene.toLadder);
  const grey = g(scene.grey);
  const tuned = g(scene.tuned);
  const fills = g(scene.fills);
  const qScore = g(scene.qScore);
  const budget = g(scene.budget);
  const ours = g(scene.ours);
  const ticks = g(scene.ticks);
  const lift = g(scene.lift);
  const gap = g(scene.gap);
  const trio = g(scene.trio);
  const chips = g(scene.chips);
  const rlLbl = g(scene.rlLbl);
  // the Terminal-Bench 2 ladder: at LX, then slid left to make room for the other two
  const T1X = lerp(LX, TRIO[0].x, trio);
  // where each of the three ladders stands, and how far in the two newcomers are
  const trioAt = (j: number) => (j === 0 ? { x: T1X, u: 1 } : { x: TRIO[j].x + 40 * (1 - trioIn(trio, j)), u: trioIn(trio, j) });
  const mist = g(scene.mist);
  const yieldBars = g(scene.yieldBars);
  const very = g(scene.very);
  const weed = g(scene.weed);
  const machine = g(scene.machine);
  const agree = g(scene.agree);
  const box = g(scene.box);
  const lamp = g(scene.lamp);
  const toFoot = g(scene.toFoot);
  const longTape = g(scene.longTape);
  const blink = Math.floor(life * 1.6) % 2 === 0 ? 1 : 0.15;

  // the meter's level for Qwen: grey rises to 41.2, then teal from there
  const level = 41.2 * grey + (qScore - 41.2);
  // Qwen: on the lower steps, then beside the meter at its level
  const [qx0, qy0] = onStairs(qClimb);
  const qX = lerp(qx0, T1X - (LX - QWX), toLadder);
  const qY = lerp(qy0, ly(level), toLadder);
  const qS = 0.56 * (1 + 0.12 * qGrow);
  const qLamp = 0.35 + 0.5 * clamp((level - 41.2) / 10) + 0.15 * qGrow;

  // the machine: boxed at right, then set at the foot of the stairs
  const mr: Ring = { cx: lerp(BOXRING.cx, FOOT.cx, toFoot), cy: lerp(BOXRING.cy, FOOT.cy, toFoot), r: lerp(BOXRING.r, FOOT.r, toFoot) };
  const mc = ringCentres(mr, 8 * (1 - agree));
  const mk = mr.r / 94;
  const theta = life * 0.42;
  const tapeRows = lerp(22, 347, longTape);
  const tapePitch = lerp(6 * mk * 1.2, (FOOT.cy - FOOT.r - 4 - 10 - 130) / 347, longTape);

  const wB = smooth(weed);

  return (
    <>
      <GearDefs id={ID} />
      <StageLight id={ID} x={560} y={330} r={700} />
      <defs>
        <linearGradient id={`${ID}-step`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4358" />
          <stop offset="1" stopColor="#141927" />
        </linearGradient>
        <radialGradient id={`${ID}-mist`}>
          <stop offset="0" stopColor="#cfd8e8" stopOpacity={0.5} />
          <stop offset="0.6" stopColor="#cfd8e8" stopOpacity={0.15} />
          <stop offset="1" stopColor="#cfd8e8" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* mist past the last step */}
      {mist > 0.01 && (
        <g opacity={mist}>
          <ellipse cx={740} cy={286} rx={150} ry={90} fill={`url(#${ID}-mist)`} />
          <ellipse cx={790} cy={256} rx={110} ry={60} fill={`url(#${ID}-mist)`} opacity={0.7 + 0.3 * Math.sin(life * 0.8)} />
        </g>
      )}

      {/* the staircase: the rounds */}
      {stairA > 0.01 && (
        <g opacity={stairA}>
          <ellipse cx={SX + (N * SW) / 2} cy={BASE + 8} rx={(N * SW) / 2 + 40} ry={10} fill="#000" opacity={0.35} />
          {TOPS.map((top, i) => {
            const u = clamp(stairs * (N + 3) - i);
            if (u <= 0) return null;
            const y = lerp(BASE, top, u);
            const x = stepL(i);
            const sweep = Math.max(0, Math.cos(((life * 0.3 - i / N) % 1) * Math.PI * 2)) ** 8;
            const amber = i === N - 1 ? harder : 0;
            const teal = i < 3 ? lit3 : 0;
            const edge = mix(mix('#cfd8e8', AMBER, amber), QWEN, teal);
            return (
              <g key={i}>
                <path d={`M${x + SW - 2},${y} l10,-8 V${BASE - 8} l-10,8 Z`} fill="#0d111c" />
                <path d={`M${x},${y} l10,-8 h${SW - 2} l-10,8 Z`} fill={mix('#56627c', edge, Math.max(amber, teal))} opacity={0.9} />
                <rect x={x} y={y} width={SW - 2} height={BASE - y} fill={`url(#${ID}-step)`} />
                {amber + teal > 0.01 && <rect x={x} y={y} width={SW - 2} height={BASE - y} fill={edge} opacity={0.3 * Math.max(amber, teal)} />}
                <rect x={x} y={y} width={SW - 2} height={3} fill={edge} opacity={Math.min(1, 0.5 + 0.4 * sweep + 0.5 * Math.max(amber, teal))} />
                <rect x={x} y={y} width={2} height={BASE - y} fill="#cfd8e8" opacity={0.12} />
              </g>
            );
          })}
          <Label x={stepX(0)} y={BASE + 24} text="round 1" size={20} color={DIM} opacity={g(scene.rounds) * (1 - lit3)} weight={600} />
          <Label x={stepX(N - 1)} y={BASE + 24} text="round 15" size={20} color={DIM} opacity={g(scene.rounds)} weight={600} />
          {/* the arrow along the edge */}
          {g(scene.arrow) > 0.01 && (
            <g opacity={g(scene.arrowA)}>
              <path
                d={ARROW_D}
                fill="none"
                stroke={mix(DIM, TXT, g(scene.arrowLit))}
                strokeWidth={2.5 + g(scene.arrowLit)}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={ARROW_LEN}
                strokeDashoffset={ARROW_LEN * (1 - g(scene.arrow))}
              />
              <path
                d="M-12,-6 L0,0 L-12,6"
                transform={`translate(${ARROW_TIP.x.toFixed(1)},${ARROW_TIP.y.toFixed(1)}) rotate(${ARROW_TIP.a.toFixed(1)})`}
                fill="none"
                stroke={mix(DIM, TXT, g(scene.arrowLit))}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={clamp(g(scene.arrow) * 4 - 3)}
              />
              <g transform={`translate(${ARROW_LBL.x.toFixed(1)},${ARROW_LBL.y.toFixed(1)}) rotate(${ARROW_LBL.deg.toFixed(1)})`}>
                <Label x={0} y={0} text="jobs get harder" size={22} color={mix(DIM, TXT, g(scene.arrowLit))} opacity={clamp(g(scene.arrow) * 2 - 0.6) * clamp((g(scene.arrowA) - 0.35) / 0.65) * (stairA > 0.99 ? 1 : 0)} weight={700} />
              </g>
            </g>
          )}
        </g>
      )}
      {/* what the staircase's height means: a sketch, not a measurement; hidden whenever the staircase is dimmed */}
      <Label x={(stepX(0) + stepX(N - 1)) / 2} y={BASE + 24} text="taller step = harder jobs (a sketch)" size={20} color={DIM} opacity={g(scene.keyA) * clamp((stairA - 0.7) / 0.3)} weight={600} />
      {/* accepted jobs per 1,000 seeds, one bar per round, on its own baseline and its own 0 to 1,000 axis */}
      {yieldBars > 0.01 && (
        <g opacity={clamp(yieldBars * 2)}>
          <Label x={500} y={78} text="accepted jobs per 1,000 seeds tried" size={22} color={TXT} weight={700} />
          <path d={`M${YAX},${YB} V${YB - 1000 * YK} M${YAX - 6},${YB - 1000 * YK} h6 M${YAX - 6},${YB} h6`} stroke={DIM} strokeWidth={2} fill="none" />
          <Label x={YAX - 10} y={YB} text="0" size={20} color={DIM} anchor="end" weight={600} />
          <Label x={YAX - 10} y={YB - 1000 * YK} text="1,000" size={20} color={DIM} anchor="end" weight={600} />
          <path d={`M${YAX},${YB} H${stepL(N + 1) - 2}`} stroke={DIM} strokeWidth={2} />
          {TOPS.map((_, i) => {
            const u = clamp(yieldBars * 1.6 - (i / N) * 0.6);
            const x = stepX(i) - 11;
            const ends = i === 0 || i === N - 1;
            const v = i === 0 ? Y_R1 : Y_R15;
            if (ends) return <rect key={i} x={x} y={YB - v * YK * u} width={22} height={v * YK * u} rx={2} fill={TXT} opacity={0.85} />;
            return (
              <g key={i}>
                <rect x={x} y={YB - Y_LO * YK * u} width={22} height={Y_LO * YK * u} rx={2} fill={GREY} opacity={0.75} />
                <rect x={x} y={YB - Y_HI * YK * u} width={22} height={(Y_HI - Y_LO) * YK * u} fill={GREY} opacity={0.3} />
              </g>
            );
          })}
          <Label x={stepX(0)} y={YB - Y_R1 * YK - 16} text="551.6" size={20} color={TXT} opacity={clamp(yieldBars * 2 - 1)} weight={700} />
          <Label x={stepX(N - 1)} y={YB - Y_R15 * YK - 16} text="530.0" size={20} color={TXT} opacity={clamp(yieldBars * 2 - 1)} weight={700} />
          {g(scene.half) > 0.01 && (
            <g opacity={g(scene.half)}>
              <path d={`M${YAX},${YB - 500 * YK} H${lerp(YAX, stepL(N) - 2, g(scene.half))}`} stroke={AMBER} strokeWidth={2.5} strokeDasharray="8 6" />
              <Label x={YAX - 10} y={YB - 500 * YK} text="half" size={20} color={AMBER} anchor="end" weight={700} />
            </g>
          )}
          {/* after round 15: an empty dashed slot */}
          {g(scene.ghost) > 0.01 && (
            <g opacity={g(scene.ghost)}>
              <rect x={stepX(N) - 11} y={YB - 1000 * YK} width={22} height={1000 * YK} rx={2} fill="none" stroke={TXT} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="5 5" />
              <Label x={stepX(N) + 22} y={YB - 500 * YK} text="rounds beyond 15: not measured" size={20} color={TXT} anchor="start" weight={600} opacity={1 - g(scene.cardsIn)} />
            </g>
          )}
        </g>
      )}
      <g opacity={g(scene.ceiling)}>
        <Label x={1010} y={100} text="the paper: no ceiling seen yet" size={28} color={TXT} weight={700} />
      </g>

      {/* two jobs, very alike: a made-up pair, side by side */}
      {g(scene.cardsIn) > 0.01 && (
        <g opacity={g(scene.cardsIn)}>
          <Label x={(CARD_A.x + CARD_B.x) / 2} y={CARD_A.y - CARD.h / 2 - 18} text="a made-up pair, for the picture" size={18} color={DIM} weight={500} />
          <JobCard x={CARD_A.x} y={CARD_A.y} lit={very} variant={0} />
          {g(scene.bin) > 0.01 && (
            <g opacity={g(scene.bin)}>
              <path d={`M${BIN.x - BIN.w / 2},${BIN.top} h${BIN.w} l-8,${BIN.h} h${-BIN.w + 16} Z`} fill="#1a2030" stroke={DIM} strokeWidth={2.5} strokeLinejoin="round" />
            </g>
          )}
          <JobCard
            x={lerp(CARD_B.x, BIN.x, wB)}
            y={lerp(CARD_B.y, BIN.top + 18, wB) - 50 * Math.sin(Math.PI * clamp(weed * 1.2))}
            s={lerp(1, 0.4, wB)}
            lit={very}
            variant={1}
            opacity={1 - clamp(weed * 5 - 4)}
          />
          {g(scene.bin) > 0.01 && (
            <path d={`M${BIN.x - BIN.w / 2 + 3},${BIN.top + 10} h${BIN.w - 6} l-6,${BIN.h - 10} h${-BIN.w + 18} Z`} fill="#1a2030" stroke={DIM} strokeWidth={2.5} strokeLinejoin="round" opacity={g(scene.bin)} />
          )}
          {/* one bracket under both cards, edge to edge; what alike means, and how alike they typically are */}
          <g opacity={very * (1 - clamp(weed * 2.5))}>
            <path d={`M${CARD_A.x - CARD.w / 2},${CARD_A.y + CARD.h / 2 + 8} v10 H${CARD_B.x + CARD.w / 2} v-10`} fill="none" stroke={AMBER} strokeWidth={3} strokeLinejoin="round" />
            <Label x={(CARD_A.x + CARD_B.x) / 2} y={CARD_A.y + CARD.h / 2 + 40} text="very alike" size={28} color={AMBER} weight={700} />
            <Label x={(CARD_A.x + CARD_B.x) / 2} y={CARD_A.y + CARD.h / 2 + 72} text="alike = most of their text is the same" size={20} color={TXT} weight={500} />
            <Label x={(CARD_A.x + CARD_B.x) / 2} y={CARD_A.y + CARD.h / 2 + 98} text="typical: under half shared; top 5%: over 70%" size={18} color={DIM} weight={500} />
          </g>
          <Label x={CARD_A.x} y={CARD_A.y + CARD.h / 2 + 32} text="kept" size={26} color={PASS} opacity={clamp(weed * 2 - 0.8)} weight={700} />
        </g>
      )}

      {/* two gauges, same height and scale: round 1 and round 15 */}
      {gauges > 0.01 && (
        <g opacity={gauges}>
          {g(scene.g1) > 0.01 && (
            <g opacity={g(scene.g1)}>
              <path d={`M${G1},${GAUGE.bot} V${TOPS[0] - 8}`} stroke={DIM} strokeWidth={2} strokeDasharray="4 6" />
              <Gauge x={G1} fill={g(scene.g1fill)} color={TXT} />
              <Label x={G1} y={64} text="solved" size={20} color={DIM} weight={600} />
            </g>
          )}
          {g(scene.g15) > 0.01 && (
            <g opacity={g(scene.g15)}>
              <path d={`M${G15},${GAUGE.bot} V${TOPS[N - 1] - 8}`} stroke={DIM} strokeWidth={2} strokeDasharray="4 6" />
              <Gauge x={G15} fill={g(scene.g15fill)} color={AMBER} />
              <Label x={G15} y={64} text="solved" size={20} color={DIM} weight={600} />
            </g>
          )}
          <g opacity={g(scene.g1num)}>
            <text x={G1 + 40} y={130} fontSize={80} fontFamily={FONT} fontWeight={800} fill={TXT} dominantBaseline="middle">
              90%
            </text>
          </g>
          <Label x={G1 + 42} y={190} text="sample of round-1 jobs, size not given" size={20} color={DIM} anchor="start" opacity={g(scene.g1smp)} weight={500} />
          {/* what "solved" means, beside the round-1 gauge */}
          <g opacity={g(scene.solvedDef)}>
            <Label x={G1 - 36} y={132} text="solved =" size={20} color={DIM} anchor="end" weight={600} />
            <Label x={G1 - 36} y={158} text="fully completed" size={20} color={DIM} anchor="end" weight={500} />
            <Label x={G1 - 36} y={184} text="within 4 tries" size={20} color={DIM} anchor="end" weight={500} />
          </g>
          <g opacity={g(scene.g15num)}>
            <text x={G15 + 40} y={200} fontSize={80} fontFamily={FONT} fontWeight={800} fill={AMBER} dominantBaseline="middle">
              2.5%
            </text>
          </g>
          <Label x={G15 + 42} y={256} text="sample of round-15 jobs, size not given" size={20} color={DIM} anchor="start" opacity={g(scene.g15smp)} weight={500} />
          {/* the paper's check that the drop is not one model favouring the jobs it wrote */}
          <Label x={G15 + 42} y={256} text="a different solver, GPT-5.6-sol, seed → round 15," size={18} color={DIM} anchor="start" opacity={g(scene.gpt)} weight={500} />
          <Label x={G15 + 42} y={280} text="strictest test: 72.2% → 7%" size={18} color={DIM} anchor="start" opacity={g(scene.gpt)} weight={500} />
          {g(scene.same) > 0.01 && (
            <g>
              <path d={`M${G1 + GAUGE.w / 2},${GAUGE.bot + 12} H${lerp(G1 + GAUGE.w / 2, G15 - GAUGE.w / 2, g(scene.same))}`} stroke={TXT} strokeOpacity={0.6} strokeWidth={2} />
              <Label x={500} y={GAUGE.bot - 4} text="same solver, same settings" size={22} color={TXT} opacity={clamp(g(scene.same) * 2 - 1) * (1 - g(scene.sameOut))} weight={600} />
            </g>
          )}
        </g>
      )}
      {/* chapter 3's question stays open: two facts under it, but length alone was never isolated */}
      <g opacity={g(scene.corner)}>
        <Label x={1230} y={64} text="longer = harder?" size={26} color={AMBER} anchor="end" weight={700} />
      </g>
      {/* beside the gauges: how near the failures came (the paper's own measure), and how much longer the script grew;
          one bracket joins the two, because length alone was never isolated */}
      {g(scene.failChip) > 0.01 &&
        (() => {
          const u = g(scene.failChip);
          return (
            <g opacity={u} transform={`translate(${(24 * (1 - u)).toFixed(1)},0)`}>
              <rect x={CHIP_X} y={338} width={432} height={32} rx={16} fill="#141a26" stroke={TXT} strokeOpacity={0.8} strokeWidth={2} />
              <Label x={CHIP_X + 216} y={354} text="failures that met 75%+ of checks: 86% → 1%" size={18} color={TXT} weight={700} />
            </g>
          );
        })()}
      {chips > 0.01 && (
        <g opacity={chips * g(scene.corner)}>
          <g opacity={clamp(chips * 1.6)} transform={`translate(${(24 * (1 - clamp(chips * 1.6))).toFixed(1)},0)`}>
            <rect x={CHIP_X} y={382} width={196} height={32} rx={16} fill="#141a26" stroke={AMBER} strokeOpacity={0.8} strokeWidth={2} />
            <Label x={CHIP_X + 98} y={398} text="script 5.6× longer" size={20} color={AMBER} weight={700} />
          </g>
          <g opacity={clamp(chips * 2 - 1)}>
            <path d={`M${CHIP_X - 4},340 h-8 V412 h8`} fill="none" stroke={TXT} strokeOpacity={0.8} strokeWidth={2.5} strokeLinejoin="round" />
            <Label x={CHIP_X} y={442} text="length alone not isolated" size={20} color={TXT} anchor="start" weight={600} />
          </g>
        </g>
      )}

      {/* the pile of verified jobs */}
      {pile > 0.01 &&
        PILE.map((cd) => {
          const v = clamp((pile * (PILE.length + 20) - cd.i) / 20);
          if (v <= 0) return null;
          return <Card key={cd.i} x={cd.x} y={cd.y - 40 * (1 - v)} rot={cd.rot} check={cd.i / PILE.length < stamps} />;
        })}
      <g opacity={g(scene.pileNum)}>
        <text x={1075} y={306} fontSize={64} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT} fontWeight={800} fill={TXT} style={{ fontVariantNumeric: 'tabular-nums' }}>
          37,484
        </text>
      </g>
      <Label x={1075} y={354} text="verified jobs" size={26} color={DIM} opacity={g(scene.pileWord)} weight={600} />
      {g(scene.price) > 0.01 && (
        <g opacity={clamp(g(scene.price))} transform={`translate(1075,410) scale(${(0.7 + 0.3 * g(scene.price)).toFixed(3)})`}>
          <path d="M-86,-24 h150 l22,24 l-22,24 h-150 a6,6 0 0 1 -6,-6 v-36 a6,6 0 0 1 6,-6 Z" fill="#1d1710" stroke="#f3d7a6" strokeWidth={2.5} />
          <Label x={-12} y={1} text="$0.05 each" size={28} color="#ffe2b0" weight={700} />
        </g>
      )}

      {/* fine-tuning */}
      <g opacity={g(scene.ft)}>
        <Label x={640} y={150} text="fine-tuning" size={44} color={QWEN} weight={700} />
        <Label x={660} y={198} text="more training on worked examples" size={24} color={DIM} weight={500} />
        {g(scene.notebook) > 0.01 && (
          <g transform={`translate(432,198) scale(${(0.6 + 0.4 * g(scene.notebook)).toFixed(3)})`} opacity={clamp(g(scene.notebook))}>
            <path d="M-22,-15 h18 a4,4 0 0 1 4,2 a4,4 0 0 1 4,-2 h18 v30 h-18 a4,4 0 0 0 -4,2 a4,4 0 0 0 -4,-2 h-18 Z" fill="#e9edf5" stroke={QWEN} strokeWidth={2} />
            <path d="M-16,-6 h11 M-16,1 h11 M5,-6 h11 M5,1 h8" stroke="#56627c" strokeWidth={2} strokeLinecap="round" />
          </g>
        )}
      </g>

      {/* the Terminal-Bench 2 meter */}
      {meter > 0.01 && (
        <g opacity={meter}>
          {trio < 0.99 && (
            <g opacity={1 - trio}>
              <rect x={T1X - 240} y={42} width={480} height={80} rx={10} fill="#141a26" stroke={mix('#5a6680', TXT, g(scene.tbGlow))} strokeWidth={2} />
              <Label x={T1X} y={68} text="Terminal-Bench 2" size={28} color={TXT} weight={800} />
              <Label x={T1X} y={100} text="89 tasks, pass rate 0 to 100, mean of its runs" size={20} color={DIM} weight={500} />
            </g>
          )}
          <rect x={T1X - 24} y={LTOP} width={48} height={L0 - LTOP} rx={10} fill="#121826" stroke={TXT} strokeOpacity={0.6} strokeWidth={2.5} />
          {Array.from({ length: 11 }, (_, j) => (
            <path key={j} d={`M${T1X - 24},${ly(j * 10).toFixed(1)} h${j % 5 ? 7 : 12}`} stroke={TXT} strokeOpacity={0.55} strokeWidth={2} />
          ))}
          <Label x={T1X - 34} y={ly(100)} text="100" size={20} color={DIM} anchor="end" weight={600} />
          <Label x={T1X - 34} y={ly(0)} text="0" size={20} color={DIM} anchor="end" weight={600} />
          {fills > 0.01 && (
            <g opacity={fills}>
              {tuned > 0.001 && <rect x={T1X - 20} y={ly(47.9 * tuned)} width={40} height={Math.max(0, L0 - 4 - ly(47.9 * tuned))} rx={4} fill={QWEN} />}
              {grey > 0.001 && <rect x={T1X - 20} y={ly(41.2 * grey)} width={40} height={Math.max(0, L0 - 4 - ly(41.2 * grey))} rx={4} fill={GREY} />}
              {grey > 0.5 && level > 41.25 && <rect x={T1X - 20} y={ly(level)} width={40} height={ly(41.2) - ly(level)} fill={QWEN} />}
            </g>
          )}
          {/* the tuned model's lamp, lit on the meter's 47.9 mark */}
          {g(scene.mLamp) > 0.01 && (
            <g opacity={clamp(g(scene.mLamp))}>
              <circle cx={T1X - 40} cy={ly(47.9)} r={16 + 2 * Math.sin(life * 4)} fill={QWEN} opacity={0.22} />
              <circle cx={T1X - 40} cy={ly(47.9)} r={7 * Math.min(1.2, g(scene.mLamp))} fill="#bff7ee" stroke={QWEN} strokeWidth={2} />
            </g>
          )}
          {/* Qwen's ledge */}
          {qw > 0.01 && toLadder > 0.95 && <path d={`M${qX + 22},${ly(level).toFixed(1)} H${T1X - 24}`} stroke={QWEN} strokeOpacity={0.6 * qw} strokeWidth={2.5} />}
          {/* the RL run's other two tests: ladders of the same size join on "close to DeepSeek" */}
          {trio > 0.01 && (
            <g>
              <Label x={T1X} y={526} text={TRIO[0].name} size={19} color={TXT} opacity={trio} weight={600} />
              {TRIO.slice(1).map((t, j) => {
                const u = trioIn(trio, j + 1);
                const fy = ly(t.q * smooth(u));
                return (
                  <g key={j} opacity={u} transform={`translate(${(40 * (1 - u)).toFixed(1)},0)`}>
                    <rect x={t.x - 24} y={LTOP} width={48} height={L0 - LTOP} rx={10} fill="#121826" stroke={TXT} strokeOpacity={0.6} strokeWidth={2.5} />
                    {Array.from({ length: 11 }, (_, k) => (
                      <path key={k} d={`M${t.x - 24},${ly(k * 10).toFixed(1)} h${k % 5 ? 7 : 12}`} stroke={TXT} strokeOpacity={0.55} strokeWidth={2} />
                    ))}
                    <rect x={t.x - 20} y={fy} width={40} height={Math.max(0, L0 - 4 - fy)} rx={4} fill={QWEN} />
                    <Label x={t.x - 34} y={ly(t.q) + 14} text={t.qs} size={30} color={QWEN} anchor="end" opacity={clamp(u * 2 - 1)} weight={800} />
                    <Label x={t.x} y={526} text={t.name} size={19} color={TXT} weight={600} />
                  </g>
                );
              })}
            </g>
          )}
        </g>
      )}
      {/* what the colours on the three ladders mean */}
      <g opacity={trio}>
        <text x={60} y={110} fontSize={20} fontFamily={FONT} fontWeight={600} dominantBaseline="middle">
          <tspan fill={QWEN}>teal = Qwen after RL</tspan>
          <tspan fill={DIM}>, </tspan>
          <tspan fill={TXT}>white = DeepSeek</tspan>
        </text>
      </g>
      {/* 47.9 after, 41.2 before */}
      <Label x={LX + 100} y={214} text="after tuning" size={22} color={QWEN} anchor="start" opacity={g(scene.s479lbl)} weight={600} />
      <g opacity={g(scene.s479)}>
        <path d={`M${LX + 26},${ly(47.9)} H${LX + 90}`} stroke={QWEN} strokeWidth={2.5} />
        <text x={LX + 96} y={ly(47.9) - 40} fontSize={72} fontFamily={FONT} fontWeight={800} fill={QWEN} dominantBaseline="middle">
          47.9%
        </text>
      </g>
      <g opacity={Math.max(g(scene.s412b), g(scene.s412))}>
        <path d={`M${LX - 20},${ly(41.2)} H${LX + 90}`} stroke={GREY} strokeWidth={3} />
      </g>
      <g opacity={g(scene.s412)}>
        <text x={LX + 96} y={ly(41.2) + 40} fontSize={72} fontFamily={FONT} fontWeight={800} fill={TXT} dominantBaseline="middle">
          41.2%
        </text>
      </g>
      <Label x={LX + 100} y={ly(41.2) + 96} text="before tuning" size={22} color={DIM} anchor="start" opacity={g(scene.s412b)} weight={600} />

      {/* six datasets, the same budget, on the same 0–100 scale */}
      {(g(scene.others) > 0.01 || budget > 0.01) && (
        <g opacity={g(scene.others)}>
          <Label x={540} y={160} text="same budget = same amount of training text" size={26} color={TXT} opacity={budget} weight={700} />
          <path d={`M${barX(0) - BW / 2},246 v-10 H${barX(4) + BW / 2} v10`} fill="none" stroke={DIM} strokeWidth={2} />
          <Label x={(barX(0) + barX(4)) / 2} y={218} text="public datasets" size={22} color={DIM} weight={600} />
          <path d={`M350,${L0} H${barX(5) + BW / 2 + 12}`} stroke={DIM} strokeWidth={2} />
          {BARS.map((b, j) => {
            const u = j === 5 ? ours : clamp(budget * 1.5 - j * 0.1);
            const x = barX(j) - BW / 2;
            const h = b.v * ((L0 - LTOP) / 100) * u;
            return (
              <g key={j}>
                {j < 5 && budget < 0.99 && (
                  <g opacity={1 - budget}>
                    {[0, 1, 2].map((k) => (
                      <Card key={k} x={barX(j) + (k - 1) * 4} y={L0 - 12 - k * 9} rot={(k - 1) * 6} check={false} />
                    ))}
                  </g>
                )}
                {u > 0.01 && <rect x={x} y={L0 - h} width={BW} height={h} rx={3} fill={j === 5 ? AMBER : GREY} opacity={0.95} />}
                <Label x={barX(j)} y={L0 + 22 + (j % 2) * 24} text={b.name} size={18} color={j === 5 ? AMBER : TXT} opacity={Math.max(clamp(u * 2 - 1), j < 5 ? 1 - budget : 0)} weight={600} />
              </g>
            );
          })}
          <g opacity={g(scene.pub)}>
            <Label x={barX(2)} y={284} text="best public" size={22} color={TXT} weight={600} />
            <Label x={barX(2)} y={314} text="42.7" size={30} color={TXT} weight={800} />
          </g>
          <g opacity={ours}>
            <Label x={barX(5)} y={308} text="46.8" size={36} color={AMBER} weight={800} />
          </g>
          {g(scene.bracket) > 0.01 && (
            <g opacity={g(scene.bracket)}>
              <path d={`M${barX(2) + BW / 2},${ly(42.7)} H${barX(5) - BW / 2 - 10}`} stroke={TXT} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="5 5" />
              <path d={`M${barX(5) - BW / 2 - 4},${ly(42.7)} h-8 V${ly(46.82)} h8`} fill="none" stroke={TXT} strokeWidth={3} strokeLinejoin="round" />
              <Label x={barX(5) - BW / 2 - 18} y={ly(46.82) - 2} text="about 4 points" size={22} color={TXT} anchor="end" opacity={g(scene.four)} weight={700} />
            </g>
          )}
        </g>
      )}

      {/* reinforcement learning: a verifier gear sends checks into a reward meter; then the fill flows into Qwen */}
      <g opacity={g(scene.rewardNote)}>
        <Label x={RW.x} y={RW.y - 58} text="reward: verifier checks," size={20} color={PASS} anchor="start" weight={600} />
        <Label x={RW.x} y={RW.y - 34} text="customized shaping" size={20} color={PASS} anchor="start" weight={600} />
      </g>
      {g(scene.reward) > 0.01 && (
        <g opacity={g(scene.reward)}>
          <rect x={RW.x} y={RW.y - 11} width={RW.w} height={22} rx={6} fill="#121826" stroke={TXT} strokeOpacity={0.6} strokeWidth={2} />
          {Array.from({ length: 6 }, (_, k) => {
            const tx = RW.x + 18 + 33 * k;
            return clamp(ticks - k) >= 1 ? <rect key={k} x={tx - 14} y={RW.y - 8} width={28} height={16} rx={3} fill={PASS} opacity={0.85 * (1 - 0.6 * smooth(lift))} /> : null;
          })}
        </g>
      )}
      {/* the checks in flight, from the gear to their slot */}
      {g(scene.verif) > 0.01 &&
        Array.from({ length: 6 }, (_, k) => {
          const u = clamp(ticks - k);
          if (u <= 0 || u >= 1) return null;
          const tx = RW.x + 18 + 33 * k;
          const x = lerp(RW.gx, tx, u);
          const y = RW.y - Math.sin(Math.PI * u) * 46;
          return <path key={k} d={CHECK} transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(0.55)`} stroke={PASS} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
        })}
      {g(scene.verif) > 0.01 && (
        <g>
          <Gear id={ID} kind="verifier" x={RW.gx} y={RW.y} r={26} angle={life * 0.5} opacity={g(scene.verif)} tests={Array.from({ length: 14 }, (_, t) => (t < ticks * 2.3 ? 1 : 0))} />
          <Label x={RW.gx} y={RW.y + 52} text="verifier" size={20} color={DIM} opacity={g(scene.verif)} weight={600} />
        </g>
      )}
      {/* the meter's fill flows into Qwen, at the foot of its arrow */}
      {lift > 0.01 && lift < 0.99 && qw > 0.01 &&
        (() => {
          const x0 = RW.x + RW.w + 4;
          const x1 = qX - 46;
          const y1 = qY + 40;
          const u = smooth(lift);
          return [0, 1, 2, 3].map((k) => {
            const v = clamp(u * 1.6 - k * 0.2);
            if (v <= 0 || v >= 1) return null;
            return <circle key={k} cx={lerp(x0, x1, v)} cy={lerp(RW.y, y1, v) - Math.sin(Math.PI * v) * 30} r={6} fill={PASS} opacity={0.9} />;
          });
        })()}
      {/* Qwen's lift, named */}
      {rlLbl > 0.01 && qw > 0.01 && (
        <g opacity={rlLbl * qw}>
          <path d={`M${qX - 46},${qY + 40} V${qY - 44}`} stroke={QWEN} strokeWidth={3} strokeLinecap="round" />
          <path d={`M${qX - 56},${qY - 34} L${qX - 46},${qY - 46} L${qX - 36},${qY - 34}`} fill="none" stroke={QWEN} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          <Label x={qX - 46} y={qY + 66} text="reinforcement learning" size={22} color={QWEN} weight={700} />
        </g>
      )}
      {/* Qwen after RL vs DeepSeek, on each ladder; the gap still left lit amber */}
      <Label x={T1X - 34} y={ly(49.44) - 20} text="49.4" size={30} color={QWEN} anchor="end" opacity={g(scene.s494)} weight={800} />
      {g(scene.dsMark) > 0.01 && (
        <g opacity={g(scene.dsMark)}>
          {TRIO.map((t, j) => {
            const { x, u } = trioAt(j);
            return (
              <g key={j} opacity={u}>
                <path d={`M${x - 24},${ly(t.d)} H${x + 30}`} stroke={TXT} strokeWidth={3} />
                <Label x={x + 36} y={ly(t.d) - 14} text={t.ds} size={30} color={TXT} anchor="start" weight={800} />
              </g>
            );
          })}
        </g>
      )}
      {gap > 0.01 && (
        <g opacity={gap}>
          {TRIO.map((t, j) => {
            const { x, u } = trioAt(j);
            return <rect key={j} x={x - 20} y={ly(t.d)} width={40} height={ly(t.q) - ly(t.d)} fill={AMBER} opacity={(0.78 + 0.15 * Math.sin(life * 5)) * u} />;
          })}
          <Label x={T1X + 36} y={ly(100) + 36} text="headroom =" size={22} color={AMBER} anchor="start" weight={700} />
          <Label x={T1X + 36} y={ly(100) + 62} text="the gap still left" size={22} color={AMBER} anchor="start" weight={700} />
          <path d={`M${T1X + 40},${ly(100) + 80} L${T1X + 24},${ly(51.68) + 4}`} stroke={AMBER} strokeWidth={2} strokeLinecap="round" />
        </g>
      )}

      {/* DeepSeek, the fixed solver: it stands at the foot and never moves */}
      {g(scene.ds) > 0.01 && (
        <g opacity={g(scene.ds)}>
          <Solver id={`${ID}-ds`} x={DS.x} y={DS.y} s={DS.s} lamp={0.9 + 0.06 * Math.sin(life * 3)} cursor={blink} />
          {tries > 0.01 &&
            [0, 1, 2, 3].map((j) => {
              const u = clamp(tries - j);
              return (
                <g key={j} transform={`translate(${DS.x - 39 + j * 26},328) scale(${(0.5 + 0.5 * u).toFixed(3)})`} opacity={u}>
                  <rect x={-10} y={-8} width={20} height={16} rx={3} fill="#141a26" stroke={TXT} strokeWidth={2} />
                  <path d="M-5,-4 L-1,0 L-5,4" fill="none" stroke={TXT} strokeWidth={2} strokeLinecap="round" />
                </g>
              );
            })}
          <Label x={DS.x} y={364} text="the solver" size={26} color={TXT} opacity={clamp(who) * (1 - clamp(who - 1))} weight={700} />
          <Label x={DS.x} y={364} text="DeepSeek" size={26} color={TXT} opacity={clamp(who - 1) * (1 - g(scene.whoOut))} weight={700} />
          <Label x={DS.x} y={390} text="also wrote the jobs" size={20} color={DIM} opacity={g(scene.wrote)} weight={500} />
        </g>
      )}

      {/* Qwen */}
      {qw > 0.01 && (
        <g opacity={qw}>
          <Solver id={`${ID}-q`} x={qX} y={qY} s={qS} lamp={qLamp} color={QWEN} lampColor="#bff7ee" cursor={blink} />
          <Label x={qX} y={qY - 150 * qS - 16} text="Qwen3.5-27B" size={22} color={QWEN} weight={700} opacity={g(scene.qName)} />
          <Label x={qX + 20} y={qY - 150 * qS - 44} text="examples from 3 rounds" size={22} color={QWEN} weight={600} opacity={g(scene.qTag)} />
          {cards > 0.01 &&
            [0, 1, 2].map((j) => {
              const u = clamp(cards * 3 - j);
              const tx = qX + 40 + j * 30;
              const ty = qY - 118 * qS + (j % 2) * 6;
              const fx = lerp(tx, qX, smooth(books));
              const fy = lerp(ty, qY - 62 * qS, smooth(books));
              return (
                <g key={j} opacity={u * (1 - clamp(books * 1.5 - 0.5))}>
                  {books < 0.3 ? (
                    <Card x={fx} y={fy} rot={(j - 1) * 8} s={1.1} />
                  ) : (
                    <g transform={`translate(${fx.toFixed(1)},${fy.toFixed(1)})`}>
                      <path d="M-14,-10 h12 a3,3 0 0 1 2,1 a3,3 0 0 1 2,-1 h12 v20 h-12 a3,3 0 0 0 -2,1 a3,3 0 0 0 -2,-1 h-12 Z" fill="#e9edf5" stroke={QWEN} strokeWidth={1.5} />
                    </g>
                  )}
                </g>
              );
            })}
        </g>
      )}

      {/* the machine: script first, the rest agrees, a fresh sandbox decides; then the next round's first step */}
      {machine > 0.01 && (
        <g opacity={machine}>
          <Tape id={ID} x={mc[1][0] + mr.r + 3} base={mc[1][1] - 2} rows={tapeRows} pitch={tapePitch} width={Math.max(26, 96 * mk)} lit={1} />
          {KINDS.map((kd, i) => (
            <Gear key={kd} id={ID} kind={kd} x={mc[i][0]} y={mc[i][1]} r={mr.r} angle={ringAngle(i, theta)} lit={i === 1 ? 1 : 0.5 + 0.5 * agree} glow={toFoot > 0.5 ? 0.6 : 1} />
          ))}
          {box > 0.01 && box < 2 && (
            <g transform={`translate(0,${(-420 * (1 - Math.min(box, 1)) - 420 * clamp(box - 1)).toFixed(1)})`} opacity={clamp(box * 3) * (1 - clamp(box - 1))}>
              <Sandbox id={ID} cx={BOXRING.cx + 16} cy={BOXRING.cy - 16} w={280} h={330} lamp={lamp} lampColor={PASS} />
            </g>
          )}
          <Label x={BOXRING.cx + 16} y={496} text="fresh sandbox" size={26} color={GLASS} opacity={clamp(box * 2 - 1) * (1 - clamp(box - 1))} weight={700} />
        </g>
      )}
      <Label x={BOXRING.cx + 16} y={64} text="kept only if it passes" size={32} color={PASS} opacity={g(scene.kept) * (1 - clamp(box - 1))} weight={700} />
      {toFoot > 0.5 && <Label x={110} y={396} text="next seed" size={22} color={PASS} opacity={clamp(toFoot * 2 - 1) * (1 - clamp(longTape * 3))} weight={700} />}
      {longTape > 0.01 && <Label x={FOOT.cx + 2 * FOOT.r + 60} y={160} text="grown long" size={26} color={AMBER} anchor="start" opacity={clamp(longTape * 2 - 1)} weight={700} />}

      {/* the last words */}
      <Label x={1075} y={150} text="Every job carries" size={34} color={TXT} opacity={g(scene.proof1)} weight={700} />
      <Label x={1075} y={194} text="proof it can be done." size={34} color={TXT} opacity={g(scene.proof2)} weight={700} />
      <Label x={1075} y={232} text="arXiv 2608.05466 · Section 1" size={18} color={DIM} opacity={g(scene.source)} weight={500} />
      <Label x={FOOT.cx + 2 * FOOT.r + 60} y={194} text="Table 7: this job's steps" size={18} color={DIM} anchor="start" opacity={g(scene.source2)} weight={500} />
      {g(scene.proof2) > 0.01 && (
        <g transform="translate(1075,96)" opacity={g(scene.proof2)}>
          <circle r={20} fill={PASS} />
          <path d={CHECK} transform="scale(0.8)" stroke="#06261a" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </>
  );
}
export const vizScene = () => scene;

// Language Models, chapter 5: eight answer cards. People's comparisons push reward bars apart, then the model's
// odds (blue bars) pile up on the answers the reward likes — which turn out to be the two genuinely best.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BLUE,
  BigNum,
  CastDefs,
  Chip,
  DIM,
  Dust,
  GOLD_LIT,
  GREEN,
  GREY,
  IconBars,
  IconCards,
  IconLine,
  IconPlane,
  IconTape,
  PAPER,
  RED,
  Spotlight,
  Txt,
  UI,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
  span,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-llms-5';

// ---------------------------------------------------------------------------
// The toy run (made up, seeded): eight answers with a hidden true quality, people who prefer the better answer by
// the Bradley-Terry rule, a reward model fitted on who-beat-whom, and a policy that is a softmax over the reward.
// SEED 1 gives quality A .25 B −.99 C .05 D .96 E .94 F −.44 G .23 H .44 (mean 0.18); after 600 comparisons the
// reward ranks the answers almost as people do and the policy puts 51% on D and 48% on E: average quality 0.95.
// ---------------------------------------------------------------------------
const N = 8;
const N_PAIRS = 600;
const TEMP = 0.35;
const LR = 0.3;
const PREF_TEMP = 0.4;
const NAMES = 'ABCDEFGH';
const rand = mulberry32(1);
const sigm = (x: number): number => 1 / (1 + Math.exp(-x));
const QUALITY: number[] = Array.from({ length: N }, () => Number((rand() * 2 - 1).toFixed(2)));
const UNIFORM_Q = QUALITY.reduce((a, b) => a + b, 0) / N;
function policyOf(r: number[]): number[] {
  const m = Math.max(...r);
  const e = r.map((v) => Math.exp((v - m) / TEMP));
  const Z = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / Z);
}
interface Frame {
  reward: number[];
  policy: number[];
  acc: number; // share of answer pairs the reward orders as true quality does; a tie counts half
  win: number;
  lose: number;
}
const FRAMES: Frame[] = (() => {
  const r = new Array<number>(N).fill(0);
  const out: Frame[] = [];
  for (let t = 0; t < N_PAIRS; t++) {
    const i = Math.floor(rand() * N);
    let j = Math.floor(rand() * N);
    if (j === i) j = (j + 1) % N;
    const pI = sigm((QUALITY[i] - QUALITY[j]) / PREF_TEMP);
    const win = rand() < pI ? i : j;
    const lose = win === i ? j : i;
    const gg = 1 - sigm(r[win] - r[lose]);
    r[win] += LR * gg;
    r[lose] -= LR * gg;
    let c = 0;
    let tot = 0;
    for (let a = 0; a < N; a++) {
      for (let b = a + 1; b < N; b++) {
        tot++;
        const d = (r[a] - r[b]) * (QUALITY[a] - QUALITY[b]);
        c += d > 0 ? 1 : d === 0 ? 0.5 : 0;
      }
    }
    out.push({ reward: [...r], policy: policyOf(r), acc: c / tot, win, lose });
  }
  return out;
})();
const FINAL = FRAMES[N_PAIRS - 1];
const UNIFORM = new Array<number>(N).fill(1 / N);
const ZERO = new Array<number>(N).fill(0);
/** the run after f comparisons, f fractional; f = 0 is before the first one */
function runAt(f: number): { reward: number[]; policy: number[]; acc: number } {
  if (f <= 0) return { reward: ZERO, policy: UNIFORM, acc: 0.5 };
  if (f < 1) {
    const B = FRAMES[0];
    return { reward: B.reward.map((v) => v * f), policy: UNIFORM.map((v, k) => lerp(v, B.policy[k], f)), acc: lerp(0.5, B.acc, f) };
  }
  const g = Math.min(N_PAIRS, f) - 1;
  const i = Math.floor(g);
  if (i >= N_PAIRS - 1) return FINAL;
  const A = FRAMES[i];
  const B = FRAMES[i + 1];
  const u = g - i;
  return { reward: A.reward.map((v, k) => lerp(v, B.reward[k], u)), policy: A.policy.map((v, k) => lerp(v, B.policy[k], u)), acc: lerp(A.acc, B.acc, u) };
}
const finalQ = FINAL.policy.reduce((s, p, k) => s + p * QUALITY[k], 0); // 0.95
/** where each answer stands once ranked by its final reward, best first */
const RANK: number[] = (() => {
  const order = Array.from({ length: N }, (_, k) => k).sort((a, b) => FINAL.reward[b] - FINAL.reward[a]);
  const rank = new Array<number>(N).fill(0);
  order.forEach((k, pos) => (rank[k] = pos));
  return rank;
})();
const TOP2 = Array.from({ length: N }, (_, k) => k)
  .sort((a, b) => FINAL.policy[b] - FINAL.policy[a])
  .slice(0, 2); // D and E

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const CARD = { w: 110, pitch: 132, y0: 258, h: 100 };
const cardX = (slot: number): number => 178 + slot * CARD.pitch;
const POL_BASE = 250;
const POL_PER = 280; // px per unit of probability
const REW_ZERO = 440;
const REW_PER = 28; // px per unit of reward
const ACC = { x0: 170, x1: 1090, y0: 560, y1: 290, lo: 0.4, hi: 1.05 };
const accX = (f: number): number => lerp(ACC.x0, ACC.x1, f / N_PAIRS);
const accY = (a: number): number => lerp(ACC.y0, ACC.y1, (a - ACC.lo) / (ACC.hi - ACC.lo));
const SK = { x0: 170, x1: 1090, y0: 540, y1: 150 };
const skX = (u: number): number => lerp(SK.x0, SK.x1, u);
const skY = (v: number): number => lerp(SK.y0, SK.y1, v);
const proxyV = (u: number): number => 0.15 + 0.75 * (1 - Math.exp(-2.5 * u));
const trueV = (u: number): number => {
  const x = u / 0.42;
  return 0.15 + 0.55 * x * Math.exp(1 - x);
};
const otherV = (u: number): number => 0.42 - 0.22 * u;
const mixV = (u: number): number => 0.42 - 0.07 * u;
const curvePath = (fn: (u: number) => number, upTo: number): string => {
  const n = Math.max(1, Math.round(60 * upTo));
  let d = '';
  for (let i = 0; i <= n; i++) {
    const u = (upTo * i) / n;
    d += `${i ? 'L' : 'M'}${skX(u).toFixed(1)} ${skY(fn(u)).toFixed(1)}`;
  }
  return d;
};
const accPath = (upTo: number): string => {
  const n = Math.round(upTo * N_PAIRS);
  let d = `M${accX(0).toFixed(1)} ${accY(0.5).toFixed(1)}`;
  for (let f = 1; f <= n; f += f < 20 ? 1 : 5) d += `L${accX(f).toFixed(1)} ${accY(FRAMES[f - 1].acc).toFixed(1)}`;
  return d;
};
const CHAIN = [
  { x: 240, text: '1 · fine-tune' },
  { x: 640, text: '2 · reward model' },
  { x: 1040, text: '3 · PPO' },
];
const ICONS_X = [200, 420, 640, 860, 1080];
const ICON_Y = 300;
const ICON_WORDS = ['tokenize', 'predict', 'scale', 'adapt', 'align'];

// ---------------------------------------------------------------------------
// The timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const c = (name: string, v = 0) => tl.channel<number>(name, v);

  const life = c('life');
  const rowU = c('rowU');
  const exampleU = c('exampleU');
  const oddsU = c('oddsU');
  const tagU = c('tagU'); // 0..3: rude, wrong, useless
  const likelyU = c('likelyU');
  const alignU = c('alignU');
  const formulaX = c('formulaX');
  const flashU = c('flashU');
  const personU = c('personU');
  const pickU = c('pickU');
  const askU = c('askU');
  const blueDim = c('blueDim');
  const stream = c('stream'); // 0..8 the first real comparisons, shown one by one
  const streamU = c('streamU');
  const winnerU = c('winnerU');
  const countTagU = c('countTagU');
  const rewardU = c('rewardU');
  const rewTagU = c('rewTagU');
  const f = c('f'); // comparisons the reward model has learned from
  const counterU = c('counterU');
  const btU = c('btU');
  const sortU = c('sortU');
  const stripU = c('stripU');
  const accU = c('accU');
  const accDraw = c('accDraw');
  const coinU = c('coinU');
  const toyU = c('toyU');
  const realU = c('realU');
  const agreeU = c('agreeU');
  const judgeU = c('judgeU');
  const ppoU = c('ppoU');
  const pf = c('pf'); // the policy follows the reward after pf comparisons' worth of learning
  const upU = c('upU');
  const oddsTagU = c('oddsTagU');
  const goldU = c('goldU');
  const qualU = c('qualU');
  const scaleU = c('scaleU');
  const bestU = c('bestU');
  const avgU = c('avgU');
  const eyeU = c('eyeU');
  const sketchU = c('sketchU');
  const proxyU = c('proxyU');
  const trueU = c('trueU');
  const peakU = c('peakU');
  const otherU = c('otherU');
  const mixU = c('mixU');
  const sketchTagU = c('sketchTagU');
  const sketchLabelsU = c('sketchLabelsU');
  const cornerU = c('cornerU');
  const smallRowU = c('smallRowU');
  const chainU = c('chainU');
  const chainGold = c('chainGold');
  const chapterU = c('chapterU');
  const firstU = c('firstU');
  const hazardU = c('hazardU');
  const endU = c('endU');
  const iconsU = c('iconsU'); // 0..5
  const lineU = c('lineU');
  const fiveU = c('fiveU');

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 · eight answers; likely is not wanted; alignment
  tl.tween(rowU, 1, { at: 0.1, dur: 1.6, ease: ease.enter });
  tl.tween(oddsU, 1, { at: 1.0, dur: 1.0, ease: ease.enter });
  tl.tween(exampleU, 1, { at: 1.6, dur: 0.5, ease: ease.enter });
  tl.tween(tagU, 1, { at: voice.on(0, 'rude'), dur: 0.4, ease: ease.enter });
  tl.tween(tagU, 2, { at: voice.on(0, 'wrong'), dur: 0.4, ease: ease.enter });
  tl.tween(tagU, 3, { at: voice.on(0, 'useless'), dur: 0.4, ease: ease.enter });
  tl.tween(likelyU, 1, { at: voice.on(0, 'likely'), dur: 0.5, ease: ease.enter });
  tl.tween(alignU, 1, { at: voice.on(0, 'alignment'), dur: 0.6, ease: ease.enter });

  // 1 · no formula; ask a person
  tl.tween(likelyU, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(alignU, 0, { at: voice.on(1, 'good') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(formulaX, 1, { at: voice.on(1, 'good'), dur: 0.5, ease: ease.enter });
  tl.tween(formulaX, 2, { at: voice.on(1, 'formula'), dur: 0.5, ease: ease.enter });
  tl.tween(formulaX, 3, { at: voice.on(1, 'not write'), dur: 1.4, ease: ease.move });
  tl.tween(flashU, 1, { at: voice.on(1, 'ask the model'), dur: 1.4, ease: ease.linear });
  tl.tween(blueDim, 1, { at: voice.on(1, 'ask the model'), dur: 0.8, ease: ease.move });
  tl.tween(tagU, 0, { at: voice.on(1, 'ask the model'), dur: 0.6, ease: ease.move });
  tl.tween(personU, 1, { at: voice.on(1, 'ask a person'), dur: 0.6, ease: ease.pop });
  tl.tween(askU, 1, { at: voice.on(1, 'ask a person'), dur: 0.5, ease: ease.enter });
  tl.tween(pickU, 1, { at: voice.on(1, 'prefer'), dur: 0.5, ease: ease.enter });

  // 2 · only winners; thousands; a reward model
  const t2 = voice.at(2);
  tl.tween(askU, 0, { at: t2 + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(personU, 0, { at: voice.on(2, 'this answer') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(pickU, 0, { at: voice.on(2, 'this answer') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(streamU, 1, { at: voice.on(2, 'this answer'), dur: 0.3, ease: ease.enter });
  tl.tween(stream, 8, { at: voice.on(2, 'this answer'), dur: 5.6, ease: ease.linear });
  tl.tween(winnerU, 1, { at: voice.on(2, 'just'), dur: 0.5, ease: ease.enter });
  tl.tween(countTagU, 1, { at: voice.on(2, 'thousands'), dur: 0.5, ease: ease.enter });
  tl.tween(streamU, 0, { at: voice.on(2, 'thousands') + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(rewardU, 1, { at: voice.on(2, 'train'), dur: 0.8, ease: ease.enter });
  tl.tween(rewTagU, 1, { at: voice.on(2, 'reward model'), dur: 0.5, ease: ease.enter });

  // 3 · the reward bars form from who-beat-whom
  const t3 = voice.at(3);
  tl.tween(winnerU, 0, { at: t3, dur: 0.5, ease: ease.move });
  tl.tween(countTagU, 0, { at: voice.on(3, 'each') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(counterU, 1, { at: voice.on(3, 'each'), dur: 0.4, ease: ease.enter });
  tl.tween(f, 8, { at: voice.on(3, 'each'), dur: 2.9, ease: ease.linear });
  tl.tween(f, N_PAIRS, { at: voice.on(3, 'each') + 2.9, dur: 4.2, ease: ease.move });
  tl.tween(btU, 1, { at: voice.on(3, 'who-beat-whom'), dur: 0.5, ease: ease.enter });
  tl.tween(sortU, 1, { at: voice.on(3, 'builds'), dur: 1.6, ease: ease.move });

  // 4 · how often the reward agrees with people
  const t4 = voice.at(4);
  tl.tween(counterU, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(btU, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(rewTagU, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(stripU, 1, { at: t4, dur: 1.2, ease: ease.move });
  tl.tween(accU, 1, { at: t4 + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(accDraw, 1, { at: voice.on(4, 'tracks'), dur: 3.6, ease: ease.draw });
  tl.tween(coinU, 1, { at: voice.on(4, 'coin'), dur: 0.5, ease: ease.enter });
  tl.tween(toyU, 1, { at: voice.on(4, 'ninety'), dur: 0.5, ease: ease.enter });
  tl.tween(realU, 1, { at: voice.on(4, 'seven'), dur: 0.6, ease: ease.enter });
  tl.tween(agreeU, 1, { at: voice.on(4, 'ten') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(judgeU, 1, { at: voice.on(4, 'stand-in'), dur: 0.6, ease: ease.pop });

  // 5 · reinforcement: the odds shift toward high reward
  const t5 = voice.at(5);
  tl.tween(accU, 0, { at: t5, dur: 0.6, ease: ease.move });
  tl.tween(stripU, 0, { at: t5 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(blueDim, 0, { at: t5 + 0.6, dur: 0.8, ease: ease.move });
  tl.tween(ppoU, 1, { at: voice.on(5, 'reinforcement'), dur: 0.5, ease: ease.enter });
  tl.tween(pf, N_PAIRS, { at: voice.on(5, 'shift'), dur: 3.4, ease: ease.move });
  tl.tween(upU, 1, { at: voice.on(5, 'toward'), dur: 0.5, ease: ease.enter });
  tl.tween(oddsTagU, 1, { at: voice.on(5, 'blue'), dur: 0.5, ease: ease.enter });
  tl.tween(goldU, 1, { at: voice.on(5, 'prefer'), dur: 0.6, ease: ease.enter });

  // 6 · reveal the hidden quality
  const t6 = voice.at(6);
  tl.tween(ppoU, 0, { at: t6 - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(upU, 0, { at: t6, dur: 0.4, ease: ease.move });
  tl.tween(scaleU, 1, { at: voice.on(6, 'reveal'), dur: 0.5, ease: ease.enter });
  tl.tween(qualU, 1, { at: voice.on(6, 'reveal'), dur: 1.6, ease: ease.linear });
  tl.tween(oddsTagU, 0, { at: voice.on(6, 'two best') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(bestU, 1, { at: voice.on(6, 'two best'), dur: 0.5, ease: ease.enter });
  tl.tween(avgU, 1, { at: voice.on(6, 'average'), dur: 1.6, ease: ease.move });
  tl.tween(eyeU, 1, { at: voice.on(6, 'never'), dur: 0.5, ease: ease.pop });

  // 7 · a proxy, pushed too hard
  const t7 = voice.at(7);
  for (const ch of [scaleU, bestU, eyeU, exampleU]) tl.tween(ch, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(qualU, 0, { at: t7 + 0.9, dur: 0.01, ease: ease.linear });
  tl.tween(avgU, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(rowU, 0, { at: t7 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(sketchU, 1, { at: t7 + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(sketchTagU, 1, { at: t7 + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(proxyU, 1, { at: voice.on(7, 'optimizes'), dur: 1.6, ease: ease.draw });
  tl.tween(trueU, 1, { at: voice.on(7, 'push'), dur: 2.0, ease: ease.draw });
  tl.tween(peakU, 1, { at: voice.on(7, 'falls'), dur: 0.5, ease: ease.pop });
  tl.tween(otherU, 1, { at: voice.on(7, 'hurt'), dur: 1.2, ease: ease.draw });
  tl.tween(mixU, 1, { at: voice.on(7, 'mixing'), dur: 1.2, ease: ease.draw });
  tl.tween(sketchLabelsU, 1, { at: t7, dur: 0.1, ease: ease.linear });

  // 8 · the whole recipe
  const t8 = voice.at(8);
  tl.tween(sketchLabelsU, 0, { at: t8 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(sketchTagU, 0, { at: t8 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(cornerU, 1, { at: t8 + 0.7, dur: 1.4, ease: ease.move });
  tl.tween(smallRowU, 1, { at: t8 + 0.7, dur: 0.01, ease: ease.linear });
  tl.tween(rowU, 1, { at: t8 + 1.0, dur: 1.2, ease: ease.enter });
  tl.tween(chainU, 1, { at: voice.on(8, 'turn'), dur: 1.0, ease: ease.enter });
  tl.tween(chainGold, 1, { at: voice.on(8, 'reward,'), dur: 0.5, ease: ease.enter });
  tl.tween(chainGold, 2, { at: voice.on(8, 'reinforce'), dur: 0.5, ease: ease.enter });
  tl.tween(chapterU, 1, { at: voice.on(8, 'reinforce') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(firstU, 1, { at: voice.on(8, 'how'), dur: 0.5, ease: ease.enter });
  tl.tween(hazardU, 1, { at: voice.on(8, 'every hazard'), dur: 1.6, ease: ease.linear });

  // 9 · five moves, one machine
  const t9 = voice.at(9);
  tl.tween(endU, 1, { at: t9 - 0.6, dur: 0.6, ease: ease.move });
  ICON_WORDS.forEach((w, i) => tl.tween(iconsU, i + 1, { at: voice.on(9, w), dur: 0.5, ease: ease.enter }));
  tl.tween(lineU, 1, { at: voice.on(9, 'five'), dur: 1.4, ease: ease.draw });
  tl.tween(fiveU, 1, { at: voice.on(9, 'five'), dur: 0.5, ease: ease.enter });

  return {
    tl,
    life,
    rowU,
    exampleU,
    oddsU,
    tagU,
    likelyU,
    alignU,
    formulaX,
    flashU,
    personU,
    pickU,
    askU,
    blueDim,
    stream,
    streamU,
    winnerU,
    countTagU,
    rewardU,
    rewTagU,
    f,
    counterU,
    btU,
    sortU,
    stripU,
    accU,
    accDraw,
    coinU,
    toyU,
    realU,
    agreeU,
    judgeU,
    ppoU,
    pf,
    upU,
    oddsTagU,
    goldU,
    qualU,
    scaleU,
    bestU,
    avgU,
    eyeU,
    sketchU,
    proxyU,
    trueU,
    peakU,
    otherU,
    mixU,
    sketchTagU,
    sketchLabelsU,
    cornerU,
    smallRowU,
    chainU,
    chainGold,
    chapterU,
    firstU,
    hazardU,
    endU,
    iconsU,
    lineU,
    fiveU,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
const TAGS: [number, string][] = [
  [1, 'rude'],
  [5, 'wrong'],
  [2, 'useless'],
];

function Person({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx={0} cy={-18} r={13} fill={PAPER} />
      <path d="M-24 22 a24 24 0 0 1 48 0 z" fill={PAPER} />
    </g>
  );
}

function Gavel({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-30)`}>
      <rect x={-26} y={-14} width={52} height={24} rx={5} fill={GOLD_LIT} />
      <rect x={-4} y={8} width={8} height={44} rx={3} fill={GOLD_LIT} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (ch: ChannelRef<number>): number => s.get(ch);
  const life = g(scene.life);
  const endU = g(scene.endU);
  const live = 1 - endU;
  const rowU = g(scene.rowU) * live;
  const sortU = smooth(g(scene.sortU));
  const stripU = g(scene.stripU);
  const smallRow = g(scene.smallRowU) > 0.5;
  const run = runAt(g(scene.f));
  const pol = runAt(g(scene.pf)).policy;
  const rewardU = g(scene.rewardU);
  const blueDim = g(scene.blueDim);
  const goldU = g(scene.goldU);
  const qualU = g(scene.qualU);
  const bestU = g(scene.bestU);
  const stream = g(scene.stream);
  const streamU = g(scene.streamU);
  const fNow = g(scene.f);
  const flashU = g(scene.flashU);
  const tagU = g(scene.tagU);

  // where the row of cards sits: full size, a strip at the top (4), or small at top left (8)
  let rs = 1;
  let rtx = 0;
  let rty = 0;
  if (smallRow) {
    rs = 0.55;
    rtx = 60 - 123 * rs;
    rty = 60 - 106 * rs;
  } else if (stripU > 0) {
    const e = smooth(stripU);
    rs = lerp(1, 0.42, e);
    rtx = 640 * (1 - rs);
    rty = lerp(0, 40 - 106 * 0.42, e);
  }
  const slotOf = (k: number): number => lerp(k, RANK[k], sortU);
  const xOf = (k: number): number => cardX(slotOf(k));

  // the comparison being shown: the first real ones in line 2, the run itself early in line 3
  let comp: { win: number; lose: number; u: number } | null = null;
  if (streamU > 0.01 && stream > 0) {
    const i = Math.min(7, Math.floor(stream));
    comp = { win: FRAMES[i].win, lose: FRAMES[i].lose, u: (stream - i) * streamU };
  } else if (fNow > 0 && fNow < 8.5) {
    const i = Math.min(7, Math.floor(fNow));
    comp = { win: FRAMES[i].win, lose: FRAMES[i].lose, u: fNow - i };
  }
  const compLit = comp ? bump(clamp(comp.u * 1.1)) : 0;

  return (
    <g>
      <CastDefs id={ID} />
      <Spotlight id={ID} cx={640} cy={320} rx={620} ry={330} />
      <Dust t={life} />

      {/* ——— the row: odds bars, cards, reward bars ——— */}
      {rowU > 0.01 && (
        <g opacity={clamp(rowU * 1.4)} transform={`translate(${rtx} ${rty}) scale(${rs})`}>
          {/* odds the model gives each answer */}
          {Array.from({ length: N }, (_, k) => {
            const p = pol[k];
            const h = Math.max(2, p * POL_PER) * smooth(clamp(g(scene.oddsU)));
            const x = xOf(k);
            const isTop = TOP2.includes(k);
            const fill = isTop && goldU > 0 ? `url(#${ID}-${goldU > 0.5 ? 'gold' : 'blue'})` : `url(#${ID}-blue)`;
            return (
              <g key={`p${k}`} opacity={1 - 0.6 * blueDim}>
                {isTop && goldU > 0.01 && <rect x={x - 30} y={POL_BASE - h - 8} width={60} height={h + 8} rx={10} fill={`url(#${ID}-glow)`} opacity={goldU} />}
                <rect x={x - 22} y={POL_BASE - h} width={44} height={h} rx={5} fill={fill} />
              </g>
            );
          })}
          {/* cards */}
          {Array.from({ length: N }, (_, k) => {
            const x = xOf(k);
            const appear = clamp(rowU * 2.2 - k * 0.12);
            const fl = bump(clamp(flashU * 1.6 - k * 0.08));
            const isWin = comp && comp.win === k;
            const isLose = comp && comp.lose === k;
            const pick = k === 4 ? g(scene.pickU) : 0;
            let rim: string | undefined;
            if (isWin) rim = mixHex('#5d6475', GOLD_LIT, compLit);
            else if (isLose) rim = mixHex('#5d6475', '#cfd5df', compLit * 0.6);
            else if (fl > 0.02) rim = mixHex('#5d6475', PAPER, fl);
            else if (pick > 0.01) rim = mixHex('#5d6475', GOLD_LIT, pick);
            const best = TOP2.includes(k) ? bestU : 0;
            return (
              <g key={`c${k}`} opacity={appear} transform={`translate(0 ${(1 - smooth(appear)) * 30 - fl * 6})`}>
                {best > 0.01 && <rect x={x - CARD.w / 2 - 10} y={CARD.y0 - 10} width={CARD.w + 20} height={CARD.h + 20} rx={18} fill={`url(#${ID}-glow)`} opacity={best} />}
                <Chip id={ID} x0={x - CARD.w / 2} x1={x + CARD.w / 2} cy={CARD.y0 + CARD.h / 2} h={CARD.h} rim={rim} rimW={rim ? 3 : undefined} rx={14} />
                {/* the hidden quality slot */}
                <rect x={x - 40} y={CARD.y0 + 66} width={80} height={26} rx={6} fill="#07080b" opacity={0.55} />
                {(() => {
                  const u = smooth(clamp(qualU * 1.8 - k * 0.1));
                  return <rect x={x - 40} y={CARD.y0 + 66} width={80} height={26 * (1 - u)} rx={6} fill="#3a404d" />;
                })()}
                {pick > 0.01 && <Chip id={ID} x0={x - CARD.w / 2 - 8} x1={x + CARD.w / 2 + 8} cy={CARD.y0 + CARD.h / 2} h={CARD.h + 16} dashed rim={GOLD_LIT} opacity={pick} rx={18} />}
              </g>
            );
          })}
          {/* the letters, one label */}
          <text fontSize={46} fontWeight={800} textAnchor="middle" fontFamily={UI} style={{ paintOrder: 'stroke', stroke: '#14161c', strokeWidth: 4 }}>
            {Array.from({ length: N }, (_, k) => {
              const appear = clamp(rowU * 2.2 - k * 0.12);
              const isWin = comp && comp.win === k;
              const c = isWin ? mixHex(PAPER, GOLD_LIT, compLit) : TOP2.includes(k) && goldU > 0 ? mixHex(PAPER, GOLD_LIT, goldU) : PAPER;
              return (
                <tspan key={k} x={xOf(k)} y={CARD.y0 + 56 + (1 - smooth(appear)) * 30} fill={c} fillOpacity={appear}>
                  {NAMES[k]}
                </tspan>
              );
            })}
          </text>
          {/* the hidden true quality, one label */}
          {qualU > 0.01 && (
            <text fontSize={24} fontWeight={700} textAnchor="middle" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {Array.from({ length: N }, (_, k) => {
                const u = clamp(qualU * 1.8 - k * 0.1);
                const q = QUALITY[k];
                const col = q > 0.5 ? GREEN : q < 0 ? RED : PAPER;
                return (
                  <tspan key={k} x={xOf(k)} y={CARD.y0 + 87} fill={col} fillOpacity={u}>
                    {q.toFixed(2).replace('-', '−')}
                  </tspan>
                );
              })}
            </text>
          )}
          {/* reward bars */}
          {rewardU > 0.01 && (
            <g opacity={rewardU}>
              <line x1={110} x2={1170} y1={REW_ZERO} y2={REW_ZERO} stroke={GREY} strokeWidth={1.5} />
              {Array.from({ length: N }, (_, k) => {
                const r = run.reward[k];
                const x = xOf(k);
                const h = Math.abs(r) * REW_PER;
                const y = r >= 0 ? REW_ZERO - h : REW_ZERO;
                const isWin = comp && comp.win === k && fNow > 0;
                const isLose = comp && comp.lose === k && fNow > 0;
                return (
                  <g key={`r${k}`}>
                    <rect x={x - 22} y={y} width={44} height={Math.max(2, h)} rx={4} fill={`url(#${ID}-white)`} opacity={0.9} />
                    {isWin && <path d={`M${x - 12} ${REW_ZERO - h - 10} L${x} ${REW_ZERO - h - 24} L${x + 12} ${REW_ZERO - h - 10} Z`} fill={GOLD_LIT} opacity={compLit} />}
                    {isLose && <path d={`M${x - 12} ${REW_ZERO + h + 10} L${x} ${REW_ZERO + h + 24} L${x + 12} ${REW_ZERO + h + 10} Z`} fill={GREY} opacity={compLit} />}
                  </g>
                );
              })}
            </g>
          )}
          {/* the bad answers, tagged */}
          {TAGS.map(([k, word], i) => (
            <Txt key={word} x={xOf(k)} y={392} size={22} color={DIM} opacity={clamp(tagU - i) * (1 - rewardU)}>
              {word}
            </Txt>
          ))}
          {/* L6: the reward model never saw the quality */}
          {g(scene.eyeU) > 0.01 && (
            <g opacity={g(scene.eyeU)} transform={`translate(${cardX(7) + 20} ${REW_ZERO - 60})`}>
              <path d="M-26 0 Q0 -22 26 0 Q0 22 -26 0 Z" fill="none" stroke={RED} strokeWidth={3} />
              <circle r={7} fill={RED} />
              <line x1={-26} y1={20} x2={26} y2={-20} stroke={RED} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {/* ——— labels around the row ——— */}
      <Txt x={1240} y={52} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.exampleU) * live}>
        an example: 8 answers to one prompt
      </Txt>
      <Txt x={640} y={190} size={26} color={DIM} opacity={clamp(g(scene.oddsU) * 2 - 1) * (1 - g(scene.likelyU)) * (1 - clamp(g(scene.formulaX))) * (g(scene.alignU) > 0 ? 1 - g(scene.alignU) : 1)}>
        blue = the model’s odds: 1 in 8 each
      </Txt>
      <Txt x={640} y={190} size={30} color={GOLD_LIT} opacity={g(scene.likelyU)}>
        likely ≠ wanted
      </Txt>
      <Txt x={60} y={84} size={32} anchor="start" color={PAPER} opacity={g(scene.alignU)}>
        alignment = making it do what people want
      </Txt>
      {/* L1: a formula for good, crossed out, drifting away */}
      {g(scene.formulaX) > 0.01 && g(scene.formulaX) < 2.99 && (
        (() => {
          const u = g(scene.formulaX);
          const away = clamp(u - 2);
          return (
            <g opacity={clamp(u) * (1 - away)} transform={`translate(${-away * 120} ${-away * 40})`}>
              <Txt x={640} y={176} size={34} color={PAPER} mono>
                good(answer) = ?
              </Txt>
              <line x1={500} x2={500 + 280 * smooth(clamp(u - 1))} y1={164} y2={164} stroke={RED} strokeWidth={4} strokeLinecap="round" />
            </g>
          );
        })()
      )}
      <Txt x={60} y={84} size={30} anchor="start" color={PAPER} opacity={clamp(g(scene.formulaX) - 1) * (1 - clamp(g(scene.flashU) * 3))}>
        no formula for ‘good’
      </Txt>
      {g(scene.personU) > 0.01 && (
        <g opacity={g(scene.personU)}>
          <Person x={cardX(2) + 66} y={170 + Math.sin(life * 2) * 5} />
          <path d={`M${cardX(2) + 40} 190 Q${cardX(1)} 196 ${cardX(0)} 240`} fill="none" stroke={PAPER} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="5 6" />
          <path d={`M${cardX(2) + 92} 190 Q${cardX(3) + 40} 196 ${cardX(4)} 240`} fill="none" stroke={GOLD_LIT} strokeOpacity={0.4 + 0.6 * g(scene.pickU)} strokeWidth={2} strokeDasharray="5 6" />
        </g>
      )}
      <Txt x={60} y={84} size={30} anchor="start" color={PAPER} opacity={g(scene.askU)}>
        ask a person: which is better?
      </Txt>
      <Txt x={cardX(4) + 80} y={150} size={28} anchor="start" color={GOLD_LIT} opacity={g(scene.pickU)}>
        E &gt; A
      </Txt>
      {/* L2: the first real comparisons, one by one */}
      {comp && streamU > 0.01 && (
        (() => {
          const xw = xOf(comp.win);
          const xl = xOf(comp.lose);
          const mid = (xw + xl) / 2;
          const lift = 40 + Math.abs(xw - xl) * 0.12;
          const u = smooth(clamp(comp.u * 3));
          const out = clamp(comp.u * 4 - 3);
          return (
            <g opacity={streamU * (1 - out)}>
              <path d={`M${xl} 246 Q${mid} ${246 - lift * 2} ${xw} 246`} fill="none" stroke={GOLD_LIT} strokeWidth={3} strokeOpacity={0.8 * u} />
              <path d={`M${xw - 9} 234 L${xw} 248 L${xw + 9} 234`} fill="none" stroke={GOLD_LIT} strokeWidth={3} strokeLinecap="round" opacity={u} />
              <Txt x={mid} y={246 - lift - 14} size={30} color={GOLD_LIT}>
                {`${NAMES[comp.win]} > ${NAMES[comp.lose]}`}
              </Txt>
            </g>
          );
        })()
      )}
      <Txt x={60} y={84} size={30} anchor="start" color={PAPER} opacity={g(scene.winnerU)}>
        it learns from winners, not from scores
      </Txt>
      <Txt x={1240} y={92} size={26} anchor="end" color={PAPER} opacity={g(scene.countTagU)}>
        600 comparisons (an example run)
      </Txt>
      <Txt x={60} y={592} size={24} anchor="start" color={PAPER} opacity={g(scene.rewTagU)}>
        reward model = a score for each answer
      </Txt>
      <BigNum x={1240} y={150} value={String(Math.round(fNow))} unit="comparisons" size={80} opacity={g(scene.counterU)} />
      <Txt x={60} y={84} size={30} anchor="start" color={PAPER} opacity={g(scene.btU)}>
        P(A beats B) = σ(r(A) − r(B))
      </Txt>
      <Txt x={60} y={118} size={22} anchor="start" color={DIM} opacity={g(scene.btU)}>
        a bigger score gap = more sure
      </Txt>

      {/* ——— L4: how often the reward agrees with people ——— */}
      {g(scene.accU) > 0.01 && (
        <g opacity={g(scene.accU)}>
          <line x1={ACC.x0} x2={ACC.x1} y1={ACC.y0} y2={ACC.y0} stroke={GREY} strokeWidth={1.5} />
          <line x1={ACC.x0} x2={ACC.x0} y1={ACC.y0} y2={ACC.y1 - 6} stroke={GREY} strokeWidth={1.5} />
          <line x1={ACC.x0} x2={ACC.x1} y1={accY(1)} y2={accY(1)} stroke="#ffffff" strokeOpacity={0.08} />
          <Txt x={ACC.x0 - 10} y={accY(1) + 7} size={20} anchor="end" color={DIM}>
            100%
          </Txt>
          <Txt x={ACC.x0 - 10} y={accY(0.5) + 7} size={20} anchor="end" color={DIM}>
            50%
          </Txt>
          <Txt x={ACC.x1} y={ACC.y0 + 30} size={22} anchor="end" color={DIM}>
            comparisons learned: 0 → 600
          </Txt>
          {/* real reward models, InstructGPT */}
          {g(scene.realU) > 0.01 && (
            <g opacity={g(scene.realU)}>
              <rect x={ACC.x0} y={accY(0.724)} width={(ACC.x1 - ACC.x0) * smooth(g(scene.realU))} height={accY(0.696) - accY(0.724)} fill={GOLD_LIT} fillOpacity={0.22} />
              <line x1={ACC.x0} x2={ACC.x0 + (ACC.x1 - ACC.x0) * smooth(g(scene.realU))} y1={accY(0.724)} y2={accY(0.724)} stroke={GOLD_LIT} strokeWidth={2.5} />
              <line x1={ACC.x0} x2={ACC.x0 + (ACC.x1 - ACC.x0) * smooth(g(scene.realU))} y1={accY(0.696)} y2={accY(0.696)} stroke={GOLD_LIT} strokeWidth={2.5} />
              <Txt x={ACC.x1} y={accY(0.724) - 12} size={24} anchor="end" color={GOLD_LIT}>
                real: 69.6% held-out · 72.4% training
              </Txt>
            </g>
          )}
          <Txt x={ACC.x1} y={accY(0.696) + 30} size={22} anchor="end" color={DIM} opacity={g(scene.agreeU)}>
            labelers agree with each other 72.6%
          </Txt>
          {g(scene.coinU) > 0.01 && (
            <g opacity={g(scene.coinU)}>
              <line x1={ACC.x0} x2={ACC.x1} y1={accY(0.5)} y2={accY(0.5)} stroke={GREY} strokeWidth={2} strokeDasharray="7 7" />
              <Txt x={ACC.x1} y={accY(0.5) + 30} size={24} anchor="end" color={DIM}>
                coin flip: 50%
              </Txt>
            </g>
          )}
          <path d={accPath(g(scene.accDraw))} fill="none" stroke={PAPER} strokeWidth={3.5} strokeLinejoin="round" />
          {g(scene.accDraw) > 0.005 && (
            (() => {
              const n = Math.max(1, Math.round(g(scene.accDraw) * N_PAIRS));
              return <circle cx={accX(n)} cy={accY(FRAMES[n - 1].acc)} r={7} fill={PAPER} />;
            })()
          )}
          <Txt x={ACC.x1} y={accY(1.0) - 16} size={24} anchor="end" color={PAPER} opacity={g(scene.toyU)}>
            toy run (made-up people): above 90%
          </Txt>
          {g(scene.judgeU) > 0.01 && (
            <g opacity={clamp(g(scene.judgeU))}>
              <Gavel x={380} y={262} />
              <Txt x={420} y={282} size={26} anchor="start" color={GOLD_LIT}>
                a stand-in judge
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ——— L5–L6: reinforcement, then the reveal ——— */}
      <Txt x={60} y={84} size={30} anchor="start" color={PAPER} opacity={g(scene.ppoU)}>
        reinforcement learning: PPO
      </Txt>
      <Txt x={cardX(2) - 40} y={150} size={26} anchor="start" color={GOLD_LIT} opacity={g(scene.upU)}>
        reward up → odds up
      </Txt>
      <Txt x={cardX(2) - 40} y={196} size={24} anchor="start" color={DIM} opacity={g(scene.oddsTagU)}>
        policy = the model’s own odds
      </Txt>
      <Txt x={60} y={84} size={30} anchor="start" color={PAPER} opacity={g(scene.scaleU)}>
        true quality: −1 to 1
      </Txt>
      <Txt x={cardX(2) - 40} y={196} size={26} anchor="start" color={GREEN} opacity={bestU}>
        0.96 and 0.94: the two best
      </Txt>
      {g(scene.avgU) > 0.01 && (
        (() => {
          const u = g(scene.avgU);
          const v = lerp(UNIFORM_Q, finalQ, u);
          return (
            <g opacity={clamp(u * 3)}>
              <Txt x={1240} y={92} size={24} anchor="end" color={DIM}>
                average quality
              </Txt>
              <BigNum x={1240} y={170} value={`${UNIFORM_Q.toFixed(2)} → ${v.toFixed(2)}`} size={72} color={mixHex('#ffffff', GREEN, span(u, 0.6, 1))} />
            </g>
          );
        })()
      )}
      <Txt x={1240} y={592} size={24} anchor="end" color={RED} opacity={g(scene.eyeU) * live}>
        the reward model never saw these numbers
      </Txt>

      {/* ——— L7: optimizing a proxy (a sketch) ——— */}
      {g(scene.sketchU) > 0.01 && (
        (() => {
          const cu = smooth(g(scene.cornerU));
          const k = lerp(1, 0.36, cu);
          const tx = lerp(0, 870 - SK.x0 * 0.36, cu);
          const ty = lerp(0, 70 - SK.y1 * 0.36, cu);
          const labels = g(scene.sketchLabelsU);
          const pu = 0.42;
          const flash = bump(clamp(g(scene.hazardU) * 2)) + bump(clamp(g(scene.hazardU) * 2 - 1));
          return (
            <g opacity={g(scene.sketchU) * live} transform={`translate(${tx} ${ty}) scale(${k})`}>
              <line x1={SK.x0} x2={SK.x1} y1={SK.y0} y2={SK.y0} stroke={GREY} strokeWidth={2 / Math.max(0.5, k)} />
              <line x1={SK.x0} x2={SK.x0} y1={SK.y0} y2={SK.y1 - 10} stroke={GREY} strokeWidth={2 / Math.max(0.5, k)} />
              <path d={curvePath(otherV, g(scene.otherU))} fill="none" stroke={BLUE} strokeWidth={3} opacity={g(scene.otherU) > 0.001 ? 1 : 0} />
              <path d={curvePath(mixV, g(scene.mixU))} fill="none" stroke={BLUE} strokeWidth={3} strokeDasharray="10 7" opacity={g(scene.mixU) > 0.001 ? 1 : 0} />
              <path d={curvePath(proxyV, g(scene.proxyU))} fill="none" stroke="#cfd5df" strokeWidth={4.5 / Math.max(0.5, k)} opacity={g(scene.proxyU) > 0.001 ? 1 : 0} />
              <path d={curvePath(trueV, g(scene.trueU))} fill="none" stroke={GOLD_LIT} strokeWidth={5 / Math.max(0.5, k)} opacity={g(scene.trueU) > 0.001 ? 1 : 0} />
              {g(scene.peakU) > 0.01 && (
                <g opacity={clamp(g(scene.peakU))}>
                  <circle cx={skX(pu)} cy={skY(trueV(pu))} r={(20 + flash * 14) / Math.max(0.5, k)} fill={`url(#${ID}-glow)`} />
                  <circle cx={skX(pu)} cy={skY(trueV(pu))} r={9 / Math.max(0.5, k)} fill={GOLD_LIT} />
                </g>
              )}
              {labels > 0.01 && (
                <g opacity={labels}>
                  <Txt x={SK.x1} y={SK.y0 + 32} size={24} anchor="end" color={DIM}>
                    push harder →
                  </Txt>
                  <Txt x={SK.x1} y={skY(proxyV(1)) - 16} size={26} anchor="end" color="#e3e7ee" opacity={g(scene.proxyU) > 0.3 ? 1 : 0}>
                    proxy score keeps rising
                  </Txt>
                  <Txt x={skX(pu)} y={skY(trueV(pu)) - 30} size={26} color={GOLD_LIT} opacity={clamp(g(scene.peakU))}>
                    true score rises, then falls
                  </Txt>
                  <Txt x={SK.x1} y={skY(otherV(1)) + 32} size={24} anchor="end" color={BLUE} opacity={clamp(g(scene.otherU) * 2)}>
                    other skills (public NLP tasks) sink
                  </Txt>
                  <Txt x={SK.x1} y={skY(mixV(0.64)) - 16} size={24} anchor="end" color={BLUE} opacity={clamp(g(scene.mixU) * 2)}>
                    with pretraining mix
                  </Txt>
                </g>
              )}
            </g>
          );
        })()
      )}
      <Txt x={60} y={84} size={24} anchor="start" color={DIM} opacity={g(scene.sketchTagU)}>
        a sketch of the shape, not measured values
      </Txt>

      {/* ——— L8: the recipe ——— */}
      {g(scene.chainU) > 0.01 && (
        <g opacity={g(scene.chainU) * live}>
          {CHAIN.map((step, i) => {
            const u = clamp(g(scene.chainU) * 2.2 - i * 0.5);
            const gold = i === 0 ? 0 : clamp(g(scene.chainGold) - (i - 1));
            return (
              <g key={i} opacity={u}>
                <Chip id={ID} x0={step.x - 150} x1={step.x + 150} cy={420} h={74} rim={gold > 0.01 ? mixHex('#5d6475', GOLD_LIT, gold) : undefined} rimW={gold > 0.01 ? 3 : undefined} opacity={i === 0 ? 0.7 : 1} />
                <Txt x={step.x} y={430} size={30} color={gold > 0.5 ? GOLD_LIT : i === 0 ? DIM : PAPER}>
                  {step.text}
                </Txt>
                {i > 0 && (
                  <path d={`M${CHAIN[i - 1].x + 160} 420 L${step.x - 166} 420 M${step.x - 176} 410 L${step.x - 164} 420 L${step.x - 176} 430`} fill="none" stroke={GREY} strokeWidth={3} strokeLinecap="round" />
                )}
              </g>
            );
          })}
          <Txt x={840} y={360} size={26} color={GOLD_LIT} opacity={g(scene.chapterU)}>
            this chapter = steps 2 and 3
          </Txt>
          <Txt x={240} y={494} size={24} color={DIM} opacity={g(scene.firstU)}>
            first: people write good answers
          </Txt>
        </g>
      )}

      {/* ——— L9: five moves, one machine ——— */}
      {endU > 0.01 && (
        <g>
          {g(scene.lineU) > 0.001 && (
            <line x1={ICONS_X[0] - 100} x2={lerp(ICONS_X[0] - 100, ICONS_X[4] + 100, g(scene.lineU))} y1={ICON_Y + 120} y2={ICON_Y + 120} stroke={GOLD_LIT} strokeWidth={4} strokeLinecap="round" />
          )}
          {ICONS_X.map((x, i) => {
            const u = clamp(g(scene.iconsU) - i);
            if (u <= 0.01) return null;
            const e = smooth(u);
            return (
              <g key={i} opacity={u} transform={`translate(0 ${(1 - e) * 24})`}>
                <rect x={x - 96} y={ICON_Y - 70} width={192} height={150} rx={18} fill="#ffffff" fillOpacity={0.03} stroke="#ffffff" strokeOpacity={0.1 + 0.3 * g(scene.lineU)} />
                {i === 0 && <IconTape id={ID} x={x} y={ICON_Y} lit={g(scene.lineU)} />}
                {i === 1 && <IconBars id={ID} x={x} y={ICON_Y} />}
                {i === 2 && <IconLine x={x} y={ICON_Y} />}
                {i === 3 && <IconPlane x={x} y={ICON_Y} />}
                {i === 4 && <IconCards id={ID} x={x} y={ICON_Y} />}
              </g>
            );
          })}
          <text fontSize={30} fontWeight={700} textAnchor="middle" fill={PAPER}>
            {ICON_WORDS.map((w, i) => (
              <tspan key={w} x={ICONS_X[i]} y={ICON_Y + 160} fillOpacity={clamp(g(scene.iconsU) - i)}>
                {w}
              </tspan>
            ))}
          </text>
          <Txt x={640} y={150} size={40} color={GOLD_LIT} opacity={g(scene.fiveU)}>
            five moves, one machine
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

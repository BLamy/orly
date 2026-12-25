// The Routing Harness, chapter 3: the training set as a deck of cards. Each card gets a routing score, the deck sorts
// into a line, splits into three stages (with a few easy cards saved for the end), and one card unrolls into the
// single causal sequence whose loss mask lights only the current turn's answers.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BY_SCORE,
  CastDefs,
  DECK,
  DARK_INK,
  DIM,
  Glow,
  Head,
  INK,
  SOFT,
  Strike,
  TIER_LIT,
  TrainCard,
  Txt,
  WRONG,
  bump,
  clamp01,
  lerp,
  mix,
  run,
  scoreColor,
  smooth,
  vis,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'neohorse-routing-harness-3';
const on = voice.on;

// ── the deck ──
const N = DECK.length;
const RANK: number[] = [];
BY_SCORE.forEach((id, r) => (RANK[id] = r));
const cardH = (score: number) => 36 + 44 * score;
const BASE = 380;
const A_ID = 0;
const A_SCORES = [0.1, 0.2, 0.5, 0.2];

interface Pose {
  x: number;
  y: number;
  w: number;
  hs: number; // height scale
  rot: number;
}
const rnd = mulberry32(911);
const HEAP: Pose[] = DECK.map((_, i) => {
  const row = i % 2;
  const col = Math.floor(i / 2);
  return { x: 130 + col * 92 + row * 46 + (rnd() - 0.5) * 18, y: 330 + row * 140 + (rnd() - 0.5) * 16, w: 58, hs: 1, rot: (rnd() - 0.5) * 22 };
});
const PILE: Pose[] = DECK.map((_, i) => ({ x: 1060 + i * 5.5, y: 118 - (i % 3) * 2, w: 26, hs: 0.42, rot: -10 + i * 0.8 }));
const ROW = (r: number): Pose => ({ x: 100 + r * 47, y: BASE, w: 40, hs: 1, rot: 0 });
const LANE_X0 = [80, 470, 860];
const LANE_W = 340;
const laneSlot = (g: number, j: number): Pose => ({ x: LANE_X0[g] + 26 + j * 41, y: BASE, w: 36, hs: 1, rot: 0 });
// line 5: three low cards from stage 1 are saved for stage 3; each stage passes its three lowest down one
const SAVED = [1, 3, 5]; // ranks
const lane5: number[][] = [[], [], []];
for (let r = 0; r < N; r++) {
  if (SAVED.includes(r)) continue;
  const g = r < 8 ? 0 : r < 11 ? 0 : r < 16 ? 1 : r < 19 ? 1 : 2;
  lane5[g].push(r);
}
lane5[2] = [lane5[2][0], 1, lane5[2][1], lane5[2][2], 3, lane5[2][3], 5, lane5[2][4]];
const SLOT5: { g: number; j: number }[] = [];
lane5.forEach((ranks, g) => ranks.forEach((r, j) => (SLOT5[r] = { g, j })));
const MINI_X0 = [310, 600, 890];
const MINI_W = 180;
const miniSlot = (g: number, j: number): Pose => ({ x: MINI_X0[g] + 16 + j * 21, y: 215, w: 17, hs: 0.5, rot: 0 });
const blend = (a: Pose, b: Pose, u: number): Pose => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  hs: lerp(a.hs, b.hs, u),
  rot: lerp(a.rot, b.rot, u),
});

// ── big card A ──
const BIG_W = 400;
const BIG_H = 330;
const BIG_TOP = 135;

// ── the sequence (lines 7–9) ──
type SeqKind = 'prompt' | 'tools' | 'hist' | 'user' | 'reason' | 'call' | 'result' | 'reply' | 'pad';
const SEQ: { k: SeqKind; w: number; word: string; one: boolean; dark: string }[] = [
  { k: 'prompt', w: 100, word: 'prompt', one: false, dark: 'prompts' },
  { k: 'tools', w: 90, word: 'tools', one: false, dark: 'tools' },
  { k: 'hist', w: 66, word: '', one: false, dark: 'history' },
  { k: 'hist', w: 66, word: '', one: false, dark: 'history' },
  { k: 'hist', w: 66, word: '', one: false, dark: 'history' },
  { k: 'user', w: 86, word: 'user', one: false, dark: 'prompts' },
  { k: 'reason', w: 130, word: 'reasoning', one: true, dark: '' },
  { k: 'call', w: 116, word: 'tool call', one: true, dark: '' },
  { k: 'result', w: 96, word: 'result', one: false, dark: 'results' },
  { k: 'reply', w: 96, word: 'reply', one: true, dark: '' },
  { k: 'pad', w: 76, word: '', one: false, dark: 'padding' },
];
const SEQ_GAP = 8;
const SEQ_Y = 345;
const SEQ_H = 70;
const SEQ_X: number[] = [];
{
  const total = SEQ.reduce((a, b) => a + b.w, 0) + SEQ_GAP * (SEQ.length - 1);
  let x = 640 - total / 2;
  for (const b of SEQ) {
    SEQ_X.push(x);
    x += b.w + SEQ_GAP;
  }
}
const SEQ_COLOR: Record<SeqKind, string> = {
  prompt: '#5b6678',
  tools: '#6a5a8a',
  hist: '#48566c',
  user: '#c9d3e0',
  reason: '#9a7bff',
  call: '#e07b1a',
  result: '#3fb97a',
  reply: '#4aa3ff',
  pad: '#2e3646',
};
const segX0 = (a: number) => SEQ_X[a];
// one mask digit per run of blocks: [first, last, is it 1]
const DIGITS: [number, number, boolean][] = [
  [0, 1, false],
  [2, 4, false],
  [5, 5, false],
  [6, 7, true],
  [8, 8, false],
  [9, 9, true],
  [10, 10, false],
];
const segX1 = (b: number) => SEQ_X[b] + SEQ[b].w;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0
  const heapIn = run(tl, 'heapIn', 0, 1.2, ease.enter);
  const lblCard = vis(tl, 'lblCard', on(0, 'turns'), voice.at(1), 0.5, 0.5);
  const lblEqual = vis(tl, 'lblEqual', on(0, 'equal'), voice.at(1), 0.5, 0.5);
  const tagsU = run(tl, 'tagsU', on(0, 'routing'), 1.0, ease.linear);
  const lblPlace = vis(tl, 'lblPlace', on(0, 'place'), voice.at(1), 0.5, 0.5);

  // line 1: to the pile; card A grows
  const toPile = run(tl, 'toPile', voice.at(1), 1.0, ease.move);
  const big = run(tl, 'big', voice.at(1) + 0.2, 1.1, ease.move);
  const bars = run(tl, 'bars', on(1, 'support'), 1.0, ease.move);
  const codes = vis(tl, 'codes', on(1, 'four'), undefined, 0.5);
  const served = vis(tl, 'served', on(1, 'identity'), voice.end(1) + 0.4, 0.5, 0.6);
  const servedX = run(tl, 'servedX', on(1, 'happened'), 0.5, ease.move);

  // line 2: hard and soft
  const bigX = tl.channel('bigX', 670);
  tl.tween(bigX, 290, { at: voice.at(2), dur: 1.0, ease: ease.move });
  const hard = vis(tl, 'hard', on(2, 'hard'), voice.end(2) + 0.6, 0.5, 0.6);
  const hardVal = vis(tl, 'hardVal', on(2, 'assigned'), voice.end(2) + 0.6, 0.5, 0.6);
  const soft = vis(tl, 'soft', on(2, 'soft'), voice.end(2) + 0.6, 0.5, 0.6);
  const terms = run(tl, 'terms', on(2, 'score'), 1.6, ease.linear);
  const softVal = vis(tl, 'softVal', on(2, 'all'), voice.end(2) + 0.6, 0.5, 0.6);
  const cmp = vis(tl, 'cmp', on(2, 'indices') + 0.1, voice.at(3) + 0.6, 0.5, 0.6);

  // line 3: sort into a line
  const back = run(tl, 'back', voice.at(3), 1.1, ease.move);
  const sortU = run(tl, 'sortU', on(3, 'sort'), 1.5, ease.move);
  const ramp = vis(tl, 'ramp', on(3, 'estimated'), on(4, 'three'), 0.6, 0.6);
  const same = vis(tl, 'same', on(3, 'without'), voice.end(3) + 0.6, 0.6, 0.6);

  // line 4: three stages
  const laneU = run(tl, 'laneU', on(4, 'three'), 1.1, ease.move);
  const third = vis(tl, 'third', on(4, 'roughly'), voice.at(5), 0.5, 0.4);
  const harder = vis(tl, 'harder', on(4, 'progressively'), voice.end(4) + 0.6, 0.6, 0.6);
  const glowSweep = run(tl, 'glowSweep', on(4, 'progressively'), 1.8, ease.linear);

  // line 5: saved for later
  const resU = run(tl, 'resU', on(5, 'deliberately'), 1.6, ease.move);
  const savedLbl = vis(tl, 'savedLbl', on(5, 'reserved'), voice.end(5) + 0.5, 0.5, 0.6);
  const hardest = vis(tl, 'hardest', on(5, 'ending'), voice.end(5) + 0.5, 0.5, 0.6);
  const hardestX = run(tl, 'hardestX', on(5, 'hardest'), 0.45, ease.move);

  // line 6: once per pass, one schedule
  const pass = run(tl, 'pass', on(6, 'every'), 2.2, ease.linear);
  const onceLbl = vis(tl, 'onceLbl', on(6, 'once'), voice.at(7), 0.5, 0.6);
  const curve = run(tl, 'curve', on(6, 'learning'), 1.6, ease.draw);
  const curveOut = vis(tl, 'curveOut', 0, voice.at(7), 0.01, 0.6);
  const notReset = vis(tl, 'notReset', on(6, 'optimizer'), voice.at(7), 0.5, 0.6);
  const borders = run(tl, 'borders', on(6, 'continue'), 1.0, ease.move);

  // line 7: one card unrolls
  const miniU = run(tl, 'miniU', voice.at(7), 1.1, ease.move);
  const unroll = run(tl, 'unroll', on(7, 'keeps'), 1.6, ease.move);
  const histLbl = vis(tl, 'histLbl', on(7, 'historical'), undefined, 0.5);
  const curLbl = vis(tl, 'curLbl', on(7, 'current'), undefined, 0.5);
  const causal = run(tl, 'causal', on(7, 'causal'), 1.0, ease.draw);
  const causalOut = vis(tl, 'causalOut', 0, voice.at(8), 0.01, 0.6);

  // line 8: the mask
  const ones = vis(tl, 'ones', on(8, 'lands'), undefined, 0.5);
  const zeroAt: Record<string, number> = {
    prompts: on(8, 'prompts'),
    tools: on(8, 'tools'),
    results: on(8, 'results'),
    history: on(8, 'history'),
    padding: on(8, 'padding'),
  };
  const zeros = tl.channel('zeros', SEQ.map(() => 0));
  const seen = new Set<string>();
  for (const key of ['prompts', 'tools', 'results', 'history', 'padding']) {
    seen.add(key);
    tl.tween(zeros, SEQ.map((b) => (seen.has(b.dark) ? 1 : 0)), { at: zeroAt[key], dur: 0.5, ease: ease.move });
  }
  const learnLbl = vis(tl, 'learnLbl', on(8, 'lands'), voice.at(9), 0.5, 0.6);
  const noLossLbl = vis(tl, 'noLossLbl', on(8, 'prompts'), voice.at(9), 0.5, 0.6);

  // line 9: change the order, keep the target
  const words9 = vis(tl, 'words9', 0, voice.at(9), 0.01, 0.6);
  const orderLbl = vis(tl, 'orderLbl', on(9, 'changes'), undefined, 0.5);
  const shuffle = run(tl, 'shuffle', on(9, 'changes'), 2.4, ease.linear);
  const lock = vis(tl, 'lock', on(9, 'preserves'), undefined, 0.5);
  const title = vis(tl, 'title', on(9, 'teach'), undefined, 0.5);

  return {
    tl, life, heapIn, lblCard, lblEqual, tagsU, lblPlace, toPile, big, bars, codes, served, servedX, bigX, hard, hardVal,
    soft, terms, softVal, cmp, back, sortU, ramp, same, laneU, third, harder, glowSweep, resU, savedLbl, hardest,
    hardestX, pass, onceLbl, curve, curveOut, notReset, borders, miniU, unroll, histLbl, curLbl, causal, causalOut, ones,
    zeros, learnLbl, noLossLbl, words9, orderLbl, shuffle, lock, title,
  };
}
const scene = buildScene();

// the schematic learning-rate curve under the three stages: a short warm-up, then one smooth decay
const LR = (u: number) => (u < 0.07 ? u / 0.07 : 0.5 * (1 + Math.cos(Math.PI * ((u - 0.07) / 0.93))) * 0.92 + 0.08);
const LR_X0 = 80;
const LR_X1 = 1200;
const LR_Y = 492;
const LR_H = 78;
const lrPath = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const u = i / 80;
    pts.push(`${(LR_X0 + (LR_X1 - LR_X0) * u).toFixed(1)},${(LR_Y - LR_H * LR(u)).toFixed(1)}`);
  }
  return `M${pts.join('L')}`;
})();

function Padlock({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M-9,-4 v-8 a9,9 0 0 1 18,0 v8" fill="none" stroke={color} strokeWidth={4} />
      <rect x={-14} y={-5} width={28} height={22} rx={4} fill={color} />
      <circle cx={0} cy={5} r={3.5} fill="#12151c" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.life) * voice.duration;
  const heapIn = s.get(scene.heapIn);
  const toPile = s.get(scene.toPile);
  const big = s.get(scene.big);
  const back = s.get(scene.back);
  const sortU = s.get(scene.sortU);
  const laneU = s.get(scene.laneU);
  const resU = s.get(scene.resU);
  const miniU = s.get(scene.miniU);
  const tagsU = s.get(scene.tagsU);
  const pass = s.get(scene.pass);
  const glowSweep = s.get(scene.glowSweep);
  const shuffle = s.get(scene.shuffle);
  const unroll = s.get(scene.unroll);

  // ── each card's pose ──
  const poses = DECK.map((c, id) => {
    const r = RANK[id];
    const bob = Math.sin(T * 1.1 + id * 0.9) * 4 * (1 - sortU);
    let p = blend(HEAP[id], PILE[id], toPile);
    p = { ...p, y: p.y + bob, rot: p.rot + Math.sin(T * 0.8 + id) * 1.5 * (1 - sortU) };
    const su = clamp01(sortU * 1.5 - (r / N) * 0.5);
    p = blend(p, ROW(r), smooth(su));
    const g4 = Math.floor(r / 8);
    p = blend(p, laneSlot(g4, r % 8), laneU);
    const s5 = SLOT5[r];
    const lifted = SAVED.includes(r);
    let lift = 0;
    if (resU > 0) {
      p = blend(p, laneSlot(s5.g, s5.j), resU);
      lift = lifted ? Math.sin(Math.PI * resU) * 270 : Math.sin(Math.PI * resU) * -14;
    }
    p = blend(p, miniSlot(s5.g, s5.j), miniU);
    // line 9: a few cards trade places to show the order can change
    let sh = 0;
    if (shuffle > 0 && shuffle < 1 && (s5.j === 2 || s5.j === 5)) {
      const dir = s5.j === 2 ? 1 : -1;
      sh = Math.sin(Math.PI * shuffle) * 63 * dir;
    }
    return { id, c, r, p: { ...p, y: p.y - lift, x: p.x + sh }, lifted };
  });

  const bigOn = big > 0.01 && back < 0.999;
  const bigX = s.get(scene.bigX);
  const aPose = poses[A_ID].p;
  // the big card: from the pile, grows; later shrinks back into its place in the row
  const bigScaleX = bigOn ? (back > 0 ? lerp(1, aPose.w / BIG_W, smooth(back)) : Math.abs(Math.cos(Math.PI * (1 - big) * 0.5)) * smooth(big)) : 0;
  const bigScaleY = bigOn ? (back > 0 ? lerp(1, (cardH(1.8) * aPose.hs) / BIG_H, smooth(back)) : smooth(big)) : 0;
  const bcx = back > 0 ? lerp(bigX, aPose.x, smooth(back)) : lerp(PILE[A_ID].x, bigX, smooth(big));
  const bBottom = back > 0 ? lerp(BIG_TOP + BIG_H, aPose.y, smooth(back)) : lerp(PILE[A_ID].y, BIG_TOP + BIG_H, smooth(big));
  const barsU = s.get(scene.bars);
  const termsU = s.get(scene.terms);
  const innerO = back > 0 ? 1 - clamp01(back * 2.5) : 1;

  // lane frames
  const laneO = laneU * (1 - miniU) + 0;
  const sequenceOn = unroll > 0.01;
  const zeros = s.get(scene.zeros);
  const ones = s.get(scene.ones);
  const words9 = s.get(scene.words9);
  const lockU = s.get(scene.lock);

  return (
    <g>
      <CastDefs uid={UID} />
      <Glow uid={UID} x={640} y={330} r={420} tone="white" opacity={0.22} />

      {/* lane frames (lines 4–9) */}
      {laneU > 0.01 &&
        [0, 1, 2].map((g) => {
          const x0 = lerp(LANE_X0[g], MINI_X0[g], miniU);
          const w = lerp(LANE_W, MINI_W, miniU);
          const y0 = lerp(BASE - 182, 215 - 96, miniU);
          const h = lerp(196, 104, miniU);
          return (
            <g key={g} opacity={laneU}>
              <rect x={x0} y={y0} width={w} height={h} rx={lerp(18, 12, miniU)} fill="#121926" stroke="#3d4a60" strokeWidth={2} />
              <Txt x={x0 + w / 2} y={y0 - lerp(26, 20, miniU)} size={lerp(28, 22, miniU)} weight={700} color={INK} opacity={1 - miniU}>{`stage ${g + 1}`}</Txt>
            </g>
          );
        })}
      <Txt x={640} y={110} size={28} color={SOFT} opacity={s.get(scene.third)}>≈ ⅓ each</Txt>
      {s.get(scene.harder) > 0.01 && (
        <g opacity={s.get(scene.harder)}>
          <line x1={120} y1={BASE + 38} x2={1150} y2={BASE + 38} stroke={SOFT} strokeWidth={3} />
          <Head x={1168} y={BASE + 38} a={0} s={16} color={SOFT} />
          <Txt x={640} y={BASE + 72} size={28} color={SOFT}>harder as it goes</Txt>
        </g>
      )}

      {/* line 3: the ramp under the sorted line */}
      {s.get(scene.ramp) > 0.01 && (
        <g opacity={s.get(scene.ramp)}>
          <rect x={80} y={BASE + 18} width={1120} height={12} rx={6} fill={`url(#${UID}-ramp)`} />
          <Txt x={80} y={BASE + 56} size={26} anchor="start" color={TIER_LIT[0]}>low demand</Txt>
          <Txt x={1200} y={BASE + 56} size={26} anchor="end" color={TIER_LIT[3]}>high demand</Txt>
        </g>
      )}

      {/* line 6: the learning-rate curve */}
      {s.get(scene.curve) > 0.01 && s.get(scene.curveOut) > 0.01 && (
        <g opacity={s.get(scene.curveOut)}>
          {[LANE_X0[1] - 25, LANE_X0[2] - 25].map((x, i) => (
            <line key={i} x1={x} y1={BASE - 200} x2={x} y2={LR_Y + 8} stroke={SOFT} strokeWidth={2} strokeDasharray="5 7" opacity={0.3 + 0.5 * s.get(scene.borders)} />
          ))}
          <path d={lrPath} fill="none" stroke={AMBER_LIT} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={`${s.get(scene.curve)} 1`} />
          {[LANE_X0[1] - 25, LANE_X0[2] - 25].map((x, i) => {
            const u = (x - LR_X0) / (LR_X1 - LR_X0);
            return <circle key={i} cx={x} cy={LR_Y - LR_H * LR(u)} r={7} fill={AMBER_LIT} opacity={s.get(scene.borders)} />;
          })}
          <Txt x={1200} y={LR_Y - 60} size={26} anchor="end" color={AMBER_LIT} opacity={s.get(scene.curve)}>learning rate: no restart</Txt>
          <Txt x={1200} y={LR_Y - 30} size={21} anchor="end" color={DIM} weight={500} opacity={s.get(scene.curve)}>a sketch, not data</Txt>
        </g>
      )}
      <Txt x={640} y={110} size={28} color={SOFT} opacity={s.get(scene.notReset) * (1 - miniU)}>optimizer: not reset</Txt>
      <Txt x={640} y={70} size={28} color={INK} opacity={s.get(scene.onceLbl) * (1 - miniU)}>each card: once per pass</Txt>

      {/* line 5 labels */}
      <Txt x={640} y={BASE + 50} size={28} color={scoreColor(0.3)} opacity={s.get(scene.savedLbl)}>saved for later</Txt>
      {s.get(scene.hardest) > 0.01 && (
        <g opacity={s.get(scene.hardest)}>
          <rect x={LANE_X0[2] + 40} y={44} width={LANE_W - 80} height={50} rx={25} fill="#2a1d22" stroke={WRONG} strokeWidth={2.5} />
          <Txt x={LANE_X0[2] + LANE_W / 2} y={70} size={26} color="#ffd2cf" halo={false}>only the hardest</Txt>
          <Strike x0={LANE_X0[2] + 30} y0={92} x1={LANE_X0[2] + LANE_W - 30} y1={46} u={s.get(scene.hardestX)} />
        </g>
      )}

      {/* line 0 labels */}
      <Txt x={70} y={100} size={28} anchor="start" opacity={s.get(scene.lblCard)}>a turn = one card</Txt>
      <Txt x={1210} y={100} size={28} anchor="end" opacity={s.get(scene.lblEqual)}>not all equally demanding</Txt>
      <Txt x={640} y={100} size={28} color={AMBER_LIT} opacity={s.get(scene.lblPlace)}>a place in the lesson</Txt>

      {/* the deck */}
      {poses
        .slice()
        .sort((a, b) => (a.lifted ? 1 : 0) - (b.lifted ? 1 : 0) || a.id - b.id)
        .map(({ id, c, r, p, lifted }) => {
          if (id === A_ID && bigOn) return null;
          const inU = clamp01(heapIn * 1.6 - (id / N) * 0.6);
          const h = cardH(c.score) * p.hs;
          const tagU = clamp01(tagsU * 1.4 - (r / N) * 0.4) * (1 - toPile);
          const sweepLit = glowSweep > 0 && glowSweep < 1 ? bump(clamp01((glowSweep * 1.3 - p.x / 1280) * 5)) : 0;
          const passLit = pass > 0 && pass < 1 ? bump(clamp01((pass * 1.25 - (p.x - 60) / 1160) * 6)) : 0;
          const savedLit = lifted ? bump(resU) : 0;
          const isA = id === A_ID && sortU > 0 && miniU < 0.5 ? s.get(scene.same) : 0;
          const unrolled = id === A_ID && unroll > 0 ? 1 - clamp01(unroll * 3) * 0.6 : 1;
          return (
            <g key={id}>
              <TrainCard x={p.x} y={p.y} w={p.w} h={h} score={c.score} rot={p.rot} opacity={inU * unrolled} lit={Math.max(sweepLit, passLit, savedLit, isA)} />
              {tagU > 0.01 && (
                <g transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} opacity={tagU}>
                  <rect x={-p.w / 2 + 8} y={-h - 16 + 10 * (1 - tagU)} width={p.w - 16} height={14} rx={7} fill={scoreColor(c.score)} stroke="#ffffff" strokeWidth={2} />
                </g>
              )}
              {pass > 0 && miniU < 0.99 && (pass * 1.25 - (p.x - 60) / 1160) * 6 > 0.5 && (
                <circle cx={p.x} cy={p.y - h - 14} r={5} fill="#f4f6fa" opacity={(1 - miniU) * s.get(scene.curveOut)} />
              )}
            </g>
          );
        })}

      {/* line 3: same recorded answers */}
      {s.get(scene.same) > 0.01 && (
        <g opacity={s.get(scene.same)}>
          {[470, 810].map((x, i) => (
            <g key={i}>
              <rect x={x - 70} y={70} width={140} height={110} rx={14} fill={mix(scoreColor(1.8), '#0a0e1a', 0.55)} stroke={scoreColor(1.8)} strokeWidth={2.5} />
              {[0, 1, 2].map((j) => (
                <rect key={j} x={x - 52} y={92 + j * 24} width={[104, 80, 92][j]} height={10} rx={5} fill={AMBER_LIT} />
              ))}
              <Txt x={x} y={58} size={22} color={DIM} weight={500}>{i === 0 ? 'before' : 'after'}</Txt>
            </g>
          ))}
          <Txt x={640} y={124} size={56} weight={800}>=</Txt>
          <Txt x={640} y={208} size={28} color={AMBER_LIT}>same recorded answers</Txt>
          <line x1={aPose.x} y1={aPose.y - cardH(1.8) - 8} x2={810} y2={186} stroke={SOFT} strokeWidth={2} strokeDasharray="4 6" opacity={0.7} />
        </g>
      )}

      {/* ── card A, large (lines 1–2) ── */}
      {bigOn && (
        <g transform={`translate(${bcx} ${bBottom}) scale(${Math.max(0.001, bigScaleX)} ${Math.max(0.001, bigScaleY)})`}>
          <rect x={-BIG_W / 2 + 5} y={-BIG_H + 7} width={BIG_W} height={BIG_H} rx={26} fill="#000" opacity={0.35} />
          <rect x={-BIG_W / 2} y={-BIG_H} width={BIG_W} height={BIG_H} rx={26} fill={mix(scoreColor(1.8), '#0a0e1a', 0.72)} stroke={scoreColor(1.8)} strokeWidth={3} />
          <g opacity={innerO}>
            <Txt x={0} y={-BIG_H + 32} size={22} color={DIM} weight={500} opacity={clamp01((big - 0.85) * 7) * (1 - clamp01(back * 4))}>made-up scores</Txt>
            <line x1={-170} y1={-48} x2={170} y2={-48} stroke="#8592a6" strokeWidth={2} />
            {A_SCORES.map((v, k) => {
              const bx = -162 + k * 88;
              const hh = v * 400 * barsU;
              const hardHi = k === 2 ? s.get(scene.hardVal) : 0;
              const termHi = termsU > 0 && termsU < 1 ? bump(clamp01(termsU * 4 - k)) : 0;
              return (
                <g key={k}>
                  {(hardHi > 0.01 || termHi > 0.01) && <rect x={bx - 6} y={-48 - hh - 6} width={72} height={hh + 6} rx={8} fill="none" stroke="#fff" strokeWidth={3} opacity={Math.max(hardHi, termHi)} />}
                  <rect x={bx} y={-48 - hh} width={60} height={hh} rx={6} fill={`url(#${UID}-t-${k})`} stroke={TIER_LIT[k]} strokeWidth={2} />
                  <Txt x={bx + 30} y={-48 - hh - 22} size={30} weight={750} opacity={barsU}>{v.toFixed(1)}</Txt>
                  <Txt x={bx + 30} y={-22} size={26} weight={750} color={TIER_LIT[k]} opacity={s.get(scene.codes)}>{`C${k}`}</Txt>
                </g>
              );
            })}
          </g>
        </g>
      )}
      {/* not the served model */}
      {s.get(scene.served) > 0.01 && (
        <g opacity={s.get(scene.served)}>
          <rect x={930} y={200} width={270} height={64} rx={32} fill="#2a303b" stroke="#6b7688" strokeWidth={2} />
          <Txt x={1065} y={233} size={28} color={SOFT} halo={false}>served model</Txt>
          <Strike x0={920} y0={272} x1={1210} y1={192} u={s.get(scene.servedX)} />
          <Txt x={1065} y={310} size={30} color={WRONG} weight={700} opacity={s.get(scene.servedX)}>≠ difficulty</Txt>
        </g>
      )}
      {/* line 2: hard and soft */}
      <Txt x={560} y={190} size={30} anchor="start" color={SOFT} opacity={s.get(scene.hard)}>
        hard: <tspan fill={TIER_LIT[2]} fontSize={52} fontWeight={800} fillOpacity={s.get(scene.hardVal)} strokeOpacity={s.get(scene.hardVal)}>tier = 2</tspan>
      </Txt>
      {s.get(scene.soft) > 0.01 && (
        <Txt x={560} y={320} size={30} anchor="start" color={SOFT} opacity={s.get(scene.soft)}>
          soft:{' '}
          {A_SCORES.map((v, k) => (
            <tspan key={k} fill={TIER_LIT[k]} fillOpacity={clamp01(termsU * 4 - k)} strokeOpacity={clamp01(termsU * 4 - k)}>{`${k > 0 ? ' + ' : ''}${k}×${v.toFixed(1)}`}</tspan>
          ))}
          <tspan fill={INK} fontSize={56} fontWeight={800} fillOpacity={s.get(scene.softVal)} strokeOpacity={s.get(scene.softVal)}>{'  = 1.8'}</tspan>
        </Txt>
      )}
      <Txt x={560} y={440} size={28} anchor="start" color={SOFT} opacity={s.get(scene.cmp)}>
        same tier C2: <tspan fill={scoreColor(1.8)} fontSize={44} fontWeight={800}>1.8</tspan> vs <tspan fill={scoreColor(2.3)} fontSize={44} fontWeight={800}>2.3</tspan>
      </Txt>

      {/* ── the sequence (lines 7–9) ── */}
      {sequenceOn &&
        SEQ.map((b, i) => {
          const u = clamp01(unroll * 1.6 - (i / SEQ.length) * 0.6);
          if (u <= 0.01) return null;
          const x = lerp(aPose.x, SEQ_X[i], smooth(u));
          const w = lerp(8, b.w, smooth(u));
          const z = zeros[i];
          const one = b.one ? ones : 0;
          const base = SEQ_COLOR[b.k];
          const fill = b.one ? mix(base, AMBER, one * 0.85) : mix(base, '#1a1f29', z * 0.75);
          return (
            <g key={i} opacity={Math.min(1, u * 1.5)}>
              {one > 0.01 && <Glow uid={UID} x={x + w / 2} y={SEQ_Y + SEQ_H / 2} r={90} tone="amber" opacity={one * (0.8 + 0.2 * Math.sin(T * 2 + i))} />}
              <rect x={x} y={SEQ_Y} width={w} height={SEQ_H} rx={10} fill={fill} stroke={b.one ? mix(mix(base, '#ffffff', 0.4), AMBER_LIT, one) : mix(mix(base, '#ffffff', 0.35), '#3a4252', z)} strokeWidth={b.one ? 2 + one * 1.5 : 2} />
              {b.word && <Txt x={x + w / 2} y={SEQ_Y + SEQ_H / 2 + 1} size={21} weight={750} color={b.k === 'user' && z < 0.5 ? DARK_INK : b.one || z < 0.5 ? DARK_INK : '#8592a6'} halo={false} opacity={u > 0.9 ? words9 : 0}>{b.word}</Txt>}

            </g>
          );
        })}
      {sequenceOn &&
        DIGITS.map(([a, b2, one], i) => (
          <Txt key={i} x={(segX0(a) + segX1(b2)) / 2} y={SEQ_Y - 22} size={28} weight={800} color={one ? AMBER_LIT : DIM} opacity={one ? ones : zeros[a]}>{one ? '1' : '0'}</Txt>
        ))}
      {sequenceOn && (
        <g>
          {s.get(scene.histLbl) > 0.01 && (
            <g opacity={s.get(scene.histLbl)}>
              <path d={`M${segX0(0)},${SEQ_Y - 50} v-10 H${segX1(4)} v10`} fill="none" stroke={SOFT} strokeWidth={2.5} />
              <Txt x={(segX0(0) + segX1(4)) / 2} y={SEQ_Y - 84} size={28} color={SOFT}>history</Txt>
            </g>
          )}
          {s.get(scene.curLbl) > 0.01 && (
            <g opacity={s.get(scene.curLbl)}>
              <path d={`M${segX0(5)},${SEQ_Y - 50} v-10 H${segX1(9)} v10`} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} />
              <Txt x={(segX0(5) + segX1(9)) / 2} y={SEQ_Y - 84} size={28} color={AMBER_LIT}>current turn</Txt>
            </g>
          )}
          {s.get(scene.causal) > 0.01 && s.get(scene.causalOut) > 0.01 && (
            <g opacity={s.get(scene.causalOut)}>
              <line x1={segX0(0)} y1={SEQ_Y + SEQ_H + 30} x2={lerp(segX0(0), segX1(10) - 6, s.get(scene.causal))} y2={SEQ_Y + SEQ_H + 30} stroke={INK} strokeWidth={4} strokeLinecap="round" />
              <Head x={lerp(segX0(0), segX1(10) + 6, s.get(scene.causal))} y={SEQ_Y + SEQ_H + 30} a={0} s={16} />
              <Txt x={640} y={SEQ_Y + SEQ_H + 68} size={28} opacity={s.get(scene.causal)}>each answer sees only what came before</Txt>
            </g>
          )}
          <Txt x={(segX0(6) + segX1(9)) / 2} y={SEQ_Y + SEQ_H + 38} size={28} color={AMBER_LIT} opacity={s.get(scene.learnLbl)}>learns from this</Txt>
          <Txt x={(segX0(0) + segX1(4)) / 2} y={SEQ_Y + SEQ_H + 38} size={28} color={DIM} opacity={s.get(scene.noLossLbl)}>no loss</Txt>
          {lockU > 0.01 && (
            <g opacity={lockU}>
              <path d={`M${segX0(6)},${SEQ_Y + SEQ_H + 22} v10 H${segX1(9)} v-10`} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} />
              <Padlock x={(segX0(6) + segX1(9)) / 2 - 90} y={SEQ_Y + SEQ_H + 64} s={1.3} color={AMBER_LIT} />
              <Txt x={(segX0(6) + segX1(9)) / 2 - 62} y={SEQ_Y + SEQ_H + 66} size={30} weight={750} anchor="start" color={AMBER_LIT}>target: kept</Txt>
            </g>
          )}
        </g>
      )}
      {/* line 9: order changes */}
      {s.get(scene.orderLbl) > 0.01 && (
        <g opacity={s.get(scene.orderLbl)}>
          <Txt x={MINI_X0[0] - 28} y={176} size={28} weight={750} anchor="end">order: changes</Txt>
        </g>
      )}
      <Txt x={640} y={56} size={36} weight={800} opacity={s.get(scene.title)}>change the order, keep the target</Txt>
    </g>
  );
}
export const vizScene = () => scene;

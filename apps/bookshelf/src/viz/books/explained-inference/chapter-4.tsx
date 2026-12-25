// Inference, chapter 4: guess four, check once. A strip of tokens (a made-up sentence) grows as the mint drafter
// guesses four and the big model checks them in one pass: kept guesses turn green, the first miss red, and the big
// model adds one of its own. Three real seeded rounds, then 2,000 rounds as a histogram, the formula's 2.773 against
// the simulation's 2.737 on one scale, the round's cost (1.4 steps for 2.74 tokens: 1.96×), and the agreement gauge.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { BAD, DIM, DRAFT, GOOD, INK, Label, READ, WEIGHT_HI, Wall, WallDefs, clamp, lerp, mix, smooth, span, wallSize } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-inference-4';

// ── the simulation: p = 0.7 per guess, four guesses, mulberry32(11) ──
const AGREE = 0.7;
const DEPTH = 4;
const NR = 2000;
const kept: number[] = [];
{
  const rand = mulberry32(11);
  for (let r = 0; r < NR; r++) {
    let a = 0;
    while (a < DEPTH && rand() < AGREE) a++;
    kept.push(a);
  }
}
// running counts, so the histogram fills with the real rounds in order
const prefix: number[][] = [[0, 0, 0, 0, 0]];
for (let r = 0; r < NR; r++) {
  const c = prefix[r].slice();
  c[kept[r]]++;
  prefix.push(c);
}
const HIST = prefix[NR]; // 618, 443, 267, 191, 481
const SIM_TOKENS = HIST.reduce((s, c, i) => s + c * (i + 1), 0); // 5,474
const SIM_PER = SIM_TOKENS / NR; // 2.737
const TERMS = [1, 0.7, 0.49, 0.343, 0.2401];
const FORMULA = TERMS.reduce((a, b) => a + b, 0); // 2.773
const COST = 4 * 0.1 + 1; // 1.4 steps a round
const SPEEDUP = SIM_PER / COST; // 1.96
const speedAt = (a: number) => (1 - a ** 5) / ((1 - a) * COST);

// ── the strip: a made-up sentence ──
// committed, then an example check (2 kept), then the three real rounds (4, 0, 4 kept)
type Cell = {
  w: string;
  kind: 'base' | 'kept' | 'miss' | 'drop' | 'own';
  round: number;
  slot: number;
};
const ROUNDS: { guesses: string[]; keep: number; own: string }[] = [
  { guesses: ['sat', 'on', 'a', 'rug'], keep: 2, own: 'the' },
  { guesses: ['warm', 'mat', 'and', 'then'], keep: kept[0], own: 'it' },
  { guesses: ['ran', 'off', 'to', 'eat'], keep: kept[1], own: 'slept' },
  { guesses: ['all', 'day', 'in', 'the'], keep: kept[2], own: 'sun' },
];
const BASE = ['The', 'cat'];
const COMMITTED = '#c9d3e0'; // the sentence so far
// position of each committed cell in the strip
const CP = 100; // cell pitch
const CW = 90;
const CH = 64;
const SY = 340; // strip y (top of committed cells)
const GY = 236; // guess cells, above the strip
const roundStart: number[] = [];
{
  let n = BASE.length;
  for (const r of ROUNDS) {
    roundStart.push(n);
    n += r.keep + 1;
  }
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // line 0: check 4 in one pass, make 4 in four
  const check = tl.channel('check', 0);
  tl.tween(check, 1, {
    at: voice.on(0, 'checking') - 0.05,
    dur: 1.2,
    ease: ease.move,
  });
  const make = tl.channel('make', 0);
  tl.tween(make, 4, {
    at: voice.on(0, 'one by one') - 0.3,
    dur: 2.0,
    ease: ease.linear,
  });
  const gap = tl.channel('gap', 0);
  tl.tween(gap, 1, {
    at: voice.on(0, 'that gap') - 0.05,
    dur: 0.6,
    ease: ease.draw,
  });
  // the big model is on the stage from the first moment: large in the middle, then it moves up to the right
  const heroLay = tl.channel('heroLay', 0);
  tl.tween(heroLay, 1, {
    at: voice.on(0, 'checking') - 0.9,
    dur: 1.0,
    ease: ease.move,
  });
  const out0 = tl.channel('out0', 0);
  tl.tween(out0, 1, { at: voice.end(0) + 0.15, dur: 0.5, ease: ease.enter });

  // line 1: the drafter guesses four, the big model checks all four
  const cast = tl.channel('cast', 0);
  tl.tween(cast, 1, {
    at: voice.on(1, 'small') - 0.1,
    dur: 0.8,
    ease: ease.enter,
  });
  const bigIn = tl.channel('bigIn', 0);
  tl.tween(bigIn, 1, {
    at: voice.on(1, 'big model') - 0.1,
    dur: 0.7,
    ease: ease.enter,
  });
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: voice.at(1) + 0.1, dur: 0.6, ease: ease.enter });
  // each round: guesses written, one checking pass, kept/miss marked, the big model's own token, then committed
  const rounds = ROUNDS.map((_, i) => ({
    guess: tl.channel(`guess${i}`, 0),
    beam: tl.channel(`beam${i}`, 0),
    judge: tl.channel(`judge${i}`, 0),
    drop: tl.channel(`drop${i}`, 0),
    own: tl.channel(`own${i}`, 0),
    commit: tl.channel(`commit${i}`, 0),
  }));
  const R = rounds;
  // example round, explained by line 1 and 2
  tl.tween(R[0].guess, 1, {
    at: voice.on(1, 'guesses') - 0.05,
    dur: 1.2,
    ease: ease.linear,
  });
  tl.tween(R[0].beam, 1, {
    at: voice.on(1, 'checks all') - 0.05,
    dur: 0.6,
    ease: ease.move,
  });
  tl.tween(R[0].judge, 1, {
    at: voice.on(2, 'longest') - 0.1,
    dur: voice.after(2, 'agrees with') - voice.on(2, 'longest') + 0.1,
    ease: ease.linear,
  });
  tl.tween(R[0].drop, 1, {
    at: voice.on(2, 'throws') - 0.05,
    dur: 0.8,
    ease: ease.move,
  });
  tl.tween(R[0].own, 1, {
    at: voice.on(2, 'adds one') - 0.05,
    dur: 0.6,
    ease: ease.pop,
  });
  tl.tween(R[0].commit, 1, {
    at: voice.on(2, 'Watch') - 0.1,
    dur: 0.6,
    ease: ease.move,
  });
  // three real rounds
  const plan: [number, number][] = [
    [voice.on(2, 'three rounds'), 2.35],
    [voice.on(2, 'agrees seventy') - 0.05, 2.2],
    [voice.on(3, 'Per pass') - 0.15, 1.6],
  ];
  plan.forEach(([at, d], j) => {
    const r = R[j + 1];
    tl.tween(r.guess, 1, { at, dur: d * 0.25, ease: ease.linear });
    tl.tween(r.beam, 1, { at: at + d * 0.25, dur: d * 0.15, ease: ease.move });
    tl.tween(r.judge, 1, { at: at + d * 0.4, dur: d * 0.3, ease: ease.linear });
    tl.tween(r.drop, 1, { at: at + d * 0.65, dur: d * 0.2, ease: ease.move });
    tl.tween(r.own, 1, { at: at + d * 0.7, dur: d * 0.2, ease: ease.pop });
    tl.tween(r.commit, 1, { at: at + d * 0.9, dur: d * 0.2, ease: ease.move });
  });
  const scroll = tl.channel('scroll', 0);
  tl.tween(scroll, roundStart[1] - 2, {
    at: voice.on(2, 'Watch') - 0.1,
    dur: 1.0,
    ease: ease.move,
  });
  tl.tween(scroll, roundStart[3] - 4.4, {
    at: voice.on(2, 'agrees seventy') - 0.3,
    dur: 0.9,
    ease: ease.move,
  });
  tl.tween(scroll, roundStart[3] - 2.2, {
    at: voice.on(3, 'Per pass') - 0.3,
    dur: 0.6,
    ease: ease.move,
  });
  const seventy = tl.channel('seventy', 0);
  tl.tween(seventy, 1, {
    at: voice.on(2, 'seventy') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const floor = tl.channel('floor', 0);
  tl.tween(floor, 1, { at: voice.on(3, 'Per pass') - 0.15 + 1.6 * 1.1, dur: 0.5, ease: ease.enter });
  // the round caption leaves before the time bars arrive in its place
  const roundOut = tl.channel('roundOut', 0);
  tl.tween(roundOut, 1, {
    at: voice.on(3, 'slow drafter') - 0.1,
    dur: 0.3,
    ease: ease.enter,
  });
  const slow = tl.channel('slow', 0);
  tl.tween(slow, 1, {
    at: voice.on(3, 'slow drafter') + 0.15,
    dur: voice.after(3, 'slower') - voice.on(3, 'slow drafter') - 0.15,
    ease: ease.move,
  });
  const out3 = tl.channel('out3', 0);
  tl.tween(out3, 1, { at: voice.end(3) + 0.2, dur: 0.6, ease: ease.enter });
  // the slow-drafter comparison holds alone until the two strips of line 4 take the stage
  const slowOut = tl.channel('slowOut', 0);
  tl.tween(slowOut, 1, { at: voice.at(4) + 0.3, dur: 0.5, ease: ease.enter });

  // line 4: the same words, the same odds
  const twin = tl.channel('twin', 0);
  tl.tween(twin, 1, { at: voice.at(4) - 0.05, dur: 0.8, ease: ease.move });
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, {
    at: voice.on(4, 'checks every') - 0.05,
    dur: voice.after(4, 'kept token') - voice.on(4, 'checks every'),
    ease: ease.linear,
  });
  const compare = tl.channel('compare', 0);
  tl.tween(compare, 1, {
    at: voice.on(4, 'Greedy') - 0.05,
    dur: voice.on(4, 'very same') - voice.on(4, 'Greedy') + 0.2,
    ease: ease.linear,
  });
  const sameW = tl.channel('sameW', 0);
  tl.tween(sameW, 1, {
    at: voice.on(4, 'very same') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });
  // greedy is named on its word and defined on the words that define it
  const greedy = tl.channel('greedy', 0);
  tl.tween(greedy, 1, { at: voice.on(4, 'Greedy') - 0.05, dur: 0.5, ease: ease.enter });
  const greedyDef = tl.channel('greedyDef', 0);
  tl.tween(greedyDef, 1, { at: voice.on(4, 'always') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(greedy, 0, { at: voice.on(4, 'sampling') - 0.05, dur: 0.5, ease: ease.enter });
  const odds = tl.channel('odds', 0);
  tl.tween(odds, 1, {
    at: voice.on(4, 'sampling') - 0.05,
    dur: 1.0,
    ease: ease.move,
  });
  tl.tween(sameW, 0, {
    at: voice.on(4, 'sampling') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const out4 = tl.channel('out4', 0);
  // the two strips hold until the histogram takes their place
  tl.tween(out4, 1, { at: Math.max(voice.end(4) + 0.2, voice.at(5) - 0.5), dur: 0.4, ease: ease.enter });

  // line 5: 2,000 rounds
  const hist = tl.channel('hist', 0);
  tl.tween(hist, 1, {
    at: voice.on(5, 'Run') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });
  const nRounds = tl.channel('nRounds', 0);
  tl.tween(nRounds, NR, {
    at: voice.on(5, 'two thousand') - 0.05,
    dur: voice.after(5, 'each pass') - voice.on(5, 'two thousand') + 0.6,
    ease: (u: number) => u * u * 0.4 + u * 0.6,
  });
  const miss0 = tl.channel('miss0', 0);
  tl.tween(miss0, 1, {
    at: voice.on(5, 'Misses') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const sweep4 = tl.channel('sweep4', 0);
  tl.tween(sweep4, 1, {
    at: voice.on(5, 'clean sweeps') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const five = tl.channel('five', 0);
  tl.tween(five, 1, {
    at: voice.on(5, 'five tokens') - 0.05,
    dur: 0.5,
    ease: ease.pop,
  });

  // line 6: formula against simulation
  const side = tl.channel('side', 0);
  tl.tween(side, 1, { at: voice.at(6) - 0.1, dur: 1.0, ease: ease.move });
  const tower1 = tl.channel('tower1', 0);
  tl.tween(tower1, 1, {
    at: voice.on(6, 'two point seven seven') - 0.3,
    dur: voice.after(6, 'agreement') - voice.on(6, 'two point seven seven') + 0.3,
    ease: ease.linear,
  });
  const tower2 = tl.channel('tower2', 0);
  tl.tween(tower2, 1, {
    at: voice.on(6, 'two point seven four') - 0.3,
    dur: 1.0,
    ease: ease.move,
  });
  const agree = tl.channel('agree', 0);
  tl.tween(agree, 1, {
    at: voice.on(6, 'agree') - 0.05,
    dur: 0.6,
    ease: ease.draw,
  });
  const out6 = tl.channel('out6', 0);
  tl.tween(out6, 1, {
    at: voice.on(7, 'each guess') - 0.4,
    dur: 0.6,
    ease: ease.enter,
  });
  // the two towers stay beside the round's cost until the plain-decoding bar needs their place
  const towersOut = tl.channel('towersOut', 0);
  tl.tween(towersOut, 1, { at: voice.on(7, 'against') - 0.6, dur: 0.5, ease: ease.enter });

  // line 7: the cost
  const tenth = tl.channel('tenth', 0);
  tl.tween(tenth, 1, {
    at: voice.on(7, 'each guess') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });
  // the big-model step the tenth is measured against
  const stepRef = tl.channel('stepRef', 0);
  tl.tween(stepRef, 1, {
    at: voice.on(7, 'big-model') - 0.05,
    dur: 0.7,
    ease: ease.move,
  });
  const costBar = tl.channel('costBar', 0);
  tl.tween(costBar, 0.2, {
    at: voice.on(7, 'tenth') - 0.05,
    dur: 0.6,
    ease: ease.move,
  });
  tl.tween(costBar, 1, {
    at: voice.on(7, 'Four guesses') - 0.05,
    dur: voice.after(7, 'verify') - voice.on(7, 'Four guesses'),
    ease: ease.linear,
  });
  const plain = tl.channel('plain', 0);
  tl.tween(plain, 1, {
    at: voice.on(7, 'against') - 0.05,
    dur: 1.4,
    ease: ease.draw,
  });
  const x196 = tl.channel('x196', 0);
  tl.tween(x196, 1, {
    at: voice.on(7, 'just under') - 0.05,
    dur: 0.6,
    ease: ease.pop,
  });
  const out7 = tl.channel('out7', 0);
  tl.tween(out7, 1, { at: voice.end(7) + 0.2, dur: 0.6, ease: ease.enter });

  // line 8: the gauge
  const gauge = tl.channel('gauge', 0);
  tl.tween(gauge, 1, { at: voice.at(8) - 0.1, dur: 0.8, ease: ease.enter });
  const alpha = tl.channel('alpha', 0.2);
  tl.tween(alpha, 0.7, { at: voice.on(8, 'hinges') - 0.05, dur: voice.after(8, 'seventy percent') - voice.on(8, 'hinges'), ease: ease.move });
  const keptPile = tl.channel('keptPile', 0);
  tl.tween(keptPile, 1, { at: voice.on(8, 'drafter') - 0.05, dur: voice.after(8, 'speed') - voice.on(8, 'drafter'), ease: ease.linear });
  tl.tween(alpha, 0.2, {
    at: voice.on(8, 'one that') - 0.05,
    dur: 1.8,
    ease: ease.move,
  });
  const shred = tl.channel('shred', 0);
  tl.tween(shred, 1, {
    at: voice.on(8, 'pays for') - 0.05,
    dur: voice.after(8, 'story') - voice.on(8, 'pays for'),
    ease: ease.linear,
  });
  const moe = tl.channel('moe', 0);
  tl.tween(moe, 1, {
    at: voice.on(8, 'mixture models') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });
  const out8 = tl.channel('out8', 0);
  tl.tween(out8, 1, { at: voice.end(8) + 0.15, dur: 0.6, ease: ease.enter });

  // line 9: sideways, forward, then the wall
  const sideways = tl.channel('sideways', 0);
  tl.tween(sideways, 1, {
    at: voice.on(9, 'Batching') - 0.05,
    dur: 0.9,
    ease: ease.move,
  });
  const forward = tl.channel('forward', 0);
  tl.tween(forward, 1, {
    at: voice.on(9, 'speculation') - 0.05,
    dur: 0.9,
    ease: ease.move,
  });
  const wallIn = tl.channel('wallIn', 0);
  tl.tween(wallIn, 1, {
    at: voice.on(9, 'One lever') - 0.1,
    dur: 1.2,
    ease: ease.move,
  });
  const press = tl.channel('press', 0);
  tl.tween(press, 1, {
    at: voice.on(9, 'shrink') - 0.05,
    dur: 1.0,
    ease: ease.move,
  });

  return {
    tl,
    life,
    heroLay,
    towersOut,
    roundOut,
    slowOut,
    stepRef,
    check,
    make,
    gap,
    out0,
    cast,
    bigIn,
    strip,
    rounds,
    scroll,
    seventy,
    floor,
    slow,
    out3,
    twin,
    ticks,
    compare,
    sameW,
    greedy,
    greedyDef,
    odds,
    out4,
    hist,
    nRounds,
    miss0,
    sweep4,
    five,
    side,
    tower1,
    tower2,
    agree,
    out6,
    tenth,
    costBar,
    plain,
    x196,
    out7,
    gauge,
    alpha,
    keptPile,
    shred,
    moe,
    out8,
    sideways,
    forward,
    wallIn,
    press,
  };
}
const scene = buildScene();

/** a token cell with its word */
function CellBox({
  x,
  y,
  w,
  fill,
  stroke,
  text,
  textColor = '#0b0f16',
  opacity = 1,
  dashed = false,
}: {
  x: number;
  y: number;
  w: string;
  fill: string;
  stroke?: string;
  text?: string;
  textColor?: string;
  opacity?: number;
  dashed?: boolean;
}) {
  // cells scrolling off the left fade out before they reach the edge
  const edge = clamp((x - 55) / 12);
  if (opacity * edge < 0.01) return null;
  return (
    <g opacity={opacity * edge}>
      <rect x={x} y={y} width={CW} height={CH} rx={10} fill={fill} stroke={stroke} strokeWidth={stroke ? 2.5 : 0} strokeDasharray={dashed ? '6 5' : undefined} />
      <rect x={x + 4} y={y + 4} width={CW - 8} height={CH * 0.22} rx={5} fill="#fff" opacity={0.15} />
      <text x={x + CW / 2} y={y + CH / 2 + 9} textAnchor="middle" fontSize={26} fontWeight={700} fill={textColor}>
        {text ?? w}
      </text>
    </g>
  );
}

function Check({ x, y, s = 1, color = GOOD, u = 1 }: { x: number; y: number; s?: number; color?: string; u?: number }) {
  return (
    <path d={`M ${x - 8 * s} ${y} l ${6 * s} ${7 * s} l ${11 * s} ${-14 * s}`} fill="none" stroke={color} strokeWidth={4 * s} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${u} 1`} />
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const nodes: ReactNode[] = [];

  // ───────── the big model: the 14 GB wall, from the first frame until line 3 ends ─────────
  {
    const lay = smooth(s.get(scene.heroLay));
    const out3h = s.get(scene.out3);
    const heroIn = clamp((life - 0.05) / 0.9) * (1 - out3h);
    if (heroIn > 0.01) {
      const HP = lerp(30, 16, lay);
      const hs = wallSize(HP);
      const hx = lerp((1280 - wallSize(30).w) / 2, 990, lay);
      const hy = lerp(150, 84, lay);
      let lit = 0;
      scene.rounds.forEach((ch) => {
        const b = s.get(ch.beam);
        if (b > 0.01 && s.get(ch.commit) < 0.999) lit = 0.4 * (1 - s.get(ch.drop));
      });
      nodes.push(
        <g key="hero" opacity={heroIn}>
          <Wall id={ID} x={hx} y={hy} pitch={HP} appear={clamp((life - 0.05) / 0.9)} shimmer={life} lit={lit} />
          <Label x={hx + hs.w / 2} y={hy + hs.h + 56} size={30} weight={700} color={WEIGHT_HI} text="weights 14 GB" opacity={1 - span(lay, 0, 0.4)} />
          <Label x={hx - 20} y={hy + 40} size={28} anchor="end" weight={700} color={WEIGHT_HI} text={s.get(scene.bigIn) > 0.5 ? 'big model' : 'weights 14 GB'} opacity={span(lay, 0.6, 1)} />
        </g>,
      );
    }
  }

  // ───────── line 0: one pass against four ─────────
  const out0 = s.get(scene.out0);
  const check = s.get(scene.check);
  const appear0 = smooth(s.get(scene.heroLay));
  if (appear0 > 0.01 && out0 < 1) {
    const U = 170;
    const x0 = 330;
    const rows: ReactNode[] = [];
    const block = (x: number, y: number, lit: number, n: number, key: string) => {
      rows.push(
        <g key={key}>
          <rect x={x} y={y} width={U - 10} height={110} rx={10} fill="#132018" stroke={READ} strokeWidth={2} strokeOpacity={0.6} />
          <rect x={x} y={y + 96} width={(U - 10) * lit} height={14} rx={6} fill={READ} />
          {Array.from({ length: n }, (_, i) => {
            const cx = n === 1 ? x + (U - 10) / 2 : x + 40 + (i % 2) * 80;
            const cy = n === 1 ? y + 46 : y + 26 + Math.floor(i / 2) * 42;
            return <rect key={i} x={cx - 17} y={cy - 15} width={34} height={30} rx={6} fill={mix('#3a4456', INK, lit)} />;
          })}
        </g>,
      );
    };
    block(x0, 150, smooth(check), 4, 'c');
    const make = s.get(scene.make);
    for (let i = 0; i < 4; i++) {
      const u = clamp(make - i);
      if (u <= 0) continue;
      block(x0 + i * U, 330, smooth(u), 1, `m${i}`);
    }
    const gap = s.get(scene.gap);
    nodes.push(
      <g key="l0" opacity={(1 - out0) * smooth(appear0)}>
        {rows}
        <Label x={x0 - 24} y={200} size={30} anchor="end" weight={700} text="check 4 tokens" opacity={clamp(check * 3)} />
        <Label x={x0 - 24} y={236} size={30} anchor="end" weight={700} color={READ} text="1 pass" opacity={clamp(check * 3)} />
        <Label x={x0 - 24} y={380} size={30} anchor="end" weight={700} text="make 4 tokens" opacity={clamp(make)} />
        <Label x={x0 - 24} y={416} size={30} anchor="end" weight={700} color={READ} text="4 passes" opacity={clamp(make)} />
        {gap > 0.01 && (
          <g opacity={gap}>
            <path d={`M ${x0 + U} ${300} v -12 H ${x0 + 4 * U - 10} v 12`} fill="none" stroke={INK} strokeWidth={2.5} pathLength={1} strokeDasharray={`${gap} 1`} />
            <Label x={x0 + 2.5 * U} y={276} size={30} weight={800} text="the gap" />
          </g>
        )}
        <Label x={x0 + 4 * U - 10} y={480} size={24} anchor="end" weight={500} color={DIM} text="time →" />
      </g>,
    );
  }

  // ───────── lines 1–3: drafter, big model, the strip ─────────
  const out3 = s.get(scene.out3);
  const stripU = s.get(scene.strip) * (1 - out3);
  if (stripU > 0.01) {
    const castU = s.get(scene.cast);
    const bigU = s.get(scene.bigIn);
    const DR = { x: 70, y: 100, p: 18 };
    const BG_ = { x: 990, y: 84, p: 16 };
    const bw = wallSize(BG_.p);
    const scroll = s.get(scene.scroll);
    const X0 = 140 - scroll * CP;
    const cellX = (i: number) => X0 + i * CP;
    const parts: ReactNode[] = [];
    // committed base
    BASE.forEach((w, i) => parts.push(<CellBox key={`b${i}`} x={cellX(i)} y={SY} w={w} fill={COMMITTED} />));
    let beamOn = 0;
    let beamRound = -1;
    ROUNDS.forEach((rd, ri) => {
      const ch = scene.rounds[ri];
      const g = s.get(ch.guess);
      if (g <= 0) return;
      const beam = s.get(ch.beam);
      const judge = s.get(ch.judge);
      const drop = s.get(ch.drop);
      const own = s.get(ch.own);
      const commit = smooth(s.get(ch.commit));
      const st = roundStart[ri];
      if (beam > 0.01 && commit < 1) {
        beamOn = beam;
        beamRound = ri;
      }
      rd.guesses.forEach((w, k) => {
        const a = clamp(g * 4 - k);
        if (a <= 0) return;
        const judged = judge * 4 > k + 0.5 || (judge >= 0.999 && k <= rd.keep);
        const isKept = k < rd.keep;
        const isMiss = k === rd.keep;
        const isAfter = k > rd.keep;
        // checking runs left to right and stops at the first miss
        const shown = judged && k <= rd.keep;
        let fill = '#16241d';
        let stroke = DRAFT;
        let tc = DRAFT;
        if (shown && isKept) {
          fill = mix(GOOD, COMMITTED, commit);
          stroke = mix(GOOD, COMMITTED, commit);
          tc = '#062016';
        }
        if (shown && isMiss) {
          fill = '#3a1620';
          stroke = BAD;
          tc = BAD;
        }
        const x = cellX(st + k);
        let y = lerp(GY - 30, GY, smooth(a));
        let op = a;
        if (isKept) y = lerp(y, SY, commit);
        if (isMiss || isAfter) {
          y += smooth(drop) * 90;
          op *= 1 - smooth(drop);
        }
        parts.push(<CellBox key={`g${ri}-${k}`} x={x} y={y} w={w} fill={fill} stroke={stroke} textColor={tc} opacity={op} dashed={!shown} />);
        if (isKept && shown && commit < 1)
          parts.push(
            <g key={`ck${ri}-${k}`} opacity={1 - commit}>
              <Check x={x + CW - 14} y={y - 8} s={0.9} />
            </g>,
          );
      });
      if (own > 0.01) {
        const x = cellX(st + rd.keep);
        const y = lerp(GY, SY, commit);
        parts.push(<CellBox key={`own${ri}`} x={x} y={lerp(y - 40, y, smooth(own))} w={rd.own} fill={mix(WEIGHT_HI, COMMITTED, commit)} textColor="#0b1628" opacity={clamp(own * 2)} />);
        // the bonus token, named while it is new (the real rounds count it in their caption)
        if (ri === 0) parts.push(<Label key={`pl${ri}`} x={x + CW / 2} y={y - 16} size={24} weight={800} color={WEIGHT_HI} text="+1 its own" opacity={clamp(own * 2) * (1 - commit)} />);
      }
      // the example round names what verification did
      if (ri === 0 && commit < 1) {
        const tk = span(judge, 0.3, 0.6) * (1 - commit);
        parts.push(<Label key="tkept" x={cellX(st) + (rd.keep * CP - (CP - CW)) / 2} y={GY - 30} size={24} weight={800} color={GOOD} text="kept" opacity={tk} />);
        parts.push(
          <Label
            key="tdrop"
            x={cellX(st + rd.keep + 1) + ((3 - rd.keep) * CP - (CP - CW)) / 2}
            y={GY + CH + 112}
            size={24}
            weight={800}
            color={BAD}
            text="thrown away"
            opacity={Math.sin(Math.PI * clamp(drop * 1.2)) * (1 - commit)}
          />,
        );
      }
    });
    // the checking beam: one pass from the big model over all four guesses
    if (beamRound >= 0) {
      const u = beamOn;
      const rd = scene.rounds[beamRound];
      const fade = 1 - s.get(rd.drop);
      const st = roundStart[beamRound];
      const x1 = cellX(st) - 8;
      const x2 = cellX(st + 3) + CW + 8;
      parts.push(
        <g key="beam" opacity={clamp(u * 3) * fade}>
          <polygon points={`${BG_.x + bw.w * 0.3},${BG_.y + bw.h + 10} ${BG_.x + bw.w * 0.7},${BG_.y + bw.h + 10} ${x2},${GY - 14} ${x1},${GY - 14}`} fill={READ} opacity={0.12} />
          <rect x={x1} y={GY - 22} width={(x2 - x1) * smooth(u)} height={8} rx={4} fill={READ} />
        </g>,
      );
    }
    nodes.push(
      <g key="strip" opacity={stripU}>
        {parts}
      </g>,
    );
    // the drafter and the big model
    nodes.push(
      <g key="cast" opacity={1 - out3}>
        {castU > 0.01 && (
          <g opacity={castU}>
            <Wall id={ID} x={DR.x} y={DR.y} pitch={DR.p} cols={7} rows={4} base="#5f9a6a" hi={DRAFT} shimmer={life} lit={s.get(scene.rounds[0].guess) > 0 && s.get(scene.rounds[0].guess) < 1 ? 0.5 : 0} />
            <Label x={DR.x + 140} y={DR.y + 30} size={28} anchor="start" weight={700} color={DRAFT} text="drafter" />
            <Label x={DR.x + 140} y={DR.y + 62} size={24} anchor="start" weight={500} color={DIM} text="small and cheap" opacity={1 - clamp(s.get(scene.rounds[1].guess) * 3)} />
          </g>
        )}
        {bigU > 0.01 && (
          <g opacity={bigU}>
            <Label
              x={BG_.x - 20}
              y={BG_.y + 72}
              size={24}
              anchor="end"
              weight={500}
              color={DIM}
              text={s.get(scene.rounds[0].judge) > 0 ? 'checks all 4 at once' : 'checks all 4 at once'}
              opacity={s.get(scene.rounds[0].beam) * (1 - clamp(s.get(scene.rounds[1].guess) * 3))}
            />
          </g>
        )}
        <g opacity={clamp(s.get(scene.rounds[0].guess) * 3) * (1 - clamp(s.get(scene.rounds[1].guess) * 5))}>
          <Label x={640} y={SY + CH + 60} size={28} weight={700}>
            an example round
            {s.get(scene.rounds[0].own) > 0.5 && <tspan fill={INK}>: 2 kept + 1 = 3 tokens</tspan>}
          </Label>
          <Label x={640} y={SY + CH + 98} size={22} weight={500} color={DIM} text="made-up words" />
        </g>
      </g>,
    );
    // round counter and the 70% note
    const r1 = s.get(scene.rounds[1].guess);
    const r2 = s.get(scene.rounds[2].guess);
    const r3 = s.get(scene.rounds[3].guess);
    const roundNo = r3 > 0 ? 3 : r2 > 0 ? 2 : r1 > 0 ? 1 : 0;
    if (roundNo > 0) {
      const rk = ROUNDS[roundNo].keep;
      const counted = s.get(scene.rounds[roundNo].own) > 0.5;
      nodes.push(
        <g key="round" opacity={(1 - out3) * (1 - s.get(scene.roundOut))}>
          <Label x={640} y={SY + CH + 60} size={28} weight={700} opacity={1 - s.get(scene.floor)}>
            round {roundNo} of 3{counted && <tspan fill={rk === 4 ? GOOD : rk === 0 ? BAD : INK}>{`: ${rk} kept + 1 = ${rk + 1} ${rk === 0 ? 'token' : 'tokens'}`}</tspan>}
          </Label>
          <Label x={640} y={SY + CH + 98} size={24} weight={600} color={DRAFT} text="simulated: each guess agrees 70% of the time, independently" opacity={s.get(scene.seventy)} />
        </g>,
      );
    }
    // per pass: a floor at one token; tallies of the last two rounds
    const floor = s.get(scene.floor);
    if (floor > 0.01) {
      const t2 = roundStart[2];
      const t3 = roundStart[3];
      nodes.push(
        <g key="tally" opacity={floor * (1 - out3)}>
          <Label x={cellX(t2) + CW / 2} y={SY - 22} size={24} weight={700} color={BAD}>
            miss: 1 token, 1 pass
          </Label>
          <Label x={cellX(t3) + 2 * CP + CW / 2} y={SY - 22} size={24} weight={700} color={GOOD}>
            full: 5 tokens, 1 pass
          </Label>
        </g>,
      );
    }
  }
  // slow drafter: time per token, an example
  const slow = s.get(scene.slow) * (1 - s.get(scene.slowOut));
  if (slow > 0.01) {
    const U = 150; // one big-model step
    const y = 500;
    const slowCost = ((0.5 * 4 + 1) * (1 - 0.2)) / (1 - 0.2 ** 5); // 2.4
    nodes.push(
      <g key="slow" opacity={slow}>
        <Label x={300} y={y - 64} size={22} anchor="end" weight={500} color={DIM} text="time per token" />
        <rect x={320} y={y - 88} width={U} height={26} rx={5} fill="#7d8aa0" />
        <Label x={320 + U + 14} y={y - 67} size={24} anchor="start" weight={700} text="plain decoding" />
        <rect x={320} y={y - 50} width={U * slowCost * smooth(slow)} height={26} rx={5} fill={BAD} />
        <Label x={320 + U * slowCost * smooth(slow) + 14} y={y - 29} size={24} anchor="start" weight={700} color={BAD} text="slow drafter: 2.4× the time" opacity={span(slow, 0.6, 1)} />
        <Label x={320} y={y + 10} size={22} anchor="start" weight={500} color={DIM} text="an example: a guess costs 0.5 step, agreement 0.2" />
      </g>,
    );
  }

  // ───────── line 4: the same words, the same odds ─────────
  const twin = s.get(scene.twin) * (1 - s.get(scene.out4));
  if (twin > 0.01) {
    const words = ['all', 'day', 'in', 'the', 'sun'];
    const from = ['kept', 'kept', 'kept', 'kept', 'own'];
    const x0 = 330;
    const ya = 150;
    const yb = 290;
    const K = 1.35; // the two strips, drawn larger about their top-left corner
    const ybS = ya + K * (yb - ya); // where row b sits on the stage
    const ticks = s.get(scene.ticks);
    const parts: ReactNode[] = [];
    const cmp = s.get(scene.compare);
    words.forEach((w, i) => {
      const x = x0 + i * CP;
      const hl = Math.sin(Math.PI * clamp(cmp * 6 - i * 1.0));
      if (hl > 0.01) parts.push(<rect key={`h${i}`} x={x - 6} y={ya - 6} width={CW + 12} height={yb - ya + CH + 12} rx={14} fill="none" stroke={INK} strokeWidth={2.5} opacity={hl} />);
      parts.push(<CellBox key={`a${i}`} x={x} y={ya} w={w} fill={WEIGHT_HI} textColor="#0b1628" />);
      parts.push(<CellBox key={`b${i}`} x={x} y={lerp(SY, yb, smooth(twin))} w={w} fill={from[i] === 'kept' ? GOOD : WEIGHT_HI} textColor={from[i] === 'kept' ? '#062016' : '#0b1628'} />);
      if (from[i] === 'kept') {
        const u = clamp(ticks * 5 - i * 1.2);
        if (u > 0) parts.push(<Check key={`t${i}`} x={x + CW - 14} y={yb - 10} s={0.9} color={INK} u={u} />);
      }
    });
    const sameW = s.get(scene.sameW);
    const odds = smooth(s.get(scene.odds));
    const probs = [
      ['sun', 0.6],
      ['shade', 0.25],
      ['rain', 0.15],
    ] as const;
    const chart = (y: number, key: string, named: boolean) =>
      probs.map(([w, p], i) => (
        <g key={`${key}${i}`} opacity={odds}>
          <rect x={1030 + i * 66} y={y + 60 - p * 90 * odds} width={34} height={p * 90 * odds} rx={3} fill={WEIGHT_HI} />
          {named && (
            <text x={1047 + i * 66} y={y + 84} textAnchor="middle" fontSize={20} fontWeight={600} fill={DIM}>
              {w}
            </text>
          )}
        </g>
      ));
    nodes.push(
      <g key="twin" opacity={twin}>
        <g transform={`translate(${x0 * (1 - K)} ${ya * (1 - K)}) scale(${K})`}>{parts}</g>
        <Label x={x0 - 24} y={ya + (K * CH) / 2 + 9} size={26} anchor="end" weight={700} color={WEIGHT_HI} text="big model alone" />
        <Label x={x0 - 24} y={ybS + (K * CH) / 2 + 9} size={26} anchor="end" weight={700} text="with the drafter" />
        {sameW > 0.01 && (
          <g opacity={sameW}>
            <text x={x0 + K * (2 * CP + CW / 2)} y={(ya + K * CH + ybS) / 2 + 16} textAnchor="middle" fontSize={48} fontWeight={800} fill={GOOD}>
              =
            </text>
          </g>
        )}
        <Label x={x0 + K * (2 * CP + CW / 2)} y={ybS + K * CH + 48} size={30} weight={700} opacity={s.get(scene.greedy)}>
          greedy<tspan opacity={sameW}>: the same words</tspan>
        </Label>
        <Label x={x0 + K * (2 * CP + CW / 2)} y={ybS + K * CH + 82} size={22} weight={500} color={DIM} text="always the likeliest word" opacity={s.get(scene.greedy) * s.get(scene.greedyDef)} />
        {chart(ya + K * CH - 60, 'ca', false)}
        {chart(ybS + K * CH - 60, 'cb', true)}
        <Label x={1085} y={ybS + K * CH + 58} size={26} weight={700} text="sampling: the same odds" opacity={odds} />
        <Label x={1085} y={ybS + K * CH + 86} size={20} weight={500} color={DIM} text="example numbers, made up" opacity={odds} />
      </g>,
    );
  }

  // ───────── lines 5–6: 2,000 rounds; formula against simulation ─────────
  const hist = s.get(scene.hist) * (1 - s.get(scene.out6));
  if (hist > 0.01) {
    const n = Math.floor(s.get(scene.nRounds));
    const counts = prefix[n];
    const side = smooth(s.get(scene.side));
    const k = lerp(1, 0.62, side);
    const ox = lerp(0, -170, side);
    const oy = lerp(0, 60, side);
    const base = 440;
    const H = 260;
    const bars: ReactNode[] = [];
    const miss0 = s.get(scene.miss0);
    const sweep4 = s.get(scene.sweep4);
    for (let i = 0; i < 5; i++) {
      const h = (counts[i] / HIST[0]) * H;
      const x = 330 + i * 130;
      const hl = i === 0 ? miss0 : i === 4 ? sweep4 : 0;
      const dimmed = (miss0 > 0 || sweep4 > 0) && hl === 0 ? 0.45 : 1;
      bars.push(
        <g key={i} opacity={dimmed}>
          <rect x={x} y={base - h} width={96} height={h} rx={5} fill={i === 0 ? mix(DRAFT, BAD, miss0) : i === 4 ? mix(DRAFT, GOOD, sweep4) : DRAFT} />
          <text x={x + 48} y={base + 36} textAnchor="middle" fontSize={32} fontWeight={700} fill={INK}>
            {i}
          </text>
          {hl > 0.01 && side < 0.99 && (
            <text x={x + 48} y={base - h - 12} textAnchor="middle" fontSize={34} fontWeight={800} fill={INK} opacity={hl * (1 - side)}>
              {counts[i]}
            </text>
          )}
        </g>,
      );
    }
    // a few rounds visibly falling into their bars
    const falling: ReactNode[] = [];
    if (n > 0 && n < NR) {
      for (let j = 0; j < 12; j++) {
        const r = Math.max(0, n - j * 7);
        const kk = kept[r];
        const f = (j * 7) / 84;
        falling.push(<rect key={`f${j}`} x={330 + kk * 130 + 38} y={lerp(110, base - (counts[kk] / HIST[0]) * H - 20, f)} width={20} height={14} rx={3} fill={DRAFT} opacity={1 - f} />);
      }
    }
    const five = s.get(scene.five);
    nodes.push(
      <g key="hist" opacity={hist} transform={`translate(${ox + 330 * (1 - k)} ${oy + base * (1 - k)}) scale(${k})`}>
        {bars}
        {falling}
        <line x1={310} x2={330 + 4 * 130 + 116} y1={base} y2={base} stroke={DIM} strokeOpacity={0.6} strokeWidth={2} />
      </g>,
    );
    nodes.push(
      <g key="histNames" opacity={hist * (1 - side)}>
        <Label x={330} y={120} size={30} anchor="start" weight={700}>
          {n.toLocaleString('en-US')}{' '}
          <tspan fill={DIM} fontWeight={500} fontSize={26}>
            simulated rounds
          </tspan>
        </Label>
        <Label x={330 - 20} y={base + 32} size={22} anchor="end" weight={500} color={DIM} text="guesses kept:" />
        <Label x={330 + 4 * 130 + 48} y={base - H - 50} size={26} weight={700} color={GOOD} text="4 kept + 1 = 5 tokens, 1 pass" opacity={five} />
      </g>,
    );
  }
  const tower1 = s.get(scene.tower1) * (1 - s.get(scene.towersOut));
  if (tower1 > 0.01) {
    const base = 470;
    const PX = 100; // px per token
    const parts: ReactNode[] = [];
    let acc = 0;
    TERMS.forEach((t, i) => {
      const u = clamp(tower1 * 5 - i);
      if (u <= 0) return;
      const h = t * PX * smooth(u);
      parts.push(<rect key={`t${i}`} x={720} y={base - acc - h} width={110} height={Math.max(0, h - 2)} rx={3} fill={mix(DRAFT, GOOD, i / 4)} />);
      parts.push(
        <text key={`l${i}`} x={706} y={base - acc - h / 2 + 7} textAnchor="end" fontSize={20} fontWeight={600} fill={DIM} opacity={u}>
          {i === 0 ? '1' : `+ ${t}`}
        </text>,
      );
      acc += h;
    });
    const t2 = s.get(scene.tower2);
    const h2 = SIM_PER * PX * smooth(t2);
    const agree = s.get(scene.agree);
    nodes.push(
      <g key="towers" transform="translate(60 0)">
        {parts}
        <Label x={775} y={base - FORMULA * PX - 52} size={26} weight={600} color={DIM} text="formula" opacity={span(tower1, 0.8, 1)} />
        <Label x={775} y={base - FORMULA * PX - 16} size={40} weight={800} color={GOOD} text="2.773" opacity={span(tower1, 0.8, 1)} />
        {t2 > 0.01 && (
          <g opacity={clamp(t2 * 3)}>
            <rect x={960} y={base - h2} width={110} height={h2} rx={3} fill={DRAFT} />
            <Label x={1015} y={base - SIM_PER * PX - 52} size={26} weight={600} color={DIM} text="simulation" opacity={span(t2, 0.6, 1)} />
            <Label x={1015} y={base - SIM_PER * PX - 16} size={40} weight={800} color={DRAFT} text="2.737" opacity={span(t2, 0.6, 1)} />
          </g>
        )}
        <line x1={690} x2={1100} y1={base} y2={base} stroke={DIM} strokeOpacity={0.6} strokeWidth={2} />
        <Label x={895} y={base + 34} size={24} weight={600} color={DIM} text="tokens per pass" />
        {agree > 0.01 && (
          <g opacity={agree}>
            <line x1={830} x2={960} y1={base - FORMULA * PX} y2={base - SIM_PER * PX} stroke={INK} strokeWidth={2} strokeDasharray="5 5" />
            <Label x={895} y={base - FORMULA * PX - 100} size={28} weight={700} text="within 2%" />
          </g>
        )}
      </g>,
    );
  }

  // ───────── line 7: the cost of a round ─────────
  const out7 = s.get(scene.out7);
  const tenth = s.get(scene.tenth) * (1 - out7);
  if (tenth > 0.01) {
    const U = 380; // px per big-model step
    const x0 = 110;
    const cb = s.get(scene.costBar);
    const pl = s.get(scene.plain);
    const parts: ReactNode[] = [];
    for (let i = 0; i < 4; i++) {
      const u = clamp(cb * 5 - i);
      if (u <= 0) continue;
      parts.push(<rect key={`d${i}`} x={x0 + i * 0.1 * U} y={222} width={Math.max(0, 0.1 * U * smooth(u) - 3)} height={84} rx={4} fill={DRAFT} />);
    }
    const ref = s.get(scene.stepRef);
    const vu = Math.max(clamp(cb * 5 - 4), ref);
    if (vu > 0) parts.push(<rect key="v" x={x0 + 0.4 * U} y={222} width={Math.max(0, U * smooth(vu) - 3)} height={84} rx={4} fill={WEIGHT_HI} />);
    nodes.push(
      <g key="cost" opacity={tenth}>
        <Label x={x0} y={206} size={28} anchor="start" weight={700} opacity={tenth}>
          one round: <tspan fill={DRAFT}>4 × 0.1</tspan> + <tspan fill={WEIGHT_HI}>1</tspan> = 1.4 steps
        </Label>
        {parts}
        <Label x={x0 + 0.2 * U} y={336} size={22} weight={600} color={DRAFT} text="4 guesses" opacity={clamp(cb * 3)} />
        <Label x={x0 + 0.9 * U} y={336} size={22} weight={600} color={WEIGHT_HI} text={cb > 0.9 ? '1 verify' : '1 big-model step'} opacity={vu} />
        <Label x={x0 + COST * U + 16} y={274} size={26} anchor="start" weight={700} color={GOOD} text="→ 2.74 tokens" opacity={pl} />
        {pl > 0.01 && (
          <g>
            <Label x={x0} y={400} size={28} anchor="start" weight={700} color={DIM} text="plain decoding: 1 step per token" />
            <rect x={x0} y={414} width={SIM_PER * U * smooth(pl)} height={84} rx={4} fill="#7d8aa0" />
            {[1, 2].map((i) => (
              <line key={i} x1={x0 + i * U} x2={x0 + i * U} y1={414} y2={498} stroke="#0b0f16" strokeWidth={3} opacity={pl * (SIM_PER * smooth(pl) > i ? 1 : 0)} />
            ))}
            <Label x={x0 + SIM_PER * U * smooth(pl) - 12} y={465} size={24} anchor="end" weight={800} color="#0b0f16" halo={false} text="2.74 steps" opacity={span(pl, 0.7, 1)} />
          </g>
        )}
        <Label x={x0 + 0.05 * U} y={176} size={20} anchor="start" weight={500} color={DIM} text="0.1 per guess is assumed" opacity={tenth} />
        {s.get(scene.x196) > 0.01 && (
          <g opacity={s.get(scene.x196)}>
            <Label x={1090} y={276} size={96} weight={800} color={GOOD} text="1.96×" />
            <Label x={1090} y={314} size={24} weight={600} color={DIM} text="2.74 ÷ 1.4" />
          </g>
        )}
      </g>,
    );
  }

  // ───────── line 8: everything hinges on agreement ─────────
  const gauge = s.get(scene.gauge) * (1 - s.get(scene.out8));
  if (gauge > 0.01) {
    const a = s.get(scene.alpha);
    const sp = speedAt(a);
    const cx = 640;
    const cy = 430;
    const R = 220;
    const ang = (v: number) => Math.PI * (1 - clamp(v / 3));
    const pt = (v: number, r: number) => [cx + Math.cos(ang(v)) * r, cy - Math.sin(ang(v)) * r] as const;
    const arc = (v0: number, v1: number, r: number) => {
      const [x0, y0] = pt(v0, r);
      const [x1, y1] = pt(v1, r);
      return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`;
    };
    const [nx, ny] = pt(sp, R - 30);
    const col = sp < 1 ? BAD : GOOD;
    const shred = s.get(scene.shred);
    const pile: ReactNode[] = [];
    const np = Math.round(shred * 24 * clamp((0.7 - a) / 0.5 + 0.3));
    const nk = Math.round(s.get(scene.keptPile) * 24);
    // the kept guesses belong to the good drafter: they leave as the needle drops to the rambler
    const keptVis = clamp((a - 0.25) / 0.4);
    for (let i = 0; i < nk; i++) pile.push(<rect key={`k${i}`} x={130 + (i % 6) * 34} y={420 - Math.floor(i / 6) * 30} width={28} height={24} rx={5} fill={GOOD} opacity={keptVis} />);
    for (let i = 0; i < np; i++) pile.push(<rect key={i} x={950 + (i % 6) * 34} y={420 - Math.floor(i / 6) * 30} width={28} height={24} rx={5} fill="#3a1620" stroke={BAD} strokeWidth={2} />);
    nodes.push(
      <g key="gauge" opacity={gauge}>
        <path d={arc(0, 1, R)} fill="none" stroke={BAD} strokeOpacity={0.5} strokeWidth={26} />
        <path d={arc(1, 3, R)} fill="none" stroke={GOOD} strokeOpacity={0.35} strokeWidth={26} />
        {[0, 1, 2, 3].map((v) => {
          const [tx, ty] = pt(v, R + 38);
          return (
            <text key={v} x={tx} y={ty + 8} textAnchor="middle" fontSize={24} fontWeight={700} fill={v === 1 ? INK : DIM}>
              {v}×
            </text>
          );
        })}
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={col} strokeWidth={7} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={14} fill={col} />
        <Label x={cx} y={150} size={80} weight={800} color={col} text={`${sp.toFixed(2)}×`} />
        <Label x={cx} y={186} size={24} weight={600} color={DIM} text={sp < 1 ? 'slower than plain' : 'expected speed-up'} />
        <Label x={cx} y={cy + 52} size={30} weight={700}>
          agreement <tspan fill={col}>{a.toFixed(1)}</tspan>
        </Label>
        <Label x={cx} y={cy + 86} size={22} weight={500} color={DIM} text="a guess costs 0.1 step" />
        {pile}
        <Label x={1035} y={474} size={22} weight={600} color={BAD} text="shredded guesses" opacity={clamp(np / 4)} />
        <Label x={215} y={474} size={22} weight={600} color={GOOD} text="kept guesses" opacity={clamp(nk / 4) * keptVis} />
        <Label x={1200} y={90} size={22} anchor="end" weight={600} color={DIM} opacity={s.get(scene.moe)}>
          mixture models: <tspan fill={INK}>another book</tspan>
        </Label>
      </g>,
    );
  }

  // ───────── line 9: sideways, forward, then the wall ─────────
  const sideways = s.get(scene.sideways);
  if (sideways > 0.01) {
    const wallIn = s.get(scene.wallIn);
    const press = s.get(scene.press);
    const fade = 1 - smooth(wallIn);
    const lanes: ReactNode[] = [];
    for (let i = 0; i < 8; i++) {
      const lw = (480 - ((i * 37) % 90)) * smooth(clamp(sideways * 1.6 - i * 0.08));
      lanes.push(<rect key={i} x={120 + ((i * 37) % 90)} y={120 + i * 40} width={Math.max(0, lw)} height={30} rx={6} fill={`hsl(${30 + ((i * 7) % 24) * 13} 66% 64%)`} />);
    }
    const fw = s.get(scene.forward);
    const strip: ReactNode[] = [];
    for (let i = 0; i < 5; i++) strip.push(<rect key={i} x={700 + i * 104} y={230} width={92} height={74} rx={10} fill={i < 4 ? GOOD : WEIGHT_HI} opacity={clamp(fw * 5 - i)} />);
    const W = { x: 433, y: 150, p: 30 };
    const ws = wallSize(W.p);
    nodes.push(
      <g key="l9">
        <g opacity={fade}>
          {lanes}
          <line x1={88} x2={88} y1={120} y2={120 + 300 * smooth(sideways)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <polygon points={`78,${120 + 300 * smooth(sideways)} 98,${120 + 300 * smooth(sideways)} 88,${136 + 300 * smooth(sideways)}`} fill={INK} />
          <Label x={360} y={490} size={32} weight={700} text="batching: sideways" />
        </g>
        {fw > 0.01 && (
          <g opacity={fade}>
            {strip}
            <line x1={700} x2={700 + 500 * smooth(fw)} y1={336} y2={336} stroke={INK} strokeWidth={4} strokeLinecap="round" />
            <polygon points={`${700 + 500 * smooth(fw)},326 ${716 + 500 * smooth(fw)},336 ${700 + 500 * smooth(fw)},346`} fill={INK} />
            <Label x={950} y={400} size={32} weight={700} text="speculation: forward" />
          </g>
        )}
        {wallIn > 0.01 && (
          <g opacity={smooth(wallIn)}>
            <Wall id={ID} x={W.x} y={W.y + (1 - smooth(wallIn)) * 60} pitch={W.p} shimmer={life} />
            <Label x={W.x - 24} y={W.y + ws.h / 2 - 6} size={30} anchor="end" weight={700} text="weights" />
            <Label x={W.x - 24} y={W.y + ws.h / 2 + 32} size={34} anchor="end" weight={800} color={WEIGHT_HI} text="14 GB" />
            {press > 0.01 && (
              <g opacity={press}>
                <rect x={W.x + 60} y={W.y - 20 - 50 * (1 - smooth(press))} width={ws.w - 120} height={12} rx={6} fill={INK} />
                {[0.3, 0.5, 0.7].map((f) => (
                  <polygon key={f} points={`${W.x + ws.w * f - 14},${W.y - 60} ${W.x + ws.w * f + 14},${W.y - 60} ${W.x + ws.w * f},${W.y - 30}`} fill={INK} opacity={0.85} />
                ))}
                <Label x={W.x + ws.w / 2} y={W.y + ws.h + 62} size={32} weight={700} text="next: smaller weights" />
              </g>
            )}
          </g>
        )}
      </g>,
    );
  }

  return (
    <g>
      <defs>
        <WallDefs id={ID} />
      </defs>
      {nodes}
    </g>
  );
}

export const vizScene = () => scene;

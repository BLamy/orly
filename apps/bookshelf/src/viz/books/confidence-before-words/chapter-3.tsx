// Confidence Before Words, chapter 3: one scoreboard that keeps changing what it measures (F1, single clues, 100-dot
// grids of catches and false alarms, cost), then the 72 training examples and the 360M model, the benchmarks' blanks,
// the limits pinned to the routing rail, and what is still to be shown.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER, Backdrop, CHIP_Y, CastDefs, DIM, EmptySlot, GOLD, GREEN, INK, Label, MINT, Marker, Padlock, PINK,
  QUESTION, QuestionPill, RAIL, RED, ROUTES, RouteChip, SILVER, SKY, SLATE, THRESHOLDS, Tick, Track, VIOLET, clamp01,
  lerp, life, pr, stag, trackPt,
} from './cast';
import type { Band, TrackGeom } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'confidence-before-words-3';
const on = voice.on;

const T = {
  F: on(0, 'F'),
  from: on(0, 'from'),
  six: on(0, 'six'),
  eight: on(0, 'eight'),
  combined: on(0, 'combined'),
  l1: voice.at(1),
  all: on(1, 'all'),
  each: on(1, 'each'),
  semantic: on(1, 'Semantic'),
  strongest: on(1, 'strongest'),
  l2: voice.at(2),
  caught: on(2, 'caught'),
  n74: on(2, '74'),
  every: on(2, 'every'),
  so: on(2, 'so'),
  oneIn: on(2, 'one'),
  it: on(2, 'It'),
  wrongly: on(2, 'wrongly'),
  n9: on(2, '9'),
  correct: on(2, 'correct'),
  l3: voice.at(3),
  cost: on(3, 'cost'),
  named: on(3, 'named'),
  onePt: on(3, 'one'),
  two: on(3, 'two'),
  always: on(3, 'always'),
  l4: voice.at(4),
  fortyThree: on(4, 'forty-three'),
  sixty: on(4, 'sixty'),
  l5: voice.at(5),
  model360: on(5, 'three-hundred-sixty-million-parameter'),
  training: on(5, 'confidence-training'),
  seventyTwo: on(5, 'seventy-two'),
  l6: voice.at(6),
  names: on(6, 'names'),
  not: on(6, 'not'),
  qa: on(6, 'question-answering'),
  sizes: on(6, 'sizes'),
  perBench: on(6, 'per-benchmark'),
  uncertainty: on(6, 'uncertainty'),
  l7: voice.at(7),
  bias: on(7, 'Reference-model'),
  fixed: on(7, 'fixed'),
  transfer: on(7, 'transfer'),
  confidence: on(7, 'Confidence'),
  where: on(7, 'where'),
  l8: voice.at(8),
  useful: on(8, 'useful'),
  inspect: on(8, 'inspect'),
  spend: on(8, 'spend'),
  evidence: on(8, 'evidence'),
  reliability: on(8, 'reliability'),
};
const END2 = voice.end(2) + 1.0;
const END4 = voice.end(4) + 0.5;
const END5 = voice.end(5) + 0.4;
const END6 = voice.end(6) + 0.4;
const END7 = voice.end(7) + 0.4;

// ── the scoreboard ───────────────────────────────────────────────────────
const BASE_Y = 450;
const F1_UNIT = 330;
const BAR_W = 140;
const GREY = '#94a3b8';
const fy = (v: number) => BASE_Y - v * F1_UNIT;
// F1 bars: where each stands in line 0 and line 1
const F1 = {
  base: { v: 0.61, x: 420 },
  ours: { v: 0.82, x0: 860, x1: 970 },
  clues: [
    { v: 0.76, x: 250, name: 'alignment only', color: SKY },
    { v: 0.69, x: 490, name: 'convergence only', color: PINK },
    { v: 0.72, x: 730, name: 'learned only', color: MINT },
  ],
};
// cost bars (line 3)
const COST_UNIT = 70;
const cy = (v: number) => BASE_Y - v * COST_UNIT;
const COST = [
  { name: 'Baseline', v: 1.0, x: 260, color: GREY, at: 0 },
  { name: 'Our method', v: 1.6, x: 520, color: GOLD, at: 0 },
  { name: 'RAG (always)', v: 2.8, x: 780, color: AMBER, at: 0 },
  { name: 'SelfCheckGPT', v: 4.2, x: 1040, color: SLATE, at: 0 },
];
// two 10 by 10 grids (line 2)
const CELL = 25;
const GRID = [
  { x0: 400 - 4.5 * CELL, y0: 150 },
  { x0: 880 - 4.5 * CELL, y0: 150 },
];
const cell = (k: number): [number, number] => {
  const g = GRID[k < 100 ? 0 : 1];
  const i = k % 100;
  return [g.x0 + (i % 10) * CELL, g.y0 + Math.floor(i / 10) * CELL];
};
// where each dot starts: inside one of line 1's four bars
const rand = mulberry32(31);
const DOT_START: [number, number][] = Array.from({ length: 200 }, (_, k) => {
  // the first hundred come out of the bars; the second hundred drop in from above
  if (k >= 100) return [880 + (rand() - 0.5) * 360, -20 + rand() * 60];
  const b = k % 4;
  const x = b < 3 ? F1.clues[b].x : F1.ours.x1;
  const v = b < 3 ? F1.clues[b].v : F1.ours.v;
  return [x + (rand() - 0.5) * (BAR_W - 20), BASE_Y - rand() * v * F1_UNIT];
});
const DOT_DELAY: number[] = Array.from({ length: 200 }, () => rand());
// 72 training examples (line 5): 33 high, 27 low, 12 medium
const GROUPS = [
  { n: 33, name: '33 high', color: GREEN, x: 170 },
  { n: 27, name: '27 low', color: RED, x: 360 },
  { n: 12, name: '12 medium', color: AMBER, x: 540 },
];
const EX: { g: number; i: number; sx: number; sy: number }[] = [];
GROUPS.forEach((g, gi) => {
  for (let i = 0; i < g.n; i++) EX.push({ g: gi, i, sx: 360 + (rand() - 0.5) * 420, sy: 300 + (rand() - 0.5) * 200 });
});
const exTarget = (g: number, i: number): [number, number] => {
  const cols = g === 2 ? 3 : 5;
  return [GROUPS[g].x + ((i % cols) - (cols - 1) / 2) * 24, 236 + Math.floor(i / cols) * 24];
};
// model sizes as squares whose areas are the parameter counts
const SIZES = [
  { name: '135M', p: 135 },
  { name: '360M', p: 360 },
  { name: '1.7B', p: 1700 },
];
const side = (p: number) => 190 * Math.sqrt(p / 1700);

const RAIL_G: TrackGeom = { m: 1, dcx: 0, dcy: 0, r: 0, ...RAIL };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Bar({ x, top, color, o = 1, outline = false, w = BAR_W, glow = 0 }: { x: number; top: number; color: string; o?: number; outline?: boolean; w?: number; glow?: number }) {
  if (o <= 0.01 || BASE_Y - top < 0.5) return null;
  const h = BASE_Y - top;
  return (
    <g opacity={o}>
      {glow > 0.01 && <rect x={x - w / 2 - 12} y={top - 12} width={w + 24} height={h + 12} rx={16} fill={color} opacity={0.2 * glow} />}
      <rect x={x - w / 2} y={top} width={w} height={h} rx={10} fill={outline ? 'none' : color} fillOpacity={outline ? 0 : 0.88}
        stroke={color} strokeWidth={outline ? 2.5 : 0} strokeDasharray={outline ? '8 6' : undefined} />
      {!outline && <rect x={x - w / 2} y={top} width={w * 0.28} height={h} rx={10} fill="#ffffff" opacity={0.12} />}
      {!outline && <rect x={x - w / 2 + 6} y={top + 3} width={w - 12} height={3} rx={1.5} fill="#ffffff" opacity={0.45} />}
    </g>
  );
}

function Crown({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <path d="M-22,10 L-26,-12 L-11,0 L0,-18 L11,0 L26,-12 L22,10 Z" fill={GOLD} stroke="#fffbeb" strokeWidth={1.5} strokeLinejoin="round" />
      <rect x={-22} y={10} width={44} height={6} rx={2} fill={GOLD} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const out: ReactNode[] = [];

  // ── line 0: F1 ───────────────────────────────────────────────────────
  const f1Big = life(t, 0, T.from, 0.4, 0.6);
  out.push(<Label key="F1big" x={640} y={250} size={130} color={INK} weight={800} opacity={f1Big}>F1</Label>);
  out.push(<Label key="F1sub" x={640} y={340} size={30} color={DIM} weight={600} opacity={life(t, T.F, T.from, 0.5, 0.6)}>one score: how many caught, how many flags were right</Label>);
  // the scale an F1 score lives on, 0 to 1
  {
    const o = life(t, 0.1, T.from, 0.5, 0.6);
    if (o > 0.01) {
      const d = pr(t, 0.1, 1.4, ease.draw);
      const x0 = 300;
      const x1 = 980;
      const gx = lerp(x0, x1, 0.5 + 0.5 * Math.sin(t * 1.3 - 1.2));
      out.push(
        <g key="f1scale" opacity={o}>
          <line x1={x0} y1={420} x2={lerp(x0, x1, d)} y2={420} stroke={GOLD} strokeWidth={8} strokeLinecap="round" opacity={0.85} />
          <circle cx={gx} cy={420} r={30} fill={`url(#${ID}-goldglow)`} opacity={d} />
          <Label x={x0 - 34} y={420} size={30} color={DIM} weight={700}>0</Label>
          <Label x={x1 + 34} y={420} size={30} color={DIM} weight={700} opacity={d}>1</Label>
        </g>,
      );
    }
  }
  const chartF1 = life(t, T.from, Infinity, 0.6) * (1 - pr(t, T.l2 + 0.2, 0.6));
  out.push(<Label key="F1t" x={640} y={60} size={28} color={INK} weight={700} opacity={life(t, T.from, T.l2 + 0.4, 0.6, 0.5)}>F1 = recall and precision in one score</Label>);
  out.push(<Label key="pr" x={640} y={96} size={20} color={DIM} weight={600} opacity={life(t, T.from, END4, 0.6, 0.5)}>paper-reported, not reproduced</Label>);
  // the baseline axis arrives with the first bar
  const axisO = Math.max(life(t, T.six - 0.3, T.l2 + 1.2, 0.5, 0.5), life(t, T.l3 + 0.6, END4, 0.5, 0.5));
  if (axisO > 0.01) out.push(<line key="axis" x1={140} y1={BASE_Y} x2={1140} y2={BASE_Y} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.7 * axisO} />);

  // melt: line 1's bars give way to dots
  const melt = pr(t, T.l2 + 0.1, 0.5);
  const barO = chartF1 * (1 - melt);
  // baseline bar
  {
    const grow = pr(t, T.six, 0.9, ease.move);
    const drop = pr(t, T.l1, 0.7);
    const v = F1.base.v * grow * (1 - drop);
    const o = barO * (1 - drop);
    out.push(<Bar key="bBase" x={F1.base.x} top={fy(v)} color={GREY} o={o} />);
    out.push(<Label key="vBase" x={F1.base.x} y={fy(v) - 36} size={56} color={INK} weight={800} opacity={o * pr(t, T.six, 0.4)}>0.61</Label>);
    out.push(<Label key="nBase" x={F1.base.x} y={BASE_Y + 30} size={26} color={INK} weight={700} opacity={o * pr(t, T.six, 0.4)}>Baseline</Label>);
  }
  // our method / all three together
  {
    const grow = pr(t, T.eight, 0.9, ease.move);
    const slide = pr(t, T.l1, 0.9);
    const x = lerp(F1.ours.x0, F1.ours.x1, slide);
    const v = F1.ours.v * grow;
    const o = barO;
    out.push(<Bar key="bOurs" x={x} top={fy(v)} color={GOLD} o={o} />);
    out.push(<Label key="vOurs" x={x} y={fy(v) - 40} size={64} color={GOLD} weight={800} opacity={o * pr(t, T.eight, 0.4)}>0.82</Label>);
    const rename = clamp01(Math.abs(t - (T.all + 0.3)) / 0.25);
    out.push(<Label key="nOurs" x={x} y={BASE_Y + 30} size={26} color={INK} weight={700} opacity={o * pr(t, T.eight, 0.4) * rename}>{t < T.all + 0.3 ? 'Our method' : 'all three together'}</Label>);
    // the gap between the two, line 0
    const gapO = life(t, T.combined - 0.3, T.l1, 0.5, 0.4);
    if (gapO > 0.01) {
      const yb = fy(F1.base.v);
      const yo = fy(F1.ours.v);
      const xs = F1.base.x + BAR_W / 2;
      const xb = x + BAR_W / 2 + 22;
      out.push(
        <g key="gap" opacity={gapO}>
          <line x1={xs} y1={yb} x2={xb} y2={yb} stroke={INK} strokeWidth={2} strokeDasharray="6 6" opacity={0.6} />
          <path d={`M${xb - 10},${yb} H${xb} V${yo} H${xb - 10}`} fill="none" stroke={GOLD} strokeWidth={4} />
        </g>,
      );
    }
  }
  // line 1: each clue alone
  F1.clues.forEach((c, i) => {
    const grow = pr(t, T.all + i * 0.35, 0.9, ease.move);
    const v = c.v * grow;
    const crowned = i === 0 ? pr(t, T.strongest, 0.5, ease.pop) : 0;
    out.push(<Bar key={`bc${i}`} x={c.x} top={fy(v)} color={c.color} o={barO} glow={i === 0 ? pr(t, T.semantic, 0.5) : 0} />);
    const lo = barO * pr(t, T.all + i * 0.35 + 0.4, 0.4);
    out.push(<Label key={`vc${i}`} x={c.x} y={fy(v) - 34} size={48} color={c.color} weight={800} opacity={lo}>{c.v.toFixed(2)}</Label>);
    out.push(<Label key={`nc${i}`} x={c.x} y={BASE_Y + 30} size={24} color={INK} weight={700} opacity={lo}>{c.name}</Label>);
    if (i === 0) out.push(<Crown key="crown" x={c.x} y={fy(c.v) - 92} s={lerp(1.6, 1.1, crowned)} o={barO * clamp01(crowned * 3)} />);
  });
  out.push(<Label key="strong" x={F1.clues[0].x} y={fy(F1.clues[0].v) - 128} size={24} color={GOLD} weight={700} opacity={barO * life(t, T.strongest + 0.3, Infinity)}>strongest alone</Label>);

  // ── line 2: two hundred dots ─────────────────────────────────────────
  const dotsO = pr(t, T.l2 + 0.1, 0.3) * (1 - pr(t, END2, 0.8));
  if (dotsO > 0.01) {
    const gather = pr(t, T.l2 + 0.2, 1.3, ease.linear);
    const caught = clamp01((t - T.n74 + 0.5) / 0.9);
    const gatherB = pr(t, T.it - 0.3, 1.2, ease.linear);
    const nCaught = Math.round(74 * caught);
    const slip = pr(t, T.so, 1.2);
    const nFlag = Math.round(9 * clamp01((t - T.n9) / 0.6));
    const leave = pr(t, END2, 0.8);
    const dots: ReactNode[] = [];
    for (let k = 0; k < 200; k++) {
      const [tx, ty] = cell(k);
      const u = ease.move(clamp01((k < 100 ? gather : gatherB) * 1.6 - DOT_DELAY[k] * 0.6));
      if (k >= 100 && u <= 0) continue;
      let x = lerp(DOT_START[k][0], tx, u);
      let y = lerp(DOT_START[k][1], ty, u);
      const i = k % 100;
      let fill = '#475569';
      let r = 8;
      if (k < 100) {
        if (i < nCaught) fill = GREEN;
        if (i >= 74) {
          y += slip * 34;
          x += slip * ((i % 10) - 4.5) * 2;
          fill = slip > 0.05 ? '#334155' : fill;
        }
      } else {
        fill = '#64748b';
        if (i < nFlag) {
          fill = RED;
          r = 9;
        }
      }
      y += leave * 60;
      dots.push(<circle key={k} cx={x} cy={y} r={r} fill={fill} stroke={k >= 100 && i >= nFlag ? '#94a3b8' : 'none'} strokeWidth={1} />);
    }
    out.push(<g key="dots" opacity={dotsO}>{dots}</g>);
    out.push(<Label key="g1t" x={400} y={124} size={28} color={INK} weight={700} opacity={life(t, T.caught - 0.2, END2, 0.5, 0.6)}>100 hallucinations</Label>);
    out.push(<Label key="g2t" x={880} y={124} size={28} color={INK} weight={700} opacity={life(t, T.it, END2, 0.5, 0.6)}>100 correct answers</Label>);
    const cO = life(t, T.n74, END2, 0.4, 0.6);
    out.push(<Label key="n74" x={160} y={240} size={110} color={GREEN} weight={800} opacity={cO}>{String(nCaught)}</Label>);
    out.push(<Label key="c74" x={160} y={318} size={30} color={GREEN} weight={700} opacity={cO}>caught</Label>);
    out.push(<Label key="c74b" x={160} y={354} size={22} color={INK} weight={600} opacity={life(t, T.every, END2, 0.4, 0.6)}>0.74 = 74 of 100</Label>);
    out.push(<Label key="g26" x={400} y={450} size={28} color={INK} weight={700} opacity={life(t, T.oneIn, END2, 0.5, 0.6)}>26 got through (100 − 74)</Label>);
    out.push(<Label key="g26b" x={400} y={484} size={20} color={DIM} weight={600} opacity={life(t, T.oneIn + 0.8, END2, 0.5, 0.6)}>which ones: not reported</Label>);
    const fO = life(t, T.wrongly, END2, 0.4, 0.6);
    out.push(<Label key="n9" x={1125} y={240} size={110} color={RED} weight={800} opacity={life(t, T.n9, END2, 0.3, 0.6)}>{String(nFlag)}</Label>);
    out.push(<Label key="f9" x={1125} y={318} size={26} color={RED} weight={700} opacity={fO}>wrongly flagged</Label>);
    out.push(<Label key="f9b" x={1125} y={354} size={22} color={INK} weight={600} opacity={life(t, T.n9, END2, 0.4, 0.6)}>0.09 = 9 of 100</Label>);
  }

  // ── lines 3 and 4: cost ──────────────────────────────────────────────
  const costO = life(t, T.cost, END4, 0.5, 0.6);
  if (costO > 0.01) {
    out.push(<Label key="ct" x={640} y={60} size={28} color={INK} weight={700} opacity={costO}>cost relative to the basic baseline</Label>);
    const when = [T.named, T.onePt, T.two, T.always + 0.3];
    const els: ReactNode[] = [];
    // the 1.0x line
    const lineO = pr(t, T.named + 0.6, 0.6, ease.enter);
    els.push(<line key="one" x1={160} y1={cy(1)} x2={1130} y2={cy(1)} stroke={INK} strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" opacity={0.7 * lineO} />);
    COST.forEach((c, i) => {
      const grow = pr(t, when[i], 0.9, ease.move);
      const v = c.v * grow;
      const outline = i === 3;
      const lo = pr(t, when[i] + 0.3, 0.4);
      els.push(<Bar key={`cb${i}`} x={c.x} top={cy(v)} color={c.color} o={grow > 0 ? (outline ? 0.8 : 1) : 0} outline={outline} />);
      const inside = BASE_Y - cy(v) > 56;
      els.push(<Label key={`cv${i}`} x={c.x} y={inside ? cy(v) + 30 : cy(v) - 24} size={34} color={outline ? DIM : inside ? '#0f172a' : INK} weight={800} opacity={lo}>{`${c.v.toFixed(1)}x`}</Label>);
      els.push(<Label key={`cn${i}`} x={c.x} y={BASE_Y + 30} size={26} color={outline ? DIM : INK} weight={700} opacity={lo}>{c.name}</Label>);
    });
    // line 4: the two comparisons, each drawn as the gap it measures
    const ghost = (x: number, from: number, to: number, o: number, color: string, key: string) =>
      o > 0.01 ? (
        <g key={key} opacity={o}>
          <rect x={x - BAR_W / 2} y={cy(Math.max(from, to))} width={BAR_W} height={Math.abs(cy(from) - cy(to))} rx={8} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={2.5} strokeDasharray="7 6" />
        </g>
      ) : null;
    const g1 = pr(t, T.fortyThree, 0.8);
    const g1O = life(t, T.fortyThree - 0.1, Infinity, 0.4);
    if (g1O > 0.01) {
      const top = lerp(1.6, 2.8, 1);
      const bot = lerp(2.8, 1.6, g1);
      els.push(<line key="g1l" x1={COST[2].x - BAR_W / 2} y1={cy(2.8)} x2={COST[1].x + BAR_W / 2} y2={cy(2.8)} stroke={AMBER} strokeWidth={2} strokeDasharray="5 6" opacity={g1O} />);
      els.push(ghost(COST[1].x, top, bot, g1O, AMBER, 'g1'));
      els.push(<Label key="g1a" x={COST[1].x} y={cy(2.8) - 66} size={40} color={INK} weight={800} opacity={life(t, T.fortyThree + 0.2, Infinity)}>43% lower</Label>);
      els.push(<Label key="g1b" x={COST[1].x} y={cy(2.8) - 28} size={22} color={DIM} weight={600} opacity={life(t, T.fortyThree + 0.6, Infinity)}>(2.8 − 1.6) ÷ 2.8</Label>);
    }
    const g2 = pr(t, T.sixty, 0.8);
    const g2O = life(t, T.sixty - 0.1, Infinity, 0.4);
    if (g2O > 0.01) {
      els.push(<line key="g2l" x1={COST[0].x - BAR_W / 2} y1={cy(1.6)} x2={COST[1].x - BAR_W / 2} y2={cy(1.6)} stroke={GOLD} strokeWidth={2} strokeDasharray="5 6" opacity={g2O} />);
      els.push(ghost(COST[0].x, 1.0, lerp(1.0, 1.6, g2), g2O, GOLD, 'g2'));
      els.push(<Label key="g2a" x={COST[0].x} y={cy(1.6) - 66} size={40} color={INK} weight={800} opacity={life(t, T.sixty + 0.2, Infinity)}>60% higher</Label>);
      els.push(<Label key="g2b" x={COST[0].x} y={cy(1.6) - 28} size={22} color={DIM} weight={600} opacity={life(t, T.sixty + 0.6, Infinity)}>(1.6 − 1.0) ÷ 1.0</Label>);
    }
    out.push(<g key="cost" opacity={costO}>{els}</g>);
  }

  // ── line 5: the model and its 72 training examples ──────────────────
  const l5O = life(t, T.model360, END5, 0.5, 0.6);
  if (l5O > 0.01) {
    const slide = pr(t, T.training, 1.0);
    const baseX = lerp(560, 860, slide);
    const els: ReactNode[] = [];
    let x = baseX - 160;
    SIZES.forEach((m, i) => {
      const sd = side(m.p);
      const used = i === 1;
      const o = pr(t, T.model360 + (used ? 0 : 0.5), 0.6, ease.enter);
      els.push(
        <g key={`sq${i}`} opacity={o}>
          {used && <rect x={x - 10} y={400 - sd - 10} width={sd + 20} height={sd + 20} rx={10} fill={SKY} opacity={0.15 + 0.05 * Math.sin(t * 3)} />}
          <rect x={x} y={400 - sd} width={sd} height={sd} rx={6} fill={used ? SKY : '#334155'} fillOpacity={used ? 0.85 : 0.6} stroke={used ? SKY : SLATE} strokeWidth={2} />
          <Label x={x + sd / 2} y={430} size={26} color={used ? SKY : INK} weight={800}>{m.name}</Label>
        </g>,
      );
      if (used) {
        els.push(<Label key="used" x={x + sd} anchor="end" y={400 - sd - 34} size={24} color={SKY} weight={700} opacity={pr(t, T.model360 + 0.4, 0.5)}>the model used</Label>);
      }
      x += sd + 46;
    });
    els.push(<Label key="p360" x={baseX + 40} y={140} size={40} color={INK} weight={800} opacity={pr(t, T.model360, 0.5)}>360M parameters</Label>);
    els.push(<Label key="p360b" x={baseX + 40} y={182} size={22} color={DIM} weight={600} opacity={pr(t, T.model360 + 0.4, 0.5)}>its adjustable numbers · square area = size</Label>);
    els.push(<Label key="fam" x={baseX + 40} y={472} size={22} color={DIM} weight={600} opacity={pr(t, T.model360 + 0.8, 0.5)}>one family: 135M · 360M · 1.7B</Label>);
    out.push(<g key="models" opacity={l5O}>{els}</g>);
    // the training examples
    const spread = pr(t, T.training, 1.0, ease.enter);
    const sort = pr(t, T.seventyTwo, 1.2);
    if (spread > 0.01) {
      const ex: ReactNode[] = [];
      EX.forEach((e, k) => {
        const [tx, ty] = exTarget(e.g, e.i);
        const sx = lerp(330, e.sx, spread);
        const sy = lerp(300, e.sy, spread);
        const u = clamp01(sort * 1.5 - (k / 72) * 0.5);
        const fill = u > 0.5 ? GROUPS[e.g].color : SILVER;
        ex.push(<circle key={k} cx={lerp(sx, tx, ease.move(u))} cy={lerp(sy, ty, ease.move(u))} r={8} fill={fill} opacity={0.9} />);
      });
      out.push(<g key="ex" opacity={l5O}>{ex}</g>);
      const gO = l5O * pr(t, T.seventyTwo + 0.8, 0.5);
      GROUPS.forEach((g, gi) => out.push(<Label key={`gn${gi}`} x={g.x} y={410} size={24} color={g.color} weight={800} opacity={gO}>{g.name}</Label>));
      out.push(<Label key="sum" x={355} y={452} size={28} color={INK} weight={700} opacity={gO}>33 + 27 + 12 = 72</Label>);
      out.push(<Label key="n72" x={250} y={140} size={96} color={INK} weight={800} opacity={l5O * pr(t, T.seventyTwo, 0.4)}>72</Label>);
      out.push(<Label key="n72b" x={330} y={130} size={24} color={INK} weight={700} anchor="start" opacity={l5O * pr(t, T.seventyTwo, 0.4)}>training examples,</Label>);
      out.push(<Label key="n72c" x={330} y={162} size={24} color={DIM} weight={700} anchor="start" opacity={l5O * pr(t, T.seventyTwo + 0.3, 0.4)}>not test questions</Label>);
    }
  }

  // ── line 6: three benchmarks, nine blanks ───────────────────────────
  const l6O = life(t, T.names, END6, 0.5, 0.6);
  if (l6O > 0.01) {
    const leave = pr(t, END6 - 0.2, 0.8);
    const cols = [{ name: 'Natural Questions', x: 390 }, { name: 'TriviaQA', x: 705 }, { name: 'HotpotQA', x: 1020 }];
    const rows = [{ name: 'eval size', at: T.not }, { name: 'per-benchmark', at: T.perBench }, { name: '± range', at: T.uncertainty }];
    const els: ReactNode[] = [];
    cols.forEach((c, i) => {
      const k = pr(t, T.names + i * 0.35, 0.6, ease.enter);
      const x = lerp(c.x + 80, c.x, k) - leave * 300;
      const w = 290;
      els.push(
        <g key={`bm${i}`} opacity={k}>
          <rect x={x - w / 2} y={126} width={w} height={364} rx={20} fill="#111827" stroke={SILVER} strokeOpacity={0.55} strokeWidth={2} />
          <rect x={x - w / 2} y={126} width={w} height={70} rx={20} fill={SILVER} opacity={0.1} />
          <Label x={x} y={162} size={c.name.length > 12 ? 27 : 30} color={INK} weight={800}>{c.name}</Label>
        </g>,
      );
    });
    rows.forEach((r, j) => {
      const ro = pr(t, r.at, 0.5, ease.enter);
      els.push(<Label key={`rl${j}`} x={46 - leave * 300} y={260 + j * 84} size={24} color={INK} weight={700} anchor="start" opacity={ro}>{r.name}</Label>);
      cols.forEach((c, i) => {
        const fo = pr(t, r.at + i * 0.1, 0.4, ease.enter);
        const so = pr(t, r.at + i * 0.15, 0.4, ease.pop);
        const col = j === 2 ? RED : DIM;
        els.push(<EmptySlot key={`sl${j}${i}`} x={c.x - leave * 300} y={260 + j * 84} w={230} h={60} color={col} opacity={fo} q={false} />);
        els.push(<Label key={`sq${j}${i}`} x={c.x - leave * 300} y={262 + j * 84} size={lerp(60, 36, so)} color={col} weight={800} opacity={clamp01(so * 2)}>?</Label>);
      });
    });
    els.push(<Label key="nr" x={700} y={96} size={22} color={DIM} weight={600} opacity={pr(t, T.qa + 0.6, 0.5)}>also used: test sets with planted errors</Label>);
    out.push(<g key="bench" opacity={l6O * (1 - leave)}>{els}</g>);
  }

  // ── lines 7 and 8: the routing rail returns ─────────────────────────
  const railO = pr(t, T.l7 - 0.3, 0.8, ease.enter);
  if (railO > 0.01) {
    const pick = pr(t, T.spend, 0.6, ease.enter);
    const bands: Band[] = [
      { lo: 0, hi: 0.35, color: RED, o: 0.42 },
      { lo: 0.35, hi: 0.55, color: VIOLET, o: 0.42 },
      { lo: 0.55, hi: 0.75, color: AMBER, o: lerp(0.42, 1, pick) },
      { lo: 0.75, hi: 1, color: GREEN, o: 0.42 },
    ];
    const draw = pr(t, T.l7 - 0.3, 1.2, ease.draw);
    out.push(
      <g key="rail" opacity={railO}>
        <clipPath id={`${ID}-rail`}>
          <rect x={0} y={0} width={lerp(100, 1280, draw)} height={720} />
        </clipPath>
        <g clipPath={`url(#${ID}-rail)`}>
          <Track g={RAIL_G} bands={bands} width={26} glow={0.25 + 0.15 * Math.sin(t * 1.6)} />
        </g>
      </g>,
    );
    THRESHOLDS.forEach((v, i) => out.push(<Tick key={`tk${i}`} g={RAIL_G} u={v} label={v.toFixed(2)} opacity={pr(t, T.l7 + 0.3 + i * 0.2, 0.5, ease.enter)} labelSide={-1} size={28} len={24} />));
    const [mx, my] = trackPt(RAIL_G, 0.579);
    out.push(<Marker key="mk" id={ID} x={mx} y={my} r={16} opacity={pr(t, T.l7 + 0.8, 0.5, ease.enter)} pulse={0.5 + 0.5 * Math.sin(t * 3) + (t > T.reliability ? Math.sin(clamp01((t - T.reliability) / 0.8) * Math.PI) * 2 : 0)} />);
  }

  // line 7: the limits, pinned to the rail
  const l7O = 1 - pr(t, END7, 0.6);
  if (t > T.bias && l7O > 0.01) {
    const els: ReactNode[] = [];
    const box = (x: number, text: string, at: number, ax: number[], key: string, w: number) => {
      const o = pr(t, at, 0.5, ease.enter);
      if (o <= 0.01) return null;
      return (
        <g key={key} opacity={o}>
          {ax.map((a, i) => (
            <line key={i} x1={a} y1={RAIL.ry + 52} x2={x} y2={392} stroke={SLATE} strokeWidth={2} strokeDasharray="4 6" />
          ))}
          <rect x={x - w / 2} y={392} width={w} height={60} rx={14} fill="#141a26" stroke={INK} strokeWidth={2} />
          <Label x={x} y={423} size={26} color={INK} weight={700}>{text}</Label>
        </g>
      );
    };
    els.push(box(250, 'reference-model bias', T.bias, [200], 'b1', 310));
    els.push(box(640, 'fixed thresholds', T.fixed, THRESHOLDS.map((v) => trackPt(RAIL_G, v)[0]), 'b2', 250));
    THRESHOLDS.forEach((v, i) => {
      const snap = pr(t, T.fixed + i * 0.2, 0.35, ease.pop);
      const [x] = trackPt(RAIL_G, v);
      els.push(<Padlock key={`lk${i}`} x={x} y={250 - (1 - snap) * 16} s={1.15} color={INK} open={1 - snap} opacity={clamp01(snap * 3)} />);
    });
    // larger models: a much bigger, unknown box around the 360M one
    const lm = pr(t, T.transfer, 0.7, ease.enter);
    if (lm > 0.01) {
      const bx = 1050;
      const by = 420;
      const big = 150 * lerp(0.4, 1, lm);
      const small = side(360) * 0.62;
      els.push(
        <g key="lm" opacity={lm}>
          <line x1={RAIL.x1 - 20} y1={RAIL.ry + 52} x2={bx} y2={by - big / 2} stroke={SLATE} strokeWidth={2} strokeDasharray="4 6" />
          <rect x={bx - big / 2} y={by - big / 2} width={big} height={big} rx={10} fill="none" stroke={VIOLET} strokeWidth={2.5} strokeDasharray="9 7" />
          <Label x={bx + 18} y={by - 10} size={56} color={VIOLET} weight={800}>?</Label>
          <rect x={bx - big / 2 + 8} y={by + big / 2 - small - 8} width={small} height={small} rx={4} fill={SKY} fillOpacity={0.85} />
          <Label x={bx - big / 2 + small + 16} y={by + big / 2 - 8 - small / 2} size={20} color={SKY} weight={800} anchor="start">360M</Label>
          <Label x={bx - big / 2 - 18} y={by - 16} size={26} color={INK} weight={700} anchor="end">larger models:</Label>
          <Label x={bx - big / 2 - 18} y={by + 18} size={26} color={RED} weight={700} anchor="end">not tested</Label>
        </g>,
      );
    }
    // where it will run
    const pinO = pr(t, T.confidence, 0.5, ease.enter);
    if (pinO > 0.01) {
      const px = RAIL.x1;
      const flash = 0.5 + 0.5 * Math.sin((t - T.confidence) * 6);
      els.push(
        <g key="pin" opacity={pinO}>
          <circle cx={px} cy={RAIL.ry} r={26 + flash * 10} fill={GOLD} opacity={0.12 + 0.18 * flash} />
          <path d={`M${px},${RAIL.ry - 14} C${px - 22},${RAIL.ry - 40} ${px - 18},${RAIL.ry - 72} ${px},${RAIL.ry - 72} C${px + 18},${RAIL.ry - 72} ${px + 22},${RAIL.ry - 40} ${px},${RAIL.ry - 14} Z`} fill={GOLD} />
          <circle cx={px} cy={RAIL.ry - 52} r={7} fill="#0f172a" />
          <Label x={px - 40} y={RAIL.ry - 120} size={30} color={GOLD} weight={800} anchor="end">test it where it will run</Label>
        </g>,
      );
    }
    out.push(<g key="l7" opacity={l7O}>{els}</g>);
  }

  // line 8: the route chips, the question, what was reported and what is still owed
  if (t > END7 - 0.2) {
    const chipsIn = pr(t, END7, 1.0, ease.linear);
    const pick = pr(t, T.spend, 0.6, ease.enter);
    const [mx, my] = trackPt(RAIL_G, 0.579);
    ROUTES.forEach((r, i) => {
      const appear = stag(chipsIn, i, 4, 1.5);
      const lit = i === 2 ? pick : 0;
      if (lit > 0.01) {
        out.push(
          <g key={`path${i}`} opacity={lit}>
            <line x1={mx} y1={my + 18} x2={r.x} y2={CHIP_Y - r.h / 2 - 4} stroke={r.color} strokeWidth={5} strokeLinecap="round" opacity={0.75} />
            <line x1={mx} y1={my + 18} x2={r.x} y2={CHIP_Y - r.h / 2 - 4} stroke="#ffffff" strokeWidth={2} strokeDasharray="3 12" strokeDashoffset={-t * 36} opacity={0.7} />
          </g>,
        );
      }
      out.push(<RouteChip key={`chip${i}`} r={r} appear={appear} lit={lit} />);
    });
    const pillO = pr(t, T.useful, 0.6, ease.enter);
    const glow = pr(t, T.inspect, 0.4) * (1 - pr(t, T.spend, 0.6));
    out.push(<QuestionPill key="pill" x={640} y={62} text={QUESTION} opacity={pillO} glow={glow} />);
    out.push(<Label key="rd" x={mx} y={RAIL.ry - 92} size={46} color={GOLD} weight={800} opacity={pr(t, T.useful + 0.3, 0.5, ease.enter)}>0.579</Label>);
    out.push(<Label key="insp" x={640} y={112} size={24} color={SKY} weight={700} opacity={life(t, T.inspect, T.evidence, 0.5, 0.5)}>inspect the question's insides</Label>);
    // more help where confidence is low
    const effort = pr(t, T.spend, 1.2, ease.draw);
    const effO = pr(t, T.spend, 0.4, ease.enter);
    if (effO > 0.01) {
      const y = 522;
      const xa = ROUTES[3].x + 80;
      const xb = ROUTES[0].x - 80;
      const xe = lerp(xa, xb, effort);
      out.push(
        <g key="eff" opacity={effO}>
          <line x1={xa} y1={y} x2={xe + 10} y2={y} stroke={GOLD} strokeWidth={5} strokeLinecap="round" />
          <polygon points={`${xe - 6},${y} ${xe + 16},${y - 12} ${xe + 16},${y + 12}`} fill={GOLD} />
          <rect x={640 - 250} y={y - 19} width={500} height={38} rx={19} fill="#0f172a" stroke={GOLD} strokeWidth={2} opacity={effort > 0.4 ? 1 : 0} />
          <Label x={640} y={y + 1} size={24} color={GOLD} weight={800} opacity={effort > 0.4 ? 1 : 0}>more help where confidence is low</Label>
        </g>,
      );
    }
    // reported, and still to show
    const repO = pr(t, T.spend + 1.2, 0.6, ease.enter);
    out.push(<Label key="rep" x={110} y={128} size={22} color={DIM} weight={700} anchor="start" opacity={repO}>reported</Label>);
    out.push(<Label key="rep1" x={110} y={166} size={28} color={INK} weight={700} anchor="start" opacity={pr(t, T.spend + 1.4, 0.5)}>✓ F1 0.82 vs 0.61</Label>);
    out.push(<Label key="rep2" x={110} y={204} size={28} color={INK} weight={700} anchor="start" opacity={pr(t, T.spend + 1.7, 0.5)}>✓ cost 1.6x</Label>);
    const boxO = pr(t, T.evidence, 0.6, ease.enter);
    out.push(<Label key="still" x={1010} y={126} size={24} color={INK} weight={700} opacity={pr(t, T.reliability, 0.5)}>still to show: reliability</Label>);
    out.push(<EmptySlot key="relbox" x={1010} y={186} w={300} h={70} color={RED} q={false} opacity={boxO} />);
  }

  return (
    <g>
      <CastDefs id={ID} />
      <Backdrop id={ID} />
      {out}
    </g>
  );
}
export const vizScene = () => scene;

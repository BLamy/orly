// The Expert Shuffle, chapter 2: the same wall, the same 24 seats, dealt four ways; a meter shows what each deal catches.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Backdrop,
  COLS,
  ExpertWall,
  GREEN,
  HEAT,
  HOT,
  INK,
  LayerLabels,
  MUTED,
  MadeUp,
  PURPLE,
  PURPLE_SOFT,
  RANK,
  ROWS,
  STRAT_COLOR,
  TOTAL_HEAT,
  TypedFlag,
  Txt,
  WALL,
  WALL_H,
  WALL_W,
  WallDefs,
  cellX,
  cellY,
  clamp01,
  glowOf,
  lerp,
  maskFront,
  maskFrequency,
  maskRandom,
  maskUniform,
  smooth,
  captured,
  SwapArrow,
} from './cast';
import type { Mask, StratKey } from './cast';

const voice = voiceTrack(recording);
const ID = 'kt-expert-shuffle-2';
const CX = WALL.x0 + WALL_W / 2;
const RX = 1000;
const PC = RX + 120; // panel centre

// Landing order of each deal: index of the cell in its own sequence (-1 = not dealt)
function orderOf(m: Mask, key: (r: number, c: number) => number): number[][] {
  const cells: { r: number; c: number; k: number }[] = [];
  m.forEach((row, r) => row.forEach((on, c) => on && cells.push({ r, c, k: key(r, c) })));
  cells.sort((a, b) => a.k - b.k);
  const out = HEAT.map((row) => row.map(() => -1));
  cells.forEach((o, i) => (out[o.r][o.c] = i));
  return out;
}
const ORD = {
  uniform: orderOf(maskUniform, (r, c) => r * 100 + c),
  frequency: orderOf(maskFrequency, (r, c) => r * 100 + RANK[r][c]),
  // row 1 all at once, then row 2 left to right
  front: orderOf(maskFront, (r, c) => (r === 0 ? 0 : 1 + c)),
  random: orderOf(maskRandom, (r, c) => r * 100 + c),
};
const ringOf = (ord: number[][], r: number, c: number, p: number, n: number, spread = 4): number => {
  const i = ord[r][c];
  if (i < 0 || p <= 0) return 0;
  return smooth(p * (n + spread) - i);
};
// front-loading's row 1 lands as one block
const frontRing = (r: number, c: number, p: number): number => {
  const i = ORD.front[r][c];
  if (i < 0 || p <= 0) return 0;
  return r === 0 ? smooth(p * 4) : smooth(p * 12 - 2 - c);
};

const CAP: Record<Exclude<StratKey, 'dynamic'>, number> = {
  uniform: captured(maskUniform),
  frequency: captured(maskFrequency),
  front: captured(maskFront),
  random: captured(maskRandom),
};
const TABS: { key: Exclude<StratKey, 'dynamic'>; name: string }[] = [
  { key: 'uniform', name: 'uniform' },
  { key: 'frequency', name: 'frequency' },
  { key: 'front', name: 'front-loading' },
  { key: 'random', name: 'random' },
];
const TAB_W = WALL_W / 4;
const tabX = (i: number): number => WALL.x0 + TAB_W * i + TAB_W / 2;

// the project's benchmark rows
const AT50 = [
  { key: 'uniform' as const, v: 65.25 },
  { key: 'random' as const, v: 70.38 },
  { key: 'front' as const, v: 73.65 },
  { key: 'frequency' as const, v: 76.19 },
];
const AT80 = [
  { key: 'uniform' as const, v: 79.2 },
  { key: 'frequency' as const, v: 100.67 },
  { key: 'front' as const, v: 89.2 },
  { key: 'random' as const, v: 79.71 },
];
const NAMES: Record<string, string> = { uniform: 'uniform', random: 'random', front: 'front-loading', frequency: 'frequency' };

// the teaser jump at the end: two frequency seats leap to other cells
const JUMPS = [
  { r: 1, from: RANK[1].indexOf(3), to: 12 },
  { r: 4, from: RANK[4].indexOf(3), to: 1 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const wallIn = tl.channel('wallIn', 0);
  const chip4 = tl.channel('chip4', 0);
  const flagA = tl.channel('flagA', 0);
  const flagAOp = tl.channel('flagAOp', 1);
  const tabs = tl.channel('tabs', 0);
  const rU = tl.channel('rU', 0);
  const rF = tl.channel('rF', 0);
  const rFr = tl.channel('rFr', 0);
  const rR = tl.channel('rR', 0);
  const defTag = tl.channel('defTag', 0);
  const noStats = tl.channel('noStats', 0);
  const bench50 = tl.channel('bench50', 0);
  const slowest = tl.channel('slowest', 0);
  const receipt = tl.channel('receipt', 0);
  const stamp = tl.channel('stamp', 0);
  const flagB = tl.channel('flagB', 0);
  const flagBOp = tl.channel('flagBOp', 1);
  const meter = tl.channel('meter', 0);
  const ghostU = tl.channel('ghostU', 0);
  const ghostF = tl.channel('ghostF', 0);
  const ghostFr = tl.channel('ghostFr', 0);
  const gap = tl.channel('gap', 0);
  const tags4 = tl.channel('tags4', 0);
  const tags4b = tl.channel('tags4b', 0);
  const die = tl.channel('die', 0);
  const same = tl.channel('same', 0);
  const baseline = tl.channel('baseline', 0);
  const control = tl.channel('control', 0);
  const shrink = tl.channel('shrink', 0);
  const bars = tl.channel('bars', 0);
  const barsOthers = tl.channel('barsOthers', 0);
  const title80 = tl.channel('title80', 0);
  const valF = tl.channel('valF', 0);
  const valR = tl.channel('valR', 0);
  const unit = tl.channel('unit', 0);
  const boot = tl.channel('boot', 0);
  const yest = tl.channel('yest', 0);
  const jump = tl.channel('jump', 0);
  const question = tl.channel('question', 0);
  const tabMeters = tl.channel('tabMeters', [0, 0, 0, 0]);
  const madeUp = tl.channel('madeUp', 0);
  const skewTag = tl.channel('skewTag', 0);
  const seats24 = tl.channel('seats24', 0);
  const everyRatio = tl.channel('everyRatio', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0
  tl.tween(wallIn, 1, { at: 0, dur: 1.2, ease: ease.linear });
  tl.tween(madeUp, 1, { at: 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(chip4, 1, { at: voice.on(0, 'four seats'), dur: 0.5, ease: ease.pop });
  tl.tween(flagA, 1, { at: voice.on(0, 'placement strategy'), dur: 1.2, ease: ease.linear });
  tl.tween(tabs, 1, { at: voice.on(0, 'four answers') - 0.1, dur: 1.0, ease: ease.linear });

  // line 1: uniform
  tl.tween(flagAOp, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(defTag, 1, { at: voice.on(1, 'default'), dur: 0.5, ease: ease.enter });
  const uEnd = tl.tween(rU, 1, { at: voice.on(1, 'spread'), dur: 1.6, ease: ease.linear });
  tl.tween(tabMeters, [CAP.uniform, 0, 0, 0], { at: uEnd - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(noStats, 1, { at: voice.on(1, 'no prior'), dur: 0.5, ease: ease.enter });
  tl.tween(chip4, 0, { at: voice.on(1, 'half') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(bench50, 1, { at: voice.on(1, 'half'), dur: 1.0, ease: ease.move });
  tl.tween(slowest, 1, { at: voice.on(1, 'slowest'), dur: 0.5, ease: ease.pop });

  // line 2: frequency
  const l2 = voice.at(2);
  tl.tween(rU, 0, { at: l2, dur: 0.6, ease: ease.enter });
  tl.tween(bench50, 0, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(slowest, 0, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(noStats, 0, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(defTag, 0, { at: l2, dur: 0.5, ease: ease.enter });
  const fEnd = tl.tween(rF, 1, { at: voice.on(2, 'plays favorites'), dur: 2.2, ease: ease.linear });
  tl.tween(tabMeters, [CAP.uniform, CAP.frequency, 0, 0], { at: fEnd - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(receipt, 1, { at: voice.on(2, 'receipts') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(stamp, 1, { at: voice.on(2, 'activation'), dur: 0.4, ease: ease.pop });
  tl.tween(flagB, 1, { at: voice.on(2, 'statistics file'), dur: 1.0, ease: ease.linear });

  // line 3: the meter
  const l3 = voice.at(3);
  tl.tween(receipt, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(flagBOp, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(meter, 1, { at: l3, dur: 0.6, ease: ease.enter });
  tl.tween(rF, 0, { at: voice.on(3, 'Watch'), dur: 0.5, ease: ease.enter });
  tl.tween(rU, 1, { at: voice.on(3, 'Watch') + 0.3, dur: 1.2, ease: ease.linear });
  tl.tween(ghostU, 1, { at: voice.on(3, 'meter') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(rU, 0, { at: voice.on(3, 'frequency') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rF, 1, { at: voice.on(3, 'frequency'), dur: 1.4, ease: ease.linear });
  tl.tween(ghostF, 1, { at: voice.on(3, 'far more'), dur: 0.5, ease: ease.enter });
  tl.tween(gap, 1, { at: voice.on(3, 'even spread') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(skewTag, 1, { at: voice.on(3, 'far more'), dur: 0.5, ease: ease.enter });

  // line 4: front-loading
  const l4 = voice.at(4);
  tl.tween(rF, 0, { at: l4, dur: 0.5, ease: ease.enter });
  tl.tween(gap, 0, { at: l4, dur: 0.4, ease: ease.enter });
  tl.tween(skewTag, 0, { at: l4 + 0.6, dur: 0.4, ease: ease.enter });
  const frEnd = tl.tween(rFr, 1, { at: voice.on(4, 'whole layers'), dur: 1.4, ease: ease.linear });
  tl.tween(seats24, 1, { at: voice.on(4, 'whole layers') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(tabMeters, [CAP.uniform, CAP.frequency, CAP.front, 0], { at: frEnd - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(ghostFr, 1, { at: frEnd, dur: 0.5, ease: ease.enter });
  tl.tween(tags4, 1, { at: voice.on(4, 'testing'), dur: 0.5, ease: ease.enter });
  tl.tween(tags4b, 1, { at: voice.on(4, 'hammer'), dur: 0.5, ease: ease.enter });

  // line 5: random, seed 42
  const l5 = voice.at(5);
  tl.tween(rFr, 0, { at: l5, dur: 0.5, ease: ease.enter });
  tl.tween(tags4, 0, { at: l5, dur: 0.4, ease: ease.enter });
  tl.tween(tags4b, 0, { at: l5, dur: 0.4, ease: ease.enter });
  tl.tween(seats24, 0, { at: l5, dur: 0.4, ease: ease.enter });
  tl.tween(die, 1, { at: voice.on(5, 'seed'), dur: 0.6, ease: ease.pop });
  tl.tween(rR, 1, { at: voice.on(5, 'seed') + 0.2, dur: 1.3, ease: ease.linear });
  tl.tween(rR, 0, { at: voice.on(5, 'always'), dur: 0.4, ease: ease.enter });
  const rEnd = tl.tween(rR, 1, { at: voice.on(5, 'same deal') - 0.2, dur: 1.0, ease: ease.linear });
  tl.tween(same, 1, { at: voice.on(5, 'same deal'), dur: 0.5, ease: ease.enter });
  tl.tween(tabMeters, [CAP.uniform, CAP.frequency, CAP.front, CAP.random], { at: rEnd - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(baseline, 1, { at: voice.on(5, 'baseline'), dur: 0.8, ease: ease.draw });
  tl.tween(control, 1, { at: voice.on(5, 'control'), dur: 0.5, ease: ease.enter });

  // line 6: the benchmark at 80%
  const l6 = voice.at(6);
  for (const ch of [meter, ghostU, ghostF, ghostFr, baseline, control, die, same]) tl.tween(ch, 0, { at: l6, dur: 0.5, ease: ease.enter });
  tl.tween(rR, 0, { at: l6, dur: 0.5, ease: ease.enter });
  tl.tween(shrink, 1, { at: l6 + 0.3, dur: 1.4, ease: ease.move });
  tl.tween(bars, 1, { at: voice.on(6, 'frequency'), dur: 1.2, ease: ease.move });
  tl.tween(barsOthers, 1, { at: voice.on(6, 'every other'), dur: 1.2, ease: ease.move });
  tl.tween(everyRatio, 1, { at: voice.on(6, 'each ratio'), dur: 0.6, ease: ease.enter });
  tl.tween(title80, 1, { at: voice.on(6, 'eighty percent'), dur: 0.5, ease: ease.enter });
  tl.tween(valF, 1, { at: voice.on(6, 'one hundred'), dur: 0.5, ease: ease.pop });
  tl.tween(unit, 1, { at: voice.on(6, 'tokens'), dur: 0.5, ease: ease.enter });
  tl.tween(valR, 1, { at: voice.on(6, 'eighty for'), dur: 0.5, ease: ease.pop });

  // line 7: decided at boot; only frequency reads statistics; what if it moved?
  const l7 = voice.at(7);
  for (const ch of [bars, barsOthers, title80, valF, valR, unit, everyRatio]) tl.tween(ch, 0, { at: l7, dur: 0.6, ease: ease.enter });
  tl.tween(shrink, 0, { at: l7 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(rF, 1, { at: l7 + 0.8, dur: 1.2, ease: ease.linear });
  tl.tween(boot, 1, { at: voice.on(7, 'struck') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(yest, 1, { at: voice.on(7, 'only frequency'), dur: 0.7, ease: ease.move });
  tl.tween(jump, 1, { at: voice.on(7, 'change'), dur: 1.1, ease: ease.move });
  tl.tween(question, 1, { at: voice.on(7, 'while'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, wallIn, chip4, flagA, flagAOp, tabs, rU, rF, rFr, rR, defTag, noStats, bench50, slowest, receipt, stamp, flagB,
    flagBOp, meter, ghostU, ghostF, ghostFr, gap, tags4, tags4b, die, same, baseline, control, shrink, bars, barsOthers,
    title80, valF, valR, unit, boot, yest, jump, question, tabMeters, madeUp, skewTag, seats24, everyRatio,
  };
}
const scene = buildScene();

// big meter geometry
const M = { x: 1150, top: 175, h: 290, w: 64 };
const meterY = (v: number): number => M.top + M.h * (1 - v);

function Receipt({ x, y, k, op, stamp, id }: { x: number; y: number; k: number; op: number; stamp: number; id: string }) {
  if (op <= 0.001) return null;
  const w = 200;
  const h = 250;
  const zig = Array.from({ length: 11 }, (_, i) => `${(i * w) / 10},${h + (i % 2 ? 10 : 0)}`).join(' L');
  return (
    <g opacity={op} transform={`translate(${x},${y}) scale(${k})`}>
      <path d={`M0,0 L${w},0 L${w},${h} L${zig} Z`} fill="#efe9dc" />
      <path d={`M0,0 L${w},0 L${w},${h} L${zig} Z`} fill={`url(#${id}-paper)`} />
      {/* the counts: which experts fired, row by row */}
      {HEAT.map((row, r) =>
        row.map((v, c) => {
          const bh = 4 + (v / 0.9) * 26;
          return <rect key={`${r}-${c}`} x={16 + c * 10.5} y={22 + r * 36 + 30 - bh} width={7} height={bh} fill={v > 0.3 ? '#a8660a' : '#7a7468'} />;
        }),
      )}
      {stamp > 0.001 && (
        <g transform={`translate(${w / 2},${h / 2 + 10}) rotate(-12) scale(${1.4 - 0.4 * stamp})`} opacity={stamp}>
          <rect x={-118} y={-26} width={236} height={46} rx={6} fill="#1b1f2b" fillOpacity={0.85} stroke={HOT} strokeWidth={3} />
          <text x={0} y={6} fill={HOT} fontFamily="ui-monospace, Menlo, monospace" fontSize={22} fontWeight={700} textAnchor="middle">
            activation_stats.pt
          </text>
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const wallIn = s.get(S.wallIn);
  const rU = s.get(S.rU);
  const rF = s.get(S.rF);
  const rFr = s.get(S.rFr);
  const rR = s.get(S.rR);
  const jump = s.get(S.jump);
  const shrink = smooth(s.get(S.shrink));
  const tabMeters = s.get(S.tabMeters);

  const ringAt = (r: number, c: number): number => {
    let ring = Math.max(
      ringOf(ORD.uniform, r, c, rU, 24),
      ringOf(ORD.frequency, r, c, rF, 24, 3),
      frontRing(r, c, rFr),
      ringOf(ORD.random, r, c, rR, 24),
    );
    for (const j of JUMPS) {
      if (r === j.r && c === j.from) ring *= jump > 0.02 ? 0 : 1;
      if (r === j.r && c === j.to && jump >= 0.98) ring = 1;
    }
    return ring;
  };
  // the meter reads what the drawn rings hold
  let held = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) held += HEAT[r][c] * ringAt(r, c);
  const meterV = held / TOTAL_HEAT;

  const look = (r: number, c: number) => {
    const inP = clamp01(wallIn * (ROWS + 3) - r);
    const b0 = glowOf(HEAT[r][c]);
    const b = Math.pow(b0, 1.7) * (1 + 0.07 * Math.sin(life * Math.PI * 2 * 24 + r * 1.7 + c * 0.9));
    return { b: clamp01(b), ring: ringAt(r, c), op: inP, scale: 0.8 + 0.2 * smooth(inP) };
  };

  // wall transform for line 6
  const K = lerp(1, 0.55, shrink);
  const AX = 110;
  const AY = 317;
  const transform = `translate(${lerp(WALL.x0, AX, shrink)},${lerp(AY, AY, shrink)}) scale(${K}) translate(${-WALL.x0},${-AY})`;

  const tabs = s.get(S.tabs);
  const boot = s.get(S.boot);
  const yest = s.get(S.yest);

  // flying seats in the teaser
  const jumps = JUMPS.map((j, i) => {
    if (jump <= 0.02 || jump >= 0.98) return null;
    const x = lerp(cellX(j.from), cellX(j.to), jump) + WALL.cell / 2;
    const y = cellY(j.r) + WALL.cell / 2 - Math.sin(jump * Math.PI) * 70;
    return <rect key={i} x={x - 27} y={y - 27} width={54} height={54} rx={13} fill="none" stroke={PURPLE} strokeWidth={5} />;
  });

  const bars = s.get(S.bars);
  const barsOthers = s.get(S.barsOthers);
  const BASE = 470;
  const SC = 290 / 110; // px per token/s
  const BW = 100;
  const bx = (i: number): number => 650 + i * 150;

  return (
    <>
      <defs>
        <WallDefs id={ID} />
        <linearGradient id={`${ID}-paper`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.4} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.18} />
        </linearGradient>
        <linearGradient id={`${ID}-tank`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.25} />
          <stop offset="0.4" stopColor="#ffffff" stopOpacity={0.02} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </linearGradient>
      </defs>
      <Backdrop id={ID} cx={CX} cy={300} color={PURPLE} op={0.12} />

      <g transform={transform}>
        <ExpertWall id={ID} look={look} />
        {jumps}
        {jump > 0.02 &&
          JUMPS.map((j, i) => (
            <SwapArrow
              key={i}
              x1={cellX(j.from) + WALL.cell / 2}
              y1={cellY(j.r) - 6}
              x2={cellX(j.to) + WALL.cell / 2}
              y2={cellY(j.r) - 6}
              p={clamp01(jump * 1.3)}
              bend={-80}
            />
          ))}
        <g opacity={1 - shrink}>
        <LayerLabels op={clamp01(wallIn * 2)} firstOnly />

        {/* the four answers as tabs over the wall */}
        {TABS.map((t, i) => {
          const p = smooth(clamp01(tabs * 5 - i));
          if (p <= 0.001) return null;
          const x = tabX(i);
          const col = STRAT_COLOR[t.key];
          const v = tabMeters[i];
          const active =
            (t.key === 'uniform' && rU > 0.5) ||
            (t.key === 'frequency' && rF > 0.5) ||
            (t.key === 'front' && rFr > 0.5) ||
            (t.key === 'random' && rR > 0.5);
          return (
            <g key={t.key} opacity={p} transform={`translate(0,${(1 - p) * 12})`}>
              <Txt x={x} y={WALL.y0 - 44} size={28} anchor="middle" color={active || v > 0.001 ? col : INK} weight={active ? 800 : 600} op={1 - clamp01(s.get(S.bench50) * 2)}>
                {t.name}
              </Txt>
              <rect x={x - 80} y={WALL.y0 - 30} width={160} height={9} rx={4.5} fill="#ffffff" fillOpacity={0.1} />
              {v > 0.001 && <rect x={x - 80} y={WALL.y0 - 30} width={160 * v} height={9} rx={4.5} fill={col} />}
              {t.key === 'frequency' && yest > 0.001 && (
                <g opacity={yest} transform={`translate(${x - 116},${WALL.y0 - 108})`}>
                  <path d="M0,0 h22 v26 l-3.7,4 -3.7,-4 -3.7,4 -3.7,-4 -3.7,4 -3.5,-4 Z" fill="#efe9dc" />
                  <rect x={4} y={6} width={14} height={3} fill="#a8660a" />
                  <rect x={4} y={12} width={10} height={3} fill="#7a7468" />
                  <rect x={4} y={18} width={12} height={3} fill="#7a7468" />
                </g>
              )}
            </g>
          );
        })}
        {s.get(S.defTag) > 0.001 && (
          <Txt x={tabX(0)} y={WALL.y0 - 86} size={22} anchor="middle" color={MUTED} op={s.get(S.defTag) * (1 - boot)}>
            {s.get(S.noStats) > 0.5 ? 'default · no statistics needed' : 'default'}
          </Txt>
        )}
        {s.get(S.seats24) > 0.001 && (
          <Txt x={tabX(2)} y={WALL.y0 - 86} size={22} anchor="middle" color={STRAT_COLOR.front} op={s.get(S.seats24)}>
            same 24 seats: 16 + 8
          </Txt>
        )}
        {yest > 0.001 && (
          <Txt x={tabX(1) - 84} y={WALL.y0 - 86} size={22} anchor="start" color={HOT} op={yest}>
            yesterday's statistics
          </Txt>
        )}
        </g>
      </g>

      <MadeUp x={1240} y={62} anchor="end" text="made-up heat" op={s.get(S.madeUp) * (1 - shrink)} />

      {/* line 0: four seats */}
      {s.get(S.chip4) > 0.001 && (
        <g opacity={clamp01(s.get(S.chip4))}>
          <Txt x={PC} y={290} size={120} anchor="middle" color={PURPLE_SOFT} weight={800}>
            4
          </Txt>
          <Txt x={PC} y={330} size={28} anchor="middle">
            seats per layer
          </Txt>
          <Txt x={PC} y={366} size={24} anchor="middle" color={MUTED}>
            24 seats in all
          </Txt>
        </g>
      )}
      <TypedFlag x={CX} y={WALL.y0 + WALL_H + 60} text="--kt-expert-placement-strategy" p={s.get(S.flagA)} anchor="middle" op={s.get(S.flagAOp)} size={26} />
      <TypedFlag x={CX} y={WALL.y0 + WALL_H + 60} text="--init-expert-location" p={s.get(S.flagB)} anchor="middle" op={s.get(S.flagBOp)} size={26} />

      {/* line 1: the 50% row */}
      {s.get(S.bench50) > 0.001 && (
        <g opacity={clamp01(s.get(S.bench50) * 2)}>
          <Txt x={RX} y={196} size={24} color={INK} weight={700}>
            at 50% of seats
          </Txt>
          <Txt x={RX} y={226} size={22} color={MUTED}>
            tokens per second
          </Txt>
          {AT50.map((b, i) => {
            const y = 262 + i * 58;
            const w = (b.v / 80) * 230 * smooth(clamp01(s.get(S.bench50) * 1.4 - i * 0.12));
            const col = STRAT_COLOR[b.key];
            const hi = b.key === 'uniform' ? s.get(S.slowest) : 0;
            return (
              <g key={b.key}>
                <Txt x={RX} y={y} size={22} color={col} weight={b.key === 'uniform' ? 700 : 500}>
                  {NAMES[b.key]}
                </Txt>
                <Txt x={RX + 230} y={y} size={22} anchor="end" color={INK} weight={600}>
                  {b.v.toFixed(2)}
                </Txt>
                <rect x={RX} y={y + 8} width={w} height={16} rx={6} fill={col} />
                {hi > 0.001 && <rect x={RX - 5} y={y - 22} width={240} height={52} rx={10} fill="none" stroke={INK} strokeWidth={2.5} opacity={hi} />}
              </g>
            );
          })}
        </g>
      )}

      {/* line 2: the receipt */}
      <Receipt
        x={lerp(-260, 1020, smooth(s.get(S.receipt)))}
        y={170}
        k={1}
        op={clamp01(s.get(S.receipt) * 3)}
        stamp={s.get(S.stamp)}
        id={ID}
      />
      {s.get(S.receipt) > 0.6 && (
        <Txt x={1120} y={474} size={22} anchor="middle" color={MUTED} op={clamp01((s.get(S.receipt) - 0.6) * 2.5)}>
          which experts fired,
        </Txt>
      )}
      {s.get(S.receipt) > 0.6 && (
        <Txt x={1120} y={502} size={22} anchor="middle" color={MUTED} op={clamp01((s.get(S.receipt) - 0.6) * 2.5)}>
          in an earlier run
        </Txt>
      )}

      {/* lines 3-5: the big meter, computed from the drawn rings */}
      {s.get(S.meter) > 0.001 && (
        <g opacity={s.get(S.meter)}>
          <Txt x={M.x + M.w / 2} y={M.top - 48} size={24} anchor="middle" weight={600}>
            heat captured
          </Txt>
          <Txt x={M.x + M.w / 2} y={M.top - 20} size={24} anchor="middle" weight={600}>
            on the card
          </Txt>
          <rect x={M.x} y={M.top} width={M.w} height={M.h} rx={20} fill="#ffffff" fillOpacity={0.05} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={2} />

          <rect x={M.x + 6} y={meterY(meterV) + 6} width={M.w - 12} height={Math.max(0, M.h * meterV - 12)} rx={14} fill={HOT} />
          <rect x={M.x + 6} y={meterY(meterV) + 6} width={M.w - 12} height={Math.max(0, M.h * meterV - 12)} rx={14} fill={`url(#${ID}-tank)`} />
          {(
            [
              ['uniform', S.ghostU, CAP.uniform],
              ['frequency', S.ghostF, CAP.frequency],
              ['front', S.ghostFr, CAP.front],
            ] as const
          ).map(([k, ch, v]) => {
            const o = s.get(ch);
            if (o <= 0.001) return null;
            const y = meterY(v);
            const dy = k === 'front' ? -16 : k === 'uniform' ? 18 : 0;
            return (
              <g key={k} opacity={o}>
                <line x1={M.x - 10} x2={M.x + M.w + 10} y1={y} y2={y} stroke={STRAT_COLOR[k]} strokeWidth={4} strokeLinecap="round" />
                <line x1={M.x - 16} y1={y + dy} x2={M.x - 8} y2={y} stroke={STRAT_COLOR[k]} strokeWidth={2} />
                <Txt x={M.x - 20} y={y + 8 + dy} size={22} anchor="end" color={STRAT_COLOR[k]} weight={700}>
                  {`${Math.round(v * 100)}%`}
                </Txt>
              </g>
            );
          })}
          {s.get(S.gap) > 0.001 && (
            <g opacity={s.get(S.gap)}>
              <path
                d={`M${M.x + M.w + 18},${meterY(CAP.uniform)} h10 V${meterY(CAP.frequency)} h-10`}
                fill="none"
                stroke={INK}
                strokeWidth={2.5}
                strokeDasharray={`${400 * s.get(S.gap)} 400`}
              />
            </g>
          )}
          {s.get(S.baseline) > 0.001 && (
            <g opacity={s.get(S.baseline)}>
              <line
                x1={M.x - 10}
                x2={M.x - 10 + (M.w + 20) * smooth(s.get(S.baseline))}
                y1={meterY(CAP.random)}
                y2={meterY(CAP.random)}
                stroke={STRAT_COLOR.random}
                strokeWidth={4}
                strokeDasharray="8 5"
              />
              <Txt x={M.x - 20} y={meterY(CAP.random) + 6} size={22} anchor="end" color={STRAT_COLOR.random} weight={700}>
                baseline
              </Txt>
            </g>
          )}
          {s.get(S.skewTag) > 0.001 && (
            <Txt x={1236} y={M.top + M.h + 42} size={22} anchor="end" color={MUTED} op={s.get(S.skewTag)}>
              with skewed traffic
            </Txt>
          )}
          {s.get(S.control) > 0.001 && (
            <Txt x={1236} y={M.top + M.h + 42} size={24} anchor="end" color={MUTED} op={s.get(S.control)}>
              control group
            </Txt>
          )}
        </g>
      )}

      {/* line 4 tags */}
      <Txt x={CX} y={WALL.y0 + WALL_H + 56} size={26} anchor="middle" color={STRAT_COLOR.front} weight={600} op={s.get(S.tags4)}>
        {s.get(S.tags4b) > 0.5 ? 'for testing, or specific workloads' : 'for testing'}
      </Txt>

      {/* line 5: seed 42 */}
      {s.get(S.die) > 0.001 && (
        <g opacity={clamp01(s.get(S.die))} transform={`translate(${CX - 150},${WALL.y0 + WALL_H + 50})`}>
          <g transform={`rotate(${(1 - clamp01(s.get(S.die))) * -90 + 8 * Math.sin(life * 40)})`}>
            <rect x={-20} y={-20} width={40} height={40} rx={8} fill={INK} />
            {[
              [-9, -9],
              [9, 9],
              [0, 0],
              [9, -9],
              [-9, 9],
            ].map(([dx, dy], i) => (
              <circle key={i} cx={dx} cy={dy} r={3.5} fill="#1b1f2b" />
            ))}
          </g>
          <Txt x={36} y={10} size={28} weight={700} color={STRAT_COLOR.random}>
            seed 42
          </Txt>
          <Txt x={170} y={10} size={24} color={MUTED} op={s.get(S.same)}>
            same deal every run
          </Txt>
        </g>
      )}

      {/* line 6: four bars at 80% */}
      {bars > 0.001 && (
        <g>
          <line x1={630} x2={1220} y1={BASE} y2={BASE} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
          <Txt x={925} y={96} size={30} anchor="middle" weight={700} op={s.get(S.title80)}>
            at 80% of experts on the card
          </Txt>
          <Txt x={925} y={128} size={22} anchor="middle" color={MUTED} op={s.get(S.unit)}>
            tokens per second · Qwen3-Next-80B, 4x RTX 4090
          </Txt>
          <Txt x={925} y={BASE + 76} size={24} anchor="middle" color={HOT} weight={600} op={s.get(S.everyRatio)}>
            top static strategy at every ratio, 10–100%
          </Txt>
          {AT80.map((b, i) => {
            const grow = b.key === 'frequency' ? bars : barsOthers;
            const h = b.v * SC * smooth(grow);
            const col = STRAT_COLOR[b.key];
            const showV = b.key === 'frequency' ? s.get(S.valF) : s.get(S.valR);
            return (
              <g key={b.key} opacity={clamp01(grow * 3)}>
                <rect x={bx(i)} y={BASE - h} width={BW} height={h} rx={10} fill={col} />
                <rect x={bx(i)} y={BASE - h} width={BW} height={h} rx={10} fill={`url(#${ID}-tank)`} />
                <Txt x={bx(i) + BW / 2} y={BASE + 34} size={22} anchor="middle" color={col} weight={600}>
                  {NAMES[b.key]}
                </Txt>
                <Txt x={bx(i) + BW / 2} y={BASE - h - 14} size={b.key === 'frequency' ? 34 : 28} anchor="middle" weight={800} op={showV}>
                  {b.v.toFixed(2)}
                </Txt>
              </g>
            );
          })}
        </g>
      )}

      {/* line 7: boot and the question */}
      {boot > 0.001 && (
        <g opacity={clamp01(boot)}>
          <g transform={`translate(${WALL.x0 + WALL_W - 210},${WALL.y0 - 92}) scale(${1.3 - 0.3 * clamp01(boot)})`}>
            <circle r={16} fill="none" stroke={INK} strokeWidth={3} />
            <path d="M0,-9 V0 L7,5" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          </g>
          <Txt x={WALL.x0 + WALL_W} y={WALL.y0 - 84} size={24} weight={700} anchor="end">
            decided at boot
          </Txt>
        </g>
      )}
      {s.get(S.question) > 0.001 && (
        <g opacity={s.get(S.question)}>
          <Txt x={PC} y={280} size={36} anchor="middle" weight={800} color={GREEN}>
            while the
          </Txt>
          <Txt x={PC} y={326} size={36} anchor="middle" weight={800} color={GREEN}>
            server runs?
          </Txt>
        </g>
      )}
    </>
  );
}

export const vizScene = () => scene;

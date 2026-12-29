// The Loop That Went Deep, chapter 4: the paper's GPT-2 results: two loss charts whose curves part as loops are added,
// the eight-task bars, and a gap that the table cannot split.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BLOCKS,
  Backdrop,
  CastDefs,
  Cross,
  GOOD,
  GREY,
  Glow,
  RED,
  RULE,
  SIGNAL,
  SOFT,
  Slab,
  TEXT,
  Txt,
  WARM,
  clamp01,
  lerp,
  mono,
  span,
  stag,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'arxiv-deeploop-4';
const D = voice.duration;

// ── reported by the paper (Table 1, Table 2); one training run per cell ──────────────────────────────────────
const LOOPS = [1, 3, 5, 7];
type Panel = { name: string; base: number[]; dl: number[]; gaps: string[]; lo: number; hi: number; x: number };
const PANELS: Panel[] = [
  { name: 'GPT-2 small', base: [2.8627, 2.8077, 2.791, 2.77], dl: [2.8631, 2.7917, 2.7679, 2.7514], gaps: ['0.0160', '0.0231', '0.0186'], lo: 2.74, hi: 2.88, x: 80 },
  { name: 'GPT-2 medium', base: [2.6253, 2.5779, 2.564, 2.5558], dl: [2.6264, 2.5627, 2.5444, 2.528], gaps: ['0.0153', '0.0196', '0.0278'], lo: 2.51, hi: 2.65, x: 660 },
];
const TASKS = ['ARC-C', 'ARC-E', 'HellaS.', 'OBQA', 'PIQA', 'SciQ', 'SIQA', 'Wino.'];
const ZERO = { base: [32.34, 69.4, 40.61, 24.4, 70.67, 89.2, 39.66, 57.3], dl: [33.11, 69.65, 41.83, 25.6, 70.57, 90.3, 40.94, 59.04], avg: ['52.95', '53.88'], gain: '+0.93', avgN: [52.95, 53.88] };
const ONE = { base: [34.22, 70.54, 40.87, 27.8, 71.33, 92.1, 41.3, 58.8], dl: [35.15, 70.96, 41.83, 28.8, 70.51, 92.4, 42.53, 59.43], avg: ['54.62', '55.20'], gain: '+0.58', avgN: [54.62, 55.2] };

// ── times ──────────────────────────────────────────────────────────────────
const t = {
  real: voice.on(0, 'real scale'),
  gpt: voice.on(0, 'G P T'),
  small: voice.on(0, 'small'),
  medium: voice.on(0, 'medium'),
  fifty: voice.on(0, 'fifty billion'),
  one: voice.on(0, 'one'),
  three: voice.on(0, 'three'),
  five: voice.on(0, 'five'),
  seven: voice.on(0, 'seven'),
  reported: voice.on(0, 'reported'),
  l1: voice.at(1),
  noBlock: voice.on(1, 'no block'),
  indist: voice.on(1, 'indistinguishable'),
  fourTT: voice.on(1, 'four ten-thousandths'),
  thousandth: voice.on(1, 'one thousandth'),
  neutral: voice.on(1, 'Neutral'),
  l2: voice.at(2),
  gapOpens: voice.on(2, 'gap opens'),
  atSeven: voice.on(2, 'At seven'),
  p019: voice.on(2, 'point zero one nine'),
  p028: voice.on(2, 'point zero two eight'),
  l3: voice.at(3),
  widening: voice.on(3, 'keeps widening'),
  worst: voice.on(3, 'worst case'),
  l4: voice.at(4),
  eightTask: voice.on(4, 'eight-task'),
  zeroShot: voice.on(4, 'zero-shot average'),
  winning: voice.on(4, 'winning'),
  l5: voice.at(5),
  fiftyFour: voice.on(5, 'fifty-four'),
  l6: voice.at(6),
  scaling: voice.on(6, 'scaling rule'),
  noGates: voice.on(6, 'no gates'),
  preNorm: voice.on(6, 'pre-norm baseline'),
  layout: voice.on(6, 'changes the block layout'),
  before: voice.on(6, 'set before training'),
  l7: voice.at(7),
  separate: voice.on(7, 'cannot separate'),
  sqrt: voice.on(7, 'square root'),
  newLayout: voice.on(7, 'new layout'),
  sweep: voice.on(7, 'loop-three sweep'),
};
const LOOP_T = [t.one, t.three, t.five, t.seven];

// ── chart geometry ─────────────────────────────────────────────────────────
const PW = 540;
const PLOT_Y0 = 176;
const PLOT_Y1 = 420;
const px = (p: Panel, r: number) => p.x + 96 + ((r - 1) / 6) * (PW - 150);
const py = (p: Panel, v: number) => lerp(PLOT_Y1, PLOT_Y0, (v - p.lo) / (p.hi - p.lo));
const NAT_PX = (PLOT_Y1 - PLOT_Y0) / 0.14;

// ── bar geometry ───────────────────────────────────────────────────────────
const BAR_Y0 = 448; // zero
const BAR_K = 3.1; // px per accuracy point (100 → 310 px)
const barX = (i: number) => 120 + i * 92;
const AVG_X = [1000, 1090];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function MiniLoop({ id, x, y, k, opacity }: { id: string; x: number; y: number; k: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${k})`}>
      {[0, 1, 2].map((b) => (
        <Slab key={b} id={id} x={0} y={60 - b * 60} w={150} h={46} color={BLOCKS[b]} />
      ))}
      <path d="M0,-96 L76,-96 A30,30 0 0 1 106,-66 L106,66 A30,30 0 0 1 76,96 L0,96" fill="none" stroke={SIGNAL} strokeWidth={5} strokeDasharray="12 10" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── line 0: one loop, then two models, fed tokens; the charts arrive with their first points ──
  const split = win(T, t.gpt - 0.1, 1.2, ease.move);
  const iconsO = 1 - win(T, t.one - 0.2, 0.6);
  const tokensO = span(T, t.fifty - 0.1, t.one - 0.2, 0.4, 0.5);
  const fiftyLbl = span(T, t.fifty - 0.1, t.l1, 0.5, 0.4);
  const axesP = win(T, t.one - 0.15, 0.6, ease.draw);
  const ptO = (k: number) => win(T, LOOP_T[k] - 0.1, 0.35, ease.pop);
  const lineP = win(T, t.seven + 0.4, 1.0, ease.draw);
  const reportLbl = span(T, t.reported - 0.1, t.l1 + 0.5, 0.5, 0.4);

  // panels: both until line 4; back in line 6 as the medium alone, larger
  const panelsOut = win(T, t.l4 - 0.1, 0.8, ease.move);
  const panelsBack = win(T, t.l6 - 0.1, 1.0, ease.move);
  const chartO = T < t.l6 - 0.1 ? axesP * (1 - panelsOut) : panelsBack;

  // line 1: magnifier insets at one loop
  const insetO = span(T, t.indist - 0.2, t.l2 + 1.0, 0.6, 0.5);
  const sumS = win(T, t.fourTT - 0.1, 0.5);
  const sumM = win(T, t.thousandth - 0.1, 0.5);
  const noRevisit = span(T, t.noBlock - 0.1, t.l2 + 0.3, 0.5, 0.4);
  const runLbl = span(T, t.neutral - 0.1, t.l3, 0.5, 0.4);

  // line 2–3: gap bars
  const gap7 = (i: number) => win(T, (i === 0 ? t.p019 : t.p028) - 0.15, 0.7, ease.move);
  const sum7 = (i: number) => span(T, (i === 0 ? t.p019 : t.p028) - 0.1, t.l3 + 0.2, 0.5, 0.4);
  const gapsAll = win(T, t.widening - 0.1, 1.4, ease.linear);
  const glowOpen = span(T, t.gapOpens - 0.1, t.p019, 0.4, 0.5);
  const worstO = span(T, t.worst - 0.1, t.l4 - 0.1, 0.5, 0.4);

  // lines 4–5: bars
  const barsO = Math.min(win(T, t.l4 + 0.3, 0.6), 1 - win(T, t.l6 - 0.2, 0.6));
  const barsGrow = win(T, t.eightTask - 0.1, 1.6, ease.linear);
  const oneShot = win(T, t.l5 - 0.05, 1.1, ease.move);
  const avgO = win(T, t.zeroShot - 0.1, 0.6);
  const winsP = win(T, t.winning - 0.1, 1.2, ease.linear);

  // lines 6–7: the medium chart alone, the two layouts, the split gap, the sweep
  const cardDL = span(T, t.scaling - 0.1, t.l7 + 0.3, 0.6, 0.5);
  const cardBase = span(T, t.preNorm - 0.1, t.l7 + 0.3, 0.6, 0.5);
  const noGates = span(T, t.noGates - 0.1, t.l7 + 0.3, 0.5, 0.5);
  const layoutHi = span(T, t.layout - 0.1, t.l7 + 0.3, 0.4, 0.5);
  const stamp = win(T, t.before - 0.1, 0.45, ease.pop) * (1 - win(T, t.l7 + 0.3, 0.5));
  const splitO = win(T, t.separate - 0.1, 0.6);
  const sqrtLbl = win(T, t.sqrt - 0.1, 0.5);
  const layLbl = win(T, t.newLayout - 0.1, 0.5);
  const thumb = win(T, t.sweep - 0.2, 0.9, ease.move);
  const tagsO = span(T, t.scaling - 0.1, t.l7 + 0.3, 0.5, 0.5);

  // in line 6 the medium chart takes the left, larger
  const mK = lerp(1, 1.18, panelsBack);
  const mDX = lerp(0, 56 - 660 * 1.18, panelsBack);
  const mDY = lerp(0, -40, panelsBack);

  const chart = (p: Panel, i: number, opacity: number) => {
    if (opacity <= 0.01) return null;
    const isMedium = i === 1;
    const xf = T >= t.l6 - 0.1 && isMedium ? `translate(${mDX},${mDY}) scale(${mK})` : undefined;
    const vis = T < t.l6 - 0.1 || isMedium;
    if (!vis) return null;
    const ticks = [p.lo + 0.02, p.lo + 0.07, p.lo + 0.12];
    const pts = (vals: number[]) => vals.map((v, k) => [px(p, LOOPS[k]), py(p, v)] as [number, number]);
    const bp = pts(p.base);
    const dp = pts(p.dl);
    const lineFull = T > t.l6 - 0.1 ? 1 : lineP;
    const path = (q: [number, number][]) => `M${q.map((a) => `${a[0].toFixed(1)},${a[1].toFixed(1)}`).join(' L')}`;
    const ptOp = (k: number) => (T > t.l6 - 0.1 ? 1 : ptO(k));
    // gap bars at 3, 5, 7 loops
    const gapBar = (k: number) => {
      if (T > t.l6 - 0.1) return k === 3 ? 1 : 0;
      if (k === 3) return Math.max(gap7(i), stag(gapsAll, 2, 3, 1.2));
      return stag(gapsAll, k - 1, 3, 1.2);
    };
    const dimSmall = !isMedium && T > t.widening ? 0.55 + 0.45 * (1 - win(T, t.widening, 0.6)) : 1;
    return (
      <g key={p.name} opacity={opacity} transform={xf}>
        <rect x={p.x} y={110} width={PW} height={382} rx={22} fill="#0b1220" opacity={0.5} stroke="#26324a" strokeWidth={1.5} />
        <Txt x={p.x + PW / 2} y={140} size={32} weight={700}>{p.name}</Txt>
        <line x1={p.x + 60} y1={PLOT_Y1} x2={p.x + 60 + (PW - 90) * axesP} y2={PLOT_Y1} stroke={SOFT} strokeWidth={2.5} />
        <line x1={p.x + 60} y1={PLOT_Y1} x2={p.x + 60} y2={PLOT_Y1 - (PLOT_Y1 - PLOT_Y0 + 10) * axesP} stroke={SOFT} strokeWidth={2.5} />
        {ticks.map((v) => (
          <line key={v} x1={p.x + 60} y1={py(p, v)} x2={p.x + PW - 30} y2={py(p, v)} stroke="#334155" strokeWidth={1} strokeDasharray="4 6" opacity={axesP} />
        ))}
        {/* scale bar: 0.05 nats, the same in both charts */}
        <g opacity={axesP}>
          <line x1={p.x + 34} y1={PLOT_Y0 + 4} x2={p.x + 34} y2={PLOT_Y0 + 4 + 0.05 * NAT_PX} stroke={SOFT} strokeWidth={3} />
          <line x1={p.x + 28} y1={PLOT_Y0 + 4} x2={p.x + 40} y2={PLOT_Y0 + 4} stroke={SOFT} strokeWidth={2} />
          <line x1={p.x + 28} y1={PLOT_Y0 + 4 + 0.05 * NAT_PX} x2={p.x + 40} y2={PLOT_Y0 + 4 + 0.05 * NAT_PX} stroke={SOFT} strokeWidth={2} />
          <Txt x={p.x + 34} y={PLOT_Y0 + 0.05 * NAT_PX + 28} size={20} color={SOFT} opacity={i === 0 ? 1 : 0}>0.05</Txt>
        </g>
        {LOOPS.map((r, k) => (
          <Txt key={r} x={px(p, r)} y={PLOT_Y1 + 24} size={22} color={SOFT} opacity={ptOp(k)}>{r}</Txt>
        ))}
        {/* gap bars */}
        <g opacity={dimSmall}>
          {[1, 2, 3].map((k) => {
            const u = gapBar(k);
            if (u <= 0) return null;
            const yTop = bp[k][1];
            const yBot = lerp(bp[k][1], dp[k][1], u);
            const splitHere = isMedium && k === 3 && splitO > 0;
            const wob = 0.5 + 0.28 * Math.sin(T * 1.6);
            const ySplit = lerp(yTop, dp[k][1], wob);
            return (
              <g key={`g${k}`}>
                <rect x={bp[k][0] - 9} y={yTop} width={18} height={Math.max(0, yBot - yTop)} rx={4} fill={RULE} opacity={0.38} />
                <rect x={bp[k][0] - 9} y={yTop} width={18} height={Math.max(0, yBot - yTop)} rx={4} fill="none" stroke={RULE} strokeWidth={2} />
                {splitHere && (
                  <g opacity={splitO}>
                    <rect x={bp[k][0] - 9} y={yTop} width={18} height={ySplit - yTop} rx={4} fill={WARM} opacity={0.5} />
                    <line x1={bp[k][0] - 16} y1={ySplit} x2={bp[k][0] + 16} y2={ySplit} stroke="#fff7ed" strokeWidth={3} strokeDasharray="5 4" />
                    <Txt x={bp[k][0] - 24} y={ySplit} size={30} weight={800} color={TEXT} anchor="end">?</Txt>
                  </g>
                )}
                {T > t.widening - 0.1 && T < t.l4 && (
                  <Txt x={bp[k][0]} y={dp[k][1] + 24} size={20} color={RULE} opacity={u}>
                    {p.gaps[k - 1]}
                  </Txt>
                )}
              </g>
            );
          })}
        </g>
        {/* curves */}
        {lineFull > 0 && (
          <g>
            <path d={path(bp)} fill="none" stroke={GREY} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - lineFull} />
            <path d={path(dp)} fill="none" stroke={RULE} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - lineFull} />
          </g>
        )}
        {LOOPS.map((_, k) => (
          <g key={`p${k}`} opacity={ptOp(k)}>
            <circle cx={bp[k][0]} cy={bp[k][1]} r={7} fill={GREY} />
            <circle cx={dp[k][0]} cy={dp[k][1]} r={7} fill={RULE} />
          </g>
        ))}
        {/* line 1: magnified view of the 1-loop pair */}
        {insetO > 0 && T < t.l4 && (
          <g opacity={insetO}>
            <line x1={bp[0][0]} y1={bp[0][1] + 10} x2={p.x + 150} y2={298} stroke={SOFT} strokeWidth={1.5} strokeDasharray="4 4" />
            <circle cx={bp[0][0]} cy={bp[0][1]} r={15} fill="none" stroke={SOFT} strokeWidth={2} />
            <circle cx={p.x + 150} cy={350} r={52} fill="#0b1220" stroke={SOFT} strokeWidth={2.5} />
            {(() => {
              const mag = 40;
              const gap = (p.dl[0] - p.base[0]) * NAT_PX * mag;
              const cy = 350;
              return (
                <g>
                  <circle cx={p.x + 140} cy={cy - gap / 2} r={10} fill={RULE} />
                  <circle cx={p.x + 160} cy={cy + gap / 2} r={10} fill={GREY} />
                  <line x1={p.x + 180} y1={cy - gap / 2} x2={p.x + 180} y2={cy + gap / 2} stroke={RED} strokeWidth={3} />
                </g>
              );
            })()}
            <Txt x={p.x + 214} y={312} size={20} color={SOFT} opacity={i === 0 ? 1 : 0}>× 40</Txt>
            <Txt x={p.x + PW / 2} y={470} size={24} color={RED} weight={700} opacity={i === 0 ? sumS : sumM} font={mono}>
              {i === 0 ? '2.8631 − 2.8627 = 0.0004' : '2.6264 − 2.6253 = 0.0011'}
            </Txt>
          </g>
        )}
        {/* line 2: sums at seven loops */}
        <Txt x={p.x + PW - 36} y={196} size={24} color={RULE} weight={700} anchor="end" font={mono} opacity={sum7(i)}>
          {i === 0 ? '2.7700 − 2.7514 = 0.0186' : '2.5558 − 2.5280 = 0.0278'}
        </Txt>
        {glowOpen > 0 && <Glow x={bp[3][0]} y={(bp[3][1] + dp[3][1]) / 2} r={60} color={RULE} opacity={glowOpen} />}
        {/* line 6–7: tags on the two curves (medium) */}
        {isMedium && tagsO > 0 && (
          <g opacity={tagsO}>
            <Txt x={bp[1][0] - 10} y={bp[1][1] - 26} size={22} color={GREY} anchor="start">pre-norm block</Txt>
            <Txt x={dp[1][0] + 4} y={dp[2][1] + 36} size={22} color={RULE} anchor="start">DeepLoop block + rule</Txt>
          </g>
        )}
        {isMedium && splitO > 0 && (
          <g opacity={splitO}>
            <Txt x={bp[3][0] + 22} y={bp[3][1] + 4} size={22} color={WARM} anchor="start" opacity={sqrtLbl}>square root?</Txt>
            <Txt x={bp[3][0] + 22} y={dp[3][1] - 4} size={22} color={RULE} anchor="start" opacity={layLbl}>new layout?</Txt>
            <Txt x={bp[3][0]} y={bp[3][1] - 26} size={24} color={TEXT} weight={700} anchor="middle">0.0278</Txt>
          </g>
        )}
      </g>
    );
  };

  // the bars: 0-shot, morphing to 1-shot
  const vals = (k: 'base' | 'dl', j: number) => lerp(ZERO[k][j], ONE[k][j], oneShot);
  const avgVals = [lerp(ZERO.avgN[0], ONE.avgN[0], oneShot), lerp(ZERO.avgN[1], ONE.avgN[1], oneShot)];

  return (
    <g>
      <CastDefs id={UID} />
      <Backdrop id={UID} T={T} />

      {/* line 0: the loop, then two models */}
      <MiniLoop id={UID} x={lerp(600, PANELS[0].x + PW / 2 - 30, split)} y={lerp(300, 300, split)} k={lerp(1.15, 0.7, split)} opacity={iconsO} />
      <MiniLoop id={UID} x={lerp(600, PANELS[1].x + PW / 2 - 30, split)} y={300} k={lerp(1.15, 1.0, split)} opacity={iconsO * win(T, t.gpt - 0.1, 0.3)} />
      <Txt x={PANELS[0].x + PW / 2} y={140} size={32} weight={700} opacity={win(T, t.small - 0.1, 0.4) * iconsO}>GPT-2 small</Txt>
      <Txt x={PANELS[1].x + PW / 2} y={140} size={32} weight={700} opacity={win(T, t.medium - 0.1, 0.4) * iconsO}>GPT-2 medium</Txt>
      {tokensO > 0 &&
        Array.from({ length: 40 }, (_, n) => {
          const side = n % 2;
          const ph = ((T - t.fifty) * 0.9 + n * 0.071) % 1;
          if (ph < 0) return null;
          const tx = PANELS[side].x + PW / 2 - 30;
          const x = lerp(640 + (side ? 14 : -14), tx, ph);
          const y = lerp(70, 300, ph) - Math.sin(ph * Math.PI) * 40;
          return <circle key={n} cx={x} cy={y} r={4} fill={SIGNAL} opacity={tokensO * (1 - ph * 0.6)} />;
        })}
      <Txt x={640} y={64} size={30} color={SIGNAL} opacity={fiftyLbl * (1 - reportLbl)}>50B tokens each</Txt>
      <Txt x={640} y={64} size={30} color={WARM} opacity={reportLbl}>reported by the paper, not re-run</Txt>

      {/* the two charts */}
      {PANELS.map((p, i) => chart(p, i, chartO))}
      <Txt x={640} y={64} size={28} opacity={noRevisit}>1 loop: no block is revisited</Txt>
      <Txt x={640} y={520} size={22} color={SOFT} opacity={runLbl * (T < t.l4 ? 1 : 0)}>loss in nats, lower is better</Txt>
      <Txt x={640} y={64} size={28} color={WARM} opacity={worstO}>the aligned-visit bound: a worst case, not a forecast</Txt>
      <Txt x={640} y={64} size={26} color={SOFT} opacity={span(T, t.l2 + 0.4, t.worst - 0.2, 0.5, 0.3)}>one training run per cell</Txt>

      {/* lines 4–5: eight tasks */}
      {barsO > 0 && (
        <g opacity={barsO}>
          <line x1={80} y1={BAR_Y0} x2={880} y2={BAR_Y0} stroke={SOFT} strokeWidth={2.5} />
          {TASKS.map((name, j) => {
            const u = stag(barsGrow, j, 8, 2);
            const hb = vals('base', j) * BAR_K * u;
            const hd = vals('dl', j) * BAR_K * u;
            const x = barX(j);
            const won = vals('dl', j) > vals('base', j);
            const w = stag(winsP, j, 8, 2);
            return (
              <g key={name}>
                <rect x={x - 32} y={BAR_Y0 - hb} width={30} height={hb} rx={4} fill={GREY} />
                <rect x={x + 2} y={BAR_Y0 - hd} width={30} height={hd} rx={4} fill={RULE} />
                <Txt x={x} y={BAR_Y0 + 24} size={20} color={SOFT}>{name}</Txt>
                {w > 0 && won && <circle cx={x} cy={BAR_Y0 - Math.max(hb, hd) - 20} r={7 * w} fill={GOOD} />}
                {w > 0 && !won && <Cross x={x} y={BAR_Y0 - Math.max(hb, hd) - 20} r={7} p={w} color={RED} width={3.5} />}
              </g>
            );
          })}
          <Txt x={480} y={76} size={28}>
            GPT-2 medium, 7 loops · <tspan fill={WARM}>{oneShot < 0.5 ? '0-shot' : '1-shot'}</tspan>
          </Txt>
          <Txt x={480} y={110} size={24} color={GOOD} opacity={winsP}>teal wins 7 of 8</Txt>
          {/* the averages, to the same zero */}
          {[0, 1].map((k) => {
            const h = avgVals[k] * BAR_K * avgO;
            return (
              <g key={`a${k}`} opacity={avgO}>
                <rect x={AVG_X[k] - 36} y={BAR_Y0 - h} width={72} height={h} rx={6} fill={k === 0 ? GREY : RULE} />
                <Txt x={AVG_X[k]} y={BAR_Y0 - h - 26} size={30} weight={700} color={k === 0 ? TEXT : RULE}>
                  {oneShot < 0.5 ? ZERO.avg[k] : ONE.avg[k]}
                </Txt>
              </g>
            );
          })}
          <Txt x={(AVG_X[0] + AVG_X[1]) / 2} y={BAR_Y0 + 24} size={22} color={SOFT} opacity={avgO}>average</Txt>
          <Txt x={(AVG_X[0] + AVG_X[1]) / 2} y={150} size={56} weight={800} color={WARM} opacity={avgO}>
            {oneShot < 0.5 ? ZERO.gain : ONE.gain}
          </Txt>
          <Txt x={(AVG_X[0] + AVG_X[1]) / 2} y={96} size={22} color={SOFT} opacity={oneShot}>0-shot was +0.93</Txt>
          <g opacity={win(T, t.eightTask + 0.4, 0.5)}>
            <rect x={60} y={150} width={18} height={18} rx={3} fill={GREY} />
            <Txt x={86} y={159} size={20} color={GREY} anchor="start">baseline</Txt>
            <rect x={60} y={180} width={18} height={18} rx={3} fill={RULE} />
            <Txt x={86} y={189} size={20} color={RULE} anchor="start">DeepLoop</Txt>
          </g>
        </g>
      )}

      {/* line 6: the two layouts */}
      <g opacity={cardDL}>
        <rect x={720} y={262} width={500} height={150} rx={18} fill="#0b1220" stroke={RULE} strokeWidth={2.5} />
        <Txt x={970} y={296} size={26} color={RULE} weight={700}>DeepLoop: post-norm + branch norm</Txt>
        <Txt x={970} y={346} size={28} font={mono} color={TEXT}>
          <tspan fill={layoutHi > 0 ? WARM : TEXT}>Norm(</tspan>α·x + f(Norm(x))<tspan fill={layoutHi > 0 ? WARM : TEXT}>)</tspan>
        </Txt>
        <Txt x={970} y={388} size={22} color={GOOD} opacity={noGates}>no gates, no learned scalars</Txt>
      </g>
      <g opacity={cardBase}>
        <rect x={720} y={106} width={500} height={124} rx={18} fill="#0b1220" stroke={GREY} strokeWidth={2.5} />
        <Txt x={970} y={140} size={26} color={GREY} weight={700}>baseline: pre-norm block</Txt>
        <Txt x={970} y={190} size={28} font={mono} color={TEXT}>x + f(Norm(x))</Txt>
      </g>
      {stamp > 0 && (
        <g transform={`translate(970,470) rotate(-4) scale(${lerp(1.5, 1, stamp)})`} opacity={clamp01(stamp * 1.4)}>
          <rect x={-215} y={-26} width={430} height={52} rx={10} fill="none" stroke={WARM} strokeWidth={3} strokeDasharray="10 6" />
          <Txt x={0} y={1} size={28} weight={800} color={WARM}>constants set before training</Txt>
        </g>
      )}

      {/* line 7: the sweep from chapter 3, small */}
      {thumb > 0 && (
        <g opacity={thumb} transform={`translate(${lerp(140, 60, thumb)},0)`}>
          <rect x={760} y={150} width={400} height={250} rx={18} fill="#0b1220" stroke={SOFT} strokeWidth={2} />
          {[0, 1, 2, 3, 4, 5, 6].map((c) => (
            <g key={c}>
              {[0, 1, 2, 3, 4].map((r) => {
                const ok = r < [0, 1, 2, 2, 3, 5, 5][c];
                return ok ? <circle key={r} cx={795 + c * 55} cy={212 + r * 34} r={10} fill={GOOD} /> : <Cross key={r} x={795 + c * 55} y={212 + r * 34} r={7} color={RED} width={3} />;
              })}
            </g>
          ))}
          <Txt x={960} y={440} size={26} color={TEXT}>the loop-three sweep:</Txt>
          <Txt x={960} y={474} size={26} color={WARM}>only the exponent changes</Txt>
        </g>
      )}
      <Txt x={970} y={110} size={28} opacity={splitO * (1 - thumb)}>the table can't tell which</Txt>
    </g>
  );
}
export const vizScene = () => scene;

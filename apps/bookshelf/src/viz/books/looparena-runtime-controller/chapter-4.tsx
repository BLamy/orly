// The Runtime Controller, chapter 4: five Controller bars on a 0–100% track change setting, and stop far short of full
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import { Backlight, C, CastDefs, Check, FONT, Label, Padlock, Tag, Ticket, clamp, lerp, mix, span, stag, textW } from './cast';

const voice = voiceTrack(recording);
const ID = 'looparena-runtime-controller-4';

// ---------------------------------------------------------------- data (results/0.1.0/summary.json)
const NAMES = ['Qwen3.7-Plus', 'DeepSeek-V4-Flash', 'GLM 5.2', 'GPT-5.5', 'Claude Opus 4.8'];
const TYPE1 = [72.22, 77.78, 74.44, 87.78, 76.67];
const TYPE2 = [48.15, 45.68, 37.04, 51.85, 48.15];
const TYPE3 = [23.46, 19.75, 16.05, 24.69, 20.99];
const COST_T3 = [6.891516, 10.238488, 4.861524, 18.836461, 16.819174];
const COST_T2 = [4.29599, 2.103646, 1.633273, 4.998017, 5.874172];
const REF = { fixedT2: 46.91, noneT2: 39.51, bothT3: 18.52 };
// rank order (best first): Type II has Qwen and Opus tied at 48.15
const ORDER2 = [3, 0, 4, 1, 2];
const ORDER3 = [3, 0, 4, 1, 2];

// ---------------------------------------------------------------- geometry
const X0 = 350;
const PX = 7.6; // per percent: 100% ends at 1110
const xPct = (p: number) => X0 + p * PX;
const ROW0 = 150;
const ROWP = 58;
const BAR_H = 38;
const rowY = (i: number) => ROW0 + i * ROWP;
const USD = 30; // px per dollar in the cost view
const RANK = { nx: 560, y0: 176, p: 60, k: 4.6 };
const TRACK = { x0: 160, x1: 1120, y: 270, h: 76 };
const trackX = (p: number) => TRACK.x0 + (p / 100) * (TRACK.x1 - TRACK.x0);

// ---------------------------------------------------------------- timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const tag = tl.channel('tag', 0);
  tl.tween(tag, 1, { at: voice.on(1, 'v0.1.0'), dur: 0.5, ease: ease.enter });

  // line 0: a run must pass two gates, three times per task
  const run = tl.channel('run', 0);
  tl.tween(run, 0.36, { at: 0.1, dur: 2.5, ease: ease.move });
  tl.tween(run, 0.7, { at: voice.on(0, 'control') - 0.3, dur: 1.6, ease: ease.move });
  tl.tween(run, 1, { at: voice.after(0, 'valid') - 0.1, dur: 0.6, ease: ease.move });
  const gates = tl.channel('gates', 0);
  tl.tween(gates, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  const lock1 = tl.channel('lock1', 0);
  tl.tween(lock1, 1, { at: voice.on(0, 'passes'), dur: 0.5, ease: ease.pop });
  const lock2 = tl.channel('lock2', 0);
  tl.tween(lock2, 1, { at: voice.on(0, 'valid'), dur: 0.5, ease: ease.pop });
  const g1lbl = tl.channel('g1lbl', 0);
  tl.tween(g1lbl, 1, { at: voice.on(0, 'task') - 0.1, dur: 0.5, ease: ease.enter });
  const g2lbl = tl.channel('g2lbl', 0);
  tl.tween(g2lbl, 1, { at: voice.on(0, 'and') - 0.1, dur: 0.5, ease: ease.enter });
  const rep = tl.channel('rep', 0);
  tl.tween(rep, 1, { at: voice.on(0, 'three'), dur: 0.8, ease: ease.move });
  const l0 = tl.channel('l0', 1);
  tl.tween(l0, 0, { at: voice.end(0) + 0.3, dur: 0.6, ease: ease.move });

  // line 1: pick one of four; Type I bars
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: voice.on(1, 'exactly') - 0.1, dur: 0.6, ease: ease.enter });
  const pickC = tl.channel('pickC', 0);
  tl.tween(pickC, 1, { at: voice.on(1, 'one'), dur: 0.5, ease: ease.pop });
  tl.tween(cards, 0, { at: voice.on(1, 'five') - 0.6, dur: 0.6, ease: ease.move });
  const title1 = tl.channel('title1', 0);
  tl.tween(title1, 1, { at: voice.on(1, 'Type One'), dur: 0.5, ease: ease.enter });
  const vals = tl.channel<number[]>('vals', [0, 0, 0, 0, 0]);
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.on(1, 'five'), dur: 1.6, ease: ease.linear });
  tl.set(vals, TYPE1, voice.on(1, 'five'));
  const barCol = tl.channel('barCol', C.violet as string);
  tl.tween(barCol, C.t2 as string, { at: voice.on(2, 'become'), dur: 1.0, ease: ease.move });
  tl.tween(barCol, C.t3 as string, { at: voice.on(3, 'complete'), dur: 1.0, ease: ease.move });
  const range1 = tl.channel('range1', 0);
  tl.tween(range1, 1, { at: voice.on(1, 'seventy') - 0.1, dur: 0.6, ease: ease.enter });
  const range1b = tl.channel('range1b', 0);
  tl.tween(range1b, 1, { at: voice.on(1, 'eighty') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(range1, 0, { at: voice.on(2, 'become'), dur: 0.4, ease: ease.move });
  tl.tween(range1b, 0, { at: voice.on(2, 'become'), dur: 0.4, ease: ease.move });

  // line 2: the same rows become Type II strict success
  tl.tween(vals, TYPE2, { at: voice.on(2, 'become'), dur: 1.2, ease: ease.move });
  tl.tween(title1, 0, { at: voice.on(2, 'become'), dur: 0.4, ease: ease.move });
  const title2 = tl.channel('title2', 0);
  tl.tween(title2, 1, { at: voice.on(2, 'Type Two') - 0.1, dur: 0.5, ease: ease.enter });
  const strict = tl.channel('strict', 0);
  tl.tween(strict, 1, { at: voice.on(2, 'Strict'), dur: 0.5, ease: ease.enter });
  const valLbl = tl.channel('valLbl', 0);
  tl.tween(valLbl, 1, { at: Math.max(voice.on(2, 'Type Two') + 0.4, voice.on(2, 'become') + 1.25), dur: 0.6, ease: ease.enter });
  const chip = tl.channel('chip', 0);
  tl.tween(chip, 1, { at: voice.on(2, 'one fixed') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(chip, 0, { at: voice.on(3, 'Switch'), dur: 0.5, ease: ease.move });

  // line 3: Type III strict success, a narrow band
  tl.tween(vals, TYPE3, { at: voice.on(3, 'complete'), dur: 1.4, ease: ease.move });
  tl.tween(valLbl, 0, { at: voice.on(3, 'Switch'), dur: 0.4, ease: ease.move });
  tl.tween(title2, 0, { at: voice.on(3, 'Switch'), dur: 0.4, ease: ease.move });
  tl.tween(strict, 0, { at: voice.on(3, 'Switch'), dur: 0.4, ease: ease.move });
  const title3 = tl.channel('title3', 0);
  tl.tween(title3, 1, { at: voice.on(3, 'Type Three') - 0.1, dur: 0.5, ease: ease.enter });
  const range3 = tl.channel('range3', 0);
  tl.tween(range3, 1, { at: voice.on(3, 'sixteen') - 0.1, dur: 0.6, ease: ease.enter });
  const range3b = tl.channel('range3b', 0);
  tl.tween(range3b, 1, { at: voice.on(3, 'twenty') - 0.1, dur: 0.6, ease: ease.enter });
  const bars = tl.channel('bars', 1);
  tl.tween(bars, 0, { at: voice.end(3) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(range3, 0, { at: voice.end(3) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(range3b, 0, { at: voice.end(3) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(title3, 0, { at: voice.end(3) + 0.4, dur: 0.5, ease: ease.move });

  // line 4: reference policies
  const refT = tl.channel('refT', 0);
  tl.tween(refT, 1, { at: voice.on(4, 'fixed') - 0.1, dur: 0.6, ease: ease.enter });
  const refS = tl.channel('refS', 0);
  tl.tween(refS, 1, { at: voice.on(4, 'fixed') - 0.1, dur: 1.2, ease: ease.move });
  const beats = tl.channel('beats', 0);
  tl.tween(beats, 1, { at: voice.on(4, 'six'), dur: 0.5, ease: ease.pop });
  const refF = tl.channel('refF', 0);
  tl.tween(refF, 1, { at: voice.on(4, 'full'), dur: 1.0, ease: ease.move });
  const both = tl.channel('both', 0);
  tl.tween(both, 1, { at: voice.on(4, 'fifteen') - 0.1, dur: 0.6, ease: ease.enter });
  const swingC = tl.channel('swingC', 0);
  tl.tween(swingC, 1, { at: voice.on(4, 'Check'), dur: 0.9, ease: ease.move });
  const l4 = tl.channel('l4', 1);
  tl.tween(l4, 0, { at: voice.end(4) + 0.3, dur: 0.6, ease: ease.move });

  // line 5: paired cost bars, -64.4%
  const cost = tl.channel('cost', 0);
  tl.tween(cost, 1, { at: voice.on(5, 'paired'), dur: 1.0, ease: ease.move });
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: voice.on(5, 'reduces'), dur: 1.4, ease: ease.move });
  const badge = tl.channel('badge', 0);
  tl.tween(badge, 1, { at: voice.on(5, 'sixty'), dur: 0.6, ease: ease.pop });
  const l5 = tl.channel('l5', 1);
  tl.tween(l5, 0, { at: voice.end(5) + 0.3, dur: 0.6, ease: ease.move });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: voice.on(1, 'five') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(names, 0, { at: voice.end(3) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(names, 1, { at: voice.on(5, 'paired'), dur: 0.6, ease: ease.enter });

  // line 6: rank columns and rho
  const rank = tl.channel('rank', 0);
  tl.tween(rank, 1, { at: voice.on(6, 'ordering'), dur: 1.2, ease: ease.move });
  const right = tl.channel('right', 0);
  tl.tween(right, 1, { at: voice.on(6, 'tracks'), dur: 1.0, ease: ease.move });
  const rho = tl.channel('rho', 0);
  tl.tween(rho, 1, { at: voice.on(6, 'zero') - 0.1, dur: 0.6, ease: ease.pop });
  const rhoNote = tl.channel('rhoNote', 0);
  tl.tween(rhoNote, 1, { at: voice.on(6, 'Spearman'), dur: 0.5, ease: ease.enter });
  const l6 = tl.channel('l6', 1);
  tl.tween(l6, 0, { at: voice.end(6) + 0.4, dur: 0.6, ease: ease.move });

  // line 7: the best full-task result on a 0-100 track
  const best = tl.channel('best', 0);
  tl.tween(best, 1, { at: voice.on(7, 'strongest') - 0.3, dur: 1.0, ease: ease.move });
  const bestBar = tl.channel('bestBar', 0);
  tl.tween(bestBar, 1, { at: voice.on(7, 'result') - 0.2, dur: 1.0, ease: ease.move });
  const quarter = tl.channel('quarter', 0);
  tl.tween(quarter, 1, { at: voice.on(7, 'fewer'), dur: 0.6, ease: ease.enter });
  const l7 = tl.channel('l7', 1);
  tl.tween(l7, 0, { at: voice.end(7) + 0.3, dur: 0.6, ease: ease.move });

  // line 8: Type III bars at full scale; task, evidence, Contract, evaluator
  const fin = tl.channel('fin', 0);
  tl.tween(fin, 1, { at: voice.at(8) - 0.2, dur: 1.0, ease: ease.move });
  const chips = [voice.on(8, 'Task'), voice.on(8, 'evidence'), voice.on(8, 'Contract'), voice.on(8, 'evaluator')].map((at, i) => {
    const c = tl.channel(`chip${i}`, 0);
    tl.tween(c, 1, { at: at - 0.05, dur: 0.45, ease: ease.pop });
    return c;
  });
  const meas = tl.channel('meas', 0);
  tl.tween(meas, 1, { at: voice.on(8, 'measurable') - 0.1, dur: 0.6, ease: ease.enter });
  const unsolved = tl.channel('unsolved', 0);
  tl.tween(unsolved, 1, { at: voice.on(8, 'how much') - 0.1, dur: 0.8, ease: ease.draw });

  return {
    tl, life, tag, barCol, run, gates, lock1, lock2, g1lbl, g2lbl, rep, l0, cards, pickC, title1, vals, grow, range1, range1b, title2,
    strict, valLbl, chip, title3, range3, range3b, bars, refT, refS, beats, refF, both, swingC, l4, cost, cut, badge, l5, names,
    rank, right, rho, rhoNote, l6, best, bestBar, quarter, l7, fin, chips, meas, unsolved,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------- pieces
function LockGate({ x, y, color, open, opacity }: { x: number; y: number; color: string; open: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <rect x={-62} y={-80} width={16} height={160} rx={6} fill={color} opacity={0.75} />
      <rect x={46} y={-80} width={16} height={160} rx={6} fill={color} opacity={0.75} />
      <rect x={-70} y={-94} width={140} height={20} rx={9} fill={color} />
      <rect x={-66} y={-92} width={132} height={6} rx={3} fill="#fff" opacity={0.3} />
      <rect x={-46} y={-14} width={92 * clamp(1 - open)} height={10} rx={5} fill={color} opacity={0.9} />
      <g transform="translate(0 -122)">
        <Padlock x={0} y={0} s={1.4} color={mix(color, '#ffffff', open * 0.3)} open={open} />
      </g>
    </g>
  );
}

function Bracket({ x0, x1, y, label, p, color = C.text, size = 28 }: { x0: number; y: number; x1: number; label: string; p: number; color?: string; size?: number }) {
  if (p <= 0.001) return null;
  return (
    <g opacity={p}>
      <path d={`M${x0},${y + 14} V${y} H${x1} V${y + 14}`} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" />
      <Label x={(x0 + x1) / 2} y={y - 12} text={label} size={size} color={color} anchor="middle" weight={800} />
    </g>
  );
}

// ---------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const vals = s.get(scene.vals);
  const l0 = n(scene.l0);
  const bars = n(scene.bars);
  const grow = n(scene.grow);
  const cost = n(scene.cost) * n(scene.l5);
  const rank = n(scene.rank);
  const l6 = n(scene.l6);
  const fin = n(scene.fin);
  const best = n(scene.best);
  const l7 = n(scene.l7);
  const namesOp = n(scene.names) * (1 - rank) + fin;
  const axisOp = (bars * Math.max(n(scene.title1), n(scene.title2), n(scene.title3), grow > 0 ? 1 : 0) * (1 - cost)) * (grow > 0 ? 1 : 0) + fin;
  const shimmer = (life * 0.25) % 1;

  // the run token in line 0
  const runP = n(scene.run);
  const runX = lerp(140, 1080, runP);
  const rep = n(scene.rep);

  return (
    <g>
      <CastDefs id={ID} />
      <Backlight id={ID} x={640} y={280} r={560} />
      <Tag x={1240} y={64} text={n(scene.title1) > 0.5 ? 'v0.1.0 release · 90 questions' : 'v0.1.0 release · 27 tasks · 3 repeats'} opacity={n(scene.tag)} />

      {/* line 0: two gates */}
      {l0 > 0 && (
        <g opacity={l0}>
          <line x1={120} y1={300} x2={1160} y2={300} stroke="#2c3650" strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
          <LockGate x={430} y={300} color={C.green} open={n(scene.lock1)} opacity={n(scene.gates)} />
          <LockGate x={850} y={300} color={C.violet} open={n(scene.lock2)} opacity={n(scene.gates)} />
          <Label x={430} y={436} text="pass the task evaluator" size={28} color={C.green} anchor="middle" opacity={n(scene.g1lbl)} />
          <Label x={850} y={436} text="AND follow the protocol" size={28} color={C.violetHi} anchor="middle" opacity={n(scene.g2lbl)} />
          {[0, 1, 2].map((k) => {
            const show = k === 0 ? 1 : rep;
            if (show <= 0) return null;
            const dy = (k - 1) * 46 * rep;
            const blocked1 = n(scene.lock1) < 0.5 && runX > 360;
            return (
              <g key={k} opacity={show} transform={`translate(${runX} ${300 + dy})`}>
                <circle r={34} fill={C.worker} opacity={0.2} />
                <rect x={-34} y={-18} width={68} height={36} rx={18} fill={C.worker} stroke={blocked1 ? C.bad : C.workerHi} strokeWidth={2} />
                <text y={8} textAnchor="middle" fontSize={22} fontWeight={850} fill="#fff" fontFamily={FONT}>
                  run
                </text>
              </g>
            );
          })}
          <Label x={640} y={492} text="27 tasks × 3 repeats = 81 runs" size={32} color={C.text} anchor="middle" opacity={rep} />
        </g>
      )}

      {/* line 1: four Contracts, one picked */}
      {n(scene.cards) > 0 && (
        <g opacity={n(scene.cards)}>
          {[0, 1, 2, 3].map((k) => {
            const picked = k === 2;
            const pc = n(scene.pickC);
            const flash = 0.5 + 0.5 * Math.sin(life * 9 + k);
            return (
              <g key={k} opacity={picked ? 1 : 1 - 0.65 * pc}>
                {picked && pc > 0 && <rect x={344 + k * 150} y={224} width={132} height={112} rx={16} fill="#fff" opacity={0.25 * pc} />}
                <Ticket id={ID} x={350 + k * 150} y={230 - (picked ? 16 * pc : 0)} w={120} h={100} opacity={pc > 0 ? 1 : 0.6 + 0.4 * flash}>
                  <text x={60} y={64} textAnchor="middle" fontSize={40} fontWeight={900} fill="#fff" fontFamily={FONT}>
                    {['A', 'B', 'C', 'D'][k]}
                  </text>
                </Ticket>
              </g>
            );
          })}
          <Label x={640} y={400} text="pick 1 of 4 Contracts" size={32} color={C.violetHi} anchor="middle" opacity={n(scene.pickC)} />
        </g>
      )}

      {/* titles */}
      <Label x={80} y={84} text="Type I · contract accuracy" size={32} color={C.violetHi} opacity={n(scene.title1)} />
      <Label x={80} y={84} text="Type II · strict success" size={32} color={C.t2} opacity={n(scene.title2)} />
      <Label x={470} y={84} text="strict = passed both gates" size={24} color={C.muted} weight={600} opacity={n(scene.strict)} />
      <Label x={80} y={84} text="Type III · full tasks" size={32} color={C.t3} opacity={n(scene.title3) + fin} />
      <Label x={80} y={84} text="fixed = restate the goal, nothing else" size={28} color={C.text} opacity={n(scene.refT) * n(scene.l4)} />
      <Label x={80} y={84} text="paired: slice vs full task" size={30} color={C.text} opacity={cost} />
      <Label x={80} y={84} text="same order, nearly" size={30} color={C.text} opacity={n(scene.rhoNote) * l6} />
      <Label x={80} y={84} text="best full task" size={32} color={C.t3} opacity={best * l7} />

      {/* the 0-100% axis */}
      {axisOp > 0 && (
        <g opacity={clamp(axisOp)}>
          {[0, 25, 50, 75, 100].map((p) => (
            <g key={p}>
              <line x1={xPct(p)} y1={ROW0 - 8} x2={xPct(p)} y2={rowY(4) + BAR_H + 6} stroke="#8da2be" strokeWidth={p === 0 ? 2 : 1} opacity={p === 0 ? 0.6 : 0.18} />
              <Label x={xPct(p)} y={rowY(4) + BAR_H + 36} text={`${p}%`} size={22} color={C.muted} anchor="middle" weight={600} opacity={(1 - fin) * (1 - n(scene.valLbl))} />
            </g>
          ))}
        </g>
      )}

      {/* controller names */}
      {namesOp > 0 &&
        NAMES.map((nm, i) => (
          <Label key={nm} x={X0 - 18} y={rowY(i) + BAR_H / 2 + 9} text={nm} size={26} color={i === 3 ? C.text : '#c9d3e3'} anchor="end" weight={700} opacity={clamp(namesOp)} />
        ))}

      {/* the five bars (Type I / II / III) */}
      {grow > 0 && bars > 0 &&
        vals.map((v, i) => {
          const g = stag(grow, i, 5, 2);
          const w = v * PX * g;
          const y = rowY(i);
          const col = s.get(scene.barCol);
          const lit = Math.max(0, 1 - Math.abs((shimmer * 1.4 - 0.2) - i / 5) * 4) * 0.25;
          return (
            <g key={i} opacity={bars}>
              <rect x={X0} y={y} width={1110 - X0} height={BAR_H} rx={10} fill="#ffffff" opacity={0.035} />
              <rect x={X0} y={y} width={w} height={BAR_H} rx={10} fill={col} />
              <rect x={X0 + 3} y={y + 3} width={Math.max(0, w - 6)} height={BAR_H * 0.38} rx={7} fill="#fff" opacity={0.18 + lit} />
              <Label x={X0 + w + 12} y={y + BAR_H / 2 + 9} text={v.toFixed(2) + '%'} size={24} color={C.text} weight={800} opacity={n(scene.valLbl)} />
            </g>
          );
        })}
      <Label x={X0} y={560} text="the paper’s own set, 160 questions: 43.1% to 61.9%" size={24} color={C.muted} weight={600} opacity={n(scene.range1b)} />
      <Bracket x0={xPct(72.22)} x1={xPct(87.78)} y={126} label="" p={Math.max(n(scene.range1), n(scene.range1b))} color={C.violetHi} />
      <Label x={xPct(72.22) - 10} y={118} text="72.22%" size={28} color={C.violetHi} anchor="end" weight={800} opacity={n(scene.range1)} />
      <Label x={xPct(87.78) + 10} y={118} text="to 87.78%" size={28} color={C.violetHi} weight={800} opacity={n(scene.range1b)} />
      <Bracket x0={xPct(16.05)} x1={xPct(24.69)} y={126} label="" p={Math.max(n(scene.range3), n(scene.range3b))} color={C.t3} />
      <Label x={xPct(16.05) - 10} y={118} text="16.05%" size={28} color={C.t3} anchor="end" weight={800} opacity={n(scene.range3)} />
      <Label x={xPct(24.69) + 10} y={118} text="to 24.69%" size={28} color={C.t3} weight={800} opacity={n(scene.range3b)} />
      {(n(scene.range1) > 0 || n(scene.range3) > 0) && (
        <g>
          {[0, 1, 2, 3, 4].map((i) => {
            const v = n(scene.range1) > 0 ? TYPE1[i] : TYPE3[i];
            const isEnd = n(scene.range1) > 0 ? i === 0 || i === 3 : i === 2 || i === 3;
            if (!isEnd) return null;
            return <line key={i} x1={xPct(v)} y1={140} x2={xPct(v)} y2={rowY(i)} stroke={n(scene.range1) > 0 ? C.violetHi : C.t3} strokeWidth={2} strokeDasharray="4 5" opacity={Math.max(n(scene.range1), n(scene.range3)) * 0.8} />;
          })}
        </g>
      )}

      {/* line 2: one fixed Worker and Reporter for all */}
      {n(scene.chip) > 0 && (
        <g transform={`translate(920 ${200}) scale(${n(scene.chip)})`}>
          <rect x={-20} y={-40} width={320} height={190} rx={18} fill="#141b2c" stroke="#3a4766" strokeWidth={2} />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={10} y={-20 + k * 24} width={50} height={18} rx={5} fill={C.worker} />
          ))}
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={76} y={-20 + k * 24} width={50} height={18} rx={5} fill={C.reporter} fillOpacity={0.15} stroke={C.reporter} strokeDasharray="5 3" strokeWidth={1.5} />
          ))}
          <Padlock x={164} y={14} s={1.2} />
          <text x={10} y={108} fontSize={24} fontWeight={800} fill={C.text} fontFamily={FONT}>
            same Worker + Reporter
          </text>
          <text x={10} y={138} fontSize={22} fontWeight={700} fill={C.goldText} fontFamily={FONT}>
            for all: Qwen3.7-Plus
          </text>
        </g>
      )}

      {/* line 4: reference policies */}
      {n(scene.refT) > 0 && n(scene.l4) > 0 && (
        <g opacity={n(scene.l4)}>
          {[
            { name: 'fixed', slice: REF.fixedT2, y: 150 },
            { name: 'no control', slice: REF.noneT2, y: 300 },
          ].map((r, k) => {
            const ws = r.slice * PX * n(scene.refS);
            const wf = REF.bothT3 * PX * n(scene.refF);
            return (
              <g key={r.name}>
                <Label x={X0 - 18} y={r.y + 52} text={r.name} size={30} color={C.text} anchor="end" weight={800} />
                <rect x={X0} y={r.y} width={ws} height={46} rx={10} fill={C.t2} />
                {k === 0 && n(scene.beats) > 0 && <rect x={X0 - 4} y={r.y - 4} width={ws + 8} height={54} rx={13} fill="none" stroke="#fff" strokeWidth={3} opacity={n(scene.beats)} />}
                <text x={X0 + 14} y={r.y + 31} fontSize={22} fontWeight={800} fill="#08283a" fontFamily={FONT} opacity={span(n(scene.refS), 0.3, 0.8)}>
                  slice
                </text>
                <Label x={X0 + ws + 12} y={r.y + 32} text={`${r.slice.toFixed(2)}%`} size={28} color={C.t2} weight={800} opacity={span(n(scene.refS), 0.7, 1)} />
                {n(scene.refF) > 0 && (
                  <g>
                    <rect x={X0} y={r.y + 56} width={wf} height={46} rx={10} fill={C.t3} />
                    <text x={X0 + 14} y={r.y + 87} fontSize={22} fontWeight={800} fill="#1d3307" fontFamily={FONT} opacity={span(n(scene.refF), 0.4, 0.9)}>
                      full
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          {n(scene.both) > 0 && (
            <g opacity={n(scene.both)}>
              <line x1={xPct(REF.bothT3)} y1={198} x2={xPct(REF.bothT3)} y2={412} stroke={C.t3} strokeWidth={2.5} strokeDasharray="5 5" />
              <Label x={X0} y={452} text="full tasks: both 15 of 81 = 18.52%" size={30} color={C.t3} weight={800} />
            </g>
          )}
          {n(scene.swingC) > 0 && (
            <g opacity={n(scene.swingC)}>
              <path d="M870,176 C980,190 980,366 870,380" fill="none" stroke={C.t2} strokeWidth={4} pathLength={100} strokeDasharray={`${n(scene.swingC) * 100} 100`} />
              <path d="M870,380 l14,-12 l2,16 z" fill={C.t2} opacity={span(n(scene.swingC), 0.85, 1)} />
              <Check x={1040} y={276} s={1.4} color={C.t2} p={span(n(scene.swingC), 0.4, 1)} width={9} />
            </g>
          )}
        </g>
      )}

      {/* line 5: paired cost bars */}
      {cost > 0 && (
        <g opacity={cost}>
          <rect x={X0} y={122} width={30} height={14} rx={4} fill="none" stroke={C.t3} strokeWidth={2} strokeDasharray="5 4" />
          <Label x={X0 + 40} y={136} text="Type III" size={22} color={C.t3} />
          <rect x={X0 + 150} y={122} width={30} height={14} rx={4} fill={C.t2} />
          <Label x={X0 + 190} y={136} text="Type II" size={22} color={C.t2} />
          {COST_T3.map((c3, i) => {
            const y = rowY(i);
            const a = stag(n(scene.cost), i, 5, 2);
            const w3 = c3 * USD * a;
            const w2 = lerp(c3, COST_T2[i], stag(n(scene.cut), i, 5, 2)) * USD * a;
            return (
              <g key={i}>
                <rect x={X0} y={y} width={w3} height={BAR_H} rx={10} fill={C.t3} fillOpacity={0.07} stroke={C.t3} strokeWidth={2} strokeDasharray="7 5" />
                <rect x={X0} y={y + 4} width={w2} height={BAR_H - 8} rx={8} fill={C.t2} />
              </g>
            );
          })}
          {n(scene.badge) > 0 && (
            <g transform={`translate(1095 ${rowY(2) + 20}) scale(${n(scene.badge)})`}>
              <circle r={118} fill="#0b2433" stroke={C.t2} strokeWidth={4} />
              <circle r={130} fill="none" stroke={C.t2} strokeWidth={1.5} opacity={0.4} />
              <text y={18} textAnchor="middle" fontSize={56} fontWeight={900} fill="#fff" fontFamily={FONT}>
                −64.4%
              </text>
              <text y={56} textAnchor="middle" fontSize={21} fontWeight={700} fill={C.t2} fontFamily={FONT}>
                v0.1.0 · 27 tasks
              </text>
              <text y={-46} textAnchor="middle" fontSize={21} fontWeight={700} fill={C.muted} fontFamily={FONT}>
                mean cost cut
              </text>
            </g>
          )}
        </g>
      )}

      {/* line 6: two ranked columns */}
      {rank > 0 && l6 > 0 && (
        <g opacity={l6}>
          <Label x={RANK.nx - 150} y={RANK.y0 - 40} text="Type II" size={28} color={C.t2} anchor="end" opacity={rank} />
          <Label x={RANK.nx + 150} y={RANK.y0 - 40} text="Type III" size={28} color={C.t3} opacity={n(scene.right)} />
          {ORDER2.map((ci, r) => {
            const from = { x: X0 - 18 - textW(NAMES[ci], 26) / 2, y: rowY(ci) + BAR_H / 2 + 9 };
            const to = { x: RANK.nx, y: RANK.y0 + r * RANK.p + 9 };
            const x = lerp(from.x, to.x, rank);
            const y = lerp(from.y, to.y, rank);
            const by = RANK.y0 + r * RANK.p - 17;
            const w2 = TYPE2[ci] * RANK.k * span(rank, 0.4, 1);
            const r3 = ORDER3.indexOf(ci);
            const w3 = TYPE3[ci] * RANK.k * n(scene.right);
            const by3 = RANK.y0 + r3 * RANK.p - 17;
            return (
              <g key={ci}>
                <Label x={x} y={y} text={NAMES[ci]} size={26} color={ci === 3 ? C.text : '#c9d3e3'} anchor="middle" weight={700} />
                <rect x={RANK.nx - 150 - w2} y={by} width={w2} height={34} rx={8} fill={C.t2} />
                <rect x={RANK.nx + 150} y={by3} width={w3} height={34} rx={8} fill={C.t3} />
              </g>
            );
          })}
          {/* the tie */}
          <g opacity={span(rank, 0.6, 1)}>
            <path d={`M${RANK.nx - 150 - 48.15 * RANK.k - 10},${RANK.y0 + RANK.p - 17} h-10 v${RANK.p + 34} h10`} fill="none" stroke={C.t2} strokeWidth={2.5} />
            <Label x={RANK.nx - 150 - 48.15 * RANK.k - 28} y={RANK.y0 + RANK.p * 1.5 + 8} text="tied" size={22} color={C.t2} anchor="end" />
          </g>
          {n(scene.rho) > 0 && (
            <g transform={`translate(1050 ${RANK.y0 + 2 * RANK.p}) scale(${n(scene.rho)})`}>
              <circle r={106} fill="#141b2c" stroke={C.goldHi} strokeWidth={3} />
              <text y={-34} textAnchor="middle" fontSize={22} fontWeight={700} fill={C.muted} fontFamily={FONT}>
                Spearman
              </text>
              <text y={18} textAnchor="middle" fontSize={34} fontWeight={900} fill={C.goldText} fontFamily={FONT}>
                ρ = 0.9747
              </text>
            </g>
          )}
          <Label x={1050} y={RANK.y0 + 2 * RANK.p + 150} text="ρ = 1 would mean identical order" size={22} color={C.muted} anchor="middle" weight={600} opacity={n(scene.rhoNote)} />
        </g>
      )}

      {/* line 7: GPT-5.5 on the full track */}
      {best > 0 && l7 > 0 && (
        <g opacity={l7}>
          <Label x={TRACK.x0} y={TRACK.y - 22} text="GPT-5.5" size={32} color={C.text} weight={800} opacity={best} />
          <rect x={TRACK.x0} y={TRACK.y} width={(TRACK.x1 - TRACK.x0) * best} height={TRACK.h} rx={16} fill="#ffffff" opacity={0.05} />
          <rect x={TRACK.x0} y={TRACK.y} width={(TRACK.x1 - TRACK.x0) * best} height={TRACK.h} rx={16} fill="none" stroke="#3a4766" strokeWidth={2} />
          <rect x={TRACK.x0} y={TRACK.y} width={(trackX(24.69) - TRACK.x0) * n(scene.bestBar)} height={TRACK.h} rx={16} fill={C.t3} />
          {[0, 50, 100].map((p) => (
            <Label key={p} x={trackX(p)} y={TRACK.y + TRACK.h + 34} text={`${p}%`} size={22} color={C.muted} anchor="middle" weight={600} opacity={best} />
          ))}
          <Label x={trackX(24.69) + 30} y={TRACK.y + 52} text="20 of 81 = 24.69%" size={36} color={C.t3} weight={850} opacity={n(scene.bestBar)} />
          {n(scene.quarter) > 0 && (
            <g opacity={n(scene.quarter)}>
              <line x1={trackX(25)} y1={TRACK.y - 50} x2={trackX(25)} y2={TRACK.y + TRACK.h + 12} stroke={C.text} strokeWidth={3} strokeDasharray="6 5" />
              <Label x={trackX(25)} y={TRACK.y - 60} text="1 in 4" size={26} color={C.text} anchor="middle" />
              <Label x={trackX(25) + 4} y={TRACK.y + TRACK.h + 96} text="less than 1 in 4" size={36} color={C.text} anchor="middle" weight={800} />
            </g>
          )}
        </g>
      )}

      {/* line 8: Type III bars at full scale, four chips */}
      {fin > 0 && (
        <g opacity={fin}>
          {TYPE3.map((v, i) => {
            const y = rowY(i);
            return (
              <g key={i}>
                <rect x={X0} y={y} width={1110 - X0} height={BAR_H} rx={10} fill="#ffffff" opacity={0.04} />
                <rect x={X0} y={y} width={v * PX * fin} height={BAR_H} rx={10} fill={C.t3} />
                <rect x={X0 + 3} y={y + 3} width={Math.max(0, v * PX * fin - 6)} height={BAR_H * 0.38} rx={7} fill="#fff" opacity={0.18} />
              </g>
            );
          })}
          <Label x={xPct(100)} y={rowY(4) + BAR_H + 34} text="100%" size={22} color={C.muted} anchor="middle" weight={600} />
          {n(scene.unsolved) > 0 && (
            <g opacity={n(scene.unsolved)}>
              <path d={`M${xPct(25)},${ROW0 - 2} V${ROW0 - 18} H${lerp(xPct(25), xPct(100), n(scene.unsolved))}`} fill="none" stroke={C.text} strokeWidth={3} />
              {n(scene.unsolved) > 0.98 && <path d={`M${xPct(100)},${ROW0 - 18} V${ROW0 - 2}`} stroke={C.text} strokeWidth={3} />}
            </g>
          )}
          <Label x={(xPct(25) + xPct(100)) / 2} y={ROW0 - 30} text="measurable, not solved" size={34} color={C.text} anchor="middle" weight={850} opacity={n(scene.meas)} />
          {[
            { text: 'task', color: C.grey },
            { text: 'evidence', color: C.cream },
            { text: 'Contract', color: C.violet },
            { text: 'evaluator', color: C.green },
          ].map((c, i) => {
            const p = n(scene.chips[i]);
            if (p <= 0) return null;
            const x = 230 + i * 220;
            const y = 470;
            return (
              <g key={c.text} opacity={clamp(p * 2)} transform={`translate(${x} ${y}) scale(${0.7 + 0.3 * p})`}>
                <rect x={-92} y={-24} width={184} height={48} rx={24} fill="#141b2c" stroke={c.color} strokeWidth={3} />
                <circle cx={-66} cy={0} r={9} fill={c.color} />
                <text x={10} y={9} textAnchor="middle" fontSize={26} fontWeight={800} fill={C.text} fontFamily={FONT}>
                  {c.text}
                </text>
                {i < 3 && <path d="M100,0 l18,0 m-8,-7 l8,7 l-8,7" fill="none" stroke={C.muted} strokeWidth={2.5} />}
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

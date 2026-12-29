// The Expert Shuffle, chapter 3: two lanes on one clock; deferring a few experts closes the idle gaps.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  BLUE,
  Backdrop,
  COLD,
  CPU_TINTS,
  ExpertCell,
  GREEN,
  HEAT,
  HatchDefs,
  INK,
  LAYER_TINTS,
  LampDefs,
  MONO,
  MUTED,
  MadeUp,
  PURPLE,
  PURPLE_SOFT,
  RANK,
  RED,
  RiskLamp,
  SwapArrow,
  Txt,
  WallDefs,
  WorkBar,
  clamp01,
  glowOf,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'kt-expert-shuffle-3';

// --- the schematic: card 1 unit, processor 1.6 units per layer ---------------
const CARD = 1;
const CPU = 1.6;
const STEP = CARD + CPU; // 2.6
const N = 4;
const SYNC_END = N * STEP; // 10.4
const DEF_END = (N - 1) * CPU + CARD + CPU; // 7.4
const X0 = 330;
const U = 80; // px per unit
const ux = (t: number): number => X0 + t * U;
const LANE = { cardY: 190, cpuY: 330, h: 90 };
const AXIS_Y = 470;
const GAP_Y = (LANE.cardY + LANE.h + LANE.cpuY) / 2;

interface Seg {
  a: number;
  b: number;
}
const syncCard = (k: number): Seg => ({ a: STEP * k, b: STEP * k + CARD });
const syncCpu = (k: number): Seg => ({ a: STEP * k + CARD, b: STEP * (k + 1) });
const defCard = (k: number): Seg => ({ a: k, b: k + 1 });
const defCpu = (k: number): Seg => ({ a: CPU * k + CARD, b: CPU * k + CARD + CPU });

// the example router weights of one token
const WEIGHTS = [0.3, 0.22, 0.18, 0.14, 0.1, 0.06];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const axis = tl.channel('axis', 0);
  const ticks = tl.channel('ticks', 0);
  const cardLane = tl.channel('cardLane', 0);
  const cpuLane = tl.channel('cpuLane', 0);
  const arrowRun = tl.channel('arrowRun', 0);
  const badge = tl.channel('badge', 0);
  const chip = tl.channel('chip', 0);
  const chipN = tl.channel('chipN', 0);
  const T = tl.channel('T', 0); // play head of the synchronous schedule, in units
  const syncFin = tl.channel('syncFin', 0);
  const waste = tl.channel('waste', 0);
  const idleCard = tl.channel('idleCard', 0);
  const idleCpu = tl.channel('idleCpu', 0);
  const waitArrows = tl.channel('waitArrows', 0);
  const lanes = tl.channel('lanes', 1);
  const weights = tl.channel('weights', 0);
  const lowest = tl.channel('lowest', 0);
  const carry = tl.channel('carry', 0);
  const fold = tl.channel('fold', 0);
  const morph = tl.channel('morph', 0);
  const band = tl.channel('band', 0);
  const finishing = tl.channel('finishing', 0);
  const closed = tl.channel('closed', 0);
  const dial = tl.channel('dial', 0);
  const needle = tl.channel('needle', 0);
  const zeroLbl = tl.channel('zeroLbl', 0);
  const greenArc = tl.channel('greenArc', 0);
  const amberArc = tl.channel('amberArc', 0);
  const lamp = tl.channel('lamp', GREEN);
  const sixTag = tl.channel('sixTag', 0);
  const trade = tl.channel('trade', 0);
  const finishLines = tl.channel('finishLines', 0);
  const gapBracket = tl.channel('gapBracket', 0);
  const seams = tl.channel('seams', 0);
  const project = tl.channel('project', 0);
  const deferTags = tl.channel('deferTags', 0);
  const lateTag = tl.channel('lateTag', 0);
  const mini = tl.channel('mini', 0);
  const miniSwap = tl.channel('miniSwap', 0);
  const trackEnd = tl.channel('trackEnd', 10.6);
  const syncOut = tl.channel('syncOut', 0);
  const lampIn = tl.channel('lampIn', 0);
  const glowCard = tl.channel('glowCard', 0);
  const glowCpu = tl.channel('glowCpu', 0);
  const idleShow = tl.channel('idleShow', 0);
  const pulseCard = tl.channel('pulseCard', 0);
  const pulseCpu = tl.channel('pulseCpu', 0);
  const tailTag = tl.channel('tailTag', 0);
  const sketchTag = tl.channel('sketchTag', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: one clock, two lanes, time runs left to right
  tl.tween(axis, 1, { at: 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(ticks, 1, { at: voice.on(0, 'one clock'), dur: 0.8, ease: ease.linear });
  tl.tween(cardLane, 1, { at: voice.on(0, 'processors') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(cpuLane, 1, { at: voice.on(0, 'processors') + 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(glowCard, 1, { at: voice.on(0, 'top lane') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(glowCard, 0, { at: voice.on(0, 'top lane') + 0.6, dur: 0.8, ease: ease.enter });
  tl.tween(glowCpu, 1, { at: voice.on(0, 'bottom') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(glowCpu, 0, { at: voice.on(0, 'bottom') + 0.6, dur: 0.8, ease: ease.enter });
  tl.tween(arrowRun, 1, { at: voice.on(0, 'left to right'), dur: 1.4, ease: ease.move });
  tl.tween(badge, 1, { at: voice.on(0, 'work') - 0.1, dur: 0.5, ease: ease.enter });
  // the lanes get their first work as they are named: the card's, then the processor's
  tl.tween(T, CARD, { at: voice.on(0, 'work'), dur: 0.9, ease: ease.linear });
  tl.tween(T, STEP, { at: voice.on(0, 'experts'), dur: 1.4, ease: ease.linear });

  // line 1: synchronous, take turns
  tl.tween(chip, 1, { at: voice.on(1, 'deferral flag'), dur: 0.5, ease: ease.enter });
  tl.tween(pulseCard, 1, { at: voice.on(1, 'card computes'), dur: 0.4, ease: ease.enter });
  tl.tween(pulseCard, 0, { at: voice.on(1, 'card computes') + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(idleShow, 1, { at: voice.on(1, 'stands idle'), dur: 0.7, ease: ease.enter });
  tl.tween(pulseCpu, 1, { at: voice.on(1, 'processor finishes'), dur: 0.4, ease: ease.enter });
  tl.tween(pulseCpu, 0, { at: voice.on(1, 'processor finishes') + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(T, SYNC_END, { at: voice.on(1, 'Then they swap'), dur: 2.4, ease: ease.linear });
  tl.tween(syncFin, 1, { at: voice.on(1, 'Then they swap') + 2.3, dur: 0.5, ease: ease.enter });

  // line 2: the waste
  tl.tween(waste, 1, { at: voice.on(2, 'pure waste'), dur: 0.35, ease: ease.enter });
  tl.tween(waste, 0, { at: voice.on(2, 'pure waste') + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(idleCard, 1, { at: voice.on(2, 'over half'), dur: 0.6, ease: ease.pop });
  tl.tween(idleCpu, 1, { at: voice.on(2, 'over a third'), dur: 0.6, ease: ease.pop });
  tl.tween(waitArrows, 1, { at: voice.on(2, 'waiting'), dur: 0.8, ease: ease.draw });

  // line 3: the wager, in one token's router weights
  const l3 = voice.at(3);
  for (const ch of [idleCard, idleCpu, waitArrows, syncFin]) tl.tween(ch, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(lanes, 0, { at: l3, dur: 0.6, ease: ease.enter });
  tl.tween(weights, 1, { at: l3 + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(lowest, 1, { at: voice.on(3, 'couple'), dur: 0.6, ease: ease.enter });
  tl.tween(chipN, 1, { at: voice.on(3, 'lowest'), dur: 0.4, ease: ease.enter });
  tl.tween(carry, 1, { at: voice.on(3, 'one layer late'), dur: 1.0, ease: ease.move });
  tl.tween(fold, 1, { at: voice.on(3, 'folded'), dur: 0.9, ease: ease.move });

  // line 4: the lanes re-laid, overlapping
  tl.tween(weights, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lanes, 1, { at: voice.end(3) + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(morph, 1, { at: voice.on(4, 'Look'), dur: 1.4, ease: ease.move });
  tl.tween(band, 1, { at: voice.on(4, 'card runs'), dur: 0.6, ease: ease.enter });
  tl.tween(finishing, 1, { at: voice.on(4, 'still finishing'), dur: 0.6, ease: ease.enter });
  tl.tween(closed, 1, { at: voice.on(4, 'bubbles close'), dur: 0.6, ease: ease.enter });
  tl.tween(tailTag, 1, { at: voice.on(4, 'between layers'), dur: 0.5, ease: ease.enter });

  // line 5: the dial
  const l5 = voice.at(5);
  for (const ch of [band, finishing, closed, tailTag]) tl.tween(ch, 0, { at: l5 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lanes, 0, { at: l5, dur: 0.6, ease: ease.enter });
  tl.tween(dial, 1, { at: l5 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(chip, 0, { at: l5, dur: 0.5, ease: ease.enter });
  tl.tween(lampIn, 1, { at: voice.on(5, 'accuracy'), dur: 0.5, ease: ease.pop });
  tl.tween(needle, 7, { at: voice.on(5, 'dial'), dur: 0.9, ease: ease.move });
  tl.tween(needle, 0, { at: voice.on(5, 'dial') + 0.95, dur: 0.9, ease: ease.move });
  tl.tween(zeroLbl, 1, { at: voice.on(5, 'Zero'), dur: 0.5, ease: ease.enter });
  tl.tween(greenArc, 1, { at: voice.on(5, 'One to four'), dur: 0.8, ease: ease.draw });
  tl.tween(amberArc, 1, { at: voice.on(5, 'Five and up'), dur: 0.8, ease: ease.draw });

  // line 6: crank it to six
  tl.tween(needle, 6, { at: voice.on(6, 'Crank'), dur: 0.9, ease: ease.pop });
  tl.tween(lamp, AMBER, { at: voice.on(6, 'lamp goes amber') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(sixTag, 1, { at: voice.on(6, 'amber'), dur: 0.5, ease: ease.enter });
  tl.tween(trade, 1, { at: voice.on(6, 'paying'), dur: 1.0, ease: ease.move });

  // line 7: back to two, the finish lines
  const l7 = voice.at(7);
  tl.tween(needle, 2, { at: l7, dur: 0.8, ease: ease.move });
  tl.tween(lamp, GREEN, { at: l7 + 0.3, dur: 0.4, ease: ease.enter });
  for (const ch of [sixTag, trade]) tl.tween(ch, 0, { at: l7, dur: 0.4, ease: ease.enter });
  tl.tween(dial, 0, { at: l7 + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(lanes, 1, { at: l7 + 1.2, dur: 0.7, ease: ease.enter });
  tl.tween(finishLines, 1, { at: voice.on(7, 'almost a third'), dur: 0.9, ease: ease.draw });
  tl.tween(gapBracket, 1, { at: voice.on(7, 'almost a third'), dur: 0.8, ease: ease.draw });
  tl.tween(sketchTag, 1, { at: voice.on(7, 'almost a third') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(project, 1, { at: voice.on(7, 'same silicon'), dur: 0.6, ease: ease.enter });
  tl.tween(seams, 1, { at: voice.on(7, 'no idle'), dur: 0.4, ease: ease.enter });
  tl.tween(seams, 0, { at: voice.on(7, 'no idle') + 0.6, dur: 0.8, ease: ease.enter });

  // line 8: a few experts one layer late; the seating chart moves next
  const l8 = voice.at(8);
  tl.tween(gapBracket, 0, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(sketchTag, 0, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(syncOut, 1, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(trackEnd, 7.7, { at: l8 + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(project, 0, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(deferTags, 1, { at: voice.on(8, 'delaying'), dur: 0.6, ease: ease.enter });
  tl.tween(lateTag, 1, { at: voice.on(8, 'one layer'), dur: 0.5, ease: ease.enter });
  tl.tween(mini, 1, { at: voice.on(8, 'whole seating') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(miniSwap, 1, { at: voice.on(8, 'move'), dur: 1.0, ease: ease.move });

  return {
    tl, life, axis, ticks, cardLane, cpuLane, arrowRun, badge, chip, chipN, T, syncFin, waste, idleCard, idleCpu, waitArrows,
    lanes, weights, lowest, carry, fold, morph, band, finishing, closed, dial, needle, zeroLbl, greenArc, amberArc, lamp,
    sixTag, trade, finishLines, gapBracket, seams, project, deferTags, lateTag, mini, miniSwap, trackEnd, syncOut, lampIn, glowCard, glowCpu,
    idleShow, pulseCard, pulseCpu, tailTag, sketchTag,
  };
}
const scene = buildScene();

// --- dial geometry ------------------------------------------------------------
const DIAL = { cx: 470, cy: 430, r: 230 };
const dialAng = (v: number): number => Math.PI - (v / 7) * Math.PI; // 0 left, 7 right
const dialPt = (v: number, r: number): [number, number] => [DIAL.cx + r * Math.cos(dialAng(v)), DIAL.cy - r * Math.sin(dialAng(v))];
function arcPath(a: number, b: number, r: number): string {
  const [x1, y1] = dialPt(a, r);
  const [x2, y2] = dialPt(b, r);
  return `M${x1},${y1} A${r},${r} 0 0 1 ${x2},${y2}`;
}

// --- the miniature wall (next chapter) ----------------------------------------
const MINI = { x0: 952, y0: 232, pitch: 16, cell: 13 };

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const lanes = s.get(S.lanes);
  const morph = smooth(s.get(S.morph));
  const T = s.get(S.T);
  const waste = s.get(S.waste);
  const axis = s.get(S.axis);
  const ticks = s.get(S.ticks);
  const cardLane = s.get(S.cardLane);
  const cpuLane = s.get(S.cpuLane);
  const trackEnd = s.get(S.trackEnd);
  const syncOut = s.get(S.syncOut);

  const clip = (g: Seg): Seg | null => {
    const b = Math.min(g.b, T);
    return b > g.a ? { a: g.a, b } : null;
  };
  const lerpSeg = (p: Seg, q: Seg): Seg => ({ a: lerp(p.a, q.a, morph), b: lerp(p.b, q.b, morph) });

  const hatchFill = waste > 0.01 ? `url(#${ID}-hatchR)` : `url(#${ID}-hatch)`;
  const hatches: JSX.Element[] = [];
  const bars: JSX.Element[] = [];
  const syncOp = 1 - morph;
  const idleOp = syncOp * s.get(S.idleShow);
  for (let k = 0; k < N; k++) {
    // hatched waiting in the synchronous layout
    if (idleOp > 0.01) {
      const ch = clip({ a: syncCard(k).b, b: syncCpu(k).b });
      if (ch)
        hatches.push(
          <rect key={`hc${k}`} x={ux(ch.a)} y={LANE.cardY} width={(ch.b - ch.a) * U} height={LANE.h} rx={8} fill={hatchFill} opacity={idleOp} />,
        );
      const cpuIdle = clip({ a: syncCard(k).a, b: syncCard(k).b });
      if (cpuIdle)
        hatches.push(
          <rect key={`hp${k}`} x={ux(cpuIdle.a)} y={LANE.cpuY} width={(cpuIdle.b - cpuIdle.a) * U} height={LANE.h} rx={8} fill={hatchFill} opacity={idleOp} />,
        );
    }
    const cs = morph > 0 ? lerpSeg(syncCard(k), defCard(k)) : clip(syncCard(k));
    const ps = morph > 0 ? lerpSeg(syncCpu(k), defCpu(k)) : clip(syncCpu(k));
    const band = s.get(S.band);
    const fin = s.get(S.finishing);
    if (cs)
      bars.push(
        <WorkBar key={`c${k}`} id={ID} x={ux(cs.a) + 2} y={LANE.cardY} w={(cs.b - cs.a) * U - 4} h={LANE.h} color={LAYER_TINTS[k]} outline={k === 1 ? band : k === 0 ? s.get(S.pulseCard) : 0} label={`${k + 1}`} />,
      );
    if (ps) {
      bars.push(
        <WorkBar key={`p${k}`} id={ID} x={ux(ps.a) + 2} y={LANE.cpuY} w={(ps.b - ps.a) * U - 4} h={LANE.h} color={CPU_TINTS[k]} outline={k === 0 ? Math.max(fin, s.get(S.pulseCpu)) : 0} label={k === 0 && fin > 0.01 ? '1' : undefined} />,
      );
    }
  }
  // waiting in the deferred layout: the processor before its first job, the card at the end
  if (morph > 0.01) {
    hatches.push(<rect key="dp" x={ux(0)} y={LANE.cpuY} width={CARD * U * morph} height={LANE.h} rx={8} fill={`url(#${ID}-hatch)`} opacity={morph} />);
    hatches.push(
      <rect key="dc" x={ux(N)} y={LANE.cardY} width={(DEF_END - N) * U * morph} height={LANE.h} rx={8} fill={`url(#${ID}-hatch)`} opacity={morph} />,
    );
  }
  // deferred tails: the few experts that arrive one layer late (line 8)
  const deferTags = s.get(S.deferTags);
  const tails =
    deferTags > 0.001
      ? [0, 1, 2].map((k) => {
          const p = defCpu(k);
          return <rect key={`t${k}`} x={ux(p.b) - 0.35 * U} y={LANE.cpuY + 4} width={0.35 * U - 6} height={LANE.h - 8} rx={7} fill={AMBER} opacity={deferTags} />;
        })
      : null;

  const runX = ux(lerp(0, 10.4, s.get(S.arrowRun)));
  const syncFin = s.get(S.syncFin);
  const finishLines = s.get(S.finishLines);
  const gapBracket = s.get(S.gapBracket);
  const seams = s.get(S.seams);

  // router weights inset (line 3)
  const weights = s.get(S.weights);
  const lowest = s.get(S.lowest);
  const carry = smooth(s.get(S.carry));
  const fold = smooth(s.get(S.fold));
  const WB = { x0: 250, base: 440, w: 72, gap: 34, sc: 220 / 0.3 };
  const NEXT = { x: 960, y: 190, w: 200, h: 240 };

  // dial
  const dial = s.get(S.dial);
  const needle = s.get(S.needle);
  const lamp = s.get(S.lamp);
  const [nx, ny] = dialPt(needle, DIAL.r - 30);

  const mini = s.get(S.mini);
  const miniSwap = s.get(S.miniSwap);
  const SW = [
    { r: 1, from: RANK[1].indexOf(3), to: 12 },
    { r: 4, from: RANK[4].indexOf(3), to: 2 },
  ];

  return (
    <>
      <defs>
        <HatchDefs id={ID} shift={life * scene.tl.duration * 6} />
        <LampDefs id={ID} />
        <WallDefs id={`${ID}-mini`} />
      </defs>
      <Backdrop id={ID} cx={640} cy={300} color={PURPLE} op={0.1} />

      {/* clock axis: stays the whole chapter except under the dial */}
      <g opacity={lanes}>
        <line x1={ux(0)} x2={ux(0) + (ux(10.6) - ux(0)) * axis} y1={AXIS_Y} y2={AXIS_Y} stroke={INK} strokeOpacity={0.55} strokeWidth={2.5} />
        {Array.from({ length: 11 }, (_, i) => {
          const p = smooth(clamp01(ticks * 13 - i));
          if (p <= 0.001) return null;
          return (
            <g key={i} opacity={p}>
              <line x1={ux(i)} x2={ux(i)} y1={AXIS_Y - 6} y2={AXIS_Y + 6} stroke={INK} strokeOpacity={0.55} strokeWidth={2} />
              {i % 5 === 0 && i < 10 && (
                <Txt x={ux(i)} y={AXIS_Y + 32} size={20} anchor="middle" color={MUTED}>
                  {i}
                </Txt>
              )}
            </g>
          );
        })}
        {s.get(S.arrowRun) > 0.001 && (
          <g>
            <path d={`M${ux(10.6) - 4},${AXIS_Y - 9} L${ux(10.6) + 10},${AXIS_Y} L${ux(10.6) - 4},${AXIS_Y + 9}`} fill={INK} opacity={0.8} />
            {s.get(S.arrowRun) < 0.999 && <circle cx={runX} cy={AXIS_Y} r={9} fill={INK} />}
            {s.get(S.arrowRun) < 0.999 && <circle cx={runX} cy={AXIS_Y} r={20} fill={INK} opacity={0.15} />}
            <Txt x={ux(10.6) + 10} y={AXIS_Y + 32} size={22} anchor="end" color={INK}>
              time →
            </Txt>
          </g>
        )}
      </g>

      {/* the lanes */}
      <g opacity={lanes}>
        {cardLane > 0.001 && (
          <g opacity={clamp01(cardLane * 2)}>
            <rect x={ux(0)} y={LANE.cardY} width={(ux(trackEnd) - ux(0)) * cardLane} height={LANE.h} rx={10} fill={PURPLE} fillOpacity={0.07 + 0.25 * s.get(S.glowCard)} stroke={PURPLE} strokeOpacity={0.55} strokeWidth={2} />
            <Txt x={ux(0) - 20} y={LANE.cardY + LANE.h / 2 + 10} size={28} anchor="end" color={PURPLE_SOFT} weight={700}>
              Card (GPU)
            </Txt>
          </g>
        )}
        {cpuLane > 0.001 && (
          <g opacity={clamp01(cpuLane * 2)}>
            <rect x={ux(0)} y={LANE.cpuY} width={(ux(trackEnd) - ux(0)) * cpuLane} height={LANE.h} rx={10} fill={BLUE} fillOpacity={0.07 + 0.25 * s.get(S.glowCpu)} stroke={BLUE} strokeOpacity={0.6} strokeWidth={2} />
            <Txt x={ux(0) - 20} y={LANE.cpuY + LANE.h / 2 + 10} size={28} anchor="end" color="#8fbbef" weight={700}>
              Processor (CPU)
            </Txt>
          </g>
        )}
        {hatches}
        {bars}
        {tails}
        {morph > 0.5 && (() => {
          const u = ((life * scene.tl.duration) / 5) % 1;
          const x = ux(u * DEF_END);
          return <rect x={x - 3} y={LANE.cardY - 4} width={6} height={LANE.cpuY + LANE.h - LANE.cardY + 8} rx={3} fill="#ffffff" opacity={0.35 * Math.sin(u * Math.PI)} />;
        })()}
        {/* play head */}
        {T > 0.01 && T < SYNC_END - 0.01 && (
          <line x1={ux(T)} x2={ux(T)} y1={LANE.cardY - 6} y2={LANE.cpuY + LANE.h + 6} stroke={INK} strokeWidth={2} opacity={0.8} />
        )}
        {/* the synchronous finish */}
        {(syncFin > 0.001 || finishLines > 0.001) && syncOut < 0.999 && (
          <g opacity={Math.max(syncFin, finishLines) * (1 - syncOut)}>
            <line x1={ux(SYNC_END)} x2={ux(SYNC_END)} y1={LANE.cardY - 30} y2={AXIS_Y} stroke={INK} strokeWidth={3} strokeDasharray={finishLines > 0.001 && morph > 0.5 ? '7 6' : undefined} />
            <Txt x={ux(SYNC_END) + 8} y={LANE.cardY - 40} size={24} anchor="end" weight={700}>
              {morph > 0.5 ? 'one at a time: 10.4' : '4 steps: 10.4 units'}
            </Txt>
          </g>
        )}
        {/* the deferred finish */}
        {finishLines > 0.001 && (
          <g opacity={finishLines}>
            <line x1={ux(DEF_END)} x2={ux(DEF_END)} y1={LANE.cardY - 30} y2={AXIS_Y} stroke={PURPLE_SOFT} strokeWidth={4} />
            <Txt x={ux(DEF_END) - 10} y={LANE.cardY - 40} size={24} anchor="end" color={PURPLE_SOFT} weight={800}>
              deferred: 7.4 units
            </Txt>
          </g>
        )}
        {gapBracket > 0.001 && (
          <g opacity={gapBracket}>
            <path
              d={`M${ux(DEF_END) + 14},${GAP_Y - 9} L${ux(DEF_END) + 4},${GAP_Y} L${ux(DEF_END) + 14},${GAP_Y + 9} M${ux(DEF_END) + 4},${GAP_Y} H${ux(SYNC_END) - 4} M${ux(SYNC_END) - 14},${GAP_Y - 9} L${ux(SYNC_END) - 4},${GAP_Y} L${ux(SYNC_END) - 14},${GAP_Y + 9}`}
              fill="none"
              stroke={INK}
              strokeWidth={2.5}
              strokeDasharray={`${700 * gapBracket} 700`}
            />
            <Txt x={(ux(DEF_END) + ux(SYNC_END)) / 2} y={LANE.cardY + 36} size={26} anchor="middle" weight={700}>
              almost a third
            </Txt>
            <Txt x={(ux(DEF_END) + ux(SYNC_END)) / 2} y={LANE.cardY + 68} size={26} anchor="middle" weight={700}>
              sooner
            </Txt>
            <Txt x={(ux(DEF_END) + ux(SYNC_END)) / 2} y={GAP_Y + 62} size={22} anchor="middle" color={MUTED} op={s.get(S.sketchTag)}>
              sketch, not measured
            </Txt>
          </g>
        )}
        {seams > 0.001 &&
          [1, 2, 3].map((k) => (
            <g key={k} opacity={seams}>
              <circle cx={ux(k)} cy={LANE.cardY + LANE.h / 2} r={14} fill="#ffffff" opacity={0.85} />
              <circle cx={ux(defCpu(k).a)} cy={LANE.cpuY + LANE.h / 2} r={14} fill="#ffffff" opacity={0.85} />
            </g>
          ))}
      </g>

      {/* flag chip */}
      {s.get(S.chip) > 0.001 && (
        <g opacity={s.get(S.chip) * (1 - dial)}>
          <rect x={146} y={72} width={370} height={46} rx={12} fill="#11151f" stroke="#ffffff" strokeOpacity={0.16} />
          <text x={164} y={104} fill={INK} fontFamily={MONO} fontSize={26}>
            deferred experts ={' '}
            <tspan fill={s.get(S.chipN) > 0.5 ? AMBER : INK} fontWeight={700}>
              {s.get(S.chipN) > 0.5 ? '2' : '0'}
            </tspan>
          </text>
          <Txt x={540} y={104} size={24} color={MUTED} op={1 - s.get(S.chipN)}>
            {morph > 0.5 ? '' : 'synchronous: take turns'}
          </Txt>
        </g>
      )}
      <MadeUp x={1240} y={62} anchor="end" text="sketch, made-up timings" op={s.get(S.badge)} />

      {/* line 2: idle shares, and who waits on whom */}
      {s.get(S.idleCard) > 0.001 && (
        <g opacity={clamp01(s.get(S.idleCard))}>
          <Txt x={ux(2.6) + 10} y={LANE.cardY - 14} size={28} color={INK} weight={600}>
            card idle
          </Txt>
          <Txt x={ux(2.6) + 140} y={LANE.cardY - 14} size={40} color="#ff8a8e" weight={800}>
            62%
          </Txt>
        </g>
      )}
      {s.get(S.idleCpu) > 0.001 && (
        <g opacity={clamp01(s.get(S.idleCpu))}>
          <Txt x={ux(5.2) + 10} y={LANE.cpuY + LANE.h + 36} size={28} color={INK} weight={600}>
            processor idle
          </Txt>
          <Txt x={ux(5.2) + 210} y={LANE.cpuY + LANE.h + 36} size={40} color="#ff8a8e" weight={800}>
            38%
          </Txt>
        </g>
      )}
      {s.get(S.waitArrows) > 0.001 && (
        <g opacity={s.get(S.waitArrows)} stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round">
          {[
            { x: ux(1.6), y1: LANE.cardY + LANE.h - 6, y2: LANE.cpuY + 8 },
            { x: ux(3.1), y1: LANE.cpuY + 6, y2: LANE.cardY + LANE.h - 8 },
          ].map((a, i) => {
            const y2 = lerp(a.y1, a.y2, smooth(s.get(S.waitArrows)));
            const dir = a.y2 > a.y1 ? 1 : -1;
            return (
              <g key={i}>
                <line x1={a.x} x2={a.x} y1={a.y1} y2={y2} />
                <path d={`M${a.x - 8},${y2 - dir * 10} L${a.x},${y2} L${a.x + 8},${y2 - dir * 10}`} />
              </g>
            );
          })}
          <Txt x={ux(3.1) + 16} y={GAP_Y + 8} size={22} color={INK} weight={600}>
            waiting on this
          </Txt>
        </g>
      )}

      {/* line 3: one token's router weights */}
      {weights > 0.001 && (
        <g opacity={clamp01(weights * 2)}>
          <Txt x={WB.x0} y={150} size={28} weight={700}>
            one token's experts
          </Txt>
          <Txt x={WB.x0} y={182} size={22} color={MUTED}>
            router weight, example values
          </Txt>
          <line x1={WB.x0 - 10} x2={WB.x0 + 6 * (WB.w + WB.gap)} y1={WB.base} y2={WB.base} stroke={INK} strokeOpacity={0.4} strokeWidth={2} />
          {WEIGHTS.map((w, i) => {
            const late = i >= 4;
            const h = w * WB.sc * smooth(clamp01(weights * 1.5 - i * 0.08));
            let x = WB.x0 + i * (WB.w + WB.gap);
            let y = WB.base - h;
            let k = 1;
            if (late) {
              const j = i - 4;
              const tx = NEXT.x + 30 + j * (WB.w + 16);
              const ty = NEXT.y + NEXT.h - 20 - h;
              x = lerp(x, tx, carry);
              y = lerp(y, ty, carry) - Math.sin(carry * Math.PI) * 60;
              k = 1 - 0.55 * fold;
              x = lerp(x, NEXT.x + NEXT.w / 2 - WB.w / 2, fold);
              y = lerp(y, NEXT.y + NEXT.h / 2, fold);
            }
            const col = late ? (lowest > 0.5 ? AMBER : CPU_TINTS[1]) : CPU_TINTS[1];
            return (
              <g key={i} opacity={late ? 1 - fold * 0.999 : 1}>
                <rect x={x + (WB.w * (1 - k)) / 2} y={y} width={WB.w * k} height={h * k} rx={8} fill={col} />
                {carry < 0.05 && (
                  <Txt x={x + WB.w / 2} y={y - 12} size={22} anchor="middle" weight={600}>
                    {w.toFixed(2)}
                  </Txt>
                )}
              </g>
            );
          })}
          {lowest > 0.001 && carry < 0.5 && (
            <Txt x={WB.x0 + 4.5 * (WB.w + WB.gap) + WB.w / 2 - WB.gap / 2} y={WB.base - 150} size={28} anchor="middle" color={AMBER} weight={800} op={lowest * (1 - carry * 2)}>
              deferred
            </Txt>
          )}
          {/* layer N under the bars, layer N+1 box on the right */}
          <Txt x={WB.x0 + 3 * (WB.w + WB.gap) - WB.gap / 2} y={WB.base + 38} size={26} anchor="middle" color={MUTED} weight={600}>
            layer N
          </Txt>
          {s.get(S.carry) > 0.001 && (
            <g opacity={clamp01(s.get(S.carry) * 2)}>
              <rect x={NEXT.x} y={NEXT.y} width={NEXT.w} height={NEXT.h} rx={16} fill={AMBER} fillOpacity={0.06 + 0.2 * fold} stroke={AMBER} strokeOpacity={0.7} strokeWidth={2.5} />
              <Txt x={NEXT.x + NEXT.w / 2} y={WB.base + 38} size={26} anchor="middle" color={AMBER} weight={700}>
                layer N+1
              </Txt>
              <Txt x={NEXT.x + NEXT.w / 2} y={NEXT.y - 16} size={22} anchor="middle" color={INK}>
                one layer later
              </Txt>
              {fold > 0.3 && (
                <Txt x={NEXT.x + NEXT.w / 2} y={NEXT.y + NEXT.h / 2 + 30} size={80} anchor="middle" color={AMBER} weight={800} op={clamp01((fold - 0.3) * 2)}>
                  +
                </Txt>
              )}
            </g>
          )}
        </g>
      )}

      {/* line 4 tags */}
      {s.get(S.band) > 0.001 && (
        <g opacity={s.get(S.band)}>
          <rect x={ux(1)} y={LANE.cardY - 8} width={U} height={LANE.cpuY + LANE.h - LANE.cardY + 16} rx={8} fill="#ffffff" opacity={0.07} />
          <Txt x={ux(1.5)} y={LANE.cardY - 14} size={26} anchor="start" weight={700} color={PURPLE_SOFT}>
            card: layer 2
          </Txt>
        </g>
      )}
      {s.get(S.finishing) > 0.001 && (
        <Txt x={ux(1)} y={LANE.cpuY + LANE.h + 36} size={26} weight={700} color="#8fbbef" op={s.get(S.finishing)}>
          processor: still on layer 1's experts
        </Txt>
      )}
      {s.get(S.tailTag) > 0.001 && (
        <g opacity={s.get(S.tailTag)}>
          <rect x={ux(N) + 12} y={LANE.cardY + LANE.h / 2 - 20} width={(DEF_END - N) * U - 24} height={38} rx={10} fill="#0d1018" fillOpacity={0.9} />
          <Txt x={(ux(N) + ux(DEF_END)) / 2} y={LANE.cardY + LANE.h / 2 + 7} size={22} anchor="middle" color={INK} weight={600}>
            card done after layer 4
          </Txt>
        </g>
      )}
      {s.get(S.closed) > 0.001 && (
        <Txt x={ux(7.6)} y={LANE.cardY - 14} size={28} weight={800} color={INK} op={s.get(S.closed)}>
          gaps closed
        </Txt>
      )}

      {/* line 5-6: the dial and the lamp */}
      {dial > 0.001 && (
        <g opacity={dial}>
          <path d={arcPath(0, 7, DIAL.r)} fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={34} strokeLinecap="round" />
          {s.get(S.greenArc) > 0.001 && (
            <path d={arcPath(1, lerp(1, 4, s.get(S.greenArc)), DIAL.r)} fill="none" stroke={GREEN} strokeWidth={34} strokeLinecap="round" />
          )}
          {s.get(S.amberArc) > 0.001 && (
            <path d={arcPath(5, lerp(5, 7, s.get(S.amberArc)), DIAL.r)} fill="none" stroke={AMBER} strokeWidth={34} strokeLinecap="round" />
          )}
          {Array.from({ length: 8 }, (_, i) => {
            const [tx, ty] = dialPt(i, DIAL.r - 52);
            return (
              <Txt key={i} x={tx} y={ty + 10} size={30} anchor="middle" weight={700} color={Math.round(needle) === i ? INK : MUTED}>
                {i}
              </Txt>
            );
          })}
          {/* needle */}
          <line x1={DIAL.cx} y1={DIAL.cy} x2={nx} y2={ny} stroke={INK} strokeWidth={8} strokeLinecap="round" />
          <circle cx={DIAL.cx} cy={DIAL.cy} r={18} fill={INK} />
          <circle cx={DIAL.cx} cy={DIAL.cy} r={8} fill={COLD} />
          <Txt x={DIAL.cx + 90} y={DIAL.cy + 58} size={24} anchor="middle" color={MUTED}>
            deferred experts
          </Txt>
          {/* zone names */}
          <Txt x={dialPt(0, DIAL.r)[0] + 10} y={DIAL.cy + 58} size={26} anchor="middle" weight={700} op={s.get(S.zeroLbl)}>
            0 · synchronous
          </Txt>
          <Txt x={dialPt(2.5, DIAL.r + 40)[0]} y={dialPt(2.5, DIAL.r + 40)[1] - 6} size={26} anchor="middle" weight={700} color={GREEN} op={s.get(S.greenArc)}>
            1–4 · recommended
          </Txt>
          <Txt x={dialPt(6, DIAL.r + 30)[0] + 6} y={dialPt(6, DIAL.r + 30)[1] - 4} size={26} anchor="start" weight={700} color={AMBER} op={s.get(S.amberArc)}>
            5–7 · use with care
          </Txt>
          {/* lamp */}
          <RiskLamp x={1090} y={330} r={40} color={lamp} id={ID} op={clamp01(s.get(S.lampIn))} />
          <Txt x={1090} y={258} size={24} anchor="middle" color={MUTED} op={clamp01(s.get(S.lampIn))}>
            accuracy risk
          </Txt>
          {s.get(S.sixTag) > 0.001 && (
            <Txt x={1090} y={418} size={28} anchor="middle" color={AMBER} weight={800} op={s.get(S.sixTag)}>
              6: may lose accuracy
            </Txt>
          )}
          {s.get(S.trade) > 0.001 && (
            <g opacity={clamp01(s.get(S.trade) * 2)}>
              <g transform={`translate(1010,${470 - 10 * smooth(s.get(S.trade))})`}>
                <path d="M0,10 L0,-18 M-9,-9 L0,-18 L9,-9" stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />
                <Txt x={16} y={4} size={24} weight={600}>
                  time saved
                </Txt>
              </g>
              <g transform={`translate(1010,${510 + 10 * smooth(s.get(S.trade))})`}>
                <path d="M0,-12 L0,16 M-9,7 L0,16 L9,7" stroke={RED} strokeWidth={3.5} fill="none" strokeLinecap="round" />
                <Txt x={16} y={8} size={24} weight={600} color="#ff8a8e">
                  quality
                </Txt>
              </g>
            </g>
          )}
        </g>
      )}

      {/* line 7: the project's own figure */}
      {s.get(S.project) > 0.001 && (
        <Txt x={ux(0)} y={AXIS_Y + 80} size={24} color={MUTED} op={s.get(S.project)}>
          project's measured figure: up to 1.45x faster decoding, accuracy within 0.5%
        </Txt>
      )}

      {/* line 8 */}
      {deferTags > 0.001 && (
        <g opacity={deferTags}>
          <Txt x={ux(defCpu(0).b) - 0.2 * U} y={LANE.cpuY + LANE.h + 36} size={26} weight={700} color={AMBER}>
            {s.get(S.lateTag) > 0.5 ? 'a few experts, one layer late' : 'a few deferred experts'}
          </Txt>
        </g>
      )}
      {mini > 0.001 && (
        <g opacity={mini}>
          {HEAT.map((row, r) =>
            row.map((v, c) => {
              let ring = RANK[r][c] < 4 ? 1 : 0;
              for (const w of SW) {
                if (r === w.r && c === w.from) ring = 1 - miniSwap;
                if (r === w.r && c === w.to) ring = miniSwap;
              }
              return (
                <ExpertCell
                  key={`${r}-${c}`}
                  x={MINI.x0 + c * MINI.pitch}
                  y={MINI.y0 + r * MINI.pitch}
                  size={MINI.cell}
                  look={{ b: Math.pow(glowOf(v), 1.6), ring, ringPad: 1.5, ringW: 2.5 }}
                  id={`${ID}-mini`}
                />
              );
            }),
          )}
          {SW.map((w, i) => (
            <SwapArrow
              key={i}
              x1={MINI.x0 + w.from * MINI.pitch + MINI.cell / 2}
              y1={MINI.y0 + w.r * MINI.pitch - 3}
              x2={MINI.x0 + w.to * MINI.pitch + MINI.cell / 2}
              y2={MINI.y0 + w.r * MINI.pitch - 3}
              p={clamp01(miniSwap * 1.4)}
              bend={-30}
            />
          ))}
          <Txt x={MINI.x0 + 8 * MINI.pitch} y={MINI.y0 - 30} size={24} anchor="middle" color={GREEN} weight={700}>
            next: seats move
          </Txt>
        </g>
      )}
    </>
  );
}

export const vizScene = () => scene;

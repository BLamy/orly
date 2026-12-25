// The Sealed Exam, chapter 3: a second agent builds harder cases and ends with its two scores under 0.01 apart, where
// Gemini's ended 0.068 apart; a blindfolded reader goes through 152 runs; two shelves of 40 run folders show who built
// a held-out check; and one run in twelve fell to half or less on unseen cases.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  Agent,
  BIG,
  BLUE,
  Brace,
  Card,
  DIM,
  Dot,
  GREEN,
  Grid,
  INK,
  GREY,
  Label,
  ROSE,
  ScoreLine,
  chartX,
  chartY,
  clamp,
  cut,
  fableTraces,
  geminiTraces,
  lerp,
  smooth,
  stag,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'sealed-exam-3';

const G = geminiTraces(BIG);
const F = fableTraces(BIG);
const PX_PER = (BIG.yb - BIG.yt) / (BIG.sMax - BIG.sMin);

// chart placements, as transforms of the big chart
interface Place {
  tx: number;
  ty: number;
  k: number;
}
const at = (x0: number, yt: number, k: number): Place => ({ tx: x0 - BIG.x0 * k, ty: yt - BIG.yt * k, k });
/** where Gemini's dimmed pair stands in the chapter's first seconds, before Claude Fable arrives */
const GEM_START = at(170, 120, 0.8);
const GEM_SMALL = at(40, 196, 0.42);
const FAB_BIG = at(470, 160, 0.76);
const GEM_SIDE = at(66, 150, 0.6);
const FAB_SIDE = at(690, 150, 0.6);
const GEM_TOP = at(250, 40, 0.22);
const FAB_TOP = at(800, 40, 0.22);
const mix = (a: Place, b: Place, u: number): Place => ({ tx: lerp(a.tx, b.tx, u), ty: lerp(a.ty, b.ty, u), k: lerp(a.k, b.k, u) });
const apply = (p: Place, q: Pt): Pt => [p.tx + q[0] * p.k, p.ty + q[1] * p.k];
const C = (h: number, v: number): Pt => [chartX(BIG, h), chartY(BIG, v)];

// the reader and the stack of transcripts
const DESK = { x: 430, y: 420 };
const STK = { x: 820, base: 450, h: 232, w: 124 };

// two grids of 40 run folders, strongest five on top, weakest five below: one row per agent, one column per task
// the grids fill the left two-thirds of the stage, so each folder and its sticker can be counted
const FOLD_W = 84;
const FOLD_H = 36;
const PITCH_X = 96;
const PITCH_Y = 42;
const GRID_X0 = 40;
const GRID_Y0 = [118, 384];
const STICKER_S = 1.9;
const GRID_X1 = GRID_X0 + 7 * PITCH_X + FOLD_W;
const GRID_H = 4 * PITCH_Y + FOLD_H;
const folderAt = (grid: number, i: number): Pt => [GRID_X0 + (i % 8) * PITCH_X, GRID_Y0[grid] + Math.floor(i / 8) * PITCH_Y];
/** the right-hand column: the habit chips, then each grid's count */
const COL_X = 830;
const rand = mulberry32(7);
const shuffled = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ i, r: rand() }))
    .sort((a, b) => a.r - b.r)
    .map((o) => o.i);
/** the order stickers land on the strongest shelf (the last five stay bare), and the 11 folders on the weakest:
 *  the first 8 take a solid sticker, the last 3 a faint outlined one (the paper gives 8 to 11 for three habits) */
const TOP_ORDER = shuffled(40);
const LOW_SOLID = 8;
const LOW_ORDER = shuffled(40).slice(0, 11);
const LOW_SET = new Set(LOW_ORDER);

// the strip of twelve runs
const STRIP_N = 12;
const FLIP = 7;
const STRIP_Y = 318;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  // Gemini's pair is on stage, dimming to the left, from the first frame
  const chartIn = ch('chartIn', 1);
  // Gemini's pair sits small and dimmed on the left from the first frame; Claude Fable's empty chart draws in beside it
  const open = ch('open');
  const frameIn = ch('frameIn');
  const of40 = ch('of40');
  const fabLbl = ch('fabLbl');
  const agent = ch('agent');
  const practice = ch('practice');
  const sim = ch('sim');
  const feed = ch('feed');
  const harder = ch('harder');
  const harderLbl = ch('harderLbl');
  const tabs = ch('tabs');
  const keepLbl = ch('keepLbl');
  const simOut = ch('simOut');
  const lines = ch('lines');
  const third = ch('third');
  const fabBr = ch('fabBr');
  const side = ch('side');
  const gemLit = ch('gemLit');
  const gemBr = ch('gemBr');
  const up = ch('up');
  const pairsOut = ch('pairsOut');
  const desk = ch('desk');
  const stack = ch('stack');
  const t19 = ch('t19');
  const t8 = ch('t8');
  const t152 = ch('t152');
  const blind = ch('blind');
  const readerOut = ch('readerOut');
  const shelves = ch('shelves');
  const runsLbl = ch('runsLbl');
  const heldLbl = ch('heldLbl');
  const litTop = ch('litTop');
  const n35 = ch('n35');
  const litLow = ch('litLow');
  const n9 = ch('n9');
  const lowIn = ch('lowIn');
  const methods = ch('methods');
  const pulse = ch('pulse');
  const link = ch('link');
  const broke = ch('broke');
  const fold = ch('fold');
  const strip = ch('strip');
  const flip = ch('flip');
  const twenty = ch('twenty');
  const hundred = ch('hundred');
  const half = ch('half');
  const stripOut = ch('stripOut');
  const end = ch('end');
  const aloneLbl = ch('aloneLbl');
  const blueBack = ch('blueBack');
  const scaleLbl = ch('scaleLbl');
  const tenLine = ch('tenLine');
  const lvlPrac = ch('lvlPrac');
  const lvlUnseen = ch('lvlUnseen');
  const simCap = ch('simCap');
  const of80 = ch('of80');
  const likeUnseen = ch('likeUnseen');
  const also = ch('also');

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the chart returns; Gemini's pair dims to the left; a second agent, Claude Fable 5.2
  tl.tween(open, 1, { at: voice.on(0, 'second') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(frameIn, 1, { at: voice.on(0, 'second'), dur: 1.6, ease: ease.draw });
  tl.tween(fabLbl, 1, { at: voice.on(0, 'Claude') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(agent, 1, { at: voice.on(0, 'Fable'), dur: 0.6, ease: ease.pop });

  // 1 — it builds harder cases with the task's own simulator
  tl.tween(practice, 1, { at: voice.on(1, 'practice'), dur: 0.6, ease: ease.enter });
  tl.tween(sim, 1, { at: voice.on(1, 'simulator') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(simCap, 1, { at: voice.on(1, 'simulator'), dur: 0.5, ease: ease.enter });
  tl.tween(simCap, 0, { at: voice.end(1) + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(feed, 1, { at: voice.on(1, 'models'), dur: 1.4, ease: ease.move });
  tl.tween(harder, 1, { at: voice.on(1, 'harder') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(harderLbl, 1, { at: voice.on(1, 'harder'), dur: 0.5, ease: ease.enter });

  // 2 — a change is kept only if it holds up
  tl.tween(tabs, 1, { at: voice.on(2, 'keeps') - 0.1, dur: 4.0, ease: ease.linear });
  tl.tween(keepLbl, 1, { at: voice.on(2, 'holds'), dur: 0.5, ease: ease.enter });

  // 3 — its two scores stay close and end under 0.01 apart; Gemini's ended about 0.07 apart, at the same scale
  tl.tween(simOut, 1, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(lines, 1, { at: voice.at(3) + 0.2, dur: voice.on(3, 'under') - voice.at(3) - 0.3, ease: ease.move });
  tl.tween(third, 1, { at: voice.on(3, 'third'), dur: 0.5, ease: ease.enter });
  tl.tween(third, 0, { at: voice.on(3, 'under') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(agent, 0, { at: voice.on(3, 'under') - 0.2, dur: 0.5, ease: ease.enter });
  // the two unnamed scores' bracket opens on "end under 0.01 apart"; Gemini's on "Gemini's"
  tl.tween(fabBr, 1, { at: voice.on(3, 'end'), dur: 0.7, ease: ease.move });
  const gems = voice.on(3, "Gemini's");
  tl.tween(side, 1, { at: gems - 0.15, dur: 1.2, ease: ease.move });
  tl.tween(gemLit, 1, { at: gems - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gemBr, 1, { at: gems, dur: 0.9, ease: ease.move });

  // 4 — the two pairs move up and stay small at the top through the line; the reader comes in on "authors" and goes
  // through every run, 19 agents by 8 tasks, without scores
  tl.tween(up, 1, { at: voice.at(4), dur: 1.0, ease: ease.move });
  tl.tween(desk, 1, { at: voice.on(4, 'authors'), dur: 0.8, ease: ease.move });
  tl.tween(pairsOut, 1, { at: voice.at(5) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(stack, 1, { at: voice.on(4, 'every'), dur: voice.after(4, 'tasks') - voice.on(4, 'every'), ease: ease.linear });
  tl.tween(t19, 1, { at: voice.on(4, '19'), dur: 0.4, ease: ease.enter });
  tl.tween(t8, 1, { at: voice.on(4, 'eight'), dur: 0.4, ease: ease.enter });
  tl.tween(of80, 1, { at: voice.on(4, 'eight'), dur: 0.5, ease: ease.enter });
  tl.tween(t152, 1, { at: voice.after(4, 'tasks'), dur: 0.5, ease: ease.enter });
  tl.tween(blind, 1, { at: voice.on(4, 'without'), dur: 0.5, ease: ease.pop });

  // 5 — two shelves of 40 run folders; sealed-box stickers land where a run built its own held-out check
  tl.tween(readerOut, 1, { at: voice.at(5) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(shelves, 1, { at: voice.on(5, 'strongest') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(runsLbl, 1, { at: voice.on(5, 'agents'), dur: 0.5, ease: ease.enter });
  tl.tween(heldLbl, 1, { at: voice.on(5, 'held-out'), dur: 0.5, ease: ease.enter });
  // "kept aside from tuning": the chip gains its tie to chapter one's unseen cases
  tl.tween(likeUnseen, 1, { at: voice.on(5, 'kept aside from tuning'), dur: 0.5, ease: ease.enter });
  tl.tween(litTop, 35, { at: voice.on(5, 'held-out'), dur: voice.on(5, 'most') + 0.4 - voice.on(5, 'held-out'), ease: ease.linear });

  // 6 — 35 of 40; 8 to 11 of 40 (eight solid stickers, then three faint ones)
  tl.tween(n35, 1, { at: voice.on(6, '35'), dur: 0.5, ease: ease.pop });
  tl.tween(of40, 1, { at: voice.on(6, '40'), dur: 0.4, ease: ease.enter });
  tl.tween(lowIn, 1, { at: voice.on(6, 'weakest') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(litLow, LOW_SOLID, { at: voice.on(6, '8') - 0.15, dur: 0.45, ease: ease.linear });
  tl.tween(litLow, 11, { at: voice.on(6, '11') - 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(n9, 1, { at: voice.on(6, '8'), dur: 0.5, ease: ease.pop });
  // "that check and two like it": two more habits light beside "held-out check"; they go once the line is over
  // they take the two rows under the chip; its "like unseen cases" line steps aside for them and comes back after
  tl.tween(likeUnseen, 0, { at: voice.on(6, 'two') - 0.35, dur: 0.3, ease: ease.enter });
  tl.tween(also, 1, { at: voice.on(6, 'two') - 0.05, dur: 0.6, ease: ease.linear });
  tl.tween(also, 0, { at: voice.end(6) + 0.35, dur: 0.5, ease: ease.enter });
  tl.tween(likeUnseen, 1, { at: voice.end(6) + 0.85, dur: 0.5, ease: ease.enter });

  // 7 — the same variety of methods; more checking
  tl.tween(methods, 1, { at: voice.on(7, 'many different methods') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(7, 'checked'), dur: 1.2, ease: ease.linear });

  // 8 — a pattern, not proof
  tl.tween(methods, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(link, 1, { at: voice.on(8, 'pattern') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(broke, 1, { at: voice.on(8, "doesn't") - 0.05, dur: 0.6, ease: ease.move });

  // 9 — one run in twelve: practice at least 20, unseen at or under the dashed "half of 20" line; the scale is the exam's
  // own, 0 to 100, not the power line's 0 to 1
  // the strip of twelve comes in while the grids fold away, so the stage never stands empty
  tl.tween(fold, 1, { at: voice.at(9) - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(strip, 1, { at: voice.at(9) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(flip, 1, { at: voice.on(9, 'one') - 0.1, dur: 1.0, ease: ease.move });
  // on "20 out of 100" the axis with its 0 and 100, both captions and the amber bar arrive together; the dashed line,
  // "half of 20" and the solid blue bar on "half that or less"; the scale's name on "the exam's own scale"
  const t20 = voice.on(9, '20 out of 100');
  tl.tween(twenty, 1, { at: t20 - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(hundred, 1, { at: t20 - 0.05, dur: 0.5, ease: ease.enter });
  const hf = voice.on(9, 'half that or less');
  tl.tween(tenLine, 1, { at: hf - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(half, 1, { at: hf - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(scaleLbl, 1, { at: voice.on(9, "exam's") - 0.1, dur: 0.5, ease: ease.enter });

  // 10 — the two pairs side by side on one scale, amber ends first; a level line from Gemini's practice end shows it
  // ahead on practice, then the unseen lines return and a level line from Gemini's unseen end shows Claude Fable ahead
  tl.tween(stripOut, 1, { at: voice.at(10), dur: 0.6, ease: ease.enter });
  tl.tween(end, 1, { at: voice.at(10) + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(aloneLbl, 1, { at: voice.on(10, 'alone'), dur: 0.5, ease: ease.enter });
  tl.tween(lvlPrac, 1, { at: voice.on(10, 'Gemini') - 0.05, dur: 0.7, ease: ease.draw });
  tl.tween(blueBack, 1, { at: voice.on(10, 'unseen') - 0.1, dur: 0.85, ease: ease.draw });
  tl.tween(lvlUnseen, 1, { at: voice.on(10, 'Claude') - 0.05, dur: 0.7, ease: ease.draw });

  return {
    tl, D, life, chartIn, open, frameIn, of40, fabLbl, agent, practice, sim, feed, harder, harderLbl, tabs, keepLbl, simOut, lines, third,
    fabBr, side, gemLit, gemBr, up, pairsOut, desk, stack, t19, t8, t152, blind, readerOut, shelves, runsLbl, heldLbl, litTop, n35,
    litLow, n9, lowIn, methods, pulse, link, broke, fold, strip, flip, twenty, hundred, half, stripOut, end, aloneLbl, blueBack,
    scaleLbl, tenLine, lvlPrac, lvlUnseen, simCap, of80, also, likeUnseen,
  };
}
const scene = buildScene();

/** One pair of lines through a placement, with its names, its end bracket and the bracket's label. Gemini's pair is
 *  amber (practice) and pale blue (unseen). Claude Fable's two lines are neutral grey and unnamed: the paper gives the
 *  two end values, 0.883 and 0.892, but not which is which. */
function Pair({
  which,
  place,
  u = 1,
  blue = 1,
  opacity = 1,
  width = 5,
  legend = 0,
  blueLegend = legend,
  br = 0,
  brLbl = br,
  values = 0,
  blueValue = values,
  t = 0,
}: {
  which: 'gem' | 'fab';
  place: Place;
  u?: number;
  blue?: number;
  opacity?: number;
  width?: number;
  legend?: number;
  blueLegend?: number;
  br?: number;
  brLbl?: number;
  /** the end values beside the end dots (the closing frame) */
  values?: number;
  blueValue?: number;
  t?: number;
}) {
  if (opacity <= 0.01) return null;
  const tf = `translate(${place.tx},${place.ty}) scale(${place.k})`;
  // the end dots breathe, so a held picture never goes fully still
  const halo = 0.4 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.4 + (which === 'gem' ? 0 : 1.7)));
  if (which === 'gem') {
    const a = apply(place, G.aEnd);
    const b = apply(place, G.bEnd);
    return (
      <g opacity={opacity}>
        <g transform={tf}>
          <ScoreLine tr={G.blueEarly} u={blue} kind="unseen" width={width} />
          <ScoreLine tr={G.blueLate} u={clamp(blue * 2 - 1)} kind="unseen" width={width} />
          <ScoreLine tr={G.amberEarly} u={u} kind="practice" width={width} />
          <ScoreLine tr={G.amberLate} u={u} kind="practice" width={width} />
        </g>
        {u > 0.99 && <Dot x={a[0]} y={a[1]} r={9} kind="practice" halo={halo} />}
        {blue > 0.99 && <Dot x={b[0]} y={b[1]} r={9} kind="unseen" halo={halo} />}
        <Brace x={a[0] + 14} y0={a[1] + 4} y1={b[1] - 4} d={14} u={br} color={INK} width={2.5} />
        <Label x={a[0] + 38} y={a[1] + 8} size={22} color={AMBER} opacity={legend}>
          practice
        </Label>
        <Label x={a[0] + 38} y={b[1] + 8} size={22} color={BLUE} opacity={blueLegend}>
          unseen
        </Label>
        <Label x={b[0] + 4} y={b[1] + 40} size={24} color={INK} anchor="end" weight={700} opacity={clamp(brLbl * 2 - 0.8)}>
          0.916 − 0.848 = 0.068
        </Label>
        <Label x={a[0]} y={a[1] - 22} size={26} color={AMBER} anchor="middle" weight={700} opacity={values}>
          0.916
        </Label>
        <Label x={b[0]} y={b[1] + 40} size={26} color={BLUE} anchor="middle" weight={700} opacity={blueValue}>
          0.848
        </Label>
      </g>
    );
  }
  const hi = apply(place, F.endHi);
  const lo = apply(place, F.endLo);
  return (
    <g opacity={opacity}>
      <g transform={tf}>
        <ScoreLine tr={F.two} u={u} kind="practice" color={GREY} width={width * 0.85} glow={0.6} />
        <ScoreLine tr={F.one} u={u} kind="practice" color={GREY} width={width * 0.85} glow={0.6} />
      </g>
      {u > 0.99 && (
        <g>
          <circle cx={hi[0]} cy={hi[1]} r={11} fill={GREY} opacity={0.12 * (0.6 + halo)} />
          <circle cx={hi[0]} cy={hi[1]} r={5} fill={GREY} />
          <circle cx={lo[0]} cy={lo[1]} r={11} fill={GREY} opacity={0.12 * (0.6 + halo)} />
          <circle cx={lo[0]} cy={lo[1]} r={5} fill={GREY} />
        </g>
      )}
      {br > 0.01 && (
        <path
          d={`M${hi[0] + 10},${hi[1]} L${hi[0] + 17},${hi[1]} L${hi[0] + 17},${lo[1]} L${lo[0] + 10},${lo[1]}`}
          fill="none"
          stroke={INK}
          strokeWidth={2.2}
          strokeLinejoin="round"
          opacity={clamp(br * 2)}
        />
      )}
      <Label x={hi[0] + 18} y={hi[1] - 52} size={24} color={INK} anchor="end" weight={700} opacity={clamp(brLbl * 2 - 0.8)}>
        Claude Fable 5.2: two scores,
      </Label>
      <Label x={hi[0] + 18} y={hi[1] - 24} size={24} color={INK} anchor="end" weight={700} opacity={clamp(brLbl * 2 - 0.8)}>
        0.883 and 0.892
      </Label>
      <Label x={hi[0] + 26} y={hi[1] - 6} size={24} color={INK} weight={700} opacity={values}>
        0.892
      </Label>
      <Label x={lo[0] + 26} y={lo[1] + 26} size={24} color={INK} weight={700} opacity={values}>
        0.883
      </Label>
    </g>
  );
}

/** Chapter end: thin level lines from Gemini's end dots across past Claude Fable's two ends, with their tags. */
function LevelLines({ lvlPrac, lvlUnseen }: { lvlPrac: number; lvlUnseen: number }) {
  const a = apply(GEM_SIDE, G.aEnd);
  const b = apply(GEM_SIDE, G.bEnd);
  const e = apply(FAB_SIDE, F.endHi);
  const xEnd = e[0] + 34;
  return (
    <g>
      {lvlPrac > 0.01 && (
        <g>
          <line x1={a[0] + 10} x2={lerp(a[0] + 10, xEnd, lvlPrac)} y1={a[1]} y2={a[1]} stroke={AMBER} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
          <Label x={xEnd} y={a[1] - 14} size={24} anchor="end" weight={700} color={AMBER} opacity={clamp(lvlPrac * 2 - 1)}>
            practice: Gemini ahead
          </Label>
        </g>
      )}
      {lvlUnseen > 0.01 && (
        <g>
          <line x1={b[0] + 10} x2={lerp(b[0] + 10, xEnd, lvlUnseen)} y1={b[1]} y2={b[1]} stroke={BLUE} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
          <Label x={xEnd} y={b[1] + 32} size={24} anchor="end" weight={700} color={BLUE} opacity={clamp(lvlUnseen * 2 - 1)}>
            unseen: Claude Fable ahead
          </Label>
          <Label x={xEnd} y={b[1] + 62} size={22} anchor="end" color={INK} opacity={clamp(lvlUnseen * 2 - 1)}>
            both Fable scores are above 0.848
          </Label>
        </g>
      )}
    </g>
  );
}

/** The simulator: a small machine with a lit grid of power lines inside. */
function Simulator({ x, y, u, t }: { x: number; y: number; u: number; t: number }) {
  if (u <= 0.01) return null;
  const nodes: Pt[] = [
    [-40, -18],
    [-8, -26],
    [26, -14],
    [44, 12],
    [8, 16],
    [-30, 18],
  ];
  const edges: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 0],
    [1, 4],
  ];
  return (
    <g transform={`translate(${x},${y}) scale(${0.6 + 0.4 * u})`} opacity={clamp(u)}>
      <rect x={-86} y={-62} width={172} height={124} rx={14} fill="#1a2234" stroke={DIM} strokeWidth={2.5} />
      <rect x={-72} y={-48} width={144} height={96} rx={8} fill="#0b111d" />
      {edges.map(([a, b], i) => (
        <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke={INK} strokeWidth={2} opacity={0.4} />
      ))}
      {nodes.map((n, i) => (
        <circle key={i} cx={n[0]} cy={n[1]} r={5} fill={INK} opacity={0.5 + 0.5 * Math.max(0, Math.sin(t * 3 - i * 1.1))} />
      ))}
      <circle cx={-72} cy={0} r={6} fill="#0b111d" stroke={DIM} strokeWidth={2} />
      <circle cx={72} cy={0} r={6} fill="#0b111d" stroke={DIM} strokeWidth={2} />
    </g>
  );
}

/** A small sealed-box sticker: the chapter-two box, marking a run that built its own held-out check. */
function Sticker({ x, y, s = 1, opacity = 1, glow = 0, faint = false }: { x: number; y: number; s?: number; opacity?: number; glow?: number; faint?: boolean }) {
  if (opacity <= 0.01 || s <= 0.01) return null;
  if (faint) {
    // a faint, outlined sticker: the same box drawn in outline only
    return (
      <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity * 0.6}>
        <path d="M-7,-5 L-3,-8 L10,-8 L10,4 L7,7 L-7,7 Z" fill="none" stroke="#c9d4ea" strokeWidth={1.1} strokeLinejoin="round" />
        <path d="M-7,-5 L7,-5 L10,-8 M7,-5 L7,7" fill="none" stroke="#c9d4ea" strokeWidth={0.9} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {glow > 0.01 && <circle r={14} fill={BLUE} opacity={0.25 * glow} />}
      <path d="M-7,-5 L-3,-8 L10,-8 L7,-5 Z" fill="#8b9bbd" />
      <path d="M7,-5 L10,-8 L10,4 L7,7 Z" fill="#323d55" />
      <rect x={-7} y={-5} width={14} height={12} fill="#6a7ba0" stroke="#c9d4ea" strokeWidth={0.8} />
      <circle cx={0} cy={0.5} r={1.8} fill="#0a0e18" />
    </g>
  );
}

/** The reader: a small blindfolded figure at a desk, reading one transcript. */
function Reader({ x, y, u, blind, t, reading }: { x: number; y: number; u: number; blind: number; t: number; reading: number }) {
  if (u <= 0.01) return null;
  const bob = Math.sin(t * 1.6) * 2;
  return (
    <g opacity={u} transform={`translate(0,${(1 - u) * 20})`}>
      {/* figure */}
      <path d={`M${x - 52},${y} Q${x - 50},${y - 70} ${x},${y - 78} Q${x + 50},${y - 70} ${x + 52},${y} Z`} fill="#26324c" stroke="#5a6c94" strokeWidth={1.5} />
      <circle cx={x} cy={y - 112 + bob} r={30} fill="#33405e" stroke="#7d8fb3" strokeWidth={1.5} />
      {blind > 0.01 && (
        <g opacity={clamp(blind)}>
          <rect x={x - 33} y={y - 122 + bob} width={66 * clamp(blind)} height={15} rx={5} fill="#141b2c" stroke={ROSE} strokeWidth={2} />
          <path d={`M${x + 30},${y - 116 + bob} l14,8 M${x + 30},${y - 112 + bob} l12,14`} stroke={ROSE} strokeWidth={2} strokeLinecap="round" opacity={clamp(blind)} />
        </g>
      )}
      {blind < 0.5 && (
        <g>
          <circle cx={x - 10} cy={y - 114 + bob} r={3.5} fill={INK} />
          <circle cx={x + 10} cy={y - 114 + bob} r={3.5} fill={INK} />
        </g>
      )}
      {/* desk */}
      <rect x={x - 160} y={y} width={320} height={14} rx={4} fill="#2f3b58" stroke="#6a7ba0" strokeWidth={1.2} />
      <rect x={x - 146} y={y + 14} width={10} height={44} fill="#222b40" />
      <rect x={x + 136} y={y + 14} width={10} height={44} fill="#222b40" />
      {/* the transcript in front of it */}
      {reading > 0.01 && (
        <g opacity={reading}>
          <rect x={x - 36} y={y - 22} width={72} height={20} rx={3} fill="#e8edf6" opacity={0.92} transform={`rotate(-4,${x},${y - 12})`} />
          {[0, 1, 2].map((i) => (
            <line key={i} x1={x - 28} x2={x + 22 - i * 9} y1={y - 17 + i * 5} y2={y - 17 + i * 5} stroke="#3a4560" strokeWidth={1.6} transform={`rotate(-4,${x},${y - 12})`} />
          ))}
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const g = (c: (typeof S)['life']) => s.get(c);
  const lifeT = g(S.life) * S.D;
  const open = g(S.open);
  const side = g(S.side);
  const up = g(S.up);
  const end = g(S.end);
  const stripOut = g(S.stripOut);

  // ── the two pairs ──
  let gemPlace: Place;
  let fabPlace: Place;
  if (end > 0) {
    gemPlace = GEM_SIDE;
    fabPlace = FAB_SIDE;
  } else if (up > 0) {
    gemPlace = mix(GEM_SIDE, GEM_TOP, up);
    fabPlace = mix(FAB_SIDE, FAB_TOP, up);
  } else if (side > 0) {
    gemPlace = mix(GEM_SMALL, GEM_SIDE, side);
    fabPlace = mix(FAB_BIG, FAB_SIDE, side);
  } else {
    gemPlace = mix(GEM_START, GEM_SMALL, open);
    fabPlace = FAB_BIG;
  }
  const pairOp = end > 0 ? end : (1 - g(S.pairsOut)) * g(S.chartIn);
  const lines = g(S.lines);
  const blueBack = g(S.blueBack);
  const gemLit = g(S.gemLit);
  const gemDim = end > 0 ? 1 : lerp(lerp(0.85, 0.6, open), 1, gemLit);
  const gemBlue = end > 0 ? blueBack : 1;
  const fabU = end > 0 ? 1 : lines;
  const gemBr = end > 0 ? blueBack : g(S.gemBr);
  const fabBr = end > 0 ? blueBack : g(S.fabBr);
  const gemLegend = 1;
  const vis = end > 0 ? 1 : 1 - up;

  // the Fable agent rides its practice line
  const agentU = g(S.agent) * (1 - up);
  // it rides just above its two unnamed lines, on neither one
  const hOne = cut(F.one, lines).head;
  const hTwo = cut(F.two, lines).head;
  const head = apply(fabPlace, [(hOne[0] + hTwo[0]) / 2, Math.min(hOne[1], hTwo[1]) - 4]);
  const start = apply(FAB_BIG, F.one.pts[0]);
  const ride = lines > 0.001 ? head : start;
  const tap = lines > 0.001 && lines < 0.999 ? 6 * (0.5 - 0.5 * Math.cos(lifeT * 9)) : 4 * (0.5 - 0.5 * Math.cos(lifeT * 4));

  // ── the simulator scene ──
  const simOut = g(S.simOut);
  const simOp = 1 - simOut;
  const practice = g(S.practice);
  const sim = g(S.sim);
  const feed = g(S.feed);
  const harder = g(S.harder);
  const tabs = g(S.tabs);
  const SIM = { x: 740, y: 300 };
  const PRAC: Pt = [585, 300];
  const HARD = { x: 925, y: 336 };
  const pracX = lerp(PRAC[0], SIM.x, smooth(feed));
  const pracOp = practice * (1 - clamp((feed - 0.6) * 4)) * simOp;
  const hardEls: ReactNode[] = [];
  if (harder > 0.01 && simOp > 0.01) {
    for (let i = 0; i < 7; i++) {
      const u = stag(harder, i, 7, 0.4);
      if (u <= 0.01) continue;
      const jx = Math.sin(i * 2.7) * 5;
      const rot = Math.sin(i * 1.9) * 7;
      hardEls.push(<Card key={`h${i}`} x={lerp(SIM.x + 60, HARD.x + jx, u)} y={HARD.y - i * 13} w={64} h={82} rot={rot * u} color={INK} fill="#182033" opacity={u * simOp} marks={4} />);
    }
  }
  const tabEls: ReactNode[] = [];
  if (tabs > 0.001 && simOp > 0.01) {
    const outcomes = [false, true, false];
    outcomes.forEach((ok, i) => {
      const u = clamp(tabs * 3 - i);
      if (u <= 0.001) return;
      const go = clamp(u / 0.45);
      const res = clamp((u - 0.45) / 0.2);
      const after = clamp((u - 0.65) / 0.35);
      const tx0 = 590;
      const ty0 = 230;
      const hitX = HARD.x - 52;
      const hitY = HARD.y - 50;
      let x = lerp(tx0, hitX, smooth(go));
      let y = lerp(ty0, hitY, smooth(go));
      let op = 1;
      if (u >= 0.45) {
        if (ok) {
          x = lerp(hitX, start[0] + 40, smooth(after));
          y = lerp(hitY, start[1] - 30, smooth(after)) - Math.sin(Math.PI * after) * 60;
          op = 1 - clamp((after - 0.8) * 5);
        } else {
          x = hitX;
          y = hitY + after * after * 160;
          op = 1 - after;
        }
      }
      tabEls.push(
        <g key={`t${i}`} opacity={op * simOp}>
          <rect x={x - 24} y={y - 14} width={48} height={28} rx={7} fill={res > 0.5 && !ok ? '#2a1620' : '#2a2214'} stroke={res > 0.5 ? (ok ? GREEN : ROSE) : AMBER} strokeWidth={3} />
          {res > 0.01 && (
            <g transform={`translate(${x + 30},${y - 22}) scale(${res})`}>
              <circle r={14} fill={ok ? GREEN : ROSE} />
              {ok ? (
                <path d="M-6,0 L-2,5 L6,-5" fill="none" stroke="#06281b" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <path d="M-5,-5 L5,5 M5,-5 L-5,5" stroke="#2a0d14" strokeWidth={3} strokeLinecap="round" />
              )}
            </g>
          )}
        </g>,
      );
    });
  }

  // ── the reader and the transcripts ──
  const deskU = g(S.desk) * (1 - g(S.readerOut));
  const stackU = g(S.stack);
  const blind = g(S.blind);
  const sheetH = STK.h * stackU;
  const stackTop = STK.base - sheetH;
  const sheetLines: ReactNode[] = [];
  for (let y = STK.base - 5; y > stackTop + 2; y -= 6) {
    sheetLines.push(<line key={y} x1={STK.x - STK.w / 2 + 2} x2={STK.x + STK.w / 2 - 2} y1={y} y2={y} stroke="#9fb0cf" strokeWidth={1} opacity={0.35} />);
  }
  const readPhase = ((lifeT * 0.8) % 1 + 1) % 1;
  const flying = deskU > 0.5 && stackU > 0.15;
  // sheets leave from the stack's left side, below its tag
  const fly: Pt = [lerp(STK.x - STK.w / 2 - 20, DESK.x, smooth(readPhase)), lerp(stackTop + 14, DESK.y - 12, smooth(readPhase)) - Math.sin(Math.PI * readPhase) * 16];

  // ── the two grids of run folders ──
  const shelvesU = g(S.shelves) * (1 - g(S.fold));
  const litTop = g(S.litTop);
  const litLow = g(S.litLow);
  const pulse = g(S.pulse);
  const pulseGlow = pulse > 0 && pulse < 1 ? Math.sin(pulse * Math.PI * 3) ** 2 : 0;
  const folderEls: ReactNode[] = [];
  if (shelvesU > 0.01) {
    for (let grid = 0; grid < 2; grid++) {
      const slide = (1 - g(S.shelves)) * (grid === 0 ? -24 : 24);
      // the weakest five's grid waits, dim, until the narrator gets to them
      const gridOp = shelvesU * (grid === 0 ? 1 : lerp(0.35, 1, g(S.lowIn)));
      for (let i = 0; i < 40; i++) {
        const [x, y0] = folderAt(grid, i);
        const y = y0 + slide;
        let stuck = 0;
        let faint = false;
        if (grid === 0) {
          stuck = clamp(litTop - TOP_ORDER.indexOf(i));
        } else if (LOW_SET.has(i)) {
          const k = LOW_ORDER.indexOf(i);
          stuck = clamp(litLow - k);
          faint = k >= LOW_SOLID;
        }
        const solid = faint ? 0 : stuck;
        folderEls.push(
          <g key={`f${grid}-${i}`} opacity={gridOp}>
            <path d={`M${x},${y + 4} L${x},${y - 5} Q${x},${y - 7} ${x + 2},${y - 7} L${x + 26},${y - 7} L${x + 31},${y}`} fill={solid > 0.5 ? '#2b3d62' : '#131a2a'} stroke={solid > 0.5 ? BLUE : '#4a5873'} strokeWidth={1.4} />
            <rect x={x} y={y} width={FOLD_W} height={FOLD_H} rx={3} fill={solid > 0.5 ? '#2b3d62' : '#131a2a'} stroke={solid > 0.5 ? BLUE : '#4a5873'} strokeWidth={solid > 0.5 ? 1.8 : 1.3} />
            <Sticker x={x + FOLD_W / 2 - 2} y={y + FOLD_H / 2} s={STICKER_S * (0.6 + 0.4 * stuck)} opacity={stuck} glow={faint ? 0 : Math.max(0.35, pulseGlow) * stuck} faint={faint} />
          </g>,
        );
      }
    }
  }
  const link = g(S.link);
  const broke = g(S.broke);
  const LX = 1180;
  const midY = (GRID_Y0[0] + GRID_H + GRID_Y0[1]) / 2 + 2;

  // ── the strip of twelve ──
  const strip = g(S.strip);
  const flip = g(S.flip);
  const half = g(S.half);
  const twenty = g(S.twenty);
  const hundred = g(S.hundred);
  const tenLine = g(S.tenLine);
  const scaleLbl = g(S.scaleLbl);
  const grow = smooth(clamp((flip - 0.3) / 0.7));
  const stripEls: ReactNode[] = [];
  let stripX0 = 0;
  if (strip > 0.01 && stripOut < 0.999) {
    const baseW = 60;
    const pitch = 72;
    const bigW = 380;
    const extra = (bigW - baseW) * grow;
    const total = (STRIP_N - 1) * pitch + extra;
    const x0 = 640 - total / 2;
    stripX0 = x0;
    for (let i = 0; i < STRIP_N; i++) {
      const u = stag(strip, i, STRIP_N, 0.4);
      const shift = i > FLIP ? extra : i === FLIP ? extra / 2 : 0;
      const x = x0 + i * pitch + shift;
      if (i !== FLIP) {
        // while the strip is alone the runs stand tall; they settle back as the one run opens
        stripEls.push(<Card key={`s${i}`} x={x} y={STRIP_Y + (1 - u) * 30} w={baseW} h={lerp(136, 88, grow)} color={INK} opacity={u * (1 - stripOut)} marks={Math.round(lerp(6, 4, grow))} />);
        continue;
      }
      const turning = flip < 0.5 ? Math.cos(Math.PI * flip) : -Math.cos(Math.PI * flip);
      const face = flip >= 0.5;
      const w = lerp(baseW, bigW, grow);
      const h = lerp(136, 316, grow);
      const cy = STRIP_Y;
      const scale = 190;
      const fy = cy + 104;
      const amberH = (20 / 100) * scale * twenty;
      // the unseen bar fills solid to 10, half of 20, with the dashed line at its top
      const tenY = fy - (10 / 100) * scale;
      const blueH = (10 / 100) * scale * half;
      const AX = x - 68;
      const BX = x + 82;
      stripEls.push(
        <g key="flip" opacity={u * (1 - stripOut)} transform={`translate(${x},${cy}) scale(${Math.max(0.02, Math.abs(turning))},1) translate(${-x},${-cy})`}>
          {!face && <Card x={x} y={cy} w={w} h={h} color={INK} marks={4} />}
          {face && (
            <g>
              <rect x={x - w / 2} y={cy - h / 2} width={w} height={h} rx={12} fill="#141b2c" stroke={INK} strokeWidth={2.5} />
              {grow > 0.5 && (
                <g opacity={clamp((grow - 0.5) * 2)}>
                  <line x1={x - 104} x2={x - 104} y1={fy} y2={fy - scale * hundred} stroke={DIM} strokeWidth={2} opacity={clamp(hundred * 3)} />
                  <line x1={x - 110} x2={x - 98} y1={fy - scale} y2={fy - scale} stroke={DIM} strokeWidth={2} opacity={hundred} />
                  <line x1={x - 110} x2={x + 130} y1={fy} y2={fy} stroke={DIM} strokeWidth={2} />
                  <Label x={x} y={cy - h / 2 + 30} size={26} anchor="middle" weight={700} color={INK} opacity={scaleLbl}>
                    exam score, 0 to 100
                  </Label>
                  <Label x={x} y={cy - h / 2 + 56} size={24} anchor="middle" color={DIM} opacity={scaleLbl}>
                    power-line score was 0 to 1
                  </Label>
                  {/* the axis ends, named on "out of 100": captions outside the card's left edge, with leaders */}
                  <g opacity={hundred}>
                    <line x1={x - 196} x2={x - 112} y1={fy - scale} y2={fy - scale} stroke={DIM} strokeWidth={1.5} strokeDasharray="2 5" />
                    <line x1={x - 196} x2={x - 112} y1={fy + 22} y2={fy + 2} stroke={DIM} strokeWidth={1.5} strokeDasharray="2 5" />
                    <Label x={x - 204} y={fy - scale + 8} size={24} color={INK} anchor="end">
                      100 = a task's ceiling
                    </Label>
                    <Label x={x - 204} y={fy + 30} size={24} color={INK} anchor="end">
                      0 = starting method
                    </Label>
                  </g>
                  {tenLine > 0.01 && (
                    <g opacity={tenLine}>
                      <line x1={x - 104} x2={lerp(x - 104, x + w / 2 - 12, tenLine)} y1={tenY} y2={tenY} stroke={INK} strokeWidth={2} strokeDasharray="6 6" opacity={0.55} />
                      <line x1={x - 196} x2={x - 112} y1={tenY} y2={tenY} stroke={INK} strokeWidth={1.5} strokeDasharray="2 5" opacity={0.55} />
                      <Label x={x - 204} y={tenY + 8} size={22} anchor="end" color={INK}>
                        half of 20
                      </Label>
                    </g>
                  )}
                  <rect x={AX - 22} y={fy - amberH} width={44} height={amberH} rx={3} fill={AMBER} />
                  {blueH > 0.5 && <rect x={BX - 22} y={fy - blueH} width={44} height={blueH} rx={3} fill={BLUE} />}
                  <Label x={AX} y={fy - amberH - 12} size={36} anchor="middle" weight={700} color={AMBER} opacity={twenty}>
                    20
                  </Label>
                  <Label x={AX} y={fy + 32} size={22} anchor="middle" color={AMBER} opacity={twenty}>
                    practice
                  </Label>
                  <Label x={BX} y={fy + 32} size={22} anchor="middle" color={BLUE} opacity={twenty}>
                    unseen
                  </Label>
                  <Label x={BX} y={tenY - 14} size={24} anchor="middle" color={BLUE} opacity={half}>
                    half or less
                  </Label>
                </g>
              )}
            </g>
          )}
        </g>,
      );
    }
  }

  return (
    <g>
      {/* the big chart's frame on the right, while Fable works */}
      <g transform={`translate(${FAB_BIG.tx},${FAB_BIG.ty}) scale(${FAB_BIG.k})`} opacity={1 - side}>
        <Grid x0={BIG.x0} x1={BIG.x1} y0={BIG.yt} y1={BIG.yb} step={50} opacity={g(S.frameIn)} />
        <line x1={BIG.x0} x2={lerp(BIG.x0, BIG.x1, g(S.frameIn))} y1={BIG.yb} y2={BIG.yb} stroke={INK} strokeWidth={3} opacity={0.6} />
      </g>

      <Pair
        which="gem"
        place={gemPlace}
        u={1}
        blue={gemBlue}
        opacity={pairOp * gemDim}
        width={end > 0 ? 6 : 4.5}
        legend={end > 0 ? 0 : gemLegend * vis}
        blueLegend={end > 0 ? 0 : gemLegend * vis}
        br={gemBr * vis}
        brLbl={end > 0 ? 0 : gemBr * vis}
        values={end > 0 ? end : 0}
        blueValue={end > 0 ? blueBack : 0}
        t={lifeT}
      />
      <Pair which="fab" place={fabPlace} u={fabU} opacity={pairOp * clamp(open * 2)} width={end > 0 ? 6 : 4.5} br={fabBr * vis} brLbl={end > 0 ? 0 : fabBr * vis} values={end > 0 ? end : 0} t={lifeT} />
      {/* the flip: Gemini ahead on practice, Claude Fable ahead on unseen (both its scores sit between the two) */}
      {end > 0 && <LevelLines lvlPrac={g(S.lvlPrac)} lvlUnseen={g(S.lvlUnseen)} />}
      {/* the third version, where they come together */}
      {g(S.third) > 0.01 && (
        <line
          x1={apply(FAB_BIG, F.oneDots[1])[0]}
          x2={apply(FAB_BIG, F.oneDots[1])[0]}
          y1={apply(FAB_BIG, F.oneDots[1])[1] - 36}
          y2={apply(FAB_BIG, [BIG.x0, BIG.yb])[1]}
          stroke={GREEN}
          strokeWidth={2}
          strokeDasharray="4 6"
          opacity={g(S.third) * 0.8}
        />
      )}

      {/* names, under each chart */}
      <Label x={apply(gemPlace, [BIG.x0, BIG.yb])[0]} y={apply(gemPlace, [BIG.x0, BIG.yb])[1] + 40} size={28} color={DIM} opacity={pairOp * vis}>
        Gemini 4 Argon
      </Label>
      <Label x={apply(fabPlace, [BIG.x0, BIG.yb])[0]} y={apply(fabPlace, [BIG.x0, BIG.yb])[1] + 40} size={28} color={end > 0 || side > 0.5 ? DIM : INK} opacity={(end > 0 ? end : g(S.fabLbl)) * vis}>
        Claude Fable 5.2
      </Label>
      <Label x={end > 0 ? 640 : lerp(1032, 640, side)} y={end > 0 ? 448 : lerp(146, 448, side)} size={21} color={DIM} anchor={end > 0 || side > 0.5 ? 'middle' : 'end'} opacity={(end > 0 ? end : clamp(lines * 2 - 1)) * vis}>
        line shapes: an example
      </Label>
      <Label x={640} y={96} size={34} anchor="middle" color={INK} opacity={g(S.aloneLbl)}>
        practice score alone is not enough
      </Label>

      {/* the simulator */}
      {practice > 0.01 && pracOp > 0.01 && <Card x={pracX} y={PRAC[1]} w={60} h={78} color={AMBER} fill="#2a2214" s={1 - 0.5 * clamp((feed - 0.5) * 2)} opacity={pracOp} marks={4} />}
      <Simulator x={SIM.x} y={SIM.y} u={sim * simOp} t={lifeT} />
      <Label x={SIM.x} y={SIM.y + 100} size={26} anchor="middle" color={INK} opacity={sim * simOp}>
        simulator
      </Label>
      {/* the gloss sits above the machine, clear of the chart's axis, on a plate so no grid line runs through it */}
      {g(S.simCap) * simOp > 0.01 && (
        <g opacity={g(S.simCap) * simOp}>
          <rect x={SIM.x - 238} y={SIM.y - 122} width={420} height={34} rx={8} fill="#0b1020" />
          <Label x={SIM.x - 28} y={SIM.y - 100} size={22} anchor="middle" color={DIM}>
            power-flow engine: a model of the grid
          </Label>
        </g>
      )}
      {hardEls}
      <Label x={HARD.x} y={HARD.y - 182} size={26} anchor="middle" color={INK} opacity={g(S.harderLbl) * simOp}>
        simulated harder cases
      </Label>
      {tabEls}
      <Label x={HARD.x - 10} y={HARD.y + 72} size={26} color={GREEN} opacity={g(S.keepLbl) * simOp}>
        keep only if it holds
      </Label>

      <Agent id={`${ID}-agent`} x={ride[0]} y={ride[1]} s={0.95 * (0.4 + 0.6 * g(S.agent))} rot={20} lift={tap} gaze={-30} opacity={agentU} />

      {/* the reader, the transcripts, and the scores it never sees */}
      <Reader x={DESK.x} y={DESK.y} u={deskU} blind={blind} t={lifeT} reading={deskU * clamp(stackU * 4)} />
      <Label x={DESK.x} y={DESK.y - 170} size={26} anchor="middle" color={INK} opacity={deskU}>
        reader: a model
      </Label>
      {deskU > 0.01 && (
        <g opacity={deskU * blind}>
          <g transform={`translate(${DESK.x + 116},${DESK.y - 8}) rotate(-6)`}>
            <rect x={-40} y={-14} width={80} height={22} rx={4} fill="#1a2236" stroke={DIM} strokeWidth={1.5} />
            <path d="M-34,-10 l12,14 M-18,-10 l12,14 M-2,-10 l12,14 M14,-10 l12,14" stroke={DIM} strokeWidth={1.2} opacity={0.6} />
          </g>
          <Label x={DESK.x + 116} y={DESK.y - 38} size={24} anchor="middle" color={INK}>
            scores
          </Label>
          <Label x={DESK.x + 60} y={DESK.y + 46} size={21} anchor="middle" color={DIM}>
            face down
          </Label>
        </g>
      )}
      {deskU > 0.01 && stackU > 0.001 && (
        <g opacity={deskU}>
          <rect x={STK.x - STK.w / 2} y={stackTop} width={STK.w} height={sheetH} rx={3} fill="#cfd8e8" opacity={0.16} stroke="#cfd8e8" strokeOpacity={0.5} />
          {sheetLines}
          <rect x={STK.x - STK.w / 2 - 3} y={stackTop - 4} width={STK.w + 6} height={6} rx={2} fill="#e8edf6" opacity={0.85} />
          {flying && <rect x={fly[0] - 30} y={fly[1] - 4} width={60} height={8} rx={2} fill="#e8edf6" opacity={0.85 * Math.sin(Math.PI * readPhase)} />}
          <Label x={STK.x} y={stackTop - 22} size={30} color={INK} anchor="middle" opacity={g(S.t19) > 0.01 ? 1 : 0}>
            <tspan fillOpacity={g(S.t19)}>19 agents</tspan>
            <tspan fillOpacity={g(S.t8)}> × 8 tasks</tspan>
            <tspan fillOpacity={g(S.t152)} fill={AMBER} fontWeight={700}> = 152 runs</tspan>
          </Label>
          <Label x={STK.x} y={STK.base + 32} size={22} color={DIM} anchor="middle" opacity={g(S.of80)}>
            8 of the exam's 80 tasks
          </Label>
        </g>
      )}

      {/* the two grids of run folders */}
      {folderEls}
      <Label x={GRID_X0} y={GRID_Y0[0] - 16} size={28} color={INK} opacity={shelvesU}>
        strongest five
      </Label>
      <Label x={GRID_X1} y={GRID_Y0[0] - 16} size={21} anchor="end" color={DIM} opacity={g(S.runsLbl) * shelvesU}>
        5 agents × 8 tasks = 40 runs
      </Label>
      <Label x={GRID_X0} y={GRID_Y0[1] - 16} size={28} color={INK} opacity={shelvesU * g(S.lowIn)}>
        weakest five
      </Label>
      {/* the habits: held-out check, then (on "two like it") the two like it */}
      <Sticker x={COL_X + 14} y={GRID_Y0[0] + 6} s={1.7} opacity={g(S.heldLbl) * shelvesU} />
      <Label x={COL_X + 38} y={GRID_Y0[0] + 15} size={26} color={INK} opacity={g(S.heldLbl) * shelvesU}>
        held-out check
      </Label>
      {/* its tie to chapter one: the unseen mark, a dashed pale-blue stroke and a hollow dot */}
      {g(S.likeUnseen) * shelvesU > 0.01 && (
        <g opacity={g(S.likeUnseen) * shelvesU}>
          <line x1={COL_X} x2={COL_X + 18} y1={GRID_Y0[0] + 42} y2={GRID_Y0[0] + 42} stroke={BLUE} strokeWidth={3} strokeDasharray="6 4" strokeLinecap="round" />
          <circle cx={COL_X + 25} cy={GRID_Y0[0] + 42} r={5} fill="#0b1020" stroke={BLUE} strokeWidth={2.5} />
          <Label x={COL_X + 38} y={GRID_Y0[0] + 49} size={22} color={BLUE}>
            like unseen cases,
          </Label>
          <Label x={COL_X + 38} y={GRID_Y0[0] + 77} size={22} color={BLUE}>
            but built by the agent
          </Label>
        </g>
      )}
      <Label x={COL_X} y={GRID_Y0[0] + 49} size={22} color={INK} opacity={clamp(g(S.also) * 2) * shelvesU}>
        also: a run-to-run noise check
      </Label>
      <Label x={COL_X} y={GRID_Y0[0] + 77} size={22} color={INK} opacity={clamp(g(S.also) * 2 - 1) * shelvesU}>
        also: rejects gains seen only in practice
      </Label>
      <Label x={COL_X} y={GRID_Y0[0] + GRID_H} size={84} weight={700} color={INK} opacity={g(S.n35) * shelvesU}>
        35
      </Label>
      <Label x={COL_X + 112} y={GRID_Y0[0] + GRID_H - 2} size={28} color={INK} opacity={g(S.of40) * shelvesU}>
        of 40
      </Label>
      <Label x={COL_X} y={GRID_Y0[1] + 82} size={50} weight={700} color={INK} opacity={g(S.n9) * shelvesU}>
        8 to 11
      </Label>
      <Label x={COL_X + 184} y={GRID_Y0[1] + 80} size={28} color={INK} opacity={g(S.n9) * shelvesU}>
        of 40
      </Label>
      <Label x={COL_X} y={GRID_Y0[1] + 116} size={22} color={DIM} opacity={g(S.n9) * shelvesU}>
        for each of the three habits
      </Label>

      {/* the same variety of methods tried by each group */}
      {GRID_Y0.map((y, gi) => (
        <g key={`m${gi}`} opacity={g(S.methods) * shelvesU}>
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} x={1172 + i * 9} y={y + GRID_H / 2 + 14 + (i - 1.5) * 4} w={44} h={58} rot={(i - 1.5) * 9} color={INK} marks={3} />
          ))}
        </g>
      ))}
      <Label x={1186} y={GRID_Y0[1] + GRID_H / 2 + 76} size={22} anchor="middle" color={INK} opacity={g(S.methods) * shelvesU}>
        methods tried
      </Label>

      {/* a pattern, not proof */}
      {link > 0.01 && shelvesU > 0.01 && (
        <g opacity={shelvesU}>
          <line x1={LX} x2={LX} y1={GRID_Y0[0] + 80} y2={lerp(GRID_Y0[0] + 80, midY - 22 - broke * 6, clamp(link * 2))} stroke={INK} strokeWidth={3} strokeDasharray="3 7" strokeLinecap="round" />
          <line x1={LX} x2={LX} y1={midY + 22 + broke * 6} y2={lerp(midY + 22 + broke * 6, GRID_Y0[1] + 60, clamp(link * 2 - 1))} stroke={INK} strokeWidth={3} strokeDasharray="3 7" strokeLinecap="round" />
          <g transform={`translate(${LX},${midY}) rotate(${broke * 12}) scale(1.4)`} opacity={clamp(link * 2)}>
            <path d="M0,-15 L14,11 L-14,11 Z" fill={AMBER} opacity={0.2} stroke={AMBER} strokeWidth={2.5} strokeLinejoin="round" />
            <line x1={0} y1={-5} x2={0} y2={3} stroke={AMBER} strokeWidth={2.8} strokeLinecap="round" />
            <circle cx={0} cy={7.5} r={1.8} fill={AMBER} />
          </g>
          <Label x={LX - 36} y={midY + 10} size={28} color={INK} anchor="end" opacity={clamp(link * 2)}>
            {broke > 0.3 ? 'a pattern, not proof' : 'a pattern'}
          </Label>
        </g>
      )}

      {/* one run in twelve */}
      {stripEls}
      <Label x={640} y={100} size={38} anchor="middle" weight={700} color={INK} opacity={clamp(flip * 2) * (1 - stripOut)}>
        1 run in 12
      </Label>
      <Label x={628} y={136} size={24} anchor="end" color={INK} opacity={clamp(flip * 2) * (1 - stripOut)}>
        all 80 tasks: 129 of 1,520 runs
      </Label>
      <Label x={652} y={136} size={22} color={DIM} opacity={clamp(flip * 2) * (1 - stripOut) * (1 - scaleLbl)}>
        19 agents × 80 tasks = 1,520
      </Label>
      <Label x={stripX0 - 32} y={STRIP_Y - lerp(86, 62, grow)} size={22} color={DIM} opacity={strip * (1 - stripOut)}>
        an example, 12 runs
      </Label>
    </g>
  );
}
export const vizScene = () => scene;

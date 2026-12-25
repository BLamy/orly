// The Room Around the Model, chapter 3: the harness tightens into a sorting gate where plain code answers many questions itself.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  BLUE,
  Builder,
  Card,
  Cube,
  FONT,
  GOOD,
  INKD,
  Lattice,
  MUTED,
  PAPER,
  T,
  TESTS,
  TEST_NAMES,
  bump,
  clamp,
  f2,
  lerp,
  mix,
  smooth,
} from './cast';
import type { View } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;
const ID = 'the-room-around-the-model-3';
const CREAM = '#f2efe6';

// ── the gate ─────────────────────────────────────────────────────────────────
const GX = 440;
const GY = 292;
const GS = 140;
const GSX = 0.7;
const GSY = 1.55;
/** section boundaries and centres, in stage y */
const TOP_Y = GY - GSY * GS * 0.936; // the gate's top face
const SEC1 = GY - (GSY / 3) * GS * 0.936; // sort | code
const SEC2 = GY + (GSY / 3) * GS * 0.936; // code | tidy
const MID = (SEC1 + SEC2) / 2;
const CUBE_Y = GY + GSY * GS * 0.936 * 0.62;
const DOOR_DX = 136;
/** the four shelves in the sort section, one per test, each named at its left end */
const SHELF_Y = [0, 1, 2, 3].map((k) => TOP_Y + 35 + k * 27);
const SHELF_X = -60; // a card waiting on its shelf sits here, relative to the gate's centre

// ── the stream of questions ──────────────────────────────────────────────────
// a card's chance of being answered by code, by test: the paper's mean shares
const SHARE = [0.94, 0.51, 0.44, 0.36];
const FLOW_T0 = voice.on(1, 'check');
const FLOW_DT = 0.9;
const FLOW_TRAVEL = 2.5;
const flowRand = mulberry32(31);
const FLOW = Array.from({ length: Math.ceil((D - FLOW_T0) / FLOW_DT) }, (_, j) => ({
  t0: FLOW_T0 + j * FLOW_DT,
  test: [0, 2, 3, 1, 0, 3, 1, 2][j % 8],
  r: flowRand(),
})).filter((c) => c.t0 + FLOW_TRAVEL < D - 1.1); // the last card is gone a second before the end
const CODE_ON = voice.on(3, 'straight');
const CW = 136;
const CH = 40;

// ── the scatter: the paper's 18 runs (Table 4) ───────────────────────────────
const RUNS = [
  [1.0, 0.879, 1052], [0.99, 0.903, 1285], [0.98, 0.908, 1026], [0.86, 0.912, 1288], [0.85, 0.837, 1107],
  [0.78, 0.872, 1294], [0.75, 0.749, 1170], [0.69, 0.702, 1462], [0.62, 0.865, 1293], [0.58, 0.667, 1028],
  [0.48, 0.762, 1596], [0.46, 0.87, 856], [0.39, 0.614, 1129], [0.31, 0.664, 1026], [0.31, 0.746, 903],
  [0.31, 0.605, 779], [0.31, 0.798, 796], [0.1, 0.664, 1553],
] as const;
const N = RUNS.length;
const PLOT = { x0: 830, x1: 1200, y0: 214, y1: 440 };
const ACC = { lo: 0.58, hi: 0.94 };
const py = (a: number) => lerp(PLOT.y1 - 12, PLOT.y0 + 12, (a - ACC.lo) / (ACC.hi - ACC.lo));
const pxShare = (v: number) => lerp(PLOT.x0 + 16, PLOT.x1 - 16, v);
const LINES = { lo: 700, hi: 1700 };
const pxLines = (n: number) => lerp(PLOT.x0 + 16, PLOT.x1 - 16, (n - LINES.lo) / (LINES.hi - LINES.lo));
// x = share answered by code (line 6), then lines of code (line 7). Practice checks (line 8) get no
// scatter: the paper gives no points for them, only r = 0.17.
const XS = [RUNS.map((p) => pxShare(p[0])), RUNS.map((p) => pxLines(p[2]))];
const YS = RUNS.map((p) => py(p[1]));
/** least-squares line through each set of points, as two end points on the stage */
const FITS = XS.map((xs) => {
  const mx = xs.reduce((a, b) => a + b, 0) / N;
  const my = YS.reduce((a, b) => a + b, 0) / N;
  const b = xs.reduce((a, x, i) => a + (x - mx) * (YS[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const xa = Math.min(...xs);
  const xb = Math.max(...xs);
  return { xa, ya: my + b * (xa - mx), xb, yb: my + b * (xb - mx) };
});
const X_TICKS: [string, string][] = [
  ['0%', '100%'],
  ['700', '1,700 lines'],
];

// ── the score gauge beside the gate (lines 8–9): green rises with the score ──
const GAUGE = { x: 668, top: 196, bottom: 450, w: 28 };
const gaugeY = (v: number) => lerp(GAUGE.bottom, GAUGE.top, v / 100);
/** the stack of code pages (line 7) */
const STACK = { x: 700, base: 452, sheet: 9, min: 3, max: 15 };
/** practice checks, as tally marks (line 8): no numbers, the paper gives none per run */
const TALLY = { x: 1000, y: 214, min: 4, max: 25 };

// ── bars ─────────────────────────────────────────────────────────────────────
const BASE = 440;
const FULL = 280; // 100 out of 100
/** share of questions code answers on its own, by test (mean over runs) */
const CODE_SHARE = [
  { test: 0, v: 0.94, spoken: true },
  { test: 1, v: 0.51, spoken: false },
  { test: 2, v: 0.44, spoken: false },
  { test: 3, v: 0.36, spoken: true },
];
const SB_X = (k: number) => 846 + k * 114;
/** Opus-4.7's builds, six per effort step, pooled over two platforms; the two ticks are the platforms */
const EFFORT = [
  { name: 'low', v: 71.1, p: [72.8, 69.4] },
  { name: 'medium', v: 79.3, p: [77.0, 81.6] },
  { name: 'high', v: 80.7, p: [78.8, 82.6] },
  { name: 'extra-high', v: 85.6, p: [84.0, 87.2] },
];
const EB = { axis: 796, base: 470, full: 300 };
const EB_X = (k: number) => 872 + k * 90;
const ey = (v: number) => EB.base - (EB.full * v) / 100;
const BX = 118; // the builder

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: the room tightens into a gate; three sections named
  const morph = tl.channel('morph', 0);
  tl.tween(morph, 1, { at: 0.3, dur: 2.6, ease: ease.move });
  const nSort = tl.channel('nSort', 0);
  tl.tween(nSort, 1, { at: voice.on(0, 'sort') - 0.1, dur: 0.5, ease: ease.enter });
  const nTidy = tl.channel('nTidy', 0);
  tl.tween(nTidy, 1, { at: voice.on(0, 'tidy') - 0.1, dur: 0.5, ease: ease.enter });
  const nCode = tl.channel('nCode', 0);
  tl.tween(nCode, 1, { at: voice.on(0, 'plain') - 0.1, dur: 0.5, ease: ease.enter });

  // line 1: sorting by test, onto four named shelves
  const sortGlow = tl.channel('sortGlow', 0);
  tl.tween(sortGlow, 1, { at: voice.on(1, 'sorts'), dur: 1.6, ease: ease.linear });
  const shelves = tl.channel('shelves', 0);
  tl.tween(shelves, 1, { at: voice.on(1, 'check'), dur: 1.0, ease: ease.draw });
  const laneNames = tl.channel('laneNames', 0);
  tl.tween(laneNames, 1, { at: voice.on(1, 'four') - 0.1, dur: 0.6, ease: ease.enter });
  const stat1 = tl.channel('stat1', 0);
  tl.tween(stat1, 1, { at: voice.on(1, 'Nearly'), dur: 0.6, ease: ease.enter });

  // line 2: the answer tidied down to one letter
  tl.tween(stat1, 0, { at: voice.on(2, 'Every') - 0.4, dur: 0.4, ease: ease.enter });
  const stat2 = tl.channel('stat2', 0);
  tl.tween(stat2, 1, { at: voice.on(2, 'Every'), dur: 0.6, ease: ease.enter });
  const ribbon = tl.channel('ribbon', 0);
  tl.tween(ribbon, 1, { at: voice.on(2, 'reply'), dur: 1.2, ease: ease.move });
  const slot = tl.channel('slot', 0);
  tl.tween(slot, 1, { at: voice.on(2, 'reads'), dur: 0.5, ease: ease.enter });
  const drops = tl.channel('drops', 0);
  tl.tween(drops, 1, { at: voice.on(2, 'drops'), dur: 0.8, ease: ease.move });
  tl.tween(stat2, 0, { at: voice.at(3) - 0.3, dur: 0.5, ease: ease.enter });
  const l2out = tl.channel('l2out', 0);
  tl.tween(l2out, 1, { at: voice.at(3) + 0.2, dur: 0.6, ease: ease.enter });

  // line 3: some never reach the model
  const hero = tl.channel('hero', 0); // a card falls to the code section, turns green, leaves by the door
  tl.tween(hero, 1, { at: voice.on(3, 'Some'), dur: 1.4, ease: ease.move });
  const heroGreen = tl.channel('heroGreen', 0);
  tl.tween(heroGreen, 1, { at: voice.on(3, 'answers'), dur: 0.5, ease: ease.enter });
  tl.tween(hero, 2, { at: voice.on(3, 'straight'), dur: 1.0, ease: ease.move });
  const door = tl.channel('door', 0);
  tl.tween(door, 1, { at: voice.on(3, 'Plain'), dur: 0.6, ease: ease.enter });

  // line 4: how much, by test. Each bar arrives with its fill and its number; the door's name steps
  // aside for good, so it never meets the charts that follow
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, { at: voice.on(4, '94') - 0.3, dur: 0.3, ease: ease.enter });
  const doorName = tl.channel('doorName', 1);
  tl.tween(doorName, 0, { at: voice.on(4, 'depends'), dur: 0.5, ease: ease.enter });
  const fills = [0, 1, 2, 3].map((k) => tl.channel(`fill${k}`, 0));
  tl.tween(fills[0], 1, { at: voice.on(4, '94') - 0.12, dur: 0.9, ease: ease.move });
  tl.tween(fills[3], 1, { at: voice.on(4, '36') - 0.12, dur: 0.8, ease: ease.move });
  tl.tween(fills[1], 1, { at: voice.on(4, '36') + 0.7, dur: 0.7, ease: ease.move });
  tl.tween(fills[2], 1, { at: voice.on(4, '36') + 0.9, dur: 0.7, ease: ease.move });

  // line 5: BigToM gives the trick away; Sam's card
  const keys = tl.channel('keys', 0); // 0 above → 1 at the code section → 2 out of the door
  tl.tween(keys, 1, { at: voice.at(5), dur: 1.4, ease: ease.move });
  const saw = tl.channel('saw', 0);
  tl.tween(saw, 1, { at: voice.on(5, 'whether'), dur: 0.6, ease: ease.enter });
  const keysGreen = tl.channel('keysGreen', 0);
  tl.tween(keysGreen, 1, { at: voice.on(5, 'Code'), dur: 0.5, ease: ease.enter });
  tl.tween(keys, 2, { at: voice.on(5, 'read') + 0.1, dur: 1.9, ease: ease.move });
  const flowDim = tl.channel('flowDim', 0);
  tl.tween(flowDim, 1, { at: voice.at(5) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(flowDim, 0, { at: voice.end(5) + 0.2, dur: 0.6, ease: ease.enter });
  // line 10 reads a chart: the stream rests while it does
  tl.tween(flowDim, 1, { at: voice.at(10) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(flowDim, 0, { at: voice.at(11), dur: 0.6, ease: ease.enter });
  for (const c of [nSort, nCode, nTidy]) {
    tl.tween(c, 0, { at: voice.at(10) - 0.2, dur: 0.5, ease: ease.enter });
    tl.tween(c, 1, { at: voice.at(11), dur: 0.6, ease: ease.enter });
  }

  // line 6: the share code answered moves with the score (real runs). A link, not a proven cause.
  tl.tween(bars, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(laneNames, 0, { at: voice.at(5) - 0.2, dur: 0.5, ease: ease.enter });
  const plot = tl.channel('plot', 0);
  tl.tween(plot, 1, { at: voice.on(6, 'moved together'), dur: 0.7, ease: ease.enter });
  const fit = tl.channel('fit', 0); // the line through the share-answered dots
  tl.tween(fit, 1, { at: voice.on(6, 'the higher'), dur: 1.0, ease: ease.draw });
  const link = tl.channel('link', 0);
  tl.tween(link, 1, { at: voice.on(6, 'A link') - 0.1, dur: 0.5, ease: ease.enter });

  // line 7: the same 18 runs against lines of code; one flat fit, drawn once
  const old = tl.channel('old', 0); // line 6's caption and fit step out once line 6 is said
  tl.tween(old, 1, { at: voice.at(7) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(link, 0, { at: voice.at(7) - 0.1, dur: 0.5, ease: ease.enter });
  const stack = tl.channel('stack', 0); // the stack of code pages grows
  tl.tween(stack, 0.25, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(stack, 1, { at: voice.on(7, 'Longer programs') - 0.05, dur: 1.3, ease: ease.move });
  const which = tl.channel('which', 0); // 0 = share answered by code, 1 = lines of code
  const axis = tl.channel('axis', 0);
  tl.tween(which, 1, { at: voice.on(7, 'barely') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(axis, 1, { at: voice.on(7, 'barely') - 0.1, dur: 0.7, ease: ease.move });
  const fit2 = tl.channel('fit2', 0);
  tl.tween(fit2, 1, { at: voice.on(7, 'barely') + 0.55, dur: 0.8, ease: ease.draw });
  // while the axis means something new, the cloud steps back until its new shape lands
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(dim, 0, { at: voice.on(7, 'barely') - 0.1, dur: 0.6, ease: ease.enter });

  // line 8: no scatter. The practice checks tick up; the score gauge stays level
  // the finished chart holds a beat past line 7, then clears before the gauge takes its place
  tl.tween(plot, 0, { at: voice.at(8) + 0.1, dur: 0.5, ease: ease.enter });
  const gauge = tl.channel('gauge', 0);
  tl.tween(gauge, 1, { at: voice.at(8) + 0.6, dur: 0.6, ease: ease.enter });
  const tally = tl.channel('tally', 0); // 0 hidden; 1 = a few checks; 2 = many
  tl.tween(tally, 1, { at: voice.on(8, 'checked') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tally, 2, { at: voice.on(8, 'more often') - 0.05, dur: 1.4, ease: ease.move });
  const noBetter = tl.channel('noBetter', 0);
  tl.tween(noBetter, 1, { at: voice.on(8, 'did no better') - 0.05, dur: 0.6, ease: ease.enter });
  const level = tl.channel('level', 0); // a mark across the gauge: it stayed where it was
  tl.tween(level, 1, { at: voice.on(8, 'did no better') - 0.05, dur: 0.7, ease: ease.draw });
  const l8out = tl.channel('l8out', 0);
  // the notes stand into line 9 until the dial starts to turn, and are gone before the gloss arrives
  tl.tween(l8out, 1, { at: voice.on(9, 'thinking') - 0.5, dur: 0.5, ease: ease.enter });

  // line 9: for one builder, Opus-4.7, thinking longer helped; the score climbs with each step
  const builder = tl.channel('builder', 0);
  tl.tween(builder, 1, { at: voice.on(9, 'one builder') - 0.1, dur: 0.8, ease: ease.enter });
  const opus = tl.channel('opus', 0);
  tl.tween(opus, 1, { at: voice.on(9, 'Opus') - 0.1, dur: 0.5, ease: ease.enter });
  const effortOn = tl.channel('effortOn', 0);
  tl.tween(effortOn, 1, { at: voice.on(9, 'thinking') - 0.1, dur: 0.5, ease: ease.enter });
  // the dial turns on 'thinking longer' and passes a notch on each step up; the gauge climbs with it
  const effort = tl.channel('effort', 0); // 0..3, the dial's notch
  const turnAt = voice.on(9, 'thinking longer');
  const turnEnd = voice.on(9, 'up') + 0.4;
  tl.tween(effort, 3, { at: turnAt, dur: turnEnd - turnAt, ease: ease.linear });
  const gloss = tl.channel('gloss', 0);
  tl.tween(gloss, 1, { at: voice.on(9, 'effort') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gloss, 0, { at: voice.at(10) - 0.2, dur: 0.5, ease: ease.enter });

  // line 10: six builds a step; 71 at the lowest, 86 at the highest; the small model alone for scale
  const chart = tl.channel('chart', 0);
  tl.tween(chart, 1, { at: voice.on(10, 'Six') - 0.1, dur: 0.5, ease: ease.enter });
  const ebar = tl.channel('ebar', 0); // the axis and all four bars rise on '71 out of 100'
  tl.tween(ebar, 1, { at: voice.on(10, '71') - 0.12, dur: 1.2, ease: ease.move });
  tl.tween(gauge, 0, { at: voice.on(10, '71') - 0.12, dur: 0.6, ease: ease.enter });
  const n71 = tl.channel('n71', 0);
  tl.tween(n71, 1, { at: voice.on(10, '71') - 0.1, dur: 0.5, ease: ease.enter });
  const lowLit = tl.channel('lowLit', 0);
  tl.tween(lowLit, 1, { at: voice.on(10, 'lowest'), dur: 0.4, ease: ease.enter });
  const n86 = tl.channel('n86', 0);
  tl.tween(n86, 1, { at: voice.on(10, '86') - 0.1, dur: 0.5, ease: ease.enter });
  const alone = tl.channel('alone', 0);
  tl.tween(alone, 1, { at: voice.on(10, '86'), dur: 0.8, ease: ease.draw });
  const highLit = tl.channel('highLit', 0);
  tl.tween(highLit, 1, { at: voice.on(10, 'highest'), dur: 0.4, ease: ease.enter });
  const worst = tl.channel('worst', 0);
  tl.tween(worst, 1, { at: voice.on(10, 'effort') + 0.1, dur: 0.6, ease: ease.enter });
  const eOut = tl.channel('eOut', 0); // the chart holds through line 10 and clears before the reading
  tl.tween(eOut, 1, { at: voice.at(11) - 0.2, dur: 0.4, ease: ease.enter });

  // line 11: the authors' reading; the builder goes, the gate runs on
  tl.tween(builder, 0, { at: voice.on(11, 'thinks'), dur: 0.9, ease: ease.enter });
  tl.tween(effortOn, 0, { at: voice.on(11, 'thinks'), dur: 0.6, ease: ease.enter });
  const motto = tl.channel('motto', 0);
  tl.tween(motto, 1, { at: voice.at(11) + 0.2, dur: 0.6, ease: ease.enter });
  const smallName = tl.channel('smallName', 1);
  tl.tween(smallName, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(smallName, 1, { at: voice.on(11, 'small') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, life, morph, nSort, nTidy, nCode, sortGlow, shelves, laneNames, stat1, stat2, ribbon, slot, drops, l2out, hero,
    heroGreen, door, doorName, bars, fills, keys, saw, keysGreen, flowDim, plot, fit, link, old, stack, which, axis, fit2,
    dim, gauge, tally, noBetter, level, l8out, builder, opus, effortOn, effort, gloss, chart, ebar, n71, lowLit, n86,
    alone, highLit, worst, eOut, motto, smallName,
  };
}
const scene = buildScene();

/** a question card from one of the four tests: its name on it, its colour on the edge */
function TestCard({ x, y, test, s = 1, o = 1, green = 0 }: { x: number; y: number; test: number; s?: number; o?: number; green?: number }) {
  if (o <= 0.01 || s <= 0.01) return null;
  return (
    <g transform={`translate(${f2(x)},${f2(y)}) scale(${f2(s)})`} opacity={clamp(o)}>
      <rect x={-CW / 2} y={-CH / 2 + 4} width={CW} height={CH} rx={8} fill="#000" opacity={0.3} />
      <rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} rx={8} fill={green > 0 ? mix(PAPER, GOOD, 0.8 * green) : PAPER} />
      <rect x={-CW / 2} y={-CH / 2} width={CW} height={7} rx={3} fill={TESTS[test]} />
      <text x={0} y={10} fontSize={20} fontWeight={800} fill={INKD} textAnchor="middle" fontFamily={FONT} opacity={clamp((s - 0.9) * 10)}>
        {TEST_NAMES[test]}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const morph = s.get(scene.morph);
  const nSort = s.get(scene.nSort);
  const nTidy = s.get(scene.nTidy);
  const nCode = s.get(scene.nCode);
  const sortGlow = s.get(scene.sortGlow);
  const shelves = s.get(scene.shelves);
  const laneNames = s.get(scene.laneNames);
  const stat1 = s.get(scene.stat1);
  const stat2 = s.get(scene.stat2);
  const ribbon = s.get(scene.ribbon);
  const slot = s.get(scene.slot);
  const drops = s.get(scene.drops);
  const l2out = s.get(scene.l2out);
  const hero = s.get(scene.hero);
  const heroGreen = s.get(scene.heroGreen);
  const door = s.get(scene.door);
  const doorName = s.get(scene.doorName);
  const bars = s.get(scene.bars);
  const fills = scene.fills.map((c) => s.get(c));
  const keys = s.get(scene.keys);
  const saw = s.get(scene.saw);
  const keysGreen = s.get(scene.keysGreen);
  const flowDim = s.get(scene.flowDim);
  const plot = s.get(scene.plot);
  const fit = s.get(scene.fit);
  const link = s.get(scene.link);
  const old = s.get(scene.old);
  const stack = s.get(scene.stack);
  const which = s.get(scene.which);
  const axis = s.get(scene.axis);
  const fit2 = s.get(scene.fit2);
  const dim = s.get(scene.dim);
  const gauge = s.get(scene.gauge);
  const tally = s.get(scene.tally);
  const noBetter = s.get(scene.noBetter);
  const level = s.get(scene.level);
  const l8out = s.get(scene.l8out);
  const builder = s.get(scene.builder);
  const opus = s.get(scene.opus);
  const effortOn = s.get(scene.effortOn);
  const effort = s.get(scene.effort);
  const gloss = s.get(scene.gloss);
  const chart = s.get(scene.chart);
  const ebar = s.get(scene.ebar);
  const n71 = s.get(scene.n71);
  const lowLit = s.get(scene.lowLit);
  const n86 = s.get(scene.n86);
  const alone = s.get(scene.alone);
  const highLit = s.get(scene.highLit);
  const worst = s.get(scene.worst);
  const eOut = s.get(scene.eOut);
  const motto = s.get(scene.motto);
  const smallName = s.get(scene.smallName);

  const t = life * D;
  const m = smooth(morph);
  const gx = GX;
  const view: View = {
    cx: lerp(660, gx, m),
    cy: lerp(318, GY, m),
    s: lerp(140, GS, m),
    yaw: 0.62 + 0.07 * Math.sin(life * Math.PI * 2 * 2),
    pitch: 0.36,
  };
  const lat = {
    view,
    sx: lerp(1, GSX, m),
    sy: lerp(1, GSY, m),
    sz: lerp(1, GSX, m),
    build: 1,
    rings: 1,
    gates: 1 - m,
    glow: 0.4 + 0.3 * bump(sortGlow, 0, 1),
  };
  const cubeX = lerp(660, gx, m);
  const cubeY = lerp(318, CUBE_Y, m);

  // ── the stream through the gate ──
  const flowEls: ReactNode[] = [];
  const flowO = clamp((t - FLOW_T0) * 2) * (1 - flowDim);
  if (t > FLOW_T0) {
    for (const c of FLOW) {
      const a = t - c.t0;
      if (a < 0 || a > FLOW_TRAVEL) continue;
      const decided = c.t0 + 1.5 > CODE_ON;
      const coded = decided && c.r < SHARE[c.test];
      const shelfX = gx + SHELF_X * clamp(shelves * 2);
      const shelfY = SHELF_Y[c.test];
      let x: number;
      let y: number;
      let o = 1;
      let green = 0;
      let sc = 1;
      if (a < 0.3) {
        // in at the top of the gate
        const u = a / 0.3;
        x = gx;
        y = TOP_Y + 22;
        o = u;
        sc = 0.9 + 0.1 * u;
      } else if (a < 0.8) {
        // onto its own shelf, beside its name
        const u = smooth((a - 0.3) / 0.5);
        x = lerp(gx, shelfX, u);
        y = lerp(TOP_Y + 22, shelfY, u);
      } else if (a < 1.0) {
        x = shelfX;
        y = shelfY;
      } else if (a < 1.5) {
        const u = smooth((a - 1.0) / 0.5);
        x = lerp(shelfX, gx, u);
        y = lerp(shelfY, MID, u);
      } else if (coded) {
        // plain code answers it: green, out of the side door
        const u = clamp((a - 1.5) / 1.0);
        green = clamp(u * 3);
        x = lerp(gx, gx + DOOR_DX + 10, smooth(u));
        y = lerp(MID, MID + 54, u * u);
        sc = 1 - 0.4 * u;
        o = 1 - clamp((u - 0.55) / 0.4);
      } else {
        // the rest go on down to the small model
        const u = clamp((a - 1.5) / 0.9);
        x = gx;
        y = lerp(MID, cubeY - 20, u);
        sc = 1 - 0.6 * u;
        o = 1 - clamp((u - 0.55) / 0.4);
      }
      if (o <= 0.01) continue;
      flowEls.push(<TestCard key={c.t0} x={x} y={y} test={c.test} s={sc} o={o * flowO} green={green} />);
    }
  }

  // ── the four shelves of the sort section ──
  const shelfEls: ReactNode[] = [];
  if (shelves > 0.01) {
    for (let k = 0; k < 4; k++) {
      const p = clamp(shelves * 1.6 - k * 0.2);
      const y = SHELF_Y[k];
      const x0 = gx - 4;
      const x1 = gx - 118;
      shelfEls.push(<line key={k} x1={f2(x0)} y1={f2(y + CH / 2 + 2)} x2={f2(lerp(x0, x1, p))} y2={f2(y + CH / 2 + 2)} stroke={TESTS[k]} strokeWidth={3} strokeLinecap="round" opacity={0.9} />);
    }
  }

  // ── the scatter (lines 6–7) ──
  const plotEls: ReactNode[] = [];
  if (plot > 0.01) {
    const u = smooth(which);
    for (let i = 0; i < N; i++) {
      const p = clamp(plot * 2.2 - (i / N) * 1.2);
      const x = lerp(XS[0][i], XS[1][i], u);
      plotEls.push(<circle key={i} cx={f2(x)} cy={f2(YS[i])} r={7} fill={AMBER} opacity={0.92 * p * (1 - 0.7 * dim)} />);
    }
    // line 6's fit, through the share-answered dots; it steps out before the dots move
    const f0 = FITS[0];
    if (fit > 0.01 && old < 0.99)
      plotEls.push(
        <line key="fit" x1={f2(f0.xa)} y1={f2(f0.ya)} x2={f2(lerp(f0.xa, f0.xb, fit))} y2={f2(lerp(f0.ya, f0.yb, fit))} stroke={CREAM} strokeWidth={3} strokeLinecap="round" opacity={0.85 * (1 - old)} />,
      );
    // line 7's fit, the least-squares line through the lines-of-code dots: drawn once, never moved
    const f1 = FITS[1];
    if (fit2 > 0.01)
      plotEls.push(
        <line key="fit2" x1={f2(f1.xa)} y1={f2(f1.ya)} x2={f2(lerp(f1.xa, f1.xb, fit2))} y2={f2(lerp(f1.ya, f1.yb, fit2))} stroke={CREAM} strokeWidth={3} strokeLinecap="round" opacity={0.85} />,
      );
  }

  // ── code-share bars (lines 4–5): each arrives with its fill and its number ──
  const shareEls = CODE_SHARE.map((b, k) => {
    if (fills[k] <= 0.001) return null;
    const x = SB_X(k);
    const v = b.v * fills[k];
    const on = clamp(fills[k] * 6);
    return (
      <g key={k} opacity={on}>
        <rect x={x - 42} y={BASE - FULL} width={84} height={FULL} rx={8} fill="none" stroke="#3a4152" strokeWidth={2} />
        <rect x={x - 42} y={f2(BASE - FULL * v)} width={84} height={f2(FULL * v)} rx={8} fill={TESTS[b.test]} opacity={0.8} />
        <T x={x} y={BASE - FULL * v - 14} size={b.spoken ? 54 : 36} weight={800} color={b.spoken ? CREAM : '#c3cad8'}>
          {Math.round(b.v * 100)}%
        </T>
        <T x={x} y={BASE + 34 + (k % 2) * 26} size={20} color={TESTS[b.test]}>
          {TEST_NAMES[b.test]}
        </T>
      </g>
    );
  });

  // ── effort bars (line 10): the axis and all four rise together on '71 out of 100' ──
  const ebarEls = EFFORT.map((e, k) => {
    const p = smooth(clamp(ebar * 1.6 - k * 0.2));
    if (p <= 0.01) return null;
    const x = EB_X(k);
    const top = lerp(EB.base, ey(e.v), p);
    const lit = k === 0 ? lowLit : k === 3 ? highLit : 0;
    return (
      <g key={k}>
        <rect x={x - 33} y={f2(top)} width={66} height={f2(EB.base - top)} rx={6} fill={GOOD} opacity={0.42 + 0.14 * k + 0.2 * lit} />
        <rect x={x - 33} y={f2(top)} width={66} height={5} rx={2.5} fill={GOOD} />
        {(k === 0 || k === 3) && (
          <T x={x} y={EB.base + 28} size={22} color={CREAM} weight={800} o={lit}>
            {e.name}
          </T>
        )}
      </g>
    );
  });

  // the score gauge (lines 8–9): level while the checks pile up, then a step up at each notch
  const gaugeV = (() => {
    const k = Math.min(2, Math.floor(effort));
    const u = smooth(clamp((effort - k - 0.55) / 0.45));
    return lerp(EFFORT[k].v, EFFORT[k + 1].v, effort >= 3 ? 1 : u);
  })();
  const tallyN = Math.round(tally <= 1 ? TALLY.min * clamp(tally) : lerp(TALLY.min, TALLY.max, tally - 1));

  // the builder's effort dial (line 9)
  const dialA = (k: number) => Math.PI * (1 - k / 3);

  // Sam's keys (line 5)
  const keysEl = (() => {
    if (keys <= 0.01 || keys >= 2) return null;
    const p1 = smooth(Math.min(1, keys));
    const p2 = smooth(Math.max(0, keys - 1));
    const x = lerp(gx + 10, gx + DOOR_DX + 70, p2);
    const y = lerp(130, MID, p1) + p2 * 30;
    const o = clamp(keys * 3) * (1 - clamp((keys - 1.88) / 0.12));
    return (
      <g>
      <rect x={x - 70} y={y - 94} width={140} height={30} rx={15} fill="#0b0f17" opacity={0.9 * o * (1 - p2)} />
      <T x={x} y={y - 72} size={22} weight={500} color={MUTED} o={o * (1 - p2)}>
        an example
      </T>
      <Card x={x} y={y} w={250} h={118} s={1 - 0.4 * p2} o={o} right={keysGreen}>
        <rect x={-125} y={-59} width={250} height={9} rx={4} fill={TESTS[0]} />
        {saw > 0.01 && <rect x={-110} y={-30} width={f2(220 * saw)} height={64} rx={8} fill="#fde68a" opacity={0.9 * (1 - keysGreen)} />}
        <text x={0} y={-6} fontSize={24} fontWeight={700} textAnchor="middle" fill={INKD} fontFamily={FONT} opacity={1 - keysGreen}>
          Sam did not
        </text>
        <text x={0} y={24} fontSize={24} fontWeight={700} textAnchor="middle" fill={INKD} fontFamily={FONT} opacity={1 - keysGreen}>
          see the move
        </text>
        <text x={0} y={16} fontSize={38} fontWeight={800} textAnchor="middle" fill={INKD} fontFamily={FONT} opacity={keysGreen}>
          drawer
        </text>
      </Card>
      </g>
    );
  })();

  // line 2: the reply, cut down to the one letter that answers
  const Bx = gx + DOOR_DX + 40;
  const By = cubeY - 4;
  const shrinkR = smooth(drops);

  return (
    <g>
      {/* the gate and everything on it */}
      <g>
        <Lattice {...lat} layer="back" />
        {shelfEls}

        {/* the target at the bottom */}
        <Cube id={ID} x={cubeX} y={cubeY} size={40} yaw={0.6 + life * 7} glow={0.2 + 0.4 * bump(ribbon, 0, 0.5)} />
      </g>

      {flowEls}

      <g>
        <Lattice {...lat} layer="front" />

        {/* the door code answers through */}
        {door > 0.01 && (
          <g opacity={door}>
            <line x1={gx + DOOR_DX} y1={SEC1 + 10} x2={gx + DOOR_DX} y2={SEC2 - 10} stroke={GOOD} strokeWidth={6} strokeLinecap="round" />
            <T x={gx + DOOR_DX + 20} y={SEC1 + 4} size={28} anchor="start" color={GOOD} o={doorName}>
              answered by code
            </T>
          </g>
        )}

        {/* section names, and the name of each shelf */}
        <T x={gx - 146} y={TOP_Y + 10} size={32} anchor="end" color={AMBER} o={nSort}>
          sort
        </T>
        {[0, 1, 2, 3].map((k) => (
          <T key={k} x={gx - 146} y={SHELF_Y[k] + 28} size={22} anchor="end" color={TESTS[k]} o={laneNames}>
            {TEST_NAMES[k]}
          </T>
        ))}
        <T x={gx - 150} y={MID + 12} size={32} anchor="end" color={AMBER} o={nCode}>
          code
        </T>
        <T x={gx - 150} y={(SEC2 + CUBE_Y + 40) / 2 + 12} size={32} anchor="end" color={AMBER} o={nTidy}>
          tidy
        </T>

        {/* line 2: the reply comes out messy; code reads out the option and drops the rest */}
        {ribbon > 0.01 && l2out < 1 && (
          <g opacity={(1 - l2out) * smooth(ribbon)}>
            <rect
              x={f2(lerp(Bx - 120, Bx - 30, shrinkR) - (1 - smooth(ribbon)) * 60)}
              y={By - 22}
              width={f2(lerp(340, 60, shrinkR))}
              height={44}
              rx={22}
              fill="#0d1a2c"
              stroke={BLUE}
              strokeWidth={1.5}
            />
            {/* the words around the letter fall away on 'drops the rest' */}
            <text x={Bx - 26} y={f2(By + 8 + 34 * shrinkR)} fontSize={22} fontWeight={600} fontFamily={FONT} fill={BLUE} textAnchor="end" opacity={1 - shrinkR}>
              I&apos;d say
            </text>
            <text x={Bx + 24} y={f2(By + 8 + 34 * shrinkR)} fontSize={22} fontWeight={600} fontFamily={FONT} fill={BLUE} opacity={1 - shrinkR}>
              , because Sam…
            </text>
            <text x={Bx} y={By + 8 + 8 * shrinkR} fontSize={f2(lerp(24, 48, shrinkR))} fontWeight={800} fontFamily={FONT} fill={mix(BLUE, CREAM, shrinkR)} textAnchor="middle">
              B
            </text>
            {/* the slot that reads the option: it closes round the letter B only */}
            {slot > 0.01 &&
              (() => {
                const hw = lerp(12, 21, shrinkR); // inner half-width, just clear of the B
                const hh = lerp(16, 25, shrinkR);
                const cy = By - 1;
                return (
                  <g opacity={slot}>
                    <path d={`M${f2(Bx - hw)},${f2(cy - hh)} h-5 v${f2(hh * 2)} h5`} fill="none" stroke={AMBER} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                    <path d={`M${f2(Bx + hw)},${f2(cy - hh)} h5 v${f2(hh * 2)} h-5`} fill="none" stroke={AMBER} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                );
              })()}
            <T x={Bx + 40} y={By + 62} size={22} weight={500} color={MUTED}>
              an example
            </T>
          </g>
        )}

        {/* line 3: one card answered by code */}
        {hero > 0.01 &&
          hero < 2 &&
          (() => {
            const p1 = smooth(Math.min(1, hero));
            const p2 = smooth(Math.max(0, hero - 1));
            const x = lerp(gx, gx + DOOR_DX + 90, p2);
            const y = lerp(TOP_Y + 30, MID, p1) + p2 * 40;
            return <TestCard x={x} y={y} test={0} s={1.3} o={clamp(hero * 3) * (1 - clamp((hero - 1.7) / 0.3))} green={heroGreen} />;
          })()}

        {/* line 5: Sam's keys, answered by code */}
        {keysEl}

        <T x={gx + DOOR_DX + 20} y={cubeY + 12} size={28} color={BLUE} anchor="start" o={smooth((m - 0.75) / 0.25) * (1 - clamp(ribbon * 4) * (1 - l2out)) * smallName}>
          small model
        </T>
      </g>

      {/* line 1–2 stats */}
      <g opacity={stat1}>
        <T x={1045} y={290} size={84} weight={800} color={CREAM}>
          54 of 57
        </T>
        <T x={1045} y={336} size={30} color={AMBER}>
          sort by test name
        </T>
      </g>
      <g opacity={stat2}>
        <T x={1045} y={290} size={84} weight={800} color={CREAM}>
          all 57
        </T>
        <T x={1045} y={336} size={30} color={AMBER}>
          clean the answer
        </T>
      </g>

      {/* lines 4–5: how much code answers on its own, by test */}
      {bars > 0.01 && (
        <g opacity={bars}>
          {shareEls}
          <T x={SB_X(1.5)} y={BASE + 98} size={22} color={GOOD} o={clamp(fills[0] * 4)}>
            share of questions code answers alone
          </T>
        </g>
      )}

      {/* lines 6–7: the scatter of the paper's 18 runs */}
      {plot > 0.01 && (
        <g opacity={plot}>
          <line x1={PLOT.x0} y1={PLOT.y1} x2={PLOT.x1} y2={PLOT.y1} stroke="#5b6375" strokeWidth={2} />
          <line x1={PLOT.x0} y1={PLOT.y1} x2={PLOT.x0} y2={PLOT.y0} stroke="#5b6375" strokeWidth={2} />
          {plotEls}
          <T x={PLOT.x0 - 10} y={PLOT.y0 + 6} size={22} anchor="end" color={GOOD}>
            score
          </T>
          <T x={PLOT.x0 - 10} y={py(0.9) + 7} size={20} anchor="end" color={MUTED} weight={500}>
            90
          </T>
          <T x={PLOT.x0 - 10} y={py(0.6) + 7} size={20} anchor="end" color={MUTED} weight={500}>
            60
          </T>
          {[0, 1].map((k) => {
            const o = clamp(1 - Math.abs(axis - k) * 2);
            if (o <= 0.01) return null;
            return (
              <g key={k} opacity={o}>
                <T x={PLOT.x0 + 16} y={PLOT.y1 + 26} size={20} color={MUTED} weight={500}>
                  {X_TICKS[k][0]}
                </T>
                <T x={PLOT.x1 - 16} y={PLOT.y1 + 26} size={20} color={MUTED} weight={500} anchor={k === 1 ? 'end' : 'middle'}>
                  {X_TICKS[k][1]}
                </T>
                {k === 0 && (
                  <T x={PLOT.x1} y={PLOT.y1 + 56} size={24} anchor="end" color={GOOD}>
                    share answered by code →
                  </T>
                )}
              </g>
            );
          })}
          {/* line 6: the correlation, and what it does not show */}
          <g opacity={1 - old}>
            <T x={PLOT.x0 - 30} y={146} size={26} anchor="start" color={CREAM}>
              correlation r ={' '}
              <tspan fontSize={52} fontWeight={800}>
                0.72
              </tspan>
            </T>
            <T x={PLOT.x0 - 30} y={178} size={20} anchor="start" color={MUTED} weight={500}>
              (scale −1 to 1) · 18 runs, real points
            </T>
          </g>
          <T x={1015} y={86} size={30} color={CREAM} o={link}>
            a link, not a proven cause
          </T>
          {/* line 7: lines of code, the paper's figure and the one its own table gives */}
          <g opacity={clamp((axis - 0.5) * 2)}>
            <T x={PLOT.x0 - 30} y={86} size={22} anchor="start" color={CREAM}>
              lines of code vs score · same 18 runs
            </T>
            <T x={PLOT.x0 - 30} y={140} size={24} anchor="start" color={CREAM}>
              paper:{' '}
              <tspan fontSize={40} fontWeight={800} fill={AMBER}>
                0.22
              </tspan>
            </T>
            <T x={PLOT.x0 - 30} y={180} size={22} anchor="start" color={CREAM}>
              on a scale from −1 to 1: only weakly related
            </T>
          </g>
          {/* line 7: the stack of code pages grows on 'more code' */}
          {stack > 0.01 &&
            (() => {
              const n = Math.max(1, Math.round(STACK.max * stack));
              const els: ReactNode[] = [];
              for (let i = 0; i < n; i++) {
                const y = STACK.base - (i + 1) * STACK.sheet;
                const dx = Math.sin(i * 2.3) * 4;
                els.push(<rect key={i} x={f2(STACK.x - 37 + dx)} y={f2(y)} width={74} height={STACK.sheet - 2} rx={2} fill={PAPER} opacity={0.9} />);
              }
              const topY = STACK.base - n * STACK.sheet;
              return (
                <g opacity={clamp(stack * 4)}>
                  {els}
                  {/* the top page, with lines of code on it */}
                  <rect x={STACK.x - 40} y={f2(topY - 52)} width={80} height={54} rx={4} fill={PAPER} />
                  {[0, 1, 2, 3].map((j) => (
                    <rect key={j} x={STACK.x - 32 + (j % 2) * 8} y={f2(topY - 44 + j * 11)} width={[44, 36, 50, 28][j]} height={5} rx={2} fill={j % 2 ? TESTS[1] : TESTS[0]} opacity={0.85} />
                  ))}
                </g>
              );
            })()}
        </g>
      )}

      {/* lines 8–9: the score gauge beside the gate */}
      {gauge > 0.01 && (
        <g opacity={gauge}>
          <rect x={GAUGE.x - GAUGE.w / 2} y={GAUGE.top} width={GAUGE.w} height={GAUGE.bottom - GAUGE.top} rx={GAUGE.w / 2} fill="#0e1420" stroke="#3a4152" strokeWidth={2} />
          <rect x={GAUGE.x - GAUGE.w / 2 + 4} y={f2(gaugeY(gaugeV))} width={GAUGE.w - 8} height={f2(GAUGE.bottom - 4 - gaugeY(gaugeV))} rx={(GAUGE.w - 8) / 2} fill={GOOD} opacity={0.85 + 0.1 * Math.sin(life * 80)} />
          <T x={GAUGE.x} y={GAUGE.top - 18} size={24} color={GOOD}>
            score
          </T>
          {level > 0.01 && (
            <line x1={f2(GAUGE.x - (GAUGE.w / 2 + 12) * level)} x2={f2(GAUGE.x + (GAUGE.w / 2 + 12) * level)} y1={f2(gaugeY(gaugeV))} y2={f2(gaugeY(gaugeV))} stroke={CREAM} strokeWidth={3} strokeLinecap="round" opacity={1 - l8out} />
          )}
        </g>
      )}

      {/* line 8: practice checks pile up; the score does not move */}
      {tally > 0.01 && l8out < 0.99 && (
        <g opacity={clamp(tally * 2) * (1 - l8out)}>
          <T x={TALLY.x} y={TALLY.y - 26} size={28} color={AMBER}>
            practice checks
          </T>
          {Array.from({ length: tallyN }, (_, i) => {
            const g = Math.floor(i / 5);
            const j = i % 5;
            const gx0 = TALLY.x - 136 + g * 58;
            if (j === 4) return <line key={i} x1={gx0 - 6} y1={TALLY.y + 36} x2={gx0 + 36} y2={TALLY.y + 4} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />;
            return <line key={i} x1={gx0 + j * 10} y1={TALLY.y} x2={gx0 + j * 10} y2={TALLY.y + 40} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />;
          })}
          <T x={TALLY.x} y={TALLY.y + 112} size={34} weight={700} color={CREAM} o={noBetter}>
            checks barely helped
          </T>
          <T x={TALLY.x} y={TALLY.y + 152} size={24} weight={500} color={'#c3cad8'} o={noBetter}>
            r = 0.17 · the paper gives no points
          </T>
        </g>
      )}

      {/* line 9: the builder and its effort dial */}
      <Builder id={ID} x={BX} y={150} h={290} o={builder} glow={effortOn * (0.3 + 0.2 * effort)} />
      <T x={BX} y={484} size={30} color={AMBER} o={builder}>
        builder
      </T>
      <T x={BX} y={516} size={26} color={AMBER} weight={500} o={builder * opus}>
        Opus-4.7
      </T>
      {effortOn > 0.01 && (
        <g opacity={effortOn}>
          <path d={`M${BX - 52},118 A52,52 0 0 1 ${BX + 52},118`} fill="none" stroke="#5b4626" strokeWidth={8} strokeLinecap="round" />
          {[0, 1, 2, 3].map((k) => (
            <circle key={k} cx={f2(BX + Math.cos(dialA(k)) * 52)} cy={f2(118 - Math.sin(dialA(k)) * 52)} r={6} fill={k <= effort + 0.01 ? AMBER : '#5b4626'} />
          ))}
          <line x1={BX} y1={118} x2={f2(BX + Math.cos(dialA(effort)) * 40)} y2={f2(118 - Math.sin(dialA(effort)) * 40)} stroke="#fff1d6" strokeWidth={4} strokeLinecap="round" />
          <T x={BX} y={50} size={24} color={AMBER}>
            effort
          </T>
        </g>
      )}
      {/* line 9: what the term means */}
      <g opacity={gloss}>
        <T x={1000} y={268} size={30} color={AMBER}>
          effort =
        </T>
        <T x={1000} y={308} size={28} color={CREAM}>
          the builder&apos;s reasoning setting
        </T>
      </g>

      {/* line 10: score by effort, from zero, with the small model alone for scale */}
      {chart > 0.01 && eOut < 0.99 && (
        <g opacity={chart * (1 - eOut)}>
          <T x={1000} y={92} size={26} color={CREAM}>
            <tspan fill={AMBER}>Opus-4.7</tspan> only · 6 builds per bar
          </T>
          <T x={1000} y={124} size={22} color={CREAM} weight={500} o={n71}>
            71
            <tspan opacity={n86}> → 86</tspan> · score out of 100
          </T>
          <g opacity={clamp(ebar * 4)}>
            <line x1={EB.axis} y1={EB.base} x2={1196} y2={EB.base} stroke="#5b6375" strokeWidth={2} />
            <line x1={EB.axis} y1={EB.base} x2={EB.axis} y2={ey(100)} stroke="#5b6375" strokeWidth={2} />
            <T x={EB.axis - 8} y={ey(100) + 7} size={20} anchor="end" color={MUTED} weight={500}>
              100
            </T>
            <T x={EB.axis - 8} y={EB.base + 7} size={20} anchor="end" color={MUTED} weight={500}>
              0
            </T>
          </g>
          {ebarEls}
          {/* the small model alone */}
          {alone > 0.01 && (
            <g>
              <line x1={EB.axis} y1={f2(ey(48.8))} x2={f2(lerp(EB.axis, 1196, alone))} y2={f2(ey(48.8))} stroke={BLUE} strokeWidth={2.5} strokeDasharray="8 6" />
              <T x={EB.axis - 10} y={ey(48.8) - 4} size={20} anchor="end" color={BLUE} o={alone}>
                small model
              </T>
              <T x={EB.axis - 10} y={ey(48.8) + 20} size={20} anchor="end" color={BLUE} o={alone}>
                alone: 49
              </T>
            </g>
          )}
          <T x={EB_X(0)} y={ey(71.1) - 14} size={52} weight={800} o={n71}>
            71
          </T>
          <T x={EB_X(3)} y={ey(85.6) - 14} size={52} weight={800} o={n86}>
            86
          </T>
          <T x={1000} y={EB.base + 64} size={20} color={'#c3cad8'} weight={500} o={worst}>
            widest setup, Sonnet 4.6: 20 points apart
          </T>
        </g>
      )}

      {/* line 11: the reading, on the right, clear of the gate and of every card */}
      <g opacity={motto}>
        <T x={950} y={236} size={48} weight={800} color={AMBER}>
          think once.
        </T>
        <T x={950} y={290} size={40} weight={700} color={CREAM}>
          run on every question.
        </T>
        <T x={950} y={328} size={22} weight={500} color={'#c3cad8'}>
          the authors&apos; reading
        </T>
      </g>
    </g>
  );
}
export const vizScene = () => scene;

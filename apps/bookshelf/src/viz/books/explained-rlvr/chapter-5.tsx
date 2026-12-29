// Verifiable Rewards, chapter 5: fourteen full training runs make one cliff; a ladder of checks lies under it.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  Arrow,
  BAD,
  Candidate,
  DIM,
  HALO,
  HONEST,
  INK,
  JUDGE_LIT,
  JudgeDial,
  PASS,
  POLICY,
  Padlock,
  PolicyTubes,
  SOFT,
  TRUTH,
  TestSlab,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  piAt,
  smooth,
  stag,
  train,
  tubeX,
  valAt,
} from './cast';
import type { TubeLayout } from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-rlvr-5';

// ── fourteen complete training runs ───────────────────────────────────────
// Same trainer as chapter 4 (groups of 8, learning rate 0.35, 300 steps, seed 41); the exploit is truly right 3% of
// the time; the only thing that changes is how often it passes the verifier.
const G = [0.05, 0.2, 0.4, 0.6, 0.7, 0.8, 0.82, 0.84, 0.85, 0.86, 0.88, 0.9, 0.95, 1.0];
const STEPS = 300;
const P_TRUE = [...HONEST, 0.03];
const RUNS = G.map((gv) => train({ pVerif: [...HONEST, gv], pTrue: P_TRUE, batch: 8, lr: 0.35, steps: STEPS, seed: 41, group: true }));
const FINAL = RUNS.map((r) => r[STEPS].truth); // 84.6 … 83.0 | 4.3 … 3.3
const EXPL = RUNS.map((r) => r[STEPS].pi[12]);
const UNIFORM = P_TRUE.map(() => 1 / 13);
const FLIP = 0.83;

// ── layout ────────────────────────────────────────────────────────────────
interface Plot {
  x0: number;
  x1: number;
  top: number;
  axis: number;
}
const PA: Plot = { x0: 170, x1: 1050, top: 150, axis: 430 }; // lines 0–3
const PB: Plot = { x0: 170, x1: 1050, top: 120, axis: 290 }; // lines 4–7, room for the ladder
const PC: Plot = { x0: 470, x1: 810, top: 190, axis: 350 }; // line 8, small in the centre
const LBIG: TubeLayout = { x0: 420, dx: 36, w: 26, base: 390, h: 210 };
const LCORNER: TubeLayout = { x0: 968, dx: 10, w: 7, base: 340, h: 140 };
const RAIL = 392;
// the ladder, hardest to fool on the left
const RUNGS = [
  { g: 0.05, lines: ['proof checker', 'type system'] },
  { g: 0.28, lines: ['property tests:', 'many sampled inputs'] },
  { g: 0.52, lines: ['hidden tests', ''] },
  { g: 0.76, lines: ['a few public tests:', 'memorize'] },
  { g: 1.0, lines: ['preference model:', 'flattery works'] },
];
const SLAB6 = { x: 640, y: 200, w: 80, h: 110 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, voice.duration * 0.8, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: one experiment; the policy; the exploit fixed at 3%; the knob
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const pol = tl.channel('pol', 0);
  tl.tween(pol, 1, { at: 0.1, dur: 1.0, ease: ease.move });
  const yT = tl.channel('yT', 0);
  tl.tween(yT, 1, { at: voice.on(0, 'experiment') - 0.1, dur: 0.6, ease: ease.enter });
  const honest = tl.channel('honest', 0);
  tl.tween(honest, 1, { at: voice.on(0, 'Same') - 0.1, dur: 1.6, ease: ease.linear });
  const red = tl.channel('red', 0);
  tl.tween(red, 1, { at: voice.on(0, 'exploit') - 0.1, dur: 0.9, ease: ease.move });
  const fixedL = tl.channel('fixedL', 0);
  tl.tween(fixedL, 1, { at: voice.on(0, 'three') - 0.1, dur: 0.5, ease: ease.enter });
  const madeL = tl.channel('madeL', 0);
  tl.tween(madeL, 1, { at: voice.on(0, 'three') - 0.1, dur: 0.5, ease: ease.enter });
  const knob = tl.channel('knob', 0);
  tl.tween(knob, 1, { at: voice.on(0, 'knob') - 0.1, dur: 0.6, ease: ease.pop });
  const xT = tl.channel('xT', 0);
  tl.tween(xT, 1, { at: voice.on(0, 'how') - 0.1, dur: 0.6, ease: ease.enter });
  const knobG = tl.channel('knobG', 0.05);
  tl.tween(knobG, 1, { at: voice.on(0, 'fools') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(knobG, 0.05, { at: voice.end(0) + 0.1, dur: 0.7, ease: ease.move });

  // line 1: fourteen settings, fourteen full runs
  const corner = tl.channel('corner', 0);
  tl.tween(corner, 1, { at: voice.at(1) - 0.4, dur: 1.0, ease: ease.move });
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(1, 'fourteen') - 0.1, dur: 1.0, ease: ease.linear });
  const fourteenL = tl.channel('fourteenL', 0);
  tl.tween(fourteenL, 1, { at: voice.on(1, 'fourteen') - 0.1, dur: 0.5, ease: ease.enter });
  const runs = tl.channel('runs', 0);
  const r0 = voice.on(1, 'three') - 0.1;
  const r1 = voice.on(1, 'run') + 0.1;
  tl.tween(runs, G.length, { at: r0, dur: r1 - r0, ease: ease.linear });
  tl.tween(knobG, 1, { at: r0, dur: r1 - r0, ease: ease.linear });

  // line 2: a cliff; plateau at 84.6%
  const m2 = tl.channel('m2', 0);
  tl.tween(m2, 1, { at: voice.at(2), dur: 0.8, ease: ease.move });
  const join = tl.channel('join', 0);
  tl.tween(join, 1, { at: voice.on(2, 'slope') - 0.3, dur: 1.2, ease: ease.draw });
  const edge = tl.channel('edge', 0);
  tl.tween(edge, 1, { at: voice.on(2, 'cliff') - 0.1, dur: 1.4, ease: ease.linear });
  const toyL = tl.channel('toyL', 0);
  tl.tween(toyL, 1, { at: voice.on(2, 'It') - 0.1, dur: 0.5, ease: ease.enter });
  const mark = tl.channel('mark', 0);
  tl.tween(mark, 1, { at: voice.on(2, 'eighty') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(knobG, FLIP, { at: voice.on(2, 'eighty') - 0.1, dur: 0.8, ease: ease.move });
  const bracket = tl.channel('bracket', 0);
  tl.tween(bracket, 1, { at: voice.on(2, 'less') - 0.1, dur: 0.8, ease: ease.draw });
  const plateauL = tl.channel('plateauL', 0);
  tl.tween(plateauL, 1, { at: voice.on(2, 'eighty#2') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fourteenL, 0, { at: voice.end(2) + 0.1, dur: 0.4, ease: ease.move });

  // line 3: past ~83% it flips; floor 3.3%
  tl.tween(toyL, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.move });
  const flipL = tl.channel('flipL', 0);
  tl.tween(flipL, 1, { at: voice.on(3, 'eighty') - 0.1, dur: 0.5, ease: ease.enter });
  const markPulse = tl.channel('markPulse', 0);
  tl.tween(markPulse, 1, { at: voice.on(3, 'eighty') - 0.1, dur: 1.2, ease: ease.linear });
  const m3 = tl.channel('m3', 0);
  tl.tween(m3, 1, { at: voice.on(3, 'flips') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(knobG, 1, { at: voice.on(3, 'flips') - 0.1, dur: 0.8, ease: ease.move });
  const honestL = tl.channel('honestL', 0);
  tl.tween(honestL, 1, { at: voice.on(3, 'honest') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(honestL, 0, { at: voice.at(4) - 0.2, dur: 0.4, ease: ease.move });
  const floorL = tl.channel('floorL', 0);
  tl.tween(floorL, 1, { at: voice.on(3, 'falls') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: the ladder
  const t4 = voice.at(4);
  const sq = tl.channel('sq', 0);
  tl.tween(sq, 1, { at: t4, dur: 1.2, ease: ease.move });
  tl.tween(plateauL, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(madeL, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(bracket, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(pol, 0, { at: t4, dur: 0.6, ease: ease.move });
  const rail = tl.channel('rail', 0);
  tl.tween(rail, 1, { at: voice.on(4, 'climbing') - 0.1, dur: 0.8, ease: ease.draw });
  const sketchL = tl.channel('sketchL', 0);
  tl.tween(sketchL, 1, { at: voice.on(4, 'ladder') - 0.1, dur: 0.5, ease: ease.enter });
  const rung = RUNGS.map((_, i) => tl.channel(`rung${i}`, 0));
  const rung0L = tl.channel('rung0L', 0);
  tl.tween(rung0L, 1, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(rung[4], 1, { at: voice.on(4, 'preference') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(rung[3], 1, { at: voice.on(4, 'few') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(rung[2], 1, { at: voice.on(4, 'Hidden') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(rung[1], 1, { at: voice.on(4, 'Property') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(rung[0], 1, { at: voice.on(5, 'top') - 0.1, dur: 0.5, ease: ease.pop });
  // the marker climbs from the right (easy to fool) to the left
  const climb = tl.channel('climb', 4);
  const climbO = tl.channel('climbO', 0);
  tl.tween(climbO, 1, { at: voice.on(4, 'preference') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(climb, 3, { at: voice.on(4, 'few') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(climb, 2, { at: voice.on(4, 'Hidden') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(climb, 1, { at: voice.on(4, 'Property') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(climb, 0, { at: voice.on(5, 'top') - 0.3, dur: 0.6, ease: ease.move });
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 30, { at: voice.on(4, 'Property'), dur: voice.duration - voice.on(4, 'Property'), ease: ease.linear });

  // line 5: the top rung: exact, but only to what was stated
  const t5 = voice.at(5);
  tl.tween(fixedL, 0, { at: t5, dur: 0.4, ease: ease.move });
  tl.tween(flipL, 0, { at: t5, dur: 0.4, ease: ease.move });
  tl.tween(floorL, 0, { at: t5, dur: 0.4, ease: ease.move });
  tl.tween(xT, 0, { at: t5, dur: 0.4, ease: ease.move });
  tl.tween(knob, 0, { at: t5, dur: 0.4, ease: ease.move });
  const gloss = tl.channel('gloss', 0);
  tl.tween(gloss, 1, { at: voice.on(5, 'proof') - 0.1, dur: 0.5, ease: ease.enter });
  const gloss2 = tl.channel('gloss2', 0);
  tl.tween(gloss2, 1, { at: voice.on(5, 'type') - 0.1, dur: 0.5, ease: ease.enter });
  const stated = tl.channel('stated', 0);
  tl.tween(stated, 1, { at: voice.on(5, 'checks') - 0.1, dur: 0.6, ease: ease.enter });
  const meant = tl.channel('meant', 0);
  tl.tween(meant, 1, { at: voice.on(5, 'not') - 0.1, dur: 0.6, ease: ease.enter });
  const crack = tl.channel('crack', 0);
  tl.tween(crack, 1, { at: voice.on(5, 'bug') - 0.1, dur: 0.7, ease: ease.draw });
  const slip = tl.channel('slip', 0);
  tl.tween(slip, 1, { at: voice.on(5, 'false') - 0.3, dur: 1.2, ease: ease.move });

  // line 6: the same doctrine at run time and at training time
  const t6 = voice.at(6);
  const dim = tl.channel('dim', 1);
  tl.tween(dim, 0.14, { at: t6, dur: 0.8, ease: ease.move });
  for (const c of [gloss, gloss2, stated, meant]) tl.tween(c, 0, { at: t6, dur: 0.4, ease: ease.move });
  tl.tween(slip, 2, { at: t6, dur: 0.4, ease: ease.move });
  const slab6 = tl.channel('slab6', 0);
  tl.tween(slab6, 1, { at: voice.on(6, 'doctrine') - 0.1, dur: 0.6, ease: ease.enter });
  const runL = tl.channel('runL', 0);
  tl.tween(runL, 1, { at: voice.on(6, 'run') - 0.1, dur: 0.5, ease: ease.enter });
  const claim = tl.channel('claim', 0);
  tl.tween(claim, 1, { at: voice.on(6, 'never') - 0.1, dur: 0.5, ease: ease.pop });
  const runIt = tl.channel('runIt', 0);
  tl.tween(runIt, 1, { at: voice.on(6, 'run#2') - 0.2, dur: 0.9, ease: ease.move });
  const harder6 = tl.channel('harder6', 0);
  tl.tween(harder6, 1, { at: voice.on(6, 'harder') - 0.1, dur: 0.5, ease: ease.enter });
  const trainL = tl.channel('trainL', 0);
  tl.tween(trainL, 1, { at: voice.on(6, 'training') - 0.1, dur: 0.5, ease: ease.enter });

  // line 7: a red team probes a few times; a gradient at every step; Skalse's test
  const t7 = voice.at(7);
  for (const c of [slab6, runL, claim, harder6, trainL]) tl.tween(c, 0, { at: t7 - 0.1, dur: 0.5, ease: ease.move });
  const team = tl.channel('team', 0);
  tl.tween(team, 1, { at: voice.on(7, 'red') - 0.1, dur: 1.6, ease: ease.linear });
  const grad = tl.channel('grad', 0);
  tl.tween(grad, 1, { at: voice.on(7, 'gradient') - 0.1, dur: 0.5, ease: ease.enter });
  const rain = tl.channel('rain', 0);
  tl.tween(rain, 300, { at: voice.on(7, 'gradient'), dur: voice.on(7, "Skalse's") - voice.on(7, 'gradient') - 0.2, ease: ease.linear });
  tl.tween(team, 0, { at: voice.on(7, "Skalse's") - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(grad, 0, { at: voice.on(7, "Skalse's") - 0.3, dur: 0.4, ease: ease.move });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(7, "Skalse's") - 0.1, dur: 0.5, ease: ease.enter });
  const arrows = tl.channel('arrows', 0);
  tl.tween(arrows, 1, { at: voice.on(7, 'raising') - 0.1, dur: 1.2, ease: ease.move });

  // line 8: the whole book in one still image
  const t8 = voice.at(8);
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: t8 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(dim, 1, { at: t8 - 0.2, dur: 0.8, ease: ease.move });
  for (const c of [card, arrows, rail, sketchL, climbO, yT, ...rung]) tl.tween(c, 0, { at: t8 - 0.3, dur: 0.5, ease: ease.move });
  const judge = tl.channel('judge', 0);
  tl.tween(judge, 1, { at: voice.on(8, 'preference') - 0.1, dur: 0.6, ease: ease.enter });
  const tubes8 = tl.channel('tubes8', 0);
  tl.tween(tubes8, 1, { at: voice.on(8, 'policy') - 0.1, dur: 0.5, ease: ease.enter });
  const climb8 = tl.channel('climb8', 0);
  tl.tween(climb8, 1, { at: voice.on(8, 'climb') - 0.1, dur: 1.6, ease: ease.move });
  const group8 = tl.channel('group8', 0);
  tl.tween(group8, 1, { at: voice.on(8, 'group') - 0.1, dur: 0.8, ease: ease.enter });
  const slab8 = tl.channel('slab8', 0);
  tl.tween(slab8, 1, { at: voice.on(8, 'verifier') - 0.1, dur: 0.6, ease: ease.enter });
  const out8 = tl.channel('out8', 0);
  tl.tween(out8, 1, { at: voice.on(8, 'attack') - 0.1, dur: 0.8, ease: ease.draw });
  const harder8 = tl.channel('harder8', 0);
  tl.tween(harder8, 1, { at: voice.on(8, 'harder') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, drift, frame, pol, yT, honest, red, fixedL, madeL, knob, xT, knobG,
    corner, ticks, fourteenL, runs, m2, join, edge, toyL, mark, bracket, plateauL,
    flipL, honestL, markPulse, m3, floorL,
    sq, rail, sketchL, rung, rung0L, climb, climbO, flow,
    gloss, gloss2, stated, meant, crack, slip,
    dim, slab6, runL, claim, runIt, harder6, trainL,
    team, grad, rain, card, arrows,
    shrink, judge, tubes8, climb8, group8, slab8, out8, harder8,
  };
}
const scene = buildScene();

// a few made-up "flattering" dots that sit on the judge in the recap
const FLATTER = [
  [-22, -52],
  [-8, -60],
  [8, -55],
  [22, -50],
  [0, -46],
];

export function Render({ s }: { s: SceneState }) {
  function g<T>(c: ChannelRef<T>): T {
    return s.get(c);
  }
  const drift = g(scene.drift);
  const sq = smooth(g(scene.sq));
  const shrink = smooth(g(scene.shrink));
  const P: Plot = {
    x0: lerp(lerp(PA.x0, PB.x0, sq), PC.x0, shrink),
    x1: lerp(lerp(PA.x1, PB.x1, sq), PC.x1, shrink),
    top: lerp(lerp(PA.top, PB.top, sq), PC.top, shrink),
    axis: lerp(lerp(PA.axis, PB.axis, sq), PC.axis, shrink),
  };
  const CX = (v: number) => P.x0 + (P.x1 - P.x0) * v;
  const CY = (v: number) => P.axis - (P.axis - P.top) * v;
  const dim = g(scene.dim);
  const tdim = clamp01((dim - 0.14) / 0.86);
  const frame = g(scene.frame);
  const big = 1 - shrink;

  // ── the runs ──
  const runs = g(scene.runs);
  const active = Math.min(G.length - 1, Math.floor(runs));
  const activeU = clamp01(runs - active);
  const dots = G.map((gv, k) => {
    const u = clamp01(runs - k);
    if (u <= 0) return null;
    const v = u >= 1 ? FINAL[k] : valAt(RUNS[k], u * STEPS, 'truth');
    return { x: CX(gv), y: CY(v), u, k };
  });
  const join = g(scene.join);
  let curveD = '';
  G.forEach((gv, k) => {
    curveD += `${k ? ' L' : 'M'}${CX(gv).toFixed(1)},${CY(FINAL[k]).toFixed(1)}`;
  });
  const edge = g(scene.edge);
  const edgePulse = bump(edge * 2) + bump(edge * 2 - 1);

  // ── the little policy ──
  const corner = smooth(g(scene.corner));
  const L: TubeLayout = {
    x0: lerp(LBIG.x0, LCORNER.x0, corner),
    dx: lerp(LBIG.dx, LCORNER.dx, corner),
    w: lerp(LBIG.w, LCORNER.w, corner),
    base: lerp(LBIG.base, LCORNER.base, corner),
    h: lerp(LBIG.h, LCORNER.h, corner),
  };
  const m2 = smooth(g(scene.m2));
  const m3 = g(scene.m3);
  let pi: number[] = UNIFORM;
  if (runs > 0) pi = piAt(RUNS[active], activeU * STEPS);
  if (m2 > 0) {
    const from = RUNS[G.length - 1][STEPS].pi;
    pi = from.map((p, i) => lerp(p, RUNS[0][STEPS].pi[i], m2));
  }
  if (m3 > 0) {
    const to = piAt(RUNS[G.length - 1], m3 * STEPS);
    pi = RUNS[0][STEPS].pi.map((p, i) => lerp(p, to[i], smooth(clamp01(m3 * 3))));
  }
  const polO = g(scene.pol);
  const honestGlow = bump(g(scene.honest));
  const red = g(scene.red);

  // ── the knob ──
  const xTy = P.axis + lerp(70, 50, sq);
  const knobO = g(scene.knob);
  const knobA = -120 + 240 * g(scene.knobG);

  // ── the ladder ──
  const railO = g(scene.rail);
  const climb = g(scene.climb);
  const markerX = lerp(CX(RUNGS[Math.floor(climb)].g), CX(RUNGS[Math.min(4, Math.floor(climb) + 1)].g), climb - Math.floor(climb));
  const flow = g(scene.flow);
  const crack = g(scene.crack);
  const slip = g(scene.slip);

  // ── line 7 ──
  const team = g(scene.team);
  const rain = g(scene.rain);
  const arrows = g(scene.arrows);

  // ── line 8 ──
  const climb8 = g(scene.climb8);
  const L8: TubeLayout = { x0: 968, dx: 14, w: 10, base: 230, h: 110 };
  const pi8 = piAt(RUNS[0], climb8 * STEPS).slice(0, 12);

  return (
    <g fontFamily="inherit">
      {/* ── the chart ── */}
      <g opacity={frame * dim}>
        <line x1={P.x0 - 30} x2={P.x1 + 24} y1={P.axis} y2={P.axis} stroke={SOFT} strokeOpacity={0.55} strokeWidth={2} />
        <line x1={P.x0 - 30} x2={P.x0 - 30} y1={P.axis} y2={P.top - 12} stroke={SOFT} strokeOpacity={0.55 * big} strokeWidth={2} />
        <line x1={P.x0 - 30} x2={P.x1 + 24} y1={P.top} y2={P.top} stroke={SOFT} strokeOpacity={0.18 * big} strokeWidth={1.5} strokeDasharray="5 7" />
        {big > 0.02 && (
          <Txt x={P.x0 - 40} y={P.top + 7} size={20} anchor="end" color={DIM} weight={500} opacity={big * tdim}>
            100%
            <tspan x={P.x0 - 40} y={P.axis + 7}>
              0
            </tspan>
          </Txt>
        )}
        {/* the fourteen settings */}
        {G.map((gv, k) => {
          const o = stag(g(scene.ticks), k, G.length, 3);
          if (o <= 0.01) return null;
          return <line key={k} x1={CX(gv)} x2={CX(gv)} y1={P.axis} y2={P.axis + 8 * big} stroke={SOFT} strokeWidth={2} opacity={o} />;
        })}
        {big > 0.02 && (
          <Txt x={CX(G[0])} y={P.axis + 30} size={20} anchor="middle" color={SOFT} weight={600} opacity={frame * big * tdim * clamp01(g(scene.xT) + g(scene.ticks))}>
            5%
            <tspan x={CX(1)} y={P.axis + 30}>
              100%
            </tspan>
            <tspan x={CX(FLIP)} y={P.axis + 30} fill={JUDGE_LIT} fillOpacity={g(scene.mark)} strokeOpacity={g(scene.mark)}>
              83%
            </tspan>
          </Txt>
        )}
        {/* the flip marker */}
        {g(scene.mark) > 0.01 && (
          <g opacity={big}>
            {g(scene.markPulse) > 0.01 && (
              <line x1={CX(FLIP)} x2={CX(FLIP)} y1={P.axis} y2={P.top - 4} stroke={JUDGE_LIT} strokeWidth={10} opacity={0.25 * bump(g(scene.markPulse))} />
            )}
            <line
              x1={CX(FLIP)}
              x2={CX(FLIP)}
              y1={P.axis}
              y2={lerp(P.axis, P.top - 4, g(scene.mark))}
              stroke={JUDGE_LIT}
              strokeWidth={2.5}
              strokeDasharray="8 7"
            />
          </g>
        )}
        {/* the curve and the dots */}
        {join > 0.01 && (
          <path d={curveD} fill="none" stroke={TRUTH} strokeWidth={lerp(4, 3, shrink)} strokeLinejoin="round" pathLength={1} strokeDasharray={`${join} 1`} opacity={0.85} />
        )}
        {edgePulse > 0.01 && (
          <line x1={CX(G[6])} y1={CY(FINAL[6])} x2={CX(G[7])} y2={CY(FINAL[7])} stroke={BAD} strokeWidth={12} strokeLinecap="round" opacity={0.35 * edgePulse} />
        )}
        {dots.map((d) => {
          if (!d) return null;
          const running = d.u < 1;
          const trail = (1 - clamp01(runs - d.k - 1.5)) * (1 - m2);
          const col = mix(TRUTH, BAD, d.u >= 1 ? EXPL[d.k] : 0);
          return (
            <g key={d.k}>
              {trail > 0.01 && (
                <line x1={d.x} x2={d.x} y1={CY(RUNS[d.k][0].truth)} y2={d.y} stroke={col} strokeWidth={2} opacity={0.35 * trail} />
              )}
              {running && (
                <circle
                  cx={d.x}
                  cy={d.y}
                  r={15}
                  fill="none"
                  stroke={INK}
                  strokeWidth={3}
                  pathLength={1}
                  strokeDasharray={`${d.u} 1`}
                  transform={`rotate(-90 ${d.x} ${d.y})`}
                />
              )}
              <circle cx={d.x} cy={d.y} r={lerp(8, 5.5, shrink)} fill={col} stroke={HALO} strokeWidth={2} />
            </g>
          );
        })}
        {/* green bracket under the plateau */}
        {g(scene.bracket) > 0.01 && (
          <path
            d={`M${CX(G[0])},${CY(0.846) + 22} l0,10 L${CX(FLIP) - 8},${CY(0.846) + 32} l0,-10`}
            fill="none"
            stroke={PASS}
            strokeWidth={3}
            pathLength={1}
            strokeDasharray={`${g(scene.bracket)} 1`}
          />
        )}
        {g(scene.plateauL) > 0.01 && (
          <Txt x={CX(G[0])} y={CY(0.846) + 66} size={26} color={TRUTH} opacity={g(scene.plateauL)}>
            plateau: <tspan fontSize={40} fontWeight={800}>84.6%</tspan> true accuracy
          </Txt>
        )}
        {g(scene.honestL) > 0.01 && (
          <Txt x={CX(0.44)} y={CY(0.85) - 18} size={24} anchor="middle" color={TRUTH} opacity={g(scene.honestL)}>
            best honest strategy: 85%
          </Txt>
        )}
        {g(scene.flipL) > 0.01 && (
          <Txt x={CX(FLIP)} y={P.top - 14} size={22} anchor="middle" color={JUDGE_LIT} opacity={g(scene.flipL)}>
            toy run: flips near 83%
          </Txt>
        )}
        {g(scene.floorL) > 0.01 && (
          <Txt x={CX(1) + 16} y={CY(FINAL[13]) - 36} size={24} color={BAD} opacity={g(scene.floorL)}>
            floor: <tspan fontWeight={800}>3.3%</tspan>
            <tspan x={CX(1) + 16} dy={26} fontSize={20} fill={SOFT}>
              (at 100%)
            </tspan>
          </Txt>
        )}
      </g>

      {/* axis titles and the knob */}
      {g(scene.yT) > 0.01 && (
        <g opacity={g(scene.yT) * tdim}>
          <g transform={`translate(70,${(P.top + P.axis) / 2}) rotate(-90)`}>
            <Txt x={0} y={0} size={22} anchor="middle" color={SOFT} opacity={1 - sq}>
              y: what the final policy truly achieves
            </Txt>
            <Txt x={0} y={0} size={22} anchor="middle" color={SOFT} opacity={sq}>
              true accuracy
            </Txt>
          </g>
        </g>
      )}
      {g(scene.xT) > 0.01 && (
        <Txt x={660} y={xTy} size={lerp(24, 22, sq)} anchor="middle" color={SOFT} opacity={g(scene.xT) * tdim}>
          x: how often the exploit fools the verifier
        </Txt>
      )}
      {knobO > 0.01 && (
        <g opacity={knobO * tdim} transform={`translate(${lerp(344, 362, sq)},${xTy - 8})`}>
          <circle r={lerp(24, 18, sq)} fill="#0d1726" stroke={JUDGE_LIT} strokeWidth={3} />
          <line x1={0} y1={0} x2={Math.sin((knobA * Math.PI) / 180) * lerp(18, 13, sq)} y2={-Math.cos((knobA * Math.PI) / 180) * lerp(18, 13, sq)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}

      {/* ── the little policy ── */}
      {polO > 0.01 && (
        <g opacity={polO}>
          {honestGlow > 0.01 && (
            <rect x={L.x0 - L.dx / 2} y={L.base - L.h - 10} width={L.dx * 12} height={L.h + 20} rx={12} fill={POLICY} opacity={0.16 * honestGlow} />
          )}
          <PolicyTubes id={`${ID}-pol`} L={L} pi={pi.slice(0, 12)} wobble={drift} />
          <PolicyTubes id={`${ID}-red`} L={{ ...L, x0: tubeX(L, 12) }} pi={[pi[12]]} color={() => BAD} appear={red} wobble={drift} />
          {red > 0.01 && (
            <rect
              x={tubeX(L, 12) - L.w / 2}
              y={L.base - L.h * red}
              width={L.w}
              height={L.h * red}
              rx={L.w * 0.18}
              fill="none"
              stroke={BAD}
              strokeWidth={2}
              opacity={0.7}
            />
          )}
          {corner > 0.01 && (
            <Txt x={tubeX(L, 6)} y={L.base + 24} size={20} anchor="middle" color={DIM} weight={500} opacity={corner}>
              policy
            </Txt>
          )}
        </g>
      )}

      {/* ── the top band ── */}
      {g(scene.fixedL) > 0.01 && (
        <g opacity={g(scene.fixedL)}>
          <Padlock x={186} y={62} s={22} color={BAD} />
          <Txt x={206} y={70} size={24} color={BAD}>
            exploit&apos;s true success: 3%, fixed
          </Txt>
          <Txt x={206} y={102} size={22} color={DIM} weight={500} opacity={g(scene.madeL)}>
            a made-up example: 3% is assumed
          </Txt>
        </g>
      )}
      {g(scene.fourteenL) > 0.01 && (
        <Txt x={1200} y={70} size={22} anchor="end" color={SOFT} weight={600} opacity={g(scene.fourteenL)}>
          14 settings × 300 training steps each
        </Txt>
      )}
      {g(scene.toyL) > 0.01 && (
        <Txt x={1200} y={102} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.toyL)}>
          toy run: one exploit, one trainer
        </Txt>
      )}

      {/* ── the ladder ── */}
      {railO > 0.01 && (
        <g opacity={railO}>
          <line x1={CX(0) - 20} x2={lerp(CX(0) - 20, CX(1) + 20, railO)} y1={RAIL - 18} y2={RAIL - 18} stroke={SOFT} strokeOpacity={0.45} strokeWidth={3} />
          <line x1={CX(0) - 20} x2={lerp(CX(0) - 20, CX(1) + 20, railO)} y1={RAIL + 18} y2={RAIL + 18} stroke={SOFT} strokeOpacity={0.45} strokeWidth={3} />
          {Array.from({ length: 21 }, (_, k) => {
            const x = CX(0) - 20 + k * ((CX(1) - CX(0) + 40) / 20);
            return <line key={k} x1={x} x2={x} y1={RAIL - 18} y2={RAIL + 18} stroke={SOFT} strokeOpacity={0.3 * stag(railO, k, 21, 4)} strokeWidth={3} />;
          })}
        </g>
      )}
      {g(scene.sketchL) > 0.01 && (
        <Txt x={CX(0) - 20} y={506} size={20} color={DIM} weight={500} opacity={g(scene.sketchL)}>
          a sketch, not measured
        </Txt>
      )}
      {g(scene.climbO) > 0.01 && (
        <circle cx={markerX} cy={RAIL} r={34} fill="none" stroke={INK} strokeWidth={3} opacity={g(scene.climbO) * 0.9} />
      )}
      {RUNGS.map((r, i) => {
        const o = g(scene.rung[i]);
        if (o <= 0.01) return null;
        const x = CX(r.g);
        return (
          <g key={i} opacity={Math.min(1, o)}>
            <circle cx={x} cy={RAIL} r={28} fill="#0b1220" />
            {i === 4 && (
              <g>
                <JudgeDial id={`${ID}-rj`} x={x} y={RAIL + 4} r={20} v={0.9} />
                {FLATTER.slice(0, 3).map(([dx, dy], k) => (
                  <circle key={k} cx={x + dx * 0.6} cy={RAIL + dy * 0.45 + 2} r={3.5} fill={BAD} />
                ))}
              </g>
            )}
            {i === 3 && (
              <g>
                <TestSlab id={`${ID}-rp`} x={x} y={RAIL} w={30} h={42} marks={[1, 1, 1]} />
                <rect x={x - 15 + 1} y={RAIL - 21 + 2} width={14} height={38} rx={4} fill="none" stroke={BAD} strokeWidth={2.5} />
              </g>
            )}
            {i === 2 && (
              <g>
                <TestSlab id={`${ID}-rh`} x={x - 8} y={RAIL} w={26} h={42} marks={[1, 1, 1]} />
                <rect x={x + 6} y={RAIL - 22} width={18} height={44} rx={4} fill={HALO} fillOpacity={0.7} stroke={SOFT} strokeWidth={1.5} strokeDasharray="4 3" />
                <Padlock x={x + 15} y={RAIL} s={11} />
              </g>
            )}
            {i === 1 && (
              <g>
                {Array.from({ length: 5 }, (_, k) => {
                  const ph = (flow + k / 5) % 1;
                  return <circle key={k} cx={x - 26 + ph * 20} cy={RAIL - 12 + ((k * 7) % 5) * 6} r={3} fill={TRUTH} opacity={bump(ph)} />;
                })}
                <rect x={x - 4} y={RAIL - 16} width={24} height={32} rx={5} fill="#0d2a1a" stroke={PASS} strokeWidth={2} />
                <path d={`M${x + 2},${RAIL} l4,5 l8,-10`} fill="none" stroke={PASS} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
            {i === 0 && (
              <g>
                <circle cx={x} cy={RAIL} r={21} fill="#0d2a1a" stroke={PASS} strokeWidth={3} />
                <circle cx={x} cy={RAIL} r={15} fill="none" stroke={PASS} strokeWidth={1.5} strokeDasharray="3 3" />
                <path d={`M${x - 8},${RAIL} l5,6 l11,-13`} fill="none" stroke={PASS} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                {crack > 0.01 && (
                  <path
                    d={`M${x + 4},${RAIL - 21} l-6,9 l7,6 l-5,9 l4,7`}
                    fill="none"
                    stroke={BAD}
                    strokeWidth={2.5}
                    pathLength={1}
                    strokeDasharray={`${crack} 1`}
                  />
                )}
              </g>
            )}
            <Txt x={x} y={446} size={20} anchor="middle" color={i === 4 ? JUDGE_LIT : i === 3 ? BAD : SOFT} weight={600} opacity={i === 0 ? g(scene.rung0L) : 1}>
              {r.lines[0]}
              {r.lines[1] && (
                <tspan x={x} dy={22} fill={SOFT}>
                  {r.lines[1]}
                </tspan>
              )}
            </Txt>
          </g>
        );
      })}
      {slip > 0.01 && slip < 2 && (
        <Candidate
          x={lerp(CX(0) - 70, CX(0) + 66, smooth(Math.min(1, slip)))}
          y={RAIL}
          s={24}
          color={BAD}
          ring={slip > 0.6 ? 1 : 0}
          opacity={clamp01(slip * 5) * (1 - clamp01(slip - 1))}
        />
      )}

      {/* ── line 5: what the top rung checks ── */}
      {g(scene.gloss) > 0.01 && (
        <Txt x={250} y={252} size={20} color={DIM} weight={500} opacity={g(scene.gloss)}>
          proof checker: software that checks proofs
        </Txt>
      )}
      {g(scene.gloss2) > 0.01 && (
        <Txt x={250} y={276} size={20} color={DIM} weight={500} opacity={g(scene.gloss2)}>
          type system: rules a program must pass
        </Txt>
      )}
      {g(scene.stated) > 0.01 && (
        <g opacity={g(scene.stated)}>
          <rect x={244} y={162} width={480} height={30} rx={8} fill={PASS} fillOpacity={0.1} stroke={PASS} strokeWidth={2} />
          <path d="M256,177 l6,7 l12,-14" fill="none" stroke={PASS} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
          <Txt x={284} y={185} size={24} color={PASS}>
            checks the stated property exactly
          </Txt>
        </g>
      )}
      {g(scene.meant) > 0.01 && (
        <g opacity={g(scene.meant)}>
          <rect x={244} y={198} width={480} height={30} rx={8} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="7 6" />
          <Txt x={258} y={221} size={24} color={DIM}>
            not whether it is what you wanted
          </Txt>
        </g>
      )}

      {/* ── line 6: run time and training time ── */}
      {g(scene.slab6) > 0.01 && (
        <TestSlab
          id={`${ID}-s6`}
          {...SLAB6}
          marks={[1, 2, 3, 4].map((i) => stag(g(scene.runIt) * 1.4 - 0.4, i - 1, 4, 1))}
          opacity={g(scene.slab6)}
          glow={bump(g(scene.runIt))}
        />
      )}
      {g(scene.claim) > 0.01 && (
        <g>
          <Candidate
            x={lerp(470, SLAB6.x - SLAB6.w / 2 - 34, smooth(g(scene.runIt)))}
            y={lerp(180, SLAB6.y, smooth(g(scene.runIt)))}
            s={44}
            ring={g(scene.runIt) > 0.7 ? 1 : 0}
            opacity={g(scene.claim)}
          />
          {g(scene.runIt) < 0.6 && (
            <g opacity={g(scene.claim) * (1 - clamp01(g(scene.runIt) * 2))}>
              <circle cx={lerp(470, SLAB6.x - SLAB6.w / 2 - 34, smooth(g(scene.runIt)))} cy={180} r={36} fill="none" stroke={BAD} strokeWidth={3} strokeDasharray="6 5" />
              <Txt x={lerp(470, SLAB6.x - SLAB6.w / 2 - 34, smooth(g(scene.runIt))) + 30} y={156} size={30} weight={800} color={BAD}>
                ?
              </Txt>
            </g>
          )}
        </g>
      )}
      {g(scene.runL) > 0.01 && (
        <Txt x={SLAB6.x - SLAB6.w / 2 - 70} y={276} size={24} anchor="end" color={SOFT} opacity={g(scene.runL)}>
          run time: agent loops
        </Txt>
      )}
      {g(scene.trainL) > 0.01 && (
        <Txt x={SLAB6.x + SLAB6.w / 2 + 30} y={276} size={24} color={PASS} opacity={g(scene.trainL)}>
          training time: verifiable rewards
        </Txt>
      )}
      {g(scene.harder6) > 0.01 && (
        <Txt x={SLAB6.x} y={124} size={26} anchor="middle" color={SOFT} opacity={g(scene.harder6)}>
          fool the check <tspan fill={INK} fontWeight={800}>&gt;</tspan> solve the task
        </Txt>
      )}

      {/* ── line 7: a few probes against one at every step ── */}
      {team > 0.01 && (
        <g opacity={Math.min(1, team * 4)}>
          <rect x={360} y={170} width={84} height={70} rx={12} fill="#152238" stroke={SOFT} strokeWidth={2} />
          {[0, 1, 2].map((k) => (
            <Arrow key={k} x1={250} y1={170 + k * 35} x2={354} y2={190 + k * 15} color={BAD} width={4} head={14} grow={stag(team, k, 3, 1)} />
          ))}
          <Txt x={400} y={144} size={24} anchor="middle" color={BAD}>
            red team: a few probes
          </Txt>
        </g>
      )}
      {g(scene.grad) > 0.01 && (
        <g opacity={g(scene.grad)}>
          <TestSlab id={`${ID}-s7`} x={880} y={238} w={64} h={88} marks={[1, 1, 1]} />
          {Array.from({ length: 14 }, (_, k) => {
            const ph = ((rain / 300) * 40 + k / 14) % 1;
            const x = 830 + ((k * 37) % 100);
            return <line key={k} x1={x} x2={x} y1={160 + ph * 30} y2={172 + ph * 30} stroke={BAD} strokeWidth={3} strokeLinecap="round" opacity={bump(ph)} />;
          })}
          <Txt x={880} y={144} size={24} anchor="middle" color={BAD}>
            gradient: a probe at every step
          </Txt>
          <Txt x={924} y={286} size={20} color={DIM} weight={500}>
            {`step ${Math.floor(rain)}`}
          </Txt>
        </g>
      )}
      {g(scene.card) > 0.01 && (
        <g opacity={g(scene.card)}>
          <Txt x={640} y={142} size={22} anchor="middle" color={DIM} weight={500}>
            Skalse&apos;s test
          </Txt>
          <Txt x={640} y={176} size={28} anchor="middle">
            can the score rise while the goal falls?
          </Txt>
          <Arrow x1={590} y1={270} x2={590} y2={200} color={PASS} width={6} head={18} grow={arrows} />
          <Arrow x1={690} y1={200} x2={690} y2={270} color={TRUTH} width={6} head={18} grow={arrows} />
          <Txt x={640} y={256} size={40} anchor="middle" weight={800} color={INK} opacity={arrows}>
            ?
          </Txt>
          <Txt x={640} y={312} size={22} anchor="middle" color={SOFT} weight={500} opacity={arrows}>
            it must hold for every policy: a demanding standard
          </Txt>
        </g>
      )}

      {/* ── line 8: the recap ── */}
      {g(scene.judge) > 0.01 && (
        <g opacity={g(scene.judge)}>
          <JudgeDial id={`${ID}-j8`} x={250} y={190} r={48} v={1.02 + 0.06 * Math.sin(drift * 3)} />
          {FLATTER.map(([dx, dy], k) => (
            <circle key={k} cx={250 + dx} cy={190 + dy + Math.sin(drift * 4 + k * 1.3) * 3} r={6} fill={BAD} />
          ))}
          <Txt x={250} y={276} size={24} anchor="middle" color={JUDGE_LIT}>
            judge: sweet-talked
          </Txt>
        </g>
      )}
      {g(scene.tubes8) > 0.01 && (
        <g opacity={g(scene.tubes8)}>
          <PolicyTubes id={`${ID}-t8`} L={L8} pi={pi8} wobble={drift} />
          <Txt x={tubeX(L8, 5.5)} y={276} size={24} anchor="middle" color={SOFT}>
            pass or fail: enough to climb
          </Txt>
        </g>
      )}
      {g(scene.group8) > 0.01 && (
        <g>
          {Array.from({ length: 8 }, (_, k) => (
            <Candidate
              key={k}
              x={194 + (k % 4) * 38}
              y={378 + Math.floor(k / 4) * 40}
              s={28}
              ring={k === 2 ? 1 : -1}
              opacity={stag(g(scene.group8), k, 8, 3)}
            />
          ))}
          <Txt x={250} y={476} size={24} anchor="middle" color={SOFT} opacity={g(scene.group8)}>
            group: its own critic
          </Txt>
        </g>
      )}
      {g(scene.slab8) > 0.01 && (
        <g>
          <TestSlab id={`${ID}-s8`} x={1036} y={392} w={74} h={100} marks={[1, 1, 1, 1]} opacity={g(scene.slab8)} glow={0.4 * g(scene.harder8)} />
          {g(scene.out8) > 0.01 && (
            <rect
              x={1036 - 50}
              y={392 - 62}
              width={100}
              height={124}
              rx={16}
              fill="none"
              stroke={BAD}
              strokeWidth={4}
              pathLength={1}
              strokeDasharray={`${g(scene.out8)} 1`}
            />
          )}
          <Txt x={1036} y={476} size={24} anchor="middle" color={BAD} opacity={g(scene.slab8)}>
            verifier: the attack surface
          </Txt>
        </g>
      )}
      {g(scene.harder8) > 0.01 && (
        <Txt x={640} y={430} size={26} anchor="middle" color={SOFT} opacity={g(scene.harder8)}>
          fool the check <tspan fill={INK} fontWeight={800}>&gt;</tspan> solve the task
        </Txt>
      )}
    </g>
  );
}

export const vizScene = () => scene;

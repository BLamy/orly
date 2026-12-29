// Verifiable Rewards, chapter 2: the policy opens into twelve tubes and a pass/fail check drains them onto the best.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  CAND,
  Candidate,
  DIM,
  HONEST,
  INK,
  JUDGE_LIT,
  JudgeDial,
  PASS,
  POLICY,
  PolicyBlock,
  PolicyTubes,
  SOFT,
  Strike,
  TestSlab,
  Txt,
  bump,
  clamp01,
  lerp,
  piAt,
  smooth,
  stag,
  train,
  tubeX,
  valAt,
} from './cast';
import type { TubeLayout } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-rlvr-2';

// ── the run: plain policy gradient with a batch-mean baseline, 16 attempts a step, 400 steps ──────────
const STEPS = 400;
const RUN = train({ pVerif: HONEST, batch: 16, lr: 0.12, steps: STEPS, seed: 21, group: false });
const START = RUN[0].truth; // 0.315
const FINAL = RUN[STEPS].truth; // 0.775
const FINAL_BEST = RUN[STEPS].pi[11]; // 0.83
// the first step, shown slowly: which strategies' chances go up, which go down
const B0 = RUN[0];
const BASE0 = B0.rs.reduce((a, b) => a + b, 0); // 3 of 16
const GRAD0 = HONEST.map((_, j) =>
  B0.acts.reduce((s, a, b) => s + (B0.rs[b] - BASE0 / 16) * ((a === j ? 1 : 0) - 1 / 12), 0),
);
// a stream of real attempts for the opening loop: the first batches of the run
const STREAM = [...RUN[0].rs, ...RUN[1].rs, ...RUN[2].rs].map((r, k) => ({ r, a: [...RUN[0].acts, ...RUN[1].acts, ...RUN[2].acts][k] }));

// ── layout ────────────────────────────────────────────────────────────────
const L0: TubeLayout = { x0: 112, dx: 58, w: 40, base: 440, h: 310 };
const BLOCK0 = { x: 290, y: 270, w: 230, h: 290 };
const SLAB0 = { x: 990, y: 270, w: 170, h: 250 };
const SLAB1 = { x: 1140, y: 140, w: 96, h: 140 };
const LANE_UP = 225;
const LANE_DN = 315;
const LANE_L = 425;
const LANE_R = 895;
const gx = (k: number) => 912 + (k % 4) * 28;
const gy = (k: number) => 98 + Math.floor(k / 4) * 28;
const METER = { x: 1036, y0: 196, y1: 92 };
const CX0 = 870;
const CX1 = 1200;
const cxs = (step: number) => CX0 + (step / STEPS) * (CX1 - CX0);
const cyv = (v: number) => 470 - v * 180;

function curvePath(upto: number): string {
  const n = Math.max(0, Math.min(STEPS, upto));
  let d = '';
  for (let t = 0; t <= n; t += 2) d += `${t ? ' L' : 'M'}${cxs(t).toFixed(1)},${cyv(RUN[t].truth).toFixed(1)}`;
  d += ` L${cxs(n).toFixed(1)},${cyv(valAt(RUN, n, 'truth')).toFixed(1)}`;
  return d;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, voice.duration * 0.8, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the machine
  const machine = tl.channel('machine', 0);
  tl.tween(machine, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: voice.on(0, 'policy'), dur: 0.5, ease: ease.enter });
  const a1 = tl.channel('a1', 0);
  const m1 = tl.channel('m1', 0);
  const r1 = tl.channel('r1', 0);
  const a2 = tl.channel('a2', 0);
  const m2 = tl.channel('m2', 0);
  const r2 = tl.channel('r2', 0);
  tl.tween(a1, 1, { at: voice.on(0, 'proposes'), dur: 1.8, ease: ease.move });
  tl.tween(m1, 1, { at: voice.on(0, 'runs'), dur: 0.9, ease: ease.linear });
  tl.tween(r1, 1, { at: voice.on(0, 'one'), dur: 1.4, ease: ease.move });
  tl.tween(a2, 1, { at: voice.on(0, 'one') - 0.6, dur: 1.5, ease: ease.move });
  tl.tween(m2, 1, { at: voice.on(0, 'zero') - 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(r2, 1, { at: voice.on(0, 'zero') + 0.2, dur: 1.4, ease: ease.move });
  const rewardL = tl.channel('rewardL', 0);
  tl.tween(rewardL, 1, { at: voice.on(0, 'reward'), dur: 0.5, ease: ease.enter });
  const noOne = tl.channel('noOne', 0);
  const st1 = tl.channel('st1', 0);
  const st2 = tl.channel('st2', 0);
  tl.tween(noOne, 1, { at: voice.on(0, 'No') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(st1, 1, { at: voice.on(0, 'human'), dur: 0.4, ease: ease.enter });
  tl.tween(st2, 1, { at: voice.on(0, 'judge'), dur: 0.4, ease: ease.enter });
  const execP = tl.channel('execP', 0);
  tl.tween(execP, 1, { at: voice.on(0, 'execution') - 0.2, dur: 1.2, ease: ease.linear });
  tl.tween(noOne, 0, { at: voice.end(0) + 0.3, dur: 0.5, ease: ease.move });

  // line 1: attempts cycle
  const cyc = tl.channel('cyc', 0);
  tl.tween(cyc, 11.6, { at: voice.on(1, 'Watch') - 0.2, dur: 11.6, ease: ease.linear });
  const redL = tl.channel('redL', 0);
  tl.tween(redL, 1, { at: voice.on(1, 'Most'), dur: 0.6, ease: ease.enter });
  const sparseL = tl.channel('sparseL', 0);
  tl.tween(sparseL, 1, { at: voice.on(1, 'sparse'), dur: 0.5, ease: ease.enter });
  const dense = tl.channel('dense', 0);
  tl.tween(dense, 1, { at: voice.on(1, 'dense'), dur: 0.6, ease: ease.enter });
  const climb = tl.channel('climb', 0);
  tl.tween(climb, 1, { at: voice.on(1, 'gradient'), dur: 0.6, ease: ease.enter });
  const l1out = tl.channel('l1out', 0);
  tl.tween(l1out, 1, { at: voice.end(1) + 0.15, dur: 0.6, ease: ease.move });

  // line 2: twelve strategies
  const concrete = tl.channel('concrete', 0);
  tl.tween(concrete, 1, { at: voice.on(2, 'concrete') - 0.3, dur: 1.4, ease: ease.move });
  const toyL = tl.channel('toyL', 0);
  tl.tween(toyL, 1, { at: voice.on(2, 'toy'), dur: 0.5, ease: ease.enter });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(2, 'twelve') - 0.1, dur: 1.4, ease: ease.move });
  const labU = tl.channel('labU', 0);
  tl.tween(labU, 1, { at: voice.on(2, 'true'), dur: 1.6, ease: ease.linear });
  const chanceL = tl.channel('chanceL', 0);
  tl.tween(chanceL, 1, { at: voice.on(2, 'chance'), dur: 0.5, ease: ease.enter });
  const hiTwo = tl.channel('hiTwo', 0);
  tl.tween(hiTwo, 1, { at: voice.on(2, 'two'), dur: 0.5, ease: ease.enter });
  const hiBest = tl.channel('hiBest', 0);
  tl.tween(hiBest, 1, { at: voice.on(2, 'eighty'), dur: 0.5, ease: ease.enter });
  const fill = tl.channel('fill', 0);
  tl.tween(fill, 1, { at: voice.on(2, 'twelve') + 0.2, dur: 1.4, ease: ease.move });
  const uniPulse = tl.channel('uniPulse', 0);
  tl.tween(uniPulse, 1, { at: voice.on(2, 'starts') - 0.1, dur: 1.0, ease: ease.linear });
  const pickL = tl.channel('pickL', 0);
  tl.tween(pickL, 1, { at: voice.on(2, 'uniform'), dur: 0.5, ease: ease.enter });
  const eachL = tl.channel('eachL', 0);
  tl.tween(eachL, 1, { at: voice.on(2, 'uniform'), dur: 0.5, ease: ease.enter });

  // line 3: one step, slowly
  const sample = tl.channel('sample', 0);
  tl.tween(sample, 1, { at: voice.on(3, 'sample') - 0.1, dur: 1.4, ease: ease.linear });
  const perStepL = tl.channel('perStepL', 0);
  tl.tween(perStepL, 1, { at: voice.on(3, 'sixteen'), dur: 0.5, ease: ease.enter });
  const verify = tl.channel('verify', 0);
  tl.tween(verify, 1, { at: voice.on(3, 'verify') - 0.1, dur: 1.0, ease: ease.linear });
  const meter = tl.channel('meter', 0);
  tl.tween(meter, 1, { at: voice.on(3, 'batch') - 0.1, dur: 0.7, ease: ease.move });
  const up = tl.channel('up', 0);
  tl.tween(up, 1, { at: voice.on(3, 'gain'), dur: 0.6, ease: ease.pop });
  const down = tl.channel('down', 0);
  tl.tween(down, 1, { at: voice.on(3, 'rest'), dur: 0.6, ease: ease.pop });
  const baseL = tl.channel('baseL', 0);
  tl.tween(baseL, 1, { at: voice.on(3, 'batch-mean'), dur: 0.5, ease: ease.enter });
  const l3out = tl.channel('l3out', 0);
  tl.tween(l3out, 1, { at: voice.end(3) + 0.15, dur: 0.6, ease: ease.move });

  // line 4: run it
  const counter = tl.channel('counter', 0);
  tl.tween(counter, 1, { at: voice.on(4, 'four') - 0.1, dur: 0.5, ease: ease.enter });
  const resample = tl.channel('resample', 0);
  tl.tween(resample, 1, { at: voice.on(4, 'sample') - 0.1, dur: 1.2, ease: ease.linear });
  const reroll = tl.channel('reroll', 0);
  tl.tween(reroll, 1, { at: voice.on(4, 'test'), dur: 1.0, ease: ease.linear });
  const chart = tl.channel('chart', 0);
  tl.tween(chart, 1, { at: voice.on(4, 'green') - 0.1, dur: 0.7, ease: ease.enter });
  const startL = tl.channel('startL', 0);
  tl.tween(startL, 1, { at: voice.on(4, 'thirty') - 0.1, dur: 0.6, ease: ease.enter });

  // lines 5 and 6: 400 steps
  const step = tl.channel('step', 0);
  const tTrain = voice.on(5, 'mass');
  const tStop = voice.after(6, 'steps') - 0.2;
  tl.tween(step, STEPS, { at: tTrain, dur: tStop - tTrain, ease: ease.linear });
  const tag12 = tl.channel('tag12', 0);
  tl.tween(tag12, 1, { at: voice.on(5, 'Slowly'), dur: 0.5, ease: ease.enter });
  tl.tween(tag12, 0, { at: voice.on(5, 'then') + 0.2, dur: 0.4, ease: ease.move });
  const loopA = tl.channel('loopA', 0);
  tl.tween(loopA, 1, { at: voice.on(5, 'success') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(loopA, 0, { at: voice.end(5) + 0.4, dur: 0.5, ease: ease.move });
  const done = tl.channel('done', 0);
  tl.tween(done, 1, { at: voice.on(6, 'seventy'), dur: 0.7, ease: ease.pop });
  const tag83 = tl.channel('tag83', 0);
  tl.tween(tag83, 1, { at: voice.on(6, 'eighty'), dur: 0.6, ease: ease.enter });
  const bits = tl.channel('bits', 0);
  tl.tween(bits, 1, { at: voice.on(6, 'verifier') - 0.1, dur: 0.6, ease: ease.move });
  const bitsL = tl.channel('bitsL', 0);
  tl.tween(bitsL, 1, { at: voice.on(6, 'Pass'), dur: 0.5, ease: ease.enter });

  // line 7: nothing to flatter
  const noRM = tl.channel('noRM', 0);
  tl.tween(noRM, 1, { at: voice.on(7, 'no') - 0.1, dur: 0.5, ease: ease.enter });
  const noRMst = tl.channel('noRMst', 0);
  tl.tween(noRMst, 1, { at: voice.on(7, 'model'), dur: 0.4, ease: ease.enter });
  const nons = tl.channel('nons', 0);
  tl.tween(nons, 1, { at: voice.on(7, 'confident') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(nons, 2, { at: voice.after(7, 'nonsense') + 0.3, dur: 0.8, ease: ease.move });
  const onlyL = tl.channel('onlyL', 0);
  tl.tween(onlyL, 1, { at: voice.on(7, 'only'), dur: 0.5, ease: ease.enter });
  tl.tween(noRM, 0, { at: voice.on(7, 'only') - 0.1, dur: 0.4, ease: ease.move });
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: voice.on(7, 'earn'), dur: 1.0, ease: ease.move });
  const gateM = tl.channel('gateM', 0);
  tl.tween(gateM, 1, { at: voice.on(7, 'pass'), dur: 0.7, ease: ease.linear });
  const gateR = tl.channel('gateR', 0);
  tl.tween(gateR, 1, { at: voice.after(7, 'tests#1'), dur: 0.8, ease: ease.move });
  const meanL = tl.channel('meanL', 0);
  tl.tween(meanL, 1, { at: voice.on(7, 'As'), dur: 0.5, ease: ease.enter });
  const qm = tl.channel('qm', 0);
  tl.tween(qm, 1, { at: voice.on(7, 'mean') - 0.1, dur: 0.6, ease: ease.pop });
  const l7out = tl.channel('l7out', 0);
  tl.tween(l7out, 1, { at: voice.end(7) + 0.15, dur: 0.5, ease: ease.move });

  // line 8: the caveat, and the group waiting
  const qSwell = tl.channel('qSwell', 0);
  tl.tween(qSwell, 1, { at: voice.on(8, 'caveat') - 0.3, dur: 1.6, ease: ease.linear });
  const squeeze = tl.channel('squeeze', 0);
  tl.tween(squeeze, 1, { at: voice.on(8, 'update') - 0.1, dur: 1.2, ease: ease.move });
  const grp = tl.channel('grp', 0);
  tl.tween(grp, 1, { at: voice.on(8, 'judging') - 0.1, dur: 1.4, ease: ease.move });
  const grpL = tl.channel('grpL', 0);
  tl.tween(grpL, 1, { at: voice.on(8, 'group') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, drift, machine, names, a1, m1, r1, a2, m2, r2, rewardL, noOne, st1, st2, execP,
    cyc, redL, sparseL, dense, climb, l1out, concrete, toyL, split, labU, chanceL, hiTwo, hiBest, fill, pickL, eachL,
    uniPulse, sample, perStepL, verify, meter, up, down, baseL, l3out, counter, resample, reroll, chart, startL,
    step, tag12, loopA, done, tag83, bits, bitsL, noRM, noRMst, nons, onlyL, gate, gateM, gateR, meanL, qm, l7out,
    qSwell, squeeze, grp, grpL,
  };
}
const scene = buildScene();

/** a tile on the two lanes: u 0..1 out to the slab, then its reward rides back on `back` 0..1 */
function Lane({ u, back, r, marks }: { u: number; back: number; r: number; marks: number }) {
  if (u <= 0.01) return null;
  if (back <= 0.01) {
    const e = smooth(u);
    return <Candidate x={lerp(LANE_L + 20, LANE_R - 30, e)} y={LANE_UP} s={40} ring={(r ? 1 : -1) * clamp01(marks * 1.4 - 0.4)} opacity={back > 0 ? 1 - back : 1} />;
  }
  const e = smooth(back);
  return (
    <Txt x={lerp(LANE_R - 20, LANE_L + 30, e)} y={LANE_DN + 16} size={44} weight={800} color={r ? PASS : BAD} anchor="middle" opacity={e > 0.95 ? (1 - e) * 20 : 1}>
      {r ? '1' : '0'}
    </Txt>
  );
}

export function Render({ s }: { s: SceneState }) {
  function g<T>(c: ChannelRef<T>): T {
    return s.get(c);
  }
  const drift = g(scene.drift);
  const machine = g(scene.machine);
  const concrete = g(scene.concrete);
  const split = g(scene.split);
  const fill = g(scene.fill);
  const step = g(scene.step);
  const squeeze = g(scene.squeeze);
  const L: TubeLayout = { ...L0, h: lerp(L0.h, 200, squeeze) };
  const pi = step > 0 ? piAt(RUN, step) : HONEST.map(() => fill / 12);
  const slab = {
    x: lerp(SLAB0.x, SLAB1.x, concrete),
    y: lerp(SLAB0.y, SLAB1.y, concrete),
    w: lerp(SLAB0.w, SLAB1.w, concrete),
    h: lerp(SLAB0.h, SLAB1.h, concrete),
  };
  const block = {
    x: lerp(BLOCK0.x, (tubeX(L0, 0) + tubeX(L0, 11)) / 2, concrete),
    y: lerp(BLOCK0.y, L0.base - L0.h / 2, concrete),
    w: lerp(BLOCK0.w, 300, concrete),
    h: lerp(BLOCK0.h, L0.h, concrete),
  };
  const l1out = g(scene.l1out);
  const l3out = g(scene.l3out);
  const l7out = g(scene.l7out);

  // slab marks: whatever is being checked now
  const m1 = g(scene.m1);
  const m2 = g(scene.m2);
  const cyc = g(scene.cyc);
  const verify = g(scene.verify);
  const reroll = g(scene.reroll);
  const gateM = g(scene.gateM);
  let marks = [0, 0, 0, 0];
  let markGlow = 0;
  if (m1 > 0 && m2 <= 0) marks = [0, 1, 2, 3].map((i) => stag(m1, i, 4, 1));
  if (m2 > 0) marks = [0, 1, 2, 3].map((i) => (i === 2 ? -1 : 1) * stag(m2, i, 4, 1));
  if (cyc > 0 && cyc < 11.6) {
    const k = Math.floor((cyc + 0.8) / 0.55);
    const at = STREAM[Math.min(STREAM.length - 1, Math.max(0, k))];
    const ph = ((cyc + 0.8) / 0.55) % 1;
    marks = [0, 1, 2, 3].map((i) => (at.r ? 1 : i === 1 ? -1 : 1) * clamp01(ph * 3 - i * 0.3));
  }
  if (verify > 0 && verify < 1) marks = [0, 1, 2, 3].map((i) => (i % 2 ? -1 : 1) * stag(verify * 3 % 1, i, 4, 1));
  if (reroll > 0 && reroll < 1) marks = [0, 1, 2, 3].map((i) => (i % 2 ? -1 : 1) * stag(reroll * 3 % 1, i, 4, 1));
  if (step > 0 && step < STEPS) {
    const st = RUN[Math.floor(step)];
    marks = [0, 1, 2, 3].map((i) => (st.rs[(Math.floor(step) + i) % 16] ? 1 : -1));
  }
  if (gateM > 0) marks = [0, 1, 2, 3].map((i) => stag(gateM, i, 4, 1));
  markGlow = Math.max(bump(g(scene.execP)), 0.5 * bump(m1));

  // the block opens into tubes
  const blockO = machine * (1 - clamp01(split * 1.6));
  const tubesO = clamp01(split * 1.4);
  const labU = g(scene.labU);
  const hiTwo = g(scene.hiTwo);
  const hiBest = g(scene.hiBest);

  // the one slow step
  const sample = g(scene.sample);
  const meter = g(scene.meter);
  const up = g(scene.up);
  const down = g(scene.down);
  const resample = g(scene.resample);
  const gridO = clamp01(sample * 3) * (1 - g(scene.bits));
  const batch = step > 0 ? RUN[Math.min(STEPS, Math.floor(step))] : B0;
  const chart = g(scene.chart);
  const head = Math.min(STEPS, step);
  const headV = valAt(RUN, head, 'truth');
  const done = g(scene.done);
  const startL = g(scene.startL);
  const qSwell = g(scene.qSwell);
  const qm = g(scene.qm);
  const grp = g(scene.grp);
  const nons = g(scene.nons);
  const gate = g(scene.gate);
  const gateR = g(scene.gateR);
  const bestTop = L.base - pi[11] * L.h;

  return (
    <g>
      {/* line 0 and 1: the machine */}
      <PolicyBlock id={`${ID}-block`} x={block.x} y={block.y} w={block.w} h={block.h} opacity={blockO} wobble={drift} glow={0.4} />
      {g(scene.names) > 0.01 && (
        <g opacity={g(scene.names) * (1 - concrete)}>
          <Txt x={BLOCK0.x} y={BLOCK0.y + BLOCK0.h / 2 + 46} size={34} color={INK} anchor="middle">
            policy
          </Txt>
          <Txt x={BLOCK0.x} y={BLOCK0.y + BLOCK0.h / 2 + 78} size={24} color={SOFT} anchor="middle" weight={500}>
            the model's way of choosing
          </Txt>
          <Txt x={SLAB0.x} y={SLAB0.y + SLAB0.h / 2 + 46} size={34} color={PASS} anchor="middle" opacity={clamp01(m1 * 3)}>
            verifier
          </Txt>
          <Txt x={SLAB0.x} y={SLAB0.y + SLAB0.h / 2 + 78} size={24} color={SOFT} anchor="middle" weight={500} opacity={clamp01(m1 * 3)}>
            runs the tests
          </Txt>
        </g>
      )}
      {machine > 0.01 && concrete < 0.99 && (
        <g opacity={machine * (1 - concrete)}>
          <line x1={LANE_L} y1={LANE_UP} x2={LANE_R} y2={LANE_UP} stroke={DIM} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="4 8" />
          <line x1={LANE_L} y1={LANE_DN} x2={LANE_R} y2={LANE_DN} stroke={DIM} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="4 8" />
          <path d={`M${LANE_R},${LANE_UP} l-12,-7 l0,14 z`} fill={DIM} opacity={0.6} />
          <path d={`M${LANE_L},${LANE_DN} l12,-7 l0,14 z`} fill={DIM} opacity={0.6} />
        </g>
      )}
      <Lane u={g(scene.a1)} back={g(scene.r1)} r={1} marks={m1} />
      <Lane u={g(scene.a2)} back={g(scene.r2)} r={0} marks={m2} />
      {g(scene.rewardL) > 0.01 && (
        <Txt x={(LANE_L + LANE_R) / 2} y={LANE_DN + 62} size={26} color={SOFT} anchor="middle" weight={500} opacity={g(scene.rewardL) * (1 - clamp01(cyc * 2))}>
          reward = 1 if all tests pass, else 0
        </Txt>
      )}
      {g(scene.noOne) > 0.01 && (
        <g opacity={g(scene.noOne)}>
          <g transform="translate(570,120)" opacity={0.85}>
            <circle cx={0} cy={-14} r={12} fill={SOFT} />
            <path d="M-20,22 Q-20,2 0,2 Q20,2 20,22 Z" fill={SOFT} />
          </g>
          <Strike x1={540} y1={150} x2={600} y2={90} u={g(scene.st1)} />
          <JudgeDial id={`${ID}-nojudge`} x={730} y={118} r={32} v={0.8} />
          <Strike x1={700} y1={150} x2={760} y2={86} u={g(scene.st2)} />
          <Txt x={650} y={186} size={24} color={SOFT} anchor="middle" weight={500}>
            no human, no learned judge
          </Txt>
        </g>
      )}
      {/* the attempts cycle, with the rewards they bring back laid in a strip */}
      {cyc > 0.01 && l1out < 0.99 && (
        <g opacity={1 - l1out}>
          {STREAM.map((at, k) => {
            const t0 = k * 0.55 - 0.8;
            const u = (cyc - t0) / 1.9;
            if (u <= 0 || cyc >= 11.59) return null;
            if (u < 0.45) return <Candidate key={k} x={lerp(LANE_L + 20, LANE_R - 30, smooth(u / 0.45))} y={LANE_UP} s={36} />;
            if (u < 1)
              return (
                <Txt key={k} x={lerp(LANE_R - 20, LANE_L + 30, smooth((u - 0.45) / 0.55))} y={LANE_DN + 14} size={38} weight={800} color={at.r ? PASS : BAD} anchor="middle">
                  {at.r ? '1' : '0'}
                </Txt>
              );
            return null;
          })}
          {STREAM.map((at, k) => {
            const t0 = k * 0.55 - 0.8;
            const u = (cyc - t0) / 1.9;
            if (u < 1) return null;
            return <rect key={`s${k}`} x={LANE_L + 6 + k * 19} y={LANE_DN + 44} width={15} height={15} rx={3} fill={at.r ? PASS : BAD} opacity={0.9} />;
          })}
          {g(scene.sparseL) > 0.01 && (
            <Txt x={LANE_L + 4} y={LANE_DN + 92} size={24} color={SOFT} weight={500} opacity={g(scene.sparseL)}>
              sparse: mostly 0, but honest
            </Txt>
          )}
          {g(scene.redL) > 0.01 && (
            <rect x={LANE_L - 2} y={LANE_DN + 40} width={20 * 19 + 2} height={23} rx={5} fill="none" stroke={BAD} strokeOpacity={0.6 * g(scene.redL)} strokeWidth={1.5} />
          )}
          {g(scene.dense) > 0.01 && (
            <g opacity={g(scene.dense) * 0.75}>
              <JudgeDial id={`${ID}-dense`} x={480} y={110} r={30} v={0.7 + Math.sin(drift * 6) * 0.06} grey={0.7} />
              {Array.from({ length: 30 }, (_, k) => (
                <rect key={k} x={526 + k * 9} y={126 - (14 + 12 * Math.sin(k * 1.3 + drift * 3))} width={5} height={14 + 12 * Math.sin(k * 1.3 + drift * 3)} fill="#b0a58f" rx={2} />
              ))}
              <Txt x={452} y={176} size={24} color="#cdbf9f" weight={500}>
                dense: frequent, but can be flattered
              </Txt>
            </g>
          )}
          {g(scene.climb) > 0.01 && (
            <g opacity={g(scene.climb)}>
              <path d="M160,92 Q210,92 240,72 T300,52" fill="none" stroke={DIM} strokeWidth={3} />
              <circle cx={190} cy={86} r={7} fill={PASS} />
              <Txt x={312} y={80} size={26} color={INK}>
                can a gradient climb on it?
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* the slab */}
      <TestSlab id={`${ID}-slab`} x={slab.x} y={slab.y} w={slab.w} h={slab.h} marks={marks} opacity={machine} glow={markGlow} />
      {qm > 0.01 && (
        <Txt
          x={slab.x + slab.w / 2 - 6 + 0 * qSwell}
          y={slab.y - slab.h / 2 + 10}
          size={lerp(40, 40, qm) * (1 + 0.8 * bump(qSwell))}
          weight={800}
          color={JUDGE_LIT}
          anchor="middle"
          opacity={qm}
        >
          ?
        </Txt>
      )}

      {/* the tubes */}
      {split > 0.01 &&
        split < 0.99 &&
        HONEST.map((_, i) => {
          const e = smooth(split);
          const x0 = block.x - block.w / 2 + (i + 0.5) * (block.w / 12);
          const x = lerp(x0, tubeX(L0, i), e);
          const w = lerp(block.w / 12, L0.w, e);
          return <rect key={i} x={x - w / 2} y={L0.base - L0.h} width={w} height={L0.h} rx={6} fill="none" stroke="#dbeafe" strokeOpacity={0.35 * (1 - e)} strokeWidth={1.5} />;
        })}
      <PolicyTubes
        id={`${ID}-tubes`}
        L={{ ...L, x0: lerp(block.x, L.x0, smooth(split)), dx: lerp(0, L.dx, smooth(split)) }}
        pi={pi}
        opacity={tubesO}
        color={(i) => (i === 11 && step > 0 ? '#2a86d6' : POLICY)}
        wobble={drift + bump(g(scene.uniPulse)) * 1.5}
      />
      {g(scene.uniPulse) > 0.01 && g(scene.uniPulse) < 0.99 &&
        HONEST.map((_, i) => (
          <rect key={i} x={tubeX(L0, i) - L0.w / 2 - 3} y={L0.base - L0.h / 12 - 3} width={L0.w + 6} height={L0.h / 12 + 6} rx={5} fill="none" stroke={INK} strokeWidth={2} opacity={bump(g(scene.uniPulse))} />
        ))}
      {labU > 0.01 && (
        <Txt x={tubeX(L0, 0)} y={L0.base + 34} size={22} color={SOFT} anchor="middle">
          {HONEST.map((p, i) => {
            const u = stag(labU, i, 12, 3);
            const hi = (i === 0 && hiTwo > 0) || (i === 11 && hiBest > 0);
            return (
              <tspan key={i} x={tubeX(L0, i)} fontSize={hi ? 24 : 22} fontWeight={hi ? 800 : 600} fill={i === 11 ? PASS : hi ? INK : SOFT} fillOpacity={u} strokeOpacity={u}>
                {u > 0.01 ? `${Math.round(p * 100 * u)}%` : ''}
              </tspan>
            );
          })}
        </Txt>
      )}
      {g(scene.chanceL) > 0.01 && (
        <Txt x={tubeX(L0, 11) + 34} y={L0.base + 34} size={22} color={SOFT} weight={500} opacity={g(scene.chanceL) * (1 - clamp01(sample * 2))}>
          ← true chance it passes
        </Txt>
      )}
      {g(scene.toyL) > 0.01 && (
        <Txt x={80} y={70} size={24} color={SOFT} weight={500} opacity={g(scene.toyL)}>
          a toy: made-up numbers
        </Txt>
      )}
      {g(scene.pickL) > 0.01 && (
        <Txt x={80} y={102} size={24} color={POLICY_LABEL} weight={600} opacity={g(scene.pickL)}>
          liquid = chance it is picked
        </Txt>
      )}
      {g(scene.eachL) > 0.01 && (
        <Txt x={(tubeX(L0, 0) + tubeX(L0, 11)) / 2} y={L0.base - L0.h / 12 - 70} size={30} color={INK} anchor="middle" opacity={g(scene.eachL) * (1 - meter)}>
          8.3% each: no idea
        </Txt>
      )}

      {/* line 3: sixteen attempts, a baseline, nudges */}
      {g(scene.perStepL) > 0.01 && (
        <Txt x={870} y={58} size={24} color={SOFT} weight={500} opacity={g(scene.perStepL) * (1 - g(scene.counter))}>
          16 attempts per step
        </Txt>
      )}
      {sample > 0.01 && gridO > 0.01 &&
        batch.acts.map((a, k) => {
          const u = step > 0 ? 1 : stag(sample, k, 16, 4);
          const u2 = step > 0 ? 1 : resample > 0 && resample < 1 ? stag(resample, k, 16, 4) : 1;
          if (u <= 0.01) return null;
          const fromX = tubeX(L0, a);
          const fromY = L0.base - pi[a] * L0.h;
          const e = smooth(u < 1 ? u : u2);
          const x = lerp(fromX, gx(k), e);
          const y = lerp(fromY, gy(k), e) - Math.sin(Math.PI * e) * 40;
          const v = step > 0 ? 1 : verify > 0 ? stag(verify, k, 16, 4) : 0;
          const ringOn = u2 < 1 ? 0 : v;
          return <Candidate key={k} x={x} y={y} s={20} ring={(batch.rs[k] ? 1 : -1) * ringOn} opacity={gridO} color={CAND} />;
        })}
      {meter > 0.01 && (
        <g opacity={meter * (1 - l3out)}>
          <rect x={METER.x - 8} y={METER.y1} width={16} height={METER.y0 - METER.y1} rx={4} fill="none" stroke={DIM} strokeWidth={1.5} />
          <rect x={METER.x - 8} y={lerp(METER.y0, METER.y0 - (BASE0 / 16) * (METER.y0 - METER.y1), meter)} width={16} height={(BASE0 / 16) * (METER.y0 - METER.y1) * meter} rx={4} fill={PASS} />
          <line x1={METER.x - 16} x2={METER.x + 16} y1={METER.y0 - (BASE0 / 16) * (METER.y0 - METER.y1)} y2={METER.y0 - (BASE0 / 16) * (METER.y0 - METER.y1)} stroke={INK} strokeWidth={2.5} strokeDasharray="4 3" />
          <Txt x={870} y={256} size={24} color={INK} weight={500}>
            {`batch average: ${BASE0} of 16 passed`}
          </Txt>
        </g>
      )}
      {(up > 0.01 || down > 0.01) &&
        GRAD0.map((gr, j) => {
          if (Math.abs(gr) < 0.05) return null;
          const isUp = gr > 0;
          const u = isUp ? up : down;
          if (u <= 0.01) return null;
          const y = L0.base - L0.h / 12 - 10;
          return (
            <path
              key={j}
              d={isUp ? `M${tubeX(L0, j)},${y - 16} l11,16 l-22,0 z` : `M${tubeX(L0, j)},${y} l11,-16 l-22,0 z`}
              fill={isUp ? PASS : BAD}
              opacity={u * (1 - l3out)}
              transform={`translate(0,${(1 - u) * 8})`}
            />
          );
        })}
      {up > 0.01 && (
        <g opacity={1 - l3out}>
          <Txt x={870} y={296} size={24} color={PASS} opacity={up}>
            ▲ beat the average: goes up
          </Txt>
          <Txt x={870} y={330} size={24} color={BAD} opacity={down}>
            ▼ fell short: goes down
          </Txt>
        </g>
      )}
      {g(scene.baseL) > 0.01 && (
        <Txt x={METER.x} y={METER.y0 + 26} size={22} color={INK} anchor="middle" opacity={g(scene.baseL) * (1 - l3out)}>
          baseline
        </Txt>
      )}

      {/* line 4 on: the run */}
      {g(scene.counter) > 0.01 && (
        <Txt x={870} y={58} size={26} color={INK} opacity={g(scene.counter)}>
          {step >= STEPS ? `${STEPS} steps` : `step ${Math.round(head)} of ${STEPS}`}
        </Txt>
      )}
      {chart > 0.01 && (
        <g opacity={chart}>
          <line x1={CX0} y1={cyv(0)} x2={CX1} y2={cyv(0)} stroke={DIM} strokeWidth={2} />
          <line x1={CX0} y1={cyv(0.85)} x2={CX1} y2={cyv(0.85)} stroke={DIM} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="5 6" />
          <Txt x={CX1} y={cyv(0) + 28} size={20} color={DIM} anchor="end" weight={500} opacity={1 - clamp01(step - STEPS + 1)}>
            training steps →
          </Txt>
          <path d={curvePath(head)} fill="none" stroke={PASS} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={cxs(head)} cy={cyv(headV)} r={7} fill={PASS} />
          <Txt x={1025} y={262} size={24} color={SOFT} anchor="end" weight={500}>
            pass rate
          </Txt>
          {startL > 0.01 && (
            <Txt x={CX1} y={268} size={56} weight={800} color={PASS} anchor="end" opacity={startL}>
              {`${(headV * 100).toFixed(1)}%`}
            </Txt>
          )}
          {startL > 0.01 && step <= 0 && (
            <Txt x={CX1} y={300} size={22} color={SOFT} anchor="end" weight={500} opacity={startL}>
              = (2 + 5 + … + 85) ÷ 12
            </Txt>
          )}
          {step > 0 && (
            <Txt x={CX0 + 4} y={cyv(START) - 18} size={26} color={PASS} opacity={clamp01(step / 20) * 0.75}>
              {`${(START * 100).toFixed(1)}%`}
            </Txt>
          )}
          {done > 0.01 && <circle cx={cxs(STEPS)} cy={cyv(FINAL)} r={8 + 10 * done} fill="none" stroke={PASS} strokeWidth={2.5} opacity={done} />}
        </g>
      )}
      {g(scene.tag12) > 0.01 && (
        <Txt x={tubeX(L0, 11) + 22} y={bestTop - 14} size={24} color={INK} anchor="end" opacity={g(scene.tag12)}>
          best: picked 1 in 12 at the start
        </Txt>
      )}
      {g(scene.loopA) > 0.01 && (
        <g opacity={clamp01(g(scene.loopA) * 2)}>
          <path d={`M${tubeX(L0, 11)},${bestTop - 10} Q ${tubeX(L0, 11) + 40},${60} ${gx(0) - 14},${gy(1)}`} fill="none" stroke={PASS} strokeWidth={3} pathLength={1} strokeDasharray={`${g(scene.loopA)} 1`} />
          <Txt x={tubeX(L0, 11) - 10} y={bestTop - 18} size={24} color={PASS} anchor="end" opacity={clamp01(g(scene.loopA) * 2 - 1)}>
            more picks, more passes, more picks
          </Txt>
        </g>
      )}
      {g(scene.tag83) > 0.01 && (
        <g opacity={g(scene.tag83)}>
          <Txt x={tubeX(L0, 11)} y={bestTop - 14} size={34} weight={800} color={INK} anchor="middle">
            {`${Math.round(FINAL_BEST * 100)}%`}
          </Txt>
        </g>
      )}
      {g(scene.bits) > 0.01 && (
        <g opacity={g(scene.bits) * (1 - l7out * 0)}>
          <Txt x={930} y={168} size={72} weight={800} color={PASS} anchor="middle">
            1
          </Txt>
          <Txt x={1000} y={168} size={72} weight={800} color={BAD} anchor="middle">
            0
          </Txt>
          <Txt x={965} y={202} size={22} color={SOFT} anchor="middle" weight={500} opacity={g(scene.bitsL)}>
            only reward
          </Txt>
        </g>
      )}

      {/* line 7 */}
      {g(scene.noRM) > 0.01 && (
        <g opacity={g(scene.noRM)}>
          <JudgeDial id={`${ID}-norm`} x={250} y={240} r={44} v={0.85} grey={0.3} />
          <Strike x1={200} y1={286} x2={300} y2={194} u={g(scene.noRMst)} />
          <Txt x={316} y={252} size={34} color={JUDGE_LIT}>
            no reward model
          </Txt>
        </g>
      )}
      {nons > 0.01 && nons < 1.99 && (() => {
        const u = Math.min(1, nons);
        const e = smooth(u);
        const x = lerp(250, slab.x - slab.w / 2 - 26, e);
        const y = lerp(240, slab.y, e) - Math.sin(Math.PI * e) * 60;
        const fall = nons > 1 ? nons - 1 : 0;
        return <Candidate x={x - fall * 40} y={y + fall * 120} s={40} color={BAD} ring={-clamp01(u * 3 - 2)} opacity={1 - fall} />;
      })()}
      {g(scene.onlyL) > 0.01 && (
        <Txt x={420} y={240} size={34} color={INK} anchor="middle" opacity={g(scene.onlyL) * (1 - l7out)}>
          only way to earn reward: pass the tests
        </Txt>
      )}
      {gate > 0.01 && gateR < 0.99 && (() => {
        const e = smooth(gate);
        const x = lerp(tubeX(L0, 11), slab.x - slab.w / 2 - 26, e);
        const y = lerp(bestTop, slab.y, e) - Math.sin(Math.PI * e) * 60;
        return <Candidate x={x} y={y} s={40} ring={clamp01(g(scene.gateM) * 2 - 1)} opacity={1 - gateR} />;
      })()}
      {gateR > 0.01 && gateR < 0.99 && (
        <Txt x={slab.x - slab.w / 2 - 30} y={slab.y + 30 + 60 * smooth(gateR)} size={44} weight={800} color={PASS} anchor="middle" opacity={bump(gateR)}>
          1
        </Txt>
      )}
      {g(scene.meanL) > 0.01 && (
        <Txt x={420} y={292} size={30} color={JUDGE_LIT} anchor="middle" opacity={g(scene.meanL) * (1 - l7out)}>
          …as long as the tests mean what we think
        </Txt>
      )}

      {/* line 8: the group, waiting */}
      {grp > 0.01 &&
        Array.from({ length: 8 }, (_, k) => {
          const u = stag(grp, k, 8, 4);
          const x = 175 + k * 62;
          return <Candidate key={k} x={x} y={lerp(140, 192, smooth(u))} s={40} opacity={u} />;
        })}
      {g(scene.grpL) > 0.01 && (
        <g opacity={g(scene.grpL)}>
          <path d={`M150,224 l0,8 L${175 + 7 * 62 + 25},232 l0,-8`} fill="none" stroke={INK} strokeWidth={2.5} />
          <Txt x={150} y={150} size={26} color={INK}>
            next: judge each attempt against its own group
          </Txt>
        </g>
      )}
    </g>
  );
}
const POLICY_LABEL = '#8fc4f2';
export const vizScene = () => scene;

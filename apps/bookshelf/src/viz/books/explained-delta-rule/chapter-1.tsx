// The Delta Rule, chapter 1: one 16 × 16 memory grid takes outer-product stamps, reads one back at 0.97, and crowds to 0.78.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  DIM,
  INK,
  KEY,
  MemoryGrid,
  PURPLE,
  PURPLE_LIT,
  RecallChip,
  RIGHT,
  SOFT,
  TROUBLE,
  Tag,
  Txt,
  VAL,
  VecBar,
  bump,
  clamp01,
  cosine,
  hash,
  lerp,
  mix,
  outer,
  readOut,
  stag,
  unitVec,
  zeros,
} from './cast';
import type { Mat, Vec } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);

// ── the real run: d = 16, twelve random unit pairs, S ← S + k vᵀ (seed 20260710) ──
const D = 16;
const NP = 12;
const rand = mulberry32(20260710);
const KEYS: Vec[] = Array.from({ length: NP }, () => unitVec(rand, D));
const VALS: Vec[] = Array.from({ length: NP }, () => unitVec(rand, D));
const STATES: Mat[] = (() => {
  const out: Mat[] = [zeros(D)];
  let S = zeros(D);
  for (let t = 0; t < NP; t++) {
    S = S.map((r, i) => r.map((x, j) => x + KEYS[t][i] * VALS[t][j]));
    out.push(S);
  }
  return out;
})();
/** average recall over every pair stored so far, after n = 1..12 writes */
const AVG: number[] = Array.from({ length: NP }, (_, t) => {
  let s = 0;
  for (let q = 0; q <= t; q++) s += cosine(readOut(STATES[t + 1], KEYS[q]), VALS[q]);
  return s / (t + 1);
});
const READ1 = readOut(STATES[3], KEYS[0]);
const PAIR1_AFTER_3 = cosine(READ1, VALS[0]); // 0.97
// the blind write of line 6: the first key again, with a new value
const VNEW = unitVec(mulberry32(777), D);
const S13 = STATES[NP].map((r, i) => r.map((x, j) => x + KEYS[0][i] * VNEW[j]));
const HOLD13 = readOut(STATES[NP], KEYS[0]);
const STAMP13 = outer(KEYS[0], VNEW);
const IMPRINT1 = (() => {
  const o = outer(KEYS[0], VALS[0]);
  const m = Math.max(...o.flat().map(Math.abs));
  return o.map((r) => r.map((x) => Math.abs(x) / m));
})();
// line 1: what a token's write looks like, flickering (an example)
const flickRand = mulberry32(31);
const FLICK: Mat[] = Array.from({ length: 4 }, () => outer(unitVec(flickRand, D), unitVec(flickRand, D)).map((r) => r.map((x) => x * 2.2)));
// slow weights: a frozen 6 × 6 pattern
const SLOW: Mat = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => (hash(i, j, 3) - 0.5) * 0.5));
const SLOW2: Mat = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => (hash(i, j, 9) - 0.5) * 0.5));

const HEAT = 0.3;
const P = 24; // cell pitch at full size
const HOME = { x: 360, y: 110, k: 1 };
const SIDE = { x: 70, y: 160, k: 0.72 };
const CX = 900; // right column centre

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 70, { at: 0, dur: T, ease: ease.linear });

  // grid
  const build = tl.channel('build', 0);
  tl.tween(build, 1, { at: 0.05, dur: 2.1, ease: ease.linear });
  const pos = tl.channel('pos', HOME);
  const writes = tl.channel('writes', 0);
  const sheets = tl.channel('sheets', 0);
  const lean = tl.channel('lean', 0);
  const pulse = tl.channel('pulse', 0);
  const sweep = tl.channel('sweep', -0.3);
  const flick = tl.channel('flick', 0); // 0..4, which token
  const flickOn = tl.channel('flickOn', 0);

  // line 0
  const tagIn = tl.channel('tagIn', 0);
  const tagSink = tl.channel('tagSink', 0);
  const count = tl.channel('count', 0);
  const sizeOn = tl.channel('sizeOn', 0);
  const memOn = tl.channel('memOn', 0);
  tl.tween(tagIn, 1, { at: voice.on(0, 'delta') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(tagSink, 1, { at: voice.on(0, 'lives'), dur: 0.8, ease: ease.move });
  tl.tween(pulse, 1, { at: voice.on(0, 'lives') + 0.7, dur: 0.2, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(0, 'lives') + 0.9, dur: 0.8, ease: ease.enter });
  tl.tween(sweep, 1.3, { at: voice.on(0, 'matrix'), dur: 1.6, ease: ease.linear });
  tl.tween(sizeOn, 1, { at: voice.on(0, 'matrix'), dur: 0.4, ease: ease.enter });
  tl.tween(count, 256, { at: voice.on(0, 'matrix'), dur: 1.3, ease: ease.linear });
  tl.tween(memOn, 1, { at: voice.on(0, 'used') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sizeOn, 0, { at: voice.at(1) + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(memOn, 0, { at: voice.on(1, 'fast') - 0.4, dur: 0.4, ease: ease.enter });

  // line 1
  const nameOn = tl.channel('nameOn', 0);
  const slowOn = tl.channel('slowOn', 0);
  const slowDrift = tl.channel('slowDrift', 0);
  tl.tween(slowDrift, 1, { at: voice.on(1, 'slow'), dur: voice.on(1, 'memory') - voice.on(1, 'slow'), ease: ease.linear });
  const tokOn = tl.channel('tokOn', 0);
  const mawOn = tl.channel('mawOn', 0);
  tl.tween(nameOn, 1, { at: voice.on(1, 'fast'), dur: 0.5, ease: ease.enter });
  tl.tween(slowOn, 1, { at: voice.on(1, 'slow'), dur: 0.6, ease: ease.enter });
  tl.tween(tokOn, 1, { at: voice.on(1, 'changes'), dur: 0.4, ease: ease.enter });
  tl.tween(flickOn, 1, { at: voice.on(1, 'changes'), dur: 0.2, ease: ease.enter });
  const ticks = [voice.on(1, 'changes'), voice.on(1, 'every'), voice.on(1, 'single'), voice.on(1, 'token')];
  ticks.forEach((t0, i) => tl.tween(flick, i + 1, { at: t0, dur: 0.18, ease: ease.move }));
  tl.tween(slowOn, 0, { at: voice.on(1, 'memory') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(mawOn, 1, { at: voice.on(1, 'memory'), dur: 0.5, ease: ease.enter });
  tl.tween(flickOn, 0, { at: voice.end(1) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tokOn, 0, { at: voice.end(1) + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(mawOn, 0, { at: voice.at(2) + 0.6, dur: 0.5, ease: ease.enter });

  // line 2: three writes
  const keyVec = tl.channel<Vec>('keyVec', KEYS[0]);
  const valVec = tl.channel<Vec>('valVec', VALS[0]);
  const keyOn = tl.channel('keyOn', 0);
  const valOn = tl.channel('valOn', 0);
  const exOn = tl.channel('exOn', 0);
  const kxvOn = tl.channel('kxvOn', 0);
  const cntOn = tl.channel('cntOn', 0);
  tl.tween(keyOn, 1, { at: voice.on(2, 'key') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(exOn, 1, { at: voice.on(2, 'key'), dur: 0.5, ease: ease.enter });
  tl.tween(valOn, 1, { at: voice.on(2, 'value') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(writes, 1, { at: voice.on(2, 'outer'), dur: 1.4, ease: ease.linear });
  tl.tween(kxvOn, 1, { at: voice.on(2, 'outer'), dur: 0.5, ease: ease.enter });
  tl.tween(sheets, 1, { at: voice.on(2, 'rank'), dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(2, 'rank'), dur: 0.2, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(2, 'rank') + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(cntOn, 1, { at: voice.on(2, 'one#1') - 0.1, dur: 0.4, ease: ease.enter });
  const w2 = voice.on(2, 'three');
  const w3 = w2 + 0.95;
  tl.tween(keyVec, KEYS[1], { at: w2 - 0.15, dur: 0.35, ease: ease.move });
  tl.tween(valVec, VALS[1], { at: w2 - 0.15, dur: 0.35, ease: ease.move });
  tl.tween(writes, 2, { at: w2, dur: 0.8, ease: ease.linear });
  tl.tween(sheets, 2, { at: w2 + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(keyVec, KEYS[2], { at: w3 - 0.15, dur: 0.35, ease: ease.move });
  tl.tween(valVec, VALS[2], { at: w3 - 0.15, dur: 0.35, ease: ease.move });
  tl.tween(writes, 3, { at: w3, dur: 0.8, ease: ease.linear });
  tl.tween(sheets, 3, { at: w3 + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(kxvOn, 0, { at: voice.at(3) + 0.2, dur: 0.5, ease: ease.enter });

  // line 3: read pair 1 back
  const ghostVec = tl.channel<Vec>('ghostVec', VALS[0]);
  const ghostOn = tl.channel('ghostOn', 0);
  const scan = tl.channel('scan', 0);
  const readOn = tl.channel('readOn', 0);
  const imprint = tl.channel('imprint', 0);
  const chipOn = tl.channel('chipOn', 0);
  const chipVal = tl.channel('chipVal', 0);
  const recall = voice.on(3, 'recall');
  tl.tween(valOn, 0, { at: recall, dur: 0.4, ease: ease.enter });
  tl.tween(keyVec, KEYS[0], { at: recall, dur: 0.7, ease: ease.move });
  tl.tween(ghostOn, 1, { at: recall + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(readOn, 1, { at: voice.on(3, 'multiply'), dur: 0.2, ease: ease.enter });
  tl.tween(scan, 1, { at: voice.on(3, 'multiply'), dur: 2.0, ease: ease.linear });
  tl.tween(imprint, 1, { at: voice.on(3, 'finds') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(imprint, 0, { at: voice.on(3, 'value') + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(chipOn, 1, { at: voice.on(3, 'cosine'), dur: 0.5, ease: ease.enter });
  tl.tween(chipVal, PAIR1_AFTER_3, { at: voice.on(3, 'cosine') + 0.2, dur: voice.on(3, 'nine') + 0.25 - voice.on(3, 'cosine') - 0.2, ease: ease.enter });

  // line 4: nine more pairs, same 256 cells
  const trace = tl.channel('trace', 0);
  const shareOn = tl.channel('shareOn', 0);
  const noteOn = tl.channel('noteOn', 0);
  tl.tween(noteOn, 1, { at: voice.on(3, 'cosine'), dur: 0.5, ease: ease.enter });
  tl.tween(noteOn, 0, { at: voice.on(4, 'same') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(readOn, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(ghostOn, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(trace, 1, { at: voice.on(4, 'same'), dur: 1.4, ease: ease.draw });
  tl.tween(shareOn, 1, { at: voice.on(4, 'sixteen#1'), dur: 0.5, ease: ease.enter });
  const nine = voice.on(4, 'nine');
  const step = (voice.end(4) - nine) / 9;
  for (let q = 3; q < NP; q++) {
    const t0 = nine + (q - 3) * step;
    tl.tween(keyVec, KEYS[q], { at: t0 - 0.1, dur: 0.2, ease: ease.move });
    tl.tween(valVec, VALS[q], { at: t0 - 0.1, dur: 0.2, ease: ease.move });
    tl.tween(writes, q + 1, { at: t0, dur: step * 0.95, ease: ease.linear });
    tl.tween(sheets, q + 1, { at: t0 + step * 0.5, dur: step * 0.5, ease: ease.enter });
  }
  tl.tween(valOn, 1, { at: nine - 0.2, dur: 0.3, ease: ease.enter });
  tl.tween(keyOn, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(valOn, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.enter });

  // line 5: average recall, measured
  const avgOn = tl.channel('avgOn', 0);
  const cursor = tl.channel('cursor', 1);
  const plotOn = tl.channel('plotOn', 0);
  const delOn = tl.channel('delOn', 0);
  tl.tween(chipOn, 0, { at: voice.on(4, 'keep') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(shareOn, 0, { at: voice.on(5, 'measured') - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(avgOn, 1, { at: voice.on(5, 'measured'), dur: 0.5, ease: ease.enter });
  tl.tween(plotOn, 1, { at: voice.on(5, 'measured'), dur: 0.6, ease: ease.enter });
  tl.tween(cursor, NP, { at: voice.on(5, 'drifts'), dur: voice.on(5, 'eight') + 0.3 - voice.on(5, 'drifts'), ease: ease.move });
  tl.tween(delOn, 1, { at: voice.on(5, 'nothing'), dur: 0.5, ease: ease.enter });
  tl.tween(lean, 1, { at: voice.on(5, 'lean'), dur: 0.9, ease: ease.move });

  // line 6: the blind write
  const k13On = tl.channel('k13On', 0);
  const hover = tl.channel('hover', 0);
  const drop = tl.channel('drop', 0);
  const crossOn = tl.channel('crossOn', 0);
  const addOn = tl.channel('addOn', 0);
  tl.tween(plotOn, 0, { at: voice.at(6) + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(delOn, 0, { at: voice.at(6) + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(cntOn, 0, { at: voice.at(6) + 0.6, dur: 0.5, ease: ease.enter });
  tl.set(keyVec, KEYS[0], voice.at(6));
  tl.set(valVec, VNEW, voice.at(6));
  tl.set(ghostVec, HOLD13, voice.at(6));
  tl.tween(keyOn, 1, { at: voice.on(6, 'naive'), dur: 0.6, ease: ease.enter });
  tl.tween(valOn, 1, { at: voice.on(6, 'write'), dur: 0.6, ease: ease.enter });
  tl.tween(hover, 1, { at: voice.on(6, 'write'), dur: 0.8, ease: ease.enter });
  tl.tween(ghostOn, 1, { at: voice.on(6, 'checks') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(crossOn, 1, { at: voice.on(6, 'already'), dur: 0.5, ease: ease.pop });
  tl.tween(drop, 1, { at: voice.on(6, 'adds') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(sheets, 13, { at: voice.on(6, 'adds') + 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(6, 'adds') + 0.35, dur: 0.15, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(6, 'adds') + 0.5, dur: 0.8, ease: ease.enter });
  tl.tween(addOn, 1, { at: voice.on(6, 'adds'), dur: 0.5, ease: ease.enter });
  tl.tween(k13On, 1, { at: voice.on(6, 'opinion') - 0.3, dur: 0.3, ease: ease.enter });

  // line 7: the question
  const qOn = tl.channel('qOn', 0);
  const fixOn = tl.channel('fixOn', 0);
  const spin = tl.channel('spin', 0);
  const l7 = voice.at(7);
  for (const ch of [avgOn, keyOn, valOn, ghostOn, crossOn, addOn, hover]) tl.tween(ch, 0, { at: l7 - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(pos, SIDE, { at: l7, dur: 1.2, ease: ease.move });
  tl.tween(fixOn, 1, { at: voice.on(7, 'error'), dur: 0.5, ease: ease.enter });
  tl.tween(fixOn, 2, { at: voice.on(7, 'decay'), dur: 0.5, ease: ease.enter });
  tl.tween(fixOn, 3, { at: voice.on(7, 'rotation'), dur: 0.5, ease: ease.enter });
  tl.tween(spin, 1, { at: voice.on(7, 'rotation'), dur: voice.end(7) + 2 - voice.on(7, 'rotation'), ease: ease.linear });
  tl.tween(qOn, 1, { at: voice.on(7, 'how') - 0.1, dur: 0.8, ease: ease.enter });
  const l8 = voice.at(8);
  tl.tween(qOn, 0, { at: l8 + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(fixOn, 4, { at: l8 + 0.3, dur: 0.5, ease: ease.enter });

  // line 8: capacity
  const brace = tl.channel('brace', 0);
  const slots = tl.channel('slots', 0);
  const capOn = tl.channel('capOn', 0);
  const orthoOn = tl.channel('orthoOn', 0);
  const errOn = tl.channel('errOn', 0);
  tl.tween(pos, HOME, { at: l8 + 0.4, dur: 1.2, ease: ease.move });
  tl.tween(brace, 1, { at: voice.on(8, 'grid') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(capOn, 1, { at: voice.on(8, 'most'), dur: 0.5, ease: ease.enter });
  tl.tween(slots, 1, { at: voice.on(8, 'most'), dur: voice.after(8, 'memories') - voice.on(8, 'most'), ease: ease.linear });
  tl.tween(orthoOn, 1, { at: voice.on(8, 'right') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(errOn, 1, { at: voice.on(8, 'past'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, build, slowDrift, pos, writes, sheets, lean, pulse, sweep, flick, flickOn,
    tagIn, tagSink, count, sizeOn, memOn, nameOn, slowOn, tokOn, mawOn,
    keyVec, valVec, keyOn, valOn, exOn, kxvOn, cntOn,
    ghostVec, ghostOn, scan, readOn, imprint, chipOn, chipVal,
    trace, shareOn, noteOn, avgOn, cursor, plotOn, delOn,
    k13On, hover, drop, crossOn, addOn, qOn, fixOn, spin,
    brace, slots, capOn, orthoOn, errOn,
  };
}
const scene = buildScene();

/** the grid's values: the real snapshots, each new stamp wiping in from the corner where key and value meet */
function gridValues(w: number, flick: number, flickOn: number, drop: number): Mat {
  const q = Math.min(NP, Math.floor(w));
  const f = w - q;
  const A = STATES[q];
  let out: Mat;
  if (q >= NP || f <= 0) out = A;
  else {
    const B = STATES[q + 1];
    out = A.map((r, i) =>
      r.map((x, j) => {
        const u = clamp01(f * 1.7 - ((i + j) / 30) * 0.7);
        return x + (B[i][j] - x) * u;
      }),
    );
  }
  if (flickOn > 0.001) {
    const k = Math.max(0, Math.min(3, Math.round(flick) - 1));
    const F = FLICK[k];
    const env = flickOn * (flick < 0.5 ? 0 : 1);
    out = out.map((r, i) => r.map((x, j) => x + F[i][j] * env));
  }
  if (drop > 0) out = out.map((r, i) => r.map((x, j) => lerp(x, S13[i][j], clamp01(drop * 1.5 - 0.5))));
  return out;
}

const fmt2 = (v: number) => v.toFixed(2);

export function Render({ s }: { s: SceneState }) {
  const g = (ch: Parameters<typeof s.get>[0]) => s.get(ch) as number;
  const life = s.get(scene.life);
  const pos = s.get(scene.pos);
  const pitch = P * pos.k;
  const sideU = clamp01((HOME.x - pos.x) / (HOME.x - SIDE.x));
  const gx = pos.x;
  const gy = pos.y;
  const W = pitch * D;
  const w = s.get(scene.writes);
  const drop = s.get(scene.drop);
  const values = gridValues(w, s.get(scene.flick), s.get(scene.flickOn), drop);

  // read scan of line 3: rows add in one by one, the read bar accumulates
  const scan = s.get(scene.scan);
  const rowsDone = scan * D;
  const readPart: Vec = READ1.map((_, j) => {
    let acc = 0;
    for (let i = 0; i < D; i++) acc += clamp01(rowsDone - i) * KEYS[0][i] * STATES[3][i][j];
    return acc;
  });
  const imprint = s.get(scene.imprint);
  const glow: Mat = values.map((r, i) =>
    r.map((_, j) => {
      let v = imprint * IMPRINT1[i][j] * 0.9;
      if (scan > 0 && scan < 1) v = Math.max(v, 0.5 * Math.exp(-((rowsDone - i - 0.5) ** 2) / 1.2) * (Math.abs(KEYS[0][i]) / 0.5));
      return v;
    }),
  );

  const tagIn = s.get(scene.tagIn);
  const tagSink = s.get(scene.tagSink);
  const nodes: ReactNode[] = [];

  // ── line 0: the delta-rule tag lands on the grid and sinks into it
  if (tagIn > 0.01 && tagSink < 0.99) {
    const bob = Math.sin(life * 1.6) * 4 * (1 - tagSink);
    const sc = lerp(1, 0.2, tagSink) * lerp(0.6, 1, Math.min(1, tagIn));
    nodes.push(
      <Tag key="tag" x={gx + W / 2} y={gy + W / 2 - 10 + bob + tagSink * 10} text="the delta rule" size={40} color="#ffffff" fill={PURPLE} stroke={PURPLE_LIT} opacity={Math.min(1, tagIn) * (1 - tagSink)} scale={sc} />,
    );
  }

  // the stage
  const sheetTint = mix('#4a5368', PURPLE_LIT, g(scene.delOn));
  const k13 = g(scene.k13On);
  const hover = g(scene.hover);
  const trace = g(scene.trace);
  const pad = Math.max(6, pitch * 0.32);
  const per = (W + pad * 2) * 4;

  return (
    <g>
      <MemoryGrid
        id="explained-delta-rule-1-grid"
        x={gx}
        y={gy}
        values={values}
        heat={HEAT}
        pitch={pitch}
        life={life}
        pulse={g(scene.pulse)}
        sheets={g(scene.sheets)}
        lean={g(scene.lean) * 1.3}
        sheetTint={sheetTint}
        glow={glow}
        sweep={g(scene.sweep) > -0.2 && g(scene.sweep) < 1.25 ? g(scene.sweep) : undefined}
        build={g(scene.build)}
      />
      {trace > 0.01 && trace < 0.999 && (
        <rect x={gx - pad - 4} y={gy - pad - 4} width={W + pad * 2 + 8} height={W + pad * 2 + 8} rx={pad} fill="none" stroke={PURPLE_LIT} strokeWidth={3.5} strokeDasharray={`${per * trace} ${per}`} />
      )}
      {trace >= 0.999 && g(scene.shareOn) > 0.01 && (
        <rect x={gx - pad - 4} y={gy - pad - 4} width={W + pad * 2 + 8} height={W + pad * 2 + 8} rx={pad} fill="none" stroke={PURPLE_LIT} strokeWidth={2.5} opacity={g(scene.shareOn) * 0.8} />
      )}

      {/* the hovering blind stamp of line 6 */}
      {hover > 0.01 && drop < 0.999 && (
        <g opacity={hover * (1 - clamp01(drop * 1.4 - 0.4))}>
          <MemoryGrid
            id="explained-delta-rule-1-stamp"
            x={gx - lerp(26, 0, drop) + Math.sin(life * 1.3) * 3 * (1 - drop)}
            y={gy - lerp(26, 0, drop)}
            values={STAMP13}
            heat={HEAT * 0.55}
            pitch={pitch}
            opacity={0.8}
          />
        </g>
      )}

      {/* key and value bars */}
      <VecBar x={gx - lerp(60, 0, g(scene.keyOn))} y={gy} values={s.get(scene.keyVec)} pitch={pitch} side="left" color={KEY} scale={60} opacity={g(scene.keyOn)} />
      <VecBar x={gx} y={gy - lerp(40, 0, g(scene.valOn))} values={s.get(scene.valVec)} pitch={pitch} side="top" color={VAL} scale={60} opacity={g(scene.valOn)} />
      <VecBar x={gx} y={gy} values={s.get(scene.ghostVec)} pitch={pitch} side="top" color={VAL} scale={60} ghost opacity={g(scene.ghostOn)} />
      <VecBar x={gx} y={gy} values={readPart} pitch={pitch} side="top" color={VAL} scale={60} opacity={g(scene.readOn)} />
      <Txt x={gx - 64} y={gy + W / 2 + 10} size={30} color={KEY} anchor="end" opacity={Math.max(g(scene.keyOn), 0) * (pos.k > 0.9 ? 1 : 0)}>
        key
      </Txt>
      <Txt x={gx + W + 18} y={gy - 26} size={30} color={VAL} anchor="start" opacity={Math.max(g(scene.valOn) * (1 - g(scene.ghostOn)), 0) * (1 - hover)}>
        value
      </Txt>
      <Txt x={gx + W + 18} y={gy - 40} size={30} color={VAL} anchor="start" opacity={g(scene.valOn) * hover}>
        new value
      </Txt>
      <Txt x={gx + W + 18} y={gy - 40} size={30} color={VAL} anchor="start" opacity={g(scene.readOn)}>
        read
      </Txt>
      <Txt x={gx + W + 18} y={gy - 8} size={24} color={SOFT} weight={500} anchor="start" opacity={g(scene.ghostOn) * g(scene.readOn)}>
        stored (outline)
      </Txt>
      <Txt x={gx + W + 18} y={gy - 8} size={24} color={SOFT} weight={500} anchor="start" opacity={g(scene.ghostOn) * (1 - g(scene.readOn))}>
        {hover > 0.01 ? 'already there (outline)' : 'stored (outline)'}
      </Txt>

      {/* line 6: the crossed-out look */}
      {g(scene.crossOn) > 0.01 && (
        <g opacity={g(scene.crossOn)}>
          <line x1={gx + 40} y1={gy - 74} x2={gx + W - 40} y2={gy - 18} stroke={TROUBLE} strokeWidth={6} strokeLinecap="round" />
          <line x1={gx + 40} y1={gy - 18} x2={gx + W - 40} y2={gy - 74} stroke={TROUBLE} strokeWidth={6} strokeLinecap="round" />
          <Txt x={CX} y={430} size={34} color={TROUBLE} anchor="middle">
            never looks
          </Txt>
        </g>
      )}
      <Txt x={CX} y={484} size={34} color={INK} opacity={g(scene.addOn)}>
        write = just add
      </Txt>

      {nodes}
      <Line0 s={s} gx={gx} gy={gy} W={W} />
      <Line1 s={s} />
      <RightColumn s={s} />
      <Question s={s} />
      <Capacity s={s} gx={gx} gy={gy} W={W} pitch={pitch} />
      <Txt x={lerp(170, SIDE.x + (P * SIDE.k * D) / 2, sideU)} y={lerp(480, 540, sideU)} size={22} color={DIM} weight={500} opacity={g(scene.exOn)}>
        made-up vectors,
      </Txt>
      <Txt x={lerp(170, SIDE.x + (P * SIDE.k * D) / 2, sideU)} y={lerp(508, 568, sideU)} size={22} color={DIM} weight={500} opacity={g(scene.exOn)}>
        an example
      </Txt>
    </g>
  );
}

function Line0({ s, gx, W }: { s: SceneState; gx: number; gy: number; W: number }) {
  const sizeOn = s.get(scene.sizeOn);
  const memOn = s.get(scene.memOn);
  const n = Math.round(s.get(scene.count));
  return (
    <g>
      {sizeOn > 0.01 && (
        <g opacity={sizeOn}>
          <Txt x={CX + 60} y={330} size={120} weight={700} color={INK}>
            {String(n)}
          </Txt>
          <Txt x={CX + 60} y={384} size={30} color={SOFT} weight={500}>
            numbers · 16 × 16
          </Txt>
        </g>
      )}
      <Txt x={gx + W / 2} y={70} size={34} color={INK} opacity={memOn}>
        used as a memory
      </Txt>
    </g>
  );
}

function Line1({ s }: { s: SceneState }) {
  const slowOn = s.get(scene.slowOn);
  const tokOn = s.get(scene.tokOn);
  const mawOn = s.get(scene.mawOn);
  const tok = Math.max(1, Math.min(4, Math.round(s.get(scene.flick))));
  const life = s.get(scene.life);
  return (
    <g>
      {slowOn > 0.01 && (
        <g opacity={slowOn}>
          <MemoryGrid id="explained-delta-rule-1-slow" x={808} y={236} values={SLOW.map((r, i) => r.map((x, j) => lerp(x, SLOW2[i][j], s.get(scene.slowDrift))))} heat={0.3} pitch={18} life={0} />
          <Txt x={940} y={270} size={30} anchor="start" color={SOFT}>
            slow weights
          </Txt>
          <Txt x={940} y={306} size={24} anchor="start" color={DIM} weight={500}>
            learned in training
          </Txt>
        </g>
      )}
      {tokOn > 0.01 && (
        <g opacity={tokOn}>
          <Txt x={800} y={450} size={44} anchor="start" color={INK} weight={700}>
            {`token ${tok}`}
          </Txt>
          <Txt x={800} y={486} size={22} anchor="start" color={DIM} weight={500}>
            made-up tokens
          </Txt>
          <circle cx={1000} cy={436} r={8 + 3 * Math.sin(life * 4)} fill={PURPLE_LIT} opacity={0.8} />
        </g>
      )}
      <Txt x={800} y={300} size={44} anchor="start" color={INK} opacity={mawOn}>
        memory as weights
      </Txt>
    </g>
  );
}

function RightColumn({ s }: { s: SceneState }) {
  const g = (ch: Parameters<typeof s.get>[0]) => s.get(ch) as number;
  const nameOn = g(scene.nameOn);
  const qOn = g(scene.qOn);
  const pos = s.get(scene.pos);
  const sideU = clamp01((HOME.x - pos.x) / (HOME.x - SIDE.x));
  const w = s.get(scene.writes);
  const stored = Math.max(1, Math.min(NP, Math.ceil(w - 0.3)));
  const chipOn = g(scene.chipOn);
  const avgOn = g(scene.avgOn);
  const plotOn = g(scene.plotOn);
  const cursor = s.get(scene.cursor);
  const ci = Math.floor(cursor);
  const avgNow = ci >= NP ? AVG[NP - 1] : lerp(AVG[ci - 1], AVG[ci], cursor - ci);
  const done = clamp01((cursor - (NP - 0.6)) / 0.6);
  // plot
  const px = (n: number) => 1060 + ((n - 1) / (NP - 1)) * 150;
  const py = (v: number) => 380 - v * 150;
  const pts: string[] = [];
  for (let n = 1; n <= Math.min(NP, Math.floor(cursor)); n++) pts.push(`${px(n)},${py(AVG[n - 1])}`);
  if (cursor < NP) pts.push(`${px(cursor)},${py(avgNow)}`);
  return (
    <g>
      <Txt x={170} y={150} size={34} color={INK} opacity={nameOn * (1 - sideU) * (1 - qOn)}>
        fast weights
      </Txt>
      <Txt x={170} y={192} size={26} color={SOFT} weight={500} opacity={g(scene.cntOn)}>
        {plotOn > 0.5 && ci < NP ? `after pair ${ci} of ${NP}` : `${stored} ${stored === 1 ? 'pair' : 'pairs'} stored`}
      </Txt>
      {g(scene.kxvOn) > 0.01 && (
        <g opacity={g(scene.kxvOn)}>
          <Txt x={800} y={300} size={44} anchor="start" weight={700}>
            <tspan fill={KEY}>key</tspan>
            <tspan fill={INK}> × </tspan>
            <tspan fill={VAL}>value</tspan>
          </Txt>
          <Txt x={800} y={346} size={30} anchor="start" color={SOFT} weight={500}>
            = one stamp
          </Txt>
        </g>
      )}
      <RecallChip id="explained-delta-rule-1-c1" x={CX} y={300} label="pair 1, after 3 writes" value={fmt2(s.get(scene.chipVal))} opacity={chipOn} />
      {g(scene.noteOn) > 0.01 && (
        <g opacity={g(scene.noteOn)}>
          <Txt x={CX} y={400} size={22} color={DIM} weight={500}>
            cosine: 1 = same direction,
          </Txt>
          <Txt x={CX} y={428} size={22} color={DIM} weight={500}>
            0 = unrelated
          </Txt>
        </g>
      )}
      {g(scene.shareOn) > 0.01 && (
        <g opacity={g(scene.shareOn)}>
          <Txt x={CX} y={480} size={34} color={INK} weight={700}>
            16 × 16 = 256
          </Txt>
          <Txt x={CX} y={514} size={24} color={SOFT} weight={500}>
            shared by every pair
          </Txt>
        </g>
      )}
      <RecallChip
        id="explained-delta-rule-1-c2"
        x={CX}
        y={300}
        w={230}
        label="average recall"
        value={fmt2(avgNow)}
        valueColor={mix('#ffffff', VAL, done)}
        opacity={avgOn}
      />
      {plotOn > 0.01 && (
        <g opacity={plotOn}>
          <line x1={1050} y1={py(0)} x2={1222} y2={py(0)} stroke={DIM} strokeOpacity={0.6} />
          <line x1={1050} y1={py(1)} x2={1222} y2={py(1)} stroke={DIM} strokeOpacity={0.25} strokeDasharray="3 5" />
          <Txt x={1042} y={py(1) + 7} size={20} color={DIM} anchor="end" weight={500}>
            1
          </Txt>
          <Txt x={1042} y={py(0) + 7} size={20} color={DIM} anchor="end" weight={500}>
            0
          </Txt>
          <polyline points={pts.join(' ')} fill="none" stroke={PURPLE_LIT} strokeWidth={3.5} strokeLinejoin="round" />
          <circle cx={px(Math.min(cursor, NP))} cy={py(avgNow)} r={7} fill="#ffffff" />
          <Txt x={px(1)} y={py(0) + 30} size={20} color={DIM} weight={500}>
            pair 1
          </Txt>
          <Txt x={px(NP)} y={py(0) + 30} size={20} color={DIM} weight={500} opacity={clamp01(cursor - 2)}>
            12
          </Txt>
        </g>
      )}
      <Txt x={CX + 60} y={474} size={30} color={PURPLE_LIT} opacity={g(scene.delOn)}>
        12 stamps · nothing deleted
      </Txt>
    </g>
  );
}

function Question({ s }: { s: SceneState }) {
  const qOn = s.get(scene.qOn);
  const fix = s.get(scene.fixOn);
  const spin = s.get(scene.spin);
  const out = clamp01(fix - 3);
  const items = [
    { label: 'error correction', color: RIGHT },
    { label: 'decay', color: VAL },
    { label: 'rotation', color: PURPLE_LIT },
  ];
  return (
    <g>
      {qOn > 0.01 && (
        <g opacity={qOn}>
          <Txt x={520} y={170} size={48} anchor="start" weight={700}>
            How should a full memory
          </Txt>
          <Txt x={520} y={228} size={48} anchor="start" weight={700}>
            make room?
          </Txt>
        </g>
      )}
      {items.map((it, i) => {
        const u = clamp01(fix - i) * (1 - out);
        if (u <= 0.01) return null;
        const y = 330 + i * 78;
        const x0 = 540;
        let icon: ReactNode;
        if (i === 0) {
          icon = (
            <g>
              <rect x={x0} y={y - 26} width={36} height={30} rx={5} fill="none" stroke={it.color} strokeWidth={3} />
              <path d={`M${x0 + 8} ${y - 11} l8 8 l14 -16`} fill="none" stroke={it.color} strokeWidth={3.5} strokeLinecap="round" />
            </g>
          );
        } else if (i === 1) {
          icon = (
            <g>
              {[0, 1, 2, 3].map((b) => (
                <rect key={b} x={x0 + b * 10} y={y + 4 - 30 * Math.pow(0.72, b)} width={7} height={30 * Math.pow(0.72, b)} rx={2} fill={it.color} />
              ))}
            </g>
          );
        } else {
          const a = spin * Math.PI * 2 * 3;
          icon = (
            <g>
              <circle cx={x0 + 18} cy={y - 11} r={16} fill="none" stroke={it.color} strokeWidth={2.5} opacity={0.6} />
              <line x1={x0 + 18} y1={y - 11} x2={x0 + 18 + 15 * Math.cos(a)} y2={y - 11 + 15 * Math.sin(a)} stroke={it.color} strokeWidth={3.5} strokeLinecap="round" />
            </g>
          );
        }
        return (
          <g key={i} opacity={u} transform={`translate(${(1 - u) * 30} 0)`}>
            {icon}
            <Txt x={x0 + 60} y={y} size={36} anchor="start" color={INK}>
              {it.label}
            </Txt>
          </g>
        );
      })}
    </g>
  );
}

function Capacity({ s, gx, gy, W, pitch }: { s: SceneState; gx: number; gy: number; W: number; pitch: number }) {
  const brace = s.get(scene.brace);
  const capOn = s.get(scene.capOn);
  const slots = s.get(scene.slots);
  const ortho = s.get(scene.orthoOn);
  const err = s.get(scene.errOn);
  const life = s.get(scene.life);
  if (brace <= 0.01 && capOn <= 0.01) return null;
  const by = gy - 30;
  const half = (W / 2) * brace;
  const cx = gx + W / 2;
  const slotX = 800;
  const flash = err > 0.01 ? 0.65 + 0.35 * Math.sin(life * 9) : 0;
  return (
    <g>
      {brace > 0.01 && (
        <g>
          <path d={`M${cx - half} ${by + 12} v-12 H${cx + half} v12`} fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <Txt x={cx} y={by - 14} size={44} weight={700} opacity={clamp01(brace * 2 - 1)}>
            16
          </Txt>
        </g>
      )}
      {capOn > 0.01 && (
        <g opacity={capOn}>
          <Txt x={slotX} y={196} size={104} anchor="start" weight={700}>
            16
          </Txt>
          <Txt x={1010} y={150} size={30} anchor="start" color={SOFT}>
            exact memories
          </Txt>
          <Txt x={1010} y={188} size={30} anchor="start" color={SOFT}>
            at most
          </Txt>
          {Array.from({ length: 16 }, (_, i) => {
            const u = stag(slots, i, 16, 2);
            const r = Math.floor(i / 8);
            const c = i % 8;
            return (
              <rect key={i} x={slotX + c * 36} y={232 + r * 36} width={28} height={28} rx={6} fill={mix('#2a2f3b', KEY, u)} stroke={KEY} strokeOpacity={0.5} strokeWidth={1.5} />
            );
          })}
          {err > 0.01 && (
            <rect x={slotX + 8 * 36 + 14} y={268} width={28} height={28} rx={6} fill={TROUBLE} opacity={err * flash} />
          )}
        </g>
      )}
      {ortho > 0.01 && (
        <g opacity={clamp01(ortho * 1.5)}>
          <g transform={`translate(${slotX + 20} 400)`}>
            <line x1={0} y1={0} x2={70} y2={0} stroke={KEY} strokeWidth={5} strokeLinecap="round" />
            <line x1={0} y1={0} x2={0} y2={-70 * ortho} stroke={KEY} strokeWidth={5} strokeLinecap="round" />
            <path d="M0 -16 h16 v16" fill="none" stroke={INK} strokeWidth={2} />
          </g>
          <Txt x={slotX + 110} y={378} size={30} anchor="start" color={KEY}>
            clean recall needs
          </Txt>
          <Txt x={slotX + 110} y={412} size={30} anchor="start" color={KEY}>
            keys at right angles
          </Txt>
        </g>
      )}
      <Txt x={slotX} y={480} size={32} anchor="start" color={TROUBLE} opacity={err}>
        past that: errors
      </Txt>
      {pitch < 0 && <g />}
    </g>
  );
}

export const vizScene = () => scene;

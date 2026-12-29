// Mechanistic Interpretability, chapter 2: five feature arrows squeezed into the two-neuron disc, trained twice: two survive when dense, a pentagon when sparse.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arrow,
  DEG,
  DIM,
  FCOL,
  GRIDLINE,
  Plane,
  SOFT,
  TEAL_LIT,
  Txt,
  WRONG,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);

// ── the toy model of superposition, trained for real ──────────────────────
// Five features with importances 1.0 … 0.8, squeezed through 2 numbers and read back
// out through a ReLU. 4000 gradient steps, batch 128, same seed for both runs.
const NF = 5;
const IMP = [1, 0.95, 0.9, 0.85, 0.8];
const STEPS = 4000;
const BATCH = 128;
const SNAP_EVERY = STEPS / 10;
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);

type Vec = [number, number];
function train(density: number, seed: number): Vec[][] {
  const rand = mulberry32(seed);
  const g = gaussian(rand);
  const M = 2;
  const W: number[][] = Array.from({ length: M }, () => Array.from({ length: NF }, () => g() * 0.3));
  const bOut = new Array(NF).fill(0);
  const snaps: Vec[][] = [];
  const snap = () => snaps.push(Array.from({ length: NF }, (_, j) => [W[0][j], W[1][j]] as Vec));
  for (let step = 0; step < STEPS; step++) {
    if (step % SNAP_EVERY === 0) snap();
    const gW = Array.from({ length: M }, () => new Array(NF).fill(0));
    const gB = new Array(NF).fill(0);
    for (let s = 0; s < BATCH; s++) {
      const x = Array.from({ length: NF }, () => (rand() < density ? rand() : 0));
      const h = Array.from({ length: M }, (_, m) => dot(W[m], x));
      const pre = Array.from({ length: NF }, (_, j) => W.reduce((s2, row, m) => s2 + row[j] * h[m], 0) + bOut[j]);
      for (let j = 0; j < NF; j++) {
        const e = 2 * IMP[j] * ((pre[j] > 0 ? pre[j] : 0) - x[j]) * (pre[j] > 0 ? 1 : 0);
        gB[j] += e;
        for (let m = 0; m < M; m++) {
          gW[m][j] += e * h[m];
          for (let k = 0; k < NF; k++) gW[m][k] += e * W[m][j] * x[k];
        }
      }
    }
    for (let m = 0; m < M; m++) for (let j = 0; j < NF; j++) W[m][j] -= (0.05 / BATCH) * gW[m][j];
    for (let j = 0; j < NF; j++) bOut[j] -= (0.05 / BATCH) * gB[j];
  }
  snap();
  return snaps;
}

// The hidden layer has no preferred orientation (the model only ever uses Wᵀ W), so each run is
// shown turned (and, for the dense run, mirrored) to a tidy angle. Lengths and angles between arrows are untouched.
const angOf = (v: Vec) => Math.atan2(v[1], v[0]);
const turn = (snaps: Vec[][], phi: number, flip: boolean): Vec[][] =>
  snaps.map((S) =>
    S.map(([x, y]) => {
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const rx = c * x - s * y;
      const ry = s * x + c * y;
      return [rx, flip ? -ry : ry] as Vec;
    }),
  );

const DENSE_RAW = train(0.8, 9);
const SPARSE_RAW = train(0.05, 9);
const DENSE = (() => {
  const fin = DENSE_RAW[DENSE_RAW.length - 1];
  const phi = -angOf(fin[0]);
  const t = turn(DENSE_RAW, phi, false);
  const f2 = t[t.length - 1][1];
  return f2[1] < 0 ? turn(DENSE_RAW, phi, true) : t;
})();
const LEN = (v: Vec) => Math.hypot(v[0], v[1]);
const CRUSHED = [2, 3, 4].map((j) => LEN(DENSE[DENSE.length - 1][j]).toFixed(2)); // 0.20 0.29 0.07

// sparse: turn so that the ideal pentagon sits at 9° + 72°k (no arrow on a neuron axis)
const SPARSE_INFO = (() => {
  const fin = SPARSE_RAW[SPARSE_RAW.length - 1];
  const a = fin.map((v) => ((angOf(v) / DEG) % 360 + 360) % 360);
  const ord = [...a.keys()].sort((i, j) => a[i] - a[j]);
  let sx = 0;
  let sy = 0;
  ord.forEach((j, r) => {
    const b = (a[j] - 72 * r) * DEG;
    sx += Math.cos(b);
    sy += Math.sin(b);
  });
  const base = Math.atan2(sy, sx) / DEG;
  const phi = (9 - base) * DEG;
  const rank = new Array(NF).fill(0);
  ord.forEach((j, r) => (rank[j] = r));
  const ideal = rank.map((r) => 9 + 72 * r); // degrees
  // f1's two neighbours around the circle
  const n1 = ord[(rank[0] + 1) % NF];
  const n2 = ord[(rank[0] + NF - 1) % NF];
  return { snaps: turn(SPARSE_RAW, phi, false), ideal, n1, n2 };
})();
const SPARSE = SPARSE_INFO.snaps;
const IDEAL = SPARSE_INFO.ideal;
const NEIGH = [SPARSE_INFO.n1, SPARSE_INFO.n2];
const COS72 = Math.cos(72 * DEG).toFixed(2); // 0.31

const at = (run: Vec[][], f: number, j: number): Vec => {
  const m = Math.max(0, Math.min(run.length - 1, f));
  const i = Math.min(run.length - 2, Math.floor(m));
  const t = m - i;
  const A = run[i][j];
  const B = run[i + 1][j];
  return [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
};
const NSNAP = DENSE.length - 1;

// ── the stage ─────────────────────────────────────────────────────────────
const CX = 470;
const CY = 300;
const R = 248;
const U = 200; // px per unit of arrow length
const XL = 790; // left edge of the right-hand column
const INSET = { cx: 128, cy: 124, r: 80 };
// the example grid of 5 features × 20 inputs: one lit slot per row, f1 and f2 collide in column 13
const LIT = [13, 13, 4, 17, 8];
const COLLIDE = 13;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  const disc = tl.channel('disc', 0);
  const axes = tl.channel('axes', 0);
  const tags = tl.channel('tags', 0);
  const drop = tl.channel('drop', 0);
  const strain = tl.channel('strain', 0);
  const l0Out = tl.channel('l0Out', 0);
  const how = tl.channel('how', 0);
  const grid = tl.channel('grid', 0);
  const lit = tl.channel('lit', 0); // lit squares out of 100
  const pct5 = tl.channel('pct5', 0);
  const pctTxt = tl.channel('pctTxt', 80);
  const denseF = tl.channel('denseF', 0);
  const steps = tl.channel('steps', 0);
  const stepU = tl.channel('stepU', 0);
  const right = tl.channel('right', 0);
  const crushed = tl.channel('crushed', 0);
  const perDim = tl.channel('perDim', 0);
  const lost = tl.channel('lost', 0);
  const shrink = tl.channel('shrink', 0); // dense disc → inset
  const fresh = tl.channel('fresh', 0); // the new disc for the sparse run
  const sparseF = tl.channel('sparseF', 0);
  const sameU = tl.channel('sameU', 0);
  const surv = tl.channel('surv', 0);
  const idealU = tl.channel('idealU', 0);
  const arcs = tl.channel('arcs', 0);
  const penta = tl.channel('penta', 0);
  const glowAx = tl.channel('glowAx', 0);
  const fiveTwo = tl.channel('fiveTwo', 0);
  const superU = tl.channel('superU', 0);
  const l4Out = tl.channel('l4Out', 0);
  const interf = tl.channel('interf', 0);
  const fire = tl.channel('fire', 0);
  const shadow = tl.channel('shadow', 0);
  const l5Out = tl.channel('l5Out', 0);
  const slots = tl.channel('slots', 0);
  const collide = tl.channel('collide', 0);
  const bars = tl.channel('bars', 0);
  const l6Out = tl.channel('l6Out', 0);
  const hw = tl.channel('hw', 0);
  const pieces = tl.channel('pieces', 0);
  const real = tl.channel('real', 0);
  const slant = tl.channel('slant', 0);
  const l7Out = tl.channel('l7Out', 0);
  const closing = tl.channel('closing', 0);
  const price = tl.channel('price', 0);
  const dissolve = tl.channel('dissolve', 0);

  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // 0 · five features, two neurons
  tl.tween(disc, 1, { at: 0, dur: 1.3, ease: ease.draw });
  tl.tween(tags, 1, { at: voice.on(0, 'five features') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(axes, 1, { at: voice.on(0, 'two neurons') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(drop, 1, { at: voice.on(0, 'Five arrows'), dur: 1.2, ease: ease.move });
  tl.tween(strain, 1, { at: voice.on(0, 'Something has to give'), dur: 2.6, ease: ease.linear });
  tl.tween(how, 1, { at: voice.on(0, 'how often'), dur: 0.6, ease: ease.enter });

  // 1 · dense: features on 80% of the time
  tl.tween(l0Out, 1, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(how, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  const tDense = voice.on(1, 'almost always active');
  tl.tween(grid, 1, { at: tDense, dur: 0.5, ease: ease.enter });
  tl.tween(lit, 80, { at: tDense, dur: 1.0, ease: ease.move });
  const tTrain = voice.on(1, 'training run');
  const tTrainEnd = voice.on(1, 'crushed') + 0.3;
  tl.tween(stepU, 1, { at: tTrain - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(steps, STEPS, { at: tTrain, dur: tTrainEnd - tTrain, ease: ease.linear });
  tl.tween(denseF, NSNAP, { at: tTrain, dur: tTrainEnd - tTrain, ease: ease.linear });
  tl.tween(right, 1, { at: voice.on(1, 'at right angles'), dur: 0.6, ease: ease.enter });
  tl.tween(crushed, 1, { at: voice.on(1, 'crushed'), dur: 0.6, ease: ease.enter });

  // 2 · one dimension per feature; the rest nearly lost; park it as an inset
  tl.tween(stepU, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  tl.tween(perDim, 1, { at: voice.on(2, 'one dimension'), dur: 0.6, ease: ease.enter });
  tl.tween(lost, 1, { at: voice.on(2, 'nearly lost') - 0.1, dur: 0.6, ease: ease.enter });
  const tPark = voice.end(2) + 0.2;
  tl.tween(shrink, 1, { at: tPark, dur: 1.1, ease: ease.move });
  tl.tween(fresh, 1, { at: tPark + 0.5, dur: 0.9, ease: ease.enter });

  // 3 · sparse: 5% of the time, same training
  tl.tween(lit, 5, { at: voice.on(3, 'five percent') - 0.1, dur: 1.0, ease: ease.move });
  tl.set(pctTxt, 5, voice.on(3, 'five percent'));
  const tSp = voice.on(3, 'Same architecture');
  const tSpEnd = voice.on(3, 'survive') + 0.2;
  tl.tween(sameU, 1, { at: tSp, dur: 0.5, ease: ease.enter });
  tl.tween(stepU, 1, { at: tSp, dur: 0.4, ease: ease.enter });
  tl.set(steps, 0, tSp - 0.01);
  tl.tween(steps, STEPS, { at: tSp, dur: tSpEnd - tSp, ease: ease.linear });
  tl.tween(sparseF, NSNAP, { at: tSp, dur: tSpEnd - tSp, ease: ease.linear });
  tl.tween(surv, 1, { at: voice.on(3, 'All five'), dur: 0.6, ease: ease.enter });

  // 4 · the pentagon
  tl.tween(stepU, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(sameU, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(surv, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(grid, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(pct5, 1, { at: voice.at(4) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(idealU, 1, { at: voice.on(4, 'roughly'), dur: 1.0, ease: ease.move });
  tl.tween(arcs, 1, { at: voice.on(4, 'seventy two'), dur: 0.8, ease: ease.draw });
  tl.tween(penta, 1, { at: voice.on(4, 'pentagon'), dur: 1.0, ease: ease.draw });
  tl.tween(glowAx, 1, { at: voice.on(4, 'sharing two neurons'), dur: 1.4, ease: ease.linear });
  tl.tween(fiveTwo, 1, { at: voice.on(4, 'Five things'), dur: 0.6, ease: ease.enter });
  tl.tween(superU, 1, { at: voice.on(4, 'superposition') - 0.1, dur: 0.7, ease: ease.pop });

  // 5 · interference: a phantom third
  tl.tween(l4Out, 1, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(arcs, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(interf, 1, { at: voice.on(5, 'interference'), dur: 0.6, ease: ease.enter });
  tl.tween(fire, 1, { at: voice.on(5, 'one feature fires'), dur: 0.5, ease: ease.pop });
  tl.tween(shadow, 1, { at: voice.on(5, 'neighbors'), dur: 1.2, ease: ease.draw });

  // 6 · sparsity makes the rent affordable
  tl.tween(l5Out, 1, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(slots, 1, { at: voice.on(6, 'Sparsity'), dur: 1.0, ease: ease.enter });
  tl.tween(collide, 1, { at: voice.on(6, 'rarely fire together'), dur: 0.6, ease: ease.pop });
  tl.tween(bars, 1, { at: voice.on(6, 'costs less'), dur: 1.0, ease: ease.move });

  // 7 · neurons are not features
  tl.tween(l6Out, 1, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(fire, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(shadow, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(hw, 1, { at: voice.on(7, 'neuron by neuron'), dur: 0.8, ease: ease.enter });
  tl.tween(pieces, 1, { at: voice.on(7, 'pieces'), dur: 1.4, ease: ease.draw });
  tl.tween(real, 1, { at: voice.on(7, 'clean directions'), dur: 0.6, ease: ease.enter });
  tl.tween(slant, 1, { at: voice.on(7, 'do not line up'), dur: 1.2, ease: ease.linear });

  // 8 · the closing frame, then the arrows dissolve into the next chapter's cloud
  tl.tween(l7Out, 1, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(closing, 1, { at: voice.on(8, 'more directions'), dur: 0.6, ease: ease.enter });
  tl.tween(price, 1, { at: voice.on(8, 'paying in interference'), dur: 0.6, ease: ease.enter });
  tl.tween(dissolve, 1, { at: voice.on(8, 'the tool that unmixes'), dur: 1.2, ease: ease.move });

  return {
    tl, life, disc, axes, tags, drop, strain, l0Out, how, grid, lit, pct5, pctTxt, denseF, steps, stepU, right, crushed, perDim,
    lost, shrink, fresh, sparseF, sameU, surv, idealU, arcs, penta, glowAx, fiveTwo, superU, l4Out, interf, fire, shadow,
    l5Out, slots, collide, bars, l6Out, hw, pieces, real, slant, l7Out, closing, price, dissolve,
  };
}
const scene = buildScene();

// dots the arrows dissolve into: along each spoke, seeded
const DUST = (() => {
  const r = mulberry32(31);
  return Array.from({ length: 120 }, (_, k) => ({ j: k % NF, t: 0.15 + 0.85 * r(), jx: (r() - 0.5) * 16, jy: (r() - 0.5) * 16 }));
})();

function ArrowSet({
  vecs,
  cx,
  cy,
  u,
  w,
  tagsOn,
  glowJ = -1,
  glowU = 0,
}: {
  vecs: Vec[];
  cx: number;
  cy: number;
  u: number;
  w: number;
  tagsOn: number;
  glowJ?: number;
  glowU?: number;
}) {
  // name tags, nudged apart where two arrows point the same way
  const tagPos: [number, number][] = [];
  vecs.forEach((v, j) => {
    const l = LEN(v) || 1;
    let x = cx + (v[0] / l) * (l * u + 30);
    let y = cy - (v[1] / l) * (l * u + 30) + 9;
    for (let i = 0; i < j; i++) {
      const [px, py] = tagPos[i];
      if (Math.hypot(px - x, py - y) < 44) {
        x += (-v[1] / l) * 44;
        y += (-v[0] / l) * 44;
      }
    }
    tagPos.push([x, y]);
  });
  return (
    <g>
      {vecs.map((v, j) => {
        const x2 = cx + v[0] * u;
        const y2 = cy - v[1] * u;
        const l = LEN(v);
        const lit = j === glowJ ? glowU : 0;
        return (
          <g key={j}>
            {lit > 0 && <line x1={cx} y1={cy} x2={x2} y2={y2} stroke={FCOL[j]} strokeWidth={w + 22} strokeLinecap="round" opacity={0.22 * lit} />}
            <Arrow x1={cx} y1={cy} x2={x2} y2={y2} color={FCOL[j]} w={w} />
            {tagsOn > 0 && l * u > 60 && (
              <Txt x={tagPos[j][0]} y={tagPos[j][1]} size={Math.max(22, w * 3.6)} anchor="middle" color={FCOL[j]} weight={700} opacity={tagsOn}>
                {`f${j + 1}`}
              </Txt>
            )}
          </g>
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const disc = s.get(scene.disc);
  const axes = s.get(scene.axes);
  const tags = s.get(scene.tags);
  const drop = s.get(scene.drop);
  const strain = s.get(scene.strain);
  const l0Out = s.get(scene.l0Out);
  const how = s.get(scene.how);
  const grid = s.get(scene.grid);
  const lit = s.get(scene.lit);
  const pct5 = s.get(scene.pct5);
  const pctTxt = s.get(scene.pctTxt);
  const denseF = s.get(scene.denseF);
  const steps = s.get(scene.steps);
  const stepU = s.get(scene.stepU);
  const right = s.get(scene.right);
  const crushed = s.get(scene.crushed);
  const perDim = s.get(scene.perDim);
  const lost = s.get(scene.lost);
  const shrink = s.get(scene.shrink);
  const fresh = s.get(scene.fresh);
  const sparseF = s.get(scene.sparseF);
  const sameU = s.get(scene.sameU);
  const surv = s.get(scene.surv);
  const idealU = s.get(scene.idealU);
  const arcs = s.get(scene.arcs);
  const penta = s.get(scene.penta);
  const glowAx = s.get(scene.glowAx);
  const fiveTwo = s.get(scene.fiveTwo);
  const superU = s.get(scene.superU);
  const l4Out = s.get(scene.l4Out);
  const interf = s.get(scene.interf);
  const fire = s.get(scene.fire);
  const shadow = s.get(scene.shadow);
  const l5Out = s.get(scene.l5Out);
  const slots = s.get(scene.slots);
  const collide = s.get(scene.collide);
  const bars = s.get(scene.bars);
  const l6Out = s.get(scene.l6Out);
  const hw = s.get(scene.hw);
  const pieces = s.get(scene.pieces);
  const real = s.get(scene.real);
  const slant = s.get(scene.slant);
  const l7Out = s.get(scene.l7Out);
  const closing = s.get(scene.closing);
  const price = s.get(scene.price);
  const dissolve = s.get(scene.dissolve);

  const spin = life * 1.6;
  const k = smooth(shrink);
  // the dense disc: main position → inset
  const dcx = lerp(CX, INSET.cx, k);
  const dcy = lerp(CY, INSET.cy, k);
  const dr = lerp(R, INSET.r, k);
  const du = lerp(U, INSET.r * (U / R), k);
  const sparseOn = fresh > 0;

  // dense arrows: drop in from the tags, strain, then train
  const denseVecs: Vec[] = Array.from({ length: NF }, (_, j) => {
    const v = at(DENSE, denseF, j);
    const wob = strain > 0 && strain < 1 ? Math.sin(life * 9 + j * 2) * 0.05 * bump(strain) : 0;
    const a = angOf(v) + wob;
    const l = LEN(v) * stag(drop, j, NF, 2);
    return [Math.cos(a) * l, Math.sin(a) * l];
  });
  // sparse arrows: train, then settle on the ideal pentagon
  const sparseVecs: Vec[] = Array.from({ length: NF }, (_, j) => {
    const v = at(SPARSE, sparseF, j);
    if (idealU <= 0) return v;
    const a0 = angOf(v) / DEG;
    let a1 = IDEAL[j];
    while (a1 - a0 > 180) a1 -= 360;
    while (a1 - a0 < -180) a1 += 360;
    const a = lerp(a0, a1, idealU) * DEG;
    const l = lerp(LEN(v), 1, idealU);
    return [Math.cos(a) * l, Math.sin(a) * l];
  });

  const axisLbl = 1 - k;
  const neuronCol = mix('#56667c', '#cfe0f2', bump(glowAx) * 0.9 + hw * 0.3);
  const f1 = sparseVecs[0];

  // dissolve: arrows fade as dots spread along their spokes
  const arrowsU = 1 - smooth(dissolve);

  return (
    <g>
      {/* ── the dense run (main disc, later the inset) ── */}
      <Plane id="explained-mech-interp-2-dense" cx={dcx} cy={dcy} r={dr} grow={disc} spin={spin} axisOpacity={axes} />
      {axes > 0 && (
        <g opacity={axes * axisLbl}>
          <Txt x={dcx - dr - 14} y={dcy + 8} size={24} anchor="end" color={SOFT} weight={600}>neuron 1</Txt>
          <Txt x={dcx - 16} y={dcy - dr + 4} size={24} anchor="end" color={SOFT} weight={600}>neuron 2</Txt>
        </g>
      )}
      {drop > 0 && <ArrowSet vecs={denseVecs} cx={dcx} cy={dcy} u={du} w={lerp(8, 4, k)} tagsOn={tags * (1 - k)} />}
      {/* right angle between f1 and f2 */}
      {right > 0 && k < 1 && (
        <g opacity={right * (1 - k)}>
          {(() => {
            const a = angOf(denseVecs[0]);
            const b = angOf(denseVecs[1]);
            const r0 = 34;
            const p1 = [dcx + Math.cos(a) * r0, dcy - Math.sin(a) * r0];
            const p3 = [dcx + Math.cos(b) * r0, dcy - Math.sin(b) * r0];
            const p2 = [p1[0] + (p3[0] - dcx), p1[1] + (p3[1] - dcy)];
            return <path d={`M ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} L ${p3[0]} ${p3[1]}`} fill="none" stroke="#ffffff" strokeWidth={2.5} />;
          })()}
        </g>
      )}
      {/* nearly lost: rings round the three specks */}
      {lost > 0 && k < 1 && (
        <g opacity={lost * (1 - k)}>
          {[2, 3, 4].map((j) => {
            const v = denseVecs[j];
            return <circle key={j} cx={dcx + v[0] * du} cy={dcy - v[1] * du} r={14} fill="none" stroke={FCOL[j]} strokeWidth={2} strokeDasharray="4 4" />;
          })}
          <Txt x={dcx + 52} y={dcy - 62} size={26} color={WRONG}>nearly lost</Txt>
        </g>
      )}
      {shrink > 0 && (
        <g opacity={clamp01((shrink - 0.6) / 0.4)}>
          <Txt x={INSET.cx} y={INSET.cy + INSET.r + 36} size={24} anchor="middle">dense: 2 kept</Txt>
          <Txt x={INSET.cx} y={INSET.cy + INSET.r + 64} size={20} anchor="middle" color={DIM} weight={500}>on 80% of the time</Txt>
        </g>
      )}

      {/* ── the sparse run: a fresh disc in the middle ── */}
      {sparseOn && (
        <g opacity={fresh}>
          <Plane id="explained-mech-interp-2-sparse" cx={CX} cy={CY} r={R * (0.85 + 0.15 * fresh)} spin={spin} axisColor={neuronCol} />
          <g opacity={1 - real * 0.0}>
            <Txt x={CX - R - 14} y={CY + 8} size={24} anchor="end" color={mix(SOFT, '#ffffff', bump(glowAx))} weight={600}>neuron 1</Txt>
            <Txt x={CX - 16} y={CY - R + 4} size={24} anchor="end" color={mix(SOFT, '#ffffff', bump(glowAx))} weight={600}>neuron 2</Txt>
          </g>
          {/* the hardware grid */}
          {hw > 0 && (
            <g opacity={hw * 0.9 * (1 - l7Out)}>
              {[-4, -3, -2, -1, 1, 2, 3, 4].map((i) => {
                const h = Math.sqrt(Math.max(0, (R - 8) ** 2 - (i * 52) ** 2));
                return (
                  <g key={i}>
                    <line x1={CX + i * 52} y1={CY - h} x2={CX + i * 52} y2={CY + h} stroke="#4b5d73" strokeWidth={1.4} />
                    <line x1={CX - h} y1={CY + i * 52} x2={CX + h} y2={CY + i * 52} stroke="#4b5d73" strokeWidth={1.4} />
                  </g>
                );
              })}
            </g>
          )}
          {/* 72° arcs */}
          {arcs > 0 && (
            <g opacity={arcs}>
              {IDEAL.map((a, j) => {
                const r0 = 84;
                const a0 = a * DEG;
                const a1 = (a + 72 * arcs) * DEG;
                const mid = (a + 36) * DEG;
                return (
                  <g key={j}>
                    <path d={`M ${CX + Math.cos(a0) * r0} ${CY - Math.sin(a0) * r0} A ${r0} ${r0} 0 0 0 ${CX + Math.cos(a1) * r0} ${CY - Math.sin(a1) * r0}`} fill="none" stroke="#ffffff" strokeWidth={2} opacity={0.8} />
                    {j === 0 && <Txt x={CX + Math.cos(mid) * (r0 + 36)} y={CY - Math.sin(mid) * (r0 + 36) + 8} size={26} anchor="middle" color="#ffffff">72°</Txt>}
                  </g>
                );
              })}
            </g>
          )}
          {/* the pentagon through the tips */}
          {penta > 0 && (
            <path
              d={[...IDEAL.keys()].sort((i, j) => IDEAL[i] - IDEAL[j]).map((j, n) => `${n ? 'L' : 'M'} ${CX + sparseVecs[j][0] * U} ${CY - sparseVecs[j][1] * U}`).join(' ') + ' Z'}
              fill={TEAL_LIT}
              fillOpacity={0.06 * penta * (1 - dissolve)}
              stroke="#ffffff"
              strokeWidth={2}
              strokeOpacity={0.7 * penta * (1 - dissolve)}
              strokeDasharray={`${1300 * penta} 1300`}
            />
          )}
          {/* projections onto neuron 1: the pieces each feature leaves there */}
          {pieces > 0 && (
            <g opacity={1 - l7Out}>
              {sparseVecs.map((v, j) => {
                const p = clamp01(pieces * 1.6 - j * 0.15);
                const tx = CX + v[0] * U;
                const ty = CY - v[1] * U;
                const lane = CY + 14 + j * 9;
                return (
                  <g key={j} opacity={p}>
                    <line x1={tx} y1={ty} x2={tx} y2={lerp(ty, lane, p)} stroke={FCOL[j]} strokeWidth={1.6} strokeDasharray="4 5" />
                    <line x1={CX} y1={lane} x2={lerp(CX, tx, p)} y2={lane} stroke={FCOL[j]} strokeWidth={7} strokeLinecap="round" />
                  </g>
                );
              })}
            </g>
          )}
          {/* the arrows */}
          {arrowsU > 0 && (
            <g opacity={arrowsU}>
              <ArrowSet vecs={sparseVecs} cx={CX} cy={CY} u={U} w={8} tagsOn={1} glowJ={real > 0 ? -1 : 0} glowU={fire} />
              {real > 0 &&
                sparseVecs.map((v, j) => (
                  <line key={j} x1={CX} y1={CY} x2={CX + v[0] * U} y2={CY - v[1] * U} stroke={FCOL[j]} strokeWidth={22} strokeLinecap="round" opacity={0.16 * real * (1 - l7Out)} />
                ))}
            </g>
          )}
          {/* phantom shadows of f1 on its neighbours */}
          {shadow > 0 &&
            NEIGH.map((n, i) => {
              const v = sparseVecs[n];
              const l = LEN(v) || 1;
              const ux = v[0] / l;
              const uy = v[1] / l;
              const proj = f1[0] * ux + f1[1] * uy; // = cos 72° on the ideal pentagon
              const fx = CX + ux * proj * U;
              const fy = CY - uy * proj * U;
              const p = clamp01(shadow * 1.5 - i * 0.3);
              // perpendicular to the neighbour, on the side away from f1
              let nx = -uy;
              let ny = ux;
              if (nx * f1[0] + ny * f1[1] > 0) {
                nx = -nx;
                ny = -ny;
              }
              const lx = CX + ux * (proj * U * 0.6) + nx * 34;
              const ly = CY - (uy * (proj * U * 0.6) + ny * 34);
              return (
                <g key={n} opacity={p * (1 - l6Out * 0)}>
                  <line x1={CX + f1[0] * U} y1={CY - f1[1] * U} x2={lerp(CX + f1[0] * U, fx, p)} y2={lerp(CY - f1[1] * U, fy, p)} stroke="#ffffff" strokeWidth={1.6} strokeDasharray="3 5" opacity={0.8} />
                  <line x1={CX} y1={CY} x2={lerp(CX, fx, p)} y2={lerp(CY, fy, p)} stroke={FCOL[0]} strokeWidth={9} strokeLinecap="round" strokeDasharray="10 6" />
                  <Txt x={lx} y={ly + 9} size={26} anchor="middle" color={FCOL[0]} weight={700} opacity={clamp01(p * 2 - 1)}>{COS72}</Txt>
                </g>
              );
            })}
          {/* dissolve into the next chapter's cloud */}
          {dissolve > 0 &&
            DUST.map((d, i) => {
              const v = sparseVecs[d.j];
              const e = smooth(dissolve);
              const x = CX + v[0] * U * d.t + d.jx * e;
              const y = CY - v[1] * U * d.t + d.jy * e;
              return <circle key={i} cx={x} cy={y} r={4.6} fill={mix(FCOL[d.j], '#9aa3ab', e)} opacity={clamp01(dissolve * 3)} />;
            })}
        </g>
      )}

      {/* ── the right-hand column ── */}
      {/* line 0 */}
      <g opacity={1 - l0Out}>
        <g opacity={tags}>
          <Txt x={XL} y={100} size={34}>5 features</Txt>
          {FCOL.map((c, j) => {
            const fly = stag(drop, j, NF, 2);
            return (
              <g key={j} opacity={1 - fly}>
                <rect x={XL + j * 66} y={122} width={56} height={40} rx={10} fill={c} opacity={0.2} stroke={c} strokeWidth={2} />
                <Txt x={XL + j * 66 + 28} y={151} size={24} anchor="middle" color={c} weight={700} halo={false}>{`f${j + 1}`}</Txt>
              </g>
            );
          })}
          <Txt x={XL} y={198} size={22} color={DIM} weight={500}>feature = one idea the model tracks</Txt>
        </g>
        <g opacity={axes}>
          <Txt x={XL} y={262} size={34}>2 neurons</Txt>
          <Txt x={XL} y={296} size={22} color={DIM} weight={500}>neuron = one number in a layer</Txt>
        </g>
        <g opacity={how}>
          <Txt x={XL} y={380} size={28} color={SOFT}>how often is each on?</Txt>
        </g>
      </g>

      {/* how often a feature is on: 100 squares */}
      {grid > 0.002 && (
        <g opacity={grid}>
          {Array.from({ length: 100 }, (_, i) => {
            const on = i < Math.round(lit);
            const r = Math.floor(i / 10);
            const c = i % 10;
            return <rect key={i} x={XL + c * 21} y={84 + r * 21} width={17} height={17} rx={3} fill={on ? '#dbe4ef' : '#26303d'} opacity={on ? 0.95 : 0.9} />;
          })}
          <Txt x={XL + 230} y={150} size={72} weight={700} family={mono}>{`${pctTxt}%`}</Txt>
          <Txt x={XL + 232} y={186} size={24} color={SOFT} weight={500}>of the time</Txt>
          <Txt x={XL + 232} y={214} size={22} color={DIM} weight={500}>each feature is on</Txt>
          <Txt x={XL + 232} y={242} size={20} color={DIM} weight={500}>(our setting)</Txt>
        </g>
      )}
      {/* steps */}
      <g opacity={stepU}>
        <Txt x={XL} y={360} size={44} weight={700} family={mono}>{`step ${Math.round(steps).toLocaleString('en-US')}`}</Txt>
        <Txt x={XL} y={392} size={22} color={DIM} weight={500}>our run, 0 → 4,000</Txt>
      </g>
      {/* crushed lengths, drawn to the same scale as the arrows */}
      <g opacity={crushed * (1 - k)}>
        <Txt x={XL} y={440} size={24} color={SOFT}>crushed, in our run:</Txt>
        {[2, 3, 4].map((j, i) => (
          <g key={j}>
            <Txt x={XL + i * 120} y={476} size={26} color={FCOL[j]} weight={700} family={mono}>{CRUSHED[i]}</Txt>
          </g>
        ))}
      </g>
      <g opacity={perDim * (1 - k)}>
        <Txt x={XL} y={340} size={30}>2 dimensions → 2 kept</Txt>
        <Txt x={XL} y={376} size={24} color={SOFT} weight={500} opacity={lost}>the other 3 are nearly lost</Txt>
      </g>
      {/* sparse run notes */}
      <g opacity={sameU}>
        <Txt x={XL} y={440} size={26} color={SOFT}>same model, same training</Txt>
      </g>
      <g opacity={surv}>
        <Txt x={XL} y={478} size={26} color={TEAL_LIT}>all 5 arrows survive</Txt>
      </g>

      {/* line 4 */}
      <g opacity={1 - l4Out}>
        <g opacity={pct5}>
          <Txt x={XL} y={100} size={26} color={DIM} weight={500}>each on 5% of the time</Txt>
        </g>
        <g opacity={arcs}>
          <Txt x={XL} y={172} size={34}>360° ÷ 5 = 72°</Txt>
        </g>
        <g opacity={fiveTwo}>
          <Txt x={XL} y={252} size={40}>5 features</Txt>
          <Txt x={XL} y={296} size={40}>in 2 dimensions</Txt>
        </g>
        <g opacity={superU}>
          <Txt x={XL} y={384} size={54 * (0.85 + 0.15 * superU)} color={TEAL_LIT} weight={700}>superposition</Txt>
          <Txt x={XL} y={420} size={24} color={SOFT} weight={500}>more features than dimensions</Txt>
        </g>
      </g>

      {/* line 5 */}
      <g opacity={interf * (1 - l5Out)}>
        <Txt x={XL} y={110} size={40} color={WRONG}>interference</Txt>
        <Txt x={XL} y={146} size={26} color={SOFT} weight={500}>= the price</Txt>
        <g opacity={fire}>
          <Txt x={XL} y={226} size={30} color={FCOL[0]}>f1 fires:</Txt>
          <Txt x={XL} y={264} size={28}>{`f${NEIGH[0] + 1} and f${NEIGH[1] + 1} each read ${COS72}`}</Txt>
        </g>
        <g opacity={shadow}>
          <Txt x={XL} y={330} size={24} color={SOFT} weight={500}>{`cos 72° = ${COS72}, about a third`}</Txt>
          <Txt x={XL} y={362} size={22} color={DIM} weight={500}>an ideal pentagon, not a trained run</Txt>
        </g>
      </g>

      {/* line 6: 5 features × 20 inputs, an example */}
      {slots > 0 && (
        <g opacity={slots * (1 - l6Out)}>
          <Txt x={XL} y={92} size={22} color={DIM} weight={500}>an example: 20 inputs, 5 features</Txt>
          {FCOL.map((c, j) => (
            <g key={j}>
              {Array.from({ length: 20 }, (_, i) => {
                const on = LIT[j] === i;
                return <rect key={i} x={XL + 36 + i * 20} y={113 + j * 30} width={16} height={22} rx={3} fill={on ? c : '#26303d'} opacity={on ? stag(slots, j, NF, 1) : 0.9} />;
              })}
            </g>
          ))}
          {collide > 0 && (
            <g opacity={collide}>
              <rect x={XL + 36 + COLLIDE * 20 - 5} y={107} width={26} height={68} rx={8} fill="none" stroke="#ffffff" strokeWidth={2.5} />
              <Txt x={XL + 36 + COLLIDE * 20 + 30} y={140} size={24} color="#ffffff">collision</Txt>
            </g>
          )}
          <Txt x={XL} y={292} size={26} color={SOFT}>1 in 20 = 5%: collisions are rare</Txt>
          {bars > 0 && (
            <g>
              <rect x={XL} y={330} width={44 * smooth(bars)} height={34} rx={6} fill={FCOL[0]} opacity={0.85} />
              <Txt x={XL + 60} y={356} size={24} color={SOFT} weight={600} opacity={bars}>a rare phantom signal</Txt>
              <rect x={XL} y={392} width={300 * smooth(bars)} height={34} rx={6} fill={WRONG} opacity={0.85} />
              <Txt x={XL} y={458} size={24} color={SOFT} weight={600} opacity={bars}>a whole feature lost</Txt>
            </g>
          )}
        </g>
      )}

      {/* line 7 */}
      <g opacity={1 - l7Out}>
        <g opacity={hw}>
          <Txt x={XL} y={110} size={30} color={SOFT}>neurons = the hardware</Txt>
        </g>
        <g opacity={pieces}>
          <line x1={CX + R + 8} y1={CY + 32} x2={XL - 10} y2={CY + 32} stroke={DIM} strokeWidth={1.5} opacity={0.6} />
          <Txt x={XL} y={CY + 40} size={28}>neuron 1 = a mix</Txt>
          <Txt x={XL} y={CY + 74} size={28}>of f1 to f5</Txt>
        </g>
        <g opacity={real}>
          <Txt x={XL} y={160} size={30} color={TEAL_LIT}>features = the real directions</Txt>
        </g>
        <g opacity={slant}>
          <Txt x={XL} y={460} size={30} color="#ffffff">features are not the neurons</Txt>
        </g>
      </g>

      {/* line 8 */}
      <g opacity={closing}>
        <Txt x={XL} y={240} size={44}>5 features</Txt>
        <Txt x={XL} y={288} size={44}>in 2 dimensions</Txt>
      </g>
      <g opacity={price}>
        <Txt x={XL} y={350} size={30} color={WRONG}>the price: interference</Txt>
      </g>
    </g>
  );
}
export const vizScene = () => scene;

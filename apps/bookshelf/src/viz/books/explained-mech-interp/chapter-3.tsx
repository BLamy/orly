// Mechanistic Interpretability, chapter 3: a cloud of 400 superposed activations; a real sparse autoencoder's ten arrows wander and lock onto the five hidden directions.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import type { ReactNode } from 'react';
import { Arrow, Check, DEG, DIM, Plane, RIGHT, SOFT, Seal, Txt, WRONG, bump, clamp01, lerp, mix, mono, smooth, stag } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);

// ── the data: five hidden directions, each firing 12% of the time ──────────
type Vec = [number, number];
const NF = 5;
const H = 10;
const DIRS: Vec[] = Array.from({ length: NF }, (_, j) => [Math.cos((2 * Math.PI * j) / NF + 0.3), Math.sin((2 * Math.PI * j) / NF + 0.3)]);
const dot2 = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1];
const norm2 = (a: Vec) => Math.hypot(a[0], a[1]);

// 400 activations: each the sum of whichever features fired (amplitude 0.5 to 1.0)
const CLOUD: { p: Vec; fired: { j: number; amp: number }[] }[] = (() => {
  const r = mulberry32(29);
  const pts: { p: Vec; fired: { j: number; amp: number }[] }[] = [];
  for (let i = 0; i < 400; i++) {
    const a: Vec = [0, 0];
    const fired: { j: number; amp: number }[] = [];
    for (let j = 0; j < NF; j++)
      if (r() < 0.12) {
        const amp = 0.5 + 0.5 * r();
        a[0] += amp * DIRS[j][0];
        a[1] += amp * DIRS[j][1];
        fired.push({ j, amp });
      }
    pts.push({ p: a, fired });
  }
  return pts;
})();
// a little seeded spread so the pile of "nothing fired" dots reads as a pile
const PILE = (() => {
  const g = gaussian(mulberry32(5));
  return CLOUD.map((c) => (c.fired.length === 0 ? ([g() * 0.045, g() * 0.045] as Vec) : ([0, 0] as Vec)));
})();

// ── the sparse autoencoder, trained for real ───────────────────────────────
// 10 hidden units, ReLU encoder, linear decoder, L1 penalty 0.02, 8000 steps of batch 128.
// Snapshots are taken often early on, so the wandering can be watched.
const SNAP_AT = [0, 20, 40, 70, 100, 150, 200, 300, 400, 600, 800, 1200, 1600, 2400, 3200, 4800, 6400, 8000];
const SAE = (() => {
  const rand = mulberry32(13);
  const g = gaussian(rand);
  const relu = (v: number) => (v > 0 ? v : 0);
  let E: Vec[] = Array.from({ length: H }, () => [g() * 0.3, g() * 0.3] as Vec);
  const be = new Array(H).fill(0);
  const Dd: Vec[] = Array.from({ length: H }, () => [g() * 0.3, g() * 0.3] as Vec);
  const L1 = 0.02;
  const lr = 0.03;
  const BATCH = 128;
  const STEPS = 8000;
  const snaps: Vec[][] = [];
  for (let step = 0; step < STEPS; step++) {
    if (SNAP_AT.includes(step)) snaps.push(Dd.map((d) => [d[0], d[1]] as Vec));
    const gE: Vec[] = Array.from({ length: H }, () => [0, 0] as Vec);
    const gbe = new Array(H).fill(0);
    const gD: Vec[] = Array.from({ length: H }, () => [0, 0] as Vec);
    for (let s = 0; s < BATCH; s++) {
      const a: Vec = [0, 0];
      for (let j = 0; j < NF; j++)
        if (rand() < 0.12) {
          const amp = 0.5 + 0.5 * rand();
          a[0] += amp * DIRS[j][0];
          a[1] += amp * DIRS[j][1];
        }
      const h = E.map((e, i) => relu(e[0] * a[0] + e[1] * a[1] + be[i]));
      const xh: Vec = [0, 0];
      h.forEach((v, i) => {
        xh[0] += v * Dd[i][0];
        xh[1] += v * Dd[i][1];
      });
      const err: Vec = [xh[0] - a[0], xh[1] - a[1]];
      for (let i = 0; i < H; i++) {
        gD[i][0] += 2 * err[0] * h[i];
        gD[i][1] += 2 * err[1] * h[i];
        if (h[i] > 0) {
          const dh = 2 * (err[0] * Dd[i][0] + err[1] * Dd[i][1]) + L1;
          gE[i][0] += dh * a[0];
          gE[i][1] += dh * a[1];
          gbe[i] += dh;
        }
      }
    }
    for (let i = 0; i < H; i++) {
      E[i] = [E[i][0] - (lr / BATCH) * gE[i][0], E[i][1] - (lr / BATCH) * gE[i][1]];
      be[i] -= (lr / BATCH) * gbe[i];
      Dd[i][0] -= (lr / BATCH) * gD[i][0];
      Dd[i][1] -= (lr / BATCH) * gD[i][1];
    }
  }
  snaps.push(Dd.map((d) => [d[0], d[1]] as Vec));
  const alive = Dd.map((d) => norm2(d) > 0.3);
  // for each hidden direction, the dictionary arrow that matches it best (|cosine|)
  const match = DIRS.map((t) => {
    let best = 0;
    let slot = -1;
    Dd.forEach((d, i) => {
      if (!alive[i]) return;
      const c = Math.abs(dot2(d, t) / norm2(d));
      if (c > best) {
        best = c;
        slot = i;
      }
    });
    return { slot, cos: best };
  });
  return { snaps, final: Dd, alive, match };
})();
const NS = SAE.snaps.length - 1;
const N_ALIVE = SAE.alive.filter(Boolean).length; // 9
const MATCH_COS = SAE.match.map((m) => m.cos);
const LOW = Math.min(...MATCH_COS).toFixed(3); // 0.961
const BEST = Math.max(...MATCH_COS).toFixed(3); // 1.000
const MATCHED = new Set(SAE.match.map((m) => m.slot));
const DEAD = SAE.alive.findIndex((a) => !a);
const decAt = (f: number, i: number): Vec => {
  const m = Math.max(0, Math.min(NS, f));
  const k = Math.min(NS - 1, Math.floor(m));
  const t = m - k;
  const A = SAE.snaps[k][i];
  const B = SAE.snaps[k + 1][i];
  return [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
};

// ── rebuilding one dot ─────────────────────────────────────────────────────
const SAMPLE = 111; // a dot where hidden 4 and hidden 5 fired
const P = CLOUD[SAMPLE].p;
/** non-negative c1, c2 with c1·a + c2·b = p, or null */
const solve2 = (a: Vec, b: Vec, p: Vec): [number, number] | null => {
  const det = a[0] * b[1] - a[1] * b[0];
  if (Math.abs(det) < 1e-6) return null;
  const c1 = (p[0] * b[1] - p[1] * b[0]) / det;
  const c2 = (a[0] * p[1] - a[1] * p[0]) / det;
  return c1 >= 0 && c2 >= 0 ? [c1, c2] : null;
};
type Chain = { slot: number; c: number }[];
// the instruction, shown with the untrained stubs: two slots, scaled, head to tail
const FIRST: Chain = (() => {
  const D0 = SAE.snaps[0];
  let best: Chain = [];
  let score = Infinity;
  for (let i = 0; i < H; i++)
    for (let j = i + 1; j < H; j++) {
      const c = solve2(D0[i], D0[j], P);
      if (!c) continue;
      const sc = c[0] * norm2(D0[i]) + c[1] * norm2(D0[j]);
      if (sc < score) {
        score = sc;
        best = [
          { slot: i, c: c[0] },
          { slot: j, c: c[1] },
        ];
      }
    }
  return best;
})();
// the sparse, true code: the two arrows that point along hidden 4 and hidden 5
const TRUE_CODE: Chain = (() => {
  const pick = (t: Vec) => {
    let best = -1;
    let slot = 0;
    SAE.final.forEach((d, i) => {
      if (!SAE.alive[i]) return;
      const c = dot2(d, t) / norm2(d);
      if (c > best) {
        best = c;
        slot = i;
      }
    });
    return slot;
  };
  const [ja, jb] = CLOUD[SAMPLE].fired.map((f) => f.j);
  const a = pick(DIRS[ja]);
  const b = pick(DIRS[jb]);
  const c = solve2(SAE.final[a], SAE.final[b], P) ?? [0, 0];
  return [
    { slot: a, c: c[0] },
    { slot: b, c: c[1] },
  ];
})();
// two dense codes for the same dot: seven slots each, found by a seeded search
const DENSE_CODES: Chain[] = (() => {
  const live = [...Array(H).keys()].filter((i) => SAE.alive[i]);
  const out: Chain[] = [];
  const r = mulberry32(61);
  for (let tries = 0; tries < 4000 && out.length < 2; tries++) {
    const pool = [...live];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const five = pool.slice(0, 5);
    const rest = pool.slice(5);
    const chain: Chain = five.map((slot) => ({ slot, c: 0.08 + 0.3 * r() }));
    const res: Vec = [P[0], P[1]];
    chain.forEach(({ slot, c }) => {
      res[0] -= c * SAE.final[slot][0];
      res[1] -= c * SAE.final[slot][1];
    });
    let done = false;
    for (let a = 0; a < rest.length && !done; a++)
      for (let b = a + 1; b < rest.length && !done; b++) {
        const c = solve2(SAE.final[rest[a]], SAE.final[rest[b]], res);
        if (c && c[0] > 0.06 && c[1] > 0.06 && c[0] < 1.2 && c[1] < 1.2) {
          chain.push({ slot: rest[a], c: c[0] }, { slot: rest[b], c: c[1] });
          done = true;
        }
      }
    if (done && !(out.length === 1 && out[0].map((x) => x.slot).sort().join() === chain.map((x) => x.slot).sort().join())) out.push(chain);
  }
  return out;
})();

// ── the stage ─────────────────────────────────────────────────────────────
const CX = 470;
const CY = 300;
const R = 248;
const U = 150; // px per unit
const XL = 790;
const SMALL = { cx: 250, cy: 300, k: 0.76 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  const disc = tl.channel('disc', 0);
  const cloud = tl.channel('cloud', 0);
  const n400 = tl.channel('n400', 0);
  const rs = tl.channel('rs', 0);
  const split = tl.channel('split', 0);
  const axes = tl.channel('axes', 0);
  const l0Out = tl.channel('l0Out', 0);
  const hidden = tl.channel('hidden', 0);
  const built = tl.channel('built', 0);
  const grid = tl.channel('grid', 0);
  const qmark = tl.channel('qmark', 0);
  const l1Out = tl.channel('l1Out', 0);
  const sae = tl.channel('sae', 0);
  const dict = tl.channel('dict', 0);
  const twice = tl.channel('twice', 0);
  const rebuild = tl.channel('rebuild', 0);
  const sparseW = tl.channel('sparseW', 0);
  const f = tl.channel('f', 0);
  const steps = tl.channel('steps', 0);
  const stepU = tl.channel('stepU', 0);
  const nolab = tl.channel('nolab', 0);
  const tax = tl.channel('tax', 0);
  const l3Out = tl.channel('l3Out', 0);
  const score = tl.channel('score', 0);
  const nline = tl.channel('nline', 0);
  const perfect = tl.channel('perfect', 0);
  const died = tl.channel('died', 0);
  const l4Out = tl.channel('l4Out', 0);
  const denseA = tl.channel('denseA', 0);
  const denseB = tl.channel('denseB', 0);
  const denseLbl = tl.channel('denseLbl', 0);
  const entries = tl.channel('entries', 0);
  const apart = tl.channel('apart', 0);
  const truth = tl.channel('truth', 0);
  const l5Out = tl.channel('l5Out', 0);
  const small = tl.channel('small', 0);
  const names = tl.channel('names', 0);
  const l6Out = tl.channel('l6Out', 0);
  const seal1 = tl.channel('seal1', 0);
  const seal2 = tl.channel('seal2', 0);
  const testIt = tl.channel('testIt', 0);
  const l7Out = tl.channel('l7Out', 0);
  const closing = tl.channel('closing', 0);
  const few = tl.channel('few', 0);

  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // 0 · a tiny residual stream
  tl.tween(disc, 1, { at: 0, dur: 1.0, ease: ease.draw });
  tl.tween(cloud, 1, { at: 0, dur: voice.on(0, 'four hundred') + 0.6, ease: ease.linear });
  tl.tween(rs, 1, { at: voice.on(0, 'residual stream') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(n400, 1, { at: voice.on(0, 'four hundred'), dur: 0.6, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(0, 'the sum'), dur: 1.6, ease: ease.move });
  tl.tween(axes, 1, { at: voice.on(0, 'two dimensions') - 0.1, dur: 0.8, ease: ease.draw });

  // 1 · five hidden directions, each on 12% of the time
  tl.tween(split, 0, { at: voice.at(1), dur: 0.6, ease: ease.enter });
  tl.tween(l0Out, 1, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(built, 1, { at: voice.on(1, 'built it'), dur: 0.5, ease: ease.enter });
  tl.tween(hidden, 1, { at: voice.on(1, 'five hidden'), dur: 1.2, ease: ease.draw });
  tl.tween(grid, 1, { at: voice.on(1, 'twelve percent'), dur: 0.8, ease: ease.move });
  tl.tween(qmark, 1, { at: voice.on(1, 'Could anything'), dur: 0.5, ease: ease.pop });
  tl.tween(qmark, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });

  // 2 · the sparse autoencoder: ten slots, rebuild with few
  tl.tween(l1Out, 1, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(sae, 1, { at: voice.on(2, 'sparse autoencoder'), dur: 0.6, ease: ease.enter });
  tl.tween(dict, 1, { at: voice.on(2, 'ten dictionary'), dur: 0.9, ease: ease.pop });
  tl.tween(twice, 1, { at: voice.on(2, 'twice'), dur: 0.5, ease: ease.enter });
  tl.tween(rebuild, 1, { at: voice.on(2, 'reconstruct'), dur: 2.4, ease: ease.move });
  tl.tween(sparseW, 1, { at: voice.on(2, 'Sparsity'), dur: 0.6, ease: ease.enter });

  // 3 · the training run
  tl.tween(rebuild, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  const tTrain = voice.on(3, 'training run');
  tl.tween(stepU, 1, { at: tTrain - 0.1, dur: 0.4, ease: ease.enter });
  const tLock = voice.after(3, 'lock on') + 0.3;
  tl.tween(f, NS, { at: tTrain, dur: tLock - tTrain, ease: ease.linear });
  tl.tween(steps, 8000, { at: tTrain, dur: tLock - tTrain, ease: (u: number) => Math.pow(u, 2.2) });
  tl.tween(nolab, 1, { at: voice.on(3, 'No labels'), dur: 0.5, ease: ease.enter });
  tl.tween(tax, 1, { at: voice.on(3, 'sparsity tax'), dur: 0.6, ease: ease.enter });

  // 4 · score it against the secret
  tl.tween(l3Out, 1, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(score, 1, { at: voice.on(4, 'Score it'), dur: 0.9, ease: ease.enter });
  tl.tween(nline, 1, { at: voice.on(4, 'at least'), dur: 1.0, ease: ease.move });
  tl.tween(perfect, 1, { at: voice.on(4, 'essentially perfect'), dur: 0.6, ease: ease.pop });
  tl.tween(died, 1, { at: voice.on(4, 'unused slot'), dur: 1.2, ease: ease.move });

  // 5 · why the tax works
  tl.tween(l4Out, 1, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(denseLbl, 1, { at: voice.on(5, 'A dense code') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(denseA, 1, { at: voice.on(5, 'A dense code'), dur: 1.2, ease: ease.move });
  tl.tween(denseB, 1, { at: voice.on(5, 'many ways') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(denseA, 0, { at: voice.on(5, 'the sparsest') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(denseB, 0, { at: voice.on(5, 'the sparsest') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(apart, 1, { at: voice.on(5, 'not too alike'), dur: 1.0, ease: ease.linear });
  tl.tween(truth, 1, { at: voice.on(5, 'the sparsest') - 0.1, dur: 1.0, ease: ease.move });

  // 6 · named features in a real language model
  tl.tween(l5Out, 1, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(truth, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(small, 1, { at: voice.at(6), dur: 1.1, ease: ease.move });
  tl.tween(entries, 1, { at: voice.on(6, 'real language model'), dur: 0.8, ease: ease.enter });
  tl.tween(names, 1, { at: voice.on(6, 'legal'), dur: 0.6, ease: ease.enter });
  tl.tween(names, 2, { at: voice.on(6, 'Golden Gate'), dur: 0.6, ease: ease.enter });
  tl.tween(names, 3, { at: voice.on(6, 'deception'), dur: 0.6, ease: ease.enter });

  // 7 · unmixed, but used?
  tl.tween(l6Out, 1, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(small, 0, { at: voice.at(7), dur: 1.1, ease: ease.move });
  tl.tween(seal1, 1, { at: voice.on(7, 'matching'), dur: 0.6, ease: ease.pop });
  tl.tween(seal2, 1, { at: voice.on(7, 'not that'), dur: 0.6, ease: ease.pop });
  tl.tween(testIt, 1, { at: voice.on(7, 'That proof'), dur: 0.7, ease: ease.draw });

  // 8 · the clean frame
  tl.tween(l7Out, 1, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(few, 1, { at: voice.on(8, 'few active entries'), dur: 0.6, ease: ease.enter });
  tl.tween(closing, 1, { at: voice.on(8, 'recovered'), dur: 0.8, ease: ease.enter });

  return {
    tl, life, disc, cloud, n400, rs, split, axes, l0Out, hidden, built, grid, qmark, l1Out, sae, dict, twice, rebuild,
    sparseW, f, steps, stepU, nolab, tax, l3Out, score, nline, perfect, died, l4Out, denseA, denseB, denseLbl, entries, apart, truth, l5Out,
    small, names, l6Out, seal1, seal2, testIt, l7Out, closing, few,
  };
}
const scene = buildScene();

const NAMES = ['legal terms and court case references', 'the Golden Gate Bridge', 'deception and power seeking'];

function ChainPath({ chain, u, cx, cy, sc, color, at: decoders }: { chain: Chain; u: number; cx: number; cy: number; sc: number; color: string; at: Vec[] }) {
  if (u <= 0) return null;
  const parts = [];
  let x = cx;
  let y = cy;
  const n = chain.length;
  for (let k = 0; k < n; k++) {
    const p = clamp01(u * n - k);
    if (p <= 0) break;
    const d = decoders[chain[k].slot];
    const nx = x + d[0] * chain[k].c * sc * p;
    const ny = y - d[1] * chain[k].c * sc * p;
    parts.push(<Arrow key={k} x1={x} y1={y} x2={nx} y2={ny} color={color} w={4.5} glow={false} />);
    x = nx;
    y = ny;
  }
  return <g>{parts}</g>;
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const disc = s.get(scene.disc);
  const cloud = s.get(scene.cloud);
  const n400 = s.get(scene.n400);
  const rs = s.get(scene.rs);
  const split = s.get(scene.split);
  const axes = s.get(scene.axes);
  const l0Out = s.get(scene.l0Out);
  const hidden = s.get(scene.hidden);
  const built = s.get(scene.built);
  const grid = s.get(scene.grid);
  const qmark = s.get(scene.qmark);
  const l1Out = s.get(scene.l1Out);
  const sae = s.get(scene.sae);
  const dict = s.get(scene.dict);
  const twice = s.get(scene.twice);
  const rebuild = s.get(scene.rebuild);
  const sparseW = s.get(scene.sparseW);
  const f = s.get(scene.f);
  const steps = s.get(scene.steps);
  const stepU = s.get(scene.stepU);
  const nolab = s.get(scene.nolab);
  const tax = s.get(scene.tax);
  const l3Out = s.get(scene.l3Out);
  const score = s.get(scene.score);
  const nline = s.get(scene.nline);
  const perfect = s.get(scene.perfect);
  const died = s.get(scene.died);
  const l4Out = s.get(scene.l4Out);
  const denseA = s.get(scene.denseA);
  const denseB = s.get(scene.denseB);
  const denseLbl = s.get(scene.denseLbl);
  const entries = s.get(scene.entries);
  const apart = s.get(scene.apart);
  const truth = s.get(scene.truth);
  const l5Out = s.get(scene.l5Out);
  const small = s.get(scene.small);
  const names = s.get(scene.names);
  const l6Out = s.get(scene.l6Out);
  const seal1 = s.get(scene.seal1);
  const seal2 = s.get(scene.seal2);
  const testIt = s.get(scene.testIt);
  const l7Out = s.get(scene.l7Out);
  const closing = s.get(scene.closing);
  const few = s.get(scene.few);

  // the disc can shrink to the left while names are shown
  const k = smooth(small);
  const cx = lerp(CX, SMALL.cx, k);
  const cy = lerp(CY, SMALL.cy, k);
  const sc = lerp(1, SMALL.k, k);
  const r = R * sc;
  const u = U * sc;
  const X = (v: Vec) => cx + v[0] * u;
  const Y = (v: Vec) => cy - v[1] * u;

  const decoders: Vec[] = Array.from({ length: H }, (_, i) => decAt(f, i));
  const spin = life * 1.6;

  // the dots
  const dots = [];
  const busy = denseA > 0 || denseB > 0 || truth > 0 || rebuild > 0 || split > 0;
  for (let i = 0; i < CLOUD.length; i++) {
    const p = stag(cloud, i, CLOUD.length, 60);
    if (p <= 0) continue;
    const c = CLOUD[i];
    const wob = 0.9;
    const x = X([c.p[0] + PILE[i][0], c.p[1] + PILE[i][1]]) + Math.sin(life * 0.8 + i * 1.3) * wob;
    const y = Y([c.p[0] + PILE[i][0], c.p[1] + PILE[i][1]]) + Math.cos(life * 0.7 + i * 2.1) * wob;
    const isS = i === SAMPLE && busy;
    dots.push(<circle key={i} cx={x} cy={y} r={(isS ? 7 : 4) * sc * (0.5 + 0.5 * p)} fill={isS ? '#ffffff' : '#9aa3ab'} opacity={(isS ? 1 : 0.85) * p} />);
  }

  // the dictionary arrows
  const dead = died;
  const arrows = [];
  if (dict > 0) {
    for (let i = 0; i < H; i++) {
      const d = decoders[i];
      const isM = MATCHED.has(i);
      const lit = rebuild > 0 ? FIRST.some((c) => c.slot === i) : truth > 0 ? TRUE_CODE.some((c) => c.slot === i) : false;
      const grow = stag(dict, i, H, 3);
      let col = mix('#b4bfcc', RIGHT, isM ? score : 0);
      if (lit && rebuild > 0) col = '#ffffff';
      let op = grow;
      if (i === DEAD) op *= 1 - smooth(dead);
      const dim = (rebuild > 0 || truth > 0) && !lit ? 0.35 : 1;
      if (op * dim <= 0.01) continue;
      arrows.push(
        <Arrow key={i} x1={cx} y1={cy} x2={cx + d[0] * u * grow} y2={cy - d[1] * u * grow} color={col} w={(isM && score > 0 ? 7 : 5) * sc} opacity={op * dim} glow={isM && score > 0.5} />,
      );
    }
  }

  // the split of one dot into its features
  const sp = CLOUD[SAMPLE];
  const splitArrows: ReactNode[] = [];
  if (split > 0) {
    let x = cx;
    let y = cy;
    sp.fired.forEach((fd, n) => {
      const p = clamp01(split * 2 - n);
      const nx = x + DIRS[fd.j][0] * fd.amp * u * p;
      const ny = y - DIRS[fd.j][1] * fd.amp * u * p;
      splitArrows.push(<Arrow key={n} x1={x} y1={y} x2={nx} y2={ny} color="#fbd38d" w={5} glow={false} />);
      x = nx;
      y = ny;
    });
  }

  const hidOp = hidden * (0.75 + 0.25 * bump(apart));
  const matchLine = (v: number) => XL + 24 + ((v - 0.96) / 0.04) * 360;
  const sampleX = X(P);
  const sampleY = Y(P);
  const live = 1 - l7Out * 0;

  return (
    <g>
      <Plane id="explained-mech-interp-3-plane" cx={cx} cy={cy} r={r} grow={disc} spin={spin} axisOpacity={axes} />
      {axes > 0 && l0Out < 1 && (
        <g opacity={axes * (1 - l0Out)}>
          <Txt x={cx - r - 14} y={cy + 8} size={22} anchor="end" color={SOFT} weight={500}>dimension 1</Txt>
          <Txt x={cx - 16} y={cy - r + 4} size={22} anchor="end" color={SOFT} weight={500}>dimension 2</Txt>
        </g>
      )}

      {/* the five hidden directions: dashed lines through the middle */}
      {hidden > 0 &&
        DIRS.map((d, j) => {
          const L = (r - 12) * hidden;
          return (
            <g key={j}>
              <line x1={cx - d[0] * L} y1={cy + d[1] * L} x2={cx + d[0] * L} y2={cy - d[1] * L} stroke="#f1f5f9" strokeWidth={2.4} strokeDasharray="9 8" opacity={hidOp} />
              {k < 0.3 && (
                <Txt x={cx + d[0] * (r + 30)} y={Math.max(62, Math.min(560, cy - d[1] * (r + 30) + 8))} size={22} anchor="middle" color={SOFT} weight={600} opacity={hidden * (1 - l1Out) * (1 - k * 3)}>
                  {`hidden ${j + 1}`}
                </Txt>
              )}
            </g>
          );
        })}

      {dots}
      {arrows}
      {splitArrows}

      {/* the instruction: rebuild the dot from two slots */}
      <ChainPath chain={FIRST} u={rebuild} cx={cx} cy={cy} sc={u} color="#ffffff" at={SAE.snaps[0]} />
      <ChainPath chain={DENSE_CODES[0] ?? []} u={denseA} cx={cx} cy={cy} sc={u} color="#fbd38d" at={SAE.final} />
      <ChainPath chain={DENSE_CODES[1] ?? []} u={denseB} cx={cx} cy={cy} sc={u} color="#f6ad55" at={SAE.final} />
      <ChainPath chain={TRUE_CODE} u={truth} cx={cx} cy={cy} sc={u} color={RIGHT} at={SAE.final} />
      {(rebuild > 0 || denseA > 0 || denseB > 0 || truth > 0) && <circle cx={sampleX} cy={sampleY} r={13} fill="none" stroke="#ffffff" strokeWidth={2.5} />}
      {truth > 0.8 && <Check x={sampleX + 40} y={sampleY - 4} s={1.1} draw={clamp01((truth - 0.8) * 5)} />}

      {/* unused slot */}
      {died > 0 && died < 1 && (
        <Txt x={cx + 30} y={cy + 44} size={24} color={WRONG} opacity={bump(died)}>unused</Txt>
      )}

      {/* question mark */}
      {qmark > 0 && (
        <text x={cx} y={cy + 52} textAnchor="middle" fontSize={150} fontWeight={800} fill="#ffffff" opacity={qmark * 0.92} stroke="#070b14" strokeWidth={6} paintOrder="stroke">
          ?
        </text>
      )}

      {/* ── right-hand column ── */}
      <g opacity={1 - l0Out}>
        <g opacity={rs}>
          <Txt x={XL} y={110} size={34}>residual stream</Txt>
          <Txt x={XL} y={144} size={22} color={DIM} weight={500}>= the numbers a model passes along</Txt>
        </g>
        <g opacity={n400}>
          <Txt x={XL} y={250} size={96} weight={700} family={mono}>400</Txt>
          <Txt x={XL} y={290} size={26} color={SOFT} weight={500}>activations, our example</Txt>
        </g>
        <g opacity={split}>
          <Txt x={XL} y={370} size={28} color="#fbd38d">each dot = a sum</Txt>
          <Txt x={XL} y={404} size={24} color={SOFT} weight={500}>of the features that fired</Txt>
        </g>
      </g>
      <g opacity={1 - l1Out}>
        <g opacity={built}>
          <Txt x={XL} y={110} size={34}>5 hidden directions</Txt>
          <Txt x={XL} y={146} size={24} color={SOFT} weight={500}>we built them</Txt>
        </g>
        {grid > 0 && (
          <g opacity={clamp01(grid * 2)}>
            {Array.from({ length: 100 }, (_, i) => {
              const on = i < Math.round(12 * grid);
              return <rect key={i} x={XL + 24 + (i % 10) * 21} y={210 + Math.floor(i / 10) * 21} width={17} height={17} rx={3} fill={on ? '#dbe4ef' : '#26303d'} />;
            })}
            <Txt x={XL + 256} y={276} size={72} weight={700} family={mono}>12%</Txt>
            <Txt x={XL + 258} y={312} size={24} color={SOFT} weight={500}>of the time,</Txt>
            <Txt x={XL + 258} y={340} size={24} color={SOFT} weight={500}>each one is on</Txt>
          </g>
        )}
      </g>

      {/* line 2 & 3: the autoencoder */}
      <g opacity={1 - l3Out}>
        <g opacity={sae}>
          <Txt x={XL} y={100} size={36} color="#e6edf6">sparse autoencoder</Txt>
          <Txt x={XL} y={134} size={22} color={DIM} weight={500}>hidden ones each on 12% of the time</Txt>
        </g>
        <g opacity={dict}>
          <Txt x={XL} y={222} size={72} weight={700} family={mono}>10</Txt>
          <Txt x={XL + 96} y={196} size={28}>dictionary slots</Txt>
          <Txt x={XL + 96} y={228} size={24} color={SOFT} weight={500} opacity={twice}>= 2 × 5 hidden</Txt>
          <Txt x={XL} y={262} size={22} color={DIM} weight={500}>dictionary = directions to build from</Txt>
        </g>
      </g>
      <g opacity={1 - l3Out * 0 - (stepU > 0 ? 1 : 0) * 0}>
        <g opacity={rebuild > 0 ? 1 : sparseW * (1 - stepU)}>
          <Txt x={XL} y={340} size={28} opacity={rebuild > 0 ? 1 : 1}>goal: rebuild each dot</Txt>
          <Txt x={XL} y={374} size={28}>with as few slots as possible</Txt>
          <Txt x={XL} y={430} size={30} color={RIGHT} opacity={sparseW}>sparse = few in use</Txt>
        </g>
      </g>
      <g opacity={stepU * (1 - l3Out)}>
        <Txt x={XL} y={350} size={44} weight={700} family={mono}>{`step ${Math.round(steps).toLocaleString('en-US')}`}</Txt>
        <Txt x={XL} y={382} size={22} color={DIM} weight={500}>our run, 0 → 8,000</Txt>
        <Txt x={XL} y={432} size={26} opacity={nolab}>no labels given</Txt>
        <Txt x={XL} y={468} size={22} color={SOFT} weight={500} opacity={tax}>tax = a penalty for using many slots</Txt>
      </g>

      {/* line 4: the score */}
      <g opacity={score * (1 - l4Out)}>
        <Txt x={XL} y={100} size={28} color={RIGHT}>5 hidden directions,</Txt>
        <Txt x={XL} y={134} size={28} color={RIGHT}>5 matching arrows</Txt>
        {nline > 0 && (
          <g opacity={nline}>
            <line x1={matchLine(0.96)} y1={230} x2={matchLine(1.0)} y2={230} stroke={DIM} strokeWidth={2} />
            <line x1={matchLine(0.96)} y1={210} x2={matchLine(0.96)} y2={252} stroke="#ffffff" strokeWidth={3} />
            <Txt x={matchLine(0.96)} y={200} size={22} anchor="middle" color={SOFT}>0.96</Txt>
            <Txt x={matchLine(1.0)} y={200} size={22} anchor="middle" color={SOFT}>1.00</Txt>
            {MATCH_COS.map((c, j) => {
              const x = matchLine(lerp(0.96, c, smooth(nline)));
              const best = c === Math.max(...MATCH_COS);
              return <circle key={j} cx={x} cy={230} r={best ? 9 + 4 * perfect : 8} fill={RIGHT} stroke="#ffffff" strokeWidth={best ? 2 * perfect : 0} />;
            })}
            <Txt x={XL} y={300} size={26}>{`lowest match ${LOW}`}</Txt>
            <Txt x={XL} y={336} size={26} color={perfect > 0 ? RIGHT : '#e6edf6'} opacity={perfect}>{`best match ${BEST}`}</Txt>
          </g>
        )}
        <g opacity={died}>
          <Txt x={XL} y={410} size={34}>{`${N_ALIVE} of ${H} slots in use`}</Txt>
        </g>
        <Txt x={XL} y={456} size={22} color={DIM} weight={500} opacity={nline}>numbers from this run, not a paper</Txt>
      </g>

      {/* line 5: why the tax works */}
      <g opacity={1 - l5Out}>
        <g opacity={denseLbl}>
          <Txt x={XL} y={100} size={30} color="#fbd38d">dense code:</Txt>
          <Txt x={XL} y={136} size={26} color={SOFT} weight={500}>many slots, many ways</Txt>
        </g>
        <g opacity={clamp01(truth * 3)}>
          <Txt x={XL} y={220} size={30} color={RIGHT}>sparsest code:</Txt>
          <Txt x={XL} y={256} size={26} color={SOFT} weight={500}>often the true one</Txt>
        </g>
        <g opacity={apart}>
          <Txt x={XL} y={330} size={22} color={DIM} weight={500}>needs sparse, not-too-alike features</Txt>
        </g>
        {/* the code: one bar per slot */}
        {(denseA > 0 || denseB > 0 || truth > 0) && (
          <g>
            {Array.from({ length: H }, (_, i) => {
              const chain = truth > 0 ? TRUE_CODE : denseB > 0 ? DENSE_CODES[1] ?? [] : DENSE_CODES[0] ?? [];
              const u0 = truth > 0 ? truth : denseB > 0 ? denseB : denseA;
              const c = chain.find((x) => x.slot === i)?.c ?? 0;
              const h = Math.min(80, c * 60) * u0;
              return (
                <g key={i}>
                  <rect x={XL + i * 34} y={470 - h} width={24} height={h} rx={4} fill={truth > 0 ? RIGHT : '#fbd38d'} />
                  <rect x={XL + i * 34} y={472} width={24} height={4} rx={2} fill="#56667c" />
                </g>
              );
            })}
            <Txt x={XL + 350} y={470} size={24} color={SOFT} weight={600}>
              {`${(truth > 0 ? TRUE_CODE : denseB > 0 ? DENSE_CODES[1] ?? [] : DENSE_CODES[0] ?? []).length} of 10 on`}
            </Txt>
          </g>
        )}
      </g>

      {/* line 6: names from a real language model */}
      {entries > 0 && (
        <g opacity={1 - l6Out}>
          <Txt x={500} y={110} size={24} color={DIM} weight={500} opacity={entries}>features from a real language model:</Txt>
          {NAMES.map((n, i) => {
            const p = clamp01(names - i);
            const e = stag(entries, i, 3, 1);
            const y = 200 + i * 110;
            return (
              <g key={i}>
                <line x1={500} y1={y - 10} x2={lerp(500, 540, e)} y2={y - 10} stroke={RIGHT} strokeWidth={6} strokeLinecap="round" opacity={e} />
                <circle cx={548} cy={y - 10} r={8 + 3 * bump(p)} fill={RIGHT} opacity={e} />
                <Txt x={574} y={y} size={32} color="#e6edf6" opacity={p}>{n}</Txt>
              </g>
            );
          })}
          <Txt x={500} y={490} size={22} color={DIM} weight={500} opacity={clamp01(names - 2)}>names from published work, not from our small run</Txt>
        </g>
      )}

      {/* line 7: unmixed, but used? */}
      <g opacity={1 - l7Out}>
        <Seal x={XL + 90} y={130} r={48} state="yes" color={RIGHT} opacity={seal1} />
        <Txt x={XL + 90} y={214} size={28} anchor="middle" color={RIGHT} opacity={seal1}>unmixed</Txt>
        <Seal x={XL + 320} y={130} r={48} state="open" color="#b8c2cf" opacity={seal2} pulse={seal2 > 0 ? 0.5 + 0.5 * Math.sin(life * 3) : 0} />
        <Txt x={XL + 320} y={214} size={28} anchor="middle" color={SOFT} opacity={seal2}>used by</Txt>
        <Txt x={XL + 320} y={246} size={28} anchor="middle" color={SOFT} opacity={seal2}>the model?</Txt>
        {testIt > 0 && (
          <g opacity={clamp01(testIt * 2)}>
            <path d={`M ${XL + 320} 320 L ${XL + 320} ${lerp(320, 268, testIt)}`} stroke="#ffffff" strokeWidth={3} strokeDasharray="8 6" />
            {testIt > 0.95 && <path d={`M ${XL + 310} 280 L ${XL + 320} 266 L ${XL + 330} 280`} fill="none" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />}
            <Txt x={XL + 320} y={354} size={28} anchor="middle">test it: next</Txt>
          </g>
        )}
        <Txt x={XL} y={440} size={22} color={DIM} weight={500} opacity={seal2}>a bigger dictionary splits features</Txt>
      </g>

      {/* line 8 */}
      <g opacity={closing * live}>
        <Txt x={XL} y={130} size={30} color={RIGHT}>5 hidden directions,</Txt>
        <Txt x={XL} y={166} size={30} color={RIGHT}>5 matches</Txt>
        <Txt x={XL} y={260} size={60} weight={700} family={mono}>≥ 0.96</Txt>
        <Txt x={XL} y={296} size={24} color={SOFT} weight={500}>match, our run</Txt>
        <Txt x={XL} y={370} size={34}>{`${N_ALIVE} of ${H} in use`}</Txt>
      </g>
      <g opacity={few}>
        <Txt x={XL} y={460} size={26} color={SOFT}>few active entries per activation</Txt>
      </g>
    </g>
  );
}
export const vizScene = () => scene;

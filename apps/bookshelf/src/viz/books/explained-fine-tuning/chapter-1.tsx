// Fine-Tuning, chapter 1: one 16 by 16 update matrix, made by subtracting old weights from new, really decomposed by
// a Jacobi SVD into sixteen strength arrows, rebuilt from rank 1, 2 and 4 strips B and A, then shrunk to a speck in
// the corner of a 4096-wide layer whose two thin amber edges hold 0.4% of the numbers.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  DIM,
  ERROR_HI,
  FrozenBlock,
  GpuCard,
  INK,
  Label,
  NUDGE,
  NUDGE_HI,
  WEIGHT,
  WEIGHT_DEEP,
  clamp,
  fmt,
  lerp,
  mix,
  signed,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-fine-tuning-1';

// ───────────────────────── the matrix (made up on purpose) ─────────────────────────

const D = 16;
const rand = mulberry32(21);
const g = gaussian(rand);
const vec = (): number[] => Array.from({ length: D }, () => g());
const u1 = vec();
const v1 = vec();
const u2 = vec();
const v2 = vec();
/** the update: two strong directions plus noise */
const DW: number[][] = Array.from({ length: D }, (_, i) =>
  Array.from({ length: D }, (_, j) => 0.5 * u1[i] * v1[j] + 0.25 * u2[i] * v2[j] + 0.06 * g()),
);
const MAX = Math.max(...DW.flat().map(Math.abs));

/** old weights, only to have something grey to subtract from (their own seed) */
const g0 = gaussian(mulberry32(7));
const W0: number[][] = Array.from({ length: D }, () => Array.from({ length: D }, () => g0()));
const greyOf = (w: number) => mix(WEIGHT_DEEP, WEIGHT, clamp(0.42 + 0.2 * w, 0.08, 0.92));
const OLD_GREY = W0.map((r) => r.map(greyOf));
const NEW_GREY = W0.map((r, i) => r.map((w, j) => greyOf(w + (0.9 * DW[i][j]) / MAX)));

/** One-sided Jacobi on the rows: rotate pairs of rows until every pair is orthogonal. The row lengths are then the
 *  singular values. Snapshots every few rotations so the scene can replay the sweeps. */
const JAC = (() => {
  const R = DW.map((r) => [...r]);
  const snaps: number[][][] = [R.map((r) => [...r])];
  const pairs: [number, number][] = [[0, 1]];
  let rot = 0;
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < D - 1; p++) {
      for (let q = p + 1; q < D; q++) {
        let app = 0;
        let aqq = 0;
        let apq = 0;
        for (let j = 0; j < D; j++) {
          app += R[p][j] * R[p][j];
          aqq += R[q][j] * R[q][j];
          apq += R[p][j] * R[q][j];
        }
        off = Math.max(off, Math.abs(apq) / Math.sqrt(app * aqq + 1e-30));
        if (Math.abs(apq) > 1e-15) {
          const tau = (aqq - app) / (2 * apq);
          const t = (tau >= 0 ? 1 : -1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
          const c = 1 / Math.sqrt(1 + t * t);
          const s = c * t;
          for (let j = 0; j < D; j++) {
            const a = R[p][j];
            const b = R[q][j];
            R[p][j] = c * a - s * b;
            R[q][j] = s * a + c * b;
          }
        }
        rot++;
        if (rot % 6 === 0) {
          snaps.push(R.map((r) => [...r]));
          pairs.push([p, q]);
        }
      }
    }
    if (off < 1e-10) break;
  }
  snaps.push(R.map((r) => [...r]));
  pairs.push([0, 1]);
  const norms = R.map((r) => Math.hypot(...r));
  const order = [...norms.keys()].sort((a, b) => norms[b] - norms[a]);
  /** rank of each final row in the sorted order */
  const place = new Array<number>(D);
  order.forEach((row, k) => (place[row] = k));
  return { snaps, pairs, norms, order, place, S: order.map((r) => norms[r]) };
})();
const S = JAC.S;

/** The full SVD (columns), for the factors B and A. */
const SVD = (() => {
  const U = DW.map((r) => [...r]);
  const V: number[][] = Array.from({ length: D }, (_, i) => Array.from({ length: D }, (_, j): number => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < D - 1; p++) {
      for (let q = p + 1; q < D; q++) {
        let app = 0;
        let aqq = 0;
        let apq = 0;
        for (let i = 0; i < D; i++) {
          app += U[i][p] * U[i][p];
          aqq += U[i][q] * U[i][q];
          apq += U[i][p] * U[i][q];
        }
        off = Math.max(off, Math.abs(apq));
        if (Math.abs(apq) < 1e-14) continue;
        const tau = (aqq - app) / (2 * apq);
        const t = (tau >= 0 ? 1 : -1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const sn = c * t;
        for (let i = 0; i < D; i++) {
          const a = U[i][p];
          const b = U[i][q];
          U[i][p] = c * a - sn * b;
          U[i][q] = sn * a + c * b;
          const va = V[i][p];
          const vb = V[i][q];
          V[i][p] = c * va - sn * vb;
          V[i][q] = sn * va + c * vb;
        }
      }
    }
    if (off < 1e-13) break;
  }
  const n = Array.from({ length: D }, (_, j) => Math.hypot(...U.map((r) => r[j])));
  const idx = [...n.keys()].sort((a, b) => n[b] - n[a]);
  return {
    S: idx.map((k) => n[k]),
    U: U.map((r) => idx.map((k) => r[k] / n[k])),
    V: V.map((r) => idx.map((k) => r[k])),
  };
})();
/** B column k and A row k: √σ times the direction */
const Bf = Array.from({ length: 4 }, (_, k) => SVD.U.map((r) => r[k] * Math.sqrt(SVD.S[k])));
const Af = Array.from({ length: 4 }, (_, k) => SVD.V.map((r) => r[k] * Math.sqrt(SVD.S[k])));
const FMAX = Math.max(...Bf.flat().map(Math.abs), ...Af.flat().map(Math.abs));
/** component k of the update */
const COMP = Array.from({ length: 4 }, (_, k) => Bf[k].map((b) => Af[k].map((a) => b * a)));
const rankWeights = (r: number) => [1, clamp(r - 1), clamp((r - 2) / 2), clamp((r - 2) / 2)];
const RES1_MAX = Math.max(...DW.flat().map((v, n) => Math.abs(v - COMP[0][Math.floor(n / D)][n % D])));

// ───────────────────────── layout ─────────────────────────

type Lay = { x: number; y: number; c: number };
const L_NEW: Lay = { x: 200, y: 140, c: 20 };
const L_OLD: Lay = { x: 760, y: 140, c: 20 };
const L_MID: Lay = { x: 432, y: 84, c: 26 };
const L_LEFT: Lay = { x: 70, y: 128, c: 22 };
const L_COPY: Lay = { x: 474, y: 128, c: 22 };
const L_TRUTH: Lay = { x: 70, y: 168, c: 20 };
const BAR_LEN = 660;
const P0 = { x: 560, y: 168 }; // the product grid (rank r copy)
const PC = 20;
const RX = 900; // readout column
const ROW_Y = [252, 352, 452];
const ERRS = ['41%', '9%', '6.6%'];
const ERRV = [0.413, 0.089, 0.066];
// the layer at scale
const SQ = { x: 150, y: 92, size: 416 };
const SPECK_C = SQ.size / 4096;

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const lay = tl.channel<Lay>('lay', L_NEW);
  const layOld = tl.channel<Lay>('layOld', L_OLD);
  const pairIn = tl.channel('pairIn', 0);
  const nudge = tl.channel('nudge', 0);
  const minus = tl.channel('minus', 0);
  const oldOut = tl.channel('oldOut', 1);
  const color = tl.channel('color', 0);
  const name = tl.channel('name', 0);
  const tag = tl.channel('tag', 0);
  const brk = tl.channel('brk', 0);
  const count = tl.channel('count', 0);
  const countOut = tl.channel('countOut', 1);
  const lens = tl.channel('lens', 0);
  const lensOn = tl.channel('lensOn', 0);
  const copy = tl.channel<Lay>('copy', L_LEFT);
  const copyOn = tl.channel('copyOn', 0);
  const svdName = tl.channel('svdName', 0);
  const rot = tl.channel('rot', 0);
  const sort = tl.channel('sort', 0);
  const bars = tl.channel('bars', 0);
  const dirName = tl.channel('dirName', 0);
  const amber = tl.channel('amber', 0);
  const bet = tl.channel('bet', 0);
  const betFew = tl.channel('betFew', 0);
  const weak = tl.channel('weak', 1);
  const greyOut = tl.channel('greyOut', 1);
  const sig2Out = tl.channel('sig2Out', 1);
  const toB = tl.channel('toB', 0);
  const aGrow = tl.channel('aGrow', 0);
  const oneDir = tl.channel('oneDir', 0);
  const prod = tl.channel('prod', 0);
  const rank = tl.channel('rank', 1);
  const wash = tl.channel('wash', 0);
  const rows = tl.channel<number[]>('rows', [0, 0, 0]);
  const nums = tl.channel<number[]>('nums', [0, 0, 0]);
  const pair = tl.channel('pair', 0);
  const fly = tl.channel('fly', 0);
  const flyName = tl.channel('flyName', 0);
  const detail = tl.channel('detail', 1);
  const zoom = tl.channel('zoom', 0);
  const sqName = tl.channel('sqName', 0);
  const big = tl.channel('big', 0);
  const strips = tl.channel('strips', 0);
  const small = tl.channel('small', 0);
  const pct = tl.channel('pct', 0);
  const gpu = tl.channel('gpu', 0);
  const lock = tl.channel('lock', 0);
  const glow = tl.channel('glow', 0);
  const nudgeName = tl.channel('nudgeName', 0);
  const scaleOut = tl.channel('scaleOut', 1);
  const thisM = tl.channel('thisM', 0);
  const atScale = tl.channel('atScale', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · old and new weights, the nudge, the subtraction
  tl.tween(pairIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(nudge, 1, { at: voice.on(0, 'nudges'), dur: 1.0, ease: ease.move });
  tl.tween(minus, 1, { at: voice.on(0, 'Subtract'), dur: 0.4, ease: ease.enter });
  const mergeAt = voice.on(0, 'old') + 0.1;
  tl.tween(lay, L_MID, { at: mergeAt, dur: 1.4, ease: ease.move });
  tl.tween(layOld, L_MID, { at: mergeAt, dur: 1.4, ease: ease.move });
  tl.tween(minus, 0, { at: mergeAt + 0.9, dur: 0.4, ease: ease.move });
  tl.tween(oldOut, 0, { at: voice.on(0, 'and you get'), dur: 0.8, ease: ease.move });
  tl.tween(color, 1, { at: voice.on(0, 'and you get'), dur: 1.6, ease: ease.move });
  tl.tween(name, 1, { at: voice.on(0, 'update') - 0.1, dur: 0.5, ease: ease.enter });

  // 1 · sixteen by sixteen, 256, made up, how much structure?
  tl.tween(tag, 1, { at: voice.on(1, 'made-up'), dur: 0.5, ease: ease.enter });
  tl.tween(brk, 1, { at: voice.on(1, 'sixteen'), dur: 0.6, ease: ease.enter });
  tl.tween(count, 1, { at: voice.on(1, 'sixteen:') + 0.45, dur: voice.after(1, 'six') - voice.on(1, 'sixteen:') - 0.45, ease: ease.linear });
  tl.tween(lensOn, 1, { at: voice.on(1, 'How'), dur: 0.5, ease: ease.enter });
  tl.tween(lens, 1, { at: voice.on(1, 'How'), dur: 3.2, ease: ease.move });
  tl.tween(lensOn, 0, { at: voice.at(2) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(brk, 0, { at: voice.at(2) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(countOut, 0, { at: voice.at(2) + 0.2, dur: 0.5, ease: ease.move });

  // 2 · the SVD: a copy is rotated, its rows sorted and squeezed into sixteen strength arrows
  const svdAt = voice.on(2, 'singular');
  tl.tween(lay, L_LEFT, { at: svdAt, dur: 1.1, ease: ease.move });
  tl.tween(copy, L_LEFT, { at: 0, dur: 0 });
  tl.set(copyOn, 1, svdAt);
  tl.tween(copy, L_COPY, { at: svdAt, dur: 1.2, ease: ease.move });
  tl.tween(svdName, 1, { at: svdAt + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(rot, 1, { at: voice.on(2, 'really'), dur: voice.after(2, 'sweeps') - voice.on(2, 'really'), ease: ease.move });
  tl.tween(sort, 1, { at: voice.after(2, 'sweeps') + 0.05, dur: 0.8, ease: ease.move });
  tl.tween(bars, 1, { at: voice.on(2, 'bars') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(svdName, 0, { at: voice.on(2, 'sixteen') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(dirName, 1, { at: voice.on(2, 'sixteen'), dur: 0.5, ease: ease.enter });

  // 3 · two tower over the rest
  tl.tween(amber, 1, { at: voice.on(3, 'tower'), dur: 0.6, ease: ease.enter });
  tl.tween(bet, 1, { at: voice.on(3, 'bet'), dur: 0.5, ease: ease.enter });
  tl.tween(betFew, 1, { at: voice.on(3, 'a few'), dur: 0.5, ease: ease.enter });
  tl.tween(weak, 0.45, { at: voice.on(3, 'the rest'), dur: 0.8, ease: ease.move });

  // 4 · keep the top: B times A, the rank 1 copy next to the truth
  tl.tween(greyOut, 0, { at: voice.on(4, 'keep'), dur: 0.6, ease: ease.move });
  tl.tween(bet, 0, { at: voice.on(4, 'keep'), dur: 0.5, ease: ease.move });
  tl.tween(dirName, 0, { at: voice.on(4, 'keep'), dur: 0.5, ease: ease.move });
  tl.tween(lay, L_TRUTH, { at: voice.on(4, 'Write'), dur: 1.0, ease: ease.move });
  tl.tween(sig2Out, 0, { at: voice.on(4, 'Write'), dur: 0.5, ease: ease.move });
  tl.tween(toB, 1, { at: voice.on(4, 'tall'), dur: 1.0, ease: ease.move });
  tl.tween(aGrow, 1, { at: voice.on(4, 'short'), dur: 0.9, ease: ease.move });
  tl.tween(oneDir, 1, { at: voice.on(4, 'rank'), dur: 0.4, ease: ease.enter });
  tl.tween(oneDir, 0, { at: voice.after(4, 'each') + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(prod, 1, { at: voice.on(4, 'Here') + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(rows, [1, 0, 0], { at: voice.on(4, 'reconstruction'), dur: 0.5, ease: ease.enter });

  // 5 · rank 1 misses 41%, rank 2 misses 9%
  tl.tween(wash, 1, { at: voice.on(5, 'misses'), dur: 0.6, ease: ease.enter });
  tl.tween(nums, [1, 0, 0], { at: voice.on(5, 'forty'), dur: 0.5, ease: ease.enter });
  tl.tween(rank, 2, { at: voice.on(5, 'rank'), dur: 1.3, ease: ease.move });
  tl.tween(rows, [1, 1, 0], { at: voice.on(5, 'rank'), dur: 0.5, ease: ease.enter });
  tl.tween(nums, [1, 1, 0], { at: voice.on(5, 'nine'), dur: 0.5, ease: ease.enter });

  // 6 · rank 4: 6.6%, and 128 numbers, half of 256
  tl.tween(rank, 4, { at: voice.on(6, 'Rank'), dur: 1.2, ease: ease.move });
  tl.tween(rows, [1, 1, 1], { at: voice.on(6, 'Rank'), dur: 0.5, ease: ease.enter });
  tl.tween(nums, [1, 1, 1], { at: voice.on(6, 'under'), dur: 0.5, ease: ease.enter });
  tl.tween(pair, 1, { at: voice.on(6, 'two'), dur: 0.4, ease: ease.enter });
  tl.tween(pair, 0, { at: voice.on(6, 'half') + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(fly, 1, { at: voice.on(6, 'half') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(flyName, 1, { at: voice.on(6, 'half') + 0.6, dur: 0.5, ease: ease.enter });

  // 7 · to scale: the grid shrinks to a speck in a 4096-wide layer
  const scaleAt = voice.on(7, 'scale');
  tl.tween(detail, 0, { at: scaleAt - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(zoom, 1, { at: scaleAt + 0.3, dur: voice.on(7, 'four') + 0.5 - scaleAt, ease: ease.move });
  tl.tween(sqName, 1, { at: voice.on(7, 'four'), dur: 0.5, ease: ease.enter });
  tl.tween(big, 1, { at: voice.on(7, 'full update'), dur: voice.after(7, 'million') - voice.on(7, 'full update'), ease: ease.enter });
  tl.tween(strips, 1, { at: voice.on(7, 'Rank'), dur: 1.0, ease: ease.draw });
  tl.tween(small, 1, { at: voice.on(7, 'sixty') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(pct, 1, { at: voice.on(7, 'four#2'), dur: 0.6, ease: ease.enter });

  // 8 · one graphics card; freeze the mountain, learn only the nudge
  tl.tween(pct, 0, { at: voice.at(8) - 0.2, dur: 0.5, ease: ease.move }); // that share is this layer's, not the big model's
  tl.tween(gpu, 1, { at: voice.on(8, 'one'), dur: 0.6, ease: ease.enter });
  tl.tween(lock, 1, { at: voice.on(8, 'freeze'), dur: 0.5, ease: ease.pop });
  tl.tween(glow, 1, { at: voice.on(8, 'learn'), dur: 0.5, ease: ease.enter });
  tl.tween(nudgeName, 1, { at: voice.on(8, 'learn'), dur: 0.5, ease: ease.enter });

  // 9 · a thin slice; this matrix and at scale
  tl.tween(scaleOut, 0, { at: voice.at(9) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(lock, 0, { at: voice.at(9) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(glow, 0.35, { at: voice.at(9) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(glow, 1.6, { at: voice.on(9, 'thin'), dur: 0.7, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.after(9, 'space') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(thisM, 1, { at: voice.on(9, 'On this'), dur: 0.5, ease: ease.enter });
  tl.tween(atScale, 1, { at: voice.on(9, 'At scale'), dur: 0.6, ease: ease.move });
  tl.tween(pct, 1, { at: voice.on(9, 'At scale'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, lay, layOld, pairIn, nudge, minus, oldOut, color, name, tag, brk, count, countOut, lens, lensOn, copy,
    copyOn, svdName, rot, sort, bars, dirName, amber, bet, betFew, weak, greyOut, sig2Out, toB, aGrow, oneDir, prod, rank, wash,
    rows, nums, pair, fly, flyName, detail, zoom, sqName, big, strips, small, pct, gpu, lock, glow, nudgeName, scaleOut,
    thisM, atScale,
  };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────

function Sheen({ x, y, w, h, life, id }: { x: number; y: number; w: number; h: number; life: number; id: string }) {
  const off = ((life * 0.09) % 1.6) - 0.3;
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset={Math.max(0, off - 0.18)} stopColor="#ffffff" stopOpacity={0} />
          <stop offset={clamp(off)} stopColor="#ffffff" stopOpacity={0.1} />
          <stop offset={Math.min(1, off + 0.18)} stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={`url(#${id})`} pointerEvents="none" />
    </>
  );
}

function GreyGrid({ l, fill, opacity }: { l: Lay; fill: (i: number, j: number) => string; opacity: number }) {
  if (opacity < 0.01) return null;
  const gap = l.c * 0.12;
  return (
    <g opacity={opacity}>
      {Array.from({ length: D * D }, (_, n) => {
        const i = Math.floor(n / D);
        const j = n % D;
        return <rect key={n} x={l.x + j * l.c} y={l.y + i * l.c} width={l.c - gap} height={l.c - gap} rx={l.c * 0.2} fill={fill(i, j)} />;
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const lay = s.get(scene.lay);
  const layOld = s.get(scene.layOld);
  const pairIn = s.get(scene.pairIn);
  const nudge = s.get(scene.nudge);
  const minus = s.get(scene.minus);
  const oldOut = s.get(scene.oldOut);
  const color = s.get(scene.color);
  const name = s.get(scene.name);
  const tag = s.get(scene.tag);
  const brk = s.get(scene.brk);
  const count = s.get(scene.count);
  const countOut = s.get(scene.countOut);
  const lens = s.get(scene.lens);
  const lensOn = s.get(scene.lensOn);
  const copy = s.get(scene.copy);
  const copyOn = s.get(scene.copyOn);
  const svdName = s.get(scene.svdName);
  const rot = s.get(scene.rot);
  const sort = s.get(scene.sort);
  const bars = s.get(scene.bars);
  const dirName = s.get(scene.dirName);
  const amber = s.get(scene.amber);
  const bet = s.get(scene.bet);
  const betFew = s.get(scene.betFew);
  const weak = s.get(scene.weak);
  const greyOut = s.get(scene.greyOut);
  const sig2Out = s.get(scene.sig2Out);
  const toB = s.get(scene.toB);
  const aGrow = s.get(scene.aGrow);
  const oneDir = s.get(scene.oneDir);
  const prod = s.get(scene.prod);
  const rank = s.get(scene.rank);
  const wash = s.get(scene.wash);
  const rows = s.get(scene.rows);
  const nums = s.get(scene.nums);
  const pair = s.get(scene.pair);
  const fly = s.get(scene.fly);
  const flyName = s.get(scene.flyName);
  const detail = s.get(scene.detail);
  const zoom = s.get(scene.zoom);
  const sqName = s.get(scene.sqName);
  const big = s.get(scene.big);
  const strips = s.get(scene.strips);
  const small = s.get(scene.small);
  const pct = s.get(scene.pct);
  const gpu = s.get(scene.gpu);
  const lock = s.get(scene.lock);
  const glow = s.get(scene.glow);
  const nudgeName = s.get(scene.nudgeName);
  const scaleOut = s.get(scene.scaleOut);
  const thisM = s.get(scene.thisM);
  const atScale = s.get(scene.atScale);

  // the main grid shrinks toward the speck as the camera pulls back (log scale)
  const zc = Math.exp(lerp(Math.log(L_TRUTH.c), Math.log(SPECK_C), zoom));
  const g0 = zoom > 0 ? { x: lerp(L_TRUTH.x, SQ.x, smooth(zoom * 1.4)), y: lerp(L_TRUTH.y, SQ.y, smooth(zoom * 1.4)), c: zc } : lay;
  const gw = g0.c * D;
  const merged = span(nudge, 0, 1);
  const pulse = Math.sin(Math.PI * merged);

  // rank-r copy
  const wts = rankWeights(rank);
  const prodVal = (i: number, j: number) => COMP.reduce((a, C, k) => a + wts[k] * C[i][j], 0);

  const rowsOn = rows;

  // ── soft light behind whatever is the subject ──
  const glowX = zoom > 0.5 ? SQ.x + SQ.size / 2 : g0.x + gw / 2;
  const glowY = zoom > 0.5 ? SQ.y + SQ.size / 2 : g0.y + gw / 2;

  // ── the big square (layer at scale) ──
  const sqSide = 4096 * zc;
  const sqOp = zoom <= 0 ? 0 : span(zoom, 0.05, 0.4);
  const dot = (() => {
    let t = zc;
    while (t < 12) t *= 2;
    return t;
  })();

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3d6f9e" stopOpacity={0.22} />
          <stop offset="100%" stopColor="#3d6f9e" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={glowX} cy={glowY} rx={420} ry={340} fill={`url(#${ID}-halo)`} />

      {/* ── 7-9 · the 4096-wide layer ── */}
      {sqOp > 0.01 && (
        <g>
          <FrozenBlock
            id={`${ID}-layer`}
            x={g0.x}
            y={g0.y}
            size={sqSide}
            strip={0}
            lock={0}
            opacity={sqOp}
            dot={dot}
          />
          {/* the strips: rank 8 along the left and top edges, drawn to scale (8 of 4096) with a soft halo */}
          {strips > 0.01 && (
            <g>
              <rect x={SQ.x - 7} y={SQ.y - 7} width={(SQ.size + 7) * strips + 7} height={14} rx={7} fill={NUDGE} opacity={0.16 + 0.14 * glow} />
              <rect x={SQ.x - 7} y={SQ.y - 7} width={14} height={(SQ.size + 7) * strips + 7} rx={7} fill={NUDGE} opacity={0.16 + 0.14 * glow} />
              {glow > 0.01 && (
                <g opacity={clamp(glow - 0.2)}>
                  <rect x={SQ.x - 16} y={SQ.y - 16} width={SQ.size + 32} height={32} rx={16} fill={NUDGE} opacity={0.08 + 0.05 * Math.sin(life * 3)} />
                  <rect x={SQ.x - 16} y={SQ.y - 16} width={32} height={SQ.size + 32} rx={16} fill={NUDGE} opacity={0.08 + 0.05 * Math.sin(life * 3)} />
                </g>
              )}
              <rect x={SQ.x} y={SQ.y} width={SQ.size * strips} height={Math.max(2.5, 8 * SPECK_C)} fill={NUDGE_HI} />
              <rect x={SQ.x} y={SQ.y} width={Math.max(2.5, 8 * SPECK_C)} height={SQ.size * strips} fill={NUDGE_HI} />
            </g>
          )}
          {/* the padlock */}
          {lock > 0.01 && (
            <g transform={`translate(${SQ.x + SQ.size / 2} ${SQ.y + SQ.size * 0.42}) scale(${0.6 + 0.4 * lock})`}>
              <FrozenLock opacity={clamp(lock)} />
            </g>
          )}
          <Label x={SQ.x + SQ.size / 2} y={SQ.y + SQ.size * 0.5 + 12} text="4096 × 4096" size={38} weight={700} opacity={sqName * (1 - lock)} />
          
          <Label x={SQ.x + SQ.size / 2} y={SQ.y + SQ.size * 0.72} text="frozen weights" size={32} color={WEIGHT} opacity={lock} />
          <Label x={SQ.x + SQ.size / 2} y={SQ.y + SQ.size * 0.72 + 38} text="4 bits a number" size={28} color={WEIGHT} opacity={lock} />
          <Label x={SQ.x + SQ.size - 4} y={SQ.y - 20} text="trained: the nudge" size={28} anchor="end" color={NUDGE_HI} opacity={nudgeName} />
          {/* the speck that was our 16 × 16 */}
          {zoom > 0.92 && (
            <g opacity={span(zoom, 0.92, 1)}>
              <circle cx={SQ.x + 1} cy={SQ.y + 1} r={12} fill="none" stroke={INK} strokeWidth={2} />
              <line x1={SQ.x + 10} y1={SQ.y + 10} x2={SQ.x + 40} y2={SQ.y + 40} stroke={INK} strokeWidth={2} />
              <Label x={SQ.x + 46} y={SQ.y + 62} text="our 16 × 16" size={24} anchor="start" color={DIM} />
            </g>
          )}
        </g>
      )}

      {/* ── 0 · the old weights (right), slid into the new and taken away ── */}
      <GreyGrid l={layOld} fill={(i, j) => OLD_GREY[i][j]} opacity={pairIn * oldOut * (color > 0.98 ? 0 : 1)} />
      <Label x={lay.x + 160} y={L_NEW.y - 26} text="new weights" size={32} opacity={pairIn * (1 - span(oldGone(layOld), 0.3, 0.7))} />
      <Label x={layOld.x + 160} y={L_OLD.y - 26} text="old weights" size={32} opacity={pairIn * (1 - span(oldGone(layOld), 0.3, 0.7))} />
      <Label x={640} y={322} text="−" size={110} weight={300} opacity={minus} />

      {/* ── the update grid ── */}
      {zc > 2.2 ? (
        <g opacity={pairIn}>
          {Array.from({ length: D * D }, (_, n) => {
            const i = Math.floor(n / D);
            const j = n % D;
            const cu = stag(color, i + j * 0.4, D + 6, 0.35);
            const grey = merged > 0 ? mix(OLD_GREY[i][j], NEW_GREY[i][j], merged) : OLD_GREY[i][j];
            let fill = cu > 0 ? mix(grey, signed(DW[i][j], MAX), cu) : grey;
            // counted cells light up as the counter passes
            const cn = count * D * D;
            const lit = count > 0 && count < 1 ? clamp(1 - Math.abs(cn - n) / 18) : 0;
            if (lit > 0) fill = mix(fill, '#ffffff', lit * 0.55);
            const gap = g0.c * 0.12;
            return (
              <rect key={n} x={g0.x + j * g0.c} y={g0.y + i * g0.c} width={g0.c - gap} height={g0.c - gap} rx={g0.c * 0.2} fill={fill} />
            );
          })}
          {/* the nudge: an amber flicker on each changed cell */}
          {pulse > 0.01 &&
            Array.from({ length: D * D }, (_, n) => {
              const i = Math.floor(n / D);
              const j = n % D;
              const a = Math.abs(DW[i][j]) / MAX;
              if (a < 0.18) return null;
              return (
                <rect
                  key={`n${n}`}
                  x={g0.x + j * g0.c + 2}
                  y={g0.y + i * g0.c + 2}
                  width={g0.c - 6}
                  height={g0.c - 6}
                  rx={3}
                  fill="none"
                  stroke={NUDGE_HI}
                  strokeWidth={2}
                  opacity={pulse * a}
                />
              );
            })}
          <Sheen x={g0.x} y={g0.y} w={gw} h={gw} life={life} id={`${ID}-sheen`} />
        </g>
      ) : (
        zoom > 0 && <rect x={g0.x} y={g0.y} width={Math.max(1.5, gw)} height={Math.max(1.5, gw)} fill={POS_SPECK} />
      )}
      <Label x={L_NEW.x + 160} y={L_NEW.y + 364} text="a hair different" size={28} color={NUDGE_HI} opacity={merged * (1 - oldGone(layOld))} />

      {/* the grid's name, and its tag */}
      {(() => {
        const inMid = 1 - span(svdT(lay), 0, 1);
        const op = name * detail * (flyName > 0 && flyName < 1 ? Math.abs(flyName - 0.5) * 2 : 1);
        return (
          <g>
            <Label x={g0.x - 26} y={g0.y + gw / 2 - 70} text="the update" size={34} anchor="end" opacity={op * inMid} />
            <Label x={g0.x + gw / 2} y={g0.y - 22} text={flyName > 0.5 ? 'the update: 256 numbers' : 'the update'} size={32} opacity={op * (1 - inMid)} />
          </g>
        );
      })()}
      {(() => {
        const inMid = 1 - span(svdT(lay), 0, 1);
        const op = tag * detail;
        if (op < 0.01) return null;
        return (
          <g>
            <Label x={g0.x - 26} y={g0.y + gw / 2 - 6} text="a made-up" size={26} anchor="end" color={DIM} opacity={op * inMid} />
            <Label x={g0.x - 26} y={g0.y + gw / 2 + 26} text="example" size={26} anchor="end" color={DIM} opacity={op * inMid} />
            <Label x={g0.x + gw / 2} y={g0.y + gw + 34} text="a made-up example" size={24} color={DIM} opacity={op * (1 - inMid)} />
            <Label x={g0.x + gw / 2} y={g0.y + gw + 34} text="blue: above zero · red: below" size={24} color={DIM} opacity={op * inMid} />
          </g>
        );
      })()}

      {/* 1 · sixteen by sixteen, counted to 256 */}
      {brk > 0.01 && (
        <g opacity={brk} stroke={DIM} strokeWidth={2.5} fill="none">
          <path d={`M ${g0.x} ${g0.y - 14} v -8 H ${g0.x + gw - 3} v 8`} />
          <path d={`M ${g0.x - 14} ${g0.y} h -8 V ${g0.y + gw - 3} h 8`} />
        </g>
      )}
      <Label x={g0.x + gw / 2} y={g0.y - 32} text="16" size={30} weight={700} opacity={brk} />
      <Label x={g0.x - 36} y={g0.y + 34} text="16" size={30} weight={700} anchor="end" opacity={brk} />
      {count > 0.001 && countOut > 0.01 && (
        <g opacity={countOut}>
          <Label x={1010} y={300} text={String(Math.max(1, Math.round(count * 256)))} size={110} weight={700} />
          <Label x={1010} y={350} text="numbers" size={30} color={DIM} />
        </g>
      )}
      {lensOn > 0.01 && <Lens x={lerp(g0.x + 90, g0.x + gw - 110, lens)} y={g0.y + gw * 0.42 + Math.sin(lens * Math.PI * 2) * 60} life={life} opacity={lensOn} />}

      {/* 2 · the copy, rotated by the Jacobi sweeps, sorted, squeezed into strength arrows */}
      {copyOn > 0 && (
        <CopyAndBars
          copy={copy}
          rot={rot}
          sort={sort}
          bars={bars}
          amber={amber}
          weak={weak}
          greyOut={greyOut}
          sig2Out={sig2Out}
          toB={toB}
          life={life}
        />
      )}
      <Label x={L_COPY.x + 176} y={L_COPY.y - 22} text="SVD" size={34} weight={700} opacity={svdName} />
      <Label x={L_COPY.x + 176} y={L_COPY.y - 52} text="split into directions" size={26} color={DIM} opacity={svdName} />
      <Label x={L_COPY.x} y={L_COPY.y - 22} text="16 directions, strongest first" size={30} anchor="start" opacity={dirName} />
      <Label x={L_COPY.x + BAR_LEN * (S[1] / S[0]) + 20} y={L_COPY.y + 218} text="(this example was built that way)" size={24} anchor="start" color={DIM} opacity={bet} />
      {bet > 0.01 && (
        <g opacity={bet}>
          <path d={`M ${L_COPY.x + BAR_LEN * (S[1] / S[0]) + 30} ${L_COPY.y + 22 * 1.5 + 8} q 40 0 40 60`} fill="none" stroke={NUDGE_HI} strokeWidth={2.5} />
          <Label x={L_COPY.x + BAR_LEN * (S[1] / S[0]) + 20} y={L_COPY.y + 140} text="the bet:" size={34} weight={700} anchor="start" color={NUDGE_HI} />
          <Label x={L_COPY.x + BAR_LEN * (S[1] / S[0]) + 20} y={L_COPY.y + 180} text="a few strong directions" size={28} anchor="start" color={INK} opacity={betFew} />
        </g>
      )}

      {/* 4-6 · B and A, the rank r copy, the error readout */}
      {detail > 0.01 && (
        <g opacity={detail}>
          <Factors toB={toB} aGrow={aGrow} rank={rank} oneDir={oneDir} pair={pair} fly={fly} />
          {prod > 0.01 && (
            <g>
              {Array.from({ length: D * D }, (_, n) => {
                const i = Math.floor(n / D);
                const j = n % D;
                const u = stag(prod, i + j, 2 * D - 1, 0.2);
                if (u <= 0.01) return null;
                return (
                  <rect key={n} x={P0.x + j * PC} y={P0.y + i * PC} width={PC - 2.4} height={PC - 2.4} rx={4} fill={signed(prodVal(i, j), MAX)} opacity={u} />
                );
              })}
              {wash > 0.01 &&
                Array.from({ length: D * D }, (_, n) => {
                  const i = Math.floor(n / D);
                  const j = n % D;
                  const r = Math.abs(DW[i][j] - prodVal(i, j)) / RES1_MAX;
                  const side = (PC - 4) * clamp(r * 1.15);
                  if (side < 1.5) return null;
                  return (
                    <rect
                      key={`w${n}`}
                      x={P0.x + j * PC + (PC - 2.4 - side) / 2}
                      y={P0.y + i * PC + (PC - 2.4 - side) / 2}
                      width={side}
                      height={side}
                      rx={2}
                      fill="none"
                      stroke={ERROR_HI}
                      strokeWidth={2.2}
                      opacity={wash}
                    />
                  );
                })}
              <Sheen x={P0.x} y={P0.y} w={D * PC} h={D * PC} life={life + 4} id={`${ID}-sheen2`} />
            </g>
          )}
          <Label x={RX} y={196} text="missed" size={28} anchor="start" color={ERROR_HI} opacity={nums[0]} />
          <Label x={RX} y={156} text="missed = |update − BA| ÷ |update|" size={22} anchor="start" color={DIM} opacity={nums[0]} />
          {[0, 1, 2].map((k) => {
            const on = rowsOn[k];
            if (on < 0.01) return null;
            const cur = k === (rank > 3 ? 2 : rank > 1.5 ? 1 : 0) ? 1 : 0.6;
            return (
              <g key={k} opacity={on}>
                <Label x={RX} y={ROW_Y[k]} text={`rank ${[1, 2, 4][k]}`} size={30} anchor="start" color={cur > 0.9 ? INK : DIM} />
                <Label x={1236} y={ROW_Y[k] + 4} text={ERRS[k]} size={54} weight={700} anchor="end" color={ERROR_HI} opacity={nums[k]} />
                <rect x={RX} y={ROW_Y[k] + 18} width={(ERRV[k] / 0.413) * 330 * nums[k]} height={10} rx={5} fill={ERROR_HI} opacity={0.85} />
              </g>
            );
          })}
        </g>
      )}

      {/* 7 · numbers at scale */}
      <Label x={1220} y={176} text={fmt(256 * Math.pow(65536, big))} size={64} weight={700} anchor="end" opacity={big * scaleOut} />
      <Label x={1220} y={216} text="the full update" size={26} anchor="end" color={DIM} opacity={big * scaleOut} />
      <Label x={1220} y={304} text={fmt(65536 * smooth(small))} size={64} weight={700} anchor="end" color={NUDGE_HI} opacity={small * scaleOut} />
      <Label x={1220} y={344} text="rank 8: B and A" size={26} anchor="end" color={DIM} opacity={small * scaleOut} />
      {(() => {
        const y = 470;
        const sz = lerp(116, 130, atScale) * (1 + 0.04 * Math.sin(life * 2.2) * atScale);
        return (
          <g>
            <Label x={1220} y={y} text="0.4%" size={sz} weight={800} anchor="end" color={NUDGE_HI} opacity={pct} />
            <Label x={1220} y={y + 40} text="of a 4096-wide layer" size={28} anchor="end" color={INK} opacity={pct} />
            <Label x={1220} y={y - sz * 0.86} text="at scale" size={28} anchor="end" color={DIM} opacity={atScale} />
          </g>
        );
      })()}
      {gpu > 0.01 && (
        <g opacity={gpu * scaleOut}>
          <GpuCard x={730} y={300} w={210} spin={life * 4} />
          <Label x={730} y={380} text="one 48 GB GPU" size={28} color={INK} />
          <Label x={730} y={416} text="QLoRA tunes a 65B model" size={24} color={DIM} />
        </g>
      )}
      {thisM > 0.01 && (
        <g opacity={thisM}>
          <Label x={1220} y={150} text="this 16 × 16" size={28} anchor="end" color={DIM} />
          <Label x={1220} y={208} text="7% missed" size={52} weight={700} anchor="end" color={INK} />
          <Label x={1220} y={250} text="for half the storage" size={28} anchor="end" color={INK} />
        </g>
      )}
    </g>
  );
}

const POS_SPECK = '#7fb6ea';

/** 0 when the grid is centred (lines 0-1), 1 once it has moved left */
const oldGone = (l: Lay) => clamp((L_OLD.x - l.x) / (L_OLD.x - L_MID.x));
const svdT = (l: Lay) => clamp((L_MID.x - l.x) / (L_MID.x - L_LEFT.x));

function FrozenLock({ opacity }: { opacity: number }) {
  return (
    <g opacity={opacity}>
      <circle r={70} fill="#0b0f15" opacity={0.35} />
      <g transform="translate(0 0)">
        <path d="M -24 -6 V -26 A 24 24 0 0 1 24 -26 V -6" fill="none" stroke={WEIGHT} strokeWidth={9} strokeLinecap="round" />
        <rect x={-38} y={-8} width={76} height={58} rx={9} fill={WEIGHT} />
        <rect x={-38} y={-8} width={76} height={16} rx={9} fill="#ffffff" opacity={0.25} />
        <circle cx={0} cy={18} r={7} fill={WEIGHT_DEEP} />
        <rect x={-2.5} y={20} width={5} height={16} fill={WEIGHT_DEEP} />
      </g>
    </g>
  );
}

function Lens({ x, y, life, opacity }: { x: number; y: number; life: number; opacity: number }) {
  const q = 1 + 0.08 * Math.sin(life * 5);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={62} fill="#ffffff" opacity={0.06} />
      <circle cx={x} cy={y} r={62} fill="none" stroke={INK} strokeWidth={6} />
      <line x1={x + 44} y1={y + 44} x2={x + 96} y2={y + 96} stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <Label x={x + 110} y={y - 40} text="?" size={84 * q} weight={800} color={INK} />
    </g>
  );
}

function CopyAndBars({
  copy,
  rot,
  sort,
  bars,
  amber,
  weak,
  greyOut,
  sig2Out,
  toB,
  life,
}: {
  copy: Lay;
  rot: number;
  sort: number;
  bars: number;
  amber: number;
  weak: number;
  greyOut: number;
  sig2Out: number;
  toB: number;
  life: number;
}) {
  const nS = JAC.snaps.length - 1;
  const f = rot * nS;
  const a = Math.floor(f);
  const t = f - a;
  const A = JAC.snaps[a];
  const B = JAC.snaps[Math.min(nS, a + 1)];
  const [p, q] = JAC.pairs[Math.min(nS, a + 1)];
  const c = copy.c;
  const cellsOn = 1 - span(bars, 0, 0.6);
  const els: JSX.Element[] = [];
  for (let i = 0; i < D; i++) {
    const yi = copy.y + lerp(i, JAC.place[i], smooth(sort)) * c;
    const k = JAC.place[i];
    // the cells of this row
    if (cellsOn > 0.01) {
      for (let j = 0; j < D; j++) {
        const v = A[i][j] + (B[i][j] - A[i][j]) * t;
        els.push(
          <rect key={`${i}-${j}`} x={copy.x + j * c} y={yi} width={c - 2.6} height={c - 2.6} rx={4} fill={signed(v, MAX)} opacity={cellsOn} />,
        );
      }
    }
    // the bar this row becomes: its length is the row's length, a singular value
    if (bars > 0.01) {
      const isTop = k < 2;
      let op = span(bars, 0.1, 0.5) * (isTop ? 1 : weak * greyOut);
      if (k === 1) op *= sig2Out;
      if (k === 0 && toB > 0) op *= 1 - span(toB, 0.4, 1);
      if (op < 0.01) continue;
      const len = lerp(D * c, (S[k] / S[0]) * BAR_LEN, smooth(span(bars, 0.15, 1)));
      const h = c - 6;
      const col = isTop ? mix(WEIGHT, NUDGE, amber) : WEIGHT;
      // row 0 folds over into the B column
      if (k === 0 && toB > 0) {
        const u = smooth(toB);
        const x = lerp(copy.x, P0.x - 16 - PC, u);
        const y = lerp(yi + 3, P0.y, u);
        const w = lerp(len, PC - 2.4, u);
        const hh = lerp(h, D * PC - 2.4, u);
        els.push(<rect key={`b${i}`} x={x} y={y} width={w} height={hh} rx={4} fill={col} opacity={op} />);
        continue;
      }
      const tip = Math.min(14, len * 0.4);
      const bx = copy.x;
      const by = yi + 3;
      els.push(
        <path
          key={`b${i}`}
          d={`M ${bx} ${by} H ${bx + len - tip} L ${bx + len} ${by + h / 2} L ${bx + len - tip} ${by + h} H ${bx} Z`}
          fill={col}
          opacity={op}
        />,
      );
      if (isTop && amber > 0.01) {
        els.push(<rect key={`g${i}`} x={bx - 4} y={by - 4} width={len + 8} height={h + 8} rx={8} fill={NUDGE} opacity={0.14 * amber * op * (1 + 0.4 * Math.sin(life * 3))} />);
      }
    }
  }
  // the pair being rotated right now
  const sweeping = rot > 0 && rot < 1;
  return (
    <g>
      {els}
      {sweeping && (
        <g opacity={Math.min(1, Math.min(rot, 1 - rot) * 12)}>
          <rect x={copy.x - 6} y={copy.y + p * c - 3} width={D * c + 8} height={c + 3} rx={6} fill="none" stroke={INK} strokeWidth={2.5} />
          <rect x={copy.x - 6} y={copy.y + q * c - 3} width={D * c + 8} height={c + 3} rx={6} fill="none" stroke={INK} strokeWidth={2.5} />
        </g>
      )}
    </g>
  );
}

function Factors({ toB, aGrow, rank, oneDir, pair, fly }: { toB: number; aGrow: number; rank: number; oneDir: number; pair: number; fly: number }) {
  if (toB < 0.4 && aGrow <= 0) return null;
  const wts = rankWeights(rank);
  const els: JSX.Element[] = [];
  const flyU = smooth(fly);
  for (let k = 0; k < 4; k++) {
    const w = k === 0 ? span(toB, 0.6, 1) : wts[k];
    if (w > 0.01) {
      // B column k, growing out to the left of the copy
      for (let i = 0; i < D; i++) {
        const v = Bf[k][i];
        const x0 = P0.x - 16 - (k + 1) * PC;
        const y0 = P0.y + i * PC;
        // flown: B column k lies down as row k of the truth grid
        const x1 = L_TRUTH.x + i * L_TRUTH.c;
        const y1 = L_TRUTH.y + k * L_TRUTH.c;
        const x = lerp(x0, x1, flyU);
        const y = lerp(y0, y1, flyU);
        els.push(
          <rect
            key={`B${k}-${i}`}
            x={x + (PC - 2.4) * (1 - w) * 0.5}
            y={y}
            width={(PC - 2.4) * w}
            height={PC - 2.4}
            rx={4}
            fill={mix('#4a3417', NUDGE_HI, 0.25 + 0.75 * Math.abs(v) / FMAX)}
          />,
        );
      }
    }
    const wa = k === 0 ? aGrow : wts[k];
    if (wa > 0.01) {
      for (let j = 0; j < D; j++) {
        const u = k === 0 ? clamp(aGrow * (D + 3) - j) : wa;
        if (u <= 0.01) continue;
        const v = Af[k][j];
        const x0 = P0.x + j * PC;
        const y0 = P0.y - 16 - (k + 1) * PC;
        const x1 = L_TRUTH.x + j * L_TRUTH.c;
        const y1 = L_TRUTH.y + (4 + k) * L_TRUTH.c;
        const x = lerp(x0, x1, flyU);
        const y = lerp(y0, y1, flyU);
        els.push(
          <rect
            key={`A${k}-${j}`}
            x={x}
            y={y + (PC - 2.4) * (1 - u) * 0.5}
            width={PC - 2.4}
            height={(PC - 2.4) * u}
            rx={4}
            fill={mix('#4a3417', NUDGE_HI, 0.25 + 0.75 * Math.abs(v) / FMAX)}
          />,
        );
      }
    }
  }
  const nr = rank > 3 ? 4 : rank > 1.5 ? 2 : 1;
  const bw = PC * (k4(rank));
  const ring = Math.max(oneDir, pair);
  return (
    <g>
      {els}
      {ring > 0.01 && flyU < 0.05 && (
        <g fill="none" stroke={INK} strokeWidth={2.5} opacity={ring}>
          <rect x={P0.x - 16 - (oneDir > pair ? PC : bw) - 4} y={P0.y - 4} width={(oneDir > pair ? PC : bw) + 5.6} height={D * PC + 5.6} rx={6} />
          <rect x={P0.x - 4} y={P0.y - 16 - (oneDir > pair ? PC : bw) - 4} width={D * PC + 5.6} height={(oneDir > pair ? PC : bw) + 5.6} rx={6} />
        </g>
      )}
      <Label x={P0.x - 16 - bw / 2} y={P0.y + D * PC + 40} text="B" size={36} weight={700} color={NUDGE_HI} opacity={span(toB, 0.6, 1) * (1 - flyU)} />
      <Label x={P0.x - 30} y={P0.y - 16 - bw / 2 + 12} text="A" size={36} weight={700} anchor="end" color={NUDGE_HI} opacity={clamp(aGrow * 2) * (1 - flyU)} />
      <Label x={P0.x + D * PC / 2} y={P0.y + D * PC + 40} text={`rank ${nr} copy`} size={28} color={DIM} opacity={0} />
      {fly > 0.5 && (
        <g opacity={span(fly, 0.6, 1)}>
          <Label x={L_TRUTH.x + 160} y={L_TRUTH.y + 98} text="128" size={64} weight={800} color={INK} />
          <Label x={L_TRUTH.x + 160} y={L_TRUTH.y + 134} text="in B and A" size={26} color={INK} />
        </g>
      )}
    </g>
  );
}
const k4 = (rank: number) => 1 + clamp(rank - 1) + 2 * clamp((rank - 2) / 2);
export const vizScene = () => scene;

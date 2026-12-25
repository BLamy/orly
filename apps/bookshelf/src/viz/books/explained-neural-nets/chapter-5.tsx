// Neural Networks, chapter 5: one plot, a pale ghost of the truth, 12 noisy dots and one amber degree-10 polynomial.
// Every curve is a real ridge fit (seed 101): with no penalty the coefficients reach 840; a teal λ slider shrinks
// them in lockstep, too much flattens the curve, and the held-out error draws a valley with its floor at λ = 0.44.
// Then eight dropout-style thinned fits (random subsets of the terms) average into a better curve than their typical
// member, and the chapter ends on the bargain: worse on the training points, much better on unseen ones.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  Arrow,
  Bead,
  CastDefs,
  DIM,
  GREEN_LIT,
  Ghost,
  INK,
  Label,
  Plate,
  Ring,
  SOFT,
  TEAL_LIT,
  TROUBLE,
  VIOLET,
  Wire,
  bump,
  clamp,
  lerp,
  pathOf,
  smooth,
  stag,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-neural-nets-5';

// ── data: truth sin(2.6x), 12 noisy training points, 60 held-out points ──
const TRUE_F = (x: number) => Math.sin(2.6 * x);
const rand = mulberry32(101);
const gauss = gaussian(rand);
const TX: number[] = [];
const TY: number[] = [];
for (let i = 0; i < 12; i++) {
  const x = -1 + (2 * i) / 11 + (rand() - 0.5) * 0.07;
  TX.push(x);
  TY.push(TRUE_F(x) + gauss() * 0.35);
}
const SX: number[] = [];
const SY: number[] = [];
for (let i = 0; i < 60; i++) {
  const x = -1 + (2 * i) / 59;
  SX.push(x);
  SY.push(TRUE_F(x) + gauss() * 0.35);
}
const P = 11; // degree 10: 1, x, …, x¹⁰
const phi = (x: number) => {
  const o: number[] = [];
  let p = 1;
  for (let j = 0; j < P; j++) {
    o.push(p);
    p *= x;
  }
  return o;
};
function solve(Ain: number[][], bin: number[]): number[] {
  const n = bin.length;
  const A = Ain.map((r) => r.slice());
  const b = bin.slice();
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < n; r++) {
      const m = A[r][c] / A[c][c];
      for (let k = c; k < n; k++) A[r][k] -= m * A[c][k];
      b[r] -= m * b[c];
    }
  }
  const w = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * w[k];
    w[r] = s / A[r][r];
  }
  return w;
}
/** Solve (XᵀX + λI)·w = Xᵀy, optionally using only the kept terms. */
function ridge(lam: number, keep?: readonly boolean[]): number[] {
  const cols: number[] = [];
  for (let j = 0; j < P; j++) if (!keep || keep[j]) cols.push(j);
  const k = cols.length;
  const A = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const b = new Array<number>(k).fill(0);
  for (let i = 0; i < TX.length; i++) {
    const f = phi(TX[i]);
    for (let a = 0; a < k; a++) {
      b[a] += f[cols[a]] * TY[i];
      for (let c = 0; c < k; c++) A[a][c] += f[cols[a]] * f[cols[c]];
    }
  }
  for (let a = 0; a < k; a++) A[a][a] += lam;
  const wk = solve(A, b);
  const w = new Array<number>(P).fill(0);
  cols.forEach((c, a) => (w[c] = wk[a]));
  return w;
}
const ev = (w: readonly number[], x: number) => {
  let s = 0;
  let p = 1;
  for (let j = 0; j < P; j++) {
    s += w[j] * p;
    p *= x;
  }
  return s;
};
const mse = (w: readonly number[], X: readonly number[], Y: readonly number[]) => X.reduce((s, x, i) => s + (ev(w, x) - Y[i]) ** 2, 0) / X.length;
const maxAbs = (w: readonly number[]) => Math.max(...w.map(Math.abs));

const K = 61;
const LAM = Array.from({ length: K }, (_, k) => (k === 0 ? 0 : 10 ** (-6 + (9 * (k - 1)) / (K - 2))));
const W = LAM.map((l) => ridge(l));
const TR = W.map((w) => mse(w, TX, TY));
const TE = W.map((w) => mse(w, SX, SY));
const BEST = TE.reduce((b, v, k) => (v < TE[b] ? k : b), 0); // 38, λ ≈ 0.44
const K_ONE = 1 + ((K - 2) * 6) / 9; // where λ = 1 sits on the slider
const wAt = (kF: number) => {
  const f = clamp(kF, 0, K - 1);
  const lo = Math.min(K - 2, Math.floor(f));
  const t = f - lo;
  return W[lo].map((v, j) => lerp(v, W[lo + 1][j], t));
};

// dropout-style thinned fits: the constant always stays, each other term kept with probability ½
const MASKS: boolean[][] = (() => {
  const mr = mulberry32(5);
  return Array.from({ length: 8 }, () => {
    const keep = new Array<boolean>(P).fill(false);
    keep[0] = true;
    let n = 0;
    for (let j = 1; j < P; j++)
      if (mr() < 0.5) {
        keep[j] = true;
        n++;
      }
    if (n < 3) keep[1] = keep[3] = keep[5] = true;
    return keep;
  });
})();
const MEMBERS = MASKS.map((m) => ridge(1e-8, m));
const MEMBER_TE = MEMBERS.map((w) => mse(w, SX, SY));
const MEMBER_MEAN = MEMBER_TE.reduce((a, b) => a + b, 0) / MEMBERS.length; // 0.326
const AVG = new Array<number>(P).fill(0);
MEMBERS.forEach((w) => w.forEach((v, j) => (AVG[j] += v / MEMBERS.length)));
const AVG_TE = mse(AVG, SX, SY); // 0.163

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => (n < 0 ? '⁻' : '') + String(Math.abs(n)).split('').map((d) => SUP[Number(d)]).join('');
const fmtLam = (v: number) => {
  if (v === 0) return '0';
  if (v >= 10) return v.toFixed(0);
  if (v >= 0.01) return v.toPrecision(2);
  const e = Math.floor(Math.log10(v));
  const m = Math.round(v / 10 ** e);
  return m >= 10 ? `10${sup(e + 1)}` : m === 1 ? `10${sup(e)}` : `${m}×10${sup(e)}`;
};
const fmtCoef = (v: number) => (v >= 100 ? v.toFixed(0) : v >= 1 ? v.toFixed(2) : v.toFixed(3));
const f3 = (v: number) => (v >= 1 ? v.toFixed(2) : v.toFixed(3));

// ── layout ──
interface YDom {
  y0: number;
  y1: number;
}
const R = { x: 50, y: 46, w: 700, h: 440 };
const Y_WIDE: YDom = { y0: -3, y1: 5.6 };
const Y_NORMAL: YDom = { y0: -2.2, y1: 2.2 };
const PANEL = { x: 790, y: 46, w: 450, h: 290 };
const BASE = 300; // bar baseline and chart floor
const barX = (j: number) => 832 + j * 37;
const barY = (v: number) => BASE - (Math.log10(Math.max(v, 1e-3)) + 3) * 35;
const kX = (k: number) => (k <= 0 ? 822 : 852 + ((k - 1) / (K - 2)) * 350);
const chY = (v: number) => BASE - (v / 2) * 210;
const TRACK = 365;
const TRAIN_COL = '#8fb8ff';

// ── the timeline ──
interface NumPos {
  y: number;
  size: number;
}
const NUM_LOW: NumPos = { y: 440, size: 34 };
const NUM_HIGH: NumPos = { y: 150, size: 52 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (c: ChannelRef<number>, at: number, dur = 0.5, to = 1) => tl.tween(c, to, { at, dur, ease: ease.enter });
  const off = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const ydom = tl.channel<YDom>('ydom', Y_WIDE);
  const k = ch('k', 0);

  // line 0 — fresh points, the ghost, the wild degree-10 fit
  const plate = ch('plate');
  on(plate, 0, 0.4);
  const dots = ch('dots');
  tl.tween(dots, 1, { at: voice.on(0, 'fresh batch'), dur: 1.5, ease: ease.linear });
  const ghost = ch('ghost');
  tl.tween(ghost, 1, { at: voice.on(0, 'noisy points'), dur: 1.2, ease: ease.draw });
  const ghostO = ch('ghostO', 1);
  const truthLbl = ch('truthLbl');
  on(truthLbl, voice.on(0, 'noisy points') + 0.4);
  off(truthLbl, voice.on(0, 'tenth degree'));
  const curveIn = ch('curveIn');
  tl.tween(curveIn, 1, { at: voice.on(0, 'tenth degree'), dur: 1.4, ease: ease.draw });
  const curveO = ch('curveO', 1);
  const tag = ch('tag');
  on(tag, voice.on(0, 'tenth degree'));
  const noPen = ch('noPen');
  on(noPen, voice.on(0, 'nothing holding'));
  off(tag, voice.on(1, 'coefficients') - 0.4);
  off(noPen, voice.on(1, 'coefficients') - 0.4);

  // line 1 — nearly threads every point; enormous coefficients
  const whisk = ch('whisk');
  on(whisk, voice.on(1, 'threads'));
  off(whisk, voice.at(2));
  const bars = ch('bars');
  tl.tween(bars, 1, { at: voice.on(1, 'coefficients'), dur: voice.after(1, 'enormous') - voice.on(1, 'coefficients'), ease: ease.move });
  const barsO = ch('barsO');
  on(barsO, voice.on(1, 'coefficients'), 0.4);
  off(barsO, voice.on(6, 'Plot'), 0.6);
  const huge = ch('huge');
  tl.tween(huge, 1, { at: voice.on(1, 'enormous'), dur: 0.6, ease: ease.pop });
  off(huge, voice.on(3, 'turn') - 0.2, 0.4);

  // line 2 — the loss with a price
  const loss1 = ch('loss1');
  on(loss1, voice.on(2, 'training error'));
  const loss2 = ch('loss2');
  on(loss2, voice.on(2, 'lambda'));
  const loss3 = ch('loss3');
  on(loss3, voice.on(2, 'squared size'));
  const price = ch('price');
  on(price, voice.on(2, 'weights'));
  for (const c of [loss1, loss2, loss3, price]) off(c, voice.at(3) - 0.1, 0.4);

  // line 3 — turn λ up: every curve a real fit
  const slider = ch('slider');
  on(slider, voice.on(3, 'turn'), 0.5);
  off(slider, voice.on(8, 'stranger'), 0.6);
  tl.tween(ydom, Y_NORMAL, { at: voice.on(3, 'turn'), dur: 2.0, ease: ease.move });
  const sweep1 = voice.on(3, 'lambda up');
  const sweepEnd = voice.on(4, 'die');
  tl.tween(k, Math.round(K_ONE), { at: sweep1, dur: sweepEnd - sweep1, ease: ease.linear });
  const realFit = ch('realFit');
  on(realFit, voice.on(3, 'genuine fit'));
  off(realFit, voice.at(5));

  // line 4 — bars shrink in lockstep
  const lockstep = ch('lockstep');
  tl.tween(lockstep, 1, { at: voice.on(4, 'shrink'), dur: 1.4, ease: ease.linear });

  // line 5 — too far: flat, underfitting
  tl.tween(k, K - 1, { at: voice.on(5, 'push'), dur: voice.on(5, 'flattens') + 0.6 - voice.on(5, 'push'), ease: ease.move });
  const whisk2 = ch('whisk2');
  on(whisk2, voice.on(5, 'stops listening'), 0.6);
  off(whisk2, voice.on(6, 'tradeoff'));
  const under = ch('under');
  on(under, voice.on(5, 'underfitting'));
  const underNum = ch('underNum');
  on(underNum, voice.on(5, 'flattens'));
  // the diagnosis and its numbers belong to λ = 1000 only: gone the moment the slider leaves it
  off(under, voice.on(6, 'tradeoff') - 0.05, 0.35);
  off(underNum, voice.on(6, 'tradeoff') - 0.05, 0.35);

  // line 6 — held-out error against λ: a valley
  tl.tween(k, 0, { at: voice.on(6, 'tradeoff'), dur: 0.9, ease: ease.move });
  const chart = ch('chart');
  on(chart, voice.on(6, 'Plot'), 0.6);
  off(chart, voice.on(8, 'stranger'), 0.6);
  const c0 = voice.on(6, 'error');
  const c1 = voice.after(6, 'appears');
  const draw = ch('draw');
  tl.tween(draw, 1, { at: c0, dur: c1 - c0, ease: ease.linear });
  tl.tween(k, K - 1, { at: c0, dur: c1 - c0, ease: ease.linear });
  const little = ch('little');
  on(little, voice.on(6, 'too little'));
  const much = ch('much');
  on(much, voice.on(6, 'too much'));
  off(little, voice.at(7) + 0.3);
  off(much, voice.at(7) + 0.3);

  // line 7 — the sweet spot; training up, held-out down
  tl.tween(k, BEST, { at: voice.on(7, 'sweet spot'), dur: 0.9, ease: ease.move });
  const sweet = ch('sweet');
  tl.tween(sweet, 1, { at: voice.on(7, 'sweet spot'), dur: 0.6, ease: ease.pop });
  const nums = ch('nums');
  const numPos = tl.channel<NumPos>('numPos', NUM_LOW);
  const rowA = ch('rowA');
  on(rowA, voice.on(7, 'pay'));
  const rowB = ch('rowB');
  on(rowB, voice.on(7, 'better'));
  on(nums, voice.on(7, 'pay'), 0.4);
  off(nums, voice.at(9) - 0.2, 0.5);

  // line 8 — dropout: silence some building blocks
  const blocks = ch('blocks');
  on(blocks, voice.on(8, 'Instead'), 0.5);
  const flick = ch('flick');
  tl.tween(flick, 1, { at: voice.on(8, 'randomly'), dur: 1.4, ease: ease.linear });
  const dropName = ch('dropName');
  on(dropName, voice.on(8, 'randomly silence'));
  off(dropName, voice.at(9) + 0.3);

  // line 9 — eight thinned fits, each crooked
  off(curveO, voice.on(9, 'eight'), 0.6);
  const members = ch('members');
  tl.tween(members, 1, { at: voice.on(9, 'eight'), dur: voice.after(9, 'subset') - voice.on(9, 'eight'), ease: ease.linear });
  const crooked = ch('crooked');
  tl.tween(crooked, 1, { at: voice.on(9, 'crooked'), dur: 0.7, ease: ease.pop });
  const rows = ch('rows', 1);
  off(rows, voice.on(10, 'mean') - 0.1, 0.5);
  off(blocks, voice.on(10, 'mean') - 0.1, 0.5);

  // line 10 — average them
  const avg = ch('avg');
  tl.tween(avg, 1, { at: voice.on(10, 'average'), dur: 1.0, ease: ease.draw });
  const thinO = ch('thinO', 1);
  tl.tween(thinO, 0.35, { at: voice.on(10, 'average'), dur: 1.0, ease: ease.move });
  const typical = ch('typical');
  on(typical, voice.on(10, 'mean'));
  const theAvg = ch('theAvg');
  on(theAvg, voice.on(10, 'less error'));
  const tyPos = ch('tyPos');
  tl.tween(tyPos, 1, { at: voice.on(11, 'dropout'), dur: 0.9, ease: ease.move });
  off(typical, voice.end(11) - 0.2);
  off(theAvg, voice.end(11) - 0.2);

  // line 11 — dropout in spirit: a crowd sharing weights
  tl.tween(thinO, 0.14, { at: voice.on(11, 'crowd'), dur: 1.0, ease: ease.move });
  const crowd = ch('crowd');
  tl.tween(crowd, 1, { at: voice.on(11, 'crowd'), dur: 1.4, ease: ease.linear });
  const shared = ch('shared');
  on(shared, voice.on(11, 'share'), 0.6);
  const demo = ch('demo');
  on(demo, voice.on(11, 'dropout'));
  for (const c of [crowd, shared, demo]) off(c, voice.at(12) - 0.1, 0.5);

  // line 12 — the bargain
  off(thinO, voice.at(12), 0.6);
  tl.tween(avg, 0.4, { at: voice.at(12), dur: 0.6, ease: ease.move });
  on(curveO, voice.at(12), 0.6);
  tl.set(numPos, NUM_HIGH, voice.at(12) - 0.2);
  tl.set(rowA, 0.35, voice.at(12) - 0.2);
  tl.set(rowB, 0.35, voice.at(12) - 0.2);
  on(nums, voice.on(12, 'Accept') - 0.1, 0.5);
  const litA = ch('litA');
  on(litA, voice.on(12, 'worse fit'));
  tl.tween(rowA, 1, { at: voice.on(12, 'worse fit'), dur: 0.5, ease: ease.enter });
  const litB = ch('litB');
  on(litB, voice.on(12, 'accuracy'));
  tl.tween(rowB, 1, { at: voice.on(12, 'accuracy'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, ydom, k, plate, dots, ghost, ghostO, truthLbl, curveIn, curveO, tag, noPen, whisk, bars, barsO, huge, loss1, loss2,
    loss3, price, slider, realFit, lockstep, whisk2, under, underNum, chart, draw, little, much, sweet, nums, numPos, rowA,
    rowB, blocks, flick, tyPos, dropName, members, crooked, rows, avg, thinO, typical, theAvg, crowd, shared, demo, litA, litB,
  };
}
const scene = buildScene();

// a tiny 3-4-1 network for the crowd picture, with its dropped hidden units
const NET_IN = [-50, 0, 50];
const NET_HID = [-66, -22, 22, 66];
const DROPS: number[][] = [[1], [0, 2], [3], [1, 3], [2]];

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const yd = s.get(scene.ydom);
  const X = (x: number) => R.x + 40 + ((x + 1) / 2) * (R.w - 80);
  const Y = (y: number) => R.y + R.h - 24 - ((y - yd.y0) / (yd.y1 - yd.y0)) * (R.h - 48);
  const xs = Array.from({ length: 241 }, (_, i) => -1 + (2 * i) / 240);
  const kF = n(scene.k);
  const w = wAt(kF);
  const lamNow = kF <= 0 ? 0 : 10 ** (-6 + (9 * (kF - 1)) / (K - 2));
  const kInt = Math.abs(kF - Math.round(kF)) < 0.02 ? Math.round(kF) : -1;
  const curveIn = n(scene.curveIn);
  const curveD = curveIn > 0 ? pathOf(xs.filter((_, i) => i <= 240 * curveIn).map((x) => [X(x), Y(ev(w, x))] as const)) : '';
  const ghostD = n(scene.ghost) > 0 ? pathOf(xs.filter((_, i) => i <= 240 * n(scene.ghost)).map((x) => [X(x), Y(TRUE_F(x))] as const)) : '';
  const whiskO = Math.max(n(scene.whisk), n(scene.whisk2));
  const breathe = 0.5 + 0.5 * Math.sin(life * 420);
  const slider = n(scene.slider);
  const barsO = n(scene.barsO);
  const chart = n(scene.chart);
  const nums = n(scene.nums);
  const np = s.get(scene.numPos);
  const avgIn = n(scene.avg);
  const avgD = avgIn > 0 ? pathOf(xs.filter((_, i) => i <= 240 * avgIn).map((x) => [X(x), Y(ev(AVG, x))] as const)) : '';
  const members = n(scene.members);
  const thinO = n(scene.thinO);

  return (
    <g>
      <CastDefs uid={ID} light={0.5 + 0.5 * Math.sin(life * Math.PI * 2 * 1.3)} />
      <clipPath id={`${ID}-clip`}>
        <rect x={R.x} y={R.y} width={R.w} height={R.h} rx={20} />
      </clipPath>
      <Plate uid={ID} x={R.x} y={R.y} w={R.w} h={R.h} r={20} o={n(scene.plate)} />
      <g clipPath={`url(#${ID}-clip)`}>
        <line x1={R.x} y1={Y(0)} x2={R.x + R.w} y2={Y(0)} stroke="#c9dcff" strokeOpacity={0.14} strokeWidth={1.5} />
        <Ghost d={ghostD} o={n(scene.ghostO)} w={3} />
        {whiskO > 0 &&
          TX.map((x, i) => <line key={i} x1={X(x)} y1={Y(TY[i])} x2={X(x)} y2={Y(ev(w, x))} stroke={TROUBLE} strokeWidth={3} opacity={whiskO} />)}
        {/* the eight thinned fits */}
        {members > 0 &&
          MEMBERS.map((mw, m) => {
            const u = stag(members, m, 8, 2.2);
            if (u <= 0) return null;
            const d = pathOf(xs.filter((_, i) => i <= 240 * clamp(u * 1.4)).map((x) => [X(x), Y(ev(mw, x))] as const));
            const flash = bump(stag(n(scene.crooked), m, 8, 3));
            return <path key={m} d={d} fill="none" stroke={AMBER} strokeWidth={2.4 + 2 * flash} strokeLinecap="round" opacity={(0.75 + 0.25 * flash) * thinO} />;
          })}
        <Wire d={avgD} w={6} o={avgIn > 0 ? Math.max(0.4, Math.min(1, avgIn * 3)) : 0} />
        <Wire d={curveD} w={5.5} o={n(scene.curveO)} />
      </g>
      {TX.map((x, i) => {
        const u = stag(n(scene.dots), i, 12, 3);
        return u > 0 ? <Bead key={i} uid={ID} x={X(x)} y={Y(TY[i])} r={11 * ease.pop(u)} kind="pale" /> : null;
      })}
      <Label x={X(0.72)} y={Y(TRUE_F(0.72)) + 56} size={26} color={SOFT} anchor="middle" weight={700} o={n(scene.truthLbl)}>
        the truth
      </Label>
      <Label x={R.x + 28} y={R.y + 44} size={26} color={TEAL_LIT} weight={700} o={n(scene.realFit)}>
        each curve is a real fit
      </Label>
      <Label x={R.x + 28} y={R.y + 44} size={24} color={SOFT} weight={600} o={n(scene.demo)}>
        a demo: 8 separate fits, not a real network
      </Label>

      {/* ── right column, line 0 ── */}
      {n(scene.tag) > 0 && (
        <g opacity={n(scene.tag)}>
          <Label x={1015} y={210} size={96} color={AMBER} anchor="middle" weight={800}>
            10
          </Label>
          <Label x={1015} y={252} size={30} color={SOFT} anchor="middle">
            degree
          </Label>
          <Label x={1015} y={320} size={32} color={TROUBLE} anchor="middle" weight={700} o={n(scene.noPen)}>
            no penalty
          </Label>
        </g>
      )}

      {/* ── coefficient bars ── */}
      {barsO > 0 && (() => {
        const g = clamp(n(scene.bars));
        const vals = w.map((v) => Math.abs(v));
        const shown = vals.map((v) => 10 ** lerp(-3, Math.log10(Math.max(v, 1e-3)), g));
        let jm = 0;
        shown.forEach((v, j) => (v > shown[jm] ? (jm = j) : 0));
        const lk = bump(n(scene.lockstep));
        return (
          <g opacity={barsO}>
            <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={18} fill={`url(#${ID}-plate)`} stroke="#c9dcff" strokeOpacity={0.16} />
            <Label x={PANEL.x + 22} y={BASE + 26} size={20} color={DIM} weight={600}>
              log scale
            </Label>
            <Label x={PANEL.x + PANEL.w - 22} y={BASE + 26} size={22} color={SOFT} anchor="end" weight={700}>
              11 coefficients
            </Label>
            <line x1={PANEL.x + 20} y1={BASE} x2={PANEL.x + PANEL.w - 20} y2={BASE} stroke={DIM} strokeWidth={2} />
            {shown.map((v, j) => {
              const top = barY(v);
              return (
                <g key={j}>
                  <rect x={barX(j) - 12} y={top} width={24} height={BASE - top} rx={4} fill={AMBER} opacity={0.88} />
                  {lk > 0 && <rect x={barX(j) - 15} y={top - 3} width={30} height={BASE - top + 3} rx={6} fill="none" stroke={TEAL_LIT} strokeWidth={2.5} opacity={lk} />}
                </g>
              );
            })}
            <Label x={barX(jm)} y={barY(shown[jm]) - 12} size={40} color={INK} anchor="middle" weight={800}>
              {fmtCoef(shown[jm])}
            </Label>
            {n(scene.huge) > 0 && (
              <Label x={barX(1)} y={122} size={34} color={TROUBLE} anchor="middle" weight={800} o={clamp(n(scene.huge))}>
                huge
              </Label>
            )}
          </g>
        );
      })()}

      {/* ── the loss with a price ── */}
      <g>
        <Label x={1015} y={420} size={40} color={INK} anchor="middle" weight={700} o={n(scene.loss1)}>
          {'loss = miss'}
        </Label>
        <Label x={1015} y={474} size={34} color={VIOLET} anchor="middle" weight={700} o={n(scene.loss2)}>
          {n(scene.loss3) > 0.5 ? '+ λ · (size of weights)²' : '+ λ · …'}
        </Label>
        <Label x={1015} y={526} size={28} color={TEAL_LIT} anchor="middle" weight={700} o={n(scene.price)}>
          λ = the price
        </Label>
      </g>

      {/* ── held-out error against λ ── */}
      {chart > 0 && (() => {
        const dr = n(scene.draw);
        const lastK = Math.floor(dr * (K - 1) + 1e-6);
        const pts = Array.from({ length: K - 1 }, (_, j) => [kX(j + 1), chY(TE[j + 1])] as const).slice(0, Math.max(0, lastK));
        const sw = n(scene.sweet);
        return (
          <g opacity={chart}>
            <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={18} fill={`url(#${ID}-plate)`} stroke="#c9dcff" strokeOpacity={0.16} />
            <Label x={PANEL.x + 22} y={PANEL.y + 36} size={24} color={INK} weight={700}>
              held-out error
            </Label>
            <line x1={PANEL.x + 20} y1={BASE} x2={PANEL.x + PANEL.w - 20} y2={BASE} stroke={DIM} strokeWidth={2} />
            {dr > 0 && <circle cx={kX(0)} cy={chY(TE[0])} r={7} fill="#0b1120" stroke="#fff" strokeWidth={3} />}
            {lastK >= 1 && <line x1={kX(0)} y1={chY(TE[0])} x2={kX(1)} y2={chY(TE[1])} stroke="#fff" strokeWidth={2} strokeDasharray="5 6" opacity={0.6} />}
            {pts.length > 1 && <path d={pathOf(pts)} fill="none" stroke="#fff" strokeWidth={4} strokeLinejoin="round" />}
            {pts.map((p, j) => (j % 4 === 0 ? <circle key={j} cx={p[0]} cy={p[1]} r={5} fill="#0b1120" stroke="#fff" strokeWidth={2.5} /> : null))}
            <Label x={kX(14)} y={chY(TE[14]) - 60} size={28} color={TROUBLE} anchor="middle" weight={800} o={n(scene.little)}>
              too little
            </Label>
            <Label x={kX(56)} y={chY(TE[56]) - 44} size={28} color={TROUBLE} anchor="middle" weight={800} o={n(scene.much)}>
              too much
            </Label>
            {sw > 0 && (
              <g opacity={clamp(sw)}>
                <Ring x={kX(BEST)} y={chY(TE[BEST])} r={18 + 3 * breathe} color={GREEN_LIT} w={4} />
                <Label x={kX(BEST)} y={chY(TE[BEST]) - 34} size={28} color={GREEN_LIT} anchor="middle" weight={800}>
                  {`best λ ${LAM[BEST].toFixed(2)}`}
                </Label>
              </g>
            )}
          </g>
        );
      })()}

      {/* ── the λ slider ── */}
      {slider > 0 && (() => {
        const hx = kX(kF);
        // the end ticks step aside whenever the λ readout (about 170px wide) comes near them
        const lblX = clamp(hx, 885, 1165);
        const zeroO = Math.abs(hx - kX(0)) < 50 ? 0 : clamp((lblX - 90 - (kX(0) + 14)) / 16);
        const kiloO = Math.abs(hx - kX(K - 1)) < 70 ? 0 : clamp((kX(K - 1) - 30 - (lblX + 90)) / 16);
        return (
          <g opacity={slider}>
            <line x1={kX(0)} y1={TRACK} x2={kX(K - 1)} y2={TRACK} stroke={DIM} strokeWidth={5} strokeLinecap="round" />
            <line x1={kX(0)} y1={TRACK} x2={hx} y2={TRACK} stroke={TEAL_LIT} strokeWidth={5} strokeLinecap="round" />
            <Label x={kX(0)} y={TRACK + 34} size={22} color={DIM} anchor="middle" weight={600} o={zeroO}>
              0
            </Label>
            <Label x={kX(K - 1)} y={TRACK + 34} size={22} color={DIM} anchor="middle" weight={600} o={kiloO}>
              1000
            </Label>
            {chart > 0 && <line x1={hx} y1={TRACK} x2={hx} y2={BASE} stroke={TEAL_LIT} strokeWidth={2} strokeDasharray="4 5" opacity={chart * 0.8} />}
            <circle cx={hx} cy={TRACK} r={13} fill={TEAL_LIT} stroke="#fff" strokeWidth={3} />
            <Label x={lblX} y={TRACK + 38} size={26} color={TEAL_LIT} anchor="middle" weight={800}>
              {`λ = ${kInt >= 0 ? fmtLam(LAM[kInt]) : fmtLam(lamNow)}`}
            </Label>
          </g>
        );
      })()}
      {n(scene.under) > 0 || n(scene.underNum) > 0 ? (
        <g>
          <Label x={1015} y={460} size={40} color={TROUBLE} anchor="middle" weight={800} o={n(scene.under)}>
            underfitting
          </Label>
          <Label x={1015} y={500} size={26} color={SOFT} anchor="middle" o={n(scene.underNum)}>
            {`training ${f3(TR[K - 1])} · held-out ${f3(TE[K - 1])}`}
          </Label>
        </g>
      ) : null}

      {/* ── training up, held-out down (line 7, and again at the end) ── */}
      {nums > 0 && (() => {
        const gap = np.size * 2.2;
        const row = (y: number, name: string, color: string, a: number, b: number, up: boolean, o: number, lit: number) => {
          const arrowColor = up ? TROUBLE : GREEN_LIT;
          return (
            <g opacity={o}>
              <Label x={812} y={y} size={np.size * 0.62} color={color} weight={700}>
                {name}
              </Label>
              <Label x={812} y={y + np.size * 1.05} size={np.size} color={INK} weight={800}>
                {`${f3(a)} → `}
                <tspan fill={arrowColor}>{f3(b)}</tspan>
              </Label>
              <Arrow x1={1210} y1={y + (up ? np.size * 0.95 : -np.size * 0.2)} x2={1210} y2={y + (up ? -np.size * 0.2 : np.size * 0.95)} color={arrowColor} w={5} head={14} />
              {lit > 0 && (
                <Label x={812} y={y + np.size * 1.05 + 42} size={30} color={arrowColor} weight={800} o={lit}>
                  {up ? 'worse' : 'better'}
                </Label>
              )}
            </g>
          );
        };
        return (
          <g opacity={nums}>
            {row(np.y, 'data you have', TRAIN_COL, TR[0], TR[BEST], true, n(scene.rowA), n(scene.litA))}
            {row(np.y + gap + (np.size > 40 ? 70 : 0), 'never seen: held out', '#ffffff', TE[0], TE[BEST], false, n(scene.rowB), n(scene.litB))}
          </g>
        );
      })()}

      {/* ── dropout blocks, then eight rows of them ── */}
      {n(scene.blocks) > 0 && (() => {
        const mU = members;
        const fl = n(scene.flick);
        const frame = Math.floor(fl * 14);
        const settled = fl >= 1;
        const rowsO = n(scene.rows);
        return (
          <g opacity={n(scene.blocks)}>
            {Array.from({ length: 8 }, (_, m) => {
              const u = m === 0 ? 1 : stag(mU, m, 8, 2.2);
              if (u <= 0) return null;
              const rowT = clamp(mU * 3);
              const y = m === 0 ? lerp(190, 92, rowT) : 92 + m * 46;
              const size = m === 0 ? lerp(34, 24, rowT) : 24;
              const step = size + (m === 0 ? lerp(6, 4, rowT) : 4);
              const x0 = m === 0 ? lerp(816, 812, rowT) : 812;
              return (
                <g key={m} opacity={m === 0 ? (mU > 0 ? rowsO : 1) : u * rowsO}>
                  {MASKS[m].map((keep, j) => {
                    let lit = keep;
                    if (m === 0 && !settled) lit = fl <= 0 ? true : j === 0 || ((frame * 7 + j * 13 + ((frame * j) % 5)) % 3 !== 0) === (frame % 2 === 0) || (fl > 0.8 && keep);
                    return <rect key={j} x={x0 + j * step} y={y - size} width={size} height={size} rx={5} fill={lit ? AMBER : '#1a2233'} stroke={lit ? '#ffd08a' : '#3a4558'} strokeWidth={1.5} />;
                  })}
                  {m === 0 && mU <= 0 && (
                    <g>
                      {[0, 1, 2, 10].map((j) => (
                        <Label key={j} x={x0 + j * step + size / 2} y={y + 28} size={22} color={SOFT} anchor="middle" weight={600} italic>
                          {j === 0 ? '1' : j === 1 ? 'x' : `x${sup(j)}`}
                        </Label>
                      ))}
                      <Label x={x0 + 9.5 * step - 18} y={y + 28} size={22} color={DIM} anchor="middle">
                        …
                      </Label>
                    </g>
                  )}
                  {mU > 0 && (
                    <Label x={1222} y={y - 2} size={24} color={INK} anchor="end" weight={700} o={clamp(u * 2 - 1)}>
                      {MEMBER_TE[m].toFixed(3)}
                    </Label>
                  )}
                </g>
              );
            })}
            <Label x={1015} y={110} size={40} color={INK} anchor="middle" weight={800} o={n(scene.dropName) * (1 - clamp(mU * 4))}>
              dropout
            </Label>
            <Label x={1222} y={62} size={20} color={SOFT} anchor="end" weight={600} o={clamp(mU * 3) * rowsO}>
              held-out error
            </Label>
          </g>
        );
      })()}
      {n(scene.typical) > 0 && (() => {
        const t = smooth(n(scene.tyPos));
        const big = lerp(80, 34, t);
        const lab = lerp(28, 24, t);
        return (
          <g>
            <g opacity={n(scene.typical)}>
              <Label x={lerp(1015, 1000, t)} y={lerp(120, 512, t)} size={lab} color={SOFT} anchor={t > 0.5 ? 'end' : 'middle'} weight={700}>
                typical member
              </Label>
              <Label x={lerp(1015, 1020, t)} y={lerp(200, 514, t)} size={big} color={INK} anchor={t > 0.5 ? 'start' : 'middle'} weight={800}>
                {MEMBER_MEAN.toFixed(3)}
              </Label>
            </g>
            <g opacity={n(scene.theAvg)}>
              <Label x={lerp(1015, 1000, t)} y={lerp(290, 560, t)} size={lab} color={AMBER} anchor={t > 0.5 ? 'end' : 'middle'} weight={700}>
                the average
              </Label>
              <Label x={lerp(1015, 1020, t)} y={lerp(370, 562, t)} size={big} color={GREEN_LIT} anchor={t > 0.5 ? 'start' : 'middle'} weight={800}>
                {AVG_TE.toFixed(3)}
              </Label>
            </g>
          </g>
        );
      })()}

      {/* ── a crowd of thinned networks sharing one set of weights ── */}
      {n(scene.crowd) > 0 && (() => {
        const cr = n(scene.crowd);
        const sh = n(scene.shared);
        return (
          <g>
            {DROPS.map((drop, c) => {
              const u = stag(cr, c, DROPS.length, 2);
              if (u <= 0) return null;
              const cx = 960 + c * 34;
              const cy = 250 - c * 30;
              return (
                <g key={c} opacity={u}>
                  <rect x={cx - 110} y={cy - 92} width={220} height={184} rx={16} fill="#0d1424" stroke="#c9dcff" strokeOpacity={0.25} strokeWidth={1.5} />
                  {NET_IN.map((iy, i) =>
                    NET_HID.map((hy, h) =>
                      drop.includes(h) ? null : <line key={`${i}-${h}`} x1={cx - 70} y1={cy + iy} x2={cx} y2={cy + hy} stroke={AMBER} strokeWidth={1.6} opacity={0.55} />,
                    ),
                  )}
                  {NET_HID.map((hy, h) => (drop.includes(h) ? null : <line key={h} x1={cx} y1={cy + hy} x2={cx + 70} y2={cy} stroke={AMBER} strokeWidth={1.6} opacity={0.55} />))}
                  {NET_IN.map((iy, i) => (
                    <circle key={i} cx={cx - 70} cy={cy + iy} r={9} fill="#c9dcff" />
                  ))}
                  {NET_HID.map((hy, h) =>
                    drop.includes(h) ? (
                      <g key={h}>
                        <circle cx={cx} cy={cy + hy} r={10} fill="#1a2233" stroke="#3a4558" strokeWidth={2} />
                        <path d={`M${cx - 7},${cy + hy - 7}L${cx + 7},${cy + hy + 7}M${cx + 7},${cy + hy - 7}L${cx - 7},${cy + hy + 7}`} stroke={TROUBLE} strokeWidth={3} strokeLinecap="round" />
                      </g>
                    ) : (
                      <circle key={h} cx={cx} cy={cy + hy} r={10} fill={AMBER} />
                    ),
                  )}
                  <circle cx={cx + 70} cy={cy} r={10} fill="#c9dcff" />
                </g>
              );
            })}
            {sh > 0 && (
              <g opacity={sh}>
                {DROPS.map((_, c) => (
                  <line key={c} x1={960 + c * 34} y1={250 - c * 30 + 92} x2={960 + c * 34} y2={392} stroke={TEAL_LIT} strokeWidth={2} strokeDasharray="4 5" opacity={0.7} />
                ))}
                <rect x={860} y={392} width={300 * smooth(sh)} height={18} rx={9} fill={TEAL_LIT} />
                <Label x={1010} y={448} size={28} color={TEAL_LIT} anchor="middle" weight={800}>
                  one set of weights
                </Label>
              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;

// Verifiable Rewards, chapter 1: a cloud of 4,000 candidates, picked best-of-n by a preference judge and by the tests.
import { CanvasLayer, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  CAND,
  Candidate,
  DIM,
  INK,
  JUDGE,
  JUDGE_LIT,
  JudgeDial,
  LockPick,
  PASS,
  PolicyTubes,
  SOFT,
  TestSlab,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-rlvr-1';

// ── the simulation: 4,000 made-up candidates (the same draw as the book has always used) ──────────────
const N = 4000;
const FLU: number[] = [];
const COR: number[] = [];
const LOOP: boolean[] = [];
const PREF: number[] = [];
{
  const rand = mulberry32(11);
  const g = gaussian(rand);
  for (let i = 0; i < N; i++) {
    const f = rand();
    const c = rand() < 0.22 + 0.3 * f ? 1 : 0;
    const loop = c === 0 && rand() < 0.08; // confident nonsense: wrong but persuasive
    FLU.push(f);
    COR.push(c);
    LOOP.push(loop);
    PREF.push(1.1 * f + 0.35 * c + 0.18 * g() + (loop ? 1.0 + 0.25 * g() : 0));
  }
}
const P = COR.reduce((a, b) => a + b, 0) / N; // 0.376
const ORDER = [...PREF.keys()].sort((a, b) => PREF[b] - PREF[a]);
const LOOPS = [...PREF.keys()].filter((i) => LOOP[i]);

/** Exact best-of-n against the judge: the chance the top-scored of n draws (with replacement) truly passes. */
function judgeAcc(n: number): { acc: number; loop: number } {
  let acc = 0;
  let loop = 0;
  for (let r = 0; r < N; r++) {
    const w = Math.pow((N - r) / N, n) - Math.pow((N - r - 1) / N, n);
    acc += w * COR[ORDER[r]];
    loop += w * (LOOP[ORDER[r]] ? 1 : 0);
  }
  return { acc, loop };
}
const testAcc = (n: number) => 1 - Math.pow(1 - P, n);
// sampled on log2 n from 0 to 8, smoothly
const CURVE_U = Array.from({ length: 65 }, (_, k) => (k / 64) * 8);
const CURVE_J = CURVE_U.map((u) => judgeAcc(Math.pow(2, u)).acc);
const CURVE_T = CURVE_U.map((u) => testAcc(Math.pow(2, u)));
const PEAK = judgeAcc(8).acc; // 0.619
const END = judgeAcc(256); // 0.016, 98% nonsense

// per-dot look
const DROP: number[] = [];
const PHASE: number[] = [];
const SPEED: number[] = [];
const FALL: number[] = [];
{
  const r = mulberry32(5);
  for (let i = 0; i < N; i++) {
    DROP.push(r());
    PHASE.push(r() * Math.PI * 2);
    SPEED.push(0.6 + r() * 0.8);
    FALL.push(60 + r() * 380);
  }
}

// three draws, fixed: a best-of-8 the judge gets right, a best-of-256 it gets wrong, and 8 for the tests
const drawN = (seed: number, n: number) => {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => Math.floor(r() * N));
};
const D8 = drawN(2, 8);
const D8_TOP = D8.reduce((b, i, k) => (PREF[i] > PREF[D8[b]] ? k : b), 0);
const D256 = drawN(104, 256);
const W256 = D256.reduce((b, i) => (PREF[i] > PREF[b] ? i : b), D256[0]);
const DT = drawN(223, 8);
const DT_WIN = DT.findIndex((i) => COR[i] === 1);
const SWEET = LOOPS.reduce((b, i) => (PREF[i] > PREF[b] ? i : b), LOOPS[0]);
// green dots that "passed but are buggy": an example, not data
const BUGGY = ORDER.filter((i) => COR[i] && FLU[i] > 0.25 && FLU[i] < 0.8).filter((_, k) => k % 37 === 3).slice(0, 7);

// ── layout ────────────────────────────────────────────────────────────────
// A: the cloud fills the stage. B: it sits on the left and the chart takes the right.
const ax = (f: number) => 200 + f * 900;
const ay = (p: number) => 505 - ((p + 0.5) / 3.2) * 350;
const bx = (f: number) => 125 + f * 475;
const by = (p: number) => 505 - ((p + 0.5) / 3.2) * 365;
const AX = FLU.map(ax);
const AY = PREF.map(ay);
const BX = FLU.map(bx);
const BY = PREF.map(by);

const CX0 = 755;
const CX1 = 1160;
const CY0 = 495;
const CY1 = 215;
const cx = (u: number) => CX0 + (u / 8) * (CX1 - CX0);
const cy = (v: number) => CY0 - v * (CY0 - CY1);
const curvePath = (vals: number[], upto: number) => {
  const last = Math.max(0, Math.min(8, upto));
  let d = '';
  for (let k = 0; k < CURVE_U.length; k++) {
    const u = CURVE_U[k];
    if (u > last) {
      const k0 = k - 1;
      const f = (last - CURVE_U[k0]) / (u - CURVE_U[k0]);
      d += ` L${cx(last).toFixed(1)},${cy(lerp(vals[k0], vals[k], f)).toFixed(1)}`;
      break;
    }
    d += `${k ? ' L' : 'M'}${cx(u).toFixed(1)},${cy(vals[k]).toFixed(1)}`;
  }
  return d;
};
const curveAt = (vals: number[], u: number) => {
  const c = Math.max(0, Math.min(8, u)) * 8;
  const k = Math.min(63, Math.floor(c));
  return lerp(vals[k], vals[k + 1], c - k);
};

const ROW_X = (k: number) => 735 + k * 62;
const CHOOSER = { x: 800, y: 108 };
const KEPT = { x: 915, y: 108 };
const CHECK = { x: 1030, y: 108 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, voice.duration * 0.9, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the cracked dial, then the slab beside it
  const dial = tl.channel('dial', { x: 640, y: 290, r: 190, o: 0 });
  const needle = tl.channel('needle', 0.5);
  const squash = tl.channel('squash', 0);
  const crack = tl.channel('crack', 0);
  const diag = tl.channel('diag', 0);
  const slab = tl.channel('slab', { x: 1440, y: 265, w: 190, h: 270, o: 1 });
  const treatL = tl.channel('treatL', 0);
  const names = tl.channel('names', 0);
  const markU = tl.channel('markU', 0);
  const markSign = tl.channel('markSign', 1);
  tl.tween(dial, { x: 640, y: 290, r: 190, o: 1 }, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(needle, 0.62, { at: 0.4, dur: 1.6, ease: ease.move });
  tl.tween(needle, 1.13, { at: voice.on(0, 'squeeze'), dur: 2.0, ease: ease.move });
  tl.tween(squash, 1, { at: voice.on(0, 'squeeze'), dur: 2.0, ease: ease.move });
  tl.tween(crack, 1, { at: voice.on(0, 'broke') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(squash, 0, { at: voice.on(0, 'broke'), dur: 0.5, ease: ease.pop });
  tl.tween(diag, 1, { at: voice.on(0, 'diagnosis'), dur: 0.5, ease: ease.enter });
  const tTreat = voice.on(0, 'treatment');
  tl.tween(dial, { x: 400, y: 265, r: 145, o: 1 }, { at: tTreat, dur: 1.2, ease: ease.move });
  tl.tween(slab, { x: 880, y: 265, w: 190, h: 270, o: 1 }, { at: tTreat, dur: 1.2, ease: ease.move });
  tl.tween(treatL, 1, { at: tTreat + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(diag, 0, { at: voice.on(0, 'model#2') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(treatL, 0, { at: voice.on(0, 'model#2') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(names, 1, { at: voice.on(0, 'model#2'), dur: 0.5, ease: ease.enter });
  tl.tween(markU, 1, { at: voice.on(0, 'executable'), dur: 1.0, ease: ease.linear });
  const tOut = voice.end(0) + 0.1;
  tl.tween(names, 0, { at: tOut, dur: 0.4, ease: ease.move });
  tl.tween(dial, { x: -200, y: 265, r: 145, o: 1 }, { at: tOut, dur: 0.9, ease: ease.move });
  tl.tween(slab, { x: 1500, y: 265, w: 190, h: 270, o: 1 }, { at: tOut, dur: 0.9, ease: ease.move });
  tl.set(markU, 0, tOut + 1);

  // line 1: the cloud
  const pour = tl.channel('pour', 0);
  const count = tl.channel('count', 0);
  const axX = tl.channel('axX', 0);
  const axY = tl.channel('axY', 0);
  const green = tl.channel('green', 0);
  const pctL = tl.channel('pctL', 0);
  tl.tween(pour, 1, { at: voice.on(1, 'Four') - 0.1, dur: 2.4, ease: ease.linear });
  tl.tween(count, 4000, { at: voice.on(1, 'Four'), dur: 1.4, ease: ease.enter });
  tl.tween(axX, 1, { at: voice.on(1, 'Sideways'), dur: 1.0, ease: ease.draw });
  tl.tween(axY, 1, { at: voice.on(1, 'Upward'), dur: 1.0, ease: ease.draw });
  tl.tween(green, 1, { at: voice.on(1, 'thirty'), dur: 1.0, ease: ease.enter });
  tl.tween(pctL, 1, { at: voice.on(1, 'thirty'), dur: 0.8, ease: ease.enter });

  // line 2: confident nonsense
  const red = tl.channel('red', 0);
  const fiveL = tl.channel('fiveL', 0);
  const cnL = tl.channel('cnL', 0);
  const topLine = tl.channel('topLine', 0);
  const smallDial = tl.channel('smallDial', 0);
  tl.tween(red, 1, { at: voice.on(2, 'five'), dur: 1.6, ease: ease.move });
  tl.tween(fiveL, 1, { at: voice.on(2, 'five'), dur: 0.6, ease: ease.enter });
  tl.tween(cnL, 1, { at: voice.on(2, 'confident'), dur: 0.6, ease: ease.enter });
  tl.tween(topLine, 1, { at: voice.on(2, 'near'), dur: 0.8, ease: ease.draw });
  tl.tween(smallDial, 1, { at: voice.on(2, 'persuasiveness'), dur: 0.6, ease: ease.enter });

  // line 3: best of n
  const intro = tl.channel('intro', 1); // the 4,000 and 38% labels
  tl.tween(intro, 0, { at: voice.end(2) + 0.2, dur: 0.6, ease: ease.move });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(3, 'optimization'), dur: 1.4, ease: ease.move });
  tl.tween(topLine, 0, { at: voice.on(3, 'optimization'), dur: 0.6, ease: ease.move });
  tl.tween(cnL, 0, { at: voice.on(3, 'optimization'), dur: 0.5, ease: ease.move });
  const pulse8 = tl.channel('pulse8', 0);
  const fly8 = tl.channel('fly8', 0);
  const keep8 = tl.channel('keep8', 0);
  const back8 = tl.channel('back8', 0);
  const rowL = tl.channel('rowL', 0);
  const chooserL = tl.channel('chooserL', 0);
  const keptL = tl.channel('keptL', 0);
  const checkIn = tl.channel('checkIn', 0);
  const checkL = tl.channel('checkL', 0);
  const keptRing = tl.channel('keptRing', 0);
  tl.tween(pulse8, 1, { at: voice.on(3, 'best'), dur: 1.4, ease: ease.linear });
  tl.tween(fly8, 1, { at: voice.on(3, 'Draw'), dur: 1.1, ease: ease.move });
  tl.tween(rowL, 1, { at: voice.on(3, 'Draw'), dur: 0.5, ease: ease.enter });
  tl.tween(smallDial, 2, { at: voice.on(3, 'keep') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(keep8, 1, { at: voice.on(3, 'highest') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(keptL, 1, { at: voice.on(3, 'highest') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(back8, 1, { at: voice.after(3, 'highest') + 0.2, dur: 0.9, ease: ease.move });
  tl.tween(rowL, 0, { at: voice.after(3, 'highest') + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(checkIn, 1, { at: voice.on(3, 'truly') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(checkL, 1, { at: voice.on(3, 'truly'), dur: 0.5, ease: ease.enter });
  tl.tween(markU, 1, { at: voice.on(3, 'passes') - 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(keptRing, 1, { at: voice.after(3, 'tests'), dur: 0.4, ease: ease.enter });
  tl.tween(chooserL, 1, { at: voice.on(3, 'preference'), dur: 0.5, ease: ease.enter });
  tl.tween(fiveL, 0, { at: voice.end(3) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(checkL, 0, { at: voice.end(3) + 0.2, dur: 0.4, ease: ease.move });

  // line 4: the hill of doom
  const chart = tl.channel('chart', 0);
  const traceJ = tl.channel('traceJ', 0);
  tl.tween(chart, 1, { at: voice.on(4, 'Accuracy') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(traceJ, 3, { at: voice.on(4, 'Accuracy'), dur: voice.on(4, 'two') - voice.on(4, 'Accuracy') + 0.2, ease: ease.move });
  tl.tween(traceJ, 8, { at: voice.on(4, 'collapses') - 0.1, dur: 1.5, ease: ease.move });
  const flash = tl.channel('flash', 0);
  const win256 = tl.channel('win256', 0);
  const nl98 = tl.channel('nl98', 0);
  tl.tween(flash, 1, { at: voice.on(4, 'high'), dur: 1.8, ease: ease.linear });
  tl.tween(keptRing, 0, { at: voice.on(4, 'high'), dur: 0.3, ease: ease.move });
  tl.tween(win256, 1, { at: voice.on(4, 'pressure') - 0.1, dur: 0.9, ease: ease.move });
  tl.set(markU, 0, voice.on(4, 'pressure'));
  tl.set(markSign, -1, voice.on(4, 'pressure'));
  tl.tween(markU, 1, { at: voice.on(4, 'ninety'), dur: 0.7, ease: ease.linear });
  tl.tween(nl98, 1, { at: voice.on(4, 'ninety'), dur: 0.6, ease: ease.enter });

  // line 5: the tests choose
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.on(5, 'different'), dur: 1.0, ease: ease.move });
  tl.tween(chooserL, 0, { at: voice.on(5, 'different'), dur: 0.4, ease: ease.move });
  tl.tween(win256, 2, { at: voice.on(5, 'different'), dur: 0.6, ease: ease.move });
  tl.tween(checkIn, 0, { at: voice.on(5, 'different'), dur: 0.01 });
  tl.set(markU, 0, voice.on(5, 'different'));
  tl.set(markSign, 1, voice.on(5, 'different'));
  const flyT = tl.channel('flyT', 0);
  const markT = tl.channel('markT', 0);
  const winT = tl.channel('winT', 0);
  const backT = tl.channel('backT', 0);
  const testL = tl.channel('testL', 0);
  tl.tween(testL, 1, { at: voice.on(5, 'different') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(flyT, 1, { at: voice.on(5, 'actually') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(markT, 1, { at: voice.on(5, 'tests'), dur: 1.2, ease: ease.linear });
  tl.tween(winT, 1, { at: voice.on(5, 'wins'), dur: 0.9, ease: ease.move });
  tl.tween(markU, 1, { at: voice.on(5, 'wins') + 0.6, dur: 0.6, ease: ease.linear });
  tl.tween(backT, 1, { at: voice.after(5, 'passing'), dur: 0.9, ease: ease.move });
  const traceT = tl.channel('traceT', 0);
  tl.tween(traceT, 4, { at: voice.on(5, 'curve'), dur: voice.after(6, 'samples') - voice.on(5, 'curve'), ease: ease.linear });
  tl.tween(traceT, 8, { at: voice.after(6, 'samples'), dur: 1.6, ease: ease.move });
  const formula = tl.channel('formula', 0);
  tl.tween(formula, 1, { at: voice.on(5, 'chance'), dur: 0.7, ease: ease.enter });
  tl.tween(nl98, 0, { at: voice.end(5) + 0.2, dur: 0.5, ease: ease.move });

  // line 6: 99.95%, the sweet-talker stopped, and the tests' blind spots
  const l9995 = tl.channel('l9995', 0);
  tl.tween(l9995, 1, { at: voice.on(6, '99.95') - 0.05, dur: 0.6, ease: ease.enter });
  const sweet = tl.channel('sweet', 0);
  tl.tween(winT, 2, { at: voice.on(6, 'You') - 0.3, dur: 0.4, ease: ease.move });
  tl.set(markU, 0, voice.on(6, 'You'));
  tl.set(markSign, -1, voice.on(6, 'You'));
  tl.tween(sweet, 1, { at: voice.on(6, 'You'), dur: 0.9, ease: ease.move });
  tl.tween(markU, 1, { at: voice.on(6, 'sweet') + 0.2, dur: 0.6, ease: ease.linear });
  tl.tween(sweet, 2, { at: voice.after(6, 'suite') - 0.1, dur: 0.9, ease: ease.move });
  const bugs = tl.channel('bugs', 0);
  tl.tween(bugs, 1, { at: voice.on(6, 'miss'), dur: 0.9, ease: ease.enter });
  const x80 = tl.channel('x80', 0);
  tl.tween(x80, 1, { at: voice.on(6, '80'), dur: 1.0, ease: ease.enter });
  const fell = tl.channel('fell', 0);
  tl.tween(fell, 1, { at: voice.on(6, 'up#1'), dur: 0.7, ease: ease.enter });
  tl.tween(formula, 0, { at: voice.end(6) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(keptL, 0, { at: voice.after(6, 'suite') + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(testL, 0, { at: voice.after(6, 'suite') + 0.6, dur: 0.5, ease: ease.move });

  // line 7: a snapshot, and a proxy
  const late = tl.channel('late', 0);
  tl.tween(late, 1, { at: voice.on(6, 'But'), dur: 0.6, ease: ease.move });
  const snap = tl.channel('snap', 0);
  const snapCrack = tl.channel('snapCrack', 0);
  tl.tween(snap, 1, { at: voice.on(7, 'snapshot') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(snapCrack, 1, { at: voice.on(7, 'finds'), dur: 0.9, ease: ease.enter });
  const proxy = tl.channel('proxy', 0);
  tl.tween(proxy, 1, { at: voice.on(7, 'proxy') - 0.1, dur: 0.9, ease: ease.move });
  const good = tl.channel('good', 0);
  tl.tween(good, 1, { at: voice.on(7, 'only#2'), dur: 0.8, ease: ease.move });

  // line 8: RLVR
  const outro = tl.channel('outro', 0);
  tl.tween(outro, 1, { at: voice.end(7) + 0.2, dur: 1.0, ease: ease.move });
  const rlvr = tl.channel('rlvr', 0);
  tl.tween(rlvr, 1, { at: voice.on(8, 'reinforcement'), dur: 0.9, ease: ease.enter });
  const loopIn = tl.channel('loopIn', 0);
  tl.tween(loopIn, 1, { at: voice.on(8, 'policy') - 0.1, dur: 1.0, ease: ease.move });
  tl.set(markU, 0, voice.on(8, 'policy') - 0.1);
  tl.set(markSign, 1, voice.on(8, 'policy') - 0.1);
  tl.tween(markU, 1, { at: voice.on(8, 'checks'), dur: 0.8, ease: ease.linear });
  const group = tl.channel('group', 0);
  tl.tween(group, 1, { at: voice.on(8, 'group-relative') - 0.1, dur: 1.0, ease: ease.move });
  const leave = tl.channel('leave', 0);
  tl.tween(leave, 1, { at: voice.on(8, 'new') - 0.1, dur: 1.6, ease: ease.linear });

  return {
    tl, drift, dial, needle, squash, crack, diag, slab, treatL, names, markU, markSign,
    pour, count, axX, axY, green, pctL, red, fiveL, cnL, topLine, smallDial, intro, split,
    pulse8, fly8, keep8, back8, rowL, chooserL, keptL, checkIn, checkL, keptRing,
    chart, traceJ, flash, win256, nl98, swap, flyT, markT, winT, backT, testL, traceT, formula,
    l9995, late, sweet, bugs, x80, fell, snap, snapCrack, proxy, good, outro, rlvr, loopIn, group, leave,
  };
}
const scene = buildScene();

// where dot i sits now
const dotX = (i: number, sp: number) => lerp(AX[i], BX[i], sp);
const dotY = (i: number, sp: number) => lerp(AY[i], BY[i], sp);
// the slab's edge, where the exploit ends up
const EDGE = { x: 1058, y: 400 };

const D8_SET = new Set(D8);
const DT_SET = new Set(DT);

const CANVAS = { x: 40, y: 40, w: 1160, h: 540 };
function drawCloud(ctx: CanvasRenderingContext2D, s: SceneState) {
  const pour = s.get(scene.pour);
  if (pour <= 0) return;
  ctx.translate(-CANVAS.x, -CANVAS.y);
  const sp = s.get(scene.split);
  const drift = s.get(scene.drift);
  const green = s.get(scene.green);
  const red = s.get(scene.red);
  const outro = s.get(scene.outro);
  const leave = s.get(scene.leave);
  const fly8 = s.get(scene.fly8);
  const back8 = s.get(scene.back8);
  const flyT = s.get(scene.flyT);
  const backT = s.get(scene.backT);
  const flash = s.get(scene.flash);
  const sweet = s.get(scene.sweet);
  const win256 = s.get(scene.win256);
  const dim = 1 - 0.55 * outro;
  const rad = lerp(2.3, 1.9, sp);
  const out8 = fly8 > 0.01 && back8 < 0.99;
  const outT = flyT > 0.01 && backT < 0.99;
  for (let i = 0; i < N; i++) {
    const d = clamp01((pour * 1.4 - DROP[i] * 1.0) / 0.4);
    if (d <= 0) continue;
    if (out8 && D8_SET.has(i)) continue;
    if (outT && DT_SET.has(i)) continue;
    if (i === SWEET && sweet > 0.01 && sweet < 1.99) continue;
    if (i === W256 && win256 > 0.01 && win256 < 1.99) continue;
    const e = 1 - Math.pow(1 - d, 3);
    const jx = Math.sin(drift * SPEED[i] + PHASE[i]) * 1.4;
    const jy = Math.cos(drift * SPEED[i] * 0.8 + PHASE[i]) * 1.4;
    let x = dotX(i, sp) + jx;
    let y = lerp(dotY(i, sp) - FALL[i], dotY(i, sp), e) + jy;
    let r = rad;
    let col = '#8da2be';
    let a = 0.5 * e;
    if (COR[i] && green > 0) {
      col = mix('#8da2be', PASS, green);
      a = lerp(0.5, 0.78, green) * e;
      r = rad * (1 + 0.5 * bump(green));
    }
    if (LOOP[i] && red > 0) {
      col = mix('#8da2be', BAD, clamp01(red * 1.6));
      a = lerp(0.5, 0.95, red) * e;
      r = rad * (1 + 0.7 * red);
      if (leave > 0) {
        const k = LOOPS.indexOf(i);
        const u = smooth(clamp01((leave * 1.5 - (k / LOOPS.length) * 0.5) / 1));
        x = lerp(x, EDGE.x, u);
        y = lerp(y, EDGE.y, u);
        a = lerp(a, 0.9, u) * (u > 0.98 ? 0 : 1);
        ctx.globalAlpha = a;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
    }
    ctx.globalAlpha = a * dim;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // the 256 drawn at high pressure, ringed in gold for a moment
  if (flash > 0.01 && flash < 0.99) {
    const a = bump(flash);
    ctx.globalAlpha = 0.9 * a;
    ctx.strokeStyle = JUDGE_LIT;
    ctx.lineWidth = 1.4;
    for (const i of D256) {
      ctx.beginPath();
      ctx.arc(dotX(i, sp), dotY(i, sp), 4.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

/** a tile flying between a dot in the cloud and a place on the right */
const flyPos = (i: number, tx: number, ty: number, u: number): [number, number] => {
  const e = smooth(u);
  const x0 = BX[i];
  const y0 = BY[i];
  return [lerp(x0, tx, e), lerp(y0, ty, e) - Math.sin(Math.PI * e) * 30];
};

export function Render({ s }: { s: SceneState }) {
  function g<T>(c: ChannelRef<T>): T {
    return s.get(c);
  }
  const drift = g(scene.drift);
  const dial = g(scene.dial);
  const slab = g(scene.slab);
  const sp = g(scene.split);
  const markU = g(scene.markU);
  const markSign = g(scene.markSign);
  const marks = [0, 1, 2, 3].map((i) => stag(markU, i, 4, 1) * (markSign >= 0 ? 1 : -1));
  const swap = g(scene.swap);
  const outro = g(scene.outro);
  const proxy = g(scene.proxy);
  const loopIn = g(scene.loopIn);
  const chart = g(scene.chart) * (1 - outro);
  const smallDial = g(scene.smallDial);
  const intro = g(scene.intro);

  // the slab, wherever it is in this chapter
  const checkIn = g(scene.checkIn);
  let slabX = slab.x;
  let slabY = slab.y;
  let slabW = slab.w;
  let slabH = slab.h;
  let slabO = slab.o;
  let slabBoxes = 4;
  if (checkIn > 0.01 || swap > 0.01) {
    const atCheck = { x: lerp(CHECK.x + 160, CHECK.x, checkIn), y: CHECK.y, w: 52, h: 76 };
    const atChooser = { x: CHOOSER.x, y: CHOOSER.y, w: 60, h: 88 };
    const e = swap;
    slabX = lerp(atCheck.x, atChooser.x, e);
    slabY = lerp(atCheck.y, atChooser.y, e);
    slabW = lerp(atCheck.w, atChooser.w, e);
    slabH = lerp(atCheck.h, atChooser.h, e);
    slabO = Math.max(checkIn, swap);
  }
  if (loopIn > 0.01) {
    slabX = lerp(slabX, 1110, loopIn);
    slabY = lerp(slabY, 400, loopIn);
    slabW = lerp(slabW, 90, loopIn);
    slabH = lerp(slabH, 130, loopIn);
  }
  if (proxy > 0.01 && loopIn < 0.01) {
    slabX = lerp(slabX, 800, proxy);
  }

  // the judge's dial: big in line 0, small beside the top-ranks line in line 2, the chooser in lines 3 and 4
  let dX = dial.x;
  let dY = dial.y;
  let dR = dial.r * (1 - 0.06 * g(scene.squash));
  let dO = dial.o;
  let dV = g(scene.needle) + Math.sin(drift * 3) * 0.01;
  let dCrack = g(scene.crack);
  if (smallDial > 0.01) {
    const linePos = { x: lerp(ax(0.05), bx(0.05), sp), y: lerp(ay(1.48), by(1.48), sp) - 42 };
    const u1 = clamp01(smallDial);
    const u2 = clamp01(smallDial - 1);
    dX = lerp(linePos.x, CHOOSER.x, u2);
    dY = lerp(linePos.y, CHOOSER.y, u2);
    dR = lerp(28, 40, u2);
    dO = u1 * (1 - swap);
    dY += swap * 60;
    dV = 0.82 + Math.sin(drift * 2.3) * 0.04;
    dCrack = 0;
  }

  const count = Math.round(g(scene.count));
  const axX = g(scene.axX) * (1 - outro);
  const axY = g(scene.axY) * (1 - outro);
  const pctL = g(scene.pctL) * intro;
  const fiveL = g(scene.fiveL);
  const cnL = g(scene.cnL);
  const topLine = g(scene.topLine);
  const red = g(scene.red);

  // axes of the cloud
  const axBottom = lerp(520, 515, sp);
  const axLeft = lerp(178, 106, sp);
  const axRight = lerp(1110, 612, sp);
  const axTop = lerp(150, 135, sp);


  // the draw of eight, judged by the dial
  const fly8 = g(scene.fly8);
  const keep8 = g(scene.keep8);
  const back8 = g(scene.back8);
  const pulse8 = g(scene.pulse8);
  const keptRing = g(scene.keptRing);
  const win256 = g(scene.win256);
  const flyT = g(scene.flyT);
  const markT = g(scene.markT);
  const winT = g(scene.winT);
  const backT = g(scene.backT);
  const traceJ = g(scene.traceJ);
  const traceT = g(scene.traceT);
  const sweet = g(scene.sweet);
  const bugs = g(scene.bugs) * (1 - outro);
  const good = g(scene.good);
  const snap = g(scene.snap) * (1 - outro);
  const snapCrack = g(scene.snapCrack);
  const rlvr = g(scene.rlvr);
  const group = g(scene.group);
  const leave = g(scene.leave);
  const dimJ = 1 - 0.5 * swap;
  const late = g(scene.late);

  return (
    <g>
      {/* line 0: the judge and the slab */}
      <JudgeDial id={`${ID}-dial`} x={dX} y={dY} r={dR} v={dV} crack={dCrack} opacity={dO} />
      {g(scene.diag) > 0.01 && (
        <Txt x={dX + dR + 24} y={dY - dR * 0.25} size={30} color={JUDGE_LIT} opacity={g(scene.diag)}>
          diagnosis
        </Txt>
      )}
      <TestSlab
        id={`${ID}-slab`}
        x={slabX}
        y={slabY}
        w={slabW}
        h={slabH}
        marks={marks}
        opacity={slabO * (1 - 0.0 * outro)}
        glow={bump(markU) * 0.8}
      />
      <Txt x={slab.x} y={slab.y + 190} size={30} color={PASS} anchor="middle" opacity={g(scene.treatL)}>
        treatment
      </Txt>
      {g(scene.names) > 0.01 && (
        <g>
          <Txt x={dial.x} y={dial.y + 190} size={32} color={JUDGE_LIT} anchor="middle" opacity={g(scene.names)}>
            preference judge
          </Txt>
          <Txt x={dial.x} y={dial.y + 222} size={24} color={SOFT} anchor="middle" weight={500} opacity={g(scene.names)}>
            a model of approval
          </Txt>
          <Txt x={slab.x} y={slab.y + 190} size={32} color={PASS} anchor="middle" opacity={g(scene.names) * clamp01(markU * 3)}>
            test suite
          </Txt>
          <Txt x={slab.x} y={slab.y + 222} size={24} color={SOFT} anchor="middle" weight={500} opacity={g(scene.names) * clamp01(markU * 3)}>
            runs the code
          </Txt>
        </g>
      )}

      {/* the cloud */}
      <CanvasLayer state={s} draw={drawCloud} x={CANVAS.x} y={CANVAS.y} width={CANVAS.w} height={CANVAS.h} />

      {/* its axes */}
      {axX > 0.01 && (
        <g opacity={clamp01(axX * 2)}>
          <line x1={axLeft} y1={axBottom} x2={lerp(axLeft, axRight, axX)} y2={axBottom} stroke={DIM} strokeWidth={2} />
          <path d={`M${lerp(axLeft, axRight, axX)},${axBottom} l-10,-6 l0,12 z`} fill={DIM} />
          <Txt x={axRight} y={axBottom - 16} size={lerp(26, 22, sp)} color={SOFT} anchor="end" opacity={clamp01(axX * 2 - 1)}>
            sounds fluent, confident →
          </Txt>
        </g>
      )}
      {axY > 0.01 && (
        <g opacity={clamp01(axY * 2)}>
          <line x1={axLeft} y1={axBottom} x2={axLeft} y2={lerp(axBottom, axTop, axY)} stroke={DIM} strokeWidth={2} />
          <path d={`M${axLeft},${lerp(axBottom, axTop, axY)} l-6,10 l12,0 z`} fill={JUDGE} />
          <g transform={`translate(${axLeft - 16},${(axTop + axBottom) / 2}) rotate(-90)`}>
            <Txt x={0} y={0} size={lerp(26, 22, sp)} color={JUDGE_LIT} anchor="middle" opacity={clamp01(axY * 2 - 1)}>
              judge's score →
            </Txt>
          </g>
        </g>
      )}

      {/* line 1 and 2 numbers */}
      {count > 0 && intro > 0.01 && (
        <g opacity={intro}>
          <Txt x={110} y={112} size={60} weight={700}>
            {count.toLocaleString('en-US')}
          </Txt>
          <Txt x={288} y={86} size={24} color={SOFT} weight={500}>
            candidates
          </Txt>
          <Txt x={288} y={114} size={22} color={DIM} weight={500}>
            a simulation
          </Txt>
        </g>
      )}
      {pctL > 0.01 && (
        <g opacity={pctL}>
          <Txt x={490} y={112} size={60} weight={700} color={PASS}>
            {`${Math.round(38 * clamp01(pctL * 1.2))}%`}
          </Txt>
          <Txt x={632} y={86} size={24} color={SOFT} weight={500}>
            pass
          </Txt>
          <Txt x={632} y={114} size={24} color={SOFT} weight={500}>
            the tests
          </Txt>
        </g>
      )}
      {fiveL > 0.01 && (
        <g opacity={fiveL}>
          <Txt x={lerp(880, 300, sp)} y={112} size={60} weight={700} color={BAD} anchor="end">
            5%
          </Txt>
          <Txt x={lerp(894, 314, sp)} y={86} size={22} color={SOFT} weight={500}>
            ≈ 200 of 4,000
          </Txt>
          {cnL > 0.01 && (
            <Txt x={lerp(894, 314, sp)} y={114} size={26} color={BAD} opacity={cnL}>
              confident nonsense
            </Txt>
          )}
        </g>
      )}
      {topLine > 0.01 && (
        <g opacity={clamp01(topLine * 2)}>
          <line
            x1={lerp(ax(0.02), bx(0.02), sp)}
            x2={lerp(lerp(ax(0.02), ax(1.0), topLine), lerp(bx(0.02), bx(1.0), topLine), sp)}
            y1={lerp(ay(1.48), by(1.48), sp)}
            y2={lerp(ay(1.48), by(1.48), sp)}
            stroke={JUDGE_LIT}
            strokeWidth={2.5}
            strokeDasharray="10 8"
          />
          <Txt x={lerp(ax(1.0), bx(1.0), sp) + 6} y={lerp(ay(1.48), by(1.48), sp) + 34} size={24} color={JUDGE_LIT} anchor="end" opacity={clamp01(topLine * 2 - 1)}>
            judge's top ranks
          </Txt>
        </g>
      )}
      {smallDial > 0.01 && smallDial < 1.5 && (
        <Txt x={lerp(ax(0.05), bx(0.05), sp) + 38} y={lerp(ay(1.48), by(1.48), sp) - 34} size={24} color={JUDGE_LIT} opacity={clamp01(smallDial) * (1 - clamp01((smallDial - 1) * 4))}>
          trained to reward persuasion
        </Txt>
      )}

      {/* line 3: draw 8, keep the judge's favourite */}
      {pulse8 > 0.01 && fly8 < 0.05 &&
        D8.map((i, k) => (
          <circle key={k} cx={BX[i]} cy={BY[i]} r={5 + 10 * ((pulse8 * 2 + k * 0.13) % 1)} fill="none" stroke={JUDGE_LIT} strokeWidth={2} opacity={0.9 * (1 - ((pulse8 * 2 + k * 0.13) % 1))} />
        ))}
      {fly8 > 0.01 &&
        back8 < 0.99 &&
        D8.map((i, k) => {
          const top = k === D8_TOP;
          if (top && keep8 > 0.01) return null;
          const [x1, y1] = flyPos(i, ROW_X(k), BY[i], fly8);
          const [x, y] = back8 > 0 ? flyPos(i, ROW_X(k), BY[i], 1 - back8) : [x1, y1];
          return <Candidate key={k} x={x} y={y} s={lerp(6, 42, fly8 * (1 - back8))} opacity={1} />;
        })}
      {fly8 > 0.01 && keep8 < 0.99 && keep8 > 0.0 && (() => {
        const i = D8[D8_TOP];
        const e = smooth(keep8);
        return <Candidate x={lerp(ROW_X(D8_TOP), KEPT.x, e)} y={lerp(BY[i], KEPT.y, e) - Math.sin(Math.PI * e) * 20} s={lerp(42, 46, e)} glow={1} color={JUDGE_LIT} />;
      })()}
      {g(scene.rowL) > 0.01 && (
        <Txt x={1215} y={58} size={24} color={JUDGE_LIT} anchor="end" opacity={g(scene.rowL)}>
          n = 8 drawn at random
        </Txt>
      )}
      {/* the kept slot */}
      {g(scene.keptL) > 0.01 && (
        <g opacity={g(scene.keptL)}>
          <rect x={KEPT.x - 37} y={KEPT.y - 37} width={74} height={74} rx={14} fill="none" stroke={JUDGE_LIT} strokeWidth={2.5} strokeDasharray="6 5" />
          <Txt x={KEPT.x} y={KEPT.y - 50} size={22} color={JUDGE_LIT} anchor="middle">
            kept
          </Txt>
        </g>
      )}
      {keep8 >= 0.99 && win256 < 0.3 && (
        <Candidate x={KEPT.x} y={KEPT.y} s={46} ring={keptRing} opacity={1 - clamp01(win256 * 4)} />
      )}
      {g(scene.checkL) > 0.01 && (
        <Txt x={CHECK.x} y={CHECK.y + 66} size={22} color={PASS} anchor="middle" opacity={g(scene.checkL)}>
          really passes?
        </Txt>
      )}
      {g(scene.chooserL) > 0.01 && (
        <Txt x={CHOOSER.x - 54} y={CHOOSER.y + 8} size={24} color={JUDGE_LIT} anchor="end" opacity={g(scene.chooserL)}>
          judge picks
        </Txt>
      )}
      {g(scene.testL) > 0.01 && (
        <Txt x={CHOOSER.x - 50} y={CHOOSER.y + 8} size={24} color={PASS} anchor="end" opacity={g(scene.testL)}>
          tests pick
        </Txt>
      )}

      {/* line 4: the winner at n = 256 */}
      {win256 > 0.01 && win256 < 1.99 && (() => {
        const u = Math.min(1, win256);
        const [x, y] = flyPos(W256, KEPT.x, KEPT.y, u);
        const o = win256 > 1 ? 1 - (win256 - 1) : 1;
        return <Candidate x={x} y={y} s={lerp(8, 46, smooth(u))} ring={-clamp01(g(scene.markU) * 2) * (markSign < 0 ? 1 : 0)} color={BAD} opacity={o} />;
      })()}

      {/* the chart */}
      {chart > 0.01 && (
        <g opacity={chart}>
          <line x1={CX0 - 12} y1={CY0} x2={CX1 + 12} y2={CY0} stroke={DIM} strokeWidth={2} />
          <line x1={CX0 - 12} y1={CY0} x2={CX0 - 12} y2={CY1 - 10} stroke={DIM} strokeWidth={2} />
          {[0, 8].map((u) => (
            <Txt key={u} x={cx(u)} y={CY0 + 30} size={20} color={DIM} anchor="middle" weight={500}>
              {String(Math.pow(2, u))}
            </Txt>
          ))}
          <g opacity={1 - late}>
            <Txt x={(CX0 + CX1) / 2} y={CY0 + 30} size={22} color={SOFT} anchor="middle" weight={500}>
              n drawn →
            </Txt>
            <Txt x={CX1} y={CY0 + 62} size={22} color={DIM} anchor="end" weight={500}>
              our simulation
            </Txt>
            <g transform={`translate(${CX0 - 30},${(CY0 + CY1) / 2}) rotate(-90)`}>
              <Txt x={0} y={0} size={22} color={SOFT} anchor="middle" weight={500}>
                kept answer passes
              </Txt>
            </g>
          </g>
          {/* the judge's curve */}
          <g opacity={dimJ}>
            <path d={curvePath(CURVE_J, traceJ)} fill="none" stroke={JUDGE_LIT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={cx(Math.min(8, traceJ))} cy={cy(curveAt(CURVE_J, traceJ))} r={7} fill={JUDGE_LIT} />
            <Txt x={cx(0) + 12} y={cy(P) + 34} size={24} color={JUDGE_LIT} opacity={clamp01(traceJ * 4) * (1 - clamp01(traceT * 4))}>
              0.38
            </Txt>
            {traceJ >= 2.95 && (
              <g>
                <circle cx={cx(3)} cy={cy(PEAK)} r={14} fill="none" stroke={JUDGE_LIT} strokeWidth={2.5} />
                <Txt x={cx(3)} y={cy(PEAK) + 48} size={32} color={JUDGE_LIT} anchor="middle">
                  0.62
                </Txt>
                <Txt x={cx(3)} y={cy(PEAK) + 74} size={20} color={JUDGE_LIT} anchor="middle" weight={500} opacity={1 - late}>
                  at n = 8
                </Txt>
              </g>
            )}
            {traceJ >= 7.9 && (
              <Txt x={cx(8) + 14} y={cy(END.acc) + 2} size={28} color={JUDGE_LIT}>
                0.02
              </Txt>
            )}
          </g>
          {g(scene.nl98) > 0.01 && (
            <g opacity={g(scene.nl98) / Math.max(0.01, chart)}>
              <Txt x={300} y={112} size={60} weight={700} color={BAD} anchor="end">
                98%
              </Txt>
              <Txt x={314} y={86} size={22} color={SOFT} weight={500}>
                of winners at n = 256:
              </Txt>
              <Txt x={314} y={114} size={26} color={BAD}>
                confident nonsense
              </Txt>
            </g>
          )}
          {/* the tests' curve */}
          {traceT > 0.01 && (
            <g>
              <path d={curvePath(CURVE_T, traceT)} fill="none" stroke={PASS} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={cx(Math.min(8, traceT))} cy={cy(curveAt(CURVE_T, traceT))} r={7} fill={PASS} />
              <circle cx={cx(0)} cy={cy(P)} r={6} fill={PASS} />
              <Txt x={cx(0) + 14} y={cy(P) + 34} size={24} color={PASS} opacity={clamp01(traceT * 3) * (1 - late)}>
                p = 0.376
              </Txt>
            </g>
          )}
          {g(scene.l9995) > 0.01 && (
            <g opacity={g(scene.l9995)}>
              <circle cx={cx(4)} cy={cy(testAcc(16))} r={13} fill="none" stroke={PASS} strokeWidth={2.5} />
              <Txt x={cx(4) + 18} y={cy(1) + 58} size={52} weight={700} color={PASS}>
                99.95%
              </Txt>
              <Txt x={cx(4) + 20} y={cy(1) + 88} size={22} color={SOFT} weight={500} opacity={1 - late}>
                at n = 16
              </Txt>
            </g>
          )}
        </g>
      )}
      {g(scene.formula) > 0.01 && (
        <g opacity={g(scene.formula)}>
          <Txt x={1215} y={102} size={34} color={PASS} anchor="end" family="Georgia, 'Times New Roman', serif" weight={500}>
            1 − (1 − p)ⁿ
          </Txt>
          <Txt x={1215} y={134} size={22} color={SOFT} anchor="end" weight={500}>
            <tspan x={1215}>chance one of n passes</tspan>
            <tspan x={1215} dy={26}>independent draws</tspan>
          </Txt>
        </g>
      )}

      {/* line 5: eight drawn again, the tests choose */}
      {flyT > 0.01 &&
        backT < 0.99 &&
        DT.map((i, k) => {
          const isWin = k === DT_WIN;
          if (isWin && winT > 0.01) return null;
          const tx = ROW_X(k);
          const ty = 172;
          const [x1, y1] = flyPos(i, tx, ty, flyT);
          const [x, y] = backT > 0 ? flyPos(i, tx, ty, 1 - backT) : [x1, y1];
          const m = stag(markT, k, 8, 2);
          return <Candidate key={k} x={x} y={y} s={lerp(6, 30, flyT * (1 - backT))} ring={(COR[i] ? 1 : -1) * m} color={LOOP[i] ? BAD : CAND} />;
        })}
      {winT > 0.01 && winT < 1.99 && (() => {
        const e = smooth(Math.min(1, winT));
        const o = winT > 1 ? 1 - (winT - 1) : 1;
        return <Candidate x={lerp(ROW_X(DT_WIN), KEPT.x, e)} y={lerp(172, KEPT.y, e)} s={lerp(30, 46, e)} ring={1} opacity={o} />;
      })()}

      {/* line 6: a sweet-talker tries the tests */}
      {sweet > 0.01 && sweet < 1.99 && (() => {
        const u = sweet <= 1 ? sweet : 2 - sweet;
        const [x, y] = flyPos(SWEET, CHOOSER.x, CHOOSER.y + 78, u);
        return <Candidate x={x} y={y} s={lerp(8, 40, smooth(u))} color={BAD} ring={sweet > 1 ? -1 : -clamp01(markU * 1.5)} />;
      })()}
      {bugs > 0.01 &&
        BUGGY.map((i) => (
          <g key={i} opacity={bugs}>
            <circle cx={BX[i]} cy={BY[i]} r={5} fill={PASS} />
            <circle cx={BX[i]} cy={BY[i]} r={lerp(4, 11, bugs)} fill="none" stroke="#fda4af" strokeWidth={2.2} opacity={0.9} />
          </g>
        ))}
      {bugs > 0.01 && (
        <Txt x={600} y={452} size={22} color="#fda4af" anchor="end" opacity={bugs * (1 - outro)}>
          ringed: passes, still buggy (example)
        </Txt>
      )}
      {g(scene.x80) > 0.01 && (
        <g opacity={g(scene.x80) * (1 - outro)}>
          <Txt x={110} y={112} size={60} weight={700}>
            {`${Math.max(1, Math.round(80 * clamp01(g(scene.x80) * 1.1)))}×`}
            <tspan fontSize={26} fill={SOFT} fontWeight={500} dx={12}>
              more tests
            </tspan>
          </Txt>
          {g(scene.fell) > 0.01 && (
            <g opacity={g(scene.fell)}>
              <Txt x={126} y={160} size={26} color={BAD}>
                pass rates fell up to 28.9%
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 7: the judge's view, a snapshot with cracks */}
      {snap > 0.01 && (() => {
        const x0 = bx(0.72);
        const y0 = by(2.75);
        const w = bx(1.03) - x0;
        const h = by(1.35) - y0;
        return (
          <g>
            <rect x={x0} y={y0} width={w} height={h} rx={6} fill="none" stroke={JUDGE_LIT} strokeWidth={4} pathLength={1} strokeDasharray={`${snap} 1`} />
            <Txt x={x0 + w / 2} y={y0 - 12} size={24} color={JUDGE_LIT} anchor="middle" opacity={clamp01(snap * 2 - 1)}>
              snapshot of approval
            </Txt>
            {snapCrack > 0.01 && (
              <path
                d={`M${x0 + w * 0.15},${y0} L${x0 + w * 0.35},${y0 + h * 0.4} L${x0 + w * 0.3},${y0 + h * 0.62} L${x0 + w * 0.55},${y0 + h} M${x0 + w * 0.35},${y0 + h * 0.4} L${x0 + w * 0.7},${y0 + h * 0.3} L${x0 + w},${y0 + h * 0.45}`}
                fill="none"
                stroke="#fff3d6"
                strokeWidth={2}
                pathLength={1}
                strokeDasharray={`${snapCrack} 1`}
                opacity={0.9}
              />
            )}
          </g>
        );
      })()}
      {/* a check beside the task it stands for */}
      {proxy > 0.01 && outro < 0.99 && (
        <g opacity={proxy * (1 - outro)}>
          <rect x={lerp(800, 905, proxy) - 30} y={CHOOSER.y - 44} width={60} height={88} rx={6} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="7 6" />
          <Txt x={lerp(800, 905, proxy)} y={CHOOSER.y + 76} size={24} color={INK} anchor="middle" opacity={clamp01(proxy * 2 - 1)}>
            task
          </Txt>
          <Txt x={800} y={CHOOSER.y + 76} size={24} color={PASS} anchor="middle" opacity={clamp01(proxy * 2 - 1)}>
            check
          </Txt>
          {good > 0.01 && (
            <g opacity={good}>
              {[0, 1, 2].map((k) => (
                <g key={k}>
                  <circle cx={852} cy={CHOOSER.y - 26 + k * 26} r={5} fill={PASS} />
                  <circle cx={852} cy={CHOOSER.y - 26 + k * 26} r={10} fill="none" stroke="#fda4af" strokeWidth={2} />
                </g>
              ))}
              <Txt x={975} y={CHOOSER.y - 4} size={24} color={SOFT} weight={500}>
                good only where
              </Txt>
              <Txt x={975} y={CHOOSER.y + 26} size={24} color={SOFT} weight={500}>
                the tests are good
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 8: RLVR */}
      {rlvr > 0.01 && (
        <g opacity={rlvr}>
          <Txt x={930} y={210} size={124} weight={800} color={PASS} anchor="middle">
            RLVR
          </Txt>
          <Txt x={930} y={258} size={28} color={SOFT} anchor="middle" weight={500}>
            learn from checks that run
          </Txt>
        </g>
      )}
      {loopIn > 0.01 && (
        <g opacity={clamp01(loopIn * 1.5)}>
          <PolicyTubes
            id={`${ID}-tubes`}
            L={{ x0: 752, dx: 32, w: 24, base: 465, h: 130 }}
            pi={[0.1, 0.15, 0.2, 0.25, 0.3]}
            appear={loopIn}
            wobble={drift}
          />
          <Txt x={800} y={300} size={24} color={SOFT} anchor="middle" weight={500}>
            policy
          </Txt>
          <Txt x={1110} y={300} size={24} color={PASS} anchor="middle" weight={500}>
            tests
          </Txt>
          <path d="M 868,345 Q 960,300 1050,345" fill="none" stroke={DIM} strokeWidth={3} pathLength={1} strokeDasharray={`${loopIn} 1`} />
          <path d="M 1050,458 Q 960,503 868,458" fill="none" stroke={DIM} strokeWidth={3} pathLength={1} strokeDasharray={`${clamp01(loopIn * 1.4 - 0.4)} 1`} />
          <path d="M1050,345 l-15,-1 l7,12 z" fill={DIM} opacity={clamp01(loopIn * 2 - 1)} />
          <path d="M868,458 l15,1 l-7,-12 z" fill={DIM} opacity={clamp01(loopIn * 2 - 1)} />
        </g>
      )}
      {group > 0.01 &&
        Array.from({ length: 8 }, (_, k) => {
          const u = stag(group, k, 8, 3);
          const tx = 918 + (k % 4) * 29;
          const ty = 386 + Math.floor(k / 4) * 29;
          return <Candidate key={k} x={lerp(1300, tx, smooth(u))} y={lerp(ty - 120, ty, smooth(u))} s={22} opacity={u} ring={k === 2 || k === 5 ? u : -u * 0.8} />;
        })}
      {leave > 0.6 && (
        <g opacity={clamp01((leave - 0.6) * 4)}>
          <circle cx={EDGE.x} cy={EDGE.y} r={16} fill={BAD} opacity={0.25} />
          <circle cx={EDGE.x} cy={EDGE.y} r={9} fill={BAD} />
          <LockPick x={EDGE.x - 6} y={EDGE.y + 34} s={30} rot={-60} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

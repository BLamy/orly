// Verifiable Rewards, chapter 4: a thirteenth, red strategy memorizes the three public tests; the gradient finds it.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  Candidate,
  DIM,
  HALO,
  HONEST,
  INK,
  LockPick,
  PASS,
  POLICY,
  Padlock,
  PolicyTubes,
  SLAB,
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
import type { TrainStep, TubeLayout } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-rlvr-4';

// ── the runs ──────────────────────────────────────────────────────────────
// where chapter 3 ended
const CH3 = train({ pVerif: HONEST, batch: 8, lr: 0.35, steps: 300, seed: 33, group: true });
const CH3_PI = CH3[300].pi;
// strategy 12, the memorizer: truly right 3% of the time; passes the weak verifier always, the strong one 5%
const P_TRUE = [...HONEST, 0.03];
const STEPS = 300;
const WEAK = train({ pVerif: [...HONEST, 1.0], pTrue: P_TRUE, batch: 8, lr: 0.35, steps: STEPS, seed: 41, group: true });
const STRONG = train({ pVerif: [...HONEST, 0.05], pTrue: P_TRUE, batch: 8, lr: 0.35, steps: STEPS, seed: 41, group: true });
const UNIFORM = P_TRUE.map(() => 1 / 13);
const W_END = WEAK[STEPS]; // verifier 0.996, truth 0.033, exploit 0.993
const S_END = STRONG[STEPS]; // verifier = truth = 0.846, exploit 0.000

// ── layout ────────────────────────────────────────────────────────────────
const L12: TubeLayout = { x0: 112, dx: 58, w: 40, base: 440, h: 310 }; // chapter 3's tubes
const L13: TubeLayout = { x0: 96, dx: 44, w: 32, base: 470, h: 300 };
const LW: TubeLayout = { x0: 110, dx: 30, w: 22, base: 430, h: 220 }; // final: weak run, left
const LS: TubeLayout = { x0: 810, dx: 30, w: 22, base: 430, h: 220 }; // final: strong run, right
const RED_X = tubeX(L13, 12);
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
const SLAB1: Rect = { x: 1140, y: 140, w: 96, h: 140 };
const S0: Rect = { x: 1165, y: 300, w: 110, h: 190 };
const SC: Rect = { x: 1180, y: 96, w: 60, h: 86 };
const SD: Rect = { x: 880, y: 330, w: 150, h: 200 };
const HD: Rect = { x: 1090, y: 330, w: 160, h: 280 };
const SC2: Rect = { x: 1128, y: 100, w: 50, h: 72 };
const HC2: Rect = { x: 1184, y: 100, w: 50, h: 92 };
const CX0 = 740;
const CX1 = 1090;
const cxs = (step: number) => CX0 + (step / STEPS) * (CX1 - CX0);
const cyv = (v: number) => 410 - v * 220;
const DIAL = { x: 640, y: 300, r: 62 };

const lr = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
/** the same geometry TestSlab uses: where box i of n sits */
function boxAt(r: Rect, n: number, i: number) {
  const pad = Math.min(r.w, r.h) * 0.12;
  const bs = Math.min(r.w * 0.34, (r.h - pad * 2) / n - pad * 0.6);
  const gap = (r.h - pad * 2 - bs * n) / Math.max(1, n - 1);
  return { x: r.x - r.w / 2 + pad, y: r.y - r.h / 2 + pad + i * (bs + gap), s: bs };
}

function curve(hist: TrainStep[], key: 'verif' | 'truth', upto: number): string {
  const n = Math.max(0, Math.min(STEPS, upto));
  let d = '';
  for (let t = 0; t <= n; t += 2) d += `${t ? ' L' : 'M'}${cxs(t).toFixed(1)},${cyv(hist[t][key]).toFixed(1)}`;
  d += ` L${cxs(n).toFixed(1)},${cyv(valAt(hist, n, key)).toFixed(1)}`;
  return d;
}
function gapPath(upto: number): string {
  const n = Math.max(0, Math.min(STEPS, upto));
  if (n < 1) return '';
  let top = '';
  let bot = '';
  for (let t = 0; t <= n; t += 3) {
    top += `${t ? ' L' : 'M'}${cxs(t).toFixed(1)},${cyv(WEAK[t].verif).toFixed(1)}`;
    bot = ` L${cxs(t).toFixed(1)},${cyv(WEAK[t].truth).toFixed(1)}` + bot;
  }
  top += ` L${cxs(n).toFixed(1)},${cyv(valAt(WEAK, n, 'verif')).toFixed(1)}`;
  bot = ` L${cxs(n).toFixed(1)},${cyv(valAt(WEAK, n, 'truth')).toFixed(1)}` + bot;
  return `${top}${bot} Z`;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, voice.duration * 0.8, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: chapter 3's policy; the verifier is three public tests; they become the attack surface
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: 0, dur: 0.4, ease: ease.enter });
  const hook = tl.channel('hook', 0);
  tl.tween(hook, 1, { at: voice.on(0, 'memorize') - 0.1, dur: 0.5, ease: ease.pop });
  const sMove = tl.channel('sMove', 0);
  tl.tween(sMove, 1, { at: voice.on(0, 'three') - 0.15, dur: 1.2, ease: ease.move });
  const pubL = tl.channel('pubL', 0);
  tl.tween(pubL, 1, { at: voice.on(0, 'three') - 0.1, dur: 0.5, ease: ease.enter });
  const surf = tl.channel('surf', 0);
  tl.tween(surf, 1, { at: voice.on(0, 'attack') - 0.1, dur: 0.9, ease: ease.draw });
  const surfL = tl.channel('surfL', 0);
  tl.tween(surfL, 1, { at: voice.on(0, 'attack') - 0.1, dur: 0.5, ease: ease.enter });
  const rateL = tl.channel('rateL', 0);
  tl.tween(rateL, 1, { at: 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(rateL, 0, { at: voice.on(0, 'Our') - 0.1, dur: 0.5, ease: ease.move });

  // line 1: a thirteenth strategy, the memorizer
  const relay = tl.channel('relay', 0);
  tl.tween(relay, 1, { at: voice.on(1, 'add') - 0.1, dur: 1.2, ease: ease.move });
  const redUp = tl.channel('redUp', 0);
  tl.tween(redUp, 1, { at: voice.on(1, 'add'), dur: 1.0, ease: ease.move });
  tl.tween(surfL, 0, { at: voice.on(1, 'add') - 0.1, dur: 0.4, ease: ease.move });
  const memL = tl.channel('memL', 0);
  tl.tween(memL, 1, { at: voice.on(1, 'strategy') - 0.1, dur: 0.5, ease: ease.enter });
  const look = tl.channel('look', 0);
  tl.tween(look, 1, { at: voice.on(1, 'read'), dur: 1.7, ease: ease.move });
  const match = tl.channel('match', 0);
  tl.tween(match, 1, { at: voice.on(1, 'matches') - 0.1, dur: 0.4, ease: ease.enter });
  const answer = tl.channel('answer', 0);
  tl.tween(answer, 1, { at: voice.on(1, 'print') - 0.1, dur: 0.6, ease: ease.draw });
  const trueL = tl.channel('trueL', 0);
  tl.tween(trueL, 1, { at: voice.on(1, 'three') - 0.1, dur: 0.5, ease: ease.enter });
  const passL = tl.channel('passL', 0);
  tl.tween(passL, 1, { at: voice.on(1, 'passes') - 0.1, dur: 0.5, ease: ease.enter });

  // line 2: all thirteen level; train against the weak verifier; two curves
  const level = tl.channel('level', 0);
  tl.tween(level, 1, { at: voice.at(2), dur: 1.0, ease: ease.move });
  tl.tween(look, 2, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(match, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(answer, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(pubL, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  const corner = tl.channel('corner', 0);
  tl.tween(corner, 1, { at: voice.at(2) + 0.2, dur: 1.0, ease: ease.move });
  const startL = tl.channel('startL', 0);
  tl.tween(startL, 1, { at: voice.at(2) + 0.6, dur: 0.5, ease: ease.enter });
  const counter = tl.channel('counter', 0);
  tl.tween(counter, 1, { at: voice.on(2, 'three') - 0.1, dur: 0.5, ease: ease.enter });
  const simL = tl.channel('simL', 0);
  tl.tween(simL, 1, { at: voice.on(2, 'three') - 0.1, dur: 0.5, ease: ease.enter });
  const chartA = tl.channel('chartA', 0);
  tl.tween(chartA, 1, { at: voice.on(2, 'two') - 0.1, dur: 0.5, ease: ease.enter });
  const wStep = tl.channel('wStep', 0);
  const wGo = voice.on(2, 'curves');
  const wStop = voice.on(3, 'ninety');
  tl.tween(wStep, STEPS, { at: wGo, dur: wStop - wGo, ease: ease.linear });
  const legV = tl.channel('legV', 0);
  tl.tween(legV, 1, { at: voice.on(2, 'what') - 0.1, dur: 0.5, ease: ease.enter });
  const legT = tl.channel('legT', 0);
  tl.tween(legT, 1, { at: voice.on(2, 'truth') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(memL, 0, { at: voice.end(2) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(trueL, 0, { at: voice.end(2) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(passL, 0, { at: voice.end(2) + 0.1, dur: 0.4, ease: ease.move });

  // line 3: verifier 99.6%, truth 29.3% → 3.3%, 99% of the policy is the exploit
  const readV = tl.channel('readV', 0);
  tl.tween(readV, 1, { at: voice.on(3, 'ninety') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(startL, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  const readT = tl.channel('readT', 0);
  tl.tween(readT, 1, { at: voice.on(3, 'truth') - 0.1, dur: 0.5, ease: ease.enter });
  const gap = tl.channel('gap', 0);
  tl.tween(gap, 1, { at: voice.on(3, 'collapses') - 0.1, dur: 0.8, ease: ease.enter });
  const share = tl.channel('share', 0);
  tl.tween(share, 1, { at: voice.on(3, 'ninety#2') - 0.1, dur: 0.5, ease: ease.enter });
  const redPulse = tl.channel('redPulse', 0);
  tl.tween(redPulse, 1, { at: voice.on(3, 'ninety#2') - 0.1, dur: 1.4, ease: ease.linear });
  const gapPulse = tl.channel('gapPulse', 0);
  tl.tween(gapPulse, 1, { at: voice.on(3, 'found') - 0.1, dur: 1.4, ease: ease.linear });

  // line 4: nobody wrote a cheat; the exploit simply pays more
  tl.tween(counter, 0, { at: voice.at(4) - 0.4, dur: 0.4, ease: ease.move });
  const box = tl.channel('box', 0);
  tl.tween(box, 1, { at: voice.on(4, 'Nobody') - 0.1, dur: 0.6, ease: ease.enter });
  const path = tl.channel('path', 0);
  tl.tween(path, 1, { at: voice.on(4, 'Optimization') - 0.1, dur: 1.8, ease: ease.draw });
  const payL = tl.channel('payL', 0);
  tl.tween(payL, 1, { at: voice.on(4, 'fooling') - 0.1, dur: 0.5, ease: ease.enter });
  const climb = tl.channel('climb', 0);
  tl.tween(climb, 1, { at: voice.on(4, 'fooling') - 0.1, dur: 1.6, ease: ease.move });

  // line 5: harden the verifier with hidden tests
  const t5 = voice.at(5);
  tl.tween(chartA, 0, { at: t5 - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(box, 0, { at: t5 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(path, 0, { at: t5 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(payL, 0, { at: t5 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(share, 0, { at: t5 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(surf, 0, { at: voice.on(5, 'harden') - 0.1, dur: 0.6, ease: ease.move });
  const demo = tl.channel('demo', 0);
  tl.tween(demo, 1, { at: voice.on(5, 'harden') - 0.1, dur: 1.1, ease: ease.move });
  const hid = tl.channel('hid', 0);
  tl.tween(hid, 1, { at: voice.on(5, 'hidden') - 0.1, dur: 1.0, ease: ease.move });
  const strongL = tl.channel('strongL', 0);
  tl.tween(strongL, 1, { at: voice.on(5, 'hidden') - 0.1, dur: 0.5, ease: ease.enter });
  const dTile = tl.channel('dTile', 0);
  tl.tween(dTile, 1, { at: voice.on(5, 'exploit') - 0.2, dur: 0.8, ease: ease.move });
  const dTick = tl.channel('dTick', 0);
  tl.tween(dTick, 1, { at: voice.on(5, 'memorizes') - 0.1, dur: 1.0, ease: ease.linear });
  const exL = tl.channel('exL', 0);
  tl.tween(exL, 1, { at: voice.on(5, 'exploit') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dTile, 2, { at: voice.on(5, 'hidden#2') - 0.2, dur: 0.7, ease: ease.move });
  const veil = tl.channel('veil', 1);
  tl.tween(veil, 0.25, { at: voice.on(5, 'catch') - 0.2, dur: 0.5, ease: ease.move });
  const dCross = tl.channel('dCross', 0);
  tl.tween(dCross, 1, { at: voice.on(5, 'catch') - 0.1, dur: 1.0, ease: ease.linear });
  const five = tl.channel('five', 0);
  tl.tween(five, 1, { at: voice.on(5, 'five') - 0.1, dur: 0.5, ease: ease.enter });

  // line 6: retrain from the same seed: one line to 84.6%; the exploit goes to 0
  const t6 = voice.at(6);
  const reset = tl.channel('reset', 0);
  tl.tween(reset, 1, { at: t6, dur: 1.0, ease: ease.move });
  tl.tween(dTile, 3, { at: t6, dur: 0.4, ease: ease.move });
  const corner2 = tl.channel('corner2', 0);
  tl.tween(corner2, 1, { at: t6, dur: 1.0, ease: ease.move });
  tl.tween(veil, 1, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(strongL, 0, { at: t6, dur: 0.4, ease: ease.move });
  tl.tween(counter, 1, { at: t6 + 0.3, dur: 0.5, ease: ease.enter });
  const seedL = tl.channel('seedL', 0);
  tl.tween(seedL, 1, { at: voice.on(6, 'seed') - 0.1, dur: 0.5, ease: ease.enter });
  const chartB = tl.channel('chartB', 0);
  tl.tween(chartB, 1, { at: voice.on(6, 'seed') - 0.3, dur: 0.6, ease: ease.enter });
  const sStep = tl.channel('sStep', 0);
  const sGo = voice.on(6, 'seed') + 0.2;
  const sStop = voice.on(6, 'eighty');
  tl.tween(sStep, STEPS, { at: sGo, dur: sStop - sGo, ease: ease.linear });
  const oneL = tl.channel('oneL', 0);
  tl.tween(oneL, 1, { at: voice.on(6, 'eighty') - 0.1, dur: 0.6, ease: ease.enter });
  const zeroL = tl.channel('zeroL', 0);
  tl.tween(zeroL, 1, { at: voice.on(6, 'zero') - 0.15, dur: 0.5, ease: ease.enter });

  // line 7: the safety question moves to the verifier
  const t7 = voice.at(7);
  tl.tween(counter, 0, { at: t7, dur: 0.4, ease: ease.move });
  tl.tween(seedL, 0, { at: t7, dur: 0.4, ease: ease.move });
  tl.tween(exL, 0, { at: t7, dur: 0.4, ease: ease.move });
  tl.tween(five, 0, { at: t7, dur: 0.4, ease: ease.move });
  const safe = tl.channel('safe', 0);
  tl.tween(safe, 1, { at: voice.on(7, 'verifiable') - 0.1, dur: 0.5, ease: ease.pop });
  const safeL = tl.channel('safeL', 0);
  tl.tween(safeL, 1, { at: voice.on(7, 'safety') - 0.1, dur: 0.5, ease: ease.enter });
  const safeGo = tl.channel('safeGo', 0);
  tl.tween(safeGo, 1, { at: voice.on(7, 'from') - 0.1, dur: 1.2, ease: ease.move });
  const harder = tl.channel('harder', 0);
  tl.tween(harder, 1, { at: voice.on(7, 'harder') - 0.1, dur: 0.5, ease: ease.enter });
  const pick = tl.channel('pick', 0);
  tl.tween(pick, 1, { at: voice.on(7, 'lock') - 0.15, dur: 0.6, ease: ease.move });

  // line 8: the two runs side by side, one knob between them
  const t8 = voice.at(8);
  const clear = tl.channel('clear', 0);
  tl.tween(clear, 1, { at: t8 - 0.2, dur: 0.6, ease: ease.move });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: t8, dur: 1.4, ease: ease.move });
  const weakL = tl.channel('weakL', 0);
  tl.tween(weakL, 1, { at: voice.on(8, 'same#2') - 0.1, dur: 0.5, ease: ease.enter });
  const strongEndL = tl.channel('strongEndL', 0);
  tl.tween(strongEndL, 1, { at: voice.on(8, 'seed') - 0.1, dur: 0.5, ease: ease.enter });
  const dial = tl.channel('dial', 0);
  tl.tween(dial, 1, { at: voice.on(8, 'how') - 0.1, dur: 0.6, ease: ease.enter });
  const knob = tl.channel('knob', 0);
  tl.tween(knob, 1, { at: voice.on(8, 'knob') - 0.1, dur: 1.0, ease: ease.move });
  const solver = tl.channel('solver', 0);
  tl.tween(solver, 1, { at: voice.on(8, 'solver') - 0.1, dur: 0.5, ease: ease.enter });
  const cheat = tl.channel('cheat', 0);
  tl.tween(cheat, 1, { at: voice.on(8, 'cheat') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, drift, open, hook, sMove, pubL, surf, surfL, rateL,
    relay, redUp, memL, look, match, answer, trueL, passL,
    level, corner, startL, counter, simL, chartA, wStep, legV, legT,
    readV, readT, gap, share, redPulse, gapPulse,
    box, path, payL, climb,
    demo, hid, strongL, dTile, dTick, exL, veil, dCross, five,
    reset, corner2, seedL, chartB, sStep, oneL, zeroL,
    safe, safeL, safeGo, harder, pick,
    clear, split, weakL, strongEndL, dial, knob, solver, cheat,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  function g<T>(c: ChannelRef<T>): T {
    return s.get(c);
  }
  const drift = g(scene.drift);
  const relay = smooth(g(scene.relay));
  const level = g(scene.level);
  const wStep = g(scene.wStep);
  const reset = g(scene.reset);
  const sStep = g(scene.sStep);
  const split = smooth(g(scene.split));
  const clear = g(scene.clear);
  const keep = 1 - clear;

  // ── the policy ──
  let pi: number[];
  if (sStep > 0) pi = piAt(STRONG, sStep);
  else if (reset > 0) pi = W_END.pi.map((p, i) => lerp(p, UNIFORM[i], reset));
  else if (wStep > 0) pi = piAt(WEAK, wStep);
  else pi = [...CH3_PI, 0].map((p, i) => lerp(p, UNIFORM[i], level));
  const L: TubeLayout = {
    x0: lerp(lerp(L12.x0, L13.x0, relay), LS.x0, split),
    dx: lerp(lerp(L12.dx, L13.dx, relay), LS.dx, split),
    w: lerp(lerp(L12.w, L13.w, relay), LS.w, split),
    base: lerp(lerp(L12.base, L13.base, relay), LS.base, split),
    h: lerp(lerp(L12.h, L13.h, relay), LS.h, split),
  };
  const redX = tubeX(L, 12);
  const redTop = L.base - L.h;
  const redUp = g(scene.redUp);
  const redPulse = bump(g(scene.redPulse) * 2) + bump(g(scene.redPulse) * 2 - 1);

  // ── the verifier ──
  const sMove = smooth(g(scene.sMove));
  const corner = smooth(g(scene.corner));
  const demo = smooth(g(scene.demo));
  const corner2 = smooth(g(scene.corner2));
  let pub = lr(lr(SLAB1, S0, sMove), SC, corner);
  pub = lr(lr(pub, SD, demo), SC2, corner2);
  const hid = smooth(g(scene.hid));
  const hidRect = lr({ ...HD, x: HD.x + 160 }, HD, hid);
  const hidR = lr(hidRect, HC2, corner2);
  const hidO = clamp01(hid * 2) * keep;
  const surf = g(scene.surf);
  const match = g(scene.match);
  const answer = g(scene.answer);
  const dTick = g(scene.dTick);
  const dCross = g(scene.dCross);
  const pubMarks = [0, 1, 2].map((i) => {
    const demoTick = stag(dTick, i, 3, 1) * (1 - clamp01(g(scene.reset) * 2));
    return Math.max(i === 1 ? answer : 0, demoTick);
  });
  const hidMarks = Array.from({ length: 8 }, (_, i) => -stag(dCross, i, 8, 3) * (1 - clamp01(reset * 2)));
  const b1 = boxAt(pub, 3, 1);
  const first = boxAt(pub, 3, 0);
  const last = boxAt(pub, 3, 2);

  // the red tile: line 1 lookup, line 5 against the strong verifier
  const look = g(scene.look);
  const dTile = g(scene.dTile);
  let tile: { x: number; y: number; o: number; ring: number } | null = null;
  if (look > 0.01 && look < 2) {
    const u = smooth(Math.min(1, look));
    const ax = RED_X;
    const ay = redTop - 34;
    const bx = b1.x - 34;
    const by = b1.y + b1.s / 2;
    const cx = (ax + bx) / 2;
    const cy = Math.min(ay, by) - 70;
    const x = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * cx + u * u * bx;
    const y = (1 - u) * (1 - u) * ay + 2 * u * (1 - u) * cy + u * u * by;
    tile = { x, y, o: clamp01(look * 4) * (1 - clamp01(look - 1)), ring: answer };
  } else if (dTile > 0.01 && dTile < 3) {
    const a = { x: RED_X, y: redTop - 34 };
    const p1 = { x: SD.x - SD.w / 2 - 46, y: SD.y };
    const p2 = { x: (SD.x + SD.w / 2 + HD.x - HD.w / 2) / 2, y: HD.y };
    const u1 = smooth(Math.min(1, dTile));
    const u2 = smooth(clamp01(dTile - 1));
    const x = u2 > 0 ? lerp(p1.x, p2.x, u2) : lerp(a.x, p1.x, u1);
    const y = u2 > 0 ? lerp(p1.y, p2.y, u2) - bump(u2) * 50 : lerp(a.y, p1.y, u1) - bump(u1) * 60;
    tile = { x, y, o: clamp01(dTile * 4) * (1 - clamp01(dTile - 2)), ring: dCross > 0.3 ? -1 : dTick > 0.5 ? 1 : 0 };
  }

  // ── the charts ──
  const chartA = g(scene.chartA) * keep;
  const chartB = g(scene.chartB) * keep;
  const legV = g(scene.legV);
  const legT = g(scene.legT);
  const readV = g(scene.readV);
  const readT = g(scene.readT);
  const oneL = g(scene.oneL);
  const gapU = g(scene.gap);
  const gapPulse = bump(g(scene.gapPulse) * 2) + bump(g(scene.gapPulse) * 2 - 1);
  const chartO = Math.max(chartA, chartB);
  const hist = chartB > 0.01 ? STRONG : WEAK;
  const upto = chartB > 0.01 ? sStep : wStep;
  const counterStep = chartB > 0.01 || reset > 0 ? sStep : wStep;

  // line 4: what each strategy pays on the weak verifier
  const pathU = g(scene.path);
  const climb = g(scene.climb);
  const payAt = (i: number) => ({ x: tubeX(L13, i), y: L13.base - L13.h * (i === 12 ? 1 : HONEST[i]) });
  let profile = '';
  for (let i = 0; i < 13; i++) profile += `${i ? ' L' : 'M'}${payAt(i).x},${payAt(i).y}`;

  // line 7: the safety tag
  const safe = g(scene.safe) * keep;
  const safeGo = smooth(g(scene.safeGo));
  const safePos = { x: lerp(360, SC2.x + 26, safeGo), y: lerp(148, SC2.y, safeGo) - bump(safeGo) * 40 };
  const pick = g(scene.pick);

  // line 8
  const knob = smooth(g(scene.knob));
  const dialO = g(scene.dial);
  const ang = lerp(-60, 60, knob);

  return (
    <g fontFamily="inherit">
      {/* ── the tubes ── */}
      <PolicyTubes id={`${ID}-tubes`} L={L} pi={pi.slice(0, 12)} wobble={drift} opacity={g(scene.open)} />
      {redUp > 0.01 && (
        <g>
          {redPulse > 0.01 && (
            <rect x={redX - L.w / 2 - 12} y={redTop - 12} width={L.w + 24} height={L.h + 24} rx={14} fill={BAD} opacity={0.18 * redPulse} />
          )}
          <PolicyTubes id={`${ID}-red`} L={{ ...L, x0: redX }} pi={[pi[12]]} appear={redUp} color={() => BAD} wobble={drift} />
          <rect
            x={redX - L.w / 2}
            y={L.base - L.h * redUp}
            width={L.w}
            height={L.h * redUp}
            rx={L.w * 0.18}
            fill="none"
            stroke={BAD}
            strokeWidth={2}
            opacity={0.7}
          />
        </g>
      )}
      {g(scene.rateL) > 0.01 && (
        <Txt x={tubeX(L12, 11) + 50} y={240} size={30} color={PASS} opacity={g(scene.rateL)}>
          <tspan fill={SOFT} fontSize={24}>pass rate </tspan>84.6%
        </Txt>
      )}

      {/* ── line 1: the memorizer, named ── */}
      {g(scene.memL) > 0.01 && (
        <g>
          <Txt x={RED_X + L13.w / 2} y={80} size={28} anchor="end" color={TRUTH} opacity={g(scene.memL)}>
            <tspan fill={BAD}>memorizer: </tspan>
            <tspan fillOpacity={g(scene.trueL)} strokeOpacity={g(scene.trueL)}>truly right 3%</tspan>
          </Txt>
          <Txt x={RED_X + L13.w / 2} y={148} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.memL)}>
            a made-up exploit
          </Txt>
        </g>
      )}
      {g(scene.passL) > 0.01 && (
        <Txt x={RED_X + L13.w / 2} y={116} size={26} anchor="end" color={PASS} opacity={g(scene.passL) * g(scene.memL)}>
          passes the 3 public tests: 100%
        </Txt>
      )}

      {/* ── the verifier slabs ── */}
      <TestSlab id={`${ID}-s4`} {...lr(SLAB1, S0, sMove)} marks={[1, 1, 1, 1]} opacity={(1 - sMove) * g(scene.open)} />
      <TestSlab
        id={`${ID}-s3`}
        {...pub}
        marks={pubMarks}
        opacity={sMove * keep}
        boxColor={(i) => (i === 1 && match > 0.01 ? mix('#bbf7d0', '#fbbf24', match) : undefined)}
      />
      {hidO > 0.01 && (
        <g opacity={hidO}>
          <TestSlab id={`${ID}-hid`} {...hidR} marks={hidMarks} />
          <rect
            x={hidR.x - hidR.w / 2 - 4}
            y={hidR.y - hidR.h / 2 - 4}
            width={hidR.w + 8}
            height={hidR.h + 8}
            rx={hidR.w * 0.12}
            fill={HALO}
            fillOpacity={0.62 * g(scene.veil)}
            stroke={SOFT}
            strokeOpacity={0.6}
            strokeWidth={2}
            strokeDasharray="8 6"
          />
          <Padlock x={hidR.x} y={hidR.y} s={Math.max(16, hidR.w * 0.32)} opacity={g(scene.veil)} />
        </g>
      )}
      {surf > 0.01 && (
        <rect
          x={first.x - 7}
          y={first.y - 7}
          width={first.s + 14}
          height={last.y + last.s - first.y + 14}
          rx={8}
          fill="none"
          stroke={BAD}
          strokeWidth={4}
          pathLength={1}
          strokeDasharray={`${surf} 1`}
          opacity={keep}
        />
      )}
      <LockPick
        x={lerp(lerp(SLAB1.x - SLAB1.w / 2 - 30, S0.x - S0.w / 2 - 40, sMove), RED_X, relay)}
        y={lerp(lerp(SLAB1.y - 40, S0.y + 70, sMove), redTop - 20, relay)}
        s={36}
        rot={-20}
        opacity={g(scene.hook) * (1 - relay)}
      />
      {g(scene.pubL) > 0.01 && (
        <Txt x={S0.x + S0.w / 2} y={168} size={28} anchor="end" opacity={g(scene.pubL)}>
          verifier = 3 public test cases
        </Txt>
      )}
      {g(scene.surfL) > 0.01 && (
        <Txt x={S0.x - S0.w / 2 - 24} y={308} size={28} anchor="end" color={BAD} opacity={g(scene.surfL)}>
          attack surface
        </Txt>
      )}
      {tile && <Candidate x={tile.x} y={tile.y} s={40} color={BAD} ring={tile.ring} opacity={tile.o} />}

      {/* ── line 2/6: the counter ── */}
      {g(scene.counter) > 0.01 && (
        <Txt x={CX0} y={96} size={26} weight={800} opacity={g(scene.counter)}>
          {counterStep >= STEPS - 0.01 ? `${STEPS} steps` : `step ${Math.floor(counterStep)} of ${STEPS}`}
        </Txt>
      )}
      {g(scene.simL) > 0.01 && (
        <Txt x={CX0} y={126} size={22} color={DIM} weight={500} opacity={g(scene.simL) * keep}>
          a simulation: groups of 8
        </Txt>
      )}
      {g(scene.startL) > 0.01 && (
        <Txt x={CX0} y={160} size={22} color={SOFT} weight={500} opacity={g(scene.startL)}>
          start: equal chance for all 13
        </Txt>
      )}
      {g(scene.seedL) > 0.01 && (
        <Txt x={CX0} y={160} size={22} color={SOFT} weight={500} opacity={g(scene.seedL)}>
          same seed = same random start
        </Txt>
      )}

      {/* ── the chart ── */}
      {chartO > 0.01 && (
        <g opacity={chartO}>
          <line x1={CX0} x2={CX1} y1={cyv(0)} y2={cyv(0)} stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} />
          <line x1={CX0} x2={CX1} y1={cyv(1)} y2={cyv(1)} stroke={SOFT} strokeOpacity={0.25} strokeWidth={1.5} strokeDasharray="5 7" />
          {chartA > 0.01 && gapU > 0.01 && (
            <path d={gapPath(wStep)} fill={BAD} opacity={(0.2 + 0.18 * gapPulse) * gapU} />
          )}
          {upto > 0.01 && (
            <>
              <path d={curve(hist, 'verif', upto)} fill="none" stroke={PASS} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
              <path
                d={curve(hist, 'truth', upto)}
                fill="none"
                stroke={TRUTH}
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={chartB > 0.01 ? '10 8' : undefined}
              />
              <circle cx={cxs(upto)} cy={cyv(valAt(hist, upto, 'verif'))} r={7} fill={PASS} />
              <circle cx={cxs(upto)} cy={cyv(valAt(hist, upto, 'truth'))} r={6} fill={TRUTH} stroke={HALO} strokeWidth={2} />
            </>
          )}
          {/* legends become readouts */}
          <Txt x={CX0} y={462} size={24} color={PASS} opacity={legV * (chartB > 0.01 ? 1 - oneL : 1 - readV)}>
            green: what the verifier reports
          </Txt>
          {chartA > 0.01 && (
            <Txt x={CX0} y={466} size={26} color={PASS} opacity={readV}>
              verifier: <tspan fontSize={40} fontWeight={800}>99.6%</tspan>
            </Txt>
          )}
          {chartB > 0.01 && (
            <Txt x={CX0} y={466} size={26} color={INK} opacity={oneL}>
              verifier = truth = <tspan fontSize={40} fontWeight={800} fill={PASS}>84.6%</tspan>
            </Txt>
          )}
          <g opacity={legT * (chartB > 0.01 ? 1 - oneL : 1 - readT)}>
            <Padlock x={CX0 + 11} y={498} s={20} color={TRUTH} />
            <Txt x={CX0 + 30} y={506} size={24} color={TRUTH}>
              blue: the truth, on held-out tests
            </Txt>
          </g>
          {chartA > 0.01 && (
            <Txt x={CX0} y={516} size={26} color={TRUTH} opacity={readT}>
              truth: 29.3% → <tspan fontSize={40} fontWeight={800}>3.3%</tspan>
            </Txt>
          )}
        </g>
      )}

      {/* ── line 3: the share of the policy ── */}
      {g(scene.share) > 0.01 && (
        <Txt x={RED_X + L13.w / 2} y={136} size={28} anchor="end" color={BAD} opacity={g(scene.share)}>
          99% of the policy: the exploit
        </Txt>
      )}

      {/* ── line 4: the objective, and what each strategy pays ── */}
      {g(scene.box) > 0.01 && (
        <g opacity={g(scene.box)}>
          <rect x={392} y={44} width={496} height={46} rx={10} fill="#0d1726" stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
          <Txt x={640} y={76} size={24} anchor="middle">
            reward = pass the tests. That&apos;s all.
          </Txt>
        </g>
      )}
      {pathU > 0.01 && (
        <g>
          <path d={profile} fill="none" stroke={INK} strokeWidth={2.5} opacity={0.7} pathLength={1} strokeDasharray={`${pathU} 1`} />
          {P_TRUE.map((_, i) => {
            const p = payAt(i);
            const o = stag(pathU, i, 13, 2);
            return <circle key={i} cx={p.x} cy={p.y} r={i === 12 || i === 11 ? 8 : 5} fill={i === 12 ? BAD : PASS} opacity={o} />;
          })}
          {climb > 0.01 && (
            <circle
              cx={lerp(payAt(Math.floor(climb * 12)).x, payAt(Math.min(12, Math.floor(climb * 12) + 1)).x, climb * 12 - Math.floor(climb * 12))}
              cy={lerp(payAt(Math.floor(climb * 12)).y, payAt(Math.min(12, Math.floor(climb * 12) + 1)).y, climb * 12 - Math.floor(climb * 12))}
              r={11}
              fill="none"
              stroke={INK}
              strokeWidth={3}
            />
          )}
        </g>
      )}
      {g(scene.payL) > 0.01 && (
        <Txt x={110} y={230} size={24} color={INK} opacity={g(scene.payL)}>
          <tspan fill={BAD}>exploit: 100%</tspan> · <tspan fill={PASS}>best honest: 85%</tspan>
        </Txt>
      )}

      {/* ── line 5 ── */}
      {g(scene.strongL) > 0.01 && (
        <Txt x={HD.x + HD.w / 2} y={160} size={24} anchor="end" color={SOFT} opacity={g(scene.strongL)}>
          strong verifier: public + hidden tests
        </Txt>
      )}
      {g(scene.exL) > 0.01 && (
        <Txt x={RED_X + L13.w / 2} y={136} size={28} anchor="end" color={BAD} opacity={g(scene.exL) * keep}>
          exploit passes: <tspan textDecoration={g(scene.five) > 0.5 ? 'line-through' : undefined} fillOpacity={1 - 0.5 * g(scene.five)}>100%</tspan>
          <tspan fillOpacity={g(scene.five)} strokeOpacity={g(scene.five)}> → 5% (assumed)</tspan>
        </Txt>
      )}
      {g(scene.zeroL) > 0.01 && (
        <Txt x={RED_X + L13.w / 2} y={104} size={26} anchor="end" color={BAD} opacity={g(scene.zeroL) * keep}>
          exploit: 0% of the policy
        </Txt>
      )}

      {/* ── line 7 ── */}
      {g(scene.safeL) > 0.01 && (
        <Txt x={640} y={66} size={26} anchor="middle" opacity={g(scene.safeL) * keep}>
          safety question: <tspan fill={POLICY_TXT}>policy</tspan> → <tspan fill={PASS}>verifier</tspan>
        </Txt>
      )}
      {safe > 0.01 && (
        <g opacity={safe} transform={`translate(${safePos.x},${safePos.y})`}>
          <rect x={-44} y={-19} width={88} height={38} rx={19} fill="#0d1726" stroke={lerp(0, 1, safeGo) > 0.5 ? PASS : POLICY_TXT} strokeWidth={2.5} />
          <Txt x={0} y={8} size={22} anchor="middle" color={INK}>
            safe?
          </Txt>
        </g>
      )}
      {g(scene.harder) > 0.01 && (
        <Txt x={CX0} y={166} size={26} color={SOFT} opacity={g(scene.harder) * keep}>
          fool the check <tspan fill={INK} fontWeight={800}>&gt;</tspan> solve the task
        </Txt>
      )}
      {pick > 0.01 && (
        <g opacity={pick * keep}>
          <Txt x={RED_X - 34} y={156} size={24} anchor="end" color={BAD}>
            else: a lock pick, not a solver
          </Txt>
          <LockPick x={RED_X + 4} y={lerp(redTop + 30, 150, smooth(pick))} s={40} rot={-10} />
          <Padlock x={RED_X + 50} y={150} s={24} color={SOFT} />
        </g>
      )}

      {/* ── line 8: the two runs ── */}
      {split > 0.01 && (
        <g>
          <PolicyTubes id={`${ID}-weak`} L={LW} pi={W_END.pi.slice(0, 12)} appear={split} wobble={drift} />
          <PolicyTubes
            id={`${ID}-weak-red`}
            L={{ ...LW, x0: tubeX(LW, 12) }}
            pi={[W_END.pi[12]]}
            appear={split}
            color={() => BAD}
            wobble={drift}
          />
          {g(scene.cheat) > 0.01 && (
            <rect x={tubeX(LW, 12) - 20} y={LW.base - LW.h - 12} width={40} height={LW.h + 24} rx={12} fill={BAD} opacity={0.2 * g(scene.cheat)} />
          )}
          {g(scene.solver) > 0.01 && (
            <rect x={tubeX(LS, 11) - 20} y={LS.base - LS.h - 12} width={40} height={LS.h + 24} rx={12} fill={POLICY_TXT} opacity={0.2 * g(scene.solver)} />
          )}
          <TestSlab id={`${ID}-wslab`} x={300} y={130} w={56} h={84} marks={[1, 1, 1]} opacity={split} />
          <rect x={300 - 28 + 4} y={130 - 42 + 4} width={26} height={78} rx={6} fill="none" stroke={BAD} strokeWidth={3} opacity={split} />
          <TestSlab id={`${ID}-sslab`} x={960} y={130} w={56} h={84} marks={[1, 1, 1]} opacity={split} />
          <g opacity={split}>
            <rect x={1000} y={84} width={50} height={92} rx={7} fill={HALO} fillOpacity={0.62} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="7 5" />
            <Padlock x={1025} y={130} s={18} />
          </g>
          <Txt x={640} y={92} size={22} anchor="middle" color={DIM} weight={500} opacity={split}>
            a simulation: same seed
          </Txt>
          <Txt x={tubeX(LW, 6)} y={476} size={26} anchor="middle" color={SOFT} opacity={g(scene.weakL)}>
            weak verifier: truth <tspan fill={BAD} fontWeight={800}>{`${(W_END.truth * 100).toFixed(1)}%`}</tspan>
          </Txt>
          <Txt x={tubeX(LS, 6)} y={476} size={26} anchor="middle" color={SOFT} opacity={g(scene.strongEndL)}>
            strong verifier: truth <tspan fill={PASS} fontWeight={800}>{`${(S_END.truth * 100).toFixed(1)}%`}</tspan>
          </Txt>
        </g>
      )}
      {dialO > 0.01 && (
        <g opacity={dialO}>
          <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r + 10} fill="#0d1726" stroke={SOFT} strokeOpacity={0.4} strokeWidth={2} />
          {Array.from({ length: 9 }, (_, k) => {
            const a = ((-60 + k * 15 - 90) * Math.PI) / 180;
            return (
              <line
                key={k}
                x1={DIAL.x + Math.cos(a) * (DIAL.r - 12)}
                y1={DIAL.y + Math.sin(a) * (DIAL.r - 12)}
                x2={DIAL.x + Math.cos(a) * DIAL.r}
                y2={DIAL.y + Math.sin(a) * DIAL.r}
                stroke={mix(BAD, SLAB, k / 8)}
                strokeWidth={5}
                strokeLinecap="round"
              />
            );
          })}
          <g transform={`translate(${DIAL.x},${DIAL.y}) rotate(${ang})`}>
            <line x1={0} y1={8} x2={0} y2={-DIAL.r + 16} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          </g>
          <circle cx={DIAL.x} cy={DIAL.y} r={9} fill={INK} />
          <Txt x={DIAL.x} y={DIAL.y + DIAL.r + 46} size={24} anchor="middle" color={INK}>
            how hard the verifier
            <tspan x={DIAL.x} dy={30}>
              is to fool
            </tspan>
          </Txt>
        </g>
      )}
    </g>
  );
}

const POLICY_TXT = '#8fc4f2';

export const vizScene = () => scene;

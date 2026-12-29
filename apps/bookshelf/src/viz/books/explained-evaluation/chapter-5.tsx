// Evaluation, chapter 5: the '+1 point' claim card rides a rail through three gates — luck, provenance, time —
// and each one stamps it. Then the scale: broken on a whisper, works only on evidence that survived an attack.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER, BLUE, CYAN, ClaimCard, ClimbTraces, DIM, FINAL, GREEN, Glow, INK, MSE_FRESH_11, MUTE, NIGHT, PATH, PEAK_STEP, RED,
  SEAL_COLORS, SEAL_SLOTS, Seal, Stamp, T, UI, VIOLET, clamp, lerp, pathAt, ramp, smooth, stagger, textW,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-evaluation-5';

// ───────────── station one's simulation (our own example) ─────────────
// 1,000 reruns of a 100-question benchmark: the new model (true skill 71%) and the old (70%), each on its own
// fresh questions. The +1 reverses (new worse or equal) in 48.1% of reruns.
const N_RERUNS = 1000;
const rand = mulberry32(41);
const binom = (n: number, p: number, r: () => number): number => {
  let k = 0;
  for (let i = 0; i < n; i++) if (r() < p) k++;
  return k;
};
const RR_B: number[] = [];
const RR_A: number[] = [];
for (let i = 0; i < N_RERUNS; i++) {
  RR_B.push(binom(100, 0.71, rand));
  RR_A.push(binom(100, 0.7, rand));
}
const RR_REV: boolean[] = RR_B.map((b, i) => b <= RR_A[i]);
const P_REV = RR_REV.filter(Boolean).length / N_RERUNS; // 0.481
const PCT_REV = Math.round(P_REV * 100); // 48
const BIN_MAX = (() => {
  const cA = new Map<number, number>();
  const cB = new Map<number, number>();
  RR_A.forEach((s) => cA.set(s, (cA.get(s) ?? 0) + 1));
  RR_B.forEach((s) => cB.set(s, (cB.get(s) ?? 0) + 1));
  return Math.max(...cA.values(), ...cB.values());
})();

// ───────────── the world: a rail with three gates ─────────────
const RAIL_Y = 470;
const RAIL_X0 = 300;
const RAIL_X1 = 4150;
const GATES = [
  { x: 1150, name: 'luck', tag: 'ch. 4', method: 'reruns' },
  { x: 2250, name: 'provenance', tag: 'ch. 1', method: 'contamination checks' },
  { x: 3350, name: 'time', tag: 'ch. 2', method: 'adversarial refreshes' },
];
const LINTEL_TOP = 150;
const CY = 330; // camera height at the stations
const stCx = (i: number) => GATES[i].x + 230; // camera x at station i (the gate sits at screen x 410)
const WIDE_A: CameraState = { x: 1950, y: 300, k: 0.34 };
const WIDE_B: CameraState = { x: 2500, y: 300, k: 0.32 };
const CARD_START = 520;
const CARD_END = 3850;

const w2s = (cam: CameraState, wx: number, wy: number): [number, number] => [
  640 + (wx - cam.x) * cam.k,
  360 + (wy - cam.y) * cam.k,
];
/** a point authored in station i's screen coordinates, where it is now on screen */
const st2s = (cam: CameraState, i: number, x: number, y: number): [number, number] =>
  w2s(cam, stCx(i) + (x - 640), CY + (y - 360));

// ───────────── the balance scale (screen space) ─────────────
const PIV = { x: 640, y: 250 };
const ARM = 290;
const STRING = 120;
function scaleGeom(tiltDeg: number) {
  const a = (tiltDeg * Math.PI) / 180;
  const c = Math.cos(a);
  const sn = Math.sin(a);
  const L = { x: PIV.x - ARM * c, y: PIV.y - ARM * sn };
  const R = { x: PIV.x + ARM * c, y: PIV.y + ARM * sn };
  return { L, R, panL: L.y + STRING, panR: R.y + STRING };
}
const HOVER = { x: 930, y: 150, s: 0.72 };
const CENTER = { x: 640, y: 175, s: 0.9 };

// ───────────── station layouts (station screen coordinates) ─────────────
// station 1: two piles of 1,000 reruns
const S1 = { x0: 600, x1: 1220, base: 450, lo: 62, hi: 92, h: 250 };
const s1x = (score: number) => S1.x0 + ((score - S1.lo) / (S1.hi - S1.lo)) * (S1.x1 - S1.x0);
const PCT_SRC = { x: 1128, y: 300, size: 110 };
// station 2: leaked vs fresh error bars
const S2 = { base: 440, unit: 60, leakX: 720, freshX: 1000, w: 130 };
const FRESH_SRC = { x: 1000, y: 200, size: 72 };
// station 3: the climb
const S3 = { x0: 640, x1: 1180, y0: 440, unit: 90 };
const s3x = (step: number) => S3.x0 + (step / 400) * (S3.x1 - S3.x0);
const BENCH_SRC = { x: 660, y: 240, size: 30 };
// the ledger at the left: each station's number, kept on stage after the card moves on
const LEDGER_X = 140;
const LEDGER_Y = [166, 286, 406];

// ───────────── tiles for the five chapters ─────────────
const TILES = [
  { a: 'leaked', b: 'questions', color: RED, word: 'leaked' },
  { a: 'gamed', b: 'proxies', color: AMBER, word: 'gamed' },
  { a: 'exaggerated', b: 'confidence', color: CYAN, word: 'exaggerated' },
  { a: 'noisy', b: 'gains', color: VIOLET, word: 'noisy' },
  { a: 'the', b: 'gauntlet', color: GREEN, word: 'finally' },
];
const TILE = { w: 196, h: 104, gap: 16, y: 372 };
const tileX = (i: number) => 640 - (5 * TILE.w + 4 * TILE.gap) / 2 + i * (TILE.w + TILE.gap);
const RING = [
  { x: 395, y: 190 },
  { x: 640, y: 318 },
  { x: 885, y: 190 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const on = (l: number, w: string) => voice.on(l, w);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  const vis = (name: string, at: number, out?: number, dIn = 0.5, dOut = 0.5, e = ease.enter): ChannelRef<number> => {
    const c = tl.channel(name, 0);
    tl.tween(c, 1, { at, dur: dIn, ease: e });
    if (out !== undefined) tl.tween(c, 0, { at: out, dur: dOut, ease: ease.move });
    return c;
  };
  const prog = (name: string, at: number, dur: number, e = ease.linear) => {
    const c = tl.channel(name, 0);
    tl.tween(c, 1, { at, dur, ease: e });
    return c;
  };

  // the camera: home for the scale, wide for the gauntlet, close at each station, wide again, then gone
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const camLeg = (to: CameraState, at: number, dur: number, drift: CameraState, until: number) => {
    tl.tween(cam, to, { at, dur, ease: ease.move });
    tl.tween(cam, drift, { at: at + dur, dur: until - at - dur, ease: ease.linear });
  };
  tl.tween(cam, { x: 652, y: 354, k: 1.02 }, { at: 0, dur: 14.3, ease: ease.linear });
  const tSt1 = on(2, 'Station') - 0.2;
  const tSt2 = on(3, 'Station') - 0.1;
  const tSt3 = on(4, 'Station') - 0.1;
  const tWide = on(6, 'Notice') - 0.1;
  const tScale = voice.at(7);
  camLeg(WIDE_A, 14.4, 2.6, { x: 1990, y: 300, k: 0.345 }, tSt1);
  camLeg({ x: stCx(0), y: CY, k: 1 }, tSt1, 2.2, { x: stCx(0) + 16, y: CY, k: 1 }, tSt2);
  camLeg({ x: stCx(1), y: CY, k: 1 }, tSt2, 2.0, { x: stCx(1) + 16, y: CY, k: 1 }, tSt3);
  camLeg({ x: stCx(2), y: CY, k: 1 }, tSt3, 1.9, { x: stCx(2) + 18, y: CY, k: 1 }, tWide);
  camLeg(WIDE_B, tWide, 2.6, { x: 2530, y: 300, k: 0.325 }, tScale);
  tl.tween(cam, { x: CARD_END, y: 300, k: 0.55 }, { at: tScale, dur: 2.4, ease: ease.move });

  // the card: free (screen space, on the scale or centred) or riding the rail (world space)
  const fx = tl.channel('cardFx', 640);
  const fy = tl.channel('cardFy', 290);
  const fs = tl.channel('cardFs', 1.3);
  const cardIn = vis('cardIn', 0.05, undefined, 0.7, 0.5, ease.pop);
  const glow = vis('glow', 0.05, on(0, 'expensive') - 0.2, 0.9, 0.9);
  const onPan = tl.channel('onPan', 0);
  const attach = tl.channel('attach', 0);
  const cardX = tl.channel('cardX', CARD_START);
  const pulse = prog('pulse', on(1, 'plus') - 0.05, 1.3, ease.move);

  // 0 — cheap claims and expensive ones: the scale
  const tCheap = on(0, 'cheap') - 0.1;
  const scaleO = tl.channel('scaleO', 0);
  tl.tween(scaleO, 1, { at: tCheap - 0.1, dur: 0.6, ease: ease.enter });
  const scaleDraw = prog('scaleDraw', tCheap - 0.1, 1.1, ease.draw);
  const cheap = vis('cheap', tCheap, voice.at(1), 0.5, 0.6);
  const expensive = vis('expensive', on(0, 'expensive') - 0.1, voice.at(1), 0.5, 0.6);
  tl.tween(fx, HOVER.x, { at: on(0, 'expensive') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fy, HOVER.y, { at: on(0, 'expensive') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fs, HOVER.s, { at: on(0, 'expensive') - 0.1, dur: 1.0, ease: ease.move });
  const light = prog('light', on(0, 'It') - 0.1, 0.9, ease.move);
  const lightO = vis('lightO', on(0, 'It') - 0.1, voice.at(1), 0.4, 0.6);
  const tilt = tl.channel('tilt', 0);
  tl.tween(tilt, -2, { at: on(0, 'broken') - 0.1, dur: 0.7, ease: ease.move });
  const lens = vis('lens', on(0, 'worst') - 0.1, on(0, 'The metric') - 0.1, 0.5, 0.4);
  const lensMove = prog('lensMove', on(0, 'look') - 0.2, 0.9, ease.move);
  const worst = vis('worst', on(0, 'worst') - 0.1, on(0, 'The metric') - 0.1, 0.5, 0.4);
  const fine = vis('fine', on(0, 'look') - 0.1, on(0, 'The metric') - 0.1, 0.5, 0.4);
  tl.tween(onPan, 1, { at: on(0, 'metric') - 0.1, dur: 0.55, ease: ease.move });
  tl.tween(tilt, 13, { at: on(0, 'went'), dur: 1.0, ease: ease.move });

  // 1 — into hostile territory: the rail and three dark gates; their names, then which chapter built them
  tl.tween(scaleO, 0, { at: voice.at(1), dur: 0.7, ease: ease.move });
  const worldO = vis('worldO', voice.at(1) + 0.1, tScale, 1.0, 0.9);
  tl.tween(attach, 1, { at: 14.4, dur: 2.1, ease: ease.move });
  const lit = [0, 1, 2].map((i) => vis(`lit${i}`, on(1, 'hostile') - 0.05 + i * 0.4, undefined, 0.6, 0.5));
  const tags = prog('tags', on(1, 'three') - 0.05, 1.1, ease.linear);
  const gauntlet = vis('gauntlet', on(1, 'gauntlet') - 0.1, tSt1, 0.5, 0.4);
  tl.tween(cardX, CARD_START + 140, { at: on(1, 'entering') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(cardX, GATES[0].x, { at: tSt1 + 0.1, dur: 2.1, ease: ease.move });
  tl.tween(cardX, GATES[1].x, { at: tSt2 + 0.1, dur: 2.0, ease: ease.move });
  tl.tween(cardX, GATES[2].x, { at: tSt3 + 0.1, dur: 1.9, ease: ease.move });
  tl.tween(cardX, CARD_END, { at: tWide + 0.1, dur: 2.2, ease: ease.move });

  // 2 — station one, luck: 1,000 reruns; the +1 reverses in 48%; stamp: not significant
  const act0 = vis('act0', tSt1 + 0.4, tSt2, 0.8, 0.8);
  const tOut1 = tSt2 - 0.1;
  const hdr1 = vis('hdr1', on(2, 'Rerun') - 0.1, tOut1, 0.5, 0.5);
  const pile = prog('pile', on(2, 'benchmark') - 0.1, on(2, 'it') - on(2, 'benchmark') + 0.1, ease.linear);
  const pileO = vis('pileO', on(2, 'benchmark') - 0.15, tOut1, 0.4, 0.5);
  const rev = prog('rev', on(2, 'reverses') - 0.1, 0.9, ease.move);
  const pct = vis('pct', on(2, 'forty eight') - 0.1, tWide - 0.2, 0.5, 0.6, ease.pop);
  const pctSub = vis('pctSub', on(2, 'percent') - 0.1, tOut1, 0.5, 0.5);
  const ch4 = vis('ch4', on(2, 'reruns.') - 0.1, tOut1, 0.5, 0.5);
  const stamp0 = prog('stamp0', on(2, 'not') - 0.1, 0.45, ease.move);
  const seal0 = prog('seal0', voice.end(2) + 0.05, 0.75, ease.move);
  const fly0 = prog('fly0', tSt2, 1.3, ease.move);
  const ledgerO = vis('ledgerO', tSt2 + 0.8, tWide, 0.6, 0.6);
  const ledger100 = vis('ledger100', tSt2 + 0.8, tSt3, 0.6, 0.6);
  const ledgerLeak = vis('ledgerLeak', tSt3 + 0.8, voice.at(5), 0.6, 0.6);

  // 3 — station two, provenance: leaked 0.000 vs fresh 3.74; needs questions written after training
  const act1 = vis('act1', tSt2 + 0.4, tSt3, 0.8, 0.8);
  const tOut2 = tSt3 - 0.1;
  const where = vis('where', on(3, 'Where') - 0.1, on(3, 'The claim') - 0.2, 0.5, 0.4);
  const leakBar = vis('leakBar', on(3, 'questions#2') - 0.1, tOut2, 0.5, 0.5);
  const leakNum = vis('leakNum', on(3, 'memorizer') - 0.1, tOut2, 0.5, 0.5, ease.pop);
  const ch1 = vis('ch1', on(3, 'our') - 0.1, tOut2, 0.5, 0.5);
  const perfect = vis('perfect', on(3, 'perfect') - 0.1, on(3, 'The claim') - 0.2, 0.5, 0.4);
  const fresh = prog('fresh', on(3, 'fresh') - 0.1, on(3, 'seven') - on(3, 'fresh') + 0.2, ease.move);
  const freshO = vis('freshO', on(3, 'fresh') - 0.1, tOut2, 0.4, 0.5);
  const calendar = prog('calendar', on(3, 'survive') - 0.1, 0.8, ease.draw);
  const calO = vis('calO', on(3, 'survive') - 0.1, tOut2, 0.3, 0.5);
  const newQ = vis('newQ', on(3, 'written') - 0.1, tOut2, 0.5, 0.5);
  const trained = vis('trained', on(3, 'trained') - 0.12, tOut2, 0.4, 0.5);
  const stamp1 = prog('stamp1', on(3, 'after') - 0.1, 0.45, ease.move);
  const seal1 = prog('seal1', voice.end(3) + 0.05, 0.75, ease.move);
  const fly1 = prog('fly1', tSt3, 1.3, ease.move);

  // 4 — station three, time: a proxy under pressure; 0.1 → 2.7 while quality falls to nothing
  const act2 = vis('act2', tSt3 + 0.4, tWide, 0.8, 0.8);
  const tOut3 = tWide - 0.2;
  const axes3 = prog('axes3', on(4, 'Any') - 0.1, 0.9, ease.draw);
  const axesO = vis('axesO', on(4, 'Any') - 0.1, tOut3, 0.3, 0.5);
  const press = vis('press', on(4, 'optimizes') - 0.1, on(4, 'climb') - 0.1, 0.5, 0.4);
  const proxy = vis('proxy', on(4, 'proxy') - 0.1, voice.at(5) - 0.1, 0.5, 0.5);
  const ch2 = vis('ch2', on(4, 'watched') - 0.1, tOut3, 0.5, 0.5);
  const climb = prog('climb', on(4, 'climb') - 0.05, on(4, 'seven') - on(4, 'climb') + 0.3, ease.move);
  const bench = vis('bench', on(4, 'zero') - 0.1, tWide - 0.2, 0.5, 0.5);
  const benchTo = vis('benchTo', on(4, 'to') - 0.1, tWide - 0.2, 0.4, 0.5);
  const qRing = vis('qRing', on(4, 'quality') - 0.1, voice.end(4), 0.4, 0.5);
  const qual = vis('qual', on(4, 'fell') - 0.1, voice.at(5) + 0.4, 0.5, 0.5);
  const fly2 = prog('fly2', voice.at(5), 1.3, ease.move);

  // 5 — meaning has a half-life; honest era or gamed era? the stamp is a question
  const strip = prog('strip', on(5, 'half-life') - 0.2, 1.3, ease.draw);
  const stripO = vis('stripO', on(5, 'half-life') - 0.2, tOut3, 0.3, 0.5);
  const halfLife = vis('halfLife', on(5, 'half-life') - 0.1, on(5, 'honest') - 0.2, 0.5, 0.4);
  const glue = vis('glue', on(5, 'half-life') + 0.2, tOut3, 0.5, 0.5);
  const honest = vis('honest', on(5, 'honest') - 0.1, tOut3, 0.5, 0.5);
  const gamed = vis('gamed', on(5, 'gamed') - 0.1, tOut3, 0.5, 0.5);
  const stamp2 = prog('stamp2', on(5, 'question:') - 0.1, 0.45, ease.move);
  const seal2 = prog('seal2', voice.end(5) - 0.15, 0.7, ease.move);
  const freshQ = vis('freshQ', on(5, 'fresh,') - 0.1, tOut3, 0.5, 0.5);

  // 6 — the gauntlet from above: every station tries to break the claim; hostility is the method
  const flash = prog('flash', on(6, 'Every') - 0.1, 1.6, ease.linear);
  const hammers = vis('hammers', on(6, 'actively') - 0.1, tScale, 0.5, 0.6);
  const swing = prog('swing', on(6, 'actively') - 0.1, on(6, 'hostility') - on(6, 'actively') + 0.6, ease.linear);
  const tries = vis('tries', on(6, 'actively') - 0.1, on(6, 'hostility') - 0.25, 0.5, 0.4);
  const method = [
    vis('m0', on(6, 'reruns,') - 0.1, tScale, 0.5, 0.6),
    vis('m1', on(6, 'Contamination') - 0.1, tScale, 0.5, 0.6),
    vis('m2', on(6, 'adversarial') - 0.1, tScale, 0.5, 0.6),
  ];
  const hostility = vis('hostility', on(6, 'hostility') - 0.1, tScale, 0.5, 0.6, ease.pop);

  // 7 — the scale returns: broken on a whisper, works only after surviving an attack; never attacked = not evidence
  tl.set(onPan, 0, tScale);
  tl.set(tilt, 0, tScale);
  tl.set(fx, 1120, tScale);
  tl.set(fy, 330, tScale);
  tl.set(fs, HOVER.s, tScale);
  tl.tween(scaleO, 1, { at: tScale + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(attach, 0, { at: tScale + 0.3, dur: 1.4, ease: ease.move });
  const broken = vis('broken', on(7, 'believe') - 0.1, voice.at(8), 0.5, 0.6);
  const feather = prog('feather', on(7, 'broken') - 0.1, 0.95, ease.move);
  const featherO = vis('featherO', on(7, 'broken') - 0.15, voice.at(8), 0.3, 0.6);
  const whisper = vis('whisper', on(7, 'whisper,') - 0.1, voice.at(8), 0.5, 0.6);
  tl.tween(tilt, -11, { at: on(7, 'whisper,') - 0.1, dur: 0.8, ease: ease.move });
  const works = vis('works', on(7, 'works') - 0.1, voice.at(8), 0.5, 0.6);
  const survive = vis('survive', on(7, 'survived') - 0.1, voice.at(8), 0.5, 0.6);
  tl.tween(onPan, 1, { at: on(7, 'survived') - 0.1, dur: 0.55, ease: ease.move });
  tl.tween(tilt, 12, { at: on(7, 'survived') + 0.35, dur: 0.9, ease: ease.move });
  const grey = vis('grey', on(7, 'attacked') - 0.1, voice.at(8), 0.5, 0.6, ease.pop);
  const notYet = vis('notYet', on(7, 'not') - 0.1, voice.at(8), 0.5, 0.6);

  // 8 — five chapters as five tiles; the card in the middle with its three seals around it
  const t8 = voice.at(8);
  tl.tween(scaleO, 0, { at: t8, dur: 0.8, ease: ease.move });
  tl.tween(fx, CENTER.x, { at: t8, dur: 1.2, ease: ease.move });
  tl.tween(fy, CENTER.y, { at: t8, dur: 1.2, ease: ease.move });
  tl.tween(fs, CENTER.s, { at: t8, dur: 1.2, ease: ease.move });
  tl.tween(onPan, 0, { at: t8, dur: 1.2, ease: ease.move });
  const slots = prog('slots', on(8, 'five') - 0.1, 0.9, ease.linear);
  const tileOn = TILES.map((tt, i) => vis(`tile${i}`, on(8, tt.word) - 0.1, undefined, 0.5, 0.5, ease.pop));
  const ring = prog('ring', on(8, 'wants') - 0.1, 1.0, ease.move);
  const catchYou = vis('catchYou', on(8, 'honest') - 0.1, undefined, 0.6, 0.5);

  return {
    tl, cam, life, fx, fy, fs, cardIn, glow, onPan, attach, cardX, pulse, scaleO, scaleDraw, cheap, expensive, light, lightO,
    tilt, lens, lensMove, worst, fine, worldO, lit, tags, gauntlet, act0, hdr1, pile, pileO, rev, pct, pctSub, ch4, stamp0,
    seal0, fly0, ledgerO, ledger100, ledgerLeak, act1, where, leakBar, leakNum, ch1, perfect, fresh, freshO, calendar, calO, newQ, trained, stamp1,
    seal1, fly1, act2, axes3, axesO, press, proxy, ch2, climb, bench, benchTo, qRing, qual, fly2, strip, stripO, halfLife,
    glue, honest, gamed, stamp2, seal2, freshQ, flash, hammers, swing, tries, method, hostility, broken, feather, featherO,
    whisper, works, survive, grey, notYet, slots, tileOn, ring, catchYou,
  };
}
const scene = buildScene();

// ───────────── pieces ─────────────
function GateArch({ gx, color, lit, act }: { gx: number; color: string; lit: number; act: number }) {
  const stroke = lit > 0.5 ? color : DIM;
  return (
    <g>
      <Glow id={`${ID}-g${gx}`} x={gx} y={330} r={300} color={color} o={act * 0.75} />
      <rect x={gx - 150} y={LINTEL_TOP + 40} width={300} height={RAIL_Y - LINTEL_TOP - 40} fill="#000" opacity={0.28} />
      {[-1, 1].map((d) => (
        <rect key={d} x={gx + d * 150 - 13} y={LINTEL_TOP + 30} width={26} height={RAIL_Y - LINTEL_TOP - 30} rx={4}
          fill="#151c2b" stroke={stroke} strokeWidth={2.5} strokeOpacity={lerp(0.5, 1, lit)} vectorEffect="non-scaling-stroke" />
      ))}
      <rect x={gx - 178} y={LINTEL_TOP} width={356} height={42} rx={7} fill="#151c2b" stroke={stroke} strokeWidth={3}
        strokeOpacity={lerp(0.5, 1, lit)} vectorEffect="non-scaling-stroke" />
      <rect x={gx - 160} y={LINTEL_TOP + 17} width={320} height={8} rx={4} fill={color} opacity={0.15 + 0.7 * lit} />
    </g>
  );
}

function Hammer({ x, y, size, angle, color, o }: { x: number; y: number; size: number; angle: number; color: string; o: number }) {
  if (o < 0.01) return null;
  const k = size / 60;
  return (
    <g transform={`translate(${x} ${y}) scale(${k}) rotate(${angle})`} opacity={o}>
      <line x1={0} y1={0} x2={0} y2={-46} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <rect x={-20} y={-60} width={40} height={18} rx={4} fill={color} stroke={NIGHT} strokeWidth={2} />
    </g>
  );
}

function Scale({ tiltDeg, o, draw }: { tiltDeg: number; o: number; draw: number }) {
  if (o < 0.01) return null;
  const { L, R, panL, panR } = scaleGeom(tiltDeg);
  const pan = (x: number, y: number) => `M${x - 112} ${y} Q${x} ${y + 34} ${x + 112} ${y}`;
  const stand = smooth(ramp(draw, 0, 0.6));
  const arm = smooth(ramp(draw, 0.35, 1));
  return (
    <g opacity={o}>
      <path d={`M${PIV.x - 90} 528 L${PIV.x + 90} 528 L${PIV.x + 30} 508 L${PIV.x - 30} 508 Z`} fill="#1e293b" stroke={MUTE} strokeWidth={2} opacity={stand} />
      <line x1={PIV.x} y1={508} x2={PIV.x} y2={lerp(508, PIV.y, stand)} stroke={MUTE} strokeWidth={7} strokeLinecap="round" />
      {arm > 0.01 && (
        <g opacity={arm}>
          <line x1={lerp(PIV.x, L.x, arm)} y1={lerp(PIV.y, L.y, arm)} x2={lerp(PIV.x, R.x, arm)} y2={lerp(PIV.y, R.y, arm)} stroke={INK} strokeWidth={7} strokeLinecap="round" />
          {[{ e: L, p: panL }, { e: R, p: panR }].map(({ e, p }, i) => (
            <g key={i}>
              <line x1={e.x} y1={e.y} x2={e.x - 108} y2={p} stroke={MUTE} strokeWidth={1.8} />
              <line x1={e.x} y1={e.y} x2={e.x + 108} y2={p} stroke={MUTE} strokeWidth={1.8} />
              <path d={pan(e.x, p)} fill="#1e293b" stroke={INK} strokeWidth={3.5} />
              <circle cx={e.x} cy={e.y} r={6} fill={INK} />
            </g>
          ))}
          <circle cx={PIV.x} cy={PIV.y} r={11} fill={NIGHT} stroke={INK} strokeWidth={4} />
        </g>
      )}
    </g>
  );
}

function Feather({ x, y, rot, o }: { x: number; y: number; rot: number; o: number }) {
  if (o < 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o}>
      <path d="M-46 4 C-20 -22, 24 -24, 48 -4 C24 6, -18 14, -46 4 Z" fill={INK} opacity={0.92} />
      <path d="M-56 8 L44 -6" stroke={NIGHT} strokeWidth={2} />
      {[-30, -14, 2, 18].map((u) => (
        <line key={u} x1={u} y1={-2} x2={u + 10} y2={-14} stroke={NIGHT} strokeWidth={1.2} opacity={0.6} />
      ))}
    </g>
  );
}

function Lens({ x, y, color, o }: { x: number; y: number; color: string; o: number }) {
  if (o < 0.01) return null;
  return (
    <g opacity={o} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round">
      <circle cx={x} cy={y} r={26} fill={NIGHT} fillOpacity={0.4} />
      <line x1={x + 19} y1={y + 19} x2={x + 42} y2={y + 42} strokeWidth={8} />
    </g>
  );
}

function drawPiles(n: number, rev: number) {
  const cA = new Map<number, number>();
  const cB = new Map<number, number>();
  const cR = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    cA.set(RR_A[i], (cA.get(RR_A[i]) ?? 0) + 1);
    cB.set(RR_B[i], (cB.get(RR_B[i]) ?? 0) + 1);
    if (RR_REV[i]) cR.set(RR_B[i], (cR.get(RR_B[i]) ?? 0) + 1);
  }
  const u = S1.h / BIN_MAX;
  const w = ((S1.x1 - S1.x0) / (S1.hi - S1.lo)) * 0.46;
  const out: ReactElement[] = [];
  for (let sc = S1.lo; sc <= S1.hi; sc++) {
    const x = s1x(sc);
    const a = cA.get(sc) ?? 0;
    const b = cB.get(sc) ?? 0;
    const r = (cR.get(sc) ?? 0) * rev;
    if (a > 0) out.push(<rect key={`a${sc}`} x={x - w - 0.5} y={S1.base - a * u} width={w} height={a * u} fill={AMBER} opacity={0.9} />);
    if (b > 0) out.push(<rect key={`b${sc}`} x={x + 0.5} y={S1.base - b * u} width={w} height={b * u} fill={VIOLET} opacity={0.9} />);
    if (r > 0) out.push(<rect key={`r${sc}`} x={x + 0.5} y={S1.base - r * u} width={w} height={r * u} fill={RED} />);
  }
  return out;
}

const fmt = (n: number) => n.toLocaleString('en-US');

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const S = scene;
  const t = g(S.life) * voice.duration;
  const cam = g(S.cam);
  const worldO = g(S.worldO);

  // ── the card's place ──
  const tiltDeg = g(S.tilt);
  const geom = scaleGeom(tiltDeg);
  const sealU = [g(S.seal0), g(S.seal1), g(S.seal2)];
  const sealed = Math.max(...sealU);
  const freeS = g(S.fs);
  const panRest = { x: geom.R.x, y: geom.panR - lerp(58, 90, smooth(sealed)) };
  const op = smooth(g(S.onPan));
  const free = { x: lerp(g(S.fx), panRest.x, op), y: lerp(g(S.fy), panRest.y, op), s: freeS };
  const [rx, ry] = w2s(cam, g(S.cardX), RAIL_Y);
  const railS = Math.max(0.8 * cam.k, 0.72);
  const rail = { x: rx, y: ry - 14 - 120 * railS, s: railS };
  const at = smooth(g(S.attach));
  const bob = 3 * Math.sin(t * 1.7);
  const card = { x: lerp(free.x, rail.x, at), y: lerp(free.y, rail.y, at) + bob, s: lerp(free.s, rail.s, at) };
  const cardO = g(S.cardIn);
  const slotAt = (i: number): [number, number] => [card.x + SEAL_SLOTS[i].x * card.s, card.y + SEAL_SLOTS[i].y * card.s];

  // ── the light card on the left pan (line 0) and the feather (line 7) ──
  const lu = smooth(g(S.light));
  const lightPos = { x: lerp(330, geom.L.x, lu), y: lerp(90, geom.panL - 46, lu) };
  const fu = g(S.feather);
  const featherPos = { x: lerp(300, geom.L.x, smooth(fu)) + 22 * Math.sin(fu * 7) * (1 - fu), y: lerp(70, geom.panL - 12, smooth(fu)) };

  // ── station one ──
  const nRuns = Math.floor(g(S.pile) * N_RERUNS);
  // ── fly-to-ledger texts ──
  const fly = (u: number, src: { x: number; y: number; size: number }, i: number, station: number, dstSize: number) => {
    const [sx, sy] = st2s(cam, station, src.x, src.y);
    const e = smooth(u);
    return { x: lerp(sx, LEDGER_X, e), y: lerp(sy, LEDGER_Y[i], e), size: lerp(src.size * cam.k, dstSize, e) };
  };
  const p0 = fly(g(S.fly0), PCT_SRC, 0, 0, 44);
  const p1 = fly(g(S.fly1), FRESH_SRC, 1, 1, 44);
  const benchW = textW('0.1 → 2.7', BENCH_SRC.size);
  const p2 = fly(g(S.fly2), { x: BENCH_SRC.x + textW('benchmark ', BENCH_SRC.size) + benchW / 2, y: BENCH_SRC.y, size: BENCH_SRC.size }, 2, 2, 36);
  const ledgerO = g(S.ledgerO);

  // ── station three ──
  const step = g(S.climb) * 400;
  const benchNow = pathAt(step).p;

  // ── stamps landing on the card, then shrinking into its seals ──
  const stampDefs = [
    { u: g(S.stamp0), text: 'not significant', color: AMBER },
    { u: g(S.stamp1), text: 'needs newer questions', color: BLUE },
    { u: g(S.stamp2), text: 'honest or gamed?', color: GREEN },
  ];

  const hostileO = worldO;
  const ringU = smooth(g(S.ring));

  return (
    <g>
      <Camera {...cam}>
        {/* the rail and the gates */}
        {worldO > 0.01 && (
          <g opacity={worldO}>
            <line x1={RAIL_X0} y1={RAIL_Y} x2={RAIL_X1} y2={RAIL_Y} stroke={MUTE} strokeWidth={3} vectorEffect="non-scaling-stroke" />
            <line x1={RAIL_X0} y1={RAIL_Y + 12} x2={RAIL_X1} y2={RAIL_Y + 12} stroke={DIM} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            {Array.from({ length: Math.floor((RAIL_X1 - RAIL_X0) / 70) + 1 }, (_, i) => (
              <line key={i} x1={RAIL_X0 + i * 70} y1={RAIL_Y} x2={RAIL_X0 + i * 70} y2={RAIL_Y + 12} stroke={DIM} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            ))}
            {GATES.map((gt, i) => (
              <GateArch key={gt.name} gx={gt.x} color={SEAL_COLORS[i]} lit={g(S.lit[i])}
                act={Math.max([g(S.act0), g(S.act1), g(S.act2)][i], 0.6 * Math.sin(Math.PI * clamp(g(S.flash) * 1.6 - i * 0.3)))} />
            ))}
          </g>
        )}

        {/* station one: 1,000 reruns of the benchmark */}
        <g transform={`translate(${stCx(0) - 640} ${CY - 360})`}>
          <T x={600} y={132} size={28} color={INK} weight={700} o={g(S.hdr1)}>rerun 100 questions</T>
          {g(S.pileO) > 0.01 && (
            <g opacity={g(S.pileO)}>
              {drawPiles(nRuns, g(S.rev))}
              <line x1={S1.x0} y1={S1.base} x2={S1.x1} y2={S1.base} stroke={MUTE} strokeWidth={2.5} />
              {[70, 80].map((v) => (
                <T key={v} x={s1x(v)} y={S1.base + 28} size={21} color={MUTE} anchor="middle">{v}</T>
              ))}
              <T x={s1x(70) - 10} y={186} size={28} color={AMBER} weight={700} anchor="end">old 70</T>
              <T x={s1x(71) + 22} y={186} size={28} color={VIOLET} weight={700}>new 71</T>
              <T x={1220} y={142} size={24} color={MUTE} anchor="end">reruns</T>
              <T x={1220} y={196} size={52} color={INK} weight={800} anchor="end">{fmt(nRuns)}</T>
            </g>
          )}
          <T x={1220} y={340} size={24} color={INK} anchor="end" o={g(S.pctSub)}>of reruns, the +1 reverses</T>
          <T x={1220} y={370} size={22} color={MUTE} anchor="end" o={g(S.pctSub)}>our own simulation</T>
          <T x={1220} y={398} size={21} color={MUTE} anchor="end" o={g(S.ch4)}>(ch. 4: 47% of 2,000 runs)</T>
        </g>

        {/* station two: leaked vs fresh */}
        <g transform={`translate(${stCx(1) - 640} ${CY - 360})`}>
          <T x={600} y={128} size={30} color={INK} weight={700} o={g(S.where)}>where did the questions come from?</T>
          <T x={600} y={250} size={22} color={MUTE} o={g(S.ch1)}>ch. 1's example</T>
          {g(S.leakBar) > 0.01 && (
            <g opacity={g(S.leakBar)}>
              <rect x={S2.leakX - S2.w / 2} y={S2.base - 4} width={S2.w} height={4} fill={RED} />
              <line x1={600} y1={S2.base} x2={1200} y2={S2.base} stroke={MUTE} strokeWidth={2.5} />
              <T x={S2.leakX} y={S2.base + 36} size={28} color={MUTE} anchor="middle">leaked</T>
            </g>
          )}
          <T x={S2.leakX} y={420} size={56} color={RED} weight={800} anchor="middle" o={g(S.leakNum)}>0.000</T>
          <T x={S2.leakX} y={362} size={26} color={MUTE} anchor="middle" italic o={g(S.perfect)}>“perfect”</T>
          {g(S.freshO) > 0.01 && (
            <g opacity={g(S.freshO)}>
              <rect x={S2.freshX - S2.w / 2} y={S2.base - MSE_FRESH_11 * S2.unit * g(S.fresh)} width={S2.w}
                height={MSE_FRESH_11 * S2.unit * g(S.fresh)} rx={4} fill={BLUE} opacity={0.85} />
              <T x={S2.freshX} y={S2.base + 36} size={28} color={MUTE} anchor="middle">fresh</T>
              {g(S.fly1) < 0.01 && (
                <T x={FRESH_SRC.x} y={lerp(S2.base - 16, FRESH_SRC.y, g(S.fresh))} size={FRESH_SRC.size} color={BLUE} weight={800} anchor="middle">
                  {(MSE_FRESH_11 * g(S.fresh)).toFixed(2)}
                </T>
              )}
            </g>
          )}
          {g(S.calO) > 0.01 && (
            <g opacity={g(S.calO)}>
              <line x1={600} y1={118} x2={lerp(600, 1200, smooth(g(S.calendar)))} y2={118} stroke={MUTE} strokeWidth={2.5} />
              <path d={`M${lerp(600, 1200, smooth(g(S.calendar)))} 118 l-12 -7 v14 z`} fill={MUTE} />
              <line x1={740} y1={108} x2={740} y2={128} stroke={RED} strokeWidth={4} opacity={g(S.trained)} />
              <T x={740} y={96} size={24} color={RED} weight={700} anchor="middle" o={g(S.trained)}>trained</T>
              <line x1={S2.freshX} y1={108} x2={S2.freshX} y2={128} stroke={BLUE} strokeWidth={4} opacity={g(S.newQ)} />
              <T x={S2.freshX} y={96} size={24} color={BLUE} weight={700} anchor="middle" o={g(S.newQ)}>questions written</T>
            </g>
          )}
        </g>

        {/* station three: the climb */}
        <g transform={`translate(${stCx(2) - 640} ${CY - 360})`}>
          {g(S.stripO) > 0.01 && (
            <g opacity={g(S.stripO)}>
              <defs>
                <linearGradient id={`${ID}-meaning`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor={GREEN} stopOpacity={0.95} />
                  <stop offset="0.3" stopColor={GREEN} stopOpacity={0.8} />
                  <stop offset="1" stopColor={GREEN} stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <rect x={S3.x0} y={122} width={(S3.x1 - S3.x0) * smooth(g(S.strip))} height={18} rx={4} fill={`url(#${ID}-meaning)`} />
              <rect x={S3.x0} y={122} width={S3.x1 - S3.x0} height={18} rx={4} fill="none" stroke={DIM} strokeWidth={1.5} />
              <rect x={S3.x0} y={122} width={s3x(PEAK_STEP) - S3.x0} height={18} rx={4} fill="none" stroke={GREEN} strokeWidth={3} opacity={g(S.honest)} />
              <rect x={s3x(PEAK_STEP)} y={122} width={S3.x1 - s3x(PEAK_STEP)} height={18} rx={4} fill="none" stroke={RED} strokeWidth={3} opacity={g(S.gamed)} />
              <line x1={s3x(PEAK_STEP)} y1={146} x2={s3x(PEAK_STEP)} y2={S3.y0} stroke={MUTE} strokeWidth={1.5} strokeDasharray="5 6" opacity={Math.max(g(S.honest), g(S.gamed))} />
            </g>
          )}
          <T x={S3.x0} y={110} size={26} color={INK} weight={700} o={g(S.halfLife)}>its meaning has a half-life</T>
          <T x={(S3.x0 + s3x(PEAK_STEP)) / 2} y={110} size={26} color={GREEN} weight={700} anchor="middle" o={g(S.honest)}>honest era</T>
          <T x={(s3x(PEAK_STEP) + S3.x1) / 2} y={110} size={26} color={RED} weight={700} anchor="middle" o={g(S.gamed)}>gamed era</T>
          {g(S.axesO) > 0.01 && (
            <g opacity={g(S.axesO)}>
              <line x1={S3.x0} y1={S3.y0} x2={lerp(S3.x0, S3.x1, smooth(g(S.axes3)))} y2={S3.y0} stroke={MUTE} strokeWidth={2.5} />
              <line x1={S3.x0} y1={S3.y0} x2={S3.x0} y2={lerp(S3.y0, 160, smooth(g(S.axes3)))} stroke={MUTE} strokeWidth={2.5} />
              {step <= 0.01 && <circle cx={S3.x0} cy={S3.y0 - PATH[0].p * S3.unit} r={7} fill={AMBER} />}
              {g(S.press) > 0.01 &&
                [0, 1, 2].map((i) => {
                  const ph = (t * 0.9 + i / 3) % 1;
                  const y = S3.y0 - 30 - ph * 110;
                  return (
                    <path key={i} d={`M${S3.x0 + 16} ${y + 10} l14 -12 l14 12`} fill="none" stroke={AMBER} strokeWidth={4}
                      strokeLinecap="round" strokeLinejoin="round" opacity={g(S.press) * Math.sin(Math.PI * ph)} />
                  );
                })}
              <ClimbTraces x0={S3.x0} x1={S3.x1} y0={S3.y0} unit={S3.unit} upTo={step} />
              {g(S.qRing) > 0.01 && (
                <circle cx={s3x(step)} cy={S3.y0 - pathAt(step).t * S3.unit} r={16} fill="none" stroke={GREEN} strokeWidth={3} opacity={g(S.qRing)} />
              )}
            </g>
          )}
          <T x={660} y={186} size={28} color={INK} weight={700} o={g(S.proxy)}>a proxy under pressure</T>
          <T x={BENCH_SRC.x} y={BENCH_SRC.y} size={BENCH_SRC.size} color={AMBER} weight={700} o={g(S.bench) * (g(S.fly2) > 0.01 ? 0 : 1)}>
            {`benchmark 0.1${g(S.benchTo) > 0.01 ? ` → ${benchNow.toFixed(1)}` : ''}`}
          </T>
          <T x={BENCH_SRC.x} y={BENCH_SRC.y} size={BENCH_SRC.size} color={AMBER} weight={700} o={g(S.bench) * (1 - g(S.fly2)) * (g(S.fly2) > 0.01 ? 1 : 0)}>benchmark</T>
          <T x={660} y={280} size={30} color={GREEN} weight={700} o={g(S.qual)}>{`quality → ${FINAL.t.toFixed(3)}`}</T>
          <T x={S3.x0} y={476} size={22} color={MUTE} o={g(S.ch2)}>ch. 2's example</T>
          <T x={S3.x1} y={476} size={22} color={MUTE} anchor="end" o={g(S.glue)}>GLUE saturated in a year</T>
          <T x={910} y={545} size={28} color={BLUE} weight={700} anchor="middle" o={g(S.freshQ)}>what fresh, held-out test would tell you?</T>
        </g>
      </Camera>

      {/* gate names, chapter tags, the methods and the hammers: screen-sized wherever the camera is */}
      {GATES.map((gt, i) => {
        const [sx, sy] = w2s(cam, gt.x, LINTEL_TOP);
        const [, railSy] = w2s(cam, gt.x, RAIL_Y);
        const litU = g(S.lit[i]);
        const ang = -70 + 70 * Math.abs(Math.sin(Math.PI * (g(S.swing) * 7 + i * 0.33)));
        return (
          <g key={gt.name}>
            <T x={sx} y={sy - 14} size={34} color={litU > 0.5 ? SEAL_COLORS[i] : MUTE} weight={800} anchor="middle" o={hostileO * lerp(0.0, 1, litU)}>{gt.name}</T>
            <T x={sx} y={sy - 54} size={22} color={MUTE} anchor="middle" o={hostileO * smooth(stagger(g(S.tags), i, 3, 1)) * ramp(cam.k, 0.7, 0.4)}>{gt.tag}</T>
            <T x={sx} y={railSy + 44} size={26} color={INK} weight={700} anchor="middle" o={g(S.method[i])}>{gt.method}</T>
            <Hammer x={sx + 14} y={railSy - 18} size={66} angle={ang} color={SEAL_COLORS[i]} o={g(S.hammers)} />
          </g>
        );
      })}
      <T x={640} y={150} size={40} color={INK} weight={800} anchor="middle" o={g(S.gauntlet)}>the gauntlet</T>
      <T x={640} y={150} size={36} color={INK} weight={700} anchor="middle" o={g(S.tries)}>each station tries to break the claim</T>
      <T x={640} y={150} size={44} color={RED} weight={800} anchor="middle" o={g(S.hostility)}>hostility is the method</T>

      {/* line 0's opening glow, the scale, and what sits on it */}
      <Glow id={`${ID}-open`} x={640} y={290} r={330} color={AMBER} o={g(S.glow) * 0.8} />
      <Scale tiltDeg={tiltDeg} o={g(S.scaleO)} draw={g(S.scaleDraw)} />
      <T x={geom.L.x} y={geom.panL + 52} size={30} color={MUTE} weight={700} anchor="middle" o={g(S.cheap)}>cheap</T>
      <T x={geom.R.x} y={geom.panR + 52} size={30} color={AMBER} weight={700} anchor="middle" o={g(S.expensive)}>expensive</T>
      {g(S.lightO) > 0.01 && (
        <g opacity={g(S.lightO)}>
          <rect x={lightPos.x - 88} y={lightPos.y - 44} width={176} height={88} rx={12} fill="#1e293b" stroke={MUTE} strokeWidth={2.5} />
          <text x={lightPos.x} y={lightPos.y - 6} fontSize={25} fill={INK} textAnchor="middle" fontFamily={UI} fontWeight={600}>it might</text>
          <text x={lightPos.x} y={lightPos.y + 24} fontSize={25} fill={INK} textAnchor="middle" fontFamily={UI} fontWeight={600}>be broken</text>
        </g>
      )}
      <Lens x={lerp(geom.L.x + 130, geom.L.x + 44, smooth(g(S.lensMove)))} y={geom.panL - 70} color={g(S.fine) > 0.5 ? GREEN : MUTE} o={g(S.lens)} />
      <T x={330} y={132} size={26} color={MUTE} anchor="middle" o={g(S.worst)}>worst case:</T>
      <T x={330} y={166} size={26} color={GREEN} weight={700} anchor="middle" o={g(S.fine)}>you look, it's fine ✓</T>

      {/* line 7 on the scale */}
      <Feather x={featherPos.x} y={featherPos.y} rot={-12 + 18 * Math.sin(fu * 6) * (1 - fu) + tiltDeg} o={g(S.featherO)} />
      <T x={geom.L.x} y={geom.panL + 48} size={32} color={RED} weight={800} anchor="middle" o={g(S.broken)}>broken?</T>
      <T x={geom.R.x} y={geom.panR + 48} size={32} color={GREEN} weight={800} anchor="middle" o={g(S.works)}>works?</T>
      <T x={geom.L.x} y={geom.panL + 80} size={26} color={INK} anchor="middle" o={g(S.whisper)}>a whisper is enough</T>
      <T x={geom.R.x} y={geom.panR + 80} size={26} color={INK} anchor="middle" o={g(S.survive)}>must survive an attack</T>
      <ClaimCard id={`${ID}-grey`} x={600} y={112} s={lerp(0.6, 0.8, g(S.grey))} o={g(S.grey)} grey={1} />
      <T x={730} y={104} size={24} color={MUTE} o={g(S.notYet)}>never attacked:</T>
      <T x={730} y={138} size={28} color={INK} weight={700} o={g(S.notYet)}>not evidence yet</T>

      {/* the card itself: its mast to the rail, its pulse, its seals */}
      {at > 0.3 && cardO > 0.01 && (
        <g opacity={smooth(ramp(at, 0.3, 1)) * worldO}>
          <line x1={card.x} y1={card.y + 75 * card.s} x2={rx} y2={ry - 4} stroke={MUTE} strokeWidth={3} />
          <rect x={rx - 30 * card.s} y={ry - 10} width={60 * card.s} height={10} rx={4} fill={MUTE} />
        </g>
      )}
      {g(S.pulse) > 0.01 && g(S.pulse) < 0.99 && (
        <rect x={card.x - (125 + 40 * g(S.pulse)) * card.s} y={card.y - (75 + 40 * g(S.pulse)) * card.s}
          width={(250 + 80 * g(S.pulse)) * card.s} height={(150 + 80 * g(S.pulse)) * card.s} rx={22}
          fill="none" stroke={AMBER} strokeWidth={3} opacity={Math.sin(Math.PI * g(S.pulse))} />
      )}
      <ClaimCard id={ID} x={card.x} y={card.y} s={card.s * lerp(0.6, 1, cardO)} o={cardO} />
      {ringU > 0.01 && (
        <ellipse cx={CENTER.x} cy={CENTER.y + 15} rx={245} ry={130} fill="none" stroke={INK} strokeWidth={3} opacity={0.5 * ringU} strokeDasharray="2 10" strokeLinecap="round" />
      )}
      {sealU.map((u, i) => {
        if (u < 0.01) return null;
        const [sx, sy] = slotAt(i);
        return (
          <Seal key={i} kind={i} x={lerp(sx, RING[i].x, ringU)} y={lerp(sy, RING[i].y, ringU)} u={u} r={lerp(30 * card.s, 42, ringU)} />
        );
      })}
      {stampDefs.map((d, i) => {
        const m = smooth(sealU[i]);
        if (d.u < 0.01 || m > 0.99) return null;
        const [sx, sy] = slotAt(i);
        return (
          <g key={i} transform={`translate(${lerp(card.x, sx, m)} ${lerp(card.y - 75 * card.s - 34, sy, m)}) scale(${lerp(1, 0.2, m)})`}>
            <Stamp x={0} y={0} text={d.text} color={d.color} u={d.u} size={26} o={1 - m} rot={-7} />
          </g>
        );
      })}

      {/* the ledger: each station's number travels here and stays */}
      <T x={p0.x} y={p0.y} size={p0.size} color={RED} weight={800} anchor="middle" o={g(S.pct)}>{`${PCT_REV}%`}</T>
      <T x={LEDGER_X} y={LEDGER_Y[0] + 26} size={20} color={MUTE} anchor="middle" o={ledgerO}>of 1,000 reruns</T>
      <T x={LEDGER_X} y={LEDGER_Y[0] + 50} size={20} color={MUTE} anchor="middle" o={ledgerO * g(S.ledger100)}>of 100 questions</T>
      {g(S.fly1) > 0.01 && (
        <T x={p1.x} y={p1.y} size={p1.size} color={BLUE} weight={800} anchor="middle" o={ledgerO}>{MSE_FRESH_11.toFixed(2)}</T>
      )}
      <T x={LEDGER_X} y={LEDGER_Y[1] + 26} size={20} color={MUTE} anchor="middle" o={ledgerO * g(S.fly1)}>fresh error</T>
      <T x={LEDGER_X} y={LEDGER_Y[1] + 50} size={20} color={MUTE} anchor="middle" o={ledgerO * g(S.fly1) * g(S.ledgerLeak)}>leaked: 0.000</T>
      {g(S.fly2) > 0.01 && (
        <T x={p2.x} y={p2.y} size={p2.size} color={AMBER} weight={800} anchor="middle" o={ledgerO}>0.1 → 2.7</T>
      )}
      <T x={LEDGER_X} y={LEDGER_Y[2] + 26} size={20} color={MUTE} anchor="middle" o={ledgerO * g(S.fly2)}>benchmark score</T>

      {/* line 8: five tiles */}
      {TILES.map((tt, i) => {
        const slot = smooth(stagger(g(S.slots), i, 5, 2));
        const on = g(S.tileOn[i]);
        if (slot < 0.01) return null;
        const x = tileX(i);
        const y = TILE.y + (1 - slot) * 20;
        return (
          <g key={i} opacity={slot}>
            <rect x={x} y={y} width={TILE.w} height={TILE.h} rx={12} fill={tt.color} fillOpacity={0.12 * on} stroke={on > 0.5 ? tt.color : DIM} strokeWidth={on > 0.5 ? 3 : 1.5} />
            <rect x={x + 12} y={y + 10} width={(TILE.w - 24) * on} height={5} rx={2.5} fill={tt.color} />
            <T x={x + TILE.w / 2} y={y + 50} size={24} color={on > 0.5 ? INK : DIM} weight={700} anchor="middle" o={lerp(0.5, 1, on)}>{tt.a}</T>
            <T x={x + TILE.w / 2} y={y + 80} size={24} color={on > 0.5 ? INK : DIM} weight={700} anchor="middle" o={lerp(0.5, 1, on)}>{tt.b}</T>
          </g>
        );
      })}
      <T x={640} y={540} size={30} color={INK} weight={700} anchor="middle" o={g(S.catchYou)}>the honest evaluation wants to catch you</T>
    </g>
  );
}

export const vizScene = () => scene;

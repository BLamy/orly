// State-Space Models, chapter 5: one 16 × 16 memory square. It starts as attention's exact, growing list, squeezes
// into a fixed square, then splits in two for a real rewrite test: the state-space way adds on top (reads back a
// 0.65 / 0.65 blend), the delta rule erases then writes (1.00 with the new value). Last frame: three ways to forget.
import type { ReactElement } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  CACHE,
  CACHE_LIT,
  CastDefs,
  DIM,
  FLAG,
  FLAG_LIT,
  Gate,
  Label,
  READ,
  READ_LIT,
  RIGHT,
  SOFT,
  STATE,
  STATE_LIT,
  STATE_RIM,
  TROUBLE,
  bump,
  clamp01,
  lerp,
  linePath,
  mix,
  mono,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-ssm-5';

// ── the rewrite test, computed for real (copied from the book's earlier scene), d = 16 ──
const D = 16;
const rand = mulberry32(20260705);
function randUnit(r: () => number): number[] {
  const v = Array.from({ length: D }, () => r() * 2 - 1);
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
}
const K0 = randUnit(rand);
const V0 = randUnit(rand);
const V1 = randUnit(rand);

type Mat = number[][];
const zeros = (): Mat => Array.from({ length: D }, () => new Array<number>(D).fill(0));
const readK = (S: Mat, k: number[]): number[] =>
  Array.from({ length: D }, (_, j) => k.reduce((acc, ki, i) => acc + ki * S[i][j], 0));
const cosSim = (u: number[], v: number[]): number => {
  const n = Math.hypot(...u) * Math.hypot(...v);
  return n < 1e-12 ? 0 : u.reduce((acc, x, i) => acc + x * v[i], 0) / n;
};
const writeAcc = (S: Mat, k: number[], v: number[]): Mat => S.map((r, i) => r.map((x, j) => x + k[i] * v[j]));
const writeDelta = (S: Mat, k: number[], v: number[]): Mat => {
  const sk = readK(S, k);
  return S.map((r, i) => r.map((x, j) => x - k[i] * sk[j] + k[i] * v[j]));
};
const S1 = writeAcc(zeros(), K0, V0); // the first write is the same for both designs
const ACC2 = writeAcc(S1, K0, V1);
const DEL2 = writeDelta(S1, K0, V1);
const ACC_NEW = cosSim(readK(ACC2, K0), V1); // 0.65
const ACC_OLD = cosSim(readK(ACC2, K0), V0); // 0.65
const DEL_NEW = cosSim(readK(DEL2, K0), V1); // 1.00
const DEL_OLD = cosSim(readK(DEL2, K0), V0); // −0.16
const fmt = (v: number) => (v < 0 ? `−${Math.abs(v).toFixed(2)}` : v.toFixed(2));

// collisions: 32 random example key/value pairs written by the delta rule into the same 16 × 16 state
const PAIRS = 32;
const rand2 = mulberry32(20260706);
const KEYS: number[][] = [];
const VALS: number[][] = [];
for (let i = 0; i < PAIRS; i++) {
  KEYS.push(randUnit(rand2));
  VALS.push(randUnit(rand2));
}
const COL_S: Mat[] = [zeros()];
const RECALL: number[] = [1];
for (let n = 1; n <= PAIRS; n++) {
  const S = writeDelta(COL_S[n - 1], KEYS[n - 1], VALS[n - 1]);
  COL_S.push(S);
  let m = 0;
  for (let i = 0; i < n; i++) m += cosSim(readK(S, KEYS[i]), VALS[i]);
  RECALL.push(m / n);
}

// attention's list: one row per token, made-up shades
const rand3 = mulberry32(20260707);
const LIST_ROWS = 40;
const LIST: number[][] = Array.from({ length: LIST_ROWS }, () => Array.from({ length: D }, () => rand3()));

const lerpMat = (a: Mat, b: Mat, u: number): Mat => a.map((r, i) => r.map((x, j) => x + (b[i][j] - x) * u));
const scaleMat = (a: Mat, k: number): Mat => a.map((r) => r.map((x) => x * k));
const matAtPairs = (p: number): Mat => {
  const f = Math.max(0, Math.min(PAIRS, p));
  const i = Math.floor(f);
  return i >= PAIRS ? COL_S[PAIRS] : lerpMat(COL_S[i], COL_S[i + 1], f - i);
};
const recallAt = (p: number) => {
  const f = Math.max(1, Math.min(PAIRS, p));
  const i = Math.floor(f);
  return i >= PAIRS ? RECALL[PAIRS] : lerp(RECALL[i], RECALL[i + 1], f - i);
};

// ── layout ──
type Sq = { x: number; y: number; c: number };
const G_BIG: Sq = { x: 464, y: 110, c: 22 };
const G_INTRO: Sq = { x: 412, y: 86, c: 28.5 };
const G_LEFT: Sq = { x: 60, y: 150, c: 15 };
const G_RIGHT: Sq = { x: 980, y: 150, c: 15 };
const G_COL2: Sq = { x: 552, y: 110, c: 11 };
const G_COL3: Sq = { x: 979, y: 110, c: 11 };
const G_COLL: Sq = { x: 150, y: 110, c: 22 };
const ROW_Y = [170, 290, 410];
const G_ICON2: Sq = { x: 170, y: ROW_Y[1] - 40, c: 5 };
const G_ICON3: Sq = { x: 170, y: ROW_Y[2] - 40, c: 5 };
const V_TOP: Sq = { x: 464, y: 86, c: 22 }; // value row above the big square
const V_MID: Sq = { x: 520, y: 290, c: 15 }; // value row waiting in the middle
const V_INA: Sq = { x: 60, y: 270, c: 15 };
const V_INB: Sq = { x: 980, y: 270, c: 15 };
const COL_L = 470;
const COL_R = 810;
const NEG = '#6f9cf5';
const BASE = '#211a30';
const GR = { x0: 640, x1: 1180, yTop: 150, yZero: 340 }; // recall-vs-pairs graph

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const DUR = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, DUR, { at: 0, dur: DUR, ease: ease.linear });

  const sqA = tl.channel<Sq>('sqA', G_INTRO);
  const sqB = tl.channel<Sq>('sqB', G_BIG);
  const opA = tl.channel('opA', 0);
  const opB = tl.channel('opB', 0);
  const intro = tl.channel('intro', 0);
  const exactLbl = tl.channel('exactLbl', 0);
  const cards = tl.channel('cards', 0);
  const cardSS = tl.channel('cardSS', 0);
  const cardsAway = tl.channel('cardsAway', 0);
  const forget = tl.channel('forget', 0);
  const listOn = tl.channel('listOn', 0);
  const listN = tl.channel('listN', 0);
  const lens = tl.channel('lens', 0);
  const attLbl = tl.channel('attLbl', 0);
  const growLbl = tl.channel('growLbl', 0);
  const squash = tl.channel('squash', 0);
  const fixLbl = tl.channel('fixLbl', 0);
  const factLbl = tl.channel('factLbl', 0);
  const writeLbl = tl.channel('writeLbl', 0);
  const write2Lbl = tl.channel('write2Lbl', 0);
  const madeLbl = tl.channel('madeLbl', 0);
  const kOn = tl.channel('kOn', 0);
  const vOn = tl.channel('vOn', 0);
  const vNew = tl.channel('vNew', 0);
  const vPos = tl.channel<Sq>('vPos', V_TOP);
  const vOp = tl.channel('vOp', 1);
  const fill = tl.channel('fill', 0);
  const ssLbl = tl.channel('ssLbl', 0);
  const addLbl = tl.channel('addLbl', 0);
  const secondLbl = tl.channel('secondLbl', 0);
  const aw = tl.channel('aw', 0);
  const readA = tl.channel('readA', 0);
  const heads = tl.channel('heads', 0);
  const nA = tl.channel('nA', 0);
  const oA = tl.channel('oA', 0);
  const cosNote = tl.channel('cosNote', 0);
  const smear = tl.channel('smear', 0);
  const delLbl = tl.channel('delLbl', 0);
  const formula = tl.channel('formula', 0);
  const readB = tl.channel('readB', 0);
  const subtract = tl.channel('subtract', 0);
  const bw = tl.channel('bw', 0);
  const vB = tl.channel<Sq>('vB', V_MID);
  const vBop = tl.channel('vBop', 0);
  const eraseLbl = tl.channel('eraseLbl', 0);
  const sized = tl.channel('sized', 0);
  const readB2 = tl.channel('readB2', 0);
  const nB = tl.channel('nB', 0);
  const oB = tl.channel('oB', 0);
  const overlap = tl.channel('overlap', 0);
  const gone = tl.channel('gone', 0);
  const mapList = tl.channel('mapList', 0);
  const mapN = tl.channel('mapN', 0);
  const m1 = tl.channel('m1', 0);
  const m1v = tl.channel('m1v', 0);
  const m1s = tl.channel('m1s', 0);
  const m2 = tl.channel('m2', 0);
  const m2v = tl.channel('m2v', 0);
  const m2s = tl.channel('m2s', 0);
  const m3 = tl.channel('m3', 0);
  const m3v = tl.channel('m3v', 0);
  const m3s = tl.channel('m3s', 0);
  const colMode = tl.channel('colMode', 0);
  const pairs = tl.channel('pairs', 0);
  const graph = tl.channel('graph', 0);
  const collide = tl.channel('collide', 0);
  const sepLbl = tl.channel('sepLbl', 0);
  const gate = tl.channel('gate', 0);
  const gateV = tl.channel('gateV', 1);
  const gdnLbl = tl.channel('gdnLbl', 0);
  const clear = tl.channel('clear', 0);
  const icons = tl.channel('icons', 0);
  const r1 = tl.channel('r1', 0);
  const r2 = tl.channel('r2', 0);
  const r3 = tl.channel('r3', 0);
  const glow = tl.channel('glow', 0);
  const next = tl.channel('next', 0);

  // 0 — three big designs; how do you forget?
  tl.tween(opA, 0.9, { at: 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(intro, 1, { at: voice.on(0, 'state-space') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(cardSS, 1, { at: voice.on(0, 'state-space') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cards, 1, { at: voice.on(0, 'three') - 0.15, dur: 0.9, ease: ease.move });
  tl.tween(forget, 1, { at: voice.on(0, 'how') - 0.1, dur: 0.5, ease: ease.enter });

  // 1 — attention keeps the exact list and searches it; the cache grows without limit
  const t1 = voice.at(1);
  tl.tween(cardsAway, 1, { at: t1, dur: 0.6, ease: ease.enter });
  tl.tween(forget, 0, { at: t1, dur: 0.4, ease: ease.enter });
  tl.tween(opA, 0, { at: t1, dur: 0.5, ease: ease.enter });
  tl.tween(intro, 0, { at: t1 + 0.5, dur: 0.1, ease: ease.enter });
  tl.tween(sqA, G_BIG, { at: t1 + 0.5, dur: 0.1, ease: ease.linear });
  tl.tween(exactLbl, 1, { at: voice.on(1, 'exact') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(listOn, 1, { at: t1, dur: 0.4, ease: ease.enter });
  tl.tween(attLbl, 1, { at: voice.on(1, 'never') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(listN, 9, { at: t1 + 0.2, dur: voice.on(1, 'searches') - t1 - 0.2, ease: ease.linear });
  tl.tween(lens, 1, { at: voice.on(1, 'searches') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(listN, 15, { at: voice.on(1, 'searches') + 0.3, dur: voice.on(1, 'cache') - voice.on(1, 'searches') - 0.3, ease: ease.linear });
  tl.tween(lens, 0, { at: voice.on(1, 'cache') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(listN, 30, { at: voice.on(1, 'cache') - 0.1, dur: voice.at(2) - voice.on(1, 'cache') + 0.6, ease: ease.linear });
  tl.tween(growLbl, 1, { at: voice.on(1, 'grows') - 0.1, dur: 0.5, ease: ease.enter });

  // 2 — the fixed-state designs compress; a fact that changes: k → v, then k → v′
  const t2 = voice.at(2);
  tl.tween(attLbl, 0, { at: t2, dur: 0.4, ease: ease.enter });
  tl.tween(exactLbl, 0, { at: voice.on(2, 'compress') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(growLbl, 0, { at: voice.on(2, 'compress') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(squash, 1, { at: voice.on(2, 'compress') - 0.15, dur: 1.2, ease: ease.move });
  tl.tween(opA, 1, { at: voice.on(2, 'compress') + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(fixLbl, 1, { at: voice.on(2, 'compress') + 1.1, dur: 0.5, ease: ease.enter });
  tl.tween(factLbl, 1, { at: voice.on(2, 'fact') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(kOn, 1, { at: voice.on(2, 'key') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vOn, 1, { at: voice.on(2, 'value') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(writeLbl, 1, { at: voice.on(2, 'store') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(madeLbl, 1, { at: voice.on(2, 'store') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fill, 1, { at: voice.on(2, 'value') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(vNew, 1, { at: voice.on(2, 'new') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(write2Lbl, 1, { at: voice.on(2, 'new') - 0.1, dur: 0.5, ease: ease.enter });

  // 3 — the state-space habit: accumulate. The square splits; the second write lands on top
  const t3 = voice.at(3);
  for (const ch of [fixLbl, factLbl, writeLbl, write2Lbl, madeLbl, kOn]) tl.tween(ch, 0, { at: t3, dur: 0.4, ease: ease.enter });
  tl.tween(sqA, G_LEFT, { at: t3, dur: 1.2, ease: ease.move });
  tl.tween(sqB, G_RIGHT, { at: t3, dur: 1.2, ease: ease.move });
  tl.tween(opB, 0.4, { at: t3, dur: 0.8, ease: ease.enter });
  tl.tween(vPos, V_MID, { at: t3, dur: 1.2, ease: ease.move });
  tl.tween(ssLbl, 1, { at: voice.on(3, 'state-space') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(addLbl, 1, { at: voice.on(3, 'add') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(secondLbl, 1, { at: voice.on(3, 'second') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vPos, V_INA, { at: voice.on(3, 'second') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(vOp, 0, { at: voice.on(3, 'second') + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(aw, 1, { at: voice.on(3, 'second') + 0.7, dur: 1.0, ease: ease.move });

  // 4 — read the key back: a blend, 0.65 and 0.65
  const t4 = voice.at(4);
  tl.tween(secondLbl, 0, { at: t4, dur: 0.4, ease: ease.enter });
  tl.tween(readA, 1, { at: voice.on(4, 'read') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(heads, 1, { at: voice.on(4, 'cosine') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cosNote, 1, { at: voice.on(4, 'cosine') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nA, 1, { at: voice.on(4, 'point') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(oA, 1, { at: voice.on(4, 'point#2') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(smear, 1, { at: voice.on(4, 'both') - 0.1, dur: 0.5, ease: ease.enter });

  // 5 — the delta rule reads what the state says about k, subtracts it, then writes
  const t5 = voice.at(5);
  for (const ch of [addLbl, smear, readA]) tl.tween(ch, 0, { at: t5, dur: 0.5, ease: ease.enter });
  tl.tween(formula, 0, { at: voice.at(6) + 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(opB, 1, { at: voice.on(5, 'third') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(delLbl, 1, { at: voice.on(5, 'delta') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(readB, 1, { at: voice.on(5, 'reads') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(subtract, 1, { at: voice.on(5, 'subtracts') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(formula, 1, { at: voice.on(5, 'subtracts') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bw, 1, { at: voice.on(5, 'erase') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(eraseLbl, 1, { at: voice.on(5, 'erase') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(readB, 0, { at: voice.on(5, 'erase') + 0.4, dur: 0.3, ease: ease.enter });
  tl.tween(vBop, 1, { at: voice.on(5, 'then') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(vB, V_INB, { at: voice.on(5, 'then') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(vBop, 0, { at: voice.on(5, 'then') + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(bw, 2, { at: voice.on(5, 'then') + 0.2, dur: 0.6, ease: ease.move });
  void t5;

  // 6 — same rewrite, same size; read back: 1.00 with the new value, −0.16 with the old
  const t6 = voice.at(6);
  tl.tween(subtract, 0, { at: t6, dur: 0.3, ease: ease.enter });
  tl.tween(sized, 1, { at: voice.on(6, 'sized') - 0.3, dur: 1.4, ease: ease.linear });
  tl.tween(readB2, 1, { at: voice.on(6, 'read') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(nB, 1, { at: voice.on(6, 'one') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(oB, 1, { at: voice.on(6, 'minus') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(overlap, 1, { at: voice.on(6, 'minus') + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(eraseLbl, 0, { at: voice.on(6, 'stale') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(gone, 1, { at: voice.on(6, 'stale') - 0.1, dur: 0.5, ease: ease.enter });

  // 7 — the map: attention forgets nothing, state-space forgets by time, the delta rule by content
  const t7 = voice.at(7);
  for (const ch of [ssLbl, heads, nA, oA, cosNote, smear, delLbl, formula, readB2, nB, oB, overlap, gone]) {
    tl.tween(ch, 0, { at: t7, dur: 0.5, ease: ease.enter });
  }
  tl.tween(sqA, G_COL2, { at: voice.on(7, 'map') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(sqB, G_COL3, { at: voice.on(7, 'map') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(mapList, 1, { at: voice.on(7, 'map'), dur: 0.8, ease: ease.enter });
  tl.tween(mapN, 22, { at: voice.on(7, 'map'), dur: voice.at(8) - voice.on(7, 'map'), ease: ease.linear });
  tl.tween(m1, 1, { at: voice.on(7, 'attention') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(m1v, 1, { at: voice.on(7, 'nothing') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(m1s, 1, { at: voice.on(7, 'pays') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(m2, 1, { at: voice.on(7, 'state-space') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(m2v, 1, { at: voice.on(7, 'forget') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(m2s, 1, { at: voice.on(7, 'gates') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(m3, 1, { at: voice.on(7, 'delta') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(m3v, 1, { at: voice.on(7, 'forgets#2') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(m3s, 1, { at: voice.on(7, 'replacing') - 0.1, dur: 0.5, ease: ease.enter });

  // 8 — keys can collide; only so many separate facts; Gated DeltaNet's decay gate clears memory
  const t8 = voice.at(8);
  for (const ch of [m1, m1v, m1s, m2, m2v, m2s, m3, m3v, m3s, mapList, opA]) tl.tween(ch, 0, { at: t8, dur: 0.5, ease: ease.enter });
  tl.tween(sqB, G_COLL, { at: t8, dur: 1.0, ease: ease.move });
  tl.tween(colMode, 1, { at: t8 + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(collide, 1, { at: voice.on(8, 'collide') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(graph, 1, { at: voice.on(8, 'keys') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pairs, PAIRS, { at: voice.on(8, 'keys'), dur: voice.on(8, 'suffers') + 0.4 - voice.on(8, 'keys'), ease: ease.linear });
  tl.tween(sepLbl, 1, { at: voice.on(8, 'separate') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gate, 1, { at: voice.on(8, 'gated') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(gdnLbl, 1, { at: voice.on(8, 'gated') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gateV, 0, { at: voice.on(8, 'clear') - 0.15, dur: 0.5, ease: ease.move });
  tl.tween(clear, 1, { at: voice.on(8, 'clear') - 0.1, dur: 0.6, ease: ease.move });

  // 9 — the whole trade, three rows; next: the delta rule
  const t9 = voice.at(9);
  for (const ch of [collide, graph, sepLbl, gate, gdnLbl]) tl.tween(ch, 0, { at: t9, dur: 0.5, ease: ease.enter });
  tl.tween(icons, 1, { at: t9 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(sqA, G_ICON2, { at: t9, dur: 0.01, ease: ease.linear });
  tl.tween(opA, 1, { at: t9 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(sqB, G_ICON3, { at: t9 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(r1, 1, { at: voice.on(9, 'exact') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(r2, 1, { at: voice.on(9, 'compressed') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(r3, 1, { at: voice.on(9, 'corrected') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.on(9, 'delta') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(next, 1, { at: voice.on(9, 'own') - 0.1, dur: 0.9, ease: ease.draw });
  void DUR;

  return {
    tl, life, intro, cardSS, exactLbl, sqA, sqB, opA, opB, cards, cardsAway, forget, listOn, listN, lens, attLbl, growLbl, squash, fixLbl,
    factLbl, writeLbl, write2Lbl, madeLbl, kOn, vOn, vNew, vPos, vOp, fill, ssLbl, addLbl, secondLbl, aw, readA,
    heads, nA, oA, cosNote, smear, delLbl, formula, readB, subtract, bw, vB, vBop, eraseLbl, sized, readB2, nB, oB,
    overlap, gone, mapList, mapN, m1, m1v, m1s, m2, m2v, m2s, m3, m3v, m3s, colMode, pairs, graph, collide, sepLbl,
    gate, gateV, gdnLbl, clear, icons, r1, r2, r3, glow, next,
  };
}
const scene = buildScene();

// ── pieces ──
const cellFill = (v: number) => {
  const t = Math.pow(clamp01(Math.abs(v) / 0.2), 0.8);
  return mix(BASE, v >= 0 ? STATE_LIT : NEG, t);
};

function Grid({ g, M, opacity, rim = STATE_RIM, rimW = 2, k = '' }: { g: Sq; M: Mat | null; opacity: number; rim?: string; rimW?: number; k?: string }) {
  if (opacity <= 0.001) return null;
  const size = g.c * D;
  const gap = g.c > 8 ? 1.5 : 1;
  const cells: ReactElement[] = [];
  for (let i = 0; i < D; i++) {
    for (let j = 0; j < D; j++) {
      cells.push(
        <rect key={`${k}${i}-${j}`} x={g.x + j * g.c + gap / 2} y={g.y + i * g.c + gap / 2} width={g.c - gap} height={g.c - gap} rx={g.c > 8 ? 2 : 1} fill={M ? cellFill(M[i][j]) : BASE} />,
      );
    }
  }
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={g.x - 6} y={g.y - 6} width={size + 12} height={size + 12} rx={10} fill="#130e1d" stroke={rim} strokeWidth={rimW} />
      {cells}
    </g>
  );
}

/** a value vector drawn as a row of 16 bars, one per column of the square */
function VecRow({ g, vals, color, opacity, scale = 60, ticks, tickColor = FLAG }: { g: Sq; vals: number[]; color: string; opacity: number; scale?: number; ticks?: number[]; tickColor?: string }) {
  if (opacity <= 0.001) return null;
  const w = Math.max(3, g.c - 4);
  return (
    <g opacity={Math.min(1, opacity)}>
      <line x1={g.x} x2={g.x + g.c * D} y1={g.y} y2={g.y} stroke={DIM} strokeWidth={1} opacity={0.5} />
      {vals.map((v, j) => (
        <rect key={j} x={g.x + j * g.c + (g.c - w) / 2} y={v >= 0 ? g.y - v * scale : g.y} width={w} height={Math.max(1, Math.abs(v) * scale)} rx={1.5} fill={color} />
      ))}
      {ticks?.map((v, j) => (
        <line key={`t${j}`} x1={g.x + j * g.c + 1} x2={g.x + (j + 1) * g.c - 1} y1={g.y - v * scale} y2={g.y - v * scale} stroke={tickColor} strokeWidth={2.5} />
      ))}
    </g>
  );
}

/** the key: a column of 16 bars beside the square, one per row */
function KeyCol({ x, g, vals, opacity, scale = 60 }: { x: number; g: Sq; vals: number[]; opacity: number; scale?: number }) {
  if (opacity <= 0.001) return null;
  const h = g.c - 5;
  return (
    <g opacity={Math.min(1, opacity)}>
      <line x1={x} x2={x} y1={g.y} y2={g.y + g.c * D} stroke={DIM} strokeWidth={1} opacity={0.5} />
      {vals.map((v, i) => (
        <rect key={i} x={v >= 0 ? x : x + v * scale} y={g.y + i * g.c + 2.5} width={Math.max(1, Math.abs(v) * scale)} height={h} rx={1.5} fill={READ_LIT} />
      ))}
    </g>
  );
}

function CosBar({ x, y, v, opacity, color }: { x: number; y: number; v: number; opacity: number; color: string }) {
  if (opacity <= 0.001) return null;
  const z = x - 70;
  const len = 140 * v * smooth(opacity);
  return (
    <g opacity={Math.min(1, opacity)}>
      <line x1={z - 30} x2={z + 150} y1={y + 6} y2={y + 6} stroke={DIM} strokeWidth={1} opacity={0.4} />
      <line x1={z} x2={z} y1={y - 6} y2={y + 18} stroke={DIM} strokeWidth={2} />
      <line x1={z + 140} x2={z + 140} y1={y - 2} y2={y + 14} stroke={DIM} strokeWidth={1.5} opacity={0.7} />
      <rect x={len >= 0 ? z : z + len} y={y} width={Math.max(1, Math.abs(len))} height={12} rx={3} fill={color} />
    </g>
  );
}

function Card({ x, y, w, name, color, opacity, tilt }: { x: number; y: number; w: number; name: string; color: string; opacity: number; tilt: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x},${y}) rotate(${tilt})`}>
      <rect x={-w / 2} y={-55} width={w} height={110} rx={16} fill="#1b1528" stroke={color} strokeWidth={3} />
      <text x={0} y={12} fontSize={36} fontFamily={ui} fontWeight={700} fill={color} textAnchor="middle">
        {name}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const gA = s.get(scene.sqA);
  const gB = s.get(scene.sqB);
  const opA = s.get(scene.opA);
  const opB = s.get(scene.opB);
  const cards = s.get(scene.cards);
  const cardsAway = s.get(scene.cardsAway);
  const listOn = s.get(scene.listOn);
  const listN = s.get(scene.listN);
  const lens = s.get(scene.lens);
  const squash = s.get(scene.squash);
  const fill = s.get(scene.fill);
  const aw = s.get(scene.aw);
  const vNew = s.get(scene.vNew);
  const vPos = s.get(scene.vPos);
  const vOp = s.get(scene.vOp);
  const vOn = s.get(scene.vOn);
  const kOn = s.get(scene.kOn);
  const readA = s.get(scene.readA);
  const readB = s.get(scene.readB);
  const readB2 = s.get(scene.readB2);
  const subtract = s.get(scene.subtract);
  const bw = s.get(scene.bw);
  const vB = s.get(scene.vB);
  const vBop = s.get(scene.vBop);
  const sized = s.get(scene.sized);
  const mapList = s.get(scene.mapList);
  const mapN = s.get(scene.mapN);
  const m2v = s.get(scene.m2v);
  const m3v = s.get(scene.m3v);
  const colMode = s.get(scene.colMode);
  const pairs = s.get(scene.pairs);
  const graph = s.get(scene.graph);
  const gateV = s.get(scene.gateV);
  const clear = s.get(scene.clear);
  const icons = s.get(scene.icons);
  const glow = s.get(scene.glow);
  const next = s.get(scene.next);

  // ── what each square holds ──
  let MA: Mat = aw > 0 ? lerpMat(S1, ACC2, aw) : scaleMat(S1, fill);
  const intro = s.get(scene.intro);
  if (intro > 0) MA = scaleMat(ACC2, 0.7 * intro * (0.85 + 0.15 * Math.sin(life * 1.6)));
  if (m2v > 0 && icons <= 0) MA = scaleMat(MA, 1 - 0.45 * m2v * (0.5 + 0.5 * Math.cos(life * 2.2))); // forgets by time
  if (icons > 0) MA = ACC2;
  let MB: Mat = bw <= 1 ? scaleMat(S1, fill * (1 - bw)) : scaleMat(DEL2, bw - 1);
  if (colMode > 0) MB = lerpMat(MB, scaleMat(matAtPairs(pairs), 1 - clear), colMode);
  if (icons > 0) MB = lerpMat(MB, DEL2, icons);
  const recall = recallAt(pairs);
  const trouble = colMode * graph * clamp01((1 - recall) / 0.45) * (1 - clear);
  const rimB = trouble > 0 ? mix(STATE_RIM, TROUBLE, trouble) : mix(STATE_RIM, RIGHT, Math.max(0.6 * smooth(clamp01(bw - 1)) * (1 - colMode), 0.6 * icons));
  const rimPulse = 2 + 2.5 * bump(sized);

  // ── the travelling spark around the active square(s) ──
  const spark = (g: Sq, phase: number) => {
    const size = g.c * D + 12;
    const p = (((life * 0.12 + phase) % 1) + 1) % 1;
    const per = p * 4;
    const side = Math.floor(per);
    const f = per - side;
    const x0 = g.x - 6;
    const y0 = g.y - 6;
    const pts: [number, number][] = [
      [x0 + f * size, y0],
      [x0 + size, y0 + f * size],
      [x0 + size - f * size, y0 + size],
      [x0, y0 + size - f * size],
    ];
    return pts[side];
  };

  // ── attention's list (line 1) and its squash into the square (line 2) ──
  const listEls: ReactElement[] = [];
  const shownRows = Math.min(LIST_ROWS, Math.ceil(listN));
  const listOp = listOn * (1 - squash);
  if (listOp > 0.001) {
    const pitch = lerp(Math.min(22, 440 / Math.max(1, listN)), (22 * D) / Math.max(1, shownRows), smooth(squash)); // the list never reaches the captions
    for (let r = 0; r < shownRows; r++) {
      const grow = clamp01(listN - r);
      const y = G_BIG.y + r * pitch;
      if (y > 760) break;
      const lensRow = lens > 0 ? Math.round((0.5 + 0.5 * Math.sin(life * 1.3)) * Math.max(0, Math.floor(listN) - 1)) : -1;
      for (let j = 0; j < D; j++) {
        listEls.push(
          <rect key={`l${r}-${j}`} x={G_BIG.x + j * 22 + 0.75} y={y + 0.75} width={(22 - 1.5) * grow} height={Math.max(1, pitch - 1.5)} rx={2} fill={mix('#5a2e10', CACHE_LIT, LIST[r][j])} />,
        );
      }
      if (r === lensRow) {
        listEls.push(<rect key={`hl${r}`} x={G_BIG.x - 4} y={y - 2} width={22 * D + 8} height={pitch + 2} rx={4} fill="none" stroke={READ_LIT} strokeWidth={3} opacity={lens} />);
      }
    }
  }
  const lensRowY = G_BIG.y + 11 + 22 * (0.5 + 0.5 * Math.sin(life * 1.3)) * Math.max(0, Math.floor(listN) - 1);

  // ── the mini list of line 7 / the icon of line 9 ──
  const miniList = (x: number, y: number, w: number, n: number, pitch: number, op: number, k: string) => {
    if (op <= 0.001) return null;
    const out: ReactElement[] = [];
    const rows = Math.ceil(n);
    for (let r = 0; r < rows; r++) {
      out.push(<rect key={`${k}${r}`} x={x} y={y + r * pitch} width={w * clamp01(n - r)} height={pitch - 2} rx={2} fill={mix(CACHE, CACHE_LIT, LIST[r % LIST_ROWS][r % D])} />);
    }
    return <g opacity={Math.min(1, op)}>{out}</g>;
  };

  // ── line 4/6 panels ──
  const heads = s.get(scene.heads);
  const nA = s.get(scene.nA);
  const oA = s.get(scene.oA);
  const nB = s.get(scene.nB);
  const oB = s.get(scene.oB);

  // ── line 8 graph ──
  const gx = (n: number) => lerp(GR.x0, GR.x1, n / PAIRS);
  const gy = (r: number) => lerp(GR.yZero, GR.yTop, r);
  const gPts: [number, number][] = [];
  if (pairs >= 1) {
    for (let n = 1; n <= Math.floor(pairs); n++) gPts.push([gx(n), gy(RECALL[n])]);
    if (pairs % 1 > 0) gPts.push([gx(pairs), gy(recall)]);
  }
  const graphOp = graph * (1 - clear);

  const cardTilt = (i: number) => Math.sin(life * 0.9 + i * 1.7) * 1.5;
  const cardsOp = Math.max(smooth(cards), s.get(scene.cardSS)) * (1 - cardsAway);

  const answerA = readK(MA, K0);
  const answerB = readK(MB, K0);

  return (
    <g>
      <CastDefs id={ID} />

      {/* the square(s) */}
      <Grid g={gA} M={MA} opacity={opA} rimW={rimPulse} k="a" />
      <Grid g={gB} M={MB} opacity={opB} rim={rimB} rimW={colMode > 0 ? 3 : rimPulse} k="b" />
      {opA > 0.3 && icons <= 0 && <circle cx={spark(gA, 0)[0]} cy={spark(gA, 0)[1]} r={4} fill={STATE_LIT} opacity={0.8 * opA} />}
      {opB > 0.3 && <circle cx={spark(gB, 0.5)[0]} cy={spark(gB, 0.5)[1]} r={4} fill={colMode > 0 ? READ_LIT : STATE_LIT} opacity={0.8 * opB} />}

      {/* 0 — three designs */}
      <Card x={lerp(640, 280, smooth(stag(cards, 0, 2)))} y={250} w={330} name="attention" color={CACHE} opacity={stag(cards, 0, 2) * (1 - cardsAway)} tilt={cardTilt(0)} />
      <Card x={640} y={lerp(330, 250, smooth(s.get(scene.cardSS)))} w={330} name="state-space" color={STATE_LIT} opacity={s.get(scene.cardSS) * (1 - cardsAway)} tilt={cardTilt(1)} />
      <Card x={lerp(640, 1000, smooth(stag(cards, 1, 2)))} y={250} w={330} name="delta rule" color={RIGHT} opacity={stag(cards, 1, 2) * (1 - cardsAway)} tilt={cardTilt(2)} />
      <Label x={640} y={420} text="how do you forget?" size={64} weight={800} color={SOFT} opacity={s.get(scene.forget) * (cardsOp > 0 ? 1 : 0)} />

      {/* 1 — attention's exact, growing list */}
      {listEls}
      {lens > 0.001 && listOp > 0.001 && (
        <g opacity={lens * listOp}>
          <circle cx={G_BIG.x + 22 * D + 46} cy={lensRowY} r={30} fill="none" stroke={READ_LIT} strokeWidth={4} />
          <line x1={G_BIG.x + 22 * D + 68} y1={lensRowY + 22} x2={G_BIG.x + 22 * D + 92} y2={lensRowY + 46} stroke={READ_LIT} strokeWidth={7} strokeLinecap="round" />
        </g>
      )}
      <Label x={640} y={74} text="attention: never forgets" size={40} weight={700} color={CACHE_LIT} opacity={s.get(scene.attLbl)} />
      <Label x={940} y={300} text="exact list," size={30} color={SOFT} anchor="start" opacity={s.get(scene.exactLbl)} />
      <Label x={940} y={340} text="grows without limit" size={30} color={SOFT} anchor="start" opacity={s.get(scene.growLbl)} />
      <Label x={940} y={240} text={`${Math.floor(listN)} rows kept`} size={36} weight={700} color={CACHE_LIT} anchor="start" opacity={listOn * (1 - squash) * clamp01(listN)} />

      {/* 2 — fixed square, a fact that changes */}
      <Label x={850} y={160} text="a fact that changes" size={36} weight={700} color={FLAG_LIT} anchor="start" opacity={s.get(scene.factLbl)} />
      <Label x={850} y={210} text="16 × 16 cells, fixed size" size={28} color={STATE_LIT} anchor="start" opacity={s.get(scene.fixLbl)} />
      <Label x={850} y={280} text="write k → v" size={30} color={SOFT} anchor="start" opacity={s.get(scene.writeLbl)} />
      <Label x={850} y={320} text="then k → v′" size={30} color={FLAG_LIT} anchor="start" opacity={s.get(scene.write2Lbl)} />
      <Label x={850} y={362} text="made-up example values" size={22} color={DIM} anchor="start" opacity={s.get(scene.madeLbl)} />
      <KeyCol x={G_BIG.x - 34} g={G_BIG} vals={K0} opacity={kOn} scale={46} />
      <Label x={G_BIG.x - 34} y={G_BIG.y + 22 * D + 36} text="k" size={30} weight={700} color={READ_LIT} opacity={kOn} />
      <VecRow
        g={vPos}
        vals={V0.map((v, j) => lerp(v, V1[j], vNew))}
        color={mix(DIM, FLAG, vNew)}
        opacity={vOn * vOp}
        scale={vPos.c * 2.4}
      />
      <Label x={vPos.x - 12} y={vPos.y + 10} text={vNew > 0.5 ? 'v′' : 'v'} size={30} weight={700} color={mix(DIM, FLAG_LIT, vNew)} anchor="end" opacity={vOn * vOp} />
      <Label x={640} y={240} text="second write, same key" size={28} color={FLAG_LIT} opacity={s.get(scene.secondLbl)} />

      {/* 3/4 — the state-space copy */}
      <Label x={180} y={124} text="state-space" size={32} weight={700} color={STATE_LIT} opacity={s.get(scene.ssLbl)} />
      <Label x={60} y={76} text="add on top, let decay clean up" size={22} color={SOFT} anchor="start" opacity={s.get(scene.addLbl)} />
      <VecRow g={{ x: G_LEFT.x, y: 440, c: G_LEFT.c }} vals={answerA} color={READ} opacity={readA} ticks={V1} />
      <Label x={G_LEFT.x + 250} y={448} text="read k" size={22} color={READ_LIT} anchor="start" opacity={readA} />
      <Label x={60} y={500} text="both facts, smeared together" size={24} color={TROUBLE} anchor="start" opacity={s.get(scene.smear)} />

      {/* cosine panel */}
      <Label x={640} y={176} text="cosine with new value" size={24} color={FLAG_LIT} opacity={heads} />
      <Label x={640} y={326} text="cosine with old value" size={24} color={DIM} opacity={heads} />
      <Label x={640} y={462} text="cosine: 1 = same, 0 = unrelated" size={22} color={DIM} opacity={s.get(scene.cosNote)} />
      <Label x={COL_L} y={256} text={fmt(ACC_NEW)} size={72} weight={800} color={SOFT} opacity={nA} />
      <CosBar x={COL_L} y={272} v={ACC_NEW} opacity={nA} color={READ} />
      <Label x={COL_L} y={406} text={fmt(ACC_OLD)} size={72} weight={800} color={SOFT} opacity={oA} />
      <CosBar x={COL_L} y={422} v={ACC_OLD} opacity={oA} color={READ} />
      <Label x={COL_R} y={256} text={fmt(DEL_NEW)} size={72} weight={800} color={RIGHT} opacity={nB} />
      <CosBar x={COL_R} y={272} v={DEL_NEW} opacity={nB} color={RIGHT} />
      <Label x={COL_R} y={406} text={fmt(DEL_OLD)} size={72} weight={800} color={SOFT} opacity={oB} />
      <CosBar x={COL_R} y={422} v={DEL_OLD} opacity={oB} color={READ} />
      <Label x={640} y={500} text="−0.16: the two example values overlap" size={22} color={DIM} opacity={s.get(scene.overlap)} />

      {/* 5/6 — the delta-rule copy */}
      <Label x={1100} y={124} text="delta rule" size={32} weight={700} color={RIGHT} opacity={s.get(scene.delLbl)} />
      <Label x={1220} y={76} text="S ← S − k(kᵀS) + k v′ᵀ" size={24} color={SOFT} anchor="end" family={mono} opacity={s.get(scene.formula)} />
      <VecRow g={{ x: G_RIGHT.x, y: 440, c: G_RIGHT.c }} vals={answerB} color={mix(READ, TROUBLE, subtract)} opacity={Math.max(readB, readB2)} ticks={readB2 > 0 ? V1 : undefined} />
      <Label x={G_RIGHT.x - 12} y={448} text={subtract > 0.5 ? 'subtract' : 'read k'} size={22} color={subtract > 0.5 ? TROUBLE : READ_LIT} anchor="end" opacity={Math.max(readB, readB2)} />
      <VecRow g={vB} vals={V1} color={FLAG} opacity={vBop} />
      <Label x={1220} y={500} text="erase first, then write" size={24} color={RIGHT} anchor="end" opacity={s.get(scene.eraseLbl)} />
      <Label x={1220} y={500} text="the stale fact is gone" size={24} color={RIGHT} anchor="end" opacity={s.get(scene.gone)} />

      {/* 7 — the map */}
      {miniList(125, 110, 176, mapN, 8, mapList, 'm')}
      <Label x={213} y={350} text="attention" size={32} weight={700} color={CACHE_LIT} opacity={s.get(scene.m1)} />
      <Label x={213} y={392} text="forgets nothing" size={28} color={SOFT} opacity={s.get(scene.m1v)} />
      <Label x={213} y={428} text="pays in memory" size={22} color={DIM} opacity={s.get(scene.m1s)} />
      <Label x={640} y={350} text="state-space" size={32} weight={700} color={STATE_LIT} opacity={s.get(scene.m2)} />
      <Label x={640} y={392} text="forgets by time" size={28} color={SOFT} opacity={m2v} />
      <Label x={640} y={428} text="gates decide what survives" size={22} color={DIM} opacity={s.get(scene.m2s)} />
      <Label x={1067} y={350} text="delta rule" size={32} weight={700} color={RIGHT} opacity={s.get(scene.m3)} />
      <Label x={1067} y={392} text="forgets by content" size={28} color={SOFT} opacity={m3v} />
      <Label x={1067} y={428} text="replaces what changed" size={22} color={DIM} opacity={s.get(scene.m3s)} />
      {m2v > 0.001 && icons <= 0 && colMode <= 0 && (
        <g opacity={m2v * (1 - colMode)} transform={`translate(${G_COL2.x + 176 + 34},${G_COL2.y + 20})`}>
          <circle r={20} fill="none" stroke={STATE_LIT} strokeWidth={3} />
          <line x1={0} y1={0} x2={13 * Math.sin(life * 2)} y2={-13 * Math.cos(life * 2)} stroke={STATE_LIT} strokeWidth={3} strokeLinecap="round" />
          <line x1={0} y1={0} x2={0} y2={-8} stroke={STATE_LIT} strokeWidth={3} strokeLinecap="round" />
        </g>
      )}
      {m3v > 0.001 && icons <= 0 && colMode <= 0 && (() => {
        const row = Math.floor(life * 2.5) % D;
        const px = G_COL3.x + ((life * 2.5) % 1) * 176;
        const py = G_COL3.y + row * 11 + 5;
        return (
          <g opacity={m3v}>
            <rect x={G_COL3.x - 2} y={G_COL3.y + row * 11 - 1} width={180} height={12} rx={2} fill="none" stroke={RIGHT} strokeWidth={2} />
            <g transform={`translate(${px},${py}) rotate(-40)`}>
              <rect x={0} y={-5} width={34} height={10} rx={2} fill={RIGHT} />
              <path d="M0,-5 L-10,0 L0,5 Z" fill={SOFT} />
            </g>
          </g>
        );
      })()}

      {/* 8 — collisions */}
      <Label x={GR.x0} y={96} text="keys can collide" size={40} weight={700} color={TROUBLE} anchor="start" opacity={s.get(scene.collide)} />
      {graphOp > 0.001 && (
        <g opacity={graphOp}>
          <line x1={GR.x0} x2={GR.x1} y1={GR.yZero} y2={GR.yZero} stroke={DIM} strokeWidth={2} />
          <line x1={GR.x0} x2={GR.x0} y1={GR.yTop - 6} y2={GR.yZero} stroke={DIM} strokeWidth={2} />
          <Label x={GR.x0 - 10} y={GR.yTop + 8} text="1.0" size={22} color={DIM} anchor="end" />
          <Label x={GR.x0 - 10} y={GR.yZero + 8} text="0" size={22} color={DIM} anchor="end" />
          <Label x={GR.x0 + 12} y={GR.yTop - 14} text="average recall (cosine)" size={22} color={READ_LIT} anchor="start" />
          <Label x={GR.x1} y={GR.yZero + 62} text="pairs written (random example keys)" size={22} color={DIM} anchor="end" />
          <line x1={gx(16)} x2={gx(16)} y1={GR.yTop} y2={GR.yZero} stroke={FLAG} strokeWidth={2} strokeDasharray="6 6" opacity={s.get(scene.sepLbl)} />
          <Label x={gx(16) + 8} y={GR.yTop + 20} text="16" size={24} weight={700} color={FLAG_LIT} anchor="start" opacity={s.get(scene.sepLbl)} />
          <path d={linePath(gPts)} fill="none" stroke={mix(READ_LIT, TROUBLE, clamp01((1 - recall) / 0.45))} strokeWidth={4} strokeLinejoin="round" />
          {pairs >= 1 && (
            <g>
              <circle cx={gx(pairs)} cy={gy(recall)} r={7} fill={SOFT} />
              <Label x={gx(pairs) + (pairs > 26 ? -14 : 14)} y={gy(recall) + (recall > 0.85 ? 46 : -16)} text={recall.toFixed(2)} size={40} weight={800} color={SOFT} anchor={pairs > 26 ? 'end' : 'start'} />
              <Label x={gx(pairs)} y={GR.yZero + 30} text={`${Math.floor(pairs)}`} size={22} color={SOFT} />
            </g>
          )}
        </g>
      )}
      <Label x={G_COLL.x + 176} y={500} text="delta-rule state, 16 × 16" size={24} color={STATE_LIT} opacity={s.get(scene.collide)} />
      <Label x={GR.x0} y={440} text="at most 16 exact pairs, with keys at right angles" size={24} color={FLAG_LIT} anchor="start" opacity={s.get(scene.sepLbl)} />
      <Gate x={566} y={226} r={34} value={gateV} label="decay gate" opacity={s.get(scene.gate)} color={RIGHT} />
      <Label x={GR.x0} y={484} text="Gated DeltaNet: a gate to clear old content" size={26} weight={700} color={RIGHT} anchor="start" opacity={s.get(scene.gdnLbl)} />

      {/* 9 — the whole trade */}
      {glow > 0.001 && (
        <rect x={140} y={ROW_Y[2] - 62} width={600} height={104} rx={18} fill={RIGHT} opacity={(0.1 + 0.04 * Math.sin(life * 2.4)) * glow} />
      )}
      {miniList(160, ROW_Y[0] - 40, 100, 8, 10, icons, 'i')}
      <Label x={300} y={ROW_Y[0] - 30} text="attention" size={24} color={CACHE_LIT} anchor="start" opacity={s.get(scene.r1)} />
      <Label x={300} y={ROW_Y[0] + 20} text="exact and expensive" size={44} weight={700} color={SOFT} anchor="start" opacity={s.get(scene.r1)} />
      <Label x={300} y={ROW_Y[1] - 30} text="state-space" size={24} color={STATE_LIT} anchor="start" opacity={s.get(scene.r2)} />
      <Label x={300} y={ROW_Y[1] + 20} text="compressed and steerable" size={44} weight={700} color={SOFT} anchor="start" opacity={s.get(scene.r2)} />
      <Label x={300} y={ROW_Y[2] - 30} text="delta rule" size={24} color={RIGHT} anchor="start" opacity={s.get(scene.r3)} />
      <Label x={300} y={ROW_Y[2] + 20} text="corrected in place" size={44} weight={700} color={SOFT} anchor="start" opacity={s.get(scene.r3)} />
      {next > 0.001 && (
        <g>
          <line x1={760} x2={lerp(760, 1200, next)} y1={ROW_Y[2] + 6} y2={ROW_Y[2] + 6} stroke={RIGHT} strokeWidth={5} strokeLinecap="round" />
          <path d={`M${lerp(760, 1200, next) - 4},${ROW_Y[2] - 10} L${lerp(760, 1200, next) + 18},${ROW_Y[2] + 6} L${lerp(760, 1200, next) - 4},${ROW_Y[2] + 22} Z`} fill={RIGHT} />
          {[0, 1, 2].map((i) => {
            const p = (life * 0.5 + i / 3) % 1;
            return <circle key={i} cx={lerp(780, 1180, p)} cy={ROW_Y[2] + 6} r={4} fill={SOFT} opacity={next * bump(p) * 0.8} />;
          })}
          <Label x={980} y={ROW_Y[2] - 30} text="next: the delta rule" size={36} weight={700} color={RIGHT} opacity={clamp01(next * 2)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

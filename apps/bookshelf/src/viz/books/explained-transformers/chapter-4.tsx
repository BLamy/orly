// Transformers, chapter 4: one token's six bars ride a long road. Layers that replace the state squash it to
// nothing; layers that add a small edit keep it. The road becomes the residual stream, with blocks reading from
// it and writing back, three streams side by side that cross only at attention, and at last one shared page.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import type { ReactElement } from 'react';
import {
  ATTN,
  ATTN_HI,
  Arrow,
  Bars,
  Chip,
  DIM,
  Defs,
  EDIT,
  HALO,
  INK,
  Label,
  Pencil,
  Pool,
  SKY,
  SOFT,
  TROUBLE,
  barX,
  bump,
  clamp01,
  lerp,
  mix,
  norm,
  smooth,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-transformers-4';

// ── the toy numbers ───────────────────────────────────────────────────────
const X0 = [0.9, -0.55, 0.7, -0.8, 0.45, -0.35]; // strength √2.5675 ≈ 1.60
// Replace: y ← tanh(C y), six times, with one fixed small random matrix C (seed 20260716, entries in ±0.4).
const REPLACE: number[][] = [
  X0,
  [-0.1623, -0.5074, -0.2289, 0.0663, 0.4927, 0.4582],
  [-0.3022, 0.0199, -0.0601, 0.1171, 0.1323, -0.1061],
  [-0.013, -0.0002, 0.0687, 0.0567, 0.0928, 0.0707],
  [-0.0464, 0.0038, 0.0096, -0.0251, 0.0234, 0.0174],
  [0.0099, -0.0009, -0.0153, 0.0197, 0.0151, 0.0086],
  [-0.0135, 0.0045, 0.0105, -0.0082, -0.0047, -0.0035],
]; // strengths 1.60, 0.89, 0.37, 0.15, 0.06, 0.03, 0.02
// Add: four made-up edits (each can be written as tanh of a matrix times x). Strength 1.60 → 2.00 → 2.22 → 2.33 → 2.40.
const EDITS: number[][] = [
  [0.2, -0.1, 0.3, -0.2, 0.1, 0.1],
  [0.1, -0.15, -0.1, -0.15, 0.2, -0.15],
  [0.1, 0.1, 0.15, -0.05, -0.1, -0.15],
  [-0.05, -0.05, 0.1, -0.05, 0.1, 0.1],
];
const X1 = X0.map((v, i) => v + EDITS[0][i]); // [1.1, -0.65, 1.0, -1.0, 0.55, -0.25]
// the two neighbours ("the" above, "sat" below): their own made-up starts and edits
const NB_X0 = [
  [-0.6, 0.8, -0.4, 0.55, -0.75, 0.5],
  [0.5, 0.35, -0.85, -0.3, 0.7, -0.6],
];
const NB_E: number[][][] = [
  [[-0.18, -0.16, 0.17, 0.07, 0.01, -0.03], [-0.01, -0.09, 0.02, 0.08, -0.09, -0.12], [0.1, 0.01, -0.11, -0.05, -0.07, 0.01], [-0.07, 0.17, -0.09, 0.14, -0.11, -0.13]],
  [[-0.12, -0.08, 0.02, 0.09, -0.15, 0.15], [0.02, 0.04, 0.06, 0.17, 0.04, 0.15], [0.12, -0.17, -0.12, -0.05, -0.03, -0.17], [-0.15, 0.1, -0.05, -0.03, -0.01, 0.16]],
];
const EDIT_C = ['#86e37e', '#3fb062', '#c2f29c', '#2e9a74'];
const GRAY_TOP = '#b9b3a6';

const fmt = (v: number): string => {
  let s = Math.abs(v).toFixed(2);
  if (s.endsWith('0')) s = s.slice(0, -1);
  return (v < 0 ? '−' : '') + s;
};

// ── the highway world ─────────────────────────────────────────────────────
const ROAD_Y = [-260, 0, 260];
const ROAD_WORDS = ['the', 'cat', 'sat'];
const HALF = 52;
const UNIT = 40;
const PITCH = 16;
const BW = 11;
const BX = [420, 760, 1100, 1440];
const IS_ATT = [false, true, false, true];
const BLOCK_NAME = ['feed forward', 'attention', 'feed forward', 'attention'];
const BOX_W = 130;
const boxTop = (r: number) => ROAD_Y[r] - 167;
const boxBot = (r: number) => ROAD_Y[r] - 97;
const boxMid = (r: number) => ROAD_Y[r] - 132;
const ROAD_X0 = -400;
const ROAD_X1 = 2300;
interface Cam {
  cx: number;
  cy: number;
  k: number;
}
const OV0: Cam = { cx: 250, cy: -40, k: 1.7 };
const OV1: Cam = { cx: 790, cy: -60, k: 0.8 };
const C6: Cam = { cx: 500, cy: -30, k: 1.9 };
const C7: Cam = { cx: 700, cy: -70, k: 0.66 };
const C8: Cam = { cx: 1040, cy: -70, k: 0.66 };
const C9: Cam = { cx: 880, cy: -70, k: 0.62 };
const C10: Cam = { cx: 800, cy: -70, k: 0.56 };
const project = (c: Cam, x: number, y: number): [number, number] => [(x - c.cx) * c.k + 640, (y - c.cy) * c.k + 360];

// screen-space geometry of a bar row
interface Geo {
  x: number;
  y: number;
  unit: number;
  pitch: number;
  bw: number;
}
const G_L0: Geo = { x: -120, y: 360, unit: 55, pitch: 22, bw: 14 };
const G_L1: Geo = { x: 500, y: 330, unit: 150, pitch: 92, bw: 58 };
const G_L2: Geo = { x: 720, y: 330, unit: 120, pitch: 62, bw: 40 };
const G_L3: Geo = { x: 380, y: 330, unit: 130, pitch: 80, bw: 50 };
const G_L4: Geo = { x: 850, y: 300, unit: 100, pitch: 64, bw: 40 };
const G_BIG: Geo = { x: 640, y: 340, unit: 125, pitch: 80, bw: 50 };
const carGeo = (c: Cam, wx: number, ry: number): Geo => {
  const [x, y] = project(c, wx, ry);
  return { x, y, unit: UNIT * c.k, pitch: PITCH * c.k, bw: BW * c.k };
};
const G_CAR0 = carGeo(OV0, 120, 0);
const lerpGeo = (a: Geo, b: Geo, u: number): Geo => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  unit: lerp(a.unit, b.unit, u),
  pitch: lerp(a.pitch, b.pitch, u),
  bw: lerp(a.bw, b.bw, u),
});

// the gauge: strength 0..2.5 on a vertical track
const GAUGE_BOT = 470;
const GAUGE_PX = 120;

// line 11–12: the shared page
const STRIP_Y0 = 325;
const STRIP_Y1 = 440;
const STRIP_X0 = 70;
const STRIP_X1 = 1210;
const ED_X = [250, 510, 770, 1030];
const ED_Y = 190;
const NOTE_Y = [343, 362, 381, 400];
const ORIG_Y = 421;

// ── timeline ──────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: a corridor of 48 layers, a chip riding in, a question
  const cor = tl.channel('cor', 0);
  const slabs = tl.channel('slabs', 0);
  const gpt = tl.channel('gpt', 0);
  const chip = tl.channel('chip', 0);
  const qm = tl.channel('qm', 0);
  const qtext = tl.channel('qtext', 0);
  const journey = tl.channel('journey', 0);
  const hb = tl.channel<Geo>('hb', G_L0);
  const hbO = tl.channel('hbO', 1);
  tl.tween(cor, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(slabs, 1, { at: voice.on(0, 'dozens') - 0.5, dur: 1.7, ease: ease.linear });
  tl.tween(gpt, 1, { at: voice.on(0, 'layers'), dur: 0.6, ease: ease.enter });
  tl.tween(chip, 1, { at: voice.on(0, 'So') - 0.4, dur: 1.3, ease: ease.move });
  tl.tween(hb, { ...G_L0, x: 125 }, { at: voice.on(0, 'So') - 0.4, dur: 1.3, ease: ease.move });
  tl.tween(qm, 1, { at: voice.on(0, 'how') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(qtext, 1, { at: voice.on(0, 'how') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(journey, 1, { at: voice.on(0, 'journey'), dur: 2.4, ease: ease.linear });
  tl.tween(hb, { ...G_L0, x: 170 }, { at: voice.on(0, 'journey'), dur: 2.2, ease: ease.move });

  // line 1: close on six bars; replace them six times
  const gauge = tl.channel('gauge', 0);
  const gaugeX = tl.channel('gaugeX', 1040);
  const repTag = tl.channel('repTag', 0);
  const rp = tl.channel('rp', 0);
  const strLbl = tl.channel('strLbl', 0);
  for (const ch of [cor, qm, qtext, gpt]) tl.tween(ch, 0, { at: voice.end(0) + 0.05, dur: 0.8, ease: ease.move });
  tl.tween(chip, 0, { at: voice.end(0) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(hb, G_L1, { at: voice.end(0) + 0.15, dur: 1.3, ease: ease.move });
  tl.tween(gauge, 1, { at: voice.on(1, 'Watch'), dur: 0.8, ease: ease.enter });
  tl.tween(strLbl, 1, { at: voice.on(1, 'happens'), dur: 0.6, ease: ease.enter });
  tl.tween(repTag, 1, { at: voice.on(1, 'replaces') - 0.3, dur: 0.5, ease: ease.enter });
  const PASS = [voice.on(1, 'replaces'), 13.6, voice.on(1, 'squashing') + 0.3, voice.on(1, 'over') - 0.1, voice.on(1, 'and#2') - 0.4, voice.on(1, 'shrinks')];
  PASS.forEach((at, k) => tl.tween(rp, k + 1, { at, dur: 0.95, ease: ease.linear }));

  // line 2: almost nothing left; the start shown faintly beside it
  const drop = tl.channel('drop', 0);
  const ghost = tl.channel('ghost', 0);
  const nothing = tl.channel('nothing', 0);
  tl.tween(drop, 1, { at: voice.on(2, 'last') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(nothing, 1, { at: voice.on(2, 'nothing'), dur: 0.8, ease: ease.linear });
  tl.tween(hb, G_L2, { at: voice.on(2, 'Real') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(ghost, 1, { at: voice.on(2, 'Real') + 0.2, dur: 1.0, ease: ease.enter });

  // line 3: the plus sign
  const vals = tl.channel<number[]>('vals', REPLACE[6]);
  const grayU = tl.channel('grayU', 0);
  const plus = tl.channel('plus', 0);
  const editRow = tl.channel('editRow', 0);
  const keep = tl.channel('keep', 0);
  const fly = tl.channel('fly', 0);
  const xe = tl.channel('xe', 0);
  const amend = tl.channel('amend', 0);
  const fix = voice.on(3, 'fix');
  for (const ch of [ghost, drop, gauge, repTag, strLbl]) tl.tween(ch, 0, { at: fix - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(vals, X0, { at: fix, dur: 1.0, ease: ease.move });
  tl.tween(grayU, 1, { at: fix, dur: 1.0, ease: ease.move });
  tl.tween(hb, G_L3, { at: fix, dur: 1.0, ease: ease.move });
  tl.tween(plus, 1, { at: voice.on(3, 'plus') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(editRow, 1, { at: voice.on(3, 'plus') + 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(keep, 1, { at: voice.on(3, 'keeps'), dur: 1.2, ease: ease.linear });
  tl.tween(fly, 1, { at: voice.on(3, 'adds'), dur: 1.3, ease: ease.move });
  tl.tween(plus, 0, { at: voice.on(3, 'adds') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(xe, 1, { at: voice.on(3, 'adds') + 0.9, dur: 0.6, ease: ease.enter });
  tl.tween(amend, 1, { at: voice.on(3, 'never') - 0.1, dur: 0.6, ease: ease.enter });

  // line 4: replace and add, side by side, same start
  const addN = tl.channel('addN', 1);
  const editO = tl.channel('editO', 1);
  const panel = tl.channel('panel', 0);
  const rp2 = tl.channel('rp2', 0);
  const titleR = tl.channel('titleR', 0);
  const titleA = tl.channel('titleA', 0);
  const startLbl = tl.channel('startLbl', 0);
  const under = tl.channel('under', 0);
  const l4 = voice.at(4);
  for (const ch of [xe, amend]) tl.tween(ch, 0, { at: l4 - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(hb, G_L4, { at: l4 - 0.6, dur: 0.9, ease: ease.move });
  tl.tween(addN, 0, { at: l4 - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(panel, 1, { at: l4 - 0.4, dur: 0.7, ease: ease.enter });
  tl.tween(titleR, 1, { at: voice.on(4, 'Same'), dur: 0.5, ease: ease.enter });
  tl.tween(startLbl, 1, { at: voice.on(4, 'Same') + 0.3, dur: 0.6, ease: ease.enter });
  for (let k = 0; k < 6; k++) tl.tween(rp2, k + 1, { at: voice.on(4, 'squashing') + k * 0.42, dur: 0.4, ease: ease.linear });
  for (let k = 0; k < 4; k++) tl.tween(addN, k + 1, { at: voice.on(4, 'squashing') + k * 0.63, dur: 0.55, ease: ease.move });
  tl.tween(titleA, 1, { at: voice.on(4, 'strength'), dur: 0.5, ease: ease.enter });
  tl.tween(under, 1, { at: voice.on(4, 'original'), dur: 0.7, ease: ease.enter });

  // line 5: the highway
  const hw = tl.channel('hw', 0);
  const cam = tl.channel<Cam>('cam', OV0);
  const road = tl.channel('road', 0);
  const rsName = tl.channel('rsName', 0);
  const rsDef = tl.channel('rsDef', 0);
  const lanes = tl.channel('lanes', 0);
  const carO = tl.channel('carO', 0);
  const carX = tl.channel('carX', 120);
  const carHi = tl.channel('carHi', 0);
  const blocks = tl.channel('blocks', 0);
  const l5 = voice.at(5);
  for (const ch of [panel, titleR, titleA, startLbl, under]) tl.tween(ch, 0, { at: l5 - 0.8, dur: 0.6, ease: ease.move });
  tl.tween(editO, 0, { at: l5 - 0.8, dur: 0.7, ease: ease.move });
  tl.tween(hb, G_CAR0, { at: l5 - 0.7, dur: 1.4, ease: ease.move });
  tl.tween(hw, 1, { at: l5 - 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(road, 1, { at: l5 - 0.5, dur: 1.6, ease: ease.draw });
  tl.set(carO, 1, l5 + 0.75);
  tl.set(hbO, 0, l5 + 0.75);
  tl.tween(rsName, 1, { at: voice.on(5, 'residual') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(rsDef, 1, { at: voice.on(5, 'stream') + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(lanes, 1, { at: voice.on(5, 'highway') - 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(carHi, 1, { at: voice.on(5, 'one') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cam, OV1, { at: voice.on(5, 'flowing') - 0.2, dur: 1.6, ease: ease.move });
  tl.tween(carX, 250, { at: voice.on(5, 'flowing'), dur: 1.6, ease: ease.move });
  tl.tween(blocks, 1, { at: voice.on(5, 'every') - 0.3, dur: 1.1, ease: ease.linear });

  // per-block read, compute, drop
  const readB = BX.map((_, b) => tl.channel(`read${b}`, 0));
  const compB = BX.map((_, b) => tl.channel(`comp${b}`, 0));
  const dropB = BX.map((_, b) => tl.channel(`drop${b}`, 0));
  const penB = BX.map((_, b) => tl.channel(`pen${b}`, 0));
  const glowB = BX.map((_, b) => tl.channel(`glowB${b}`, 0));
  const attIn = BX.map((_, b) => tl.channel(`attIn${b}`, 0));
  const carN = tl.channel('carN', 0);
  const nbN = tl.channel('nbN', 0);
  const editBlock = (b: number, read: number, comp: number, add: number, nbToo: boolean) => {
    tl.tween(readB[b], 1, { at: read - 0.1, dur: 0.6, ease: ease.draw });
    tl.tween(compB[b], 1, { at: comp - 0.1, dur: 0.7, ease: ease.enter });
    tl.tween(dropB[b], 1, { at: add - 0.1, dur: 0.8, ease: ease.move });
    tl.set(carN, b + 1, add + 0.7);
    if (nbToo) tl.set(nbN, b + 1, add + 0.7);
    tl.tween(readB[b], 0, { at: add + 0.9, dur: 0.6, ease: ease.move });
  };

  // line 6: the first block, an editor
  const rca = tl.channel('rca', 0);
  const rcaW = tl.channel('rcaW', 0);
  const nums = tl.channel('nums', 0);
  const l6 = voice.at(6);
  tl.tween(rsName, 0, { at: l6 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(rsDef, 0, { at: l6 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(carHi, 0, { at: l6, dur: 0.6, ease: ease.move });
  tl.tween(cam, C6, { at: l6 - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(carX, BX[0], { at: l6 - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(penB[0], 1, { at: voice.on(6, 'editor') - 0.2, dur: 0.5, ease: ease.pop });
  tl.tween(rca, 1, { at: voice.on(6, 'reads') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(rcaW, 1, { at: voice.on(6, 'reads'), dur: 0.3, ease: ease.enter });
  tl.tween(rcaW, 2, { at: voice.on(6, 'computes'), dur: 0.3, ease: ease.enter });
  tl.tween(rcaW, 3, { at: voice.on(6, 'adds'), dur: 0.3, ease: ease.enter });
  editBlock(0, voice.on(6, 'reads'), voice.on(6, 'computes'), voice.on(6, 'adds'), false);
  tl.tween(nums, 1, { at: voice.on(6, 'Watch') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(nums, 2, { at: voice.on(6, 'literally'), dur: 0.6, ease: ease.enter });

  // line 7: attention looks at the neighbours
  const nb = tl.channel('nb', 0);
  const ffName = tl.channel('ffName', 1);
  tl.tween(ffName, 0, { at: voice.at(7) - 0.6, dur: 0.4, ease: ease.move });
  tl.tween(ffName, 1, { at: voice.on(8, 'Feed') - 0.1, dur: 0.5, ease: ease.enter });
  const attLbl = tl.channel('attLbl', 0);
  const tiles = tl.channel('tiles', 0);
  const l7 = voice.at(7);
  for (const ch of [rca, nums, penB[0]]) tl.tween(ch, 0, { at: l7 - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(rcaW, 0, { at: l7 - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(cam, C7, { at: l7 - 0.4, dur: 1.6, ease: ease.move });
  tl.tween(carX, BX[1], { at: l7 - 0.4, dur: 1.6, ease: ease.move });
  tl.tween(nb, 1, { at: l7 - 0.3, dur: 1.2, ease: ease.enter });
  tl.set(nbN, 1, l7 - 0.3);
  tl.tween(glowB[1], 1, { at: voice.on(7, 'Attention') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(penB[1], 1, { at: voice.on(7, 'editors'), dur: 0.5, ease: ease.pop });
  tl.tween(attLbl, 1, { at: voice.on(7, 'look') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(attIn[1], 1, { at: voice.on(7, 'pull') - 0.2, dur: 0.8, ease: ease.draw });
  tl.tween(tiles, 1, { at: voice.on(7, 'information'), dur: 2.0, ease: ease.linear });
  editBlock(1, voice.on(7, 'pull') - 0.1, voice.on(7, 'streams'), voice.on(7, 'writing'), true);

  // line 8: feed forward looks at nothing but its own token
  const ffLbl = tl.channel('ffLbl', 0);
  const ffNo = tl.channel('ffNo', 0);
  const l8 = voice.at(8);
  tl.tween(attLbl, 0, { at: l8 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(glowB[1], 0, { at: l8 - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(attIn[1], 0, { at: l8 - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(penB[1], 0, { at: l8 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(cam, C8, { at: l8 - 0.3, dur: 1.5, ease: ease.move });
  tl.tween(carX, BX[2], { at: l8 - 0.3, dur: 1.5, ease: ease.move });
  tl.tween(penB[2], 1, { at: voice.on(8, 'blocks'), dur: 0.5, ease: ease.pop });
  tl.tween(ffLbl, 1, { at: voice.on(8, 'edit') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(ffNo, 1, { at: voice.on(8, 'No') - 0.2, dur: 0.8, ease: ease.draw });
  editBlock(2, voice.on(8, 'computation'), voice.on(8, 'own'), voice.on(8, 'added'), true);

  // line 9: block after block; the sum at the end
  const pulse = tl.channel('pulse', 0);
  const bigU = tl.channel('bigU', 0);
  const sumLbl = tl.channel('sumLbl', 0);
  const l9 = voice.at(9);
  tl.tween(ffLbl, 0, { at: l9 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(ffNo, 0, { at: l9 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(penB[2], 0, { at: l9 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(cam, C9, { at: l9 - 0.2, dur: 1.8, ease: ease.move });
  tl.tween(carX, BX[3], { at: l9, dur: 2.0, ease: ease.move });
  tl.tween(pulse, 4, { at: l9 - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(rca, 1, { at: voice.on(9, 'same') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(penB[3], 1, { at: voice.on(9, 'story'), dur: 0.5, ease: ease.pop });
  tl.tween(rcaW, 1, { at: voice.on(9, 'read'), dur: 0.3, ease: ease.enter });
  tl.tween(rcaW, 2, { at: voice.on(9, 'compute'), dur: 0.3, ease: ease.enter });
  tl.tween(rcaW, 3, { at: voice.on(9, 'add'), dur: 0.3, ease: ease.enter });
  tl.tween(attIn[3], 1, { at: voice.on(9, 'read') - 0.1, dur: 0.7, ease: ease.draw });
  editBlock(3, voice.on(9, 'read'), voice.on(9, 'compute'), voice.on(9, 'add'), true);
  tl.tween(rca, 0, { at: voice.on(9, 'vector') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(rcaW, 0, { at: voice.on(9, 'vector') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(carX, 1640, { at: voice.on(9, 'vector'), dur: 1.4, ease: ease.move });
  tl.tween(bigU, 1, { at: voice.on(9, 'end') - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(sumLbl, 1, { at: voice.on(9, 'sum') - 0.1, dur: 0.6, ease: ease.enter });
  const layerHi = tl.channel('layerHi', 0);
  tl.tween(layerHi, 1, { at: voice.on(9, 'input') - 0.1, dur: 0.4, ease: ease.linear });
  tl.tween(layerHi, 5, { at: voice.on(9, 'every') - 0.1, dur: 1.3, ease: ease.linear });

  // line 10: three streams, crossing only at attention
  const oneLbl = tl.channel('oneLbl', 0);
  const talkLbl = tl.channel('talkLbl', 0);
  const attAll = BX.map((_, b) => tl.channel(`attAll${b}`, 0));
  const talk = tl.channel('talk', 0);
  const l10 = voice.at(10);
  tl.tween(sumLbl, 0, { at: l10 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(layerHi, 0, { at: l10 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(bigU, 0, { at: l10 - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(cam, C10, { at: l10, dur: 1.4, ease: ease.move });
  tl.tween(penB[3], 0, { at: l10, dur: 0.5, ease: ease.move });
  for (const b of [1, 3]) tl.tween(attIn[b], 0, { at: l10, dur: 0.5, ease: ease.move });
  tl.tween(carO, 0, { at: voice.on(10, 'highway') - 0.2, dur: 0.4, ease: ease.move });
  const restart = voice.on(10, 'highway') + 0.25;
  tl.set(carX, 80, restart);
  tl.set(carN, 0, restart);
  tl.set(nbN, 0, restart);
  tl.tween(carO, 1, { at: restart + 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(oneLbl, 1, { at: voice.on(10, 'Every') - 0.1, dur: 0.5, ease: ease.enter });
  const go = voice.on(10, 'Every') + 0.1;
  const goDur = 6.0;
  const xEnd = 1600;
  tl.tween(carX, xEnd, { at: go, dur: goDur, ease: ease.linear });
  BX.forEach((x, b) => {
    const tb = go + ((x - 80) / (xEnd - 80)) * goDur;
    tl.tween(carN, b + 1, { at: tb - 0.1, dur: 0.35, ease: ease.move });
    tl.tween(nbN, b + 1, { at: tb - 0.1, dur: 0.35, ease: ease.move });
    if (IS_ATT[b]) tl.tween(attAll[b], 1, { at: tb - 0.5, dur: 0.6, ease: ease.draw });
  });
  tl.tween(talkLbl, 1, { at: voice.on(10, 'attention') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(talk, 1, { at: voice.on(10, 'exchange') - 0.2, dur: 0.6, ease: ease.linear });

  // line 11: the roads fade to one quiet strip; editors write on it
  const strip = tl.channel('strip', 0);
  const mangle = tl.channel('mangle', 0);
  const strike = tl.channel('strike', 0);
  const eds = tl.channel('eds', 0);
  const write = tl.channel('write', 0);
  const pageLbl = tl.channel('pageLbl', 0);
  const l11 = voice.at(11);
  for (const ch of [oneLbl, talkLbl]) tl.tween(ch, 0, { at: l11 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(hw, 0, { at: l11 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(strip, 1, { at: l11, dur: 1.4, ease: ease.draw });
  tl.tween(mangle, 1, { at: voice.on(11, 'pipeline') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(mangle, 2, { at: voice.on(11, 'mangles'), dur: 1.4, ease: ease.linear });
  tl.tween(strike, 1, { at: voice.on(11, 'beyond'), dur: 0.5, ease: ease.draw });
  tl.tween(mangle, 3, { at: voice.on(11, 'stack') - 0.7, dur: 0.5, ease: ease.move });
  tl.tween(eds, 1, { at: voice.on(11, 'stack') - 0.2, dur: 1.0, ease: ease.linear });
  tl.tween(write, 1, { at: voice.on(11, 'writing') - 0.2, dur: 2.0, ease: ease.linear });
  tl.tween(pageLbl, 1, { at: voice.on(11, 'shared') - 0.2, dur: 0.6, ease: ease.enter });

  // line 12: read from the stream, write back; the channel
  const reads = tl.channel('reads', 0);
  const writes = tl.channel('writes', 0);
  const bracket = tl.channel('bracket', 0);
  tl.tween(pageLbl, 0, { at: voice.at(12) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(reads, 1, { at: voice.on(12, 'reads') - 0.2, dur: 1.2, ease: ease.linear });
  tl.tween(writes, 1, { at: voice.on(12, 'writes') - 0.2, dur: 1.2, ease: ease.linear });
  tl.tween(bracket, 1, { at: voice.on(12, 'residual') - 0.1, dur: 0.8, ease: ease.draw });

  return {
    tl, life, cor, slabs, gpt, chip, qm, qtext, journey, hb, hbO, gauge, gaugeX, repTag, rp, strLbl, drop, ghost, nothing,
    vals, grayU, plus, editRow, keep, fly, xe, amend, addN, editO, panel, rp2, titleR, titleA, startLbl, under,
    hw, cam, road, rsName, rsDef, lanes, carO, carX, carHi, blocks, readB, compB, dropB, penB, glowB, attIn, carN, nbN,
    rca, rcaW, nums, nb, ffName, attLbl, tiles, ffLbl, ffNo, pulse, bigU, sumLbl, layerHi, oneLbl, talkLbl, attAll, talk,
    strip, mangle, strike, eds, write, pageLbl, reads, writes, bracket,
  };
}
const scene = buildScene();

// ── pieces ────────────────────────────────────────────────────────────────
/** Values of the replace toy part-way through pass k (a slab sweeps left to right; each bar flips as it passes). */
function replaceAt(rp: number, x0: number, x1: number, gx: (i: number) => number): { v: number[]; old: number[]; flip: number[]; slab: number; u: number } {
  const k = Math.min(5, Math.floor(rp));
  const u = rp >= 6 ? 1 : rp - k;
  const from = REPLACE[k];
  const to = REPLACE[k + 1];
  const slab = lerp(x0, x1, u);
  const flip = from.map((_, i) => smooth(clamp01((slab - gx(i)) / 60 + 0.5)));
  return { v: from.map((a, i) => lerp(a, to[i], flip[i])), old: from, flip, slab, u };
}

/** Gray (or signed) base bars with green edit layers stacked on top. An edit that points back toward zero
 *  is drawn as a darkened cut with a dashed green outline, so the cap always sits at the true sum. */
function StackRow({
  g,
  base,
  edits,
  n = 0,
  editO = 1,
  grayU = 1,
  opacity = 1,
  outline = 0,
  hi = -1,
}: {
  g: Geo;
  base: readonly number[];
  edits: readonly (readonly number[])[];
  n?: number;
  editO?: number;
  grayU?: number;
  opacity?: number;
  outline?: number;
  hi?: number;
}) {
  if (opacity <= 0.01) return null;
  const { x, y, unit, pitch, bw } = g;
  const nb = base.length;
  const els: ReactElement[] = [];
  base.forEach((b, i) => {
    const bx = barX(x, nb, pitch, i) - bw / 2;
    const span = (v0: number, v1: number) => {
      const ya = y - v0 * unit;
      const yb = y - v1 * unit;
      return { top: Math.min(ya, yb), h: Math.abs(ya - yb) };
    };
    const r0 = span(0, b);
    const rx = Math.min(3, bw / 4, r0.h / 2);
    if (r0.h > 0.4) {
      if (grayU < 0.99) els.push(<rect key={`s${i}`} x={bx} y={r0.top} width={bw} height={r0.h} rx={rx} fill={`url(#${ID}-${b >= 0 ? 'pos' : 'neg'})`} opacity={1 - grayU} />);
      if (grayU > 0.01) els.push(<rect key={`g${i}`} x={bx} y={r0.top} width={bw} height={r0.h} rx={rx} fill={`url(#${ID}-gray)`} opacity={grayU * (hi === 0 ? 1 : hi > 0 ? 0.55 : 1)} />);
      els.push(<rect key={`h${i}`} x={bx} y={b >= 0 ? r0.top : r0.top + r0.h - 2} width={bw} height={Math.min(2, r0.h)} fill="#fff" opacity={0.4} />);
    }
    let cum = b;
    edits.forEach((e, k) => {
      const gk = clamp01(n - k);
      if (gk <= 0.001 || editO <= 0.01) return;
      const d = e[i] * gk;
      const r = span(cum, cum + d);
      const outward = Math.abs(cum + d) > Math.abs(cum);
      const lit = hi < 0 ? 1 : hi === k + 1 ? 1 : 0.45;
      if (r.h > 0.3) {
        if (outward) {
          els.push(<rect key={`e${i}-${k}`} x={bx} y={r.top} width={bw} height={r.h} fill={EDIT_C[k]} opacity={editO * lit} />);
        } else {
          els.push(
            <rect key={`c${i}-${k}`} x={bx + 1} y={r.top} width={bw - 2} height={r.h} fill={HALO} fillOpacity={0.7 * editO} stroke={EDIT_C[k]} strokeWidth={Math.max(1.2, bw * 0.08)} strokeDasharray={`${Math.max(2, bw * 0.15)} ${Math.max(2, bw * 0.12)}`} opacity={editO * lit} />,
          );
        }
      }
      cum += d;
    });
    if (n > 0.01 && editO > 0.01) {
      const yc = y - cum * unit;
      els.push(<line key={`cap${i}`} x1={bx - 1} x2={bx + bw + 1} y1={yc} y2={yc} stroke={INK} strokeWidth={Math.max(1.2, bw * 0.06)} opacity={0.85 * editO} />);
    }
    if (outline > 0.01 && r0.h > 0.4) {
      els.push(<rect key={`o${i}`} x={bx - 3} y={r0.top - (b >= 0 ? 3 : 0)} width={bw + 6} height={r0.h + 3} rx={4} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="6 4" opacity={outline} />);
    }
  });
  const x0 = barX(x, nb, pitch, 0) - pitch * 0.5;
  const x1 = barX(x, nb, pitch, nb - 1) + pitch * 0.5;
  return (
    <g opacity={opacity}>
      <line x1={x0} x2={x1} y1={y} y2={y} stroke={INK} strokeOpacity={0.55} strokeWidth={Math.max(1, unit / 70)} strokeLinecap="round" />
      {els}
    </g>
  );
}

/** Dashed outlines of a bar row: what used to be there. */
function GhostRow({ g, values, opacity, color = INK }: { g: Geo; values: readonly number[]; opacity: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {values.map((v, i) => {
        const h = Math.abs(v * g.unit);
        if (h < 1) return null;
        return <rect key={i} x={barX(g.x, values.length, g.pitch, i) - g.bw / 2} y={v >= 0 ? g.y - h : g.y} width={g.bw} height={h} rx={3} fill="none" stroke={color} strokeWidth={2} strokeDasharray="7 5" />;
      })}
    </g>
  );
}

function Gauge({ x, value, opacity, start = true }: { x: number; value: number; opacity: number; start?: boolean }) {
  if (opacity <= 0.01) return null;
  const top = GAUGE_BOT - 2.5 * GAUGE_PX;
  const h = Math.min(2.5, value) * GAUGE_PX;
  const ys = GAUGE_BOT - 1.6 * GAUGE_PX;
  return (
    <g opacity={opacity}>
      <rect x={x - 16} y={top} width={32} height={GAUGE_BOT - top} rx={16} fill="#1b2130" stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} />
      {h > 0.5 && <rect x={x - 11} y={GAUGE_BOT - 5 - Math.max(0, h - 5)} width={22} height={Math.max(h, 1)} rx={11} fill={SKY} opacity={0.9} />}
      {start && (
        <g>
          <line x1={x - 26} x2={x + 26} y1={ys} y2={ys} stroke={INK} strokeWidth={2} strokeDasharray="5 4" opacity={0.7} />
          <Label x={x - 32} y={ys} text="1.6" size={20} color={SOFT} anchor="end" weight={600} />
        </g>
      )}
      <Label x={x} y={top - 42} text={value.toFixed(2)} size={52} color={INK} weight={800} />
    </g>
  );
}

/** A quadratic curve arrow drawn to fraction p, in world units (w is the stroke width). */
function Curve({ x1, y1, cx, cy, x2, y2, color, w, p = 1, opacity = 1, dash, head = true }: { x1: number; y1: number; cx: number; cy: number; x2: number; y2: number; color: string; w: number; p?: number; opacity?: number; dash?: string; head?: boolean }) {
  if (opacity <= 0.01 || p <= 0.001) return null;
  const q = clamp01(p);
  const bx = (t: number) => (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
  const by = (t: number) => (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
  let len = 0;
  for (let k = 1; k <= 16; k++) len += Math.hypot(bx(k / 16) - bx((k - 1) / 16), by(k / 16) - by((k - 1) / 16));
  const hs = w * 3.2;
  const tx = bx(q);
  const ty = by(q);
  const ang = (Math.atan2(ty - by(Math.max(0, q - 0.03)), tx - bx(Math.max(0, q - 0.03))) * 180) / Math.PI;
  const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  const drawn = Math.max(0, len * q - (head ? hs * 0.6 : 0));
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash ?? `${drawn} ${len * 2}`} strokeDashoffset={0} />
      {dash && <path d={d} fill="none" stroke={HALO} strokeWidth={w + 2} strokeDasharray={`0 ${len * q} ${len * 2}`} />}
      {head && q > 0.5 && <path d={`M ${hs * 0.3} 0 L ${-hs} ${-hs * 0.65} L ${-hs} ${hs * 0.65} Z`} fill={color} transform={`translate(${tx} ${ty}) rotate(${ang})`} />}
    </g>
  );
}

/** The point at fraction t along a quadratic curve. */
const qpt = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, t: number): [number, number] => [
  (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2,
  (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2,
];

/** An attention arrow from road `from` into the box of road `to` at block b (world units). */
function attPath(b: number, from: number, to: number): [number, number, number, number, number, number] {
  const x = BX[b];
  const down = ROAD_Y[from] < ROAD_Y[to];
  const sy = down ? ROAD_Y[from] + HALF + 4 : ROAD_Y[from] - HALF - 4;
  const ey = boxMid(to) + (down ? -14 : 14);
  const far = Math.abs(from - to) > 1;
  const sx = x - (down ? 190 : 120) - (far ? 50 : 0);
  return [sx, sy, sx - (down ? 10 : 40) - (far ? 60 : 0), down ? ey : (sy + ey) / 2, x - BOX_W / 2 - 4, ey];
}

/** A handwritten-looking line, as a path, from xa to xb around y. */
function scribble(xa: number, xb: number, y: number, seed: number): string {
  const pts: string[] = [];
  const n = Math.max(2, Math.round((xb - xa) / 6));
  for (let k = 0; k <= n; k++) {
    const x = lerp(xa, xb, k / n);
    const yy = y + Math.sin(x * 0.09 + seed) * 3.2 + Math.sin(x * 0.23 + seed * 2.1) * 2.2 + Math.sin(x * 0.031 + seed * 0.7) * 1.5;
    pts.push(`${k === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${yy.toFixed(1)}`);
  }
  return pts.join(' ');
}

// ── render ────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life) * voice.duration;
  const cor = s.get(S.cor);
  const hb = s.get(S.hb);
  const grayU = s.get(S.grayU);

  // ── line 0: the corridor ──
  const corridor: ReactElement[] = [];
  if (cor > 0.01) {
    const VPX = 1160;
    const VPY = 330;
    const slabs = s.get(S.slabs);
    const journey = s.get(S.journey);
    const fAt = (i: number) => 1 / (1 + i * 0.12);
    const xAt = (f: number) => VPX - (VPX - 260) * f;
    const cyAt = (f: number) => VPY + (385 - VPY) * f;
    // the floor under the slabs
    const fN = 1.3;
    const fF = fAt(47);
    corridor.push(
      <polygon
        key="floor"
        points={`${xAt(fN)},${cyAt(fN) + 150 * fN} ${xAt(fF)},${cyAt(fF) + 150 * fF} ${xAt(fF)},${cyAt(fF) + 175 * fF} ${xAt(fN)},${cyAt(fN) + 230 * fN}`}
        fill="#1a2130"
        opacity={0.9}
      />,
    );
    const wave = (t * 9) % 64;
    for (let i = 47; i >= 0; i--) {
      const f = fAt(i);
      const appear = clamp01(slabs * 48 - i);
      if (appear <= 0) continue;
      const x = xAt(f);
      const cy = cyAt(f);
      const h = 300 * f * smooth(appear);
      const w = Math.max(3, 28 * f);
      const lit = Math.max(Math.exp(-((i - wave) ** 2) / 6) * 0.5, journey > 0 && journey < 1 ? Math.exp(-((i - journey * 50) ** 2) / 5) : 0);
      corridor.push(
        <rect key={`sl${i}`} x={x - w / 2} y={cy - h / 2} width={w} height={h} rx={w * 0.3} fill={mix('#26324c', '#6d8fc8', 0.25 + 0.75 * lit)} stroke={mix('#4a5b82', ATTN_HI, lit)} strokeWidth={1.5} opacity={appear} />,
      );
    }
  }
  const count = Math.round(s.get(S.slabs) * 48);

  // ── lines 1–2: the replace toy ──
  const rp = s.get(S.rp);
  const rep = replaceAt(rp, 170, 830, (i) => barX(G_L1.x, 6, G_L1.pitch, i));
  const preAdd = t < voice.on(3, 'fix');
  const heroVals = preAdd ? (t < voice.at(1) ? X0 : rep.v) : s.get(S.vals);
  const strength = norm(heroVals);
  const slabOn = rp > 0 && rp < 6 && rep.u > 0 && rep.u < 1 ? bump(rep.u) : 0;

  // ── line 3: the edit row and the flight onto the gray bars ──
  const fly = s.get(S.fly);
  const editRow = s.get(S.editRow);
  const G_EDIT: Geo = { ...G_L3, x: 960 };
  const flying: ReactElement[] = [];
  if (editRow > 0.01 && fly < 0.999) {
    EDITS[0].forEach((e, i) => {
      const u = smooth(stag(fly, i, 6, 3));
      const x = lerp(barX(G_EDIT.x, 6, G_EDIT.pitch, i), barX(G_L3.x, 6, G_L3.pitch, i), u);
      const v0 = lerp(0, X0[i], u);
      const ya = G_L3.y - v0 * G_L3.unit;
      const yb = G_L3.y - (v0 + e * smooth(editRow)) * G_L3.unit;
      const outward = Math.abs(X0[i] + e) > Math.abs(X0[i]);
      const fillIt = !outward && u > 0.9 ? HALO : EDIT_C[0];
      flying.push(<rect key={`fl${i}`} x={x - G_L3.bw / 2} y={Math.min(ya, yb)} width={G_L3.bw} height={Math.abs(ya - yb)} fill={fillIt} fillOpacity={fillIt === HALO ? 0.7 : 1} stroke={EDIT_C[0]} strokeWidth={fillIt === HALO ? 3 : 0} strokeDasharray="6 5" />);
    });
  }
  const heroN = t < voice.on(3, 'adds') ? 0 : fly >= 0.999 ? s.get(S.addN) : 0;

  // ── line 4: the replace panel ──
  const panel = s.get(S.panel);
  const G_REP: Geo = { x: 300, y: 300, unit: 100, pitch: 64, bw: 40 };
  const rep2 = replaceAt(s.get(S.rp2), 100, 500, (i) => barX(G_REP.x, 6, G_REP.pitch, i));
  const rp2Vals = s.get(S.rp2) <= 0 ? X0 : rep2.v;
  const slab2 = s.get(S.rp2) > 0 && s.get(S.rp2) < 6 && rep2.u > 0 && rep2.u < 1 ? bump(rep2.u) : 0;
  const addN = s.get(S.addN);
  const addVals = X0.map((v, i) => v + EDITS.reduce((acc, e, k) => acc + e[i] * clamp01((fly >= 0.999 ? addN : 0) - k), 0));
  const heroStrength = t < voice.on(3, 'fix') ? strength : norm(addVals);
  const addStep = addN - Math.floor(addN);
  const slab3 = t > voice.at(4) && addN > 0 && addN < 4 && addStep > 0 ? bump(addStep) : 0;

  // ── lines 5–10: the highway ──
  const hw = s.get(S.hw);
  const cam = s.get(S.cam);
  const carX = s.get(S.carX);
  const carO = s.get(S.carO);
  const carN = s.get(S.carN);
  const nbN = s.get(S.nbN);
  const nb = s.get(S.nb);
  const road = s.get(S.road);
  const lanes = s.get(S.lanes);
  const blocks = s.get(S.blocks);
  const bigU = s.get(S.bigU);
  const pulse = s.get(S.pulse);
  const talk = s.get(S.talk);
  const k = cam.k;
  const world: ReactElement[] = [];
  const screenTxt: ReactElement[] = [];
  if (hw > 0.01) {
    const roadO = [nb, 1, nb];
    // roads
    ROAD_Y.forEach((ry, r) => {
      const o = roadO[r] * (r === 1 ? 1 : 0.85);
      if (o <= 0.01) return;
      const xEnd = lerp(ROAD_X0, ROAD_X1, r === 1 ? road : 1);
      world.push(
        <g key={`road${r}`} opacity={o}>
          <rect x={ROAD_X0} y={ry - HALF} width={xEnd - ROAD_X0} height={HALF * 2} fill={`url(#${ID}-road)`} />
          <line x1={ROAD_X0} x2={xEnd} y1={ry - HALF} y2={ry - HALF} stroke="#59637a" strokeWidth={2 / k} />
          <line x1={ROAD_X0} x2={xEnd} y1={ry + HALF} y2={ry + HALF} stroke="#59637a" strokeWidth={2 / k} />
          {lanes > 0.01 && (
            <g opacity={lanes}>
              {[-HALF + 9, HALF - 9].map((dy) => (
                <line key={dy} x1={ROAD_X0} x2={xEnd} y1={ry + dy} y2={ry + dy} stroke={INK} strokeOpacity={0.45} strokeWidth={3} strokeDasharray="22 18" strokeDashoffset={-t * 46} />
              ))}
            </g>
          )}
        </g>,
      );
    });
    // blocks: a box above each road
    BX.forEach((x, b) => {
      const ob = smooth(stag(blocks, b, 4, 1.2));
      if (ob <= 0.01) return;
      const glowB = s.get(S.glowB[b]);
      const pul = bump(clamp01((pulse - b) * 1.1));
      ROAD_Y.forEach((_, r) => {
        const o = ob * (r === 1 ? 1 : nb * (t > voice.at(10) ? 0.8 : 0.3));
        if (o <= 0.01) return;
        const edge = IS_ATT[b] ? mix('#8a5a30', ATTN_HI, glowB + pul * 0.6) : mix('#5a6a88', '#a8c8f0', pul);
        world.push(
          <g key={`box${b}-${r}`} opacity={o}>
            {(glowB > 0.01 || pul > 0.01) && r === 1 && <rect x={x - BOX_W / 2 - 10} y={boxTop(r) - 10} width={BOX_W + 20} height={90} rx={18} fill={IS_ATT[b] ? ATTN : SKY} opacity={0.18 * Math.max(glowB, pul)} />}
            <rect x={x - BOX_W / 2} y={boxTop(r)} width={BOX_W} height={70} rx={12} fill="#232a3b" stroke={edge} strokeWidth={3 / Math.max(0.7, k)} />
          </g>,
        );
      });
      // block name over the middle box (or over the top box once the neighbours are in)
      const nameO = ob * clamp01((1.3 - k) * 3) * (1 - bigU) * (IS_ATT[b] ? 1 : s.get(S.ffName));
      const topR = nb > 0.5 ? 0 : 1;
      const [lx, ly] = project(cam, x, boxTop(topR));
      if (nameO > 0.01 && lx > 40 && lx < 1240) {
        screenTxt.push(<Label key={`bn${b}`} x={lx} y={ly - 20} text={BLOCK_NAME[b]} size={22} color={IS_ATT[b] ? ATTN_HI : SOFT} weight={700} opacity={nameO} />);
      }
    });
    // attention arrows into the middle box (lines 7, 9) and between all three roads (line 10)
    BX.forEach((_, b) => {
      if (!IS_ATT[b]) return;
      const ai = s.get(S.attIn[b]);
      const aa = s.get(S.attAll[b]);
      for (const from of [0, 1, 2]) {
        for (const to of [0, 1, 2]) {
          if (from >= to) continue; // a token reads only what came before it
          const p = to === 1 ? Math.max(ai, aa) : aa;
          if (p <= 0.01 || nb <= 0.01) continue;
          const [x1, y1, cx, cy, x2, y2] = attPath(b, from, to);
          const glow = to === 1 && ai > 0 ? 1 : 0.85 + 0.15 * bump(talk);
          world.push(<Curve key={`att${b}-${from}-${to}`} x1={x1} y1={y1} cx={cx} cy={cy} x2={x2} y2={y2} color={ATTN} w={8} p={p} opacity={nb * glow} />);
        }
      }
    });
    // tiles riding the arrows into block 1 (line 7)
    const tiles = s.get(S.tiles);
    if (tiles > 0.01 && tiles < 0.999) {
      for (const from of [0]) {
        for (let j = 0; j < 3; j++) {
          const u = clamp01(tiles * 1.6 - j * 0.3);
          if (u <= 0 || u >= 1) continue;
          const [x1, y1, cx, cy, x2, y2] = attPath(1, from, 1);
          const [px, py] = qpt(x1, y1, cx, cy, x2, y2, u);
          world.push(<rect key={`tile${from}-${j}`} x={px - 14} y={py - 14} width={28} height={28} rx={5} fill={ATTN_HI} stroke={HALO} strokeWidth={2} opacity={bump(u) * 1.2} />);
        }
      }
    }
    // feed forward: no looking around (dotted, faded, stopping short)
    const ffNo = s.get(S.ffNo);
    if (ffNo > 0.01) {
      for (const from of [0]) {
        const [x1, y1, cx, cy, x2, y2] = attPath(2, from, 1);
        world.push(<Curve key={`ff${from}`} x1={x1} y1={y1} cx={cx} cy={cy} x2={x2} y2={y2} color={SOFT} w={6} p={0.55 * ffNo} opacity={0.7} dash="8 12" head={false} />);
        const [ex, ey] = qpt(x1, y1, cx, cy, x2, y2, 0.55 * ffNo);
        world.push(<g key={`ffe${from}`} opacity={0.85 * ffNo} stroke={TROUBLE} strokeWidth={6} strokeLinecap="round"><line x1={ex - 12} y1={ey - 12} x2={ex + 12} y2={ey + 12} /><line x1={ex + 12} y1={ey - 12} x2={ex - 12} y2={ey + 12} /></g>);
      }
    }
    // read arrows, computed edits, drops, pencils
    BX.forEach((x, b) => {
      const read = s.get(S.readB[b]);
      const comp = s.get(S.compB[b]);
      const dr = s.get(S.dropB[b]);
      const pen = s.get(S.penB[b]);
      if (read > 0.01) {
        world.push(<Curve key={`rd${b}`} x1={x - 34} y1={-HALF + 6} cx={x - 40} cy={-75} x2={x - 34} y2={boxBot(1) + 4} color={INK} w={4.5} p={read} opacity={0.95} />);
      }
      const roads = b === 0 ? [1] : [0, 1, 2];
      for (const r of roads) {
        if (r !== 1 && nb <= 0.01) continue;
        const base = r === 1 ? X0 : NB_X0[r === 0 ? 0 : 1];
        const eds = r === 1 ? EDITS : NB_E[r === 0 ? 0 : 1];
        const nNow = r === 1 ? carN : nbN;
        const e = eds[b];
        if (comp > 0.01 && dr < 0.999 && (r === 1 || nNow < b + 1)) {
          const ro = r === 1 ? 1 : nb * 0.7;
          e.forEach((ev, i) => {
            const u = smooth(stag(dr, i, 6, 3));
            const cum = base[i] + eds.slice(0, b).reduce((a, ee) => a + ee[i], 0);
            const bxx = lerp(x + 14, carX, u);
            const xi = barX(bxx, 6, PITCH, i);
            const yBase = lerp(boxMid(r) + 8, ROAD_Y[r], u);
            const v0 = lerp(0, cum, u);
            const ya = yBase - v0 * UNIT;
            const yb = yBase - (v0 + ev * smooth(comp)) * UNIT;
            world.push(<rect key={`ce${b}-${r}-${i}`} x={xi - BW / 2} y={Math.min(ya, yb)} width={BW} height={Math.max(0.8, Math.abs(ya - yb))} fill={EDIT_C[b]} opacity={ro} />);
          });
          if (dr < 0.05 && r === 1) world.push(<line key={`cb${b}`} x1={x + 14 - 3 * PITCH} x2={x + 14 + 3 * PITCH} y1={boxMid(1) + 8} y2={boxMid(1) + 8} stroke={INK} strokeOpacity={0.5} strokeWidth={1.5} />);
        }
      }
      if (pen > 0.01) {
        const [px, py] = project(cam, x + BOX_W / 2 - 6, boxTop(1) + 6);
        screenTxt.push(<Pencil key={`pen${b}`} x={px} y={py + Math.sin(t * 3) * 2} s={0.9 + 0.3 * Math.min(1, k)} opacity={pen} />);
      }
    });
    // the cars
    if (carO > 0.01 && bigU < 0.98) {
      ROAD_Y.forEach((ry, r) => {
        const o = carO * (r === 1 ? 1 : nb);
        if (o <= 0.01) return;
        const base = r === 1 ? X0 : NB_X0[r === 0 ? 0 : 1];
        const eds = r === 1 ? EDITS : NB_E[r === 0 ? 0 : 1];
        const g: Geo = { x: carX, y: ry, unit: UNIT, pitch: PITCH, bw: BW };
        const carHi = r === 1 ? s.get(S.carHi) : 0;
        world.push(
          <g key={`car${r}`} opacity={o * (r === 1 ? 1 - bigU : 1)}>
            {carHi > 0.01 && <ellipse cx={carX} cy={ry} rx={70} ry={60} fill={`url(#${ID}-glowC)`} opacity={carHi} />}
            <StackRow g={g} base={base} edits={eds} n={r === 1 ? carN : nbN} grayU={1} />
          </g>,
        );
        // the token's chip rides just behind its bars
        const [sx, sy] = project(cam, carX, ry);
        const cxx = sx - (2.5 * PITCH + BW) * k - 52;
        screenTxt.push(<Chip key={`chip${r}`} id={ID} x={cxx} y={sy} word={ROAD_WORDS[r]} w={84} h={40} fs={22} opacity={o * (r === 1 ? 1 - bigU : 1)} />);
      });
    }
  }
  const worldG = (
    <g transform={`translate(640 360) scale(${k}) translate(${-cam.cx} ${-cam.cy})`} opacity={hw * lerp(1, 0.18, bigU)}>
      {world}
    </g>
  );

  // the read → compute → add caption (lines 6 and 9)
  const rca = s.get(S.rca);
  const rcaW = s.get(S.rcaW);
  const rcaWords: [string, number, number][] = [
    ['read', 500, 1],
    ['→', 566, 1.5],
    ['compute', 650, 2],
    ['→', 736, 2.5],
    ['add', 790, 3],
  ];

  // line 6: the numbers literally summing
  const nums = s.get(S.nums);
  const COLX = (j: number) => 770 + j * 78;
  const numRows: [string, readonly number[], string, number][] = [
    ['x', X0, GRAY_TOP, 1],
    ['+ edit', EDITS[0], EDIT_C[0], 1],
    ['=', X1, INK, 2],
  ];

  // line 9: the big final bars
  const carScreen = carGeo(cam, carX, 0);
  const bigG = lerpGeo(carScreen, G_BIG, smooth(bigU));
  const layerHi = s.get(S.layerHi);
  const hiIdx = layerHi < 0.01 || layerHi > 4.99 ? -1 : Math.floor(layerHi - 0.01) <= 0 ? 0 : Math.min(4, Math.floor(layerHi));

  // lines 11–12: the shared page
  const strip = s.get(S.strip);
  const eds = s.get(S.eds);
  const write = s.get(S.write);
  const reads = s.get(S.reads);
  const writes = s.get(S.writes);
  const bracket = s.get(S.bracket);
  const mangle = s.get(S.mangle);
  const G_MANGLE: Geo = { x: 640, y: 205, unit: 70, pitch: 40, bw: 26 };
  const mangleRp = clamp01(mangle - 1) * 6;
  const mangleVals = mangleRp <= 0 ? X0 : replaceAt(mangleRp, 500, 780, (i) => barX(G_MANGLE.x, 6, G_MANGLE.pitch, i)).v;
  const mangleO = mangle <= 1 ? mangle : mangle <= 2 ? 1 : clamp01(3 - mangle);

  return (
    <g>
      <Defs id={ID}>
        <linearGradient id={`${ID}-gray`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e2ddd2" />
          <stop offset="0.4" stopColor="#a9a397" />
          <stop offset="1" stopColor="#6e695f" />
        </linearGradient>
        <linearGradient id={`${ID}-road`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2433" />
          <stop offset="0.5" stopColor="#252e40" />
          <stop offset="1" stopColor="#1a2030" />
        </linearGradient>
        <linearGradient id={`${ID}-paper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efe6d2" stopOpacity="0.16" />
          <stop offset="1" stopColor="#efe6d2" stopOpacity="0.08" />
        </linearGradient>
      </Defs>
      <Pool id={ID} x={640} y={330} rx={720} ry={420} />

      {/* line 0 */}
      {cor > 0.01 && <g opacity={cor}>{corridor}</g>}
      {s.get(S.slabs) > 0.01 && (
        <g opacity={cor}>
          <Label x={1240} y={140} text={`${count}`} size={84} color={INK} weight={800} anchor="end" />
          <Label x={1240} y={206} text="layers (GPT-2 XL)" size={28} color={SOFT} weight={600} anchor="end" opacity={s.get(S.gpt)} />
        </g>
      )}
      {s.get(S.qm) > 0.01 && (
        <g opacity={s.get(S.qm) * cor}>
          <Label x={600} y={lerp(190, 140, s.get(S.qm))} text="?" size={110} color={ATTN_HI} weight={800} />
        </g>
      )}
      <Label x={600} y={228} text="how does anything survive?" size={30} color={INK} weight={700} opacity={s.get(S.qtext) * cor} />
      <Chip id={ID} x={hb.x} y={452} word="cat" w={120} h={54} fs={28} opacity={s.get(S.chip)} rot={s.get(S.journey) > 0 && s.get(S.journey) < 1 ? Math.sin(t * 5) * 1.5 : 0} />

      {/* lines 1–2: the replace toy */}
      <Gauge x={s.get(S.gaugeX)} value={strength} opacity={s.get(S.gauge)} start={false} />
      <Label x={1040} y={522} text="strength = length of the vector" size={24} color={SOFT} weight={600} opacity={s.get(S.strLbl)} />
      {s.get(S.repTag) > 0.01 && (
        <g opacity={s.get(S.repTag)}>
          <Label x={60} y={64} text="a toy: replace, six times" size={26} color={SOFT} anchor="start" weight={600} italic />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={74 + i * 30} cy={104} r={9} fill={rp >= i + 1 ? SKY : 'none'} stroke={SKY} strokeWidth={2} opacity={0.9} />
          ))}
        </g>
      )}
      {slabOn > 0.01 && (
        <g opacity={slabOn}>
          <rect x={rep.slab - 24} y={150} width={48} height={360} rx={14} fill="#6d8fc8" opacity={0.28} stroke="#a8c8f0" strokeWidth={2} />
          <Label x={rep.slab} y={132} text="replace" size={22} color="#a8c8f0" weight={700} />
        </g>
      )}
      {preAdd && slabOn > 0.01 && <GhostRow g={hb} values={rep.old.map((v, i) => v * (1 - rep.flip[i]) + 0 * rep.flip[i])} opacity={0.35} />}
      <Label x={500} y={128} text="1.6 → 0.02" size={72} color={INK} weight={800} opacity={s.get(S.drop)} />
      <GhostRow g={{ ...G_L2, x: 300 }} values={X0} opacity={s.get(S.ghost) * 0.55} />
      <Label x={300} y={470} text="the start" size={24} color={SOFT} weight={600} opacity={s.get(S.ghost)} />
      <Label x={720} y={392} text="same toy" size={24} color={DIM} weight={600} italic opacity={s.get(S.ghost)} />
      {s.get(S.nothing) > 0.01 && s.get(S.nothing) < 0.999 && <circle cx={1040} cy={GAUGE_BOT - 8} r={20 + 40 * s.get(S.nothing)} fill="none" stroke={TROUBLE} strokeWidth={3} opacity={bump(s.get(S.nothing)) * s.get(S.gauge)} />}

      {/* the hero row (lines 0–4) */}
      {s.get(S.hbO) > 0.01 && (
        <g>
          {s.get(S.keep) > 0.01 && s.get(S.keep) < 0.999 && <ellipse cx={hb.x} cy={hb.y - 10} rx={300} ry={170} fill={`url(#${ID}-glowC)`} opacity={bump(s.get(S.keep)) * 0.8} />}
          <StackRow g={hb} base={heroVals} edits={EDITS} n={heroN} editO={s.get(S.editO)} grayU={grayU} opacity={s.get(S.hbO)} outline={s.get(S.under) * (0.6 + 0.4 * Math.sin(t * 4))} />
        </g>
      )}

      {/* line 3 */}
      {s.get(S.plus) > 0.01 && (
        <g transform={`translate(680 ${G_L3.y - 30}) scale(${s.get(S.plus)})`} opacity={clamp01(s.get(S.plus))}>
          <rect x={-48} y={-11} width={96} height={22} rx={11} fill={INK} />
          <rect x={-11} y={-48} width={22} height={96} rx={11} fill={INK} />
        </g>
      )}
      {editRow > 0.01 && fly < 0.001 && <line x1={barX(G_EDIT.x, 6, G_EDIT.pitch, 0) - 40} x2={barX(G_EDIT.x, 6, G_EDIT.pitch, 5) + 40} y1={G_EDIT.y} y2={G_EDIT.y} stroke={INK} strokeOpacity={0.55 * editRow} strokeWidth={2} />}
      {flying}
      <Label x={380} y={482} text="x" size={40} color={GRAY_TOP} weight={700} italic opacity={grayU * (1 - s.get(S.xe)) * (t < voice.at(4) ? 1 : 0)} />
      <Label x={960} y={420} text="edit" size={34} color={EDIT_C[0]} weight={700} opacity={editRow * (1 - clamp01(fly * 2))} />
      <Label x={380} y={118} text="x + edit" size={44} color={INK} weight={800} opacity={s.get(S.xe)} />
      <Label x={920} y={330} text="amended, not replaced" size={34} color={INK} weight={700} opacity={s.get(S.amend)} />

      {/* line 4 */}
      {panel > 0.01 && (
        <g opacity={panel}>
          <Bars id={ID} x={G_REP.x} y={G_REP.y} values={rp2Vals} unit={G_REP.unit} pitch={G_REP.pitch} bw={G_REP.bw} />
          {slab2 > 0.01 && <rect x={rep2.slab - 18} y={140} width={36} height={320} rx={12} fill="#6d8fc8" opacity={0.28 * slab2} stroke="#a8c8f0" strokeWidth={2} />}
          <Gauge x={560} value={norm(rp2Vals)} opacity={1} />
          <Gauge x={1140} value={heroStrength} opacity={1} />
          {slab3 > 0.01 && <rect x={lerp(660, 1040, addStep) - 18} y={140} width={36} height={320} rx={12} fill={EDIT} opacity={0.22 * slab3} stroke={EDIT} strokeWidth={2} />}
        </g>
      )}
      <Label x={330} y={68} text="replace six times: 1.6 → 0.02" size={30} color={INK} weight={700} opacity={s.get(S.titleR)} />
      <Label x={900} y={68} text="add four edits: 1.6 → about 2.4" size={30} color={INK} weight={700} opacity={s.get(S.titleA)} />
      <Label x={640} y={548} text="start: √2.57 = 1.6" size={28} color={SOFT} weight={600} opacity={s.get(S.startLbl)} />
      <Label x={640} y={586} text="a toy, same start" size={22} color={DIM} weight={600} italic opacity={s.get(S.startLbl)} />
      <Label x={850} y={466} text="the input is still there" size={24} color={GRAY_TOP} weight={700} opacity={s.get(S.under)} />

      {/* lines 5–10: the highway */}
      {hw > 0.01 && worldG}
      {hw > 0.01 && <g opacity={hw * (1 - bigU)}>{screenTxt}</g>}
      <Label x={640} y={112} text="residual stream" size={52} color={INK} weight={800} opacity={s.get(S.rsName)} />
      <Label x={640} y={556} text="residual = the running sum the blocks add to" size={28} color={SOFT} weight={600} opacity={s.get(S.rsDef)} />
      {rca > 0.01 &&
        rcaWords.map(([w, x, at]) => {
          const on = clamp01(rcaW - at + 1);
          const now = w === '→' ? 0 : bump(clamp01(rcaW - at + 1) * 0.5 + (rcaW >= at ? 0.5 : 0));
          return <Label key={w + x} x={x} y={70} text={w} size={w === '→' ? 28 : 32 + 4 * now} color={on > 0.5 ? (w === 'add' ? EDIT : INK) : DIM} weight={800} opacity={rca * (0.5 + 0.5 * on)} />;
        })}
      {nums > 0.01 && (
        <g>
          {numRows.map(([lbl, row, color, at], ri) => {
            const o = clamp01(nums - at + 1);
            if (o <= 0.01) return null;
            const y = 378 + ri * 44;
            return (
              <text key={lbl} y={y} fontSize={24} fontWeight={700} fill={color} opacity={o} dominantBaseline="middle" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" stroke={HALO} strokeWidth={4} strokeOpacity={0.75} paintOrder="stroke">
                <tspan x={735} textAnchor="end" fontFamily="inherit">{lbl}</tspan>
                {row.map((v, j) => (
                  <tspan key={j} x={COLX(j)}>{fmt(v)}</tspan>
                ))}
              </text>
            );
          })}
          <line x1={745} x2={COLX(5) + 36} y1={378 + 66} y2={378 + 66} stroke={INK} strokeOpacity={0.5 * clamp01(nums - 1)} strokeWidth={2} />
          <Label x={COLX(5) + 36} y={378 + 3 * 44 + 4} text="an example" size={22} color={DIM} anchor="end" weight={600} italic opacity={nums} />
        </g>
      )}
      <Label x={640} y={70} text="attention: looks at earlier tokens" size={32} color={ATTN_HI} weight={700} opacity={s.get(S.attLbl)} />
      <Label x={640} y={70} text="feed forward: only its own token" size={32} color="#a8c8f0" weight={700} opacity={s.get(S.ffLbl)} />
      {bigU > 0.01 && (
        <g>
          <StackRow g={bigG} base={X0} edits={EDITS} n={4} grayU={1} hi={hiIdx} />
          <Label x={640} y={104} text="input + edit 1 + edit 2 + edit 3 + edit 4" size={32} color={INK} weight={700} opacity={s.get(S.sumLbl)} />
        </g>
      )}
      <Label x={640} y={58} text="one stream per token" size={32} color={INK} weight={700} opacity={s.get(S.oneLbl)} />
      <Label x={640} y={98} text="attention is where they talk" size={30} color={ATTN_HI} weight={700} opacity={s.get(S.talkLbl)} />

      {/* lines 11–12: the shared page */}
      {mangleO > 0.01 && (
        <g opacity={mangleO}>
          <Bars id={ID} x={G_MANGLE.x} y={G_MANGLE.y} values={mangleVals} unit={G_MANGLE.unit} pitch={G_MANGLE.pitch} bw={G_MANGLE.bw} />
          <Label x={640} y={98} text="replace six times: 1.6 → 0.02" size={28} color={SOFT} weight={700} />
          {s.get(S.strike) > 0.01 && <line x1={470} y1={260} x2={lerp(470, 810, s.get(S.strike))} y2={lerp(260, 140, s.get(S.strike))} stroke={TROUBLE} strokeWidth={7} strokeLinecap="round" />}
        </g>
      )}
      {strip > 0.01 && (
        <g>
          <rect x={STRIP_X0} y={STRIP_Y0} width={(STRIP_X1 - STRIP_X0) * strip} height={STRIP_Y1 - STRIP_Y0} rx={10} fill={`url(#${ID}-paper)`} stroke={INK} strokeOpacity={0.45} strokeWidth={2} />
          <line x1={STRIP_X0 + 10} x2={STRIP_X0 + (STRIP_X1 - STRIP_X0) * strip - 10} y1={STRIP_Y1 - 8} y2={STRIP_Y1 - 8} stroke={INK} strokeOpacity={0.3} strokeWidth={2} strokeDasharray="16 14" strokeDashoffset={-t * 40} />
          <path d={scribble(STRIP_X0 + 24, STRIP_X1 - 24, ORIG_Y, 1.3)} fill="none" stroke={GRAY_TOP} strokeWidth={4} strokeLinecap="round" strokeDasharray={`${1300 * strip} 3000`} />
          {ED_X.map((x, b) => {
            const eo = smooth(stag(eds, b, 4, 1.5));
            if (eo <= 0.01) return null;
            const w = smooth(stag(write, b, 4, 1.6));
            const xa = x - 40;
            const xb = lerp(xa, STRIP_X1 - 24, w);
            const rd = smooth(stag(reads, b, 4, 1.5));
            const wr = smooth(stag(writes, b, 4, 1.5));
            return (
              <g key={`ed${b}`} opacity={eo}>
                <rect x={x - 88} y={ED_Y - 40 + (1 - eo) * -30} width={176} height={78} rx={14} fill="#232a3b" stroke={IS_ATT[b] ? ATTN : '#7f93b8'} strokeWidth={3} />
                <Label x={x - 12} y={ED_Y + (1 - eo) * -30} text={IS_ATT[b] ? 'attention' : 'feed forward'} size={21} color={IS_ATT[b] ? ATTN_HI : SOFT} weight={700} />
                <Pencil x={x + 70} y={ED_Y - 30 + Math.sin(t * 3 + b) * 2} s={0.8} opacity={1} color={EDIT_C[b]} />
                {w > 0.01 && <path d={scribble(xa, xb, NOTE_Y[b], 3 + b * 1.7)} fill="none" stroke={EDIT_C[b]} strokeWidth={3.5} strokeLinecap="round" />}
                {w > 0.01 && w < 0.999 && <circle cx={xb} cy={NOTE_Y[b]} r={7} fill={EDIT_C[b]} opacity={0.9} />}
                {w > 0.01 && w < 0.4 && <line x1={x + 20} y1={ED_Y + 40} x2={xa + 4} y2={NOTE_Y[b] - 6} stroke={EDIT_C[b]} strokeWidth={2} strokeDasharray="3 5" opacity={1 - w * 2.5} />}
                <Arrow x1={x - 34} y1={STRIP_Y0 - 6} x2={x - 34} y2={ED_Y + 46} color={INK} w={4} p={rd} opacity={rd} />
                <Arrow x1={x + 30} y1={ED_Y + 44} x2={x + 30} y2={STRIP_Y0 + 8} color={EDIT_C[b]} w={4} p={wr} opacity={wr} glow={0.6} />
              </g>
            );
          })}
        </g>
      )}
      <Label x={640} y={90} text="editors writing into one shared page" size={32} color={INK} weight={700} opacity={s.get(S.pageLbl)} />
      {bracket > 0.01 && (
        <g opacity={clamp01(bracket * 2)}>
          <path d={`M ${STRIP_X0 + 10} ${STRIP_Y1 + 14} q 0 14 14 14 L ${lerp(STRIP_X0 + 24, 626, bracket)} ${STRIP_Y1 + 28} M 654 ${STRIP_Y1 + 28} L ${lerp(654, STRIP_X1 - 24, bracket)} ${STRIP_Y1 + 28}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <path d={`M 626 ${STRIP_Y1 + 28} q 14 0 14 12 q 0 -12 14 -12`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={bracket} />
          <Label x={640} y={STRIP_Y1 + 78} text="residual stream = the channel layers share" size={32} color={INK} weight={800} opacity={clamp01(bracket * 1.5 - 0.3)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

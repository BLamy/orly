// Distributed Training, chapter 1: a 6.57-billion-parameter model's training state, built as a tower on one chip, breaks through the chip's 80 GB ceiling.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  Box,
  Boxes,
  CEIL,
  CEIL_GIB,
  CEIL_LIT,
  DIM,
  INK,
  SLABS,
  SOFT,
  TOTAL_GIB,
  Txt,
  WEIGHTS,
  WEIGHTS_LIT,
  bump,
  clamp01,
  gib,
  leftEdge,
  lerp,
  mix,
  mono,
  proj,
  rightEdge,
  shade,
  smooth,
  stag,
  towerBoxes,
} from './cast';
import type { BoxSpec, View } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-distributed-training-1';

// ── the numbers, worked out once ─────────────────────────────────────────
const D_MODEL = 4096;
const VOCAB = 32000;
const LAYERS = 32;
const EMBED = VOCAB * D_MODEL; // 131,072,000
const ATTN = 4 * D_MODEL * D_MODEL; // 67,108,864
const FF = 8 * D_MODEL * D_MODEL; // 134,217,728
const PER_LAYER = ATTN + FF; // 201,326,592
const TOTAL = EMBED + LAYERS * PER_LAYER; // 6,573,522,944
if (TOTAL !== 6_573_522_944) throw new Error('parameter count drifted');
const GIBS = SLABS.map((s) => gib(s.bytes)); // 12.24, 12.24, 48.98, 24.49

// ── the stage ─────────────────────────────────────────────────────────────
const CX = 520;
const BASE = 510;
const SCALE = 4.2; // px per GiB
const TW = 180; // tower footprint
const CHIP = 300;
const CEIL_H = CEIL_GIB * SCALE;
const TOWER_H = TOTAL_GIB * SCALE;
const H = GIBS.map((g) => g * SCALE);
const Y0 = H.map((_, i) => H.slice(0, i).reduce((a, b) => a + b, 0));

// the loaf: 32 layer sheets standing front to back, the embedding sheet in front
const SHEET_H = 150;
const SHEET_T = 4;
const SPACING = 10.5;
const layerZ = (i: number) => -160 + i * SPACING;
const EMB_Z = layerZ(LAYERS - 1) + 22;
// area is in proportion to parameters: a layer sheet is 180 × 150 for 201 M, the embedding 240 × 73 for 131 M
const EMB_W = 240;
const EMB_H = (SHEET_H * TW * (EMBED / PER_LAYER)) / EMB_W;
const LIFT = 190;
const LIFTED = LAYERS - 1;
/** where the three copies stand in the data cut, as screen offsets from the tower */
const COPY_X = [-390, -195, 195];

function fmtCount(n: number): string {
  return n < 1e9 ? `${Math.round(n / 1e6)} M` : `${(n / 1e9).toFixed(1)} B`;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const turn = tl.channel('turn', 0);
  const chip = tl.channel('chip', 0);
  const sheets = tl.channel('sheets', 0);
  const lblLayers = tl.channel('lblLayers', 0);
  const lblHidden = tl.channel('lblHidden', 0);
  const emb = tl.channel('emb', 0);
  const lblEmb = tl.channel('lblEmb', 0);
  const lift = tl.channel('lift', 0);
  const splitL = tl.channel('splitL', 0);
  const lblAttn = tl.channel('lblAttn', 0);
  const lblFF = tl.channel('lblFF', 0);
  const lit = tl.channel('lit', 0);
  const counter = tl.channel('counter', 0);
  const eq = tl.channel('eq', 0);
  const fold = tl.channel('fold', 0);
  const wTag = tl.channel('wTag', 0);
  const wNum = tl.channel('wNum', 0);
  const gibNote = tl.channel('gibNote', 0);
  const ghost = tl.channel('ghost', 0);
  const drops = tl.channel('drops', [0, 0, 0]);
  const tagNums = tl.channel('tagNums', [0, 0, 0]);
  const header = tl.channel('header', 0);
  const adam = tl.channel('adam', 0);
  const bytesOn = tl.channel('bytesOn', 0);
  const total = tl.channel('total', 0);
  const ceilY = tl.channel('ceilY', TOWER_H + 150);
  const ceilOp = tl.channel('ceilOp', 0);
  const ceilLbl = tl.channel('ceilLbl', 0);
  const nofit = tl.channel('nofit', 0);
  const slabTags = tl.channel('slabTags', 1);
  const sumOn = tl.channel('sumOn', 0);
  const sumUp = tl.channel('sumUp', 0);
  const act = tl.channel('act', 0);
  const actGrow = tl.channel('actGrow', 0);
  const arrB = tl.channel('arrB', 0);
  const arrS = tl.channel('arrS', 0);
  const wall = tl.channel('wall', 0);
  const axes = tl.channel('axes', 0);
  const axisLit = tl.channel('axisLit', [0, 0, 0]);
  const items = tl.channel('items', [0, 0, 0]);
  const copies = tl.channel('copies', 0);
  const cards = tl.channel('cards', 0);
  const cutX = tl.channel('cutX', 0);
  const cutZ = tl.channel('cutZ', 0);
  const towerK = tl.channel('towerK', 1);
  const names = tl.channel('names', [0, 0, 0, 0]);
  const brackets = tl.channel('brackets', 0);
  const dim = tl.channel('dim', 0);

  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: one chip, then the example model as 32 standing sheets
  tl.tween(chip, 1, { at: 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(chip, 0, { at: voice.on(7, 'Cut along the data'), dur: 0.6, ease: ease.move });
  tl.tween(chip, 1, { at: voice.on(7, 'Cut inside') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(sheets, 1, { at: voice.on(0, 'thirty two layers') - 0.05, dur: 1.1, ease: ease.linear });
  tl.tween(lblLayers, 1, { at: voice.on(0, 'thirty two layers'), dur: 0.5, ease: ease.enter });
  tl.tween(lblHidden, 1, { at: voice.on(0, 'hidden size'), dur: 0.5, ease: ease.enter });
  tl.tween(emb, 1, { at: voice.on(0, 'a thirty two thousand') + 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(lblLayers, 0, { at: voice.on(1, 'Count'), dur: 0.5, ease: ease.move });
  tl.tween(lblHidden, 0, { at: voice.on(1, 'Count'), dur: 0.5, ease: ease.move });

  // line 1: count the parameters
  tl.tween(lblEmb, 1, { at: voice.on(1, 'embedding'), dur: 0.5, ease: ease.enter });
  tl.tween(counter, 1, { at: voice.on(1, 'one hundred'), dur: 0.5, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(1, 'Each layer'), dur: 0.9, ease: ease.move });
  tl.tween(splitL, 1, { at: voice.on(1, 'sixty seven'), dur: 0.7, ease: ease.move });
  tl.tween(lblAttn, 1, { at: voice.on(1, 'sixty seven'), dur: 0.5, ease: ease.enter });
  tl.tween(lblFF, 1, { at: voice.on(1, 'one hundred thirty four'), dur: 0.5, ease: ease.enter });
  tl.tween(splitL, 0, { at: voice.on(1, 'Total') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(lift, 0, { at: voice.on(1, 'Total') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(lblAttn, 0, { at: voice.on(1, 'Total'), dur: 0.4, ease: ease.move });
  tl.tween(lblFF, 0, { at: voice.on(1, 'Total'), dur: 0.4, ease: ease.move });
  tl.tween(lblEmb, 0, { at: voice.on(1, 'Total'), dur: 0.4, ease: ease.move });
  tl.tween(eq, 1, { at: voice.on(1, 'Total'), dur: 0.5, ease: ease.enter });
  tl.tween(lit, 1, { at: voice.on(1, 'Total'), dur: voice.on(1, 'six point six') - voice.on(1, 'Total'), ease: ease.linear });

  // line 2: fold into the weights slab, 2 bytes each, 12 GiB; then × 8
  tl.tween(fold, 1, { at: voice.on(2, 'Storing'), dur: 1.3, ease: ease.move });
  tl.tween(wTag, 1, { at: voice.on(2, 'sixteen bit'), dur: 0.5, ease: ease.enter });
  tl.tween(wNum, 1, { at: voice.on(2, 'twelve'), dur: 0.5, ease: ease.pop });
  tl.tween(gibNote, 1, { at: voice.on(2, 'gigabytes'), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(2, 'multiplies'), dur: 1.1, ease: ease.move });
  tl.tween(gibNote, 0, { at: voice.end(2) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(counter, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(eq, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(header, 1, { at: voice.at(3) + 0.3, dur: 0.6, ease: ease.enter });

  // line 3: three slabs drop onto the weights
  const d0 = voice.on(3, 'gradient');
  const d1 = voice.on(3, 'Adam keeps');
  const d2 = voice.on(3, 'master copy');
  tl.tween(drops, [1, 0, 0], { at: d0, dur: 0.7, ease: ease.enter });
  tl.tween(drops, [1, 1, 0], { at: d1, dur: 0.7, ease: ease.enter });
  tl.tween(drops, [1, 1, 1], { at: d2, dur: 0.7, ease: ease.enter });
  tl.tween(tagNums, [1, 0, 0], { at: voice.on(3, 'twelve more'), dur: 0.4, ease: ease.enter });
  tl.tween(tagNums, [1, 1, 0], { at: voice.on(3, 'forty nine'), dur: 0.4, ease: ease.enter });
  tl.tween(tagNums, [1, 1, 1], { at: voice.on(3, 'twenty four'), dur: 0.4, ease: ease.enter });
  tl.tween(ghost, 0, { at: d2 + 0.5, dur: 0.4, ease: ease.move });
  tl.tween(adam, 1, { at: d1, dur: 0.5, ease: ease.enter });
  tl.tween(adam, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(header, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });

  // line 4: 16 bytes, 98 GiB; the ceiling comes down; does not fit
  tl.tween(bytesOn, 1, { at: voice.on(4, 'sixteen bytes'), dur: 0.6, ease: ease.enter });
  tl.tween(sumOn, 1, { at: voice.on(4, 'sixteen bytes'), dur: 0.6, ease: ease.enter });
  tl.tween(total, 1, { at: voice.on(4, 'ninety eight'), dur: 0.5, ease: ease.pop });
  tl.tween(ceilOp, 1, { at: voice.on(4, 'ceiling'), dur: 0.4, ease: ease.enter });
  tl.tween(ceilY, CEIL_H, { at: voice.on(4, 'ceiling'), dur: 1.4, ease: ease.move });
  tl.tween(ceilLbl, 1, { at: voice.on(4, 'eighty'), dur: 0.5, ease: ease.enter });
  tl.tween(nofit, 1, { at: voice.on(4, 'does not fit') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(slabTags, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });

  // line 5: activations, not counted yet, growing with batch size and sequence length
  tl.tween(cam, { x: 600, y: 285, k: 0.87 }, { at: voice.at(5), dur: 1.2, ease: ease.move });
  tl.tween(nofit, 0, { at: voice.at(5) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(act, 1, { at: voice.on(5, 'activation') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(arrB, 1, { at: voice.on(5, 'batch size'), dur: 0.4, ease: ease.enter });
  tl.tween(actGrow, 1, { at: voice.on(5, 'batch size'), dur: 0.8, ease: ease.move });
  tl.tween(arrS, 1, { at: voice.on(5, 'sequence length'), dur: 0.4, ease: ease.enter });
  tl.tween(actGrow, 2, { at: voice.on(5, 'sequence length'), dur: 0.8, ease: ease.move });
  tl.tween(act, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(arrB, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(arrS, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.end(5) + 0.4, dur: 1.1, ease: ease.move });
  tl.tween(total, 0, { at: voice.end(5) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(sumUp, 1, { at: voice.end(5) + 0.5, dur: 1.0, ease: ease.move });

  // line 6: the wall; three axes
  tl.tween(wall, 1, { at: voice.on(6, 'wall') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(axes, 1, { at: voice.on(6, 'three basic') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(ceilLbl, 0, { at: voice.after(6, 'buy') + 0.3, dur: 0.5, ease: ease.move });

  // line 7: the three cuts in turn
  const c1 = voice.on(7, 'Cut along the data');
  const c2 = voice.on(7, 'Cut inside');
  const c3 = voice.on(7, 'cut along the depth');
  tl.tween(ceilOp, 0, { at: c1, dur: 0.5, ease: ease.move });
  tl.tween(bytesOn, 0, { at: c1, dur: 0.4, ease: ease.move });
  tl.tween(sumOn, 0, { at: c1, dur: 0.4, ease: ease.move });
  tl.tween(axisLit, [1, 0, 0], { at: c1, dur: 0.4, ease: ease.enter });
  tl.tween(items, [1, 0, 0], { at: c1, dur: 0.5, ease: ease.enter });
  tl.tween(towerK, 0.5, { at: c1, dur: 0.9, ease: ease.move });
  tl.tween(copies, 1, { at: c1 + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(cards, 1, { at: voice.on(7, 'different examples') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(cards, 0, { at: c2 - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(copies, 0, { at: c2 - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(towerK, 0.85, { at: c2 - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(axisLit, [0, 1, 0], { at: c2, dur: 0.4, ease: ease.enter });
  tl.tween(items, [1, 1, 0], { at: c2, dur: 0.5, ease: ease.enter });
  tl.tween(cutX, 1, { at: c2 + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(cutX, 0, { at: c3 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(axisLit, [0, 0, 1], { at: c3, dur: 0.4, ease: ease.enter });
  tl.tween(items, [1, 1, 1], { at: c3, dur: 0.5, ease: ease.enter });
  tl.tween(cutZ, 1, { at: c3 + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(cutZ, 0, { at: voice.on(7, 'This book'), dur: 0.8, ease: ease.move });
  tl.tween(axisLit, [1, 1, 1], { at: voice.on(7, 'This book'), dur: 0.6, ease: ease.move });
  tl.tween(towerK, 1, { at: voice.on(7, 'This book'), dur: 1.0, ease: ease.move });
  tl.tween(axes, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(items, [0, 0, 0], { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(wall, 0, { at: c1, dur: 0.5, ease: ease.move });

  // line 8: remember the tower
  tl.tween(names, [1, 0, 0, 0], { at: voice.on(8, 'weights') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(names, [1, 1, 0, 0], { at: voice.on(8, 'gradients') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(names, [1, 1, 1, 0], { at: voice.on(8, 'moments') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(names, [1, 1, 1, 1], { at: voice.on(8, 'master') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(bytesOn, 1, { at: voice.on(8, 'weights') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(brackets, 1, { at: voice.on(8, 'twelve bytes'), dur: 0.7, ease: ease.enter });
  tl.tween(dim, 1, { at: voice.on(8, 'not keeping'), dur: 0.8, ease: ease.move });

  return {
    tl, cam, turn, chip, sheets, lblLayers, lblHidden, emb, lblEmb, lift, splitL, lblAttn, lblFF, lit, counter, eq, fold,
    wTag, wNum, gibNote, ghost, drops, tagNums, header, adam, bytesOn, total, ceilY, ceilOp, ceilLbl, nofit, slabTags, sumOn, sumUp, act,
    actGrow, arrB, arrS, wall, axes, axisLit, items, copies, cards, cutX, cutZ, towerK, names, brackets, dim,
  };
}
const scene = buildScene();

// ── drawing helpers ───────────────────────────────────────────────────────

/** the chip: a thin dark die with a grid of memory cells on top that shimmer in a slow wave */
function ChipDie({ v, op, wave }: { v: View; op: number; wave: number }) {
  if (op <= 0.01) return null;
  const n = 9;
  const pad = 22;
  const cell = (CHIP - 2 * pad) / n;
  const cells = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x0 = -CHIP / 2 + pad + i * cell + 2.5;
      const z0 = -CHIP / 2 + pad + j * cell + 2.5;
      const x1 = x0 + cell - 5;
      const z1 = z0 + cell - 5;
      const p = [proj(v, x0, 0.5, z0), proj(v, x1, 0.5, z0), proj(v, x1, 0.5, z1), proj(v, x0, 0.5, z1)];
      const glow = 0.5 + 0.5 * Math.sin(wave * Math.PI * 2 * 9 - (i + j) * 0.55);
      cells.push(
        <polygon key={`${i}-${j}`} points={p.map((q) => q.join(',')).join(' ')} fill={mix('#22304a', '#3d5a85', glow)} opacity={0.9} />,
      );
    }
  return (
    <g opacity={op}>
      <Box v={v} b={{ x: 0, z: 0, w: CHIP, d: CHIP, y0: -14, h: 14, color: '#1b2230', edge: '#3a4660', rim: 0.25 }} />
      {cells}
    </g>
  );
}

/** split the boxes at height y: parts below and parts above */
function cutAt(boxes: BoxSpec[], y: number): [BoxSpec[], BoxSpec[]] {
  const lo: BoxSpec[] = [];
  const hi: BoxSpec[] = [];
  for (const b of boxes) {
    if (b.y0 + b.h <= y) lo.push(b);
    else if (b.y0 >= y) hi.push(b);
    else {
      const k = y - b.y0;
      lo.push({ ...b, h: k, bands: (b.bands ?? []).filter((q) => q < k), rim: 0 });
      hi.push({ ...b, y0: y, h: b.h - k, bands: (b.bands ?? []).filter((q) => q > k).map((q) => q - k) });
    }
  }
  return [lo, hi];
}

/** a horizontal plane at height y, w × w, as a translucent red sheet */
function Plane({ v, y, w, op, solid }: { v: View; y: number; w: number; op: number; solid: number }) {
  if (op <= 0.01) return null;
  const p = [proj(v, -w / 2, y, -w / 2), proj(v, w / 2, y, -w / 2), proj(v, w / 2, y, w / 2), proj(v, -w / 2, y, w / 2)];
  const s = p.map((q) => q.join(',')).join(' ');
  return (
    <g opacity={op}>
      <polygon points={s} fill={CEIL} fillOpacity={0.16 + 0.3 * solid} stroke="none" />
      <polygon points={s} fill="none" stroke={CEIL_LIT} strokeWidth={2.5 + 2 * solid} strokeDasharray={solid > 0.5 ? undefined : '12 8'} strokeLinejoin="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
    const turn = s.get(scene.turn);
  const theta = 0.56 + 0.13 * Math.sin(turn * Math.PI * 2 * 2.2);
  const fold = s.get(scene.fold);
  const sheets = s.get(scene.sheets);
  const emb = s.get(scene.emb);
  const lift = s.get(scene.lift);
  const splitL = s.get(scene.splitL);
  const lit = s.get(scene.lit);
  const drops = s.get(scene.drops);
  const tagNums = s.get(scene.tagNums);
  const ceilY = s.get(scene.ceilY);
  const ceilOp = s.get(scene.ceilOp);
  const wall = s.get(scene.wall);
  const copies = s.get(scene.copies);
  const cards = s.get(scene.cards);
  const cutX = s.get(scene.cutX);
  const cutZ = s.get(scene.cutZ);
  const towerK = s.get(scene.towerK);
  const names = s.get(scene.names);
  const dim = s.get(scene.dim);
  const bytesOn = s.get(scene.bytesOn);
  const actOp = s.get(scene.act);
  const actGrow = s.get(scene.actGrow);
  const axisLit = s.get(scene.axisLit);
  const axes = s.get(scene.axes);
  const items = s.get(scene.items);

  const v: View = { cx: CX, baseY: BASE - 50 * smooth(copies), theta };
  const re = rightEdge(TW, TW, theta);
  const le = leftEdge(TW, TW, theta);

  // ── the model before it folds: the loaf of sheets ──
  const loaf: BoxSpec[] = [];
  if (fold < 1) {
    for (let i = 0; i < LAYERS; i++) {
      const u = stag(sheets, i, LAYERS, 6);
      if (u <= 0) continue;
      const isLifted = i === LIFTED;
      const zc = lerp(layerZ(i), -TW / 2 + (i + 0.5) * (TW / LAYERS), fold);
      const d = lerp(SHEET_T, TW / LAYERS, fold);
      const h = lerp(SHEET_H, H[0], fold) * smooth(u);
      const litU = clamp01(lit * (LAYERS + 4) - (LAYERS - 1 - i));
      const color = mix('#2a4f7a', WEIGHTS_LIT, Math.max(litU, fold));
      const y0 = isLifted ? LIFT * smooth(lift) : 0;
      if (isLifted && splitL > 0.001) {
        const gp = 18 * splitL;
        loaf.push({ x: -60 - gp, z: zc, w: 60, d, y0, h, color: mix(color, '#7fc0ff', splitL), opacity: 0.95, rim: 0.4 });
        loaf.push({ x: 30 + gp, z: zc, w: 120, d, y0, h, color: mix(color, '#2f7fd0', splitL), opacity: 0.95, rim: 0.4 });
      } else {
        loaf.push({ x: 0, z: zc, w: TW, d, y0, h, color, opacity: 0.9, rim: 0.35 });
      }
    }
    if (emb > 0.001) {
      const embLit = s.get(scene.lblEmb);
      loaf.push({
        x: 0,
        z: lerp(EMB_Z, TW / 2 - 2, fold),
        w: lerp(EMB_W, TW, fold),
        d: lerp(SHEET_T + 2, 4, fold),
        y0: 0,
        h: lerp(EMB_H, H[0], fold) * smooth(Math.min(emb, 1)),
        color: mix('#2c6f8f', '#7fd4ff', Math.max(embLit, lit > 0 ? 1 : 0, fold)),
        opacity: 0.95,
        rim: 0.5,
      });
    }
  }

  // ── the tower ──
  const gibsNow = GIBS.map((gb, i) => (i === 0 ? (fold >= 1 ? gb : 0) : gb * (i === 0 ? 1 : 1)));
  const dropY = drops.map((d) => (1 - d) * 140);
  const towerOps = [fold >= 1 ? 1 : 0, ...drops.map((d) => clamp01(d * 2.5))];
  const k = towerK;
  const build = (x: number, z: number, ops: number[], kk: number): BoxSpec[] => {
    const out: BoxSpec[] = [];
    const base = towerBoxes({ scale: SCALE * kk, gibs: gibsNow, w: TW * kk, d: TW * kk, x, z, opacity: ops });
    base.forEach((b, i) => {
      if (i > 0) b.y0 += dropY[i - 1] * kk;
      b.color = mix(b.color, '#20283a', dim * 0.35);
      // the three cuts: halves along x (inside each matrix), quarters along z (by depth)
      const nx = cutX > 0.001 ? 2 : 1;
      const nz = cutZ > 0.001 ? 4 : 1;
      const gx = 26 * cutX * kk;
      const gz = 30 * cutZ * kk;
      for (let a = 0; a < nx; a++)
        for (let c = 0; c < nz; c++) {
          const w = b.w / nx;
          const d = b.d / nz;
          out.push({
            ...b,
            w,
            d,
            x: b.x - b.w / 2 + w * (a + 0.5) + (a - (nx - 1) / 2) * gx,
            z: b.z - b.d / 2 + d * (c + 0.5) + (c - (nz - 1) / 2) * gz,
          });
        }
    });
    return out;
  };
  const tower = build(0, 0, towerOps, k);
  const towerTop = (Y0[3] + H[3]) * k;

  // copies for the data cut: three more towers slide out to the sides
  // slots along the screen's horizontal: world (x, z) = X · (cos θ, sin θ)
  const slotW = (X: number): [number, number] => [X * Math.cos(theta), X * Math.sin(theta)];
  const copyBoxes: BoxSpec[][] =
    copies > 0.001
      ? COPY_X.map((X) => {
          const [x, z] = slotW(X * smooth(copies));
          return build(x, z, towerOps.map((o) => o * clamp01(copies * 1.5)), k);
        })
      : [];

  const [lo, hi] = ceilOp > 0.01 ? cutAt(tower, ceilY) : [tower, []];
  // the part above the ceiling glows red once the ceiling is in place
  const over = ceilOp * clamp01((TOWER_H + 150 - ceilY) / (TOWER_H + 150 - CEIL_H));
  hi.forEach((b) => {
    b.edge = mix(shade(b.color, 1.35), CEIL_LIT, over);
  });

  const camS = s.get(scene.cam);
  const tagX = CX + le.dx - 26;
  const slabMid = (i: number) => BASE - (Y0[i] + H[i] / 2) + le.dz;

  // label helpers
  const wTag = s.get(scene.wTag);
  const wNum = s.get(scene.wNum);
  const slabTags = s.get(scene.slabTags);
  const header = s.get(scene.header);

  // activations box above the tower
  const actH = 46 + 38 * actGrow;

  return (
    <Camera {...camS}>
      <defs>
        <radialGradient id={`${ID}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3b6fb0" stopOpacity={0.28} />
          <stop offset="100%" stopColor="#3b6fb0" stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* a soft pool of light under the hero */}
      <ellipse cx={CX} cy={BASE - 150} rx={420} ry={330} fill={`url(#${ID}-glow)`} opacity={s.get(scene.chip)} />

      <ChipDie v={v} op={s.get(scene.chip)} wave={turn} />
      <Txt x={CX + leftEdge(CHIP, CHIP, theta).dx - 14} y={BASE + leftEdge(CHIP, CHIP, theta).dz + 30} size={26} anchor="end" color={DIM} opacity={s.get(scene.chip)}>
        one chip
      </Txt>

      {/* copies behind/around */}
      {copyBoxes.map((bx, i) => (
        <g key={i}>
          <Boxes v={v} boxes={bx} />
        </g>
      ))}

      <Boxes v={v} boxes={loaf} />
      <Boxes v={v} boxes={lo} />
      <Plane v={v} y={ceilY} w={330} op={ceilOp} solid={wall} />
      <Boxes v={v} boxes={hi} />

      {/* the ghost: eight times the weights */}
      {s.get(scene.ghost) > 0.01 && (
        <g>
          <Box
            v={v}
            b={{ x: 0, z: 0, w: TW, d: TW, y0: H[0], h: (TOWER_H - H[0]) * smooth(s.get(scene.ghost)), color: SOFT, ghost: true, opacity: 0.75 * s.get(scene.ghost) }}
          />
          <Txt x={CX + re.dx + 24} y={BASE - TOWER_H * smooth(s.get(scene.ghost)) + re.dz + 20} size={56} weight={800} color={INK} opacity={s.get(scene.ghost)}>
            × 8
          </Txt>
        </g>
      )}

      {/* line 0 labels */}
      <Txt x={CX + 160} y={BASE - SHEET_H - 50} size={30} opacity={s.get(scene.lblLayers)} color={INK}>
        32 layers
      </Txt>
      <Txt x={CX - 235} y={BASE - SHEET_H - 60} size={28} opacity={s.get(scene.lblHidden)} color={SOFT} anchor="middle">
        hidden size 4,096
      </Txt>
      {s.get(scene.lblHidden) > 0.01 &&
        (() => {
          // a dimension line along the top front edge of the back sheet
          const a = proj(v, -TW / 2, SHEET_H + 14, layerZ(0));
          const b = proj(v, TW / 2, SHEET_H + 14, layerZ(0));
          return (
            <g opacity={s.get(scene.lblHidden)}>
              <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={SOFT} strokeWidth={2} />
              <line x1={a[0]} y1={a[1] - 7} x2={a[0]} y2={a[1] + 7} stroke={SOFT} strokeWidth={2} />
              <line x1={b[0]} y1={b[1] - 7} x2={b[0]} y2={b[1] + 7} stroke={SOFT} strokeWidth={2} />
              <line x1={a[0] - 4} y1={a[1] - 10} x2={CX - 235} y2={BASE - SHEET_H - 50} stroke={SOFT} strokeWidth={1} opacity={0.5} />
            </g>
          );
        })()}
      {(() => {
        const p = proj(v, EMB_W / 2, EMB_H / 2, EMB_Z);
        const op = smooth(Math.min(emb, 1)) * (1 - fold);
        const showVocab = op * (1 - s.get(scene.lblEmb));
        return (
          <>
            <Txt x={p[0] + 22} y={p[1] + 10} size={28} color={SOFT} opacity={showVocab}>
              vocabulary 32,000 words
            </Txt>
            <Txt x={p[0] + 22} y={p[1] + 10} size={28} color={INK} opacity={op * s.get(scene.lblEmb)}>
              embedding <tspan fontWeight={800} fill="#7fd4ff">131 M</tspan>
            </Txt>
          </>
        );
      })()}
      <Txt x={CX - 235} y={BASE - SHEET_H - 108} size={24} color={DIM} anchor="middle" opacity={smooth(sheets) * (1 - fold) * (1 - s.get(scene.lblEmb))}>
        an example model
      </Txt>
      {(() => {
        const yTop = LIFT * smooth(lift) + SHEET_H;
        const l = proj(v, -TW / 2 - 18 * splitL, LIFT + SHEET_H / 2, layerZ(LIFTED));
        const r = proj(v, TW / 2 + 18 * splitL, LIFT + SHEET_H / 2, layerZ(LIFTED));
        return (
          <>
            <Txt x={l[0] - 20} y={l[1] - 4} size={28} anchor="end" color={SOFT} opacity={s.get(scene.lblAttn)}>
              attention
            </Txt>
            <Txt x={l[0] - 20} y={l[1] + 34} size={34} anchor="end" weight={800} color="#9fd0ff" opacity={s.get(scene.lblAttn)}>
              67 M
            </Txt>
            <Txt x={r[0] + 20} y={r[1] - 4} size={28} color={SOFT} opacity={s.get(scene.lblFF)}>
              feed-forward
            </Txt>
            <Txt x={r[0] + 20} y={r[1] + 34} size={34} weight={800} color="#6fb0f0" opacity={s.get(scene.lblFF)}>
              134 M
            </Txt>
            <Txt x={proj(v, 0, yTop, layerZ(LIFTED))[0]} y={proj(v, 0, yTop, layerZ(LIFTED))[1] - 22} size={24} anchor="middle" color={DIM} opacity={Math.min(s.get(scene.lblAttn), smooth(lift))}>
              one layer
            </Txt>
          </>
        );
      })()}

      {/* the counter */}
      {(() => {
        const op = s.get(scene.counter);
        if (op <= 0.01) return null;
        const n = lit <= 0 ? EMBED : EMBED + Math.min(LAYERS, Math.floor(lit * (LAYERS + 0.999))) * PER_LAYER;
        const shown = lit >= 1 ? '6.6 B' : fmtCount(n);
        return (
          <g opacity={op}>
            <Txt x={1040} y={170} size={104} weight={800} anchor="middle" family={mono}>
              {shown}
            </Txt>
            <Txt x={1040} y={214} size={30} anchor="middle" color={SOFT}>
              parameters
            </Txt>
            <Txt x={1040} y={246} size={22} anchor="middle" color={DIM}>
              each one a learned number
            </Txt>
            <Txt x={1040} y={300} size={24} anchor="middle" color={SOFT} family={mono} opacity={s.get(scene.eq)}>
              131 M + 32 × (67 M + 134 M)
            </Txt>
          </g>
        );
      })()}
      <Txt x={1010} y={90} size={28} anchor="middle" color={DIM} opacity={header * (1 - copies)}>
        6.57 B parameters
      </Txt>

      {/* line 2: weights tag */}
      {(() => {
        const y = slabMid(0);
        return (
          <g opacity={wTag * slabTags}>
            <Txt x={tagX} y={y + 10} size={28} anchor="end" color={WEIGHTS_LIT}>
              {wNum > 0.01 ? (
                <>
                  weights <tspan fontWeight={800} fill={INK}>12 GiB</tspan>
                </>
              ) : (
                'weights'
              )}
            </Txt>
          </g>
        );
      })()}
      <Txt x={tagX} y={slabMid(0) - 30} size={22} anchor="end" color={DIM} opacity={wTag * (1 - s.get(scene.drops)[0])}>
        2 bytes each
      </Txt>
      <Txt x={1010} y={500} size={22} anchor="middle" color={DIM} opacity={s.get(scene.gibNote)}>
        GiB = 2³⁰ bytes, a bit more than a GB
      </Txt>

      {/* line 3: the other tags */}
      {[1, 2, 3].map((i) => {
        const op = clamp01(drops[i - 1] * 2) * slabTags;
        const num = ['12 GiB', '49 GiB', '24 GiB'][i - 1];
        return (
          <Txt key={i} x={tagX} y={slabMid(i) + 10 + dropY[i - 1] * -1} size={28} anchor="end" color={SLABS[i].lit} opacity={op}>
            {SLABS[i].name}
            {tagNums[i - 1] > 0.01 && (
              <tspan fontWeight={800} fill={INK} opacity={tagNums[i - 1]}>
                {' '}
                {num}
              </tspan>
            )}
          </Txt>
        );
      })}
      <Txt x={tagX} y={slabMid(2) + 44} size={22} anchor="end" color={DIM} opacity={s.get(scene.adam)}>
        Adam's two running notes
      </Txt>

      {/* bytes per parameter, written on each slab's front face */}
      {bytesOn > 0.01 &&
        SLABS.map((sl, i) => {
          if (k < 0.99) return null;
          const p = proj(v, 0, Y0[i] + H[i] / 2, TW / 2);
          const pr = proj(v, TW / 2, Y0[i] + H[i] / 2, 0);
          const x = (p[0] + pr[0]) / 2 + 22;
          const y = (p[1] + pr[1]) / 2 + 9;
          return (
            <Txt key={i} x={x} y={y} size={i >= 2 ? 32 : 26} weight={800} anchor="middle" color={INK} opacity={bytesOn * (1 - 0.3 * dim)}>
              {`${sl.bytes} B`}
            </Txt>
          );
        })}

      {/* line 4: the total */}
      {(() => {
        const op = s.get(scene.total);
        const ob = s.get(scene.sumOn);
        return (
          <>
            <Txt x={1030} y={lerp(330, 100, s.get(scene.sumUp))} size={40} weight={800} anchor="middle" color={INK} opacity={ob} family={mono}>
              16 bytes
            </Txt>
            <Txt x={1030} y={lerp(330, 100, s.get(scene.sumUp)) + 34} size={26} anchor="middle" color={SOFT} opacity={ob}>
              per parameter
            </Txt>
            <Txt x={1030} y={480} size={110} weight={800} anchor="middle" opacity={op} family={mono}>
              98 GiB
            </Txt>
            <Txt x={1030} y={520} size={24} anchor="middle" color={DIM} opacity={op}>
              in all
            </Txt>
          </>
        );
      })()}
      {(() => {
        const op = s.get(scene.ceilLbl);
        const p = proj(v, 165, CEIL_H, 165);
        const pr = proj(v, 165, CEIL_H, -165);
        const x = Math.max(p[0], pr[0]) + 20;
        const y = BASE - CEIL_H + 62;
        return (
          <>
            <Txt x={x} y={y - 22} size={26} color={CEIL_LIT} opacity={op}>
              chip memory
            </Txt>
            <Txt x={x} y={y + 16} size={34} weight={800} color={CEIL_LIT} opacity={op}>
              80 GB = 74.5 GiB
            </Txt>
          </>
        );
      })()}
      <Txt x={CX + re.dx + 26} y={BASE - TOWER_H + 40} size={40} weight={800} color={CEIL_LIT} opacity={s.get(scene.nofit)}>
        does not fit
      </Txt>

      {/* line 5: activations */}
      {actOp > 0.01 && (
        <g>
          <Box v={v} b={{ x: 0, z: 0, w: TW, d: TW, y0: TOWER_H + 44, h: actH, color: '#cfd8e6', ghost: true, opacity: actOp }} />
          <Txt x={CX} y={BASE - TOWER_H - 44 - actH / 2 + 14} size={44} weight={800} anchor="middle" color={INK} opacity={actOp}>
            ?
          </Txt>
          <Txt x={CX - 150} y={BASE - TOWER_H - 44 - actH / 2 - 6} size={30} anchor="end" color={INK} opacity={actOp}>
            activations
          </Txt>
          <Txt x={CX - 150} y={BASE - TOWER_H - 44 - actH / 2 + 28} size={24} anchor="end" color={DIM} opacity={actOp}>
            not counted yet
          </Txt>
          {[
            { op: s.get(scene.arrB), dx: 135, label: 'batch size' },
            { op: s.get(scene.arrS), dx: 170, label: 'sequence length' },
          ].map((a, i) =>
            a.op > 0.01 ? (
              <g key={i} opacity={a.op}>
                <line x1={CX + a.dx} y1={BASE - TOWER_H - 30} x2={CX + a.dx} y2={BASE - TOWER_H - 44 - actH - 6} stroke={INK} strokeWidth={3} />
                <polygon
                  points={`${CX + a.dx - 9},${BASE - TOWER_H - 44 - actH} ${CX + a.dx + 9},${BASE - TOWER_H - 44 - actH} ${CX + a.dx},${BASE - TOWER_H - 44 - actH - 18}`}
                  fill={INK}
                />
                <Txt x={CX + 200} y={BASE - TOWER_H - 44 - actH + 14 + i * 38} size={26} color={SOFT}>
                  {a.label}
                </Txt>
              </g>
            ) : null,
          )}
        </g>
      )}

      {/* line 6–7: three axes */}
      <Txt x={900} y={214} size={30} color={SOFT} opacity={axes}>
        <tspan fontSize={72} fontWeight={800} fill={INK} fontFamily={mono}>3</tspan> basic cuts
      </Txt>
      {['data', 'inside each matrix', 'depth, layer by layer'].map((nm, i) => {
        const u = items[i];
        if (u <= 0.01) return null;
        const litU = axisLit[i];
        const y = 292 + i * 76;
        return (
          <g key={i} opacity={u * (0.45 + 0.55 * litU)} transform={`translate(${(1 - u) * 20},0)`}>
            <Txt x={900} y={y + 12} size={44} weight={800} color={INK} family={mono}>
              {`${i + 1}`}
            </Txt>
            <Txt x={945} y={y + 8} size={30} weight={650} color={INK}>
              {nm}
            </Txt>
          </g>
        );
      })}

      {/* line 7: example cards for the data cut */}
      {cards > 0.01 &&
        [0, ...COPY_X].map((X, i) => {
          const [wx, wz] = slotW(X * smooth(copies));
          const p = proj(v, wx, 0, wz);
          const u = stag(cards, i, 4, 1.5);
          return (
            <g key={i} opacity={u} transform={`translate(${p[0] - 36},${p[1] + 44 - 30 * (1 - u)})`}>
              {[0, 1, 2].map((c) => (
                <rect key={c} x={c * 8} y={-c * 6} width={60} height={40} rx={6} fill={mix('#e9eef6', ['#5aa9e6', '#e0b030', '#d9648c', '#2aa5a0'][i], 0.35)} stroke="#0a0e1a" strokeWidth={1.5} />
              ))}
              {i === 3 && (
                <Txt x={86} y={26} size={24} color={SOFT}>
                  different examples
                </Txt>
              )}
            </g>
          );
        })}

      {/* line 8: names and brackets */}
      {[0, 1, 2, 3].map((i) =>
        names[i] > 0.01 ? (
          <Txt key={i} x={tagX} y={slabMid(i) + 10} size={30} anchor="end" color={SLABS[i].lit} opacity={names[i]}>
            {SLABS[i].name}
          </Txt>
        ) : null,
      )}
      {(() => {
        const op = s.get(scene.brackets);
        if (op <= 0.01) return null;
        const x = CX + re.dx + 28;
        const yTop = (i: number) => BASE - (Y0[i] + H[i]) + re.dz;
        const yBot = (i: number) => BASE - Y0[i] + re.dz;
        return (
          <g opacity={op}>
            <path d={`M ${x} ${yTop(3) + 4} h 14 V ${yBot(2) - 4} h -14`} fill="none" stroke={SOFT} strokeWidth={2.5} />
            <Txt x={x + 32} y={(yTop(3) + yBot(2)) / 2 - 6} size={32} weight={700} color={INK}>
              optimizer
            </Txt>
            <Txt x={x + 32} y={(yTop(3) + yBot(2)) / 2 + 34} size={40} weight={800} color={INK} family={mono}>
              12 bytes
            </Txt>
            <path d={`M ${x} ${yTop(0) + 4} h 14 V ${yBot(0) - 4} h -14`} fill="none" stroke={SOFT} strokeWidth={2.5} />
            <Txt x={x + 32} y={yTop(0) + 34} size={30} weight={700} color={WEIGHTS_LIT}>
              model <tspan fontWeight={800} fill={INK}>2 bytes</tspan>
            </Txt>
          </g>
        );
      })()}
      {dim > 0.01 &&
        [0, 1, 2, 3].map((i) => {
          const p = proj(v, -TW / 2, Y0[i] + H[i] / 2, 0);
          const pz = proj(v, 0, Y0[i] + H[i] / 2, TW / 2);
          const x = (p[0] + pz[0]) / 2;
          const y = (p[1] + pz[1]) / 2 + 12;
          return (
            <Txt key={i} x={x} y={y + (1 - dim) * 10} size={i >= 2 ? 40 : 30} weight={800} anchor="middle" color={INK} opacity={dim * (0.75 + 0.25 * bump((turn * 40 + i * 0.25) % 1))}>
              ?
            </Txt>
          );
        })}
    </Camera>
  );
}

export const vizScene = () => scene;

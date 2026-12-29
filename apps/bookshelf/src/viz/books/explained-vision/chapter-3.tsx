// Computer Vision, chapter 3: one sheet holds a hollow square; each layer paints its answer onto it — edge stripes,
// then four corner glows, then one blazing "square" cell — and the sheet pulls apart into a ladder of layers.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import type { ReactNode } from 'react';
import recording from './chapter-3.voice.json';
import {
  CastDefs,
  CellGrid,
  DIM,
  FIRE,
  FLASH,
  INK,
  METER,
  Meter,
  NET_CLEAN,
  PIX1,
  Plate,
  RING,
  SOFT,
  StageGlow,
  Stamp,
  TEAL_LIT,
  TAPS,
  Txt,
  VIOLET,
  WIN,
  WindowBox,
  bump,
  clamp01,
  fireColor,
  fmt,
  lerp,
  pixColor,
  popIn,
  smooth,
} from './cast';
import type { Grid } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-vision-3';

// ── the sheet ──────────────────────────────────────────────────────────────
const SX = 432;
const SY = 58;
const SC = 34;
const N = 14;
const V = NET_CLEAN.v;
const H = NET_CLEAN.h;
const RAW = NET_CLEAN.cornerRaw;
const CLEAN = NET_CLEAN.corner;
const SHAPE = NET_CLEAN.shape;
const TEAL_V = '#2dd4bf';
const RAW_LEVELS = [...new Set(RAW.flat().filter((v) => v > 0.01).map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b);

/** the shape map on the right */
const HX = 966;
const HY = 268;
const HC = 72;
/** template stops, row by row */
const STOPS: [number, number][] = [];
for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) STOPS.push([a, b]);

interface Sheet {
  x: number;
  y: number;
  c: number;
}

/** the corner map painted on a sheet: one glow per corner cell, at the pixel it is centred on */
function CornerGlows({ uid, sh, map, alpha = 1, key0 }: { uid: string; sh: Sheet; map: Grid; alpha?: number; key0: string }) {
  if (alpha <= 0.01) return null;
  const out: ReactNode[] = [];
  map.forEach((row, i) =>
    row.forEach((v, j) => {
      if (v < 0.02) return;
      const cx = sh.x + (j + 2.5) * sh.c;
      const cy = sh.y + (i + 2.5) * sh.c;
      const r = sh.c * 0.5 * (0.35 + 0.65 * v);
      out.push(
        <circle key={`${key0}h${i}-${j}`} cx={cx} cy={cy} r={r * 2.6} fill={`url(#${uid}-whalo)`} opacity={v * alpha} />,
        <circle key={`${key0}c${i}-${j}`} cx={cx} cy={cy} r={r} fill="#ffffff" opacity={(0.35 + 0.65 * v) * alpha} />,
      );
    }),
  );
  return <g>{out}</g>;
}

/** an edge map painted on a sheet: each edge cell sits on the pixel it is centred on */
function EdgeStripes({ sh, map, color, alpha = 1, reveal = 1 }: { sh: Sheet; map: Grid; color: string; alpha?: number; reveal?: number }) {
  if (alpha <= 0.01) return null;
  const out: ReactNode[] = [];
  map.forEach((row, i) =>
    row.forEach((v, j) => {
      if (v < 0.02 || i > reveal * 12) return;
      const inset = sh.c * 0.12;
      out.push(<rect key={`${i}-${j}`} x={sh.x + (j + 1) * sh.c + inset} y={sh.y + (i + 1) * sh.c + inset} width={sh.c - 2 * inset} height={sh.c - 2 * inset} rx={sh.c * 0.15} fill={color} opacity={(0.25 + 0.75 * v) * alpha} />);
    }),
  );
  return <g>{out}</g>;
}

// ── timeline ───────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: letters, a stack of sheets, a word
  const sheet = tl.channel('sheet', 0);
  const strokes = tl.channel('strokes', 0); // 0 scattered, 1 in a row, 2 a hollow square
  const strokeOn = tl.channel('strokeOn', 0);
  const behind = tl.channel('behind', 0);
  const letters = tl.channel('letters', 0);
  const words = tl.channel('words', 0);
  tl.tween(sheet, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(strokeOn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(strokes, 1, { at: voice.on(0, 'alphabet') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(letters, 1, { at: voice.on(0, 'alphabet'), dur: 0.5, ease: ease.enter });
  tl.tween(behind, 1, { at: voice.on(0, 'stack') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(strokes, 2, { at: voice.on(0, 'spelling') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(words, 1, { at: voice.on(0, 'shapes') - 0.05, dur: 0.5, ease: ease.enter });

  // line 1: the raw material, 14 × 14 pixels
  const pix = tl.channel('pix', 0);
  const pixLabels = tl.channel('pixLabels', 0);
  const nums = tl.channel('nums', 0);
  tl.tween(letters, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(words, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(behind, 0, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(pix, 1, { at: voice.on(1, 'hollow') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(strokeOn, 0, { at: voice.on(1, 'hollow') + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(pixLabels, 1, { at: voice.on(1, 'hollow'), dur: 0.6, ease: ease.enter });
  tl.tween(nums, 1, { at: voice.on(1, 'pixels') - 0.05, dur: 0.6, ease: ease.pop });

  // line 2: layer one paints two edge maps onto the sheet
  const layer = tl.channel('layer', 0); // which layer the label names, stepping 1..3
  const layerOn = tl.channel('layerOn', 0);
  const vMap = tl.channel('vMap', 0);
  const hMap = tl.channel('hMap', 0);
  tl.tween(nums, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(pixLabels, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.set(layer, 1, voice.on(2, 'Layer') - 0.1);
  tl.tween(layerOn, 1, { at: voice.on(2, 'Layer') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vMap, 1, { at: voice.on(2, 'vertical') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(hMap, 1, { at: voice.on(2, 'horizontal') - 0.1, dur: 0.9, ease: ease.move });

  // line 3: layer two reads the maps; a window; straight wall 0.00, corner 1.00
  const pixOff = tl.channel('pixOff', 0);
  const win = tl.channel('win', { i: 5, j: 1 });
  const winOn = tl.channel('winOn', 0);
  const readout = tl.channel('readout', 0); // 0 none, 1 the wall, 2 the corner
  const rawOn = tl.channel('rawOn', 0);
  tl.set(layer, 2, voice.on(3, 'Layer') - 0.1);
  tl.tween(pixOff, 1, { at: voice.on(3, 'never') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(winOn, 1, { at: voice.on(3, 'reads') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(readout, 1, { at: voice.on(3, 'fires') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(win, { i: 1, j: 1 }, { at: voice.on(3, 'share') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(readout, 2, { at: voice.on(3, 'share') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(rawOn, 1, { at: voice.on(3, 'window') - 0.1, dur: 1.2, ease: ease.move });

  // line 4: smeared; a threshold; only the confident hits
  const smear = tl.channel('smear', 0);
  const ruler = tl.channel('ruler', 0);
  const cut = tl.channel('cut', 0);
  const relu = tl.channel('relu', 0);
  tl.tween(winOn, 0, { at: voice.at(4) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(readout, 3, { at: voice.at(4) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(vMap, 0, { at: voice.on(4, 'smeared') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(hMap, 0, { at: voice.on(4, 'smeared') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(smear, 1, { at: voice.on(4, 'smeared') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(ruler, 1, { at: voice.on(4, 'near'), dur: 0.6, ease: ease.enter });
  tl.tween(cut, 1, { at: voice.on(4, 'threshold') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(relu, 1, { at: voice.on(4, 'confident') - 0.05, dur: 0.5, ease: ease.enter });
  const cutLab = tl.channel('cutLab', 0);
  tl.tween(cutLab, 1, { at: voice.on(4, 'threshold') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cutLab, 0, { at: voice.on(5, 'strongest') - 0.4, dur: 0.4, ease: ease.move });

  // line 5: four clusters; this unit written by hand
  const tags = tl.channel('tags', 0);
  const card = tl.channel('card', 0);
  const stamp = tl.channel('stamp', 0);
  const learn = tl.channel('learn', 0);
  tl.tween(ruler, 0, { at: voice.at(5) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(relu, 0, { at: voice.at(5) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(tags, 1, { at: voice.on(5, 'Four') - 0.05, dur: 1.0, ease: ease.linear });
  const cardL2 = tl.channel('cardL2', 0);
  const cardL3 = tl.channel('cardL3', 0);
  tl.tween(stamp, 1, { at: voice.on(5, 'wrote') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(card, 1, { at: voice.on(5, 'strongest') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cardL2, 1, { at: voice.on(5, 'times') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(cardL3, 1, { at: voice.on(5, 'then') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(learn, 1, { at: voice.on(5, 'then') - 0.05, dur: 0.5, ease: ease.enter });

  // line 6: layer three: one template, four taps, nine stops
  const tmpl = tl.channel('tmpl', 0);
  const stop = tl.channel('stop', 0); // 0..9; stop k is STOPS[k]
  const shapeOn = tl.channel('shapeOn', 0);
  tl.tween(card, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(cardL2, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(cardL3, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(stamp, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(learn, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(tags, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.move });
  tl.set(layer, 3, voice.on(6, 'Layer') - 0.1);
  const sub3 = tl.channel('sub3', 0);
  tl.tween(sub3, 1, { at: voice.on(6, 'four') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tmpl, 1, { at: voice.on(6, 'corners') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(shapeOn, 1, { at: voice.on(6, 'One') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(stop, 8.999, { at: voice.on(6, 'One') - 0.05, dur: 2.7, ease: ease.linear });

  // line 7: the centre blazes; the rest stays dim; square is one number
  const blaze = tl.channel('blaze', 0);
  const dimRest = tl.channel('dimRest', 0);
  const meter = tl.channel('meter', 0);
  const back = tl.channel('back', 0); // template returns to the centre stop
  tl.tween(back, 1, { at: voice.at(7) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(blaze, 1, { at: voice.on(7, 'blazes') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(dimRest, 1, { at: voice.on(7, 'everything') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(meter, 1, { at: voice.on(7, 'square') - 0.1, dur: 1.0, ease: ease.move });

  // line 8: pull back into a row of four sheets, each sees a wider window
  const row = tl.channel('row', 0);
  const names = tl.channel('names', 0); // 0..4, one by one
  const wide = tl.channel('wide', 0);
  tl.tween(row, 1, { at: voice.on(8, 'Pull') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(names, 1, { at: voice.on(8, 'pixels') - 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(names, 2, { at: voice.on(8, 'edges') - 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(names, 3, { at: voice.on(8, 'corners') - 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(names, 4, { at: voice.on(8, 'shape') - 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(wide, 1, { at: voice.on(8, 'wider') - 0.1, dur: 1.4, ease: ease.linear });

  // line 9: the toy ladder and a trained network's taller one
  const ladder = tl.channel('ladder', 0);
  const rungs = tl.channel('rungs', 0); // trained rungs lit, 0..5
  const arrows = tl.channel('arrows', 0);
  tl.tween(ladder, 1, { at: voice.at(9) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(rungs, 3, { at: voice.at(9) + 0.3, dur: 1.2, ease: ease.linear });
  tl.tween(rungs, 4, { at: voice.on(9, 'textures') - 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(rungs, 5, { at: voice.on(9, 'dog') - 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(arrows, 1, { at: voice.on(9, 'stacking') - 0.05, dur: 1.2, ease: ease.linear });

  // line 10: the four sheets draw together into a stack; maps read maps
  const stack = tl.channel('stack', 0);
  const upArrows = tl.channel('upArrows', 0);
  const lightUp = tl.channel('lightUp', 0);
  tl.tween(stack, 1, { at: voice.on(10, 'feature') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(upArrows, 1, { at: voice.on(10, 'composition') - 0.05, dur: 1.0, ease: ease.draw });
  const reading = tl.channel('reading', 0);
  tl.tween(reading, 1, { at: voice.on(10, 'detectors') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(lightUp, 3, { at: voice.on(10, 'detectors') - 0.05, dur: 1.6, ease: ease.linear });

  return {
    tl, cam, life, sheet, strokes, strokeOn, behind, letters, words, pix, pixLabels, nums, layer, layerOn, vMap, hMap,
    pixOff, win, winOn, readout, rawOn, smear, ruler, cut, relu, tags, card, stamp, learn, tmpl, stop, shapeOn, blaze,
    dimRest, meter, back, row, names, wide, ladder, rungs, arrows, stack, upArrows, lightUp, cutLab, cardL2, cardL3,
    sub3, reading,
  };
}
const scene = buildScene();

// ── geometry for line 0's strokes ──────────────────────────────────────────
type R4 = [number, number, number, number];
const STROKE_FINAL: R4[] = [
  [SX + 3 * SC, SY + 3 * SC, SC, 8 * SC], // left wall
  [SX + 10 * SC, SY + 3 * SC, SC, 8 * SC], // right wall
  [SX + 3 * SC, SY + 3 * SC, 8 * SC, SC], // top wall
  [SX + 3 * SC, SY + 10 * SC, 8 * SC, SC], // bottom wall
];
const STROKE_ROW: R4[] = [
  [520, 230, 26, 120],
  [590, 230, 26, 120],
  [660, 277, 110, 26],
  [800, 277, 110, 26],
];
const STROKE_SCATTER: R4[] = [
  [560, 140, 26, 120],
  [800, 330, 26, 120],
  [470, 380, 110, 26],
  [720, 170, 110, 26],
];
const lerpR = (a: R4, b: R4, u: number): R4 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)];

/** where the four sheets go in the row, the ladder and the stack */
const ROW_SHEETS: Sheet[] = [0, 1, 2, 3].map((k) => ({ x: 124 + k * 270, y: 150, c: 15 }));
const LADDER_SHEETS: Sheet[] = [0, 1, 2, 3].map((k) => ({ x: 200, y: 520 - k * 104 - 49, c: 7 }));
const SHEET_NAMES = ['pixels', 'edges', 'corners', 'shape'];
const WIDE_TEXT = ['pixels', 'edges: sees 3', 'corners: 3 + 2 = 5', 'shape: 5 + 7 = 12'];

/** what each of the four sheets shows */
function SheetBody({ sh, k, glow = 0 }: { sh: Sheet; k: number; glow?: number }) {
  const body: ReactNode[] = [];
  if (k === 0) body.push(<CellGrid key="p" x={sh.x} y={sh.y} cell={sh.c} grid={RING} color={pixColor} gap={Math.max(1, sh.c * 0.08)} rx={sh.c * 0.1} />);
  if (k === 1)
    body.push(
      <g key="e">
        <EdgeStripes sh={sh} map={V} color={TEAL_V} />
        <EdgeStripes sh={sh} map={H} color={VIOLET} />
      </g>,
    );
  if (k === 2) body.push(<CornerGlows key="c" uid={UID} sh={sh} map={CLEAN} key0="s" />);
  if (k === 3) {
    // the shape map, each cell where its template's middle sits; the centre one is the square
    SHAPE.forEach((row, i) =>
      row.forEach((v, j) => {
        const cx = sh.x + (i === 1 && j === 1 ? 7 : j + 6) * sh.c;
        const cy = sh.y + (i === 1 && j === 1 ? 7 : i + 6) * sh.c;
        const s = i === 1 && j === 1 ? sh.c * 2.2 : sh.c * 0.9;
        const x = sh.x + (j + 5.5) * sh.c;
        const y = sh.y + (i + 5.5) * sh.c;
        body.push(<rect key={`s${i}-${j}`} x={x} y={y} width={sh.c * 0.94} height={sh.c * 0.94} rx={sh.c * 0.15} fill={fireColor(v)} />);
        if (i === 1 && j === 1) body.push(<circle key="sc" cx={cx} cy={cy} r={s * 1.6} fill={`url(#${UID}-whalo)`} />);
      }),
    );
  }
  return (
    <g>
      <Plate uid={UID} x={sh.x} y={sh.y} w={N * sh.c} h={N * sh.c} pad={Math.max(4, sh.c * 0.35)} rim={glow > 0.01 ? FIRE : '#3a4a4f'} />
      {glow > 0.01 && <rect x={sh.x - 6} y={sh.y - 6} width={N * sh.c + 12} height={N * sh.c + 12} rx={10} fill={FIRE} opacity={0.18 * glow} />}
      {body}
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const life2 = life * voice.duration;
  const camBase = s.get(scene.cam);
  const cam = {
    x: camBase.x + 6 * Math.sin(life * Math.PI * 2 * 3.0),
    y: camBase.y + 4 * Math.sin(life * Math.PI * 2 * 2.2 + 1),
    k: camBase.k * (1 + 0.01 * Math.sin(life * Math.PI * 2 * 1.5)),
  };
  const nodes: ReactNode[] = [];
  const row = s.get(scene.row);
  const ladder = s.get(scene.ladder);
  const stack = s.get(scene.stack);
  const sheetU = s.get(scene.sheet);
  const bigOp = 1 - smooth(clamp01(row * 2.5));
  const sh: Sheet = { x: SX, y: SY, c: SC };

  // ── the one big sheet, lines 0–7 ──
  if (bigOp > 0.01) {
    const behind = s.get(scene.behind);
    // sheets stacked behind it: a few layers of detectors
    for (let k = 3; k >= 1; k--) {
      const u = smooth(clamp01(behind * 1.4 - (k - 1) * 0.2));
      if (u <= 0.01) continue;
      nodes.push(<Plate key={`bh${k}`} uid={UID} x={SX + 26 * k * u} y={SY - 22 * k * u} w={N * SC} h={N * SC} opacity={u * bigOp} rim={k === 3 ? '#2b5552' : '#33494c'} />);
    }
    nodes.push(<Plate key="plate" uid={UID} x={SX} y={SY} w={N * SC} h={N * SC} opacity={sheetU * bigOp} />);

    // pixels, with a few lifted to show their numbers
    const pix = s.get(scene.pix) * (1 - s.get(scene.pixOff)) * bigOp;
    const numsU = s.get(scene.nums);
    const lifted: [number, number][] = [
      [3, 3],
      [3, 7],
      [7, 10],
      [10, 5],
      [1, 1],
      [6, 6],
      [12, 9],
    ];
    if (pix > 0.01) {
      const reveal = s.get(scene.pix);
      nodes.push(
        <g key="pix" opacity={pix}>
          <CellGrid x={SX} y={SY} cell={SC} grid={RING} color={pixColor} alpha={(r, c) => clamp01(reveal * 2.2 - (r + c) / 26)} />
        </g>,
      );
      if (numsU > 0.01) {
        lifted.forEach(([r, c], i) => {
          const u = popIn(clamp01(numsU * 1.6 - i * 0.08));
          if (u <= 0.01) return;
          const v = RING[r][c];
          const k = 1 + 0.5 * u;
          const cx = SX + (c + 0.5) * SC;
          const cy = SY + (r + 0.5) * SC;
          const sz = (SC - 3) * k;
          nodes.push(
            <g key={`lift${i}`} opacity={clamp01(numsU * 2) * pix}>
              <rect x={cx - sz / 2} y={cy - sz / 2} width={sz} height={sz} rx={5} fill={pixColor(v)} stroke="#0b0f10" strokeWidth={2.5} />
              <Txt x={cx} y={cy} size={20} weight={800} fill={v > 0.5 ? '#0d1213' : '#f2f6f7'} halo={false}>
                {fmt(v)}
              </Txt>
            </g>,
          );
        });
      }
    }
    const pixLabels = s.get(scene.pixLabels) * bigOp;
    if (pixLabels > 0.01)
      nodes.push(
        <g key="pl" opacity={pixLabels}>
          <Txt x={950} y={170} size={34} anchor="start" weight={800} fill={INK}>
            14 × 14 pixels
          </Txt>
          <Txt x={950} y={222} size={26} anchor="start" fill={SOFT}>
            ring 1.00
          </Txt>
          <Txt x={950} y={258} size={26} anchor="start" fill={SOFT}>
            background 0.04
          </Txt>
          <Txt x={950} y={310} size={22} anchor="start" fill={DIM}>
            this book's own example
          </Txt>
        </g>,
      );

    // line 0's strokes
    const strokeOn = s.get(scene.strokeOn) * bigOp;
    if (strokeOn > 0.01) {
      const st = s.get(scene.strokes);
      for (let k = 0; k < 4; k++) {
        const r = st <= 1 ? lerpR(STROKE_SCATTER[k], STROKE_ROW[k], smooth(st)) : lerpR(STROKE_ROW[k], STROKE_FINAL[k], smooth(st - 1));
        nodes.push(
          <g key={`st${k}`} opacity={strokeOn}>
            <rect x={r[0] - 6} y={r[1] - 6} width={r[2] + 12} height={r[3] + 12} rx={12} fill={FIRE} opacity={0.16} />
            <rect x={r[0]} y={r[1]} width={r[2]} height={r[3]} rx={6} fill={PIX1} />
          </g>,
        );
      }
      nodes.push(
        <Txt key="letters" x={SX + 7 * SC} y={SY + 13 * SC} size={30} weight={700} fill={INK} opacity={s.get(scene.letters) * bigOp}>
          edges = the letters
        </Txt>,
        <Txt key="words" x={SX + 7 * SC} y={SY + 1.4 * SC} size={30} weight={700} fill={INK} opacity={s.get(scene.words) * bigOp}>
          shapes = the words
        </Txt>,
      );
    }

    // edge maps
    const vMap = s.get(scene.vMap) * bigOp;
    const hMap = s.get(scene.hMap) * bigOp;
    nodes.push(
      <g key="edges">
        <EdgeStripes sh={sh} map={V} color={TEAL_V} alpha={clamp01(vMap * 3)} reveal={vMap} />
        <EdgeStripes sh={sh} map={H} color={VIOLET} alpha={clamp01(hMap * 3)} reveal={hMap} />
      </g>,
    );
    if (vMap > 0.01 || hMap > 0.01)
      nodes.push(
        <g key="elab">
          <g opacity={clamp01(vMap * 2)}>
            <rect x={950} y={196} width={26} height={26} rx={5} fill={TEAL_V} />
            <Txt x={990} y={209} size={30} anchor="start" weight={700} fill={TEAL_V}>
              vertical map
            </Txt>
          </g>
          <g opacity={clamp01(hMap * 2)}>
            <rect x={950} y={250} width={26} height={26} rx={5} fill={VIOLET} />
            <Txt x={990} y={263} size={30} anchor="start" weight={700} fill={VIOLET}>
              horizontal map
            </Txt>
          </g>
        </g>,
      );

    // the layer label, top left
    const layerOn = s.get(scene.layerOn) * bigOp;
    const layer = s.get(scene.layer);
    if (layerOn > 0.01 && layer > 0) {
      const sub = ['', 'edges', 'reads maps, not pixels', 'four corners,'][layer];
      const sub2 = layer === 3 ? 'arranged like a square?' : '';
      nodes.push(
        <g key="layer" opacity={layerOn}>
          <Txt x={60} y={84} size={44} anchor="start" weight={800} fill={INK}>
            {`layer ${layer}`}
          </Txt>
          <Txt x={60} y={132} size={layer === 1 ? 32 : 26} anchor="start" weight={700} fill={layer === 1 ? SOFT : WIN} opacity={layer === 3 ? s.get(scene.sub3) : 1}>
            {sub}
          </Txt>
          {sub2 && (
            <Txt x={60} y={166} size={26} anchor="start" weight={700} fill={WIN} opacity={s.get(scene.sub3)}>
              {sub2}
            </Txt>
          )}
        </g>,
      );
    }

    // line 3: the window over the two edge maps, and what it reads
    const winOn = s.get(scene.winOn) * bigOp;
    const w = s.get(scene.win);
    if (winOn > 0.01)
      nodes.push(<WindowBox key="win" uid={UID} x={SX + (w.j + 1) * SC} y={SY + (w.i + 1) * SC} w={3 * SC} h={3 * SC} opacity={winOn} />);
    const readout = s.get(scene.readout);
    const rOp = Math.min(clamp01(readout), 1 - clamp01(readout - 2)) * bigOp;
    if (rOp > 0.01) {
      const corner = readout > 1.5;
      const hv = corner ? '1.00' : '0.00';
      nodes.push(
        <g key="ro" opacity={rOp}>
          <Txt x={950} y={350} size={24} anchor="start" fill={SOFT}>
            strongest vertical
          </Txt>
          <Txt x={950} y={382} size={24} anchor="start" fill={SOFT}>
            × strongest horizontal
          </Txt>
          <Txt x={950} y={436} size={32} anchor="start" weight={800} fill={INK}>
            <tspan fill={TEAL_V}>1.00</tspan>
            {' × '}
            <tspan fill={VIOLET}>{hv}</tspan>
            {` = ${hv}`}
          </Txt>
          <Txt x={950} y={478} size={24} anchor="start" fill={DIM}>
            {corner ? 'corner' : 'straight wall'}
          </Txt>
        </g>,
      );
    }

    // the corner map: raw, smeared, then cut at 0.6
    const rawOn = s.get(scene.rawOn);
    const cut = s.get(scene.cut);
    const smearU = s.get(scene.smear);
    if (rawOn > 0.01) {
      const shown = rawOn < 1 ? RAW.map((r, i) => r.map((v, j) => (i <= 4 && j <= 4 ? v * clamp01(rawOn * 3) : v * clamp01(rawOn * 2 - 1)))) : RAW;
      const map = cut > 0 ? shown.map((r, i) => r.map((v, j) => lerp(v, CLEAN[i][j], smooth(cut)))) : shown;
      nodes.push(<CornerGlows key="cg" uid={UID} sh={sh} map={map} alpha={bigOp * (1 - 0.0 * smearU)} key0="b" />);
    }
    // the ruler with the cut-off
    const ruler = s.get(scene.ruler) * bigOp;
    if (ruler > 0.01) {
      const rx = 300;
      const y0 = 480;
      const y1 = 200;
      const yv = (v: number) => lerp(y0, y1, v);
      const cutY = yv(0.6);
      nodes.push(
        <g key="ruler" opacity={ruler}>
          <line x1={rx} x2={rx} y1={y0} y2={y1} stroke={SOFT} strokeWidth={3} />
          {[0, 0.6, 1].map((t) => (
            <g key={t}>
              <line x1={rx - 10} x2={rx} y1={yv(t)} y2={yv(t)} stroke={SOFT} strokeWidth={3} />
              <Txt x={rx - 20} y={yv(t)} size={24} anchor="end" fill={t === 0.6 ? FLASH : SOFT} weight={700} opacity={t === 0.6 ? cut : 1}>
                {t.toFixed(1)}
              </Txt>
            </g>
          ))}
          {RAW_LEVELS.map((v, i) => {
            const below = v <= 0.6;
            const a = below ? 1 - smooth(clamp01(cut * 1.4 - 0.4)) : 1;
            return <circle key={i} cx={rx + 30 + (i % 2) * 22} cy={yv(v)} r={9} fill={below && cut > 0.3 ? FLASH : '#ffffff'} opacity={a} />;
          })}
          <line x1={rx - 8} x2={lerp(rx - 8, 380, cut)} y1={cutY} y2={cutY} stroke={FLASH} strokeWidth={4} strokeDasharray="10 6" />
          <Txt x={rx + 14} y={y0 + 40} size={24} fill={DIM}>
            corner strength
          </Txt>
        </g>,
      );
    }
    if (cut > 0.01)
      nodes.push(
        <g key="cutT" opacity={s.get(scene.cutLab) * bigOp}>
          <Txt x={950} y={170} size={28} anchor="start" weight={700} fill={FLASH}>
            cut-off we chose:
          </Txt>
          <Txt x={950} y={206} size={28} anchor="start" weight={700} fill={INK}>
            under 0.6 becomes 0
          </Txt>
          <Txt x={950} y={262} size={26} anchor="start" fill={SOFT}>
            max(0, c − 0.6) ÷ 0.4
          </Txt>
        </g>,
      );
    const relu = s.get(scene.relu) * bigOp;
    if (relu > 0.01)
      nodes.push(
        <g key="relu" opacity={relu}>
          <Txt x={950} y={330} size={24} anchor="start" fill={DIM}>
            a threshold like this
          </Txt>
          <Txt x={950} y={362} size={24} anchor="start" fill={DIM}>
            is called a ReLU
          </Txt>
        </g>,
      );

    // line 5: four tags, the hand-written unit
    const tags = s.get(scene.tags) * bigOp;
    if (tags > 0.01)
      TAPS.forEach(([i, j], k) => {
        const u = popIn(clamp01(tags * 4 - k));
        if (u <= 0.01) return;
        const cx = SX + (j + 2.5) * SC + (j < 5 ? -46 : 46);
        const cy = SY + (i + 2.5) * SC + (i < 5 ? -40 : 40);
        nodes.push(
          <g key={`tag${k}`} transform={`translate(${cx} ${cy}) scale(${u})`}>
            <circle r={20} fill="#0d1415" stroke={WIN} strokeWidth={3} />
            <Txt x={0} y={1} size={24} weight={800} fill={WIN} halo={false}>
              {k + 1}
            </Txt>
          </g>,
        );
      });
    if (tags > 0.01)
      nodes.push(
        <Txt key="fc" x={SX + 7 * SC} y={SY + 7 * SC} size={34} weight={800} fill={INK} opacity={tags}>
          four corners
        </Txt>,
      );
    const stampU = s.get(scene.stamp) * bigOp;
    if (stampU > 0.01) nodes.push(<Stamp key="stamp" x={1084} y={330} text="this unit: written by hand" size={22} opacity={stampU} rotate={-4} />);
    const card = s.get(scene.card) * bigOp;
    if (card > 0.01)
      nodes.push(
        <g key="card" opacity={card}>
          <rect x={936} y={130} width={296} height={164} rx={14} fill="#0f1617" stroke="#4a5558" strokeWidth={2} />
          <Txt x={1084} y={166} size={24} fill={SOFT}>
            strongest vertical
          </Txt>
          <Txt x={1084} y={198} size={24} fill={SOFT} opacity={s.get(scene.cardL2)}>
            × strongest horizontal
          </Txt>
          <Txt x={1084} y={240} size={26} weight={700} fill={FLASH} opacity={s.get(scene.cardL3)}>
            then cut at 0.6
          </Txt>
          <Txt x={1084} y={410} size={24} fill={DIM} opacity={s.get(scene.learn)}>
            a trained network
          </Txt>
          <Txt x={1084} y={440} size={24} fill={DIM} opacity={s.get(scene.learn)}>
            learns this step
          </Txt>
        </g>,
      );

    // line 6–7: the template, its stops, the shape map
    const tmpl = s.get(scene.tmpl) * bigOp;
    const stopF = s.get(scene.stop);
    const backU = s.get(scene.back);
    const blaze = s.get(scene.blaze);
    const dimRest = s.get(scene.dimRest);
    const shapeOn = s.get(scene.shapeOn) * bigOp;
    if (tmpl > 0.01) {
      const k = Math.min(8, Math.floor(stopF));
      const [a0, b0] = STOPS[k];
      const a = lerp(a0, 1, smooth(backU));
      const b = lerp(b0, 1, smooth(backU));
      const pts = [
        [a, b],
        [a, b + 7],
        [a + 7, b + 7],
        [a + 7, b],
      ].map(([i, j]) => [SX + (j + 2.5) * SC, SY + (i + 2.5) * SC]);
      const taps = [
        [a0, b0],
        [a0, b0 + 7],
        [a0 + 7, b0 + 7],
        [a0 + 7, b0],
      ];
      nodes.push(
        <g key="tmpl" opacity={tmpl}>
          <polygon points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={WIN} strokeWidth={2.5} strokeDasharray="8 6" />
          {pts.map(([x, y], i) => {
            const v = backU > 0.5 ? 1 : CLEAN[taps[i][0]][taps[i][1]];
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={20} fill="none" stroke={WIN} strokeWidth={4} />
                <circle cx={x} cy={y} r={7} fill={v > 0.5 ? '#ffffff' : WIN} />
              </g>
            );
          })}
        </g>,
      );
      const labOp = tmpl * (1 - dimRest);
      nodes.push(
        <g key="tl" opacity={labOp}>
          <Txt x={950} y={92} size={26} anchor="start" weight={700} fill={WIN}>
            template: 4 taps,
          </Txt>
          <Txt x={950} y={126} size={26} anchor="start" weight={700} fill={WIN}>
            7 cells apart
          </Txt>
          <Txt x={950} y={180} size={24} anchor="start" fill={SOFT} opacity={shapeOn}>
            answer = the average
          </Txt>
          <Txt x={950} y={212} size={24} anchor="start" fill={SOFT} opacity={shapeOn}>
            of the 4 taps
          </Txt>
        </g>,
      );
    }
    if (shapeOn > 0.01) {
      const filled = stopF;
      const cells: ReactNode[] = [];
      SHAPE.forEach((rw, i) =>
        rw.forEach((v, j) => {
          const idx = i * 3 + j;
          if (idx >= filled && filled < 8.99) return;
          const isC = i === 1 && j === 1;
          const vv = isC ? v * (0.8 + 0.2 * blaze) : v;
          cells.push(
            <rect key={`c${i}-${j}`} x={HX + j * HC + 3} y={HY + i * HC + 3} width={HC - 6} height={HC - 6} rx={8} fill={fireColor(vv)} />,
            <Txt key={`t${i}-${j}`} x={HX + (j + 0.5) * HC} y={HY + (i + 0.5) * HC} size={isC ? 26 : 22} weight={800} fill={v > 0.55 ? '#0d1213' : '#e9f1f2'} halo={false}>
              {fmt(v)}
            </Txt>,
          );
        }),
      );
      // the cell being written glows amber
      const k = Math.min(8, Math.floor(stopF));
      const writing = stopF < 8.99 && stopF > 0;
      nodes.push(
        <g key="shape" opacity={shapeOn}>
          {blaze > 0.01 && <circle cx={HX + 1.5 * HC} cy={HY + 1.5 * HC} r={HC * 1.4} fill={`url(#${UID}-whalo)`} opacity={blaze} />}
          <Plate uid={UID} x={HX} y={HY} w={3 * HC} h={3 * HC} pad={8} />
          {cells}
          {writing && <rect x={HX + (k % 3) * HC} y={HY + Math.floor(k / 3) * HC} width={HC} height={HC} rx={9} fill="none" stroke={WIN} strokeWidth={4} />}
          <Txt x={HX + 1.5 * HC} y={HY + 3 * HC + 36} size={28} weight={700} fill={FIRE}>
            shape map
          </Txt>
          <Txt x={HX + 1.5 * HC} y={HY + 3 * HC + 74} size={24} fill={SOFT} opacity={dimRest}>
            the other 8 cells: lower
          </Txt>
        </g>,
      );
      // lines from the blazing cell back to the four corners it read
      if (blaze > 0.01) {
        const cx = HX + 1.5 * HC;
        const cy = HY + 1.5 * HC;
        nodes.push(
          <g key="links" opacity={blaze * bigOp}>
            {TAPS.map(([i, j], n) => {
              const x = SX + (j + 2.5) * SC;
              const y = SY + (i + 2.5) * SC;
              return <line key={n} x1={cx - HC * 0.5} y1={cy} x2={lerp(cx - HC * 0.5, x, blaze)} y2={lerp(cy, y, blaze)} stroke="#ffffff" strokeWidth={2} opacity={0.7} />;
            })}
          </g>,
        );
      }
    }
    const meter = s.get(scene.meter) * bigOp;
    if (meter > 0.01)
      nodes.push(
        <g key="meter" opacity={clamp01(meter * 3)}>
          <Meter uid={UID} x={240} y={268} h={250} value={meter} readout={meter > 0.95 ? 'square = 1.00' : undefined} />
        </g>,
      );
  }

  // ── lines 8–10: the four sheets ──
  if (row > 0.01) {
    const rowU = smooth(row);
    const ladU = smooth(ladder);
    const stU = smooth(stack);
    const names = s.get(scene.names);
    const wide = s.get(scene.wide);
    const rungs = s.get(scene.rungs);
    const arrows = s.get(scene.arrows);
    const upArrows = s.get(scene.upArrows);
    const lightUp = s.get(scene.lightUp);
    // the stack of line 10: four isometric floors, bottom to top
    const floorY = [492, 372, 252, 132];
    for (let k = 0; k < 4; k++) {
      const from: Sheet = { x: SX, y: SY, c: SC };
      let b: Sheet = { x: lerp(from.x, ROW_SHEETS[k].x, rowU), y: lerp(from.y, ROW_SHEETS[k].y, rowU), c: lerp(from.c, ROW_SHEETS[k].c, rowU) };
      if (ladU > 0) b = { x: lerp(b.x, LADDER_SHEETS[k].x, ladU), y: lerp(b.y, LADDER_SHEETS[k].y, ladU), c: lerp(b.c, LADDER_SHEETS[k].c, ladU) };
      const glow = clamp01(lightUp - (k - 1)) * (k > 0 ? 1 : 0);
      const w = N * b.c;
      let transform = '';
      if (stU > 0) {
        // fold into an isometric floor: rotate 45°, squash vertically, centred at (560, floorY)
        const cx = lerp(b.x + w / 2, 560, stU);
        const cy = lerp(b.y + w / 2, floorY[k], stU);
        const sc = lerp(1, 13 / b.c, stU);
        transform = `translate(${cx} ${cy}) scale(1 ${lerp(1, 0.5, stU)}) rotate(${45 * stU}) scale(${sc}) translate(${-(b.x + w / 2)} ${-(b.y + w / 2)})`;
      }
      nodes.push(
        <g key={`sheet${k}`} transform={transform || undefined} opacity={clamp01(row * 2)}>
          <SheetBody sh={b} k={k} glow={glow * (1 - bump(clamp01(lightUp - (k - 1))) * 0) + 0.6 * bump(clamp01(lightUp - (k - 1)))} />
        </g>,
      );
      // its name, as it is said
      const nameOp = clamp01(names - k) * (1 - stU) * (k < 3 ? 1 - clamp01(ladU * 2) : 1);
      const nb = b;
      if (nameOp > 0.01) {
        const text = wide > 0.3 && ladU < 0.5 ? WIDE_TEXT[k] : SHEET_NAMES[k];
        const lx = ladU > 0.5 ? nb.x + N * nb.c + 30 : nb.x + (N * nb.c) / 2;
        const ly = ladU > 0.5 ? nb.y + (N * nb.c) / 2 : nb.y + N * nb.c + 40;
        nodes.push(
          <Txt key={`nm${k}`} x={lx} y={ly} size={28} weight={700} anchor={ladU > 0.5 ? 'start' : 'middle'} fill={k === 3 ? METER : INK} opacity={nameOp}>
            {text}
          </Txt>,
        );
      }
      // line 8: how wide a window one cell of this layer sees
      if (wide > 0.01 && k > 0 && ladU < 0.99) {
        const n = [0, 3, 5, 12][k];
        const u = clamp01(wide * 3 - (k - 1));
        const off = k === 3 ? 1 : 2 - (k === 2 ? 1 : 0);
        nodes.push(
          <rect key={`wd${k}`} x={b.x + off * b.c - 2} y={b.y + off * b.c - 2} width={n * b.c * u + 4} height={n * b.c * u + 4} rx={4} fill={WIN} fillOpacity={0.12} stroke={WIN} strokeWidth={3} opacity={clamp01(u * 3) * (1 - ladU)} />,
        );
      }
      // the toy ladder's arrows
      if (ladU > 0.5 && k < 3) {
        const x = LADDER_SHEETS[k].x + (N * LADDER_SHEETS[k].c) / 2;
        const y1 = LADDER_SHEETS[k].y - 8;
        const y2 = LADDER_SHEETS[k + 1].y + N * LADDER_SHEETS[k + 1].c + 8;
        const lit = clamp01(arrows * 3 - k);
        nodes.push(
          <g key={`ta${k}`} opacity={(ladU - 0.5) * 2 * (1 - stU)}>
            <line x1={x} x2={x} y1={y1} y2={y2 + 6} stroke={lit > 0.5 ? WIN : '#5a6a6e'} strokeWidth={4} />
            <path d={`M${x - 8},${y2 + 12} L${x},${y2} L${x + 8},${y2 + 12}`} fill="none" stroke={lit > 0.5 ? WIN : '#5a6a6e'} strokeWidth={4} strokeLinejoin="round" />
          </g>,
        );
      }
    }
    // the trained network's taller ladder
    if (ladU > 0.01) {
      const tx = 760;
      const tRungs = ['pixels', 'edges', 'corners', 'textures', 'dog faces'];
      const op = ladU * (1 - stU);
      nodes.push(
        <Txt key="trained" x={tx + 170} y={48} size={30} weight={800} fill={TEAL_LIT} opacity={op}>
          a trained network
        </Txt>,
        <Txt key="toy" x={240} y={48} size={30} weight={800} fill={SOFT} opacity={op}>
          our toy
        </Txt>,
      );
      tRungs.forEach((t, k) => {
        const y = 520 - k * 104;
        const lit = clamp01(rungs - k);
        const isNew = k >= 3;
        if (lit <= 0.01) return;
        // a dotted thread from our toy's sheet to the same rung
        if (k < 3)
          nodes.push(
            <line key={`th${k}`} x1={LADDER_SHEETS[k].x + N * LADDER_SHEETS[k].c + 14} x2={tx - 14} y1={y} y2={y} stroke="#5a6a6e" strokeWidth={2} strokeDasharray="4 7" opacity={op * lit} />,
          );
        nodes.push(
          <g key={`r${k}`} opacity={op * lit}>
            <rect x={tx} y={y - 34} width={340} height={68} rx={16} fill={lit > 0.5 ? '#123b3c' : '#111819'} stroke={isNew && lit > 0.5 ? WIN : TEAL_LIT} strokeWidth={isNew ? 3.5 : 2.5} opacity={0.4 + 0.6 * lit} />
            {k === 3 &&
              Array.from({ length: 12 }, (_, q) => (
                <rect key={q} x={tx + 230 + (q % 4) * 22} y={y - 22 + Math.floor(q / 4) * 15} width={12} height={9} rx={2} fill={(q + Math.floor(q / 4)) % 2 ? FIRE : '#2a5a58'} opacity={lit} />
              ))}
            <Txt x={tx + 28} y={y} size={30} anchor="start" weight={700} fill={isNew ? WIN : INK} opacity={0.35 + 0.65 * lit}>
              {t}
            </Txt>
          </g>,
        );
        if (k < 4 && rungs > k + 1) {
          const x = tx + 170;
          const lit2 = clamp01(arrows * 4 - k);
          nodes.push(
            <g key={`ra${k}`} opacity={op * clamp01(rungs - k - 1)}>
              <line x1={x} x2={x} y1={y - 36} y2={y - 64} stroke={lit2 > 0.5 ? WIN : '#5a6a6e'} strokeWidth={4} />
              <path d={`M${x - 8},${y - 58} L${x},${y - 68} L${x + 8},${y - 58}`} fill="none" stroke={lit2 > 0.5 ? WIN : '#5a6a6e'} strokeWidth={4} strokeLinejoin="round" />
            </g>,
          );
        }
      });
      nodes.push(
        <Txt key="each" x={640} y={590} size={26} fill={WIN} weight={700} opacity={op * arrows}>
          each rung reads the maps of the one below
        </Txt>,
      );
    }
    // line 10: the title, the arrows up the stack, square 1.00
    if (stU > 0.01) {
      nodes.push(
        <Txt key="fh" x={980} y={180} size={44} weight={800} fill={INK} opacity={stU}>
          feature hierarchy
        </Txt>,
      );
      for (let k = 0; k < 3; k++) {
        const u = clamp01(upArrows * 3 - k);
        if (u <= 0.01) continue;
        const x = 760;
        const y1 = floorY[k] - 10;
        const y2 = floorY[k + 1] + 10;
        nodes.push(
          <g key={`up${k}`} opacity={stU}>
            <line x1={x} x2={x} y1={y1} y2={lerp(y1, y2, u)} stroke={WIN} strokeWidth={5} strokeLinecap="round" />
            <path d={`M${x - 10},${y2 + 14} L${x},${y2} L${x + 10},${y2 + 14}`} fill="none" stroke={WIN} strokeWidth={5} strokeLinejoin="round" opacity={u > 0.95 ? 1 : 0} />
          </g>,
        );
      }
      SHEET_NAMES.forEach((t, k) =>
        nodes.push(
          <Txt key={`sn${k}`} x={360} y={floorY[k]} size={28} weight={700} anchor="end" fill={k === 3 ? METER : SOFT} opacity={stU}>
            {t}
          </Txt>,
        ),
      );
      nodes.push(
        <Txt key="sq" x={980} y={300} size={30} weight={700} fill={SOFT} opacity={s.get(scene.reading)}>
          detectors reading the maps
        </Txt>,
        <Txt key="sq2" x={980} y={338} size={30} weight={700} fill={SOFT} opacity={s.get(scene.reading)}>
          of other detectors
        </Txt>,
        <Txt key="sq3" x={560} y={44} size={40} weight={800} fill={METER} opacity={clamp01(lightUp - 2)}>
          square 1.00
        </Txt>,
      );
    }
  }

  // keep the sheet's life visible even in still moments: a slow sheen across the plate
  const sheen = (life2 * 0.08) % 1;
  if (bigOp > 0.01)
    nodes.push(<rect key="sheen" x={SX + (N * SC - 60) * sheen} y={SY} width={60} height={N * SC} fill={`url(#${UID}-sheen)`} opacity={0.25 * bigOp * bump(sheen)} />);

  return (
    <g>
      <CastDefs uid={UID} />
      <StageGlow uid={UID} />
      <Camera {...cam}>{nodes}</Camera>
    </g>
  );
}

export { Render };
export const vizScene = () => scene;

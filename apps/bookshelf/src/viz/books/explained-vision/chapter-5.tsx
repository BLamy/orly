// Computer Vision, chapter 5: a background-gray patch slides over chapter 3's hollow square, the network is re-run
// at 36 positions, and the drops build an occlusion map: a bright ring of 0.25 with a dark 2×2 hole.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import type { ReactNode } from 'react';
import recording from './chapter-5.voice.json';
import {
  CastDefs,
  CellGrid,
  DIM,
  FIRE,
  FLASH,
  IMG1,
  INK,
  K_VERT,
  METER,
  Meter,
  NET_CLEAN,
  OCC,
  Plate,
  RING,
  SAME,
  SOFT,
  StageGlow,
  Txt,
  WIN,
  barMap,
  bump,
  clamp01,
  conv,
  fireColor,
  fmt,
  lerp,
  normAbs,
  pixColor,
  pool2,
  smooth,
} from './cast';
import type { Grid } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-vision-5';

// ── the data ───────────────────────────────────────────────────────────────
/** drop = 1.00 − score, for the patch at rows and columns 2a, 2b */
const DROP: Grid = OCC.map((row) => row.map((o) => 1 - o.score));
const MIN_SCORE = Math.min(...OCC.flat().map((o) => o.score)); // 0.75
const TILE_EDGE: Grid = normAbs(conv(IMG1, K_VERT), 3.84);
const TILE_POOL: Grid = pool2(barMap(1));
const TILE_SHAPE: Grid = NET_CLEAN.shape;
/** the ring corners on the image (row, column), in lamp order: top-left, top-right, bottom-left, bottom-right */
const RING_CORNERS: [number, number][] = [
  [3, 3],
  [3, 10],
  [10, 3],
  [10, 10],
];
const posOf = (i: number): [number, number] => [2 * Math.floor(i / 6), 2 * (i % 6)];

// ── timeline ───────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  const img = tl.channel('img', 0);
  const wide = tl.channel('wide', 0); // 0: image, network and meter centred; 1: room for the map on the right
  const runP = tl.channel('runP', 0); // a pulse travelling image → network → meter
  const score = tl.channel('score', 0);
  const lamps = [0, 1, 2, 3].map((k) => tl.channel(`lamp${k}`, 1));
  const pr = tl.channel('pr', 2); // the patch's top-left pixel
  const pc = tl.channel('pc', 8);
  const pOn = tl.channel('pOn', 0);
  const pLift = tl.channel('pLift', 1);
  const run = (at: number, dur = 1.0) => {
    tl.set(runP, 0, at);
    tl.tween(runP, 1, { at, dur, ease: ease.linear });
  };
  const moveTo = (r: number, c: number, at: number, dur = 0.6) => {
    tl.tween(pr, r, { at, dur, ease: ease.move });
    tl.tween(pc, c, { at, dur, ease: ease.move });
  };

  // line 0: the network says square, 1.00; which pixels?
  const hand = tl.channel('hand', 0);
  const q = tl.channel('q', 0);
  tl.tween(img, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(hand, 1, { at: voice.on(0, 'network') - 0.1, dur: 0.5, ease: ease.enter });
  run(voice.on(0, 'looks') - 0.1);
  tl.tween(score, 1, { at: voice.on(0, 'square') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(q, 1, { at: voice.on(0, 'which') - 0.1, dur: 0.5, ease: ease.pop });

  // line 1: no words; change the input, watch the output
  const bubble = tl.channel('bubble', 0);
  const loop = tl.channel('loop', 0);
  const flick = tl.channel('flick', 0);
  tl.tween(hand, 0, { at: voice.at(1) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(q, 0, { at: voice.at(1) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(bubble, 1, { at: voice.on(1, 'trust') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(bubble, 0, { at: voice.on(1, 'change') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(pOn, 1, { at: voice.on(1, 'change') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(loop, 1, { at: voice.on(1, 'change') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(flick, 1, { at: voice.on(1, 'watch') - 0.1, dur: 1.0, ease: ease.linear });

  // line 2: cover the top-left corner; 1.00 → 0.75
  const grayLab = tl.channel('grayLab', 0);
  const fall = tl.channel('fall', 0);
  tl.tween(loop, 0, { at: voice.at(2) - 0.3, dur: 0.4, ease: ease.move });
  moveTo(2, 2, voice.on(2, 'Cover') - 0.1, 0.8);
  tl.tween(pLift, 0, { at: voice.on(2, 'corner') - 0.4, dur: 0.35, ease: ease.move });
  tl.tween(grayLab, 1, { at: voice.on(2, 'gray') - 0.1, dur: 0.5, ease: ease.enter });
  // the run is slow enough that its pulse reaches the meter just as the narrator says the score falls
  const r2 = voice.on(2, 'run') - 0.1;
  const r2d = voice.on(2, 'falls') - 0.1 - r2;
  run(r2, r2d);
  tl.tween(lamps[0], 0, { at: r2 + r2d * 0.5, dur: 0.3, ease: ease.move });
  tl.tween(score, OCC[1][1].score, { at: voice.on(2, 'falls') - 0.1, dur: 2.5, ease: ease.move });
  tl.tween(fall, 1, { at: voice.on(2, 'one') - 0.1, dur: 0.5, ease: ease.enter });

  // line 3: a quarter gone; one corner silent, three still vote
  const blocks = tl.channel('blocks', 0);
  const top = tl.channel('top', 1); // the top quarter of the meter
  const quarter = tl.channel('quarter', 0);
  const silent = tl.channel('silent', 0);
  const vote = tl.channel('vote', 0);
  const voteLab = tl.channel('voteLab', 0);
  tl.tween(grayLab, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.move });
  tl.set(top, 0, voice.on(3, 'Exactly') - 0.15);
  tl.tween(blocks, 1, { at: voice.on(3, 'Exactly') - 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(quarter, 1, { at: voice.on(3, 'quarter') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(silent, 1, { at: voice.on(3, 'corner') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(vote, 1, { at: voice.on(3, 'other') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(voteLab, 1, { at: voice.on(3, 'other') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: everywhere: 36 positions, a map
  const mapOn = tl.channel('mapOn', 0);
  const sweep = tl.channel('sweep', 0);
  const t36 = tl.channel('t36', 0);
  const stepLab = tl.channel('stepLab', 0);
  const dropLab = tl.channel('dropLab', 0);
  const l4 = voice.at(4) - 0.2;
  for (const ch of [blocks, quarter, silent, voteLab, fall]) tl.tween(ch, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.set(top, 1, l4 + 0.4);
  tl.tween(pLift, 1, { at: l4, dur: 0.3, ease: ease.move });
  tl.tween(wide, 1, { at: l4 + 0.1, dur: 1.0, ease: ease.move });
  run(l4 + 0.3);
  tl.tween(score, 1, { at: l4 + 0.8, dur: 0.4, ease: ease.move });
  tl.tween(lamps[0], 1, { at: l4 + 0.8, dur: 0.3, ease: ease.move });
  tl.tween(mapOn, 1, { at: voice.on(4, 'everywhere') - 0.1, dur: 0.6, ease: ease.enter });
  moveTo(0, 0, voice.on(4, 'everywhere') + 0.1, 0.5);
  tl.tween(pLift, 0, { at: voice.on(4, 'Slide') - 0.35, dur: 0.3, ease: ease.move });
  tl.tween(stepLab, 1, { at: voice.on(4, 'Slide') - 0.1, dur: 0.5, ease: ease.enter });
  const s0 = voice.on(4, 'Slide');
  const s1 = voice.on(4, 'map') - 0.3;
  tl.tween(sweep, 36, { at: s0, dur: s1 - s0, ease: ease.linear });
  tl.tween(t36, 1, { at: voice.on(4, 'thirty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dropLab, 1, { at: voice.on(4, 'drop') - 0.1, dur: 0.5, ease: ease.enter });
  // after the last stop: the patch at (10, 10), score 0.75; then it leaves and the score comes back
  tl.set(pr, 10, s1);
  tl.set(pc, 10, s1);
  tl.set(score, OCC[5][5].score, s1);
  tl.set(lamps[3], 0, s1);
  tl.tween(pOn, 0, { at: s1 + 0.5, dur: 0.5, ease: ease.move });
  tl.tween(score, 1, { at: s1 + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(lamps[3], 1, { at: s1 + 0.6, dur: 0.3, ease: ease.move });

  // line 5: the occlusion saliency map; bright and dark
  const tSal = tl.channel('tSal', 0);
  const dimL = tl.channel('dimL', 0);
  const legB = tl.channel('legB', 0);
  const legD = tl.channel('legD', 0);
  const glowB = tl.channel('glowB', 0);
  tl.tween(stepLab, 0, { at: voice.at(5) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(t36, 0, { at: voice.on(5, 'occlusion') - 0.4, dur: 0.3, ease: ease.move });
  tl.tween(tSal, 1, { at: voice.on(5, 'occlusion') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(dimL, 1, { at: voice.on(5, 'occlusion') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(dropLab, 0, { at: voice.on(5, 'bright') - 0.4, dur: 0.3, ease: ease.move });
  tl.tween(legB, 1, { at: voice.on(5, 'bright') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(glowB, 1, { at: voice.on(5, 'bright') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(legD, 1, { at: voice.on(5, 'dark') - 0.1, dur: 0.5, ease: ease.enter });

  // line 6: the whole outline matters; one corner each; 32 × 0.25
  const wave = tl.channel('wave', 0);
  const frame = tl.channel('frame', 0);
  const exMark = tl.channel('exMark', 0);
  const oneCorner = tl.channel('oneCorner', 0);
  const bars32 = tl.channel('bars32', 0);
  tl.tween(dimL, 0, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(wave, 1, { at: voice.on(6, 'Read') - 0.1, dur: 1.8, ease: ease.linear });
  tl.tween(legB, 0, { at: voice.on(6, 'whole') - 0.5, dur: 0.4, ease: ease.move });
  tl.tween(legD, 0, { at: voice.on(6, 'whole') - 0.5, dur: 0.4, ease: ease.move });
  tl.tween(frame, 1, { at: voice.on(6, 'whole') - 0.1, dur: 0.9, ease: ease.draw });
  const ex = voice.on(6, 'silences');
  tl.set(pr, 0, ex - 1.0);
  tl.set(pc, 8, ex - 1.0);
  tl.set(pLift, 1, ex - 1.0);
  tl.tween(pOn, 1, { at: ex - 1.0, dur: 0.4, ease: ease.enter });
  tl.tween(pLift, 0, { at: ex - 0.45, dur: 0.3, ease: ease.move });
  run(ex - 0.2);
  tl.tween(lamps[1], OCC[0][4].lamps[1], { at: ex + 0.2, dur: 0.3, ease: ease.move });
  tl.tween(score, OCC[0][4].score, { at: ex + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(exMark, 1, { at: ex - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(oneCorner, 1, { at: ex - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bars32, 1, { at: voice.on(6, 'same') - 0.1, dur: 0.9, ease: ease.move });
  const l6end = voice.at(7) - 0.9;
  tl.tween(pLift, 1, { at: l6end, dur: 0.3, ease: ease.move });
  tl.tween(lamps[1], 1, { at: l6end + 0.3, dur: 0.3, ease: ease.move });
  tl.tween(score, 1, { at: l6end + 0.3, dur: 0.4, ease: ease.move });

  // line 7: hide the middle: nothing changes
  const midMark = tl.channel('midMark', 0);
  const sameLab = tl.channel('sameLab', 0);
  const minis = tl.channel('minis', 0);
  const l7 = voice.at(7);
  for (const ch of [frame, exMark, oneCorner, bars32]) tl.tween(ch, 0, { at: l7 - 0.2, dur: 0.4, ease: ease.move });
  moveTo(6, 6, voice.on(7, 'Hide') - 0.1, 0.8);
  tl.tween(midMark, 1, { at: voice.on(7, 'middle') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pLift, 0, { at: voice.on(7, 'square') - 0.3, dur: 0.3, ease: ease.move });
  run(voice.on(7, 'score') - 0.4);
  tl.tween(sameLab, 1, { at: voice.on(7, 'score') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(minis, 1, { at: voice.on(7, 'nothing') - 0.1, dur: 0.6, ease: ease.enter });

  // line 8: no patch goes below 0.75; four corners × ¼
  const floor = tl.channel('floor', 0);
  const corners = tl.channel('corners', 0);
  const fourLab = tl.channel('fourLab', 0);
  const l8 = voice.at(8);
  for (const ch of [midMark, minis]) tl.tween(ch, 0, { at: l8 + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(sameLab, 0, { at: l8 + 0.8, dur: 0.4, ease: ease.move });
  tl.tween(pLift, 1, { at: l8 + 0.2, dur: 0.3, ease: ease.move });
  tl.tween(floor, 1, { at: voice.on(8, 'no') - 0.1, dur: 0.6, ease: ease.enter });
  // three quick runs along the outline: each one touches the floor
  const hops: [number, number][] = [
    [0, 0],
    [1, 5],
    [5, 2],
  ];
  const h0 = voice.on(8, 'single') - 0.2;
  let prevLamp = -1;
  hops.forEach(([a, b], k) => {
    const at = h0 + k * 1.0;
    if (k > 0) tl.tween(pLift, 1, { at: at - 0.1, dur: 0.2, ease: ease.move });
    moveTo(2 * a, 2 * b, at, 0.4);
    tl.tween(pLift, 0, { at: at + 0.35, dur: 0.2, ease: ease.move });
    const off = OCC[a][b].lamps.findIndex((v) => v < 0.5);
    if (prevLamp >= 0 && prevLamp !== off) tl.tween(lamps[prevLamp], 1, { at: at + 0.55, dur: 0.2, ease: ease.move });
    if (off >= 0) tl.tween(lamps[off], 0, { at: at + 0.55, dur: 0.2, ease: ease.move });
    tl.tween(score, OCC[a][b].score, { at: at + 0.55, dur: 0.3, ease: ease.move });
    prevLamp = off;
  });
  const hEnd = h0 + hops.length * 1.0 + 0.2;
  tl.tween(pLift, 1, { at: hEnd, dur: 0.3, ease: ease.move });
  tl.tween(pOn, 0, { at: hEnd + 0.2, dur: 0.4, ease: ease.move });
  if (prevLamp >= 0) tl.tween(lamps[prevLamp], 1, { at: hEnd + 0.3, dur: 0.3, ease: ease.move });
  tl.tween(score, 1, { at: hEnd + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(blocks, 1, { at: voice.on(8, 'evidence') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(corners, 1, { at: voice.on(8, 'spread') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(fourLab, 1, { at: voice.on(8, 'four') - 0.1, dur: 0.5, ease: ease.enter });

  // line 9: ablation, a sketch: one lamp, then a backup
  const mainOut = tl.channel('mainOut', 0);
  const sk = tl.channel('sk', 0);
  const swA = tl.channel('swA', 0); // 1 = switch open, lamp A off
  const skM = tl.channel('skM', 1);
  const abl = tl.channel('abl', 0);
  const dep = tl.channel('dep', 0);
  const lampB = tl.channel('lampB', 0);
  const smallLab = tl.channel('smallLab', 0);
  const backup = tl.channel('backup', 0);
  const l9 = voice.at(9);
  tl.tween(mainOut, 1, { at: l9 - 0.5, dur: 0.6, ease: ease.move });
  for (const ch of [floor, corners, fourLab, blocks]) tl.tween(ch, 0, { at: l9 - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(sk, 1, { at: l9 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(swA, 1, { at: voice.on(9, 'Breaking') + 0.2, dur: 0.3, ease: ease.move });
  tl.tween(skM, 0.08, { at: voice.on(9, 'Breaking') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(abl, 1, { at: voice.on(9, 'ablation') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dep, 1, { at: voice.on(9, 'dependence') - 0.3, dur: 0.7, ease: ease.draw });
  const sm = voice.on(9, 'small');
  tl.tween(swA, 0, { at: sm - 0.6, dur: 0.25, ease: ease.move });
  tl.tween(skM, 1, { at: sm - 0.5, dur: 0.4, ease: ease.move });
  tl.tween(dep, 0, { at: sm - 0.6, dur: 0.3, ease: ease.move });
  tl.tween(lampB, 1, { at: sm - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(swA, 1, { at: voice.on(9, 'drop') - 0.1, dur: 0.25, ease: ease.move });
  tl.tween(skM, 0.9, { at: voice.on(9, 'drop'), dur: 0.4, ease: ease.move });
  tl.tween(smallLab, 1, { at: voice.on(9, 'drop') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(backup, 1, { at: voice.on(9, 'another') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(skM, 1, { at: voice.on(9, 'another'), dur: 0.6, ease: ease.move });

  // line 10: the receipt, and the four recap tiles
  const fin = tl.channel('fin', 0);
  const tiles = [0, 1, 2, 3].map((k) => tl.channel(`tile${k}`, 0));
  const receipt = tl.channel('receipt', 0);
  const l10 = voice.at(10);
  tl.tween(sk, 0, { at: l10 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(fin, 1, { at: l10 - 0.2, dur: 1.2, ease: ease.move });
  const tileWords = ['Kernels', 'pooling', 'layers', 'occlusion'];
  tileWords.forEach((w, k) => tl.tween(tiles[k], 1, { at: voice.on(10, w) - 0.1, dur: 0.6, ease: ease.enter }));
  tl.tween(receipt, 1, { at: voice.on(10, 'receipt') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, img, wide, runP, score, lamps, pr, pc, pOn, pLift, hand, q, bubble, loop, flick, grayLab, fall,
    blocks, top, quarter, silent, vote, voteLab, mapOn, sweep, t36, stepLab, dropLab, tSal, dimL, legB, legD, glowB,
    wave, frame, exMark, oneCorner, bars32, midMark, sameLab, minis, floor, corners, fourLab, mainOut, sk, swA, skM,
    abl, dep, lampB, smallLab, backup, fin, tiles, receipt,
  };
}
const scene = buildScene();

// the map's cells on the ring and in the middle hole
const isMid = (a: number, b: number) => a >= 2 && a <= 3 && b >= 2 && b <= 3;

function Lamp({ x, y, on, r = 17, ring = 0 }: { x: number; y: number; on: number; r?: number; ring?: number }) {
  return (
    <g>
      {on > 0.02 && <circle cx={x} cy={y} r={r * 2.1} fill={`url(#${UID}-halo)`} opacity={on} />}
      <circle cx={x} cy={y} r={r} fill={on > 0.5 ? FIRE : '#1d2628'} stroke={on > 0.5 ? '#e9fffd' : '#4d5b5e'} strokeWidth={2} />
      {on > 0.02 && on < 0.98 && <circle cx={x} cy={y} r={r} fill={FIRE} opacity={on} />}
      {ring > 0.01 && <circle cx={x} cy={y} r={r + 9} fill="none" stroke={FLASH} strokeWidth={4} opacity={ring} />}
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
  const top: ReactNode[] = [];

  const wide = smooth(s.get(scene.wide));
  const mainOut = s.get(scene.mainOut);
  const fin = smooth(s.get(scene.fin));
  const dimL = s.get(scene.dimL);
  const leftOp = s.get(scene.img) * (1 - mainOut) * (1 - 0.55 * dimL);

  // positions: the image, the network box, the meter, the map
  const IX = lerp(190, 50, wide);
  const IY = lerp(96, 110, wide);
  const IC = lerp(28, 25, wide);
  const BX = lerp(700, 500, wide);
  const BY = 290;
  const MX = lerp(840, 620, wide);
  const MY = 120;
  const MH = 340;
  const MAPX = lerp(800, 484, fin);
  const MAPY = lerp(100, 70, fin);
  const MAPC = lerp(64, 52, fin);

  // the sweep (line 4): which stop, how far through it
  const sweep = s.get(scene.sweep);
  const sweeping = sweep > 0 && sweep < 36;
  const si = Math.min(35, Math.floor(sweep));
  const sf = sweep >= 36 ? 1 : sweep - si;
  const done = sf >= 0.6; // this stop's run has finished
  const evalIdx = done ? si : si - 1;
  let pr = s.get(scene.pr);
  let pc = s.get(scene.pc);
  if (sweeping) {
    const [r1, c1] = posOf(si);
    const [r0, c0] = si > 0 ? posOf(si - 1) : [r1, c1];
    const u = smooth(clamp01(sf / 0.3));
    pr = lerp(r0, r1, u);
    pc = lerp(c0, c1, u);
  }
  const evalOcc = evalIdx >= 0 ? OCC[Math.floor(evalIdx / 6)][evalIdx % 6] : null;
  const score = sweeping && evalOcc ? evalOcc.score : s.get(scene.score);
  const lampOn = (k: number) => (sweeping && evalOcc ? evalOcc.lamps[k] : s.get(scene.lamps[k]));
  const runP = sweeping ? clamp01((sf - 0.3) / 0.35) : s.get(scene.runP);
  const flick = s.get(scene.flick);
  const flicker = (sweeping ? bump(clamp01((sf - 0.55) / 0.3)) : 0) + bump(flick) * (0.5 + 0.5 * Math.sin(life2 * 40));

  // ── the image, the patch, the network, the meter ──
  if (leftOp > 0.01) {
    const left: ReactNode[] = [];
    const W = 14 * IC;
    left.push(<Plate key="plate" uid={UID} x={IX} y={IY} w={W} h={W} />);
    left.push(<CellGrid key="img" x={IX} y={IY} cell={IC} grid={RING} color={pixColor} gap={2} rx={3} />);
    // the four ring corners glow (line 8)
    const corners = s.get(scene.corners);
    if (corners > 0.01)
      RING_CORNERS.forEach(([r, c], k) => {
        const u = clamp01(corners * 2 - k * 0.3);
        left.push(<circle key={`cg${k}`} cx={IX + (c + 0.5) * IC} cy={IY + (r + 0.5) * IC} r={IC * 1.3} fill="none" stroke={FIRE} strokeWidth={4} opacity={u * (0.75 + 0.25 * Math.sin(life2 * 5 + k))} />);
      });
    // the patch
    const pOn = s.get(scene.pOn);
    if (pOn > 0.01) {
      const lift = s.get(scene.pLift);
      const x = IX + pc * IC - 8 * lift;
      const y = IY + pr * IC - 8 * lift;
      left.push(
        <g key="patch" opacity={pOn}>
          {lift > 0.02 && <rect x={x + 10} y={y + 14} width={4 * IC} height={4 * IC} rx={6} fill="#000" opacity={0.35 * lift} />}
          <rect x={x} y={y} width={4 * IC} height={4 * IC} rx={6} fill={pixColor(0.04)} opacity={1 - 0.3 * lift} />
          <rect x={x} y={y} width={4 * IC} height={4 * IC} rx={6} fill="none" stroke={SOFT} strokeWidth={3} strokeDasharray="9 6" />
        </g>,
      );
    }
    // the question (line 0)
    const qv = s.get(scene.q);
    if (qv > 0.01)
      left.push(
        <Txt key="q" x={IX + 7 * IC} y={IY + 7 * IC} size={120 + 10 * Math.sin(life2 * 4)} weight={800} fill={WIN} opacity={qv}>
          ?
        </Txt>,
      );

    // wires and the travelling pulse
    const ax = IX + W + 14;
    const ay = IY + W / 2;
    const bw = 124;
    const bh = 190;
    const bl = BX - bw / 2;
    const br = BX + bw / 2;
    const loop = s.get(scene.loop);
    const wireCol = loop > 0.05 ? WIN : '#4a5a5e';
    const wireW = 2.5 + 2 * loop;
    left.push(
      <g key="wires">
        <line x1={ax} y1={ay} x2={bl - 4} y2={BY} stroke={wireCol} strokeWidth={wireW} />
        <line x1={br + 4} y1={BY} x2={MX - 14} y2={BY} stroke={wireCol} strokeWidth={wireW} />
        {loop > 0.05 && <path d={`M${bl - 14},${BY - 8} L${bl - 2},${BY} L${bl - 14},${BY + 8}`} fill="none" stroke={WIN} strokeWidth={3} opacity={loop} />}
        {loop > 0.05 && <path d={`M${MX - 24},${BY - 8} L${MX - 12},${BY} L${MX - 24},${BY + 8}`} fill="none" stroke={WIN} strokeWidth={3} opacity={loop} />}
      </g>,
    );
    if (runP > 0.01 && runP < 0.99) {
      const u = runP;
      const [x, y] = u < 0.5 ? [lerp(ax, bl, u * 2), lerp(ay, BY, u * 2)] : [lerp(br, MX - 14, u * 2 - 1), BY];
      left.push(<circle key="pulse" cx={x} cy={y} r={8} fill="#ffffff" />, <circle key="pulse2" cx={x} cy={y} r={18} fill={`url(#${UID}-halo)`} />);
    }
    // the network box with its four corner lamps
    const hot = bump(clamp01((runP - 0.4) / 0.25));
    const silent = s.get(scene.silent);
    const vote = s.get(scene.vote);
    left.push(
      <g key="box">
        <rect x={bl} y={BY - bh / 2} width={bw} height={bh} rx={16} fill="#121a1c" stroke={hot > 0.05 ? WIN : '#4a5a5e'} strokeWidth={2 + 2 * hot} />
        <Txt x={BX} y={BY - bh / 2 + 30} size={22} weight={700} fill={SOFT}>
          network
        </Txt>
      </g>,
    );
    const lampXY = (k: number): [number, number] => [BX + (k % 2 === 0 ? -28 : 28), BY + (k < 2 ? 0 : 56)];
    for (let k = 0; k < 4; k++) {
      const [x, y] = lampXY(k);
      const on = lampOn(k);
      const v = k > 0 ? bump(clamp01(vote * 3 - k + 1)) : 0;
      left.push(<Lamp key={`lamp${k}`} x={x} y={y} on={on} r={17 + 4 * v} ring={k === 0 ? silent : 0} />);
    }
    // the silenced corner: a line from its lamp to the corner under the patch
    if (silent > 0.01) {
      const [lx, ly] = lampXY(0);
      const [r, c] = RING_CORNERS[0];
      const ex = IX + (c + 0.5) * IC;
      const ey = IY + (r + 0.5) * IC;
      left.push(<line key="sil" x1={lx - 26} y1={ly} x2={lerp(lx - 26, ex, smooth(silent))} y2={lerp(ly, ey, smooth(silent))} stroke={FLASH} strokeWidth={3} strokeDasharray="7 6" />);
    }
    // the empty speech bubble (line 1)
    const bubble = s.get(scene.bubble);
    if (bubble > 0.01)
      left.push(
        <g key="bubble" opacity={bubble} transform={`translate(${BX} ${BY - bh / 2 - 70}) scale(${0.6 + 0.4 * bubble})`}>
          <ellipse cx={0} cy={0} rx={70} ry={40} fill="#0f1617" stroke={SOFT} strokeWidth={3} />
          <path d="M-14,36 L-4,62 L10,37" fill="#0f1617" stroke={SOFT} strokeWidth={3} strokeLinejoin="round" />
          <rect x={-16} y={30} width={28} height={8} fill="#0f1617" />
        </g>,
      );

    // the meter
    const blocks = s.get(scene.blocks);
    const floor = s.get(scene.floor);
    left.push(
      <Meter
        key="meter"
        uid={UID}
        x={MX}
        y={MY}
        h={MH}
        value={score}
        readout={score < 0.74 ? fmt(score) : score < 0.875 ? fmt(MIN_SCORE) : fmt(1)}
        blocks={blocks}
        lit={[1, 1, 1, score > 0.9 ? 1 : 0]}
        floor={floor > 0.01 ? floor : undefined}
        flicker={clamp01(flicker)}
      />,
    );
    nodes.push(
      <g key="left" opacity={leftOp}>
        {left}
      </g>,
    );

    // labels on the left side
    const hand = s.get(scene.hand);
    top.push(
      <Txt key="hand" x={IX + 7 * IC} y={52} size={26} weight={700} fill={INK} opacity={hand * leftOp}>
        the hand-built square detector from chapter 3
      </Txt>,
      <Txt key="loop" x={IX + 7 * IC} y={52} size={28} weight={800} fill={WIN} opacity={s.get(scene.loop) * leftOp}>
        change the input → watch the output
      </Txt>,
      <Txt key="gray" x={IX + 7 * IC} y={52} size={26} weight={700} fill={SOFT} opacity={s.get(scene.grayLab) * leftOp}>
        background-gray patch, 4 × 4
      </Txt>,
      <Txt key="fall" x={MX + 90} y={BY} size={40} weight={800} fill={METER} anchor="start" opacity={s.get(scene.fall) * leftOp}>
        1.00 → 0.75
      </Txt>,
      <Txt key="quarter" x={MX + 90} y={MY + MH / 8} size={32} weight={800} fill={FLASH} anchor="start" opacity={s.get(scene.quarter) * leftOp}>
        ¼ gone
      </Txt>,
      <Txt key="vote1" x={BX} y={BY + bh / 2 + 34} size={24} weight={700} fill={FIRE} opacity={s.get(scene.voteLab) * leftOp}>
        3 of 4 corners
      </Txt>,
      <Txt key="vote2" x={BX} y={BY + bh / 2 + 64} size={24} weight={700} fill={FIRE} opacity={s.get(scene.voteLab) * leftOp}>
        still vote
      </Txt>,
      <Txt key="step1" x={IX + 7 * IC} y={IY + W + 40} size={26} weight={700} fill={SOFT} opacity={s.get(scene.stepLab) * leftOp}>
        the patch moves
      </Txt>,
      <Txt key="step2" x={IX + 7 * IC} y={IY + W + 72} size={26} weight={700} fill={SOFT} opacity={s.get(scene.stepLab) * leftOp}>
        2 pixels at a time
      </Txt>,
      <Txt key="one1" x={BX} y={BY + bh / 2 + 34} size={24} weight={700} fill={FLASH} opacity={s.get(scene.oneCorner) * leftOp}>
        one corner
      </Txt>,
      <Txt key="one2" x={BX} y={BY + bh / 2 + 64} size={24} weight={700} fill={FLASH} opacity={s.get(scene.oneCorner) * leftOp}>
        silenced each time
      </Txt>,
      <Txt key="same" x={330} y={56} size={26} weight={700} fill={SAME} opacity={s.get(scene.sameLab) * leftOp}>
        same pixels in, same score out: 1.00
      </Txt>,
      <Txt key="floorLab" x={MX + 27} y={MY + MH + 72} size={26} weight={800} fill={FLASH} opacity={floor * leftOp}>
        {`floor: ${fmt(MIN_SCORE)}`}
      </Txt>,
      <Txt key="four" x={IX + 7 * IC} y={IY + W + 42} size={26} weight={700} fill={FIRE} opacity={s.get(scene.fourLab) * leftOp}>
        four corners × ¼ each
      </Txt>,
    );
    // before and after under the patch (line 7)
    const minis = s.get(scene.minis);
    if (minis > 0.01) {
      const mc = 16;
      const g4: Grid = [0, 1, 2, 3].map(() => [0.04, 0.04, 0.04, 0.04]);
      const mx0 = IX + 7 * IC - 120;
      const my0 = IY + W + 18;
      top.push(
        <g key="minis" opacity={minis * leftOp}>
          <CellGrid x={mx0} y={my0} cell={mc} grid={g4} color={pixColor} gap={2} rx={2} />
          <rect x={mx0 - 3} y={my0 - 3} width={4 * mc + 6} height={4 * mc + 6} rx={5} fill="none" stroke={SOFT} strokeWidth={1.5} />
          <path d={`M${mx0 + 4 * mc + 22},${my0 + 2 * mc} h${120 - 4 * mc - 6}`} stroke={SOFT} strokeWidth={3} />
          <path d={`M${mx0 + 120 + 10},${my0 + 2 * mc - 7} l9,7 l-9,7`} fill="none" stroke={SOFT} strokeWidth={3} />
          <CellGrid x={mx0 + 176} y={my0} cell={mc} grid={g4} color={pixColor} gap={2} rx={2} />
          <rect x={mx0 + 173} y={my0 - 3} width={4 * mc + 6} height={4 * mc + 6} rx={5} fill="none" stroke={SOFT} strokeWidth={1.5} />
          <Txt x={IX + 7 * IC} y={my0 + 4 * mc + 30} size={24} weight={700} fill={SOFT}>
            example background: 0.04 → 0.04
          </Txt>
        </g>,
      );
    }
  }

  // ── the occlusion map ──
  const mapOn = s.get(scene.mapOn);
  if (mapOn > 0.01) {
    const mapOp = mapOn * (1 - 0.55 * s.get(scene.sk) * (1 - fin));
    const glowB = bump(s.get(scene.glowB));
    const wave = s.get(scene.wave);
    const tile4 = s.get(scene.tiles[3]);
    const cells: ReactNode[] = [];
    const W = 6 * MAPC;
    for (let a = 0; a < 6; a++)
      for (let b = 0; b < 6; b++) {
        const i = a * 6 + b;
        const filled = sweep >= 36 || i < si || (i === si && done && sweep > 0);
        const x = MAPX + b * MAPC;
        const y = MAPY + a * MAPC;
        const d = DROP[a][b];
        // the shimmer that runs round the ring when the map is read (line 6), and a slow breath at the end
        const ang = Math.atan2(a - 2.5, b - 2.5);
        const wv = bump(clamp01(wave * 1.6 - ((ang + Math.PI) / (2 * Math.PI)) * 0.6));
        const breath = fin * 0.06 * Math.sin(life2 * 2.2 - (a + b) * 0.5);
        const lit = d > 0.1 ? clamp01(d * 4 * (0.86 + 0.14 * glowB + 0.14 * wv + 0.14 * bump(tile4) + breath)) : 0;
        if (filled) {
          if (d > 0.1 && (glowB > 0.05 || wv > 0.05)) cells.push(<rect key={`h${i}`} x={x - 4} y={y - 4} width={MAPC + 8} height={MAPC + 8} rx={10} fill={FIRE} opacity={0.25 * Math.max(glowB, wv)} />);
          cells.push(<rect key={i} x={x + 3} y={y + 3} width={MAPC - 6} height={MAPC - 6} rx={6} fill={d > 0.1 ? fireColor(lit) : '#151c1e'} stroke={d > 0.1 ? 'none' : '#2c3638'} strokeWidth={1.5} />);
        } else {
          cells.push(<rect key={i} x={x + 3} y={y + 3} width={MAPC - 6} height={MAPC - 6} rx={6} fill="none" stroke="#2a3436" strokeWidth={1.5} />);
        }
      }
    nodes.push(
      <g key="map" opacity={mapOp}>
        <Plate uid={UID} x={MAPX} y={MAPY} w={W} h={W} />
        {cells}
      </g>,
    );
    // the stop being run, on the map, and its drop
    if (sweeping) {
      const a = Math.floor(si / 6);
      const b = si % 6;
      nodes.push(<rect key="cur" x={MAPX + b * MAPC + 1} y={MAPY + a * MAPC + 1} width={MAPC - 2} height={MAPC - 2} rx={7} fill="none" stroke={WIN} strokeWidth={4} />);
      if (done)
        nodes.push(
          <Txt key="curv" x={MAPX + (b + 0.5) * MAPC} y={MAPY + (a + 0.5) * MAPC} size={24} weight={800} fill={DROP[a][b] > 0.1 ? '#0d1213' : '#e9f1f2'} halo={false}>
            {fmt(DROP[a][b])}
          </Txt>,
        );
    }
    // the example cell (line 6) and the middle four (line 7)
    const exMark = s.get(scene.exMark);
    if (exMark > 0.01) nodes.push(<rect key="ex" x={MAPX + 4 * MAPC + 1} y={MAPY + 1} width={MAPC - 2} height={MAPC - 2} rx={7} fill="none" stroke={WIN} strokeWidth={4} opacity={exMark} />);
    const midMark = s.get(scene.midMark);
    if (midMark > 0.01) nodes.push(<rect key="mid" x={MAPX + 2 * MAPC - 2} y={MAPY + 2 * MAPC - 2} width={2 * MAPC + 4} height={2 * MAPC + 4} rx={9} fill="none" stroke={SAME} strokeWidth={4} opacity={midMark} />);
    // the outline: a frame two cells wide
    const frame = s.get(scene.frame);
    if (frame > 0.01) {
      const per = 4 * W;
      const per2 = 4 * 2 * MAPC;
      nodes.push(
        <g key="frame">
          <rect x={MAPX - 6} y={MAPY - 6} width={W + 12} height={W + 12} rx={12} fill="none" stroke={FIRE} strokeWidth={6} strokeDasharray={per + 60} strokeDashoffset={(per + 60) * (1 - frame)} />
          <rect x={MAPX + 2 * MAPC + 4} y={MAPY + 2 * MAPC + 4} width={2 * MAPC - 8} height={2 * MAPC - 8} rx={8} fill="none" stroke={FIRE} strokeWidth={5} strokeDasharray={per2} strokeDashoffset={per2 * (1 - frame)} />
        </g>,
      );
    }
    // titles and legends
    const cx = MAPX + W / 2;
    top.push(
      <Txt key="t36" x={cx} y={MAPY - 38} size={32} weight={800} fill={INK} opacity={s.get(scene.t36)}>
        6 × 6 = 36 positions
      </Txt>,
      <Txt key="tsal" x={cx} y={MAPY - 38} size={32} weight={800} fill={FIRE} opacity={s.get(scene.tSal) * (1 - fin) * (1 - s.get(scene.sk))}>
        occlusion saliency map
      </Txt>,
      <Txt key="drop" x={cx} y={MAPY + W + 38} size={26} weight={700} fill={SOFT} opacity={s.get(scene.dropLab)}>
        each cell: how far the score dropped
      </Txt>,
    );
    const legB = s.get(scene.legB);
    const legD = s.get(scene.legD);
    const ly = MAPY + W + 22;
    const sw = 54; // swatch width
    const sh = 40; // swatch height
    const row = (k: number) => ly + k * (sh + 8);
    if (legB > 0.01)
      top.push(
        <g key="legB" opacity={legB}>
          <rect x={MAPX} y={row(0)} width={sw} height={sh} rx={6} fill={fireColor(1)} />
          <Txt x={MAPX + sw / 2} y={row(0) + sh / 2} size={20} weight={800} fill="#0d1213" halo={false}>
            0.25
          </Txt>
          <Txt x={MAPX + sw + 14} y={row(0) + sh / 2} size={24} weight={700} fill={INK} anchor="start">
            bright: the score dropped
          </Txt>
        </g>,
      );
    if (legD > 0.01)
      top.push(
        <g key="legD" opacity={legD}>
          <rect x={MAPX} y={row(1)} width={sw} height={sh} rx={6} fill="#151c1e" stroke="#3a4648" strokeWidth={1.5} />
          <Txt x={MAPX + sw / 2} y={row(1) + sh / 2} size={20} weight={800} fill="#e9f1f2" halo={false}>
            0.00
          </Txt>
          <Txt x={MAPX + sw + 14} y={row(1) + sh / 2} size={24} weight={700} fill={INK} anchor="start">
            dark: the score stayed
          </Txt>
        </g>,
      );
    // 32 equal bars: each ring cell costs 0.25 (bar height to scale: 1.00 would be 160px)
    const bars32 = s.get(scene.bars32);
    if (bars32 > 0.01) {
      const bw = W / 32;
      const base = MAPY + W + 70;
      const bars: ReactNode[] = [];
      let k = 0;
      for (let a = 0; a < 6; a++)
        for (let b = 0; b < 6; b++) {
          if (isMid(a, b)) continue;
          const u = smooth(clamp01(bars32 * 3 - (k / 32) * 2));
          const h = DROP[a][b] * 160 * u;
          bars.push(<rect key={k} x={MAPX + k * bw + 1.5} y={base - h} width={bw - 3} height={h} rx={2} fill={FIRE} />);
          k++;
        }
      top.push(
        <g key="bars32" opacity={Math.min(1, bars32 * 2)}>
          {bars}
          <line x1={MAPX - 6} x2={MAPX + W + 6} y1={base} y2={base} stroke={DIM} strokeWidth={1.5} />
          <Txt x={cx} y={base + 30} size={26} weight={700} fill={INK}>
            32 cells: each costs 0.25
          </Txt>
        </g>,
      );
    }
    const receipt = s.get(scene.receipt);
    if (receipt > 0.01)
      top.push(
        <Txt key="receipt" x={MAPX + W + 40} y={MAPY + W / 2} size={36} weight={800} fill={FIRE} anchor="start" opacity={receipt}>
          the receipt
        </Txt>,
      );
  }

  // ── line 9: the ablation sketch ──
  const sk = s.get(scene.sk);
  if (sk > 0.01) {
    const swA = s.get(scene.swA);
    const skM = s.get(scene.skM);
    const lampB = s.get(scene.lampB);
    const backup = s.get(scene.backup);
    const dep = s.get(scene.dep);
    const ax = 200;
    const ay = 230;
    const byy = 380;
    const mx = 560;
    const my = 150;
    const mh = 260;
    const join = 420; // where the two wires meet
    const swx = 300; // the switch on wire A
    const aOn = 1 - swA;
    const bGlow = lampB * (0.6 + 0.4 * backup);
    const sketch: ReactNode[] = [];
    // wire A, broken by its switch
    sketch.push(
      <line key="wa1" x1={ax + 24} y1={ay} x2={swx} y2={ay} stroke={SOFT} strokeWidth={3} />,
      <line key="wa2" x1={swx + 44} y1={ay} x2={join} y2={ay} stroke={SOFT} strokeWidth={3} />,
      <line key="sw" x1={swx} y1={ay} x2={swx + 44 * Math.cos(swA * 0.6)} y2={ay - 44 * Math.sin(swA * 0.6)} stroke={swA > 0.5 ? FLASH : SOFT} strokeWidth={4} strokeLinecap="round" />,
      <circle key="sw0" cx={swx} cy={ay} r={5} fill={SOFT} />,
      <circle key="sw1" cx={swx + 44} cy={ay} r={5} fill={SOFT} />,
      <path key="wj" d={`M${join},${ay} Q${join + 60},${my + mh / 2} ${mx - 12},${my + mh / 2}`} fill="none" stroke={SOFT} strokeWidth={3} />,
    );
    sketch.push(<Lamp key="la" x={ax} y={ay} on={aOn} r={24} />);
    if (lampB > 0.01)
      sketch.push(
        <g key="lb" opacity={lampB}>
          <path d={`M${ax + 24},${byy} H${join} Q${join + 60},${my + mh / 2} ${mx - 12},${my + mh / 2}`} fill="none" stroke={SOFT} strokeWidth={3} />
          <Lamp x={ax} y={byy} on={bGlow} r={24 + 5 * backup} />
        </g>,
      );
    if (dep > 0.01) {
      const L = 420;
      sketch.push(<path key="dep" d={`M${ax + 30},${ay - 34} Q${(ax + mx) / 2},${ay - 110} ${mx + 27},${my - 14}`} fill="none" stroke={FLASH} strokeWidth={5} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - dep)} />);
      if (dep > 0.9) sketch.push(<path key="deph" d={`M${mx + 13},${my - 26} L${mx + 27},${my - 12} L${mx + 37},${my - 30}`} fill="none" stroke={FLASH} strokeWidth={5} strokeLinejoin="round" />);
    }
    sketch.push(<Meter key="skm" uid={UID} x={mx} y={my} h={mh} w={46} value={skM} label="output" />);
    nodes.push(
      <g key="sketch" opacity={sk}>
        {sketch}
      </g>,
    );
    top.push(
      <Txt key="abl" x={360} y={62} size={30} weight={800} fill={WIN} opacity={s.get(scene.abl) * sk}>
        ablation = switch a part off
      </Txt>,
      <Txt key="skl" x={360} y={102} size={22} fill={DIM} opacity={sk}>
        a sketch, not the toy network
      </Txt>,
      <Txt key="backup" x={ax} y={byy + 58} size={24} weight={700} fill={FIRE} opacity={backup * sk}>
        a backup took over
      </Txt>,
      <Txt key="small" x={360} y={byy + 132} size={26} weight={700} fill={INK} opacity={s.get(scene.smallLab) * sk}>
        one lamp off: the meter barely moves
      </Txt>,
    );
  }

  // ── line 10: the four recap tiles ──
  if (fin > 0.01) {
    const tw = 104;
    const gap = 36;
    const x0 = 640 - (4 * tw + 3 * gap) / 2;
    const ty = 412;
    const grids: Grid[] = [TILE_EDGE, TILE_POOL, TILE_SHAPE, DROP.map((r) => r.map((v) => v * 4 * 0.9))];
    const names = ['kernels', 'pooling', 'layers', 'occlusion'];
    grids.forEach((g, k) => {
      const u = s.get(scene.tiles[k]);
      if (u <= 0.01) return;
      const x = x0 + k * (tw + gap);
      const cell = tw / g.length;
      const lift = (1 - smooth(u)) * 24;
      nodes.push(
        <g key={`tile${k}`} opacity={u} transform={`translate(0 ${lift})`}>
          <Plate uid={UID} x={x} y={ty} w={tw} h={tw} pad={8} />
          <CellGrid x={x} y={ty} cell={cell} grid={g} color={(v) => fireColor(v)} gap={Math.min(3, cell * 0.15)} rx={2} />
          <rect x={x - 8} y={ty - 8} width={tw + 16} height={tw + 16} rx={14} fill="none" stroke={FIRE} strokeWidth={3} opacity={bump(u) * 0.9} />
          <Txt x={x + tw / 2} y={ty + tw + 34} size={24} weight={700} fill={k === 3 ? FIRE : SOFT}>
            {names[k]}
          </Txt>
        </g>,
      );
    });
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <StageGlow uid={UID} />
      <Camera {...cam}>
        {nodes}
        {top}
      </Camera>
    </g>
  );
}

export { Render };
export const vizScene = () => scene;

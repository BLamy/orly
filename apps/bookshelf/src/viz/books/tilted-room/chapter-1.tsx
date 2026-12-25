// The Tilted Room, chapter 1: a room on a glass ball unrolls into a map; tilt the camera and the map smears the window.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  DIM,
  DOOR_RING,
  I3,
  INK,
  Label,
  MAPC,
  Pin,
  RoomBall,
  RoomMap,
  STUD,
  ScoreBar,
  TILT,
  Thread,
  Unroll,
  WALL_RING,
  WIN_DIR,
  WIN_RING,
  apply,
  ballXY,
  clamp,
  inWindow,
  lerp,
  mMul,
  mapDir,
  mapPin,
  mapXY,
  pathOf,
  qAxis,
  qIdent,
  qMat,
  quatInterp,
  span,
  transpose,
  unrollView,
  viewPaths,
  viewQuat,
} from './cast';
import type { P2, Quat, V3 } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);

// layout
const BALL0 = { cx: 640, cy: 300, r: 210 };
const BIGMAP = { cx: 640, cy: 300, w: 880 };
const BALL2 = { cx: 330, cy: 300, r: 175 };
const MAP2 = { cx: 925, cy: 300, w: 560 };
// line 3: the two maps side by side
const UP3 = { cx: 340, cy: 290, w: 540 };
const TL3 = { cx: 940, cy: 290, w: 540 };
// lines 4–5: the two maps in a column on the left, the score bars on the right
const UP4 = { cx: 245, cy: 190, w: 380 };
const TL4 = { cx: 245, cy: 410, w: 380 };
const BASE = 480;
const PER = 2.9;
const BX = { up: 820, turned: 960, edges: 1100 };
// line 6: the sphere model
const BALL6 = { cx: 255, cy: 300, r: 130 };
const MAP6 = { cx: 255, cy: 300, w: 380 };
const FRAME = { cx: 640, cy: 300, s: 230 };
const STACK = { x: 1035, y: 290 };
const MID_DX = 190;
// lines 7–9
const BALL7 = { cx: 640, cy: 288, r: 145 };
const LEFT = { cx: 335, cy: 350, w: 560 };
const RIGHT = { cx: 945, cy: 350, w: 560 };

const TILTM = qMat(TILT);

// the patches of the tilted map that look at the window
const winPatches: [number, number][] = [];
{
  const inv = transpose(TILTM);
  for (let c = 0; c < 16; c++)
    for (let r = 0; r < 8; r++) {
      let hit = false;
      for (const [du, dv] of [
        [0.5, 0.5],
        [0.15, 0.15],
        [0.85, 0.15],
        [0.15, 0.85],
        [0.85, 0.85],
      ]) {
        const x = -0.5 + (c + du) / 16;
        const y = -0.25 + (r + dv) / 16;
        const d = mapDir(x, y, 0, 0, 1);
        if (inWindow(apply(inv, d))) hit = true;
      }
      if (hit) winPatches.push([c, r]);
    }
}
// the first column the scan lights red
const FIRST_RED_COL = Math.min(...winPatches.map(([c]) => c));

// rays from the camera to a few things in the room
const RAYS: V3[] = [WIN_DIR, [0.12, 1.25, 0.36], [0.42, -0.5, 0.43], [1, -1.25, -0.85], [1, 1.25, 0.72], [-1, 1.25, -0.85], [1, -1.25, 0.72]].map(
  (v) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l] as V3;
  },
);

// line 4: what "overlap" means. The right labels' regions (wall, door, window) on the upright map, and the model's
// outlines of the same parts, a little off. Worked out on a unit map (centre 0, width 1) and placed per frame.
const unitRing = (ring: V3[]): P2[] => ring.map((p) => mapXY(p, 0, 0, 1));
function blobOf(pts: P2[], dx: number, dy: number, scale: number, seed: number): P2[] {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.map(([x, y], i) => {
    const k = scale * (1 + 0.07 * Math.sin((i / pts.length) * Math.PI * 6 + seed));
    return [cx + (x - cx) * k + dx, cy + (y - cy) * k + dy];
  });
}
const REGIONS = [
  { truth: unitRing(WALL_RING), dx: 0.012, dy: 0.012, scale: 0.93, seed: 1 },
  { truth: unitRing(DOOR_RING), dx: -0.012, dy: 0.01, scale: 1.12, seed: 2 },
  { truth: unitRing(WIN_RING), dx: 0.01, dy: -0.008, scale: 1.18, seed: 3 },
].map((r) => ({ truth: r.truth, model: blobOf(r.truth, r.dx, r.dy, r.scale, r.seed) }));
const placed = (pts: P2[], m: { cx: number; cy: number; w: number }) => pathOf(pts.map(([x, y]) => [m.cx + x * m.w, m.cy + y * m.w])) + 'Z';
const MODEL_C = '#8fb8ff';

// line 4: "once the room is turned" is an average over many turns, so the tilted map runs through a few
const TURNS: Quat[] = [qAxis([0.3, 1, 0.2], -55), qAxis([1, 0.2, 0.4], 70), qAxis([0.2, -0.6, 1], 40), qAxis([-0.7, 1, 0], 80)];

// the eight flat photos cut from the ball in a ring
const TILES = Array.from({ length: 8 }, (_, i) => {
  const ang = ((-90 + i * 45) * Math.PI) / 180;
  return { lon: i * 45, x: BALL7.cx + Math.cos(ang) * 370, y: BALL7.cy + Math.sin(ang) * 196 };
});
const TW = 128;
const TH = 96;
const tileArt = TILES.map((t) => viewPaths(t.lon, -TW / 2, -TH / 2, TW, TH));

// the sphere model's learned weights, as a lattice of dots inside its frame
const DOTS: P2[] = [];
for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) DOTS.push([(i - 3) * 26, (j - 3) * 26]);

type Box = { cx: number; cy: number; w: number };
type Ball = { cx: number; cy: number; r: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const phase = tl.channel('phase', 0);
  tl.tween(phase, D / 4.2, { at: 0, dur: D, ease: ease.linear });
  const sway = tl.channel('sway', 1);

  // ── line 0: the ball, unrolled
  const ballIn = tl.channel('ballIn', 0);
  tl.tween(ballIn, 1, { at: 0, dur: 0.9, ease: ease.enter });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(example, 0, { at: 4.0, dur: 0.5, ease: ease.enter });
  tl.tween(sway, 0, { at: voice.on(0, 'To store'), dur: 1.2, ease: ease.move });
  const unroll = tl.channel('unroll', 0);
  tl.tween(unroll, 1, { at: voice.on(0, 'unrolled'), dur: 1.3, ease: ease.move });

  // ── line 1: rolled back up, then the camera tilts
  tl.tween(unroll, 0, { at: voice.end(0) + 0.05, dur: 0.85, ease: ease.move });
  tl.tween(sway, 1, { at: voice.on(1, 'room'), dur: 2, ease: ease.move });
  const ballRot = tl.channel<Quat>('ballRot', qIdent, quatInterp);
  tl.tween(ballRot, TILT, { at: voice.on(1, 'tilt'), dur: 1.7, ease: ease.move });
  const rays = tl.channel('rays', 0);
  tl.tween(rays, 1, { at: voice.on(1, 'Every direction'), dur: 1.0, ease: ease.draw });
  tl.tween(rays, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });

  // ── line 2: the map beside the ball rewrites itself
  const side = tl.channel('side', 0);
  tl.tween(side, 1, { at: voice.on(2, 'flat map'), dur: 1.0, ease: ease.move });
  const tmO = tl.channel('tmO', 0); // the tilted map
  tl.tween(tmO, 1, { at: voice.on(2, 'flat map') + 0.3, dur: 0.8, ease: ease.enter });
  const tpos = tl.channel<Box>('tpos', MAP2);
  const mapRot = tl.channel<Quat>('mapRot', qIdent, quatInterp);
  tl.tween(mapRot, quatInterp(qIdent, TILT)(0.72), { at: voice.on(2, 'slides'), dur: 1.5, ease: ease.move });
  tl.tween(mapRot, TILT, { at: voice.on(2, 'stretched'), dur: 1.0, ease: ease.move });

  // ── line 3: the ball becomes the upright map; the same window reads differently on the tilted one
  const ballOut = tl.channel('ballOut', 0);
  tl.tween(ballOut, 1, { at: voice.at(3), dur: 0.7, ease: ease.move });
  const upO = tl.channel('upO', 0); // the upright map (later the ball again)
  tl.tween(upO, 1, { at: voice.at(3) + 0.15, dur: 0.8, ease: ease.enter });
  const upos = tl.channel<Box>('upos', UP3);
  tl.tween(tpos, TL3, { at: voice.at(3), dur: 0.9, ease: ease.move });
  const names = tl.channel('names', 0); // "upright" and "tilted" beside the maps
  tl.tween(names, 1, { at: voice.at(3) + 0.5, dur: 0.6, ease: ease.enter });
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: voice.on(3, 'trained'), dur: 0.7, ease: ease.enter });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(3, 'reads'), dur: 1.4, ease: ease.linear });
  const wrong = tl.channel('wrong', 0);
  tl.tween(wrong, 1, { at: voice.on(3, 'no longer'), dur: 0.5, ease: ease.pop });
  // the key arrives with the first red cell of the scan, and stays until the overlap key replaces it in line 4
  const redKey = tl.channel('redKey', 0);
  tl.tween(redKey, 1, { at: voice.on(3, 'reads') + (1.4 * FIRST_RED_COL) / 16 / 1.15, dur: 0.4, ease: ease.enter });

  // ── line 4: V-JEPA's match score, 43 upright and 29 tilted, as two bars that stay
  const L4 = voice.at(4);
  // the red cells stay as long as their key does
  tl.tween(wrong, 0, { at: voice.on(4, 'outlines'), dur: 0.5, ease: ease.enter });
  tl.tween(redKey, 0, { at: voice.on(4, 'outlines'), dur: 0.5, ease: ease.enter });
  tl.tween(grid, 0, { at: L4, dur: 0.5, ease: ease.enter });
  const col = tl.channel('col', 0); // the maps move into a column
  tl.tween(col, 1, { at: L4, dur: 1.1, ease: ease.move });
  tl.tween(upos, UP4, { at: L4, dur: 1.1, ease: ease.move });
  // the tilted map goes down and round, so the two maps never cross
  tl.tween(tpos, { cx: 660, cy: 440, w: 420 }, { at: L4, dur: 0.6, ease: ease.move });
  tl.tween(tpos, TL4, { at: L4 + 0.5, dur: 0.75, ease: ease.move });
  tl.tween(names, 0, { at: L4, dur: 0.3, ease: ease.enter });
  tl.tween(names, 1, { at: L4 + 1.2, dur: 0.5, ease: ease.enter });
  const dimT = tl.channel('dimT', 0); // the tilted map rests while the upright one is scored
  tl.tween(dimT, 1, { at: L4 + 0.4, dur: 0.8, ease: ease.enter });
  const model = tl.channel('model', 0);
  tl.tween(model, 1, { at: L4 + 0.5, dur: 0.6, ease: ease.enter });
  const blobs = tl.channel('blobs', 0);
  tl.tween(blobs, 1, { at: voice.on(4, 'outlines'), dur: 0.8, ease: ease.enter });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: voice.on(4, 'match score'), dur: 0.6, ease: ease.enter });
  const overlap = tl.channel('overlap', 0);
  tl.tween(overlap, 1, { at: voice.on(4, 'overlap'), dur: 0.7, ease: ease.enter });
  const iou = tl.channel('iou', 0); // the metric's name, under the subtitle; it stays with the bars
  tl.tween(iou, 1, { at: voice.on(4, 'overlap'), dur: 0.6, ease: ease.enter });
  const upV = tl.channel('upV', 0);
  tl.tween(upV, 43.26, { at: voice.on(4, '43'), dur: 1.0, ease: ease.move });
  const n43 = tl.channel('n43', 0);
  tl.tween(n43, 1, { at: voice.on(4, '43'), dur: 0.4, ease: ease.enter });
  const t29 = voice.on(4, '29');
  tl.tween(blobs, 0, { at: t29, dur: 0.5, ease: ease.enter });
  tl.tween(overlap, 0, { at: t29, dur: 0.5, ease: ease.enter });
  tl.tween(dimT, 0, { at: t29 - 0.1, dur: 0.4, ease: ease.enter });
  const turnV = tl.channel('turnV', 0);
  tl.tween(turnV, 28.88, { at: t29, dur: 1.0, ease: ease.move });
  const n29 = tl.channel('n29', 0);
  tl.tween(n29, 1, { at: t29, dur: 0.4, ease: ease.enter });
  TURNS.forEach((q, i) => tl.tween(mapRot, q, { at: t29 + i * 0.62, dur: 0.55, ease: ease.move }));

  // ── line 5: the top and bottom edges, 4
  const L5 = voice.at(5);
  tl.tween(mapRot, TILT, { at: L5 - 0.4, dur: 0.9, ease: ease.move });
  const poles = tl.channel('poles', 0);
  tl.tween(poles, 1, { at: voice.on(5, 'top and bottom'), dur: 0.8, ease: ease.enter });
  const edgesBar = tl.channel('edgesBar', 0);
  tl.tween(edgesBar, 1, { at: voice.on(5, 'edges'), dur: 0.6, ease: ease.enter });
  const worse = tl.channel('worse', 0);
  tl.tween(worse, 1, { at: voice.on(5, 'far worse'), dur: 0.5, ease: ease.pop });
  const edgeV = tl.channel('edgeV', 0);
  tl.tween(edgeV, 3.66, { at: voice.on(5, '4'), dur: 0.8, ease: ease.move });
  const n4 = tl.channel('n4', 0);
  tl.tween(n4, 1, { at: voice.on(5, '4'), dur: 0.4, ease: ease.enter });

  // ── line 6: rebuild the model for spheres; the ordinary photos are thrown away
  const L6 = voice.at(6);
  const clear6 = tl.channel('clear6', 0); // bars, tilted map and their names leave
  tl.tween(clear6, 1, { at: L6, dur: 0.45, ease: ease.enter });
  tl.tween(tmO, 0, { at: L6, dur: 0.7, ease: ease.enter });
  tl.tween(upos, MAP6, { at: L6, dur: 1.0, ease: ease.move });
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: L6 + 0.45, dur: 0.6, ease: ease.enter });
  const photos = tl.channel('photos', 0);
  tl.tween(photos, 1, { at: L6 + 0.45, dur: 0.6, ease: ease.enter });
  const round = tl.channel('round', 0); // the frame becomes a sphere model
  tl.tween(round, 1, { at: voice.on(6, 'rebuild'), dur: 1.0, ease: ease.move });
  const wrap = tl.channel('wrap', 1); // the upright map wraps back onto its sphere: 1 = flat, 0 = ball
  tl.tween(wrap, 0, { at: voice.on(6, 'spheres'), dur: 1.3, ease: ease.move });
  const input = tl.channel('input', 0);
  tl.tween(input, 1, { at: voice.on(6, 'spheres') + 0.9, dur: 0.8, ease: ease.draw });
  const thrown = tl.channel('thrown', 0);
  tl.tween(thrown, 1, { at: voice.on(6, 'throws'), dur: 1.2, ease: ease.move });
  const drain = tl.channel('drain', 0);
  tl.tween(drain, 1, { at: voice.on(6, 'throws') + 0.2, dur: 1.6, ease: ease.linear });
  // with the photos gone, the ball and the bare model drift to the middle
  const mid6 = tl.channel('mid6', 0);
  const tMid = voice.on(6, 'throws') + 1.3;
  tl.tween(mid6, 1, { at: tMid, dur: 2.2, ease: ease.move });

  // ── line 7: specialists label many flat views; it costs; they expect upright
  const L7 = voice.at(7);
  tl.tween(frame, 0, { at: L7, dur: 0.6, ease: ease.enter });
  tl.tween(input, 0, { at: L7, dur: 0.4, ease: ease.enter });
  const bpos = tl.channel<Ball>('bpos', BALL6);
  tl.tween(bpos, { ...BALL6, cx: BALL6.cx + MID_DX }, { at: tMid, dur: 2.2, ease: ease.move });
  tl.tween(bpos, BALL7, { at: L7, dur: 1.0, ease: ease.move });
  const tiles = tl.channel('tiles', 0);
  tl.tween(tiles, 1, { at: L7 + 0.3, dur: 1.2, ease: ease.move });
  const tags = tl.channel('tags', 0);
  tl.tween(tags, 1, { at: voice.on(7, 'specialist'), dur: 1.4, ease: ease.linear });
  const tagName = tl.channel('tagName', 0);
  tl.tween(tagName, 1, { at: voice.on(7, 'specialist') + 0.5, dur: 0.5, ease: ease.enter });
  const tileName = tl.channel('tileName', 0);
  tl.tween(tileName, 1, { at: voice.on(7, 'many angles'), dur: 0.5, ease: ease.enter });
  const coins = tl.channel('coins', 0);
  tl.tween(coins, 1, { at: voice.on(7, 'costly') - 0.12, dur: 1.0, ease: ease.enter });
  const upright = tl.channel('upright', 0);
  tl.tween(upright, 1, { at: voice.on(7, 'everything'), dur: 0.5, ease: ease.pop });

  // ── line 8: everything clears but the two maps; the question
  const L8 = voice.at(8);
  const clear8 = tl.channel('clear8', 0);
  tl.tween(clear8, 1, { at: L8, dur: 0.7, ease: ease.enter });
  tl.tween(bpos, { cx: LEFT.cx, cy: LEFT.cy, r: 150 }, { at: L8, dur: 0.9, ease: ease.move });
  const unroll8 = tl.channel('unroll8', 0);
  tl.tween(unroll8, 1, { at: L8 + 0.75, dur: 1.2, ease: ease.move });
  tl.set(tpos, RIGHT, L8);
  tl.tween(tmO, 1, { at: L8 + 0.6, dur: 0.9, ease: ease.enter });
  const names8 = tl.channel('names8', 0);
  tl.tween(names8, 1, { at: L8 + 1.6, dur: 0.6, ease: ease.enter });
  const question = tl.channel('question', 0);
  tl.tween(question, 1, { at: voice.on(8, 'question'), dur: 0.6, ease: ease.enter });
  tl.tween(question, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });

  // ── line 9: one pin in each map, one thread between them, held still
  const pinL = tl.channel('pinL', 0);
  tl.tween(pinL, 1, { at: voice.on(9, 'window'), dur: 0.5, ease: ease.pop });
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: voice.on(9, 'same direction'), dur: 1.0, ease: ease.draw });
  const pinR = tl.channel('pinR', 0);
  tl.tween(pinR, 1, { at: voice.on(9, 'same direction') + 0.85, dur: 0.4, ease: ease.pop });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(9, 'direction'), dur: 0.5, ease: ease.enter });

  return {
    tl, phase, sway, ballIn, example, unroll, ballRot, rays, side, tmO, tpos, mapRot, ballOut, upO, upos, names, grid, scan, wrong, redKey, col, dimT,
    model, blobs, title, overlap, iou, upV, n43, turnV, n29, poles, edgesBar, worse, edgeV, n4, clear6, frame, photos, round, wrap, input, thrown,
    drain, mid6, bpos, tiles, tags, tagName, tileName, coins, upright, clear8, unroll8, names8, question, pinL, thread, pinR, same,
  };
}
const scene = buildScene();

const L = (a: number, b: number, u: number) => lerp(a, b, u);

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: { key: string }) => s.get(c as never) as T;
  const n = (c: { key: string }) => g<number>(c);
  const phase = n(scene.phase);
  const breath = phase;
  const sway = n(scene.sway);
  const side = n(scene.side);
  const ballOut = n(scene.ballOut);
  const unroll = n(scene.unroll);
  const ballRot = qMat(g<Quat>(scene.ballRot));
  const mapRotQ = g<Quat>(scene.mapRot);
  const mapRot = qMat(mapRotQ);
  const tpos = g<Box>(scene.tpos);
  const upos = g<Box>(scene.upos);
  const bpos = g<Ball>(scene.bpos);
  const tmO = n(scene.tmO);
  const upO = n(scene.upO);
  const col = n(scene.col);
  const clear6 = n(scene.clear6);
  const clear8 = n(scene.clear8);
  const wrap = n(scene.wrap);
  const unroll8 = n(scene.unroll8);

  // the ball's view: oblique with a slow sway; faces us while unrolling
  const yawSway = Math.sin(phase * 2 * Math.PI * 0.55) * 9 * sway;
  const viewQ = viewQuat(-32 + yawSway, 16);
  const view = qMat(viewQ);

  // ── the first ball (lines 0–2)
  const ball = {
    cx: L(BALL0.cx, BALL2.cx, side),
    cy: L(BALL0.cy, BALL2.cy, side),
    r: L(BALL0.r, BALL2.r, side) * (1 - ballOut * 0.25),
  };
  const ballO = n(scene.ballIn) * (1 - ballOut);
  const inUnroll = unroll > 0.001 && unroll < 0.999;
  const showMap0 = unroll >= 0.999;

  // ── patches over the maps (line 3)
  const grid = n(scene.grid);
  const scan = n(scene.scan);
  const wrong = n(scene.wrong);
  const poles = n(scene.poles) * (1 - clear6);
  const worse = n(scene.worse);
  const tiltAmt = mapRotAmount(mapRotQ);
  const flick = 0.75 + 0.25 * Math.sin(phase * 2 * Math.PI * 7.3) * Math.sin(phase * 2 * Math.PI * 3.1);
  const tcw = tpos.w / 16;
  const tx0 = tpos.cx - tpos.w / 2;
  const ty0 = tpos.cy - tpos.w / 4;
  const tiltedLayer = (
    <g>
      {grid > 0.001 && <PatchLines cx={tpos.cx} cy={tpos.cy} w={tpos.w} o={grid} />}
      {winPatches.map(([c, r]) => {
        const reach = clamp((scan * 1.15 - c / 16) * 6) * tiltAmt;
        const o = Math.max(reach * 0.5 * grid, wrong * tiltAmt) * flick;
        if (o <= 0.01) return null;
        return <rect key={`${c}-${r}`} x={tx0 + c * tcw + 2} y={ty0 + r * tcw + 2} width={tcw - 4} height={tcw - 4} rx={3} fill="#2a0c0a" fillOpacity={0.55 * o} stroke={STUD} strokeOpacity={o} strokeWidth={2.4} />;
      })}
      {scan > 0 && scan < 1 && <rect x={tx0 + scan * tpos.w - 2} y={ty0} width={4} height={tpos.w / 2} fill={INK} opacity={0.55 * Math.sin(scan * Math.PI)} />}
      {poles > 0.001 && (
        <g opacity={poles}>
          {[ty0 + 2, ty0 + tpos.w / 2 - tpos.w / 12].map((y) => (
            <rect key={y} x={tx0 + 2} y={y} width={tpos.w - 4} height={tpos.w / 12 - 2} fill={STUD} fillOpacity={0.12 + 0.22 * worse * flick} stroke={STUD} strokeWidth={2.5} />
          ))}
        </g>
      )}
    </g>
  );
  const ucw = upos.w / 16;
  const uprightLayer = (
    <g>
      {grid > 0.001 && <PatchLines cx={upos.cx} cy={upos.cy} w={upos.w} o={grid} />}
      {scan > 0 && scan < 1 && <rect x={upos.cx - upos.w / 2 + scan * upos.w - 2} y={upos.cy - upos.w / 4} width={4} height={upos.w / 2} fill={INK} opacity={0.55 * Math.sin(scan * Math.PI)} />}
      {ucw > 0 && <Overlap m={upos} blobs={n(scene.blobs)} overlap={n(scene.overlap)} />}
    </g>
  );

  // ── the "upright object": the upright map (lines 3–6), wrapped into a ball (6–8), unrolled again (8–9)
  let upright: ReactNode = null;
  if (upO > 0.001) {
    if (wrap >= 0.999) {
      upright = <RoomMap id="tilted-room-1-up" cx={upos.cx} cy={upos.cy} w={upos.w} room={I3} breath={breath} opacity={upO}>{uprightLayer}</RoomMap>;
    } else if (wrap > 0.001) {
      upright = <Unroll id="tilted-room-1-wrap" u={wrap} ball={BALL6} map={upos} room={I3} view={unrollView(viewQ, wrap)} breath={breath} opacity={upO} />;
    } else if (unroll8 <= 0.001) {
      upright = <RoomBall id="tilted-room-1-ball6" cx={bpos.cx} cy={bpos.cy} r={bpos.r} room={I3} view={view} breath={breath} opacity={upO} />;
    } else if (unroll8 < 0.999) {
      upright = <Unroll id="tilted-room-1-unroll8" u={unroll8} ball={bpos} map={LEFT} room={I3} view={unrollView(viewQ, unroll8)} breath={breath} opacity={upO} />;
    } else {
      upright = <RoomMap id="tilted-room-1-left" cx={LEFT.cx} cy={LEFT.cy} w={LEFT.w} room={I3} breath={breath} pin={n(scene.pinL)} />;
    }
  }

  // names beside the maps: above them side by side (line 3), beside them in the column (lines 4–5), above again (8–9)
  const nameAt = (m: Box): [number, number] => [L(m.cx - m.w / 2, m.cx + m.w / 2 + 16, col), L(m.cy - m.w / 4 - 16, m.cy - m.w / 4 + 24, col)];
  const namesO = n(scene.names) * (1 - clear6);
  const names8 = n(scene.names8);
  const [unx, uny] = nameAt(upos);
  const [tnx, tny] = nameAt(tpos);

  // score bars (lines 4–5)
  const barsO = n(scene.title) * (1 - clear6);
  const upV = n(scene.upV);
  const turnV = n(scene.turnV);
  const edgeV = n(scene.edgeV);
  const edgesO = n(scene.edgesBar) * (1 - clear6);
  const modelO = n(scene.model) * (1 - clear6);

  // line 6
  const frame = n(scene.frame);
  const round = n(scene.round);
  const photos = n(scene.photos);
  const thrown = n(scene.thrown);
  const drain = n(scene.drain);
  const input = n(scene.input);
  const feed = (phase * 4.2 * 0.5) % 1;

  // line 7
  const tiles = n(scene.tiles);
  const tags = n(scene.tags);
  const coins = n(scene.coins);
  const uprightMark = n(scene.upright);
  const ring7 = 1 - clear8;

  // lines 8–9
  const thread = n(scene.thread);
  const leftPin: P2 = mapPin(I3, LEFT.cx, LEFT.cy, LEFT.w);
  const rightPin: P2 = mapPin(TILTM, RIGHT.cx, RIGHT.cy, RIGHT.w);
  const rays = n(scene.rays);

  return (
    <g>
      {/* ── lines 0–2: the ball (and its unrolling) */}
      {!showMap0 && !inUnroll && ballO > 0.001 && (
        <RoomBall id="tilted-room-1-ball" cx={ball.cx} cy={ball.cy} r={ball.r} room={ballRot} view={view} opacity={ballO} breath={breath}>
          {rays > 0 &&
            RAYS.map((d, i) => {
              const q = ballXY(apply(mMul(view, ballRot), d), ball.cx, ball.cy, ball.r);
              const ex = L(ball.cx, q[0], rays);
              const ey = L(ball.cy, q[1], rays);
              const front = q[2] >= 0 ? 1 : 0.4;
              const c = i === 0 ? AMBER : INK;
              return (
                <g key={i} opacity={front}>
                  <line x1={ball.cx} y1={ball.cy} x2={ex} y2={ey} stroke={c} strokeWidth={i === 0 ? 2.2 : 1.4} strokeOpacity={i === 0 ? 0.95 : 0.6} />
                  <circle cx={ex} cy={ey} r={i === 0 ? 5 : 3.5} fill={c} />
                </g>
              );
            })}
          {rays > 0 && <circle cx={ball.cx} cy={ball.cy} r={5} fill={INK} opacity={rays} />}
        </RoomBall>
      )}
      {(inUnroll || showMap0) && (
        <Unroll id="tilted-room-1-unroll" u={unroll} ball={BALL0} map={BIGMAP} room={ballRot} view={unrollView(viewQ, unroll)} breath={breath} />
      )}
      <Label x={640} y={552} size={22} color={DIM} weight={500} opacity={n(scene.example)}>
        A drawn room, not a photo
      </Label>

      {/* ── the upright map / ball */}
      {upright}

      {/* ── the tilted map (lines 2–5, 8–9) */}
      {tmO > 0.001 && (
        <RoomMap
          id="tilted-room-1-map"
          cx={tpos.cx}
          cy={tpos.cy}
          w={tpos.w}
          room={mapRot}
          opacity={tmO}
          ink={1 - 0.45 * n(scene.dimT)}
          breath={breath}
          pin={n(scene.pinR)}
        >
          {tiltedLayer}
        </RoomMap>
      )}

      {/* names of the two maps */}
      {namesO > 0.001 && (
        <>
          <Label x={unx} y={uny} size={26} color={MAPC} anchor="start" weight={600} opacity={namesO}>
            upright
          </Label>
          <Label x={tnx} y={tny} size={26} color={MAPC} anchor="start" weight={600} opacity={namesO}>
            tilted
          </Label>
        </>
      )}
      {names8 > 0.001 && (
        <>
          <Label x={LEFT.cx - LEFT.w / 2} y={LEFT.cy - LEFT.w / 4 - 16} size={26} color={MAPC} anchor="start" weight={600} opacity={names8}>
            upright
          </Label>
          <Label x={RIGHT.cx + RIGHT.w / 2} y={RIGHT.cy - RIGHT.w / 4 - 16} size={26} color={MAPC} anchor="end" weight={600} opacity={names8}>
            tilted
          </Label>
        </>
      )}

      {/* line 3: what the red means */}
      {n(scene.redKey) > 0.001 &&
        (() => {
          // under the tilted map while the maps sit side by side; beside it, under its name, once they form a column
          const kx = L(tpos.cx - (128 * tpos.w) / TL3.w, tpos.cx + tpos.w / 2 + 16, col);
          const ky = L(tpos.cy + tpos.w / 4 + 26, tpos.cy - tpos.w / 4 + 48, col);
          return (
            <g opacity={n(scene.redKey)}>
              <rect x={kx} y={ky} width={22} height={22} rx={3} fill="#2a0c0a" stroke={STUD} strokeWidth={2.4} />
              <Label x={kx + 32} y={ky + 19} size={26} color={STUD} anchor="start" weight={600}>
                red = reads differently
              </Label>
            </g>
          );
        })()}

      {/* line 4: the overlap key beside the upright map */}
      {n(scene.blobs) > 0.001 && <OverlapKey x={UP4.cx + UP4.w / 2 + 16} y={186} blobs={n(scene.blobs)} overlap={n(scene.overlap)} />}

      {/* line 5: the edges, named beside the tilted map */}
      {poles > 0.001 && col > 0.5 && (
        <g opacity={poles}>
          <path
            d={`M${TL4.cx + TL4.w / 2 + 4} ${TL4.cy - TL4.w / 4 + 16} L${TL4.cx + TL4.w / 2 + 14} ${TL4.cy - 8} M${TL4.cx + TL4.w / 2 + 4} ${TL4.cy + TL4.w / 4 - 16} L${TL4.cx + TL4.w / 2 + 14} ${TL4.cy + 22}`}
            stroke={STUD}
            strokeWidth={2}
            fill="none"
          />
          <Label x={TL4.cx + TL4.w / 2 + 20} y={TL4.cy + 14} size={24} color={STUD} anchor="start" weight={600}>
            top and bottom edges
          </Label>
        </g>
      )}

      {/* ── lines 4–5: the match score */}
      <Label x={BX.turned} y={72} size={26} color={MAPC} weight={600} opacity={modelO}>
        V-JEPA 2.1 (large)
      </Label>
      {barsO > 0.001 && (
        <g opacity={barsO}>
          <Label x={BX.turned} y={114} size={34} weight={700}>
            match score
          </Label>
          <Label x={BX.turned} y={146} size={22} color={DIM} weight={500}>
            overlap with the right labels
          </Label>
          <Label x={BX.turned} y={170} size={18} color={DIM} weight={500} opacity={n(scene.iou)}>
            intersection over union, averaged over the room’s labels
          </Label>
          <Label x={BX.up - 30} y={BASE - 100 * PER + 7} size={20} color={DIM} weight={500} anchor="end">
            100
          </Label>
          <Label x={BX.up - 30} y={BASE + 7} size={20} color={DIM} weight={500} anchor="end">
            0
          </Label>
          <ScoreBar x={BX.up} base={BASE} perPoint={PER} value={upV} color="#dfe7f1" width={34} />
          <ScoreBar x={BX.turned} base={BASE} perPoint={PER} value={turnV} color={STUD} width={34} />
          <Label x={BX.up} y={BASE + 36} size={26} weight={600}>
            upright
          </Label>
          <Label x={BX.turned} y={BASE + 36} size={26} weight={600} color={STUD}>
            tilted
          </Label>
          <Label x={BX.up} y={BASE - upV * PER - 16} size={64} weight={700} opacity={n(scene.n43)}>
            43
          </Label>
          <Label x={BX.turned} y={BASE - turnV * PER - 16} size={64} weight={700} color={STUD} opacity={n(scene.n29)}>
            29
          </Label>
          {edgesO > 0.001 && (
            <g opacity={edgesO}>
              <ScoreBar x={BX.edges} base={BASE} perPoint={PER} value={edgeV} color={STUD} width={34} />
              <Label x={BX.edges} y={BASE + 36} size={26} weight={600} color={STUD}>
                edges
              </Label>
              <Label x={BX.edges} y={BASE - edgeV * PER - 16} size={64} weight={700} color={STUD} opacity={n(scene.n4)}>
                4
              </Label>
            </g>
          )}
        </g>
      )}

      {/* ── line 6: a sphere model, fed by ordinary photos that are then thrown away */}
      {frame > 0.001 && (
        <g transform={`translate(${MID_DX * n(scene.mid6)} 0)`}>
          <SphereModel o={frame} round={round} drain={drain} phase={phase} />
        </g>
      )}
      {input > 0.001 && (
        <g opacity={frame} transform={`translate(${MID_DX * n(scene.mid6)} 0)`}>
          <Thread from={[BALL6.cx + BALL6.r + 14, BALL6.cy]} to={[FRAME.cx - FRAME.s / 2 - 14, FRAME.cy]} bend={-30} progress={input} color={INK} width={2.2} />
          <Label x={(BALL6.cx + BALL6.r + FRAME.cx - FRAME.s / 2) / 2} y={BALL6.cy - 44} size={24} color={DIM} weight={500} opacity={clamp(input * 2 - 1)}>
            input
          </Label>
        </g>
      )}
      {photos > 0.001 && thrown < 1 && (
        <g opacity={photos * (1 - thrown)} transform={`translate(${280 * thrown} 0)`}>
          {[0, 1, 2, 3]
            .map((i) => <Photo key={i} x={STACK.x + i * 14} y={STACK.y - i * 14} o={1 - i * 0.18} />)
            .reverse()}
          {thrown < 0.01 &&
            [0, 1, 2].map((k) => {
              const f = (feed + k / 3) % 1;
              return <Photo key={`f${k}`} x={lerp(STACK.x - 40, FRAME.cx + 70, f)} y={STACK.y + 10} o={span(f, 0, 0.12) * (1 - span(f, 0.65, 1))} s={lerp(0.8, 0.3, f)} />;
            })}
          <Label x={STACK.x + 20} y={STACK.y + 112} size={28} weight={600}>
            ordinary photos
          </Label>
        </g>
      )}

      {/* ── line 7: a ring of flat views, each labelled by a specialist; coins for the cost */}
      {tiles > 0.001 && ring7 > 0.001 && (
        <>
          {TILES.map((t, i) => {
            const p = clamp(tiles * 1.8 - i * 0.1);
            const k = p * ring7;
            if (k <= 0.001) return null;
            const x = L(BALL7.cx, t.x, k);
            const y = L(BALL7.cy, t.y, k);
            const sc = L(0.3, 1, k);
            const tag = clamp(tags * 9 - i);
            const art = tileArt[i];
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(${sc})`} opacity={clamp(k * 1.5)}>
                <defs>
                  <clipPath id={`tilted-room-1-tile-${i}`}>
                    <rect x={-TW / 2} y={-TH / 2} width={TW} height={TH} rx={5} />
                  </clipPath>
                </defs>
                <rect x={-TW / 2} y={-TH / 2} width={TW} height={TH} rx={5} fill="#0e141d" stroke={MAPC} strokeOpacity={0.7} strokeWidth={1.5} />
                <g clipPath={`url(#tilted-room-1-tile-${i})`}>
                  <path d={art.lines} fill="none" stroke={INK} strokeOpacity={0.8} strokeWidth={1.3} />
                  <path d={art.win} fill="none" stroke={AMBER} strokeWidth={1.8} />
                </g>
                {tag > 0 && (
                  <g opacity={tag} transform={`translate(${TW / 2 - 6} ${-TH / 2 + 6}) scale(${L(0.4, 1, tag)})`}>
                    <rect x={-34} y={-12} width={40} height={22} rx={6} fill={INK} />
                    <rect x={-27} y={-4} width={20} height={3} rx={1.5} fill="#0e141d" />
                    <rect x={-27} y={2} width={13} height={3} rx={1.5} fill="#0e141d" />
                  </g>
                )}
                {uprightMark > 0 && (
                  <g opacity={uprightMark} transform={`translate(${-TW / 2 + 16} ${-TH / 2 + 20}) scale(${L(0.5, 1, uprightMark)})`}>
                    <path d="M-9 6 L0 -6 L9 6" fill="none" stroke={STUD} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
              </g>
            );
          })}
          <Label x={TILES[5].x - TW / 2 - 16} y={TILES[5].y + 8} size={26} weight={600} anchor="end" opacity={n(scene.tileName) * ring7}>
            views from
          </Label>
          <Label x={TILES[5].x - TW / 2 - 16} y={TILES[5].y + 40} size={26} weight={600} anchor="end" opacity={n(scene.tileName) * ring7}>
            many angles
          </Label>
          {/* the tag on the upper-right tile, named beside it */}
          <g opacity={n(scene.tagName) * ring7}>
            <path d={`M${TILES[1].x + TW / 2 + 4} ${TILES[1].y - TH / 2 + 4} L${TILES[1].x + TW / 2 + 22} ${TILES[1].y - TH / 2 - 10}`} stroke={INK} strokeWidth={1.8} />
            <Label x={TILES[1].x + TW / 2 + 26} y={TILES[1].y - TH / 2 - 8} size={26} weight={600} anchor="start">
              specialist label
            </Label>
          </g>
          {coins > 0.001 && (
            <g opacity={ring7}>
              <Coins x={1172} base={520} n={Math.max(1, Math.round(coins * 9))} grow={coins} o={1} />
              <Label x={1172} y={560} size={28} weight={600} opacity={clamp(coins * 2)}>
                cost
              </Label>
            </g>
          )}
        </>
      )}

      {/* ── lines 8–9: the question; one pin, one thread */}
      <Label x={640} y={128} size={42} opacity={n(scene.question)}>
        No labels. Still the same room?
      </Label>
      {thread > 0 && (
        <>
          <Thread from={leftPin} to={rightPin} bend={-150} progress={thread} width={2.6} />
          <Label x={(leftPin[0] + rightPin[0]) / 2} y={Math.min(leftPin[1], rightPin[1]) - 104} size={30} color={AMBER} opacity={n(scene.same)}>
            same direction
          </Label>
        </>
      )}
    </g>
  );
}

/** 0 when upright, 1 at the full quarter tilt (or more). */
function mapRotAmount(q: Quat): number {
  const ang = 2 * Math.acos(clamp(Math.abs(q[0]), 0, 1));
  return clamp(ang / (Math.PI / 2));
}

function PatchLines({ cx, cy, w, o }: { cx: number; cy: number; w: number; o: number }) {
  const h = w / 2;
  const cw = w / 16;
  let d = '';
  for (let i = 1; i < 16; i++) d += `M${cx - w / 2 + i * cw} ${cy - h / 2}v${h}`;
  for (let j = 1; j < 8; j++) d += `M${cx - w / 2} ${cy - h / 2 + j * cw}h${w}`;
  return <path d={d} fill="none" stroke={INK} strokeOpacity={0.32 * o} strokeWidth={1.2} />;
}

/** The model's outlines over the right labels' regions, with the overlapping part lit. Draw inside the map's clip. */
function Overlap({ m, blobs, overlap }: { m: Box; blobs: number; overlap: number }) {
  if (blobs <= 0.001) return null;
  return (
    <g>
      <defs>
        {REGIONS.map((r, i) => (
          <clipPath key={i} id={`tilted-room-1-truth-${i}`}>
            <path d={placed(r.truth, m)} />
          </clipPath>
        ))}
      </defs>
      {REGIONS.map((r, i) => (
        <g key={i}>
          <path d={placed(r.model, m)} fill={MODEL_C} fillOpacity={0.2 * blobs} stroke={MODEL_C} strokeOpacity={0.7 * blobs} strokeWidth={1.6} />
          {overlap > 0.001 && (
            <>
              <path d={placed(r.model, m)} clipPath={`url(#tilted-room-1-truth-${i})`} fill={MODEL_C} fillOpacity={0.45 * overlap} />
              <path d={placed(r.truth, m)} fill="none" stroke={INK} strokeOpacity={0.95 * overlap} strokeWidth={2} strokeDasharray="6 5" />
            </>
          )}
        </g>
      ))}
    </g>
  );
}

function OverlapKey({ x, y, blobs, overlap }: { x: number; y: number; blobs: number; overlap: number }) {
  const row = 34;
  return (
    <g>
      <g opacity={blobs}>
        <rect x={x} y={y - 15} width={28} height={18} rx={4} fill={MODEL_C} fillOpacity={0.2} stroke={MODEL_C} strokeOpacity={0.7} strokeWidth={1.6} />
        <Label x={x + 38} y={y} size={22} anchor="start" weight={500}>
          model’s outline
        </Label>
      </g>
      <g opacity={overlap}>
        <rect x={x} y={y + row - 15} width={28} height={18} rx={2} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="6 5" />
        <Label x={x + 38} y={y + row} size={22} anchor="start" weight={500}>
          right labels
        </Label>
        <rect x={x} y={y + row * 2 - 15} width={28} height={18} rx={4} fill={MODEL_C} fillOpacity={0.65} />
        <Label x={x + 38} y={y + row * 2} size={22} anchor="start" weight={600}>
          overlap
        </Label>
      </g>
    </g>
  );
}

/** The new model for spheres: a frame of learned weights that turns round, then is left bare. */
function SphereModel({ o, round, drain, phase }: { o: number; round: number; drain: number; phase: number }) {
  const { cx, cy, s } = FRAME;
  const rx = L(22, s / 2, round);
  const lit = 1 - drain;
  return (
    <g opacity={o}>
      <defs>
        <clipPath id="tilted-room-1-frame">
          <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} rx={rx} />
        </clipPath>
        <radialGradient id="tilted-room-1-frame-glow" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#8fb8ff" stopOpacity={0.22 * lit} />
          <stop offset="100%" stopColor="#8fb8ff" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={cx - s / 2 - 10} y={cy - s / 2 - 10} width={s + 20} height={s + 20} rx={rx + 10} fill="none" stroke={INK} strokeOpacity={0.08} strokeWidth={10} />
      <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} rx={rx} fill="#0d131c" stroke={INK} strokeOpacity={0.85} strokeWidth={2.2} />
      <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} rx={rx} fill="url(#tilted-room-1-frame-glow)" />
      <g clipPath="url(#tilted-room-1-frame)">
        {DOTS.map(([x, y], i) => {
          // each dot goes dark at its own moment as the learning drains away
          const k = clamp(drain * 1.6 - ((i * 37) % 49) / 49 * 0.6);
          const tw = 0.85 + 0.15 * Math.sin(phase * Math.PI * 2 * 1.3 + i);
          return (
            <g key={i}>
              <circle cx={cx + x} cy={cy + y} r={6.5} fill="none" stroke={MAPC} strokeOpacity={0.35} strokeWidth={1.2} />
              <circle cx={cx + x} cy={cy + y} r={5.5} fill="#cfe0ff" opacity={(1 - k) * tw} />
            </g>
          );
        })}
      </g>
      <Label x={cx} y={cy + s / 2 + 44} size={28} weight={600} opacity={1 - clamp(round * 2)}>
        model
      </Label>
      <Label x={cx} y={cy + s / 2 + 44} size={28} weight={600} opacity={clamp(round * 2 - 1)}>
        sphere model
      </Label>
    </g>
  );
}

/** An ordinary photo: a little landscape card. */
function Photo({ x, y, o, s = 1 }: { x: number; y: number; o: number; s?: number }) {
  const w = 150;
  const h = 110;
  if (o <= 0.001) return null;
  return (
    <g opacity={o} transform={`translate(${x} ${y}) scale(${s * 1.15}) translate(${-w / 2} ${-h / 2})`}>
      <rect width={w} height={h} rx={6} fill="#141c28" stroke={MAPC} strokeOpacity={0.8} strokeWidth={1.5} />
      <path d={pathOf([[10, 92], [48, 46], [72, 72], [98, 38], [140, 92]])} fill="none" stroke={INK} strokeOpacity={0.75} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={116} cy={28} r={10} fill="none" stroke={INK} strokeOpacity={0.75} strokeWidth={2} />
    </g>
  );
}

/** A stack of coins: the cost of preparing labels. */
function Coins({ x, base, n, grow, o }: { x: number; base: number; n: number; grow: number; o: number }) {
  if (o <= 0.001 || n <= 0) return null;
  const out = [];
  for (let i = 0; i < n; i++) {
    const y = base - i * 13;
    out.push(
      <g key={i}>
        <ellipse cx={x} cy={y + 5} rx={34} ry={11} fill="#5d6675" />
        <rect x={x - 34} y={y - 1} width={68} height={6} fill="#5d6675" />
        <ellipse cx={x} cy={y - 1} rx={34} ry={11} fill="#cfd6e0" stroke="#8a94a3" strokeWidth={1} />
        <ellipse cx={x} cy={y - 1} rx={22} ry={6.5} fill="none" stroke="#8a94a3" strokeWidth={1.2} />
      </g>,
    );
  }
  return <g opacity={o * clamp(grow * 3)}>{out}</g>;
}

export const vizScene = () => scene;

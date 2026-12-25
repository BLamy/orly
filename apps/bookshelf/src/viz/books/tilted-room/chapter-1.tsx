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
  ROOM_LINES,
  RoomBall,
  RoomMap,
  STUD,
  ScoreBar,
  TILT,
  Thread,
  Unroll,
  WALL_RING,
  WIN_DIR,
  WIN_LINES,
  WIN_RING,
  apply,
  ballPin,
  ballXY,
  clamp,
  dirOf,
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
  smooth,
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
const BALL2 = { cx: 330, cy: 300, r: 175 };
const MAP2 = { cx: 925, cy: 300, w: 560 };
// line 0: one model's score, a plain bar beside the ball
const BAR0 = { x: 960, top: 180, h: 240, w: 44 };
// …and from "sphere", smaller at the left edge, beside the ball
const BAR0L = { x: 80, top: 140, h: 170, w: 32 };
// line 9: the small glass ball between the two maps
const BALL9 = { cx: 640, cy: 144, r: 50 };
// line 3: the two maps side by side
const UP3 = { cx: 340, cy: 290, w: 540 };
const TL3 = { cx: 940, cy: 290, w: 540 };
// line 4: one big map, then a pile of test maps on the left and a fan of turned ones in the middle, each with its bar
const BIG4 = { cx: 640, cy: 330, w: 600 };
const PILE = { cx: 170, cy: 350, w: 200 };
const FAN = { cx: 760, cy: 350, w: 160 };
// line 5: the fan closes into one quarter-turn map
const SINGLE = { cx: 690, cy: 335, w: 340 };
const BASE = 520;
const PER = 2.6;
const BX = { up: 380, turned: 1135, ghost29: 445, edges: 1080 };
// line 6: the sphere model, and the pretrained model that can't go into it
const BALL6 = { cx: 255, cy: 300, r: 130 };
const MAP6 = { cx: 255, cy: 300, w: 380 };
const FRAME = { cx: 640, cy: 300, s: 230 };
const CRATE = { x: 1040, y: 290, w: 170, h: 136 };
const BUMP = FRAME.cx + FRAME.s / 2 + 12 - (CRATE.x - CRATE.w / 2); // how far the crate slides to reach the frame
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
  { truth: unitRing(WALL_RING), dx: 0.014, dy: 0.014, scale: 0.9, seed: 1 },
  { truth: unitRing(DOOR_RING), dx: -0.014, dy: 0.012, scale: 1.16, seed: 2 },
  { truth: unitRing(WIN_RING), dx: 0.012, dy: -0.01, scale: 1.24, seed: 3 },
].map((r) => ({ truth: r.truth, model: blobOf(r.truth, r.dx, r.dy, r.scale, r.seed) }));
const placed = (pts: P2[], m: { cx: number; cy: number; w: number }) => pathOf(pts.map(([x, y]) => [m.cx + x * m.w, m.cy + y * m.w])) + 'Z';
const MODEL_C = '#7fb0ff';

// line 4: the pile of test maps (upright rooms facing different ways) and the same maps turned, bounded, in a fan
const PILE_ROOMS = [40, 115, 200].map((d) => qMat(qAxis([0, 0, 1], d)));
const FAN_Q: Quat[] = [qAxis([0.3, 1, 0.2], -55), qAxis([1, 0.2, 0.4], 62), qAxis([0.2, -0.6, 1], 40), qAxis([-0.7, 1, 0], 70), qAxis([1, -0.5, 0.3], -38)];
const FAN_AT = FAN_Q.map((_, i) => ({ x: FAN.cx + (i - 2) * 92, y: FAN.cy + (i - 2) * (i - 2) * 7, rot: (i - 2) * 7 }));

// the eight flat photos cut from the ball in a ring
const TILES = Array.from({ length: 8 }, (_, i) => {
  const ang = ((-90 + i * 45) * Math.PI) / 180;
  return { lon: i * 45, x: BALL7.cx + Math.cos(ang) * 370, y: BALL7.cy + Math.sin(ang) * 196 };
});
const TW = 128;
const TH = 96;
const tileArt = TILES.map((t) => viewPaths(t.lon, -TW / 2, -TH / 2, TW, TH));

// the sphere model's (empty) weights, as a lattice of dots inside its frame; the crate's learned ones, lit
const DOTS: P2[] = [];
for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) DOTS.push([(i - 3) * 26, (j - 3) * 26]);
const CRATE_DOTS: P2[] = [];
for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) CRATE_DOTS.push([(i - 2) * 28, (j - 1.5) * 26]);

type Box = { cx: number; cy: number; w: number };
type Ball = { cx: number; cy: number; r: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const phase = tl.channel('phase', 0);
  tl.tween(phase, D / 4.2, { at: 0, dur: D, ease: ease.linear });
  const sway = tl.channel('sway', 1);

  // ── line 0: the stake (one model's score drains by a third), then the ball, unrolled beside itself
  const ballIn = tl.channel('ballIn', 0);
  tl.tween(ballIn, 1, { at: 0, dur: 0.9, ease: ease.enter });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(example, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  const bar0 = tl.channel('bar0', 0);
  tl.tween(bar0, 1, { at: voice.on(0, 'model'), dur: 0.5, ease: ease.enter });
  const drain0 = tl.channel('drain0', 0);
  tl.tween(drain0, 1, { at: voice.on(0, 'third'), dur: 1.1, ease: ease.move });
  // the dashed piece is named on "a third"; on "sphere" the bar and its labels slide to the left edge and stay to the line's end
  const lost0 = tl.channel('lost0', 0);
  tl.tween(lost0, 1, { at: voice.on(0, 'a third'), dur: 0.5, ease: ease.enter });
  const bar0Side = tl.channel('bar0Side', 0);
  tl.tween(bar0Side, 1, { at: voice.on(0, 'sphere'), dur: 1.0, ease: ease.move });
  tl.tween(bar0, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(sway, 0, { at: voice.on(0, 'sphere'), dur: 1.2, ease: ease.move });
  const side = tl.channel('side', 0);
  tl.tween(side, 1, { at: voice.on(0, 'sphere'), dur: 0.9, ease: ease.move });
  const unroll = tl.channel('unroll', 0);
  tl.tween(unroll, 1, { at: voice.on(0, 'unrolled'), dur: 1.6, ease: ease.move }); // flat by "map", then held through the quiet

  // ── line 1: the flat map slides back onto the ball, the ball comes back to the middle, then the camera tilts
  tl.tween(unroll, 0, { at: voice.at(1), dur: 0.85, ease: ease.move });
  tl.tween(side, 0, { at: voice.at(1), dur: 1.0, ease: ease.move });
  tl.tween(sway, 1, { at: voice.on(1, 'room'), dur: 2, ease: ease.move });
  const ballRot = tl.channel<Quat>('ballRot', qIdent, quatInterp);
  tl.tween(ballRot, TILT, { at: voice.on(1, 'tilt'), dur: 1.7, ease: ease.move });
  const rays = tl.channel('rays', 0);
  tl.tween(rays, 1, { at: voice.on(1, 'Every direction'), dur: 1.0, ease: ease.draw });
  tl.tween(rays, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });

  // ── line 2: the map beside the ball rewrites itself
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
  const names = tl.channel('names', 0); // "upright" and "tilted" above the maps
  tl.tween(names, 1, { at: voice.at(3) + 0.5, dur: 0.6, ease: ease.enter });
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: voice.on(3, 'vision model'), dur: 0.7, ease: ease.enter });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(3, 'reads'), dur: 1.4, ease: ease.linear });
  const wrong = tl.channel('wrong', 0);
  tl.tween(wrong, 1, { at: voice.on(3, 'no longer'), dur: 0.5, ease: ease.pop });
  // the key arrives with the first red cell of the scan
  const redKey = tl.channel('redKey', 0);
  tl.tween(redKey, 1, { at: voice.on(3, 'reads') + (1.4 * FIRST_RED_COL) / 16 / 1.15, dur: 0.4, ease: ease.enter });

  // ── line 4, in three steps: (1) the model's outlines on one big map, (2) the right labels and their overlap,
  // (3) the map joins a pile of 373 test maps (bar to 43), and the pile fans out into turned copies (coral bar to 29)
  const L4 = voice.at(4);
  tl.tween(wrong, 0, { at: L4, dur: 0.4, ease: ease.enter });
  tl.tween(redKey, 0, { at: L4, dur: 0.4, ease: ease.enter });
  tl.tween(grid, 0, { at: L4, dur: 0.4, ease: ease.enter });
  tl.tween(names, 0, { at: L4, dur: 0.3, ease: ease.enter });
  tl.tween(tmO, 0, { at: L4, dur: 0.45, ease: ease.enter });
  tl.tween(upos, BIG4, { at: L4 + 0.2, dur: 1.1, ease: ease.move });
  const head4 = tl.channel('head4', 0);
  tl.tween(head4, 1, { at: L4, dur: 0.6, ease: ease.enter });
  // the name spelled out, under the header, from "V-JEPA" to the end of the line
  const spell4 = tl.channel('spell4', 0);
  tl.tween(spell4, 1, { at: voice.on(4, 'V-JEPA'), dur: 0.6, ease: ease.enter });
  tl.tween(spell4, 0, { at: voice.end(4), dur: 0.5, ease: ease.enter });
  const blobs = tl.channel('blobs', 0);
  tl.tween(blobs, 1, { at: voice.on(4, 'outlines'), dur: 0.9, ease: ease.draw });
  const overlap = tl.channel('overlap', 0);
  tl.tween(overlap, 1, { at: voice.on(4, 'overlap'), dur: 0.7, ease: ease.enter });
  const tTest = voice.on(4, 'test');
  tl.tween(upos, PILE, { at: tTest, dur: 1.0, ease: ease.move });
  tl.tween(overlap, 0, { at: tTest, dur: 0.4, ease: ease.enter });
  tl.tween(blobs, 0, { at: tTest, dur: 0.4, ease: ease.enter });
  const pile = tl.channel('pile', 0);
  tl.tween(pile, 1, { at: tTest + 0.3, dur: 0.7, ease: ease.enter });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: voice.on(4, '43'), dur: 0.5, ease: ease.enter });
  const upV = tl.channel('upV', 0);
  tl.tween(upV, 43.26, { at: voice.on(4, '43'), dur: 1.0, ease: ease.move });
  const n43 = tl.channel('n43', 0);
  tl.tween(n43, 1, { at: voice.on(4, '43'), dur: 0.4, ease: ease.enter });
  const t29 = voice.on(4, '29');
  const turnV = tl.channel('turnV', 0);
  tl.tween(turnV, 28.88, { at: t29, dur: 1.0, ease: ease.move });
  const n29 = tl.channel('n29', 0);
  tl.tween(n29, 1, { at: t29, dur: 0.4, ease: ease.enter });
  const fan = tl.channel('fan', 0);
  tl.tween(fan, 1, { at: voice.on(4, 'rotations'), dur: 1.0, ease: ease.move });

  // ── line 5: the fan closes into one quarter-turn map; its top and bottom strips, a separate bar, 4
  const L5 = voice.at(5);
  const collapse = tl.channel('collapse', 0);
  tl.tween(collapse, 1, { at: L5, dur: 0.9, ease: ease.move });
  // the 43 and 29 bars sink to nameless ghosts at the left at once, so nothing on stage is compared with the 4
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: L5, dur: 0.6, ease: ease.linear });
  const poles = tl.channel('poles', 0);
  tl.tween(poles, 1, { at: voice.on(5, 'top and bottom'), dur: 0.8, ease: ease.enter });
  const stripCap = tl.channel('stripCap', 0);
  tl.tween(stripCap, 1, { at: voice.on(5, 'bottom') - 0.1, dur: 0.5, ease: ease.enter });
  const worst = tl.channel('worst', 0);
  tl.tween(worst, 1, { at: voice.on(5, 'worst'), dur: 0.5, ease: ease.enter });
  const quarterCap = tl.channel('quarterCap', 0);
  tl.tween(quarterCap, 1, { at: voice.on(5, 'quarter-turn'), dur: 0.5, ease: ease.enter });
  // its own bar on its own 0–100 axis comes in on "score", drains on "score" and lands on the spoken 4
  const axis4 = tl.channel('axis4', 0);
  tl.tween(axis4, 1, { at: voice.on(5, 'score') - 0.1, dur: 0.4, ease: ease.enter });
  const drop4 = tl.channel('drop4', 0);
  const t4 = voice.on(5, '4');
  const tScore = voice.on(5, 'score');
  tl.tween(drop4, 1, { at: tScore, dur: t4 - tScore, ease: ease.linear });
  const n4 = tl.channel('n4', 0);
  tl.tween(n4, 1, { at: t4, dur: 0.3, ease: ease.enter });

  // ── line 6: rebuild the model for spheres; the pretrained model won't go in, and what it learned is lost
  const L6 = voice.at(6);
  const clear6 = tl.channel('clear6', 0);
  tl.tween(clear6, 1, { at: L6, dur: 0.5, ease: ease.enter });
  tl.tween(upos, MAP6, { at: L6, dur: 1.0, ease: ease.move });
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: L6 + 0.45, dur: 0.6, ease: ease.enter });
  const crate = tl.channel('crate', 0);
  tl.tween(crate, 1, { at: L6 + 0.7, dur: 0.6, ease: ease.enter });
  const round = tl.channel('round', 0); // the frame becomes a sphere model
  tl.tween(round, 1, { at: voice.on(6, 'rebuild'), dur: 1.0, ease: ease.move });
  const wrap = tl.channel('wrap', 1); // the upright map wraps back onto its sphere: 1 = flat, 0 = ball
  tl.tween(wrap, 0, { at: voice.on(6, 'spheres'), dur: 1.3, ease: ease.move });
  const input = tl.channel('input', 0);
  tl.tween(input, 1, { at: voice.on(6, 'spheres') + 0.9, dur: 0.8, ease: ease.draw });
  const crateX = tl.channel('crateX', 0);
  const tStart = voice.on(6, 'start');
  tl.tween(crateX, 1, { at: tStart, dur: 0.4, ease: ease.linear });
  tl.tween(crateX, 0, { at: tStart + 0.4, dur: 0.8, ease: ease.pop });
  const jolt = tl.channel('jolt', 0);
  tl.tween(jolt, 1, { at: tStart + 0.4, dur: 0.06, ease: ease.linear });
  tl.tween(jolt, 0, { at: tStart + 0.46, dur: 0.4, ease: ease.enter });
  const lost = tl.channel('lost', 0);
  tl.tween(lost, 1, { at: voice.end(6), dur: 0.6, ease: ease.enter }); // "give up … pretrained models": gone once it is said

  // ── line 7: specialists label many flat views; it costs; they expect upright
  const L7 = voice.at(7);
  tl.tween(frame, 0, { at: L7, dur: 0.6, ease: ease.enter });
  tl.tween(input, 0, { at: L7, dur: 0.4, ease: ease.enter });
  const bpos = tl.channel<Ball>('bpos', BALL6);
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
  tl.tween(upright, 1, { at: voice.on(7, 'upright'), dur: 0.5, ease: ease.enter });
  // what the specialists are: up from the first word, gone when "every view upright" arrives
  const specKey = tl.channel('specKey', 0);
  tl.tween(specKey, 1, { at: L7, dur: 0.5, ease: ease.enter });
  tl.tween(specKey, 0, { at: voice.on(7, 'upright'), dur: 0.4, ease: ease.enter });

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

  // ── line 9: the pin lights on "hold", pulses on "window"; the thread leaves on "direction" and ties on "disagree"
  const pinL = tl.channel('pinL', 0);
  tl.tween(pinL, 1, { at: voice.on(9, 'hold'), dur: 0.5, ease: ease.pop });
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(9, 'window'), dur: 0.9, ease: ease.linear });
  const tDir = voice.on(9, 'direction');
  const tTie = voice.on(9, 'disagree');
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: tDir, dur: tTie - tDir, ease: ease.draw });
  const pinR = tl.channel('pinR', 0);
  tl.tween(pinR, 1, { at: tTie, dur: 0.4, ease: ease.pop });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: tDir, dur: 0.5, ease: ease.enter });
  // "On the sphere": the small glass ball from line 0 rises between the maps and stays
  const ballTop9 = tl.channel('ballTop9', 0);
  tl.tween(ballTop9, 1, { at: voice.on(9, 'On the sphere') - 0.9, dur: 0.9, ease: ease.move });

  return {
    tl, phase, sway, ballIn, example, bar0, drain0, lost0, bar0Side, ballTop9, unroll, ballRot, rays, side, tmO, tpos, mapRot, ballOut, upO, upos, names, grid, scan, wrong,
    redKey, head4, spell4, blobs, overlap, pile, title, upV, n43, turnV, n29, fan, collapse, ghost, poles, stripCap, quarterCap, worst, axis4, drop4, n4, clear6, frame,
    crate, round, wrap, input, crateX, jolt, lost, bpos, tiles, tags, tagName, tileName, coins, upright, specKey, clear8, unroll8, names8, question, pinL,
    pulse, thread, pinR, same,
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

  // ── line 0: one model's score, draining by a third
  const bar0 = n(scene.bar0);
  const keep0 = 1 - n(scene.drain0) / 3;
  const bar0Side = n(scene.bar0Side);
  const stakeX = L(BAR0.x, BAR0L.x, bar0Side);
  // it passes behind the ball on its way left: fade while it is inside the ball's width
  const ballL = ball.cx - ball.r - 24;
  const ballR = ball.cx + ball.r + 24;
  const stakeVis = bar0Side <= 0.001 || bar0Side >= 0.999 ? 1 : clamp(Math.max(stakeX - ballR, ballL - stakeX) / 40);

  // ── patches over the maps (line 3)
  const grid = n(scene.grid);
  const scan = n(scene.scan);
  const wrong = n(scene.wrong);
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
    </g>
  );
  const uprightLayer = (
    <g>
      {grid > 0.001 && <PatchLines cx={upos.cx} cy={upos.cy} w={upos.w} o={grid} />}
      {scan > 0 && scan < 1 && <rect x={upos.cx - upos.w / 2 + scan * upos.w - 2} y={upos.cy - upos.w / 4} width={4} height={upos.w / 2} fill={INK} opacity={0.55 * Math.sin(scan * Math.PI)} />}
      <Overlap m={upos} blobs={n(scene.blobs)} overlap={n(scene.overlap)} />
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

  const namesO = n(scene.names);
  const names8 = n(scene.names8);

  // ── lines 4–5: the pile, the fan, the bars
  const keep45 = 1 - clear6;
  const pile = n(scene.pile) * keep45;
  const fan = n(scene.fan);
  const collapse = n(scene.collapse);
  const fanO = clamp(fan * 4) * keep45;
  const head4 = n(scene.head4) * keep45;
  const barsO = n(scene.title) * keep45;
  const upV = n(scene.upV);
  const turnV = n(scene.turnV);
  const poles = n(scene.poles);
  const worst = n(scene.worst);
  const ghost = n(scene.ghost);
  const drop4 = n(scene.drop4);
  const edge4 = n(scene.axis4) * keep45;
  // the 29 bar fades out where it stood and comes back as a ghost beside the 43 (no trip across the stage)
  const turnX = ghost < 0.5 ? BX.turned : BX.ghost29;
  const turnO = ghost < 0.5 ? 1 - ghost * 2 : 0.16 * (ghost * 2 - 1);

  // line 6
  const frame = n(scene.frame);
  const round = n(scene.round);
  const input = n(scene.input);
  const crate = n(scene.crate) * (1 - n(scene.lost));

  // line 7
  const tiles = n(scene.tiles);
  const tags = n(scene.tags);
  const coins = n(scene.coins);
  const ring7 = 1 - clear8;

  // lines 8–9
  const thread = n(scene.thread);
  const leftPin: P2 = mapPin(I3, LEFT.cx, LEFT.cy, LEFT.w);
  const rightPin: P2 = mapPin(TILTM, RIGHT.cx, RIGHT.cy, RIGHT.w);
  const rays = n(scene.rays);
  const pulse = n(scene.pulse);
  const ball9 = n(scene.ballTop9);
  const ball9Y = BALL9.cy + (1 - ball9) * 60;
  const win9 = ballPin(I3, view, BALL9.cx, ball9Y, BALL9.r);

  return (
    <g>
      {/* line 0: one model's score, its lost third named; it slides behind the ball to the left edge on "sphere" */}
      {bar0 > 0.001 && <StakeBar keep={keep0} o={bar0 * stakeVis} side={bar0Side} lost={n(scene.lost0)} />}

      {/* ── lines 0–2: the ball */}
      {ballO > 0.001 && (
        <RoomBall id="tilted-room-1-ball" cx={ball.cx} cy={ball.cy} r={ball.r} room={ballRot} view={view} opacity={ballO} breath={breath} ink={1 - 0.75 * Math.sin(Math.PI * unroll)}>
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
      {/* line 0: the ball's surface peels off to the right and lies flat; line 1: it slides back on */}
      {unroll > 0.001 && <PeelMap u={unroll} ball={ball} room={ballRot} view={view} breath={breath} />}
      <Label x={ball.cx} y={L(552, 522, side)} size={22} color={DIM} weight={500} opacity={n(scene.example)}>
        a drawn stand-in for a 360° photo
      </Label>

      {/* ── the upright map / ball */}
      {upright}

      {/* ── the tilted map (lines 2–3, 8–9) */}
      {tmO > 0.001 && (
        <RoomMap id="tilted-room-1-map" cx={tpos.cx} cy={tpos.cy} w={tpos.w} room={mapRot} opacity={tmO} breath={breath} pin={n(scene.pinR)}>
          {tiltedLayer}
        </RoomMap>
      )}

      {/* names of the two maps */}
      {namesO > 0.001 && (
        <>
          <Label x={upos.cx - upos.w / 2} y={upos.cy - upos.w / 4 - 16} size={26} color={MAPC} anchor="start" weight={600} opacity={namesO}>
            upright
          </Label>
          <Label x={tpos.cx - tpos.w / 2} y={tpos.cy - tpos.w / 4 - 16} size={26} color={MAPC} anchor="start" weight={600} opacity={namesO}>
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
      {n(scene.redKey) > 0.001 && (
        <g opacity={n(scene.redKey)}>
          <rect x={tpos.cx - 128} y={tpos.cy + tpos.w / 4 + 26} width={22} height={22} rx={3} fill="#2a0c0a" stroke={STUD} strokeWidth={2.4} />
          <Label x={tpos.cx - 96} y={tpos.cy + tpos.w / 4 + 45} size={26} color={STUD} anchor="start" weight={600}>
            red = reads differently
          </Label>
        </g>
      )}

      {/* ── line 4: the model, and what overlap means */}
      <Label x={640} y={120} size={28} color={MAPC} weight={600} opacity={head4}>
        V-JEPA 2.1 (large), untouched
      </Label>
      <Label x={640} y={154} size={22} color={DIM} weight={500} opacity={n(scene.spell4) * keep45}>
        video joint-embedding predictive architecture
      </Label>
      <Label x={BIG4.cx} y={BIG4.cy + BIG4.w / 4 + 44} size={24} weight={500} opacity={n(scene.overlap)}>
        overlap = shared area ÷ combined area
      </Label>

      {/* the pile of test maps behind the upright map */}
      {pile > 0.001 && (
        <g opacity={pile}>
          {PILE_ROOMS.map((m, k) => {
            const d = (3 - k) * 12;
            return <RoomMap key={k} id={`tilted-room-1-pile-${k}`} cx={PILE.cx + d} cy={PILE.cy - d} w={PILE.w} room={m} ink={0.45} />;
          })}
        </g>
      )}
      {/* the turned copies: out of the pile into a fan (line 4), then closed into one quarter-turn map (line 5) */}
      {fanO > 0.001 &&
        FAN_AT.map((f, i) => {
          const mid = i === 2;
          const o = mid ? 1 : 1 - collapse;
          if (o <= 0.001) return null;
          const fx = L(PILE.cx, f.x, fan);
          const fy = L(PILE.cy, f.y, fan);
          const x = L(fx, SINGLE.cx, collapse);
          const y = L(fy, SINGLE.cy, collapse);
          const w = L(L(PILE.w, FAN.w, fan), SINGLE.w, collapse);
          const rot = L(f.rot * fan, 0, collapse);
          const q = mid ? quatInterp(FAN_Q[i], TILT)(collapse) : FAN_Q[i];
          const room = qMat(quatInterp(qIdent, q)(fan));
          const sx0 = x - w / 2;
          const sy0 = y - w / 4;
          return (
            <g key={i} opacity={o * fanO} transform={`rotate(${rot} ${x} ${y})`}>
              <RoomMap id={`tilted-room-1-fan-${i}`} cx={x} cy={y} w={w} room={room} edge={STUD} breath={breath}>
                {mid && poles > 0.001 && (
                  <g opacity={poles}>
                    {[sy0 + 1, sy0 + w / 2 - w / 12].map((yy) => (
                      <rect key={yy} x={sx0 + 1} y={yy} width={w - 2} height={w / 12 - 1} fill={STUD} fillOpacity={0.18 + 0.28 * worst * flick} stroke={STUD} strokeWidth={3} />
                    ))}
                  </g>
                )}
              </RoomMap>
            </g>
          );
        })}
      <Label x={PILE.cx} y={466} size={26} weight={600} opacity={pile}>
        373 test panoramas
      </Label>
      <Label x={FAN.cx} y={466} size={24} weight={600} color={STUD} opacity={fanO * clamp(1 - collapse * 3)}>
        30 rotations, up to a quarter turn
      </Label>
      <Label x={SINGLE.cx} y={SINGLE.cy + SINGLE.w / 4 + 40} size={24} weight={600} color={STUD} opacity={n(scene.stripCap) * keep45}>
        top and bottom strips,
      </Label>
      <Label x={SINGLE.cx} y={SINGLE.cy + SINGLE.w / 4 + 72} size={24} weight={600} color={STUD} opacity={n(scene.quarterCap) * keep45}>
        quarter-turn tilts only
      </Label>

      {/* the bars: 43 by the pile, 29 by the fan, 4 by the strips */}
      {barsO > 0.001 && (
        <g opacity={barsO}>
          <Label x={640} y={200} size={30} weight={700}>
            match score (segmentation mIoU)
          </Label>
          <g opacity={1 - 0.84 * ghost}>
            <ScoreBar x={BX.up} base={BASE} perPoint={PER} value={upV} color="#dfe7f1" width={40} track={ghost < 0.01} />
          </g>
          <g opacity={turnO}>
            <ScoreBar x={turnX} base={BASE} perPoint={PER} value={turnV} color={STUD} width={40} track={turnV > 0.01 && ghost < 0.01} />
          </g>
          <Label x={BX.up} y={BASE - upV * PER - 18} size={72} weight={700} opacity={n(scene.n43) * clamp(1 - ghost * 2)}>
            43
          </Label>
          <Label x={BX.turned} y={BASE - turnV * PER - 18} size={72} weight={700} color={STUD} opacity={n(scene.n29) * clamp(1 - ghost * 2)}>
            29
          </Label>
        </g>
      )}
      {edge4 > 0.001 && <DrainBar x={BX.edges} p={drop4} n4={n(scene.n4)} o={edge4} />}

      {/* ── line 6: a bare sphere model; the pretrained model bounces off it, then is lost */}
      {frame > 0.001 && (
        <g transform={`translate(${n(scene.jolt) * -7} 0)`}>
          <SphereModel o={frame} round={round} phase={phase} />
        </g>
      )}
      {input > 0.001 && (
        <g opacity={frame}>
          <Thread from={[BALL6.cx + BALL6.r + 14, BALL6.cy]} to={[FRAME.cx - FRAME.s / 2 - 14, FRAME.cy]} bend={-30} progress={input} color={INK} width={2.2} />
          <Label x={(BALL6.cx + BALL6.r + FRAME.cx - FRAME.s / 2) / 2} y={BALL6.cy - 44} size={24} color={DIM} weight={500} opacity={clamp(input * 2 - 1)}>
            input
          </Label>
        </g>
      )}
      {crate > 0.001 && <Crate dx={BUMP * n(scene.crateX)} o={crate} phase={phase} />}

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
          <Label x={56} y={72} size={24} weight={700} anchor="start" opacity={n(scene.specKey) * ring7}>
            specialist models:<tspan fill={DIM} fontWeight={500}> semantic, depth, normal</tspan>
          </Label>
          <Label x={BALL7.cx} y={TILES[4].y + TH / 2 + 40} size={26} weight={600} opacity={n(scene.upright) * ring7}>
            every view upright
          </Label>
        </>
      )}

      {/* ── lines 8–9: the question; one pin, one thread */}
      <Label x={640} y={128} size={42} opacity={n(scene.question)}>
        No labels. Still the same room?
      </Label>
      {pulse > 0 && pulse < 1 && (
        <circle cx={leftPin[0]} cy={leftPin[1]} r={10 + 46 * pulse} fill="none" stroke={AMBER} strokeWidth={3} opacity={1 - pulse} />
      )}
      {/* line 9: the small glass ball between the maps; the thread runs from the upright pin through its window to the tilted map */}
      {ball9 > 0.001 && (
        <RoomBall id="tilted-room-1-ball9" cx={BALL9.cx} cy={ball9Y} r={BALL9.r} room={I3} view={view} breath={breath} opacity={ball9} />
      )}
      {thread > 0 && (
        <>
          <Thread from={leftPin} to={[win9[0], win9[1]]} bend={-60} progress={clamp(thread * 2)} width={2.6} />
          <Thread from={[win9[0], win9[1]]} to={rightPin} bend={-28} progress={clamp(thread * 2 - 1)} width={2.6} />
          <circle cx={win9[0]} cy={win9[1]} r={4.5} fill={AMBER} opacity={clamp(thread * 4)} />
          <Label x={BALL9.cx} y={BALL9.cy - BALL9.r - 24} size={30} color={AMBER} opacity={n(scene.same)}>
            same direction
          </Label>
        </>
      )}
    </g>
  );
}

/** Line 0: one model's score, a plain bar with no scale; the lost third is left dashed and named. `side` moves it
 *  (smaller) to the left edge, its two labels stacked above it there, clear of the ball. */
function StakeBar({ keep, o, side, lost }: { keep: number; o: number; side: number; lost: number }) {
  const x = L(BAR0.x, BAR0L.x, side);
  const top = L(BAR0.top, BAR0L.top, side);
  const h = L(BAR0.h, BAR0L.h, side);
  const w = L(BAR0.w, BAR0L.w, side);
  const base = top + h;
  const fill = h * keep;
  const gap = h - fill;
  // labels, both anchored at their start: under the bar / beside the dashed piece, then stacked above the bar
  const nameX = L(BAR0.x - 104, 44, side);
  const nameY = L(BAR0.top + BAR0.h + 40, BAR0L.top - 56, side);
  const lostX = L(BAR0.x + BAR0.w / 2 + 16, 44, side);
  const lostY = L(top + gap / 2 + 9, BAR0L.top - 22, side);
  return (
    <g opacity={o}>
      {keep < 0.999 && (
        <rect x={x - w / 2} y={top} width={w} height={gap} rx={6} fill={STUD} fillOpacity={0.1} stroke={STUD} strokeOpacity={0.8} strokeWidth={2} strokeDasharray="7 6" />
      )}
      <rect x={x - w / 2 - 6} y={base - fill - 6} width={w + 12} height={fill + 12} rx={10} fill="#dfe7f1" opacity={0.1} />
      <rect x={x - w / 2} y={base - fill} width={w} height={fill} rx={6} fill="#dfe7f1" />
      <Label x={nameX} y={nameY} size={24} weight={600} anchor="start">
        one model’s score
      </Label>
      <Label x={lostX} y={lostY} size={24} weight={600} color={STUD} anchor="start" opacity={lost}>
        about a third lost
      </Label>
    </g>
  );
}

/** Line 5: a bar of its own on its own 0–100 axis: a sliver of coral drains down its empty track and lands at 4. */
function DrainBar({ x, p, n4, o }: { x: number; p: number; n4: number; o: number }) {
  const w = 40;
  const hpx = 3.66 * PER;
  const top = BASE - 100 * PER;
  const fall = p * p; // accelerating
  const y = L(top, BASE - hpx, fall);
  return (
    <g opacity={o}>
      <line x1={x - 46} y1={top} x2={x - 46} y2={BASE} stroke={DIM} strokeWidth={1.6} />
      {[top, BASE].map((yy) => <line key={yy} x1={x - 54} y1={yy} x2={x - 46} y2={yy} stroke={DIM} strokeWidth={1.6} />)}
      <Label x={x - 62} y={top + 8} size={22} color={DIM} weight={500} anchor="end">100</Label>
      <Label x={x - 62} y={BASE + 8} size={22} color={DIM} weight={500} anchor="end">0</Label>
      <rect x={x - w / 2} y={top} width={w} height={100 * PER} rx={w / 2} fill="none" stroke={STUD} strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="6 5" />
      {p < 0.999 && <rect x={x - w / 2 + 6} y={top} width={w - 12} height={Math.max(0, y - top)} rx={(w - 12) / 2} fill={STUD} opacity={0.14 * (1 - fall)} />}
      <g opacity={clamp(p * 10)}>
        <rect x={x - w / 2 - 5} y={y - 5} width={w + 10} height={hpx + 10} rx={8} fill={STUD} opacity={0.12} />
        <rect x={x - w / 2} y={y} width={w} height={hpx} rx={hpx / 2} fill={STUD} />
      </g>
      <Label x={x} y={y - 18} size={72} weight={700} color={STUD} opacity={n4}>
        4
      </Label>
    </g>
  );
}

// line 0: the ball's surface peels off from one edge. Each mark flies from its place on the ball to its place on the
// flat map; the map's right edge (the seam at the back of the ball) leaves first, its left edge last, and the finished
// map unfurls behind the marks that have landed.
const PEEL_S = 1.25;
const PEEL_GRAT: V3[][] = [];
for (let lon = -180; lon < 180; lon += 30) {
  const pts: V3[] = [];
  for (let lat = -90; lat <= 90; lat += 6) pts.push(dirOf(lon, lat));
  PEEL_GRAT.push(pts);
}
for (const lat of [-60, -30, 30, 60, 0]) {
  const pts: V3[] = [];
  for (let lon = -180; lon <= 180; lon += 6) pts.push(dirOf(lon, lat));
  PEEL_GRAT.push(pts);
}
function PeelMap({ u, ball, room, view, breath }: { u: number; ball: Ball; room: number[]; view: number[]; breath: number }) {
  const m = MAP2;
  const right = m.cx + m.w / 2;
  const left = m.cx - m.w / 2;
  const onBall = mMul(view, room);
  const place = (v: V3): { x: number; y: number; vis: boolean; moving: boolean } => {
    const [mx, my] = mapXY(apply(room, v), m.cx, m.cy, m.w);
    const [bx, by, bz] = ballXY(apply(onBall, v), ball.cx, ball.cy, ball.r);
    const f = (right - mx) / m.w;
    const k = smooth(clamp(u * (1 + PEEL_S) - PEEL_S * f));
    const lift = Math.sin(Math.PI * k) * 34;
    return { x: L(bx, mx, k), y: L(by, my, k) - lift, vis: bz >= 0 || k > 0.12, moving: k < 0.999 };
  };
  const paths = (lines: V3[][]): [string, string] => {
    let bright = '';
    let faint = '';
    for (const line of lines) {
      const pts = line.map((v) => ({ ...place(v), mx: mapXY(apply(room, v), m.cx, m.cy, m.w)[0] }));
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        if (Math.abs(a.mx - b.mx) > m.w / 2) continue; // across the seam
        if (!a.moving && !b.moving) continue; // landed: the map below draws it
        const seg = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        if (a.vis && b.vis) bright += seg;
        else faint += seg;
      }
    }
    return [bright, faint];
  };
  const [gb, gf] = paths(PEEL_GRAT);
  const [rb, rf] = paths(ROOM_LINES);
  const [wb, wf] = paths(WIN_LINES);
  const winPts = WIN_RING.map(place);
  const winMoving = winPts.some((q) => q.moving);
  const win = winMoving ? pathOf(winPts.map((q) => [q.x, q.y] as P2)) + 'Z' : '';
  // the landed part of the map: everything right of the column whose marks have just arrived
  const fArr = (u * (1 + PEEL_S) - 1) / PEEL_S;
  const xArr = Math.max(left, right - fArr * m.w);
  const sw = 1.55;
  const glow = 0.82 + 0.18 * Math.sin(breath * Math.PI * 2);
  return (
    <g>
      {fArr > 0 && (
        <g>
          <defs>
            <clipPath id="tilted-room-1-peel">
              <rect x={xArr} y={m.cy - m.w / 4 - 14} width={right + 14 - xArr} height={m.w / 2 + 28} />
            </clipPath>
          </defs>
          <g clipPath="url(#tilted-room-1-peel)">
            <RoomMap id="tilted-room-1-flat" cx={m.cx} cy={m.cy} w={m.w} room={room} breath={breath} />
          </g>
          {xArr > left + 1 && <line x1={xArr} y1={m.cy - m.w / 4} x2={xArr} y2={m.cy + m.w / 4} stroke={MAPC} strokeWidth={2} />}
        </g>
      )}
      <path d={gb} fill="none" stroke={MAPC} strokeOpacity={0.16} strokeWidth={1} />
      <path d={gf} fill="none" stroke={MAPC} strokeOpacity={0.06} strokeWidth={1} />
      {win && <path d={win} fill={AMBER} fillOpacity={0.5 * glow} />}
      <path d={rf} fill="none" stroke={INK} strokeOpacity={0.2} strokeWidth={sw * 0.8} />
      <path d={wf} fill="none" stroke={AMBER} strokeOpacity={0.3} strokeWidth={sw * 0.8} />
      <path d={rb} fill="none" stroke={INK} strokeOpacity={0.12} strokeWidth={sw * 4.5} strokeLinejoin="round" />
      <path d={rb} fill="none" stroke={INK} strokeOpacity={0.9} strokeWidth={sw * 1.35} strokeLinejoin="round" />
      <path d={wb} fill="none" stroke={AMBER} strokeOpacity={0.3} strokeWidth={sw * 6} />
      <path d={wb} fill="none" stroke={AMBER} strokeWidth={sw * 1.9} />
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

/** The model's outlines (thick solid blue) and, on "overlap", the right labels (thick dashed white); where they agree
 *  the area lights solid, where they don't it stays dark. Draw inside the map's clip. */
function Overlap({ m, blobs, overlap }: { m: Box; blobs: number; overlap: number }) {
  if (blobs <= 0.001) return null;
  const sw = m.w / 600;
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
          {overlap > 0.001 && <path d={placed(r.model, m)} clipPath={`url(#tilted-room-1-truth-${i})`} fill={MODEL_C} fillOpacity={(i === 0 ? 0.4 : 0.62) * overlap} />}
          <path d={placed(r.model, m)} fill="none" stroke={MODEL_C} strokeOpacity={blobs} strokeWidth={4.5 * sw} strokeLinejoin="round" />
          {overlap > 0.001 && <path d={placed(r.truth, m)} fill="none" stroke="#ffffff" strokeOpacity={overlap} strokeWidth={3.6 * sw} strokeDasharray={`${12 * sw} ${8 * sw}`} />}
        </g>
      ))}
    </g>
  );
}

/** The new model for spheres: a frame of empty weights that turns round. */
function SphereModel({ o, round, phase }: { o: number; round: number; phase: number }) {
  const { cx, cy, s } = FRAME;
  const rx = L(22, s / 2, round);
  return (
    <g opacity={o}>
      <defs>
        <clipPath id="tilted-room-1-frame">
          <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} rx={rx} />
        </clipPath>
      </defs>
      <rect x={cx - s / 2 - 10} y={cy - s / 2 - 10} width={s + 20} height={s + 20} rx={rx + 10} fill="none" stroke={INK} strokeOpacity={0.08} strokeWidth={10} />
      <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} rx={rx} fill="#0d131c" stroke={INK} strokeOpacity={0.85} strokeWidth={2.2} />
      <g clipPath="url(#tilted-room-1-frame)">
        {DOTS.map(([x, y], i) => (
          <circle key={i} cx={cx + x} cy={cy + y} r={6.5} fill="none" stroke={MAPC} strokeOpacity={0.3 + 0.08 * Math.sin(phase * Math.PI * 2 * 0.8 + i * 0.4)} strokeWidth={1.2} />
        ))}
      </g>
      <Label x={cx} y={cy + s / 2 + 44} size={28} weight={600} opacity={1 - clamp(round * 2)}>
        new model
      </Label>
      <Label x={cx} y={cy + s / 2 + 44} size={28} weight={600} opacity={clamp(round * 2 - 1)}>
        sphere model
      </Label>
    </g>
  );
}

/** A crate holding a pretrained model's learned weights, lit. */
function Crate({ dx, o, phase }: { dx: number; o: number; phase: number }) {
  const { x, y, w, h } = CRATE;
  const d = 22; // depth
  const x0 = x - w / 2 + dx;
  const y0 = y - h / 2;
  return (
    <g opacity={o}>
      <path d={`M${x0} ${y0}l${d} ${-d}h${w}l${-d} ${d}Z`} fill="#3a2f22" stroke={AMBER} strokeOpacity={0.55} strokeWidth={1.6} />
      <path d={`M${x0 + w} ${y0}l${d} ${-d}v${h}l${-d} ${d}Z`} fill="#241d15" stroke={AMBER} strokeOpacity={0.55} strokeWidth={1.6} />
      <rect x={x0} y={y0} width={w} height={h} rx={3} fill="#2c2419" stroke={AMBER} strokeOpacity={0.8} strokeWidth={2} />
      {CRATE_DOTS.map(([px, py], i) => (
        <g key={i}>
          <circle cx={x + dx + px} cy={y + py} r={10} fill="#cfe0ff" opacity={0.12} />
          <circle cx={x + dx + px} cy={y + py} r={5.5} fill="#cfe0ff" opacity={0.85 + 0.15 * Math.sin(phase * Math.PI * 2 * 1.3 + i)} />
        </g>
      ))}
      <Label x={x + dx + d / 2} y={y0 + h + 44} size={28} weight={600}>
        web-scale
      </Label>
      <Label x={x + dx + d / 2} y={y0 + h + 78} size={28} weight={600}>
        pretrained model
      </Label>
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

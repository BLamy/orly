// How to Build a Shed, chapter 2: a cross-section of the sloping lawn under the floor frame. Blocks and piers rise
// to one amber level line, and from above the layout is squared until its two diagonals agree.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BAD,
  BOARD,
  Backlight,
  Check,
  CubeFrame,
  DIM,
  Dim,
  GOOD,
  INK,
  LEVEL,
  Label,
  Lawn,
  LevelLine,
  STEEL,
  STONE,
  Solids,
  TAPE_A,
  TAPE_B,
  Tape,
  box,
  clamp,
  lawnZ,
  lerp,
  projector,
  rotY,
  shift,
  stag,
  view,
} from './cast';
import type { LawnOpts, Solid, V3, View } from './cast';

const voice = voiceTrack(recording);
const ID = 'how-to-build-a-shed-2';

const RING_COLOR = '#5d84ad';
const PAINT = '#f472b6';

// The lawn: falls 1 ft (12 in) across the 8 ft footprint, with a few bumps.
const BUMPS = 0.6;
const LAWN0: LawnOpts = { drop: 1, bumps: BUMPS };
const zAt = (x: number) => lawnZ(LAWN0, x);
/** the level line: block tops sit just under the sod at the uphill corner */
const LZ = -0.03;
/** where the floor first rests: on the highest bump */
const TOUCH = (() => {
  let best = -9;
  let bx = 0;
  for (let i = 0; i <= 160; i++) {
    const x = (i / 160) * 8;
    if (zAt(x) > best) {
      best = zAt(x);
      bx = x;
    }
  }
  return { z: best, x: bx };
})();

// The eight contact points: four corners and four wall midpoints. x = 8 gets piers and risers, the rest blocks.
const POINTS: [number, number][] = [
  [0, 0],
  [4, 0],
  [8, 0],
  [0, 4],
  [8, 4],
  [0, 8],
  [4, 8],
  [8, 8],
];
/** order in which they rise in the side view: left to right */
const RISE_ORDER = [0, 3, 5, 1, 6, 2, 4, 7];
const centre = (p: [number, number]): [number, number] => [clamp(p[0], 0.5, 7.55), clamp(p[1], 0.38, 7.62)];

// The leaning layout for the squaring example: a parallelogram with 8 ft sides whose diagonals are 128.9 in and 142.3 in.
const SKEW = Math.acos(0.0986);

const V_SIDE = view(-8, 9, 100, 640, 300, 4, 4, -0.6);
const V_TOP = view(0, 90, 46, 560, 290, 4, 4, 0);
const V_UP = view(-8, 9, 160, 640, 290, 2.4, 4, -0.5);
const V_DOWN = view(-8, 9, 170, 600, 300, 6.4, 4, -0.75);
const V_SET = view(-8, 9, 100, 640, 330, 4, 4, -0.2);
const V_FINAL = view(-6, 48, 56, 560, 300, 4, 4, 0);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const cam = tl.channel<View>('cam', V_SIDE);
  const ringZ = tl.channel('ringZ', TOUCH.z + 1.4);
  const ringOp = tl.channel('ringOp', 1);
  const tilt = tl.channel('tilt', 0);
  const flat = tl.channel('flat', 0);
  const firm = tl.channel('firm', 0);
  const levelDraw = tl.channel('levelDraw', 0);
  const wedge = tl.channel('wedge', 0);
  const dim12 = tl.channel('dim12', 0);
  const notLevel = tl.channel('notLevel', 0);
  const dots = tl.channel('dots', [0, 0, 0]);
  const count = tl.channel('count', 0);
  const mason = tl.channel('mason', 0);
  const masonL = tl.channel('masonL', 0);
  const contact = tl.channel('contact', 0);
  const upOp = tl.channel('upOp', 1);
  const block1 = tl.channel('block1', 0);
  const sink = tl.channel('sink', 0);
  const bubble = tl.channel('bubble', 0);
  const tamp = tl.channel('tamp', 0);
  const block2 = tl.channel('block2', 0);
  const pier = tl.channel('pier', 0);
  const riser = tl.channel('riser', 0);
  const post = tl.channel('post', 0);
  const bolt = tl.channel('bolt', 0);
  const fine = tl.channel('fine', 0);
  const sideOp = tl.channel('sideOp', 1);
  const frame = tl.channel('frame', 0);
  const snap = tl.channel('snap', 0);
  const marks = tl.channel('marks', 0);
  const marksOp = tl.channel('marksOp', 1);
  const layout = tl.channel('layout', 0);
  const square = tl.channel('square', 0);
  const tapes = tl.channel('tapes', [0, 0]);
  const rule = tl.channel('rule', 0);
  const tapeOp = tl.channel('tapeOp', 1);
  const sides = tl.channel('sides', 0);
  const rise = tl.channel('rise', 0);
  const glue = tl.channel('glue', 0);
  const argued = tl.channel('argued', 0);
  const ghost = tl.channel('ghost', 0);
  const finalD = tl.channel('finalD', 0);

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — the floor rests on one bump; never flat, never firm; the level line draws the problem
  tl.tween(ringZ, TOUCH.z, { at: voice.on(0, 'rest') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(flat, 1, { at: voice.on(0, 'never truly flat') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(firm, 1, { at: voice.on(0, 'never truly firm') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(levelDraw, 1, { at: voice.on(0, 'stretch'), dur: 1.4, ease: ease.draw });
  tl.tween(ringZ, LZ, { at: voice.on(0, 'stretch'), dur: 1.2, ease: ease.move });
  tl.tween(wedge, 1, { at: voice.on(0, 'problem') - 0.1, dur: 0.8, ease: ease.enter });

  // 1 — 12 in over 8 ft; dropped on it, the floor tilts
  tl.tween(flat, 0, { at: voice.at(1) - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(firm, 0, { at: voice.at(1) - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(dim12, 1, { at: voice.on(1, 'twelve') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tilt, 1, { at: voice.on(1, 'floor') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(notLevel, 1, { at: voice.on(1, 'won’t') - 0.1, dur: 0.5, ease: ease.enter });

  // 2 — back up to the line; contact points at the corners and midpoints; from above, eight; masonry
  tl.tween(tilt, 0, { at: voice.on(2, 'fix'), dur: 1.0, ease: ease.move });
  tl.tween(notLevel, 0, { at: voice.on(2, 'fix'), dur: 0.4, ease: ease.enter });
  tl.tween(dots, [1, 0, 0], { at: voice.on(2, 'one under') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(dots, [1, 1, 0], { at: voice.on(2, 'midpoint') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(dim12, 0, { at: voice.after(2, 'wall') + 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(wedge, 0, { at: voice.after(2, 'wall') + 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(cam, V_TOP, { at: voice.after(2, 'wall') + 0.05, dur: 1.4, ease: ease.move });
  tl.tween(dots, [1, 1, 1], { at: voice.after(2, 'wall') + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(count, 1, { at: voice.after(2, 'wall') + 0.6, dur: 1.0, ease: ease.linear });
  tl.tween(mason, 1, { at: voice.on(2, 'Masonry') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(masonL, 1, { at: voice.on(2, 'Masonry') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(contact, 1, { at: voice.on(2, 'contact') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(contact, 0, { at: voice.at(3) - 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(masonL, 0, { at: voice.at(3) - 0.5, dur: 0.5, ease: ease.enter });

  // 3 — uphill, close: a garden block slides in and sinks under the sod; leveled; tamped; a second one
  // the masonry and the frame stay while the camera tips down, and leave as the first garden block slides in
  tl.tween(count, 0, { at: voice.at(3) - 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(cam, V_UP, { at: voice.at(3) - 0.4, dur: 1.5, ease: ease.move });
  tl.tween(mason, 0, { at: voice.on(3, 'chunky') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(dots, [0, 0, 0], { at: voice.on(3, 'chunky') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(ringOp, 0, { at: voice.on(3, 'chunky') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(block1, 1, { at: voice.on(3, 'chunky') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(sink, 1, { at: voice.on(3, 'just below') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(bubble, 1, { at: voice.on(3, 'leveled') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(tamp, 1, { at: voice.on(3, 'tamped') - 0.1, dur: 1.8, ease: ease.linear });
  tl.tween(block2, 1, { at: voice.on(3, 'backbreaking') - 0.1, dur: 1.0, ease: ease.move });

  // 4 — downhill: a pier block, a short riser up to the line, cut from a 4x6, bolted; fine at this height
  tl.tween(cam, V_DOWN, { at: voice.at(4), dur: 1.5, ease: ease.move });
  tl.tween(upOp, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(pier, 1, { at: voice.on(4, 'concrete') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(riser, 1, { at: voice.on(4, 'short') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(post, 1, { at: voice.on(4, 'four-by-six') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bolt, 1, { at: voice.on(4, 'bolted') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(fine, 1, { at: voice.on(4, 'Fine') - 0.1, dur: 0.6, ease: ease.enter });

  // 5 — from above: the supports go; a throwaway frame lands on the exact footprint; eight marks
  tl.tween(sideOp, 0, { at: voice.at(5) - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(cam, V_TOP, { at: voice.at(5), dur: 1.6, ease: ease.move });
  tl.tween(ringOp, 1, { at: voice.on(5, 'floor frame') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ringOp, 0, { at: voice.on(5, 'temporary'), dur: 0.8, ease: ease.enter });
  tl.tween(frame, 1, { at: voice.on(5, 'temporary') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(snap, 1, { at: voice.on(5, 'exact') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(marks, 1, { at: voice.on(5, 'mark') - 0.1, dur: 1.2, ease: ease.linear });

  // 6 — blocks on the marks, leaning; two diagonals that disagree; nudged, slowly, until they read the same;
  //     only then the right angles land in the four corners
  tl.tween(frame, 0, { at: voice.end(5) + 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(snap, 0, { at: voice.end(5) + 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(marksOp, 0, { at: voice.at(6) + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(layout, 1, { at: voice.at(6), dur: 0.9, ease: ease.move });
  tl.tween(sides, 1, { at: voice.on(6, 'Opposite') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tapes, [1, 0], { at: voice.on(6, 'Measure') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(tapes, [1, 1], { at: voice.on(6, 'both ways') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(square, 1, { at: voice.on(6, 'Nudge') - 0.1, dur: voice.on(6, 'match') - voice.on(6, 'Nudge'), ease: ease.move });
  tl.tween(rule, 1, { at: voice.on(6, 'right angle') - 0.1, dur: 0.6, ease: ease.enter });

  // 7 — side view: support by support the tops rise to the line; glue; the frame lands; argued flat
  tl.tween(tapeOp, 0, { at: voice.at(7) - 0.3, dur: 0.6, ease: ease.enter });
  // the squared blocks are exactly where the supports stand: they stay through the turn and hand over to them
  tl.tween(layout, 0, { at: voice.on(7, 'Support') + 1.2, dur: 1.2, ease: ease.enter });
  tl.tween(rule, 0, { at: voice.at(7) - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(cam, V_SET, { at: voice.at(7) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(wedge, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(rise, 1, { at: voice.on(7, 'Support'), dur: 3.0, ease: ease.linear });
  tl.tween(wedge, 0, { at: voice.on(7, 'Support') + 2.0, dur: 1.2, ease: ease.enter });
  tl.tween(glue, 1, { at: voice.on(7, 'bead') - 0.1, dur: 1.0, ease: ease.draw });
  tl.set(ringZ, LZ + 1.4, voice.at(5));
  tl.tween(ringOp, 1, { at: voice.on(7, 'bead'), dur: 0.5, ease: ease.enter });
  tl.tween(ringZ, LZ, { at: voice.on(7, 'lock') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(argued, 1, { at: voice.on(7, 'slope') - 0.45, dur: 0.6, ease: ease.enter });

  // 8 — the finished shed's outline; then from above: eight supports, equal diagonals
  tl.tween(ghost, 1, { at: voice.on(8, 'None') - 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(cam, view(-14, 14, 46, 640, 380, 4, 4, 3.2), { at: voice.on(8, 'None') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(argued, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 0, { at: voice.on(8, 'Next') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(cam, V_FINAL, { at: voice.on(8, 'Next') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(finalD, 1, { at: voice.on(8, 'floor frame') - 0.1, dur: 1.2, ease: ease.draw });

  return {
    tl,
    life,
    cam,
    ringZ,
    ringOp,
    tilt,
    flat,
    firm,
    levelDraw,
    wedge,
    dim12,
    notLevel,
    dots,
    count,
    mason,
    masonL,
    contact,
    upOp,
    block1,
    sink,
    bubble,
    tamp,
    block2,
    pier,
    riser,
    post,
    bolt,
    fine,
    sideOp,
    frame,
    snap,
    marks,
    marksOp,
    layout,
    square,
    tapes,
    rule,
    tapeOp,
    sides,
    rise,
    glue,
    argued,
    ghost,
    finalD,
  };
}
const scene = buildScene();

/** the four boards of the floor frame, resting with their bottoms at z */
function ringSolids(z: number, tilt: number, op: number): Solid[] {
  const T = 0.3;
  const H = 0.46;
  const parts = [box(0, 0, z, 8, T, H), box(0, 8 - T, z, 8, T, H), box(0, T, z, T, 8 - 2 * T, H), box(8 - T, T, z, T, 8 - 2 * T, H)];
  const a = -Math.atan(1 / 8) * tilt;
  return parts.map((p) => ({ pts: tilt ? rotY(p, 0, zAt(0), a) : p, color: RING_COLOR, op, bias: -0.2 }));
}

/** one support at point i: a garden block (x < 8) or a pier block with a riser (x = 8). u: how far it has risen */
function supportSolids(i: number, u: number, op: number, parts = { block: 1, pier: 1, riser: 1 }): Solid[] {
  if (u <= 0 || op <= 0) return [];
  const [cx, cy] = centre(POINTS[i]);
  const out: Solid[] = [];
  const grow = (pts: V3[], zb: number) => pts.map(([x, y, z]) => [x, y, zb + (z - zb) * u] as V3);
  if (POINTS[i][0] < 8) {
    const zb = LZ - 0.667;
    out.push({ pts: grow(box(cx - 0.5, cy - 0.33, zb, 1, 0.66, 0.667), zb - 0.4), color: STONE, op: op * parts.block * clamp(u * 3) });
  } else {
    const g = zAt(cx) - 0.06;
    const ph = 0.55;
    const pierTop = g + ph;
    // a tapered pier block
    const b = 0.48;
    const tp = 0.32;
    const pts: V3[] = [];
    for (let k = 0; k < 2; k++)
      for (let j = 0; j < 2; j++)
        for (let ii = 0; ii < 2; ii++) {
          const w = k ? tp : b;
          pts.push([cx + (ii ? w : -w), cy + (j ? w : -w), g + k * ph]);
        }
    if (parts.pier > 0) out.push({ pts: grow(pts, g - 0.4), color: '#b7b2a8', op: op * parts.pier * clamp(u * 3) });
    if (parts.riser > 0) {
      const h = (LZ - pierTop) * parts.riser;
      if (h > 0.005) out.push({ pts: grow(box(cx - 0.15, cy - 0.23, pierTop, 0.3, 0.46, h), pierTop), color: BOARD, op: op * clamp(u * 3), bias: -0.05 });
    }
  }
  return out;
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const V = s.get(scene.cam);
  const sway = 3 * Math.sin(life * Math.PI * 2 * 2.5);
  const P = projector({ ...V, yaw: V.yaw + sway * (1 - V.pitch / 90) });
  const top = V.pitch / 90;
  const ringZ = s.get(scene.ringZ);
  const ringOp = s.get(scene.ringOp);
  const tilt = s.get(scene.tilt);
  const flat = s.get(scene.flat);
  const firm = s.get(scene.firm);
  const levelDraw = s.get(scene.levelDraw);
  const wedge = s.get(scene.wedge);
  const dim12 = s.get(scene.dim12);
  const notLevel = s.get(scene.notLevel);
  const [dotC, dotM, dotAll] = s.get(scene.dots);
  const count = s.get(scene.count);
  const mason = s.get(scene.mason);
  const masonL = s.get(scene.masonL);
  const contact = s.get(scene.contact);
  const upOp = s.get(scene.upOp);
  const block1 = s.get(scene.block1);
  const sink = s.get(scene.sink);
  const bubble = s.get(scene.bubble);
  const tamp = s.get(scene.tamp);
  const block2 = s.get(scene.block2);
  const pier = s.get(scene.pier);
  const riser = s.get(scene.riser);
  const post = s.get(scene.post);
  const bolt = s.get(scene.bolt);
  const fine = s.get(scene.fine);
  const sideOp = s.get(scene.sideOp);
  const frame = s.get(scene.frame);
  const snap = s.get(scene.snap);
  const marks = s.get(scene.marks);
  const marksOp = s.get(scene.marksOp);
  const layout = s.get(scene.layout);
  const square = s.get(scene.square);
  const [tA, tB] = s.get(scene.tapes);
  const rule = s.get(scene.rule);
  const tapeOp = s.get(scene.tapeOp);
  const sides = s.get(scene.sides);
  const rise = s.get(scene.rise);
  const glue = s.get(scene.glue);
  const argued = s.get(scene.argued);
  const ghost = s.get(scene.ghost);
  const finalD = s.get(scene.finalD);

  // the thumb presses the soil in
  const press = firm > 0 && firm < 1 ? Math.sin(firm * Math.PI) : 0;
  const dentX = 5.6;
  const lawnO: LawnOpts = {
    ...LAWN0,
    x0: lerp(-9, -18, top),
    x1: lerp(17, 28, top),
    y0: lerp(-0.02, -5, top),
    y1: 14,
    depth: 2.4,
    dentX,
    dent: 0.16 * firm,
    pulse: argued,
  };

  // the solids
  const solids: Solid[] = [];
  solids.push(...ringSolids(ringZ, tilt, ringOp));
  // the masonry blocks seen from above in line 2
  if (mason > 0.003)
    POINTS.forEach((_, i) => solids.push(...supportSolids(i, 1, mason, { block: 1, pier: 1, riser: 0 })));
  // line 3: the uphill blocks, front and back row at x = 0, then at x = 4
  if (sideOp > 0.003 && rise <= 0) {
    const slideIn = (k: number, i: number, dz: number) => {
      if (k <= 0) return;
      const ss = supportSolids(i, 1, sideOp * clamp(k * 3));
      ss.forEach((so) => solids.push({ ...so, pts: shift(so.pts, -2.5 * (1 - k), 0, dz) }));
    };
    const lift1 = 0.9 * (1 - sink);
    slideIn(block1, 0, lift1);
    slideIn(block1, 5, lift1);
    slideIn(block1, 3, lift1);
    slideIn(block2, 1, 0.9 * (1 - block2));
    slideIn(block2, 6, 0.9 * (1 - block2));
    if (pier > 0.003)
      [2, 4, 7].forEach((i) =>
        supportSolids(i, 1, sideOp, { block: 0, pier: 1, riser: riser }).forEach((so) =>
          solids.push({ ...so, pts: shift(so.pts, 0, 0, 0.8 * (1 - pier)), op: (so.op ?? 1) * clamp(pier * 3) }),
        ),
      );
  }
  // line 7: support by support, in order from left to right
  if (rise > 0) RISE_ORDER.forEach((i, k) => solids.push(...supportSolids(i, stag(rise, k, 8, 1.6), 1)));
  // line 8: the finished supports stay, seen from above
  // the crooked layout of line 6: blocks on the corners and midpoints of a parallelogram that straightens
  const skew = lerp(SKEW, Math.PI / 2, square);
  const ax = 8 * Math.cos(skew);
  const ay = 8 * Math.sin(skew);
  const off = (8 - ay) / 2;
  const lay = (p: [number, number]): [number, number] => [p[0] + (p[1] / 8) * ax - ax / 2, off + (p[1] / 8) * ay];
  if (layout > 0.003) {
    POINTS.forEach((p, i) => {
      const [cx, cy] = lay(p);
      const [hx, hy] = centre(p);
      const ddx = cx - p[0];
      const ddy = cy - p[1];
      void hx;
      void hy;
      supportSolids(i, 1, layout, { block: 1, pier: 1, riser: 0 }).forEach((so) => solids.push({ ...so, pts: shift(so.pts, ddx, ddy, 0) }));
    });
  }

  // screen points
  const ps = (x: number, y: number, z: number): [number, number] => {
    const q = P(x, y, z);
    return [q[0], q[1]];
  };
  const wedgePath = (() => {
    if (wedge <= 0.003) return '';
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = (i / 40) * 8;
      const q = P(x, 0, Math.min(LZ, zAt(x)));
      pts.push(`${q[0].toFixed(1)},${q[1].toFixed(1)}`);
    }
    const a = P(8, 0, LZ);
    const b = P(0, 0, LZ);
    return `M${pts.join('L')}L${a[0]},${a[1]}L${b[0]},${b[1]}Z`;
  })();

  // the crooked tapes: drawn readings are the example's; they meet 135.8 when square
  const A = lay([0, 0]);
  const B = lay([8, 0]);
  const C = lay([8, 8]);
  const D = lay([0, 8]);
  const shortRead = lerp(128.9, 135.8, square).toFixed(1);
  const longRead = lerp(142.3, 135.8, square).toFixed(1);
  const done = square > 0.98;

  const dotList: { p: [number, number]; on: number }[] = POINTS.map((p, i) => {
    const front = p[1] === 0;
    const corner = (p[0] === 0 || p[0] === 8) && (p[1] === 0 || p[1] === 8);
    let on = dotAll;
    if (front && corner) on = Math.max(on, dotC);
    if (front && p[0] === 4) on = Math.max(on, dotM);
    void i;
    return { p, on };
  });
  const shown = Math.round(count * 8);

  return (
    <g>
      <Backlight id={ID} x={640} y={300} r={560} color="#e0a030" op={0.07} />
      <Lawn o={lawnO} P={P} id={ID} />

      {/* the wedge of air between the level line and the grass */}
      {wedge > 0.003 && <path d={wedgePath} fill={LEVEL} opacity={0.28 * wedge} />}

      {/* the thumb, and the bumps circled */}
      {press > 0.01 && (
        <g opacity={clamp(press * 3)}>
          <line
            x1={ps(dentX, 0, 0)[0]}
            y1={ps(dentX, 0, zAt(dentX) - 0.16 * firm)[1] - 160}
            x2={ps(dentX, 0, 0)[0]}
            y2={ps(dentX, 0, zAt(dentX) - 0.16 * firm)[1] - 18}
            stroke="#e9c9a5"
            strokeWidth={34}
            strokeLinecap="round"
          />
        </g>
      )}
      <Label x={ps(dentX, 0, 0)[0] + 70} y={ps(dentX, 0, zAt(dentX))[1] - 110} size={32} color={BAD} anchor="start" op={clamp(firm * 3) * (firm < 1 ? 1 : 1)}>
        never firm
      </Label>
      {flat > 0.003 &&
        [1.2, 3.1].map((x, i) => (
          <ellipse key={i} cx={ps(x, 0, zAt(x))[0]} cy={ps(x, 0, zAt(x))[1]} rx={78} ry={30} fill="none" stroke={BAD} strokeWidth={3.5} opacity={flat} />
        ))}
      <Label x={ps(2.2, 0, zAt(2.2))[0]} y={ps(2.2, 0, zAt(2.2))[1] + 74} size={32} color={BAD} op={flat}>
        never flat
      </Label>

      <LevelLine P={P} z={LZ} y={0} x0={-2.5} x1={10.5} draw={levelDraw} op={1 - clamp((top - 0.6) / 0.3)} />
      <Label x={60} y={ps(-1.4, 0, LZ)[1] - 30} size={28} color={LEVEL} anchor="start" op={levelDraw * (1 - top) * (1 - clamp(rise * 4)) * (1 - block1)}>
        level line
      </Label>

      <Solids solids={solids} P={P} />

      {/* the floor frame named */}
      <Label x={ps(4, 0, ringZ + 0.46)[0]} y={ps(4, 0, ringZ + 0.46)[1] - 44} size={30} color="#8fb3da" op={ringOp * (1 - top) * (1 - tilt) * (1 - clamp(block1 * 3)) * (1 - argued) * (1 - ghost)}>
        floor
      </Label>

      {/* 12 in over 8 ft, and the tilted floor */}
      {dim12 > 0.003 && (
        <g>
          <Dim a={ps(8.5, 0, LZ)} b={ps(8.5, 0, zAt(8))} op={dim12} color={LEVEL} />
          <Label x={ps(8.5, 0, -0.5)[0] + 30} y={ps(8.5, 0, -0.5)[1] - 16} size={72} weight={800} color={LEVEL} anchor="start" op={dim12}>
            12 in
          </Label>
          <Label x={ps(8.5, 0, -0.5)[0] + 34} y={ps(8.5, 0, -0.5)[1] + 40} size={30} color={INK} anchor="start" op={dim12}>
            over 8 ft
          </Label>
        </g>
      )}
      <Label x={ps(3.2, 0, 1.6)[0]} y={ps(3.2, 0, 1.6)[1] - 30} size={34} color={BAD} op={notLevel}>
        floor not level
      </Label>

      {/* contact points */}
      {dotList.map(({ p, on }, i) =>
        on > 0.003 ? (
          <g key={i} opacity={on * (1 - mason)}>
            <circle cx={ps(...centre(p), LZ)[0]} cy={ps(...centre(p), LZ)[1]} r={26} fill={GOOD} opacity={0.18} />
            <circle cx={ps(...centre(p), LZ)[0]} cy={ps(...centre(p), LZ)[1]} r={13} fill={GOOD} stroke="#0b0f14" strokeWidth={2} />
          </g>
        ) : null,
      )}
      <Label x={lerp(640, 1000, top)} y={lerp(110, 326, top)} size={34} op={contact}>
        contact points
      </Label>
      {count > 0.003 && (
        <g opacity={clamp(count * 4)}>
          <Label x={1000} y={236} size={120} weight={800} color={GOOD}>
            {String(Math.max(1, shown))}
          </Label>
          <Label x={1000} y={374} size={28} color={DIM} op={clamp(count * 2 - 1)}>
            4 corners + 4 wall midpoints
          </Label>
        </g>
      )}
      <Label x={1000} y={440} size={30} color={STONE} op={masonL}>
        masonry, not soil
      </Label>

      {/* line 3: the garden block, named and measured; the level; the tamper */}
      {block1 > 0.003 && sideOp > 0.003 && rise <= 0 && (
        <g opacity={sideOp * upOp}>
          {tamp > 0 && (
            <path
              d={`M${[ps(-0.05, 0, LZ - 0.67), ps(1.05, 0, LZ - 0.67), ps(1.15, 0, LZ - 1.0), ps(-0.15, 0, LZ - 1.0)].map((q) => q.join(',')).join('L')}Z`}
              fill="#21150c"
              opacity={0.8 * clamp(tamp * 2)}
            />
          )}
          <Label x={ps(0.5, 0, LZ + 0.9 * (1 - sink))[0] + 40} y={ps(0.5, 0, LZ + 0.9 * (1 - sink))[1] - 120} size={32} color={INK} anchor="start" op={block1}>
            garden block
          </Label>
          <Dim
            a={ps(0, 0, LZ - 0.667 + 0.9 * (1 - sink) - 0.12)}
            b={ps(1, 0, LZ - 0.667 + 0.9 * (1 - sink) - 0.12)}
            text="12 in"
            off={-28}
            op={block1 * (1 - clamp(block2 * 2))}
            size={28}
          />
          <Dim a={ps(-0.12, 0, LZ + 0.9 * (1 - sink))} b={ps(-0.12, 0, LZ - 0.667 + 0.9 * (1 - sink))} text="8 in" off={44} op={block1 * (1 - clamp(block2 * 2))} size={28} />
          {bubble > 0.003 && (
            <g opacity={clamp(bubble * 4) * (1 - clamp(block2 * 2))}>
              <rect x={ps(0.1, 0, LZ)[0]} y={ps(0.1, 0, LZ)[1] - 40} width={ps(0.9, 0, LZ)[0] - ps(0.1, 0, LZ)[0]} height={30} rx={6} fill="#2c3644" stroke={INK} strokeWidth={2.5} />
              <rect x={(ps(0.1, 0, LZ)[0] + ps(0.9, 0, LZ)[0]) / 2 - 22} y={ps(0.1, 0, LZ)[1] - 35} width={44} height={20} rx={10} fill="#c8e86a" opacity={0.35} />
              <ellipse cx={(ps(0.1, 0, LZ)[0] + ps(0.9, 0, LZ)[0]) / 2 + 40 * (1 - bubble)} cy={ps(0.1, 0, LZ)[1] - 25} rx={11} ry={8} fill="#e8ffc0" />
            </g>
          )}
          {tamp > 0 && tamp < 1 && (
            <g>
              {(() => {
                const hit = Math.abs(Math.sin(tamp * Math.PI * 2));
                const x = ps(1.7, 0, 0)[0];
                const y = ps(1.7, 0, zAt(1.7))[1] - 6 - hit * 70;
                return (
                  <g stroke={STEEL} strokeLinecap="round">
                    <line x1={x} y1={y - 190} x2={x} y2={y - 14} strokeWidth={8} />
                    <rect x={x - 46} y={y - 14} width={92} height={14} rx={3} fill={STEEL} strokeWidth={0} />
                  </g>
                );
              })()}
            </g>
          )}
          <Label x={ps(2.3, 0, 0)[0]} y={ps(2.3, 0, 0)[1] - 150} size={30} color={GOOD} anchor="start" op={clamp(tamp * 3)}>
            level + tamped
          </Label>
        </g>
      )}
      {/* both uphill tops on the line */}
      {block2 > 0.5 && sideOp > 0.003 && rise <= 0 && (
        <line x1={ps(0, 0, LZ)[0]} y1={ps(0, 0, LZ)[1]} x2={ps(4.5, 0, LZ)[0]} y2={ps(4.5, 0, LZ)[1]} stroke={GOOD} strokeWidth={5} opacity={clamp(block2 * 2 - 1) * sideOp * upOp} />
      )}

      {/* line 4: the pier block, the riser, the post, the bolt, the height */}
      {pier > 0.003 && sideOp > 0.003 && rise <= 0 && (
        <g opacity={sideOp}>
          {(() => {
            const cx = 7.55;
            const g = zAt(cx) - 0.06;
            const pierTop = g + 0.55;
            const pB = ps(cx - 0.4, 0, g + 0.25);
            const rT = ps(cx + 0.15, 0, LZ);
            const rB = ps(cx + 0.15, 0, pierTop);
            const boltTop = ps(cx, 0, LZ + 0.25 * (1 - bolt));
            return (
              <g>
                <Label x={pB[0] - 40} y={pB[1] + 30} size={30} anchor="end" op={pier}>
                  pier block
                </Label>
                <line x1={rT[0] - 20} y1={rT[1] - 4} x2={rT[0] - 70} y2={rT[1] - 70} stroke={BOARD} strokeWidth={2} opacity={riser} />
                <Label x={rT[0] - 76} y={rT[1] - 130} size={30} anchor="end" color={BOARD} op={riser}>
                  short riser
                </Label>
                {post > 0.003 && (
                  <g opacity={post}>
                    <rect x={rT[0] - 316} y={rT[1] - 102} width={240} height={44} rx={8} fill="#2a2f22" stroke={BOARD} strokeWidth={2} />
                    <Label x={rT[0] - 196} y={rT[1] - 80} size={28} color={BOARD}>
                      from a 4x6 post
                    </Label>
                  </g>
                )}
                {bolt > 0.003 && (
                  <g opacity={clamp(bolt * 3)}>
                    <line x1={boltTop[0]} y1={boltTop[1]} x2={boltTop[0]} y2={boltTop[1] + (rB[1] - rT[1]) + 40} stroke={STEEL} strokeWidth={6} />
                    <rect x={boltTop[0] - 14} y={boltTop[1] - 8} width={28} height={10} rx={2} fill={STEEL} />
                  </g>
                )}
                {fine > 0.003 && (
                  <g opacity={fine}>
                    <Dim a={[rT[0] + 70, rT[1]]} b={[rB[0] + 70, rB[1]]} color={GOOD} />
                    <Label x={rT[0] + 96} y={(rT[1] + rB[1]) / 2 - 6} size={30} anchor="start" color={GOOD}>
                      short
                    </Label>
                    <Label x={rT[0] + 96} y={(rT[1] + rB[1]) / 2 + 34} size={26} anchor="start" color={DIM}>
                      fine only at this height
                    </Label>
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* line 5: the throwaway frame and eight paint marks */}
      {frame > 0.003 && (
        <g opacity={clamp(frame * 2)}>
          {(() => {
            const k = lerp(1.25, 1, frame);
            const q = [ps(0, 0, 0), ps(8, 0, 0), ps(8, 8, 0), ps(0, 8, 0)];
            const cx = (q[0][0] + q[2][0]) / 2;
            const cy = (q[0][1] + q[2][1]) / 2;
            const sc = q.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
            return (
              <g>
                <path d={`M${sc.map((p) => p.join(',')).join('L')}Z`} fill="none" stroke="#e7dcc4" strokeWidth={10} strokeLinejoin="miter" opacity={0.9} />
                {snap > 0.003 &&
                  sc.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={18 * snap} fill="none" stroke={GOOD} strokeWidth={4} opacity={snap} />)}
                <Label x={cx} y={sc[2][1] - 34} size={30} color="#e7dcc4">
                  throwaway frame
                </Label>
                <Label x={cx} y={sc[0][1] + 40} size={28} color={GOOD} op={snap}>
                  exact 8 ft × 8 ft
                </Label>
              </g>
            );
          })()}
        </g>
      )}
      {marks > 0.003 && marksOp > 0.003 && (
        <g opacity={marksOp}>
          {POINTS.map((p, i) => {
            const u = stag(marks, i, 8, 1.5);
            if (u <= 0) return null;
            const q = ps(...centre(p), 0);
            return (
              <g key={i} opacity={clamp(u * 2)}>
                <circle cx={q[0]} cy={q[1]} r={20 * u} fill={PAINT} opacity={0.35} />
                <circle cx={q[0]} cy={q[1]} r={10 * u} fill={PAINT} />
              </g>
            );
          })}
          <Label x={1000} y={290} size={34} color={PAINT} op={clamp(marks * 2 - 1)}>
            8 marks
          </Label>
        </g>
      )}

      {/* line 6: the diagonals */}
      {tapeOp > 0.003 && (
        <g opacity={tapeOp}>
          <Tape a={ps(B[0], B[1], 0.7)} b={ps(D[0], D[1], 0.7)} color={done ? GOOD : TAPE_A} text={`${shortRead} in`} draw={tA} at={0.27} />
          <Tape a={ps(A[0], A[1], 0.7)} b={ps(C[0], C[1], 0.7)} color={done ? GOOD : TAPE_B} text={`${longRead} in`} draw={tB} at={0.73} />
          <Label x={570} y={66} size={30} op={sides}>
            opposite sides equal
          </Label>
          <Label x={1010} y={190} size={34} color={done ? GOOD : BAD} op={clamp(tA * 2 - 1)}>
            {done ? 'equal' : 'leaning'}
          </Label>
          <Label x={1010} y={240} size={26} color={DIM} op={clamp(tA * 2 - 1)}>
            an example
          </Label>
          {rule > 0.003 && (
            <g opacity={rule}>
              {/* a right-angle mark in each of the four corners */}
              {[
                [A, B, D],
                [B, C, A],
                [C, D, B],
                [D, A, C],
              ].map(([o, m, n], i) => {
                const O = ps(o[0], o[1], 0.7);
                const M = ps(m[0], m[1], 0.7);
                const N = ps(n[0], n[1], 0.7);
                const u = (Q: [number, number]) => {
                  const dx = Q[0] - O[0];
                  const dy = Q[1] - O[1];
                  const l = Math.hypot(dx, dy) || 1;
                  return [(dx / l) * 30 * rule, (dy / l) * 30 * rule];
                };
                const [ax2, ay2] = u(M);
                const [bx2, by2] = u(N);
                return (
                  <path
                    key={i}
                    d={`M${O[0] + ax2},${O[1] + ay2}L${O[0] + ax2 + bx2},${O[1] + ay2 + by2}L${O[0] + bx2},${O[1] + by2}`}
                    fill="none"
                    stroke={GOOD}
                    strokeWidth={4}
                  />
                );
              })}
              <Label x={1010} y={380} size={30}>
                equal sides, equal diagonals
              </Label>
              <Label x={1010} y={420} size={30}>
                = right-angle corners
              </Label>
              <Check x={1010} y={474} size={44} draw={rule} />
            </g>
          )}
        </g>
      )}

      {/* line 7: the glue bead and the flat top */}
      {glue > 0.003 && rise > 0 && top < 0.3 && (
        <path
          d={(() => {
            const a = ps(0.05, 0, LZ + 0.03);
            const b = ps(0.95, 0, LZ + 0.03);
            const n = 10;
            let d = `M${a[0]},${a[1]}`;
            for (let i = 1; i <= n * glue; i++) d += ` L${lerp(a[0], b[0], i / n)},${lerp(a[1], b[1], i / n) - (i % 2 ? 6 : 0)}`;
            return d;
          })()}
          fill="none"
          stroke="#f5efc8"
          strokeWidth={5}
          strokeLinecap="round"
          opacity={1 - clamp((ringOp - 0.5) * 0) * 1}
        />
      )}
      <Label x={ps(1.6, 0, LZ)[0] + 10} y={ps(0.5, 0, LZ)[1] - 110} size={28} color="#f5efc8" anchor="start" op={glue * (1 - clamp((s.t - voice.on(7, 'lock')) / 0.6)) * (rise > 0 ? 1 : 0)}>
        landscaping adhesive
      </Label>
      {argued > 0.003 && (
        <g opacity={argued}>
          <line x1={ps(0, 0, LZ)[0]} y1={ps(0, 0, LZ)[1]} x2={ps(8, 0, LZ)[0]} y2={ps(8, 0, LZ)[1]} stroke={GOOD} strokeWidth={6} />
          <Label x={640} y={130} size={36} color={GOOD}>
            the slope has been argued flat
          </Label>
        </g>
      )}

      {/* line 8: the shed that will hide it all, then the plan from above */}
      <CubeFrame P={P} lift={LZ + 0.46} op={ghost * 0.75} faces={0.5} width={2.5} />
      {finalD > 0.003 && (
        <g>
          {(() => {
            const a = ps(0, 0, 0.6);
            const b = ps(8, 0, 0.6);
            const c = ps(8, 8, 0.6);
            const d = ps(0, 8, 0.6);
            return (
              <g>
                <Tape a={a} b={c} color={GOOD} draw={finalD} />
                <Tape a={b} b={d} color={GOOD} draw={finalD} />
              </g>
            );
          })()}
          <Label x={1010} y={250} size={32} op={clamp(finalD * 2 - 1)} color={LEVEL}>
            level tops
          </Label>
          <Label x={1010} y={300} size={32} op={clamp(finalD * 2 - 1)} color={GOOD}>
            equal diagonals
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

// How to Build a Shed, chapter 3: the 8 ft floor platform built up in layers on its blocks — a ring, a second ring,
// steel hangers, five joists, a row of blocking and two sheets — until it is dead level and dead square.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BAD,
  BOARD,
  Backlight,
  DIM,
  Dim,
  GOOD,
  INK,
  LEVEL,
  Label,
  Lawn,
  LevelLine,
  SHED_LINE,
  SHEET,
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
  rotZ,
  shift,
  stag,
  view,
} from './cast';
import type { LawnOpts, Solid, V3, View } from './cast';

const voice = voiceTrack(recording);
const ID = 'how-to-build-a-shed-3';

const LAWN0: LawnOpts = { drop: 1, bumps: 0.6 };
const zAt = (x: number) => lawnZ(LAWN0, x);
const LZ = -0.03;

/** drawn thickness and height of a 2x6 on edge, ft */
const T = 0.2;
const H = 0.46;
const RING2 = '#c4cf9c';
const JOISTS = [1, 2, 3, 4, 5].map((k) => (k * 16) / 12);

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
const centre = (p: [number, number]): [number, number] => [clamp(p[0], 0.5, 7.55), clamp(p[1], 0.38, 7.62)];

function supports(op: number, glow: number): Solid[] {
  const out: Solid[] = [];
  POINTS.forEach((p) => {
    const [cx, cy] = centre(p);
    const g = glow > 0 ? GOOD : undefined;
    if (p[0] < 8) out.push({ pts: box(cx - 0.5, cy - 0.33, LZ - 0.667, 1, 0.66, 0.667), color: STONE, op, glow: g });
    else {
      const gz = zAt(cx) - 0.06;
      const pts: V3[] = [];
      for (let k = 0; k < 2; k++)
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 2; i++) {
            const w = k ? 0.32 : 0.48;
            pts.push([cx + (i ? w : -w), cy + (j ? w : -w), gz + k * 0.55]);
          }
      out.push({ pts, color: '#b7b2a8', op });
      out.push({ pts: box(cx - 0.15, cy - 0.23, gz + 0.55, 0.3, 0.46, LZ - gz - 0.55), color: BOARD, op, glow: g });
    }
  });
  return out;
}

const V_ISO = view(-26, 50, 48, 600, 300, 4, 4, 0);
const V_DROP = view(-24, 50, 48, 640, 290, 4, 4, 0.6);
const V_RISER = view(-26, 50, 150, 640, 330, 7.7, 0.3, 0.1);
const V_LAP = view(-26, 50, 165, 640, 330, 0.4, 0.4, 0.2);
const V_HANG = view(-22, 54, 56, 640, 300, 4, 4, 0);
/** close on the first front hanger, so its steel pocket and the joist end it catches can be seen */
const V_HZOOM = view(-200, 34, 560, 640, 300, JOISTS[0], 2 * T + 0.12, 0.16);
/** a joist hanger: a steel saddle open to the top, with a nailing flange on each side */
const HW = 0.025;
function hangerParts(x: number, face: number, z: number, dir: 1 | -1): V3[][] {
  const y = dir > 0 ? face : face - 0.2;
  const fy = dir > 0 ? face : face - HW;
  return [
    box(x - T / 2 - HW, y, z, T + 2 * HW, 0.2, HW),
    box(x - T / 2 - HW, y, z, HW, 0.2, 0.36),
    box(x + T / 2, y, z, HW, 0.2, 0.36),
    box(x - T / 2 - HW - 0.09, fy, z, 0.09, HW, 0.36),
    box(x + T / 2 + HW, fy, z, 0.09, HW, 0.36),
  ];
}
const V_DECK = view(-24, 52, 42, 400, 300, 4, 4, 0);
const V_DONE = view(-24, 50, 48, 640, 300, 4, 4, 0);
const V_LIFT = view(-24, 50, 48, 640, 330, 4, 4, 0.6);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const cam = tl.channel<View>('cam', V_ISO);
  const over = tl.channel('over', 0);
  const studs = tl.channel('studs', 0);
  const ghosts = tl.channel('ghosts', 0);
  const preview = tl.channel('preview', 1);
  const ring1 = tl.channel('ring1', 0);
  const ringZ = tl.channel('ringZ', 1.2);
  const dims = tl.channel('dims', 0);
  const rest = tl.channel('rest', 0);
  const world = tl.channel('world', 1);
  const cut = tl.channel('cut', 0);
  const bolt = tl.channel('bolt', 0);
  const drill = tl.channel('drill', 0);
  const bore = tl.channel('bore', 0);
  const seat = tl.channel('seat', 0);
  const screw = tl.channel('screw', 0);
  const ring2 = tl.channel('ring2', 0);
  const ring2L = tl.channel('ring2L', 0);
  const lap = tl.channel('lap', 0);
  const thick = tl.channel('thick', 0);
  const shear = tl.channel('shear', 0.22);
  const tapes = tl.channel('tapes', [0, 0]);
  const agree = tl.channel('agree', 0);
  const tapeOp = tl.channel('tapeOp', 1);
  const hang = tl.channel('hang', 0);
  const hangL = tl.channel('hangL', 0);
  const wait = tl.channel('wait', 0);
  const hz = tl.channel('hz', 0);
  const joists = tl.channel('joists', 0);
  const jscrew = tl.channel('jscrew', 0);
  const mid = tl.channel('mid', 0);
  const blocks = tl.channel('blocks', 0);
  const toe = tl.channel('toe', 0);
  const stiff = tl.channel('stiff', 0);
  const outline = tl.channel('outline', 0);
  const sheets = tl.channel('sheets', 0);
  const tg = tl.channel('tg', 0);
  const th = tl.channel('th', 0);
  const tgOp = tl.channel('tgOp', 1);
  const dots = tl.channel('dots', 0);
  const tongue = tl.channel('tongue', 0);
  const saw = tl.channel('saw', 0);
  const lvl = tl.channel('lvl', 0);
  const sq = tl.channel('sq', 0);
  const doneOp = tl.channel('doneOp', 1);
  const lift = tl.channel('lift', 0);
  const flats = tl.channel('flats', 0);
  const factory = tl.channel('factory', 0);

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — overbuild: wall studs at 24 in beside floor joists at 16 in
  tl.tween(over, 1, { at: voice.on(0, 'overbuild') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(studs, 1, { at: voice.on(0, 'studs') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(ghosts, 1, { at: voice.on(0, 'joists') - 0.1, dur: 1.2, ease: ease.move });

  // 1 — the first ring: four boards slide in, 8 ft a side, and settle on the supports
  tl.tween(over, 0, { at: voice.at(1) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(ring1, 1, { at: voice.on(1, 'Four') - 0.1, dur: 1.8, ease: ease.move });
  tl.tween(dims, 1, { at: voice.on(1, 'eight feet') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ringZ, 0, { at: voice.on(1, 'resting') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(rest, 1, { at: voice.on(1, 'blocks') - 0.2, dur: 1.4, ease: ease.linear });
  tl.tween(preview, 0, { at: voice.end(1) + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(dims, 0, { at: voice.end(1) + 0.15, dur: 0.5, ease: ease.enter });

  // 2 — the riser corner, cut open: a lag bolt, the drilled hole, the counterbore, the head below the surface;
  // then the plain screws everywhere else
  tl.tween(cam, V_RISER, { at: voice.at(2), dur: 1.6, ease: ease.move });
  tl.tween(world, 0, { at: voice.on(2, 'held') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(cut, 1, { at: voice.on(2, 'held') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(bolt, 1, { at: voice.on(2, 'lag') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(drill, 1, { at: voice.on(2, 'pre-drilled') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(bore, 1, { at: voice.on(2, 'counterbored') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(seat, 1, { at: voice.on(2, 'heads') - 0.3, dur: 1.1, ease: ease.move });
  tl.tween(cut, 0, { at: voice.on(2, 'Everywhere') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(world, 1, { at: voice.on(2, 'Everywhere') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cam, V_ISO, { at: voice.on(2, 'Everywhere') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(screw, 1, { at: voice.on(2, 'three-inch#2') - 0.1, dur: 1.6, ease: ease.move });

  // 3 — the second ring drops in, lapped at the corners; the rim is two boards thick
  tl.tween(screw, 2, { at: voice.end(2) + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(ring2, 1, { at: voice.on(3, 'second') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(ring2L, 1, { at: voice.on(3, 'second') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(ring2L, 0, { at: voice.on(3, 'corners') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(cam, V_LAP, { at: voice.on(3, 'corners') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(lap, 1, { at: voice.on(3, 'lapped') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cam, V_ISO, { at: voice.on(3, 'The frame') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(lap, 0, { at: voice.on(3, 'The frame') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(thick, 1, { at: voice.on(3, 'two boards') - 0.1, dur: 0.6, ease: ease.enter });

  // 4 — corner to corner both ways, until they agree
  tl.tween(thick, 0, { at: voice.at(4) - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(tapes, [1, 0], { at: voice.on(4, 'corner') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(tapes, [1, 1], { at: voice.on(4, 'both ways') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(shear, 0, { at: voice.on(4, 'until') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(agree, 1, { at: voice.on(4, 'agree') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tapeOp, 0, { at: voice.end(4) + 0.15, dur: 0.5, ease: ease.enter });

  // 5 — ten steel hangers tick in, every 16 in; each one waits for a joist
  tl.tween(cam, V_HANG, { at: voice.at(5) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(hang, 1, { at: voice.on(5, 'joist hangers') - 0.1, dur: 2.6, ease: ease.linear });
  tl.tween(hangL, 1, { at: voice.on(5, 'joist hangers') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(wait, 1, { at: voice.on(5, 'waiting') - 0.1, dur: 1.2, ease: ease.linear });
  // close on one hanger: the steel pocket, its nails, and (in line 6) the first joist seating in it
  tl.tween(cam, V_HZOOM, { at: voice.on(5, 'little') - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(hz, 1, { at: voice.on(5, 'little') - 0.2, dur: 1.3, ease: ease.move });

  // 6 — five joists drop into the saddles; screwed home
  tl.tween(joists, 1, { at: voice.on(6, 'Five') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(hangL, 0, { at: voice.on(6, 'saddles') - 0.1, dur: 0.4, ease: ease.enter });
  // back out first, still from inside, then orbit round to the usual side
  tl.tween(cam, view(-200, 50, 62, 640, 300, 4, 4, 0), { at: voice.on(6, 'saddles') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(cam, V_HANG, { at: voice.on(6, 'saddles') + 0.8, dur: 1.4, ease: ease.move });
  tl.tween(hz, 0, { at: voice.on(6, 'saddles') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(jscrew, 1, { at: voice.on(6, 'screwed') - 0.1, dur: 1.2, ease: ease.move });

  // 7 — the middle line; short blocks between the joists; toe-screwed; stiff; the sheet seam lands on them
  tl.tween(jscrew, 2, { at: voice.end(6) + 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(mid, 1, { at: voice.on(7, 'middle') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(blocks, 1, { at: voice.on(7, 'short') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(toe, 1, { at: voice.on(7, 'toe-screwed') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(stiff, 1, { at: voice.on(7, 'stiffen') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(toe, 2, { at: voice.on(7, 'and they') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(outline, 1, { at: voice.on(7, 'edges') - 0.1, dur: 1.2, ease: ease.move });

  // 8 — two sheets; tongue-and-groove; 23/32 in, just under 3/4; screws every 8 in
  tl.tween(cam, V_DECK, { at: voice.at(8), dur: 1.3, ease: ease.move });
  tl.tween(mid, 0, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  tl.tween(sheets, 1, { at: voice.on(8, 'two factory') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(tg, 1, { at: voice.on(8, 'tongue-and-groove') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(th, 1, { at: voice.on(8, 'just under') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(dots, 1, { at: voice.on(8, 'screwed') - 0.1, dur: 3.0, ease: ease.linear });
  tl.tween(tgOp, 0, { at: voice.end(8) + 0.15, dur: 0.5, ease: ease.enter });

  // 9 — one tongue sticks out; one saw pass; dead level, dead square
  tl.tween(cam, V_DONE, { at: voice.at(9) - 0.3, dur: 1.3, ease: ease.move });
  tl.tween(tongue, 1, { at: voice.on(9, 'tongue') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(saw, 1, { at: voice.on(9, 'single pass') - 0.1, dur: 2.2, ease: ease.move });
  tl.tween(lvl, 1, { at: voice.on(9, 'dead level') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(sq, 1, { at: voice.on(9, 'dead square') - 0.1, dur: 0.8, ease: ease.draw });

  // 10 — it lifts; walls and trusses lie on it flat; the floor is the factory
  tl.tween(doneOp, 0, { at: voice.at(10) - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(cam, V_LIFT, { at: voice.at(10), dur: 1.4, ease: ease.move });
  tl.tween(lift, 1, { at: voice.on(10, 'platform') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(flats, 0.35, { at: voice.on(10, 'not just') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(flats, 1, { at: voice.on(10, 'built') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(factory, 1, { at: voice.on(10, 'The floor') - 0.1, dur: 0.8, ease: ease.enter });

  return {
    tl,
    life,
    cam,
    over,
    studs,
    ghosts,
    preview,
    ring1,
    ringZ,
    dims,
    rest,
    world,
    cut,
    bolt,
    drill,
    bore,
    seat,
    screw,
    ring2,
    ring2L,
    lap,
    thick,
    shear,
    tapes,
    agree,
    tapeOp,
    hang,
    hangL,
    wait,
    hz,
    joists,
    jscrew,
    mid,
    blocks,
    toe,
    stiff,
    outline,
    sheets,
    tg,
    th,
    tgOp,
    dots,
    tongue,
    saw,
    lvl,
    sq,
    doneOp,
    lift,
    flats,
    factory,
  };
}
const scene = buildScene();

/** blocking between each pair of neighbours across the middle line */
const BAYS: [number, number][] = (() => {
  const xs = [2 * T, ...JOISTS.flatMap((x) => [x - T / 2, x + T / 2]), 8 - 2 * T];
  const out: [number, number][] = [];
  for (let i = 0; i < xs.length; i += 2) out.push([xs[i], xs[i + 1]]);
  return out;
})();

/** screw lines: over the rims and every joist, a screw every 8 in */
const SCREWS: [number, number][] = (() => {
  const xs = [0.1, ...JOISTS, 7.9];
  const out: [number, number][] = [];
  xs.forEach((x) => {
    for (let k = 0; k <= 12; k++) out.push([x, 0.1 + (k * 7.8) / 12]);
  });
  return out;
})();

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const V = s.get(scene.cam);
  const sway = 4 * Math.sin(life * Math.PI * 2 * 3);
  const P = projector({ ...V, yaw: V.yaw + sway });
  const ps = (x: number, y: number, z: number): [number, number] => {
    const q = P(x, y, z);
    return [q[0], q[1]];
  };
  const over = s.get(scene.over);
  const studs = s.get(scene.studs);
  const ghosts = s.get(scene.ghosts);
  const preview = s.get(scene.preview);
  const ring1 = s.get(scene.ring1);
  const ringZ = s.get(scene.ringZ);
  const dims = s.get(scene.dims);
  const rest = s.get(scene.rest);
  const world = s.get(scene.world);
  const cut = s.get(scene.cut);
  const bolt = s.get(scene.bolt);
  const drill = s.get(scene.drill);
  const bore = s.get(scene.bore);
  const seat = s.get(scene.seat);
  const screw = s.get(scene.screw);
  const ring2 = s.get(scene.ring2);
  const ring2L = s.get(scene.ring2L);
  const lap = s.get(scene.lap);
  const thick = s.get(scene.thick);
  const shearV = s.get(scene.shear);
  const [tA, tB] = s.get(scene.tapes);
  const agree = s.get(scene.agree);
  const tapeOp = s.get(scene.tapeOp);
  const hang = s.get(scene.hang);
  const hangL = s.get(scene.hangL);
  const wait = s.get(scene.wait);
  const hz = s.get(scene.hz);
  const joists = s.get(scene.joists);
  const jscrew = s.get(scene.jscrew);
  const mid = s.get(scene.mid);
  const blocks = s.get(scene.blocks);
  const toe = s.get(scene.toe);
  const stiff = s.get(scene.stiff);
  const outline = s.get(scene.outline);
  const sheets = s.get(scene.sheets);
  const tg = s.get(scene.tg);
  const th = s.get(scene.th);
  const tgOp = s.get(scene.tgOp);
  const dots = s.get(scene.dots);
  const tongue = s.get(scene.tongue);
  const saw = s.get(scene.saw);
  const lvl = s.get(scene.lvl);
  const sq = s.get(scene.sq);
  const doneOp = s.get(scene.doneOp);
  const lift = s.get(scene.lift);
  const flats = s.get(scene.flats);
  const factory = s.get(scene.factory);

  const z0 = LZ + ringZ + 0.3 * lift;
  const shearPts = (pts: V3[]): V3[] => (shearV ? pts.map(([x, y, z]) => [x + (shearV * (y - 4)) / 8, y, z]) : pts);

  const solids: Solid[] = [];
  solids.push(...supports(world, rest > 0 && rest < 1 ? Math.sin(rest * Math.PI) : 0));

  // wall studs at 24 in and floor joists at 16 in, previewed in line 0
  if (preview > 0.003) {
    [0, 2, 4, 6, 8].forEach((x, i) => {
      const u = stag(studs, i, 5, 1.5);
      if (u > 0) solids.push({ pts: box(-0.5, clamp(x - 0.15, 0, 7.7), LZ, 0.15, 0.3, 2.4 * u), color: SHED_LINE, op: preview * world * clamp(u * 3) });
    });
    [0, 1, 2, 3, 4, 5, 6].forEach((k, i) => {
      const u = stag(ghosts, i, 7, 1.5);
      const x = (k * 16) / 12;
      if (u > 0) solids.push({ pts: box(clamp(x - 0.09, 0, 7.82), 0, LZ + 1.6 * (1 - u), 0.18, 7.6, 0.08), color: BOARD, op: 0.75 * preview * world * clamp(u * 3) * (1 - ring1 * 0.5) });
    });
  }

  // ring one: four boards slide in from four sides
  const r1 = [
    { pts: box(0, 0, 0, 8, T, H), from: [0, -6, 0] },
    { pts: box(8 - T, T, 0, T, 8 - 2 * T, H), from: [6, 0, 0] },
    { pts: box(0, 8 - T, 0, 8, T, H), from: [0, 6, 0] },
    { pts: box(0, T, 0, T, 8 - 2 * T, H), from: [-6, 0, 0] },
  ];
  r1.forEach((b, i) => {
    const u = stag(ring1, i, 4, 1.2);
    if (u <= 0) return;
    const pts = shift(b.pts, b.from[0] * (1 - u), b.from[1] * (1 - u), z0);
    solids.push({ pts: shearPts(pts), color: BOARD, op: world * clamp(u * 3), glow: thick > 0.3 ? GOOD : undefined });
  });
  // ring two, inside, lapped the other way
  const r2 = [box(T, T, 0, T, 8 - 2 * T, H), box(8 - 2 * T, T, 0, T, 8 - 2 * T, H), box(2 * T, T, 0, 8 - 4 * T, T, H), box(2 * T, 8 - 2 * T, 0, 8 - 4 * T, T, H)];
  r2.forEach((b, i) => {
    const u = stag(ring2, i, 4, 1.2);
    if (u <= 0) return;
    solids.push({ pts: shearPts(shift(b, 0, 0, z0 + 1.4 * (1 - u))), color: RING2, op: world * clamp(u * 3), glow: thick > 0.3 ? GOOD : undefined });
  });
  // the hangers
  JOISTS.forEach((x, i) => {
    [2 * T, 8 - 2 * T].forEach((y, j) => {
      const u = stag(hang, i * 2 + j, 10, 2);
      if (u <= 0) return;
      const pulse = wait > 0 && wait < 1 ? clamp(1 - Math.abs(wait * 6 - i - 0.5)) : 0;
      hangerParts(x, y, z0 + 0.04, j === 0 ? 1 : -1).forEach((pts) =>
        solids.push({ pts: shift(pts, 0, 0, 0.6 * (1 - u)), color: STEEL, op: world * clamp(u * 3), glow: pulse > 0.2 ? '#ffffff' : undefined, bias: 0.05 }),
      );
    });
  });
  // the joists drop in
  JOISTS.forEach((x, i) => {
    const u = stag(joists, i, 5, 1.6);
    if (u <= 0) return;
    const drop = 1 - u;
    solids.push({ pts: box(x - T / 2, 2 * T, z0 + 1.6 * drop * drop, T, 8 - 4 * T, H), color: BOARD, op: world * clamp(u * 4), bias: -0.3 });
  });
  // the blocking row
  BAYS.forEach(([a, b], i) => {
    const u = stag(blocks, i, 6, 1.5);
    if (u <= 0) return;
    const flex = stiff > 0 && stiff < 1 ? 0.06 * Math.sin(stiff * Math.PI * 4) * (1 - stiff) : 0;
    solids.push({ pts: box(a, 4 - T / 2, z0 + 1.0 * (1 - u) + flex, b - a, T, H), color: RING2, op: world * clamp(u * 4), bias: -0.3 });
  });
  // the sheets
  for (let i = 0; i < 2; i++) {
    const u = stag(sheets, i, 2, 1.4);
    if (u <= 0) continue;
    solids.push({ pts: box(0, i * 4, z0 + H + 1.2 * (1 - u), 8, 4, 0.08), color: SHEET, op: world * clamp(u * 3), layer: 2 });
  }
  // the tongue that hangs past the frame, and its fall
  if (tongue > 0.003) {
    const fall = clamp((saw - 0.55) / 0.45);
    const pts = shift(box(0, -0.12, z0 + H + 0.02, 8, 0.12, 0.05), 0, -0.4 * fall, -1.2 * fall * fall);
    solids.push({ pts, color: TAPE_A, op: world * tongue * (1 - fall), layer: 2 });
  }
  // the flat walls and trusses of line 10
  if (flats > 0.003) {
    const WALL = '#5f8fc4';
    const TRUSS = '#8fb6e0';
    const b = 0.12;
    for (let k = 0; k < 4; k++) {
      const u = clamp(flats * 2.2 - 0.5 - k * 0.15);
      if (u <= 0 && flats < 0.5) {
        // first, only their outline glows where they will lie
      }
      const z = z0 + H + 0.08 + 0.13 * k + 2 * (1 - u) * (flats > 0.4 ? 1 : 0) + (flats <= 0.4 ? 2 : 0);
      const op = world * (flats <= 0.4 ? 0 : clamp(u * 3));
      const parts = [box(0.2, 0.3, z, 7.6, b, b), box(0.2, 7.3, z, 7.6, b, b), ...[0, 1, 2, 3, 4].map((i) => box(0.2 + i * 1.87, 0.3 + b, z, b, 7 - b, b))];
      parts.forEach((pts) => solids.push({ pts, color: WALL, op, layer: 3 + k * 0.01 }));
    }
    for (let k = 0; k < 5; k++) {
      const u = clamp(flats * 2.2 - 1.0 - k * 0.12);
      const z = z0 + H + 0.7 + 0.13 * k + 2 * (1 - u);
      const op = world * clamp(u * 3);
      if (op <= 0) continue;
      const y0 = 0.9;
      const L = Math.hypot(3.8, 1.66);
      const a = Math.atan2(1.66, 3.8);
      const parts = [
        box(0.2, y0, z, 7.6, b, b),
        rotZ(box(0.2, y0, z, L, b, b), 0.2, y0, a),
        rotZ(box(7.8 - L, y0, z, L, b, b), 7.8, y0, -a),
      ];
      parts.forEach((pts) => solids.push({ pts, color: TRUSS, op, layer: 4 + k * 0.01 }));
    }
  }

  const lawnO: LawnOpts = { ...LAWN0, x0: -16, x1: 24, y0: -5, y1: 16, depth: 2.4 };

  // tapes
  const corner = (x: number, y: number): [number, number] => ps(x + (shearV * (y - 4)) / 8, y, z0 + H + 0.02);
  const agreeCol = agree > 0.5 ? GOOD : undefined;

  // the lag bolt cutaway, in stage pixels: 46 px to the inch
  const K = 46;
  const bx = 560;
  const cy = 300;
  const boardTop = cy - 2.75 * K;
  const headW = 0.35 * K;
  const shaft = 3 * K;
  const headX = lerp(380, bx + 0.5 * K - headW, seat);

  // a screw driven along a stage direction
  const ScrewIcon = ({ x, y, dx, dy, u, len = 120 }: { x: number; y: number; dx: number; dy: number; u: number; len?: number }) => {
    const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L;
    const uy = dy / L;
    const tipX = x - ux * len * (1 - u) * 0.9;
    const tipY = y - uy * len * (1 - u) * 0.9;
    const hx = tipX - ux * len;
    const hy = tipY - uy * len;
    return (
      <g strokeLinecap="round">
        <line x1={hx} y1={hy} x2={tipX} y2={tipY} stroke={STEEL} strokeWidth={8} />
        <line x1={hx - uy * 14} y1={hy + ux * 14} x2={hx + uy * 14} y2={hy - ux * 14} stroke={STEEL} strokeWidth={8} />
      </g>
    );
  };

  const front = ps(4, 0, z0 + H);
  const sheetMid = ps(4, 4, z0 + H + 0.1);

  return (
    <g>
      <Backlight id={ID} x={640} y={300} r={560} color={BOARD} op={0.08} />
      <g opacity={world}>
        <Lawn o={lawnO} P={P} id={ID} />
      </g>
      <Solids solids={solids} P={P} />

      {/* line 0: the rule, and the two spacings */}
      <Label x={70} y={110} size={54} weight={800} anchor="start" op={over}>
        overbuild the floor
      </Label>
      {preview > 0.003 && (
        <g opacity={preview * world}>
          {studs > 0.003 && (
            <g opacity={clamp(studs * 2)}>
              <Dim a={ps(-0.6, 0.15, LZ + 2.7)} b={ps(-0.6, 2, LZ + 2.7)} op={clamp(studs * 2 - 0.6)} color={SHED_LINE} />
              <Label x={ps(-0.6, 4, LZ + 2.4)[0] - 30} y={ps(-0.6, 4, LZ + 2.4)[1] + 20} size={30} color={SHED_LINE} anchor="end">
                walls: studs every 24 in
              </Label>
            </g>
          )}
          {ghosts > 0.003 && (
            <g opacity={clamp(ghosts * 2)}>
              <Dim a={ps(0.09, -0.6, LZ)} b={ps(1.333, -0.6, LZ)} op={clamp(ghosts * 2 - 0.6)} color={BOARD} />
              <Label x={ps(8, 0, LZ)[0] + 50} y={ps(8, 0, LZ)[1] - 40} size={30} color={BOARD} anchor="start">
                floor: joists every 16 in
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 1 */}
      <Label x={ps(4, 8, z0 + H)[0]} y={ps(4, 8, z0 + H)[1] - 44} size={30} color={BOARD} op={clamp(ring1 * 3) * (s.t < voice.at(2) ? 1 : 0)}>
        four 2x6 boards
      </Label>
      {dims > 0.003 && (
        <g>
          <Dim a={ps(0, -0.7, z0)} b={ps(8, -0.7, z0)} op={dims} text="8 ft" off={34} />
          <Dim a={ps(8.7, 0, z0)} b={ps(8.7, 8, z0)} op={dims} text="8 ft" off={-34} />
        </g>
      )}

      {/* line 2: the cutaway of a lag bolt through the rim into the riser */}
      {cut > 0.003 && (
        <g opacity={cut}>
          <rect x={bx + 1.5 * K} y={cy - 3.4 * K} width={3.5 * K} height={7.2 * K} fill={BOARD} opacity={0.85} />
          <rect x={bx} y={boardTop} width={1.5 * K} height={5.5 * K} fill="#cfd8a8" />
          <line x1={bx} y1={boardTop} x2={bx} y2={boardTop + 5.5 * K} stroke="#f4f7e6" strokeWidth={3} />
          {drill > 0.003 && <rect x={bx} y={cy - 0.15 * K} width={3 * K * drill} height={0.3 * K} fill="#2a2416" />}
          {bore > 0.003 && (
            <g>
              <rect x={bx} y={cy - 0.55 * K * bore} width={0.5 * K} height={1.1 * K * bore} fill="#2a2416" />
              <path
                d={`M${bx},${cy - 0.55 * K * bore}H${bx + 0.5 * K}V${cy + 0.55 * K * bore}H${bx}`}
                fill="none"
                stroke={LEVEL}
                strokeWidth={3}
                opacity={bore * (1 - 0.5 * seat)}
              />
              <line x1={bx - 26} y1={cy + 1.2 * K - 6} x2={bx + 0.25 * K} y2={cy + 0.6 * K} stroke={LEVEL} strokeWidth={2.5} opacity={bore} />
            </g>
          )}
          {bolt > 0.003 && (
            <g opacity={bolt}>
              <rect x={headX} y={cy - 0.42 * K} width={headW} height={0.84 * K} rx={3} fill={STEEL} />
              <rect x={headX + headW} y={cy - 0.14 * K} width={shaft} height={0.28 * K} fill={STEEL} />
              {Array.from({ length: 12 }, (_, i) => (
                <line key={i} x1={headX + headW + shaft * 0.35 + i * shaft * 0.054} y1={cy - 0.17 * K} x2={headX + headW + shaft * 0.35 + i * shaft * 0.054 + 6} y2={cy + 0.17 * K} stroke="#7d858e" strokeWidth={2} />
              ))}
            </g>
          )}
          <Label x={bx + 1.3 * K} y={boardTop + 5.5 * K + 34} size={28} color={BOARD} anchor="end">
            rim board
          </Label>
          <Label x={bx + 3.25 * K} y={cy + 3.4 * K + 34} size={28} color={BOARD}>
            riser
          </Label>
          <Label x={lerp(380, bx, seat) + 1.6 * K} y={cy - 2.1 * K - 50} size={32} op={bolt}>
            3 in lag bolt
          </Label>
          <Label x={bx - 30} y={cy + 1.2 * K + 20} size={28} color={LEVEL} anchor="end" op={bore}>
            counterbore =
          </Label>
          <Label x={bx - 30} y={cy + 1.2 * K + 56} size={28} color={LEVEL} anchor="end" op={bore}>
            a step for the head
          </Label>
          <Label x={bx - 30} y={cy - 1.3 * K} size={28} color={GOOD} anchor="end" op={seat}>
            head below the surface
          </Label>
        </g>
      )}
      {screw > 0.003 && screw < 2 && (
        <g opacity={screw <= 1 ? clamp(screw * 4) : 2 - screw}>
          {(() => {
            const a = ps(0.1, 0, z0 + H / 2);
            const b = ps(0.1, 1, z0 + H / 2);
            return <ScrewIcon x={a[0]} y={a[1]} dx={b[0] - a[0]} dy={b[1] - a[1]} u={clamp(screw)} len={90} />;
          })()}
          <Label x={ps(0, 0, z0)[0] - 30} y={ps(0, 0, z0)[1] + 70} size={30} anchor="start">
            3 in screw, pre-drilled
          </Label>
        </g>
      )}

      {/* line 3: the lapped corner, and two boards thick */}
      {lap > 0.003 && (
        <g opacity={lap}>
          <line x1={ps(0, T, z0 + H)[0]} y1={ps(0, T, z0 + H)[1]} x2={ps(T, T, z0 + H)[0]} y2={ps(T, T, z0 + H)[1]} stroke={LEVEL} strokeWidth={6} strokeLinecap="round" />
          <line x1={ps(2 * T, T, z0 + H)[0]} y1={ps(2 * T, T, z0 + H)[1]} x2={ps(2 * T, 2 * T, z0 + H)[0]} y2={ps(2 * T, 2 * T, z0 + H)[1]} stroke={LEVEL} strokeWidth={6} strokeLinecap="round" />
          <Label x={640} y={110} size={34}>
            lapped corners
          </Label>
          <Label x={640} y={156} size={26} color={DIM}>
            the boards cross over each other
          </Label>
          <Label x={ps(2 * T, 2 * T, z0 + H)[0] + 120} y={ps(2 * T, 2 * T, z0 + H)[1] + 10} size={28} color={LEVEL} anchor="start">
            joints don’t line up
          </Label>
        </g>
      )}
      <Label x={front[0]} y={front[1] + 70} size={32} color={GOOD} op={thick}>
        double rim: two boards thick
      </Label>
      <Label x={ps(8, 4, z0 + H)[0] + 40} y={ps(8, 4, z0 + H)[1]} size={30} color={RING2} anchor="start" op={ring2L}>
        second ring
      </Label>

      {/* line 4 */}
      {tapeOp > 0.003 && (
        <g opacity={tapeOp}>
          <Tape a={corner(0, 0)} b={corner(8, 8)} color={agreeCol ?? TAPE_B} draw={tB} />
          <Tape a={corner(8, 0)} b={corner(0, 8)} color={agreeCol ?? TAPE_A} draw={tA} />
          <Label x={1060} y={250} size={34} color={agree > 0.5 ? GOOD : BAD} op={clamp(tA * 2 - 1)}>
            {agree > 0.5 ? 'both diagonals equal' : 'not equal yet'}
          </Label>
          <Label x={1060} y={310} size={30} color={LEVEL} op={clamp((s.t - voice.on(4, 'Squareness') + 0.1) / 0.4)}>
            critical now
          </Label>
        </g>
      )}

      {/* line 5 */}
      {hangL > 0.003 && (
        <g opacity={hangL}>
          <g opacity={1 - clamp(hz * 3)}>
            <line x1={ps(JOISTS[0], 2 * T, z0 + 0.4)[0]} y1={ps(JOISTS[0], 2 * T, z0 + 0.4)[1]} x2={ps(JOISTS[0], 2 * T, z0 + 0.4)[0] - 40} y2={ps(JOISTS[0], 2 * T, z0 + 0.4)[1] + 110} stroke={STEEL} strokeWidth={2} />
            <Label x={ps(JOISTS[0], 2 * T, z0 + 0.4)[0] - 40} y={ps(JOISTS[0], 2 * T, z0 + 0.4)[1] + 134} size={30} color={STEEL}>
              joist hanger = a steel pocket
            </Label>
          </g>
          <Label x={640} y={96} size={36} color={STEEL} op={clamp(hz * 3 - 2)}>
            joist hanger = a steel pocket
          </Label>
        </g>
      )}
      {/* close on the hanger: its nails, and the pocket waiting for a joist end */}
      {hz > 0.003 && (
        <g opacity={clamp(hz * 3 - 2)}>
          {[-1, 1].flatMap((side) =>
            [0.12, 0.26].map((dz) => {
              const q = ps(JOISTS[0] + side * (T / 2 + HW + 0.045), 2 * T + HW + 0.002, z0 + 0.04 + dz);
              return <circle key={`${side}-${dz}`} cx={q[0]} cy={q[1]} r={7} fill="#3a4048" stroke="#e8edf2" strokeWidth={2} opacity={1 - clamp(joists * 3)} />;
            }),
          )}
          <Label x={ps(JOISTS[0], 2 * T + 0.2, z0)[0]} y={ps(JOISTS[0], 2 * T + 0.2, z0)[1] + 70} size={30} op={1 - clamp(joists * 3)}>
            waiting for a joist
          </Label>
          <Label x={ps(JOISTS[0], 2 * T + 0.2, z0)[0]} y={ps(JOISTS[0], 2 * T + 0.2, z0)[1] + 70} size={30} color={BOARD} op={clamp(joists * 3 - 0.6)}>
            joist end, seated
          </Label>
          <Label x={ps(JOISTS[0] + 0.62, 2 * T, z0 + 0.3)[0]} y={ps(JOISTS[0] + 0.62, 2 * T, z0 + 0.3)[1]} size={30} color={RING2}>
            rim
          </Label>
        </g>
      )}
      {hang > 0.3 && joists < 1 && (
        <g opacity={clamp(hang * 3 - 1) * (1 - clamp(joists * 2)) * (1 - clamp(hz * 4))}>
          <Dim a={ps(JOISTS[0], -0.5, z0 + H)} b={ps(JOISTS[1], -0.5, z0 + H)} text="16 in" off={34} size={30} />
          <Label x={ps(JOISTS[4], -0.5, z0 + H)[0] + 80} y={ps(JOISTS[4], -0.5, z0 + H)[1] + 40} size={30} anchor="start">
            every 16 in
          </Label>
        </g>
      )}

      {/* line 6: count and screws */}
      {joists > 0.003 &&
        JOISTS.map((x, i) => {
          const u = stag(joists, i, 5, 1.6);
          if (u < 0.9) return null;
          const q = ps(x, 4, z0 + H + 0.3);
          const puff = clamp((u - 0.9) * 10);
          const pf = ps(x, 2 * T, z0);
          return (
            <g key={i} opacity={(1 - clamp(blocks * 2)) * (1 - clamp(hz * 2))}>
              <circle cx={pf[0]} cy={pf[1]} r={10 + 30 * puff} fill={INK} opacity={0.25 * (1 - puff)} />
              <Label x={q[0]} y={q[1] - 30} size={34} weight={800} color={BOARD}>
                {String(i + 1)}
              </Label>
            </g>
          );
        })}
      <Label x={1080} y={180} size={36} color={BOARD} op={clamp(joists * 2 - 1) * (1 - clamp(blocks * 2))}>
        5 joists
      </Label>
      {jscrew > 0.003 && jscrew < 2 && (
        <g opacity={jscrew <= 1 ? clamp(jscrew * 4) : 2 - jscrew}>
          {(() => {
            const a = ps(JOISTS[2] - 0.12, 2 * T + 0.1, z0 + 0.25);
            const b = ps(JOISTS[2] + 1, 2 * T + 0.1, z0 + 0.25);
            return <ScrewIcon x={a[0]} y={a[1]} dx={b[0] - a[0]} dy={b[1] - a[1]} u={clamp(jscrew)} len={70} />;
          })()}
          <Label x={1080} y={232} size={30}>
            3 in screws
          </Label>
        </g>
      )}

      {/* line 7 */}
      {mid > 0.003 && (
        <g opacity={mid}>
          {(() => {
            const a = ps(-0.4, 4, z0 + H + 0.05);
            const b = ps(lerp(-0.4, 8.4, mid), 4, z0 + H + 0.05);
            return (
              <g>
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={14} opacity={0.15} strokeLinecap="round" />
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={3} strokeDasharray="12 8" />
              </g>
            );
          })()}
          <Label x={ps(8.4, 4, z0 + H)[0] + 20} y={ps(8.4, 4, z0 + H)[1]} size={30} anchor="start" op={clamp(blocks * 3)}>
            blocking row
          </Label>
        </g>
      )}
      {toe > 0.003 && toe < 2 && (
        <g opacity={toe <= 1 ? clamp(toe * 4) : 2 - toe}>
          {(() => {
            const a = ps(BAYS[2][0] + 0.05, 4, z0 + 0.15);
            const b = ps(BAYS[2][0] - 0.6, 4, z0 + 1.0);
            return <ScrewIcon x={a[0]} y={a[1]} dx={a[0] - b[0]} dy={a[1] - b[1]} u={clamp(toe)} len={80} />;
          })()}
          <Label x={640} y={110} size={32}>
            toe-screw
          </Label>
          <Label x={640} y={152} size={26} color={DIM}>
            driven in at an angle
          </Label>
        </g>
      )}
      {stiff > 0 && stiff < 1 && (
        <g fill="none" stroke={GOOD} strokeWidth={4} opacity={Math.sin(stiff * Math.PI)}>
          <path d={`M${ps(0.5, 4, z0 + H + 0.5)[0]},${ps(0.5, 4, z0 + H + 0.5)[1]} Q${ps(4, 4, z0 + H + 0.5 - 0.5 * (1 - stiff))[0]},${ps(4, 4, z0 + H + 0.5 - 0.5 * (1 - stiff))[1]} ${ps(7.5, 4, z0 + H + 0.5)[0]},${ps(7.5, 4, z0 + H + 0.5)[1]}`} />
        </g>
      )}
      {outline > 0.003 && sheets < 1 && (
        <g opacity={clamp(outline * 3) * (1 - sheets)}>
          {[0, 1].map((i) => {
            const zz = z0 + H + 0.1 + 0.8 * (1 - outline);
            const dy = (i ? 1 : -1) * 1.5 * (1 - outline);
            const q = [ps(0, i * 4 + dy, zz), ps(8, i * 4 + dy, zz), ps(8, i * 4 + 4 + dy, zz), ps(0, i * 4 + 4 + dy, zz)];
            return <path key={i} d={`M${q.map((p) => p.join(',')).join('L')}Z`} fill={SHEET} fillOpacity={0.12} stroke={SHEET} strokeWidth={3} strokeDasharray="14 8" />;
          })}
          <Label x={ps(-0.3, 4, z0 + H)[0] - 20} y={ps(-0.3, 4, z0 + H)[1]} size={30} color={SHEET} anchor="end" op={clamp(outline * 2 - 1) * (s.t < voice.at(8) ? 1 : 0)}>
            sheet seam lands here
          </Label>
        </g>
      )}

      {/* line 8: the tongue-and-groove edge, magnified, and the screws */}
      {tg > 0.003 && tgOp > 0.003 && (
        <g opacity={tgOp * clamp(tg * 3)}>
          {(() => {
            const k = 120; // px per inch
            const t = (23 / 32) * k;
            const yb = 330;
            const gap = 70 * (1 - tg);
            const xm = 1020;
            const left = `M${xm - 200 - gap},${yb} L${xm - gap},${yb} L${xm - gap},${yb - t * 0.33} L${xm + 0.4 * k - gap},${yb - t * 0.38} L${xm + 0.4 * k - gap},${yb - t * 0.62} L${xm - gap},${yb - t * 0.67} L${xm - gap},${yb - t} L${xm - 200 - gap},${yb - t} Z`;
            const right = `M${xm + 200 + gap},${yb} L${xm + gap},${yb} L${xm + gap},${yb - t * 0.33} L${xm + 0.42 * k + gap},${yb - t * 0.36} L${xm + 0.42 * k + gap},${yb - t * 0.64} L${xm + gap},${yb - t * 0.67} L${xm + gap},${yb - t} L${xm + 200 + gap},${yb - t} Z`;
            return (
              <g>
                <path d={right} fill="#c9b27e" stroke="#f0e2bd" strokeWidth={2} />
                <path d={left} fill={SHEET} stroke="#f6ead0" strokeWidth={2} />
                <Label x={xm} y={yb - t - 84} size={30} color={SHEET}>
                  tongue-and-groove
                </Label>
                <Label x={xm + 120} y={yb + 34} size={24} color={DIM}>
                  edges that interlock
                </Label>
                {th > 0.003 && (
                  <g opacity={th}>
                    <line x1={xm - 200} y1={yb - 0.75 * k} x2={xm - 90} y2={yb - 0.75 * k} stroke={INK} strokeWidth={2} strokeDasharray="6 5" />
                    <Label x={xm - 90} y={yb - 0.75 * k - 26} size={24} color={DIM} anchor="start">
                      3/4 in
                    </Label>
                    <Dim a={[xm - 214, yb]} b={[xm - 214, yb - t]} color={SHEET} />
                    <Label x={xm - 60} y={yb + 90} size={40} weight={800} color={SHEET}>
                      23/32 in
                    </Label>
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}
      {dots > 0.003 && doneOp > 0.003 && (
        <g opacity={doneOp}>
          {SCREWS.map(([x, y], i) => {
            const u = clamp(dots * (SCREWS.length + 20) - i * 0.9 - (x > 7 ? 0 : 0));
            if (u <= 0) return null;
            const q = ps(x, y, z0 + H + 0.09);
            return <circle key={i} cx={q[0]} cy={q[1]} r={3.6} fill="#4a3a1e" opacity={u} />;
          })}
          <Dim a={ps(-0.5, SCREWS[0][1], z0 + H + 0.09)} b={ps(-0.5, SCREWS[1][1], z0 + H + 0.09)} op={clamp(dots * 4 - 0.5)} />
          <Label x={ps(0, 0, z0)[0] + 10} y={ps(0, 0, z0)[1] + 56} size={30} op={clamp(dots * 4 - 0.5) * (s.t < voice.at(9) ? 1 : 0)}>
            screws every 8 in
          </Label>
        </g>
      )}

      {/* line 9: the tongue, the saw, dead level and dead square */}
      <Label x={ps(1, -0.2, z0 + H)[0] - 10} y={ps(1, -0.2, z0 + H)[1] + 56} size={30} color={TAPE_A} anchor="end" op={tongue * (1 - clamp((saw - 0.55) / 0.3))}>
        one tongue hangs past
      </Label>
      {saw > 0.003 && saw < 1 && (
        <g>
          {(() => {
            const q = ps(lerp(-0.6, 8.6, saw), -0.08, z0 + H + 0.05);
            return (
              <g transform={`translate(${q[0]},${q[1] - 18})`}>
                <circle r={34} fill="#3a4250" stroke={STEEL} strokeWidth={4} />
                {Array.from({ length: 12 }, (_, i) => {
                  const a = (i / 12) * Math.PI * 2 + saw * 40;
                  return <line key={i} x1={Math.cos(a) * 30} y1={Math.sin(a) * 30} x2={Math.cos(a) * 40} y2={Math.sin(a) * 40} stroke={STEEL} strokeWidth={4} />;
                })}
              </g>
            );
          })()}
        </g>
      )}
      {doneOp > 0.003 && (
        <g opacity={doneOp}>
          <LevelLine P={P} z={z0 + H + 0.1} y={-0.1} x0={-1.5} x1={9.5} draw={lvl} />
          <Label x={ps(0, 0, z0)[0] - 30} y={ps(0, 0, z0)[1] + 20} size={36} color={LEVEL} anchor="end" op={lvl}>
            dead level
          </Label>
          <Tape a={corner(0, 0)} b={corner(8, 8)} color={GOOD} draw={sq} />
          <Tape a={corner(8, 0)} b={corner(0, 8)} color={GOOD} draw={sq} />
          <Label x={ps(8, 8, z0 + H)[0] + 40} y={ps(8, 8, z0 + H)[1] + 20} size={36} color={GOOD} anchor="start" op={sq}>
            dead square
          </Label>
        </g>
      )}

      {/* line 10 */}
      <Label x={ps(8, 4, z0 + H)[0] + 40} y={ps(8, 4, z0 + H)[1] - 10} size={28} color={SHED_LINE} anchor="start" op={clamp(flats * 3) * (1 - factory)}>
        walls and trusses, flat
      </Label>
      <Label x={640} y={96} size={56} weight={800} op={factory}>
        the floor is the factory
      </Label>
    </g>
  );
}
export const vizScene = () => scene;

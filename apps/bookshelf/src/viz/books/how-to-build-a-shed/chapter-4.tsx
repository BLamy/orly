// How to Build a Shed, chapter 4: the floor platform as a work table. Each wall is framed lying flat on it, sized so
// one 8 ft panel covers wall and platform, pulled square by its own siding; then trusses from one 22.5° rule.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BAD,
  Backlight,
  Check,
  CubeFrame,
  DEG,
  DIM,
  Dim,
  GOOD,
  INK,
  LEVEL,
  Label,
  Lawn,
  PEAK,
  PLAT_TOP,
  SHEET,
  SHED_LINE,
  SLOPE,
  STICK,
  STEEL,
  Solids,
  TAPE_A,
  WALL_H,
  box,
  clamp,
  foundation,
  frameMembers,
  frontWall,
  lerp,
  placeFrame,
  placeQuad,
  projector,
  rect,
  sloped,
  stag,
  view,
} from './cast';
import type { FrameSpec, LawnOpts, Placement, Quad, Solid, V3, View } from './cast';

const voice = voiceTrack(recording);
const ID = 'how-to-build-a-shed-4';

const FRAME = '#6f9bd0';
const PT = PLAT_TOP;
const TH = 0.29; // a 2x4's 3 1/2 in: the wall's thickness

const END: FrameSpec = { width: 8, peak: true, studs: [0, 2, 4, 6, 8] };
const SIDE_W = 89 / 12;
const SIDE: FrameSpec = { width: SIDE_W, studs: [0, 2, 4, 6, SIDE_W] };
const WINDOWED: FrameSpec = { width: SIDE_W, studs: [0, 2, 4, 6, SIDE_W], window: [0.8, 3.4, 2.9, 6.0], door: [3.9, 6.6, 6.5] };
const END_MEMBERS = frameMembers(END);
// in END_MEMBERS: 0 bottom plate, 1 top plate, 2..6 studs, 7..8 the peak

const back: Placement = { o: [8, 8 - TH, PT], u: [-1, 0, 0], v: [0, 0, 1], w: [0, 1, 0] };
const left: Placement = { o: [TH, 8 - TH, PT], u: [0, -1, 0], v: [0, 0, 1], w: [-1, 0, 0] };

const V_ISO = view(-26, 50, 44, 620, 290, 4, 4.4, 0);
const V_FRONT = view(-6, 6, 42, 560, 290, 4, 0, 4.6);
const V_EDGE = view(0, 2, 720, 560, 300, -0.45, 0, 0.27);
const V_PLAN = view(0, 90, 56, 560, 290, 4, 4, 0);
const V_RACK = view(-14, 64, 48, 600, 300, 4, 4, 0);
const V_END = view(-90, 4, 80, 520, 300, 8, 0.2, 2.0);
/** close on the bottom of the standing wall, where the panel drops past the floor frame */
const V_SKIRT = view(-90, 4, 190, 560, 300, 8, 0.2, 0.9);
const V_TRUSS = view(0, 80, 104, 640, 330, 4, 1.8, 0.6);
/** high enough that the five standing triangles don't overlap */
const V_ROW = view(-14, 56, 58, 640, 330, 4, 4, 0.8);
const V_PACK = view(-26, 46, 42, 640, 320, 4, 4, 2.2);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const cam = tl.channel<View>('cam', V_ISO);
  const plates = tl.channel('plates', 0);
  const table = tl.channel('table', 0);
  const peak = tl.channel('peak', 0);
  const w8 = tl.channel('w8', 0);
  const studs = tl.channel('studs', 0);
  const enough = tl.channel('enough', 0);
  const tilt = tl.channel('tilt', 0);
  const panel = tl.channel('panel', 0);
  const cover = tl.channel('cover', 0);
  const sum = tl.channel('sum', 0);
  const wallOp = tl.channel('wallOp', 1);
  const paper = tl.channel('paper', 0);
  const tape = tl.channel('tape', 0);
  const truth = tl.channel('truth', 0);
  const corner = tl.channel('corner', 0);
  const plan = tl.channel('plan', 0);
  const short = tl.channel('short', 0);
  const wrap = tl.channel('wrap', 0);
  const rack = tl.channel('rack', 0);
  const lean = tl.channel('lean', 0);
  const panels = tl.channel('panels', 0);
  const nails = tl.channel('nails', 0);
  const rackOp = tl.channel('rackOp', 1);
  const endV = tl.channel('endV', 0);
  const hang = tl.channel('hang', 0);
  const skirt = tl.channel('skirt', 0);
  const rain = tl.channel('rain', 0);
  const win = tl.channel('win', 0);
  const glass = tl.channel('glass', 0);
  const door = tl.channel('door', 0);
  const uncut = tl.channel('uncut', 0);
  const flop = tl.channel('flop', 0);
  const winOp = tl.channel('winOp', 1);
  const truss = tl.channel('truss', 0);
  const angle = tl.channel('angle', 0);
  const mate = tl.channel('mate', 0);
  const thumb = tl.channel('thumb', 0);
  const five = tl.channel('five', 0);
  const stand = tl.channel('stand', 0);
  const ends = tl.channel('ends', 0);
  const pack = tl.channel('pack', 0);
  const ghost = tl.channel('ghost', 0);
  const roof = tl.channel('roof', 0);
  const trOut = tl.channel('trOut', 0);
  const peaks = tl.channel('peaks', 0);
  const tr3 = tl.channel('tr3', 0);
  const deckGlow = tl.channel('deckGlow', 0);
  const packL = tl.channel('packL', 0);

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — the first wall's plates slide onto the platform; the platform is a square work table
  tl.tween(plates, 1, { at: voice.on(0, 'every wall') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(table, 1, { at: voice.on(0, 'perfectly') - 0.1, dur: 0.8, ease: ease.enter });

  // 1 — the peak, 8 ft wide, studs every 24 in
  tl.tween(table, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(peak, 1, { at: voice.on(1, 'peaked') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(w8, 1, { at: voice.on(1, 'eight feet') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(studs, 1, { at: voice.on(1, 'studs') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(enough, 1, { at: voice.on(1, 'plenty') - 0.1, dur: 0.6, ease: ease.enter });

  // 2 — the wall stands; an 8 ft panel beside it slides over wall and platform edge; wall + platform = 8 ft
  tl.tween(w8, 0, { at: voice.at(2) - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(enough, 0, { at: voice.at(2) - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(tilt, 1, { at: voice.on(2, 'Height') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(cam, V_FRONT, { at: voice.on(2, 'Height') - 0.1, dur: 1.8, ease: ease.move });
  tl.tween(panel, 1, { at: voice.on(2, 'panel') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cover, 1, { at: voice.on(2, 'cover') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(sum, 1, { at: voice.on(2, 'wall height') - 0.1, dur: 0.8, ease: ease.enter });

  // 3 — close on the platform edge: paper says 6 1/4, the tape says 6 3/8; cut to the tape
  tl.tween(wallOp, 0, { at: voice.end(2) + 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(sum, 0, { at: voice.end(2) + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(cam, V_EDGE, { at: voice.at(3) - 0.5, dur: 1.4, ease: ease.move });
  tl.tween(paper, 1, { at: voice.on(3, 'paper') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(tape, 1, { at: voice.on(3, 'tape') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(truth, 1, { at: voice.on(3, 'always') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(corner, 1, { at: voice.end(3) + 0.15, dur: 0.6, ease: ease.move });

  // 4 — from above: side wall 3 1/2 in short each end, tucked between; its panel the full 8 ft, wrapping
  tl.tween(cam, V_PLAN, { at: voice.at(4) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(plan, 1, { at: voice.at(4), dur: 1.0, ease: ease.enter });
  tl.tween(short, 1, { at: voice.on(4, 'three and a half') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(wrap, 1, { at: voice.on(4, 'panels') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(corner, 2, { at: voice.end(4) + 0.15, dur: 0.5, ease: ease.enter });

  // 5 — a bare frame racks; a square panel goes on, is nailed, and pulls the frame true
  tl.tween(plan, 0, { at: voice.at(5) - 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(cam, V_RACK, { at: voice.at(5) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(rack, 1, { at: voice.at(5), dur: 0.8, ease: ease.enter });
  tl.tween(lean, 1, { at: voice.on(5, 'rack') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(panels, 1, { at: voice.on(5, 'factory-cut') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(nails, 1, { at: voice.on(5, 'Nail') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(lean, 0, { at: voice.on(5, 'pulls') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(rackOp, 0, { at: voice.at(6) - 0.4, dur: 0.5, ease: ease.enter });

  // 6 — end view of a standing wall: the panel hangs low, skirts the floor frame, sheds the rain
  tl.tween(cam, V_END, { at: voice.at(6) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(endV, 1, { at: voice.at(6) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(hang, 1, { at: voice.on(6, 'hangs') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(cam, V_SKIRT, { at: voice.on(6, 'skirts') - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(skirt, 1, { at: voice.on(6, 'skirts') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(rain, 1, { at: voice.on(6, 'siding') - 0.3, dur: 2.0, ease: ease.linear });
  tl.tween(endV, 0, { at: voice.end(6) + 0.15, dur: 0.5, ease: ease.enter });

  // 7 — the windowed side wall: a secondhand window built into its frame; the door framed, its panel kept on
  tl.tween(cam, V_RACK, { at: voice.at(7) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(win, 1, { at: voice.at(7), dur: 0.8, ease: ease.enter });
  tl.tween(glass, 1, { at: voice.on(7, 'secondhand') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(door, 1, { at: voice.on(7, 'door') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(uncut, 1, { at: voice.on(7, 'uncut') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(flop, 1, { at: voice.on(7, 'Without') - 0.1, dur: 2.6, ease: ease.linear });
  // the windowed wall stays, flat on the deck, until the truss arrives over it
  tl.tween(winOp, 0, { at: voice.on(8, 'roof trusses') - 0.4, dur: 0.6, ease: ease.enter });

  // 8 — a truss; the roof it holds up; 22.5°; the mating piece the same, its cut meeting the first; a rule of thumb
  tl.tween(cam, V_TRUSS, { at: voice.at(8) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(truss, 1, { at: voice.on(8, 'roof trusses') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(roof, 1, { at: voice.on(8, 'triangles') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(roof, 0, { at: voice.on(8, 'They follow') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(angle, 1, { at: voice.on(8, 'twenty-two') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(mate, 1, { at: voice.on(8, 'mating') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(thumb, 1, { at: voice.on(8, 'rule of thumb') - 0.1, dur: 0.6, ease: ease.enter });

  // 9 — five made on the same floor, standing every 24 in
  tl.tween(angle, 0, { at: voice.at(9) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(thumb, 0, { at: voice.at(9) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(five, 1, { at: voice.on(9, 'Five') - 0.1, dur: 1.8, ease: ease.linear });
  tl.tween(cam, V_ROW, { at: voice.on(9, 'stand') - 0.4, dur: 1.4, ease: ease.move });
  tl.tween(stand, 1, { at: voice.on(9, 'stand') - 0.3, dur: 1.6, ease: ease.move });
  tl.tween(ends, 1, { at: voice.on(9, 'Two') - 0.1, dur: 0.5, ease: ease.enter });

  // 10 — flat pack: four sheathed walls in a stepped stack, the two peaked ones marked as trusses, three more
  //      trusses on top; the platform under them; the building they will become
  tl.tween(trOut, 1, { at: voice.at(10) - 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(cam, V_PACK, { at: voice.at(10) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(pack, 1, { at: voice.on(10, 'flat pack') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(packL, 1, { at: voice.on(10, 'four walls') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(peaks, 1, { at: voice.on(10, 'peaks') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tr3, 1, { at: voice.on(10, 'three') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(deckGlow, 1, { at: voice.on(10, 'built') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(deckGlow, 0, { at: voice.after(10, 'cover') + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(packL, 2, { at: voice.after(10, 'cover') + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(10, 'pile') - 0.1, dur: 1.2, ease: ease.enter });

  return {
    tl,
    life,
    cam,
    plates,
    table,
    peak,
    w8,
    studs,
    enough,
    tilt,
    panel,
    cover,
    sum,
    wallOp,
    paper,
    tape,
    truth,
    corner,
    plan,
    short,
    wrap,
    rack,
    lean,
    panels,
    nails,
    rackOp,
    endV,
    hang,
    skirt,
    rain,
    win,
    glass,
    door,
    uncut,
    flop,
    winOp,
    truss,
    angle,
    mate,
    thumb,
    five,
    stand,
    ends,
    pack,
    ghost,
    roof,
    trOut,
    peaks,
    tr3,
    deckGlow,
    packL,
  };
}
const scene = buildScene();

/** the flat pack: wall k lies at this placement, each one stepped back and up so all four edges show */
const PACK_STEP = 0.32;
const PACK_AT = (k: number, dz = 0): Placement => frontWall(k >= 2 ? 0 : 0.29, -0.2 + k * PACK_STEP, PT + k * (TH + 0.07) + dz, 0, TH);
const PACK_TOP = PT + 3 * (TH + 0.07) + TH + 0.05;
const TR3_Y = [0.35, 1.25, 2.15];

/** the truss: bottom chord and two top chords meeting at the peak */
const TRUSS_QUADS: Quad[] = [rect(0, 0, 8, STICK), sloped([0, 0], [4, PEAK], STICK), sloped([4, PEAK], [8, 0], STICK)];

function trussSolids(p: Placement, color: string, op: number, gap = 0, layer = 2): Solid[] {
  return TRUSS_QUADS.map((q, i) => {
    const qq = i === 2 && gap ? (q.map(([u, v]) => [u + gap, v + gap * 0.25]) as Quad) : q;
    return { pts: placeQuad(qq, p, 0, 0.13), color, op, layer };
  });
}

export function Render({ s }: { s: SceneState }) {
  const t = s.t;
  const life = s.get(scene.life);
  const V = s.get(scene.cam);
  const sway = 3.5 * Math.sin(life * Math.PI * 2 * 3.2);
  const flatness = V.pitch > 85 ? 0 : 1;
  const P = projector({ ...V, yaw: V.yaw + sway * (Math.abs(V.yaw + 90) < 5 ? 0.3 : 0.8) });
  const ps = (x: number, y: number, z: number): [number, number] => {
    const q = P(x, y, z);
    return [q[0], q[1]];
  };
  const v = <T,>(c: { readonly key: string }) => s.get(c as never) as T;
  const plates = v<number>(scene.plates);
  const table = v<number>(scene.table);
  const peak = v<number>(scene.peak);
  const w8 = v<number>(scene.w8);
  const studs = v<number>(scene.studs);
  const enough = v<number>(scene.enough);
  const tilt = v<number>(scene.tilt);
  const panel = v<number>(scene.panel);
  const cover = v<number>(scene.cover);
  const sum = v<number>(scene.sum);
  const wallOp = v<number>(scene.wallOp);
  const paper = v<number>(scene.paper);
  const tape = v<number>(scene.tape);
  const truth = v<number>(scene.truth);
  const corner = v<number>(scene.corner);
  const plan = v<number>(scene.plan);
  const short = v<number>(scene.short);
  const wrap = v<number>(scene.wrap);
  const rack = v<number>(scene.rack);
  const lean = v<number>(scene.lean);
  const panels = v<number>(scene.panels);
  const nails = v<number>(scene.nails);
  const rackOp = v<number>(scene.rackOp);
  const endV = v<number>(scene.endV);
  const hang = v<number>(scene.hang);
  const skirt = v<number>(scene.skirt);
  const rain = v<number>(scene.rain);
  const win = v<number>(scene.win);
  const glass = v<number>(scene.glass);
  const door = v<number>(scene.door);
  const uncut = v<number>(scene.uncut);
  const flop = v<number>(scene.flop);
  const winOp = v<number>(scene.winOp);
  const truss = v<number>(scene.truss);
  const angle = v<number>(scene.angle);
  const mate = v<number>(scene.mate);
  const thumb = v<number>(scene.thumb);
  const five = v<number>(scene.five);
  const stand = v<number>(scene.stand);
  const ends = v<number>(scene.ends);
  const pack = v<number>(scene.pack);
  const ghost = v<number>(scene.ghost);
  const roof = v<number>(scene.roof);
  const trOut = v<number>(scene.trOut);
  const peaks = v<number>(scene.peaks);
  const tr3 = v<number>(scene.tr3);
  const deckGlow = v<number>(scene.deckGlow);
  const packL = v<number>(scene.packL);

  const solids: Solid[] = [...foundation(1)];

  // the first end wall: built flat (lines 0-1), stood up (line 2), gone by line 3
  if (plates > 0.003 && wallOp > 0.003) {
    const p = frontWall(0, 0.0, PT, tilt, TH);
    END_MEMBERS.forEach((q, i) => {
      let u = 0;
      if (i < 2) u = stag(plates, i, 2, 1.2);
      else if (i < 7) u = stag(studs, i - 2, 5, 1.5);
      else u = stag(peak, i - 7, 2, 1.2);
      if (u <= 0) return;
      const pts = placeQuad(q, p, 0, TH).map(([x, y, z]) => [x, y, z + (1 - u) * 1.5] as V3);
      solids.push({ pts, color: FRAME, op: wallOp * clamp(u * 3), layer: 2 });
    });
  }
  // the 8 ft panel: beside the wall, then over wall and platform edge
  if (panel > 0.003 && wallOp > 0.003) {
    const x0 = lerp(9.2, 0, cover);
    const z0 = lerp(2.5 * (1 - panel), 0, cover);
    solids.push({ pts: box(x0, -0.06, z0, 4, 0.05, 8), color: SHEET, op: wallOp * clamp(panel * 3) * 0.9, layer: 3 });
  }

  // line 4: the walls standing, seen from above
  if (plan > 0.003) {
    solids.push(...placeFrame(END, frontWall(0, 0, PT, 1, TH), FRAME, plan, TH, 2));
    solids.push(...placeFrame(END, back, FRAME, plan, TH, 2));
    solids.push(...placeFrame(SIDE, left, '#9cc0e8', plan, TH, 2));
    if (wrap > 0.003) solids.push({ pts: box(-0.09, lerp(1.5, 0, wrap), PT, 0.08, lerp(5, 8, wrap), 8), color: SHEET, op: plan * clamp(wrap * 3), layer: 3 });
  }

  // line 5: the bare side frame racks, the panels pull it square
  const leanFt = 1.1 * lean;
  if (rack > 0.003 && rackOp > 0.003) {
    solids.push(...placeFrame(SIDE, frontWall(0.29, 0.35, PT, 0, TH), FRAME, rack * rackOp, TH, 2, leanFt).map((so) => ({ ...so, pts: so.pts.map(([x, y, z]) => [x, y, z + 1.2 * (1 - rack)] as V3) })));
    for (let i = 0; i < 2; i++) {
      const u = stag(panels, i, 2, 1.3);
      if (u <= 0) continue;
      solids.push({ pts: box(i * 4, 0.35 - 0.5, PT + TH + 0.01 + 1.4 * (1 - u), 4, 8, 0.05), color: SHEET, op: rackOp * clamp(u * 3) * 0.62, layer: 3 });
    }
  }

  // line 6: a wall standing at the front edge, seen end-on; its panel hangs low over the platform side
  if (endV > 0.003) {
    solids.push(...placeFrame(END, frontWall(0, 0, PT, 1, TH), FRAME, endV, TH, 2));
    const zb = lerp(PT, 0, hang);
    solids.push({ pts: box(-0.4, -0.06, zb, 8.8, 0.06, 8), color: SHEET, op: endV, layer: 3 });
  }

  // line 7: the windowed side wall, flat on the deck
  const floppy = flop > 0 && flop < 1 ? Math.sin(flop * Math.PI) : 0;
  if (win > 0.003 && winOp > 0.003) {
    const p = frontWall(0.29, 0.35, PT, 0, TH);
    const members = frameMembers(WINDOWED);
    const h = WALL_H;
    members.forEach((q, i) => {
      const sq = q.map(([u, vv]) => [u + (0.7 * floppy * vv) / h, vv]) as Quad;
      solids.push({ pts: placeQuad(sq, p, 0, TH).map(([x, y, z]) => [x, y, z + 1.2 * (1 - win)] as V3), color: FRAME, op: win * winOp, layer: 2 });
    });
    if (glass > 0.003) {
      const [u0, v0, u1, v1] = WINDOWED.window!;
      solids.push({ pts: placeQuad(rect(u0 + 0.04, v0 + 0.04, u1 - u0 - 0.08, v1 - v0 - 0.08), p, 0.05, 0.2).map(([x, y, z]) => [x, y, z + 1.5 * (1 - glass)] as V3), color: '#7fc4f0', op: winOp * clamp(glass * 3) * 0.85, layer: 3 });
    }
    if (door > 0.003) {
      const [u0, u1, vh] = WINDOWED.door!;
      const dp = clamp(door * 3) * (1 - 0.8 * floppy);
      solids.push({ pts: placeQuad(rect(u0 - 0.2, -0.4, u1 - u0 + 0.4, vh + 0.6), p, TH + 0.01, TH + 0.06).map(([x, y, z]) => [x + 0.7 * floppy * 0, y, z + 1.2 * (1 - door)] as V3), color: SHEET, op: winOp * dp, layer: 3 });
    }
  }

  // line 8-10: trusses
  const trussP = (k: number, standU: number): Placement => {
    const y = lerp(1.2, 0.25 + k * 1.9, standU);
    return frontWall(0, y, PT + (pack > 0 ? 0 : 0), standU, 0.13);
  };
  if (truss > 0.003) {
    const n = five > 0.003 ? 5 : 1;
    for (let k = 0; k < n; k++) {
      const u = k === 0 ? clamp(truss * 3) : stag(five, k - 1, 4, 1.4);
      if (u <= 0 || trOut >= 1) continue;
      const su = stag(stand, k, 5, 1.6);
      const p = trussP(k, su);
      const lift = (1 - u) * 1.2 + (k > 0 && su <= 0 ? k * 0.15 : 0);
      const gap = k === 0 ? 0.9 * (1 - mate) : 0;
      trussSolids(p, ends > 0.5 && (k === 0 || k === 4) ? LEVEL : '#8fb6e0', clamp(u * 3) * (1 - trOut), gap, 3 + k * 0.01).forEach((so) =>
        solids.push({ ...so, pts: so.pts.map(([x, y, z]) => [x, y, z + lift] as V3) }),
      );
    }
  }
  // line 10: four sheathed walls lying flat in a stepped stack (side walls below, the peaked end walls on top),
  // each one a sand panel over its blue frame; three more trusses lie on top
  if (pack > 0.003) {
    for (let k = 0; k < 4; k++) {
      const u = stag(pack, k, 4, 1.4);
      if (u <= 0) continue;
      const peaked = k >= 2;
      const p = PACK_AT(k, 1.6 * (1 - u));
      const op = clamp(u * 3);
      solids.push(...placeFrame(peaked ? END : SIDE, p, FRAME, op, TH, 2 + k * 0.02));
      const w = peaked ? 8 : SIDE_W;
      solids.push({ pts: placeQuad(rect(0, 0, w, WALL_H), p, TH, TH + 0.05), color: SHEET, op, layer: 2.01 + k * 0.02 });
      if (peaked) solids.push({ pts: placeQuad([[0, WALL_H], [8, WALL_H], [4, WALL_H + PEAK], [4, WALL_H + PEAK]], p, TH, TH + 0.05), color: SHEET, op, layer: 2.01 + k * 0.02 });
    }
    for (let k = 0; k < 3; k++) {
      const u = stag(tr3, k, 3, 1.4);
      if (u <= 0) continue;
      const p = frontWall(0, TR3_Y[k], PACK_TOP + 0.02 + k * 0.14 + 1.4 * (1 - u), 0, 0.13);
      solids.push(...trussSolids(p, '#a9cdf2', clamp(u * 3), 0, 3 + k * 0.01));
    }
  }

  const lawnO: LawnOpts = { ...SLOPE, x0: -16, x1: 24, y0: lerp(-0.02, -6, flatness ? 0 : 1), y1: 18, depth: 2.6 };

  // the tape-measure close-up: screen bars, 720 px to the foot
  const K = 720 / 12; // px per inch
  const base = ps(0, 0, 0)[1];
  const paperH = (6.25 - 1 / 32) * K;
  const tapeH = 6.375 * K;
  const showBars = paper > 0.003 && corner < 1;
  const barsOp = 1 - clamp(corner);

  // trusses: angle arcs
  const tp = frontWall(0, 1.2, PT, 0, 0.13);
  const W = (u: number, vv: number, w = 0.14): [number, number] => {
    const q = placeQuad([[u, vv], [u, vv], [u, vv], [u, vv]], tp, w, w)[0];
    return ps(q[0], q[1], q[2]);
  };
  const arc = (cu: number, cv: number, r: number, a0: number, a1: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = lerp(a0, a1, i / 24);
      const q = W(cu + r * Math.cos(a), cv + r * Math.sin(a));
      pts.push(`${q[0].toFixed(1)},${q[1].toFixed(1)}`);
    }
    return `M${pts.join('L')}`;
  };

  return (
    <g>
      <Backlight id={ID} x={620} y={300} r={560} color={FRAME} op={0.09} />
      <Lawn o={lawnO} P={P} id={ID} />
      <Solids solids={solids} P={P} />

      {/* line 0: the work table */}
      {table > 0.003 && (
        <g opacity={table}>
          <path
            d={`M${[ps(0, 0, PT), ps(8, 0, PT), ps(8, 8, PT), ps(0, 8, PT)].map((q) => q.join(',')).join('L')}Z`}
            fill="none"
            stroke={GOOD}
            strokeWidth={4}
            opacity={0.85}
          />
          <Label x={ps(8, 4, PT)[0] + 30} y={ps(8, 4, PT)[1] + 10} size={32} color={GOOD} anchor="start">
            the floor = a work table
          </Label>
        </g>
      )}
      <Label x={ps(4, 0, PT)[0]} y={ps(4, 0, PT)[1] + 58} size={30} color={FRAME} op={clamp(plates * 3) * (1 - clamp(peak * 3))}>
        a wall, framed flat
      </Label>

      {/* line 1 */}
      {w8 > 0.003 && (
        <g>
          <Dim a={ps(0, -0.7, PT)} b={ps(8, -0.7, PT)} op={w8} text="8 ft" off={36} size={32} />
          <Label x={ps(4, 9.4, PT)[0]} y={ps(4, 9.4, PT)[1] - 40} size={32} color={FRAME} op={w8}>
            end wall: 8 ft wide
          </Label>
        </g>
      )}
      {studs > 0.3 && tilt < 0.05 && (
        <g opacity={clamp(studs * 2 - 0.6) * (1 - clamp(tilt * 20))}>
          <Dim a={ps(0.07, 3, PT + TH)} b={ps(2, 3, PT + TH)} op={1} text="24 in" off={-26} size={28} color={INK} />
          <Label x={ps(8, 4, PT)[0] + 40} y={ps(8, 4, PT)[1]} size={30} anchor="start">
            studs every 24 in
          </Label>
          <g opacity={enough}>
            <Check x={ps(8, 4, PT)[0] + 64} y={ps(8, 4, PT)[1] + 48} size={34} draw={enough} />
            <Label x={ps(8, 4, PT)[0] + 94} y={ps(8, 4, PT)[1] + 48} size={26} color={GOOD} anchor="start">
              enough for a shed
            </Label>
          </g>
        </g>
      )}

      {/* line 2: panel 8 ft; wall + platform = 8 ft */}
      {panel > 0.003 && wallOp > 0.003 && (
        <g opacity={wallOp}>
          {(() => {
            const x0 = lerp(9.2, 0, cover);
            const a = ps(x0 + 4.5, -0.1, lerp(2.5 * (1 - panel), 0, cover));
            const b = ps(x0 + 4.5, -0.1, lerp(2.5 * (1 - panel), 0, cover) + 8);
            return (
              <g opacity={clamp(panel * 2) * (1 - sum)}>
                <Dim a={a} b={b} text="8 ft" off={-40} size={32} color={SHEET} />
                <Label x={b[0] - 70} y={b[1] - 30} size={30} color={SHEET}>
                  panel: 8 ft tall
                </Label>
              </g>
            );
          })()}
          {sum > 0.003 && (
            <g opacity={sum}>
              {(() => {
                const x = ps(8.4, -0.1, 0)[0] + 30;
                const z0 = ps(8.4, -0.1, 0)[1];
                const z1 = ps(8.4, -0.1, PT)[1];
                const z2 = ps(8.4, -0.1, 8)[1];
                return (
                  <g>
                    <rect x={x} y={z2} width={30} height={z1 - z2} fill={FRAME} />
                    <rect x={x} y={z1} width={30} height={z0 - z1} fill="#c4cf9c" />
                    <Label x={x + 44} y={(z1 + z2) / 2} size={30} color={FRAME} anchor="start">
                      wall
                    </Label>
                    <Label x={x + 44} y={z0 - 6} size={26} color="#c4cf9c" anchor="start">
                      platform
                    </Label>
                    <Dim a={[x - 30, z0]} b={[x - 30, z2]} color={SHEET} />
                    <Label x={x + 15} y={z2 - 18} size={30} color={SHEET}>
                      8 ft
                    </Label>
                  </g>
                );
              })()}
            </g>
          )}
        </g>
      )}
      <Label x={ps(4, 0, 9.7)[0]} y={ps(4, 0, 9.7)[1] - 34} size={30} color={SHEET} op={sum * wallOp}>
        wall + platform = 8 ft
      </Label>

      {/* line 3: paper against tape */}
      {showBars && (
        <g opacity={barsOp}>
          {/* the tape measure up the platform edge */}
          {tape > 0.003 && (
            <g>
              {(() => {
                const x = ps(-0.12, -0.05, 0)[0];
                const top = base - lerp(1.5, 8.2, tape) * K;
                return (
                  <g>
                    <rect x={x - 24} y={top} width={48} height={base - top} fill="#f2cf4a" stroke="#b8941f" strokeWidth={2} />
                    {Array.from({ length: 66 }, (_, i) => {
                      const y = base - i * (K / 8);
                      if (y < top) return null;
                      const L = i % 8 === 0 ? 30 : i % 4 === 0 ? 20 : 11;
                      return <line key={i} x1={x - 24} y1={y} x2={x - 24 + L} y2={y} stroke="#2a2310" strokeWidth={i % 8 === 0 ? 2.5 : 1.5} />;
                    })}
                  </g>
                );
              })()}
            </g>
          )}
          <line x1={330} y1={base - tapeH} x2={ps(0, 0, 0)[0]} y2={base - tapeH} stroke={GOOD} strokeWidth={2} strokeDasharray="8 6" opacity={tape} />
          <line x1={260} y1={base - paperH} x2={ps(0, 0, 0)[0]} y2={base - paperH} stroke={DIM} strokeWidth={2} strokeDasharray="4 6" opacity={paper} />
          <rect x={260} y={base - paperH * paper} width={70} height={paperH * paper} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="10 7" />
          <Label x={244} y={base - paperH / 2 - 40} size={30} color={DIM} anchor="end" op={paper}>
            paper:
          </Label>
          <Label x={244} y={base - paperH / 2} size={30} color={DIM} anchor="end" op={paper}>
            just under
          </Label>
          <Label x={244} y={base - paperH / 2 + 40} size={30} color={DIM} anchor="end" op={paper}>
            6 1/4 in
          </Label>
          {tape > 0.003 && <rect x={380} y={base - tapeH * clamp(tape)} width={70} height={tapeH * clamp(tape)} fill={GOOD} opacity={0.85} />}
          <Label x={470} y={base - tapeH / 2 - 20} size={30} color={GOOD} anchor="start" op={clamp(tape * 2 - 1)}>
            tape: 6 3/8 in
          </Label>
          <Check x={492} y={base - tapeH / 2 + 34} size={36} draw={truth} />
          <Label x={518} y={base - tapeH / 2 + 34} size={28} color={GOOD} anchor="start" op={truth}>
            cut to the tape
          </Label>
        </g>
      )}
      {corner > 0.003 && corner < 2 && (
        <g opacity={corner <= 1 ? clamp(corner) : 2 - corner}>
          <Label x={1220} y={70} size={26} color={DIM} anchor="end">
            paper: just under 6 1/4 in
          </Label>
          <Label x={1220} y={108} size={26} color={GOOD} anchor="end">
            tape: 6 3/8 in ✓
          </Label>
        </g>
      )}

      {/* line 4 */}
      {plan > 0.003 && (
        <g opacity={plan}>
          <Label x={ps(9.2, 0.15, PT)[0]} y={ps(9.2, 0.15, PT)[1]} size={28} color={FRAME} anchor="start">
            end walls
          </Label>
          <line x1={ps(8.1, 0.15, PT)[0]} y1={ps(8.1, 0.15, PT)[1]} x2={ps(9.1, 0.15, PT)[0]} y2={ps(9.1, 0.15, PT)[1]} stroke={FRAME} strokeWidth={2} />
          <line x1={ps(8.1, 7.85, PT)[0]} y1={ps(8.1, 7.85, PT)[1]} x2={ps(9.1, 0.4, PT)[0]} y2={ps(9.1, 0.4, PT)[1]} stroke={FRAME} strokeWidth={2} />
          <Label x={ps(0.6, 4, PT)[0]} y={ps(0.6, 4, PT)[1]} size={28} color="#9cc0e8" anchor="start">
            side wall
          </Label>
          {short > 0.003 && (
            <g opacity={short}>
              {[0, 8 - TH].map((y, i) => (
                <g key={i}>
                  <rect x={ps(0, y + TH, PT)[0] - 4} y={ps(0, y + TH, PT)[1]} width={ps(TH, y, PT)[0] - ps(0, y, PT)[0] + 8} height={ps(0, y, PT)[1] - ps(0, y + TH, PT)[1]} fill="none" stroke={LEVEL} strokeWidth={3} />
                  <line x1={ps(-0.1, y + TH / 2, PT)[0]} y1={ps(-0.1, y + TH / 2, PT)[1]} x2={ps(-1.2, y + TH / 2, PT)[0]} y2={ps(-1.2, y + TH / 2, PT)[1]} stroke={LEVEL} strokeWidth={2} />
                  <Label x={ps(-1.3, y + TH / 2, PT)[0]} y={ps(-1.3, y + TH / 2, PT)[1]} size={28} color={LEVEL} anchor="end">
                    3 1/2 in
                  </Label>
                </g>
              ))}
              <Label x={ps(-1.3, 4, PT)[0]} y={ps(-1.3, 4, PT)[1]} size={28} color={LEVEL} anchor="end">
                short on each end
              </Label>
            </g>
          )}
          {wrap > 0.003 && (
            <g opacity={clamp(wrap * 2 - 1)}>
              <Dim a={ps(-0.6, 0, PT)} b={ps(-0.6, 8, PT)} color={SHEET} op={1} />
              <Label x={ps(9.0, 4, PT)[0]} y={ps(9.0, 4, PT)[1]} size={32} color={SHEET} anchor="start">
                panel: full 8 ft
              </Label>
              <Label x={ps(9.0, 4, PT)[0]} y={ps(9.0, 4, PT)[1] + 44} size={26} color={DIM} anchor="start">
                wraps the corners
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 5 */}
      {rack > 0.003 && rackOp > 0.003 && (
        <g opacity={rackOp}>
          <Label x={1060} y={150} size={32} color={BAD} op={clamp(lean * 3) * (1 - clamp(panels * 3))}>
            frame: can rack
          </Label>
          <Label x={ps(4 + leanFt, 4, PT + TH)[0]} y={ps(4, 4, PT + TH)[1]} size={110} weight={800} color={BAD} op={clamp(lean * 2 - 1) * (1 - clamp(panels * 3))}>
            ?
          </Label>
          <g opacity={clamp(panels * 3) * (1 - clamp((t - voice.on(5, 'pulls')) / 0.5))}>
            <Label x={1060} y={150} size={32} color={SHEET}>
              panel: factory square
            </Label>
            <Label x={1060} y={194} size={26} color={DIM}>
              to within about 1/8 in
            </Label>
          </g>
          {nails > 0.003 &&
            Array.from({ length: 24 }, (_, i) => {
              const u = clamp(nails * 26 - i);
              if (u <= 0) return null;
              const side = Math.floor(i / 6);
              const f = (i % 6) / 5;
              const pos: [number, number] = side === 0 ? [f * 8, -0.1] : side === 1 ? [8 - 0.1, -0.15 + f * 8] : side === 2 ? [f * 8, 7.8] : [0.1, -0.15 + f * 8];
              const q = ps(pos[0], pos[1] + 0.3, PT + TH + 0.08);
              return <circle key={i} cx={q[0]} cy={q[1]} r={5} fill={STEEL} opacity={u} />;
            })}
          {/* the frame's two diagonals: unequal while it leans, under the panel too; equal and green once pulled true */}
          {t > voice.on(5, 'parallelogram') && (
            <g opacity={clamp((t - voice.on(5, 'parallelogram')) / 0.5)}>
              {(() => {
                const zq = PT + TH + 0.1;
                const done = t > voice.on(5, 'pulls') + 0.9;
                const a = ps(0.29, 0.35, zq);
                const b = ps(0.29 + SIDE_W, 0.35, zq);
                const c = ps(0.29 + SIDE_W + leanFt, 0.35 + WALL_H, zq);
                const d = ps(0.29 + leanFt, 0.35 + WALL_H, zq);
                return (
                  <g strokeWidth={4} strokeLinecap="round">
                    <line x1={a[0]} y1={a[1]} x2={c[0]} y2={c[1]} stroke={done ? GOOD : '#5aa8f0'} />
                    <line x1={b[0]} y1={b[1]} x2={d[0]} y2={d[1]} stroke={done ? GOOD : TAPE_A} />
                  </g>
                );
              })()}
            </g>
          )}
          {t > voice.on(5, 'pulls') && (
            <g opacity={clamp((t - voice.on(5, 'pulls') - 0.6) / 0.4)}>
              <Label x={1060} y={150} size={32} color={GOOD}>
                frame pulled true
              </Label>
              <Label x={1060} y={194} size={26} color={DIM}>
                by its nailed-on panel
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 6 */}
      {endV > 0.003 && (
        <g opacity={endV}>
          {skirt > 0.003 && (
            <g opacity={skirt}>
              {(() => {
                const a = ps(8, -0.07, 0);
                const b = ps(8, -0.07, PT);
                return (
                  <g>
                    <Dim a={[a[0] - 34, b[1]]} b={[a[0] - 34, a[1]]} color={LEVEL} />
                    <Label x={a[0] - 60} y={(a[1] + b[1]) / 2 - 6} size={30} color={LEVEL} anchor="end">
                      panel covers
                    </Label>
                    <Label x={a[0] - 60} y={(a[1] + b[1]) / 2 + 32} size={30} color={LEVEL} anchor="end">
                      the floor edge
                    </Label>
                  </g>
                );
              })()}
            </g>
          )}
          <Label x={ps(8, -0.07, 4.2)[0] - 40} y={ps(8, -0.07, 4.2)[1]} size={28} color={SHEET} anchor="end">
            panel
          </Label>
          <Label x={ps(8, 0.3, 4.2)[0] + 30} y={ps(8, 0.3, 4.2)[1]} size={28} color={FRAME} anchor="start">
            wall
          </Label>
          {rain > 0 && rain < 1 && (
            <g>
              {(() => {
                const z = lerp(3.2, -0.6, rain);
                const q = ps(8, -0.1, z);
                const off = z < 0 ? (0 - z) * 40 : 0;
                return <path d={`M${q[0] - 12 - off},${q[1] - 18} q-9,14 0,20 q9,-6 0,-20 Z`} fill="#8fd0ff" />;
              })()}
            </g>
          )}
          <Label x={ps(8, -0.07, 2.6)[0] - 40} y={ps(8, -0.07, 2.6)[1]} size={28} color="#8fd0ff" anchor="end" op={clamp(rain * 4)}>
            siding + seal
          </Label>
        </g>
      )}

      {/* line 7 */}
      {win > 0.003 && winOp > 0.003 && (
        <g opacity={winOp}>
          {(() => {
            const p = frontWall(0.29, 0.35, PT, 0, TH);
            const at = (u: number, vv: number) => {
              const q = placeQuad([[u, vv], [u, vv], [u, vv], [u, vv]], p, TH, TH)[0];
              return ps(q[0], q[1], q[2]);
            };
            const [u0, v0, u1, v1] = WINDOWED.window!;
            const [d0, d1, dh] = WINDOWED.door!;
            const wl = at((u0 + u1) / 2, v1 + 1.0);
            const dl = at((d0 + d1) / 2, dh / 2);
            return (
              <g>
                <line x1={wl[0]} y1={wl[1] + 40} x2={920} y2={190} stroke="#7fc4f0" strokeWidth={2} opacity={glass} />
                <Label x={930} y={170} size={30} color="#7fc4f0" anchor="start" op={glass}>
                  window: used,
                </Label>
                <Label x={930} y={208} size={30} color="#7fc4f0" anchor="start" op={glass}>
                  from a ReStore
                </Label>
                <line x1={dl[0]} y1={dl[1]} x2={920} y2={330} stroke={SHEET} strokeWidth={2} opacity={door} />
                <Label x={930} y={330} size={30} color={SHEET} anchor="start" op={door * (1 - floppy)}>
                  door panel stays on
                </Label>
                {uncut > 0.003 && (
                  <g opacity={uncut * (1 - floppy)} transform="translate(970,390)" stroke={SHEET} strokeWidth={4} fill="none" strokeLinecap="round">
                    <circle cx={-12} cy={14} r={9} />
                    <circle cx={12} cy={14} r={9} />
                    <line x1={-7} y1={6} x2={14} y2={-22} />
                    <line x1={7} y1={6} x2={-14} y2={-22} />
                    <line x1={-28} y1={26} x2={28} y2={-28} stroke={BAD} strokeWidth={6} />
                  </g>
                )}
                <Label x={1010} y={392} size={26} color={DIM} anchor="start" op={uncut * (1 - floppy)}>
                  not cut yet
                </Label>
                <Label x={930} y={330} size={30} color={BAD} anchor="start" op={floppy}>
                  without it: floppy
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 8 */}
      {truss > 0.003 && five <= 0.003 && (
        <g>
          <Label x={W(4, PEAK + 1.0)[0]} y={W(4, PEAK + 1.0)[1] - 10} size={32} color="#8fb6e0" op={clamp(truss * 3) * (1 - angle)}>
            roof truss
          </Label>
          {angle > 0.003 && (
            <g>
              <path d={arc(0, 0, 2.3, 0, 22.5 * DEG * angle)} fill="none" stroke={LEVEL} strokeWidth={5} />
              <path d={`M${W(0, 0)[0]},${W(0, 0)[1]} L${W(2.3, 0)[0]},${W(2.3, 0)[1]}`} stroke={LEVEL} strokeWidth={2} opacity={0.6} />
              <Label x={W(0.6, 2.2)[0]} y={W(0.6, 2.2)[1]} size={96} weight={800} color={LEVEL} anchor="start" op={angle}>
                22.5°
              </Label>
            </g>
          )}
          {roof > 0.003 && (
            <g opacity={roof} strokeLinecap="round">
              <line x1={W(-0.7, 0.05)[0]} y1={W(-0.7, 0.05)[1]} x2={W(4, PEAK + 0.42)[0]} y2={W(4, PEAK + 0.42)[1]} stroke="#b89466" strokeWidth={24} />
              <line x1={W(4, PEAK + 0.42)[0]} y1={W(4, PEAK + 0.42)[1]} x2={W(8.7, 0.05)[0]} y2={W(8.7, 0.05)[1]} stroke="#b89466" strokeWidth={24} />
              <Label x={W(6.6, 1.3)[0] + 30} y={W(6.6, 1.3)[1] - 40} size={30} color="#d8c28f" anchor="start">
                roof
              </Label>
            </g>
          )}
          {mate > 0.9 && (
            <g opacity={clamp((mate - 0.9) * 10) * (1 - angle * 0)}>
              {[W(4, PEAK - 0.05), W(7.85, 0.06)].map((q, i) => (
                <circle key={i} cx={q[0]} cy={q[1]} r={22} fill="none" stroke={GOOD} strokeWidth={4} />
              ))}
            </g>
          )}
          {mate > 0.003 && (
            <g opacity={clamp(mate * 2)}>
              <path d={arc(8, 0, 1.6, Math.PI - 22.5 * DEG * clamp(mate), Math.PI)} fill="none" stroke={TAPE_A} strokeWidth={5} />
              <Label x={W(6.4, 0.2)[0]} y={W(6.4, 0.2)[1] + 50} size={30} color={TAPE_A} anchor="middle" op={clamp(mate * 2 - 1)}>
                mating piece: 22.5° too
              </Label>
            </g>
          )}
          <g opacity={thumb}>
            <rect x={890} y={128} width={250} height={50} rx={25} fill="#151a22" stroke={DIM} strokeWidth={2} />
            <Label x={1015} y={153} size={28} color={DIM}>
              a rule of thumb
            </Label>
          </g>
        </g>
      )}

      {/* line 9 */}
      {five > 0.003 && pack <= 0.003 && (
        <g>
          <Label x={200} y={150} size={34} color="#8fb6e0" op={clamp(five * 3)}>
            5 trusses
          </Label>
          {stand > 0.5 && (
            <g opacity={clamp(stand * 2 - 1)}>
              <Dim a={ps(-0.6, 0.25, PT)} b={ps(-0.6, 2.15, PT)} text="24 in" off={-34} size={30} />
              <Label x={200} y={194} size={30} op={1}>
                24 in apart
              </Label>
              {[0, 1, 2, 3, 4].map((k) => {
                const at = ps(4, 0.25 + k * 1.9, PT + PEAK + 0.28);
                return (
                  <Label key={k} x={at[0]} y={at[1]} size={28} weight={800} color={ends > 0.5 && (k === 0 || k === 4) ? LEVEL : '#cfe2f7'} op={1}>
                    {k + 1}
                  </Label>
                );
              })}
              <Label x={ps(8.3, 0.25, PT)[0] + 14} y={ps(8.3, 0.25, PT)[1] - 26} size={28} color={LEVEL} anchor="start" op={ends}>
                an end wall’s peak
              </Label>
              <Label x={ps(8.3, 7.85, PT)[0] + 14} y={ps(8.3, 7.85, PT)[1] - 26} size={28} color={LEVEL} anchor="start" op={ends}>
                an end wall’s peak
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 10 */}
      <CubeFrame P={P} lift={PT} op={ghost * 0.55} width={2.5} faces={0.4} />
      {pack > 0.003 && (
        <g>
          {deckGlow > 0.003 && (
            <path
              d={`M${[ps(0, 0, PT), ps(8, 0, PT), ps(8, 8, PT), ps(0, 8, PT)].map((q) => q.join(',')).join('L')}Z`}
              fill="none"
              stroke={GOOD}
              strokeWidth={5}
              opacity={deckGlow}
            />
          )}
          {/* the two peaked walls, each marked as a truss along its peak */}
          {peaks > 0.003 &&
            [2, 3].map((k) => {
              const p = PACK_AT(k);
              const at = (u: number, vv: number) => {
                const q = placeQuad([[u, vv], [u, vv], [u, vv], [u, vv]], p, TH + 0.06, TH + 0.06)[0];
                return ps(q[0], q[1], q[2]);
              };
              const l = at(0, WALL_H);
              const m = at(4, WALL_H + PEAK);
              const r = at(8, WALL_H);
              return <path key={k} d={`M${l[0]},${l[1]}L${m[0]},${m[1]}L${r[0]},${r[1]}Z`} fill="none" stroke={LEVEL} strokeWidth={4} strokeLinejoin="round" opacity={peaks} />;
            })}
          {(() => {
            const wl = ps(0.29, -0.2 + 0.5 * PACK_STEP, PT + 0.3);
            const pk = ps(4, -0.2 + 3 * PACK_STEP + WALL_H + PEAK, PT + 1.4);
            const tr = ps(8, TR3_Y[2] + 0.5, PACK_TOP + 0.3);
            const lo = packL <= 1 ? packL : 2 - packL;
            return (
              <g opacity={lo}>
                <Label x={wl[0] - 30} y={wl[1] + 10} size={32} color={SHEET} anchor="end">
                  4 walls
                </Label>
                <Label x={pk[0] + 60} y={pk[1] - 30} size={28} color={LEVEL} anchor="start" op={peaks}>
                  2 peaks = 2 trusses
                </Label>
                <Label x={tr[0] + 40} y={tr[1]} size={32} color="#a9cdf2" anchor="start" op={clamp(tr3 * 3)}>
                  + 3 trusses
                </Label>
              </g>
            );
          })()}
          <Label x={640} y={90} size={40} weight={800} op={clamp(packL - 1)}>
            flat pack: 4 walls + 3 trusses
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

// How to Build a Shed, chapter 5: raising day. The flat pack stands up on its platform — walls, a door cut from its
// own wall, trusses over studs, a roof in layers, trim and Boston Brick — until the bikes and the mower move in.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BAD,
  BRICK,
  Backlight,
  Bike,
  DEG,
  DIM,
  Dim,
  GOOD,
  INK,
  LEVEL,
  Label,
  Lawn,
  Mower,
  PEAK,
  PLAT_TOP,
  SHEET,
  SHED_LINE,
  SLOPE,
  STEEL,
  STICK,
  Solids,
  TAPE_A,
  Tools,
  WALL_H,
  box,
  clamp,
  foundation,
  frameMembers,
  lerp,
  mix,
  placeQuad,
  projector,
  rect,
  rotZ,
  sloped,
  stag,
  view,
} from './cast';
import type { FrameSpec, LawnOpts, Placement, Quad, Solid, V3, View } from './cast';

const voice = voiceTrack(recording);
const ID = 'how-to-build-a-shed-5';

const PT = PLAT_TOP;
const TH = 0.29;
const FRAME = '#6f9bd0';
const TRIM = '#f1ede2';
const SHINGLE = '#3f444e';
const DECK_PAINT = '#7f8c99';

const SIDE_W = 89 / 12;
const END: FrameSpec = { width: 8, peak: true, studs: [0, 2, 4, 6, 8] };
// side studs line up with the trusses at 2, 4 and 6 ft
const SIDE: FrameSpec = { width: SIDE_W, studs: [0, 1.71, 3.71, 5.71, SIDE_W] };
const WIN: [number, number, number, number] = [0.6, 3.4, 2.6, 6.0];
const DOOR: [number, number, number] = [3.4, 6.2, 6.5];
const RIGHT: FrameSpec = { width: SIDE_W, studs: [0, 3.0, SIDE_W], window: WIN, door: DOOR };

type WallId = 'back' | 'left' | 'right' | 'front';
interface WallDef {
  outer: V3;
  u: V3;
  n: V3;
  spec: FrameSpec;
  level: number;
}
const WALLS: Record<WallId, WallDef> = {
  back: { outer: [8, 8, PT], u: [-1, 0, 0], n: [0, 1, 0], spec: END, level: 3 },
  left: { outer: [0, 8 - TH, PT], u: [0, -1, 0], n: [-1, 0, 0], spec: SIDE, level: 2 },
  right: { outer: [8, TH, PT], u: [0, 1, 0], n: [1, 0, 0], spec: RIGHT, level: 1 },
  front: { outer: [0, 0, PT], u: [1, 0, 0], n: [0, -1, 0], spec: END, level: 0 },
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function placement(d: WallDef, tilt: number, slide: number): Placement {
  const a = (tilt * Math.PI) / 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const v: V3 = [-d.n[0] * c, -d.n[1] * c, -d.n[2] * c + s];
  const w = cross(d.u, v);
  const lift = d.level * 0.36 * (1 - tilt);
  return {
    o: [d.outer[0] - d.n[0] * TH * s - d.n[0] * slide, d.outer[1] - d.n[1] * TH * s - d.n[1] * slide, d.outer[2] + lift],
    u: d.u,
    v,
    w,
  };
}

/** the siding on a wall's outside: rectangles in the wall's plane, cut around the window and door on the right wall */
type Piece = { q: Quad; door?: boolean };
function panelPieces(id: WallId): Piece[] {
  const d = WALLS[id];
  const W = d.spec.width;
  if (id === 'right') {
    const [w0, wv0, w1, wv1] = WIN;
    const [d0, d1, dh] = DOOR;
    const lo = -PT;
    return [
      { q: rect(-TH, lo, w0 + TH, WALL_H - lo) },
      { q: rect(w0, lo, w1 - w0, wv0 - lo) },
      { q: rect(w0, wv1, w1 - w0, WALL_H - wv1) },
      { q: rect(w1, lo, d0 - w1, WALL_H - lo) },
      { q: rect(d0, lo, d1 - d0, dh - lo), door: true },
      { q: rect(d0, dh, d1 - d0, WALL_H - dh) },
      { q: rect(d1, lo, W + TH - d1, WALL_H - lo) },
    ];
  }
  if (id === 'left') return [{ q: rect(-TH, -PT, W + 2 * TH, WALL_H + PT) }];
  return [
    { q: rect(0, -PT, W, WALL_H + PT) },
    {
      q: [
        [0, WALL_H],
        [W, WALL_H],
        [W / 2, WALL_H + PEAK],
        [W / 2, WALL_H + PEAK],
      ],
    },
  ];
}
/** split pieces into four bands up the wall, for paint that rises from the bottom */
const BANDS = [-PT, 1.9, 3.9, 5.9, 99];
function banded(q: Quad): { q: Quad; band: number }[] {
  const v0 = Math.min(q[0][1], q[1][1]);
  const v1 = Math.max(q[2][1], q[3][1]);
  if (q[2][0] === q[3][0]) return [{ q, band: 3 }];
  const out: { q: Quad; band: number }[] = [];
  for (let b = 0; b < 4; b++) {
    const a = Math.max(v0, BANDS[b]);
    const c = Math.min(v1, BANDS[b + 1]);
    if (c - a > 0.001) out.push({ q: rect(q[0][0], a, q[1][0] - q[0][0], c - a), band: b });
  }
  return out;
}

// the roof: two planes at 22.5°, overhanging the walls by OV, 7 in strips at the lower edges
const A = 22.5 * DEG;
const OV = 0.234;
const ROOF_Z = PT + WALL_H - OV * Math.tan(A);
const LR = (4 + OV) / Math.cos(A);
const ROOF_LEN = 8.7;
function roofPlane(side: 0 | 1): Placement {
  const c = Math.cos(A);
  const s = Math.sin(A);
  return side === 0
    ? { o: [-OV, -0.35, ROOF_Z], u: [0, 1, 0], v: [c, 0, s], w: [-s, 0, c] }
    : { o: [8 + OV, 8.35, ROOF_Z], u: [0, -1, 0], v: [-c, 0, s], w: [s, 0, c] };
}

const V_ISO = view(-32, 24, 34, 640, 300, 4, 4, 4.6);
const V_HIGH = view(-30, 34, 34, 640, 300, 4, 4, 4.4);
const V_DOOR = view(-74, 6, 44, 600, 300, 8, 4, 4.0);
const V_TOP = view(32, 40, 34, 640, 300, 4, 4, 5.0);
const V_LEFT = view(36, 20, 34, 640, 300, 4, 4, 4.6);
const V_IN = view(-30, 62, 40, 640, 300, 4, 4, 2.0);
const V_OUT = view(-32, 18, 30, 700, 300, 4, 4, 3.6);
const V_END = view(-34, 16, 32, 600, 300, 4, 4, 4.4);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const cam = tl.channel<View>('cam', V_ISO);
  const title = tl.channel('title', 0);
  const tilt = tl.channel('tilt', { back: 0, left: 0, right: 0, front: 0 });
  const slide = tl.channel('slide', { back: 1, left: 0.6, right: 0.6, front: 0 });
  const screw4 = tl.channel('screw4', 0);
  const corner = tl.channel('corner', 0);
  const skirt = tl.channel('skirt', 0);
  const helpers = tl.channel('helpers', 0);
  const show3 = tl.channel('show3', 0);
  const frontScrews = tl.channel('frontScrews', 0);
  const afternoon = tl.channel('afternoon', 0);
  const sawCut = tl.channel('sawCut', 0);
  const doorOut = tl.channel('doorOut', 0);
  const match = tl.channel('match', 0);
  const strip = tl.channel('strip', 0);
  const walk = tl.channel('walk', 0);
  const doorBack = tl.channel('doorBack', 0);
  const trusses = tl.channel('trusses', 0);
  const inline = tl.channel('inline', 0);
  const load = tl.channel('load', 0);
  const sheath = tl.channel('sheath', 0);
  const rscrews = tl.channel('rscrews', 0);
  const strips = tl.channel('strips', 0);
  const fascia = tl.channel('fascia', 0);
  const paper = tl.channel('paper', 0);
  const drip = tl.channel('drip', 0);
  const shingles = tl.channel('shingles', 0);
  const trim = tl.channel('trim', 0);
  const ctrim = tl.channel('ctrim', 0);
  const caulk = tl.channel('caulk', 0);
  const paint = tl.channel('paint', 0);
  const vents = tl.channel('vents', 0);
  const air = tl.channel('air', 0);
  const open = tl.channel('open', 1);
  const coat = tl.channel('coat', 0);
  const press = tl.channel('press', 0);
  const recap = tl.channel('recap', 0);
  const cube = tl.channel('cube', 0);
  const price = tl.channel('price', 0);
  const swing = tl.channel('swing', 0);
  const moveIn = tl.channel('moveIn', 0);

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — raising day: the back wall tilts up, walks to its edge, and is screwed down through the floor
  tl.tween(title, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(title, 0, { at: voice.on(0, 'back') - 0.45, dur: 0.5, ease: ease.enter });
  tl.tween(tilt, { back: 1, left: 0, right: 0, front: 0 }, { at: voice.on(0, 'tilted') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(slide, { back: 0, left: 0.6, right: 0.6, front: 0 }, { at: voice.on(0, 'walked') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(screw4, 1, { at: voice.on(0, 'four-inch') - 0.1, dur: 2.4, ease: ease.move });

  // 1 — the side walls rise and butt against it; corner screws; short screws along the skirts
  tl.tween(screw4, 2, { at: voice.end(1) + 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(tilt, { back: 1, left: 1, right: 1, front: 0 }, { at: voice.on(1, 'side walls') - 0.1, dur: 1.5, ease: ease.move });
  tl.tween(slide, { back: 0, left: 0, right: 0, front: 0 }, { at: voice.on(1, 'butted') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(corner, 1, { at: voice.on(1, 'corners') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(skirt, 1, { at: voice.on(1, 'short screws') - 0.1, dur: 1.6, ease: ease.linear });

  // 2 — the last wall with two helpers; screwed down; four walls, each raised in one piece
  tl.tween(corner, 2, { at: voice.at(2) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(skirt, 2, { at: voice.at(2) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(tilt, { back: 1, left: 1, right: 1, front: 1 }, { at: voice.on(2, 'last wall') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(helpers, 1, { at: voice.on(2, 'helpers') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(frontScrews, 1, { at: voice.on(2, 'screwed') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(afternoon, 1, { at: voice.on(2, 'Four walls') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(helpers, 0, { at: voice.end(2) + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(afternoon, 0, { at: voice.end(2) + 0.15, dur: 0.5, ease: ease.enter });

  // 3 — face the door wall: the saw follows the opening, the panel comes out whole, it is the door
  tl.tween(cam, V_DOOR, { at: voice.at(3) - 0.3, dur: 1.5, ease: ease.move });
  tl.tween(sawCut, 1, { at: voice.on(3, 'reciprocating') - 0.1, dur: 4.2, ease: ease.linear });
  tl.tween(doorOut, 1, { at: voice.on(3, 'frees') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(match, 1, { at: voice.on(3, 'perfect') - 0.1, dur: 0.6, ease: ease.enter });

  // 4 — the bottom plate strip in the doorway is cut away; a figure walks in
  tl.tween(match, 0, { at: voice.at(4) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(strip, 1, { at: voice.on(4, 'strip') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(strip, 2, { at: voice.on(4, 'cut away') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(walk, 1, { at: voice.on(4, 'walk') - 0.4, dur: 1.8, ease: ease.move });

  // 5 — the door hung again, closed, before the roof starts; three trusses over the studs; load straight down
  tl.tween(doorBack, 1, { at: voice.end(4) + 0.05, dur: 0.8, ease: ease.move });
  tl.tween(cam, V_TOP, { at: voice.at(5) - 0.3, dur: 1.5, ease: ease.move });
  tl.tween(trusses, 1, { at: voice.on(5, 'remaining') - 0.1, dur: 1.8, ease: ease.move });
  tl.tween(inline, 1, { at: voice.on(5, 'directly') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(load, 1, { at: voice.on(5, 'roof load') - 0.1, dur: 3.4, ease: ease.linear });

  // 6 — two sheets of 7/16 OSB, screws about every 8 in, 7 in strips, the trim sets the overhang
  tl.tween(cam, V_HIGH, { at: voice.at(6) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(sheath, 1, { at: voice.on(6, 'two sheets') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(rscrews, 1, { at: voice.on(6, 'screwed') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(strips, 1, { at: voice.on(6, 'seven-inch') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(fascia, 1, { at: voice.on(6, 'roof trim') - 0.1, dur: 0.8, ease: ease.move });

  // 7 — paper, drip edge, shingles climbing to the ridge
  tl.tween(paper, 1, { at: voice.on(7, 'roofing') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(drip, 1, { at: voice.on(7, 'drip') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(shingles, 1, { at: voice.on(7, 'architectural') - 0.1, dur: 2.6, ease: ease.linear });

  // 8 — 2x4 trim round the roof; painted trim at the window and corners; caulk
  tl.tween(cam, V_ISO, { at: voice.at(8) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(trim, 1, { at: voice.on(8, 'two-by-fours') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(ctrim, 1, { at: voice.on(8, 'painted') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(caulk, 1, { at: voice.on(8, 'caulked') - 0.1, dur: 0.9, ease: ease.draw });

  // 9 — Boston Brick from the bottom up; turn to the far wall: two vents, air moving
  tl.tween(paint, 1, { at: voice.on(9, 'Exterior') - 0.1, dur: 2.6, ease: ease.linear });
  tl.tween(cam, V_LEFT, { at: voice.on(9, 'pair') - 0.4, dur: 1.4, ease: ease.move });
  tl.tween(vents, 1, { at: voice.on(9, 'vents') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(air, 1, { at: voice.on(9, 'keep air') - 0.1, dur: 2.0, ease: ease.linear });

  // 10 — inside: the roof and near walls lift away; two coats of deck paint; tools, tyres and boots
  tl.tween(open, 0, { at: voice.at(10) - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(cam, V_IN, { at: voice.at(10) - 0.4, dur: 1.4, ease: ease.move });
  tl.tween(coat, 1, { at: voice.on(10, 'two heavy') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(coat, 2, { at: voice.on(10, 'two heavy') + 1.3, dur: 1.2, ease: ease.move });
  // a shovel, a bike and a pair of boots are set down on the painted floor, each on its word
  tl.tween(press, 1, { at: voice.on(10, 'shovels') - 0.1, dur: (voice.on(10, 'boots') - voice.on(10, 'shovels')) * 2, ease: ease.linear });

  // 11 — the story, named on the shed itself
  tl.tween(open, 1, { at: voice.at(11) - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(cam, V_OUT, { at: voice.at(11) - 0.4, dur: 1.4, ease: ease.move });
  tl.tween(recap, 1, { at: voice.on(11, 'level blocks') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(recap, 2, { at: voice.on(11, 'floor built') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(recap, 3, { at: voice.on(11, 'walls squared') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(recap, 4, { at: voice.on(11, 'roof') - 0.1, dur: 0.4, ease: ease.enter });

  // 12 — the 8 ft cube, about $1,200, the door swings open and everything moves in
  tl.tween(recap, 5, { at: voice.at(12) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(cam, V_END, { at: voice.at(12) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(cube, 1, { at: voice.on(12, 'eight-foot') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(price, 1, { at: voice.on(12, 'twelve') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(swing, 1, { at: voice.on(12, 'The bikes') - 0.3, dur: 1.0, ease: ease.move });
  // the bikes, the mower and the tools come out onto the lawn on their words, are seen whole, then roll in
  tl.tween(show3, 1, { at: voice.on(12, 'bikes') - 0.1, dur: voice.on(12, 'garden tool') - voice.on(12, 'bikes') + 0.6, ease: ease.linear });
  tl.tween(moveIn, 1, { at: voice.on(12, 'finally') - 0.1, dur: 1.5, ease: ease.linear });
  tl.tween(swing, 0, { at: voice.on(12, 'home') + 0.1, dur: 0.9, ease: ease.move });

  return {
    tl,
    life,
    cam,
    title,
    tilt,
    slide,
    screw4,
    corner,
    skirt,
    helpers,
    frontScrews,
    afternoon,
    sawCut,
    doorOut,
    match,
    strip,
    walk,
    doorBack,
    trusses,
    inline,
    load,
    sheath,
    rscrews,
    strips,
    fascia,
    paper,
    drip,
    shingles,
    trim,
    ctrim,
    caulk,
    paint,
    vents,
    air,
    open,
    coat,
    press,
    recap,
    cube,
    price,
    swing,
    moveIn,
    show3,
  };
}
const scene = buildScene();

const RIGHT_MEMBERS: { q: Quad; strip?: boolean }[] = (() => {
  const m = frameMembers(RIGHT);
  const [d0, d1] = DOOR;
  const out: { q: Quad; strip?: boolean }[] = [
    { q: rect(0, 0, d0, STICK) },
    { q: rect(d0, 0, d1 - d0, STICK), strip: true },
    { q: rect(d1, 0, SIDE_W - d1, STICK) },
  ];
  m.slice(1).forEach((q) => out.push({ q }));
  return out;
})();

/** a person, standing on (0, 0), about 150 px tall: shaded body, rounded limbs, both hands raised when `reach` */
function Person({ step = 0, reach = false }: { step?: number; reach?: boolean }) {
  const a = Math.sin(step * Math.PI * 4) * 14;
  const SKIN = '#e9c9a5';
  const SHIRT = '#c9d3df';
  const SHIRT_D = '#9aa8b9';
  const PANTS = '#5b6676';
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx={0} cy={2} rx={30} ry={6} fill="#000" opacity={0.25} />
      <line x1={-6} y1={-64} x2={-6 - a} y2={-4} stroke={PANTS} strokeWidth={13} />
      <line x1={6} y1={-64} x2={6 + a} y2={-4} stroke={PANTS} strokeWidth={13} />
      <path d="M-14,-62 L-17,-110 Q0,-122 17,-110 L14,-62 Z" fill={SHIRT} />
      <path d="M2,-62 L4,-117 Q12,-115 17,-110 L14,-62 Z" fill={SHIRT_D} />
      {reach ? (
        <g stroke={SHIRT_D} strokeWidth={10}>
          <line x1={-13} y1={-106} x2={-24} y2={-146} />
          <line x1={13} y1={-106} x2={22} y2={-148} />
        </g>
      ) : (
        <g stroke={SHIRT_D} strokeWidth={10}>
          <line x1={-14} y1={-104} x2={-20 + a * 0.6} y2={-66} />
          <line x1={14} y1={-104} x2={20 - a * 0.6} y2={-66} />
        </g>
      )}
      <circle cx={0} cy={-132} r={14} fill={SKIN} />
      <path d="M-14,-134 Q0,-152 14,-134 Q8,-142 0,-142 Q-8,-142 -14,-134 Z" fill="#6b4a2f" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.t;
  const life = s.get(scene.life);
  const V = s.get(scene.cam);
  const sway = 3.5 * Math.sin(life * Math.PI * 2 * 3.5);
  const P = projector({ ...V, yaw: V.yaw + sway });
  const ps = (x: number, y: number, z: number): [number, number] => {
    const q = P(x, y, z);
    return [q[0], q[1]];
  };
  const g = <T,>(c: { readonly key: string }) => s.get(c as never) as T;
  const title = g<number>(scene.title);
  const tilt = g<Record<WallId, number>>(scene.tilt);
  const slide = g<Record<WallId, number>>(scene.slide);
  const screw4 = g<number>(scene.screw4);
  const corner = g<number>(scene.corner);
  const skirt = g<number>(scene.skirt);
  const helpers = g<number>(scene.helpers);
  const frontScrews = g<number>(scene.frontScrews);
  const afternoon = g<number>(scene.afternoon);
  const sawCut = g<number>(scene.sawCut);
  const doorOut = g<number>(scene.doorOut);
  const match = g<number>(scene.match);
  const strip = g<number>(scene.strip);
  const walk = g<number>(scene.walk);
  const doorBack = g<number>(scene.doorBack);
  const trusses = g<number>(scene.trusses);
  const inline = g<number>(scene.inline);
  const load = g<number>(scene.load);
  const sheath = g<number>(scene.sheath);
  const rscrews = g<number>(scene.rscrews);
  const strips = g<number>(scene.strips);
  const fascia = g<number>(scene.fascia);
  const paper = g<number>(scene.paper);
  const drip = g<number>(scene.drip);
  const shingles = g<number>(scene.shingles);
  const trim = g<number>(scene.trim);
  const ctrim = g<number>(scene.ctrim);
  const caulk = g<number>(scene.caulk);
  const paint = g<number>(scene.paint);
  const vents = g<number>(scene.vents);
  const air = g<number>(scene.air);
  const open = g<number>(scene.open);
  const coat = g<number>(scene.coat);
  const press = g<number>(scene.press);
  const recap = g<number>(scene.recap);
  const cube = g<number>(scene.cube);
  const price = g<number>(scene.price);
  const swing = g<number>(scene.swing);
  const moveIn = g<number>(scene.moveIn);
  const show3 = g<number>(scene.show3);

  const solids: Solid[] = [...foundation(1)];
  const near = open; // the roof, the front wall and the door wall leave during line 10
  const panelColor = (band: number) => mix(SHEET, BRICK, clamp(paint * 4.4 - band));

  // each wall gets its own layer band, far walls first; inside it, the face the viewer sees goes on top
  const WL = {} as Record<WallId, { frame: number; skin: number; top: number }>;
  (Object.keys(WALLS) as WallId[])
    .map((id) => {
      const p = placement(WALLS[id], tilt[id], slide[id]);
      const c = placeQuad([[WALLS[id].spec.width / 2, WALL_H / 2], [0, 0], [0, 0], [0, 0]], p, TH / 2, TH / 2)[0];
      const n = p.w;
      const dc = P(c[0], c[1], c[2])[2];
      const outside = P(c[0] + n[0], c[1] + n[1], c[2] + n[2])[2] < dc;
      return { id, dc, outside };
    })
    .sort((a, b) => b.dc - a.dc)
    .forEach(({ id, outside }, rank) => {
      const base = 2 + rank * 0.1;
      WL[id] = outside ? { frame: base, skin: base + 0.03, top: base + 0.06 } : { frame: base + 0.06, skin: base + 0.03, top: base + 0.04 };
    });

  // the four walls: frame behind, siding outside
  (Object.keys(WALLS) as WallId[]).forEach((id) => {
    const d = WALLS[id];
    const p = placement(d, tilt[id], slide[id]);
    const wallOp = id === 'front' || id === 'right' ? near : 1;
    if (wallOp <= 0.003) return;
    const members = id === 'right' ? RIGHT_MEMBERS : frameMembers(d.spec).map((q) => ({ q, strip: false }));
    members.forEach((m) => {
      if (m.strip && strip >= 1.5) return;
      const pts = placeQuad(m.q, p, 0, TH);
      const fall = m.strip && strip > 1 ? strip - 1 : 0;
      solids.push({ pts: pts.map(([x, y, z]) => [x + fall * 0.8, y, z - fall * fall * 0.6] as V3), color: m.strip && strip > 0 ? TAPE_A : FRAME, op: wallOp * (1 - fall), layer: WL[id].frame });
    });
    panelPieces(id).forEach((pc) => {
      if (pc.door) return;
      banded(pc.q).forEach(({ q, band }) => solids.push({ pts: placeQuad(q, p, TH, TH + 0.05), color: panelColor(band), op: wallOp, layer: WL[id].skin }));
    });
  });

  // the door: cut free, set beside the wall, hung again, and swung open at the end
  const doorPiece = panelPieces('right').find((pc) => pc.door)!;
  {
    const p = placement(WALLS.right, tilt.right, slide.right);
    const out = doorOut * (1 - doorBack);
    let pts = placeQuad(doorPiece.q, p, TH, TH + 0.05).map(([x, y, z]) => [x + out * 1.4, y + out * 4.2, z] as V3);
    const hingeY = TH + DOOR[1];
    if (swing > 0) pts = rotZ(pts, 8 + TH, hingeY, swing * 105 * DEG);
    if (tilt.right > 0.003) solids.push({ pts, color: mix(SHEET, BRICK, clamp(paint * 4.4 - 1.5)), op: near, layer: doorOut * (1 - doorBack) > 0.05 || swing > 0.05 ? 2.95 : WL.right.skin + 0.005 });
  }
  // the window
  if (tilt.right > 0.003) {
    const p = placement(WALLS.right, tilt.right, slide.right);
    solids.push({ pts: placeQuad(rect(WIN[0] + 0.05, WIN[1] + 0.05, WIN[2] - WIN[0] - 0.1, WIN[3] - WIN[1] - 0.1), p, 0.08, TH + 0.02), color: '#7fc4f0', op: near * 0.9, layer: WL.right.skin - 0.01 });
  }

  // three trusses over the studs
  [2, 4, 6].forEach((y, i) => {
    const u = stag(trusses, i, 3, 1.4);
    if (u <= 0) return;
    const p: Placement = { o: [0, y - 0.065, PT + WALL_H + 2.5 * (1 - u)], u: [1, 0, 0], v: [0, 0, 1], w: [0, 1, 0] };
    [rect(0, 0, 8, STICK), sloped([0, 0], [4, PEAK], STICK), sloped([4, PEAK], [8, 0], STICK)].forEach((q) =>
      solids.push({ pts: placeQuad(q, p, 0, 0.13), color: '#8fb6e0', op: clamp(u * 3) * near, layer: 3 }),
    );
  });

  // the roof, in layers: sheathing and strips, paper, drip edge, shingles, trim
  const roofOp = near;
  if (roofOp > 0.003) {
    ([0, 1] as const).forEach((side) => {
      const p = roofPlane(side);
      const slab = (u0: number, du: number, v0: number, dv: number, w0: number, w1: number, color: string, op: number, layer: number) =>
        solids.push({ pts: placeQuad(rect(u0, v0, du, dv), p, w0, w1), color, op: op * roofOp, layer });
      const sh = stag(sheath, side, 2, 1.3);
      if (sh > 0) slab(0, ROOF_LEN, LR - 4, 4, 0.0 + 1.2 * (1 - sh), 0.05 + 1.2 * (1 - sh), SHEET, clamp(sh * 3), 4);
      if (strips > 0) slab(0, ROOF_LEN, 0, LR - 4, 0.6 * (1 - strips), 0.05 + 0.6 * (1 - strips), '#cdb27a', clamp(strips * 3), 4);
      if (paper > 0) slab(0, ROOF_LEN * paper, 0, LR, 0.05, 0.07, '#8a8f98', 1, 4.1);
      if (drip > 0) slab(0, ROOF_LEN, -0.04, 0.12, 0.0, 0.13, '#d9dee4', clamp(drip * 3), 4.3);
      const courses = 12;
      for (let k = 0; k < courses; k++) {
        const u = stag(shingles, k, courses, 2);
        if (u <= 0) continue;
        const v0 = (k * LR) / courses;
        slab(0, ROOF_LEN, v0, LR / courses + 0.12, 0.07 + k * 0.004, 0.12 + k * 0.004 + 0.4 * (1 - u), k % 2 ? SHINGLE : '#4a505b', clamp(u * 3), 4.2 + k * 0.001);
      }
      if (fascia > 0) slab(-0.05, ROOF_LEN + 0.1, -0.1, 0.3, -0.3, 0.13, trim > 0 ? mix('#cdb27a', TRIM, trim) : '#cdb27a', clamp(fascia * 3), 4.4);
      if (trim > 0) {
        slab(-0.25, 0.25, -0.1, LR + 0.05, -0.3, 0.16, TRIM, clamp(trim * 3), 4.4);
        slab(ROOF_LEN, 0.25, -0.1, LR + 0.05, -0.3, 0.16, TRIM, clamp(trim * 3), 4.4);
      }
    });
  }

  // corner and window trim, painted white
  if (ctrim > 0) {
    const op = clamp(ctrim * 3);
    const zt = PT + WALL_H;
    [
      [-0.1, -0.1],
      [8 - 0.25, -0.1],
      [-0.1, 8 - 0.25],
      [8 - 0.25, 8 - 0.25],
    ].forEach(([x, y], i) => {
      const near_ = i === 0 || i === 1 ? near : 1;
      const adj: [WallId, WallId] = [i < 2 ? 'front' : 'back', i % 2 ? 'right' : 'left'];
      const layer = Math.max(WL[adj[0]].top, WL[adj[1]].top) + 0.005;
      solids.push({ pts: box(x, y, 1.5 * (1 - ctrim), 0.35, 0.35, zt), color: TRIM, op: op * near_, layer });
    });
    const p = placement(WALLS.right, 1, 0);
    const [w0, v0, w1, v1] = WIN;
    [rect(w0 - 0.2, v0 - 0.2, w1 - w0 + 0.4, 0.2), rect(w0 - 0.2, v1, w1 - w0 + 0.4, 0.2), rect(w0 - 0.2, v0, 0.2, v1 - v0), rect(w1, v0, 0.2, v1 - v0)].forEach((q) =>
      solids.push({ pts: placeQuad(q, p, TH + 0.05, TH + 0.12 + 0.8 * (1 - ctrim)), color: TRIM, op: op * near, layer: WL.right.top }),
    );
  }
  // vents on the far side wall
  if (vents > 0.003)
    [0.9, 6.5].forEach((y) => solids.push({ pts: box(-0.14, y, PT + WALL_H - 1.3, 0.14, 0.9 * clamp(vents), 0.6), color: '#e3e7ec', layer: WL.left.top }));
  // the painted floor
  if (coat > 0.003) {
    const c1 = clamp(coat);
    const c2 = clamp(coat - 1);
    solids.push({ pts: box(TH, TH, PT + 0.005, (8 - 2 * TH) * c1, 8 - 2 * TH, 0.02), color: c2 > 0 ? mix(DECK_PAINT, '#5f6c7a', c2) : DECK_PAINT, layer: 1.5 });
  }

  const lawnO: LawnOpts = { ...SLOPE, x0: -16, x1: 24, y0: -6, y1: 18, depth: 2.6 };

  // screen helpers
  const rightAt = (u: number, vv: number, w = TH + 0.06): [number, number] => {
    const q = placeQuad([[u, vv], [u, vv], [u, vv], [u, vv]], placement(WALLS.right, 1, 0), w, w)[0];
    return ps(q[0], q[1], q[2]);
  };
  const doorOutline = (() => {
    const [d0, d1, dh] = DOOR;
    return [rightAt(d0, -PT), rightAt(d0, dh), rightAt(d1, dh), rightAt(d1, -PT)];
  })();
  const sawPath = (() => {
    const pts = doorOutline;
    const segs = [
      [pts[0], pts[1]],
      [pts[1], pts[2]],
      [pts[2], pts[3]],
    ];
    const L = segs.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
    const total = L[0] + L[1] + L[2];
    let left = total * clamp(sawCut);
    const out: [number, number][] = [pts[0]];
    for (let i = 0; i < 3; i++) {
      const [a, b] = segs[i];
      if (left >= L[i]) {
        out.push(b);
        left -= L[i];
      } else {
        const f = left / L[i];
        out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
        break;
      }
    }
    return out;
  })();

  const brickOff = 1 - clamp((t - voice.at(10) + 0.3) / 0.4);
  const backTop = (() => {
    const q = placeQuad([[4, WALL_H + PEAK], [0, 0], [0, 0], [0, 0]], placement(WALLS.back, tilt.back, slide.back), TH, TH)[0];
    return ps(q[0], q[1], q[2]);
  })();
  // price tag swing
  const tagSwing = price > 0 ? 16 * Math.exp(-price * 3.2) * Math.cos(price * 14) : 0;
  const recapK = Math.round(recap);
  const recapOp = recap > 0 && recap < 5 ? 1 - Math.abs(recap - Math.round(recap)) * 2 : 0;

  // the clutter moving in through the door
  const doorMid = rightAt((DOOR[0] + DOOR[1]) / 2, 1.0, TH + 0.2);
  const items = [
    { k: 'bikes', el: <Bike /> },
    { k: 'mower', el: <Mower /> },
    { k: 'tools', el: <Tools /> },
  ];

  return (
    <g>
      <Backlight id={ID} x={640} y={290} r={600} color={paint > 0.5 ? BRICK : FRAME} op={0.1} />
      <Lawn o={lawnO} P={P} id={ID} />
      <Solids solids={solids} P={P} />

      <Label x={640} y={100} size={64} weight={800} op={title}>
        raising day
      </Label>

      {/* line 0: the 4 in screw through the floor */}
      {screw4 > 0.003 && screw4 < 2 && (
        <g opacity={screw4 <= 1 ? clamp(screw4 * 4) : 2 - screw4}>
          {(() => {
            const top = ps(1.2, 8 - TH / 2, PT + 0.5);
            const bot = ps(1.2, 8 - TH / 2, -0.15);
            const u = clamp(screw4);
            const L = bot[1] - top[1];
            const tipY = lerp(top[1] - L * 0.6, bot[1], u);
            return (
              <g>
                <line x1={top[0]} y1={tipY - L} x2={top[0]} y2={tipY} stroke={STEEL} strokeWidth={7} strokeLinecap="round" />
                <line x1={top[0] - 14} y1={tipY - L} x2={top[0] + 14} y2={tipY - L} stroke={STEEL} strokeWidth={8} strokeLinecap="round" />
                <Label x={top[0] - 30} y={top[1] - 40} size={30} anchor="end">
                  4 in screws,
                </Label>
                <Label x={top[0] - 30} y={top[1] - 2} size={30} anchor="end">
                  down through the floor
                </Label>
              </g>
            );
          })()}
        </g>
      )}
      <Label x={backTop[0]} y={backTop[1] - 34} size={30} color={SHEET} op={clamp((t - voice.on(0, 'back') + 0.1) / 0.3) * (1 - clamp(tilt.left * 3))}>
        back wall
      </Label>

      {/* line 1 */}
      {corner > 0.003 && corner < 2 && (
        <g opacity={corner <= 1 ? clamp(corner * 4) : 2 - corner}>
          {(() => {
            const a = ps(8 - TH / 2, 8 - TH - 1.6 + clamp(corner) * 1.3, PT + 4.5);
            return (
              <g>
                <circle cx={a[0]} cy={a[1]} r={10} fill={STEEL} />
                <line x1={a[0]} y1={a[1]} x2={ps(8 - TH / 2, 8 - TH, PT + 4.5)[0]} y2={ps(8 - TH / 2, 8 - TH, PT + 4.5)[1]} stroke={STEEL} strokeWidth={6} />
              </g>
            );
          })()}
          <Label x={ps(8, 8, PT + WALL_H)[0] + 30} y={ps(8, 8, PT + WALL_H)[1] - 10} size={30} anchor="start">
            corner: frame to frame
          </Label>
        </g>
      )}
      {skirt > 0.003 && skirt < 2 && (
        <g opacity={skirt <= 1 ? 1 : 2 - skirt}>
          {Array.from({ length: 10 }, (_, i) => {
            const u = clamp(skirt * 12 - i);
            if (u <= 0) return null;
            const q = rightAt(-0.1 + (i / 9) * (SIDE_W + 0.2), -PT / 2);
            return <circle key={i} cx={q[0]} cy={q[1]} r={4.5} fill={STEEL} opacity={u} />;
          })}
          <Label x={rightAt(SIDE_W, -PT)[0] + 30} y={rightAt(SIDE_W, -PT)[1] + 30} size={28} anchor="start">
            panel skirt pinned
          </Label>
          <Label x={rightAt(SIDE_W, -PT)[0] + 30} y={rightAt(SIDE_W, -PT)[1] + 64} size={24} color={DIM} anchor="start">
            with short screws
          </Label>
        </g>
      )}

      {/* line 2: helpers */}
      {helpers > 0.003 && (
        <g opacity={helpers}>
          {[2.2, 5.8].map((x, i) => {
            const q = ps(x, -1.3, lawnZ0(x));
            return (
              <g key={i} transform={`translate(${q[0]},${q[1]}) scale(1.25)`}>
                <Person reach />
              </g>
            );
          })}
          <Label x={ps(2.2, -1.3, lawnZ0(2.2))[0] - 50} y={ps(2.2, -1.3, lawnZ0(2.2))[1] - 90} size={30} anchor="end">
            a couple of helpers
          </Label>
        </g>
      )}
      {frontScrews > 0.003 && helpers > 0.003 &&
        Array.from({ length: 8 }, (_, i) => {
          const u = clamp(frontScrews * 9 - i);
          if (u <= 0) return null;
          const q = ps(0.5 + i, -0.08, PT * 0.5);
          return <circle key={i} cx={q[0]} cy={q[1]} r={4.5} fill={STEEL} opacity={u * helpers} />;
        })}
      <Label x={640} y={84} size={38} weight={800} op={afternoon}>
        four walls, each raised in one piece
      </Label>
      <Label x={640} y={130} size={28} color={DIM} op={clamp((t - voice.on(2, 'finished')) / 0.5) * afternoon}>
        finished flat on the floor first
      </Label>

      {/* line 3: the saw, the door */}
      {sawCut > 0.003 && doorBack < 1 && (
        <g opacity={1 - doorBack}>
          <path d={`M${sawPath.map((q) => q.join(',')).join('L')}`} fill="none" stroke={TAPE_A} strokeWidth={6} strokeLinejoin="round" opacity={1 - clamp(doorOut * 2)} />
          {sawCut < 1 && (
            <g transform={`translate(${sawPath[sawPath.length - 1][0]},${sawPath[sawPath.length - 1][1]})`}>
              <rect x={6} y={-16} width={70} height={32} rx={8} fill="#3a4250" stroke={STEEL} strokeWidth={3} />
              <path d="M6,-4 L-26,-4 L-26,4 L6,4" fill={STEEL} />
            </g>
          )}
          <Label x={rightAt(SIDE_W + TH, DOOR[2])[0] + 40} y={rightAt(SIDE_W + TH, DOOR[2])[1]} size={28} color={TAPE_A} anchor="start" op={clamp(sawCut * 4) * (1 - clamp(doorOut * 2))}>
            reciprocating saw
          </Label>
        </g>
      )}
      {doorOut > 0.5 && doorBack < 1 && (
        <g opacity={(1 - doorBack) * clamp(doorOut * 2 - 1)}>
          {(() => {
            const c = ps(8 + TH + 1.4, TH + (DOOR[0] + DOOR[1]) / 2 + 4.2, PT + DOOR[2] + 0.3);
            const op = 1 - clamp((t - voice.at(4) + 0.3) / 0.4);
            return (
              <g opacity={op}>
                <Label x={c[0]} y={c[1] - 62} size={32} color={GOOD}>
                  the cut-out
                </Label>
                <Label x={c[0]} y={c[1] - 22} size={32} color={GOOD}>
                  becomes the door
                </Label>
              </g>
            );
          })()}
          {match > 0.003 && (
            <path d={`M${doorOutline.map((q) => q.join(',')).join('L')}`} fill="none" stroke={GOOD} strokeWidth={4} strokeDasharray="12 8" opacity={match} />
          )}
          <Label x={doorOutline[0][0]} y={doorOutline[0][1] + 40} size={28} color={GOOD} op={match}>
            same outline
          </Label>
        </g>
      )}

      {/* the hung door: its seam and knob, so the cut-out reads as a door in its own hole */}
      {doorBack > 0.003 && V.yaw < -5 && (
        <g opacity={clamp(doorBack * 2 - 1) * near}>
          <path d={`M${doorOutline.map((q) => q.join(',')).join('L')}`} fill="none" stroke="#2a2016" strokeWidth={3} opacity={1 - swing} />
          {swing < 0.05 && (() => {
            const k = rightAt(DOOR[0] + 0.35, DOOR[2] * 0.48, TH + 0.1);
            return <circle cx={k[0]} cy={k[1]} r={5} fill="#d9dee4" stroke="#2a2016" strokeWidth={1.5} />;
          })()}
        </g>
      )}

      {/* line 4 */}
      <Label x={rightAt((DOOR[0] + DOOR[1]) / 2, 0)[0]} y={rightAt((DOOR[0] + DOOR[1]) / 2, 0)[1] + 54} size={28} color={TAPE_A} op={clamp(strip * 2) * (1 - clamp(strip - 1))}>
        bottom plate strip
      </Label>
      {walk > 0.003 && walk < 1.0 && (
        <g opacity={clamp(walk * 5) * clamp((1 - walk) * 6)}>
          {(() => {
            const y = TH + (DOOR[0] + DOOR[1]) / 2;
            const x = lerp(10.2, 6.5, walk);
            const z = x > 8 ? lawnZ0(x) + (x < 9 ? (9 - x) * PT : 0) : PT;
            const q = ps(x, y, z);
            return (
              <g transform={`translate(${q[0]},${q[1]})`}>
                <Person step={walk} />
              </g>
            );
          })()}
        </g>
      )}
      <Label x={rightAt(DOOR[1], DOOR[2])[0] + 40} y={rightAt(DOOR[1], DOOR[2])[1]} size={40} weight={800} color={GOOD} anchor="start" op={clamp((t - voice.on(4, 'walk') + 0.2) / 0.4) * (1 - doorBack)}>
        step in
      </Label>

      {/* line 5: trusses over studs, load down */}
      {inline > 0.003 && (
        <g opacity={inline * (1 - clamp(sheath * 3))}>
          {[2, 4, 6].map((y) => {
            const a = ps(-0.08, y, PT + WALL_H);
            const b = ps(-0.08, y, lerp(PT + WALL_H, 0, inline));
            return <line key={y} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={SHED_LINE} strokeWidth={5} />;
          })}
          {load > 0 &&
            [2, 4, 6].flatMap((y) =>
              [0, 1, 2].map((k) => {
                const f = (load * 3 + k / 3) % 1;
                const z = lerp(PT + WALL_H + 1.2, -0.3, f);
                const q = ps(-0.08, y, z);
                return <path key={`${y}-${k}`} d={`M${q[0] - 9},${q[1] - 12} L${q[0]},${q[1]} L${q[0] + 9},${q[1] - 12}`} fill="none" stroke={INK} strokeWidth={4} opacity={Math.sin(f * Math.PI)} />;
              }),
            )}
          <Label x={ps(0, 0, PT + WALL_H)[0] - 30} y={ps(0, 0, PT + WALL_H)[1] - 10} size={30} color={SHED_LINE} anchor="end">
            truss over stud
          </Label>
          <Label x={ps(0, 0, 2)[0] - 40} y={ps(0, 0, 2)[1]} size={30} anchor="end" op={clamp(load * 4)}>
            load goes straight down
          </Label>
        </g>
      )}

      {/* line 6 */}
      {(() => {
        const L = (on: number, off: number, text: string, sub: string | null, y: number, color = INK, right = false) => {
          const op = on * (1 - off);
          if (op <= 0.003) return null;
          return (
            <g opacity={op}>
              <Label x={right ? 1210 : 70} y={y} size={30} color={color} anchor={right ? 'end' : 'start'}>
                {text}
              </Label>
              {sub && (
                <Label x={right ? 1210 : 70} y={y + 36} size={24} color={DIM} anchor={right ? 'end' : 'start'}>
                  {sub}
                </Label>
              )}
            </g>
          );
        };
        const off7 = clamp((t - voice.end(7) - 0.2) / 0.4);
        const off8 = clamp((t - voice.at(8) + 0.3) / 0.4);
        return (
          <g>
            {L(clamp(sheath * 3), off7, 'two sheets: 7/16 in OSB', null, 110, SHEET)}
            {L(clamp(rscrews * 3), off7, 'screws about every 8 in', null, 160)}
            {L(clamp(strips * 3), off7, '7 in strips', null, 210, '#cdb27a')}
                        {L(clamp(paper * 3), off8, 'paper', null, 110, '#b9bec6', true)}
            {L(clamp(drip * 3), off8, 'drip edge', null, 160, '#d9dee4', true)}
            {L(clamp(shingles * 3), off8, 'shingles', null, 210, INK, true)}
          </g>
        );
      })()}
      {rscrews > 0.003 && paper < 0.5 &&
        ([0, 1] as const).flatMap((side) =>
          [0.15, 2.35, 4.35, 6.35, 8.55].flatMap((u, i) =>
            [0, 1, 2, 3, 4, 5].map((k) => {
              const idx = i * 6 + k + side * 30;
              const o = clamp(rscrews * 64 - idx);
              if (o <= 0) return null;
              const p = roofPlane(side);
              const q3 = placeQuad([[u, LR - 4 + 0.2 + k * 0.72], [0, 0], [0, 0], [0, 0]], p, side ? 0.06 : -0.06, 0)[0];
              const q = ps(q3[0], q3[1], q3[2]);
              return <circle key={idx} cx={q[0]} cy={q[1]} r={3.5} fill="#4a3a1e" opacity={o * (1 - clamp(paper * 2))} />;
            }),
          ),
        )}

      {/* line 8 */}
      {(() => {
        const off = clamp((t - voice.end(9) - 0.2) / 0.4);
        return (
          <g opacity={1 - off}>
            <Label x={70} y={110} size={30} color={TRIM} anchor="start" op={clamp(trim * 3)}>
              roof trim: real 2x4s
            </Label>
            <Label x={70} y={160} size={30} color={TRIM} anchor="start" op={clamp(ctrim * 3)}>
              window + corner trim:
            </Label>
            <Label x={70} y={196} size={26} color={DIM} anchor="start" op={clamp(ctrim * 3)}>
              painted, then caulked
            </Label>
          </g>
        );
      })()}
      {caulk > 0.003 && paint < 0.5 && (
        <g opacity={1 - clamp(paint * 3)} stroke="#fffbe8" strokeWidth={3} strokeLinecap="round">
          {[
            [8 + 0.1, -0.1],
            [-0.1, -0.1],
          ].map(([x, y], i) => {
            const a = ps(x, y, 0);
            const b = ps(x, y, lerp(0, PT + WALL_H, caulk));
            return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
          })}
          {(() => {
            const [w0, v0, w1, v1] = WIN;
            const pts = [rightAt(w0 - 0.2, v0 - 0.2, TH + 0.13), rightAt(w1 + 0.2, v0 - 0.2, TH + 0.13), rightAt(w1 + 0.2, v1 + 0.2, TH + 0.13), rightAt(w0 - 0.2, v1 + 0.2, TH + 0.13)];
            const L = 2 * (Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) + Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]));
            return <path d={`M${pts.map((q) => q.join(',')).join('L')}Z`} fill="none" strokeDasharray={L} strokeDashoffset={L * (1 - caulk)} />;
          })()}
        </g>
      )}

      {/* line 9 */}
      {paint > 0.003 && (
        <g opacity={1 - clamp((t - voice.end(10) - 0.2) / 0.4)}>
          <rect x={1154} y={92} width={56} height={56} rx={8} fill={BRICK} stroke={INK} strokeWidth={2} opacity={clamp(paint * 3) * brickOff} />
          <Label x={1136} y={122} size={44} weight={800} color="#e07a6a" anchor="end" op={clamp(paint * 3) * brickOff}>
            Boston Brick
          </Label>
          <Label x={1210} y={196} size={30} anchor="end" op={vents * brickOff}>
            2 vents, far wall
          </Label>
        </g>
      )}
      {air > 0 && air < 1 && (
        <g fill="none" stroke="#bfe6ff" strokeWidth={4} strokeLinecap="round">
          {[0, 1, 2].map((k) => {
            const f = (air * 2 + k / 3) % 1;
            const y = lerp(0.9, 7.1, f);
            const z = PT + WALL_H - 0.9 + Math.sin(f * Math.PI) * 0.4;
            const x = f < 0.12 ? lerp(-1.4, 0, f / 0.12) : f > 0.88 ? lerp(0, -1.4, (f - 0.88) / 0.12) : 0.4;
            const q = ps(x, y, z);
            const q2 = ps(x, y + 0.5, z);
            return <path key={k} d={`M${q[0]},${q[1]} L${q2[0]},${q2[1]}`} opacity={Math.sin(f * Math.PI) * 0.9} strokeWidth={6} />;
          })}
        </g>
      )}

      {/* line 10 */}
      {coat > 0.003 && (
        <g opacity={1 - clamp((t - voice.end(10) - 0.15) / 0.5)}>
          <Label x={640} y={96} size={34} op={clamp(coat * 3)}>
            floor: 2 heavy coats of deck paint
          </Label>
          <Label x={640} y={142} size={28} color={DIM} op={clamp(coat * 3 - 3)}>
            1 gallon was enough
          </Label>
        </g>
      )}
      {coat > 0.003 && open < 0.5 && (
        <g opacity={1 - clamp(open * 2)}>
          {coat < 2 &&
            (() => {
              const f = coat < 1 ? coat : coat - 1;
              const a = ps(TH + (8 - 2 * TH) * f, 0.6, PT);
              const b = ps(TH + (8 - 2 * TH) * f, 7.4, PT);
              return f > 0.02 && f < 0.99 ? <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={14} strokeLinecap="round" opacity={0.85} /> : null;
            })()}
          {press > 0 &&
            [
              { x: 2.2, y: 2.4, k: 'shovel' },
              { x: 4.6, y: 5.2, k: 'bike' },
              { x: 5.6, y: 2.2, k: 'boot' },
            ].map((it, i) => {
              const u = stag(press, i, 3, 1);
              if (u <= 0) return null;
              const bounce = 36 * (1 - ease.move(clamp(u * 1.4)));
              const q = ps(it.x, it.y, PT);
              return (
                <g key={i} transform={`translate(${q[0]},${q[1] - bounce})`} opacity={clamp(u * 4)}>
                  {it.k === 'shovel' && (
                    <g stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none">
                      <line x1={0} y1={-90} x2={0} y2={-24} />
                      <path d="M-14,-26 L14,-26 L10,0 L-10,0 Z" fill={STEEL} />
                    </g>
                  )}
                  {it.k === 'bike' && (
                    <g transform="scale(0.8)">
                      <Bike />
                    </g>
                  )}
                  {it.k === 'boot' &&
                    [-22, 22].map((dx) => (
                      <path key={dx} transform={`translate(${dx - 10},0)`} d="M-14,-60 L8,-60 L8,-20 L34,-12 L34,0 L-14,0 Z" fill="#6b4a2f" stroke={INK} strokeWidth={3} />
                    ))}
                </g>
              );
            })}
        </g>
      )}

      {/* line 11: the story, named on the shed */}
      {recapOp > 0.003 && (
        <g opacity={recapOp}>
          {recapK === 1 && (
            <g>
              {[0.5, 4, 7.55].map((x) => {
                const q = ps(x, -0.1, -0.35);
                return <circle key={x} cx={q[0]} cy={q[1]} r={26} fill="none" stroke={LEVEL} strokeWidth={4} />;
              })}
              <Label x={ps(4, -0.4, -1.2)[0]} y={ps(4, -0.4, -1.2)[1] + 30} size={34} color={LEVEL}>
                level blocks
              </Label>
            </g>
          )}
          {recapK === 2 && (
            <g>
              <line x1={ps(0, -0.12, PT / 2)[0]} y1={ps(0, -0.12, PT / 2)[1]} x2={ps(8, -0.12, PT / 2)[0]} y2={ps(8, -0.12, PT / 2)[1]} stroke={GOOD} strokeWidth={8} />
              <Label x={ps(4, -0.4, -1.2)[0]} y={ps(4, -0.4, -1.2)[1] + 30} size={34} color={GOOD}>
                a strong floor
              </Label>
            </g>
          )}
          {recapK === 3 && (
            <g>
              <path d={`M${[rightAt(-TH, -PT), rightAt(SIDE_W + TH, -PT), rightAt(SIDE_W + TH, WALL_H), rightAt(-TH, WALL_H)].map((q) => q.join(',')).join('L')}Z`} fill="none" stroke={SHEET} strokeWidth={5} />
              <Label x={1210} y={250} size={34} color={SHEET} anchor="end">
                panels square the walls
              </Label>
            </g>
          )}
          {recapK === 4 && (
            <g>
              {(() => {
                const a = ps(-OV, -0.35, ROOF_Z);
                const pts: string[] = [];
                for (let i = 0; i <= 12; i++) {
                  const ang = (i / 12) * A;
                  const q = ps(-OV + 2.8 * Math.cos(ang), -0.35, ROOF_Z + 2.8 * Math.sin(ang));
                  pts.push(q.join(','));
                }
                return (
                  <g>
                    <path d={`M${ps(-OV + 3.4, -0.35, ROOF_Z).join(',')}L${a.join(',')}L${ps(-OV + 3.4 * Math.cos(A), -0.35, ROOF_Z + 3.4 * Math.sin(A)).join(',')}`} fill="none" stroke={LEVEL} strokeWidth={3} />
                    <path d={`M${pts.join('L')}`} fill="none" stroke={LEVEL} strokeWidth={5} />
                    <Label x={a[0] - 20} y={a[1] + 60} size={34} color={LEVEL} anchor="end">
                      22.5° trusses
                    </Label>
                  </g>
                );
              })()}
            </g>
          )}
        </g>
      )}

      {/* line 12 */}
      {cube > 0.003 && (
        <g opacity={cube}>
          <Dim a={ps(0, -0.9, 0)} b={ps(8, -0.9, 0)} text="8 ft" off={36} size={32} />
          <Label x={ps(-0.5, 0, PT + WALL_H + PEAK)[0] - 20} y={ps(-0.5, 0, PT + WALL_H + PEAK)[1] - 30} size={36} weight={800} anchor="end">
            8 ft cube
          </Label>
        </g>
      )}
      {price > 0.003 && (
        <g opacity={clamp(price * 6)} transform={`rotate(${tagSwing} 1080 60)`}>
          <line x1={1080} y1={40} x2={1080} y2={100} stroke={DIM} strokeWidth={2} />
          <path d="M970,100 L1190,100 L1210,170 L1190,240 L970,240 Z" fill="#f4ead2" stroke="#c9b78c" strokeWidth={3} />
          <circle cx={1080} cy={110} r={6} fill="#1a1d24" />
          <text x={1080} y={138} fontSize={22} fontWeight={600} fill="#4a3c22" textAnchor="middle">
            a little over
          </text>
          <text x={1080} y={214} fontSize={52} fontWeight={800} fill="#2a2010" textAnchor="middle">
            $1,200
          </text>
          <Label x={1080} y={274} size={26} color={DIM}>
            2015 prices
          </Label>
        </g>
      )}
      {show3 > 0.003 &&
        items.map((it, i) => {
          const a = stag(show3, i, 3, 1);
          const u = stag(moveIn, i, 3, 1.2);
          if (a <= 0 || u >= 1) return null;
          const hx = 880 + i * 150;
          const hy = 500 - a * 0;
          const x = lerp(hx, doorMid[0], ease.move(u));
          const y = lerp(hy, doorMid[1] + 40, ease.move(u));
          const k = lerp(0.8, 0.3, u);
          return (
            <g key={it.k} transform={`translate(${x},${y + 24 * (1 - ease.move(clamp(a * 1.5)))}) scale(${k})`} opacity={clamp(a * 4) * clamp((1 - u) * 4)}>
              {it.el}
            </g>
          );
        })}
      <Label x={1200} y={350} size={36} weight={800} color={GOOD} anchor="end" op={clamp((t - voice.on(12, 'finally')) / 0.5)}>
        everything has a home
      </Label>
      <Label x={0} y={0} size={1} op={0}>
        {BAD}
      </Label>
    </g>
  );
}

function lawnZ0(x: number): number {
  return (-SLOPE.drop * x) / 8;
}

export const vizScene = () => scene;

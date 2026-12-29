// The Side Table, chapter 4: the table goes together in three steps; one side frame leans as a parallelogram until
// its diagonals match (and a trapezoid shows why a square is needed too); the top is routed ends first, its dent is
// steamed up before sanding, and buttons hold it down while it moves with the seasons.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD_LIT,
  BoxShape,
  Cross,
  DIM,
  Defs,
  Dial,
  FONT,
  GOOD_LIT,
  GRAIN,
  INK,
  Label,
  MARK,
  MARK_LIT,
  RIM,
  SET_B,
  Spot,
  Tick,
  clamp,
  depthKey,
  hash,
  lerp,
  lerpPt,
  oblique,
  smooth,
} from './cast';
import type { Box, Project, Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'kitchen-side-table-4';

// ---------------------------------------------------------------------------------------------------------------
// The table, in inches: x across the front, y up, z away from us.
// ---------------------------------------------------------------------------------------------------------------
type Group = 'frameL' | 'frameR' | 'comps' | 'all';
interface Part {
  b: Box;
  g: Group;
  ex: [number, number, number]; // exploded offset, inches
  inner?: [number, number, number]; // extra offset inside its own frame (legs part from aprons)
}
const W = 24;
const DP = 16;
const PARTS: Part[] = [
  // left side frame
  { b: { x: 0, y: 0, z: 0, w: 2, h: 28, d: 2 }, g: 'frameL', ex: [-7, 0, 0], inner: [0, 0, -3] },
  { b: { x: 0, y: 0, z: 14, w: 2, h: 28, d: 2 }, g: 'frameL', ex: [-7, 0, 0], inner: [0, 0, 3] },
  { b: { x: 0.5, y: 22, z: 2, w: 1, h: 4, d: 12 }, g: 'frameL', ex: [-7, 0, 0] },
  { b: { x: 0.5, y: 4, z: 2, w: 1, h: 3, d: 12 }, g: 'frameL', ex: [-7, 0, 0] },
  // right side frame
  { b: { x: 22, y: 0, z: 0, w: 2, h: 28, d: 2 }, g: 'frameR', ex: [7, 0, 0], inner: [0, 0, -3] },
  { b: { x: 22, y: 0, z: 14, w: 2, h: 28, d: 2 }, g: 'frameR', ex: [7, 0, 0], inner: [0, 0, 3] },
  { b: { x: 22.5, y: 22, z: 2, w: 1, h: 4, d: 12 }, g: 'frameR', ex: [7, 0, 0] },
  { b: { x: 22.5, y: 4, z: 2, w: 1, h: 3, d: 12 }, g: 'frameR', ex: [7, 0, 0] },
  // compartments
  { b: { x: 2, y: 18, z: 1, w: 20, h: 1, d: 14 }, g: 'comps', ex: [0, 0, -14] },
  { b: { x: 2, y: 19, z: 13.5, w: 20, h: 3, d: 1 }, g: 'comps', ex: [0, 0, -14] },
  { b: { x: 2, y: 7, z: 1, w: 20, h: 1, d: 14 }, g: 'comps', ex: [0, 0, -14] },
  { b: { x: 11.6, y: 8, z: 1, w: 0.8, h: 9, d: 14 }, g: 'comps', ex: [0, 0, -14] },
  // everything else: front and back aprons, the top
  { b: { x: 2, y: 22, z: 14.5, w: 20, h: 4, d: 1 }, g: 'all', ex: [0, 0, 7] },
  { b: { x: 2, y: 22, z: 0.5, w: 20, h: 4, d: 1 }, g: 'all', ex: [0, 0, -9] },
  { b: { x: -1, y: 28, z: -1, w: 26, h: 1.5, d: 18 }, g: 'all', ex: [0, 4.5, 0] },
];
const RIGHT_FRAME = [4, 5, 6, 7]; // front leg, back leg, upper apron, lower apron

// ---------------------------------------------------------------------------------------------------------------
// The example frame: four 18 in sides, 2 in members. Corners are BL, BR, TR, TL in inches.
// ---------------------------------------------------------------------------------------------------------------
const S2 = 20;
const FX = 560;
const FY = 285;
const MEM = 2;
const toFrame = ([u, v]: Pt): Pt => [FX + (u - 9) * S2, FY - (v - 9) * S2];
const leanCorners = (l: number): Pt[] => [
  [0, 0],
  [18, 0],
  [18 + l, 18],
  [l, 18],
];
const trapCorners = (t: number): Pt[] => [
  [-1 * t, 0],
  [18 + 1 * t, 0],
  [18 - 1 * t, 18],
  [1 * t, 18],
];
const diag = (c: Pt[], a: number, b: number) => Math.hypot(c[b][0] - c[a][0], c[b][1] - c[a][1]);

type Line = [Pt, Pt];
function offsetLine([p, q]: Line, d: number, inside: Pt): Line {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const L = Math.hypot(dx, dy);
  let n: Pt = [-dy / L, dx / L];
  const mid: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  if ((inside[0] - mid[0]) * n[0] + (inside[1] - mid[1]) * n[1] < 0) n = [-n[0], -n[1]];
  return [
    [p[0] + n[0] * d, p[1] + n[1] * d],
    [q[0] + n[0] * d, q[1] + n[1] * d],
  ];
}
function meet([a, b]: Line, [c, e]: Line): Pt {
  const d1: Pt = [b[0] - a[0], b[1] - a[1]];
  const d2: Pt = [e[0] - c[0], e[1] - c[1]];
  const den = d1[0] * d2[1] - d1[1] * d2[0];
  const t = ((c[0] - a[0]) * d2[1] - (c[1] - a[1]) * d2[0]) / den;
  return [a[0] + d1[0] * t, a[1] + d1[1] * t];
}
/** Four members (left leg, right leg, top apron, bottom apron) of a frame with corners BL, BR, TR, TL. */
function members(c: Pt[]): Pt[][] {
  const [BL, BR, TR, TL] = c;
  const ctr: Pt = [(BL[0] + BR[0] + TR[0] + TL[0]) / 4, (BL[1] + BR[1] + TR[1] + TL[1]) / 4];
  const left: Line = [BL, TL];
  const right: Line = [BR, TR];
  const bottom: Line = [BL, BR];
  const top: Line = [TL, TR];
  const li = offsetLine(left, MEM, ctr);
  const ri = offsetLine(right, MEM, ctr);
  const bi = offsetLine(bottom, MEM, ctr);
  const ti = offsetLine(top, MEM, ctr);
  const BLp = meet(li, bottom);
  const TLp = meet(li, top);
  const BRp = meet(ri, bottom);
  const TRp = meet(ri, top);
  const BLi = meet(li, bi);
  const BRi = meet(ri, bi);
  const TLi = meet(li, ti);
  const TRi = meet(ri, ti);
  return [
    [BL, TL, TLp, BLp], // left leg: (v0,u0) (v1,u0) (v1,u1) (v0,u1)
    [BRp, TRp, TR, BR], // right leg
    [TLi, TLp, TRp, TRi], // top apron
    [BLp, BLi, BRi, BRp], // bottom apron
  ];
}
// which example member each right-frame part becomes
const MEMBER_OF = [0, 1, 2, 3];

// ---------------------------------------------------------------------------------------------------------------
// The top from above, and its cutaway.
// ---------------------------------------------------------------------------------------------------------------
const TV = { x0: 290, x1: 990, y0: 150, y1: 480 };
const BAND = 15;
const DENT = { x: 560, y: 300 };
const BLK = { x: 220, y: 210, w: 840, h: 210 };
const NF = 34;
const SIG = 62;
const DEPTH = 46;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: build in three steps
  const tableIn = c('tableIn');
  tl.tween(tableIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const explode = c('explode');
  tl.tween(explode, 1, { at: voice.on(0, 'glued') - 0.1, dur: 1.4, ease: ease.move });
  const j1 = c('j1');
  tl.tween(j1, 1, { at: voice.on(0, 'side') - 0.1, dur: 1.1, ease: ease.move });
  const j2 = c('j2');
  tl.tween(j2, 1, { at: voice.on(0, 'compartments') - 0.3, dur: 1.1, ease: ease.move });
  const j3 = c('j3');
  tl.tween(j3, 1, { at: voice.on(0, 'everything') - 0.2, dur: 1.0, ease: ease.move });
  const step = [0, 1, 2].map((i) => {
    const ch = c(`step${i}`);
    tl.tween(ch, 1, { at: voice.on(0, ['side', 'compartments', 'everything'][i]) - 0.1, dur: 0.5, ease: ease.pop });
    return ch;
  });

  // line 1: one frame, leaning
  const steps0ut = c('stepsOut');
  tl.tween(steps0ut, 1, { at: voice.at(1), dur: 0.5, ease: ease.move });
  const isolate = c('isolate');
  tl.tween(isolate, 1, { at: voice.at(1), dur: 1.0, ease: ease.move });
  const flatten = c('flatten');
  tl.tween(flatten, 1, { at: voice.on(1, 'four-piece') - 0.3, dur: 1.2, ease: ease.move });
  const ghost = c('ghost');
  tl.tween(ghost, 1, { at: voice.on(1, 'frame'), dur: 0.6, ease: ease.enter });
  const lean = c('lean');
  tl.tween(lean, 1, { at: voice.on(1, 'parallelogram') - 0.1, dur: 1.1, ease: ease.move });
  const joints = c('joints');
  tl.tween(joints, 1, { at: voice.on(1, 'Every'), dur: 0.5, ease: ease.pop });
  const sides = c('sides');
  tl.tween(sides, 1, { at: voice.on(1, 'every#2'), dur: 0.5, ease: ease.enter });
  const leansLbl = c('leansLbl');
  tl.tween(leansLbl, 1, { at: voice.on(1, 'leans'), dur: 0.5, ease: ease.enter });
  const eye = c('eye');
  tl.tween(eye, 1, { at: voice.on(1, 'see') - 0.2, dur: 0.5, ease: ease.enter });

  // line 2: diagonals
  tl.tween(joints, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(leansLbl, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(eye, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  const diags = c('diags');
  tl.tween(diags, 1, { at: voice.on(2, 'corner') - 0.1, dur: 1.2, ease: ease.draw });
  const neq = c('neq');
  tl.tween(neq, 1, { at: voice.on(2, 'differ'), dur: 0.4, ease: ease.pop });
  const nudgeClamp = c('nudgeClamp');
  tl.tween(nudgeClamp, 1, { at: voice.on(2, 'Nudge') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lean, 0, { at: voice.on(2, 'Nudge') + 0.3, dur: 1.3, ease: ease.move });
  const eq = c('eq');
  tl.tween(eq, 1, { at: voice.on(2, 'match') - 0.05, dur: 0.4, ease: ease.pop });

  // line 3: the trapezoid
  tl.tween(nudgeClamp, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(sides, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  const trap = c('trap');
  tl.tween(trap, 1, { at: voice.at(3), dur: 1.1, ease: ease.move });
  const tb = c('tb');
  tl.tween(tb, 1, { at: voice.on(3, 'opposite'), dur: 0.5, ease: ease.enter });
  const qm = c('qm');
  tl.tween(qm, 1, { at: voice.on(3, 'same'), dur: 0.4, ease: ease.pop });
  const square = c('square');
  tl.tween(square, 1, { at: voice.on(3, 'check'), dur: 0.7, ease: ease.move });
  const sqX = c('sqX');
  tl.tween(sqX, 1, { at: voice.on(3, 'square#2'), dur: 0.4, ease: ease.pop });

  // line 4: the top, a router chip
  const frameOut = c('frameOut');
  tl.tween(frameOut, 1, { at: voice.at(4), dur: 0.8, ease: ease.move });
  const topIn = c('topIn');
  tl.tween(topIn, 1, { at: voice.at(4) + 0.2, dur: 1.0, ease: ease.move });
  const edges = c('edges');
  tl.tween(edges, 1, { at: voice.on(4, 'edges'), dur: 0.5, ease: ease.enter });
  tl.tween(edges, 0, { at: voice.on(4, 'order'), dur: 0.6, ease: ease.move });
  const bitIn = c('bitIn');
  tl.tween(bitIn, 1, { at: voice.on(4, 'rounded') - 0.1, dur: 0.5, ease: ease.enter });
  const p4 = c('p4');
  tl.tween(p4, 1, { at: voice.on(4, 'router') - 0.2, dur: 2.1, ease: ease.linear });
  const chip4 = c('chip4');
  tl.tween(chip4, 1, { at: voice.on(4, 'chip') - 0.1, dur: 0.9, ease: ease.linear });
  const exitLbl = c('exitLbl');
  tl.tween(exitLbl, 1, { at: voice.on(4, 'chip'), dur: 0.4, ease: ease.enter });
  const endGrain = c('endGrain');
  tl.tween(endGrain, 1, { at: voice.on(4, 'end#2') - 0.1, dur: 0.6, ease: ease.enter });
  const worst = c('worst');
  tl.tween(worst, 1, { at: voice.on(4, 'splits'), dur: 0.4, ease: ease.enter });

  // line 5: sides first -> a torn corner
  const reset5 = c('reset5');
  tl.tween(reset5, 1, { at: voice.at(5), dur: 0.5, ease: ease.move });
  const p5a = c('p5a');
  tl.tween(p5a, 1, { at: voice.on(5, 'long'), dur: 0.75, ease: ease.linear });
  const p5b = c('p5b');
  tl.tween(p5b, 1, { at: voice.on(5, 'long') + 0.78, dur: 0.75, ease: ease.linear });
  const sidesLbl = c('sidesLbl');
  tl.tween(sidesLbl, 1, { at: voice.on(5, 'sides'), dur: 0.4, ease: ease.enter });
  const p5c = c('p5c');
  tl.tween(p5c, 1, { at: voice.on(5, 'very'), dur: voice.on(5, 'torn') - voice.on(5, 'very'), ease: ease.linear });
  const torn = c('torn');
  tl.tween(torn, 1, { at: voice.on(5, 'torn'), dur: 0.5, ease: ease.pop });
  const chip5 = c('chip5');
  tl.tween(chip5, 1, { at: voice.on(5, 'torn') - 0.15, dur: 0.9, ease: ease.linear });
  const sidesOut = c('sidesOut');
  tl.tween(sidesOut, 1, { at: voice.on(5, 'torn') - 0.35, dur: 0.3, ease: ease.move });
  const nothing = c('nothing');
  tl.tween(nothing, 1, { at: voice.on(5, 'nothing'), dur: 0.5, ease: ease.enter });

  // line 6: ends first, sides take the damage away
  const reset6 = c('reset6');
  tl.tween(reset6, 1, { at: voice.at(6), dur: 0.5, ease: ease.move });
  const p6a = c('p6a');
  tl.tween(p6a, 1, { at: voice.on(6, 'ends'), dur: 0.7, ease: ease.linear });
  const p6b = c('p6b');
  tl.tween(p6b, 1, { at: voice.on(6, 'ends') + 0.72, dur: 0.7, ease: ease.linear });
  const chip6a = c('chip6a');
  tl.tween(chip6a, 1, { at: voice.on(6, 'ends') + 0.6, dur: 0.9, ease: ease.linear });
  const chip6b = c('chip6b');
  tl.tween(chip6b, 1, { at: voice.on(6, 'ends') + 1.32, dur: 0.9, ease: ease.linear });
  const endsLbl = c('endsLbl');
  tl.tween(endsLbl, 1, { at: voice.on(6, 'ends'), dur: 0.4, ease: ease.enter });
  const p6c = c('p6c');
  tl.tween(p6c, 1, { at: voice.on(6, 'side#2') - 0.1, dur: voice.on(6, 'take') - voice.on(6, 'side#2') + 0.3, ease: ease.linear });
  const p6d = c('p6d');
  tl.tween(p6d, 1, { at: voice.on(6, 'take') + 0.25, dur: 1.0, ease: ease.linear });
  const removeLbl = c('removeLbl');
  tl.tween(removeLbl, 1, { at: voice.on(6, 'cut'), dur: 0.4, ease: ease.enter });
  const l6Out = c('l6Out');
  tl.tween(l6Out, 1, { at: voice.on(6, 'Same') - 0.35, dur: 0.3, ease: ease.move });
  const sameLbl = c('sameLbl');
  tl.tween(sameLbl, 1, { at: voice.on(6, 'Same'), dur: 0.5, ease: ease.enter });

  // line 7: the dent, a cutaway, steam
  const reset7 = c('reset7');
  tl.tween(reset7, 1, { at: voice.at(7), dur: 0.6, ease: ease.move });
  const dent = c('dent');
  tl.tween(dent, 1, { at: voice.on(7, 'dents') - 0.1, dur: 0.5, ease: ease.pop });
  const zoom = c('zoom');
  tl.tween(zoom, 1, { at: voice.on(7, 'dent') - 0.5, dur: 1.3, ease: ease.move });
  const crushLbl = c('crushLbl');
  tl.tween(crushLbl, 1, { at: voice.on(7, 'crushed'), dur: 0.5, ease: ease.enter });
  const rag = c('rag');
  tl.tween(rag, 1, { at: voice.on(7, 'damp') - 0.2, dur: 0.6, ease: ease.move });
  const iron = c('iron');
  tl.tween(iron, 1, { at: voice.on(7, 'hot') - 0.2, dur: 0.7, ease: ease.move });
  const steam = c('steam');
  tl.tween(steam, 1, { at: voice.on(7, 'steam') - 0.2, dur: 2.4, ease: ease.linear });
  const crush = c('crush', 1);
  tl.tween(crush, 0, { at: voice.on(7, 'swells'), dur: 1.6, ease: ease.move });
  const swellLbl = c('swellLbl');
  tl.tween(swellLbl, 1, { at: voice.on(7, 'swells'), dur: 0.5, ease: ease.enter });

  // line 8: then sand; or sand first
  const ironOut = c('ironOut');
  tl.tween(ironOut, 1, { at: voice.at(8) - 0.4, dur: 0.7, ease: ease.move });
  const sander = c('sander');
  tl.tween(sander, 1, { at: voice.on(8, 'final') - 0.2, dur: 0.5, ease: ease.enter });
  const skim = c('skim');
  tl.tween(skim, 1, { at: voice.on(8, 'sanding'), dur: 2.6, ease: ease.linear });
  const grit = c('grit');
  tl.tween(grit, 1, { at: voice.on(8, 'two') - 0.05, dur: 0.5, ease: ease.enter });
  const split = c('split');
  tl.tween(split, 1, { at: voice.on(8, 'Sand') - 0.1, dur: 1.0, ease: ease.move });
  const level = c('level');
  tl.tween(level, 1, { at: voice.on(8, 'levelling'), dur: 2.2, ease: ease.move });

  // line 9: buttons
  const cutIn = c('cutIn');
  tl.tween(cutIn, 1, { at: voice.at(9), dur: 0.9, ease: ease.move });
  const block = c('block');
  tl.tween(block, 1, { at: voice.on(9, 'buttons') - 0.1, dur: 0.6, ease: ease.pop });
  const btnLbl = c('btnLbl');
  tl.tween(btnLbl, 1, { at: voice.on(9, 'rabbeted'), dur: 0.4, ease: ease.enter });
  const saw = c('saw');
  tl.tween(saw, 1, { at: voice.on(9, 'table') - 0.2, dur: 1.0, ease: ease.move });
  const place = c('place');
  tl.tween(place, 1, { at: voice.on(9, 'tongues') - 0.3, dur: 1.1, ease: ease.move });
  const mmLbl = c('mmLbl');
  tl.tween(mmLbl, 1, { at: voice.on(9, 'ten'), dur: 0.4, ease: ease.enter });
  const screw = c('screw');
  tl.tween(screw, 1, { at: voice.on(9, 'Screwed') - 0.1, dur: 0.7, ease: ease.move });
  const hooked = c('hooked');
  tl.tween(hooked, 1, { at: voice.on(9, 'hooked'), dur: 0.4, ease: ease.enter });

  // line 10: seasons
  const season = c('season');
  tl.tween(season, 1, { at: voice.on(10, 'wide') - 0.2, dur: voice.at(12) - voice.on(10, 'wide'), ease: ease.linear });
  const seasonAmp = c('seasonAmp');
  tl.tween(seasonAmp, 1, { at: voice.on(10, 'wide') - 0.2, dur: 0.8, ease: ease.move });
  const seasonLbl = c('seasonLbl');
  tl.tween(seasonLbl, 1, { at: voice.on(10, 'changes'), dur: 0.5, ease: ease.enter });
  const rigid = c('rigid');
  tl.tween(rigid, 1, { at: voice.on(10, 'Screw') - 0.1, dur: 0.6, ease: ease.move });
  const crack = c('crack');
  tl.tween(crack, 1, { at: voice.on(10, 'crack'), dur: 0.5, ease: ease.draw });
  tl.tween(rigid, 0, { at: voice.on(10, 'button') - 0.2, dur: 0.6, ease: ease.move });
  const slideLbl = c('slideLbl');
  tl.tween(slideLbl, 1, { at: voice.on(10, 'holds'), dur: 0.5, ease: ease.enter });

  // line 11: one fixed point, seen from below
  const under = c('under');
  tl.tween(under, 1, { at: voice.at(11) - 0.2, dur: 1.0, ease: ease.move });
  const fixed = c('fixed');
  tl.tween(fixed, 1, { at: voice.on(11, 'centre') - 0.1, dur: 0.5, ease: ease.pop });
  const rest = c('rest');
  tl.tween(rest, 1, { at: voice.on(11, 'let'), dur: 0.5, ease: ease.enter });
  const flat = c('flat');
  tl.tween(flat, 1, { at: voice.on(11, 'keep') - 0.1, dur: 0.6, ease: ease.draw });

  // line 12: the finished table and the four ideas
  const final = c('final');
  tl.tween(final, 1, { at: voice.at(12) - 0.2, dur: 1.2, ease: ease.move });
  const badges = [0, 1, 2, 3].map((i) => {
    const ch = c(`badge${i}`);
    tl.tween(ch, 1, { at: voice.on(12, ['Marked', 'glued', 'mortised', 'proved'][i]) - 0.05, dur: 0.5, ease: ease.pop });
    return ch;
  });
  const motto = c('motto');
  tl.tween(motto, 1, { at: voice.on(12, 'decide') - 0.1, dur: 0.7, ease: ease.enter });

  return {
    tl,
    ch: {
      life, tableIn, explode, j1, j2, j3, steps0ut, isolate, flatten, ghost, lean, joints, sides, leansLbl, eye, diags, neq,
      nudgeClamp, eq, trap, tb, qm, square, sqX, frameOut, topIn, edges, p4, chip4, exitLbl, endGrain, worst, reset5, p5a,
      p5b, sidesLbl, p5c, torn, nothing, reset6, p6a, p6b, endsLbl, p6c, p6d, removeLbl, sameLbl, chip5, sidesOut, chip6a,
      chip6b, l6Out, bitIn, reset7, dent, zoom,
      crushLbl, rag, iron, steam, crush, swellLbl, ironOut, sander, skim, grit, split, level, cutIn, block, btnLbl, saw,
      place, mmLbl, screw, hooked, season, seasonAmp, seasonLbl, rigid, crack, slideLbl, under, fixed, rest, flat, final,
      motto,
    },
    step,
    badges,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// Pieces.
// ---------------------------------------------------------------------------------------------------------------
const poly = (pts: Pt[]) => pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('') + 'Z';

function Member({ q, vertical }: { q: Pt[]; vertical: boolean }) {
  // q: (v0,u0) (v1,u0) (v1,u1) (v0,u1); grain runs along the member
  const g = [0.3, 0.65].map((f) =>
    vertical ? [lerpPt(q[0], q[3], f), lerpPt(q[1], q[2], f)] : [lerpPt(q[0], q[1], f), lerpPt(q[3], q[2], f)],
  );
  return (
    <g>
      <path d={poly(q)} fill={`url(#${ID}-${vertical ? 'memV' : 'memH'})`} stroke={RIM} strokeWidth={2.2} strokeLinejoin="round" />
      {g.map(([a, b], i) => (
        <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={GRAIN} strokeWidth={1.5} opacity={0.6} />
      ))}
    </g>
  );
}

function tableBoxes(P: Project, explode: number, j1: number, j2: number, j3: number, only?: (i: number) => boolean) {
  const list = PARTS.map((p, i) => {
    const k = p.g === 'all' ? explode * (1 - j3) : explode * (1 - j2);
    const ki = explode * (1 - j1);
    const off = [p.ex[0] * k + (p.inner ? p.inner[0] * ki : 0), p.ex[1] * k + (p.inner ? p.inner[1] * ki : 0), p.ex[2] * k + (p.inner ? p.inner[2] * ki : 0)];
    const b: Box = { ...p.b, x: p.b.x + off[0], y: p.b.y + off[1], z: p.b.z + off[2] };
    return { b, i };
  });
  return list
    .filter(({ i }) => (only ? only(i) : true))
    .sort((a, b) => depthKey(a.b) - depthKey(b.b))
    .map(({ b, i }) => <BoxShape key={i} id={ID} b={b} P={P} />);
}

function Bit({ x, y, spin, o = 1 }: { x: number; y: number; spin: number; o?: number }) {
  if (o <= 0.01) return null;
  const a = spin * Math.PI * 2;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={30} fill="#3b444b" opacity={0.5} />
      <circle cx={x} cy={y} r={20} fill={`url(#${ID}-steel)`} stroke="#2b3237" strokeWidth={2} />
      {[0, Math.PI].map((d, i) => (
        <line key={i} x1={x} y1={y} x2={x + Math.cos(a + d) * 18} y2={y + Math.sin(a + d) * 18} stroke="#2b3237" strokeWidth={4} />
      ))}
    </g>
  );
}

/** Where a bit is on an edge pass, and how far it has routed. Overshoots past the end so it exits. */
type Edge = 'top' | 'bottom' | 'left' | 'right';
const EDGE: Record<Edge, [Pt, Pt]> = {
  top: [
    [TV.x0, TV.y0],
    [TV.x1, TV.y0],
  ],
  bottom: [
    [TV.x0, TV.y1],
    [TV.x1, TV.y1],
  ],
  left: [
    [TV.x0, TV.y0],
    [TV.x0, TV.y1],
  ],
  right: [
    [TV.x1, TV.y0],
    [TV.x1, TV.y1],
  ],
};
function Routed({ e, p }: { e: Edge; p: number }) {
  if (p <= 0) return null;
  const u = clamp(p * 1.12);
  const [a, b] = EDGE[e];
  const end = lerpPt(a, b, u);
  if (e === 'top') return <rect x={a[0]} y={a[1]} width={end[0] - a[0]} height={BAND} fill={`url(#${ID}-roundH)`} />;
  if (e === 'bottom') return <rect x={a[0]} y={a[1] - BAND} width={end[0] - a[0]} height={BAND} fill={`url(#${ID}-roundHb)`} />;
  if (e === 'left') return <rect x={a[0]} y={a[1]} width={BAND} height={end[1] - a[1]} fill={`url(#${ID}-roundV)`} />;
  return <rect x={a[0] - BAND} y={a[1]} width={BAND} height={end[1] - a[1]} fill={`url(#${ID}-roundVr)`} />;
}
function bitAt(e: Edge, p: number): Pt {
  const [a, b] = EDGE[e];
  return lerpPt(a, b, p * 1.12 - 0.02);
}
function Tear({ x, y, sx, sy, o, big = 1 }: { x: number; y: number; sx: number; sy: number; o: number; big?: number }) {
  if (o <= 0.01) return null;
  const k = 1 + 0.4 * (big - 1);
  const pts: Pt[] = [
    [0, 0],
    [-40 * k, 0],
    [-30 * k, -8 * k],
    [-26 * k, -4 * k],
    [-16 * k, -18 * k],
    [-10 * k, -14 * k],
    [-6 * k, -30 * k],
    [0, -38 * k],
  ];
  return (
    <g transform={`translate(${x},${y}) scale(${sx},${sy})`} opacity={o}>
      <path d={poly(pts)} fill="#2a1606" />
      <path d={poly(pts)} fill="none" stroke={BAD_LIT} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
}
function Chips({ x, y, dx, dy, t }: { x: number; y: number; dx: number; dy: number; t: number }) {
  if (t <= 0 || t >= 1) return null;
  return (
    <g opacity={1 - t}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i - 2) * 0.35;
        const vx = dx * Math.cos(a) - dy * Math.sin(a);
        const vy = dx * Math.sin(a) + dy * Math.cos(a);
        const px = x + vx * t * (70 + i * 12);
        const py = y + vy * t * (70 + i * 12) + 30 * t * t;
        return <rect key={i} x={px - 8} y={py - 5} width={16} height={10} rx={2} fill="#e8c690" stroke={RIM} strokeWidth={1} transform={`rotate(${t * 400 + i * 60} ${px} ${py})`} />;
      })}
    </g>
  );
}

/** Fibres in a cutaway block. crush: how deep the dent still is (0..1); cut: how far the surface was sanded down, px. */
function Fibres({ x, y, w, h, crush, cut = 0, dentAt = 0.5 }: { x: number; y: number; w: number; h: number; crush: number; cut?: number; dentAt?: number }) {
  const cx = x + w * dentAt;
  const sig = SIG * (w / BLK.w);
  const dep = DEPTH * (w / BLK.w) * 1.4;
  const surf = (xx: number) => y + cut + dep * crush * Math.exp(-((xx - cx) ** 2) / (2 * sig * sig));
  let outline = `M${x},${y + h} L${x},${surf(x)}`;
  for (let i = 0; i <= 40; i++) {
    const xx = x + (w * i) / 40;
    outline += ` L${xx.toFixed(1)},${surf(xx).toFixed(1)}`;
  }
  outline += ` L${x + w},${y + h} Z`;
  const fw = w / NF;
  return (
    <g>
      <path d={outline} fill={`url(#${ID}-blk)`} stroke={RIM} strokeWidth={2.5} />
      {Array.from({ length: NF }, (_, i) => {
        const fx = x + fw * (i + 0.5);
        const top = surf(fx) + 3;
        const squash = (top - (y + cut)) / Math.max(1, dep);
        const mid = y + h * 0.45;
        let d = `M${fx.toFixed(1)},${(y + h - 3).toFixed(1)} L${fx.toFixed(1)},${mid.toFixed(1)}`;
        const n = 6;
        for (let k = 1; k <= n; k++) {
          const yy = lerp(mid, top, k / n);
          const xx = fx + (k % 2 ? 1 : -1) * squash * fw * 0.38 * (k < n ? 1 : 0);
          d += ` L${xx.toFixed(1)},${yy.toFixed(1)}`;
        }
        return <path key={i} d={d} fill="none" stroke={i % 2 ? '#a8783f' : '#c4955a'} strokeWidth={fw * 0.42} strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />;
      })}
    </g>
  );
}

function Badge({ i, x, y, o }: { i: number; x: number; y: number; o: number }) {
  if (o <= 0.01) return null;
  const words = ['marked', 'glued wide', 'one setting', 'square'];
  return (
    <g opacity={o} transform={`translate(${x},${y})`}>
      <circle r={34} fill="#1d1813" stroke="#5a4d41" strokeWidth={2.5} />
      {i === 0 && (
        <g>
          {[-15, 0, 15].map((dx) => (
            <rect key={dx} x={dx - 7} y={-22} width={14} height={44} fill="#d9b27c" stroke={RIM} strokeWidth={1} />
          ))}
          <path d="M0,-16 L18,15 L-18,15 Z" fill="none" stroke={MARK} strokeWidth={4} />
        </g>
      )}
      {i === 1 && (
        <g>
          <path d="M-24,8 L14,8 L24,-6 L-14,-6 Z" fill="#e6c48f" stroke={RIM} strokeWidth={1.5} />
          <rect x={-24} y={8} width={38} height={7} fill="#c99a62" stroke={RIM} strokeWidth={1.5} />
          {[-10, 3].map((dx) => (
            <line key={dx} x1={dx} y1={8} x2={dx + 10} y2={-6} stroke={RIM} strokeWidth={1} />
          ))}
        </g>
      )}
      {i === 2 && <Dial cx={0} cy={0} r={22} pointer={-210} lit={[1, 0.3, 0.3]} letters={0} />}
      {i === 3 && (
        <g>
          <rect x={-20} y={-20} width={40} height={40} fill="none" stroke="#d9b27c" strokeWidth={7} />
          <path d="M-8,0 L-2,7 L10,-8" fill="none" stroke={GOOD_LIT} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      <Label x={56} y={11} size={34} anchor="start">
        {words[i]}
      </Label>
    </g>
  );
}

// the button cutaway (lines 9 and 10), in stage pixels
const CT = { x0: 120, x1: 1160, y0: 200, h: 48 };
const AP = { x: 840, w: 46, y: 248, h: 210 };
const SL = { x: 840, d: 24, y: 272, h: 30 };
const BT = { x: 690, w: 168, y: 248, h: 52, tongueY: 278, rabbetX: 812 };

export function Render({ s }: { s: SceneState }) {
  const ch = scene.ch;
  const v = <T,>(c: ChannelRef<T>): T => s.get(c);
  const life = v(ch.life);
  const sway = Math.sin(life * Math.PI * 2 * 8);
  const spin = life * 600;

  // ---------------- the table (line 0 and line 12)
  const explode = v(ch.explode);
  const isolate = v(ch.isolate);
  const flatten = v(ch.flatten);
  const final = v(ch.final);
  const P0 = oblique(366, 540, 12);
  const P12 = oblique(190, 545, 12);
  const tableO = v(ch.tableIn) * (1 - smooth(isolate * 1.2));

  // ---------------- the example frame
  const lean = v(ch.lean);
  const trap = v(ch.trap);
  const corners = trap > 0 ? trapCorners(trap) : leanCorners(lean);
  const mem = members(corners).map((q) => q.map(toFrame));
  const frameO = (1 - v(ch.frameOut)) * (flatten > 0 ? 1 : 0);
  const C = corners.map(toFrame);

  // morph from the right side frame's outer faces to the flat frame
  const morph = flatten < 1 && flatten > 0;
  const rightFaces = RIGHT_FRAME.map((pi) => {
    const b = PARTS[pi].b;
    const xr = b.x + b.w;
    return [P0(xr, b.y, b.z), P0(xr, b.y + b.h, b.z), P0(xr, b.y + b.h, b.z + b.d), P0(xr, b.y, b.z + b.d)];
  });

  // ---------------- top view and its passes
  const topO = v(ch.topIn) * (1 - smooth(v(ch.zoom) * 1.4));
  const reset5 = v(ch.reset5);
  const reset6 = v(ch.reset6);
  const reset7 = v(ch.reset7);
  const p4 = v(ch.p4);
  const p5 = [v(ch.p5a), v(ch.p5b), v(ch.p5c)];
  const p6 = [v(ch.p6a), v(ch.p6b), v(ch.p6c), v(ch.p6d)];
  let bit: Pt | null = null;
  if (v(ch.bitIn) > 0 && p4 < 1 && reset5 <= 0) bit = bitAt('right', p4);
  if (reset5 > 0 && reset6 <= 0) {
    if (p5[0] > 0 && p5[0] < 1) bit = bitAt('top', p5[0]);
    else if (p5[1] > 0 && p5[1] < 1) bit = bitAt('bottom', p5[1]);
    else if (p5[2] > 0 && p5[2] < 1) bit = bitAt('right', p5[2]);
  }
  if (reset6 > 0) {
    if (p6[0] > 0 && p6[0] < 1) bit = bitAt('left', p6[0]);
    else if (p6[1] > 0 && p6[1] < 1) bit = bitAt('right', p6[1]);
    else if (p6[2] > 0 && p6[2] < 1) bit = bitAt('bottom', p6[2]);
    else if (p6[3] > 0 && p6[3] < 1) bit = bitAt('top', p6[3]);
  }
  const zoom = v(ch.zoom);
  const zk = 1 + zoom * 3;

  // ---------------- cutaway
  const crush = v(ch.crush);
  const split = v(ch.split);
  const level = v(ch.level);
  const skim = v(ch.skim);
  const cutO = smooth((zoom - 0.35) / 0.65) * (1 - v(ch.cutIn));
  const blkScale = lerp(1, 0.6, split);
  const blkCx = lerp(640, 930, split);
  const skimCut = 5 * smooth(skim);

  // ---------------- button cutaway
  const cutIn = v(ch.cutIn) * (1 - v(ch.under));
  const place = v(ch.place);
  const sawP = v(ch.saw);
  const seasonAmp = v(ch.seasonAmp) * (1 - v(ch.rigid));
  const shift = Math.sin(v(ch.season) * Math.PI * 2 * 5.5) * 16 * seasonAmp;

  // ---------------- underside
  const under = v(ch.under) * (1 - final);
  const grow = v(ch.rest) * (0.5 + 0.5 * Math.sin(v(ch.season) * Math.PI * 2 * 5.5 - Math.PI / 2)) * 22;

  return (
    <g>
      <Defs id={ID} />
      <defs>
        <linearGradient id={`${ID}-memV`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ead0a2" />
          <stop offset="0.45" stopColor="#d9b27c" />
          <stop offset="1" stopColor="#b88c55" />
        </linearGradient>
        <linearGradient id={`${ID}-memH`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ead0a2" />
          <stop offset="0.45" stopColor="#d9b27c" />
          <stop offset="1" stopColor="#b88c55" />
        </linearGradient>
        <linearGradient id={`${ID}-topv`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9cb98" />
          <stop offset="1" stopColor="#d3a96f" />
        </linearGradient>
        <linearGradient id={`${ID}-roundH`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a87b47" />
          <stop offset="0.5" stopColor="#f6e2bb" />
          <stop offset="1" stopColor="#e2bf88" />
        </linearGradient>
        <linearGradient id={`${ID}-roundHb`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#a87b47" />
          <stop offset="0.5" stopColor="#f6e2bb" />
          <stop offset="1" stopColor="#e2bf88" />
        </linearGradient>
        <linearGradient id={`${ID}-roundV`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a87b47" />
          <stop offset="0.5" stopColor="#f6e2bb" />
          <stop offset="1" stopColor="#e2bf88" />
        </linearGradient>
        <linearGradient id={`${ID}-roundVr`} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#a87b47" />
          <stop offset="0.5" stopColor="#f6e2bb" />
          <stop offset="1" stopColor="#e2bf88" />
        </linearGradient>
        <linearGradient id={`${ID}-blk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e6c48f" />
          <stop offset="1" stopColor="#c99a62" />
        </linearGradient>
      </defs>
      <Spot id={ID} cx={640 + sway * 50} cy={320} />

      {/* ---------------- line 0: the table in three steps ---------------- */}
      {tableO > 0.01 && (
        <g opacity={tableO}>{tableBoxes(P0, explode, v(ch.j1), v(ch.j2), v(ch.j3), (i) => !(flatten > 0 && RIGHT_FRAME.includes(i)))}</g>
      )}
      {/* the right side frame stays while the rest goes, then lies flat in front of us */}
      {isolate > 0 && flatten <= 0 && v(ch.tableIn) > 0 && (
        <g>{tableBoxes(P0, 0, 1, 1, 1, (i) => RIGHT_FRAME.includes(i))}</g>
      )}
      {morph &&
        RIGHT_FRAME.map((pi, k) => {
          const target = members(leanCorners(0)).map((q) => q.map(toFrame))[MEMBER_OF[k]];
          const q = rightFaces[k].map((p, j) => lerpPt(p, target[j], smooth(flatten)));
          return <Member key={pi} q={q} vertical={k < 2} />;
        })}
      {[0, 1, 2].map((i) => {
        const o = s.get(scene.step[i]) * (1 - v(ch.steps0ut));
        const words = ['side frames', 'compartments', 'everything'];
        return (
          <g key={i} opacity={o}>
            <text x={930} y={190 + i * 110} textAnchor="end" fontFamily={FONT} fontSize={80} fontWeight={800} fill={MARK_LIT} stroke="#0b0907" strokeOpacity={0.5} strokeWidth={5} paintOrder="stroke">
              {i + 1}
            </text>
            <Label x={952} y={176 + i * 110} size={36} anchor="start">
              {words[i]}
            </Label>
          </g>
        );
      })}

      {/* ---------------- lines 1 to 3: the example frame ---------------- */}
      {frameO > 0.01 && !morph && (
        <g opacity={frameO} transform={`translate(${FX},${FY}) scale(${1 - 0.3 * v(ch.frameOut)}) translate(${-FX},${-FY})`}>
          {/* a true square behind, dotted */}
          <path d={poly(leanCorners(0).map(toFrame))} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="4 9" strokeLinecap="round" opacity={v(ch.ghost) * (1 - trap)} />
          {/* the clamp across the long diagonal */}
          {v(ch.nudgeClamp) > 0.01 && (
            <g opacity={v(ch.nudgeClamp)}>
              <line x1={C[0][0] - 30} y1={C[0][1] + 30} x2={C[2][0] + 30} y2={C[2][1] - 30} stroke={`url(#${ID}-steel)`} strokeWidth={14} strokeLinecap="round" />
              <line x1={C[0][0] - 30} y1={C[0][1] + 30} x2={C[2][0] + 30} y2={C[2][1] - 30} stroke="#9aa3aa" strokeWidth={12} strokeLinecap="round" />
              <circle cx={C[0][0] - 12} cy={C[0][1] + 12} r={16} fill="#5f676d" />
              <circle cx={C[2][0] + 12} cy={C[2][1] - 12} r={16} fill="#5f676d" />
            </g>
          )}
          {mem.map((q, k) => (
            <Member key={k} q={q} vertical={k < 2} />
          ))}
          {/* diagonals */}
          {v(ch.diags) > 0.01 && (
            <g>
              {[
                [0, 2, SET_B],
                [1, 3, MARK_LIT],
              ].map(([a, b, col]) => {
                const pa = C[a as number];
                const pb = C[b as number];
                const e = lerpPt(pa, pb, v(ch.diags));
                return <line key={String(a)} x1={pa[0]} y1={pa[1]} x2={e[0]} y2={e[1]} stroke={col as string} strokeWidth={6} strokeLinecap="round" strokeDasharray="14 7" />;
              })}
            </g>
          )}
          {/* joints tight */}
          {[
            [MEM / 2, MEM / 2],
            [18 - MEM / 2, MEM / 2],
            [18 - MEM / 2, 18 - MEM / 2],
            [MEM / 2, 18 - MEM / 2],
          ].map(([u, vv], i) => {
            const p = toFrame([u + (lean * vv) / 18, vv]);
            return <Tick key={i} x={p[0]} y={p[1]} s={0.9} opacity={v(ch.joints)} />;
          })}
        </g>
      )}
      {frameO > 0.01 && !morph && (() => {
        const o = frameO;
        const longD = diag(corners, 0, 2);
        const shortD = diag(corners, 1, 3);
        const mid = lerpPt(C[0], C[2], 0.5);
        const dO = smooth((v(ch.diags) - 0.6) / 0.4) * o;
        const same = Math.abs(longD - shortD) < 0.05;
        const eqO = trap > 0 ? 1 - v(ch.qm) : v(ch.eq);
        const sidesO = v(ch.sides) * o;
        return (
          <g>
            {/* 18 in on each side */}
            <Label x={(C[0][0] + C[3][0]) / 2 - 36} y={FY + 10} size={30} anchor="end" opacity={sidesO}>
              18 in
            </Label>
            <Label x={(C[1][0] + C[2][0]) / 2 + 36} y={FY + 10} size={30} anchor="start" opacity={sidesO}>
              18 in
            </Label>
            <Label x={(C[2][0] + C[3][0]) / 2} y={C[3][1] - 22} size={30} opacity={sidesO}>
              18 in
            </Label>
            <Label x={(C[0][0] + C[1][0]) / 2} y={C[0][1] + 42} size={30} opacity={sidesO}>
              18 in
            </Label>
            <Label x={1200} y={92} size={26} anchor="end" color={DIM} weight={600} opacity={smooth(v(ch.ghost)) * o}>
              an example
            </Label>
            {/* how far it leans */}
            {v(ch.leansLbl) > 0.01 && (
              <g opacity={v(ch.leansLbl) * o}>
                <line x1={toFrame([18, 18])[0]} y1={C[2][1] - 18} x2={C[2][0]} y2={C[2][1] - 18} stroke={BAD_LIT} strokeWidth={4} />
                <line x1={toFrame([18, 18])[0]} y1={C[2][1] - 28} x2={toFrame([18, 18])[0]} y2={C[2][1] - 8} stroke={BAD_LIT} strokeWidth={3} />
                <line x1={C[2][0]} y1={C[2][1] - 28} x2={C[2][0]} y2={C[2][1] - 8} stroke={BAD_LIT} strokeWidth={3} />
                <Label x={C[2][0] + 20} y={C[2][1] - 10} size={32} anchor="start" color={BAD_LIT}>
                  leans 1 in
                </Label>
              </g>
            )}
            {v(ch.eye) > 0.01 && (
              <g opacity={v(ch.eye) * o} transform="translate(1000,300)">
                <path d="M-46,0 Q0,-36 46,0 Q0,36 -46,0 Z" fill="none" stroke={INK} strokeWidth={4} />
                <circle r={13} fill={INK} />
                <circle r={6} fill="#0b0907" />
                <Label x={0} y={72} size={30}>
                  hard to see by eye
                </Label>
              </g>
            )}
            {/* readouts at the ends of the diagonals */}
            {dO > 0.01 && (
              <g opacity={dO}>
                <Label x={C[2][0] + 22} y={C[2][1] - 18} size={38} anchor="start" color={SET_B}>
                  {`${longD.toFixed(1)} in`}
                </Label>
                <Label x={C[3][0] - 22} y={C[3][1] - 18} size={38} anchor="end" color={MARK_LIT}>
                  {`${shortD.toFixed(1)} in`}
                </Label>
                {/* the sign where they cross */}
                <circle cx={mid[0]} cy={mid[1]} r={34} fill="#14100c" stroke={same && v(ch.eq) > 0.5 && v(ch.qm) < 0.5 ? GOOD_LIT : v(ch.qm) > 0.5 ? BAD_LIT : v(ch.neq) > 0.01 ? BAD_LIT : DIM} strokeWidth={4} opacity={Math.max(v(ch.neq), v(ch.eq), v(ch.qm))} />
                <Label x={mid[0]} y={mid[1] + 16} size={46} color={BAD_LIT} opacity={v(ch.neq) * (1 - v(ch.eq))}>
                  ≠
                </Label>
                <Label x={mid[0]} y={mid[1] + 16} size={46} color={GOOD_LIT} opacity={eqO}>
                  =
                </Label>
                <Label x={mid[0]} y={mid[1] + 16} size={46} color={BAD_LIT} opacity={v(ch.qm)}>
                  ?
                </Label>
              </g>
            )}
            {/* trapezoid: top and bottom are not the same */}
            {v(ch.tb) > 0.01 && (
              <g opacity={v(ch.tb) * o}>
                <Label x={(C[2][0] + C[3][0]) / 2} y={C[3][1] - 22} size={34} color={BAD_LIT}>
                  {`${diag(corners, 3, 2).toFixed(0)} in`}
                </Label>
                <Label x={(C[0][0] + C[1][0]) / 2 + 120} y={C[0][1] + 44} size={34} color={BAD_LIT}>
                  {`${diag(corners, 0, 1).toFixed(0)} in`}
                </Label>
              </g>
            )}
            {/* the carpenter's square at the bottom-left corner, outside */}
            {v(ch.square) > 0.01 && (() => {
              const bl = C[0];
              const drop = (1 - v(ch.square)) * -120;
              const tlLeg = C[3];
              return (
                <g opacity={smooth(v(ch.square) * 1.5) * o} transform={`translate(0,${drop})`}>
                  {/* the gap between the square and the leaning leg */}
                  <path d={`M${bl[0]},${bl[1]} L${bl[0]},${bl[1] - 260} L${lerp(bl[0], tlLeg[0], 260 / (bl[1] - tlLeg[1]))},${bl[1] - 260} Z`} fill={BAD_LIT} opacity={0.35 * v(ch.sqX)} />
                  <path d={`M${bl[0] - 20},${bl[1] + 20} L${bl[0] - 20},${bl[1] - 270} L${bl[0]},${bl[1] - 270} L${bl[0]},${bl[1]} L${bl[0] + 200},${bl[1]} L${bl[0] + 200},${bl[1] + 20} Z`} fill={`url(#${ID}-steelV)`} stroke="#3b4146" strokeWidth={2} />
                  {Array.from({ length: 9 }, (_, i) => (
                    <line key={i} x1={bl[0] - 20} y1={bl[1] - 30 - i * 28} x2={bl[0] - 10} y2={bl[1] - 30 - i * 28} stroke="#2b3237" strokeWidth={2} />
                  ))}
                  <Cross x={bl[0] - 70} y={bl[1] - 170} s={1.3} opacity={v(ch.sqX)} />
                </g>
              );
            })()}
            <Label x={1000} y={300} size={34} opacity={v(ch.square) * o}>
              square each corner
            </Label>
          </g>
        );
      })()}

      {/* ---------------- lines 4 to 6: the top, routed ---------------- */}
      {topO > 0.01 && (
        <g opacity={topO} transform={`translate(${DENT.x},${DENT.y}) scale(${(0.9 + 0.1 * smooth(v(ch.topIn))) * zk}) translate(${-DENT.x},${-DENT.y})`}>
          <rect x={TV.x0} y={TV.y0} width={TV.x1 - TV.x0} height={TV.y1 - TV.y0} fill={`url(#${ID}-topv)`} stroke={RIM} strokeWidth={3} />
          {/* long grain, and the seams of the four boards */}
          {Array.from({ length: 14 }, (_, i) => {
            const y = TV.y0 + 14 + i * 22.5;
            const w = (hash(i + 3) - 0.5) * 8;
            return <path key={i} d={`M${TV.x0 + 4},${y} Q${(TV.x0 + TV.x1) / 2},${y + w} ${TV.x1 - 4},${y}`} fill="none" stroke={GRAIN} strokeWidth={i % 4 === 0 ? 2 : 1.2} opacity={0.5} />;
          })}
          {[1, 2, 3].map((k) => (
            <line key={k} x1={TV.x0} y1={TV.y0 + ((TV.y1 - TV.y0) * k) / 4} x2={TV.x1} y2={TV.y0 + ((TV.y1 - TV.y0) * k) / 4} stroke={RIM} strokeWidth={1} opacity={0.45} />
          ))}
          {/* end grain, marked at the ends */}
          {v(ch.endGrain) > 0.01 &&
            [TV.x0, TV.x1].map((x, j) =>
              Array.from({ length: 15 }, (_, i) => (
                <line key={`${j}-${i}`} x1={x + (j ? -2 : 2)} y1={TV.y0 + 12 + i * 21.5} x2={x + (j ? -16 : 16)} y2={TV.y0 + 12 + i * 21.5} stroke="#7a5228" strokeWidth={3} opacity={v(ch.endGrain) * (1 - reset7)} />
              )),
            )}
          {/* all four edges, to be rounded over */}
          {v(ch.edges) > 0.01 && <rect x={TV.x0} y={TV.y0} width={TV.x1 - TV.x0} height={TV.y1 - TV.y0} fill="none" stroke="#ffe7b8" strokeWidth={8} opacity={0.7 * v(ch.edges)} />}
          {/* line 4 */}
          {reset5 < 1 && (
            <g opacity={1 - reset5}>
              <Routed e="right" p={p4} />
              <Tear x={TV.x1} y={TV.y1} sx={1} sy={1} o={smooth(v(ch.chip4) * 3)} big={1.5} />
            </g>
          )}
          {/* line 5 */}
          {reset5 > 0 && reset6 < 1 && (
            <g opacity={1 - reset6}>
              <Routed e="top" p={p5[0]} />
              <Routed e="bottom" p={p5[1]} />
              <Routed e="right" p={p5[2]} />
              <Tear x={TV.x1} y={TV.y1} sx={1} sy={1} o={v(ch.torn)} big={1.8} />
            </g>
          )}
          {/* line 6 */}
          {reset6 > 0 && (
            <g opacity={1 - reset7}>
              <Routed e="left" p={p6[0]} />
              <Routed e="right" p={p6[1]} />
              <Routed e="bottom" p={p6[2]} />
              <Routed e="top" p={p6[3]} />
              <Tear x={TV.x0} y={TV.y1} sx={-1} sy={1} o={p6[0] >= 0.9 && p6[2] < 0.01 ? 1 : 0} />
              <Tear x={TV.x1} y={TV.y1} sx={1} sy={1} o={p6[1] >= 0.9 && p6[2] < 0.89 ? 1 : 0} />
            </g>
          )}
          {/* the dent */}
          {v(ch.dent) > 0.01 && (
            <g opacity={v(ch.dent)}>
              <ellipse cx={DENT.x} cy={DENT.y} rx={22} ry={12} fill="#6b4520" />
              <ellipse cx={DENT.x} cy={DENT.y} rx={34} ry={22} fill="none" stroke={BAD_LIT} strokeWidth={3.5 / zk} />
            </g>
          )}
          {bit && <Bit x={bit[0]} y={bit[1]} spin={spin} o={p4 > 0 || reset5 > 0 ? 1 : v(ch.bitIn)} />}
          {/* chips where the bit leaves */}
          {reset5 <= 0 && <Chips x={TV.x1} y={TV.y1} dx={0.4} dy={1} t={v(ch.chip4)} />}
          {reset5 > 0 && reset6 <= 0 && <Chips x={TV.x1} y={TV.y1} dx={0.4} dy={1} t={v(ch.chip5)} />}
          {reset6 > 0 && <Chips x={TV.x0} y={TV.y1} dx={-0.4} dy={1} t={v(ch.chip6a)} />}
          {reset6 > 0 && <Chips x={TV.x1} y={TV.y1} dx={0.4} dy={1} t={v(ch.chip6b)} />}
        </g>
      )}
      {/* words for the top */}
      {topO > 0.01 && (
        <g opacity={topO}>
          <Label x={640} y={100} size={34} opacity={v(ch.exitLbl) * (1 - reset5)}>
            router exit = chip
          </Label>
          <Label x={TV.x1 + 26} y={300} size={32} anchor="start" opacity={v(ch.endGrain) * (1 - reset5)}>
            end grain
          </Label>
          <Label x={TV.x1 + 26} y={342} size={30} anchor="start" color={BAD_LIT} opacity={v(ch.worst) * (1 - reset5)}>
            splits worst
          </Label>
          <Label x={640} y={92} size={34} opacity={v(ch.sidesLbl) * (1 - v(ch.sidesOut)) * (1 - reset6)}>
            sides first
          </Label>
          <Label x={640} y={92} size={34} color={BAD_LIT} opacity={v(ch.torn) * (1 - reset6)}>
            last pass: torn corner
          </Label>
          <Label x={640} y={132} size={30} color={DIM} weight={600} opacity={v(ch.nothing) * (1 - reset6)}>
            nothing left to cut it away
          </Label>
          <Label x={640} y={92} size={34} opacity={v(ch.endsLbl) * (1 - v(ch.l6Out)) * (1 - reset7)}>
            ends first
          </Label>
          <Label x={640} y={132} size={30} color={GOOD_LIT} opacity={v(ch.removeLbl) * (1 - v(ch.l6Out)) * (1 - reset7)}>
            sides remove the damage
          </Label>
          <Label x={640} y={100} size={36} color={GOOD_LIT} opacity={v(ch.sameLbl) * (1 - reset7)}>
            same cuts, opposite order
          </Label>
        </g>
      )}

      {/* ---------------- lines 7 and 8: the cutaway ---------------- */}
      {cutO > 0.01 && (
        <g opacity={cutO}>
          {/* sand first: the dented copy, lowered to the bottom of its dent */}
          {split > 0.01 && (() => {
            const k = 0.6;
            const x = 350 - (BLK.w * k) / 2;
            const y = 300 - (BLK.h * k) / 2 + 20;
            const w = BLK.w * k;
            const h = BLK.h * k;
            const dep = DEPTH * k * 1.4;
            const down = dep * level;
            return (
              <g opacity={smooth(split)}>
                {level > 0.01 && <rect x={x} y={y} width={w} height={down} fill={BAD_LIT} opacity={0.35} />}
                <Fibres x={x} y={y + down} w={w} h={h - down} crush={1 - level} />
                {level > 0.01 && level < 0.99 && <rect x={x + w * (0.2 + 0.6 * ((life * 300) % 1))} y={y + down - 34} width={120} height={30} rx={6} fill="#4b555d" stroke="#1d2226" strokeWidth={2} />}
              </g>
            );
          })()}
          <g transform={`translate(${blkCx},${320}) scale(${blkScale}) translate(-640,-315)`}>
            <Fibres x={BLK.x} y={BLK.y} w={BLK.w} h={BLK.h} crush={crush} cut={skimCut} />
            {/* rag and iron */}
            {v(ch.rag) > 0.01 && (
              <g opacity={smooth(v(ch.rag) * 1.5) * (1 - v(ch.ironOut))} transform={`translate(0,${(1 - v(ch.rag)) * -60})`}>
                <path d={`M500,${BLK.y - 2} Q640,${BLK.y + 30 * crush} 780,${BLK.y - 2} L780,${BLK.y - 22} Q640,${BLK.y + 8 * crush - 22} 500,${BLK.y - 22} Z`} fill="#7d93a8" stroke="#43566a" strokeWidth={2} />
              </g>
            )}
            {v(ch.iron) > 0.01 && (
              <g opacity={smooth(v(ch.iron) * 1.5) * (1 - v(ch.ironOut))} transform={`translate(0,${(1 - v(ch.iron)) * -90 - v(ch.ironOut) * 60})`}>
                <path d={`M520,${BLK.y - 22} L790,${BLK.y - 22} Q790,${BLK.y - 80} 720,${BLK.y - 110} L560,${BLK.y - 110} Q520,${BLK.y - 80} 520,${BLK.y - 22} Z`} fill="#c9cfd3" stroke="#5f676d" strokeWidth={3} />
                <rect x={520} y={BLK.y - 34} width={270} height={12} fill="#e98a5a" />
                <path d={`M590,${BLK.y - 110} Q600,${BLK.y - 150} 660,${BLK.y - 150} L720,${BLK.y - 150} Q740,${BLK.y - 150} 730,${BLK.y - 110}`} fill="none" stroke="#3b444b" strokeWidth={14} strokeLinecap="round" />
              </g>
            )}
            {v(ch.steam) > 0 && v(ch.steam) < 1 &&
              Array.from({ length: 10 }, (_, i) => {
                const t = (v(ch.steam) * 3 + i * 0.13) % 1;
                const x = i % 2 ? 500 - 10 - (i % 3) * 14 : 790 + 10 + (i % 3) * 14;
                return <circle key={i} cx={x + Math.sin(t * 7 + i) * 8} cy={BLK.y - 20 - t * 120} r={8 + t * 14} fill="#e8eef2" opacity={0.5 * (1 - t) * (1 - v(ch.ironOut))} />;
              })}
            {/* the sander's light skim */}
            {v(ch.sander) > 0.01 && split < 0.99 && (
              <g opacity={v(ch.sander) * (1 - smooth(split * 2))}>
                <rect x={300 + 380 * (0.5 + 0.5 * Math.sin(life * 220))} y={BLK.y + skimCut - 40} width={240} height={36} rx={8} fill="#4b555d" stroke="#1d2226" strokeWidth={2} />
                <rect x={300 + 380 * (0.5 + 0.5 * Math.sin(life * 220)) + 80} y={BLK.y + skimCut - 80} width={80} height={44} rx={14} fill="#2c3338" />
              </g>
            )}
          </g>
          <Label x={640} y={480} size={34} opacity={v(ch.crushLbl) * (1 - v(ch.swellLbl))}>
            crushed, not torn
          </Label>
          <Label x={640} y={480} size={34} color={GOOD_LIT} opacity={v(ch.swellLbl) * (1 - smooth(split * 3))}>
            fibres swell back
          </Label>
          <Label x={480} y={BLK.y - 6} size={30} anchor="end" opacity={v(ch.rag) * (1 - v(ch.ironOut)) * (1 - split)}>
            damp rag
          </Label>
          <Label x={810} y={BLK.y - 70} size={30} anchor="start" opacity={v(ch.iron) * (1 - v(ch.ironOut)) * (1 - split)}>
            hot iron
          </Label>
          <Label x={350} y={250} size={30} color={BAD_LIT} opacity={split}>
            sand first: lowered to the dent
          </Label>
          <Label x={930} y={250} size={30} color={GOOD_LIT} opacity={split}>
            steam first: light skim
          </Label>
        </g>
      )}
      <Label x={1200} y={74} size={28} anchor="end" color={DIM} weight={600} opacity={v(ch.grit) * (1 - v(ch.under))}>
        220 grit: this build’s choice
      </Label>

      {/* ---------------- lines 9 and 10: the button ---------------- */}
      {cutIn > 0.01 && (
        <g opacity={smooth(cutIn * 1.4)}>
          {/* the top, moving with the seasons */}
          <g transform={`translate(${shift},0)`}>
            <rect x={CT.x0} y={CT.y0} width={CT.x1 - CT.x0} height={CT.h} fill={`url(#${ID}-memH)`} stroke={RIM} strokeWidth={2.5} />
            {[0.3, 0.6].map((f) => (
              <line key={f} x1={CT.x0 + 4} y1={CT.y0 + CT.h * f} x2={CT.x1 - 4} y2={CT.y0 + CT.h * f} stroke={GRAIN} strokeWidth={1.5} opacity={0.6} />
            ))}
          </g>
          {/* the apron, in section, with its slot */}
          <rect x={AP.x} y={AP.y} width={AP.w} height={AP.h} fill={`url(#${ID}-end)`} stroke={RIM} strokeWidth={2.5} />
          <rect x={SL.x} y={SL.y} width={SL.d} height={SL.h} fill="#2b1a0b" />
          {/* the button: a block, then a rabbet sawn out of its end, then hooked into the slot */}
          {v(ch.block) > 0.01 && (() => {
            const home = { x: 330, y: 380 };
            const bx = lerp(home.x, BT.x, smooth(place)) + shift * smooth(place) * (1 - v(ch.rigid));
            const by = lerp(home.y, BT.y, smooth(place)) - Math.sin(Math.PI * place) * 40;
            const cut = smooth(sawP);
            const rab = BT.rabbetX - BT.x;
            const tongue = BT.tongueY - BT.y;
            const d = `M0,0 L${rab},0 L${rab},${tongue * cut} L${BT.w},${tongue * cut} L${BT.w},${BT.h} L0,${BT.h} Z`;
            return (
              <g opacity={smooth(v(ch.block) * 1.5) * (1 - v(ch.rigid))} transform={`translate(${bx},${by})`}>
                <path d={d} fill={`url(#${ID}-end)`} stroke={RIM} strokeWidth={2.5} />
                <line x1={6} y1={BT.h * 0.5} x2={rab - 6} y2={BT.h * 0.5} stroke={GRAIN} strokeWidth={1.5} opacity={0.6} />
                {v(ch.hooked) > 0.01 && <rect x={rab - 2} y={tongue - 2} width={BT.w - rab + 4} height={BT.h - tongue + 4} rx={4} fill="none" stroke={GOOD_LIT} strokeWidth={4} opacity={v(ch.hooked)} />}
                {/* screw up into the top */}
                {v(ch.screw) > 0.01 && (
                  <g>
                    <line x1={rab / 2} y1={BT.h + 6} x2={rab / 2} y2={BT.h + 6 - (BT.h + 40) * v(ch.screw)} stroke="#c9cfd3" strokeWidth={8} />
                    <rect x={rab / 2 - 14} y={BT.h} width={28} height={8} rx={3} fill="#9aa3aa" />
                  </g>
                )}
              </g>
            );
          })()}
          {/* the table-saw blade passing through the end of the block */}
          {sawP > 0.01 && sawP < 0.99 && (() => {
            const cx = 330 + BT.w - 23;
            const cy = 380 + 150 - 140 * sawP;
            const a = spin * 3;
            const teeth = Array.from({ length: 24 }, (_, i) => {
              const t = (i / 24) * Math.PI * 2 + a;
              const r = i % 2 ? 70 : 60;
              return `${i ? 'L' : 'M'}${(cx + Math.cos(t) * r).toFixed(1)},${(cy + Math.sin(t) * r).toFixed(1)}`;
            }).join('') + 'Z';
            return (
              <g>
                <path d={teeth} fill={`url(#${ID}-steel)`} stroke="#3b4146" strokeWidth={2} opacity={0.9} />
                <circle cx={cx} cy={cy} r={10} fill="#3b4146" />
              </g>
            );
          })()}
          {/* screwed down hard: no button, a fat screw, a crack */}
          {v(ch.rigid) > 0.01 && (
            <g opacity={v(ch.rigid)}>
              <rect x={BT.x + 40} y={BT.y} width={BT.w - 40} height={BT.h} fill={`url(#${ID}-end)`} stroke={RIM} strokeWidth={2.5} />
              <line x1={AP.x + AP.w + 10} y1={BT.y + 40} x2={BT.x + 60} y2={CT.y0 + 10} stroke="#c9cfd3" strokeWidth={12} strokeLinecap="round" />
              {v(ch.crack) > 0.01 && (
                <path
                  d={`M560,${CT.y0} L572,${CT.y0 + 12 * v(ch.crack)} L556,${CT.y0 + 24 * v(ch.crack)} L570,${CT.y0 + 36 * v(ch.crack)} L560,${CT.y0 + CT.h * v(ch.crack)}`}
                  fill="none"
                  stroke={BAD_LIT}
                  strokeWidth={6}
                  strokeLinejoin="round"
                />
              )}
            </g>
          )}
          {/* the season arrows at the top's end */}
          {v(ch.seasonLbl) > 0.01 && (
            <g opacity={v(ch.seasonLbl) * (1 - v(ch.rigid))}>
              <path d={`M${CT.x1 + shift + 10},${CT.y0 + CT.h / 2} l${shift > 0 ? 34 : -20},0`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
              <path d={`M${CT.x1 + shift + 10 + (shift > 0 ? 44 : -28)},${CT.y0 + CT.h / 2} l${shift > 0 ? -14 : 14},-10 l0,20 Z`} fill={INK} />
            </g>
          )}
          {/* the button slides */}
          {v(ch.slideLbl) > 0.01 && (
            <g opacity={v(ch.slideLbl) * (1 - v(ch.rigid))}>
              <path d={`M${BT.rabbetX + shift - 40},${SL.y + SL.h + 30} l80,0`} stroke={GOOD_LIT} strokeWidth={5} />
              <path d={`M${BT.rabbetX + shift + 48},${SL.y + SL.h + 30} l-14,-10 l0,20 Z`} fill={GOOD_LIT} />
              <path d={`M${BT.rabbetX + shift - 48},${SL.y + SL.h + 30} l14,-10 l0,20 Z`} fill={GOOD_LIT} />
            </g>
          )}
        </g>
      )}
      {cutIn > 0.01 && (
        <g opacity={cutIn}>
          <Label x={CT.x0 + 30} y={CT.y0 - 22} size={30} anchor="start" opacity={1 - v(ch.seasonLbl)}>
            the top
          </Label>
          <Label x={AP.x + AP.w + 24} y={AP.y + AP.h - 20} size={30} anchor="start">
            apron
          </Label>
          <Label x={330 + BT.w / 2} y={500 - 20} size={32} opacity={v(ch.btnLbl) * (1 - v(ch.mmLbl))}>
            button = rabbeted block
          </Label>
          <Label x={AP.x + AP.w + 18} y={SL.y + 22} size={28} anchor="start" opacity={v(ch.mmLbl) * (1 - v(ch.rigid))}>
            tongue in the 10 mm slot
          </Label>
          <Label x={BT.x - 20} y={BT.y + BT.h + 60} size={30} anchor="end" opacity={v(ch.screw) * (1 - v(ch.seasonLbl))}>
            screwed to the top
          </Label>
          <Label x={CT.x0 + 30} y={CT.y0 - 22} size={30} anchor="start" opacity={v(ch.seasonLbl) * (1 - v(ch.rigid))}>
            wider and narrower with the seasons
          </Label>
          <Label x={560} y={CT.y0 - 22} size={34} color={BAD_LIT} opacity={v(ch.rigid) * smooth(v(ch.crack) * 2)}>
            screwed hard: cracks
          </Label>
          <Label x={BT.x - 20} y={BT.y + BT.h + 60} size={30} anchor="end" color={GOOD_LIT} opacity={v(ch.slideLbl) * (1 - v(ch.rigid))}>
            button: held down, free to slide
          </Label>
        </g>
      )}

      {/* ---------------- line 11: underneath, fixed on the centre line ---------------- */}
      {under > 0.01 && (() => {
        const T = { x0: 300, x1: 980, y0: 150 - grow, y1: 450 + grow };
        const A = { x0: 360, x1: 920, y0: 190, y1: 410 };
        const bx = [440, 640, 840];
        return (
          <g opacity={smooth(under * 1.4)}>
            <rect x={T.x0} y={T.y0} width={T.x1 - T.x0} height={T.y1 - T.y0} fill={`url(#${ID}-topv)`} stroke={RIM} strokeWidth={3} />
            {Array.from({ length: 12 }, (_, i) => {
              const y = lerp(T.y0 + 14, T.y1 - 14, i / 11);
              return <line key={i} x1={T.x0 + 6} y1={y} x2={T.x1 - 6} y2={y} stroke={GRAIN} strokeWidth={1.2} opacity={0.45} />;
            })}
            {/* the frame underneath stays put */}
            <rect x={A.x0} y={A.y0} width={A.x1 - A.x0} height={A.y1 - A.y0} fill="none" stroke="#8a6a46" strokeWidth={22} />
            <rect x={A.x0} y={A.y0} width={A.x1 - A.x0} height={A.y1 - A.y0} fill="none" stroke={RIM} strokeWidth={2} />
            {/* buttons on the long aprons ride with the top */}
            {bx.map((x) =>
              [-1, 1].map((sg) => {
                const y0 = sg < 0 ? A.y0 : A.y1;
                const off = sg * (grow * 0.9);
                return (
                  <g key={`${x}${sg}`}>
                    <rect x={x - 22} y={y0 + (sg < 0 ? 12 : -40) + off} width={44} height={28} rx={3} fill={`url(#${ID}-end)`} stroke={RIM} strokeWidth={2} />
                    {v(ch.rest) > 0.01 && (
                      <g opacity={v(ch.rest)}>
                        <line x1={x + 34} y1={y0 + (sg < 0 ? 26 : -26) + off} x2={x + 34} y2={y0 + (sg < 0 ? 26 : -26) + off + sg * 26} stroke={GOOD_LIT} strokeWidth={4} />
                        <path d={`M${x + 34},${y0 + (sg < 0 ? 26 : -26) + off + sg * 34} l-8,${-sg * 11} l16,0 Z`} fill={GOOD_LIT} />
                      </g>
                    )}
                  </g>
                );
              }),
            )}
            {/* the only fixed fastenings: one screw in the middle of each short apron, both on the centre line of the top */}
            {v(ch.fixed) > 0.01 && (
              <g opacity={v(ch.fixed)}>
                <line x1={640 - 280 * v(ch.fixed)} x2={640 + 280 * v(ch.fixed)} y1={300} y2={300} stroke={BAD_LIT} strokeWidth={4} strokeDasharray="14 10" />
                {[A.x0, A.x1].map((x) => (
                  <g key={x} transform={`translate(${x} 300)`}>
                    <circle r={34 + 6 * Math.sin(life * 400)} fill={`url(#${ID}-glowR)`} />
                    <circle r={15} fill={`url(#${ID}-steel)`} stroke={BAD_LIT} strokeWidth={4} />
                    <path d="M-8 -5 L8 5" stroke="#2b3237" strokeWidth={4} strokeLinecap="round" />
                  </g>
                ))}
              </g>
            )}
            {/* stays flat: the top seen edge on */}
            {v(ch.flat) > 0.01 && (
              <g opacity={v(ch.flat)}>
                <rect x={T.x0} y={92} width={(T.x1 - T.x0) * v(ch.flat)} height={12} fill={`url(#${ID}-memH)`} stroke={GOOD_LIT} strokeWidth={3} />
              </g>
            )}
          </g>
        );
      })()}
      {under > 0.01 && (
        <g opacity={under}>
          <Label x={640} y={346} size={30} opacity={v(ch.fixed)}>
            fixed along the centre line
          </Label>
          <Label x={1000} y={300} size={30} anchor="start" color={GOOD_LIT} opacity={v(ch.rest)}>
            everything
          </Label>
          <Label x={1000} y={338} size={30} anchor="start" color={GOOD_LIT} opacity={v(ch.rest)}>
            else slides
          </Label>
          <Label x={300 - 20} y={108} size={30} anchor="end" color={GOOD_LIT} opacity={v(ch.flat)}>
            stays flat
          </Label>
        </g>
      )}

      {/* ---------------- line 12: the finished table ---------------- */}
      {final > 0.01 && (
        <g opacity={smooth(final * 1.3)} transform={`translate(0,${(1 - final) * 30})`}>
          {tableBoxes(P12, 0, 1, 1, 1)}
        </g>
      )}
      {[0, 1, 2, 3].map((i) => (
        <Badge key={i} i={i} x={720} y={190 + i * 92} o={s.get(scene.badges[i])} />
      ))}
      <Label x={640} y={78} size={44} weight={800} color={INK} opacity={v(ch.motto)}>
        decide the order before you start
      </Label>
    </g>
  );
}

export const vizScene = () => scene;

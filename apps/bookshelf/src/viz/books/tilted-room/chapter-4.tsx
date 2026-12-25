// The Tilted Room, chapter 4: after one unlabelled pass the tilted map scores nearly what the upright one does; then the limits.
import { interpolateRgb } from 'd3';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  DIM,
  FONT,
  I3,
  INK,
  Label,
  MAPC,
  Pin,
  RoomBall,
  RoomMap,
  STUD,
  ScoreBar,
  TEACH,
  TILT,
  Thread,
  clamp,
  lerp,
  qAxis,
  qMat,
  span,
  viewMat,
  mapPin,
} from './cast';
import type { P2 } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);

type Box = { cx: number; cy: number; w: number };

// lines 0–3 and 9: the two maps on the left, a column of score bars on the right
const UP: Box = { cx: 255, cy: 262, w: 420 };
const TL: Box = { cx: 715, cy: 262, w: 420 };
// line 10: the closing frame
const UP9: Box = { cx: 235, cy: 262, w: 380 };
const TL9: Box = { cx: 650, cy: 262, w: 380 };
const UPF: Box = { cx: 330, cy: 340, w: 480 };
const TLF: Box = { cx: 950, cy: 340, w: 480 };
const BASE = 470;
const PER = 3.0; // one fixed 0–100 scale: 100 sits at y 170
const BX = { up: 985, tl: 1085, pol: 1185 };
const TILTM = qMat(TILT);
const PALE = '#c9d4e2';
const UP0 = 43.26;
const TL0 = 28.88;
const TL1 = 46.69;
const UP1 = 48.18;
// one colour rule for the chapter: pale grey is before, teal is after, coral is the part that was lost
const tiltColor = interpolateRgb(PALE, TEACH);

// line 4: before and after training, two squares of the same size; the training parts hang off the first
const FR = { before: 590, after: 1050, y: 286, s: 190 };

// line 5: Table 10, the gain in tilted score for each of 16 models, longest first, in two columns of eight
const GAINS: [string, number, string][] = [
  ['V-JEPA 2.1-L', 17.25, '+17.25'],
  ['VGGT-Omega 416', 17.0, '+17.00'],
  ['V-JEPA 2.1-B', 14.02, '+14.02'],
  ['I-JEPA-H/14', 13.23, '+13.23'],
  ['DINOv2-B', 10.97, '+10.97'],
  ['SAM 3.1', 9.32, '+9.32'],
  ['MAE-L', 8.02, '+8.02'],
  ['DINOv3-B', 7.76, '+7.76'],
  ['DINOv2-L', 7.53, '+7.53'],
  ['iBOT-B', 7.22, '+7.22'],
  ['ResNeXt-101', 6.54, '+6.54'],
  ['MAE-B', 6.2, '+6.20'],
  ['DA3-Base', 4.62, '+4.62'],
  ['DINO-B', 4.46, '+4.46'],
  ['DINOv3-L', 3.99, '+3.99'],
  ['DA3-Large 1.1', -1.58, '−1.58'],
];
const LIST = { zero: [250, 860], y0: 196, row: 40, per: 16, barH: 18 };
const rowAt = (i: number) => ({ zero: LIST.zero[i < 8 ? 0 : 1], y: LIST.y0 + (i % 8) * LIST.row });

// line 6: Depth Anything 3 Large (DA3-Large 1.1), Table 10: before → after, on one 0–100 axis
const DA3 = [
  { name: 'rotated score', a: 17.55, b: 15.96, sa: '17.6', sb: '16.0', down: '−1.6', word: 'rotated score' },
  { name: 'upright score', a: 31.73, b: 21.4, sa: '31.7', sb: '21.4', down: '−10.3', word: 'upright score' },
  { name: 'depth accuracy', a: 44.48, b: 26.95, sa: '44.5', sb: '27.0', down: '−17.5', word: 'depth accuracy' },
];
const CH = { x0: 520, per: 6.4, rows: [206, 322, 438], axisY: 494 };

// line 7: one room from above (metres, y toward the window wall), and two strips as wide as the stage of what the
// camera sees, all the way round: before (from the middle of the room) above, after below
const ROOM = { cx: 560, cy: 140, half: 90, m: 2 }; // the room is 4 m across, drawn 180 px
const STRIP = { cx: 640, w: 1200, h: 50, before: 270, after: 362 };
const WIN_A: P2 = [-0.6, 2];
const WIN_B: P2 = [0.6, 2];
const DOOR_A: P2 = [2, -0.55];
const DOOR_B: P2 = [2, 0.35];
const PLANT: P2 = [0.15, 0.7];
const PLANT_R = 0.2;
const CORNER: P2 = [1.55, -1.55];
const CORNERS: P2[] = [
  [-2, 2],
  [2, 2],
  [2, -2],
  [-2, -2],
];
const roomXY = (p: P2): P2 => [ROOM.cx + (p[0] / ROOM.m) * ROOM.half, ROOM.cy - (p[1] / ROOM.m) * ROOM.half];
const angOf = (cam: P2, p: P2) => (Math.atan2(p[1] - cam[1], p[0] - cam[0]) * 180) / Math.PI;
/** A direction's place on the strip: the window wall straight ahead in the middle, right of it to the right. */
const stripX = (deg: number) => {
  let d = deg - 90;
  while (d > 180) d -= 360;
  while (d <= -180) d += 360;
  return STRIP.cx - (d / 360) * STRIP.w;
};

// line 8: the street-scene test on another model (DINOv3-L, DensePASS), before and after ten indoor passes
const ST = { base: 470, per: 3.0, xs: [790, 940, 1090], axis: 720 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const phase = tl.channel('phase', 0);
  tl.tween(phase, D / 4.2, { at: 0, dur: D, ease: ease.linear });

  // the two maps
  const mapsO = tl.channel('mapsO', 0);
  tl.tween(mapsO, 1, { at: 0, dur: 0.8, ease: ease.enter });
  const up = tl.channel<Box>('up', UP);
  const tlm = tl.channel<Box>('tlm', TL);
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: 0.3, dur: 0.6, ease: ease.enter });

  // line 0: the two bars stand at chapter one's 43 and 29 from the first frame, pale (before); on "29" both start
  // to rise and turn teal (after), and the tilted one prints its 47 as "47" is said
  const barsO = tl.channel('barsO', 0);
  tl.tween(barsO, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const upV = tl.channel('upV', UP0);
  const tlV = tl.channel('tlV', TL0);
  const gap = tl.channel('gap', 0);
  tl.tween(gap, 1, { at: voice.on(0, 'lost'), dur: 0.6, ease: ease.enter });
  const tRise = voice.on(0, '29') + 0.1;
  tl.tween(upV, UP1, { at: tRise, dur: 1.2, ease: ease.move });
  tl.tween(tlV, TL1, { at: tRise, dur: 1.2, ease: ease.move });
  const closes = tl.channel('closes', 0);
  tl.tween(closes, 1, { at: voice.on(1, 'nearly closes'), dur: 0.5, ease: ease.enter });
  const top43 = tl.channel('top43', 1); // the upright bar's 43 leaves its top as it rises, like the 29
  tl.tween(top43, 0, { at: tRise, dur: 0.25, ease: ease.enter });
  const rotCap = tl.channel('rotCap', 0); // "average over many rotations", under the tilted bar
  tl.tween(rotCap, 1, { at: voice.on(0, 'averaged'), dur: 0.5, ease: ease.enter });
  tl.tween(closes, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  tl.tween(gap, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });

  // as the tilted bar rises its top prints nothing: the 29 stays on a pale dashed ghost of the old height
  const top29 = tl.channel('top29', 1);
  tl.tween(top29, 0, { at: tRise, dur: 0.25, ease: ease.enter });
  const n29 = tl.channel('n29', 0);
  // the ghost tick lights as the bar leaves it; the 47 and a bracket up to it arrive on "47"
  tl.tween(n29, 1, { at: tRise, dur: 0.3, ease: ease.enter });
  const p29 = tl.channel('p29', 0);
  tl.tween(p29, 1, { at: tRise, dur: 0.6, ease: ease.linear });
  const b47 = tl.channel('b47', 0);
  tl.tween(b47, 1, { at: voice.on(0, '47') + 0.2, dur: 0.5, ease: ease.enter });
  const n47 = tl.channel('n47', 0);
  tl.tween(n47, 1, { at: voice.on(0, '47') + 0.2, dur: 0.3, ease: ease.enter });
  const p47 = tl.channel('p47', 0);
  tl.tween(p47, 1, { at: voice.on(0, '47') + 0.2, dur: 0.6, ease: ease.linear });
  const n48 = tl.channel('n48', 0); // the upright bar's 48 prints on "its upright score"
  tl.tween(n48, 1, { at: voice.on(1, 'upright'), dur: 0.3, ease: ease.enter });

  // line 2: the top and bottom edges, 4 → 39
  const poles = tl.channel('poles', 0);
  tl.tween(rotCap, 0, { at: voice.on(2, 'top and bottom') - 0.4, dur: 0.4, ease: ease.enter }); // the polar label takes its place
  tl.tween(poles, 1, { at: voice.on(2, 'top and bottom'), dur: 0.6, ease: ease.enter });
  const polV = tl.channel('polV', 0);
  tl.tween(polV, 3.66, { at: voice.on(2, '4'), dur: 0.5, ease: ease.move });
  const n4 = tl.channel('n4', 0);
  tl.tween(n4, 1, { at: voice.on(2, '4'), dur: 0.4, ease: ease.enter });
  tl.tween(polV, 38.65, { at: voice.on(2, '39'), dur: 0.9, ease: ease.move });
  const n39 = tl.channel('n39', 0);
  tl.tween(n39, 1, { at: voice.on(2, '39'), dur: 0.3, ease: ease.enter });

  // line 3: one pass, 85k panoramas, under half an hour
  const L3 = voice.at(3);
  tl.tween(n29, 0, { at: L3, dur: 0.4, ease: ease.enter });
  tl.tween(b47, 0, { at: L3, dur: 0.4, ease: ease.enter });
  tl.tween(n4, 0, { at: L3, dur: 0.4, ease: ease.enter });
  tl.tween(names, 0, { at: L3, dur: 0.4, ease: ease.enter });
  const belt = tl.channel('belt', 0);
  tl.tween(belt, 1, { at: L3, dur: 0.5, ease: ease.enter });
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: voice.on(3, 'one pass'), dur: voice.end(3) - voice.on(3, 'one pass') + 0.6, ease: ease.linear });
  const n85 = tl.channel('n85', 0);
  tl.tween(n85, 1, { at: voice.on(3, '85 thousand'), dur: 0.5, ease: ease.enter });
  const clock = tl.channel('clock', 0);
  tl.tween(clock, 1, { at: voice.on(3, 'single'), dur: 0.5, ease: ease.enter });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 24.6 / 60, { at: voice.on(3, 'single') + 0.3, dur: voice.after(3, 'half an hour') - voice.on(3, 'single') - 0.3, ease: ease.move });

  // line 4: before and after training, both "student". On "Keep" the after square lights; on "drop" the teacher and the
  // predictor slide off the before square with their tag; on "same compute" and "nearly the same speed", the paper's figures
  const out3 = voice.end(3) + 0.15;
  tl.tween(mapsO, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(barsO, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(belt, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(poles, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(n39, 0, { at: out3, dur: 0.45, ease: ease.enter });
  const frames = tl.channel('frames', 0);
  tl.tween(frames, 1, { at: out3 + 0.45, dur: 0.6, ease: ease.enter });
  const keep = tl.channel('keep', 0);
  tl.tween(keep, 1, { at: voice.on(4, 'Keep'), dur: 0.5, ease: ease.enter });
  const thrown = tl.channel('thrown', 0); // the tag rides on the blocks as they go
  tl.tween(thrown, 1, { at: voice.on(4, 'drop'), dur: 0.3, ease: ease.enter });
  const fall = tl.channel('fall', 0);
  tl.tween(fall, 1, { at: voice.on(4, 'drop') + 0.1, dur: voice.after(4, 'predictor') + 0.3 - voice.on(4, 'drop'), ease: ease.move });
  const sameSize = tl.channel('sameSize', 0); // the before square's outline slides over and fits the after square
  tl.tween(sameSize, 1, { at: voice.on(4, 'costs'), dur: 0.9, ease: ease.move });
  const figs = tl.channel('figs', 0);
  tl.tween(figs, 1, { at: voice.on(4, 'same compute'), dur: 0.4, ease: ease.enter });
  const speed = tl.channel('speed', 0);
  tl.tween(speed, 1, { at: voice.on(4, 'nearly the same speed'), dur: 0.4, ease: ease.enter });

  // line 5: a ranked list of the 16 models' gains; names and bare zero lines on "16", the bars on "raised"
  const t16 = voice.on(5, '16');
  tl.tween(frames, 0, { at: t16 - 0.1, dur: 0.3, ease: ease.enter });
  const list = tl.channel('list', 0);
  tl.tween(list, 1, { at: t16, dur: 0.6, ease: ease.enter });
  const legend = tl.channel('legend', 0);
  tl.tween(legend, 1, { at: t16 + 0.4, dur: 0.5, ease: ease.enter });
  const raised = tl.channel('raised', 0);
  tl.tween(raised, 1, { at: voice.on(5, 'raised'), dur: 1.6, ease: ease.linear });
  const n15 = tl.channel('n15', 0);
  tl.tween(n15, 1, { at: voice.on(5, '15'), dur: 0.5, ease: ease.enter });

  // line 6: the last row's bar grows left in coral on "worse"; the row lifts out into its own chart on "large"; the
  // three pairs come in on their own words
  const worse = tl.channel('worse', 0);
  tl.tween(worse, 1, { at: voice.on(6, 'worse'), dur: 0.5, ease: ease.enter });
  // the row lifts out as "Depth Anything" nears, so its chart's axis arrives with the name and the three pale bars
  const tDA = voice.on(6, 'Depth Anything');
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: tDA - 0.8, dur: 1.2, ease: ease.move });
  const daName = tl.channel('daName', 0);
  tl.tween(daName, 1, { at: tDA, dur: 0.5, ease: ease.enter }); // the lifted row becomes the chart's title
  const befores = tl.channel('befores', 0); // the three pale "before" bars stand at once, names dim, no values
  tl.tween(befores, 1, { at: tDA, dur: 0.7, ease: ease.move });
  const pairs = DA3.map((m, i) => {
    const c = tl.channel(`pair${i}`, 0);
    tl.tween(c, 1, { at: i === 0 ? tDA : voice.on(6, m.word), dur: 0.9, ease: ease.linear }); // the first pair arrives with its chart
    return c;
  });
  const daKey = tl.channel('daKey', 0); // before · after · lost
  tl.tween(daKey, 1, { at: voice.on(6, 'judges'), dur: 0.5, ease: ease.enter });
  const depthNote = tl.channel('depthNote', 0); // what depth accuracy is, held into the next line's first moment
  tl.tween(depthNote, 1, { at: voice.on(6, 'depth accuracy'), dur: 0.5, ease: ease.enter });

  // line 7: one room from above; the tripod turns in place (exact match), then walks to a corner (the match snaps)
  const L7 = voice.at(7);
  const out6 = tl.channel('out6', 0);
  tl.tween(out6, 1, { at: L7 + 0.25, dur: 0.5, ease: ease.enter });
  const room = tl.channel('room', 0);
  tl.tween(room, 1, { at: L7 + 0.55, dur: 0.7, ease: ease.enter });
  const spin = tl.channel('spin', 0);
  tl.tween(spin, 1, { at: voice.on(7, 'turns in place'), dur: 1.4, ease: ease.move });
  const tie = tl.channel('tie', 0);
  tl.tween(tie, 1, { at: voice.on(7, 'turns in place'), dur: 0.9, ease: ease.draw });
  const exact = tl.channel('exact', 0);
  tl.tween(exact, 1, { at: voice.on(7, 'turns in place') + 0.3, dur: 0.5, ease: ease.enter });
  const walk = tl.channel('walk', 0);
  tl.tween(walk, 1, { at: voice.on(7, 'Walk'), dur: 1.6, ease: ease.move });
  const shiftNote = tl.channel('shiftNote', 0); // "near things shift more than far ones", once the shifts are drawn
  tl.tween(shiftNote, 1, { at: voice.on(7, 'Walk') + 1.2, dur: 0.5, ease: ease.enter });
  const snap = tl.channel('snap', 0);
  tl.tween(snap, 1, { at: voice.on(7, 'no longer'), dur: 0.6, ease: ease.enter });
  const later = tl.channel('later', 0);
  tl.tween(later, 1, { at: voice.on(7, 'later'), dur: 0.5, ease: ease.enter });

  // line 8: ten indoor passes cost a street-scene test about ten points; a slower teacher kept the loss under one
  const L8 = voice.at(8);
  const out7 = tl.channel('out7', 0);
  tl.tween(out7, 1, { at: L8, dur: 0.5, ease: ease.enter });
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: L8 + 0.25, dur: 0.6, ease: ease.enter });
  const feed = tl.channel('feed', 0);
  tl.tween(feed, 1, { at: L8, dur: voice.end(8) - L8 + 1, ease: ease.linear });
  const indoorName = tl.channel('indoorName', 0);
  tl.tween(indoorName, 1, { at: voice.on(8, 'mostly indoor'), dur: 0.5, ease: ease.enter });
  const stBefore = tl.channel('stBefore', 0); // the axis and the pale before bar, 38.8, with "another model"
  tl.tween(stBefore, 1, { at: voice.on(8, 'another model'), dur: 0.8, ease: ease.move });
  // the after-ten-passes bar is not on stage until "cost": it appears at the old height and drops at once to 29.0,
  // leaving the lost piece in coral
  const stAfterIn = tl.channel('stAfterIn', 0);
  tl.tween(stAfterIn, 1, { at: voice.on(8, 'cost'), dur: 0.2, ease: ease.enter });
  const stAfter = tl.channel('stAfter', 0);
  tl.tween(stAfter, 1, { at: voice.on(8, 'cost') + 0.15, dur: 0.9, ease: ease.move });
  const ten = tl.channel('ten', 0); // "9.8 lost", on "about ten"
  tl.tween(ten, 1, { at: voice.on(8, 'about ten'), dur: 0.5, ease: ease.enter });
  const stGentle = tl.channel('stGentle', 0); // ten passes with a slower teacher: 38.0
  tl.tween(stGentle, 1, { at: voice.on(8, 'slower teacher'), dur: 0.9, ease: ease.move });
  const slowNote = tl.channel('slowNote', 0); // chapter 2's teacher, made slower
  tl.tween(slowNote, 1, { at: voice.on(8, 'slower teacher') + 0.3, dur: 0.5, ease: ease.enter });
  const underOne = tl.channel('underOne', 0); // "0.8 lost", on "under one"
  tl.tween(underOne, 1, { at: voice.on(8, 'under one'), dur: 0.4, ease: ease.enter });

  // line 9: yes — the maps come back, one thread; chapter 1's bars as ghosts beside the new ones, all held through the pause
  const L9 = voice.at(9);
  const out8 = tl.channel('out8', 0);
  tl.tween(out8, 1, { at: L9, dur: 0.5, ease: ease.enter });
  tl.set(up, UP9, L9);
  tl.set(tlm, TL9, L9);
  tl.tween(mapsO, 1, { at: L9 + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(names, 1, { at: L9 + 0.5, dur: 0.6, ease: ease.enter });
  const yes = tl.channel('yes', 0);
  tl.tween(yes, 1, { at: voice.on(9, 'yes'), dur: 0.5, ease: ease.pop });
  const pins = tl.channel('pins', 0);
  tl.tween(pins, 1, { at: voice.on(9, 'turning in place'), dur: 0.5, ease: ease.pop });
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: voice.on(9, 'upright teacher'), dur: 1.0, ease: ease.draw });
  const ghosts = tl.channel('ghosts', 0);
  tl.tween(ghosts, 1, { at: voice.on(9, 'one model'), dur: 0.6, ease: ease.enter });
  const solid = tl.channel('solid', 0);
  tl.tween(solid, 1, { at: voice.on(9, 'cut'), dur: 0.8, ease: ease.move });
  const third = tl.channel('third', 0);
  tl.tween(third, 1, { at: voice.on(9, 'third'), dur: 0.5, ease: ease.enter });
  const few = tl.channel('few', 0);
  tl.tween(few, 1, { at: voice.on(9, 'few percent'), dur: 0.4, ease: ease.enter });
  // the chart stays at full strength through the pause; it leaves only as the last line begins
  const L10 = voice.at(10);
  const out9 = tl.channel('out9', 0);
  tl.tween(out9, 1, { at: L10 - 0.1, dur: 0.4, ease: ease.enter });

  // line 10: the camera turned, the room didn't; the model agrees; the paper, on "room"
  tl.tween(yes, 0, { at: L10, dur: 0.4, ease: ease.enter });
  tl.tween(names, 0, { at: L10, dur: 0.4, ease: ease.enter });
  tl.tween(up, UPF, { at: L10, dur: 1.1, ease: ease.move });
  tl.tween(tlm, TLF, { at: L10, dur: 1.1, ease: ease.move });
  const ballEnd = tl.channel('ballEnd', 0);
  tl.tween(ballEnd, 1, { at: L10 + 0.7, dur: 0.5, ease: ease.enter }); // once the maps have moved clear of it
  const turned = tl.channel('turned', 0);
  tl.tween(turned, 1, { at: voice.on(10, 'turned'), dur: 2.6, ease: ease.move });
  const didnt = tl.channel('didnt', 0);
  tl.tween(didnt, 1, { at: voice.on(10, "didn't"), dur: 0.5, ease: ease.enter });
  const agree = tl.channel('agree', 0);
  tl.tween(agree, 1, { at: voice.on(10, 'agrees'), dur: 0.6, ease: ease.linear });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(10, 'room'), dur: 0.6, ease: ease.enter });

  return {
    tl, phase, mapsO, up, tlm, names, barsO, upV, tlV, gap, closes, top43, n48, rotCap, top29, n29, p29, b47, n47, p47, poles, polV, n4, n39, belt, pass, n85, clock,
    sweep, frames, keep, fall, thrown, sameSize, figs, speed, list, legend, raised, n15, worse, lift, daName, befores, daKey, pairs, depthNote, out6, room, spin, tie, exact,
    walk, shiftNote, snap, later, out7, drift, feed, indoorName, stBefore, stAfterIn, stAfter, ten, stGentle, slowNote, underOne, out8, yes, pins, thread, ghosts, solid, third, few,
    out9, ballEnd, turned, didnt, agree, card,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const phase = n(scene.phase);
  const up = s.get(scene.up);
  const tlm = s.get(scene.tlm);
  const mapsO = n(scene.mapsO);
  const namesO = n(scene.names);
  const agree = n(scene.agree);
  const pulse = agree > 0 && agree < 1 ? Math.sin(agree * Math.PI) : 0;
  const pinsO = n(scene.pins);
  const upPin = mapPin(I3, up.cx, up.cy, up.w);
  const tlPin = mapPin(TILTM, tlm.cx, tlm.cy, tlm.w);

  // the score bars (lines 0–3)
  const barsO = n(scene.barsO);
  const upV = n(scene.upV);
  const tlV = n(scene.tlV);
  const polV = n(scene.polV);
  const upTop = BASE - upV * PER;
  const tlTop = BASE - tlV * PER;
  const oldTop = BASE - TL0 * PER;
  const gap = n(scene.gap);
  const poles = n(scene.poles);
  const p29 = n(scene.p29);
  const p47 = n(scene.p47);
  const beat = (p: number) => (p > 0 && p < 1 ? 1 + 0.22 * Math.sin(p * Math.PI) : 1);

  return (
    <g>
      {/* ── the pair of maps (lines 0–3, 9–10) */}
      {mapsO > 0.001 && (
        <>
          <RoomMap id="tilted-room-4-up" cx={up.cx} cy={up.cy} w={up.w} room={I3} breath={phase} opacity={mapsO} pin={pinsO} />
          <RoomMap id="tilted-room-4-tl" cx={tlm.cx} cy={tlm.cy} w={tlm.w} room={TILTM} breath={phase} opacity={mapsO} pin={pinsO}>
            {poles > 0.001 && (
              <g opacity={poles}>
                <rect x={tlm.cx - tlm.w / 2 + 2} y={tlm.cy - tlm.w / 4 + 2} width={tlm.w - 4} height={tlm.w / 12 - 2} fill={STUD} fillOpacity={0.14} stroke={STUD} strokeWidth={2.5} />
                <rect x={tlm.cx - tlm.w / 2 + 2} y={tlm.cy + tlm.w / 4 - tlm.w / 12} width={tlm.w - 4} height={tlm.w / 12 - 2} fill={STUD} fillOpacity={0.14} stroke={STUD} strokeWidth={2.5} />
              </g>
            )}
          </RoomMap>
          <Label x={up.cx - up.w / 2} y={up.cy - up.w / 4 - 16} size={26} color={MAPC} anchor="start" weight={600} opacity={namesO * mapsO}>
            upright
          </Label>
          <Label x={tlm.cx - tlm.w / 2} y={tlm.cy - tlm.w / 4 - 16} size={26} color={MAPC} anchor="start" weight={600} opacity={namesO * mapsO}>
            tilted
          </Label>
        </>
      )}
      {pulse > 0 && (
        <>
          <Pin x={upPin[0]} y={upPin[1]} s={1 + pulse * 0.8} opacity={pulse} />
          <Pin x={tlPin[0]} y={tlPin[1]} s={1 + pulse * 0.8} opacity={pulse} />
        </>
      )}

      {/* ── lines 0–3: the score bars, in their own column. Pale is before, teal after; each number prints on its word */}
      {barsO > 0.001 && (
        <g opacity={barsO}>
          <Label x={BX.tl} y={128} size={26} color={MAPC} weight={600}>
            match score
          </Label>
          <line x1={BX.up - 30} x2={BX.pol + 30} y1={BASE} y2={BASE} stroke={MAPC} strokeOpacity={0.6} strokeWidth={2} />
          <Label x={BX.pol + 30} y={BASE - 100 * PER + 7} size={20} color={DIM} weight={500} anchor="start">
            100
          </Label>
          <Label x={BX.pol + 30} y={BASE + 7} size={20} color={DIM} weight={500} anchor="start">
            0
          </Label>
          <ScoreBar x={BX.up} base={BASE} perPoint={PER} value={upV} color={tiltColor(clamp((upV - UP0) / (UP1 - UP0)))} width={32} />
          <ScoreBar x={BX.tl} base={BASE} perPoint={PER} value={tlV} color={tiltColor(clamp((tlV - TL0) / (TL1 - TL0)))} width={32} />
          {/* the upright bar's 43 leaves its top as it rises; its 48 prints on "upright" (line 1) */}
          <Label x={BX.up} y={BASE - UP0 * PER - 16} size={60} weight={700} color={PALE} opacity={n(scene.top43)}>
            43
          </Label>
          <Label x={BX.up} y={upTop - 16} size={60 * beat(p47)} weight={700} color={TEACH} opacity={n(scene.n48)}>
            48
          </Label>
          {/* the tilted bar's 29 leaves its top as the bar starts to rise; its 47 prints on "47" */}
          <Label x={BX.tl} y={oldTop - 16 - gap * (oldTop - (BASE - UP0 * PER))} size={60} weight={700} color={PALE} opacity={n(scene.top29)}>
            29
          </Label>
          <Label x={BX.tl} y={tlTop - 16} size={60 * beat(p47)} weight={700} color={TEACH} opacity={n(scene.n47)}>
            47
          </Label>
          <Label x={BX.tl} y={BASE + 62} size={20} weight={500} color={DIM} opacity={n(scene.rotCap)}>
            average over many rotations
          </Label>
          <Label x={BX.up} y={BASE + 34} size={24} weight={600} color={PALE}>
            upright
          </Label>
          <Label x={BX.tl} y={BASE + 34} size={24} weight={600} color={PALE}>
            tilted
          </Label>
          {/* the gap: the part the tilted bar is missing, up to the upright bar's height, as a dashed coral piece */}
          {gap > 0.001 && tlTop - upTop > 1 && (
            <rect x={BX.tl - 16} y={upTop} width={32} height={tlTop - upTop} rx={8} fill={STUD} fillOpacity={0.14} stroke={STUD} strokeWidth={2} strokeDasharray="6 5" opacity={gap} />
          )}
          {/* a pale dashed ghost where the tilted bar stood (29), lit on "29"; a bracket from it to the top on "47" */}
          <g opacity={n(scene.n29)}>
            <line x1={BX.tl - 22} x2={BX.tl + 22} y1={oldTop} y2={oldTop} stroke={p29 > 0 ? INK : PALE} strokeWidth={2.5} strokeDasharray="5 4" />
            <Label x={BX.tl - 26} y={oldTop + 13} size={36 * beat(p29)} weight={700} color={PALE} anchor="end">
              29
            </Label>
          </g>
          {n(scene.b47) > 0.001 && (
            <path d={`M${BX.tl + 22} ${oldTop} h12 V${tlTop} h-12`} fill="none" stroke={TEACH} strokeWidth={3} opacity={n(scene.b47)} />
          )}
          {poles > 0.001 && (
            <g opacity={poles}>
              <ScoreBar x={BX.pol} base={BASE} perPoint={PER} value={polV} color={tiltColor(clamp((polV - 3.66) / (38.65 - 3.66)))} width={32} />
              {/* chapter 1's qualifier: the same strips and the same tilts as its 4 */}
              <Label x={1236} y={BASE + 62} size={20} weight={600} color={PALE} anchor="end">
                polar, quarter-turn tilts:
                <tspan opacity={n(scene.n39) > 0 ? 1 : n(scene.n4)}> 4</tspan>
                <tspan opacity={n(scene.n39)}> to 39</tspan>
              </Label>
              <g opacity={n(scene.n4)}>
                <line x1={BX.pol - 20} x2={BX.pol + 20} y1={BASE - 3.66 * PER} y2={BASE - 3.66 * PER} stroke={PALE} strokeWidth={2.5} strokeDasharray="5 4" />
                <Label x={BX.pol - 24} y={BASE - 3.66 * PER - 6} size={36} weight={700} color={PALE} anchor="end">
                  4
                </Label>
              </g>
              <Label x={BX.pol} y={BASE - polV * PER - 16} size={60} weight={700} color={TEACH} opacity={n(scene.n39)}>
                39
              </Label>
            </g>
          )}
        </g>
      )}
      <Label x={640} y={86} size={34} opacity={n(scene.closes)}>
        the gap nearly closes
      </Label>

      {/* ── line 3: one pass of unlabelled panoramas, a counter and a clock */}
      {n(scene.belt) > 0.001 && (
        <g opacity={n(scene.belt)}>
          {Array.from({ length: 9 }, (_, i) => {
            const x = lerp(-100, 1260, n(scene.pass)) - i * 150;
            if (x < -80 || x > 1000) return null;
            const fade = clamp((x - 70) / 60) * clamp((900 - x) / 60);
            return <Pano key={i} x={x} y={438} o={fade} />;
          })}
          <Label x={UP.cx - UP.w / 2} y={108} size={64} weight={700} anchor="start" opacity={n(scene.n85)}>
            85k
          </Label>
          <Label x={UP.cx - UP.w / 2 + 128} y={106} size={28} weight={500} anchor="start" opacity={n(scene.n85)}>
            panoramas
          </Label>
          {n(scene.clock) > 0 && <Clock x={TL.cx - TL.w / 2 + 30} y={92} r={30} sweep={n(scene.sweep)} o={n(scene.clock)} />}
          <Label x={TL.cx - TL.w / 2 + 74} y={104} size={34} weight={600} anchor="start" opacity={n(scene.clock)}>
            24.6 minutes
          </Label>
        </g>
      )}

      {/* ── line 4: the same model before and after training */}
      {n(scene.frames) > 0.001 && <SameCost s={s} />}

      {/* ── lines 5–6: the ranked list of gains; then the one that got worse, as its own chart */}
      {n(scene.list) > 0.001 && n(scene.out6) < 1 && <Models s={s} />}

      {/* ── line 7: one room from above; turning in place, then walking */}
      {n(scene.room) > 0.001 && n(scene.out7) < 1 && <RoomTop s={s} />}

      {/* ── line 8: the street-scene test */}
      {n(scene.drift) > 0.001 && n(scene.out8) < 1 && <DriftScene s={s} />}

      {/* ── line 9: yes; the old bars as ghosts beside the new ones */}
      <Label x={640} y={98} size={72} weight={700} opacity={n(scene.yes)}>
        Yes.
      </Label>
      {n(scene.thread) > 0 && <Thread from={upPin} to={tlPin} bend={-55} progress={n(scene.thread)} width={2.8} />}
      {n(scene.ghosts) > 0.001 && n(scene.out9) < 1 && <Verdict s={s} />}

      {/* ── line 10: the ball turns; the room on it doesn't change; the paper, to read */}
      {n(scene.ballEnd) > 0.001 && (
        <>
          <RoomBall
            id="tilted-room-4-end"
            cx={640}
            cy={128}
            r={80}
            room={qMat(qAxis([0, 0, 1], 360 * n(scene.turned)))}
            view={viewMat(-30, 18)}
            opacity={n(scene.ballEnd)}
            pin={1}
            breath={phase}
            grid={0.6}
          />
          <Label x={740} y={138} size={28} weight={500} anchor="start" opacity={n(scene.didnt)}>
            the room didn’t move
          </Label>
        </>
      )}
      {n(scene.card) > 0.001 && (
        <g opacity={n(scene.card)}>
          <text x={640} y={UPF.cy + UPF.w / 4 + 46} textAnchor="middle" fontFamily={FONT} fill={INK} fontSize={28} fontWeight={300}>
            <tspan fontSize={24} fontWeight={600} fill={DIM}>
              read it{'   '}
            </tspan>
            <tspan fontSize={28} fontWeight={300}>
              360°-JEPA: Latent Prediction Is All You Need
            </tspan>
          </text>
          <Label x={640} y={UPF.cy + UPF.w / 4 + 80} size={24} weight={400} color={DIM}>
            JEPA: joint-embedding predictive architecture
          </Label>
          <Label x={640} y={UPF.cy + UPF.w / 4 + 114} size={24} weight={300} color={INK}>
            arXiv 2612.22573 · github.com/DeepCybo-PhysAI/360-JEPA
          </Label>
        </g>
      )}
    </g>
  );
}

/** Line 4: two squares of the same size, both the student. The teacher and the predictor hang off the "before" square
 *  until "drop", then slide off with their tag and are gone; then the paper's figures under both squares. */
function SameCost({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const o = n(scene.frames);
  const keep = n(scene.keep);
  const fall = n(scene.fall);
  const same = n(scene.sameSize);
  const figs = n(scene.figs);
  const speed = n(scene.speed);
  const phase = n(scene.phase);
  const { before, after, y, s: size } = FR;
  const dx = lerp(before, after, same);
  const bx0 = before - size / 2; // the before square's left edge
  const blockR = bx0 - 40; // the blocks' right edge
  const blockW = 124;
  const goneO = 1 - clamp((fall - 0.45) / 0.55); // the blocks slide first, then fade
  return (
    <g opacity={o}>
      <Chip x={before} y={y} size={size} edge={MAPC} />
      {/* the after square lights on "Keep" */}
      <rect x={after - size / 2 - 12} y={y - size / 2 - 12} width={size + 24} height={size + 24} rx={size * 0.12 + 12} fill="none" stroke={STUD} strokeOpacity={0.18 * keep} strokeWidth={12} />
      <Chip x={after} y={y} size={size} edge={keep > 0.5 ? STUD : MAPC} />
      <Label x={before} y={y - size / 2 - 22} size={28} weight={600} color={STUD}>
        student
      </Label>
      <Label x={after} y={y - size / 2 - 22} size={28} weight={600} color={STUD} opacity={keep}>
        student
      </Label>
      <Label x={before} y={y + size / 2 + 42} size={28} weight={600}>
        before training
      </Label>
      <Label x={after} y={y + size / 2 + 42} size={28} weight={600}>
        after training
      </Label>
      {/* the training parts, attached to the model being trained; on "drop" they slide off with their tag */}
      {goneO > 0.001 && (
        <g opacity={goneO} transform={`translate(${-fall * 90} ${fall * fall * 110})`}>
          <path d={`M${blockR} ${y - 64} H${lerp(bx0, blockR, clamp(fall * 3))} M${blockR} ${y + 8} H${lerp(bx0, blockR, clamp(fall * 3))}`} stroke={MAPC} strokeOpacity={0.75} strokeWidth={2} />
          <Label x={blockR} y={y - 108} size={22} weight={600} anchor="end" opacity={n(scene.thrown)}>
            thrown away after training
          </Label>
          <rect x={blockR - blockW} y={y - 92} width={blockW} height={56} rx={10} fill="#0f1a1c" stroke={TEACH} strokeWidth={2.2} />
          <Label x={blockR - blockW / 2} y={y - 55} size={26} weight={600} color={TEACH}>
            teacher
          </Label>
          <rect x={blockR - blockW} y={y - 20} width={blockW} height={56} rx={10} fill="#111823" stroke={MAPC} strokeWidth={2.2} />
          <Label x={blockR - blockW / 2} y={y + 17} size={24} weight={600}>
            predictor
          </Label>
          <Label x={blockR} y={y + 64} size={20} weight={600} anchor="end">
            a small helper used in training
          </Label>
          <Label x={blockR} y={y + 90} size={20} weight={500} color={DIM} anchor="end">
            guesses the teacher’s features
          </Label>
        </g>
      )}
      {/* the old square's outline slides across and fits the new one exactly */}
      {same > 0.001 && (
        <g opacity={clamp(same * 3)}>
          <rect x={dx - size / 2 - 6} y={y - size / 2 - 6} width={size + 12} height={size + 12} rx={size * 0.12 + 6} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="10 8" strokeDashoffset={-phase * 40} />
        </g>
      )}
      {[before, after].map((x, i) => (
        <g key={i}>
          <Label x={x} y={y + size / 2 + 78} size={24} weight={500} opacity={figs}>
            304.68M parameters
          </Label>
          <Label x={x} y={y + size / 2 + 108} size={24} weight={500} opacity={figs}>
            335.81 GFLOPs
          </Label>
          <Label x={x} y={y + size / 2 + 146} size={28} weight={700} opacity={speed}>
            {i === 0 ? '50.5 ms' : '50.9 ms'}
          </Label>
        </g>
      ))}
      <Label x={(before + after) / 2} y={y + size / 2 + 146} size={24} weight={500} color={DIM} opacity={speed}>
        batch 1, A100
      </Label>
    </g>
  );
}

/** Lines 5–6: the ranked list of gains in tilted score (Table 10); then its last row lifts out into its own chart. */
function Models({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const list = n(scene.list);
  const raised = n(scene.raised);
  const worse = n(scene.worse);
  const lift = n(scene.lift);
  const out = 1 - n(scene.out6);
  const others = 1 - clamp(lift * 1.6);
  const lastO = 1 - clamp((lift - 0.45) / 0.45);
  const lastPos = rowAt(15);
  return (
    <g opacity={out}>
      <g opacity={others}>
        <Label x={640} y={136} size={40} weight={700} opacity={n(scene.n15)}>
          15 of 16 models
        </Label>
        {LIST.zero.map((z) => (
          <line key={z} x1={z} x2={z} y1={LIST.y0 - 24} y2={LIST.y0 + 7 * LIST.row + 18} stroke={MAPC} strokeOpacity={0.7 * list} strokeWidth={2} />
        ))}
        {GAINS.slice(0, 15).map(([name, g, txt], i) => {
          const { zero, y } = rowAt(i);
          const p = clamp((raised * 18 - i) / 3);
          const len = g * LIST.per * p;
          return (
            <g key={name} opacity={list}>
              <Label x={zero - 36} y={y + 8} size={22} weight={500} anchor="end">
                {name}
              </Label>
              {len > 0.5 && <rect x={zero} y={y - LIST.barH / 2} width={len} height={LIST.barH} rx={4} fill={TEACH} />}
              <Label x={zero + len + 10} y={y + 8} size={22} weight={700} color={TEACH} anchor="start" opacity={clamp(p * 2 - 1)}>
                {txt}
              </Label>
            </g>
          );
        })}
        <Label x={640} y={530} size={20} weight={500} color={DIM} opacity={n(scene.legend)}>
          gain in rotated score, points (Table 10)
        </Label>
        <Label x={640} y={560} size={22} weight={500} color={DIM} opacity={n(scene.n15)}>
          V-JEPA here: 46.1 from one run; 47 averages three runs
        </Label>
      </g>
      {/* the last row: dim and empty; on "worse" its bar grows left in coral; then it lifts toward the chart */}
      {lastO > 0.001 && (
        <g opacity={list * lastO} transform={`translate(${lerp(0, 456 - lastPos.zero, lift)} ${lerp(0, 206 - lastPos.y, lift)})`}>
          <Label x={lastPos.zero - 36} y={lastPos.y + 8} size={22} weight={500} anchor="end" color={worse > 0 ? STUD : DIM}>
            {GAINS[15][0]}
          </Label>
          {worse > 0.001 && (
            <>
              <rect x={lastPos.zero - 1.58 * LIST.per * worse} y={lastPos.y - LIST.barH / 2} width={1.58 * LIST.per * worse} height={LIST.barH} rx={3} fill={STUD} />
              <Label x={lastPos.zero + 10} y={lastPos.y + 8} size={22} weight={700} color={STUD} anchor="start" opacity={worse}>
                {GAINS[15][2]}
              </Label>
            </>
          )}
        </g>
      )}
      {lift > 0.001 && <DA3Chart s={s} />}
    </g>
  );
}

/** Line 6: Depth Anything 3 Large, three pairs on one 0–100 axis; the part lost is the coral end of each pale bar. */
function DA3Chart({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const axisO = clamp((n(scene.lift) - 0.4) / 0.6);
  const { x0, per, rows, axisY } = CH;
  const def = n(scene.depthNote);
  return (
    <g>
      <Label x={60} y={214} size={28} weight={700} anchor="start" opacity={n(scene.daName)}>
        Depth Anything 3 Large 1.1
      </Label>
      <g opacity={axisO}>
        <Label x={60} y={262} opacity={n(scene.daKey)} size={24} weight={600} anchor="start">
          <tspan fill={PALE}>before</tspan>
          <tspan fill={DIM}>{'  ·  '}</tspan>
          <tspan fill={TEACH}>after</tspan>
          <tspan fill={DIM}>{'  ·  '}</tspan>
          <tspan fill={STUD}>lost</tspan>
        </Label>
        <line x1={x0} x2={x0} y1={rows[0] - 40} y2={axisY} stroke={MAPC} strokeOpacity={0.6} strokeWidth={1.8} />
        <line x1={x0} x2={x0 + 100 * per * axisO} y1={axisY} y2={axisY} stroke={MAPC} strokeOpacity={0.6} strokeWidth={1.8} />
        <Label x={x0} y={axisY + 26} size={20} weight={500} color={DIM}>
          0
        </Label>
        <Label x={x0 + 100 * per} y={axisY + 26} size={20} weight={500} color={DIM}>
          100
        </Label>
      </g>
      {DA3.map((m, i) => {
        const d = n(scene.pairs[i]);
        const bef = n(scene.befores);
        if (bef <= 0.001) return null;
        const y = rows[i];
        const gA = d > 0 ? 1 : 0; // the before value, printed on the pair's own words
        const gB = d;
        const aX = x0 + m.a * per;
        return (
          <g key={m.name}>
            <Label x={x0 + 12} y={y - 12} size={24} weight={600} anchor="start" color={d > 0 ? INK : DIM} opacity={clamp(bef * 2) * (d > 0 ? 1 : 0.75)}>
              {m.name}
            </Label>
            <rect x={x0} y={y} width={m.a * per * bef} height={20} rx={4} fill={PALE} />
            {gB > 0.001 && <rect x={x0 + m.b * per} y={y} width={(m.a - m.b) * per} height={20} rx={3} fill={STUD} opacity={gB} />}
            <Label x={aX + 10} y={y + 17} size={20} weight={600} color={PALE} anchor="start" opacity={gA * clamp(d * 4)}>
              {m.sa}
              <tspan fill={STUD} fontWeight={700} opacity={gB}>
                {'  '}
                {m.down}
              </tspan>
            </Label>
            {gB > 0.001 && <rect x={x0} y={y + 26} width={m.b * per * gB} height={20} rx={4} fill={TEACH} />}
            <Label x={x0 + m.b * per * gB + 10} y={y + 43} size={20} weight={700} color={TEACH} anchor="start" opacity={clamp(gB * 2 - 1)}>
              {m.sb}
            </Label>
          </g>
        );
      })}
      {def > 0.001 && (
        <text opacity={def} fontFamily={FONT} fontSize={20} fill={INK} fontWeight={500}>
          <tspan x={60} y={rows[2] - 8} fontWeight={600}>
            depth accuracy (δ1, threshold accuracy):
          </tspan>
          <tspan x={60} dy={27}>
            the share of distances within
          </tspan>
          <tspan x={60} dy={27}>
            a set tolerance of the true ones
          </tspan>
        </text>
      )}
    </g>
  );
}

/** Points along a cubic from p0 to p3, for t in [a, b]. */
function cubic(p0: P2, c1: P2, c2: P2, p3: P2, a: number, b: number, k = 28): string {
  let d = '';
  for (let i = 0; i <= k; i++) {
    const t = lerp(a, b, i / k);
    const u = 1 - t;
    const x = u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0];
    const yy = u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1];
    d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${yy.toFixed(1)}`;
  }
  return d;
}

/** What the camera at `cam` sees, all the way round, as a strip as wide as the stage at height `top`. */
function stripView(cam: P2) {
  return {
    xa: stripX(angOf(cam, WIN_A)),
    xb: stripX(angOf(cam, WIN_B)),
    win: stripX(angOf(cam, [0, 2])),
    da: stripX(angOf(cam, DOOR_A)),
    db: stripX(angOf(cam, DOOR_B)),
    px: stripX(angOf(cam, PLANT)),
    pr: (((Math.asin(Math.min(0.95, PLANT_R / Math.hypot(PLANT[0] - cam[0], PLANT[1] - cam[1]))) * 180) / Math.PI) / 360) * STRIP.w,
    corners: CORNERS.map((c) => stripX(angOf(cam, c))),
  };
}
function Strip({ cam, top }: { cam: P2; top: number }) {
  const v = stripView(cam);
  const sx0 = STRIP.cx - STRIP.w / 2;
  const mid = top + STRIP.h / 2;
  return (
    <g>
      <defs>
        <clipPath id={`tilted-room-4-strip-${top}`}>
          <rect x={sx0} y={top} width={STRIP.w} height={STRIP.h} />
        </clipPath>
      </defs>
      <rect x={sx0} y={top} width={STRIP.w} height={STRIP.h} fill="#0c1119" stroke={MAPC} strokeWidth={2} />
      <g clipPath={`url(#tilted-room-4-strip-${top})`}>
        {v.corners.map((x, i) => (
          <line key={i} x1={x} x2={x} y1={top + 2} y2={top + STRIP.h - 2} stroke={INK} strokeOpacity={0.35} strokeWidth={1.5} />
        ))}
        <rect x={Math.min(v.xa, v.xb)} y={mid - 15} width={Math.abs(v.xb - v.xa)} height={24} fill={AMBER} fillOpacity={0.55} stroke={AMBER} strokeWidth={2} />
        <rect x={Math.min(v.da, v.db)} y={mid - 13} width={Math.abs(v.db - v.da)} height={32} fill="none" stroke={INK} strokeOpacity={0.8} strokeWidth={1.8} />
        <circle cx={v.px} cy={mid + 6} r={Math.min(v.pr, STRIP.h / 2 - 3)} fill="#5bbf7a" />
      </g>
    </g>
  );
}

/** A short arrow along y from x0 to x1, with a word or two after its tail. */
function ShiftArrow({ x0, x1, y, label, o }: { x0: number; x1: number; y: number; label: string; o: number }) {
  if (o <= 0.001) return null;
  const dir = Math.sign(x1 - x0) || -1;
  return (
    <g opacity={o}>
      <line x1={x0} x2={x0} y1={y - 8} y2={y + 8} stroke={INK} strokeOpacity={0.7} strokeWidth={2} />
      {Math.abs(x1 - x0) > 4 && (
        <>
          <line x1={x0} x2={x1} y1={y} y2={y} stroke={INK} strokeWidth={2.6} />
          <path d={`M${x1 - dir * 10} ${y - 7} L${x1} ${y} L${x1 - dir * 10} ${y + 7}`} fill="none" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
        </>
      )}
      <Label x={Math.max(x0, x1) + 12} y={y + 7} size={20} weight={600} anchor="start">
        {label}
      </Label>
    </g>
  );
}

/** Line 7: one room from above, a camera on a tripod, and two stage-wide strips of what it sees: before, and after. A
 *  thread ties the window on one strip to the window on the other: exact while the tripod turns in place, snapped once it
 *  walks to a corner; then the window has shifted a little on the lower strip, the nearby plant much further. */
function RoomTop({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const o = n(scene.room) * (1 - n(scene.out7));
  const spin = n(scene.spin);
  const tie = n(scene.tie);
  const walk = n(scene.walk);
  const snap = n(scene.snap);
  const phase = n(scene.phase);
  const cam: P2 = [lerp(0, CORNER[0], walk), lerp(0, CORNER[1], walk)];
  const camXY = roomXY(cam);
  const half = ROOM.half;
  const winC: P2 = [0, 2];
  const winXY = roomXY(winC);
  const plantXY = roomXY(PLANT);
  const plantR = (PLANT_R / ROOM.m) * half;
  const sx0 = STRIP.cx - STRIP.w / 2;
  const v0 = stripView([0, 0]);
  const v1 = stripView(cam);
  // the thread between the two strips' windows, bowed out to the right
  const p0: P2 = [v0.win + 30, STRIP.before + STRIP.h];
  const p3: P2 = [v1.win + 30, STRIP.after];
  const c1: P2 = [p0[0] + 150, p0[1] + 8];
  const c2: P2 = [p3[0] + 150, p3[1] - 8];
  const cut = 0.5;
  const g = 0.09 * snap;
  const sway = Math.sin(phase * Math.PI * 2 * 0.9) * 5 * snap;
  const heading = 90 + spin * 360;
  const hx = Math.cos((heading * Math.PI) / 180);
  const hy = -Math.sin((heading * Math.PI) / 180);
  const labX = ROOM.cx + half + 170;
  const arrows = clamp(walk * 1.4);
  const aY = STRIP.after + STRIP.h;
  return (
    <g opacity={o}>
      {/* the room, from above */}
      <rect x={ROOM.cx - half} y={ROOM.cy - half} width={half * 2} height={half * 2} fill="#0f151e" stroke={INK} strokeOpacity={0.85} strokeWidth={2.5} />
      <Label x={ROOM.cx - half - 16} y={ROOM.cy - half + 22} size={20} weight={500} color={DIM} anchor="end" opacity={1 - walk}>
        a room, from above
      </Label>
      <line x1={roomXY(WIN_A)[0]} y1={winXY[1]} x2={roomXY(WIN_B)[0]} y2={winXY[1]} stroke={AMBER} strokeOpacity={0.3} strokeWidth={12} />
      <line x1={roomXY(WIN_A)[0]} y1={winXY[1]} x2={roomXY(WIN_B)[0]} y2={winXY[1]} stroke={AMBER} strokeWidth={5} />
      <line x1={roomXY(DOOR_A)[0]} y1={roomXY(DOOR_A)[1]} x2={roomXY(DOOR_B)[0]} y2={roomXY(DOOR_B)[1]} stroke="#0f151e" strokeWidth={6} />
      <path d={`M${roomXY(DOOR_B)[0]} ${roomXY(DOOR_B)[1]} L${roomXY(DOOR_B)[0] - 40} ${roomXY(DOOR_B)[1]} A40 40 0 0 1 ${roomXY(DOOR_A)[0]} ${roomXY(DOOR_A)[1]}`} fill="none" stroke={INK} strokeOpacity={0.55} strokeWidth={1.6} />
      {/* the plant, in front of the window */}
      <circle cx={plantXY[0]} cy={plantXY[1]} r={plantR + 4} fill="#3fa564" opacity={0.25} />
      {[0, 1, 2, 3, 4].map((k) => (
        <circle key={k} cx={plantXY[0] + Math.cos(k * 1.26) * plantR * 0.55} cy={plantXY[1] + Math.sin(k * 1.26) * plantR * 0.55} r={plantR * 0.55} fill="#5bbf7a" />
      ))}
      {/* the ray to the window, and the tripod */}
      <line x1={camXY[0]} y1={camXY[1]} x2={winXY[0]} y2={winXY[1]} stroke={AMBER} strokeWidth={2} strokeOpacity={0.9} />
      <g transform={`translate(${camXY[0]} ${camXY[1]})`}>
        {[0, 1, 2].map((k) => {
          const a = ((heading + 60 + k * 120) * Math.PI) / 180;
          return <line key={k} x1={0} y1={0} x2={Math.cos(a) * 16} y2={-Math.sin(a) * 16} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />;
        })}
        <circle r={8} fill="#1a2330" stroke={INK} strokeWidth={2.2} />
        <path d={`M${hx * 6 - hy * 6} ${hy * 6 + hx * 6} L${hx * 16} ${hy * 16} L${hx * 6 + hy * 6} ${hy * 6 - hx * 6} Z`} fill={INK} />
      </g>
      {/* the two strips: what the camera sees, all the way round, before and after */}
      <Label x={sx0} y={STRIP.before - 10} size={24} weight={600} color={DIM} anchor="start">
        view before
      </Label>
      <Strip cam={[0, 0]} top={STRIP.before} />
      <Label x={sx0} y={STRIP.after - 10} size={24} weight={600} color={DIM} anchor="start">
        view after
      </Label>
      <Strip cam={cam} top={STRIP.after} />
      {/* on the lower strip, each thing marked with a short arrow from where it was */}
      <ShiftArrow x0={v0.win} x1={v1.win} y={aY + 20} label="window: a little" o={arrows} />
      <ShiftArrow x0={v0.px} x1={v1.px} y={aY + 52} label="plant: much further" o={arrows} />
      <Label x={sx0} y={aY + 43} size={22} weight={600} anchor="start" opacity={n(scene.shiftNote)}>
        near things shift more than far ones
      </Label>
      {/* the thread: tied while the camera only turns; frayed and snapped once it walks */}
      {tie > 0.001 && (
        <g>
          {snap < 0.001 ? (
            <path d={cubic(p0, c1, c2, p3, 0, tie)} fill="none" stroke={AMBER} strokeWidth={2.6} />
          ) : (
            <g opacity={1 - 0.25 * snap}>
              <path d={cubic(p0, c1, [c2[0] + sway, c2[1]], p3, 0, cut - g)} fill="none" stroke={AMBER} strokeWidth={2.6} />
              <path d={cubic(p0, c1, [c2[0] + sway, c2[1]], p3, cut + g, 1)} fill="none" stroke={AMBER} strokeWidth={2.6} />
              {[-1, 0, 1].map((k) => (
                <path key={k} d={cubic(p0, [c1[0] + k * 8, c1[1]], [c2[0] + k * 10 + sway, c2[1]], p3, cut - g, cut - g + 0.05 * snap)} fill="none" stroke={AMBER} strokeOpacity={0.6} strokeWidth={1.2} />
              ))}
            </g>
          )}
        </g>
      )}
      <Label x={labX} y={ROOM.cy - 34} size={22} weight={600} color={AMBER} anchor="start" opacity={n(scene.exact)}>
        turns in place: exact match
      </Label>
      <Label x={labX} y={ROOM.cy + 2} size={22} weight={600} color={STUD} anchor="start" opacity={snap}>
        walks: depends on depth
      </Label>
      <Label x={labX} y={ROOM.cy + 56} size={26} weight={600} anchor="start" opacity={n(scene.later)}>
        left for later work
      </Label>
    </g>
  );
}

/** A model, drawn as a chip with a patch grid. */
function Chip({ x, y, size, edge }: { x: number; y: number; size: number; edge: string }) {
  const h = size / 2;
  let grid = '';
  for (let i = 1; i < 4; i++) grid += `M${x - h + (i * size) / 4} ${y - h}v${size}M${x - h} ${y - h + (i * size) / 4}h${size}`;
  return (
    <g>
      <rect x={x - h - 8} y={y - h - 8} width={size + 16} height={size + 16} rx={size * 0.12 + 8} fill="none" stroke={edge} strokeOpacity={0.08} strokeWidth={10} />
      <rect x={x - h} y={y - h} width={size} height={size} rx={size * 0.12} fill="#111823" stroke={edge} strokeWidth={2.2} />
      <path d={grid} stroke={MAPC} strokeOpacity={0.25} strokeWidth={1.2} />
      <circle cx={x} cy={y} r={size * 0.08} fill={INK} opacity={0.5} />
    </g>
  );
}

/** Line 8: mostly indoor rooms feed another model; its street-scene score on a 0–100 axis: before (pale), after ten passes
 *  (teal, arriving on "cost" at the old height and dropping 9.8 points, the lost piece left in coral), and ten passes with
 *  a slower teacher (teal, a coral sliver of 0.8). */
function DriftScene({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const o = n(scene.drift) * (1 - n(scene.out8));
  const feed = n(scene.feed);
  const before = n(scene.stBefore);
  const after = n(scene.stAfter);
  const gentle = n(scene.stGentle);
  const ten = n(scene.ten);
  const top = (v: number) => ST.base - v * ST.per;
  const W = 56;
  const B0 = 38.75;
  const SLOW = 37.96; // Table 86: teacher momentum 0.9999
  const bars = [
    { now: B0 * before, o: before, p: before, color: PALE, name: ['before'], shown: '38.8' },
    { now: lerp(B0, 28.99, after), o: n(scene.stAfterIn), p: after, color: TEACH, name: ['after', 'ten passes'], shown: '29.0' },
    { now: SLOW * gentle, o: gentle, p: gentle, color: TEACH, name: ['ten passes,', 'slower teacher'], shown: '38.0' },
  ];
  return (
    <g opacity={o}>
      {/* the row of indoor rooms, feeding in on the left */}
      <line x1={70} x2={500} y1={340} y2={340} stroke={MAPC} strokeOpacity={0.35} strokeWidth={2} />
      {Array.from({ length: 4 }, (_, i) => {
        const f = (feed * 2.2 + i / 4) % 1;
        const x = lerp(90, 470, f);
        const fade = span(f, 0, 0.1) * (1 - span(f, 0.8, 1));
        return <IndoorCard key={i} x={x} y={292} o={fade} s={lerp(1, 0.7, f)} />;
      })}
      <Label x={285} y={226} size={28} weight={600} opacity={n(scene.indoorName)}>
        mostly indoor rooms
      </Label>
      <Chip x={560} y={292} size={92} edge={MAPC} />

      {/* the street-scene test, on the same 0–100 axis as every other chart in this chapter */}
      <Label x={ST.xs[1]} y={118} size={28} weight={600}>
        DINOv3-L, street scenes (100 images)
      </Label>
      <Label x={ST.xs[1]} y={152} size={22} weight={500} color={DIM}>
        paper: Appendix K.3
      </Label>
      <g opacity={clamp(before * 3)}>
        <line x1={ST.axis} x2={ST.axis} y1={top(100)} y2={ST.base} stroke={MAPC} strokeOpacity={0.6} strokeWidth={2} />
        <line x1={ST.axis - 6} x2={ST.axis} y1={top(100)} y2={top(100)} stroke={MAPC} strokeOpacity={0.6} strokeWidth={2} />
        <Label x={ST.axis - 12} y={top(100) + 7} size={20} weight={500} color={DIM} anchor="end">
          100
        </Label>
        <Label x={ST.axis - 12} y={ST.base + 7} size={20} weight={500} color={DIM} anchor="end">
          0
        </Label>
      </g>
      <line x1={ST.axis} x2={ST.xs[2] + 70} y1={ST.base} y2={ST.base} stroke={MAPC} strokeOpacity={0.6} strokeWidth={2} />
      {bars.map((b, i) => {
        const x = ST.xs[i];
        const lost = i === 0 ? 0 : i === 1 ? B0 - b.now : (B0 - SLOW) * gentle;
        return (
          <g key={i} opacity={clamp(b.o * 3)}>
            {b.now > 0.05 && <rect x={x - W / 2} y={top(b.now)} width={W} height={b.now * ST.per} rx={6} fill={b.color} />}
            {lost > 0.02 && <rect x={x - W / 2} y={top(b.now + lost)} width={W} height={lost * ST.per} rx={3} fill={STUD} />}
            <Label x={x + W / 2 + 8} y={top(b.now) + 8} size={24} weight={700} color={b.color} anchor="start" opacity={clamp(b.p * 2.5 - 1.5)}>
              {b.shown}
            </Label>
            {b.name.map((line, k) => (
              <Label key={k} x={x} y={ST.base + 32 + k * 25} size={22} weight={k === 0 ? 600 : 500} color={b.color}>
                {line}
              </Label>
            ))}
          </g>
        );
      })}
      {/* what each bar lost, over its coral piece */}
      <Label x={ST.xs[1]} y={top(B0) - 14} size={24} weight={700} color={STUD} opacity={ten}>
        9.8 lost
      </Label>
      <Label x={ST.xs[2]} y={top(B0) - 14} size={24} weight={700} color={STUD} opacity={n(scene.underOne)}>
        0.8 lost
      </Label>
      <Label x={ST.xs[2] + 110} y={ST.base + 96} size={22} weight={500} anchor="end" opacity={n(scene.slowNote)}>
        chapter 2’s teacher, made slower: 0.996 to 0.9999
      </Label>
    </g>
  );
}

function IndoorCard({ x, y, o, s }: { x: number; y: number; o: number; s: number }) {
  if (o <= 0.001) return null;
  return (
    <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-56} y={-40} width={112} height={80} rx={6} fill="#121a26" stroke={MAPC} strokeOpacity={0.85} strokeWidth={1.6} />
      <path d="M-34 -24 L-18 -12 L-18 16 L-34 28 M34 -24 L18 -12 L18 16 L34 28 M-18 -12 H18 M-18 16 H18" fill="none" stroke={INK} strokeOpacity={0.75} strokeWidth={1.6} />
      <rect x={-8} y={-6} width={16} height={12} fill="none" stroke={AMBER} strokeWidth={1.6} />
    </g>
  );
}

/** Line 9 (before is pale, after is teal, what was lost is coral): chapter 1's bars as pale ghosts (43 and 29, a third
 *  lost) beside the new teal ones (48 and 47, a few percent lost). */
function Verdict({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const o = n(scene.ghosts) * (1 - n(scene.out9));
  const solid = n(scene.solid);
  const third = n(scene.third);
  const few = n(scene.few);
  const xs = [890, 965, 1090, 1165];
  const top = (v: number) => BASE - v * PER;
  return (
    <g opacity={o}>
      <line x1={xs[0] - 30} x2={xs[3] + 30} y1={BASE} y2={BASE} stroke={MAPC} strokeOpacity={0.6} strokeWidth={2} />
      {/* ghosts of chapter 1 */}
      {[43.26, 28.88].map((v, i) => (
        <g key={`g${i}`}>
          <rect x={xs[i] - 16} y={top(v)} width={32} height={v * PER} rx={10} fill={PALE} fillOpacity={0.16} stroke={PALE} strokeOpacity={0.7} strokeWidth={1.8} strokeDasharray="6 5" />
          <Label x={xs[i]} y={top(v) - 12} size={24} weight={600} color={PALE}>
            {i === 0 ? '43' : '29'}
          </Label>
        </g>
      ))}
      {/* after training */}
      {[48.18, 46.69].map((v, i) => (
        <g key={`s${i}`} opacity={clamp(solid * 3)}>
          <ScoreBar x={xs[i + 2]} base={BASE} perPoint={PER} value={v * solid} full={0} track={false} color={TEACH} width={32} />
          <Label x={xs[i + 2]} y={top(v * solid) - 12} size={24} weight={600} color={TEACH} opacity={clamp(solid * 2 - 1)}>
            {i === 0 ? '48' : '47'}
          </Label>
        </g>
      ))}
      {/* each bar named under it: the ghost pair, then the solid pair */}
      {xs.map((x, i) => (
        <Label key={`n${i}`} x={x} y={BASE + 28} size={20} weight={600} color={PALE} opacity={i < 2 ? 1 : clamp(solid * 3)}>
          {i % 2 ? 'tilted' : 'upright'}
        </Label>
      ))}
      <text x={(xs[0] + xs[1]) / 2} y={BASE + 52} textAnchor="middle" fontSize={22} fontFamily={FONT} fontWeight={600} fill={DIM}>
        before
      </text>
      <text x={(xs[2] + xs[3]) / 2} y={BASE + 52} textAnchor="middle" fontSize={22} fontFamily={FONT} fontWeight={600} fill={TEACH} opacity={clamp(solid * 3)}>
        after
      </text>
      <g opacity={third}>
        <path d={`M${xs[1] + 22} ${top(43.26)} h10 V${top(28.88)} h-10`} fill="none" stroke={STUD} strokeWidth={2.5} />
        <Label x={(xs[0] + xs[1]) / 2} y={BASE + 80} size={22} weight={600} color={STUD}>
          a third lost
        </Label>
      </g>
      <g opacity={few}>
        <path d={`M${xs[3] + 22} ${top(48.18)} h10 V${top(46.69)} h-10`} fill="none" stroke={STUD} strokeWidth={2.5} />
        <Label x={(xs[2] + xs[3]) / 2 + 4} y={BASE + 80} size={22} weight={600} color={STUD}>
          a few percent lost
        </Label>
      </g>
    </g>
  );
}

function Clock({ x, y, r, sweep, o }: { x: number; y: number; r: number; sweep: number; o: number }) {
  const a0 = -Math.PI / 2;
  const a1 = a0 + sweep * Math.PI * 2;
  const large = sweep > 0.5 ? 1 : 0;
  const p1 = [x + r * Math.cos(a1), y + r * Math.sin(a1)];
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill="#0b1018" stroke={INK} strokeWidth={2.5} />
      {sweep > 0.002 && <path d={`M${x} ${y} L${x} ${y - r} A ${r} ${r} 0 ${large} 1 ${p1[0]} ${p1[1]} Z`} fill={TEACH} fillOpacity={0.55} />}
      <line x1={x} y1={y} x2={p1[0]} y2={p1[1]} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <circle cx={x} cy={y} r={3.5} fill={INK} />
    </g>
  );
}

/** A small unlabelled panorama with an empty label slot. */
function Pano({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.001) return null;
  return (
    <g opacity={o} transform={`translate(${x} ${y})`}>
      <rect x={-60} y={-30} width={120} height={60} rx={5} fill="#121a26" stroke={MAPC} strokeOpacity={0.85} strokeWidth={1.6} />
      <path d="M-56 -8 Q-38 -18 -20 -8 T16 -8 T52 -8 M-56 12 Q-38 22 -20 12 T16 12 T52 12" fill="none" stroke={INK} strokeOpacity={0.55} strokeWidth={1.4} />
      <rect x={34} y={-50} width={32} height={22} rx={4} fill="#0b1018" stroke={INK} strokeOpacity={0.8} strokeWidth={1.8} strokeDasharray="4 3" />
    </g>
  );
}

export const vizScene = () => scene;

// Code Plays, Video Paints, chapter 4: raters compare the painted window with rivals (37 to 25, then 77–91%), the
// tests stop at how clips look, and the last frame is the painted stranger beside an outlined, untested code column.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AgentDots,
  Brush,
  CAM0,
  CODE,
  COAT,
  CameraGlyph,
  CodeColumn,
  CourtDefs,
  DIMTXT,
  FONT,
  Glow,
  INK,
  KeyCap,
  Label,
  Lamp,
  PAINT,
  Padlock,
  RIVAL,
  STATE,
  STEP,
  TIE,
  TickBox,
  UNTESTED,
  WW,
  Window,
  clamp,
  lerp,
  loopWalker,
  smooth,
  placeAt,
  project,
  winH,
} from './cast';
import type { Actor, Cam, Place } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'code-plays-video-paints-4';

const ONE = placeAt(640, 282, 820);
const L0 = placeAt(345, 236, 530);
const R0 = placeAt(935, 236, 530);
const L1 = placeAt(345, 178, 450);
const R1 = placeAt(935, 178, 450);
const L3 = placeAt(480, 178, 430);
const FOCUS = placeAt(370, 246, 600);
const SHORT = placeAt(370, 196, 560);
const ASK = placeAt(640, 318, 540);
const END = placeAt(560, 278, 700);

const walker = loopWalker(0.24);
const LEFT = -Math.PI / 2;
const LOCKC = '#f0d9a0'; // the door's padlock, as in chapter 1

// the first test, drawn to scale and in the windows' order: 25 preferred SolarRenderer, 27 ties, 37 preferred Vidu, of 89
const BAR = { x: 140, y: 384, w: 1000, h: 86 };
const U = BAR.w / 89;
// the first test's cases: a small stack of block clips between the two panels
const STACK = { x: 597, y: 152, w: 80 };
// the second test: one 0–100% scale; raters preferred Vidu outright (ties not counted) 77% to 91% overall, across all
// four rivals; motion quality 91% to 97%
const SCALE = { x: 120, y: 446, w: 780 };
const pctX = (v: number) => SCALE.x + (SCALE.w * v) / 100;
const BR_CX = (pctX(77) + pctX(91)) / 2;
// the four rivals as one group under the bracket, each with the controls it took (Section 6.4)
const RIVALS: [string, string][] = [
  ['Happy Oyster, Genie 4: keys + camera', '#8f9cb8'],
  ['Hy-Nomas: camera path', '#8f9cb8'],
  ['LingBot World 2.0: keys', '#8f9cb8'],
  ["Vidu's game: WASD keys", PAINT],
];
// the motion test: the same short walk, looping, in both windows
const LOOP_AT = voice.at(4) + 0.5;
const LOOP_P = 2.4;
const LOOP_X = 1.3;
// the question's right-hand column in line 7, and where it all goes in line 8
const RX = 1066;
const TAG_Y = 120;
const COL7 = { x: RX - 60, y: 186 };
// line 8: the open question, above the card's right end, beside the last frame
const OQ = { x: 1090, y: 372, w: 276, h: 104 };
// line 2: the world model's labels, under its starting picture and the imagined frames that run on from it
const WM_Y = 294;
const WM_PIC = { x: 690, w: 150 };
const IM_W = 96;
const IM_H = 54;
const IMAGINED = [864, 982, 1100];
const KEYS_X = 790;
const CAMP_X = 1090;
// the code panel the tests never reached
const PANEL = { x: 732, y: 92, w: 488, h: 412 };
const COLX = 772;
const COLY = 128;
// the two short clips, to scale: 40 px a second
const SEC = 40;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const lp = tl.channel<Place>('lp', ONE);
  const rp = tl.channel<Place>('rp', ONE);
  const arc = tl.channel('arc', 0);
  const rivalO = tl.channel('rivalO', 0);
  const leftPaint = tl.channel('leftPaint', 8);
  const sx = tl.channel('sx', 3.1);
  const sz = tl.channel('sz', 6.8);
  const sh = tl.channel('sh', -Math.PI * 0.8);
  const sphase = tl.channel('sphase', 0);
  const sstride = tl.channel('sstride', 0);

  // ── 0: two clips, one from Vidu and one from a rival, in shuffled order; pick one, or call it a tie
  const sideAt = voice.on(0, 'compare');
  tl.tween(lp, L0, { at: sideAt, dur: 0.9, ease: ease.move });
  tl.tween(rp, L0, { at: sideAt, dur: 0.01, ease: ease.linear });
  tl.tween(rp, R0, { at: sideAt, dur: 0.9, ease: ease.move });
  tl.tween(rivalO, 1, { at: sideAt, dur: 0.5, ease: ease.enter });
  // the two swap places: which side a clip sat on told the raters nothing
  const swapAt = sideAt + 1.0;
  tl.tween(lp, R0, { at: swapAt, dur: 1.1, ease: ease.move });
  tl.tween(rp, L0, { at: swapAt, dur: 1.1, ease: ease.move });
  tl.tween(arc, 1, { at: swapAt, dur: 1.1, ease: ease.move });
  // who rated, and how: experts, clips without names, sides shuffled; small, under the panels, for the line
  const shuffled = tl.channel('shuffled', 0);
  tl.tween(shuffled, 1, { at: swapAt, dur: 0.4, ease: ease.enter });
  tl.tween(shuffled, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  const chips = tl.channel('chips', 0);
  tl.tween(chips, 1, { at: voice.on(0, 'Vidu'), dur: 0.5, ease: ease.enter });
  const chipR = tl.channel('chipR', 0);
  tl.tween(chipR, 1, { at: voice.on(0, 'rival'), dur: 0.5, ease: ease.enter });
  const chipT = tl.channel('chipT', 0);
  tl.tween(chipT, 1, { at: voice.on(0, 'or called'), dur: 0.5, ease: ease.enter });
  const pickV = tl.channel('pickV', 0);
  tl.tween(pickV, 1, { at: voice.on(0, 'liked more'), dur: 0.25, ease: ease.enter });
  tl.tween(pickV, 0, { at: voice.on(0, 'liked more') + 0.6, dur: 0.4, ease: ease.enter });
  const pickT = tl.channel('pickT', 0);
  tl.tween(pickT, 1, { at: voice.on(0, 'tie'), dur: 0.25, ease: ease.enter });
  tl.tween(pickT, 0, { at: voice.on(0, 'tie') + 0.7, dur: 0.4, ease: ease.enter });

  // ── 1: the first test was the painting step alone: 89 clips, Vidu 37, SolarRenderer 25, 27 ties. The brush, the
  // painter, comes up on "painting step" and glows on it
  const brush = tl.channel('brush', 0);
  const brushGlow = tl.channel('brushGlow', 0);
  const painter1 = voice.on(1, 'painting step');
  tl.tween(brush, 1, { at: painter1 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(brushGlow, 1, { at: painter1, dur: 0.3, ease: ease.enter });
  tl.tween(brushGlow, 0, { at: painter1 + 1.1, dur: 0.6, ease: ease.enter });
  const overAt = voice.on(1, 'Over');
  for (const c of [chips, chipR, chipT]) tl.tween(c, 0, { at: overAt - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lp, R1, { at: overAt, dur: 1.0, ease: ease.move });
  tl.tween(rp, L1, { at: overAt, dur: 1.0, ease: ease.move });
  const titles = tl.channel('titles', 0);
  tl.tween(titles, 1, { at: overAt + 0.6, dur: 0.5, ease: ease.enter });
  // on "eighty-nine clips" the bar comes up, and so does the stack of block clips that feeds both panels, named for
  // where its cases came from
  const bar = tl.channel('bar', 0);
  tl.tween(bar, 1, { at: voice.on(1, 'eighty-nine'), dur: 0.5, ease: ease.enter });
  const stack = tl.channel('stack', 0);
  // (once the two panels have settled, on "clips")
  tl.tween(stack, 1, { at: Math.max(voice.on(1, 'clips'), overAt + 1.0), dur: 0.4, ease: ease.enter });
  const v37 = tl.channel('v37', 0);
  tl.tween(v37, 1, { at: voice.on(1, 'thirty-seven'), dur: 0.8, ease: ease.move });
  const r25 = tl.channel('r25', 0);
  tl.tween(r25, 1, { at: voice.on(1, 'twenty-five'), dur: 0.8, ease: ease.move });
  // "called the rest ties": the gray segment fills in, "27 ties" lands on "ties", and under the bar how close it was
  const ties = tl.channel('ties', 0);
  tl.tween(ties, 1, { at: voice.on(1, 'called'), dur: 0.7, ease: ease.enter });
  const tiesL = tl.channel('tiesL', 0);
  tl.tween(tiesL, 1, { at: voice.on(1, 'ties'), dur: 0.35, ease: ease.enter });
  const even = tl.channel('even', 0);
  tl.tween(even, 1, { at: voice.on(1, 'ties') + 0.1, dur: 0.4, ease: ease.enter });

  // ── 2: ten-second clips against world models. The first test's bar holds into the line's first words, so its last
  // note can be read, and goes before anything new comes up
  for (const c of [titles, brush]) tl.tween(c, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(stack, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  for (const c of [bar, even]) tl.tween(c, 0, { at: voice.on(2, 'ten-second') - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(rivalO, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(lp, L1, { at: voice.at(2) + 0.3, dur: 1.1, ease: ease.move });
  const tenS = tl.channel('tenS', 0);
  tl.tween(tenS, 1, { at: voice.on(2, 'ten-second'), dur: 0.5, ease: ease.enter });
  const wm = tl.channel('wm', 0);
  tl.tween(wm, 1, { at: voice.on(2, 'world models'), dur: 0.6, ease: ease.enter });
  const halo = tl.channel('halo', 0);
  tl.tween(halo, 1, { at: voice.on(2, 'imagine'), dur: 1.6, ease: ease.move });
  const gameT = tl.channel('gameT', 0);
  tl.tween(gameT, 1, { at: voice.on(2, 'ten-second'), dur: 0.5, ease: ease.enter });
  const keys = tl.channel('keys', 0);
  tl.tween(keys, 1, { at: voice.on(2, 'controls'), dur: 0.4, ease: ease.pop });
  const campath = tl.channel('campath', 0);
  tl.tween(campath, 1, { at: voice.on(2, 'camera paths'), dur: 0.6, ease: ease.draw });

  // ── 3: Vidu's side: code, blocks, paint. One scale: 77 to 91 percent, depending on the rival
  for (const c of [wm, keys, campath, halo]) tl.tween(c, 0, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(lp, L3, { at: voice.at(3), dur: 0.9, ease: ease.move });
  const labSide = tl.channel('labSide', 0);
  tl.tween(labSide, 1, { at: voice.at(3), dur: 0.9, ease: ease.move });
  const code = tl.channel('code', 0);
  tl.tween(code, 1, { at: voice.on(3, 'wrote'), dur: 0.9, ease: ease.linear });
  tl.tween(leftPaint, 0, { at: voice.on(3, 'low-poly'), dur: 0.5, ease: ease.enter });
  const drawnAt = voice.on(3, 'drawn');
  for (let i = 0; i < 8; i++) tl.tween(leftPaint, i + 1, { at: drawnAt + i * 0.16, dur: 0.17, ease: ease.linear });
  const painter3 = voice.on(3, 'painter');
  tl.tween(brush, 1, { at: drawnAt - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(brushGlow, 1, { at: painter3, dur: 0.3, ease: ease.enter });
  tl.tween(brushGlow, 0, { at: painter3 + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(brush, 0, { at: drawnAt + 1.7, dur: 0.5, ease: ease.enter });
  const tenPulse = tl.channel('tenPulse', 0);
  tl.tween(tenPulse, 1, { at: voice.on(3, 'thirty-five'), dur: 0.25, ease: ease.enter });
  tl.tween(tenPulse, 0, { at: voice.on(3, 'thirty-five') + 0.8, dur: 0.5, ease: ease.enter });
  const scale = tl.channel('scale', 0);
  // the scale arrives with the first thing on it, the bracket's low end
  tl.tween(scale, 1, { at: voice.on(3, 'seventy-seven') - 0.25, dur: 0.5, ease: ease.enter });
  const lo = tl.channel('lo', 0);
  tl.tween(lo, 1, { at: voice.on(3, 'seventy-seven'), dur: 0.6, ease: ease.pop });
  const hi = tl.channel('hi', 0);
  tl.tween(hi, 1, { at: voice.on(3, 'ninety-one'), dur: 0.8, ease: ease.move });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: voice.on(3, 'depending'), dur: 1.2, ease: ease.linear });

  // ── 4: motion quality scored highest: the same walk loops in both windows; the rival's figure slides stiff-legged,
  // its head twitching; Vidu's swings its legs and arms and bobs with each step. The scale and the rivals stay below.
  for (const c of [tenS, gameT]) tl.tween(c, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  const loopOn = tl.channel('loopOn', 0);
  tl.set(loopOn, 1, LOOP_AT);
  tl.set(loopOn, 0, voice.at(5) + 0.4);
  const mq = tl.channel('mq', 0);
  tl.tween(mq, 1, { at: voice.on(4, 'motion quality'), dur: 0.5, ease: ease.enter });
  const nums = tl.channel('nums', 1); // the overall bracket keeps its ends, 77 and 91, through the motion line
  tl.tween(code, 2, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(lp, L1, { at: voice.at(4), dur: 0.9, ease: ease.move });
  tl.tween(rp, R1, { at: voice.at(4), dur: 0.01, ease: ease.linear });
  tl.tween(rivalO, 1, { at: voice.at(4) + 0.4, dur: 0.5, ease: ease.enter });
  const near = tl.channel('near', 0);
  tl.tween(near, 1, { at: voice.at(4) + 0.2, dur: 1.2, ease: ease.move });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: voice.at(4) + 0.8, dur: 0.5, ease: ease.enter });
  const motion = tl.channel('motion', 0);
  tl.tween(motion, 1, { at: voice.on(4, 'ninety-one'), dur: 0.7, ease: ease.move });
  // the rivals' list has been up since "depending on the rival"; it goes well before the motion bracket arrives, so the
  // two moving clips, the scale's title and the brackets stand alone
  const rows = tl.channel('rows', 1);
  tl.tween(rows, 0, { at: voice.on(4, 'motion quality') - 0.35, dur: 0.5, ease: ease.enter });

  // ── 5: the limit: the tests judged only how clips look. The code panel holds what they never checked
  for (const c of [motion, rivalO, example, scale, names, mq]) tl.tween(c, 0, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(near, 0, { at: voice.at(5), dur: 1.2, ease: ease.move });
  tl.tween(lp, FOCUS, { at: voice.at(5) + 0.2, dur: 1.3, ease: ease.move });
  const looks = tl.channel('looks', 0);
  tl.tween(looks, 1, { at: voice.on(5, 'how clips look'), dur: 0.5, ease: ease.pop });
  const col = tl.channel('col', 0);
  tl.tween(col, 1, { at: voice.on(5, 'These tests'), dur: 0.6, ease: ease.enter });
  const panel = tl.channel('panel', 0);
  tl.tween(panel, 1, { at: voice.on(5, 'code changes') - 0.3, dur: 0.9, ease: ease.draw });
  const row1 = tl.channel('row1', 0);
  tl.tween(row1, 1, { at: voice.on(5, 'code changes'), dur: 0.5, ease: ease.pop });
  const row2 = tl.channel('row2', 0);
  tl.tween(row2, 1, { at: voice.on(5, 'rules are right'), dur: 0.5, ease: ease.pop });
  const row3 = tl.channel('row3', 0);
  tl.tween(row3, 1, { at: voice.on(5, 'memory survives'), dur: 0.5, ease: ease.pop });

  // ── 6: and short: a 5 s strip and a 10 s strip; the not-tested box stays beside them as it was
  tl.tween(looks, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(lp, SHORT, { at: voice.at(6), dur: 1.0, ease: ease.move });
  const strip5 = tl.channel('strip5', 0);
  tl.tween(strip5, 1, { at: voice.on(6, 'five'), dur: 0.5, ease: ease.move });
  const strip10 = tl.channel('strip10', 0);
  tl.tween(strip10, 1, { at: voice.on(6, 'ten'), dur: 0.8, ease: ease.move });

  // ── 7: back to the question. The design keeps rules and memory outside the video model; both tests ticked, and in
  // the first one rival a hair steadier; both scored only how clips look. The code column stays solid throughout. The
  // painter's tag and its brush are not in this line: the window itself is the video model
  for (const c of [strip5, strip10, row1, row2, row3, panel, col]) tl.tween(c, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  const steadyAt = voice.on(7, 'in the first');
  const onlyLookAt = voice.on(7, 'only how clips look');
  tl.tween(lp, ASK, { at: voice.at(7) + 0.2, dur: 1.2, ease: ease.move });
  const tags = tl.channel('tags', 0); // the right tag, "outside it"
  tl.tween(tags, 1, { at: voice.on(7, 'question'), dur: 0.5, ease: ease.pop });
  const keepsAt = voice.on(7, 'keeps rules and memory outside') - 0.1;
  const side = tl.channel('side', 0);
  tl.tween(side, 1, { at: keepsAt, dur: 0.5, ease: ease.enter });
  const outLit = tl.channel('outLit', 0);
  tl.tween(outLit, 1, { at: keepsAt, dur: 0.4, ease: ease.enter });
  const tagV = tl.channel('tagV', 0); // the painter's tag: not shown in this line any more
  // one tick for each test, under the window
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(7, 'led overall') - 0.1, dur: 0.6, ease: ease.linear });
  // how steady the picture stays, test 1 only: a small panel under the first tick, two named bars and a hairline at
  // 0.5; it goes on "only how clips look", as the bracket around the window lights
  const steady = tl.channel('steady', 0);
  tl.tween(steady, 1, { at: steadyAt, dur: 0.7, ease: ease.move });
  const steadyO = tl.channel('steadyO', 0);
  tl.tween(steadyO, 1, { at: steadyAt, dur: 0.4, ease: ease.enter });
  tl.tween(steadyO, 0, { at: onlyLookAt, dur: 0.5, ease: ease.enter });
  // what they scored: a bracket around the painted window only
  const looksBr = tl.channel('looksBr', 0);
  tl.tween(looksBr, 1, { at: onlyLookAt, dur: 0.8, ease: ease.draw });
  // the stranger walks into the middle while it is answered; the player steps aside
  tl.tween(sh, LEFT, { at: voice.at(7) + 1.0, dur: 0.5, ease: ease.move });
  tl.tween(sx, 0.45, { at: voice.at(7) + 1.4, dur: 3.2, ease: ease.move });
  tl.tween(sz, 4.9, { at: voice.at(7) + 1.4, dur: 3.2, ease: ease.move });
  tl.tween(sphase, 3.0 * STEP, { at: voice.at(7) + 1.4, dur: 3.2, ease: ease.move });
  tl.tween(sstride, 1, { at: voice.at(7) + 1.4, dur: 0.3, ease: ease.enter });
  tl.tween(sstride, 0, { at: voice.at(7) + 4.3, dur: 0.3, ease: ease.enter });
  tl.tween(sh, -Math.PI, { at: voice.at(7) + 4.4, dur: 0.8, ease: ease.move });
  const aside = tl.channel('aside', 0);
  tl.tween(aside, 1, { at: voice.at(7) + 0.6, dur: 2.4, ease: ease.move });

  // ── 8: the last frame: the painted stranger, the dotted code beside it, and a three-part card
  // the dotted outline goes (the code column is solid again); the open question stays, above the card
  for (const c of [tags, ticks, looksBr]) tl.tween(c, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  const qMove = tl.channel('qMove', 0);
  tl.tween(qMove, 1, { at: voice.at(8), dur: 1.2, ease: ease.move });
  tl.tween(lp, END, { at: voice.at(8), dur: 1.2, ease: ease.move });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.at(8) + 0.1, dur: 0.6, ease: ease.enter });
  const codeAt8 = voice.on(8, 'Code defines') - 0.1;
  const agentsAt8 = voice.on(8, 'agents play') - 0.1;
  const videoAt8 = voice.on(8, 'video paints it') - 0.1;
  const rulesLit = tl.channel('rulesLit', 0); // the code column glows
  tl.tween(rulesLit, 1, { at: codeAt8, dur: 0.5, ease: ease.enter });
  const coatGlow = tl.channel('coatGlow', 0); // the stranger glows softly
  tl.tween(coatGlow, 0.7, { at: agentsAt8, dur: 0.6, ease: ease.enter });
  const paintGlow = tl.channel('paintGlow', 0); // the painted window glows
  tl.tween(paintGlow, 1, { at: videoAt8, dur: 0.6, ease: ease.enter });
  // the line-7 labels (code, agents, the painter's tag) slide into the card's three slots, quiet; each lights on its words
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.at(8), dur: 1.2, ease: ease.move });
  const part1 = tl.channel('part1', 0);
  tl.tween(part1, 1, { at: codeAt8, dur: 0.5, ease: ease.enter });
  const part2 = tl.channel('part2', 0);
  tl.tween(part2, 1, { at: agentsAt8, dur: 0.5, ease: ease.enter });
  const part3 = tl.channel('part3', 0);
  tl.tween(part3, 1, { at: videoAt8, dur: 0.5, ease: ease.enter });
  const footer = tl.channel('footer', 0);
  tl.tween(footer, 1, { at: voice.on(8, 'video paints it'), dur: 0.6, ease: ease.enter });
  // the book closes on its question: on "better game" a dotted box above the card asks it; on "still open", "open"
  // lights in it
  const openQ = tl.channel('openQ', 0);
  tl.tween(openQ, 1, { at: voice.on(8, 'better game') - 0.1, dur: 0.5, ease: ease.enter });
  const openLit = tl.channel('openLit', 0);
  tl.tween(openLit, 1, { at: voice.on(8, 'still open'), dur: 0.4, ease: ease.pop });

  return {
    tl,
    clock,
    lp,
    rp,
    arc,
    rivalO,
    leftPaint,
    sx,
    sz,
    sh,
    sphase,
    sstride,
    shuffled,
    chips,
    chipR,
    chipT,
    pickV,
    pickT,
    brush,
    brushGlow,
    titles,
    bar,
    v37,
    r25,
    ties,
    tiesL,
    even,
    stack,
    tenS,
    tenPulse,
    wm,
    halo,
    keys,
    campath,
    code,
    scale,
    lo,
    hi,
    names,
    nums,
    near,
    example,
    motion,
    looks,
    col,
    panel,
    row1,
    row2,
    row3,
    strip5,
    strip10,
    openQ,
    openLit,
    steady,
    steadyO,
    qMove,
    footer,
    fly,
    gameT,
    labSide,
    loopOn,
    mq,
    rows,
    tags,
    tagV,
    side,
    outLit,
    ticks,
    looksBr,
    aside,
    card,
    rulesLit,
    coatGlow,
    paintGlow,
    part1,
    part2,
    part3,
  };
}
const scene = buildScene();

// the closing card: three parts, centred under the last frame
const CARD_W = 1000;
const CARD_PARTS: [string, string, number][] = [
  ['Code: how it works', CODE, -359],
  ['Agents: state + characters', STATE, -13],
  ['Video: the painter', PAINT, 333],
];
const CARD_DIVIDERS = [-213, 187];
const CARD_Y = END.y + winH(END.w) + 16;
// line 7: the painter's tag, dim and apart from the window; the two ticks under the window
const VT = { x: 180, y: ASK.y + 40 };
const TICKS: [string, number][] = [
  ['test 1: painting alone', 300],
  ['test 2: a coded game, painted', 652],
];
// under the first tick only: steadiness in test 1, ties split evenly: Invoker-Render 0.506, Vidu 0.494, and 0.5 even
const STEADY = { x: 112, y: ASK.y + winH(ASK.w) + 60, w: 492, h: 80 };
const MARK_X = 342; // where the two bars start; their names end just left of it
const MARK_W = 360; // a bar's length for a rate of 1
const smoothU = (u: number) => smooth(clamp(u));

function Chip({ x, y, text, color, o, lit }: { x: number; y: number; text: string; color: string; o: number; lit: number }) {
  if (o <= 0) return null;
  const w = text.length * 16 + 44;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${1 + lit * 0.12})`}>
      {lit > 0 ? <rect x={-w / 2 - 10} y={-32} width={w + 20} height={64} rx={32} fill={color} opacity={0.2 * lit} /> : null}
      <rect x={-w / 2} y={-24} width={w} height={48} rx={24} fill={lit > 0.5 ? color : '#141821'} stroke={color} strokeWidth={2.5} />
      <Label x={0} y={10} size={28} color={lit > 0.5 ? '#14161c' : color}>
        {text}
      </Label>
    </g>
  );
}

/** A small pill label, readable over any picture. */
function Pill({ x, y, text, color, o, size = 24, glow = 0 }: { x: number; y: number; text: string; color: string; o: number; size?: number; glow?: number }) {
  if (o <= 0) return null;
  const w = text.length * size * 0.56 + 30;
  return (
    <g opacity={o}>
      {glow > 0 ? <rect x={x - w / 2 - 8} y={y - size * 0.95 - 8} width={w + 16} height={size * 1.45 + 16} rx={size * 0.72 + 8} fill={color} opacity={0.25 * glow} /> : null}
      <rect x={x - w / 2} y={y - size * 0.95} width={w} height={size * 1.45} rx={size * 0.72} fill="#11141b" fillOpacity={0.9} stroke={color} strokeWidth={2} />
      <Label x={x} y={y} size={size} color={color}>
        {text}
      </Label>
    </g>
  );
}

/** A big tag, as in chapter 1's question. */
function Tag({ x, y, text, color, fill, o, lit = 0 }: { x: number; y: number; text: string; color: string; fill: string; o: number; lit?: number }) {
  if (o <= 0) return null;
  const w = text.length * 16 + 52;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${1 + lit * 0.1})`}>
      {lit > 0 ? <rect x={-w / 2 - 14} y={-42} width={w + 28} height={84} rx={42} fill={color} opacity={0.16 * lit} /> : null}
      <rect x={-w / 2} y={-30} width={w} height={60} rx={30} fill={fill} stroke={color} strokeWidth={2.5 + lit * 1.5} />
      <Label x={0} y={10} size={28} color={color}>
        {text}
      </Label>
    </g>
  );
}

/** A strip of film frames, `secs` long at SEC px a second. */
function Strip({ x, y, secs, p, label }: { x: number; y: number; secs: number; p: number; label: string }) {
  if (p <= 0) return null;
  const w = secs * SEC * p;
  return (
    <g opacity={clamp(p * 3)}>
      <rect x={x} y={y} width={w} height={40} rx={5} fill="#3a2219" stroke={PAINT} strokeWidth={2} />
      {Array.from({ length: Math.floor(secs * p) }, (_, i) => (
        <rect key={i} x={x + i * SEC + 5} y={y + 8} width={SEC - 10} height={24} rx={3} fill={PAINT} opacity={0.55} />
      ))}
      <Label x={x + w + 14} y={y + 30} size={28} anchor="start" color={INK} o={clamp(p * 2 - 1)}>
        {label}
      </Label>
    </g>
  );
}

/** Chapter 1's locked door, small: memory that has to survive a change of scene. */
function DoorIcon({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      <rect x={x - 15} y={y - 22} width={30} height={44} rx={3} fill={LOCKC} fillOpacity={0.12} stroke={LOCKC} strokeWidth={2.2} />
      <Padlock x={x + 4} y={y + 2} s={0.42} color={LOCKC} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  // the clock everything drifts by (the camera's sway, the walk, the charcoal's boil) stops on the book's last word,
  // so nothing moves in the quiet after it
  const t = Math.min(s.get(scene.clock), voice.end(8));
  const near = s.get(scene.near);
  // in the motion test the camera comes down and in, so the walking legs are big enough to judge
  const cam: Cam = {
    ...CAM0,
    x: CAM0.x + Math.sin(t * 0.3) * 0.25 * (1 - near),
    y: lerp(CAM0.y, 1.6, near),
    z: lerp(CAM0.z, -1.4, near),
    pitch: lerp(CAM0.pitch, 0.08, near),
    yaw: Math.sin(t * 0.2) * 0.014,
  };
  const walking = walker(t);
  const au = s.get(scene.aside);
  const player: Actor = {
    ...walking,
    x: walking.x + (-2.4 - walking.x) * au,
    z: walking.z + (3.5 - walking.z) * au,
    heading: walking.heading + (0.35 - walking.heading) * au,
    stride: walking.stride * (1 - au),
  };
  const stranger: Actor = { x: s.get(scene.sx), z: s.get(scene.sz), heading: s.get(scene.sh), phase: s.get(scene.sphase), stride: s.get(scene.sstride) };
  const view = { cam, player, stranger };

  // the motion test: the same short walk loops in both windows. Vidu's figure swings its legs, its arms swing
  // opposite and its body bobs with each step; the rival's slides with stiff legs, its head twitching every few frames.
  const loopOn = s.get(scene.loopOn) > 0.5;
  const lu = (((t - LOOP_AT) % LOOP_P) + LOOP_P) % LOOP_P / LOOP_P;
  const lx = lerp(-LOOP_X, LOOP_X, lu);
  const lphase = lu * 2 * LOOP_X * STEP;
  const twitch = [0.09, -0.08, 0, 0.07, -0.09, 0][Math.floor(t * 9) % 6];
  const vPlayer: Actor = loopOn ? { x: lx, z: 3.0, heading: Math.PI / 2, phase: lphase, stride: 1.1, bob: 2.6 } : player;
  const rPlayer: Actor = loopOn ? { x: lx, z: 3.0, heading: Math.PI / 2, phase: lphase * 0.25, stride: 0.07, bob: 0, headJitter: twitch } : player;
  const rView = { cam, player: rPlayer, stranger };
  const vView = { cam, player: vPlayer, stranger };

  const lp0 = s.get(scene.lp);
  const rp0 = s.get(scene.rp);
  // while the two swap places, one passes above and the other below
  const lift = Math.sin(Math.PI * s.get(scene.arc)) * 70;
  const lp = { ...lp0, y: lp0.y - lift };
  const rp = { ...rp0, y: rp0.y + lift };
  const lh = winH(lp.w);
  const rh = winH(rp.w);
  const rivalO = s.get(scene.rivalO);

  // the first bar
  const bar = s.get(scene.bar);
  const v37 = s.get(scene.v37);
  const r25 = s.get(scene.r25);
  const ties = s.get(scene.ties);
  const tiesL = s.get(scene.tiesL);
  const stackO = s.get(scene.stack);

  // world model halo
  const wm = s.get(scene.wm);
  const halo = s.get(scene.halo);
  const wmC = { x: R1.x + R1.w / 2, y: R1.y + winH(R1.w) / 2 };
  // the left panel's two labels: under the window in line 2, beside it in line 3
  const labSide = s.get(scene.labSide);
  const labX = lerp(lp.x + lp.w / 2 - 135, L3.x + L3.w + 30, labSide);
  const labY = lerp(lp.y + lh + 40, 150, labSide);

  const code = s.get(scene.code);
  const codeO = code <= 1 ? clamp(code * 3) : clamp(2 - code);

  // the brush rides the wash front while the window is painted; otherwise it rests in the window's top right corner
  const paintNow = s.get(scene.leftPaint);
  const edgeX = paintNow < 8 ? lp.x + (paintNow / 8) * lp.w : lp.x + lp.w - 56;
  const brushO = s.get(scene.brush);
  const brushGlow = s.get(scene.brushGlow);
  const tags = s.get(scene.tags);
  // in the last lines the brush sits under the "video model" tag instead
  const askBrush = tags > 0 || t > voice.at(7);

  // the percent scale
  const scale = s.get(scene.scale);
  const lo = s.get(scene.lo);
  const hi = s.get(scene.hi);
  const nums = s.get(scene.nums);
  const motion = s.get(scene.motion);

  // the code panel
  const col = s.get(scene.col);
  const panel = s.get(scene.panel);

  // the last question's right side
  const side = s.get(scene.side);
  const tagV = s.get(scene.tagV);
  const ticks = s.get(scene.ticks);
  const looksBr = s.get(scene.looksBr);
  const rulesLit = s.get(scene.rulesLit);
  const card = s.get(scene.card);
  const openQ = s.get(scene.openQ);
  const openLit = s.get(scene.openLit);
  const steady = s.get(scene.steady);
  const steadyO = s.get(scene.steadyO);
  const qMove = s.get(scene.qMove);
  // the code column: solid once it is named, and solid to the end, beside the last frame in line 8
  const barsO = Math.max(side * tags, card);
  const qcx = lerp(COL7.x, END.x + END.w + 40, qMove);
  const qcy = lerp(COL7.y, END.y + 70, qMove);
  const slotX = (i: number) => END.x + END.w / 2 + CARD_PARTS[i][2];
  const fly = smoothU(s.get(scene.fly));
  const parts = [s.get(scene.part1), s.get(scene.part2), s.get(scene.part3)];
  // in line 7 each part is named beside its thing (the painter has its own tag); in line 8 those names fade out where
  // they are as the card's three slots fade in, quiet, and each slot lights on its words
  const sideLabels: [string, number][] = [
    ['code: how it works', COL7.y + 118],
    ['agents: state + characters', COL7.y + 228],
  ];

  // the stranger's coat, in window units, for the last glow
  const coatAt = project(cam, [stranger.x, 1.1, stranger.z]);
  const coatGlow = s.get(scene.coatGlow);

  return (
    <g>
      <CourtDefs id={ID} />
      <Lamp id={ID} x={lp.x + lp.w / 2} y={lp.y + lh / 2} w={lp.w} />
      {/* the rival */}
      <Window id={`${ID}-r`} defs={ID} x={rp.x} y={rp.y} w={rp.w} view={rView} base="rival" opacity={rivalO} wob={t} />
      {/* Vidu's painted window */}
      <Window
        id={`${ID}-l`}
        defs={ID}
        x={lp.x}
        y={lp.y}
        w={lp.w}
        view={vView}
        paint={paintNow}
        edge={paintNow < 8 ? 1 : 0}
        glow={s.get(scene.paintGlow)}
        glowColor={PAINT}
        wob={t * 1.7}
      >
        {coatGlow > 0 ? <Glow x={coatAt.x} y={coatAt.y} r={150 / Math.max(1, coatAt.z / 4)} color={COAT} o={coatGlow * 1.6} /> : null}
      </Window>

      {/* who rated, and how */}
      <Label x={640} y={L0.y + winH(L0.w) + 114} size={22} color={DIMTXT} weight={500} o={s.get(scene.shuffled)}>
        expert raters · clips unnamed, sides shuffled
      </Label>
      {/* the three choices */}
      <Chip x={lp.x + lp.w / 2} y={lp.y + lh + 52} text="Vidu" color={PAINT} o={s.get(scene.chips)} lit={s.get(scene.pickV)} />
      <Chip x={640} y={L0.y + winH(L0.w) + 52} text="tie" color="#9aa1ae" o={s.get(scene.chipT)} lit={s.get(scene.pickT)} />
      <Chip x={rp.x + rp.w / 2} y={rp.y + rh + 52} text="rival" color={RIVAL} o={s.get(scene.chipR)} lit={0} />

      {/* window titles in the first test */}
      <Label x={lp.x + lp.w / 2} y={lp.y - 14} size={26} color={PAINT} o={s.get(scene.titles)}>
        Vidu
      </Label>
      <Label x={rp.x + rp.w / 2} y={rp.y - 14} size={26} color={RIVAL} o={s.get(scene.titles)}>
        rival
      </Label>
      {/* the cases both panels start from: a small stack of block clips between them, feeding each */}
      {stackO > 0 ? (
        <g opacity={stackO}>
          {[2, 1].map((k) => (
            <rect key={k} x={STACK.x + k * 6} y={STACK.y - k * 6} width={STACK.w} height={winH(STACK.w)} rx={4} fill="#1f2430" stroke="#5b6273" strokeWidth={1.5} />
          ))}
          <Window id={`${ID}-stack`} defs={ID} x={STACK.x} y={STACK.y} w={STACK.w} view={view} />
          <g stroke="#8a93a6" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={`M${STACK.x - 6},${STACK.y + winH(STACK.w) / 2}h-14m6,-6l-6,6l6,6`} />
            <path d={`M${STACK.x + STACK.w + 16},${STACK.y + winH(STACK.w) / 2 - 6}h10m-6,-6l6,6l-6,6`} />
          </g>
          <Label x={640} y={R1.y + winH(R1.w) + 34} size={20} color="#c3cad8" weight={500}>
            cases sampled from five 3D game environments
          </Label>
        </g>
      ) : null}

      {/* the first test, to scale, in the windows' order: SolarRenderer 25, tie 27, Vidu 37 */}
      {bar > 0 ? (
        <g opacity={bar}>
          <rect x={BAR.x} y={BAR.y} width={BAR.w} height={BAR.h} rx={12} fill="#1a1e28" stroke="#3a4150" strokeWidth={2} />
          <rect x={BAR.x} y={BAR.y} width={25 * U * r25} height={BAR.h} rx={12} fill={RIVAL} />
          <rect x={BAR.x + 25 * U} y={BAR.y} width={27 * U * ties} height={BAR.h} fill={TIE} opacity={ties} />
          <rect x={BAR.x + BAR.w - 37 * U * v37} y={BAR.y} width={37 * U * v37} height={BAR.h} rx={12} fill={PAINT} />
          <Label x={BAR.x + 25 * U * 0.5} y={BAR.y + BAR.h / 2 + 25} size={70} color="#0e121b" weight={750} o={clamp(r25 * 2 - 0.6)}>
            25
          </Label>
          <text x={BAR.x + 25 * U + 27 * U * 0.5} y={BAR.y + BAR.h / 2 + 25} fontFamily={FONT} fontSize={30} textAnchor="middle" fill={INK} opacity={tiesL}>
            <tspan fontSize={70} fontWeight={750}>
              27
            </tspan>
            <tspan fontSize={30} fontWeight={650} dx={8}>
              ties
            </tspan>
          </text>
          <Label x={BAR.x + BAR.w - 37 * U * 0.5} y={BAR.y + BAR.h / 2 + 25} size={70} color="#2a120a" weight={750} o={clamp(v37 * 2 - 0.6)}>
            37
          </Label>
          <Label x={BAR.x} y={BAR.y - 16} size={26} color={RIVAL} anchor="start" o={clamp(r25 * 2 - 0.6)}>
            SolarRenderer
          </Label>
          <Label x={BAR.x + BAR.w - 37 * U * 0.5} y={BAR.y - 16} size={26} color={PAINT} o={clamp(v37 * 2 - 0.6)}>
            Vidu
          </Label>
          <Label x={640} y={BAR.y + BAR.h + 44} size={28} color={INK}>
            89 clips
          </Label>
          <Label x={640} y={BAR.y + BAR.h + 80} size={22} color="#c3cad8" weight={550} o={s.get(scene.even)}>
            ties split evenly: 0.57 (0.5 = even)
          </Label>
        </g>
      ) : null}

      {/* a world model: one starting picture, and imagined frames running on from it, each fainter than the last */}
      {wm > 0 ? (
        <g opacity={wm}>
          {IMAGINED.map((x, i) => {
            const u = smoothU(halo * 3.4 - i * 1.1);
            if (u <= 0) return null;
            const x0 = WM_PIC.x + WM_PIC.w - IM_W;
            return (
              <rect
                key={i}
                x={lerp(x0, x, u)}
                y={wmC.y - IM_H / 2}
                width={IM_W}
                height={IM_H}
                rx={6}
                fill="none"
                stroke={RIVAL}
                strokeWidth={2}
                strokeDasharray="6 6"
                strokeDashoffset={-t * 6}
                opacity={u * [0.95, 0.62, 0.34][i]}
              />
            );
          })}
          <Window id={`${ID}-wm`} defs={ID} x={WM_PIC.x} y={wmC.y - winH(WM_PIC.w) / 2} w={WM_PIC.w} view={view} base="rival" />
        </g>
      ) : null}
      <Label x={IMAGINED[1] + IM_W / 2} y={wmC.y + IM_H / 2 + 34} size={22} color="#8f9cb8" weight={500} o={wm * clamp(halo * 2)}>
        imagined frames
      </Label>
      <Label x={wmC.x} y={WM_Y + 46} size={30} color={RIVAL} o={wm}>
        world model
      </Label>
      <KeyCap x={KEYS_X - 22} y={WM_Y + 96} s={0.55} o={s.get(scene.keys) * wm} lit={clamp(Math.sin(t * 5) * 0.5 + 0.5) * s.get(scene.keys)} />
      <KeyCap x={KEYS_X + 22} y={WM_Y + 96} s={0.55} o={s.get(scene.keys) * wm} />
      <Label x={KEYS_X} y={WM_Y + 148} size={22} color={INK} o={s.get(scene.keys) * wm}>
        key presses
      </Label>
      {s.get(scene.campath) > 0 ? (
        <g opacity={wm}>
          <path
            d={`M${CAMP_X - 18},${WM_Y + 104}C${CAMP_X + 10},${WM_Y + 74} ${CAMP_X + 40},${WM_Y + 124} ${CAMP_X + 72},${WM_Y + 90}`}
            fill="none"
            stroke={INK}
            strokeWidth={2.5}
            pathLength={1}
            style={{ strokeDasharray: `${s.get(scene.campath)} 1` }}
          />
          <CameraGlyph x={CAMP_X - 40} y={WM_Y + 104} s={0.8} o={s.get(scene.campath)} />
          <Label x={CAMP_X + 10} y={WM_Y + 148} size={22} color={INK} o={s.get(scene.campath)}>
            camera path
          </Label>
        </g>
      ) : null}
      {/* the left panel of the second test: Vidu's game, painted; under it, then beside it */}
      <Label x={labX} y={labY} size={28} color={PAINT} anchor="start" o={s.get(scene.gameT)}>
        {"Vidu's game, painted"}
      </Label>
      <Label
        x={labX}
        y={labY + 36}
        size={24 + s.get(scene.tenPulse) * 4}
        color={s.get(scene.tenPulse) > 0.5 ? INK : DIMTXT}
        anchor="start"
        o={s.get(scene.tenS)}
      >
        35 clips · 10 s each
      </Label>

      {/* Vidu's side: code → blocks → paint */}
      <CodeColumn x={60} y={lp.y + 14} w={110} lines={11} gap={20} typed={clamp(code)} o={codeO} />
      {codeO > 0 ? (
        <g opacity={codeO} stroke={CODE} strokeWidth={2.5} fill="none">
          <path d={`M182,${lp.y + lh / 2}H${lp.x - 14}`} />
          <path d={`M${lp.x - 24},${lp.y + lh / 2 - 8}l10,8l-10,8`} />
        </g>
      ) : null}

      {/* the brush: the video model, the painter */}
      {brushO > 0 && !askBrush ? (
        <g opacity={brushO}>
          <Glow x={edgeX + 4} y={lp.y + lh * 0.3} r={70} color={PAINT} o={brushGlow * 2} />
          <Brush x={edgeX + 14} y={lp.y + lh * 0.3 + 20} s={0.62 * (1 + brushGlow * 0.12)} rot={-30} />
          <Pill x={Math.min(edgeX, lp.x + lp.w - 90)} y={lp.y + lh - 22} text="video model" color={PAINT} o={t > voice.at(3) ? 1 : 0} size={22} glow={brushGlow} />
        </g>
      ) : null}

      {/* one scale, 0 to 100%: raters preferred Vidu outright, ties not counted: 77 to 91, across all four rivals */}
      {scale > 0 ? (
        <g opacity={scale}>
          <Label x={SCALE.x} y={SCALE.y - 50} size={22} anchor="start" color={DIMTXT}>
            share of clips won outright; a tie is no win
          </Label>
          <line x1={SCALE.x} x2={SCALE.x + SCALE.w} y1={SCALE.y} y2={SCALE.y} stroke="#5b6273" strokeWidth={3} strokeLinecap="round" />
          {[0, 50, 100].map((v) => (
            <line key={v} x1={pctX(v)} x2={pctX(v)} y1={SCALE.y - 8} y2={SCALE.y + 8} stroke="#5b6273" strokeWidth={2} />
          ))}
          <Label x={SCALE.x - 14} y={SCALE.y + 8} size={22} anchor="end" color={DIMTXT}>
            0%
          </Label>
          <Label x={SCALE.x + SCALE.w + 14} y={SCALE.y + 8} size={22} anchor="start" color={DIMTXT}>
            100%
          </Label>
          {lo > 0 ? (
            <g>
              <rect x={pctX(77)} y={SCALE.y - 9} width={Math.max(4, (pctX(91) - pctX(77)) * hi)} height={18} rx={4} fill={PAINT} opacity={clamp(lo)} />
              <path
                d={`M${pctX(77)},${SCALE.y - 18}v-12H${pctX(77) + Math.max(0, (pctX(91) - pctX(77)) * hi)}v12`}
                fill="none"
                stroke={PAINT}
                strokeWidth={2.5}
                opacity={clamp(hi * 3)}
              />
              <Label x={pctX(77)} y={SCALE.y - 40} size={24} color={PAINT} o={clamp(lo) * nums}>
                77
              </Label>
              <Label x={pctX(91)} y={SCALE.y - 40} size={24} color={PAINT} o={clamp(hi * 2 - 1) * nums}>
                91
              </Label>
            </g>
          ) : null}
          {/* motion quality: a second bracket, 91 to 97, to the right of the overall one */}
          {motion > 0 ? (
            <g opacity={clamp(motion * 2)}>
              <rect x={pctX(91) + 3} y={SCALE.y - 9} width={Math.max(2, (pctX(97) - pctX(91) - 3) * motion)} height={18} rx={4} fill={INK} opacity={0.92} />
              <path d={`M${pctX(91) + 3},${SCALE.y - 18}v-12H${pctX(97)}v12`} fill="none" stroke={INK} strokeWidth={2.5} opacity={clamp(motion * 2 - 1)} />
              <Label x={pctX(91) + 6} y={SCALE.y - 74} size={22} anchor="start" color={INK} o={clamp(motion * 2 - 1)}>
                motion: largest margins, 91 to 97
              </Label>
            </g>
          ) : null}
        </g>
      ) : null}
      {/* the bracket's name, and under it the four rivals as one group, each with its controls; none is pinned to a point */}
      {s.get(scene.names) > 0 ? (
        <g opacity={scale}>
          <Label x={BR_CX} y={SCALE.y + 38} size={22} color={PAINT} o={clamp(s.get(scene.names) * 4)}>
            overall, all four rivals
          </Label>
          {RIVALS.map(([n, c], i) => (
            <Label key={n} x={BR_CX} y={SCALE.y + 66 + i * 26} size={21} color={c} weight={550} o={clamp(s.get(scene.names) * 5 - i - 0.5) * s.get(scene.rows)}>
              {n}
            </Label>
          ))}
        </g>
      ) : null}

      {/* the motion test's two clips are an example, made up to show the difference */}
      <Label x={lp.x + lp.w / 2} y={lp.y - 14} size={26} color={PAINT} o={s.get(scene.example)}>
        Vidu
      </Label>
      <Label x={rp.x + rp.w / 2} y={rp.y - 14} size={26} color={RIVAL} o={s.get(scene.example)}>
        rival
      </Label>
      <Label x={R1.x + R1.w} y={R1.y + winH(R1.w) + 34} size={22} color={DIMTXT} weight={500} anchor="end" o={s.get(scene.example)}>
        an example
      </Label>
      <Label x={640} y={R1.y + winH(R1.w) + 34} size={24} color={INK} o={s.get(scene.mq)}>
        motion quality: how natural the movement looks
      </Label>

      {/* how it looks: the one thing the tests judged */}
      {s.get(scene.looks) > 0 ? (
        <g opacity={clamp(s.get(scene.looks))}>
          <rect x={lp.x + 4} y={lp.y + lh + 26} width={30} height={30} rx={5} fill={PAINT} />
          <path d={`M${lp.x + 11},${lp.y + lh + 41}l7,7l12,-14`} fill="none" stroke="#2a120a" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <Label x={lp.x + 48} y={lp.y + lh + 51} size={28} anchor="start" color={INK}>
            how clips look: tested
          </Label>
        </g>
      ) : null}

      {/* the code panel: the code, in a dotted outline, and the boxes nobody ticked */}
      <CodeColumn x={COLX} y={COLY} w={150} lines={6} gap={18} o={col} color={CODE} />
      {panel > 0 ? (
        <g>
          <rect
            x={PANEL.x}
            y={PANEL.y}
            width={PANEL.w}
            height={PANEL.h}
            rx={16}
            fill="none"
            stroke={UNTESTED}
            strokeWidth={2.5}
            strokeDasharray="3 8"
            strokeLinecap="round"
            opacity={clamp(panel * 2)}
          />
          <Label x={PANEL.x + PANEL.w / 2} y={PANEL.y - 16} size={28} color={UNTESTED} o={clamp(panel * 2 - 0.5)}>
            not tested
          </Label>
        </g>
      ) : null}
      <TickBox x={COLX + 14} y={300} s={30} o={s.get(scene.row1)} />
      <Label x={COLX + 44} y={310} size={26} anchor="start" o={s.get(scene.row1)}>
        code changed mid-game
      </Label>
      <TickBox x={COLX + 14} y={364} s={30} o={s.get(scene.row2)} />
      <Label x={COLX + 44} y={374} size={26} anchor="start" o={s.get(scene.row2)}>
        rules are right
      </Label>
      <TickBox x={COLX + 14} y={432} s={30} o={s.get(scene.row3)} />
      <DoorIcon x={COLX + 62} y={432} o={s.get(scene.row3)} />
      <Label x={COLX + 92} y={442} size={26} anchor="start" o={s.get(scene.row3)}>
        memory across scenes
      </Label>

      {/* five and ten seconds, to scale */}
      <Strip x={SHORT.x} y={SHORT.y + winH(SHORT.w) + 40} secs={5} p={s.get(scene.strip5)} label="5 s" />
      <Strip x={SHORT.x} y={SHORT.y + winH(SHORT.w) + 98} secs={10} p={s.get(scene.strip10)} label="10 s" />

      {/* the question's left tag: the video model, the painter, dim and apart from the window; its brush below it */}
      {tagV > 0 ? (
        <g opacity={tagV * 0.62}>
          <rect x={VT.x - 120} y={VT.y - 44} width={240} height={88} rx={22} fill="#2a1a15" stroke={PAINT} strokeWidth={2} />
          <Label x={VT.x} y={VT.y - 8} size={24} color={PAINT}>
            video model =
          </Label>
          <Label x={VT.x} y={VT.y + 24} size={24} color={PAINT}>
            the painter
          </Label>
          {brushO > 0 && askBrush ? <Brush x={VT.x + 12} y={VT.y + 150} s={0.8} rot={-30} o={brushO} /> : null}
        </g>
      ) : null}
      {/* the right tag, outside it, which lights on "keeps rules and memory outside" */}
      <Tag x={RX} y={TAG_Y} text="outside it" color={INK} fill="#1b1d24" o={tags} lit={s.get(scene.outLit)} />
      {/* outside it: the code column and the agents, solid and named; the column stays solid to the end */}
      <CodeColumn x={qcx} y={qcy} w={120} lines={6} gap={15} o={clamp(barsO + 0.55 * rulesLit)} glow={rulesLit * 2} />
      {/* the side labels; in line 8 they fade into the card's slots */}
      {sideLabels.map(([text, y], i) => (
        <Label key={text} x={RX} y={y} size={21} color={CARD_PARTS[i][1]} o={side * (1 - fly)}>
          {text}
        </Label>
      ))}
      <AgentDots x={RX} y={COL7.y + 166} r={26} turn={t * 1.4} o={side * tags} />
      {/* the book's question, above the card: does the split help? On "still open", "open" lights in it */}
      {openQ > 0 ? (
        <g opacity={openQ} transform={`translate(0,${(1 - openQ) * 10})`}>
          <rect
            x={OQ.x - OQ.w / 2}
            y={OQ.y}
            width={OQ.w}
            height={OQ.h}
            rx={14}
            fill="#11141b"
            fillOpacity={0.9}
            stroke={UNTESTED}
            strokeWidth={2.5}
            strokeDasharray="3 8"
            strokeLinecap="round"
          />
          <Label x={OQ.x} y={OQ.y + 36} size={24} color={INK}>
            does the split help?
          </Label>
          <TickBox x={OQ.x - 46} y={OQ.y + 70} s={28} o={1} />
          {openLit > 0 ? <rect x={OQ.x - 24} y={OQ.y + 50} width={96} height={40} rx={20} fill={UNTESTED} opacity={0.18 * openLit} /> : null}
          <Label x={OQ.x - 20} y={OQ.y + 80} size={28} anchor="start" color={UNTESTED} weight={700} o={openLit}>
            open
          </Label>
        </g>
      ) : null}
      {/* both tests: one tick each, under the window, each named; the one narrow miss under the first */}
      {ticks > 0
        ? TICKS.map(([text, x], i) => {
            const u = clamp(ticks * 2.2 - i * 1.2);
            const y = ASK.y + winH(ASK.w) + 36;
            return u > 0 ? (
              <g key={text} opacity={u}>
                <rect x={x - 15} y={y - 15} width={30} height={30} rx={5} fill={PAINT} />
                <path d={`M${x - 8},${y}l6,6l11,-13`} fill="none" stroke="#2a120a" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                <Label x={x + 26} y={y + 8} size={22} anchor="start" color={INK} weight={550}>
                  {text}
                </Label>
              </g>
            ) : null;
          })
        : null}
      {/* how steady the picture stays, test 1 only: two named bars, almost equal, and a hairline at 0.5, even */}
      {steadyO > 0 ? (
        <g opacity={steadyO}>
          <rect x={STEADY.x} y={STEADY.y} width={STEADY.w} height={STEADY.h} rx={12} fill="#11141b" fillOpacity={0.9} stroke="#3a4150" strokeWidth={1.5} />
          <Label x={STEADY.x + 14} y={STEADY.y + 24} size={20} anchor="start" color={INK} weight={550}>
            steadiness, test 1 only · ties split evenly
          </Label>
          <rect x={MARK_X} y={STEADY.y + 36} width={MARK_W * 0.506 * smoothU(steady)} height={11} rx={3} fill={RIVAL} />
          <rect x={MARK_X} y={STEADY.y + 57} width={MARK_W * 0.494 * smoothU(steady)} height={11} rx={3} fill={PAINT} />
          <Label x={MARK_X - 10} y={STEADY.y + 48} size={20} anchor="end" color="#aab4c8" weight={550}>
            Invoker-Render 0.506
          </Label>
          <Label x={MARK_X - 10} y={STEADY.y + 69} size={20} anchor="end" color={PAINT} weight={550}>
            Vidu 0.494
          </Label>
          <line x1={MARK_X + MARK_W * 0.5} x2={MARK_X + MARK_W * 0.5} y1={STEADY.y + 31} y2={STEADY.y + 73} stroke={INK} strokeWidth={1.5} opacity={clamp(steady * 2 - 1)} />
          <Label x={MARK_X + MARK_W * 0.5 + 12} y={STEADY.y + 61} size={20} anchor="start" color={DIMTXT} weight={500} o={clamp(steady * 2 - 1)}>
            even
          </Label>
        </g>
      ) : null}
      {/* what the tests scored: how clips look, around the window only */}
      {looksBr > 0 ? (
        <g>
          <rect
            x={ASK.x - 14}
            y={ASK.y - 14}
            width={ASK.w + 28}
            height={winH(ASK.w) + 28}
            rx={24}
            fill="none"
            stroke={PAINT}
            strokeWidth={3}
            pathLength={1}
            style={{ strokeDasharray: `${looksBr} 1` }}
          />
          <Label x={ASK.x + ASK.w / 2} y={ASK.y - 30} size={28} color={PAINT} o={clamp(looksBr * 2 - 0.4)}>
            how clips look: tested
          </Label>
        </g>
      ) : null}

      {/* the last card: code, agents, video, each lit on its words */}
      {card > 0 ? (
        <g opacity={card}>
          <rect x={END.x + END.w / 2 - CARD_W / 2} y={CARD_Y} width={CARD_W} height={62} rx={14} fill="#11141b" stroke="#3a4150" strokeWidth={2} />
          {CARD_DIVIDERS.map((dx) => (
            <line key={dx} x1={END.x + END.w / 2 + dx} x2={END.x + END.w / 2 + dx} y1={CARD_Y + 14} y2={CARD_Y + 48} stroke="#3a4150" strokeWidth={2} />
          ))}
          {CARD_PARTS.map(([text, color], i) => (
            <Label key={text} x={slotX(i)} y={CARD_Y + 40} size={26} color={color} weight={650} o={fly * (0.4 + 0.6 * parts[i])}>
              {text}
            </Label>
          ))}
        </g>
      ) : null}
      <Label x={END.x + END.w / 2} y={CARD_Y + 94} size={20} color={DIMTXT} weight={500} o={s.get(scene.footer)}>
        arXiv 2612.05429 · shengshu-ai/Vidu-S3
      </Label>
    </g>
  );
}
export const vizScene = () => scene;

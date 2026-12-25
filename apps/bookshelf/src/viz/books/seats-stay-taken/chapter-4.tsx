// The Seats Stay Taken, chapter 4: a trace gets the copy started, a hook makes the agent stay, and anyone can check a
// copy with a restart.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AGENT,
  AMBER,
  AMBER_HI,
  BAY,
  CABH,
  CABW,
  CAB_MAP,
  COPY,
  Cabinet,
  Cursor,
  DIM,
  E_SEATS,
  FAIL,
  FONT,
  GLASS,
  INK,
  LEVERS,
  Label,
  PowerGlyph,
  RIGHT,
  ROW_E,
  SeatMap,
  Tag,
  TimerFrame,
  arcD,
  bump,
  clamp,
  cutPolyline,
  lerp,
  onCab,
  pathD,
  roundRectPath,
  seatX,
  seatY,
  span,
} from './cast';
import type { CabPose, LeverLook, Pt, SeatLook } from './cast';

const voice = voiceTrack(recording);
const ID = 'seats-stay-taken-4';

const T = {
  measure: voice.on(0, 'a different measure'),
  score: voice.on(0, 'hidden-test score'),
  average: voice.on(0, 'average'),
  twoPoint: voice.on(0, 'two point eight percent'),
  ninePoint: voice.on(0, 'nine point eight percent'),
  l1: voice.at(1),
  eighteen: voice.on(1, 'eighteen sites'),
  improved: voice.on(1, 'improved'),
  sevenOf: voice.on(1, 'Seven of those'),
  end1: voice.end(1),
  l2: voice.at(2),
  start: voice.on(2, 'start'),
  behave: voice.on(2, 'behave'),
  react: voice.on(2, 'react to clicks'),
  remember: voice.on(2, 'remember the seats'),
  theSeats: voice.on(2, 'the seats'),
  l3: voice.at(3),
  stopping: voice.on(3, 'stopping early'),
  quit: voice.on(3, 'quit on their own'),
  sixteen: voice.on(3, 'sixteen hours'),
  l4: voice.at(4),
  keep: voice.on(4, 'keep working'),
  goal: voice.on(4, 'goal'),
  hook: voice.on(4, 'hook'),
  leave: voice.on(4, 'tries to leave'),
  sentBack: voice.on(4, 'sent the agent back'),
  l5: voice.at(5),
  checking: voice.on(5, 'checking'),
  saved: voice.on(5, 'saved data'),
  orders: voice.on(5, 'orders'),
  accounts: voice.on(5, 'accounts'),
  survived: voice.on(5, 'survived a restart'),
  allowed: voice.on(5, 'allowed to stop'),
  end5: voice.end(5),
  l6: voice.at(6),
  oneSite: voice.on(6, 'On one site'),
  eleven: voice.on(6, 'eleven hours'),
  notOne: voice.on(6, 'not one'),
  itsScore: voice.on(6, 'its score'),
  zero: voice.on(6, 'zero'),
  thirtyOne: voice.on(6, 'thirty-one percent'),
  l7: voice.at(7),
  underHour: voice.on(7, 'under an hour'),
  howMuch: voice.on(7, 'how much it mattered'),
  howOften: voice.on(7, 'not how often'),
  l8: voice.at(8),
  limits: voice.on(8, 'limits'),
  cover: voice.on(8, 'tests cover'),
  predefined: voice.on(8, 'predefined workflows'),
  logs: voice.on(8, 'logs'),
  happened: voice.on(8, 'happened'),
  notWhy: voice.on(8, 'not why'),
  links: voice.on(8, 'links'),
  notProof: voice.on(8, 'not proof of cause'),
  l9: voice.at(9),
  pageShows: voice.on(9, 'a page shows itself'),
  hiddenRules: voice.on(9, 'hidden rules'),
  expert: voice.on(9, "expert's trace"),
  follow: voice.on(9, 'to follow'),
  gotOne: voice.on(9, 'got one'),
  mostly: voice.on(9, 'mostly failed to rebuild them'),
  l10: voice.at(10),
  copy10: voice.on(10, 'copy'),
  book: voice.on(10, 'book the seats'),
  restart: voice.on(10, 'restart the site'),
  seeIf: voice.on(10, 'see if'),
  stay: voice.on(10, 'stay taken'),
};

// ───────────────────────── geometry ─────────────────────────
// the example copy alone (line 2), then inside the frame of sixteen hours (lines 3 to 7)
const MID2: CabPose = { x: 640, y: 50, scale: 1 };
const MID: CabPose = { x: 640, y: 92, scale: 0.92 };
// the real site and the copy side by side (lines 9, 10)
const END_L: CabPose = { x: 340, y: 50, scale: 1 };
const END_R: CabPose = { x: 940, y: 50, scale: 1 };
const END_ROW_E = END_L.y + seatY(CAB_MAP, ROW_E);

// the frame of sixteen hours around the copy in the middle
const FR = {
  x0: MID.x - (CABW / 2) * MID.scale - 16,
  x1: MID.x + (CABW / 2) * MID.scale + 16,
  y0: MID.y - 16,
  y1: MID.y + CABH * MID.scale + 16,
};
const FR_PTS = roundRectPath(FR.x0, FR.y0, FR.x1, FR.y1, 26);
const frameSeg = (a: number, b: number): Pt[] => {
  const full = cutPolyline(FR_PTS, b / 16).pts;
  const start = cutPolyline(FR_PTS, a / 16);
  const n = start.pts.length - 1;
  return [start.tip, ...full.slice(n)];
};
const HOOK_FROM = 10.2;
const GOAL_END = 11;
const ONE_PT = cutPolyline(FR_PTS, 1 / 16).tip;
const HOOK_MID = cutPolyline(FR_PTS, (HOOK_FROM + GOAL_END) / 32).tip;
const END_PT = cutPolyline(FR_PTS, GOAL_END / 16).tip;
const BANNER = { x: 540, y: 40 };

// the hook: a large gate at the ring's right side, about a quarter of the stage high
const GATE = { cx: 1000, top: 140, w: 120, h: 180 };
const GATE_MID_Y = GATE.top + GATE.h / 2;
// the long, solid arrow that carries the agent back into the copy
const ARROW_A: Pt = [GATE.cx - GATE.w / 2 - 18, GATE.top + 54];
const ARROW_C: Pt = [900, 20];
const ARROW_B: Pt = onCab(MID, 236, 150);
const arrowAt = (u: number): Pt => [
  (1 - u) * (1 - u) * ARROW_A[0] + 2 * u * (1 - u) * ARROW_C[0] + u * u * ARROW_B[0],
  (1 - u) * (1 - u) * ARROW_A[1] + 2 * u * (1 - u) * ARROW_C[1] + u * u * ARROW_B[1],
];

// line 0: chapter 3's gauge, where it was left
const G3 = { x0: 600, x1: 1180, y: 168, h: 26 };
const g3X = (p: number) => G3.x0 + ((G3.x1 - G3.x0) * p) / 100;

// the big dial: three quarters of a circle, 0 at lower left, 100% at lower right
const dialAngle = (p: number) => -0.375 + 0.75 * (p / 100);
const DIAL0 = { x: 640, y: 322, r: 204 }; // a little lower, under the question
const DIAL1 = { x: 372, y: 292, r: 186 };
// the one-site dial in lines 6 and 7
const DIAL2 = { x: 1060, y: 300, r: 116 };

// eighteen sites in three rows of six; the ten that improved are the block at the top left
const SITES = Array.from({ length: 18 }, (_, i) => {
  const r = Math.floor(i / 6);
  const c = i % 6;
  const improved = r < 2 && c < 5;
  return { x: 742 + c * 82, y: 160 + r * 104, improved, zeroRank: -1 };
});
[0, 1, 3, 4, 6, 8, 10].forEach((i, k) => {
  SITES[i].zeroRank = k; // seven of the ten had scored zero
});
const BLOCK = { x0: 742 - 27 - 12, y0: 160 - 39 - 12, x1: 742 + 4 * 82 + 27 + 12, y1: 160 + 104 + 39 + 12 };

// line 5: four saved things on the copy's left
const CARDS = ['Cart', 'Order', 'Account', 'Session'].map((name, k) => ({ name, x: 92, y: 142 + k * 76, w: 300, h: 60 }));

// line 6: the levers that start working, 31% of them
const SOLID_N = Math.round(LEVERS * 0.312);
const solidOrder = Array.from({ length: LEVERS }, (_, i) => i)
  .filter((i) => i % 3 !== 1)
  .concat(Array.from({ length: LEVERS }, (_, i) => i).filter((i) => i % 3 === 1));
const SOLID_RANK = new Map(solidOrder.map((i, k) => [i, k]));
const ONE_LEVER = solidOrder[4];
// line 9: a few of the copy's levers rebuilt, the rest missed
const FEW = [6, 33, 71, 104];

// line 8: the two limits cards
const CARD_L = { x: 80, y: 128, w: 540, h: 380 };
const CARD_R = { x: 660, y: 128, w: 540, h: 380 };

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: chapter 3's gauge slides off; the dial takes the middle
  const g3 = tl.channel('g3', 0);
  tl.tween(g3, 1, { at: 0.2, dur: Math.max(0.5, T.measure - 0.25), ease: ease.move });
  const dialIn = tl.channel('dialIn', 0);
  tl.tween(dialIn, 1, { at: T.measure + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(dialIn, 0, { at: T.l2, dur: 0.5, ease: ease.enter });
  const dialPose = tl.channel('dialPose', { ...DIAL0 });
  tl.tween(dialPose, { ...DIAL1 }, { at: T.l1, dur: 1.2, ease: ease.move });
  // what the chapter asks, above the dial from the first word; it leaves as line 1 brings the sites (keeps that stage calm)
  const askScore = tl.channel('askScore', 0);
  tl.tween(askScore, 1, { at: 0, dur: 0.35, ease: ease.enter });
  tl.tween(askScore, 0, { at: T.l1 + 0.2, dur: 0.5, ease: ease.enter });
  const tick28 = tl.channel('tick28', 0);
  tl.tween(tick28, 1, { at: T.twoPoint - 0.05, dur: 0.45, ease: ease.pop });
  const score = tl.channel('score', 0);
  tl.tween(score, 9.8, { at: T.ninePoint - 0.05, dur: 0.8, ease: ease.move });

  // line 1: eighteen sites line up; ten glow on "improved"; seven of those show a dark 0 and keep it until "trace"
  // has been said; in the quiet after the line the seven switch on, "With the trace"
  const sites = tl.channel('sites', 0);
  tl.tween(sites, 1, { at: T.eighteen, dur: 0.6, ease: ease.enter });
  const glow10 = tl.channel('glow10', 0);
  tl.tween(glow10, 1, { at: T.improved, dur: 0.45, ease: ease.enter });
  const zeros = tl.channel('zeros', 0);
  tl.tween(zeros, 1, { at: T.sevenOf, dur: 0.5, ease: ease.enter });
  const wake = tl.channel('wake', 0);
  tl.tween(wake, 1, { at: T.end1 + 0.05, dur: 0.75, ease: ease.linear });

  // the copy: alone from line 2, inside the frame from line 3; gone in line 8; beside the real site from line 9
  const copyPose = tl.channel('copyPose', { ...MID2 });
  tl.tween(copyPose, { ...MID }, { at: T.stopping, dur: 1.0, ease: ease.move });
  tl.set(copyPose, { ...END_R }, T.l9 - 0.2);
  const copyO = tl.channel('copyO', 0);
  tl.tween(copyO, 1, { at: T.l2, dur: 0.5, ease: ease.enter });
  tl.tween(copyO, 0, { at: T.l8, dur: 0.45, ease: ease.enter });
  tl.tween(copyO, 1, { at: T.l9, dur: 0.5, ease: ease.enter });
  const realO = tl.channel('realO', 0);
  tl.tween(realO, 1, { at: T.l9, dur: 0.5, ease: ease.enter });

  // line 2: it starts; a click does nothing; a booking is lost on a restart
  const power = tl.channel('power', 0.3);
  tl.tween(power, 1, { at: T.start, dur: 0.5, ease: ease.enter });
  const flowIn = tl.channel('flowIn', 0);
  tl.tween(flowIn, 1, { at: T.start - 0.8, dur: 1.4, ease: ease.linear });
  const starts = tl.channel('starts', 0);
  tl.tween(starts, 1, { at: T.start, dur: 0.5, ease: ease.enter });
  tl.tween(starts, 0, { at: T.stopping, dur: 0.35, ease: ease.enter });
  const behaves = tl.channel('behaves', 0);
  tl.tween(behaves, 1, { at: T.behave, dur: 0.5, ease: ease.enter });
  tl.tween(behaves, 0, { at: T.stopping, dur: 0.35, ease: ease.enter });
  const noReact = tl.channel('noReact', 0);
  tl.tween(noReact, 1, { at: T.react + 0.35, dur: 0.35, ease: ease.enter });
  tl.tween(noReact, 0, { at: T.stopping, dur: 0.35, ease: ease.enter });
  // "remember": E2 E3 E4 booked amber; then the copy's front goes dark and comes back over a full second, as a page
  // reloads; only after it are the seats slate with a red edge, and only then does "Gone after the restart" appear
  const e3 = tl.channel('e3', 0); // 0..1 booked (amber), 1..2 lost after the restart
  tl.tween(e3, 1, { at: T.remember, dur: 0.2, ease: ease.enter });
  const reloadAt = T.remember + 0.15;
  const reloadEnd = reloadAt + 1.0;
  const off2 = tl.channel('off2', 0); // the front's darkness
  tl.tween(off2, 1, { at: reloadAt, dur: 0.3, ease: ease.move });
  tl.tween(off2, 0, { at: reloadEnd - 0.45, dur: 0.45, ease: ease.enter });
  const flick2 = tl.channel('flick2', 0); // the page drawing itself again as it comes back
  tl.tween(flick2, 1, { at: reloadEnd - 0.5, dur: 0.5, ease: ease.linear });
  tl.tween(e3, 2, { at: reloadEnd, dur: 0.25, ease: ease.move });
  const goneTag2 = tl.channel('goneTag2', 0);
  tl.tween(goneTag2, 1, { at: reloadEnd + 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(goneTag2, 0, { at: T.stopping, dur: 0.35, ease: ease.enter });
  const exampleTag = tl.channel('exampleTag', 0);
  tl.tween(exampleTag, 1, { at: T.l2 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(exampleTag, 0, { at: T.stopping, dur: 0.35, ease: ease.enter });

  // the agent's cursor, in the copy's units
  const cur = tl.channel('cur', { x: 260, y: 230 });
  const curOn = tl.channel('curOn', 0);
  const e3x = seatX(CAB_MAP, 2);
  const e3y = seatY(CAB_MAP, ROW_E);
  tl.tween(curOn, 1, { at: T.behave - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(cur, { x: e3x, y: e3y }, { at: T.react - 0.45, dur: 0.42, ease: ease.move });
  tl.tween(cur, { x: e3x + 2, y: e3y + 1 }, { at: T.remember - 0.3, dur: 0.28, ease: ease.move });
  tl.tween(cur, { x: 240, y: 200 }, { at: T.stopping, dur: 0.8, ease: ease.move });
  tl.tween(cur, { x: 250, y: 236 }, { at: T.quit, dur: 0.7, ease: ease.move });
  tl.tween(curOn, 0, { at: T.quit + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(curOn, 1, { at: T.keep, dur: 0.5, ease: ease.enter });
  tl.tween(cur, { x: 150, y: 160 }, { at: T.keep, dur: 1.2, ease: ease.move });
  tl.tween(cur, { x: 260, y: 150 }, { at: T.keep + 1.6, dur: 1.4, ease: ease.move });
  // tries to leave: out to the gate, stopped; the arrow carries it back
  const out = tl.channel('out', 0);
  tl.tween(out, 1, { at: T.leave - 0.15, dur: 0.6, ease: ease.move });
  const bounce = tl.channel('bounce', 0);
  tl.tween(bounce, 1, { at: T.leave + 0.45, dur: 0.6, ease: ease.linear });
  const arrow = tl.channel('arrow', 0);
  tl.tween(arrow, 1, { at: T.sentBack, dur: 0.5, ease: ease.draw });
  tl.tween(arrow, 2, { at: T.l5 + 0.3, dur: 0.5, ease: ease.enter });
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: T.sentBack + 0.15, dur: 0.9, ease: ease.move });
  tl.set(out, 0, T.sentBack + 1.05);
  tl.set(back, 0, T.sentBack + 1.05);
  tl.set(cur, { x: 236, y: 150 }, T.sentBack + 1.05);
  tl.tween(cur, { x: 60, y: 170 }, { at: T.checking, dur: 0.9, ease: ease.move });
  tl.tween(cur, { x: 230, y: 150 }, { at: T.survived + 1.6, dur: 0.6, ease: ease.move });
  tl.tween(out, 2, { at: T.allowed + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(curOn, 0, { at: T.allowed + 0.7, dur: 0.4, ease: ease.enter });

  // line 3: the frame of sixteen hours; the sweep stops short at one
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: T.stopping - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(frame, 2, { at: T.l8, dur: 0.45, ease: ease.enter });
  const hours = tl.channel('hours', 0);
  tl.tween(hours, 1, { at: T.stopping + 0.15, dur: 0.6, ease: ease.move });
  // line 6: the goal rule keeps it going to about eleven
  tl.tween(hours, GOAL_END, { at: T.eleven - 0.1, dur: 1.2, ease: ease.move });
  const unused = tl.channel('unused', 0);
  tl.tween(unused, 1, { at: T.sixteen, dur: 0.5, ease: ease.enter });
  const quits = tl.channel('quits', 0);
  tl.tween(quits, 1, { at: T.stopping + 0.3, dur: 0.45, ease: ease.enter });
  tl.tween(quits, 0, { at: T.keep, dur: 0.5, ease: ease.enter });
  const sixteenTag = tl.channel('sixteenTag', 0);
  tl.tween(sixteenTag, 1, { at: T.sixteen - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sixteenTag, 0, { at: T.hook - 0.4, dur: 0.4, ease: ease.enter });
  const unusedTag = tl.channel('unusedTag', 0);
  tl.tween(unusedTag, 1, { at: T.sixteen + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(unusedTag, 0, { at: T.goal, dur: 0.5, ease: ease.enter });

  // line 4: the goal rule's banner (stays to line 7); the hook's gate; sent back once
  const banner = tl.channel('banner', 0);
  tl.tween(banner, 1, { at: T.goal - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(banner, 0, { at: T.l8, dur: 0.45, ease: ease.enter });
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: T.hook - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(gate, 0, { at: T.l6 - 0.55, dur: 0.45, ease: ease.enter });
  const gateText = tl.channel('gateText', 0); // the long half of the gate's label goes once its job is done
  tl.tween(gateText, 1, { at: T.hook + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(gateText, 0, { at: T.l5 + 0.3, dur: 0.5, ease: ease.enter });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: T.allowed - 0.05, dur: 0.7, ease: ease.move });
  const flash = tl.channel('flash', 0);
  tl.tween(flash, 1, { at: T.sentBack - 0.05, dur: 0.7, ease: ease.linear });

  // line 5: four saved things; a restart; a magnifier checks each; allowed to stop
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: T.saved - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(cards, 0, { at: T.l6 - 0.55, dur: 0.45, ease: ease.enter });
  const off5 = tl.channel('off5', 0);
  tl.tween(off5, 1, { at: T.survived, dur: 0.25, ease: ease.move });
  tl.tween(off5, 0, { at: T.survived + 0.55, dur: 0.3, ease: ease.enter });
  const lens = tl.channel('lens', 0);
  tl.tween(lens, 1, { at: T.survived + 0.35, dur: 1.2, ease: ease.linear });
  const ownPass = tl.channel('ownPass', 0);
  tl.tween(ownPass, 1, { at: T.allowed - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ownPass, 0, { at: T.end5 + 1.5, dur: 0.45, ease: ease.enter }); // tick and qualifier leave together

  // line 6: one task; eleven hours; 0% to 31%
  const lowes = tl.channel('lowes', 0);
  tl.tween(lowes, 1, { at: T.oneSite - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lowes, 0, { at: T.l7, dur: 0.5, ease: ease.enter }); // its job is done in line 6; keeps line 7 calm
  const elevenTag = tl.channel('elevenTag', 0);
  tl.tween(elevenTag, 1, { at: T.eleven + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(elevenTag, 0, { at: T.l7, dur: 0.5, ease: ease.enter });
  const oneMark = tl.channel('oneMark', 0);
  tl.tween(oneMark, 1, { at: T.notOne - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(oneMark, 0, { at: T.l7, dur: 0.5, ease: ease.enter });
  const dial2 = tl.channel('dial2', 0);
  tl.tween(dial2, 1, { at: T.itsScore - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(dial2, 0, { at: T.l8, dur: 0.45, ease: ease.enter });
  const zero2 = tl.channel('zero2', 0);
  tl.tween(zero2, 1, { at: T.zero - 0.05, dur: 0.35, ease: ease.enter });
  const score2 = tl.channel('score2', 0);
  tl.tween(score2, 31.2, { at: T.thirtyOne - 0.05, dur: 0.9, ease: ease.move });
  const solid = tl.channel('solid', 0);
  tl.tween(solid, 1, { at: T.itsScore, dur: 2.2, ease: ease.linear });
  // line 7: all but one lever go back to painted on
  const dimBack = tl.channel('dimBack', 0);
  tl.tween(dimBack, 1, { at: T.howOften - 0.05, dur: 0.6, ease: ease.move });

  // line 7: the hook's short share; its share of the gain can't be separated
  const hookSeg = tl.channel('hookSeg', 0);
  tl.tween(hookSeg, 1, { at: T.underHour - 0.05, dur: 0.5, ease: ease.enter });
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: T.howMuch - 0.05, dur: 0.5, ease: ease.pop });

  // line 8: two limits
  const limits = tl.channel('limits', 0);
  tl.tween(limits, 1, { at: T.limits - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(limits, 0, { at: T.l9, dur: 0.45, ease: ease.enter });
  const cardL = tl.channel('cardL', 0);
  tl.tween(cardL, 1, { at: T.cover - 0.05, dur: 1.2, ease: ease.linear });
  const cardR = tl.channel('cardR', 0);
  tl.tween(cardR, 1, { at: T.logs - 0.05, dur: 0.5, ease: ease.enter });
  const ev2 = tl.channel('ev2', 0);
  tl.tween(ev2, 1, { at: T.happened - 0.05, dur: 0.45, ease: ease.enter });
  const why = tl.channel('why', 0);
  tl.tween(why, 1, { at: T.notWhy - 0.05, dur: 0.5, ease: ease.pop });
  const linked = tl.channel('linked', 0);
  tl.tween(linked, 1, { at: T.links - 0.05, dur: 0.5, ease: ease.enter });
  const dashed = tl.channel('dashed', 0);
  tl.tween(dashed, 1, { at: T.notProof - 0.05, dur: 0.5, ease: ease.move });

  // line 9: the page shows itself, the rules stay hidden, the trace handed over, most rules missed
  const shine = tl.channel('shine', 0);
  tl.tween(shine, 1, { at: T.pageShows, dur: 0.5, ease: ease.enter });
  tl.tween(shine, 0, { at: T.l10, dur: 0.4, ease: ease.enter });
  const pageTag = tl.channel('pageTag', 0);
  tl.tween(pageTag, 1, { at: T.pageShows + 0.1, dur: 0.5, ease: ease.enter });
  const rulesTag = tl.channel('rulesTag', 0);
  tl.tween(rulesTag, 1, { at: T.hiddenRules - 0.05, dur: 0.5, ease: ease.enter });
  const scroll = tl.channel('scroll', 0); // 0..1 appears at the real site, 1..2 to the gap, 2..3 handed to the copy
  tl.tween(scroll, 1, { at: T.expert - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(scroll, 2, { at: T.follow, dur: 0.8, ease: ease.move });
  tl.tween(scroll, 3, { at: T.gotOne - 0.05, dur: 0.6, ease: ease.move });
  const taker = tl.channel('taker', 0);
  tl.tween(taker, 1, { at: T.gotOne - 0.3, dur: 0.35, ease: ease.enter });
  const missed = tl.channel('missed', 0);
  tl.tween(missed, 1, { at: T.mostly - 0.05, dur: 0.9, ease: ease.linear });
  const l9Out = tl.channel('l9Out', 0);
  tl.tween(l9Out, 1, { at: T.l10, dur: 0.4, ease: ease.enter });

  // line 10: book, restart, the verdict, then the question
  const book = tl.channel('book', 0);
  tl.tween(book, 1, { at: T.book - 0.05, dur: 0.5, ease: ease.linear });
  const off10 = tl.channel('off10', 0);
  tl.tween(off10, 1, { at: T.restart, dur: 0.2, ease: ease.move });
  tl.tween(off10, 0, { at: T.stay, dur: 0.25, ease: ease.enter });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: T.restart, dur: 0.6, ease: ease.linear });
  const verdict = tl.channel('verdict', 0);
  tl.tween(verdict, 1, { at: T.stay, dur: 0.3, ease: ease.enter });
  const ask10 = tl.channel('ask10', 0);
  tl.tween(ask10, 1, { at: T.seeIf - 0.05, dur: 0.4, ease: ease.enter });
  const foot = tl.channel('foot', 0);
  tl.tween(foot, 1, { at: T.stay, dur: 0.5, ease: ease.enter });

  return {
    tl, clock, g3, dialIn, dialPose, askScore, tick28, score, sites, glow10, zeros, wake, copyPose, copyO, realO,
    power, flowIn, starts, behaves, noReact, e3, off2, flick2, goneTag2, exampleTag, cur, curOn, out, bounce, arrow, back, frame,
    hours, unused, quits, sixteenTag, unusedTag, banner, gate, gateText, lift, flash, cards, off5, lens, ownPass, lowes,
    elevenTag, oneMark, dial2, zero2, score2, solid, dimBack, hookSeg, ask, limits, cardL, cardR, ev2, why,
    linked, dashed, shine, pageTag, rulesTag, scroll, taker, missed, l9Out, book, off10, scan, verdict, ask10, foot,
  };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────

/** Three quarters of a circle, 0 at lower left, 100% at lower right; the fill is the copy's teal. */
function BigDial({ cx, cy, r, value, width = 22 }: { cx: number; cy: number; r: number; value: number; width?: number }) {
  const ticks: ReactNode[] = [];
  for (let k = 0; k <= 10; k++) {
    const a = dialAngle(k * 10) * 2 * Math.PI;
    const r0 = r + width * 0.8;
    const r1 = r0 + (k % 5 === 0 ? 16 : 9);
    ticks.push(<line key={k} x1={cx + r0 * Math.sin(a)} y1={cy - r0 * Math.cos(a)} x2={cx + r1 * Math.sin(a)} y2={cy - r1 * Math.cos(a)} stroke={DIM} strokeWidth={k % 5 === 0 ? 2.5 : 1.5} strokeLinecap="round" />);
  }
  return (
    <g fill="none" strokeLinecap="round">
      <path d={arcD(cx, cy, r, -0.375, 0.375)} stroke="#222a3a" strokeWidth={width} />
      <path d={arcD(cx, cy, r - width / 2 - 2, -0.375, 0.375)} stroke="#ffffff" strokeWidth={1} opacity={0.08} />
      {value > 0.05 && (
        <>
          <path d={arcD(cx, cy, r, -0.375, dialAngle(value))} stroke={COPY} strokeWidth={width * 2} opacity={0.14} />
          <path d={arcD(cx, cy, r, -0.375, dialAngle(value))} stroke={COPY} strokeWidth={width} />
        </>
      )}
      {ticks}
    </g>
  );
}

/** One of the eighteen sites: a small cabinet whose glass glows amber when it improved, or shows a dark 0. */
function SiteIcon({ x, y, glow, zero, opacity }: { x: number; y: number; glow: number; zero: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - 34} y={y - 46} width={68} height={92} rx={14} fill={AMBER} opacity={0.14 * glow} />}
      <rect x={x - 27} y={y - 39} width={54} height={78} rx={7} fill="#1c2230" stroke={glow > 0.5 ? AMBER_HI : '#4a5570'} strokeWidth={1.5} />
      <rect x={x - 20} y={y - 31} width={40} height={30} rx={4} fill={glow > 0.01 ? AMBER : '#0b0e15'} opacity={glow > 0.01 ? 0.3 + 0.65 * glow : 1} />
      {[0, 1, 2].map((k) => (
        <line key={k} x1={x - 16} x2={x + 16} y1={y + 10 + k * 8} y2={y + 10 + k * 8} stroke="#0b0e15" strokeWidth={3} strokeLinecap="round" />
      ))}
      {zero > 0.01 && (
        <g opacity={zero}>
          <rect x={x - 20} y={y - 31} width={40} height={30} rx={4} fill="#06080d" />
          <text x={x} y={y - 15} fontSize={24} fontWeight={800} fill={DIM} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT}>
            0
          </text>
        </g>
      )}
    </g>
  );
}

/** The hook: two posts and a barred gate between them. `lift` raises the bars; `flash` lights them amber. */
function Gate({ lift, flash, opacity }: { lift: number; flash: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const { cx, top, w, h } = GATE;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const dy = -lift * (h - 30);
  const bar = flash > 0.05 ? AMBER_HI : '#c9d3e4';
  return (
    <g opacity={opacity}>
      {flash > 0.05 && <rect x={x0 - 20} y={top - 20} width={w + 40} height={h + 40} rx={20} fill={AMBER} opacity={0.18 * flash} />}
      <defs>
        <clipPath id={`${ID}-gate`}>
          <rect x={x0} y={top - 4} width={w} height={h + 8} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${ID}-gate)`}>
        <g transform={`translate(0,${dy})`}>
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={x0 + 12 + k * ((w - 30) / 4)} y={top + 10} width={7} height={h - 16} rx={3} fill={bar} opacity={0.9} />
          ))}
          <rect x={x0 + 4} y={top + h * 0.34} width={w - 8} height={9} rx={4} fill={bar} />
          <rect x={x0 + 4} y={top + h * 0.7} width={w - 8} height={9} rx={4} fill={bar} />
        </g>
      </g>
      <rect x={x0 - 12} y={top - 14} width={12} height={h + 22} rx={4} fill="#3b4458" stroke="#7d8aa3" strokeWidth={1.2} />
      <rect x={x1} y={top - 14} width={12} height={h + 22} rx={4} fill="#3b4458" stroke="#7d8aa3" strokeWidth={1.2} />
      <rect x={x0 - 18} y={top - 24} width={w + 36} height={14} rx={5} fill="#4a5570" />
    </g>
  );
}

function Magnifier({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} fill="none" stroke={AGENT} strokeLinecap="round">
      <circle cx={x} cy={y} r={15} strokeWidth={3.5} />
      <circle cx={x} cy={y} r={15} fill={AGENT} stroke="none" opacity={0.12} />
      <line x1={x + 11} y1={y + 11} x2={x + 22} y2={y + 22} strokeWidth={5} />
    </g>
  );
}

function Tick({ x, y, size = 1, color = RIGHT, u = 1 }: { x: number; y: number; size?: number; color?: string; u?: number }) {
  const pts: Pt[] = [
    [x - 9 * size, y],
    [x - 2 * size, y + 8 * size],
    [x + 11 * size, y - 9 * size],
  ];
  return <path d={pathD(cutPolyline(pts, u).pts)} stroke={color} strokeWidth={4 * size} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
}

function Scroll({ x, y, w, opacity }: { x: number; y: number; w: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - 22} width={w} height={44} rx={6} fill={`url(#${ID}-scroll)`} />
      <rect x={x - w / 2 - 5} y={y - 26} width={10} height={52} rx={5} fill="#c4ad7c" />
      <rect x={x + w / 2 - 5} y={y - 26} width={10} height={52} rx={5} fill="#c4ad7c" />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={x - w / 2 + 14} y={y - 12 + k * 10} width={Math.max(0, w - 28 - k * 18)} height={4} rx={2} fill="#7a6640" opacity={0.7} />
      ))}
    </g>
  );
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const copy = s.get(scene.copyPose);
  const copyO = s.get(scene.copyO);
  const realO = s.get(scene.realO);
  const power = s.get(scene.power);
  const cur = s.get(scene.cur);
  const curOn = s.get(scene.curOn);
  const frame = s.get(scene.frame);
  const hours = s.get(scene.hours);
  const e3 = s.get(scene.e3);
  const book = s.get(scene.book);
  const off10 = s.get(scene.off10);
  const verdict = s.get(scene.verdict);
  const solid = s.get(scene.solid);
  const dimBack = s.get(scene.dimBack);
  const missed = s.get(scene.missed);
  const l9Out = s.get(scene.l9Out);
  const shine = s.get(scene.shine);
  const lift = s.get(scene.lift);
  const gate = s.get(scene.gate);
  const bounce = s.get(scene.bounce);
  const arrow = s.get(scene.arrow);
  const back = s.get(scene.back);
  const out = s.get(scene.out);
  const hookSeg = s.get(scene.hookSeg);
  const ask = s.get(scene.ask);
  const scan = s.get(scene.scan);

  // seats in row E booked one after another (line 10)
  const booked = (c: number) => clamp(book * 3 - E_SEATS.indexOf(c) * 0.9);

  // ── the copy ──
  const copyPower = Math.min(power, 1 - 0.85 * s.get(scene.off2), 1 - 0.85 * s.get(scene.off5), 1 - 0.85 * off10);
  const copySeat = (r: number, c: number): SeatLook => {
    if (r !== ROW_E) return {};
    if (t >= T.l10 && E_SEATS.includes(c)) {
      // amber, then after the restart: free again, edged red
      return verdict > 0 ? { amber: 1 - verdict, red: verdict * 0.85 } : { amber: booked(c) };
    }
    if (c === 2 && t >= T.react && t < T.remember) return { glow: bump(t, T.react, T.react + 0.6) * 0.6 }; // a click, nothing
    if (E_SEATS.includes(c) && t >= T.remember && t < T.stopping + 0.6) {
      // booked, then lost on the restart: back to slate
      return e3 <= 1 ? { amber: e3 } : { amber: 1 - clamp(e3 - 1) };
    }
    return {};
  };
  const copyLever = (i: number): LeverLook | null => {
    const look: LeverLook = {};
    const rank = SOLID_RANK.get(i) ?? 999;
    if (t >= T.itsScore - 0.1 && t < T.l8 && rank < SOLID_N) {
      const on = clamp(solid * SOLID_N * 1.05 - rank);
      look.solid = i === ONE_LEVER ? on : on * (1 - dimBack);
      if (i === ONE_LEVER && dimBack > 0) look.hi = dimBack;
    }
    if (t >= T.mostly - 0.1 && t < T.l10) {
      const k = FEW.indexOf(i);
      const fade = 1 - l9Out;
      if (k >= 0) look.solid = clamp(missed * 4 - k * 0.5) * fade;
      else {
        const at = ((i * 37) % LEVERS) / LEVERS;
        const u = clamp((missed - at * 0.6) / 0.4);
        look.red = (u < 0.5 ? u * 2 : 1 - (u - 0.5) * 0.7) * fade;
      }
    }
    return look.solid || look.red || look.hi ? look : null;
  };
  const copyGlass = (
    <g>
      <SeatMap id={`${ID}-copymap`} {...CAB_MAP} seat={copySeat} letters={copy.scale >= 0.9} onlyRow={ROW_E} />
      {scan > 0 && scan < 1 && <rect x={GLASS.x + 3} y={GLASS.y + 3 + (GLASS.h - 26) * scan} width={GLASS.w - 6} height={20} rx={6} fill="#dfe9ff" opacity={0.28 * bump(scan, 0, 1)} />}
      {s.get(scene.off2) > 0.01 && <rect x={GLASS.x + 1} y={GLASS.y + 1} width={GLASS.w - 2} height={GLASS.h - 2} rx={9} fill="#05070b" opacity={0.88 * s.get(scene.off2)} />}
      {/* line 2: a restart runs across the copy's front */}
      {s.get(scene.flick2) > 0 && s.get(scene.flick2) < 1 && (
        <rect x={GLASS.x + 3} y={GLASS.y + 3 + (GLASS.h - 32) * s.get(scene.flick2)} width={GLASS.w - 6} height={26} rx={6} fill="#dfe9ff" opacity={0.3 * bump(s.get(scene.flick2), 0, 1)} />
      )}
      {/* line 2: the three lost seats, slate with a red edge */}
      {s.get(scene.goneTag2) > 0.01 &&
        E_SEATS.map((c) => {
          const w = CAB_MAP.pitch * 0.74;
          const h = CAB_MAP.pitch * 0.6;
          return (
            <rect key={c} x={seatX(CAB_MAP, c) - w / 2 - 1.5} y={seatY(CAB_MAP, ROW_E) - h / 2 + CAB_MAP.pitch * 0.04 - 1.5} width={w + 3} height={h + 3} rx={CAB_MAP.pitch * 0.16} fill="none" stroke={FAIL} strokeWidth={2.2} opacity={s.get(scene.goneTag2)} />
          );
        })}
    </g>
  );

  // ── the real site (lines 9, 10) ──
  const realSeat = (r: number, c: number): SeatLook => {
    if (r === ROW_E && E_SEATS.includes(c) && t >= T.l10) return { amber: booked(c), glow: verdict * 0.45 };
    return {};
  };
  const realGlass = (
    <g>
      <SeatMap id={`${ID}-realmap`} {...CAB_MAP} seat={realSeat} letters onlyRow={ROW_E} />
      {shine > 0.01 && (
        <g opacity={shine}>
          <rect x={GLASS.x + 2} y={GLASS.y + 2} width={GLASS.w - 4} height={GLASS.h - 4} rx={8} fill="#dfe9ff" opacity={0.14} />
          <rect x={GLASS.x + 1} y={GLASS.y + 1} width={GLASS.w - 2} height={GLASS.h - 2} rx={9} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={0.7} />
        </g>
      )}
      {scan > 0 && scan < 1 && <rect x={GLASS.x + 3} y={GLASS.y + 3 + (GLASS.h - 26) * scan} width={GLASS.w - 6} height={20} rx={6} fill="#dfe9ff" opacity={0.28 * bump(scan, 0, 1)} />}
    </g>
  );

  // ── the agent's cursor: in the copy's units, except when it walks to the gate and rides the arrow back ──
  const inside = onCab(copy, cur.x, cur.y);
  const atGate: Pt = [GATE.cx - GATE.w / 2 - 30 - bump(bounce, 0, 1) * 26, GATE_MID_Y];
  const beyond: Pt = [GATE.cx + GATE.w / 2 + 90, GATE_MID_Y - 10];
  let curPt: Pt;
  if (back > 0) curPt = arrowAt(back);
  else if (out <= 1) curPt = [lerp(inside[0], atGate[0], out), lerp(inside[1], atGate[1], out)];
  else curPt = [lerp(atGate[0], beyond[0], out - 1), lerp(atGate[1], beyond[1], out - 1)];
  const curPress = Math.max(bump(t, T.react, T.react + 0.45), bump(t, T.remember, T.remember + 0.45));

  // trace flowing into the copy at "start"
  const flowIn = s.get(scene.flowIn);
  const flowPts: Pt[] = [];
  if (flowIn > 0 && flowIn < 1) {
    const a: Pt = [120, 90];
    const b = onCab(copy, CABW / 2, 40);
    for (let k = 0; k < 7; k++) {
      const v = flowIn * 1.4 - k * 0.07;
      if (v < 0 || v > 1) continue;
      flowPts.push([lerp(a[0], b[0], v), lerp(a[1], b[1], v) - Math.sin(v * Math.PI) * 50]);
    }
  }

  // ── the frame ──
  const frameO = frame <= 1 ? 1 : 1 - (frame - 1);
  const sweepPts = frameSeg(0, Math.max(0.0001, hours));
  const remainPts = frameSeg(Math.max(hours, 1), 16);
  const hookPts = frameSeg(HOOK_FROM, GOAL_END);
  const endPt = cutPolyline(FR_PTS, Math.max(hours, 0.01) / 16).tip;

  // ── line 0, 1: the dial ──
  const g3 = s.get(scene.g3);
  const dialIn = s.get(scene.dialIn);
  const dp = s.get(scene.dialPose);
  const score = s.get(scene.score);
  const tick28 = s.get(scene.tick28);
  const dialGrow = lerp(0.86, 1, dialIn);

  // ── line 9: the scroll ──
  const scroll = s.get(scene.scroll);
  const scrollPt: Pt = (() => {
    const a = onCab(END_L, 290, 110);
    const a2: Pt = [a[0], 334];
    const b: Pt = [640, 334];
    const b2: Pt = [790, 334];
    const c = onCab(END_R, 168, 150);
    const leg = (p: Pt, q: Pt, u: number): Pt => {
      const v = u * u * (3 - 2 * u);
      return [lerp(p[0], q[0], v), lerp(p[1], q[1], v)];
    };
    if (scroll <= 1) return a;
    if (scroll <= 2) {
      const u = scroll - 1;
      return u < 0.5 ? leg(a, a2, u * 2) : leg(a2, b, u * 2 - 1);
    }
    const u = scroll - 2;
    return u < 0.45 ? leg(b, b2, u / 0.45) : leg(b2, c, (u - 0.45) / 0.55);
  })();


  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-scroll`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f6e7c6" />
          <stop offset="1" stopColor="#d8c49a" />
        </linearGradient>
      </defs>

      {/* line 0: chapter 3's gauge, sliding off to the left as the score is named */}
      {g3 < 1 && (
        <g opacity={1 - g3} transform={`translate(${-420 * g3},0)`}>
          <Label x={G3.x0} y={112} size={28} weight={700} anchor="start" color={INK}>
            Median site: last address seen before coding
          </Label>
          <rect x={G3.x0} y={G3.y - G3.h / 2} width={G3.x1 - G3.x0} height={G3.h} rx={G3.h / 2} fill="#121722" stroke="#4a5570" strokeWidth={1.5} />
          <rect x={G3.x0 + 3} y={G3.y - G3.h / 2 + 3} width={g3X(40) - G3.x0 - 6} height={G3.h - 6} rx={(G3.h - 6) / 2} fill={AGENT} opacity={0.5} />
          <rect x={G3.x0 + 3} y={G3.y - G3.h / 2 + 8} width={g3X(77.8) - G3.x0 - 6} height={G3.h - 16} rx={(G3.h - 16) / 2} fill="#eef5ff" />
          <line x1={g3X(40)} x2={g3X(40)} y1={G3.y - 22} y2={G3.y + 22} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <Label x={g3X(40)} y={G3.y + 50} size={34} weight={800} color={INK}>
            40%
          </Label>
          <Label x={g3X(77.8)} y={G3.y + 52} size={48} weight={800} color={AGENT}>
            78%
          </Label>
        </g>
      )}

      {/* lines 0 and 1: the dial of the hidden-test score */}
      {dialIn > 0.01 && (
        <g opacity={dialIn} transform={`translate(${dp.x},${dp.y}) scale(${dialGrow}) translate(${-dp.x},${-dp.y})`}>
          <BigDial cx={dp.x} cy={dp.y} r={dp.r} value={score} />
          <Label x={dp.x + dp.r * 0.707 - 10} y={dp.y + dp.r * 0.707 + 44} size={22} color={DIM} weight={500}>
            100%
          </Label>
          {tick28 > 0.01 && (() => {
            // a hollow tick where the score was without the trace
            const a = dialAngle(2.8) * 2 * Math.PI;
            const r0 = dp.r - 24;
            const r1 = dp.r + 24;
            const ox = Math.sin(a);
            const oy = -Math.cos(a);
            return (
              <g opacity={clamp(tick28)}>
                <line x1={dp.x + r0 * ox} y1={dp.y + r0 * oy} x2={dp.x + r1 * ox} y2={dp.y + r1 * oy} stroke={INK} strokeWidth={9} strokeLinecap="round" />
                <line x1={dp.x + (r0 + 2) * ox} y1={dp.y + (r0 + 2) * oy} x2={dp.x + (r1 - 2) * ox} y2={dp.y + (r1 - 2) * oy} stroke="#0b0e15" strokeWidth={4} strokeLinecap="round" />
                <Label x={dp.x + (r1 + 14) * ox - 4} y={dp.y + (r1 + 14) * oy + 8} size={30} weight={700} anchor="end" color={INK}>
                  2.8%
                </Label>
              </g>
            );
          })()}
          {score > 0.05 && (() => {
            const a = dialAngle(score) * 2 * Math.PI;
            const pulse = 0.5 + 0.5 * Math.sin(t * 3);
            return <circle cx={dp.x + dp.r * Math.sin(a)} cy={dp.y - dp.r * Math.cos(a)} r={14 + 7 * pulse} fill={COPY} opacity={0.18 + 0.12 * pulse} />;
          })()}
          <Label x={dp.x} y={dp.y - 32} size={Math.round(dp.r * 0.5)} weight={800} color={COPY} opacity={span(score, 0.5, 6)}>
            9.8%
          </Label>
          <Label x={dp.x} y={dp.y + dp.r * 0.2} size={28} weight={700} color={INK}>
            Grok 4.6:
          </Label>
          <Label x={dp.x} y={dp.y + dp.r * 0.2 + 31} size={24} color={INK} weight={600}>
            average of 18 sites,
          </Label>
          <Label x={dp.x} y={dp.y + dp.r * 0.2 + 59} size={24} color={INK} weight={600}>
            each equal
          </Label>
        </g>
      )}
      {/* the chapter's question, above the dial from the first word */}
      <Label x={dp.x} y={50} size={34} weight={800} color={INK} opacity={s.get(scene.askScore)}>
        Did the trace help the score?
      </Label>

      {/* line 1: eighteen sites; ten improved; seven of those had scored zero */}
      {s.get(scene.sites) > 0.01 && (
        <g opacity={s.get(scene.sites) * dialIn}>
          {SITES.map((st, i) => {
            const zero = st.zeroRank >= 0 ? s.get(scene.zeros) : 0;
            const wakeK = st.zeroRank >= 0 ? clamp(s.get(scene.wake) * 4.6 - st.zeroRank * 0.6) : 0; // only after "trace"
            const g = st.improved ? s.get(scene.glow10) * (zero > 0 ? Math.max(1 - zero, wakeK) : 1) : 0;
            const z = zero * (1 - wakeK);
            return (
              <g key={i}>
                <SiteIcon x={st.x} y={st.y} glow={g} zero={z} opacity={clamp(s.get(scene.sites) * 3 - i * 0.1)} />
                {wakeK > 0 && wakeK < 1 && <circle cx={st.x} cy={st.y - 16} r={14 + 22 * wakeK} fill="none" stroke={AMBER_HI} strokeWidth={2} opacity={1 - wakeK} />}
              </g>
            );
          })}
          <g opacity={s.get(scene.glow10)}>
            <rect x={BLOCK.x0} y={BLOCK.y0} width={BLOCK.x1 - BLOCK.x0} height={BLOCK.y1 - BLOCK.y0} rx={14} fill="none" stroke={AMBER_HI} strokeWidth={2.5} />
            <Label x={BLOCK.x0} y={BLOCK.y0 - 26} size={28} weight={700} anchor="start" color={AMBER_HI}>
              10 improved
            </Label>
          </g>
          <Label x={SITES[17].x + 27} y={BLOCK.y0 - 26} size={28} anchor="end" color={INK}>
            18 sites
          </Label>
          <Label x={(SITES[0].x + SITES[5].x) / 2} y={SITES[12].y + 70} size={26} color={INK} opacity={s.get(scene.zeros)}>
            7 of the 10 had scored zero
          </Label>
          <Label x={(SITES[0].x + SITES[5].x) / 2} y={SITES[12].y + 106} size={26} weight={700} color={AMBER_HI} opacity={span(s.get(scene.wake), 0, 0.4)}>
            With the trace
          </Label>
        </g>
      )}

      {/* lines 3 to 7: the frame of sixteen hours */}
      {frame > 0 && frameO > 0.01 && (
        <g opacity={frameO}>
          <TimerFrame x0={FR.x0} y0={FR.y0} x1={FR.x1} y1={FR.y1} r={26} draw={Math.min(1, frame)} sweep={0} />
          {s.get(scene.unused) > 0.01 && hours < 15.9 && <path d={pathD(remainPts)} stroke={AGENT} strokeWidth={8} fill="none" opacity={0.14 * s.get(scene.unused)} strokeLinecap="round" />}
          {hours > 0.01 && (
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={pathD(sweepPts)} stroke={AGENT} strokeWidth={14} opacity={0.12} />
              <path d={pathD(sweepPts)} stroke={AGENT} strokeWidth={4} />
              <circle cx={endPt[0]} cy={endPt[1]} r={6} fill={AGENT} stroke="#0b0e15" strokeWidth={2} />
            </g>
          )}
          {hookSeg > 0.01 && (
            <g opacity={hookSeg} fill="none" strokeLinecap="round">
              <path d={pathD(hookPts)} stroke="#ffffff" strokeWidth={18} opacity={0.2 + 0.08 * Math.sin(t * 4)} />
              <path d={pathD(hookPts)} stroke="#ffffff" strokeWidth={7} />
            </g>
          )}
          {s.get(scene.oneMark) > 0.01 && (
            <g opacity={s.get(scene.oneMark)}>
              <circle cx={ONE_PT[0]} cy={ONE_PT[1]} r={7} fill="#0b0e15" stroke={INK} strokeWidth={2.5} />
              <Label x={ONE_PT[0] + 24} y={ONE_PT[1] - 22} size={24} color={INK}>
                1 h
              </Label>
            </g>
          )}
        </g>
      )}

      {/* the hook's gate */}
      <Gate lift={lift} flash={bump(s.get(scene.flash), 0, 1)} opacity={gate} />
      {gate > 0.01 && (
        <g opacity={gate}>
          <Label x={GATE.cx} y={GATE.top + GATE.h + 36} size={30} weight={800} color={bump(s.get(scene.flash), 0, 1) > 0.2 ? AMBER_HI : INK}>
            Hook
          </Label>
          <Label x={GATE.cx} y={GATE.top + GATE.h + 70} size={22} color={INK} weight={500} opacity={s.get(scene.gateText)}>
            runs when it tries to leave
          </Label>
        </g>
      )}

      {/* the real site (lines 9, 10) */}
      {realO > 0.01 && (
        <Cabinet id={`${ID}-real`} {...END_L} glass={realGlass} bayOpen={0} power={1 - 0.85 * off10} bulbs={Math.min(t, T.stay) / 9} sign="Real site" opacity={realO} />
      )}

      {/* the copy */}
      {copyO > 0.01 && <Cabinet id={`${ID}-copy`} {...copy} variant="copy" glass={copyGlass} lever={copyLever} power={copyPower} sign="Copy" opacity={copyO} />}

      {/* line 4: sent back once, along a long, solid amber arrow */}
      {arrow > 0.01 && arrow < 2 && (() => {
        const n = 32;
        const upto = Math.min(1, arrow);
        const pts: Pt[] = [];
        for (let k = 0; k <= n; k++) pts.push(arrowAt((k / n) * upto * 0.93));
        const tip = pts[pts.length - 1];
        const prev = pts[pts.length - 3] ?? pts[0];
        const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
        const ah = 26;
        const o = arrow <= 1 ? 1 : 1 - (arrow - 1);
        return (
          <g opacity={o}>
            <path d={pathD(pts)} stroke={AMBER} strokeWidth={22} fill="none" opacity={0.14} strokeLinecap="round" />
            <path d={pathD(pts)} stroke={AMBER} strokeWidth={9} fill="none" strokeLinecap="round" />
            <path
              d={`M${tip[0] + ah * 0.5 * Math.cos(ang)},${tip[1] + ah * 0.5 * Math.sin(ang)} L${tip[0] - ah * Math.cos(ang - 0.5)},${tip[1] - ah * Math.sin(ang - 0.5)} L${tip[0] - ah * Math.cos(ang + 0.5)},${tip[1] - ah * Math.sin(ang + 0.5)} Z`}
              fill={AMBER}
            />
            <Label x={1010} y={84} size={28} weight={700} color={AMBER_HI} opacity={span(upto, 0.5, 1)}>
              Sent back once
            </Label>
          </g>
        );
      })()}

      {/* the goal rule's banner, above the ring, lines 4 to 7 */}
      {s.get(scene.banner) > 0.01 && (
        <g opacity={s.get(scene.banner)}>
          <rect x={BANNER.x - 168} y={BANNER.y - 20} width={336} height={40} rx={20} fill="#0b0e15" stroke={AGENT} strokeWidth={2} />
          <Label x={BANNER.x} y={BANNER.y + 1} size={24} weight={700} color={AGENT}>
            Goal rule: keep working
          </Label>
        </g>
      )}

      {/* the agent */}
      <Cursor x={curPt[0]} y={curPt[1]} size={1.05} opacity={curOn} press={curPress} />
      {flowPts.map((p, k) => (
        <circle key={k} cx={p[0]} cy={p[1]} r={6 - (k % 7) * 0.6} fill={AMBER} opacity={0.9 - (k % 7) * 0.1} />
      ))}

      {/* line 2 */}
      <Label x={440} y={120} size={34} weight={800} anchor="end" color={COPY} opacity={s.get(scene.starts)}>
        Starts.
      </Label>
      <Label x={440} y={166} size={30} weight={700} anchor="end" color={INK} opacity={s.get(scene.behaves)}>
        Doesn't behave.
      </Label>
      <Label x={440} y={MID2.y + seatY(CAB_MAP, ROW_E) - 4} size={26} weight={700} anchor="end" color={FAIL} opacity={s.get(scene.noReact)}>
        No reaction
      </Label>
      <Label x={440} y={MID2.y + seatY(CAB_MAP, ROW_E) + 34} size={26} weight={700} anchor="end" color={FAIL} opacity={s.get(scene.goneTag2)}>
        Gone after the restart
      </Label>
      <Tag x={MID2.x} y={MID2.y + CABH + 34} size={22} anchor="middle" chars={15} color={DIM} opacity={s.get(scene.exampleTag)}>
        An example copy
      </Tag>

      {/* line 3 */}
      <Label x={FR.x0 - 30} y={200} size={34} weight={800} anchor="end" color={AGENT} opacity={s.get(scene.quits)}>
        Quits early
      </Label>
      <Label x={FR.x0 - 30} y={400} size={28} anchor="end" color={DIM} opacity={s.get(scene.unusedTag)}>
        Hours left unused
      </Label>
      <Label x={FR.x1 + 30} y={150} size={34} weight={700} anchor="start" color={INK} opacity={s.get(scene.sixteenTag)}>
        16 hours
      </Label>

      {/* line 5: four saved things, checked after a restart; the agent's own checks pass */}
      {s.get(scene.cards) > 0.01 && (
        <g opacity={s.get(scene.cards)}>
          {(() => {
            const lens = s.get(scene.lens);
            const checkedO = span(lens, 0.85, 1);
            return (
              <>
                <Label x={CARDS[0].x} y={CARDS[0].y - 64} size={26} weight={700} anchor="start" color={INK}>
                  Saved data
                </Label>
                <Label x={CARDS[0].x} y={CARDS[0].y - 30} size={26} weight={700} anchor="start" color={AGENT} opacity={checkedO}>
                  checked after restart
                </Label>
                {CARDS.map((c, k) => {
                  const pulse = k === 1 ? bump(t, T.orders, T.orders + 0.9) : k === 2 ? bump(t, T.accounts, T.accounts + 0.9) : 0;
                  const seen = clamp(lens * 4.4 - k);
                  return (
                    <g key={c.name}>
                      {pulse > 0.01 && <rect x={c.x - 6} y={c.y - 6} width={c.w + 12} height={c.h + 12} rx={14} fill={AMBER} opacity={0.18 * pulse} />}
                      <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={10} fill="#141a26" stroke={pulse > 0.05 ? AMBER_HI : '#4a5570'} strokeWidth={1.5 + 1.5 * pulse} />
                      <Label x={c.x + 22} y={c.y + c.h / 2 + 1} size={28} anchor="start" color={INK} weight={600}>
                        {c.name}
                      </Label>
                      {seen > 0.01 && (
                        <g opacity={seen}>
                          <circle cx={c.x + c.w - 32} cy={c.y + c.h / 2} r={10} fill="none" stroke={AGENT} strokeWidth={2.5} />
                          <line x1={c.x + c.w - 25} y1={c.y + c.h / 2 + 7} x2={c.x + c.w - 18} y2={c.y + c.h / 2 + 14} stroke={AGENT} strokeWidth={3.5} strokeLinecap="round" />
                        </g>
                      )}
                    </g>
                  );
                })}
                {lens > 0 && lens < 1 && <Magnifier x={CARDS[0].x + CARDS[0].w - 70} y={lerp(CARDS[0].y + 30, CARDS[3].y + 30, lens)} opacity={bump(lens, 0, 1) * 1.2} />}
                <PowerGlyph x={CARDS[0].x + 30} y={CARDS[3].y + CARDS[3].h + 56} size={40} on={1 - s.get(scene.off5)} opacity={span(t, T.survived - 0.3, T.survived)} />
              </>
            );
          })()}
        </g>
      )}
      {s.get(scene.ownPass) > 0.01 && (
        <g opacity={s.get(scene.ownPass)}>
          <Tick x={GATE.cx - 150} y={GATE.top + GATE.h + 120} />
          <Label x={GATE.cx - 128} y={GATE.top + GATE.h + 120} size={26} weight={700} anchor="start" color={INK}>
            Its own checks passed
          </Label>
          <Label x={GATE.cx - 128} y={GATE.top + GATE.h + 152} size={22} anchor="start" color={DIM} weight={500}>
            (not the hidden tests)
          </Label>
        </g>
      )}

      {/* line 6: one task, one model; about eleven hours; 0% to 31% */}
      <Tag x={640} y={FR.y1 + 36} size={24} anchor="middle" chars={36} opacity={s.get(scene.lowes)}>
        One Lowe's task. One model: Grok 4.6
      </Tag>
      <Label x={FR.x0 - 30} y={END_PT[1]} size={32} weight={700} anchor="end" color={AGENT} opacity={s.get(scene.elevenTag)}>
        about 11 h
      </Label>
      {s.get(scene.dial2) > 0.01 && (() => {
        const score2 = s.get(scene.score2);
        const tick: ReactNode[] = [];
        for (let k = 0; k <= 10; k++) {
          const a = (-0.25 + 0.5 * (k / 10)) * 2 * Math.PI;
          const r0 = DIAL2.r + 10;
          const r1 = r0 + (k % 5 === 0 ? 14 : 8);
          tick.push(<line key={k} x1={DIAL2.x + r0 * Math.sin(a)} y1={DIAL2.y - r0 * Math.cos(a)} x2={DIAL2.x + r1 * Math.sin(a)} y2={DIAL2.y - r1 * Math.cos(a)} stroke={DIM} strokeWidth={k % 5 === 0 ? 2.5 : 1.5} strokeLinecap="round" />);
        }
        return (
          <g opacity={s.get(scene.dial2)} fill="none" strokeLinecap="round">
            <path d={arcD(DIAL2.x, DIAL2.y, DIAL2.r, -0.25, 0.25)} stroke="#2a3244" strokeWidth={12} />
            {score2 > 0.3 && <path d={arcD(DIAL2.x, DIAL2.y, DIAL2.r, -0.25, -0.25 + 0.5 * (score2 / 100))} stroke={COPY} strokeWidth={12} />}
            {tick}
            <Label x={DIAL2.x} y={DIAL2.y - DIAL2.r - 52} size={26} color={INK}>
              Tests passed
            </Label>
            <Label x={DIAL2.x} y={DIAL2.y - 44} size={64} weight={800} color={COPY} opacity={span(score2, 22, 31)}>
              31%
            </Label>
            <Label x={DIAL2.x} y={DIAL2.y - 44} size={64} weight={800} color={DIM} opacity={s.get(scene.zero2) * (1 - span(score2, 0, 10))}>
              0%
            </Label>
            <Label x={DIAL2.x} y={DIAL2.y + 2} size={22} color={DIM} weight={500} opacity={span(score2, 22, 31)}>
              from 0%
            </Label>
          </g>
        );
      })()}

      {/* line 7: the hook's short share, and a question over how much it mattered */}
      {frame > 0 && frame < 2 && (
        <g opacity={frameO}>
          <Label x={FR.x0 - 30} y={HOOK_MID[1] - 52} size={30} weight={700} anchor="end" color="#ffffff" opacity={hookSeg}>
            Hook: under 1 h
          </Label>
          {ask > 0.01 && (
            <g opacity={clamp(ask)}>
              <Label x={HOOK_MID[0] - 2} y={HOOK_MID[1] + 2} size={Math.round(60 * Math.min(1.12, ask))} weight={800} color={INK}>
                ?
              </Label>
              <Label x={FR.x0 - 30} y={HOOK_MID[1] - 6} size={24} anchor="end" color={INK} weight={600}>
                Its share of the gain:
              </Label>
              <Label x={FR.x0 - 30} y={HOOK_MID[1] + 26} size={24} anchor="end" color={INK} weight={600}>
                not separated
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 8: the authors' limits, on two cards */}
      {s.get(scene.limits) > 0.01 && (
        <g opacity={s.get(scene.limits)}>
          <Label x={640} y={78} size={40} weight={800} color={INK}>
            Limits
          </Label>
          {(() => {
            const u = s.get(scene.cardL);
            if (u <= 0.001) return null;
            const c = CARD_L;
            return (
              <g opacity={clamp(u * 4)}>
                <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={18} fill="#121722" stroke="#4a5570" strokeWidth={1.5} />
                <Label x={c.x + 32} y={c.y + 44} size={28} weight={700} anchor="start" color={INK}>
                  Tests cover:
                </Label>
                <Label x={c.x + 32} y={c.y + 80} size={24} anchor="start" color={INK} weight={500}>
                  workflows written in advance
                </Label>
                {[0, 1, 2, 3].map((k) => {
                  const v = clamp(u * 5.5 - k * 0.8 - 0.6);
                  const y = c.y + 116 + k * 52;
                  return (
                    <g key={k} opacity={v}>
                      <rect x={c.x + 32} y={y} width={c.w - 64} height={40} rx={10} fill="#1a2232" stroke="#3a4459" />
                      <rect x={c.x + 52} y={y + 16} width={[220, 170, 250, 190][k]} height={8} rx={4} fill="#5a6782" />
                      <Tick x={c.x + c.w - 62} y={y + 20} size={0.9} u={v} />
                    </g>
                  );
                })}
                <g opacity={clamp(u * 3 - 2)}>
                  <rect x={c.x + 32} y={c.y + 116 + 4 * 52} width={c.w - 64} height={40} rx={10} fill="none" stroke={DIM} strokeWidth={1.8} strokeDasharray="7 6" />
                  <Label x={c.x + 52} y={c.y + 116 + 4 * 52 + 21} size={22} anchor="start" color={DIM} weight={600}>
                    Not on the list: untested
                  </Label>
                </g>
              </g>
            );
          })()}
          {(() => {
            const u = s.get(scene.cardR);
            if (u <= 0.001) return null;
            const c = CARD_R;
            const ev2 = s.get(scene.ev2);
            const why = s.get(scene.why);
            const dashed = s.get(scene.dashed);
            const ax = c.x + c.w / 2;
            const ay0 = c.y + 128;
            const ay1 = c.y + 214;
            return (
              <g opacity={u}>
                <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={18} fill="#121722" stroke="#4a5570" strokeWidth={1.5} />
                <rect x={c.x + 70} y={c.y + 44} width={c.w - 140} height={62} rx={14} fill="#1a2232" stroke={AGENT} strokeWidth={1.8} />
                <Label x={ax} y={c.y + 76} size={26} weight={600} color={INK}>
                  Agent explored the page
                </Label>
                <g opacity={ev2}>
                  <rect x={c.x + 150} y={ay1 + 12} width={c.w - 300} height={62} rx={14} fill="#1a2232" stroke={FAIL} strokeWidth={1.8} />
                  <Label x={ax} y={ay1 + 44} size={26} weight={700} color={FAIL}>
                    Test failed
                  </Label>
                </g>
                {why > 0.01 && (
                  <g opacity={clamp(why)}>
                    <line x1={ax} y1={ay0} x2={ax} y2={ay1 - 6} stroke={INK} strokeWidth={4} strokeDasharray={dashed > 0.5 ? '8 7' : undefined} opacity={1 - 0.35 * dashed} />
                    <path d={`M${ax - 11},${ay1 - 16} L${ax},${ay1 - 2} L${ax + 11},${ay1 - 16} Z`} fill={INK} opacity={1 - 0.35 * dashed} />
                    <Label x={ax + 44} y={(ay0 + ay1) / 2} size={Math.round(52 * Math.min(1.1, why))} weight={800} color={AMBER_HI}>
                      ?
                    </Label>
                  </g>
                )}
                <Label x={ax} y={c.y + c.h - 50} size={26} weight={700} color={AMBER_HI} opacity={s.get(scene.linked)}>
                  Linked, but did it cause it?
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 9: what the page shows and what it hides; the trace handed over; most rules missed */}
      {l9Out < 1 && realO > 0.01 && (
        <g opacity={1 - l9Out}>
          <g opacity={s.get(scene.pageTag)}>
            <Label x={640} y={END_L.y + GLASS.y + 96} size={24} color={DIM}>
              Page:
            </Label>
            <Label x={640} y={END_L.y + GLASS.y + 130} size={30} weight={800} color="#ffffff">
              easy to see
            </Label>
          </g>
          <g opacity={s.get(scene.rulesTag)}>
            <Label x={640} y={END_L.y + BAY.y + 32} size={24} color={DIM}>
              Rules:
            </Label>
            <Label x={640} y={END_L.y + BAY.y + 66} size={30} weight={800} color={INK}>
              hidden
            </Label>
          </g>
          {s.get(scene.rulesTag) > 0.01 && (() => {
            const a = onCab(END_L, BAY.x, BAY.y);
            const b = onCab(END_L, BAY.x + BAY.w, BAY.y + BAY.h);
            return <rect x={a[0]} y={a[1]} width={b[0] - a[0]} height={b[1] - a[1]} rx={8} fill="#05070b" opacity={0.45 * s.get(scene.rulesTag)} />;
          })()}
          {scroll > 0.01 && (
            <g>
              <Scroll x={scrollPt[0]} y={scrollPt[1]} w={lerp(40, 120, clamp(scroll))} opacity={clamp(scroll * 2)} />
              {/* once it is inside the copy, a dark plate keeps the name clear of the seats */}
              <rect x={scrollPt[0] - 102} y={scrollPt[1] - 69} width={204} height={38} rx={10} fill="#0b0e15" stroke={AMBER_HI} strokeWidth={1.2} opacity={0.92 * span(scroll, 2.2, 2.8)} />
              <Label x={scrollPt[0]} y={scrollPt[1] - 50} size={26} weight={700} color={AMBER_HI} opacity={clamp(scroll * 2 - 0.6)}>
                Expert's trace
              </Label>
            </g>
          )}
          {(() => {
            const c = onCab(END_R, 168, 150);
            return <Cursor x={c[0] + 54} y={c[1] + 8} size={1.05} opacity={s.get(scene.taker)} />;
          })()}
          {missed > 0.01 && (() => {
            const bay = onCab(END_R, BAY.x + BAY.w / 2, BAY.y + BAY.h / 2);
            return (
              <g opacity={span(missed, 0.4, 0.8)}>
                <Tag x={bay[0]} y={bay[1]} size={24} anchor="middle" chars={19} color={FAIL}>
                  Unsolved bottleneck
                </Tag>
                <Label x={END_R.x + CABW / 2 + 14} y={bay[1]} size={22} anchor="start" color={DIM} weight={500}>
                  a sketch
                </Label>
                <Label x={640} y={END_L.y + BAY.y + 128} size={24} weight={700} color={FAIL}>
                  Missed rules in red
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 10: the verdict, then the question */}
      {verdict > 0.01 && (
        <g opacity={verdict}>
          <Label x={END_L.x - CABW / 2 - 18} y={END_ROW_E} size={32} weight={800} anchor="end" color={AMBER_HI}>
            Kept
          </Label>
          <Label x={END_R.x - CABW / 2 - 18} y={END_ROW_E} size={36} weight={800} anchor="end" color={FAIL}>
            Gone:
          </Label>
          <Label x={END_R.x - CABW / 2 - 18} y={END_ROW_E + 36} size={24} weight={600} anchor="end" color={FAIL}>
            an example copy
          </Label>
        </g>
      )}
      {s.get(scene.ask10) > 0.01 && (
        <g opacity={s.get(scene.ask10)}>
          <Label x={640} y={132} size={34} weight={800} color={INK}>
            Do the seats
          </Label>
          <Label x={640} y={176} size={34} weight={800} color={INK}>
            stay taken?
          </Label>
        </g>
      )}
      <Label x={640} y={END_L.y + CABH + 58} size={28} color={INK} weight={600} opacity={s.get(scene.foot)}>
        Open code: TIGER-AI-Lab/WebsiteBench
      </Label>
      {/* the restart's power glyph, between the two, while it happens */}
      {t > T.restart - 0.4 && t < T.stay && (
        <PowerGlyph x={640} y={END_ROW_E + 100} size={44} on={1 - off10} opacity={span(t, T.restart - 0.4, T.restart - 0.05) * (1 - span(t, T.stay - 0.35, T.stay))} />
      )}
    </g>
  );
}
export const vizScene = () => scene;
